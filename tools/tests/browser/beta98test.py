# „Meine Tickets“ in „Mein Konto“: Liste, Stand, Antwort, Zurück/Esc, Neu-Punkt, Fenstergrößen (Paul 30.12.2026)
# Die Schnittstelle von leitwerk.org ist nachgestellt.
# Aufruf: python3 beta98test.py <arbeitsordner> <web-build>
import datetime, json, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; WEB = 9007
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(WEB), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []; rufe = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1
tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
SPALTEN = ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")
profil = {"bild": None, "seit": tag(100), "rolle": None, "zeigen": True, "nummern": [], "werte": {x: 0 for x in SPALTEN}}; netz = {"da": True}
CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if "/tickets/api/" not in r.url: return rq.abort()
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    rufe.append((was, json.loads(r.post_data) if r.post_data else None))
    if not netz["da"]: return rq.abort()
    aus = {"konto": {"verbunden": True, "name": "Bauli", "nummer": "LW-001"}, "spielwerte": {"tage": 1}, "zeigen": {"ok": True}, "tickets": {"neu": 0}}[was]
    rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({**aus, "profil": profil}))
KONTO = {"konto": {"schluessel": "a" * 64, "name": "Bauli", "nummer": "LW-001", "geraet": "b" * 32, "tickets": [], "tage": {}}}
INIT = f"""window.__kontoTest = true; if (!localStorage.getItem('b98')) {{ localStorage.setItem('b98', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true }})); localStorage.setItem('leitwerk.konto.v1', {json.dumps(json.dumps(KONTO))}); }}"""
PASST = """() => { const r = (e) => e.getBoundingClientRect(), s = document.querySelector('.ska'), aus = [];
  for (const e of s.querySelectorAll('.ska-schau :is(h2,p,b,small,.dg-karte), .ska > header *')) { const k = r(e); if (k.left < -1 || k.right > innerWidth + 1) aus.push(e.className + e.textContent.slice(0, 20)); }
  const k = r(s), z = document.querySelector('.ska-schau'); if (k.width !== innerWidth || k.height !== innerHeight || r(document.querySelector('.ska-reihe')).bottom > innerHeight + 1 || z.scrollWidth > z.clientWidth + 1) aus.push('Rahmen'); return aus; }"""
