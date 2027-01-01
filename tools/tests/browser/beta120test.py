# Einführungen hintereinander (Paul, 01.01.2027): „Mit Freunden“ kommt beim ersten „Multiplayer“, „Als Disponent beitreten“ oder
# „Als Pilot beitreten“, fehlt die erste Einführung noch, gleich danach. Dazu „Einführung wiederholen“ in den drei Menüs.
# Aufruf: python3 beta120test.py <arbeitsordner> <web-build>; Bilder: LW_BILDER=<ordner>
import os, subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; BILDER = os.environ.get("LW_BILDER"); PORT = 9120
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
def bild(A, n):
    if BILDER: A.screenshot(path=os.path.join(BILDER, n + ".png"))
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        def seite(pers="", groesse=(1500, 950)):
            A = b.new_context(viewport={"width": groesse[0], "height": groesse[1]}).new_page(); A.set_default_timeout(8000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
            A.add_init_script("if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'dunkel', einfuehrung: true, statistikHinweis: true" + pers + "})); }")
            A.goto(f"http://localhost:{PORT}/?debug&seed=9120&einf"); A.wait_for_timeout(2300)
            A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false })"); A.wait_for_timeout(1300); return A
        kopf = lambda A: A.inner_text(".ez-art").lower() if A.locator(".ez-fenster").count() else None
        menue = lambda A, i: (A.locator("button.l-nav").nth(i).click(), A.wait_for_timeout(900))
        zu = lambda A: (A.click(".ez-beenden"), A.wait_for_timeout(700))
        # 1) Neuer Spieler tritt gleich bei: erst die passende, gleich danach „Mit Freunden“
        for i, art in ((1, "disponent"), (2, "pilot")):
            A = seite(); menue(A, i); check(art in (kopf(A) or ""), f"{art}: zuerst die eigene Einführung ({kopf(A)})")
            zu(A); check("freunden" in (kopf(A) or ""), f"{art}: gleich danach „Mit Freunden“ ({kopf(A)})"); zu(A); check(kopf(A) is None, f"{art}: dann ist Schluss")
            menue(A, i); menue(A, i); check(kopf(A) is None, f"{art}: kommt nicht noch einmal"); A.context.close()
        # 2) Allein: nur eine; später Multiplayer: nur „Mit Freunden“
        A = seite(); menue(A, 0); check("disponent" in kopf(A), "Spiel starten: Disponent"); zu(A); check(kopf(A) is None, "allein: kein „Mit Freunden“")
        check(A.locator(".l-item.open .l-ew button").all_inner_texts() == ["Einführung wiederholen"], "allein: ein Knopf"); bild(A, "einf-solo")
        A.click(".l-seg:has-text('Multiplayer')"); A.wait_for_timeout(900); check("freunden" in kopf(A), "Multiplayer eingeschaltet: „Mit Freunden“"); zu(A)
        k = A.locator(".l-item.open .l-ew button"); check(k.all_inner_texts() == ["Disponent", "Mit Freunden"], "Multiplayer: beide zum Wiederholen"); bild(A, "einf-multi")
        # 3) Wiederholen öffnet genau die eine
        k.nth(0).click(); A.wait_for_timeout(700); check("disponent" in kopf(A), "Wiederholen: Disponent"); zu(A); check(kopf(A) is None, "Wiederholen: danach kommt nichts mehr")
        k.nth(1).click(); A.wait_for_timeout(700); check("freunden" in kopf(A), "Wiederholen: Mit Freunden"); zu(A)
        menue(A, 2); check("pilot" in kopf(A), "Pilot fehlt noch: kommt allein"); zu(A); check(kopf(A) is None, "„Mit Freunden“ war schon da")
        A.locator(".l-item.open .l-ew button").nth(0).click(); A.wait_for_timeout(700); check("pilot" in kopf(A), "Pilot wiederholen"); zu(A); bild(A, "einf-pilot"); A.context.close()
        # 4) Kleine Fenster: nichts läuft hinaus, der Spielmodus bleibt bedienbar
        for g in ((1000, 700), (1280, 720)):
            A = seite(", einfDispo: true, einfPilot: true, einfFreunde: true", g)
            for i in (0, 1, 2):
                if i: A.keyboard.press("Escape"); A.wait_for_timeout(700)
                menue(A, i)
                if i == 0: A.click(".l-seg:has-text('Multiplayer')"); A.wait_for_timeout(500); bild(A, f"einf-klein-{g[0]}")
                r = A.evaluate("() => { const o = document.querySelector('.l-item.open'), q = o.getBoundingClientRect(), m = o.querySelector('.l-smodus')?.getBoundingClientRect(); const k = [...o.querySelectorAll('.l-ew')].map(x => x.getBoundingClientRect()); return k.length === 1 && k.every(x => x.left >= q.left && x.right <= q.right && x.bottom <= q.bottom && x.width > 0 && (!m || x.height < 24)) && (!m || m.right <= q.right); }")
                check(r, f"{g[0]}×{g[1]}, Menü {i + 1}: Knopf passt hinein")
            bild(A, f"einf-klein-pilot-{g[0]}"); A.context.close()
        b.close()
    for l in logs: print("   ", l)
    check(not logs, f"keine Seitenfehler ({len(logs)})")
finally:
    srv.terminate()
print("FERTIG", "FEHLER:", fails)
