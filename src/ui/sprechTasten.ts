/**
 * Sprechtasten: je Gerät eine Taste (Tastatur und je Joystick/Gamepad eine).
 * Gespeichert wird weiter eine Zeichenkette, bei mehreren Tasten eine je Zeile. So bleibt eine einzelne Taste
 * aus früheren Versionen gültig. Alle Vergleiche und Anzeigen laufen über die Funktionen hier.
 */
import { JOY } from "./joystick";

/** kommt in Tastencodes und Gerätenamen nicht vor */
const TRENNER = "\n";

/** alle Tasten eines gespeicherten Werts (leer = keine) */
export function tastenListe(wert: string | undefined): string[] {
  return (wert ?? "").split(TRENNER).filter(Boolean);
}

export function hatTaste(wert: string | undefined, code: string): boolean {
  return !!code && tastenListe(wert).includes(code);
}

/** Gerät einer Taste: „Joy:<Gerät>“ oder die Tastatur */
function geraetVon(code: string): string {
  return code.startsWith(JOY) ? code.slice(0, code.lastIndexOf("#")) : "tastatur";
}

/** Taste belegen: ersetzt nur die Taste desselben Geräts, die anderen bleiben */
export function tasteBelegen(wert: string | undefined, code: string): string {
  const l = tastenListe(wert);
  const i = l.findIndex((c) => geraetVon(c) === geraetVon(code));
  if (i < 0) return [...l, code].join(TRENNER);
  return l.map((c, n) => (n === i ? code : c)).filter((c, n) => n === i || geraetVon(c) !== geraetVon(code)).join(TRENNER);
}

/** Taste dazunehmen, ohne eine andere zu ersetzen (Übernahme alter Belegungen) */
export function tasteDazu(wert: string | undefined, code: string): string {
  return hatTaste(wert, code) ? wert! : [...tastenListe(wert), code].join(TRENNER);
}

export function tasteWeg(wert: string | undefined, code: string): string {
  return tastenListe(wert).filter((c) => c !== code).join(TRENNER);
}

/** Anzeige aller Tasten: „F4 oder Joystick · Taste 1“; name = Name einer einzelnen Taste */
export function tastenNamen(wert: string | undefined, name: (code: string) => string): string {
  return tastenListe(wert).map(name).join(" oder ") || "–";
}
