/**
 * Mein Hangar (1.0.4-beta): je Simulator die Grundlage und darunter eine Karte je installiertem Hubschrauber mit genau
 * den Teilen, die LeitWerk für dieses Modell hat. Zu sehen in der Einführung für Piloten und in den Einstellungen.
 *
 * Neues Modell einbinden: einen Eintrag in MODELLE ergänzen (woran man es erkennt, welche Teile es hat). Der Stand der
 * Teile und das Einbauen kommen aus einrichtung.ts, damit Hangar und Einrichtungs-Fenster immer dasselbe zeigen.
 */
import { invoke } from "@tauri-apps/api/core";
import { inTauri } from "../../platform";
import { einrichtungGruppen, einrichtungPruefen, einrichtungStand, melden, type Aktion, type Eintrag, type Zustand } from "./einrichtung";
import { carlsAn, carlsUmschalten, ec135, flugsim, flugsimVerbinden, vorgabe } from "./flugsim";
import { hpg } from "./hpg";

type SimId = "msfs" | "xplane";
export interface HangarHeli { sim: SimId; ordner: string; paket: string; name: string; hersteller: string; version: string }

interface Modell {
  id: string;
  sim: SimId;
  /** Name und Hersteller für „LeitWerk kann mehr mit …“ */
  name: string;
  was: string;
  passt: (h: HangarHeli) => boolean;
  /** Kennungen aus einrichtung.ts bzw. eigene Einträge */
  teile: (h: HangarHeli) => (string | Eintrag)[];
}

/** Teile, die in jedem Hubschrauber des Simulators gehen */
const FUER_ALLE: Record<SimId, string> = { msfs: "efb", xplane: "xpplugin" };

export const MODELLE: Modell[] = [
  {
    id: "h145",
    sim: "msfs",
    name: "HPG Airbus H145",
    was: "App im Cockpit-Tablet, Mission, Browser-Link und CARLS-Funkgerät mit Statustasten",
    passt: (h) => h.paket === "hpg-airbus-h145",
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
    id: "ec135",
    sim: "xplane",
    name: "Rotorsim EC135 V5",
    was: "linker Bildschirm (MFD), Klapp-Tablet und TETRA-Funkgerät mit Statustasten",
    passt: (h) => !!ec135.stand?.flugzeuge.some((f) => f.ordner === h.ordner),
    teile: (h) => [`ec135:${h.ordner}`],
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
    const [l] = await Promise.all([invoke<HangarHeli[]>("hangar_suchen", { community: vorgabe().community ?? null }), einrichtungPruefen()]);
    st.helis = l;
  } catch (e) {
    st.fehler = String((e as Error)?.message ?? e);
    st.helis ??= [];
  } finally {
    st.sucht = false;
    melden();
  }
}

const OFFEN: Zustand[] = ["fehlt", "update", "fehler"];
const WORT: Record<Zustand, [string, string]> = {
  ok: ["✓", "eingebaut"],
  update: ["↑", "Update nötig"],
  fehlt: ["+", "fehlt"],
  optional: ["○", "möglich"],
  unnoetig: ["–", "nicht nötig"],
  neustart: ["↻", "wirkt nach Neustart"],
  fehler: ["!", "Fehler"],
  pruefe: ["…", "wird geprüft"],
};

export interface HangarKarte { id: string; titel: string; unter: string; offen: number; teile: Eintrag[]; hinweis?: string; wunsch?: boolean }
export interface HangarSim { id: SimId; titel: string; da: boolean; pfad: string; verbindung: string; verbunden: boolean; karten: HangarKarte[]; mehr: string[] }

/** Eintrag für den Hangar: eigene Titel, und die Tablet-App der H145 gehört dazu, solange man sie nicht abgewählt hat */
function anpassen(e: Eintrag): Eintrag {
  if (e.id === "efb") return { ...e, titel: "App „LeitWerk“ im EFB-Tablet" };
  if (e.id === "h145app") return { ...e, titel: "App „LeitWerk“ im Tablet der H145", ...(e.zustand === "optional" && vorgabe().tabletApp === undefined ? { zustand: "fehlt" as const, text: "Eigenes Symbol auf dem Startbildschirm des Tablets. Ändert zwei Dateien der H145, eine Sicherung bleibt." } : {}) };
  if (e.id.startsWith("ec135:")) {
    const an = !!e.wahl?.an;
    const aktionen: Aktion[] = e.aktionen.length ? e.aktionen : [{ t: an ? "Entfernen" : "Einbauen", klick: () => e.wahl?.umschalten() }];
    return { ...e, unter: false, wahl: undefined, titel: "MFD, Klapp-Tablet und TETRA-Funkgerät", zustand: e.zustand === "unnoetig" ? "optional" : e.zustand, text: an ? e.text : "Für diese Variante nicht vorausgewählt – du kannst sie trotzdem einbauen.", aktionen };
  }
  return e;
}

