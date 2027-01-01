//! Die zwei Wege zum Microsoft Flight Simulator hinter einer gemeinsamen Schnittstelle:
//! - [`Direkt`]: spricht selbst mit dem Simulator (Rust-Bibliothek, keine Datei von Microsoft nötig)
//! - [`Datei`]: über die SimConnect.dll aus dem MSFS-SDK (wird zur Laufzeit geladen)
//!
//! Es ist immer nur einer offen (siehe msfs.rs): Zwei Verbindungen von LeitWerk würden Fahrzeuge und Funkstatus doppeln.

use simconnect::proto::data::InitPosition;
use simconnect::proto::enums::{DataRequestFlags, DataSetFlags, DataType, EventFlags, Period};
use simconnect::proto::protocol::SimProduct;
use simconnect::transport::{self, Transport};
use simconnect::SimConnect;
use std::ffi::{c_char, c_void, CString};
use std::future::Future;
use std::path::Path;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{channel, Receiver, TryRecvError};
use std::sync::Arc;
use std::time::Duration;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Weg {
    Direkt,
    Datei,
}

impl Weg {
    pub fn kennung(self) -> &'static str {
        match self {
            Weg::Direkt => "direkt",
            Weg::Datei => "datei",
        }
    }
}

/// Was beim Nachsehen herauskam
pub enum Empfang {
    /// ein Paket vom Simulator (Aufbau wie SIMCONNECT_RECV: Größe, Version, Art, dann der Inhalt)
    Paket(Vec<u8>),
    Nichts,
    /// Verbindung ist weg
    Weg(String),
}

pub trait Draht {
    fn weg(&self) -> Weg;
    /// Wert (immer FLOAT64) in eine Definition aufnehmen
    fn wert(&mut self, def: u32, name: &str, einheit: &str);
    /// `objekt`: 0 = der Hubschrauber des Spielers
    fn anfordern(&mut self, req: u32, def: u32, objekt: u32, periode: Periode, nur_aenderung: bool);
    fn schreiben(&mut self, def: u32, objekt: u32, werte: &[f64]);
    fn ereignis(&mut self, id: u32, name: &str);
    /// Meldung vom Simulator bestellen (z. B. „ObjectRemoved“)
    fn abonnieren(&mut self, id: u32, name: &str);
    /// false = geht auf diesem Weg nicht
    fn ausloesen(&mut self, id: u32, wert: u32) -> bool;
    fn setzen(&mut self, titel: &str, lat: f64, lon: f64, kurs: f64, req: u32) -> Result<(), String>;
    fn entfernen(&mut self, objekt: u32);
    /// false = geht auf diesem Weg oder mit diesem Simulator nicht
    fn auflisten(&mut self, req: u32) -> bool;
    fn empfangen(&mut self) -> Empfang;
}

#[derive(Clone, Copy)]
pub enum Periode {
    Bild,
    Sekunde,
    /// nicht mehr schicken
    Nie,
}

pub const OBJEKT_SPIELER: u32 = 0;
const GRUPPE_HOECHSTE: u32 = 1;
const SIMOBJECT_TYPE_ALL: u32 = 1;

// ------------------------------------------------------------------ direkt

const PROGRAMM: &str = "LeitWerk";
/// So lange darf das Öffnen bzw. ein Senden dauern (MSFS antwortet beim Laden manchmal nicht)
const WARTE_OEFFNEN: Duration = Duration::from_secs(10);
const WARTE_SENDEN: Duration = Duration::from_secs(5);
/// Nachfrage nach langer Stille; die Antwort selbst wird nicht gebraucht (Nummer, die msfs.rs nicht verwendet)
const ANFRAGE_LEBST_DU: u32 = 990_001;

pub struct Direkt {
    rt: Option<tokio::runtime::Runtime>,
    sc: Option<Arc<SimConnect>>,
    leser: Option<tokio::task::JoinHandle<()>>,
    rx: Receiver<Result<Vec<u8>, String>>,
    tot: Option<String>,
    msfs2020: bool,
}

/// Nur zum Testen ohne MSFS: Nachbau auf diesem Rechner (LEITWERK_SIMCONNECT_TCP=Port)
fn test_port() -> Option<u16> {
    std::env::var("LEITWERK_SIMCONNECT_TCP").ok()?.trim().parse().ok()
}

/// Gibt es den direkten Weg auf diesem Rechner?
pub fn direkt_moeglich() -> bool {
    cfg!(windows) || test_port().is_some()
}

