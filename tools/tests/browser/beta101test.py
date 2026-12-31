# 1.0.5-beta (Spielertest 30.12.2026), Telefon, neue Simulation, KTW-Fahrten:
# 1) Im Gespräch die Übersicht wählen: die Abfrage ist weg, an der Stelle von „Auflegen“ liegt kein sichtbarer Knopf der Abfrage.
# 2) Einsatz im Gespräch schließen: das Gespräch endet, der Funk geht weiter. Nur storniert: Einsatz bleibt offen, neu alarmieren geht.
# 3) Neue Simulation: nichts vom alten Spiel bleibt (auch im Nebenfenster, das wie ein Mitspieler nur Änderungen bekommt).
# 4) KTW mit zwei und drei Fahrten: fällt die laufende weg (Storno, „frei melden“), fährt er die nächste.
# Aufruf: python3 beta101test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9022", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

HILFE = r"""() => {
  const L = window.__lw, s = L.sim; const schlaf = (ms) => new Promise((r) => setTimeout(r, ms));
  const T = window.T = { s, schlaf,
    async warte(f, ms = 8000) { const bis = Date.now() + ms; while (Date.now() < bis) { const x = f(); if (x) return x; await schlaf(50); } return null; },
    frei: (typ) => Object.values(s.state.fahrzeuge).filter((f) => f.rmTyp === typ && !/Flughafen/.test(f.stationName) && !f.ausserDienst && !f.einsatzId && !f.kt && f.status === 'freiWache'),
    // Notruf annehmen, Ort und Code stehen schon da
    async notruf() { const e = await s.generiereFall('kind_platzwunde'); await s.call('anrufAnnehmen', e.id);
      await s.call('aktualisiere', e.id, { adresse: { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse }, code: e.wahr.code });
      L.sel.waehle('einsatz', e.id, { maske: false }); L.panelZeigen('abfrage'); window.E = e; return e.id; },
    // Ein freier RTW will funken: ruft er?
    async funkt() { const f = T.frei('RTW').pop(); s.fzRuft(f, null, 'info', 'Testspruch'); const g = s.state.funkGespraeche[0]; g.echtNaechster = 0;
      await T.warte(() => g.status !== 'wartet', 4000); const r = [g.status, !!g.wegenTelefon]; s.state.funkGespraeche = []; return r; },
    sicht: () => { const a = document.querySelector('.k-Abfrage .abfr'); return a ? getComputedStyle(a).visibility : 'fehlt'; } };
}"""
KT = r"""async ([n, wie]) => { const T = window.T, s = T.s, fz = T.frei('KTW').find((f) => s.imDienstUm(f, s.state.zeit + 6 * 3600000)) || T.frei('KTW')[0];
  const ks = []; for (let i = 0; i < n; i++) { const k = await s.generiereKt('online'); k.d.abholung = s.state.zeit + (3 + i) * 3600000; k.d.termin = k.d.abholung + 3600000; k.d.sofort = false; k.status = 'offen'; ks.push(k); }
  for (const k of ks) await s.call('ktVormerken', k.id, fz.id, 'neu');
  s.ktSchicken(fz.id);
  if (wie === 'frei') { fz.kt.fruehFrage = ks[0].id; fz.phase = 'ktHalt'; s.ktFrueh(fz.id, 'frei'); } else await s.call('ktStorno', ks[0].id);
  const r = { stand: ks.map((k) => k.status), plan: (fz.kt ? fz.kt.fahrten : []).map((f) => f.map((x) => ks.findIndex((k) => k.id === x))), aktiv: !!(fz.kt && fz.kt.aktiv) };
  // Rest auch weg: das Fahrzeug wird ganz frei
  for (const k of ks.slice(1)) await s.call('ktStorno', k.id); r.ende = !fz.kt; return r; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950})
        ctx.route("https://tickets.leitwerk.workers.dev/**", lambda r: r.abort())
        A = ctx.new_page(); A.on("pageerror", lambda e: logs.append(str(e)))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:9022/?debug&seed=9022"); A.wait_for_timeout(2500)
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())")
        A.evaluate("() => { const st = structuredClone(window.__lw.store.settings); Object.assign(st, { generatorAktiv: false, ktAktiv: false }); window.__lw.store.setSettings(st); window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate(HILFE)
        A.evaluate("() => { const s = T.s, L = window.__lw; if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); const d = new Date(s.state.zeit); d.setHours(20, 0, 0, 0); s.neuesSpiel(d.getTime()); s.setWetter('klar'); }")

        # ---- 1) Abfrage und Übersicht
        A.evaluate("async () => T.notruf()"); A.wait_for_timeout(1500)
        check(A.evaluate("() => T.sicht()") == "visible", "im Gespräch: die Abfrage ist zu sehen")
        auf = A.locator(".k-Abfrage button:has-text('Auflegen')").first; box = auf.bounding_box()
        A.locator(".dv-tab:has-text('RD-Übersicht')").first.click(); A.wait_for_timeout(1200)
        check(A.evaluate("() => T.sicht()") == "hidden" and not auf.is_visible(), f"Reiter RD-Übersicht: die Abfrage ist weg ({A.evaluate('() => T.sicht()')})")
        A.screenshot(path=f"{S}/b101_uebersicht.png")
        oben = A.evaluate("([x, y]) => { const e = document.elementFromPoint(x, y); return e ? [!!e.closest('.k-Abfrage'), e.innerText.slice(0, 60)] : null; }", [box["x"] + box["width"] / 2, box["y"] + box["height"] / 2])
        print("     an der Stelle von „Auflegen“:", oben)
        A.locator(".dv-tab:has-text('Abfrage')").first.click(); A.wait_for_timeout(800)
        check(A.evaluate("() => T.sicht()") == "visible" and auf.is_visible(), "zurück zur Abfrage: das Gespräch ist wieder da")

        # ---- 2) Einsatz schließen im Gespräch (Knopf in der Maske)
        A.locator(".dv-tab:has-text('RD-Übersicht')").first.click(); A.wait_for_timeout(800)
        A.evaluate("() => { [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Einsatz schließen' && x.offsetParent).click(); }"); A.click(".dlg .btn:has-text('Ja, schließen')"); A.wait_for_timeout(600)
        r = A.evaluate("() => ({ z: E.zustand, a: E.anruf.status, t: T.s.telefoniert(), letzt: E.anruf.gespraech.at(-1).text })")
        check(r["z"] == "abgeschlossen" and r["a"] == "beendet" and not r["t"], f"Einsatz geschlossen: das Gespräch ist zu Ende ({r})")
        r = A.evaluate("async () => T.funkt()"); check(r[0] != "wartet" and not r[1], f"danach funkt ein Fahrzeug wieder ({r})")
        # hängender Anruf an einem geschlossenen Einsatz sperrt nichts
        r = A.evaluate("() => { const v = E.anruf.status; E.anruf.status = 'aktiv'; const t = T.s.telefoniert(); E.anruf.status = 'klingelt'; const w = T.s.notrufeWartend(); E.anruf.status = v; return [t, w]; }")
        check(r == [False, 0], f"abgeschlossene Einsätze zählen nicht als Telefonat ({r})")
        # Storno des einzigen Fahrzeugs im Gespräch
        A.evaluate("async () => T.notruf()")
        r = A.evaluate("""async () => { const s = T.s, f = T.frei('RTW')[0]; window.F = f; await s.call('alarmiere', E.id, [f.id]); await s.call('storno', f.id);
            const r = { z: E.zustand, a: E.anruf.status }; await s.call('anrufBeenden', E.id); r.nach = E.zustand; r.t = s.telefoniert();
            r.hin = await s.call('alarmiere', E.id, [f.id]); r.neu = E.zustand; r.da = f.einsatzId === E.id; r.grund = (E.endegrund || {})[f.id] || null;
            await s.call('storno', f.id); r.ende = E.zustand; return r; }""")
        check(r["z"] == "offen" and r["a"] == "aktiv", f"nur storniert: Einsatz offen, Gespräch läuft ({r})")
        check(r["nach"] == "offen" and not r["t"] and r["neu"] == "laufend" and r["da"] and not r["grund"], "nach dem Auflegen: weiter offen, dasselbe Fahrzeug fährt wieder")
        check(r["ende"] == "abgeschlossen", "Storno ohne Gespräch: Einsatz abgeschlossen wie bisher")
        # Ein anderes Fahrzeug war schon fertig, das letzte wird im Gespräch storniert: offen, nach dem Auflegen abgeschlossen
        r = A.evaluate("""async () => { await T.notruf(); const s = T.s, [f, g] = T.frei('RTW'); await s.call('alarmiere', E.id, [f.id, g.id]); s.endegrund(E, f, 'belassung'); s.freigeben(f); await s.call('storno', g.id);
            const r = [E.zustand, E.anruf.status]; await s.call('anrufBeenden', E.id); return [...r, E.zustand]; }""")
        check(r == ["offen", "aktiv", "abgeschlossen"], f"eines fertig, das letzte storniert: offen bis zum Auflegen ({r})")
        # Fahrzeug wird im Gespräch normal fertig: Einsatz und Gespräch enden zusammen
        r = A.evaluate("""async () => { await T.notruf(); const s = T.s, f = T.frei('RTW')[0]; await s.call('alarmiere', E.id, [f.id]); s.endegrund(E, f, 'belassung'); s.freigeben(f); return [E.zustand, E.anruf.status]; }""")
        check(r == ["abgeschlossen", "beendet"], f"Fahrzeug fertig im Gespräch: beides zu Ende ({r})")

        # ---- 4) KTW-Fahrten
        for n in (2, 3):
            for wie in ("storno", "frei"):
                r = A.evaluate(KT, [n, wie])
                check(r["stand"][0] == ("storniert" if wie == "storno" else "offen") and r["stand"][1] == "unterwegs" and all(x == "vorgemerkt" for x in r["stand"][2:]) and r["plan"] == [[i] for i in range(1, n)] and r["aktiv"] and r["ende"], f"KTW, {n} Fahrten, erste weg ({wie}): fährt die nächste ({r})")
        r = A.evaluate("async () => { const s = T.s, k = await s.generiereKt('online'); k.status = 'vorgemerkt'; k.fz = T.frei('KTW')[0].id; s.ktTick(s.state.zeit, 0); return [k.status, k.fz]; }")
        check(r == ["offen", None], f"älterer Spielstand: vorgemerkt ohne Fahrt wird wieder offen ({r})")

        # ---- 3) Neue Simulation über das Hauptmenü, mit Nebenfenster
        N = ctx.new_page(); N.on("pageerror", lambda e: logs.append("Nebenfenster " + str(e)))
        N.goto("http://localhost:9022/?debug&fenster=fenster-2"); N.wait_for_timeout(2500)
        A.evaluate("""async () => { const s = T.s; await T.notruf(); const f = T.frei('RTW')[0], f2 = T.frei('NEF')[0]; window.F = f; await s.call('alarmiere', E.id, [f.id]);
            for (let i = 0; i < 4; i++) s.khTick(s.state.zeit += 120000);
            s.fzRuft(f, E, 'info', 'alter Spruch'); s.chat('alter Chat'); s.funk('X', null, 'alte Meldung', 'info');
            if (f2) f2.naAnBord = true; s.state.hilfe = { letzterNotruf: s.state.zeit, letzterFordernd: s.state.zeit }; s.setTempo(5);
            const h = Object.keys(s.state.khBelegung)[0]; s.state.khBelegung[h].notaufnahme = [{ bis: s.state.zeit + 9e7, einsatz: E.id }]; window.F2 = f2;
            // Routenberechnung vom alten Spiel ist noch unterwegs
            const alt = s.strassenRoute; s.strassenRoute = (a, z) => new Promise((ok) => setTimeout(() => ok(alt.call(s, a, z)), 2500)); s.fahre(f, E.adresse, 'anfahrt', true); s.strassenRoute = alt; }""")
        N.wait_for_timeout(1200)
        LISTEN = "() => { const st = window.__lw.sim.state; return { ein: st.einsaetze.length, gespr: st.funkGespraeche.length, funk: st.funk.filter((x) => x.text === 'alte Meldung').length, log: st.statusLog.filter((x) => new Date(x.zeit).getHours() >= 19).length, alt: Object.values(st.khBelegung || {}).flatMap((x) => Object.values(x)).flat().filter((x) => x.einsatz).length }; }"
        v = N.evaluate(LISTEN); check(v["ein"] > 0 and v["gespr"] > 0 and v["funk"] == 1 and v["log"] > 0 and v["alt"] > 0, f"vorher im Nebenfenster: altes Spiel zu sehen ({v})")
        A.evaluate("async () => { const s = T.s, d = new Date(s.state.zeit); d.setHours(8, 0, 0, 0); window.G0 = s.state.funkGZaehler; await s.call('neuesSpiel', d.getTime()); }")
        A.wait_for_timeout(3500)
        r = A.evaluate(LISTEN); check(not any(r.values()), f"neues Spiel: Einsätze, Funk, Statusliste und Betten sind leer ({r})")
        r = N.evaluate(LISTEN); check(not any(r.values()), f"Nebenfenster/Mitspieler: ebenso ({r})")
        r = A.evaluate("() => { const st = T.s.state; return { chat: st.chat.length, tempo: st.tempo, hilfe: !!st.hilfe && st.hilfe.letzterNotruf > st.zeit, kh: st.khGrundZeit <= st.zeit, na: !!(window.F2 && F2.naAnBord), fz: [F.phase, F.status, !!F.fahrt], gz: st.funkGZaehler >= G0 }; }")
        check(r["chat"] == 0 and r["tempo"] == 1 and not r["hilfe"] and r["kh"] and not r["na"] and r["gz"], f"Chat (allein), Zeitraffer, Spielhilfe, Notarzt zurückgesetzt, Funknummern laufen weiter ({r})")
        check(r["fz"] == ["frei", "freiWache", False] or r["fz"][1] == "abgemeldet" and not r["fz"][2], f"keine Fahrt aus dem alten Spiel ({r['fz']})")
        r = A.evaluate("async () => { const s = T.s; const e = await s.generiere('stabil'); const k = await s.generiereKt('online'); return [e.nummer.slice(-4), k.nummer.slice(-3)]; }")
        check(r == ["0001", "001"], f"Nummern beginnen neu ({r})")
        r = A.evaluate("() => { const s = T.s; s.mode = 'host'; s.chat('bleibt'); s.reset(); const n = s.state.chat.length; s.mode = 'solo'; return n; }")
        check(r == 1, "Mehrspieler: der Chat bleibt")
        # älterer Spielstand: Krankenhaus-Uhr in der Zukunft
        r = A.evaluate("() => { const s = T.s, st = s.state, h = Object.keys(st.khBelegung)[0] || 'x'; st.khGrundZeit = st.zeit + 9e6; st.khBelegung[h] = { notaufnahme: [{ bis: st.zeit + 9e7, einsatz: 'weg' }] }; s.khTick(st.zeit); return [st.khGrundZeit <= st.zeit, (st.khBelegung[h].notaufnahme || []).filter((x) => x.einsatz).length]; }")
        check(r == [True, 0], f"Krankenhaus-Uhr aus der Zukunft wird neu gesetzt ({r})")
        check(not logs, f"keine Programmfehler {logs[:3]}"); b.close()
finally:
    srv.terminate()
print("FEHLER:", fails); sys.exit(1 if fails else 0)
