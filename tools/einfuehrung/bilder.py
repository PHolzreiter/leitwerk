# Bilder für die Einführung beim ersten Start (1.0.3-beta) erzeugen: public/einfuehrung/*.webp
#
# Fotografiert das echte Spiel aus dem Testbuild – mit dem eingebauten (neutralen) Abfrageschema und den
# neutralen Namen, also ohne eigene Dateien. Nach größeren Änderungen an der Oberfläche einfach neu laufen lassen.
#
# Aufruf (im Ordner code/):
#   tools/tests/bau.sh                       # Testbuild nach tools/tests/web (LW_PRIVAT hier NICHT nötig)
#   python3 tools/einfuehrung/bilder.py [web-build] [kartenordner]
# Kartenordner: die Kartenpakete (*.pmtiles) einer installierten LeitWerk-App, damit auf den Bildern eine Karte
# zu sehen ist. Standard: ~/Library/Application Support/at.pholzreiter.leitwerk/packs (macOS).
import http.server, os, re, socketserver, sys, threading
from io import BytesIO
from playwright.sync_api import sync_playwright
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HIER, "..", ".."))
WEB = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(REPO, "tools", "tests", "web"))
KARTEN = os.path.expanduser(sys.argv[2] if len(sys.argv) > 2 else "~/Library/Application Support/at.pholzreiter.leitwerk/packs")
ZIEL = os.path.join(REPO, "public", "einfuehrung")
PORT = 8991
os.makedirs(ZIEL, exist_ok=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    """Testbuild ausliefern; /maps/* aus dem Kartenordner – mit Range-Anfragen (pmtiles liest stückweise)."""

    def __init__(self, *a, **k):
        super().__init__(*a, directory=WEB, **k)

    def log_message(self, *a):
        pass

    def do_GET(self):
        if not self.path.startswith("/maps/"):
            return super().do_GET()
        name = os.path.basename(self.path.split("?")[0])
        datei = os.path.join(KARTEN, name)
        if not os.path.isfile(datei):
            self.send_error(404)
            return
        groesse = os.path.getsize(datei)
        m = re.match(r"bytes=(\d+)-(\d*)", self.headers.get("Range", ""))
        von, bis = (int(m.group(1)), int(m.group(2)) if m.group(2) else groesse - 1) if m else (0, groesse - 1)
        bis = min(bis, groesse - 1)
        with open(datei, "rb") as f:
            f.seek(von)
            daten = f.read(bis - von + 1)
        self.send_response(206 if m else 200)
        self.send_header("Content-Type", "application/octet-stream")
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Length", str(len(daten)))
        if m:
            self.send_header("Content-Range", f"bytes {von}-{bis}/{groesse}")
        self.end_headers()
        self.wfile.write(daten)


def speichern(png: bytes, name: str, breite=1400):
    bild = Image.open(BytesIO(png)).convert("RGB")
    if bild.width > breite:
        bild = bild.resize((breite, round(bild.height * breite / bild.width)), Image.LANCZOS)
    pfad = os.path.join(ZIEL, name)
    bild.save(pfad, "WEBP", quality=82, method=6)
    print(f"  {name}: {bild.width}×{bild.height}, {os.path.getsize(pfad) // 1024} KB")


WARTE = "const warte = async (f, ms = 20000) => { const bis = Date.now() + ms; while (Date.now() < bis) { try { const x = f(); if (x) return x; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); } return null; };"

# Leitstelle: ruhiger Vormittag, drei Einsätze, Fahrzeuge alarmiert und unterwegs
LEITSTELLE = "async () => { " + WARTE + r"""
  const L = window.__lw, s = L.sim;
  await warte(() => Object.keys(s.state.fahrzeuge).length);
  s.settings.generatorAktiv = false; s.settings.ktAktiv = false; L.kiPrefsSetzen({ aktiv: false });
  const d = new Date(s.state.zeit); d.setHours(10, 12, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
  const frei = () => Object.values(s.state.fahrzeuge).filter((f) => f.phase === 'frei' && !f.pilot);
  const ids = [];
  for (const schwere of ['kritisch', 'normal', 'normal']) {
    const e = await s.generiere(schwere);
    s.anrufAnnehmen(e.id); s.anrufBeenden(e.id);
    s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse }, code: e.wahr.code });
    const nah = (f) => Math.hypot(f.lat - e.wahr.lat, f.lon - e.wahr.lon);
    const rtw = frei().filter((f) => f.kategorie === 'RTW').sort((a, b) => nah(a) - nah(b))[0];
    const nef = schwere === 'kritisch' ? frei().filter((f) => f.kategorie === 'NEF').sort((a, b) => nah(a) - nah(b))[0] : null;
    s.alarmiere(e.id, [rtw, nef].filter(Boolean).map((f) => f.id));
    ids.push(e.id);
  }
  s.start(); s.setTempo(5);
  await new Promise((r) => setTimeout(r, 9000));
  s.setTempo(1); s.pause && s.pause();
  return ids; }"""


def leitstelle(b):
    A = b.new_page(viewport={"width": 1600, "height": 950}, device_scale_factor=1)
    A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, einfDispo: true, einfPilot: true, statistikHinweis: true}))")
    A.goto(f"http://127.0.0.1:{PORT}/?debug&seed=21")
    A.wait_for_timeout(3500)
    ids = A.evaluate(LEITSTELLE)
    A.evaluate("(id) => window.__lw.sel.waehle('einsatz', id)", ids[0])
    A.wait_for_timeout(3500)
    speichern(A.screenshot(), "dispo-ueberblick.webp")

    # Einsatzmaske mit Fahrzeugen
    maske = A.get_by_role("region", name="RD-Übersicht", exact=True).first
    speichern(maske.screenshot(), "dispo-einsatz.webp", 1100)

    # Funk
    funk = A.get_by_role("region", name="Funk", exact=True).first
    speichern(funk.screenshot(), "dispo-funk.webp", 900)

    # Kopfleiste mit geöffnetem „Fenster“-Menü
    A.get_by_role("button", name="Fenster", exact=True).click()
    A.wait_for_timeout(700)
    speichern(A.screenshot(clip={"x": 600, "y": 0, "width": 1000, "height": 520}), "dispo-fenster.webp", 1000)
    A.keyboard.press("Escape")

    # Abfrage: neuer Anruf, angenommen
    A.evaluate("async () => { const s = window.__lw.sim; const e = await s.generiere('normal'); s.anrufAnnehmen(e.id); window.__lw.panelZeigen('abfrage'); }")
    A.wait_for_timeout(3000)
    abf = A.get_by_role("region", name="Abfrage", exact=True).first
    if abf.count():
        speichern(abf.screenshot(), "dispo-abfrage.webp", 1100)
    else:
        speichern(A.screenshot(), "dispo-abfrage.webp")

    # Einstellungen mit Suche
    A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' })")
    A.wait_for_timeout(2000)
    A.fill("#l-ssuche", "Sprechtaste")
    A.wait_for_timeout(1200)
    speichern(A.screenshot(), "dispo-einstellungen.webp")
    A.close()


