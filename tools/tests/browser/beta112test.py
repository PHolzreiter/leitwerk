# Paket 2 aus dem Spielertest (31.12.2026), Gruppe B: Krankentransport, Funktexte und neue Simulation
#  Daueraufträge: beim Start keiner überfällig, Sonntag und Feiertag, „morgen“ in Liste und Übersicht, Uhrzeit ändern bleibt am selben Tag
#  KT-Übersicht: Vormerkung einzeln lösen, Nachfrage beim Storno, Auftrag von Hand, versteckte Codes · neues Spiel ohne Reste
#  KT-Hotline: Frau, Patient selbst, Stationen, „Wie gesagt“ · Funk: Messwerte, Krankenhausnamen, doppelte Fragen, Rechneruhr
# Aufruf: python3 beta112test.py <arbeitsordner> <web-build>
import json, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S, DIST = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9041", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
def teil(name, f):
    global fails
    print("---", name, flush=True)
    try: f()
    except Exception as e: print("FEHLER", name, "abgebrochen:", str(e)[:400], flush=True); fails += 1

INIT = """localStorage.setItem('leitwerk.persoenlich', JSON.stringify({ einfuehrung: true, einfDispo: true, statistikHinweis: true, animationen: false }));"""
NEU = """async ([j, m, t, h, min]) => { const s = window.__lw.sim; await s.call('neuesSpiel', new Date(j, m - 1, t, h, min).getTime()); s.pause(); s.state.zeit += 1; s.ktTick(s.state.zeit, 1);
  for (let n = 0; n < 2; n++) { for (let i = 0; i < 100 && (s.ktDauerLaeuft || i < 3); i++) await new Promise((r) => setTimeout(r, 100)); s.ktTick(s.state.zeit, 1); }
  return s.state.kt.filter((k) => k.quelle === 'dauer').map((k) => ({ id: k.id, ab: (k.d.abholung - s.state.zeit) / 6e4, serie: k.serie ?? '', ber: k.d.nach.bereich ?? k.d.von.bereich })); }"""
# ein Auftrag mit festen Orten; fuer = Minuten ab jetzt
AUFTRAG = """(o) => { const s = window.__lw.sim, L = window.__lw; const id = s.ktNeuManuell(); const khs = L.store.list('hospitals'); const h = khs.find((x) => x.kurzname === 'LK Horn'), kr = khs.find((x) => x.kurzname === 'UK Krems');
  s.ktSetze(id, { patient: { name: 'Sabine Berger', alter: 72, geschlecht: 'w', info: '' }, von: { lat: h.lat + o.v, lon: h.lon + o.v, label: 'Testweg ' + o.nr + ', Horn' }, nach: { lat: kr.lat, lon: kr.lon, label: 'UK Krems, Dialyse', khId: kr.id, bereich: 'DIA' }, lage: 'gehend', abholung: s.state.zeit + o.fuer * 6e4 });
  if (!o.offen) s.ktAnlegen(id); return id; }"""
