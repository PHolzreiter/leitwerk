/**
 * Mithelfen / Tickets: Nutzer schicken fehlende oder falsche Daten (Dienststellen, Fahrzeuge, POIs,
 * Krankenhäuser) und Vorschläge an den Ticket-Dienst (Cloudflare). Nichts davon kommt ins eigene Spiel.
 *
 * - „Meine Tickets“ liegen nur hier im Programm (Nummer + Geheimwort, damit nur der Absender den Stand sieht)
 * - ohne Verbindung landet ein Ticket in der Warteschlange und wird später geschickt
 * - Stand und Antworten gibt es nur mit verbundenem Discord-Konto (siehe konto.ts), ohne kann man nur Tickets schreiben
 * - ändert sich der Stand (in Arbeit, eingebaut in Version …), kommt ein kleiner Hinweis
 */
import { toast } from "../ui/dom";
import { ablage, konto, kontoErgaenzen, kontoVerbunden } from "./kontoSpeicher";

export const TICKET_URL = "https://tickets.leitwerk.workers.dev";

export type TicketArt = "dienststelle" | "fahrzeug" | "poi" | "krankenhaus" | "vorschlag" | "hilfe" | "idee" | "hubschrauber" | "fehler";
export type TicketStatus = "eingegangen" | "in_arbeit" | "rueckfrage" | "eingebaut" | "erledigt" | "abgelehnt";

export const ART_LABEL: Record<TicketArt, string> = {
  dienststelle: "Dienststelle",
  fahrzeug: "Fahrzeug",
  poi: "Ort (POI)",
  krankenhaus: "Krankenhaus",
  vorschlag: "Änderungsvorschlag",
  hilfe: "Antwort auf offenen Punkt",
  idee: "Idee/Wunsch",
  hubschrauber: "Hubschrauber-Wunsch",
  fehler: "Fehler",
};
/** Dazu, was es nur hier im Programm gibt: noch nicht gesendet, oder vom Dienst aus technischen Gründen nicht genommen (z. B. Text zu kurz) */
export type TicketStand = TicketStatus | "wartet" | "nicht_angenommen";
export const STATUS_LABEL: Record<TicketStand, string> = {
  nicht_angenommen: "nicht angenommen",
  wartet: "noch nicht gesendet",
  eingegangen: "eingegangen",
  in_arbeit: "in Arbeit",
  rueckfrage: "Rückfrage",
  eingebaut: "eingebaut",
  erledigt: "erledigt",
  abgelehnt: "nicht übernommen",
};

/** Grenzen wie im Ticket-Dienst */
export const GRENZEN = { anhaenge: 5, dateiBytes: 2_000_000, gesamtBytes: 5_000_000, text: 8000 };
/** Fehlerberichte: Bericht, Protokoll, Funk-Aufnahmen und Bilder */
export const GRENZEN_FEHLER = { anhaenge: 16, dateiBytes: 3_000_000, gesamtBytes: 14_000_000, text: 8000 };
export const ANHANG_ENDUNG = /\.(txt|csv)$/i;
/** Bilder und Aufnahmen gehen als Base64 (der Dienst erkennt sie an der Endung) */
export const BILD_ENDUNG = /\.(png|jpe?g|webp)$/i;
export const BINAER_ENDUNG = /\.(png|jpe?g|webp|wav)$/i;
const TEXT_ENDUNG = /\.(txt|csv|md|jsonl|json|log)$/i;

/** Datei (z. B. aus einem Datei-Feld) als Anhang lesen – Bilder als Base64 */
export async function dateiAlsAnhang(f: File): Promise<{ name: string; inhalt: string }> {
  if (!BINAER_ENDUNG.test(f.name)) return { name: f.name, inhalt: await f.text() };
  const b = new Uint8Array(await f.arrayBuffer());
  let s = "";
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return { name: f.name, inhalt: btoa(s) };
}

