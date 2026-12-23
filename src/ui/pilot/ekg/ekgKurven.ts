/**
 * EKG zum Patienten für Monitor und Ausdruck: rechnet die Kurven einmal je Befund aus und packt sie klein ein
 * (Int16 in Base64), damit Handy und Tablet dieselben Kurven bekommen. Die Engine wird erst geladen, wenn ein
 * Patient da ist (die Formbibliothek ist groß).
 */
import type { PatientWerte } from "../patientWerte";

export interface EkgKurven {
  id: string;
  fs: number;
  /** Ableitung II ohne Störungen, 64 s – für den Monitor */
  ii: string;
  /** zwölf Ableitungen, 10 s – für den Ausdruck */
  lead: Record<string, string>;
  /** Zeitpunkte der Kammerschläge (s) */
  qrs: number[];
  meta: { hr: number; pr: number | null; qrs: number | null; qt: number | null; qtc: number | null; ax: number | null; device: string[] };
}

export function ekgId(w: PatientWerte): string {
  const e = w.ekg;
  return `${e.fall}|${e.variante ?? ""}|${e.hf ?? ""}|${e.seed}`;
}

/** mV mit 500 Hz → Int16 (µV) mit 250 Hz in Base64 */
function packen(a: ArrayLike<number>, sek: number): string {
  const n = sek * 250;
  let s = "";
  for (let i = 0; i < n; i++) {
    const v = Math.max(-32767, Math.min(32767, Math.round((a[i * 2] ?? 0) * 1000))) & 0xffff;
    s += String.fromCharCode(v & 255, v >> 8);
  }
  return btoa(s);
}

const zahl = (x: unknown): number | null => (typeof x === "number" && Number.isFinite(x) && x > -400 ? Math.round(x) : null);

let zuletzt: EkgKurven | null = null;
export async function ekgKurven(w: PatientWerte): Promise<EkgKurven> {
  const id = ekgId(w);
  if (zuletzt?.id === id) return zuletzt;
  const { generateECG, LEADS } = await import("./ekg-engine.js");
  const { fall, variante, hf, seed } = w.ekg;
  const e = generateECG(fall, seed, { dur: 64, variant: variante, hf });
  const ruhig = generateECG(fall, seed, { dur: 64, variant: variante, hf, clean: true });
  const lead: Record<string, string> = {};
  for (const l of LEADS) lead[l] = packen(e.leads[l], 10);
  const m = e.meta;
  zuletzt = {
    id,
    fs: 250,
    ii: packen(ruhig.leads.II, 64),
    lead,
    qrs: w.still ? [] : e.qrs.map((b) => Math.round(b.t * 1000) / 1000),
    meta: { hr: zahl(m.hr) ?? 0, pr: zahl(m.pr), qrs: zahl(m.qrs), qt: zahl(m.qt), qtc: zahl(m.qtc), ax: zahl(m.axQRS), device: m.device.slice(0, 5) },
  };
  return zuletzt;
}
