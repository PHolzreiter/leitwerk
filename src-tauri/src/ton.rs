//! Tonausgabe im Programm: spielt Audiodaten auf einem wählbaren Ausgabegerät (Headset, Lautsprecher …).
//! Das Fenster kann das Ausgabegerät nicht wählen – deshalb spielt das Programm selbst ab (cpal).

use std::collections::{HashMap, VecDeque};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use tauri::ipc::{InvokeBody, Request};
use tauri::Manager;

/// laufende Wiedergaben (Kennung → Stopp-Schalter)
static LAUFEND: Mutex<Option<HashMap<String, Arc<AtomicBool>>>> = Mutex::new(None);

fn laufend_setzen(id: &str, stopp: Option<Arc<AtomicBool>>) {
    if let Ok(mut l) = LAUFEND.lock() {
        let m = l.get_or_insert_with(HashMap::new);
        match stopp {
            Some(s) => {
                m.insert(id.to_string(), s);
            }
            None => {
                m.remove(id);
            }
        }
    }
}

/// Namen der Ausgabegeräte
#[tauri::command]
pub fn ton_geraete() -> Vec<String> {
    cpal::default_host()
        .output_devices()
        .map(|it| it.filter_map(|d| d.name().ok()).collect())
        .unwrap_or_default()
}

fn ausgabe_geraet(name: &str) -> Result<cpal::Device, String> {
    let host = cpal::default_host();
    if !name.is_empty() {
        // Standardgerät direkt nehmen (cpal 0.15 gibt per Name gewählte Geräte unter macOS nicht frei)
        if let Some(d) = host.default_output_device().filter(|d| d.name().map(|x| x == name).unwrap_or(false)) {
            return Ok(d);
        }
        if let Ok(mut it) = host.output_devices() {
            if let Some(d) = it.find(|d| d.name().map(|x| x == name).unwrap_or(false)) {
                return Ok(d);
            }
        }
    }
    host.default_output_device().ok_or_else(|| "Kein Ausgabegerät gefunden".to_string())
}

/// einfache Umrechnung der Abtastrate (linear)
fn umrechnen(d: &[f32], von: u32, nach: u32) -> Vec<f32> {
    if von == nach || d.is_empty() || von == 0 {
        return d.to_vec();
    }
    let f = von as f64 / nach as f64;
    let n = (d.len() as f64 / f) as usize;
    (0..n)
        .map(|i| {
            let x = i as f64 * f;
            let a = x.floor() as usize;
            let b = (a + 1).min(d.len() - 1);
            let t = (x - a as f64) as f32;
            d[a] + (d[b] - d[a]) * t
        })
        .collect()
}

fn strom<T>(dev: &cpal::Device, cfg: &cpal::StreamConfig, daten: Arc<Vec<f32>>, pos: Arc<Mutex<usize>>, stopp: Arc<AtomicBool>, fertig: std::sync::mpsc::Sender<()>, kanal: Option<usize>) -> Result<cpal::Stream, String>
where
    T: cpal::SizedSample + cpal::FromSample<f32>,
{
    let kanaele = (cfg.channels as usize).max(1);
    // nur ein Kanal (Telefon links / Funk rechts) – bei Mono-Geräten immer alle
    let kanal = kanal.filter(|k| *k < kanaele && kanaele >= 2);
    let mut gemeldet = false;
    dev.build_output_stream(
        cfg,
        move |out: &mut [T], _: &cpal::OutputCallbackInfo| {
            let mut p = pos.lock().map(|g| *g).unwrap_or(usize::MAX);
            let aus = stopp.load(Ordering::Relaxed);
            for fr in out.chunks_mut(kanaele) {
                let s = if !aus && p < daten.len() { daten[p] } else { 0.0 };
                p = p.saturating_add(1);
                for (i, x) in fr.iter_mut().enumerate() {
                    *x = T::from_sample(match kanal {
                        Some(k) if k != i => 0.0,
                        _ => s,
                    });
                }
            }
            if let Ok(mut g) = pos.lock() {
                *g = p;
            }
            if (aus || p >= daten.len()) && !gemeldet {
                gemeldet = true;
                let _ = fertig.send(());
            }
        },
        |e| eprintln!("Tonausgabe: {e}"),
        None,
    )
    .map_err(|e| format!("Ausgabegerät lässt sich nicht öffnen: {e}"))
}