async fn leitung(port: Option<u16>) -> std::io::Result<Box<dyn Transport>> {
    if let Some(p) = port {
        return Ok(Box::new(transport::connect_tcp("127.0.0.1", p).await?));
    }
    #[cfg(windows)]
    return Ok(Box::new(transport::connect_pipe(transport::DEFAULT_PIPE_NAME).await?));
    #[cfg(not(windows))]
    Err(std::io::Error::new(std::io::ErrorKind::NotFound, "MSFS gibt es nur unter Windows"))
}

async fn bis_stop(stop: &AtomicBool) {
    while !stop.load(Ordering::SeqCst) {
        tokio::time::sleep(Duration::from_millis(50)).await;
    }
}

impl Direkt {
    /// Ok(None) = der Simulator läuft nicht (oder wurde während des Öffnens gestoppt)
    pub fn oeffnen(stop: &AtomicBool) -> Result<Option<Direkt>, String> {
        Self::oeffnen_an(test_port(), stop)
    }

    pub fn oeffnen_an(port: Option<u16>, stop: &AtomicBool) -> Result<Option<Direkt>, String> {
        let rt = tokio::runtime::Builder::new_multi_thread().worker_threads(1).thread_name("msfs").enable_all().build().map_err(|e| e.to_string())?;
        let ergebnis = rt.block_on(async {
            tokio::select! {
                r = tokio::time::timeout(WARTE_OEFFNEN, SimConnect::open_with(PROGRAMM, || leitung(port))) => Some(r),
                _ = bis_stop(stop) => None,
            }
        });
        let sc = match ergebnis {
            None | Some(Ok(Err(simconnect::OpenError::Io(_)))) => return Ok(None),
            Some(Err(_)) => return Err("MSFS antwortet nicht".into()),
            Some(Ok(Err(e))) => return Err(format!("MSFS hat die Verbindung abgelehnt ({e})")),
            Some(Ok(Ok(sc))) => Arc::new(sc),
        };
        let msfs2020 = sc.product() == SimProduct::Msfs2020;
        let (tx, rx) = channel();
        let lesen = sc.clone();
        let leser = rt.spawn(async move {
            let mut gefragt = false;
            loop {
                match lesen.recv().await {
                    Ok(p) => {
                        gefragt = false;
                        if tx.send(Ok(p)).is_err() {
                            return;
                        }
                    }
                    // Die Bibliothek meldet nach 30 s Stille „TimedOut“. Im Menü und beim Laden ist Stille normal. Stürzt MSFS
                    // ab, kommt aber manchmal auch kein Fehler. Deshalb einmal nachfragen: Bleibt auch das 30 s ohne
                    // Antwort, gilt die Verbindung als abgerissen und wird neu aufgebaut.
                    Err(e) if e.kind() == std::io::ErrorKind::TimedOut && !gefragt => {
                        gefragt = true;
                        let _ = tokio::time::timeout(WARTE_SENDEN, lesen.request_system_state(ANFRAGE_LEBST_DU, "Sim")).await;
                    }
                    Err(_) => {
                        let _ = tx.send(Err("Die Verbindung zum MSFS ist abgerissen".into()));
                        return;
                    }
                }
            }
        });
        Ok(Some(Direkt { rt: Some(rt), sc: Some(sc), leser: Some(leser), rx, tot: None, msfs2020 }))
    }

    fn senden<T, E: std::fmt::Display, F: Future<Output = Result<T, E>>>(&mut self, f: impl FnOnce(Arc<SimConnect>) -> F) -> Result<(), String> {
        if let Some(t) = &self.tot {
            return Err(t.clone());
        }
        let (Some(rt), Some(sc)) = (&self.rt, &self.sc) else { return Err("geschlossen".into()) };
        match rt.block_on(async { tokio::time::timeout(WARTE_SENDEN, f(sc.clone())).await }) {
            Ok(Ok(_)) => Ok(()),
            Ok(Err(e)) => Err(e.to_string()),
            Err(_) => {
                // halb gesendetes Paket: Diese Verbindung ist nicht mehr zu gebrauchen
                self.tot = Some("MSFS nimmt nichts mehr an".into());
                Err("MSFS nimmt nichts mehr an".into())
            }
        }
    }
}

/// Der Simulator erwartet die Bytes, wie sie in der Datei stehen (UTF-8); die Bibliothek schreibt je Zeichen ein Byte
fn roh(s: &str) -> String {
    s.bytes().map(|b| b as char).collect()
}

