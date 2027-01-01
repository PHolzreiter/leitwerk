#!/bin/bash
# Nur testen, was zur Änderung passt (Zuordnung in themen.py). Vor jedem Release läuft trotzdem alles: alle.sh
#   geaendert.sh                     alles, was noch nicht committet ist
#   geaendert.sh seit <commit>       alles seit diesem Commit, z. B. „seit origin/beta46“ = seit dem letzten Hochladen
#   geaendert.sh thema funk pilot    alle Tests dieser Themen     geaendert.sh liste    Themen zeigen
#   Mit --zeigen davor wird nur gezeigt, was laufen würde.
# Typprüfung, Testbau (LW_PRIVAT) und die passenden Prüfungen für Rust und die Dienste laufen mit.
T="$(cd "$(dirname "$0")" && pwd)"; R="$(cd "$T/../.." && pwd)"; cd "$R" || exit 1
NUR=""; [ "$1" = "--zeigen" ] && { NUR=1; shift; }
[ "$1" = "liste" ] && exec python3 "$T/themen.py" liste
[ $# -eq 0 ] && set -- seit HEAD
AUS="$(python3 "$T/themen.py" "$@")" || exit 2
WAHL="$(sed -n 1p <<<"$AUS")"; ZUSATZ="$(sed -n 2p <<<"$AUS")"
echo "$(wc -w <<<"$WAHL" | tr -d ' ') von $(sed -n 's/^TESTS="\(.*\)"/\1/p' "$T/alle.sh" | wc -w | tr -d ' ') Tests: ${WAHL:-keine}"
[ -n "$ZUSATZ" ] && echo "Dazu: $ZUSATZ"
[ -n "$NUR" ] && exit 0
if [ -z "$WAHL$ZUSATZ" ]; then echo "Nichts zu testen."; echo ALLESFERTIG; exit 0; fi
zusatz() { # <Name> <Befehl …>: Fehlerzeilen zeigen, Ende prüfen
  local n="$1" aus; shift; aus="$(mktemp)"; echo "=== $n"
  "$@" > "$aus" 2>&1 || { grep -E "FEHLER|FAILED|^error|Error" "$aus" | grep -v "^FEHLER: 0$" | tail -12; echo "FEHLER $n"; }
  rm -f "$aus"
}
for z in $ZUSATZ; do
  case "$z" in
    rust) zusatz rust cargo test --lib --manifest-path src-tauri/Cargo.toml ;;
    tickets) zusatz tickets node ticketdienst/test/tickets-test.mjs ;;
    statistik) zusatz statistik node statistik/test/statistik-test.mjs ;;
    relay) zusatz relay node relay/test/relay-test.mjs ;;
  esac
done
[ -z "$WAHL" ] && { echo ALLESFERTIG; exit 0; }
node_modules/.bin/tsc --noEmit -p . || { echo "FEHLER Typprüfung"; exit 1; }
"$T/bau.sh" || { echo "FEHLER Testbau"; exit 1; }
LW_TESTS="$WAHL" LW_GLEICHZEITIG="${LW_GLEICHZEITIG:-4}" "$T/alle.sh"
