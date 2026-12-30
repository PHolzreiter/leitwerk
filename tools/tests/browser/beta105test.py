# Spielertest 30.12.2026, N1-1 und K2-6: Verbote am Telefon („Geben Sie ihm nichts zu trinken“) zählen nicht als Anleitung, der
# Anrufer hält sich daran; Fallpakete lassen sich wieder einlesen (alle eingebauten Fälle, alte mit „na“; Unsinn wird abgelehnt).
# Aufruf: python3 beta105test.py <arbeitsordner> <web-build>
import json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 9016
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

# (Satz der Leitstelle, erkannte Anleitungen, erkannte Verbote; None = Frage)
SAETZE = [
    ("Bitte geben Sie ihm nichts zu trinken und nichts zu essen.", "", "trinken"),
    ("Geben Sie ihm bitte nichts zu essen und zu trinken", "", "trinken"),
    ("geben sie ihm nichts zu essen und zu trinken", "", "trinken"),
    ("bitte nichts essen und trinken", "", "trinken"),
    ("geben sie ihr auf keinen fall einen saft oder eine cola", "", "trinken"),
    ("auf keinen fall geben sie ihm etwas zu trinken", "", "trinken"),
    ("Sie dürfen ihm nichts zu trinken geben, bitte.", "", "trinken"),
    ("bitte ihm nix zum trinken geben", "", "trinken"),
    ("gebens ihm bitte nix zu trinken", "", "trinken"),
    ("Geben Sie ihm keinen Zucker mehr.", "", "trinken"),
    ("solange er nicht richtig wach ist geben sie ihm nichts zu trinken", "", "trinken"),
    ("Wenn er trinken will, geben Sie ihm nichts.", "", "trinken"),
    ("achten sie darauf dass er nichts trinkt", "", "trinken"),
    ("zu trinken geben sie ihm bitte nichts", "", "trinken"),
    ("Nicht auf den Rücken schlagen, lassen Sie es selber husten.", "", "ruecken"),
    ("bitte nicht auf den rücken klopfen", "", "ruecken"),
    ("schlagen sie ihm nicht auf den rücken", "", "ruecken"),
    ("klopfen sie ihm nicht mehr zwischen die schulterblätter", "", "ruecken"),
    ("Legen Sie ihn nicht auf den Rücken.", "", "rueckenlage"),
    ("Nehmen Sie das Nitrospray nicht", "", "spray"),
    ("Bitte nehmen Sie den Spray nicht mehr", "", "spray"),
    ("den spray nehmen sie bitte nicht mehr", "", "spray"),
    ("geben sie ihm keinen hub mehr", "", "spray"),
    ("Drücken Sie nicht auf den Brustkorb", "", "reanimation"),
    ("drücken sie bitte nicht auf die brust er atmet ja", "", "reanimation"),
    ("machen sie keine herzdruckmassage", "", "reanimation"),
    ("Hören Sie auf zu drücken.", "", "reanimation"),
    ("hören sie bitte auf mit der herzdruckmassage", "", "reanimation"),
    ("Drücken Sie nicht auf die Wunde, da steckt noch was drin.", "", "druck_wunde"),
    ("bitte nichts abbinden", "", "abbinden"),
    ("Legen Sie ihn nicht auf die Seite.", "", "seitenlage"),
    ("bitte nicht aufsetzen", "", "aufsetzen"),
    ("setzen sie ihn bitte nicht hin er soll liegen bleiben", "nicht_bewegen", "aufsetzen"),
    ("Die Beine bitte nicht hochlagern.", "", "beine_hoch"),
    ("schneiden sie die nabelschnur nicht durch", "", "nabelschnur"),
    ("geben sie ihm bitte keine tabletten", "", "medikamente"),
    ("sperren sie die tür nicht zu", "", "sonst"),
    ("nicht bewegen, aber drücken Sie fest drauf", "nicht_bewegen,reanimation", ""),
    ("nicht bewegen aber drücken sie fest auf die wunde", "druck_blutung,nicht_bewegen", ""),
    ("Hören Sie nicht auf zu drücken", "reanimation", ""),
    ("hören sie nicht auf auf die brust zu drücken", "reanimation", ""),
    ("hören sie ja nicht auf fest auf die wunde zu drücken", "druck_blutung", ""),
    ("bitte nicht mit dem drücken aufhören", "reanimation", ""),
    ("nicht aufhören drücken sie weiter auf die brust", "reanimation", ""),
    ("nichts zu trinken geben, legen Sie sie auf die Seite", "seitenlage", "trinken"),
    ("nichts zu trinken geben legen sie sie auf die seite", "seitenlage", "trinken"),
    ("bitte nichts zu trinken geben auf die seite legen", "seitenlage", "trinken"),
    ("Legen Sie ihn auf die Seite und geben Sie ihm nichts zu trinken.", "seitenlage", "trinken"),
    ("legen sie ihn auf die seite nicht auf den rücken", "seitenlage", "rueckenlage"),
    ("Legen Sie ihn nicht auf den Rücken, sondern auf die Seite.", "seitenlage", "rueckenlage"),
    ("legen sie ihn nicht auf den rücken sondern auf die seite", "seitenlage", "rueckenlage"),
    ("warum drücken Sie nicht", "", None),
    ("Warum legen Sie ihn nicht auf die Seite?", "", None),
    ("Hat er etwas getrunken?", "", None),
    ("Haben Sie einen Saft da?", "", None),
    ("Nehmen Sie das Tuch nicht weg, drücken Sie weiter.", "druck_blutung", ""),
    ("nehmen sie das tuch nicht weg", "druck_blutung", ""),
    ("Nicht abbinden, nur fest draufdrücken bitte.", "druck_blutung", ""),
    ("bitte nicht abbinden sondern fest drücken", "druck_blutung", ""),
    ("Wenn das Tuch nicht reicht, nehmen Sie ein zweites.", "druck_blutung", ""),
    ("Drücken Sie fest drauf damit er nicht so viel Blut verliert", "druck_blutung", ""),
    ("Wenn er nicht atmet drücken Sie fest auf die Brust", "reanimation", ""),
    ("bitte wenn er nicht mehr husten kann klopfen sie ihm fest auf den rücken", "fremdkoerper", ""),
    ("Lassen Sie ihn kräftig husten – solange er gut hustet, klopfen Sie nicht. Sagen Sie mir sofort, wenn er nicht mehr husten kann.", "fremdkoerper", "ruecken"),
    ("haben sie keine angst drücken sie ganz fest auf den brustkorb", "reanimation", ""),
    ("Sie können nichts falsch machen, drücken Sie fest und schnell.", "reanimation", ""),
    ("drücken sie nicht zu schnell auf die brust", "reanimation", ""),
    ("drücken sie auf die brust und machen sie keine pause", "reanimation", ""),
    ("Könnten Sie ihn nicht auf die Seite legen?", "seitenlage", ""),
    ("bewegen sie ihn bitte nicht", "nicht_bewegen", ""),
    ("Bitte nicht bewegen und zudecken.", "nicht_bewegen", ""),
    ("lassen sie ihn nicht aufstehen", "nicht_bewegen", ""),
    ("regen sie sich nicht auf bleiben sie ganz ruhig", "beruhigen", ""),
    ("nicht hinlegen setzen sie ihn aufrecht hin", "oberkoerper_hoch", ""),
    ("Lassen Sie ihn nicht allein sitzen.", "oberkoerper_hoch", ""),
    ("geben sie ihm einen saft aber keinen kaffee", "zucker", ""),
    ("Geben Sie ihm einen Zucker, aber keine Tabletten.", "zucker", "medikamente"),
    ("geben sie ihm nicht zu viel zu trinken", "zucker", ""),
    ("nehmen sie einen hub vom spray nicht mehr als zwei", "spray", ""),
    ("wenn der erste hub nicht hilft geben sie ihm noch einen", "spray", ""),
    ("halten Sie das Baby warm und schneiden Sie die Nabelschnur nicht durch", "geburt", ""),
    ("schauen sie dass das baby nicht auskühlt", "geburt", ""),
    ("Drücken Sie weiter. Wenn er wieder atmet, hören Sie auf zu drücken.", "reanimation", ""),
    ("wenn er wieder atmet hören sie auf zu drücken", "", ""),
    ("Legen Sie bitte nicht auf, die Rettung ist unterwegs.", "", ""),
    ("Drücken Sie bitte ein sauberes Tuch fest auf die Wunde und halten Sie den Druck.", "druck_blutung", ""),
    ("Legen Sie ihn auf den Rücken und drücken Sie fest in die Mitte des Brustkorbs, zweimal pro Sekunde – zählen Sie laut mit.", "fremdkoerper,reanimation", ""),
    ("Klopfen Sie nochmal kräftig auf den Rücken.", "fremdkoerper", ""),
    ("Geben Sie ihm bitte noch zwei Hübe vom Spray.", "spray", ""),
    ("geben sie ihm einen saft oder eine cola zu trinken", "zucker", ""),
    ("sie dürfen jetzt nicht mehr aufhören fest auf die brust drücken bitte", "reanimation", ""),
    ("Bitte kein Wasser geben, die Lippen nur befeuchten und den Oberkörper hoch lagern.", "oberkoerper_hoch", "trinken"),
    ("ziehen sie das messer nicht raus und drücken sie ein tuch rundherum fest", "druck_blutung", ""),
    ("drücken sie nur nicht auf die wunde", "", "druck_wunde"),
    ("Schalten Sie die Warnblinkanlage ein und gehen Sie nicht auf die Straße.", "absichern", ""),
    ("sperren sie die tür auf und lassen sie ihn nicht allein", "tuer", ""),
    ("heben sie ihn nicht auf und decken sie ihn mit einer decke zu", "nicht_bewegen", ""),
    ("bleiben sie ruhig es kann nichts passieren", "beruhigen", ""),
    ("Hören Sie mir zu auf die Seite legen bitte", "seitenlage", ""),
    ("hören sie bitte sofort auf auf die brust zu drücken", "", "reanimation"),
    ("hören sie auf mich drücken sie fest auf die brust", "reanimation", ""),
    ("lassen sie das klopfen sein und lassen sie ihn kräftig husten", "fremdkoerper", "ruecken"),
    ("geben sie ihm bitte weder saft noch wasser", "", "trinken"),
    ("er soll bitte nichts essen trinken oder rauchen", "", "trinken"),
    ("bitte noch nicht drücken schauen sie zuerst ob er atmet", "", "reanimation"),
    ("Sie brauchen nicht mehr drücken, legen Sie ihn auf die Seite", "seitenlage", "reanimation"),
    ("bitte ohne unterbrechung drücken nicht nachlassen", "reanimation", ""),
    ("lassen sie nicht nach drücken sie weiter", "reanimation", ""),
    ("bitte nicht auf den bauch sondern auf die brust drücken", "reanimation", ""),
    ("drücken sie auf die brust nicht auf den bauch", "reanimation", ""),
    ("Setzen Sie ihn aufrecht hin, nicht hinlegen.", "oberkoerper_hoch", ""),
    ("geben sie ihr zucker wenn sie wach ist sonst nichts geben", "zucker", ""),
    ("bitte nicht trinken lassen und den oberkörper hoch lagern", "oberkoerper_hoch", "trinken"),
    ("wenn sie nicht reagiert legen sie sie bitte in die stabile seitenlage", "seitenlage", ""),
    ("Bitte nicht erschrecken, wenn Blut kommt, einfach fest drücken.", "druck_blutung", ""),
    ("bitte jetzt nicht pressen lassen handtücher herrichten", "druck_blutung,geburt", ""),
    ("Geben Sie ihm nichts.", "", "trinken"),
    ("Tun Sie ihm bitte nichts auf die Wunde drauf", "", ""),
    ("sie soll bitte nicht pressen", "", "sonst"),
    ("Bitte nicht bewegen, nicht aufsetzen, nichts zu trinken geben.", "nicht_bewegen", "aufsetzen,trinken"),
    ("wenn er erbricht legen sie ihn auf die seite er darf nichts trinken bitte", "seitenlage", "trinken"),
    ("ziehen sie bitte nicht am baby", "", "sonst"),
    ("Bitte nicht am Baby ziehen, nur warm halten und abtrocknen", "geburt", ""),
    ("stoppen sie die blutung drücken sie fest ein tuch drauf", "druck_blutung", ""),
    ("stoppen sie bitte die blutung", "druck_blutung", ""),
    ("lassen sie das tuch auf der wunde und schauen sie nicht drunter", "druck_blutung", ""),
    ("heben sie das tuch nicht an und drücken sie weiter", "druck_blutung", ""),
    ("schauen sie bitte nicht unters tuch", "druck_blutung", ""),
    ("greifen sie ihm nicht in den mund klopfen sie zwischen die schulterblätter", "fremdkoerper", ""),
    ("Greifen Sie ihm nicht in den Mund und klopfen Sie fest auf den Rücken.", "fremdkoerper", ""),
    ("verlieren sie keine zeit drücken sie auf die brust", "reanimation", ""),
    ("Machen Sie bitte weiter mit der Herzdruckmassage, nicht beatmen.", "reanimation", ""),
    ("bitte keine beatmung nur auf die brust drücken", "reanimation", ""),
    ("lassen sie ihn nicht hinlegen er soll aufrecht sitzen", "oberkoerper_hoch", ""),
    ("bitte nicht reden tief ein und ausatmen", "beruhigen", ""),
    ("lassen sie ihn nicht einschlafen und geben sie ihm einen saft", "zucker", ""),
    ("geben sie ihm saft kein wasser", "zucker", ""),
    ("geben sie ihm keinen süßstoff sondern richtigen zucker", "zucker", ""),
    ("die tür bitte nicht zusperren", "", "sonst"),
    ("die tür bitte offen lassen nicht zusperren", "tuer", ""),
    ("bitte ruhig bleiben und keine medikamente mehr geben", "beruhigen", "medikamente"),
    ("bitte auf die seite legen nichts zu trinken geben", "seitenlage", "trinken"),
    ("oberkörper hochlagern bitte nichts zu essen geben", "oberkoerper_hoch,beine_hoch", "trinken"),
    ("bitte den spray nehmen lassen nichts trinken", "spray", "trinken"),
    ("Hören Sie nicht auf, bis die Rettung da ist, und drücken Sie fest auf die Brust.", "reanimation", ""),
    ("nicht erst warten bitte gleich fest auf die brust drücken", "reanimation", ""),
    ("bitte nicht zum rauchen anfangen und die beine hochlagern", "beine_hoch", ""),
    ("machen sie bitte nichts bis die rettung da ist", "", ""),
    ("bitte ihm jetzt gar nichts mehr zu trinken geben die kollegen sind gleich da", "", "trinken"),
    ("Kein Wasser, kein Saft, gar nichts bitte.", "", "trinken"),
    ("lassen sie sie bitte nichts mehr essen", "", "trinken"),
    ("Nicht hinsetzen, legen Sie ihn bitte flach hin und die Beine hoch.", "beine_hoch", "aufsetzen"),
    ("legen sie ihm ein tuch auf die wunde aber nicht zu fest drücken", "druck_blutung", ""),
    ("bitte nehmen sie den verband nicht herunter", "druck_blutung", ""),
    ("halten sie den druck auf der wunde und lassen sie ja nicht los", "druck_blutung", ""),
    ("machen sie weiter und hören sie erst auf wenn die rettung da ist fest auf die brust drücken", "reanimation", ""),
    ("Drücken Sie weiter auf den Brustkorb und hören Sie nicht auf, bis die Kollegen übernehmen.", "reanimation", ""),
    ("Falls sie bewusstlos wird, geben Sie ihr nichts mehr zu trinken, legen Sie sie auf die Seite.", "seitenlage", "trinken"),
    ("solange sie hustet bitte nicht klopfen", "", "ruecken"),
    ("klopfen sie ihm jetzt fünfmal auf den rücken nicht zu zaghaft", "fremdkoerper", ""),
    ("geben sie ihr noch einen hub aber dann keinen mehr", "spray", ""),
    ("keinen zweiten hub mehr geben bitte", "", "spray"),
    ("bitte setzen sie ihn aufrecht hin und lassen sie ihn nichts trinken", "oberkoerper_hoch", "trinken"),
    ("lassen sie sie so liegen und bewegen sie sie bitte nicht", "nicht_bewegen", ""),
    ("heben sie ihn auf keinen fall auf", "nicht_bewegen", ""),
    ("beruhigen sie sie und lassen sie sie nicht aufstehen", "beruhigen,nicht_bewegen", ""),
    ("ziehen sie nicht an der nabelschnur und halten sie das baby warm", "geburt", ""),
    ("keine herzdruckmassage er atmet ja bitte auf die seite legen", "seitenlage", "reanimation"),
    ("bitte weiter drücken nicht aufhören die rettung ist gleich da", "reanimation", ""),
    ("warum geben sie ihm nichts zu trinken", "", None),
    ("haben sie ihm nichts zu trinken gegeben", "", None),
    ("wieso drücken sie nicht weiter", "", None),
    ("sperren sie bitte die haustür auf und gehen sie nicht weg", "tuer", ""),
    ("geben sie ihm einen traubenzucker aber nur wenn er nicht bewusstlos ist", "zucker", ""),
    ("bitte nicht mehr kühlen und mit einer decke zudecken", "nicht_bewegen", ""),
    ("trinken lassen sie ihn bitte nichts", "", "trinken"),
    ("Passen Sie bitte auf, dass sie nichts isst oder trinkt.", "", "trinken"),
    ("geben sie dem kind jetzt bitte keinen saft und auch sonst nichts", "", "trinken"),
    ("bitte nicht schlagen er bekommt ja noch luft lassen sie ihn kräftig husten", "fremdkoerper", "ruecken"),
    ("Drücken Sie fest auf die Wunde, das Tuch nicht wechseln, einfach ein zweites drauf.", "druck_blutung", ""),
    ("bitte das tuch nicht wechseln einfach ein zweites drauflegen", "druck_blutung", ""),
    ("drücken sie auf die brust keine angst sie können ihm nicht weh tun", "reanimation", ""),
    ("Drücken Sie einfach weiter, auch wenn es knackst, nicht aufhören!", "reanimation", ""),
    ("hören sie noch nicht auf drücken sie weiter auf die brust", "reanimation", ""),
    ("legen sie ihn bitte nicht hin er soll aufrecht sitzen bleiben", "oberkoerper_hoch", ""),
    ("bitte nichts mehr inhalieren lassen", "", "spray"),
    ("Geben Sie ihm vom Spray nichts mehr.", "", "spray"),
    ("wenn sie nicht schlucken kann geben sie ihr nichts sonst bitte einen saft", "zucker", ""),
    ("er darf auf keinen fall aufstehen lassen sie ihn bitte liegen", "nicht_bewegen", ""),
    ("legen sie die beine hoch und geben sie ihr nichts zu trinken", "beine_hoch", "trinken"),
    ("machen sie bitte die tür auf und lassen sie den hund nicht raus", "tuer", ""),
    ("bitte ganz ruhig bleiben sie sind nicht allein", "beruhigen", ""),
    ("geben sie ihm bitte ein stück zucker in den mund aber nichts zu trinken", "zucker", ""),
    ("Nicht kühlen, nicht aufstehen, einfach zudecken bitte.", "nicht_bewegen", ""),
    ("stellen sie bitte das warndreieck auf aber laufen sie nicht auf die fahrbahn", "absichern", "")
]
ERKANNT = """(l) => l.map((t) => { const f = { anleitungen: {} }; window.__lw.sim.testAnleitung({ wahr: { lage: { fall: f } } }, t); return Object.keys(f.anleitungen).sort().join(','); })"""
VERBOTEN = """([l, id]) => { const L = window.__lw, k = L.kontext(L.sim.einsatz(id)); return l.map((t) => (L.verstehen.anweisungKern(k, t).verbote || []).join(',')); }"""
NEU = """async ([fall, v, selbst]) => { const L = window.__lw, s = L.sim; for (let i = 0; i < 30; i++) { const e = await s.generiereFall(fall, v); const a = e.wahr.abfrage.anrufer;
  if (!!a.selbst !== selbst) continue; await s.call('anrufAnnehmen', e.id); return e.id; } return null; }"""