impl Draht for Direkt {
    fn weg(&self) -> Weg {
        Weg::Direkt
    }
    fn wert(&mut self, def: u32, name: &str, einheit: &str) {
        let _ = self.senden(|s| async move { s.add_to_data_definition(def, name, Some(einheit), DataType::Float64, 0.0, -1).await });
    }
    fn anfordern(&mut self, req: u32, def: u32, objekt: u32, periode: Periode, nur_aenderung: bool) {
        let p = match periode {
            Periode::Bild => Period::VisualFrame,
            Periode::Sekunde => Period::Second,
            Periode::Nie => Period::Never,
        };
        let f = if nur_aenderung { DataRequestFlags::CHANGED } else { DataRequestFlags::DEFAULT };
        let _ = self.senden(|s| async move { s.request_data_on_sim_object(req, def, objekt, p, f, 0, 0, 0).await });
    }
    fn schreiben(&mut self, def: u32, objekt: u32, werte: &[f64]) {
        let b: Vec<u8> = werte.iter().flat_map(|w| w.to_le_bytes()).collect();
        let _ = self.senden(|s| async move { s.set_data_on_sim_object(def, objekt, DataSetFlags::DEFAULT, 0, b.len() as u32, &b).await });
    }
    fn ereignis(&mut self, id: u32, name: &str) {
        let _ = self.senden(|s| async move { s.map_client_event_to_sim_event(id, name).await });
    }
    fn abonnieren(&mut self, id: u32, name: &str) {
        let _ = self.senden(|s| async move { s.subscribe_to_system_event(id, name).await });
    }
    fn ausloesen(&mut self, id: u32, wert: u32) -> bool {
        let _ = self.senden(|s| async move { s.transmit_client_event(OBJEKT_SPIELER, id, wert as i32, GRUPPE_HOECHSTE, EventFlags::GROUP_ID_IS_PRIORITY).await });
        true
    }
    fn setzen(&mut self, titel: &str, lat: f64, lon: f64, kurs: f64, req: u32) -> Result<(), String> {
        let t = roh(titel);
        let pos = InitPosition { latitude: lat, longitude: lon, altitude: 0.0, pitch: 0.0, bank: 0.0, heading: kurs, on_ground: true, airspeed: 0 };
        // Die Fassung mit Bemalung gibt es erst ab MSFS 2024
        let alt = self.msfs2020;
        self.senden(|s| async move {
            if alt {
                s.ai_create_simulated_object(&t, &pos, req).await
            } else {
                s.ai_create_simulated_object_ex1(&t, "", &pos, req).await
            }
        })
    }
    fn entfernen(&mut self, objekt: u32) {
        let _ = self.senden(|s| async move { s.ai_remove_object(objekt, 0).await });
    }
    fn auflisten(&mut self, req: u32) -> bool {
        if self.msfs2020 {
            return false;
        }
        let _ = self.senden(|s| async move { s.enumerate_sim_objects_and_liveries(req, SIMOBJECT_TYPE_ALL).await });
        true
    }
    fn empfangen(&mut self) -> Empfang {
        if let Some(t) = &self.tot {
            return Empfang::Weg(t.clone());
        }
        match self.rx.try_recv() {
            Ok(Ok(p)) => Empfang::Paket(p),
            Ok(Err(e)) => Empfang::Weg(e),
            Err(TryRecvError::Empty) => Empfang::Nichts,
            Err(TryRecvError::Disconnected) => Empfang::Weg("Verbindung beendet".into()),
        }
    }
}

impl Drop for Direkt {
    /// Erst wirklich schließen, dann zurückkehren: Danach darf der andere Weg öffnen
    fn drop(&mut self) {
        let Some(rt) = self.rt.take() else { return };
        if let Some(l) = self.leser.take() {
            l.abort();
            let _ = rt.block_on(l);
        }
        self.sc = None;
        rt.shutdown_timeout(Duration::from_secs(1));
    }
}

// ------------------------------------------------------------------ SimConnect.dll

type Handle = *mut c_void;
type FnOpen = unsafe extern "system" fn(*mut Handle, *const c_char, *mut c_void, u32, *mut c_void, u32) -> i32;
type FnClose = unsafe extern "system" fn(Handle) -> i32;
type FnAddDef = unsafe extern "system" fn(Handle, u32, *const c_char, *const c_char, u32, f32, u32) -> i32;
type FnRequest = unsafe extern "system" fn(Handle, u32, u32, u32, u32, u32, u32, u32, u32) -> i32;
type FnDispatch = unsafe extern "system" fn(Handle, *mut *mut u8, *mut u32) -> i32;
type FnSetData = unsafe extern "system" fn(Handle, u32, u32, u32, u32, u32, *mut c_void) -> i32;
// Uhrzeit (Ereignisse) und Fahrzeuge am Einsatzort (Objekte) – Beta 66
type FnMapEvent = unsafe extern "system" fn(Handle, u32, *const c_char) -> i32;
type FnTransmit = unsafe extern "system" fn(Handle, u32, u32, u32, u32, u32) -> i32;
type FnCreate = unsafe extern "system" fn(Handle, *const c_char, InitPos, u32) -> i32;
type FnCreateEx1 = unsafe extern "system" fn(Handle, *const c_char, *const c_char, InitPos, u32) -> i32;
type FnRemove = unsafe extern "system" fn(Handle, u32, u32) -> i32;
type FnEnumerate = unsafe extern "system" fn(Handle, u32, u32) -> i32;

