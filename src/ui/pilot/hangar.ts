/**
 * Mein Hangar: je Simulator eine Zeile je Sache (Verbindung, Tablet, H145, GTN750, EC135) mit genau einem Stand und einem Knopf,
 * Einzelheiten hinter „Details“. Zu sehen in der Einführung für Piloten und in den Einstellungen.
 *
 * Nur was eingebaut oder in Arbeit ist, kommt hier hinein. Neues Modell: einen Eintrag in MODELLE ergänzen (woran man es erkennt,
 * welche Teile es hat, Seite des Herstellers – dieselbe Adresse auch in msfs.rs, link_erlaubt). Der Stand der Teile und das
 * Einbauen kommen aus einrichtung.ts.
 */
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../../platform";
import { einrichtungGruppen, einrichtungPruefen, einrichtungStand, gescheitertSetzen, melden, OFFEN, verbindungKaputt, type Aktion, type Eintrag, type Gruppe, type Zustand } from "./einrichtung";
import { autoVerbinden, carlsAn, carlsUmschalten, ec135, flugsim, flugsimVerbinden, gtn, gtnAn, gtnUmschalten, msfsWegSetzen, vorgabe, wiederVerbinden, type MsfsWeg } from "./flugsim";
import { ersatzText, fahrzeugStand, msfsProps, NEUSTART_TEXT, PAKET_ANLEITUNG, paketDa, paketSeite, PROP_PAKETE, propsAn, propsOrdner, propsUmschalten } from "./msfsExtra";

type SimId = "msfs" | "xplane";
export interface HangarHeli { sim: SimId; ordner: string; paket: string; name: string; hersteller: string; version: string }

interface Modell {
  id: string;
  sim: SimId;
  titel: string;
  was: string;
  /** Seite des Herstellers, auf der man es bekommt */
  seite: string;
  /** zählt dieser gefundene Hubschrauber dazu? */
  passt: (h: HangarHeli) => boolean;
  da: () => boolean;
  /** Kennungen aus einrichtung.ts bzw. eigene Einträge */
  teile: () => (string | Eintrag)[];
}

/** Das Tablet für jeden Hubschrauber des Simulators */
const FUER_ALLE: Record<SimId, { teil: string; titel: string; was: string }> = {
  msfs: { teil: "efb", titel: "Tablet „LeitWerk“ für alle Hubschrauber", was: "Alarm, Route und Patient auf dem Tablet im Cockpit" },
  xplane: { teil: "xpplugin", titel: "Tablet „LeitWerk“ für alle Hubschrauber", was: "Alarm, Route und Patient als Fenster in X-Plane" },
};

export const MODELLE: Modell[] = [
  {
    id: "h145",
    sim: "msfs",
    titel: "Airbus H145 von HPG",
    was: "Eigenes Symbol im Tablet, Mission und Statustasten am Funkgerät",
    seite: "https://www.hypeperformancegroup.com/collections/all",
    passt: (h) => h.paket === "hpg-airbus-h145",
    da: () => einrichtungStand().h145 || (st.helis ?? []).some((h) => h.paket === "hpg-airbus-h145"),
    teile: () => [
      "h145app",
      "h145mission",
      "h145link",
      {
        id: "carls",
        titel: "Statustasten am CARLS-Funkgerät",
        zustand: carlsAn() ? "ok" : "optional",
        text: "Ziffer am Funkgerät im Cockpit drücken sendet den Status. Dafür im Tablet die Mission „LeitWerk Leitstelle“ starten.",
        aktionen: [{ t: carlsAn() ? "Ausschalten" : "Einschalten", klick: () => carlsUmschalten(!carlsAn()) }],
      },
    ],
  },
  {
    id: "gtn",
    sim: "msfs",
    titel: "PMS50 GTN750",
    was: "Navi im Cockpit: Der Flugplan zum Einsatz liegt dort bereit",
    seite: "https://pms50.com/msfs/",
    passt: () => false,
    da: () => !!gtn.paket,
    teile: () => [
      {
        id: "gtn",
        titel: "Flugplan zum Einsatzort und ins Krankenhaus",
        zustand: gtnAn() ? "ok" : "optional",
        text: "Kommt bei Alarm und nach der Zielwahl von selbst ins GTN. Einzubauen ist nichts.",
        aktionen: [{ t: gtnAn() ? "Ausschalten" : "Einschalten", klick: () => gtnUmschalten(!gtnAn()) }],
      },
    ],
  },
  {
    id: "ec135",
    sim: "xplane",
    titel: "EC135 V5 von Rotorsim",
    was: "Linker Bildschirm, Klapp-Tablet und Funkgerät mit Statustasten",
    seite: "https://www.rotorsim.de/de/ec-135-fuer-x-plane/download-ec135v5/xp12",
    passt: (h) => !!ec135.stand?.flugzeuge.some((f) => f.ordner === h.ordner),
    da: () => !!ec135.stand?.flugzeuge.length,
    teile: () => (ec135.stand?.flugzeuge ?? []).map((f) => `ec135:${f.ordner}`),
  },
];

