/**
 * Eingabe im Piloten-Interface: Tasten im Fenster, globale Tastenkürzel (Programm, auch wenn der
 * Flugsimulator vorne ist) und Joystick-Tasten (Gamepad-Schnittstelle des Fensters).
 */
import { inTauri } from "../../platform";
import { JOY, joyCode, joystickNativ, joystickPads } from "../joystick";
import { joyBelegt, tastenBelegung } from "../sprache";
import { hatTaste, tasteBelegen, tastenListe, tasteWeg } from "../sprechTasten";
import { menueOffen, schreibtGerade, spielmenueDavor } from "../tastenSperre";
import { openDialog } from "../dialog";
import { el, esc, toast } from "../dom";
import { AKTIONEN, belegung, belegungSpeichern, HALTEN as NUR_FUNK, STATUS_HALTEN, kuerzelAus, kuerzelName, standardBelegung, tastenName, type Belegung, type PilotAktion } from "./tasten";

/** gehalten werden Sprechtasten und Statustasten */
const HALTEN: PilotAktion[] = [...NUR_FUNK, ...STATUS_HALTEN];

let ausloesen: ((a: PilotAktion, sofort?: boolean) => void) | null = null;
let loslassen: ((a: PilotAktion) => void) | null = null;
let lernt = false;
/** offenes Spielmenü: nur die Sprechtasten wirken */
const gesperrt = (a: PilotAktion): boolean => !NUR_FUNK.includes(a) && spielmenueDavor();

/** gerade gedrückte Halte-Aktionen (Sprechtasten) und von wo */
const gehalten = new Map<PilotAktion, Set<string>>();
/** womit die laufende Halte-Aktion begonnen hat: nur dieses Loslassen beendet sie */
const begonnen = new Map<PilotAktion, string>();

/** Halte-Aktion gedrückt bzw. losgelassen (quelle: Tastencode, Kürzel, Joystick …) – mehrfaches Drücken zählt einmal */
function halten(a: PilotAktion, quelle: string, an: boolean): void {
  const q = gehalten.get(a) ?? new Set<string>();
  const neu = an && !q.has(quelle);
  if (an) q.add(quelle);
  else q.delete(quelle);
  gehalten.set(a, q);
  if (neu && !begonnen.has(a)) {
    begonnen.set(a, quelle);
    ausloesen?.(a);
  } else if (!an && begonnen.get(a) === quelle) {
    begonnen.delete(a);
    loslassen?.(a);
  }
}

/** Halte-Aktionen loslassen, deren Quelle passt (Fenster verliert den Fokus …), ohne Angabe alle */
function allesLoslassen(passt: (quelle: string) => boolean = () => true): void {
  for (const [a, q] of gehalten) for (const quelle of [...q]) if (passt(quelle)) halten(a, quelle, false);
}

// ------------------------------------------------------------------ Tasten im Fenster

function onKey(ev: KeyboardEvent): void {
  if (!ausloesen || lernt || menueOffen()) return;
  if (ev.repeat && !schreibtGerade(ev.target)) {
    // gehaltene Sprechtaste: Wiederholungen nicht weitergeben (Leertaste würde sonst Knöpfe drücken)
    const b0 = belegung();
    if ((Object.keys(b0.taste) as PilotAktion[]).some((k) => hatTaste(b0.taste[k], ev.code) && HALTEN.includes(k))) ev.preventDefault();
    return;
  }
  if (ev.repeat) return;
  // in Feldern gehört die Tastatur dem Schreiben; Joystick-Tasten wirken weiter
  if (!ev.code.startsWith(JOY) && (schreibtGerade(ev.target) || (ev.target as HTMLElement | null)?.tagName === "SELECT")) return;
  if (document.querySelector(".dlg-overlay")) return;
  // rechte Strg und rechte Wahltaste/AltGr können selbst Sprechtaste sein
  if (!["AltRight", "ControlRight"].includes(ev.code) && (ev.ctrlKey || ev.metaKey || ev.altKey)) return;
  const b = belegung();
  const a = (Object.keys(b.taste) as PilotAktion[]).find((k) => hatTaste(b.taste[k], ev.code));
  if (!a || gesperrt(a)) return;
  // EKG-Ausdruck groß: dort sind die Zifferntasten zum Zoomen da (die 0) – ein Vertippen soll keinen Status senden
  if (!NUR_FUNK.includes(a) && !ev.code.startsWith(JOY) && document.querySelector(".lwm-weg")) return;
  ev.preventDefault();
  if (HALTEN.includes(a)) halten(a, ev.code, true);
  else ausloesen(a);
}

