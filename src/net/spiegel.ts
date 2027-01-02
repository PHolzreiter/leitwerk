/**
 * Spiegel des Simulationszustands: Änderungen („Delta“) bauen und anwenden.
 * Genutzt vom Multiplayer (Host → Mitspieler) und von weiteren Programmfenstern (Hauptfenster → Nebenfenster).
 */
import { letzteChatNr, sim, type Einsatz, type Fahrt, type PartnerFz, type SimFahrzeug, type SimState } from "../sim/engine";

export type Nachricht = { t: string; [k: string]: unknown };

/** So viele der neuesten Einträge schickt eine Änderung höchstens. Kommen weniger, ist das die ganze Liste (z. B. nach „Neue Simulation“) */
const FUNK_MAX = 60;
const GESPRAECHE_MAX = 40;
/** Statusänderungen: bei mehr neuen (Schichtwechsel) schickt der Host alle neuen */
const STATUS_MAX = 80;

function fzSchluessel(fz: SimFahrzeug): string {
  const { lat: _a, lon: _b, fahrt: _c, ...rest } = fz;
  return JSON.stringify(rest);
}

function leer() {
  return {
    fz: new Map<string, string>(),
    fahrt: new Map<string, unknown>(),
    pos: new Map<string, string>(),
    ein: new Map<string, string>(),
    einFp: new Map<string, string>(),
    ktFp: new Map<string, string>(),
    einIds: "",
    fzIds: "",
    funk: "",
    chat: 0,
    shuttles: "[]",
    funkG: "",
    kt: new Map<string, string>(),
    ktIds: "",
    partner: "",
    partnerFahrt: new Map<string, string>(),
    khBel: "",
    statusLog: "",
    statusLetzter: undefined as unknown,
    echt: "",
  };
}

/** Woran man eine Fahrt wiedererkennt, ohne die Route zu vergleichen */
const fahrtNr = (f: Fahrt): string => `${f.start}|${f.dauer}|${f.coords.length}`;

/** Merkt sich, was schon geschickt wurde, und baut daraus die nächste Änderung */
export class DeltaBauer {
  private c = leer();

  leeren(): void {
    this.c = leer();
  }

  /** Stand merken, ohne etwas zu schicken (nach einem vollständigen Abgleich) */
  merken(): void {
    this.leeren();
    this.bauen();
  }

