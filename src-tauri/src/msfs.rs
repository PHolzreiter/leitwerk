//! Brücke zum Microsoft Flight Simulator (2024, auch 2020) für den Spieler-NAH.
//!
//! Zwei Wege (msfs_draht.rs): direkt (braucht nichts von Microsoft) oder über die SimConnect.dll aus dem MSFS-SDK.
//! „Automatisch“ nimmt den direkten Weg und nur, wenn der nicht klappt, die Datei. Nie sind beide zugleich offen.
//! Gelesen werden nur Position, Höhe, Kurs, Geschwindigkeit, „am Boden“ und „Triebwerk an“ – einmal pro Sekunde,
//! als Ereignis „msfs-daten“ an die Oberfläche. Den Zustand („verbunden“, „wartet auf MSFS“ …) meldet „msfs-status“.
//!
//! Zum Testen ohne Windows: LEITWERK_SIMCONNECT auf eine Attrappe der SimConnect.dll setzen bzw.
//! LEITWERK_SIMCONNECT_TCP auf den Port eines Nachbaus (wie in den Tests unten).

use crate::msfs_draht::{direkt_moeglich, laden, Datei, Direkt, Draht, Empfang, Periode, Weg};
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, Manager};

const OBJECT_ID_USER: u32 = 0;
const RECV_EXCEPTION: u32 = 1;
const RECV_OPEN: u32 = 2;
const RECV_QUIT: u32 = 3;
const RECV_SIMOBJECT_DATA: u32 = 8;
/// Beginn der Werte in SIMCONNECT_RECV_SIMOBJECT_DATA (Kopf 12 Byte + 7 DWORD)
const DATEN_AB: usize = 40;
const DEF: u32 = 1;
const REQ: u32 = 1;
/// HPG H145: Tasten am CARLS-Funkgerät (Status-Pads) – nur bei Änderung, dafür jedes Bild
const DEF_CARLS: u32 = 2;
const REQ_CARLS: u32 = 2;
/// HPG H145: Verbindung zum CARLS-Funkgerät (wie ein Missionsdienst): lesen 1×/s, schreiben bei Bedarf
const DEF_HPG: u32 = 3;
const REQ_HPG: u32 = 3;
const DEF_TX_DIENST: u32 = 4;
const DEF_TX_SETUP: u32 = 5;
const DEF_TX_CARLS: u32 = 6;
/// Werte für DEF_HPG (Reihenfolge = Reihenfolge der Werte)
const HPG_WERTE: [&str; 5] = ["L:SERVICE_CONNECTED", "L:INHIBVAR", "L:LIVERY_RESCUETRACK_ID", "L:SERVICE_MODE", "L:DISPATCH_PHASE"];
/// Uhrzeit im Simulator lesen (1×/s): ZULU TIME (s seit Mitternacht), ZULU DAY OF YEAR, ZULU YEAR, ABSOLUTE TIME (s)
const DEF_ZEIT: u32 = 7;
const REQ_ZEIT: u32 = 7;
const ZEIT_WERTE: [(&str, &str); 4] = [("ZULU TIME", "seconds"), ("ZULU DAY OF YEAR", "number"), ("ZULU YEAR", "number"), ("ABSOLUTE TIME", "seconds")];
/// Uhrzeit setzen: Ereignisse (Kennungen frei gewählt)
const EV_JAHR: u32 = 10;
const EV_TAG: u32 = 11;
const EV_STUNDE: u32 = 12;
const EV_MINUTE: u32 = 13;
/// Fahrzeuge am Einsatzort: Blaulicht an, danach anhalten (Bodenfahrzeuge fahren sonst los)
const DEF_PROP_LICHT: u32 = 8;
const DEF_PROP_HALT: u32 = 9;
const REQ_ENUM: u32 = 20;
const REQ_PROP_AB: u32 = 1000;
const RECV_ASSIGNED_OBJECT_ID: u32 = 12;
/// Suchwörter für Einsatzfahrzeuge, Trage und Unfallobjekte (Titel der SimObjects)
const PROP_WOERTER: [&str; 34] = [
    "ambulan", "rettung", "rtw", "ktw", "notarzt", "nef", "doctor", "emergency", "police", "polizei", "fire", "feuerwehr", "rescue", "drk", "asb", "krankenwagen",
    "gurney", "trage", "stretcher", "spine", "patient", "crash", "wreck", "unfall", "medic", "ems", "samarit", "johanniter", "malteser", "blaulicht", "hems", "flare", "brk", "srk",
];

/// CARLS-Funkgerät verbinden (abschaltbar im Piloten-Interface)
static CARLS_AN: AtomicBool = AtomicBool::new(true);

/// Aufträge an die laufende Verbindung: Uhrzeit setzen, Fahrzeuge am Einsatzort setzen/entfernen, Modelle suchen
enum Auftrag {
    Zeit(f64),
    Setzen { id: String, titel: String, lat: f64, lon: f64, kurs: f64 },
    Weg(String),
    Suchen,
}
static AUFTRAEGE: Mutex<Vec<Auftrag>> = Mutex::new(Vec::new());

fn auftrag(a: Auftrag) {
    if let Ok(mut l) = AUFTRAEGE.lock() {
        if l.len() < 300 {
            l.push(a);
        }
    }
}

/// Uhrzeit im Simulator (zur Rückmeldung, ob das Setzen gewirkt hat)
#[derive(Serialize, Clone)]
pub struct MsfsZeit {
    zulu: f64,
    tag: f64,
    jahr: f64,
    abs: f64,
}

/// Rückmeldung zu einem Fahrzeug am Einsatzort
#[derive(Serialize, Clone)]
pub struct PropMeldung {
    id: String,
    ok: bool,
    text: String,
}

/// Tage seit 1970-01-01 für ein Datum (proleptisch gregorianisch)
fn tage_seit_1970(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146097 + doe - 719468
}

/// Unix-Millisekunden → (Jahr, Tag im Jahr 1–366, Stunde, Minute) in UTC
fn utc_teile(ms: f64) -> (i64, i64, i64, i64) {
    let sek = (ms / 1000.0).floor() as i64;
    let tage = sek.div_euclid(86400);
    let rest = sek.rem_euclid(86400);
    let z = tage + 719468;
    let era = z.div_euclid(146097);
    let doe = z - era * 146097;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146096) / 365;
    let doy0 = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy0 + 2) / 153;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let y = yoe + era * 400 + if m <= 2 { 1 } else { 0 };
    let tag = tage - tage_seit_1970(y, 1, 1) + 1;
    (y, tag, rest / 3600, (rest % 3600) / 60)
}

#[derive(Serialize, Clone, PartialEq)]
pub struct CarlsStatus {
    /// das Funkgerät hat auf das Lebenszeichen geantwortet (L:SERVICE_CONNECTED = 2)
    verbunden: bool,
    /// Rohwerte zur Fehlersuche (L:SERVICE_MODE, L:DISPATCH_PHASE)
    modus: f64,
    phase: f64,
}

