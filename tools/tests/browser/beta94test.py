# Mein Konto (Paul 29.12.2026): Zählen am Ende, Dienstgrad, Abzeichen, Erfolge, Meldungen, Knopf im Hauptmenü (Lobby: beta95test)
# Die Schnittstelle von leitwerk.org ist nachgestellt, es geht nichts ins echte Netz.
# Aufruf: python3 beta94test.py <arbeitsordner> <web-build>
import datetime, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 8996
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []; rufe = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
BILD = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
W0 = {x: 0 for x in ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")}
web = {"da": True, "neu": True, "profil": {"bild": BILD, "seit": tag(100), "rolle": None, "zeigen": True, "nummern": [3], "werte": {**W0, "nf": 24, "geb": 0, "fg": 0, "nachrichten": 49, "tickets": 1}}}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if "/tickets/api/" not in r.url or not web["da"]: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    d = json.loads(r.post_data) if r.post_data else None; rufe.append((was, d)); p = web["profil"]
    if was == "zeigen": p["zeigen"] = d["zeigen"]
    if was == "spielwerte" and web["neu"]:
        for t in d["tage"]:  # wie die Website: zusammenzählen (ein Gerät, jeder Tag nur einmal in diesem Test)
            for k, n in {**t["min"], **t["n"], **t.get("e", {})}.items():
                alt = web.setdefault("tage", {}); neu = max(alt.get((t["tag"], k), 0), n)
                p["werte"][k] = p["werte"].get(k, 0) + neu - alt.get((t["tag"], k), 0); alt[(t["tag"], k)] = neu
    aus = {"konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "tickets": {"neu": 0}, "spielwerte": {"tage": 1}, "zeigen": {"ok": True}, "trennen": {"ok": True}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, **({"profil": p} if web["neu"] and was != "zeigen" else {})}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
def init(konto, thema="hell"):
    return f"""window.__kontoTest = true; if (!localStorage.getItem('b94')) {{ localStorage.setItem('b94', '1'); 
      localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true, thema: '{thema}' }}));
      {"localStorage.setItem('leitwerk.konto.v1', " + json.dumps(json.dumps(konto)) + ");" if konto else ""} }}"""
AB = "() => window.__lw.konto.abgleichen()"; LS = "() => JSON.parse(localStorage.getItem('leitwerk.konto.v1') || '{}').konto"
MELDUNG = "() => { const e = document.querySelector('.em'); if (!e) return null; const r = e.getBoundingClientRect(), k = e.querySelector('.em-karte').getBoundingClientRect(); return { cls: e.className, text: e.innerText, b: Math.round(r.width), h: Math.round(r.height), rechts: innerWidth - k.right, unten: innerHeight - k.bottom, klick: getComputedStyle(e).pointerEvents, breit: innerWidth, hoch: innerHeight }; }"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"])
        def neu(konto, name, thema="hell"):
            ctx = b.new_context(viewport={"width": 1500, "height": 950}); ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", lambda r: r.abort()); ctx.add_init_script(init(konto, thema))
            g = ctx.new_page(); g.set_default_timeout(8000); g.on("pageerror", lambda e: logs.append(f"{name}: {e}")); g.goto(f"http://localhost:{WEB}/?debug&seed=94"); g.wait_for_timeout(2500)
            g.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); s.setWetter('klar'); }"); return g
        A = neu(KONTO, "A")
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(600)

        # 1) Zählt erst am Ende, mit den Zählern für Erfolge
        FALL = """async ([fall, wetter]) => { const L = window.__lw, s = L.sim, T = L.statistik.test; s.setWetter(wetter); const e = await s.generiereFall(fall);
            const fz = Object.values(s.state.fahrzeuge).find(f => f.status === 'freiWache' && /RTW|KTW/.test(f.rmTyp || f.typ || f.kategorie || '')); await s.call('alarmiere', e.id, [fz.id]);
            const vorher = L.statistik.werte().gesamt.nf; const offen = Object.keys(T.daten().offen).length; e.zustand = 'abgeschlossen'; T.fertigZaehlen(s); T.fertigZaehlen(s); s.setWetter('klar');
            const t = Object.values(T.daten().tage).at(-1); return { vorher, offen, nachher: L.statistik.werte().gesamt.nf, e: t.e, rest: Object.keys(T.daten().offen).length }; }"""
        A.evaluate("() => window.__lw.statistik.test.zuruecksetzen()")
        r = A.evaluate(FALL, ["kind_platzwunde", "klar"]); check(r["vorher"] == 0 and r["offen"] == 1 and r["nachher"] == 1 and r["rest"] == 0, f"Notfall zählt erst beim Abschluss und nur einmal ({r})")
        check(len([k for k in (r["e"] or {}) if k.startswith("fg:NÖ-0")]) == 1 and "wet" not in r["e"] and "geb" not in r["e"], "Funkgruppe gemerkt, sonst nichts")
        r = A.evaluate(FALL, ["geburt", "gewitter"]); check(r["e"].get("geb") == 1 and r["e"].get("wet") == 1, f"Geburt bei Gewitter ({r['e']})")
        r = A.evaluate("""() => { const L = window.__lw, s = L.sim, T = L.statistik.test; const e = s.state.einsaetze[0]; e.anruf = { status: 'aktiv', seit: 0, gespraech: [], antworten: {} };
            const n = () => L.statistik.werte().gesamt.anrufe; const a = n(); s.nachBefehl('anrufAnnehmen', [e.id], null); const w = n(); e.anruf.status = 'gehalten'; T.fertigZaehlen(s); const g = n(); e.anruf.status = 'beendet'; T.fertigZaehlen(s); return [a, w, g, n()]; }""")
        check(r == [0, 0, 0, 1], f"Anruf zählt nach dem Auflegen ({r})")
        r = A.evaluate("""() => { const L = window.__lw, s = L.sim, T = L.statistik.test; const h = Object.values(s.state.fahrzeuge).find(f => /NAH|ACN/.test(f.rmTyp || f.typ || f.kategorie || f.kurzname || '')) || Object.values(s.state.fahrzeuge)[0];
            const e = { id: 'flug-1', erstellt: 5, zustand: 'laufend' }; s.state.einsaetze.push(e); h.einsatzId = 'flug-1'; const z = s.state.zeit; s.state.zeit = new Date(2026, 11, 1, 23, 30).getTime(); s.state.wetter.lage = 'dunst';
            s.nachBefehl('pilotStatus', [h.id, 'amBO'], null); const w = L.statistik.werte().gesamt.pEins; h.einsatzId = null; T.fertigZaehlen(s); s.state.zeit = z; s.setWetter('klar'); s.state.einsaetze = s.state.einsaetze.filter(x => x !== e); s.nachBefehl('test', [], null); const t = Object.values(T.daten().tage).at(-1); return [w, L.statistik.werte().gesamt.pEins, t.e]; }""")
        check(r[0] == 0 and r[1] == 1 and r[2].get("nflug") == 1 and r[2].get("blind") == 1 and r[2].get("beide") == 1, f"Flug zählt nach dem Einsatz, bei Nacht und Dunst; Beide Seiten ({r})")
        r = A.evaluate("""() => { const Z = window.__lw.statistik.test.zaehleZeit; const L = (o) => Object.assign({ imSpiel: true, pilot: false, simDaten: false, inDerLuft: false, modus: 'solo', simulator: null, spieler: 1 }, o);
            const f = (l, aktiv, d, w = { dispo: 0, pilot: 0 }) => { Z(w, 15, L(l), aktiv, d); return w.e ?? {}; }; const tags = new Date(2026, 5, 3, 14, 0);
            return { nacht: f({}, true, new Date(2026, 5, 3, 3, 0)), tag: f({}, true, tags), leer: f({ spieler: 6 }, false, new Date(2026, 5, 3, 3, 0)), menue: f({ imSpiel: false, spieler: 6 }, true, tags), voll: f({ spieler: 4 }, true, tags), drei: f({ spieler: 3 }, true, tags), neujahr: f({}, true, new Date(2027, 0, 1, 0, 2)), spaeter: f({}, true, new Date(2027, 0, 1, 0, 9)), doppel: f({}, true, tags, { dispo: 20000, pilot: 9000 }), pilot: f({ pilot: true, simDaten: true }, false, new Date(2026, 5, 3, 4, 59)) }; }""")
        check(r == {"nacht": {"nacht": 15}, "tag": {}, "leer": {}, "menue": {}, "voll": {"voll": 1}, "drei": {}, "neujahr": {"neujahr": 1}, "spaeter": {}, "doppel": {"doppel": 1}, "pilot": {"nacht": 15}}, f"Nachteule, Volles Haus, Neujahr, Doppelschicht ({r})")

        # 2) Erster Abgleich: still, dann Meldungen je Stufe
        A.wait_for_timeout(300); check(A.evaluate(MELDUNG) is None, "Vor dem ersten Abgleich keine Meldung"); A.evaluate(AB); A.wait_for_timeout(500)
        g = A.evaluate(LS)["gemeldet"]; check(A.evaluate(MELDUNG) is None and g.get("notfall") == 1 and g.get("storch") == 1 and g.get("beide") == 4, f"Erster Abgleich: nur gemerkt, keine Flut von Meldungen ({g})")
        sw = [d for w, d in rufe if w == "spielwerte"][-1]["tage"][-1]; check(sw["e"]["geb"] == 1 and sw["n"]["nf"] == 2, f"Zähler gehen mit ({sw['e']})")
        P = "() => window.__lw.konto.profil()"; r = A.evaluate(P); check(r["werte"]["nf"] == 26 and r["werte"]["geb"] == 1 and r["seit"] == tag(100), f"Summe aus Website und Spiel, nichts doppelt ({r['werte']['nf']})")
        NOCH = """([was, n]) => { const L = window.__lw, T = L.statistik.test.daten(); const t = Object.values(T.tage).at(-1); if (was in t) t[was] += n; else (t.e ??= {})[was] = (t.e[was] ?? 0) + n; localStorage.setItem('leitwerk.statistik.v1', JSON.stringify(T)); L.sim.nachBefehl('test', [], null); }"""
        web["da"] = False
        def warte_weg(): A.wait_for_function("() => !document.querySelector('.em')", timeout=15000); A.wait_for_timeout(600)
        A.evaluate(NOCH, ["geb", 4]); A.wait_for_selector(".em"); A.wait_for_timeout(1500); m = A.evaluate(MELDUNG); A.screenshot(path=f"{S}/b94_silber.png")
        check("em-s2" in m["cls"] and "Storch" in m["text"] and "Silber" in m["text"] and "5 Geburten disponiert" in m["text"] and m["klick"] == "none", f"Silber ohne Internet ({m['text']!r})")
        check(0 < m["rechts"] < 60 and 0 < m["unten"] < 60 and m["b"] < 600, f"Silber unten rechts im Eck ({m})"); warte_weg()
        A.evaluate(NOCH, ["geb", 20]); A.wait_for_selector(".em-s3"); A.wait_for_timeout(1500); A.screenshot(path=f"{S}/b94_gold.png"); check("25 Geburten" in A.evaluate(MELDUNG)["text"], "Gold"); warte_weg()
        # während eines Anrufs warten
        A.evaluate("() => { const e = window.__lw.sim.state.einsaetze[0]; e.zustand = 'laufend'; e.anruf.status = 'aktiv'; e.anruf.angenommenVon = null; }")
        A.evaluate(NOCH, ["geb", 80]); A.wait_for_timeout(2500); check(A.evaluate(MELDUNG) is None, "Während eines Anrufs erscheint nichts")
        A.evaluate("() => { const e = window.__lw.sim.state.einsaetze[0]; e.anruf.status = 'beendet'; e.zustand = 'abgeschlossen'; }"); A.wait_for_selector(".em-s4"); A.wait_for_timeout(1150); A.screenshot(path=f"{S}/b94_episch1.png"); A.wait_for_timeout(1700); m = A.evaluate(MELDUNG); A.screenshot(path=f"{S}/b94_episch2.png")
        check(m["b"] == m["breit"] and m["h"] == m["hoch"] and "EPISCH" in m["text"] and "105 Geburten" in m["text"], "EPISCH danach über den ganzen Bildschirm"); warte_weg()
        A.evaluate("() => document.documentElement.classList.add('ohne-animation')"); A.evaluate(NOCH, ["rea", 1]); A.wait_for_selector(".em-s1"); A.wait_for_timeout(400); A.screenshot(path=f"{S}/b94_bronze.png")
        check("Erfolg entdeckt" in A.evaluate(MELDUNG)["text"] and "1 Reanimation disponiert" in A.evaluate(MELDUNG)["text"], "Bronze, ohne Animation"); warte_weg(); A.evaluate("() => document.documentElement.classList.remove('ohne-animation')")

        # 3) Wieder Internet: nichts doppelt, von der Website nur Nachrichten und Tickets
        web["da"] = True; A.evaluate(AB); r = A.evaluate(P); check(r["werte"]["geb"] == 105, f"Nachgeholt, nichts doppelt ({r['werte']['geb']})")
        web["profil"]["werte"].update({"nachrichten": 50, "kt": 500}); A.evaluate(AB); A.wait_for_selector(".em"); check("Funkfreudig" in A.evaluate(MELDUNG)["text"], "Nachrichten melden sich nach dem Abgleich"); warte_weg(); A.wait_for_timeout(800)
        check(A.evaluate(MELDUNG) is None and A.evaluate(LS)["gemeldet"]["transport"] == 3, "Von einem anderen Rechner: still übernommen")

        # 4) Knopf und Fenster
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1500)
        check(A.locator(".l-topbar .dk-knopf img").count() == 1 and "Haupthelfer" in A.get_attribute(".l-topbar .dk-knopf", "title"), "Hauptmenü: Profilbild oben rechts"); A.screenshot(path=f"{S}/b94_menue.png")
        A.click(".l-topbar .dk-knopf"); A.wait_for_selector(".dk-dlg .dg"); A.wait_for_timeout(300); t = A.inner_text(".dk-dlg"); A.screenshot(path=f"{S}/b94_konto.png")
        check(all(x in t for x in ("Bauli", "LW-001", "Haupthelfer", "100 Tage dabei", "Notfälle", "Flugstunden", "Mithelfer", "Storch", "Herzschlag", "Dienstgrad anderen zeigen")), "Fenster: Dienstgrad, Abzeichen, Erfolge")
        check(A.evaluate("() => { const d = document.querySelector('.dk-dlg'), z = (c) => Math.max(...c.slice(c.indexOf('rgb')).match(/\\d+/g).slice(0, 3).map(Number)); return getComputedStyle(d).colorScheme === 'dark' && z(getComputedStyle(d).color) > 200 && z(getComputedStyle(d).backgroundImage) < 90; }"), "Fenster auch im hellen Thema dunkel, Schrift lesbar")
        check(not any(x in A.inner_html(".dk-dlg") for x in ("Christkind", "Doppelschicht", "Volles Haus", "Neujahr")), "Geheime Erfolge stehen nirgends")
        A.hover(".dk-dlg .dg-ab:has-text('Notfälle')"); check("26 Notfälle disponiert" in A.inner_text(".dg-info") and "Silber ab 100" in A.inner_text(".dg-info"), "Zeigen: Details")
        A.click(".dk-dlg .dg-ab:has-text('Storch')"); A.wait_for_timeout(200); check("105 Geburten disponiert" in A.inner_text(".dg-info") and "Höchste Stufe" in A.inner_text(".dg-info"), "Antippen: Details"); A.screenshot(path=f"{S}/b94_konto_detail.png")
        A.click(".dg-alle summary"); A.wait_for_timeout(200); check("Dienstdirektor" in A.inner_text(".dg-alle") and "Crew" not in A.inner_text(".dk-dlg"), "Alle Dienstgrade"); A.screenshot(path=f"{S}/b94_konto_grade.png")
        A.click(".dk-schalter"); A.wait_for_timeout(400); check(web["profil"]["zeigen"] is False and not A.is_checked(".dk-schalter input"), "Schalter aus"); A.click(".dk-schalter"); A.wait_for_timeout(400); check(web["profil"]["zeigen"] is True, "Schalter an")
        web["da"] = False; A.click(".dk-schalter"); A.wait_for_timeout(500); check(A.is_checked(".dk-schalter input"), "Ohne Internet bleibt der Schalter, wie er war"); web["da"] = True
        for w, h in ((900, 640), (420, 760)):
            A.set_viewport_size({"width": w, "height": h}); A.wait_for_timeout(200); check(A.evaluate("() => { const b = document.querySelector('.dk-dlg .dlg-body'); return b.scrollWidth <= b.clientWidth + 1; }"), f"Fenster passt bei {w} × {h}")
        A.set_viewport_size({"width": 1500, "height": 950}); A.click(".dk-dlg button:has-text('Schließen')")

        # 6) Website noch ohne Profil: lokal rechnen, Zähler bleiben offen; alte Ablage wird übernommen
        web.update({"neu": False}); rufe.clear(); alt = {"konto": {**KONTO["konto"], "tage": {tag(1): [600, 0, 0, 0, 30, 0, 0, 0, 0, 0]}}, "vergebeneTickets": [], "vergeben": {tag(2): [0, 0, 0, 0, 5, 0, 0, 0, 0, 0]}}
        C = neu(alt, "C"); C.evaluate("([a, b]) => { const l = { ges: 600, dispo: 0, pilot: 0, flug: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] }; localStorage.setItem('leitwerk.statistik.v1', JSON.stringify({ tage: { [a]: { ...l, nf: 30, e: { geb: 2 } }, [b]: { ...l, nf: 7 } } })); }", [tag(1), tag(2)])
        C.evaluate(AB); r = C.evaluate(P); k = C.evaluate(LS); check(r["werte"]["nf"] == 32 and r["werte"]["geb"] == 2 and r["bild"] is None and r["seit"] == tag(2), f"Ohne Profil von der Website gilt das Lokale, ohne das des früheren Kontos ({r['werte']})")
        check("geb" not in k["tage"][tag(1)] and k["gemeldet"].get("notfall") == 1, "Zähler gelten noch als offen"); web["neu"] = True; rufe.clear(); C.evaluate(AB); check(any(w == "spielwerte" and any(t.get("e", {}).get("geb") == 2 for t in d["tage"]) for w, d in rufe), "Sobald die Website sie kennt, gehen sie mit")
        C.evaluate("() => localStorage.removeItem('leitwerk.konto.v1')"); check(C.evaluate(P) is None, "Ohne Konto keine Werte")
        G = neu(None, "Gast", "dunkel"); G.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); G.wait_for_timeout(1200); G.evaluate("() => window.__lw.konto.dialog()"); G.wait_for_timeout(300); G.screenshot(path=f"{S}/b94_ohne.png"); check("Mit Discord anmelden" in G.inner_text(".dk-dlg") and "Anmelden" in G.inner_text(".l-topbar .dk-knopf"), "Ohne Konto: Knopf und Fenster zum Anmelden")
    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
