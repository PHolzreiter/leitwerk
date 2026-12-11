# LeitWerk 1.0 (Paul 11.12.2026): erste Vollversion. Im Update-Verlauf trägt alles vor 1.0 und jede „-beta“-Version
# das Schild „BETA“, Vollversionen (1.0.0, 1.1.0, …) nicht. Die Datenübernahme Beta → normale Version prüfen die
# Rust-Tests in src-tauri/src/beta.rs (cargo test --lib beta::).
# Aufruf: python3 v100test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8991", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
SCHILDER = """() => [...document.querySelectorAll('.hm-wurzel .l-tli')].map(li => {
    const v = [...li.querySelectorAll('span')].find(s => /^\\d+\\.\\d+\\.\\d+/.test(s.textContent.trim()));
    return v ? [v.textContent.trim(), !!li.querySelector('.l-beta')] : null; }).filter(Boolean)"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 950}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto("http://localhost:8991/?debug&seed=8991"); A.wait_for_timeout(2500)
        A.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(); }"); A.wait_for_timeout(500)
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1500)
        A.click("button[aria-controls='l-changelog']"); A.wait_for_timeout(1200)
        e = dict(A.evaluate(SCHILDER))
        print("    erste Einträge:", list(e.items())[:3])
        check(e.get("1.0.0") is False, "1.0.0 ist eine Vollversion (ohne BETA-Schild)")
        check(e.get("0.116.0-beta.86") is True, "0.116.0-beta.86 trägt das BETA-Schild")
        A.click("text=Alle Versionen"); A.wait_for_timeout(1500)
        e = dict(A.evaluate(SCHILDER))
        alt = [v for v in e if v.startswith("0.")]
        check(len(alt) > 200 and all(e[v] for v in alt), f"alle {len(alt)} Versionen vor 1.0 tragen das BETA-Schild")
        check(e.get("0.115.0") is True, "auch die frühere normale Version 0.115.0 gilt als Beta")
        check(not logs, f"keine Seitenfehler ({logs[:2]})")
        b.close()
finally:
    srv.terminate()
print("FEHLER:", fails)
