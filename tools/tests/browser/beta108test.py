# Spielertest 30.12.2026, Paket 2, Gruppe Fälle, Medizin und Codes:
#  E1-4, F1-3, F1-11 der erste Satz passt zu Anrufer und Patient · E1-6 kein Patient gefunden, wenn keiner da ist ·
#  F1-4, F1-5 Körperstelle, Höhe und verbrannte Fläche aus der Geschichte · F1-6 „blutet stark“ und danach „Nein.“ ·
#  F1-7, N1-3 hinterlegter Code = Code einer ehrlichen Abfrage · F1-13 Tageszeiten · N1-4 „bewusstlos“ stuft nie herunter ·
#  N1-5, N1-6 Werte beim Ersticken und im schweren Asthmaanfall · N1-7 Zielkrankenhaus bei Hirnblutung und Bauchschlagader
# Aufruf: python3 beta108test.py <arbeitsordner> <web-build>
import re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9033", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

# n Notrufe eines Falls: wer ruft an, wer ist verletzt, was wird gesagt
ZIEHEN = r"""async ([fall, v, n]) => { const s = window.__lw.sim, out = []; for (let i = 0; i < n; i++) { const e = await s.generiereFall(fall, v); if (!e) continue;
  const w = e.wahr.abfrage, z = w.szenario, an = window.__lw.kontext(e).anrufer; out.push({ typ: an.typ, selbst: !!an.selbst, alter: z.patient.alter, w: z.patient.geschlecht === 'w', satz: z.hergang, ich: z.hergangIch || '', text: [...(z.geschehen || []), ...z.details].join(' '), code: e.wahr.code });
  s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); } return out; }"""
# Antwort ohne KI auf eine Frage des Kapitels
FRAGE = r"""async ([fall, v, id, n]) => { const L = window.__lw, s = L.sim, out = []; for (let i = 0; i < n; i++) { const e = await s.generiereFall(fall, v); if (!e) continue;
  const w = e.wahr.abfrage, f = [...Object.values(L.store.schema.globale_fragen || {}).flat(), ...L.store.schema.kapitel[w.kapitel].fragen].find((x) => x.id === id);
  out.push(L.antwortOhneKi(L.kontext(e), f)); s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); } return out; }"""
KH = r"""async ([fall, v]) => { const s = window.__lw.sim, e = await s.generiereFall(fall, v); const id = s.verdacht(e), b = window.__lw.zuweisung.zuweisungBuchung(id); s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); return { id, ab: b.optionen }; }"""
BLATT = r"""async ([fall, v, kern, p]) => { const L = window.__lw, s = L.sim, e = await s.generiereFall(fall, v); const l = e.wahr.lage; s.verdacht(e); if (kern) l.fall.kern = kern; Object.assign(l.patienten[0], p || {});
  const b = L.akte.patientBlatt(e); s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); return { ekg: b.w.ekg.fall, et: b.w.co2.et, af: b.w.af, still: b.w.still }; }"""
FEHL = r"""async (fall) => { const s = window.__lw.sim, e = await s.generiereFall(fall); if (e.anruf) e.anruf.status = 'beendet';
  // 200 m neben der gemeldeten Stelle: „nach kurzer Suche gefunden“ wäre hier falsch
  s.settings.verortungRadius = 150; e.meldung.adresseFalsch = false;
  s.aktualisiere(e.id, { adresse: { lat: e.wahr.lat + 0.0018, lon: e.wahr.lon, label: e.wahr.adresse }, code: e.wahr.code });
  const km = (a) => Math.hypot(a.lat - e.wahr.lat, (a.lon - e.wahr.lon) * 0.66), f = Object.values(s.state.fahrzeuge).filter((x) => s.verfuegbar(x) && !x.kt && x.kategorie === 'RTW').sort((a, b) => km(a) - km(b))[0]; s.alarmiere(e.id, [f.id]);
  for (let i = 0; i < 600 && f.einsatzId === e.id; i++) { s.state.zeit += 15000; s.updateVehicle(f, s.state.zeit); await new Promise((r) => setTimeout(r, 0)); for (let k = 0; k < 300 && s.routingBusy.size; k++) await new Promise((r) => setTimeout(r, 5)); }
  return { p: e.protokoll.map((x) => x.text), grund: Object.values(e.endegrund || {}) }; }"""
