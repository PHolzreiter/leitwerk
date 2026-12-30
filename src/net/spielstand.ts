/**
 * Spielstände: das laufende Spiel (Simulation + Daten der Leitstelle) als Datei speichern
 * und wieder laden – allein oder im Multiplayer, von Host und Mitspielern gleichermaßen.
 * Dazu eine automatische Sicherung jede Minute. Bevor ein anderes Spiel sie ersetzt, wird die bisherige
 * als „Vorheriges Spiel“ in den Ordner der Spielstände gelegt (Näheres bei aufheben()).
 */
import type { Persisted } from "../data/model";
import { store } from "../data/store";
import { autosaveRead, autosaveWrite, pickTextFile, saveTextFile } from "../platform";
import { sim, type SimState } from "../sim/engine";
import type { KtAuftrag } from "../sim/kt";
import { mp } from "./mehrspieler";
import { WETTER_LABEL, lageVon } from "../sim/weather";
import * as ordner from "./spielstandOrdner";
import type { SpielstandInfo } from "./spielstandOrdner";

const FORMAT = "leitwerk-spielstand";

export interface Spielstand {
  format: typeof FORMAT;
  version: 1;
  /** kurze Infos für die Übersicht – steht vorne in der Datei */
  info?: SpielstandInfo;
  gespeichert: number;
  /** Simulationszeit beim Speichern */
  simZeit: number;
  state: SimState;
  store: Persisted;
  multiplayer: { code: string; spieler: string[] } | null;
  /** nur automatische Sicherung: Name des geladenen Spielstands, wenn seine Leitstelle seither geändert wurde */
  geaendert?: string;
}

/** Zu welchem Spiel gehört der Stand? Ältere Spielstände haben noch keine Kennung. */
const kennung = (d: Spielstand): string => d.state.spielId ?? `alt-${d.gespeichert}`;

/** Der zuletzt geladene Spielstand: so sah seine Leitstelle beim Laden aus */
let geladen: { spiel: string; name: string; leitstelle: string; geaendert: boolean } | null = null;

function geladenMerken(name: string, geaendert = false): void {
  geladen = { spiel: sim.state.spielId ?? "", name: name.replace(/ \(geändert\)( \(\d+\))?$/, ""), leitstelle: JSON.stringify(store.snapshot()), geaendert };
}

/** Name des geladenen Spielstands, wenn im Spiel etwas an seiner Leitstelle geändert wurde */
function leitstelleGeaendert(): string | undefined {
  if (!geladen || !store.inSession || mp.status.rolle === "client" || geladen.spiel !== sim.state.spielId) return undefined;
  return geladen.geaendert || JSON.stringify(store.snapshot()) !== geladen.leitstelle ? geladen.name : undefined;
}

/** Daueraufträge (Dialyse …) legt das Spiel gleich beim Start selbst an – sie zählen erst, wenn sie disponiert wurden */
const zaehlt = (k: KtAuftrag): boolean => k.quelle !== "dauer" || k.status !== "offen";

/** Einsätze und Transporte (KT/SEK) zusammen; 0 = das Spiel hat noch nicht richtig begonnen */
const anzahl = (st: SimState): number => st.einsaetze.length + (st.kt ?? []).filter(zaehlt).length;

/** Hat der Spieler schon etwas disponiert? (Einsätze der Nachbarzone alarmieren von selbst) */
const gespielt = (st: SimState): boolean => st.einsaetze.some((e) => !e.fremd && e.fahrzeuge.length > 0) || (st.kt ?? []).some((k) => !!k.fz || k.status === "erledigt");

function erstellen(name?: string): Spielstand {
  const st = sim.state;
  const jetzt = Date.now();
  return {
    format: FORMAT,
    version: 1,
    info: {
      name,
      gespeichert: jetzt,
      simZeit: st.zeit,
      funkgruppe: store.settings.funkgruppe ?? "NÖ-03",
      einsaetze: anzahl(st),
      offen: st.einsaetze.filter((e) => e.zustand !== "abgeschlossen").length + (st.kt ?? []).filter((k) => zaehlt(k) && k.status !== "erledigt" && k.status !== "storniert").length,
      wetter: st.wetter ? WETTER_LABEL[lageVon(st.wetter.lage)] : undefined,
      spieler: mp.aktiv ? mp.spieler.map((x) => x.name) : undefined,
      version: (document.getElementById("app-version")?.textContent ?? "").replace(/^v/, "") || undefined,
    },
    gespeichert: jetzt,
    simZeit: sim.state.zeit,
    state: sim.state,
    store: store.snapshot(),
    multiplayer: mp.aktiv ? { code: mp.status.code, spieler: mp.spieler.map((s) => s.name) } : null,
    // gebraucht wird das nur, solange noch nichts disponiert ist (siehe aufheben)
    geaendert: name || gespielt(st) ? undefined : leitstelleGeaendert(),
  };
}

function dateiname(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `leitwerk-spielstand-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.leitwerk`;
}

