# Discord-Konto (Paul 29.12.2026): verbinden, Tickets und Spielwerte übertragen, offline, Kontowechsel, trennen
# Die Schnittstelle von leitwerk.org ist nachgestellt – es geht nichts ins echte Netz.
# Aufruf: python3 beta93test.py <arbeitsordner> <web-build>
import datetime, hashlib, json, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]
import os, time as _zeit; os.environ["TZ"] = "UTC"; _zeit.tzset()   # das Konto zählt die Tage nach UTC, sonst scheitert der Test zwischen 0 und 2 Uhr
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8995", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []; rufe = []; fremd = []
netz = {"da": True}; geraete = {}   # Prüfsumme → Konto; was die nachgestellte Website kennt
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

CORS = {"access-control-allow-origin": "*", "access-control-allow-headers": "authorization, content-type", "access-control-allow-methods": "GET, POST, OPTIONS"}
def api(rq):
    r = rq.request; was = r.url.split("/tickets/api/")[-1]
    if r.method == "OPTIONS": return rq.fulfill(status=204, headers=CORS)
    if not netz["da"]: return rq.abort()
    s = (r.headers.get("authorization") or "").removeprefix("Bearer "); ps = hashlib.sha256(s.encode()).hexdigest(); k = geraete.get(ps)
    inhalt = json.loads(r.post_data) if r.post_data else None
    rufe.append({"was": was, "url": r.url, "schluessel": s, "konto": k and k["name"], "inhalt": inhalt})
    aus = lambda j, st=200: rq.fulfill(status=st, headers=CORS, content_type="application/json", body=json.dumps(j))
    if was == "konto": return aus({"verbunden": True, **k} if k else {"verbunden": False})
    if not k: return aus({"fehler": "Nicht verbunden"}, 401)
    if was == "tickets": return aus({"neu": len(inhalt)})
    if was == "spielwerte": return aus({"tage": len(inhalt["tage"])})
    if was == "trennen": geraete.pop(ps); return aus({"ok": True})
    return aus({"fehler": "?"}, 404)
def dienst(rq):
    if rq.request.url.endswith("/api/status"):
        return rq.fulfill(status=200, headers=CORS, content_type="application/json", body=json.dumps({"tickets": [{"nr": t["nr"], "status": "eingebaut", "version": "1.0.4-beta", "antwort": "Danke, ist drin."} for t in json.loads(rq.request.post_data)["tickets"]]}))
    return rq.fulfill(status=200, headers=CORS, content_type="application/json", body="{}")

tag = lambda n: (datetime.date.today() - datetime.timedelta(days=n)).isoformat()
W = lambda **k: {**{x: 0 for x in ("ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb")}, "arten": [], "sims": [], **k}
TICKETS = [{"id": f"t{n}", "nr": n, "geheim": f"g{n}", "art": "idee", "titel": f"Wunsch {n}", "erstellt": 1, "status": "eingegangen"} for n in (11, 12)]
STAT = {"tage": {tag(1): W(ges=3600, dispo=1800, nf=4, anrufe=5), tag(2): W(ges=600, pilot=600, pEins=1), tag(500): W(ges=6000, nf=9)}, "kennung": {}, "gezaehlt": {}}
INIT = f"""window.__kontoTest = true; window.__auf = []; window.open = (u) => {{ window.__auf.push(u); return window.__browserZu ? null : {{}}; }};
if (!localStorage.getItem('b93')) {{ localStorage.setItem('b93', '1');
  localStorage.setItem('leitwerk.persoenlich', JSON.stringify({{ einfuehrung: true, statistikHinweis: true }}));
  localStorage.setItem('lw.tickets', {json.dumps(json.dumps(TICKETS))}); localStorage.setItem('leitwerk.statistik.v1', {json.dumps(json.dumps(STAT))}); }}"""
