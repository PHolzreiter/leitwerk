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
 * - Einsätze, Anrufe und Flüge zählen erst, wenn sie fertig sind (Paul 29.12.2026). Bis dahin stehen sie in „offen“.
 */
import { SPALTEN, type Tage } from "../net/kontoSpeicher";
import { einsatzAusgang, type Einsatz, type Simulation } from "../sim/engine";
import { funkgruppeVon } from "../sim/funkgruppen";
import { istStillstand } from "../sim/lage";
import { LAGE, istNacht, lageVon } from "../sim/weather";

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
  /** Zähler für die Erfolge (src/konto/dienstgrade.js), nacht in Sekunden – nur für das Discord-Konto, nicht in der anonymen Statistik */
  e?: Record<string, number>;
}

/** Angefangen, zählt am Ende: Notfall ab dem Alarm, KT und SEK ab dem Vormerken (storniert zählt nicht), Anruf ab dem Annehmen, Flug ab der Landung am Einsatzort */
interface Offen {
  art: "nf" | "kt" | "anruf" | "pEins" | "pUeb";
  /** Einsatz, KT-Auftrag */
  id: string;
  fz?: string;
  /** Zähler für die Erfolge, die am Ende dazukommen */
  e: string[];
  seit: number;
}

interface Daten {
  tage: Record<string, TagWerte>;
  /** schon gezählte Einsätze/Aufträge (Schlüssel → Zeit), damit jeder nur einmal zählt */
  gezaehlt: Record<string, number>;
  offen: Record<string, Offen>;
  /** wie ein Notfall gezählt wurde und an welchem Tag: Geht er danach doch anders aus, wird umgebucht */
  ausgang: Record<string, { a: string; tag: string }>;
  /** zufällige Kennung je Monat (yyyy-mm) */
  kennung: Record<string, string>;
  /** zuletzt gesendet: Tag → Zeit */
  gesendet: Record<string, number>;
  /** Senden ausgeschaltet: was in dieser Zeit dazukam, geht auch nach dem Einschalten nicht hinaus (Tag → Werte); stand = zuletzt gesehen */
  abzug: Record<string, TagWerte>;
  stand: Record<string, TagWerte>;
}

export const LEER: TagWerte = { ges: 0, dispo: 0, pilot: 0, flug: 0, nf: 0, kt: 0, sek: 0, anrufe: 0, pEins: 0, pUeb: 0, arten: [], sims: [] };