const st = { helis: null as HangarHeli[] | null, sucht: false, laeuft: false, fehler: "" };

/** Hubschrauber suchen und den Stand aller Teile prüfen */
export async function hangarPruefen(): Promise<void> {
  if (!inTauri() || st.sucht) return;
  st.sucht = true;
  st.fehler = "";
  melden();
  try {
    const [l] = await Promise.all([invoke<HangarHeli[]>("hangar_suchen", { community: vorgabe().community ?? null }), einrichtungPruefen(), propsOrdner()]);
    st.helis = l;
  } catch (e) {
    st.fehler = String((e as Error)?.message ?? e);
    st.helis ??= [];
  } finally {
    st.sucht = false;
    melden();
  }
}

/** Der Stand einer Zeile ist der wichtigste Stand ihrer Teile (was ausgeschaltet oder nicht nötig ist, zählt nicht) */
const RANG: Zustand[] = ["fehler", "fehlt", "update", "pruefe", "neustart", "ok"];
const ZEICHEN: Record<Zustand, string> = { ok: "✓", update: "↑", fehlt: "+", optional: "○", unnoetig: "–", neustart: "↻", fehler: "!", pruefe: "…" };

function wort(z: Zustand, sim: SimId, id = ""): string {
  if (id.startsWith("ec135") && z === "neustart") return "Hubschrauber neu laden";
  return {
    ok: "Bereit",
    update: "Muss erneuert werden",
    fehlt: id === "verbindung" || id === "simconnect" ? "Fehlt noch" : "Noch nicht eingebaut",
    optional: id === "simconnect" ? "Nicht nötig" : "Ausgeschaltet",
    unnoetig: "Nicht installiert",
    neustart: sim === "msfs" ? "MSFS einmal neu starten" : "X-Plane einmal neu starten",
    fehler: "Fehler",
    pruefe: "Wird geprüft",
  }[z];
}

export interface HangarReihe { id: string; titel: string; was: string; zustand: Zustand; wort: string; teile: Eintrag[]; seite?: string; hilfe?: string }
export interface HangarSim { id: SimId; titel: string; da: boolean; reihen: HangarReihe[]; andere: string[] }

/** Eintrag für den Hangar: eigene Titel, und die Tablet-App der H145 gehört dazu, solange man sie nicht abgewählt hat */
function anpassen(e: Eintrag): Eintrag {
  if (e.id === "efb") return { ...e, titel: "App „LeitWerk“ im Tablet von MSFS" };
  if (e.id === "h145app") return { ...e, titel: "App „LeitWerk“ im Tablet der H145", ...(e.zustand === "optional" && vorgabe().tabletApp === undefined ? { zustand: "fehlt" as const, text: "Eigenes Symbol auf dem Startbildschirm des Tablets. Ändert zwei Dateien der H145, eine Sicherung bleibt." } : {}) };
  if (e.id.startsWith("ec135:")) {
    const an = !!e.wahl?.an;
    const um = () => e.wahl?.umschalten();
    const nochDrin = !an && e.zustand === "update";
    const aktionen: Aktion[] = e.aktionen.length ? e.aktionen : [an ? { t: "Entfernen", nein: true, klick: um } : { t: "Einbauen", klick: um }];
    return {
      ...e,
      unter: false,
      wahl: undefined,
      // Abgewähltes ist nichts, was „Alles einrichten“ angehen soll
      zustand: an ? e.zustand : "optional",
      wort: nochDrin ? "Noch nicht entfernt" : an ? undefined : "Nicht ausgewählt",
      text: an || nochDrin ? e.text : "Diese Variante bleibt, wie sie ist. Du kannst LeitWerk jederzeit einbauen.",
      aktionen: an && e.zustand === "fehlt" ? [...aktionen, { t: "Nicht einbauen", nein: true, klick: um }] : aktionen,
    };
  }
  return e;
}

