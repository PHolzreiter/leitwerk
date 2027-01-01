/**
 * Stellt die Fahrzeuge am Einsatzort auf: am rechten Straßenrand in Fahrtrichtung, hintereinander mit Abstand, der Rettungsdienst
 * zuerst, die Polizei außen. Nie auf Brücken, in Tunneln oder in der Kreuzung. Liefert auch den Weg hinein und hinaus.
 * Reine Rechnung ohne Simulator: an vielen Orten prüfbar.
 */
import type { LatLon } from "../../../sim/geo";
import { abstand, zuGrad, zuMeter, zurStrecke, type Kante, type Netz, type P } from "./strassen";

export type FzArt = "rtw" | "ktw" | "nef" | "bel" | "polizei" | "feuerwehr" | "berg";
/** Länge des Fahrzeugs und Wunschabstand zum Patienten (Meter) */
const MASSE: Record<FzArt, { l: number; weg: number }> = {
  rtw: { l: 6.5, weg: 7 },
  ktw: { l: 6, weg: 9 },
  nef: { l: 5, weg: 15 },
  bel: { l: 5, weg: 24 },
  feuerwehr: { l: 9, weg: 30 },
  berg: { l: 5, weg: 34 },
  polizei: { l: 5, weg: 42 },
};
/** So weit rechts der Straßenmitte steht ein Fahrzeug */
const RECHTS: [RegExp, number][] = [
  [/_link$/, 1.6],
  [/^motorway/, 5.2],
  [/^trunk/, 3.6],
  [/^(primary|secondary)/, 2.5],
  [/^tertiary/, 2.1],
  [/^(unclassified|residential|road)/, 1.5],
];
export const rechts = (art: string): number => RECHTS.find(([r]) => r.test(art))?.[1] ?? 0.6;

const ANFAHRT_M = 280;
/** weiteste Aufstellung vom Einsatzort */
const WEIT_M = 220;
const ABSTAND_M = 5;
const HELI_M = 18;
const ABSEITS_M = 150;

export interface Platz {
  id: string;
  art: FzArt;
  p: P;
  /** Fahrtrichtung in Grad (0 = Norden) */
  kurs: number;
  /** Kante, auf der es steht */
  kante: Kante | null;
  /** Weg von außen bis zum Platz */
  rein: P[];
}

const kursVon = (a: P, b: P): number => ((Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI + 360) % 360;

/** Linie um `m` Meter nach rechts verschieben (Fahrspur); Ecken werden gemittelt */
function nachRechts(l: P[], m: (i: number) => number): P[] {
  return l.map((p, i) => {
    const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)];
    const d = abstand(a, b) || 1;
    const k = m(i);
    return { x: p.x + ((b.y - a.y) / d) * k, y: p.y - ((b.x - a.x) / d) * k };
  });
}

/** Kürzeste Wege von (oder nach) außen: je Knoten die Länge und der Nachbar Richtung außen */
function vonAussen(netz: Netz, aussen: number[], bezug: P | null, rueckwaerts: boolean): { m: Float64Array; kante: (Kante | null)[] } {
  const n = netz.punkte.length;
  const m = new Float64Array(n).fill(Infinity), kante: (Kante | null)[] = new Array(n).fill(null);
  const nach: Kante[][] = Array.from({ length: n }, () => []);
  for (const k of netz.kanten) nach[rueckwaerts ? k.b : k.a].push(k);
  const haufen: [number, number][] = [];
  const rein = (w: number, u: number): void => {
    let i = haufen.push([w, u]) - 1;
    while (i && haufen[(i - 1) >> 1][0] > haufen[i][0]) [haufen[i], haufen[(i - 1) >> 1]] = [haufen[(i - 1) >> 1], haufen[i]], (i = (i - 1) >> 1);
  };
  const raus = (): [number, number] => {
    const o = haufen[0], l = haufen.pop()!;
    if (haufen.length) {
      haufen[0] = l;
      for (let i = 0; ; ) {
        let j = 2 * i + 1;
        if (j >= haufen.length) break;
        if (j + 1 < haufen.length && haufen[j + 1][0] < haufen[j][0]) j++;
        if (haufen[i][0] <= haufen[j][0]) break;
        [haufen[i], haufen[j]] = [haufen[j], haufen[i]];
        i = j;
      }
    }
    return o;
  };
  const min = bezug ? Math.min(...aussen.map((u) => abstand(netz.punkte[u], bezug))) : 0;
  for (const u of aussen) rein((m[u] = bezug ? abstand(netz.punkte[u], bezug) - min : 0), u);
  while (haufen.length) {
    const [w, u] = raus();
    if (w > m[u]) continue;
    for (const k of nach[u]) {
      const v = rueckwaerts ? k.a : k.b;
      // Zufahrten und Feldwege nur, wenn es nicht anders geht
      const neu = w + k.m * (/^(service|track|living_street)/.test(k.art) ? 2.5 : 1);
      if (neu < m[v]) rein((m[v] = neu), v), (kante[v] = k);
    }
  }
  return { m, kante };
}