GEWAEHLT = "() => document.querySelector('.ska-reihe [aria-pressed=true]').dataset.stueck"
try:
    with sync_playwright() as p:
        b = p.chromium.launch(args=["--autoplay-policy=no-user-gesture-required"]); ctx = b.new_context(viewport={"width": 1500, "height": 950}, reduced_motion="no-preference")
        ctx.route("https://leitwerk.org/**", api); ctx.route("https://*.workers.dev/**", lambda r: r.abort()); ctx.add_init_script(INIT)
        A = ctx.new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(str(e))); A.goto(f"http://localhost:{WEB}/?debug&seed=98"); A.wait_for_timeout(2500)
        A.evaluate("() => { document.querySelectorAll('.gross-overlay').forEach(o => o.hidden = true); const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; window.__lw.kiPrefsSetzen({ aktiv: false }); }")
        AB = "() => window.__lw.konto.abgleichen()"; AUF = "() => window.__lw.konto.dialog()"; bild = lambda n: (A.wait_for_timeout(500), A.screenshot(path=f"{S}/b98_{n}.png"))

        HM = "() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"; text = lambda x: A.inner_text(x); wahl = lambda: A.evaluate("() => document.querySelector('.ska-tickets [aria-pressed=true] b').textContent")
        A.evaluate(AB); A.wait_for_timeout(300)

        # 1) Noch keine Tickets
        A.evaluate(AUF); A.click(".ska [data-tickets]"); check("Noch keine Tickets" in text(".ska-tickets") and A.locator(".ska-reihe:visible, .ska-tickets nav:visible").count() == 0, "Ohne Tickets steht da, wie man eines schreibt"); bild("leer")
        profil["nummern"] = [70, 71]; A.evaluate(AB); A.wait_for_timeout(400); check("Deine 2 Tickets stehen auf leitwerk.org" in text(".ska-tickets"), "Nur auf der Website geschrieben: Hinweis dorthin")
        A.keyboard.press("Escape"); check(A.locator(".ska-reihe:visible").count() == 1 and A.locator(".ska").count() == 1, "Esc führt zuerst zur Sammlung"); A.keyboard.press("Escape"); check(A.locator(".dlg-overlay .ska").count() == 0, "Noch einmal Esc schließt")

        # 2) Mehrere Tickets, zwei mit neuem Stand
        profil["nummern"] = [70, 11, 12, 13, 14, 15]
        A.evaluate("""() => { const t = Date.now() - 864e5 * 9, m = (id, nr, art, titel, status, x = {}) => ({ id, nr, geheim: 'x', art, titel, erstellt: t + nr * 1e7, status, ...x });
          localStorage.setItem('lw.tickets', JSON.stringify([{ id: 'w1', art: 'idee', titel: 'Wartet noch', erstellt: Date.now(), status: 'wartet', eingabe: { art: 'idee', titel: 'Wartet noch' } }, m('a', 15, 'idee', 'Mehr Wetter auf der Karte', 'eingegangen'), m('b', 14, 'fehler', 'Funk bricht nach dem Pausieren ab und kommt erst nach einem Neustart wieder zurück', 'in_arbeit'),
            m('c', 13, 'fahrzeug', 'Fahrzeug fehlt: Muster-401 (Ortsstelle Musterdorf)', 'rueckfrage', { neu: true, antwort: 'Danke! Weißt du auch, zu welchen Zeiten das Fahrzeug besetzt ist?' }), m('d', 12, 'poi', 'Einkaufszentrum <b>Nord</b>', 'eingebaut', { neu: true, version: '1.0.4-beta', antwort: 'Ist drin.\\nDanke für den Hinweis!' }), m('e', 11, 'idee', 'Andere Schrift', 'abgelehnt', { antwort: 'Wir bleiben bei unserer.' })])); }""")
        A.reload(); A.wait_for_timeout(2500); A.evaluate(AB); A.evaluate(HM); A.wait_for_timeout(6000)
        check(A.locator(".dk-knopf > i").count() == 1, "Profilknopf im Hauptmenü zeigt einen Punkt"); bild("menue")
        A.evaluate(AUF); A.wait_for_selector(".ska"); check(text(".ska [data-tickets] i") == "2", "Knopf „Meine Tickets“ zählt 2 neue"); A.wait_for_timeout(700); bild("knopf")
        A.click(".ska [data-tickets]"); A.wait_for_timeout(300); t = text(".ska-tickets section"); check("Muster-401" in t and "Wir brauchen noch etwas von dir" in t and "besetzt ist" in t and A.locator("[data-seite='/neu?zu=13']").count() == 1, "Zuerst das neue Ticket mit Antwort und „Rückfrage beantworten“"); bild("rueckfrage")
        t = text(".ska-tickets nav"); check(t.index("Offen") < t.index("Wartet noch") < t.index("Abgeschlossen") < t.index("Eingebaut in 1.0.4-beta") and "Ein weiteres Ticket hast du nicht auf diesem Rechner" in t and A.locator(".ska-tickets em").count() == 1, "Liste: offen, abgeschlossen, Neu, Hinweis auf die Website")
        check(A.locator(".dk-knopf > i").count() == 0 and not A.evaluate("() => JSON.parse(localStorage.getItem('lw.tickets')).some(t => t.neu)"), "Angesehen: der Punkt ist weg")
        A.keyboard.press("ArrowDown"); check("Einkaufszentrum <b>Nord</b>" == wahl() and "Ist drin." in text(".ska-antwort") and A.locator(".ska-tickets em").count() == 0, "Pfeil runter: nächstes Ticket, Text bleibt Text"); bild("eingebaut")
        A.click("[data-ticket=w1]"); A.click("[data-verwerfen]"); A.wait_for_timeout(200); check("Wartet noch" not in text(".ska-tickets") and wahl(), "Nicht gesendetes Ticket verwerfen")
        A.click(".ska [data-tickets]"); check(A.locator(".ska-reihe:visible").count() == 1 and "Meine Tickets" in text(".ska [data-tickets]"), "„Meine Sammlung“ führt zurück")
        A.keyboard.press("ArrowRight"); check(A.evaluate(GEWAEHLT) == "dienst", "In der Sammlung blättern die Pfeile wie vorher"); A.keyboard.press("Escape"); A.wait_for_timeout(400)

        # 3) Vom Mithelfen-Fenster direkt zu den Tickets
        if A.locator(".l-splash").count(): A.locator(".l-splash").click(); A.wait_for_function("() => !document.querySelector('.l-splash')")
        A.click("button[aria-controls=l-hilfe]"); A.wait_for_timeout(900); t = text("#l-hilfe"); check("5 Tickets, 3 davon offen" in t and "Andere Schrift" not in t, "Mithelfen zeigt nur die Anzahl"); bild("mithelfen")
        A.click("#l-hilfe button:has-text('Ansehen')"); A.wait_for_timeout(700); check(A.locator(".ska-tickets:visible").count() == 1, "„Ansehen“ öffnet das Profil bei den Tickets")

        # 4) Fenstergrößen, viele Tickets
        A.evaluate("() => { const l = JSON.parse(localStorage.getItem('lw.tickets')); for (let i = 0; i < 40; i++) l.push({ ...l[0], id: 'v' + i, nr: 100 + i, titel: 'Wunsch Nummer ' + i }); l[2].antwort = 'Lange Antwort. '.repeat(120); localStorage.setItem('lw.tickets', JSON.stringify(l)); }"); A.click(".ska [data-zu]"); check(A.locator(".dlg-overlay .ska").count() == 0, "Dann schließt „Zurück“ gleich"); A.wait_for_timeout(300); A.evaluate("() => window.__lw.konto.dialog(true)"); A.click("[data-ticket=c]")
        for w, h in ((1280, 720), (900, 600), (2560, 1440), (3440, 1440), (420, 760)):
            A.set_viewport_size({"width": w, "height": h}); A.wait_for_timeout(400)
            r = A.evaluate("""() => { const aus = [], q = (s) => document.querySelector(s), nav = q('.ska-tickets nav'), s = q('.ska-tickets section'); for (const x of [nav, s]) { const k = x.getBoundingClientRect(); if (x.scrollWidth > x.clientWidth + 1 || k.right > innerWidth || k.bottom > innerHeight || k.height < 120 || x.scrollHeight <= x.clientHeight - 1) aus.push(x.tagName); }
              if (nav.scrollHeight <= nav.clientHeight) aus.push('Liste scrollt nicht'); const k = [...document.querySelectorAll('.ska > header > *')].map((e) => e.getBoundingClientRect()); for (const a of k) { if (a.left < 0 || a.right > innerWidth) aus.push('Kopf'); for (const b of k) if (a !== b && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) aus.push('Kopf überlappt'); } return aus; }""")
            check(not r, f"{w} × {h} {r or ''}"); A.screenshot(path=f"{S}/b98_{w}.png")
    for l in logs: print("   ", l[:300])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
