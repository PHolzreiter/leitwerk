/**
 * Handy als Statusgerät: Das Programm startet einen kleinen Webserver im Heimnetz (Rust, handy.rs).
 * Hier: QR-Code anzeigen, den Stand fürs Handy schicken und Tastendrücke vom Handy ausführen.
 */
import { protokoll } from "../../protokoll";
import { sprechStopp } from "../sprechfunk";
import qrcode from "qrcode-generator";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { buchungName } from "../../data/klinik";
import { store } from "../../data/store";
import { findCode } from "../../sim/codes";
import { sim, type Einsatz, type SimFahrzeug } from "../../sim/engine";
import { inTauri } from "../../platform";
import { openDialog } from "../dialog";
import { el, esc, toast } from "../dom";
import { msfsWetterMeldung, vorgabe, vorgabeSetzen, xpPluginMeldung } from "./flugsim";
import { neustartMerken, neustartOffen, neustartPruefen, neustartVergessen } from "./neustart";
import { funkGeraetTaste } from "./hpg";
import { AKTIONEN, HALTEN, type PilotAktion } from "./tasten";

interface HandyInfo {
  url: string;
  ip: string;
  port: number;
}

let info: HandyInfo | null = null;
let hoertZu = false;
let letzterStand = "";
let ausfuehren: ((a: PilotAktion) => void) | null = null;
let haltenFn: ((a: PilotAktion, an: boolean) => void) | null = null;
let buchHaken: ((befehl: string) => void) | null = null;

/** Läuft der Server fürs Handy (QR-Code wurde gezeigt)? */
export function handyLaeuft(): boolean {
  return !!info;
}

/** Buchen am Handy: Befehle „bu:…“ (Entscheidung, Stichwort, Alter, Dringlichkeit, Krankenhaus) */
export function handyBuchung(f: (befehl: string) => void): void {
  buchHaken = f;
}

/** Wer die Tastendrücke vom Handy ausführt (Piloten-Interface); halten = Sprechtasten (gedrückt/losgelassen) */
export function handyAktionen(f: (a: PilotAktion) => void, halten?: (a: PilotAktion, an: boolean) => void): void {
  ausfuehren = f;
  haltenFn = halten ?? null;
}

/** Port der EFB-App (Server nur auf diesem Rechner), sobald er läuft */
export let efbPort: number | null = null;

/** Server für die LeitWerk-App im EFB-Tablet von MSFS 2024 starten (still, nur 127.0.0.1) */
export async function efbStarten(): Promise<void> {
  if (!inTauri() || efbPort) return;
  try {
    efbPort = await invoke<number>("efb_starten");
    await hoeren();
    letzterStand = "";
    await tabletLinkPruefen();
  } catch (e) {
    console.warn("EFB-App", e);
  }
}

/**
 * LeitWerk im Tablet der HPG H145: Link „LeitWerk“ in der Web-Browser-App des Tablets – ganz von selbst.
 * Gemeldet wird nur, wenn er neu eingetragen wurde (wirkt nach dem nächsten MSFS-Start) oder etwas schiefgeht.
 */
export async function tabletLinkPruefen(community?: string | null): Promise<void> {
  if (!inTauri() || !efbPort) return;
  const v = vorgabe();
  // vorher nachsehen: fehlt die App, obwohl sie eingebaut war, wurde die H145 aktualisiert oder neu installiert
  const vorher = v.tabletApp ? await invoke<{ h145: boolean; app: boolean }>("hpg_tablet_stand", { community: community ?? v.community ?? null, port: efbPort }).catch(() => null) : null;
  const update = !!vorher?.h145 && !vorher.app;
  try {
    const r = await invoke<boolean | null>("hpg_tablet_link", { community: community ?? vorgabe().community ?? null, port: efbPort });
    if (r === true) {
      neustartMerken("h145link", "msfs", update);
      if (!update) toast("H145-Tablet: „LeitWerk“ im Web-Browser eingetragen – wirkt nach dem nächsten Start von MSFS");
    }
  } catch (e) {
    toast(`H145-Tablet: LeitWerk konnte nicht eingetragen werden – ${String((e as Error)?.message ?? e)}`, "error");
  }
  // eingebaute App aktuell halten (z. B. anderer Port, oder nach einer Neuinstallation der H145 wieder einbauen)
  if (v.tabletApp && (await tabletAppSetzen(true, community, true)) && update) {
    neustartMerken("h145app", "msfs", true);
    await neustartPruefen();
    // läuft MSFS gerade, bleibt der Hinweis „einmal neu starten“ stehen (hangar.ts); sonst reicht einmal Bescheid sagen
    if (!neustartOffen("h145app")) toast("Die H145 wurde aktualisiert. LeitWerk ist wieder eingebaut.");
  }
}