export class Aufsteller {
  readonly plaetze = new Map<string, Platz>();
  /** Straßenpunkt beim Einsatzort; null = keine Straße in der Nähe */
  readonly anker: P | null = null;
  private readonly ankerKante: Kante | null = null;
  private readonly aussen: number[] = [];
  private readonly kreuzung: P[] = [];

  constructor(
    readonly mitte: LatLon,
    readonly netz: Netz | null,
  ) {
    if (!netz) return;
    let best = Infinity;
    for (const k of netz.kanten) {
      if (k.gesperrt) continue;
      const a = netz.punkte[k.a], b = netz.punkte[k.b];
      const z = zurStrecke({ x: 0, y: 0 }, a, b);
      if (z.m > ABSEITS_M) continue;
      // Autobahn nur, wenn der Einsatz wirklich darauf ist; Feldwege etwas nachrangig
      const wert = z.m + (/^motorway/.test(k.art) && z.m > 25 ? 120 : 0) + (k.art === "track" ? 15 : 0);
      if (wert < best) {
        best = wert;
        this.ankerKante = k;
        this.anker = { x: a.x + z.t * (b.x - a.x), y: a.y + z.t * (b.y - a.y) };
      }
    }
    if (!this.anker) return;
    const w = netz.punkte.map((p) => abstand(p, this.anker!));
    for (const grenze of [ANFAHRT_M + 40, 160, 70]) {
      this.aussen = w.flatMap((m, i) => (m > grenze ? [i] : []));
      if (this.aussen.length) break;
    }
    const nachbarn = new Map<number, Set<number>>();
    for (const k of netz.kanten) {
      if (/^(service|track)/.test(k.art)) continue;
      (nachbarn.get(k.a) ?? nachbarn.set(k.a, new Set()).get(k.a)!).add(k.b);
      (nachbarn.get(k.b) ?? nachbarn.set(k.b, new Set()).get(k.b)!).add(k.a);
    }
    for (const [i, s] of nachbarn) if (s.size >= 3) this.kreuzung.push(netz.punkte[i]);
  }

  /** Patient: bei einer Adresse vor dem Haus an der Straße, im Gelände genau dort */
  patient(): P {
    const o = { x: 0, y: 0 };
    if (!this.anker || !this.ankerKante) return o;
    const d = abstand(o, this.anker), rand = rechts(this.ankerKante.art) + 3.5;
    return d <= rand || d > 60 ? o : { x: this.anker.x * (1 - rand / d), y: this.anker.y * (1 - rand / d) };
  }

  private frei(p: P, l: number, heli: P | null, patient: P | null): boolean {
    if (heli && abstand(p, heli) < HELI_M) return false;
    if (patient && abstand(p, patient) < l / 2 + 1) return false;
    for (const b of this.plaetze.values()) if (abstand(p, b.p) < (l + MASSE[b.art].l) / 2 + ABSTAND_M) return false;
    return true;
  }

  /** Platz vergeben. Ein vergebener Platz bleibt, bis er mit `raeumen` frei wird. */
  platz(id: string, art: FzArt, o: { von?: LatLon | null; heli?: LatLon | null; notfalls: LatLon; nah?: boolean; patient?: boolean }): Platz {
    const schon = this.plaetze.get(id);
    if (schon) return schon;
    const heli = o.heli ? zuMeter(this.mitte, o.heli) : null;
    const pat = o.patient ? this.patient() : null;
    const pl = this.anStrasse(id, art, o.von ? zuMeter(this.mitte, o.von) : null, heli, pat, !!o.nah) ?? this.ohneStrasse(id, art, zuMeter(this.mitte, o.notfalls), heli, pat);
    this.plaetze.set(id, pl);
    return pl;
  }

