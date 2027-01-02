/**
 * Beta 66 (Paul 18.11.2026): MSFS über SimConnect (msfs.rs)
 *  - Uhrzeit von LeitWerk setzen (zusätzlich zur EFB-App) – mit Rückmeldung, ob MSFS sie übernommen hat
 *  - Fahrzeuge am Einsatzort: Rettungsdienst, Polizei und Feuerwehr stehen am Straßenrand, fahren zu und wieder weg.
 *    Modelle aus kostenlosen Paketen, die der Spieler selbst installiert. Einzelheiten im Ordner einsatzort/.
 */
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { inTauri } from "../../platform";
import { protokoll } from "../../protokoll";
import { sim, type Einsatz, type PartnerFz, type SimFahrzeug } from "../../sim/engine";
import { adresseReicht } from "../../sim/falscheAdresse";
import { distanceM, type LatLon } from "../../sim/geo";
import type { FzArt } from "./einsatzort/aufstellen";
import { einheiten, fahrende, Lage, type Auftrag, type Umfeld, type Welt } from "./einsatzort/lage";
import { ART_NAME, modellFuer, titelFuer } from "./einsatzort/modelle";
import { mp } from "../../net/mehrspieler";
import { hostTempo } from "../../net/spiegel";
import { strassenLaden, strassenTest } from "./einsatzort/strassen";
import { msfsWetterStand } from "./flugsim";

/** Download-Seiten der kostenlosen Fahrzeug-Pakete (jeder installiert selbst) */
export const PROP_PAKETE = [
  { t: "RTW, NEF, Polizei, Feuerwehr", url: "https://flightsim.to/addon/42133/h145-action-pack-vehicles-de" },
  { t: "Weitere RTW", url: "https://flightsim.to/addon/69699/30west-hems-objects" },
];

const SCHLUESSEL = "leitwerk.pilot.msfsExtra";
type Vorgabe = { props?: boolean };
function vorgabe(): Vorgabe {
  try {
    return JSON.parse(localStorage.getItem(SCHLUESSEL) ?? "{}") as Vorgabe;
  } catch {
    return {};
  }
}
function vorgabeSetzen(v: Partial<Vorgabe>): void {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({ ...vorgabe(), ...v }));
  } catch {
    /* egal */
  }
}

// ------------------------------------------------------------------ Uhrzeit

export const msfsZeit = {
  ist: null as { zulu: number; tag: number; jahr: number; abs: number; um: number } | null,
  gesetzt: 0,
  versuche: 0,
  /** seit wann die Uhrzeit abweicht */
  abSeit: 0,
  text: "",
  ausnahmen: [] as number[],
};