/** App „LeitWerk“ neu einbauen (entfernen und wieder einbauen) – falls etwas hängt */
export async function tabletAppNeu(): Promise<void> {
  await tabletAppSetzen(false, null, true);
  await tabletAppSetzen(true, null, true);
  if (!tabletApp.fehler) toast("H145-Tablet: App „LeitWerk“ neu eingebaut – wirkt beim nächsten Start von MSFS");
}

/** Zustand der App „LeitWerk“ im H145-Tablet (für die Anzeige) */
export const tabletApp = { fehler: "" };

/**
 * App „LeitWerk“ ins Tablet der HPG H145 einbauen bzw. entfernen (eigene Datei + eine Zeile in tablet.html).
 * Wirkt beim nächsten Start von MSFS – deshalb am besten vor dem Start einschalten.
 */
export async function tabletAppSetzen(an: boolean, community?: string | null, still = false): Promise<boolean> {
  vorgabeSetzen({ tabletApp: an });
  if (!inTauri()) return false;
  if (!efbPort) await efbStarten();
  if (!efbPort) return false;
  try {
    const r = await invoke<boolean | null>("hpg_tablet_app", { community: community ?? vorgabe().community ?? null, port: efbPort, an });
    tabletApp.fehler = "";
    if (!an) neustartVergessen("h145app");
    else if (r) neustartMerken("h145app");
    if (r === null) {
      if (!still) toast("HPG H145 im Community-Ordner nicht gefunden", "error");
    } else if (r && !still) {
      toast(an ? "H145-Tablet: App „LeitWerk“ eingebaut – erscheint beim nächsten Start von MSFS auf dem Startbildschirm" : "H145-Tablet: App „LeitWerk“ entfernt – ab dem nächsten Start von MSFS");
    } else if (!still) {
      toast(an ? "H145-Tablet: App „LeitWerk“ ist schon eingebaut" : "H145-Tablet: App „LeitWerk“ ist nicht eingebaut");
    }
    return !!r;
  } catch (e) {
    tabletApp.fehler = String((e as Error)?.message ?? e);
    toast(`H145-Tablet: App „LeitWerk“ – ${tabletApp.fehler}`, "error");
    return false;
  }
}

async function starten(): Promise<HandyInfo> {
  if (!inTauri()) throw new Error("Das Handy geht nur im Programm (nicht im Browser)");
  if (info) return info;
  info = await invoke<HandyInfo>("handy_starten");
  await hoeren();
  letzterStand = "";
  return info;
}

