/**
 * Persönliche Einstellungen: gelten nur für diesen Spieler auf diesem Rechner
 * (Aussehen, Größe, Karte, Kurzbefehle, Töne, Anrufannahme …).
 * Was für alle im Spiel gilt (Aufkommen, Statusmodell …), kommt weiterhin vom Host.
 */
import { merken } from "../../speicherVoll";
import { inTauri } from "../../platform";

export type Thema = "hell" | "dunkel" | "system";

export type KuerzelId = "annehmen" | "auflegen" | "halten" | "fahrzeugSuchen" | "neuerEinsatz" | "einsatzliste" | "karte" | "funk";

export const KUERZEL_LABEL: Record<KuerzelId, string> = {
  annehmen: "Anruf annehmen",
  auflegen: "Auflegen",
  halten: "Halten / zurückwechseln",
  fahrzeugSuchen: "Fahrzeug suchen",
  neuerEinsatz: "Neuer Einsatz (Test)",
  einsatzliste: "Einsatzliste zeigen",
  karte: "Karte zeigen",
  funk: "Funk zeigen",
};

export const KUERZEL_STANDARD: Record<KuerzelId, string> = {
  annehmen: "F1",
  auflegen: "Escape",
  halten: "F3",
  fahrzeugSuchen: "Ctrl+F",
  neuerEinsatz: "F5",
  einsatzliste: "Ctrl+1",
  karte: "Ctrl+2",
  funk: "Ctrl+3",
};

export interface Persoenlich {
  /** Discord: „Spielt LeitWerk“ anzeigen (Standard an) bzw. mit Details (Rolle, Funkgruppe, Einsätze) */
  discord?: boolean;
  discordDetails?: boolean;
  /** Ton, wenn ein Abzeichen oder ein Erfolg dazukommt (Standard an) */
  erfolgTon?: boolean;
  /** Anonyme Spielstatistik an LeitWerk senden (Standard an, 1.0.2-beta) */
  statistikSenden?: boolean;
  /** Hinweis auf die anonyme Statistik beantwortet (Fenster oder Ende der Einführung); vorher wird nichts gesendet */
  statistikHinweis?: boolean;
  /** Pilot: Zielort ohne Vorschlag buchen („Selbst entscheiden“); sonst mit Vorschlag von LeitWerk (1.0.5-beta) */
  buchenSelbst?: boolean;
  /** Einführung „Mit Freunden spielen“ schon gezeigt */
  einfFreunde?: boolean;
  thema: Thema;
  /** Kartenstil: „auto“ folgt dem Thema, „hell“ bleibt immer hell */
  karte: "auto" | "hell";
  /** Größe der Oberfläche in Prozent */
  skalierung: number;
  /** Bewegungen und Übergänge */
  animationen: boolean;
  /** Ich nehme Notrufe an (Telefon/Abfrage gehen dann von selbst auf, Klingelton) */
  notrufe: boolean;
  /** Ich nehme die KT-Hotline an */
  ktHotline: boolean;
  /** Ich nehme Überstellungen (SEK) an – Filter im Abfrage-Fenster */
  ueberstellungen?: boolean;
  /** Lautstärke 0–100 */
  lautstaerke: number;
  /** Funk-Piep, wenn ein Fahrzeug ruft */
  funkTon: boolean;
  kuerzel: Record<KuerzelId, string>;
  /** eigene Statusfarben (Schlüssel = Status) */
  statusFarben: Record<string, string>;
  /** Hinweise zum Arbeitsbereich schon gesehen (alt, bis 1.0.2) */
  einfuehrung: boolean;
  /** Einführung beim ersten Start gesehen (1.0.3): Disponent bzw. Pilot */
  einfDispo?: boolean;
  einfPilot?: boolean;
  /** Knopf „Gespräch exportieren“ anzeigen */
  exportKnopf: boolean;
  /** Töne je Ereignis: Quelle („vorlage:…“, „datei:…“, „aus“) und Lautstärke 0–100 */
  sounds: Record<string, { quelle: string; laut: number }>;
  /** Farbvorlage und eigene Farben (je Hell/Dunkel) */
  farbVorlage: string;
  farben: { hell: Record<string, string>; dunkel: Record<string, string> };
  /** Regen, Schnee, Nebel und Blitze in der 3D-Ansicht */
  wetter3d: boolean;
  /** Entwicklerfunktionen (z. B. unsichtbare Einsatzstellen auf der Karte zeigen) */
  entwickler?: boolean;
  /** Orte (POIs) auf der Karte ab dieser Zoomstufe (wichtige drei Stufen früher); 0 = immer */
  poiZoom?: number;
  /** Funkgruppen-Grenzen auf der Karte */
  funkLinien: boolean;
  /** einzelne Funkgruppen aus-/einblenden (fehlt = an) */
  funkGruppen: Record<string, boolean>;
  /** eigene Farben der Funkgruppen (fehlt = Standard) */
  funkFarben: Record<string, string>;
  /** Hintergrund alarmierter Fahrzeuge (leer = Standard) */
  fzAlarmFarbe?: string;
  /** Fahrzeuge auf Funk (Frei Funk, über Funk alarmiert) farbig */
  fzFunkRot?: boolean;
  fzFunkFarbe?: string;
  /** Ausgabegerät für Töne (Klingeln, Funk-Piep …), leer = wie das System */
  tonGeraet?: string;
  /** Vorlesen und Spracheingabe (siehe ui/sprache.ts) */
  sprache?: Partial<import("../sprache").SprachPrefs>;
}