const windows = () => /Windows/i.test(navigator.userAgent);

const GETRENNT = "Getrennt";

function verbindungReihe(alle: Map<string, Eintrag>, simDa: boolean): HangarReihe {
  const ms = flugsim.ms;
  const datei = alle.get("simconnect");
  const [zustand, w, was]: [Zustand, string, string] = !windows()
    ? ["unnoetig", "Nur unter Windows", "MSFS gibt es nur unter Windows"]
    : ms.weg
      ? ["ok", "Verbunden", ms.weg === "direkt" ? "Direkt verbunden" : "Über die SimConnect-Datei verbunden"]
      : vorgabe().auto === false
        ? ["optional", GETRENNT, "Du hast die Verbindung getrennt. Die Leitstelle sieht deinen Flug im Simulator nicht."]
        : datei?.zustand === "fehlt"
          ? ["fehlt", "Fehlt noch", "Die SimConnect-Datei wurde nicht gefunden"]
          : ms.zustand === "fehler" && (verbindungKaputt() || vorgabe().weg === "datei")
            ? ["fehler", "Nicht verbunden", ms.text]
            : verbindungKaputt()
              ? ["fehler", "Nicht verbunden", "MSFS läuft, antwortet LeitWerk aber nicht. Hilft „Neu verbinden“ nicht, starte MSFS neu oder nimm unter „Details“ den anderen Weg."]
              : flugsim.gesucht
                ? ["ok", "Wartet auf MSFS", "LeitWerk verbindet sich, sobald MSFS läuft"]
                : !simDa && !autoVerbinden()
                  ? ["optional", "Noch nicht nötig", "MSFS wurde auf diesem PC nicht gefunden"]
                  : ["ok", "Bereit", "LeitWerk verbindet sich, sobald du als Pilot fliegst"];
  return { id: "verbindung", titel: "Verbindung zu MSFS", was, zustand, wort: w, teile: [alle.get("community"), datei].filter((e): e is Eintrag => !!e && (e.id === "community" || windows())) };
}

/** Einsatzfahrzeuge: Die Modelle kommen aus Paketen, die man selbst installiert. LeitWerk kann sie nicht einbauen, deshalb zählen sie nie als „fehlt“. */
function fahrzeugReihe(): HangarReihe {
  const f = fahrzeugStand();
  const offen = f.stand === "fehlt" || f.stand === "teil";
  const ordner = gtn.community;
  const zustand: Zustand = f.stand === "ok" || f.stand === "pruefe" || f.stand === "neustart" ? f.stand : "optional";
  return {
    id: "fahrzeuge",
    titel: "Einsatzfahrzeuge",
    was: offen ? `${ersatzText()} Mit einem kostenlosen Zusatzpaket siehst du alle Fahrzeuge, und sie fahren auch. Noch ohne Modell: ${f.ohne.join(", ")}.`.trim() : f.stand === "neustart" ? NEUSTART_TEXT : "RTW, NEF, Polizei und Feuerwehr fahren im MSFS mit",
    zustand,
    wort: f.wort,
    hilfe: offen ? "So geht’s" : undefined,
    teile: [
      {
        id: "fahrzeuge",
        titel: "Im MSFS zeigen",
        zustand: f.stand === "neustart" ? "neustart" : propsAn() ? "ok" : "optional",
        wort: propsAn() ? "Eingeschaltet" : "Ausgeschaltet",
        text: `LeitWerk liefert keine Modelle mit, du holst sie dir selbst. ${PAKET_ANLEITUNG}`,
        hinw: ordner
          ? `Gefundener Community-Ordner: ${ordner}. Hast du MSFS 2020 und 2024, nimm den Ordner der Version, mit der du fliegst.`
          : "LeitWerk hat deinen Community-Ordner nicht gefunden. Wähle ihn aus, dann siehst du hier, ob ein Paket da ist.",
        aktionen: [...(ordner ? [] : [{ t: "Community-Ordner wählen …", klick: () => einrichtungGruppen()[0].eintraege[0].aktionen[0]?.klick() }]), { t: propsAn() ? "Ausschalten" : "Einschalten", klick: () => propsUmschalten(!propsAn()) }],
      },
      ...PROP_PAKETE.map((p): Eintrag => {
        const da = paketDa(p);
        return {
          id: `paket:${p.id}`,
          titel: `${p.name} (${p.rang})`,
          zustand: da ? "ok" : "optional",
          wort: da ? "Gefunden" : "Nicht gefunden",
          text: p.was,
          aktionen: [{ t: da ? "Seite öffnen" : "Herunterladen", klick: () => paketSeite(p.url) }],
        };
      }),
    ],
  };
}

