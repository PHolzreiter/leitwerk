# Mein Konto im Mehrspieler (Paul 29.12.2026): kleine Karte in der Lobby, Knopf und Karten im Pausenmenü
# Die Schnittstelle von leitwerk.org ist nachgestellt, die Lobby läuft über ein lokales Relay. Es geht nichts ins echte Netz.
# Aufruf: python3 beta95test.py <arbeitsordner> <web-build>
import datetime, json, os, signal, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB, REL = 8997, 8798
import os, time as _zeit; os.environ["TZ"] = "UTC"; _zeit.tzset()   # das Konto zählt die Tage nach UTC, sonst scheitert der Test zwischen 0 und 2 Uhr
HIER = os.path.dirname(os.path.abspath(__file__)); RELAY = os.path.normpath(os.path.join(HIER, "..", "..", "..", "relay"))
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
tmp = tempfile.mkdtemp(prefix="lw-relay94-"); log = open(os.path.join(tmp, "w.log"), "w")
relay = subprocess.Popen(["npx", "--yes", "wrangler@3", "dev", "--port", str(REL), "--local", "--persist-to", tmp], cwd=RELAY, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
time.sleep(1); fails = 0; logs = []; rufe = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
BILD = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
W0 = {x: 0 for x in ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")}
web = {"da": True, "neu": True, "profil": {"bild": BILD, "seit": tag(100), "rolle": None, "zeigen": True, "nummern": [3], "werte": {**W0, "nf": 24, "geb": 5, "kt": 500, "fg": 0, "nachrichten": 49, "tickets": 1}}}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if "/tickets/api/" not in r.url or not web["da"]: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    d = json.loads(r.post_data) if r.post_data else None; rufe.append((was, d)); p = web["profil"]
    if was == "zeigen": p["zeigen"] = d["zeigen"]
    if was == "spielwerte" and web["neu"]:
        for t in d["tage"]:  # wie die Website: zusammenzählen (ein Gerät, jeder Tag nur einmal in diesem Test)
            for k, n in {**t["min"], **t["n"], **t.get("e", {})}.items():
                alt = web.setdefault("tage", {}); neu = max(alt.get((t["tag"], k), 0), n)
                p["werte"][k] = p["werte"].get(k, 0) + neu - alt.get((t["tag"], k), 0); alt[(t["tag"], k)] = neu
    aus = {"meine": {"tickets": []}, "konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "tickets": {"neu": 0}, "spielwerte": {"tage": 1}, "zeigen": {"ok": True}, "trennen": {"ok": True}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, **({"profil": p} if web["neu"] and was != "zeigen" else {})}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
def init(konto, thema="hell"):
    return f"""window.__kontoTest = true; if (!localStorage.getItem('b94')) {{ localStorage.setItem('b94', '1'); localStorage.setItem('leitwerk.relayUrl', 'ws://127.0.0.1:{REL}');
      localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true, thema: '{thema}' }}));
      {"localStorage.setItem('leitwerk.konto.v1', " + json.dumps(json.dumps(konto)) + ");" if konto else ""} }}"""
AB = "() => window.__lw.konto.abgleichen()"; LS = "() => JSON.parse(localStorage.getItem('leitwerk.konto.v1') || '{}').konto"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        def neu(konto, name, thema="hell"):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}); ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", lambda r: r.abort()); ctx.add_init_script(init(konto, thema))
            g = ctx.new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: logs.append(f"{name}: {e}")); g.goto(f"http://localhost:{WEB}/?debug&seed=94"); g.wait_for_timeout(2500)
            g.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); s.setWetter('klar'); }"); return g
        A = neu(KONTO, "A")
        A.evaluate(AB); A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(600)

        # 1) Karte über die anderen
        bis = time.time() + 180
        while time.time() < bis and "Ready on" not in open(os.path.join(tmp, "w.log")).read(): time.sleep(0.5)
        G = neu(None, "Gast", "dunkel")
        code = A.evaluate("async () => { await window.__lw.mp.hosten('Bauli'); window.__lw.sim.lobbySetzen(true); return window.__lw.mp.status.code; }"); G.evaluate("async (c) => { await window.__lw.mp.beitreten(c, 'Gast'); }", code)
        G.wait_for_function("() => window.__lw.mp.spieler.length === 2 && window.__lw.mp.spieler[0].dienst", timeout=20000); G.wait_for_timeout(400)
        r = G.evaluate("() => ({ d: window.__lw.mp.spieler.find(x => x.host).dienst, bild: window.__lw.mp.bilder.size, gast: window.__lw.mp.spieler.find(x => !x.host).dienst ?? null })")
        check(r["d"]["g"] == 3 and r["d"]["t"] == 100 and r["d"]["b"][0] == ["transport", 3] and r["bild"] == 1 and r["gast"] is None, f"Gast sieht Dienstgrad und beste Abzeichen, keine Erfolge ({r})")
        check("aaaaaaaa" not in G.evaluate("() => JSON.stringify(window.__lw.mp.spieler)"), "Schlüssel bleibt hier")
        G.evaluate("() => document.body.insertAdjacentHTML('beforeend', `<b id=prob data-dienst='${window.__lw.mp.spieler.find(x => x.host).pid}' style='position:fixed;left:700px;top:300px;z-index:9999'>Bauli</b>`)")
        G.hover("#prob"); G.wait_for_selector(".dk-schwebe"); t = G.inner_text(".dk-schwebe"); G.screenshot(path=f"{S}/b95_karte.png"); check("Haupthelfer" in t and "100 Tage" in t and "Transporte" in t and G.locator(".dk-schwebe img").count() == 1, f"Karte beim Zeigen ({t!r})")
        G.mouse.move(10, 10); G.wait_for_timeout(200); check(G.locator(".dk-schwebe").count() == 0, "Karte verschwindet wieder")
        G.click("#prob"); G.mouse.move(10, 10); check(G.locator(".dk-schwebe").count() == 1, "Antippen hält sie offen"); G.click("#prob"); G.wait_for_timeout(100); check(G.locator(".dk-schwebe").count() == 0, "Noch einmal antippen schließt sie"); G.evaluate("() => document.getElementById('prob').remove()")
        # im echten Menü des Hosts
        A.evaluate("() => window.__lw.hauptmenue.schliessen?.()"); A.wait_for_timeout(800); A.keyboard.press("Escape"); A.wait_for_timeout(1500); A.screenshot(path=f"{S}/b95_pause.png")
        check(A.locator(".sm-leiste .dk-knopf img").count() == 1, "Pausenmenü: Profilbild oben rechts")
        A.locator(".sm-nav:visible:has-text('Mehrspieler'), .sm-nav:visible:has-text('Multiplayer')").first.click(); A.wait_for_timeout(900); n = A.locator(".smw-wurzel [data-dienst]:visible"); check(n.count() == 2, f"Pausenmenü: Spieler haben eine Karte ({n.count()})")
        n.filter(has_text="Gast").first.hover(); A.wait_for_timeout(200); check("Zeigt keinen Dienstgrad" in A.inner_text(".dk-schwebe"), "Ohne Konto: kein Dienstgrad"); n.filter(has_text="Bauli").first.hover(); A.wait_for_timeout(200); A.screenshot(path=f"{S}/b95_pause_lobby.png"); check("Haupthelfer" in A.inner_text(".dk-schwebe"), "Eigene Karte")
        # Ausschalten wirkt sofort bei den anderen
        A.evaluate("() => { const k = JSON.parse(localStorage.getItem('leitwerk.konto.v1')); k.konto.profil.zeigen = false; localStorage.setItem('leitwerk.konto.v1', JSON.stringify(k)); window.dispatchEvent(new StorageEvent('storage', { key: 'leitwerk.konto.v1' })); }")
        G.wait_for_function("() => window.__lw.mp.spieler.find(x => x.host).dienst === null", timeout=5000); check(G.evaluate("() => window.__lw.mp.bilder.size") == 0, "Ausgeschaltet: Dienstgrad und Bild sind bei den anderen weg")
        # Unsinn vom Gast wird verworfen
        G.evaluate("() => window.__lw.mp.sendeRoh({ t: 'dienst', k: { g: 99, t: 1, b: [] }, b: 'javascript:alert(1)' })"); G.wait_for_timeout(500); check(A.evaluate("() => { const g = window.__lw.mp.spieler.find(x => !x.host); return !g.dienst && window.__lw.mp.bilder.size === 0; }"), "Ungültige Angaben werden verworfen")
        G.evaluate("() => window.__lw.mp.sendeRoh({ t: 'dienst', k: { g: 'leitung', t: 5, b: [['storch', 4], ['dienst', 1]] }, b: null })"); G.wait_for_timeout(500); check(A.evaluate("() => window.__lw.mp.spieler.find(x => !x.host).dienst") == {"g": "leitung", "t": 5, "b": [["dienst", 1]]}, "Nur bekannte Abzeichen, nie geheime")

    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate(); os.killpg(os.getpgid(relay.pid), signal.SIGTERM)
print("FERTIG", "FEHLER:", fails)
