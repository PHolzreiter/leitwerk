//! Beta: ein eigenes Programm neben der normalen Version.
//!
//! Die Beta hat eine eigene Kennung (`….beta`, siehe `tauri.beta.conf.json`) und damit eigene
//! Einstellungen, Spielstände und Fälle – sie kann die normale Version nicht verändern.
//! - Große Downloads (Kartenpakete, Sprach- und Stimmmodelle) teilt sie sich mit der normalen Version.
//! - Beim ersten Start übernimmt sie einmalig deren Einstellungen (Dateien und Speicher der Oberfläche).
//! - Updates holt sie nur aus dem Beta-Kanal (siehe `updater.rs`); die normale Version sieht die Beta nie.
//!
//! Normale Version ab 1.0: übernimmt beim ersten Start einmalig Einstellungen, Spielstände und Fälle der Beta
//! (Paul 11.12.2026: die Beta gewinnt); die bisherigen Daten der normalen Version kommen vorher in „sicherung-vor-1.0“.

use std::fs;
use std::path::{Path, PathBuf};

use tauri::Manager;

/// Kennung der normalen Version
pub const NORMAL: &str = "at.pholzreiter.leitwerk";

/// Ordner im Datenordner, die beide Programme gemeinsam nutzen (große Downloads)
const GETEILT: [&str; 4] = ["packs", "sprache", "stimmen", "supertonic"];

/// Merkt sich, dass die Einstellungen schon übernommen wurden
const MARKE: &str = ".von-normal-uebernommen";

/// Kennung der Beta
pub const BETA: &str = "at.pholzreiter.leitwerk.beta";

/// Normale Version: merkt sich, dass die Daten der Beta schon übernommen wurden
const MARKE_BETA: &str = ".von-beta-uebernommen";

/// Normale Version: Ordner im Datenordner für die bisherigen eigenen Daten vor der Übernahme
pub const SICHERUNG: &str = "sicherung-vor-1.0";

pub fn ist_beta(kennung: &str) -> bool {
    kennung.ends_with(".beta")
}

/// Der gleichnamige Ordner der normalen Version (gleiche Ebene, andere Kennung)
fn normal_neben(eigen: &Path) -> Option<PathBuf> {
    eigen.parent().map(|p| p.join(NORMAL))
}

/// Datenordner für die gemeinsam genutzten Downloads: in der Beta der Ordner der normalen Version.
pub fn gemeinsam(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    let eigen = app
        .path()
        .app_data_dir()
        .map_err(|e| format!("Datenordner nicht gefunden: {e}"))?;
    if ist_beta(&app.config().identifier) {
        if let Some(n) = normal_neben(&eigen) {
            return Ok(n);
        }
    }
    Ok(eigen)
}

/// Ordnerpaare (normal → beta), die beim ersten Start kopiert werden.
/// Muss laufen, bevor die Oberfläche startet (deren Speicher wird mitkopiert).
fn ordnerpaare(kennung: &str) -> Vec<(PathBuf, PathBuf, bool)> {
    let mut v = Vec::new();
    let env = |k: &str| std::env::var_os(k).map(PathBuf::from);
    if cfg!(target_os = "windows") {
        // Datenordner (Roaming) und Speicher der Oberfläche (WebView2, Local)
        if let Some(a) = env("APPDATA") {
            v.push((a.join(NORMAL), a.join(kennung), true));
        }
        if let Some(l) = env("LOCALAPPDATA") {
            for teil in ["Local Storage", "IndexedDB"] {
                let p = PathBuf::from("EBWebView").join("Default").join(teil);
                v.push((l.join(NORMAL).join(&p), l.join(kennung).join(&p), false));
            }
        }
    } else if cfg!(target_os = "macos") {
        if let Some(h) = env("HOME") {
            let lib = h.join("Library");
            v.push((lib.join("Application Support").join(NORMAL), lib.join("Application Support").join(kennung), true));
            // Speicher der Oberfläche (WKWebView: localStorage, IndexedDB)
            v.push((lib.join("WebKit").join(NORMAL), lib.join("WebKit").join(kennung), false));
        }
    } else if let Some(d) = env("XDG_DATA_HOME").or_else(|| env("HOME").map(|h| h.join(".local").join("share"))) {
        v.push((d.join(NORMAL), d.join(kennung), true));
    }
    v
}

