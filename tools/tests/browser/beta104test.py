# 1.0.5-beta (Spielertest 30.12.2026), Leitstelle anpassen: Bearbeiten-Seiten verwechseln keine Einträge mehr, Kurven und
# Tabelle des Einsatzaufkommens wirken, Uhrzeiten im Dienstplan lassen sich tippen, Orte-Datei wird als Orte erkannt,
# Eingabefelder sind auch bei hellem Farbschema lesbar (Hauptmenü und Spielmenü).
# Aufruf: python3 beta104test.py <arbeitsordner> <web-build>
import os, signal, subprocess, sys, tempfile, time
from playwright.sync_api import sync_playwright
S = sys.argv[1]; DIST = sys.argv[2]; PORT, REL = 9015, 9115
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
# Relay für „Mehrspieler-Spiel verlassen“
tmp = tempfile.mkdtemp(prefix="lw-relay104-"); log = open(os.path.join(tmp, "w.log"), "w")
relay = subprocess.Popen(["npx", "--yes", "wrangler@3", "dev", "--port", str(REL), "--inspector-port", "9215", "--local", "--persist-to", tmp], cwd=os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "..", "relay")), stdout=log, stderr=subprocess.STDOUT, start_new_session=True)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1

FZ = "() => window.__lw.store.list('vehicles').map((v) => ({ id: v.id, funk: v.funkrufname, kurz: v.kurzname, her: v.herkunft, plan: v.dienstplan }))"
SET = "() => { const s = window.__lw.store.settings; return JSON.parse(JSON.stringify({ stunden: s.stunden, stufen: s.stufenStunden || null, acn: s.acnStunden || null, schwere: s.schwere, nach: s.verteilungNach || 'stufe', fg: s.funkgruppe })); }"
ZAHL = "() => Object.fromEntries(['stations', 'vehicles', 'hospitals', 'pois', 'templates'].map((k) => [k, window.__lw.store.list(k).length]))"
# Kontrast Schrift/Hintergrund jedes sichtbaren Feldes (halb durchsichtiger Hintergrund liegt auf dem dunklen Menü)
KONTRAST = r"""() => { const z = (c) => { const m = c.match(/[\d.]+/g).map(Number); return m.length < 4 ? [...m, 1] : m; };
  const l = (r) => { const f = r.slice(0, 3).map((x) => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
  return [...document.querySelectorAll('.hm-wurzel, .smw-wurzel')].flatMap((w) => [...w.querySelectorAll('input:not([type=range]):not([type=color]):not([type=checkbox]), select, textarea')]).filter((e) => e.offsetParent && e.getBoundingClientRect().height > 4).map((e) => {
    const s = getComputedStyle(e), a = z(s.backgroundColor), b = [0, 1, 2].map((i) => a[i] * a[3] + [17, 18, 22][i] * (1 - a[3]));
    const x = l(z(s.color)), y = l(b); return { was: e.getAttribute('aria-label') || e.placeholder || e.className, k: Math.round((Math.max(x, y) + .05) / (Math.min(x, y) + .05) * 10) / 10 }; }); }"""

def seite(A, g, p):
    for wurzel in (".smw-wurzel", ".hm-wurzel"):
        if A.locator(wurzel).count(): break
    W = A.locator(wurzel)
    W.locator(f".l-tab:visible:has-text('{g}')").first.click(); A.wait_for_timeout(150)
    W.locator(f".l-spage:visible:has-text('{p}')").first.click(); A.wait_for_timeout(350)
def zeile(A, n): return A.locator(".l-tbl .l-tr:not(.l-thead):visible").nth(n)
def auf(A, n): zeile(A, n).locator(".l-tedit").click(); A.wait_for_timeout(300)
def feld(A, name): return A.locator(f"[aria-label='{name}']:visible").first
def knopf(A, text): A.locator(f".l-sscroll button:visible:has-text('{text}')").first.click(); A.wait_for_timeout(300)
def zurueck(A): A.locator(".l-zurueck:visible, .l-back:visible, .l-sback:visible").first.click(); A.wait_for_timeout(300)

def tabelle(A):
    # L4-1: Bearbeiten-Seiten
    print("--- Bearbeiten-Seiten")
    v0 = A.evaluate(FZ); a, b = v0[2], v0[3]
    auf(A, 2); check(feld(A, "Funkrufname").input_value() == a["funk"], f"Zeile 3 zeigt {a['funk']}")
    zurueck(A); check(A.evaluate(FZ) == v0, "Öffnen und „Zurück“ ohne Änderung speichert nichts")
    auf(A, 2); feld(A, "Funkrufname").fill("77/777"); feld(A, "Kurzname").fill("MEINER"); knopf(A, "Fertig")
    v = A.evaluate(FZ); check([x["funk"] for x in v if x["id"] == a["id"]] == ["77/777"], "Änderung gespeichert")
    check("77/777" in zeile(A, 2).inner_text(), f"geänderter Eintrag bleibt an seinem Platz ({zeile(A, 2).inner_text()[:40]!r})")
    n = next(i for i in range(8) if b["funk"] in zeile(A, i).inner_text())
    auf(A, n); w = feld(A, "Funkrufname").input_value(); check(w == b["funk"], f"nächstes Fahrzeug zeigt seine eigenen Angaben ({w})"); zurueck(A)
    # auch die Zeile, die vorher diese Nummer hatte
    auf(A, 2); zurueck(A); auf(A, 3); w = feld(A, "Funkrufname").input_value(); zurueck(A)
    v = A.evaluate(FZ); check(sum(x["funk"] == "77/777" for x in v) == 1 and any(x["id"] == b["id"] and x["funk"] == b["funk"] for x in v), "kein Fahrzeug überschrieben")
    # „Zurück“ mit Änderung speichert weiter; Fehler beim Speichern: Eingaben stehen beim nächsten Öffnen wieder da
    auf(A, 4); c = v[4]; feld(A, "Kurzname").fill("ZWEITER"); zurueck(A); check(any(x["kurz"] == "ZWEITER" for x in A.evaluate(FZ)), "„Zurück“ mit Änderung speichert")
    knopf(A, "Neues Fahrzeug"); feld(A, "Funkrufname").fill("88/888"); feld(A, "Dienststelle").fill("Gibt es nicht"); knopf(A, "Anlegen")
    check("„Gibt es nicht“ gibt es nicht" in A.locator(".l-sscroll:visible").first.inner_text(), "Fehler wird gezeigt")
    check(feld(A, "Funkrufname").input_value() == "88/888", "nach einem Fehler bleibt das Formular mit den Eingaben offen"); knopf(A, "Abbrechen"); knopf(A, "Neues Fahrzeug")
    check(feld(A, "Funkrufname").input_value() == "", f"„Neues Fahrzeug“ ist leer ({feld(A, 'Funkrufname').input_value()!r})"); knopf(A, "Abbrechen")
    # Während des Bearbeitens verschiebt sich die Liste (Mitspieler löscht ein Fahrzeug davor)
    v = A.evaluate(FZ); ziel = zeile(A, 5).locator("span").first.inner_text(); auf(A, 5); A.evaluate("(id) => window.__lw.store.remove('vehicles', id)", v[0]["id"]); A.wait_for_timeout(300); feld(A, "Kurzname").fill("DRITTER"); knopf(A, "Fertig")
    check([x["funk"] for x in A.evaluate(FZ) if x["kurz"] == "DRITTER"] == [ziel], "Liste verschiebt sich beim Bearbeiten: richtiger Eintrag geändert")
    # Dienststelle löschen
    seite(A, "Leitstelle", "Dienststellen"); t = zeile(A, 1).locator("span").first.inner_text(); t3 = zeile(A, 2).locator("span").first.inner_text()
    auf(A, 1); feld(A, "Name").fill("Weg damit"); knopf(A, "Löschen"); A.locator(".l-strip:visible .l-ja").first.click(); A.wait_for_timeout(500)
    auf(A, 1); w = feld(A, "Name").input_value(); check(w == t3, f"nach dem Löschen von {t!r} zeigt die nachgerückte Zeile sich selbst ({w!r}, erwartet {t3!r})"); zurueck(A)
    for p, f in (("Krankenhäuser", "Name"), ("Orte (POIs)", "Name")):
        seite(A, "Leitstelle", p); g = zeile(A, 1).locator("span").first.inner_text(); auf(A, 0); alt = feld(A, f).input_value(); feld(A, f).fill("Umbenannt"); knopf(A, "Fertig")
        check("Umbenannt" in zeile(A, 0).inner_text(), f"{p}: bleibt in Zeile 1"); auf(A, 1); w = feld(A, f).input_value(); zurueck(A); check(w == g, f"{p}: Zeile 2 zeigt sich selbst ({w!r})")
    # Alarmstufe ändern und zurücksetzen
    seite(A, "Spiel", "Alarmierung"); auf(A, 0); alt = feld(A, "Rettungsmittel").input_value(); feld(A, "Rettungsmittel").fill("KTW"); knopf(A, "Fertig")
    auf(A, 0); knopf(A, "Auf Standard"); A.locator(".l-strip:visible .l-ja").first.click(); A.wait_for_timeout(300); auf(A, 0); w = feld(A, "Rettungsmittel").input_value(); knopf(A, "Fertig")
    check(w == alt and alt in zeile(A, 0).inner_text(), f"Alarmstufe nach dem Zurücksetzen: Standard ({w!r})")

