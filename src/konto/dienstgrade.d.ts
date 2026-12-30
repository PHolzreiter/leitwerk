/** Typen zu dienstgrade.js (die Datei teilt sich das Spiel mit der Website) */
export type Grad = number | "supervisor" | "leitung";
export type Werte = Record<string, number>;
export interface Abzeichen {
  id: string;
  name: string;
  bild: string;
  ziele: number[];
  /** nur bei Erfolgen, die es einmal gibt: wofür */
  einmal?: string;
  wert(w: Werte): number;
}
export interface Profil {
  name: string;
  nummer?: string | null;
  /** data-URL */
  bild?: string | null;
  /** erster Tag, 2026-08-12 */
  seit: string;
  rolle?: string | null;
  werte: Werte;
}
/** Was andere sehen: Dienstgrad, Tage dabei, die drei besten Abzeichen mit Stufe */
export interface Kurz {
  g: Grad;
  t: number;
  b: [string, number][];
}
export const RAENGE: [string, number][];
export const STUFEN: string[];
export const FARBEN: string[];
export const ABZEICHEN: Abzeichen[];
export const ERFOLGE: Abzeichen[];
export const ALLE: Abzeichen[];
export const ZUSATZ: string[];
export const KONTO_STIL: string;
export function istZusatz(k: string): boolean;
export function stufe(a: Abzeichen, w: Werte): number;
export function grad(p: Pick<Profil, "seit" | "rolle">): Grad;
export function gradName(g: Grad): string;
export function kurzfassung(p: Profil): Kurz;
export function kurzPruefen(k: unknown): Kurz | null;
export function bildPruefen(b: unknown): string | null;
export function klappe(g: Grad, breite?: number): string;
/** Karte zum neuen Dienstgrad */
export function neueKarte(g: Grad): string;
export function tageSeit(seit: string): number;
export interface GradStand {
  rang: number;
  verliehen: number;
}
export function gradStand(p: Pick<Profil, "seit" | "rolle">): GradStand;
export function gradNeu(alt: GradStand, jetzt: GradStand): Grad | null;
export function abzeichenBild(a: Abzeichen, s: number, groesse?: number): string;
export function bildOderBuchstabe(name: string, bild?: string | null, groesse?: number): string;
export function leistung(a: Abzeichen, n: number): string;
export function html(s: unknown): string;
export function zahl(n: number): string;
export function seitText(p: Profil): string;
export function stand(a: Abzeichen, w: Werte): { n: number; s: number; ziel: number | undefined; teile: number[] };
export function zielStufe(a: Abzeichen, i: number): number;
export interface Bereich {
  name: string;
  liste: Abzeichen[];
  /** wie viele davon man hat */
  hat: number;
  /** Erfolge: nur die entdeckten stehen in der Liste */
  geheim?: boolean;
}
export function bereiche(p: Profil): Bereich[];
export function rangKarte(p: Profil): string;
export function naechsterRang(p: Profil): { text: string; teil: number };
export function laufbahn(p: Profil, breite?: number): string;
export function kurzKarte(name: string, k: Kurz | null, bild?: string | null): string;
