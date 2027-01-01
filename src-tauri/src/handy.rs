//! Handy als Statusgerät für den Piloten (Spieler-NAH).
//!
//! Ein kleiner Webserver im Heimnetz: Das Handy öffnet die Seite (QR-Code im Piloten-Interface),
//! holt sich jede Sekunde den Stand (Status, Einsatz, Patient) und schickt Tastendrücke zurück.
//! Ohne zusätzliche Bibliotheken – nur einfache HTTP-Anfragen. Zugang nur mit dem Schlüssel aus dem QR-Code.
//!
//! Dazu ein zweiter Server nur auf diesem Rechner (127.0.0.1, Port 47900–47905) für die LeitWerk-App im
//! EFB-Tablet von MSFS 2024: ohne Schlüssel (von außen nicht erreichbar), mit eigener Seite (/efb) und /ping.

use serde::Serialize;
use sha2::{Digest, Sha256};
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream, UdpSocket};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter};

const SEITE: &str = include_str!("handy.html");
const EFB_SEITE: &str = include_str!("efb.html");
// Schrift fürs Tablet: Coherent GT hat keine Umlaute in der Standardschrift; woff kam im Tablet nicht an –
// daher Inter als TrueType (aus src/assets/fonts umgewandelt).
pub(crate) const SCHRIFT_400: &[u8] = include_bytes!("schrift/inter-400.ttf");
pub(crate) const SCHRIFT_600: &[u8] = include_bytes!("schrift/inter-600.ttf");
pub(crate) const SCHRIFT_700: &[u8] = include_bytes!("schrift/inter-700.ttf");
// B612 (SIL Open Font License, src/assets/fonts/LICENSE-B612.txt): nur für das Aussehen „Avionik“ am Tablet
const SCHRIFT_B612_400: &[u8] = include_bytes!("schrift/b612-400.ttf");
const SCHRIFT_B612_700: &[u8] = include_bytes!("schrift/b612-700.ttf");
const SCHRIFT_B612_MONO: &[u8] = include_bytes!("schrift/b612-mono.ttf");
/// Lizenztext der Schrift B612 (muss mitgeliefert werden)
const B612_LIZENZ: &str = include_str!("../../src/assets/fonts/LICENSE-B612.txt");
// Patientenmonitor (1.0.5-beta): derselbe Baustein wie am PC, dazu Pumpe und Drucker als Geräusch
const MONITOR_JS: &str = include_str!("../../src/ui/pilot/monitor/monitor.js");
const TON_PUMPE: &[u8] = include_bytes!("../../public/klang/monitor_pumpe.wav");
const TON_DRUCKER: &[u8] = include_bytes!("../../public/klang/monitor_drucker.wav");
/// Kartenkacheln für das X-Plane-Plugin (das selbst kein HTTPS kann): basemap.at, wie in der Einsatz-App
const KACHEL_URL: &str = "https://mapsneu.wien.gv.at/basemap/geolandbasemap/normal/google3857/";
const PORTS: std::ops::RangeInclusive<u16> = 47_890..=47_899;
const EFB_PORTS: std::ops::RangeInclusive<u16> = 47_900..=47_905;

#[derive(Serialize, Clone)]
pub struct HandyInfo {
    url: String,
    ip: String,
    port: u16,
}

struct Server {
    info: HandyInfo,
    stop: Arc<AtomicBool>,
}

static SERVER: Mutex<Option<Server>> = Mutex::new(None);
static EFB_SERVER: Mutex<Option<u16>> = Mutex::new(None);
static STAND: Mutex<String> = Mutex::new(String::new());
/// EKG-Kurven zum Patienten (JSON, ca. 120 KB) – getrennt vom Stand, weil sie sich selten ändern
static EKG: Mutex<String> = Mutex::new(String::new());
static KACHELN: Mutex<Option<std::collections::HashMap<String, Vec<u8>>>> = Mutex::new(None);

