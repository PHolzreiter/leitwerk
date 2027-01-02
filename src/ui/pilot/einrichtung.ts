/**
 * Einrichtung: was LeitWerk in MSFS 2024 und X-Plane 12 einbaut – an einer Stelle, mit klarem Stand je Teil.
 *
 * Eigene Teile (EFB-App, X-Plane-Plugin) baut LeitWerk beim Start von selbst ein und hält sie aktuell.
 * Änderungen an fremden Flugzeugen (HPG H145: App im Tablet; Rotorsim EC135) macht der Spieler einmal per Knopf,
 * danach hält LeitWerk sie aktuell. Mission und Web-Link der H145 legt LeitWerk von selbst an (wie bisher).
 * Zu sehen in „Mein Hangar“ (hangar.ts): Einstellungen, Einführung für Piloten, Sprung aus Hauptmenü und Pilotenansicht.
 */
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../../platform";
import { toast } from "../dom";
import { beiVerbindung, communityWaehlen, dllWaehlen, ec135, ec135Cockpit, flugsim, gtn, gtnSuchen, msfsWegSetzen, vorgabe, vorgabeSetzen, xplanePluginEntfernen, xplanePluginPruefen, xpPlugin, type Ec135Flugzeug } from "./flugsim";
import { efbPort, efbStarten, tabletApp, tabletAppSetzen, tabletLinkPruefen } from "./handy";
import { hpgEinrichten } from "./hpg";
import { neustartListe, neustartMerken, neustartOffen, neustartPruefen, neustartVergessen, prozesse } from "./neustart";

export type Zustand = "ok" | "update" | "fehlt" | "optional" | "unnoetig" | "neustart" | "fehler" | "pruefe";

export interface Aktion {
  t: string;
  klick: () => unknown;
  prim?: boolean;
  /** baut etwas aus bzw. wählt es ab – nie das, was „Einbauen“ oder „Alles einrichten“ auslöst */
  nein?: boolean;
}

export interface Eintrag {
  id: string;
  titel: string;
  zustand: Zustand;
  text: string;
  /** Hinweis in kleinerer Schrift (z. B. Anleitung) */
  hinw?: string;
  aktionen: Aktion[];
  /** eigenes Wort für den Stand */
  wort?: string;
  /** EC135: ein Hubschrauber (eingerückt, mit Auswahl) */
  wahl?: { an: boolean; umschalten: () => unknown };
  unter?: boolean;
}

export interface Gruppe {
  id: "msfs" | "xplane";
  titel: string;
  /** Simulator gefunden? sonst ist die ganze Gruppe „nicht nötig“ */
  da: boolean;
  eintraege: Eintrag[];
}

interface EfbStand { community: string | null; installiert: string | null; mitgeliefert: string; fremd: boolean; geaendert: boolean; fehler: string }
interface H145Stand { h145: boolean; mission: boolean; link: boolean; app: boolean; app_aktuell: boolean }

const st = {
  geprueft: false,
  laeuft: false,
  /** Teile, bei denen das Einbauen versucht wurde und nicht geklappt hat */
  gescheitert: new Set<string>(),
  efb: null as EfbStand | null,
  h145: null as H145Stand | null,
  dll: undefined as string | null | undefined,
  fehler: {} as Record<string, string>,
};

const hoerer = new Set<() => void>();
/** Bei jeder Änderung des Stands (zum Neuzeichnen) */
export function einrichtungBeobachten(f: () => void): () => void {
  hoerer.add(f);
  return () => hoerer.delete(f);
}
export function melden(): void {
  for (const f of hoerer) {
    try {
      f();
    } catch (e) {
      console.warn("Einrichtung", e);
    }
  }
}

beiVerbindung(() => melden());

export const einrichtungStand = (): { geprueft: boolean; laeuft: boolean; h145: boolean } => ({ h145: !!st.h145?.h145, geprueft: st.geprueft, laeuft: st.laeuft || ec135.laeuft });

const fehlerText = (e: unknown) => String((e as Error)?.message ?? e);

async function efbLesen(aktion: "pruefen" | "einbauen" | "entfernen"): Promise<void> {
  try {
    const s = await invoke<EfbStand>("efb_app", { community: vorgabe().community ?? null, aktion });
    st.efb = s;
    if (aktion === "entfernen") neustartVergessen("efb");
    else if (s.geaendert) neustartMerken("efb");
    if (s.fehler && aktion !== "pruefen") toast(s.fehler, "error");
    else if (s.geaendert) toast(aktion === "entfernen" ? "MSFS: EFB-App „LeitWerk“ entfernt – ab dem nächsten Start von MSFS" : `MSFS: EFB-App „LeitWerk“ ${s.installiert} eingebaut – wirkt nach dem nächsten Start von MSFS`);
  } catch (e) {
    st.fehler.efb = fehlerText(e);
  }
}

