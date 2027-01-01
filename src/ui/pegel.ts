/**
 * Gleich laute Stimmen der Mitspieler: Leise wird langsam lauter, laut wird leiser. Danach fangen ein leichter
 * Kompressor und ein Begrenzer einzelne laute Stellen ab, damit nichts übersteuert.
 * Je Sprecher ein eigener Regler, der seinen Stand über Stücke und Funksprüche hinweg behält.
 */

/** Zielpegel (Mittel der Sprache) und Grenzen der Verstärkung in dB */
const ZIEL_DB = -20;
const MIN_DB = -12;
const MAX_DB = 18;
/** darunter ist es Rauschen: Verstärkung bleibt stehen (rund −48 dBFS) */
const RAUSCH_SCHWELLE = 0.004;
/** so schnell ändert sich die Verstärkung (dB je Sekunde Sprache); in der ersten Sekunde eines neuen Sprechers schneller */
const HOCH = 6;
const RUNTER = 12;
const ANFANG = 30;
/** Kompressor: ab −12 dBFS werden aus 2,5 dB mehr nur 1 dB mehr – ohne Ausgleich, Rauschen wird dadurch nicht lauter */
const KOMP_AB = 0.25;
const KOMP_HOCH = 1 / 2.5 - 1;
/** Länge eines Messstücks (Sekunden) */
const BLOCK = 0.02;

const db = (x: number): number => 20 * Math.log10(x);
const faktor = (d: number): number => 10 ** (d / 20);

/** Begrenzer: bis 70 % der Decke unverändert, darüber weich gegen die Decke (nie darüber) */
export function begrenzen(x: number, decke: number): number {
  const a = Math.abs(x);
  const ab = decke * 0.7;
  if (a <= ab) return x;
  return Math.sign(x) * (ab + (decke - ab) * Math.tanh((a - ab) / (decke - ab)));
}

export class PegelRegler {
  private readonly block: number;
  private readonly anstieg: number;
  private readonly abfall: number;
  /** laufendes Messstück */
  private summe = 0;
  private n = 0;
  /** leisestes Stück der letzten ein bis zwei Sekunden (Grundrauschen) */
  private bodenJetzt = Infinity;
  private bodenVorher = Infinity;
  private bodenZahl = 0;
  /** mittlere Leistung der Sprache und wie viele Stücke schon gemessen sind */
  private leistung = 0;
  private gemessen = 0;
  /** Verstärkung: Ziel in dB, jetzt als Faktor (gleitet je Wert, keine Sprünge) */
  private zielDb = 0;
  private v = 1;
  private schritt = 0;
  /** Hüllkurve für den Kompressor */
  private huelle = 0;

  constructor(rate: number) {
    this.block = Math.max(1, Math.round(rate * BLOCK));
    this.anstieg = 1 - Math.exp(-1 / (rate * 0.003));
    this.abfall = 1 - Math.exp(-1 / (rate * 0.12));
  }

  /** Verstärkung gerade (dB, ohne Kompressor) */
  get verstaerkungDb(): number {
    return db(this.v);
  }

  private messen(): void {
    const p = this.summe / this.n;
    this.summe = 0;
    this.n = 0;
    const rms = Math.sqrt(p);
    this.bodenJetzt = Math.min(this.bodenJetzt, rms);
    const boden = Math.min(this.bodenJetzt, this.bodenVorher);
    if (++this.bodenZahl >= 1 / BLOCK) {
      this.bodenVorher = this.bodenJetzt;
      this.bodenJetzt = Infinity;
      this.bodenZahl = 0;
    }
    // Pause oder gleichmäßiges Rauschen: Verstärkung halten
    if (rms > Math.max(RAUSCH_SCHWELLE, boden * 2.5)) {
      this.gemessen++;
      // am Anfang der echte Durchschnitt, später ein gleitender über rund 1,5 s Sprache
      this.leistung += (p - this.leistung) * Math.max(1 / this.gemessen, BLOCK / 1.5);
      const soll = Math.max(MIN_DB, Math.min(MAX_DB, ZIEL_DB - db(Math.sqrt(this.leistung))));
      const neu = this.gemessen * BLOCK < 1;
      const diff = soll - this.zielDb;
      this.zielDb += Math.max(-(neu ? ANFANG : RUNTER) * BLOCK, Math.min((neu ? ANFANG : HOCH) * BLOCK, diff));
    }
    this.schritt = (faktor(this.zielDb) - this.v) / this.block;
  }

  /** Stück an Ort und Stelle angleichen; decke = höchster erlaubter Wert */
  verarbeiten<T extends Float32Array>(d: T, decke = 0.9): T {
    for (let i = 0; i < d.length; i++) {
      const x = d[i];
      this.summe += x * x;
      if (++this.n >= this.block) this.messen();
      this.v += this.schritt;
      const y = x * this.v;
      const a = Math.abs(y);
      this.huelle += (a - this.huelle) * (a > this.huelle ? this.anstieg : this.abfall);
      const k = this.huelle > KOMP_AB ? (this.huelle / KOMP_AB) ** KOMP_HOCH : 1;
      d[i] = begrenzen(y * k, decke);
    }
    return d;
  }
}

/** Regler je Sprecher (Kennung des Mitspielers) */
const regler = new Map<string, PegelRegler>();

export function stimmeAngleichen<T extends Float32Array>(sprecher: string, d: T, rate: number, decke = 0.9): T {
  let r = regler.get(sprecher);
  if (!r) {
    if (regler.size > 50) regler.clear();
    regler.set(sprecher, (r = new PegelRegler(rate)));
  }
  return r.verarbeiten(d, decke);
}