/// Was gelesen wird (Reihenfolge = Reihenfolge der Werte)
const WERTE: [(&str, &str); 9] = [
    ("PLANE LATITUDE", "degrees"),
    ("PLANE LONGITUDE", "degrees"),
    ("PLANE ALTITUDE", "feet"),
    ("PLANE ALT ABOVE GROUND", "feet"),
    ("PLANE HEADING DEGREES TRUE", "degrees"),
    ("GROUND VELOCITY", "knots"),
    ("SIM ON GROUND", "Bool"),
    ("GENERAL ENG COMBUSTION:1", "Bool"),
    ("PLANE HEADING DEGREES MAGNETIC", "degrees"),
];

#[derive(Serialize, Clone)]
pub struct MsfsDaten {
    lat: f64,
    lon: f64,
    /// Höhe über dem Meer und über Grund (Fuß)
    hoehe: f64,
    agl: f64,
    kurs: f64,
    /// Geschwindigkeit über Grund (Knoten)
    kts: f64,
    am_boden: bool,
    motor: bool,
    /// Steuerkurs missweisend (für die Kursangabe am Tablet)
    kurs_mag: f64,
}

#[derive(Serialize, Clone)]
pub struct MsfsStatus {
    /// keineDll | wartet | verbunden | getrennt | aus | fehler
    zustand: String,
    text: String,
    dll: Option<String>,
    /// direkt | datei – über welchen Weg (nur wenn verbunden)
    weg: Option<&'static str>,
}

static LAEUFT: Mutex<Option<Arc<AtomicBool>>> = Mutex::new(None);

/// Hält, wer gerade mit MSFS verbunden ist bzw. es versucht: Beim Umschalten wartet der neue Weg, bis der alte zu ist
static SITZUNG: Mutex<()> = Mutex::new(());

/// Zählt jedes Verbinden mit: Ein abgelöster Lauf meldet nichts mehr, auch kein „aus“
static LAUF: AtomicU64 = AtomicU64::new(0);

/// Lässt nur durch, was der aktuelle Lauf meldet
struct NurAktuell<'a> {
    app: &'a dyn Melder,
    lauf: u64,
}
impl Melder for NurAktuell<'_> {
    fn sende(&self, ereignis: &str, wert: serde_json::Value) {
        if LAUF.load(Ordering::SeqCst) == self.lauf {
            self.app.sende(ereignis, wert);
        }
    }
}

fn status(app: &dyn Melder, zustand: &str, text: &str, dll: Option<&Path>, weg: Option<Weg>) {
    melde(app, "msfs-status", MsfsStatus { zustand: zustand.into(), text: text.into(), dll: dll.map(|p| p.display().to_string()), weg: weg.map(Weg::kennung) });
}

/// Mögliche Orte der SimConnect.dll
fn kandidaten(app: &AppHandle) -> Vec<PathBuf> {
    let mut l = Vec::new();
    if let Ok(p) = std::env::var("LEITWERK_SIMCONNECT") {
        l.push(PathBuf::from(p));
    }
    if !cfg!(windows) {
        return l;
    }
    if let Ok(exe) = std::env::current_exe() {
        if let Some(d) = exe.parent() {
            l.push(d.join("SimConnect.dll"));
        }
    }
    if let Ok(d) = app.path().app_data_dir() {
        l.push(d.join("SimConnect.dll"));
    }
    for var in ["MSFS2024_SDK", "MSFS_SDK"] {
        if let Ok(sdk) = std::env::var(var) {
            l.push(Path::new(&sdk).join("SimConnect SDK").join("lib").join("SimConnect.dll"));
        }
    }
    for basis in ["C:\\MSFS 2024 SDK", "C:\\MSFS SDK", "D:\\MSFS 2024 SDK", "D:\\MSFS SDK"] {
        l.push(Path::new(basis).join("SimConnect SDK").join("lib").join("SimConnect.dll"));
    }
    l
}

/// Findet die SimConnect.dll (zuerst die vom Piloten gewählte)
fn dll_finden(app: &AppHandle, gewaehlt: Option<&str>) -> Option<PathBuf> {
    if let Some(g) = gewaehlt.filter(|g| !g.trim().is_empty()) {
        let p = PathBuf::from(g);
        return p.exists().then_some(p);
    }
    kandidaten(app).into_iter().find(|p| p.exists())
}

/// Wo LeitWerk die SimConnect.dll gefunden hat (für die Anzeige), sonst null
#[tauri::command]
pub fn msfs_dll_suchen(app: AppHandle, gewaehlt: Option<String>) -> Option<String> {
    dll_finden(&app, gewaehlt.as_deref()).map(|p| p.display().to_string())
}

/// Lebenszeichen fürs CARLS-Funkgerät (wie ein Missionsdienst): Die H145 antwortet auf
/// L:SERVICE_CONNECTED = 1 mit 2; bleibt es länger als 3 s bei 1, ist die Verbindung weg.
/// Dazu L:INHIBVAR = 0 und L:LIVERY_RESCUETRACK_ID = 1 (so macht es auch ein Missionsdienst).
fn carls_dienst(d: &mut dyn Draht, w: &[f64; 5], verbunden: &mut bool, warte: &mut u32) {
    let [dienst, inhib, livery, _, _] = *w;
    if inhib != 0.0 || livery != 1.0 {
        d.schreiben(DEF_TX_SETUP, OBJECT_ID_USER, &[0.0, 1.0]);
    }
    if dienst == 1.0 {
        *warte += 1;
        if *warte > 3 {
            *verbunden = false;
        }
        return;
    }
    if dienst == 2.0 {
        *verbunden = true;
        *warte = 0;
    }
    d.schreiben(DEF_TX_DIENST, OBJECT_ID_USER, &[1.0]);
}

fn u32_bei(b: &[u8], i: usize) -> u32 {
    u32::from_le_bytes([b[i], b[i + 1], b[i + 2], b[i + 3]])
}

fn f64_bei(b: &[u8], i: usize) -> f64 {
    let mut x = [0u8; 8];
    x.copy_from_slice(&b[i..i + 8]);
    f64::from_le_bytes(x)
}

/// Meldungen an die Oberfläche (in den Tests ein Sammler)
trait Melder {
    fn sende(&self, ereignis: &str, wert: serde_json::Value);
}
impl Melder for AppHandle {
    fn sende(&self, ereignis: &str, wert: serde_json::Value) {
        let _ = self.emit(ereignis, wert);
    }
}
fn melde<T: Serialize>(m: &dyn Melder, ereignis: &str, wert: T) {
    m.sende(ereignis, serde_json::to_value(wert).unwrap_or_default());
}

/// Wie eine Sitzung zu Ende ging
#[derive(Debug, PartialEq)]
enum Ende {
    /// gestoppt oder MSFS beendet
    Normal,
    /// verbunden, aber es kamen nie Flugdaten (dann den anderen Weg versuchen)
    Stumm,
    Fehler(String),
}