LADEN = "async (d) => { await window.__lw.codesystemLaden(await (await fetch(d)).json()); }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 900})
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto("http://localhost:9033/?debug&seed=9033"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; Object.assign(s.settings, { generatorAktiv: false, ktAktiv: false, khGrundAktiv: false }); s.state.naechster = { stabil: 1e15, dringend: 1e15, kritisch: 1e15 }; }")
        z = lambda f, v=None, n=20: A.evaluate(ZIEHEN, [f, v, n])

        # ---- beide Codesysteme: hinterlegter Code = Code einer ehrlichen Abfrage (zuerst das eingebaute)
        bef = [x for x in A.evaluate("() => window.__lw.faellePruefen()") if "Code" in x["fehler"]]
        check(not bef, f"eingebautes Codesystem: jeder hinterlegte Code ist erfragbar {bef[:3]}")
        r = z("freibad_hitze_kind", "A", 2) + z("trampolin_arm", "A", 2); namen = A.evaluate("(l) => l.map((c) => window.__lw.store.schema.codes[c].name)", [x["code"] for x in r])
        check(not any(re.search("Mehrere|Stiege", n) for n in namen), f"Hitze beim Kind nicht „mehrere“, Trampolin nicht „Stiege“ {sorted(set(namen))}")
        A.evaluate(LADEN, "/abf_test.json"); A.wait_for_timeout(800)
        bef = A.evaluate("() => window.__lw.faellePruefen()"); check(not bef, f"Testschema: Prüfprogramm ohne Befund {bef[:3]}")
        r = A.evaluate(r"""() => { const L = window.__lw, sch = L.store.schema, f = L.schemaFkt.bestimmeCode, basis = { alter: 40, geschlecht: 'm', anzahl_patienten: '1', at: 'normal' };
          const kr = f(sch, '12', { ...basis, bw: 'nein', krampft: 'mehrere', epilepsie: 'ja' }), wach = f(sch, '7', { ...basis, bw: 'ja', art: 'verbrennung', brennt_noch: 'ja' }), weg = f(sch, '7', { ...basis, bw: 'nein', art: 'verbrennung', brennt_noch: 'ja' });
          return { kr: sch.codes[kr.code].name, wach: wach.code, weg: weg.code }; }""")
        check("rampfanfall" in r["kr"] or "Epileptiker" in r["kr"], f"andauernder Krampfanfall bleibt einer ({r['kr']})")
        check(r["wach"] == r["weg"], f"brennende Person wird durch „bewusstlos“ nicht heruntergestuft ({r['wach']} / {r['weg']})")

        # ---- Hinweise des Prüfprogramms: kein Satz, der nicht zu jedem Anrufer passt
        h = A.evaluate("() => window.__lw.faelle.alleFaelle(true).flatMap((f) => window.__lw.fallHinweise(f)).filter((x) => /Erster Satz|Ich-Form|starke Blutung, die|Text sagt Atemnot/.test(x.fehler))")
        check(not h, f"kein erster Satz passt nur zu einem Teil der Anrufer {h[:3]}")
        eigen = A.evaluate("() => { const f = structuredClone(window.__lw.faelle.alleFaelle(true).find((x) => x.id === 'finger_brotmaschine')); f.hergang = ['Ich hab mich in den Finger geschnitten!', 'Mein Mann blutet so stark!']; return window.__lw.fallHinweise(f).map((x) => x.fehler); }")
        check(sum("Erster Satz" in x for x in eigen) == 2 and any("starke Blutung" in x for x in eigen), "das Prüfprogramm meldet solche Sätze in eigenen Fällen")

        # ---- E1-4 und F1-3: gezogene Notrufe
        r = z("finger_brotmaschine"); check(not any(re.search(r"\b[Ii]ch hab mich", x["satz"]) for x in r if not x["selbst"]), "Schnitt im Finger: Angehörige sagen nicht „Ich hab mich geschnitten“")
        r = z("badewanne_hilflos"); check(not any(x["w"] and "Mann" in x["satz"] for x in r) and not any(x["typ"] == "nachbar" and "mein" in x["satz"].lower() and "nachbar" not in x["satz"].lower() for x in r), "Badewanne: keine Patientin als „mein Mann“")
        r = z("auffahr_stadt"); check(not any("mein Genick" in x["satz"] for x in r), "Auffahrunfall: Zeugen haben kein eigenes Genickweh")
        for f in ("bluterbrechen", "arbeitsunfall_hand"):
            r = [x for x in z(f, None, 24) if x["selbst"]]; check(bool(r) and all(re.match(r"Ich |Mir ", x["ich"]) for x in r), f"{f}: Der Patient spricht von sich selbst ({len(r)}, {r[0]['ich'][:50] if r else ''})")
        r = z("az_verschlechterung", None, 12); check(not any(re.search(r"^(Mein Vater|Mein Mann|Ein alter Mann|Meine Mutter) geht es", x["satz"]) for x in r) and any(re.search(r"geht es", x["satz"]) for x in r), f"richtiger Fall: „{next((x['satz'] for x in r if 'geht es' in x['satz']), '')[:50]}“")
        r = z("langlieger", None, 16); check(not any(re.search(r"Ich hab (mein|ein) ", x["satz"]) for x in r), "Langlieger: „Ich hab meinen Vater am Boden gefunden“")

        r = z("tierpark_biss"); check(any(x["typ"] == "tierpfleger" for x in r) and not any("Bewohner" in x["satz"] for x in r), f"Tierpark: Die Tierpflegerin spricht nicht von einem Bewohner „{r[0]['satz'][:45]}“")
        for f in ("gartenteich_kind", "hundebiss_kind", "trampolin_arm"):
            A.evaluate("(f) => { const x = window.__lw.faelle.alleFaelle(true).find((y) => y.id === f); window.__anr = x.anrufer; x.anrufer = ['nachbar']; }", f)  # Nachbarn rufen selten an
            r = z(f, None, 8); A.evaluate("(f) => { window.__lw.faelle.alleFaelle(true).find((y) => y.id === f).anrufer = window.__anr; }", f)
            check(bool(r) and all(x["typ"] == "nachbar" and "ind von den Nachbarn" in x["satz"] and not re.search("[Mm]eine? Nachbar", x["satz"] + x["text"]) for x in r), f"{f}: Nachbarn sagen „{r[0]['satz'][:55] if r else ''}“")
        r = [x for x in z("jugend_betrunken", None, 30) if x["typ"] != "begleiter" and x["alter"] < 18 and "Da sitzt" not in x["satz"]]; check(bool(r) and all(re.match(r"Ein (junges Mädchen|Bursch) ", x["satz"]) for x in r), f"Jugendliche: Fremde sagen „{r[0]['satz'][:40] if r else ''}“")
        r = [x["ich"] or x["satz"] for x in z("rufhilfe_schwach", None, 16)]; check(any("dreht sich alles" in x for x in r) and not any("dreht mich" in x for x in r), "Rufhilfe: „mir dreht sich alles“")

        # ---- F1-4 bis F1-6: konkrete Antworten
        q = lambda f, v, i, n=6: A.evaluate(FRAGE, [f, v, i, n])
        for f, v, i, soll in (("stapler_fuss", "A", "koerperteil", r"Fuß"), ("forst_baum", "A", "koerperteil", r"Unterschenkel|Bein"), ("sporthalle_knoechel", "A", "region", r"Knöchel|Fuß"), ("kettensaege", "B", "region", r"Oberschenkel|Bein"),
                              ("sturz_huefte", "A", "region", r"Hüfte"), ("langlieger", "B", "region", r"Hüfte"), ("heim_bett_gerutscht", "A", "region", r"Hüfte"), ("trampolin_arm", "A", "hoehe", r"Trampolin"), ("wickeltisch_sturz", "A", "hoehe", r"Wickeltisch"), ("reiten_sturz", "A", "hoehe", r"Pferd"),
                              ("radweg_sturz", "A", "hoehe", r"Rad"), ("kind_tee_verbrueht", "B", "flaeche", r"Schulter|Brust")):
            r = q(f, v, i); gut = [x for x in r if re.search(soll, x) or re.search(r"weiß|keine Ahnung|glaub", x)]
            check(len(gut) == len(r) and any(re.search(soll, x) for x in r), f"{f}: {sorted(set(r))[:3]}")
        r = q("kind_platzwunde", "A", "blutung_stark"); check(all(re.search(r"blutet|weiß", x) for x in r), f"Platzwunde: nicht nur „Nein.“ {sorted(set(r))[:2]}")
        r = q("schwanger_erbrechen", "A", "blutung_stark"); check(not any("blutet" in x for x in r) and "Nein." in r, f"Schwangere ohne Blutung: {sorted(set(r))[:2]}")
        r = q("schwanger_blutung", "A", "blutung_stark"); check(any("blutet schon" in x for x in r) and not any("Tuch" in x for x in r), f"Blutung in der Schwangerschaft: {sorted(set(r))[:2]}")
        for v in ("A", "B"):
            r = q("hohe_wand_sturz", v, "alpin", 3); c = {x["code"] for x in z("hohe_wand_sturz", v, 3)}; namen = A.evaluate("(l) => l.map((c) => window.__lw.store.schema.codes[c].name)", list(c))
            check(not any(re.search("Lift|Gondel", x) for x in r + namen), f"Absturz am Steig {v}: kein Gondelabsturz {sorted(set(r))} {namen}")

        # ---- F1-13: keine festen Tageszeiten bei Fällen, die rund um die Uhr kommen
        texte = " ".join(x["text"] + x["satz"] for f in ("heim_einweisung", "fieber_ehemann", "hypoglykaemie", "bauchschmerzen", "pflegeheim_fieber", "katheter_verstopft", "migraene") for x in z(f, None, 5))
        t = re.findall(r"heute (?:früh|Vormittag|Nachmittag)|seit dem (?:Vormittag|Frühstück)|Mittagessen", texte); check(not t, f"keine unpassenden Tageszeiten {t[:4]}")

        # ---- N1-7: Zielkrankenhaus
        for f, v, ab in (("kopfschmerz_ploetzlich", "A", "ak_neurochirurgie"), ("kopfschmerz_ploetzlich", "B", "ak_neurochirurgie"), ("bauchschmerzen", "C", "ak_gefaesschirurgie"), ("hexenschuss", "C", "ak_gefaesschirurgie"), ("aortendissektion", "A", "ak_herzchirurgie")):
            r = A.evaluate(KH, [f, v]); check(bool(r["ab"]) and all(ab in o for o in r["ab"]), f"{f} {v}: {r['id']}")

        # ---- N1-5, N1-6: Patientenwerte
        tot = {"bw": "nein", "at": "keine", "sichtung": "rot"}
        r = A.evaluate(BLATT, ["bolus_gasthaus", "B", "bewusstlos, keine Atmung, Reanimation läuft", tot]); check(r["still"] == "rea" and r["ekg"] == "asystolie", f"Ersticken: kein Kammerflimmern ({r['ekg']})")
        r = A.evaluate(BLATT, ["kreislaufstillstand", None, "Kreislaufstillstand, Reanimation läuft", tot]); check(r["ekg"] == "vf", f"plötzlicher Herzstillstand beim Erwachsenen bleibt Kammerflimmern ({r['ekg']})")
        kern = A.evaluate("() => window.__lw.faelle.alleFaelle(true).find((f) => f.id === 'asthma').varianten.flatMap((v) => (v.verlauf || []).map((x) => x.lage || '')).find((x) => /erschöpft/.test(x))")
        r = A.evaluate(BLATT, ["asthma", "B", kern, {"bw": "getruebt", "at": "abnorm", "sichtung": "rot"}]); check(r["et"] >= 50 and r["af"] < 25, f"erschöpfter Asthmaanfall: CO₂ {r['et']}, Atmung {r['af']}")

        # ---- E1-6: niemand da
        for f in ("hosentasche", "scherzanruf"):
            r = A.evaluate(FEHL, f); check(not any("gefunden (ca." in x for x in r["p"]) and any("Fehleinsatz" in x for x in r["p"]), f"{f}: niemand vor Ort, Fehleinsatz gemeldet")
            check(r["grund"] == ["fehleinsatz"], f"{f}: Endgrund {r['grund']}")
        check(not logs, f"keine Fehler auf der Seite {logs[:2]}")
finally:
    srv.terminate()
print("FEHLER:", fails)
sys.exit(1 if fails else 0)
