/** „Mein Konto“ mit verbundenem Konto: ein Stück groß in der Mitte, unten alle in einer Reihe. Ein neues Abzeichen steht von selbst in der Reihe. Zweite Ansicht: „Meine Tickets“ (kontoTickets.ts). */
import { ERFOLGE, FARBEN, STUFEN, abzeichenBild, bereiche, bildOderBuchstabe, gradName, grad, html, klappe, laufbahn, leistung, naechsterRang, rangKarte, seitText, stand, stufe, zahl, zielStufe, type Abzeichen, type Profil } from "../konto/dienstgrade.js";
import { onKonto } from "../net/kontoSpeicher";
import { alleGelesen, eigeneTickets, onTickets, standAbgleichen, ticketVerwerfen, ungelesen } from "../net/tickets";
import type { DialogHandle } from "./dialog";
import { el } from "./dom";
import { erstesTicket, ticketFolge, ticketGross, ticketListe } from "./kontoTickets";
import abend from "./hauptmenue/bilder/bg-21x9-abend.jpg?url";
import mittag from "./hauptmenue/bilder/bg-21x9-mittag.jpg?url";
import morgen from "./hauptmenue/bilder/bg-21x9-morgen.jpg?url";
import nacht from "./hauptmenue/bilder/bg-21x9-nacht.jpg?url";
import "./schaukasten.css";