/// SIMCONNECT_DATA_INITPOSITION (56 Byte: 6 × double, 2 × DWORD)
#[repr(C)]
#[derive(Clone, Copy)]
struct InitPos {
    lat: f64,
    lon: f64,
    alt: f64,
    pitch: f64,
    bank: f64,
    heading: f64,
    on_ground: u32,
    airspeed: u32,
}

const DATATYPE_FLOAT64: u32 = 4;
const UNUSED: u32 = 0xFFFF_FFFF;
const PERIOD_NEVER: u32 = 0;
const PERIOD_VISUAL_FRAME: u32 = 2;
const PERIOD_SECOND: u32 = 4;
const FLAG_CHANGED: u32 = 1;
const FLAG_GRUPPE_IST_PRIO: u32 = 0x10;
/// E_FAIL: „nichts da“
const NICHTS_DA: i32 = -2147467259;

pub struct Api {
    _lib: libloading::Library,
    open: FnOpen,
    close: FnClose,
    add: FnAddDef,
    request: FnRequest,
    dispatch: FnDispatch,
    set: Option<FnSetData>,
    map_event: Option<FnMapEvent>,
    subscribe: Option<FnMapEvent>,
    transmit: Option<FnTransmit>,
    create: Option<FnCreate>,
    create_ex1: Option<FnCreateEx1>,
    remove: Option<FnRemove>,
    enumerate: Option<FnEnumerate>,
}

pub fn laden(p: &Path) -> Result<Api, String> {
    unsafe {
        let lib = libloading::Library::new(p).map_err(|e| format!("SimConnect.dll lässt sich nicht laden: {e}"))?;
        macro_rules! f {
            ($n:literal, $t:ty) => {
                *lib.get::<$t>($n).map_err(|e| format!("SimConnect.dll ohne {}: {e}", String::from_utf8_lossy(&$n[..$n.len() - 1])))?
            };
        }
        let open = f!(b"SimConnect_Open\0", FnOpen);
        let close = f!(b"SimConnect_Close\0", FnClose);
        let add = f!(b"SimConnect_AddToDataDefinition\0", FnAddDef);
        let request = f!(b"SimConnect_RequestDataOnSimObject\0", FnRequest);
        let dispatch = f!(b"SimConnect_GetNextDispatch\0", FnDispatch);
        // Schreiben braucht nur das CARLS-Funkgerät – ohne geht der Rest trotzdem
        let set = lib.get::<FnSetData>(b"SimConnect_SetDataOnSimObject\0").ok().map(|f| *f);
        // Uhrzeit und Fahrzeuge: optional (ältere SimConnect.dll ohne _EX1 bzw. ohne Liste der Objekte)
        let map_event = lib.get::<FnMapEvent>(b"SimConnect_MapClientEventToSimEvent\0").ok().map(|f| *f);
        let subscribe = lib.get::<FnMapEvent>(b"SimConnect_SubscribeToSystemEvent\0").ok().map(|f| *f);
        let transmit = lib.get::<FnTransmit>(b"SimConnect_TransmitClientEvent\0").ok().map(|f| *f);
        let create = lib.get::<FnCreate>(b"SimConnect_AICreateSimulatedObject\0").ok().map(|f| *f);
        let create_ex1 = lib.get::<FnCreateEx1>(b"SimConnect_AICreateSimulatedObject_EX1\0").ok().map(|f| *f);
        let remove = lib.get::<FnRemove>(b"SimConnect_AIRemoveObject\0").ok().map(|f| *f);
        let enumerate = lib.get::<FnEnumerate>(b"SimConnect_EnumerateSimObjectsAndLiveries\0").ok().map(|f| *f);
        Ok(Api { _lib: lib, open, close, add, request, dispatch, set, map_event, subscribe, transmit, create, create_ex1, remove, enumerate })
    }
}