/// So lange wartet „Automatisch“ beim direkten Weg auf die ersten Flugdaten, bevor es die Datei versucht
const STUMM_NACH: Duration = Duration::from_secs(20);

/// Eine offene Verbindung: Werte anmelden, lesen bis MSFS beendet wird oder gestoppt wird.
/// `stumm_nach`: nach dieser Zeit ohne ein einziges Mal Flugdaten aufgeben (None = nie).
fn sitzung(d: &mut dyn Draht, app: &dyn Melder, stop: &AtomicBool, dll: Option<&Path>, stumm_nach: Option<Duration>) -> Ende {
    let weg = Some(d.weg());
    for (var, einheit) in WERTE {
        d.wert(DEF, var, einheit);
    }
    d.anfordern(REQ, DEF, Periode::Sekunde, false);
    // HPG H145: zuletzt gedrückte Taste am CARLS-Funkgerät (andere Hubschrauber liefern hier einfach 0)
    d.wert(DEF_CARLS, "L:CARLS_RT_BUTTON", "number");
    d.anfordern(REQ_CARLS, DEF_CARLS, Periode::Bild, true);
    for var in HPG_WERTE {
        d.wert(DEF_HPG, var, "number");
    }
    d.anfordern(REQ_HPG, DEF_HPG, Periode::Sekunde, false);
    d.wert(DEF_TX_DIENST, "L:SERVICE_CONNECTED", "number");
    for var in ["L:INHIBVAR", "L:LIVERY_RESCUETRACK_ID"] {
        d.wert(DEF_TX_SETUP, var, "number");
    }
    d.wert(DEF_TX_CARLS, "L:CARLS_RT_BUTTON", "number");
    // Uhrzeit: lesen (1×/s) und setzen (Ereignisse)
    for (var, einheit) in ZEIT_WERTE {
        d.wert(DEF_ZEIT, var, einheit);
    }
    d.anfordern(REQ_ZEIT, DEF_ZEIT, Periode::Sekunde, false);
    for (id, name) in [(EV_JAHR, "ZULU_YEAR_SET"), (EV_TAG, "ZULU_DAY_SET"), (EV_STUNDE, "ZULU_HOURS_SET"), (EV_MINUTE, "ZULU_MINUTES_SET")] {
        d.ereignis(id, name);
    }
    // Fahrzeuge am Einsatzort: Blaulicht (Beacon) und Anhalten (eigene Simulation aus)
    d.wert(DEF_PROP_LICHT, "LIGHT BEACON", "Bool");
    d.wert(DEF_PROP_HALT, "SIM DISABLED", "Bool");
    // gesetzte Fahrzeuge: Kennung → Objekt im Simulator; offene Anfragen; später anhalten
    let mut props: std::collections::HashMap<String, u32> = std::collections::HashMap::new();
    let mut offen: std::collections::HashMap<u32, (String, Instant, String)> = std::collections::HashMap::new();
    let mut weg_offen: std::collections::HashSet<String> = std::collections::HashSet::new();
    let mut halt: Vec<(Instant, u32)> = Vec::new();
    let mut naechste_req = REQ_PROP_AB;
    let mut liste: Vec<String> = Vec::new();
    let mut ausnahmen = 0u32;
    // alte Aufträge (aus einer früheren Verbindung) verwerfen – Fahrzeuge setzt die Oberfläche neu
    if let Ok(mut l) = AUFTRAEGE.lock() {
        l.retain(|a| matches!(a, Auftrag::Zeit(_) | Auftrag::Suchen));
    }
    melde(app, "msfs-props-neu", ());
    let mut carls_verbunden = false;
    let mut carls_warte = 0u32;
    let mut carls_gemeldet: Option<CarlsStatus> = None;
    status(app, "verbunden", "Mit dem Flugsimulator verbunden", dll, weg);
    let mut letzte = Instant::now();
    let seit = Instant::now();
    let mut flugdaten = false;
    let mut ergebnis = Ende::Normal;
    while !stop.load(Ordering::SeqCst) {
        let auftraege: Vec<Auftrag> = AUFTRAEGE.lock().map(|mut l| std::mem::take(&mut *l)).unwrap_or_default();
        for a in auftraege {
            match a {
                Auftrag::Zeit(ms) => {
                    let (j, tag, std, min) = utc_teile(ms);
                    // Jahr, Tag, Stunde, Minute – die Stunde noch einmal, falls das Setzen der Minute sie verstellt
                    let mut geht = true;
                    for (ev, w) in [(EV_JAHR, j), (EV_TAG, tag), (EV_STUNDE, std), (EV_MINUTE, min), (EV_STUNDE, std)] {
                        geht &= d.ausloesen(ev, w as u32);
                    }
                    if !geht {
                        melde(app, "msfs-zeit-gesetzt", "Diese SimConnect.dll kann die Uhrzeit nicht setzen");
                        continue;
                    }
                    melde(app, "msfs-zeit-gesetzt", format!("{j}-{tag:03} {std:02}:{min:02} UTC"));
                }
                Auftrag::Setzen { id, titel, lat, lon, kurs } => {
                    if let Some(alt) = props.remove(&id) {
                        d.entfernen(alt);
                    }
                    weg_offen.remove(&id);
                    let req = naechste_req;
                    naechste_req = if naechste_req > 900_000 { REQ_PROP_AB } else { naechste_req + 1 };
                    if let Err(e) = d.setzen(&titel, lat, lon, kurs, req) {
                        melde(app, "msfs-prop", PropMeldung { id, ok: false, text: format!("„{titel}“ ließ sich nicht setzen ({e})") });
                    } else {
                        offen.insert(req, (id, Instant::now(), titel));
                    }
                }
                Auftrag::Weg(id) => {
                    if let Some(o) = props.remove(&id) {
                        d.entfernen(o);
                    } else if offen.values().any(|(i, _, _)| *i == id) {
                        weg_offen.insert(id);
                    }
                }
                Auftrag::Suchen => {
                    liste.clear();
                    if !d.auflisten(REQ_ENUM) {
                        melde(app, "msfs-props-liste", (Vec::<String>::new(), "Die Modelle lassen sich hier nicht auflisten (erst ab MSFS 2024)"));
                    }
                }
            }
        }
        // gesetzte Fahrzeuge nach kurzer Zeit anhalten (Bodenfahrzeuge fahren sonst los)
        if !halt.is_empty() {
            let jetzt = Instant::now();
            halt.retain(|(wann, o)| {
                if *wann > jetzt {
                    return true;
                }
                d.schreiben(DEF_PROP_HALT, *o, &[1.0]);
                false
            });
        }
        // keine Antwort auf das Setzen: Titel gibt es wohl nicht
        let alt: Vec<u32> = offen.iter().filter(|(_, (_, seit, _))| seit.elapsed() > Duration::from_secs(8)).map(|(r, _)| *r).collect();
        for r in alt {
            if let Some((id, _, titel)) = offen.remove(&r) {
                weg_offen.remove(&id);
                melde(app, "msfs-prop", PropMeldung { id, ok: false, text: format!("MSFS hat „{titel}“ nicht gesetzt – Modell nicht installiert?") });
            }
        }
        let empfang = d.empfangen();
        if let Empfang::Weg(e) = empfang {
            // gleich wieder abgerissen, ohne dass je etwas ankam: wie „stumm“, der andere Weg ist dran
            ergebnis = if !flugdaten && stumm_nach.is_some() { Ende::Stumm } else { Ende::Fehler(e) };
            break;
        }
        if let Empfang::Paket(paket) = empfang {
            let b = paket.as_slice();
            if b.len() < 12 {
                continue;
            }
            let art = u32_bei(b, 8);
            // Liste der Modelle (SIMCONNECT_RECV_ENUMERATE_SIMOBJECT_AND_LIVERY_LIST): Kopf 28 Byte, je Eintrag 256 + 256 Byte Text
            if art != RECV_SIMOBJECT_DATA && b.len() >= 28 && u32_bei(b, 12) == REQ_ENUM && (b.len() - 28) % 512 == 0 {
                let anzahl = u32_bei(b, 16) as usize;
                let nr = u32_bei(b, 20);
                let von = u32_bei(b, 24);
                for i in 0..anzahl.min((b.len() - 28) / 512) {
                    let roh = &b[28 + i * 512..28 + i * 512 + 256];
                    let ende = roh.iter().position(|&c| c == 0).unwrap_or(256);
                    let titel = String::from_utf8_lossy(&roh[..ende]).trim().to_string();
                    let klein = titel.to_lowercase();
                    if !titel.is_empty() && PROP_WOERTER.iter().any(|w| klein.contains(w)) && !liste.contains(&titel) {
                        liste.push(titel);
                    }
                }
                if nr + 1 >= von {
                    melde(app, "msfs-props-liste", (liste.clone(), ""));
                }
                continue;
            }
            match art {
                RECV_ASSIGNED_OBJECT_ID if b.len() >= 20 => {
                    let req = u32_bei(b, 12);
                    let obj = u32_bei(b, 16);
                    if let Some((id, _, titel)) = offen.remove(&req) {
                        if weg_offen.remove(&id) {
                            d.entfernen(obj);
                            continue;
                        }
                        d.schreiben(DEF_PROP_LICHT, obj, &[1.0]);
                        halt.push((Instant::now() + Duration::from_secs(4), obj));
                        props.insert(id.clone(), obj);
                        melde(app, "msfs-prop", PropMeldung { id, ok: true, text: titel });
                    }
                }
                RECV_SIMOBJECT_DATA if b.len() >= DATEN_AB + 8 * ZEIT_WERTE.len() && u32_bei(b, 12) == REQ_ZEIT => {
                    let w = |k: usize| f64_bei(b, DATEN_AB + 8 * k);
                    melde(app, "msfs-zeit", MsfsZeit { zulu: w(0), tag: w(1), jahr: w(2), abs: w(3) });
                }
                RECV_EXCEPTION if b.len() >= 16 => {
                    // zur Fehlersuche (z. B. Ereignis oder Wert unbekannt): Code an die Oberfläche, höchstens 50
                    if ausnahmen < 50 {
                        ausnahmen += 1;
                        melde(app, "msfs-ausnahme", u32_bei(b, 12));
                    }
                }
                RECV_QUIT => {
                    status(app, "getrennt", "Flugsimulator wurde beendet", dll, weg);
                    break;
                }
                RECV_SIMOBJECT_DATA if b.len() >= DATEN_AB + 8 && u32_bei(b, 12) == REQ_CARLS => {
                    let w = f64_bei(b, DATEN_AB);
                    let n = w.round();
                    if (1.0..=9.0).contains(&n) {
                        melde(app, "msfs-carls", n);
                        // zurücksetzen, damit dieselbe Taste beim nächsten Mal wieder ankommt
                        if CARLS_AN.load(Ordering::SeqCst) {
                            d.schreiben(DEF_TX_CARLS, OBJECT_ID_USER, &[-1.0]);
                        }
                    }
                }
                RECV_SIMOBJECT_DATA if b.len() >= DATEN_AB + 8 * HPG_WERTE.len() && u32_bei(b, 12) == REQ_HPG => {
                    let w: [f64; 5] = std::array::from_fn(|k| f64_bei(b, DATEN_AB + 8 * k));
                    if CARLS_AN.load(Ordering::SeqCst) {
                        carls_dienst(d, &w, &mut carls_verbunden, &mut carls_warte);
                    } else {
                        carls_verbunden = false;
                    }
                    let st = CarlsStatus { verbunden: carls_verbunden, modus: w[3], phase: w[4] };
                    if carls_gemeldet.as_ref() != Some(&st) {
                        melde(app, "msfs-carls-status", st.clone());
                        carls_gemeldet = Some(st);
                    }
                }
                RECV_SIMOBJECT_DATA if b.len() >= DATEN_AB + 8 * WERTE.len() && u32_bei(b, 12) == REQ => {
                    letzte = Instant::now();
                    flugdaten = true;
                    let w = |k: usize| f64_bei(b, DATEN_AB + 8 * k);
                    melde(
                        app,
                        "msfs-daten",
                        MsfsDaten { lat: w(0), lon: w(1), hoehe: w(2), agl: w(3), kurs: w(4), kts: w(5), am_boden: w(6) > 0.5, motor: w(7) > 0.5, kurs_mag: w(8) },
                    );
                }
                RECV_OPEN => {}
                _ => {}
            }
            continue;
        }
        // keine Daten mehr seit 15 s (z. B. Hauptmenü): Hinweis, Verbindung bleibt
        if letzte.elapsed() > Duration::from_secs(15) {
            status(app, "wartet", "Verbunden, aber keine Flugdaten – bist du im Flug (nicht im Menü)?", dll, weg);
            letzte = Instant::now();
        }
        if !flugdaten && stumm_nach.is_some_and(|s| seit.elapsed() > s) {
            ergebnis = Ende::Stumm;
            break;
        }
        std::thread::sleep(Duration::from_millis(100));
    }
    ergebnis
}