async function h145Lesen(): Promise<void> {
  if (!efbPort) {
    st.h145 = null;
    return;
  }
  try {
    st.h145 = await invoke<H145Stand>("hpg_tablet_stand", { community: vorgabe().community ?? null, port: efbPort });
  } catch (e) {
    st.fehler.h145 = fehlerText(e);
  }
}

/** Alles nachsehen (ohne etwas zu ändern – außer dem X-Plane-Plugin, das LeitWerk selbst aktuell hält) */
export async function einrichtungPruefen(): Promise<void> {
  if (!inTauri()) {
    st.geprueft = true;
    melden();
    return;
  }
  st.fehler = {};
  await efbStarten();
  await Promise.all([
    gtnSuchen(),
    efbLesen("pruefen"),
    h145Lesen(),
    invoke<string | null>("msfs_dll_suchen", { gewaehlt: vorgabe().dll ?? null }).then(
      (d) => void (st.dll = d),
      () => void (st.dll = null),
    ),
    xplanePluginPruefen(false),
    ec135Cockpit("pruefen"),
  ]);
  await neustartPruefen();
  st.geprueft = true;
  melden();
}

/** Solange etwas auf einen Neustart wartet oder die Verbindung fehlt: alle 20 s nachsehen, ob der Simulator läuft */
let takt = 0;
function takten(): void {
  if (takt || !inTauri()) return;
  takt = window.setInterval(() => {
    if (neustartOffen() || verbindungFehlt()) void neustartPruefen().then((neu) => void (neu && melden()));
  }, 20_000);
}

/** LeitWerk sucht MSFS, hat aber keine Verbindung */
const verbindungFehlt = (): boolean => flugsim.gesucht && flugsim.ms.zustand !== "aus" && !flugsim.ms.weg;
/**
 * MSFS läuft, die Verbindung kommt aber nicht zustande. MSFS braucht zum Laden ein paar Minuten, und beim Beenden
 * läuft es nach dem Abreißen noch kurz weiter – beides ist kein Fehler. Nach „Neu verbinden“ dauert es auch einen Moment.
 */
export const verbindungKaputt = (): boolean => verbindungFehlt() && typeof prozesse.msfs === "number" && Date.now() - prozesse.msfs > 180_000 && Date.now() - flugsim.msWegUm > 45_000;

/** Das hält LeitWerk selbst aktuell. Ist es nach einem Versuch noch offen, hat es nicht geklappt */
const vonSelbst = (e: Eintrag): boolean => OFFEN.includes(e.zustand) && (["efb", "h145mission", "h145link", "h145app", "xpplugin"].includes(e.id) || (!!e.unter && !!e.wahl?.an && e.zustand === "update"));
/** Nach einem Versuch merken, was noch offen ist (für die bleibenden Hinweise). Ohne Angabe wurde alles versucht */
export function gescheitertSetzen(versucht?: ReadonlySet<string>): void {
  const offen = einrichtungGruppen().flatMap((g) => (g.da ? g.eintraege.filter(vonSelbst).map((e) => e.id) : []));
  const alt = versucht ? [...st.gescheitert].filter((id) => !versucht.has(id)) : [];
  st.gescheitert = new Set([...alt, ...offen.filter((id) => !versucht || versucht.has(id))]);
}

/** Ist dieser Hubschrauber für LeitWerk gewählt? (ohne eigene Wahl: die drei vorgeschlagenen) */
export function ec135Gewaehlt(f: Ec135Flugzeug): boolean {
  const w = vorgabe().ec135Wahl ?? {};
  return w[f.ordner] ?? f.vorschlag;
}

function ec135Wahl(f: Ec135Flugzeug, an: boolean): void {
  vorgabeSetzen({ ec135Wahl: { ...(vorgabe().ec135Wahl ?? {}), [f.ordner]: an } });
}

/**
 * Beim Start von LeitWerk (still): eigene Teile einbauen und aktuell halten, schon Eingebautes in fremden Flugzeugen
 * aktuell halten. Was der Spieler entfernt hat, bleibt draußen.
 */