/// Kopiert einen Ordner rekursiv; vorhandene Dateien bleiben, gesperrte Dateien werden übersprungen.
fn kopieren(von: &Path, nach: &Path, ohne: &[&str]) -> std::io::Result<()> {
    fs::create_dir_all(nach)?;
    for e in fs::read_dir(von)?.flatten() {
        let name = e.file_name();
        let n = name.to_string_lossy();
        if ohne.iter().any(|x| *x == n) || n == "LOCK" || n.ends_with(".part") {
            continue;
        }
        let ziel = nach.join(&name);
        let pfad = e.path();
        if pfad.is_dir() {
            let _ = kopieren(&pfad, &ziel, &[]);
        } else if !ziel.exists() {
            let _ = fs::copy(&pfad, &ziel);
        }
    }
    Ok(())
}

/// Beim ersten Start: die Beta übernimmt die Daten der normalen Version, die normale Version (ab 1.0) die der Beta.
pub fn erster_start(kennung: &str) {
    if ist_beta(kennung) {
        von_normal_uebernehmen(kennung);
    } else {
        // Paare (normal, beta, ist_daten) – dieselben Ordner, nur die Richtung ist umgekehrt
        beta_in_normal(&ordnerpaare(BETA));
    }
}

/// Beta: Einstellungen, Spielstände und Fälle der normalen Version einmalig übernehmen.
fn von_normal_uebernehmen(kennung: &str) {
    let paare = ordnerpaare(kennung);
    let Some((_, daten, _)) = paare.iter().find(|p| p.2) else { return };
    if daten.join(MARKE).exists() {
        return;
    }
    for (von, nach, ist_daten) in &paare {
        if !von.is_dir() {
            continue;
        }
        // Speicher der Oberfläche nur, wenn die Beta noch keinen eigenen hat
        if !*ist_daten && nach.exists() {
            continue;
        }
        let ohne: &[&str] = if *ist_daten { &GETEILT } else { &[] };
        if let Err(e) = kopieren(von, nach, ohne) {
            eprintln!("Beta: Übernehmen aus {} fehlgeschlagen: {e}", von.display());
        }
    }
    let _ = fs::create_dir_all(daten);
    let _ = fs::write(daten.join(MARKE), "Einstellungen der normalen Version übernommen\n");
}

/// Verschiebt einen Ordner; klappt das nicht (anderes Laufwerk), wird kopiert und das Original gelöscht.
fn verschieben(von: &Path, nach: &Path) -> std::io::Result<()> {
    if let Some(p) = nach.parent() {
        fs::create_dir_all(p)?;
    }
    if fs::rename(von, nach).is_ok() {
        return Ok(());
    }
    if von.is_dir() {
        kopieren(von, nach, &[])?;
        fs::remove_dir_all(von)
    } else {
        fs::copy(von, nach)?;
        fs::remove_file(von)
    }
}

/// Hat die Beta eigene Daten (mehr als nur die Marke vom Übernehmen)?
fn hat_daten(ordner: &Path) -> bool {
    fs::read_dir(ordner)
        .map(|it| it.flatten().any(|e| e.file_name().to_string_lossy() != MARKE))
        .unwrap_or(false)
}