import { farbenAnwenden } from "./farben";

const LS = "leitwerk.persoenlich";

export const STANDARD: Persoenlich = {
  thema: "system",
  karte: "auto",
  skalierung: 100,
  animationen: true,
  notrufe: true,
  ktHotline: true,
  lautstaerke: 70,
  funkTon: true,
  kuerzel: { ...KUERZEL_STANDARD },
  statusFarben: {},
  einfuehrung: false,
  exportKnopf: true,
  sounds: {},
  farbVorlage: "noe",
  farben: { hell: {}, dunkel: {} },
  wetter3d: true,
  funkLinien: true,
  funkGruppen: {},
  funkFarben: {},
};

function lesen(): Persoenlich {
  try {
    const p = JSON.parse(localStorage.getItem(LS) ?? "{}") as Partial<Persoenlich>;
    return {
      ...STANDARD,
      ...p,
      kuerzel: { ...KUERZEL_STANDARD, ...(p.kuerzel ?? {}) },
      statusFarben: { ...(p.statusFarben ?? {}) },
      funkGruppen: { ...(p.funkGruppen ?? {}) },
      funkFarben: { ...(p.funkFarben ?? {}) },
      sounds: { ...(p.sounds ?? {}) },
      farben: { hell: { ...(p.farben?.hell ?? {}) }, dunkel: { ...(p.farben?.dunkel ?? {}) } },
    };
  } catch {
    return { ...STANDARD, kuerzel: { ...KUERZEL_STANDARD } };
  }
}

let aktuell = lesen();
const hoerer = new Set<(p: Persoenlich) => void>();

export function pers(): Persoenlich {
  return aktuell;
}

export function setzePers(patch: Partial<Persoenlich>): void {
  aktuell = { ...aktuell, ...patch };
  merken(LS, JSON.stringify(aktuell));
  anwenden();
  for (const fn of hoerer) fn(aktuell);
}

export function onPers(fn: (p: Persoenlich) => void): () => void {
  hoerer.add(fn);
  return () => hoerer.delete(fn);
}

// Änderung in einem anderen Fenster übernehmen
window.addEventListener("storage", (e) => {
  if (e.key !== LS) return;
  aktuell = lesen();
  anwenden();
  for (const fn of hoerer) fn(aktuell);
});

// ---------------------------------------------------------------- Aussehen

const dunkelMedia = window.matchMedia?.("(prefers-color-scheme: dark)");

/** Ist die Oberfläche gerade dunkel? */
export function istDunkel(): boolean {
  return aktuell.thema === "dunkel" || (aktuell.thema === "system" && !!dunkelMedia?.matches);
}

/** Soll die Karte dunkel sein? */
export function karteDunkel(): boolean {
  return aktuell.karte === "auto" && istDunkel();
}

const themaHoerer = new Set<() => void>();
/** Hell/Dunkel hat gewechselt (auch durch das System) */
export function onThema(fn: () => void): () => void {
  themaHoerer.add(fn);
  return () => themaHoerer.delete(fn);
}

let letzterZoom = 1;
/** Größe: im Programm über den Zoom des Fensters (wie Strg +), im Browser über CSS */
function zoomSetzen(z: number): void {
  if (z === letzterZoom) return;
  letzterZoom = z;
  // für Platz, der in Bildschirm-Pixeln gilt (macOS-Ampelknöpfe skalieren nicht mit)
  document.documentElement.style.setProperty("--ui-zoom", String(z));
  if (inTauri()) {
    void import("@tauri-apps/api/webview")
      .then((w) => w.getCurrentWebview().setZoom(z))
      .catch((e) => console.warn("Zoom", e));
  } else {
    (document.documentElement.style as CSSStyleDeclaration & { zoom: string }).zoom = String(z);
  }
}

let letztesThema = "";
export function anwenden(): void {
  const r = document.documentElement;
  const dunkel = istDunkel();
  r.dataset.theme = dunkel ? "dunkel" : "hell";
  r.style.colorScheme = dunkel ? "dark" : "light";
  zoomSetzen(aktuell.skalierung / 100);
  r.classList.toggle("ohne-animation", !aktuell.animationen);
  r.classList.toggle("fz-funk-rot", aktuell.fzFunkRot !== false);
  const setz = (k: string, v?: string) => (v ? r.style.setProperty(k, v) : r.style.removeProperty(k));
  setz("--fz-funk-farbe", aktuell.fzFunkFarbe);
  setz("--fz-alarm-bg", aktuell.fzAlarmFarbe);
  setz("--fz-alarm-bg-dunkel", aktuell.fzAlarmFarbe ? `color-mix(in srgb, ${aktuell.fzAlarmFarbe} 22%, transparent)` : undefined);
  farbenAnwenden(aktuell.farbVorlage ?? "noe", aktuell.farben ?? { hell: {}, dunkel: {} }, dunkel);
  const key = `${dunkel}|${aktuell.karte}`;
  if (key !== letztesThema) {
    letztesThema = key;
    for (const fn of themaHoerer) fn();
  }
}
dunkelMedia?.addEventListener?.("change", () => anwenden());
