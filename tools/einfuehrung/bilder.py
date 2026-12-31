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
PORT = int(os.environ.get("PORT", "8991"))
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


def nummern(A, liste):
    """Gelbe Nummernkreise an Elemente setzen (passend zu den „punkten“ in schritte.ts); leere Liste entfernt sie"""
    A.evaluate("""(l) => { document.querySelectorAll('.bild-nr').forEach((x) => x.remove());
      for (const [sel, n, rechts] of l) { const e = [...document.querySelectorAll(sel)].find((x) => x.offsetParent); if (!e) { console.warn('fehlt', sel); continue; }
        const r = e.getBoundingClientRect(), k = document.createElement('div'); k.className = 'bild-nr'; k.textContent = n;
        k.style.cssText = `position:fixed;z-index:2147483647;left:${rechts ? r.right - 13 : r.left - 25}px;top:${r.top - 13}px;width:26px;height:26px;border-radius:50%;background:#FFC72C;color:#111216;font:700 15px/26px Inter,sans-serif;text-align:center;box-shadow:0 0 0 3px rgba(11,13,17,.85)`;
        document.body.appendChild(k); } }""", [list(x) for x in liste])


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
    // Fälle ohne Notruf (z. B. Rufhilfe) überspringen
    let e = null;
    for (let i = 0; i < 20 && !e; i++) { const x = await s.generiere(schwere); try { s.anrufAnnehmen(x.id); e = x; } catch (f) { x.zustand = 'abgeschlossen'; } } s.anrufBeenden(e.id);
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

    # Funk: auf „Text“ gestellt, mit den Nummern aus schritte.ts
    funk = A.get_by_role("region", name="Funk", exact=True).first
    A.locator(".steuer button:visible", has_text="Text").first.click()
    A.wait_for_timeout(900)
    nummern(A, [(".steuer button.ptt, .steuer button[title^='Gedrückt halten']", 1), (".segs.modus button:last-child", 2, 1), (".f-text .eing", 3, 1)])
    bx = funk.bounding_box()
    speichern(A.screenshot(clip={"x": bx["x"], "y": bx["y"], "width": bx["width"], "height": min(310, bx["height"])}), "dispo-funk.webp", 900)
    nummern(A, [])

    # Kopfleiste mit geöffnetem „Fenster“-Menü
    A.get_by_role("button", name="Fenster", exact=True).click()
    A.wait_for_timeout(700)
    speichern(A.screenshot(clip={"x": 600, "y": 0, "width": 1000, "height": 520}), "dispo-fenster.webp", 1000)
    A.keyboard.press("Escape")

    # Notruf: links klingelt es, rechts das laufende Gespräch – ein breites Bild mit Nummern
    A.evaluate("async () => { const s = window.__lw.sim; let e; for (let i = 0; i < 20; i++) { e = await s.generiere('kritisch'); if (e.anruf && e.anruf.status === 'klingelt' && !/-(26|33)/.test(e.wahr.code)) break; e.zustand = 'abgeschlossen'; } window.__e = e.id; window.__lw.panelZeigen('abfrage'); s.start(); }")
    A.wait_for_timeout(2500)
    ab = A.locator("button:visible", has_text="Abheben").first
    karte = ab.evaluate("(b) => { let k = b; while (k.parentElement && k.getBoundingClientRect().width < 400) k = k.parentElement; const r = k.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }")
    ab.evaluate("(b) => b.setAttribute('data-nr', '1')")
    nummern(A, [("[data-nr='1']", 1, 1)])
    links = Image.open(BytesIO(A.screenshot(clip={"x": karte["x"] - 12, "y": karte["y"] - 30, "width": karte["width"] + 24, "height": karte["height"] + 42}))).convert("RGB")
    A.evaluate("() => { const s = window.__lw.sim, e = s.einsatz(window.__e); s.anrufAnnehmen(e.id); s.aktualisiere(e.id, { code: e.wahr.code }); }")
    A.wait_for_timeout(2500)
    abf = A.get_by_role("region", name="Abfrage", exact=True).first.bounding_box()
    A.evaluate("""() => { const q = [...document.querySelectorAll('*')].filter(x => x.offsetParent && !x.children.length && x.closest('[role=region],.aw-gruppe,body'));
      const frage = q.find(x => /^Frage \\d+ von/.test(x.textContent.trim()));
      let kasten = frage; while (kasten && kasten.getBoundingClientRect().width < 400) kasten = kasten.parentElement; if (kasten) kasten.setAttribute('data-nr', '2');  }""")
    A.evaluate("() => { const f = [...document.querySelectorAll('input')].find((x) => x.offsetParent && x.placeholder.startsWith('Eigene Frage')); f.setAttribute('data-nr', '3'); }")
    nummern(A, [("[data-nr='2']", 2), ("[data-nr='3']", 3, 1), ("button.vcode", 4, 1)])
    feld = A.locator("input[placeholder^='Eigene Frage']:visible").first.bounding_box()
    rechts = Image.open(BytesIO(A.screenshot(clip={"x": abf["x"], "y": 186, "width": abf["width"], "height": feld["y"] + feld["height"] + 14 - 186}))).convert("RGB")
    nummern(A, [])
    rand = 24
    w = Image.new("RGB", (links.width + rechts.width + 3 * rand, rechts.height + 2 * rand), "#0b0d11")
    w.paste(links, (rand, (w.height - links.height) // 2))
    w.paste(rechts, (links.width + 2 * rand, rand))
    puffer = BytesIO(); w.save(puffer, "PNG")
    speichern(puffer.getvalue(), "dispo-notruf.webp", 1100)
    alarmieren(A)
    A.close()


def alarmieren(A):
    """Fahrzeuge alarmieren: links Einsatz + Fahrzeugliste (vor dem Alarm), rechts die Karte danach – ein breites Bild"""
    A.set_viewport_size({"width": 1600, "height": 1130})
    A.evaluate("""async () => { const s = window.__lw.sim; s.pause && s.pause(); let e;
      for (let i = 0; i < 60; i++) { e = await s.generiere('kritisch'); if (e.anruf && e.anruf.status === 'klingelt' && /-(6|9|10|19|28)[DE]/.test(e.wahr.code)) break; e.zustand = 'abgeschlossen'; }
      s.anrufAnnehmen(e.id); s.anrufBeenden(e.id); window.__e = e.id;
      // Einsatzort in die Nähe einer Wache legen, damit die Anfahrt auf der Karte gut zu sehen ist
      const w = Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NEF' && f.phase === 'frei' && /^57/.test(f.funkrufname)); e.wahr.lat = w.lat + 0.022; e.wahr.lon = w.lon + 0.03;
      s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: 'Testgasse 6, Testort' }, code: e.wahr.code }); window.__lw.sel.waehle('einsatz', e.id); }""")
    A.wait_for_timeout(4000)
    maske = A.get_by_role("region", name="RD-Übersicht", exact=True).first
    # Der Inhalt liegt nicht im Fensterrahmen, sondern darüber: auf der ganzen Seite suchen
    knopf = A.locator("button:visible", has_text=re.compile("alarmieren$")).first
    A.evaluate("() => document.querySelector(`.ez[data-id='${window.__e}']`).setAttribute('data-nr', 'a1')")
    # Fahrzeugzeile: vom Text hinauf bis zur vollen Breite
    A.evaluate("""(m) => { const t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n, r;
      while ((n = t.nextNode())) { r = n.parentElement.getBoundingClientRect(); if (/^Frei auf/.test(n.textContent.trim()) && r.width && r.x > m.x && r.x < m.x + m.width) break; }
      let x = n.parentElement; while (x.getBoundingClientRect().width < 400) x = x.parentElement; x.setAttribute('data-nr', 'a2'); x.nextElementSibling.setAttribute('data-nr', 'a2n');
      for (const b of document.querySelectorAll('button')) if (/^(Zusammenlegen|Einsatz schließen|Vormerken)$/.test(b.textContent.trim())) b.style.visibility = 'hidden'; }""", maske.bounding_box())
    knopf.evaluate("(b) => b.setAttribute('data-nr', 'a3')")
    nummern(A, [("[data-nr='a1']", 1, 1), ("[data-nr='a2n']", 2, 1), ("[data-nr='a3']", 3, 1)])
    A.wait_for_timeout(200)
    foto = Image.open(BytesIO(A.screenshot())).convert("RGB")
    kasten = lambda n: A.locator(f"[data-nr='{n}']").first.bounding_box()
    m, z1, z2, k = maske.bounding_box(), kasten("a1"), kasten("a2"), kasten("a3")
    aus = lambda x, y, b, h: foto.crop((round(x), round(y), round(x + b), round(y + h)))
    liste = aus(z1["x"] - 14, z1["y"] - 34, z1["width"] + 28, z1["height"] + 34)
    liste = liste.resize((round(m["width"]), round(liste.height * m["width"] / liste.width)), Image.LANCZOS)
    zeilen = aus(m["x"], z2["y"] - 36, m["width"], 36 + 5 * z2["height"])
    alarm = aus(m["x"], k["y"] - 14, m["width"], k["height"] + 26)
    nummern(A, [])
    knopf.click()
    A.evaluate("() => { const s = window.__lw.sim; s.start(); s.setTempo(10); }")
    A.wait_for_timeout(int(os.environ.get("FAHRT", "14000")))
    A.evaluate("() => { const s = window.__lw.sim; s.setTempo(1); s.pause && s.pause(); }")
    auf = A.get_by_role("button", name="Auf Karte")
    if auf.count():
        auf.first.click()
    A.wait_for_timeout(3500)
    # weiter weg, damit Fahrzeuge und Einsatzort zusammen zu sehen sind
    for _ in range(int(os.environ.get("ZOOM", "3"))):
        A.locator(".maplibregl-canvas:visible").first.press("-")
        A.wait_for_timeout(500)
    A.wait_for_timeout(1500)
    nummern(A, [(".km.pinm.maplibregl-marker[data-id='" + A.evaluate("() => window.__e") + "']", 4)])
    A.evaluate("() => document.activeElement && document.activeElement.blur()")
    karte = A.get_by_role("region", name="Karte", exact=True).first.bounding_box()
    if os.environ.get("AUS"):
        A.screenshot(path=os.environ["AUS"])
    rand, luft = 24, 14
    hoehe = liste.height + zeilen.height + alarm.height + 2 * luft
    rechts = Image.open(BytesIO(A.screenshot(clip={"x": karte["x"], "y": karte["y"] + 204, "width": karte["width"], "height": min(hoehe, karte["height"] - 204)}))).convert("RGB")
    w = Image.new("RGB", (liste.width + rechts.width + 3 * rand, hoehe + 2 * rand), "#0b0d11")
    y = rand
    for teil in (liste, zeilen, alarm):
        w.paste(teil, (rand, y)); y += teil.height + luft
    w.paste(rechts, (liste.width + 2 * rand, rand + (hoehe - rechts.height) // 2))
    puffer = BytesIO(); w.save(puffer, "PNG")
    speichern(puffer.getvalue(), "dispo-alarm.webp", 1100)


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
    # breit, damit Monitor und Befund nebeneinander stehen
    A.set_viewport_size({"width": 2100, "height": 1150})
    A.wait_for_timeout(9500)
    # Patientenblatt mit Monitor
    pat = A.locator(".pvb").first
    bx = pat.bounding_box() if pat.count() else None
    if bx:
        x = max(0, bx["x"] - 6); y = max(0, bx["y"] - 6)
        speichern(A.screenshot(clip={"x": x, "y": y, "width": bx["width"] + 12, "height": min(bx["height"] + 12, 1150 - y)}), "pilot-patient.webp", 1000)
    else:
        speichern(A.screenshot(), "pilot-patient.webp")
    A.set_viewport_size({"width": 1600, "height": 950})
    A.wait_for_timeout(800)
    A.locator(".pvn-leiste button", has_text="Status").first.click(force=True)
    A.wait_for_timeout(1500)
    nummern(A, [(".pv-funk .steuer button[title^='Gedrückt halten']", 1), (".pv-funk .segs.modus button:last-child", 2, 1)])
    geraet = A.locator(".pv-funk img.fg-bild:visible").first.bounding_box()
    leiste = A.locator(".pv-funk .steuer:visible").first.bounding_box()
    y = geraet["y"] - 16
    speichern(A.screenshot(clip={"x": geraet["x"] - 24, "y": y, "width": geraet["width"] + 48, "height": leiste["y"] + leiste["height"] + 14 - y}), "pilot-funk.webp", 1000)
    A.close()


socketserver.ThreadingTCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
try:
    if not os.path.isdir(KARTEN):
        print(f"Hinweis: kein Kartenordner ({KARTEN}) – die Bilder zeigen keine Karte.")
    with sync_playwright() as p:
        b = p.chromium.launch()
        # NUR=leitstelle bzw. NUR=pilot: nur ein Teil (mit eigenem PORT können beide gleichzeitig laufen)
        nur = os.environ.get("NUR")
        for name, teil in (("leitstelle", leitstelle), ("pilot", pilot)):
            if not nur or nur == name:
                print(name)
                teil(b)
        b.close()
finally:
    srv.shutdown()
print("fertig →", ZIEL)