/// Welche Wege in welcher Reihenfolge? `stumm`: Direkt war verbunden, brachte aber keine Flugdaten.
fn reihenfolge(wahl: &str, direkt: bool, datei: bool, stumm: bool) -> Vec<Weg> {
    let mut l = match wahl {
        "direkt" => vec![Weg::Direkt],
        "datei" => vec![Weg::Datei],
        _ if stumm => vec![Weg::Datei, Weg::Direkt],
        _ => vec![Weg::Direkt, Weg::Datei],
    };
    l.retain(|w| if *w == Weg::Direkt { direkt } else { datei });
    l
}

/// Öffnet einen Weg. Ok(None) = der Simulator läuft nicht
type Oeffner<'a> = dyn Fn(Weg) -> Result<Option<Box<dyn Draht + 'a>>, String> + 'a;

/// Versucht es laufend neu, bis gestoppt wird. Öffnet immer nur einen Weg und schließt ihn, bevor der nächste drankommt.
fn dauerlauf(app: &dyn Melder, stop: &AtomicBool, wege: &dyn Fn(bool) -> Vec<Weg>, oeffnen: &Oeffner, dll: Option<&Path>, stumm_nach: Duration) {
    let mut gemeldet = false;
    let mut stumm = false;
    while !stop.load(Ordering::SeqCst) {
        let liste = wege(stumm);
        let vorher_stumm = std::mem::take(&mut stumm);
        let mut fehler = None;
        let mut war_offen = false;
        for weg in &liste {
            if stop.load(Ordering::SeqCst) {
                break;
            }
            let mut draht = match oeffnen(*weg) {
                Ok(Some(d)) => d,
                Ok(None) => continue,
                Err(e) => {
                    fehler = Some(e);
                    continue;
                }
            };
            war_offen = true;
            gemeldet = false;
            let ausweichen = liste.len() > 1 && *weg == Weg::Direkt && !vorher_stumm;
            let ende = sitzung(draht.as_mut(), app, stop, dll, ausweichen.then_some(stumm_nach));
            drop(draht);
            stumm = ende == Ende::Stumm;
            fehler = if let Ende::Fehler(e) = ende { Some(e) } else { None };
            break;
        }
        if stop.load(Ordering::SeqCst) {
            break;
        }
        if stumm {
            continue;
        }
        if let Some(e) = fehler {
            status(app, "fehler", &e, dll, None);
            gemeldet = false;
        } else if !war_offen && !gemeldet {
            status(app, "wartet", "Warte auf den Flugsimulator – MSFS starten", dll, None);
            gemeldet = true;
        }
        for _ in 0..30 {
            if stop.load(Ordering::SeqCst) {
                break;
            }
            std::thread::sleep(Duration::from_millis(100));
        }
    }
}

