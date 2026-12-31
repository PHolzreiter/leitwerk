# Paket 2 aus dem Spielertest (31.12.2026), Fall-Editor und Vorlagen: gewünschter Fall oder gar keiner, Probe-Anrufe beim ersten Klick,
# offene Grundfragen, Esc bei KI-Entwurf und Testlauf, Durchspielen nur im Spiel, 0 %, Alter, Import des offenen Falls, Speichern mit
# Fehlern, Dringlichkeit, anklickbare Hinweise, deckender Hintergrund, Esc über dem Spielmenü, Meldung und Code der Einsatzvorlagen,
# Fahrzeugtypen in den Alarmstufen, Seite „Begriffe“, Alter und Geschlecht aus der Einsatzvorlage.
# Aufruf: python3 beta114test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def teil(name, fn):
    try: fn()
    except Exception as e: check(False, f"{name}: {str(e).splitlines()[0][:220]}")

# 9045: Hauptmenü, 9046: im Spiel (zwei Adressen = getrennte Speicher)
srv = [subprocess.Popen([sys.executable, "-m", "http.server", str(p), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL) for p in (9045, 9046)]
time.sleep(1)

FALL = """(x) => { const L = window.__lw; const f = Object.assign({ id: 'pt_fall', name: 'PT Fall', thema: 'allergie', haeufigkeit: 2, alter: [30, 50], orte: ['wohnung'], stelle: ['im Wohnzimmer'],
  anrufer: ['partner'], geschehen: ['{P} ist von einer Biene in den Hals gestochen worden.'], hergang: [], seitMin: [5, 30], fest: {}, details: [],
  varianten: [{ id: 'A', p: 1, sichtung: 'gruen', lage: 'wach, stabil, Einstich am Hals', braucht: 'RS', buchung: 'bu_hausaerztlich', symptom: 'allergische_reaktion' }] }, x || {});
  const sy = L.faelle.alleFaelle(true).flatMap((g) => g.varianten).find((v) => v.symptom && v.sichtung === 'gruen').symptom; for (const v of f.varianten) if (v.symptom === 'allergische_reaktion') v.symptom = sy;
  L.faelle.fallSpeichern(f); return f.id; }"""
PROBE = """async ([id, n]) => { const s = window.__lw.sim; const out = []; for (let i = 0; i < n; i++) { const e = await s.probeFall(id); out.push(e ? { v: e.wahr.abfrage?.szenario?.vorlage, a: e.wahr.abfrage && e.wahr.abfrage.antworten } : null); } return out; }"""

def seite(b, port, schema=True):
    ctx = b.new_context(viewport={"width": 1500, "height": 950}); A = ctx.new_page(); A.set_default_timeout(6000)
    A.on("pageerror", lambda e: logs.append(f"{port} PAGEERROR {e}"))
    A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ thema: 'hell', einfuehrung: true }))")
    A.goto(f"http://localhost:{port}/?debug&seed=7"); A.wait_for_function("() => window.__lw && Object.keys(window.__lw.sim.state.fahrzeuge).length > 0", timeout=30000)
    if schema: A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())")
    A.wait_for_timeout(1200)
    A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; s.settings.anrufe = true; s.state.naechster = { stabil: 1e15, dringend: 1e15, kritisch: 1e15 }; }")
    return A
def editor(A, id, schritt=None):
    A.evaluate("(id) => window.__lw.fallEditorOeffnen(id)", id); A.wait_for_selector(".fe-overlay:not([hidden]) .fe-schritt"); A.wait_for_timeout(300)
    if schritt: geh(A, schritt)
