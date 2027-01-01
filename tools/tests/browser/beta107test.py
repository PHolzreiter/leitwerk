# Spielertest 30.12.2026, Paket 2, Gruppe Einsatzablauf: Fahrzeuge, Patienten, Freigabe, Endgrund
#  E2-3 Sichern während der Streckenberechnung · E2-5 zu spät beim Großeinsatz · E2-6 „Frei auf Wache“ beim Krankentransport ·
#  E2-8 umbuchen während der Fahrt · E2-11 Nachfrage-Anruf hört auf · E2-12 Nachforderung wird vorgeschlagen · E2-13 Hubschrauber abgemeldet ·
#  E3-6 Pilot mit Patient an Bord · K1-4, F2-4, F2-9 Rückfrage beim Freigeben, Stornieren und Schließen · F2-1 Defekt · F2-6 Tod am Treffpunkt ·
#  L4-4 umstationiert · L4-5 gelöscht · L5-11, L5-12, L5-23 Endgrund
# Aufruf: python3 beta107test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9031", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); sys.stdout.reconfigure(line_buffering=True); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

HELFER = r"""() => { const s = window.__lw.sim, T = window.__t = {};
  const km = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * 0.66) * 111;
  // keine zufälligen Defekte beim Ausrücken
  const zufall = Math.random.bind(Math); Math.random = () => Math.max(0.005, zufall());
  T.km = km; T.zeit = () => Date.now();
  // hängt etwas, nach 45 Sekunden aufgeben (Schlafpausen des Rechners zählen nicht)
  T.uhr = () => { let rest = 45000, v = performance.now(); return () => { const n = performance.now(); rest -= Math.min(1000, n - v); v = n; return rest > 0; }; };
  T.schritt = async (min, bis) => { const uhr = T.uhr(); for (let i = 0; i < min * 4 && uhr(); i++) { if (bis && bis()) return true;
      s.state.zeit += 15000; const t = s.state.zeit;
      for (const fz of Object.values(s.state.fahrzeuge)) if (fz.einsatzId) s.updateVehicle(fz, t);
      s.partnerTick(t); s.gsTick(t); s.checkKhAnfragen(t); s.lageTick(t); s.funkTick(t);
      await new Promise((r) => setTimeout(r, 0));
      for (let k = 0; k < 300 && (s.routingBusy.size || (s.state.partnerFz || []).some((u) => u.phase === 'routing')); k++) await new Promise((r) => setTimeout(r, 5)); } return bis ? !!bis() : true; };
  T.adr = (e, kmN = 0) => ({ lat: e.wahr.lat + kmN / 111, lon: e.wahr.lon, label: kmN ? 'Falsch ' + kmN : e.wahr.adresse });
  T.neu = async (fall, v, kmN = 0) => { T.heim(); const e = await s.generiereFall(fall, v); if (e.anruf) e.anruf.status = 'beendet';
    e.meldung.adresseFalsch = kmN > 0; e.wahr.fehleinsatz = null; e.wahr.partner = undefined; e.boSicher = s.state.zeit;
    s.aktualisiere(e.id, { adresse: T.adr(e, kmN), code: e.wahr.code }); return e; };
  // ruhige Lage: keine Zufallsereignisse, Notarzt nur auf Wunsch
  T.ruhig = (e, na) => { const l = e.wahr.lage; l.ereignisse = []; l.bit = false; l.fall.reichtNicht = false; l.fall.braucht = na ? 'NA' : 'RS'; l.fall.naMit = na; e.wahr.transport = true; e.wahr.reversGeprueft = true; e.wahr.rtwBuchtSelbst = true; };
  T.fz = (e, kat, min = 0) => { const f = Object.values(s.state.fahrzeuge).filter((x) => s.verfuegbar(x) && !x.wechselOffen && !x.kt && x.kategorie === kat && !x.pilot && (kat !== 'RTW' || x.rmTyp === 'RTW')).filter((x) => km(x, e.wahr) >= min).sort((a, b) => km(a, e.wahr) - km(b, e.wahr))[0]; f.naAbholung = null; return f; };
  // freie Fahrzeuge stehen wieder auf ihrer Wache
  T.heim = () => { for (const f of Object.values(s.state.fahrzeuge)) if (!f.einsatzId && !f.kt && f.phase === 'rueckfahrt') { s.routingBusy.delete(f.id); f.lat = f.heim.lat; f.lon = f.heim.lon; f.fahrt = f.fuss = f.phaseEnde = null; f.fussZiel = null; f.phase = 'frei'; f.naAnBord = f.naZurueck = false; f.defektBis = null; f.status = 'freiWache'; } };
  T.prot = (e, re) => e.protokoll.filter((p) => re.test(p.text)).length;
  T.texte = (e) => e.protokoll.map((p) => new Date(p.zeit).toTimeString().slice(0, 5) + ' ' + p.text); 
  T.rechnet = async () => { await new Promise((r) => setTimeout(r, 0)); for (let k = 0; k < 600 && (s.routingBusy.size || (s.state.partnerFz || []).some((u) => u.phase === 'routing')); k++) await new Promise((r) => setTimeout(r, 5)); };
  // Spielstand wie aus einer Datei laden (alt = Datei aus einer Version ohne das gemerkte Ziel)
  T.laden = (alt) => { const st = JSON.parse(JSON.stringify(s.state)); if (alt) for (const x of [...Object.values(st.fahrzeuge), ...(st.partnerFz || [])]) delete x.fahrtZiel; s.ladeZustand(st); };
  T.weg = (e) => { for (const id of e.fahrzeuge) { const f = s.state.fahrzeuge[id]; if (f?.einsatzId) s.freigeben(f); } e.zustand = 'abgeschlossen'; };
  // ein Einsatz mit dem nächsten RTW, bis zur gewünschten Phase
  T.mitRtw = async (phase, km = 0) => { const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, false); const f = T.fz(e, 'RTW', km); s.alarmiere(e.id, [f.id]); if (phase) await T.schritt(300, () => f.phase === phase); return { e, f }; };
  T.kt = async () => { T.heim(); let k; do k = await s.generiereKt('online'); while (!(k.d.von?.lat && k.d.nach?.lat)); k.status = 'offen'; k.d.sofort = true; k.d.termin = k.d.abholung = null; k.wahr.nichtDa = k.wahr.verschlechterung = false; k.wahr.verzoegerungMin = 0; k.d.infektion = false;
    const f = Object.values(s.state.fahrzeuge).filter((x) => s.verfuegbar(x) && !x.kt && x.rmTyp === 'KTW' && !x.wechselOffen && km(x, x.heim) < 0.1).sort((a, b) => km(a, k.d.von) - km(b, k.d.von))[0]; await s.ktVormerken(k.id, f.id); s.ktSchicken(f.id); return { k, f }; };
  // nächster Vormittag: die Hubschrauber sind im Dienst
  T.vormittag = () => { const d = new Date(s.state.zeit + 86400000); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar'); s.dienstTick(s.state.zeit, true); T.heim(); };
  // Fußwege überspringen: ohne Straßennetz enden die Fahrten im Test oft weit weg von der Adresse
  T.ktBis = async (k, bis) => { const uhr = T.uhr(); for (let i = 0; i < 1600 && !bis() && uhr(); i++) { s.state.zeit += 15000; const f = s.state.fahrzeuge[k.fz]; if (f?.fuss && f.phase === 'ktHalt') { f.fuss = null; f.phaseEnde = s.state.zeit; } if (f) s.updateVehicle(f, s.state.zeit); await T.rechnet(); } return !!bis(); }; }"""