export function hangarSims(): HangarSim[] {
  return einrichtungGruppen().map((g) => {
    const alle = new Map(g.eintraege.map((e) => [e.id, e]));
    const hole = (x: string | Eintrag) => (typeof x === "string" ? (alle.get(x) ? [anpassen(alle.get(x)!)] : []) : [x]);
    const helis = (st.helis ?? []).filter((h) => h.sim === g.id);
    // EC135, die nur die Cockpit-Suche kennt, gehören auch in den Hangar
    if (g.id === "xplane") for (const f of ec135.stand?.flugzeuge ?? []) if (!helis.some((h) => h.ordner === f.ordner)) helis.push({ sim: "xplane", ordner: f.ordner, paket: f.name, name: f.name, hersteller: "", version: "" });
    const karte = (id: string, titel: string, unter: string, teile: Eintrag[], x: Partial<HangarKarte> = {}): HangarKarte => ({ id, titel, unter, teile, offen: teile.filter((t) => OFFEN.includes(t.zustand)).length, ...x });
    const grund = (g.id === "msfs" ? ["community", "simconnect", "gtn"] : ["xplane"]).flatMap(hole).filter((e) => e.zustand !== "unnoetig" || e.id === "community");
    const karten: HangarKarte[] = g.da
      ? [
          karte(`${g.id}:grund`, "Grundlage", g.id === "msfs" ? "Damit LeitWerk weiß, wo du fliegst" : "Simulator gefunden", grund),
          ...helis.map((h) => {
            const m = MODELLE.find((x) => x.sim === g.id && x.passt(h));
            return karte(h.ordner, h.name, [h.hersteller, h.version && `Version ${h.version}`].filter(Boolean).join(" · "), [...hole(FUER_ALLE[g.id]), ...(m ? m.teile(h).flatMap(hole) : [])], m ? {} : { wunsch: true, hinweis: "Für dieses Modell gibt es noch keine eigenen Cockpit-Teile. Alarm, Route und Patient siehst du im Tablet." });
          }),
          // kein Hubschrauber erkannt: das Teil für alle trotzdem anbieten
          ...(helis.length || !st.helis ? [] : [karte(`${g.id}:alle`, "Alle Hubschrauber", "Kein Hubschrauber im Ordner erkannt", hole(FUER_ALLE[g.id]), { hinweis: g.id === "msfs" ? "Hubschrauber aus dem Marketplace oder die mit dem Simulator kommen, kann LeitWerk nicht im Ordner sehen. Die App im EFB-Tablet ist für alle da." : "Das Tablet als Fenster gibt es in jedem Hubschrauber." })]),
        ]
      : [];
    const s = g.id === "msfs" ? flugsim.ms : flugsim.xp;
    const h145da = g.id === "msfs" && hpg.zustand === "verbunden";
    return {
      id: g.id,
      titel: g.titel,
      da: g.da,
      pfad: (g.id === "msfs" ? alle.get("community") : alle.get("xplane"))?.text ?? "",
      verbunden: s.zustand === "verbunden",
      verbindung: s.zustand === "verbunden" ? `verbunden${h145da ? " · H145-Tablet verbunden" : ""}` : s.zustand === "wartet" ? "wartet – starte den Simulator und lade einen Flug" : s.zustand === "aus" ? "noch nicht geprüft" : s.text || "nicht verbunden",
      karten,
      mehr: MODELLE.filter((m) => m.sim === g.id && !helis.some((h) => m.passt(h))).map((m) => `${m.name}: ${m.was}`),
    };
  });
}

export function hangarStand(): { bereit: boolean; sucht: boolean; laeuft: boolean; simDa: boolean; offen: number; neustart: number; helis: number; fehler: string } {
  const sims = hangarSims();
  const teile = new Map(sims.flatMap((s) => s.karten.flatMap((k) => k.teile)).map((t) => [t.id, t]));
  const zahl = (f: (z: Zustand) => boolean) => [...teile.values()].filter((t) => f(t.zustand)).length;
  return {
    bereit: !!st.helis && einrichtungStand().geprueft,
    sucht: st.sucht,
    laeuft: st.laeuft || einrichtungStand().laeuft,
    simDa: sims.some((s) => s.da),
    offen: zahl((z) => OFFEN.includes(z)),
    neustart: zahl((z) => z === "neustart"),
    helis: sims.reduce((n, s) => n + s.karten.filter((k) => !k.id.includes(":grund") && !k.id.endsWith(":alle")).length, 0),
    fehler: st.fehler,
  };
}

