# Welche Tests gehören zu welchem Thema, und welche Dateien betreffen welches Thema? (Paul, 01.01.2027)
#
# Aufruf über tools/tests/geaendert.sh. Ausgabe: erste Zeile die Tests, zweite die Zusatzprüfungen (rust, tickets, statistik, relay);
# die Erklärung, was warum läuft, geht nach stderr.
#   python3 themen.py seit <commit>      geänderte Dateien seit <commit>, auch nicht committete
#   python3 themen.py thema <name> …     alle Tests dieser Themen
#   python3 themen.py liste              Themen und ihre Tests zeigen
#
# Im Zweifel mehr testen: Steht eine Datei in keiner Regel, läuft alles. Ein neuer Test kommt in alle.sh UND hier in ein Thema;
# steht er in keinem, läuft er immer mit.
import os, re, subprocess, sys

HIER = os.path.dirname(os.path.abspath(__file__)); REPO = os.path.abspath(os.path.join(HIER, "..", ".."))

# läuft bei jeder Änderung am Programm: Einsatz vom Anruf bis zum Ende, Endgrund, Spielstand sichern und laden, Verlauf der Versionen
KERN = "beta101 beta87 beta106 v100"
THEMEN = {
    "abfrage": "beta113 beta105 beta114 beta49 beta50 beta51 beta59 beta60 beta61 beta62 beta79 beta80 beta101 beta108 faelle ktform",
    "faelle": "faelle beta60 beta61 beta62 beta73 beta86 beta99 beta105 beta108 beta113 beta114 kompetenz",
    "klang": "beta124 beta71 beta80 beta82 beta83 freisprech",
    "funk": "beta123 beta124 funkabsicht funkpilot funkszenario mpfunk freisprech rv v41 v77 beta47 beta53 beta54 beta55 beta63 beta66 beta81 beta84 beta92 beta112 beta121",
    "einsatz": "beta121 beta47 beta54 beta56 beta58 beta68 beta72 beta78 beta81 beta87 beta92 beta99 beta100 beta101 beta107 kompetenz rv v41 v77",
    "kt": "ktform sekpilot beta47 beta84 beta87 beta107 beta112",
    "krankenhaus": "v77 v80 v85 beta78 beta90 beta107 beta108 beta110",
    "gross": "gs gspilot beta52 beta67 beta81 beta107 beta117",
    "pilot": "beta128 beta127 beta126 beta125 beta124 beta122 beta121 beta58 beta64 beta65 beta66 beta67 beta86 beta89 beta90 beta91 beta92 beta99 beta110 beta117 beta118 beta119 funkpilot gspilot sekpilot v101p",
    "tablet": "beta64 beta65 beta66 beta86 beta90 beta91 beta92 beta99 beta110 beta117 beta118",
    "hangar": "beta128 beta127 beta126 beta125 beta71 beta88 beta89 beta119",
    "mehrspieler": "mpfunk v77 beta74 beta76 beta81 beta95 beta103 beta106 beta111 beta120",
    "konto": "beta74 beta76 beta93 beta94 beta95 beta96 beta97 beta98 beta111",
    "statistik": "beta85 beta93 beta94 beta111 beta115",
    "menue": "beta122 beta121 beta70 beta71 beta74 beta76 beta88 beta89 beta90 beta94 beta95 beta97 beta98 beta102 beta104 beta109 beta115 beta119 beta120 v100",
    "einstellungen": "beta124 beta56 beta70 beta71 beta74 beta80 beta82 beta85 beta88 beta89 beta90 beta102 beta104 beta109 beta115 beta119",
    "einfuehrung": "beta88 beta89 beta90 beta115 beta120",
    "leitstelle": "v80 beta47 beta53 beta55 beta56 beta70 beta72 beta78 beta102 beta104 beta109 beta112 beta114",
    "spielstand": "beta101 beta102 beta103 beta106 beta107 beta109 beta111",
    "fenster": "beta47 beta50 beta53 beta81 beta92 beta101 beta104 beta112 beta114 beta116 hoch ktform",
    "karte": "beta53 beta63 beta65 beta78 beta91 beta116 hoch",
    "texte": "beta115",
    "versionen": "v100 beta115",
    "kern": KERN,
}
# Erste passende Regel gilt. None = alles, [] = kein Browser-Test.
REGELN = [
    # --- kein Programm
    (r"(.*\.md|LICENSE.*|docs/.*|\.github/.*|\.gitignore|scripts/.*|tools/(?!tests/|tablet_bauen|xplane-plugin/src|efb-app/).*|tools/tests/(README\.md|themen\.py|geaendert\.sh|alle\.sh)|tools/tests/browser/alt/.*)", []),
    (r"(ticketdienst|statistik)/.*", []),
    (r"relay/.*", ["mehrspieler"]),
    (r"src-tauri/tauri.*\.json", ["versionen"]),
    (r"src/data/updates\.json|src/updates\.ts|src/ui/updateDienst\.ts", ["versionen", "menue"]),
    # --- Rust und Handy/Tablet
    (r"src-tauri/src/(handy\.html|handy\.rs)", ["pilot", "texte"]),
    (r"src-tauri/src/(efb\.html|leitwerk-.*\.js|schrift/.*)|src/ui/pilot/tablet/.*|tools/(tablet_bauen\.mjs|efb-app/.*)", ["tablet", "texte"]),
    (r"src-tauri/src/(hangar|msfs|msfs_draht|msfs_fahrt|ec135|gtn|hpg|xplane|einrichtung|joystick)\.rs|tools/xplane-plugin/.*", ["hangar", "pilot", "texte"]),
    (r"src-tauri/src/(discord|beitrittlink)\.rs", ["konto", "mehrspieler", "texte"]),
    (r"src-tauri/src/(spielstaende|beta|packs|protokoll|updater|addresses|routing)\.rs", ["spielstand", "versionen", "texte"]),
    (r"src-tauri/src/(ki|sprache|stimme|supertonic|ton)\.rs", ["klang", "abfrage", "funk", "texte"]),
    (r"src-tauri/(src/(lib|main)\.rs|Cargo\..*|build\.rs|capabilities/.*|.*\.plist|ggml.*|ec135/.*|resources/.*|icons/.*)", ["hangar", "texte"]),
    (r"tools/tests/browser/tablet\.py", ["tablet"]),
    # --- Gespräche und Fälle
    (r"src/abfrage/(faelle.*|szenari.*|schwere|koerperstelle|ortRegeln|themaAnteil|themen|merkmalWorte)\.ts", ["faelle", "abfrage", "krankenhaus", "gross"]),
    (r"src/abfrage/funkKi\.ts", ["funk"]),
    (r"src/abfrage/leitung\.ts", ["klang", "abfrage"]),
    (r"src/abfrage/.*", ["abfrage", "faelle", "kt", "klang", "gross"]),
    (r"src/ui/(abfrageAnsicht|anrufKi|gespraechExport|kiView)\.ts|src/ui/fenster/(abfrage|telefon)/.*|src/ui/panels/(abfrage|notruf.*|telefon)\.ts", ["abfrage", "fenster", "klang", "kt", "gross", "texte"]),
    (r"src/ui/(fallEditor|testlauf|codesPrompt|codesaetze)\.ts", ["faelle", "einstellungen", "texte"]),
    (r"src/ui/(sounds|klingelton|telefonKlang|sprache|freisprechen|pegel|sprechTasten)\.ts|src/data/klang\.json|public/(klang|sounds).*", ["klang", "abfrage", "funk", "texte"]),
    # --- Funk
    (r"src/sim/(funk(Absicht|Erkennung|Orte|Vielfalt|name)|woerter)\.ts", ["funk"]),
    (r"src/ui/(funk.*|sprechfunk)\.ts|src/ui/fenster/funk/.*|src/ui/panels/kommunikation\.ts", ["funk", "fenster", "pilot", "texte"]),
    # --- Simulation, einzelne Teile (engine.ts und alles nicht Genannte: alles)
    (r"src/sim/(kt|ktBedingungen|ktCodes|sek)\.ts|src/ui/(kt.*)\.ts|src/ui/fenster/ktmaske/.*", ["kt", "fenster", "leitstelle", "texte"]),
    (r"src/sim/grossschaden.*\.ts|src/ui/fenster/grosseinsatz/.*|src/ui/panels/grosseinsatz\.ts", ["gross", "einsatz", "pilot", "fenster", "texte"]),
    (r"src/sim/(khStatus|verdacht)\.ts|src/data/(klinik|zuweisung)\..*|src/ui/kh.*\.ts|src/ui/fenster/khstatus/.*", ["krankenhaus", "einsatz", "pilot", "fenster", "texte"]),
    (r"src/sim/(rendezvous|partner|falscheAdresse|lage|nahTest)\.ts", ["einsatz", "funk", "pilot", "gross", "abfrage"]),
    (r"src/sim/(dienst|stufenKurven|rufnummer)\.ts|src/ui/(dienst.*|aufkommenPanel|editForm|importDialog)\.ts", ["leitstelle", "einsatz", "kt", "fenster", "texte"]),
    (r"src/sim/(echtwetter|weather|flughafen)\.ts|src/wetter3d\.ts", ["pilot", "karte", "hangar", "klang"]),
    # --- Pilot
    (r"src/ui/pilot/(hangar|neustart|einrichtung|flugsim|msfsExtra|hpg|hubschrauber)\.ts|src/ui/joystick\.ts", ["hangar", "pilot", "texte"]),
    (r"src/ui/pilot/.*|src/ui/fenster/pilot/.*", ["pilot", "texte"]),
    # --- Menü, Einstellungen, Konto
    (r"src/ui/einfuehrung/.*|src/ui/einrichtenStand\.ts|public/einfuehrung/.*", ["einfuehrung", "texte"]),
    (r"src/ui/hauptmenue/.*|src/ui/(startseite.*|fortschritt|mithelfen|logo)\..*", ["menue", "einfuehrung", "texte"]),
    (r"src/ui/(einstellungen/.*|settingsView\.ts|packsView\.ts)", ["einstellungen", "menue", "leitstelle", "texte"]),
    (r"src/konto/.*|src/net/(konto.*|sha256|tickets)\.ts|src/ui/(konto.*|erfolgMeldung|schaukasten|discord|ticketFormular|fehlerMelden)\..*", ["konto", "menue", "statistik", "texte"]),
    (r"src/ui/statistik\.ts", ["statistik", "konto", "texte"]),
    (r"src/net/(mehrspieler|spiegel|dienstTeilen)\.ts", ["mehrspieler", "funk", "pilot", "konto", "spielstand"]),
    (r"src/net/(ablage|spielstand.*)\.ts|src/ui/(sichern|spielstaende|ablageStart|spielDialog)\.ts|src/speicherVoll\.ts", ["spielstand", "mehrspieler", "menue", "texte"]),
    (r"src/ui/spielmenue/.*", ["fenster", "einstellungen", "leitstelle", "mehrspieler", "konto", "pilot", "texte"]),
    # --- Fenster im Spiel
    (r"src/ui/(fenster/karte/.*|panels/karte\.ts)|src/(map|mapLayers|fz3d|fzFokus)\.ts", ["karte", "fenster", "pilot"]),
    (r"src/ui/fenster/(einsatzliste|einsatzmaske|fahrzeuge|masken-teile)/.*|src/ui/panels/.*|src/ui/freigeben\.ts", ["fenster", "einsatz", "kt", "gross", "texte"]),
    (r"src/ui/(ws/.*|titelleiste\..*|escVorrang\.ts|tastenSperre\.ts|statusFarben\.ts)", ["fenster", "menue", "einstellungen", "pilot", "funk", "karte", "texte"]),
]
ZUSATZ = [(r"src-tauri/.*\.(rs|toml|html|js)|tools/efb-app/.*", "rust"), (r"ticketdienst/.*", "tickets"), (r"statistik/.*", "statistik"), (r"relay/.*", "relay")]