export async function einrichtungAuto(): Promise<void> {
  if (!inTauri() || st.laeuft) return;
  st.laeuft = true;
  // der erste Start der EFB-App prüft Link und App der H145 schon selbst
  const h145Geprueft = !efbPort;
  try {
    await einrichtungPruefen();
    const v = vorgabe();
    const arbeit: Promise<unknown>[] = [];
    // EFB-App: nur wenn MSFS (Community-Ordner) da ist
    if (st.efb?.community && v.efbApp !== false && !st.efb.fremd && st.efb.installiert !== st.efb.mitgeliefert) arbeit.push(efbLesen("einbauen"));
    // X-Plane-Plugin
    if (xpPlugin.stand?.ordner && v.xpPlugin !== false && xpPlugin.stand.mitgeliefert && !xpPlugin.stand.aktuell) arbeit.push(xplanePluginPruefen(true));
    // H145: Mission anlegen (der Link kommt mit efbStarten), App aktuell halten, wenn eingebaut
    if (st.h145?.h145 && !st.h145.mission) arbeit.push(hpgEinrichten().then(() => neustartMerken("h145mission")));
    // H145 installiert oder aktualisiert, während LeitWerk offen ist: Link und App fehlen
    if (st.h145?.h145 && !h145Geprueft && (!st.h145.link || (v.tabletApp && !st.h145.app))) arbeit.push(tabletLinkPruefen());
    else if (st.h145?.h145 && v.tabletApp && !st.h145.app_aktuell) arbeit.push(tabletAppSetzen(true, null, true));
    await Promise.all(arbeit);
    // EC135: eingebaute, gewählte Hubschrauber auf den Stand dieser Version bringen (nacheinander)
    for (const f of ec135.stand?.flugzeuge ?? []) {
      if (f.zustand !== "original" && !f.aktuell && ec135Gewaehlt(f)) {
        await ec135Cockpit("aktualisieren", f.ordner);
        neustartMerken(`ec135:${f.ordner}`, "xplane");
      }
    }
    await Promise.all([h145Lesen(), neustartPruefen()]);
    gescheitertSetzen();
  } catch (e) {
    console.warn("Einrichtung", e);
  } finally {
    st.laeuft = false;
    takten();
    melden();
  }
}

// ------------------------------------------------------------------ Liste

const SIMCONNECT_HILFE =
  "Die Datei kommt mit dem kostenlosen MSFS-SDK. In MSFS 2024: Optionen › Allgemein › Entwickler › Developer Mode ein, dann oben Help › SDK Installer. " +
  "Danach findet LeitWerk sie selbst. Einfacher: Stell die Verbindung auf „Automatisch“.";

