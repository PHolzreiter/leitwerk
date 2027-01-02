/**
 * Wer steht gerade am Einsatzort, wer kommt, wer fährt? Übersetzt den Stand des Spiels in Aufträge an den MSFS:
 * hinstellen, zufahren, wegfahren, entfernen. Läuft nur beim Piloten, am Spiel selbst ändert sich nichts.
 */
import { distanceM, type LatLon } from "../../../sim/geo";
import type { PartnerFz, SimFahrzeug } from "../../../sim/engine";
import { Aufsteller, laenge, type FzArt, type Platz } from "./aufstellen";
import { modellFuer, trageModell, type Licht } from "./modelle";
import { nahe, strassenLaden, type Netz, type P } from "./strassen";

export interface Einheit {
  id: string;
  art: FzArt;
  /** da = steht dort, kommt = auf der Anfahrt */
  zustand: "da" | "kommt";
  /** im Bereitstellungsraum statt am Einsatzort */
  br: boolean;
  /** Sekunden bis zur Ankunft, wenn bekannt */
  rest: number | null;
  blau: boolean;
  /** wo es im Spiel gerade ist und woher es kommt */
  ort: LatLon;
  von: LatLon;
}
export type Auftrag =
  | { was: "setzen"; id: string; titel: string; lat: number; lon: number; kurs: number; licht: Licht; blau: boolean; pfad: [number, number][] }
  | { was: "fahren"; id: string; pfad: [number, number][]; blau: boolean }
  | { was: "weg"; id: string };

const HOECHSTENS = { bo: 9, br: 4 };
/** Erst setzen, wenn der Hubschrauber in der Nähe ist: Davor hat der MSFS das Gelände dort noch nicht geladen */
const SETZEN_M = 12_000;
const LOESCHEN_M = 20_000;
/** So nah sieht man ein Auto fahren */
const SICHT_M = 5_000;
/** mittleres Tempo auf dem letzten Stück, für den richtigen Zeitpunkt */
const MITTEL_MS = 9;
/** Antwortet der MSFS nicht, kann das Modell fehlen oder er lädt gerade: erst beim zweiten Mal sperren, und nur für eine Weile */
const SPERRE_MS = 5 * 60_000;

function artVon(x: SimFahrzeug): FzArt | null {
  if (x.pilot || x.kategorie === "NAH" || x.rmTyp === "NAH" || x.rmTyp === "ITH") return null;
  if (x.rmTyp === "NEF" || x.kategorie === "NEF" || x.rmTyp === "ACN") return "nef";
  if (x.rmTyp === "BEL" || x.rmTyp === "EL ÖBB") return "bel";
  return x.rmTyp === "KTW" || x.rmTyp === "SKTW" ? "ktw" : "rtw";
}
const PARTNER_ART: Record<PartnerFz["art"], FzArt | null> = { fw: "feuerwehr", pol: "polizei", berg: "berg", wasser: "berg", ki: null };

/** Fahrzeuge des Einsatzes, die am Ort sind oder gerade hinfahren */
export function einheiten(mit: SimFahrzeug[], partner: PartnerFz[], zeit: number): Einheit[] {
  const out: (Einheit & { seit: number })[] = [];
  const rest = (f: { start: number; dauer: number } | null): number | null => (f ? Math.max(0, (f.start - zeit) / 1000 + f.dauer) : null);
  for (const x of mit) {
    const art = artVon(x);
    if (!art) continue;
    const da = ["vorOrt", "warteKH", "suche"].includes(x.phase) && x.status === "amBO";
    const br = x.phase === "wartetBR" || x.phase === "bereitstellung";
    if (!da && x.phase !== "wartetBR" && !((x.phase === "anfahrt" || x.phase === "bereitstellung") && x.fahrt)) continue;
    const zustand = da || x.phase === "wartetBR" ? "da" : "kommt";
    out.push({ id: `fz:${x.id}`, art, zustand, br, rest: zustand === "kommt" ? rest(x.fahrt) : null, blau: !!x.blaulicht, ort: x.fuss?.park ?? { lat: x.lat, lon: x.lon }, von: herkunft(x), seit: x.vorOrtSeit ?? 0 });
  }
  for (const u of partner) {
    const art = PARTNER_ART[u.art];
    if (!art || !["anfahrt", "vorOrt", "bereitstellung", "wartetBR"].includes(u.phase)) continue;
    const zustand = u.phase === "vorOrt" || u.phase === "wartetBR" ? "da" : "kommt";
    // Feuerwehr und Polizei sichern die Stelle, ihr Blaulicht bleibt an
    out.push({ id: `pf:${u.id}`, art, zustand, br: u.phase === "wartetBR" || u.phase === "bereitstellung", rest: zustand === "kommt" ? rest(u.fahrt) : null, blau: true, ort: { lat: u.lat, lon: u.lon }, von: herkunft(u), seit: 0 });
  }
  return out.sort((a, b) => a.zustand.localeCompare(b.zustand) || a.seit - b.seit);
}

