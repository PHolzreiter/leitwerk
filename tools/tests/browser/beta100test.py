# Spielertest 30.12.2026, Gruppe Einsatzablauf:
#  L5-3 zweite falsche Adresse · L5-4 neue Adresse während der Anfahrt · E2-1 Tod nur einmal festgestellt ·
#  E2-2 Notarzt allein bleibt beim Patienten · E3-1, F2-2, L5-2 ein abtransportierter Patient wird nicht noch einmal geholt
# Aufruf: python3 beta100test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
srv = subprocess.Popen([sys.executable, "-m", "http.server", "9021", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

HELFER = r"""() => { const s = window.__lw.sim, T = window.__t = {};
  const km = (a, b) => Math.hypot(a.lat - b.lat, (a.lon - b.lon) * 0.66) * 111;
  T.km = km; T.zeit = () => Date.now();
  T.schritt = async (min, bis) => { for (let i = 0; i < min * 4; i++) { if (bis && bis()) return true;
      s.state.zeit += 15000; const t = s.state.zeit;
      for (const fz of Object.values(s.state.fahrzeuge)) if (fz.einsatzId) s.updateVehicle(fz, t);
      s.partnerTick(t); s.gsTick(t); s.checkKhAnfragen(t); s.lageTick(t); s.funkTick(t);
      await new Promise((r) => setTimeout(r, 0));
      for (let k = 0; k < 300 && s.routingBusy.size; k++) await new Promise((r) => setTimeout(r, 5)); } return bis ? !!bis() : true; };
  T.adr = (e, kmN = 0) => ({ lat: e.wahr.lat + kmN / 111, lon: e.wahr.lon, label: kmN ? 'Falsch ' + kmN : e.wahr.adresse });
  T.neu = async (fall, v, kmN = 0) => { const e = await s.generiereFall(fall, v); if (e.anruf) e.anruf.status = 'beendet';
    e.meldung.adresseFalsch = kmN > 0; e.wahr.fehleinsatz = null; e.wahr.partner = undefined; e.boSicher = s.state.zeit;
    s.aktualisiere(e.id, { adresse: T.adr(e, kmN), code: e.wahr.code }); return e; };
  // ruhige Lage: keine Zufallsereignisse, Notarzt nur auf Wunsch
  T.ruhig = (e, na) => { const l = e.wahr.lage; l.ereignisse = []; l.bit = false; l.fall.reichtNicht = false; l.fall.braucht = na ? 'NA' : 'RS'; l.fall.naMit = na; e.wahr.transport = true; e.wahr.reversGeprueft = true; e.wahr.rtwBuchtSelbst = true; };
  T.fz = (e, kat, min = 0) => { const f = Object.values(s.state.fahrzeuge).filter((x) => s.verfuegbar(x) && !x.wechselOffen && !x.kt && x.kategorie === kat && !x.pilot && (kat !== 'RTW' || x.rmTyp === 'RTW')).filter((x) => km(x, e.wahr) >= min).sort((a, b) => km(a, e.wahr) - km(b, e.wahr))[0]; f.naAbholung = null; return f; };
  T.prot = (e, re) => e.protokoll.filter((p) => re.test(p.text)).length;
  T.texte = (e) => e.protokoll.map((p) => new Date(p.zeit).toTimeString().slice(0, 5) + ' ' + p.text);
  // wie oft Status 4 (Fahrt mit dem Patienten) je Fahrzeug
  T.vier = []; const alt = s.setStatus.bind(s); s.setStatus = (fz, st, ...r) => { if (st === 'zumZO' && fz.einsatzId) T.vier.push([fz.einsatzId, fz.funkrufname, s.transportfaehig(fz) || s.istNahTest?.(fz)]); return alt(fz, st, ...r); };
  T.vierVon = (e) => T.vier.filter((x) => x[0] === e.id).map((x) => x[1]); }"""

L53 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  const e = await T.neu('brustschmerz', 'A', 3); T.ruhig(e, false); const f = T.fz(e, 'RTW'); s.alarmiere(e.id, [f.id]);
  const M = /: (auch dort |auch hier )?kein Patient an der/; await T.schritt(90, () => f.phase === 'suche'); r.eins = T.prot(e, M);
  s.aktualisiere(e.id, { adresse: T.adr(e, 5) }); r.weg = f.phase !== 'suche'; await T.schritt(60, () => f.phase === 'suche'); r.zwei = T.prot(e, M); r.pruefen = e.adressePruefen;
  await T.schritt(25); r.erinnert = T.prot(e, /weiterhin kein Patient/); r.phase = f.phase;
  s.aktualisiere(e.id, { adresse: T.adr(e) }); await T.schritt(60, () => f.phase === 'vorOrt'); r.da = f.phase; r.flag = e.adressePruefen; r.p = T.texte(e); s.freigeben(f); return r; }"""
L54 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  const e = await T.neu('brustschmerz', 'A', 6); T.ruhig(e, false); const f = T.fz(e, 'RTW', 8); const br = T.fz(e, 'NEF', 8); s.alarmiere(e.id, [f.id, br.id]);
  await T.schritt(30, () => f.phase === 'anfahrt' && br.phase === 'anfahrt'); br.phase = 'bereitstellung'; const ziel = br.fahrt;
  // Spieler-Hubschrauber im selben Einsatz: fliegt selbst, kein Funkspruch und kein Status vom Programm
  const h = T.fz(e, 'NAH'); h.pilot = { pid: 'x', name: 'Test', seit: 0, plan: null, flugZiel: null }; h.einsatzId = e.id; h.phase = 'anfahrt'; h.status = 'zumBO'; e.fahrzeuge.push(h.id); const vor = h.lat;
  // zweimal hintereinander: Beim zweiten Mal wird die Route noch berechnet
  s.aktualisiere(e.id, { adresse: T.adr(e, 12) }); r.rechnet = f.phase === 'routing'; s.aktualisiere(e.id, { adresse: T.adr(e) }); r.funk = T.prot(e, /neue Adresse verstanden/); r.br = br.phase === 'bereitstellung' && br.fahrt === ziel; r.heli = h.phase === 'anfahrt' && h.lat === vor && !s.routingBusy.has(h.id);
  h.pilot = null; h.einsatzId = null; h.phase = 'frei'; h.status = 'freiWache'; e.fahrzeuge = e.fahrzeuge.filter((x) => x !== h.id); s.freigeben(br);
  await T.schritt(60, () => f.phase === 'vorOrt' || f.phase === 'suche'); r.phase = f.phase; r.km = Math.round(T.km(f, e.wahr) * 100) / 100; r.p = T.texte(e); s.freigeben(f); return r; }"""
E21 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  const fall = window.__lw.faelle.alleFaelle(true).find((f) => f.varianten.some((v) => v.id === 'tot' && v.tot) && f.varianten.some((v) => (v.verlauf || []).some((x) => x.wechselZu === 'tot')));
  const v0 = fall.varianten.find((v) => (v.verlauf || []).some((x) => x.wechselZu === 'tot'));
  const e = await T.neu(fall.id, v0.id); const l = e.wahr.lage; l.bit = false; const f = T.fz(e, 'RTW'), n = T.fz(e, 'NEF'); s.alarmiere(e.id, [f.id, n.id]);
  const tod = l.ereignisse.find((x) => x.wechselZu === 'tot'); l.ereignisse = [tod]; tod.um = 1e15;
  r.da = await T.schritt(90, () => f.phase === 'vorOrt' && n.phase === 'vorOrt'); await T.schritt(12); tod.um = s.state.zeit;
  await T.schritt(1); r.variante = l.fall.variante; const ab = e.protokoll.length, t0 = s.state.zeit; r.zu = await T.schritt(120, () => e.zustand === 'abgeschlossen'); r.min = Math.round((s.state.zeit - t0) / 60000);
  const p = e.protokoll.slice(ab).map((x) => x.text); r.nach = p.filter((x) => /fordert nach|benötigen|Zwischenmeldung/.test(x)); r.gruende = Object.values(e.endegrund || {}); r.p = T.texte(e).slice(-14);
  for (const x of [f, n]) if (x.einsatzId === e.id) s.freigeben(x);
  // ohne Notarzt: es braucht weiter einen, danach sind beide bald frei
  const e2 = await T.neu(fall.id, v0.id); const f2 = T.fz(e2, 'RTW'); e2.wahr.lage.bit = false; e2.wahr.lage.ereignisse = []; e2.wahr.lage.fall.variante = 'tot'; e2.wahr.transport = false; s.alarmiere(e2.id, [f2.id]);
  r.ruft = await T.schritt(150, () => f2.phase === 'vorOrt' && (e2.nachforderungen || []).some((x) => x.art === 'NA' && !x.erledigt)); await T.schritt(60); r.wartet = f2.einsatzId === e2.id;
  const n2 = T.fz(e2, 'NEF'); s.alarmiere(e2.id, [n2.id]); await T.schritt(120, () => n2.phase === 'vorOrt' || !n2.einsatzId); const t2 = s.state.zeit; r.zu2 = await T.schritt(120, () => e2.zustand === 'abgeschlossen'); r.min2 = Math.round((s.state.zeit - t2) / 60000);
  for (const x of [f2, n2]) if (x.einsatzId === e2.id) s.freigeben(x); return r; }"""
E22 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, true); const n = T.fz(e, 'NEF'); s.alarmiere(e.id, [n.id]);
  await T.schritt(90, () => n.phase === 'vorOrt'); await T.schritt(90); r.bleibt = n.einsatzId === e.id && n.phase === 'vorOrt' && e.zustand !== 'abgeschlossen';
  r.offen = (e.nachforderungen || []).some((x) => x.art === 'RTW' && !x.erledigt); r.weiterer = T.texte(e).filter((x) => /weiteren? RTW|weiteres Rettungsmittel/.test(x)); r.fordert = T.prot(e, /fordert nach: 1× RTW|fordert nach/); r.p = T.texte(e).slice(-10);
  const f = T.fz(e, 'RTW'); s.alarmiere(e.id, [f.id]); r.zu = await T.schritt(240, () => e.zustand === 'abgeschlossen'); r.vier = T.vierVon(e); r.soll = [f.funkrufname, n.funkrufname]; for (const x of [f, n]) if (x.einsatzId === e.id) s.freigeben(x); return r; }"""