/** Foto wie im Hauptmenü, nach Tageszeit */
const foto = (h = new Date().getHours()): string => (h >= 5 && h < 10 ? morgen : h >= 10 && h < 17 ? mittag : h >= 17 && h < 21 ? abend : nacht);
const pfeil = (d: string): string => `<svg viewBox="0 0 28 28" aria-hidden="true"><path d="${d}"/></svg>`;
const LINKS = pfeil("M18 4 8 14l10 10");
const RECHTS = pfeil("m10 4 10 10-10 10");
const zeichen = (innen: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${innen}</svg>`;
const TICKET = zeichen('<path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4zM14.5 6v2.5M14.5 10.8v2.4M14.5 15.5V18"/>');
const REGLER = zeichen('<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="15" cy="7" r="2.6"/><circle cx="9" cy="17" r="2.6"/>');
/** Foto schon vorher laden und entpacken, damit es beim Öffnen gleich da ist. Danach dasselbe Bild einsetzen */
let bereit: HTMLImageElement | null = null;
export function fotoLaden(): HTMLImageElement {
  const url = foto();
  if (bereit?.getAttribute("src") !== url) {
    bereit = el("img", { class: "ska-foto", src: url, alt: "" });
    void bereit.decode().catch(() => undefined);
  }
  return bereit;
}
export const ohneBewegung = (): boolean => document.documentElement.classList.contains("ohne-animation") || matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Umriss für das, was noch geheim ist */
const UMRISS = '<svg class="ska-umriss" viewBox="-3 -2 86 86" aria-hidden="true"><circle cx="40" cy="41" r="28"/></svg>';

const inReihe = (id: string, name: string, bild: string, klasse = ""): string => `<button type="button" data-stueck="${id}" aria-label="${html(name)}" class="${klasse}">${bild}</button>`;

function reihe(p: Profil): string {
  const teile = bereiche(p).map((b) => {
    const stuecke = b.liste.map((a) => {
      const s = stufe(a, p.werte);
      return inReihe(a.id, `${a.name}, ${s ? STUFEN[s] : "noch keine Stufe"}`, abzeichenBild(a, s), "dg-still");
    });
    if (b.geheim && b.hat < ERFOLGE.length) stuecke.push(inReihe("geheim", "Noch geheim", UMRISS));
    return `<div><h3>${b.name} <small>${b.geheim ? b.hat : `${b.hat} / ${b.liste.length}`}</small></h3>${stuecke.join("")}</div>`;
  });
  return `<div><h3>Dienstgrad</h3>${inReihe("grad", `Dienstgrad, ${gradName(grad(p))}`, klappe(grad(p), 34))}</div>${teile.join("")}`;
}

function abzeichenGross(a: Abzeichen, p: Profil): string {
  const { n, s, teile } = stand(a, p.werte);
  const weg = a.ziele.map((z, i) => {
    const f = zielStufe(a, i);
    return `<li class="${n >= z ? "da" : ""}" style="--f:${FARBEN[f]}"><span><i style="width:${teile[i] * 100}%"></i></span><b>${STUFEN[f]}</b><small>${zahl(z)}</small></li>`;
  });
  return `<div class="ska-ab"><div>${abzeichenBild(a, s, 280)}</div><div><h2>${html(a.name)}</h2><p>${html(leistung(a, n))}</p>${a.einmal ? '<p class="ska-episch">EPISCH, einmalig</p>' : `<ol class="ska-weg">${weg.join("")}</ol>`}</div></div>`;
}

function gross(id: string, p: Profil): string {
  if (id === "grad") return `<div class="ska-grad"><div class="ska-karte">${rangKarte(p)}</div><p>${naechsterRang(p).text}</p>${laufbahn(p, 30)}</div>`;
  const a = bereiche(p).flatMap((b) => b.liste).find((x) => x.id === id);
  if (a) return abzeichenGross(a, p);
  return `<div class="ska-ab"><div>${UMRISS}</div><div><h2>Noch geheim</h2><p>${bereiche(p).at(-1)!.hat ? "Es gibt noch mehr zu entdecken. " : ""}Erfolge siehst du erst, wenn du sie beim Spielen schaffst.</p></div></div>`;
}

let zuletztGefragt = 0;

/** tickets: gleich bei „Meine Tickets“ anfangen, „Zurück“ schließt dann */
export function schaukasten(o: { profil: () => Profil | null; zu: () => void; einstellungen: () => DialogHandle; seite: (weg: string) => void; tickets?: boolean }): { root: HTMLElement; aus: () => void } {
  const root = el("div", { class: "ska dg" });
  root.innerHTML = `<header><button type="button" class="ska-text" data-zu>${LINKS}Zurück</button><div class="dg-kopf"></div><div class="ska-wahl"><button type="button" class="ska-knopf" data-tickets></button><button type="button" class="ska-knopf" data-ein>${REGLER}Einstellungen</button></div></header>
<div class="ska-mitte"><button type="button" class="ska-pfeil" data-weiter="-1" aria-label="Zurückblättern">${LINKS}</button><div class="ska-schau" aria-live="polite"></div><button type="button" class="ska-pfeil" data-weiter="1" aria-label="Weiterblättern">${RECHTS}</button></div>
<nav class="ska-reihe" aria-label="Deine Sammlung"></nav>
<div class="ska-tickets" hidden><nav aria-label="Deine Tickets"></nav><section aria-live="polite"></section></div>`;
  root.prepend(fotoLaden());
  const [kopf, schau, band, mitte, tafel, liste, ticket, wahl] = [".dg-kopf", ".ska-schau", ".ska-reihe", ".ska-mitte", ".ska-tickets", ".ska-tickets nav", ".ska-tickets section", "[data-tickets]"].map((s) => root.querySelector<HTMLElement>(s)!);
  const stuecke = (): HTMLElement[] => [...band.querySelectorAll<HTMLElement>("[data-stueck]")];
  let gewaehlt = "grad";
  let beiTickets = !!o.tickets;
  let offenes = "";
  /** Was beim Öffnen neu war, bleibt so markiert, bis man es ansieht */
  const neue = new Set<string>();
  const alt = new Map<HTMLElement, string>();
  /** Nur neu zeichnen, was sich geändert hat, sonst fängt jede Bewegung von vorne an */
  const setzen = (wo: HTMLElement, neu: string): void => {
    const ohneNummern = neu.replace(/dg\d+/g, "");
    if (alt.get(wo) === ohneNummern) return;
    alt.set(wo, ohneNummern);
    const fokus = wo.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset : undefined;
    wo.innerHTML = neu;
    if (fokus?.stueck || fokus?.ticket) wo.querySelector<HTMLElement>(fokus.stueck ? `[data-stueck="${fokus.stueck}"]` : `[data-ticket="${fokus.ticket}"]`)?.focus({ preventScroll: true });
  };
  const ticketsZeichnen = (): void => {
    if (!ticketFolge().some((t) => t.id === offenes)) offenes = erstesTicket();
    for (const t of eigeneTickets()) if (t.neu) neue.add(t.id);
    neue.delete(offenes);
    setzen(liste, ticketListe(neue));
    liste.hidden = !liste.childElementCount;
    setzen(ticket, ticketGross(offenes));
    for (const x of liste.querySelectorAll<HTMLElement>("[data-ticket]")) x.setAttribute("aria-pressed", String(x.dataset.ticket === offenes));
  };
  const zeichnen = (): void => {
    const p = o.profil();
    if (!p) return;
    mitte.hidden = band.hidden = beiTickets;
    tafel.hidden = !beiTickets;
    const n = beiTickets ? 0 : ungelesen();
    setzen(wahl, beiTickets ? "Meine Sammlung" : `${TICKET}Meine Tickets${n ? `<i aria-label="${n} neu">${n}</i>` : ""}`);
    if (beiTickets) ticketsZeichnen();
    setzen(kopf, `${bildOderBuchstabe(p.name, p.bild, 40)}<div><b>${html(p.name)}</b><small>${seitText(p)}</small></div>`);
    setzen(band, reihe(p));
    if (!stuecke().some((x) => x.dataset.stueck === gewaehlt)) gewaehlt = "grad";
    setzen(schau, gross(gewaehlt, p));
    for (const x of stuecke()) x.setAttribute("aria-pressed", String(x.dataset.stueck === gewaehlt));
  };
  const waehlen = (id: string): void => {
    gewaehlt = id;
    zeichnen();
    schau.scrollTop = 0;
    const k = stuecke().find((x) => x.dataset.stueck === id);
    if (k) band.scrollTo({ left: k.offsetLeft - (band.clientWidth - k.offsetWidth) / 2, behavior: ohneBewegung() ? "auto" : "smooth" });
  };
  const blaettern = (n: number): void => {
    const l = stuecke().map((x) => x.dataset.stueck!);
    waehlen(l[(l.indexOf(gewaehlt) + n + l.length) % l.length]);
  };
  const wechseln = (): void => {
    beiTickets = !beiTickets;
    offenes = "";
    neue.clear();
    zeichnen();
    if (beiTickets) nachsehen();
  };
  /** Ist gelesen, was jetzt zu sehen ist. Dazu den neuesten Stand holen, höchstens einmal in der Minute */
  const nachsehen = (): void => {
    alleGelesen();
    if (Date.now() - zuletztGefragt < 60_000) return;
    zuletztGefragt = Date.now();
    void standAbgleichen(false);
  };
  const ticketWaehlen = (id: string): void => {
    offenes = id;
    zeichnen();
    ticket.scrollTop = 0;
    liste.querySelector(`[data-ticket="${id}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const zurueck = (): void => (beiTickets && !o.tickets ? wechseln() : o.zu());
  root.addEventListener("click", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("button");
    if (!k) return;
    if (k.dataset.stueck) waehlen(k.dataset.stueck);
    else if (k.dataset.weiter) blaettern(Number(k.dataset.weiter));
    else if (k.dataset.ticket) ticketWaehlen(k.dataset.ticket);
    else if (k.dataset.seite !== undefined) o.seite(k.dataset.seite);
    else if (k.dataset.verwerfen) ticketVerwerfen(k.dataset.verwerfen);
    else if ("tickets" in k.dataset) wechseln();
    else if ("ein" in k.dataset) o.einstellungen();
    else zurueck();
  });
  // Mausrad über der Reihe schiebt sie zur Seite
  band.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || band.scrollWidth <= band.clientWidth) return;
    e.preventDefault();
    band.scrollLeft += e.deltaY;
  }, { passive: false });
  const taste = (e: KeyboardEvent): void => {
    const esc = e.key === "Escape" && beiTickets && !o.tickets;
    const n = e.key === (beiTickets ? "ArrowUp" : "ArrowLeft") ? -1 : e.key === (beiTickets ? "ArrowDown" : "ArrowRight") ? 1 : 0;
    if ((!n && !esc) || e.altKey || e.ctrlKey || e.metaKey || [...document.querySelectorAll(".dlg-overlay")].at(-1)?.contains(root) === false) return;
    e.preventDefault();
    e.stopPropagation();
    if (esc) return zurueck();
    if (!beiTickets) return blaettern(n);
    const l = ticketFolge();
    const ziel = l[l.findIndex((t) => t.id === offenes) + n];
    if (ziel) ticketWaehlen(ziel.id);
  };
  document.addEventListener("keydown", taste, true);
  zeichnen();
  if (beiTickets) nachsehen();
  const ab = onKonto(zeichnen);
  const abTickets = onTickets(() => {
    zeichnen();
    if (beiTickets) alleGelesen();
  });
  return {
    root,
    aus: () => {
      ab();
      abTickets();
      document.removeEventListener("keydown", taste, true);
    },
  };
}