MASKE = "(id) => { window.__lw.panelZeigen('kt'); window.__lw.sel.waehle('kt', id); }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); c = b.new_context(viewport={"width": 1500, "height": 950}, timezone_id="Europe/Vienna", locale="de-AT")
        c.route("https://*.workers.dev/**", lambda r: r.abort()); c.route("https://leitwerk.org/**", lambda r: r.abort()); c.add_init_script(INIT)
        A = c.new_page(); A.set_default_timeout(6000); A.on("pageerror", lambda e: logs.append(str(e)))
        A.goto("http://localhost:9041/?debug&seed=112"); A.wait_for_function("() => Object.keys(window.__lw?.sim.state.fahrzeuge ?? {}).length > 50", timeout=20000); A.wait_for_timeout(1200)
        A.evaluate("() => { const L = window.__lw; L.kiPrefsSetzen({ aktiv: false }); if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); }")

        band = lambda: " ".join(A.locator(".band-t:visible, .band:visible button").all_inner_texts())

        def dauer():
            alle = []
            for h, m in ((6, 30), (11, 44), (8, 15)): alle += A.evaluate(NEU, [2026, 12, 29, h, m])
            check(len(alle) > 10 and min(x["ab"] for x in alle) >= 19, f"E2-10: beim Start ist keine Fahrt überfällig ({len(alle)} Fahrten, früheste in {min(x['ab'] for x in alle):.0f} min)")
            art = lambda l: sorted({x["serie"][:3] for x in l})
            w, f, so = A.evaluate(NEU, [2026, 12, 29, 5, 0]), A.evaluate(NEU, [2027, 1, 1, 5, 0]), A.evaluate(NEU, [2027, 1, 3, 5, 0])
            check("DIA" in art(w) and "STR" in art(w), f"N2-5: Dienstag mit Dialyse und Bestrahlung ({art(w)})")
            check(art(f) == ["DIA"] and not so, f"N2-5: Neujahr nur Dialyse, Sonntag keine Daueraufträge ({art(f)}, {len(so)})")
            z = A.evaluate("""() => { const L = window.__lw, h = L.store.list('hospitals').filter((x) => /^(LK|UK)/.test(x.kurzname)); const n = {};
              for (let i = 0; i < 300; i++) { const d = L.krankentransport.zufallsDaten({ heim: { lat: 48.6, lon: 15.7, label: 'Testweg 1' }, khMit: () => h }, new Date(2027, 0, 3, 9, 0).getTime()); for (const o of [d?.von, d?.nach]) if (o?.khId) n[o.bereich] = 1; } return Object.keys(n); }""")
            check(not {"RAD", "CHE", "STR", "WUN", "END", "PHY"} & set(z), f"N2-5: am Sonntag keine Fahrten in geplante Ambulanzen ({z})")
            # selbst eingestellte Menge gilt auch am Sonntag (Zufall festgehalten: knapp unter der vollen Menge)
            z = A.evaluate("""() => { const s = window.__lw.sim, st = s.settings, alt = [s.generiereKt, Math.random, s.state.zeit, st.stunden, st.generatorAktiv], n = []; st.generatorAktiv = true; let da = 0; s.generiereKt = async () => { da++; };
              for (const t of [29, 34]) { s.state.zeit = new Date(2026, 11, t, 10, 0).getTime(); st.stunden = Array.from({ length: 24 }, () => ({ rd: 0, kt: 3600, sek: 0 })); da = 0; for (let i = 0; i < 100; i++) { Math.random = () => i / 100; s.ktTick(s.state.zeit, 500); } n.push(da); }
              [s.generiereKt, Math.random, s.state.zeit, st.stunden, st.generatorAktiv] = alt; return n; }""")
            check(z[0] == z[1] > 0, f"N2-5: eingestellte Zahl an Krankentransporten gilt auch am Sonntag ({z})")
        teil("Daueraufträge", dauer)

        def morgen():
            l = A.evaluate(NEU, [2026, 12, 29, 16, 5]); k = next(x for x in l if x["ab"] > 60 * 17 and x["ab"] < 60 * 21)
            A.evaluate(MASKE, k["id"]); A.wait_for_timeout(2500); t = band()
            check(re.search(r"spätestens morgen \d\d:\d\d losschicken", t), "N2-3: Übersicht sagt „spätestens morgen … losschicken“")
            A.evaluate("() => window.__lw.panelZeigen('einsatzliste')"); A.wait_for_timeout(800); t = A.evaluate("() => document.body.innerText")
            check(re.search(r"(Abholung|ab) (ab )?morgen \d\d:\d\d", t), "N2-3: Einsatzliste sagt „Abholung morgen …“ (schmal: „ab morgen …“)")
            # auch zu sehen, nicht nur im Text: nichts abgeschnitten, bei jeder üblichen Breite (ganz schmal zeigt die Einsatzliste keinen Zustand)
            eng = """(s) => { const l = [...document.querySelectorAll(s)].filter((e) => e.offsetParent && /\\d:\\d\\d/.test(e.textContent)); const zu = l.filter((e) => { const r = document.createRange(); r.selectNodeContents(e); const t = r.getBoundingClientRect(), z = e.parentElement.parentElement.getBoundingClientRect(); return e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1 || t.right > z.right + 9 || t.left < z.left - 1; }); return [l.length, zu.map((e) => e.textContent).slice(0, 3), l.some((e) => /morgen/.test(e.textContent))]; }"""
            for br, ho in ((1920, 1080), (1500, 950), (1280, 800)):
                A.set_viewport_size({"width": br, "height": ho}); A.evaluate(MASKE, k["id"]); A.wait_for_timeout(1500)
                li, fa = A.evaluate(eng, ".zab"), A.evaluate(eng, ".vzeit .los.um")
                A.screenshot(path=f"{S}/beta112-morgen-{br}.png")
                if br > 1300: check(li[0] > 3 and li[2] and not li[1], f"N2-3: Abholzeit in der Einsatzliste ganz zu sehen ({br}: {li})")
                check(fa[0] > 0 and fa[2] and not fa[1], f"N2-3: „spätestens morgen …“ bei den Fahrzeugen ganz zu sehen ({br}: {fa})")
            A.set_viewport_size({"width": 1500, "height": 950}); A.wait_for_timeout(500)
            A.evaluate(MASKE, k["id"]); A.wait_for_timeout(600); vor = A.evaluate("(id) => window.__lw.sim.ktAuftrag(id).d.abholung", k["id"])
            A.locator("button:visible", has_text="Ändern").nth(1).click(); f = A.locator("input[aria-label='Abholzeit']:visible"); f.fill("13:18"); f.dispatch_event("change"); A.wait_for_timeout(600)
            d = A.evaluate("([id, v]) => { const x = new Date(window.__lw.sim.ktAuftrag(id).d.abholung); return [x.getDate(), x.getHours(), x.getMinutes(), new Date(v).getDate()]; }", [k["id"], vor])
            check(d == [30, 13, 18, 30], f"N2-4: Uhrzeit geändert, der Tag bleibt morgen ({d})")
            r = A.evaluate("""() => { const K = window.__lw.krankentransport, j = new Date(2026, 11, 31, 22, 0).getTime(), t = (x) => K.ktZeit(x, j); return [t(j), t(j + 3 * 36e5), t(j + 48 * 36e5), t(K.uhrzeitAus('0:30', j)), t(K.uhrzeitAus('2130', j)), K.uhrzeitAus('25:00', j)]; }""")
            check(r == ["22:00", "morgen 01:00", "Sa 02.01. 22:00", "morgen 00:30", "21:30", None], f"Zeiten mit Tag ({r})")
            r = A.evaluate("""() => { const K = window.__lw.krankentransport, z = (t, h, m) => new Date(2026, 11, t, h, m).getTime(), u = (x, j, b) => K.ktZeit(K.uhrzeitAus(x, j, b), j);
              return [u('23:50', z(29, 23, 30), z(30, 0, 10)), u('0:10', z(29, 23, 30), z(29, 23, 50)), u('0:10', z(29, 16, 5), z(30, 23, 50)), u('20:00', z(29, 16, 5), z(30, 5, 56)), u('13:18', z(29, 16, 5), z(30, 13, 8)), u('0:30', z(29, 23, 30), z(30, 0, 10))]; }""")
            check(r == ["23:50", "morgen 00:10", "Do 31.12. 00:10", "morgen 20:00", "morgen 13:18", "morgen 00:30"], f"N2-4: Uhrzeit rund um Mitternacht ändern ({r})")
        teil("Fahrten für morgen", morgen)

        def maske():
            A.evaluate(NEU, [2026, 12, 29, 9, 0]); A.evaluate("() => { const s = window.__lw.sim; s.state.kt = []; const st = s.settings; st.generatorAktiv = false; }")
            ids = [A.evaluate(AUFTRAG, {"v": 0.01 * i, "nr": i, "fuer": 60 + 90 * i}) for i in range(3)]
            fz = A.evaluate("""async (ids) => { const s = window.__lw.sim; const f = Object.values(s.state.fahrzeuge).find((x) => x.rmTyp === 'KTW' && s.verfuegbar(x)); await s.call('ktVormerken', ids[0], f.id, 'neu', null); await s.call('ktSchicken', f.id);
              for (const i of ids.slice(1)) await s.call('ktVormerken', i, f.id, 'neu', null); return f.id; }""", ids)
            st = lambda: A.evaluate("(ids) => ids.map((i) => window.__lw.sim.ktAuftrag(i).status)", ids)
            check(st() == ["unterwegs", "vorgemerkt", "vorgemerkt"], f"eine Fahrt läuft, zwei vorgemerkt ({st()})")
            A.evaluate(MASKE, ids[2]); A.wait_for_timeout(900); k = A.locator(".fz-storno:visible"); txt = k.get_attribute("aria-label"); k.click(); A.wait_for_timeout(500)
            check(st() == ["unterwegs", "vorgemerkt", "offen"] and txt.startswith("Vormerkung lösen"), f"L5-5: nur der vorgemerkte Auftrag wird gelöst ({txt}: {st()})")
            A.evaluate(MASKE, ids[0]); A.wait_for_timeout(900); A.locator(".fz-storno:visible").click(); A.wait_for_timeout(500); frage = A.locator("text=Alle Fahrten stornieren?").count()
            check(frage == 1 and st()[0] == "unterwegs", f"L5-5: Storno der laufenden Fahrt fragt nach ({frage}, {st()})")
            if frage: A.locator("button", has_text="Alle stornieren").click(); A.wait_for_timeout(500)
            check(st() == ["offen"] * 3, f"nach dem Ja sind alle offen ({st()})")
            A.keyboard.press("Escape"); A.wait_for_timeout(900); t = A.evaluate("() => document.body.innerText.replace(/\\s+/g, ' ')"); check("3 Einsätze" in t and "0 Einsätze" not in t, f"F3-16: Spielmenü zählt offene Krankentransporte mit ({re.findall(r'[0-9]+ Einsätze?', t)})")
            A.keyboard.press("Escape"); A.wait_for_timeout(700)
            neu = A.evaluate("() => window.__lw.sim.ktNeuManuell()"); A.evaluate(MASKE, neu); A.wait_for_timeout(900); t = band()
            check("Zur Aufnahme" not in t and "unten mit „Ändern“" in t, "K2-11: von Hand angelegt – kein Knopf auf die leere Seite, sondern was zu tun ist (" + t[:200] + ")")
            A.locator("button:visible", has_text="Ändern").first.click(); A.locator("input[aria-label='Code suchen']").fill("KTR"); A.wait_for_timeout(400); m = A.locator(".dd-code [role=menuitem]", has_text="nur zu einer anderen Organisation")
            check(m.count() == 1, f"L4-16: Suche sagt, dass Codes zu einer anderen Organisation gehören ({m.all_inner_texts()})")
            if m.count(): m.click(); A.wait_for_timeout(400)
            n = A.locator(".dd-code [role=menuitem] .dd-c").all_inner_texts(); check(n and all("KTR" in x for x in n), f"L4-16: und zeigt sie auf Klick ({n[:3]})")
            A.keyboard.press("Escape")
        teil("KT-Übersicht", maske)

        def neuesSpiel():
            v = A.evaluate("""() => { const s = window.__lw.sim.state, h = window.__lw.store.list('hospitals')[0]; s.zeit += 5 * 36e5; s.funkGespraeche.push({ id: 'alt', sprueche: [], status: 'ende', zeit: s.zeit }); s.statusLog.push({ zeit: s.zeit }); s.khBelegung[h.id] = { alt: 1 }; return [s.funkGespraeche.length, s.statusLog.length, s.kt.length]; }""")
            A.evaluate(NEU, [2026, 12, 29, 7, 0])
            n = A.evaluate("""() => { const s = window.__lw.sim.state; return { funk: s.funkGespraeche.filter((g) => g.id === 'alt').length, log: s.statusLog.filter((x) => x.zeit > s.zeit).length, kh: Object.values(s.khBelegung).filter((x) => x.alt).length, einsaetze: s.einsaetze.length, kt: s.kt.filter((k) => k.quelle !== 'dauer').length }; }""")
            check(min(v) > 0 and not any(n.values()), f"E2-14/F2-5/N2-2: neues Spiel mit früherer Uhrzeit ohne Reste ({v} → {n})")
        teil("Neues Spiel", neuesSpiel)

        def hotline():
            r = A.evaluate("""() => { const L = window.__lw, K = L.krankentransport; const k = L.sim.ktAuftrag(L.sim.ktNeuManuell()); const kr = L.store.list('hospitals').find((x) => x.kurzname === 'UK Krems');
              const d = (g, selbst, sek) => { k.wahr.anrufer = { rolle: selbst ? 'Patient selbst' : 'Pflegekraft', name: 'Sabine Berger' }; k.wahr.d = { ...k.wahr.d, patient: { name: 'Sabine Berger', alter: 72, geschlecht: g, info: 'Tragsessel nötig' }, von: { lat: 48, lon: 15, label: 'Testweg 1' }, lage: 'sitzend', sauerstoff: true, transportmittel: 'qualifiziert', sek: sek ? { arzt: true, monitoring: true, zusage: '' } : null };
                return Object.fromEntries(['wer', 'von', 'sauerstoff', 'transportmittel', 'zustand', 'inkubator', 'arzt', 'lage'].map((id) => [id, L.ktAntwortOhneKi(k, { id, text: '' })])); };
              const o = { frau: d('w', false, true), selbst: d('w', true, false), mann: d('m', false, true) }; k.wahr.d.patient.geschlecht = 'w'; k.wahr.anrufer.rolle = 'Pflegekraft';
              o.ki = K.ktFeinschliff(k, 'Wann?', 'frage', 'Es kann sein, dass es später wird, sein Hausarzt weiß Bescheid, es muss jemand da sein und seine Tochter auch.');
              const st = (b, n) => K.stationText({ lat: 0, lon: 0, label: 'UK Krems, ' + n, khId: kr.id, bereich: b }); o.kiAnfang = [K.ktFeinschliff(k, 'Wann?', 'frage', 'Sein Termin ist um zehn, sein Mann fährt mit.'), K.ktFeinschliff(k, 'Wie geht es?', 'frage', 'Ihm geht es gut, er ist müde.'), K.ktFeinschliff(k, 'Wer?', 'frage', 'Seine Tochter fährt mit.')];
              o.alle = [...new Set(L.store.list('hospitals').flatMap((h) => h.einrichtungen ?? []))].map((b) => [b, K.stationText({ lat: 0, lon: 0, label: 'UK Krems, x', khId: kr.id, bereich: b }).replace(/ im UK Krems$/, '')]); o.st = [st('ZNA', 'x'), st('INT', 'x'), st('HKL', 'x'), st('fb_schockraum', 'x'), st('its_chirurgisch', 'x'), st('DIA', 'x')];
              o.wg = [K.wieGesagt('Sabine Berger, 72 Jahre.'), K.wieGesagt('Er ist wach.'), K.wieGesagt('Das weiß ich nicht genau.'), K.schonGefragt([{ von: 'leitstelle', text: '???' }, { von: 'anrufer', text: 'Wie bitte?' }], 'Was ist passiert?'), K.schonGefragt([{ von: 'leitstelle', text: 'Was ist passiert?' }, { von: 'anrufer', text: 'Sturz' }], 'Was ist passiert?')];
              L.sim.state.kt = L.sim.state.kt.filter((x) => x !== k); return o; }""")
            f, s = r["frau"], r["selbst"]
            check(f["sauerstoff"] == "Ja, Sauerstoff braucht sie." and "begleitet sein" in f["arzt"] and "begleitet sein" in f["zustand"] and f["inkubator"] == "Nein, eine Erwachsene.", f"N3-1: Sätze für eine Frau ({f['sauerstoff']} {f['arzt']} {f['inkubator']})")
            check(r["mann"]["sauerstoff"] == "Ja, Sauerstoff braucht er." and r["mann"]["inkubator"] == "Nein, ein Erwachsener.", "für einen Mann unverändert")
            check(r["ki"].startswith("Es kann sein, dass") and "ihr Hausarzt" in r["ki"] and "da sein und ihre Tochter" in r["ki"], f"N3-1: KI-Antwort – Zeitwort bleibt ({r['ki']})")
            check(s["von"].startswith("Bei mir zu Hause") and s["sauerstoff"].endswith("brauche ich.") and s["zustand"].startswith("Mir geht") and "ich brauche" in s["transportmittel"] and "selbst die Patientin" in s["wer"], f"N3-10: Patient selbst in der Ich-Form ({s['von']} {s['zustand']})")
            check(s["lage"].count("Tragsessel") == 1 and "Tragstuhl" not in s["lage"], f"N3-11: Tragsessel nur einmal ({s['lage']})")
            check(r["st"] == ["in der Zentralen Notaufnahme im UK Krems", "auf der Inneren Medizin im UK Krems", "im Herzkatheterlabor im UK Krems", "im Schockraum im UK Krems", "auf der Chirurgischen Intensiv im UK Krems", "auf der Dialyse im UK Krems"], f"N3-11: Stationen gebeugt ({r['st']})")
            check(r["kiAnfang"] == ["Ihr Termin ist um zehn, ihr Mann fährt mit.", "Ihr geht es gut, sie ist müde.", "Ihre Tochter fährt mit."], f"N3-1: KI-Antwort – auch am Satzanfang ({r['kiAnfang']})")
            alle = dict(r["alle"]); soll = {"its_interdisziplinaer": "auf der Anästhesiologischen Intensiv", "its_neuro": "auf der Neurologischen Intensiv", "amb_schrittmacher": "in der Schrittmacher-Ambulanz", "amb_praeoperativ": "in der Präoperativen Ambulanz", "amb_pvz": "in der Primärversorgung", "amb_notaufnahme": "in der Zentralen Notaufnahme"}
            falsch = {x: alle[x] for x in alle if (x in soll and alle[x] != soll[x]) or re.search(r"[-/–(]\s*$|isch(e|es)\b(?! \S)|der \S+(ische|ale|ive) | – |im \S+isches", alle[x])}
            check(len(alle) > 40 and set(soll) <= set(alle) and not falsch, f"N3-11: alle {len(alle)} Einrichtungen gebeugt und ohne Zusätze ({falsch})"); print("     ", sorted(alle.values()))
            check(r["wg"] == ["Wie gesagt: Sabine Berger, 72 Jahre.", "Wie gesagt: er ist wach.", "Das weiß ich nicht genau.", False, True], f"N3-9/F1-10: „Wie gesagt“ ({r['wg']})")
        teil("KT-Hotline", hotline)

        def funk():
            r = A.evaluate("""() => { const L = window.__lw, K = L.krankentransport; const kern = [...new Set(JSON.stringify(L.faelle.alleFaelle()).match(/"lage":"[^"]+"/g))].map((x) => x.slice(8, -1));
              const rest = kern.filter((x) => K.ohneVitalwerte(x) !== x).map(K.ohneVitalwerte).filter((x) => /\\bzu \\d|Körper(,|$)|\\b(mit|bei|von|einen?)(,|$)|^mit /.test(x));
              const kh = {}; for (const h of L.store.list('hospitals')) kh[h.kurzname] = [K.khWohin(h), K.khWo(h), K.khZum(h)]; return { n: kern.length, rest, kh, p: [K.ohneVitalwerte('Hitzschlag, Körpertemperatur 40,8, GCS 12, Blutdruck 95 zu 55'), K.ohneVitalwerte('Harnwegsinfekt mit Fieber 38,9 °C, neu verwirrt')], e: [K.minutenWort(1), K.minutenWort(5), K.jahreWort(1)] }; }""")
            check(r["n"] > 200 and not r["rest"], f"E2-9: keine Reste von Messwerten in {r['n']} Falltexten ({r['rest'][:5]})")
            check(r["p"] == ["Hitzschlag", "Harnwegsinfekt, neu verwirrt"], f"E2-9: Körpertemperatur und „mit Fieber“ ({r['p']})")
            soll = {"LK Horn": ["ins LK Horn", "im LK Horn", "zum LK Horn"], "Donaustadt": ["in die Klinik Donaustadt", "in der Klinik Donaustadt", "zur Klinik Donaustadt"], "Oberwart": ["nach Oberwart", "in Oberwart", "nach Oberwart"], "St. Anna": ["ins St. Anna Kinderspital", "im St. Anna Kinderspital", "zum St. Anna Kinderspital"], "Speising": ["ins Orthopädische Spital Speising", "im Orthopädischen Spital Speising", "zum Orthopädischen Spital Speising"], "Albert Schweitzer Klinik": ["in die Albert Schweitzer Klinik", "in der Albert Schweitzer Klinik", "zur Albert Schweitzer Klinik"], "TZ Meidling": ["ins TZ Meidling", "im TZ Meidling", "zum TZ Meidling"]}
            falsch = {k: r["kh"].get(k) for k, v in soll.items() if r["kh"].get(k) != v}
            check(not falsch, f"F2-8/N3-6: ins/im vor Krankenhäusern ({falsch})")
            check(r["e"] == ["1 Minute", "5 Minuten", "1 Jahr"], "N3-13: Einzahl")
            r = A.evaluate("""async () => { const s = window.__lw.sim, L = window.__lw; const don = L.store.list('hospitals').find((h) => h.kurzname === 'Donaustadt'); s.settings.generatorAktiv = false; const e = await s.generiere('kritisch'); const f = Object.values(s.state.fahrzeuge).find((x) => x.rmTyp === 'RTW' && s.verfuegbar(x)); const o = {};
              const echt = Date.now; s.funkSicherheit; for (const t of ['Frage: ist ein NEF oder RTW-C verfügbar', 'Frage nochmal: ist ein NEF oder RTW-C verfügbar', 'Frage nochmal: ist ein NEF oder RTW-C verfügbar', 'Patient ist stabil']) s.fzRuft(f, e, 'info', t);
              const g = s.leoGespraech(f.id); o.text = g.anliegen.text;
              // Nachfrage nach zwei fehlenden RTW
              const gesagt = []; const ruft = s.fzRuft, fehlt = s.fehlendeKraefte; s.fzRuft = (a, b, c, t) => gesagt.push(t); s.fehlendeKraefte = () => ({ na: 0, rtw: 2, bit: 0, nfs: 0, ersterRtw: false }); const z = s.state.einsaetze; s.state.einsaetze = [e];
              e.nachforderungen = [{ art: 'RTW', anzahl: 2, von: f.funkrufname, erinnert: s.state.zeit - 6 * 6e4, erledigt: false }]; s.funkTick(s.state.zeit); s.fzRuft = ruft; s.fehlendeKraefte = fehlt; s.state.einsaetze = z; o.nf = gesagt.find((t) => /schon unterwegs/.test(t));
              // Ziel über Funk: „fahren in die Klinik …“
              e.kh = { hospitalId: don.id, grund: 'x', durch: 'rtw', zeit: s.state.zeit }; f.einsatzId = e.id; f.phase = 'transport'; o.ort = s.phaseKurz(f, e); f.einsatzId = null; f.phase = 'frei';
              // Rechneruhr eine Stunde zurück
              g.status = 'wartet'; g.echtNaechster = Date.now() + 5000; await new Promise((r) => setTimeout(r, 900)); Date.now = () => echt() - 36e5; await new Promise((r) => setTimeout(r, 900)); o.rest = g.status === 'wartet' ? Math.round((g.echtNaechster - Date.now()) / 1000) : 0; Date.now = echt; return o; }""")
            check(r["text"].count("RTW-C") == 1 and "stabil" in r["text"], f"L5-24: dieselbe Frage nur einmal ({r['text']})")
            check(r["nf"] == "Frage, sind die 2 weiteren RTW schon unterwegs, Nachforderung noch offen", f"N3-12: Mehrzahl ({r['nf']})")
            check(r["ort"].endswith("in die Klinik Donaustadt"), f"F2-8: im Funkspruch ({r['ort']})")
            check(r["rest"] < 60, f"N2-9: Uhr zurückgestellt, der Funk läuft weiter (noch {r['rest']} s)")
        teil("Funk", funk)
        b.close()
finally: srv.terminate()
for l in logs: print("SEITE", l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