/** Tastendrücke vom Handy bzw. von der EFB-App (einmal anmelden) */
async function hoeren(): Promise<void> {
  if (!hoertZu) {
    hoertZu = true;
    await listen<string>("handy-befehl", (ev) => {
      // Buchen und Sprechgruppe wechseln („bu:…“, „gr:1“ / „gr:-1“)
      if (ev.payload.startsWith("bu:") || ev.payload.startsWith("gr:") || ev.payload.startsWith("ka:")) return buchHaken?.(ev.payload);
      // EFB-App: Rückmeldung zum Wetter in MSFS (Test)
      if (ev.payload.startsWith("wx:")) return void msfsWetterMeldung(ev.payload);
      // X-Plane-Plugin „LeitWerk“: Lebenszeichen
      if (ev.payload.startsWith("xp:")) return xpPluginMeldung(ev.payload);
      // TETRA-Funkgerät im X-Plane-Cockpit (Plugin): „tt:<Taste>“ – wie das CARLS
      if (ev.payload.startsWith("tt:")) return funkGeraetTaste(ev.payload.slice(3));
      // Sprechtaste: „funk_an“ / „funk_aus“, solange gehalten jede Sekunde „funk_halt“ (Lebenszeichen)
      const m = /^(\w+)_(an|aus|halt)$/.exec(ev.payload);
      if (m && HALTEN.includes(m[1] as PilotAktion)) return fernTaste(m[1] as PilotAktion, m[2] as "an" | "aus" | "halt");
      const a = ev.payload as PilotAktion;
      if (AKTIONEN.some((x) => x.id === a) && !HALTEN.includes(a)) ausfuehren?.(a);
    });
  }
}

/**
 * Sprechtaste von einem Gerät außerhalb des Fensters (Handy, X-Plane-Plugin, TETRA im Cockpit). Neue Geräte schicken beim
 * Halten jede Sekunde ein Lebenszeichen; bleibt es 2,5 s aus (Verbindung weg, Plugin hängt), endet die Sendung –
 * sonst würde der Kanal bis zu einer Minute belegt. Ältere Geräte ohne Lebenszeichen funktionieren wie bisher.
 */
const fern = new Map<PilotAktion, { seit: number; zuletzt: number; mitLebenszeichen: boolean }>();
function fernTaste(a: PilotAktion, was: "an" | "aus" | "halt"): void {
  const jetzt = Date.now();
  const f = fern.get(a);
  if (was === "aus") {
    if (f) fern.delete(a);
    haltenFn?.(a, false);
    return;
  }
  if (was === "halt") {
    if (f) {
      f.zuletzt = jetzt;
      f.mitLebenszeichen = true;
    }
    return;
  }
  fern.set(a, { seit: jetzt, zuletzt: jetzt, mitLebenszeichen: false });
  haltenFn?.(a, true);
}
setInterval(() => {
  const jetzt = Date.now();
  for (const [a, f] of fern) {
    if (!f.mitLebenszeichen || jetzt - f.zuletzt < 2500) continue;
    fern.delete(a);
    protokoll("sendung", { abbruch: "Sprechtaste am Gerät ohne Lebenszeichen", aktion: a, gehaltenMs: jetzt - f.seit });
    // „Unterbrochen“ auf allen Geräten (mit Ton), dann wie Loslassen
    void sprechStopp("Taste ohne Verbindung");
    haltenFn?.(a, false);
  }
}, 500);

function qrSvg(text: string): string {
  const q = qrcode(0, "M");
  q.addData(text);
  q.make();
  return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
}

export function handyDialog(): void {
  const body = el("div", { class: "plt-handy" });
  body.innerHTML = `<p class="plt-leise">Verbinde …</p>`;
  openDialog({ title: "Handy als Statusgerät", body, actions: [{ label: "Fertig", kind: "primary" }] });
  starten()
    .then((i) => {
      body.innerHTML = `
        <div class="plt-qr">${qrSvg(i.url)}</div>
        <ol class="plt-schritte">
          <li>Handy im <b>selben WLAN</b> wie dieser Rechner.</li>
          <li>QR-Code mit der Kamera scannen – keine App nötig.</li>
          <li>Fragt Windows oder macOS nach dem Netzwerkzugriff für LeitWerk: <b>erlauben</b> (privates Netzwerk).</li>
        </ol>
        <p class="plt-leise">Oder im Browser des Handys öffnen:<br><code>${esc(i.url)}</code></p>`;
    })
    .catch((e) => {
      body.innerHTML = `<p class="plt-warn">${esc(String((e as Error)?.message ?? e))}</p>`;
    });
}

