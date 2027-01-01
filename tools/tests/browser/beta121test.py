# 1.0.8-beta (Tickets 34, 35, 36): RTW beantwortet „Werden wir benötigt?“ und versteht „Eintreffzeit von uns 10 Minuten“; im Testmodus
# ruft niemand LEO und verlassene Einsätze enden still; Haken „Funk-Aufnahmen mitschicken“ überall; Endgrund erst danach und klein.
# Aufruf: python3 beta121test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
_b99 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "beta99test.py"), encoding="utf-8").read()
START = re.search(r'START = r"""(.*?)"""', _b99, re.S)[1]; EINSATZ = "async () => { try { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); await window.__lw.sim.call('pilotStatus', window.__heli, 'alarmiert'); return 'ok'; } catch (e) { return 'X ' + e.message; } }"
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER"); PORT = 9121
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def bild(A, n):
    if BILDER: A.screenshot(path=os.path.join(BILDER, n + ".png"))
JA = ["frage, werden wir benötigt", "Ja so verstanden, frage, wann ihr benötigt. Kommen.", "werden wir noch gebraucht?", "braucht ihr uns noch", "benötigt ihr einen Notarzt", "wird der Notarzt noch benötigt", "sollen wir weiter zufliegen, kommen", "können wir abdrehen", "sind wir notwendig", "ist C2 erforderlich", "werden wir nicht mehr benötigt", "werden wir vor Ort benötigt?", "sollen wir noch kommen", "müssen wir noch kommen, kommen", "wird noch ein Notarzt benötigt", "können wir stornieren", "ist ein Storno möglich", "Frage ob ihr uns benötigt", "ist unser Einsatz noch erforderlich", "werden wir von euch benötigt"]
NEIN = ["was ist eure Eintreffzeit, kommen", "braucht ihr noch was", "was braucht ihr", "wie lange braucht ihr noch", "wir brauchen noch 10 Minuten", "wo können wir landen, kommen", "habt ihr eine Lagemeldung für uns, kommen", "welches Krankenhaus benötigt ihr", "verstanden, Ende", "könnt ihr uns entgegenkommen", "wegen Nebel müssen wir umdrehen, kommen", "leider müssen wir abbrechen", "aufgrund der Sicht können wir nicht zufliegen", "Storno für uns verstanden, kommen", "LEO hat Storno für uns gegeben", "wo sollen wir landen, kommen", "69/051 von C2, kommen"]
ZEIT = [("C2 verstanden, Eintreffzeit von uns 10 Minuten, kommen.", 10), ("wir sind in 5 Minuten bei euch", 5), ("Eintreffen in ca. 7 min", 7), ("was ist eure Eintreffzeit, kommen", None), ("Eintreffzeit 10 Minuten, habt ihr eine Lagemeldung", None), ("Patient seit 10 Minuten bewusstlos", None), ("seid ihr in 10 Minuten fertig", None), ("Eintreffzeit von uns 10 Minuten, kommen", 10), ("wir brauchen noch 10 Minuten", 10), ("wir landen in 3 Minuten", 3), ("wir starten in 2 Minuten, Eintreffen in 10 Minuten", 10), ("wir sind seit 5 Minuten vor Ort", None), ("wir verzögern uns um 5 Minuten", None), ("wir sind in 5 Minuten bei euch, bitte Lagemeldung", None), ("wir landen in 3 Minuten, bitte Landeplatz absichern", None)]
# Einsatz mit Hubschrauber und RTW in genau dieser Lage, dann fragt der Pilot
FRAGE = r"""async ([kern, bw, sichtung, na, phase, um, text]) => { const s = window.__lw.sim, h = s.state.fahrzeuge[window.__heli], e = s.einsatz(h.einsatzId) || window.__e; window.__e = e;
  h.einsatzId = e.id; h.phase = 'anfahrt'; e.zustand = 'laeuft'; s.state.funkGespraeche = [];
  const r = e.fahrzeuge.map((x) => s.state.fahrzeuge[x]).find((x) => x !== h && x.kategorie === 'RTW'); r.einsatzId = e.id; r.phase = phase;
  const l = e.wahr.lage; l.patienten = [{ ...l.patienten[0], bw, at: bw === 'nein' && kern.includes('Reanimation') ? 'keine' : 'normal', sichtung }]; l.fall.kern = kern; l.fall.braucht = na; l.fall.na = undefined; l.fall.reichtNicht = false;
  e.naEntscheidUm = s.state.zeit + um * 60000; e.nachforderungen = [];
  s.funkKanal = () => {}; const von = s.rufname(h), ruf = s.rufname(r);
  s.rtwRuftPilot(e, r, h, 'x'); const g = s.state.funkGespraeche.find((x) => x.an && x.an.fzId === r.id); g.rtwWill = null; g.ablauf = [];
  s.nahRtwHoert(g, text); const a = g.ausstehend, fest = a && a.fest, akt = a && a.aktion;
  if (a) s.ausstehendSprechen(g, a.fest, 'fest'); delete s.funkKanal;
  return { fest: fest || '', akt: akt || null, drin: h.einsatzId === e.id, ende: (e.endegrund || {})[h.id] || null }; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        A = b.new_context(viewport={"width": 1500, "height": 950}).new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true, einfDispo: true, einfPilot: true, einfFreunde: true})); }")
        A.goto(f"http://localhost:{PORT}/?debug&seed=9121"); A.wait_for_timeout(2500)
        # 1) Verstehen
        r = A.evaluate("([ja, nein, zeit]) => { const f = window.__lw.pilotFunk; return { ja: ja.filter((x) => !f.fragtObBenoetigt(x)), nein: nein.filter((x) => f.fragtObBenoetigt(x)), zeit: zeit.filter(([x, n]) => f.sagtEintreffzeit(x) !== n) }; }", [JA, NEIN, ZEIT])
        check(not r["ja"], f"„Werden wir benötigt?“ in allen Formen erkannt {r['ja']}"); check(not r["nein"], f"anderes nicht verwechselt {r['nein']}"); check(not r["zeit"], f"eigene Eintreffzeit von Fragen unterschieden {r['zeit']}")
        # 2) Antworten des RTW im Testmodus
        print("    ", A.evaluate(START), A.evaluate(EINSATZ)); A.wait_for_timeout(1200); bild(A, "pilot")
        W = "frage, werden wir benötigt, kommen"
        for name, arg, muss, akt in (("Hebungen", ["Brustschmerz, im EKG Hebungen", "ja", "rot", "NA", "vorOrt", -1, W], ["ja,", "Hebungen im EKG", "weiter"], None),
                ("keine Hebungen", ["Brustschmerz, EKG ohne Hebungen", "ja", "rot", "NA", "vorOrt", -1, W], ["ja,", "kritisch", "weiter"], None),
                ("bewusstlos", ["Sturz, bewusstlos", "nein", "rot", "NA", "vorOrt", -1, W], ["ja,", "bewusstlos", "weiter"], None),
                ("gerade angekommen", ["Brustschmerz", "ja", "gelb", "NA", "vorOrt", 5, W], ["noch nicht abschätzbar", "Untersuchung", "weiter"], None),
                ("RTW noch nicht da", ["Brustschmerz", "ja", "gelb", "NA", "anfahrt", 5, W], ["noch nicht abschätzbar", "noch nicht beim Patienten", "weiter"], None),
                ("eigene Eintreffzeit", ["Brustschmerz", "ja", "gelb", "NA", "vorOrt", -1, "C2 verstanden, Eintreffzeit von uns zehn Minuten, kommen."], ["verstanden", "10 Minuten"], None),
                ("Eintreffzeit ohne Vorspann", ["Brustschmerz", "ja", "gelb", "NA", "vorOrt", -1, "Eintreffzeit von uns 10 Minuten, kommen"], ["verstanden", "10 Minuten"], None),
                ("RTW unterwegs", ["Brustschmerz", "ja", "rot", "NA", "transport", -1, W], ["ja,", "schon mit dem Patienten unterwegs"], None),
                ("im Krankenhaus", ["Brustschmerz", "ja", "rot", "NA", "uebergabe", -1, W], ["nein,", "schon im Krankenhaus", "Storno"], "naStornoPilot"),
                ("stabil", ["leichte Schnittverletzung", "ja", "gruen", "RS", "vorOrt", -1, W], ["nein,", "stabil", "nicht benötigt", "Storno"], "naStornoPilot")):
            r = A.evaluate(FRAGE, arg); check(all(m in r["fest"] for m in muss) and r["akt"] == akt and r["drin"] == (akt is None), f"{name}: {r['fest']}")
        check(r["ende"] == "abbestelltVorOrt", f"„Nein, Storno“ gilt auch im Spiel ({r['ende']})")
        # 3) Testmodus: niemand ruft LEO, verlassene Einsätze enden still
        r = A.evaluate(r"""async () => { const s = window.__lw.sim, H = window.__heli, h = s.state.fahrzeuge[H]; s.state.funkGespraeche = [];
          s.testAufraeumen(); const alt = window.__e.zustand; const ids = [];
          for (let i = 0; i < 2; i++) { await s.call('pilotTestEinsatz', H, 'normal'); ids.push(h.einsatzId); if (!i) { await s.call('pilotStatus', H, 'alarmiert'); await s.call('pilotStatus', H, 'freiFunk'); } }
          s.testAufraeumen(); const [a, b] = ids.map((x) => s.einsatz(x)); const f = b.fahrzeuge.map((x) => s.state.fahrzeuge[x]).find((x) => !x.pilot);
          if (f) s.fzRuft(f, b, 'nachforderung', 'benötigen zusätzlich einen Notarzt');
          const z = { alt, a: a.zustand, aFrei: a.fahrzeuge.every((x) => s.state.fahrzeuge[x].einsatzId !== a.id), b: b.zustand, leo: s.state.funkGespraeche.filter((g) => g.status !== 'ende').length, prot: b.protokoll.some((p) => /ohne Funk/.test(p.text)), fz: !!f };
          // am Patienten gewesen und dem RTW übergeben: läuft weiter
          h.lat = b.adresse.lat; h.lon = b.adresse.lon; for (const k of ['alarmiert', 'zumBO', 'amBO']) await s.call('pilotStatus', H, k); await s.call('pilotStatus', H, 'freiFunk'); s.testAufraeumen(); z.frei = !h.einsatzId; z.uebergeben = b.zustand;
          s.pilotTest = false; s.fzRuft(f, b, 'info', 'normales Spiel'); z.normal = s.state.funkGespraeche.filter((g) => g.status !== 'ende').length; s.pilotTest = true; s.state.funkGespraeche = []; return z; }"""); print("    ", r)
        check(r["alt"] == "abgeschlossen" and r["a"] == "abgeschlossen" and r["aFrei"], "verlassener Testeinsatz endet, seine Fahrzeuge sind frei"); check(r["b"] != "abgeschlossen", "der neue Einsatz läuft")
        check(r["fz"] and r["leo"] == 0 and r["prot"], "Testmodus: kein Ruf an LEO, steht im Protokoll"); check(r["frei"] and r["uebergeben"] != "abgeschlossen", "dem RTW übergeben: Einsatz läuft weiter"); check(r["normal"] == 1, "normales Spiel: Fahrzeuge rufen LEO wie bisher")
        # 4) Haken für die Aufnahmen: Pilot
        an = lambda: A.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.persoenlich')).sprache?.berichtAufnahmen ?? false")
        A.click("button.pv-ik[title='Fehler melden']"); A.wait_for_timeout(700); k = A.locator(".kl-aufn:visible"); A.locator(".kl-fta:visible").fill("Mein Text"); check(k.get_attribute("aria-checked") == "false", "Pilot: Haken da, zuerst aus"); k.click(); A.wait_for_timeout(400)
        check(k.get_attribute("aria-checked") == "true" and an() is True and A.locator(".kl-fta:visible").input_value() == "Mein Text", "Pilot: Haken gesetzt, Text bleibt"); bild(A, "aufn-pilot")
        # 5) Disponent: gleiche Wahl, Endgrund
        A.evaluate("() => { const s = window.__lw.sim; s.pilotTestBeenden(); }"); A.goto(f"http://localhost:{PORT}/?debug&seed=9122"); A.wait_for_timeout(2500)
        r = A.evaluate(r"""async () => { const L = window.__lw, s = L.sim; if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); s.settings.generatorAktiv = false;
          let e; for (let i = 0; i < 30 && !e; i++) e = await s.generiere('kritisch'); if (e.anruf) e.anruf.status = 'beendet'; s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse }, code: e.wahr.code });
          const f = Object.values(s.state.fahrzeuge).filter((x) => x.kategorie === 'RTW' && !x.einsatzId && !x.wechselOffen && s.verfuegbar(x)).sort((a, b) => Math.hypot(a.lat - e.wahr.lat, a.lon - e.wahr.lon) - Math.hypot(b.lat - e.wahr.lat, b.lon - e.wahr.lon)).slice(0, 2); s.alarmiere(e.id, f.map((x) => x.id)); window.__e = e; window.__f = f;
          L.sel.waehle('einsatz', e.id); L.panelZeigen('einsatzmaske'); await new Promise((r) => setTimeout(r, 1500)); return { n: document.querySelectorAll('.ew-ende').length, fz: document.querySelectorAll('.ew-maske .alarmiert .fz').length }; }"""); print("    ", r)
        check(r["fz"] == 2 and r["n"] == 0, "Endgrund: steht nicht da, solange der Einsatz läuft"); bild(A, "ende-laeuft")
        A.evaluate("() => window.__lw.sim.storno(window.__f[0].id)"); A.wait_for_timeout(900); x = A.locator(".ew-ende"); check(x.count() == 1 and x.input_value() == "storno", "danach klein beim Fahrzeug"); g = x.evaluate("(x) => { const s = getComputedStyle(x), q = x.getBoundingClientRect(); return [s.borderTopWidth, Math.round(q.height), Math.round(q.width)]; }"); check(g[0] == "0px" and g[1] <= 22, f"unauffällig {g}"); h = A.evaluate("() => document.querySelector('.alarmiert .fz.weg').getBoundingClientRect().height"); check(h <= 84, f"Zeile bleibt niedrig ({h})"); bild(A, "ende-danach")
        x.select_option("belassung"); A.wait_for_timeout(400); check(A.evaluate("() => window.__e.endegrund[window.__f[0].id]") == "belassung", "anklicken ändert den Grund")
        A.locator("[data-knopf='fehler']").first.click(); A.wait_for_timeout(700); k = A.locator(".kl-aufn:visible"); check(k.get_attribute("aria-checked") == "true", "Disponent: dieselbe Wahl"); A.wait_for_timeout(900); bild(A, "aufn-dispo"); k.click(); A.wait_for_timeout(300); check(k.get_attribute("aria-checked") == "false" and an() is False, "Disponent: Haken weg"); A.keyboard.press("Escape")
        # 6) Mithelfen
        A.evaluate("() => window.__lw.konto.mithelfen({ reiter: 'fehler' })"); A.wait_for_timeout(900); k = A.locator(".mh-form input[name=aufnahmen]"); check(k.count() == 1 and not k.is_checked(), "Mithelfen: Haken da")
        if k.count(): k.check(); check(an() is True, "Mithelfen: gemerkt"); A.uncheck(".mh-form input[name=bericht]"); check(k.is_disabled() and not k.is_checked(), "ohne Bericht keine Aufnahmen"); A.check(".mh-form input[name=bericht]"); check(k.is_checked(), "mit Bericht wieder wie gewählt"); bild(A, "aufn-mithelfen")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