/// Spielt Mono-Audio bis zum Ende (oder bis zum Stopp) – blockiert den aufrufenden Faden.
pub fn spielen_blockierend(samples: Vec<f32>, rate: u32, geraet: &str, laut: f32, stopp: Arc<AtomicBool>) -> Result<(), String> {
    spielen_blockierend_kanal(samples, rate, geraet, laut, stopp, None)
}

/// Wie spielen_blockierend, aber nur auf einem Kanal (0 = links, 1 = rechts; None = alle)
pub fn spielen_blockierend_kanal(samples: Vec<f32>, rate: u32, geraet: &str, laut: f32, stopp: Arc<AtomicBool>, kanal: Option<usize>) -> Result<(), String> {
    let dev = ausgabe_geraet(geraet)?;
    let sc = dev.default_output_config().map_err(|e| format!("Ausgabegerät: {e}"))?;
    let ziel = sc.sample_rate().0;
    let fmt = sc.sample_format();
    let cfg: cpal::StreamConfig = sc.into();
    let mut d = umrechnen(&samples, rate, ziel);
    let l = laut.clamp(0.0, 2.0);
    for x in d.iter_mut() {
        *x = (*x * l).clamp(-1.0, 1.0);
    }
    // kurzer Nachlauf, damit das Ende nicht abgeschnitten wird
    d.extend(std::iter::repeat(0.0).take((ziel / 20) as usize));
    let daten = Arc::new(d);
    let pos = Arc::new(Mutex::new(0usize));
    let (tx, rx) = std::sync::mpsc::channel::<()>();
    let s = match fmt {
        cpal::SampleFormat::F32 => strom::<f32>(&dev, &cfg, daten.clone(), pos, stopp.clone(), tx, kanal),
        cpal::SampleFormat::I16 => strom::<i16>(&dev, &cfg, daten.clone(), pos, stopp.clone(), tx, kanal),
        cpal::SampleFormat::U16 => strom::<u16>(&dev, &cfg, daten.clone(), pos, stopp.clone(), tx, kanal),
        cpal::SampleFormat::I32 => strom::<i32>(&dev, &cfg, daten.clone(), pos, stopp.clone(), tx, kanal),
        f => Err(format!("Ausgabe-Format wird nicht unterstützt: {f:?}")),
    }?;
    s.play().map_err(|e| format!("Tonausgabe startet nicht: {e}"))?;
    let dauer = std::time::Duration::from_secs_f64(daten.len() as f64 / ziel.max(1) as f64 + 2.0);
    let _ = rx.recv_timeout(dauer);
    let _ = s.pause();
    drop(s);
    Ok(())
}

/// Spielt rohe Audiodaten (f32 little-endian, mono) ab und kehrt am Ende zurück.
/// Kopfzeilen: x-rate, x-geraet (URL-kodiert), x-laut (0–2), x-id (zum Stoppen), x-kanal („l“/„r“, sonst beide)
#[tauri::command]
pub async fn ton_spielen(request: Request<'_>) -> Result<(), String> {
    let InvokeBody::Raw(daten) = request.body() else {
        return Err("Keine Audiodaten".into());
    };
    let kopf = |k: &str| request.headers().get(k).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let rate: u32 = kopf("x-rate").and_then(|r| r.parse().ok()).unwrap_or(48000);
    let geraet = kopf("x-geraet").map(|g| crate::sprache::url_dekodieren(&g)).unwrap_or_default();
    let laut: f32 = kopf("x-laut").and_then(|r| r.parse().ok()).unwrap_or(1.0);
    let id = kopf("x-id").unwrap_or_default();
    let kanal = match kopf("x-kanal").as_deref() {
        Some("l") => Some(0),
        Some("r") => Some(1),
        _ => None,
    };
    let samples: Vec<f32> = daten.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
    spielen_mit_id_kanal(samples, rate, geraet, laut, id, kanal).await
}

