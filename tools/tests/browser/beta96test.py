# Bewegte Abzeichen, Karte zum neuen Dienstgrad und das sofortige Melden mit Bremsen (Paul 29.12.2026)
# Die Schnittstelle von leitwerk.org ist nachgestellt, die Uhr läuft im Schnelldurchlauf.
# Aufruf: python3 beta96test.py <arbeitsordner> <web-build>
import datetime, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 9005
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
    aus = {"konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "spielwerte": {"tage": 1}, "zeigen": {"ok": True}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, "profil": profil}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
INIT = f"""window.__kontoTest = true; if (!localStorage.getItem('b96')) {{ localStorage.setItem('b96', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true }})); localStorage.setItem('leitwerk.konto.v1', {json.dumps(json.dumps(KONTO))}); }}"""
NOCH = "([was, n]) => { const L = window.__lw, T = L.statistik.test.daten(); const h = new Date().toISOString().slice(0, 10); const t = (T.tage[h] ??= { ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] }); if (was in t) t[was] += n; else (t.e ??= {})[was] = (t.e[was] ?? 0) + n; localStorage.setItem('leitwerk.statistik.v1', JSON.stringify(T)); L.sim.nachBefehl('test', [], null); }"
BEWEGT = "(w) => [...document.querySelectorAll(w)].filter((e) => getComputedStyle(e).animationName !== 'none').length"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); ctx = b.new_context(viewport={"width": 1500, "height": 950}, reduced_motion="no-preference")
        ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", lambda r: r.abort()); ctx.add_init_script(INIT)
        def oeffnen():
            g = ctx.new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: logs.append(str(e))); g.clock.install(); g.goto(f"http://localhost:{WEB}/?debug&seed=96"); g.wait_for_timeout(2500)
            g.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }"); return g
        A = oeffnen()
        def vor(sek): A.clock.fast_forward(int(sek * 1000)); A.wait_for_timeout(500)
        abgleiche = lambda: len([1 for w, _ in rufe if w == "konto"])
        letzter = lambda: [d for w, d in rufe if w == "spielwerte"][-1]

        # 1) Bremsen
        check(abgleiche() == 0, "Vor 8 s kein Abgleich"); vor(8); check(abgleiche() == 1, "Beim Start genau einer")
        check(letzter().get("erste") is True and letzter().get("fertig") is True, "Der erste sagt: Bisheriges nur merken, auch ohne Werte")
        A.evaluate(NOCH, ["nf", 25]); vor(30); check(abgleiche() == 1, "Neues Abzeichen gleich danach: erst nach fünf Minuten"); A.evaluate(NOCH, ["kt", 25]); vor(300); check(abgleiche() == 2, f"Zwei neue Abzeichen: ein Abgleich ({abgleiche()})")
        d = letzter(); check(d.get("fertig") is True and "erste" not in d and d["tage"][-1]["n"]["nf"] == 25 and d["tage"][-1]["n"]["kt"] == 25, "Beide gehen zusammen hinaus")
        vor(900); check(abgleiche() == 2, "Ohne Neues kein weiterer"); A.evaluate(NOCH, ["anrufe", 50]); vor(10); check(abgleiche() == 2, "Nach langer Pause: 20 s sammeln"); vor(12); check(abgleiche() == 3, "Dann gleich melden")
        A.evaluate(NOCH, ["nf", 1]); vor(400); check(abgleiche() == 3, "Einsatz ohne neue Stufe löst nichts aus")
        netz["da"] = False; A.evaluate(NOCH, ["nf", 74]); vor(30); n = abgleiche(); check(n == 4, "Ohne Internet ein Versuch"); vor(1200); check(abgleiche() == n, "Danach kein Dauerversuch"); netz["da"] = True
        n = abgleiche(); [vor(3600) for _ in range(4)]; check(3 <= abgleiche() - n <= 4, f"Sonst höchstens stündlich ({abgleiche() - n} in 4 Stunden)"); check(letzter()["tage"][-1]["n"]["nf"] >= 74 or any(t["n"]["nf"] == 100 for w, x in rufe if w == "spielwerte" for t in x["tage"]), "Der nächste Abgleich holt alles nach")
        n = abgleiche(); vor(3300); A.evaluate("() => window.__lw.konto.abgleichen()"); A.wait_for_timeout(500); n = abgleiche()
        A.evaluate("(t) => localStorage.setItem('leitwerk.konto.versuch', t)", str(int(time.time() * 1000)))  # neue Seite beginnt wieder mit der echten Uhr
        for _ in range(3): A.close(); A = oeffnen(); vor(20)
        check(abgleiche() == n, f"Mehrmals neu gestartet: nicht jedes Mal ein Abgleich ({abgleiche() - n})"); vor(320); check(abgleiche() == n + 1, "Der Startabgleich kommt nach fünf Minuten")

        # 2) Neuer Dienstgrad
        weg = lambda: (vor(9), A.wait_for_timeout(300), vor(1))
        for _ in range(8): weg()
        AB = "() => window.__lw.konto.abgleichen()"; check(A.locator(".em").count() == 0, "Keine Meldung offen")
        profil["seit"] = tag(190); A.evaluate(AB); A.wait_for_selector(".em-grad"); A.wait_for_timeout(400); vor(2); m = A.evaluate("() => { const k = document.querySelector('.em-karte').getBoundingClientRect(); return { t: document.querySelector('.em-grad').textContent, r: innerWidth - k.right, u: innerHeight - k.bottom, b: k.width }; }")
        A.screenshot(path=f"{S}/b96_grad.png"); check("Dienstmeister" in m["t"] and "6 Monate dabei" in m["t"] and 0 < m["r"] < 60 and 0 < m["u"] < 60 and m["b"] > 380, f"Neuer Dienstgrad im Eck ({m})"); weg(); check(A.locator(".em").count() == 0, "Geht von selbst weg")
        A.evaluate(AB); A.wait_for_timeout(500); check(A.locator(".em").count() == 0, "Nur einmal")
        profil["rolle"] = "supervisor"; A.evaluate(AB); A.wait_for_selector(".em-grad"); check("Dienstinspektor" in A.inner_text(".em-grad") or "Dienstinspektor" in A.evaluate("() => document.querySelector('.em-grad').textContent"), "Verliehener Dienstgrad"); weg()
        profil["rolle"] = None; A.evaluate(AB); A.wait_for_timeout(300); profil["rolle"] = "supervisor"; A.evaluate(AB); A.wait_for_timeout(500); check(A.locator(".em").count() == 0, "Weggenommen und wieder verliehen: keine zweite Meldung")

        # 3) Discord-Profil und Fenster
        a = A.evaluate("() => { const d = window.__lw.discord; return d.aktivitaet({ ...d.lage(), ort: 'menue' }); }"); check(a["details"] == "Dienstinspektor · 190 Tage dabei" and a["klein"] == "grad-supervisor", f"Discord-Profil: {a['details']}")
        profil["zeigen"] = False; A.evaluate(AB); A.wait_for_timeout(200); check(A.evaluate("() => window.__lw.discord.lage().dienst") is None, "„Dienstgrad anderen zeigen“ aus: auch nicht im Discord-Profil"); profil["zeigen"] = True; A.evaluate(AB)
        A.evaluate("() => { window.__lw.hauptmenue.zeigen(undefined, { splash: false }); window.__lw.konto.dialog(); }"); A.wait_for_selector(".dk-dlg .dg-karte"); A.wait_for_timeout(300)
        check(A.evaluate(BEWEGT, ".dk-dlg .dg-netz *") == 0 and A.evaluate(BEWEGT, ".dk-dlg .dg-karte *") > 5, "Übersicht: Abzeichen stehen still, die Karte bewegt sich"); A.hover(".dk-dlg .dg-ab:has-text('Notfälle')"); check(A.evaluate(BEWEGT, ".dk-dlg .dg-ab:hover *") > 2, "Beim Zeigen bewegt sich das Abzeichen"); A.screenshot(path=f"{S}/b96_konto.png")
        A.evaluate("() => document.documentElement.classList.add('ohne-animation')"); check(A.evaluate(BEWEGT, ".dk-dlg svg *") == 0, "„Animationen“ aus: nichts bewegt sich")
        A.set_viewport_size({"width": 420, "height": 760}); A.wait_for_timeout(200); check(A.evaluate("() => { const b = document.querySelector('.dk-dlg .dlg-body'); return b.scrollWidth <= b.clientWidth + 1; }"), "Schmal passt alles")
    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