LADEN = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  const nochmal = async (e, f, alt) => { const id = f.id; T.laden(alt); await T.rechnet(); const e2 = s.einsatz(e.id), f2 = s.state.fahrzeuge[id]; return [f2.phase, await T.schritt(300, () => e2.zustand === 'abgeschlossen'), !f2.einsatzId]; };
  // Der Status wechselt und die Strecke wird gerade berechnet: genau da wird gesichert
  for (const alt of [false, true]) {
    const a = await T.mitRtw('ausruecken'); a.f.phaseEnde = s.state.zeit; s.updateVehicle(a.f, s.state.zeit); r['anfahrt' + alt] = [a.f.phase, ...(await nochmal(a.e, a.f, alt))];
    const b = await T.mitRtw('vorOrt'); b.f.fuss = null; for (let i = 0; i < 50 && b.f.phase !== 'routing'; i++) { b.f.fuss = null; b.f.phaseEnde = s.state.zeit += 60000; s.updateVehicle(b.f, s.state.zeit); if (b.f.phase === 'warteKH') s.bucheKh(b.e.id, s.khFuer(b.e.wahr, s.verdacht(b.e), false)[0].h.id, ''); } r['transport' + alt] = [b.f.phase, ...(await nochmal(b.e, b.f, alt))];
    const { k, f } = await T.kt(); f.quittUm = null; f.phaseEnde = s.state.zeit; s.updateVehicle(f, s.state.zeit); const ph = f.phase, kid = k.id, fid = f.id; T.laden(alt); await T.rechnet(); const k2 = s.ktAuftrag(kid); r['kt' + alt] = [ph, s.state.fahrzeuge[fid].phase, await T.ktBis(k2, () => k2.status === 'erledigt')]; }
  // Feuerwehr auf dem Weg
  { const { e, f } = await T.mitRtw('anfahrt', 10); s.partnerAnfordern(e.id, 'fw'); const u = s.partnerVon(e)[0]; u.phaseEnde = s.state.zeit; s.partnerTick(s.state.zeit); const ph = u.phase; T.laden(); await T.rechnet(); r.fw = [ph, s.partnerVon(s.einsatz(e.id))[0]?.phase]; T.weg(s.einsatz(e.id)); }
  return r; }"""
GROSS = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; s.funkFestNach = 0; T.heim();
  const id = await s.grossschadenAusloesen('gs_auffahr_s'); const e = s.einsatz(id); s.anrufAnnehmen(id); s.abfrageSetze(id, 'anzahl_patienten', '6-10'); s.aktualisiere(id, { adresse: T.adr(e), code: e.wahr.code });
  const emp = s.empfehlung(id, await s.vorschlaege(id)); s.alarmiere(id, emp.ids); await T.schritt(120, () => e.gs.phase !== 'alarm');
  // alle Patienten sind weg, ein Fahrzeug bleibt noch wegen der Feuerwehr
  const da = s.einsatzFz(e).find((x) => x.phase === 'vorOrt'); for (const x of s.einsatzFz(e)) if (x !== da) s.freigeben(x); e.gs.phase = 'ende'; da.phaseEnde = s.state.zeit + 600 * 60000;
  // Fahrzeug zum zweiten Notruf desselben Unglücks trifft erst jetzt ein, ein anderes im Bereitstellungsraum
  const z = await T.neu('brustschmerz', 'A'); T.ruhig(z, false); z.gsZu = id; const f = T.fz(z, 'RTW'), b = T.fz(z, 'NEF'); s.alarmiere(z.id, [f.id]); s.alarmiere(id, [b.id]); b.phase = 'bereitstellung'; b.phaseEnde = s.state.zeit; e.gs.ziel[b.id] = 'br';
  r.da = await T.schritt(120, () => f.status === 'amBO' || (!f.einsatzId && f.status === 'freiFunk')); await T.schritt(2); r.frei = [!f.einsatzId, !b.einsatzId]; r.offen = e.zustand; r.zwei = z.zustand;
  da.phaseEnde = s.state.zeit; await T.schritt(5); r.zu = e.zustand;
  // Haupteinsatz ist schon ganz zu
  const y = await T.neu('brustschmerz', 'A'); T.ruhig(y, false); y.gsZu = id; const g = T.fz(y, 'RTW'); s.alarmiere(y.id, [g.id]); await T.schritt(120, () => !g.einsatzId || g.phase === 'vorOrt'); r.spaet = [!g.einsatzId, y.zustand]; if (g.einsatzId) T.weg(y); return r; }"""
