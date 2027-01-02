# Hinweis auf die Zusatzpakete (Paul, 02.01.2027): Einsatzfahrzeuge im MSFS brauchen Modelle, die man selbst lädt. Zeile in „Mein Hangar“,
# einmaliger Hinweis beim Fliegen, Namen der Pakete auf den Knöpfen (Programm-Befehle sind nachgestellt).
# Aufruf: python3 beta127test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER"); PORT = 9127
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
  const S = window.__fake = Object.assign({ efb: '0.5.0', mission: true, link: true, app: true, h145: true, gtn: C + '/pms50-gtn750', msfs: null, xplane: null, dll: null, efbFehler: '', xp: true, xpAktuell: true, ec: [], modelle: [], ruf: [] }, X);
  const h = {}; let nr = 0; const cb = {};
  const f = {
    efb_starten: () => 8766, hpg_tablet_link: () => { const neu = !S.link; S.link = true; return neu; },
    gtn_suchen: () => ({ community: S.ohneOrdner ? null : C, paket: S.gtn }), msfs_dll_suchen: () => S.dll, sim_prozesse: () => ({ msfs: S.msfs, xplane: S.xplane }),
    efb_app: (a) => { const ein = a.aktion === 'einbauen'; if (ein && !S.efbFehler) S.efb = '0.5.0'; if (a.aktion === 'entfernen') S.efb = null; return { community: S.ohneOrdner ? null : C, installiert: S.efb, mitgeliefert: '0.5.0', fremd: false, geaendert: ein && !S.efbFehler, fehler: ein ? S.efbFehler : '' }; },
    hpg_tablet_stand: () => ({ h145: S.h145, mission: S.mission, link: S.link, app: S.app, app_aktuell: S.app }),
    hpg_einrichten: () => { S.mission = true; return { paket: C + '/hpg-airbus-h145', mission: 'x' }; }, hpg_suchen: () => ({ paket: null, mission: null }),
    hpg_tablet_app: (a) => { const neu = S.app !== a.an; S.app = a.an; return neu; },
    xplane_plugin: () => S.xp ? { ordner: P, mitgeliefert: true, version: '0.5', aktuell: S.xpAktuell, vorhanden: S.xpAktuell, neu: false, neustart: false, fehler: '' } : { ordner: null, mitgeliefert: true, version: '', aktuell: false, neu: false, neustart: false, fehler: '' },
    ec135_cockpit: (a) => { const z = S.ec.find((x) => x.ordner === a.ordner); if (z && a.aktion === 'einbauen') Object.assign(z, { zustand: 'umgebaut', aktuell: true }); if (z && a.aktion === 'entfernen') Object.assign(z, { zustand: 'original', aktuell: false }); return { xplane: S.xp, meldung: '', fehler: '', flugzeuge: S.ec.map((x) => ({ ...x })) }; },
    hangar_suchen: () => S.h145 ? [{ sim: 'msfs', ordner: C + '/hpg-airbus-h145', paket: 'hpg-airbus-h145', name: 'Airbus H145', hersteller: 'HPG', version: '1.4.2' }] : [],
    msfs_starten: () => '', msfs_stoppen: () => null, msfs_carls: () => null, xplane_starten: () => null, xplane_stoppen: () => null, link_oeffnen: () => null,
    'plugin:event|listen': (a) => { (h[a.event] ||= []).push(a.handler); return ++nr; }, 'plugin:event|unlisten': () => null,
    msfs_props_ordner: (a) => { S.gesucht = a.community; return S.modelle; }, msfs_props_suchen: () => null,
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
            A.add_init_script("if (!sessionStorage.getItem('b127')) { sessionStorage.setItem('b127', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true})); " + vor + " }")
            A.goto(f"http://localhost:{PORT}/?debug&seed=9127"); A.wait_for_timeout(2200); A.evaluate(TAURI, x or {}); return A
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

        DE = ["DE Ambulance 1 DRK White", "DE Emergency Doctor 1", "DE Police Car Sedan", "DE Fire Truck 1"]; WEST = ["30West Ambu Johanniter", "30West Ambu Johanniter lights"]
        kopf = lambda A: A.locator(".hg-kopf").inner_text()

        # ---------------- 1) kein Paket: Zeile sagt es, zählt aber nicht als fehlendes Teil
        A = seite(vor=TAB); hangar(A); z = R(A, "Einsatzfahrzeuge"); t = z.inner_text(); bild(A, "paket-fehlt")
        check("Paket fehlt" in t and "kostenlosen Zusatzpaket" in t and "nur ein einzelnes Fahrzeug" in t and all(x in t for x in ("RTW", "NEF", "Polizei", "Feuerwehr")), f"kein Paket: steht in der Zeile ({t!r})")
        check("Alles bereit" in kopf(A) and A.locator(".hg-alles").count() == 0, "LeitWerk selbst ist trotzdem bereit, kein „Alles einrichten“")
        z.locator("button:text-is('So geht’s')").click(); A.wait_for_timeout(300); t = z.inner_text(); bild(A, "paket-anleitung")
        check("1. Paket herunterladen" in t and "Community-Ordner" in t and "3. MSFS neu starten" in t and "C:/MSFS/Community" in t, "„So geht’s“: drei Schritte und der eigene Ordner")
        check("H145 Action Pack Vehicles DE (empfohlen)" in t and "30West HEMS Objects (zusätzlich)" in t and t.count("Nicht gefunden") == 2, "beide Pakete mit Namen, empfohlen und zusätzlich")
        check(z.locator("button:text-is('So geht’s')").count() == 0, "aufgeklappt: Knopf ist weg")
        for i, u in enumerate(("https://flightsim.to/addon/42133/", "https://flightsim.to/addon/69699/")):
            z.locator("button:text-is('Herunterladen')").nth(i).click(); A.wait_for_timeout(400); check(rufe(A, "link_oeffnen")[-1]["url"].startswith(u), f"Herunterladen öffnet {u}")
        check(A.evaluate("() => { const e = document.querySelector('.hg'); return e.scrollWidth <= e.clientWidth + 1; }"), "nichts läuft seitlich hinaus")
        # Paket kommt dazu, „Neu prüfen“
        A.evaluate("(m) => { window.__fake.modelle = m; }", DE); A.click("button:text-is('Neu prüfen')"); A.wait_for_timeout(900); t = z.inner_text(); bild(A, "paket-da")
        check("Bereit" in t and "Paket fehlt" not in t and t.count("Gefunden") - t.count("Gefundener") == 1 and t.count("Nicht gefunden") == 1, "empfohlenes Paket allein: bereit, auch der KTW")
        A.evaluate("(m) => { window.__fake.modelle = m; }", WEST); A.click("button:text-is('Neu prüfen')"); A.wait_for_timeout(900); t = z.inner_text()
        check("Nicht vollständig" in t and "Noch ohne Modell: NEF, Polizei, Feuerwehr" in t, "nur das zweite Paket (das erste wieder weg): sagt, was fehlt")
        z.locator("button:text-is('Ausschalten')").click(); A.wait_for_timeout(600); check("Ausgeschaltet" in z.inner_text() and z.locator("button:text-is('So geht’s')").count() == 0, "ausgeschaltet: kein Hinweis mehr"); A.context.close()
        # MSFS läuft, während das Paket dazukommt: erst nach einem Neustart bereit
        A = seite({"msfs": int(time.time() * 1000) - 3600_000}, TAB); hangar(A); z = R(A, "Einsatzfahrzeuge"); A.evaluate("(m) => { window.__fake.modelle = m; }", DE); A.click("button:text-is('Neu prüfen')"); A.wait_for_timeout(900)
        check("MSFS einmal neu starten" in z.inner_text() and "Fast fertig" in kopf(A), "bei laufendem MSFS dazugekommen: „MSFS einmal neu starten“"); menue(A); check(hinw(A) == [], "kein falscher Hinweis im Hauptmenü"); hangar(A)
        A.evaluate("() => { window.__fake.msfs = Date.now() + 2000; }"); A.click("button:text-is('Neu prüfen')"); A.wait_for_timeout(900); check("Bereit" in z.inner_text() and "Alles bereit" in kopf(A), "neu gestartet: bereit"); A.context.close()
        # alles in einem Zug gemacht, erst nach dem Neustart nachgesehen: kein falsches „neu starten“ (MSFS 2020 meldet keine Liste)
        A = seite({"msfs": int(time.time() * 1000) - 3600_000}, TAB); hangar(A); z = R(A, "Einsatzfahrzeuge"); A.evaluate("(m) => { window.__fake.modelle = m; window.__fake.msfs = Date.now() + 50; }", DE); A.wait_for_timeout(300); A.click("button:text-is('Neu prüfen')"); A.wait_for_timeout(900)
        check("Bereit" in z.inner_text() and "neu starten" not in z.inner_text().split("Im MSFS zeigen")[0], "erst nach dem Neustart nachgesehen: gleich bereit"); A.context.close()
        # wieder ansehen genügt, „Neu prüfen“ muss man nicht kennen
        A = seite(vor=TAB); hangar(A); A.evaluate("(m) => { window.__fake.modelle = m; }", DE); menue(A); A.wait_for_timeout(10200); hangar(A); A.wait_for_timeout(500)
        check("Bereit" in R(A, "Einsatzfahrzeuge").inner_text(), "Hangar später wieder geöffnet: sieht selbst nach"); A.context.close()
        # Community-Ordner gewechselt und MSFS nicht gefunden
        A = seite(ua=WIN); A.evaluate("() => { window.__fake.h145 = false; }"); hangar(A); check(R(A, "Einsatzfahrzeuge").count() == 1, "auch ohne H145"); A.context.close()

        # ---------------- 2) Pilotenansicht: einmaliger Hinweis, erst wenn der MSFS Zeit hatte
        P = lambda A: [x for x in A.locator(".pv-hinweis").all_inner_texts() if "Zusatzpaket" in x]
        SPAETER = "() => { window.__pilot.msfsProps.gesuchtUm = Date.now() - 21000; }"
        def fliegen(x=None, vor=""):
            A = seite(x or {}, "localStorage.setItem('leitwerk.pilot.msfs', JSON.stringify({ auto: true, community: 'E:/Mein/Community' }));" + vor); PILOT(A)
            A.evaluate("() => window.__sende('msfs-status', { zustand: 'verbunden', text: 'Mit dem Flugsimulator verbunden', dll: null, weg: 'direkt' })"); A.wait_for_timeout(1500); return A
        A = fliegen(); check(P(A) == [], "gleich nach dem Verbinden: noch nichts"); check(A.evaluate("() => window.__fake.gesucht") == "E:/Mein/Community", "sucht im selbst gewählten Ordner")
        A.evaluate(SPAETER); A.wait_for_timeout(1300); bild(A, "paket-hinweis"); check(len(P(A)) == 1, f"nach 20 s: Hinweis ({P(A)})")
        A.locator(".pv-hinweis button:text-is('So geht’s')").click(); A.wait_for_timeout(1500); z = R(A, "Einsatzfahrzeuge"); bild(A, "paket-hangar-spiel")
        check(z.count() == 1 and "1. Paket herunterladen" in z.inner_text(), "„So geht’s“ öffnet den Hangar mit der Anleitung")
        y = A.evaluate("() => { const z = document.querySelector('.hg-reihe[data-zeile=\"msfs:fahrzeuge\"]').getBoundingClientRect(); return [z.top, innerHeight]; }"); check(0 < y[0] < y[1] * .6, f"… und die Zeile ist im Bild ({y})")
        A.keyboard.press("Escape"); A.wait_for_timeout(1300); check(P(A) == [], "angesehen: kommt nicht wieder"); A.context.close()
        A = fliegen(); A.evaluate(SPAETER); A.wait_for_timeout(1300); A.locator(".pv-hinweis button[aria-label='Hinweis schließen']").click(); A.wait_for_timeout(500); check(P(A) == [], "schließen: weg")
        check(A.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.pilot.msfsExtra')).paketHinweis") is True, "und bleibt weg"); A.context.close()
        # Cockpit-Menü sagt dasselbe wie Hangar und Hinweis, auch wenn nur die H145 einen RTW mitbringt
        COCKPIT = "() => window.__pilot.daten().cockpit.find(x => x.k === 'msfsprops')"
        A = fliegen({"modelle": ["Airbus H145 Ambulance"]}); A.evaluate(SPAETER); A.wait_for_timeout(1300); c = A.evaluate(COCKPIT)
        check(len(P(A)) == 1 and c["z"] == "Paket fehlt" and "Noch keine Fahrzeuge aus einem Paket" in c["d"] and "1. Paket herunterladen" in c["d"], f"nur der RTW der H145: Hinweis und Cockpit-Menü gleich ({c['z']})"); A.context.close()
        # verbunden, Community-Ordner unbekannt: die Anleitung ist trotzdem da
        A = fliegen({"ohneOrdner": True}); A.evaluate(SPAETER); A.wait_for_timeout(1300); A.locator(".pv-hinweis button:text-is('So geht’s')").click(); A.wait_for_timeout(1800); z = R(A, "Einsatzfahrzeuge")
        check(z.count() == 1 and "nicht gefunden" in z.inner_text() and z.locator("button:text-is('Community-Ordner wählen …')").count() == 1, "Ordner unbekannt: Anleitung und „Community-Ordner wählen“"); A.context.close()
        # MSFS 2024 meldet seine Modelle, das zweite Paket kennt er noch nicht (oder es liegt bei der anderen Version)
        A = fliegen({"modelle": DE + WEST}); A.evaluate("(m) => window.__sende('msfs-props-liste', [m, ''])", WEST); A.evaluate(SPAETER); A.wait_for_timeout(1300); c = A.evaluate(COCKPIT)
        check(c["z"] == "MSFS einmal neu starten" and "anderen MSFS-Version" in c["d"] and P(A) == [], f"Paket da, MSFS kennt es nicht: sagt es ({c['z']})")
        A.evaluate("(m) => window.__sende('msfs-props-liste', [m, ''])", DE + WEST); A.wait_for_timeout(1300); check(A.evaluate(COCKPIT)["z"] == "bereit", "MSFS meldet beide: bereit"); A.context.close()
        # Der Simulator meldet die Modelle, dann ist das Paket weg und der MSFS neu verbunden
        A = fliegen({"modelle": DE}); A.evaluate("(m) => window.__sende('msfs-props-liste', [m, ''])", DE); A.evaluate("() => { window.__fake.modelle = []; }"); n = len(rufe(A, "msfs_props_ordner"))
        A.evaluate("() => window.__sende('msfs-props-neu', null)"); A.wait_for_timeout(2500); check(A.evaluate("() => window.__pilot.msfsProps.titel") == [], "neu verbunden ohne Paket: alte Modelle sind weg")
        check(len(rufe(A, "msfs_props_ordner")) == n + 1, "einmal verbunden, einmal gesucht"); A.context.close()
        A = fliegen({"modelle": DE}); A.evaluate(SPAETER); A.wait_for_timeout(1300); check(P(A) == [], "Paket da: kein Hinweis"); A.context.close()
        A = fliegen(); A.evaluate("(m) => window.__sende('msfs-props-liste', [m, ''])", DE); A.evaluate(SPAETER); A.wait_for_timeout(1300); check(P(A) == [], "der MSFS meldet die Modelle selbst: kein Hinweis"); A.context.close()
        A = fliegen(vor="localStorage.setItem('leitwerk.pilot.msfsExtra', JSON.stringify({ props: false }));"); A.evaluate(SPAETER); A.wait_for_timeout(1300); check(P(A) == [], "Fahrzeuge ausgeschaltet: kein Hinweis"); A.context.close()
        check(not logs, f"keine Seitenfehler ({logs[:3]})"); b.close()
finally:
    srv.terminate()
print("FEHLER gesamt:", fails); sys.exit(1 if fails else 0)