def sage(*a): print(*a, file=sys.stderr)
def reihe():
    t = re.search(r'^TESTS="([^"]*)"', open(os.path.join(HIER, "alle.sh"), encoding="utf-8").read(), re.M)[1].split()
    return t
def tests(thema): return [x + "test" for x in THEMEN[thema].split()]
def git(*a):
    r = subprocess.run(["git", "-C", REPO, "-c", "core.quotepath=off", *a], capture_output=True, text=True)
    if r.returncode: sage("Git:", r.stderr.strip()); sys.exit(2)
    return [z for z in r.stdout.splitlines() if z]


def auswahl(dateien, alle):
    """(Tests, Zusatzprüfungen, Gründe je Datei)"""
    wahl, zusatz, gruende, kern = set(), set(), [], False
    for d in dateien:
        zusatz |= {z for m, z in ZUSATZ if re.fullmatch(m, d)}
        t = re.fullmatch(r"tools/tests/browser/(\w+)\.py", d)
        if t and t[1] in alle:
            # manche Tests lesen Hilfsfunktionen aus einem anderen (gstest): die laufen mit
            mit = [x for x in alle if x != t[1] and re.search(rf"\b{t[1]}(\.py)?[\"']|import {t[1]}\b|from {t[1]}\b", open(os.path.join(HIER, "browser", x + ".py"), encoding="utf-8").read())]
            wahl |= {t[1], *mit}; gruende.append((d, "dieser Test" + (" und " + ", ".join(mit) if mit else ""))); continue
        if t and not os.path.exists(os.path.join(REPO, d)): gruende.append((d, "gelöscht")); continue
        regel = next((th for m, th in REGELN if re.fullmatch(m, d)), None)
        if regel is None: wahl |= set(alle); kern = True; gruende.append((d, "ALLES")); continue
        for th in regel: wahl |= set(tests(th))
        kern = kern or bool(regel); gruende.append((d, ", ".join(regel) or "kein Browser-Test"))
    if kern: wahl |= set(tests("kern")) | (set(alle) - {x for th in THEMEN for x in tests(th)})
    return [x for x in alle if x in wahl], sorted(zusatz), gruende