pub async fn spielen_mit_id(samples: Vec<f32>, rate: u32, geraet: String, laut: f32, id: String) -> Result<(), String> {
    spielen_mit_id_kanal(samples, rate, geraet, laut, id, None).await
}

pub async fn spielen_mit_id_kanal(samples: Vec<f32>, rate: u32, geraet: String, laut: f32, id: String, kanal: Option<usize>) -> Result<(), String> {
    let stopp = Arc::new(AtomicBool::new(false));
    if !id.is_empty() {
        laufend_setzen(&id, Some(stopp.clone()));
    }
    let r = tauri::async_runtime::spawn_blocking(move || spielen_blockierend_kanal(samples, rate, &geraet, laut, stopp, kanal))
        .await
        .map_err(|e| e.to_string())?;
    if !id.is_empty() {
        laufend_setzen(&id, None);
    }
    r
}

// ------------------------------------------------------------ Fortlaufender Strom (Antwort in Stücken)
//
// Die Cloud-Stimme kommt in kleinen Stücken. Jedes Stück einzeln zu spielen hieße jedes Mal das Gerät neu öffnen
// (hörbare Lücken). Hier bleibt ein Gerätestrom für die ganze Antwort offen, neue Stücke werden angehängt.

/// Vorrat, bevor die Stimme beginnt bzw. nach einem Leerlauf weitergeht (Sekunden)
const VORRAT_START: f64 = 0.2;
const VORRAT_LEER: f64 = 0.15;
/// kommt so lange nichts nach, wird auch ein kleinerer Vorrat gespielt (Sekunden)
const VORRAT_WARTEN: f64 = 0.4;
/// Ein- und Ausblenden bei Lücke und Stopp (Sekunden) – gegen Knacken
const BLENDE: f64 = 0.005;

/// Was noch zu spielen ist (in der Abtastrate der Quelle) und wie
struct Vorrat {
    daten: VecDeque<f32>,
    rate: u32,
    laut: f32,
    kanal: Option<usize>,
    /// es kommt nichts mehr nach
    ende: bool,
    zuletzt: std::time::Instant,
}

struct Strom {
    vorrat: Mutex<Vorrat>,
    /// alles gespielt
    fertig: AtomicBool,
    /// das Gerät meldet einen Fehler (z. B. abgesteckt)
    fehler: AtomicBool,
    /// zählt mit, wie oft das Gerät Ton abgeholt hat
    takt: AtomicU64,
}

/// laufende Ströme (Kennung → Strom)
static STROEME: Mutex<Option<HashMap<String, Arc<Strom>>>> = Mutex::new(None);

fn strom_holen(id: &str) -> Option<Arc<Strom>> {
    STROEME.lock().ok()?.as_ref()?.get(id).cloned()
}

/// Nimmt Werte aus dem Vorrat und rechnet sie auf die Rate des Geräts um – über Stückgrenzen hinweg ohne Sprung
struct Spieler {
    ziel: f64,
    /// die zwei Werte, zwischen denen gerade gerechnet wird, und die Stelle dazwischen (0–1)
    a: f32,
    b: f32,
    stelle: f64,
    spielt: bool,
    schon_gespielt: bool,
    /// so viele Werte wurde auf den Vorrat gewartet
    gewartet: f64,
    /// Blende 0–1 und der letzte Wert (klingt bei einer Lücke weich aus)
    blende: f32,
    letzter: f32,
    laut: Option<f32>,
    /// Stille nach dem Ende, damit der Schluss nicht abgeschnitten wird
    nachlauf: f64,
}

impl Spieler {
    fn neu(ziel: u32) -> Self {
        Spieler { ziel: ziel.max(1) as f64, a: 0.0, b: 0.0, stelle: 1.0, spielt: false, schon_gespielt: false, gewartet: 0.0, blende: 0.0, letzter: 0.0, laut: None, nachlauf: 0.0 }
    }

    fn ausklingen(&mut self) -> f32 {
        self.letzter *= (-5.0 / (BLENDE * self.ziel)).exp() as f32;
        self.letzter
    }