/// „/kachel/z/y/x.png“ → Kachel (nur Zahlen, Zoom 5–19); zwischengespeichert, höchstens ~800 Stück
fn kachel(pfad: &str) -> Option<Vec<u8>> {
    let rest = pfad.strip_prefix("/kachel/")?.strip_suffix(".png")?;
    let teile: Vec<u32> = rest.split('/').map(|t| t.parse::<u32>().ok()).collect::<Option<Vec<_>>>()?;
    let [z, y, x] = teile[..] else { return None };
    if !(5..=19).contains(&z) || y >= (1 << z) || x >= (1 << z) {
        return None;
    }
    let key = format!("{z}/{y}/{x}");
    if let Some(b) = KACHELN.lock().ok().and_then(|c| c.as_ref().and_then(|m| m.get(&key).cloned())) {
        return Some(b);
    }
    let url = format!("{KACHEL_URL}{key}.png");
    let b = tauri::async_runtime::block_on(async move {
        let c = reqwest::Client::builder()
            .user_agent(concat!("LeitWerk/", env!("CARGO_PKG_VERSION")))
            .timeout(Duration::from_secs(8))
            .build()
            .ok()?;
        let r = c.get(url).send().await.ok()?;
        if !r.status().is_success() {
            return None;
        }
        r.bytes().await.ok().map(|b| b.to_vec())
    })?;
    if let Ok(mut c) = KACHELN.lock() {
        let m = c.get_or_insert_with(Default::default);
        if m.len() > 800 {
            m.clear();
        }
        m.insert(key, b.clone());
    }
    Some(b)
}

/// IP-Adresse im Heimnetz (ohne dass ein Paket verschickt wird)
fn lokale_ip() -> String {
    UdpSocket::bind("0.0.0.0:0")
        .and_then(|s| {
            s.connect("8.8.8.8:80")?;
            s.local_addr()
        })
        .map(|a| a.ip().to_string())
        .unwrap_or_else(|_| "127.0.0.1".into())
}

fn schluessel() -> String {
    let t = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let mut h = Sha256::new();
    h.update(t.to_le_bytes());
    h.update(std::process::id().to_le_bytes());
    h.update(lokale_ip().as_bytes());
    h.finalize().iter().take(6).map(|b| format!("{b:02x}")).collect()
}

fn antwort(s: &mut TcpStream, code: &str, typ: &str, body: &[u8]) {
    // CORS: die EFB-App im Simulator prüft mit /ping, ob LeitWerk läuft
    let kopf = format!(
        "HTTP/1.1 {code}\r\nContent-Type: {typ}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nAccess-Control-Allow-Origin: *\r\nConnection: close\r\n\r\n",
        body.len()
    );
    let _ = s.write_all(kopf.as_bytes());
    let _ = s.write_all(body);
}

/// Kommt die Anfrage von einer fremden Webseite? Der Server ohne Schlüssel ist zwar nur auf diesem Rechner erreichbar,
/// aber auch für jede Seite im Browser. Erlaubt sind die eigene Seite (Handy-Rahmen, H145-Tablet), die App im MSFS-Tablet
/// (Herkunft coui://…) und Programme ohne Herkunft (X-Plane-Plugin). `host` darf nur dieser Rechner sein, sonst könnte
/// eine Seite ihre eigene Adresse auf ihn umleiten.
fn fremde_seite(herkunft: Option<&str>, host: Option<&str>, sec_fetch_site: Option<&str>) -> bool {
    let hier = |h: &str| {
        let name = h.rsplit_once(':').filter(|(_, p)| p.chars().all(|c| c.is_ascii_digit())).map_or(h, |(n, _)| n);
        name == "127.0.0.1" || name == "localhost"
    };
    if host.is_some_and(|h| !hier(h)) {
        return true;
    }
    match herkunft {
        Some(o) if o.starts_with("http://") || o.starts_with("https://") => !hier(o.split_once("://").map_or("", |x| x.1)),
        Some("null") | None => sec_fetch_site == Some("cross-site"),
        Some(_) => false,
    }
}

