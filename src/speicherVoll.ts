/**
 * Der Speicher des Programms nimmt nichts mehr an (voll oder gesperrt): Der Spieler erfährt es einmal, denn seine Änderung gilt
 * dann nur, bis er LeitWerk beendet. Die Meldung zeigt main.ts, damit Teile ohne Oberfläche sie auch auslösen können.
 */
let melden: ((text: string) => void) | null = null;
let gemeldet = false;

export function speicherVollMelder(fn: (text: string) => void): void {
  melden = fn;
}

/** localStorage.setItem mit Meldung. false = nicht gespeichert */
export function merken(key: string, wert: string): boolean {
  try {
    localStorage.setItem(key, wert);
    gemeldet = false;
    return true;
  } catch (e) {
    console.warn("Nicht gespeichert", key, e);
    if (!gemeldet) melden?.(NICHT_GESPEICHERT);
    gemeldet = true;
    return false;
  }
}

const NICHT_GESPEICHERT = "Der Speicher von LeitWerk ist voll. Deine Änderung gilt nur, bis du LeitWerk beendest.";
/** Zusatz hinter „1 neu, 0 ersetzt“ */
export const NUR_JETZT = " · nicht gespeichert, der Speicher ist voll: gilt nur, bis du LeitWerk beendest";
