# Beta 126 (Paul 02.01.2027): Fahrzeuge fahren im MSFS ihre ganze Strecke aus dem Spiel, auch die anderer Einsätze und die nur vorbeifahren.
# Höchstens zwölf zugleich, Blaulicht wie im Spiel, durch den Hubschrauber durch, aber nie auf ihm parken. Mitspieler bekommen die Strecke auch.
# Das Straßennetz ist erfunden, der MSFS wird nicht gebraucht: geprüft wird, welche Aufträge an ihn gingen.
# Aufruf: python3 beta126test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
ARB, DIST = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9126", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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

# Spielzeit und echte Zeit laufen gleich; eine Strecke geht auf der Straße (y = 20) von x0 nach x1 mit v m/s
LAGE = r"""async (titel) => {
  const E = window.__pilot.einsatzort; const R = {};
  let Z0 = 1e12; let t = 1e6; const zeit = () => Z0 + t;
  const kx = 111320 * Math.cos(__M.lat * Math.PI / 180), p = (x, y) => { const g = __grad(x, y); return [g.lon, g.lat]; };
  const fahrt = (x0, x1, v = 20, y = 20) => { const c = [], T = [], n = Math.round(Math.abs(x1 - x0) / 30), r = Math.sign(x1 - x0); for (let i = 0; i <= n; i++) { c.push(p(x0 + r * i * 30, y)); T.push(i * 30 / v); } return { coords: c, times: T, start: zeit(), dauer: T.at(-1) }; };
  const wo = (f) => { const el = (zeit() - f.start) / 1000; let i = 1; while (i < f.times.length - 1 && f.times[i] < el) i++; const k = Math.min(1, Math.max(0, (el - f.times[i - 1]) / (f.times[i] - f.times[i - 1]))); return { lat: f.coords[i - 1][1] + k * (f.coords[i][1] - f.coords[i - 1][1]), lon: f.coords[i - 1][0] + k * (f.coords[i][0] - f.coords[i - 1][0]) }; };
  const ein = (id, art, f, o = {}) => ({ id, art, zustand: f ? 'kommt' : 'da', br: false, rest: f ? (f.start - zeit()) / 1000 + f.dauer : null, fahrt: f, blau: true, ort: f ? wo(f) : __grad(0, 20), von: __grad(-3000, 20), ...o });
  const luft = { ...__grad(0, -900), amBoden: false };
  const u = (einheiten, o = {}) => ({ einsatz: 'E1', bo: __M, br: null, trage: false, einheiten, heli: luft, tempo: 1, titel, nach: () => ({ ziel: null, blau: false }), ...o });
  const neu = () => { const auf = []; const L = new E.Lage((a) => auf.push(a), undefined, () => t); return { L, auf,
    async takt(mein, w = {}, n = 1) { for (let i = 0; i < n + 1; i++) { t += i ? 1000 : 0; const m = typeof mein === 'function' ? mein() : mein, ww = typeof w === 'function' ? w() : w; L.takt(m, { heli: luft, tempo: 1, titel, nach: () => null, zeit: zeit(), andere: [], fahrende: [], ...ww }); await new Promise((r) => setTimeout(r, 15)); }
      return auf.splice(0).map((a) => ({ ...a, n: a.pfad?.length ?? 0, von: a.pfad?.length ? __xy({ lat: a.pfad[0][0], lon: a.pfad[0][1] }) : null, bis: a.pfad?.length ? __xy({ lat: a.pfad.at(-1)[0], lon: a.pfad.at(-1)[1] }) : null, dauer: a.zeiten?.at(-1), steigt: (a.zeiten ?? []).every((x, i, l) => !i || x >= l[i - 1]), sprung: Math.max(0, ...(a.pfad ?? []).slice(1).map((q, i) => { const A = __xy({ lat: q[0], lon: q[1] }), B = __xy({ lat: a.pfad[i][0], lon: a.pfad[i][1] }); return Math.hypot(A.x - B.x, A.y - B.y); })), pfad: (a.pfad ?? []).map((q) => __xy({ lat: q[0], lon: q[1] })) })); } }; };
  // 1) eigener Einsatz: RTW ist 3 km weit weg und fährt die ganze Strecke
  const A = neu(), f1 = fahrt(-3000, 0);
  R.ganz = await A.takt(() => u([ein('fz:r', 'rtw', f1)]));
  R.ganzNochmal = await A.takt(() => u([ein('fz:r', 'rtw', f1)]), {}, 10);
  R.licht = await A.takt(() => u([ein('fz:r', 'rtw', f1, { blau: false })]));
  const f1b = { ...fahrt(-2800, 0), start: f1.start }; R.umweg = await A.takt(() => u([ein('fz:r', 'rtw', f1b, { blau: false })]));
  const steht = zeit(), vorPause = t; R.pause = await A.takt(() => u([ein('fz:r', 'rtw', f1b, { blau: false })], { tempo: 0 }), { tempo: 0, zeit: steht }, 300); Z0 -= t - vorPause; R.weiter = await A.takt(() => u([ein('fz:r', 'rtw', f1b, { blau: false })]));
  // zu weit weg, Zeitraffer
  const B = neu(); R.weit = await B.takt(() => u([ein('fz:r', 'rtw', fahrt(-9000, 0))])); R.raffer = await B.takt(() => u([ein('fz:r', 'rtw', fahrt(-3000, 0))], { tempo: 5 }), { tempo: 5 });
  // 2) Hubschrauber am Boden auf der Zufahrt: durch; auf dem Parkplatz: anderer Platz
  const C = neu(), f2 = fahrt(-2000, 0), strasse = { ...__grad(-200, 20), amBoden: true };
  R.durch = await C.takt(() => u([ein('fz:r', 'rtw', f2)], { heli: strasse }), { heli: strasse });
  const pl = { lat: C.L.stand.get('fz:r').lat, lon: C.L.stand.get('fz:r').lon, amBoden: true }; R.platz1 = __xy(pl);
  R.ausweichen = await C.takt(() => u([ein('fz:r', 'rtw', f2)], { heli: pl }), { heli: pl }); R.platz2 = __xy(C.L.stand.get('fz:r'));
  R.bleibtDabei = await C.takt(() => u([ein('fz:r', 'rtw', f2)], { heli: pl }), { heli: pl }, 5);
  // 3) Wegfahren: erst wird die Strecke gerechnet, dann geht es los
  const D = neu(); await D.takt(u([ein('fz:r', 'rtw', null)]));
  R.rechnet = await D.takt(u([]), { fahrende: [ein('fz:r', 'rtw', null)] }); const f3 = fahrt(0, 4000);
  R.transport = await D.takt(u([]), () => ({ fahrende: [ein('fz:r', 'rtw', f3)] })); R.transportStand = D.L.stand.get('fz:r').z;
  t += 20000; D.L.fertig('fz:r', 'da'); R.spaeteMeldung = D.L.stand.get('fz:r').z;
  // unterwegs umgedreht: neuer Einsatz am selben Ort
  const f4 = fahrt(600, 0); R.zurueck = await D.takt(() => u([ein('fz:r', 'rtw', f4)])); R.zurueckStand = D.L.stand.get('fz:r').z;
  // 4) ohne eigenen Einsatz: andere Einsätze und Vorbeifahrende
  const F = neu(), f5 = fahrt(-1500, 0, 15), f6 = fahrt(2000, -2000, 15);
  const andere = () => ({ andere: [u([ein('pf:p', 'polizei', f5), ein('fz:d', 'nef', null)], { einsatz: 'E2' })], fahrende: [ein('pf:p', 'polizei', f5), ein('fz:v', 'ktw', f6, { blau: false })] });
  R.andere = await F.takt(null, andere); R.andereStand = [...F.L.stand].map(([id, s]) => [id, s.z]);
  R.ruhig = await F.takt(null, andere, 20);
  R.keinePosition = await F.takt(null, { heli: null });
  const fern = { ...__grad(0, -15000), amBoden: false }; R.weggeflogen = await F.takt(null, () => ({ ...andere(), heli: fern }));
  // 5) höchstens zwölf, die nächsten zuerst; der eigene Einsatz geht vor
  const G = neu(), viele = Array.from({ length: 20 }, (_, i) => [`fz:x${i}`, fahrt(-4500 + i * 200, 4000)]);
  const alle = () => ({ fahrende: viele.map(([id, f]) => ein(id, 'rtw', f)) });
  await G.takt(null, alle); R.zwoelf = [...G.L.stand.keys()];
  const f7 = fahrt(-4000, 0); R.vorrang = await G.takt(() => u([ein('fz:n', 'nef', f7)]), alle); R.nachVorrang = [G.L.stand.size, G.L.stand.has('fz:n')];
  R.bleibtVoll = (await G.takt(() => u([ein('fz:n', 'nef', f7)]), alle, 5)).length;
  // 6) Modell mit eigener Fassung ohne Blaulicht: neue Strecke ohne Licht
  const H = neu(), f8 = fahrt(-3000, 3000), b30 = ['30West Ambu Berlin', '30West Ambu Berlin lights'];
  await H.takt(null, () => ({ titel: b30, fahrende: [ein('fz:k', 'ktw', f8)] })); R.fassung = await H.takt(null, () => ({ titel: b30, fahrende: [ein('fz:k', 'ktw', f8, { blau: false })] }), 3);
  // 7) hängt es unterwegs, kommt es nicht zu früh an
  const K = neu(), f9 = fahrt(-3000, 0); await K.takt(() => u([ein('fz:r', 'rtw', f9)])); K.L.fertig('fz:r', 'verloren'); R.haengt = await K.takt(() => u([ein('fz:r', 'rtw', f9)]), {}, 3);
  // 8) Einsatz im Wald (keine Straße) und Patient weit neben der gemeldeten Adresse: fährt bis ans Ende der Strecke
  const ziel = async (bo) => { const X = neu(), f = fahrt(-3000, 0); const r = await X.takt(() => u([ein('fz:r', 'rtw', f)], { bo }), {}, 3); X.L.fertig('fz:r', 'da'); t += 150000; const nach = await X.takt(() => u([ein('fz:r', 'rtw', null)], { bo }), {}, 3); return { r, nach, steht: __xy(X.L.stand.get('fz:r')), z: X.L.stand.get('fz:r').z }; };
  R.wald = await ziel(__grad(0, -400)); R.daneben = await ziel(__grad(-60, 480));
  // schon sichtbar unterwegs, wird dann zum eigenen Einsatz neben der Adresse
  const M8 = neu(), f10 = fahrt(-3000, 0); await M8.takt(null, () => ({ fahrende: [ein('fz:r', 'rtw', f10)] })); R.wirdEigen = await M8.takt(() => u([ein('fz:r', 'rtw', f10)], { bo: __grad(-60, 480) }), {}, 3);
  // 9) Spielstand geladen: alles neu hinstellen
  const N9 = neu(), f11 = fahrt(-3000, 3000); await N9.takt(null, () => ({ fahrende: [ein('fz:r', 'rtw', f11)] })); R.geladen = await N9.takt(null, () => ({ zeit: zeit() + 7200000, fahrende: [ein('fz:r', 'rtw', { ...f11, start: f11.start + 7200000 })] }), 0);
  // Verbindung 40 s weg: die Spielzeit springt, die Strecke kommt neu
  const Q9 = neu(), f13 = fahrt(-3000, 3000), q = () => ({ fahrende: [ein('fz:r', 'rtw', f13)] }); await Q9.takt(null, q); let fest = zeit(); await Q9.takt(null, () => ({ ...q(), zeit: fest, tempo: 0 }), 40); R.luecke = await Q9.takt(null, q, 3);
  // zwei Strecken, die 100 m auseinander enden: beide kommen
  const Z9 = neu(), f14 = fahrt(-3000, 0), f15 = fahrt(-2000, -100); await Z9.takt(() => u([ein('fz:r', 'rtw', f14), ein('pf:p', 'polizei', f15)], { bo: __grad(-60, 480) }), {}, 4); R.zwei = [...Z9.L.stand.keys()];
  // 10) Wegfahren an geparkten Fahrzeugen vorbei
  const P10 = neu(), dort = ['fz:a', 'fz:b', 'fz:c'].map((id) => ein(id, 'rtw', null)); await P10.takt(u(dort)); const xs = dort.map((x) => ({ id: x.id, ...__xy(P10.L.stand.get(x.id)) })).sort((a, b) => a.x - b.x), f12 = fahrt(0, 3000, 12);
  R.parkend = xs; R.vorbei = (await P10.takt(u(dort.filter((x) => x.id !== xs[0].id)), () => ({ fahrende: [ein(xs[0].id, 'rtw', f12)] })))[0];
  // 11) Halt an der Schranke
  const sch = { coords: [p(0, 20), p(50, 20), p(50, 20), p(100, 20)], times: [0, 5, 65, 70], start: zeit(), dauer: 70 }, mm = (q) => __xy(q);
  R.schranke = E.abJetzt(sch, zeit(), mm); R.imHalt = E.abJetzt(sch, zeit() + 20000, mm);
  return R; }"""

