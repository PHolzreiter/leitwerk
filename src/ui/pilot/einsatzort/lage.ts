/**
 * Wer steht gerade an den Einsatzorten in der Nähe, wer kommt, wer fährt? Übersetzt den Stand des Spiels in Aufträge an den MSFS:
 * hinstellen, zufahren, wegfahren, entfernen. Läuft nur beim Piloten, am Spiel selbst ändert sich nichts.
 */
import { distanceM, type LatLon } from "../../../sim/geo";
import type { Fahrt, PartnerFz, SimFahrzeug } from "../../../sim/engine";
import { Aufsteller, HELI_M, laenge, type FzArt, type Platz } from "./aufstellen";
import { modellFuer, trageModell, type Licht, type Modell } from "./modelle";
import { nahe, strassenLaden, zuGrad, zuMeter, type Netz } from "./strassen";
import { abJetzt, punktBei, streckeKennung, streckeRest, vomPlatz, zumPlatz, type Weg } from "./strecke";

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
  /** Fahrt aus dem Spiel; ohne sie wird nur das letzte Stück gezeigt */
  fahrt?: Fahrt | null;
}
export type Auftrag =
  | { was: "setzen"; id: string; titel: string; lat: number; lon: number; kurs: number; licht: Licht; blau: boolean; pfad: [number, number][]; zeiten?: number[]; hinaus?: boolean }
  | { was: "fahren"; id: string; pfad: [number, number][]; blau: boolean; zeiten?: number[]; halt?: [number, number, number] }
  | { was: "licht"; id: string; blau: boolean }
  | { was: "pause"; an: boolean }
  | { was: "weg"; id: string };

/** so viele stehen höchstens an einem Ort; `fremd`: bei einem anderen Einsatz */
const HOECHSTENS = { bo: 9, br: 4, fremd: 5 };
/** so viele fahren höchstens gleichzeitig, die nächsten zuerst */
const FAHREN_MAX = 12;
/** Erst setzen, wenn der Hubschrauber in der Nähe ist: Davor hat der MSFS das Gelände dort noch nicht geladen */
const SETZEN_M = 12_000;
const LOESCHEN_M = 20_000;
/** So nah sieht man ein Auto fahren */
const SICHT_M = 5_000;
/** ein Stück weiter weg verschwindet es wieder (nicht an derselben Grenze, sonst flackert es) */
const SICHT_WEG_M = 7_000;
/** so viel später als geplant darf es ankommen (enge Bergstraßen) */
const RESERVE_MS = 4 * 60_000;
/** kurz vor dem Ende lohnt sich das Erscheinen nicht mehr (s) */
const REST_MIN = 12;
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
    out.push({ id: `fz:${x.id}`, art, zustand, br, rest: zustand === "kommt" ? rest(x.fahrt) : null, fahrt: zustand === "kommt" ? x.fahrt : null, blau: !!x.blaulicht, ort: x.fuss?.park ?? { lat: x.lat, lon: x.lon }, von: herkunft(x), seit: x.vorOrtSeit ?? 0 });
  }
  for (const u of partner) {
    const art = PARTNER_ART[u.art];
    if (!art || !["anfahrt", "vorOrt", "bereitstellung", "wartetBR"].includes(u.phase)) continue;
    const zustand = u.phase === "vorOrt" || u.phase === "wartetBR" ? "da" : "kommt";
    // Feuerwehr und Polizei sichern die Stelle, ihr Blaulicht bleibt an
    out.push({ id: `pf:${u.id}`, art, zustand, br: u.phase === "wartetBR" || u.phase === "bereitstellung", rest: zustand === "kommt" ? rest(u.fahrt) : null, fahrt: zustand === "kommt" ? u.fahrt : null, blau: true, ort: { lat: u.lat, lon: u.lon }, von: herkunft(u), seit: 0 });
  }
  return out.sort((a, b) => a.zustand.localeCompare(b.zustand) || a.seit - b.seit);
}