function msfsGruppe(): Gruppe {
  const v = vorgabe();
  const community = gtn.community ?? st.efb?.community ?? null;
  const e: Eintrag[] = [];
  e.push({
    id: "community",
    titel: "Community-Ordner",
    zustand: community ? "ok" : "unnoetig",
    text: community ?? "MSFS nicht gefunden – nur nötig, wenn du mit MSFS fliegst.",
    aktionen: [{ t: community ? "Anderen wählen …" : "Ordner wählen …", klick: () => communityWaehlen().then(() => einrichtungAuto()) }],
  });
  const windows = /Windows/i.test(navigator.userAgent);
  const nurDatei = v.weg === "datei";
  e.push({
    id: "simconnect",
    titel: "SimConnect-Datei von Microsoft",
    zustand: !windows ? "unnoetig" : st.dll ? "ok" : nurDatei ? "fehlt" : "optional",
    text: !windows ? "Nur unter Windows." : st.dll ? `Gefunden: ${st.dll}` : nurDatei ? "Nicht gefunden." : "Nicht gefunden. Du brauchst sie nicht, sie ist nur der zweite Weg.",
    hinw: windows && !st.dll && nurDatei ? SIMCONNECT_HILFE : undefined,
    aktionen: windows
      ? [
          ...(!st.dll && nurDatei ? [{ t: "Automatisch verbinden", prim: true, klick: () => msfsWegSetzen("auto") }] : []),
          { t: st.dll ? "Andere Datei …" : "Datei wählen …", klick: () => dllWaehlen().then(() => einrichtungPruefen()) },
        ]
      : [],
  });
  const efb = st.efb;
  const efbAus = v.efbApp === false;
  e.push({
    id: "efb",
    titel: "EFB-App „LeitWerk“ (Tablet in jedem Flugzeug)",
    zustand: !efb ? "pruefe" : efb.fremd && efbAus ? "optional" : efb.fremd || st.fehler.efb ? "fehler" : !efb.installiert ? (efbAus ? "optional" : "fehlt") : efb.installiert !== efb.mitgeliefert ? "update" : neustartOffen("efb") ? "neustart" : "ok",
    text: !efb
      ? "…"
      : efb.fremd
        ? "Ein fremdes Paket „leitwerk-efb-pilot“ liegt im Community-Ordner – LeitWerk lässt es in Ruhe."
        : st.fehler.efb || efb.fehler ||
          (!efb.installiert
            ? efbAus ? "Entfernt – LeitWerk baut sie nicht mehr von selbst ein." : "Noch nicht eingebaut."
            : efb.installiert !== efb.mitgeliefert
              ? `Version ${efb.installiert} eingebaut, ${efb.mitgeliefert} ist dabei.`
              : `Version ${efb.installiert} · Wetter und Uhrzeit von LeitWerk, Einsatz-App im EFB.${neustartOffen("efb") ? " Wirkt nach dem nächsten Start von MSFS." : ""}`),
    aktionen: efb?.fremd
      ? efbAus ? [] : [{ t: "Nicht einbauen", nein: true, klick: () => vorgabeSetzen({ efbApp: false }) }]
      : [
          ...(!efb?.installiert || efb.installiert !== efb.mitgeliefert
            ? [{ t: efb?.installiert ? "Aktualisieren" : "Einbauen", prim: true, klick: async () => (vorgabeSetzen({ efbApp: true }), await efbLesen("einbauen")) }]
            : []),
          ...(!efb?.installiert && !efbAus ? [{ t: "Nicht einbauen", nein: true, klick: () => vorgabeSetzen({ efbApp: false }) }] : []),
          ...(efb?.installiert ? [{ t: "Entfernen", nein: true, klick: async () => (vorgabeSetzen({ efbApp: false }), await efbLesen("entfernen")) }] : []),
        ],
  });
  const h = st.h145;
  if (!h?.h145) {
    e.push({ id: "h145", titel: "HPG H145", zustand: "unnoetig", text: efbPort ? "Nicht installiert – nur für die H145 nötig." : "…", aktionen: [] });
  } else {
    e.push({
      id: "h145mission",
      titel: "H145: Mission „LeitWerk Leitstelle“",
      zustand: h.mission ? (neustartOffen("h145mission") ? "neustart" : "ok") : "fehlt",
      text: h.mission ? "Im Tablet: Missions › Library › „LeitWerk Leitstelle“ (nach dem Anlegen einmal REFRESH)." : "Noch nicht angelegt.",
      aktionen: [{ t: h.mission ? "Index neu bauen" : "Anlegen", prim: !h.mission, klick: async () => (await hpgEinrichten(), neustartMerken("h145mission")) }],
    });
    e.push({
      id: "h145link",
      titel: "H145: Link im Web-Browser des Tablets",
      zustand: h.link ? (neustartOffen("h145link") ? "neustart" : "ok") : "fehlt",
      text: h.link ? "„LeitWerk“ in der Web-Browser-App des Tablets." : "Wird mit dem nächsten Prüfen eingetragen (wirkt nach dem Start von MSFS).",
      aktionen: h.link ? [] : [{ t: "Eintragen", prim: true, klick: () => tabletLinkPruefen() }],
    });
    const an = !!v.tabletApp;
    e.push({
      id: "h145app",
      titel: "H145: App „LeitWerk“ im Tablet",
      zustand: !an ? "optional" : tabletApp.fehler ? "fehler" : !h.app || !h.app_aktuell ? "update" : neustartOffen("h145app") ? "neustart" : "ok",
      text: !an
        ? "Optional: eigenes Symbol „LeitWerk“ auf dem Startbildschirm des Tablets (ändert zwei Dateien der H145, Sicherung bleibt)."
        : tabletApp.fehler
          ? tabletApp.fehler
        : !h.app
          ? "Gewählt, aber nicht (mehr) eingebaut – z. B. nach einem Update der H145."
          : !h.app_aktuell
            ? "Eingebaut, aber nicht auf dem Stand dieser LeitWerk-Version."
            : `Eingebaut.${neustartOffen("h145app") ? " Wirkt nach dem nächsten Start von MSFS." : ""}`,
      aktionen: an
        ? [
            ...(tabletApp.fehler || !h.app || !h.app_aktuell ? [{ t: "Aktualisieren", prim: true, klick: () => tabletAppSetzen(true, null, true) }] : []),
            { t: "Entfernen", nein: true, klick: () => tabletAppSetzen(false) },
          ]
        : [{ t: "Einbauen", prim: true, klick: () => tabletAppSetzen(true) }, ...(v.tabletApp === undefined ? [{ t: "Nicht einbauen", nein: true, klick: () => vorgabeSetzen({ tabletApp: false }) }] : [])],
    });
  }
  e.push({
    id: "gtn",
    titel: "PMS50 GTN750",
    zustand: gtn.paket ? "ok" : "unnoetig",
    text: gtn.paket ? "Flugplan liegt bei Alarm und nach der Zielwahl im GTN bereit – nichts einzubauen." : "Nicht installiert – optional.",
    aktionen: [],
  });
  return { id: "msfs", titel: "MSFS 2024", da: !!community, eintraege: e };
}