/** Speichert den aktuellen Stand in eine Datei. Gibt den Pfad zurück (null = abgebrochen). */
export async function speichern(): Promise<string | null> {
  return saveTextFile(dateiname(), JSON.stringify(erstellen()), { name: "LeitWerk-Spielstand", extensions: ["leitwerk"] });
}

function pruefen(text: string): Spielstand {
  let d: Spielstand;
  try {
    d = JSON.parse(text) as Spielstand;
  } catch {
    throw new Error("Die Datei ist kein LeitWerk-Spielstand");
  }
  if (d.format !== FORMAT || !d.state || !d.store) throw new Error("Die Datei ist kein LeitWerk-Spielstand");
  return d;
}

function anwenden(d: Spielstand, datei = ""): void {
  if (mp.status.rolle === "client") throw new Error("Als Mitspieler kann kein Spielstand geladen werden – zuerst das Spiel verlassen");
  const vorher = store.inSession ? store.snapshot() : null;
  d.state.spielId = kennung(d);
  store.enterSession(d.store);
  try {
    sim.ladeZustand(d.state);
  } catch (e) {
    // Spielstand kaputt: keine fremden Daten zurücklassen
    if (vorher) store.enterSession(vorher);
    else store.leaveSession();
    console.error("Spielstand laden", e);
    throw new Error("Der Spielstand ist beschädigt und lässt sich nicht laden");
  }
  geladenMerken(d.geaendert ?? d.info?.name ?? (datei.replace(/\.(leitwerk|json)$/i, "") || "Spielstand"), !!d.geaendert);
  gesichert = null;
  ausDatei = true;
  if (mp.status.rolle === "host") mp.neuSynchronisieren();
}

