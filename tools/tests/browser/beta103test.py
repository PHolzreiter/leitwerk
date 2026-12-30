# Mehrspieler: Host-Wechsel (Spielertest 30.12.2026, K3-1, K3-2, K3-4) mit echtem Relay, lokal über wrangler wie mpfunktest.
# 1) Host übergeben und übernehmen: Die Uhr läuft beim neuen Host und beim Mitspieler weiter; Pause bleibt Pause.
# 2) Wer beitritt, während der Host weg ist, hat keinen Stand: Er kann nicht übernehmen und löscht nichts.
# 3) Host startet LeitWerk neu: „Fortsetzen“ bietet dasselbe Spiel mit demselben Code an, daneben „Allein fortsetzen“.
#    Hat inzwischen jemand übernommen, geht es als Mitspieler zurück ins Spiel.
# Aufruf: python3 beta103test.py <arbeitsordner> <web-build>
import subprocess, sys, time, os, signal, tempfile
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]
RELAY = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "relay"))
PORT_WEB, PORT_RELAY = 9004, 9104
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

tmp = tempfile.mkdtemp(prefix="lw-relay-")
log = open(os.path.join(tmp, "wrangler.log"), "w")
relay = subprocess.Popen(["npx", "--yes", "wrangler@3", "dev", "--port", str(PORT_RELAY), "--inspector-port", "9204", "--local", "--persist-to", tmp], cwd=RELAY, stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
web = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT_WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
bis = time.time() + 180
while time.time() < bis and "Ready on" not in open(os.path.join(tmp, "wrangler.log")).read(): time.sleep(0.5)
time.sleep(1)

# Die automatische Sicherung (jede Minute) kommt hier alle 2 Sekunden
INIT = f"""(() => {{ try {{
  localStorage.setItem('leitwerk.relayUrl', 'ws://127.0.0.1:{PORT_RELAY}');
  const p = JSON.parse(localStorage.getItem('leitwerk.persoenlich') || '{{}}'); p.einfuehrung = true; localStorage.setItem('leitwerk.persoenlich', JSON.stringify(p));
}} catch (e) {{}}
  const si = window.setInterval.bind(window); window.setInterval = (f, ms, ...a) => si(f, ms === 60000 ? 2000 : ms, ...a); }})()"""
HILFE = r"""() => { window.T = {
  async warte(f, ms = 12000) { const bis = Date.now() + ms; while (Date.now() < bis) { try { const x = f(); if (x) return x; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); } return null; } };
  window.__lw.kiPrefsSetzen({ aktiv: false }); }"""
STAND = """() => { const L = window.__lw, s = L.sim.state; return { rolle: L.mp.status.rolle, code: L.mp.status.code, hostDa: L.mp.status.hostDa, n: s.einsaetze.length, zeit: s.zeit, laeuft: s.laeuft,
  knopf: document.querySelector('.kl-pause-lab')?.textContent ?? '' }; }"""
HOSTWEG = "() => { const o = document.querySelector('.host-weg'); return o && !o.hidden ? o.innerText : ''; }"
MENUE = "() => document.querySelector('.hm-wurzel')?.innerText ?? ''"

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def laden(pg):
            pg.goto(f"http://localhost:{PORT_WEB}/?debug&seed=7"); pg.wait_for_function("() => window.__lw && Object.keys(window.__lw.sim.state.fahrzeuge).length > 100"); pg.wait_for_timeout(700)
            pg.evaluate(HILFE)
        def neu(name):
            ctx = b.new_context(viewport={"width": 1500, "height": 950})
            ctx.route("https://tickets.leitwerk.workers.dev/**", lambda r: r.abort())
            pg = ctx.new_page(); pg.set_default_timeout(10000)
            pg.on("pageerror", lambda e: logs.append(f"{name}: {e}"))
            pg.add_init_script(INIT); laden(pg)
            return pg
        zu = lambda pg: pg.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); }")
        auf = lambda pg: (pg.evaluate("() => { const h = window.__lw.hauptmenue; if (!h.offen()) h.zeigen(undefined, { splash: false }); }"), pg.wait_for_timeout(700))
        rolle = lambda pg, r: pg.evaluate("(r) => T.warte(() => window.__lw.mp.status.rolle === r)", r)
        def uhr(*seiten):
            """Fortschritt der Spieluhr je Seite in 3 Sekunden"""
            vor = [pg.evaluate(STAND) for pg in seiten]; seiten[0].wait_for_timeout(3000); nach = [pg.evaluate(STAND) for pg in seiten]
            return [n["zeit"] - v["zeit"] for v, n in zip(vor, nach)], nach
        def neustart(pg):
            pg.goto("about:blank"); laden(pg); auf(pg)
        def fortsetzen(pg):
            pg.click("button.l-nav:has-text('Spiel starten')"); pg.wait_for_timeout(700)
            pg.click("button.l-tab:has-text('Fortsetzen')"); pg.wait_for_timeout(500)

        H = neu("Paul"); A = neu("Anna"); T = neu("Tobi")
        zu(H); zu(A)
        code = H.evaluate("""async () => { const L = window.__lw, s = L.sim; const st = structuredClone(L.store.settings); st.generatorAktiv = false; L.store.setSettings(st);
            const c = await L.mp.hosten('Paul'); const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar'); s.lobbySetzen(false);
            for (let i = 0; i < 3; i++) await s.generiere('kritisch'); s.call('start'); return c; }""")
        A.evaluate("async (c) => { await window.__lw.mp.beitreten(c, 'Anna'); await T.warte(() => window.__lw.sim.state.einsaetze.length === 3); }", code)
        dt, st = uhr(H, A)
        check(st[1]["n"] == 3 and min(dt) > 2000, f"Paul ist Host, Anna spielt mit: 3 Einsätze, Uhr läuft ({dt} ms)")

        # ---- 1) Übergabe (K3-2, Weg B)
        uebergeben = lambda von, an: von.evaluate("(pid) => window.__lw.mp.hostUebergeben(pid)", an.evaluate("() => window.__lw.mp.ich.pid"))
        uebergeben(H, A); rolle(A, "host"); H.wait_for_timeout(700)
        dt, st = uhr(A, H)
        check(st[0]["rolle"] == "host" and st[0]["knopf"] == "Pause" and min(dt) > 2000, f"nach der Übergabe an Anna läuft die Uhr bei beiden weiter ({dt} ms, Knopf „{st[0]['knopf']}“)")
        A.evaluate("() => window.__lw.sim.call('pause')"); A.wait_for_timeout(700)
        uebergeben(A, H); rolle(H, "host"); A.wait_for_timeout(700)
        dt, st = uhr(H, A)
        check(st[0]["rolle"] == "host" and st[0]["knopf"] == "Weiter" and max(dt) == 0, f"angehaltenes Spiel bleibt bei der Übergabe angehalten ({dt} ms, Knopf „{st[0]['knopf']}“)")
        H.evaluate("() => window.__lw.sim.call('start')")

        # ---- 2) Beitreten, während der Host weg ist (K3-1), über die Oberfläche
        H.wait_for_timeout(2500)
        H.goto("about:blank")
        check("Als Host übernehmen" in (A.evaluate("() => T.warte(() => { const o = document.querySelector('.host-weg'); return o && !o.hidden && o.innerText; })") or ""), "Host weg: Anna hat den Stand und darf übernehmen")
        auf(T)
        T.click("button.l-nav:has-text('Als Pilot beitreten')"); T.wait_for_timeout(900)
        T.fill(".l-item.open .l-codein", code); T.fill("#l-pname", "Tobi"); T.press("#l-pname", "Enter")
        rolle(T, "client"); T.wait_for_timeout(700)
        T.click(".l-item.open .l-pinfo button.l-btn"); T.wait_for_timeout(1500)
        t = T.evaluate(HOSTWEG)
        check("Der Host ist gerade nicht da" in t and "Spiel verlassen" in t, f"Tobi sieht, dass er warten muss ({t[:90]!r})")
        check("Als Host übernehmen" not in t, "Tobi bekommt keinen Knopf „Als Host übernehmen“")
        if "Als Host übernehmen" in t: T.click(".host-weg button:has-text('Als Host übernehmen')")
        else: T.evaluate("() => window.__lw.mp.hostUebernehmen()")
        T.wait_for_timeout(1500)
        a, x = A.evaluate(STAND), T.evaluate(STAND)
        check(a["n"] == 3 and x["rolle"] == "client", f"Annas Einsätze sind noch da ({a['n']}), Tobi ist Mitspieler ({x['rolle']})")

        # ---- 3) Paul kommt nach dem Neustart unter demselben Code zurück (K3-4)
        laden(H); auf(H)
        H.click("button.l-nav:has-text('Als Disponent beitreten')"); H.wait_for_timeout(900)
        H.fill(".l-item.open .l-codein", code); H.fill("#l-name", "Paul"); H.press("#l-name", "Enter"); H.wait_for_timeout(1500)
        t = H.evaluate(MENUE)
        if os.environ.get("BILD"): H.screenshot(path=os.path.join(os.environ["BILD"], "code.png"))
        check("Du bist der Host" in t and H.evaluate(STAND)["rolle"] == "aus", "Paul gibt seinen alten Code ein: Hinweis auf „Fortsetzen“ statt „Host nicht da“")
        if H.evaluate(STAND)["rolle"] != "aus": H.evaluate("() => window.__lw.mp.verlassen()")
        fortsetzen(H)
        t = H.evaluate(MENUE); schoen = f"{code[:3]} {code[3:]}"
        check(f"Als Host mit Code {schoen} fortsetzen" in t and "Allein fortsetzen" in t, "Fortsetzen bietet „Als Host mit Code …“ und „Allein fortsetzen“ an")
        k = H.locator("button.l-btn:has-text('Als Host mit Code')")
        if k.count():
            r = k.evaluate("(e) => { const q = e.getBoundingClientRect(), w = e.closest('.l-stag').getBoundingClientRect(); return q.right <= w.right + 1 && q.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1; }")
            check(r, "Knopf passt in die Spalte")
            if os.environ.get("BILD"): H.screenshot(path=os.path.join(os.environ["BILD"], "fortsetzen.png"))
            k.click()
        else: H.click(".l-stag button.l-btn:has-text('Fortsetzen')")
        A.evaluate("() => T.warte(() => window.__lw.mp.status.hostDa, 6000)"); H.wait_for_timeout(700)
        dt, st = uhr(H, A, T)
        check(st[0]["rolle"] == "host" and st[0]["code"] == code and st[0]["n"] == 3, f"Paul ist wieder Host mit Code {code} ({st[0]['rolle']}, {st[0]['code']}, {st[0]['n']} Einsätze)")
        check(st[1]["hostDa"] and st[1]["n"] == 3 and not A.evaluate(HOSTWEG) and min(dt) > 2000, f"Anna spielt sofort weiter, Uhr läuft bei allen ({dt} ms)")
        check(st[2]["n"] == 3 and not T.evaluate(HOSTWEG), f"Tobi hat jetzt den Stand ({st[2]['n']} Einsätze)")

        # ---- Übernahme (K3-2, Weg A): Anna übernimmt
        H.wait_for_timeout(2500); H.goto("about:blank")
        A.click(".host-weg button:has-text('Als Host übernehmen')"); rolle(A, "host"); A.wait_for_timeout(700)
        dt, st = uhr(A, T)
        check(st[0]["rolle"] == "host" and st[0]["n"] == 3 and st[0]["knopf"] == "Pause" and min(dt) > 2000, f"nach der Übernahme läuft die Uhr bei Anna und Tobi weiter ({dt} ms)")

        # ---- Paul kommt zurück, Anna ist schon Host → als Mitspieler
        laden(H); auf(H); fortsetzen(H)
        k = H.locator("button.l-btn:has-text('Als Host mit Code')")
        if k.count(): k.click()
        H.wait_for_timeout(1500)
        t = H.evaluate(MENUE)
        check("Anna" in t and "Als Mitspieler beitreten" in t, "Anna hat übernommen: Paul bekommt „Als Mitspieler beitreten“ angeboten")
        if os.environ.get("BILD"): H.screenshot(path=os.path.join(os.environ["BILD"], "uebernommen.png"))
        k = H.locator("button:has-text('Als Mitspieler beitreten')")
        if k.count():
            k.click(); rolle(H, "client"); H.wait_for_timeout(1200)
            H.click(".l-item.open button.l-btn:has-text('Als Disponent beitreten')"); H.wait_for_timeout(700)
        st = H.evaluate(STAND)
        check(st["rolle"] == "client" and st["n"] == 3 and A.evaluate(STAND)["rolle"] == "host", f"Paul spielt bei Anna mit ({st['rolle']}, {st['n']} Einsätze)")

        # ---- Allein fortsetzen, ohne Anna zu stören
        H.wait_for_timeout(2500); neustart(H); fortsetzen(H)
        k = H.locator(".l-stag button:has-text('Allein fortsetzen')")
        if k.count(): k.click()
        H.wait_for_timeout(1200)
        dt, st = uhr(H, A)
        check(st[0]["rolle"] == "aus" and st[0]["n"] == 3 and st[1]["rolle"] == "host" and min(dt) > 2000, f"„Allein fortsetzen“: Paul spielt solo, Annas Spiel läuft weiter ({dt} ms)")

        for l in logs[:5]: print("    ", l)
        check(not logs, "keine Seitenfehler")
        b.close()
except Exception as e:
    check(False, "Test abgebrochen: " + str(e).split("\n")[0])
finally:
    web.terminate()
    try: os.killpg(relay.pid, signal.SIGTERM)
    except Exception: relay.terminate()
print("FEHLER:", fails); sys.exit(1 if fails else 0)