def geh(A, schritt): A.locator(".fe-schritt", has_text=schritt).click(); A.wait_for_timeout(250)
def zu(A):
    A.evaluate("() => { document.querySelectorAll('.toast').forEach((t) => t.remove()); [...document.querySelectorAll('.dlg-overlay')].forEach((d) => d.querySelector('.dlg-foot .btn')?.click()); }"); A.wait_for_timeout(200)
    if A.locator(".fe-overlay:not([hidden])").count(): A.click(".fe .gross-zu"); A.wait_for_timeout(200)
    if A.locator(".dlg-foot >> text=Verwerfen").count(): A.click(".dlg-foot >> text=Verwerfen")
    A.wait_for_timeout(300)
def sichern(A):
    A.evaluate("() => document.querySelectorAll('.toast').forEach((t) => t.remove())"); A.click(".fe-fuss >> text=Speichern")
toasts = lambda A: " | ".join(A.locator(".toast").all_inner_texts())
klickKnopf = lambda A, t: A.locator(".fe-form button", has_text=t).click()
feld = lambda A, name: A.locator(f".fe-zeile:has(.fe-label:text-is('{name}'))")

def imSpiel(A):
    A.evaluate(FALL, {})
    def grund():
        r = A.evaluate(PROBE, ["pt_fall", 3]); a = [x and x["a"] for x in r]
        check(all(x and x.get("bw") == "ja" and x.get("at") == "normal" and str(x.get("anzahl_patienten", "1")) == "1" for x in a), f"offene Grundfragen: wach, atmet normal, eine Person ({a[:1]})")
        A.evaluate(FALL, {"id": "pt_offen", "name": "PT offen", "geschehen": ["{P} bekommt schlecht Luft."]})
        r = A.evaluate(PROBE, ["pt_offen", 1]); check(r[0] and "at" not in r[0]["a"] and r[0]["a"].get("bw") == "ja", "klingt der Text nach Atemnot, bleibt die Atmung offen")
        for lage, bw in (("nicht ganz bei Bewusstsein", None), ("bei Bewusstsein, atmet normal", "ja")):
            A.evaluate(FALL, {"id": "pt_offen", "name": "PT offen", "varianten": [{"id": "A", "p": 1, "sichtung": "gruen", "lage": lage, "braucht": "RS", "buchung": "bu_hausaerztlich"}]})
            r = A.evaluate(PROBE, ["pt_offen", 1]); check(r[0] and r[0]["a"].get("bw") == bw, f"Lagebild „{lage}“: Bewusstsein {bw or 'offen'}")
        def lagen(liste, bw, at, was, **mehr):
            falsch = []
            for lage in liste:
                A.evaluate(FALL, {"id": "pt_offen", "name": "PT offen", **{k: v for k, v in mehr.items() if k != "sichtung"}, "varianten": [{"id": "A", "p": 1, "sichtung": mehr.get("sichtung", "gruen"), "lage": lage, "braucht": "RS", "buchung": "bu_hausaerztlich"}]})
                r = A.evaluate(PROBE, ["pt_offen", 1])[0]; ist = r and (r["a"].get("bw"), r["a"].get("at"))
                if not r or (bw != "egal" and ist[0] != bw) or ist[1] != at: falsch.append((lage, ist))
            check(not falsch, f"{was} {falsch}")
        lagen(["nicht erweckbar, liegt am Boden", "wacht nicht auf", "rührt sich nicht", "bewegt sich nicht mehr", "kollabiert", "zusammengebrochen, Augen zu", "GCS 3", "nur auf Schmerzreiz ansprechbar"], None, None, "nicht wach: Bewusstsein und Atmung bleiben offen")
        lagen(["ist blau angelaufen", "würgt, Stück Fleisch im Hals", "hat sich verschluckt, kann nicht reden", "hyperventiliert", "keucht", "untergegangen"], "egal", None, "Atmung gestört: bleibt offen")
        lagen(["wach, ansprechbar, stabil", "wach und ansprechbar", "ansprechbar, orientiert", "kein Bewusstseinsverlust", "Atemwege frei, wach"], "ja", "normal", "übliche Lagebilder: wach und atmet normal")
        lagen(["liegt im Park"], None, None, "Thema Bewusstlos: ohne Angabe im Text offen", thema="bewusstlos", geschehen=["{P} braucht Hilfe."])
        lagen(["wach, ansprechbar, atmet normal"], "ja", "normal", "Thema Bewusstlos: steht es im Text, gilt es", thema="bewusstlos", geschehen=["{P} braucht Hilfe."])
        lagen(["schwer betroffen"], None, None, "rot: ohne Angabe im Text offen", sichtung="rot")
    teil("Grundfragen", grund)
    def probe():
        editor(A, "pt_fall", "Grundlagen"); feld(A, "Name").locator("input").fill("PT Fall neu"); geh(A, "Prüfen")
        klickKnopf(A, "3 Probe-Anrufe"); A.wait_for_timeout(1800); check(A.locator(".fe-probe").count() == 3, f"3 Probe-Anrufe beim ersten Klick ({A.locator('.fe-probe').count()})")
        texte = " ".join(A.locator(".fe-befunde li").all_inner_texts()); check("weiß" in texte and "passende Antwort" not in texte and "„bw“" not in texte, f"offene Fragen ehrlich und ohne interne Namen ({texte[:120]})")
        A.locator(".fe-befunde button").first.click(); A.wait_for_timeout(300); check(A.locator(".fe-schritt.aktiv", has_text="Abfrage").count() == 1 and A.locator(".fe-frage.fe-ziel").count() == 1, "Klick auf den Hinweis führt zur Frage"); zu(A)
    teil("Probe", probe)
    def flaeche():
        editor(A, "pt_fall"); bg = A.evaluate("() => getComputedStyle(document.querySelector('.gross.fe')).backgroundColor"); check(bg == "rgb(255, 255, 255)", f"Editor hat einen deckenden Hintergrund ({bg})"); zu(A)
    def punkt():
        A.set_viewport_size({"width": 820, "height": 560}); editor(A, "pt_fall", "Prüfen"); h = A.evaluate("() => [...document.querySelectorAll('.fe-befunde li')].map((l) => { const b = l.firstChild; return [getComputedStyle(b).verticalAlign, b.getBoundingClientRect().height > 30]; })")
        check(any(x[1] for x in h) and all(x[0] == "top" for x in h), f"Punkt steht bei langen Hinweisen an der ersten Zeile ({h[:3]})"); A.locator(".fe-befunde").screenshot(path=f"{S}/b114_hinweise.png"); zu(A); A.set_viewport_size({"width": 1500, "height": 950})
    teil("Hinweise", punkt)
    teil("Hintergrund", flaeche)
    def alter():
        editor(A, "pt_fall", "Grundlagen"); f = feld(A, "Alter").locator("input"); f.nth(1).fill("900"); f.nth(0).fill("-20"); f.nth(0).blur(); check([f.nth(0).input_value(), f.nth(1).input_value()] == ["0", "110"], "Alter bleibt zwischen 0 und 110")
        f.nth(1).fill(""); f.nth(1).blur(); check(f.nth(1).input_value() == "110", "geleertes Feld zeigt wieder, was gilt"); f.nth(0).fill("80"); f.nth(1).fill("30"); f.nth(1).blur(); geh(A, "Prüfen"); check("größer als" in A.locator(".fe-befunde").inner_text(), "„von“ größer als „bis“ wird gemeldet"); zu(A)
    teil("Alter", alter)
    def dringlichkeit():
        editor(A, "pt_fall", "Ausgänge"); d = feld(A, "Dringlichkeit").locator("select"); vorher = d.input_value()
        A.evaluate("() => 0"); feld(A, "Beim Eintreffen").locator("select").select_option("rot"); A.wait_for_timeout(100); jetzt = d.input_value(); geh(A, "Prüfen"); geh(A, "Ausgänge")
        check(vorher == "10" and jetzt != "10" and jetzt == feld(A, "Dringlichkeit").locator("select").input_value(), f"Dringlichkeit geht mit der Schwere mit ({vorher} → {jetzt})"); zu(A)
    teil("Dringlichkeit", dringlichkeit)
    def nullProzent():
        A.evaluate(FALL, {"id": "pt_null", "name": "PT null", "varianten": [{"id": "A", "p": 0, "sichtung": "gruen", "lage": "wach", "braucht": "RS", "buchung": "bu_hausaerztlich", "symptom": "allergische_reaktion"}]})
        check(A.evaluate("async () => { try { await window.__lw.sim.probeFall('pt_null'); return 'ok'; } catch (e) { return e.message; } }") == "ok", "0 %: kein Absturz")
        editor(A, "pt_null", "Prüfen"); los = A.locator(".fe-form button", has_text="Diesen Fall durchspielen"); check(los.is_disabled() and "1 Fehler" in A.locator(".fe-form").inner_text(), "mit Fehlern ist Durchspielen gesperrt und sagt warum"); zu(A)
    teil("0 %", nullProzent)
    def speichern():
        aktiv = "(id) => window.__lw.faelle.alleFaelle(false).some((f) => f.id === id)"
        editor(A, "pt_fall", "Ausgänge"); lage = feld(A, "Lagebild").locator("textarea"); lage.fill(""); sichern(A); A.wait_for_timeout(300)
        check("noch 1 Fehler" in toasts(A) and not A.evaluate(aktiv, "pt_fall"), f"Speichern nennt die Fehler, der Fall ist nicht im Spiel ({toasts(A)[-120:]})")
        A.locator(".fe-fuss-links input[type=checkbox]").click(); A.wait_for_timeout(200); check(not A.evaluate(aktiv, "pt_fall") and not A.locator(".fe-fuss-links input[type=checkbox]").is_checked(), "„im Spiel aktiv“ geht erst ohne Fehler")
        feld(A, "Lagebild").locator("textarea").fill("wach, stabil"); sichern(A); A.wait_for_timeout(300); check(A.evaluate(aktiv, "pt_fall"), "Fehler behoben: wieder im Spiel")
        A.click("text=+ Ausgang"); A.locator(".fe-var").first.locator("text=Ausgang entfernen").click(); A.wait_for_timeout(200); check(A.locator(".dlg", has_text="Ausgang entfernen?").count() == 1, "ausgefüllter Ausgang: Rückfrage vor dem Entfernen"); A.click(".dlg-foot >> text=Abbrechen"); zu(A)
    teil("Speichern", speichern)
    def importieren():
        paket = A.evaluate("() => window.__lw.faelle.fallpaketExport(['pt_fall'])").replace("PT Fall neu", "NEUE FASSUNG").replace('"PT Fall"', '"NEUE FASSUNG"')
        editor(A, "pt_fall", "Grundlagen"); feld(A, "Name").locator("input").fill("Meine Änderung"); A.wait_for_timeout(300)
        with A.expect_file_chooser() as fc: A.click(".fe-nav >> text=Importieren")
        fc.value.set_files({"name": "paket.json", "mimeType": "application/json", "buffer": paket.encode()}); A.wait_for_timeout(500)
        d = A.locator(".dlg", has_text="Änderungen verwerfen?"); check(d.count() == 1, "Import des offenen Falls fragt vorher")
        if d.count(): A.click(".dlg-foot >> text=Verwerfen"); A.wait_for_timeout(500)
        check(feld(A, "Name").locator("input").input_value() == "NEUE FASSUNG", f"der Editor zeigt die importierte Fassung ({feld(A, 'Name').locator('input').input_value()}; {toasts(A)[-100:]})"); zu(A)
    teil("Import", importieren)
    def ki():
        A.evaluate("""() => { const L = window.__lw; L.kiTest.chat = async (m, on) => { window.__ki = (window.__ki || 0) + 1; await new Promise((r) => setTimeout(r, 60)); on('Ja.'); return 'Ja.'; };
          L.kiTest.json = async () => { await new Promise((r) => setTimeout(r, 1500)); const f = structuredClone(L.faelle.alleFaelle(true).find((x) => x.id === 'insult')); f.name = 'KI-FALL'; return JSON.stringify(f); }; }""")
        editor(A, "pt_fall"); A.click(".fe-nav >> text=+ Neuer Fall"); A.wait_for_selector(".dlg .fe-neu"); A.fill(".dlg .fe-neu textarea", "Ein Mann stürzt im Garten über den Schlauch."); A.click(".dlg-foot >> text=Entwurf mit KI"); A.wait_for_selector(".fe-ki-warten"); A.keyboard.press("Escape"); A.wait_for_timeout(300)
        A.click(".fe-nav >> text=+ Neuer Fall"); A.wait_for_selector(".dlg .fe-neu"); A.fill(".dlg .fe-neu input", "VON HAND"); A.click(".dlg-foot >> text=Leer beginnen"); A.wait_for_timeout(2000)
        check("VON HAND" in A.locator(".fe-fallname").inner_text(), f"Esc bricht den KI-Entwurf ab ({A.locator('.fe-fallname').inner_text()})"); zu(A)
        editor(A, "pt_fall"); A.click(".fe-test"); A.wait_for_selector(".dlg .tl-wahl"); A.locator(".dlg-foot .btn.primary").click(); A.wait_for_timeout(700); n1 = A.evaluate("() => window.__ki || 0"); A.keyboard.press("Escape"); A.wait_for_timeout(900); n2 = A.evaluate("() => window.__ki || 0"); A.wait_for_timeout(1200); n3 = A.evaluate("() => window.__ki || 0")
        check(n1 > 0 and n3 - n2 <= 1, f"Esc bricht den laufenden Testlauf ab ({n1}, {n2}, {n3})")
        A.evaluate("() => { window.__lw.kiTest.chat = null; window.__lw.kiTest.json = null; }")
        for _ in range(3):
            if A.locator(".dlg-foot .btn").count(): A.locator(".dlg-foot .btn").first.click(); A.wait_for_timeout(300)
        zu(A)
    teil("KI", ki)
    def menue():
        A.evaluate("() => window.__lw.sim.start()"); A.keyboard.press("Escape"); A.wait_for_selector(".smw-wurzel"); A.wait_for_timeout(400); A.click(".smw-wurzel button.sm-nav:has-text('Fälle')"); A.wait_for_timeout(300); A.click(".smw-wurzel button:has-text('Fall-Editor öffnen')"); A.wait_for_timeout(500)
        check(A.locator(".fe-overlay:not([hidden])").count() == 1, "„Fall-Editor öffnen“ öffnet den Editor")
        A.keyboard.press("Escape"); A.wait_for_timeout(400); check(A.locator(".fe-overlay:not([hidden])").count() == 0 and A.locator(".smw-wurzel").count() == 1 and not A.evaluate("() => window.__lw.sim.state.laeuft"), "erstes Esc schließt den Editor, das Spiel bleibt angehalten")
        n = A.evaluate("() => window.__lw.sim.state.einsaetze.length"); editor(A, "pt_fall", "Prüfen"); klickKnopf(A, "Diesen Fall durchspielen"); A.wait_for_timeout(1500)
        r = A.evaluate("() => { const e = window.__lw.sim.state.einsaetze; const w = e[e.length - 1]?.wahr.abfrage; return [e.length, w?.szenario?.vorlage, window.__lw.sim.state.laeuft]; }")
        check(r == [n + 1, "pt_fall", True] and A.locator(".smw-wurzel:not(.zu)").count() == 0, f"Durchspielen: Notruf da, Spielmenü zu, das Spiel läuft weiter ({r})"); A.evaluate("() => window.__lw.sim.pause()")
    teil("Spielmenü", menue)
    def vorlage():
        r = A.evaluate("""async () => { const L = window.__lw; const s = L.sim; const st = L.store; const o = st.list('hospitals')[0]; const code = L.schemaFkt.allCodes().find((c) => /^RD-6D/.test(c.code) || true).code;
          const t = (id, c, m) => ({ id, code: c, adresse: 'Testgasse 3, Krems', meldung: m, lat: o.lat, lon: o.lon, patientAlter: 44, transport: null, hinweis: '', herkunft: 'manuell' });
          st.list = ((alt) => (k) => k === 'templates' ? window.__vor : alt(k))(st.list.bind(st)); s.settings.generatorQuelle = 'vorlagen';
          window.__vor = [t('v1', code, 'Mein Nachbar ist vom Kirschbaum gefallen'), t('v2', 'GIBTSNICHT-1', 'falsch')]; const out = [];
          for (let i = 0; i < 6; i++) { const e = await s.generiere(); const w = e.wahr.abfrage; out.push({ c: e.wahr.code || e.code, soll: code, alter: w?.szenario?.patient.alter, g: JSON.stringify((w && w.szenario && w.szenario.geschehen) || []), adr: e.wahr.adresse }); }
          s.settings.generatorQuelle = 'zufall'; return out; }""")
        check(all("Kirschbaum" in x["g"] for x in r), f"Meldung der Einsatzvorlage kommt beim Anrufer an, Vorlagen mit unbekanntem Code kommen nicht ({r[0]})")
        check(all(x["alter"] == 44 for x in r), f"Alter der Vorlage gilt auch für den Anrufer ({[x['alter'] for x in r]})")
        r = A.evaluate("""async () => { const L = window.__lw; const s = L.sim; const code = window.__vor[0].code; const out = {}; s.settings.generatorQuelle = 'vorlagen';
          for (const m of ['Bewohnerin bekommt schlecht Luft', 'Mann ist gestürzt']) { window.__vor = [{ ...window.__vor[0], code, meldung: m }]; out[m] = []; for (let i = 0; i < 6; i++) { const e = await s.generiere(); out[m].push(e.wahr.abfrage.szenario.patient.geschlecht); } }
          s.settings.generatorQuelle = 'zufall'; return out; }""")
        check(set(r["Bewohnerin bekommt schlecht Luft"]) == {"w"} and set(r["Mann ist gestürzt"]) == {"m"}, f"Geschlecht des Patienten passt zur Meldung ({r})")
    teil("Einsatzvorlage", vorlage)