function simBauen(g: Gruppe): HangarSim {
  const alle = new Map(g.eintraege.map((e) => [e.id, e]));
  const hole = (x: string | Eintrag) => (typeof x === "string" ? (alle.get(x) ? [anpassen(alle.get(x)!)] : []) : [x]);
  const reihe = (id: string, titel: string, was: string, teile: Eintrag[], x: Partial<HangarReihe> = {}): HangarReihe => {
    const z = RANG.find((r) => teile.some((t) => t.zustand === r)) ?? "optional";
    return { id, titel, was, zustand: z, wort: wort(z, g.id, id), teile, ...x };
  };
  const reihen: HangarReihe[] = [];
  if (g.id === "msfs" && (g.da || windows())) reihen.push(verbindungReihe(alle, g.da));
  if (g.da) {
    const a = FUER_ALLE[g.id];
    reihen.push(reihe(a.teil, a.titel, a.was, hole(a.teil)));
    if (g.id === "msfs") reihen.push(fahrzeugReihe());
    for (const m of MODELLE.filter((x) => x.sim === g.id))
      reihen.push(m.da() ? reihe(m.id, m.titel, m.was, m.teile().flatMap(hole)) : { id: m.id, titel: m.titel, was: m.was, teile: [], ...(st.helis ? { zustand: "unnoetig", wort: wort("unnoetig", g.id), seite: m.seite } : { zustand: "pruefe", wort: wort("pruefe", g.id) }) });
  }
  // verbunden, aber der Community-Ordner ist unbekannt: Die Anleitung braucht man trotzdem
  if (g.id === "msfs" && !g.da && flugsim.ms.weg) reihen.push(fahrzeugReihe());
  const andere = (st.helis ?? []).filter((h) => h.sim === g.id && !MODELLE.some((m) => m.sim === g.id && m.passt(h))).map((h) => h.name);
  return { id: g.id, titel: g.titel, da: g.da, reihen, andere: [...new Set(andere)] };
}

export const hangarSims = (): HangarSim[] => einrichtungGruppen().map(simBauen);

export function hangarStand(): { bereit: boolean; geprueft: boolean; verbindung: boolean; sucht: boolean; laeuft: boolean; simDa: boolean; offen: number; neustart: number; kaputt: number; fehler: string } {
  const sims = hangarSims();
  const teile = sims.flatMap((s) => (s.da ? s.reihen.flatMap((r) => r.teile) : []));
  const zahl = (f: (z: Zustand) => boolean) => teile.filter((t) => f(t.zustand)).length;
  return {
    bereit: !!st.helis && einrichtungStand().geprueft,
    geprueft: einrichtungStand().geprueft,
    /** MSFS läuft und die Verbindung klappt nicht */
    verbindung: sims.some((s) => s.reihen.some((r) => r.id === "verbindung" && r.zustand === "fehler")),
    sucht: st.sucht,
    laeuft: st.laeuft || einrichtungStand().laeuft,
    simDa: sims.some((s) => s.da),
    offen: zahl((z) => OFFEN.includes(z)),
    neustart: zahl((z) => z === "neustart"),
    kaputt: zahl((z) => z === "update" || z === "fehler"),
    fehler: st.fehler,
  };
}

/** Was „Einbauen“ bei diesem Teil auslöst (nie Entfernen oder Abwählen) */
const tun = (t: Eintrag): Aktion | undefined => t.aktionen.find((x) => x.prim) ?? t.aktionen.find((x) => !x.nein);

async function einbauen(teile: Eintrag[]): Promise<string> {
  if (st.laeuft) return "";
  st.laeuft = true;
  let o = 0;
  melden();
  try {
    const fertig = new Set<string>();
    for (const t of teile) {
      if (fertig.has(t.id) || !OFFEN.includes(t.zustand)) continue;
      fertig.add(t.id);
      const a = tun(t);
      if (a) await a.klick();
    }
    await einrichtungPruefen();
    gescheitertSetzen(fertig);
    // nur zählen, was gerade dran war
    o = new Set(hangarSims().flatMap((s) => s.reihen.flatMap((r) => r.teile)).filter((t) => fertig.has(t.id) && OFFEN.includes(t.zustand)).map((t) => t.id)).size;
  } finally {
    st.laeuft = false;
    melden();
  }
  return o ? `${o} ${o === 1 ? "Teil ließ" : "Teile ließen"} sich nicht einbauen. Schließ den Simulator und versuch es noch einmal.` : "";
}