const hhmm = (sek: number): string => {
  const s = ((Math.floor(sek) % 86400) + 86400) % 86400;
  return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}`;
};

/** Abweichung in Minuten (über Mitternacht hinweg) */
function abweichungMin(ist: number, soll: number): number {
  const d = Math.abs(ist - soll) % 86400;
  return Math.min(d, 86400 - d) / 60;
}

function zeitAbgleich(an: boolean, verbunden: boolean): void {
  if (!an || !verbunden) {
    msfsZeit.versuche = 0;
    msfsZeit.abSeit = 0;
    msfsZeit.text = "";
    return;
  }
  // Pause: Die Spielzeit steht, MSFS läuft weiter. Nicht ständig zurückstellen.
  if (!sim.wirksamesTempo()) return;
  const z = msfsZeit.ist;
  if (!z || Date.now() - z.um > 5000) return;
  const soll = sim.state.zeit / 1000;
  const sollTag = soll % 86400;
  const ab = abweichungMin(z.zulu, sollTag);
  const tagSoll = new Date(sim.state.zeit);
  const tagFalsch = z.jahr > 0 && z.jahr !== tagSoll.getUTCFullYear();
  if (ab <= 2 && !tagFalsch) {
    if (msfsZeit.versuche) msfsZeit.text = `Uhrzeit von LeitWerk übernommen – MSFS ${hhmm(z.zulu)} UTC.`;
    else if (!msfsZeit.text) msfsZeit.text = `Uhrzeit stimmt – MSFS ${hhmm(z.zulu)} UTC.`;
    msfsZeit.versuche = 0;
    msfsZeit.abSeit = 0;
    return;
  }
  // Die App im EFB-Tablet stellt die Uhrzeit zuverlässiger. Dieser zweite Weg (in MSFS 2024 sind Fehler damit gemeldet)
  // kommt nur, wenn die App sich nicht meldet oder die Uhrzeit trotz App länger nicht stimmt.
  msfsZeit.abSeit ||= Date.now();
  if (msfsWetterStand.da && Date.now() - msfsZeit.abSeit < 90_000) return;
  // nicht öfter als alle 20 s; nach drei erfolglosen Versuchen nur noch alle 5 Minuten
  const pause = msfsZeit.versuche >= 3 ? 300_000 : 20_000;
  if (Date.now() - msfsZeit.gesetzt < pause) return;
  if (msfsZeit.versuche >= 3)
    msfsZeit.text = `MSFS übernimmt die Uhrzeit nicht – zeigt ${hhmm(z.zulu)} UTC statt ${hhmm(sollTag)} UTC. Im MSFS „Live-Zeit“ bzw. Live-Wetter ausschalten; LeitWerk versucht es alle 5 Minuten.`;
  msfsZeit.versuche++;
  msfsZeit.gesetzt = Date.now();
  void invoke("msfs_zeit_setzen", { ms: sim.state.zeit }).catch(() => undefined);
}

/** Uhrzeit im MSFS und im Spiel, für die Anzeige (Ortszeit). null = MSFS hat noch keine gemeldet. */
export function msfsZeitStand(): { msfs: string; spiel: string; stimmt: boolean } | null {
  const z = msfsZeit.ist;
  if (!z || Date.now() - z.um > 5000) return null;
  const versatz = -new Date(sim.state.zeit).getTimezoneOffset() * 60;
  const soll = (sim.state.zeit / 1000) % 86400;
  return { msfs: hhmm(z.zulu + versatz), spiel: hhmm(Math.floor(soll / 60) * 60 + versatz), stimmt: abweichungMin(z.zulu, soll) <= 2 && !(z.jahr > 0 && z.jahr !== new Date(sim.state.zeit).getUTCFullYear()) };
}

// ------------------------------------------------------------------ Fahrzeuge am Einsatzort

/** titel: was der MSFS oder der Community-Ordner an Modellen gemeldet hat */
export const msfsProps = {
  titel: [] as string[],
  quelleText: "",
  meldung: "",
  gesucht: false,
  testBis: 0,
  testWeg: [] as [number, number][],
  testTitel: "",
};

function senden(a: Auftrag): void {
  const wie = a.was === "setzen" || a.was === "fahren" ? `${a.was === "setzen" ? `„${a.titel}“ ${a.lat.toFixed(6)},${a.lon.toFixed(6)} Kurs ${Math.round(a.kurs)} ` : ""}${!a.pfad.length ? "steht" : `fährt, ${a.pfad.length} Punkte${a.zeiten?.length ? `, ${Math.round(a.zeiten[a.zeiten.length - 1])} s` : ""}`}` : a.was;
  protokoll("msfs-fahrzeug", { text: a.was === "pause" ? `Pause ${a.an ? "an" : "aus"}` : `${a.id} ${wie}` });
  if (!inTauri()) return;
  const { was, ...o } = a;
  void invoke({ setzen: "msfs_prop_setzen", fahren: "msfs_prop_fahren", licht: "msfs_prop_licht", pause: "msfs_props_pause", weg: "msfs_prop_weg" }[was], o).catch(() => undefined);
}
/** ohne Straßennetz (Browser) gleich die einfache Aufstellung */
const laden = (p: LatLon): ReturnType<typeof strassenLaden> | null => (inTauri() || strassenTest.laden ? strassenLaden(p) : null);
export const msfsLage = new Lage(senden, laden);

/** Punkt in Richtung kurs (Grad) im Abstand m */
function versetzt(p: LatLon, kurs: number, m: number): LatLon {
  const r = Math.PI / 180;
  return { lat: p.lat + (m * Math.cos(kurs * r)) / 111_320, lon: p.lon + (m * Math.sin(kurs * r)) / (111_320 * Math.cos(p.lat * r)) };
}

export interface PropsStand {
  fz?: SimFahrzeug;
  e?: Einsatz;
  /** Großeinsatz, zu dem der Einsatz gehört */
  gs?: Einsatz;
  mit: SimFahrzeug[];
  partner: PartnerFz[];
  heli: Umfeld["heli"];
}

export function umfeld(o: PropsStand): Umfeld | null {
  return o.fz && o.e ? umfeldVon(o.e, o) : null;
}

/** Wie schnell das Spiel gerade läuft, beim Mitspieler so, wie es der Host sagt. Ist der Host weg, steht das Spiel. */
function spielTempo(): number {
  if (mp.status.rolle !== "client") return sim.wirksamesTempo();
  return mp.status.hostDa && mp.status.verbunden ? (hostTempo() ?? sim.wirksamesTempo()) : 0;
}

/** Ab hier rechnet man nicht weiter: So weit weg zeigt der MSFS keinen anderen Einsatz */
const ANDERE_M = 9_000;

/** Andere Einsätze und fahrende Fahrzeuge rund um den Hubschrauber */
export function welt(o: PropsStand): Welt | null {
  if (!o.fz) return null;
  const st = sim.state, heli = o.heli, eigen = (o.gs ?? o.e)?.id;
  const b = { heli, tempo: spielTempo(), titel: msfsProps.titel, nach, zeit: st.zeit };
  if (!heli) return { ...b, andere: [], fahrende: [] };
  const nah = (p: LatLon): boolean => Number.isFinite(p.lat) && distanceM(heli, p) < ANDERE_M;
  const fz = Object.values(st.fahrzeuge).filter((x) => x.id !== o.fz!.id && nah(x));
  const partner = (st.partnerFz ?? []).filter(nah);
  // wer gehört zu welchem Einsatz (Patienten eines Großeinsatzes zum Großeinsatz)
  const je = new Map<string, { e: Einsatz; mit: SimFahrzeug[]; partner: PartnerFz[] }>();
  const bei = (id: string | null | undefined): { mit: SimFahrzeug[]; partner: PartnerFz[] } | null => {
    const e = id ? st.einsaetze.find((x) => x.id === id) : undefined;
    const basis = e?.gsKind ? (st.einsaetze.find((x) => x.id === e.gsKind!.parent) ?? e) : e;
    if (!basis || basis.id === eigen) return null;
    return je.get(basis.id) ?? je.set(basis.id, { e: basis, mit: [], partner: [] }).get(basis.id)!;
  };
  for (const x of fz) bei(x.einsatzId)?.mit.push(x);
  for (const x of partner) bei(x.einsatzId)?.partner.push(x);
  const andere = [...je.values()].flatMap((x) => umfeldVon(x.e, { mit: x.mit, partner: x.partner, heli }) ?? []).filter((u) => nah(u.bo)).map((u) => ({ ...u, trage: false }));
  andere.sort((a, b) => distanceM(heli, a.bo) - distanceM(heli, b.bo));
  return { ...b, andere, fahrende: fahrende(fz, partner) };
}

/** wohin ein Fahrzeug fährt, das hier nicht mehr gebraucht wird */
function nach(id: string): { ziel: LatLon | null; blau: boolean } {
  const k = id.slice(3);
  const x = id.startsWith("fz:") ? sim.state.fahrzeuge[k] : (sim.state.partnerFz ?? []).find((u) => u.id === k);
  // gleich nach dem Losfahren wird die Strecke noch berechnet, dann steht das Ziel nur in fahrtZiel
  if (x?.phase === "routing" && x.fahrtZiel) return { ziel: x.fahrtZiel.ziel, blau: x.fahrtZiel.blau };
  const z = x?.fahrt?.coords.at(-1);
  return { ziel: z ? { lat: z[1], lon: z[0] } : (x?.heim ?? null), blau: !!x?.blaulicht && !!x.fahrt };
}

function umfeldVon(e: Einsatz, o: Pick<PropsStand, "gs" | "mit" | "partner" | "heli">): Umfeld | null {
  // abgeschlossen: Wer noch dort steht (die Feuerwehr bleibt länger), bleibt auch im MSFS
  const vorbei = e.zustand === "abgeschlossen", da = einheiten(o.mit, o.partner, sim.state.zeit);
  if (vorbei && !da.length) return null;
  const basis = o.gs ?? e;
  if (!Number.isFinite(basis.wahr.lat)) return null;
  // Falsche Adresse: Alle fahren dorthin und suchen, der wahre Ort wird nicht verraten
  const a = basis.adresse;
  const falsch = !!a && !adresseReicht(distanceM(a, basis.wahr), sim.settings.verortungRadius, !!basis.meldung?.adresseFalsch);
  const ort = falsch ? a : basis.wahr;
  return {
    einsatz: basis.id,
    bo: { lat: ort.lat, lon: ort.lon },
    // Großeinsatz, oder der Rettungsdienst wartet auf die Freigabe der Polizei
    br: basis.gs?.br ?? basis.br ?? e.br ?? null,
    trage: !vorbei && !falsch && !e.gs && !e.gsKind,
    einheiten: da,
    heli: o.heli,
    tempo: spielTempo(),
    titel: msfsProps.titel,
    nach,
  };
}

/** Kurzfassung für das Cockpit-Menü: welches Modell wofür, was fehlt, wer gerade dort ist */
export function propsUebersicht(): { modelle: { art: string; titel: string }[]; fehlt: string[]; stehen: number; fahren: number } {
  const arten: FzArt[] = ["rtw", "ktw", "nef", "polizei", "feuerwehr"];
  const m = arten.map((a) => ({ a, t: titelFuer(a, msfsProps.titel, msfsLage.gesperrt).join("“, „") }));
  const st = [...msfsLage.stand].filter(([id]) => !id.startsWith("pat:")).map(([, s]) => s);
  return {
    modelle: m.flatMap((x) => (x.t ? [{ art: ART_NAME[x.a], titel: x.t }] : [])),
    fehlt: [...new Set([...m.filter((x) => !x.t).map((x) => x.a), ...msfsLage.fehlt])].map((a) => ART_NAME[a]),
    stehen: st.filter((s) => s.z === "steht").length,
    fahren: st.filter((s) => s.z !== "steht").length,
  };
}

let letzterAbgleich = 0;
let hoertZu = false;
let neuZeichnen: () => void = () => {};

async function zuhoeren(): Promise<void> {
  if (hoertZu || !inTauri()) return;
  hoertZu = true;
  await listen<{ zulu: number; tag: number; jahr: number; abs: number }>("msfs-zeit", (ev) => {
    msfsZeit.ist = { ...ev.payload, um: Date.now() };
  });
  await listen<string>("msfs-zeit-gesetzt", (ev) => {
    msfsZeit.text = `Uhrzeit an MSFS geschickt: ${ev.payload} – warte auf die Bestätigung …`;
    neuZeichnen();
  });
  await listen<number>("msfs-ausnahme", (ev) => {
    msfsZeit.ausnahmen.push(Number(ev.payload));
    if (msfsZeit.ausnahmen.length > 20) msfsZeit.ausnahmen.shift();
  });
  await listen<[string[], string]>("msfs-props-liste", (ev) => {
    const [l, text] = ev.payload;
    for (const t of l) if (!msfsProps.titel.includes(t)) msfsProps.titel.push(t);
    msfsProps.quelleText = text || `MSFS meldet ${l.length} passende Modelle.`;
    neuZeichnen();
  });
  await listen<{ id: string; ok: boolean; text: string }>("msfs-prop", (ev) => {
    const p = ev.payload;
    protokoll("msfs-fahrzeug", { text: `${p.id} ${p.ok ? "gesetzt" : "nicht gesetzt"}: ${p.text}` });
    msfsProps.meldung = p.ok ? "" : p.text;
    if (p.ok) msfsLage.entsperren(p.text);
    else if (p.id === "test") {
      msfsLage.nichtGesetzt(msfsProps.testTitel, msfsProps.testBis - 60_000);
      msfsProps.testBis = 0;
    } else msfsLage.gescheitert(p.id);
    neuZeichnen();
  });
  // fürs Protokoll: Stürzt der Hubschrauber ab, weil ein Fahrzeug durch ihn fährt?
  await listen("msfs-absturz", () => protokoll("msfs-fahrzeug", { text: "MSFS meldet einen Absturz" }));
  await listen<string>("msfs-prop-spaet", (ev) => msfsLage.entsperren(ev.payload));
  await listen<{ id: string; art: string }>("msfs-prop-fahrt", (ev) => {
    protokoll("msfs-fahrzeug", { text: `${ev.payload.id} Fahrt zu Ende: ${ev.payload.art}` });
    msfsLage.fertig(ev.payload.id, ev.payload.art);
    neuZeichnen();
  });
  // neue Verbindung: der Simulator kennt die alten Objekte nicht mehr
  await listen("msfs-props-neu", () => {
    msfsLage.vergessen();
    msfsProps.testBis = 0;
    msfsProps.gesucht = false;
  });
}

/** Modelle suchen: Community-Ordner (sofort) und die Liste vom Simulator (MSFS 2024) */
export async function propsSuchen(community?: string): Promise<void> {
  if (!inTauri()) return;
  msfsLage.neuVersuchen();
  try {
    const l = await invoke<string[]>("msfs_props_ordner", { community: community || null });
    for (const t of l) if (!msfsProps.titel.includes(t)) msfsProps.titel.push(t);
    if (!msfsProps.quelleText) msfsProps.quelleText = `${l.length} passende Modelle im Community-Ordner.`;
  } catch {
    /* egal */
  }
  await invoke("msfs_props_suchen").catch(() => undefined);
  msfsProps.gesucht = true;
  neuZeichnen();
}

export function propsAn(): boolean {
  return vorgabe().props !== false;
}
export function propsUmschalten(an: boolean): void {
  vorgabeSetzen({ props: an });
  if (!an) msfsLage.allesWeg();
  neuZeichnen();
}

/** Test: Ein Einsatzfahrzeug fährt von links vor den Hubschrauber, bleibt stehen und fährt nach einer Minute weiter */
export function propsTest(pos: (LatLon & { kurs: number }) | null): string {
  const m = (["rtw", "nef", "polizei", "feuerwehr"] as FzArt[]).map((a) => modellFuer(a, msfsProps.titel, msfsLage.gesperrt)).find(Boolean);
  if (!m) return "Kein Modell gefunden. Erst ein Paket installieren, MSFS neu starten, dann „Modelle suchen“.";
  if (!pos) return "Keine Position vom Simulator. Bist du im Flug?";
  const p = versetzt(pos, pos.kurs, 40), quer = (pos.kurs + 90) % 360;
  const paar = (x: LatLon): [number, number] => [x.lat, x.lon];
  msfsProps.testTitel = m.titel;
  msfsProps.testBis = Date.now() + 60_000;
  msfsProps.testWeg = [paar(p), paar(versetzt(p, quer, 70))];
  senden({ was: "setzen", id: "test", titel: m.titel, ...p, kurs: quer, licht: m.licht, blau: true, pfad: [paar(versetzt(p, quer, -70)), paar(p)] });
  return `„${m.titel}“ kommt gleich von links und hält 40 m vor dir. Nach einer Minute fährt es weiter.`;
}

/** Jede Sekunde aus dem Piloten-Interface: Uhrzeit und Fahrzeuge abgleichen */
export function msfsExtraTick(o: PropsStand & { verbunden: boolean; zeitAn: boolean; zeichnen: () => void }): void {
  if (!inTauri()) return;
  neuZeichnen = o.zeichnen;
  void zuhoeren();
  zeitAbgleich(o.zeitAn, o.verbunden);
  if (!o.verbunden) return;
  if (!msfsProps.gesucht) void propsSuchen();
  if (Date.now() - letzterAbgleich < 900) return;
  letzterAbgleich = Date.now();
  if (msfsProps.testBis && Date.now() > msfsProps.testBis) {
    msfsProps.testBis = 0;
    senden({ was: "fahren", id: "test", pfad: msfsProps.testWeg, blau: true });
  }
  if (propsAn()) msfsLage.takt(umfeld(o), welt(o) ?? undefined);
}

/** Download-Seite öffnen (im Programm über den Browser des Systems) */
export function paketSeite(url: string): void {
  if (!inTauri()) {
    window.open(url, "_blank", "noopener");
    return;
  }
  void invoke("link_oeffnen", { url }).catch(() => void navigator.clipboard?.writeText(url));
}
