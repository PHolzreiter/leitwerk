/**
 * Töne: mitgelieferte (Web Audio, ohne Dateien) und eigene Dateien (MP3/WAV, im Browser-Speicher IndexedDB).
 * Jedes Ereignis hat eine eigene Auswahl und Lautstärke (Einstellungen → Persönlich).
 */
import { istPilot } from "./pilot/modus";
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../platform";
import { letzteChatNr } from "../sim/engine";
import { pers } from "./ws/persoenlich";

export type SoundEreignis = "notruf" | "kt" | "anklopfen" | "funk" | "funkDringend" | "chat" | "warnung";

export const EREIGNIS_LABEL: Record<SoundEreignis, string> = {
  notruf: "Notruf klingelt",
  kt: "KT-Hotline klingelt",
  anklopfen: "Anklopfen (neuer Anruf, während du telefonierst)",
  funk: "Fahrzeug ruft (Funk)",
  funkDringend: "Dringender Funkruf",
  chat: "Neue Chat-Nachricht",
  warnung: "Warnung (verpasster Anruf, Nachforderung …)",
};

/** Klingeltöne wiederholen sich, kurze Töne nicht */
export const IST_KLINGELTON: Record<SoundEreignis, boolean> = { notruf: true, kt: true, anklopfen: false, funk: false, funkDringend: false, chat: false, warnung: false };

/** Anforderungen an eigene Dateien */
export const DATEI_REGELN = {
  klingel: { maxSek: 10, maxBytes: 1_000_000 },
  kurz: { maxSek: 2, maxBytes: 300_000 },
  /** Alarmtöne des Piloten (Melder) */
  alarm: { maxSek: 30, maxBytes: 5_000_000 },
  formate: ["audio/mpeg", "audio/mp3", "audio/wav", "audio/x-wav", "audio/wave", "audio/mp4", "audio/x-m4a", "audio/aac"],
};

interface Synth {
  name: string;
  freqs: number[];
  stoesse: number[];
  dauer: number;
  /** Lautstärke je Teilton bei der Standardeinstellung (Spitze = laut × Anzahl der Teiltöne, Klingeln rund 0,6) */
  laut: number;
  welle?: OscillatorType;
}

/** mitgelieferte Töne */
export const VORLAGEN: Record<string, Synth> = {
  buero: { name: "Bürotelefon (2 Stöße)", freqs: [440, 480], stoesse: [0, 0.5], dauer: 0.38, laut: 0.32 },
  tief: { name: "Tief und lang", freqs: [350, 420], stoesse: [0], dauer: 0.9, laut: 0.32 },
  digital: { name: "Digital", freqs: [1046, 1318], stoesse: [0, 0.18, 0.36, 0.6, 0.78, 0.96], dauer: 0.12, laut: 0.3, welle: "triangle" },
  sanft: { name: "Sanft", freqs: [523, 659, 784], stoesse: [0, 0.6], dauer: 0.5, laut: 0.21 },
  gong: { name: "Gong", freqs: [392, 494, 587], stoesse: [0], dauer: 1.3, laut: 0.21 },
  alarm: { name: "Alarm", freqs: [880], stoesse: [0, 0.25, 0.5, 0.75], dauer: 0.18, laut: 0.3, welle: "square" },
  piep: { name: "Funk-Piep (2 Töne)", freqs: [1200], stoesse: [0], dauer: 0.12, laut: 0.07, welle: "square" },
  doppelpiep: { name: "Doppelpiep hoch", freqs: [1500], stoesse: [0, 0.16], dauer: 0.1, laut: 0.08, welle: "square" },
  klick: { name: "Kurzer Klick", freqs: [1800], stoesse: [0], dauer: 0.04, laut: 0.09, welle: "triangle" },
  pling: { name: "Pling", freqs: [1318, 1760], stoesse: [0], dauer: 0.35, laut: 0.1 },
  anklopfen: { name: "Anklopfen (kurz, zweimal)", freqs: [425], stoesse: [0, 0.3], dauer: 0.16, laut: 0.28 },
  warnton: { name: "Warnton", freqs: [660, 520], stoesse: [0, 0.22], dauer: 0.2, laut: 0.15, welle: "sawtooth" },
};

