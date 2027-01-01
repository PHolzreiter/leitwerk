# Paket 2 aus dem Spielertest (31.12.2026), Pilotenansicht: Tasten bei offenem Spielmenü und EKG-Ausdruck; das Handy sagt „gesendet“ erst,
# wenn der PC den Status hat (abgelehnt, ohne Verbindung, ohne Hubschrauber); Alarm am quer gehaltenen Handy; zwei Geräte buchen zugleich;
# eigener Platz im Krankenhaus; Texte zu Status 6, Hubschrauberwechsel, Testmodus und Statustasten; Überstellung: Status 6 mit gleich
# folgendem Alarm am Handy, und nach dem Abgeben bringt der Computer sie zu Ende.
# Aufruf: python3 beta110test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import tablet as T
S = sys.argv[1]; DIST = sys.argv[2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
lies = lambda *p: open(os.path.join(REPO, *p), encoding="utf-8").read()
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

# 9037: das Spiel, 9038: der kleine Server fürs Handy (Seiten wie in handy.rs, Stand und Befehle gehen über den Test ans Spiel)
class Geraet(BaseHTTPRequestHandler):
    def do_GET(self):
        datei, art = ("handy.html", "text/html") if self.path.startswith("/?") else ("efb.html", "text/html") if self.path.startswith("/efb") else (None, "")
        body = lies("src-tauri", "src", datei).encode() if datei else lies("src", "ui", "pilot", "monitor", "monitor.js").encode() if self.path.startswith("/monitor.js") else b""
        self.send_response(200 if body else 404); self.send_header("content-type", (art or "text/javascript") + "; charset=utf-8"); self.end_headers(); self.wfile.write(body)
    def log_message(self, *a): pass
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9037", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
srv2 = ThreadingHTTPServer(("127.0.0.1", 9038), Geraet); Thread(target=srv2.serve_forever, daemon=True).start()
time.sleep(1)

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

STATUS = "() => window.__lw.sim.state.fahrzeuge[window.__heli].status"
DRUECKE = "async (k) => { try { return await window.__lw.sim.call('pilotStatus', window.__heli, k); } catch (e) { return 'X ' + e.message; } }"
PLANE = "async (p) => { try { return await window.__lw.sim.call('pilotPlan', window.__heli, p); } catch (e) { return 'X ' + e.message; } }"
# Joystick mit einer Taste, belegt mit Status 5 (Gamepad-Schnittstelle des Fensters)
JOY = """() => { window.__joy = false; navigator.getGamepads = () => [{ id: 'Teststick', buttons: [{ pressed: window.__joy }] }];
  localStorage.setItem('leitwerk.pilot.tasten', JSON.stringify({ joy: { s5: { geraet: 'Teststick', taste: 0 } } })); }"""

def geraet(b, A, pfad, w, h, netz):
    g = b.new_context(viewport={"width": w, "height": h}).new_page(); g.set_default_timeout(8000)
    g.on("pageerror", lambda e: logs.append(f"{pfad} PAGEERROR {e}"))
    def stand(rq):
        if not netz["da"]: return rq.abort()
        rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
    def befehl(rq):
        if not netz["da"]: return rq.abort()
        if netz.get("nein"): return rq.fulfill(status=403, body="Schlüssel falsch")
        A.evaluate("(b) => window.__pilot.handyBefehl(b)", rq.request.post_data); rq.fulfill(status=200, body="ok")
    g.route("**/stand?*", stand); g.route("**/befehl*", befehl)
    g.goto("http://localhost:9038" + pfad); g.wait_for_timeout(1500)
    return g

# Überstellung bis zu einem Status fliegen, abgeben: der Computer macht sie fertig und der Hubschrauber ist wieder verfügbar
UEBERST = r"""async ({ stufe, ort }) => { const s = window.__lw.sim, k = await s.generiereSek('online'); await s.call('ktSetze', k.id, { sofort: true });
  const h = (await s.ktVorschlaege(k.id, true)).find((x) => ['ITH', 'NAH'].includes(x.fz.rmTyp) && s.verfuegbar(x.fz)).fz.id; await s.call('pilotUebernehmen', h);
  await s.call('ktVormerken', k.id, h, 'neu', null); await s.call('ktSchicken', h); const f = s.state.fahrzeuge[h];
  for (const q of ['alarmiert', 'zumBO', 'amBO', 'zumZO', 'amZO']) { if (ort && (q === 'amBO' || q === 'amZO')) { const z = s.pilotKt(f).ziel; f.lat = z.lat; f.lon = z.lon; } const r = s.pilotStatus(h, q); if (r) return { fehler: r }; if (q === stufe) break; }
  await s.call('pilotAbgeben', h); return { k: k.id, h, gleich: f.status }; }"""
FERTIG = r"""async (x) => { const s = window.__lw.sim, f = s.state.fahrzeuge[x.h], k = s.ktAuftrag(x.k); await s.call('start');
  for (let i = 0; i < 400 && !(k.status === 'erledigt' && !f.kt && s.verfuegbar(f)); i++) { s.state.zeit += 60000; await new Promise((r) => setTimeout(r, 60)); }
  return [k.status, !!f.kt, s.verfuegbar(f)]; }"""

def joy(A):
    A.evaluate("() => { window.__joy = true; }"); A.wait_for_timeout(200); A.evaluate("() => { window.__joy = false; }"); A.wait_for_timeout(300)
def menue_auf(A): A.keyboard.press("Escape"); A.wait_for_selector(".smw-wurzel.auf"); A.wait_for_timeout(400)
def menue_zu(A):
    for _ in range(4):  # Esc klappt zuerst den offenen Punkt zu
        if not A.locator(".smw-wurzel").count(): return
        A.keyboard.press("Escape"); A.wait_for_timeout(700)

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1700, "height": 1000}); A.set_default_timeout(15000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true, buchenSelbst: true}))")
        A.goto("http://localhost:9037/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate(JOY); print("    Heli", A.evaluate(START)); A.wait_for_timeout(800)
        an, aus = {"da": True}, {"da": True}
        H = geraet(b, A, "/?t=x", 390, 844, an)

        # 1) Alarm: ohne Verbindung bleibt er stehen; quer sind beide Knöpfe ganz zu sehen
        print("    ", A.evaluate("async () => { try { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); return 'ok'; } catch (e) { return 'X ' + e.message; } }"))
        H.wait_for_selector("#alarm .q", timeout=15000)
        for w, h in ((844, 340), (667, 331), (568, 320), (320, 568)):
            H.set_viewport_size({"width": w, "height": h}); H.wait_for_timeout(200)
            u = H.evaluate("() => [...document.querySelectorAll('#alarm .ak button')].map((x) => x.getBoundingClientRect().bottom)")
            check(len(u) == 2 and max(u) <= h, f"Alarm {w}x{h}: Knöpfe ganz zu sehen (unten {max(u):.0f})")
            if h == 320: H.screenshot(path=f"{S}/b110_alarm_quer.png")
        H.set_viewport_size({"width": 390, "height": 844}); an["da"] = False; H.click("#alarm .q"); H.wait_for_timeout(700)
        check(H.locator("#alarm").is_visible() and "Nicht gesendet" in H.inner_text("#toast"), "Alarm ohne Verbindung: bleibt stehen, „Nicht gesendet“"); an["da"] = True
        H.wait_for_timeout(1200); H.click("#alarm .q"); H.wait_for_timeout(1500); check(A.evaluate(STATUS) == "alarmiert" and not H.locator("#alarm").is_visible(), "Alarm quittieren geht danach")

        # 2) Status am Handy: ohne Verbindung und bei abgelehnter Anfrage nicht „gesendet“, die Auswahl bleibt
        H.click('#tabs [data-tab="status"]'); H.click('[data-st="2"]'); an["da"] = False; H.click("#st-senden"); H.wait_for_timeout(800); t = H.inner_text("#st-senden")
        check("Nicht gesendet" in t and "✓" not in t and H.locator('[data-st="2"].wahl-an').count() == 1, f"Status ohne Verbindung: „{t}“, Auswahl bleibt"); H.screenshot(path=f"{S}/b110_nicht_gesendet.png")
        an.update(da=True, nein=True); H.wait_for_timeout(1200); H.click("#st-senden"); H.wait_for_timeout(800); check("Nicht gesendet" in H.inner_text("#st-senden") and A.evaluate(STATUS) == "alarmiert", "Anfrage abgelehnt: auch „Nicht gesendet“")
        an["nein"] = False; H.click("#st-senden"); H.wait_for_selector(".knopf.gut"); check("Status 2 gesendet" in H.inner_text("#st-senden") and A.evaluate(STATUS) == "zumBO", "Status 2: erst mit Bestätigung vom PC „gesendet“")
        A.evaluate(AMORT.replace("await s.call('pilotStatus', window.__heli, 'zumBO'); ", "")); H.wait_for_timeout(1300)
        H.click('[data-st="4"]'); H.click("#st-senden"); H.wait_for_selector("#meldung:visible"); H.wait_for_timeout(400); t = H.inner_text("#st-senden")
        check("Zuerst festlegen" in H.inner_text("#meldung") and "✓" not in t and "Nicht angenommen" in t and A.evaluate(STATUS) == "amBO", f"Status 4 ohne Zielort: das Handy zeigt den Grund („{t}“)"); H.screenshot(path=f"{S}/b110_abgelehnt.png")
        H.set_viewport_size({"width": 568, "height": 320}); H.wait_for_timeout(300)
        r = H.evaluate("() => { const a = document.querySelector('#st-senden').getBoundingClientRect(), u = document.querySelector('#tabs').getBoundingClientRect(); return [a.bottom, u.top]; }"); check(r[0] <= r[1], f"568x320: „Status senden“ liegt frei über der Leiste ({r})"); H.screenshot(path=f"{S}/b110_status_quer.png")
        H.set_viewport_size({"width": 390, "height": 844})

        # 3) PC: Hinweise und Tasten
        check(A.locator("[title*='2 Sekunden']").count() == 0 and "gedrückt halten), Sprechtaste" not in lies("src", "ui", "fenster", "pilot", "logik.js"), "Statustasten: kein „2 Sekunden halten“ mehr")
        A.locator("body").press("1"); A.wait_for_timeout(300); check(A.evaluate(STATUS) == "amBO", "Status 1 im Einsatz geht nicht …")
        r = A.evaluate("async () => { try { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); return ''; } catch (e) { return e.message; } }")
        texte = r + lies("src", "ui", "einfuehrung", "schritte.ts") + lies("src", "ui", "pilot", "pilotView.ts") + lies("src", "ui", "spielmenue", "vorlage.html")
        check("Status 6" in r and not re.search(r"1 bzw\. 6|Status 1 oder 6", texte), f"… und alle Texte nennen die 6 ({r})")
        check("Echt · Krems" not in lies("src", "ui", "hauptmenue", "vorlage.html"), "Testmodus: Vorschau nennt nicht mehr das echte Wetter")
        if A.locator('[data-lwt="ekg"]').count():
            A.click('[data-lwt="ekg"]'); A.wait_for_selector(".lwm-weg", timeout=30000); A.keyboard.press("2"); A.wait_for_timeout(400)
            check(A.evaluate(STATUS) == "amBO" and A.locator(".lwm-weg").count() == 1, "EKG-Ausdruck offen: Taste 2 ändert nichts"); A.keyboard.press("Escape"); A.wait_for_timeout(300)
        else: check(False, "kein Monitor im Patientenblatt")

        # 4) Handy und Tablet buchen zugleich
        TB = geraet(b, A, "/efb", 1024, 700, aus)
        t = TB.inner_text("#st"); pc = A.evaluate("() => document.querySelector('[data-panel=pilot]')?.innerText ?? document.body.innerText"); check("Am Berufungsort" in t and "Am Berufungsort" in pc, f"Status heißt am Tablet wie am PC ({t!r})")
        check("am Einsatzort (Status 3)" in lies("src", "ui", "pilot", "pilotView.ts") and "Buchen geht am Berufungsort" not in lies("src", "ui", "pilot", "pilotView.ts"), "Tablet: „Buchen geht am Einsatzort“ wie am Handy")
        H.click('#tabs [data-tab="einsaetze"]'); H.wait_for_timeout(300)
        if not H.locator("#buchen-auf").count(): H.locator("[data-e]").first.click()
        wahl = lambda g, n: g.locator("[data-seite]").filter(has_text=n).first.click()
        H.click("#buchen-auf"); H.wait_for_selector("[data-seite]"); ids = H.evaluate("() => [...document.querySelectorAll('[data-seite]')].map((x) => x.dataset.seite)"); print("    ", ids)
        H.click('[data-seite="rtw"]'); H.wait_for_function("() => /Schritt 2/.test(document.getElementById('bp-schritt').textContent)")
        T.buchen(TB, True); TB.click('[data-b="seite|nah"]'); TB.wait_for_timeout(300); H.wait_for_timeout(1500); t = H.inner_text("#bp-schritt")
        check(t.startswith("Schritt 1 ") and "anderen Gerät" in H.evaluate("() => document.querySelector('#toast span').textContent") and H.locator("[data-seite]").count() > 1, f"Tablet entscheidet anders: Handy fängt vorne an ({t})"); H.screenshot(path=f"{S}/b110_zwei.png")
        H.click('[data-seite="rtw"]'); H.wait_for_timeout(1500); TB.wait_for_timeout(2700); t = TB.inner_text(".bu header span"); check(t.startswith("Schritt 1 ") and "anderen Gerät" in TB.locator("#toast").text_content(), f"… und umgekehrt das Tablet ({t})"); TB.click('[data-b="zu|"]')

        # 5) Buchen am Handy: erst mit Bestätigung; das eigene Haus steht danach nicht auf „voll“
        H.click("#bp-zur"); H.wait_for_timeout(300); H.click('[data-seite="nah"]'); H.click('[data-alter="erwachsener"]'); H.fill(".feld", "brust"); H.wait_for_selector("[data-sym]"); H.wait_for_timeout(500); H.click("[data-sym] >> nth=0")
        H.click("[data-dring] >> nth=0"); H.wait_for_selector("[data-kh]"); H.click("[data-kh] >> nth=0"); an["da"] = False; H.click("#kh-buchen"); H.wait_for_timeout(800)
        check(H.locator("#bp").is_visible() and "Nicht gesendet" in H.inner_text("#toast"), "Buchen ohne Verbindung: Fenster bleibt offen, „Nicht gesendet“"); an["da"] = True; H.wait_for_timeout(1300)
        H.click("#kh-buchen"); H.wait_for_selector("#bp", state="hidden"); check("Platz belegt" in H.evaluate("() => document.querySelector('#toast span').textContent") and bool(A.evaluate("() => window.__pilot.handy().neu.planT")), "Buchen mit Verbindung: gebucht")
        r = A.evaluate("() => { const s = window.__lw.sim, E = window.__pilot.handy().neu.ent, x = E.khs.find((k) => k.id === E.gebuchtId); return x && [x.frei, x.freiCls]; }"); check(r == ["dein Platz", "pill ok"], f"gebuchtes Krankenhaus: „dein Platz“ in Grün ({r})")

        # 6) Mit Patient an Bord: Spielmenü offen, Zifferntaste und Joystick ändern nichts; ehrlicher Text beim Wechseln
        # das Team ist mit dem Patienten fertig
        for _ in range(60):
            r = A.evaluate(DRUECKE, "zumZO")
            if not r: break
            A.evaluate("() => { window.__lw.sim.state.zeit += 60000; }")
        A.wait_for_timeout(500); check(A.evaluate(STATUS) == "zumZO", f"unterwegs ins Krankenhaus ({r})")
        menue_auf(A); A.keyboard.press("5"); A.wait_for_timeout(400); check(A.evaluate(STATUS) == "zumZO", "Spielmenü offen: Taste 5 ändert nichts")
        joy(A); check(A.evaluate(STATUS) == "zumZO", "Spielmenü offen: Joystick-Taste ändert nichts")
        A.locator(".sm-nav:visible:has-text('Hubschrauber wechseln')").click(); A.wait_for_timeout(700); A.locator("button:visible:has-text('Übernehmen')").first.click(); A.wait_for_timeout(300); t = A.locator(".sm-karte:visible").first.inner_text()
        check("erst nach Status" not in t and "fliegt der Computer ihn zu Ende" in t and "Du bist im Einsatz" in t, "Hubschrauber wechseln: Text und Nachfrage sagen, was mit dem Einsatz passiert"); A.screenshot(path=f"{S}/b110_wechseln.png")
        A.locator(".sm-strip button:has-text('Abbrechen')").first.click(); menue_zu(A)
        joy(A); check(A.evaluate(STATUS) == "amZO", "Menü zu: der Joystick wirkt wieder"); A.keyboard.press("4"); A.wait_for_timeout(400); check(A.evaluate(STATUS) == "zumZO", "Menü zu: die Taste auch")

        # 6b) Überstellung, die nächste ist schon vorgemerkt: nach der 6 kommt gleich der Alarm, das Handy meldet keinen Fehler
        r = [A.evaluate(DRUECKE, q) for q in ("amZO", "freiFunk")]
        r += A.evaluate("""async () => { const s = window.__lw.sim, h = window.__heli, r = []; for (let i = 0; i < 2; i++) { const k = await s.generiereSek('online'); await s.call('ktSetze', k.id, { sofort: true }); await s.call('ktVormerken', k.id, h, 'neu', null); }
          await s.call('ktSchicken', h); for (const q of ['alarmiert', 'zumBO', 'amBO', 'zumZO', 'amZO']) r.push(s.pilotStatus(h, q)); return r; }"""); check(not any(r), f"zwei Überstellungen, die erste bis Status 5 ({r})")
        H.click('#tabs [data-tab="status"]'); H.wait_for_timeout(1500); H.click('[data-st="6"]'); H.click("#st-senden"); H.wait_for_selector("#st-senden.gut", state="attached"); t = H.inner_text("#st-senden"); H.wait_for_timeout(5500)
        check("Status 6 gesendet" in t and A.evaluate(STATUS) == "alarmFunk" and H.locator("#alarm").is_visible(), f"Status 6 und gleich der nächste Alarm: „{t}“")
        check(H.evaluate("() => document.getElementById('toast').hidden || document.getElementById('toast').className !== 'rot'") and "Nicht" not in H.inner_text("#st-senden"), "… ohne falsche Fehlermeldung"); H.screenshot(path=f"{S}/b110_naechster_alarm.png")

        # 7) Ohne Hubschrauber lässt sich am Handy nichts senden
        A.evaluate("() => { localStorage.removeItem('leitwerk.pilot.letzterHeli'); return window.__lw.sim.call('pilotAbgeben', window.__heli); }"); H.click('#tabs [data-tab="status"]'); H.wait_for_timeout(1800)
        check(H.locator("[data-st]").count() == 0 and "Kein Hubschrauber" in H.inner_text("#st-senden"), "ohne Hubschrauber: Statustasten gesperrt")

        # 8) Überstellung abgeben: der Computer bringt sie wirklich zu Ende
        U = b.new_page(); U.set_default_timeout(60000); U.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}")); U.goto("http://localhost:9037/?debug&seed=8931"); U.wait_for_timeout(2500)
        U.evaluate("async () => { const s = window.__lw.sim, d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.settings.generatorAktiv = false; s.settings.rate = 0; s.settings.ktAktiv = false; s.settings.wetterAktiv = false; s.setWetter('klar'); await s.call('start'); await new Promise((r) => setTimeout(r, 800)); await s.call('pause'); }")
        for stufe, ort, soll in (("alarmiert", False, "alarmiert"), ("zumBO", False, "zumBO"), ("amBO", True, "amBO"), ("amBO", False, "zumBO"), ("zumZO", True, "zumZO"), ("amZO", True, "amZO")):
            x = U.evaluate(UEBERST, {"stufe": stufe, "ort": ort}); r = U.evaluate(FERTIG, x) if x.get("k") else x; U.evaluate("() => window.__lw.sim.call('pause')")
            check(x.get("gleich") == soll and r == ["erledigt", False, True], f"Überstellung bei {stufe}{'' if ort or stufe != 'amBO' else ' (weit weg vom Abholort)'} abgegeben: Computer bringt sie zu Ende ({x.get('gleich')}, {r})")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate(); srv2.shutdown()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
