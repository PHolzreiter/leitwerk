# 1.0.5-beta (Paul 23.12.2026): Patientenmonitor, EKG-Ausdruck, Buchen mit Vorschlag, „Mit Freunden spielen“.
# 1) PC: Monitor (Werte, Blutdruck messen, Menüs klappen zu, Ausdruck mit Zoom), Buchen mit Vorschlag, Selbst entscheiden
# 2) Veränderung, Reanimation und Tod am Monitor   3) Handy und Tablet: Buchen mit Vorschlag
# 4) Einführung: Auswahl beim Zielort, kleines Fenster „Mit Freunden spielen“
# Aufruf: python3 beta90test.py <arbeitsordner> <web-build>
import json, os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
import tablet as T
HANDY = os.path.join(REPO, "src-tauri", "src", "handy.html"); EFB = os.path.join(REPO, "src-tauri", "src", "efb.html")
MONITOR = os.path.join(REPO, "src", "ui", "pilot", "monitor", "monitor.js")
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8990", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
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

FELD = "(id) => (document.querySelector('.pvb-mon [data-lwf=\"' + id + '\"] .lwm-w') || {}).innerText"
PLAN = "() => window.__pilot.daten().planT || ''"
MIT = "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__texte = []; CanvasRenderingContext2D.prototype.fillText = function (t) { window.__texte.push(String(t)); return f.apply(this, arguments); }; })()"
PERS = "() => JSON.parse(localStorage.getItem('leitwerk.persoenlich') || '{}')"

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1700, "height": 1000}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', einfuehrung: true, statistikHinweis: true}))")
        A.add_init_script(MIT)
        A.goto("http://localhost:8990/?debug&seed=8987"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        print("    Heli", A.evaluate(START), A.evaluate(EINSATZ)); A.wait_for_timeout(1500); A.evaluate(AMORT); A.wait_for_timeout(3500)

        # 1) Monitor am PC
        w = A.evaluate("() => window.__pilot.daten().pats[0].blatt.w")
        hf = A.evaluate(FELD, "hf") or ""
        rea = bool(w and w["still"])  # Wiederbelebung: kein Puls, kein Blutdruck, keine Kammerkomplexe
        check(w and (hf.strip() in ("", "–", "0", "---") if rea else hf.strip().isdigit() and abs(int(hf) - w["hf"]) <= 15), f"Monitor zeigt die Herzfrequenz des Patienten ({hf!r}, Fall {w and w['hf']})")
        check(A.evaluate("() => { const e = window.__pilot.ekg(); return !!(e && e.ii && e.ii.length > 1000 && (%s || e.qrs.length > 3)); }" % str(rea).lower()), "EKG-Kurve für diesen Patienten berechnet")
        A.click('.pvb-mon [data-lwt="int"]'); A.wait_for_timeout(300)
        check(A.locator('.pvb-mon .lwm-pop.auf').count() == 1, "RR-Intervall klappt auf")
        A.click('.pvb-mon [data-lwi="60"]'); A.wait_for_timeout(600)
        check(A.locator('.pvb-mon .lwm-pop.auf').count() == 0, "nach der Auswahl klappt das Menü von selbst zu")
        A.click('.pvb-mon [data-lwt="ton"]'); A.wait_for_timeout(300); A.click('.pvb-mon [data-lwl="0"]'); A.wait_for_timeout(600)
        check(A.locator('.pvb-mon .lwm-pop.auf').count() == 0, "Lautstärke: klappt ebenfalls zu")
        A.click('.pvb-mon [data-lwt="rr"]'); A.click('.pvb-mon [data-lwt="ekg"]'); A.wait_for_timeout(1500)
        check(A.locator(".lwm-weg").count() == 0 and A.locator(".pvb-mon .lwm-streif canvas").count() == 1, "Ausdruck kommt langsam aus dem Monitor")
        A.wait_for_selector(".lwm-weg", timeout=20000); A.wait_for_timeout(400)
        breite = lambda: A.evaluate("() => document.querySelector('.lwm-blatt').offsetWidth")
        b0 = breite(); A.click(".lwm-weg button[aria-label='Größer']"); b1 = breite(); A.keyboard.press("+"); b2 = breite(); A.keyboard.press("0"); b3 = breite()
        check(b0 < b1 < b2 and b3 == b0, f"Ausdruck zoomen mit Knopf und Taste ({b0} → {b1} → {b2} → {b3})")
        A.screenshot(path=f"{S}/b90_druck.png")
        A.keyboard.press("Escape"); A.wait_for_timeout(300)
        check(A.locator(".lwm-weg").count() == 0 and A.locator(".pvb").count() == 1, "Esc schließt nur den Ausdruck")
        A.wait_for_timeout(3000); rr = A.evaluate(FELD, "rr") or ""
        check(rea or re.search(r"\d{2,3}\s*/\s*\d{2,3}", rr) is not None, f"Blutdruck nach der Messung ({rr!r})")

        texte = lambda s: s.evaluate("() => { const t = window.__texte.join('|'); window.__texte = []; return t; }")
        check("Systemauswertung" in texte(A), "„Mit Vorschlag“: Ausdruck mit Systemauswertung")

        # Buchen mit Vorschlag (Standard)
        A.click(".pvn-buchk"); A.wait_for_timeout(800)
        v = A.locator(".pvb-vor").inner_text() if A.locator(".pvb-vor").count() else ""
        check("Transport" in v.title() and len(A.locator(".pvb-vor p").inner_text()) > 20, f"Vorschlag mit Begründung ({v[:160]!r})")
        check(A.locator(".pvb-mon canvas").count() >= 1 and A.locator(".pvb-bef").count() == 1, "Monitor und Befund bleiben hinter dem Pop-up stehen")
        A.click(".pvb-selbst"); A.wait_for_timeout(500)
        check(A.locator(".pvb-vor").count() == 0 and "Schritt 1" in A.inner_text(".pvn-buchen"), "„Selbst entscheiden“ führt Schritt für Schritt")
        A.click(".pvn-bk button >> nth=0"); A.wait_for_timeout(500)
        check(A.locator(".pvb-vor").count() == 1, "Zurück bringt den Vorschlag wieder")
        wenig = A.locator(".pvn-o").count(); A.click(".pvn-manuell"); A.wait_for_timeout(600); viele = A.locator(".pvn-o").count()
        check(viele > wenig and viele > 10, f"„Alle Krankenhäuser zeigen“ ({wenig} → {viele})")
        A.locator(".pvn-o").nth(4).click(); A.wait_for_timeout(300); A.click(".pvn-ab"); A.wait_for_timeout(1200)
        check(" ins " in A.evaluate(PLAN) or "transportiert" in A.evaluate(PLAN), f"Krankenhaus gebucht ({A.evaluate(PLAN)[:70]})")

        # Selbst entscheiden als Einstellung: kein Vorschlag
        A.evaluate("() => window.__lw.setzePers({ buchenSelbst: true })"); A.wait_for_timeout(1200)
        A.click(".pvn-buchk"); A.wait_for_timeout(700)
        check(A.locator(".pvb-vor").count() == 0 and A.locator(".pvn-buchen").count() == 1, "Einstellung „Selbst entscheiden“: kein Vorschlag")
        dg = A.evaluate("() => { const L = window.__lw, s = L.sim, e = s.einsatz(s.state.fahrzeuge[window.__heli].einsatzId); return L.akte.patientBlatt(e).verdacht; }")
        kopf = A.inner_text(".pvb-kopf"); alles = A.evaluate("() => { const n = window.__pilot.handy().neu; return JSON.stringify([n.pats.map((p) => ({ ...p, blatt: Object.assign({}, p.blatt, { id: 0 }) })), n.tab.pat]); }")
        i = alles.find(dg)
        if i >= 0: print("    steht noch da:", alles[max(0, i - 160):i + 60])
        check(dg not in kopf and "Jahre" in kopf and dg not in alles, f"„Selbst entscheiden“: Verdachtsdiagnose steht nirgends ({dg!r}, Kopf {kopf[:40]!r})")
        A.locator(".pvn-bk button", has_text="Zurück").count(); A.click(".pvn-bzu"); A.wait_for_timeout(400)
        def druck(s, wo):
            if s.locator("#mon-auf[aria-expanded=false]").count(): s.click("#mon-auf"); s.wait_for_timeout(1500)
            texte(s); s.click('[data-lwt="ekg"]'); s.wait_for_timeout(1200); t = texte(s)
            check("RUHE-EKG" in t and "Herzfrequenz" in t and "Systemauswertung" not in t and "Befund" not in t, f"{wo}, „Selbst entscheiden“: Ausdruck ohne Auswertung")
        druck(A, "PC"); A.wait_for_selector(".lwm-weg", timeout=20000); A.wait_for_timeout(300); A.screenshot(path=f"{S}/b90_ohne.png"); A.keyboard.press("Escape")
        A.evaluate("() => window.__lw.setzePers({ buchenSelbst: false })"); A.wait_for_timeout(1200)
        check(dg in A.inner_text(".pvb-kopf"), "„Mit Vorschlag“: Verdachtsdiagnose steht im Kopf")

        # 3) Handy und Tablet (vor dem Verändern des Patienten)
        for name, datei, url, gr, auf, buch in [("Handy", HANDY, "http://geraet.test/?t=x", (390, 844), "#buchen-auf", "#v-buchen"), ("EFB", EFB, "http://geraet.test/efb", (1024, 700), "", "")]:
            html = open(datei, encoding="utf-8").read(); mon = open(MONITOR, encoding="utf-8").read()
            A.evaluate("() => window.__lw.setzePers({ buchenSelbst: true })")
            ctx = b.new_context(viewport={"width": gr[0], "height": gr[1]}); h = ctx.new_page(); h.set_default_timeout(8000); h.on("pageerror", lambda e, n=name: logs.append(f"{n} PAGEERROR {e}"))
            def route(rq, req=None, html=html, mon=mon):
                u = rq.request.url
                if "/monitor.js" in u: return rq.fulfill(status=200, content_type="text/javascript", body=mon)
                if "/ekg" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => window.__pilot.ekg() || {}")))
                if "mapsneu" in u or "/schrift/" in u or "/ton/" in u: return rq.fulfill(status=404, body="")
                if "/stand" in u: return rq.fulfill(status=200, content_type="application/json", body=json.dumps(A.evaluate("() => JSON.parse(JSON.stringify(window.__pilot.handy()))")))
                if "/befehl" in u: A.evaluate("(b) => window.__pilot.handyBefehl(b)", rq.request.post_data); return rq.fulfill(status=200, body="ok")
                return rq.fulfill(status=200, content_type="text/html", body=html)
            h.add_init_script(MIT); h.route("**/*", route); h.goto(url); h.wait_for_timeout(3500)
            if name == "EFB": T.ansicht(h, "monitor"); h.wait_for_timeout(1500)
            druck(h, name); h.wait_for_selector(".lwm-weg", timeout=20000); h.keyboard.press("Escape")
            A.evaluate("() => window.__lw.setzePers({ buchenSelbst: false })"); h.wait_for_timeout(1500)
            vor = A.evaluate(PLAN)
            if name == "EFB":
                T.buchen(h); check(h.locator('[data-b="selbst|"]').count() == 1, f"{name}: Buchen beginnt mit dem Vorschlag")
                T.schritt(h, "alle"); n = h.locator('[data-b^="kh|"]').count(); T.schritt(h, "kh", 5); T.schritt(h, "fix"); h.wait_for_timeout(800)
            else:
                h.click(auf); h.wait_for_timeout(1500)
                check(h.locator("#vSelbst").count() == 1, f"{name}: Buchen beginnt mit dem Vorschlag")
                h.click("#manuell"); h.wait_for_timeout(1500); n = h.locator("[data-kh]").count()
                h.locator("[data-kh]").nth(2).click(); h.wait_for_timeout(300); h.click(buch); h.wait_for_timeout(1800)
            nach = A.evaluate(PLAN)
            check(n > 10 and nach != vor, f"{name}: aus {n} Krankenhäusern gewählt und gebucht ({nach[:60]})")
            check(h.evaluate("() => document.documentElement.scrollWidth - innerWidth") <= 1, f"{name}: nichts läuft seitlich hinaus")
            h.screenshot(path=f"{S}/b90_{name}.png"); ctx.close()

        # 2) Veränderung → Text und Werte ändern sich; Reanimation und Tod
        lage = """(x) => { const s = window.__lw.sim, e = s.einsatz(s.state.fahrzeuge[window.__heli].einsatzId), l = e.wahr.lage, p = l.patienten[0]; l.fall.kern = x.kern; Object.assign(p, x.p); s.emit && s.emit(); }"""
        ist = "() => { const x = window.__pilot.daten().pats[0].blatt; return x && { unt: x.unt, still: x.w && x.w.still, ampel: x.ampel, id: x.id }; }"
        v0 = A.evaluate(ist)
        A.evaluate(lage, {"kern": "bewusstlos, keine Atmung, Reanimation läuft, Kammerflimmern", "p": {"bw": "nein", "at": "keine", "sichtung": "rot"}}); A.wait_for_timeout(3500)
        v1 = A.evaluate(ist); m = A.inner_text(".pvb-mon")
        check(v1["id"] != v0["id"] and v1["still"] == "rea" and v1["ampel"].upper() == "ROT", f"Reanimation: Blatt ändert sich ({v1})")
        check("Kammerflimmern" in m, "Monitor meldet Kammerflimmern")
        A.screenshot(path=f"{S}/b90_rea.png")
        A.evaluate(lage, {"kern": "Reanimation erfolglos beendet", "p": {"bw": "nein", "at": "keine", "sichtung": "tot"}}); A.wait_for_timeout(3000)
        v2 = A.evaluate(ist)
        check(v2["still"] == "tot", f"Tod: Blatt ändert sich ({v2})")
        A.click(".pvn-buchk") if A.locator(".pvn-buchk").count() else None; A.wait_for_timeout(700)
        A.screenshot(path=f"{S}/b90_tot.png")

        # 3b) Test-Alarme: nur Einsätze für den Hubschrauber, mit Zusatztext und ausgefüllter Abfrage
        r = A.evaluate("""async () => { const s = window.__lw.sim, out = [];
          const frei = async () => { const f = s.state.fahrzeuge[window.__heli], e = s.einsatz(f.einsatzId); if (e) { e.zustand = 'abgeschlossen'; e.fahrzeuge = []; } f.einsatzId = null; f.status = 'freiWache'; f.phase = 'frei'; f.zuteilung = null; s.state.einsaetze = []; };
          for (let i = 0; i < 25; i++) { await frei(); try { await s.call('pilotTestEinsatz', window.__heli, 'normal'); } catch (x) { out.push({ f: x.message }); continue; }
            const f = s.state.fahrzeuge[window.__heli], e = s.einsatz(f.einsatzId); if (!e) { out.push({ f: 'nicht alarmiert' }); continue; }
            s.verdacht(e); out.push({ code: e.code, info: e.infoRtw, fall: e.wahr.lage && e.wahr.lage.fall.id, n: Object.keys((e.abfrageStand || {}).antworten || {}).length, fz: e.fahrzeuge.length, dg: window.__lw.akte.patientBlatt(e).verdacht }); }
          await frei(); return out; }""")
        for x in r[:25]: print("   ", x)
        gut = [x for x in r if not x.get("f")]
        check(len(gut) == len(r), f"{len(gut)} von {len(r)} Test-Alarmen kommen an ({[x['f'] for x in r if x.get('f')][:3]})")
        check(all("//" in x["info"] and len(x["info"].split("//")[1]) > 15 for x in gut), "jeder Test-Alarm hat Kurzinfo und Zusatztext")
        check(all(x["n"] >= 4 for x in gut), "Abfrage ist ausgefüllt")
        check(len({x["fall"] for x in gut}) >= 12, f"abwechslungsreich ({len({x['fall'] for x in gut})} verschiedene Fälle)")
        check(not [x for x in gut if x["dg"] and x["dg"].lower() in x["info"].lower()], "Zusatztext verrät keine Diagnose")
        A.close()

        # 4) Einführung
        A = b.new_page(viewport={"width": 1500, "height": 950}); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('lw.einrichten', JSON.stringify({hoeren: '', mikro: '', tasten: true, tastenPilot: true})); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true, einfDispo: true})); }")
        A.goto("http://localhost:8990/?debug&seed=8988&einf"); A.wait_for_timeout(2500)
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1500)
        n = A.locator("button.l-nav"); ez = A.locator(".ez-fenster")
        n.nth(0).click(); A.wait_for_timeout(900)
        check(ez.count() == 0, "Solo: kein Fenster „Mit Freunden spielen“")
        A.click(".l-seg:has-text('Multiplayer')"); A.wait_for_timeout(900)
        check(ez.count() == 1 and "freunden" in A.inner_text(".ez-kopf").lower() and "1 von 3" in A.inner_text(".ez-kopf"), "Multiplayer: „Mit Freunden spielen“ (3 Seiten)")
        for _ in range(3): A.click(".ez-weiter"); A.wait_for_timeout(600)
        check(ez.count() == 0 and A.evaluate(PERS).get("einfFreunde") is True, "nach der letzten Seite zu und gemerkt")
        n.nth(1).click(); A.wait_for_timeout(900)
        check(ez.count() == 0, "„Beitreten“: kein zweites Mal")
        n.nth(2).click(); A.wait_for_timeout(1000)
        for _ in range(12):
            if "Zielort buchen" in A.inner_text("#ez-titel"): break
            A.click(".ez-weiter"); A.wait_for_timeout(450)
        an = lambda: A.locator(".ez-wahl.an b").all_inner_texts()
        check(A.locator(".ez-wahl").count() == 2 and an() == ["Mit Vorschlag"], f"Pilot: Auswahl beim Zielort, „Mit Vorschlag“ ist Standard ({an()})")
        A.click(".ez-wahl:has-text('Selbst')"); A.wait_for_timeout(500)
        check(an() == ["Selbst entscheiden"] and A.evaluate(PERS).get("buchenSelbst") is True, "Auswahl „Selbst entscheiden“ gespeichert")
        A.keyboard.press("Escape"); A.wait_for_timeout(600)
        A.evaluate("() => { window.__lw.hauptmenue.schliessen(false); window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' }); }"); A.wait_for_timeout(1500)
        A.click(".l-tab:has-text('Mein Platz')"); A.wait_for_timeout(700); A.click(".l-spage:has-text('Pilot')"); A.wait_for_timeout(700)
        z = A.locator(".l-srow", has_text="Zielort buchen"); z.locator("button", has_text="Mit Vorschlag").click(); A.wait_for_timeout(500)
        check(A.evaluate(PERS).get("buchenSelbst") is False, "Einstellungen › Pilot: wieder „Mit Vorschlag“")
        A.click(".l-spage:has-text('Bedienung')"); A.wait_for_timeout(700)
        A.click(".l-srow:has-text('Einführung') button:has-text('Mit Freunden')"); A.wait_for_timeout(900)
        check(ez.count() == 1 and "freunden" in A.inner_text(".ez-kopf").lower(), "Bedienung › Einführung › Mit Freunden öffnet es wieder")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
