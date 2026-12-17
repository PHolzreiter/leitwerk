# 1.0.2-beta (Paul 17.12.2026): Patient in der Pilotenansicht – „Dein Team berichtet“.
# Auf einen Blick (Ampel + Trend, Satz in Alltagssprache, „Was jetzt wichtig ist“) und Teambericht mit Zeit
# (Eindruck bei der Landung, Messungen nach 2 min, Verdacht und Plan nach 5 min, Veränderungen). Kein Körperbild.
# Jeder Fall muss passen (jede Variante hat einen Alltags-Satz) – am PC, am Handy und am Tablet (EFB).
# Aufruf: python3 beta86test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
HANDY = os.path.join(REPO, "src-tauri", "src", "handy.html"); EFB = os.path.join(REPO, "src-tauri", "src", "efb.html")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8987", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

START = r"""async () => {
  const L = window.__lw; const s = L.sim;
  const warte = async (f, ms = 20000) => { const bis = Date.now() + ms; while (Date.now() < bis) { try { const x = f(); if (x) return x; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); } return null; };
  await warte(() => Object.keys(s.state.fahrzeuge).length);
  const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: ich.name || 'Pilot' });
  await warte(() => Object.keys(s.state.fahrzeuge).length); await new Promise((r) => setTimeout(r, 800));
  const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
  const h = Object.values(s.state.fahrzeuge).find((f) => f.funkrufname === '99/002') || Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH');
  await s.call('pilotUebernehmen', h.id); s.pilotTestGebiet(h.id);
  if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false);
  await L.pilotUi.oeffnen(); window.__heli = h.id; return h.funkrufname; }"""
SIM = "window.__lw.sim"
EINSATZ = f"async () => {{ try {{ await {SIM}.call('pilotTestEinsatz', window.__heli, 'normal'); await {SIM}.call('pilotStatus', window.__heli, 'alarmiert'); return 'ok'; }} catch (e) {{ return 'X ' + e.message; }} }}"
AMORT = f"async () => {{ const s = {SIM}; await s.call('pilotStatus', window.__heli, 'zumBO'); const f = s.state.fahrzeuge[window.__heli]; const e = s.einsatz(f.einsatzId); f.lat = e.adresse.lat; f.lon = e.adresse.lon; await s.call('pilotStatus', window.__heli, 'amBO'); }}"
AKTE = "() => { const n = window.__pilot.handy().neu; const p = n && (n.pats || [])[0]; return p ? JSON.parse(JSON.stringify(p.akte || null)) : 'keinpat'; }"