function xplaneGruppe(): Gruppe {
  const v = vorgabe();
  const pl = xpPlugin.stand;
  const da = !!pl?.ordner;
  const e: Eintrag[] = [];
  e.push({ id: "xplane", titel: "X-Plane 12", zustand: !pl ? "pruefe" : da ? "ok" : "unnoetig", text: !pl ? "…" : da ? pl.ordner! : "Nicht gefunden – nur nötig, wenn du mit X-Plane fliegst.", aktionen: [] });
  if (da) {
    const aus = v.xpPlugin === false;
    e.push({
      id: "xpplugin",
      titel: "Plugin „LeitWerk“ (Tablet, Cockpit, Wetter)",
      zustand: pl.fehler ? "fehler" : !pl.mitgeliefert ? "unnoetig" : pl.aktuell ? (neustartOffen("xpplugin") ? "neustart" : "ok") : aus ? "optional" : pl.vorhanden ? "update" : "fehlt",
      text: pl.fehler
        ? pl.fehler
        : !pl.mitgeliefert
          ? "In dieser LeitWerk-Version nicht dabei."
          : pl.aktuell
            ? `Eingebaut${pl.version ? ` (${pl.version})` : ""}.${neustartOffen("xpplugin") ? " Wirkt nach dem nächsten Start von X-Plane." : ""}`
            : aus
              ? "Entfernt – LeitWerk baut es nicht mehr von selbst ein."
              : "Noch nicht eingebaut bzw. nicht aktuell.",
      aktionen: !pl.mitgeliefert
        ? []
        : [
            ...(!pl.aktuell ? [{ t: "Einbauen", prim: true, klick: async () => (vorgabeSetzen({ xpPlugin: true }), await xplanePluginPruefen(true, true)) }] : []),
            ...(!pl.aktuell && !aus ? [{ t: "Nicht einbauen", nein: true, klick: () => vorgabeSetzen({ xpPlugin: false }) }] : []),
            ...(pl.aktuell ? [{ t: "Entfernen", nein: true, klick: () => xplanePluginEntfernen() }] : []),
          ],
    });
    const es = ec135.stand;
    const fl = es?.flugzeuge ?? [];
    e.push({
      id: "ec135",
      titel: "Rotorsim EC135: MFD, Klapp-Tablet, TETRA-Funkgerät",
      zustand: !es ? "pruefe" : !fl.length ? "unnoetig" : "optional",
      text: !es ? "…" : !fl.length ? "Keine EC135 in X-Plane/Aircraft gefunden." : "Hake an, welche Hubschrauber LeitWerk bekommen. Wirkt beim nächsten Laden des Hubschraubers; „Entfernen“ stellt die Originaldateien wieder her.",
      aktionen: [{ t: "Neu suchen", klick: () => ec135Cockpit("pruefen") }],
    });
    for (const f of fl) {
      const an = ec135Gewaehlt(f);
      const drin = f.zustand !== "original";
      const merken = () => neustartMerken(`ec135:${f.ordner}`, "xplane");
      const weg = () => neustartVergessen(`ec135:${f.ordner}`);
      const neu = neustartOffen(`ec135:${f.ordner}`);
      const z: Zustand = an ? (!drin ? "fehlt" : !f.aktuell ? "update" : neu ? "neustart" : "ok") : drin ? "update" : "unnoetig";
      e.push({
        id: `ec135:${f.ordner}`,
        unter: true,
        titel: f.name,
        zustand: z,
        text: an
          ? !drin
            ? "Gewählt, noch nicht eingebaut."
            : f.zustand === "veraendert"
              ? "Seit dem Einbau geändert (Update des Hubschraubers?) – wird neu umgebaut."
              : !f.aktuell
                ? "Eingebaut, aber nicht auf dem Stand dieser LeitWerk-Version."
                : `Eingebaut: ${f.teile.join(", ") || "–"}.${neu ? " Wirkt, sobald du den Hubschrauber neu lädst. Dieser Hinweis verschwindet, wenn X-Plane beendet wird." : ""}`
          : drin
            ? "Nicht gewählt, aber eingebaut – „Entfernen“ stellt das Original wieder her."
            : "Nicht gewählt.",
        hinw: f.hinweis || undefined,
        wahl: {
          an,
          umschalten: async () => {
            ec135Wahl(f, !an);
            if (!an && !drin) {
              await ec135Cockpit("einbauen", f.ordner);
              merken();
            } else if (an && drin) {
              await ec135Cockpit("entfernen", f.ordner);
              weg();
            }
          },
        },
        aktionen:
          an && drin && !f.aktuell
            ? [{ t: "Aktualisieren", prim: true, klick: async () => (await ec135Cockpit("aktualisieren", f.ordner), merken()) }, { t: "Entfernen", nein: true, klick: async () => (ec135Wahl(f, false), await ec135Cockpit("entfernen", f.ordner), weg()) }]
            : !an && drin
              ? [{ t: "Entfernen", nein: true, klick: async () => (await ec135Cockpit("entfernen", f.ordner), weg()) }]
              : an && !drin
                ? [{ t: "Einbauen", prim: true, klick: async () => (await ec135Cockpit("einbauen", f.ordner), merken()) }]
                : [],
      });
    }
  }
  return { id: "xplane", titel: "X-Plane 12", da, eintraege: e };
}