/** Standard je Ereignis */
export const STANDARD_SOUND: Record<SoundEreignis, string> = {
  notruf: "vorlage:buero",
  kt: "vorlage:tief",
  anklopfen: "vorlage:anklopfen",
  funk: "vorlage:piep",
  funkDringend: "vorlage:doppelpiep",
  chat: "vorlage:pling",
  warnung: "vorlage:warnton",
};

const WIEDERHOLUNG: Record<SoundEreignis, number> = { notruf: 3000, kt: 4000, anklopfen: 7000, funk: 6000, funkDringend: 4000, chat: 0, warnung: 0 };

/** lauter wird kein Ton, auch nicht bei voller Lautstärke (1 = Übersteuern) */
const SPITZE = 0.9;
/** Anklopfen: nach dem ersten Mal leiser */
const WIEDER_LEISER = 0.6;

/** zuletzt gespielte Töne (für Tests) */
export const tonLog: { e: SoundEreignis; quelle: string; laut: number; zeit: number }[] = [];

let ctx: AudioContext | null = null;
let begrenzer: DynamicsCompressorNode | null = null;
function audio(): AudioContext {
  ctx ??= new AudioContext();
  return ctx;
}

/**
 * Audio erst benutzen, wenn es wirklich läuft. Sonst gehen Töne verloren oder kommen später alle auf einmal:
 * Solange es angehalten ist, steht seine Uhr. Läuft es nach einer Sekunde nicht, fällt dieser Ton aus.
 */
async function bereit(): Promise<AudioContext> {
  const c = audio();
  const laeuft = () => c.state === "running";
  if (!laeuft()) await Promise.race([c.resume().catch(() => undefined), new Promise((r) => setTimeout(r, 1000))]);
  if (!laeuft()) throw new Error("Der Ton ist noch gesperrt. Klicke einmal ins Fenster und probiere es noch einmal");
  return c;
}
// angehaltenes Audio beim nächsten Klick oder Tastendruck aufwecken (manche Browser erlauben es nur dann)
const wecken = () => {
  if (ctx && ctx.state !== "running") void ctx.resume().catch(() => undefined);
};
for (const a of ["pointerdown", "keydown"]) window.addEventListener(a, wecken, { capture: true, passive: true });

/** Ausgang für Töne im Fenster: klingeln zwei Töne zugleich, übersteuert nichts */
function ausgang(c: AudioContext): AudioNode {
  if (!begrenzer) {
    begrenzer = c.createDynamicsCompressor();
    begrenzer.threshold.value = -1;
    begrenzer.knee.value = 0;
    begrenzer.ratio.value = 20;
    begrenzer.attack.value = 0.002;
    begrenzer.release.value = 0.1;
    begrenzer.connect(c.destination);
  }
  return begrenzer;
}

/** Ton in einen Audio-Kontext zeichnen (live oder offline zum Rendern) */
function synthIn(c: BaseAudioContext, s: Synth, laut: number, aus: AudioNode = c.destination): void {
  const t0 = c.currentTime + 0.02;
  const gain = c.createGain();
  gain.gain.value = 0;
  gain.connect(aus);
  // Funk-Piep: zweiter, tieferer Ton (wie bisher)
  const folgen = s === VORLAGEN.piep ? [[0, 1200], [0.15, 900]] : null;
  const ziel = Math.min(s.laut * laut, SPITZE / (folgen ? 1 : s.freqs.length));
  for (const start of folgen ? folgen.map((x) => x[0]) : s.stoesse) {
    const freqs = folgen ? [folgen.find((x) => x[0] === start)![1]] : s.freqs;
    for (const f of freqs) {
      const o = c.createOscillator();
      o.type = s.welle ?? "sine";
      o.frequency.value = f;
      o.connect(gain);
      o.start(t0 + start);
      o.stop(t0 + start + s.dauer);
    }
    gain.gain.setValueAtTime(0, t0 + start);
    gain.gain.linearRampToValueAtTime(ziel, t0 + start + 0.015);
    gain.gain.setValueAtTime(ziel, t0 + start + Math.max(0.02, s.dauer - 0.04));
    gain.gain.linearRampToValueAtTime(0, t0 + start + s.dauer);
  }
}

