/**
 * Straßen rund um einen Einsatzort, für die Fahrzeuge im MSFS.
 * Lage, Kreuzungen und Einbahnen kommen aus dem Straßennetz (wie die Fahrzeiten), Art der Straße, Brücken und Tunnel aus der
 * Detailkarte. Alles liegt am Rechner, kein Onlinedienst. Ohne Detailkarte wird die Art aus dem Tempo geschätzt.
 */
import { invoke } from "@tauri-apps/api/core";
import { VectorTile } from "@mapbox/vector-tile";
import Pbf from "pbf";
import { kartenArchiv } from "../../../map";
import { inTauri } from "../../../platform";
import { distanceM, type LatLon } from "../../../sim/geo";

/** Punkt in Metern, Ursprung ist der Einsatzort: x nach Osten, y nach Norden */
export type P = { x: number; y: number };
export type Kante = { a: number; b: number; m: number; kmh: number; art: string; gesperrt: boolean };
export interface Netz {
  mitte: LatLon;
  punkte: P[];
  kanten: Kante[];
}
/** Antwort von `strassen_nahe` (routing.rs): Kanten in Fahrtrichtung, Einbahnen nur einmal */
export type RohNetz = { punkte: [number, number][]; kanten: [number, number, number][] };
/** Stück Straße aus der Detailkarte */
export type KartenStrasse = { art: string; gesperrt: boolean; linie: LatLon[] };

/** so weit wird geladen: für die Anfahrt der Fahrzeuge */
export const UMKREIS_M = 520;
const GRAD_M = 111_320;

export function zuMeter(mitte: LatLon, p: LatLon): P {
  return { x: (p.lon - mitte.lon) * GRAD_M * Math.cos((mitte.lat * Math.PI) / 180), y: (p.lat - mitte.lat) * GRAD_M };
}
export function zuGrad(mitte: LatLon, p: P): LatLon {
  return { lat: mitte.lat + p.y / GRAD_M, lon: mitte.lon + p.x / (GRAD_M * Math.cos((mitte.lat * Math.PI) / 180)) };
}
export const abstand = (a: P, b: P): number => Math.hypot(a.x - b.x, a.y - b.y);

/** Art aus dem Tempo, wenn die Detailkarte nichts sagt */
function artGeschaetzt(kmh: number): string {
  return kmh >= 105 ? "motorway" : kmh >= 68 ? "primary" : kmh >= 48 ? "tertiary" : kmh >= 26 ? "residential" : "service";
}

/** Abstand eines Punktes zu einer Strecke */
export function zurStrecke(p: P, a: P, b: P): { m: number; t: number } {
  const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2)) : 0;
  return { m: Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy), t };
}

export function netzBauen(mitte: LatLon, roh: RohNetz, karte: KartenStrasse[]): Netz {
  const punkte = roh.punkte.map(([lat, lon]) => zuMeter(mitte, { lat, lon }));
  const stuecke = karte.flatMap((k) => {
    const l = k.linie.map((p) => zuMeter(mitte, p));
    return l.slice(1).map((b, i) => ({ a: l[i], b, art: k.art, gesperrt: k.gesperrt }));
  });
  // Auf kurzen Stücken ist das gespeicherte Tempo ungenau (gerundet): dann gilt das längste Nachbarstück
  const lang = new Map<number, { m: number; kmh: number }>();
  const laenge = roh.kanten.map(([a, b]) => abstand(punkte[a], punkte[b]));
  roh.kanten.forEach(([a, b, kmh], i) => {
    for (const k of [a, b]) if ((lang.get(k)?.m ?? 0) < laenge[i]) lang.set(k, { m: laenge[i], kmh });
  });
  const kanten = roh.kanten.map(([a, b, roh3], i): Kante => {
    const A = punkte[a], B = punkte[b], m = laenge[i];
    const kmh = m >= 15 ? roh3 : Math.max(lang.get(a)!.kmh, lang.get(b)!.kmh);
    const mitteK = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 };
    let best: { m: number; art: string; gesperrt: boolean } | null = null;
    for (const s of stuecke) {
      if (Math.min(s.a.x, s.b.x) > mitteK.x + 6 || Math.max(s.a.x, s.b.x) < mitteK.x - 6 || Math.min(s.a.y, s.b.y) > mitteK.y + 6 || Math.max(s.a.y, s.b.y) < mitteK.y - 6) continue;
      const sl = abstand(s.a, s.b);
      if (!sl || !m) continue;
      // gleiche Richtung (egal wie herum), sonst wäre es die Straße darüber oder darunter
      if (Math.abs((B.x - A.x) * (s.b.x - s.a.x) + (B.y - A.y) * (s.b.y - s.a.y)) / (sl * m) < 0.9) continue;
      const d = zurStrecke(mitteK, s.a, s.b).m;
      if (d < 5 && (!best || d < best.m)) best = { m: d, art: s.art, gesperrt: s.gesperrt };
    }
    return { a, b, m, kmh, art: best?.art ?? artGeschaetzt(kmh), gesperrt: best?.gesperrt ?? false };
  });
  return { mitte, punkte, kanten };
}

