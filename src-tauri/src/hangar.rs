//! Mein Hangar: welche Hubschrauber in MSFS 2024 und X-Plane 12 installiert sind (nur lesen).
//!
//! MSFS: Pakete im Community-Ordner, deren aircraft.cfg `Category = "Helicopter"` trägt (MSFS-SDK, [GENERAL]).
//! Bemalungen (base_container) zählen nicht als eigener Hubschrauber. Was im Simulator gestreamt oder über den
//! Marketplace verschlüsselt geladen wird, liegt nicht lesbar im Ordner und fehlt deshalb hier.
//! X-Plane: .acf-Dateien unter Aircraft mit gesetztem Hubschrauber-Merkmal oder einem bekannten Modellnamen.

use serde::Serialize;
use std::io::{BufRead, BufReader};
use std::path::{Path, PathBuf};

/// Seit wann ein Programm läuft, dessen Name passt (ms seit 1970); None = läuft nicht
fn laeuft_seit(passt: impl Fn(&str) -> bool) -> Option<u64> {
    let mut s = sysinfo::System::new().ok()?;
    s.refresh_processes_specifics(sysinfo::ProcessesToUpdate::All, true, sysinfo::ProcessRefreshKind::nothing());
    s.processes().values().filter(|p| passt(&p.name().to_string_lossy().to_lowercase())).map(|p| p.start_time() * 1000).max()
}

#[derive(Serialize)]
pub struct SimProzesse {
    msfs: Option<u64>,
    xplane: Option<u64>,
}

/// Laufen MSFS (2020: FlightSimulator.exe, 2024: FlightSimulator2024.exe) und X-Plane, und seit wann?
#[tauri::command(async)]
pub fn sim_prozesse() -> SimProzesse {
    SimProzesse {
        msfs: laeuft_seit(|n| n.starts_with("flightsimulator") && n.ends_with(".exe")),
        xplane: laeuft_seit(|n| n == "x-plane" || n == "x-plane.exe" || n.starts_with("x-plane-")),
    }
}

#[derive(Serialize, Clone, Debug, Default, PartialEq)]
pub struct HangarHeli {
    /// "msfs" | "xplane"
    pub sim: String,
    pub ordner: String,
    /// Paket- bzw. Ordnername
    pub paket: String,
    pub name: String,
    pub hersteller: String,
    pub version: String,
}

/// Modellnamen, an denen ein X-Plane-Hubschrauber auch ohne Merkmal erkannt wird
const MODELLE: [&str; 24] = [
    "ec135", "ec 135", "ec-135", "h135", "h145", "bk117", "bk-117", "ec145", "ec 145", "h160", "h125", "h130", "as350", "as 350", "ec130", "aw109", "aw139", "aw169", "bell 4", "bell 2", "bell4", "bell2", "helicopter", "s-76",
];

fn ini_wert<'a>(zeile: &'a str, schluessel: &str) -> Option<&'a str> {
    let (k, v) = zeile.split_once('=')?;
    if !k.trim().eq_ignore_ascii_case(schluessel) {
        return None;
    }
    Some(v.split(';').next().unwrap_or("").trim().trim_matches('"').trim())
}

/// aircraft.cfg eines eigenständigen Hubschraubers?
fn cfg_ist_heli(text: &str) -> bool {
    let mut heli = false;
    for z in text.lines() {
        if ini_wert(z, "base_container").map(|v| !v.is_empty()).unwrap_or(false) {
            return false;
        }
        if ini_wert(z, "Category").map(|v| v.eq_ignore_ascii_case("helicopter")).unwrap_or(false) {
            heli = true;
        }
    }
    heli
}

fn paket_ist_heli(paket: &Path) -> bool {
    let Ok(arten) = std::fs::read_dir(paket.join("SimObjects")) else { return false };
    arten.flatten().any(|art| {
        let Ok(objekte) = std::fs::read_dir(art.path()) else { return false };
        objekte.flatten().any(|o| {
            // MSFS 2020: direkt im Ordner; MSFS 2024 (modular): common/config
            ["aircraft.cfg", "common/config/aircraft.cfg", "config/aircraft.cfg"]
                .iter()
                .filter_map(|d| std::fs::read(o.path().join(d)).ok())
                .any(|b| cfg_ist_heli(&String::from_utf8_lossy(&b)))
        })
    })
}

fn msfs_in(community: &Path) -> Vec<HangarHeli> {
    let Ok(rd) = std::fs::read_dir(community) else { return Vec::new() };
    rd.flatten()
        .map(|e| e.path())
        .filter(|p| p.is_dir())
        // die HPG H145 kennt LeitWerk am Ordnernamen (wie hpg.rs)
        .filter(|p| p.file_name().map(|n| n == "hpg-airbus-h145").unwrap_or(false) || paket_ist_heli(p))
        .map(|p| eintrag("msfs", &p))
        .collect()
}

fn eintrag(sim: &str, p: &Path) -> HangarHeli {
    let paket = p.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
    let i = crate::einrichtung::flugzeug_info(p).unwrap_or_default();
    HangarHeli {
        sim: sim.into(),
        ordner: p.display().to_string(),
        name: if i.name.is_empty() { paket.clone() } else { i.name },
        paket,
        hersteller: i.hersteller,
        version: i.version,
    }
}