def verlassen(A):
    # P3-1: Bearbeiten-Seite anders als mit „Fertig“ verlassen: Gültiges wird gespeichert, sonst bleibt das Formular mit Meldung offen
    print("--- Bearbeiten-Seite verlassen")
    links = lambda p: (A.locator(f".l-spage:visible:has-text('{p}')").first.click(), A.wait_for_timeout(350))
    def suche(): A.locator(".l-ssuche:visible input").first.fill("Toleranz"); A.wait_for_timeout(300); A.keyboard.press("Enter"); A.wait_for_timeout(400)
    wege = {"linke Liste": lambda: links("Dienststellen"), "Reiter": lambda: (A.locator(".l-tab:visible:has-text('Spiel')").first.click(), A.wait_for_timeout(350)), "Suche": suche, "Esc": lambda: (A.keyboard.press("Escape"), A.wait_for_timeout(350)), "Zurück": lambda: zurueck(A)}
    kurz = lambda k: sum(v["kurz"] == k for v in A.evaluate(FZ)); offen = lambda f: A.locator(f"[aria-label='{f}']:visible").count() > 0
    meldung = lambda: "Nicht gespeichert" in A.locator(".l-sscroll:visible").first.inner_text()
    for i, (n, weg) in enumerate(wege.items()):
        seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 8 + i); feld(A, "Kurzname").fill(f"WEG{i}"); weg()
        check(kurz(f"WEG{i}") == 1 and not offen("Kurzname"), f"{n}: gültige Änderung gespeichert, Formular zu")
        seite(A, "Leitstelle", "Fahrzeuge"); vor = A.evaluate(FZ); auf(A, 14); weg(); check(A.evaluate(FZ) == vor and not offen("Kurzname"), f"{n}: ohne Änderung nichts gespeichert")
        seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 15); feld(A, "Kurzname").fill("FALSCH"); feld(A, "Dienststelle").fill("Nixda"); weg()
        check(offen("Kurzname") and feld(A, "Kurzname").input_value() == "FALSCH" and "„Nixda“ gibt es nicht" in A.locator(".l-sscroll:visible").first.inner_text(), f"{n}: ungültig, Formular bleibt mit Meldung offen")
        if n == "linke Liste": A.screenshot(path=f"{S}/b104_meldung.png")
        A.wait_for_timeout(1300); weg(); check(not offen("Kurzname") and kurz("FALSCH") == 0, f"{n}: zweiter Versuch verwirft"); seite(A, "Leitstelle", "Fahrzeuge"); check(not meldung(), f"{n}: Meldung danach weg")
    # nach der Meldung ausgebessert: wird gespeichert; „Abbrechen“ verwirft
    auf(A, 15); st = feld(A, "Dienststelle").input_value(); feld(A, "Kurzname").fill("GERETTET"); feld(A, "Dienststelle").fill("Nixda"); links("Dienststellen"); feld(A, "Dienststelle").fill(st); links("Dienststellen"); check(kurz("GERETTET") == 1 and not offen("Kurzname"), "ausgebessert: beim nächsten Weggehen gespeichert")
    seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 16); feld(A, "Kurzname").fill("VERWORFEN"); knopf(A, "Abbrechen"); check(kurz("VERWORFEN") == 0 and not offen("Kurzname"), "„Abbrechen“ verwirft")
    auf(A, 16); feld(A, "Kurzname").fill("VERWORFEN"); feld(A, "Dienststelle").fill("Nixda"); knopf(A, "Fertig"); knopf(A, "Fertig"); check(offen("Kurzname") and meldung(), "„Fertig“ verwirft auch beim zweiten Mal nicht"); knopf(A, "Abbrechen"); check(kurz("VERWORFEN") == 0 and not meldung(), "„Abbrechen“ nach einer Meldung")
    # neue Einträge: unvollständig bleibt offen, vollständig wird angelegt
    ST = "(n) => window.__lw.store.list('stations').filter((s) => s.name === n).length"
    wachen = A.evaluate(ST, "Neue Wache"); seite(A, "Leitstelle", "Dienststellen"); knopf(A, "Neue Dienststelle"); feld(A, "Name").fill("Neue Wache"); links("Krankenhäuser"); check(offen("Name") and feld(A, "Name").input_value() == "Neue Wache" and meldung(), "neue Dienststelle ohne Lage bleibt offen")
    lage = A.locator(".l-sscroll:visible input[aria-label*='Koordinate'], .l-sscroll:visible input[aria-label*='Lage']").first; lage.fill("48.41, 15.6"); links("Krankenhäuser"); n = A.evaluate(ST, "Neue Wache"); check(n == wachen + 1 and not offen("Name"), f"neue Dienststelle vollständig: angelegt ({wachen} → {n})")
    seite(A, "Leitstelle", "Krankenhäuser"); knopf(A, "Neues Krankenhaus"); knopf(A, "KH-Aufnahme"); check(A.locator(".ei-kh:visible").count() == 1, "leeres neues Krankenhaus: Sprung zur KH-Aufnahme")
    seite(A, "Leitstelle", "Krankenhäuser"); knopf(A, "Neues Krankenhaus"); feld(A, "Name").fill("Neues Haus"); knopf(A, "KH-Aufnahme"); check(offen("Name") and feld(A, "Name").input_value() == "Neues Haus" and meldung(), "neues Krankenhaus ohne Lage: KH-Aufnahme verwirft nicht"); A.wait_for_timeout(1300); knopf(A, "KH-Aufnahme"); check(A.locator(".ei-kh:visible").count() == 1, "KH-Aufnahme: zweiter Versuch")
    # Sprung zur KH-Aufnahme: gewählt ist genau dieses Haus, sonst ein Hinweis
    haus = lambda: feld(A, "Krankenhaus").input_value(); hinweis = lambda: A.locator(".ei-kh:visible .ei-khinweis").all_inner_texts()
    check("nicht gespeichert" in "".join(hinweis()) and "wählen" in haus(), f"verworfenes neues Haus: Hinweis statt eines fremden Hauses ({haus()!r})")
    ZEIT = "(n) => window.__lw.store.list('hospitals').filter((h) => h.name === n).map((h) => JSON.stringify(h.zeiten?.amb_notaufnahme ?? null))"; ALLE = "() => JSON.stringify(window.__lw.store.list('hospitals').filter((h) => !h.name.startsWith('Klinik Test')).map((h) => h.zeiten ?? null))"; X = A.locator(".hm-wurzel").count()
    def neuesHaus(name, kurz, na=True):
        seite(A, "Leitstelle", "Krankenhäuser"); knopf(A, "Neues Krankenhaus"); feld(A, "Name").fill(name); feld(A, "Kurzname").fill(kurz); A.locator(".l-sscroll:visible input[aria-label*='Lage']").first.fill("48.4, 15.6")
        if na: A.locator(".ei-chip:visible:has-text('Notaufnahme')").first.click(); A.wait_for_timeout(200)
        knopf(A, "KH-Aufnahme"); A.wait_for_timeout(300)
    for name, kurz in ((f"Klinik Test A{X}", f"KTA{X}"), (f"Klinik Test B{X}", ""), (f"Klinik Test C{X}", f"KTA{X}")):
        vor = A.evaluate(ALLE); neuesHaus(name, kurz); w = haus(); z = A.locator(".ei-otab input:visible").first; tippen(A, z, "Sa 8-12"); zt = A.evaluate(ZEIT, name)
        check(w.startswith(kurz or name) and len(zt) == 1 and "08:00" in zt[0] and A.evaluate(ALLE) == vor, f"neues Haus {name!r}/{kurz!r}: gewählt {w!r}, Öffnungszeit landet dort {zt}")
        if kurz and name.startswith("Klinik Test A"): A.screenshot(path=f"{S}/b104_khneu.png")
    neuesHaus(f"Klinik Test D{X}", "KTD", False); check("keine Notaufnahme" in "".join(hinweis()) and "Klinik Test D" in "".join(hinweis()) and not A.locator(".ei-otab input:visible").count(), f"neues Haus ohne Notaufnahme: Hinweis ({hinweis()})"); A.screenshot(path=f"{S}/b104_khohne.png")
    w = feld(A, "Krankenhaus").locator("option").nth(1).inner_text(); feld(A, "Krankenhaus").select_option(w); A.wait_for_timeout(300); check(haus() == w and not hinweis() and A.locator(".ei-otab input:visible").count() > 0, f"danach ein Haus aus der Liste wählen ({w!r})")
    # viele Formulare mit Karte nacheinander: die Karte im Spiel lebt weiter, Speichern geht
    seite(A, "Leitstelle", "Krankenhäuser")
    for _ in range(18): auf(A, 1); A.wait_for_timeout(150); knopf(A, "Abbrechen")
    auf(A, 1); feld(A, "Kurzname").fill(f"KARTE{X}"); knopf(A, "Fertig"); n = A.evaluate("(k) => window.__lw.store.list('hospitals').filter((h) => h.kurzname === k).length", f"KARTE{X}"); check(n == 1 and not offen("Kurzname"), "nach 19 Formularen mit Karte: gespeichert, ohne Fehler")
    # Dienstplan: letzter Wochentag
    seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 18); knopf(A, "Tag Mo–Fr 07–19"); tag = lambda i: (A.locator(".ei-tag:visible").nth(i).click(), A.wait_for_timeout(150))
    for i in range(5): tag(i)
    n = A.locator(".ei-tag.on:visible").count(); check(n == 1 and "07:00–19:00" in A.inner_text(".ei-psum") and "Ein Tag muss bleiben" in A.inner_text(".ei-pschicht"), f"letzter Wochentag bleibt, mit Hinweis ({n} Tage, {A.inner_text('.ei-psum')!r})"); A.screenshot(path=f"{S}/b104_tag.png")
    tag(5); tag(4); check("Sa 07:00–19:00" in A.inner_text(".ei-psum") and "Ein Tag muss" not in A.inner_text(".ei-pschicht"), f"anderen Tag wählen, dann geht es ({A.inner_text('.ei-psum')!r})")
    A.locator("[aria-label='Schicht entfernen']:visible").click(); A.wait_for_timeout(150); check("Rund um die Uhr" in A.inner_text(".ei-psum"), "Schicht mit × entfernen: rund um die Uhr"); knopf(A, "Abbrechen")
    # P3-3: rote Uhrzeit
    seite(A, "Leitstelle", "Fahrzeuge"); vor = A.evaluate(FZ); auf(A, 17); knopf(A, "Tag Mo–Fr 07–19"); tippen(A, feld(A, "Von"), "2500"); A.locator(".ei-tag:visible").nth(5).click(); A.wait_for_timeout(200)
    check(feld(A, "Von").input_value() == "2500" and "keine Uhrzeit" in A.inner_text(".ei-psum") and "on" in A.locator(".ei-tag:visible").nth(5).get_attribute("class"), "Tag anklicken: rote Uhrzeit bleibt stehen")
    knopf(A, "+ Schicht"); A.locator("[aria-label='Schicht entfernen']:visible").nth(1).click(); A.wait_for_timeout(200); check(feld(A, "Von").input_value() == "2500", "andere Schicht dazu und weg: rote Uhrzeit bleibt stehen")
    zurueck(A); check(offen("Von") and A.evaluate(FZ) == vor and "rot markierte Uhrzeit" in A.locator(".l-sscroll:visible").first.inner_text(), "„Zurück“ wartet auf die rote Uhrzeit"); A.wait_for_timeout(1300); zurueck(A); check(not offen("Von") and A.evaluate(FZ) == vor, "zweites „Zurück“ verwirft")
    auf(A, 17); knopf(A, "Tag Mo–Fr 07–19"); f = feld(A, "Von"); f.click(); f.press("ControlOrMeta+a"); f.press_sequentially("99"); A.keyboard.press("Escape"); A.wait_for_timeout(350); check(offen("Von") and A.evaluate(FZ) == vor, "Esc mitten in einer falschen Uhrzeit: bleibt offen"); knopf(A, "Abbrechen")