  bauen(): Nachricht {
    const st = sim.state;
    const c = this.c;
    const fz: SimFahrzeug[] = [];
    const pos: [string, number, number][] = [];
    for (const f of Object.values(st.fahrzeuge)) {
      const k = fzSchluessel(f);
      if (c.fz.get(f.id) !== k || c.fahrt.get(f.id) !== f.fahrt) {
        fz.push(f);
        c.fz.set(f.id, k);
        c.fahrt.set(f.id, f.fahrt);
        c.pos.set(f.id, `${f.lat},${f.lon}`);
        continue;
      }
      const p = `${f.lat},${f.lon}`;
      if (c.pos.get(f.id) !== p) {
        pos.push([f.id, f.lat, f.lon]);
        c.pos.set(f.id, p);
      }
    }
    const fzIds = Object.keys(st.fahrzeuge).join(",");
    const ein: Einsatz[] = [];
    for (const e of st.einsaetze) {
      // abgeschlossene Einsätze ändern sich kaum: erst einen billigen Fingerabdruck prüfen
      if (e.zustand === "abgeschlossen") {
        const fp = `${e.protokoll.length}|${e.anruf?.gespraech.length}|${e.anruf?.status}|${e.code}|${e.infoRtw}|${e.infoIntern}|${e.adresse?.label}|${e.telefon}|${JSON.stringify(e.partner ?? null)}|${JSON.stringify(e.partnerDa ?? null)}`;
        if (c.einFp.get(e.id) === fp && c.ein.has(e.id)) continue;
        c.einFp.set(e.id, fp);
      }
      const k = JSON.stringify(e);
      if (c.ein.get(e.id) !== k) {
        ein.push(e);
        c.ein.set(e.id, k);
      }
    }
    const einIds = st.einsaetze.map((e) => e.id).join(",");
    const funkTop = st.funk.slice(0, FUNK_MAX);
    const funkKey = JSON.stringify(funkTop);
    const d: Nachricht = {
      t: "delta",
      spielId: st.spielId,
      taten: st.taten,
      zeit: st.zeit,
      tempo: st.tempo,
      laeuft: st.laeuft,
      wirkTempo: sim.wirksamesTempo(),
      wetter: st.wetter,
      naechster: st.naechster,
      zaehler: st.zaehler,
      funkZaehler: st.funkZaehler,
      lobby: !!st.lobby,
      wetterEchtStand: st.wetterEchtStand ?? null,
      funkSendet: st.funkSendet ?? null,
      funkWartet: st.funkWartet ?? null,
    };
    const echtKey = st.wetterEcht?.length ? `${st.wetterEcht[0].t}|${st.wetterEcht.length}` : "-";
    if (echtKey !== c.echt) {
      d.wetterEcht = st.wetterEcht ?? null;
      c.echt = echtKey;
    }
    if (fz.length) d.fz = fz;
    if (pos.length) d.pos = pos;
    if (fzIds !== c.fzIds) {
      d.fzIds = Object.keys(st.fahrzeuge);
      c.fzIds = fzIds;
    }
    if (ein.length) d.ein = ein;
    if (einIds !== c.einIds) {
      d.einIds = st.einsaetze.map((e) => e.id);
      c.einIds = einIds;
    }
    if (funkKey !== c.funk) {
      d.funk = funkTop;
      c.funk = funkKey;
    }
    const gTop = (st.funkGespraeche ?? []).slice(0, GESPRAECHE_MAX);
    const gKey = JSON.stringify(gTop);
    if (gKey !== c.funkG) {
      d.funkG = gTop;
      d.funkGZaehler = st.funkGZaehler;
      c.funkG = gKey;
    }
    // Krankentransporte: geänderte Aufträge und die Reihenfolge
    const kt: unknown[] = [];
    for (const k of st.kt ?? []) {
      if (k.status === "erledigt" || k.status === "storniert") {
        const fp = `${k.status}|${k.protokoll.length}|${k.anruf?.gespraech.length}|${k.anruf?.status}`;
        if (c.ktFp.get(k.id) === fp && c.kt.has(k.id)) continue;
        c.ktFp.set(k.id, fp);
      }
      const key = JSON.stringify(k);
      if (c.kt.get(k.id) !== key) {
        kt.push(k);
        c.kt.set(k.id, key);
      }
    }
    if (kt.length) d.kt = kt;
    const ktIds = (st.kt ?? []).map((k) => k.id).join(",");
    if (ktIds !== c.ktIds) {
      d.ktIds = (st.kt ?? []).map((k) => k.id);
      c.ktIds = ktIds;
    }
    d.ktZaehler = st.ktZaehler;
    // wer die Host-Rolle übernimmt, darf die Daueraufträge nicht noch einmal anlegen
    d.ktDauerTag = st.ktDauerTag ?? null;
    // ebenso Belegung, Partner-Nummern und Spielhilfen genau dort fortsetzen, wo der alte Host war
    d.khGrundZeit = st.khGrundZeit ?? null;
    d.partnerZaehler = st.partnerZaehler ?? null;
    d.hilfe = st.hilfe ?? null;
    // Großeinsatz: Pendelfahrzeuge für Hubschrauber-Teams (mit Route, die Karte zeichnet daraus)
    const sKeyGs = JSON.stringify(st.gsShuttles ?? []);
    if (sKeyGs !== c.shuttles) {
      d.gsShuttles = st.gsShuttles ?? [];
      c.shuttles = sKeyGs;
    }
    // Partner-Fahrzeuge (wenige): Position und Phase, die Route nur einmal je Fahrt (fürs Zufahren im Flugsimulator)
    const pf = (st.partnerFz ?? []).map((u) => ({ ...u, fahrt: null, fahrtNr: u.fahrt ? fahrtNr(u.fahrt) : null }));
    const pKey = JSON.stringify(pf);
    if (pKey !== c.partner) {
      d.partnerFz = pf;
      const neu = (st.partnerFz ?? []).filter((u) => u.fahrt && c.partnerFahrt.get(u.id) !== fahrtNr(u.fahrt));
      if (neu.length) d.partnerFahrt = Object.fromEntries(neu.map((u) => [u.id, u.fahrt]));
      c.partnerFahrt = new Map((st.partnerFz ?? []).flatMap((u) => (u.fahrt ? [[u.id, fahrtNr(u.fahrt)] as [string, string]] : [])));
      c.partner = pKey;
    }
    const kb = JSON.stringify(st.khBelegung ?? {});
    if (kb !== c.khBel) {
      d.khBelegung = st.khBelegung ?? {};
      c.khBel = kb;
    }
    // Statusänderungen: die letzten (der Spiegel hängt sie an)
    const sl = st.statusLog ?? [];
    const sKey = `${sl.length}|${sl[sl.length - 1]?.zeit ?? 0}|${sl[sl.length - 1]?.fzId ?? ""}`;
    if (sKey !== c.statusLog) {
      // beim ersten Mal (letzter nicht gefunden) alles
      d.statusLog = sl.slice(-Math.max(STATUS_MAX, sl.length - 1 - sl.lastIndexOf(c.statusLetzter as (typeof sl)[number])));
      c.statusLog = sKey;
      c.statusLetzter = sl[sl.length - 1];
    }
    const chatN = letzteChatNr(st.chat);
    if (chatN !== c.chat) {
      d.chat = st.chat;
      c.chat = chatN;
    }
    return d;
  }
}