/** Woher es kommt: ein Punkt der Strecke vor dem Ziel, sonst die Dienststelle */
function herkunft(x: { heim: LatLon; fahrt: { coords: [number, number][] } | null }): LatLon {
  const c = x.fahrt?.coords;
  if (c?.length) {
    const z = { lat: c[c.length - 1][1], lon: c[c.length - 1][0] };
    for (let i = c.length - 2; i >= 0; i--) {
      const p = { lat: c[i][1], lon: c[i][0] };
      if (distanceM(p, z) > 450) return p;
    }
  }
  return x.heim;
}

type Stand = { ort: string; titel: string; platz: Platz | null; lat: number; lon: number; kurs: number; z: "kommt" | "steht" | "faehrt"; seit: number; blau: boolean; linie: P[] };
type Ort = { mitte: LatLon; aufsteller: Aufsteller | null };

export interface Umfeld {
  einsatz: string;
  bo: LatLon;
  br: LatLon | null;
  /** Trage beim Patienten zeigen (nicht im Großeinsatz) */
  trage: boolean;
  einheiten: Einheit[];
  /** Hubschrauber des Spielers im MSFS, null = keine Position */
  heli: (LatLon & { amBoden: boolean }) | null;
  /** 1 = Echtzeit; 0 = Pause */
  tempo: number;
  titel: string[];
  /** wohin ein Fahrzeug fährt, das nicht mehr gebraucht wird */
  nach: (id: string) => { ziel: LatLon | null; blau: boolean };
}

export class Lage {
  readonly stand = new Map<string, Stand>();
  /** Titel, die der MSFS nicht kennt */
  readonly gesperrt = new Set<string>();
  /** Fahrzeuge, für die es kein Modell gibt */
  readonly fehlt = new Set<FzArt>();
  private orte = new Map<string, Ort>();
  private unterwegs = new Map<string, number>();
  private versuche = new Map<string, { n: number; zuletzt: number }>();
  /** Fahrzeuge, die der MSFS gleich wieder entfernt hat: immer längere Pause bis zum nächsten Versuch */
  private pause = new Map<string, { n: number; bis: number }>();
  /** Einsatz- und Bereitstellungsort; rückt einer weiter (neue Adresse), bekommt er eine neue Nummer */
  private mitten = new Map<string, { p: LatLon; nr: number }>();

  constructor(
    private readonly senden: (a: Auftrag) => void,
    private readonly laden: (p: LatLon) => Promise<Netz | null> | null = strassenLaden,
    private readonly jetzt: () => number = Date.now,
  ) {}

  private ort(key: string, mitte: LatLon): Aufsteller | null {
    const o = this.orte.get(key);
    if (o && (nahe(o.mitte, mitte, 60) || [...this.stand.values()].some((s) => s.ort === key))) return o.aufsteller;
    for (const k of this.orte.keys()) if (k !== key && this.orte.size > 4 && ![...this.stand.values()].some((s) => s.ort === k)) this.orte.delete(k);
    const neu: Ort = { mitte, aufsteller: null };
    this.orte.set(key, neu);
    const p = this.laden(mitte);
    if (!p) neu.aufsteller = new Aufsteller(mitte, null);
    else void p.catch(() => null).then((n) => (neu.aufsteller = new Aufsteller(mitte, n)));
    return neu.aufsteller;
  }