STAND = """(id) => { const e = window.__lw.sim.einsatz(id); return { a: e.anruf.gespraech.filter((m) => m.von === 'anrufer').map((m) => m.text).pop() || '', anl: Object.keys(e.wahr.lage.fall.anleitungen), log: JSON.stringify(e.log || e.protokoll || []).includes('Anleitung am Telefon'), m: e.wahr.abfrage.massnahmen || [] }; }"""
FRAG = "async ([id, t]) => { const L = window.__lw; await L.fragen(L.sim.einsatz(id), t); }"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1600, "height": 950}, accept_downloads=True); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}")); A.set_default_timeout(8000)
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto(f"http://localhost:{WEB}/?debug&seed=105"); A.wait_for_timeout(2500)
        A.evaluate("async () => { const L = window.__lw; L.sim.settings.generatorAktiv = false; L.sim.settings.ktAktiv = false; L.kiPrefsSetzen({ aktiv: false }); await L.codesystemLaden(await (await fetch('/abf_test.json')).json()); if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); }"); A.wait_for_timeout(800)

        # 1) wie ein Spieler: Verbot ins Gesprächsfeld schreiben
        def sagen(id, t):
            A.evaluate("(id) => { window.__lw.sel.waehle('einsatz', id); window.__lw.panelZeigen('abfrage'); }", id); A.wait_for_timeout(500); f = A.locator("input[aria-label='Eigene Frage an den Anrufer']:visible").first
            n = A.evaluate("(id) => window.__lw.sim.einsatz(id).anruf.gespraech.length", id); f.fill(t); f.press("Enter")
            A.wait_for_function("([id, n]) => { const g = window.__lw.sim.einsatz(id).anruf.gespraech; return g.length >= n + 2 && g[g.length - 1].von === 'anrufer'; }", arg=[id, n], timeout=8000); A.wait_for_timeout(150)
            r = A.evaluate(STAND, id); print("    ", t, "->", r["a"], r["anl"]); return r
        z = A.evaluate(NEU, ["hypoglykaemie", "A", False]); A.wait_for_timeout(1000)
        r = sagen(z, "Bitte geben Sie ihm nichts zu trinken und nichts zu essen.")
        A.screenshot(path=f"{S}/b105_verbot.png")
        check("nichts zu trinken" in r["a"] and not r["anl"] and not r["log"] and not r["m"], f"Unterzucker: Anrufer gibt nichts, keine Anleitung im Protokoll ({r})")
        r = sagen(z, "Geben Sie ihm bitte einen Saft zu trinken.")
        check(r["anl"] == ["zucker"] and r["log"], f"richtige Anleitung zählt weiter ({r['anl']})")
        k = A.evaluate(NEU, ["fk_kleinkind", "A", False]); r = sagen(k, "Nicht auf den Rücken schlagen, lassen Sie es selber husten.")
        check("nicht auf den Rücken" in r["a"] and "Kopf nach unten" not in r["a"] and not r["anl"], f"Kind: Anrufer klopft nicht ({r['a']})")
        r = sagen(k, "Lassen Sie ihn kräftig husten, solange er gut hustet, klopfen Sie nicht.")
        check(r["anl"] == ["fremdkoerper"] and "husten" in r["a"] and not r["m"], f"Kind: nur husten lassen ({r['a']}, {r['m']})")
        # Herzdruckmassage beginnen, weiter, aufhören
        h = A.evaluate("""async () => { const L = window.__lw, s = L.sim; for (const f of L.faelle.alleFaelle(true)) for (const v of f.varianten) { if (!(v.verlauf || []).concat(f.varianten.flatMap((x) => x.verlauf || [])).some((x) => x.mitAnleitung && x.mitAnleitung.typ === 'reanimation')) continue;
            const e = await s.generiereFall(f.id, v.id); if (!e || e.wahr.abfrage.anrufer.selbst || e.wahr.abfrage.antworten.at !== 'keine' || e.wahr.abfrage.szenario.ohneSicht) continue; await s.call('anrufAnnehmen', e.id); return e.id; } return null; }""")
        for _ in range(3):  # der Anrufer kann sich beim ersten Mal nicht trauen bzw. fragen, ob er den Patienten auf den Boden ziehen soll
            r = sagen(h, "Drücken Sie fest auf die Brust und zählen Sie laut mit.")
            if any("Herzdruckmassage" in x for x in r["m"]): break
        check(any("Herzdruckmassage" in x for x in r["m"]), "Herzdruckmassage läuft")
        r = sagen(h, "Hören Sie nicht auf zu drücken."); check(any("Herzdruckmassage" in x for x in r["m"]), "„Hören Sie nicht auf“: drückt weiter")
        r = sagen(h, "Hören Sie auf zu drücken."); check("hör auf" in r["a"] and not r["m"], f"„Hören Sie auf“: hört auf ({r['a']}, {r['m']})")

        # 2) Satzliste: Verbote, Anleitungen, Mischsätze, Fragen
        ist = A.evaluate(ERKANNT, [x[0] for x in SAETZE]); falsch = [(x[0], x[1], i) for x, i in zip(SAETZE, ist) if i != ",".join(sorted(y for y in x[1].split(",") if y))]
        for f in falsch: print("     Anleitung:", f)
        check(not falsch, f"Anleitungen in {len(SAETZE)} Sätzen richtig erkannt ({len(falsch)} falsch)")
        if A.evaluate("() => !!window.__lw.verstehen.anweisungKern"):
            l = [x for x in SAETZE if x[2] is not None]; ist = A.evaluate(VERBOTEN, [[x[0] for x in l], z]); falsch = [(x[0], x[2], i) for x, i in zip(l, ist) if i != x[2]]
            for f in falsch: print("     Verbot:", f)
            check(not falsch, f"Verbote in {len(l)} Sätzen richtig erkannt ({len(falsch)} falsch)")
            # Vorgabe für die KI (lokal und Gemini) und Prüfung ihrer Antwort
            r = A.evaluate("""(id) => { const L = window.__lw, e = L.sim.einsatz(id), k = L.kontext(e), t = 'Geben Sie ihm nichts zu trinken.', an = L.verstehen.anweisungKern(k, t), v = L.kiVerlauf(e, k, t, undefined, false, an.saetze);
              return { v: v[v.length - 1].content, p: ['Okay, ich geb ihm einen Saft … er trinkt.', 'Okay, ich geb ihm nichts.', 'Gut, ich lass das Glas stehen.'].map((a) => L.verstehen.anweisungPruefen(an, a).length) }; }""", z)
            check("VERBIETET" in r["v"] and "etwas Süßes" not in r["v"] and r["p"] == [1, 0, 0], f"KI bekommt das Verbot, falsche Antwort fällt auf ({r['p']})")
        else: check(False, "Verbote werden nicht erkannt")

        # 3) Fallpakete: jeden eingebauten Fall ausgeben und wieder einlesen
        r = A.evaluate("""() => { const F = window.__lw.faelle, ids = F.alleFaelle(true).map((f) => f.id), out = { n: ids.length, neu: 0, gleich: 0, fehler: [] };
          for (const id of ids) { const vor = JSON.parse(F.fallpaketExport([id])).faelle[0]; const x = F.fallpaketImport(F.fallpaketExport([id]), false); out.neu += x.neu; out.fehler.push(...x.fehler);
            const da = F.alleFaelle(true).find((f) => f.id === id + '_2'); if (da && JSON.stringify({ ...da, id }) === JSON.stringify(vor)) out.gleich++; if (da) F.fallLoeschen(da.id); }
          return out; }""")
        check(r["n"] >= 198 and r["neu"] == r["n"] == r["gleich"], f"alle {r['n']} eingebauten Fälle: ausgegeben, eingelesen, unverändert ({r['neu']} neu, {r['gleich']} gleich, {r['fehler'][:2]})")
        r = A.evaluate("""() => { const F = window.__lw.faelle, vor = JSON.parse(F.fallpaketExport([F.alleFaelle(true)[0].id])).faelle[0]; let n = 0;
          const teste = (fn) => { const f = structuredClone(vor); f.id = 'eigen_t' + n++; fn(f.varianten[0], f); const x = F.fallpaketImport(JSON.stringify({ format: 'leitwerk-faelle', version: 1, faelle: [f] }), false); F.fallLoeschen(f.id); return x.neu; };
          return { alt: ['nein', 'immer', 'RS', 'NFS', 'NFS-NKA', 'NFS-NKV', 'NFS-NKI'].map((na) => teste((v) => { delete v.braucht; v.na = na; })),
            unsinn: [teste((v) => { delete v.braucht; }), teste((v) => { v.braucht = 'Zauberer'; }), teste((v) => { v.braucht = 5; }), teste((v) => { v.braucht = null; }), teste((v) => { delete v.braucht; v.na = 'vielleicht'; }), teste((v) => { delete v.lage; }), teste((v) => { delete v.buchung; }), teste((v, f) => { f.varianten = []; }), teste((v, f) => { delete f.thema; })] }; }""")
        check(all(x == 1 for x in r["alt"]), f"alte Fallpakete mit „na“ gehen weiter ({r['alt']})"); check(not any(r["unsinn"]), f"Unsinn wird abgelehnt ({r['unsinn']})")

        # 4) wie ein Spieler: Spielmenü › Fälle › Exportieren und dieselbe Datei importieren (eigener Fall aus dem Editor)
        A.evaluate("() => { const F = window.__lw.faelle, f = structuredClone(F.alleFaelle(true)[0]); f.id = 'eigen_b105'; f.name = 'Mein Testfall'; F.fallSpeichern(f); }")
        A.mouse.click(133, 26); A.wait_for_timeout(1500)  # ☰ neben dem LeitWerk-Zeichen
        A.locator(".sm-nav:visible:has-text('Fälle')").first.click(); A.wait_for_timeout(900)
        with A.expect_download() as dl: A.locator("button.sm-k:visible:has-text('Exportieren')").first.click()
        dl.value.save_as(f"{S}/b105_faelle.json"); inhalt = json.load(open(f"{S}/b105_faelle.json", encoding="utf-8")); check([f["id"] for f in inhalt["faelle"]] == ["eigen_b105"], "Exportieren: Datei mit dem eigenen Fall")
        A.evaluate("() => window.__lw.faelle.fallLoeschen('eigen_b105')")
        with A.expect_file_chooser() as fc: A.locator("button.sm-k:visible:has-text('Importieren')").first.click()
        fc.value.set_files(f"{S}/b105_faelle.json"); A.wait_for_timeout(1000); t = A.locator(".sm-karte:visible").first.inner_text(); A.screenshot(path=f"{S}/b105_import.png")
        check("1 neu" in t and "Mein Testfall" in t and A.evaluate("() => window.__lw.faelle.alleFaelle(true).some((f) => f.id === 'eigen_b105')"), "Importieren: derselbe Fall ist wieder da")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
