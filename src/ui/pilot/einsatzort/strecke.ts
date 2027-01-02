/**
 * Strecke eines Fahrzeugs aus dem Spiel für den MSFS: das Stück ab jetzt, auf der rechten Fahrspur, mit Zeitplan.
 * Am Einsatzort geht sie in den Weg zum Parkplatz über, beim Wegfahren umgekehrt. Reine Rechnung ohne Simulator.
 */
import type { Fahrt } from "../../../sim/engine";
import { distanceM, type LatLon } from "../../../sim/geo";
import { abstand, zurStrecke, type P } from "./strassen";

/** Punkte mit Sekunden ab jetzt */
export interface Weg {
  l: P[];
  t: number[];
}

/** Woran man erkennt, dass das Spiel die Strecke geändert hat */
export const streckeKennung = (f: Fahrt): string => `${Math.round(f.start)}|${Math.round(f.dauer)}|${f.coords.length}`;
export const streckeRest = (f: Fahrt, zeit: number): number => (f.start - zeit) / 1000 + f.dauer;

/** Ort in `m` Metern vor dem Ende der Strecke (von hinten) oder nach ihrem Anfang */
export function punktBei(c: [number, number][], m: number, hinten: boolean): LatLon | null {
  const p = (i: number): LatLon => ({ lat: c[i][1], lon: c[i][0] });
  if (!c.length) return null;
  const von = p(hinten ? c.length - 1 : 0);
  for (let i = hinten ? c.length - 2 : 1; i >= 0 && i < c.length; i += hinten ? -1 : 1) if (distanceM(p(i), von) > m) return p(i);
  return null;
}

/** So weit rechts der Straßenmitte fährt es */
const SPUR_M = 1.7;
const SCHMAL_M = 0.6;

/** Strecke ab jetzt, in Metern um `mitte`, auf der rechten Spur */
export function abJetzt(f: Fahrt, zeit: number, meter: (p: LatLon) => P): Weg {
  const el = (zeit - f.start) / 1000, n = f.coords.length;
  const roh: P[] = [], t: number[] = [];
  const dazu = (p: P, s: number): void => {
    if (roh.length && abstand(roh[roh.length - 1], p) < 0.3) t[t.length - 1] = Math.max(t[t.length - 1], s);
    else roh.push(p), t.push(roh.length > 1 ? s : 0);
  };
  const ort = (i: number): P => meter({ lat: f.coords[i][1], lon: f.coords[i][0] });
  // Derselbe Ort noch einmal, aber später: Dort wird gewartet (Schranke). Dafür braucht es einen eigenen Punkt ein kleines Stück weiter.
  let erledigt = -1;
  const halt = (i: number, s: number): void => {
    const p = ort(i), vor = roh[roh.length - 1];
    if (!vor || abstand(vor, p) >= 0.3 || s - t[t.length - 1] < 2) return;
    let j = i;
    while (j < n - 1 && abstand(ort(j), p) < 1) j++;
    const q = ort(j), d = abstand(p, q);
    if (d < 1) return;
    dazu({ x: p.x + (q.x - p.x) / d / 2, y: p.y + (q.y - p.y) / d / 2 }, s);
    erledigt = i;
  };
  for (let i = 0; i < n; i++) {
    const s = f.times[i] - el;
    if (s < 0 && i < n - 1) {
      const s1 = f.times[i + 1] - el;
      if (s1 <= 0) continue;
      const a = ort(i), b = ort(i + 1), k = -s / (s1 - s);
      dazu({ x: a.x + k * (b.x - a.x), y: a.y + k * (b.y - a.y) }, 0);
      halt(i + 1, s1);
    } else {
      if (i !== erledigt) dazu(ort(i), Math.max(0, s));
      if (i < n - 1) halt(i + 1, f.times[i + 1] - el);
    }
  }
  // Spur: auf langsamen, schmalen Wegen nur ein wenig rechts
  let spur = SPUR_M;
  const rechts = roh.map((p, i) => {
    const j = Math.min(roh.length - 1, i + 1), v = abstand(p, roh[j]) / Math.max(0.1, t[j] - t[i]);
    // wartet hier: bleibt auf seiner Spur
    if (v && v < 0.5) return spur;
    return (spur = v && v * 3.6 < 24 ? SCHMAL_M : SPUR_M);
  });
  const l = roh.map((p, i) => {
    const a = roh[Math.max(0, i - 1)], b = roh[Math.min(roh.length - 1, i + 1)], d = abstand(a, b) || 1;
    // in einer engen Kehre nicht auf die falsche Seite springen
    return abstand(a, b) < 0.5 ? p : { x: p.x + ((b.y - a.y) / d) * rechts[i], y: p.y - ((b.x - a.x) / d) * rechts[i] };
  });
  return { l, t };
}

/** alle `m` Meter ein Punkt */
function dicht(l: P[], m: number): P[] {
  const out = l.slice(0, 1);
  for (let i = 1; i < l.length; i++) {
    const n = Math.max(1, Math.ceil(abstand(l[i - 1], l[i]) / m));
    for (let k = 1; k <= n; k++) out.push({ x: l[i - 1].x + (l[i].x - l[i - 1].x) * (k / n), y: l[i - 1].y + (l[i].y - l[i - 1].y) * (k / n) });
  }
  return out;
}