def menueSeite(A, reiter, name):
    A.locator(f".hm-wurzel .l-tab:visible:has-text('{reiter}')").first.click(); A.wait_for_timeout(200); A.locator(f".hm-wurzel .l-spage:visible:has-text('{name}')").first.click(); A.wait_for_timeout(400)
def imMenue(A):
    A.evaluate(FALL, {})
    A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' })"); A.wait_for_timeout(1000)
    def gesperrterCode():
        # eingebautes Abfrageschema: ohne Antwort auf „welches Mittel?“ ergibt sich ein Code, der nicht vorkommt
        A.evaluate(FALL, {"id": "pt_ls", "name": "PT Leitstelle", "thema": "anforderung_ls", "geschehen": ["Die Nachbarleitstelle braucht Hilfe."]})
        r = A.evaluate(PROBE, ["pt_ls", 3]); check(r == [None] * 3, f"nicht spielbar: es kommt kein fremder Fall ({r[:1]})")
        b = [x for x in A.evaluate("() => window.__lw.faellePruefen().filter((x) => x.fall === 'pt_ls')") if not x.get("offen")]
        check(len(b) == 1 and b[0]["schritt"] == 3 and "lege die Antwort auf" in b[0]["fehler"], f"das Prüfprogramm nennt die fehlende Antwort ({[x['fehler'] for x in b]})")
    teil("gesperrter Code", gesperrterCode)
    def ohneSpiel():
        editor(A, "pt_fall", "Prüfen"); los = A.locator(".fe-form button", has_text="Diesen Fall durchspielen"); check(los.is_disabled() and "Starte zuerst" in A.locator(".fe-form").inner_text(), "ohne laufendes Spiel: gesperrt mit Erklärung"); zu(A)
    teil("ohne Spiel", ohneSpiel)
    def begriffe():
        menueSeite(A, "Mein Platz", "Begriffe"); t = A.locator(".hm-wurzel").inner_text(); check(all(x in t for x in ["Berufungsort (BO)", "NKI", "Bereitstellungsraum (BR)", "Raumcode"]), "Seite „Begriffe“ erklärt die Abkürzungen"); A.screenshot(path=f"{S}/b114_begriffe.png")
    teil("Begriffe", begriffe)
    def vorlageCode():
        menueSeite(A, "Leitstelle", "Einsatzvorlagen"); A.locator(".l-sscroll button:visible:has-text('Neue Vorlage')").first.click(); A.wait_for_timeout(300)
        for i, w in enumerate(["GIBTSNICHT-1", "Testgasse 3", "Hallo", "48.41, 15.60"]): A.locator(".l-sscroll input:visible").nth(i).fill(w)
        A.locator(".l-sscroll button:visible:has-text('Anlegen')").first.click(); A.wait_for_timeout(700)
        check("GIBTSNICHT-1" in toasts(A) and "GIBTSNICHT-1" in A.evaluate("() => window.__lw.store.list('templates').map((t) => t.code)"), f"unbekannter Code in der Vorlage: gespeichert, mit Hinweis ({toasts(A)[-120:]})")
    teil("Vorlage mit unbekanntem Code", vorlageCode)
    def vorlageAlter():
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)
        for alter, hinweis in (("44", True), ("89", False)):
            A.evaluate("() => document.querySelectorAll('.toast').forEach((t) => t.remove())"); menueSeite(A, "Leitstelle", "Einsatzvorlagen"); A.locator(".l-sscroll button:visible:has-text('Neue Vorlage')").first.click(); A.wait_for_timeout(300)
            for i, w in enumerate(["RD-5D2", "Testgasse 3", "Plötzlich starke Rückenschmerzen", "48.41, 15.60", alter]): A.locator(".l-sscroll input:visible").nth(i).fill(w)
            A.locator(".l-sscroll button:visible:has-text('Anlegen')").first.click(); A.wait_for_timeout(1500)
            check(("passt nicht zum Alter" in toasts(A)) == hinweis, f"Vorlage mit Alter {alter}: {'Hinweis, dass der Code nicht passt' if hinweis else 'kein Hinweis'} ({toasts(A)[-140:]})")
    teil("Vorlage mit unpassendem Alter", vorlageAlter)
    def stufe():
        menueSeite(A, "Spiel", "Alarmierung"); STUFE = "() => window.__lw.store.settings.stufen[0].rettungsmittel"; alt = A.evaluate(STUFE); A.locator(".l-tbl .l-tedit:visible").first.click(); A.wait_for_timeout(300)
        A.locator("[aria-label='Rettungsmittel']:visible").first.fill("BANANE"); A.locator(".l-sscroll button:visible:has-text('Fertig')").first.click(); A.wait_for_timeout(700)
        t = A.locator(".hm-wurzel").inner_text(); check(A.evaluate(STUFE) == alt and "BANANE" in t and "unbekannt" in t, "erfundener Fahrzeugtyp wird abgelehnt und genannt"); A.screenshot(path=f"{S}/b114_stufe.png")
    teil("Alarmstufe", stufe)

try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        A = seite(b, 9046); A.evaluate("() => { if (window.__lw.hauptmenue.offen()) window.__lw.hauptmenue.schliessen(false); }"); A.wait_for_timeout(500); imSpiel(A); A.close()
        imMenue(seite(b, 9045, schema=False))
        check(not logs, f"keine Seitenfehler {logs[:3]}"); b.close()
finally:
    for x in srv: x.terminate()
print("FEHLER:", fails)