async function synth(s: Synth, laut: number): Promise<void> {
  const geraet = nativGeraet();
  if (geraet !== null) {
    const b = await synthRendern(s, laut);
    return nativSpielen(b.getChannelData(0), 44100, geraet, 1);
  }
  const c = await bereit();
  synthIn(c, s, laut, ausgang(c));
}

/** Ton fertig berechnen (fürs gewählte Gerät und für Tests) */
export function synthRendern(s: Synth, laut: number): Promise<AudioBuffer> {
  const ende = Math.max(...(s === VORLAGEN.piep ? [0.15] : s.stoesse)) + s.dauer + 0.07;
  const oc = new OfflineAudioContext(1, Math.ceil(ende * 44100), 44100);
  synthIn(oc, s, laut);
  return oc.startRendering();
}

// ---------------------------------------------------------------- eigenes Ausgabegerät (Programm)

/** gewähltes Ausgabegerät für Töne – null = wie bisher über das Fenster */
function nativGeraet(): string | null {
  const g = pers().tonGeraet;
  return inTauri() && g ? g : null;
}

/** Mono-Audio über das Programm auf dem gewählten Gerät abspielen */
export async function nativSpielen(daten: Float32Array, rate: number, geraet: string, laut: number, id = ""): Promise<void> {
  const kopie = new Float32Array(daten);
  await invoke("ton_spielen", new Uint8Array(kopie.buffer), {
    headers: { "x-rate": String(Math.round(rate)), "x-geraet": encodeURIComponent(geraet), "x-laut": String(laut), "x-id": id },
  });
}

/** Selbst gebauten Klang auf dem gewählten Gerät abspielen. Lautstärke nach „Lautstärke der Töne“ */
export function klangSpielen(zeichnen: (c: BaseAudioContext, ziel: AudioNode) => void, dauer: number): void {
  const laut = Math.max(0, Math.min(1.6, pers().lautstaerke / 70));
  if (!laut) return;
  const bauen = (c: BaseAudioContext, v: number) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(c.createDynamicsCompressor()).connect(c.destination);
    zeichnen(c, g);
  };
  const geraet = nativGeraet();
  try {
    if (geraet === null) return void bereit().then((c) => bauen(c, 0.3 * laut)).catch((e) => console.warn("Ton", e));
    const oc = new OfflineAudioContext(1, Math.ceil(dauer * 44100), 44100);
    bauen(oc, 0.3);
    void oc.startRendering().then((b) => nativSpielen(b.getChannelData(0), 44100, geraet, laut)).catch((e) => console.warn("Ton", e));
  } catch {
    /* kein Ton möglich – egal */
  }
}

// ---------------------------------------------------------------- eigene Dateien (IndexedDB)

export interface EigeneDatei {
  id: string;
  name: string;
  typ: string;
  bytes: number;
  sek: number;
  daten: Blob;
  /** „alarm“ = Alarmton des Piloten (eigene Liste) */
  art?: "alarm";
}

