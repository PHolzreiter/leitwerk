/**
 * Werte für „Mein Konto“: was die Website zum Konto weiß, dazu alles, was hier seither gezählt und noch nicht übertragen wurde.
 * So stimmen Dienstgrad und Abzeichen auch ohne Internet.
 */
import { ALLE, gradNeu, gradStand, stufe, type Abzeichen, type Grad, type Profil } from "../konto/dienstgrade.js";
import { tageGespeichert } from "../ui/statistik";
import { ablage, konto, kontoErgaenzen, type Ausstehend } from "./kontoSpeicher";
import { meineTickets } from "./tickets";

/** hier in Sekunden, auf der Website in Minuten */
export const ZEITEN = ["ges", "dispo", "pilot", "flug", "nacht"];
/** älter nimmt die Website nicht an */
export const aeltesterTag = (): string => new Date(Date.now() - 398 * 86_400_000).toISOString().slice(0, 10);

export function kontoProfil(): Profil | null {
  const { konto: k, vergeben, vergebeneTickets } = ablage();
  if (!k) return null;
  const web = k.profil ?? null;
  const w: Record<string, number> = { ...web?.werte };
  const gruppen = new Set<string>();
  let seit = web?.seit ?? null;
  const ab = web ? aeltesterTag() : "";
  for (const [tag, zahlen] of Object.entries(tageGespeichert())) {
    let etwas = false;
    for (const [was, n] of Object.entries(zahlen)) {
      const frueher = vergeben[tag]?.[was] ?? 0;
      if (n > frueher) etwas = true;
      if (was.startsWith("fg:")) {
        if (n > frueher) gruppen.add(was);
        continue;
      }
      const neu = tag < ab ? 0 : n - Math.max(frueher, web ? (k.tage[tag]?.[was] ?? 0) : 0);
      if (neu > 0) w[was] = (w[was] ?? 0) + (ZEITEN.includes(was) ? neu / 60 : neu);
    }
    if (etwas && (!seit || tag < seit)) seit = tag;
  }
  w.fg = Math.max(w.fg ?? 0, gruppen.size);
  const eigene = meineTickets().flatMap((t) => (t.nr && !vergebeneTickets.includes(t.nr) ? [t.nr] : []));
  w.tickets = new Set([...(web?.nummern ?? []), ...eigene]).size;
  return { name: k.name, nummer: k.nummer, bild: web?.bild ?? null, seit: seit ?? new Date().toISOString().slice(0, 10), rolle: web?.rolle ?? null, werte: w };
}

export interface NeueStufe {
  a: Abzeichen;
  stufe: number;
  /** aktueller Wert, z. B. 5 Geburten */
  wert: number;
}

/**
 * Welche Stufen sind seit dem letzten Mal dazugekommen? Merkt sie sich gleich, jede wird nur einmal gemeldet. Ebenso ein neuer Dienstgrad.
 * Bis sie wirklich gezeigt wurden (gezeigt), stehen sie als „ausstehend“ beim Konto.
 * vonWebsite: nach einem Abgleich. Dann melden sich von den Abzeichen nur Nachrichten und Tickets, denn der Rest kam von einem anderen
 * Rechner und wurde dort schon gefeiert. Beim ersten Abgleich nach dem Verbinden wird nur gezählt (erste = Zahl der Abzeichen).
 */
export function neueStufen(vonWebsite: boolean): { neu: NeueStufe[]; grad: Grad | null; erste: number | null } {
  const nichts = { neu: [], grad: null, erste: null };
  const k = ablage().konto;
  const p = kontoProfil();
  if (!k || !p || (!k.gemeldet && !vonWebsite)) return nichts;
  const jetzt = Object.fromEntries(ALLE.map((a) => [a.id, stufe(a, p.werte)]).filter(([, s]) => s)) as Record<string, number>;
  const vorher = k.gemeldet;
  const g = gradStand(p);
  const alt = k.gradGemeldet ?? g;
  const gradGemeldet = { rang: Math.max(alt.rang, g.rang), verliehen: Math.max(alt.verliehen, g.verliehen) };
  const gradGleich = !!k.gradGemeldet && gradGemeldet.rang === alt.rang && gradGemeldet.verliehen === alt.verliehen;
  if (vorher && gradGleich && ALLE.every((a) => (jetzt[a.id] ?? 0) === (vorher[a.id] ?? 0))) return nichts;
  const neu = !vorher
    ? []
    : ALLE.filter((a) => (jetzt[a.id] ?? 0) > (vorher[a.id] ?? 0) && (!vonWebsite || ["funk", "mithelfer"].includes(a.id)));
  const stufen = neu.map((a) => ({ a, stufe: jetzt[a.id], wert: a.wert(p.werte) }));
  const grad = vorher ? gradNeu(alt, g) : null;
  const dazu = [...(grad === null ? [] : [{ grad }]), ...stufen].map(merkbar);
  if (!kontoErgaenzen(k.schluessel, (x) => ({ ...x, gemeldet: jetzt, gradGemeldet, ...(dazu.length ? { ausstehend: [...(x.ausstehend ?? []), ...dazu] } : {}) }))) return nichts;
  if (!vorher) return { ...nichts, erste: Object.keys(jetzt).length };
  return { neu: stufen, grad, erste: null };
}

const merkbar = (n: NeueStufe | { grad: Grad }): Ausstehend => ("grad" in n ? n : { id: n.a.id, stufe: n.stufe, wert: n.wert });

/** Vor dem letzten Beenden erreicht, aber nicht mehr gezeigt */
export function ausstehende(): (NeueStufe | { grad: Grad })[] {
  return (konto()?.ausstehend ?? []).flatMap((n): (NeueStufe | { grad: Grad })[] => {
    if ("grad" in n) return [n];
    const a = ALLE.find((x) => x.id === n.id);
    return a ? [{ a, stufe: n.stufe, wert: n.wert }] : [];
  });
}

/** Diese Meldung ist jetzt zu sehen */
export function gezeigt(n: NeueStufe | { grad: Grad }): void {
  const k = konto();
  const weg = JSON.stringify(merkbar(n));
  if (!k?.ausstehend?.some((x) => JSON.stringify(x) === weg)) return;
  kontoErgaenzen(k.schluessel, (x) => ({ ...x, ausstehend: x.ausstehend?.filter((y) => JSON.stringify(y) !== weg) }));
}