  /** ein Takt (etwa jede Sekunde); ohne Umfeld ist kein Einsatz mehr da */
  takt(u: Umfeld | null): void {
    const t = this.jetzt();
    for (const [id, s] of this.stand) if ((s.z === "faehrt" && t - s.seit > 90_000) || (s.z === "kommt" && t - s.seit > 120_000)) this.entfernen(id);
    for (const x of this.gesperrt) if (t - (this.versuche.get(x)?.zuletzt ?? 0) > SPERRE_MS) this.entsperren(x);
    // Menü, Laden, Aussetzer: Ohne Position weiß niemand, was in der Nähe ist. Alles bleibt, wie es ist.
    if (u && !u.heli) return;
    const heli = u?.heli?.amBoden ? u.heli : null;
    if (u) for (const br of [false, true]) this.merkeMitte(u, br);
    const weit = u?.heli ? distanceM(u.heli, u.bo) : 0;
    const sichtbar = !!u?.heli && weit < SICHT_M && u.tempo === 1;
    this.fehlt.clear();
    // landet der Hubschrauber auf einer Strecke, fährt dort niemand mehr
    if (heli) for (const [id, s] of this.stand) if (s.z !== "steht" && this.orte.get(s.ort)?.aufsteller?.streift(s.linie, heli)) this.entfernen(id);
    // wer in einem Bereitstellungsraum wartet, dessen Ort niemand kennt, steht nirgends
    const da = (u?.einheiten ?? []).filter((x) => !x.br || u!.br);
    const soll = new Map<string, Einheit>();
    if (u && weit < LOESCHEN_M) for (const x of da) soll.set(x.id, x);
    const trageId = u?.trage && weit < LOESCHEN_M ? `pat:${u.einsatz}` : "";
    for (const [id, s] of [...this.stand]) {
      if (s.z === "faehrt" || (id === trageId && s.ort === this.key(u!, false))) continue;
      const x = soll.get(id);
      if (x && s.ort === this.key(u!, x.br)) continue;
      const o = u?.nach(id) ?? null;
      this.abfahren(id, s, o?.ziel ?? null, o?.blau ?? false, this.hinausSehen && (sichtbar || !u), heli);
    }
    this.hinausSehen = sichtbar;
    if (!u || weit > SETZEN_M) return;
    if (!da.length && !trageId) return;
    const bo = this.ort(this.key(u, false), u.bo);
    const br = u.br ? this.ort(this.key(u, true), u.br) : null;
    const trage = trageId && bo && !this.stand.has(trageId) && (this.pause.get(trageId)?.bis ?? 0) <= t ? trageModell(u.titel, this.gesperrt) : null;
    if (trage) {
      const p = bo!.grad(bo!.patient());
      this.setzen(trageId, { ort: this.key(u, false), titel: trage, platz: null, ...p, kurs: 0, z: "steht", seit: t, blau: false, linie: [] }, "beacon", []);
    }
    const zahl = { bo: 0, br: 0 };
    for (const s of this.stand.values()) if (s.platz && s.z !== "faehrt") zahl[s.ort.startsWith("br:") ? "br" : "bo"]++;
    for (const x of da) {
      if (x.zustand === "kommt") this.unterwegs.set(x.id, t);
      if (this.stand.has(x.id) || (this.pause.get(x.id)?.bis ?? 0) > t) continue;
      const wo = x.br ? "br" : "bo";
      const a = wo === "br" ? br : bo;
      if (!a) continue;
      const m = modellFuer(x.art, u.titel, this.gesperrt, { id: x.id, dort: [...this.stand.values()].map((s) => s.titel) });
      if (!m) {
        this.fehlt.add(x.art);
        continue;
      }
      // kommt erst: Platz aussuchen, wenn es Zeit zum Losfahren ist (spätestens 60 s davor)
      if (x.zustand === "kommt" && (!sichtbar || x.rest === null || x.rest > 60)) continue;
      if (zahl[wo] >= HOECHSTENS[wo]) continue;
      const pl = a.platz(x.id, x.art, { von: x.von, heli, notfalls: x.ort, nah: wo === "br", patient: !!trageId && wo === "bo" });
      const pfad = pl.rein.map((p) => a.grad(p));
      const imWeg = !!heli && a.streift(pl.rein, heli);
      if (x.zustand === "kommt" && (imWeg || x.rest! > laenge(pl.rein) / MITTEL_MS)) {
        // zu früh, oder der Hubschrauber steht auf der Strecke (dann ist es erst bei der Ankunft da): Platz bis zum nächsten Takt wieder frei geben
        a.raeumen(x.id);
        continue;
      }
      const eben = t - (this.unterwegs.get(x.id) ?? -1e9) < 20_000;
      const faehrt = sichtbar && !imWeg && laenge(pl.rein) > 20 && (x.zustand === "kommt" || eben);
      zahl[wo]++;
      const titel = x.blau || !m.aus ? m.titel : m.aus;
      this.setzen(x.id, { ort: this.key(u, wo === "br"), titel, platz: pl, ...a.grad(pl.p), kurs: pl.kurs, z: faehrt ? "kommt" : "steht", seit: t, blau: x.blau, linie: faehrt ? pl.rein : [] }, m.licht, faehrt ? pfad.map((p): [number, number] => [p.lat, p.lon]) : []);
    }
  }
  private hinausSehen = false;

