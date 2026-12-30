/** Fenster „Mein Konto“: anmelden und auf die Bestätigung im Browser warten. Mit Konto füllt der Schaukasten (schaukasten.ts) das ganze Fenster. Dazu die Karte für „Meine Tickets“. */
import {
  SEITE,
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
  zeigenSetzen,
} from "../net/konto";
import { KONTO_STIL, gradName, grad } from "../konto/dienstgrade.js";
import { konto, onKonto } from "../net/kontoSpeicher";
import { kontoProfil } from "../net/kontoWerte";
import { ungelesen } from "../net/tickets";
import { confirmDialog, openDialog, type DialogHandle } from "./dialog";
import { el, toast } from "./dom";
import { fotoLaden, ohneBewegung, schaukasten } from "./schaukasten";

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
        knopf("Mein Konto", () => kontoDialog(), "primary"),
        beitreten(),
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
    el("p", {}, "Mit deinem Discord-Konto siehst du den Stand und die Antworten zu deinen Tickets und sammelst Dienstgrade, Abzeichen und Erfolge."),
    el("p", { class: "muted" }, "Gesendet werden deine Tickets sowie Spielzeit und Zahl der Einsätze je Tag, gespeichert zu deinem Discord-Konto. Dazu kommen von Discord dein Profilbild, seit wann du auf unserem Server bist und wie viele Nachrichten du dort geschrieben hast. Andere sehen dein Profilbild, deinen Dienstgrad und deine besten Abzeichen, und Neues davon steht im Kanal „auszeichnungen“ auf unserem Server. Das kannst du ausschalten. Alles ist freiwillig, und du kannst jederzeit trennen. Bisherige Tickets und Werte kommen mit."),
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

// ------------------------------------------------------------------ „Mein Konto“

let stilDa = false;
/** Aussehen der gemeinsamen Ansicht (gleich wie auf der Website) */
export function kontoStil(): void {
  if (stilDa) return;
  stilDa = true;
  document.head.append(el("style", {}, KONTO_STIL));
}

/** Einstellungen zum Konto, klappen im Profil unter dem Namen auf: anderen zeigen, Website, Server, trennen */
function einstellungen(): { root: HTMLElement; aus: () => void } {
  const root = el("div", { class: "dk-ein" });
  const schalter = el("input", { type: "checkbox", role: "switch" });
  const zeile = el("label", { class: "dk-schalter" });
  zeile.append(el("span", {}, "Dienstgrad anderen zeigen"), schalter, el("small", {}, "In der Mehrspieler-Lobby, in deinem Discord-Profil und auf unserem Discord-Server. Dort werden auch neue Abzeichen, Erfolge und Dienstgrade gemeldet."));
  schalter.addEventListener("change", async () => {
    schalter.disabled = true;
    if (!(await zeigenSetzen(schalter.checked))) {
      toast("Das geht nur mit Internet. Versuch es bitte später noch einmal.", "error");
      schalter.checked = !schalter.checked;
    }
    schalter.disabled = false;
  });
  const punkt = (text: string, fn: () => unknown, art = ""): HTMLButtonElement => {
    const b = knopf(text, fn);
    b.className = `dk-punkt ${art}`.trim();
    return b;
  };
  root.append(
    zeile,
    punkt("Auf leitwerk.org ansehen", () => oeffnen(SEITE_KONTO)),
    punkt("Discord-Server beitreten", () => oeffnen(SEITE_DISCORD)),
    punkt("Discord-Konto trennen", trennenFragen, "weg"),
  );
  const zeichnen = () => {
    const web = konto()?.profil;
    zeile.hidden = !web; // ohne Antwort der Website gibt es nichts zu schalten
    if (web && !schalter.disabled) schalter.checked = web.zeigen;
  };
  zeichnen();
  return { root, aus: onKonto(zeichnen) };
}

/** Werte für den Knopf oben rechts in Haupt- und Pausenmenü */
export function kontoKnopf(): Record<string, unknown> {
  const p = kontoProfil();
  if (p) fotoLaden();
  const neu = p ? ungelesen() : 0;
  return {
    titel: p ? `Mein Konto: ${p.name}, ${gradName(grad(p))}${neu ? ". Neues zu deinen Tickets" : ""}` : "Mit Discord anmelden",
    bild: p?.bild ?? "",
    bildDa: !!p?.bild,
    buchstabe: (p?.name.trim()[0] || "?").toUpperCase(),
    buchstabeDa: !!p && !p.bild,
    ohne: !p,
    neu: neu > 0,
    go: () => kontoDialog(),
  };
}

const ZU_MS = 260;
let offen: DialogHandle | null = null;
/** tickets: gleich „Meine Tickets“ zeigen */
export function kontoDialog(tickets = false): void {
  offen?.close();
  kontoStil();
  const vorher = document.activeElement as HTMLElement | null;
  const body = el("div", {});
  let teil: { root: HTMLElement; aus: () => void } | null = null;
  let mitKonto: boolean | null = null;
  const d = (offen = openDialog({ title: "Mein Konto", body, actions: [{ label: "Schließen" }] }));
  const fenster = d.root.closest<HTMLElement>(".dlg")!;
  const flaeche = fenster.parentElement!;
  fenster.classList.add("dk-dlg");
  fenster.setAttribute("aria-label", "Mein Konto");
  let kommt = 0;
  /** Erst ausblenden, dann weg */
  const zu = () => {
    if (flaeche.classList.contains("dk-geht")) return;
    window.clearTimeout(kommt);
    fenster.classList.remove("dk-kommt");
    flaeche.classList.add("dk-geht");
    flaeche.inert = true;
    vorher?.focus?.({ preventScroll: true });
    window.setTimeout(() => d.close(), ohneBewegung() ? 0 : ZU_MS);
  };
  const zeichnen = () => {
    if (mitKonto === !!konto()) return;
    mitKonto = !!konto();
    teil?.aus();
    fenster.classList.toggle("dk-voll", mitKonto);
    fenster.classList.toggle("dk-kommt", mitKonto);
    if (mitKonto) kommt = window.setTimeout(() => fenster.classList.remove("dk-kommt"), 900);
    teil = mitKonto ? schaukasten({ profil: kontoProfil, zu, einstellungen, seite: (weg) => void oeffnen(SEITE + weg), tickets }) : kontoKarte();
    body.replaceChildren(teil.root);
  };
  zeichnen();
  const ab = onKonto(zeichnen);
  // auch bei Esc aufräumen
  const weg = new MutationObserver(() => {
    if (document.body.contains(d.root)) return;
    weg.disconnect();
    ab();
    teil?.aus();
    if (offen === d) offen = null;
  });
  weg.observe(document.body, { childList: true });
}