export interface HilfePunkt {
  id: string;
  titel: string;
  text: string;
  art: string;
}

export interface TicketEingabe {
  /** zufällig je Ticket: Daran kann der Dienst erkennen, dass eine Wiederholung dasselbe Ticket ist */
  kennung?: string;
  art: TicketArt;
  titel: string;
  text?: string;
  daten?: Record<string, unknown>;
  importCsv?: string;
  kontakt?: string;
  hilfeId?: string;
  version?: string;
  funkgruppe?: string;
  anhaenge?: { name: string; inhalt: string }[];
}

export interface MeinTicket {
  /** lokale Kennung (auch vor dem Senden) */
  id: string;
  nr?: number;
  geheim?: string;
  art: TicketArt;
  titel: string;
  erstellt: number;
  status: TicketStand;
  /** bei „nicht angenommen“: warum */
  grund?: string;
  version?: string;
  antwort?: string;
  /** was man geschrieben hat */
  text?: string;
  /** auf die Rückfrage schon geantwortet: Nummer dieser Antwort */
  beantwortet?: number;
  /** neuer Stand, noch nicht angesehen */
  neu?: boolean;
  /** nur solange nicht gesendet (auch bei „nicht angenommen“, damit man es ändern und neu senden kann) */
  eingabe?: TicketEingabe;
}

/** Startliste, falls der Dienst (noch) nicht erreichbar ist */
const START_HILFE: HilfePunkt[] = [
  ["fg-01", "Fahrzeuge NÖ-01 kontrollieren", "Stimmen Funkrufnamen, Typen (RTW-C, RTW, KTW, BEL) und Dienstzeiten in Amstetten, Waidhofen/Ybbs, Scheibbs, Melk, St. Pölten, Lilienfeld und Purkersdorf? Fehlt ein Fahrzeug oder ist eines zu viel?"],
  ["fg-02", "Fahrzeuge NÖ-02 kontrollieren", "Stimmen Funkrufnamen, Typen und Dienstzeiten in Gmünd, Waidhofen/Thaya, Horn und Zwettl?"],
  ["fg-03", "Fahrzeuge NÖ-03 kontrollieren", "Stimmen Funkrufnamen, Typen und Dienstzeiten in Krems, Tulln und Hollabrunn?"],
  ["fg-04", "Fahrzeuge NÖ-04 kontrollieren", "Stimmen Funkrufnamen, Typen und Dienstzeiten in Mistelbach, Gänserndorf und Korneuburg?"],
  ["fg-05", "Fahrzeuge NÖ-05 kontrollieren", "Stimmen Funkrufnamen, Typen und Dienstzeiten in Mödling, Bruck an der Leitha, Schwechat und Baden?"],
  ["fg-06", "Fahrzeuge NÖ-06 kontrollieren", "Stimmen Funkrufnamen, Typen und Dienstzeiten in Wiener Neustadt und Neunkirchen?"],
  ["juh-sek", "Sekundärfahrzeuge (Krankentransport-Dienst)", "Welche SKTW, SRTW, SNAW und BIT gibt es im Sekundärdienst in NÖ – mit Funkrufnamen, Dienstzeiten und Standorten (St. Pölten, Wiener Neudorf, Spillern, Zwettl, Stellplätze bei den Kliniken)?"],
].map(([id, titel, text]) => ({ id, titel, text, art: "fahrzeug" }));

const LS_HILFE = "lw.hilfe";
const LS_MEINE = "lw.tickets";