    /// nächster Wert fürs Gerät; None = alles gespielt (samt Nachlauf)
    fn naechster(&mut self, v: &mut Vorrat, aus: bool) -> Option<f32> {
        if aus {
            return Some(self.ausklingen());
        }
        if !self.spielt {
            if v.daten.is_empty() {
                self.gewartet = 0.0;
                if v.ende {
                    self.nachlauf += 1.0;
                    if self.nachlauf > self.ziel / 20.0 {
                        return None;
                    }
                }
                return Some(self.ausklingen());
            }
            self.gewartet += 1.0;
            let noetig = if self.schon_gespielt { VORRAT_LEER } else { VORRAT_START } * v.rate as f64;
            if (v.daten.len() as f64) < noetig && !v.ende && self.gewartet < VORRAT_WARTEN * self.ziel {
                return Some(self.ausklingen());
            }
            self.spielt = true;
            self.schon_gespielt = true;
            self.gewartet = 0.0;
            self.blende = 0.0;
            self.a = 0.0;
            self.b = v.daten.pop_front().unwrap_or(0.0);
            self.stelle = 1.0;
        }
        while self.stelle >= 1.0 {
            let Some(x) = v.daten.pop_front() else {
                // Vorrat leer: Stille, bis wieder genug da ist
                self.spielt = false;
                return Some(self.ausklingen());
            };
            self.a = self.b;
            self.b = x;
            self.stelle -= 1.0;
        }
        let roh = self.a + (self.b - self.a) * self.stelle as f32;
        self.stelle += v.rate as f64 / self.ziel;
        // Lautstärke gleitet, falls der Regler während der Antwort bewegt wird
        let laut = self.laut.map(|l| l + (v.laut - l) * 0.002).unwrap_or(v.laut);
        self.laut = Some(laut);
        self.blende = (self.blende + (1.0 / (BLENDE * self.ziel)) as f32).min(1.0);
        self.letzter = (roh * laut * self.blende).clamp(-1.0, 1.0);
        Some(self.letzter)
    }
}

fn strom_fortlaufend<T>(dev: &cpal::Device, cfg: &cpal::StreamConfig, strom: Arc<Strom>, stopp: Arc<AtomicBool>) -> Result<cpal::Stream, String>
where
    T: cpal::SizedSample + cpal::FromSample<f32>,
{
    let kanaele = (cfg.channels as usize).max(1);
    let mut spieler = Spieler::neu(cfg.sample_rate.0);
    let s2 = strom.clone();
    dev.build_output_stream(
        cfg,
        move |out: &mut [T], _: &cpal::OutputCallbackInfo| {
            strom.takt.fetch_add(1, Ordering::Relaxed);
            let aus = stopp.load(Ordering::Relaxed);
            let Ok(mut v) = strom.vorrat.lock() else {
                out.fill(T::from_sample(0.0));
                return;
            };
            let kanal = v.kanal.filter(|k| *k < kanaele && kanaele >= 2);
            for fr in out.chunks_mut(kanaele) {
                let s = spieler.naechster(&mut v, aus).unwrap_or_else(|| {
                    strom.fertig.store(true, Ordering::Relaxed);
                    0.0
                });
                for (i, x) in fr.iter_mut().enumerate() {
                    *x = T::from_sample(match kanal {
                        Some(k) if k != i => 0.0,
                        _ => s,
                    });
                }
            }
        },
        move |e| {
            eprintln!("Tonausgabe: {e}");
            s2.fehler.store(true, Ordering::Relaxed);
        },
        None,
    )
    .map_err(|e| format!("Ausgabegerät lässt sich nicht öffnen: {e}"))
}

fn strom_oeffnen(geraet: &str, strom: Arc<Strom>, stopp: Arc<AtomicBool>) -> Result<cpal::Stream, String> {
    let dev = ausgabe_geraet(geraet)?;
    let sc = dev.default_output_config().map_err(|e| format!("Ausgabegerät: {e}"))?;
    let fmt = sc.sample_format();
    let cfg: cpal::StreamConfig = sc.into();
    let s = match fmt {
        cpal::SampleFormat::F32 => strom_fortlaufend::<f32>(&dev, &cfg, strom, stopp),
        cpal::SampleFormat::I16 => strom_fortlaufend::<i16>(&dev, &cfg, strom, stopp),
        cpal::SampleFormat::U16 => strom_fortlaufend::<u16>(&dev, &cfg, strom, stopp),
        cpal::SampleFormat::I32 => strom_fortlaufend::<i32>(&dev, &cfg, strom, stopp),
        f => Err(format!("Ausgabe-Format wird nicht unterstützt: {f:?}")),
    }?;
    s.play().map_err(|e| format!("Tonausgabe startet nicht: {e}"))?;
    Ok(s)
}