F22 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {};
  // A: naher und weiter RTW; das zweite kommt an, wenn der Patient schon übergeben ist
  const e = await T.neu('brustschmerz', 'A'); T.ruhig(e, false); const f = T.fz(e, 'RTW'), w = T.fz(e, 'RTW', 15); s.alarmiere(e.id, [f.id, w.id]);
  await T.schritt(200, () => w.phase === 'anfahrt'); const halt = w.phaseEnde; w.phaseEnde = 1e15; await T.schritt(200, () => !f.einsatzId); r.erster = T.vierVon(e); w.phaseEnde = s.state.zeit; const t0 = s.state.zeit;
  await T.schritt(200, () => !w.einsatzId); r.min = Math.round((s.state.zeit - t0) / 60000); r.alle = T.vierVon(e); r.grund = e.endegrund?.[w.id]; r.zu = e.zustand; r.p = T.texte(e).slice(-8);
  // B: der Hubschrauber (Computer) hat den Patienten schon übergeben, der RTW steht noch am leeren Einsatzort – kein Revers
  const e2 = await T.neu('brustschmerz', 'A'); T.ruhig(e2, true); e2.wahr.reversGeprueft = false; e2.wahr.reversWunsch = true; e2.wahr.lage.patienten[0].bw = 'ja'; e2.wahr.lage.patienten[0].sichtung = 'gelb';
  const h = T.fz(e2, 'NAH'), f2 = T.fz(e2, 'RTW'); s.setWetter('klar'); r.hinweis = s.alarmiere(e2.id, [h.id, f2.id]); e2.nahEntscheid = h.id;
  await T.schritt(120, () => h.phase === 'vorOrt' && f2.phase === 'vorOrt'); h.phaseEnde = s.state.zeit; h.fuss = null; f2.phaseEnde = 1e15; r.weg = await T.schritt(60, () => h.status === 'zumZO'); const t1 = s.state.zeit;
  if (f2.phaseEnde > 1e14) f2.phaseEnde = s.state.zeit + 90 * 60000; await T.schritt(200, () => !f2.einsatzId); r.min2 = Math.round((s.state.zeit - t1) / 60000); r.grund2 = e2.endegrund?.[f2.id]; r.revers = !!e2.wahr.revers; await T.schritt(200, () => !h.einsatzId); r.alle2 = T.vierVon(e2); r.heli = h.funkrufname; r.p2 = T.texte(e2).slice(-8);
  // C: Transport unterwegs von Hand abgebrochen: der Patient gilt nicht als abtransportiert, das nächste Fahrzeug übernimmt
  const e3 = await T.neu('brustschmerz', 'A'); T.ruhig(e3, false); const a = T.fz(e3, 'RTW'); s.alarmiere(e3.id, [a.id]); const b = T.fz(e3, 'RTW', 15); s.alarmiere(e3.id, [b.id]); await T.schritt(200, () => a.phase === 'transport' || b.phase === 'transport');
  const [x, y] = a.phase === 'transport' ? [a, b] : [b, a]; s.entlasse(x.id); r.ueber = await T.schritt(200, () => y.phase === 'transport'); for (const z of [f, w, h, f2, a, b]) if (z.einsatzId) s.freigeben(z);
  // D: RTW und NEF fahren weiter gemeinsam
  const e4 = await T.neu('brustschmerz', 'A'); T.ruhig(e4, true); const f4 = T.fz(e4, 'RTW'), n4 = T.fz(e4, 'NEF'); s.alarmiere(e4.id, [f4.id, n4.id]); r.zu4 = await T.schritt(300, () => e4.zustand === 'abgeschlossen'); r.vier4 = T.vierVon(e4).sort(); r.soll4 = [f4.funkrufname, n4.funkrufname].sort();
  // E: Spielstand aus einer älteren Version (ohne das neue Feld), Patient gerade unterwegs
  const e5 = await T.neu('brustschmerz', 'A'); T.ruhig(e5, false); const f5 = T.fz(e5, 'RTW'); s.alarmiere(e5.id, [f5.id]); await T.schritt(200, () => f5.phase === 'transport');
  const st = JSON.parse(JSON.stringify(s.state)); for (const x of st.einsaetze) delete x.patientWeg; s.ladeZustand(st); r.alt = s.einsatz(e5.id).patientWeg === f5.id; return r; }"""
L52 = r"""async () => { const s = window.__lw.sim, T = window.__t, r = {}; s.funkFestNach = 0;
  const id = await s.grossschadenAusloesen('gs_auffahr_s'); const e = s.einsatz(id); s.anrufAnnehmen(id); s.abfrageSetze(id, 'anzahl_patienten', '6-10');
  s.aktualisiere(id, { adresse: T.adr(e), code: e.wahr.code }); const emp = s.empfehlung(id, await s.vorschlaege(id)); s.alarmiere(id, emp.ids);
  const kinder = () => Object.values(e.gs.kinder).map((k) => s.einsatz(k)).filter(Boolean); let k = null, tr, na;
  const mit = (k) => { const f = k.fahrzeuge.map((x) => s.state.fahrzeuge[x]).filter((x) => x.einsatzId === k.id); tr = f.find((x) => s.transportfaehig(x) && !s.mitNotarzt(x)); na = f.find((x) => s.mitNotarzt(x) && x.kategorie === 'NEF'); return tr && na && tr.phase === 'uebergabe' && na.phase === 'uebergabe'; };
  // beide sind im Krankenhaus bei der Übergabe
  r.da = await T.schritt(300, () => { k = kinder().find((x) => x.zustand !== 'abgeschlossen' && mit(x)); if (k) mit(k); return !!k; }); if (!r.da) return r;
  const nr = k.gsKind.nr; tr.phaseEnde = na.phaseEnde = s.state.zeit + 40 * 60000; r.versorgt = s.gsVersorgt(e, nr);
  // am Einsatzort stehen ein RTW und ein NEF frei bei der Einsatzleitung
  const frei = [T.fz(e, 'RTW'), T.fz(e, 'NEF')]; for (const x of frei) { x.einsatzId = id; e.fahrzeuge.push(x.id); e.gs.ziel[x.id] = 'bo'; x.phase = 'vorOrt'; x.phaseEnde = null; x.status = 'amBO'; }
  for (const p of e.wahr.gs.patienten) if (p.nr !== nr) (e.gs.fest ??= {})[p.nr] = true;
  s.freigeben(tr); await T.schritt(4); r.nachRtw = k.fahrzeuge.filter((x) => s.state.fahrzeuge[x].einsatzId === k.id).map((x) => s.state.fahrzeuge[x].funkrufname); r.soll = [na.funkrufname]; r.fehlt = s.gsVersorgt(e, nr);
  s.freigeben(na); await T.schritt(2); r.zu = k.zustand; r.p = T.texte(k); return r; }"""
PILOT = r"""async () => {
  const L = window.__lw; const s = L.sim, T = window.__t, r = {};
  const warte = async (f, ms = 20000) => { const bis = Date.now() + ms; while (Date.now() < bis) { try { const x = f(); if (x) return x; } catch (e) {} await new Promise((r) => setTimeout(r, 100)); } return null; };
  const ich = s.wer(); s.pilotTestStarten({ pid: ich.pid, name: ich.name || 'Pilot' }); await warte(() => Object.keys(s.state.fahrzeuge).length); await new Promise((r) => setTimeout(r, 800));
  s.settings.generatorAktiv = false; s.settings.ktAktiv = false; const d = new Date(s.state.zeit); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime(); s.setWetter('klar');
  const h = Object.values(s.state.fahrzeuge).find((f) => f.funkrufname === '99/002') || Object.values(s.state.fahrzeuge).find((f) => f.kategorie === 'NAH');
  await s.call('pilotUebernehmen', h.id); s.pilotTestGebiet(h.id); const st = (k) => s.call('pilotStatus', h.id, k);
  await s.call('pilotTestEinsatz', h.id, 'normal'); await st('alarmiert'); const e = s.einsatz(h.einsatzId); await st('zumBO'); h.lat = e.adresse.lat; h.lon = e.adresse.lon; await st('amBO');
  const boden = () => e.fahrzeuge.map((x) => s.state.fahrzeuge[x]).filter((x) => x !== h);
  if (!boden().some((x) => x.einsatzId === e.id && s.transportfaehig(x))) s.alarmiere(e.id, [T.fz(e, 'RTW').id]);
  r.vor = boden().filter((x) => x.einsatzId === e.id).map((x) => x.phase); const kh = s.khFuer(e.wahr, s.verdacht(e), false, false, true)[0].h;
  r.plan = await s.call('pilotPlan', h.id, { art: 'transport', hospitalId: kh.id }); e.wahr.transport = true;
  for (const k of ['zumZO', 'amZO', 'freiFunk']) { if (k === 'zumZO') s.pilotVersorgtIn = () => 0; await st(k); }
  T.vier.length = 0; const t0 = s.state.zeit; r.zu = await T.schritt(300, () => e.zustand === 'abgeschlossen'); r.min = Math.round((s.state.zeit - t0) / 60000); r.vier = T.vierVon(e); r.gruende = boden().map((x) => e.endegrund?.[x.id]); r.p = T.texte(e).slice(-14); return r; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 900}); A.set_default_timeout(120000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:9021/?debug&seed=9021"); A.wait_for_timeout(2500)
        A.evaluate("async () => window.__lw.codesystemLaden(await (await fetch('/abf_test.json')).json())"); A.wait_for_timeout(800)
        A.evaluate("() => { const s = window.__lw.sim, z = s.settings; z.generatorAktiv = z.ktAktiv = z.khGrundAktiv = z.funkVielfalt = z.funkUnvollstaendig = false; window.__lw.kiPrefsSetzen({ aktiv: false }); s.setWetter('klar'); s.state.zeit = Date.parse('2026-10-20T10:00:00'); }")
        A.evaluate(HELFER)
        def lauf(name, js):
            t = time.time()
            try: r = A.evaluate(js)
            except Exception as x: r = {}; check(False, f"{name}: Abbruch {str(x)[:400]}")
            n0 = fails; print(f"--- {name} ({time.time() - t:.0f} s)", {k: v for k, v in r.items() if k not in ("p", "p2")}); return r
        def zeig(r, *ks):
            for k in ks:
                for x in r.get(k) or []: print("       ", x)
        r = lauf("L5-3", L53); n = fails
        check(r.get("eins") == 1 and r.get("weg"), "erste falsche Adresse: Meldung, nach der neuen Adresse fährt das Fahrzeug hin")
        check(r.get("zwei") == 2 and r.get("pruefen"), "zweite falsche Adresse: Die Besatzung meldet sich wieder")
        check((r.get("erinnert") or 0) >= 1 and r.get("phase") == "suche", "keine neue Adresse: Die Besatzung erinnert")
        check(r.get("da") == "vorOrt" and r.get("flag") is False, "richtige Adresse: beim Patienten")
        if fails > n: zeig(r, "p")
        r = lauf("L5-4", L54); n = fails
        check(r.get("phase") == "vorOrt" and r.get("km", 9) < 0.3, "neue Adresse auf der Anfahrt: Das Fahrzeug fährt dorthin")
        check(r.get("rechnet") and r.get("funk") == 2 and r.get("br") and r.get("heli"), "nur das anfahrende Fahrzeug bestätigt; Bereitstellungsraum und Spieler-Hubschrauber bleiben unberührt")
        if fails > n: zeig(r, "p")
        r = lauf("E2-1", E21); n = fails
        check(r.get("da") and r.get("variante") == "tot" and r.get("zu") and r.get("min", 99) <= 25, "verstorben mit Notarzt vor Ort: Der Einsatz endet nach kurzer Zeit")
        check(r.get("nach") == [] and set(r.get("gruende") or []) == {"verstorben"}, "danach keine Nachforderung und keine Zwischenmeldung")
        check(r.get("ruft") and r.get("wartet"), "verstorben ohne Notarzt: Der RTW fordert einen an und wartet")
        check(r.get("zu2") and r.get("min2", 99) <= 25, "der nachgeforderte Notarzt ist bald wieder frei")
        if fails > n: zeig(r, "p")
        r = lauf("E2-2", E22); n = fails
        check(r.get("bleibt") and r.get("offen"), "Notarzt allein: bleibt beim Patienten, die Nachforderung bleibt offen")
        check(r.get("weiterer") == [], "ohne ersten RTW heißt es „einen RTW“")
        check(r.get("zu") and sorted(r.get("vier") or []) == sorted(r.get("soll") or [0]), "RTW kommt: beide fahren gemeinsam ins Krankenhaus")
        if fails > n: zeig(r, "p")
        r = lauf("F2-2", F22); n = fails
        check(r.get("alle") == r.get("erster") and len(r.get("alle") or []) == 1 and r.get("grund") == "uebergabe" and r.get("min", 99) <= 5 and r.get("zu") == "abgeschlossen", "zweiter RTW kommt an, Patient ist weg: sofort frei, kein zweiter Transport")
        check(r.get("weg") and r.get("grund2") == "uebergabe" and not r.get("revers") and r.get("min2", 99) <= 5 and r.get("alle2") == [r.get("heli")], "Hubschrauber fliegt den Patienten: Der RTW wird bald frei, kein Revers")
        check(r.get("ueber"), "Transport abgebrochen: Das nächste Fahrzeug übernimmt den Patienten")
        check(r.get("zu4") and r.get("vier4") == r.get("soll4"), "RTW und NEF fahren weiter gemeinsam")
        check(r.get("alt"), "älterer Spielstand: Der Patient unterwegs gilt als abtransportiert")
        if fails > n: zeig(r, "p", "p2")
        r = lauf("L5-2", L52); n = fails
        check(r.get("da") and r.get("nachRtw") == r.get("soll") and r.get("fehlt"), "Großeinsatz: Patient im Krankenhaus bekommt keine neuen Fahrzeuge")
        check(r.get("zu") == "abgeschlossen", "Patient abgeschlossen, wenn beide fertig sind")
        if fails > n: zeig(r, "p")
        r = lauf("E3-1", PILOT); n = fails
        check(r.get("plan") is None and r.get("vor") and "vorOrt" not in r["vor"], "Pilot bucht und fliegt, bevor der RTW da ist")
        check(r.get("zu") and r.get("vier") == [], "Pilot hat den Patienten abgegeben: Der RTW fährt nicht noch einmal")
        check(all(x == "uebergabe" for x in r.get("gruende") or [0]), "RTW und NEF: Übergabe an anderes Einsatzmittel")
        if fails > n: zeig(r, "p")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails); sys.exit(1 if fails else 0)