def esc_halten(A, n=12):
    # gehaltene Taste: die Wiederholungen kommen als weitere keydown mit repeat
    for _ in range(n): A.keyboard.down("Escape"); A.wait_for_timeout(35)
    A.keyboard.up("Escape"); A.wait_for_timeout(350)

def nichtSofort(A):
    # Doppelklick und gehaltenes Esc verwerfen ein ungültiges Formular nicht, die Meldung bleibt stehen
    print("--- Doppelklick, gehaltenes Esc")
    offen = lambda: A.locator("[aria-label='Kurzname']:visible").count() > 0
    wege = [("Doppelklick auf „Zurück“", lambda: A.locator(".l-zurueck:visible, .l-back:visible, .l-sback:visible").first.dblclick()), ("Esc gehalten", lambda: esc_halten(A))]
    if A.locator(".smw-wurzel:not(.zu)").count(): wege.append(("Doppelklick auf „Weiterspielen“", lambda: A.locator(".sm-nav:visible:has-text('Weiterspielen')").first.dblclick()))
    for n, weg in wege:
        seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 5); feld(A, "Kurzname").fill("DOPPEL"); feld(A, "Dienststelle").fill("Nixda"); weg(); A.wait_for_timeout(400)
        check(offen() and feld(A, "Kurzname").input_value() == "DOPPEL" and "Nicht gespeichert" in A.locator(".l-sscroll:visible").first.inner_text(), f"{n}: Formular bleibt mit Eingaben und Meldung offen")
        if offen(): knopf(A, "Abbrechen")