fn acf_ist_heli(datei: &Path, ordnername: &str) -> bool {
    let name = datei.file_stem().map(|n| n.to_string_lossy().to_lowercase()).unwrap_or_default();
    let ordner = ordnername.to_lowercase();
    if MODELLE.iter().any(|m| name.contains(m) || ordner.contains(m)) {
        return true;
    }
    let Ok(f) = std::fs::File::open(datei) else { return false };
    let mut r = BufReader::new(f);
    let mut z = Vec::new();
    // zeilenweise: .acf-Dateien sind groß, das Merkmal reicht
    while r.read_until(b'\n', &mut z).unwrap_or(0) > 0 {
        if z.starts_with(b"P acf/_is_helicopter ") {
            return String::from_utf8_lossy(&z).trim_end().ends_with(" 1");
        }
        z.clear();
    }
    false
}

fn xplane_in(aircraft: &Path) -> Vec<HangarHeli> {
    let mut out = Vec::new();
    let mut stapel = vec![(aircraft.to_path_buf(), 0)];
    while let Some((d, tiefe)) = stapel.pop() {
        let Ok(rd) = std::fs::read_dir(&d) else { continue };
        let (mut acfs, mut unter): (Vec<PathBuf>, Vec<PathBuf>) = (Vec::new(), Vec::new());
        for e in rd.flatten() {
            let p = e.path();
            if p.is_dir() {
                unter.push(p);
            } else if p.extension().map(|x| x.eq_ignore_ascii_case("acf")).unwrap_or(false) {
                acfs.push(p);
            }
        }
        if !acfs.is_empty() {
            let n = d.file_name().map(|n| n.to_string_lossy().to_string()).unwrap_or_default();
            if acfs.iter().any(|a| acf_ist_heli(a, &n)) {
                out.push(eintrag("xplane", &d));
            }
        } else if tiefe < 4 {
            stapel.extend(unter.into_iter().map(|u| (u, tiefe + 1)));
        }
    }
    out
}

/// Installierte Hubschrauber beider Simulatoren (läuft im Hintergrund, ändert nichts)
#[tauri::command(async)]
pub fn hangar_suchen(community: Option<String>) -> Vec<HangarHeli> {
    let c: Vec<PathBuf> = match community.filter(|c| !c.trim().is_empty()) {
        Some(c) => vec![PathBuf::from(c)],
        None => crate::gtn::communities(),
    };
    let mut l: Vec<HangarHeli> = c.iter().flat_map(|c| msfs_in(c)).collect();
    if let Some(x) = crate::xplane::xplane_ordner() {
        l.extend(xplane_in(&x.join("Aircraft")));
    }
    l.sort_by(|a, b| (&a.sim, a.name.to_lowercase(), &a.ordner).cmp(&(&b.sim, b.name.to_lowercase(), &b.ordner)));
    l
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;

    fn datei(p: PathBuf, t: &str) {
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        fs::write(p, t).unwrap();
    }

    #[test]
    fn eigener_prozess_laeuft() {
        let ich = std::env::current_exe().unwrap().file_name().unwrap().to_string_lossy().to_lowercase();
        // Linux kürzt Namen auf 15 Zeichen
        let seit = laeuft_seit(|n| ich.starts_with(n) && n.len() > 7).expect("nicht gefunden");
        let jetzt = std::time::SystemTime::now().duration_since(std::time::UNIX_EPOCH).unwrap().as_millis() as u64;
        assert!(seit <= jetzt && jetzt - seit < 3_600_000, "{seit} {jetzt}");
        assert_eq!(laeuft_seit(|n| n == "gibt-es-nicht.exe"), None);
    }
    #[test]
    fn findet_nur_hubschrauber() {
        let d = std::env::temp_dir().join(format!("lw-hangar-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        let c = d.join("Community");
        datei(c.join("hpg-airbus-h145/manifest.json"), r#"{"title":"Airbus H145","creator":"HPG","package_version":"1.4"}"#);
        datei(c.join("x-h160/manifest.json"), r#"{"title":"H160","creator":"X"}"#);
        datei(c.join("x-h160/SimObjects/Airplanes/h160/common/config/aircraft.cfg"), "[GENERAL]\nCategory = \"Helicopter\" ; Art\n");
        datei(c.join("bemalung/SimObjects/Airplanes/b/aircraft.cfg"), "[VARIATION]\nbase_container = \"..\\h160\"\n[GENERAL]\nCategory = \"Helicopter\"\n");
        datei(c.join("cessna/SimObjects/Airplanes/c/aircraft.cfg"), "[GENERAL]\nCategory = \"Airplane\"\n");
        let mut n: Vec<String> = msfs_in(&c).into_iter().map(|h| h.name).collect();
        n.sort();
        assert_eq!(n, ["Airbus H145", "H160"]);

        let a = d.join("Aircraft");
        datei(a.join("Heli/EC135 V5/ec135.acf"), "I\nP acf/_name EC135 V5\n");
        datei(a.join("Extra/Mil/m.acf"), "I\nP acf/_is_helicopter 1\nP acf/_name Mil\n");
        datei(a.join("Laminar/C172/c.acf"), "I\nP acf/_is_helicopter 0\nP acf/_name Cessna\n");
        let mut n: Vec<String> = xplane_in(&a).into_iter().map(|h| h.name).collect();
        n.sort();
        assert_eq!(n, ["EC135 V5", "Mil"]);
        let _ = fs::remove_dir_all(&d);
    }
}
