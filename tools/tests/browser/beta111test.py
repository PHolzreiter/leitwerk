# 1.0.5-beta (Spielertest 30.12.2026, Paket 2), Gruppe J: Mehrspieler, Konto, Tickets und Statistik
#  Mehrspieler (echtes Relay): Gespräch übernehmen, wenn der Disponent weg ist · nach dem Host-Wechsel nichts doppelt · Chat ab
#  200 Nachrichten · Pause bleibt nach einem Abbruch Pause · der Mitspieler hat genau den Stand des Hosts · „Spiel ist voll“ ·
#  gleiche Namen · wer pausiert oder das Tempo ändert, wird gemeldet.
#  Statistik: gleiches Konto neu verbunden, Halten und Zurückholen, Uhr zurückgestellt, KT erst beim Abschluss, Storno umbuchen.
#  Tickets: beim Senden gesperrt, Text bleibt beim Themenwechsel, Nachfrage vor dem Löschen, Störung und Ablehnung, Kontowechsel.
#  Erfolge: Was vor dem Beenden nicht mehr gezeigt wurde, kommt nach dem Neustart.
# Aufruf: python3 beta111test.py <arbeitsordner> <web-build>
import json, os, signal, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
S, DIST = sys.argv[1], sys.argv[2]; WEB, REL = 9039, 9040
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
tmp = tempfile.mkdtemp(prefix="lw-relay111-"); logdatei = os.path.join(tmp, "w.log"); log = open(logdatei, "w")
relay = subprocess.Popen(["npx", "--yes", "wrangler@3", "dev", "--port", str(REL), "--inspector-port", "9240", "--local", "--persist-to", tmp], cwd=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "relay")), stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
def teil(name, f):
    global fails
    print("---", name, flush=True)
    try: f()
    except Exception as e: print("FEHLER", name, "abgebrochen:", str(e)[:400], flush=True); fails += 1

INIT = f"""localStorage.setItem('leitwerk.relayUrl', 'ws://127.0.0.1:{REL}');
if (!localStorage.getItem('b111')) {{ localStorage.setItem('b111', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, einfDispo: true, statistikHinweis: true, animationen: false }})); }}
new MutationObserver((l) => {{ for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('toast')) (window.__toasts ??= []).push(n.textContent); }}).observe(document, {{ childList: true, subtree: true }});"""
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "*"}
dienst_art = {"wie": "ok"}; gesendet = []; haengt = []
def dienst(r):
    rq = r.request
    if rq.method == "OPTIONS": return r.fulfill(status=204, headers=CORS)
    if rq.method != "POST" or not rq.url.endswith("/api/tickets"): return r.abort()
    gesendet.append(json.loads(rq.post_data)); antworten(r) if dienst_art["wie"] != "haengt" else haengt.append(r)
def antworten(r, wie=None):
    wie = wie or dienst_art["wie"]; st, j = {"ok": (200, {"nr": 300 + len(gesendet), "geheim": "c" * 32, "status": "eingegangen"}), "500": (500, {}), "400": (400, {"fehler": "Text zu kurz"})}[wie]
    r.fulfill(status=st, headers=CORS, content_type="application/json", body=json.dumps(j))