/** Objekt behalten (die Oberfläche hält Verweise darauf), aber genau den neuen Inhalt geben: Was es nicht mehr gibt, fällt weg */
function ersetzen<T extends object>(alt: T, neu: T): T {
  if (alt === neu) return alt;
  for (const k of Object.keys(alt) as (keyof T)[]) if (!(k in neu)) delete alt[k];
  return Object.assign(alt, neu);
}

/** Wie schnell das Spiel beim Host wirklich läuft; null = noch nicht gemeldet (ältere Version) */
let tempoVomHost: number | null = null;
export const hostTempo = (): number | null => tempoVomHost;

/** Änderung auf den eigenen (gespiegelten) Zustand anwenden */
export function deltaAnwenden(d: Nachricht): void {
  const st = sim.state;
  tempoVomHost = typeof d.wirkTempo === "number" ? d.wirkTempo : null;
  Object.assign(st, {
    spielId: d.spielId,
    taten: d.taten,
    zeit: d.zeit,
    tempo: d.tempo,
    laeuft: d.laeuft,
    wetter: d.wetter,
    naechster: d.naechster,
    zaehler: d.zaehler,
    funkZaehler: d.funkZaehler,
    lobby: !!d.lobby,
    wetterEchtStand: (d.wetterEchtStand as SimState["wetterEchtStand"]) ?? undefined,
    funkSendet: (d.funkSendet as SimState["funkSendet"]) ?? null,
    funkWartet: (d.funkWartet as SimState["funkWartet"]) ?? null,
  });
  if (d.wetterEcht !== undefined) st.wetterEcht = (d.wetterEcht as SimState["wetterEcht"]) ?? undefined;
  for (const f of (d.fz as SimFahrzeug[] | undefined) ?? []) {
    if (st.fahrzeuge[f.id]) ersetzen(st.fahrzeuge[f.id], f);
    else st.fahrzeuge[f.id] = f;
  }
  for (const [id, lat, lon] of (d.pos as [string, number, number][] | undefined) ?? []) {
    const f = st.fahrzeuge[id];
    if (f) {
      f.lat = lat;
      f.lon = lon;
    }
  }
  if (d.fzIds) {
    const ids = new Set(d.fzIds as string[]);
    for (const id of Object.keys(st.fahrzeuge)) if (!ids.has(id)) delete st.fahrzeuge[id];
  }
  if (d.ein || d.einIds) {
    const map = new Map(st.einsaetze.map((e) => [e.id, e]));
    for (const e of (d.ein as Einsatz[] | undefined) ?? []) {
      const alt = map.get(e.id);
      if (alt) ersetzen(alt, e);
      else map.set(e.id, e);
    }
    const order = (d.einIds as string[] | undefined) ?? st.einsaetze.map((e) => e.id).concat(((d.ein as Einsatz[]) ?? []).map((e) => e.id).filter((id) => !st.einsaetze.some((x) => x.id === id)));
    st.einsaetze = order.map((id) => map.get(id)).filter((e): e is Einsatz => !!e);
  }
  if (d.funk) {
    // Funk: die neuesten Meldungen kommen vom Host, ältere bleiben erhalten
    const neu = d.funk as SimState["funk"];
    const ids = new Set(neu.map((f) => f.id));
    st.funk = [...neu, ...(neu.length < FUNK_MAX ? [] : st.funk).filter((f) => !ids.has(f.id) && f.id < (neu[neu.length - 1]?.id ?? 0))].slice(0, 300);
  }
  if (d.funkG) {
    // Funkgespräche: die neuesten kommen vom Host (Objekte behalten), ältere bleiben erhalten
    const neu = d.funkG as NonNullable<SimState["funkGespraeche"]>;
    const alt = new Map((st.funkGespraeche ?? []).map((g) => [g.id, g]));
    const min = neu[neu.length - 1]?.id ?? 0;
    st.funkGespraeche = [
      ...neu.map((g) => (alt.has(g.id) ? ersetzen(alt.get(g.id)!, g) : g)),
      ...(neu.length < GESPRAECHE_MAX ? [] : (st.funkGespraeche ?? [])).filter((g) => g.id < min),
    ].slice(0, 150);
    st.funkGZaehler = d.funkGZaehler as number;
  }
  if (d.kt || d.ktIds) {
    const liste = st.kt ?? [];
    const nachId = new Map(liste.map((k) => [k.id, k]));
    for (const k of (d.kt as NonNullable<SimState["kt"]> | undefined) ?? []) {
      const alt = nachId.get(k.id);
      if (alt) ersetzen(alt, k);
      else nachId.set(k.id, k);
    }
    const ids = (d.ktIds as string[] | undefined) ?? liste.map((k) => k.id);
    st.kt = ids.map((id) => nachId.get(id)).filter((k): k is NonNullable<typeof k> => !!k);
  }
  if (typeof d.ktZaehler === "number") st.ktZaehler = d.ktZaehler;
  if (d.ktDauerTag !== undefined) st.ktDauerTag = (d.ktDauerTag as number | null) ?? undefined;
  if (d.khGrundZeit !== undefined) st.khGrundZeit = (d.khGrundZeit as number | null) ?? undefined;
  if (d.partnerZaehler !== undefined) st.partnerZaehler = (d.partnerZaehler as number | null) ?? undefined;
  if (d.hilfe !== undefined) st.hilfe = (d.hilfe as SimState["hilfe"] | null) ?? undefined;
  if (d.gsShuttles) st.gsShuttles = d.gsShuttles as SimState["gsShuttles"];
  if (d.partnerFz) {
    const neu = (d.partnerFahrt ?? {}) as Record<string, Fahrt>;
    const alt = new Map((st.partnerFz ?? []).map((u) => [u.id, u.fahrt]));
    st.partnerFz = (d.partnerFz as (PartnerFz & { fahrtNr?: string | null })[]).map(({ fahrtNr: nr, ...u }) => {
      const f = neu[u.id] ?? alt.get(u.id);
      return { ...u, fahrt: nr && f && fahrtNr(f) === nr ? f : null };
    });
  }
  if (d.khBelegung) st.khBelegung = d.khBelegung as SimState["khBelegung"];
  if (d.chat) st.chat = d.chat as SimState["chat"];
  if (d.statusLog) {
    const neu = d.statusLog as NonNullable<SimState["statusLog"]>;
    const ab = neu[0]?.zeit ?? Infinity;
    // zur selben Zeit wie der erste geschickte (Schichtwechsel): behalten, was nicht mitgekommen ist
    const id = (x: (typeof neu)[number]) => `${x.zeit}|${x.fzId}|${x.nach}`;
    const da = new Set(neu.filter((x) => x.zeit === ab).map(id));
    st.statusLog = [...(neu.length < STATUS_MAX ? [] : (st.statusLog ?? [])).filter((x) => x.zeit < ab || (x.zeit === ab && !da.has(id(x)))), ...neu].slice(-500);
  }
  sim.notify();
}

/** Vollständigen Stand übernehmen, vorhandene Objekte dabei weiterverwenden */
export function zustandUebernehmen(neu: SimState): void {
  const alt = sim.state;
  const fz: SimState["fahrzeuge"] = {};
  for (const [id, f] of Object.entries(neu.fahrzeuge)) fz[id] = alt.fahrzeuge[id] ? ersetzen(alt.fahrzeuge[id], f) : f;
  const altEin = new Map(alt.einsaetze.map((e) => [e.id, e]));
  const ein = neu.einsaetze.map((e) => (altEin.has(e.id) ? ersetzen(altEin.get(e.id)!, e) : e));
  sim.state = { ...neu, fahrzeuge: fz, einsaetze: ein, chat: neu.chat ?? [] };
  sim.neuerZweig();
}