export function einrichtungGruppen(): Gruppe[] {
  return [msfsGruppe(), xplaneGruppe()];
}

export const OFFEN: Zustand[] = ["fehlt", "update", "fehler"];

export interface Hinweis { id: string; text: string; knopf: string }

/**
 * Was der Spieler merken soll, ohne danach zu suchen (Hauptmenü und Pilotenansicht). Die Hinweise bleiben stehen, bis es
 * erledigt ist, und verschwinden dann von selbst. Ist alles in Ordnung, ist die Liste leer.
 */
export function einrichtungHinweise(verbindung: boolean): Hinweis[] {
  const out: Hinweis[] = [];
  const merk = neustartListe();
  // neue Fahrzeug-Pakete hat der Spieler selbst eingebaut, das steht im Hangar und im Cockpit-Menü
  const ms = merk.filter((m) => m.sim === "msfs" && m.id !== "fahrzeuge");
  if (ms.length)
    out.push({ id: "msfs-neustart", knopf: "Ansehen", text: ms.some((m) => m.update) ? "Die H145 wurde aktualisiert. LeitWerk ist wieder eingebaut, starte MSFS einmal neu." : "LeitWerk wurde in MSFS erneuert. Starte MSFS einmal neu, damit es wirkt." });
  // EC135: Hubschrauber neu laden genügt, das steht im Hangar
  if (merk.some((m) => m.id === "xpplugin")) out.push({ id: "xplane-neustart", knopf: "Ansehen", text: "LeitWerk wurde in X-Plane erneuert. Starte X-Plane einmal neu, damit es wirkt." });
  if (!st.laeuft && !ec135.laeuft)
    for (const g of einrichtungGruppen()) {
      if (!g.da) continue;
      const e = g.eintraege.find((x) => vonSelbst(x) && st.gescheitert.has(x.id));
      if (e) out.push({ id: `${g.id}-fehler`, knopf: "Beheben", text: `${g.id === "msfs" ? (e.id.startsWith("h145") ? "LeitWerk fehlt in der H145" : "Das Tablet „LeitWerk“ fehlt in MSFS") : "LeitWerk fehlt in X-Plane"}: Das Einbauen hat nicht geklappt.` });
    }
  if (verbindung && verbindungFehlt()) {
    const windows = /Windows/i.test(navigator.userAgent);
    if (flugsim.ms.zustand === "keineDll" && windows) out.push({ id: "msfs-datei", knopf: "Beheben", text: "MSFS lässt sich nicht verbinden: Die SimConnect-Datei fehlt." });
    else if (verbindungKaputt()) out.push({ id: "msfs-verbindung", knopf: "Beheben", text: "MSFS läuft, aber LeitWerk ist nicht verbunden. Die Leitstelle sieht deinen Hubschrauber nicht." });
  }
  return out;
}