const Z = 14;
function kachelVon(p: LatLon): { x: number; y: number } {
  const n = 2 ** Z;
  return { x: ((p.lon + 180) / 360) * n, y: ((1 - Math.asinh(Math.tan((p.lat * Math.PI) / 180)) / Math.PI) / 2) * n };
}

/** Straßen einer Kartenkachel (Ebene „roads“): nur was Autos befahren */
export function strassenAusKachel(daten: ArrayBuffer, x: number, y: number): KartenStrasse[] {
  const ebene = new VectorTile(new Pbf(new Uint8Array(daten))).layers.roads;
  const out: KartenStrasse[] = [];
  for (let i = 0; i < (ebene?.length ?? 0); i++) {
    const f = ebene.feature(i);
    const e = f.properties;
    const art = String(e.kind_detail ?? "");
    if (f.type !== 2 || e.kind === "rail" || (e.kind === "path" && art !== "track") || /ferry|taxiway|runway/.test(`${e.kind} ${art}`)) continue;
    const g = f.toGeoJSON(x, y, Z).geometry;
    const linien = g.type === "LineString" ? [g.coordinates] : g.type === "MultiLineString" ? g.coordinates : [];
    for (const l of linien) out.push({ art, gesperrt: !!e.is_bridge || !!e.is_tunnel, linie: l.map(([lon, lat]) => ({ lat, lon })) });
  }
  return out;
}

async function kartenStrassen(mitte: LatLon): Promise<KartenStrasse[]> {
  const a = kachelVon(zuGrad(mitte, { x: -UMKREIS_M, y: UMKREIS_M })), b = kachelVon(zuGrad(mitte, { x: UMKREIS_M, y: -UMKREIS_M }));
  const out: KartenStrasse[] = [];
  for (const name of ["core", "ring"]) {
    try {
      const archiv = kartenArchiv(name);
      if ((await archiv.getHeader()).maxZoom < Z) continue;
      for (let x = Math.floor(a.x); x <= Math.floor(b.x); x++)
        for (let y = Math.floor(a.y); y <= Math.floor(b.y); y++) {
          const t = await archiv.getZxy(Z, x, y);
          if (t) out.push(...strassenAusKachel(t.data, x, y));
        }
      if (out.length) break;
    } catch {
      /* Karte nicht installiert */
    }
  }
  return out;
}

/** Nur für Tests im Browser: ersetzt das Straßennetz */
export const strassenTest: { laden: null | ((mitte: LatLon) => Promise<{ roh: RohNetz; karte: KartenStrasse[] }>) } = { laden: null };

export async function strassenLaden(mitte: LatLon): Promise<Netz | null> {
  try {
    if (strassenTest.laden) {
      const t = await strassenTest.laden(mitte);
      return netzBauen(mitte, t.roh, t.karte);
    }
    if (!inTauri()) return null;
    const roh = await invoke<RohNetz>("strassen_nahe", { lat: mitte.lat, lon: mitte.lon, radius: UMKREIS_M });
    return roh.kanten.length ? netzBauen(mitte, roh, await kartenStrassen(mitte)) : null;
  } catch {
    return null;
  }
}

/** Gleicher Ort? (der Einsatzort kann nach der Abfrage noch ein paar Meter wandern) */
export const nahe = (a: LatLon, b: LatLon, m = 30): boolean => distanceM(a, b) < m;
