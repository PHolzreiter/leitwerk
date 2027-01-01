# 1.0.2-beta (Paul 20.12.2026): Storno/Endegründe ausgebaut und Ticket 32.
# - Ticket 32: ein Patient, ein anderes Transportfahrzeug hat ihn schon – der KTW wartet nicht weiter auf den Notarzt
#   (fordert ihn nicht neu an), sondern wird mit „Übergabe an anderes Einsatzmittel“ frei.
# - neue Endegründe: Abbestellt durch Einsatzmittel vor Ort, Abbestellt durch Anrufer/Patient, Patient nicht angetroffen
#   (getrennt vom Fehleinsatz ohne Einsatzgrund); jeder automatische Endegrund steht im Protokoll.
# - Ausgang des ganzen Einsatzes (Einsatzmaske, Einsatzliste – auch Storno und Übergabe), Auswahl schon im Einsatz,
#   „Meine Statistik“ zählt die Ausgänge der selbst disponierten Notfälle.
# Aufruf: python3 beta87test.py <arbeitsordner> <web-build>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8988", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

HELFER = r"""
window.__t = {
  s: () => window.__lw.sim,
  fz: (kat, ausser = [], nahe) => { const s = window.__lw.sim; const d = (f) => nahe ? (f.lat - nahe.lat) ** 2 + (f.lon - nahe.lon) ** 2 : 0;
    return Object.values(s.state.fahrzeuge).filter((f) => (Array.isArray(kat) ? kat.includes(f.rmTyp) : f.kategorie === kat) && s.verfuegbar(f) && !f.einsatzId && !f.pilot && !f.wechselOffen && !/flughafen/i.test(`${f.funkrufname} ${f.stationName}`) && !ausser.includes(f.id)).sort((a, b) => d(a) - d(b))[0]; },
  einsatz: async (k = 'dringend') => { const s = window.__lw.sim; for (let i = 0; i < 30; i++) { const e = await s.generiere(k); if (e && e.wahr.lage && e.wahr.lage.patienten.length === 1) { e.adresse = { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse || 'Test' }; if (e.anruf) e.anruf.status = 'beendet'; e.wahr.fehleinsatz = null; return e; } } return null; },
  amBO: (fz, e) => { const s = window.__lw.sim; fz.phase = 'vorOrt'; fz.lat = e.wahr.lat; fz.lon = e.wahr.lon; s.setStatus(fz, 'amBO'); },
  rufe: [],
};
(() => { const s = window.__lw.sim; const alt = s.fzRuft.bind(s); s.fzRuft = (fz, e, art, text) => { __t.rufe.push({ fz: fz.id, art, text }); return alt(fz, e, art, text); }; })();
"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 900})
        ctx.add_init_script("(() => { localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema:'hell', einfuehrung:true})); })()")
        A = ctx.new_page(); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto("http://localhost:8988/?debug&seed=87"); A.wait_for_timeout(2500)
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(1200)
        A.evaluate("() => { const st = structuredClone(window.__lw.store.settings); st.generatorAktiv = false; st.ktAktiv = false; st.acnAktiv = false; st.tempoBeiNotruf = false; window.__lw.store.setSettings(st); window.__lw.sim.setWetter('klar'); }")
        A.evaluate(HELFER)

        # ---- Liste der Endegründe
        r = A.evaluate("() => { const L = window.__lw.endegrund; return { t: L.ENDEGRUND_TEXT, a: L.AUSGANG_TEXT.transport }; }")
        t = r["t"]
        check(len(t) == 9 and t.get("abbestelltVorOrt") == "Abbestellt durch Einsatzmittel vor Ort" and t.get("abbestelltAnrufer") == "Abbestellt durch Anrufer/Patient" and t.get("nichtAngetroffen") == "Patient nicht angetroffen", f"neun Endegründe, drei neue ({len(t)})")
        check(all(t.get(k) for k in ["uebergabe", "storno", "revers", "belassung", "verstorben", "fehleinsatz"]), "die bisherigen sechs bleiben")

        # ---- Ticket 32: KTW wartet auf den Notarzt, der RTW hat den Patienten schon – KTW wird frei (Übergabe), keine neue Nachforderung
        r = A.evaluate("""async () => { const s = __t.s(); const e = await __t.einsatz();
            const ktw = __t.fz(['KTW'], [], e.wahr), rtw = __t.fz(['RTW'], [ktw.id], e.wahr), nef = __t.fz('NEF', [], e.wahr);
            s.alarmiere(e.id, [ktw.id, rtw.id, nef.id]); __t.amBO(ktw, e); __t.amBO(rtw, e);
            e.wahr.transport = true; e.wahr.revers = false; e.wahr.reversGeprueft = true; e.naWarten = { seit: s.state.zeit - 20 * 60000, gemeldet: true };
            // NEF hat übergeben und ist frei, der RTW fährt mit dem Patienten ins Krankenhaus
            s.freigeben(nef); rtw.phase = 'transport'; s.setStatus(rtw, 'zumZO');
            __t.rufe.length = 0; const vorher = (e.nachforderungen || []).length;
            s.entscheideTransport(ktw, e, s.state.zeit);
            return { frei: ktw.einsatzId == null, g: e.endegrund && e.endegrund[ktw.id], nf: (e.nachforderungen || []).length - vorher,
                     rufe: __t.rufe.filter((x) => x.fz === ktw.id).map((x) => x.text), naWarten: e.naWarten,
                     prot: e.protokoll.map((p) => p.text).filter((x) => /transportiert|Endgrund/.test(x)) }; }""")
        print("    ", r)
        check(r["frei"] and r["g"] == "uebergabe", "Ticket 32: KTW wird frei, Endegrund „Übergabe an anderes Einsatzmittel“")
        check(r["nf"] == 0 and not any("Notarzt" in x for x in r["rufe"]), "Ticket 32: keine neue Notarzt-Nachforderung")
        check(any("transportiert" in x for x in r["prot"]) and any("Storno/Endgrund" in x for x in r["prot"]), "Ticket 32: steht im Einsatzprotokoll")

        # Rang: steht nur ein KTW abfahrbereit, übernimmt der RTW – der KTW wird frei; mehrere Patienten: nichts davon
        r = A.evaluate("""async () => { const s = __t.s(); const e = await __t.einsatz();
            const ktw = __t.fz(['KTW'], [], e.wahr), rtw = __t.fz(['RTW'], [ktw.id], e.wahr);
            s.alarmiere(e.id, [ktw.id, rtw.id]); __t.amBO(ktw, e); __t.amBO(rtw, e); ktw.phase = 'warteKH';
            const rtwBleibt = !s.patientBeiAnderem(e, rtw); const ktwAn = (s.patientBeiAnderem(e, ktw) || {}).id === undefined;
            rtw.phase = 'warteKH'; const ktwJetzt = (s.patientBeiAnderem(e, ktw) || {}).id === rtw.id;
            e.wahr.lage.patienten.push(structuredClone(e.wahr.lage.patienten[0])); const zwei = !s.patientBeiAnderem(e, ktw);
            e.wahr.lage.patienten.pop();
            return { rtwBleibt, ktwAn, ktwJetzt, zwei }; }""")
        check(r["rtwBleibt"] and r["ktwAn"], "KTW abfahrbereit, RTW kommt dazu: der RTW übernimmt")
        check(r["ktwJetzt"], "beide abfahrbereit: der KTW gibt an den RTW ab")
        check(r["zwei"], "mehrere Patienten: jedes Fahrzeug behält seinen")

        # ---- Abbestellt vor Ort (Besatzung storniert den Notarzt), automatischer Endegrund im Protokoll
        r = A.evaluate("""async () => { const s = __t.s(); const e = await __t.einsatz();
            const rtw = __t.fz(['RTW'], [], e.wahr), nef = __t.fz('NEF', [], e.wahr); s.alarmiere(e.id, [rtw.id, nef.id]); nef.phase = 'anfahrt';
            s.funkAktion(e, nef, 'nefStorno');
            return { g: e.endegrund && e.endegrund[nef.id], prot: e.protokoll.map((p) => p.text).filter((x) => /Endgrund/.test(x)) }; }""")
        check(r["g"] == "abbestelltVorOrt", f"Notarzt von der Besatzung abbestellt: „Abbestellt durch Einsatzmittel vor Ort“ ({r['g']})")
        check(any("Abbestellt durch Einsatzmittel vor Ort" in x for x in r["prot"]), "automatischer Endegrund steht im Protokoll")

        # ---- Fehleinsatz: kein Patient angetroffen bzw. kein Einsatzgrund
        r = A.evaluate("""async () => { const s = __t.s(); const out = {};
            for (const [k, grund] of [['weg', 'kein Patient angetroffen, laut Nachbarn ist er schon selbst ins Krankenhaus gefahren'], ['versehen', 'Person wohlauf, Rufhilfe-Alarm aus Versehen ausgelöst – kein Einsatzgrund']]) {
              const e = await __t.einsatz(); const rtw = __t.fz(['RTW'], [], e.wahr); s.alarmiere(e.id, [rtw.id]);
              e.wahr.fehleinsatz = grund; rtw.phase = 'suche'; rtw.phaseEnde = s.state.zeit; s.setStatus(rtw, 'amBO'); s.updateVehicle(rtw, s.state.zeit);
              out[k] = e.endegrund && e.endegrund[rtw.id]; }
            return out; }""")
        check(r["weg"] == "nichtAngetroffen", f"kein Patient vor Ort: „Patient nicht angetroffen“ ({r['weg']})")
        check(r["versehen"] == "fehleinsatz", f"Alarm aus Versehen: „Fehleinsatz“ ({r['versehen']})")

        # ---- Ausgang des ganzen Einsatzes
        r = A.evaluate("""() => { const a = window.__lw.endegrund.einsatzAusgang; const E = (g, kh) => ({ endegrund: g, kh: kh ? { hospitalId: 'x' } : null, zustand: 'abgeschlossen' });
            return { t: a(E({ a: 'uebergabe' }, true)), s: a(E({ a: 'storno', b: 'abbestelltVorOrt' }, false)), v: a(E({ a: 'abbestelltVorOrt' }, false)),
                     u: a(E({ a: 'uebergabe', b: 'storno' }, false)), r: a(E({ a: 'uebergabe', b: 'revers' }, false)), n: a(E({ a: 'nichtAngetroffen' }, false)), l: a(E({}, false)) }; }""")
        check(r == {"t": "transport", "s": "storno", "v": "abbestelltVorOrt", "u": "uebergabe", "r": "revers", "n": "nichtAngetroffen", "l": None}, f"Ausgang je Einsatz richtig zusammengefasst {r}")

        # ---- Einsatzmaske: Auswahl schon im Einsatz, Ausgang-Zeile; Einsatzliste: Storno als Marke
        r = A.evaluate("""async () => { const s = __t.s(); const e = await __t.einsatz();
            const rtw = __t.fz(['RTW'], [], e.wahr), nef = __t.fz('NEF', [], e.wahr); s.alarmiere(e.id, [rtw.id, nef.id]); rtw.phase = 'anfahrt';
            window.__lw.sel.waehle('einsatz', e.id); window.__lw.panelZeigen('einsatzmaske'); await new Promise((r) => setTimeout(r, 1500));
            const sel = [...document.querySelectorAll('.ew-ende')];
            const imEinsatz = { n: sel.length, opts: sel[0] ? [...sel[0].options].map((o) => o.textContent) : [], titel: sel[0] ? sel[0].title : '' };
            s.storno(rtw.id); s.storno(nef.id); await new Promise((r) => setTimeout(r, 1200));
            const x1 = document.querySelector('.ew-ende'), danach = { opts: x1 ? [...x1.options].map((o) => o.textContent) : [], titel: x1 ? x1.title : '' };
            const band = [...document.querySelectorAll('.ew-ausgang')].map((x) => x.textContent.trim());
            window.__lw.panelZeigen('einsatzliste'); await new Promise((r) => setTimeout(r, 1200));
            const erl = [...document.querySelectorAll('.schalter button')].find((x) => /erledigte/.test(x.textContent));
            if (erl && erl.getAttribute('aria-pressed') !== 'true') erl.click(); await new Promise((r) => setTimeout(r, 1200));
            const zeile = document.querySelector(`[data-id="${e.id}"]`);
            return { imEinsatz, danach, band, zustand: e.zustand, zeile: zeile ? zeile.textContent : '' }; }""")
        A.screenshot(path=os.path.join(sys.argv[1], "beta87_liste.png"))
        print("    ", r)
        check(r["imEinsatz"]["n"] == 0, "Einsatzmaske: kein Endgrund, solange der Einsatz läuft (Ticket 36)")
        check("deine Wahl bleibt" in r["danach"]["titel"] and "Patient nicht angetroffen" in r["danach"]["opts"], "Einsatzmaske: danach Auswahl mit allen Gründen und Hinweis")
        check(any("Ausgang: Storno durch Leitstelle" in x for x in r["band"]), f"Einsatzmaske: Ausgang des Einsatzes ({r['band']})")
        check(r["zustand"] == "abgeschlossen" and "Storno durch Leitstelle" in r["zeile"], f"Einsatzliste: erledigter Einsatz zeigt „Storno durch Leitstelle“ ({r['zeile'][-80:]})")

        # ---- Meine Statistik: Ausgänge der selbst disponierten Notfälle (nur lokal, nicht in der Meldung)
        r = A.evaluate("""async () => { const s = __t.s(); const T = window.__lw.statistik.test; T.zuruecksetzen();
            const e = await __t.einsatz(); const rtw = __t.fz(['RTW'], [], e.wahr);
            await s.call('alarmiere', e.id, [rtw.id]); __t.amBO(rtw, e); e.wahr.transport = false; e.wahr.revers = true; e.wahr.reversGeprueft = true;
            s.entscheideTransport(rtw, e, s.state.zeit);
            T.endeZaehlen(s); T.endeZaehlen(s);
            const w = window.__lw.statistik.werte(); const m = window.__lw.statistik.vorschau('1.0.2-beta');
            return { zustand: e.zustand, ende: w.heute.ende, gesendet: 'ende' in m || JSON.stringify(m).includes('revers') }; }""")
        print("    ", r)
        check(r["zustand"] == "abgeschlossen" and r["ende"].get("revers") == 1, f"Statistik zählt den Ausgang einmal ({r['ende']})")
        check(not r["gesendet"], "Ausgänge werden nicht gesendet (nur auf dem Rechner)")
        # Werte sieht man nur mit verbundenem Discord-Konto
        r = A.evaluate("""async () => { localStorage.setItem('leitwerk.konto.v1', JSON.stringify({ konto: { schluessel: 'test', name: 'Test', nummer: null, geraet: 'test', tickets: [], tage: {} } })); window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' }); await new Promise((r) => setTimeout(r, 800));
            const tab = [...document.querySelectorAll('.l-tab')].find((x) => /Mein Platz/.test(x.textContent)); if (tab) tab.click(); await new Promise((r) => setTimeout(r, 500));
            const sp = [...document.querySelectorAll('.l-spage')].find((x) => /Meine Statistik/.test(x.textContent)); if (sp) sp.click(); await new Promise((r) => setTimeout(r, 800));
            return document.body.innerText.toLowerCase(); }""")
        check("wie deine notfälle ausgingen" in r and "patient verweigert mitfahrt" in r, "Meine Statistik: Tabelle „Wie deine Notfälle ausgingen“")

        check(not logs, f"keine Seitenfehler {logs[:3]}")
        b.close()
finally:
    srv.terminate()
print("FEHLER:", fails)