# Mitspieler: die Strecke der Polizei kommt einmal an und bleibt, solange sie fährt
SPIEGEL = r"""async () => { const S = await window.__pilot.einsatzort.spiegel(), s = window.__lw.sim, B = new S.DeltaBauer(); B.merken();
  const F = { coords: [[15.6, 48.2], [15.61, 48.2]], times: [0, 60], start: s.state.zeit, dauer: 60 }, vorher = s.state.partnerFz;
  const u = { id: 'T1', art: 'pol', name: 'x', einsatzId: 'keiner', phase: 'anfahrt', phaseEnde: null, lat: 48.2, lon: 15.6, heim: { lat: 48.2, lon: 15.6 }, blaulicht: true, fahrt: F };
  const R = {}, kopie = (x) => JSON.parse(JSON.stringify(x));
  const host = (pf) => { s.state.partnerFz = pf; return kopie(B.bauen()); };
  const d1 = host([u]), d2 = host([{ ...u, lon: 15.605 }]), d3 = host([{ ...u, lon: 15.61, phase: 'vorOrt', fahrt: null }]);
  const F2 = { ...F, start: F.start + 5000 }, d4 = host([{ ...u, fahrt: F2 }]);
  R.einmal = [!!d1.partnerFahrt, !!d2.partnerFz && !d2.partnerFahrt, !!d4.partnerFahrt];
  s.state.partnerFz = []; const gast = (d) => { S.deltaAnwenden({ ...kopie({ ...d, fz: undefined, pos: undefined, fzIds: undefined, ein: undefined, einIds: undefined }) }); return s.state.partnerFz[0]; };
  const a = gast(d1); R.da = a.fahrt?.dauer; R.sauber = !('fahrtNr' in a); R.bleibt = gast(d2).fahrt?.dauer; R.lon = s.state.partnerFz[0].lon; R.ende = gast(d3).fahrt; R.neu = gast(d4).fahrt?.start === F2.start;
  s.state.partnerFz = vorher;
  // der Host sagt, wie schnell das Spiel läuft; ist er weg, steht es
  const mp = window.__lw.mp, alt = mp.status, tempo = () => window.__pilot.einsatzort.welt().tempo;
  mp.status = { ...alt, rolle: 'client', hostDa: true, verbunden: true }; S.deltaAnwenden({ ...kopie({ ...d4, fz: undefined, pos: undefined, fzIds: undefined, ein: undefined, einIds: undefined }), wirkTempo: 1, tempo: 10 }); R.tempo = [tempo()];
  mp.status = { ...mp.status, hostDa: false }; R.tempo.push(tempo()); mp.status = alt; s.state.partnerFz = vorher;
  // Einsatz vorbei, die Feuerwehr bleibt noch
  const h = s.state.fahrzeuge[window.__heli]; await s.call('pilotTestEinsatz', h.id, 'normal'); for (let i = 0; i < 80 && !h.einsatzId; i++) await new Promise((r) => setTimeout(r, 100));
  const e = s.einsatz(h.einsatzId), z = e.zustand; s.state.partnerFz = [{ ...u, id: 'FW', art: 'fw', einsatzId: e.id, phase: 'vorOrt', fahrt: null, lat: e.wahr.lat, lon: e.wahr.lon }];
  e.zustand = 'abgeschlossen'; const uu = window.__pilot.einsatzort.umfeld(); R.fw = uu && [uu.trage, uu.einheiten.filter((x) => x.id === 'pf:FW').length]; e.zustand = z; s.state.partnerFz = vorher; return R; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950})
        ctx.add_init_script("(() => { localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema:'dunkel', einfuehrung:true})); })()")
        g = ctx.new_page(); g.on("pageerror", lambda e: logs.append(str(e)))
        g.goto("http://localhost:9126/?debug&seed=126"); g.wait_for_timeout(2500)
        check(g.evaluate(START), "Pilotenansicht offen")
        g.evaluate(NETZ); R = g.evaluate(LAGE, TITEL)
        kurz = lambda l: [(x["was"], x.get("id"), x["n"]) for x in l]
        e = R["ganz"]
        check(len(e) == 1 and e[0]["was"] == "setzen" and -3000 <= e[0]["von"]["x"] < -2950, f"RTW 3 km entfernt: erscheint dort, wo er auf der Karte ist ({kurz(e)})")
        check(e[0]["steigt"] and 140 < e[0]["dauer"] < 175 and abs(e[0]["bis"]["y"] - 20) < 4 and abs(e[0]["bis"]["x"]) < 40, f"Kommt etwa zur selben Zeit an wie im Spiel: 150 s, hier {e[0]['dauer']} s")
        check(e[0]["sprung"] < 45 and all(17 <= q["y"] <= 20.1 for q in e[0]["pfad"] if q["x"] < -60), f"Strecke ohne Lücke, auf der rechten Spur (größter Abstand {e[0]['sprung']:.0f} m, y {sorted({round(q['y'], 1) for q in e[0]['pfad']})})")
        check(R["ganzNochmal"] == [], "Unterwegs kein weiterer Auftrag")
        check([(x["was"], x["blau"]) for x in R["licht"]] == [("licht", False)], "Sondersignal aus: Blaulicht geht im Fahren aus")
        w = R["umweg"]; check(len(w) == 1 and w[0]["was"] == "fahren" and len(w[0]["halt"]) == 3 and w[0]["n"] > 50, f"Neue Strecke im Spiel: fährt auf ihr weiter und hält am Parkplatz ({kurz(w)})")
        check([x["was"] for x in R["pause"]] == ["pause"] and [(x["was"], x["an"]) for x in R["weiter"] if x["was"] == "pause"] == [("pause", False)] and not any(x["was"] == "weg" for x in R["weiter"]), f"Spielpause: hält an, auch nach fünf Minuten noch da ({kurz(R['weiter'])})")
        check(R["weit"] == [] and R["raffer"] == [], "9 km entfernt oder Zeitraffer: niemand fährt")
        check(len(R["durch"]) == 1 and R["durch"][0]["n"] > 30, "Hubschrauber steht auf der Straße: RTW fährt durch ihn hindurch")
        ab = ((R["platz1"]["x"] - R["platz2"]["x"]) ** 2 + (R["platz1"]["y"] - R["platz2"]["y"]) ** 2) ** .5
        check([x["was"] for x in R["ausweichen"]] == ["fahren"] and ab >= 17.9 and R["bleibtDabei"] == [], f"Hubschrauber landet auf seinem Parkplatz: nimmt einen anderen ({ab:.0f} m weiter)")
        check(R["rechnet"] == [], "Abfahrt: wartet kurz, bis das Spiel die Strecke hat")
        w = R["transport"]; check(len(w) == 1 and w[0]["was"] == "fahren" and not w[0].get("halt") and w[0]["bis"]["x"] > 3900 and w[0]["sprung"] < 45 and R["transportStand"] == "faehrt", f"Transport: fährt die Strecke zum Krankenhaus ({kurz(w)})")
        check(R["spaeteMeldung"] == "faehrt", "Eine verspätete Meldung „angekommen“ bringt nichts durcheinander")
        w = R["zurueck"]; check([x["was"] for x in w] == ["fahren"] and len(w[0]["halt"]) == 3 and R["zurueckStand"] == "kommt", f"Kommt unterwegs zurück: dasselbe Fahrzeug, kein zweites ({kurz(w)})")
        S = dict(R["andereStand"])
        check(S == {"pf:p": "kommt", "fz:d": "steht", "fz:v": "faehrt"} and len(R["andere"]) == 3, f"Ohne eigenen Einsatz: andere Einsätze und Vorbeifahrende sind zu sehen ({S})")
        check(R["ruhig"] == [], f"Zwanzig Sekunden lang kein unnötiger Auftrag ({kurz(R['ruhig'])})")
        check(R["keinePosition"] == [], "Menü oder Laden: alles bleibt")
        check(sorted(x["id"] for x in R["weggeflogen"] if x["was"] == "weg") == ["fz:d", "fz:v", "pf:p"], f"Weggeflogen: alles wieder entfernt ({kurz(R['weggeflogen'])})")
        check(len(R["zwoelf"]) == 12 and "fz:x0" not in R["zwoelf"] and "fz:x19" in R["zwoelf"], f"Höchstens zwölf fahren, die nächsten ({len(R['zwoelf'])})")
        check(R["nachVorrang"] == [12, True] and sorted(x["was"] for x in R["vorrang"]) == ["setzen", "weg"] and R["bleibtVoll"] == 0, "Der eigene Einsatz geht vor")
        w = R["fassung"]; check([(x["was"], x.get("titel")) for x in w] == [("setzen", "30West Ambu Berlin")] and w[0]["n"] > 50, f"Modell mit eigener Fassung: fährt ohne Blaulicht weiter ({kurz(w)})")
        check([x["was"] for x in R["haengt"]] in ([], ["setzen"]) and all(x["n"] > 30 for x in R["haengt"]), f"Unterwegs verloren: steht nicht zu früh am Einsatzort ({kurz(R['haengt'])})")

        for k, n in (("wald", "Einsatz im Wald"), ("daneben", "Patient weit neben der Adresse")):
            w = R[k]; check(len(w["r"]) == 1 and w["r"][0]["n"] > 50 and w["nach"] == [] and w["z"] == "steht" and abs(w["steht"]["x"]) < 60 and abs(w["steht"]["y"] - 20) < 8, f"{n}: fährt die ganze Strecke und steht dort, wo sie endet ({w['steht']}, {kurz(w['r'])}, {kurz(w['nach'])})")
        check([x["was"] for x in R["wirdEigen"]] == ["fahren"] and R["wirdEigen"][0].get("halt"), f"Vorbeifahrender wird eigener Einsatz: fährt weiter, verschwindet nicht ({kurz(R['wirdEigen'])})")
        check([x["was"] for x in R["geladen"]] == ["weg", "setzen"], f"Spielstand geladen: neu hingestellt ({kurz(R['geladen'])})")
        check([x["was"] for x in R["luecke"]] == ["pause", "fahren"], f"Verbindung kurz weg: Strecke kommt neu, damit es aufholt ({kurz(R['luecke'])})")
        check(R["zwei"] == ["fz:r", "pf:p"], f"Strecken enden an verschiedenen Stellen: beide fahren ({R['zwei']})")
        def nah(pf, q): return min(((a["x"] + (b["x"] - a["x"]) * i / 10 - q["x"]) ** 2 + (a["y"] + (b["y"] - a["y"]) * i / 10 - q["y"]) ** 2) ** .5 for a, b in zip(pf, pf[1:]) for i in range(11))
        ab = [round(nah(R["vorbei"]["pfad"], q), 1) for q in R["parkend"][1:]]
        check(all(x >= 2.3 for x in ab), f"Abfahrt: nicht durch die anderen geparkten Fahrzeuge (Abstand {ab} m)")
        s = R["schranke"]; check([round(x) for x in s["t"]] == [0, 5, 65, 70] and len(s["l"]) == 4, f"Halt an der Schranke: erst hinfahren, dann warten ({s['t']})")
        s = R["imHalt"]; check(s["t"][0] == 0 and [round(x) for x in s["t"]] == [0, 45, 50], f"Mitten im Halt: bleibt stehen ({s['t']})")

        M = g.evaluate(SPIEGEL)
        check(M["einmal"] == [True, True, True] and M["da"] == 60 and M["bleibt"] == 60 and M["lon"] == 15.605, f"Mitspieler: Strecke der Polizei kommt einmal an und bleibt ({M})")
        check(M["tempo"] == [1, 0], f"Mitspieler: Tempo vom Host, ohne Host steht alles ({M['tempo']})")
        check(M["fw"] == [False, 1], f"Einsatz abgeschlossen: Feuerwehr bleibt stehen, Trage weg ({M['fw']})")
        check(M["ende"] is None and M["neu"] and M["sauber"], "Angekommen: Strecke weg, neue Fahrt: neue Strecke")
        W = g.evaluate("() => { const w = window.__pilot.einsatzort.welt(); return w && { heli: w.heli, n: w.fahrende.length + w.andere.length }; }")
        check(W == {"heli": None, "n": 0}, f"Ohne Flugsimulator wird nichts gerechnet ({W})")
        check(not logs, f"Keine Fehler auf der Seite ({logs[:2]})")
        b.close()
finally:
    srv.terminate()
print("FEHLER gesamt:", fails); sys.exit(1 if fails else 0)
