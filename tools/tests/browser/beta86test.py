# 1.0.5-beta (Paul 23.12.2026): Patientenblatt in der Pilotenansicht (ersetzt „Dein Team berichtet“ aus 1.0.2-beta).
# Alles steht sofort bei der Landung da: Dringlichkeit (Rot/Gelb/Grün), Verdacht, Anamnese, Untersuchung mit GCS,
# Vorgeschichte, dazu die Messwerte für den Monitor. Jeder Fall muss passen; am PC, am Handy und am Tablet (EFB).
# Buchen, Monitor und Ausdruck prüft beta90test.
# Aufruf: python3 beta86test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
import tablet as T
HANDY = os.path.join(REPO, "src-tauri", "src", "handy.html"); EFB = os.path.join(REPO, "src-tauri", "src", "efb.html")
MONITOR = os.path.join(REPO, "src", "ui", "pilot", "monitor", "monitor.js")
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

try:
    # 0) Tablet-Teil in ES5 (Coherent GT), kein Teambericht mehr
    efb = open(EFB, encoding="utf-8").read(); mon = open(MONITOR, encoding="utf-8").read(); hdy = open(HANDY, encoding="utf-8").read()
    skript = "\n".join(re.findall(r"<script>(.*?)</script>", efb, re.S))
    for name, t in (("Tablet", skript), ("Monitor", mon)):
        t = re.sub(r"/\*.*?\*/", "", t, flags=re.S); t = re.sub(r"(?m)(^|\s)//.*$", "", t)
        check("=>" not in t and not re.search(r"(?m)^\s*(let|const)\s", t), f"{name}: ohne neue JavaScript-Schreibweisen (ES5)")
    check("Anamnese" in efb and "Untersuchung" in efb and "blattHtml" in hdy and "Dein Team berichtet" not in efb + hdy, "Handy und Tablet zeigen das Patientenblatt")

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

        # 2) Alle Fälle: Blatt und Vorschlag vollständig, Messwerte passen zur Dringlichkeit
        r = A.evaluate("""async () => { const L = window.__lw, s = L.sim; const out = { n: 0, ohneBild: [], fehler: [], leer: [], werte: [], ampel: {}, beispiele: [] };
            for (const f of L.faelle.alleFaelle()) for (const v of f.varianten) { const id = f.id + '/' + v.id; if (!v.bild) out.ohneBild.push(id);
              let e; try { e = await s.generiereFall(f.id, v.id); } catch (x) { out.fehler.push(id + ': ' + x.message); continue; } if (!e || !e.wahr.lage || !e.wahr.lage.fall) continue;
              s.verdacht(e); const a = L.akte.patientBlatt(e), k = L.akte.buchVorschlag(e, true, 20); out.n++;
              if (!a || !k) { out.leer.push(id + ': null'); continue; }
              const txt = [a.verdacht, a.wer, a.ana, a.unt, ...a.vg.map(x => x.w), k.warum].join(' | ');
              if (!a.ana || !a.unt || !a.wer || !k.warum || /[{}]|undefined|null|NaN/.test(txt)) out.leer.push(id + ': ' + txt.slice(0, 160));
              if (a.gcs === null ? !(a.w === null || a.w.still === 'tot') : !(a.gcs >= 3 && a.gcs <= 15)) out.werte.push(id + ' GCS ' + a.gcs);
              out.ampel[a.ampel] = (out.ampel[a.ampel] || 0) + 1;
              if (out.beispiele.length < 4 && f.varianten.length > 1) out.beispiele.push(id + ': ' + a.verdacht + ' · ' + a.unt.slice(0, 90) + ' → ' + k.warum);
              s.state.einsaetze = s.state.einsaetze.filter(x => x.id !== e.id); }
            return out; }""")
        for x in r["beispiele"]: print("   ", x)
        check(not r["ohneBild"], f"jede Variante hat einen Alltags-Satz ({r['ohneBild'][:8]})")
        check(r["n"] > 200, f"Blatt für {r['n']} Varianten berechnet")
        check(not r["leer"], f"Blatt vollständig, keine Platzhalter übrig ({len(r['leer'])}: {r['leer'][:4]})")
        check(not r["werte"], f"GCS zwischen 3 und 15, sonst ohne Messung oder verstorben ({r['werte'][:4]})")
        check(len(r["ampel"]) >= 3, f"alle Dringlichkeiten kommen vor ({r['ampel']})")
        check(not r["fehler"], f"keine Fehler beim Erzeugen ({r['fehler'][:3]})")

        # 3) Im Spiel: alles sofort bei der Landung – am PC, am Handy und am Tablet
        print("    Heli", A.evaluate(START)); A.wait_for_timeout(800)
        print("    Einsatz", A.evaluate(EINSATZ)); A.wait_for_timeout(2500)
        A.evaluate(AMORT); A.wait_for_timeout(2500)
        bl = A.evaluate("() => { const n = window.__pilot.handy().neu; const p = n && (n.pats || [])[0]; return p ? JSON.parse(JSON.stringify(p.blatt || null)) : null; }")
        check(isinstance(bl, dict) and bl.get("ana") and bl.get("unt"), f"Pilotendaten enthalten das Blatt ({str(bl)[:160]})")
        bl = bl or {"ana": "##", "unt": "##"}
        pc = A.locator(".pvb").first.inner_text() if A.locator(".pvb").count() else ""
        check(bl["ana"][:30] in pc and bl["unt"][:30] in pc and "team berichtet" not in pc.lower(), f"PC: Anamnese und Untersuchung sofort da ({pc[:120]!r})")
        for name, datei, url, gr in [("Handy", HANDY, "http://geraet.test/?t=x", (390, 844)), ("EFB", EFB, "http://geraet.test/efb", (1024, 700))]:
            html = open(datei, encoding="utf-8").read()
            ctx = b.new_context(viewport={"width": gr[0], "height": gr[1]}); h = ctx.new_page(); h.on("pageerror", lambda e, n=name: logs.append(f"{n} PAGEERROR {e}"))
            def route(rq, req=None, html=html):
                u = rq.request.url
                if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=mon)
                if "/ekg" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => window.__pilot.ekg() || {}")))
                if "mapsneu" in u or "/schrift/" in u or "/ton/" in u: return rq.fulfill(status=404, body="")
                if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
                if "/befehl" in u: return rq.fulfill(status=200, body="ok")
                return rq.fulfill(status=200, content_type="text/html", body=html)
            h.route("**/*", route); h.goto(url); h.wait_for_timeout(3500)
            if name == "EFB": T.ansicht(h, "patient")
            t = h.evaluate("() => document.body.innerText")
            check(bl["ana"][:30] in t and bl["unt"][:30] in t, f"{name}: Anamnese und Untersuchung sichtbar")
            if h.locator("#mon-auf").count(): h.click("#mon-auf"); h.wait_for_timeout(1500)
            if name == "EFB": T.ansicht(h, "monitor"); h.wait_for_timeout(1500)
            check(h.locator(".lwm-f").count() >= 5, f"{name}: Monitor mit Messwerten ({h.locator('.lwm-f').count()} Felder)")
            breit = h.evaluate("() => document.documentElement.scrollWidth - innerWidth")
            check(breit <= 1, f"{name}: nichts läuft seitlich hinaus ({breit})")
            ctx.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