function lesen<T>(k: string, sonst: T): T {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : sonst;
  } catch {
    return sonst;
  }
}
function schreiben(k: string, v: unknown): boolean {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    return true;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ Offene Punkte

let hilfeCache: HilfePunkt[] | null = null;

/** Offene Punkte: zuerst gespeichert/Startliste, dann (wenn erreichbar) frisch vom Dienst */
export function hilfeLokal(): HilfePunkt[] {
  return hilfeCache ?? lesen<HilfePunkt[] | null>(LS_HILFE, null) ?? START_HILFE;
}

export async function hilfeLaden(): Promise<HilfePunkt[]> {
  try {
    const r = await fetch(`${TICKET_URL}/api/hilfe`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { punkte?: HilfePunkt[] };
    if (Array.isArray(j.punkte)) {
      hilfeCache = j.punkte.map((p) => ({ id: String(p.id), titel: String(p.titel), text: String(p.text ?? ""), art: String(p.art ?? "") }));
      schreiben(LS_HILFE, hilfeCache);
    }
  } catch {
    /* offline: gespeicherte Liste */
  }
  return hilfeLokal();
}

// ------------------------------------------------------------------ Entwicklungsfortschritt

export interface FortschrittPunkt {
  id: string;
  titel: string;
  text: string;
  stand: "arbeit" | "geplant" | "fertig";
  prozent: number;
}

/** Ersatzliste, falls der Dienst nicht erreichbar ist (wird bei jedem Update angepasst) */
export const START_FORTSCHRITT: FortschrittPunkt[] = [
  { id: "nah-pilot", titel: "Notarzthubschrauber selbst fliegen", text: "Als Pilot mitspielen, mit oder ohne Flugsimulator, am PC, Handy und Tablet. Das Tablet im Cockpit ist neu, MSFS verbindet sich ohne Zusatzdatei. Noch offen: weitere Hubschrauber", stand: "arbeit", prozent: 90 },
  { id: "grossschaden", titel: "Großschadensfall", text: "Sieben große Unglücke mit Bereitstellungsraum, Einsatzleitung und Fahrzeugen je Patient. Noch offen: weitere Gebiete und Einsatzarten wie Betreuung und Suche", stand: "arbeit", prozent: 85 },
  { id: "telefon", titel: "Bessere Telefongespräche", text: "Anrufer mit Gefühlen, die Anleitungen und Verbote befolgen. Daran wird laufend gefeilt", stand: "arbeit", prozent: 90 },
  { id: "funk", titel: "Überarbeitung des Funksystems", text: "Du rufst Fahrzeuge mit Nummer oder Ort, zum Beispiel „RTW Langenlois“. Ist etwas unklar, fragen sie nach. Die Erkennung wird laufend besser", stand: "arbeit", prozent: 90 },
  { id: "sim-einsatzort", titel: "Einsatzort im Flugsimulator", text: "Rettungswagen, Notarzt, Polizei und Feuerwehr fahren im MSFS sichtbar zum Einsatzort und wieder weg. Die Modelle kommen noch aus Zusatzpaketen. Noch offen: eigene Modelle und Unfallautos", stand: "arbeit", prozent: 60 },
  { id: "fahrzeuge-noe", titel: "Fahrzeuge und Dienstzeiten in ganz Niederösterreich", text: "Alle sechs Gebiete sind spielbar. Rufnamen, Wachen und Dienstzeiten werden mit eurer Hilfe weiter geprüft", stand: "arbeit", prozent: 80 },
  { id: "kh-zeiten", titel: "Krankenhäuser und Aufnahmezeiten", text: "Welche Abteilung an welchem Tag und in der Nacht aufnimmt, soll noch genauer stimmen", stand: "arbeit", prozent: 80 },
  { id: "feinschliff", titel: "Feinschliff nach dem großen Spielertest", text: "Alle gefundenen Fehler sind behoben, zusammen über 200. Jetzt kommt, was euch beim Spielen noch auffällt", stand: "arbeit", prozent: 90 },
  { id: "hubschrauber-zusaetze", titel: "Passende Zusätze für deinen Hubschrauber", text: "Das Navi GTN750 zeigt „Mein Hangar“ schon an, samt Seite des Herstellers. Noch offen: weitere Zusätze", stand: "arbeit", prozent: 30 },
  { id: "xplane", titel: "X-Plane 12 für Piloten", text: "Erste Teile sind da, zum Beispiel Verbindung und Tablet im Cockpit. Der große Ausbau kommt später", stand: "geplant", prozent: 10 },
  { id: "mayday", titel: "Mayday-Prozedere", text: "Gerät eine Besatzung selbst in Gefahr, setzt sie über Funk einen Mayday-Ruf ab, mit eigenem Ablauf für die Leitstelle", stand: "geplant", prozent: 0 },
  { id: "feuerwehr-nachforderung", titel: "Einsätze, die die Feuerwehr nachfordert", text: "Feuerwehr, Berg- oder Wasserrettung finden vor Ort jemanden und fordern den Rettungsdienst nach", stand: "geplant", prozent: 0 },
  { id: "karte-flugrichtung", titel: "Pilotenkarte in Flugrichtung", text: "Die Karte dreht sich auf Wunsch mit, sodass die Flugrichtung immer oben ist", stand: "geplant", prozent: 0 },
  { id: "kt-ziele", titel: "Neue Ziele für Krankentransporte", text: "Privatkliniken und Reha-Zentren als Ziele", stand: "geplant", prozent: 0 },
  { id: "tablet", titel: "Zweitbildschirm am Tablet", text: "Karte, Fahrzeuge und Krankenhäuser zusätzlich am Tablet im WLAN anzeigen", stand: "geplant", prozent: 0 },
  { id: "patientenblatt", titel: "Patientenblatt mit Monitor und EKG", text: "Dringlichkeit, Anamnese, Untersuchung und laufende Kurven auf einem Blatt, das EKG zum Ausdrucken", stand: "fertig", prozent: 100 },
  { id: "zielort", titel: "Zielort mit oder ohne Vorschlag buchen", text: "Als Pilot lässt du dir helfen oder entscheidest ganz allein", stand: "fertig", prozent: 100 },
  { id: "nah-verlegung", titel: "Verlegungsflüge mit dem Hubschrauber", text: "Überstellungen zwischen Krankenhäusern als Auftrag für den Piloten", stand: "fertig", prozent: 100 },
  { id: "hangar", titel: "Mein Hangar", text: "LeitWerk sucht deine Hubschrauber, baut die passenden Teile ein und sagt, was noch fehlt", stand: "fertig", prozent: 100 },
  { id: "msfs-wetter", titel: "Wetter und Uhrzeit im MSFS", text: "Der Simulator übernimmt beides aus LeitWerk, Wetterwechsel laufen langsam ab", stand: "fertig", prozent: 100 },
  { id: "konto", titel: "Mein Konto mit Discord", text: "Freiwillig: Dienstgrade, Abzeichen, Erfolge und deine Tickets an einem Ort", stand: "fertig", prozent: 100 },
  { id: "statistik", titel: "Meine Statistik", text: "Spielzeit, Einsätze und wie sie ausgingen: heute, diese Woche, je Monat und gesamt", stand: "fertig", prozent: 100 },
  { id: "discord-mitspielen", titel: "Mitspielen über Discord", text: "Freunde treten mit einem Klick bei, wenn der Host es erlaubt", stand: "fertig", prozent: 100 },
  { id: "einfuehrung", titel: "Einführung für neue Spieler", text: "Schritt für Schritt eingerichtet, eigene Einführungen für Disponenten, Piloten und Multiplayer, dazu eine Seite mit allen Begriffen", stand: "fertig", prozent: 100 },
  { id: "oberflaeche", titel: "Neue Oberfläche", text: "Neues Hauptmenü, Fenster frei anordnen und auf andere Bildschirme ziehen", stand: "fertig", prozent: 100 },
  { id: "abfrage", titel: "Notrufabfrage Frage für Frage", text: "Nur Fragen, die passen, Anleitungen am Telefon und jederzeit änderbare Antworten", stand: "fertig", prozent: 100 },
  { id: "notfaelle", titel: "Rund 200 verschiedene Notfälle", text: "Viel Abwechslung, passend zu Ort, Uhrzeit und Spieltyp: Realistisch, Standard oder Stressig", stand: "fertig", prozent: 100 },
  { id: "rufhilfe", titel: "Rufhilfe-Alarme", text: "Ältere Menschen drücken den Knopf ihrer Rufhilfe-Uhr, der Einsatz kommt fertig in deine Liste", stand: "fertig", prozent: 100 },
  { id: "besondere-anrufer", titel: "Besondere Anrufer und automatische Unfallmeldung", text: "Wer anruft, bestimmt die Abfrage. Autos melden Unfälle von selbst", stand: "fertig", prozent: 100 },
  { id: "telefonklang", titel: "Echter Telefonklang", text: "Handy oder Festnetz, schlechtes Netz und Geräusche vom Notfallort", stand: "fertig", prozent: 100 },
  { id: "kompetenz", titel: "Ausbildung der Besatzung zählt", text: "Wer reicht für den Patienten? Dazu Treffpunkte mit dem Notarzt unterwegs", stand: "fertig", prozent: 100 },
  { id: "zuweisung", titel: "Krankenhaus-Zuweisung nach Symptom", text: "Symptom, Altersgruppe und Dringlichkeit bestimmen das Krankenhaus, freie Plätze sofort sichtbar", stand: "fertig", prozent: 100 },
  { id: "kt-formular", titel: "Krankentransport und Überstellung als Formular", text: "Alle Angaben auf einen Blick, in beliebiger Reihenfolge, mit passendem Fahrzeugvorschlag", stand: "fertig", prozent: 100 },
  { id: "endgruende", titel: "Endgründe und Ausgang des Einsatzes", text: "Du legst fest, warum ein Einsatz endet, und siehst am Ende, wie er ausging", stand: "fertig", prozent: 100 },
  { id: "schema", titel: "Eigene Dateien", text: "Eigene Codes, eigene Abfrage und eigene Namen hochladen und wechseln", stand: "fertig", prozent: 100 },
];
const LS_FORTSCHRITT = "lw.fortschritt";

/** Fortschritt: frisch vom Dienst, sonst zuletzt gesehene Liste bzw. Ersatzliste */
export async function fortschrittLaden(): Promise<{ punkte: FortschrittPunkt[]; live: boolean }> {
  try {
    const r = await fetch(`${TICKET_URL}/api/fortschritt`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) throw new Error(String(r.status));
    const j = (await r.json()) as { punkte?: FortschrittPunkt[] };
    if (Array.isArray(j.punkte)) {
      const punkte = j.punkte.map((p) => ({
        id: String(p.id),
        titel: String(p.titel),
        text: String(p.text ?? ""),
        stand: p.stand === "arbeit" || p.stand === "fertig" ? p.stand : ("geplant" as const),
        prozent: Math.max(0, Math.min(100, Number(p.prozent) || 0)),
      }));
      schreiben(LS_FORTSCHRITT, punkte);
      return { punkte, live: true };
    }
  } catch {
    /* offline */
  }
  return { punkte: lesen<FortschrittPunkt[] | null>(LS_FORTSCHRITT, null) ?? START_FORTSCHRITT, live: false };
}

// ------------------------------------------------------------------ Meine Tickets

/** nur im Speicher (falls Anhänge zu groß für den lokalen Speicher sind) */
let meineSpeicher: MeinTicket[] | null = null;
const hoerer = new Set<() => void>();

export function meineTickets(): MeinTicket[] {
  // Bis 1.0.5-beta stand eine technische Ablehnung wie eine Absage vom Team da
  return (meineSpeicher ?? lesen<MeinTicket[]>(LS_MEINE, [])).map((t) => (t.status === "abgelehnt" && !t.nr ? { ...t, status: "nicht_angenommen", grund: t.antwort?.replace(/^Nicht angenommen: /, ""), antwort: undefined } : t));
}

/** Zum Anzeigen: mit Konto nur, was dazugehört (nicht die Tickets eines früheren Kontos auf diesem Rechner) */
export function eigeneTickets(): MeinTicket[] {
  const { konto, vergebeneTickets } = ablage();
  const nummern = konto?.profil?.nummern, web = konto?.web ?? [];
  const hier = nummern ? meineTickets().filter((t) => !t.nr || nummern.includes(t.nr) || !vergebeneTickets.includes(t.nr)) : meineTickets();
  if (!web.length) return hier;
  const da = new Set(hier.map((t) => t.nr));
  return [
    ...hier.map((t) => {
      const w = t.nr ? web.find((x) => x.nr === t.nr) : undefined;
      return w ? { ...t, text: t.text || w.text, beantwortet: t.beantwortet ?? (w.status === t.status ? w.beantwortet : undefined) } : t;
    }),
    ...web.filter((t) => !da.has(t.nr)),
  ].sort((a, b) => b.erstellt - a.erstellt);
}

/** Antwort der Website prüfen und mit dem letzten Stand vergleichen: Was sich geändert hat, gilt als neu */
export function webTickets(liste: unknown, alt: MeinTicket[] = []): MeinTicket[] {
  const text = (x: unknown): string => (typeof x === "string" ? x : "");
  return (Array.isArray(liste) ? (liste as Record<string, unknown>[]) : [])
    .filter((t) => Number.isInteger(t?.nr) && Number.isFinite(t.erstellt) && text(t.status) in STATUS_LABEL)
    .map((t) => {
      const n: MeinTicket = { id: `web${t.nr}`, nr: t.nr as number, art: text(t.art) as TicketArt, titel: text(t.titel), text: text(t.text), erstellt: t.erstellt as number, status: t.status as TicketStatus, version: text(t.version), antwort: text(t.antwort) };
      if (Number.isInteger(t.beantwortet)) n.beantwortet = t.beantwortet as number;
      const v = alt.find((x) => x.nr === n.nr);
      if (v && (v.neu || v.status !== n.status || v.version !== n.version || v.antwort !== n.antwort)) n.neu = true;
      return n;
    });
}

function meineSetzen(liste: MeinTicket[]): void {
  if (schreiben(LS_MEINE, liste)) meineSpeicher = null;
  else {
    // zu groß: Warteschlange ohne Anhänge sichern, vollständig nur bis zum Schließen
    meineSpeicher = liste;
    schreiben(LS_MEINE, liste.map((t) => (t.eingabe?.anhaenge ? { ...t, eingabe: { ...t.eingabe, anhaenge: [] } } : t)));
  }
  for (const f of hoerer) f();
}

export function onTickets(f: () => void): () => void {
  hoerer.add(f);
  return () => hoerer.delete(f);
}

/** Anzahl Tickets mit neuem Stand */
export function ungelesen(): number {
  return kontoVerbunden() ? eigeneTickets().filter((t) => t.neu).length : 0;
}

export function alleGelesen(): void {
  const l = meineTickets();
  if (l.some((t) => t.neu)) meineSetzen(l.map((t) => ({ ...t, neu: false })));
  const k = konto();
  if (k?.web?.some((t) => t.neu)) kontoErgaenzen(k.schluessel, (x) => ({ ...x, web: x.web?.map((t) => ({ ...t, neu: false })) }));
}

async function senden(e: TicketEingabe): Promise<{ nr: number; geheim: string; status: TicketStatus } | { fehler: string; endgueltig: boolean }> {
  try {
    const r = await fetch(`${TICKET_URL}/api/tickets`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(e),
      // große Fehlerberichte brauchen bei langsamer Leitung länger
      signal: AbortSignal.timeout(e.art === "fehler" || (e.anhaenge ?? []).some((a) => BINAER_ENDUNG.test(a.name)) ? 180_000 : 30_000),
    });
    const j = (await r.json().catch(() => ({}))) as { nr?: number; geheim?: string; status?: TicketStatus; fehler?: string };
    if (r.ok && j.nr && j.geheim) return { nr: j.nr, geheim: j.geheim, status: j.status ?? "eingegangen" };
    // 4xx (außer Grenze je Stunde) = Ticket ist so nicht annehmbar
    return { fehler: j.fehler ?? `Fehler ${r.status}`, endgueltig: r.status >= 400 && r.status < 500 && r.status !== 429 };
  } catch {
    return { fehler: "Ticket-Dienst nicht erreichbar", endgueltig: false };
  }
}

/**
 * Ticket abschicken. Ohne Verbindung bleibt es in der Warteschlange („noch nicht gesendet“).
 * Rückgabe: gesendet (mit Nummer), wartet, oder Fehler (Ticket nicht angenommen).
 */
export async function ticketSchicken(e: TicketEingabe): Promise<{ ergebnis: "gesendet"; nr: number } | { ergebnis: "wartet" } | { ergebnis: "fehler"; fehler: string }> {
  e = { ...e, kennung: crypto.randomUUID() };
  const r = await senden(e);
  if ("fehler" in r && r.endgueltig) return { ergebnis: "fehler", fehler: r.fehler };
  // Fehlerberichte und Bilder sind für die Warteschlange (Browser-Speicher) zu groß
  if ("fehler" in r && (e.art === "fehler" || (e.anhaenge ?? []).some((a) => BINAER_ENDUNG.test(a.name)))) return { ergebnis: "fehler", fehler: `${r.fehler} – bitte später noch einmal senden` };
  const t: MeinTicket = { id: `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, art: e.art, titel: e.titel, erstellt: Date.now(), status: "wartet", text: e.text?.slice(0, 4000) };
  if ("nr" in r) Object.assign(t, { nr: r.nr, geheim: r.geheim, status: r.status });
  else t.eingabe = e;
  meineSetzen([t, ...meineTickets()]);
  return "nr" in r ? { ergebnis: "gesendet", nr: r.nr } : { ergebnis: "wartet" };
}

/** Wartende Tickets schicken (beim Start und bei jedem Abgleich) */
export function warteschlangeSenden(): Promise<number> {
  // läuft schon einer, gilt der: sonst ginge dasselbe Ticket zweimal hinaus
  return (sendetGerade ??= warteschlangeLeeren().finally(() => (sendetGerade = null)));
}
let sendetGerade: Promise<number> | null = null;

async function warteschlangeLeeren(): Promise<number> {
  let gesendet = 0;
  for (const t of meineTickets().filter((x) => x.status === "wartet" && x.eingabe)) {
    const r = await senden(t.eingabe!);
    if ("nr" in r) {
      gesendet++;
      meineSetzen(meineTickets().map((x) => (x.id === t.id ? { ...x, nr: r.nr, geheim: r.geheim, status: r.status, eingabe: undefined } : x)));
    } else if (r.endgueltig) {
      meineSetzen(meineTickets().map((x) => (x.id === t.id ? { ...x, status: "nicht_angenommen", grund: r.fehler, neu: true } : x)));
    } else break;
  }
  return gesendet;
}

/** Auf diese Rückfrage wurde gerade geantwortet */
export function beantwortetMerken(nr: number, mit: number): void {
  const dazu = (t: MeinTicket): MeinTicket => (t.nr === nr ? { ...t, beantwortet: mit } : t);
  const k = konto();
  if (k?.web) kontoErgaenzen(k.schluessel, (x) => ({ ...x, web: x.web?.map(dazu) }));
  meineSetzen(meineTickets().map(dazu));
}

/** Nicht gesendetes Ticket verwerfen (ist es inzwischen angekommen, bleibt es) */
export function ticketVerwerfen(id: string): void {
  meineSetzen(meineTickets().filter((t) => t.id !== id || t.nr));
}

/** Stand der gesendeten Tickets holen; Änderungen werden gemeldet */
export async function standAbgleichen(melden = true): Promise<number> {
  await warteschlangeSenden();
  if (!kontoVerbunden()) return 0;
  const liste = meineTickets().filter((t) => t.nr && t.geheim);
  if (!liste.length) return 0;
  let j: { tickets?: { nr: number; status: TicketStatus; version?: string; antwort?: string }[] };
  try {
    const r = await fetch(`${TICKET_URL}/api/status`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ tickets: liste.map((t) => ({ nr: t.nr, geheim: t.geheim })) }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!r.ok) return 0;
    j = await r.json();
  } catch {
    return 0;
  }
  const neu = new Map((j.tickets ?? []).map((x) => [x.nr, x]));
  const geaendert: MeinTicket[] = [];
  const alle = meineTickets().map((t) => {
    const s = t.nr ? neu.get(t.nr) : undefined;
    if (!s) return t;
    const anders = s.status !== t.status || (s.version ?? "") !== (t.version ?? "") || (s.antwort ?? "") !== (t.antwort ?? "");
    if (!anders) return t;
    const n = { ...t, status: s.status, version: s.version ?? "", antwort: s.antwort ?? "", neu: true, beantwortet: undefined };
    geaendert.push(n);
    return n;
  });
  if (geaendert.length) {
    meineSetzen(alle);
    if (melden) {
      const t = geaendert[0];
      const wie = t.status === "eingebaut" && t.version ? `eingebaut in Version ${t.version}` : STATUS_LABEL[t.status];
      toast(geaendert.length === 1 ? `Dein Ticket #${t.nr} „${t.titel}“: ${wie}` : `${geaendert.length} deiner Tickets haben einen neuen Stand`);
    }
  }
  return geaendert.length;
}

