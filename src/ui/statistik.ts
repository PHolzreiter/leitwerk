/**
 * Spielstatistik (1.0.2-beta): Der Spieler sieht, wie lange er LeitWerk benutzt, disponiert und geflogen hat und wie
 * viele Notfälle, Krankentransporte (KT) und Überstellungen (SEK) er selbst disponiert hat.
 *
 * - Gezählt wird nur im Hauptfenster; Maus/Tastatur in allen LeitWerk-Fenstern zählt als „aktiv“ (über localStorage).
 * - Nach 10 min ohne Maus/Tastatur zählt die Zeit nicht weiter (vergessenes offenes Fenster).
 * - Als Pilot zählt die Zeit auch ohne Maus, solange der Flugsimulator Daten schickt (man fliegt ja im Simulator).
 * - Gespeichert wird lokal (localStorage, bleibt bei Updates).
 * - Anonym an LeitWerk (abschaltbar, Standard an): einmal pro Stunde die Summen des Tages – nur Zahlen, Version,
 *   Windows/Mac und eine zufällige Kennung, die jeden Monat neu gewürfelt wird. Keine Namen, Orte, Inhalte.
 */
import { SPALTEN, type Tage } from "../net/kontoSpeicher";
import { einsatzAusgang, type Simulation } from "../sim/engine";

export const STATISTIK_URL = "https://statistik.leitwerk.workers.dev";
const LS = "leitwerk.statistik.v1";
const LS_AKTIV = "leitwerk.statistik.aktiv";
const LEERLAUF_MS = 10 * 60_000;
const TAKT_MS = 15_000;
const SENDEN_MS = 60 * 60_000;

export interface TagWerte {
  /** Sekunden */
  ges: number;
  dispo: number;
  pilot: number;
  flug: number;
  /** Anzahl */
  nf: number;
  kt: number;
  sek: number;
  anrufe: number;
  pEins: number;
  pUeb: number;
  /** Spielarten an diesem Tag: solo, host, gast, pilot; Simulatoren: msfs, xplane */
  arten: string[];
  sims: string[];
  /** 1.0.2: wie die selbst disponierten Notfälle ausgingen (Transport, Belassung, Storno …) – nur lokal, wird nicht gesendet */
  ende?: Record<string, number>;
}

interface Daten {
  tage: Record<string, TagWerte>;
  /** schon gezählte Einsätze/Aufträge (Schlüssel → Zeit), damit jeder nur einmal zählt */
  gezaehlt: Record<string, number>;
  /** zufällige Kennung je Monat (yyyy-mm) */
  kennung: Record<string, string>;
  /** zuletzt gesendet: Tag → Zeit */
  gesendet: Record<string, number>;
}

export const LEER: TagWerte = { ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] };

