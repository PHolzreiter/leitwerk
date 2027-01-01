//! Spracheingabe: Whisper (whisper.cpp) läuft lokal im Programm – ohne Internet.
//! Das Sprachmodell wird einmalig von Hugging Face in den Datenordner geladen.
//! Neu (Test): Parakeet TDT v3 über sherpa-onnx – deutlich schneller auf dem Prozessor, auch ohne Grafikkarte.

use std::path::PathBuf;
use std::sync::Mutex;

use futures_util::StreamExt;
use serde::Serialize;
use tauri::ipc::{Channel, InvokeBody, Request};
use tauri::Manager;
use whisper_rs::{FullParams, SamplingStrategy, WhisperContext, WhisperContextParameters};

/// Bekannte Modelle (Dateiname bei Hugging Face, ggerganov/whisper.cpp)
const MODELLE: &[&str] = &["ggml-base.bin", "ggml-small.bin", "ggml-large-v3-turbo-q5_0.bin", PARAKEET];

/// Parakeet TDT 0.6B v3 (int8, mehrsprachig mit Deutsch) – Paket von sherpa-onnx, entpackt in einen eigenen Ordner
const PARAKEET: &str = "parakeet-tdt-0.6b-v3";
const PARAKEET_PAKET: &str = "sherpa-onnx-nemo-parakeet-tdt-0.6b-v3-int8";

/// geladene Parakeet-Erkennung (bleibt im Speicher)
static PARAKEET_REC: Mutex<Option<sherpa_rs::transducer::TransducerRecognizer>> = Mutex::new(None);

fn parakeet_da(dir: &std::path::Path) -> bool {
    let d = dir.join(PARAKEET_PAKET);
    ["encoder.int8.onnx", "decoder.int8.onnx", "joiner.int8.onnx", "tokens.txt"].iter().all(|f| d.join(f).is_file())
}

fn modell_da(dir: &std::path::Path, name: &str) -> bool {
    if name == PARAKEET {
        parakeet_da(dir)
    } else {
        dir.join(name).is_file()
    }
}

fn parakeet_laden(dir: &std::path::Path) -> Result<(), String> {
    let mut g = PARAKEET_REC.lock().map_err(|_| "Spracherkennung ist blockiert".to_string())?;
    if g.is_some() {
        return Ok(());
    }
    if !parakeet_da(dir) {
        return Err("Die Spracherkennung ist noch nicht geladen. Das geht unter Einstellungen › Mein Platz › Einrichten".into());
    }
    let d = dir.join(PARAKEET_PAKET);
    let s = |f: &str| d.join(f).to_string_lossy().into_owned();
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).clamp(1, 8) as i32;
    let cfg = sherpa_rs::transducer::TransducerConfig {
        encoder: s("encoder.int8.onnx"),
        decoder: s("decoder.int8.onnx"),
        joiner: s("joiner.int8.onnx"),
        tokens: s("tokens.txt"),
        num_threads: threads,
        sample_rate: 16_000,
        feature_dim: 80,
        model_type: "nemo_transducer".to_string(),
        decoding_method: "greedy_search".to_string(),
        ..Default::default()
    };
    let r = sherpa_rs::transducer::TransducerRecognizer::new(cfg).map_err(|e| format!("Spracherkennung lässt sich nicht laden: {e}"))?;
    *g = Some(r);
    Ok(())
}

fn parakeet_erkennen(dir: PathBuf, audio: Vec<f32>) -> Result<String, String> {
    parakeet_laden(&dir)?;
    let mut g = PARAKEET_REC.lock().map_err(|_| "Spracherkennung ist blockiert".to_string())?;
    let r = g.as_mut().ok_or("Spracherkennung fehlt")?;
    // kurze Stille davor und danach hilft dem Modell beim ersten und letzten Wort
    let mut a = vec![0f32; 4800];
    a.extend_from_slice(&audio);
    a.extend(std::iter::repeat(0f32).take(4800));
    Ok(r.transcribe(16_000, &a).trim().to_string())
}

/// Sprachmodell schon vor dem ersten Sprechen in den Speicher holen (sonst dauert die erste Erkennung länger)
#[tauri::command]
pub async fn sprache_vorladen(app: tauri::AppHandle, name: String) -> Result<(), String> {
    pruefe_name(&name)?;
    let dir = modell_ordner(&app)?;
    if !modell_da(&dir, &name) {
        return Ok(());
    }
    tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
        if name == PARAKEET {
            return parakeet_laden(&dir);
        }
        let mut k = KONTEXT.lock().map_err(|_| "Spracherkennung ist blockiert".to_string())?;
        if k.as_ref().map(|(n, _)| n != &name).unwrap_or(true) {
            let pfad = dir.join(&name);
            let ctx = kontext_laden(&pfad)?;
            *k = Some((name, ctx));
        }
        Ok(())
    })
    .await
    .map_err(|e| e.to_string())?
}

/// geladenes Modell (Dateiname, Kontext) – bleibt im Speicher, damit die Erkennung schnell startet
static KONTEXT: Mutex<Option<(String, WhisperContext)>> = Mutex::new(None);

fn modell_ordner(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    // in der Beta gemeinsam mit der normalen Version (große Downloads)
    let dir = crate::beta::gemeinsam(app)?.join("sprache");
    std::fs::create_dir_all(&dir).map_err(|e| format!("Datenordner nicht anlegbar: {e}"))?;
    Ok(dir)
}