let laeuft = false;
/** Beim Programmstart: Warteschlange schicken, Stand holen, danach alle 15 Minuten */
export function ticketDienstStarten(): void {
  if (laeuft) return;
  laeuft = true;
  setTimeout(() => void standAbgleichen(), 4000);
  setInterval(() => void standAbgleichen(), 15 * 60_000);
}

// ------------------------------------------------------------------ Anhänge

/** Größe eines Textes in Bytes (UTF-8) */
export function bytes(s: string): number {
  return new TextEncoder().encode(s).length;
}

/** Anhänge prüfen: Text (.txt, .csv; bei Fehlern auch .md/.log), Bilder; Anzahl und Größe wie im Ticket-Dienst */
export function anhaengePruefen(liste: { name: string; inhalt: string }[], art?: TicketArt): string | null {
  const g = art === "fehler" ? GRENZEN_FEHLER : GRENZEN;
  if (liste.length > g.anhaenge) return `Höchstens ${g.anhaenge} Dateien`;
  let summe = 0;
  for (const a of liste) {
    const bin = BINAER_ENDUNG.test(a.name);
    if (!bin && !(art === "fehler" ? TEXT_ENDUNG : ANHANG_ENDUNG).test(a.name)) return `${a.name}: nur .txt-, .csv- oder Bild-Dateien (.png, .jpg)`;
    const b = bin ? Math.floor((a.inhalt.replace(/=+$/, "").length * 3) / 4) : bytes(a.inhalt);
    if (b > g.dateiBytes) return `${a.name}: größer als ${g.dateiBytes / 1_000_000} MB`;
    summe += b;
  }
  if (summe > g.gesamtBytes) return `Alle Dateien zusammen größer als ${g.gesamtBytes / 1_000_000} MB`;
  return null;
}

/** nur für Tests */
export const _test = { setzen: meineSetzen, meine: meineTickets };