/// token = None: Server nur auf diesem Rechner (EFB-App) – ohne Schlüssel, dafür nicht für fremde Webseiten
fn bearbeiten(mut s: TcpStream, token: Option<&str>, app: &AppHandle) {
    let _ = s.set_nonblocking(false);
    let _ = s.set_read_timeout(Some(Duration::from_secs(5)));
    let mut r = BufReader::new(match s.try_clone() {
        Ok(x) => x,
        Err(_) => return,
    });
    let mut zeile = String::new();
    if r.read_line(&mut zeile).is_err() {
        return;
    }
    let mut teile = zeile.split_whitespace();
    let methode = teile.next().unwrap_or("").to_string();
    let ziel = teile.next().unwrap_or("/").to_string();
    let mut laenge = 0usize;
    let (mut herkunft, mut host, mut sec_site) = (None, None, None);
    loop {
        let mut h = String::new();
        if r.read_line(&mut h).is_err() || h == "\r\n" || h.is_empty() {
            break;
        }
        let h = h.to_ascii_lowercase();
        let Some((name, wert)) = h.split_once(':') else { continue };
        let wert = wert.trim();
        match name {
            "content-length" => laenge = wert.parse().unwrap_or(0).min(20000),
            "origin" => herkunft = Some(wert.to_string()),
            "host" => host = Some(wert.to_string()),
            "sec-fetch-site" => sec_site = Some(wert.to_string()),
            _ => {}
        }
    }
    let (pfad, abfrage) = ziel.split_once('?').unwrap_or((ziel.as_str(), ""));
    let ok = match token {
        Some(tk) => abfrage.split('&').any(|p| p == format!("t={tk}")),
        None => true,
    };
    let schrift = match pfad {
        "/schrift/400.ttf" => Some(SCHRIFT_400),
        "/schrift/600.ttf" => Some(SCHRIFT_600),
        "/schrift/700.ttf" => Some(SCHRIFT_700),
        "/schrift/b612-400.ttf" => Some(SCHRIFT_B612_400),
        "/schrift/b612-700.ttf" => Some(SCHRIFT_B612_700),
        "/schrift/b612-mono.ttf" => Some(SCHRIFT_B612_MONO),
        _ => None,
    };
    if let Some(b) = schrift {
        return antwort(&mut s, "200 OK", "font/ttf", b);
    }
    match pfad {
        "/monitor.js" => return antwort(&mut s, "200 OK", "text/javascript; charset=utf-8", MONITOR_JS.as_bytes()),
        "/schrift/b612-lizenz.txt" => return antwort(&mut s, "200 OK", "text/plain; charset=utf-8", B612_LIZENZ.as_bytes()),
        "/ton/pumpe.wav" => return antwort(&mut s, "200 OK", "audio/wav", TON_PUMPE),
        "/ton/drucker.wav" => return antwort(&mut s, "200 OK", "audio/wav", TON_DRUCKER),
        _ => {}
    }
    if pfad == "/favicon.ico" {
        return antwort(&mut s, "404 Not Found", "text/plain", b"");
    }
    if !ok {
        return antwort(&mut s, "403 Forbidden", "text/plain; charset=utf-8", "Kein Zugang – bitte den QR-Code im Piloten-Interface neu scannen.".as_bytes());
    }
    if token.is_none() && matches!(pfad, "/stand" | "/ekg" | "/befehl") && fremde_seite(herkunft.as_deref(), host.as_deref(), sec_site.as_deref()) {
        return antwort(&mut s, "403 Forbidden", "text/plain; charset=utf-8", b"Kein Zugang");
    }
    match (methode.as_str(), pfad) {
        ("GET", "/") if token.is_some() => antwort(&mut s, "200 OK", "text/html; charset=utf-8", SEITE.as_bytes()),
        ("GET", "/") | ("GET", "/efb") => antwort(&mut s, "200 OK", "text/html; charset=utf-8", EFB_SEITE.as_bytes()),
        ("GET", "/ping") => antwort(&mut s, "200 OK", "text/plain; charset=utf-8", b"leitwerk"),
        // nur für das X-Plane-Plugin auf diesem Rechner (Server ohne Schlüssel)
        ("GET", p) if token.is_none() && p.starts_with("/kachel/") => match kachel(p) {
            Some(b) => antwort(&mut s, "200 OK", "image/png", &b),
            None => antwort(&mut s, "404 Not Found", "text/plain", b""),
        },
        ("GET", "/stand") => {
            let st = STAND.lock().map(|x| x.clone()).unwrap_or_default();
            let st = if st.is_empty() { "{}".to_string() } else { st };
            antwort(&mut s, "200 OK", "application/json; charset=utf-8", st.as_bytes())
        }
        ("GET", "/ekg") => {
            let k = EKG.lock().map(|x| x.clone()).unwrap_or_default();
            let k = if k.is_empty() { "{}".to_string() } else { k };
            antwort(&mut s, "200 OK", "application/json; charset=utf-8", k.as_bytes())
        }
        ("POST", "/befehl") => {
            let mut body = vec![0u8; laenge];
            if laenge > 0 && r.read_exact(&mut body).is_err() {
                return antwort(&mut s, "400 Bad Request", "text/plain", b"");
            }
            let roh = String::from_utf8_lossy(&body);
            // Rückmeldungen der EFB-App zum Wetter (wx:…) dürfen länger sein
            let max = if roh.trim_start().starts_with("wx:") { 16000 } else { 400 };
            let text = roh.trim().chars().take(max).collect::<String>();
            if !text.is_empty() {
                let _ = app.emit("handy-befehl", text);
            }
            antwort(&mut s, "200 OK", "text/plain", b"ok")
        }
        _ => antwort(&mut s, "404 Not Found", "text/plain", b""),
    }
}

