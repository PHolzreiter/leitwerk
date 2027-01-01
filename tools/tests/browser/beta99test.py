# 1.0.5-beta (Paul 30.12.2026): Übergabe an den RTW – der Einsatz bleibt beim Spieler-NAH offen („LÄUFT NOCH“), bis der RTW
# im Krankenhaus fertig ist. Danach „BEENDET“. PC, Handy und Tablet; auch mit neuem Einsatz dazwischen.
# Dazu die Fallblätter: jeder Fall ohne Anrede, Platzhalter und zu schwere Diagnose; „möchte nicht mitfahren“ nur, wenn gewürfelt.
# Aufruf: python3 beta99test.py <arbeitsordner> <web-build>
import json, os, subprocess, sys, time
from playwright.sync_api import sync_playwright
import tablet as T
S = sys.argv[1]; DIST = sys.argv[2]
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", ".."))
lies = lambda *p: open(os.path.join(REPO, *p), encoding="utf-8").read()
MON = lies("src", "ui", "pilot", "monitor", "monitor.js")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8999", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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


STAND = """() => { const s = window.__lw.sim, h = s.state.fahrzeuge[window.__heli], e = window.__e = s.einsatz(h.einsatzId) || window.__e;
  return { fz: e.fahrzeuge.filter((x) => x !== h.id).map((x) => { const f = s.state.fahrzeuge[x]; return { typ: f.kategorie, mit: f.einsatzId === e.id, phase: f.phase, g: (e.endegrund || {})[x] || null }; }), ich: (e.endegrund || {})[h.id] || null, zu: e.zustand }; }"""
PLANE = "async (p) => { try { return await window.__lw.sim.call('pilotPlan', window.__heli, p); } catch (e) { return 'X ' + e.message; } }"
STATUS = "async (k) => { try { return await window.__lw.sim.call('pilotStatus', window.__heli, k); } catch (e) { return 'X ' + e.message; } }"
# Spielzeit weiter (wie beta66test.py)
SCHRITT = r"""async (n) => { const s = window.__lw.sim;
  for (let i = 0; i < n; i++) { s.state.zeit += 15000; const t = s.state.zeit;
    for (const fz of Object.values(s.state.fahrzeuge)) s.updateVehicle(fz, t);
    s.partnerTick(t); s.khTick(t); s.checkKhAnfragen(t); s.lageTick(t);
    await new Promise((r) => setTimeout(r, 4));
    for (let k = 0; k < 300 && s.routingBusy.size; k++) await new Promise((r) => setTimeout(r, 10)); } }"""
MIT = "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__texte = []; CanvasRenderingContext2D.prototype.fillText = function (t) { window.__texte.push(String(t)); return f.apply(this, arguments); }; })()"
HINW = "medizinisch ungenau"

def geraet(b, A, datei, url, w, h):
    ctx = b.new_context(viewport={"width": w, "height": h}); g = ctx.new_page(); g.add_init_script(MIT); g.set_default_timeout(8000)
    g.on("pageerror", lambda e: logs.append(f"{datei} PAGEERROR {e}")); html = lies("src-tauri", "src", datei)
    def route(rq):
        u = rq.request.url
        if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=MON)
        if "/ekg" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => window.__pilot.ekg() || {}")))
        if "mapsneu" in u or "/schrift/" in u or "/ton/" in u: return rq.fulfill(status=404, body="")
        if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
        if "/befehl" in u: A.evaluate("(b) => window.__pilot.handyBefehl(b)", rq.request.post_data); return rq.fulfill(status=200, body="ok")
        return rq.fulfill(status=200, content_type="text/html", body=html)
    g.route("**/*", route); g.goto(url); g.wait_for_timeout(3000)
    return ctx, g