FAHRT = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  // E2-8
  { const { e, f } = await T.mitRtw('transport'); const h = window.__lw.store.list('hospitals').filter((x) => x.id !== e.kh.hospitalId).map((x) => [T.km(x, f), x]).filter((x) => x[0] > 15).sort((a, b) => a[0] - b[0])[0][1];
    s.bucheKh(e.id, h.id, ''); await T.rechnet(); await T.schritt(300, () => f.phase === 'uebergabe'); r.um = [e.zo.label === h.name, Math.round(T.km(f, h) * 10) / 10]; try { s.bucheKh(e.id, window.__lw.store.list('hospitals')[0].id, ''); r.sperre = 'nein'; } catch (x) { r.sperre = x.message; } r.bleibt = e.kh.hospitalId === h.id; T.weg(e); }
  // E2-6
  { const { k, f } = await T.kt(); await T.ktBis(k, () => k.status === 'anBord'); r.wache = await s.call('manualStatus', f.id, 'freiWache'); r.kt = await T.ktBis(k, () => k.status === 'erledigt'); }
  // E2-11: nicht angenommene Nachfrage
  { const { k, f } = await T.kt(); k.d.abholung = s.state.zeit - 30 * 60000; k.d.termin = s.state.zeit; k.anruf = null; s.ktTick(s.state.zeit, 0); r.ruft = k.anruf?.status; await T.ktBis(k, () => k.status === 'erledigt'); s.ktTick(s.state.zeit, 0); for (let i = 0; i < 40; i++) s.ktTick(s.state.zeit += 60000, 0); r.still = k.anruf.status; }
  // E2-13
  { T.vormittag(); const h = Object.values(s.state.fahrzeuge).find((x) => x.kategorie === 'NAH' && s.verfuegbar(x)); h.lat += 0.1; h.status = 'freiFunk'; s.fahre(h, h.heim, 'rueckfahrt', false); await T.rechnet(); s.setWetter('gewitter'); if (!s.flugHindernis(h)) s.setWetter('nebel'); s.dienstTick(s.state.zeit, true); r.ab = h.status; h.phaseEnde = s.state.zeit; s.updateVehicle(h, s.state.zeit); r.heim = [h.phase, h.status]; s.setWetter('klar'); s.dienstTick(s.state.zeit, true); r.wieder = h.status; }
  return r; }"""
NACHF = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; const L = window.__lw;
  const { e, f } = await T.mitRtw('vorOrt'); f.phaseEnde = 1e15; e.wahr.lage.fall.braucht = 'NA'; const emp = async () => s.empfehlung(e.id, await s.vorschlaege(e.id)); const vor = await emp(); r.vor = vor.ids.map((x) => s.state.fahrzeuge[x].rmTyp).filter((x) => /NEF|NAH/.test(x)); r.regel = s.stufeVon(e)?.notarzt;
  // Code ohne Notarzt
  const st = s.stufeVon(e), alt = st.notarzt; st.notarzt = 'nein'; const naN = st.nfsErforderlich; st.nfsErforderlich = false; const hat = (await emp()).ids.length; s.nachfordern(e, f, { na: 1, rtw: 0, bit: 0 });
  const n = await emp(); r.na = [hat, n.ids.map((x) => s.state.fahrzeuge[x].rmTyp), n.gruende.filter((x) => /Nachforderung/.test(x))]; s.alarmiere(e.id, n.ids); r.danach = (await emp()).ids.length; st.notarzt = alt; st.nfsErforderlich = naN; T.weg(e); return r; }"""