/// Startet den Server (falls er noch nicht läuft) und gibt die Adresse für den QR-Code zurück.
#[tauri::command]
pub fn handy_starten(app: AppHandle) -> Result<HandyInfo, String> {
    let mut g = SERVER.lock().map_err(|e| e.to_string())?;
    if let Some(s) = g.as_ref() {
        return Ok(s.info.clone());
    }
    let mut listener = None;
    let mut port = 0;
    for p in PORTS {
        if let Ok(l) = TcpListener::bind(("0.0.0.0", p)) {
            listener = Some(l);
            port = p;
            break;
        }
    }
    let listener = listener.ok_or("Kein freier Anschluss (Port 47890–47899) – läuft LeitWerk zweimal?")?;
    listener.set_nonblocking(true).map_err(|e| e.to_string())?;
    let ip = lokale_ip();
    let token = schluessel();
    let info = HandyInfo { url: format!("http://{ip}:{port}/?t={token}"), ip, port };
    let stop = Arc::new(AtomicBool::new(false));
    let stop2 = stop.clone();
    std::thread::spawn(move || {
        while !stop2.load(Ordering::SeqCst) {
            match listener.accept() {
                Ok((s, _)) => {
                    let t = token.clone();
                    let a = app.clone();
                    std::thread::spawn(move || bearbeiten(s, Some(&t), &a));
                }
                Err(e) if e.kind() == std::io::ErrorKind::WouldBlock => std::thread::sleep(Duration::from_millis(60)),
                Err(_) => std::thread::sleep(Duration::from_millis(200)),
            }
        }
    });
    *g = Some(Server { info: info.clone(), stop });
    Ok(info)
}

/// Server für die EFB-App im Simulator (nur 127.0.0.1, ohne Schlüssel); gibt den Port zurück
#[tauri::command]
pub fn efb_starten(app: AppHandle) -> Result<u16, String> {
    let mut g = EFB_SERVER.lock().map_err(|e| e.to_string())?;
    if let Some(p) = *g {
        return Ok(p);
    }
    let mut listener = None;
    let mut port = 0;
    for p in EFB_PORTS {
        if let Ok(l) = TcpListener::bind(("127.0.0.1", p)) {
            listener = Some(l);
            port = p;
            break;
        }
    }
    let listener = listener.ok_or("Kein freier Anschluss für die EFB-App (Port 47900–47905)")?;
    std::thread::spawn(move || {
        for s in listener.incoming().flatten() {
            let a = app.clone();
            std::thread::spawn(move || bearbeiten(s, None, &a));
        }
    });
    *g = Some(port);
    Ok(port)
}

/// Neuer Stand fürs Handy (JSON aus dem Piloten-Interface)
#[tauri::command]
pub fn handy_stand(json: String) {
    if let Ok(mut s) = STAND.lock() {
        *s = json;
    }
}

/// EKG-Kurven des Patienten für Handy und Tablet (JSON aus dem Piloten-Interface)
#[tauri::command]
pub fn handy_ekg(json: String) {
    if let Ok(mut s) = EKG.lock() {
        *s = json;
    }
}

#[tauri::command]
pub fn handy_stoppen() {
    if let Ok(mut g) = SERVER.lock() {
        if let Some(s) = g.take() {
            s.stop.store(true, Ordering::SeqCst);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::fremde_seite;

    #[test]
    fn nur_eigene_apps() {
        let h = Some("127.0.0.1:47900");
        // eigene Seite, App im MSFS-Tablet, X-Plane-Plugin (keine Herkunft)
        assert!(!fremde_seite(Some("http://127.0.0.1:47900"), h, Some("same-origin")));
        assert!(!fremde_seite(Some("http://localhost:47900"), Some("localhost:47900"), None));
        assert!(!fremde_seite(Some("coui://html_ui"), h, None));
        assert!(!fremde_seite(Some("null"), h, None));
        assert!(!fremde_seite(None, h, None));
        assert!(!fremde_seite(None, None, None));
        // fremde Webseite, auch versteckt im Rahmen oder mit umgeleiteter Adresse
        assert!(fremde_seite(Some("https://beispiel.at"), h, Some("cross-site")));
        assert!(fremde_seite(Some("http://127.0.0.1.beispiel.at"), h, None));
        assert!(fremde_seite(Some("null"), h, Some("cross-site")));
        assert!(fremde_seite(None, h, Some("cross-site")));
        assert!(fremde_seite(None, Some("beispiel.at:47900"), Some("same-origin")));
    }
}
