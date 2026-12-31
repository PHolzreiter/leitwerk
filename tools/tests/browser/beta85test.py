# 1.0.2-beta (Paul 17.12.2026): Meine Statistik – Spielzeit (gesamt, disponiert, Pilot, geflogen), selbst disponierte
# Notfälle/KT/SEK, Anrufe; anonyme Meldung (zufällige Kennung je Monat, ohne Namen/Orte), Schalter in den Einstellungen.
# Aufruf: python3 beta85test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8986", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
try:
    # 0) Quelltext: keine Schlüssel, Meldung ohne Namen/Orte
    st = open(os.path.join(REPO, "src", "ui", "statistik.ts"), encoding="utf-8").read()
    check("statistik.leitwerk.workers.dev" in st, "Statistik geht an den eigenen Dienst")
    check(not re.search(r"(api[_-]?key|token|secret)\s*[:=]", st, re.I), "kein Schlüssel im Programm")
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true}))")
        A.goto("http://localhost:8986/?debug&seed=8986"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)

        # 1) Zeit zählen: Spiel, Menü, Pilot, Flug, Leerlauf
        r = A.evaluate("""() => { const Z = window.__lw.statistik.zaehleTakt; const neu = () => ({ ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] });
            const L = (o) => Object.assign({ imSpiel: false, pilot: false, simDaten: false, inDerLuft: false, modus: 'solo', simulator: '' }, o);
            const a = neu(); Z(a, 15, L({ imSpiel: true }), true);
            const m = neu(); Z(m, 15, L({}), true);
            const weg = neu(); Z(weg, 15, L({ imSpiel: true }), false);
            const pl = neu(); Z(pl, 15, L({ imSpiel: true, pilot: true, simDaten: true, inDerLuft: true, simulator: 'msfs' }), false);
            const pb = neu(); Z(pb, 15, L({ imSpiel: true, pilot: true, simDaten: true, inDerLuft: false }), true);
            return { a, m, weg, pl, pb }; }""")
        check(r["a"]["ges"] == 15 and r["a"]["dispo"] == 15 and r["a"]["pilot"] == 0, f"im Spiel: zählt LeitWerk und Disponiert ({r['a']['ges']}/{r['a']['dispo']})")
        check(r["m"]["ges"] == 15 and r["m"]["dispo"] == 0, "im Hauptmenü: zählt nur „In LeitWerk“")
        check(r["weg"]["ges"] == 0, "ohne Bedienung (Leerlauf) zählt nichts")
        check(r["pl"]["ges"] == 15 and r["pl"]["pilot"] == 15 and r["pl"]["flug"] == 15 and r["pl"]["dispo"] == 0, f"Pilot in der Luft zählt auch ohne Maus/Tastatur ({r['pl']})")
        check(r["pb"]["pilot"] == 15 and r["pb"]["flug"] == 0, "Pilot am Boden: Pilotzeit, aber nicht geflogen")

        # 2) Einsätze zählen: Notfall einmal (auch bei Nachalarmierung), KT und SEK getrennt
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim, T = L.statistik.test; T.zuruecksetzen();
            const e = await s.generiereFall('kind_platzwunde'); const frei = Object.values(s.state.fahrzeuge).filter(f => f.status === 'freiWache' && /RTW|KTW/.test(f.rmTyp || f.typ || f.kategorie || ''));
            const r1 = await s.call('alarmiere', e.id, [frei[0].id]); const r2 = frei[1] ? await s.call('alarmiere', e.id, [frei[1].id]) : null;
            const nachAlarm = L.statistik.werte().heute.nf; e.zustand = 'abgeschlossen'; T.fertigZaehlen(s); T.fertigZaehlen(s);
            s.state.kt = s.state.kt || [];
            s.state.kt.push({ id: 'test-kt-1', eingang: s.state.zeit, d: {}, wahr: { d: {} } }, { id: 'test-sek-1', eingang: s.state.zeit, d: { sek: true }, wahr: { d: { sek: true } } });
            s.nachBefehl('ktVormerken', ['test-kt-1'], null); s.nachBefehl('ktVormerken', ['test-kt-1'], null); s.nachBefehl('ktVormerken', ['test-sek-1'], null);
            s.nachBefehl('anrufAnnehmen', ['x'], null);
            const ktVor = L.statistik.werte().heute.kt; for (const k of s.state.kt) if (k.id.startsWith('test-')) k.status = 'erledigt'; T.fertigZaehlen(s); T.fertigZaehlen(s);
            s.state.kt = s.state.kt.filter(k => !k.id.startsWith('test-'));
            const w = L.statistik.werte(); return { nachAlarm, ktVor, heute: w.heute, gesamt: w.gesamt, r1: String(r1 ?? '') }; }""")
        h = r["heute"]
        check(r["nachAlarm"] == 0, f"Notfall zählt noch nicht beim Alarm, erst beim Abschluss ({r['nachAlarm']})")
        check(h["nf"] == 1, f"Notfall einmal gezählt, auch mit zweitem Fahrzeug ({h['nf']})")
        check(r["ktVor"] == 0, f"KT zählt noch nicht beim Vormerken, erst beim Abschluss ({r['ktVor']})")
        check(h["kt"] == 1 and h["sek"] == 1, f"KT und SEK getrennt, jeder Auftrag einmal (KT {h['kt']}, SEK {h['sek']})")
        check(h["anrufe"] == 1, f"angenommener Anruf gezählt ({h['anrufe']})")
        check(r["gesamt"]["nf"] >= h["nf"], "Gesamt enthält heute")

        # 3) Meldung: anonym, nur Zahlen, Kennung je Monat
        m = A.evaluate("() => window.__lw.statistik.vorschau('1.0.2-beta')")
        print("    Meldung", json.dumps(m, ensure_ascii=False)[:300])
        check(re.fullmatch(r"[0-9a-f]{24}", m["k"] or "") is not None, f"zufällige Kennung ({m['k']})")
        check(m["kanal"] == "beta" and m["v"] == "1.0.2-beta", "Kanal und Version")
        erlaubt = {"k", "tag", "v", "kanal", "os", "min", "n", "arten", "sims"}
        check(set(m.keys()) <= erlaubt, f"nur erlaubte Felder ({sorted(m.keys())})")
        txt = json.dumps(m, ensure_ascii=False)
        check(not re.search(r"Pilot|Name|lat|lon|@|Straße|Gasse", txt), "keine Namen, Orte oder Koordinaten in der Meldung")
        check(all(isinstance(v, (int, float)) for v in m["min"].values()) and all(isinstance(v, (int, float)) for v in m["n"].values()), "Minuten und Anzahlen sind Zahlen")
        k2 = A.evaluate("() => { const T = window.__lw.statistik.test.daten(); return Object.keys(T.kennung); }")
        check(len(k2) >= 1 and all(re.fullmatch(r"\d{4}-\d{2}", x) for x in k2), f"Kennung gilt je Monat ({k2})")

        # 4) Einstellungen: Seite „Meine Statistik“ mit Schalter (Standard an)
        # Werte sieht man nur mit verbundenem Discord-Konto (beta93test prüft beides)
        A.evaluate("() => { localStorage.setItem('leitwerk.konto.v1', JSON.stringify({ konto: { schluessel: 'test', name: 'Test', nummer: null, geraet: 'test', tickets: [], tage: {} } })); }")
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' })"); A.wait_for_timeout(1500)
        A.click(".l-tab:has-text('Mein Platz')"); A.wait_for_timeout(800)
        A.click(".l-spage:has-text('Meine Statistik')"); A.wait_for_timeout(1000)
        t = A.evaluate("() => document.body.innerText")
        check("spielzeit" in t.lower() and "selbst disponiert" in t.lower(), "Seite „Meine Statistik“ zeigt Spielzeit und Einsätze")
        check("Anonyme Spielstatistik senden" in t, "Schalter „Anonyme Spielstatistik senden“")
        an = A.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.persoenlich') || '{}').statistikSenden")
        check(an is None or an is True, f"Senden ist standardmäßig an ({an})")
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