PILOT = "async () => { " + WARTE + r"""
  const L = window.__lw, s = L.sim;
  await warte(() => Object.keys(s.state.fahrzeuge).length);
  const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: ich.name || 'Pilot' });
  await warte(() => Object.keys(s.state.fahrzeuge).length); await new Promise((r) => setTimeout(r, 800));
  const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
  const h = Object.values(s.state.fahrzeuge).find((f) => f.funkrufname === '99/002') || Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH');
  await s.call('pilotUebernehmen', h.id); s.pilotTestGebiet(h.id);
  if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false);
  await L.pilotUi.oeffnen(); window.__heli = h.id;
  await s.call('pilotTestEinsatz', h.id, 'normal'); await s.call('pilotStatus', h.id, 'alarmiert');
  return h.funkrufname; }"""
AMBO = r"""async () => { const s = window.__lw.sim; await s.call('pilotStatus', window.__heli, 'zumBO'); const f = s.state.fahrzeuge[window.__heli];
  const e = s.einsatz(f.einsatzId); f.lat = e.adresse.lat; f.lon = e.adresse.lon; await s.call('pilotStatus', window.__heli, 'amBO'); }"""


def pilot(b):
    A = b.new_page(viewport={"width": 1600, "height": 950}, device_scale_factor=1)
    A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, einfDispo: true, einfPilot: true, statistikHinweis: true}))")
    A.goto(f"http://127.0.0.1:{PORT}/?debug&seed=8987")
    A.wait_for_timeout(3500)
    A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
    print("  Hubschrauber", A.evaluate(PILOT))
    A.wait_for_timeout(3500)
    speichern(A.screenshot(), "pilot-ueberblick.webp")
    speichern(A.screenshot(clip={"x": 0, "y": 0, "width": 965, "height": 830}), "pilot-alarm.webp", 1000)
    A.evaluate(AMBO)
    A.evaluate("() => { window.__lw.sim.state.zeit += 6 * 60000; }")
    A.wait_for_timeout(3000)
    # Patient (Teambericht) und daneben die Karte mit dem Einsatzort
    pat = A.locator(".pvn-patk").first
    bx = pat.bounding_box() if pat.count() else None
    if bx:
        x = max(0, bx["x"] - 6); y = max(0, bx["y"] - 6)
        speichern(A.screenshot(clip={"x": x, "y": y, "width": 1600 - x, "height": min(640, 950 - y)}), "pilot-patient.webp", 1000)
    else:
        speichern(A.screenshot(), "pilot-patient.webp")
    A.locator(".pvn-leiste button", has_text="Status").first.click(force=True)
    A.wait_for_timeout(1500)
    funk = A.locator(".pv-funk").first
    if funk.count() and funk.is_visible() and funk.bounding_box()["height"] > 150:
        speichern(A.screenshot(), "pilot-funk.webp")
    else:
        speichern(A.screenshot(), "pilot-funk.webp")
    A.close()


socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    if not os.path.isdir(KARTEN):
        print(f"Hinweis: kein Kartenordner ({KARTEN}) – die Bilder zeigen keine Karte.")
    with sync_playwright() as p:
        b = p.chromium.launch()
        print("Leitstelle")
        leitstelle(b)
        print("Pilot")
        pilot(b)
        b.close()
finally:
    srv.shutdown()
print("fertig →", ZIEL)
