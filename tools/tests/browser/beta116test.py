# 1.0.5-beta (Spielertest 30.12.2026, Paket 2), Gruppe H: Spieloberfläche, Esc-Taste, Kürzel und Einsatzliste
#  Esc schließt zuerst Menüs, Aufklapper und Vollbild, legt erst danach auf und verlässt Felder · F5 und Strg+R laden nie neu · Strg+F ·
#  „Es kommen“ zählt mit · klingelnder Notruf nach der Hotline · Einsatzliste: Code und Zeit lesbar, „Adresse prüfen“ · Zusammenlegen
#  mit Rückfrage · Knöpfe unten frei · Großeinsatz drängt sich nicht vor die Abfrage, Vorschlag nach dem Bereitstellungsraum ·
#  Anordnung mitten im Gespräch · eigenes Fenster · Erfolgsmeldung · Sonne und Zeitzone · viele erledigte Einsätze.
# Aufruf: python3 beta116test.py <arbeitsordner> <web-build>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
S, DIST = sys.argv[1], sys.argv[2]; PORTS = (9049, 9050)
srv = [subprocess.Popen([sys.executable, "-m", "http.server", str(p), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for p in PORTS]
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
def teil(name, f):
    print("---", name, flush=True)
    try: f()
    except Exception as e: check(False, f"{name} abgebrochen: {str(e)[:300]}")

# Spielzeit in Schritten weiterstellen (wie im Großschaden-Test)
HELFER = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "gstest.py"), encoding="utf-8").read().split('HELFER = """')[1].split('"""')[0]
INIT = """// Notfall mit Anruf (Rufhilfe-Einsätze kommen ohne)
window.__notruf = async () => { for (;;) { const e = await window.__lw.sim.generiere('dringend'); if (e?.anruf?.status === 'klingelt') return e; window.__lw.sim.state.einsaetze = window.__lw.sim.state.einsaetze.filter((x) => x !== e); } };
if (!localStorage.getItem('b116')) { localStorage.setItem('b116', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ einfuehrung: true, einfDispo: true, statistikHinweis: true, animationen: false })); }
new MutationObserver((l) => { for (const m of l) for (const n of m.addedNodes) if (n.classList?.contains('toast')) (window.__toasts ??= []).push(n.textContent); }).observe(document, { childList: true, subtree: true });"""
RUHE = "() => { const L = window.__lw, st = structuredClone(L.store.settings); Object.assign(st, { generatorAktiv: false, ktAktiv: false, acnAktiv: false, tempoBeiNotruf: false }); L.store.setSettings(st); L.kiPrefsSetzen({ aktiv: false }); L.sim.funkFestNach = 0; }"
VORNE = "(id) => { const p = window.__lw.dock.getPanel(id); return !!p && p.group.activePanel === p; }"
# Notruf annehmen; Status des Anrufs
RUF = """async () => { const L = window.__lw, s = L.sim; const e = await window.__notruf(); await s.call('anrufAnnehmen', e.id); L.sel.waehle('einsatz', e.id, { maske: false }); L.panelZeigen('abfrage'); await new Promise((r) => setTimeout(r, 500)); return e.id; }"""
AN = "(id) => window.__lw.sim.einsatz(id).anruf.status"
LEER = "() => { const s = window.__lw.sim; for (const e of s.state.einsaetze) if (e.anruf) e.anruf.status = 'beendet'; s.state.einsaetze = []; s.state.kt = []; for (const f of Object.values(s.state.fahrzeuge)) f.einsatzId = null; s.emit(); }"
# n offene Notfälle mit Adresse (ohne Anruf), wie von Hand angelegt
ORT = """async ([lat, lon, label]) => { const s = window.__lw.sim; const e = await window.__notruf(); await s.call('anrufAnnehmen', e.id); await s.call('anrufBeenden', e.id); await s.call('aktualisiere', e.id, { adresse: { lat, lon, label }, code: e.wahr.code }); return e.id; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def neu(port=9049, **ctx):
            c = b.new_context(**{"viewport": {"width": 1500, "height": 950}, **ctx}); c.route("https://*.workers.dev/**", lambda r: r.abort()); c.add_init_script(INIT)
            g = c.new_page(); g.set_default_timeout(7000); g.on("pageerror", lambda e: logs.append(str(e)))
            g.goto(f"http://localhost:{port}/?debug&seed=116"); g.wait_for_function("() => Object.keys(window.__lw?.sim.state.fahrzeuge ?? {}).length > 50", timeout=20000); g.wait_for_timeout(800)
            g.evaluate(RUHE); g.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); g.wait_for_timeout(900); return g
        A = neu(); smw = "() => !!document.querySelector('.smw-wurzel:not(.zu)')"
        ew = lambda js, arg=None: A.evaluate(js, arg)
        warte = lambda ms: A.wait_for_timeout(ms)
        def esc(): A.keyboard.press("Escape"); warte(150)
        def weg(): ew("() => document.activeElement?.blur()")

        def escape():
            i = ew(RUF); liste = A.locator(".k-Einsatzliste")
            offen = lambda sel: A.locator(sel).count() > 0
            for name, auf, sel in [("„+ Neu“", lambda: liste.locator("button:has-text('Neu')").first.click(), ".k-Einsatzliste .menue"), ("Karte › Ebenen", lambda: A.locator(".ebenen-k").first.click(), ".k-ebenen"),
                                   ("Karte › Rechtsklick", lambda: A.locator(".k-map").first.click(button="right", position={"x": 60, "y": 200}), ".k-Karte .ctx"), ("Funkregeln", lambda: A.locator("[data-panel=funk] button:has-text('Funkregeln')").first.click(), "[data-panel=funk] .hilfe"),
                                   ("Vollbild", lambda: ew("() => window.__lw.dock.getPanel('karte').api.maximize()"), None)]:
                auf(); warte(250); weg(); ist = (lambda: ew("() => window.__lw.dock.hasMaximizedGroup()")) if sel is None else (lambda: offen(sel))
                vor = ist(); esc(); check(vor and not ist() and ew(AN, i) == "aktiv", f"{name}: Esc schließt nur das, der Anruf läuft weiter")
                esc(); check(ew(AN, i) == "aktiv" and not ew(smw), f"{name}: gleich noch einmal Esc legt nicht auf"); warte(1500)
            A.locator("[data-knopf=fenster]").first.click(); warte(700); esc(); warte(700); esc(); check(ew(AN, i) == "aktiv", "Kopfleiste: zweimal Esc legt nicht auf"); warte(1500)
            esc(); warte(300); check(ew(AN, i) == "beendet", "danach legt Esc auf")
            liste.locator("button:has-text('Neu')").first.click(); warte(200); A.locator("[data-panel=einsatz]").first.click(position={"x": 200, "y": 30}); warte(200)
            check(not offen(".k-Einsatzliste .menue"), "Klick in ein anderes Fenster schließt „+ Neu“ auch")
            feld = liste.locator("input").first; feld.click(); feld.fill("Krems"); esc(); ohne = ew("() => document.activeElement === document.body"); zu = not ew(smw); warte(100); esc(); warte(300)
            check(ohne and zu and ew(smw) and feld.input_value() == "Krems", "Esc im Suchfeld verlässt das Feld, das nächste öffnet das Spielmenü"); esc(); warte(500); feld.fill("")
        teil("Esc", escape)

        # zweimal Esc aus Gewohnheit, der Cursor steht in einem Feld
        def felder():
            M = "[data-panel=einsatz] "
            def maske(i): ew("(id) => { window.__lw.sel.waehle('einsatz', id); window.__lw.panelZeigen('einsatz'); }", i); warte(600)
            def code(i): maske(i); A.locator(M + "[aria-expanded]:visible").first.click()
            def suchen(i): maske(i); A.locator(M + "button:visible:has-text('Suchen')").first.click()
            def liste(i): A.locator(".k-Einsatzliste input").first.click()
            def strgf(i): weg(); A.keyboard.press("Control+f")
            def abfrage(i):
                A.locator("[data-panel=abfrage] section.fe").first.focus()
                for _ in range(6):
                    if A.locator("[data-panel=abfrage] .f-eing:visible").count(): break
                    A.keyboard.press("ArrowDown"); warte(150)
                A.locator("[data-panel=abfrage] .f-eing:visible").first.click(); A.keyboard.type("0664 12")
            for name, auf in [("Code ändern", code), ("Fahrzeuge › Suchen", suchen), ("Suchfeld der Einsatzliste", liste), ("Strg+F", strgf), ("Antwortfeld der Abfrage", abfrage)]:
                ew(LEER); i = ew(RUF); auf(i); warte(400); im = ew("() => document.activeElement.matches('input, textarea')")
                esc(); eins = ew(AN, i); warte(100); esc(); check(im and eins == "aktiv" and ew(AN, i) == "aktiv" and not ew(smw), f"{name}: zweimal Esc legt nicht auf (im Feld: {im})")
            warte(1600); weg(); esc(); warte(300); check(ew(AN, i) == "beendet", "nach einer Pause legt Esc wieder auf"); ew(LEER)
        teil("Esc im Feld", felder)

        def tasten():
            ew("() => { window.__neu = []; window.addEventListener('keydown', (e) => window.__neu.push([e.key, e.defaultPrevented])); }")
            ew("() => window.__lw.sim.pause?.()"); A.locator("[data-knopf=fehler]").first.click(); warte(500)
            n = ew("() => window.__lw.sim.state.einsaetze.length")
            for t in ("F5", "Control+r", "Control+F5", "Control+Shift+R"): A.keyboard.press(t)
            l = [x for x in ew("() => window.__neu") if x[0] in ("F5", "r", "R")]; check(len(l) == 4 and all(x[1] for x in l) and ew("() => window.__lw.sim.state.einsaetze.length") == n, f"F5 und Strg+R laden auch bei offener Klappe nicht neu ({l})")
            esc(); warte(800); weg(); A.keyboard.press("Control+f"); warte(300); A.keyboard.type("75/0"); warte(200)
            check(A.locator("[data-panel=fahrzeuge] .f-such input").first.input_value() == "75/0", "Strg+F: der Text landet im Suchfeld der Fahrzeuge"); A.locator("[data-panel=fahrzeuge] .f-such input").first.fill("")
            check("Es kommen" in A.locator(".kl-neu").text_content(), "Kopfleiste: „Es kommen“ statt „Neu“")
            chip = A.locator(".kl-neu [data-art]").first; chip.hover(); warte(200); vor = A.locator(".kl-tip").inner_text(); chip.click(); warte(400); nach = A.locator(".kl-tip").inner_text(); chip.click(); warte(200); A.mouse.move(700, 600)
            check(vor != nach and "von 4" in nach, f"der Hinweis zählt beim Umschalten mit ({vor[-14:]} / {nach[-14:]})")
        teil("Tasten und Kopfleiste", tasten)

        def liste():
            ew(LEER); ew("async () => { const s = window.__lw.sim; await s.generiereKt('online'); const k = await s.generiereKt('online'); k.d.abholung = s.state.zeit + 7200e3; k.d.sofort = false; s.emit(); }")
            i = ew(ORT, [48.41, 15.6, "Schulgasse 4, 3500 Krems"]); warte(900)
            eng = ew("() => [...document.querySelectorAll('.k-Einsatzliste .cdt, .k-Einsatzliste .zst, .k-Einsatzliste .zab')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent)")
            zab = ew("() => [...document.querySelectorAll('.k-Einsatzliste .zab')].map((x) => x.textContent)"); n = ew("() => document.querySelectorAll('.k-Einsatzliste .cdt').length")
            check(n >= 3 and not eng and zab and all(t.startswith("ab ") for t in zab), f"1500 breit: Code, Zustand und Abholzeit ganz zu lesen ({n}, {zab}, abgeschnitten: {eng})"); A.screenshot(path=f"{S}/b116_liste.png")
            # Besatzung findet niemanden
            ew("async (id) => { const s = window.__lw.sim; const v = (await s.vorschlaege(id)).find((x) => x.fz.rmTyp === 'RTW' && !x.hinweis); await s.call('alarmiere', id, [v.fz.id]); const f = s.state.fahrzeuge[v.fz.id]; f.status = 'amBO'; f.phase = 'suche'; f.phaseEnde = s.state.zeit + 6e5; s.einsatz(id).adressePruefen = true; window.__lw.sel.waehle('einsatz', id); s.emit(); }", i); warte(1200)
            check("Adresse prüfen" in A.locator(f".k-Einsatzliste .ez[data-id='{i}'] .zst").inner_text(), "Einsatzliste: „Adresse prüfen“ statt „am BO“")
            band = A.locator(".ew-maske .band.rot"); t = band.first.inner_text(); check("Kein Patient an dieser Adresse" in t and "Zurückrufen" in t, "RD-Übersicht: rotes Band mit „Zurückrufen“ und „Ort ändern“"); A.screenshot(path=f"{S}/b116_adresse.png")
            band.locator("button:has-text('Ort ändern')").click(); warte(300); check(ew("() => document.activeElement?.tagName") == "INPUT", "„Ort ändern“ öffnet die Ortssuche"); weg()
            # Fußleiste frei, egal wie hoch der Inhalt ist und wo man steht
            zu = []
            for h in (950, 870, 800, 900):
                A.set_viewport_size({"width": 1500, "height": h}); warte(350)
                zu += ew("() => { const r = []; const m = document.querySelector('[data-panel=einsatz] .ew-maske'); const roll = [m, ...m.querySelectorAll('*')].filter((x) => x.scrollHeight > x.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(x).overflowY) && x.querySelector('.fuss')); for (let i = 0; i <= 12; i++) { for (const x of roll) x.scrollTop = (x.scrollHeight - x.clientHeight) * i / 12; for (const k of m.querySelectorAll('.fuss button')) { const q = k.getBoundingClientRect(); if (!q.width) continue; const z = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); if (!k.contains(z)) r.push(k.textContent + ' ← ' + z?.className); } } return r; }")
            check(not zu, f"Knöpfe unten nie vom Tabellenkopf verdeckt ({zu[:3]})"); A.set_viewport_size({"width": 1500, "height": 950}); warte(300)
            # zwei Notfälle in der Nähe
            ew(LEER); a1 = ew(ORT, [48.41, 15.6, "Schulgasse 4, 3500 Krems"]); ew("() => { window.__lw.sim.state.zeit += 60000; }"); a2 = ew(ORT, [48.4108, 15.6, "Ringstraße 9, 3500 Krems"]); ew("(id) => window.__lw.sel.waehle('einsatz', id)", a2); warte(900)
            t = A.locator(".ew-maske .band.gelb").first.inner_text(); check("In der Nähe (90 m)" in t, f"andere Straße: „In der Nähe (90 m)“ ({t[:60]})")
            zl = A.locator(".ew-maske .band.gelb button:has-text('Zusammenlegen')"); zl.click(); warte(300); d = A.locator(".dlg").inner_text(); A.screenshot(path=f"{S}/b116_zusammen.png")
            check("Schulgasse 4" in d and "Ringstraße 9" in d, "Rückfrage zeigt beide Einsätze"); A.locator(".dlg button:has-text('Abbrechen')").click(); warte(300); check(not ew("(id) => window.__lw.sim.einsatz(id).zusammengelegt", a2), "Abbrechen: nichts zusammengelegt")
            zl.click(); warte(300); A.locator(".dlg button:has-text('Zusammenlegen')").click(); warte(500); check(ew("(id) => window.__lw.sim.einsatz(id).zusammengelegt", a2) == a1, "Bestätigt: zusammengelegt")
            ew("() => { window.__lw.sim.state.zeit += 60000; }"); a3 = ew(ORT, [48.4108, 15.6, "Ringstraße 9, 3500 Krems"]); ew("async (id) => { const s = window.__lw.sim; const v = (await s.vorschlaege(id)).find((x) => x.fz.rmTyp === 'RTW' && !x.hinweis); await s.call('alarmiere', id, [v.fz.id]); window.__toasts = []; window.__lw.sel.waehle('einsatz', id); }", a3); warte(800)
            k = A.locator("[data-panel=einsatz] .fuss button:visible:has-text('Zusammenlegen')")
            if k.count(): k.first.click()
            else: A.locator("[data-panel=einsatz] .fuss button[aria-expanded]:visible").first.click(); warte(200); A.locator("[data-panel=einsatz] .fuss .dd-z:has-text('Zusammenlegen')").dispatch_event("mousedown")
            warte(300); t = ew("() => (window.__toasts || []).join(' ')"); check("schon Fahrzeuge alarmiert" in t, f"mit Fahrzeugen: der wahre Grund ({t[:70]})")
        teil("Einsatzliste und RD-Übersicht", liste)

        def telefon():
            ew(LEER); ew("() => window.__lw.sim.start?.()")
            k = ew("async () => { const L = window.__lw, s = L.sim; const k = await s.generiereKt('hotline'); await s.call('ktAnrufAnnehmen', k.id); L.sel.waehle('kt', k.id, { maske: false }); L.panelZeigen('abfrage'); await new Promise((r) => setTimeout(r, 600)); window.__e = (await window.__notruf()).id; return k.id; }"); warte(900)
            check(ew("() => { const z = document.querySelector('[data-panel=abfrage]') && [...document.querySelectorAll('.lw-tab')].find((t) => t.textContent.includes('Abfrage')); const n = z?.querySelector('.lw-bdg:not([hidden])'); const r = n?.getBoundingClientRect(), t = z?.closest('.dv-tab').getBoundingClientRect(); return !!n && r.right <= t.right + 1; }"), "Zahl am Reiter „Abfrage“ ganz zu sehen"); A.screenshot(path=f"{S}/b116_klingelt.png")
            A.locator("[data-panel=abfrage] button:visible:has-text('Auflegen')").first.click(); warte(900)
            check(ew("(id) => window.__lw.sim.ktAuftrag(id).anruf.status", k) == "beendet" and ew(VORNE, "abfrage") and A.locator("[data-panel=abfrage] button:visible:has-text('Abheben')").count() > 0, "nach der Hotline: der klingelnde Notruf steht vorne")
        teil("Klingelt nach der Hotline", telefon)

        def pfeil():
            C = neu(viewport={"width": 1440, "height": 900}); C.evaluate(LEER); C.evaluate("() => window.__lw.vorlage(0)"); C.wait_for_timeout(1000)
            farbe = "() => { const t = [...document.querySelectorAll('.lw-dock .lw-tab')].find((x) => x.textContent.includes('Abfrage')); const d = t.closest('.dv-tabs-and-actions-container').querySelector('.dv-tabs-overflow-dropdown-default'); return [t.classList.contains('verdeckt'), !!d && getComputedStyle(d).color === 'rgb(255, 255, 255)']; }"
            C.evaluate("() => window.__lw.panelZeigen('abfrage')"); C.wait_for_timeout(500); C.evaluate("() => window.__lw.panelZeigen('einsatz')"); C.wait_for_timeout(600); ruhig = C.evaluate(farbe)
            # Liste hinter dem Pfeil einmal auf und zu: der Reiter wird danach weiter nachgeführt
            C.locator(".dv-tabs-and-actions-container:has(.lw-tab.verdeckt) .dv-tabs-overflow-dropdown-default").last.click(); C.wait_for_timeout(300); C.mouse.click(700, 700); C.wait_for_timeout(300)
            C.evaluate("async () => { await window.__notruf(); window.__lw.sim.emit(); }"); C.wait_for_timeout(1000); C.evaluate("() => window.__lw.panelZeigen('einsatz')"); C.wait_for_timeout(700)
            r = C.evaluate(farbe); check(ruhig == [True, False] and r == [True, True], f"1440 breit: klingelt es im verdeckten Reiter „Abfrage“, wird der Pfeil rot ({ruhig} → {r})"); C.screenshot(path=f"{S}/b116_pfeil.png")
            C.evaluate("() => window.__lw.panelZeigen('abfrage')"); C.wait_for_timeout(600); r = C.evaluate(farbe); check(r == [False, False], f"steht die Abfrage vorne, ist der Pfeil wieder ruhig ({r})"); C.context.close()
        teil("Klingelt im verdeckten Reiter", pfeil)

        def erfolg():
            ew("() => { window.__em = 0; new MutationObserver(() => { if (document.querySelector('.em')) window.__em++; }).observe(document.body, { childList: true }); window.__lw.konto.melden([{ grad: 2 }]); }"); warte(1500)
            check(ew("() => window.__em") == 0, "solange ein Notruf klingelt, wartet die Erfolgsmeldung")
            ew("async () => { const s = window.__lw.sim; await s.call('anrufAnnehmen', window.__e); await s.call('anrufBeenden', window.__e); }"); A.wait_for_selector(".em", timeout=5000); check(True, "danach kommt sie")
            i = ew(RUF); check(ew(AN, i) == "aktiv" and A.locator(".em").count() == 0, "beginnt ein Gespräch, verschwindet sie sofort"); ew("(id) => window.__lw.sim.call('anrufBeenden', id)", i); warte(300)
        teil("Erfolgsmeldung", erfolg)

        def anordnung():
            ew(LEER); i = ew(RUF); ew("() => window.__lw.dock.getPanel('funk') || window.__lw.panelZeigen('funk')"); warte(300)
            frage = "() => document.querySelector('[data-panel=abfrage] .f-text, [data-panel=abfrage] .frage, [data-panel=abfrage] h2')?.textContent"
            ab = A.locator("[data-panel=abfrage]"); ab.locator("section.fe").first.focus(); vor = ew(frage)
            for _ in range(2): A.keyboard.press("ArrowDown"); warte(150)
            f2 = ew(frage); s = A.locator("[data-panel=fahrzeuge] .f-such input, .k-Einsatzliste input").first; s.fill("75/0"); warte(200)
            ew("() => window.__lw.vorlage(0)"); warte(900)
            check(ew(VORNE, "abfrage"), "andere Anordnung im Gespräch: die Abfrage bleibt offen und vorne"); check(f2 and vor != f2 and ew(frage) == f2, f"bei derselben Frage ({f2})")
            check("75/0" in ew("() => [...document.querySelectorAll('[data-panel=fahrzeuge] .f-such input, .k-Einsatzliste input')].map((x) => x.value)"), "der Suchtext bleibt"); ew("(id) => window.__lw.sim.call('anrufBeenden', id)", i)
            ew("() => { for (const x of document.querySelectorAll('[data-panel=fahrzeuge] .f-such input, .k-Einsatzliste input')) { x.value = ''; x.dispatchEvent(new Event('input', { bubbles: true })); } }")
        teil("Anordnung im Gespräch", anordnung)

        def reiter():
            # ein Gespräch läuft, zwei Notrufe klingeln: Der offene Reiter bleibt ganz zu sehen, der Pfeil daneben meldet nur Verdecktes
            G = neu(); G.evaluate("() => window.__lw.vorlage(0)"); G.wait_for_timeout(700)
            MASS = """() => { const t = [...document.querySelectorAll('.dv-tab')].find((x) => x.classList.contains('dv-active-tab') && x.textContent.includes('Abfrage')); if (!t) return null; const r = t.getBoundingClientRect(), k = t.closest('.dv-tabs-container').getBoundingClientRect(), n = t.closest('.dv-tabs-and-actions-container').querySelector('.dv-tabs-overflow-dropdown-default');
              return { zahl: t.querySelector('.lw-bdg:not([hidden])')?.textContent ?? '', links: Math.round(r.left - k.left), rechts: Math.round(k.right - r.right), pfeil: n ? getComputedStyle(n).animationName : 'none' }; }"""
            for w in (1440, 1500, 1600):
                G.set_viewport_size({"width": w, "height": 900}); G.evaluate(LEER); G.wait_for_timeout(300); G.evaluate(RUF); G.evaluate("async () => { await window.__notruf(); await window.__notruf(); window.__lw.sim.emit(); }"); G.wait_for_timeout(900)
                r = G.evaluate(MASS); check(bool(r) and r["zahl"] != "" and r["links"] >= -1 and r["rechts"] >= -1 and r["pfeil"] == "none", f"{w} Pixel: Der offene Reiter „Abfrage“ ist samt Zahl ganz zu sehen, der Pfeil daneben ist ruhig ({r})")
            # Einsatzarten in der Pause ausschalten: Der Hinweis kommt sofort
            G.evaluate(LEER); G.evaluate("() => { const L = window.__lw, st = structuredClone(L.store.settings); st.rdAktiv = true; L.store.setSettings(st); L.sim.pause(); }"); G.wait_for_timeout(900); t = lambda: G.locator(".ew-einsatzliste").first.inner_text(); vor = "keine Einsatzarten" in t()
            G.evaluate("() => { const L = window.__lw, st = structuredClone(L.store.settings); Object.assign(st, { rdAktiv: false, ktAktiv: false, sekAktiv: false, acnAktiv: false }); L.store.setSettings(st); }"); G.wait_for_timeout(900)
            check(not vor and "keine Einsatzarten" in t() and "„Es kommen“" in t(), f"in der Pause alle Einsatzarten aus: Die Einsatzliste sagt es sofort ({vor}, {t()[-140:]!r})"); G.context.close()
        teil("Reiter und Hinweis", reiter)

        def gross():
            ew(LEER); i = ew("""async () => { const L = window.__lw, s = L.sim; s.state.zeit = Date.parse('2026-10-20T07:10:00'); const id = await s.grossschadenAusloesen('gs_auffahr_b'); await s.call('anrufAnnehmen', id); L.sel.waehle('einsatz', id, { maske: false }); L.panelZeigen('abfrage');
                await new Promise((r) => setTimeout(r, 400)); await s.call('abfrageSetze', id, 'anzahl_patienten', '6-10'); return id; }"""); warte(900)
            da = "() => !!window.__lw.dock.getPanel('grosseinsatz')"
            check(ew(da) and ew(VORNE, "abfrage") and not ew(VORNE, "grosseinsatz"), "Großeinsatz mitten in der Abfrage: Reiter kommt dazu, die Abfrage bleibt vorne")
            check(ew("() => [...document.querySelectorAll('.lw-tab')].some((t) => t.textContent.includes('Großeinsatz') && t.querySelector('.lw-bdg:not([hidden])')?.textContent === '!')"), "am Reiter blinkt „!“")
            ew("async (id) => { const s = window.__lw.sim, e = s.einsatz(id); await s.call('aktualisiere', id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse }, code: e.wahr.code }); await s.call('anrufBeenden', id); }", i); warte(700)
            check(ew(VORNE, "grosseinsatz"), "nach dem Auflegen kommt der Großeinsatz nach vorne")
            ew("async (id) => { const L = window.__lw, s = L.sim; const v = await s.vorschlaege(id); await s.call('alarmiere', id, s.empfehlung(id, v).ids); L.sel.waehle('einsatz', id); L.panelZeigen('einsatz'); }", i); warte(1800)
            gew = lambda: ew("() => document.querySelectorAll('[data-panel=einsatz] .lz.gew').length"); vor = gew(); ew("async (id) => { const s = window.__lw.sim; await s.call('gsBr', id, s.gsBrVorschlag(id)); }", i); warte(2500)
            check(vor == 0 and gew() > 0, f"Bereitstellungsraum festgelegt: die nächsten Fahrzeuge sind vorgewählt ({vor} → {gew()})"); check(ew("() => { const z = document.querySelector('[data-panel=einsatz] .lz.gew'), s = getComputedStyle(z); return s.opacity === '1' && s.boxShadow.includes('inset') && getComputedStyle(z.firstElementChild).opacity < 1; }"), "gewählte Zeile: Inhalt blass, blauer Balken kräftig"); A.screenshot(path=f"{S}/b116_vorschlag.png")
            ew(HELFER); ph = ew("async (id) => { const s = window.__lw.sim, e = s.einsatz(id); for (let i = 0; i < 160 && !(e.gs.phase === 'lage' && Object.keys(e.gs.kinder).length >= 3); i++) await window.__gs.schritt(15000); s.emit(); window.__lw.panelZeigen('grosseinsatz'); return e.gs.phase; }", i); warte(700)
            # weitere Anrufer zum selben Unfall holen die Abfrage zu Recht nach vorne: hier ausblenden
            ew("() => { const s = window.__lw.sim; for (const e of s.state.einsaetze) if (e.anruf?.status === 'klingelt') e.anruf.status = 'verpasst'; s.emit(); window.__lw.panelZeigen('grosseinsatz'); }"); warte(300)
            A.locator(".gs-ew button:has-text('Patienten')").first.click(); warte(700)
            r = ew("() => { const z = [...document.querySelectorAll('.gs-ew .pz')]; const u = []; for (const x of z) { const s = x.querySelector('.stnd') ?? x.children[1], k = x.querySelectorAll('.khz button'); for (const b of k) { const q = b.getBoundingClientRect(), w = s.getBoundingClientRect(); if (q.left < w.right - 1 && q.top < w.bottom && q.bottom > w.top) u.push(b.textContent); } } return { z: z.length, k: document.querySelectorAll('.gs-ew .khz button').length, u }; }")
            check(r["z"] > 0 and r["k"] > 0 and not r["u"], f"Patientenliste: Knöpfe liegen nicht auf dem Text ({r})"); A.screenshot(path=f"{S}/b116_patienten.png")
        teil("Großeinsatz", gross)

        def fenster():
            ew(LEER); ew("() => window.__lw.vorlage(0)"); warte(700); neue = []; A.context.on("page", lambda g: neue.append(g)); vorher = set(ew("() => window.__lw.dock.panels.map((p) => p.id)"))
            A.locator(".dv-groupview:has(.lw-tab:has-text('RD-Übersicht')) [title='In neuem Fenster öffnen']").first.dblclick(); warte(3500)
            weg_ = vorher - set(ew("() => window.__lw.dock.panels.map((p) => p.id)")); check(len(neue) == 1 and len(weg_) == 1, f"Doppelklick: genau ein Fenster geht auf ({len(neue)}, {weg_})")
            for n in neue: n.close(run_before_unload=True)
            warte(2500); check(set(ew("() => window.__lw.dock.panels.map((p) => p.id)")) == vorher, "Fensterkreuz: der Reiter ist wieder im Hauptfenster")
        teil("Eigenes Fenster", fenster)

        def viele():
            ew(LEER); i = ew(ORT, [48.41, 15.6, "Schulgasse 4, 3500 Krems"]); ew("() => window.__lw.sim.pause?.()")
            n = ew("""async (id) => { const s = window.__lw.sim, e = s.einsatz(id); for (let k = 0; k < 400; k++) s.state.einsaetze.push({ ...structuredClone(e), id: 'alt' + k, zustand: 'abgeschlossen' });
                const echt = s.state.fahrzeuge; let n = 0; s.state.fahrzeuge = new Proxy(echt, { ownKeys: (t) => { n++; return Reflect.ownKeys(t); } }); s.emit(); await new Promise((r) => setTimeout(r, 900)); s.state.fahrzeuge = echt; return n; }""", i)
            check(0 < n < 400, f"400 erledigte Einsätze: die Liste geht die Fahrzeuge nicht für jeden einzeln durch ({n} Durchgänge)")
        teil("Viele Einsätze", viele); A.context.close()

        def sonne():
            N = neu(9050, timezone_id="America/New_York", locale="en-US")
            r = N.evaluate("""() => { const L = window.__lw, s = L.sim; const f = Object.values(s.state.fahrzeuge).find((x) => x.kategorie === 'NAH' && !x.nachtflug); s.setWetter('klar');
                const nacht = (d) => { s.state.zeit = new Date(d).getTime(); return /Nacht/i.test(String(s.flugHindernis(f) ?? '')); }; const erste = (t, von, bis, w) => { for (let m = von; m <= bis; m++) if (nacht(new Date(t + 'T00:00:00').getTime() + m * 60000) === w) return m; return -1; };
                const spiel = (t) => { const z = L.dienst.sonnenZeiten(new Date(t + 'T12:00:00'), f.heim.lat, f.heim.lon); return [z.auf - erste(t, 200, 700, false), erste(t, 800, 1430, true) - z.unter]; };
                return { juni16: nacht('2026-06-21T16:00:00'), juni2: nacht('2026-06-21T02:00:00'), feb: spiel('2026-02-12'), nov: spiel('2026-11-03'), wien: L.dienst.sonnenZeiten(new Date('2026-06-21T12:00:00'), 48.2, 15.63) }; }""")
            check(not r["juni16"] and r["juni2"], "Rechner in New York: um 16 Uhr im Juni ist es hell, um 2 Uhr dunkel"); check(all(29 <= x <= 32 for x in r["feb"] + r["nov"]), f"Tag-Hubschrauber: das ganze Jahr 30 Minuten Spielraum ({r['feb']}, {r['nov']})"); check(290 < r["wien"]["auf"] < 305 and 1255 < r["wien"]["unter"] < 1270, f"Sonne am 21. Juni von etwa 4:57 bis 21:02 ({r['wien']})")
            sym = lambda t: N.evaluate("async (t) => { const s = window.__lw.sim; s.state.zeit = new Date(t).getTime(); s.emit(); await new Promise((r) => setTimeout(r, 1300)); return document.querySelector('.kl-wsymbol').innerHTML; }", t)
            tag, abend, sommer = sym("2026-12-30T12:00:00"), sym("2026-12-30T17:30:00"), sym("2026-06-21T20:30:00"); check(tag != abend and sommer == tag, "Wetter: im Winter um 17:30 Uhr Mond, im Juni um 20:30 Uhr Sonne"); N.context.close()
        teil("Sonne und Zeitzone", sonne)
        b.close()
finally:
    for x in srv: x.terminate()
for l in logs: print("SEITE", l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
