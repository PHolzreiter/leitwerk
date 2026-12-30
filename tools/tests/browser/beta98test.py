# „Meine Tickets“ im Profil: Schieberegler, Abgleich mit der Website, schreiben, antworten, Esc, Fenstergrößen (Paul 30.12.2026)
# Die Schnittstelle von leitwerk.org ist nachgestellt.
# Aufruf: python3 beta98test.py <arbeitsordner> <web-build>
import datetime, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 9007
import os, time as _zeit; os.environ["TZ"] = "UTC"; _zeit.tzset()   # das Konto zählt die Tage nach UTC, sonst scheitert der Test zwischen 0 und 2 Uhr
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []; rufe = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
SPALTEN = ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")
profil = {"bild": None, "seit": tag(100), "rolle": None, "zeigen": True, "nummern": [], "werte": {x: 0 for x in SPALTEN}}; netz = {"da": True}; web = []; gesendet = []
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if "/tickets/api/" not in r.url: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    rufe.append((was, json.loads(r.post_data) if r.post_data else None))
    if not netz["da"]: return rq.abort()
    aus = {"konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "spielwerte": {"tage": 1}, "zeigen": {"ok": True}, "tickets": {"neu": 0}, "meine": {"tickets": web}, "trennen": {"ok": True}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, "profil": profil}))
def dienst(rq):
    r = rq.request
    if not r.url.endswith("/api/tickets") or not netz["da"]: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    gesendet.append(json.loads(r.post_data)); rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({"nr": 200 + len(gesendet), "geheim": "c" * 32, "status": "eingegangen"}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
INIT = f"""window.__kontoTest = true; if (!localStorage.getItem('b98')) {{ localStorage.setItem('b98', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true }})); localStorage.setItem('leitwerk.konto.v1', {json.dumps(json.dumps(KONTO))}); }}"""
PASST = """() => { const r = (e) => e.getBoundingClientRect(), s = document.querySelector('.ska'), aus = [];
  for (const e of s.querySelectorAll('.ska-schau :is(h2,p,b,small,.dg-karte), .ska > header *')) { const k = r(e); if (k.left < -1 || k.right > innerWidth + 1) aus.push(e.className + e.textContent.slice(0, 20)); }
  const k = r(s), z = document.querySelector('.ska-schau'); if (k.width !== innerWidth || k.height !== innerHeight || r(document.querySelector('.ska-reihe')).bottom > innerHeight + 1 || z.scrollWidth > z.clientWidth + 1) aus.push('Rahmen'); return aus; }"""
GEWAEHLT = "() => document.querySelector('.ska-reihe [aria-pressed=true]').dataset.stueck"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); ctx = b.new_context(viewport={"width": 1500, "height": 950}, reduced_motion="no-preference")
        ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", dienst); ctx.add_init_script(INIT)
        A = ctx.new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(str(e))); A.goto(f"http://localhost:{WEB}/?debug&seed=98"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        AB = "() => window.__lw.konto.abgleichen()"; AUF = "() => window.__lw.konto.dialog()"; bild = lambda n: (A.wait_for_timeout(500), A.screenshot(path=f"{S}/b98_{n}.png"))

        HM = "() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"; text = lambda x: A.inner_text(x); wahl = lambda: A.evaluate("() => document.querySelector('.ska-tickets [aria-pressed=true] b').textContent")
        A.evaluate(AB); A.wait_for_timeout(300)

        ESC = lambda: (A.keyboard.press("Escape"), A.wait_for_timeout(500)); zu = lambda: A.locator(".ska").count() == 0; TICKETS = "[data-seite-an=tickets]"; LS = "() => JSON.parse(localStorage.getItem('lw.tickets') || '[]')"
        knopf = lambda t: A.click(f".ska-tickets section button:visible:has-text('{t}')")

        # 1) Noch kein Ticket: Regler schieben, Thema wählen, schreiben
        A.evaluate(AUF); check(A.get_attribute("[data-seite-an=sammlung]", "aria-selected") == "true" and A.locator(".ska-tickets:visible").count() == 0, "Standard ist „Meine Sammlung“")
        A.click("[data-seite-an=sammlung]"); A.wait_for_timeout(600); check(A.locator(".ska-tickets:visible").count() == 1 and A.locator(".ska-reihe:visible").count() == 0, "Ein Druck auf den Regler schiebt ihn, egal wo")
        x = A.evaluate("() => { const a = document.querySelector('.ska-regler > i').getBoundingClientRect(), b = document.querySelector('[data-seite-an=tickets]').getBoundingClientRect(); return [a.left - b.left, a.width - b.width]; }"); check(all(abs(v) < 2 for v in x), f"Der blaue Teil liegt genau auf „Meine Tickets“ {x}")
        check("Schreib uns" in text(".ska-tickets") and A.locator(".tf-themen button").count() == 6, "Ohne Tickets steht gleich da, wie man eines schreibt"); bild("leer")
        A.click("[data-thema=idee]"); A.wait_for_timeout(200); knopf("Ticket senden"); check(A.locator(".tf-fehler:visible").count() == 2 and not gesendet, "Leere Felder werden markiert, nichts geht hinaus")
        A.fill("#tf-titel", "Mehr Wetter"); A.fill("#tf-text", "Regen auf der Karte wäre schön"); A.keyboard.press("q"); check(A.input_value("#tf-text").endswith("q"), "Tippen löst nichts anderes aus"); A.fill("#tf-text", "Regen auf der Karte wäre schön")
        A.set_input_files(".tf input[type=file]", f"{S}/b98_leer.png"); A.wait_for_selector(".tf-bilder img"); bild("schreiben")
        ESC(); check(zu(), "Esc schließt das Profil"); A.evaluate("() => window.__lw.konto.dialog(true)"); A.wait_for_timeout(300); check(A.locator("#tf-titel").count() == 1 and A.input_value("#tf-titel") == "Mehr Wetter", "Angefangenes bleibt stehen")
        netz["da"] = False; knopf("Ticket senden"); A.wait_for_selector(".tf-fehler:visible"); check("Dein Text bleibt hier stehen" in text(".tf") and A.input_value("#tf-titel") == "Mehr Wetter", "Ohne Internet geht der Text nicht verloren"); netz["da"] = True
        knopf("Ticket senden"); A.wait_for_selector(".ska-lauf"); g = gesendet[-1]; check(g["art"] == "idee" and g["titel"] == "Mehr Wetter" and g["text"].startswith("Regen") and g["anhaenge"][0]["name"] == "bild-1.jpg" and wahl() == "Mehr Wetter" and "Regen auf der Karte" in text(".ska-tickets section"), "Ticket gesendet und gleich zu sehen"); ESC()

        # 2) Tickets von der Website und anderen Rechnern kommen dazu, Neues wird markiert
        t0 = int(time.time() * 1000) - 864 * 10**5 * 9; W = lambda nr, art, titel, status, **x: {"nr": nr, "art": art, "titel": titel, "status": status, "erstellt": t0 + nr * 10**7, "text": "Von der Website", "version": "", "antwort": "", **x}
        web[:] = [W(13, "fahrzeug", "Fahrzeug fehlt: Muster-401 (Ortsstelle Musterdorf)", "eingegangen"), W(12, "poi", "Einkaufszentrum <b>Nord</b>", "in_arbeit"), W(11, "idee", "Andere Schrift", "abgelehnt", antwort="Wir bleiben bei unserer.")]
        profil["nummern"] = [11, 12, 13, 201]; A.reload(); A.wait_for_timeout(2500); A.evaluate(AB); A.wait_for_timeout(600); check(A.evaluate("() => window.__lw.konto.profil().werte.tickets") == 4 and len(A.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.konto.v1')).konto.web")) == 3, "Beim Abgleichen kommen die Tickets der Website mit")
        A.evaluate(HM); A.wait_for_timeout(6000); check(A.locator(".dk-knopf > i").count() == 0, "Beim ersten Mal gilt nichts als neu")
        web[0].update(status="rueckfrage", antwort="Danke! Weißt du auch, zu welchen Zeiten das Fahrzeug besetzt ist?"); web[1].update(status="eingebaut", version="1.0.4-beta", antwort="Ist drin.\nDanke für den Hinweis!")
        A.evaluate(AB); A.wait_for_timeout(600); check(A.locator(".dk-knopf > i").count() == 1, "Neuer Stand: Punkt am Profilknopf"); bild("menue")
        A.evaluate(AUF); A.wait_for_selector(".ska"); check(text(TICKETS + " b") == "2", "Regler zählt 2 neue"); A.wait_for_timeout(1000); bild("regler")
        A.click(TICKETS); A.wait_for_timeout(200); bild("schiebt"); A.wait_for_timeout(500); t = text(".ska-tickets section"); check("Muster-401" in t and "besetzt ist" in t and "Von der Website" in t, "Zuerst das neue Ticket mit Antwort und eigener Meldung"); bild("rueckfrage")
        t = text(".ska-tickets nav"); check(t.index("Offen") < t.index("Mehr Wetter") < t.index("Abgeschlossen") < t.index("Eingebaut in 1.0.4-beta") and "anderen Rechner" not in t and A.locator(".ska-tickets em").count() == 1, "Alle vier stehen in der Liste")
        check(A.locator(".dk-knopf > i").count() == 0, "Angesehen: der Punkt ist weg")
        A.keyboard.press("ArrowDown"); A.wait_for_timeout(350); check("Einkaufszentrum <b>Nord</b>" == wahl() and "Ist drin." in text(".ska-antwort") and A.locator(".ska-tickets em").count() == 0, "Pfeil runter: nächstes Ticket, Text bleibt Text"); bild("eingebaut")

        # 3) Auf die Rückfrage antworten
        A.click("[data-ticket=web13]"); knopf("Rückfrage beantworten"); check("besetzt ist" in text(".tf") and wahl().startswith("Fahrzeug fehlt"), "Antwortfeld mit der Frage darüber"); A.fill("#tf-text", "Montag bis Freitag"); bild("antwort"); knopf("Antwort senden"); A.wait_for_selector(".ska-lauf"); g = gesendet[-1]
        check(g["daten"]["zu"] == 13 and g["art"] == "fahrzeug" and g["titel"].startswith("Antwort zu #13") and "Deine Antwort #202 ist bei uns" in text(".ska-tickets section"), "Antwort gesendet, das Ticket weiß davon")
        A.click(TICKETS); A.wait_for_timeout(600); check(A.locator(".ska-reihe:visible").count() == 1, "Der Regler schiebt zurück zur Sammlung"); A.keyboard.press("ArrowRight"); check(A.evaluate(GEWAEHLT) == "dienst", "In der Sammlung blättern die Pfeile")

        # 4) Esc führt ins Hauptmenü, nicht zum Startbild
        if A.locator(".l-splash").count(): print("    Startbild war schon da")
        ESC(); check(zu() and A.locator(".l-splash").count() == 0 and A.locator(".l-list:visible").count() == 1, "Esc: zurück im Hauptmenü, kein Startbild"); bild("nach_esc")
        A.click("button[aria-controls=l-hilfe]"); A.wait_for_timeout(900); t = text("#l-hilfe"); check("5 Tickets, 3 davon offen" in t, f"Mithelfen zeigt die Anzahl"); A.click("#l-hilfe button:has-text('Ansehen')"); A.wait_for_timeout(700); check(A.locator(".ska-tickets:visible").count() == 1, "„Ansehen“ öffnet das Profil bei den Tickets")

        # 5) Getrennt: Tickets der Website sind hier weg
        ESC(); web.extend(W(100 + i, "idee", f"Wunsch Nummer {i}", "eingegangen", antwort="Lange Antwort. " * (120 if i == 1 else 0)) for i in range(40)); profil["nummern"] += [100 + i for i in range(40)] + [999]; A.evaluate(AB); A.wait_for_timeout(500); A.evaluate("() => window.__lw.konto.dialog(true)"); A.wait_for_timeout(1100)
        check("Ein weiteres Ticket hast du auf leitwerk.org oder einem anderen Rechner" in text(".ska-tickets nav"), "Fehlt eines, führt ein Hinweis zur Website"); A.click("[data-ticket=web101]"); A.wait_for_timeout(400)
        for was in ("liste", "form", "sammlung"):
            if was == "form": A.set_viewport_size({"width": 1280, "height": 720}); A.click("[data-schreiben]"); A.click("[data-thema=fahrzeug]"); A.wait_for_timeout(400)
            if was == "sammlung": A.click(TICKETS); A.wait_for_timeout(600)
            for w, h in ((1280, 720), (960, 600), (2560, 1440), (3440, 1440), (420, 760)):
                A.set_viewport_size({"width": w, "height": h}); A.wait_for_timeout(300)
                r = A.evaluate("""(was) => { const aus = [], q = (s) => document.querySelector(s), nav = q('.ska-tickets nav'), s = q('.ska-tickets section'); if (was !== 'sammlung') { for (const x of [nav, s]) { const k = x.getBoundingClientRect(); if (x.scrollWidth > x.clientWidth + 1 || k.right > innerWidth || k.bottom > innerHeight || k.height < 120) aus.push(x.tagName); } if (nav.scrollHeight <= nav.clientHeight) aus.push('Liste scrollt nicht'); }
                  const sch = q('.ska-schau'); if (was === 'sammlung' && innerWidth > 900 && sch.scrollHeight > sch.clientHeight + 1) aus.push('Laufbahn abgeschnitten ' + (sch.scrollHeight - sch.clientHeight)); const k = ['.ska-text', '.ska-wer', '.ska-regler', '.ska-buehne'].map((e) => q(e).getBoundingClientRect()); for (const a of k) { if (a.left < 0 || a.right > innerWidth) aus.push('Kopf'); for (const b of k) if (a !== b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) aus.push('Kopf überlappt'); } return aus; }""", was)
                check(not r, f"{was} {w} × {h} {r or ''}"); A.screenshot(path=f"{S}/b98_{was}_{w}.png")
        A.set_viewport_size({"width": 1500, "height": 950}); A.click(".ska-wer"); A.wait_for_timeout(400); A.click(".dk-ein button:has-text('trennen')"); A.click(".dlg button.danger"); A.wait_for_timeout(800); check(len(A.evaluate(LS)) == 2 and A.evaluate("() => JSON.parse(localStorage.getItem('leitwerk.konto.v1')).konto") is None, "Nach dem Trennen bleiben nur die Tickets von diesem Rechner")
    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