/// Räumt die Kennung immer weg, auch wenn der Faden mit einem Fehler endet
struct Abmelden(String);
impl Drop for Abmelden {
    fn drop(&mut self) {
        if let Ok(mut m) = STROEME.lock() {
            if let Some(m) = m.as_mut() {
                m.remove(&self.0);
            }
        }
        laufend_setzen(&self.0, None);
    }
}

/// Neuen Strom öffnen. Er schließt sich selbst: am Ende, bei Stopp, bei einem Gerätefehler, wenn 5 s nichts
/// nachkommt oder wenn das Fenster weg ist.
fn strom_starten(id: String, geraet: String, vorrat: Vorrat, fenster_da: impl Fn() -> bool + Send + 'static) -> Result<(), String> {
    use std::time::{Duration, Instant};
    let strom = Arc::new(Strom { vorrat: Mutex::new(vorrat), fertig: AtomicBool::new(false), fehler: AtomicBool::new(false), takt: AtomicU64::new(0) });
    let stopp = Arc::new(AtomicBool::new(false));
    laufend_setzen(&id, Some(stopp.clone()));
    if let Ok(mut m) = STROEME.lock() {
        m.get_or_insert_with(HashMap::new).insert(id.clone(), strom.clone());
    }
    let (tx, rx) = std::sync::mpsc::channel::<Result<(), String>>();
    let stopp2 = stopp.clone();
    // der Audiostrom darf den Faden nicht wechseln (macOS) – eigener Faden bis zum Ende
    std::thread::spawn(move || {
        let _abmelden = Abmelden(id);
        let s = match strom_oeffnen(&geraet, strom.clone(), stopp.clone()) {
            Ok(s) => s,
            Err(e) => {
                let _ = tx.send(Err(e));
                return;
            }
        };
        let _ = tx.send(Ok(()));
        let (mut takt, mut takt_seit) = (0u64, Instant::now());
        loop {
            std::thread::sleep(Duration::from_millis(20));
            if stopp.load(Ordering::Relaxed) {
                // kurz ausblenden lassen
                std::thread::sleep(Duration::from_millis(20));
                break;
            }
            if strom.fertig.load(Ordering::Relaxed) || strom.fehler.load(Ordering::Relaxed) || !fenster_da() {
                break;
            }
            // das Gerät holt keinen Ton mehr ab (abgesteckt, ohne es zu melden)
            let t = strom.takt.load(Ordering::Relaxed);
            if t != takt {
                takt = t;
                takt_seit = Instant::now();
            } else if takt_seit.elapsed() > Duration::from_secs(3) {
                break;
            }
            let verlassen = strom.vorrat.lock().map(|v| v.daten.is_empty() && v.zuletzt.elapsed() > Duration::from_secs(5)).unwrap_or(true);
            if verlassen {
                break;
            }
        }
        let _ = s.pause();
        drop(s);
    });
    rx.recv_timeout(Duration::from_secs(5)).unwrap_or_else(|_| {
        stopp2.store(true, Ordering::Relaxed);
        Err("Ausgabegerät antwortet nicht".into())
    })
}