const DB = "leitwerk-sounds";
function db(): Promise<IDBDatabase> {
  return new Promise((ok, fehler) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore("dateien", { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fehler(r.error);
  });
}

async function tx<T>(modus: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((ok, fehler) => {
    const r = fn(d.transaction("dateien", modus).objectStore("dateien"));
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fehler(r.error);
  });
}

let dateiCache: EigeneDatei[] | null = null;
export async function eigeneDateien(): Promise<EigeneDatei[]> {
  try {
    dateiCache ??= await tx("readonly", (s) => s.getAll() as IDBRequest<EigeneDatei[]>);
  } catch {
    dateiCache = [];
  }
  return dateiCache;
}

/** Datei prüfen und speichern; wirft einen verständlichen Fehler, wenn sie nicht passt */
export async function dateiHinzufuegen(f: File, fuer: "klingel" | "kurz" | "alarm"): Promise<EigeneDatei> {
  const regel = DATEI_REGELN[fuer];
  const endung = f.name.toLowerCase().split(".").pop() ?? "";
  const endungen = fuer === "alarm" ? ["mp3", "wav", "m4a", "aac"] : ["mp3", "wav"];
  if (!endungen.includes(endung) && !DATEI_REGELN.formate.includes(f.type)) throw new Error(`Falsches Format (${endung || f.type}) – erlaubt sind ${fuer === "alarm" ? "MP3, WAV und M4A" : "MP3 und WAV"}`);
  if (f.size > regel.maxBytes) throw new Error(`Zu groß: ${(f.size / 1_000_000).toFixed(2)} MB – erlaubt sind höchstens ${(regel.maxBytes / 1_000_000).toFixed(1)} MB`);
  let sek = 0;
  try {
    const buf = await audio().decodeAudioData(await f.arrayBuffer());
    sek = buf.duration;
  } catch {
    throw new Error("Die Datei lässt sich nicht abspielen (beschädigt oder kein MP3/WAV)");
  }
  if (sek > regel.maxSek + 0.05) throw new Error(`Zu lang: ${sek.toFixed(1)} s – erlaubt sind ${regel.maxSek} s`);
  const d: EigeneDatei = { id: `d${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, name: f.name, typ: f.type || `audio/${endung}`, bytes: f.size, sek, daten: f, ...(fuer === "alarm" ? { art: "alarm" as const } : {}) };
  await tx("readwrite", (s) => s.put(d));
  dateiCache = null;
  return d;
}

export async function dateiLoeschen(id: string): Promise<void> {
  await tx("readwrite", (s) => s.delete(id));
  dateiCache = null;
  puffer.delete(id);
}

export async function dateiUmbenennen(id: string, name: string): Promise<void> {
  const d = (await eigeneDateien()).find((x) => x.id === id);
  if (!d) return;
  await tx("readwrite", (s) => s.put({ ...d, name }));
  dateiCache = null;
}

const puffer = new Map<string, AudioBuffer>();
async function dateiSpielen(id: string, laut: number): Promise<void> {
  let b = puffer.get(id);
  if (!b) {
    const d = (await eigeneDateien()).find((x) => x.id === id);
    if (!d) throw new Error("Die Tondatei gibt es nicht mehr. Wähle einen anderen Ton");
    b = await audio().decodeAudioData(await d.daten.arrayBuffer());
    puffer.set(id, b);
  }
  // nie lauter, als es die lauteste Stelle der Datei ohne Übersteuern erlaubt
  let spitze = 0.001;
  for (let k = 0; k < b.numberOfChannels; k++) for (const x of b.getChannelData(k)) spitze = Math.max(spitze, Math.abs(x));
  const v = Math.min(1.5, laut * 0.8, SPITZE / spitze);
  const geraet = nativGeraet();
  if (geraet !== null) {
    // auf Mono mischen und über das Programm abspielen
    const mono = new Float32Array(b.length);
    for (let k = 0; k < b.numberOfChannels; k++) {
      const d = b.getChannelData(k);
      for (let i = 0; i < d.length; i++) mono[i] += d[i] / b.numberOfChannels;
    }
    return nativSpielen(mono, b.sampleRate, geraet, v);
  }
  const c = await bereit();
  const src = c.createBufferSource();
  const g = c.createGain();
  g.gain.value = v;
  src.buffer = b;
  src.connect(g);
  g.connect(ausgang(c));
  src.start();
}

// ---------------------------------------------------------------- abspielen

function einstellung(e: SoundEreignis): { quelle: string; laut: number } {
  const s = pers().sounds?.[e];
  return { quelle: s?.quelle ?? STANDARD_SOUND[e], laut: (s?.laut ?? 70) / 70 };
}

/** Ton für ein Ereignis einmal abspielen */
export function spielen(e: SoundEreignis, quelle?: string, lautProzent?: number): void {
  const s = einstellung(e);
  const q = quelle ?? s.quelle;
  const gesamt = Math.max(0, Math.min(1.6, pers().lautstaerke / 70));
  const laut = (lautProzent !== undefined ? lautProzent / 70 : s.laut) * gesamt;
  if (q === "aus" || laut <= 0) return;
  abspielen(e, q, laut).catch((f) => console.warn("Ton", f));
}

async function abspielen(e: SoundEreignis, q: string, laut: number): Promise<void> {
  tonLog.push({ e, quelle: q, laut, zeit: Date.now() });
  if (tonLog.length > 50) tonLog.shift();
  if (q.startsWith("datei:")) return dateiSpielen(q.slice(6), laut);
  return synth(VORLAGEN[q.replace(/^vorlage:/, "")] ?? VORLAGEN[STANDARD_SOUND[e].slice(8)], laut);
}

/** Probehören in den Einstellungen: wie spielen, sagt aber (als Fehler), warum nichts zu hören ist */
export async function probehoeren(e: SoundEreignis, quelle?: string, lautProzent?: number): Promise<void> {
  const s = einstellung(e);
  const q = quelle ?? s.quelle;
  const eigen = lautProzent !== undefined ? lautProzent / 70 : s.laut;
  if (q === "aus") throw new Error(`Der Ton „${EREIGNIS_LABEL[e]}“ ist auf „Aus“ gestellt`);
  if (pers().lautstaerke <= 0) throw new Error("Die Lautstärke der Töne steht auf 0 %. Dreh sie in den Einstellungen auf");
  if (eigen <= 0) throw new Error(`Die Lautstärke von „${EREIGNIS_LABEL[e]}“ steht auf 0 %`);
  try {
    await abspielen(e, q, eigen * Math.min(1.6, pers().lautstaerke / 70));
  } catch (f) {
    console.warn("Ton", f);
    throw new Error(`Der Ton lässt sich nicht abspielen: ${f instanceof Error ? f.message : String(f)}`);
  }
}

const timer = new Map<SoundEreignis, number>();
/** Wiederholender Ton an/aus (Klingeln, Funkruf) */
export function dauerton(e: SoundEreignis, an: boolean, verzoegerung = 0): void {
  const laeuft = timer.has(e);
  if (an && !laeuft) {
    const start = () => spielen(e);
    // Anklopfen stört sonst das Gespräch: wiederholt wird es leiser
    const wieder = e === "anklopfen" ? () => spielen(e, undefined, einstellung(e).laut * 70 * WIEDER_LEISER) : start;
    if (verzoegerung) window.setTimeout(() => timer.has(e) && start(), verzoegerung);
    else start();
    timer.set(e, window.setInterval(wieder, WIEDERHOLUNG[e] || 5000));
  } else if (!an && laeuft) {
    window.clearInterval(timer.get(e));
    timer.delete(e);
  }
}

/** Chat- und Warnungstöne: auf neue Nachrichten im Zustand achten */
export function soundBeobachterStarten(sim: {
  state: { chat?: { nr?: number; von: string }[]; funk: { id: number; art: string; von: string }[] };
  onChange(fn: () => void): () => void;
}, ichName: () => string): void {
  let chatN = letzteChatNr(sim.state.chat);
  let letzteWarnung = Math.max(0, ...sim.state.funk.map((f) => f.id));
  let zuletzt = 0;
  sim.onChange(() => {
    const chat = sim.state.chat ?? [];
    const n = letzteChatNr(chat);
    if (n > chatN) {
      const neu = chat.slice(-(n - chatN));
      if (neu.some((m) => m.von !== ichName())) spielen("chat");
    }
    chatN = n;
    const w = sim.state.funk.filter((f) => f.art === "warnung" && f.id > letzteWarnung);
    // Piloten-Interface: keine Warnungen der Leitstelle
    if (w.length && istPilot()) letzteWarnung = Math.max(...w.map((f) => f.id));
    else if (w.length) {
      letzteWarnung = Math.max(...w.map((f) => f.id));
      const jetzt = Date.now();
      if (jetzt - zuletzt > 4000 && w.some((f) => f.von !== "Wetterdienst")) {
        zuletzt = jetzt;
        spielen("warnung");
      }
    }
  });
}
