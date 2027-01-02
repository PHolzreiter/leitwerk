#!/bin/bash
# Aktuelle Testreihe (Stand Beta 53). Vorher: ./bau.sh
# Jeder Test: python3 browser/<name>.py <arbeitsordner> <web-build> – gibt OK/FEHLER-Zeilen aus.
# Alle Tests laufen mit festem Zufall (?debug&seed=N) und klarem Wetter, damit sie nicht zufällig scheitern.
# Ältere Tests der alten Oberfläche liegen in browser/alt/ (nicht mehr in der Reihe, siehe README).
T="$(cd "$(dirname "$0")" && pwd)"; W="$T/web"; A="${LW_ARBEIT:-$T/arbeit}"; mkdir -p "$A"
TESTS="beta128test beta127test beta126test beta125test beta124test beta123test beta122test beta121test beta120test beta119test beta118test beta117test beta116test beta115test beta114test beta113test beta112test beta111test beta110test beta109test beta108test beta107test beta106test beta105test beta104test beta103test beta102test beta101test beta100test beta99test beta96test beta97test beta98test beta95test beta94test beta93test beta92test beta91test beta90test beta89test beta88test beta87test beta86test beta85test beta84test v41test v77test v80test v85test v101ptest sekpilottest ktformtest hochtest funkabsichttest funkpilottest funkszenariotest freisprechtest mpfunktest rvtest gstest gspilottest faelletest beta47test kompetenztest beta49test beta50test beta51test beta52test beta53test beta54test beta55test beta56test beta58test beta59test beta60test beta61test beta62test beta63test beta64test beta65test beta66test beta67test beta68test beta70test beta71test beta72test beta73test beta74test beta76test beta78test beta79test beta80test beta81test beta82test beta83test v100test"
# LW_TESTS="a b": nur diese Tests (geaendert.sh wählt sie nach den geänderten Dateien, Zuordnung in themen.py)
[ -n "$LW_TESTS" ] && TESTS="$LW_TESTS"
# LW_GLEICHZEITIG=4: so viele Tests auf einmal (jeder hat seinen eigenen Port). Unter Last können zeitabhängige Tests
# scheitern – jeder FEHLER wird deshalb danach allein noch einmal geprüft. Ohne Angabe läuft einer nach dem anderen.
# Bricht ein Test still ab (Zeitlimit, Absturz), steht das ebenfalls als FEHLER da.
einer() {
  local aus; aus="$(mktemp)"; timeout 900 python3 "$T/browser/$1.py" "$A" "$W" > "$aus" 2>&1; local ende=$?
  grep -E "^FEHLER|Error:|Traceback|TimeoutError" "$aus" | grep -vE "^FEHLER( gesamt)?: 0$" | tail -8
  [ "$ende" -eq 0 ] || echo "FEHLER Test endete mit Code $ende"
  rm -f "$aus"
}
N="${LW_GLEICHZEITIG:-1}"
if [ "$N" -gt 1 ]; then
  P="$(mktemp -d)"; export T W A P; export -f einer
  printf '%s\n' $TESTS | xargs -P "$N" -I{} bash -c 'einer {} > "$P/{}"'
  for t in $TESTS; do
    if [ -s "$P/$t" ]; then echo "=== $t (allein wiederholt)"; einer "$t"; else echo "=== $t"; fi
  done
else
  for t in $TESTS; do echo "=== $t"; einer "$t"; done
fi
# Handy und EFB (Beta 64) prüft beta64test; der alte handytest passt nicht mehr zur neuen Handy-Seite (liegt in browser/alt/)
echo ALLESFERTIG
