/** Fenster „Discord-Konto“: anmelden, auf die Bestätigung im Browser warten, trennen. Dazu die Karte für „Meine Tickets“. */
import {
  SEITE_DATENSCHUTZ,
  SEITE_DISCORD,
  SEITE_KONTO,
  browserOeffnen,
  kontoMoeglich,
  laufenderVersuch,
  onVersuch,
  seiteOeffnen,
  trennen,
  verbinden,
  verbindenAbbrechen,
} from "../net/konto";
import { konto, onKonto } from "../net/kontoSpeicher";
import { confirmDialog, openDialog, type DialogHandle } from "./dialog";
import { el, toast } from "./dom";

/** „Bauli | LW-001“ oder nur der Name */
export function kontoName(): string {
  const k = konto();
  return k ? [k.name, k.nummer].filter(Boolean).join(" | ") : "";
}

/** Seite öffnen; klappt das nicht, die Adresse kopieren */
export async function seiteZeigen(url: string): Promise<string> {
  if (await seiteOeffnen(url)) return "Im Browser geöffnet";
  await navigator.clipboard?.writeText(url).catch(() => undefined);
  return `Adresse kopiert: ${url.replace("https://", "")}`;
}
const oeffnen = async (url: string): Promise<void> => {
  const t = await seiteZeigen(url);
  if (t.startsWith("Adresse")) toast(t);
};

async function trennenFragen(): Promise<void> {
  if (!(await confirmDialog("Discord-Konto trennen?", "Deine bisherigen Werte und Tickets bleiben in deinem Konto auf leitwerk.org. Was du ab jetzt spielst, zählt nicht mehr dafür.", "Trennen", true))) return;
  let r = await trennen();
  if (r === "netz") {
    if (!(await confirmDialog("Kein Internet", "Die letzten Tickets und Werte sind noch nicht übertragen. Trennst du jetzt trotzdem, kommen sie nicht mehr in dein Konto.", "Trotzdem trennen", true))) return;
    r = await trennen(true);
  }
  toast(r === "nurHier" ? "Hier getrennt. Auf leitwerk.org steht dieses Gerät noch, dort kannst du es unter „Mein Konto“ entfernen." : "Discord-Konto getrennt");
}

function knopf(text: string, fn: () => unknown, art = ""): HTMLButtonElement {
  const b = el("button", { class: `btn ${art}`.trim(), type: "button" }, text);
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      await fn();
    } finally {
      b.disabled = false;
    }
  });
  return b;
}

const beitreten = () => knopf("Discord-Server beitreten", () => oeffnen(SEITE_DISCORD));

function inhalt(): HTMLElement[] {
  const v = laufenderVersuch();
  const reihe = (...k: HTMLElement[]) => {
    const r = el("div", { class: "dk-knoepfe" });
    r.append(...k);
    return r;
  };
  if (konto())
    return [
      el("p", { class: "dk-verbunden" }, `Verbunden als ${kontoName()}`),
      el("p", { class: "muted" }, "Tickets und Spielwerte gehen automatisch in dein Konto. Ohne Internet werden sie später nachgeschickt."),
      reihe(
        knopf("Mein Konto ansehen", () => oeffnen(SEITE_KONTO), "primary"),
        beitreten(),
        knopf("Trennen", trennenFragen),
      ),
    ];
  if (v) {
    const kopieren = knopf("Adresse kopieren", async () => {
      const ok = await navigator.clipboard?.writeText(v.adresse).then(
        () => true,
        () => false,
      );
      toast(ok ? "Adresse kopiert – im Browser einfügen" : "Kopieren ging nicht – bitte die Adresse markieren", ok ? "ok" : "error");
    });
    return [
      el("p", {}, "Bestätige im Browser. Melde dich dort mit Discord an. Steht derselbe Code da, klick auf „Verbinden“."),
      el("div", { class: "dk-code", "aria-label": `Code ${v.code}` }, v.code),
      ...(v.offen ? [] : [el("p", {}, "Der Browser ließ sich nicht öffnen. Öffne diese Adresse selbst:"), el("p", { class: "dk-adresse" }, v.adresse)]),
      el("p", { class: "muted dk-rest", role: "status" }, restText(v.bis)),
      reihe(
        knopf("Browser noch einmal öffnen", browserOeffnen),
        kopieren,
        knopf("Abbrechen", () => verbindenAbbrechen()),
      ),
    ];
  }
  const an = knopf("Mit Discord anmelden", () => void verbinden(), "primary");
  const geht = kontoMoeglich();
  an.disabled = !geht;
  return [
    el("p", {}, "Mit deinem Discord-Konto siehst du den Stand und die Antworten zu deinen Tickets und sammelst Werte für spätere Abzeichen."),
    el("p", { class: "muted" }, "Gesendet werden deine Tickets sowie Spielzeit und Zahl der Einsätze je Tag, gespeichert zu deinem Discord-Konto. Das ist freiwillig, und du kannst jederzeit trennen. Bisherige Tickets und Werte kommen mit."),
    ...(geht ? [] : [el("p", { class: "muted" }, "Das geht nur im installierten Programm.")]),
    reihe(
      an,
      knopf("Datenschutz", () => oeffnen(SEITE_DATENSCHUTZ)),
      beitreten(),
    ),
  ];
}

const restText = (bis: number): string => {
  const min = Math.max(1, Math.ceil((bis - Date.now()) / 60_000));
  return `Warte auf Bestätigung … noch ${min} Minute${min === 1 ? "" : "n"}`;
};

/** Karte, die sich selbst aktuell hält, solange sie in der Seite steht */
export function kontoKarte(): { root: HTMLElement; aus: () => void } {
  const root = el("div", { class: "dk" });
  const zeichnen = () => root.replaceChildren(...inhalt());
  zeichnen();
  const ab = [onKonto(zeichnen), onVersuch(zeichnen)];
  const uhr = window.setInterval(() => {
    const v = laufenderVersuch();
    const r = root.querySelector(".dk-rest");
    if (v && r && r.textContent !== restText(v.bis)) r.textContent = restText(v.bis);
  }, 5000);
  return {
    root,
    aus: () => {
      window.clearInterval(uhr);
      ab.forEach((f) => f());
    },
  };
}

let offen: DialogHandle | null = null;
export function kontoDialog(): void {
  offen?.close();
  const karte = kontoKarte();
  const d = (offen = openDialog({ title: "Discord-Konto", body: karte.root, actions: [{ label: "Schließen" }] }));
  // auch bei Esc aufräumen
  const weg = new MutationObserver(() => {
    if (document.body.contains(d.root)) return;
    weg.disconnect();
    karte.aus();
    if (offen === d) offen = null;
  });
  weg.observe(document.body, { childList: true });
}
