/**
 * Discord-Konto: was davon auf diesem Rechner gespeichert ist (Schlüssel, Name, was schon übertragen wurde).
 *
 * - Der Schlüssel gehört nur hierher: nie ins Protokoll, in Fehlerberichte, Spielstände oder den Mehrspieler geben.
 * - Jede Verbindung bekommt eine eigene Geräte-Kennung. „vergeben“ hält fest, was bis zum Trennen gezählt wurde: Das bleibt beim alten
 *   Konto, eine neue Verbindung schickt nur, was danach dazukam. So zählt nichts doppelt und nichts wandert zu einem anderen Konto.
 */
import type { Grad } from "../konto/dienstgrade.js";
import type { MeinTicket } from "./tickets";

export const SPALTEN = ["ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb"] as const;
/** Werte eines Tages: SPALTEN und die Zähler für die Erfolge (Zeiten in Sekunden), nur was größer als 0 ist */
export type TagZahlen = Record<string, number>;
export type Tage = Record<string, TagZahlen>;

/** Was die Website zum Konto weiß (Zeiten in Minuten) */
export interface ServerProfil {
  bild: string | null;
  seit: string;
  rolle: string | null;
  zeigen: boolean;
  /** Nummern aller Tickets in diesem Konto */
  nummern: number[];
  werte: Record<string, number>;
}

/** Meldung, die noch gezeigt werden muss: Stufe eines Abzeichens oder neuer Dienstgrad */
export type Ausstehend = { id: string; stufe: number; wert: number } | { grad: Grad };

export interface Konto {
  schluessel: string;
  name: string;
  /** Dienstnummer auf dem Discord-Server, z. B. LW-001 */
  nummer: string | null;
  geraet: string;
  /** bestätigt übertragen: Ticketnummern und Stand je Tag */
  tickets: number[];
  tage: Tage;
  /** zuletzt von der Website geholt */
  profil?: ServerProfil | null;
  /** Tickets dieses Kontos, wie sie auf der Website stehen, auch die von anderen Rechnern */
  web?: MeinTicket[];
  /** schon gemeldete Stufen je Abzeichen; fehlt, solange noch nichts verglichen wurde */
  gemeldet?: Record<string, number>;
  /** höchster schon gemeldeter Dienstgrad */
  gradGemeldet?: { rang: number; verliehen: number };
  /** erreicht, aber noch nicht gezeigt (z. B. weil man gerade telefoniert hat): kommt nach einem Neustart nach */
  ausstehend?: Ausstehend[];
}
interface Ablage {
  konto: Konto | null;
  vergebeneTickets: number[];
  vergeben: Tage;
}

/** bis 29.12.2026 waren die Werte eines Tages eine Liste in der Reihenfolge von SPALTEN */
const alsTage = (t: Record<string, TagZahlen | number[]>): Tage =>
  Object.fromEntries(Object.entries(t).map(([tag, w]) => [tag, Array.isArray(w) ? Object.fromEntries(SPALTEN.map((s, i) => [s, w[i] ?? 0])) : w]));

const LS = "leitwerk.konto.v1";
const hoerer = new Set<() => void>();

export function ablage(): Ablage {
  try {
    const a = JSON.parse(localStorage.getItem(LS) ?? "{}") as Partial<Ablage>;
    return { konto: a.konto ? { ...a.konto, tage: alsTage(a.konto.tage) } : null, vergebeneTickets: a.vergebeneTickets ?? [], vergeben: alsTage(a.vergeben ?? {}) };
  } catch {
    return { konto: null, vergebeneTickets: [], vergeben: {} };
  }
}

export const konto = (): Konto | null => ablage().konto;
export const kontoVerbunden = (): boolean => !!konto();

function speichern(a: Ablage): void {
  localStorage.setItem(LS, JSON.stringify(a));
  for (const f of hoerer) f();
}

/** Verbindung geändert (auch aus einem anderen LeitWerk-Fenster) */
export function onKonto(f: () => void): () => void {
  hoerer.add(f);
  return () => hoerer.delete(f);
}
window.addEventListener("storage", (e) => {
  if (e.key === LS) for (const f of hoerer) f();
});

export function kontoSetzen(k: Pick<Konto, "schluessel" | "name" | "nummer" | "geraet">): void {
  speichern({ ...ablage(), konto: { ...k, tickets: [], tage: {} } });
}

/** Nur ändern, solange noch dieselbe Verbindung besteht (während einer Anfrage kann getrennt worden sein) */
export function kontoErgaenzen(schluessel: string, f: (k: Konto) => Konto): boolean {
  const a = ablage();
  if (a.konto?.schluessel !== schluessel) return false;
  speichern({ ...a, konto: f(a.konto) });
  return true;
}

/** Verbindung vergessen. tickets/tage = was damit beim alten Konto bleibt */
export function kontoEntfernen(schluessel: string, tickets: number[], tage: Tage): void {
  const a = ablage();
  if (a.konto?.schluessel !== schluessel) return;
  speichern({ konto: null, vergebeneTickets: [...new Set([...a.vergebeneTickets, ...tickets])], vergeben: { ...a.vergeben, ...tage } });
}
