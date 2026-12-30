/**
 * Discord-Konto: verbinden, trennen und abgleichen (Tickets und Spielwerte) mit https://leitwerk.org/tickets/api/…
 *
 * Verbinden: Das Spiel würfelt einen Schlüssel und öffnet im Browser nur dessen Prüfsumme. Dort meldet man sich mit Discord an und
 * bestätigt. Danach gilt der Schlüssel für die Schnittstelle. Gesendet wird nur aus dem Hauptfenster des installierten Programms.
 */
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../platform";
import { toast } from "../ui/dom";
import { tageGespeichert } from "../ui/statistik";
import { bildPruefen, istZusatz } from "../konto/dienstgrade.js";
import { SPALTEN, ablage, konto, kontoEntfernen, kontoErgaenzen, kontoSetzen, onKonto, type ServerProfil, type Tage } from "./kontoSpeicher";
import { ZEITEN, aeltesterTag } from "./kontoWerte";
import { sha256Hex } from "./sha256";
import { meineTickets, onTickets, standAbgleichen, webTickets } from "./tickets";

export const SEITE = "https://leitwerk.org/tickets";
export const SEITE_KONTO = `${SEITE}/konto`;
export const SEITE_DATENSCHUTZ = "https://leitwerk.org/datenschutz";
export const SEITE_DISCORD = "https://leitwerk.org/discord";

const FRAGEN_MS = 3000;
const FRIST_MS = 15 * 60_000;
const JE_AUFRUF = { tickets: 200, tage: 400 };

/** Browser-Tests schalten die (nachgestellte) Schnittstelle mit ?debug und __kontoTest frei */
const testAn = (): boolean => location.search.includes("debug") && "__kontoTest" in window;
export const kontoMoeglich = (): boolean => (inTauri() && !navigator.webdriver) || testAn();

/** Seite im Browser des Systems öffnen; false = ging nicht */
export async function seiteOeffnen(url: string): Promise<boolean> {
  if (!inTauri()) return !!window.open(url, "_blank", "noopener");
  return invoke("link_oeffnen", { url }).then(
    () => true,
    () => false,
  );
}

function wuerfeln(bytes: number): string {
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, "0")).join("");
}

// ------------------------------------------------------------------ Schnittstelle

/** Antwort als JSON; null = kein Netz oder Störung; "getrennt" = die Website kennt den Schlüssel nicht (mehr) */
async function ruf<T>(was: string, schluessel: string, inhalt?: unknown): Promise<T | "getrennt" | null> {
  try {
    const r = await fetch(`${SEITE}/api/${was}`, {
      method: inhalt === undefined ? "GET" : "POST",
      headers: { authorization: `Bearer ${schluessel}`, ...(inhalt === undefined ? {} : { "content-type": "application/json" }) },
      body: inhalt === undefined ? undefined : JSON.stringify(inhalt),
      signal: AbortSignal.timeout(15_000),
    });
    const j = (await r.json()) as T & { fehler?: string };
    if (r.status === 401 && j?.fehler) return "getrennt";
    return r.ok ? j : null;
  } catch {
    return null;
  }
}

interface KontoAntwort {
  verbunden: boolean;
  name?: string;
  nummer?: string | null;
  profil?: ServerProfil;
}

// ------------------------------------------------------------------ Verbinden

export interface Versuch {
  /** steht auch im Browser, z. B. 60E-05B */
  code: string;
  adresse: string;
  bis: number;
  /** false = Browser ließ sich nicht öffnen */
  offen: boolean;
}
let versuch: (Versuch & { schluessel: string }) | null = null;
const versuchHoerer = new Set<() => void>();

export const laufenderVersuch = (): Versuch | null => versuch;
export function onVersuch(f: () => void): () => void {
  versuchHoerer.add(f);
  return () => versuchHoerer.delete(f);
}
const versuchMelden = (): void => versuchHoerer.forEach((f) => f());

export function pruefsummeUndCode(schluessel: string): { pruefsumme: string; code: string } {
  const pruefsumme = sha256Hex(schluessel);
  return { pruefsumme, code: `${pruefsumme.slice(0, 3)}-${pruefsumme.slice(3, 6)}`.toUpperCase() };
}