/// Startet die Verbindung zum Flugsimulator (versucht es laufend neu, bis msfs_stoppen).
/// `weg`: auto (Standard) | direkt | datei. Zurück kommt der Pfad der SimConnect.dll, sonst "".
#[tauri::command]
pub fn msfs_starten(app: AppHandle, dll: Option<String>, weg: Option<String>) -> Result<String, String> {
    let lauf = LAUF.fetch_add(1, Ordering::SeqCst) + 1;
    msfs_stoppen();
    let wahl = weg.filter(|w| w == "direkt" || w == "datei").unwrap_or_else(|| "auto".into());
    let direkt = wahl != "datei" && direkt_moeglich();
    let pfad = if wahl == "direkt" { None } else { dll_finden(&app, dll.as_deref()) };
    if !direkt && pfad.is_none() {
        let text = if cfg!(windows) {
            "SimConnect.dll nicht gefunden – bitte das MSFS-SDK installieren, die Datei wählen oder auf „Automatisch“ stellen"
        } else {
            "Die Verbindung zum MSFS gibt es nur unter Windows"
        };
        status(&app, "keineDll", text, None, None);
        return Err(text.into());
    }
    let api = match pfad.as_deref().map(laden) {
        Some(Ok(a)) => Some(a),
        // eine kaputte Datei stört nur, wenn es ohne sie nicht geht
        Some(Err(e)) if !direkt => {
            status(&app, "fehler", &e, pfad.as_deref(), None);
            return Err(e);
        }
        _ => None,
    };
    let stop = Arc::new(AtomicBool::new(false));
    *LAEUFT.lock().map_err(|e| e.to_string())? = Some(stop.clone());
    let text = pfad.as_ref().map(|p| p.display().to_string()).unwrap_or_default();
    std::thread::spawn(move || {
        let _allein = SITZUNG.lock().unwrap_or_else(|e| e.into_inner());
        let melder = NurAktuell { app: &app, lauf };
        let wege = |stumm| reihenfolge(&wahl, direkt_moeglich(), api.is_some(), stumm);
        let oeffnen = |weg| -> Result<Option<Box<dyn Draht + '_>>, String> {
            Ok(match weg {
                Weg::Direkt => Direkt::oeffnen(&stop)?.map(|d| Box::new(d) as Box<dyn Draht>),
                Weg::Datei => api.as_ref().and_then(Datei::oeffnen).map(|d| Box::new(d) as Box<dyn Draht>),
            })
        };
        dauerlauf(&melder, &stop, &wege, &oeffnen, pfad.as_deref(), STUMM_NACH);
        status(&melder, "aus", "Verbindung zum Flugsimulator beendet", pfad.as_deref(), None);
    });
    Ok(text)
}

/// CARLS-Funkgerät der HPG H145 verbinden (Lebenszeichen) – an oder aus
#[tauri::command]
pub fn msfs_carls(an: bool) {
    CARLS_AN.store(an, Ordering::SeqCst);
}

/// Uhrzeit im MSFS setzen (Unix-Millisekunden, Spielzeit von LeitWerk) – wirkt bei bestehender Verbindung
#[tauri::command]
pub fn msfs_zeit_setzen(ms: f64) {
    if let Ok(mut l) = AUFTRAEGE.lock() {
        l.retain(|a| !matches!(a, Auftrag::Zeit(_)));
    }
    auftrag(Auftrag::Zeit(ms));
}

/// Fahrzeug (oder Trage, Unfallobjekt) am Einsatzort setzen: Titel des SimObjects, Position, Richtung (Grad)
#[tauri::command]
pub fn msfs_prop_setzen(id: String, titel: String, lat: f64, lon: f64, kurs: f64) {
    auftrag(Auftrag::Setzen { id, titel, lat, lon, kurs });
}

#[tauri::command]
pub fn msfs_prop_weg(id: String) {
    auftrag(Auftrag::Weg(id));
}

/// Liste der installierten Einsatzfahrzeug-Modelle vom Simulator holen (Antwort: Ereignis „msfs-props-liste“)
#[tauri::command]
pub fn msfs_props_suchen() {
    auftrag(Auftrag::Suchen);
}

