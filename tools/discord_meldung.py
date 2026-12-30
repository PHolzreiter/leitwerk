#!/usr/bin/env python3
"""Neue Version für den LeitWerk-Discord vorbereiten (letzter Schritt beim Veröffentlichen, siehe .github/workflows/build.yml).

    python3 tools/discord_meldung.py 1.0.5-beta --pruefen   → vor dem Release: ist der Text vollständig?
    python3 tools/discord_meldung.py 1.0.5-beta             → schickt den Entwurf an den Bot (nur im GitHub-Lauf möglich)

Gesendet wird damit noch nichts: Der Bot legt Paul einen Entwurf in #bot-log, erst sein Klick bringt ihn in den Kanal.
Der Text steht in src/data/updates.json im Feld „discord“ der Version:
    "discord": {"kurz": "Zwei, drei Sätze: was ist jetzt besser?", "neu": [], "geaendert": [], "behoben": [], "entfernt": []}
Leere Abschnitte erscheinen nicht. Fehlt „discord“, kommen Titel und „punkte“.
Es gibt kein Geheimnis: GitHub stellt dem Lauf einen kurz gültigen Ausweis aus (OIDC), den der Bot prüft.
Klappt die Meldung nicht, hält das das Veröffentlichen nie auf.
"""
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request

BOT = "https://discord-dienstnummern.leitwerk.workers.dev/release"
UPDATES = pathlib.Path(__file__).resolve().parent.parent / "src" / "data" / "updates.json"
ABSCHNITTE = ("neu", "geaendert", "behoben", "entfernt")


def fehlt(eintrag):
    d = eintrag.get("discord") or {}
    out = []
    if not d.get("kurz"):
        out.append("„kurz“ fehlt")
    elif len(d["kurz"]) > 350:
        out.append(f"„kurz“ ist zu lang ({len(d['kurz'])} statt höchstens 350 Zeichen)")
    if not any(d.get(k) for k in ABSCHNITTE):
        out.append("kein Abschnitt (neu, geaendert, behoben, entfernt)")
    out += [f"unbekannter Abschnitt „{k}“" for k in d if k != "kurz" and k not in ABSCHNITTE]
    if "http" in json.dumps(d):
        out.append("Link im Text")
    return out


def holen(adresse, kopf, daten=None):
    anfrage = urllib.request.Request(adresse, json.dumps(daten).encode() if daten else None, {"user-agent": "LeitWerk-Release", "content-type": "application/json", **kopf})
    with urllib.request.urlopen(anfrage, timeout=30) as r:
        return json.load(r)


def schicken(daten):
    """Gibt None zurück oder den Grund, warum es nicht ging"""
    grund = ""
    for versuch in range(3):
        try:
            ausweis = holen(os.environ["ACTIONS_ID_TOKEN_REQUEST_URL"] + "&audience=leitwerk-discord", {"authorization": "Bearer " + os.environ["ACTIONS_ID_TOKEN_REQUEST_TOKEN"]})["value"]
            holen(os.environ.get("BOT", BOT), {"authorization": "Bearer " + ausweis}, daten)
            return None
        except KeyError:
            return "kein Ausweis, das geht nur im GitHub-Lauf mit „id-token: write“"
        except urllib.error.HTTPError as e:
            grund = f"Antwort {e.code}"
            if e.code < 500:
                break
        except Exception as e:
            grund = type(e).__name__
        time.sleep(float(os.environ.get("PAUSE", 5)) * (versuch + 1))
    return grund


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    version = sys.argv[1]
    eintrag = next((e for e in json.loads(UPDATES.read_text(encoding="utf-8")) if e["version"] == version), None)
    if "--pruefen" in sys.argv:
        m = fehlt(eintrag) if eintrag else ["kein Eintrag in updates.json"]
        return sys.exit("Discord-Text unvollständig: " + ", ".join(m)) if m else print("Discord-Text passt")
    if not eintrag:
        return print(f"::warning::Discord: kein Eintrag für {version} in updates.json, kein Entwurf")
    text = eintrag.get("discord") or {"kurz": eintrag["titel"], "geaendert": eintrag["punkte"]}
    grund = schicken({"version": version, **text})
    print(f"::warning::Discord: kein Entwurf ({grund})" if grund else f"Discord: Entwurf für {version} liegt in #bot-log")


if __name__ == "__main__":
    main()
