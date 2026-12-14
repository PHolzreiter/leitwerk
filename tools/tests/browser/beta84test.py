# 1.0.1-beta (Paul 14.12.2026, Tickets 25–31): Funk versteht Rufnamen ungefähr und nicht mitten im Satz,
# Nachforderungsgrund, fremde Sprache verworfen, „Gföhl“ richtig gesprochen, KT-Nachforderung mit Übergabe,
# KTR: später im Dienst vormerkbar und Dienstzeiten sichtbar, Schiunfälle nur im Skigebiet, Hyperventilation als Atemnot,
# Statuston sofort, Hintergrundgeräusche fest je Fall (keine Wortsuche).
# Aufruf: python3 beta84test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8985", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
try:
    # 0) Quelltext: Statuston ohne Halten, keine Wortsuche mehr in den Geräuschen
    pv = open(os.path.join(REPO, "src", "ui", "pilot", "pilotView.ts"), encoding="utf-8").read()
    check("STATUS_HALTE_MS" not in pv, "Pilotenansicht: Status geht beim Drücken sofort durch (kein Halten)")
    lt = open(os.path.join(REPO, "src", "abfrage", "leitung.ts"), encoding="utf-8").read()
    kp = lt[lt.index("export function klangPlan"):]
    kp = kp[:kp.index("\n}\n")]
    check("hergang" not in kp and "geschehen" not in kp and ".test(text" not in kp, "klangPlan sucht keine Wörter im Fall-Text")
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true}))")
        A.goto("http://localhost:8985/?debug&seed=8985"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)

        # 1) Funk-Absichten (Tickets 27, 29)
        FAELLE = [
            ("Was ist der Nachforderungsgrund?", "frage", "grund"),
            ("Warum braucht ihr den Notarzt?", "frage", "grund"),
            ("Notarztmittel ist der C9", "info", "naKommt"),
            ("Ihr seid im UK Krems angemeldet", "info", "ziel"),
        ]
        for (t, art, thema) in FAELLE:
            r = A.evaluate("(t) => window.__lw.funkAbsicht.absichtErkennen(t, { sicherheit: 0.9, angesprochen: ['56/006', '56 6', 'RTW Tulln'] })", t)
            check(r["art"] == art and r.get("thema") == thema, f"„{t}“ → {json.dumps(r, ensure_ascii=False)}")

        # 2) Rufnamen: ungefähr („Neptun“ = NEF Tulln), aber nicht mitten im Satz
        r = A.evaluate("""() => { const L = window.__lw, F = L.funkName, alle = Object.values(L.sim.state.fahrzeuge);
            const nef = alle.find(f => /tulln/i.test(f.stationName ?? '') && f.rmTyp === 'NEF');
            const u = F.fahrzeugUngefaehr('Neptun', alle); const u2 = F.fahrzeugUngefaehr('Hallo', alle);
            const c9 = alle.find(f => /^(C|Christophorus) ?9$/i.test(f.funkrufname) || f.kurzname === 'C9');
            const mitte = F.fahrzeugAmAnfang('Notarztmittel ist der C9', alle); const vorne = c9 ? F.fahrzeugAmAnfang('C9 kommen', alle) : null;
            return { nef: nef && nef.funkrufname, u: u && u.funkrufname, u2: u2 && u2.funkrufname, c9: c9 && c9.funkrufname, mitte: mitte && mitte.funkrufname, vorne: vorne && vorne.funkrufname }; }""")
        print("   ", r)
        check(r["nef"] is not None and r["u"] == r["nef"], f"„Neptun“ → {r['u']} (NEF Tulln: {r['nef']})")
        check(r["u2"] is None, f"„Hallo“ ist kein Rufname ({r['u2']})")
        check(r["mitte"] is None and (r["c9"] is None or r["vorne"] == r["c9"]), f"Rufname nur am Anfang ({r['mitte']} / {r['vorne']})")

        # 3) fremde Sprache verworfen (Ticket 25), Aussprache Gföhl
        r = A.evaluate("() => { const L = window.__lw; return [['¿Qué?', '¡Hola!', 'Gracias', 'Okay', 'Ja passt, danke', 'Okay, verstanden'].map(L.fremdeSprache), L.ausspracheOrte('RTW Gföhl, Gföhler Straße')]; }")
        check(r[0] == [True, True, True, False, False, False], f"fremde Sprache erkannt ({r[0]})")
        check(r[1] == "RTW Kföhl, Kföhler Straße", f"Gföhl gesprochen als „{r[1]}“")

        # 4) Fälle: Schiunfälle im Skigebiet, Hyperventilation meist Atemnot, jeder Fall mit Hintergrund-Liste
        r = A.evaluate("""() => { const F = window.__lw.faelle.alleFaelle(); const piste = F.filter(f => /^piste_/.test(f.id));
            const hv = F.find(f => f.id === 'hyperventilation'); const sym = {}; for (const v of hv.varianten) sym[v.symptom ?? '-'] = (sym[v.symptom ?? '-'] || 0) + v.p;
            return { piste: piste.map(f => [f.id, f.orte, f.kategorien]), sym, ohne: F.filter(f => !Array.isArray(f.hintergrund)).map(f => f.id), n: F.length,
              tags: [...new Set(F.flatMap(f => f.hintergrund ?? []).map(t => t.replace(/^\\[[^\\]]*\\]\\s*/, '').replace(/\\?$/, '').replace(/^p:/, '')))] }; }""")
        check(len(r["piste"]) >= 3 and all(o == ["sport"] and k == ["skigebiet"] for _, o, k in r["piste"]), f"Schiunfälle nur im Skigebiet ({r['piste']})")
        check(r["sym"].get("atemnot", 0) > 0.6 and r["sym"].get("angstsymptomatik", 0) > 0, f"Hyperventilation meist Atemnot ({r['sym']})")
        check(not r["ohne"], f"jeder Fall legt den Hintergrund fest ({len(r['ohne'])} von {r['n']} ohne: {r['ohne'][:6]})")
        erlaubt = {"stoehnen", "husten", "erbrechen", "schreien", "weinen", "baby", "kind_weint", "stimmen", "hund", "tuerklingel", "tuer", "rauchmelder", "hupe", "sirene_fern", "feuer", "warnblinker", "wasser", "fernseher", "radio", "roecheln"}
        fremd = [t for t in r["tags"] if t not in erlaubt]
        check(not fremd, f"nur bekannte Geräusch-Kennungen ({fremd})")

        # 5) Geräusche je Fall: nichts, was der Fall nicht nennt; ruft der Patient selbst an, keine Laute „vom Patienten“
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim, T = L.telefonKlang; const tags = new Set(T.dateien.map(d => d.tag)); const out = { n: 0, fremd: [], selbstLaut: [], fehlt: [], feuerOhneBrand: [] };
            const faelle = L.faelle.alleFaelle().filter(f => f.gruppe !== 'rufhilfe');
            for (const f of faelle) { let e; try { e = await s.generiereFall(f.id); } catch (x) { continue; } const ab = e && e.wahr.abfrage; if (!ab) continue; out.n++;
              const liste = (ab.szenario?.hintergrund ?? []).map(t => t.replace(/\\?$/, '').replace(/^p:/, ''));
              for (const sel of [false, true]) { ab.anrufer.selbst = sel; ab.antworten.bw = 'ja'; ab.antworten.at = 'normal';
                const pl = T.plan(e, { lage: 'klar', wind: 5 });
                for (const [k] of pl.ereignisse) { if (!liste.includes(k)) out.fremd.push(f.id + ':' + k); if (!tags.has(k) && !tags.has(k + '_w')) out.fehlt.push(k); }
                if (sel && pl.vomPatienten.length) out.selbstLaut.push(f.id + ':' + pl.vomPatienten);
                for (const k of pl.umgebung) { if (!tags.has(k)) out.fehlt.push(k); if ((k === 'feuer') && !liste.includes('feuer')) out.feuerOhneBrand.push(f.id); }
                if (pl.ereignisse.some(([k]) => k === 'rauchmelder') && !liste.includes('rauchmelder')) out.feuerOhneBrand.push(f.id); }
              e.anruf.status = 'verpasst'; e.zustand = 'abgeschlossen'; }
            s.state.einsaetze = []; out.fehlt = [...new Set(out.fehlt)]; return out; }""")
        print("    Fälle:", r["n"])
        check(r["n"] > 100, f"{r['n']} Fälle geplant")
        check(not r["fremd"], f"nur Geräusche aus der Liste des Falls ({r['fremd'][:6]})")
        check(not r["feuerOhneBrand"], f"Feuer/Rauchmelder nur, wenn der Fall sie nennt ({r['feuerOhneBrand'][:6]})")
        check(not r["selbstLaut"], f"Patient ruft selbst an: keine zweite Stimme mit Patientenlauten ({r['selbstLaut'][:6]})")
        check(not r["fehlt"], f"alle Geräusche als Aufnahme vorhanden ({r['fehlt']})")

        # 6) Zustand: bewusstlos = keine Patientenlaute; Schnappatmung = Röcheln (nicht beim Selbst-Anruf)
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim, T = L.telefonKlang;
            const F = L.faelle.alleFaelle().filter(f => (f.hintergrund ?? []).includes('p:stoehnen') && f.gruppe !== 'rufhilfe');
            let e = null; for (const f of F) { try { e = await s.generiereFall(f.id); } catch (x) { e = null; } if (e && (e.wahr.abfrage?.szenario?.hintergrund ?? []).includes('p:stoehnen')) break; e = null; }
            if (!e) return null; const ab = e.wahr.abfrage; ab.anrufer.selbst = false; const k = () => T.plan(e).ereignisse.map(([x]) => x);
            ab.antworten.bw = 'ja'; ab.antworten.at = 'normal'; const wach = k();
            ab.antworten.bw = 'nein'; ab.antworten.at = 'agonal'; const agonal = k();
            ab.antworten.at = 'keine'; const still = k();
            e.anruf.status = 'verpasst'; e.zustand = 'abgeschlossen'; s.state.einsaetze = []; return { fall: ab.szenario.vorlage, wach, agonal, still }; }""")
        print("   ", r)
        check(r and "stoehnen" in r["wach"] and "roecheln" not in r["wach"], f"wach: Stöhnen ({r})")
        check(r and "roecheln" in r["agonal"] and "stoehnen" not in r["agonal"] and "stoehnen" not in r["still"] and "roecheln" not in r["still"], "bewusstlos: Röcheln bzw. nichts vom Patienten")

        # 7) KTR: Fahrzeug, das erst später Dienst hat, kann vorgemerkt werden; Dienstzeit sichtbar (Ticket 28)
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim; const k = await s.generiereKt('online');
            s.ktSetze(k.id, { lage: 'sitzend', abholung: s.state.zeit + 3 * 3600e3, termin: null, sofort: false, infektion: false, begleitung: false });
            if (s.ktAuftrag(k.id).status === 'aufnahme') s.ktAnlegen(k.id);
            const f = Object.values(s.state.fahrzeuge).find(f => f.rmTyp === 'KTW' && s.verfuegbar(f) && !f.kt && !s.dienstplanVon(f.id).length);
            f.ausserDienst = true; f.status = 'abgemeldet'; f.dienstBeginn = s.state.zeit + 3600e3;
            const v = (await s.ktVorschlaege(k.id)).find(x => x.fz.id === f.id); const marke = L.dienstSchicht(f);
            let fehler = null; try { await s.ktVormerken(k.id, f.id, 'neu', null); } catch (x) { fehler = String(x); }
            const vorgemerkt = !!f.kt; f.dienstBeginn = null;
            const v2 = (await s.ktVorschlaege(k.id)).some(x => x.fz.id === f.id && !x.fz.kt);
            return { drin: !!v, hinweis: v && v.hinweis, marke, fehler, vorgemerkt, ohneBeginn: v2 }; }""")
        print("   ", r)
        check(r["drin"] and "Dienstbeginn" in (r["hinweis"] or ""), f"später im Dienst: vorgeschlagen mit Hinweis ({r['hinweis']})")
        check(r["vorgemerkt"] and not r["fehler"], f"und vormerkbar ({r['fehler']})")
        check(r["marke"] and r["marke"]["t"].startswith("◷ ab"), f"Fahrzeugliste zeigt Dienstbeginn ({r['marke']})")

        for l in logs[:8]: print("    ", l[:300])
        check(not [l for l in logs if l.startswith("PAGEERROR")], "keine Seitenfehler")
        b.close()
finally:
    srv.terminate()
print("FEHLER:", fails); print("\n".join(logs[:20])); sys.exit(1 if fails else 0)