/// Titel aus dem Community-Ordner (SimObjects/*/*/aircraft.cfg bzw. sim.cfg) – auch ohne laufenden Simulator
#[tauri::command]
pub fn msfs_props_ordner(community: Option<String>) -> Vec<String> {
    let ordner: Vec<PathBuf> = match community.filter(|c| !c.trim().is_empty()) {
        Some(c) => vec![PathBuf::from(c)],
        None => crate::gtn::communities(),
    };
    let mut l: Vec<String> = Vec::new();
    for c in ordner {
        let Ok(pakete) = std::fs::read_dir(&c) else { continue };
        for pk in pakete.flatten() {
            let so = pk.path().join("SimObjects");
            let Ok(arten) = std::fs::read_dir(&so) else { continue };
            for art in arten.flatten() {
                let Ok(objekte) = std::fs::read_dir(art.path()) else { continue };
                for ob in objekte.flatten() {
                    for datei in ["aircraft.cfg", "sim.cfg"] {
                        let Ok(t) = std::fs::read_to_string(ob.path().join(datei)) else { continue };
                        for z in t.lines() {
                            let z = z.trim();
                            let Some(rest) = z.strip_prefix("title").map(|r| r.trim_start()) else { continue };
                            let Some(wert) = rest.strip_prefix('=') else { continue };
                            let titel = wert.split(';').next().unwrap_or("").trim().trim_matches('"').trim().to_string();
                            let klein = titel.to_lowercase();
                            if !titel.is_empty() && PROP_WOERTER.iter().any(|w| klein.contains(w)) && !l.contains(&titel) {
                                l.push(titel);
                            }
                        }
                    }
                }
            }
        }
    }
    l
}

/// Adressen, die LeitWerk im Browser öffnen darf: Download-Seiten auf flightsim.to (Fahrzeuge für MSFS), die Schlüssel-Seite für Gemini,
/// die Seiten der Hersteller aus „Mein Hangar“ (src/ui/pilot/hangar.ts) und die eigenen Seiten rund ums Discord-Konto
fn link_erlaubt(url: &str) -> bool {
    const GENAU: [&str; 8] = [
        "https://aistudio.google.com/apikey",
        "https://leitwerk.org/tickets",
        "https://leitwerk.org/tickets/konto",
        "https://leitwerk.org/discord",
        "https://leitwerk.org/datenschutz",
        "https://www.hypeperformancegroup.com/collections/all",
        "https://pms50.com/msfs/",
        "https://www.rotorsim.de/de/ec-135-fuer-x-plane/download-ec135v5/xp12",
    ];
    let bekannt = GENAU.contains(&url) || url.starts_with("https://flightsim.to/") || url.starts_with("https://leitwerk.org/tickets#");
    bekannt && !url.contains(['"', ' ', '&', '|', '^', '<', '>'])
}

/// Seite im Browser öffnen (nur bekannte Adressen)
#[tauri::command]
pub fn link_oeffnen(url: String) -> Result<(), String> {
    if !link_erlaubt(&url) {
        return Err("Diese Adresse öffnet LeitWerk nicht".into());
    }
    #[cfg(target_os = "windows")]
    // nicht über „explorer“: der trennt die Adresse am „=“ und öffnet dann einen Ordner statt des Browsers
    let r = std::process::Command::new("rundll32").arg("url.dll,FileProtocolHandler").arg(&url).spawn();
    #[cfg(target_os = "macos")]
    let r = std::process::Command::new("open").arg(&url).spawn();
    #[cfg(all(not(target_os = "macos"), not(target_os = "windows")))]
    let r = std::process::Command::new("xdg-open").arg(&url).spawn();
    r.map(|_| ()).map_err(|e| format!("Browser ließ sich nicht öffnen: {e}"))
}

