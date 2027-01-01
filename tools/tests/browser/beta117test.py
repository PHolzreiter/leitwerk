# Neues Tablet (Paul 31.12.2026): zwei Aussehen, „Standard“ und „Avionik“, umschaltbar am Tablet.
# Die unteren Tasten bei Avionik sind auf jeder Seite da, auch in den Einstellungen, nichts verschwindet.
# Dazu: gebaute Seite passt zu den Quellen, Großeinsatz, Heimweg, kein Inhalt außerhalb des Bildes, Hinweis ohne LeitWerk.
# Aufruf: python3 beta117test.py <arbeitsordner> <web-build>
import json, os, shutil, subprocess, sys, time
from playwright.sync_api import sync_playwright
import tablet as T
S = sys.argv[1]; DIST = sys.argv[2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
lies = lambda *p: open(os.path.join(REPO, *p), encoding="utf-8").read()
SEITE = lies("src-tauri", "src", "efb.html"); MON = lies("src", "ui", "pilot", "monitor", "monitor.js")
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

r = subprocess.run([shutil.which("node") or "node", "tools/tablet_bauen.mjs", "--pruefen"], cwd=REPO, capture_output=True, text=True)
check(r.returncode == 0, f"efb.html ist aus den Quellen gebaut ({(r.stdout + r.stderr).strip()[:120]})")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9059", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
START = r"""async () => {
  const L = window.__lw; const s = L.sim;
  const warte = async (f, ms = 20000) => { const bis = Date.now() + ms; while (Date.now() < bis) { try { const x = f(); if (x) return x; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); } return null; };
  await warte(() => Object.keys(s.state.fahrzeuge).length);
  const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: ich.name || 'Pilot' });
  await warte(() => Object.keys(s.state.fahrzeuge).length); await new Promise((r) => setTimeout(r, 800));
  const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
  const h = Object.values(s.state.fahrzeuge).find((f) => f.funkrufname === '99/002') || Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH');
  await s.call('pilotUebernehmen', h.id); s.pilotTestGebiet(h.id);
  if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false);
  await L.pilotUi.oeffnen(); window.__heli = h.id; return h.funkrufname; }"""
SIM = "window.__lw.sim"
EINSATZ = f"async (art) => {{ try {{ await {SIM}.call('pilotTestEinsatz', window.__heli, art); return 'ok'; }} catch (e) {{ return 'X ' + e.message; }} }}"
ST = f"async (k) => {{ try {{ await {SIM}.call('pilotStatus', window.__heli, k); return 'ok'; }} catch (e) {{ return 'X ' + e.message; }} }}"
HIN = f"() => {{ const s = {SIM}, f = s.state.fahrzeuge[window.__heli], e = s.einsatz(f.einsatzId); f.lat = e.adresse.lat; f.lon = e.adresse.lon; }}"
NEU = "() => window.__pilot.handy().neu"
# was über den Bildrand hinausragt (Rollflächen, Karte und Monitor schneiden selbst ab)
RAND = """() => [...document.querySelectorAll('#app button, #buchen button, #alarm button')].filter((x) => { if (getComputedStyle(x).visibility === 'hidden') return false; if (x.closest('[data-roll], .bi')) return false; if (x.closest('[data-monitor]')) { const m = x.closest('[data-monitor]').getBoundingClientRect(), b = x.getBoundingClientRect(); return b.width && (b.right > m.right + 2 || b.bottom > m.bottom + 2 || b.left < m.left - 2); } const b = x.getBoundingClientRect(); return b.width && (b.left < -1 || b.top < -1 || b.right > innerWidth + 1 || b.bottom > innerHeight + 1); }).map((x) => { const b = x.getBoundingClientRect(); return (x.innerText.trim() || x.getAttribute('aria-label') || x.className || x.getAttribute('data-lwt') || '?').slice(0, 24) + ' ' + [b.left, b.top, b.right, b.bottom].map(Math.round); })"""
UNTEN = "() => [...document.querySelectorAll('#ku button')].filter((x) => x.getBoundingClientRect().height > 20).map((x) => x.innerText.trim())"
NORMAL = ["ÜBERSICHT", "EINHEITEN", "ABFRAGE", "VERLAUF", "ALLE EINSÄTZE"]; GROSS = ["ÜBERSICHT", "GROSSEINSATZ", "EINHEITEN", "VERLAUF", "ALLE EINSÄTZE"]

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 950}); A.on("pageerror", lambda e: logs.append(f"SPIEL {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:9059/?debug&seed=117"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        print("    Heli", A.evaluate(START)); netz = {"da": True, "mod": None}

        def tablet(design, w, h):
            g = b.new_context(viewport={"width": w, "height": h}).new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: logs.append(f"{design} {e}"))
            def route(rq):
                u = rq.request.url
                if "/stand" in u or "/befehl" in u or "/ekg" in u:
                    if not netz["da"]: return rq.abort()
                    if "/befehl" in u:
                        if not rq.request.post_data.startswith("funk_"): A.evaluate("(x) => window.__pilot.handyBefehl(x)", rq.request.post_data)
                        return rq.fulfill(status=200, body="ok")
                    d = A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))" if "/stand" in u else "() => window.__pilot.ekg() || {}")
                    if "/stand" in u and netz["mod"]: netz["mod"](d)
                    return rq.fulfill(status=200, content_type="application/json", body=json.dumps(d))
                if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=MON)
                if u.endswith("/efb"): return rq.fulfill(status=200, content_type="text/html", body=SEITE)
                rq.fulfill(status=404, body="")
            g.route("**/*", route); T.aussehen(g, design); g.goto("http://geraet.test/efb"); g.wait_for_selector('[data-tab="einst"]'); return g
        G = {("standard", "quer"): tablet("standard", 1024, 700), ("standard", "hoch"): tablet("standard", 700, 1024), ("avionik", "quer"): tablet("avionik", 1024, 700), ("avionik", "hoch"): tablet("avionik", 700, 1024)}
        AV = {k: g for k, g in G.items() if k[0] == "avionik"}
        def ruhe(ms=1600): next(iter(G.values())).wait_for_timeout(ms)
        def rand(wo):
            x = {"/".join(k): g.evaluate(RAND) for k, g in G.items()}; check(not any(x.values()), f"{wo}: alle Knöpfe im Bild ({ {k: v for k, v in x.items() if v} })")
        def unten(wo, soll):
            x = [g.evaluate(UNTEN) for g in AV.values()]; check(all(y == soll for y in x), f"Avionik, {wo}: untere Tasten da ({'|'.join(x[0])})")

        # 1) ohne Einsatz
        unten("ohne Einsatz", ["BEREIT"] + NORMAL[1:]); rand("ohne Einsatz")
        for g in AV.values(): T.reiter(g, "einst")
        unten("Einstellungen ohne Einsatz", ["BEREIT"] + NORMAL[1:])
        for g in AV.values(): g.click('#ku [data-sprung="einsatz"]')

        # 2) Einsatz am Berufungsort: jede Seite beider Aussehen
        A.evaluate(EINSATZ, "normal"); ruhe(6500)
        check(all(g.locator("#alarm .al").is_visible() for g in G.values()), "Alarm über allem, in beiden Aussehen"); rand("Alarm")
        for k in ("alarmiert", "zumBO"): A.evaluate(ST, k)
        A.evaluate(HIN); A.evaluate(ST, "amBO"); ruhe(2500)
        for was in ("status", "einst"):
            for g in G.values(): T.reiter(g, was)
            unten(was, NORMAL); rand(was)
        for was in ("patient", "monitor", "abfrage", "verlauf"):
            for g in G.values(): T.ansicht(g, was)
            unten(was, NORMAL); rand(was)
        # aus den Einstellungen führt jede untere Taste auf ihre Seite
        g = AV[("avionik", "hoch")]; ziele = {}
        for was in ("einsatz", "einheiten", "abfrage", "verlauf", "liste"):
            T.reiter(g, "einst"); g.click(f'#ku [data-sprung="{was}"]'); g.wait_for_timeout(500); ziele[was] = g.locator(f'#ku .an[data-sprung="{was}"]').count() == 1 and g.locator(".einst").count() == 0
        check(all(ziele.values()), f"Avionik: untere Tasten springen aus EINST auf ihre Seite ({ziele})")

        # Meldebild in der Abfrage, EINSATZ führt aus einem gewählten Einsatz zurück zum laufenden
        netz["mod"] = lambda d: d["neu"]["liste"][0].update(meldebild="Testmeldung vom Anrufer"); T.ansicht(g, "abfrage"); g.wait_for_timeout(1300); check("Testmeldung vom Anrufer" in g.inner_text(".abfrage"), "Meldebild steht in der Abfrage"); netz["mod"] = None
        T.liste(g); g.locator("[data-einsatz]").first.click(); g.wait_for_timeout(300); g.click('#ko [data-sprung="jetzt"]'); g.wait_for_timeout(300); check(g.evaluate("() => K.A.sel") == "", "Avionik: EINSATZ führt zum laufenden Einsatz zurück")
        # gedrückt halten, während sich die Anzeige ändert: der Druck zählt trotzdem
        q = G[("standard", "quer")]; T.reiter(q, "einst"); n = [0]
        def zappeln(d): n[0] += 1; d["flug"] = "Starten " + str(n[0])
        netz["mod"] = zappeln; x = q.locator('[data-pref="gross:1"]').bounding_box(); q.mouse.move(x["x"] + 10, x["y"] + 10); q.mouse.down(); q.wait_for_timeout(1200); q.mouse.up(); q.wait_for_timeout(400)
        check("gross" in q.evaluate("() => document.body.className"), "langer Druck während neuer Daten geht nicht verloren"); q.click('[data-pref="gross:0"]')
        # dasselbe, wenn vorher eine andere Taste den Fokus hatte
        g = AV[("avionik", "quer")]; T.reiter(g, "karte"); g.click('#ku [data-folgen]'); g.wait_for_timeout(300); z0 = g.evaluate("() => K.karten.a.z")
        def naeher(d): n[0] += 1; d["neu"]["tab"]["karte"]["nav"] = {"kurs": "090", "mag": "", "km": f"{n[0]},0 km", "min": "3 min", "an": "10:09"}
        netz["mod"] = naeher; x = g.locator('[data-zoom="-1"]').bounding_box(); g.mouse.move(x["x"] + 8, x["y"] + 8); g.mouse.down(); g.wait_for_timeout(1200); g.mouse.up(); g.wait_for_timeout(300); z1 = g.evaluate("() => K.karten.a.z"); check(z1 < z0, f"langer Druck auf „−“ der Karte zählt ({z0} → {z1})")
        # Zielort nach „Notarzt fährt mit“: nur das Ziel, nicht der ganze Satz
        for satz, soll in (("NA fährt im RTW mit, NAH fliegt leer nach – RTW bucht selbst", "RTW sucht aus"), ("NA fährt im RTW mit ins Testhaus, NAH fliegt leer nach (Chirurgie)", "Testhaus"), ("NAH transportiert in die Klinik Test", "Klinik Test"), ("NAH transportiert nach Teststadt (Interne)", "Teststadt")):
            netz["mod"] = lambda d: d["neu"].update(planT=satz + " · danach Status 6"); T.ansicht(q, "einsatz"); q.wait_for_timeout(1500); t = q.locator(".zielz b").first.inner_text(); check(t == soll, f"Zielort „{t}“ aus „{satz[:44]}…“")
        netz["mod"] = None

        # 3) umschalten am Tablet, bleibt nach dem Neuladen
        g = G[("standard", "quer")]; T.reiter(g, "einst"); g.click('[data-pref="design:avionik"]'); g.wait_for_timeout(1200); erst = T.ist_avionik(g)
        g.reload(); g.wait_for_selector('[data-tab="einst"]'); dann = T.ist_avionik(g); T.reiter(g, "einst"); g.click('[data-pref="design:standard"]'); g.wait_for_timeout(1200)
        check(erst and dann and not T.ist_avionik(g), "Umschalten Standard, Avionik und zurück, Wahl bleibt gespeichert")
        for g in G.values(): T.reiter(g, "einst"); g.click('[data-pref="gross:1"]'); g.wait_for_timeout(300)
        ruhe(600); unten("große Schrift", NORMAL); rand("große Schrift")
        for g in G.values(): g.click('[data-pref="gross:0"]'); T.reiter(g, "einsatz")

        # 4) Heimweg: Status 6 zeigt den Weg zum Stützpunkt, der Kurs liegt zwischen 0 und 360
        A.evaluate("async () => { await window.__lw.sim.call('pilotPlan', window.__heli, { art: 'kein', grund: 'kein' }); }"); A.evaluate(ST, "freiFunk"); ruhe(1800)
        n = A.evaluate(NEU); k = (n["tab"].get("karte") or {}).get("heimweg") or {}; v = k.get("nav") or {}
        check(bool(k.get("ziel")) and 0 <= int(v.get("kurs") or -1) <= 360 and v.get("km"), f"Heimweg nach Status 6 ({json.dumps(k, ensure_ascii=False)[:170]})")
        unten("nach dem Einsatz", ["BEREIT"] + NORMAL[1:]); A.evaluate(ST, "freiWache"); ruhe(600)

        # 5) Großeinsatz: alle Fahrzeuge am Tablet, die Liste fürs X-Plane-Plugin bleibt bei acht
        print("    Großeinsatz", A.evaluate(EINSATZ, "gross")); ruhe(6500); A.evaluate(ST, "alarmiert"); A.evaluate(ST, "zumBO"); ruhe(1800); t = A.evaluate(NEU)["tab"]
        alle = len(t["fz"]) + len(t["fzMehr"]); check(bool(t["gs"]) and len(t["fz"]) <= 8 and alle >= len(t["fz"]), f"Großeinsatz: {len(t['fz'])} + {len(t['fzMehr'])} Fahrzeuge")
        for was in ("einheiten", "gs"):
            for g in G.values(): T.ansicht(g, was)
            unten("Großeinsatz, " + was, GROSS); rand("Großeinsatz, " + was)
        for g in AV.values(): T.reiter(g, "einst")
        unten("Großeinsatz, Einstellungen", GROSS)
        for (d, f), g in G.items(): g.screenshot(path=f"{S}/b117_{d}_{f}.png")

        # Abruf auf jeder Seite zu sehen, danach der zugeteilte Patient (ohne Patientenblatt) mit Bewusstsein und Atmung
        def abruf(d): d["neu"]["tab"]["gs"].update(abruf=True, schritt=2); d["neu"]["tab"]["st"]["n"] = d["neu"]["st"]["n"] = "3"
        netz["mod"] = abruf
        for was in ("karte", "status"):
            for g in G.values(): T.reiter(g, was)
            ruhe(1500); x = {"/".join(k): g.evaluate("() => [...document.querySelectorAll('.abz, .cas')].filter((x) => x.getBoundingClientRect().height > 10 && /Abruf durch/i.test(x.innerText)).length") for k, g in G.items()}; check(all(x.values()), f"Abruf zu sehen bei {was} ({x})")
        for (d, f), g in G.items(): T.reiter(g, "karte"); g.screenshot(path=f"{S}/b117_abruf_{d}_{f}.png")
        for d, f in (("standard", "quer"), ("avionik", "hoch")):
            g = G[(d, f)]; T.liste(g); g.locator("[data-einsatz]").last.click(); g.wait_for_timeout(400); alt = g.evaluate("() => K.A.sel"); g.click('.abz' if d == "standard" else '#ko [data-sprung="jetzt"]'); g.wait_for_timeout(500)
            if d == "avionik": g.click('#ku [data-sprung="gs"]'); g.wait_for_timeout(400)
            check(bool(alt) and g.locator(".gsweg").is_visible(), f"{d}: aus einem früheren Einsatz zum Abruf")
        def patient(d): abruf(d); d["neu"]["tab"]["gs"].update(abruf=None, schritt=4); d["neu"]["pats"] = [{"s": "ROT", "sf": "#d32f2f", "sc": "#fff", "t": "P-03", "l": "", "v": [{"t": "Bewusstsein: bewusstlos", "c": "w"}, {"t": "Atmung: Schnappatmung", "c": "w"}], "blatt": None}]
        netz["mod"] = patient; ruhe(1800)
        for k, g in G.items(): T.ansicht(g, "patient"); t = g.inner_text("body"); check("bewusstlos" in t and "Schnappatmung" in t, f"Großeinsatz, {k}: zugeteilter Patient mit Bewusstsein und Atmung")
        netz["mod"] = None; ruhe(1200)
        # Alarm klein: verdeckt bei Avionik keine Taste
        def alarm(d): d["neu"]["alarm"] = {"t": "Alarm", "s": "", "ziB": "", "ziT": ""}
        netz["mod"] = alarm; ruhe(1600)
        for g in AV.values():
            g.click('[data-alarm="zu"]'); g.wait_for_timeout(300); o = g.evaluate("() => { const a = document.querySelector('.alk').getBoundingClientRect(); return [...document.querySelectorAll('#ko button')].filter((x) => { const b = x.getBoundingClientRect(); return b.bottom > a.top + 1 && b.top < a.bottom; }).length; }"); check(o == 0, f"Avionik: kleiner Alarm verdeckt keine Taste ({o})")
        netz["mod"] = None; ruhe(1200)

        # 6) LeitWerk beendet: Hinweis, danach von selbst wieder da
        netz["da"] = False; ruhe(6000)
        check(all(g.locator("#weg").is_visible() and "nicht gestartet" in g.inner_text("#weg") for g in G.values()), "ohne LeitWerk: „LeitWerk ist nicht gestartet“")
        g = AV[("avionik", "quer")]; g.click('[data-zustand="was:1"]'); g.wait_for_timeout(300); check("leitwerk.org" in g.inner_text("#weg"), "„Was ist LeitWerk?“ nennt leitwerk.org")
        netz["da"] = True; ruhe(3500); check(all(not x.locator("#weg").is_visible() for x in G.values()), "LeitWerk wieder da: Tablet verbindet sich von selbst"); b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