def spielStarten(A):
    # Hauptmenü: aus dem offenen Formular direkt zu „Spiel starten“
    print("--- Hauptmenü: Spiel starten mit offenem Formular")
    kurz = lambda k: sum(v["kurz"] == k for v in A.evaluate(FZ)); offen = lambda: A.locator("[aria-label='Kurzname']:visible").count() > 0
    def nav(t): A.locator(f".l-nav:visible:has-text('{t}')").first.click(); A.wait_for_timeout(1000)
    los = lambda: A.locator(".l-item.open button:visible:has-text('Neue Simulation starten')")
    vor = A.evaluate(FZ); auf(A, 24); nav("Spiel starten"); check(A.evaluate(FZ) == vor and los().count() == 1, "ohne Änderung: nichts gespeichert, „Spiel starten“ offen")
    nav("Einstellungen"); seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 24); feld(A, "Kurzname").fill("STARTNEIN"); feld(A, "Dienststelle").fill("Nixda"); nav("Spiel starten")
    check(offen() and not los().count() and feld(A, "Kurzname").input_value() == "STARTNEIN" and "Nicht gespeichert" in A.locator(".l-sscroll:visible").first.inner_text(), "ungültig: Formular bleibt mit Meldung offen"); A.screenshot(path=f"{S}/b104_start.png")
    A.wait_for_timeout(400); nav("Spiel starten"); check(not offen() and los().count() == 1 and kurz("STARTNEIN") == 0, "zweiter Versuch verwirft und geht zu „Spiel starten“")
    nav("Einstellungen"); check(not offen(), "zurück in den Einstellungen: kein verworfenes Formular"); seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 24); feld(A, "Kurzname").fill("ZUGEKL"); nav("Einstellungen"); check(kurz("ZUGEKL") == 1, "Einstellungen zuklappen: gespeichert")
    nav("Einstellungen"); seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 25); feld(A, "Kurzname").fill("STARTJA"); nav("Spiel starten"); check(kurz("STARTJA") == 1, "gültig: gespeichert")
    los().click(); A.wait_for_timeout(3000); check(not A.evaluate("() => window.__lw.hauptmenue.offen()") and kurz("STARTJA") == 1 and kurz("STARTNEIN") == 0, "Spiel gestartet, Änderung ist da")

def tippen(A, f, text, ende="Tab"):
    f.click(); f.press("ControlOrMeta+a"); f.press_sequentially(text, delay=25); A.wait_for_timeout(100); w = f.input_value(); f.press(ende); A.wait_for_timeout(200); return w

def zeiten(A):
    print("--- Uhrzeiten")
    seite(A, "Leitstelle", "Fahrzeuge"); ruf = zeile(A, 6).locator("span").first.inner_text(); auf(A, 6); knopf(A, "Tag Mo–Fr 07–19")
    f = feld(A, "Von"); w = tippen(A, f, "0830"); check(w == "0830" and feld(A, "Von").input_value() == "08:30", f"„0830“ getippt → {feld(A, 'Von').input_value()}")
    tippen(A, feld(A, "Bis"), "9", "Enter"); check(feld(A, "Bis").input_value() == "09:00", f"„9“ und Enter → {feld(A, 'Bis').input_value()}")
    tippen(A, feld(A, "Bis"), "19:30"); check(feld(A, "Bis").input_value() == "19:30" and "08:30–19:30" in A.inner_text(".ei-psum"), "„19:30“ getippt")
    # beim Tippen zeichnet das Menü neu (im Spiel jede Sekunde)
    f = feld(A, "Von"); f.click(); f.press("ControlOrMeta+a"); f.press_sequentially("10"); A.evaluate("() => window.__lw.store.setSettings({ ...window.__lw.store.settings })"); A.wait_for_timeout(1300); f.press_sequentially(":15"); f.press("Tab"); A.wait_for_timeout(200)
    check(feld(A, "Von").input_value() == "10:15", f"Neuzeichnen beim Tippen stört nicht ({feld(A, 'Von').input_value()})")
    tippen(A, feld(A, "Von"), "25"); check(feld(A, "Von").input_value() == "25" and "ei-falsch" in feld(A, "Von").get_attribute("class") and "keine Uhrzeit" in A.inner_text(".ei-psum"), "„25“ bleibt rot stehen, die Schicht bleibt"); A.screenshot(path=f"{S}/b104_zeit.png")
    knopf(A, "Fertig"); check(feld(A, "Von").count() == 1, "„Fertig“ wartet auf die rote Uhrzeit")
    tippen(A, feld(A, "Von"), "7"); knopf(A, "Fertig"); p = next(x for x in A.evaluate(FZ) if x["funk"] == ruf)["plan"]
    check(p == [{"tage": [1, 2, 3, 4, 5], "von": "07:00", "bis": "19:30"}], f"gespeichert ({p})")
    seite(A, "Leitstelle", "KH-Aufnahme"); z = A.locator(".ei-otab input:visible").first; name = z.get_attribute("aria-label")
    w = tippen(A, z, "Mo–Fr 7–19"); w2 = feld(A, name).input_value(); check(w == "Mo–Fr 7–19" and w2 == "Mo–Fr 07:00–19:00", f"Krankenhaus: Öffnungszeit getippt ({w!r} → {w2!r})")
    tippen(A, feld(A, name), "Mo–Fr quatsch"); check(feld(A, name).input_value() == "Mo–Fr quatsch" and "verstehe ich nicht" in A.inner_text(".ei-kh"), "Krankenhaus: falsche Zeit bleibt rot stehen, mit Hinweis"); A.screenshot(path=f"{S}/b104_kh.png")
    tippen(A, feld(A, name), "Sa 0800–1200"); check(feld(A, name).input_value() == "Sa 08:00–12:00", "Krankenhaus: „0800–1200“ geht")
    # P3-2: nach einer falschen und nach der ausgebesserten Zeit gleich im nächsten Feld weitertippen
    knopf(A, "Vorgabe")
    fokus = "() => document.activeElement.getAttribute('aria-label')"; zf = A.locator(".ei-otab input:visible"); n2 = zf.nth(1).get_attribute("aria-label")
    for t in ("quatsch", "Mo–Fr 8–16"):
        tippen(A, feld(A, name), t); w = A.evaluate(fokus); A.keyboard.press("ControlOrMeta+a"); A.keyboard.type("Sa 8-12", delay=25); A.keyboard.press("Tab"); A.wait_for_timeout(200)
        check(w == n2 and feld(A, n2).input_value() == "Sa 08:00–12:00", f"Krankenhaus: „{t}“, Tab, weitertippen ({w!r}, {feld(A, n2).input_value()!r})"); feld(A, n2).fill(""); feld(A, n2).press("Tab"); A.wait_for_timeout(200)

