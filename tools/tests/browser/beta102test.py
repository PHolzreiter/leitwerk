# Spielertest 30.12.2026, Gruppe G3: Einstellungen, eigene Dateien, Sicherung (K2-1, F3-1, K2-2, K2-3, E2-4, K2-5)
#  1) Einstellungen der Simulation gelten nach einem Neustart weiter und gehen beim nächsten Ändern nicht verloren.
#  2) Eine fehlerhafte Notruf-Datei wird abgelehnt; steht schon eine auf der Platte, startet LeitWerk trotzdem und sagt Bescheid.
#     Eine unlesbare Speicherdatei wird vor dem Weiterspielen kopiert.
#  3) Geladener Spielstand: Änderungen im Spiel nur dort, Änderungen im Hauptmenü in den eigenen Daten.
#  4) Automatische Sicherung auch, wenn es nur Krankentransporte gibt.
#  5) Eine gute Sicherung geht nie an ein leeres oder kaum begonnenes Spiel verloren: Daueraufträge allein zählen nicht, im
#     Hauptmenü wird nicht gesichert, sonst kommt das alte Spiel als eigene Datei „Vorheriges Spiel – …“ in die Liste. Der Code des
#     Hosts bleibt in der Sicherung.
#  6) Dasselbe Spiel noch einmal laden oder ihm noch einmal beitreten: Nichts Gespieltes geht verloren. Geänderte Leitstelle in
#     einem Spielstand ohne Einsätze bleibt erhalten. Nach einem Host-Wechsel gibt es die Daueraufträge nicht doppelt (echtes Relay).
#  7) Spielstände nur ansehen ersetzt nichts. Wer allein weiterspielt und dann wieder beitritt, behält das allein Gespielte.
#  8) Es bleiben die 10 neuesten selbst angelegten Dateien, andere werden nie gelöscht. Geht das Ablegen nicht, bleibt die Sicherung,
#     und vor einem Update wird nachgefragt. Importierte Dateien zählen nicht als selbst angelegt.
#  9) Zwei Spiele abwechselnd oder immer wieder von Hand gespeicherte Spiele füllen die Liste nicht: Ein drittes Spiel bleibt.
# Aufruf: python3 beta102test.py <arbeitsordner> <web-build>
import copy, json, os, re, signal, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; HAELFTE = 2 if os.environ.get('LW_HAELFTE') == '2' else 1   # beta106test spielt die zweite Hälfte (sonst dauert es zu lange)
PORT = 9003 if HAELFTE == 1 else 9023; PORT_RELAY = PORT + 100
RELAY = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "relay"))
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
os.makedirs(S, exist_ok=True)
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def datei(name, text):
    p = os.path.join(S, name)
    with open(p, "w", encoding="utf-8") as f: f.write(text)
    return p
INIT = """(() => { localStorage.setItem('leitwerk.relayUrl', 'ws://127.0.0.1:%d'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ einfuehrung: true, statistikHinweis: true }));
  const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 60000 ? 2000 : ms, ...a); })()""" % PORT_RELAY   # Autosicherung im Test alle 2 s