export const hangarAlles = (): Promise<string> => einbauen(hangarSims().flatMap((s) => (s.da ? s.reihen.flatMap((r) => r.teile) : [])));

const WEGE: [MsfsWeg, string][] = [["auto", "Automatisch"], ["direkt", "Direkt"], ["datei", "SimConnect-Datei"]];
const WEG_INFO = [
  "Wofür ist das? LeitWerk liest aus MSFS, wo du gerade fliegst. So sieht dich die Leitstelle auf der Karte, und Uhrzeit und Fahrzeuge am Einsatzort passen zum Spiel.",
  "Warum zwei Wege? „Direkt“ ist in LeitWerk eingebaut, du musst nichts installieren. „SimConnect-Datei“ nutzt eine Datei von Microsoft aus dem kostenlosen MSFS-SDK. Stört ein Update von MSFS den direkten Weg, geht es damit weiter.",
  "„Automatisch“ nimmt den direkten Weg und nur, wenn der nicht klappt, die Datei. Es läuft immer nur einer von beiden.",
];

/** Aufgeklappte Zeilen („sim:zeile“), (i) als „weg“ */
const auf = new Set<string>();
const klappen = (id: string) => () => {
  if (!auf.delete(id)) auf.add(id);
  melden();
};

/** Gleich nach dem Öffnen des Hangars diese Zeile („msfs:fahrzeuge“) aufgeklappt ins Bild holen */
export function hangarZeigen(id: string): void {
  auf.add(id);
  let n = 0;
  const halt = () => {
    window.clearInterval(t);
    for (const e of ["wheel", "pointerdown", "keydown"]) window.removeEventListener(e, halt, true);
  };
  // ab dem ersten eigenen Scrollen oder Klicken gehört die Seite dem Spieler
  for (const e of ["wheel", "pointerdown", "keydown"]) window.addEventListener(e, halt, true);
  const t = window.setInterval(() => {
    const z = document.querySelector(`.hg-reihe[data-zeile="${id}"]`);
    if (z) z.scrollIntoView({ block: "start" });
    // der Stand kommt erst nach dem Prüfen, dann verschiebt sich die Liste noch einmal
    if (++n > 20 || (z && !st.sucht && st.helis)) halt();
  }, 200);
}

