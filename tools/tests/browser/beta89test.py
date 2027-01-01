# 1.0.4-beta (Paul 22.12.2026): Einführung überarbeitet, Hangar für Piloten, Tastenfehler.
# - „Weiter“ gesperrt, bis der Schritt fertig ist (auch die Schrittleiste); „Ich habe beides gehört“ verschwindet.
# - Sprechtasten wirken nicht im Hauptmenü und nicht, während man in ein Feld schreibt (Leitsymptom beim Buchen).
# - Mein Hangar: je Sache eine Zeile mit einem Stand (mehr dazu in beta119test), „Alles einrichten“ (Programm-Befehle sind nachgestellt).
# Aufruf: python3 beta89test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER")
# LW_TEIL=1|2|3: nur ein Teil (die Teile sind unabhängig und können gleichzeitig laufen)
TEILE = [int(x) for x in os.environ.get("LW_TEIL", "1,2,3").split(",")]; PORT = 8992 + TEILE[0]
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def bild(A, n):
    if BILDER: A.screenshot(path=os.path.join(BILDER, n + ".png"))

Z = """() => { const f = document.querySelector('.ez-fenster'); if (!f) return null; const t = (s) => (f.querySelector(s) || {}).innerText || '';
  return { titel: t('#ez-titel'), nr: t('.ez-nr'), fehlt: t('.ez-fehlt'), trotzdem: t('.ez-trotzdem'), zu: f.querySelector('.ez-weiter').getAttribute('aria-disabled') === 'true',
    text: f.querySelector('.ez-inhalt').innerText }; }"""

# Programm nachstellen: MSFS mit H145 und H160, X-Plane mit EC135; alles noch nicht eingebaut
TAURI = r"""() => {
  const C = 'C:/MSFS/Community', X = 'D:/X-Plane 12';
  const S = window.__fake = { efb: null, mission: false, link: true, app: false, xp: false, ec: false, modelle: [], ruf: [] };
  const ec = () => ({ xplane: true, meldung: '', fehler: '', flugzeuge: [{ ordner: X + '/Aircraft/EC135 V5', name: 'EC135 V5', zustand: S.ec ? 'eingebaut' : 'original', teile: S.ec ? ['MFD', 'Tablet', 'Funkgerät'] : [], hinweis: '', aktuell: S.ec, vorschlag: true }] });
  const f = {
    sim_prozesse: () => ({ msfs: null, xplane: null }), efb_starten: () => 8766, hpg_tablet_link: () => false,
    gtn_suchen: () => ({ community: C, paket: null }), msfs_dll_suchen: () => 'C:/MSFS 2024 SDK/SimConnect.dll',
    efb_app: (a) => { if (a.aktion === 'einbauen') S.efb = '0.5.0'; return { community: C, installiert: S.efb, mitgeliefert: '0.5.0', fremd: false, geaendert: a.aktion === 'einbauen', fehler: '' }; },
    hpg_tablet_stand: () => ({ h145: true, mission: S.mission, link: S.link, app: S.app, app_aktuell: S.app }),
    hpg_einrichten: () => { S.mission = true; return { paket: C + '/hpg-airbus-h145', mission: 'x' }; }, hpg_suchen: () => ({ paket: C + '/hpg-airbus-h145', mission: null }),
    hpg_tablet_app: (a) => { S.app = a.an; return true; },
    xplane_plugin: (a) => { if (a.einbauen) S.xp = true; return { ordner: X, mitgeliefert: true, version: S.xp ? '0.5' : '', aktuell: S.xp, neu: false, neustart: false, fehler: '' }; },
    ec135_cockpit: (a) => { if (a.aktion === 'einbauen') S.ec = true; return ec(); },
    hangar_suchen: () => [
      { sim: 'msfs', ordner: C + '/hpg-airbus-h145', paket: 'hpg-airbus-h145', name: 'Airbus H145', hersteller: 'HPG', version: '1.4.2' },
      { sim: 'msfs', ordner: C + '/heli-x', paket: 'heli-x', name: 'Testhubschrauber', hersteller: 'Beispiel', version: '1.0' },
      { sim: 'xplane', ordner: X + '/Aircraft/EC135 V5', paket: 'EC135 V5', name: 'EC135 V5', hersteller: 'Rotorsim', version: '5.0' }],
    ki_status: () => ({ installiert: true, laeuft: true, version: '0.9', modelle: S.modelle }), rechner_ram: () => 16,
    sprache_status: () => ({ modelle: [], ordner: '' }), ton_geraete: () => [], stimmen_status: () => ({ stimmen: [] }), ablage_liste: () => [], packs_local: () => ({ installed: {}, dir: '' }), app_version: () => '1.0.4-beta',
  };
  window.__TAURI_INTERNALS__ = { transformCallback: () => 1, metadata: { currentWindow: { label: 'main' }, currentWebview: { label: 'main' } },
    invoke: async (n, a) => { S.ruf.push(n); if (f[n]) return f[n](a || {}); throw new Error('nicht nachgestellt: ' + n); } }; }"""

