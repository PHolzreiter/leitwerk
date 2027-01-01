/** Klingeln und Funk-Piep – die Töne selbst kommen aus den persönlichen Sound-Einstellungen (sounds.ts). */
import { kiPrefs } from "../abfrage/ki";
import { dauerton } from "./sounds";
import { istPilot } from "./pilot/modus";

/** Klingeln an/aus – wird regelmäßig mit dem aktuellen Zustand aufgerufen */
export function klingeltonAktualisieren(notrufKlingelt: boolean, ktKlingelt = false): void {
  // Piloten-Interface: keine Telefone der Leitstelle
  const p = kiPrefs().klingelton && !istPilot();
  dauerton("notruf", notrufKlingelt && p);
  dauerton("kt", ktKlingelt && p, 1500);
}

/** Anklopfen, solange während meines Gesprächs ein Anruf klingelt, den ich annehme (erst normal, dann leiser wiederholt) */
export function anklopfenAktualisieren(klopft: boolean): void {
  dauerton("anklopfen", klopft && kiPrefs().klingelton && !istPilot());
}

/** Funk-Piep, solange ein Fahrzeug LEO ruft (dringend: eigener Ton) */
export function funkPiepAktualisieren(ruft: boolean, dringend = false): void {
  const an = ruft && kiPrefs().klingelton && !istPilot();
  dauerton("funkDringend", an && dringend);
  dauerton("funk", an && !dringend);
}