function onKeyUp(ev: KeyboardEvent): void {
  const b = belegung();
  const a = (Object.keys(b.taste) as PilotAktion[]).find((k) => hatTaste(b.taste[k], ev.code));
  if (!a || !HALTEN.includes(a)) return;
  ev.preventDefault();
  halten(a, ev.code, false);
}

/** ohne Fokus kommt kein Loslassen mehr an (Kürzel, Handy und unter Windows der Joystick melden es weiter) */
const onBlur = () => allesLoslassen((q) => q !== "global" && q !== "handy" && !q.startsWith("joy:") && !(q.startsWith(JOY) && joystickNativ()));

// ------------------------------------------------------------------ globale Kürzel (Tauri)

let globalAktiv: string[] = [];

async function globalAbmelden(): Promise<void> {
  if (!inTauri() || !globalAktiv.length) return;
  try {
    const gs = await import("@tauri-apps/plugin-global-shortcut");
    await gs.unregister(globalAktiv);
  } catch (e) {
    console.warn("Globale Kürzel abmelden", e);
  }
  globalAktiv = [];
}

async function globalAnmelden(): Promise<void> {
  await globalAbmelden();
  const b = belegung();
  if (!inTauri() || !b.globalAn || !ausloesen) return;
  try {
    const gs = await import("@tauri-apps/plugin-global-shortcut");
    for (const a of Object.keys(b.global) as PilotAktion[]) {
      const k = b.global[a];
      if (!k) continue;
      try {
        await gs.register(k, (ev) => {
          if (lernt || (ev.state === "Pressed" && (menueOffen() || gesperrt(a)))) return;
          if (HALTEN.includes(a)) halten(a, "global", ev.state === "Pressed");
          else if (ev.state === "Pressed") ausloesen?.(a);
        });
        globalAktiv.push(k);
      } catch (e) {
        console.warn("Kürzel belegt", k, e);
        toast(`Tastenkürzel ${kuerzelName(k)} ist schon von einem anderen Programm belegt`, "error");
      }
    }
  } catch (e) {
    console.warn("Globale Kürzel", e);
  }
}

// ------------------------------------------------------------------ Joystick

let joyTimer: number | undefined;
const gedrueckt = new Map<string, boolean>();

function joyAbfragen(): void {
  const pads = joystickPads();
  const b = belegung();
  for (const p of pads) {
    if (!p) continue;
    p.buttons.forEach((btn, i) => {
      const k = `${p.id}#${i}`;
      const war = gedrueckt.get(k) ?? false;
      gedrueckt.set(k, btn.pressed);
      if (btn.pressed === war || lernt || !ausloesen || (btn.pressed && menueOffen())) return;
      // Sprechtasten stehen in „taste“; derselbe Code wie in onKey, so zählt ein Druck auf beiden Wegen einmal
      const code = joyCode(p.id, i);
      // wird gerade in den Einstellungen belegt: nicht gleich senden
      if (btn.pressed && (tastenBelegung.joy === code || document.querySelector(".l-key.fang"))) return;
      const funk = NUR_FUNK.find((x) => hatTaste(b.taste[x], code));
      const a = funk ?? (Object.keys(b.joy) as PilotAktion[]).find((x) => b.joy[x]?.geraet === p.id && b.joy[x]?.taste === i);
      if (!a || (btn.pressed && gesperrt(a))) return;
      if (HALTEN.includes(a)) halten(a, funk ? code : `joy:${k}`, btn.pressed);
      else if (btn.pressed) ausloesen(a);
    });
  }
}

