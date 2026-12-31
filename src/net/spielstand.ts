/**
 * Spielstände: das laufende Spiel (Simulation + Daten der Leitstelle) als Datei speichern
 * und wieder laden – allein oder im Multiplayer, von Host und Mitspielern gleichermaßen.
 * Dazu eine automatische Sicherung jede Minute. Bevor ein anderer Stand sie ersetzt, kommt die bisherige
 * als eigene Datei „Vorheriges Spiel – …“ in den Ordner der Spielstände (Näheres bei aufheben()).
 */
import { emptyPersisted, type Persisted } from "../data/model";
import { datenLesbar, store } from "../data/store";
import { autosaveRead, autosaveWrite, saveTextFile } from "../platform";
import { sim, type SimState } from "../sim/engine";
import type { KtAuftrag } from "../sim/kt";
import { toast } from "../ui/dom";
import { mp } from "./mehrspieler";
import { WETTER_LABEL, lageVon } from "../sim/weather";
import * as ordner from "./spielstandOrdner";
import type { SpielstandInfo } from "./spielstandOrdner";

const FORMAT = "leitwerk-spielstand";
const BESCHAEDIGT = "Der Spielstand ist beschädigt und lässt sich nicht laden. Dein bisheriges Spiel und deine eigenen Daten sind unverändert.";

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
  /** nur automatische Sicherung: Die Leitstelle dieses Spielstands wurde geändert (das steht sonst nirgends) */
  geaendert?: boolean;
}

/** Zu welchem Spiel gehört der Stand? Ältere Spielstände haben noch keine Kennung. */
const kennung = (d: Spielstand): string => d.state.spielId ?? `alt-${d.gespeichert}`;

/** Was die Spieler in einem Stand getan haben (alarmiert zählt auch ohne Zähler – ältere Spielstände haben noch keinen) */
interface Taten {
  zahl: Record<string, number>;
  alarme: string[];
}
function taten(st: SimState): Taten {
  const aus = (id: string, p: { zeit: number; text: string }[]) => p.filter((x) => / (alarmiert$|(zugeteilt|vorgemerkt)( \(|$))/.test(x.text)).map((x) => `${id}|${x.zeit}|${x.text}`);
  return {
    zahl: { ...st.taten },
    alarme: [...st.einsaetze.filter((e) => !e.fremd), ...(st.kt ?? [])].flatMap((x) => aus(x.id, x.protokoll)),
  };
}
/** Steckt in a etwas, das es in b nicht gibt? */
function mehrGetan(a: Taten, b: Taten): boolean {
  const da = new Set(b.alarme);
  return Object.entries(a.zahl).some(([z, n]) => n > (b.zahl[z] ?? 0)) || a.alarme.some((x) => !da.has(x));
}

/** Der zuletzt geladene Spielstand, so wie er beim Laden aussah. ausDatei: aus dem Ordner der Spielstände */
let geladen: { spiel?: string; leitstelle: string; geaendert: boolean; ausDatei: boolean; taten: Taten } | null = null;

function geladenMerken(ausDatei: boolean, geaendert = false): void {
  geladen = { spiel: sim.state.spielId, leitstelle: JSON.stringify(store.snapshot()), geaendert, ausDatei, taten: taten(sim.state) };
}

/** Seit dem Laden hat noch niemand etwas getan (nur angesehen) */
const unberuehrt = (): boolean => !!geladen && geladen.spiel === sim.state.spielId && !mehrGetan(taten(sim.state), geladen.taten);

/** Wurde im Spiel etwas an der Leitstelle des Spielstands geändert? Im Zweifel (als Host übernommen) ja */
function leitstelleGeaendert(): boolean {
  if (!store.inSession || mp.status.rolle === "client") return false;
  return !geladen || geladen.spiel !== sim.state.spielId || geladen.geaendert || JSON.stringify(store.snapshot()) !== geladen.leitstelle;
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
      spiel: st.spielId,
    },
    gespeichert: jetzt,
    simZeit: sim.state.zeit,
    state: sim.state,
    store: store.snapshot(),
    multiplayer: mp.aktiv ? { code: mp.status.code, spieler: mp.spieler.map((s) => s.name) } : null,
    geaendert: (!name && leitstelleGeaendert()) || undefined,
  };
}