def kurven(A):
    print("--- Einsatzaufkommen")
    A.evaluate("() => { window.__lw.store.resetSettings(); const s = window.__lw.sim; s.state.laeuft = false; }"); seite(A, "Spiel", "Einsatzaufkommen"); info = lambda: A.locator(".l-kkopf .l-hint:visible").inner_text()
    s0 = A.evaluate(SET); kt = lambda s: round(sum(z["kt"] for z in s["stunden"]), 1); print("    ", info())
    check(f"{round(kt(s0))} Krankentransporte" in info() and "(15,2 % von NÖ)" in info(), "Mengen und Funkgruppe stimmen mit dem Spiel überein")
    A.locator(".l-kreihe:visible:has-text('Krankentransporte')").click(); A.wait_for_timeout(150)
    for _ in range(3): knopf(A, "Kurve +10 %")
    s1 = A.evaluate(SET); check(abs(kt(s1) / kt(s0) - 1.331) < 0.01, f"3 × „Kurve +10 %“: {kt(s0)} → {kt(s1)} KT am Tag"); check(f"{round(kt(s1))} Krankentransporte" in info(), "Anzeige gleich")
    A.locator(".l-kreihe:visible:has-text('ALS rot')").click(); A.wait_for_timeout(150); bx = A.locator(".l-ksvg:visible").bounding_box()
    x = bx["x"] + bx["width"] * 10.5 / 24; A.mouse.move(x, bx["y"] + bx["height"] * .9); A.mouse.down(); A.mouse.move(x, bx["y"] + bx["height"] * .5, steps=5); A.mouse.up(); A.wait_for_timeout(300)
    s2 = A.evaluate(SET); print("     ALS rot 10 Uhr, ganz NÖ:", (s2["stufen"] or {}).get("ALS rot", [0] * 24)[10]); check(bool(s2["stufen"]) and s2["stufen"]["ALS rot"][10] > 1 and list(s2["stufen"]) == ["ALS rot"], "Punkt gezogen: Kurve gespeichert, nur diese Reihe"); A.screenshot(path=f"{S}/b104_grafik.png")
    A.locator(".l-segs:visible > button:has-text('Tabelle')").click(); A.wait_for_timeout(300)
    f = A.locator(".l-ktab [aria-label='KT']").nth(10); tippen(A, f, "40"); tippen(A, A.locator(".l-ktab [aria-label='Notfälle']").nth(10), "7,5"); tippen(A, A.locator(".l-ktab [aria-label='ACN']").nth(10), "0,33"); tippen(A, A.locator(".l-kschwere input").nth(2), "100"); A.screenshot(path=f"{S}/b104_tabelle.png")
    ruht = lambda: A.locator(".ei-khinweis:visible").count(); check(ruht() == 1 and "Im Spiel gilt jetzt die Tabelle" in A.inner_text(".ei-khinweis"), "Tabelle: Satz, dass die eigenen Notfall-Kurven ruhen")
    s3 = A.evaluate(SET); check(s3["stunden"][10]["kt"] == 40 and abs(s3["stunden"][10]["rd"] * 1.4 - 7.5) < .01 and abs(s3["acn"][10] - .33) < .001 and s3["schwere"]["kritisch"] == 100 and s3["nach"] == "schwere", f"Tabelle gespeichert ({s3['stunden'][10]}, {s3['schwere']}, {s3['nach']})")
    A.locator(".l-segs:visible > button:has-text('Grafik')").click(); A.wait_for_timeout(200); check(A.evaluate(SET)["nach"] == "stufe" and ruht() == 0, "Grafik gilt wieder, Satz weg"); A.locator(".l-segs:visible > button:has-text('Tabelle')").click(); A.wait_for_timeout(200)
    check(A.locator(".l-ktab [aria-label='KT']").nth(10).input_value() == "40,0", "nach dem Umschalten noch da")

# erzeugtes Aufkommen: der Einsatzerzeuger läuft eine Spielstunde in kleinen Schritten, gezählt werden seine Aufrufe
ERZEUGT = r"""() => { const s = window.__lw.sim, alt = { n: s.notrufInStufe, g: s.generiere, z: s.state.zeit }; const n = {}; const plus = (k) => (n[k] = (n[k] || 0) + 1);
  s.settings.aufkommenStufe = 'realistisch'; s.notrufInStufe = (k) => plus(k); s.generiere = async (k) => { plus('tabelle'); return null; }; const d = new Date(s.state.zeit || Date.now()); d.setHours(10, 0, 0, 0); s.state.zeit = d.getTime();
  try { for (let i = 0; i < 72000; i++) s.runGenerator(1000); } finally { s.notrufInStufe = alt.n; s.generiere = alt.g; s.state.zeit = alt.z; } return n; }"""