KONTO = "() => JSON.parse(localStorage.getItem('leitwerk.konto.v1') || '{}')"
AB = "() => window.__lw.konto.abgleichen()"
von = lambda was, ab=0: [r for r in rufe[ab:] if r["was"] == was]
def tage(r): return {t["tag"]: t for x in r for t in x["inhalt"]["tage"]}

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950})
        ctx.route("https://leitwerk.org/**", lambda rq: api(rq) if "/tickets/api/" in rq.request.url else (fremd.append(rq.request.url), rq.abort()))
        ctx.route("https://*.workers.dev/**", dienst); ctx.add_init_script(INIT)
        A = ctx.new_page(); A.set_default_timeout(5000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}")); A.on("console", lambda m: logs.append(f"KONSOLE {m.text}") if re.search(r"[0-9a-f]{64}", m.text) else None)
        A.goto("http://localhost:8995/?debug&seed=93"); A.wait_for_timeout(2500)
        text = lambda s: A.inner_text(s)
        def einstellungen(seite):
            A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' })"); A.wait_for_timeout(1200)
            for reiter in A.locator(".l-tab:visible").all():
                if A.locator(f".l-spage:visible:has-text('{seite}')").count(): break
                reiter.click(); A.wait_for_timeout(400)
            A.locator(f".l-spage:visible:has-text('{seite}')").first.click(); A.wait_for_timeout(700); return A.evaluate("() => document.body.innerText")

        def discordseite():
            einstellungen("Bedienung"); A.click(".l-srow:has-text('Discord-Konto') button:has-text('Öffnen')"); A.wait_for_timeout(800); return A.evaluate("() => document.body.innerText")

        # 1) Prüfsumme und Code
        for t in ("0" * 64, "", "äöü" * 40, "x" * 55, "x" * 56, "x" * 64):
            r = A.evaluate("(t) => window.__lw.konto.pruefsummeUndCode(t)", t)
            if r["pruefsumme"] != hashlib.sha256(t.encode()).hexdigest(): check(False, f"Prüfsumme für {len(t)} Zeichen")
        r = A.evaluate("(t) => window.__lw.konto.pruefsummeUndCode(t)", "0" * 64)
        check(r == {"pruefsumme": "60e05bd1b195af2f94112fa7197a5c88289058840ce7c6df9693756bc6250f55", "code": "60E-05B"}, "Prüfsumme und Code wie im Auftrag")

        # 2) Ohne Konto: kein Aufruf, kein Stand, keine Werte
        A.evaluate(AB); check(not rufe, "Ohne Konto geht nichts an die Schnittstelle")
        t = einstellungen("Meine Statistik"); check("Mit Discord anmelden" in t and "Anonyme Spielstatistik senden" in t and "Selbst disponiert" not in t, "Meine Statistik ohne Konto: Anmelden statt Werte"); A.screenshot(path=f"{S}/b93_statistik_ohne.png")
        t = discordseite(); check("nicht verbunden" in t and "Beitreten" in t, "Einstellungen › Discord: nicht verbunden"); A.screenshot(path=f"{S}/b93_einst_ohne.png")

        # 3) Verbinden: Adresse, Code, warten, abbrechen
        A.click(".l-srow button:visible:has-text('Mit Discord anmelden')"); A.wait_for_selector(".dk"); A.screenshot(path=f"{S}/b93_dialog_ohne.png")
        check("Datenschutz" in text(".dk") and "freiwillig" in text(".dk"), "Erklärung und Datenschutz vor dem Anmelden")
        A.click(".dk button:has-text('Mit Discord anmelden')"); A.wait_for_selector(".dk-code"); auf = A.evaluate("() => window.__auf")
        check(len(auf) == 1 and re.fullmatch(r"https://leitwerk\.org/tickets#verbinden=[0-9a-f]{64}", auf[0]), "Browser bekommt genau die Adresse mit der Prüfsumme")
        ps = auf[0][-64:]; check(text(".dk-code") == f"{ps[:3]}-{ps[3:6]}".upper(), f"Code passt zur Prüfsumme ({text('.dk-code')})"); A.screenshot(path=f"{S}/b93_dialog_code.png")
        A.wait_for_timeout(3600); check(len(von("konto")) >= 1 and not A.evaluate(KONTO).get("konto"), "Wartet und speichert vor der Bestätigung keinen Schlüssel")
        A.evaluate("() => { window.__browserZu = true; }"); A.click("button:has-text('Browser noch einmal öffnen')"); A.wait_for_selector(".dk-adresse")
        check(text(".dk-adresse") == auf[0], "Browser geht nicht auf: Adresse zum Kopieren"); A.evaluate("() => { window.__browserZu = false; }")
        A.click(".dk button:has-text('Abbrechen')"); A.wait_for_timeout(300); n = len(rufe); A.wait_for_timeout(3600)
        check(len(rufe) == n and A.locator(".dk button:has-text('Mit Discord anmelden')").count() == 1, "Abbrechen beendet das Warten")

        # 4) Bestätigt: Tickets und Tage gehen mit
        def anmelden(name, nummer):
            A.click(".dk button:has-text('Mit Discord anmelden')"); A.wait_for_selector(".dk-code"); u = A.evaluate("() => window.__auf.at(-1)"); geraete[u[-64:]] = {"name": name, "nummer": nummer}
            A.wait_for_selector(".dk-dlg .dg-kopf, .mh-meine-wrap .dk-verbunden", timeout=12000); A.wait_for_timeout(1200)
        n = len(rufe); anmelden("Bauli", "LW-001"); s1 = A.evaluate(KONTO)["konto"]
        check("Bauli" in text(".dg-kopf") and "LW-001" in text(".dg-kopf"), "Verbunden als Bauli, LW-001"); A.screenshot(path=f"{S}/b93_dialog_verbunden.png")
        tk = von("tickets", n); check(len(tk) == 1 and tk[0]["inhalt"] == [[11, "g11"], [12, "g12"]], f"Alle Tickets übertragen ({[x['inhalt'] for x in tk]})")
        sw = von("spielwerte", n); d = tage(sw)
        check(d.get(tag(1)) == {"tag": tag(1), "min": {"ges": 60, "dispo": 30, "pilot": 0, "flug": 0}, "n": {"nf": 4, "kt": 0, "sek": 0, "anrufe": 5, "pEins": 0, "pUeb": 0}}, "Werte vor dem Anmelden kommen mit, in ganzen Minuten")
        check(tag(2) in d and tag(500) not in d and re.fullmatch(r"[0-9a-f]{32}", sw[0]["inhalt"]["geraet"]) is not None, "Kein Tag älter als 400 Tage, eigene Geräte-Kennung")
        check(re.fullmatch(r"[0-9a-f]{64}", s1["schluessel"]) is not None and s1["schluessel"] not in "".join(r["url"] for r in rufe) + "".join(A.evaluate("() => window.__auf")), "Schlüssel steht in keiner Adresse")
        n = len(rufe); A.evaluate(AB); check(not von("tickets", n) and not set(tage(von("spielwerte", n))) - {tag(0)}, "Unverändertes geht nicht noch einmal hinaus")

        # 5) Oberfläche mit Konto
        A.click(".ska [data-zu]"); t = einstellungen("Meine Statistik"); check("disponiert" in t.lower() and "auch in dein Discord-Konto" in t, "Meine Statistik zeigt Werte"); A.screenshot(path=f"{S}/b93_statistik_mit.png")
        discordseite(); A.screenshot(path=f"{S}/b93_einst_mit.png")
        check(A.evaluate("() => window.__lw.konto.tickets.meine()[0].antwort") == "Danke, ist drin.", "Stand und Antwort geholt")

        # 6) Offline: bleibt verbunden, danach nachgeholt
        SPIELEN = "([t, w]) => { const T = window.__lw.statistik.test.daten(); Object.assign(T.tage[t] ??= { ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] }, w); localStorage.setItem('leitwerk.statistik.v1', JSON.stringify(T)); }"
        netz["da"] = False; A.evaluate(SPIELEN, [tag(1), {"nf": 6}]); r = A.evaluate(AB); check(r == "netz" and A.evaluate(KONTO)["konto"]["name"] == "Bauli", "Ohne Internet bleibt das Konto verbunden")
        netz["da"] = True; n = len(rufe); A.evaluate(AB); check(tage(von("spielwerte", n)).get(tag(1), {}).get("n", {}).get("nf") == 6, "Mit Internet wird die Tagessumme nachgeholt")

        # 7) Trennen und anderes Konto: nur Neues, nichts doppelt
        A.click(".l-srow button:visible:has-text('Mein Konto')"); A.click(".ska-wer"); A.click(".dk-ein button:has-text('trennen')"); A.click(".dlg button.danger"); A.wait_for_selector(".dk button:has-text('Mit Discord anmelden')")
        check(not geraete and A.evaluate(KONTO)["konto"] is None, "Trennen: auf der Website und hier weg")
        A.evaluate(SPIELEN, [tag(1), {"nf": 7}]); n = len(rufe); A.evaluate(AB); check(len(rufe) == n, "Getrennt geht nichts hinaus")
        A.evaluate("() => { const t = window.__lw.konto.tickets; t.setzen([...t.meine(), { id: 't13', nr: 13, geheim: 'g13', art: 'idee', titel: 'Wunsch 13', erstellt: 1, status: 'eingegangen' }]); }")
        n = len(rufe); anmelden("Zweites Konto", None); s2 = A.evaluate(KONTO)["konto"]; d = tage(von("spielwerte", n))
        check("Zweites Konto" in text(".dg-kopf") and "LW-" not in text(".dg-kopf"), "Ohne Dienstnummer nur der Name")
        check(s2["schluessel"] != s1["schluessel"] and s2["geraet"] != s1["geraet"], "Neuer Schlüssel und neue Geräte-Kennung")
        check([x["inhalt"] for x in von("tickets", n)] == [[[13, "g13"]]], "Zweites Konto bekommt nur das neue Ticket")
        check(d.get(tag(1), {}).get("n", {}).get("nf") == 1 and d[tag(1)]["min"]["ges"] == 0 and tag(2) not in d, "Zweites Konto bekommt nur, was danach dazukam")

        # 8) Auf der Website getrennt (401)
        geraete.clear(); A.evaluate(SPIELEN, [tag(1), {"nf": 9}]); r = A.evaluate(AB); A.wait_for_timeout(300)
        check(r == "getrennt" and A.evaluate(KONTO)["konto"] is None and A.locator(".dk button:has-text('Mit Discord anmelden')").count() == 1, "Auf der Website getrennt: hier nicht mehr verbunden")

        # 9) Trennen ohne Internet
        anmelden("Bauli", "LW-001"); netz["da"] = False; A.click(".ska-wer"); A.click(".dk-ein button:has-text('trennen')"); A.click(".dlg button:text-is('Trennen') >> nth=-1"); A.wait_for_selector("text=Kein Internet")
        check(A.evaluate(KONTO)["konto"] is not None, "Trennen ohne Internet fragt zuerst"); A.click("button:has-text('Trotzdem trennen')"); A.wait_for_timeout(500)
        check(A.evaluate(KONTO)["konto"] is None, "Trotzdem trennen"); netz["da"] = True

        # 10) Mithelfen › Meine Tickets ohne Konto
        A.click(".dlg button:has-text('Schließen')"); A.evaluate("() => window.__lw.konto.mithelfen({ reiter: 'meine' })"); A.wait_for_selector(".mh-ticket"); A.wait_for_timeout(400); t = text(".mh-meine-wrap")
        check("Mit Discord anmelden" in t and "Wunsch 11" in t and "gesendet" in t and "Danke, ist drin" not in t and "eingebaut" not in t, "Meine Tickets ohne Konto: Liste ohne Stand und Antwort"); A.screenshot(path=f"{S}/b93_tickets_ohne.png")
        A.wait_for_timeout(200); anmelden("Bauli", "LW-001"); A.wait_for_timeout(600); t = text(".mh-meine-wrap"); check("Danke, ist drin" in t and "eingebaut" in t, "Mit Konto sind Stand und Antwort da"); A.screenshot(path=f"{S}/b93_tickets_mit.png")
        check(not fremd, f"Keine andere Adresse aufgerufen {fremd[:2]}")
    for l in logs: print("   ", l[:200])
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