ZAEHLER = """() => { window.__auf = 0; const m = navigator.mediaDevices; const alt = m.getUserMedia.bind(m); m.getUserMedia = (c) => { window.__auf++; return alt(c); }; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        def seite(url="?debug&seed=8993&einf"):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}); ctx.grant_permissions(["microphone"], origin=f"http://localhost:{PORT}")
            A = ctx.new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
            A.add_init_script("if (!sessionStorage.getItem('b89')) { sessionStorage.setItem('b89', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true})); }")
            A.goto(f"http://localhost:{PORT}/{url}"); A.wait_for_timeout(2500); return A
        def menue(A):
            A.evaluate("() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); h.zeigen(undefined, { splash: false }); }"); A.wait_for_timeout(1300)
        def weiter(A): A.click(".ez-weiter", force=True); A.wait_for_timeout(600); return A.evaluate(Z)
        def druck(A, t, warte=500): A.click(f".ez-fenster button:has-text('{t}')"); A.wait_for_timeout(warte)

        # ---------------- 1) Disponent: Sperre Schritt für Schritt
        if 1 in TEILE:
            A = seite(); A.evaluate(ZAEHLER); menue(A)
            A.locator("button.l-nav").nth(0).click(); A.wait_for_timeout(900)
            z = weiter(A)
            check(z["titel"] == "Hören und Sprechen" and z["zu"] and "beides gehört" in z["fehlt"], f"Hören und Sprechen in einem Schritt, „Weiter“ gesperrt ({z['fehlt']})")
            check("Wie hörst und sprichst du" not in z["text"] and "Empfohlen: an" in z["text"], "ohne „Wie hörst und sprichst du?“, Stimme mit „Empfohlen: an“")
            bild(A, "dispo-hoeren")
            check(weiter(A)["titel"] == "Hören und Sprechen", "Klick auf gesperrtes „Weiter“ bleibt im Schritt")
            A.locator(".ez-leiste button").nth(5).click(force=True); A.wait_for_timeout(400)
            check(A.evaluate(Z)["titel"] == "Hören und Sprechen", "Schrittleiste: nicht vorspringen")
            druck(A, "Ich habe beides gehört")
            check(A.locator(".ez-fenster button:has-text('Ich habe beides gehört')").count() == 0, "„Ich habe beides gehört“ verschwindet nach dem Klick")
            z = A.evaluate(Z); check(z["zu"] and "Mikrofon" in z["fehlt"], f"dann fehlt das Mikrofon ({z['fehlt']})")
            druck(A, "Testen – 4 Sekunden", 6000)
            check(not A.evaluate(Z)["zu"], "Mikrofon erkannt → „Weiter“ frei")
            z = weiter(A); zt = A.locator(".ez-fenster .l-srow:has-text('Notruf klingelt')")
            check(z["titel"] == "Klingeln und Alarmtöne" and not z["zu"] and A.locator(".ez-fenster select").count() == 7, "Töne: sieben Ereignisse wählbar, nicht gesperrt"); bild(A, "dispo-toene")
            alt = zt.locator("select").input_value(); neu = [o for o in zt.locator("option").all_inner_texts() if o != alt and "aus" not in o][0]
            zt.locator("select").select_option(neu); A.wait_for_timeout(400); zt.locator("button[aria-label='Probehören']").click(); A.wait_for_timeout(400)
            check(zt.locator("select").input_value() == neu and A.evaluate("() => window.__lw.hauptmenue.offen()"), f"Ton umgestellt und probegehört ({alt} → {neu})")
            weiter(A); A.click(".ez-fuss button:has-text('Zurück')"); A.wait_for_timeout(500); check(zt.locator("select").input_value() == neu, "Ton bleibt gemerkt")
            z = weiter(A); check(z["titel"] == "Sprechtasten" and z["zu"], "Sprechtasten: gesperrt, bis eine erkannt ist")
            vor = A.evaluate("() => window.__auf")
            A.keyboard.down("F9"); A.wait_for_timeout(700); A.keyboard.up("F9"); A.keyboard.down("F4"); A.wait_for_timeout(700); A.keyboard.up("F4"); A.wait_for_timeout(300)
            check(A.evaluate("() => window.__auf") == vor, "Sprech- und Funktaste nehmen im Menü nichts auf")
            druck(A, "Jetzt eine Sprechtaste drücken", 300)
            taste = A.evaluate("() => window.__lw.funkTest.sprachPrefs().taste"); A.keyboard.press(taste); A.wait_for_timeout(600)
            check(not A.evaluate(Z)["zu"], f"Sprechtaste {taste} erkannt → „Weiter“ frei")
            z = weiter(A); check(z["titel"] == "Wer spielt die Anrufer?", "KI-Schritt")
            druck(A, "Gemini (Cloud)", 800); z = A.evaluate(Z)
            check(z["zu"] and "Schlüssel" in z["fehlt"] and "1. Seite von Google öffnen" in z["text"] and "Rückfall" in z["text"].replace("RÜCKFALL", "Rückfall"), f"Gemini: Schritte erklärt, gesperrt ohne Schlüssel, Rückfall dabei ({z['fehlt']})")
            bild(A, "dispo-ki"); druck(A, "Lokal (Ollama)", 600)
            z = weiter(A); check(z["titel"] == "Eigene Dateien" and "Kennungen" in z["text"] and A.locator(".ez-fenster button:has-text('Beispieldatei herunterladen')").count() == 3, "Eigene Dateien: drei Dateien, je mit Beispieldatei")
            bild(A, "dispo-dateien")
            for n in range(6):
                z = weiter(A); A.wait_for_timeout(300); bild(A, f"dispo-{n + 6}")
                if z["titel"] in ("Einen Notruf annehmen", "Mit den Fahrzeugen funken"): check("Oder schreiben" in z["text"], f"„{z['titel']}“: sprechen oder schreiben erklärt")
                if z["titel"] == "Fahrzeuge alarmieren":
                    r = A.evaluate("() => { const i = document.querySelector('.ez-bild img'); return [i.naturalWidth, i.naturalHeight, document.querySelectorAll('.ez-punkte li').length]; }")
                    check(r[0] > 1.8 * r[1] > 0 and r[2] == 4, f"Alarmieren: breites Bild mit vier Nummern ({r})")
            check(z["titel"].startswith("Fertig") and "Probeton gehört" in z["text"] and "Eigene Dateien" in z["text"], "Übersicht am Ende")
            check("probeanruf" not in " ".join(A.locator(".ez-leiste").all_inner_texts()).lower(), "kein Probeanruf mehr")
            druck(A, "Ansehen", 500); check(A.evaluate(Z)["titel"] == "Hören und Sprechen", "Übersicht: Ansehen springt zum Schritt")
            check(A.locator(".ez-fenster button:has-text('Ich habe beides gehört')").count() == 0, "Knopf bleibt weg, solange die Einführung offen ist")
            A.click(".ez-beenden"); A.wait_for_timeout(500); check(A.evaluate(Z) is None, "Beenden geht jederzeit")
            A.evaluate("() => window.__lw.setzePers({ einfDispo: false })"); A.locator("button.l-nav").nth(1).click(); A.wait_for_timeout(900); weiter(A)
            check(A.locator(".ez-fenster button:has-text('Ich habe beides gehört')").count() == 1, "neu geöffnet: Knopf ist wieder da")
            # Stimme aus: Mikrofon und Tasten nicht nötig
            A.evaluate("() => localStorage.removeItem('lw.einrichten')"); A.click(".ez-fenster .l-srow:has-text('Mit der Stimme sprechen') .l-tog"); A.wait_for_timeout(500)
            druck(A, "Ich habe beides gehört"); check(not A.evaluate(Z)["zu"], "Stimme aus: kein Mikrofontest nötig")
            weiter(A); check(not weiter(A)["zu"], "Stimme aus: keine Sprechtaste nötig")
            A.context.close()

        # ---------------- 2) Pilot mit Hangar (Programm nachgestellt)
        if 2 in TEILE:
            A = seite(); A.evaluate(TAURI); menue(A)
            A.evaluate("() => localStorage.setItem('lw.einrichten', JSON.stringify({ hoeren: window.__lw.funkTest.sprachPrefs().geraetStimmen, mikro: window.__lw.funkTest.sprachPrefs().mikro, tastenPilot: true }))")
            A.locator("button.l-nav").nth(2).click(); A.wait_for_timeout(900)
            z = weiter(A); check(z["zu"] and "Spracherkennung" in z["fehlt"], f"Pilot, im Programm: Spracherkennung muss geladen sein ({z['fehlt']})")
            A.click(".ez-fenster .l-srow:has-text('Mit der Stimme sprechen') .l-tog"); A.wait_for_timeout(500)
            z = weiter(A); check(z["titel"] == "Dein Alarmton" and A.locator(".ez-fenster select").count() == 2 and "Hinzufügen" in z["text"], "Pilot: Alarmton wählbar, eigener Ton möglich"); bild(A, "pilot-toene"); weiter(A)
            z = weiter(A); A.wait_for_timeout(1500); z = A.evaluate(Z)
            check(z["titel"] == "Mein Hangar" and all(x in z["text"] for x in ("Airbus H145 von HPG", "Auch gefunden: Testhubschrauber", "EC135 V5 von Rotorsim")), "Hangar erkennt drei Hubschrauber")
            reihe = lambda n: A.locator(f".hg-reihe:has(.hg-was b:text-is('{n}'))")
            check("Noch nicht eingebaut" in reihe("Airbus H145 von HPG").inner_text() and "wünschen" in z["text"], "H145: ein Stand, Wunsch-Knopf da")
            reihe("Airbus H145 von HPG").locator(".hg-det").click(); A.wait_for_timeout(400); t = reihe("Airbus H145 von HPG").inner_text()
            check(all(x in t for x in ("CARLS", "Tablet der H145", "Mission")), "H145, Details: Tablet, Mission, CARLS")
            check(z["zu"] and "fehlen noch" in z["fehlt"] and z["trotzdem"] == "Später machen", f"Hangar sperrt, „Später machen“ möglich ({z['fehlt']})")
            bild(A, "pilot-hangar")
            A.click(".hg-alles"); A.wait_for_timeout(2500); z = A.evaluate(Z)
            st = A.evaluate("() => { const f = window.__fake; return [f.efb, f.mission, f.app, f.xp, f.ec]; }")
            check(st == ["0.5.0", True, True, True, True], f"„Alles einrichten“ baut alle Teile ein ({st})")
            check(not z["zu"] and "Alles bereit" in z["text"], "danach ist „Weiter“ frei"); bild(A, "pilot-hangar-fertig")
            for n in range(6): z = weiter(A); bild(A, f"pilot-{n + 5}")
            check(z["titel"].startswith("Fertig") and "alles eingebaut" in z["text"], "Pilot: Übersicht mit Hangar")
            check("Mit Freunden" in A.inner_text(".ez-weiter"), "der Knopf sagt, was als Nächstes kommt"); bild(A, "pilot-ende")
            A.click(".ez-weiter"); A.wait_for_timeout(700); check("freunden" in A.inner_text(".ez-art").lower(), "gleich danach: „Mit Freunden spielen“ (01.01.2027)"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            # Anrufer-KI im Programm: lokales Modell empfohlen, nicht Pflicht
            A.evaluate("() => window.__lw.setzePers({ einfDispo: false })"); A.locator("button.l-nav").nth(0).click(); A.wait_for_timeout(900); weiter(A); weiter(A); weiter(A); z = weiter(A); A.wait_for_timeout(600); z = A.evaluate(Z)
            check(z["zu"] and z["trotzdem"] == "Ohne lokale KI weiter", f"lokale KI: Hinweis, aber keine Pflicht ({z['fehlt']})"); bild(A, "dispo-ki-lokal")
            A.click(".ez-trotzdem"); A.wait_for_timeout(500); check(A.evaluate(Z)["titel"] == "Eigene Dateien", "ohne lokale KI weiter")
            A.context.close()

        # ---------------- 3) Tippen: Leitsymptom beim Buchen löst nichts aus
        if 3 in TEILE:
            A = seite("?debug&seed=8987")
            A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
            A.evaluate("""async () => { const L = window.__lw, s = L.sim; const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: 'Test' }); await new Promise(r => setTimeout(r, 1200));
              const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
              const h = Object.values(s.state.fahrzeuge).find(f => f.funkrufname === '99/002') || Object.values(s.state.fahrzeuge).find(f => f.kategorie === 'NAH'); await s.call('pilotUebernehmen', h.id); s.pilotTestGebiet(h.id); if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false);
              await L.pilotUi.oeffnen(); window.__heli = h.id; await s.call('pilotTestEinsatz', h.id, 'normal'); await s.call('pilotStatus', h.id, 'alarmiert'); await s.call('pilotStatus', h.id, 'zumBO');
              const f = s.state.fahrzeuge[h.id], e = s.einsatz(f.einsatzId); f.lat = e.adresse.lat; f.lon = e.adresse.lon; await s.call('pilotStatus', h.id, 'amBO'); }""")
            A.evaluate("() => window.__lw.setzePers({ buchenSelbst: true })")
            A.wait_for_timeout(2500); A.evaluate(ZAEHLER)
            feld = "input[placeholder^='Symptom']:visible"
            A.locator("button:visible", has_text="Zielort buchen").first.click(); A.wait_for_timeout(600)
            for _ in range(4):
                if A.locator(feld).count(): break
                A.locator(".pvn-o:visible", has_text="Erwachs").or_(A.locator(".pvn-o:visible").first).first.click(); A.wait_for_timeout(600)
            vor = A.evaluate("() => [window.__lw.sim.state.fahrzeuge[window.__heli].phase, window.__auf]")
            A.locator(feld).first.click(); A.keyboard.type("fieber rr 12 krampf", delay=110)
            A.wait_for_timeout(300)
            wert = A.locator(feld).first.input_value() if A.locator(feld).count() else None
            nach = A.evaluate("() => [window.__lw.sim.state.fahrzeuge[window.__heli].phase, window.__auf]")
            check(wert == "fieber rr 12 krampf", f"Leitsymptom: jeder Buchstabe kommt an ({wert!r})")
            check(vor == nach, f"dabei weder Status noch Funk ausgelöst ({vor} → {nach})")
            A.context.close()
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