def main(a):
    alle = reihe()
    falsch = sorted({x for th in THEMEN for x in tests(th)} - set(alle))
    if falsch: sage("themen.py nennt Tests, die nicht in alle.sh stehen:", *falsch); return 2
    ohne = [x for x in alle if not any(x in tests(th) for th in THEMEN)]
    if ohne: sage("Ohne Thema (laufen immer mit):", *ohne)
    if a[:1] == ["liste"]:
        for th in THEMEN: print(f"{th:14}", *tests(th))
        return 0
    if a[:1] == ["thema"] and len(a) > 1:
        fehlt = [x for x in a[1:] if x not in THEMEN]
        if fehlt: sage("Unbekanntes Thema:", *fehlt, "– es gibt:", *THEMEN); return 2
        print(*[x for x in alle if any(x in tests(th) for th in a[1:])]); print(); return 0
    if a[:1] == ["seit"] and len(a) == 2:
        dateien = sorted(set(git("diff", "--name-only", "--no-renames", a[1])) | set(git("ls-files", "--others", "--exclude-standard")))
        wahl, zusatz, gruende = auswahl(dateien, alle)
        for d, g in gruende: sage(f"  {d}  →  {g}")
        print(*wahl); print(*zusatz); return 0
    sage(__doc__ or "Aufruf: seit <commit> | thema <name> … | liste"); return 2


if __name__ == "__main__": sys.exit(main(sys.argv[1:]))
