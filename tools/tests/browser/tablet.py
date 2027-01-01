# Bedienen der Tablet-Seite (src-tauri/src/efb.html) in den Tests, für beide Aussehen gleich. Kein eigener Test.
import json

def aussehen(seite, design):
    """vor dem Laden: Aussehen wählen („standard“ oder „avionik“)"""
    seite.add_init_script("if (!localStorage.getItem('lw-efb')) localStorage.setItem('lw-efb', '%s');" % json.dumps({"design": design}))

def ist_avionik(seite): return seite.locator("#ko").count() == 1

def reiter(seite, was):
    """Reiter öffnen: einsatz, karte, status, einst"""
    if was == "einsatz" and ist_avionik(seite): seite.click('#ko [data-sprung="einsatz"]')
    elif was != "einsatz" or not seite.locator('#rail .an[data-tab="einsatz"]').count(): seite.click(f'#rail [data-tab="{was}"], #ko [data-tab="{was}"]')
    seite.wait_for_timeout(400)

def ansicht(seite, was):
    """Ansicht im Einsatz: einsatz, patient, monitor, einheiten, abfrage, verlauf, gs"""
    reiter(seite, "einsatz")
    if ist_avionik(seite): seite.locator(f'[data-sprung="{was}"]').last.click()
    else: seite.click(f'.reiter [data-sub="{was}"]')
    seite.wait_for_timeout(600)

def liste(seite):
    """alle Einsätze dieser Sitzung"""
    reiter(seite, "einsatz")
    if not seite.locator("[data-einsatz]").count(): seite.locator('[data-sprung="liste"], [data-zustand="liste:1"]').first.click()
    seite.wait_for_selector("[data-einsatz]"); seite.wait_for_timeout(300)

def buchen(seite, selbst=False):
    """„Zielort buchen“ öffnen, auf Wunsch gleich „Selbst entscheiden“"""
    ansicht(seite, "einsatz"); seite.locator("[data-buchen]").first.click(); seite.wait_for_timeout(900)
    if selbst and seite.locator('[data-b="selbst|"]').count(): seite.click('[data-b="selbst|"]'); seite.wait_for_timeout(900)

def schritt(seite, art, nr=0):
    """im Buchen-Fenster antippen: seite, alter, sym, dring, kh, fix, alle …"""
    seite.locator(f'[data-b^="{art}|"]').nth(nr).click(); seite.wait_for_timeout(1000)