export function verbindenAbbrechen(): void {
  versuch = null;
  versuchMelden();
}

export async function browserOeffnen(): Promise<void> {
  const v = versuch;
  if (!v) return;
  v.offen = await seiteOeffnen(v.adresse);
  versuchMelden();
}

/** Browser öffnen und warten, bis dort bestätigt wurde (höchstens 15 Minuten) */
export async function verbinden(): Promise<void> {
  if (versuch || konto() || !kontoMoeglich()) return;
  const schluessel = wuerfeln(32);
  const { pruefsumme, code } = pruefsummeUndCode(schluessel);
  const v = (versuch = { schluessel, code, adresse: `${SEITE}#verbinden=${pruefsumme}`, bis: Date.now() + FRIST_MS, offen: true });
  versuchMelden();
  void browserOeffnen();
  while (versuch === v) {
    await new Promise((r) => setTimeout(r, FRAGEN_MS));
    if (versuch !== v) return;
    if (Date.now() > v.bis) {
      verbindenAbbrechen();
      toast("Nicht verbunden: Es wurde 15 Minuten lang nichts bestätigt. Du kannst es jederzeit noch einmal versuchen.", "error");
      return;
    }
    const a = await ruf<KontoAntwort>("konto", schluessel);
    if (versuch !== v || !a || a === "getrennt" || a.verbunden !== true) continue;
    versuch = null;
    kontoSetzen({ schluessel, name: String(a.name ?? ""), nummer: a.nummer ?? null, geraet: wuerfeln(16) });
    versuchMelden();
    toast("Dein Discord-Konto ist verbunden.");
  }
}

// ------------------------------------------------------------------ Abgleichen

export interface TagMeldung {
  tag: string;
  /** ganze Minuten */
  min: Record<string, number>;
  n: Record<string, number>;
  /** Zähler für die Erfolge */
  e?: Record<string, number>;
}
const MIN = ["ges", "dispo", "pilot", "flug"];

/** Was in dieses Konto gehört: alles Gezählte ohne das, was schon zu einem früheren gehört */
export function offeneTage(alle: Tage, uebertragen: Tage, vergeben: Tage): TagMeldung[] {
  const ab = aeltesterTag();
  return Object.entries(alle)
    .filter(([tag, w]) => tag >= ab && Object.entries(w).some(([was, n]) => n !== (uebertragen[tag]?.[was] ?? 0)))
    .map(([tag, w]) => {
      const wert = (was: string) => {
        const n = Math.max(0, (w[was] ?? 0) - (vergeben[tag]?.[was] ?? 0));
        return ZEITEN.includes(was) ? Math.round(n / 60) : n;
      };
      const teil = (l: readonly string[]) => Object.fromEntries(l.map((was) => [was, wert(was)]));
      const e = Object.fromEntries(Object.keys(w).filter(istZusatz).map((was) => [was, wert(was)] as const).filter(([, n]) => n));
      return { tag, min: teil(MIN), n: teil(SPALTEN.filter((s) => !MIN.includes(s))), ...(Object.keys(e).length ? { e } : {}) };
    })
    .filter((t) => [t.min, t.n, t.e ?? {}].some((x) => Object.values(x).some((n) => n > 0)));
}

/** Profil von der Website übernehmen. undefined = sie kennt es noch nicht */
function profilVon(a: { profil?: ServerProfil }): ServerProfil | undefined {
  const p = a.profil;
  if (!p || typeof p !== "object" || !/^\d{4}-\d{2}-\d{2}$/.test(p.seit) || !Array.isArray(p.nummern)) return undefined;
  const werte = Object.fromEntries(Object.entries(p.werte ?? {}).filter(([, n]) => Number.isFinite(n)));
  return { bild: bildPruefen(p.bild), seit: p.seit, rolle: typeof p.rolle === "string" ? p.rolle : null, zeigen: p.zeigen !== false, nummern: p.nummern, werte };
}

type Ergebnis = "ok" | "netz" | "getrennt";

function getrenntAufWebsite(schluessel: string): Ergebnis {
  const k = konto();
  if (k?.schluessel === schluessel) {
    kontoEntfernen(schluessel, k.tickets, k.tage);
    toast("Dein Discord-Konto wurde auf leitwerk.org getrennt.");
  }
  return "getrennt";
}