FAELLE = r"""async () => { const L = window.__lw, s = L.sim, out = [], P = Math.random;
  for (const f of L.faelle.alleFaelle(true)) for (const v of f.varianten) {
    const e = await s.generiereFall(f.id, v.id); if (!e || !e.wahr.lage) { out.push([f.id + '/' + v.id, 'kein Einsatz']); continue; }
    s.verdacht(e); const a = L.akte.patientBlatt(e), p0 = e.wahr.lage.patienten[0], id = f.id + '/' + v.id; if (!a) continue;
    const t = a.ana + ' ' + a.unt, sag = (x) => out.push([id, x, t.slice(0, 140)]);
    if (/[{}\[\]|]|undefined|NaN/.test(t)) sag('Platzhalter');
    if (/\b(?:du|dir|dich|dein\w*|euch|ihr seid)\b/i.test(a.ana)) sag('spricht den Anrufer an');
    if (a.ana.length < 40 || a.unt.length < 20) sag('zu kurz');
    if (p0.alter < 14 && /Patient/.test(a.ana)) sag('Kind heißt Patient');
    if (a.ampel !== 'ROT' && /Schweres (?:SHT|Thorax)|Polytrauma|Instabile|ROSC|Anaphylaxie/.test(a.verdacht)) sag('Diagnose zu schwer: ' + a.verdacht);
    if (a.ampel === 'GRÜN' && a.w && !a.w.still && a.w.spo2 < 90) sag('grün mit Sättigung ' + a.w.spo2);
    const wach = p0.bw === 'ja' && p0.sichtung !== 'rot'; const art = () => L.akte.buchVorschlag(e, true, 20).kein || '';
    e.wahr.reversWunsch = false; if (art() === 'revers') sag('Verweigerung ohne Wurf');
    if (v.revers && e.wahr.transport) { e.wahr.reversWunsch = true; if ((art() === 'revers') !== wach) sag('Verweigerung passt nicht zum Zustand'); }
    s.state.einsaetze = s.state.einsaetze.filter((x) => x.id !== e.id); }
  return out; }"""