/** Werte für die Zeilenart „hangar“ (einstellungen/zusatz.html) */
export function hangarZeile(melde: (f: () => unknown) => void): Record<string, unknown> {
  const s = hangarStand();
  // Paket inzwischen entpackt? Beim Ansehen selbst nachsehen, nicht öfter als alle 10 s
  if (s.bereit && ["fehlt", "teil"].includes(fahrzeugStand().stand) && Date.now() - msfsProps.ordnerUm > 10_000) void propsOrdner().then(melden);
  const nach = (f: () => unknown) => () => melde(async () => {
    const vorher = vorgabe().community;
    await f();
    await Promise.all([einrichtungPruefen(), vorgabe().community !== vorher ? propsOrdner() : null]);
    melden();
  });
  const fertig = s.bereit && s.simDa && !s.offen && !s.laeuft && !s.verbindung;
  const nurEc135 = s.neustart > 0 && hangarSims().every((x) => x.reihen.every((r) => r.id === "ec135" || r.teile.every((t) => t.zustand !== "neustart")));
  const [summe, text] = s.fehler
    ? ["Die Suche hat nicht geklappt", s.fehler]
    : !s.bereit
      ? ["Hubschrauber werden gesucht …", "Das dauert einen Moment."]
      : s.laeuft
        ? ["Wird eingebaut …", "Das dauert einen Moment."]
        : !s.simDa
          ? ["Kein Flugsimulator gefunden", "Du kannst auch ohne fliegen. Hast du einen: Wähle bei MSFS den Community-Ordner, X-Plane einmal starten, dann „Neu prüfen“."]
          : s.kaputt
            ? [s.kaputt === 1 ? "Ein Teil muss erneuert werden" : `${s.kaputt} Teile müssen erneuert werden`, "Das passiert zum Beispiel nach einem Update. Schließ den Simulator und klick auf „Alles einrichten“."]
            : s.offen
              ? ["Hubschrauber einrichten", `${s.offen === 1 ? "Ein Teil fehlt" : `${s.offen} Teile fehlen`} noch. Schließ den Simulator und klick auf „Alles einrichten“.`]
              : s.verbindung
                ? ["Nicht mit MSFS verbunden", "Eingebaut ist alles. Sieh bei „Verbindung zu MSFS“ nach."]
                : s.neustart
                  ? ["Fast fertig", nurEc135 ? "Lade die EC135 in X-Plane einmal neu, dann wirkt alles." : "Starte den Simulator einmal neu, dann wirkt alles."]
                  : ["Alles bereit", "Du kannst losfliegen."];
  const weg = vorgabe().weg ?? "auto";
  return {
    t: "hangar",
    label: "Mein Hangar",
    summe,
    summeCls: "hg-summe" + (fertig && !s.neustart ? " hg-gut" : ""),
    summeText: text,
    allesDa: s.bereit && s.offen > 0 && !s.laeuft,
    alles: () => melde(hangarAlles),
    neu: () => melde(hangarPruefen),
    wunsch: () => void import("../mithelfen").then((m) => m.mithelfenOeffnen({ reiter: "hubschrauber", oben: true })),
    sims: hangarSims().map((x) => ({
      titel: x.titel,
      arbeit: x.id === "xplane" ? "noch in Arbeit" : "",
      cls: "hg-sim" + (x.da ? "" : " hg-weg"),
      weg: !x.da,
      ordnerDa: !x.da && x.id === "msfs",
      ordner: nach(() => einrichtungGruppen()[0].eintraege[0].aktionen[0]?.klick()),
      hatReihen: x.reihen.length > 0,
      reihen: x.reihen.map((r) => {
        const id = `${x.id}:${r.id}`;
        const offen = OFFEN.includes(r.zustand) && !s.laeuft;
        const verb = r.id === "verbindung";
        return {
          zeile: id,
          titel: r.titel,
          was: r.was,
          zeichen: ZEICHEN[r.zustand],
          wort: r.wort,
          cls: `hg-reihe hg-${r.zustand}`,
          info: verb && windows(),
          infoAuf: auf.has("weg") ? "true" : "false",
          infoKlick: klappen("weg"),
          infoText: verb && auf.has("weg") ? WEG_INFO.map((t) => ({ t })) : [],
          infoDa: verb && auf.has("weg"),
          knopf: r.hilfe && !auf.has(id) ? r.hilfe : verb && r.wort === GETRENNT ? "Verbinden" : offen && (verb || r.teile.some((t) => OFFEN.includes(t.zustand) && tun(t))) ? (verb ? (r.zustand === "fehlt" ? "Automatisch verbinden" : "Neu verbinden") : r.zustand === "fehlt" ? "Einbauen" : r.zustand === "update" ? "Erneuern" : "Nochmal versuchen") : "",
          knopfKlick: r.hilfe ? klappen(id) : verb ? nach(() => (r.wort === GETRENNT ? wiederVerbinden() : r.zustand === "fehlt" ? msfsWegSetzen("auto") : flugsimVerbinden())) : () => melde(() => einbauen(r.teile)),
          seite: r.seite ? "Seite des Herstellers" : "",
          seiteKlick: () => paketSeite(r.seite!),
          details: r.teile.length > 0,
          detailsAuf: auf.has(id) ? "true" : "false",
          detailsKlick: klappen(id),
          detailsText: auf.has(id) ? "Weniger" : "Details",
          detailsDa: auf.has(id) && r.teile.length > 0,
          wege: verb && windows() ? WEGE.map(([w, t]) => ({ t, cls: "hg-wahl" + (w === weg ? " on" : ""), an: w === weg ? "true" : "false", klick: nach(() => msfsWegSetzen(w)) })) : [],
          wegeDa: verb && windows(),
          teile: !auf.has(id)
            ? []
            : r.teile.map((t) => ({
                titel: t.titel,
                text: t.text,
                hinw: t.hinw ?? "",
                wort: t.wort ? t.wort : t.id === "community" ? (t.zustand === "ok" ? "Gefunden" : "Nicht gefunden") : wort(t.zustand, x.id, t.id),
                cls: `hg-teil hg-${t.zustand}`,
                knoepfe: s.laeuft ? [] : t.aktionen.map((a) => ({ t: a.t, cls: "l-ghost sm", klick: nach(a.klick) })),
              })),
        };
      }),
      andereDa: x.andere.length > 0,
      andere: `Auch gefunden: ${x.andere.join(", ")}. Dafür gibt es das Tablet für alle Hubschrauber.`,
    })),
  };
}
