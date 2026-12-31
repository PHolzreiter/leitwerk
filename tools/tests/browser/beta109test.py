# Paket 2 aus dem Spielertest (30.12.2026), Dateien, Spielstände, Einstellungen und Leitstelle anpassen: beschädigte Dateien
# stören weder Liste noch Spiel, die Leitstelle hat eine vorige Fassung, Zahlen haben Grenzen, Gelöschtes kommt zurück.
# Aufruf: python3 beta109test.py <arbeitsordner> <web-build>
import json, os, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; PORT = 9035
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
tmp = tempfile.mkdtemp(prefix="lw-109-"); time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def datei(name, inhalt):
    p = os.path.join(tmp, name); open(p, "wb").write(inhalt if isinstance(inhalt, bytes) else inhalt.encode()); return p

INIT = """(() => { if (!localStorage.getItem('leitwerk.persoenlich')) localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ thema: 'hell', animationen: false, einfuehrung: true, einfDispo: true, statistikHinweis: true }));
  const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 60000 ? 1000 : ms, ...a); })()"""
FZ = "() => window.__lw.store.list('vehicles').map((v) => ({ id: v.id, funk: v.funkrufname, typ: v.typ, aktiv: v.aktiv, st: v.dienststelleId, auf: v.aufbau || '' }))"

def seite(A, g, p):
    W = A.locator(".smw-wurzel" if A.locator(".smw-wurzel").count() else ".hm-wurzel")
    W.locator(f".l-tab:visible:has-text('{g}')").first.click(); A.wait_for_timeout(150)
    W.locator(f".l-spage:visible:has-text('{p}')").first.click(); A.wait_for_timeout(350)
def text(A): return A.locator(".l-sscroll:visible").first.inner_text()
def feld(A, name): return A.locator(f"[aria-label='{name}']:visible").first
def knopf(A, t): A.locator(f".l-sscroll button:visible:has-text('{t}')").first.click(); A.wait_for_timeout(300)
def ja(A): A.locator(".l-strip:visible .l-ja").first.click(); A.wait_for_timeout(500)
def hoch(A, t, pfad):
    with A.expect_file_chooser() as fc: A.locator(f".l-sscroll button:visible:has-text('{t}')").first.click()
    fc.value.set_files(pfad); A.wait_for_timeout(900)
