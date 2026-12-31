# 1.0.6-beta (Spielertest 30.12.2026), Gruppe G: Hauptmenü, Einführung und Texte
#  Einführung: ohne Mikrofon weiter, Krankentransporte erklärt, Schalter für die anonyme Statistik am Ende · danach Funk auf „Text“
#  Hauptmenü: kleine Fenster, Fenster der Fußzeile, Tab bleibt im Menü, Enter und Q, Hinweis ohne Einsatzarten, Überschrift im Check
#  Texte: jeder genannte Weg in die Einstellungen stimmt, „Endgrund“, „Multiplayer“ und „Host“
#  Statistik: erst nach der Antwort senden, ausgeschaltete Zeit nie · leere leitstelle.json nimmt die vorige Fassung
# Aufruf: python3 beta115test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; PORT, PORT2 = 9047, 9048
SRC = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "src"))
srv = [subprocess.Popen([sys.executable, "-m", "http.server", str(p), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for p in (PORT, PORT2)]
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
def teil(name, f):
    global fails
    print("---", name, flush=True)
    try: f()
    except Exception as e: print("FEHLER", name, "abgebrochen:", str(e)[:400], flush=True); fails += 1
PERS = "() => JSON.parse(localStorage.getItem('leitwerk.persoenlich') || '{}')"
FERTIG = {"einfuehrung": True, "einfDispo": True, "einfPilot": True, "einfFreunde": True, "statistikHinweis": True, "animationen": False, "thema": "hell"}
MENUE = "() => { const h = window.__lw.hauptmenue; if (h.offen()) h.schliessen(false); h.zeigen(undefined, { splash: false }); }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def seite(pers=FERTIG, url="?debug&seed=115", groesse=(1440, 900), port=PORT, extra=""):
            c = b.new_context(viewport={"width": groesse[0], "height": groesse[1]}); c.route(re.compile(r"^https://"), lambda r: r.abort())
            c.add_init_script(f"if (!localStorage.getItem('b115')) {{ localStorage.setItem('b115', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({json.dumps(pers)})); {extra} }}")
            A = c.new_page(); A.set_default_timeout(7000); A.on("pageerror", lambda e: logs.append(str(e))); A.goto(f"http://localhost:{port}/{url}")
            A.wait_for_function("() => window.__lw?.hauptmenue && Object.keys(window.__lw.sim.state.fahrzeuge).length > 50", timeout=20000); A.wait_for_timeout(400); return A
        def menue(A): A.evaluate(MENUE); A.wait_for_timeout(900)
        punkt = lambda A, i: (A.locator(".l-nav").nth(i).click(), A.wait_for_timeout(700))

        def einfuehrung():
            A = seite({"animationen": False}, "?debug&seed=115&einf"); menue(A)
            A.wait_for_timeout(3000); check(A.locator(".dlg-overlay").count() == 0, "neuer Spieler: kein Fenster zur Statistik mitten im Menü")
            punkt(A, 0); A.locator(".ez-weiter").click(); A.wait_for_timeout(400)
            A.locator(".ez-fenster button", has_text="Ich habe beides gehört").click(); A.wait_for_timeout(400)
            t = A.locator(".ez-inhalt").inner_text(); check("✓ ✓" not in t, "Probeton bestätigt: nur ein Häkchen")
            k = A.locator(".ez-trotzdem"); check(k.count() == 1 and "Ohne Mikrofon" in k.inner_text() and "tippen" in A.locator(".ez-fehlt").inner_text(), "ohne Mikrofon: Hinweis und Knopf zum Weitermachen")
            k.click(); A.wait_for_timeout(500)
            r = A.evaluate("() => [window.__lw.funkTest.sprachPrefs().eingabe, document.querySelector('#ez-titel').innerText]"); check(r[0] is False and r[1] == "Klingeln und Alarmtöne", f"dann ist die Spracheingabe aus und es geht weiter ({r})")
            texte = {}
            for _ in range(12):
                t = A.locator("#ez-titel").inner_text(); texte[t] = A.locator(".ez-inhalt").inner_text()
                if A.locator(".ez-weiter").inner_text().startswith("Fertig"): break
                if A.locator(".ez-trotzdem").count(): A.locator(".ez-trotzdem").click()
                else: A.locator(".ez-weiter").click()
                A.wait_for_timeout(300)
            kt = texte.get("Krankentransporte und Überstellungen", ""); check(all(x in kt for x in ("KT", "SEK", "ACN", "„Es kommen“")), "Krankentransporte, Überstellungen und ACN sind erklärt")
            check("LEO bist du" in texte.get("Mit den Fahrzeugen funken", "") and "Berufungsort" in texte.get("Fahrzeuge alarmieren", ""), "LEO, Fahrzeugnummer, BO und ZO sind erklärt")
            check("Anonyme Spielstatistik senden" in list(texte.values())[-1] and not A.evaluate(PERS).get("statistikHinweis"), "Schalter für die anonyme Statistik am Ende, bis dahin gilt nichts als beantwortet")
            A.locator(".ez-weiter").click(); A.wait_for_timeout(300); check(A.evaluate(PERS).get("statistikHinweis") is True, "nach dem Ende ist die Frage beantwortet")
            A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700); A.evaluate("() => window.__lw.panelZeigen('funk')"); A.wait_for_timeout(700)
            check(A.locator(".f-text .eing").count() > 0, "wer tippt, findet im Funk gleich das Textfeld"); A.context.close()

        def frage():
            A = seite({**FERTIG, "statistikHinweis": False}, "?debug&seed=115&einf"); menue(A); punkt(A, 3); A.wait_for_timeout(2600)
            check(A.locator(".dlg-overlay").count() == 0, "Statistik-Hinweis legt sich nicht über ein offenes Feld")
            A.keyboard.press("Escape"); A.wait_for_selector(".dlg-overlay", timeout=5000); check(not A.evaluate(PERS).get("statistikHinweis"), "Hinweis offen: noch nicht beantwortet")
            A.locator(".dlg button", has_text="Ausschalten").click(); A.wait_for_timeout(2400); r = A.evaluate(PERS); check(r.get("statistikHinweis") is True and r.get("statistikSenden") is False, "„Ausschalten“: beantwortet und aus")
            r = A.evaluate("""() => { const T = window.__lw.statistik.test; T.zuruecksetzen(); const d = T.daten(), tag = new Date().toLocaleDateString('sv');
              const w = d.tage[tag] = { ges: 600, dispo: 600, pilot: 0, flug: 0, nf: 1, kt: 0, sek: 0, anrufe: 1, pEins: 0, pUeb: 0, arten: ['solo'], sims: [] };
              T.abzugMerken(false); w.ges += 3600; w.nf += 5; T.abzugMerken(true); T.abzugMerken(true); w.ges += 60; w.nf += 1; T.abzugMerken(false); const m = T.sendbar(tag, w); return [m.ges, m.nf, w.ges, w.nf]; }""")
            check(r == [660, 2, 4260, 7], f"aus- und wieder eingeschaltet: die Zeit dazwischen wird nie gesendet ({r})"); A.context.close()

        def menueteil():
            A = seite(); menue(A)
            for _ in range(40): A.keyboard.press("Tab")
            check(A.evaluate("() => document.querySelector('main').inert && document.querySelector('#steuerleiste').inert && !document.activeElement.closest('main, header')"), "Tab bleibt im Hauptmenü, das Spiel dahinter ist gesperrt")
            punkt(A, 3); A.evaluate("() => document.activeElement.blur()"); A.keyboard.press("q"); A.wait_for_timeout(400)
            check(A.locator(".l-item.open").count() == 1, "Taste Q schließt nichts"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            A.locator(".l-chkbtn").click(); A.wait_for_timeout(700); t = A.locator("#l-check").inner_text(); check("Fast bereit" in t and "Alles bereit" not in t, "Check mit Hinweisen heißt nicht „Alles bereit“"); check(not re.search(r"Schritt \d", t), "keine Schrittnummern, die es nicht gibt"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            A.locator(".l-newsbtn").nth(1).click(); A.wait_for_timeout(800); check("zuletzt bekannter Stand" in A.locator("#l-arbeit").inner_text(), "ohne Verbindung: „zuletzt bekannter Stand“"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            A.keyboard.press("Escape"); A.wait_for_timeout(500); A.keyboard.press("Escape"); A.wait_for_timeout(400)
            r = A.evaluate("() => document.activeElement.innerText"); check("Spiel verlassen" in r, f"Beenden-Frage: markiert ist, was Enter tut ({r!r})")
            A.locator("button", has_text="Zurück").last.focus(); A.keyboard.press("Enter"); A.wait_for_timeout(400)
            check(A.locator("text=LeitWerk wurde beendet").count() == 0 and A.locator("#l-quit-t").count() == 0, "Enter auf „Zurück“ bleibt im Spiel")
            menue(A); punkt(A, 1)
            r = A.evaluate("() => [...document.querySelectorAll('.l-item.open input.l-input')].map((x) => getComputedStyle(x).color)"); check(r and all(x == "rgb(245, 247, 250)" for x in r), f"helles Design: Schrift im Namensfeld ist hell ({r})"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            punkt(A, 0)
            for x in ("RD", "KT", "SEK", "ACN"): A.locator(".l-sneu .l-mini", has_text=re.compile(f"^{x}$")).click(); A.wait_for_timeout(120)
            check("keine Einsätze" in A.locator(".l-sneu").inner_text(), "alle Einsatzarten aus: Hinweis am Startbild")
            A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.evaluate("() => window.__lw.panelZeigen('einsatzliste')"); A.wait_for_timeout(900)
            check("keine Einsatzarten eingeschaltet" in A.locator(".ew-einsatzliste").first.inner_text(), "und in der Einsatzliste"); check(not A.evaluate("() => document.querySelector('main').inert"), "nach dem Menü ist das Spiel wieder bedienbar")
            menue(A); punkt(A, 3); A.locator("button", has_text="Spiel & Simulation").first.click(); A.wait_for_timeout(300); A.locator("button", has_text="Notrufe & Anrufer").first.click(); A.wait_for_timeout(400)
            n = A.evaluate("() => window.__lw.faelle.alleFaelle(true).length"); check(f"{n} Fälle" in A.locator(".l-item.open").inner_text(), f"Fallkatalog nennt die echte Zahl ({n})"); A.context.close()

        def klein():
            for w, h in ((960, 600), (1280, 720), (1440, 900)):
                A = seite(groesse=(w, h)); menue(A); drin = lambda bx: bool(bx) and bx["x"] >= 0 and bx["y"] >= 0 and bx["x"] + bx["width"] <= w and bx["y"] + bx["height"] <= h
                logo, leiste = A.locator(".l-logo").bounding_box(), A.locator(".l-topbar").bounding_box(); check(logo["x"] + logo["width"] <= leiste["x"], f"{w}×{h}: Kopfzeile überdeckt das Logo nicht")
                check(drin(A.locator(".l-nav").nth(3).bounding_box()) and drin(A.locator(".l-newsbtn").nth(2).bounding_box()), f"{w}×{h}: Menü und Fußzeile ganz sichtbar")
                for i, n in enumerate(("Changelog", "In Arbeit", "Mithelfen")):
                    A.locator(".l-newsbtn").nth(i).click(); A.wait_for_timeout(1000); k = A.locator(".l-log.on .l-logbox"); q = k.evaluate("(k) => [...k.querySelectorAll('*')].every((x) => x.scrollWidth <= x.clientWidth + 1 || getComputedStyle(x).display === 'inline' || !['auto', 'scroll', 'hidden'].includes(getComputedStyle(x).overflowX))")
                    check(drin(k.bounding_box()) and q, f"{w}×{h}: „{n}“ ganz im Bild, Text bricht um"); A.keyboard.press("Escape"); A.wait_for_timeout(350)
                A.locator(".l-chkbtn").click(); A.wait_for_timeout(1000); z = A.locator("#l-check .l-crow").last; z.scroll_into_view_if_needed(); check(drin(z.bounding_box()), f"{w}×{h}: Bereitschafts-Check bis zur letzten Zeile erreichbar"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
                punkt(A, 0); o = A.locator(".l-ort").bounding_box(); check(not o or o["y"] >= logo["y"] + logo["height"], f"{w}×{h}: Zeile unter dem Logo liegt nicht im Logo ({o})")
                s = A.locator("button", has_text="Neue Simulation starten"); bx = s.bounding_box(); oben = A.evaluate("(m) => !!document.elementFromPoint(m[0], m[1])?.closest('button')?.innerText.includes('Neue Simulation')", [bx["x"] + bx["width"] / 2, bx["y"] + bx["height"] - 6]); check(drin(bx) and oben, f"{w}×{h}: Startknopf ganz sichtbar")
                for x in ("RD", "KT", "SEK", "ACN"): A.locator(".l-sneu .l-mini", has_text=re.compile(f"^{x}$")).click(); A.wait_for_timeout(120)
                A.evaluate("() => document.querySelectorAll('.l-item.open *').forEach((x) => (x.scrollTop = 0))"); hin = A.evaluate("() => { const r = document.querySelector('.l-artenleer').getBoundingClientRect(); return [r.left + 20, r.top + 3, r.left + 20, r.bottom - 3]; }")
                check(A.evaluate("(r) => [0, 2].every((i) => document.elementFromPoint(r[i], r[i + 1])?.closest('.l-artenleer'))", hin), f"{w}×{h}: Hinweis „keine Einsätze“ ist ohne Scrollen zu sehen ({hin})"); A.context.close()
            A = seite(groesse=(900, 1400))
            for w, h in ((821, 600), (872, 560), (900, 1400), (939, 700), (941, 700)):
                A.set_viewport_size({"width": w, "height": h}); menue(A); logo, leiste, o = (A.locator(x).bounding_box() for x in (".l-logo", ".l-topbar", ".l-ort"))
                check(logo["x"] + logo["width"] <= leiste["x"] and (not o or o["y"] >= logo["y"] + logo["height"]), f"{w}×{h}: Logo ist frei")
            A.context.close()
            # Schalter der Statistik am Ende der Einführung: „Fertig“ gilt nur als Antwort, wenn er zu sehen war
            for w, h, da in ((960, 600, True), (1092, 614, True), (1280, 720, True), (960, 330, False)):
                A = seite({"animationen": False}, "?debug&seed=115&einf", (w, max(h, 600))); menue(A); punkt(A, 0)
                for _ in range(14):
                    if A.locator(".ez-weiter").inner_text().startswith("Fertig"): break
                    g = A.locator(".ez-fenster button", has_text="Ich habe beides gehört")
                    if g.count(): g.click(); A.wait_for_timeout(250)
                    (A.locator(".ez-trotzdem") if A.locator(".ez-trotzdem").count() else A.locator(".ez-weiter")).click(); A.wait_for_timeout(250)
                A.set_viewport_size({"width": w, "height": h}); A.wait_for_timeout(200)
                m = A.evaluate("() => { const z = [...document.querySelectorAll('.ez-zeilen .l-srow')].find((x) => x.innerText.includes('Anonyme Spielstatistik')).getBoundingClientRect(), i = document.querySelector('.ez-inhalt').getBoundingClientRect(); return [Math.round(z.bottom), Math.round(i.bottom)]; }")
                A.locator(".ez-weiter").click(); A.wait_for_timeout(300); check((m[0] <= m[1]) is da and bool(A.evaluate(PERS).get("statistikHinweis")) is da, f"{w}×{h}: Statistik-Schalter {'gleich zu sehen, gilt als beantwortet' if da else 'verdeckt, die Frage bleibt offen'} ({m})"); A.context.close()
            A = seite({"animationen": False}, "?debug&seed=115&einf", (960, 600)); menue(A); punkt(A, 0); bx = A.locator(".ez-weiter").bounding_box(); check(bx["y"] + bx["height"] <= 600, "960×600: „Los geht’s“ der Einführung ist erreichbar"); A.context.close()

        def einstellungen():
            # jede Seite der Einstellungen: Knöpfe nebeneinander ganz im Bild, Text daneben lesbar, Rückfragen ganz zu sehen
            MASS = """() => { const sb = document.querySelector('.l-item.open').getBoundingClientRect(), da = (x) => x.offsetParent !== null, u = [];
              for (const x of document.querySelectorAll('.l-item.open .l-segs .l-seg')) if (da(x)) { let r = x.getBoundingClientRect(), p = x.parentElement; for (; p && p !== document.body; p = p.parentElement) if (['auto', 'scroll', 'hidden', 'clip'].includes(getComputedStyle(p).overflowX)) { const q = p.getBoundingClientRect(); if (r.right > q.right + 1 || r.left < q.left - 1) { u.push(x.textContent + ' abgeschnitten'); break; } } }
              for (const z of document.querySelectorAll('.l-item.open .l-srow')) { const t = z.querySelector(':scope > span:first-child'); if (da(z) && z.querySelector('.l-segs') && t && t.innerText.trim().length > 8 && t.getBoundingClientRect().width < 110) u.push(t.innerText.slice(0, 30) + ' nur ' + Math.round(t.getBoundingClientRect().width) + ' px'); }
              return u; }"""
            STREIFEN = """() => { const f = [...document.querySelectorAll('.l-item.open .l-strip:not(.ein-sperre)')].filter((x) => x.offsetParent).at(-1); if (!f) return null; const r = f.getBoundingClientRect(); let oben = 0, unten = innerHeight;
              for (let p = f.parentElement; p; p = p.parentElement) if (['auto', 'scroll', 'hidden'].includes(getComputedStyle(p).overflowY)) { const q = p.getBoundingClientRect(); oben = Math.max(oben, q.top); unten = Math.min(unten, q.bottom); } return [Math.round(r.top - oben), Math.round(unten - r.bottom)]; }"""
            for w, h in ((1280, 720), (1440, 900)):
                A = seite(groesse=(w, h)); menue(A); punkt(A, 3); u, n, fr = [], 0, []
                for g in range(A.locator(".l-item.open .l-tab").count()):
                    A.locator(".l-item.open .l-tab").nth(g).click(); A.wait_for_timeout(200)
                    for i in range(A.locator(".l-item.open .l-spage").count()):
                        x = A.locator(".l-item.open .l-spage").nth(i); x.click(); A.wait_for_timeout(200); n += 1; name = x.inner_text().split("\n")[0]; u += [f"{name}: {t}" for t in A.evaluate(MASS)]
                        if name in ("Fahrzeuge", "Dienststellen", "Orte (POIs)"): A.locator(".l-item.open .l-tedit").first.click(); A.wait_for_timeout(400); u += [f"{name} bearbeiten: {t}" for t in A.evaluate(MASS)]
                        for k in ("Zurücksetzen", "Auf Standard", "Standard wiederherstellen", "Löschen"):
                            c = A.locator(".l-item.open button.l-ghost:visible", has_text=k)
                            if not c.count(): continue
                            c.last.click(); A.wait_for_timeout(500); m = A.evaluate(STREIFEN)
                            if m: fr.append((name, k, m)); A.locator(".l-item.open .l-strip:visible button", has_text="Abbrechen").last.click(); A.wait_for_timeout(150)
                check(n > 15 and not u, f"{w}×{h}: {n} Seiten der Einstellungen, keine Auswahl abgeschnitten ({u[:6]})")
                check(len(fr) > 3 and all(min(m) >= 0 for _, _, m in fr), f"{w}×{h}: Rückfragen ganz im Bild ({[x for x in fr if min(x[2]) < 0][:4] or len(fr)})"); A.context.close()

        def verwerfen():
            A = seite(); menue(A); A.locator(".l-newsbtn").nth(2).click(); A.wait_for_timeout(700); A.locator(".l-melden").first.click(); A.wait_for_timeout(400); da = lambda: A.locator(".l-mhtitel").count() == 1; dlg = lambda: A.locator(".dlg-overlay").count()
            A.keyboard.press("Escape"); A.wait_for_timeout(400); check(not da() and dlg() == 0, "Mithelfen, nichts eingetippt: Esc geht gleich zurück")
            A.locator(".l-melden").first.click(); A.wait_for_timeout(400); feld = A.locator(".l-mh input.l-input, .l-mh textarea").first; feld.fill("Die Karte bleibt grau"); A.keyboard.press("Escape"); A.wait_for_timeout(400)
            oben = A.evaluate("() => { const d = document.querySelector('.dlg'); if (!d) return false; const r = d.getBoundingClientRect(); return !!document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('.dlg'); }")
            check(da() and dlg() == 1 and oben, "etwas eingetippt: Esc fragt zuerst, die Frage liegt vorne")
            A.keyboard.press("Escape"); A.wait_for_timeout(400); check(da() and dlg() == 0 and feld.input_value() == "Die Karte bleibt grau", "Frage abgebrochen: Der Text ist noch da")
            A.locator(".l-mhknoepfe button", has_text="Abbrechen").click(); A.wait_for_timeout(400); A.locator(".dlg button", has_text="Verwerfen").click(); A.wait_for_timeout(400); check(not da() and dlg() == 0, "„Verwerfen“ schließt das Formular"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            # KT-Code-Editor
            punkt(A, 3); A.locator(".l-item.open .l-tab", has_text="Eigene Dateien").click(); A.wait_for_timeout(300); auf = A.locator("button:visible", has_text="Editor öffnen")
            for i in range(A.locator(".l-item.open .l-spage").count()):
                if auf.count(): break
                A.locator(".l-item.open .l-spage").nth(i).click(); A.wait_for_timeout(300)
            auf.first.click(); A.wait_for_selector(".kte"); A.wait_for_timeout(300); z = lambda: (int(re.match(r"\d+", A.locator(".kte .mh-reiter p").inner_text())[0]), A.locator(".kte-zeile").count() + A.locator(".kte-form").count())
            vor = z(); A.locator(".kte-zeile button[title=Löschen]").first.click(); A.wait_for_timeout(200); weg = z(); A.locator(".kte-zeile button[title=Kopieren]").first.click(); A.wait_for_timeout(200); mehr = z()
            check(vor[0] == vor[1] and weg == (vor[0] - 1,) * 2 and mehr == vor, f"KT-Code-Editor: Die Zahl zählt beim Löschen und Kopieren mit ({vor}, {weg}, {mehr})")
            A.locator(".kte-suche").focus(); A.keyboard.press("Escape"); A.wait_for_timeout(400)
            if dlg() < 2: A.keyboard.press("Escape"); A.wait_for_timeout(400)
            check(A.locator(".kte").count() == 1 and dlg() == 2, "geändert: Esc fragt zuerst"); A.keyboard.press("Escape"); A.wait_for_timeout(400); check(A.locator(".kte").count() == 1 and dlg() == 1, "… und ohne Bestätigung bleibt alles stehen")
            A.locator(".kte-dlg .dlg-foot .btn", has_text="Abbrechen").click(); A.wait_for_timeout(400); A.locator(".dlg button", has_text="Verwerfen").last.click(); A.wait_for_timeout(400); check(dlg() == 0, "„Verwerfen“ schließt den Editor")
            auf.first.click(); A.wait_for_selector(".kte"); A.keyboard.press("Escape"); A.wait_for_timeout(400); check(dlg() == 0, "nichts geändert: Esc schließt gleich"); A.context.close()

        def liste():
            A = seite(groesse=(1500, 950)); A.evaluate("async () => { const s = window.__lw.sim; s.settings.generatorAktiv = false; for (let i = 0; i < 6; i++) await s.generiereKt('online'); s.meldeAlle?.(); }"); A.evaluate("() => window.__lw.panelZeigen('einsatzliste')"); A.wait_for_timeout(1500)
            r = A.evaluate("() => [[...document.querySelectorAll('.ew-einsatzliste .zst, .ew-einsatzliste .zab, .ew-einsatzliste .cdt')].filter((x) => x.offsetParent).map((x) => [x.textContent, x.scrollWidth - x.clientWidth])]")[0]
            check(len(r) > 5 and any(x[0].startswith("ab ") for x in r) and all(x[1] <= 1 for x in r), f"Einsatzliste bei 1500 Pixeln: Abholzeit und Code ganz lesbar ({[x for x in r if x[1] > 1][:4] or r[:4]})"); A.context.close()

        def leer():
            gut = "JSON.stringify({ version: 6, eigene: { stations: [], vehicles: [], hospitals: [], pois: [] }, einstellungen: { ktAktiv: false }, codesAufgeraeumt: true, codesGetrennt: true })"
            A = seite(port=PORT2, extra=f"localStorage.setItem('leitwerk.leitstelle', ''); localStorage.setItem('leitwerk.leitstelle.bak', {gut});"); A.wait_for_timeout(500)
            r = A.evaluate("() => [window.__lw.store.ladeFehler, window.__lw.store.settings.ktAktiv, document.querySelector('.dlg-overlay')?.innerText ?? '']"); check(bool(r[0]) and r[0]["vorige"] and r[1] is False, f"leere Datei: die vorige Fassung gilt ({r[0]})"); check("leer" in r[2] and "Fassung davor" in r[2], "und LeitWerk sagt es")
            A.evaluate("() => { const s = window.__lw.store; s.setSettings({ ...s.settings, sekAktiv: false }); }"); A.wait_for_timeout(600); check('"sekAktiv":false' in (A.evaluate("() => localStorage.getItem('leitwerk.leitstelle')") or ""), "Änderungen werden danach wieder gespeichert"); A.context.close()

        def texte():
            roh = open(os.path.join(SRC, "ui/einstellungen/seiten.js"), encoding="utf-8").read(); seiten = set(re.findall(r"id: '\w+',(?: sub: true, parent: '\w+',)? label: '([^']+)'", roh)); gruppen = set(re.findall(r"label: '([^']+)',[^\n]*pages:", roh)) or {"Mein Platz", "Spiel & Simulation", "Leitstelle", "Eigene Dateien", "Programm"}
            alle, falsch = 0, []
            for o, _, ds in os.walk(SRC):
                for d in ds:
                    if not re.search(r"\.(ts|js|html)$", d): continue
                    for nr, z in enumerate(open(os.path.join(o, d), encoding="utf-8"), 1):
                        if re.match(r"\s*(//|/?\*)", z): continue
                        z = z.replace("&amp;", "&"); wo = f"{d}:{nr}"
                        if re.search(r"(Einstellungen|Leitstelle|Mein Platz|Spiel & Simulation) → ", z): falsch.append(wo + " →")
                        for m in re.finditer(r"Einstellungen › ", z):
                            rest = z[m.end():]; alle += 1; g = next((g for g in gruppen if rest.startswith(g)), None)
                            if rest.startswith(("Aktivitätsprivatsphäre", "Joystick bzw. Tastatur")): continue  # Discord, X-Plane
                            if not g: falsch.append(wo + " " + rest[:30]); continue
                            rest = rest[len(g):]
                            if rest.startswith(" › ") and not any(rest[3:].startswith(s) for s in seiten): falsch.append(wo + " " + rest[:40])
                        sicht = re.sub(r"//.*$", "", z)
                        if re.search(r"(Storno/|\"|oder |>)Endegrund", sicht): falsch.append(wo + " Endegrund")
                        if re.search(r"Mehrspieler|Gastgeber", sicht) and "tickets.ts" not in d and re.search(r"[\"'`>][^\"'`<]*(Mehrspieler|Gastgeber)", sicht): falsch.append(wo + " Mehrspieler/Gastgeber")
            check(alle > 40 and not falsch, f"{alle} genannte Wege in die Einstellungen stimmen, gleiche Wörter überall ({falsch[:8]})")
            t = open(os.path.join(SRC, "ui/hauptmenue/zeilen.ts"), encoding="utf-8").read(); check("Im Gratis-Zugang darf Google" in t and "Im Gratis-Zugang darf Google" in roh, "Einführung und Gemini-Seite sagen, was Google mit den Gesprächen darf")
            for f in ("handy.html", "efb.html"): check("Endegrund" not in open(os.path.join(SRC, "..", "src-tauri", "src", f), encoding="utf-8").read(), f"{f}: „Endgrund“")

        def rust():
            # Meldungen aus dem Programmteil kommen unverändert beim Spieler an
            roh = open(os.path.join(SRC, "ui/einstellungen/seiten.js"), encoding="utf-8").read(); seiten = re.findall(r"id: '\w+',(?: sub: true, parent: '\w+',)? label: '([^']+)'", roh); wege, falsch = 0, []
            ordner = os.path.join(SRC, "..", "src-tauri", "src")
            for d in sorted(x for x in os.listdir(ordner) if x.endswith(".rs")):
                for nr, z in enumerate(open(os.path.join(ordner, d), encoding="utf-8"), 1):
                    if re.match(r"\s*//", z): continue
                    if re.search(r"Einstellungen → |\"[^\"]*Sprachmodell|Persönlich", z): falsch.append(f"{d}:{nr}")
                    for m in re.finditer(r"Einstellungen › (Mein Platz|Spiel & Simulation|Leitstelle|Eigene Dateien|Programm) › ", z):
                        wege += 1; falsch += [] if any(z[m.end():].startswith(s) for s in seiten) else [f"{d}:{nr}"]
            check(wege >= 5 and not falsch, f"Meldungen aus src-tauri: {wege} Wege stimmen, „Spracherkennung“ statt „Sprachmodell“ ({falsch})")

        teil("Texte", texte); teil("Texte im Programmteil", rust); teil("Einführung", einfuehrung); teil("Statistik-Hinweis", frage); teil("Hauptmenü", menueteil); teil("Kleine Fenster", klein); teil("Einstellungen", einstellungen); teil("Eingetipptes verwerfen", verwerfen); teil("Einsatzliste", liste); teil("Leere Leitstellen-Datei", leer)
        b.close()
finally:
    for s in srv: s.terminate()
for l in logs: print("SEITE", l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