  raeumen(id: string): void {
    this.plaetze.delete(id);
  }

  private anStrasse(id: string, art: FzArt, von: P | null, heli: P | null, pat: P | null, nah: boolean): Platz | null {
    const { netz, anker } = this;
    if (!netz || !anker) return null;
    const { l, weg } = MASSE[art];
    const wunsch = nah ? 6 : weg;
    const wege = vonAussen(netz, this.aussen, von, false);
    let best = null as { wert: number; p: P; roh: P; k: Kante } | null;
    for (const streng of [true, false]) {
      for (const k of netz.kanten) {
        if (k.gesperrt || k.m < 0.5) continue;
        const a = netz.punkte[k.a], b = netz.punkte[k.b];
        if (zurStrecke(anker, a, b).m > WEIT_M) continue;
        const r = rechts(k.art), ux = (b.x - a.x) / k.m, uy = (b.y - a.y) / k.m;
        const schmal = /^(service|track)/.test(k.art);
        for (let s = Math.min(1, k.m / 2); s <= k.m; s += 2) {
          const roh = { x: a.x + ux * s, y: a.y + uy * s };
          const d = abstand(roh, anker);
          if (d > WEIT_M) continue;
          const erreichbar = Number.isFinite(wege.m[k.a]);
          const wert = Math.abs(d - wunsch) + (d < wunsch ? 4 : 0) + (erreichbar ? Math.min(60, (wege.m[k.a] + s) * 0.03) : 80) + (schmal ? (art === "feuerwehr" ? 40 : 6) : 0) + (k.art === this.ankerKante?.art ? 0 : 8);
          if (best && wert >= best.wert) continue;
          const p = { x: roh.x + uy * r, y: roh.y - ux * r };
          if (streng && this.kreuzung.some((q) => abstand(q, roh) < l / 2 + 7)) continue;
          // gegenüber in derselben Höhe: dann käme niemand mehr durch
          const eng = [...this.plaetze.values()].some((q) => abstand(q.p, p) < 20 && Math.cos(((q.kurs * Math.PI) / 180) - Math.atan2(ux, uy)) < 0.3) ? 15 : 0;
          if (best && wert + eng >= best.wert) continue;
          if (this.frei(p, l, heli, pat)) best = { wert: wert + eng, p, roh, k };
        }
      }
      if (best) break;
    }
    if (!best) return null;
    const A = netz.punkte[best.k.a], B = netz.punkte[best.k.b];
    return { id, art, p: best.p, kurs: kursVon(A, B), kante: best.k, rein: this.anfahrt(best.k, best.p, wege.kante, wege.m) };
  }

  private anfahrt(k: Kante, ziel: P, kante: (Kante | null)[], m: Float64Array): P[] {
    const netz = this.netz!;
    if (!Number.isFinite(m[k.a])) return [ziel];
    const kanten: Kante[] = [];
    for (let u = k.a, i = 0; i < 4000; i++) {
      const v = kante[u];
      if (!v) break;
      kanten.unshift(v);
      u = v.a;
    }
    const roh = [...kanten.map((x) => netz.punkte[x.a]), netz.punkte[k.a]];
    const spur = [...kanten.map((x) => rechts(x.art)), rechts(k.art)];
    const l = nachRechts([...roh, this.aufKante(k, ziel)], (i) => spur[Math.min(i, spur.length - 1)]);
    l[l.length - 1] = ziel;
    return this.ausweichen(hinten(l, ANFAHRT_M), ziel);
  }