/// Hängt ein Stück an den Strom mit dieser Kennung an (Kopfzeilen wie ton_spielen, dazu x-beginn: „1“ öffnet ihn).
/// false = den Strom gibt es nicht mehr. Gestoppt wird mit ton_stopp.
#[tauri::command]
pub async fn ton_strom(fenster: tauri::WebviewWindow, request: Request<'_>) -> Result<bool, String> {
    let InvokeBody::Raw(daten) = request.body() else {
        return Err("Keine Audiodaten".into());
    };
    let kopf = |k: &str| request.headers().get(k).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let rate: u32 = kopf("x-rate").and_then(|r| r.parse().ok()).filter(|r| *r > 0).unwrap_or(24000);
    let laut = kopf("x-laut").and_then(|r| r.parse::<f32>().ok()).unwrap_or(1.0).clamp(0.0, 2.0);
    let id = kopf("x-id").filter(|i| !i.is_empty()).ok_or("Kennung fehlt")?;
    let kanal = match kopf("x-kanal").as_deref() {
        Some("l") => Some(0),
        Some("r") => Some(1),
        _ => None,
    };
    let samples = daten.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]]));
    if kopf("x-beginn").as_deref() == Some("1") {
        let geraet = kopf("x-geraet").map(|g| crate::sprache::url_dekodieren(&g)).unwrap_or_default();
        let vorrat = Vorrat { daten: samples.collect(), rate, laut, kanal, ende: false, zuletzt: std::time::Instant::now() };
        let (app, name) = (fenster.app_handle().clone(), fenster.label().to_string());
        let da = move || app.get_webview_window(&name).is_some();
        tauri::async_runtime::spawn_blocking(move || strom_starten(id, geraet, vorrat, da)).await.map_err(|e| e.to_string())??;
        return Ok(true);
    }
    let Some(s) = strom_holen(&id) else { return Ok(false) };
    if s.fehler.load(Ordering::Relaxed) {
        return Ok(false);
    }
    let mut v = s.vorrat.lock().map_err(|_| "Tonausgabe blockiert".to_string())?;
    v.daten.extend(samples);
    v.rate = rate;
    v.laut = laut;
    v.kanal = kanal;
    v.zuletzt = std::time::Instant::now();
    Ok(true)
}

/// Es kommt nichts mehr nach: fertig spielen und schließen. Kehrt zurück, wenn alles gespielt ist.
#[tauri::command]
pub async fn ton_strom_ende(id: String) {
    if let Some(s) = strom_holen(&id) {
        if let Ok(mut v) = s.vorrat.lock() {
            v.ende = true;
        }
    }
    while strom_holen(&id).is_some() {
        tokio::time::sleep(std::time::Duration::from_millis(30)).await;
    }
}