#[tauri::command]
pub fn msfs_stoppen() {
    if let Ok(mut g) = LAEUFT.lock() {
        if let Some(s) = g.take() {
            s.store(true, Ordering::SeqCst);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn nur_bekannte_links() {
        for gut in [
            "https://leitwerk.org/tickets",
            "https://leitwerk.org/tickets#verbinden=60e05bd1b195af2f94112fa7197a5c88289058840ce7c6df9693756bc6250f55",
            "https://leitwerk.org/tickets/konto",
            "https://leitwerk.org/discord",
            "https://leitwerk.org/datenschutz",
            "https://flightsim.to/file/1",
            "https://aistudio.google.com/apikey",
            "https://www.hypeperformancegroup.com/collections/all",
            "https://pms50.com/msfs/",
            "https://www.rotorsim.de/de/ec-135-fuer-x-plane/download-ec135v5/xp12",
        ] {
            assert!(link_erlaubt(gut), "{gut}");
        }
        for schlecht in [
            "https://leitwerk.org/tickets-falsch",
            "https://leitwerk.org/tickets/admin",
            "https://leitwerk.org/tickets#a&calc",
            "https://leitwerk.org/discord/x",
            "https://leitwerk.org.example.com/tickets#a",
            "http://leitwerk.org/tickets",
            "https://discord.gg/abc",
            "https://pms50.com/msfs/andere",
            "https://pms50.com.example.com/msfs/",
            "file:///etc/hosts",
        ] {
            assert!(!link_erlaubt(schlecht), "{schlecht}");
        }
    }
    #[test]
    fn utc_teile_stimmt() {
        // 2026-11-18 09:05 UTC
        assert_eq!(utc_teile(1_794_992_700_000.0), (2026, 322, 9, 5));
        // 2024-12-31 23:59 UTC (Schaltjahr: Tag 366)
        assert_eq!(utc_teile(1_735_689_540_000.0), (2024, 366, 23, 59));
        assert_eq!(utc_teile(0.0), (1970, 1, 0, 0));
    }

    // ---------------- Verbindung: ein nachgebauter MSFS am Rechner (spricht dasselbe Protokoll wie der echte)

    use simconnect::proto::codec::{PacketReader, PacketWriter};
    use std::io::{Read, Write};
    use std::net::{TcpListener, TcpStream};
    use std::sync::atomic::AtomicUsize;

    #[derive(Default)]
    struct Sammler(Mutex<Vec<(String, serde_json::Value)>>);
    impl Melder for Sammler {
        fn sende(&self, e: &str, w: serde_json::Value) {
            self.0.lock().unwrap().push((e.into(), w));
        }
    }
    impl Sammler {
        fn hat(&self, e: &str, f: impl Fn(&serde_json::Value) -> bool) -> bool {
            self.0.lock().unwrap().iter().any(|(n, w)| n == e && f(w))
        }
        fn warte(&self, sek: u64, e: &str, f: impl Fn(&serde_json::Value) -> bool) {
            let t = Instant::now();
            while !self.hat(e, &f) {
                assert!(t.elapsed() < Duration::from_secs(sek), "kein „{e}“ in {sek} s, bisher: {:?}", self.0.lock().unwrap().iter().filter(|(n, _)| n != "msfs-daten").collect::<Vec<_>>());
                std::thread::sleep(Duration::from_millis(20));
            }
        }
    }

    /// Wie viele Verbindungen gerade und höchstens zugleich offen waren (beide Wege zusammen)
    #[derive(Default)]
    struct Zaehler(AtomicUsize, AtomicUsize);
    impl Zaehler {
        fn auf(&self) {
            let n = self.0.fetch_add(1, Ordering::SeqCst) + 1;
            self.1.fetch_max(n, Ordering::SeqCst);
        }
        fn zu(&self) {
            self.0.fetch_sub(1, Ordering::SeqCst);
        }
    }

    #[derive(Clone, Copy, PartialEq)]
    enum Art {
        Normal,
        /// nimmt die Verbindung an, schickt aber nie Flugdaten
        Stumm,
        /// legt gleich nach dem Öffnen wieder auf
        LegtAuf,
    }

    struct Nachbau {
        port: u16,
        /// angekommene Pakete: Art (ohne die festen oberen Bits) und Inhalt ohne Kopf
        pakete: Arc<Mutex<Vec<(u32, Vec<u8>)>>>,
        beenden: Arc<AtomicBool>,
    }

    fn paket_lesen(s: &mut TcpStream) -> Option<(u32, Vec<u8>)> {
        let mut g = [0u8; 4];
        s.read_exact(&mut g).ok()?;
        let mut rest = vec![0u8; u32::from_le_bytes(g) as usize - 4];
        s.read_exact(&mut rest).ok()?;
        Some((u32_bei(&rest, 4) & 0xFFFF, rest[12..].to_vec()))
    }

    fn nachbau(name: &'static str, art: Art, offen: Arc<Zaehler>) -> Nachbau {
        let l = TcpListener::bind("127.0.0.1:0").unwrap();
        let port = l.local_addr().unwrap().port();
        let pakete: Arc<Mutex<Vec<(u32, Vec<u8>)>>> = Arc::default();
        let beenden = Arc::new(AtomicBool::new(false));
        let (p2, b2) = (pakete.clone(), beenden.clone());
        std::thread::spawn(move || {
            for s in l.incoming() {
                let (mut s, pakete, beenden, offen) = (s.unwrap(), p2.clone(), b2.clone(), offen.clone());
                std::thread::spawn(move || {
                    offen.auf();
                    paket_lesen(&mut s);
                    let mut w = PacketWriter::new_inbound(RECV_OPEN, 4);
                    w.fixed_str(256, name).unwrap();
                    w.i32(12).i32(0).i32(0).i32(0).i32(12).i32(0).i32(0).i32(0).u32(0).u32(0);
                    s.write_all(&w.finish_inbound()).unwrap();
                    if art != Art::LegtAuf {
                        let mut aus = s.try_clone().unwrap();
                        let (an, b3) = (Arc::new(AtomicBool::new(true)), beenden.clone());
                        let an2 = an.clone();
                        std::thread::spawn(move || {
                            while an2.load(Ordering::SeqCst) {
                                if b3.load(Ordering::SeqCst) {
                                    let _ = aus.write_all(&PacketWriter::new_inbound(RECV_QUIT, 4).finish_inbound());
                                    return;
                                }
                                if art == Art::Normal {
                                    let mut w = PacketWriter::new_inbound(RECV_SIMOBJECT_DATA, 4);
                                    w.u32(REQ).u32(OBJECT_ID_USER).u32(DEF).u32(0).u32(1).u32(1).u32(WERTE.len() as u32);
                                    for k in 0..WERTE.len() {
                                        w.f64(40.0 + k as f64);
                                    }
                                    if aus.write_all(&w.finish_inbound()).is_err() {
                                        return;
                                    }
                                }
                                std::thread::sleep(Duration::from_millis(100));
                            }
                        });
                        let mut antwort = s.try_clone().unwrap();
                        while let Some((id, inhalt)) = paket_lesen(&mut s) {
                            // Fahrzeug setzen (mit und ohne Bemalung): die Anfrage steht ganz hinten
                            if inhalt.len() == 256 + 56 + 4 || inhalt.len() == 512 + 56 + 4 {
                                let mut w = PacketWriter::new_inbound(RECV_ASSIGNED_OBJECT_ID, 4);
                                w.u32(u32_bei(&inhalt, inhalt.len() - 4)).u32(777);
                                antwort.write_all(&w.finish_inbound()).unwrap();
                            }
                            pakete.lock().unwrap().push((id, inhalt));
                        }
                        an.store(false, Ordering::SeqCst);
                    }
                    offen.zu();
                });
            }
        });
        Nachbau { port, pakete, beenden }
    }

    /// Ersatz für den Weg über die Datei: verbindet immer und liefert Flugdaten
    struct Falsch(Arc<Zaehler>);
    impl Drop for Falsch {
        fn drop(&mut self) {
            self.0.zu();
        }
    }
    impl Draht for Falsch {
        fn weg(&self) -> Weg {
            Weg::Datei
        }
        fn wert(&mut self, _: u32, _: &str, _: &str) {}
        fn anfordern(&mut self, _: u32, _: u32, _: Periode, _: bool) {}
        fn schreiben(&mut self, _: u32, _: u32, _: &[f64]) {}
        fn ereignis(&mut self, _: u32, _: &str) {}
        fn ausloesen(&mut self, _: u32, _: u32) -> bool {
            true
        }
        fn setzen(&mut self, _: &str, _: f64, _: f64, _: f64, _: u32) -> Result<(), String> {
            Ok(())
        }
        fn entfernen(&mut self, _: u32) {}
        fn auflisten(&mut self, _: u32) -> bool {
            true
        }
        fn empfangen(&mut self) -> Empfang {
            Empfang::Nichts
        }
    }

    /// Die Aufträge sind für alle Sitzungen gemeinsam: Der Test, der welche stellt, läuft allein
    static AUFTRAG_TEST: std::sync::RwLock<()> = std::sync::RwLock::new(());

    /// Lässt den Dauerlauf laufen, solange `f` prüft
    fn mit_lauf(wahl: &str, port: u16, datei_da: bool, offen: &Arc<Zaehler>, f: impl FnOnce(&Sammler)) {
        let (m, stop) = (Sammler::default(), AtomicBool::new(false));
        let wege = |stumm| reihenfolge(wahl, true, datei_da, stumm);
        let oeffnen = |weg| -> Result<Option<Box<dyn Draht>>, String> {
            Ok(match weg {
                Weg::Direkt => Direkt::oeffnen_an(Some(port), &stop)?.map(|d| Box::new(d) as Box<dyn Draht>),
                Weg::Datei => {
                    offen.auf();
                    Some(Box::new(Falsch(offen.clone())))
                }
            })
        };
        std::thread::scope(|s| {
            s.spawn(|| dauerlauf(&m, &stop, &wege, &oeffnen, None, Duration::from_millis(1500)));
            let r = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| f(&m)));
            stop.store(true, Ordering::SeqCst);
            if let Err(e) = r {
                std::panic::resume_unwind(e);
            }
        });
    }

    fn ueber(weg: &'static str) -> impl Fn(&serde_json::Value) -> bool {
        move |w| w["zustand"] == "verbunden" && w["weg"] == weg
    }

    #[test]
    fn reihenfolge_der_wege() {
        use Weg::*;
        assert_eq!(reihenfolge("auto", true, true, false), [Direkt, Datei]);
        assert_eq!(reihenfolge("auto", true, true, true), [Datei, Direkt]);
        assert_eq!(reihenfolge("auto", true, false, true), [Direkt]);
        assert_eq!(reihenfolge("auto", false, true, false), [Datei]);
        assert_eq!(reihenfolge("direkt", true, true, true), [Direkt]);
        assert_eq!(reihenfolge("datei", true, true, false), [Datei]);
        assert!(reihenfolge("datei", true, false, false).is_empty());
    }

    #[test]
    fn direkt_bringt_flugdaten_uhrzeit_und_fahrzeuge() {
        let offen = Arc::new(Zaehler::default());
        let n = nachbau("SunRise", Art::Normal, offen.clone());
        let _allein = AUFTRAG_TEST.write().unwrap_or_else(|e| e.into_inner());
        mit_lauf("auto", n.port, true, &offen, |m| {
            m.warte(5, "msfs-status", ueber("direkt"));
            m.warte(5, "msfs-daten", |w| w["lat"] == 40.0 && w["lon"] == 41.0 && w["kts"] == 45.0);
            AUFTRAEGE.lock().unwrap().extend([
                Auftrag::Zeit(1_794_992_700_000.0),
                Auftrag::Setzen { id: "a".into(), titel: "Löschwagen".into(), lat: 48.5, lon: 15.5, kurs: 90.0 },
            ]);
            m.warte(5, "msfs-zeit-gesetzt", |w| w == "2026-322 09:05 UTC");
            m.warte(5, "msfs-prop", |w| w["ok"] == true);
            std::thread::sleep(Duration::from_millis(200));
            let p = n.pakete.lock().unwrap();
            let (_, auto) = p.iter().find(|(_, i)| i.len() == 512 + 56 + 4).expect("Fahrzeug nicht gesetzt");
            // Umlaute kommen als UTF-8 an, genau wie über die Datei
            assert!(auto.starts_with("Löschwagen\0".as_bytes()));
            let mut r = PacketReader::new(&auto[512..]);
            assert_eq!((r.f64().unwrap(), r.f64().unwrap()), (48.5, 15.5));
            // Blaulicht: ein Wert, 8 Byte, am neuen Fahrzeug
            assert!(p.iter().any(|(_, i)| i.len() == 28 && u32_bei(i, 0) == DEF_PROP_LICHT && u32_bei(i, 4) == 777 && u32_bei(i, 16) == 8 && f64_bei(i, 20) == 1.0));
            drop(p);
            // MSFS zu: melden und wieder warten, ohne zur Datei zu springen
            n.beenden.store(true, Ordering::SeqCst);
            m.warte(5, "msfs-status", |w| w["zustand"] == "getrennt");
            assert!(!m.hat("msfs-status", ueber("datei")));
        });
        assert_eq!(offen.1.load(Ordering::SeqCst), 1);
    }

    #[test]
    fn msfs_2020_bekommt_den_alten_befehl() {
        let n = nachbau("KittyHawk", Art::Stumm, Arc::default());
        let mut d = Direkt::oeffnen_an(Some(n.port), &AtomicBool::new(false)).unwrap().unwrap();
        assert!(!d.auflisten(REQ_ENUM));
        d.setzen("Auto", 1.0, 2.0, 3.0, 9).unwrap();
        std::thread::sleep(Duration::from_millis(200));
        assert!(n.pakete.lock().unwrap().iter().any(|(_, i)| i.len() == 256 + 56 + 4));
    }

    #[test]
    fn klappt_direkt_nicht_kommt_die_datei_und_nie_beide() {
        let _mit = AUFTRAG_TEST.read().unwrap_or_else(|e| e.into_inner());
        for art in [Art::Stumm, Art::LegtAuf] {
            let offen = Arc::new(Zaehler::default());
            let n = nachbau("SunRise", art, offen.clone());
            mit_lauf("auto", n.port, true, &offen, |m| {
                m.warte(8, "msfs-status", ueber("datei"));
                assert!(m.hat("msfs-status", ueber("direkt")));
            });
            assert_eq!(offen.1.load(Ordering::SeqCst), 1, "zwei Verbindungen zugleich");
        }
    }

    #[test]
    fn umschalter_haelt_sich_an_die_wahl() {
        let _mit = AUFTRAG_TEST.read().unwrap_or_else(|e| e.into_inner());
        let offen = Arc::new(Zaehler::default());
        let n = nachbau("SunRise", Art::Stumm, offen.clone());
        // nur direkt: bleibt dabei, auch ohne Flugdaten
        mit_lauf("direkt", n.port, true, &offen, |m| {
            m.warte(5, "msfs-status", ueber("direkt"));
            std::thread::sleep(Duration::from_secs(3));
            assert!(!m.hat("msfs-status", ueber("datei")));
        });
        // nur Datei: direkt wird gar nicht versucht
        n.pakete.lock().unwrap().clear();
        mit_lauf("datei", n.port, true, &offen, |m| m.warte(5, "msfs-status", ueber("datei")));
        assert!(n.pakete.lock().unwrap().is_empty());
        assert_eq!(offen.1.load(Ordering::SeqCst), 1);
    }

    #[test]
    fn ohne_simulator_wird_gewartet() {
        let _mit = AUFTRAG_TEST.read().unwrap_or_else(|e| e.into_inner());
        // Port, an dem niemand ist
        let port = TcpListener::bind("127.0.0.1:0").unwrap().local_addr().unwrap().port();
        mit_lauf("auto", port, false, &Arc::default(), |m| m.warte(5, "msfs-status", |w| w["zustand"] == "wartet" && w["weg"].is_null()));
    }

    #[test]
    fn stille_wird_nachgefragt_bevor_es_als_abriss_gilt() {
        let n = nachbau("SunRise", Art::Stumm, Arc::default());
        let mut d = Direkt::oeffnen_an(Some(n.port), &AtomicBool::new(false)).unwrap().unwrap();
        std::thread::sleep(Duration::from_secs(32));
        assert!(matches!(d.empfangen(), Empfang::Nichts));
        // nach 30 s einmal nachgefragt, und weil auch darauf nichts kommt: abgerissen (MSFS abgestürzt)
        assert_eq!(n.pakete.lock().unwrap().iter().filter(|(_, i)| i.len() >= 7 && u32_bei(i, 0) == 990_001 && i[4..].starts_with(b"Sim\0")).count(), 1);
        std::thread::sleep(Duration::from_secs(30));
        assert!(matches!(d.empfangen(), Empfang::Weg(_)));
    }

    #[test]
    fn abgeloester_lauf_meldet_nichts_mehr() {
        let m = Sammler::default();
        let lauf = LAUF.fetch_add(1, Ordering::SeqCst) + 1;
        let alt = NurAktuell { app: &m, lauf };
        status(&alt, "verbunden", "", None, Some(Weg::Direkt));
        LAUF.fetch_add(1, Ordering::SeqCst);
        status(&alt, "aus", "", None, None);
        assert!(m.hat("msfs-status", |w| w["zustand"] == "verbunden"));
        assert!(!m.hat("msfs-status", |w| w["zustand"] == "aus"));
    }
}