/** Wartet auf den nächsten Tastendruck an irgendeinem Joystick */
function joyLernen(abbruch: AbortSignal): Promise<{ geraet: string; taste: number } | null> {
  return new Promise((resolve) => {
    const vorher = new Map<string, boolean>();
    for (const p of joystickPads()) if (p) p.buttons.forEach((b, i) => vorher.set(`${p.id}#${i}`, b.pressed));
    const t = window.setInterval(() => {
      if (abbruch.aborted) {
        window.clearInterval(t);
        return resolve(null);
      }
      for (const p of joystickPads()) {
        if (!p) continue;
        for (let i = 0; i < p.buttons.length; i++) {
          const k = `${p.id}#${i}`;
          if (p.buttons[i].pressed && !vorher.get(k)) {
            window.clearInterval(t);
            gedrueckt.set(k, true);
            return resolve({ geraet: p.id, taste: i });
          }
          vorher.set(k, p.buttons[i].pressed);
        }
      }
    }, 40);
  });
}

// ------------------------------------------------------------------ HPG H145: CARLS-Funkgerät im Cockpit

let carlsLerner: ((w: number) => void) | null = null;
export let letzterCarls = 0;

/** Taste am CARLS-Funkgerät (über die Tablet-Mission, hpg.ts) */
export function carlsEmpfangen(w: number): void {
  // nur die Tasten 1–9 (−1 = zurückgesetzt, 0 = nichts gedrückt)
  if (!(w >= 1 && w <= 9)) return;
  letzterCarls = w;
  if (carlsLerner) return carlsLerner(w);
  if (lernt || !ausloesen) return;
  const b = belegung();
  const a = (Object.keys(b.carls) as PilotAktion[]).find((k) => b.carls[k] === w);
  // die Tasten im Cockpit melden kein Loslassen: Status gleich senden
  if (a) ausloesen(a, true);
}

/** CARLS: wird gerade eine Taste angelernt? (dann jeden Druck sofort weitergeben) */
export function carlsLernt(): boolean {
  return !!carlsLerner || lernt;
}

/** CARLS: welche Aktion liegt auf dieser Ziffer? */
export function carlsAktion(w: number): PilotAktion | undefined {
  const b = belegung();
  return (Object.keys(b.carls) as PilotAktion[]).find((k) => b.carls[k] === w);
}

// ------------------------------------------------------------------ Start/Stopp

/** Handy: Sprechtaste gedrückt bzw. losgelassen */
export function handyHalten(a: PilotAktion, an: boolean): void {
  if (NUR_FUNK.includes(a)) halten(a, "handy", an);
}

export function eingabeStarten(f: (a: PilotAktion, sofort?: boolean) => void, los?: (a: PilotAktion) => void): void {
  ausloesen = f;
  loslassen = los ?? null;
  document.addEventListener("keydown", onKey);
  document.addEventListener("keyup", onKeyUp);
  window.addEventListener("blur", onBlur);
  void globalAnmelden();
  window.clearInterval(joyTimer);
  joyTimer = window.setInterval(joyAbfragen, 50);
}

export function eingabeStoppen(): void {
  allesLoslassen();
  ausloesen = null;
  loslassen = null;
  document.removeEventListener("keydown", onKey);
  document.removeEventListener("keyup", onKeyUp);
  window.removeEventListener("blur", onBlur);
  void globalAbmelden();
  window.clearInterval(joyTimer);
  joyTimer = undefined;
}

// ------------------------------------------------------------------ Belegen

const kurzGeraet = (id: string) => id.replace(/\s*\(.*?\)\s*/g, " ").trim().slice(0, 28) || "Joystick";