/** Woher es kommt: ein Punkt der Strecke vor dem Ziel, sonst die Dienststelle */
function herkunft(x: { heim: LatLon; fahrt: { coords: [number, number][] } | null }): LatLon {
  const c = x.fahrt?.coords;
  if (!c?.length) return x.heim;
  return punktBei(c, 450, true) ?? { lat: c[0][1], lon: c[0][0] };
}

/** Wer gerade irgendwohin fährt, ohne an einem gezeigten Einsatzort zu stehen oder dorthin zu kommen (Transport, Rückfahrt …) */
export function fahrende(fz: SimFahrzeug[], partner: PartnerFz[]): Einheit[] {
  const out: Einheit[] = [];
  const dazu = (id: string, art: FzArt | null, x: SimFahrzeug | PartnerFz): void => {
    if (art && (x.fahrt || x.phase === "routing")) out.push({ id, art, zustand: "kommt", br: false, rest: null, fahrt: x.fahrt, blau: !!x.blaulicht, ort: { lat: x.lat, lon: x.lon }, von: x.heim });
  };
  for (const x of fz) dazu(`fz:${x.id}`, artVon(x), x);
  for (const u of partner) dazu(`pf:${u.id}`, PARTNER_ART[u.art], u);
  return out;
}

type Stand = {
  ort: string; titel: string; art: FzArt | null; licht: Licht; platz: Platz | null; lat: number; lon: number; kurs: number;
  /** kommt = fährt zu seinem Platz, faehrt = fährt weg oder vorbei */
  z: "kommt" | "steht" | "faehrt";
  seit: number; blau: boolean;
  /** spätestens dann muss die Fahrt zu Ende sein */
  bis: number;
  /** Kennung der Strecke aus dem Spiel, null = nur das letzte Stück ohne Zeitplan */
  strecke: string | null;
  /** seit wann es auf seine Strecke wartet (das Spiel rechnet sie gerade) */
  wartet?: number;
  /** Ersatzfahrzeug, dessen Modell der MSFS nicht gemeldet hat */
  geraten?: boolean;
};
/** Zusatz im Schlüssel: Aufstellung am Ende der Strecke statt beim Patienten */
const ENDE = ":ende";
type Ort = { mitte: LatLon; aufsteller: Aufsteller | null };

/** Alles, was der Hubschrauber sieht: auch andere Einsätze und Fahrzeuge, die nur vorbeifahren */
export interface Welt extends Pick<Umfeld, "heli" | "tempo" | "titel" | "nach"> {
  zeit: number;
  andere: Umfeld[];
  fahrende: Einheit[];
}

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
  /** ohne Zusatzpaket: Modell für das eine Fahrzeug, das den Einsatzort zeigt */
  ersatz?: (Modell & { geraten: boolean }) | null;
  /** wohin ein Fahrzeug fährt, das nicht mehr gebraucht wird */
  nach: (id: string) => { ziel: LatLon | null; blau: boolean };
}