/** Stand fürs Handy (nur wenn der Server läuft und sich etwas geändert hat); funk = Sprechtasten und wer spricht */
export function handyStand(fz: SimFahrzeug | undefined, e: Einsatz | undefined, funk?: { knoepfe: { aktion: string; name: string }[]; kanal: string; sendet: boolean }, mehr?: () => Record<string, unknown>): void {
  if (!info && !efbPort) return;
  const json = JSON.stringify(handyStandBauen(fz, e, funk, mehr));
  if (json === letzterStand) return;
  letzterStand = json;
  void invoke("handy_stand", { json }).catch((err) => {
    console.warn("Handy", err);
    toast("Handy: Stand konnte nicht übergeben werden", "error");
  });
}

/** EKG-Kurven des Patienten für Handy und Tablet (eigene Adresse /ekg – sie ändern sich selten) */
export function handyEkg(k: unknown): void {
  if (!inTauri()) return;
  void invoke("handy_ekg", { json: JSON.stringify(k) }).catch((err) => console.warn("EKG fürs Handy", err));
}

/** Stand fürs Handy als Objekt (auch für Tests) */
export function handyStandBauen(fz: SimFahrzeug | undefined, e: Einsatz | undefined, funk?: { knoepfe: { aktion: string; name: string }[]; kanal: string; sendet: boolean }, mehr?: () => Record<string, unknown>): Record<string, unknown> {
  const st = fz ? sim.statusDef(fz.status) : null;
  const alarmiert = !!fz && !!e && ["alarmWache", "alarmFunk", "alarmiert"].includes(fz.status);
  const c = e ? findCode(e.code ?? undefined) : undefined;
  const kh = e?.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
  const amPatient = !!fz && !!e && ["amBO", "zumZO", "amZO"].includes(fz.status);
  const l = e?.wahr.lage;
  const f = fz?.fahrt;
  const rest = f ? Math.max(0, f.start / 1000 + f.dauer - sim.state.zeit / 1000) : 0;
  const stand = {
    heli: fz ? fz.kurzname || fz.funkrufname : "",
    unter: fz ? `${fz.funkrufname} · ${fz.stationName}` : "",
    hinweis: fz ? "" : "kein Hubschrauber gewählt",
    status: st ? { nummer: st.nummer, name: st.name, farbe: st.farbe } : null,
    alarm: alarmiert && e ? `${c?.beschreibung ?? e.code ?? ((e.meldung?.text ?? "").split(/[.;]/)[0] || "Einsatz")} – ${e.adresse?.label ?? ""}` : "",
    knoepfe: fz
      ? AKTIONEN.filter((a) => a.status).map((a) => {
          const d = sim.statusDef(a.status!);
          return { aktion: a.id, nummer: d.nummer, name: d.name, farbe: d.farbe, aktiv: fz.status === a.status };
        })
      : [],
    flug: fz ? (f ? `Anhalten (${fz.pilot?.flugZiel ?? "Flug"}, noch ${Math.max(1, Math.round(rest / 60))} min)` : "Übungsflug zum nächsten Ziel") : "",
    einsatz: e ? { nummer: e.nummer, stichwort: c?.beschreibung ?? e.code ?? (e.meldung?.text ?? "").split(/[.;]/)[0], adresse: e.adresse?.label ?? "", info: (fz && sim.pilotGsHinweis(fz)?.text) || (e.infoRtw ?? ""), ziel: kh ? kh.kurzname || kh.name : "" } : null,
    patient: amPatient
      ? [
          ...(l?.fall?.kern ? [l.fall.kern] : []),
          ...(e?.wahr.verdacht ? [`Verdacht: ${buchungName(e.wahr.verdacht)}`] : []),
          ...(l?.patienten ?? []).map((p) => `${p.alter < 14 ? "Kind" : p.geschlecht === "w" ? "Frau" : "Mann"} ${p.alter} J. · ${p.sichtung} · ${{ ja: "wach", getruebt: "eingetrübt", nein: "bewusstlos" }[p.bw]}`),
        ]
      : null,
    funk: funk ?? null,
    alarmCode: alarmiert && e ? (e.code ?? "") : "",
    ...(mehr?.() ?? {}),
  };
  return stand;
}
