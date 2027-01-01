# 1.0.5-beta (Paul 28.12.2026): Pilotenansicht am Handy und „Zielort buchen“ als Pop-up.
# 1) PC: Pop-up über der Mitte (Karte frei), Seite dahinter bleibt stehen, Rahmen bleibt beim Weiterklicken, Esc / daneben / ✕ bucht nichts
# 2) Handy: Status ohne Scrollen in allen Größen, keine Sprechtaste, Monitor ohne fremde Regeln   3) Handy und Tablet: Pop-up
# Aufruf: python3 beta91test.py <arbeitsordner> <web-build>
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
import tablet as T
S = sys.argv[1]; DIST = sys.argv[2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
lies = lambda *p: open(os.path.join(REPO, *p), encoding="utf-8").read()
MON = lies("src", "ui", "pilot", "monitor", "monitor.js")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8991", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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

PLAN = "() => window.__pilot.daten().planT || ''"
# Rahmen merken: dasselbe Element und dieselbe Lage nach jedem Schritt = nichts lädt neu, nichts springt
RAHMEN = "([r, i]) => { const e = document.querySelector(r), b = e.getBoundingClientRect(); if (!e.__m) e.__m = Math.random(); return [e.__m, Math.round(b.top), Math.round(b.height), Math.round(document.querySelector(i).scrollTop)].join('|'); }"

def geraet(b, A, datei, url, w, h):
    ctx = b.new_context(viewport={"width": w, "height": h}); g = ctx.new_page(); g.set_default_timeout(8000)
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
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1700, "height": 1000}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:8991/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        print("    Heli", A.evaluate(START), A.evaluate(EINSATZ)); A.wait_for_timeout(1500); A.evaluate(AMORT); A.wait_for_timeout(3000)

        # 1) PC
        offen = lambda: A.locator(".pvn-buchen").count()
        A.evaluate("() => { document.querySelector('.pvn-mitte').scrollTop = 420; }"); A.wait_for_timeout(200)
        A.evaluate("() => document.querySelector('.pvn-buchk').click()"); A.wait_for_timeout(500)
        hinten = A.evaluate("() => document.querySelector('.pvn-mitte').scrollTop")
        lage = A.evaluate("() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); return [r('.pvn-bgrund').left, r('.pvn-mitte').left, r('.pvn-bgrund').right, r('.pv-rechts').left]; }")
        check(offen() == 1 and hinten > 300, f"PC: Pop-up offen, der Einsatz dahinter bleibt stehen ({hinten})")
        check(abs(lage[0] - lage[1]) < 2 and lage[2] <= lage[3] + 1, f"PC: Pop-up nur über der Mitte, Karte frei ({[round(x) for x in lage]})")
        A.click(".pvb-selbst"); A.wait_for_timeout(300); R = [".pvn-buchen", ".pvn-mitte"]
        m = [A.evaluate(RAHMEN, R)]
        A.click(".pvn-o >> nth=0"); A.wait_for_timeout(300); m.append(A.evaluate(RAHMEN, R))
        A.click(".pvn-o >> nth=2"); A.wait_for_timeout(300); m.append(A.evaluate(RAHMEN, R))
        A.fill(".pvn-such input", "atem"); A.wait_for_timeout(500); A.click(".pvn-dd button >> nth=0"); A.wait_for_timeout(300); m.append(A.evaluate(RAHMEN, R))
        A.click(".pvn-o >> nth=0"); A.wait_for_timeout(600); m.append(A.evaluate(RAHMEN, R))
        check(len(set(m)) == 1, f"PC: 5 Schritte, Rahmen und Seite dahinter unverändert ({set(m)})")
        A.keyboard.press("Escape"); A.wait_for_timeout(500)
        check(offen() == 0 and A.locator(".smw-wurzel.auf").count() == 0 and A.evaluate(PLAN) == "", "PC: Esc schließt nur das Pop-up, nichts gebucht")
        A.evaluate("() => document.querySelector('.pvn-buchk').click()"); A.wait_for_timeout(400); A.mouse.click(lage[0] + 5, 600); A.wait_for_timeout(500)
        check(offen() == 0 and A.evaluate(PLAN) == "", "PC: Klick daneben schließt")
        A.evaluate("() => document.querySelector('.pvn-buchk').click()"); A.wait_for_timeout(400)
        for x in ("hell", "dunkel"):
            A.evaluate("(t) => window.__lw.setzePers({ thema: t })", x); A.wait_for_timeout(700); A.screenshot(path=f"{S}/b91_pc_{x}.png")
        A.evaluate("() => window.__lw.setzePers({ thema: 'hell' })"); A.click(".pvn-bzu"); A.wait_for_timeout(500)
        check(offen() == 0, "PC: ✕ schließt")

        # 2) Handy: Status in allen Größen
        for w, h in [(390, 844), (390, 664), (375, 553), (360, 640), (320, 568), (430, 932), (844, 390)]:
            ctx, g = geraet(b, A, "handy.html", "http://geraet.test/?t=x", w, h)
            if (w, h) == (390, 844):
                g.click("#mon-auf"); g.wait_for_timeout(1500)
                f = g.evaluate("""() => { const r = (s) => document.querySelector(s).getBoundingClientRect(), hf = document.querySelector('[data-lwf=hf]'), c = getComputedStyle(hf), k = getComputedStyle(document.querySelector('[data-lwf=rr] .lwm-w'));
                  return { grund: c.backgroundColor, rr: k.backgroundColor, breit: Math.abs(r('[data-lwf=hf]').width - r('.lwm-re').width), hoch: Math.abs(r('.lwm-re').height - r('.lwm-cv').height) }; }""")
                check(f["grund"] == f["rr"] == "rgba(0, 0, 0, 0)" and f["breit"] < 1 and f["hoch"] < 1.5, f"Handy: Monitor ohne fremde Regeln, Werte und Kurven gleich hoch ({f})")
            g.click('#tabs [data-tab="status"]'); g.wait_for_timeout(500); g.click('[data-st="4"]'); g.wait_for_timeout(200)
            z = g.evaluate("""() => { const i = document.getElementById('inhalt'), u = i.getBoundingClientRect(), sicht = [...document.querySelectorAll('.taste, #st-senden, .lcd')].every((e) => { const r = e.getBoundingClientRect(); return r.top >= u.top - 1 && r.bottom <= u.bottom + 1 && r.right <= innerWidth && r.height > 30; });
              const t = document.querySelector('.taste').getBoundingClientRect(); return { rest: i.scrollHeight - i.clientHeight, sicht, taste: Math.round(t.height) }; }""")
            check(z["rest"] <= 0 and z["sicht"] and g.locator("#ptt").count() == 0, f"Handy {w}×{h}: Status komplett sichtbar, ohne Scrollen ({z})")
            ctx.close()

        # 3) Pop-up am Handy und im Tablet
        for name, datei, url, gr, auf, kasten, innen, zu, seite, buch in [
            ("Handy", "handy.html", "http://geraet.test/?t=x", (390, 664), "#buchen-auf", ".bp", "#bp-inhalt", "#bp-zu", "#inhalt", "#v-buchen")]:
            ctx, g = geraet(b, A, datei, url, *gr); vor = A.evaluate(PLAN)
            g.evaluate("([s, a]) => { document.querySelector(a).scrollIntoView({ block: 'center' }); }", [seite, auf]); g.wait_for_timeout(1500)
            y0 = g.evaluate("(s) => document.querySelector(s).scrollTop", seite)
            g.click(auf); g.wait_for_timeout(900); g.click("#vSelbst"); g.wait_for_timeout(800); R = [kasten, seite]
            m = [g.evaluate(RAHMEN, R)]
            g.click("[data-seite] >> nth=0"); g.wait_for_timeout(500); m.append(g.evaluate(RAHMEN, R))
            g.click("[data-alter] >> nth=2"); g.wait_for_timeout(500); m.append(g.evaluate(RAHMEN, R))
            g.fill(".feld", "brust"); g.wait_for_timeout(1500); g.click("[data-sym] >> nth=0"); g.wait_for_timeout(900); m.append(g.evaluate(RAHMEN, R))
            g.click("[data-dring] >> nth=0"); g.wait_for_timeout(900); m.append(g.evaluate(RAHMEN, R))
            check(len(set(m)) == 1 and y0 > 50 and m[0].endswith(f"|{round(y0)}"), f"{name}: 5 Schritte, Rahmen und Seite dahinter unverändert ({y0}, {set(m)})")
            g.click("#manuell"); g.wait_for_timeout(900)
            g.evaluate("(s) => { document.querySelector(s).scrollTop = 300; }", innen); y1 = g.evaluate("(s) => document.querySelector(s).scrollTop", innen)
            i = g.evaluate("(s) => { const u = document.querySelector(s).getBoundingClientRect(); return [...document.querySelectorAll('[data-kh]')].findIndex((e) => e.getBoundingClientRect().top > u.top + 60); }", innen)
            g.locator("[data-kh]").nth(i).click(); g.wait_for_timeout(1300)
            check(y1 > 100 and abs(g.evaluate("(s) => document.querySelector(s).scrollTop", innen) - y1) < 1, f"{name}: Krankenhaus in der Liste antippen springt nicht nach oben ({y1})")
            g.click(zu); g.wait_for_timeout(600)
            check(not g.locator(kasten).is_visible() and A.evaluate(PLAN) == vor and abs(g.evaluate("(s) => document.querySelector(s).scrollTop", seite) - y0) < 2, f"{name}: Schließen bucht nichts, der Einsatz steht noch an derselben Stelle")
            g.click(auf); g.wait_for_timeout(900)
            check(g.locator("#vSelbst").count() == 1, f"{name}: neu geöffnet beginnt es wieder mit dem Vorschlag")
            g.click("#manuell"); g.wait_for_timeout(900); g.locator("[data-kh]").nth(3).click(); g.wait_for_timeout(200); g.click(buch); g.wait_for_timeout(1500)
            check(A.evaluate(PLAN) != vor and not g.locator(kasten).is_visible(), f"{name}: gebucht, Pop-up verschwindet ({A.evaluate(PLAN)[:60]})")
            g.screenshot(path=f"{S}/b91_{name}.png"); ctx.close()
        # Tablet: Fenster bleibt über alle Schritte gleich groß, geblättert statt gescrollt
        ctx, g = geraet(b, A, "efb.html", "http://geraet.test/efb", 1024, 700); vor = A.evaluate(PLAN)
        r = lambda: g.evaluate("() => { const x = document.querySelector('.bu').getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map(Math.round).join(); }")
        T.buchen(g); m = [r()]; g.click('[data-b="selbst|"]'); g.wait_for_timeout(900); m.append(r())
        for art, nr in (("seite", 0), ("alter", 2)): T.schritt(g, art, nr); m.append(r())
        g.fill(".feld", "brust"); g.wait_for_timeout(1500); T.schritt(g, "sym"); m.append(r()); T.schritt(g, "dring"); m.append(r())
        check(len(set(m)) == 1, f"Tablet: alle Schritte im gleich großen Fenster ({set(m)})")
        T.schritt(g, "alle"); g.locator('#blt [data-blatt$=":1"]').click(); g.wait_for_timeout(500); y1 = g.evaluate("() => document.querySelector('.bi').scrollTop")
        i = g.evaluate("() => { const u = document.querySelector('.bi').getBoundingClientRect(); return [...document.querySelectorAll('[data-b^=\"kh|\"]')].findIndex((e) => e.getBoundingClientRect().top > u.top + 60); }")
        T.schritt(g, "kh", i); y2 = g.evaluate("() => document.querySelector('.bi').scrollTop"); check(y1 > 100 and abs(y2 - y1) < 2, f"Tablet: Krankenhaus auf Seite 2 antippen springt nicht nach oben ({y1}, {y2})")
        g.click('[data-b="zu|"]'); g.wait_for_timeout(600); check(not g.locator(".bu").count() and A.evaluate(PLAN) == vor, "Tablet: Schließen bucht nichts")
        T.buchen(g); check(g.locator('[data-b="selbst|"]').count() == 1, "Tablet: neu geöffnet beginnt es wieder mit dem Vorschlag")
        T.schritt(g, "alle"); T.schritt(g, "kh", 6); T.schritt(g, "fix"); g.wait_for_timeout(600); check(A.evaluate(PLAN) != vor and not g.locator(".bu").count(), f"Tablet: gebucht, Fenster verschwindet ({A.evaluate(PLAN)[:60]})"); ctx.close()
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
