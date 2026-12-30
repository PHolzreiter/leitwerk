/**
 * Spielstände: das laufende Spiel (Simulation + Daten der Leitstelle) als Datei speichern
 * und wieder laden – allein oder im Multiplayer, von Host und Mitspielern gleichermaßen.
 * Dazu eine automatische Sicherung jede Minute. Bevor ein anderes Spiel sie ersetzt, wird die bisherige
 * als „Vorheriges Spiel“ in den Ordner der Spielstände gelegt.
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

function anwenden(d: Spielstand): void {
  if (mp.status.rolle === "client") throw new Error("Als Mitspieler kann kein Spielstand geladen werden – zuerst das Spiel verlassen");
  const vorher = store.inSession ? store.snapshot() : null;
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
  return ordner.schreiben(n, JSON.stringify(erstellen(n)), ersetzen);
}

/** Spielstand aus dem Ordner laden */
export async function ladenDatei(datei: string): Promise<Spielstand> {
  const d = pruefen(await ordner.lesen(datei));
  anwenden(d);
  anderesSpiel = true;
  return d;
}

/** Mitten im Spiel einen Spielstand laden ("" = automatische Sicherung): zuerst lesen, dann das laufende Spiel sichern */
export async function wechselnZu(datei: string): Promise<void> {
  const t = datei ? await ordner.lesen(datei) : await autosaveLesen();
  if (!t) throw new Error("Keine automatische Sicherung vorhanden");
  const d = pruefen(t);
  await jetztSichern().catch((e) => console.warn("Sichern vor dem Laden", e));
  anwenden(d);
  anderesSpiel = true;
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
  anwenden(d);
  anderesSpiel = true;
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
  anderesSpiel = false;
}

/** Zurück zur eigenen Leitstelle (nach einem geladenen Spielstand). */
export function schliessen(): void {
  if (mp.aktiv) throw new Error("Bitte zuerst das Multiplayer-Spiel verlassen");
  store.leaveSession();
  sim.neu();
  anderesSpiel = true;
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
/** Im offenen Hauptmenü wird nicht gesichert: das Spiel ist verlassen und beim Verlassen schon gesichert */
let imMenue = false;
/** Die automatische Sicherung gehört zu einem anderen Spiel als dem laufenden – vor dem Ersetzen aufheben */
let anderesSpiel = true;
/** Sicherungen der Reihe nach schreiben */
let kette: Promise<void> = Promise.resolve();

/** Das Hauptmenü geht auf bzw. zu. Danach beginnt ein anderes Spiel, außer die Sicherung wird fortgesetzt. */
export function menueOffen(an: boolean): void {
  imMenue = an;
  if (an) anderesSpiel = true;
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

/** Die bisherige Sicherung als „Vorheriges Spiel“ aufheben. Es gibt nur eines; ein kaum begonnenes Spiel ersetzt es nicht. */
async function aufheben(): Promise<void> {
  const t = await autosaveRead();
  if (!t) return;
  const da = (await ordner.liste()).find((x) => x.datei === `${VORHERIGES}.leitwerk`);
  if (da && !gespielt(pruefen(t).state)) return;
  // von Hand unter diesem Namen gespeichert (nur dann steht ein Name in der Datei): nicht ersetzen
  if (da?.info?.name) await ordner.umbenennen(da.datei, `${VORHERIGES} (2)`);
  await ordner.schreiben(VORHERIGES, t, true);
}

function schreiben(json: string): Promise<void> {
  const erst = anderesSpiel;
  anderesSpiel = false;
  const p = kette.then(async () => {
    if (erst) await aufheben().catch((e) => console.warn("Vorheriges Spiel aufheben", e));
    await autosaveWrite(json);
    sicherungsZeit = Date.now();
  });
  kette = p.catch(() => undefined);
  return p;
}

/** Sofort automatisch sichern (z. B. vor einem Update) */
export async function jetztSichern(): Promise<void> {
  if (zuSichern()) await schreiben(JSON.stringify(erstellen()));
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
    const json = JSON.stringify(erstellen());
    // nur wenn sich etwas geändert hat (gespeichert-Zeit ausgenommen)
    const kern = json.replace(/"gespeichert":\d+,/, "");
    if (kern === letzteSicherung) return;
    letzteSicherung = kern;
    void schreiben(json).catch((e) => console.warn("Automatische Sicherung", e));
  }, 60_000);
}