def auf(A, suche):
    A.locator(".l-tbltop:visible input").first.fill(suche); A.wait_for_timeout(300); A.locator(".l-tbl .l-tedit:visible").first.click(); A.wait_for_timeout(300)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def neu(name, init=""):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True); ctx.route("https://*.workers.dev/**", lambda r: r.abort())
            pg = ctx.new_page(); pg.set_default_timeout(12000); pg.set_default_navigation_timeout(60000); pg.on("pageerror", lambda e: logs.append(f"PAGEERROR {name}: {e}")); pg.add_init_script(INIT + ";" + init); return pg
        def laden(A): A.goto(f"http://localhost:{PORT}/?debug&seed=109"); A.wait_for_function("() => window.__lw && window.__lw.store"); A.wait_for_timeout(1800)
        def menue(A, s="einstellungen"):
            A.evaluate("() => { if (window.__lw.hauptmenue.offen()) window.__lw.hauptmenue.schliessen(false); }"); A.wait_for_timeout(500)
            A.evaluate("(s) => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: s })", s); A.wait_for_timeout(1000)
        def teil(f):
            try: f()
            except Exception as e: check(False, f"{f.__name__} abgebrochen: {str(e).splitlines()[0]}")

        A = neu("A"); laden(A)
        def spielstaende():
            print("--- Spielstände")
            A.evaluate("async () => { const s = window.__lw.sim; s.pause(); s.settings.generatorAktiv = false; await s.generiere('kritisch'); }"); A.wait_for_timeout(1600)
            AUTO = "() => localStorage.getItem('leitwerk.autosave')"
            t = A.evaluate(AUTO); check(bool(t), "das Spiel wird automatisch gesichert"); A.wait_for_timeout(2300); check(A.evaluate(AUTO) == t, "Pause: unverändert, es wird nicht noch einmal geschrieben")
            A.evaluate("() => { const s = window.__lw.sim; return s.call('aktualisiere', s.state.einsaetze[0].id, { zusatz: 'Hintereingang' }); }"); A.wait_for_timeout(1600); check("Hintereingang" in A.evaluate(AUTO), "eine Änderung wird wieder gesichert")
            d = json.loads(t); d["info"].update(spieler="abc", gespeichert=1e300, wetter={"x": 1}); d["info"]["name"] = "Innen"
            ok = json.dumps(d); d2 = json.loads(t); d2["state"]["fahrzeuge"] = None; d3 = json.loads(t); d3["store"]["eigene"]["vehicles"] = "x"
            A.evaluate("async (l) => { for (const [n, t] of l) await window.__lw.spielstaende.schreiben(n, t); }", [["Aussen", ok], ["Kaputt1", json.dumps(d2)], ["Kaputt2", json.dumps(d3)]])
            menue(A); A.locator(".l-nav:visible:has-text('Spiel starten')").first.click(); A.wait_for_timeout(800); A.click("button.l-tab:has-text('Fortsetzen')"); A.wait_for_timeout(600); x = A.locator(".hm-wurzel").inner_text()
            check("Aussen" in x and "Innen" not in x, "falsche Angaben in der Datei: Liste da, gezeigt wird der Dateiname")
            menue(A); check(A.locator(".l-tab:visible").count() > 0, "das Hauptmenü geht nach einem kaputten Spielstand auf")
            A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(500)
            A.keyboard.press("Escape"); A.wait_for_timeout(800); A.locator(".sm-nav:visible:has-text('Spielstand')").first.click(); A.wait_for_timeout(700)
            STAND = "() => { const L = window.__lw; return [L.sim.state.einsaetze.map((e) => e.id), L.store.inSession, L.store.list('vehicles').length]; }"; vor = A.evaluate(STAND)
            for n in ("Kaputt1", "Kaputt2"):
                A.evaluate("""(n) => { const e = [...document.querySelectorAll('.smw-wurzel *')].filter((x) => x.children.length === 0 && x.textContent.trim() === n).pop(); let z = e; while (z && ![...z.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Laden')) z = z.parentElement; [...z.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Laden').click(); }""", n)
                A.wait_for_timeout(400); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(900)
                check("beschädigt und lässt sich nicht laden" in A.locator(".smw-wurzel").inner_text() and A.evaluate(STAND) == vor, f"{n}: Meldung auf Deutsch, Spiel und eigene Daten unverändert")
            A.locator(".sm-nav:visible:has-text('Einstellungen')").first.click(); A.wait_for_timeout(700)
            f = A.evaluate("() => { const s = getComputedStyle(document.querySelector('.smw-wurzel .l-ssuche input')); return [s.backgroundColor, s.color, s.borderTopWidth]; }"); check(f == ["rgba(0, 0, 0, 0)", "rgb(245, 247, 250)", "0px"], f"Suchfeld im Spielmenü ist dunkel wie der Rahmen ({f})")
            A.keyboard.press("Escape"); A.wait_for_timeout(300)
        teil(spielstaende); laden(A); menue(A)

        def einstellungen():
            print("--- Einstellungen")
            seite(A, "Mein Platz", "Töne"); A.locator(".l-ssuche:visible input").first.fill("Tondatei"); A.wait_for_timeout(300); A.locator(".l-spage:visible:has-text('Töne')").first.click(); A.wait_for_timeout(400)
            check(A.locator(".l-ssuche:visible input").first.input_value() == "" and "Lautstärke der Töne" in text(A), "Klick auf die Seite links beendet die Suche")
            A.locator(".l-ssuche:visible input").first.fill("Halten / zur"); A.wait_for_timeout(300); A.keyboard.press("Enter"); A.wait_for_timeout(500)
            def taste(t): A.locator("button.l-key[aria-label^='Halten / zur']:visible").first.click(); A.wait_for_timeout(150); A.keyboard.press(t); A.wait_for_timeout(300)
            K3 = "() => JSON.parse(localStorage.getItem('leitwerk.persoenlich')).kuerzel?.halten"
            taste("F1"); check("schon vergeben für „Anruf annehmen“" in text(A), "vergebene Taste: Grund mit Namen der Funktion")
            taste("Tab"); check("nimm eine andere Taste" in text(A), "Tab wird mit Grund abgelehnt")
            taste("F7"); check(A.evaluate(K3) == "F7" and "⚠" not in text(A) and "nimm eine" not in text(A), f"freie Taste gilt, Meldung weg ({A.evaluate(K3)})")
            SET = "() => { const s = window.__lw.store.settings; return { dia: s.dauerDialyseJeKh, tol: s.toleranzMin, nr: s.status.map((x) => x.nummer) }; }"
            seite(A, "Leitstelle", "Statusmodell"); n = A.locator("input[aria-label$=': Nummer']:visible"); vor = A.evaluate(SET)["nr"]
            def nr(w): n.nth(1).fill(w); n.nth(1).press("Enter"); A.wait_for_timeout(250)
            nr("1"); check(A.evaluate(SET)["nr"] == vor and "hat schon der Status" in text(A), "doppelte Statusnummer: abgelehnt mit Grund"); nr("1234"); check(A.evaluate(SET)["nr"] == vor and "Höchstens 3 Zeichen" in text(A), "zu lange Statusnummer: abgelehnt mit Grund")
            nr("2a"); check(A.evaluate(SET)["nr"][1] == "2a", "gültige Statusnummer gilt")
            def suche(t): A.locator(".l-ssuche:visible input").first.fill(t); A.wait_for_timeout(300); A.keyboard.press("Enter"); A.wait_for_timeout(500)
            suche("Dialyse-Patienten"); A.locator("input[aria-label^='Dialyse-Patienten']:visible").first.fill("99999999"); A.wait_for_timeout(300); check(A.evaluate(SET)["dia"] == 30, f"Dialyse-Patienten: höchstens 30 ({A.evaluate(SET)['dia']})")
            suche("Ausrück"); f = A.locator("input[aria-label$=' Tag von']:visible").first; f.fill("99999999"); f.press("Enter"); A.wait_for_timeout(300); alle = A.evaluate("() => { const a = window.__lw.store.settings.ausrueck; return ['bodenTag', 'nefTag', 'nahTag'].map((k) => a[k]); }")
            check(any(v == [3600, 3600] for v in alle) and all(v[0] <= v[1] <= 3600 for v in alle), f"Ausrückzeit: höchstens 60 min, „von“ nie über „bis“ ({alle})")
        teil(einstellungen); menue(A)

        def leitstelle():
            print("--- Leitstelle anpassen")
            v0 = A.evaluate(FZ); a = v0[2]; seite(A, "Leitstelle", "Fahrzeuge"); check("Mitgelieferte Daten" not in text(A), "nichts gelöscht: kein Knopf zum Zurückholen")
            knopf(A, "Neues Fahrzeug"); check(feld(A, "Aktiv").get_attribute("aria-pressed") == "true", "neues Fahrzeug ist auf „Aktiv“ vorbelegt")
            st = A.evaluate("(id) => window.__lw.store.list('stations').find((s) => s.id === id).name", a["st"]); feld(A, "Dienststelle").fill(st); feld(A, "Funkrufname").fill(a["funk"]); knopf(A, "Anlegen")
            check(f"Funkrufname „{a['funk']}“ gibt es schon" in text(A) and len(A.evaluate(FZ)) == len(v0), "vergebener Funkrufname wird abgelehnt"); feld(A, "Funkrufname").fill("88/901"); knopf(A, "Anlegen")
            check([x["aktiv"] for x in A.evaluate(FZ) if x["funk"] == "88/901"] == [True], "freier Funkrufname: angelegt und aktiv")
            auf(A, a["funk"]); knopf(A, "Löschen"); ja(A); check(all(x["id"] != a["id"] for x in A.evaluate(FZ)), "mitgeliefertes Fahrzeug gelöscht")
            c = v0[5]; auf(A, c["funk"]); feld(A, "Kurzname").fill("GEÄNDERT"); knopf(A, "Fertig"); A.locator(".l-tbltop:visible input").first.fill("")
            knopf(A, "Gelöschte wieder anzeigen (1)"); ja(A); check(any(x["id"] == a["id"] for x in A.evaluate(FZ)), "„Gelöschte wieder anzeigen“ holt es zurück")
            knopf(A, "Eigene Änderungen verwerfen (1)"); ja(A); check(A.evaluate("(id) => window.__lw.store.list('vehicles').find((v) => v.id === id).kurzname", c["id"]) != "GEÄNDERT" and any(x["funk"] == "88/901" for x in A.evaluate(FZ)), "„Änderungen verwerfen“: wie mitgeliefert, das eigene Fahrzeug bleibt")
            # Funkrufname inzwischen vergeben: Das mitgelieferte bleibt aus, bis der Name wieder frei ist
            def funk(f): return [x["id"] for x in A.evaluate(FZ) if x["funk"] == f]
            def loesche(f):
                id_ = funk(f)[0]; A.evaluate("(id) => window.__lw.store.remove('vehicles', id)", id_); seite(A, "Leitstelle", "Dienststellen"); seite(A, "Leitstelle", "Fahrzeuge")
            def anlegen(f): knopf(A, "Neues Fahrzeug"); feld(A, "Dienststelle").fill(st); feld(A, "Funkrufname").fill(f); knopf(A, "Anlegen")
            loesche(a["funk"]); loesche(c["funk"]); anlegen(a["funk"]); knopf(A, "Gelöschte wieder anzeigen (2)"); ja(A)
            check(len(funk(a["funk"])) == 1 and funk(a["funk"]) != [a["id"]] and funk(c["funk"]) == [c["id"]] and f"Wieder da, außer {a['funk']}. Den Funkrufnamen trägt schon" in text(A), "vergebener Funkrufname wird beim Zurückholen nicht doppelt, der Spieler erfährt es")
            knopf(A, "Gelöschte wieder anzeigen (1)"); ja(A); check(f"Nicht möglich: {a['funk']}" in text(A) and len(funk(a["funk"])) == 1, "noch einmal: nicht möglich, mit Grund")
            loesche(a["funk"]); knopf(A, "Gelöschte wieder anzeigen (1)"); ja(A); check(funk(a["funk"]) == [a["id"]], "Name wieder frei: Das mitgelieferte kommt zurück")
            auf(A, c["funk"]); check(feld(A, "Funkrufname").input_value() == c["funk"], "richtiges Fahrzeug offen"); feld(A, "Funkrufname").fill("88/902"); knopf(A, "Fertig"); A.locator(".l-tbltop:visible input").first.fill(""); anlegen(c["funk"]); knopf(A, "Eigene Änderungen verwerfen (1)"); ja(A)
            check(len(funk(c["funk"])) == 1 and funk("88/902") == [c["id"]] and f"Nicht möglich: {c['funk']}" in text(A), "Änderungen verwerfen: auch hier kein doppelter Funkrufname"); loesche(c["funk"])
            # zwei mitgelieferte mit getauschten Namen stehen einander nicht im Weg
            A.evaluate("([a, c]) => { const s = window.__lw.store; const l = s.list('vehicles'); const x = l.find((v) => v.id === a.id), y = l.find((v) => v.id === c.id); s.upsert('vehicles', [{ ...x, funkrufname: c.funk, herkunft: 'manuell' }, { ...y, funkrufname: a.funk, herkunft: 'manuell' }]); }", [a, c]); A.wait_for_timeout(500); seite(A, "Leitstelle", "Dienststellen"); seite(A, "Leitstelle", "Fahrzeuge")
            knopf(A, "Eigene Änderungen verwerfen (2)"); ja(A); check(funk(a["funk"]) == [a["id"]] and funk(c["funk"]) == [c["id"]], "getauschte Funkrufnamen: beide wieder wie mitgeliefert")
            knopf(A, "Neues Fahrzeug"); knopf(A, "Hell (Sonnen"); check("beim heutigen Sonnenstand" in text(A), "Wochenbild: Stundenzahl gilt für den heutigen Sonnenstand"); knopf(A, "Abbrechen")
            s = max((x["st"] for x in v0), key=lambda i: sum(y["st"] == i for y in v0)); n = sum(y["st"] == s for y in A.evaluate(FZ)); name = A.evaluate("(id) => window.__lw.store.list('stations').find((s) => s.id === id).name", s)
            seite(A, "Leitstelle", "Dienststellen"); auf(A, name); knopf(A, "Löschen"); check(f"Auch die {n} Fahrzeuge dieser Dienststelle" in A.locator(".l-strip:visible").first.inner_text(), f"Dienststelle löschen: die Frage nennt die {n} Fahrzeuge"); ja(A)
            A.locator(".l-tbltop:visible input").first.fill(""); A.wait_for_timeout(200); knopf(A, "Gelöschte wieder anzeigen (1)"); ja(A); check(sum(y["st"] == s for y in A.evaluate(FZ)) >= n - 1, "Dienststelle kommt mit ihren Fahrzeugen zurück")
            seite(A, "Spiel", "Alarmierung"); STUFE = "() => window.__lw.store.settings.stufen[0].rettungsmittel"; alt = A.evaluate(STUFE); A.locator(".l-tbl .l-tedit:visible").first.click(); A.wait_for_timeout(300); feld(A, "Rettungsmittel").fill("KTW"); knopf(A, "Fertig"); neu_ = A.evaluate(STUFE)
            knopf(A, "Diese Seite auf Standard"); ja(A); check(neu_ == "KTW" and A.evaluate(STUFE) == alt, f"„Diese Seite auf Standard“ setzt auch die Stufen zurück ({A.evaluate(STUFE)})")
            A.locator(".l-tbl .l-tedit:visible").first.click(); A.wait_for_timeout(300); check(A.locator("button:visible:text-is('Auf Standard')").count() == 1 and A.locator(".l-sscroll button:visible:text-is('Löschen')").count() == 0, "eingebaute Stufe: „Auf Standard“ statt „Löschen“"); knopf(A, "Abbrechen")
            # Ausführen und wieder einlesen
            seite(A, "Leitstelle", "Fahrzeuge"); d = A.evaluate("() => { const s = window.__lw.store.list('stations')[0]; return s.name; }")
            roh = "Funkrufname;Typ;Dienststelle\n" + "".join(f"977/{i:03d};KTW;{d}\n" for i in range(12)); T = lambda: {x["funk"]: (x["typ"], x["auf"]) for x in A.evaluate(FZ) if x["funk"].startswith("977/")}
            def einlesen(inhalt): seite(A, "Leitstelle", "Fahrzeuge"); knopf(A, "CSV importieren"); hoch(A, "wählen", datei("fz.csv", inhalt)); A.locator("button:visible:has-text('übernehmen')").first.click(); A.wait_for_timeout(700)
            einlesen(roh); t1 = T(); check({x[0] for x in t1.values()} == {"KTW", "KTW-B"} and len(t1) == 12, f"neue KTW werden auf KTW und KTW-B verteilt ({len(t1)}, {sorted({x[0] for x in t1.values()})})")
            einlesen(roh); check(T() == t1, "dieselbe Datei noch einmal: Typen bleiben"); A.evaluate("() => { const s = window.__lw.store; const l = s.list('vehicles').filter((v) => v.funkrufname.startsWith('977/')); s.upsert('vehicles', [{ ...l[0], typ: 'KTW' }, { ...l[1], typ: 'KTW-B' }, { ...l[2], typ: 'RTW', kategorie: 'RTW', aufbau: undefined }]); }"); t2 = T()
            seite(A, "Leitstelle", "Fahrzeuge")
            with A.expect_download() as dl: knopf(A, "Exportieren")
            einlesen(open(dl.value.path(), "rb").read()); check(T() == t2, "Export und Import: Typ und Aufbau unverändert")
            # von KTW-B auf KTW umstellen
            A.evaluate("() => { const s = window.__lw.store; const v = s.list('vehicles').find((x) => x.funkrufname === '977/001'); s.upsert('vehicles', [{ ...v, id: 'fz-hand', funkrufname: '978/001', kurzname: '', typ: 'KTW-B', herkunft: 'manuell' }]); }")
            einlesen(f"Funkrufname;Typ;Dienststelle\n978/001;KTW;{d}\n"); check([x["typ"] for x in A.evaluate(FZ) if x["funk"] == "978/001"] == ["KTW"], "selbst angelegtes KTW-B: Die Datei stellt es auf KTW um")
            seite(A, "Leitstelle", "Fahrzeuge")
            with A.expect_download() as dl: knopf(A, "Exportieren")
            einlesen(open(dl.value.path(), encoding="utf-8-sig").read().replace("KTW-B", "KTW")); check("KTW-B" not in {x["typ"] for x in A.evaluate(FZ)}, "Export mit lauter KTW: alle sind danach KTW")
        teil(leitstelle); menue(A)

        def dateien():
            print("--- Dateien")
            NAMEN = "() => window.__lw.store.namen.length"
            seite(A, "Eigene Dateien", "Namen"); hoch(A, "Datei wählen", datei("a.csv", bytes(range(256)) * 20)); check("keine lesbare Textdatei" in text(A) and A.evaluate(NAMEN) == 0, "Zufallsdaten werden abgelehnt")
            hoch(A, "Datei wählen", datei("b.csv", "neutral;eigen\nGibtsnicht;Eigen\n")); check("keiner der Namen links kommt im Spiel vor" in text(A), "Namen, die es im Spiel nicht gibt: Der Spieler erfährt es")
            hoch(A, "Datei wählen", datei("c.csv", "neutral;eigen\nRettungsdienst;Örtliche Testorga\nGibtsnicht;Eigen\n".encode("utf-16"))); check("1 davon kommen im Spiel vor" in text(A) and A.evaluate("() => window.__lw.store.list('stations').some((s) => s.organisation === 'Örtliche Testorga')"), "UTF-16 (Excel „Unicode-Text“) wird richtig gelesen, mit Zahl der Treffer"); A.evaluate("() => window.__lw.store.setNamen(null)")
            seite(A, "Eigene Dateien", "Notruf"); hoch(A, "Datei wählen", datei("n.json", json.dumps({"kapitel": {"1": {"name": "x", "fragen": 5}}, "codes": [None], "prioritaeten": 3}))); x = text(A)
            check("⚠" in x or "beschädigt" in x or "Fehler" in x, "falsch aufgebaute Notruf-Datei abgelehnt"); check(not any(w in x for w in ("is not a function", "Cannot read", "not iterable", "undefined", "Unexpected")), "… ohne englischen Programmtext")
            seite(A, "Mein Platz", "Bedienung"); knopf(A, "Gespeicherte"); L = "() => (JSON.parse(localStorage.getItem('leitwerk.anordnungen') || '[]')).length"
            hoch(A, "Anordnung laden", datei("leer.json", "")); check("leer oder beschädigt" in text(A), "leere Anordnung: Meldung auf Deutsch"); hoch(A, "Anordnung laden", datei("x.json", json.dumps({"name": "X", "haupt": {"unsinn": 1}, "fenster": []}))); check("beschädigt" in text(A) and A.evaluate(L) == 0, "kaputte Anordnung wird nicht übernommen")
            # Speicher voll: der Import sagt es
            fall = A.evaluate("() => { const f = window.__lw.faelle; return f.fallpaketExport([f.alleFaelle(true)[0].id]); }"); A.evaluate("() => { const s = Storage.prototype.setItem; window.__s = s; Storage.prototype.setItem = function (k, v) { if (/faelle|persoenlich/i.test(k) || String(v).length > 500) throw new DOMException('voll', 'QuotaExceededError'); return s.call(this, k, v); }; }")
            r = A.evaluate("(t) => window.__lw.faelle.fallpaketImport(t.replaceAll('eingebaut', 'x'), true)", fall); A.wait_for_timeout(300); check(r["gespeichert"] is False and "Speicher von LeitWerk ist voll" in A.evaluate("() => [...document.querySelectorAll('.toast')].map((x) => x.textContent).join()"), "voller Speicher beim Fall-Import: Meldung"); A.evaluate("() => { Storage.prototype.setItem = window.__s; }")
        teil(dateien); A.context.close()

        def leitstelleKaputt():
            print("--- Beschädigte Leitstelle")
            for name, bak in (("vorige Fassung", True), ("keine vorige Fassung", False)):
                B = neu(name); laden(B); B.evaluate("async () => { const L = window.__lw; await L.ablage.ablageSpeichern('Codelisten', 'Meine.json', '{}'); L.store.setSettings({ ...L.store.settings, toleranzMin: 17 }); }"); B.wait_for_timeout(1200)
                gut = B.evaluate("() => localStorage.getItem('leitwerk.leitstelle')");
                B.add_init_script("(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', '1'); const g = " + json.dumps(gut) + "; localStorage.setItem('leitwerk.leitstelle', g.slice(0, 200)); " + ("localStorage.setItem('leitwerk.leitstelle.bak', g); " if bak else "") + "})()")
                laden(B); x = B.locator(".dlg-overlay").all_inner_texts(); check(any("beschädigt" in t and ("Fassung davor" in t) == bak for t in x), f"{name}: der Spieler erfährt es")
                check((B.evaluate("() => window.__lw.store.settings.toleranzMin") == 17) == bak, f"{name}: {'Einstellungen sind noch da' if bak else 'eingebaute Daten gelten'}")
                check("Meine.json" in B.evaluate("async () => (await window.__lw.ablage.ablageListe('Codelisten')).map((d) => d.datei)"), f"{name}: eigene Dateien im Ordner bleiben"); B.context.close()
        teil(leitstelleKaputt); b.close()
finally:
    srv.terminate()
for l in logs: print(l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