fn pruefe_name(name: &str) -> Result<(), String> {
    if MODELLE.contains(&name) {
        Ok(())
    } else {
        Err(format!("Unbekannte Spracherkennung: {name}"))
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct SpracheStatus {
    /// vorhandene Modelle (Dateinamen)
    modelle: Vec<String>,
    ordner: String,
}

#[tauri::command]
pub fn sprache_status(app: tauri::AppHandle) -> Result<SpracheStatus, String> {
    let dir = modell_ordner(&app)?;
    let modelle = MODELLE
        .iter()
        .filter(|m| modell_da(&dir, m))
        .map(|m| m.to_string())
        .collect();
    Ok(SpracheStatus { modelle, ordner: dir.to_string_lossy().into_owned() })
}

#[derive(Serialize, Clone)]
pub struct SpracheFortschritt {
    done: u64,
    total: u64,
}

/// Lädt ein Sprachmodell herunter (erst als .teil-Datei, am Ende umbenannt).
#[tauri::command]
pub async fn sprache_modell_laden(app: tauri::AppHandle, name: String, on_progress: Channel<SpracheFortschritt>) -> Result<(), String> {
    use std::io::Write;
    pruefe_name(&name)?;
    let dir = modell_ordner(&app)?;
    let ziel = dir.join(&name);
    let teil = dir.join(format!("{name}.teil"));
    let url = if name == PARAKEET {
        format!("https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/{PARAKEET_PAKET}.tar.bz2")
    } else {
        format!("https://huggingface.co/ggerganov/whisper.cpp/resolve/main/{name}")
    };
    let client = reqwest::Client::builder()
        .user_agent(concat!("LeitWerk/", env!("CARGO_PKG_VERSION")))
        .build()
        .map_err(|e| e.to_string())?;
    let r = client.get(&url).send().await.map_err(|e| format!("Download fehlgeschlagen: {e}"))?;
    if !r.status().is_success() {
        return Err(format!("Download fehlgeschlagen (HTTP {})", r.status().as_u16()));
    }
    let total = r.content_length().unwrap_or(0);
    let mut f = std::fs::File::create(&teil).map_err(|e| e.to_string())?;
    let mut done = 0u64;
    let mut last = 0u64;
    let mut s = r.bytes_stream();
    while let Some(chunk) = s.next().await {
        let chunk = chunk.map_err(|e| format!("Download abgebrochen: {e}"))?;
        f.write_all(&chunk).map_err(|e| e.to_string())?;
        done += chunk.len() as u64;
        if done - last > 2_000_000 || done == total {
            last = done;
            let _ = on_progress.send(SpracheFortschritt { done, total });
        }
    }
    drop(f);
    if total > 0 && done != total {
        let _ = std::fs::remove_file(&teil);
        return Err("Download unvollständig – bitte nochmal versuchen".into());
    }
    if name == PARAKEET {
        // Paket entpacken (eigener Ordner im Sprach-Ordner)
        let d2 = dir.clone();
        let t2 = teil.clone();
        tauri::async_runtime::spawn_blocking(move || -> Result<(), String> {
            let f = std::fs::File::open(&t2).map_err(|e| e.to_string())?;
            let mut a = tar::Archive::new(bzip2::read::BzDecoder::new(std::io::BufReader::new(f)));
            a.unpack(&d2).map_err(|e| format!("Entpacken fehlgeschlagen: {e}"))?;
            Ok(())
        })
        .await
        .map_err(|e| e.to_string())??;
        let _ = std::fs::remove_file(&teil);
        if !parakeet_da(&dir) {
            return Err("Paket der Spracherkennung ist unvollständig".into());
        }
        return Ok(());
    }
    std::fs::rename(&teil, &ziel).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn sprache_modell_loeschen(app: tauri::AppHandle, name: String) -> Result<(), String> {
    pruefe_name(&name)?;
    let dir = modell_ordner(&app)?;
    if let Ok(mut k) = KONTEXT.lock() {
        if k.as_ref().map(|(n, _)| n == &name).unwrap_or(false) {
            *k = None;
        }
    }
    if name == PARAKEET {
        if let Ok(mut g) = PARAKEET_REC.lock() {
            *g = None;
        }
        let d = dir.join(PARAKEET_PAKET);
        if d.exists() {
            std::fs::remove_dir_all(d).map_err(|e| e.to_string())?;
        }
        return Ok(());
    }
    let p = dir.join(&name);
    if p.exists() {
        std::fs::remove_file(p).map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// Grafikkarte für die Erkennung: true = das Modell läuft auf der Grafikkarte (Vulkan unter Windows, Metal am Mac)
static GPU_AKTIV: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);
/// nur für Messungen (tools): Beam-Suche auch auf dem Prozessor
static BEAM_ERZWINGEN: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// Merkzettel neben den Modellen: liegt er beim Start noch da, ist das Programm beim letzten Versuch mit der
/// Grafikkarte abgestürzt (Treiber) – dann rechnet die Erkennung ab jetzt auf dem Prozessor.
static GPU_MARKE: Mutex<Option<PathBuf>> = Mutex::new(None);

fn gpu_marke_weg() {
    if let Ok(mut m) = GPU_MARKE.lock() {
        if let Some(p) = m.take() {
            let _ = std::fs::remove_file(p);
        }
    }
}

/// Whisper-Modell laden: zuerst mit Grafikkarte (wenn eingebaut), bei Fehlern auf dem Prozessor
fn kontext_laden(pfad: &std::path::Path) -> Result<WhisperContext, String> {
    let p = pfad.to_str().ok_or("Ungültiger Pfad")?;
    if cfg!(any(feature = "gpu-vulkan", target_os = "macos")) && std::env::var_os("LEITWERK_OHNE_GPU").is_none() {
        let marke = pfad.with_file_name("grafikkarte-versuch.txt");
        let abgestuerzt = cfg!(feature = "gpu-vulkan") && marke.exists();
        if abgestuerzt {
            eprintln!("Spracherkennung: beim letzten Versuch mit der Grafikkarte abgestürzt – rechne auf dem Prozessor");
        } else {
            // die Marke bleibt liegen, bis die erste Erkennung auf der Grafikkarte geklappt hat
            if cfg!(feature = "gpu-vulkan") && std::fs::write(&marke, "Spracherkennung mit Grafikkarte gestartet").is_ok() {
                if let Ok(mut m) = GPU_MARKE.lock() {
                    *m = Some(marke.clone());
                }
            }
            let mut cp = WhisperContextParameters::default();
            cp.use_gpu(true);
            if let Ok(ctx) = WhisperContext::new_with_params(p, cp) {
                GPU_AKTIV.store(true, std::sync::atomic::Ordering::Relaxed);
                return Ok(ctx);
            }
            gpu_marke_weg();
        }
    }
    let mut cp = WhisperContextParameters::default();
    cp.use_gpu(false);
    let ctx = WhisperContext::new_with_params(p, cp).map_err(|e| format!("Spracherkennung lässt sich nicht laden: {e:?}"))?;
    GPU_AKTIV.store(false, std::sync::atomic::Ordering::Relaxed);
    Ok(ctx)
}

/// Läuft die Erkennung auf der Grafikkarte? (für Einstellungen und Protokoll)
#[tauri::command]
pub fn sprache_gpu() -> bool {
    GPU_AKTIV.load(std::sync::atomic::Ordering::Relaxed)
}

/// Ergebnis der Erkennung: Text und wie sicher sich das Modell ist (0–1, Mittel der Wort-Wahrscheinlichkeiten)
struct Ergebnis {
    text: String,
    sicherheit: f32,
}

/// Zielpegel der gesprochenen Teile für die Erkennung (Mittel, −20 dBFS)
const ZIEL_PEGEL: f32 = 0.1;

/// Ein Faktor für die ganze Aufnahme (16 kHz): Mittel der gesprochenen Teile auf ZIEL_PEGEL, lauter und leiser.
/// Stille zählt nicht mit, höchstens 8-fach, Spitze höchstens 0,9; Rauschen und Stille werden nicht angehoben.
fn pegel_faktor(audio: &[f32]) -> f32 {
    let spitze = audio.iter().fold(0f32, |m, x| m.max(x.abs()));
    if spitze <= 0.0 {
        return 1.0;
    }
    // Stücke zu 20 ms, nach Lautstärke sortiert
    let mut q: Vec<f32> = audio.chunks(320).map(|c| c.iter().map(|x| x * x).sum::<f32>() / c.len() as f32).collect();
    q.sort_by(|a, b| b.total_cmp(a));
    // laut = fünftlautestes Stück (ein kurzes Klicken zählt nicht), leise = Grundrauschen
    let laut = q[4.min(q.len() - 1)].sqrt();
    let leise = q[q.len() * 9 / 10].sqrt();
    let sprache = laut > 0.002 && laut > leise * 2.0;
    let schwelle = (laut * 0.2).max(leise * 1.5);
    let (mut summe, mut zahl) = (0f32, 0u32);
    for x in q.iter().filter(|x| !sprache || x.sqrt() >= schwelle) {
        summe += x;
        zahl += 1;
    }
    let mittel = (summe / zahl.max(1) as f32).sqrt().max(1e-6);
    (ZIEL_PEGEL / mittel).min(if sprache { 8.0 } else { 1.0 }).min(0.9 / spitze)
}

/// Aufnahme für die Erkennung vorbereiten: auf gleichen Pegel bringen, kurze Stille davor und danach
fn vorbereiten(audio: &[f32]) -> Vec<f32> {
    let faktor = pegel_faktor(audio);
    let mut a = vec![0f32; 3200];
    a.extend(audio.iter().map(|x| (x * faktor).clamp(-1.0, 1.0)));
    a.extend(std::iter::repeat(0f32).take(6400));
    a
}

fn erkennen_blockierend(pfad: PathBuf, name: String, audio: Vec<f32>, hinweis: String) -> Result<Ergebnis, String> {
    if name == PARAKEET {
        let dir = pfad.parent().map(|p| p.to_path_buf()).ok_or("Ungültiger Pfad")?;
        return parakeet_erkennen(dir, audio).map(|text| Ergebnis { text, sicherheit: 1.0 });
    }
    let mut k = KONTEXT.lock().map_err(|_| "Spracherkennung ist blockiert".to_string())?;
    if k.as_ref().map(|(n, _)| n != &name).unwrap_or(true) {
        *k = None;
        let ctx = kontext_laden(&pfad)?;
        *k = Some((name.clone(), ctx));
    }
    let (_, ctx) = k.as_ref().ok_or("Spracherkennung fehlt")?;
    let mut state = ctx.create_state().map_err(|e| format!("Spracherkennung startet nicht: {e:?}"))?;
    let gpu = GPU_AKTIV.load(std::sync::atomic::Ordering::Relaxed);
    // mit Grafikkarte gründlicher (mehrere Fassungen vergleichen), auf dem Prozessor schnell
    let beam = gpu || BEAM_ERZWINGEN.load(std::sync::atomic::Ordering::Relaxed);
    let strategie = if beam { SamplingStrategy::BeamSearch { beam_size: 5, patience: -1.0 } } else { SamplingStrategy::Greedy { best_of: 1 } };
    let mut p = FullParams::new(strategie);
    let threads = std::thread::available_parallelism().map(|n| n.get()).unwrap_or(4).clamp(1, 8) as i32;
    p.set_n_threads(threads);
    p.set_language(Some("de"));
    p.set_translate(false);
    p.set_no_context(true);
    p.set_suppress_blank(true);
    p.set_suppress_nst(true);
    p.set_temperature(0.0);
    p.set_print_special(false);
    p.set_print_progress(false);
    p.set_print_realtime(false);
    p.set_print_timestamps(false);
    if !hinweis.is_empty() {
        p.set_initial_prompt(&hinweis);
    }
    let a = vorbereiten(&audio);
    state.full(p, &a).map_err(|e| format!("Spracherkennung fehlgeschlagen: {e:?}"))?;
    let n = state.full_n_segments().map_err(|e| format!("{e:?}"))?;
    let eot = ctx.token_eot();
    let mut text = String::new();
    let (mut summe, mut zahl) = (0f64, 0u32);
    for i in 0..n {
        if let Ok(t) = state.full_get_segment_text(i) {
            text.push_str(&t);
        }
        let nt = state.full_n_tokens(i).unwrap_or(0);
        for j in 0..nt {
            let id = state.full_get_token_id(i, j).unwrap_or(eot);
            if id >= eot {
                continue;
            }
            let pr = state.full_get_token_prob(i, j).unwrap_or(0.0).clamp(1e-4, 1.0);
            summe += (pr as f64).ln();
            zahl += 1;
        }
    }
    let sicherheit = if zahl > 0 { (summe / zahl as f64).exp() as f32 } else { 0.0 };
    // erste Erkennung auf der Grafikkarte hat geklappt: kein Absturz zu befürchten
    gpu_marke_weg();
    Ok(Ergebnis { text: text.trim().to_string(), sicherheit })
}

/// Erkennt gesprochenen Text. Rohdaten: 16 kHz Mono, f32 little-endian.
/// Kopfzeilen: x-modell (Dateiname), x-hinweis (Fachbegriffe/Ortsnamen, URL-kodiert)
#[tauri::command]
pub async fn sprache_erkennen(app: tauri::AppHandle, request: Request<'_>) -> Result<String, String> {
    let InvokeBody::Raw(daten) = request.body() else {
        return Err("Keine Audiodaten".into());
    };
    let kopf = |k: &str| request.headers().get(k).and_then(|v| v.to_str().ok()).map(|s| s.to_string());
    let name = kopf("x-modell").unwrap_or_else(|| MODELLE[2].to_string());
    pruefe_name(&name)?;
    let hinweis = kopf("x-hinweis").map(|h| url_dekodieren(&h)).unwrap_or_default();
    let pfad = modell_ordner(&app)?.join(&name);
    if !modell_da(&modell_ordner(&app)?, &name) {
        return Err("Die Spracherkennung ist noch nicht geladen. Das geht unter Einstellungen › Mein Platz › Einrichten".into());
    }
    let audio: Vec<f32> = daten.chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
    if audio.len() < 1600 {
        return Ok(String::new());
    }
    tauri::async_runtime::spawn_blocking(move || erkennen_blockierend(pfad, name, audio, hinweis).map(|e| e.text))
        .await
        .map_err(|e| e.to_string())?
}

/// einfache %XX-Dekodierung (Kopfzeilen dürfen keine Umlaute enthalten)
pub fn url_dekodieren(s: &str) -> String {
    let b = s.as_bytes();
    let mut out = Vec::with_capacity(b.len());
    let mut i = 0;
    while i < b.len() {
        if b[i] == b'%' && i + 2 < b.len() {
            if let Ok(v) = u8::from_str_radix(&s[i + 1..i + 3], 16) {
                out.push(v);
                i += 3;
                continue;
            }
        }
        out.push(b[i]);
        i += 1;
    }
    String::from_utf8_lossy(&out).into_owned()
}

// ------------------------------------------------------------ Aufnahme (Mikrofon direkt im Programm)
//
// Das Fenster (WebView) darf auf dem Mac das Mikrofon nicht öffnen – deshalb nimmt das Programm
// selbst auf (CoreAudio bzw. WASAPI über cpal) und gibt nur den erkannten Text zurück.

use cpal::traits::{DeviceTrait, HostTrait, StreamTrait};
use cpal::Sample;
use std::sync::atomic::{AtomicU32, Ordering};
use std::sync::Arc;

/// Zählt Werte am Anschlag: Ist das Mikrofon zu laut eingestellt, sind die Wellen oben flach abgeschnitten
/// (mehrere Werte hintereinander am Anschlag). Das lässt sich nachträglich nicht mehr reparieren.
#[derive(Default)]
struct Anschlag {
    /// so viele Werte hintereinander gerade am Anschlag
    folge: u64,
    am_anschlag: u64,
    gesprochen: u64,
}

impl Anschlag {
    fn dazu(&mut self, d: &[f32]) {
        for x in d {
            let a = x.abs();
            if a > 0.01 {
                self.gesprochen += 1;
            }
            if a >= 0.985 {
                self.folge += 1;
                if self.folge == 3 {
                    self.am_anschlag += 3;
                } else if self.folge > 3 {
                    self.am_anschlag += 1;
                }
            } else {
                self.folge = 0;
            }
        }
    }
    /// viele Werte am Anschlag: mindestens 0,5 % des Gesprochenen und zusammen 5 ms (ein einzelner Stoß zählt nicht)
    fn uebersteuert(&self, rate: u32) -> bool {
        self.am_anschlag * 200 >= self.gesprochen && self.am_anschlag > rate as u64 / 200
    }
}

struct Aufnahme {
    id: u32,
    /// wer aufnimmt: „eingabe“ (Spracheingabe), „funk“ (Sprechfunk), „live“ (Freisprechen mit dem Cloud-Anrufer)
    besitz: &'static str,
    seit: std::time::Instant,
    /// letztes Lebenszeichen des Fensters, das die Aufnahme hält (Sprechtaste gedrückt, Anruf läuft)
    lebt: std::time::Instant,
    stopp: std::sync::mpsc::Sender<()>,
    faden: std::thread::JoinHandle<()>,
    daten: Arc<Mutex<Vec<f32>>>,
    /// nur „live“: dort wird die Aufnahme nicht aufgehoben, deshalb gleich mitgezählt
    anschlag: Arc<Mutex<Anschlag>>,
    rate: u32,
}

/// Laufende Aufnahmen: mehrere gleichzeitig (Funk und Freisprechen), jede mit eigener Nummer.
/// Eine Aufnahme beendet nie still eine andere – beendet wird nur über ihre Nummer.
static AUFNAHMEN: Mutex<Vec<Aufnahme>> = Mutex::new(Vec::new());
static NAECHSTE: AtomicU32 = AtomicU32::new(1);
static PEGEL: AtomicU32 = AtomicU32::new(0);

/// Sicherung (Beta 67, Paul 18.11.2026): eine Aufnahme bleibt offen, solange das Fenster, das sie hält, Lebenszeichen
/// schickt (jede Sekunde, egal ob gesprochen wird). Bleiben sie aus (Fenster zu, abgestürzt, Taste verloren), schließt
/// das Programm das Mikrofon – zentral hier, nicht je Fenster (mehrere LeitWerk-Fenster kannten nur ihre eigenen Aufnahmen).
const OHNE_LEBENSZEICHEN: std::time::Duration = std::time::Duration::from_secs(10);
static WAECHTER: std::sync::Once = std::sync::Once::new();

fn waechter_starten() {
    WAECHTER.call_once(|| {
        std::thread::spawn(|| loop {
            std::thread::sleep(std::time::Duration::from_secs(1));
            let weg: Vec<Aufnahme> = match AUFNAHMEN.lock() {
                Ok(mut v) => {
                    let mut raus = Vec::new();
                    let mut i = 0;
                    while i < v.len() {
                        if v[i].lebt.elapsed() > OHNE_LEBENSZEICHEN {
                            raus.push(v.remove(i));
                        } else {
                            i += 1;
                        }
                    }
                    raus
                }
                Err(_) => Vec::new(),
            };
            for a in weg {
                eprintln!("Mikrofon ohne Lebenszeichen ({}, {:.0} s offen) – geschlossen", a.besitz, a.seit.elapsed().as_secs_f32());
                let _ = aufnahme_beenden(a);
            }
        });
    });
}

/// Lebenszeichen der Fenster: diese Aufnahmen werden noch gebraucht
#[tauri::command]
pub fn sprache_aufnahmen_leben(ids: Vec<u32>) {
    if let Ok(mut v) = AUFNAHMEN.lock() {
        let jetzt = std::time::Instant::now();
        for a in v.iter_mut().filter(|a| ids.contains(&a.id)) {
            a.lebt = jetzt;
        }
    }
}

fn eingabe_geraet(name: &Option<String>) -> Result<cpal::Device, String> {
    let host = cpal::default_host();
    if let Some(n) = name.as_ref().filter(|n| !n.is_empty()) {
        // Ist das gewählte Mikrofon das Standardgerät, dieses nehmen: cpal 0.15 hält per Name gewählte
        // Geräte unter macOS sonst nach dem Schließen offen (oranges Mikrofon-Symbol bleibt)
        if let Some(d) = host.default_input_device().filter(|d| d.name().map(|x| &x == n).unwrap_or(false)) {
            return Ok(d);
        }
        if let Ok(mut it) = host.input_devices() {
            if let Some(d) = it.find(|d| d.name().map(|x| &x == n).unwrap_or(false)) {
                return Ok(d);
            }
        }
    }
    host.default_input_device().ok_or_else(|| "Kein Mikrofon gefunden".to_string())
}

fn strom_bauen<T>(dev: &cpal::Device, cfg: &cpal::StreamConfig, daten: Arc<Mutex<Vec<f32>>>) -> Result<cpal::Stream, String>
where
    T: cpal::SizedSample,
    f32: cpal::FromSample<T>,
{
    let kanaele = (cfg.channels as usize).max(1);
    dev.build_input_stream(
        cfg,
        move |d: &[T], _: &cpal::InputCallbackInfo| {
            let mut q = 0f32;
            let mut n = 0u32;
            if let Ok(mut v) = daten.lock() {
                for fr in d.chunks(kanaele) {
                    let s = fr.iter().map(|x| x.to_sample::<f32>()).sum::<f32>() / fr.len() as f32;
                    v.push(s);
                    q += s * s;
                    n += 1;
                }
            }
            if n > 0 {
                PEGEL.store(((q / n as f32).sqrt() * 10000.0) as u32, Ordering::Relaxed);
            }
        },
        |e| eprintln!("Mikrofon: {e}"),
        None,
    )
    .map_err(|e| format!("Mikrofon lässt sich nicht öffnen: {e}"))
}

/// Namen der Mikrofone
#[tauri::command]
pub fn sprache_mikrofone() -> Vec<String> {
    cpal::default_host()
        .input_devices()
        .map(|it| it.filter_map(|d| d.name().ok()).collect())
        .unwrap_or_default()
}

// ------------------------------------------------------------ Sprechfunk: Sprache in Stücken (8 kHz, μ-law, Base64)
//
// Gleiches Format wie im Fenster (src/ui/funkCodec.ts): alle 100 ms ein Stück, das über den Relay an alle geht.

struct FunkKodierer {
    schritt: f64,
    pos: f64,
    rest: Vec<f32>,
    puffer: Vec<u8>,
}

impl FunkKodierer {
    fn neu(rate: u32) -> Self {
        FunkKodierer { schritt: rate as f64 / 8000.0, pos: 0.0, rest: Vec::new(), puffer: Vec::with_capacity(800) }
    }

    /// neue Samples; zurück kommen fertige Stücke (je 100 ms)
    fn daten(&mut self, d: &[f32]) -> Vec<String> {
        let mut alle = std::mem::take(&mut self.rest);
        alle.extend_from_slice(d);
        let halb = (self.schritt / 2.0).max(0.5);
        let mut p = self.pos;
        let mut out = Vec::new();
        while p + halb < alle.len() as f64 {
            let a = (p - halb + 0.5).floor().max(0.0) as usize;
            let b = ((p + halb).ceil() as usize).min(alle.len()).max(a + 1).min(alle.len());
            let n = b.saturating_sub(a).max(1);
            let s: f32 = alle[a.min(b)..b].iter().sum();
            self.puffer.push(ulaw(s / n as f32));
            if self.puffer.len() == 800 {
                out.push(base64(&self.puffer));
                self.puffer.clear();
            }
            p += self.schritt;
        }
        let ab = ((p - halb).floor().max(0.0) as usize).min(alle.len());
        self.rest = alle[ab..].to_vec();
        self.pos = p - ab as f64;
        out
    }

    fn ende(&mut self) -> Option<String> {
        if self.puffer.is_empty() {
            return None;
        }
        let s = base64(&self.puffer);
        self.puffer.clear();
        Some(s)
    }
}

/// Cloud-Anrufer: Sprache als 16 kHz, 16 Bit (little-endian), in Stücken zu 100 ms (Base64)
struct Pcm16Kodierer {
    schritt: f64,
    pos: f64,
    rest: Vec<f32>,
    puffer: Vec<u8>,
}

impl Pcm16Kodierer {
    fn neu(rate: u32) -> Self {
        Pcm16Kodierer { schritt: rate as f64 / 16000.0, pos: 0.0, rest: Vec::new(), puffer: Vec::with_capacity(3200) }
    }

    fn daten(&mut self, d: &[f32]) -> Vec<String> {
        let mut alle = std::mem::take(&mut self.rest);
        alle.extend_from_slice(d);
        let halb = (self.schritt / 2.0).max(0.5);
        let mut p = self.pos;
        let mut out = Vec::new();
        while p + halb < alle.len() as f64 {
            let a = (p - halb + 0.5).floor().max(0.0) as usize;
            let b = ((p + halb).ceil() as usize).min(alle.len()).max(a + 1).min(alle.len());
            let n = b.saturating_sub(a).max(1);
            let s: f32 = alle[a.min(b)..b].iter().sum();
            let v = ((s / n as f32).clamp(-1.0, 1.0) * 32767.0) as i16;
            self.puffer.extend_from_slice(&v.to_le_bytes());
            if self.puffer.len() == 3200 {
                out.push(base64(&self.puffer));
                self.puffer.clear();
            }
            p += self.schritt;
        }
        let ab = ((p - halb).floor().max(0.0) as usize).min(alle.len());
        self.rest = alle[ab..].to_vec();
        self.pos = p - ab as f64;
        out
    }

    fn ende(&mut self) -> Option<String> {
        if self.puffer.is_empty() {
            return None;
        }
        let s = base64(&self.puffer);
        self.puffer.clear();
        Some(s)
    }
}

enum Kodierer {
    Funk(FunkKodierer),
    Pcm(Pcm16Kodierer),
}

impl Kodierer {
    fn daten(&mut self, d: &[f32]) -> Vec<String> {
        match self {
            Kodierer::Funk(k) => k.daten(d),
            Kodierer::Pcm(k) => k.daten(d),
        }
    }
    fn ende(&mut self) -> Option<String> {
        match self {
            Kodierer::Funk(k) => k.ende(),
            Kodierer::Pcm(k) => k.ende(),
        }
    }
}

fn ulaw(x: f32) -> u8 {
    const BIAS: i32 = 0x84;
    let mut s = (x.clamp(-1.0, 1.0) * 32767.0) as i32;
    let sign = if s < 0 { 0x80 } else { 0 };
    if s < 0 {
        s = -s;
    }
    s = s.min(32635) + BIAS;
    let mut exp = 7;
    let mut mask = 0x4000;
    while (s & mask) == 0 && exp > 0 {
        exp -= 1;
        mask >>= 1;
    }
    let mant = (s >> (exp + 3)) & 0x0f;
    (!(sign | (exp << 4) | mant) & 0xff) as u8
}

fn base64(b: &[u8]) -> String {
    const T: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut out = String::with_capacity((b.len() + 2) / 3 * 4);
    for c in b.chunks(3) {
        let n = (c[0] as u32) << 16 | (*c.get(1).unwrap_or(&0) as u32) << 8 | *c.get(2).unwrap_or(&0) as u32;
        out.push(T[(n >> 18) as usize & 63] as char);
        out.push(T[(n >> 12) as usize & 63] as char);
        out.push(if c.len() > 1 { T[(n >> 6) as usize & 63] as char } else { '=' });
        out.push(if c.len() > 2 { T[n as usize & 63] as char } else { '=' });
    }
    out
}

/// Aufnahme starten (läuft, bis sprache_aufnahme_stopp kommt)
#[tauri::command]
pub fn sprache_aufnahme_start(mikro: Option<String>) -> Result<u32, String> {
    aufnahme_starten(mikro, None, None, false, "eingabe")
}

/// Cloud-Anrufer: die Sprache geht laufend als 16-kHz-Stücke an das Fenster (und von dort an die Cloud)
#[tauri::command]
pub fn live_aufnahme_start(mikro: Option<String>, kanal: tauri::ipc::Channel<String>) -> Result<u32, String> {
    aufnahme_starten(mikro, Some(kanal), None, true, "live")
}

/// Sprechfunk: wie sprache_aufnahme_start, die Sprache geht zusätzlich laufend in Stücken an das Fenster.
/// mit_fein: dazu in voller Sprachqualität (16 kHz, 16 Bit) über „fein“ – für die Mitschrift in der Cloud
#[tauri::command]
pub fn funk_aufnahme_start(mikro: Option<String>, funk: tauri::ipc::Channel<String>, fein: tauri::ipc::Channel<String>, mit_fein: bool) -> Result<u32, String> {
    aufnahme_starten(mikro, Some(funk), mit_fein.then_some(fein), false, "funk")
}

fn aufnahme_starten(mikro: Option<String>, funk: Option<tauri::ipc::Channel<String>>, fein: Option<tauri::ipc::Channel<String>>, pcm16: bool, besitz: &'static str) -> Result<u32, String> {
    PEGEL.store(0, Ordering::Relaxed);
    let daten = Arc::new(Mutex::new(Vec::<f32>::with_capacity(48_000 * 20)));
    let (stopp_tx, stopp_rx) = std::sync::mpsc::channel::<()>();
    let (bereit_tx, bereit_rx) = std::sync::mpsc::channel::<Result<u32, String>>();
    let d2 = daten.clone();
    let d3 = daten.clone();
    let anschlag = Arc::new(Mutex::new(Anschlag::default()));
    let anschlag2 = anschlag.clone();
    // der Audiostrom darf den Faden nicht wechseln (macOS) – eigener Faden bis zum Stopp
    let faden = std::thread::spawn(move || {
        let start = || -> Result<(cpal::Stream, u32), String> {
            let dev = eingabe_geraet(&mikro)?;
            let sc = dev.default_input_config().map_err(|e| format!("Mikrofon: {e}"))?;
            let rate = sc.sample_rate().0;
            let fmt = sc.sample_format();
            let cfg: cpal::StreamConfig = sc.into();
            let s = match fmt {
                cpal::SampleFormat::F32 => strom_bauen::<f32>(&dev, &cfg, d2),
                cpal::SampleFormat::I16 => strom_bauen::<i16>(&dev, &cfg, d2),
                cpal::SampleFormat::U16 => strom_bauen::<u16>(&dev, &cfg, d2),
                cpal::SampleFormat::I32 => strom_bauen::<i32>(&dev, &cfg, d2),
                cpal::SampleFormat::U8 => strom_bauen::<u8>(&dev, &cfg, d2),
                f => Err(format!("Mikrofon-Format wird nicht unterstützt: {f:?}")),
            }?;
            s.play().map_err(|e| format!("Mikrofon startet nicht: {e}"))?;
            Ok((s, rate))
        };
        match start() {
            Ok((strom, rate)) => {
                let _ = bereit_tx.send(Ok(rate));
                match funk {
                    Some(kanal) => {
                        // Sprechfunk: alle 100 ms die neuen Samples als Stücke schicken
                        let mut kod = if pcm16 { Kodierer::Pcm(Pcm16Kodierer::neu(rate)) } else { Kodierer::Funk(FunkKodierer::neu(rate)) };
                        let mut fein_kod = Pcm16Kodierer::neu(rate);
                        let mut ab = 0usize;
                        // Freisprechen mit dem Cloud-Anrufer läuft so lange wie der Anruf (höchstens eine Stunde)
                        // Funk: beliebig lang (Paul 18.11.2026) – nur eine Notbremse nach 10 Minuten
                        let schluss = std::time::Instant::now() + std::time::Duration::from_secs(if pcm16 { 3600 } else { 600 });
                        loop {
                            let fertig = match stopp_rx.recv_timeout(std::time::Duration::from_millis(100)) {
                                Err(std::sync::mpsc::RecvTimeoutError::Timeout) => std::time::Instant::now() >= schluss,
                                _ => true,
                            };
                            let neu: Vec<f32> = match d3.lock() {
                                Ok(mut v) => {
                                    let x = v[ab.min(v.len())..].to_vec();
                                    // Freisprechen: nur weiterreichen, nichts aufheben (sonst wächst der Speicher über den ganzen Anruf)
                                    if pcm16 {
                                        v.clear();
                                        ab = 0;
                                    } else {
                                        ab = v.len();
                                    }
                                    x
                                }
                                Err(_) => Vec::new(),
                            };
                            if pcm16 {
                                if let Ok(mut a) = anschlag2.lock() {
                                    a.dazu(&neu);
                                }
                            }
                            for st in kod.daten(&neu) {
                                let _ = kanal.send(st);
                            }
                            if let Some(f) = &fein {
                                for st in fein_kod.daten(&neu) {
                                    let _ = f.send(st);
                                }
                            }
                            if fertig {
                                if let (Some(f), Some(st)) = (&fein, fein_kod.ende()) {
                                    let _ = f.send(st);
                                }
                                if let Some(st) = kod.ende() {
                                    let _ = kanal.send(st);
                                }
                                break;
                            }
                        }
                    }
                    None => {
                        let _ = stopp_rx.recv_timeout(std::time::Duration::from_secs(600));
                    }
                }
                // erst anhalten, dann freigeben: so geht das Mikrofon sicher zu (auch wenn cpal den Strom festhält)
                let _ = strom.pause();
                drop(strom);
            }
            Err(e) => {
                let _ = bereit_tx.send(Err(e));
            }
        }
    });
    let rate = bereit_rx
        .recv_timeout(std::time::Duration::from_secs(10))
        .map_err(|_| "Mikrofon antwortet nicht".to_string())??;
    let id = NAECHSTE.fetch_add(1, Ordering::Relaxed);
    waechter_starten();
    let jetzt = std::time::Instant::now();
    AUFNAHMEN
        .lock()
        .map_err(|_| "Aufnahme blockiert".to_string())?
        .push(Aufnahme { id, besitz, seit: jetzt, lebt: jetzt, stopp: stopp_tx, faden, daten, anschlag, rate });
    Ok(id)
}

/// Aufnahme herausnehmen: mit Nummer genau diese, ohne Nummer die neueste Spracheingabe (sonst die neueste überhaupt)
fn aufnahme_nehmen(id: Option<u32>) -> Option<Aufnahme> {
    let mut v = AUFNAHMEN.lock().ok()?;
    let i = match id {
        Some(id) => v.iter().position(|a| a.id == id)?,
        None => v.iter().rposition(|a| a.besitz == "eingabe").or_else(|| if v.is_empty() { None } else { Some(v.len() - 1) })?,
    };
    Some(v.remove(i))
}

/// Aufnahme, Abtastrate und ob sie übersteuert ist
fn aufnahme_beenden(a: Aufnahme) -> (Vec<f32>, u32, bool) {
    let _ = a.stopp.send(());
    let _ = a.faden.join();
    let roh = a.daten.lock().map(|mut d| std::mem::take(&mut *d)).unwrap_or_default();
    let mut anschlag = a.anschlag.lock().map(|mut x| std::mem::take(&mut *x)).unwrap_or_default();
    anschlag.dazu(&roh);
    let zu_laut = anschlag.uebersteuert(a.rate);
    (roh, a.rate, zu_laut)
}

#[derive(Serialize)]
pub struct AufnahmeInfo {
    id: u32,
    besitz: String,
    sekunden: f32,
}

/// Laufende Aufnahmen (für die Sicherung im Fenster: was niemand mehr kennt, wird geschlossen)
#[tauri::command]
pub fn sprache_aufnahmen() -> Vec<AufnahmeInfo> {
    AUFNAHMEN
        .lock()
        .map(|v| v.iter().map(|a| AufnahmeInfo { id: a.id, besitz: a.besitz.to_string(), sekunden: a.seit.elapsed().as_secs_f32() }).collect())
        .unwrap_or_default()
}

/// Läuft gerade eine Aufnahme (Mikrofon offen)? Für die Sicherung im Fenster: niemand nimmt auf → schließen
#[tauri::command]
pub fn sprache_aufnahme_laeuft() -> bool {
    AUFNAHMEN.lock().map(|v| !v.is_empty()).unwrap_or(false)
}

/// Mikrofon schließen, ohne etwas zu erkennen: mit Nummer genau diese Aufnahme, ohne Nummer alle (Sicherung)
#[tauri::command]
pub fn sprache_aufnahme_abbrechen(id: Option<u32>) {
    let alle: Vec<Aufnahme> = match AUFNAHMEN.lock() {
        Ok(mut v) => match id {
            Some(id) => v.iter().position(|a| a.id == id).map(|i| vec![v.remove(i)]).unwrap_or_default(),
            None => std::mem::take(&mut *v),
        },
        Err(_) => Vec::new(),
    };
    for a in alle {
        let _ = aufnahme_beenden(a);
    }
}

/// aktueller Pegel 0–1 (für die Anzeige)
#[tauri::command]
pub fn sprache_pegel() -> f32 {
    PEGEL.load(Ordering::Relaxed) as f32 / 10000.0
}

#[derive(Serialize)]
pub struct Erkannt {
    text: String,
    sekunden: f32,
    pegel: f32,
    /// wie sicher die Erkennung ist (0–1); 1 = unbekannt bzw. sicher
    sicherheit: f32,
    /// Dauer der Erkennung (ms) und ob sie auf der Grafikkarte lief
    ms: u32,
    gpu: bool,
    /// das Mikrofon ist zu laut eingestellt (viele Werte am Anschlag)
    uebersteuert: bool,
}

/// Auf 16 kHz umrechnen – mit Tiefpass (gefenstertes sinc), damit hohe Töne nicht als Störgeräusch zurückfalten
fn auf_16k(d: &[f32], rate: u32) -> Vec<f32> {
    if rate == 16000 || d.is_empty() {
        return d.to_vec();
    }
    let f = rate as f64 / 16000.0;
    let n = (d.len() as f64 / f) as usize;
    // Grenzfrequenz knapp unter 8 kHz (bezogen auf die Eingangsrate), beim Hochrechnen keine Dämpfung nötig
    let fc = (0.92 / f).min(0.92) / 2.0;
    const HALB: i64 = 24;
    let sinc = |x: f64| if x.abs() < 1e-9 { 1.0 } else { (std::f64::consts::PI * x).sin() / (std::f64::consts::PI * x) };
    let breite = if f > 1.0 { (HALB as f64 * f).ceil() as i64 } else { HALB };
    let len = d.len() as i64;
    (0..n)
        .map(|i| {
            let x = i as f64 * f;
            let mitte = x.floor() as i64;
            let mut s = 0f64;
            let mut w = 0f64;
            for k in (mitte - breite + 1)..=(mitte + breite) {
                if k < 0 || k >= len {
                    continue;
                }
                let t = x - k as f64;
                let fenster = 0.5 + 0.5 * (std::f64::consts::PI * t / (breite as f64 + 1.0)).cos();
                let g = 2.0 * fc * sinc(2.0 * fc * t) * fenster;
                s += d[k as usize] as f64 * g;
                w += g;
            }
            if w.abs() > 1e-9 { (s / w) as f32 } else { 0.0 }
        })
        .collect()
}

/// Aufnahme beenden und erkennen (modell leer = nur beenden); id = genau diese Aufnahme
#[tauri::command]
pub async fn sprache_aufnahme_stopp(app: tauri::AppHandle, modell: String, hinweis: String, id: Option<u32>) -> Result<Erkannt, String> {
    // kurz nachlaufen lassen, damit das letzte Wort nicht abgeschnitten wird
    tokio::time::sleep(std::time::Duration::from_millis(250)).await;
    let Some(a) = aufnahme_nehmen(id) else { return Err("Es läuft keine Aufnahme".into()) };
    let (roh, rate, uebersteuert) = tauri::async_runtime::spawn_blocking(move || aufnahme_beenden(a)).await.map_err(|e| e.to_string())?;
    let leer = |sekunden: f32, pegel: f32| Erkannt { text: String::new(), sekunden, pegel, sicherheit: 1.0, ms: 0, gpu: false, uebersteuert };
    let sekunden = roh.len() as f32 / rate.max(1) as f32;
    let pegel = if roh.is_empty() { 0.0 } else { (roh.iter().map(|x| x * x).sum::<f32>() / roh.len() as f32).sqrt() };
    if modell.is_empty() || sekunden < 0.3 || pegel < 0.003 {
        return Ok(leer(sekunden, pegel));
    }
    pruefe_name(&modell)?;
    let pfad = modell_ordner(&app)?.join(&modell);
    if !modell_da(&modell_ordner(&app)?, &modell) {
        return Err("Die Spracherkennung ist noch nicht geladen. Das geht unter Einstellungen › Mein Platz › Einrichten".into());
    }
    let start = std::time::Instant::now();
    let e = tauri::async_runtime::spawn_blocking(move || {
        let audio = auf_16k(&roh, rate);
        erkennen_blockierend(pfad, modell, audio, hinweis)
    })
    .await
    .map_err(|e| e.to_string())??;
    Ok(Erkannt {
        text: e.text,
        sekunden,
        pegel,
        sicherheit: e.sicherheit,
        ms: start.elapsed().as_millis() as u32,
        gpu: GPU_AKTIV.load(Ordering::Relaxed),
        uebersteuert,
    })
}

#[cfg(test)]
mod funk_tests {
    use super::*;

    /// Messung der Spracherkennung (nicht im normalen Testlauf): LW_MESS = Datei mit Zeilen
    /// „id \t modell \t aufnahme (f32, 48 kHz) \t beam 0/1 \t hinweis“ – Ausgabe je Zeile „id \t sicherheit \t ms \t text“.
    #[test]
    #[ignore]
    fn messung() {
        let Ok(liste) = std::env::var("LW_MESS") else { return };
        for z in std::fs::read_to_string(liste).unwrap().lines() {
            let f: Vec<&str> = z.splitn(5, '\t').collect();
            if f.len() < 5 {
                continue;
            }
            let roh: Vec<f32> = std::fs::read(f[2]).unwrap().chunks_exact(4).map(|b| f32::from_le_bytes([b[0], b[1], b[2], b[3]])).collect();
            let audio = auf_16k(&roh, 48000);
            BEAM_ERZWINGEN.store(f[3] == "1", std::sync::atomic::Ordering::Relaxed);
            let modell = PathBuf::from(f[1]);
            let name = modell.file_name().unwrap().to_string_lossy().to_string();
            let t = std::time::Instant::now();
            let r = erkennen_blockierend(modell, name, audio, f[4].to_string()).unwrap();
            println!("MESSUNG\t{}\t{:.3}\t{}\t{}", f[0], r.sicherheit, t.elapsed().as_millis(), r.text);
        }
    }

    #[test]
    fn umrechnen_ohne_rueckfaltung() {
        // 1 s 440 Hz bei 48 kHz: bleibt nach dem Umrechnen gleich laut; 12 kHz (über der Grenze) wird gedämpft
        let ton = |hz: f32| (0..48000).map(|i| (2.0 * std::f32::consts::PI * hz * i as f32 / 48000.0).sin() * 0.5).collect::<Vec<f32>>();
        let rms = |v: &[f32]| (v.iter().map(|x| x * x).sum::<f32>() / v.len() as f32).sqrt();
        let a = auf_16k(&ton(440.0), 48000);
        assert!((a.len() as i32 - 16000).abs() <= 1, "{}", a.len());
        assert!((rms(&a[200..15800]) - 0.3536).abs() < 0.02, "{}", rms(&a));
        let b = auf_16k(&ton(12000.0), 48000);
        assert!(rms(&b[200..15800]) < 0.05, "Rückfaltung {}", rms(&b));
        // 44,1 kHz geht auch
        let c = auf_16k(&vec![0.25f32; 44100], 44100);
        assert!((c[8000] - 0.25).abs() < 0.01);
    }

    #[test]
    fn vorbereiten_gleicht_pegel_an() {
        let rms = |v: &[f32]| (v.iter().map(|x| x * x).sum::<f32>() / v.len() as f32).sqrt();
        let spitze = |v: &[f32]| v.iter().fold(0f32, |m, x| m.max(x.abs()));
        // 0,5 s „Sprache“ (Ton) in 2 s leisem Rauschen
        let aufnahme = |laut: f32, rauschen: f32| {
            let mut z = 1u32;
            (0..32000)
                .map(|i| {
                    z = z.wrapping_mul(1664525).wrapping_add(1013904223);
                    let r = (z as f32 / u32::MAX as f32 * 2.0 - 1.0) * rauschen;
                    r + if (8000..16000).contains(&i) { (2.0 * std::f32::consts::PI * 200.0 * i as f32 / 16000.0).sin() * laut } else { 0.0 }
                })
                .collect::<Vec<f32>>()
        };
        for laut in [0.03f32, 0.1, 0.5, 0.9] {
            let v = vorbereiten(&aufnahme(laut, 0.001));
            assert_eq!(v.len(), 32000 + 3200 + 6400);
            let gesprochen = rms(&v[3200 + 8000..3200 + 16000]);
            assert!((gesprochen - ZIEL_PEGEL).abs() < 0.01, "{laut}: {gesprochen}");
        }
        // sehr leise: höchstens 8-fach
        let a = aufnahme(0.006, 0.0002);
        assert!((pegel_faktor(&a) - 8.0).abs() < 1e-4, "{}", pegel_faktor(&a));
        // Spitze höchstens 0,9, auch wenn es einmal knallt
        let mut a = aufnahme(0.05, 0.001);
        a[100] = 1.0;
        assert!(spitze(&vorbereiten(&a)) <= 0.9001);
        // reines Rauschen und Stille werden nicht angehoben
        assert!(pegel_faktor(&aufnahme(0.0, 0.02)) <= 1.0);
        assert!(pegel_faktor(&aufnahme(0.0, 0.0005)) <= 1.0);
        assert_eq!(pegel_faktor(&vec![0f32; 16000]), 1.0);
        assert_eq!(pegel_faktor(&[]), 1.0);
    }

    #[test]
    fn uebersteuerung_erkennen() {
        let sprache = |laut: f32| (0..48000).map(|i| ((2.0 * std::f32::consts::PI * 200.0 * i as f32 / 48000.0).sin() * laut).clamp(-1.0, 1.0)).collect::<Vec<f32>>();
        let pruefen = |d: &[f32]| {
            // in Stücken wie bei der laufenden Aufnahme
            let mut a = Anschlag::default();
            for c in d.chunks(1001) {
                a.dazu(c);
            }
            a.uebersteuert(48000)
        };
        assert!(pruefen(&sprache(2.0)));
        assert!(!pruefen(&sprache(0.9)));
        assert!(!pruefen(&vec![0f32; 48000]));
        // ein einzelner Stoß ans Mikrofon ist noch keine Übersteuerung
        let mut stoss = sprache(0.3);
        for x in &mut stoss[1000..1200] {
            *x = 1.0;
        }
        assert!(!pruefen(&stoss));
    }

    #[test]
    fn ulaw_wie_im_fenster() {
        // gleiche Werte wie funkCodec.ts (Stille, Maximum, Minimum)
        assert_eq!(ulaw(0.0), 0xff);
        assert_eq!(ulaw(1.0), 0x80);
        assert_eq!(ulaw(-1.0), 0x00);
    }

    #[test]
    fn base64_richtig() {
        assert_eq!(base64(b"Man"), "TWFu");
        assert_eq!(base64(b"Ma"), "TWE=");
        assert_eq!(base64(b"M"), "TQ==");
    }

    #[test]
    fn pcm16_stuecke_100ms() {
        let mut k = Pcm16Kodierer::neu(48000);
        let mut n = 0;
        for _ in 0..10 {
            n += k.daten(&vec![0.1f32; 4800]).len();
        }
        let rest = k.ende().map(|_| 1).unwrap_or(0);
        assert!(n + rest >= 10 && n + rest <= 11, "{n} + {rest}");
    }

    #[test]
    fn stuecke_100ms() {
        let mut k = FunkKodierer::neu(48000);
        let mut n = 0;
        for _ in 0..10 {
            n += k.daten(&vec![0.1f32; 4800]).len();
        }
        // 1 Sekunde bei 48 kHz = 10 Stücke à 800 Byte (das letzte evtl. erst mit ende())
        let rest = k.ende().map(|_| 1).unwrap_or(0);
        assert!(n + rest >= 10 && n + rest <= 11, "{n} + {rest}");
    }
}