TOASTS = "() => { const t = window.__toasts || []; window.__toasts = []; return t; }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def neu(name, extra="", route=False):
            c = b.new_context(viewport={"width": 1500, "height": 950}); c.route("https://*.workers.dev/**", dienst if route else lambda r: r.abort()); c.route("https://leitwerk.org/**", lambda r: r.abort())
            c.add_init_script(INIT + extra); g = c.new_page(); g.set_default_timeout(7000); g.on("pageerror", lambda e: logs.append(f"{name}: {e}")); return g
        def auf(g):
            g.goto(f"http://localhost:{WEB}/?debug&seed=111"); g.wait_for_function("() => Object.keys(window.__lw?.sim.state.fahrzeuge ?? {}).length > 50", timeout=20000); g.wait_for_timeout(800)
            g.evaluate("() => { const s = window.__lw.store; s.setSettings({ ...s.settings, generatorAktiv: false }); window.__lw.kiPrefsSetzen({ aktiv: false }); }"); g.wait_for_timeout(400)
        bis = time.time() + 90
        while time.time() < bis and "Ready on" not in open(logdatei).read(): time.sleep(0.5)

        # ---------------------------------------------------------------- Mehrspieler
        H, G, B = neu("Host"), neu("Anna"), neu("Ben"); [auf(x) for x in (H, G, B)]
        warte = lambda g, js, arg=None, ms=9000: g.wait_for_function(js, arg=arg, timeout=ms)
        PID = "() => window.__lw.mp.ich.pid"
        def bei(g, name): g.evaluate("([c, n]) => window.__lw.mp.beitreten(c, n)", [code, name]); warte(g, "() => window.__lw.mp.status.standDa")
        # Reste aus dem Solospiel: verschwinden beim Beitreten
        rest = B.evaluate("() => { const f = Object.values(window.__lw.sim.state.fahrzeuge)[0]; f.restAusSolo = 1; return f.id; }")
        code = H.evaluate("async () => { const c = await window.__lw.mp.hosten('Paul'); window.__lw.sim.lobbySetzen(false); return c; }"); bei(G, "Anna"); bei(B, "Paul")

        def namen():
            H.wait_for_timeout(900); l = H.evaluate("() => window.__lw.mp.spieler.map((s) => s.name)")
            check(l == ["Paul", "Anna", "Paul 2"], f"zweiter „Paul“ heißt „Paul 2“ ({l})")
            check(B.evaluate("() => [window.__lw.mp.ich.name, window.__lw.sim.ich.name, localStorage.getItem('leitwerk.name')]") == ["Paul 2", "Paul 2", "Paul"], "er selbst heißt in der Runde auch so, sein gespeicherter Name bleibt")
            B.evaluate("() => window.__lw.sim.call('chat', 'hallo')"); warte(G, "() => (window.__lw.sim.state.chat || []).at(-1)?.von === 'Paul 2'")
            B.evaluate("() => window.__lw.mp.ws.close()"); warte(B, "() => !window.__lw.mp.status.verbunden"); warte(B, "() => window.__lw.mp.status.verbunden"); H.wait_for_timeout(700)
            check(H.evaluate("() => window.__lw.mp.spieler.map((s) => s.name)") == l, "nach einem Abbruch bleibt der Zusatz")
        teil("Gleiche Namen", namen)

        def zeit():
            [x.evaluate(TOASTS) for x in (H, G, B)]
            B.evaluate("async () => { const s = window.__lw.sim; await s.call('start'); await s.call('setTempo', 10); await s.call('pause'); await s.call('pause'); }"); G.wait_for_timeout(900)
            soll = ["Paul 2 lässt das Spiel weiterlaufen", "Paul 2 hat das Tempo auf 10× gestellt", "Paul 2 hat das Spiel pausiert"]; h, g, e = (x.evaluate(TOASTS) for x in (H, G, B))
            check(h == soll and g == soll and e == [], f"Pause, Weiter und Tempo: die anderen lesen, wer es war, er selbst nicht ({h} {g} {e})")
            H.evaluate("() => window.__lw.sim.call('setTempo', 1)"); G.wait_for_timeout(500); check(G.evaluate(TOASTS) == ["Paul hat das Tempo auf 1× gestellt"], "auch beim Host selbst")
        teil("Wer hat pausiert?", zeit)

        def gleicherStand():
            check(B.evaluate("(id) => window.__lw.sim.state.fahrzeuge[id].restAusSolo === undefined", rest), "Reste aus dem Solospiel sind weg")
            H.evaluate("""() => { const s = window.__lw.sim, f = Object.values(s.state.fahrzeuge)[1]; window.__f = f.id; f.probeAngabe = 1; s.state.khGrundZeit = 5e12; s.state.partnerZaehler = 77; s.state.hilfe = { letzterNotruf: 1, letzterFordernd: 2 };
              s.state.gsShuttles = [{ id: 'gs1', einsatzId: 'x', fahrt: null, bis: 9e15 }]; }"""); warte(G, "() => Object.values(window.__lw.sim.state.fahrzeuge)[1].probeAngabe === 1")
            H.evaluate("() => { delete window.__lw.sim.state.fahrzeuge[window.__f].probeAngabe; }"); G.wait_for_timeout(1300)
            check(G.evaluate("() => !('probeAngabe' in Object.values(window.__lw.sim.state.fahrzeuge)[1])"), "was der Host löscht, verschwindet auch beim Mitspieler")
            x = "() => { const s = window.__lw.sim.state; return JSON.stringify([s.gsShuttles, s.khGrundZeit, s.partnerZaehler, s.hilfe, s.ktDauerTag]); }"; check(G.evaluate(x) == H.evaluate(x), f"Pendelfahrzeuge, Belegung, Zähler und Spielhilfen kommen an ({G.evaluate(x)[:200]})")
            # Schichtwechsel: 120 Statusänderungen in derselben Sekunde, danach noch 100
            for n in (120, 100):
                H.evaluate("(n) => { const s = window.__lw.sim.state, f = Object.values(s.fahrzeuge), z = s.zeit; for (let i = 0; i < n; i++) (s.statusLog ??= []).push({ zeit: z, fzId: f[i].id, von: 'freiWache', nach: n > 100 ? 'nichtBesetzt' : 'freiWache' }); window.__lw.sim.emit(); }", n); G.wait_for_timeout(1300)
            r = [x.evaluate("() => { const l = window.__lw.sim.state.statusLog; return [l.length, JSON.stringify(l.map((x) => [x.zeit, x.fzId, x.nach]))]; }") for x in (H, G, B)]; check(r[0][0] >= 220 and r[0] == r[1] == r[2], f"Schichtwechsel: alle Statusänderungen kommen an ({[x[0] for x in r]})")
            # alle Felder vergleichen, damit ein vergessenes auffällt
            V = "() => Object.fromEntries(Object.entries(window.__lw.sim.state).filter(([, v]) => v != null && !(Array.isArray(v) && !v.length)).map(([k, v]) => [k, JSON.stringify(v, (_, x) => (x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort()) : x))]))"
            h, g = H.evaluate(V), G.evaluate(V); anders = sorted(k for k in set(h) | set(g) if h.get(k) != g.get(k)); check(anders == [], f"der ganze Stand ist gleich (anders: {anders})")
            H.evaluate("() => { window.__lw.sim.state.gsShuttles = []; }")
        teil("Mitspieler hat den Stand des Hosts", gleicherStand)

        def chat():
            H.evaluate("() => { const s = window.__lw.sim; for (let i = 1; i <= 205; i++) s.chat('Nr ' + i); }"); warte(G, "() => window.__lw.sim.state.chat?.at(-1).text === 'Nr 205'"); u = G.evaluate("() => window.__lw.mp.ungeleseneChats")
            G.evaluate("() => window.__lw.sim.call('chat', 'von Anna neu')"); G.wait_for_timeout(1300); t = [x.evaluate("() => [window.__lw.sim.state.chat.at(-1).text, window.__lw.sim.state.chat.length]") for x in (H, G, B)]
            check(t == [["von Anna neu", 200]] * 3, f"voller Chat: neue Nachricht kommt bei allen an ({t})"); check(B.evaluate("() => window.__lw.mp.ungeleseneChats") > 200 and G.evaluate("() => window.__lw.mp.ungeleseneChats") == u + 1, "… und zählt als ungelesen")
        teil("Chat ab 200 Nachrichten", chat)

        def pause():
            ab = lambda: (H.evaluate("() => window.__lw.mp.ws.close()"), warte(H, "() => !window.__lw.mp.status.verbunden"), warte(H, "() => window.__lw.mp.status.verbunden"), H.wait_for_timeout(300))
            H.evaluate("() => window.__lw.sim.call('start')"); ab(); check(H.evaluate("() => window.__lw.sim.state.laeuft"), "Abbruch im laufenden Spiel: danach läuft es weiter")
            H.evaluate("() => window.__lw.sim.call('pause')"); ab(); check(not H.evaluate("() => window.__lw.sim.state.laeuft"), "Abbruch in der Pause: es bleibt in Pause")
        teil("Pause bleibt Pause", pause)

        def gespraech():
            ids = H.evaluate("""async () => { const s = window.__lw.sim; const a = await s.generiereFall('brustschmerz', 'A'), z = await s.generiereFall('brustschmerz', 'A'); await s.generiereKt(); const k = s.state.kt.find((x) => x.anruf?.status === 'klingelt') ?? s.state.kt.find((x) => x.anruf);
              return [a.id, z.id, k?.id ?? null]; }""")
            warte(B, "(i) => window.__lw.sim.einsatz(i)", ids[1]); B.evaluate("async ([a]) => { await window.__lw.sim.call('anrufAnnehmen', a); }", ids); G.evaluate("([, z]) => window.__lw.sim.call('anrufAnnehmen', z)", ids); G.wait_for_timeout(900)
            karte = G.locator(".k-Abfrage .kl:has-text('Paul 2')"); check(karte.count() == 1 and karte.locator("button").count() == 0, "Paul 2 telefoniert: kein Knopf bei Anna")
            B.evaluate("() => window.__lw.mp.verlassen()"); G.wait_for_timeout(1500); t = karte.inner_text(); check("ist nicht mehr verbunden" in t and "übernehmen" in (karte.locator("button").get_attribute("title") or ""), f"er ist weg: Anna kann übernehmen ({t!r})"); G.screenshot(path=f"{S}/b111_uebernehmen.png", clip={"x": 500, "y": 90, "width": 450, "height": 200})
            karte.locator("button").click(); warte(G, "(i) => window.__lw.sim.einsatz(i).anruf.angenommenVon.name === 'Anna'", ids[0]); G.wait_for_timeout(700)
            check(H.evaluate("([a, z]) => [a, z].map((i) => window.__lw.sim.einsatz(i).anruf.status)", ids) == ["aktiv", "gehalten"], "Anna führt das Gespräch, ihr eigenes wird gehalten")
        teil("Gespräch übernehmen", gespraech)

        def voll():
            G.evaluate("([c, r]) => { window.__voll = []; const w = (n) => new WebSocket(`ws://127.0.0.1:${r}/room/${c}?role=client&pid=voll${n}&name=V${n}`); window.__w = w; for (let i = 0; i < 4; i++) window.__voll.push(w(i)); }", [code, REL]); warte(H, "() => window.__lw.mp.spieler.filter((s) => s.online).length === 6")
            G.evaluate("() => { window.__lw.mp.retry = 1; window.__lw.mp.ws.close(); }"); warte(H, "() => window.__lw.mp.spieler.filter((s) => s.online).length === 5"); G.evaluate("() => { window.__voll.push(window.__w(9)); }")
            warte(G, "() => /voll/.test(window.__lw.mp.status.aufgegeben ?? window.__lw.mp.status.fehler ?? '')"); G.wait_for_timeout(300); t = G.inner_text(".verbindung-banner")
            check("Spiel ist voll" in t and "verbinde neu" not in t and "Nochmal versuchen" in t and "Ins Hauptmenü" in t, f"Balken nennt den Grund ({t!r})"); G.screenshot(path=f"{S}/b111_voll.png", clip={"x": 200, "y": 0, "width": 1100, "height": 120})
            G.evaluate("() => window.__voll.forEach((w) => w.close())"); G.wait_for_timeout(500); G.click(".verbindung-banner button:has-text('Nochmal')"); warte(G, "() => window.__lw.mp.status.verbunden"); check(not G.locator(".verbindung-banner").is_visible(), "Platz frei, „Nochmal versuchen“: wieder verbunden")
        teil("Spiel ist voll", voll)
        [x.context.close() for x in (H, G, B)]

        # ---------------------------------------------------------------- Statistik, Tickets, Erfolge
        A = neu("Konto", f"window.__kontoTest = true; if (!localStorage.getItem('b111k')) {{ localStorage.setItem('b111k', '1'); localStorage.setItem('leitwerk.konto.v1', {json.dumps(json.dumps(KONTO))}); }}", True); auf(A)
        def statistik():
            r = A.evaluate(r"""async () => { const s = window.__lw.sim, T = window.__lw.statistik.test, r = {}; T.zuruecksetzen(); const heute = () => Object.values(T.daten().tage)[0] ?? {};
              const e = await s.generiereFall('brustschmerz', 'A'); await s.call('anrufAnnehmen', e.id);
              for (let i = 0; i < 2; i++) { await s.call('anrufHalten', e.id); s.state.zeit += 61000; await s.call('anrufAnnehmen', e.id); } await s.call('anrufBeenden', e.id); T.fertigZaehlen(s); r.anrufe = heute().anrufe;
              const k = (i) => ({ id: 'k' + i, eingang: i, status: 'vorgemerkt', protokoll: [], d: { patient: {} }, wahr: { d: {} } }), a = k(1), z = k(2); s.state.kt = [a, z]; const v = s.ktVormerken; s.ktVormerken = async () => {}; await s.call('ktVormerken', 'k1', 'x'); await s.call('ktVormerken', 'k2', 'x'); s.ktVormerken = v;
              T.fertigZaehlen(s); r.vor = heute().kt ?? 0; a.status = 'storniert'; z.status = 'erledigt'; T.fertigZaehlen(s); r.kt = heute().kt; s.state.kt = [];
              const f = { state: { einsaetze: [{ id: 'x', erstellt: 1, zustand: 'abgeschlossen', endegrund: { a: 'storno' } }] } }; T.daten().gezaehlt['nf:x:1'] = 1; T.endeZaehlen(f); r.storno = { ...heute().ende }; f.state.einsaetze[0].endegrund = {}; f.state.einsaetze[0].kh = {}; T.endeZaehlen(f); T.endeZaehlen(f); r.ende = { ...heute().ende };
              T.takt(); const vorher = heute().ges, jetzt = Date.now; Date.now = () => jetzt() - 3600000; T.takt(); Date.now = jetzt; T.takt(); r.uhr = Object.values(T.daten().tage).every((w) => w.ges >= 0) && heute().ges >= vorher; return r; }""")
            check(r["anrufe"] == 1, f"zweimal gehalten und zurückgeholt: 1 Anruf ({r['anrufe']})"); check(r["vor"] == 0 and r["kt"] == 1, f"Krankentransporte zählen beim Abschluss, stornierte nicht ({r['vor']}, {r['kt']})")
            check(r["storno"] == {"storno": 1} and r["ende"] == {"transport": 1}, f"Storno, dann doch Transport: umgebucht ({r['storno']} → {r['ende']})"); check(r["uhr"], "Uhr eine Stunde zurück: keine negative Zeit")
            t = A.evaluate("() => { const T = window.__lw.statistik.test, tag = Object.keys(T.daten().tage)[0]; Object.assign(T.daten().tage[tag], { nf: 10, kt: 4 }); const a = JSON.parse(localStorage.getItem('leitwerk.konto.v1')); a.vergeben = { [tag]: { nf: 10, kt: 4 } }; localStorage.setItem('leitwerk.konto.v1', JSON.stringify(a)); const g = window.__lw.statistik.werte().gesamt; a.vergeben = {}; localStorage.setItem('leitwerk.konto.v1', JSON.stringify(a)); return [g.nf, g.kt]; }")
            check(t == [10, 4], f"dasselbe Konto neu verbunden: „Meine Statistik“ zeigt weiter alles ({t})")
        teil("Statistik", statistik)

        TIX = "() => JSON.parse(localStorage.getItem('lw.tickets') || '[]')"; feld = lambda n: A.locator(f".tf [name={n}]"); ja = lambda t: A.locator(f".dlg-foot button:text-is('{t}')").last.click()
        def tickets():
            A.evaluate("() => window.__lw.konto.dialog()"); A.wait_for_selector(".ska"); A.wait_for_timeout(1000); A.click("[data-seite-an=tickets]"); A.wait_for_timeout(500)
            A.click("[data-thema=fehler]"); feld("titel").fill("Karte bleibt stehen"); feld("text").fill("Langer Text"); feld("erwartet").fill("Dass sie geht"); A.click(".tf [data-weg]"); A.click("[data-thema=idee]")
            check([feld("titel").input_value(), feld("text").input_value()] == ["Karte bleibt stehen", "Langer Text"], "anderes Thema: Titel und Text bleiben"); A.click(".tf [data-weg]"); A.click("[data-thema=fehler]"); check(feld("erwartet").input_value() == "Dass sie geht", "… und zurück: auch der Rest ist noch da"); A.click(".tf [data-weg]"); A.click("[data-thema=idee]")
            dienst_art["wie"] = "haengt"; A.click(".tf [type=submit]"); A.wait_for_timeout(500); check(A.locator(".tf [data-weg]").is_disabled(), "während des Sendens ist „Anderes Thema“ gesperrt")
            A.evaluate(TOASTS); A.click("[data-seite-an=tickets]"); A.wait_for_timeout(300); antworten(haengt.pop(), "400"); A.wait_for_timeout(500); t = A.evaluate(TOASTS); check(any("nicht gesendet: Text zu kurz" in x for x in t), f"Fehler, während man woanders ist: Meldung am Rand ({t})")
            A.click("[data-seite-an=tickets]"); A.wait_for_timeout(500); check(feld("text").input_value() == "Langer Text", "der Text steht noch da")
            dienst_art["wie"] = "500"; A.click(".tf [type=submit]"); A.wait_for_timeout(600); t = " ".join(A.evaluate(TOASTS)) + A.inner_text(".ska-tickets section"); check("Internet" not in t and "sobald unser Server erreichbar ist" in t, "Störung des Servers: Der Text schiebt es nicht aufs Internet")
            check(bool(gesendet[-1].get("kennung")) and gesendet[-1]["kennung"] == A.evaluate(TIX)[0]["eingabe"].get("kennung"), "jedes Ticket hat eine Kennung, die beim erneuten Senden gleich bleibt")
            A.click("[data-verwerfen]"); A.wait_for_timeout(300); check(len(A.evaluate(TIX)) == 1 and A.locator(".dlg-foot button:text-is('Löschen')").is_visible(), "„Nicht mehr senden“ fragt nach"); A.screenshot(path=f"{S}/b111_loeschen.png"); ja("Abbrechen"); A.wait_for_timeout(300); check(len(A.evaluate(TIX)) == 1, "Abbrechen: Ticket bleibt")
            # später abgelehnt: keine Absage vom Team, ändern und neu senden
            dienst_art["wie"] = "400"; A.reload(); A.wait_for_function("() => JSON.parse(localStorage.getItem('lw.tickets'))[0].status !== 'wartet'", timeout=9000)
            A.evaluate("() => { window.__lw.konto.dialog({ tickets: true }); }"); A.wait_for_selector(".ska"); A.wait_for_timeout(900)
            if not A.locator(".ska.bei-tickets").count(): A.click("[data-seite-an=tickets]"); A.wait_for_timeout(500)
            t = A.inner_text(".ska-tickets section"); check("Nicht angenommen" in t and "Text zu kurz" in t and "vom Team" not in t and "setzen wir nicht um" not in t, f"technische Ablehnung ist keine Absage ({t!r})"); A.screenshot(path=f"{S}/b111_nicht.png")
            dienst_art["wie"] = "ok"; A.click("[data-aendern]"); A.wait_for_timeout(400); check([feld("titel").input_value(), feld("text").input_value()] == ["Karte bleibt stehen", "Langer Text"], "„Ändern und neu senden“: alles steht wieder im Formular")
            feld("text").fill("Viel längerer Text"); A.click(".tf [type=submit]"); A.wait_for_timeout(700); l = A.evaluate(TIX); check(len(l) == 1 and l[0].get("nr") and gesendet[-1]["text"] == "Viel längerer Text" and gesendet[-1]["art"] == "idee", f"neu gesendet, das alte ist weg ({[x['status'] for x in l]})")
            # Kontowechsel
            A.click("[data-schreiben]"); A.click("[data-thema=idee]"); feld("titel").fill("Geheimer Entwurf"); K = "(k) => { const a = JSON.parse(localStorage.getItem('leitwerk.konto.v1')); a.konto.schluessel = k; localStorage.setItem('leitwerk.konto.v1', JSON.stringify(a)); window.dispatchEvent(new StorageEvent('storage', { key: 'leitwerk.konto.v1' })); }"
            A.evaluate(K, "d" * 64); A.wait_for_timeout(500); check(feld("titel").count() == 0 or feld("titel").input_value() == "", "anderes Konto: der Entwurf ist weg"); A.keyboard.press("Escape")
        teil("Tickets", tickets)

        def mithelfen():
            alt = lambda i, titel, status, **x: {"id": i, "art": "hubschrauber", "titel": titel, "erstellt": 1, "status": status, "text": "Mein Text " + i, "eingabe": {"art": "hubschrauber", "titel": titel, "text": "Mein Text " + i, "kontakt": "Bauli", "daten": {"modell": "H145"}}, **x}
            dienst_art["wie"] = "500"; A.evaluate("(t) => { localStorage.setItem('lw.tickets', JSON.stringify(t)); localStorage.removeItem('leitwerk.konto.v1'); }", [alt("t1", "Wartet", "wartet"), alt("t2", "Abgelehnt", "nicht_angenommen", grund="Titel zu kurz")]); auf(A)
            A.evaluate("() => window.__lw.konto.mithelfen({ reiter: 'hubschrauber', oben: true })"); A.click(".mh-reiter-b[data-r=meine]"); A.wait_for_timeout(500); t = A.inner_text(".mh-meine"); check("Mein Text t1" in t and "Mein Text t2" in t and "Titel zu kurz" in t, f"Mithelfen ohne Konto: Text und Grund stehen da ({t!r})")
            for i, n in (("t1", "„Nicht mehr senden“"), ("t2", "„Löschen“")):
                A.click(f".mh-meine [data-verwerfen={i}]"); A.wait_for_timeout(300); check(len(A.evaluate(TIX)) == 2 and "Ticket löschen?" in A.locator(".dlg-head").last.inner_text(), f"Mithelfen: {n} fragt nach"); A.screenshot(path=f"{S}/b111_mithelfen.png"); ja("Abbrechen"); A.wait_for_timeout(200); check(len(A.evaluate(TIX)) == 2, "… Abbrechen: Ticket bleibt")
            A.click(".mh-meine [data-verwerfen=t1]"); ja("Löschen"); A.wait_for_timeout(300); check([x["id"] for x in A.evaluate(TIX)] == ["t2"] and A.locator(".mh-ticket").count() == 1, "… Löschen: nur dieses ist weg")
            f = lambda n: A.locator(f".mh-form [name={n}]"); A.click(".mh-meine [data-aendern=t2]"); check([f("neu-titel").input_value(), f("neu-text").input_value()] == ["Abgelehnt", "Mein Text t2"], "Mithelfen: „Ändern und neu senden“ zeigt Titel und Text"); A.screenshot(path=f"{S}/b111_mithelfen_aendern.png")
            dienst_art["wie"] = "400"; f("neu-titel").fill("Besserer Titel"); ja("Abschicken"); A.wait_for_timeout(500); check(f("neu-titel").input_value() == "Besserer Titel" and len(A.evaluate(TIX)) == 1, "… wieder abgelehnt: alles bleibt stehen")
            dienst_art["wie"] = "ok"; ja("Abschicken"); A.wait_for_timeout(600); l = A.evaluate(TIX); g = gesendet[-1]; check(len(l) == 1 and bool(l[0].get("nr")) and [g["titel"], g["text"], g.get("kontakt"), g["daten"]] == ["Besserer Titel", "Mein Text t2", "Bauli", {"modell": "H145"}], f"… neu gesendet mit allen Angaben, das alte ist weg ({g})"); check(A.locator(".mh-ticket").count() == 1 and f("neu-titel").count() == 0 or not f("neu-titel").is_visible(), "… danach steht wieder die Liste da")

        def erfolg():
            A.evaluate("() => { const a = JSON.parse(localStorage.getItem('leitwerk.konto.v1')); a.konto.gemeldet = {}; a.vergeben = {}; localStorage.setItem('leitwerk.konto.v1', JSON.stringify(a)); }"); auf(A)
            r = A.evaluate("""async () => { const s = window.__lw.sim, T = window.__lw.statistik.test; const e = await s.generiereFall('brustschmerz', 'A'); await s.call('anrufAnnehmen', e.id); T.daten().tage = { [Object.keys(T.daten().tage)[0]]: { ges: 60, dispo: 60, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [], e: { geb: 1 } } }; T.takt(); await new Promise((r) => setTimeout(r, 600));
              return [Object.keys(JSON.parse(localStorage.getItem('leitwerk.konto.v1')).konto.gemeldet).length, document.querySelectorAll('.em').length]; }""")
            check(r[0] > 0 and r[1] == 0, f"Erfolg während des Gesprächs: Meldung wartet ({r})"); auf(A); A.evaluate("() => window.__lw.statistik.test.takt()")
            A.evaluate("() => { window.__em = []; new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('em')) window.__em.push(n.textContent); }).observe(document.body, { childList: true }); }")
            A.wait_for_function("() => document.querySelector('.em') || window.__em.length", timeout=20000); check(True, "nach dem Neustart kommt die Meldung"); A.wait_for_timeout(300); n = A.evaluate("() => (JSON.parse(localStorage.getItem('leitwerk.konto.v1')).konto.ausstehend ?? []).length"); check(n < r[0], f"gezeigt heißt erledigt (noch {n} offen)")
        teil("Erfolge", erfolg)
        teil("Mithelfen › Meine Tickets", mithelfen)
        b.close()
finally:
    srv.terminate()
    try: os.killpg(relay.pid, signal.SIGTERM)
    except Exception: relay.terminate()
for l in logs: print("SEITE", l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