/** Text einer Datei als Spielstand lesen; wirft mit einem Satz für den Spieler, wenn es keiner ist oder er beschädigt ist */
export function pruefen(text: string): Spielstand {
  let d: Spielstand;
  try {
    d = JSON.parse(text) as Spielstand;
  } catch {
    throw new Error("Die Datei ist kein LeitWerk-Spielstand");
  }
  if (d?.format !== FORMAT) throw new Error("Die Datei ist kein LeitWerk-Spielstand");
  const { state: st, store: daten } = d;
  const heil = !!st && Array.isArray(st.einsaetze) && !!st.fahrzeuge && typeof st.fahrzeuge === "object" && (st.kt === undefined || Array.isArray(st.kt)) && !!daten?.eigene && datenLesbar(daten);
  if (!heil) throw new Error(BESCHAEDIGT);
  // ältere Spielstände: Arten, die es damals noch nicht gab
  const leer = emptyPersisted();
  if (Object.keys(leer.eigene).some((k) => !(k in daten.eigene))) daten.eigene = { ...leer.eigene, ...daten.eigene };
  daten.ausgeblendet ??= [];
  return d;
}

/** ausDatei: aus dem Ordner der Spielstände, sonst die automatische Sicherung */
function anwenden(d: Spielstand, ausDatei: boolean): void {
  if (mp.status.rolle === "client") throw new Error("Als Mitspieler kann kein Spielstand geladen werden – zuerst das Spiel verlassen");
  const vorher = store.inSession ? store.snapshot() : null;
  const spiel = sim.state;
  d.state.spielId = kennung(d);
  try {
    store.enterSession(d.store);
    void store.settings;
    store.effective();
    sim.ladeZustand(d.state);
  } catch (e) {
    console.error("Spielstand laden", e);
    // Spielstand kaputt: keine fremden Daten und kein halbes Spiel zurücklassen
    sim.state = spiel;
    if (vorher) store.enterSession(vorher);
    else store.leaveSession();
    sim.notify();
    throw new Error(BESCHAEDIGT);
  }
  // eine Datei hat ihre Änderung schon, da zählt erst eine neue
  geladenMerken(ausDatei, !ausDatei && !!d.geaendert);
  if (mp.status.rolle === "host") mp.neuSynchronisieren();
}

