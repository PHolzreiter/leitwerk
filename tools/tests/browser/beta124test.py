# 1.0.9-beta „Ton und Tasten“ (Ticket 38, 37): gleich laute Stimmen, leiser Hintergrund ohne menschliche Laute, Klingeln und Anklopfen,
# mehrere Sprechtasten (je Gerät eine), Telefontaste nie in den Funk, TETRA-Alarm weg.
# Aufruf: python3 beta124test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; PORT = 9124
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
PEGEL = r"""() => { const { PegelRegler, stimmeAngleichen, begrenzen } = window.__lw.tonTasten.pegel, rate = 8000;
  const sprache = (a, s, seed) => { const d = new Float32Array(rate * s); let z = seed; for (let i = 0; i < d.length; i++) { const t = i / rate; z = (z * 16807) % 2147483647;
      const silbe = Math.max(0, Math.sin(2 * Math.PI * 3.5 * t)), da = (t % 2.5) < 1.9 ? 1 : 0; d[i] = a * silbe * da * (0.6 * Math.sin(2 * Math.PI * 160 * t) + 0.3 * Math.sin(2 * Math.PI * 700 * t) + 0.1 * (z / 1073741823 - 1)); } return d; };
  const lauf = (wer, d) => { const aus = new Float32Array(d.length); for (let i = 0; i < d.length; i += 800) aus.set(stimmeAngleichen(wer, d.slice(i, i + 800), rate), i); return aus; };
  const mittel = (ein, aus, ab) => { let q = 0, n = 0; for (let i = rate * ab; i < aus.length; i += 160) { let e = 0, f = 0; for (let k = i; k < i + 160; k++) { e += ein[k] ** 2; f += aus[k] ** 2; } if (e > 0) { const m = Math.max(...ein.slice(i, i + 160)); if (m > 0.2 * Math.max(...ein.slice(0, 4000))) { q += f; n += 160; } } } return 10 * Math.log10(q / n); };
  const max = (d) => d.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
  const l = sprache(0.05, 10, 7), g = sprache(0.8, 10, 11), L = lauf('leise', l), G = lauf('laut', g);
  const r = new PegelRegler(rate); let z = 5; for (let i = 0; i < 50; i++) { const d = new Float32Array(800); for (let k = 0; k < 800; k++) { z = (z * 16807) % 2147483647; d[k] = 0.01 * (z / 1073741823 - 1); } r.verarbeiten(d); }
  return { leise: mittel(l, L, 6), laut: mittel(g, G, 6), spitze: Math.max(max(L), max(G)), rauschen: r.verstaerkungDb, b: [begrenzen(5, 0.9), begrenzen(0.3, 0.9)] }; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream", "--autoplay-policy=no-user-gesture-required"])
        A = b.new_context(viewport={"width": 1500, "height": 950}).new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto(f"http://localhost:{PORT}/?debug&seed=9124"); A.wait_for_function("() => window.__lw?.tonTasten", timeout=15000); A.wait_for_timeout(2000)
        ew = A.evaluate
        # 1) Stimmen gleich laut
        r = ew(PEGEL); print("    ", r)
        check(abs(r["leise"] - r["laut"]) < 3 and -24 < r["leise"] < -16, f"leiser und lauter Mitspieler klingen gleich laut ({r['leise']:.1f} / {r['laut']:.1f} dB)")
        check(r["spitze"] <= 0.9001 and r["b"][0] <= 0.9 and abs(r["b"][1] - 0.3) < 1e-6, "nichts übersteuert"); check(r["rauschen"] < 1, f"reines Rauschen wird nicht hochgezogen ({r['rauschen']})")
        r = ew("() => { const h = window.__lw.tonTasten.sprache.mikrofonZuLautHinweis, n = () => [...document.querySelectorAll('.toast')].filter((x) => x.textContent.includes('Mikrofon ist zu laut')).length; h(null); h({ uebersteuert: false }); const a = n(); h({ uebersteuert: true }); h({ uebersteuert: true }); return [a, n()]; }")
        check(r == [0, 1], f"Hinweis „Mikrofon zu laut“ genau einmal {r}")
        # 2) Hintergrund
        r = ew("""() => { const lauf = (h) => window.__lw.telefonKlang.plan({ id: 't1', wahr: { abfrage: { antworten: { bw: 'nein', at: 'agonal' }, anrufer: {}, szenario: { hintergrund: h } } } });
          const p = lauf(['hund', 'p:roecheln', 'schreien', 'husten_w', 'weinen', 'baby']); return [p.ereignisse.map((x) => x.tag ?? x), p.vomPatienten]; }""")
        check(len(r[0]) == 1 and "hund" in str(r[0]) and r[1] == [], f"Hund bleibt, menschliche Laute sind weg {r}")
        # 3) Klingeln und Anklopfen
        r = ew("async () => { const t = window.__lw.toene, sp = async (v, l) => { const d = await t.rendern(t.vorlagen[v], l); return (d.getChannelData ? d.getChannelData(0) : d).reduce((m, x) => Math.max(m, Math.abs(x)), 0); }; return [await sp('buero', 1), await sp('buero', 2.04), await sp('anklopfen', 1)]; }")
        check(0.5 < r[0] < 0.75 and r[1] <= 0.96 and r[2] < r[0] * 0.6, f"Klingeln deutlich lauter, nie übersteuert, Anklopfen leiser {[round(x, 2) for x in r]}")
        ew("""() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; s.state.naechster = { stabil: 1e15, dringend: 1e15, kritisch: 1e15 }; s.state.einsaetze = []; s.state.laeuft = true; s.state.faktor = 1;
          window.__notruf = async () => { for (;;) { const e = await s.generiere('dringend'); if (e?.anruf?.status === 'klingelt') return e; s.state.einsaetze = s.state.einsaetze.filter((x) => x !== e); } }; }""")
        N = "() => window.__lw.toene.log.filter((x) => ['notruf', 'anklopfen'].includes(x.e)).map((x) => [x.e, x.laut])"
        ew("() => { window.__lw.toene.log.length = 0; }"); ew("async () => { const e = await window.__notruf(); window.__a = e.id; }"); A.wait_for_timeout(2500); r = ew(N)
        check(any(x[0] == "notruf" for x in r) and not any(x[0] == "anklopfen" for x in r), f"Notruf klingelt {r}")
        ew("async () => { const L = window.__lw; await L.sim.call('anrufAnnehmen', window.__a); L.sel.waehle('einsatz', window.__a, { maske: false }); L.panelZeigen('abfrage'); }"); A.wait_for_timeout(1500); ew("() => { window.__lw.toene.log.length = 0; }")
        ew("async () => { const e = await window.__notruf(); window.__b = e.id; }"); A.wait_for_timeout(16000); r = ew(N)
        check(len(r) >= 2 and all(x[0] == "anklopfen" for x in r) and r[1][1] < r[0][1], f"zweiter Anruf klopft wiederholt an, danach leiser {r}")
        # 4) Telefontaste im eigenen Gespräch nie in den Funk – mit jeder gewählten Taste
        ew("() => { const t = window.__lw.tonTasten.sprache; window.__funk = 0; t.sprechTasteAnFunk.start = () => { window.__funk++; }; t.sprechTasteAnFunk.stopp = () => {}; }")
        SPERR = "() => { for (const i of document.querySelectorAll('input, textarea')) if (i.offsetParent) i.disabled = true; document.activeElement?.blur?.(); }"
        for taste in ["F2", "KeyK", "Joy:Stick A#3"]:
            ew("(t) => window.__lw.tonTasten.sprache.setzeSprache({ taste: t })", taste); ew(SPERR)
            ew("(t) => { for (const a of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(a, { code: t, key: t, bubbles: true })); }", taste); A.wait_for_timeout(300)
            check(ew("() => window.__funk") == 0, f"Telefontaste {taste} funkt nicht, solange der Anrufer spricht")
        check(ew("() => [...document.querySelectorAll('.toast')].filter((x) => x.textContent.includes('Der Anrufer spricht noch')).length") == 1, "Hinweis „Der Anrufer spricht noch“ einmal, nicht dreimal")
        A.wait_for_timeout(4200); ew("() => { for (const i of document.querySelectorAll('input, textarea')) { i.disabled = false; i.style.display = 'none'; } document.activeElement?.blur?.(); }")
        ew("() => { for (const a of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(a, { code: 'Joy:Stick A#3', key: 'x', bubbles: true })); }"); A.wait_for_timeout(300)
        check(ew("() => [...document.querySelectorAll('.toast')].some((x) => x.textContent.includes('Hol das Gespräch nach vorne'))") and ew("() => window.__funk") == 0, "Gespräch nicht zu sehen: Hinweis statt Stille, und nichts geht in den Funk")
        ew("() => { for (const i of document.querySelectorAll('input, textarea')) i.style.display = ''; }")
        ew("async () => { const s = window.__lw.sim; for (const i of [window.__a, window.__b]) await s.call('anrufAnnehmen', i).catch(() => 0); for (const i of [window.__a, window.__b]) await s.call('anrufBeenden', i).catch(() => 0); s.state.einsaetze = []; }"); A.wait_for_timeout(800); ew("() => document.activeElement?.blur?.()")
        ew("(t) => { for (const a of ['keydown', 'keyup']) document.body.dispatchEvent(new KeyboardEvent(a, { code: t, key: t, bubbles: true })); }", "Joy:Stick A#3"); A.wait_for_timeout(300)
        check(ew("() => window.__funk") == 1, "ohne Telefonat spricht sie wie bisher in den Funk")
        # 5) mehrere Sprechtasten
        r = ew("""() => { const t = window.__lw.tonTasten.tasten; let w = 'F4'; const a = []; for (const c of ['Joy:A#3', 'F8', 'Joy:A#5', 'Joy:B#1']) { w = t.tasteBelegen(w, c); a.push(t.tastenListe(w).join(' ')); } return [a, t.tastenListe(t.tasteWeg(w, 'F8')), t.hatTaste('F4', 'F4'), t.tastenListe('')]; }""")
        check(r == [["F4 Joy:A#3", "F8 Joy:A#3", "F8 Joy:A#5", "F8 Joy:A#5 Joy:B#1"], ["Joy:A#5", "Joy:B#1"], True, []], f"je Gerät eine Taste {r}")
        r = ew("""() => { localStorage.setItem('leitwerk.pilot.tasten', JSON.stringify({ joy: { funk: { geraet: 'Stick', taste: 2 }, s5: { geraet: 'Stick', taste: 4 } } })); const b = window.__lw.tonTasten.pilot.belegung(), l = window.__lw.tonTasten.tasten.tastenListe(b.taste.funk); localStorage.removeItem('leitwerk.pilot.tasten'); return [l, !!b.joy.funk, !!b.joy.s5]; }""")
        check(r == [["Space", "Joy:Stick#2"], False, True], f"alte Joystick-Taste des Piloten bleibt erhalten {r}")
        r = ew("""() => { const T = window.__lw.tonTasten, b = T.bindung.einstellungsBindung(), t = (code, key) => b.taste('kFunk', { code, key: key ?? code }); T.sprache.setzeSprache({ funkTaste: 'F4' });
          const esc = t('Escape'), nach = T.sprache.sprachPrefs().funkTaste; t('Joy:A#3'); const joy = T.sprache.tastenBelegung.joy; window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Joy:A#3', key: 'x' })); const los = T.sprache.tastenBelegung.joy;
          const doppelt = b.taste('kSprech', { code: 'Joy:A#3', key: 'Joy:A#3' }); return [esc, nach, joy, los, T.tasten.tastenListe(T.sprache.sprachPrefs().funkTaste), String(doppelt)]; }""")
        check(r[0] is True and r[1] == "F4", f"Esc beim Belegen bricht ab, F4 bleibt {r[:2]}"); check(r[2] == "Joy:A#3" and r[3] == "" and r[4] == ["F4", "Joy:A#3"], f"Joystick-Taste sendet beim Belegen nicht gleich {r[2:5]}"); check("schon vergeben" in r[5], f"doppelt belegt wird abgelehnt: {r[5]}")
        r = ew("() => ['AltRight', 'ControlRight'].map(window.__lw.tonTasten.pilot.tastenName)"); check(all(x not in ("AltRight", "ControlRight") for x in r), f"rechte Strg und Wahltaste haben beim Piloten einen Namen {r}")
        # 6) TETRA-Alarm
        r = ew("""() => { const a = window.__lw.tonTasten.alarm, K = Object.keys(localStorage), vor = new Set(K); a.alarmPrefsSetzen({ alarm: 'vorlage:tetra', abruf: 'vorlage:tetra' }); const p = a.alarmPrefs(); return [p.alarm, p.abruf, 'tetra' in (a.ALARM_VORLAGEN ?? {})]; }""")
        check(r == ["aufnahme:rdprio01", "aufnahme:rdprio01", False], f"gespeicherter TETRA-Alarm wird „Melder RD Prio 1“ {r}")
        b.close()
except Exception as e:
    print("FEHLER Ausnahme", e); fails += 1
finally:
    srv.terminate()
for l in logs: print(l); fails += 1
print("FEHLER:", fails)
