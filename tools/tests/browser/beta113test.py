# 1.0.5-beta (Spielertest 30.12.2026, Paket 2), Gruppe D: Telefongespräche und Abfrage
#  E1-3, E1-14 gesprochene Fragen fragen dasselbe und klingen richtig, auch für Selbstanrufer und in der KT-Hotline ·
#  E1-15 Hinweis zur Aufwertung · F1-1, F1-2 frei getippte Fragen ohne KI (Mundart, mehrere Fragen, Hausnummer) ·
#  F1-8 Kapitelsuche · F1-9, N3-21 Selbstanrufer bei Anleitungen · F1-12, L5-9, L5-21 Antworten als ganze Sätze und aus der Geschichte ·
#  N1-2 Rückenschläge, Handtuch, zur Seite · L5-8, L5-20, L5-22 Rückruf wegen falscher Adresse · L5-17 Ortssuche · N3-14 Großschaden-Texte
# Aufruf: python3 beta113test.py <arbeitsordner> <web-build>
import re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9043", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
def teil(name, f):
    global fails
    print("---", name, flush=True)
    try: f()
    except Exception as e: print("FEHLER", name, "abgebrochen:", str(e)[:400], flush=True); fails += 1

HELFER = r"""() => { const L = window.__lw, s = L.sim; const T = window.T = { L, s };
  T.weg = (e) => { s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); };
  // Notruf eines Falls, bis die Bedingung passt (z. B. Patient ruft selbst an)
  T.fall = async (id, ok = () => true, n = 60) => { for (let i = 0; i < n; i++) { const e = await s.generiereFall(id); if (e && ok(L.kontext(e), e)) return e; if (e) T.weg(e); } throw new Error('kein passender Notruf: ' + id); };
  T.frage = async (e, l) => Object.fromEntries(await Promise.all(l.map(async (q) => [q, await L.anruferAntwort(e, L.kontext(e), q)])));
  T.fragen = () => { const g = L.store.schema, m = new Map(); for (const f of [...Object.values(g.globale_fragen || {}).flat(), ...Object.values(g.kapitel).flatMap((k) => k.fragen)]) m.set(f.id + '|' + f.text, f); return [...m.values()]; }; }"""
