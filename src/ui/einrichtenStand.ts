/**
 * Einrichten (Mein Platz › Einrichten): was der Spieler schon ausprobiert hat – Hören, Mikrofon, Sprechtasten, Probeanruf.
 * Gemerkt je Gerät: wechselt man Kopfhörer oder Mikrofon, gilt der Schritt wieder als offen.
 */
import { sprachPrefs } from "./sprache";

const LS = "lw.einrichten";

interface Stand {
  /** Gerät, auf dem der Spieler den Probeton gehört hat ("" = wie das System) */
  hoeren?: string;
  /** Mikrofon, mit dem der Test geklappt hat ("" = wie das System) */
  mikro?: string;
  /** Sprechtaste ausprobiert */
  tasten?: boolean;
  /** Sprechtaste des Piloten ausprobiert */
  tastenPilot?: boolean;
  /** Probeanruf gemacht */
  probe?: boolean;
}

function lesen(): Stand {
  try {
    return JSON.parse(localStorage.getItem(LS) ?? "{}") as Stand;
  } catch {
    return {};
  }
}

/** Wer wissen will, wenn sich etwas ändert (Bereitschafts-Check) */
export const einrichtenHoerer = new Set<() => void>();

export function einrichtenSetzen(x: Partial<Stand>): void {
  try {
    localStorage.setItem(LS, JSON.stringify({ ...lesen(), ...x }));
  } catch {
    /* egal */
  }
  einrichtenHoerer.forEach((f) => f());
}

/** Probeton auf dem jetzigen Gerät gehört? */
export function hoerenOk(): boolean {
  const s = lesen();
  return s.hoeren !== undefined && s.hoeren === sprachPrefs().geraetStimmen;
}

/**
 * „Ich habe beides gehört“ verschwindet nach dem Klick und kommt erst wieder, wenn man die Einführung bzw. das Menü
 * neu öffnet oder ein anderes Gerät wählt (Paul 22.12.2026).
 */
let bestaetigt: string | null = null;
export const hoerenBestaetigt = (): boolean => bestaetigt !== null && bestaetigt === sprachPrefs().geraetStimmen;
export function hoerenBestaetigen(): void {
  bestaetigt = sprachPrefs().geraetStimmen;
  einrichtenSetzen({ hoeren: bestaetigt });
}
export function hoerenNeu(): void {
  bestaetigt = null;
}

/** Mikrofon-Test mit dem jetzigen Mikrofon geklappt? */
export function mikroOk(): boolean {
  const s = lesen();
  return s.mikro !== undefined && s.mikro === sprachPrefs().mikro;
}

export const tastenOk = (): boolean => !!lesen().tasten;
export const tastenPilotOk = (): boolean => !!lesen().tastenPilot;
export const probeOk = (): boolean => !!lesen().probe;