async function einbauen(teile: Eintrag[]): Promise<string> {
  if (st.laeuft) return "";
  st.laeuft = true;
  melden();
  try {
    const fertig = new Set<string>();
    for (const t of teile) {
      // SimConnect kommt von Microsoft, das kann LeitWerk nicht selbst einbauen
      if (fertig.has(t.id) || !OFFEN.includes(t.zustand) || t.id === "simconnect") continue;
      fertig.add(t.id);
      const a = t.aktionen.find((x) => x.prim) ?? t.aktionen[0];
      if (a) await a.klick();
    }
    await einrichtungPruefen();
  } finally {
    st.laeuft = false;
    melden();
  }
  const o = hangarStand().offen;
  return o ? `${o} ${o === 1 ? "Teil fehlt" : "Teile fehlen"} noch` : "Alles eingebaut";
}

export const hangarAlles = (): Promise<string> => einbauen(hangarSims().flatMap((s) => s.karten.flatMap((k) => k.teile)));

/** Werte für die Zeilenart „hangar“ (einstellungen/zusatz.html) */
export function hangarZeile(melde: (f: () => unknown) => void): Record<string, unknown> {
  const s = hangarStand();
  const wunsch = () => void import("../mithelfen").then((m) => m.mithelfenOeffnen({ reiter: "hubschrauber", oben: true }));
  const nach = (f: () => unknown) => () => melde(async () => { await f(); await einrichtungPruefen(); });
  const sims = hangarSims();
  return {
    t: "hangar",
    label: "Mein Hangar",
    summe: !s.bereit ? "Hubschrauber werden gesucht …" : s.laeuft ? "Wird eingebaut …" : !s.simDa ? "Kein Flugsimulator gefunden" : s.offen ? `${s.offen} ${s.offen === 1 ? "Teil fehlt" : "Teile fehlen"} noch` : "Alles eingebaut",
    summeCls: "hg-summe" + (s.bereit && s.simDa && !s.offen ? " hg-gut" : s.offen ? " hg-offen" : ""),
    summeText: s.fehler || (!s.bereit ? "Das dauert einen Moment." : !s.simDa ? "Du kannst auch ohne Flugsimulator fliegen. Ist einer installiert, wähle bei MSFS den Community-Ordner bzw. starte X-Plane einmal und such dann neu." : `${s.helis} ${s.helis === 1 ? "Hubschrauber" : "Hubschrauber"} erkannt${s.neustart ? ` · ${s.neustart}× wirkt nach dem nächsten Start des Simulators` : ""}`),
    allesDa: s.bereit && s.offen > 0 && !s.laeuft,
    alles: () => melde(hangarAlles),
    neu: () => melde(hangarPruefen),
    wunsch,
    sims: sims.map((x) => ({
      titel: x.titel,
      pfad: x.da ? x.pfad : "nicht gefunden",
      cls: "hg-sim" + (x.da ? "" : " hg-weg"),
      da: x.da,
      ordnerDa: !x.da && x.id === "msfs",
      ordner: nach(() => einrichtungGruppen()[0].eintraege[0].aktionen[0]?.klick()),
      verbindung: x.verbindung,
      verbCls: "hg-verb" + (x.verbunden ? " hg-gut" : ""),
      pruefen: () => melde(() => flugsimVerbinden()),
      karten: x.karten.map((k) => ({
        titel: k.titel,
        unter: k.unter,
        cls: "hg-karte" + (k.id.endsWith(":grund") ? " hg-grund" : ""),
        stand: k.offen ? `${k.offen} offen` : "fertig",
        standCls: "hg-stand" + (k.offen ? " hg-offen" : " hg-gut"),
        alleDa: k.offen > 1 && !s.laeuft,
        alle: () => melde(() => einbauen(k.teile)),
        hinweis: k.hinweis ?? "",
        wunschDa: !!k.wunsch,
        wunsch,
        teile: k.teile.map((t) => ({
          titel: t.titel,
          text: t.text,
          hinw: t.hinw ?? "",
          zeichen: WORT[t.zustand][0],
          wort: t.id === "community" || t.id === "xplane" ? "gefunden" : WORT[t.zustand][1],
          cls: `hg-teil hg-${t.zustand}`,
          knoepfe: s.laeuft ? [] : t.aktionen.map((a) => ({ t: a.t, cls: "l-ghost sm" + (a.prim || t.zustand === "fehlt" ? " hg-prim" : ""), klick: nach(a.klick) })),
        })),
      })),
      mehrDa: x.da && x.mehr.length > 0,
      mehr: x.mehr.map((m) => ({ m })),
    })),
  };
}