  private key(u: Umfeld, br: boolean): string {
    const k = `${br ? "br" : "bo"}:${u.einsatz}`;
    return `${k}:${this.mitten.get(k)?.nr ?? 0}`;
  }
  private merkeMitte(u: Umfeld, br: boolean): void {
    const p = br ? u.br : u.bo, k = `${br ? "br" : "bo"}:${u.einsatz}`, alt = this.mitten.get(k);
    if (p && !(alt && nahe(alt.p, p, 60))) this.mitten.set(k, { p, nr: (alt?.nr ?? 0) + 1 });
  }

  private setzen(id: string, s: Stand, licht: Licht, pfad: [number, number][]): void {
    this.stand.set(id, s);
    this.senden({ was: "setzen", id, titel: s.titel, lat: s.lat, lon: s.lon, kurs: s.kurs, licht, blau: s.blau, pfad });
  }

  private abfahren(id: string, s: Stand, ziel: LatLon | null, blau: boolean, sehen: boolean, heli: LatLon | null): void {
    const a = this.orte.get(s.ort)?.aufsteller;
    const weg = sehen && s.z === "steht" && s.platz && a ? a.abfahrt(id, ziel) : [];
    if (weg.length < 2 || (heli && a!.streift(weg, heli))) return this.entfernen(id);
    s.z = "faehrt";
    s.seit = this.jetzt();
    s.linie = weg;
    this.raeumen(s, id);
    this.senden({ was: "fahren", id, blau, pfad: weg.map((p) => a!.grad(p)).map((p): [number, number] => [p.lat, p.lon]) });
  }

  private raeumen(s: Stand, id: string): void {
    this.orte.get(s.ort)?.aufsteller?.raeumen(id);
  }

  private entfernen(id: string): void {
    const s = this.stand.get(id);
    if (!s) return;
    this.raeumen(s, id);
    this.stand.delete(id);
    this.senden({ was: "weg", id });
  }

  /** Meldung vom MSFS: angekommen (da, gestellt), abgefahren (weg) oder vom MSFS selbst entfernt (verloren) */
  fertig(id: string, art: string): void {
    const s = this.stand.get(id);
    if (!s) return;
    if (art === "verloren") {
      this.raeumen(s, id);
      this.stand.delete(id);
      // steht gleich wieder da, ohne noch einmal zuzufahren
      this.unterwegs.delete(id);
      const t = this.jetzt(), n = t - s.seit < 30_000 ? (this.pause.get(id)?.n ?? 0) + 1 : 0;
      if (n) this.pause.set(id, { n, bis: t + Math.min(300, 5 * 2 ** n) * 1000 });
      else this.pause.delete(id);
    } else if (art !== "weg") s.z = "steht";
    else if (s.z === "faehrt") this.stand.delete(id);
  }

  /** Der MSFS hat ein Modell nicht gesetzt: noch einmal versuchen, beim zweiten Mal das nächste nehmen */
  gescheitert(id: string): void {
    const s = this.stand.get(id);
    if (!s) return;
    this.raeumen(s, id);
    this.stand.delete(id);
    this.nichtGesetzt(s.titel, s.seit);
  }
  /** `um`: wann es gesetzt wurde. Mehrere Fahrzeuge in derselben Ladepause zählen als ein Versuch. */
  nichtGesetzt(titel: string, um: number): void {
    const t = this.jetzt(), v = this.versuche.get(titel) ?? { n: 0, zuletzt: -1e9 };
    if (um >= v.zuletzt) this.versuche.set(titel, { n: v.n + 1, zuletzt: t });
    if (this.versuche.get(titel)!.n >= 2) this.gesperrt.add(titel);
  }
  /** Das Modell gibt es: Es steht, oder es kam nur zu spät */
  entsperren(titel: string): void {
    this.gesperrt.delete(titel);
    this.versuche.delete(titel);
  }
  /** „Modelle suchen“: alles noch einmal versuchen */
  neuVersuchen(): void {
    this.gesperrt.clear();
    this.versuche.clear();
  }

  allesWeg(): void {
    for (const id of [...this.stand.keys()]) this.entfernen(id);
  }

  /** neue Verbindung: Der MSFS kennt die alten Fahrzeuge nicht mehr */
  vergessen(): void {
    for (const [id, s] of this.stand) this.raeumen(s, id);
    this.stand.clear();
    this.unterwegs.clear();
    this.mitten.clear();
    this.pause.clear();
    this.neuVersuchen();
  }
}
