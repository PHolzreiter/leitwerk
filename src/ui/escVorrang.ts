/**
 * Was ist gerade offen? Eine Regel für Esc (Auflegen in ws/kuerzel.ts, Spielmenü in spielmenue/index.ts) und für den Klick daneben:
 * Esc schließt zuerst das oberste offene Menü, dann aufgeklappte Teile, dann das Vollbild eines Fensters. Erst danach legt es auf
 * bzw. öffnet das Spielmenü. Die Fenster aus dem Entwurf melden sich in entwurf/einbinden.ts von selbst an; welche ihrer Menüs
 * dazugehören, sagt ihre Logik mit menues() und klappen() (entwurf/dclogic.js).
 */
import type { DCLogic } from "./entwurf/dclogic";

/** Hat eine eigene Esc-Taste und ist zuerst dran (Dialoge, Großfenster, Kopfleiste, Spielmenü, Spielstände, Reitermenü, Kamera, Ort wählen) */
const MIT_EIGENEM_ESC =
  ".dlg-overlay:not([style*='none']), .gross-overlay:not([hidden]), .kl-pop, .smw-wurzel:not(.zu), .lw-ss:not(.weg), .dv-context-menu, .k-Karte .folgt-chip, .k-Karte .waehl-banner";
export const eigenesEscOffen = (): boolean => !!document.querySelector(MIT_EIGENEM_ESC);

const fenster = new Map<DCLogic, HTMLElement>();
/** Fenster anmelden (Rückgabe: wieder abmelden) */
export function escFensterAnmelden(k: DCLogic, wurzel: HTMLElement): () => void {
  fenster.set(k, wurzel);
  return () => fenster.delete(k);
}

let vollbildZu: () => boolean = () => false;
export function setzeVollbildZu(fn: () => boolean): void {
  vollbildZu = fn;
}

/** Wann zuletzt etwas geschlossen oder ein Feld verlassen wurde: gleich danach legt Esc nicht auf (zweimal Esc aus Gewohnheit) */
let zuletztZu = -Infinity;
export const etwasGeschlossen = (): void => void (zuletztZu = performance.now());
export const geradeGeschlossen = (): boolean => performance.now() - zuletztZu < 1500;

/** Diesen Tastendruck hat schon ein Menü verbraucht */
const verbraucht = new WeakSet<Event>();
export const escVerbraucht = (e: Event): boolean => verbraucht.has(e);

/** Esc: das oberste Offene schließen. true = der Tastendruck ist damit verbraucht */
export function escSchliesst(e: KeyboardEvent): boolean {
  if (verbraucht.has(e)) return true;
  const zu = (): boolean => {
    if (eigenesEscOffen()) return true;
    // gehaltene Taste: schließt eines, nicht der Reihe nach alles
    if (e.repeat) return true;
    const sichtbar = [...fenster].filter(([, w]) => w.getClientRects().length);
    if (sichtbar.some(([k]) => k.offenesZu(k.menues())) || sichtbar.some(([k]) => k.offenesZu(k.klappen())) || vollbildZu()) {
      e.preventDefault();
      e.stopPropagation();
      return true;
    }
    return false;
  };
  if (!zu()) return false;
  verbraucht.add(e);
  etwasGeschlossen();
  return true;
}

// Klick in ein anderes Fenster oder in die Kopfleiste schließt kleine Menüs auch (im eigenen Fenster regelt es das Menü selbst)
document.addEventListener(
  "pointerdown",
  (e) => {
    for (const [k, w] of fenster) if (!w.contains(e.target as Node)) k.offenesZu(k.menues());
  },
  true,
);
