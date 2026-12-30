export interface Feld {
  id: string;
  wort: string;
  pflicht?: boolean;
  max?: number;
  hilfe?: string;
  beispiel?: string;
  lang?: boolean;
  auswahl?: string[];
  halb?: boolean;
}
export interface Formular {
  wort: string;
  kurz?: string;
  zeichen?: string;
  felder: Feld[];
}
export const FORMULARE: Record<string, Formular>;
/** Antwort auf ein eigenes Ticket */
export const ANTWORT: Formular;
export const BILDER: { anzahl: number; bytes: number };
export function auswerten(form: Formular, roh: Record<string, string>): { fehler: Record<string, string>; ticket?: undefined } | { fehler?: undefined; ticket: { art: string; titel: string; text: string; version: string; angaben: Record<string, string> } };