pub struct Datei<'a> {
    api: &'a Api,
    h: Handle,
}

fn c(s: &str) -> CString {
    CString::new(s).unwrap_or_default()
}

impl<'a> Datei<'a> {
    /// None = der Simulator läuft nicht
    pub fn oeffnen(api: &'a Api) -> Option<Datei<'a>> {
        let mut h: Handle = std::ptr::null_mut();
        let name = c(PROGRAMM);
        let hr = unsafe { (api.open)(&mut h, name.as_ptr(), std::ptr::null_mut(), 0, std::ptr::null_mut(), 0) };
        (hr >= 0 && !h.is_null()).then_some(Datei { api, h })
    }
}

impl Draht for Datei<'_> {
    fn weg(&self) -> Weg {
        Weg::Datei
    }
    fn wert(&mut self, def: u32, name: &str, einheit: &str) {
        let (v, e) = (c(name), c(einheit));
        unsafe { (self.api.add)(self.h, def, v.as_ptr(), e.as_ptr(), DATATYPE_FLOAT64, 0.0, UNUSED) };
    }
    fn anfordern(&mut self, req: u32, def: u32, objekt: u32, periode: Periode, nur_aenderung: bool) {
        let p = match periode {
            Periode::Bild => PERIOD_VISUAL_FRAME,
            Periode::Sekunde => PERIOD_SECOND,
            Periode::Nie => PERIOD_NEVER,
        };
        unsafe { (self.api.request)(self.h, req, def, objekt, p, if nur_aenderung { FLAG_CHANGED } else { 0 }, 0, 0, 0) };
    }
    fn schreiben(&mut self, def: u32, objekt: u32, werte: &[f64]) {
        let Some(set) = self.api.set else { return };
        let mut daten: Vec<f64> = werte.to_vec();
        unsafe { set(self.h, def, objekt, 0, 0, (8 * daten.len()) as u32, daten.as_mut_ptr() as *mut c_void) };
    }
    fn ereignis(&mut self, id: u32, name: &str) {
        if let Some(map) = self.api.map_event {
            let n = c(name);
            unsafe { map(self.h, id, n.as_ptr()) };
        }
    }
    fn abonnieren(&mut self, id: u32, name: &str) {
        if let Some(f) = self.api.subscribe {
            let n = c(name);
            unsafe { f(self.h, id, n.as_ptr()) };
        }
    }
    fn ausloesen(&mut self, id: u32, wert: u32) -> bool {
        let Some(tx) = self.api.transmit else { return false };
        unsafe { tx(self.h, OBJEKT_SPIELER, id, wert, GRUPPE_HOECHSTE, FLAG_GRUPPE_IST_PRIO) };
        true
    }
    fn setzen(&mut self, titel: &str, lat: f64, lon: f64, kurs: f64, req: u32) -> Result<(), String> {
        let pos = InitPos { lat, lon, alt: 0.0, pitch: 0.0, bank: 0.0, heading: kurs, on_ground: 1, airspeed: 0 };
        let (t, leer) = (c(titel), c(""));
        let hr = unsafe {
            if let Some(f) = self.api.create_ex1 {
                f(self.h, t.as_ptr(), leer.as_ptr(), pos, req)
            } else if let Some(f) = self.api.create {
                f(self.h, t.as_ptr(), pos, req)
            } else {
                -1
            }
        };
        if hr < 0 {
            return Err(format!("0x{:08x}", hr as u32));
        }
        Ok(())
    }
    fn entfernen(&mut self, objekt: u32) {
        if let Some(rm) = self.api.remove {
            unsafe { rm(self.h, objekt, 0) };
        }
    }
    fn auflisten(&mut self, req: u32) -> bool {
        let Some(en) = self.api.enumerate else { return false };
        unsafe { en(self.h, req, SIMOBJECT_TYPE_ALL) };
        true
    }
    fn empfangen(&mut self) -> Empfang {
        let mut p: *mut u8 = std::ptr::null_mut();
        let mut n: u32 = 0;
        let hr = unsafe { (self.api.dispatch)(self.h, &mut p, &mut n) };
        if hr >= 0 && !p.is_null() && n >= 12 {
            return Empfang::Paket(unsafe { std::slice::from_raw_parts(p, n as usize) }.to_vec());
        }
        if hr < 0 && hr != NICHTS_DA {
            return Empfang::Weg(format!("SimConnect-Fehler 0x{:08x}", hr as u32));
        }
        Empfang::Nichts
    }
}

impl Drop for Datei<'_> {
    fn drop(&mut self) {
        unsafe { (self.api.close)(self.h) };
    }
}