export class Lage {
  readonly stand = new Map<string, Stand>();
  /** Titel, die der MSFS nicht kennt */
  readonly gesperrt = new Set<string>();
  /** zuletzt nicht gesetzt: bleibt auch beim nächsten Versuch hier, bis es klappt */
  readonly abgelehnt = new Set<string>();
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
    for (const k of this.orte.keys()) if (k !== key && this.orte.size > 12 && ![...this.stand.values()].some((s) => s.ort === k)) this.orte.delete(k);
    const neu: Ort = { mitte, aufsteller: null };
    this.orte.set(key, neu);
    const p = this.laden(mitte);
    if (!p) neu.aufsteller = new Aufsteller(mitte, null);
    else void p.catch(() => null).then((n) => (neu.aufsteller = new Aufsteller(mitte, n)));
    return neu.aufsteller;
  }

  /** ein Takt (etwa jede Sekunde). `u`: der eigene Einsatz, `w`: was sonst in der Nähe ist. Ohne beides ist nichts mehr da. */
  takt(u: Umfeld | null, w?: Welt): void {
    const t = this.jetzt(), dt = t - this.letzter;
    this.letzter = t;
    const b = w ?? u;
    // Das Spiel steht: Wer fährt, hält an, und seine Frist läuft nicht
    const pause = !!b && b.tempo === 0;
    if (pause !== this.pausiert) this.senden({ was: "pause", an: (this.pausiert = pause) });
    if (pause) for (const s of this.stand.values()) s.bis += Math.max(0, Math.min(dt, 5000));
    for (const [id, s] of this.stand) if (s.z !== "steht" && t > s.bis) this.entfernen(id);
    for (const x of this.gesperrt) if (t - (this.versuche.get(x)?.zuletzt ?? 0) > SPERRE_MS) this.wiederVersuchen(x);
    // Menü, Laden, Aussetzer: Ohne Position weiß niemand, was in der Nähe ist. Alles bleibt, wie es ist.
    if (b && !b.heli) return;
    // Spielstand geladen oder Zeit verstellt: Alles steht woanders, also neu hinstellen
    if (w) {
      const sprung = w.zeit - this.zeit - (t - this.zeitUm) * Math.max(1, w.tempo, this.zeitTempo);
      // kleine Lücke (Verbindung kurz weg): Die Uhr im MSFS ging anders, also die Strecken neu schicken
      this.drift = !this.zeitUm || w.tempo > 1 || this.zeitTempo > 1 ? 0 : this.drift + (w.zeit - this.zeit) - (t - this.zeitUm) * this.zeitTempo;
      if (this.zeitUm && (w.zeit < this.zeit - 3000 || sprung > 120_000)) {
        this.allesWeg();
        this.drift = 0;
      } else if (Math.abs(this.drift) > 4000) {
        for (const s of this.stand.values()) if (s.strecke && s.z !== "steht") s.strecke = "";
        this.drift = 0;
      }
      this.zeitUm = t;
      this.zeitTempo = w.tempo;
    }
    this.zeit = w?.zeit ?? 0;
    this.titel = b?.titel ?? [];
    const H = b?.heli ?? null, heli = H?.amBoden ? H : null, tempo = b?.tempo ?? 1, titel = b?.titel ?? [];
    const entfernt = (p: LatLon): number => (H ? distanceM(H, p) : Infinity);
    const siehtFahren = (p: LatLon, schon = false): boolean => tempo === 1 && entfernt(p) < (schon ? SICHT_WEG_M : SICHT_M);
    const orte = [...(u ? [u] : []), ...(w?.andere ?? [])];
    for (const o of orte) for (const br of [false, true]) this.merkeMitte(o, br);
    this.fehlt.clear();

    // wer soll wo stehen oder hinkommen? (wer in einem Bereitstellungsraum wartet, dessen Ort niemand kennt, steht nirgends)
    const soll = new Map<string, { x: Einheit; o: Umfeld }>();
    for (const o of orte) {
      const m = entfernt(o.bo), [neu, weg] = o === u ? [SETZEN_M, LOESCHEN_M] : [SICHT_M, SICHT_WEG_M];
      for (const x of o.einheiten) if ((!x.br || o.br) && !soll.has(x.id) && (m < neu || (m < weg && this.stand.has(x.id)))) soll.set(x.id, { x, o });
    }
    const frei = new Map((w?.fahrende ?? []).filter((x) => !soll.has(x.id)).map((x) => [x.id, x]));
    const trageId = u?.trage && entfernt(u.bo) < LOESCHEN_M ? `pat:${u.einsatz}` : "";

    const ersatzId = u?.ersatz && entfernt(u.bo) < LOESCHEN_M ? `ers:${u.einsatz}` : "";

    for (const [id, s] of [...this.stand]) {
      if ((id === trageId || id === ersatzId) && s.ort === this.key(u!, false) && !(s.geraten && u!.ersatz && !u!.ersatz.geraten)) continue;
      if (id.startsWith("ers:")) {
        this.entfernen(id);
        continue;
      }
      const da = soll.get(id), f = frei.get(id), x = da?.x ?? f;
      // außer Sicht oder im Zeitraffer fährt niemand
      if (s.strecke && s.z !== "steht" && x && tempo !== 0 && !siehtFahren(x.ort, true)) {
        this.entfernen(id);
        continue;
      }
      if (x && s.blau !== x.blau) this.blaulicht(id, s, x.blau);
      // Das Spiel steht: alles bleibt, wo es ist
      if (tempo === 0) continue;
      if (da) {
        const wo = this.key(da.o, da.x.br), hier = s.ort === wo || s.ort === `${wo}${ENDE}`;
        if (hier && s.z === "steht") continue;
        if (da.x.fahrt && da.x.zustand === "kommt") {
          // Der Hubschrauber ist auf dem Platz gelandet, zu dem es gerade fährt: dann ein anderer Platz
          const besetzt = hier && !!heli && !!s.platz && distanceM(heli, s) < HELI_M;
          if (hier && s.z === "kommt" && !besetzt && s.strecke === streckeKennung(da.x.fahrt)) continue;
          // nur das letzte Stück: fährt einfach zu Ende
          if (hier && s.z === "kommt" && !besetzt && s.strecke === null) continue;
          if (siehtFahren(da.x.ort, true) && this.hinlenken(id, s, da.x, da.o, heli)) continue;
        } else if (hier && s.z === "kommt") {
          if (!(heli && s.platz && distanceM(heli, s) < HELI_M)) continue;
        } else if (s.z === "faehrt" && !s.strecke) continue;
        this.entfernen(id);
        continue;
      }
      if (s.z === "faehrt") {
        // neue Strecke aus dem Spiel
        if (f?.fahrt && tempo === 1 && s.strecke !== streckeKennung(f.fahrt) && streckeRest(f.fahrt, this.zeit) > REST_MIN) this.umlenken(id, s, f);
        continue;
      }
      // nicht mehr gebraucht: Die Strecke ist meist eine Sekunde später da
      if (f && !f.fahrt && siehtFahren(s, true)) {
        s.wartet ??= t;
        if (t - s.wartet < 5000) continue;
      }
      if (f?.fahrt && siehtFahren(s.z === "steht" ? s : f.ort, true) && this.losfahren(id, s, f)) continue;
      const z = b?.nach(id) ?? null;
      this.abfahren(id, s, z?.ziel ?? null, z?.blau ?? false, b ? siehtFahren(s) : this.hinausSehen);
    }
    this.hinausSehen = !!u && siehtFahren(u.bo);
    if (!b) return;

    let fahren = 0;
    for (const s of this.stand.values()) if (s.z !== "steht") fahren++;
    for (const o of orte) {
      const eigen = o === u, weit = entfernt(o.bo);
      if (weit > (eigen ? SETZEN_M : SICHT_M)) continue;
      const mitTrage = eigen && !!trageId, mitErsatz = eigen && !!ersatzId;
      if (!o.einheiten.some((x) => !x.br || o.br) && !mitTrage && !mitErsatz) continue;
      const bo = this.ort(this.key(o, false), o.bo);
      const br = o.br ? this.ort(this.key(o, true), o.br) : null;
      const trage = mitTrage && bo && !this.stand.has(trageId) && (this.pause.get(trageId)?.bis ?? 0) <= t ? trageModell(titel, this.gesperrt) : null;
      if (trage) {
        const p = bo!.grad(bo!.patient());
        this.setzen(trageId, { ort: this.key(o, false), titel: trage, art: null, licht: "beacon", platz: null, ...p, kurs: 0, z: "steht", seit: t, bis: 0, blau: false, strecke: null }, null);
      }
      // steht schon da, bevor jemand eintrifft: Es zeigt dem Piloten nur, wo er hinmuss
      if (mitErsatz && bo && !this.stand.has(ersatzId) && (this.pause.get(ersatzId)?.bis ?? 0) <= t) {
        const pl = bo.platz(ersatzId, "rtw", { heli, notfalls: o.bo, patient: mitTrage });
        this.setzen(ersatzId, { ort: this.key(o, false), titel: o.ersatz!.titel, art: "rtw", licht: o.ersatz!.licht, platz: pl, ...bo.grad(pl.p), kurs: pl.kurs, z: "steht", seit: t, bis: 0, blau: true, strecke: null, geraten: o.ersatz!.geraten }, null);
      }
      const zahl = (wo: string): number => [...this.stand.values()].filter((s) => s.platz && s.z !== "faehrt" && (s.ort === wo || s.ort === `${wo}${ENDE}`)).length;
      for (const x of o.einheiten) {
        if (soll.get(x.id)?.o !== o) continue;
        if (x.zustand === "kommt") this.unterwegs.set(x.id, t);
        if (this.stand.has(x.id) || (this.pause.get(x.id)?.bis ?? 0) > t) continue;
        const wo = this.key(o, x.br);
        if (!(x.br ? br : bo)) continue;
        const m = modellFuer(x.art, titel, this.gesperrt, { id: x.id, dort: [...this.stand.values()].map((s) => s.titel) });
        if (!m) {
          if (eigen) this.fehlt.add(x.art);
          continue;
        }
        const strecke = x.zustand === "kommt" && x.fahrt ? x.fahrt : null;
        const sichtbar = siehtFahren(x.fahrt ? x.ort : o.bo);
        // ohne Strecke aus dem Spiel: Platz aussuchen, wenn es Zeit zum Losfahren ist (spätestens 60 s davor)
        if (x.zustand === "kommt" && (!sichtbar || (!strecke && (x.rest === null || x.rest > 60)))) continue;
        if (zahl(wo) >= (!eigen ? HOECHSTENS.fremd : x.br ? HOECHSTENS.br : HOECHSTENS.bo)) continue;
        if (x.zustand === "kommt" && fahren >= FAHREN_MAX) {
          if (!eigen || !this.einenWeniger(frei, entfernt)) continue;
          fahren--;
        }
        const plan = this.parken(x, o, heli, mitTrage);
        if (!plan) continue;
        const { a, pl, weg } = plan;
        if (x.zustand === "kommt" && !weg && (x.rest === null || x.rest > laenge(pl.rein) / MITTEL_MS)) {
          // zu früh: Platz bis zum nächsten Takt wieder frei geben
          a.raeumen(x.id);
          continue;
        }
        const eben = t - (this.unterwegs.get(x.id) ?? -1e9) < 20_000;
        const nah = !weg && sichtbar && laenge(pl.rein) > 20 && (x.zustand === "kommt" || eben) ? { l: pl.rein, t: [] } : null;
        const fahrt = weg ?? nah;
        if (fahrt) fahren++;
        this.setzen(
          x.id,
          {
            ort: plan.wo, titel: x.blau || !m.aus ? m.titel : m.aus, art: x.art, licht: m.licht, platz: pl, ...a.grad(pl.p), kurs: pl.kurs,
            z: fahrt ? "kommt" : "steht", seit: t, bis: t + (weg ? weg.t[weg.t.length - 1] * 1000 + RESERVE_MS : 120_000), blau: x.blau, strecke: weg ? streckeKennung(strecke!) : null,
          },
          fahrt && { ...fahrt, mitte: a.mitte },
        );
      }
    }
    // wer nur vorbeifährt: die nächsten zuerst
    for (const x of [...frei.values()].map((x) => ({ x, m: entfernt(x.ort) })).sort((p, q) => p.m - q.m)) {
      if (x.m > SICHT_M || tempo !== 1 || fahren >= FAHREN_MAX) break;
      const { id, fahrt, art, blau } = x.x;
      if (!fahrt || this.stand.has(id) || (this.pause.get(id)?.bis ?? 0) > t || streckeRest(fahrt, this.zeit) < REST_MIN) continue;
      const m = modellFuer(art, titel, this.gesperrt, { id, dort: [...this.stand.values()].map((s) => s.titel) });
      if (!m) continue;
      const weg = abJetzt(fahrt, this.zeit, (p) => zuMeter(x.x.ort, p));
      if (laenge(weg.l) < 50) continue;
      fahren++;
      const ende = zuGrad(x.x.ort, weg.l[weg.l.length - 1]);
      this.setzen(
        id,
        { ort: "", titel: blau || !m.aus ? m.titel : m.aus, art, licht: m.licht, platz: null, ...ende, kurs: 0, z: "faehrt", seit: t, bis: t + weg.t[weg.t.length - 1] * 1000 + RESERVE_MS, blau, strecke: streckeKennung(fahrt) },
        { ...weg, mitte: x.x.ort },
      );
    }
  }
  private hinausSehen = false;
  private pausiert = false;
  private letzter = 0;
  /** Spielzeit */
  private zeit = 0;
  /** wann (echte Zeit) und bei welchem Tempo sie zuletzt kam */
  private zeitUm = 0;
  /** um so viel (ms) geht die Spielzeit anders als die Uhr der fahrenden Fahrzeuge */
  private drift = 0;
  private zeitTempo = 1;
  private titel: string[] = [];

  /** Platz für ein Fahrzeug des eigenen Einsatzes: das entfernteste, das nur vorbeifährt, verschwindet */
  private einenWeniger(frei: Map<string, Einheit>, entfernt: (p: LatLon) => number): boolean {
    const w = [...this.stand].filter(([id, s]) => s.z === "faehrt" && frei.has(id)).sort((a, b) => entfernt(frei.get(b[0])!.ort) - entfernt(frei.get(a[0])!.ort))[0];
    if (w) this.entfernen(w[0]);
    return !!w;
  }

  private blaulicht(id: string, s: Stand, blau: boolean): void {
    if (s.licht === "fest" && s.z !== "steht") {
      // im Fahren mit der nächsten Strecke tauschen, also gleich eine neue verlangen
      if (s.strecke) s.strecke = "";
      return;
    }
    s.blau = blau;
    const titel = this.fassung(s, blau);
    if (titel !== s.titel) this.setzen(id, { ...s, titel, seit: this.jetzt() }, null);
    else if (s.licht !== "fest") this.senden({ was: "licht", id, blau });
  }

  /** Manche Modelle gibt es mit und ohne Blaulicht nur als eigene Fassung */
  private fassung(s: Stand, blau: boolean): string {
    if (s.licht !== "fest") return s.titel;
    const ohne = s.titel.replace(/ lights$/, "");
    const titel = blau ? `${ohne} lights` : ohne;
    return this.titel.includes(titel) && !this.gesperrt.has(titel) ? titel : s.titel;
  }

  /** neue Strecke schicken; braucht es dafür die andere Fassung des Modells, wird es neu hingestellt */
  private schicken(id: string, s: Stand, weg: Weg, mitte: LatLon): void {
    const titel = this.fassung(s, s.blau);
    if (titel !== s.titel) return this.setzen(id, { ...s, titel, seit: this.jetzt() }, { ...weg, mitte });
    this.senden({ was: "fahren", id, blau: s.blau, ...this.grad(weg, mitte), ...(s.z === "kommt" ? { halt: [s.lat, s.lon, s.kurs] as [number, number, number] } : {}) });
  }

  /** Parkplatz und, wenn es noch kommt, der Weg dorthin. null = die Straßen werden noch geladen */
  private parken(x: Einheit, o: Umfeld, heli: LatLon | null, patient: boolean): { a: Aufsteller; wo: string; pl: Platz; weg: Weg | null } | null {
    const wo = this.key(o, x.br), a = this.ort(wo, x.br ? o.br! : o.bo);
    if (!a) return null;
    const strecke = x.zustand === "kommt" ? x.fahrt : null, c = strecke?.coords.at(-1);
    const ende = c ? { lat: c[1], lon: c[0] } : x.ort;
    const wie = { von: x.von, heli, notfalls: ende, nah: x.br };
    const fahrbar = (w: Weg | null): Weg | null => (w && laenge(w.l) > 1 ? w : null);
    const pl = a.platz(x.id, x.art, { ...wie, patient: patient && !x.br });
    if (!strecke) return { a, wo, pl, weg: null };
    const weg = zumPlatz(abJetzt(strecke, this.zeit, (p) => zuMeter(a.mitte, p)), pl.rein);
    if (weg) return { a, wo, pl, weg: fahrbar(weg) };
    // Im Spiel fahren sie zur gemeldeten Adresse, der Patient liegt ein Stück daneben: dort parken, wo die Strecke endet
    a.raeumen(x.id);
    // ein gemeinsamer Ort für alle, auch wenn ihre Strecken ein Stück auseinander enden
    const schon = this.orte.get(`${wo}${ENDE}`)?.mitte;
    const b = this.ort(`${wo}${ENDE}`, schon && nahe(schon, ende, 300) ? schon : ende);
    if (!b) return null;
    const q = b.platz(x.id, x.art, { ...wie, patient: false }), w = abJetzt(strecke, this.zeit, (p) => zuMeter(b.mitte, p));
    const bis = zumPlatz(w, q.rein);
    if (bis) return { a: b, wo: `${wo}${ENDE}`, pl: q, weg: fahrbar(bis) };
    const e = w.l[w.l.length - 1], v = w.l[w.l.length - 2];
    Object.assign(q, { p: e, rein: [e], kurs: v ? ((Math.atan2(e.x - v.x, e.y - v.y) * 180) / Math.PI + 360) % 360 : q.kurs });
    return { a: b, wo: `${wo}${ENDE}`, pl: q, weg: fahrbar(w) };
  }

  /** Fährt schon und soll (jetzt) an diesen Ort: Strecke bis zum Parkplatz. false = geht nicht */
  private hinlenken(id: string, s: Stand, x: Einheit, o: Umfeld, heli: LatLon | null): boolean {
    this.raeumen(s, id);
    const plan = this.parken(x, o, heli, o.trage);
    // die Straßen dort werden noch geladen
    if (!plan) return true;
    const { a, wo, pl, weg } = plan;
    if (!weg) {
      a.raeumen(id);
      return false;
    }
    const t = this.jetzt();
    Object.assign(s, { ort: wo, platz: pl, ...a.grad(pl.p), kurs: pl.kurs, z: "kommt", blau: x.blau, bis: t + weg.t[weg.t.length - 1] * 1000 + RESERVE_MS, strecke: streckeKennung(x.fahrt!), wartet: undefined });
    this.schicken(id, s, weg, a.mitte);
    return true;
  }

  /** fährt schon, das Spiel hat eine neue Strecke */
  private umlenken(id: string, s: Stand, x: Einheit): void {
    const weg = abJetzt(x.fahrt!, this.zeit, (p) => zuMeter(x.ort, p));
    if (laenge(weg.l) < 20) return;
    this.hinaus(id, s, x, weg, x.ort);
  }

  /** steht am Platz (oder war auf dem Weg dorthin) und fährt jetzt seine Strecke aus dem Spiel */
  private losfahren(id: string, s: Stand, x: Einheit): boolean {
    const a = this.orte.get(s.ort)?.aufsteller;
    if (!a) return false;
    const w = abJetzt(x.fahrt!, this.zeit, (p) => zuMeter(a.mitte, p));
    if (laenge(w.l) < 50) return false;
    // kam noch gar nicht an: gleich die neue Strecke
    const raus = s.z === "steht" ? a.abfahrt(id, punktBei(x.fahrt!.coords, 450, false) ?? x.ort) : [];
    const weg = s.z === "steht" ? vomPlatz(raus.length ? raus : [zuMeter(a.mitte, s)], w) : w;
    if (!weg) return false;
    this.raeumen(s, id);
    this.hinaus(id, s, x, weg, a.mitte);
    return true;
  }

  private hinaus(id: string, s: Stand, x: Einheit, weg: Weg, mitte: LatLon): void {
    Object.assign(s, { ort: "", platz: null, z: "faehrt", blau: x.blau, strecke: streckeKennung(x.fahrt!), wartet: undefined, bis: this.jetzt() + weg.t[weg.t.length - 1] * 1000 + RESERVE_MS });
    this.schicken(id, s, weg, mitte);
  }

  private grad(w: Weg, mitte: LatLon): { pfad: [number, number][]; zeiten?: number[] } {
    const pfad = w.l.map((p) => zuGrad(mitte, p)).map((p): [number, number] => [p.lat, p.lon]);
    return w.t.length ? { pfad, zeiten: w.t.map((x) => Math.round(x * 100) / 100) } : { pfad };
  }

  private key(u: Umfeld, br: boolean): string {
    const k = `${br ? "br" : "bo"}:${u.einsatz}`;
    return `${k}:${this.mitten.get(k)?.nr ?? 0}`;
  }
  private merkeMitte(u: Umfeld, br: boolean): void {
    const p = br ? u.br : u.bo, k = `${br ? "br" : "bo"}:${u.einsatz}`, alt = this.mitten.get(k);
    if (p && !(alt && nahe(alt.p, p, 60))) this.mitten.set(k, { p, nr: (alt?.nr ?? 0) + 1 });
  }

  private setzen(id: string, s: Stand, fahrt: (Weg & { mitte: LatLon }) | null): void {
    this.stand.set(id, s);
    const weg = fahrt ? this.grad(fahrt, fahrt.mitte) : { pfad: [] };
    this.senden({ was: "setzen", id, titel: s.titel, lat: s.lat, lon: s.lon, kurs: s.kurs, licht: s.licht, blau: s.blau, ...weg, ...(s.z === "faehrt" ? { hinaus: true } : {}) });
  }

  private abfahren(id: string, s: Stand, ziel: LatLon | null, blau: boolean, sehen: boolean): void {
    const a = this.orte.get(s.ort)?.aufsteller;
    const weg = sehen && s.z === "steht" && s.platz && a ? a.abfahrt(id, ziel) : [];
    if (weg.length < 2) return this.entfernen(id);
    this.raeumen(s, id);
    Object.assign(s, { z: "faehrt", bis: this.jetzt() + 90_000, strecke: null, blau });
    this.senden({ was: "fahren", id, blau, ...this.grad({ l: weg, t: [] }, a!.mitte) });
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
    } else if (art !== "weg") {
      // kommt die Meldung erst, wenn es schon wieder losfährt, gilt das Losfahren
      if (s.z === "kommt") s.z = "steht";
    } else if (s.z === "faehrt") this.stand.delete(id);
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
    if (this.versuche.get(titel)!.n >= 2) {
      this.gesperrt.add(titel);
      this.abgelehnt.add(titel);
    }
  }
  /** Das Modell gibt es: Es steht, oder es kam nur zu spät */
  entsperren(titel: string): void {
    this.abgelehnt.delete(titel);
    this.wiederVersuchen(titel);
  }
  private wiederVersuchen(titel: string): void {
    this.gesperrt.delete(titel);
    this.versuche.delete(titel);
  }
  /** „Neu prüfen“: alles noch einmal versuchen */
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
    this.pausiert = false;
    this.abgelehnt.clear();
    this.neuVersuchen();
  }
}