FREI = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; const A = () => window.__ausgang;
  // F2-1: einziges Fahrzeug mit Defekt
  { const { e, f } = await T.mitRtw('ausruecken'); f.phaseEnde = s.state.zeit; const m = Math.random; Math.random = () => 0.001; s.updateVehicle(f, s.state.zeit); Math.random = m; r.defekt = [e.zustand, f.status, e.endegrund?.[f.id], f.einsatzId]; f.defektBis = null; const g = T.fz(e, 'RTW'); s.alarmiere(e.id, [g.id]); r.neu = await T.schritt(300, () => e.zustand === 'abgeschlossen'); }
  // F2-6: Tod am Treffpunkt, Krankenhaus schon gebucht
  { const fall = window.__lw.faelle.alleFaelle(true).find((f) => f.varianten.some((v) => v.id === 'tot' && v.tot)); const e = await T.neu(fall.id, 'tot'); r.wahr = e.wahr.transport; { const l = e.wahr.lage; l.ereignisse = []; const f = T.fz(e, 'RTW'), n = T.fz(e, 'NEF'); s.alarmiere(e.id, [f.id, n.id]); for (const x of [f, n]) { x.phase = 'treffpunkt'; x.fahrt = null; x.phaseEnde = null; s.fahrtNr.set(x.id, 999); } s.routingBusy.clear();
      f.status = 'zumZO'; n.status = 'amBO'; e.patientWeg = f.id; const h = s.khFuer(e.wahr, s.verdacht(e), false)[0].h; e.kh = { hospitalId: h.id, grund: '', durch: 'rtw', zeit: s.state.zeit }; e.rendezvous = { status: 'treffen', rtwId: f.id, nefId: n.id, punkt: { lat: f.lat, lon: f.lon, label: 'x' }, bis: null }; s.rendezvousEnde(e, s.state.zeit); r.rv = [f.einsatzId, n.einsatzId, e.endegrund?.[f.id], e.zustand]; } }
  return r; }"""
STAMM = r"""async () => { const L = window.__lw, s = L.sim, T = window.__t, S = L.store, r = {}; T.heim();
  const da = Object.values(s.state.fahrzeuge).filter((x) => x.rmTyp === 'RTW' && s.verfuegbar(x) && !x.kt && T.km(x, x.heim) < 0.05); const f = da[0]; const w = S.list('stations').map((x) => [T.km(x, f.heim), x]).filter((x) => x[0] > 25).sort((a, b) => a[0] - b[0])[0][1];
  const v = () => S.list('vehicles').find((x) => x.id === f.id); S.upsert('vehicles', [{ ...v(), dienststelleId: w.id }]); r.daheim = [f.stationId === w.id, Math.round(T.km(f, w) * 10) / 10, Math.round(T.km(f.heim, w) * 10) / 10];
  // im Einsatz umstationiert: danach zur neuen Wache
  const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, false); const g = T.fz(e, 'RTW'); s.alarmiere(e.id, [g.id]); await T.schritt(100, () => g.phase === 'anfahrt'); const w2 = S.list('stations').map((x) => [T.km(x, g.heim), x]).filter((x) => x[0] > 25).sort((a, b) => a[0] - b[0])[0][1]; const pos = [g.lat, g.lon];
  S.upsert('vehicles', [{ ...S.list('vehicles').find((x) => x.id === g.id), dienststelleId: w2.id }]); r.bleibt = g.lat === pos[0] && g.phase === 'anfahrt'; r.frage = s.loeschHinweis?.('vehicles', g.id); r.frei = s.loeschHinweis?.('vehicles', f.id); S.remove('vehicles', g.id); r.laeuft = !!s.state.fahrzeuge[g.id];
  s.entlasse(g.id); await T.rechnet(); r.ziel = g.fahrt ? Math.round(T.km({ lon: g.fahrt.coords.at(-1)[0], lat: g.fahrt.coords.at(-1)[1] }, w2)) : null; r.waehlbar = s.verfuegbar(g); s.dienstTick(s.state.zeit, true); r.weg = !s.state.fahrzeuge[g.id]; return r; }"""
ENDE = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  { const { e, f } = await T.mitRtw('vorOrt'); s.endegrundSetzen(e.id, f.id, 'revers'); s.endegrundSetzen(e.id, f.id, 'revers'); r.doppelt = T.prot(e, /^Storno\/End.*verweigert/); r.zu = await T.schritt(300, () => e.zustand === 'abgeschlossen'); r.grund = e.endegrund?.[f.id] ?? null; r.kh = !!e.kh; }
  { const { e, f } = await T.mitRtw('vorOrt'); s.endegrundSetzen(e.id, f.id, 'abbestelltAnrufer'); T.laden(); s.entlasse(f.id); r.hand = s.einsatz(e.id).endegrund[f.id]; r.datei = !!s.einsatz(e.id).endegrundHand?.includes(f.id); }
  return r; }"""