export function tagVon(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function laden(): Daten {
  try {
    const d = JSON.parse(localStorage.getItem(LS) ?? "{}") as Partial<Daten>;
    return { tage: d.tage ?? {}, gezaehlt: d.gezaehlt ?? {}, kennung: d.kennung ?? {}, gesendet: d.gesendet ?? {} };
  } catch {
    return { tage: {}, gezaehlt: {}, kennung: {}, gesendet: {} };
  }
}

let daten: Daten | null = null;
function d(): Daten {
  return (daten ??= laden());
}
function speichern(): void {
  try {
    localStorage.setItem(LS, JSON.stringify(d()));
  } catch {
    /* voll – nicht schlimm */
  }
}

function heute(): TagWerte {
  const t = tagVon();
  const w = (d().tage[t] ??= { ...LEER, arten: [], sims: [] });
  w.arten ??= [];
  w.sims ??= [];
  return w;
}

// ------------------------------------------------------------------ Aktivität (alle Fenster)

let letzteAktivitaet = Date.now();
let geschrieben = 0;
function aktivMerken(): void {
  const jetzt = Date.now();
  letzteAktivitaet = jetzt;
  if (jetzt - geschrieben > 10_000) {
    geschrieben = jetzt;
    try {
      localStorage.setItem(LS_AKTIV, String(jetzt));
    } catch {
      /* egal */
    }
  }
}

/** In jedem LeitWerk-Fenster: Maus und Tastatur zählen als aktiv */
export function aktivitaetBeobachten(): void {
  for (const ev of ["mousemove", "mousedown", "keydown", "wheel", "touchstart"]) window.addEventListener(ev, aktivMerken, { passive: true, capture: true });
}

export function zuletztAktiv(): number {
  const andere = Number(localStorage.getItem(LS_AKTIV) ?? 0) || 0;
  return Math.max(letzteAktivitaet, andere);
}

// ------------------------------------------------------------------ Zählen

/** Lage, die das Hauptfenster jede Runde liefert */
export interface Lage {
  /** Spiel läuft (nicht pausiert) und das Hauptmenü ist zu */
  imSpiel: boolean;
  pilot: boolean;
  /** Flugsimulator schickt Daten (nicht der Übungsflug) */
  simDaten: boolean;
  inDerLuft: boolean;
  modus: "solo" | "host" | "client";
  simulator: "msfs" | "xplane" | null;
}

function dazu<T>(l: T[], x: T): void {
  if (!l.includes(x)) l.push(x);
}

/** Ein Takt: Sekunden auf die passenden Zeiten verteilen (ausgelagert für Tests) */
export function zaehleTakt(w: TagWerte, sek: number, l: Lage, aktiv: boolean): void {
  const pilotZeit = l.pilot && (aktiv || l.simDaten);
  if (!aktiv && !pilotZeit) return;
  w.ges += sek;
  if (l.pilot) {
    w.pilot += sek;
    if (l.simDaten && l.inDerLuft) w.flug += sek;
    dazu(w.arten, "pilot");
    if (l.simulator) dazu(w.sims, l.simulator);
  } else if (l.imSpiel) {
    w.dispo += sek;
    dazu(w.arten, l.modus === "client" ? "gast" : l.modus);
  }
}

let lageQuelle: (() => Lage) | null = null;
let letzterTakt = Date.now();

let simQuelle: Simulation | null = null;

function takt(): void {
  const jetzt = Date.now();
  // Ruhezustand des Rechners: höchstens zwei Takte nachzählen
  const sek = Math.min(jetzt - letzterTakt, 2 * TAKT_MS) / 1000;
  letzterTakt = jetzt;
  if (!lageQuelle) return;
  zaehleTakt(heute(), sek, lageQuelle(), jetzt - zuletztAktiv() < LEERLAUF_MS);
  if (simQuelle) endeZaehlen(simQuelle);
  speichern();
}

/** 1.0.2: abgeschlossene, selbst disponierte Notfälle nach ihrem Ausgang zählen (jeder einmal) */
export function endeZaehlen(sim: Simulation): void {
  const g = d().gezaehlt;
  for (const e of sim.state.einsaetze) {
    if (e.zustand !== "abgeschlossen" || !g[`nf:${e.id}:${e.erstellt}`]) continue;
    const a = einsatzAusgang(e);
    if (!a || !einmal(`ende:${e.id}:${e.erstellt}`)) continue;
    const w = heute();
    w.ende ??= {};
    w.ende[a] = (w.ende[a] ?? 0) + 1;
  }
}

function einmal(schluessel: string): boolean {
  const g = d().gezaehlt;
  if (g[schluessel]) return false;
  g[schluessel] = Date.now();
  const alle = Object.entries(g);
  if (alle.length > 3000) {
    alle.sort((a, b) => a[1] - b[1]);
    for (const [k] of alle.slice(0, alle.length - 2000)) delete g[k];
  }
  return true;
}

/** Nach einem eigenen Befehl (sim.call): Einsätze, KT/SEK, Anrufe, Pilot-Einsätze zählen */
export function befehlZaehlen(sim: Simulation, name: string, args: unknown[], ergebnis: unknown): void {
  const w = heute();
  const st = sim.state;
  if (name === "alarmiere") {
    const [id, fz] = args as [string, string[]];
    const e = st.einsaetze.find((x) => x.id === id);
    if (e && fz?.length && einmal(`nf:${e.id}:${e.erstellt}`)) w.nf++;
  } else if (name === "ktVormerken" || name === "ktSchicken") {
    const auftraege =
      name === "ktVormerken"
        ? (st.kt ?? []).filter((k) => k.id === args[0])
        : (() => {
            const plan = st.fahrzeuge[args[0] as string]?.kt;
            const ids = new Set((plan?.fahrten ?? []).flat());
            return (st.kt ?? []).filter((k) => ids.has(k.id));
          })();
    for (const k of auftraege)
      if (einmal(`kt:${k.id}:${k.eingang}`)) {
        if (k.d.sek || k.wahr.d.sek) w.sek++;
        else w.kt++;
      }
  } else if (name === "anrufAnnehmen" || name === "ktAnrufAnnehmen") {
    if (einmal(`anruf:${name}:${args[0]}:${st.zeit - (st.zeit % 60_000)}`)) w.anrufe++;
  } else if (name === "pilotStatus" && ergebnis == null && args[1] === "amBO") {
    const fz = st.fahrzeuge[args[0] as string];
    if (fz?.einsatzId) {
      const e = st.einsaetze.find((x) => x.id === fz.einsatzId);
      if (e && einmal(`p:${e.id}:${e.erstellt}`)) w.pEins++;
    } else if (fz?.kt?.aktiv) {
      const id = fz.kt.fahrten[0]?.[0];
      if (id && einmal(`pk:${id}`)) w.pUeb++;
    }
  }
  speichern();
}

// ------------------------------------------------------------------ Auswerten (Seite „Meine Statistik“)

export interface Summe extends Omit<TagWerte, "arten" | "sims" | "ende"> {
  tage: number;
  ende: Record<string, number>;
}

export function summe(von: string, bis: string, tage: Record<string, TagWerte> = d().tage): Summe {
  const s: Summe = { ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, tage: 0, ende: {} };
  for (const [t, w] of Object.entries(tage)) {
    if (t < von || t > bis) continue;
    if (w.ges > 0) s.tage++;
    for (const [k, n] of Object.entries(w.ende ?? {})) s.ende[k] = (s.ende[k] ?? 0) + n;
    for (const k of ["ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb"] as const) s[k] += w[k] ?? 0;
  }
  return s;
}

export function statistik(): { heute: Summe; woche: Summe; gesamt: Summe; monate: { monat: string; std: number }[] } {
  const jetzt = new Date();
  const t = tagVon();
  const wt = (jetzt.getDay() + 6) % 7; // Montag = 0
  const montag = tagVon(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - wt).getTime());
  const monate: { monat: string; std: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const m = new Date(jetzt.getFullYear(), jetzt.getMonth() - i, 1);
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
    monate.push({ monat: key, std: summe(`${key}-01`, `${key}-31`).ges / 3600 });
  }
  return { heute: summe(t, t), woche: summe(montag, t), gesamt: summe("0000", "9999"), monate };
}

