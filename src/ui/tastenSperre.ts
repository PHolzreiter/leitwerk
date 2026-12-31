/**
 * Wann Sprechtasten, Statustasten und Kürzel NICHT wirken dürfen (Paul 22.12.2026):
 * - im Hauptmenü (dort stellt man die Tasten ein und probiert sie aus),
 * - während man in ein Feld schreibt und die Taste ein Zeichen ist (z. B. Leitsymptom beim Buchen).
 * F-Tasten, Maus- und Joystick-Tasten gehen in Feldern weiter, sie schreiben ja nichts.
 */

const ZEICHEN = /^(Key|Digit|Numpad|Intl|Bracket|Space$|Minus$|Equal$|Semicolon$|Quote$|Backquote$|Backslash$|Comma$|Period$|Slash$)/;

export const menueOffen = (): boolean => !!document.querySelector(".hm-wurzel");

/** Spielmenü offen (Pilot): Sprechtasten gehen weiter, Statustasten und Übungsflug nicht – man sieht dort nicht, was sie auslösen */
export const spielmenueDavor = (): boolean => !!document.querySelector(".smw-wurzel:not(.zu)");

export function schreibtGerade(z: EventTarget | null = document.activeElement): boolean {
  const t = z as HTMLElement | null;
  if (!t?.tagName) return false;
  if (t.tagName === "INPUT") return !/^(checkbox|radio|range|button|submit|color|file)$/.test((t as HTMLInputElement).type);
  return t.tagName === "TEXTAREA" || t.isContentEditable;
}

export function tasteGesperrt(code: string): boolean {
  return menueOffen() || (ZEICHEN.test(code) && schreibtGerade());
}
