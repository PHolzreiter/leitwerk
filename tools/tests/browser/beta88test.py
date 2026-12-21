# 1.0.3-beta (Paul 21.12.2026): Einführung beim ersten Start.
# Disponent: großes Fenster beim ersten Klick auf „Spiel starten“ ODER „Als Disponent beitreten“ (nur einmal für beide),
# Pilot: eigenes Fenster beim ersten Klick auf „Als Pilot beitreten“. Zuerst die Einstellungen (echte Zeilen aus
# Einstellungen › Einrichten / Pilot), dann das Spiel mit Bildern. Weiter / Zurück / Einführung beenden; Esc schließt.
# Wieder ansehen: Einstellungen › Mein Platz › Bedienung › Einführung. Startseite zeigt die installierte Version.
# Aufruf: python3 beta88test.py <arbeitsordner> <web-build>
import os, re, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]
HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", "..", ".."))
srv = subprocess.Popen([sys.executable, "-m", "http.server", "8988", "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

ZUSTAND = """() => { const f = document.querySelector('.ez-fenster'); if (!f) return null;
  const img = f.querySelector('.ez-bild img');
  return { kopf: (f.querySelector('.ez-kopf') || f).innerText, titel: (f.querySelector('#ez-titel') || {}).innerText || '',
    zeilen: [...f.querySelectorAll('.ez-zeilen .l-srow')].map(r => r.innerText.split('\\n')[0]),
    bild: img ? img.getAttribute('src') : null, bildOk: img ? (img.complete && img.naturalWidth > 0) : null,
    weiter: (f.querySelector('.ez-weiter') || {}).innerText || '' }; }"""
PERS = "() => JSON.parse(localStorage.getItem('leitwerk.persoenlich') || '{}')"

try:
    # 0) Quelltext: keine feste alte Version auf der Startseite und in der Fußleiste
    vorlage = open(os.path.join(REPO, "src", "ui", "hauptmenue", "vorlage.html"), encoding="utf-8").read()
    check(not re.search(r"v0\.\d+\.\d+", vorlage) and "{{versionText}}" in vorlage, "Startseite: Version kommt aus dem Programm (keine feste v0.x)")
    index = open(os.path.join(REPO, "index.html"), encoding="utf-8").read()
    check(re.search(r'<span id="app-version"></span>', index) is not None, "Fußleiste: keine feste Version im HTML")
    bilder = sorted(os.listdir(os.path.join(REPO, "public", "einfuehrung")))
    schritte = open(os.path.join(REPO, "src", "ui", "einfuehrung", "schritte.ts"), encoding="utf-8").read()
    fehlend = [b for b in set(re.findall(r'bild: "([^"]+)"', schritte)) if b not in bilder]
    check(not fehlend, f"alle Bilder der Einführung vorhanden ({len(bilder)} Dateien, fehlend: {fehlend})")
    gross = [b for b in bilder if os.path.getsize(os.path.join(REPO, "public", "einfuehrung", b)) > 200_000]
    check(not gross, f"Bilder klein gehalten (< 200 KB: {gross})")

    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 950})
        A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.add_init_script("if (!sessionStorage.getItem('b88')) { sessionStorage.setItem('b88', '1'); localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true})); }")
        A.goto("http://localhost:8988/?debug&seed=8988&einf"); A.wait_for_timeout(2500)
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1500)
        check(A.evaluate(ZUSTAND) is None, "Einführung nicht schon beim Öffnen des Menüs")

        # 1) Erster Klick auf „Spiel starten“ → Disponenten-Einführung
        A.locator("button.l-nav").nth(0).click(); A.wait_for_timeout(1200)
        z = A.evaluate(ZUSTAND)
        print("   ", z and {k: z[k] for k in ("kopf", "titel", "bild", "weiter")})
        check(z and "disponent" in z["kopf"].lower() and "1 von 12" in z["kopf"], "„Spiel starten“ öffnet die Einführung für Disponenten (12 Schritte)")
        check(z and z["bildOk"], "Willkommen-Bild wird geladen")
        check(z and z["weiter"].startswith("Los"), "erster Knopf heißt „Los geht’s“")

        # 2) Einrichten-Schritte zeigen die echten Einstellungszeilen
        gesehen = []
        for n in range(1, 7):
            A.click(".ez-weiter"); A.wait_for_timeout(900)
            z = A.evaluate(ZUSTAND); gesehen.append((z["titel"], z["zeilen"][:3]))
            check(len(z["zeilen"]) > 0, f"Schritt {n + 1} „{z['titel']}“ hat Einstellungszeilen ({z['zeilen'][:4]})")
        alle = " ".join(" ".join(x[1]) for x in gesehen)
        check("Probeton" in alle and "Anrufer-KI" in alle, "Hören (Probeton) und Anrufer-KI sind dabei")
        ki = dict(gesehen).get("Wer spielt die Anrufer?", [])
        check("Einrichten" in ki and not any("Schlüssel" in r for r in ki), f"lokale KI: Zeile zum Einrichten der lokalen KI, keine Gemini-Zeilen ({ki})")
        # KI auf Gemini → Schlüssel-Zeilen erscheinen im selben Schritt
        A.click(".ez-zurueck, .ez-fuss button:has-text('Zurück')"); A.wait_for_timeout(900)
        z = A.evaluate(ZUSTAND)
        if "Anrufer" in z["titel"]:
            A.click(".ez-zeilen .l-srow:has-text('Anrufer-KI') button:has-text('Gemini')"); A.wait_for_timeout(1500)
            z = A.evaluate(ZUSTAND)
            check(any("Schlüssel" in r for r in z["zeilen"]), f"Gemini gewählt: Schlüssel holen/einfügen direkt im Schritt ({z['zeilen']})")
        else:
            check(False, f"Zurück führt zum KI-Schritt ({z['titel']})")

        # 3) Erklärseiten: Bilder laden, letzter Knopf schließt
        A.locator(".ez-leiste button").nth(7).click(); A.wait_for_timeout(900)
        for n in range(8, 13):
            z = A.evaluate(ZUSTAND); A.wait_for_timeout(300); z = A.evaluate(ZUSTAND)
            check(z["bild"] and z["bildOk"], f"Schritt {n} „{z['titel']}“: Bild {z['bild']} geladen")
            if n < 12: A.click(".ez-weiter"); A.wait_for_timeout(700)
        check(z["weiter"].startswith("Fertig"), f"letzter Schritt: „{z['weiter']}“")
        A.click(".ez-weiter"); A.wait_for_timeout(800)
        check(A.evaluate(ZUSTAND) is None and A.evaluate(PERS).get("einfDispo") is True, "Fertig schließt und merkt „Disponent gesehen“")

        # 4) „Als Disponent beitreten“ zeigt sie nicht noch einmal (hängt mit „Spiel starten“ zusammen)
        A.locator("button.l-nav").nth(1).click(); A.wait_for_timeout(1000)
        check(A.evaluate(ZUSTAND) is None, "„Als Disponent beitreten“: keine zweite Einführung")

        # 5) Pilot: eigene Einführung, Esc schließt und merkt
        A.locator("button.l-nav").nth(2).click(); A.wait_for_timeout(1200)
        z = A.evaluate(ZUSTAND)
        check(z and "pilot" in z["kopf"].lower() and "1 von 10" in z["kopf"], f"„Als Pilot beitreten“ öffnet die Piloten-Einführung ({z and z['kopf']})")
        A.locator(".ez-leiste button").nth(4).click(); A.wait_for_timeout(1000)
        z = A.evaluate(ZUSTAND)
        check("Flugsimulator" in z["titel"] and len(z["zeilen"]) >= 2, f"Pilot: Flugsimulator-Schritt mit Zeilen ({z['zeilen'][:4]})")
        A.locator(".ez-leiste button").nth(3).click(); A.wait_for_timeout(1000)
        z = A.evaluate(ZUSTAND)
        check(any("Sprechtaste" in r for r in z["zeilen"]), f"Pilot: Tasten-Schritt mit Sprechtaste ({z['zeilen'][-3:]})")
        A.keyboard.press("Escape"); A.wait_for_timeout(800)
        check(A.evaluate(ZUSTAND) is None and A.evaluate(PERS).get("einfPilot") is True, "Esc schließt die Einführung und merkt „Pilot gesehen“")
        A.locator("button.l-nav").nth(0).click(); A.wait_for_timeout(600); A.locator("button.l-nav").nth(2).click(); A.wait_for_timeout(1000)
        check(A.evaluate(ZUSTAND) is None, "Pilot: kein zweites Mal")

        # 6) „Einführung beenden“ merkt sich das auch (neuer Spieler, Disponent)
        A.evaluate("() => window.__lw.setzePers({ einfDispo: false })")
        A.locator("button.l-nav").nth(1).click(); A.wait_for_timeout(1000)
        check(A.evaluate(ZUSTAND) is not None, "zurückgesetzt: Einführung kommt wieder")
        A.click(".ez-fuss >> text=Einführung beenden"); A.wait_for_timeout(800)
        check(A.evaluate(ZUSTAND) is None and A.evaluate(PERS).get("einfDispo") is True, "„Einführung beenden“ schließt und merkt")

        # 7) Wieder ansehen: Einstellungen › Mein Platz › Bedienung › Einführung
        A.evaluate("() => { window.__lw.hauptmenue.schliessen(false); window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' }); }"); A.wait_for_timeout(1500)
        A.click(".l-tab:has-text('Mein Platz')"); A.wait_for_timeout(800)
        A.click(".l-spage:has-text('Bedienung')"); A.wait_for_timeout(800)
        A.click(".l-srow:has-text('Einführung') button:has-text('Pilot')"); A.wait_for_timeout(1200)
        z = A.evaluate(ZUSTAND)
        check(z and "pilot" in z["kopf"].lower(), "Bedienung › Einführung › Pilot öffnet sie wieder")
        A.keyboard.press("Escape"); A.wait_for_timeout(600)
        A.click(".l-srow:has-text('Einführung') button:has-text('Disponent')"); A.wait_for_timeout(1200)
        z = A.evaluate(ZUSTAND)
        check(z and "disponent" in z["kopf"].lower(), "Bedienung › Einführung › Disponent öffnet sie wieder")
        A.keyboard.press("Escape"); A.wait_for_timeout(500)
        b.close()

    # 8) Ohne ?einf (automatische Tests) stört die Einführung nie
    with sync_playwright() as p:
        b = p.chromium.launch(); A = b.new_page(viewport={"width": 1500, "height": 950})
        A.add_init_script("localStorage.setItem('leitwerk.persoenlich', JSON.stringify({einfuehrung: true, statistikHinweis: true}))")
        A.goto("http://localhost:8988/?debug&seed=8988"); A.wait_for_timeout(2500)
        A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1200)
        A.locator("button.l-nav").nth(0).click(); A.wait_for_timeout(1000)
        check(A.evaluate(ZUSTAND) is None, "Tests ohne ?einf: keine Einführung")
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