/// Normale Version: einmalig die Daten der Beta übernehmen. `paare`: (normal, beta, ist_daten).
/// Die Beta gewinnt: Was die normale Version bisher hatte, kommt nach `<Datenordner>/sicherung-vor-1.0`
/// (ohne die großen gemeinsamen Downloads, die bleiben, wo sie sind).
fn beta_in_normal(paare: &[(PathBuf, PathBuf, bool)]) {
    let Some((daten, beta_daten, _)) = paare.iter().find(|p| p.2) else { return };
    if daten.join(MARKE_BETA).exists() {
        return;
    }
    if hat_daten(beta_daten) {
        let sicherung = daten.join(SICHERUNG);
        let mut n = 0;
        for (normal, beta, ist_daten) in paare {
            if *ist_daten {
                // eigene Dateien der normalen Version sichern, Downloads und Sicherung selbst bleiben
                if let Ok(it) = fs::read_dir(normal) {
                    for e in it.flatten() {
                        let name = e.file_name();
                        let n_ = name.to_string_lossy();
                        if GETEILT.iter().any(|x| *x == n_) || n_ == SICHERUNG || n_ == MARKE_BETA {
                            continue;
                        }
                        if let Err(f) = verschieben(&e.path(), &sicherung.join("daten").join(&name)) {
                            eprintln!("1.0: Sichern von {} fehlgeschlagen: {f}", e.path().display());
                        }
                    }
                }
                if let Err(f) = kopieren(beta, normal, &[MARKE]) {
                    eprintln!("1.0: Übernehmen aus {} fehlgeschlagen: {f}", beta.display());
                }
            } else {
                // Speicher der Oberfläche: ganz durch den der Beta ersetzen
                if !beta.is_dir() {
                    continue;
                }
                if normal.exists() {
                    if let Err(f) = verschieben(normal, &sicherung.join(format!("oberflaeche-{n}"))) {
                        eprintln!("1.0: Sichern von {} fehlgeschlagen: {f}", normal.display());
                    }
                    n += 1;
                }
                if let Err(f) = kopieren(beta, normal, &[]) {
                    eprintln!("1.0: Übernehmen aus {} fehlgeschlagen: {f}", beta.display());
                }
            }
        }
    }
    let _ = fs::create_dir_all(daten);
    let _ = fs::write(daten.join(MARKE_BETA), "Daten der Beta übernommen (LeitWerk 1.0)\n");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn ordner(name: &str) -> PathBuf {
        let d = std::env::temp_dir().join(format!("lw-beta-test-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&d);
        fs::create_dir_all(&d).unwrap();
        d
    }

    fn schreiben(p: &Path, text: &str) {
        fs::create_dir_all(p.parent().unwrap()).unwrap();
        fs::write(p, text).unwrap();
    }

    fn lesen(p: &Path) -> String {
        fs::read_to_string(p).unwrap_or_default()
    }

    #[test]
    fn normal_uebernimmt_beta_und_sichert_alte_daten() {
        let t = ordner("uebernehmen");
        let (nd, bd) = (t.join("normal"), t.join("beta"));
        let (nw, bw) = (t.join("web-normal"), t.join("web-beta"));
        schreiben(&nd.join("leitstelle.json"), "alt");
        schreiben(&nd.join("nur-normal.json"), "alt");
        schreiben(&nd.join("packs/karte.pack"), "gross");
        schreiben(&nw.join("speicher.db"), "alt");
        schreiben(&bd.join("leitstelle.json"), "beta");
        schreiben(&bd.join("spielstand-autosave.json"), "beta");
        schreiben(&bd.join(MARKE), "x");
        schreiben(&bw.join("speicher.db"), "beta");
        let paare = vec![(nd.clone(), bd.clone(), true), (nw.clone(), bw.clone(), false)];
        beta_in_normal(&paare);
        // Beta gewinnt
        assert_eq!(lesen(&nd.join("leitstelle.json")), "beta");
        assert_eq!(lesen(&nd.join("spielstand-autosave.json")), "beta");
        assert_eq!(lesen(&nw.join("speicher.db")), "beta");
        assert!(!nd.join("nur-normal.json").exists());
        assert!(!nd.join(MARKE).exists(), "Marke der Beta wird nicht mitkopiert");
        // Downloads bleiben, alte Daten sind gesichert
        assert_eq!(lesen(&nd.join("packs/karte.pack")), "gross");
        let s = nd.join(SICHERUNG);
        assert_eq!(lesen(&s.join("daten/leitstelle.json")), "alt");
        assert_eq!(lesen(&s.join("daten/nur-normal.json")), "alt");
        assert_eq!(lesen(&s.join("oberflaeche-0/speicher.db")), "alt");
        assert!(!s.join("daten/packs").exists());
        assert!(nd.join(MARKE_BETA).exists());
        // nur einmal: spätere Änderungen der Beta werden nicht mehr übernommen
        schreiben(&bd.join("leitstelle.json"), "beta-spaeter");
        beta_in_normal(&paare);
        assert_eq!(lesen(&nd.join("leitstelle.json")), "beta");
        let _ = fs::remove_dir_all(&t);
    }

    #[test]
    fn ohne_beta_bleibt_alles() {
        let t = ordner("ohnebeta");
        let (nd, bd) = (t.join("normal"), t.join("beta"));
        schreiben(&nd.join("leitstelle.json"), "alt");
        let paare = vec![(nd.clone(), bd.clone(), true), (t.join("wn"), t.join("wb"), false)];
        beta_in_normal(&paare);
        assert_eq!(lesen(&nd.join("leitstelle.json")), "alt");
        assert!(!nd.join(SICHERUNG).exists());
        assert!(nd.join(MARKE_BETA).exists());
        let _ = fs::remove_dir_all(&t);
    }

    #[test]
    fn neue_installation_bekommt_beta_daten() {
        let t = ordner("neu");
        let (nd, bd) = (t.join("normal"), t.join("beta"));
        let (nw, bw) = (t.join("wn"), t.join("wb"));
        schreiben(&bd.join("leitstelle.json"), "beta");
        schreiben(&bw.join("speicher.db"), "beta");
        beta_in_normal(&[(nd.clone(), bd, true), (nw.clone(), bw, false)]);
        assert_eq!(lesen(&nd.join("leitstelle.json")), "beta");
        assert_eq!(lesen(&nw.join("speicher.db")), "beta");
        let _ = fs::remove_dir_all(&t);
    }
}