  /** An stehenden Fahrzeugen vorbei statt hindurch, in der Regel links. `selbst` ist der eigene Platz, dort bleibt die Linie. */
  private ausweichen(l: P[], selbst: P): P[] {
    const andere = [...this.plaetze.values()].map((x) => x.p).filter((p) => abstand(p, selbst) > 1);
    if (!andere.length || l.length < 2) return l;
    const out: P[] = [l[0]];
    for (let i = 1; i < l.length; i++) {
      const a = l[i - 1], b = l[i], d = abstand(a, b);
      if (!d) continue;
      const ux = (b.x - a.x) / d, uy = (b.y - a.y) / d, n = Math.max(1, Math.ceil(d / 3));
      for (let k = 1; k <= n; k++) {
        const p = { x: a.x + (b.x - a.x) * (k / n), y: a.y + (b.y - a.y) * (k / n) };
        let nl = 0, nr = 0;
        for (const q of andere) {
          const quer = (q.x - p.x) * uy - (q.y - p.y) * ux, laengs = Math.abs((q.x - p.x) * ux + (q.y - p.y) * uy);
          // steht es neben der eigenen Spur, ist Platz genug
          if (Math.abs(quer) >= 2.5) continue;
          const nah = Math.min(1, Math.max(0, (15 - laengs) / 7));
          if (quer > -0.4) nl = Math.max(nl, (2.6 - quer) * nah);
          else nr = Math.max(nr, (2.6 + quer) * nah);
        }
        const links = (nl - nr) * Math.min(1, abstand(p, selbst) / 5);
        out.push(Math.abs(links) > 0.05 ? { x: p.x - uy * links, y: p.y + ux * links } : p);
      }
    }
    // der eigene Platz gilt genau
    const ende = abstand(l[l.length - 1], selbst) < 0.5;
    if (ende) out[out.length - 1] = l[l.length - 1];
    return out;
  }

  /** Führt diese Strecke zu nah am Hubschrauber vorbei? */
  streift(l: P[], heli: LatLon): boolean {
    const h = zuMeter(this.mitte, heli);
    return l.some((p, i) => i > 0 && zurStrecke(h, l[i - 1], p).m < HELI_M - 1);
  }

  private aufKante(k: Kante, p: P): P {
    const a = this.netz!.punkte[k.a], b = this.netz!.punkte[k.b], t = zurStrecke(p, a, b).t;
    return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
  }

  /** Weg vom Platz hinaus, möglichst in Richtung `nach` */
  abfahrt(id: string, nach: LatLon | null): P[] {
    const pl = this.plaetze.get(id);
    if (!pl?.kante || !this.netz) return [];
    const { netz } = this;
    const w = vonAussen(netz, this.aussen, nach ? zuMeter(this.mitte, nach) : null, true);
    const l: P[] = [netz.punkte[pl.kante.b]], spur: number[] = [rechts(pl.kante.art)];
    let u = pl.kante.b;
    // nicht gleich umdrehen, außer in der Sackgasse
    const weiter = netz.kanten.filter((k) => k.a === u && k.b !== pl.kante!.a && Number.isFinite(w.m[k.b])).sort((x, y) => x.m + w.m[x.b] - y.m - w.m[y.b])[0];
    for (let k: Kante | null = weiter ?? w.kante[u], i = 0; k && i < 4000; k = w.kante[u], i++) {
      u = k.b;
      l.push(netz.punkte[u]);
      spur.push(rechts(k.art));
    }
    if (l.length < 2) return [];
    return this.ausweichen(vorne([pl.p, ...nachRechts(l, (i) => spur[i])], ANFAHRT_M), pl.p);
  }

  /** Keine Straße in der Nähe: dort, wo das Fahrzeug im Spiel steht, mit Abstand zu den anderen */
  private ohneStrasse(id: string, art: FzArt, p0: P, heli: P | null, pat: P | null): Platz {
    let p = p0;
    for (let i = 0; i < 60 && !this.frei(p, MASSE[art].l, heli, pat); i++) {
      const w = (i * 47 * Math.PI) / 180, r = 12 + 6 * Math.floor(i / 8);
      p = { x: p0.x + r * Math.sin(w), y: p0.y + r * Math.cos(w) };
    }
    return { id, art, p, kurs: Math.hypot(p.x, p.y) > 3 ? kursVon(p, { x: 0, y: 0 }) : 0, kante: null, rein: [p] };
  }

  grad(p: P): LatLon {
    return zuGrad(this.mitte, p);
  }
}

/** die ersten `m` Meter einer Linie */
function vorne(l: P[], m: number): P[] {
  const out = [l[0]];
  for (let i = 1; i < l.length; i++) {
    const d = abstand(l[i - 1], l[i]);
    if (d >= m) {
      const t = d ? m / d : 0;
      out.push({ x: l[i - 1].x + t * (l[i].x - l[i - 1].x), y: l[i - 1].y + t * (l[i].y - l[i - 1].y) });
      return out;
    }
    out.push(l[i]);
    m -= d;
  }
  return out;
}
const hinten = (l: P[], m: number): P[] => vorne([...l].reverse(), m).reverse();

export function laenge(l: P[]): number {
  let m = 0;
  for (let i = 1; i < l.length; i++) m += abstand(l[i - 1], l[i]);
  return m;
}
