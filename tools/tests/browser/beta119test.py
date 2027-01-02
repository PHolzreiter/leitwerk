# Mein Hangar neu (Paul, 01.01.2027): eine Zeile je Sache, Umschalter für die Verbindung zu MSFS mit (i), GTN750, Seiten der
# Hersteller, und Hinweise, die bleiben, bis der Simulator neu gestartet wurde (Programm-Befehle sind nachgestellt).
# Aufruf: python3 beta119test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER"); PORT = 9119
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def bild(A, n):
    if BILDER: A.screenshot(path=os.path.join(BILDER, n + ".png"))
WIN = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"

# X: was auf dem Rechner ist; S.ruf: gerufene Befehle mit Werten; __ruf(ereignis, wert): Ereignis aus dem Programm
TAURI = r"""(X) => {
  const C = 'C:/MSFS/Community', P = 'D:/X-Plane 12';
  const S = window.__fake = Object.assign({ efb: '0.5.0', mission: true, link: true, app: true, h145: true, gtn: C + '/pms50-gtn750', msfs: null, xplane: null, dll: null, efbFehler: '', xp: true, xpAktuell: true, ec: [], ruf: [] }, X);
  const h = {}; let nr = 0; const cb = {};
  const f = {
    efb_starten: () => 8766, hpg_tablet_link: () => { const neu = !S.link; S.link = true; return neu; },
    gtn_suchen: () => ({ community: C, paket: S.gtn }), msfs_dll_suchen: () => S.dll, sim_prozesse: () => ({ msfs: S.msfs, xplane: S.xplane }),
    efb_app: (a) => { const ein = a.aktion === 'einbauen'; if (ein && !S.efbFehler) S.efb = '0.5.0'; if (a.aktion === 'entfernen') S.efb = null; return { community: C, installiert: S.efb, mitgeliefert: '0.5.0', fremd: false, geaendert: ein && !S.efbFehler, fehler: ein ? S.efbFehler : '' }; },
    hpg_tablet_stand: () => ({ h145: S.h145, mission: S.mission, link: S.link, app: S.app, app_aktuell: S.app }),
    hpg_einrichten: () => { S.mission = true; return { paket: C + '/hpg-airbus-h145', mission: 'x' }; }, hpg_suchen: () => ({ paket: null, mission: null }),
    hpg_tablet_app: (a) => { const neu = S.app !== a.an; S.app = a.an; return neu; },
    xplane_plugin: () => S.xp ? { ordner: P, mitgeliefert: true, version: '0.5', aktuell: S.xpAktuell, vorhanden: S.xpAktuell, neu: false, neustart: false, fehler: '' } : { ordner: null, mitgeliefert: true, version: '', aktuell: false, neu: false, neustart: false, fehler: '' },
    ec135_cockpit: (a) => { const z = S.ec.find((x) => x.ordner === a.ordner); if (z && a.aktion === 'einbauen') Object.assign(z, { zustand: 'umgebaut', aktuell: true }); if (z && a.aktion === 'entfernen') Object.assign(z, { zustand: 'original', aktuell: false }); return { xplane: S.xp, meldung: '', fehler: '', flugzeuge: S.ec.map((x) => ({ ...x })) }; },
    hangar_suchen: () => S.h145 ? [{ sim: 'msfs', ordner: C + '/hpg-airbus-h145', paket: 'hpg-airbus-h145', name: 'Airbus H145', hersteller: 'HPG', version: '1.4.2' }] : [],
    msfs_starten: () => '', msfs_stoppen: () => null, msfs_carls: () => null, xplane_starten: () => null, xplane_stoppen: () => null, link_oeffnen: () => null,
    'plugin:event|listen': (a) => { (h[a.event] ||= []).push(a.handler); return ++nr; }, 'plugin:event|unlisten': () => null,
    sprache_status: () => ({ modelle: [], ordner: '' }), ton_geraete: () => [], stimmen_status: () => ({ stimmen: [] }), ablage_liste: () => [], packs_local: () => ({ installed: {}, dir: '' }), app_version: () => '1.0.7-beta', rechner_ram: () => 16, ki_status: () => ({ installiert: false, laeuft: false, version: '', modelle: [] }),
  };
  window.__sende = (e, w) => (h[e] || []).forEach((i) => cb[i]?.({ event: e, id: 1, payload: w }));
  window.__TAURI_INTERNALS__ = { transformCallback: (f) => { const i = ++nr; cb[i] = f; return i; }, unregisterCallback: () => {}, metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } },
    invoke: async (n, a) => { S.ruf.push([n, a || {}]); if (f[n]) return f[n](a || {}); throw new Error('nicht nachgestellt: ' + n); } };
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener: () => {} }; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def seite(x=None, vor="", ua=WIN, groesse=(1500, 950)):
            A = b.new_context(viewport={"width": groesse[0], "height": groesse[1]}, user_agent=ua).new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
            A.add_init_script("if (!sessionStorage.getItem('b119')) { sessionStorage.setItem('b119', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true})); " + vor + " }")
            A.goto(f"http://localhost:{PORT}/?debug&seed=9119"); A.wait_for_timeout(2200); A.evaluate(TAURI, x or {}); return A
        def menue(A):
            A.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); h.zeigen(undefined, { splash: false }); }"); A.wait_for_timeout(1300)
        def hangar(A):
            A.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); h.zeigen(undefined, { splash: false, seite: 'einstellungen' }); }"); A.wait_for_timeout(1300)
            A.evaluate("() => window.__lw.einrichtungAuto()"); A.click(".l-tab:has-text('Mein Platz')"); A.wait_for_timeout(500); A.click(".l-spage:has-text('Mein Hangar')"); A.wait_for_timeout(1300)
        def PILOT(A):
            A.evaluate("""async () => { const L = window.__lw, s = L.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: 'Test' }); await new Promise(r => setTimeout(r, 1000));
              const h = Object.values(s.state.fahrzeuge).find(f => f.kategorie === 'NAH'); await s.call('pilotUebernehmen', h.id); if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); await L.pilotUi.oeffnen(); }""")
            A.wait_for_timeout(2500)
        R = lambda A, n: A.locator(f".hg-reihe:has(.hg-was b:text-is('{n}'))")
        rufe = lambda A, n: [x[1] for x in A.evaluate("() => window.__fake.ruf") if x[0] == n]
        hinw = lambda A: A.locator(".l-hinw").all_inner_texts()
        TAB = "localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ tabletApp: true }));"

        # ---------------- 1) alles da: ruhig, kein Hinweis, Verbindung mit (i) und Umschalter
        A = seite(vor=TAB); hangar(A); t = A.locator(".hg").inner_text(); bild(A, "hangar-bereit")
        check("Alles bereit" in t and "Du kannst losfliegen" in t and A.locator(".hg-alles").count() == 0, "alles da: „Alles bereit“, kein Knopf „Alles einrichten“")
        check(A.locator(".hg-reihe").count() == 7 and "H160" not in t, f"sieben Zeilen, nur Eingebautes ({A.locator('.hg-was b').all_inner_texts()})")
        check("noch in Arbeit" in t, "X-Plane: noch in Arbeit")
        check("in keiner Weise verbunden" in t and "kein Geld" in t, "Satz zu den Herstellern steht da")
        v = R(A, "Verbindung zu MSFS"); check("Bereit" in v.inner_text() and "SimConnect.dll" not in t, "Verbindung bereit, auch ohne SimConnect-Datei")
        v.locator(".hg-i").click(); A.wait_for_timeout(300); i = A.locator(".hg-info").inner_text()
        check("Wofür ist das?" in i and "Warum zwei Wege?" in i and "immer nur einer" in i, "(i) erklärt wofür und warum zwei Wege"); 
        v.locator(".hg-det").click(); A.wait_for_timeout(300); bild(A, "hangar-info")
        check(v.locator(".hg-wahl").all_inner_texts() == ["Automatisch", "Direkt", "SimConnect-Datei"] and v.locator(".hg-wahl.on").inner_text() == "Automatisch", "drei Wege, „Automatisch“ ist gewählt")
        v.locator(".hg-wahl:text-is('SimConnect-Datei')").click(); A.wait_for_timeout(700); t = v.inner_text()
        check("Fehlt noch" in t and "MSFS-SDK" in t and A.locator(".hg-alles").count() == 1, "nur Datei und keine da: „Fehlt noch“ mit Anleitung"); bild(A, "hangar-datei")
        check(len(rufe(A, "msfs_starten")) == 0, "umschalten verbindet nicht von selbst, wenn gar nicht gesucht wird")
        v.locator("button:text-is('Automatisch verbinden')").first.click(); A.wait_for_timeout(700)
        check("Bereit" in v.inner_text() and v.locator(".hg-wahl.on").inner_text() == "Automatisch", "ein Klick: wieder automatisch")
        check("Bereit" in R(A, "PMS50 GTN750").inner_text(), "GTN750 installiert: bereit")
        R(A, "EC135 V5 von Rotorsim").locator("button:text-is('Seite des Herstellers')").click(); A.wait_for_timeout(200)
        check(rufe(A, "link_oeffnen")[-1]["url"].startswith("https://www.rotorsim.de/"), "EC135 fehlt: Seite des Herstellers")
        check(A.evaluate("() => { const e = document.querySelector('.hg'); return e.scrollWidth <= e.clientWidth + 1; }"), "nichts läuft seitlich hinaus")
        A.context.close()

        # ---------------- 2) nichts da: Seiten der Hersteller, ein Klick richtet ein
        A = seite({"h145": False, "gtn": None, "efb": None, "xp": False}, "localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ efbApp: false }));", groesse=(1000, 800)); hangar(A)
        t = A.locator(".hg").inner_text(); bild(A, "hangar-neu")
        for n, u in (("Airbus H145 von HPG", "https://www.hypeperformancegroup.com/"), ("PMS50 GTN750", "https://pms50.com/")):
            check("Nicht installiert" in R(A, n).inner_text(), f"{n}: nicht installiert"); R(A, n).locator("button:text-is('Seite des Herstellers')").click(); A.wait_for_timeout(200)
            check(rufe(A, "link_oeffnen")[-1]["url"].startswith(u), f"{n}: öffnet {u}")
        check("€" not in t and "$" not in t, "keine Preise"); A.context.close()

        # ---------------- 3) H145 wurde aktualisiert, MSFS läuft: Hinweis bleibt bis zum Neustart
        jetzt = int(time.time() * 1000)
        A = seite({"app": False, "link": False, "mission": False, "msfs": jetzt - 3600_000}, TAB); menue(A)
        A.evaluate("() => window.__lw.einrichtungAuto()"); A.wait_for_timeout(700); h = hinw(A); bild(A, "hinweis-menue")
        check(len(h) == 1 and "H145 wurde aktualisiert" in h[0] and "starte MSFS einmal neu" in h[0], f"Hinweis im Hauptmenü ({h})")
        check(A.evaluate("() => window.__fake.app"), "App ist wieder eingebaut")
        A.reload(); A.wait_for_timeout(2200); A.evaluate(TAURI, {"msfs": jetzt - 3600_000}); menue(A); check(len(hinw(A)) == 1, "auch nach dem Neustart von LeitWerk noch da")
        A.locator(".l-hinw button").click(); A.wait_for_timeout(1800); t = A.locator(".hg").inner_text(); bild(A, "hangar-neustart")
        check("MSFS einmal neu starten" in R(A, "Airbus H145 von HPG").inner_text() and "Fast fertig" in t, "Knopf führt in den Hangar, H145 steht auf „MSFS einmal neu starten“")
        A.evaluate("() => { window.__fake.msfs = Date.now() + 2000; }"); A.locator("button:text-is('Neu prüfen')").click(); A.wait_for_timeout(900)
        check("Alles bereit" in A.locator(".hg").inner_text(), "MSFS neu gestartet: alles bereit"); menue(A); check(hinw(A) == [], "Hinweis ist von selbst weg"); A.context.close()

        # ---------------- 4) H145 aktualisiert, MSFS läuft nicht: nur einmal Bescheid, kein Hinweis
        A = seite({"app": False, "link": False}, TAB); menue(A); A.evaluate("() => window.__lw.einrichtungAuto()"); A.wait_for_timeout(500)
        check("Die H145 wurde aktualisiert. LeitWerk ist wieder eingebaut." in A.evaluate("() => document.body.innerText") and hinw(A) == [], "MSFS läuft nicht: einmal Bescheid, kein Dauerhinweis"); A.context.close()

        # ---------------- 5) Einbauen klappt nicht
        A = seite({"efb": None, "efbFehler": "Zugriff verweigert"}); menue(A); A.evaluate("() => window.__lw.einrichtungAuto()"); A.wait_for_timeout(700); h = hinw(A)
        check(len(h) == 1 and "fehlt in MSFS" in h[0] and "nicht geklappt" in h[0], f"Einbauen gescheitert: Hinweis ({h})")
        A.evaluate("() => { window.__fake.efbFehler = ''; }"); A.locator(".l-hinw button").click(); A.wait_for_timeout(1500); A.click(".hg-alles"); A.wait_for_timeout(1200); menue(A)
        check(hinw(A) == [], "nach „Alles einrichten“ ist er weg"); A.context.close()

        # ---------------- 6) Pilotenansicht: MSFS läuft, aber keine Verbindung
        A = seite({"msfs": jetzt - 3600_000}, "localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ auto: true }));")
        PILOT(A)
        P = lambda: A.locator(".pv-hinweis").all_inner_texts()
        check(rufe(A, "msfs_starten")[-1].get("weg") == "auto", "Verbindung wird automatisch gesucht")
        A.evaluate("() => { window.__pilot.flugsim.msWegUm = 0; window.__sende('msfs-status', { zustand: 'wartet', text: 'Warte', dll: null, weg: null }); }"); A.wait_for_timeout(1300); bild(A, "pilot-hinweis")
        check(len(P()) == 1 and "nicht verbunden" in P()[0], f"MSFS läuft ohne Verbindung: Hinweis ({P()})")
        A.evaluate("() => window.__sende('msfs-status', { zustand: 'verbunden', text: 'Mit dem Flugsimulator verbunden', dll: null, weg: 'direkt' })"); A.wait_for_timeout(1300); check(P() == [], "verbunden: Hinweis weg")
        A.evaluate("() => window.__sende('msfs-status', { zustand: 'wartet', text: 'Warte', dll: null, weg: null })"); A.wait_for_timeout(1300)
        check(P() == [], "gerade erst getrennt (MSFS wird beendet): noch kein Hinweis"); A.evaluate("() => { window.__pilot.flugsim.msWegUm = Date.now() - 60000; }"); A.wait_for_timeout(1300)
        A.locator(".pv-hinweis button").click(); A.wait_for_timeout(1500); v = R(A, "Verbindung zu MSFS"); check(v.count() == 1, "Knopf öffnet „Mein Hangar“ im Spiel"); bild(A, "pilot-hangar-spiel")
        v.locator(".hg-det").click(); A.wait_for_timeout(300); n = len(rufe(A, "msfs_starten")); v.locator(".hg-wahl:text-is('Direkt')").click(); A.wait_for_timeout(700)
        r = rufe(A, "msfs_starten"); check(len(r) == n + 1 and r[-1].get("weg") == "direkt", "beim Spielen umgestellt: verbindet gleich neu, nur direkt"); A.context.close()

        # ---------------- 8) Gegenprüfung: was sonst noch schiefgehen konnte
        EC = lambda o, n, v: {"ordner": o, "name": n, "vorschlag": v, "zustand": "original", "aktuell": False, "teile": [], "hinweis": ""}
        A = seite({"efb": None, "ec": [EC("x/a", "EC135 A", True), EC("x/b", "EC135 B", True), EC("x/c", "EC135 C", False)], "msfs": jetzt - 3600_000, "xplane": jetzt - 3600_000}, TAB + "localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ tabletApp: true, efbApp: false }));")
        hangar(A); T = R(A, "Tablet „LeitWerk“ für alle Hubschrauber").first
        T.locator(".hg-det").click(); A.wait_for_timeout(300); T.locator("button:text-is('Einbauen')").last.click(); A.wait_for_timeout(1000)
        check(A.locator(".hg-rot").count() == 0 and "MSFS einmal neu starten" in T.inner_text(), "nur eine Zeile eingebaut: kein Fehler wegen der anderen")
        e = R(A, "EC135 V5 von Rotorsim"); check("2 Teile fehlen noch" in A.locator(".hg-kopf").inner_text(), "zwei vorgeschlagene EC135 sind offen")
        n = A.evaluate("() => window.__lw.hangarOffen()"); check(n == 2, f"Hauptmenü zählt gleich wie der Hangar ({n})")
        e.locator(".hg-det").click(); A.wait_for_timeout(300); e.locator("button:text-is('Nicht einbauen')").last.click(); A.wait_for_timeout(700)
        check("Nicht ausgewählt" in e.inner_text() and "Ein Teil fehlt noch" in A.locator(".hg-kopf").inner_text(), "EC135 B abgewählt, ohne sie erst einzubauen"); bild(A, "hangar-ec135")
        A.click(".hg-alles"); A.wait_for_timeout(1000)
        check([x["zustand"] for x in A.evaluate("() => window.__fake.ec")] == ["umgebaut", "original", "original"], "„Alles einrichten“ lässt die abgewählte in Ruhe")
        check("Hubschrauber neu laden" in e.inner_text(), "EC135: Hubschrauber neu laden")
        A.evaluate("() => { window.__fake.xplane = null; }"); A.locator("button:text-is('Neu prüfen')").click(); A.wait_for_timeout(900); check("Hubschrauber neu laden" not in e.inner_text(), "X-Plane zu: EC135 ist bereit")
        T.locator("button:text-is('Entfernen')").click(); A.wait_for_timeout(900); menue(A); check(hinw(A) == [], f"Tablet absichtlich entfernt: kein Hinweis ({hinw(A)})"); A.context.close()

        # H145 aktualisiert, während LeitWerk offen ist: eine andere Zeile einbauen macht daraus keinen Fehler
        A = seite({"ec": [EC("x/a", "EC135 A", True)]}, TAB); hangar(A); A.evaluate("() => Object.assign(window.__fake, { app: false, link: false })"); A.locator("button:text-is('Neu prüfen')").click(); A.wait_for_timeout(900)
        R(A, "EC135 V5 von Rotorsim").locator("button:text-is('Einbauen')").first.click(); A.wait_for_timeout(1000); menue(A); check(hinw(A) == [], f"nichts versucht: kein „hat nicht geklappt“ ({hinw(A)})")
        A.evaluate("() => window.__lw.einrichtungAuto()"); A.wait_for_timeout(700); check(A.evaluate("() => window.__fake.app && window.__fake.link"), "beim nächsten Prüfen baut LeitWerk beides wieder ein"); A.context.close()

        # X-Plane-Plugin lässt sich nicht einbauen: abwählbar
        A = seite({"xpAktuell": False}); hangar(A); T = R(A, "Tablet „LeitWerk“ für alle Hubschrauber").last
        check("Noch nicht eingebaut" in T.inner_text(), "X-Plane-Plugin fehlt: „Noch nicht eingebaut“"); T.locator(".hg-det").click(); A.wait_for_timeout(300); T.locator("button:text-is('Nicht einbauen')").click(); A.wait_for_timeout(700); menue(A)
        check(hinw(A) == [], "X-Plane-Plugin abgewählt: kein Hinweis"); A.context.close()

        # Einbauen geht nie: abwählen stellt den Hinweis ab
        A = seite({"efb": None, "efbFehler": "Zugriff verweigert"}); hangar(A); T = R(A, "Tablet „LeitWerk“ für alle Hubschrauber").first
        T.locator(".hg-det").click(); A.wait_for_timeout(300); T.locator("button:text-is('Nicht einbauen')").click(); A.wait_for_timeout(700); menue(A); check(hinw(A) == [], "„Nicht einbauen“: Hinweis ist weg"); A.context.close()

        # Neuer Spieler als Pilot: verbindet sich von selbst; Trennen und wieder verbinden; gestörte Verbindung im Hangar
        A = seite({"msfs": jetzt - 3600_000}); PILOT(A)
        check(len(rufe(A, "msfs_starten")) == 1, f"neuer Spieler: Verbindung startet von selbst, einmal ({len(rufe(A, 'msfs_starten'))})")
        A.evaluate("() => { window.__pilot.flugsim.msWegUm = 0; window.__sende('msfs-status', { zustand: 'wartet', text: 'Warte', dll: null, weg: null }); }"); A.wait_for_timeout(1300); A.locator(".pv-hinweis button").click(); A.wait_for_timeout(1500)
        v = R(A, "Verbindung zu MSFS"); check("Nicht verbunden" in v.inner_text() and v.locator("button:text-is('Neu verbinden')").count() == 1 and "Alles bereit" not in A.locator(".hg-kopf").inner_text(), "MSFS läuft ohne Verbindung: Hangar sagt es und hat „Neu verbinden“"); bild(A, "hangar-nicht-verbunden")
        v.locator("button:text-is('Neu verbinden')").click(); A.wait_for_timeout(900); check("Nicht verbunden" not in v.inner_text(), "nach „Neu verbinden“ nicht gleich wieder rot")
        A.evaluate("() => window.__sende('msfs-status', { zustand: 'verbunden', text: 'Mit MSFS verbunden', dll: null, weg: 'direkt' })"); A.wait_for_timeout(500); check("Direkt verbunden" in v.inner_text(), "Hangar zeigt die Verbindung sofort")
        A.evaluate("() => window.__pilot.flugsimTrennen()"); A.wait_for_timeout(300); A.locator("button:text-is('Neu prüfen')").click(); A.wait_for_timeout(900); check("Getrennt" in v.inner_text(), "getrennt: steht im Hangar")
        n = len(rufe(A, "msfs_starten")); v.locator("button:text-is('Verbinden')").click(); A.wait_for_timeout(900); check(len(rufe(A, "msfs_starten")) == n + 1 and "Getrennt" not in v.inner_text(), "„Verbinden“ verbindet wieder"); A.context.close()

        # ---------------- 7) Mac: MSFS gibt es dort nicht, kein Hinweis, kein Umschalter
        A = seite(ua="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"); hangar(A)
        v = R(A, "Verbindung zu MSFS"); check("Nur unter Windows" in v.inner_text() and v.locator(".hg-i").count() == 0, "Mac: „Nur unter Windows“, kein Umschalter"); A.context.close()
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
