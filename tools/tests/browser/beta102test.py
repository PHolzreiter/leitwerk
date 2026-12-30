# Spielertest 30.12.2026, Gruppe G3: Einstellungen, eigene Dateien, Sicherung (K2-1, F3-1, K2-2, K2-3, E2-4, K2-5)
#  1) Einstellungen der Simulation gelten nach einem Neustart weiter und gehen beim nächsten Ändern nicht verloren.
#  2) Eine fehlerhafte Notruf-Datei wird abgelehnt; steht schon eine auf der Platte, startet LeitWerk trotzdem und sagt Bescheid.
#     Eine unlesbare Speicherdatei wird vor dem Weiterspielen kopiert.
#  3) Geladener Spielstand: Änderungen im Spiel nur dort, Änderungen im Hauptmenü in den eigenen Daten.
#  4) Automatische Sicherung auch, wenn es nur Krankentransporte gibt.
# Aufruf: python3 beta102test.py <arbeitsordner> <web-build>
import copy, json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; PORT = 9003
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
INIT = """(() => { localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ einfuehrung: true, statistikHinweis: true }));
  const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 60000 ? 2000 : ms, ...a); })()"""   # Autosicherung im Test alle 2 s
PLATTE = "() => JSON.parse(localStorage.getItem('leitwerk.leitstelle') || 'null')"
AUTO = "() => { const t = localStorage.getItem('leitwerk.autosave') || Object.entries(localStorage).find(([k, v]) => /autosave/i.test(k) && v.startsWith('{'))?.[1]; if (!t) return null; const d = JSON.parse(t); return { e: d.state.einsaetze.length, kt: (d.state.kt || []).length, info: d.info, tol: d.store.einstellungen?.toleranzMin ?? null, namen: (d.store.namen || []).length }; }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def seite(name):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True)
            ctx.route("https://tickets.leitwerk.workers.dev/**", lambda r: r.abort())
            pg = ctx.new_page(); pg.set_default_timeout(8000); pg.on("pageerror", lambda e: logs.append(f"{name}: {e}")); pg.add_init_script(INIT)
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

        for teil in (einstellungen, notruf, spielstand):
            try: teil()
            except Exception as e: check(False, f"Abschnitt „{teil.__name__}“ abgebrochen: {' '.join(str(e).split())[:400]}")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
