# Ohne Zusatzpaket (Paul 02.01.2027): Ein einzelnes Fahrzeug aus dem MSFS steht mit Blaulicht am Einsatzort, damit man aus dem NAH
# sieht, wohin man muss. Gibt es ein Paket, verschwindet es. Straßennetz erfunden, der MSFS wird nicht gebraucht.
# Aufruf: python3 beta128test.py <arbeitsordner> <web-build>
import subprocess, sys, time, os
from playwright.sync_api import sync_playwright
ARB, DIST = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9128", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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
MSFS24 = ["Car Bush Medic", "Van Asia Medic", "Van Europe Medic", "Truck Utility Medic", "ASO_Firetruck02", "Car Bush Firefighting", "MX Helicopter Medical"]
DE = ["DE Ambulance 1 DRK White", "DE Emergency Doctor 1", "DE Police Car Sedan", "DE Fire Truck 1"]
LAGE = r"""async ([titel, DE]) => {
  const E = window.__pilot.einsatzort, auf = []; let t = 1e6;
  const neu = () => new E.Lage((a) => auf.push(a), undefined, () => t);
  const ein = (id, art, o = {}) => ({ id, art, zustand: 'da', br: false, rest: null, blau: true, ort: __grad(0, 20), von: __grad(-3000, 20), ...o });
  const u = (o = {}) => ({ einsatz: 'E1', bo: __M, br: null, trage: true, einheiten: [], heli: { ...__grad(0, -900), amBoden: false }, tempo: 1, titel: E.ohneEigene(titel, titel), ersatz: { titel: 'Van Europe Medic', licht: 'beacon', geraten: false }, nach: () => ({ ziel: __grad(3000, 20), blau: false }), ...o });
  const takt = async (L, x) => { for (let i = 0; i < 2; i++) { t += 1000; L.takt(x); await new Promise((r) => setTimeout(r, 30)); } return auf.splice(0).map((a) => ({ id: a.id, was: a.was, titel: a.titel, blau: a.blau, licht: a.licht, pfad: a.pfad?.length ?? 0, xy: a.lat ? __xy(a) : null })); };
  const weit = (m) => ({ heli: { ...__grad(0, -m), amBoden: false } }), R = {}; let L = neu();
  R.weit = await takt(L, u(weit(15000))); R.da = await takt(L, u(weit(11000))); R.nochmal = await takt(L, u());
  R.mitAnderen = await takt(L, u({ einheiten: [ein('fz:r', 'rtw'), ein('fz:n', 'nef'), ein('pf:p', 'polizei'), ein('pf:f', 'feuerwehr')] }));
  R.pause = await takt(L, u({ tempo: 0 })); R.raffer = await takt(L, u({ tempo: 5 })); R.ohnePosition = await takt(L, u({ heli: null }));
  R.adresse = await takt(L, u({ bo: __grad(-300, 0) }));
  R.paketDa = await takt(L, u({ bo: __grad(-300, 0), titel: [...titel, ...DE], ersatz: null, einheiten: [ein('fz:r', 'rtw')] }));
  L = neu(); await takt(L, u()); R.vorbei = await takt(L, null);
  L = neu(); await takt(L, u()); R.fort = await takt(L, u(weit(21000)));
  L = neu(); await takt(L, u()); R.naechster = await takt(L, u({ einsatz: 'E2', bo: __grad(-300, 0) }));
  L = neu(); R.gelandet = await takt(L, u({ heli: { ...__grad(0, 20), amBoden: true } }));
  L = neu(); R.gross = await takt(L, u({ trage: false }));
  L = neu(); await takt(L, u()); t += 40000; L.fertig('ers:E1', 'verloren'); R.verloren = await takt(L, u());
  L = neu(); await takt(L, u()); L.gescheitert('ers:E1'); await takt(L, u()); t += 15000; L.gescheitert('ers:E1'); R.gesperrt = [...L.gesperrt]; auf.splice(0);
  const rate = { titel: [], ersatz: { titel: 'ASO_Firetruck02', licht: 'beacon', geraten: true } };
  L = neu(); R.geraten = await takt(L, u(rate)); R.geratenNoch = await takt(L, u({ ...rate, ersatz: { titel: 'ASO_Firetruck01', licht: 'beacon', geraten: true } })); R.listeSpaet = await takt(L, u()); R.listeNoch = await takt(L, u({ ersatz: { titel: 'Car Bush Medic', licht: 'beacon', geraten: false } }));
  L = neu(); { const r = () => u({ titel: ['DE Ambulance 1 DRK White'], ersatz: null, einheiten: [ein('fz:r', 'rtw')] }); await takt(L, r()); L.gescheitert('fz:r'); await takt(L, r()); t += 15000; L.gescheitert('fz:r');
    const wie = () => [L.gesperrt.size, L.abgelehnt.size]; R.ab = [wie()]; t += 400000; await takt(L, r()); R.ab.push(wie()); L.neuVersuchen(); R.ab.push(wie()); L.entsperren('DE Ambulance 1 DRK White'); R.ab.push(wie()); auf.splice(0); }
  L = neu(); R.h145 = await takt(L, u({ ersatz: { titel: 'Airbus H145 Ambulance', licht: 'gas', geraten: false } }));
  L = neu(); R.andere = await (async () => { const w = { ...u(), zeit: t, fahrende: [], andere: [{ ...u({ einsatz: 'E9', bo: __grad(-300, 0), ersatz: undefined, trage: false, einheiten: [ein('fz:x', 'rtw')] }) }] }; for (let i = 0; i < 2; i++) { t += 1000; w.zeit += 1000; L.takt(u(), w); await new Promise((r) => setTimeout(r, 30)); } return auf.splice(0).map((a) => a.id); })();
  return R; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950})
        ctx.add_init_script("(() => { localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema:'dunkel', einfuehrung:true})); })()")
        g = ctx.new_page(); g.on("pageerror", lambda e: logs.append(str(e)))
        g.goto("http://localhost:9128/?debug&seed=128"); g.wait_for_timeout(2500)
        check(g.evaluate(START), "Pilotenansicht offen")
        # ---- Welches Fahrzeug
        em = lambda tit, ohne=(), raten=False: g.evaluate("([t, o, r]) => (window.__pilot.einsatzort.ersatzModell(t, new Set(o), r) || {}).titel ?? null", [tit, list(ohne), raten])
        check(em(MSFS24) == "Van Europe Medic", "MSFS 2024: der europäische Rettungswagen zuerst")
        check(em(MSFS24, ["Van Europe Medic"]) == "Van Asia Medic" and em(["Car Bush Medic", "ASO_Firetruck02"]) == "Car Bush Medic", "Geht einer nicht: der nächste, Rettung vor Feuerwehr")
        check(em(["Microsoft_Van_EUR_Medic"]) == "Microsoft_Van_EUR_Medic", "auch mit dem neuen Namen")
        check(em(["ASO_Firetruck02", "Car Bush Firefighting"]) == "ASO_Firetruck02", "Kein Rettungsfahrzeug: das Löschfahrzeug vom Flughafen")
        check(em([]) is None and em([], (), True) == "ASO_Firetruck02" and em([], ["ASO_Firetruck02"], True) == "ASO_Firetruck01" and em([], ["ASO_Firetruck02", "ASO_Firetruck01"], True) is None, "MSFS 2020 (meldet nichts): bekannte Löschfahrzeuge der Reihe nach")
        check(em(MSFS24 + DE) is None and em(MSFS24 + ["30West Ambu Berlin lights"]) is None, "Gibt es einen richtigen RTW: kein Ersatz")
        check(em(MSFS24 + ["Airbus H145 Ambulance"]) == "Airbus H145 Ambulance" and em(["Airbus H145 Ambulance", DE[0]]) is None, "H145 ohne Paket: ihr Rettungswagen ist das eine Fahrzeug")
        check(em(["MX Helicopter Medical", "MX Paramedic"]) is None, "Kein Hubschrauber, keine Person")
        alle = g.evaluate("(t) => ['rtw', 'ktw', 'nef', 'bel', 'polizei', 'feuerwehr', 'berg'].map((a) => window.__pilot.einsatzort.modellFuer(a, window.__pilot.einsatzort.ohneEigene(t, t)))", MSFS24)
        check(alle == [None] * 7, f"Ohne Paket fährt sonst niemand ({alle})")
        # ---- Aufstellen
        g.evaluate(NETZ); R = g.evaluate(LAGE, [MSFS24, DE]); d = R["da"]
        check(R["weit"] == [], "15 km entfernt: noch nichts")
        check(len(d) == 1 and d[0]["id"] == "ers:E1" and d[0]["titel"] == "Van Europe Medic" and d[0]["blau"] and d[0]["licht"] == "beacon" and d[0]["pfad"] == 0, f"Ab 12 km: genau eines, mit Blaulicht, auch wenn noch niemand dort ist ({d})")
        check(17 < d[0]["xy"]["y"] < 23 and abs(d[0]["xy"]["x"]) < 14, f"Auf der Straße vor dem Haus ({d[0]['xy']})")
        for k, w in (("nochmal", "Steht es, kommt kein zweiter Auftrag"), ("mitAnderen", "RTW, NEF, Polizei, Feuerwehr dort: bleibt bei dem einen"), ("raffer", "Zeitraffer: bleibt"), ("ohnePosition", "keine Position: bleibt")): check([x for x in R[k] if x['was'] != 'pause'] == [], f"{w} ({R[k]})")
        check([x["was"] for x in R["pause"]] == ["pause"], "Pause: bleibt")
        check([(x["was"], x["id"]) for x in R["adresse"] if x["was"] != "pause"] == [("weg", "ers:E1"), ("setzen", "ers:E1")] and R["adresse"][-1]["xy"]["x"] < -250, "Neue Adresse: steht danach dort")
        check([(x["was"], x["id"]) for x in R["paketDa"]] == [("weg", "ers:E1"), ("setzen", "fz:r")], f"Paket da: Ersatz weg, der richtige RTW steht dort ({R['paketDa']})")
        check([(x["was"], x["id"]) for x in R["vorbei"]] == [("weg", "ers:E1")] and [x["was"] for x in R["fort"]] == ["weg"], "Einsatz vorbei oder weit weg: verschwindet")
        check([(x["was"], x["id"]) for x in R["naechster"]] == [("weg", "ers:E1"), ("setzen", "ers:E2")], "Nächster Einsatz: steht dort")
        x = R["gelandet"][0]["xy"]; check((x["x"] ** 2 + (x["y"] - 20) ** 2) ** .5 > 17.9, "Nie in den gelandeten Hubschrauber")
        check(len(R["gross"]) == 1 and len(R["verloren"]) == 1, "Auch beim Großeinsatz; vom MSFS entfernt: steht wieder da")
        check(R["gesperrt"] == ["Van Europe Medic"], "Zweimal nicht gesetzt: gesperrt, dann kommt das nächste")
        check(len(R["geraten"]) == 1 and R["geratenNoch"] == [] and [x["titel"] for x in R["listeSpaet"]] == [None, "Van Europe Medic"] and R["listeNoch"] == [], f"Liste kommt spät: einmal tauschen, sonst nie ({R['listeSpaet']})")
        check(R["ab"] == [[1, 1], [0, 1], [0, 1], [0, 0]], f"Paketmodell klappt nie: Ersatz bleibt auch während der neuen Versuche ({R['ab']})")
        check(em(DE[:1], [], True) is None and g.evaluate("(t) => window.__pilot.einsatzort.ersatzModell(t, new Set(), true, new Set(t)).titel", DE[:1]) == "ASO_Firetruck02", "… und im MSFS 2020 steht dann das Löschfahrzeug")
        check(R["h145"][0]["licht"] == "gas" and R["h145"][0]["blau"], "Rettungswagen der H145: Blaulicht über seinen eigenen Weg")
        mf = lambda tit: (g.evaluate("(t) => window.__pilot.einsatzort.modellFuer('feuerwehr', window.__pilot.einsatzort.ohneEigene(t, t))", tit) or {}).get("titel")
        check(mf(["ASO_Firetruck02", "30West Ambu Berlin lights"]) == "ASO_Firetruck02" and mf(["ASO_Firetruck02"]) is None, "Paket ohne Feuerwehr: wie bisher das Löschfahrzeug vom Flughafen")
        check(em(["ASO_Ambulance01"]) == "ASO_Ambulance01" and g.evaluate("() => window.__pilot.einsatzort.modellFuer('rtw', ['ASO_Ambulance01'])") is None, "Rettungswagen des MSFS selbst: nur als Ersatz, keine Endlosschleife")
        check(g.evaluate("(t) => window.__pilot.einsatzort.ohneEigene(t, ['Van Europe Medic', 'ASO_Firetruck02'])", ["DE Ambulance 1 DRK White", "ASO_Firetruck02"]) == ["DE Ambulance 1 DRK White"], "Paket nur im Ordner: kein Löschfahrzeug vom Flughafen daneben")
        check(R["andere"] == ["ers:E1"], f"Andere Einsätze: kein Ersatz ({R['andere']})")
        # ---- Im Spiel
        g.evaluate("async () => { await window.__lw.sim.call('pilotTestEinsatz', window.__heli, 'normal'); }"); g.wait_for_timeout(6500)
        g.evaluate("async () => { await window.__lw.sim.call('pilotStatus', window.__heli, 'alarmiert'); }")
        E = lambda vor, tit, sim, ordner=[]: g.evaluate("([vor, t, s, o]) => { const m = window.__pilot.msfsProps; Object.assign(m, { gesucht: true, gesuchtUm: Date.now(), erstesSuchen: Date.now() - vor, titel: [...t, ...o], ordner: o, simulator: s ? t : [] }); const u = window.__pilot.einsatzort.umfeld(); return u && (u.ersatz || {}).titel || null; }", [vor, tit, sim, ordner])
        check(E(1000, [], False) is None, "MSFS hat noch nichts gemeldet: warten"); check(E(1000, MSFS24, True) == "Van Europe Medic", "Liste da: gleich"); check(E(21000, [], False) == "ASO_Firetruck02", "20 s keine Liste: bekannte Titel")
        check(g.evaluate("() => window.__pilot.einsatzort.umfeld().titel") == [] and E(1000, MSFS24, True) and g.evaluate("() => window.__pilot.einsatzort.umfeld().titel.some((t) => t.startsWith('ASO_'))") is False, "Im Spiel: ohne Paket kein Löschfahrzeug für die Feuerwehr")
        check(E(21000, DE, True) is None, "Paket da: nichts"); check(E(21000, MSFS24, True, DE) == "Van Europe Medic", "Paket liegt im Ordner, der MSFS kennt es noch nicht: Ersatz steht trotzdem")
        E(21000, MSFS24, True)
        c = g.evaluate("() => { window.__pilot.flugsim.ms.zustand = 'verbunden'; const x = window.__pilot.daten().cockpit.find((c) => c.k === 'msfsprops'); return [x.z, x.d]; }")
        check(c[0] == "Paket fehlt" and "nur ein einzelnes Fahrzeug" in c[1] and "„Van Europe Medic“" in c[1], f"Cockpit-Menü erklärt es ({c})")
        g.evaluate("() => { const L = window.__pilot.msfsLage, m = window.__pilot.msfsProps; Object.assign(m, { titel: [], simulator: [], ordner: [] }); ['ASO_Firetruck01', 'ASO_Firetruck02'].forEach((t) => L.gesperrt.add(t)); }")
        d = g.evaluate("() => window.__pilot.daten().cockpit.find((c) => c.k === 'msfsprops').d"); check("einzelnes Fahrzeug" not in d and "Zusatzpaket" in d, f"Hat der MSFS gar keines, wird auch keines versprochen ({d[:120]})")
        check(not logs, f"Keine Fehler auf der Seite ({logs[:2]})")
        b.close()
finally:
    srv.terminate()
print("FEHLER gesamt:", fails); sys.exit(1 if fails else 0)