PLATTE = "() => JSON.parse(localStorage.getItem('leitwerk.leitstelle') || 'null')"
AUTO = "() => { const t = localStorage.getItem('leitwerk.autosave') || Object.entries(localStorage).find(([k, v]) => /autosave/i.test(k) && v.startsWith('{'))?.[1]; if (!t) return null; const d = JSON.parse(t); return { e: d.state.einsaetze.length, kt: (d.state.kt || []).length, info: d.info, tol: d.store.einstellungen?.toleranzMin ?? null, namen: (d.store.namen || []).length }; }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def seite(name, init=INIT):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True)
            ctx.route("https://tickets.leitwerk.workers.dev/**", lambda r: r.abort())
            pg = ctx.new_page(); pg.set_default_timeout(8000); pg.on("pageerror", lambda e: logs.append(f"{name}: {e}")); pg.add_init_script(init)
            return pg
        def start_weg(pg):   # Startbild „beliebige Taste drücken“
            for _ in range(20):
                if not pg.locator(".l-splash").count(): break
                pg.evaluate("() => document.querySelector('.l-splash')?.click()"); pg.wait_for_timeout(300)
            pg.wait_for_timeout(500)
        def oeffnen(pg, bereit=True):
            pg.goto(f"http://localhost:{PORT}/?debug&seed=9003&start")
            if bereit:
                pg.wait_for_selector(".hm-wurzel button.l-nav", timeout=15000); start_weg(pg)
        def nav(pg, text): pg.click(f"button.l-nav:has-text('{text}')"); pg.wait_for_timeout(700)
        def seg(pg, text): pg.click(f"button.l-seg:has-text('{text}')"); pg.wait_for_timeout(450)
        def an(pg, text): return "on" in pg.get_attribute(f"button.l-seg:has-text('{text}')", "class").split()
        def dateien(pg, reiter):
            pg.click(".l-tab:has-text('Eigene Dateien')"); pg.wait_for_timeout(500); pg.click(f".l-spage:has-text('{reiter}')"); pg.wait_for_timeout(600)
        def hoch(pg, pfad, warte=1200):
            with pg.expect_file_chooser() as fc: pg.click("button:has-text('Datei wählen')")
            fc.value.set_files(pfad); pg.wait_for_timeout(warte)
        def text(pg, wo=".hm-wurzel"): return pg.evaluate("(w) => document.querySelector(w)?.innerText ?? ''", wo)
        def st(pg, js): return pg.evaluate(f"() => {{ const L = window.__lw, s = L.store; return {js}; }}")
        def zum_menue(pg):
            pg.keyboard.press("Escape"); pg.wait_for_selector(".smw-wurzel"); pg.wait_for_timeout(500)
            pg.click(".smw-wurzel button:has-text('Zum Hauptmenü')"); pg.wait_for_timeout(500)
            pg.click(".smw-wurzel button.sm-ja:has-text('Zum Hauptmenü')"); pg.wait_for_selector(".hm-wurzel button.l-nav"); pg.wait_for_timeout(700)

        # ---- 1) Einstellungen nach dem Neustart
        def einstellungen():
            A = seite("Einstellungen"); oeffnen(A); nav(A, "Spiel starten")
            seg(A, "Stressig"); seg(A, "Fest"); A.wait_for_timeout(300)
            oeffnen(A); nav(A, "Spiel starten")
            check(an(A, "Stressig") and an(A, "Fest"), "nach dem Neustart: „Stressig“ und „Fest“ noch gewählt")
            check(st(A, "L.sim.settings.aufkommenStufe") == "stressig", "nach dem Neustart: die Simulation rechnet mit „Stressig“")
            seg(A, "Wechselhaft"); A.wait_for_timeout(300)
            check(A.evaluate(PLATTE)["einstellungen"].get("aufkommenStufe") == "stressig", "nächste Änderung: „Stressig“ bleibt gespeichert")
            # Änderung, und gleich danach (unter 300 ms) kommen fremde Daten: gespeichert werden die eigenen
            A.evaluate("() => { const s = window.__lw.store; s.setSettings({ ...s.settings, toleranzMin: 7 }); const f = s.snapshot(); f.einstellungen.toleranzMin = 3; f.namen = [{ von: 'Fremd', zu: 'Fremd2' }]; s.enterSession(f); }")
            A.wait_for_timeout(600); d = A.evaluate(PLATTE)
            check(d["einstellungen"].get("toleranzMin") == 7 and not d.get("namen"), f"fremde Daten (Host, Spielstand) landen nie in den eigenen ({d['einstellungen'].get('toleranzMin')}, {d.get('namen')})")
            A.context.close()

        # ---- 2) Fehlerhafte Notruf-Datei
        def notruf():
            B = seite("Notruf-Datei"); oeffnen(B); nav(B, "Einstellungen"); dateien(B, "Notruf (RD)")
            with B.expect_download() as dl: B.click("button:has-text('Beispieldatei herunterladen')")
            bsp = json.load(open(dl.value.path(), encoding="utf-8-sig"))
            hoch(B, datei("b102 gut.json", json.dumps(bsp)))
            check(st(B, "!s.schemaIstStandard") and "aktiv" in text(B), "Beispieldatei wird angenommen")
            k0 = next(iter(bsp["kapitel"]))
            def kaputt(f):
                x = copy.deepcopy(bsp); f(x); return json.dumps(x)
            def frage(x): return next(f for f in x["kapitel"][k0]["fragen"] if f.get("optionen"))
            faelle = {
                "Antworten als Wörter": lambda x: frage(x).update(optionen=["ja", "nein"]),
                "Antworten der Primärabfrage als Wörter": lambda x: next(f for f in x["globale_fragen"]["phase_4_primaerabfrage"] if f.get("optionen")).update(optionen=["ja", "nein"]),
                "Antwort ohne label": lambda x: frage(x)["optionen"][0].pop("label"),
                "Antworten als Objekt": lambda x: frage(x).update(optionen={"ja": "Ja"}),
                "globale Fragen keine Liste": lambda x: x["globale_fragen"].update(phase_4_primaerabfrage={"id": "bw"}),
                "globale Frage ohne Text": lambda x: x["globale_fragen"]["phase_4_primaerabfrage"][0].pop("text"),
                "Frage ist ein Wort": lambda x: x["kapitel"][k0]["fragen"].insert(0, "Alter?"),
                "Regel ist ein Wort": lambda x: x["kapitel"][k0]["regeln"].insert(0, "RD"),
                "Bedingung ist ein Wort": lambda x: frage(x).update(anzeigen_wenn="bw=ja"),
                "Code ohne Angaben": lambda x: x["codes"].update({next(iter(x["codes"])): None}),
                "Stichworte als Text": lambda x: x["kapitel"][k0].update(stichworte="sturz"),
                "Einsatzstufen keine Liste": lambda x: x.update(einsatzstufen={"stufe": "X"}),
            }
            vorher = B.evaluate(PLATTE)["abfrageschema"]
            for name, f in faelle.items():
                hoch(B, datei("b102 kaputt.json", kaputt(f)), 600); B.screenshot(path=f"{S}/b102_abgelehnt.png")
                m = B.evaluate("() => [...document.querySelectorAll('.hm-wurzel *')].filter((x) => /kaputt\\.json|Cannot|undefined|not a function|not iterable/.test([...x.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(''))).map((x) => x.textContent.trim()).join(' | ')")
                ok = "b102 kaputt.json" in m and not any(w in m for w in ("Cannot", "undefined", "is not"))
                check(ok and B.evaluate(PLATTE)["abfrageschema"] == vorher and st(B, "!s.schemaIstStandard"), f"{name}: abgelehnt, die bisherige Datei bleibt ({m[:150]})")
            # ohne „kapitel“ und „stichworte“ läuft es weiter
            def knapp(x):
                for c in x["codes"].values(): c.pop("kapitel", None)
                for k in x["kapitel"].values(): k.pop("stichworte", None)
            hoch(B, datei("b102 knapp.json", kaputt(knapp)))
            check(st(B, "s.schemaRoh && !Object.values(s.schemaRoh.kapitel)[0].stichworte && Object.values(s.schema.kapitel).every((k) => Array.isArray(k.stichworte)) && L.schemaFkt.allCodes().length > 3") is True, "Datei ohne Stichworte und ohne „kapitel“ bei den Codes: läuft")
            B.evaluate("(t) => window.__lw.ablage.ablageSpeichern('Abfrageschema/RD', 'b102 hand.json', t)", kaputt(faelle["Antworten als Wörter"]))
            oeffnen(B); check(st(B, "!s.schemaIstStandard") is True, "danach startet LeitWerk normal mit der eigenen Datei")
            # von Hand in den Ordner gelegt: auch beim Umschalten geprüft
            nav(B, "Einstellungen"); dateien(B, "Notruf (RD)"); B.select_option("select[aria-label='Aktiv']", label="b102 hand"); B.wait_for_timeout(1200)
            check(st(B, "!s.schemaIstStandard && s.schemaRoh.kapitel") is not False and B.evaluate("() => document.querySelector(\"select[aria-label='Aktiv']\").value") == "b102 knapp", "Datei aus dem Ordner: fehlerhaft wird nicht aktiv, die bisherige bleibt")

            # von einer älteren Version gespeichert: kaputte Datei steht schon auf der Platte
            B.evaluate("(t) => { const d = JSON.parse(localStorage.getItem('leitwerk.leitstelle')); d.abfrageschema = JSON.parse(t); d.eigene.codes = []; localStorage.setItem('leitwerk.leitstelle', JSON.stringify(d)); }", kaputt(faelle["Antworten als Wörter"]))
            oeffnen(B, False); B.wait_for_timeout(4000)
            check(B.locator(".hm-wurzel button.l-nav").count() > 0, "kaputte Notruf-Datei auf der Platte: LeitWerk startet")
            if B.locator(".hm-wurzel button.l-nav").count():
                t = text(B, ".dlg-overlay"); B.screenshot(path=f"{S}/b102_notruf.png")
                check("Notruf-Datei" in t and "nicht gelöscht" in t, f"… und meldet es verständlich ({t[:200]!r})")
                check(st(B, "s.schemaIstStandard && L.schemaFkt.allCodes().length > 20") is True, "… gespielt wird mit dem eingebauten Codesystem")
                if t: B.click(".dlg-overlay button:has-text('Später')"); B.wait_for_timeout(400); start_weg(B)
                nav(B, "Spiel starten"); seg(B, "Stressig"); B.wait_for_timeout(400); d = B.evaluate(PLATTE)
                check(d["einstellungen"].get("aufkommenStufe") == "stressig" and "kapitel" in (d.get("abfrageschema") or {}), "… die Datei bleibt beim nächsten Speichern erhalten")
            # Speicherdatei selbst unlesbar
            muell = '{"version":6,"eigene":{"vehicles":[{"id":"x"'
            B.evaluate("(m) => localStorage.setItem('leitwerk.leitstelle', m)", muell); oeffnen(B); B.wait_for_timeout(600); t = text(B, ".dlg-overlay"); B.screenshot(path=f"{S}/b102_unlesbar.png")
            KOPIEN = "(m) => Object.entries(localStorage).filter(([k, v]) => k !== 'leitwerk.leitstelle' && v === m).length"
            check("Kopie" in t and B.evaluate(KOPIEN, muell) == 1, f"unlesbare Speicherdatei: Start, Meldung und Kopie ({t[:200]!r})")
            oeffnen(B); check(B.evaluate(KOPIEN, muell) == 1, "… noch ein Start legt keine zweite Kopie an")
            # lesbar, aber der Inhalt bringt das Laden zum Absturz
            quer = '{"version":6,"eigene":{"vehicles":[null],"stations":[null]}}'
            B.evaluate("(m) => localStorage.setItem('leitwerk.leitstelle', m)", quer); oeffnen(B, False); B.wait_for_timeout(3500)
            check(B.locator(".hm-wurzel button.l-nav").count() > 0 and B.evaluate(KOPIEN, quer) == 1, "unbrauchbarer Inhalt: Start und Kopie")
            B.context.close()

        # ---- 3) Geladener Spielstand und eigene Daten; 4) nur Krankentransporte
        def spielstand():
            C = seite("Spielstand"); oeffnen(C); nav(C, "Spiel starten")
            C.click("button:has-text('Neue Simulation starten')"); C.wait_for_timeout(1500)
            C.evaluate("async () => { const s = window.__lw.sim; s.pause(); s.settings.generatorAktiv = false; s.state.einsaetze = []; s.state.kt = []; await s.generiereKt('online'); await s.generiereKt('online'); }")
            C.wait_for_timeout(3000); a = C.evaluate(AUTO); n = st(C, "L.sim.state.kt.length"); print("    ", a, n)
            check(bool(a) and a["e"] == 0 and a["kt"] >= 1, "nur Krankentransporte: automatisch gesichert")
            C.evaluate("() => { for (const k of Object.keys(localStorage)) if (/autosave/i.test(k)) localStorage.removeItem(k); window.__lw.sim.settings.toleranzMin = window.__lw.sim.settings.toleranzMin; }")
            zum_menue(C); a = C.evaluate(AUTO)
            check(bool(a) and a["kt"] == n and a["info"]["einsaetze"] == n, f"nur Krankentransporte: beim Verlassen gesichert, zusammen gezählt ({a and a['info']})")
            nav(C, "Spiel starten"); C.click("button.l-tab:has-text('Fortsetzen')"); C.wait_for_timeout(500)
            t = text(C); check("Automatische Sicherung" in t and f"{n} Einsätze" in t, "Fortsetzen: automatische Sicherung mit Anzahl")
            # Spielstand laden, im Spiel etwas ändern → nur dort
            if "Automatische Sicherung" in t:
                C.click(".l-save:has-text('Automatische Sicherung')"); C.click("button.l-btn:has-text('Fortsetzen')"); C.wait_for_timeout(1500)
            check(st(C, "s.inSession") is True and not C.locator(".hm-wurzel button.l-nav").count(), "Spielstand geladen")
            C.evaluate("() => window.__lw.sim.pause()"); C.keyboard.press("Escape"); C.wait_for_timeout(700)
            C.click(".smw-wurzel button.sm-nav:has-text('Einstellungen')"); C.wait_for_timeout(1200)
            C.click(".smw-wurzel .l-tab:has-text('Eigene Dateien')"); C.wait_for_timeout(500); t2 = text(C, ".smw-wurzel")
            C.click(".smw-wurzel .l-tab:has-text('Spiel & Simulation')"); C.wait_for_timeout(500); t = text(C, ".smw-wurzel"); C.screenshot(path=f"{S}/b102_hinweis.png")
            check("nur für diesen Spielstand" in t and "nur für diesen Spielstand" in t2, "Einstellungen im Spiel: Hinweis „nur für diesen Spielstand“")
            C.keyboard.press("Escape"); C.keyboard.press("Escape"); C.wait_for_timeout(700)
            C.evaluate("() => { const s = window.__lw.store; s.setSettings({ ...s.settings, toleranzMin: 9 }); }"); C.wait_for_timeout(500)
            check((C.evaluate(PLATTE) or {}).get("einstellungen", {}).get("toleranzMin") != 9, "Änderung im geladenen Spielstand: nicht in den eigenen Daten")
            if C.locator(".smw-wurzel").count(): C.keyboard.press("Escape"); C.wait_for_timeout(500)
            zum_menue(C); a = C.evaluate(AUTO)
            check(bool(a) and a["tol"] == 9 and a["kt"] == n, f"zum Hauptmenü: Spielstand samt Änderung gesichert ({a and a['tol']})")
            check(st(C, "!s.inSession && s.settings.toleranzMin !== 9") is True, "im Hauptmenü gelten wieder die eigenen Daten")
            C.wait_for_timeout(2500); a = C.evaluate(AUTO); check(bool(a) and a["tol"] == 9 and a["kt"] == n, "… und die Sicherung bleibt im Hauptmenü unberührt")
            nav(C, "Einstellungen"); dateien(C, "Namen"); hoch(C, datei("b102 namen.csv", "neutral;eigen\nWache Test;Meine Wache\nWache Zwei;Meine Zweite\n"))
            oeffnen(C); check(st(C, "s.namen.length") == 2, f"Namens-Datei im Hauptmenü eingespielt: nach dem Neustart noch aktiv ({st(C, 's.namen.length')})")
            # wieder laden: der Spielstand hat seine eigenen Daten; danach „Neue Simulation“ mit den eigenen
            nav(C, "Spiel starten"); C.click("button.l-tab:has-text('Fortsetzen')"); C.wait_for_timeout(400)
            if C.locator(".l-save:has-text('Automatische Sicherung')").count():
                C.click(".l-save:has-text('Automatische Sicherung')"); C.click("button.l-btn:has-text('Fortsetzen')"); C.wait_for_timeout(1500)
            check(st(C, "s.settings.toleranzMin === 9 && s.namen.length === 0") is True, "Fortsetzen: der Spielstand läuft mit seinen Daten weiter"); C.evaluate("() => window.__lw.sim.pause()")
            zum_menue(C); nav(C, "Spiel starten"); C.click("button.l-tab:has-text('Neues Spiel')"); C.wait_for_timeout(500); C.click("button:has-text('Neue Simulation starten')"); C.wait_for_timeout(1200)
            check(st(C, "!s.inSession && s.namen.length === 2 && s.settings.toleranzMin !== 9 && Object.keys(L.sim.state.fahrzeuge).length > 50") is True, "Neue Simulation: eigene Daten")
            # ein Spielstand, der sich nicht laden lässt, hinterlässt keine fremden Daten
            C.evaluate("async () => { const L = window.__lw; await L.spielstaende.schreiben('b102 defekt', JSON.stringify({ format: 'leitwerk-spielstand', version: 1, gespeichert: 1, simZeit: 1, state: {}, store: { ...L.store.snapshot(), namen: [] }, multiplayer: null })); }")
            oeffnen(C); nav(C, "Spiel starten"); C.click("button.l-tab:has-text('Fortsetzen')"); C.wait_for_timeout(500); C.click(".l-save:has-text('b102 defekt')"); C.click("button.l-btn:has-text('Fortsetzen')"); C.wait_for_timeout(1000)
            check(st(C, "!s.inSession && s.namen.length === 2") is True, "Laden misslungen: eigene Daten gelten weiter")

        # ---- 5) Die Sicherung des vorigen Spiels bleibt erhalten
        SICH = "() => { const d = JSON.parse(localStorage.getItem('leitwerk.autosave') || 'null'); return d && { ids: d.state.einsaetze.map((e) => e.id), kt: d.state.kt.length, zahl: d.info.einsaetze, tol: d.store.einstellungen?.toleranzMin, mp: d.multiplayer?.code ?? null }; }"
        # selbst angelegte Dateien, neueste zuerst; VORHER: die Einsätze der neuesten
        EIGENE = "(await (async () => { const L = window.__lw, o = []; for (const d of await L.spielstaende.liste()) if (d.datei.startsWith('Vorheriges Spiel – ')) o.push({ name: d.datei.replace('.leitwerk', ''), d: JSON.parse(await L.spielstaende.lesen(d.datei)) }); return o; })())"
        VORIGE = f"async () => {EIGENE}.map((x) => x.d.state.einsaetze.map((e) => e.id))"
        VORHER = f"async () => {EIGENE}[0]?.d.state.einsaetze.map((e) => e.id) ?? null"
        VORNAME = f"async () => {EIGENE}[0].name"
        # Notrufe anlegen (Uhr steht, damit nichts dazukommt); dispo: beim ersten ist ein Fahrzeug alarmiert
        SPIEL = """async ([n, dispo]) => { const s = window.__lw.sim; s.pause(); for (let i = 0; i < n; i++) await s.generiere('kritisch');
          if (dispo) { const e = s.state.einsaetze[0]; e.adresse = { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse }; e.bo = e.adresse; e.code = e.wahr.code; for (const f of Object.values(s.state.fahrzeuge)) if (f.rmTyp === 'RTW' && !e.fahrzeuge.length) s.alarmiere(e.id, [f.id]); }
          return s.state.einsaetze.map((e) => e.id); }"""
        TAT = "() => { const s = window.__lw.sim; return s.call('aktualisiere', s.state.einsaetze[0].id, { zusatz: 'Hintereingang' }); }"   # der Spieler tut etwas
        def neue_simulation(pg):
            if not pg.locator("button.l-tab:has-text('Neues Spiel')").is_visible(): nav(pg, "Spiel starten")
            pg.click("button.l-tab:has-text('Neues Spiel')"); pg.wait_for_timeout(400); pg.click("button:has-text('Neue Simulation starten')"); pg.wait_for_function("() => !window.__lw.hauptmenue.offen()"); pg.wait_for_timeout(300)
        def fortsetzen_liste(pg):
            nav(pg, "Spiel starten"); pg.click("button.l-tab:has-text('Fortsetzen')"); pg.wait_for_timeout(500); return text(pg)
        def voriges():
            D = seite("Voriges Spiel")
            D.add_init_script("(() => { const E = Date, v = E.parse('2027-01-12T09:00:00+01:00') - E.now(); window.Date = class extends E { constructor(...a) { if (a.length) super(...a); else super(E.now() + v); } static now() { return E.now() + v; } }; })()")   # fester Dienstagvormittag: nachmittags und vor Feiertagen gibt es weniger Daueraufträge
            oeffnen(D); neue_simulation(D)
            a = D.evaluate(SPIEL, [3, True]); zum_menue(D); check(D.evaluate(SICH)["ids"] == a, "Spiel A mit 3 Einsätzen: beim Verlassen gesichert")
            # Neue Simulation: nur die Daueraufträge vom Start, der erste Notruf ist noch nicht da
            neue_simulation(D); D.evaluate("() => { window.__lw.sim.settings.rdAktiv = false; }")
            D.wait_for_function("() => window.__lw.sim.state.kt.length > 5"); D.evaluate("() => { const s = window.__lw.sim; s.pause(); s.state.einsaetze = []; s.state.kt = s.state.kt.filter((k) => k.quelle === 'dauer'); }")
            D.wait_for_timeout(2600); check(D.evaluate(SICH)["ids"] == a, "neue Simulation ohne Notruf: die Sicherung von A bleibt")
            zum_menue(D); D.wait_for_timeout(2300); check(D.evaluate(SICH)["ids"] == a, "… auch nach „Zum Hauptmenü“")
            t = fortsetzen_liste(D); check("3 Einsätze" in t and "Vorheriges Spiel" not in t, "… und Fortsetzen bietet A an")
            # nur Krankentransporte: ein disponierter Dauerauftrag zählt, die unberührten nicht
            neue_simulation(D); D.wait_for_function("() => window.__lw.sim.state.kt.length > 5")
            D.evaluate("async () => { const s = window.__lw.sim; s.pause(); s.state.einsaetze = []; s.state.kt = s.state.kt.filter((k) => k.quelle === 'dauer'); const k = s.state.kt.find((x) => x.d.von && x.d.nach); const f = Object.values(s.state.fahrzeuge).find((x) => x.rmTyp === 'KTW' && s.verfuegbar(x)); await s.ktVormerken(k.id, f.id); }")
            D.wait_for_timeout(2600); x = D.evaluate(SICH); check(x["ids"] == [] and x["kt"] > 5 and x["zahl"] == 1, f"nur Krankentransporte, einer disponiert: gesichert, gezählt wird 1 ({x})")
            check(D.evaluate(VORHER) == a, "… A ist als „Vorheriges Spiel“ aufgehoben")
            zum_menue(D); t = fortsetzen_liste(D); D.screenshot(path=f"{S}/b102_vorheriges.png"); check("Vorheriges Spiel" in t and "1 Einsatz" in t, "Fortsetzen: „Automatische Sicherung“ und „Vorheriges Spiel“")
            D.click(".l-save:has-text('Vorheriges Spiel')"); D.click("button.l-btn:has-text('Fortsetzen')"); D.wait_for_timeout(1500); D.evaluate("() => window.__lw.sim.pause()")
            check(st(D, "L.sim.state.einsaetze.slice(0, 50).map((e) => e.id)")[-3:] == a, "Vorheriges Spiel laden: A läuft weiter")
            D.evaluate("(a) => { const s = window.__lw.sim; s.state.einsaetze = s.state.einsaetze.filter((e) => a.includes(e.id)); }", a); D.wait_for_timeout(2600)
            check(D.evaluate(SICH)["ids"] == [] and D.evaluate(VORHER) == a, "… nur angesehen: beide Spiele bleiben, wo sie sind")
            D.evaluate(TAT); D.wait_for_timeout(2600)
            check(D.evaluate(SICH)["ids"] == a and D.evaluate(VORIGE) == [[], a], "… etwas getan: A ist wieder die Sicherung, das andere Spiel liegt in der Liste")
            # A → Spiel B, in dem nichts getan wurde → Spiel C: B kommt nicht in die Liste
            zum_menue(D); neue_simulation(D); b_ = D.evaluate(SPIEL, [1, False]); zum_menue(D)
            check(D.evaluate(SICH)["ids"] == b_ and D.evaluate(VORHER) == a, f"Spiel B mit einem Notruf: A bleibt als „Vorheriges Spiel“ ({D.evaluate(SICH)['ids']} {b_} {D.evaluate(VORHER)} {a})")
            neue_simulation(D); c = D.evaluate(SPIEL, [1, True]); zum_menue(D)
            check(D.evaluate(SICH)["ids"] == c and D.evaluate(VORHER) == a, "Spiel C: B, in dem nichts getan wurde, kommt nicht in die Liste")
            neue_simulation(D); d = D.evaluate(SPIEL, [1, True]); zum_menue(D)
            check(D.evaluate(SICH)["ids"] == d and D.evaluate(VORIGE) == [c, a, []], f"Spiel D: das gespielte C kommt dazu, von A bleibt der neueste Stand ({D.evaluate(VORIGE)})")
            s = D.evaluate("async () => (await window.__lw.spielstaende.liste()).map((x) => x.datei)")
            check(len(set(s)) == 3 and all(re.fullmatch(r"Vorheriges Spiel – \d\d\.\d\d\.\d{4} \d\d\.\d\d Uhr( \(\d\))?\.leitwerk", x) for x in s), f"… Namen mit Zeitpunkt, jeder nur einmal ({s})")
            # Mitten im Spiel laden: gewählt ist D (das neueste), das laufende Spiel E bleibt erhalten
            neue_simulation(D); e = D.evaluate(SPIEL, [1, True]); D.wait_for_timeout(2600); D.keyboard.press("Escape"); D.wait_for_selector(".smw-wurzel"); D.wait_for_timeout(500)
            D.click(".smw-wurzel button.sm-nav:has-text('Spielstand')"); D.wait_for_timeout(700)
            D.evaluate("(w) => [...document.querySelectorAll('.smw-wurzel button')].filter((b) => b.textContent.trim() === 'Laden' && b.parentElement.textContent.includes(w)).shift().click()", D.evaluate(VORNAME)); D.wait_for_timeout(500)
            D.click(".smw-wurzel button.sm-ja:has-text('Laden')"); D.wait_for_timeout(1200); im = D.evaluate("() => { window.__lw.sim.pause(); return window.__lw.sim.state.einsaetze.map((e) => e.id); }"); D.wait_for_timeout(2600)
            check(D.evaluate(SICH)["ids"] == e and D.evaluate(VORHER) == d, "mitten im Spiel laden, nur ansehen: das laufende Spiel ist die Sicherung"); D.evaluate(TAT); D.wait_for_timeout(2600)
            check(im[-1:] == d and D.evaluate(VORHER) == e, "mitten im Spiel „Vorheriges Spiel“ laden: D läuft, das laufende Spiel bleibt als „Vorheriges Spiel“")
            D.context.close()
        def verlassen():
            E = seite("Verlassen"); oeffnen(E); neue_simulation(E); a = E.evaluate(SPIEL, [2, True]); zum_menue(E)
            nav(E, "Spiel starten"); E.click("button.l-tab:has-text('Fortsetzen')"); E.wait_for_timeout(400); E.click(".l-save:has-text('Automatische Sicherung')"); E.click("button.l-btn:has-text('Fortsetzen')"); E.wait_for_timeout(1200)
            E.evaluate("(a) => { const s = window.__lw.sim; s.pause(); s.state.einsaetze = s.state.einsaetze.filter((e) => a.includes(e.id)); }", a)
            # Notruf und Krankentransport entstehen genau beim Verlassen
            E.evaluate("() => { const L = window.__lw, s = L.sim, neu = s.neu.bind(s); s.neu = () => { window.__gen = [s.generiere('kritisch'), s.generiereKt('online')]; neu(); }; }")
            zum_menue(E); erg = E.evaluate("async () => (await Promise.all(window.__gen ?? []))[0] === null"); E.wait_for_timeout(2600)
            check(erg is True and st(E, "L.sim.state.einsaetze.length + L.sim.state.kt.length") == 0, f"Notruf mitten im Verlassen landet nicht im leeren Spiel ({erg})")
            check(E.evaluate(SICH)["ids"] == a, "… und die Sicherung bleibt")
            E.evaluate("() => { const s = window.__lw.sim; delete s.neu; return s.generiere('kritisch'); }"); E.wait_for_timeout(2600)
            check(E.evaluate(SICH)["ids"] == a, "im offenen Hauptmenü wird nicht gesichert")
            # Host (ohne Verbindung nachgestellt) in einem geladenen Spielstand: der Code bleibt in der Sicherung
            nav(E, "Spiel starten"); E.click("button.l-tab:has-text('Fortsetzen')"); E.wait_for_timeout(400); E.click(".l-save:has-text('Automatische Sicherung')"); E.click("button.l-btn:has-text('Fortsetzen')"); E.wait_for_timeout(1200)
            E.evaluate("() => { const L = window.__lw; L.sim.pause(); localStorage.setItem('leitwerk.host.123456', 'x'); L.mp.status = { ...L.mp.status, rolle: 'host', code: '123456', verbunden: true, hostDa: true }; L.mp.spieler = [{ ...L.mp.ich, host: true, online: true, rechte: {} }]; }")
            E.keyboard.press("Escape"); E.wait_for_selector(".smw-wurzel"); E.wait_for_timeout(500); E.click(".smw-wurzel button:has-text('Zum Hauptmenü')"); E.wait_for_timeout(500)
            E.evaluate("() => document.querySelector('.smw-wurzel button.sm-ja').click()"); E.wait_for_selector(".hm-wurzel button.l-nav"); E.wait_for_timeout(2600)
            check(E.evaluate(SICH)["mp"] == "123456", "Host geht ins Hauptmenü: die Sicherung behält den Code")
            t = fortsetzen_liste(E); check("Als Host mit Code" in t, "… und er kann unter demselben Code weitermachen")
            # geladener Spielstand ohne Einsätze: Änderungen gehen nicht verloren, das gute Spiel bleibt
            E.evaluate("async () => { const L = window.__lw, st = structuredClone(L.sim.state); await L.spielstaende.schreiben('b102 leer', JSON.stringify({ format: 'leitwerk-spielstand', version: 1, gespeichert: Date.now(), simZeit: st.zeit, state: { ...st, einsaetze: [], kt: [], ktDauerTag: st.zeit + 9e8 }, store: L.store.snapshot(), multiplayer: null })); }")
            oeffnen(E); nav(E, "Spiel starten"); E.click("button.l-tab:has-text('Fortsetzen')"); E.wait_for_timeout(500); E.click(".l-save:has-text('b102 leer')"); E.click("button.l-btn:has-text('Fortsetzen')"); E.wait_for_function("() => window.__lw.store.inSession")
            E.evaluate("() => { const L = window.__lw; L.sim.pause(); L.sim.state.einsaetze = []; L.sim.state.kt = []; L.store.setSettings({ ...L.store.settings, toleranzMin: 9 }); }"); E.wait_for_timeout(900); zum_menue(E); x = E.evaluate(SICH)
            check(x["ids"] == [] and x["tol"] == 9, f"geladener Spielstand ohne Einsätze: Änderung gesichert ({x})")
            check(E.evaluate(VORHER) == a, "… das Spiel mit Einsätzen bleibt als „Vorheriges Spiel“")
            E.context.close()

        # ---- 6) Dasselbe Spiel noch einmal: das vorherige bleibt
        STAENDE = "async () => { const L = window.__lw, o = {}; for (const d of await L.spielstaende.liste()) { const x = JSON.parse(await L.spielstaende.lesen(d.datei)); o[d.datei.replace('.leitwerk', '')] = { ids: x.state.einsaetze.map((e) => e.id), tol: x.store.einstellungen?.toleranzMin }; } return o; }"
        def menue_laden(pg, name):
            nav(pg, "Spiel starten"); pg.click("button.l-tab:has-text('Fortsetzen')"); pg.wait_for_timeout(500); pg.evaluate("(n) => { const l = [...document.querySelectorAll('.l-save')], genau = l.find((x) => [...x.querySelectorAll('*')].some((e) => e.textContent.trim() === n)); (genau || l.find((x) => x.textContent.includes(n))).click(); }", name); pg.wait_for_timeout(200); pg.click("button.l-btn:text-is('Fortsetzen')")
            pg.wait_for_function("() => !window.__lw.hauptmenue.offen()"); pg.wait_for_timeout(400); pg.evaluate("() => window.__lw.sim.pause()")
        def spiel_laden(pg, name):   # mitten im Spiel: Esc › Spielstand
            pg.keyboard.press("Escape"); pg.wait_for_selector(".smw-wurzel"); pg.wait_for_timeout(500); pg.click(".smw-wurzel button.sm-nav:has-text('Spielstand')"); pg.wait_for_timeout(700)
            pg.evaluate("(w) => [...document.querySelectorAll('.smw-wurzel button')].filter((b) => b.textContent.trim() === 'Laden' && b.parentElement.textContent.includes(w)).pop().click()", name); pg.wait_for_timeout(500)
            pg.click(".smw-wurzel button.sm-ja:has-text('Laden')"); pg.wait_for_timeout(1000)
            if pg.locator(".smw-wurzel").count(): pg.keyboard.press("Escape"); pg.wait_for_timeout(700)
            pg.evaluate("() => window.__lw.sim.pause()")
        def nochmal():
            F = seite("Noch einmal"); oeffnen(F); neue_simulation(F); a = F.evaluate(SPIEL, [2, True]); zum_menue(F)
            neue_simulation(F); b1 = F.evaluate(SPIEL, [1, True]); F.wait_for_timeout(2600); check(F.evaluate(VORHER) == a, "Spiel B läuft, A ist das vorherige")
            spiel_laden(F, "Automatische Sicherung"); F.wait_for_timeout(2600); s = F.evaluate(VORIGE)
            check(s == [a], f"in B die automatische Sicherung laden: A bleibt, sonst kommt nichts dazu ({s})")
            # B von Hand speichern, weiterspielen, wieder laden (zweimal)
            F.evaluate("async () => { const L = window.__lw, st = structuredClone(L.sim.state); await L.spielstaende.schreiben('b102 hand', JSON.stringify({ format: 'leitwerk-spielstand', version: 1, info: { name: 'b102 hand' }, gespeichert: Date.now(), simZeit: st.zeit, state: st, store: L.store.snapshot(), multiplayer: null })); }")
            weiter = F.evaluate(SPIEL, [2, False]); zum_menue(F); menue_laden(F, "b102 hand"); F.evaluate(TAT); F.wait_for_timeout(2600); s = F.evaluate(VORIGE)
            check(len(weiter) >= 3 and s == [weiter, a], f"von Hand gespeicherten Stand desselben Spiels laden: A und das danach Gespielte liegen in der Liste ({s})")
            zum_menue(F); menue_laden(F, "b102 hand"); F.wait_for_timeout(2600); check(F.evaluate(VORIGE) == s, "noch einmal laden, nur ansehen: keine weitere Datei")
            F.evaluate(TAT); F.wait_for_timeout(2600); s = F.evaluate(VORIGE); check(len(s) == 3 and s[1:] == [weiter, a], f"zweiter Versuch gespielt: der erste kommt dazu, alles andere bleibt ({s})")
            # ältere Spielstände haben keine Kennung und keinen Zähler: ein Stand mit 6 Einsätzen bleibt, auch wenn danach öfter etwas getan wird
            F.evaluate("async () => { const L = window.__lw, d = JSON.parse(await L.spielstaende.lesen('b102 hand.leitwerk')); delete d.state.spielId; delete d.state.taten; d.info.name = 'b102 alt'; await L.spielstaende.schreiben('b102 alt', JSON.stringify(d)); }")
            for _ in range(2):
                zum_menue(F); menue_laden(F, "b102 alt")
                for _ in range(12): F.evaluate(TAT)
                F.wait_for_timeout(2600)
            s = F.evaluate(VORIGE); check(len(s) == 5 and s[-2:] == [weiter, a], f"älterer Spielstand ohne Kennung, zweimal gespielt: nichts geht verloren ({s})")
            # Spielstand ohne Einsätze: nur eine geänderte Leitstelle bekommt eine eigene Datei
            F.evaluate("async () => { const L = window.__lw, st = structuredClone(L.sim.state); st.spielId = 'leer'; for (const f of Object.values(st.fahrzeuge)) f.einsatzId = null; await L.spielstaende.schreiben('b102 leer', JSON.stringify({ format: 'leitwerk-spielstand', version: 1, info: { name: 'b102 leer' }, gespeichert: Date.now(), simZeit: st.zeit, state: { ...st, einsaetze: [], kt: [], ktDauerTag: st.zeit + 9e8 }, store: L.store.snapshot(), multiplayer: null })); }")
            def leer(tol):
                menue_laden(F, "b102 leer"); F.evaluate("(t) => { const L = window.__lw; L.sim.state.einsaetze = []; L.sim.state.kt = []; if (t) L.store.setSettings({ ...L.store.settings, toleranzMin: t }); }", tol); F.wait_for_timeout(2600); zum_menue(F)
                neue_simulation(F); n = F.evaluate(SPIEL, [1, True]); F.wait_for_timeout(2600); return n, F.evaluate(STAENDE)
            GEAENDERT = lambda s: sorted(v["tol"] for k, v in s.items() if k.startswith("Vorheriges Spiel – ") and v["ids"] == [])
            zum_menue(F); n, s = leer(None); check(GEAENDERT(s) == [], f"Stand ohne Einsätze unverändert verlassen: keine zusätzliche Datei ({sorted(s)})")
            zum_menue(F); m, s = leer(9)
            check(GEAENDERT(s) == [9] and s["b102 leer"]["tol"] != 9, f"Leitstelle darin geändert, dann neues Spiel: Die Änderung liegt in der Liste ({sorted(s)})")
            check(F.evaluate(VORIGE)[:2] == [[], n], "… und das zuletzt gespielte Spiel auch"); name = F.evaluate(VORNAME); zum_menue(F); t = fortsetzen_liste(F); check(name in t, "… Fortsetzen bietet die Änderung an")
            # die abgelegte Änderung nur ansehen: keine weitere Datei; darin wieder etwas ändern: zählt
            oeffnen(F)
            def geaenderte(tol):
                menue_laden(F, name); F.evaluate("(t) => { const L = window.__lw; L.sim.state.einsaetze = []; L.sim.state.kt = []; if (t) L.store.setSettings({ ...L.store.settings, toleranzMin: t }); }", tol); F.wait_for_timeout(2600); zum_menue(F)
                neue_simulation(F); F.evaluate(SPIEL, [1, True]); F.wait_for_timeout(2600); zum_menue(F); return GEAENDERT(F.evaluate(STAENDE))
            x = [geaenderte(None), geaenderte(None)]; check(x == [[9]] * 2, f"abgelegte Änderung zweimal nur angesehen: keine weitere Datei ({x})")
            F.evaluate("async (n) => { const o = window.__lw.spielstaende; for (const d of await o.liste()) if (d.datei.startsWith('Vorheriges') && d.datei !== `${n}.leitwerk`) await o.loeschen(d.datei); }", name)   # Platz bis zur Grenze von 10
            x = geaenderte(12); check(x == [9, 12], f"… darin etwas geändert: eigene Datei ({x})")
            F.screenshot(path=f"{S}/b102_nochmal.png"); F.context.close()
        def menue_text(pg):   # Frage bei „Zum Hauptmenü“, danach wieder zu
            pg.keyboard.press("Escape"); pg.wait_for_selector(".smw-wurzel"); pg.wait_for_timeout(500); pg.click(".smw-wurzel button:has-text('Zum Hauptmenü')"); pg.wait_for_timeout(500)
            t = pg.evaluate("() => document.querySelector('.smw-wurzel button.sm-ja').closest('.sm-strip').innerText"); pg.keyboard.press("Escape"); pg.wait_for_timeout(300)
            if pg.locator(".smw-wurzel").count(): pg.keyboard.press("Escape")
            pg.wait_for_selector(".smw-wurzel", state="detached"); return " ".join(t.split())
        def angesehen():
            HAND = "async (n) => { const L = window.__lw, st = structuredClone(L.sim.state); await L.spielstaende.schreiben(n, JSON.stringify({ format: 'leitwerk-spielstand', version: 1, info: { name: n }, gespeichert: Date.now(), simZeit: st.zeit, state: st, store: L.store.snapshot(), multiplayer: null })); }"
            I = seite("Angesehen"); oeffnen(I)
            for n in ("b102 y", "b102 z"): neue_simulation(I); I.evaluate(SPIEL, [1, True]); I.evaluate(HAND, n); zum_menue(I)
            neue_simulation(I); a = I.evaluate(SPIEL, [3, True]); zum_menue(I); v = I.evaluate(VORHER)
            for n in ("b102 y", "b102 z"): menue_laden(I, n); I.wait_for_timeout(2300); m1 = menue_text(I); zum_menue(I)
            check("nichts verändert" in m1 and "wird gesichert" not in m1, f"… das Spielmenü sagt es auch so ({m1})")
            check(I.evaluate(SICH)["ids"] == a and I.evaluate(VORHER) == v and len(v) == 1, "zwei Spielstände nur angesehen: Sicherung und „Vorheriges Spiel“ bleiben")
            menue_laden(I, "b102 y"); I.evaluate(TAT); m1 = menue_text(I); check("Das Spiel wird gesichert" in m1, f"etwas getan: das Spielmenü verspricht das Sichern ({m1})"); zum_menue(I); check(I.evaluate(VORHER) == a, "in einem davon etwas getan: das eigentliche Spiel ist das vorherige")
            menue_laden(I, "b102 z"); zum_menue(I); check(I.evaluate(VORHER) == a, "… und bleibt es beim nächsten Ansehen")
            # Disposition über den Befehl der Oberfläche zählt sofort
            menue_laden(I, I.evaluate(VORNAME)); I.evaluate("() => { const s = window.__lw.sim; const f = Object.values(s.state.fahrzeuge).find((x) => x.rmTyp === 'RTW' && s.verfuegbar(x)); return s.call('alarmiere', s.state.einsaetze.at(-1).id, [f.id]); }"); zum_menue(I); x = I.evaluate(SICH)["ids"]
            check(x[-3:] == a, f"„Vorheriges Spiel“ geladen und gespielt: es ist wieder die Sicherung ({x} {a})"); I.context.close()
        def mitspieler():
            tmp = tempfile.mkdtemp(prefix="lw-relay-"); logf = os.path.join(tmp, "wrangler.log")
            relay = subprocess.Popen(["npx", "--yes", "wrangler@3", "dev", "--port", str(PORT_RELAY), "--inspector-port", str(PORT_RELAY + 100), "--local", "--persist-to", tmp], cwd=RELAY, stdout=open(logf, "w"), stderr=subprocess.STDOUT, start_new_session=True)
            try:
                bis = time.time() + 180
                while time.time() < bis and "Ready on" not in open(logf).read(): time.sleep(1)
                G = seite("Anna"); oeffnen(G); neue_simulation(G); a = G.evaluate(SPIEL, [2, True]); zum_menue(G)
                # immer ein Montag: am Wochenende gibt es für den nächsten Tag zu wenige Daueraufträge
                H = seite("Paul"); oeffnen(H); neue_simulation(H)
                H.evaluate("async () => { const s = window.__lw.sim; s.pause(); const d = new Date(s.state.zeit); d.setDate(d.getDate() + (8 - d.getDay()) % 7); d.setHours(6, 0, 0, 0); await s.call('neuesSpiel', d.getTime()); }"); H.wait_for_function("() => window.__lw.sim.state.kt.filter((k) => k.quelle === 'dauer').length > 5"); H.wait_for_timeout(1500)
                h = H.evaluate(SPIEL, [2, True]); code = H.evaluate("() => { window.__lw.sim.lobbySetzen(false); return window.__lw.mp.hosten('Paul'); }")
                def bei():
                    G.evaluate("(c) => window.__lw.mp.beitreten(c, 'Anna')", code); G.wait_for_function("() => window.__lw.mp.status.standDa && window.__lw.sim.state.einsaetze.length > 1"); G.evaluate("() => window.__lw.hauptmenue.schliessen(true)"); G.wait_for_timeout(2600)
                bei(); check(G.evaluate(SICH)["mp"] == code and G.evaluate(VORHER) == a, "Anna tritt Pauls Spiel bei: ihr eigenes Spiel ist das vorherige")
                G.keyboard.press("Escape"); G.wait_for_selector(".smw-wurzel"); G.wait_for_timeout(500); G.click(".smw-wurzel button:has-text('Zum Hauptmenü')"); G.wait_for_timeout(500)
                G.evaluate("() => document.querySelector('.smw-wurzel button.sm-ja').click()"); G.wait_for_selector(".hm-wurzel button.l-nav"); G.wait_for_timeout(700); bei(); s = G.evaluate(STAENDE)
                check(G.evaluate(SICH)["mp"] == code and G.evaluate(VORIGE) == [a] and len(s) == 1, f"… noch einmal beigetreten: es bleibt dabei ({list(s)})")
                DAUER = "() => window.__lw.sim.state.kt.filter((k) => k.quelle === 'dauer').length"; n = H.evaluate(DAUER)
                # nach 16 Uhr kommen die Daueraufträge für morgen dazu, Anna ist da schon dabei
                H.evaluate("() => { const s = window.__lw.sim, d = new Date(s.state.zeit); d.setHours(17, 0, 0, 0); s.state.zeit = d.getTime(); s.start(); }"); H.wait_for_function("(n) => window.__lw.sim.state.kt.filter((k) => k.quelle === 'dauer').length > n + 5", arg=n); H.wait_for_timeout(2000); n = H.evaluate(DAUER)
                H.evaluate("(p) => window.__lw.mp.hostUebergeben(p)", G.evaluate("() => window.__lw.mp.ich.pid")); G.wait_for_function("() => window.__lw.mp.status.rolle === 'host'"); G.evaluate("() => window.__lw.sim.call('start')"); G.wait_for_timeout(4000)
                check(n > 5 and G.evaluate(DAUER) == n and H.evaluate(DAUER) == n, f"Anna übernimmt den Host: gleich viele Daueraufträge ({n} → {G.evaluate(DAUER)})")
                # Neues Spiel des Hosts, ohne dass alle neu verbinden: bei Paul (jetzt Mitspieler) bleibt das alte als vorheriges
                vor = H.evaluate(SICH)["ids"]; G.evaluate("() => window.__lw.sim.call('neuesSpiel', window.__lw.sim.state.zeit)"); G.evaluate(SPIEL, [1, True]); H.wait_for_timeout(3000)
                check(H.evaluate("() => window.__lw.sim.state.spielId") == G.evaluate("() => window.__lw.sim.state.spielId") and (H.evaluate(VORHER) or [])[-2:] == h[-2:], f"Host beginnt ein neues Spiel: auch beim Mitspieler bleibt das alte als „Vorheriges Spiel“ ({vor})")
                # Paul geht, Anna übernimmt. Paul spielt seine Sicherung allein weiter und tritt dann wieder bei
                zu = lambda pg: (pg.keyboard.press("Escape"), pg.wait_for_selector(".smw-wurzel"), pg.wait_for_timeout(500), pg.click(".smw-wurzel button:has-text('Zum Hauptmenü')"), pg.wait_for_timeout(500),
                    pg.evaluate("() => document.querySelector('.smw-wurzel button.sm-ja').click()"), pg.wait_for_selector(".hm-wurzel button.l-nav"), pg.wait_for_timeout(700))
                def paul_bei():
                    H.evaluate("(c) => window.__lw.mp.beitreten(c, 'Paul')", code); H.wait_for_function("() => window.__lw.mp.status.standDa && window.__lw.sim.state.einsaetze.length > 0"); H.evaluate("() => window.__lw.hauptmenue.schliessen(true)"); H.wait_for_timeout(2600)
                def allein(tun):
                    nav(H, "Spiel starten"); H.click("button.l-tab:has-text('Fortsetzen')"); H.wait_for_timeout(500); H.click(".l-save:has-text('Automatische Sicherung')"); H.locator("button.l-btn:text-is('Fortsetzen'), :text-is('Allein fortsetzen')").first.click()
                    H.wait_for_function("() => !window.__lw.hauptmenue.offen()"); H.wait_for_timeout(400); r = H.evaluate("() => window.__lw.sim.pause()"); r = H.evaluate(*tun); zu(H); return r
                G.evaluate("() => window.__lw.sim.call('pause')"); vor = sorted(H.evaluate(STAENDE)); zu(H); paul_bei(); zu(H); check(sorted(H.evaluate(STAENDE)) == vor, f"Paul geht und tritt wieder bei: keine neue Datei ({vor})")
                r = allein((SPIEL, [3, False])); check(H.evaluate(SICH)["ids"] == r and len(r) > 3, "Paul spielt allein weiter")
                paul_bei(); s = H.evaluate(STAENDE); check(H.evaluate(SICH)["mp"] == code and H.evaluate(VORHER) == r, f"… und tritt wieder bei: das allein Gespielte liegt in der Liste ({sorted(s)})")
                zu(H); paul_bei(); check(sorted(H.evaluate(STAENDE)) == sorted(s), "… noch einmal beigetreten: es bleibt, keine neue Datei"); zu(H)
                r2 = allein((SPIEL, [2, False])); paul_bei(); x = H.evaluate(VORIGE); check(x[:2] == [r2, r], f"zweiter Alleingang: beide liegen in der Liste ({x})")
                # nur in einem schon vorhandenen Einsatz etwas getan (gleiche Einsätze auf beiden Seiten)
                H.evaluate("async () => { const L = window.__lw; for (const d of await L.spielstaende.liste()) await L.spielstaende.loeschen(d.datei); }"); zu(H)
                allein((TAT.replace("Hintereingang", "Paul allein"),)); paul_bei()
                x = H.evaluate(f"async () => {EIGENE}[0]?.d.state.einsaetze[0].zusatz ?? null"); check(x == "Paul allein", f"… auch wenn er nur einen vorhandenen Einsatz bearbeitet hat ({x})")
                G.context.close(); H.context.close()
            finally:
                try: os.killpg(relay.pid, signal.SIGTERM)
                except Exception: relay.terminate()

        # ---- 8) Höchstens 10 selbst angelegte Dateien; Ablegen geht nicht; beschädigte Sicherung
        NAMEN = "async () => (await window.__lw.spielstaende.liste()).map((x) => x.datei.replace('.leitwerk', ''))"
        # n selbst angelegte Dateien, „alt 01“ ist die älteste
        SAEEN = """async (n) => { const L = window.__lw, st = structuredClone(L.sim.state); for (let i = 1; i <= n; i++) { const name = 'Vorheriges Spiel – alt ' + String(i).padStart(2, '0');
          await L.spielstaende.schreiben(name, JSON.stringify({ format: 'leitwerk-spielstand', version: 1, info: { gespeichert: 1e12 + i, abgelegt: name }, gespeichert: 1e12 + i, simZeit: st.zeit, state: { ...st, spielId: 'alt' + i }, store: L.store.snapshot(), multiplayer: null })); } }"""
        def ablegen():
            K = seite("Ablegen"); oeffnen(K); neue_simulation(K); a = K.evaluate(SPIEL, [2, True]); K.evaluate(SAEEN, 12)
            K.evaluate("async () => { const o = window.__lw.spielstaende; await o.umbenennen('Vorheriges Spiel – alt 01.leitwerk', 'Mein Lieblingsspiel'); await o.umbenennen('Vorheriges Spiel – alt 02.leitwerk', 'Vorheriges Spiel – behalten'); }")
            zum_menue(K)
            # von Hand unter genau dem Namen gespeichert, den LeitWerk nehmen würde
            hand = K.evaluate("""async () => { const d = JSON.parse(localStorage.getItem('leitwerk.autosave')), z = new Date(d.gespeichert), p = (n) => String(n).padStart(2, '0');
              const n = `Vorheriges Spiel – ${p(z.getDate())}.${p(z.getMonth() + 1)}.${z.getFullYear()} ${p(z.getHours())}.${p(z.getMinutes())} Uhr`; d.info = { name: n, gespeichert: 5 }; d.gespeichert = 5; d.state.einsaetze = []; await window.__lw.spielstaende.schreiben(n, JSON.stringify(d)); return n; }""")
            neue_simulation(K); b_ = K.evaluate(SPIEL, [1, True]); K.wait_for_timeout(2600); n = K.evaluate(NAMEN); s = K.evaluate(STAENDE)
            check(s.get(hand + " (2)", {}).get("ids") == a and s[hand]["ids"] == [], f"von Hand unter demselben Namen gespeichert: bleibt, das Spiel bekommt „(2)“ ({n[:3]})")
            alt = sorted(x for x in n if " alt " in x); check(alt == [f"Vorheriges Spiel – alt {i:02d}" for i in range(4, 13)], f"die 10 neuesten selbst angelegten bleiben ({alt})")
            check("Mein Lieblingsspiel" in n and "Vorheriges Spiel – behalten" in n and len(n) == 13, f"umbenannte und von Hand gespeicherte werden nie gelöscht ({n})")
            # Ablegen geht nicht: Ordner nicht beschreibbar
            zum_menue(K); neue_simulation(K); K.evaluate("""() => { window.__put = IDBObjectStore.prototype.put; IDBObjectStore.prototype.put = () => { throw new Error('kein Platz'); };
              window.__meldungen = []; new MutationObserver((l) => { for (const m of l) for (const x of m.addedNodes) if (x.classList?.contains('toast')) window.__meldungen.push(x.textContent); }).observe(document.body, { childList: true }); }""")
            c = K.evaluate(SPIEL, [1, True]); K.wait_for_timeout(7000); m1 = K.evaluate("() => window.__meldungen"); K.screenshot(path=f"{S}/b102_ablegen.png")
            check(K.evaluate(SICH)["ids"] == b_ and K.evaluate(NAMEN) == n, "Ablegen geht nicht: die Sicherung wird nicht überschrieben")
            check(len(m1) == 1 and "vorheriges Spiel" in m1[0] and "Platz" in m1[0], f"… eine verständliche Meldung, nicht bei jedem Versuch ({m1})")
            K.keyboard.press("Escape"); K.wait_for_selector(".smw-wurzel"); K.wait_for_timeout(500); K.click(".smw-wurzel button.sm-nav:has-text('Spielstand')"); K.wait_for_timeout(700)
            K.evaluate("() => [...document.querySelectorAll('.smw-wurzel button')].filter((b) => b.textContent.trim() === 'Laden' && b.parentElement.textContent.includes('Mein Lieblingsspiel')).pop().click()"); K.wait_for_timeout(500)
            K.click(".smw-wurzel button.sm-ja:has-text('Laden')"); K.wait_for_timeout(1000); m1 = text(K, ".smw-wurzel"); K.screenshot(path=f"{S}/b102_ablegen1.png")
            check(K.evaluate("() => window.__lw.sim.state.einsaetze.map((e) => e.id)") == c and "vorheriges Spiel lässt sich nicht" in m1, "… ein anderer Spielstand wird dann nicht geladen, das Spielmenü sagt warum")
            for _ in range(3):
                if K.locator(".smw-wurzel").count(): K.keyboard.press("Escape"); K.wait_for_timeout(700)
            K.keyboard.press("Escape"); K.wait_for_selector(".smw-wurzel"); K.wait_for_timeout(500); K.click(".smw-wurzel button:has-text('Zum Hauptmenü')"); K.wait_for_timeout(500); K.click(".smw-wurzel button.sm-ja:has-text('Zum Hauptmenü')"); K.wait_for_timeout(700)
            m1 = text(K, ".dlg-overlay"); K.screenshot(path=f"{S}/b102_ablegen2.png"); check("Sichern hat nicht geklappt" in m1 and "Trotzdem" in m1, f"… „Zum Hauptmenü“ fragt nach ({m1[:160]!r})")
            K.click(".dlg-overlay button:has-text('Abbrechen')"); K.wait_for_timeout(400); check(not K.evaluate("() => window.__lw.hauptmenue.offen()"), "… Abbrechen: das Spiel läuft weiter")
            for _ in range(3):
                if K.locator(".smw-wurzel").count(): K.keyboard.press("Escape"); K.wait_for_timeout(700)
            # Update aus der Kopfleiste und das große Update: fragen auch nach
            upd = lambda: K.inner_text(".kl-upd-lab"); los = lambda: (K.click("[data-knopf=update]") if not K.locator("[data-aktion=upd-los]").is_visible() else None, K.click("[data-aktion=upd-los]"), K.wait_for_timeout(600))
            K.evaluate("() => window.__lw.update.testen('9.9.9', 1500, true)"); K.wait_for_timeout(1200); los(); m1 = text(K, ".dlg-overlay"); K.screenshot(path=f"{S}/b102_update.png")
            check("Sichern hat nicht geklappt" in m1 and "Update" in m1 and "Trotzdem laden" in m1, f"… das Update fragt nach ({m1[:400]!r})")
            K.click(".dlg-overlay button:has-text('Abbrechen')"); K.wait_for_timeout(2500); check(upd() == "Update 9.9.9", f"… Abbrechen: es wird nichts geladen ({upd()})")
            K.evaluate("() => void window.__lw.update.installieren()"); K.wait_for_selector(".dlg-overlay"); K.click(".dlg-overlay button:has-text('Abbrechen')"); K.wait_for_timeout(500); check(K.locator(".lw-upd").count() == 0, "… auch beim großen Update")
            los(); K.click(".dlg-overlay button:has-text('Trotzdem laden')"); K.wait_for_timeout(2500); check(upd() == "Update fehlgeschlagen", f"… „Trotzdem laden“ lädt ({upd()})")
            K.evaluate("() => { IDBObjectStore.prototype.put = window.__put; }"); K.wait_for_timeout(2600)
            check(K.evaluate(SICH)["ids"] == c and K.evaluate(VORHER) == b_, "geht es wieder, wird abgelegt und gesichert")
            K.evaluate("() => window.__lw.update.testen('9.9.9', 1500)"); los(); check(K.locator(".dlg-overlay").count() == 0, "… das Update fragt dann nicht"); K.wait_for_timeout(2500); check(upd() == "Startet neu …", f"… und wird geladen ({upd()})"); K.context.close()
            # importierte Datei, die woanders selbst angelegt wurde: gehört dem Spieler, auch wenn sie die älteste ist
            Q = seite("Import"); oeffnen(Q); neue_simulation(Q); Q.evaluate(SPIEL, [1, True]); Q.evaluate(SAEEN, 10); zum_menue(Q)
            t = Q.evaluate("() => window.__lw.spielstaende.lesen('Vorheriges Spiel – alt 01.leitwerk')").replace("alt 01", "vom Freund").replace("1000000000001", "999")
            pfad = datei("Vorheriges Spiel – vom Freund.leitwerk", t); nav(Q, "Spiel starten"); Q.click("button.l-tab:has-text('Fortsetzen')"); Q.wait_for_timeout(500)
            with Q.expect_file_chooser() as fc: Q.click("text=/Spielstand importieren/")
            fc.value.set_files(pfad); Q.wait_for_timeout(1000); da = "Vorheriges Spiel – vom Freund" in Q.evaluate(NAMEN)
            neue_simulation(Q); Q.evaluate(SPIEL, [1, True]); Q.wait_for_timeout(2600); n = Q.evaluate(NAMEN)
            check('"abgelegt":"Vorheriges Spiel – vom Freund"' in t and da and "Vorheriges Spiel – vom Freund" in n and "Vorheriges Spiel – alt 01" not in n, f"importierte Datei wird nie gelöscht, die eigene älteste schon ({n})"); Q.context.close()
            # beschädigte Sicherungen: zur Seite, weiter geht es
            M = seite("Beschädigt"); oeffnen(M)
            for i, kaputt in enumerate(('{"format":"leitwerk-spielstand","version":1,"sta', '{"format":"leitwerk-spielstand","version":1,"gespeichert":7,"state":{"spielId":"x"},"store":{}}')):
                M.evaluate("(t) => localStorage.setItem('leitwerk.autosave', t)", kaputt); neue_simulation(M); d = M.evaluate(SPIEL, [1, True]); M.wait_for_timeout(2600)
                x = M.evaluate("async () => { const o = window.__lw.spielstaende, r = []; for (const d of await o.liste()) if (d.datei.startsWith('Beschädigte Sicherung – ')) r.push(await o.lesen(d.datei)); return r; }")
                check(M.evaluate(SICH)["ids"] == d and kaputt in x and len(x) == i + 1, f"beschädigte Sicherung {i + 1}: liegt zur Seite, das neue Spiel wird gesichert"); zum_menue(M)
            M.context.close()
            # die älteste Datei laden, während dabei eine neue dazukommt (Sicherung nur beim Laden, nicht im Takt): sie bleibt
            N = seite("Älteste", INIT.split("const si =")[0] + "})()"); oeffnen(N); neue_simulation(N); N.evaluate(SPIEL, [1, True]); N.evaluate(SAEEN, 10); zum_menue(N)
            neue_simulation(N); N.evaluate(SPIEL, [1, True]); spiel_laden(N, "alt 01"); n = N.evaluate(NAMEN)
            check(st(N, "L.sim.state.spielId") == "alt1" and "Vorheriges Spiel – alt 01" in n and len(n) == 11, f"älteste Datei geladen: sie wird dabei nicht gelöscht ({len(n)})"); N.context.close()

        # ---- 9) Kein Stand liegt doppelt in der Liste
        def doppelt():
            tun = lambda pg, m: pg.evaluate("(m) => { const s = window.__lw.sim, e = s.state.einsaetze[0]; return s.call('aktualisiere', e.id, { zusatz: `${e.zusatz ?? ''} ${m}`.trim() }); }", m)
            ZUSATZ = f"async () => {EIGENE}.map((x) => x.d.state.einsaetze[0].zusatz)"
            def spiel(pg, m): neue_simulation(pg); pg.evaluate(SPIEL, [1, True]); tun(pg, m)
            def von_hand(pg, name):   # Esc › Spielstand › Speichern
                pg.keyboard.press("Escape"); pg.wait_for_selector(".smw-wurzel"); pg.wait_for_timeout(500); pg.click(".smw-wurzel button.sm-nav:has-text('Spielstand')"); pg.wait_for_timeout(500)
                pg.locator(".smw-wurzel input").first.fill(name); pg.locator(".smw-wurzel button:text-is('Speichern')").first.click(); pg.wait_for_timeout(600)
                for _ in range(3):
                    if pg.locator(".smw-wurzel").count(): pg.keyboard.press("Escape"); pg.wait_for_timeout(600)
            ALT = "async () => (await window.__lw.spielstaende.liste()).filter((x) => x.datei.includes(' alt ')).length"
            # P und Q abwechselnd aus der Liste weiterspielen, dazwischen neu starten. Bis 10 Dateien ist nur noch wenig Platz
            R = seite("Abwechselnd"); oeffnen(R); spiel(R, "P"); R.evaluate(SAEEN, 7); zum_menue(R); spiel(R, "Q"); zum_menue(R)
            z = {"P": "P", "Q": "Q"}; gut = []
            for i in range(1, 6):
                g = "P" if i % 2 else "Q"; davor = z[g]
                if i % 3 == 0: oeffnen(R)
                menue_laden(R, R.evaluate(VORNAME)); tun(R, i); z[g] += f" {i}"; zum_menue(R)
                gut.append(R.evaluate(ZUSATZ)[:2] == [z["Q" if g == "P" else "P"], davor] and R.evaluate(ALT) == 7 and R.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.autosave')).state.einsaetze[0].zusatz") == z[g])
            check(all(gut), f"zwei Spiele 5-mal abwechselnd: die Liste wächst nicht, alle anderen Spiele bleiben ({gut})")
            R.context.close()
            # dasselbe mit jedes Mal anderer Einstellung: ältere Stände von P und Q weichen, das dritte Spiel Z bleibt
            E = seite("Abwechselnd mit Einstellung"); oeffnen(E); spiel(E, "Z"); zum_menue(E); spiel(E, "P"); zum_menue(E); spiel(E, "Q"); zum_menue(E)
            for i in range(1, 12):
                menue_laden(E, E.evaluate(VORNAME)); tun(E, i); E.evaluate("(t) => { const s = window.__lw.store; s.setSettings({ ...s.settings, toleranzMin: t }); }", 3 + i); E.wait_for_timeout(450); zum_menue(E)
            x = E.evaluate(ZUSATZ); check("Z" in x and len(x) == 10, f"zwei Spiele 11-mal abwechselnd, jedes Mal eine andere Einstellung: das dritte Spiel bleibt ({x})"); E.context.close()
            # jeden Abend ein neues Spiel, von Hand gespeichert
            T = seite("Von Hand"); oeffnen(T); spiel(T, "Z"); T.evaluate(SAEEN, 9); zum_menue(T)
            for i in range(1, 5): spiel(T, f"m{i}"); von_hand(T, f"Abend {i}"); zum_menue(T)
            n = T.evaluate(NAMEN); check(T.evaluate(ZUSATZ)[0] == "Z" and T.evaluate(ALT) == 9 and sum(x.startswith("Abend ") for x in n) == 4 and len(n) == 14, f"4 von Hand gespeicherte Spiele: keines liegt doppelt da, die nicht gespeicherten bleiben ({n})")
            T.evaluate("async () => { const o = window.__lw.spielstaende; for (const d of await o.liste()) if (d.datei.includes(' alt ')) await o.loeschen(d.datei); }")
            # nach dem Speichern noch etwas getan, etwas geändert oder ein Einsatz wurde fertig: Das steht nicht in der Datei
            spiel(T, "n1"); von_hand(T, "Rest 1"); tun(T, "danach"); zum_menue(T); spiel(T, "n2"); von_hand(T, "Rest 2"); T.evaluate("() => { const s = window.__lw.store; s.setSettings({ ...s.settings, toleranzMin: 9 }); }"); T.wait_for_timeout(500); zum_menue(T)
            spiel(T, "n3"); von_hand(T, "Rest 3"); T.evaluate("() => { window.__lw.sim.state.einsaetze[0].zustand = 'abgeschlossen'; }"); zum_menue(T); spiel(T, "n4"); von_hand(T, "Rest 4"); zum_menue(T); spiel(T, "n5"); zum_menue(T)
            x = T.evaluate(ZUSATZ); check(x == ["n3", "n2", "n1 danach", "Z"], f"nach dem Speichern weitergegangen: dieser Stand kommt in die Liste, sonst keiner ({x})")
            # von einer Datei aus zweimal verschieden weitergespielt: beide Wege bleiben
            for m in ("links", "rechts"): menue_laden(T, "Rest 4"); tun(T, m); zum_menue(T)
            spiel(T, "n6"); zum_menue(T); x = T.evaluate(ZUSATZ); check(x[:3] == ["n4 rechts", "n4 links", "n5"] and x[3:] == ["n3", "n2", "n1 danach", "Z"], f"von einer Datei aus zweimal verschieden weitergespielt: beide bleiben ({x})")
            # eine unlesbare Datei desselben Spiels stört nicht und bleibt liegen
            T.evaluate("async () => { const d = JSON.parse(localStorage.getItem('leitwerk.autosave')); await window.__lw.spielstaende.schreiben('b102 kaputt', JSON.stringify({ format: d.format, version: 1, info: { ...d.info, gespeichert: 1 } }).slice(0, -1) + ',\"sta'); }")
            spiel(T, "n7"); zum_menue(T); x = T.evaluate(ZUSATZ); check(x[:2] == ["n6", "n4 rechts"] and "b102 kaputt" in T.evaluate(NAMEN), f"unlesbare Datei desselben Spiels: das Spiel wird trotzdem abgelegt ({x[:2]})"); T.context.close()

        for teil in (einstellungen, notruf, spielstand, voriges, verlassen, nochmal, angesehen) if HAELFTE == 1 else (ablegen, doppelt, mitspieler):
            try: teil()
            except Exception as e: check(False, f"Abschnitt „{teil.__name__}“ abgebrochen: {' '.join(str(e).split())[:400]}")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