LADEN = "async (d) => { await window.__lw.codesystemLaden(await (await fetch(d)).json()); }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 900}); A.set_default_timeout(8000)
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true, animationen: false}))")
        A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto("http://localhost:9043/?debug&seed=9043"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; Object.assign(s.settings, { generatorAktiv: false, ktAktiv: false, khGrundAktiv: false }); s.state.naechster = { stabil: 1e15, dringend: 1e15, kritisch: 1e15 }; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate(HELFER)
        ev = A.evaluate

        def sprechen(name):
            def f():
                # jede Frage des Codesystems, zwölf Mal gezogen: für einen Selbstanrufer und für eine Angehörige
                r = ev("""() => { const { L } = T, S = L.store.schema, out = { ich: [], er: [] };
                  for (const f of T.fragen()) if (f.typ !== 'kapitelwahl') for (let j = 0; j < 12; j++) { const o = { zufall: () => j / 12 }; out.ich.push([f.id, L.sprechFrage(f, S, { anrufer: '1' }, o)]); out.er.push([f.id, L.sprechFrage(f, S, { geschlecht: 'm' }, o)]); } return out; }""")
                ich = sorted({t for _, t in r["ich"]}); schlecht = [t for t in ich if re.search(r"schaut Sie|Bitten Sie Sie|Sagen Sie Ihnen|\b(ist|hat|kann|atmet|blutet|schaut|will) Sie\b|\bSie\b[^.?!]* will\b|\ber soll\b", t)]
                check(len(ich) > 40 and not schlecht, f"{name}: Selbstanrufer werden richtig angeredet ({len(ich)} Sätze) {schlecht[:3]}")
                um = sorted({t for i, t in r["er"] + r["ich"] if i in ("sprachschw", "laehmung", "fast_gesicht", "fast_arm", "aelter6h", "schwer_pat", "blutung_stark") and re.search(r"ganze Sätze|normal bewegen|Seiten gleich|gleich hochheben|Wie lang|Wie schwer|wie stark", t)})
                check(not um, f"{name}: „Ja“ bedeutet beim Sprechen dasselbe wie in der Abfrage {um[:3]}")
            return f

        def freie():
            r = ev("""async () => { const e = await T.fall('schnittwunde', (k) => !k.anrufer.selbst && k.szenario.umgebung.length > 0); e.anruf.gespraech = [{ von: 'anrufer', text: 'x', zeit: 0 }]; const k = T.L.kontext(e);
              const a = await T.frage(e, ['Hallo?', 'Hören Sie mich?', 'wos is gschehn', 'Is er bei Bewusstsein', 'Ist er wach?', 'Ist er ansprechbar? Atmet er normal? Blutet es stark?', 'Wo tut es weh?', 'Wo ist er verletzt?', 'Welche Hausnummer ist es genau?', 'Unter welcher Nummer erreiche ich Sie?', 'Welcher Stock ist es?', 'Seit wann?', 'Hat er Vorerkrankungen?', 'Sind Sie beim Patienten?', 'Brauchen Sie Hilfe?']); T.weg(e); return { a, adresse: k.adresse, nummer: k.anrufer.nummer, um: k.szenario.umgebung, hergang: k.szenario.hergang }; }""")
            a = r["a"]; w = "weiß ich nicht"
            check("hör Sie" in a["Hallo?"] and "hör Sie" in a["Hören Sie mich?"], "„Hallo?“ und „Hören Sie mich?“ bekommen eine Antwort")
            check("geschnitten" in a["wos is gschehn"], f"Mundart wird verstanden: „{a['wos is gschehn'][:60]}“")
            check(all(re.search(r"wach|munter|schaut einen an", a[q]) for q in ("Ist er wach?", "Is er bei Bewusstsein")), f"Bewusstsein: „{a['Ist er wach?']}“")
            d = a["Ist er ansprechbar? Atmet er normal? Blutet es stark?"]; check(bool(re.search(r"wach|munter|schaut", d) and re.search("atmet", d) and re.search("blut|tropft", d.lower())), f"drei Fragen auf einmal, drei Antworten: „{d}“")
            check(all(re.search(r"Finger|Hand|Daumen", a[q]) for q in ("Wo tut es weh?", "Wo ist er verletzt?")), f"„Wo tut es weh?“ nennt die Stelle, nicht die Adresse: „{a['Wo tut es weh?']}“")
            check(r["adresse"].split(",")[0] in a["Welche Hausnummer ist es genau?"] and r["nummer"] not in a["Welche Hausnummer ist es genau?"] and r["nummer"] in a["Unter welcher Nummer erreiche ich Sie?"], "Hausnummer = Adresse, Nummer = Telefonnummer")
            check(r["um"][0].lower()[:6] in a["Welcher Stock ist es?"].lower(), f"Stock und Zufahrt: „{a['Welcher Stock ist es?']}“")
            check(all(w not in a[q] for q in ("Seit wann?", "Sind Sie beim Patienten?", "Brauchen Sie Hilfe?")), f"Dauer, „beim Patienten?“ und „Hilfe?“: „{a['Seit wann?']}“")

        def umgekehrt():
            # „Kann er sprechen?“ fragt umgekehrt wie das Feld der Abfrage: nie Ja oder Nein, sondern wie es ist
            r = ev("""async () => { const out = {}; for (const [id, ich] of [['brustschmerz', false], ['brustschmerz', true], ['asthma', false], ['epilepsie_bekannt', false], ['schnittwunde', false], ['nasenbluten', false], ['insult', false], ['tia', false], ['verbrennung_kueche', true]]) { const e = await T.fall(id, (k) => !!k.anrufer.selbst === ich && (id !== 'insult' || k.wahrheit.bw === 'ja')); e.anruf.gespraech = [{ von: 'anrufer', text: 'x', zeit: 0 }]; const w = T.L.kontext(e).wahrheit;
              const a = await T.frage(e, ['Kann er sprechen?', 'Kann er normal reden?', 'Kann er ganze Sätze sprechen?', 'Ist er orientiert?', 'Hat die Blutung aufgehört?', 'Hat er eine normale Hautfarbe?', 'Kann er beide Arme heben?', 'Hat er sich verletzt?', 'Ist etwas gebrochen?', 'Hat er Schmerzen?', 'Wie stark sind die Schmerzen?', 'Strahlt der Schmerz aus?', 'Was tut Ihnen weh?']); a.w = { sprachschw: w.sprachschw, verwirrt: w.verwirrt }; T.weg(e); out[id + (ich ? '_ich' : '')] = a; } return out; }""")
            fragen = ["Kann er sprechen?", "Kann er normal reden?", "Kann er ganze Sätze sprechen?", "Ist er orientiert?", "Hat die Blutung aufgehört?", "Hat er eine normale Hautfarbe?", "Kann er beide Arme heben?"]
            jn = [(i, q, a[q]) for i, a in r.items() for q in fragen if re.match(r"(Ja|Nein)\b", a[q])]; check(not jn, f"umgekehrt gestellte Fragen: kein blankes Ja oder Nein {jn[:3]}")
            b, a = r["brustschmerz"], r["asthma"]
            check("redet ganz normal" in b["Kann er sprechen?"] and "klar im Kopf" in b["Ist er orientiert?"] and "nirgends" in b["Hat die Blutung aufgehört?"], f"Brustschmerz: „{b['Kann er sprechen?']}“ „{b['Ist er orientiert?']}“ „{b['Hat die Blutung aufgehört?']}“")
            check(("einzelne Wörter" in a["Kann er sprechen?"]) == (a["w"].get("sprachschw") == "ja") and "durcheinander" in r["epilepsie_bekannt"]["Ist er orientiert?"], f"Asthma: „{a['Kann er sprechen?']}“, nach dem Krampf: „{r['epilepsie_bekannt']['Ist er orientiert?']}“")
            check("redet ganz normal" not in r["insult"]["Kann er sprechen?"], f"Schlaganfall: „{r['insult']['Kann er sprechen?']}“")
            q = "Hat er sich verletzt?"; check(all(r[i][q].startswith("Nein") for i in ("brustschmerz", "brustschmerz_ich", "nasenbluten")) and "Finger" in r["schnittwunde"][q] and "verbrüht" in r["verbrennung_kueche_ich"][q], f"Schmerzen sind keine Verletzung: { {i: a[q] for i, a in r.items()} }")
            check(not any(re.search("Finger|Nase|Bauch", x["Ist etwas gebrochen?"]) for x in r.values()), "„Ist etwas gebrochen?“ nennt nicht einfach die Wunde")
            check(all("Brust" not in b[q] for q in ("Wie stark sind die Schmerzen?", "Strahlt der Schmerz aus?")) and b["Was tut Ihnen weh?"] == "In der Brust." and b["Hat er Schmerzen?"] == "Ja, in der Brust.", f"Schmerzfragen: „{b['Was tut Ihnen weh?']}“, die Stelle nur, wenn danach gefragt ist")

        def notizen():
            # was für die KI in Du-Form notiert ist, liest der Anrufer nie so vor
            r = ev("""async () => { const { L } = T, out = []; for (const id of ['pflegeheim_fieber', 'copd', 'sturz_huefte', 'psych_eingesperrt', 'asthma', 'nasenbluten', 'bluthochdruck']) for (let i = 0; i < 6; i++) { const e = await L.sim.generiereFall(id); if (!e?.anruf) continue; e.anruf.gespraech = [{ von: 'anrufer', text: 'x', zeit: 0 }]; out.push(...Object.values(await T.frage(e, ['Sind Sie allein?', 'Ist noch jemand da?', 'Welcher Stock?', 'Nimmt er Medikamente?', 'Hat er Allergien?']))); T.weg(e); }
              const x = await T.fall('schnittwunde'), k = L.kontext(x); T.weg(x); const fest = ["Außer dir ist deine Schwester da und kann helfen (z. B. die Haustür aufmachen).", "Deine Tochter ist bei dir.", "Eine Kollegin ist bei ihr, du telefonierst vom Stationszimmer und gibst Anweisungen an sie weiter.", "Du stehst allein vor der Tür."].map((x) => L.verstehen.kernAntwort(k, ['dabei'], { saetze: [x], felder: {}, unbekannt: false })); return { out, fest }; }""")
            s = [t for t in r["out"] + r["fest"] if re.search(r"\b([Dd]u|[Dd]ir|[Dd]ich|[Dd]ein\w*|gibst|\w+ierst)\b|\(", t)]; check(len(r["out"]) > 100 and not s, f"keine Notizen in Du-Form ({len(r['out'])} Antworten) {s[:3]}")
            check(r["fest"][0] == "Außer mir ist meine Schwester da und kann helfen." and r["fest"][2].startswith("Eine Kollegin ist bei ihr, ich telefonier"), f"„{r['fest'][0]}“ „{r['fest'][2]}“")

        def erfunden():
            r = ev("""async () => { const { L } = T, o = {}, f = (id) => T.fragen().find((q) => q.id === id); for (const [id, feld, ich] of [['auge_metallspan', 'augen', false], ['auge_metallspan', 'augen', true], ['harnwegsinfekt_frau', 'anz_symptome', null], ['aerztefunk_einweisung', 'anforderer', null]]) { const e = await T.fall(id, (k) => ich === null || !!k.anrufer.selbst === ich, 150); o[feld + (ich ? '_ich' : '')] = L.antwortOhneKi(L.kontext(e), f(feld) ?? { id: feld, typ: 'auswahl', text: '' }); T.weg(e); } return o; }""")
            check("Schlag" not in r["augen"] + r["augen_ich"] and "Auge" in r["augen"] and "Auge" in r["augen_ich"], f"Span im Auge: „{r['augen']}“ / „{r['augen_ich']}“")
            check("Husten" not in r["anz_symptome"] and "Ärztefunkdienst" in r["anforderer"], f"keine erfundenen Beschwerden („{r['anz_symptome']}“), wer anfordert: „{r['anforderer']}“")

        def saetze():
            r = ev(r"""async () => { const { L } = T, out = [], ids = L.faelle.alleFaelle(true).map((f) => f.id).filter((_, i) => i % 6 === 0);
              for (const id of ids) { const e = await L.sim.generiereFall(id); if (!e?.anruf) continue; const k = L.kontext(e); for (const f of [...Object.values(L.store.schema.globale_fragen || {}).flat(), ...(L.store.schema.kapitel[k.kapitel]?.fragen || [])]) if (f.optionen?.length) out.push([id, f.id, L.antwortOhneKi(k, f), f.optionen.map((o) => o.label)]); T.weg(e); } return out; }""")
            roh = [(i, f, t) for i, f, t, opt in r if re.search(r" / | – (Wiederbelebung|anleiten)|\(etwa|er/sie", t)]
            check(len(r) > 200 and not roh, f"Antworten sind Sätze, keine Beschriftungen der Abfrage ({len(r)} geprüft) {roh[:3]}")
            x = ev("""async () => { const e = await T.fall('schnittwunde', (k) => !k.anrufer.selbst), k = T.L.kontext(e); k.kapitel = '21'; const f = (id) => T.L.store.schema.kapitel['21'].fragen.find((q) => q.id === id);
              const out = Object.fromEntries(T.L.store.schema.kapitel['21'].fragen.map((q) => [q.id, T.L.antwortOhneKi(k, q)])); T.weg(e); return out; }""")
            check(sum("weiß ich nicht" in t for t in x.values()) <= len(x) / 3 and bool(re.search("geschnitten|kommt von", x["ursache"])), f"anderes Kapitel gewählt: Der Anrufer weiß trotzdem, woher es blutet {x}")

        def anleiten():
            r = ev("""async () => { const { L } = T; const a = await T.fall('schnittwunde', (k) => !k.anrufer.selbst), i = await T.fall('brustschmerz', (k) => k.anrufer.selbst); const f = (e, t) => L.verstehen.anweisungKern(L.kontext(e), t);
              const t = ['Legen Sie ihn auf den Rücken', 'Klopfen Sie ihm fünfmal fest auf den Rücken', 'Umfassen Sie ihn von hinten und drücken Sie fest in den Bauch', 'Drücken Sie ein Handtuch auf die Wunde', 'Drehen Sie ihn zur Seite', 'Heben Sie die Beine an', 'Legen Sie das Telefon zur Seite', 'Drücken Sie fest auf die Brust'];
              const out = { typ: Object.fromEntries(t.map((x) => [x, f(a, x).typen])), ich: [] }; for (const x of ['Beruhigen Sie sich', 'Legen Sie die Beine hoch', 'Setzen Sie sich aufrecht hin', 'Bewegen Sie sich nicht', 'Sperren Sie die Tür auf']) for (let n = 0; n < 6; n++) out.ich.push(...f(i, x).fest); T.weg(a); T.weg(i); return out; }""")
            t = list(r["typ"].values()); soll = [[], ["fremdkoerper"], ["fremdkoerper"], ["druck_blutung"], ["seitenlage"], ["beine_hoch"], [], ["reanimation"]]
            check(t == soll, f"Anleitungen werden richtig erkannt {[k for k, x, y in zip(r['typ'], t, soll) if x != y]}")
            h = ev("""async (l) => { const { L } = T, a = await T.fall('schnittwunde', (k) => !k.anrufer.selbst), o = l.map((x) => { const q = L.verstehen.anweisungKern(L.kontext(a), x); return [q.typen, q.fest.join(' ')]; }); T.weg(a); return o; }""", ["Pressen Sie ein sauberes Handtuch fest drauf", "Legen Sie ein Handtuch fest um den Arm", "Nehmen Sie ein sauberes Handtuch und wickeln Sie es fest um den Arm", "Kühlen Sie die Stelle mit einem nassen Handtuch", "Holen Sie saubere Handtücher", "Sie soll nicht pressen, holen Sie Handtücher", "Wickeln Sie das Baby in ein Handtuch", "Stellen Sie sich hinter ihn, umfassen Sie den Bauch und ziehen Sie kräftig nach oben."])
            check([x[0] for x in h] == [["druck_blutung"]] * 3 + [[]] + [["geburt"]] * 3 + [["fremdkoerper"]], f"Handtuch: auf die Wunde, zum Kühlen oder für die Geburt {[x[0] for x in h]}")
            check("Rücken" not in h[7][1] and "Schulterbl" not in h[7][1] and h[7][1] != "", f"Griff in den Oberbauch: „{h[7][1]}“")
            f = [x for x in r["ich"] if re.search(r"\b(er|ihn|ihm|sie|ihr)\b", x)]; check(len(r["ich"]) > 10 and not f, f"wer selbst Patient ist, redet dabei von sich {sorted(set(f))[:3]}")

        def kapitel():
            soll = {"blutdruck": "krank", "motorsäge": "verletzung", "elektroroller": "verkehrsunfall", "kind kommt": "schwangerschaft", "speibt": "bauch", "zahnweh": "krank", "ohrenschmerzen": "krank", "redet komisch": "schlaganfall", "arm hängt": "schlaganfall", "durchfall": "krank", "verwirrt": "krank", "atemstillstand": "stillstand", "putzmittel getrunken": "vergiftung", "nabelschnur": "schwangerschaft", "grill": "brand", "ski": "sturz", "strom": "strom", "nasenbluten": "blutung"}
            r = ev("(w) => { const S = window.__lw.store.schema; return w.map((x) => { const k = window.__lw.kapitelZumText(S, x)[0]; return k ? S.kapitel[k.kapitel].thema : null; }); }", list(soll))
            falsch = [(w, i) for w, i in zip(soll, r) if i != soll[w]]; check(not falsch, f"Kapitelsuche: der erste Vorschlag passt ({len(soll)} Alltagswörter) {falsch[:5]}")

        def orte():
            r = ev("async (l) => { await window.__lw.stellen.laden(); const o = {}; for (const q of l) o[q] = (await window.__lw.suche(q)).map((h) => h.label); return o; }", ["S5 km 23,4", "S5 Kilometer 23,4", "S5 bei Kilometer 23,4 Richtung Krems", "auf der S5 23,4 Richtung Krems", "Tunnel Dürnstein", "Dürnstein Tunnel", "Tunnel", "im Tunnel bei Dürnstein auf der B3"])
            check(all(any("Krems" in h for h in r[q]) for q in list(r)[:4]) and all(len(r[q]) == 1 and "Krems" in r[q][0] for q in list(r)[2:4]), f"Autobahn-Kilometer, wie der Anrufer ihn sagt {r['S5 bei Kilometer 23,4 Richtung Krems']}")
            check(all(any("Tunnel Dürnstein" in h for h in r[q]) for q in list(r)[4:]), "der Tunnel bei Dürnstein ist zu finden")
            g = ev("(a) => window.__lw.gesagteAdresse(a, ['Ein Unfall ' + a + '!'])", "auf der S5 bei Kilometer 23,4 Richtung Krems"); check("Richtung Krems" in (g or "") and "23,4" in g, f"Kilometer mit Komma bleibt ganz ({g})")

        def rueckruf():
            r = ev("""async () => { const { L, s } = T; const e = await T.fall('brustschmerz', (k) => !k.anrufer.selbst && !k.ortUnbekannt); s.anrufAnnehmen(e.id); T.e = e; e.anruf.gespraech.push({ zeit: s.state.zeit, echt: 0, von: 'anrufer', text: 'Hilfe!' });
              s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat + 0.02, lon: e.wahr.lon, label: 'Falschgasse 22, 3500 Krems' } }); s.anrufAuflegen ? s.anrufAuflegen(e.id) : (e.anruf.status = 'beendet'); e.anruf.status = 'beendet';
              s.state.zeit += 20 * 60000; e.meldung.adresseFalsch = true; e.adressePruefen = true; s.anrufAnnehmen(e.id); L.sel.waehle(e.id); L.panelZeigen('abfrage'); s.emit?.();
              const l = ['Die Rettung findet Sie nicht, wo genau sind Sie?', 'Welche Hausnummer ist es genau?']; const falsch = await T.frage(e, l), prompt = L.systemPrompt(L.kontext(e)); e.meldung.adresseFalsch = false; const richtig = await T.frage(e, l); e.meldung.adresseFalsch = true; return { falsch: Object.values(falsch), richtig: Object.values(richtig), prompt: typeof prompt === 'string' ? prompt : JSON.stringify(prompt) }; }""")
            check(all("orten" in t for t in r["falsch"]) and all("stimmt" in t for t in r["richtig"]), f"Rückruf wegen falscher Adresse: „{r['falsch'][0]}“")
            check("nicht angenommen" not in r["prompt"] and "findet euch nicht" in r["prompt"], "die KI erfährt den richtigen Grund für den Rückruf")
            A.wait_for_timeout(900); k = A.locator(".frage-k").first; t = k.inner_text()
            check("Notfallort" in t and "Handy-Ortung" in t and "Falschgasse 22" in t, f"beim Rückruf ist die Ortsfrage offen: „{t[:80]!r}“")
            check(k.locator("button.prim", has_text="Handy-Ortung").count() == 1, "die Handy-Ortung ist hervorgehoben")
            d = A.locator(".live").first.inner_text(); m = re.search(r"(\d+):(\d+)", d); check(bool(m) and int(m[1]) < 2, f"die Gesprächsdauer beginnt neu ({d})")
            ev("() => { const { s, e } = T; s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse } }); }"); A.wait_for_timeout(600)
            t = A.locator(".a-frage").first.inner_text(); check("Wo genau ist der Notfallort" not in t, "mit der neuen Adresse ist die Ortsfrage erledigt"); ev("() => { T.e.anruf.status = 'beendet'; T.weg(T.e); T.s.emit?.(); }")

        def kt():
            r = ev("""async () => { const { L, s } = T; let k; for (let i = 0; i < 30 && !k; i++) { const x = await s.generiereKt('hotline'); if (x && !x.wahr.d.sek && !x.wahr.d.von?.khId && !x.wahr.d.von?.einrichtung) k = x; } const d = k.wahr.d; k.wahr.anrufer = { rolle: 'Patient selbst', name: d.patient.name }; d.sauerstoff = true; d.transportmittel = 'qualifiziert';
              const ant = ['von', 'sauerstoff', 'transportmittel', 'zusatz'].map((id) => L.ktAntwortOhneKi(k, { id, text: '' }));
              const nach = []; for (let i = 0; i < 8; i++) { k.anruf = null; k.nachfrage = false; k.status = 'offen'; k.d = { ...d, termin: s.state.zeit - 3600000, abholung: s.state.zeit - 3600000 }; s.ktTick(s.state.zeit, 1000); nach.push(JSON.stringify(k.anruf ?? '')); } s.state.kt = []; return { ant, nach, name: d.patient.name }; }""")
            check("Bei mir zu Hause" in r["ant"][0] and not any(re.search(r"\b(er|sie|ihm|ihr) ?(braucht|zu Hause)|braucht (er|sie)", t) for t in r["ant"]), f"KT-Hotline, Patient ruft selbst an: „{r['ant'][0][:30]} … {r['ant'][2]}“")
            check(any("Ich warte" in n for n in r["nach"]) and not any(f"für {r['name']}" in n for n in r["nach"]), "Nachfrage: „Ich warte auf meinen Transport“")

        def stelleUndAlter():
            r = ev("""async () => { const o = { weh: [], ja: [], blut: [], alter: [] }; for (let i = 0; i < 8; i++) { const e = await T.L.sim.generiereFall('bluterbrechen'); if (!e?.anruf) continue; e.anruf.gespraech = [{ von: 'anrufer', text: 'x', zeit: 0 }]; const a = await T.frage(e, ['Wo tut es Ihnen weh?', 'Wo haben Sie Schmerzen?', 'Haben Sie Schmerzen?', 'Wo blutet es?']); o.weh.push(a['Wo tut es Ihnen weh?'], a['Wo haben Sie Schmerzen?']); o.ja.push(a['Haben Sie Schmerzen?']); o.blut.push(a['Wo blutet es?']); T.weg(e); }
              for (let i = 0; i < 16; i++) { const e = await T.L.sim.generiereFall('psych_eingesperrt'); if (!e?.anruf) continue; e.anruf.gespraech = [{ von: 'anrufer', text: 'x', zeit: 0 }]; o.alter.push((await T.frage(e, ['Wie alt ist sie?']))['Wie alt ist sie?']); T.weg(e); } return o; }""")
            check(len(r["weh"]) > 8 and not any("Kopf" in t for t in r["weh"] + r["ja"]), f"Bluterbrechen: Es tut nicht „am Kopf“ weh ({sorted(set(r['weh']))[:2]})")
            check(len(r["alter"]) > 5 and all(re.fullmatch(r"So um die \d+\.|\d+ Jahre\.", t) for t in r["alter"]), f"verschlossene Tür: Das Alter ist ein ganzer Satz ({sorted(set(r['alter']))[:3]})")

        teil("Stelle und Alter", stelleUndAlter); teil("gesprochene Fragen", sprechen("eingebautes Codesystem")); teil("freie Fragen", freie); teil("umgekehrte Fragen", umgekehrt); teil("Notizen", notizen); teil("nichts erfunden", erfunden); teil("Antworten", saetze); teil("Anleitungen", anleiten); teil("Kapitelsuche", kapitel); teil("Ortssuche", orte); teil("Rückruf", rueckruf); teil("KT-Hotline", kt)
        def ampds():
            ev(LADEN, "/abf_test.json"); A.wait_for_timeout(800); sprechen("Testschema")()
            r = ev("(w) => { const S = window.__lw.store.schema; return w.map((x) => window.__lw.kapitelZumText(S, x)[0]?.kapitel ?? null); }", ["blutdruck", "motorsäge", "elektroroller", "kind kommt", "speibt", "redet komisch"])
            check(r[0] != "21" and r[1] != "29" and r[2] == "29" and r[3] == "24" and r[4] == "1" and r[5] == "28", f"Kapitelsuche auch dort ({r})")
        teil("Testschema", ampds)
        code = open(DIST + "/assets/index.js", encoding="utf8").read(); check("KTW, BKTW" not in code and "wegen dichten Nebel " not in code and "Ein Sanitäter der Messe" not in code and "dichten Nebels" in code and "Im Zweifel: keine Aufwertung" in code, "Texte: kein BKTW, „dichten Nebels“, „Einen Sanitäter“, Hinweis zur Aufwertung")
        check(not logs, f"keine Fehler auf der Seite {logs[:2]}")
        b.close()
finally:
    srv.terminate()
print("FEHLER:", fails)
sys.exit(1 if fails else 0)