PILOT = r"""async () => { const L = window.__lw, s = L.sim, T = window.__t, r = {}; T.vormittag();
  const h = Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH' && s.verfuegbar(f) && !s.flugHindernis(f)); await s.call('pilotUebernehmen', h.id); const st = (k) => s.call('pilotStatus', h.id, k);
  const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); s.alarmiere(e.id, [h.id]); await st('alarmiert'); await st('zumBO'); h.lat = e.wahr.lat; h.lon = e.wahr.lon; await st('amBO'); s.pilotVersorgtIn = () => 0;
  const kh = s.khFuer(e.wahr, s.verdacht(e), false, false, true)[0].h; r.plan = await s.call('pilotPlan', h.id, { art: 'transport', hospitalId: kh.id }); r.vier = await st('zumZO'); r.sechs = await st('freiFunk'); r.zwei = await st('zumBO'); r.status = h.status; r.dran = h.einsatzId === e.id; r.fuenf = await st('amZO'); r.zwei5 = await st('zumBO'); r.ende = await st('freiFunk'); r.frei = !h.einsatzId; await s.call('pilotAbgeben', h.id); return r; }"""
OFFEN = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; T.vormittag();
  const holen = async (e) => { await T.rechnet(); r.nach.push(e.zustand, e.patientWeg ?? null); const g = T.fz(e, 'RTW'); s.alarmiere(e.id, [g.id]); const z = await T.schritt(400, () => { if (e.khAnfrage) s.bucheKh(e.id, s.khFuer(e.wahr, s.verdacht(e), false)[0].h.id, ''); return e.zustand === 'abgeschlossen'; }); return [z, e.patientWeg === g.id, e.endegrund?.[g.id] ?? null]; };
  // Computer-Hubschrauber mit Patient an Bord freigegeben, Einsatz offen gelassen
  { const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); const h = T.fz(e, 'NAH'); s.alarmiere(e.id, [h.id]); await T.schritt(60, () => h.phase === 'vorOrt'); const f = T.fz(e, 'RTW'); s.alarmiere(e.id, [f.id]); await T.schritt(300, () => h.phase === 'transport' && !f.einsatzId);
    r.ki = [s.patientAnBord(h), s.einsatzFz(e).length]; r.nach = []; s.entlasse(h.id, true); r.kiEnde = await holen(e); r.kiNach = r.nach; T.weg(e); }
  // dasselbe mit einem Spieler-Hubschrauber
  { T.vormittag(); const h = Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH' && s.verfuegbar(f) && !s.flugHindernis(f)); await s.call('pilotUebernehmen', h.id); const st = (k) => s.call('pilotStatus', h.id, k);
    const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); s.alarmiere(e.id, [h.id]); await st('alarmiert'); await st('zumBO'); h.lat = e.wahr.lat; h.lon = e.wahr.lon; await st('amBO'); s.pilotVersorgtIn = () => 0;
    await s.call('pilotPlan', h.id, { art: 'transport', hospitalId: s.khFuer(e.wahr, s.verdacht(e), false, false, true)[0].h.id }); await st('zumZO'); r.sp = s.patientAnBord(h); r.nach = []; await s.call('entlasse', h.id, true); await s.call('pilotAbgeben', h.id); r.spEnde = await holen(e); r.spNach = r.nach; T.weg(e); }
  // zwei Patienten: das NEF begleitet den ersten RTW, der zweite wird freigegeben
  { T.vormittag(); const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); const l = e.wahr.lage; l.patienten.push(JSON.parse(JSON.stringify(l.patienten[0]))); const a = T.fz(e, 'RTW'); s.alarmiere(e.id, [a.id]); const b = T.fz(e, 'RTW'), n = T.fz(e, 'NEF'); s.alarmiere(e.id, [b.id, n.id]);
    for (const x of [a, b, n]) { x.phase = 'transport'; x.status = 'zumZO'; x.fahrt = null; x.phaseEnde = 1e15; s.fahrtNr.set(x.id, 999); } s.routingBusy.clear(); n.begleitet = true;
    s.entlasse(b.id); r.zwei = [!b.einsatzId, n.einsatzId === e.id, n.status]; s.entlasse(a.id); r.letzter = [!a.einsatzId, !n.einsatzId]; T.weg(e); }
  return r; }"""
GESAMT = r"""async () => { const L = window.__lw, s = L.sim, T = window.__t, r = {};
  const pilot = async (rtw) => { T.vormittag(); const h = Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH' && s.verfuegbar(f) && !s.flugHindernis(f)); await s.call('pilotUebernehmen', h.id); const st = (k) => s.call('pilotStatus', h.id, k);
    const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); const f = rtw ? T.fz(e, 'RTW') : null; s.alarmiere(e.id, [h.id, ...(f ? [f.id] : [])]); await st('alarmiert'); await st('zumBO'); h.lat = e.wahr.lat; h.lon = e.wahr.lon; await st('amBO'); s.pilotVersorgtIn = () => 0; if (f) await T.schritt(120, () => f.phase === 'vorOrt'); return { h, e, f, st }; };
  // Übergabe an den RTW ohne Notarztbegleitung
  { const { h, e, f, st } = await pilot(true); const kh = s.khFuer(e.wahr, s.verdacht(e), false)[0].h; r.plan = await s.call('pilotPlan', h.id, { art: 'uebergabe', naMit: false, hospitalId: kh.id }); r.sechs = await st('freiFunk'); await s.call('pilotAbgeben', h.id);
    r.ab = await T.schritt(60, () => f.phase === 'transport' || !f.einsatzId); const texte = [...e.protokoll.map((p) => p.text), ...(s.state.funkGespraeche || []).filter((g) => g.einsatzId === e.id).flatMap((g) => [JSON.stringify(g)])]; r.na = texte.filter((t) => /benötigen Notarzt|ohne Notarzt/.test(t)).map((t) => t.slice(0, 200)); r.gewartet = !!e.naWarten; r.zu = await T.schritt(300, () => e.zustand === 'abgeschlossen'); T.weg(e); }
  // Pilot gibt mit Patient an Bord an den Computer ab
  { const { h, e, st } = await pilot(false); r.flug = await s.call('pilotPlan', h.id, { art: 'transport', hospitalId: s.khFuer(e.wahr, s.verdacht(e), false, false, true)[0].h.id }); await st('zumZO'); await s.call('pilotAbgeben', h.id); await T.rechnet(); r.bord = [!h.pilot, h.status, s.patientAnBord(h)]; r.angekommen = await T.schritt(300, () => e.zustand === 'abgeschlossen'); T.weg(e); }
  return r; }"""
GROSSFREI = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; s.funkFestNach = 0; T.heim(); for (const x of s.state.einsaetze) if (x.gs && x.zustand !== 'abgeschlossen') { x.gs.phase = 'ende'; T.weg(x); }
  const id = await s.grossschadenAusloesen('gs_auffahr_s'); const e = s.einsatz(id); s.anrufAnnehmen(id); s.abfrageSetze(id, 'anzahl_patienten', '6-10'); s.aktualisiere(id, { adresse: T.adr(e), code: e.wahr.code });
  s.alarmiere(id, s.empfehlung(id, await s.vorschlaege(id)).ids); await s.call('gsBr', id, { lat: e.wahr.lat + 0.004, lon: e.wahr.lon, label: 'BR' }); s.partnerAnfordern(id, 'fw'); const kinder = () => Object.values(e.gs.kinder).map((k) => s.einsatz(k)).filter(Boolean);
  const buchen = () => { for (const k of kinder()) if (!k.kh && k.zustand !== 'abgeschlossen') s.bucheKh(k.id, s.khFuer(k.wahr, s.verdacht(k), false)[0].h.id, ''); const br = s.einsatzFz(e); if (br.length < 4) { const n = Object.values(s.state.fahrzeuge).filter((x) => s.verfuegbar(x) && !x.kt && !x.pilot && x.rmTyp === 'RTW').sort((a, b) => T.km(a, e.wahr) - T.km(b, e.wahr))[0]; if (n && e.gs.phase !== 'ende') s.alarmiere(id, [n.id]); } };
  const allein = (status) => kinder().find((k) => k.zustand !== 'abgeschlossen' && !k.gsKind.stirbtUm && s.einsatzFz(k).length === 1 && s.transportfaehig(s.einsatzFz(k)[0]) && s.einsatzFz(k)[0].status === status);
  const raus = async (status) => { let k; await T.schritt(200, () => { buchen(); return e.gs.phase === 'ende' || (k = allein(status)); }); if (!k) return null; const f = s.einsatzFz(k)[0]; (e.gs.fest ??= {})[k.gsKind.nr] = true; k.gsKind.stirbtUm = null; s.entlasse(f.id); const gleich = [k.zustand, k.patientWeg ?? null, e.gs.phase, !f.einsatzId]; return { k, gleich }; };
  const a = await raus('amBO'), b = await raus('zumZO'); r.a = a?.gleich; r.b = b?.gleich;
  r.ende = await T.schritt(900, () => { buchen(); return e.gs.phase === 'ende' && kinder().every((k) => k.zustand === 'abgeschlossen'); });
  const kam = (k) => k && k.protokoll.some((p) => /Status 5/.test(p.text)); r.kam = [kam(a?.k), kam(b?.k)]; return r; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 900}); A.set_default_timeout(60000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.add_init_script("(() => { const D = Date, ab = D.parse('2026-10-20T10:00:00') - D.now(); window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + ab); } static now() { return D.now() + ab; } }; })()")
        A.goto("http://localhost:9031/?debug&seed=9031"); A.wait_for_timeout(2500)
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)
        A.evaluate("() => { const L = window.__lw, s = L.sim, z = s.settings; if (L.hauptmenue.offen()) L.hauptmenue.schliessen(false); z.generatorAktiv = z.ktAktiv = z.khGrundAktiv = z.funkVielfalt = z.funkUnvollstaendig = false; L.kiPrefsSetzen({ aktiv: false }); s.pause(); s.setWetter('klar'); s.state.zeit = Date.parse('2026-10-20T10:00:00'); }")
        A.evaluate(HELFER)
        def lauf(name, js):
            t = time.time()
            try: r = A.evaluate(js)
            except Exception as x: r = {}; check(False, f"{name}: Abbruch {str(x)[:700]}")
            print(f"--- {name} ({time.time() - t:.0f} s)", r); return r
        r = lauf("Laden", LADEN)
        for alt, w in (("false", "Spielstand"), ("true", "älterer Spielstand")):
            check((r.get("anfahrt" + alt) or [0, 0])[0] == "routing" and r["anfahrt" + alt][1] in ("anfahrt", "ausruecken") and r["anfahrt" + alt][2:] == [True, True], f"{w}, gesichert beim Losfahren: Das Fahrzeug fährt weiter, der Einsatz endet")
            check(r.get("transport" + alt) == ["routing", "transport", True, True], f"{w}, gesichert beim Abfahren mit Patient: Der Transport geht weiter")
            check(r.get("kt" + alt) == ["routing", "ktFahrt", True], f"{w}, Krankentransport: Der Auftrag wird fertig")
        check(r.get("fw") == ["routing", "anfahrt"], "die Feuerwehr fährt nach dem Laden weiter hin")
        r = lauf("Großeinsatz", GROSS)
        check(r.get("frei") == [True, True] and r.get("offen") == "laufend" and r.get("zwei") == "abgeschlossen", "zu spät beim Großeinsatz (Einsatzort und Bereitstellungsraum): rückt gleich wieder ein")
        check(r.get("zu") == "abgeschlossen", "der Großeinsatz endet, wenn das letzte Fahrzeug fertig ist")
        check(r.get("spaet") == [True, "abgeschlossen"], "Großeinsatz schon zu: auch dann bleibt niemand stehen")
        r = lauf("Fahrten", FAHRT)
        check(r.get("um") and r["um"][0] and r["um"][1] < 1, "während der Fahrt umgebucht: Der RTW fährt ins neue Krankenhaus")
        check("schon im Krankenhaus" in (r.get("sperre") or "") and r.get("bleibt"), "am Zielort: umbuchen geht nicht mehr")
        check("Krankentransport" in (r.get("wache") or "") and r.get("kt"), "„Frei auf Wache“ beim Krankentransport wird abgelehnt, der Auftrag wird fertig")
        check(r.get("ruft") == "klingelt" and r.get("still") == "beendet", "Nachfrage nicht angenommen: Nach dem Transport klingelt niemand mehr")
        check(r.get("ab") == "abgemeldet" and r.get("heim") == ["frei", "abgemeldet"] and r.get("wieder") == "freiWache", "Hubschrauber kommt bei schlechtem Wetter heim: bleibt abgemeldet, bis er wieder fliegen kann")
        r = lauf("Nachforderung", NACHF); na = r.get("na") or [9, [], []]
        check(na[0] == 0 and len(na[1]) == 1 and na[1][0] in ("NEF", "NAH") and len(na[2]) == 1, "Notarzt nachgefordert: Der schnellste ist vorausgewählt, mit Grund")
        check(r.get("danach") == 0, "Notarzt alarmiert: kein zweiter Vorschlag")
        r = lauf("Defekt und Treffpunkt", FREI)
        check(r.get("defekt") == ["offen", "abgemeldet", "storno", None] and r.get("neu"), "Defekt beim einzigen Fahrzeug: Der Einsatz bleibt offen, ein anderes übernimmt")
        check(r.get("rv") == [None, None, "verstorben", "abgeschlossen"], "Tod am Treffpunkt festgestellt: Der RTW fährt nicht mehr ins Krankenhaus")
        r = lauf("Stammdaten", STAMM)
        check(r.get("daheim") == [True, 0, 0], "umstationiert: Das freie Fahrzeug steht auf der neuen Wache")
        check(r.get("bleibt") and r.get("ziel") == 0, "im Einsatz umstationiert: fährt danach zur neuen Wache")
        check("gerade im Einsatz" in (r.get("frage") or "") and r.get("frei") == "", "Löschfrage nennt den laufenden Einsatz")
        check(r.get("laeuft") and r.get("waehlbar") is False and r.get("weg"), "im Einsatz gelöscht: macht fertig, ist nicht mehr wählbar und verschwindet")
        r = lauf("Endgrund", ENDE)
        check(r.get("doppelt") == 1, "gleicher Endgrund zweimal gemeldet: eine Zeile im Protokoll")
        check(r.get("zu") and r.get("kh") and r.get("grund") is None, "im Krankenhaus übergeben: „Patient verweigert Mitfahrt“ fällt weg")
        check(r.get("hand") == "abbestelltAnrufer" and r.get("datei"), "selbst gewählter Endgrund bleibt nach dem Laden")

        # ---- Knöpfe in der RD-Übersicht
        A.wait_for_timeout(500); A.evaluate("() => window.__t.heim()")
        A.locator(".dv-tab:has-text('RD-Übersicht')").first.click()
        def neu(phase):
            r = A.evaluate("async (ph) => { const { e, f } = await window.__t.mitRtw(ph, ph === 'anfahrt' ? 10 : 0); f.phaseEnde = 1e15; window.E = e; window.F = f; window.__lw.sim.notify(); return [e.id, e.nummer, f.funkrufname]; }", phase)
            A.evaluate("(id) => window.__lw.sel.waehle('einsatz', id)", r[0]); A.wait_for_timeout(800)
            return r
        frei = lambda ruf: A.locator(f".fz-storno[aria-label$='{ruf}']").first.click()
        def dlg(): A.wait_for_timeout(300); return A.locator(".dlg").first.inner_text() if A.locator(".dlg").count() else ""
        stand = lambda: A.evaluate("() => { const L = window.__lw; return [E.zustand, F.einsatzId === E.id, E.endegrund?.[F.id] ?? null]; }")
        try:
            A.set_default_timeout(8000)
            i, n, ruf = neu("transport"); frei(ruf); t = dlg(); check("Patient ist an Bord" in t and stand()[1], "Freigeben mit Patient an Bord: fragt zuerst"); A.screenshot(path=f"{S}/b107_frage.png")
            A.click(".dlg .btn:has-text('Abbrechen')"); check(stand()[:2] == ["laufend", True], "Abbrechen: nichts passiert")
            A.evaluate("() => [...document.querySelectorAll('button')].find((x) => x.innerText.trim() === 'Einsatz schließen' && x.offsetParent).click()"); t = dlg(); check("an Bord" in t and stand()[0] == "laufend", "Einsatz schließen mit Patient an Bord: fragt zuerst")
            A.click(".dlg .btn:has-text('Abbrechen')"); frei(ruf); dlg(); A.click(".dlg .btn:has-text('Einsatz offen lassen')"); A.wait_for_timeout(400); check(stand() == ["offen", False, "storno"], f"„offen lassen“: Der Einsatz wartet auf ein anderes Fahrzeug ({stand()})")
            i, n, ruf = neu("transport"); frei(ruf); dlg(); A.click(".dlg .btn:has-text('Einsatz abschließen')"); A.wait_for_timeout(400); A.evaluate("() => window.__lw.sim.notify()"); A.wait_for_timeout(400)
            t = A.evaluate("() => document.querySelector('.ew-masken-panel').innerText"); check(stand() == ["abgeschlossen", False, "storno"] and "Transport ins Krankenhaus" not in t, "abgeschlossen: gilt nicht als Transport ins Krankenhaus")
            i, n, ruf = neu("anfahrt"); frei(ruf); t = dlg(); check("Letztes Fahrzeug" in t, "Storno des einzigen Fahrzeugs: fragt, ob der Einsatz offen bleibt"); A.click(".dlg .btn:has-text('Einsatz offen lassen')"); A.wait_for_timeout(300); check(stand()[0] == "offen", "Storno, offen gelassen")
            i, n, ruf = neu("vorOrt"); frei(ruf); dlg(); A.click(".dlg .btn:has-text('Einsatz offen lassen')"); A.wait_for_timeout(300); vor = A.evaluate("() => window.__t.prot(E, /^Storno\\/End/)"); A.locator(f"select[aria-label$='{ruf}']").first.select_option("belassung"); A.wait_for_timeout(300); check(A.evaluate("() => window.__t.prot(E, /^Storno\\/End/)") == vor + 1, "Endgrund ausgewählt: eine Zeile im Protokoll")
            A.evaluate("() => window.__t.weg(E)")
        except Exception as x: check(False, f"Knöpfe: Abbruch {str(x)[:500]}"); A.screenshot(path=f"{S}/b107_abbruch.png"); A.keyboard.press("Escape")
        A.set_default_timeout(60000)
        r = lauf("Pilot", PILOT)
        check(r.get("vier") is None and "Status 5" in (r.get("sechs") or "") and "an Bord" in (r.get("zwei") or "") and r.get("status") == "zumZO" and r.get("dran"), "Pilot mit Patient an Bord: 6 und 2 werden mit Hinweis abgelehnt")
        check(r.get("fuenf") is None and "an Bord" in (r.get("zwei5") or "") and r.get("ende") is None and r.get("frei"), "nach Status 5 geht 6")
        r = lauf("Einsatz offen lassen", OFFEN)
        check(r.get("ki") == [True, 1] and r.get("kiNach") == ["offen", None] and r.get("kiEnde") == [True, True, None], "Hubschrauber mit Patient freigegeben, Einsatz offen: Der nächste RTW bringt den Patienten ins Krankenhaus")
        check(r.get("sp") is True and r.get("spNach") == ["offen", None] and r.get("spEnde") == [True, True, None], "dasselbe mit einem Spieler-Hubschrauber")
        check(r.get("zwei") == [True, True, "zumZO"] and r.get("letzter") == [True, True], "zwei Patienten: Der Notarzt bleibt beim anderen RTW, erst mit dem letzten wird er frei")
        r = lauf("Übergabe und Abgeben", GESAMT)
        check(r.get("plan") is None and r.get("sechs") is None and r.get("ab") and r.get("na") == [] and r.get("gewartet") is False and r.get("zu"), "Pilot übergibt ohne Notarztbegleitung: Der RTW fährt los und verlangt keinen Notarzt mehr")
        check(r.get("bord") == [True, "zumZO", True] and r.get("angekommen"), "Pilot gibt mit Patient an Bord ab: Der Patient gilt weiter als an Bord und kommt ins Krankenhaus")
        r = lauf("Großeinsatz, RTW freigegeben", GROSSFREI)
        check(r.get("a") == ["laufend", None, "lage", True], f"RTW vor Ort freigegeben: Der Patient wartet auf ein neues Fahrzeug ({r.get('a')})")
        check(r.get("b") == ["laufend", None, "lage", True], f"dasselbe mit dem Patienten an Bord ({r.get('b')})")
        check(r.get("ende") and r.get("kam") == [True, True], f"beide kommen danach ins Krankenhaus, erst dann endet der Großeinsatz ({r.get('kam')})")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