async function einmalAbgleichen(): Promise<Ergebnis> {
  const start = konto();
  if (!start || !kontoMoeglich()) return "ok";
  const s = start.schluessel;

  const a = await ruf<KontoAntwort>("konto", s);
  if (!a) return "netz";
  if (a === "getrennt" || a.verbunden === false) return getrenntAufWebsite(s);
  kontoErgaenzen(s, (k) => ({ ...k, name: a.name || k.name, nummer: a.nummer ?? null, profil: profilVon(a) ?? k.profil }));

  const { konto: k, vergebeneTickets, vergeben } = ablage();
  if (k?.schluessel !== s) return "ok";
  const fertig = new Set([...k.tickets, ...vergebeneTickets]);
  const tickets = meineTickets().filter((t) => t.nr && t.geheim && !fertig.has(t.nr));
  for (let i = 0; i < tickets.length; i += JE_AUFRUF.tickets) {
    const teil = tickets.slice(i, i + JE_AUFRUF.tickets);
    const r = await ruf<{ neu: number; profil?: ServerProfil }>("tickets", s, teil.map((t) => [t.nr, t.geheim]));
    if (!r) return "netz";
    if (r === "getrennt") return getrenntAufWebsite(s);
    if (!kontoErgaenzen(s, (x) => ({ ...x, tickets: [...x.tickets, ...teil.map((t) => t.nr!)], profil: profilVon(r) ?? x.profil }))) return "ok";
  }

  const alle = tageGespeichert();
  const tage = offeneTage(alle, k.tage, vergeben);
  // fertig: Jetzt ist alles da, die Website darf Neues auf Discord melden. erste: gleich nach dem Verbinden, da zählt alles Bisherige als bekannt
  const erste = !k.gemeldet;
  for (let i = 0; i < tage.length || (!i && (erste || tickets.length)); i += JE_AUFRUF.tage) {
    const teil = tage.slice(i, i + JE_AUFRUF.tage);
    const letzte = i + JE_AUFRUF.tage >= tage.length;
    const r = await ruf<{ tage: number; profil?: ServerProfil }>("spielwerte", s, { geraet: k.geraet, tage: teil, ...(letzte ? { fertig: true, ...(erste ? { erste } : {}) } : {}) });
    if (!r) return "netz";
    if (r === "getrennt") return getrenntAufWebsite(s);
    const neu = profilVon(r);
    // Kennt die Website die Zähler für Erfolge noch nicht, gelten sie als offen und gehen später noch einmal mit
    const gesendet = (tag: string) => (neu ? alle[tag] : Object.fromEntries(Object.entries(alle[tag]).filter(([was]) => !istZusatz(was))));
    if (!kontoErgaenzen(s, (x) => ({ ...x, tage: { ...x.tage, ...Object.fromEntries(teil.map((t) => [t.tag, gesendet(t.tag)])) }, profil: neu ?? x.profil }))) return "ok";
  }
  return "ok";
}

/** Alle Tickets des Kontos holen, auch die von der Website und von anderen Rechnern. false = kein Netz (oder die Website kann es noch nicht) */
export async function ticketsHolen(): Promise<boolean> {
  const s = konto()?.schluessel;
  if (!s || !kontoMoeglich()) return false;
  const r = await ruf<{ tickets?: unknown }>("meine", s, {});
  if (r === "getrennt") return getrenntAufWebsite(s) === "ok";
  if (!Array.isArray(r?.tickets)) return false;
  return kontoErgaenzen(s, (k) => ({ ...k, web: webTickets(r.tickets, k.web) }));
}
/** Gibt es Tickets, die nicht von hier sind? Nur dann lohnt sich die Frage nach jedem Abgleich */
const vonWoanders = (): boolean => {
  const hier = new Set(meineTickets().map((t) => t.nr));
  return !!konto()?.profil?.nummern.some((n) => !hier.has(n));
};

const abgleichHoerer = new Set<() => void>();
/** nach jedem gelungenen Abgleich */
export const onAbgleich = (f: () => void): void => void abgleichHoerer.add(f);