LISTE = "() => { const l = window.__pilot.handy().neu.liste; return l.map((x) => ({ id: x.id, laeuft: x.laeuft, offen: !!x.offen, ziel: x.ziel, art: x.zielArt, fz: (x.fz || []).map((f) => f.ruf + ' ' + f.s), n: x.verlauf.length })); }"
PC = "() => [...document.querySelectorAll('.pvn-e')].map((x) => x.innerText.replace(/\\s+/g, ' '))"
KARTE = "() => window.__pilot.handy().neu.tab.karte.fz.filter((x) => x.ein).map((x) => x.ruf)"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1700, "height": 1000}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:8999/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        print("    Heli", A.evaluate(START), A.evaluate(EINSATZ)); A.wait_for_timeout(1500); A.evaluate(AMORT); A.evaluate(STAND)
        for _ in range(12):
            if all(x["phase"] == "vorOrt" for x in A.evaluate(STAND)["fz"]): break
            A.evaluate(SCHRITT, 20)
        # Der Patient muss transportiert werden (sonst wäre der Einsatz nach der Übergabe sofort zu Ende)
        A.evaluate("() => { const e = window.__e; e.wahr.transport = true; e.wahr.revers = false; }")
        l = A.evaluate(LISTE); check(l[0]["laeuft"] and not l[0]["offen"], "am Einsatzort: läuft")
        r = A.evaluate(PLANE, {"art": "uebergabe", "naMit": False}); r2 = A.evaluate(STATUS, "freiFunk"); A.wait_for_timeout(1200)
        a = A.evaluate(STAND); l = A.evaluate(LISTE); print("    ", r, r2, a, l)
        check(a["ich"] == "uebergabe" and a["zu"] != "abgeschlossen", "Pilot frei, Einsatz läuft weiter")
        check(not l[0]["laeuft"] and l[0]["offen"] and len(l[0]["fz"]) > 0 and l[0]["n"] > 3, f"Einsatz bleibt offen, mit Einheiten und Verlauf ({l[0]})")
        t = A.evaluate(PC); check("LÄUFT NOCH" in t[0] and "BEENDET" not in t[0], f"PC: Liste ({t})")
        unterwegs = None
        for _ in range(120):
            A.evaluate(SCHRITT, 2); l = A.evaluate(LISTE)[0]
            if any(x.endswith(" 4") for x in l["fz"]): unterwegs = l; break
            if not l["offen"]: break
        print("    ", unterwegs)
        check(bool(unterwegs) and unterwegs["ziel"] not in ("", "Übergabe") and "Zielort" in unterwegs["art"], f"RTW fährt: Ziel und Status sichtbar ({unterwegs})")
        check(len(A.evaluate(KARTE)) > 0, "Karte: der RTW bleibt hervorgehoben"); A.wait_for_timeout(1200)
        check(A.locator(".pvn-einhk .pvn-eh").count() > 0 and "unterwegs" in A.inner_text(".pvn-ziel") and "LÄUFT NOCH" in A.inner_text(".pvn-mitte"), "PC: Einsatz zeigt Einheiten und Zielort"); A.screenshot(path=f"{S}/b99_pc.png")
        for datei, url, w, h, name in (("handy.html", "http://geraet.test/?t=x", 390, 844, "Handy"),):
            ctx, g = geraet(b, A, datei, url, w, h)
            if not g.locator("[data-e]").count(): g.click(".zurueck")
            g.wait_for_timeout(300); check("LÄUFT NOCH" in g.locator("[data-e]").first.inner_text(), f"{name}: Liste zeigt „LÄUFT NOCH“"); g.screenshot(path=f"{S}/b99_{name}_liste.png")
            g.locator("[data-e]").first.click(); g.wait_for_timeout(800); t = g.inner_text("body")
            check("LÄUFT NOCH" in t and "unterwegs" in t and unterwegs["fz"][0].rsplit(" ", 1)[0] in t, f"{name}: Einsatz zeigt Ziel und RTW"); g.screenshot(path=f"{S}/b99_{name}.png"); ctx.close()
        ctx, g = geraet(b, A, "efb.html", "http://geraet.test/efb", 1024, 700); T.liste(g)
        check("läuft noch" in g.locator("[data-einsatz]").first.inner_text(), "Tablet: Liste zeigt „läuft noch“"); g.screenshot(path=f"{S}/b99_Tablet_liste.png")
        g.locator("[data-einsatz]").first.click(); g.wait_for_timeout(800); t = g.inner_text("body")
        check("RTW noch unterwegs" in t and unterwegs["fz"][0].rsplit(" ", 1)[0] in t, "Tablet: Einsatz zeigt Ziel und RTW"); g.screenshot(path=f"{S}/b99_Tablet.png"); ctx.close()
        # neuer Einsatz dazwischen: der neue steht oben, der übergebene bleibt offen
        print("    ", A.evaluate(EINSATZ)); A.wait_for_timeout(1500); l = A.evaluate(LISTE)
        check(len(l) == 2 and l[0]["laeuft"] and l[1]["offen"], f"neuer Einsatz oben, übergebener bleibt offen ({l})")
        for _ in range(60):
            A.evaluate(SCHRITT, 20)
            if A.evaluate("() => window.__e.zustand") == "abgeschlossen": break
        l = A.evaluate(LISTE); check(len(l) == 2 and not l[1]["offen"] and not l[1]["laeuft"] and l[1]["ziel"] and "Übergabe" in l[1]["art"], f"RTW fertig: beendet, Krankenhaus bleibt stehen ({l[1]})")
        A.wait_for_timeout(1200); t = A.evaluate(PC); check(any("BEENDET" in x for x in t) and not any("LÄUFT NOCH" in x for x in t), f"PC: jetzt „BEENDET“ ({t})")
        f = A.evaluate(FAELLE); [print("    ", x) for x in f[:20]]
        check(not f, f"alle Fallblätter vollständig und stimmig ({len(f)} Mängel)")
        # Der Pilot hat entschieden: Das Team fragt nicht noch einmal
        check(A.evaluate("() => window.__e.wahr.reversGeprueft === true && typeof window.__e.wahr.reversWunsch === 'boolean'"), "Mitfahrt verweigern: bei der Landung gewürfelt, nach der Buchung nicht mehr")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
