# 1.0.5-beta (Paul 29.12.2026): Rückmeldungen aus dem Ausprobieren
# 1) RTW bleibt bei „Kein Transport“, bis der Spieler-NAH frei meldet – gleicher Endegrund; Umentscheiden geht   2) EKG: Auflösung auf Knopfdruck
# 3) Zoom-Leiste neben den Fensterknöpfen (Mac/Windows)   4) Verlauf neben der Abfrage   5) Handy: Monitor aufklappbar   6) Hinweis zur Medizin
# Aufruf: python3 beta92test.py <arbeitsordner> <web-build>
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
import tablet as T
S = sys.argv[1]; DIST = sys.argv[2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
lies = lambda *p: open(os.path.join(REPO, *p), encoding="utf-8").read()
MON = lies("src", "ui", "pilot", "monitor", "monitor.js")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8992", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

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
EINSATZ = f"async () => {{ try {{ await {SIM}.call('pilotTestEinsatz', window.__heli, 'normal'); await {SIM}.call('pilotStatus', window.__heli, 'alarmiert'); return 'ok'; }} catch (e) {{ return 'X ' + e.message; }} }}"
AMORT = f"async () => {{ const s = {SIM}; await s.call('pilotStatus', window.__heli, 'zumBO'); const f = s.state.fahrzeuge[window.__heli]; const e = s.einsatz(f.einsatzId); f.lat = e.adresse.lat; f.lon = e.adresse.lon; await s.call('pilotStatus', window.__heli, 'amBO'); }}"


STAND = """() => { const s = window.__lw.sim, h = s.state.fahrzeuge[window.__heli], e = window.__e = s.einsatz(h.einsatzId) || window.__e;
  return { fz: e.fahrzeuge.filter((x) => x !== h.id).map((x) => { const f = s.state.fahrzeuge[x]; return { typ: f.kategorie, mit: f.einsatzId === e.id, phase: f.phase, g: (e.endegrund || {})[x] || null }; }), ich: (e.endegrund || {})[h.id] || null, zu: e.zustand }; }"""
PLANE = "async (p) => { try { return await window.__lw.sim.call('pilotPlan', window.__heli, p); } catch (e) { return 'X ' + e.message; } }"
STATUS = "async (k) => { try { return await window.__lw.sim.call('pilotStatus', window.__heli, k); } catch (e) { return 'X ' + e.message; } }"
# Spielzeit weiter (wie beta66test.py)
SCHRITT = r"""async (n) => { const s = window.__lw.sim;
  for (let i = 0; i < n; i++) { s.state.zeit += 15000; const t = s.state.zeit;
    for (const fz of Object.values(s.state.fahrzeuge)) s.updateVehicle(fz, t);
    s.partnerTick(t); s.khTick(t); s.checkKhAnfragen(t); s.lageTick(t);
    await new Promise((r) => setTimeout(r, 4));
    for (let k = 0; k < 300 && s.routingBusy.size; k++) await new Promise((r) => setTimeout(r, 10)); } }"""
MIT = "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__texte = []; CanvasRenderingContext2D.prototype.fillText = function (t) { window.__texte.push(String(t)); return f.apply(this, arguments); }; })()"
HINW = "medizinisch ungenau"

def geraet(b, A, datei, url, w, h):
    ctx = b.new_context(viewport={"width": w, "height": h}); g = ctx.new_page(); g.add_init_script(MIT); g.set_default_timeout(8000)
    g.on("pageerror", lambda e: logs.append(f"{datei} PAGEERROR {e}")); html = lies("src-tauri", "src", datei)
    def route(rq):
        u = rq.request.url
        if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=MON)
        if "/ekg" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => window.__pilot.ekg() || {}")))
        if "mapsneu" in u or "/schrift/" in u or "/ton/" in u: return rq.fulfill(status=404, body="")
        if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
        if "/befehl" in u: A.evaluate("(b) => window.__pilot.handyBefehl(b)", rq.request.post_data); return rq.fulfill(status=200, body="ok")
        return rq.fulfill(status=200, content_type="text/html", body=html)
    g.route("**/*", route); g.goto(url); g.wait_for_timeout(3000)
    return ctx, g

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1700, "height": 1000}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}")); A.add_init_script(MIT)
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:8992/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        print("    Heli", A.evaluate(START), A.evaluate(EINSATZ)); A.wait_for_timeout(1500); A.evaluate(AMORT); A.wait_for_timeout(3000)

        # 4) und 6) Verlauf neben der Abfrage, Hinweis
        lage = """() => { const r = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return [x.left, x.top, x.right, x.bottom].map(Math.round); };
          const i = document.querySelector('.pvn-verk .pv-ki'); return { abf: r('.pvn-abfk2'), ver: r('.pvn-verk'), zeit: r('.pvn-zeitk'), rollt: getComputedStyle(i).overflowY, innen: r('.pvn-verk .pv-ki'), quer: document.querySelector('.pvn-mitte').scrollWidth - document.querySelector('.pvn-mitte').clientWidth }; }"""
        for w in (1700, 1300, 1000):
            A.set_viewport_size({"width": w, "height": 1000}); A.wait_for_timeout(500); l = A.evaluate(lage)
            neben = l["ver"][0] >= l["abf"][2] and abs(l["ver"][1] - l["abf"][1]) < 2 and abs(l["ver"][3] - l["abf"][3]) < 2 and l["rollt"] == "auto"
            unter = l["ver"][1] >= l["abf"][3] and l["ver"][3] - l["ver"][1] > 60
            check((neben or unter) and (neben or w < 1700) and l["zeit"][1] >= l["ver"][3] and l["innen"][3] <= l["ver"][3] + 1 and l["quer"] <= 0, f"PC {w}: Verlauf {'neben' if neben else 'unter'} der Abfrage, Zeiten darunter ({l})")
        A.set_viewport_size({"width": 1700, "height": 1000}); A.wait_for_timeout(400)
        A.evaluate("() => document.querySelector('.pvn-abfk2').scrollIntoView({ block: 'center' })"); A.wait_for_timeout(300); A.screenshot(path=f"{S}/b92_verlauf.png")
        check(HINW in A.inner_text(".pvb-hinw"), "PC: Hinweis zur Medizin unter dem Patientenblatt")

        # 2) und 3) Auflösung und Fensterknöpfe
        A.evaluate("() => window.__lw.setzePers({ buchenSelbst: true })"); A.wait_for_timeout(1200)
        def aufloesung(s, wo, bild):
            s.evaluate("() => { window.__texte = []; }"); s.click('[data-lwt="ekg"]'); s.wait_for_selector(".lwm-weg", timeout=20000); s.wait_for_timeout(300)
            t = s.evaluate("() => window.__texte.join(' | ')"); zu = "Systemauswertung" not in t and s.locator(".lwm-fu button").is_visible()
            s.click(".lwm-fu button"); s.wait_for_timeout(200); t = s.evaluate("() => window.__texte.join(' | ')")
            check(zu and "Systemauswertung" in t and "Unbestätigter Befund" in t and s.locator(".lwm-fu").count() == 0, f"{wo}: Auswertung erst nach „Auflösung anzeigen“")
            s.screenshot(path=f"{S}/b92_ekg_{bild}.png")
        aufloesung(A, "PC", "pc")
        kante = "(k) => { const h = document.documentElement; h.classList.remove('tl-mac', 'tl-win', 'tl-voll'); k.forEach((x) => h.classList.add(x)); const b = [...document.querySelectorAll('.lwm-wz button')]; return [Math.round(b[0].getBoundingClientRect().left), Math.round(innerWidth - b[b.length - 1].getBoundingClientRect().right)]; }"
        k = {n: A.evaluate(kante, c) for n, c in (("mac", ["tl-mac"]), ("voll", ["tl-mac", "tl-voll"]), ("win", ["tl-win"]), ("ohne", []))}
        check(k["mac"][0] >= 85 and k["voll"][0] == 0 and k["win"][1] >= 138 and k["ohne"] == [0, 0], f"Zoom-Leiste lässt Platz für die Fensterknöpfe ({k})")
        A.keyboard.press("Escape"); A.wait_for_timeout(300)
        A.evaluate("() => { window.__texte = []; }"); A.click('[data-lwt="ekg"]'); A.wait_for_selector(".lwm-weg", timeout=20000)
        check("Systemauswertung" not in A.evaluate("() => window.__texte.join(' | ')") and A.locator(".lwm-fu button").is_visible(), "nächster Ausdruck: Auswertung wieder verdeckt"); A.keyboard.press("Escape")

        # 5) Handy und Tablet
        ctx, g = geraet(b, A, "handy.html", "http://geraet.test/?t=x", 390, 844)
        check(g.locator("#mon-auf").inner_text().startswith("Monitor") and g.locator(".lwm").count() == 0, "Handy: Monitor zuerst zugeklappt"); g.screenshot(path=f"{S}/b92_handy_zu.png")
        g.click("#mon-auf"); g.wait_for_timeout(1500); check(g.locator(".lwm").is_visible(), "Handy: Antippen klappt den Monitor auf")
        g.click('#tabs [data-tab="status"]'); g.wait_for_timeout(400); g.click('#tabs [data-tab="einsaetze"]'); g.wait_for_timeout(800)
        check(g.locator(".lwm").is_visible(), "Handy: bleibt für diesen Patienten offen"); aufloesung(g, "Handy", "handy"); g.click(".lwm-wz .zu"); g.wait_for_timeout(200)
        g.screenshot(path=f"{S}/b92_handy_auf.png"); check(HINW in g.inner_text(".bl-hinw"), "Handy: Hinweis zur Medizin")
        g.click("#mon-auf"); g.wait_for_timeout(400); check(g.locator(".lwm").count() == 0, "Handy: wieder zugeklappt"); ctx.close()
        ctx, g = geraet(b, A, "efb.html", "http://geraet.test/efb", 1024, 700)
        T.ansicht(g, "patient"); check(HINW in g.inner_text(".bl-hinw"), "Tablet: Hinweis zur Medizin"); T.ansicht(g, "monitor"); g.wait_for_timeout(1500); check(g.locator(".lwm").count() == 1, "Tablet: Monitor als eigener Reiter"); aufloesung(g, "Tablet", "efb"); ctx.close()

        # 1) RTW und „Kein Transport“
        a = A.evaluate(STAND); print("    ", a)
        check(len(a["fz"]) > 0 and all(x["mit"] for x in a["fz"]), "Einsatz mit RTW")
        A.evaluate(PLANE, {"art": "kein", "grund": "tot"}); a = A.evaluate(STAND)
        check(all(x["mit"] and x["g"] is None for x in a["fz"]) and a["ich"] == "verstorben", f"NACA 7: RTW auf der Anfahrt wird nicht storniert ({a})")
        for _ in range(12):
            if all(x["phase"] == "vorOrt" for x in A.evaluate(STAND)["fz"]): break
            A.evaluate(SCHRITT, 20)
        A.evaluate(SCHRITT, 180)
        a = A.evaluate(STAND)
        check(all(x["mit"] and x["phase"] == "vorOrt" for x in a["fz"]), f"RTW kommt an und wartet auch nach 45 Minuten auf den Piloten ({a})")
        A.evaluate(PLANE, {"art": "uebergabe", "naMit": False}); a = A.evaluate(STAND)
        check(a["ich"] is None and all(x["mit"] for x in a["fz"]), "doch Übergabe: Endegrund weg, RTW ist noch da")
        A.evaluate(PLANE, {"art": "kein", "grund": "revers"}); A.evaluate(STATUS, "freiFunk"); a = A.evaluate(STAND)
        check(all(not x["mit"] and x["g"] == "revers" for x in a["fz"]) and a["ich"] == "revers" and a["zu"] == "abgeschlossen", f"Pilot frei: RTW mit ihm frei, gleicher Endegrund ({a})")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