/** Nächste Stelle der Strecke: Abschnitt, Anteil darin, Abstand. Mit `richtung` nur, wo es in dieselbe Richtung geht. */
function stelle(w: Weg, p: P, richtung: P | null): { i: number; k: number; m: number } | null {
  let best = null as { i: number; k: number; m: number } | null;
  for (let i = 1; i < w.l.length; i++) {
    const a = w.l[i - 1], b = w.l[i], d = abstand(a, b);
    if (!d || (richtung && ((b.x - a.x) * richtung.x + (b.y - a.y) * richtung.y) / (d * (Math.hypot(richtung.x, richtung.y) || 1)) < 0.6)) continue;
    const z = zurStrecke(p, a, b);
    if (!best || z.m < best.m) best = { i, k: z.t, m: z.m };
  }
  return best;
}

const TREFF_M = 9;
/** Tempo zwischen Strecke und Parkplatz (m/s) */
const NAHBEREICH_MS = 12;
const EINFAEDELN_M = 14;
/** so weit stehen am Einsatzort andere Fahrzeuge am Rand */
const VORBEI_M = 120;

/** Zufahren: die Strecke aus dem Spiel, dann auf den Weg zum Parkplatz. null = die beiden treffen sich nicht */
export function zumPlatz(w: Weg, rein: P[]): Weg | null {
  const ziel = rein[rein.length - 1];
  const ende = w.t[w.t.length - 1] ?? 0;
  const mit = (l: P[], t: number[], rest: P[]): Weg => {
    const von = t[t.length - 1] ?? 0, weg = [l[l.length - 1] ?? rest[0], ...rest];
    let lang = 0;
    const m = weg.map((p, i) => (lang += i ? abstand(weg[i - 1], p) : 0));
    // zur selben Zeit da wie im Spiel, aber nicht schneller als am Einsatzort üblich
    const dauer = Math.max(ende - von, lang / NAHBEREICH_MS);
    return { l: [...l, ...rest], t: [...t, ...rest.map((_, i) => von + (lang ? (m[i + 1] / lang) * dauer : 0))] };
  };
  const bis = (s: { i: number; k: number }): { l: P[]; t: number[] } => {
    const a = w.l[s.i - 1], b = w.l[s.i], ta = w.t[s.i - 1];
    return { l: [...w.l.slice(0, s.i), { x: a.x + s.k * (b.x - a.x), y: a.y + s.k * (b.y - a.y) }], t: [...w.t.slice(0, s.i), ta + s.k * (w.t[s.i] - ta)] };
  };
  const r = dicht(rein, 5);
  for (let i = 0; i < r.length - 1; i++) {
    const s = stelle(w, r[i], { x: r[i + 1].x - r[i].x, y: r[i + 1].y - r[i].y });
    if (!s || s.m > TREFF_M) continue;
    const b = bis(s);
    // sanft einfädeln: erst ein Stück weiter vorne auf den anderen Weg
    let j = i + 1;
    for (let m = 0; j < r.length - 1 && m < EINFAEDELN_M; j++) m += abstand(r[j - 1], r[j]);
    return mit(b.l, b.t, r.slice(j));
  }
  const s = stelle(w, ziel, null);
  if (!s || s.m > 60) return null;
  const b = bis(s);
  return mit(b.l, b.t, [ziel]);
}

/** Wegfahren: vom Parkplatz hinaus auf die Strecke aus dem Spiel. null = die beiden treffen sich nicht */
export function vomPlatz(raus: P[], w: Weg): Weg | null {
  const anhaengen = (l: P[], s: { i: number; k: number }): Weg => {
    let lang = 0;
    const t = l.map((p, i) => (lang += i ? abstand(l[i - 1], p) : 0) / NAHBEREICH_MS);
    const a = w.l[s.i - 1], b = w.l[s.i], bei = { x: a.x + s.k * (b.x - a.x), y: a.y + s.k * (b.y - a.y) };
    // erst ein Stück weiter vorne auf die andere Spur
    let j = s.i;
    for (let m = abstand(bei, w.l[j]); m < EINFAEDELN_M && j < w.l.length - 1; j++) m += abstand(w.l[j], w.l[j + 1]);
    let zt = t[t.length - 1] + abstand(l[l.length - 1], w.l[j]) / NAHBEREICH_MS;
    for (let n = j; n < w.l.length; n++) {
      // der Zeitplan des Spiels läuft schon: wer später loskommt, holt beim Lenken auf
      zt = Math.max(zt, w.t[n]);
      l.push(w.l[n]);
      t.push(zt);
    }
    return { l, t };
  };
  if (raus.length > 1) {
    const r = dicht(raus, 5);
    // erst an den anderen geparkten Fahrzeugen vorbei: so lange auf dem eigenen Weg bleiben, wie er neben der Strecke herläuft
    let best = null as { i: number; s: NonNullable<ReturnType<typeof stelle>> } | null;
    for (let i = 0, m = 0; i < r.length - 1 && m < VORBEI_M; i++) {
      const s = stelle(w, r[i], { x: r[i + 1].x - r[i].x, y: r[i + 1].y - r[i].y });
      const passt = !!s && s.m <= TREFF_M && (!best || (s.i >= best.s.i && s.i - best.s.i < 20));
      if (passt) best = { i, s: s! };
      else if (best) break;
      if (best) m += abstand(r[i], r[i + 1]);
    }
    if (best) return anhaengen(r.slice(0, best.i + 1), best.s);
  }
  const s = raus.length ? stelle(w, raus[0], null) : null;
  return s && s.m < 60 ? anhaengen([raus[0]], s) : null;
}