export function tastenDialog(): void {
  let b: Belegung = belegung();
  const body = el("div", { class: "plt-tasten" });
  let abbruch: AbortController | null = null;
  const zeichnen = () => {
    body.innerHTML = `
      <p class="plt-leise">Klick auf ein Feld und drück dann die gewünschte Taste. <b>Entf</b> löscht die Belegung, <b>Esc</b> bricht ab. Sprechtasten: je Gerät eine Taste (Tastatur, Joystick).</p>
      <label class="plt-check"><input type="checkbox" class="plt-global-an" ${b.globalAn ? "checked" : ""}${inTauri() ? "" : " disabled"}> Globale Tastenkürzel – funktionieren auch, wenn der Flugsimulator im Vordergrund ist${inTauri() ? "" : " (nur im Programm, nicht im Browser)"}</label>
      <table class="plt-tasten-tab"><thead><tr><th>Aktion</th><th>Taste im Fenster</th><th>Global</th><th>Joystick</th><th>H145-Funkgerät</th></tr></thead><tbody></tbody></table>
      <p class="plt-leise plt-klein">Globale Kürzel brauchen eine Zusatztaste (Strg, Alt, Umschalt) – sonst wären die Ziffern im ganzen System belegt. Joystick: die Taste einmal drücken, während das Feld blinkt. Unter Windows erkennt LeitWerk Joystick-Tasten auch, wenn der Flugsimulator vorne ist; am Mac nur, solange LeitWerk vorne ist. Joystick-Tasten lassen sich auch bei „Taste im Fenster“ und überall in den Einstellungen belegen (Funktaste, Spracheingabe, Kürzel). H145-Funkgerät: die Ziffertasten am CARLS-Funkgerät in der Mittelkonsole der HPG H145 (im Tablet muss die Mission „LeitWerk Leitstelle“ laufen); anklicken und dann die Taste im Cockpit drücken.</p>`;
    body.querySelector<HTMLInputElement>(".plt-global-an")!.addEventListener("change", (ev) => {
      b = { ...b, globalAn: (ev.target as HTMLInputElement).checked };
    });
    const tb = body.querySelector("tbody")!;
    for (const a of AKTIONEN) {
      const tr = el("tr");
      tr.innerHTML = `<td>${esc(a.name)}</td>`;
      const knopf = (td: HTMLElement, text: string, art: "taste" | "global" | "joy" | "carls", code?: string) => {
        const btn = el("button", { class: "plt-taste-feld" }, text);
        btn.addEventListener("click", () => lernen(btn, a.id, art, code));
        td.appendChild(btn);
      };
      const feld = (text: string, art: "taste" | "global" | "joy" | "carls") => {
        const td = el("td");
        knopf(td, text, art);
        tr.appendChild(td);
      };
      // Sprechtaste: je Gerät eine, jede für sich änderbar und löschbar
      const sprech = (art: "taste" | "joy") => {
        const td = el("td");
        const codes = tastenListe(b.taste[a.id]).filter((c) => c.startsWith(JOY) === (art === "joy"));
        for (const c of codes) knopf(td, tastenName(c), art, c);
        if (!codes.length) knopf(td, "–", art);
        else if (art === "joy") knopf(td, "+ weiterer Joystick", art);
        tr.appendChild(td);
      };
      const halteTaste = NUR_FUNK.includes(a.id);
      if (halteTaste) sprech("taste");
      else feld(tastenName(b.taste[a.id]), "taste");
      feld(kuerzelName(b.global[a.id]), "global");
      const j = b.joy[a.id];
      if (halteTaste) sprech("joy");
      else feld(j ? `${kurzGeraet(j.geraet)} · Taste ${j.taste + 1}` : "–", "joy");
      const c = b.carls[a.id];
      if (a.id !== "fliegen" && !HALTEN.includes(a.id)) feld(c !== undefined ? `Wert ${c}` : "–", "carls");
      else tr.appendChild(el("td"));
      tb.appendChild(tr);
    }
  };
  /** Taste gehört ab jetzt einer anderen Aktion: überall sonst entfernen */
  const freimachen = (code: string) => {
    for (const k of Object.keys(b.taste) as PilotAktion[]) if (hatTaste(b.taste[k], code)) b.taste[k] = tasteWeg(b.taste[k], code);
    for (const k of Object.keys(b.joy) as PilotAktion[]) if (joyCode(b.joy[k]!.geraet, b.joy[k]!.taste) === code) delete b.joy[k];
  };
  /** code: diese Taste der Sprechtaste wurde angeklickt (Entf löscht nur sie) */
  const lernen = (btn: HTMLButtonElement, a: PilotAktion, art: "taste" | "global" | "joy" | "carls", code?: string) => {
    abbruch?.abort();
    body.querySelectorAll(".plt-taste-feld.lernt").forEach((x) => x.classList.remove("lernt"));
    btn.classList.add("lernt");
    btn.textContent = art === "joy" ? "Joystick-Taste drücken …" : art === "carls" ? "Taste am Funkgerät im Cockpit drücken …" : "Taste drücken …";
    lernt = true;
    const ende = () => {
      lernt = false;
      carlsLerner = null;
      document.removeEventListener("keydown", key, true);
      abbruch?.abort();
      abbruch = null;
      zeichnen();
    };
    const key = (ev: KeyboardEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.key === "Escape") return ende();
      if (ev.key === "Delete" || ev.key === "Backspace") {
        if (NUR_FUNK.includes(a) && (art === "taste" || art === "joy")) {
          if (code) b.taste[a] = tasteWeg(b.taste[a], code);
        } else if (art === "taste") delete b.taste[a];
        else if (art === "global") delete b.global[a];
        else if (art === "carls") delete b.carls[a];
        else delete b.joy[a];
        return ende();
      }
      if (art === "taste") {
        joyBelegt(ev.code);
        if (["Shift", "Control", "Alt", "Meta"].includes(ev.key)) return;
        // die Sprechtaste hat sie schon: nichts ändern
        if (hatTaste(b.taste[a], ev.code)) return ende();
        freimachen(ev.code);
        b.taste[a] = NUR_FUNK.includes(a) ? tasteBelegen(b.taste[a], ev.code) : ev.code;
        return ende();
      }
      if (art === "global") {
        if (["Shift", "Control", "Alt", "Meta"].includes(ev.key)) return;
        const k = kuerzelAus(ev);
        if (!k) {
          btn.textContent = "mit Strg/Alt/Umschalt (oder F-Taste)";
          return;
        }
        for (const x of Object.keys(b.global) as PilotAktion[]) if (b.global[x] === k) delete b.global[x];
        b.global[a] = k;
        return ende();
      }
    };
    document.addEventListener("keydown", key, true);
    if (art === "carls") {
      carlsLerner = (w) => {
        for (const x of Object.keys(b.carls) as PilotAktion[]) if (b.carls[x] === w) delete b.carls[x];
        b.carls[a] = w;
        ende();
      };
    }
    if (art === "joy") {
      abbruch = new AbortController();
      void joyLernen(abbruch.signal).then((j) => {
        if (!j) return;
        const jc = joyCode(j.geraet, j.taste);
        freimachen(jc);
        if (NUR_FUNK.includes(a)) b.taste[a] = tasteBelegen(b.taste[a], jc);
        else b.joy[a] = j;
        ende();
      });
    }
  };
  zeichnen();
  // während des Belegens keine globalen Kürzel (sonst kommt der Tastendruck hier nicht an)
  void globalAbmelden();
  const wache = window.setInterval(() => {
    if (body.isConnected) return;
    window.clearInterval(wache);
    abbruch?.abort();
    lernt = false;
    if (ausloesen) void globalAnmelden();
  }, 300);
  openDialog({
    title: "Tasten und Joystick",
    body,
    wide: true,
    actions: [
      {
        label: "Standard",
        kind: "plain",
        onClick: () => {
          b = standardBelegung();
          zeichnen();
          return false;
        },
      },
      { label: "Abbrechen", kind: "plain", onClick: () => { abbruch?.abort(); lernt = false; } },
      {
        label: "Speichern",
        kind: "primary",
        onClick: () => {
          abbruch?.abort();
          lernt = false;
          belegungSpeichern(b);
          toast("Tastenbelegung gespeichert");
        },
      },
    ],
  });
}