export function tagVon(t = Date.now()): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function laden(): Daten {
  try {
    const d = JSON.parse(localStorage.getItem(LS) ?? "{}") as Partial<Daten>;
    // Bis 1.0.5-beta konnte eine zurückgestellte Uhr Zeiten unter 0 ergeben
    for (const w of Object.values(d.tage ?? {}))
      for (const z of [w, w.e ?? {}] as Record<string, unknown>[]) for (const [k, n] of Object.entries(z)) if (typeof n === "number" && n < 0) z[k] = 0;
    return { tage: d.tage ?? {}, gezaehlt: d.gezaehlt ?? {}, offen: d.offen ?? {}, ausgang: d.ausgang ?? {}, kennung: d.kennung ?? {}, gesendet: d.gesendet ?? {}, abzug: d.abzug ?? {}, stand: d.stand ?? {} };
  } catch {
    return { tage: {}, gezaehlt: {}, offen: {}, ausgang: {}, kennung: {}, gesendet: {}, abzug: {}, stand: {} };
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
  /** Mitspieler online, man selbst eingeschlossen */
  spieler?: number;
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

function mehr(w: TagWerte, was: string, n = 1): void {
  w.e ??= {};
  w.e[was] = (w.e[was] ?? 0) + n;
}
/** höchstens einmal am Tag */
function einmalAmTag(w: TagWerte, was: string): void {
  w.e ??= {};
  w.e[was] = 1;
}

/** Erfolge, die mit der Zeit kommen (jetzt = echte Uhrzeit; ausgelagert für Tests) */
export function zaehleZeit(w: TagWerte, sek: number, l: Lage, aktiv: boolean, jetzt = new Date()): void {
  if (!(l.pilot ? aktiv || l.simDaten : aktiv && l.imSpiel)) return;
  const h = jetzt.getHours();
  if (h >= 2 && h < 5) mehr(w, "nacht", sek);
  if ((l.spieler ?? 1) >= 4) einmalAmTag(w, "voll");
  if (jetzt.getMonth() === 0 && jetzt.getDate() === 1 && h === 0 && jetzt.getMinutes() < 5) einmalAmTag(w, "neujahr");
  if (w.dispo + w.pilot >= 8 * 3600) einmalAmTag(w, "doppel");
}

let lageQuelle: (() => Lage) | null = null;
let letzterTakt = Date.now();

let simQuelle: Simulation | null = null;

function takt(): void {
  const jetzt = Date.now();
  // Ruhezustand des Rechners: höchstens zwei Takte nachzählen. Uhr zurückgestellt: nichts abziehen
  const sek = Math.max(0, Math.min(jetzt - letzterTakt, 2 * TAKT_MS)) / 1000;
  letzterTakt = jetzt;
  if (!lageQuelle) return;
  const lage = lageQuelle();
  const aktiv = jetzt - zuletztAktiv() < LEERLAUF_MS;
  zaehleTakt(heute(), sek, lage, aktiv);
  zaehleZeit(heute(), sek, lage, aktiv);
  if (simQuelle) fertigZaehlen(simQuelle);
  if (simQuelle) endeZaehlen(simQuelle);
  abzugMerken(sendenAus());
  speichern();
  gezaehltMelden?.();
}

let gezaehltMelden: (() => void) | null = null;

const besonders = (e: Einsatz): string[] => {
  const l = e.wahr.lage;
  return [...(l?.fall?.id === "geburt" ? ["geb"] : []), ...(l?.patienten.some(istStillstand) ? ["rea"] : []), ...(e.gs ? ["gl"] : [])];
};

/** Was fertig geworden ist, zählt jetzt */
export function fertigZaehlen(sim: Simulation): void {
  const { offen } = d();
  const st = sim.state;
  for (const [k, o] of Object.entries(offen)) {
    const e = st.einsaetze.find((x) => x.id === o.id);
    const extra = new Set(o.e);
    if (o.art === "nf") {
      // nicht (mehr) da: anderer Spielstand – wartet, bis er wieder geladen wird
      if (e?.zustand !== "abgeschlossen") {
        if (Date.now() - o.seit > 90 * 86_400_000) delete offen[k];
        continue;
      }
      for (const x of besonders(e)) extra.add(x);
    } else if (o.art === "kt") {
      const kt = st.kt?.find((x) => x.id === o.id);
      if (kt?.status === "storniert") {
        delete offen[k];
        continue;
      }
      if (kt?.status !== "erledigt") {
        if (Date.now() - o.seit > 90 * 86_400_000) delete offen[k];
        continue;
      }
      delete offen[k];
      heute()[kt.d.sek || kt.wahr.d.sek ? "sek" : "kt"]++;
      continue;
    } else if (o.art === "anruf") {
      const a = e?.anruf ?? st.kt?.find((x) => x.id === o.id)?.anruf;
      if (a && (a.status === "aktiv" || a.status === "gehalten")) continue;
    } else {
      const fz = st.fahrzeuge[o.fz ?? ""];
      if (o.art === "pEins" ? fz?.einsatzId === o.id && e && e.zustand !== "abgeschlossen" : fz?.kt?.aktiv && fz.kt.fahrten[0]?.[0] === o.id) continue;
    }
    delete offen[k];
    const w = heute();
    if (o.art === "anruf") w.anrufe++;
    else w[o.art]++;
    for (const x of extra) mehr(w, x);
    if (o.art !== "anruf") {
      const h = new Date();
      if (h.getMonth() === 11 && h.getDate() === 24) einmalAmTag(w, "christ");
      if (w.nf > 0 && w.pEins + w.pUeb > 0) einmalAmTag(w, "beide");
    }
  }
}

/** 1.0.2: abgeschlossene, selbst disponierte Notfälle nach ihrem Ausgang zählen (jeder einmal, es gilt der letzte Ausgang) */
export function endeZaehlen(sim: Simulation): void {
  const { gezaehlt: g, ausgang, tage } = d();
  for (const e of sim.state.einsaetze) {
    if (e.zustand !== "abgeschlossen" || !g[`nf:${e.id}:${e.erstellt}`]) continue;
    const a = einsatzAusgang(e);
    if (!a) continue;
    const k = `${e.id}:${e.erstellt}`;
    const war = ausgang[k];
    // schon gezählt; ohne „war“ von einer älteren Version, da ist der Tag nicht bekannt
    if (!einmal(`ende:${k}`) && (!war || war.a === a)) continue;
    const alt = war && tage[war.tag]?.ende;
    if (alt && --alt[war.a] <= 0) delete alt[war.a];
    ausgang[k] = { a, tag: tagVon() };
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
    for (const [k] of alle.slice(0, alle.length - 2000)) {
      delete g[k];
      if (k.startsWith("ende:")) delete d().ausgang[k.slice(5)];
    }
  }
  return true;
}

/** Nach einem eigenen Befehl (sim.call): Einsätze, KT/SEK, Anrufe, Pilot-Einsätze zählen */
export function befehlZaehlen(sim: Simulation, name: string, args: unknown[], ergebnis: unknown): void {
  const st = sim.state;
  const merken = (k: string, o: Omit<Offen, "seit">) => (d().offen[k] = { ...o, seit: Date.now() });
  const wetter = LAGE[lageVon(st.wetter?.lage)];
  if (name === "alarmiere") {
    const [id, fz] = args as [string, string[]];
    const e = st.einsaetze.find((x) => x.id === id);
    if (e && fz?.length && einmal(`nf:${e.id}:${e.erstellt}`)) {
      const rau = ["gewitter", "schnee", "eis"].includes(wetter.art) || (st.wetter?.wind ?? 0) >= 45;
      const fg = funkgruppeVon(e.wahr.lat, e.wahr.lon)?.id;
      merken(`nf:${e.id}:${e.erstellt}`, { art: "nf", id: e.id, e: [...besonders(e), ...(rau ? ["wet"] : []), ...(fg ? [`fg:${fg}`] : [])] });
    }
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
      if (einmal(`kt:${k.id}:${k.eingang}`)) merken(`kt:${k.id}:${k.eingang}`, { art: "kt", id: k.id, e: [] });
  } else if (name === "anrufAnnehmen" || name === "ktAnrufAnnehmen") {
    // Halten und Zurückholen oder ein neu geladener Spielstand ist derselbe Anruf
    const seit = name === "anrufAnnehmen" ? st.einsaetze.find((x) => x.id === args[0])?.erstellt : st.kt?.find((x) => x.id === args[0])?.eingang;
    const k = `anruf:${name}:${args[0]}:${seit ?? 0}`;
    if (einmal(k)) merken(k, { art: "anruf", id: String(args[0]), e: [] });
  } else if (name === "pilotStatus" && ergebnis == null && args[1] === "amBO") {
    const fz = st.fahrzeuge[args[0] as string];
    const e = [...(fz && istNacht(st.zeit, fz.lat, fz.lon) ? ["nflug"] : []), ...(wetter.sicht <= 3 ? ["blind"] : [])];
    if (fz?.einsatzId) {
      const einsatz = st.einsaetze.find((x) => x.id === fz.einsatzId);
      const k = `p:${einsatz?.id}:${einsatz?.erstellt}`;
      if (einsatz && einmal(k)) merken(k, { art: "pEins", id: einsatz.id, fz: fz.id, e });
    } else if (fz?.kt?.aktiv) {
      const id = fz.kt.fahrten[0]?.[0];
      if (id && einmal(`pk:${id}`)) merken(`pk:${id}`, { art: "pUeb", id, fz: fz.id, e });
    }
  }
  fertigZaehlen(sim);
  speichern();
  gezaehltMelden?.();
}

// ------------------------------------------------------------------ Auswerten (Seite „Meine Statistik“)

export interface Summe extends Omit<TagWerte, "arten" | "sims" | "ende" | "e"> {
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
  // Alles, was auf diesem Rechner gezählt wurde, auch wenn das Konto inzwischen getrennt und neu verbunden wurde
  const tage = d().tage;
  const t = tagVon();
  const wt = (jetzt.getDay() + 6) % 7; // Montag = 0
  const montag = tagVon(new Date(jetzt.getFullYear(), jetzt.getMonth(), jetzt.getDate() - wt).getTime());
  const monate: { monat: string; std: number }[] = [];
  for (let i = 11; i >= 0; i--) {
    const m = new Date(jetzt.getFullYear(), jetzt.getMonth() - i, 1);
    const key = `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
    monate.push({ monat: key, std: summe(`${key}-01`, `${key}-31`, tage).ges / 3600 });
  }
  return { heute: summe(t, t, tage), woche: summe(montag, t, tage), gesamt: summe("0000", "9999", tage), monate };
}

export function dauerText(sek: number): string {
  const m = Math.floor(sek / 60);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h} h ${String(m % 60).padStart(2, "0")} min`;
}

/** Zuletzt gespeicherte Werte aller Tage fürs Discord-Konto (frisch gelesen, damit es in jedem Fenster stimmt) */
export function tageGespeichert(): Tage {
  return Object.fromEntries(Object.entries(laden().tage).map(([tag, w]) => [tag, { ...w.e, ...Object.fromEntries(SPALTEN.filter((s) => w[s]).map((s) => [s, w[s]])) }]));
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

const ZAHLEN = ["ges", "dispo", "pilot", "flug", "nf", "kt", "sek", "anrufe", "pEins", "pUeb"] as const;
let sendenAus: () => boolean = () => false;

/** Was dazukam, seit zuletzt nachgesehen wurde: Ist das Senden aus, kommt es in den Abzug */
export function abzugMerken(aus: boolean): void {
  const dd = d();
  const ab = tagVon(Date.now() - 8 * 86_400_000);
  for (const l of [dd.abzug, dd.stand]) for (const t of Object.keys(l)) if (t < ab) delete l[t];
  for (const [t, w] of Object.entries(dd.tage)) {
    if (t < ab) continue;
    if (aus) {
      const alt = dd.stand[t] ?? LEER;
      const z = (dd.abzug[t] ??= { ...LEER, arten: [], sims: [] });
      for (const k of ZAHLEN) z[k] += w[k] - alt[k];
      for (const x of w.arten ?? []) if (!alt.arten.includes(x)) dazu(z.arten, x);
      for (const x of w.sims ?? []) if (!alt.sims.includes(x)) dazu(z.sims, x);
    }
    dd.stand[t] = { ...LEER, ...Object.fromEntries(ZAHLEN.map((k) => [k, w[k]])), arten: [...(w.arten ?? [])], sims: [...(w.sims ?? [])] };
  }
}

/** Werte eines Tages ohne das, was bei ausgeschaltetem Senden dazukam */
export function sendbar(tag: string, w: TagWerte): TagWerte {
  const z = d().abzug[tag];
  if (!z) return w;
  const r = { ...w, arten: (w.arten ?? []).filter((x) => !z.arten.includes(x)), sims: (w.sims ?? []).filter((x) => !z.sims.includes(x)) };
  for (const k of ZAHLEN) r[k] = Math.max(0, w[k] - z[k]);
  return r;
}

let letzteMeldung: Meldung | null = null;
/** Für „Zeigen, was gesendet wird“ */
export function letzteGesendet(): Meldung | null {
  return letzteMeldung;
}
export function vorschau(version: string): Meldung {
  return meldungFuer(tagVon(), sendbar(tagVon(), heute()), version);
}

async function senden(an: () => boolean, version: () => Promise<string>): Promise<void> {
  if (!an()) return;
  const v = await version().catch(() => "?");
  if (v === "Browser" || navigator.webdriver) return; // Tests und Browser-Vorschau schicken nichts
  const dd = d();
  const heuteT = tagVon();
  // offene Tage: heute und alles, was sich seit dem letzten Senden geändert hat (höchstens 7 Tage zurück)
  const tage = Object.keys(dd.tage)
    .filter((t) => t >= tagVon(Date.now() - 7 * 86_400_000) && sendbar(t, dd.tage[t]).ges >= 60)
    .filter((t) => t === heuteT || !dd.gesendet[t] || dd.gesendet[t] < Date.parse(t) + 86_400_000);
  for (const t of tage) {
    const m = meldungFuer(t, sendbar(t, dd.tage[t]), v);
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

export function statistikStarten(opt: { sim: Simulation; lage: () => Lage; senden: () => boolean; aus: () => boolean; version: () => Promise<string>; gezaehlt?: () => void }): void {
  gezaehltMelden = opt.gezaehlt ?? null;
  lageQuelle = opt.lage;
  simQuelle = opt.sim;
  sendenAus = opt.aus;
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
export const _test = { takt, abzugMerken, sendbar, meldungFuer, endeZaehlen, fertigZaehlen, zaehleZeit, zuruecksetzen: () => ((daten = { tage: {}, gezaehlt: {}, offen: {}, ausgang: {}, kennung: {}, gesendet: {}, abzug: {}, stand: {} }), speichern()), daten: () => d() };