/** Zeitpunkt für einen Dateinamen: „30.12.2026 14.05 Uhr“ */
function zeitText(zeit: number): string {
  const d = new Date(zeit);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()} ${p(d.getHours())}.${p(d.getMinutes())} Uhr`;
}

/** Vorschlag für den Namen: Funkgruppe und Spielzeit */
export const standardName = (): string => `${store.settings.funkgruppe ?? "NÖ-03"} – ${zeitText(sim.state.zeit)}`;

/** Im Spielstand-Ordner speichern; gibt den Dateinamen zurück */
export async function speichernAls(name: string, ersetzen = false): Promise<string> {
  const n = name.trim() || standardName();
  const datei = await ordner.schreiben(n, JSON.stringify(erstellen(n)), ersetzen);
  // geänderte Leitstelle ist damit gespeichert
  if (leitstelleGeaendert()) geladenMerken(true);
  return datei;
}

/** Spielstand aus dem Ordner laden */
export async function ladenDatei(datei: string): Promise<Spielstand> {
  benutzt = datei;
  const d = pruefen(await ordner.lesen(datei));
  anwenden(d, true);
  return d;
}

/**
 * Mitten im Spiel einen Spielstand laden ("" = automatische Sicherung): zuerst lesen, dann das laufende Spiel sichern.
 * Geht das Sichern nicht, wird nicht geladen, sonst wäre das laufende Spiel weg.
 */
export async function wechselnZu(datei: string): Promise<void> {
  const t = datei ? await ordner.lesen(datei) : await autosaveLesen();
  if (!t) throw new Error("Keine automatische Sicherung vorhanden");
  const d = pruefen(t);
  benutzt = datei;
  await jetztSichern();
  anwenden(d, !!datei);
}

/** Eine Datei aus dem Ordner woanders hin speichern (z. B. zum Weitergeben) */
export async function exportieren(datei: string): Promise<string | null> {
  return saveTextFile(datei, await ordner.lesen(datei), { name: "LeitWerk-Spielstand", extensions: ["leitwerk"] });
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
  anwenden(pruefen(t), false);
  // die Sicherung geht nahtlos weiter
  gesichert = { spiel: sim.state.spielId, state: sim.state };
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

/** So viele selbst angelegte Dateien „Vorheriges Spiel – …“ bleiben */
const BEHALTEN = 10;
/** Datei, die gerade geladen ist oder wird: Sie bleibt, auch wenn sie zu den ältesten gehört */
let benutzt = "";
/** Im offenen Hauptmenü wird nicht gesichert: das Spiel ist verlassen und beim Verlassen schon gesichert */
let imMenue = false;
/**
 * Stand, zu dem die automatische Sicherung gehört: Nur dieser darf sie einfach überschreiben. Auch im selben Spiel kann ein
 * anderer Stand kommen (geladen, vom Host nach einem Wechsel) – dann ist state ein anderes Objekt.
 */
let gesichert: { spiel?: string; state: SimState } | null = null;
const schonGesichert = (state = sim.state, spiel = sim.state.spielId): boolean => gesichert?.state === state && gesichert.spiel === spiel;
/** Inhalt der letzten Sicherung ohne Speicherzeiten: In der Pause ändert sich nichts, dann wird auch nicht geschrieben */
let letzterInhalt = "";
const ohneZeit = (json: string): string => json.replace(/"gespeichert":\d+,?/g, "");
/** Sicherungen der Reihe nach schreiben */
let kette: Promise<void> = Promise.resolve();

/** Das Hauptmenü geht auf bzw. zu. */
export function menueOffen(an: boolean): void {
  imMenue = an;
  if (!an) return;
  geladen = null;
  benutzt = "";
}

/** Ein Spielstand aus dem Ordner, nur angesehen: Er steht unverändert in seiner Datei, die Sicherung bleibt beim zuletzt gespielten Spiel */
export const nurAngesehen = (): boolean => !!geladen?.ausDatei && !mp.aktiv && !schonGesichert() && unberuehrt() && !leitstelleGeaendert();

/**
 * Gibt es etwas zu sichern? Ein geladener Spielstand immer (darin geänderte Einstellungen stehen sonst nirgends).
 * Testmodus für Piloten: nichts sichern (sonst wäre das eigentliche Spiel überschrieben).
 */
const zuSichern = (): boolean => !imMenue && !sim.pilotTest && !nurAngesehen() && (anzahl(sim.state) > 0 || (store.inSession && mp.status.rolle !== "client"));

async function autosaveLesen(): Promise<string | null> {
  await kette;
  return autosaveRead();
}

/** Gibt es Einsätze und Aufträge nur in a, oder sind sie nur dort fertig? */
function nurIn(a: SimState, b: SimState): boolean {
  const ids = (st: SimState) => [
    ...st.einsaetze.filter((e) => !e.fremd).flatMap((e) => (e.zustand === "abgeschlossen" ? [e.id, `${e.id} fertig`] : [e.id])),
    ...(st.kt ?? []).filter(zaehlt).flatMap((k) => (k.status === "erledigt" ? [k.id, `${k.id} fertig`] : [k.id])),
  ];
  const da = new Set(ids(b));
  return ids(a).some((id) => !da.has(id));
}

/** Steckt alles aus a auch in b? leitstelle: Auch die Leitstelle muss dieselbe sein */
const stecktIn = (a: Spielstand, b: Spielstand, leitstelle = true): boolean =>
  kennung(a) === kennung(b) && (!leitstelle || JSON.stringify(a.store) === JSON.stringify(b.store)) && !mehrGetan(taten(a.state), taten(b.state)) && !nurIn(a.state, b.state);

/** Geht mit der alten Sicherung sicher nichts verloren, wenn die neue sie ersetzt? Im Zweifel nein */
function entbehrlich(alt: Spielstand, neu: Spielstand): boolean {
  const st = alt.state;
  // ohne eigene Kennung: aus einer älteren Version, die noch nicht mitgezählt hat, was getan wurde
  const gezaehlt = !!st.spielId && !st.spielId.startsWith("alt-");
  if (gezaehlt && !alt.geaendert && !gespielt(st) && !mehrGetan(taten(st), { zahl: {}, alarme: [] })) return true;
  return stecktIn(alt, neu, !!alt.geaendert);
}

/**
 * Bevor ein anderer Stand die Sicherung ersetzt, kommt die bisherige als eigene Datei in die Liste. Es wird nicht entschieden,
 * welcher Stand wichtiger ist. Steckt sie schon in einer Datei, kommt keine zweite dazu.
 * Damit die Liste nicht wächst, gehen selbst angelegte Dateien weg, die ganz in der neuen stecken. Sind es dann noch zu viele,
 * zuerst die, von denen es einen neueren Stand desselben Spiels gibt (nur die Leitstelle ist anders), dann die ältesten. Man
 * erkennt sie am Feld „abgelegt“ mit ihrem Namen: Von Hand gespeicherte haben es nicht, bei umbenannten passt es nicht mehr.
 */
async function aufheben(neu: string): Promise<void> {
  const t = await autosaveRead();
  if (!t) return;
  let alt: Spielstand;
  try {
    alt = pruefen(t);
    if (entbehrlich(alt, pruefen(neu))) return;
  } catch (e) {
    console.warn("Bisherige Sicherung ist beschädigt", e);
    await ordner
      .schreiben(`Beschädigte Sicherung – ${zeitText(Date.now())}`, t)
      .then(() => toast("Die letzte automatische Sicherung war beschädigt. Sie liegt als „Beschädigte Sicherung …“ bei deinen Spielständen, von jetzt an wird neu gesichert.", "error"))
      .catch((x) => console.warn("Beschädigte Sicherung aufheben", x));
    return;
  }
  const dateien = await ordner.liste();
  const ueberholt = new Set<string>();
  for (const x of dateien.filter((d) => d.info?.spiel === kennung(alt))) {
    try {
      const d = pruefen(await ordner.lesen(x.datei));
      if (stecktIn(alt, d)) return;
      if (stecktIn(d, alt)) ueberholt.add(x.datei);
    } catch (e) {
      console.warn("Spielstand vergleichen", x.datei, e); // unlesbar: bleibt liegen und zählt nicht
    }
  }
  const name = `Vorheriges Spiel – ${zeitText(alt.gespeichert)}`;
  let abgelegt = name;
  for (let i = 2; dateien.some((x) => x.datei === `${abgelegt}.leitwerk`); i++) abgelegt = `${name} (${i})`;
  const info: SpielstandInfo = { ...alt.info, gespeichert: alt.gespeichert, spiel: kennung(alt), abgelegt };
  // die Infos müssen vorne in der Datei stehen
  await ordner.schreiben(abgelegt, JSON.stringify(Object.assign({ format: FORMAT, version: 1, info }, alt, { info })));
  const eigene = dateien.filter((x) => x.info?.abgelegt && `${x.info.abgelegt}.leitwerk` === x.datei);
  const bleiben = eigene.filter((x) => !ueberholt.has(x.datei));
  const weg = eigene.filter((x) => ueberholt.has(x.datei));
  const zuViel = bleiben.length - (BEHALTEN - 1);
  if (zuViel > 0) {
    // neueste zuerst: Gibt es von diesem Spiel schon einen neueren Stand, in dem alles steckt?
    const aeltere = new Set<string>();
    const neuere = [alt];
    for (const x of bleiben) {
      const d = await ordner.lesen(x.datei).then(pruefen).catch(() => null);
      if (!d) continue;
      if (neuere.some((n) => stecktIn(d, n, false))) aeltere.add(x.datei);
      neuere.push(d);
    }
    weg.push(...[...bleiben.filter((x) => !aeltere.has(x.datei)), ...bleiben.filter((x) => aeltere.has(x.datei))].slice(-zuViel));
  }
  for (const x of weg) if (x.datei !== benutzt) await ordner.loeschen(x.datei).catch((e) => console.warn("Älteres Spiel löschen", e));
}

function schreiben(json: string): Promise<void> {
  const state = sim.state;
  const spiel = state.spielId;
  const p = kette.then(async () => {
    if (!schonGesichert(state, spiel))
      await aufheben(json).catch((e) => {
        console.warn("Vorheriges Spiel aufheben", e);
        throw new Error("Dein vorheriges Spiel lässt sich nicht im Ordner der Spielstände ablegen. Damit es nicht verloren geht, wird das laufende Spiel nicht automatisch gesichert. Prüfe, ob auf der Festplatte noch Platz ist und LeitWerk auf „Dokumente“ zugreifen darf.");
      });
    await autosaveWrite(json);
    gesichert = { spiel, state };
    letzterInhalt = ohneZeit(json);
    sicherungsZeit = Date.now();
  });
  kette = p.catch(() => undefined);
  return p;
}

/** Sofort automatisch sichern (z. B. vor einem Update oder dem Hauptmenü) */
export async function jetztSichern(): Promise<void> {
  if (zuSichern()) await schreiben(JSON.stringify(erstellen()));
}

/** Zeitpunkt der letzten automatischen Sicherung in diesem Programmlauf (0 = noch keine; für die Fußleiste) */
let sicherungsZeit = 0;
export function letzteAutosicherung(): number {
  return sicherungsZeit;
}

/** Jede Minute sichern, wenn sich etwas geändert hat */
export function autosaveStarten(): void {
  let gemeldet = false;
  window.setInterval(() => {
    if (!zuSichern()) return;
    const json = JSON.stringify(erstellen());
    if (schonGesichert() && ohneZeit(json) === letzterInhalt) return;
    schreiben(json).then(
      () => (gemeldet = false),
      (e) => {
        console.warn("Automatische Sicherung", e);
        // beim nächsten Mal wieder versuchen, aber nur einmal melden
        if (!gemeldet) toast(String((e as Error)?.message ?? e), "error");
        gemeldet = true;
      },
    );
  }, 60_000);
}