export function dauerText(sek: number): string {
  const m = Math.floor(sek / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${String(m % 60).padStart(2, "0")} min`;
}

/** Zuletzt gespeicherte Werte aller Tage fürs Discord-Konto (frisch gelesen, damit es in jedem Fenster stimmt) */
export function tageGespeichert(): Tage {
  return Object.fromEntries(Object.entries(laden().tage).map(([tag, w]) => [tag, SPALTEN.map((s) => w[s] ?? 0)]));
}

// ------------------------------------------------------------------ Anonym senden

export function kennungFuer(monat: string): string {
  const k = d().kennung;
  if (!k[monat]) {
    const b = new Uint8Array(12);
    crypto.getRandomValues(b);
    k[monat] = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
    // nur den aktuellen und den letzten Monat behalten
    for (const m of Object.keys(k).sort().slice(0, -2)) delete k[m];
    speichern();
  }
  return k[monat];
}

export interface Meldung {
  k: string;
  tag: string;
  v: string;
  kanal: "beta" | "voll";
  os: "win" | "mac" | "linux" | "?";
  min: { ges: number; dispo: number; pilot: number; flug: number };
  n: { nf: number; kt: number; sek: number; anrufe: number; pEins: number; pUeb: number };
  arten: string[];
  sims: string[];
}

function osVon(): Meldung["os"] {
  const u = navigator.userAgent;
  return /Windows/i.test(u) ? "win" : /Mac/i.test(u) ? "mac" : /Linux/i.test(u) ? "linux" : "?";
}

export function meldungFuer(tag: string, w: TagWerte, version: string): Meldung {
  const r = (s: number) => Math.round(s / 60);
  return {
    k: kennungFuer(tag.slice(0, 7)),
    tag,
    v: version,
    kanal: /-beta|^0\./.test(version) ? "beta" : "voll",
    os: osVon(),
    min: { ges: r(w.ges), dispo: r(w.dispo), pilot: r(w.pilot), flug: r(w.flug) },
    n: { nf: w.nf, kt: w.kt, sek: w.sek, anrufe: w.anrufe, pEins: w.pEins, pUeb: w.pUeb },
    arten: [...(w.arten ?? [])],
    sims: [...(w.sims ?? [])],
  };
}

let letzteMeldung: Meldung | null = null;
/** Für „Zeigen, was gesendet wird“ */
export function letzteGesendet(): Meldung | null {
  return letzteMeldung;
}
export function vorschau(version: string): Meldung {
  return meldungFuer(tagVon(), heute(), version);
}

async function senden(an: () => boolean, version: () => Promise<string>): Promise<void> {
  if (!an()) return;
  const v = await version().catch(() => "?");
  if (v === "Browser" || navigator.webdriver) return; // Tests und Browser-Vorschau schicken nichts
  const dd = d();
  const heuteT = tagVon();
  // offene Tage: heute und alles, was sich seit dem letzten Senden geändert hat (höchstens 7 Tage zurück)
  const tage = Object.keys(dd.tage)
    .filter((t) => t >= tagVon(Date.now() - 7 * 86_400_000) && dd.tage[t].ges >= 60)
    .filter((t) => t === heuteT || !dd.gesendet[t] || dd.gesendet[t] < Date.parse(t) + 86_400_000);
  for (const t of tage) {
    const m = meldungFuer(t, dd.tage[t], v);
    try {
      const r = await fetch(`${STATISTIK_URL}/api/meldung`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(m), signal: AbortSignal.timeout(8000) });
      if (!r.ok) break;
      dd.gesendet[t] = Date.now();
      letzteMeldung = m;
    } catch {
      break; // ohne Verbindung: beim nächsten Mal
    }
  }
  for (const t of Object.keys(dd.gesendet)) if (t < tagVon(Date.now() - 30 * 86_400_000)) delete dd.gesendet[t];
  speichern();
}

// ------------------------------------------------------------------ Start (Hauptfenster)

export function statistikStarten(opt: { sim: Simulation; lage: () => Lage; senden: () => boolean; version: () => Promise<string> }): void {
  lageQuelle = opt.lage;
  simQuelle = opt.sim;
  letzterTakt = Date.now();
  opt.sim.nachBefehl = (name, args, ergebnis) => {
    try {
      befehlZaehlen(opt.sim, name, args, ergebnis);
    } catch (e) {
      console.warn("Statistik", e);
    }
  };
  window.setInterval(takt, TAKT_MS);
  window.addEventListener("beforeunload", takt);
  window.setTimeout(() => void senden(opt.senden, opt.version), 60_000);
  window.setInterval(() => void senden(opt.senden, opt.version), SENDEN_MS);
}

/** nur für Tests */
export const _test = { takt, endeZaehlen, zuruecksetzen: () => ((daten = { tage: {}, gezaehlt: {}, kennung: {}, gesendet: {} }), speichern()), daten: () => d() };
