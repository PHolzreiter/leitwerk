# Kleine Tablets, Cockpit-Menü, Uhrzeit im MSFS, Hauptmenü hochkant (Paul, 01.01.2027)
#  1) Tablet mit 480 x 720 (EC135 T1 im MSFS) sieht aus wie ein großes: nichts zu blättern, nichts abgeschnitten, Karte folgt der Hand
#  2) Cockpit-Menü: geordnet, einzelne Hubschrauber erst unter „Hubschrauber“, Schalter in der Zeile, Auf- und Zuklappen heil
#  3) Uhrzeit: zweiter Weg über SimConnect nur, wenn die App im Tablet sich nicht meldet, und nie in der Pause
# Aufruf: python3 beta122test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
HIER = os.path.dirname(os.path.abspath(__file__)); WURZEL = os.path.abspath(os.path.join(HIER, "..", "..", "..")); sys.path.insert(0, HIER)
import tablet as T
lies = lambda *w: open(os.path.join(*w), encoding="utf-8").read()
START = re.search(r'^START = r"""(.*?)"""', lies(HIER, "beta117test.py"), re.S | re.M).group(1)
TAURI = re.search(r'^TAURI = r"""(.*?)"""', lies(HIER, "beta119test.py"), re.S | re.M).group(1)
SEITE = lies(WURZEL, "src-tauri", "src", "efb.html"); MON = lies(WURZEL, "src", "ui", "pilot", "monitor", "monitor.js")
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER"); PORT = 9122
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def bild(g, n):
    if BILDER: g.screenshot(path=os.path.join(BILDER, n + ".png"))
WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
# was rechts hinausragt (ohne Karte) und ob geblättert werden muss
LAGE = """() => ({ blatt: !!document.querySelector('.blt'), raus: [...document.querySelectorAll('#app *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !e.closest('.karte'); }).length,
  knapp: [...document.querySelectorAll('#app button')].filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && !e.closest('.fzg')).map((e) => e.innerText.trim()),
  oben: Math.round(document.querySelector('#app').getBoundingClientRect().top), unten: Math.round(innerHeight - document.querySelector('#app').getBoundingClientRect().bottom), schrift: +(parseFloat(getComputedStyle(document.body).fontSize) * document.body.getBoundingClientRect().width / document.body.offsetWidth / innerWidth * 1000).toFixed(1) })"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def spiel(tauri):
            A = b.new_context(viewport={"width": 1500, "height": 950}, user_agent=WIN).new_page(); A.set_default_timeout(9000); A.on("pageerror", lambda e: logs.append(f"SPIEL {e}"))
            A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, einfuehrungFreunde: true, statistikHinweis: true})); localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ tabletApp: true }));")
            A.goto(f"http://localhost:{PORT}/?debug&seed=117"); A.wait_for_timeout(2300)
            if tauri: A.evaluate(TAURI.replace("({ paket: null, mission: null })", "({ paket: C + '/hpg-airbus-h145', mission: 'x' })"), {})
            A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }"); A.evaluate(START); A.evaluate("() => window.__lw.sim.call('start')"); return A
        A = spiel(False)

        # ---------------- 1) Tablet
        def tablet(design, w, h, h145=False):
            g = b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2).new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: logs.append(f"{design} {e}"))
            def route(rq):
                u = rq.request.url
                if "/befehl" in u: A.evaluate("(x) => window.__pilot.handyBefehl(x)", rq.request.post_data); return rq.fulfill(status=200, body="ok")
                if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
                if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=MON)
                if u.endswith("/efb"): return rq.fulfill(status=200, content_type="text/html", body=SEITE)
                if u.endswith("/h145"): return rq.fulfill(status=200, content_type="text/html", body="<body style='margin:0'><iframe src='/efb' style='border:0;width:480px;height:720px'></iframe><script>addEventListener('message', (v) => { if (v.data && v.data.leitwerk === 'stand') v.source.postMessage({ leitwerk: 'missionStand', laeuft: true }, '*'); })</script>")
                rq.fulfill(status=404, body="")
            g.route("**/*", route); T.aussehen(g, design); g.goto("http://geraet.test/efb"); g.wait_for_selector('[data-tab="einst"]'); return g
        klein = {d: tablet(d, 480, 720) for d in ("standard", "avionik")}; gross = {d: tablet(d, 700, 1050) for d in ("standard", "avionik")}
        def seite(was, f):
            for d, g in klein.items():
                f(g); f(gross[d]); g.wait_for_timeout(700); l = g.evaluate(LAGE); k = gross[d].evaluate(LAGE); bild(g, f"klein-{d}-{was}")
                check(not l["blatt"] and not l["raus"] and not l["knapp"], f"{d}, {was}: nichts zu blättern, nichts abgeschnitten ({l['blatt']}, {l['raus']}, {l['knapp']})")
                check(l["oben"] == 46 and l["unten"] == 62 and abs(l["schrift"] - k["schrift"]) < 0.2, f"{d}, {was}: Schrift im Verhältnis wie am großen Tablet ({l['schrift']} und {k['schrift']}), Leisten frei")
        seite("status", lambda g: T.reiter(g, "status")); seite("einstellungen", lambda g: T.reiter(g, "einst"))
        A.evaluate("async () => { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); }"); A.wait_for_timeout(6500)
        for d, g in klein.items():
            r = g.evaluate("() => { const r = document.querySelector('#alarm .al').getBoundingClientRect(); return r.top >= 46 && r.bottom <= innerHeight - 62 && r.right <= innerWidth; }"); check(r, f"{d}: Alarm ganz im Bild"); bild(g, f"klein-{d}-alarm")
        # verkleinerter Alarm: gleich weit unter der Leiste wie am großen Tablet
        for d, g in klein.items():
            y = lambda q: q.evaluate("() => { const e = document.createElement('div'); e.className = 'alk'; document.body.appendChild(e); const t = e.offsetTop - document.querySelector('#app').offsetTop; e.remove(); return t; }")
            a, c = y(g), y(gross[d]); check(abs(a - c) <= 1, f"{d}: kleiner Alarm-Balken an derselben Stelle ({a} und {c})")
        klein["standard"].locator("#alarm .stk").first.click(); A.wait_for_timeout(2500)
        check(A.evaluate("() => window.__lw.sim.state.fahrzeuge[window.__heli].status") == "alarmiert", "Tasten treffen auch verkleinert (Quittieren)")
        seite("einsatz", lambda g: T.ansicht(g, "einsatz"))
        for d, g in klein.items(): check(g.locator(".fzg .fzi").count() >= 1 and g.evaluate("() => { const f = document.querySelector('.fzg .fzi').getBoundingClientRect(), k = document.querySelector('.fzk').getBoundingClientRect(); return f.height > 10 && f.bottom <= k.bottom + 1; }"), f"{d}: „Mit dir im Einsatz“ zeigt die Fahrzeuge")
        g = klein["standard"]; T.reiter(g, "karte"); v = g.evaluate("() => { const k = K.karten.a, r = k.el.getBoundingClientRect(); window.__p = k.px(k.lat, k.lon); return [r.left + r.width / 2, r.top + r.height / 2]; }")
        g.mouse.move(*v); g.mouse.down(); g.mouse.move(v[0] + 60, v[1] + 40, steps=4); g.mouse.up()
        z = g.evaluate("() => { const k = K.karten.a, q = k.px(k.lat, k.lon), m = document.body.getBoundingClientRect().width / document.body.offsetWidth; return [(window.__p.x - q.x) * m, (window.__p.y - q.y) * m]; }")
        check(abs(z[0] - 60) < 3 and abs(z[1] - 40) < 3, f"Karte bleibt unter dem Finger ({[round(x) for x in z]})")
        g.set_viewport_size({"width": 1024, "height": 700}); g.wait_for_timeout(600); check(g.evaluate("() => !document.body.style.transform && !document.getElementById('leisten').textContent"), "großes Tablet: nichts wird verkleinert")
        g.goto("http://geraet.test/h145"); g.wait_for_timeout(1500); check(g.frames[1].evaluate("() => !document.body.style.transform && !document.getElementById('leisten').textContent && document.querySelectorAll('[data-tab]').length > 2"), "H145-Tablet: bleibt, wie es war")
        for g in [*klein.values(), *gross.values()]: g.context.close()

        # ---------------- 2) Cockpit-Menü (Programm-Befehle nachgestellt)
        A.context.close(); A = spiel(True)
        st = lambda n: A.evaluate(f"() => {{ const q = [...document.querySelectorAll('.pv-ckr')].find((x) => x.querySelector('.pv-ck span').textContent === '{n}'); return q ? q.querySelector('em').textContent : null; }}")
        zeile = lambda n: A.locator(f".pv-ckr:has(.pv-ck > span:text-is('{n}'))")
        A.evaluate("() => window.__lw.einrichtungAuto()"); A.wait_for_timeout(1500); A.click(".pv-ckn"); A.wait_for_timeout(1100); bild(A, "cockpit-ohne-sim")
        namen = A.locator(".pv-ck > span").all_inner_texts(); t = A.locator(".pv-pop").inner_text()
        check("Hubschrauber" in namen and "H145" not in t, f"Liste ohne einzelne Hubschrauber ({namen})")
        check("Einrichtung" not in namen, "nichts offen: keine Zeile „Einrichtung“"); check(A.locator(".pv-cd").count() == 1 and "verbinden" in A.locator(".pv-cd").inner_text().lower(), "ohne Simulator ist die erste Zeile offen")
        def heil(wo): check(A.evaluate("() => { const p = document.querySelector('.pv-pop').getBoundingClientRect(), a = document.querySelector('.pv-anker.reiter').getBoundingClientRect(); return p.width === 420 && Math.abs(p.top - a.bottom) < 3 && Math.abs(p.right - a.right) < 1 && p.bottom <= innerHeight && document.querySelector('.pv-pop').scrollWidth <= document.querySelector('.pv-pop').clientWidth; }"), f"Schublade sitzt am Knopf, nichts ragt hinaus: {wo}")
        heil("offen"); A.click(".pv-ck:has-text('Hubschrauber')"); A.wait_for_timeout(400); t = A.locator(".pv-cd").inner_text(); bild(A, "cockpit-hubschrauber")
        check("H145: Tablet" in t and "H145: Funkgerät" in t and A.locator(".pv-cd").count() == 1, "aufgeklappt: die einzelnen Geräte, nur eine Zeile offen"); heil("Hubschrauber aufgeklappt")
        A.click(".pv-ck:has-text('Hubschrauber')"); A.wait_for_timeout(300); check(A.locator(".pv-cd").count() == 0, "noch einmal: zugeklappt")

        # mit Simulator: Uhrzeit, Schalter
        HOER = "() => { clearInterval(window.__takt); window.__takt = setInterval(() => { const s = window.__lw.sim, z = (s.state.zeit / 1000 + (window.__ab || 0)) % 86400; window.__sende('msfs-zeit', { zulu: z, tag: 1, jahr: new Date(s.state.zeit).getUTCFullYear(), abs: 0 }); window.__sende('msfs-daten', { lat: 48.44, lon: 15.63, hoehe: 1020, agl: 0, kurs: 271, kts: 0, am_boden: true, motor: false }); }, 500); }"
        A.evaluate("() => window.__sende('msfs-status', { zustand: 'verbunden', text: 'Mit dem Flugsimulator verbunden', dll: null, weg: 'direkt' })"); A.evaluate(HOER); A.wait_for_timeout(2500)
        gesetzt = lambda: A.evaluate("() => window.__fake.ruf.filter((x) => x[0] === 'msfs_zeit_setzen').length")
        check(str(st("Uhrzeit")).startswith("stimmt"), f"Uhrzeit: „{st('Uhrzeit')}“"); check(gesetzt() == 0, "stimmt sie, wird nichts gestellt")
        check(all(st(n) is not None for n in ("MSFS", "Wetter", "Einsatzfahrzeuge im MSFS", "Navi GTN750", "Handy")), f"alle Zeilen da ({A.locator('.pv-ck > span').all_inner_texts()})"); bild(A, "cockpit-msfs"); heil("mit MSFS")
        A.evaluate("() => { window.__lw.sim.state.laeuft = false; window.__ab = 7200; }"); A.wait_for_timeout(2500); n0 = gesetzt(); check(n0 == 0, "Pause: nichts wird zurückgestellt"); check(A.evaluate("() => getComputedStyle(document.querySelector('.pv-cks.an')).backgroundColor") not in ("rgba(0, 0, 0, 0)", "transparent"), "Schalter hat eine Fläche")
        A.evaluate("() => { window.__lw.sim.state.laeuft = true; }"); A.wait_for_timeout(2500); check(gesetzt() == 1 and st("Uhrzeit") == "weicht ab", f"ohne App im Tablet stellt LeitWerk selbst ({gesetzt()}, {st('Uhrzeit')})")
        A.click(".pv-ck:has-text('Uhrzeit')"); A.wait_for_timeout(300); check(re.search(r"MSFS: \d\d:\d\d Uhr\. Spiel: \d\d:\d\d Uhr", A.locator(".pv-cd").inner_text()), "beide Uhrzeiten stehen da"); bild(A, "cockpit-uhrzeit")
        s = zeile("Uhrzeit").locator("[role=switch]"); check(s.get_attribute("aria-checked") == "true", "Schalter an"); s.click(); A.wait_for_timeout(500)
        check(s.get_attribute("aria-checked") == "false" and st("Uhrzeit") == "stellst du selbst" and A.locator(".pv-cd").count() == 1, "Schalter aus: klappt nichts auf oder zu"); s.click(); A.wait_for_timeout(400)
        for n in ("Einsatzfahrzeuge im MSFS", "Navi GTN750"):
            s = zeile(n).locator("[role=switch]"); vor = s.get_attribute("aria-checked"); s.click(); A.wait_for_timeout(500); nach = s.get_attribute("aria-checked"); s.click(); A.wait_for_timeout(400); check(vor != nach and s.get_attribute("aria-checked") == vor, f"{n}: Schalter geht")
        A.evaluate("() => { window.__ab = 0; }"); A.click(".pv-ckn"); A.wait_for_timeout(1000); check(A.locator(".pv-pop").count() == 0 and A.locator(".pv-anker.reiter").count() == 0, "Menü schließt wieder ganz")

        # hell und schmal
        A.set_viewport_size({"width": 1080, "height": 900}); A.wait_for_timeout(500); A.click(".pv-ckn"); A.wait_for_timeout(1100); heil("schmales Fenster"); bild(A, "cockpit-schmal"); A.click(".pv-ckn"); A.wait_for_timeout(900)

        # ---------------- 3) Hauptmenü auf hochkant gestelltem Bildschirm
        H = b.new_context(viewport={"width": 1080, "height": 960}).new_page(); H.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true}))")
        H.goto(f"http://localhost:{PORT}/?debug&seed=3"); H.wait_for_timeout(2300); H.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); h.zeigen(undefined, { splash: false }); }"); H.wait_for_timeout(1800)
        for w in (960, 1080, 1200, 1281, 1500, 1920):
            H.set_viewport_size({"width": w, "height": 960}); H.wait_for_timeout(500)
            x = H.evaluate("() => { const r = [...document.querySelectorAll('.hm-wurzel footer .l-newsbtn, .hm-wurzel .l-fver > span')].map((e) => e.getBoundingClientRect()).filter((q) => q.width > 0).sort((a, b) => a.left - b.left); let u = 0; for (let i = 1; i < r.length; i++) u = Math.max(u, r[i - 1].right - r[i].left); return [r.length, Math.round(u), Math.round(r[r.length - 1].right - innerWidth), !!document.querySelector('.hm-wurzel .l-fver') && getComputedStyle(document.querySelector('.hm-wurzel .l-fver')).display]; }")
            check(x[1] <= 2 and x[2] <= 0, f"Fußzeile bei {w}: nichts liegt übereinander ({x})")
            if w == 1080: bild(H, "menue-1080")
        check(not logs, f"keine Seitenfehler ({logs[:3]})")
finally:
    srv.terminate()
print("FERTIG FEHLER:", fails)