/** „Dienstgrad anderen zeigen“; false = kein Netz */
export async function zeigenSetzen(an: boolean): Promise<boolean> {
  const k = konto();
  if (!k) return false;
  const r = await ruf<{ ok: boolean }>("zeigen", k.schluessel, { zeigen: an });
  if (!r || r === "getrennt") return false;
  kontoErgaenzen(k.schluessel, (x) => (x.profil ? { ...x, profil: { ...x.profil, zeigen: an } } : x));
  return true;
}

let laeuft: Promise<Ergebnis> | null = null;
/** Neue Tickets und geänderte Spielwerte übertragen; ohne Netz einfach beim nächsten Mal */
export async function abgleichen(): Promise<Ergebnis> {
  // Läuft schon einer: abwarten und danach noch einmal, damit nichts Neues liegen bleibt
  while (laeuft) await laeuft;
  versuchMerken();
  laeuft = einmalAbgleichen();
  try {
    const r = await laeuft;
    if (r === "ok" && vonWoanders()) void ticketsHolen();
    if (r === "ok" && konto()) for (const f of abgleichHoerer) f();
    return r;
  } finally {
    laeuft = null;
  }
}

/**
 * Trennen: vorher noch alles übertragen. "netz" = ging nicht, es ist noch verbunden (dann mit trotzdem = true).
 * "nurHier" = hier getrennt, auf der Website steht das Gerät aber noch.
 */
export async function trennen(trotzdem = false): Promise<"getrennt" | "netz" | "nurHier"> {
  const k = konto();
  if (!k) return "getrennt";
  if (!trotzdem && (await abgleichen()) === "netz") return "netz";
  // Ab hier zählt nichts mehr für dieses Konto, auch wenn die Website nicht antwortet
  kontoEntfernen(k.schluessel, meineTickets().flatMap((t) => (t.nr ? [t.nr] : [])), tageGespeichert());
  return (await ruf("trennen", k.schluessel, {})) ? "getrennt" : "nurHier";
}

// ------------------------------------------------------------------ Start (nur Hauptfenster)

// Bremsen, damit die Website nie zu viele Anfragen bekommt: beim Start, bei Neuem (gebündelt, mit Mindestabstand) und sonst einmal je Stunde.
// Nach einem Fehler gibt es keinen eigenen neuen Versuch, der nächste Abgleich holt alles nach. Der letzte Versuch gilt auch über einen Neustart.
const BUENDELN = 20_000;
const ABSTAND = 5 * 60_000;
const STUNDE = 60 * 60_000;
const LS_VERSUCH = "leitwerk.konto.versuch";
const versuchMerken = (): void => localStorage.setItem(LS_VERSUCH, String(Date.now()));
/** ms seit dem letzten Versuch (Uhr zurückgestellt = lange her) */
function seitVersuch(): number {
  const n = Date.now() - Number(localStorage.getItem(LS_VERSUCH) ?? 0);
  return n >= 0 ? n : Infinity;
}

let geplant = 0;
/** Es gibt etwas Neues: bald abgleichen. Mehrere Aufrufe werden zu einem */
export function sofortAbgleichen(nach = BUENDELN): void {
  if (geplant || !konto()) return;
  geplant = window.setTimeout(
    () => {
      geplant = 0;
      void abgleichen();
    },
    Math.max(nach, ABSTAND - seitVersuch()),
  );
}

export function kontoDienstStarten(): void {
  let schluessel = konto()?.schluessel;
  let bekannt = "";
  const nummern = () => meineTickets().flatMap((t) => (t.nr ? [t.nr] : [])).join();
  onKonto(() => {
    const neu = konto()?.schluessel;
    if (neu === schluessel) return;
    schluessel = neu;
    if (!neu) return;
    void abgleichen();
    void standAbgleichen(false);
  });
  onTickets(() => {
    const jetzt = nummern();
    if (jetzt === bekannt) return;
    bekannt = jetzt;
    sofortAbgleichen();
  });
  bekannt = nummern();
  sofortAbgleichen(8000);
  // Lief in dieser Stunde schon einer, entfällt der stündliche
  window.setInterval(() => seitVersuch() > STUNDE * 0.9 && void abgleichen(), STUNDE);
}