try:
    # 0) Quelltext: kein Körperbild; Tablet-Teil in ES5 (Coherent GT)
    efb = open(EFB, encoding="utf-8").read()
    fn = efb[efb.index("function akteHtml"):]; fn = fn[:fn.index("\n  }\n") + 4]
    check("=>" not in fn and "`" not in fn and not re.search(r"\b(let|const)\b", fn), "Tablet: Patientenakte ohne neue JavaScript-Schreibweisen (ES5)")
    check("akteHtml" in open(HANDY, encoding="utf-8").read(), "Handy zeigt die Patientenakte")
    pa = open(os.path.join(REPO, "src", "ui", "pilot", "patientAkte.ts"), encoding="utf-8").read()
    check("koerper" not in pa.lower().replace("körperseite", "").replace("körperoberfläche", ""), "kein Körperbild (Paul 17.12.2026)")

    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 950}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true}))")
        A.goto("http://localhost:8987/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)

        # 1) Alltagssprache: Messwerte nach Alter eingeordnet
        r = A.evaluate("""() => { const f = window.__lw.akte.inAlltag; return {
            alt: f('Blutdruck 80 zu 50, Puls 140, Sättigung 86, GCS 11, somnolent', 75),
            baby: f('Puls 140, Atemfrequenz 40', 0),
            jung: f('Puls 140, Fieber 39,5, Blutzucker 45', 30) }; }""")
        print("   ", r)
        check(r["alt"][:4] == ["Blutdruck zu niedrig", "Herz schlägt sehr schnell", "viel zu wenig Sauerstoff im Blut", "stark benommen"], "Erwachsener: Werte in Alltagssprache")
        check(r["baby"] == ["Puls in Ordnung", "Atmung ruhig"], "Baby: schneller Puls und Atmung sind normal")
        check(r["jung"] == ["Herz schlägt sehr schnell", "hohes Fieber", "Unterzucker"], "Puls/Fieber/Zucker eingeordnet")

        # 2) Alle Fälle: jede Variante hat einen Alltags-Satz, die Akte ist vollständig und lesbar
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim, MIN = 60000; const out = { n: 0, ohneBild: [], fehler: [], leer: [], beispiele: [] };
            const F = L.faelle.alleFaelle();
            for (const f of F) for (const v of f.varianten) if (!v.bild) out.ohneBild.push(f.id + '/' + v.id);
            for (const f of F) for (const v of f.varianten) { let e; try { e = await s.generiereFall(f.id, v.id); } catch (x) { out.fehler.push(f.id + ': ' + x.message); continue; } if (!e || !e.wahr.lage || !e.wahr.lage.fall) continue;
              const t0 = s.state.zeit; const a = L.akte.patientAkte(e, t0, t0 + 6 * MIN); out.n++;
              if (!a) { out.leer.push(f.id + '/' + v.id + ': null'); continue; }
              const txt = [a.satz, a.wichtig, ...a.bericht.map(x => x.t)].join(' | ');
              if (!a.satz || /[{}]|undefined|null|NaN/.test(txt) || !a.wichtig || a.bericht.length < 3) out.leer.push(f.id + '/' + v.id + ': ' + txt.slice(0, 160));
              if (out.beispiele.length < 4 && f.varianten.length > 1) out.beispiele.push(f.id + '/' + v.id + ': ' + a.satz + ' → ' + a.wichtig);
              s.state.einsaetze = s.state.einsaetze.filter(x => x.id !== e.id); }
            return out; }""")
        for x in r["beispiele"]: print("   ", x)
        check(not r["ohneBild"], f"jede Variante hat einen Alltags-Satz ({len(r['ohneBild'])} ohne: {r['ohneBild'][:8]})")
        check(r["n"] > 200, f"Akte für {r['n']} Varianten berechnet")
        check(not r["leer"], f"Akte vollständig, keine Platzhalter übrig ({len(r['leer'])}: {r['leer'][:4]})")
        check(not r["fehler"], f"keine Fehler beim Erzeugen ({r['fehler'][:3]})")

        # 3) Teambericht kommt mit der Zeit; Verschlechterung → Trend „schlechter“
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim, MIN = 60000; const e = await s.generiereFall('brustschmerz', 'A'); const t0 = s.state.zeit;
            const k = (m) => L.akte.patientAkte(e, t0, t0 + m * MIN).bericht.map(x => x.art);
            const vorher = [k(0), k(2.5), k(6)];
            e.wahr.lage.verlauf.push({ zeit: t0 + 7 * MIN, text: 'Verschlechterung: bewusstlos, keine Atmung, Reanimation läuft' });
            const a = L.akte.patientAkte(e, t0, t0 + 8 * MIN);
            return { vorher, nach: a.bericht.map(x => x.art), trend: a.trend, nae: L.akte.patientAkte(e, t0, t0 + 1 * MIN).naechste - t0 }; }""")
        check(r["vorher"][0] == ["eindruck"] and r["vorher"][1] == ["eindruck", "messung"] and r["vorher"][2] == ["eindruck", "messung", "plan"], f"Bericht kommt nach und nach ({r['vorher']})")
        check(r["nach"][-1] == "schlechter" and r["trend"] == "schlechter", f"Verschlechterung im Bericht, Trend ▼ ({r['nach']}, {r['trend']})")
        check(r["nae"] == 2 * 60000, "nächste Meldung angekündigt (Messungen nach 2 min)")

        # 4) Im Spiel: Akte an der Pilotenansicht (PC), am Handy und am Tablet
        print("    Heli", A.evaluate(START)); A.wait_for_timeout(800)
        print("    Einsatz", A.evaluate(EINSATZ)); A.wait_for_timeout(2500)
        A.evaluate(AMORT); A.wait_for_timeout(1500)
        ak = A.evaluate(AKTE)
        if ak in (None, "keinpat"):
            # Test-Einsatz ohne Katalog-Fall: Fall aus dem Katalog nachtragen
            print("    Testeinsatz ohne Fall –", ak)
        check(isinstance(ak, dict) and ak.get("satz") and ak.get("wichtig") and ak.get("ber"), f"Pilotendaten enthalten die Akte ({str(ak)[:200]})")
        A.evaluate(f"() => {{ {SIM}.state.zeit += 6 * 60000; }}"); A.wait_for_timeout(2500)
        ak = A.evaluate(AKTE)
        arten = [x["a"] for x in (ak or {}).get("ber", [])] if isinstance(ak, dict) else []
        check({"eindruck", "messung", "plan"} <= set(arten), f"nach 6 min: Eindruck, Messungen, Plan ({arten})")
        pc = A.evaluate("() => (document.querySelector('.pvn-patk') || document.body).innerText")
        print("    PC Patient:", pc[:300].replace("\n", " / "))
        check("dein team berichtet" in pc.lower() and "was jetzt wichtig ist" in pc.lower(), "PC-Pilotenfenster zeigt „Dein Team berichtet“ und „Was jetzt wichtig ist“")
        for name, datei, url, gr in [("Handy", HANDY, "http://geraet.test/?t=x", (390, 844)), ("EFB", EFB, "http://geraet.test/efb", (1024, 700))]:
            html = open(datei, encoding="utf-8").read()
            ctx = b.new_context(viewport={"width": gr[0], "height": gr[1]}); h = ctx.new_page(); h.on("pageerror", lambda e, n=name: logs.append(f"{n} PAGEERROR {e}"))
            def route(rq, req=None, html=html):
                u = rq.request.url
                if "mapsneu" in u or "/schrift/" in u: return rq.fulfill(status=404, body="")
                if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
                if "/befehl" in u: return rq.fulfill(status=200, body="ok")
                return rq.fulfill(status=200, content_type="text/html", body=html)
            h.route("**/*", route); h.goto(url); h.wait_for_timeout(2500)
            t = h.evaluate("() => document.body.innerText")
            print("    " + name + ":", t[:600].replace("\n", " / "))
            check("dein team berichtet" in t.lower() and "was jetzt wichtig ist" in t.lower() and (ak or {}).get("satz", "##")[:30] in t, f"{name}: Akte sichtbar")
            ctx.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
