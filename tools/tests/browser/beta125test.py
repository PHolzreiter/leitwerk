# Beta 125 (Paul 01.01.2027): Fahrzeuge am Einsatzort im MSFS. Modelle nach genauem Titel (nie ein Hubschrauber als RTW), Aufstellung am
# rechten Straßenrand mit Abstand, nicht auf der Brücke und nicht im gelandeten Hubschrauber, Zufahren und Wegfahren.
# Das Straßennetz ist erfunden, der MSFS wird nicht gebraucht: geprüft wird, welche Aufträge an ihn gingen.
# Aufruf: python3 beta125test.py <arbeitsordner> <web-build>
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright
ARB, DIST = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9125", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
  await L.pilotUi.oeffnen(); window.__heli = h.id; return !!window.__pilot.einsatzort; }"""

# Straße von West nach Ost (y = 20 m), beidseitig befahrbar; zwischen x = 30 und 60 eine Brücke; Querstraße bei x = -60.
# Der Einsatzort liegt bei 0/0, also 20 m südlich der Straße.
NETZ = r"""() => {
  const M = { lat: 48.2, lon: 15.6 }, kx = 111320 * Math.cos(M.lat * Math.PI / 180);
  const grad = (x, y) => [M.lat + y / 111320, M.lon + x / kx];
  const P = [], K = [], nr = {}; const id = (x, y) => nr[x + '/' + y] ?? (P.push(grad(x, y)), nr[x + '/' + y] = P.length - 1);
  const beide = (a, b) => { K.push([id(...a), id(...b), 45]); K.push([id(...b), id(...a), 45]); };
  for (let x = -480; x < 480; x += 30) beide([x, 20], [x + 30, 20]);
  for (let y = 20; y < 500; y += 30) beide([-60, y], [-60, y + 30]);
  const karte = [{ art: 'residential', gesperrt: false, linie: [grad(-490, 20), grad(30, 20)] }, { art: 'residential', gesperrt: true, linie: [grad(30, 20), grad(60, 20)] },
    { art: 'residential', gesperrt: false, linie: [grad(60, 20), grad(490, 20)] }, { art: 'residential', gesperrt: false, linie: [grad(-60, 20), grad(-60, 500)] }].map((k) => ({ ...k, linie: k.linie.map(([lat, lon]) => ({ lat, lon })) }));
  const E = window.__pilot.einsatzort; E.strassenTest.laden = async () => ({ roh: { punkte: P, kanten: K }, karte });
  window.__M = M; window.__xy = (p) => ({ x: (p.lon - M.lon) * kx, y: (p.lat - M.lat) * 111320 }); window.__grad = (x, y) => ({ lat: grad(x, y)[0], lon: grad(x, y)[1] });
}"""
TITEL = ["DE Ambulance 1 DRK White", "DE Emergency Doctor 1", "DE Police Car Sedan", "DE Fire Truck 1", "30West Ambu Berlin", "30West Ambu Berlin lights", "MX Helicopter Medical"]
# Ein Einsatz im Zeitraffer: t = Zeit in ms, die der Test selbst weiterstellt
LAGE = r"""async (titel) => {
  const E = window.__pilot.einsatzort, auf = []; let t = 1e6;
  const L = new E.Lage((a) => auf.push(a), undefined, () => t);
  const ein = (id, art, o = {}) => ({ id, art, zustand: 'da', br: false, rest: null, blau: true, ort: __grad(0, 20), von: __grad(-3000, 20), ...o });
  const u = (einheiten, o = {}) => ({ einsatz: 'E1', bo: __M, br: null, trage: false, einheiten, heli: { ...__grad(0, -900), amBoden: false }, tempo: 1, titel, nach: () => ({ ziel: __grad(3000, 20), blau: false }), ...o });
  const takt = async (x) => { t += 1000; L.takt(x); await new Promise((r) => setTimeout(r, 30)); t += 1000; L.takt(x); return auf.splice(0).map((a) => ({ ...a, xy: a.lat ? __xy(a) : null, von: a.pfad?.length ? __xy({ lat: a.pfad[0][0], lon: a.pfad[0][1] }) : null, bis: a.pfad?.length ? __xy({ lat: a.pfad.at(-1)[0], lon: a.pfad.at(-1)[1] }) : null, pfad: a.pfad?.length ?? 0 })); };
  const R = {};
  R.weitWeg = await takt(u([ein('fz:r', 'rtw')], { heli: { ...__grad(0, -15000), amBoden: false } }));
  R.erstes = await takt(u([ein('fz:r', 'rtw')]));
  R.nochmal = await takt(u([ein('fz:r', 'rtw')]));
  R.zuFrueh = await takt(u([ein('fz:r', 'rtw'), ein('fz:n', 'nef', { zustand: 'kommt', rest: 55 })]));
  R.faehrtZu = await takt(u([ein('fz:r', 'rtw'), ein('fz:n', 'nef', { zustand: 'kommt', rest: 20 })]));
  R.standKommt = L.stand.get('fz:n').z; L.fertig('fz:n', 'da'); R.standDa = L.stand.get('fz:n').z;
  const alle = [ein('fz:r', 'rtw'), ein('fz:n', 'nef'), ein('pf:p', 'polizei'), ein('pf:f', 'feuerwehr'), ein('fz:k', 'ktw', { blau: false }), ein('pf:b', 'berg')];
  R.alle = await takt(u(alle)); R.fehlt = [...L.fehlt];
  R.wo = [...L.stand].map(([id, s]) => ({ id, titel: s.titel, kurs: s.kurs, ...__xy(s) }));
  R.weg = await takt(u(alle.filter((x) => x.id !== 'fz:r')));
  L.fertig('fz:r', 'weg'); R.standWeg = L.stand.has('fz:r');
  const ohneR = alle.filter((x) => x.id !== 'fz:r');
  L.gescheitert('pf:p'); R.zweiterVersuch = await takt(u(ohneR));
  t += 15000; L.gescheitert('pf:p'); R.nachFehler = await takt(u(ohneR));
  R.ohnePosition = await takt(u([ein('fz:neu', 'rtw')], { heli: null }));
  t += 60000; L.fertig('fz:n', 'verloren'); R.wiederDa = await takt(u(ohneR));
  t += 400000; R.wiederFrei = await takt(u(ohneR));
  R.pauseWeg = await takt(u([], { tempo: 0 }));
  R.ende = [L.stand.size];
  const H = new E.Lage((a) => auf.push(a), undefined, () => t);
  const heli = { ...__grad(-8, 20), amBoden: true }; await 0;
  const takt2 = async (x) => { t += 1000; H.takt(x); await new Promise((r) => setTimeout(r, 30)); t += 1000; H.takt(x); return auf.splice(0).map((a) => ({ id: a.id, was: a.was, xy: __xy(a), titel: a.titel })); };
  R.neben = await takt2(u([ein('fz:r', 'rtw'), ein('fz:n', 'nef')], { heli, trage: true, titel: [...titel, 'Gurney red'] }));
  // ---- Hubschrauber auf der Zufahrt, Bereitstellungsraum, hängende Zufahrt, neue Adresse
  const neu = () => new E.Lage((a) => auf.push(a), undefined, () => t);
  const mit = async (X, x) => { const alt = L.takt; L.takt = (y) => X.takt(y); const r = await takt(x); L.takt = alt; return r; };
  const nefKommt = ein('fz:n', 'nef', { zustand: 'kommt', rest: 20 });
  const A = neu(); const imWeg = { ...__grad(-130, 20), amBoden: true };
  R.wegVersperrt = await mit(A, u([nefKommt], { heli: imWeg })); R.wegVersperrtDa = await mit(A, u([ein('fz:n', 'nef')], { heli: imWeg }));
  const B = neu(); await mit(B, u([nefKommt])); R.landetImWeg = await mit(B, u([nefKommt], { heli: imWeg }));
  const C = neu(); R.brUnbekannt = await mit(C, u([ein('fz:r', 'rtw', { br: true })])); R.brBekannt = await mit(C, u([ein('fz:r', 'rtw', { br: true })], { br: __grad(-60, 400) }));
  const D = neu(); await mit(D, u([nefKommt])); t += 130000; R.haengt = await mit(D, u([nefKommt], { heli: { ...__grad(0, -15000), amBoden: false } }));
  const F = neu(); await mit(F, u([ein('fz:r', 'rtw')])); R.neueAdresse = await mit(F, u([ein('fz:r', 'rtw')], { bo: __grad(-300, 0), tempo: 0 }));
  // ---- Modell gibt es, MSFS lädt nur lange
  const G = neu(), zwei = [ein('fz:r', 'rtw'), ein('fz:s', 'rtw')];
  await mit(G, u(zwei.slice(0, 1))); t += 9000; await mit(G, u(zwei)); G.gescheitert('fz:r'); t += 11000; G.gescheitert('fz:s'); R.eineLadepause = [...G.gesperrt];
  await mit(G, u(zwei)); G.entsperren('DE Ambulance 1 DRK White'); t += 3600000; G.gescheitert('fz:r'); R.nachErfolg = [...G.gesperrt];
  const K = neu(); let mal = 0; for (let i = 0; i < 60; i++) { const r = await mit(K, u([ein('fz:r', 'rtw')])); mal += r.length; if (r.length) K.fertig('fz:r', 'verloren'); } R.immerVerloren = mal;
  return R; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950})
        ctx.add_init_script("(() => { localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema:'dunkel', einfuehrung:true})); })()")
        g = ctx.new_page(); g.on("pageerror", lambda e: logs.append(str(e)))
        g.goto("http://localhost:9125/?debug&seed=125"); g.wait_for_timeout(2500)
        check(g.evaluate(START), "Pilotenansicht offen")
        m = lambda art, tit: g.evaluate("([a, t]) => window.__pilot.einsatzort.modellFuer(a, t)", [art, tit])
        ti = lambda art, tit: (m(art, tit) or {}).get("titel")

        # ---- Modelle
        check(ti("rtw", ["MX Helicopter Medical", "Airbus H145 DRF", "H145 Rescue Ambulance Helicopter", "MX Paramedic"]) is None, "Kein Hubschrauber und keine Person als RTW, auch wenn sonst nichts da ist")
        check([ti(a, TITEL) for a in ("rtw", "nef", "polizei", "feuerwehr")] == TITEL[:4], "RTW, NEF, Polizei, Feuerwehr: je das richtige Modell")
        k = m("ktw", TITEL); check(k["titel"] == "30West Ambu Berlin lights" and k["aus"] == "30West Ambu Berlin", "KTW: anderes Modell als der RTW, mit eigener Fassung ohne Blaulicht")
        beide = ["30West Ambu Berlin lights", "30West Ambu Berlin", "30West Ambu Johanniter lights", "30West Ambu Johanniter"]
        k = m("ktw", beide); check(k["titel"] == beide[2] and k["aus"] == beide[3], "KTW: der weiße Wagen vor dem roten der Feuerwehr")
        POL = ["DE Police Car Sedan", "DE Police Van 1", "DE Police Car Station Wagon"]
        fuer = lambda id, dort, tit=POL: g.evaluate("([t, id, dort]) => window.__pilot.einsatzort.modellFuer('polizei', t, new Set(), { id, dort }).titel", [tit, id, dort])
        dort = []
        for i in range(3): dort.append(fuer(f"pf:{i}", dort))
        check(sorted(dort) == sorted(POL), "Drei Polizeiautos: drei verschiedene Modelle")
        check(fuer("pf:7", []) == fuer("pf:7", []) and len({fuer(f"pf:{i}", []) for i in range(20)}) == 3, "Dasselbe Auto bleibt gleich, einzelne wechseln sich ab")
        check(fuer("pf:1", [], ["DE Police Van 1", "MX Police Car Europe"]) == "DE Police Van 1", "Nur ein Modell da: dieses")
        check(ti("nef", ["DE Ambulance 1 DRK White"]) is None, "Kein NEF-Modell: nichts statt eines falschen")
        check(ti("rtw", ["MX Ambulance Europe Germany", "MX Ambulance Europe"]) == "MX Ambulance Europe", "MSFS Emergency: neutrale Fassung zuerst")
        check(ti("polizei", ["Streifenwagen VW Blaulicht", "US Police Car 1"]) == "Streifenwagen VW Blaulicht", "Unbekanntes Paket: nach klaren Wörtern, heimisches vor fremdem")

        # ---- Aufstellen, Zufahren, Wegfahren
        g.evaluate(NETZ); R = g.evaluate(LAGE, TITEL)
        check(R["weitWeg"] == [], "15 km entfernt: noch nichts im MSFS")
        e = R["erstes"]
        check(len(e) == 1 and e[0]["was"] == "setzen" and e[0]["pfad"] == 0 and e[0]["licht"] == "gas" and e[0]["blau"], "RTW, der schon da ist, steht gleich mit Blaulicht dort")
        check(17 < e[0]["xy"]["y"] < 23 and abs(e[0]["xy"]["x"]) < 14, f"RTW auf der Straße vor dem Haus ({e[0]['xy']})")
        check(R["nochmal"] == [], "Steht er, kommt kein zweiter Auftrag")
        check(R["zuFrueh"] == [], "NEF noch 55 s weg: noch nicht zu sehen")
        f = R["faehrtZu"]
        check(len(f) == 1 and f[0]["pfad"] > 2 and f[0]["von"]["x"] < -150 and R["standKommt"] == "kommt" and R["standDa"] == "steht", f"NEF fährt zu, aus der Richtung, aus der es kommt ({f and f[0]['von']})")
        W = {x["id"]: x for x in R["wo"]}
        check(len(W) == 5 and R["fehlt"] == ["berg"], f"Alle fünf stehen, für die Bergrettung fehlt ein Modell ({R['fehlt']})")
        rechts = lambda x: (x["y"] < 20 and abs(x["kurs"] - 90) < 1) or (x["y"] > 20 and abs(x["kurs"] - 270) < 1) or (x["y"] > 24 and abs(x["x"] + 60) < 3)
        check(all(rechts(x) for x in W.values()), "Alle am rechten Rand in Fahrtrichtung")
        check(not any(29 < x["x"] < 61 and x["y"] < 24 for x in W.values()), "Keines auf der Brücke")
        L = list(W.values()); d = min(((a["x"] - c["x"]) ** 2 + (a["y"] - c["y"]) ** 2) ** .5 for i, a in enumerate(L) for c in L[i + 1:])
        check(d > 9.5, f"Abstand zueinander ({d:.1f} m)")
        weg = lambda x: (x["x"] ** 2 + (x["y"] - 20) ** 2) ** .5
        check(weg(W["fz:r"]) < weg(W["pf:p"]) and weg(W["fz:n"]) < weg(W["pf:p"]), "Rettungsdienst innen, Polizei außen")
        check(W["fz:k"]["titel"] == "30West Ambu Berlin", "KTW ohne Blaulicht: Fassung ohne Licht")
        w = R["weg"]
        check(len(w) == 1 and w[0]["was"] == "fahren" and w[0]["id"] == "fz:r" and w[0]["bis"]["x"] > 150 and not R["standWeg"], "RTW fährt in Richtung Krankenhaus weg")
        check([x["titel"] for x in R["zweiterVersuch"]] == ["DE Police Car Sedan"], "MSFS antwortet einmal nicht: noch einmal dasselbe Modell")
        check(R["nachFehler"] == [], "Zweimal keine Antwort: dieses Modell vorerst nicht mehr")
        check(R["ohnePosition"] == [], "Menü oder Laden (keine Position): nichts setzen, nichts entfernen")
        check([(x["id"], x["was"], x["pfad"]) for x in R["wiederDa"]] == [("fz:n", "setzen", 0)], "MSFS hat das NEF selbst entfernt (neuer Flug): steht gleich wieder da")
        check([x["id"] for x in R["wiederFrei"]] == ["pf:p"], "Nach fünf Minuten wird ein gesperrtes Modell wieder versucht")
        check(R["wegVersperrt"] == [] and [(x["was"], x["pfad"]) for x in R["wegVersperrtDa"]] == [("setzen", 0)], "Hubschrauber steht auf der Zufahrt: NEF fährt nicht hindurch, steht bei der Ankunft da")
        check([x["was"] for x in R["landetImWeg"]] == ["weg"], "Hubschrauber landet auf der Zufahrt: fahrendes NEF verschwindet")
        check(R["brUnbekannt"] == [], "Wartet abseits, Ort unbekannt: steht nicht beim Patienten")
        check(len(R["brBekannt"]) == 1 and R["brBekannt"][0]["xy"]["y"] > 300, f"Bereitstellungsraum: RTW wartet dort ({R['brBekannt'] and R['brBekannt'][0]['xy']})")
        check([x["was"] for x in R["haengt"]] == ["weg"], "Zufahrt hängt: wird im MSFS auch wirklich entfernt")
        check(R["eineLadepause"] == [] and R["nachErfolg"] == [], "MSFS lädt lange: eine Ladepause zählt einmal, nach einem Erfolg wieder von vorne")
        check(2 <= R["immerVerloren"] <= 6, f"MSFS entfernt das Fahrzeug immer wieder: Versuche werden seltener ({R['immerVerloren']} in zwei Minuten)")
        check([x["was"] for x in R["neueAdresse"]] == ["weg", "setzen"] and R["neueAdresse"][1]["xy"]["x"] < -250, "Neue Adresse: steht danach dort")
        check(len(R["pauseWeg"]) >= 3 and all(x["was"] in ("weg", "fahren") for x in R["pauseWeg"]), "Einsatz leer: alle fahren weg oder verschwinden")
        n = {x["id"]: x["xy"] for x in R["neben"]}
        ab = lambda a: ((a["x"] + 8) ** 2 + (a["y"] - 20) ** 2) ** .5
        check("pat:E1" in n and all(ab(v) >= 17.9 for i, v in n.items() if i.startswith("fz:")), "Nie in den gelandeten Hubschrauber")
        check(10 < n["pat:E1"]["y"] < 18, f"Trage vor dem Haus an der Straße ({n['pat:E1']})")

        # ---- Einsatz im Spiel: falsche Adresse, Bereitstellungsraum, Ziel gleich nach dem Losfahren
        g.evaluate("async () => { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); }"); g.wait_for_timeout(6500)
        U = g.evaluate(r"""async () => { const s = window.__lw.sim; await s.call('pilotStatus', window.__heli, 'alarmiert');
          const h = s.state.fahrzeuge[window.__heli], e = s.einsatz(h.einsatzId), nimm = () => { const u = window.__pilot.einsatzort.umfeld(); return { bo: u.bo, br: u.br, trage: u.trage }; };
          const a = { lat: e.adresse.lat, lon: e.adresse.lon }, w = { lat: e.wahr.lat, lon: e.wahr.lon }, R = { a };
          R.normal = nimm(); e.wahr.lat = a.lat + 0.02; R.falsch = nimm(); e.wahr.lat = a.lat + 0.003; R.hinterhaus = nimm(); R.w2 = e.wahr.lat; e.wahr.lat = w.lat;
          e.br = { lat: a.lat + 0.005, lon: a.lon, label: 'x' }; R.br = nimm().br; e.br = null;
          const x = Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'RTW' && !f.einsatzId), alt = { phase: x.phase, fahrt: x.fahrt, fahrtZiel: x.fahrtZiel };
          Object.assign(x, { phase: 'routing', fahrt: null, fahrtZiel: { ziel: { lat: 48.9, lon: 15.1 }, phase: 'transport', blau: true } });
          R.nach = window.__pilot.einsatzort.umfeld().nach('fz:' + x.id); Object.assign(x, alt); return R; }""")
        check(U["normal"]["trage"] and abs(U["normal"]["bo"]["lat"] - U["a"]["lat"]) < 0.006, "Richtige Adresse: Fahrzeuge beim Patienten, Trage da")
        check(U["falsch"]["bo"] == U["a"] and not U["falsch"]["trage"], "Falsche Adresse: Fahrzeuge an der gemeldeten Adresse, keine Trage")
        check(U["hinterhaus"]["trage"] and U["hinterhaus"]["bo"]["lat"] == U["w2"], "Patient ein Stück weiter: Fahrzeuge bei ihm")
        check(bool(U["br"]) and abs(U["br"]["lat"] - U["a"]["lat"] - 0.005) < 1e-6, "Rettungsdienst wartet auf die Polizei: Bereitstellungsraum bekannt")
        check(U["nach"] == {"ziel": {"lat": 48.9, "lon": 15.1}, "blau": True}, "Gleich nach dem Losfahren: Richtung Krankenhaus, mit Blaulicht")

        # ---- Cockpit-Menü
        ck = lambda: g.evaluate("() => { window.__pilot.flugsim.ms.zustand = 'verbunden'; const x = (window.__pilot.daten().cockpit || []).find((c) => c.k === 'msfsprops'); return x && { z: x.z, d: x.d, kn: x.knoepfe.map((k) => k.t) }; }")
        c = ck() or {}
        check(c.get("z") == "Modelle fehlen" and "Community-Ordner" in c["d"] and "Test: Fahrzeug fährt vor" in c["kn"], f"Cockpit-Menü ohne Modelle: sagt, was zu tun ist ({c})")
        g.evaluate("(t) => window.__pilot.propsSoll(t)", TITEL[:3]); c = ck() or {}
        check("NEF „DE Emergency Doctor 1“" in c.get("d", "") and "Kein Modell für: Feuerwehr" in c["d"], f"Cockpit-Menü mit Modellen: zeigt sie und was fehlt ({c.get('d', '')[:160]})")
        check(not logs, f"Keine Fehler auf der Seite ({logs[:2]})")
        b.close()
finally:
    srv.terminate()
print("FEHLER gesamt:", fails); sys.exit(1 if fails else 0)
