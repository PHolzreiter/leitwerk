# „Mein Konto“ als Schaukasten: blättern, Strahl, Einstellungen, Fenstergrößen (Paul 30.12.2026)
# Die Schnittstelle von leitwerk.org ist nachgestellt.
# Aufruf: python3 beta97test.py <arbeitsordner> <web-build>
import datetime, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 9006
import os, time as _zeit; os.environ["TZ"] = "UTC"; _zeit.tzset()   # das Konto zählt die Tage nach UTC, sonst scheitert der Test zwischen 0 und 2 Uhr
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []; rufe = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
SPALTEN = ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")
profil = {"bild": None, "seit": tag(100), "rolle": None, "zeigen": True, "nummern": [], "werte": {x: 0 for x in SPALTEN}}; netz = {"da": True}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if "/tickets/api/" not in r.url: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    rufe.append((was, json.loads(r.post_data) if r.post_data else None))
    if not netz["da"]: return rq.abort()
    aus = {"konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "spielwerte": {"tage": 1}, "meine": {"tickets": []}, "zeigen": {"ok": True}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, "profil": profil}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
INIT = f"""window.__kontoTest = true; if (!localStorage.getItem('b97')) {{ localStorage.setItem('b97', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true }})); localStorage.setItem('leitwerk.konto.v1', {json.dumps(json.dumps(KONTO))}); }}"""
PASST = """() => { const r = (e) => e.getBoundingClientRect(), s = document.querySelector('.ska'), aus = [];
  for (const e of s.querySelectorAll('.ska-schau :is(h2,p,b,small,.dg-karte), .ska > header *')) { const k = r(e); if (k.left < -1 || k.right > innerWidth + 1) aus.push(e.className + e.textContent.slice(0, 20)); }
  const k = r(s), z = document.querySelector('.ska-schau'); if (k.width !== innerWidth || k.height !== innerHeight || r(document.querySelector('.ska-reihe')).bottom > innerHeight + 1 || z.scrollWidth > z.clientWidth + 1) aus.push('Rahmen'); return aus; }"""
GEWAEHLT = "() => document.querySelector('.ska-reihe [aria-pressed=true]').dataset.stueck"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); ctx = b.new_context(viewport={"width": 1500, "height": 950}, reduced_motion="no-preference")
        ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", lambda r: r.abort()); ctx.add_init_script(INIT)
        A = ctx.new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(str(e))); A.goto(f"http://localhost:{WEB}/?debug&seed=97"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        AB = "() => window.__lw.konto.abgleichen()"; AUF = "() => window.__lw.konto.dialog()"; bild = lambda n: (A.wait_for_timeout(500), A.screenshot(path=f"{S}/b97_{n}.png"))

        # 1) Ganz neu: Strahl ohne verliehene Grade, Erfolge geheim
        profil["seit"] = tag(2); A.evaluate(AB); A.evaluate(AUF); A.wait_for_selector(".ska"); check(A.evaluate("() => document.querySelector('.ska .dg-karte').getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length") > 0, "Karte bewegt sich vom ersten Augenblick an"); bild("neu")
        t = A.evaluate("() => document.querySelector('.ska').innerHTML"); check("Anwärter" in t and "direktor" not in t and "inspektor" not in t and A.locator(".dg-gold").count() == 0 and A.locator(".ska .dg-bahn > li").count() == 8, "Verliehene Dienstgrade stehen nicht da, solange man keinen hat")
        A.keyboard.press("ArrowLeft"); check(A.evaluate(GEWAEHLT) == "geheim" and "Noch geheim" in A.inner_text(".ska-schau"), "Pfeiltaste links: von vorne ans Ende, dort „Noch geheim“"); bild("geheim")
        A.keyboard.press("ArrowRight"); A.keyboard.press("ArrowRight"); check(A.evaluate(GEWAEHLT) == "dienst" and "0 Stunden als Disponent" in A.inner_text(".ska-schau"), "Pfeiltasten blättern"); A.click(".ska-pfeil >> nth=1"); check(A.evaluate(GEWAEHLT) == "notfall", "Pfeil am Rand blättert")

        # 2) Während es offen ist, kommt etwas dazu: Auswahl bleibt, verliehener Grad verlängert den Strahl
        profil.update({"seit": tag(80), "rolle": "leitung"}); profil["werte"].update({"nf": 143, "anrufe": 5200, "geb": 27, "tickets": 6, "doppel": 1}); profil["nummern"] = [1, 2, 3, 4, 5, 6]; A.evaluate(AB); A.wait_for_timeout(400)
        check(A.evaluate(GEWAEHLT) == "notfall" and "143 Notfälle disponiert" in A.inner_text(".ska-schau") and A.locator(".ska-weg .da").count() == 2, "Neue Werte erscheinen sofort, die Auswahl bleibt"); bild("notfall")
        A.click(".ska-reihe [data-stueck=doppel]"); check("EPISCH, einmalig" in A.inner_text(".ska-schau") and A.locator(".ska-weg").count() == 0, "Einmaliger Erfolg ohne Stufen"); bild("episch")
        A.click(".ska-reihe [data-stueck=grad]"); A.wait_for_timeout(300); r = A.evaluate("() => { const g = document.querySelector('.ska .dg-gold').getBoundingClientRect(), v = document.querySelector('.ska .vl i').getBoundingClientRect(), i = document.querySelector('.ska .dg-bahn li:nth-child(4) i').getBoundingClientRect(); return [g.right - (v.left + v.width / 2), g.top + g.height / 2 - (v.top + v.height / 2), i.left - g.left, document.querySelector('.ska .vl').textContent]; }")
        check(abs(r[0]) < 2 and abs(r[1]) < 2.5 and r[2] < 0 and "Verliehen" in r[3], f"Goldener Strahl reicht genau bis zum verliehenen Grad ({r})"); bild("grad")

        # 3) Esc: erst die Einstellungen, dann das Fenster
        check(A.locator(".dk-ein:visible").count() == 0, "Einstellungen sind zu"); A.click(".ska-wer"); A.wait_for_timeout(450); check(A.locator(".dk-ein:visible").count() == 1 and "trennen" in A.inner_text(".dk-ein"), "Klick auf den Namen klappt die Einstellungen auf"); bild("ein"); A.mouse.click(300, 400); A.wait_for_timeout(450); check(A.locator(".dk-ein:visible").count() == 0, "Klick daneben klappt sie zu"); A.click(".ska-wer"); A.wait_for_timeout(450)
        A.keyboard.press("Escape"); A.wait_for_timeout(450); check(A.locator(".dk-ein:visible").count() == 0 and A.locator(".ska").count() == 1, "Esc schließt nur die Einstellungen"); A.keyboard.press("Escape"); A.wait_for_timeout(450); check(A.locator(".dlg-overlay .ska").count() == 0, "Esc schließt den Schaukasten")

        A.wait_for_timeout(400); check(A.locator(".ska, .dk-geht").count() == 0, "Nach dem Ausblenden bleibt nichts zurück")
        A.evaluate(AUF); A.keyboard.press("Escape"); A.evaluate(AUF); A.wait_for_timeout(1200); check(A.locator(".ska").count() == 1 and A.locator(".dk-geht, .dk-kommt").count() == 0 and A.evaluate("() => { const i = document.querySelector('.ska-foto'); return i.complete && i.naturalWidth > 0; }"), "Schnell zu und wieder auf: ein Schaukasten mit Foto"); A.keyboard.press("Escape"); A.wait_for_timeout(450)

        # 4) Fenstergrößen, Reihe scrollt mit
        A.wait_for_function("() => !document.querySelector('.em')", timeout=60000)
        A.evaluate(AUF)
        for w, h in ((1280, 720), (900, 600), (2560, 1440), (3440, 1440), (420, 760)):
            A.set_viewport_size({"width": w, "height": h})
            for s in ("grad", "notfall", "doppel"):
                A.click(f".ska-reihe [data-stueck={s}]"); A.wait_for_timeout(500); r = A.evaluate(PASST); check(not r, f"{w} × {h}, {s} {r or ''}"); A.screenshot(path=f"{S}/b97_{w}_{s}.png")
            r = A.evaluate("() => { const k = document.querySelector('.ska-reihe [aria-pressed=true]').getBoundingClientRect(); return k.left >= 0 && k.right <= innerWidth; }"); check(r, f"{w}: Gewähltes ist in der Reihe zu sehen")
    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