/** Vorschlag für den Namen: Funkgruppe und Spielzeit */
export function standardName(): string {
  const d = new Date(sim.state.zeit);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${store.settings.funkgruppe ?? "NÖ-03"} – ${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}.${p(d.getMinutes())} Uhr`;
}

/** Im Spielstand-Ordner speichern; gibt den Dateinamen zurück */
export async function speichernAls(name: string, ersetzen = false): Promise<string> {
  const n = name.trim() || standardName();
  const datei = await ordner.schreiben(n, JSON.stringify(erstellen(n)), ersetzen);
  // geänderte Leitstelle ist damit gespeichert
  if (leitstelleGeaendert()) geladenMerken(n);
  return datei;
}

/** Spielstand aus dem Ordner laden */
export async function ladenDatei(datei: string): Promise<Spielstand> {
  const d = pruefen(await ordner.lesen(datei));
  anwenden(d, datei);
  return d;
}

/** Mitten im Spiel einen Spielstand laden ("" = automatische Sicherung): zuerst lesen, dann das laufende Spiel sichern */
export async function wechselnZu(datei: string): Promise<void> {
  const t = datei ? await ordner.lesen(datei) : await autosaveLesen();
  if (!t) throw new Error("Keine automatische Sicherung vorhanden");
  const d = pruefen(t);
  await jetztSichern().catch((e) => console.warn("Sichern vor dem Laden", e));
  anwenden(d, datei);
}

/** Eine Datei aus dem Ordner woanders hin speichern (z. B. zum Weitergeben) */
export async function exportieren(datei: string): Promise<string | null> {
  return saveTextFile(datei, await ordner.lesen(datei), { name: "LeitWerk-Spielstand", extensions: ["leitwerk"] });
}

/** Lässt eine Datei wählen und lädt den Spielstand. */
export async function laden(): Promise<Spielstand | null> {
  const f = await pickTextFile(".leitwerk,.json");
  if (!f) return null;
  const d = pruefen(f.text);
  anwenden(d, f.name);
  return d;
}

/** Infos zur letzten automatischen Sicherung */
export async function autosaveInfo(): Promise<{ gespeichert: number; einsaetze: number; code: string | null } | null> {
  try {
    const t = await autosaveLesen();
    if (!t) return null;
    const d = pruefen(t);
    return { gespeichert: d.gespeichert, einsaetze: anzahl(d.state), code: d.multiplayer?.code ?? null };
  } catch {
    return null;
  }
}

export async function autosaveLaden(): Promise<void> {
  const t = await autosaveLesen();
  if (!t) throw new Error("Keine automatische Sicherung vorhanden");
  anwenden(pruefen(t));
  // die Sicherung geht nahtlos weiter
  gesichert = sim.state.spielId ?? null;
  ausDatei = false;
}

/** Zurück zur eigenen Leitstelle (nach einem geladenen Spielstand). */
export function schliessen(): void {
  if (mp.aktiv) throw new Error("Bitte zuerst das Multiplayer-Spiel verlassen");
  store.leaveSession();
  sim.neu();
}

/**
 * Geladenen Spielstand verlassen (Hauptmenü, neue Simulation): dann gelten wieder die eigenen Daten.
 * Gesichert wird vorher vom Aufrufer (jetztSichern) – hier ist ein gemeinsames Spiel schon verlassen, der Code würde fehlen.
 * Was man danach ändert, landet in den eigenen Daten; was im Spiel geändert wurde, steht im Spielstand.
 */
export function sitzungVerlassen(): void {
  if (!store.inSession || mp.status.rolle === "client") return;
  store.leaveSession();
  // Fahrzeuge und Einsätze gehören zum Spielstand – sonst würde er mit den eigenen Daten vermischt weiter gesichert
  sim.neu();
}

const VORHERIGES = "Vorheriges Spiel";
const VOR_DEM_LADEN = "Stand vor dem Laden";
/** Im offenen Hauptmenü wird nicht gesichert: das Spiel ist verlassen und beim Verlassen schon gesichert */
let imMenue = false;
/** Kennung des Spiels, zu dem die automatische Sicherung gehört (null = nachsehen, bevor sie ersetzt wird) */
let gesichert: string | null = null;
/** Seit der letzten Sicherung wurde ein Spielstand geladen – auch im selben Spiel geht es dann woanders weiter */
let ausDatei = false;
/** Sicherungen der Reihe nach schreiben */
let kette: Promise<void> = Promise.resolve();

/** Das Hauptmenü geht auf bzw. zu. */
export function menueOffen(an: boolean): void {
  imMenue = an;
  if (!an) return;
  gesichert = null;
  ausDatei = false;
}

/**
 * Gibt es etwas zu sichern? Ein geladener Spielstand immer (darin geänderte Einstellungen stehen sonst nirgends).
 * Testmodus für Piloten: nichts sichern (sonst wäre das eigentliche Spiel überschrieben).
 */
const zuSichern = (): boolean => !imMenue && !sim.pilotTest && (anzahl(sim.state) > 0 || (store.inSession && mp.status.rolle !== "client"));

async function autosaveLesen(): Promise<string | null> {
  await kette;
  return autosaveRead();
}

/**
 * Bevor die Sicherung ersetzt wird, die bisherige aufheben – je Name gibt es nur eine:
 * - anderes Spiel → „Vorheriges Spiel“
 * - dasselbe Spiel, aber ein anderer Stand davon wurde geladen → „Stand vor dem Laden“ (das vorherige Spiel bleibt)
 * - dasselbe Spiel geht weiter (z. B. wieder beigetreten) → nichts
 * Ein kaum begonnenes Spiel verdrängt dabei kein anderes. Wurde darin die Leitstelle geändert, bekommt es einen eigenen Namen.
 */
async function aufheben(spiel: string, neuGeladen: boolean): Promise<void> {
  const t = await autosaveRead();
  if (!t) return;
  const alt = pruefen(t);
  const gleich = kennung(alt) === spiel;
  if (gleich && !neuGeladen) return;
  const kaum = !gespielt(alt.state);
  if (kaum && alt.geaendert) {
    await ordner.schreiben(`${alt.geaendert} (geändert)`, t);
    return;
  }
  const name = gleich ? VOR_DEM_LADEN : VORHERIGES;
  const da = (await ordner.liste()).find((x) => x.datei === `${name}.leitwerk`);
  if (da && kaum) return;
  // von Hand unter diesem Namen gespeichert (nur dann steht ein Name in der Datei): nicht ersetzen
  if (da?.info?.name) await ordner.umbenennen(da.datei, `${name} (2)`);
  await ordner.schreiben(name, t, true);
}

function schreiben(d: Spielstand, json: string): Promise<void> {
  const spiel = kennung(d);
  const neuGeladen = ausDatei;
  const erst = gesichert !== spiel;
  gesichert = spiel;
  ausDatei = false;
  const p = kette.then(async () => {
    if (erst) await aufheben(spiel, neuGeladen).catch((e) => console.warn("Vorheriges Spiel aufheben", e));
    await autosaveWrite(json);
    sicherungsZeit = Date.now();
  });
  kette = p.catch(() => undefined);
  return p;
}

/** Sofort automatisch sichern (z. B. vor einem Update) */
export async function jetztSichern(): Promise<void> {
  if (!zuSichern()) return;
  const d = erstellen();
  await schreiben(d, JSON.stringify(d));
}

/** Zeitpunkt der letzten automatischen Sicherung in diesem Programmlauf (0 = noch keine; für die Fußleiste) */
let sicherungsZeit = 0;
export function letzteAutosicherung(): number {
  return sicherungsZeit;
}

let letzteSicherung = "";
/** Jede Minute sichern, solange es etwas zu sichern gibt */
export function autosaveStarten(): void {
  window.setInterval(() => {
    if (!zuSichern()) return;
    const d = erstellen();
    const json = JSON.stringify(d);
    // nur wenn sich etwas geändert hat (gespeichert-Zeit ausgenommen)
    const kern = json.replace(/"gespeichert":\d+,/, "");
    if (kern === letzteSicherung) return;
    letzteSicherung = kern;
    void schreiben(d, json).catch((e) => console.warn("Automatische Sicherung", e));
  }, 60_000);
}