try:
    with sync_playwright() as p:
        b = p.chromium.launch(); ctx = b.new_context(viewport={"width": 1500, "height": 950}, accept_downloads=True)
        ctx.add_init_script("localStorage.setItem('leitwerk.persoenlich', localStorage.getItem('leitwerk.persoenlich') || JSON.stringify({thema: 'hell', animationen: false, einfuehrung: true, einfDispo: true, statistikHinweis: true}))")
        A = ctx.new_page(); A.set_default_timeout(6000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        def laden():
            A.goto(f"http://localhost:{PORT}/?debug&seed=104"); A.wait_for_timeout(2000)
        def menue():
            A.evaluate("() => { if (window.__lw.hauptmenue.offen()) window.__lw.hauptmenue.schliessen(false); }"); A.wait_for_timeout(600)
            A.evaluate("() => window.__lw.hauptmenue.zeigen(undefined, { splash: false, seite: 'einstellungen' })"); A.wait_for_timeout(1200)
        def teil(f):
            try: f(A)
            except Exception as e: check(False, f"{f.__name__} abgebrochen: {str(e).splitlines()[0]}"); menue()
        laden(); menue(); seite(A, "Leitstelle", "Fahrzeuge")

        print("--- Lesbarkeit bei hellem Farbschema (Hauptmenü)")
        def lesbar(A):
            alle = []
            for g, s in (("Leitstelle", "Fahrzeuge"), ("Leitstelle", "Krankenhäuser"), ("Spiel", "Alarmierung")):
                seite(A, g, s); alle += A.evaluate(KONTRAST); auf(A, 0); alle += A.evaluate(KONTRAST)
                if s == "Fahrzeuge": A.screenshot(path=f"{S}/b104_hell.png")
                zurueck(A)
            for g, s in (("Spiel", "Zeiten"), ("Leitstelle", "Statusmodell"), ("Leitstelle", "KH-Aufnahme")): seite(A, g, s); alle += A.evaluate(KONTRAST)
            seite(A, "Spiel", "Einsatzaufkommen"); A.locator(".l-segs:visible > button:has-text('Tabelle')").click(); A.wait_for_timeout(300); alle += A.evaluate(KONTRAST); A.locator(".l-segs:visible > button:has-text('Grafik')").click()
            schlecht = {x["was"]: x["k"] for x in alle if x["k"] < 7}; check(len(alle) > 120 and not schlecht, f"{len(alle)} Felder lesbar, zu dunkel: {dict(list(schlecht.items())[:6])}")
        teil(lesbar); seite(A, "Leitstelle", "Fahrzeuge")
        teil(tabelle); teil(verlassen); teil(nichtSofort); teil(zeiten); teil(kurven)

        # nach dem Neuladen noch da, und der Einsatzerzeuger richtet sich danach
        def neuladen(A):
            A.wait_for_timeout(500); laden()
            g = A.evaluate("() => JSON.parse(localStorage['leitwerk.leitstelle']).einstellungen"); check(g["stunden"][10]["kt"] == 40 and g["schwere"]["kritisch"] == 100 and g["verteilungNach"] == "schwere" and g["stufenStunden"]["ALS rot"][10] > 1, "nach dem Neuladen steht alles im Speicher")
            if A.evaluate(SET)["stunden"][10]["kt"] != 40:
                # eigener Fund K2-1 (store.load wirft vorher gelesene Standardwerte nicht weg), hat einen eigenen Test
                print("HINWEIS K2-1 nicht behoben: Einstellungen nach dem Start nicht übernommen, hier von Hand geladen"); A.evaluate("(g) => window.__lw.store.setSettings(g)", g)
            menue(); seite(A, "Spiel", "Einsatzaufkommen"); s = A.evaluate(SET)
            check(s["stunden"][10]["kt"] == 40 and s["schwere"]["kritisch"] == 100 and s["nach"] == "schwere" and s["stufen"]["ALS rot"][10] > 1, "nach dem Neuladen noch da")
            check(A.locator(".l-ktab [aria-label='KT']").nth(10).input_value() == "40,0" and A.locator(".l-kschwere input").nth(2).input_value() == "100", "Tabelle zeigt die gespeicherten Werte")
            t = A.evaluate(ERZEUGT); soll = 20 * s["stunden"][10]["rd"]; check(abs(t.get("tabelle", 0) - soll) < 5 * soll ** .5 + 2 and "ALS rot" not in t, f"Tabelle: {t} Notfälle in 20 × 10–11 Uhr, erwartet rund {soll:.0f}")
            A.locator(".l-segs:visible > button:has-text('Grafik')").click(); A.wait_for_timeout(200); t = A.evaluate(ERZEUGT); soll = 20 * .152 * s["stufen"]["ALS rot"][10]
            check(abs(t.get("ALS rot", 0) - soll) < 5 * soll ** .5 + 2, f"Kurve: {t.get('ALS rot')} × ALS rot, erwartet rund {soll:.0f}")
            A.evaluate("() => { delete window.__lw.sim.settings.aufkommenStufe; }"); knopf(A, "Alle zurücksetzen"); s = A.evaluate(SET); check(not s["stufen"] and s["stunden"][10]["kt"] == 5.5, "„Alle zurücksetzen“")
            knopf(A, "Diese Seite auf Standard zurücksetzen"); A.locator(".l-strip.rot:visible .l-ja").last.click(); A.wait_for_timeout(300); s = A.evaluate(SET); check(s["schwere"] == {"harmlos": 35, "mittel": 50, "kritisch": 15} and abs(s["stunden"][10]["rd"] - 7) < .01, f"Seite auf Standard ({s['schwere']})")
        teil(neuladen)

        # L4-6: jede Art exportieren und auf derselben Seite wieder einlesen
        def einlesen(datei, okText):
            with A.expect_file_chooser() as fc:
                knopf(A, "CSV importieren"); A.locator("button:visible:has-text('Datei wählen')").first.click()
            fc.value.set_files(datei); A.wait_for_timeout(1500); return A.locator("select[aria-label='Inhalt']:visible").input_value()
        def csv(A):
            print("--- CSV")
            for s, art, k in (("Fahrzeuge", "Fahrzeuge", "vehicles"), ("Dienststellen", "Dienststellen", "stations"), ("Krankenhäuser", "Krankenhäuser", "hospitals"), ("Orte (POIs)", "Orte (POIs)", "pois"), ("Einsatzvorlagen", "Einsatzvorlagen", "templates")):
                seite(A, "Leitstelle", s); vor = A.evaluate(ZAHL)
                if k == "templates": A.evaluate("() => window.__lw.store.upsert('templates', [{ id: 'ev-1', code: 'X1', adresse: 'Weg 1', lat: 48.4, lon: 15.6, meldung: 'Test', patientAlter: null, transport: null, hinweis: '', herkunft: 'manuell' }])"); A.wait_for_timeout(300); vor = A.evaluate(ZAHL)
                with A.expect_download() as d: knopf(A, "Exportieren")
                datei = f"{S}/b104_{k}.csv"; d.value.save_as(datei); w = einlesen(datei, art); check(w == f"{art} (erkannt)" and not A.locator(".ei-iart:visible").count(), f"{s}: exportierte Datei erkannt als {w!r}")
                A.locator(".ei-ifuss .l-btn:visible").click(); A.wait_for_timeout(1500); nach = A.evaluate(ZAHL); check(nach == vor, f"{s}: Anzahl gleich ({vor[k]} → {nach[k]}, Dienststellen {nach['stations']})")
            # selbst gemachte Dateien ohne Sprechname
            K = "name;typ;ort;breitengrad;laengengrad\n"; D = {"orte": K + "Schule A;Schule;Krems;48.41;15.6\nHaus B;Pflegeheim;Krems;48.42;15.61\n", "wachen": K + "Wache A;Rettungsdienst;Krems;48.41;15.6\nWache B;Feuerwehr;Krems;48.42;15.61\n", "notarzt": K + "Stelle A;Notarzt;Krems;48.41;15.6\nStelle B;Arbeiter-Samariter;Krems;48.42;15.61\n", "offen": "name;breitengrad;laengengrad\nPunkt A;48.41;15.6\n"}
            for n, t in D.items(): open(f"{S}/b104_{n}.csv", "w", encoding="utf-8").write(t)
            for s, n, soll, frage in (("Orte (POIs)", "orte", "Orte (POIs) (erkannt)", False), ("Dienststellen", "orte", "Orte (POIs) (erkannt)", True), ("Orte (POIs)", "wachen", "Dienststellen (erkannt)", True), ("Dienststellen", "notarzt", "Dienststellen (erkannt)", False), ("Orte (POIs)", "offen", "Orte (POIs)", False), ("Dienststellen", "offen", "Dienststellen", False)):
                seite(A, "Leitstelle", s); w = einlesen(f"{S}/b104_{n}.csv", ""); fr = A.locator(".ei-iart:visible").count() > 0; check(w == soll and fr == frage, f"Datei „{n}“ auf {s}: {w!r}, Rückfrage {fr}")
                if n == "wachen": A.screenshot(path=f"{S}/b104_import.png"); A.locator(".ei-iart .l-ja").click(); A.wait_for_timeout(300); check(A.locator("select[aria-label='Inhalt']:visible").input_value() == "Orte (POIs)", "Rückfrage: als Orte lesen")
                A.locator(".ei-ifuss .l-ghost:visible").click(); A.wait_for_timeout(200)
        teil(csv)

        # Spielmenü: gleiche Seiten, hell und dunkel
        def imSpiel(A):
            print("--- Spielmenü")
            A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700); A.keyboard.press("Escape"); A.wait_for_timeout(700)
            A.locator(".sm-nav:visible:has-text('Einstellungen')").first.click(); A.wait_for_timeout(900)
            for thema in ("hell", "dunkel"):
                A.evaluate("(t) => window.__lw.setzePers({ thema: t })", thema); A.wait_for_timeout(300); seite(A, "Spiel", "Einsatzaufkommen"); A.locator(".l-segs:visible > button:has-text('Tabelle')").click(); A.wait_for_timeout(300)
                k = [x for x in A.evaluate(KONTRAST) if x["k"] < 7]; such = A.locator(".l-ssuche:visible input").evaluate("(e) => getComputedStyle(e).backgroundColor"); check(not k and such == "rgba(0, 0, 0, 0)", f"{thema}: Felder lesbar {k[:3]}, Suchfeld ohne weißen Kasten ({such})"); A.screenshot(path=f"{S}/b104_spiel_{thema}.png")
            tippen(A, A.locator(".l-ktab [aria-label='KT']").nth(3), "2,5"); check(A.evaluate(SET)["stunden"][3]["kt"] == 2.5, "Tabelle speichert auch im Spiel")
            seite(A, "Leitstelle", "Fahrzeuge"); ziel = zeile(A, 2).locator("span").first.inner_text(); auf(A, 1); feld(A, "Kurzname").fill("IMSPIEL"); knopf(A, "Fertig"); auf(A, 2); w = feld(A, "Funkrufname").input_value(); check(w == ziel, f"Bearbeiten im Spiel: nächster Eintrag stimmt ({w})"); knopf(A, "Abbrechen")
            verlassen(A); nichtSofort(A)
        teil(imSpiel)
        # Spielmenü ganz verlassen, während ein Formular offen ist
        def hinaus(A):
            print("--- Spielmenü mit offenem Formular verlassen")
            kurz = lambda k: sum(v["kurz"] == k for v in A.evaluate(FZ)); menueDa = lambda: A.locator(".smw-wurzel:not(.zu)").count() == 1
            def rein():
                if not menueDa(): A.keyboard.press("Escape"); A.wait_for_timeout(800)
                if not A.locator(".l-tab:visible").count(): A.locator(".sm-nav:visible:has-text('Einstellungen')").first.click(); A.wait_for_timeout(900)
                seite(A, "Leitstelle", "Fahrzeuge")
            def nav(t): A.locator(f".sm-nav:visible:has-text('{t}')").first.click(); A.wait_for_timeout(900)
            def escZu(): nav("Einstellungen") if A.locator(".l-tab:visible").count() else None; A.keyboard.press("Escape"); A.wait_for_timeout(900)
            def haupt(): nav("Zum Hauptmenü"); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(1500)
            for i, (n, weg, zu) in enumerate((("Weiterspielen", lambda: nav("Weiterspielen"), lambda: not menueDa()), ("zuklappen und Esc", escZu, lambda: not menueDa()), ("Zum Hauptmenü", haupt, lambda: A.locator(".hm-wurzel").count() == 1))):
                rein(); auf(A, 20 + i); feld(A, "Kurzname").fill("NIXDA"); feld(A, "Dienststelle").fill("Nixda"); weg()
                check(menueDa() and not A.locator(".hm-wurzel").count() and A.locator("[aria-label='Kurzname']:visible").count() == 1 and "Nicht gespeichert" in A.locator(".l-sscroll:visible").first.inner_text(), f"{n}: ungültig, Menü bleibt mit Formular und Meldung offen")
                if i == 0: A.screenshot(path=f"{S}/b104_hinaus.png")
                A.wait_for_timeout(1300); weg(); check(zu() and kurz("NIXDA") == 0, f"{n}: zweiter Versuch verwirft")
                if n == "Zum Hauptmenü": A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700)
                rein(); vor = A.evaluate(FZ); auf(A, 20 + i); weg(); check(zu() and A.evaluate(FZ) == vor, f"{n}: ohne Änderung nichts gespeichert")
                if n == "Zum Hauptmenü": A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700)
                rein(); auf(A, 20 + i); feld(A, "Kurzname").fill(f"RAUS{i}"); weg(); check(zu() and kurz(f"RAUS{i}") == 1, f"{n}: gültige Änderung gespeichert")
                if n == "Zum Hauptmenü": A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700)
            rein(); auf(A, 23); feld(A, "Kurzname").fill("BEENDET"); A.locator(".smw-wurzel button:visible:has-text('beenden')").first.click(); A.wait_for_timeout(500); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(1000); check(kurz("BEENDET") == 1, "LeitWerk beenden: gültige Änderung gespeichert")
            # Beenden klappt nicht (im Browser immer): ein neuer Eintrag wird trotzdem nur einmal angelegt
            def beenden(): A.locator(".smw-wurzel button:visible:has-text('beenden')").first.click(); A.wait_for_timeout(500); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(1000)
            rein(); knopf(A, "Neues Fahrzeug"); feld(A, "Funkrufname").fill("99/999"); feld(A, "Kurzname").fill("NEUFZ"); feld(A, "Dienststelle").fill(A.evaluate("() => { const l = window.__lw.store.list('stations').map((s) => s.name); return l.find((n) => l.filter((x) => x === n).length === 1); }"))
            n = []
            for weg in (beenden, beenden, lambda: nav("Weiterspielen")): weg(); n.append(kurz("NEUFZ"))
            check(n == [1, 1, 1] and not menueDa(), f"neues Fahrzeug, Beenden klappt nicht: nur einmal angelegt {n}")
        teil(hinaus)
        # Kartenwahl aus dem Formular: Menü ganz weg, Esc bricht nur die Wahl ab, ein Klick übernimmt den Punkt
        def karteWahl(A):
            print("--- Im Kartenfenster wählen")
            menueDa = lambda: A.locator(".smw-wurzel:not(.zu)").count() == 1; banner = lambda: A.locator(".waehl-banner:visible").count()
            sicht = "() => [...document.querySelectorAll('.smw-wurzel, .smw-wurzel *')].filter((e) => getComputedStyle(e).visibility === 'visible').length"
            FREI = "() => { const c = document.querySelector('.waehl-banner').closest('.panel, .fenster, [data-panel]') || document.body; const k = c.querySelector('canvas').getBoundingClientRect(); const xs = [.2, .5, .8], n = []; for (const x of xs) for (const y of [.35, .6, .85]) { const e = document.elementFromPoint(k.left + k.width * x, k.top + k.height * y); if (e && e.closest('.smw-wurzel')) n.push([x, y]); } return { verdeckt: n, x: k.left + k.width * .5, y: k.top + k.height * .6 }; }"
            def waehlen(): knopf(A, "Im Kartenfenster wählen"); A.wait_for_timeout(700)
            if not menueDa(): A.keyboard.press("Escape"); A.wait_for_timeout(800)
            if not A.locator(".l-tab:visible").count(): A.locator(".sm-nav:visible:has-text('Einstellungen')").first.click(); A.wait_for_timeout(900)
            ST = "() => JSON.stringify(window.__lw.store.list('stations'))"
            seite(A, "Leitstelle", "Dienststellen"); vor = A.evaluate(ST); knopf(A, "Neue Dienststelle"); feld(A, "Name").fill("Kartenwache"); feld(A, "Ort").fill("Krems")
            for i, weg in enumerate((lambda: (A.keyboard.press("Escape"), A.wait_for_timeout(500)), lambda: (A.wait_for_timeout(1300), A.keyboard.press("Escape"), A.wait_for_timeout(500)), lambda: esc_halten(A))):
                waehlen(); f = A.evaluate(FREI); check(banner() == 1 and A.evaluate(sicht) == 0 and not f["verdeckt"], f"Kartenwahl {i + 1}: vom Menü ist nichts zu sehen, die Karte ist frei ({A.evaluate(sicht)} sichtbar, verdeckt {f['verdeckt']})")
                if i == 0: A.screenshot(path=f"{S}/b104_kartenwahl.png")
                weg(); da = A.locator("[aria-label='Name']:visible").count() == 1
                check(menueDa() and not banner() and da and feld(A, "Name").input_value() == "Kartenwache" and feld(A, "Ort").input_value() == "Krems" and "Nicht gespeichert" not in A.locator(".l-sscroll:visible").first.inner_text() and A.evaluate(ST) == vor, f"Kartenwahl {i + 1}: Esc{' gehalten' if i == 2 else ''} beendet nur die Wahl, Formular unverändert offen")
            waehlen(); f = A.evaluate(FREI); A.mouse.click(f["x"], f["y"]); A.wait_for_timeout(600); lage = A.locator(".l-sscroll:visible input[aria-label*='Koordinate'], .l-sscroll:visible input[aria-label*='Lage']").first.input_value()
            check(menueDa() and "," in lage and feld(A, "Name").input_value() == "Kartenwache", f"Punkt angeklickt: übernommen ({lage!r}), Formular offen"); knopf(A, "Abbrechen")
            # vorhandene Dienststelle: Esc speichert und schließt nicht; danach gehört Esc wieder dem Menü
            auf(A, 2); feld(A, "Ort").fill("KARTENORT"); waehlen(); A.keyboard.press("Escape"); A.wait_for_timeout(500); n = "() => window.__lw.store.list('stations').filter((s) => s.ort === 'KARTENORT').length"
            check(A.locator("[aria-label='Ort']:visible").count() == 1 and feld(A, "Ort").input_value() == "KARTENORT" and A.evaluate(n) == 0, "vorhandene Dienststelle: Esc beendet nur die Wahl"); A.keyboard.press("Escape"); A.wait_for_timeout(500)
            check(menueDa() and A.locator("[aria-label='Ort']:visible").count() == 0 and A.evaluate(n) == 1, "nächstes Esc speichert und geht zurück zur Liste")
        teil(karteWahl)
        # Karte nicht zu sehen: kein leerer Bildschirm
        def karteVerdeckt(A):
            print("--- Karte verdeckt")
            if not A.locator(".smw-wurzel:not(.zu)").count(): A.keyboard.press("Escape"); A.wait_for_timeout(800)
            if not A.locator(".l-tab:visible").count(): A.locator(".sm-nav:visible:has-text('Einstellungen')").first.click(); A.wait_for_timeout(900)
            seite(A, "Leitstelle", "Dienststellen"); auf(A, 2)
            A.evaluate("() => { const d = document.createElement('div'); d.id = 'davor'; d.style.cssText = 'position:fixed;inset:0;z-index:4000;background:#123'; document.body.append(d); }")
            knopf(A, "Im Kartenfenster wählen"); A.wait_for_timeout(500)
            check(not A.locator(".kartenwahl").count() and not A.locator(".waehl-banner").count() and A.locator(".toast:has-text('verdeckt')").count() == 1 and A.locator("[aria-label='Name']:visible").count() == 1, "Karte verdeckt: Meldung, das Formular bleibt offen")
            A.evaluate("() => document.getElementById('davor').remove()"); knopf(A, "Im Kartenfenster wählen"); A.wait_for_timeout(500); check(A.locator(".waehl-banner:visible").count() == 1, "Karte wieder frei: Wahl geht"); A.keyboard.press("Escape"); A.wait_for_timeout(500); knopf(A, "Abbrechen")
        teil(karteVerdeckt)
        # Spielstand laden mit offenem Formular: gespeichert wird vorher, in die Leitstelle, für die getippt wurde
        def spielstandLaden(A):
            print("--- Spielstand laden mit offenem Formular")
            kurz = lambda k: sum(v["kurz"] == k for v in A.evaluate(FZ)); offen = lambda: A.locator("[aria-label='Kurzname']:visible").count() == 1; sitzung = lambda: A.evaluate("() => window.__lw.store.inSession")
            def nav(t): A.locator(f".sm-nav:visible:has-text('{t}')").first.click(); A.wait_for_timeout(900)
            def ladenJa(): nav("Spielstand"); A.locator("button:visible:text-is('Laden')").first.click(); A.wait_for_timeout(400); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(2000)
            A.evaluate("async () => { const s = window.__lw.sim; s.settings.generatorAktiv = false; if (!s.state.einsaetze.length) await s.generiereFall('hypoglykaemie', 'A'); }")
            if not A.locator(".smw-wurzel:not(.zu)").count(): A.keyboard.press("Escape"); A.wait_for_timeout(800)
            nav("Spielstand"); A.locator("button:visible:text-is('Speichern')").first.click(); A.wait_for_timeout(1500)
            nav("Einstellungen"); seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 26); feld(A, "Kurzname").fill("LADENEIN"); feld(A, "Dienststelle").fill("Nixda"); ladenJa()
            check(offen() and feld(A, "Kurzname").input_value() == "LADENEIN" and "Nicht gespeichert" in A.locator(".l-sscroll:visible").first.inner_text() and not sitzung(), "ungültig: nicht geladen, Formular mit Meldung offen"); A.screenshot(path=f"{S}/b104_laden.png"); knopf(A, "Abbrechen")
            seite(A, "Leitstelle", "Fahrzeuge"); auf(A, 26); feld(A, "Kurzname").fill("LADEJA"); ladenJa(); check(sitzung() and kurz("LADEJA") == 0, f"gültig: geladen, im geladenen Spiel nichts geändert (Sitzung {sitzung()}, {kurz('LADEJA')})")
            nav("Einstellungen"); check(not offen(), "nach dem Laden ist kein altes Formular mehr offen"); nav("Einstellungen"); nav("Weiterspielen"); check(kurz("LADEJA") == 0, "„Weiterspielen“ schreibt nichts ins geladene Spiel")
            A.keyboard.press("Escape"); A.wait_for_timeout(800); nav("Zum Hauptmenü"); A.locator(".sm-strip:visible .sm-ja").first.click(); A.wait_for_timeout(1500); check(not sitzung() and kurz("LADEJA") == 1, "die Änderung steht in der eigenen Leitstelle"); A.evaluate("() => window.__lw.hauptmenue.schliessen(false)"); A.wait_for_timeout(700)
        teil(spielstandLaden)
        # Mehrspieler-Spiel verlassen mit offenem Formular: die Änderung geht vorher an den Host
        def mpVerlassen(A):
            print("--- Mehrspieler-Spiel verlassen mit offenem Formular")
            zwei = [b.new_context(viewport={"width": 1500, "height": 950}) for _ in range(2)]; ein = f"localStorage.setItem('leitwerk.relayUrl', 'ws://127.0.0.1:{REL}')"
            for c in zwei: c.add_init_script(ein + "; localStorage.setItem('leitwerk.persoenlich', JSON.stringify({thema: 'hell', animationen: false, einfuehrung: true, einfDispo: true, statistikHinweis: true}))")
            H, G = (c.new_page() for c in zwei)
            for P in (H, G): P.set_default_timeout(6000); P.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}")); P.goto(f"http://localhost:{PORT}/?debug&seed=104"); P.wait_for_timeout(2500); P.evaluate("() => { if (window.__lw.hauptmenue.offen()) window.__lw.hauptmenue.schliessen(false); }"); P.wait_for_timeout(600)
            code = H.evaluate("async () => { const c = await window.__lw.mp.hosten('Paul'); window.__lw.sim.lobbySetzen(false); return c; }"); G.evaluate("async (c) => { await window.__lw.mp.beitreten(c, 'Anna'); }", code); G.wait_for_function("() => window.__lw.mp.status.standDa"); H.wait_for_timeout(800)
            H.evaluate("() => { const m = window.__lw.mp; const g = m.spieler.find((p) => !p.host); m.setRechte(g.pid, 'einstellungen', true); }"); G.wait_for_timeout(800)
            kurz = lambda P, k: sum(v["kurz"] == k for v in P.evaluate(FZ)); rolle = lambda: G.evaluate("() => window.__lw.mp.status.rolle"); offen = lambda: G.locator("[aria-label='Kurzname']:visible").count() == 1
            def nav(t): G.locator(f".sm-nav:visible:has-text('{t}')").first.click(); G.wait_for_timeout(900)
            def weg(): nav("Multiplayer"); G.locator("button:visible:has-text('verlassen')").first.click(); G.wait_for_timeout(400); G.locator(".sm-strip:visible .sm-ja").first.click(); G.wait_for_timeout(1200)
            G.keyboard.press("Escape"); G.wait_for_timeout(800); nav("Einstellungen"); seite(G, "Leitstelle", "Fahrzeuge"); auf(G, 3); feld(G, "Kurzname").fill("MPNEIN"); feld(G, "Dienststelle").fill("Nixda"); weg()
            check(rolle() == "client" and offen() and "Nicht gespeichert" in G.locator(".l-sscroll:visible").first.inner_text(), f"ungültig: noch im Spiel, Formular mit Meldung offen ({rolle()})"); knopf(G, "Abbrechen")
            seite(G, "Leitstelle", "Fahrzeuge"); auf(G, 3); feld(G, "Kurzname").fill("MPJA"); weg(); H.wait_for_timeout(500)
            check(rolle() == "aus" and kurz(H, "MPJA") == 1 and kurz(G, "MPJA") == 0, f"gültig: Änderung beim Host, nicht in der eigenen Leitstelle ({rolle()}, Host {kurz(H, 'MPJA')}, eigene {kurz(G, 'MPJA')})")
            nav("Einstellungen"); check(not offen(), "danach ist kein altes Formular mehr offen"); [c.close() for c in zwei]
        teil(mpVerlassen)
        def starten(A): A.evaluate("() => { const s = window.__lw.sim; s.state.laeuft = false; }"); menue(); seite(A, "Leitstelle", "Fahrzeuge"); spielStarten(A)
        teil(starten); b.close()
finally:
    srv.terminate()
    try: os.killpg(relay.pid, signal.SIGTERM)
    except Exception: relay.terminate()
for l in logs: print(l)
fails += len(logs)
print("FEHLER:", fails); sys.exit(1 if fails else 0)
