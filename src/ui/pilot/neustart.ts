/**
 * Was erst nach einem Neustart des Simulators wirkt (Tablet erneuert, H145 aktualisiert …). Bleibt auch nach dem Schließen
 * von LeitWerk gemerkt und verschwindet von selbst: wenn der Simulator nicht läuft (der nächste Start nimmt den neuen Stand)
 * oder wenn er nach der Änderung gestartet wurde. Startzeit kommt aus dem Programm (Rust: hangar.rs, sim_prozesse).
 */
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../../platform";

export type NeustartSim = "msfs" | "xplane";
interface Merk { id: string; sim: NeustartSim; um: number; /** die H145 wurde aktualisiert, LeitWerk war weg */ update?: boolean }

const SCHLUESSEL = "leitwerk.pilot.neustart";
/** Seit wann die Simulatoren laufen (ms), null = läuft nicht, undefined = noch nicht nachgesehen */
export const prozesse: { msfs?: number | null; xplane?: number | null } = {};

function lesen(): Merk[] {
  try {
    const l = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "[]") as Merk[];
    return Array.isArray(l) ? l : [];
  } catch {
    return [];
  }
}
function schreiben(l: Merk[]): void {
  try {
    if (l.length) localStorage.setItem(SCHLUESSEL, JSON.stringify(l));
    else localStorage.removeItem(SCHLUESSEL);
  } catch {
    /* egal */
  }
}

export function neustartMerken(id: string, sim: NeustartSim = "msfs", update = false): void {
  const alt = lesen();
  schreiben([...alt.filter((m) => m.id !== id), { id, sim, um: Date.now(), ...(update || alt.some((m) => m.id === id && m.update) ? { update: true } : {}) }]);
}
/** Wurde etwas wieder entfernt, gibt es dafür nichts zu melden */
export const neustartVergessen = (id: string): void => schreiben(lesen().filter((m) => m.id !== id));
export const neustartOffen = (id?: string): boolean => lesen().some((m) => !id || m.id === id);
export const neustartListe = (): readonly Merk[] => lesen();

/** Nachsehen, ob die Simulatoren laufen, und Erledigtes streichen. true = es hat sich etwas geändert */
export async function neustartPruefen(): Promise<boolean> {
  if (!inTauri()) return false;
  const vor = JSON.stringify(prozesse);
  try {
    Object.assign(prozesse, await invoke<{ msfs: number | null; xplane: number | null }>("sim_prozesse"));
  } catch {
    return false; // dann bleibt es gemerkt
  }
  const alt = lesen();
  const neu = alt.filter((m) => {
    const seit = prozesse[m.sim];
    return typeof seit === "number" && seit <= m.um;
  });
  if (neu.length !== alt.length) schreiben(neu);
  return neu.length !== alt.length || vor !== JSON.stringify(prozesse);
}