/// Wiedergabe beenden (Kennung oder leer = alle)
#[tauri::command]
pub fn ton_stopp(id: String) {
    if let Ok(l) = LAUFEND.lock() {
        if let Some(m) = l.as_ref() {
            for (k, s) in m.iter() {
                if id.is_empty() || k == &id || (id.ends_with('*') && k.starts_with(id.trim_end_matches('*'))) {
                    s.store(true, Ordering::Relaxed);
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn vorrat(rate: u32, daten: Vec<f32>, ende: bool) -> Vorrat {
        Vorrat { daten: daten.into(), rate, laut: 1.0, kanal: None, ende, zuletzt: std::time::Instant::now() }
    }
    fn sinus(ab: usize, n: usize) -> Vec<f32> {
        (ab..ab + n).map(|i| (2.0 * std::f32::consts::PI * 200.0 * i as f32 / 24000.0).sin() * 0.5).collect()
    }
    fn groesster_sprung(v: &[f32]) -> f32 {
        v.windows(2).fold(0f32, |m, w| m.max((w[1] - w[0]).abs()))
    }

    #[test]
    fn strom_stueckgrenzen_ohne_sprung() {
        // 1 s in ungeraden Stücken, 24 → 44,1 kHz: gleich wie an einem Stück, kein Sprung an den Grenzen
        let mut sp = Spieler::neu(44100);
        let mut v = vorrat(24000, vec![], false);
        let (mut aus, mut ab) = (Vec::new(), 0);
        while ab < 24000 {
            let n = 977.min(24000 - ab);
            v.daten.extend(sinus(ab, n));
            ab += n;
            // langsamer abholen als liefern: kein Leerlauf
            for _ in 0..1500 {
                aus.push(sp.naechster(&mut v, false).unwrap());
            }
        }
        v.ende = true;
        while let Some(x) = sp.naechster(&mut v, false) {
            aus.push(x);
        }
        assert!(groesster_sprung(&aus) < 0.02, "{}", groesster_sprung(&aus));
        let mut ganz = Spieler::neu(44100);
        let mut g = vorrat(24000, sinus(0, 24000), true);
        let mut einmal = Vec::new();
        while let Some(x) = ganz.naechster(&mut g, false) {
            einmal.push(x);
        }
        let start = aus.iter().position(|x| *x != 0.0).unwrap();
        let start1 = einmal.iter().position(|x| *x != 0.0).unwrap();
        for (x, y) in aus[start..].iter().zip(&einmal[start1..]) {
            assert!((x - y).abs() < 1e-4, "{x} {y}");
        }
    }

    #[test]
    fn strom_wartet_auf_vorrat_und_geht_nach_leerlauf_weiter() {
        let mut sp = Spieler::neu(48000);
        let mut v = vorrat(24000, sinus(0, 2400), false);
        // 100 ms Vorrat sind zu wenig: noch Stille
        let mut aus: Vec<f32> = (0..4800).map(|_| sp.naechster(&mut v, false).unwrap()).collect();
        assert!(aus.iter().all(|x| *x == 0.0));
        v.daten.extend(sinus(2400, 2400));
        // 200 ms da: spielt, läuft dann leer (Stille ohne Knacken)
        aus.extend((0..14400).map(|_| sp.naechster(&mut v, false).unwrap()));
        assert!(aus.iter().any(|x| x.abs() > 0.4));
        assert!(aus.last().unwrap().abs() < 1e-3);
        // danach geht es weiter
        v.daten.extend(sinus(0, 6000));
        let weiter: Vec<f32> = (0..9600).map(|_| sp.naechster(&mut v, false).unwrap()).collect();
        assert!(weiter.iter().any(|x| x.abs() > 0.4));
        aus.extend(weiter);
        assert!(groesster_sprung(&aus) < 0.03, "{}", groesster_sprung(&aus));
    }

    #[test]
    fn strom_kleiner_rest_wird_gespielt() {
        // kommt nichts nach, wird auch ein kleiner Vorrat gespielt – ohne auf das Ende zu warten
        let mut sp = Spieler::neu(48000);
        let mut v = vorrat(24000, sinus(0, 1200), false);
        let aus: Vec<f32> = (0..28800).map(|_| sp.naechster(&mut v, false).unwrap()).collect();
        assert!(aus.iter().any(|x| x.abs() > 0.4));
        assert!(v.daten.is_empty());
    }

    #[test]
    fn strom_stopp_blendet_aus() {
        let mut sp = Spieler::neu(48000);
        let mut v = vorrat(24000, sinus(0, 24000), false);
        let mut aus: Vec<f32> = (0..4900).map(|_| sp.naechster(&mut v, false).unwrap()).collect();
        aus.extend((0..960).map(|_| sp.naechster(&mut v, true).unwrap()));
        assert!(aus.last().unwrap().abs() < 1e-4);
        assert!(groesster_sprung(&aus) < 0.03);
    }

    /// braucht ein Ausgabegerät: cargo test strom_am_geraet -- --ignored
    #[test]
    #[ignore]
    fn strom_am_geraet() {
        let id = "stimme-live-test-1";
        strom_starten(id.into(), String::new(), vorrat(24000, vec![0.0; 12000], true), || true).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(1500));
        assert!(strom_holen(id).is_none(), "Strom bleibt nach dem Ende offen");
        strom_starten(id.into(), String::new(), vorrat(24000, vec![0.0; 240000], false), || true).unwrap();
        ton_stopp("stimme-live-*".into());
        std::thread::sleep(std::time::Duration::from_millis(500));
        assert!(strom_holen(id).is_none(), "Strom bleibt nach dem Stopp offen");
        // niemand schickt mehr etwas (Fenster neu geladen)
        strom_starten(id.into(), String::new(), vorrat(24000, vec![], false), || true).unwrap();
        std::thread::sleep(std::time::Duration::from_millis(6000));
        assert!(strom_holen(id).is_none(), "verlassener Strom bleibt offen");
    }
}
