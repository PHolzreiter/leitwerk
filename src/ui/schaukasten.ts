/** „Mein Konto“ mit verbundenem Konto: ein Stück groß in der Mitte, unten alle in einer Reihe. Ein neues Abzeichen steht von selbst in der Reihe. Zweite Ansicht: „Meine Tickets“ (kontoTickets.ts). */
import { ERFOLGE, FARBEN, STUFEN, abzeichenBild, bereiche, bildOderBuchstabe, gradName, grad, html, klappe, laufbahn, leistung, naechsterRang, rangKarte, seitText, stand, stufe, zahl, zielStufe, type Abzeichen, type Profil } from "../konto/dienstgrade.js";
import { konto, onKonto } from "../net/kontoSpeicher";
import { ticketsHolen } from "../net/konto";
import { alleGelesen, eigeneTickets, meineTickets, onTickets, standAbgleichen, ticketVerwerfen, ungelesen } from "../net/tickets";
import { confirmDialog } from "./dialog";
import { el } from "./dom";
import { erstesTicket, ticketFolge, ticketGross, ticketListe, woandersDa } from "./kontoTickets";
import { ticketFormular, type TicketFormular } from "./ticketFormular";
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
const MINUTE = 60_000;
/** Angefangene Tickets („neu“, Nummer des Tickets, auf das man antwortet, oder „neu:“ und die Kennung eines nicht angenommenen) bleiben stehen, auch wenn man das Profil schließt */
const entwuerfe = new Map<string, TicketFormular>();
/** Anderes Konto oder getrennt: Was angefangen war, geht die nächste Person nichts an */
let entwuerfeVon = konto()?.schluessel;
onKonto(() => {
  const jetzt = konto()?.schluessel;
  if (jetzt === entwuerfeVon) return;
  entwuerfeVon = jetzt;
  entwuerfe.clear();
});
/** Das offene Profil bekommt Bescheid, wenn ein Entwurf fertig ist oder abgebrochen wird */
let nachEntwurf: ((schluessel: string, gesendet: boolean) => void) | null = null;
const EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

/** tickets: gleich bei „Meine Tickets“ anfangen */
export function schaukasten(o: { profil: () => Profil | null; zu: () => void; einstellungen: () => { root: HTMLElement; aus: () => void }; seite: (weg: string) => void; tickets?: boolean }): { root: HTMLElement; aus: () => void } {
  const root = el("div", { class: "ska dg" });
  root.innerHTML = `<header><button type="button" class="ska-text" data-zu>${LINKS}Zurück</button>
<div class="ska-ich"><button type="button" class="ska-wer" aria-expanded="false" aria-controls="ska-ein" title="Einstellungen zum Konto"><span class="dg-kopf"></span><svg class="ska-auf" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg></button><div class="ska-ein" id="ska-ein" inert><div></div></div>
<div class="ska-regler" role="tablist" aria-label="Ansicht"><i></i><button type="button" role="tab" data-seite-an="sammlung">Meine Sammlung</button><button type="button" role="tab" data-seite-an="tickets"></button></div></div></header>
<div class="ska-buehne"><div class="ska-seite links"><div class="ska-mitte"><button type="button" class="ska-pfeil" data-weiter="-1" aria-label="Zurückblättern">${LINKS}</button><div class="ska-schau" aria-live="polite"></div><button type="button" class="ska-pfeil" data-weiter="1" aria-label="Weiterblättern">${RECHTS}</button></div>
<nav class="ska-reihe" aria-label="Deine Sammlung"></nav></div>
<div class="ska-seite rechts"><div class="ska-tickets"><nav aria-label="Deine Tickets"></nav><section></section></div></div></div>`;
  root.prepend(fotoLaden());
  const [kopf, wer, klapp, schau, band, liste, ticket, links, rechts] = [".dg-kopf", ".ska-wer", ".ska-ein", ".ska-schau", ".ska-reihe", ".ska-tickets nav", ".ska-tickets section", ".ska-seite.links", ".ska-seite.rechts"].map((s) => root.querySelector<HTMLElement>(s)!);
  const [regSammlung, regTickets] = [...root.querySelectorAll<HTMLElement>("[data-seite-an]")];
  const einst = o.einstellungen();
  klapp.firstElementChild!.append(einst.root);
  const stuecke = (): HTMLElement[] => [...band.querySelectorAll<HTMLElement>("[data-stueck]")];
  let gewaehlt = "grad";
  let beiTickets = !!o.tickets;
  /** Kennung des Tickets, das rechts steht, oder „schreiben:…“ */
  let offenes = "";
  const schreibt = (): string => (offenes.startsWith("schreiben:") ? offenes.slice(10) : "");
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
  /** Neuer Inhalt kommt aus der Richtung, in die man geht */
  const herein = (wo: HTMLElement, x: number, y = 0): void => {
    if (!ohneBewegung()) wo.animate([{ opacity: 0, transform: `translate(${x * 36}px, ${y * 18}px)` }, { opacity: 1, transform: "none" }], { duration: 300, easing: EASE });
  };

  const entwurf = (schluessel: string): TicketFormular => {
    let f = entwuerfe.get(schluessel);
    if (!f) {
      const dieser = (): boolean => entwuerfe.get(schluessel) === f;
      f = ticketFormular({
        vorher: schluessel.startsWith("neu:") ? eigeneTickets().find((t) => t.id === schluessel.slice(4)) : undefined,
        zu: eigeneTickets().find((t) => String(t.nr) === schluessel),
        erstes: !ticketFolge().length,
        fertig: () => {
          if (!dieser()) return;
          entwuerfe.delete(schluessel);
          nachEntwurf?.(schluessel, true);
        },
        abbrechen: () => {
          entwuerfe.delete(schluessel);
          nachEntwurf?.(schluessel, false);
        },
      });
      entwuerfe.set(schluessel, f);
    }
    return f;
  };
  const ticketsZeichnen = (): void => {
    const da = ticketFolge();
    if (!schreibt() && !da.some((t) => t.id === offenes)) offenes = erstesTicket() || "schreiben:neu";
    for (const t of da) if (t.neu) neue.add(t.id);
    neue.delete(offenes);
    setzen(liste, ticketListe(neue));
    liste.hidden = !da.length && !woandersDa();
    const s = schreibt();
    if (s) {
      const f = entwurf(s).root;
      if (f.parentElement !== ticket) ticket.replaceChildren(f);
      alt.delete(ticket);
    } else setzen(ticket, ticketGross(offenes));
    const markiert = s ? da.find((t) => String(t.nr) === s || s === `neu:${t.id}`)?.id : offenes;
    for (const x of liste.querySelectorAll<HTMLElement>("[data-ticket]")) x.setAttribute("aria-pressed", String(x.dataset.ticket === markiert));
  };
  const zeichnen = (): void => {
    const p = o.profil();
    if (!p) return;
    root.classList.toggle("bei-tickets", beiTickets);
    links.inert = beiTickets;
    rechts.inert = !beiTickets;
    regSammlung.setAttribute("aria-selected", String(!beiTickets));
    regTickets.setAttribute("aria-selected", String(beiTickets));
    const n = beiTickets ? 0 : ungelesen();
    setzen(regTickets, `Meine Tickets${n ? `<b aria-label="${n} neu">${n}</b>` : ""}`);
    ticketsZeichnen();
    setzen(kopf, `${bildOderBuchstabe(p.name, p.bild, 40)}<span><b>${html(p.name)}</b><small>${seitText(p)}</small></span>`);
    setzen(band, reihe(p));
    if (!stuecke().some((x) => x.dataset.stueck === gewaehlt)) gewaehlt = "grad";
    setzen(schau, gross(gewaehlt, p));
    for (const x of stuecke()) x.setAttribute("aria-pressed", String(x.dataset.stueck === gewaehlt));
  };
  const waehlen = (id: string, richtung?: number): void => {
    if (id === gewaehlt) return;
    const l = stuecke().map((x) => x.dataset.stueck!);
    richtung ??= Math.sign(l.indexOf(id) - l.indexOf(gewaehlt));
    gewaehlt = id;
    zeichnen();
    schau.scrollTop = 0;
    herein(schau, richtung);
    const k = stuecke().find((x) => x.dataset.stueck === id);
    if (k) band.scrollTo({ left: k.offsetLeft - (band.clientWidth - k.offsetWidth) / 2, behavior: ohneBewegung() ? "auto" : "smooth" });
  };
  const blaettern = (n: number): void => {
    const l = stuecke().map((x) => x.dataset.stueck!);
    waehlen(l[(l.indexOf(gewaehlt) + n + l.length) % l.length], n);
  };
  /** Ist gelesen, was jetzt zu sehen ist */
  const gelesen = (): void => {
    if (beiTickets) alleGelesen();
  };
  /** Neuesten Stand holen, höchstens einmal in der Minute */
  const nachsehen = (): void => {
    if (Date.now() - zuletztGefragt < MINUTE) return;
    zuletztGefragt = Date.now();
    void standAbgleichen(false);
    void ticketsHolen();
  };
  const wechseln = (zuTickets: boolean): void => {
    if (zuTickets === beiTickets) return;
    beiTickets = zuTickets;
    neue.clear();
    if (!schreibt()) offenes = "";
    zeichnen();
    gelesen();
  };
  const ticketWaehlen = (id: string): void => {
    if (id === offenes) return;
    const l = ticketFolge().map((t) => t.id);
    const y = Math.sign(l.indexOf(id) - l.indexOf(offenes)) || 1;
    offenes = id;
    zeichnen();
    ticket.scrollTop = 0;
    herein(ticket, 0, y);
    liste.querySelector(`[data-ticket="${id}"]`)?.scrollIntoView({ block: "nearest" });
  };
  const schreiben = (schluessel: string): void => ticketWaehlen(`schreiben:${schluessel}`);
  nachEntwurf = (schluessel, gesendet) => {
    if (schreibt() !== schluessel) return;
    const zurueck = eigeneTickets().find((t) => String(t.nr) === schluessel || schluessel === `neu:${t.id}`)?.id ?? "";
    ticketWaehlen(/^neu(:|$)/.test(schluessel) && gesendet ? (meineTickets()[0]?.id ?? "") : zurueck);
  };
  const verwerfen = async (id: string): Promise<void> => {
    if (await confirmDialog("Ticket löschen?", "Das Ticket wird nicht gesendet und dein Text ist danach weg.", "Löschen", true)) ticketVerwerfen(id);
  };
  const klappen = (auf = wer.getAttribute("aria-expanded") !== "true"): void => {
    wer.setAttribute("aria-expanded", String(auf));
    klapp.inert = !auf;
  };
  root.addEventListener("click", (e) => {
    const ziel = e.target as Element;
    const k = ziel.closest<HTMLElement>("button");
    if (k === wer) return klappen();
    if (klapp.contains(ziel)) return;
    klappen(false);
    if (!k) return;
    const d = k.dataset;
    if (d.stueck) waehlen(d.stueck);
    else if (d.weiter) blaettern(Number(d.weiter));
    // Wie ein Schalter: Ein Druck irgendwo darauf schiebt ihn auf die andere Seite
    else if (d.seiteAn) wechseln(!beiTickets);
    else if (d.ticket) ticketWaehlen(d.ticket);
    else if (d.antworten) schreiben(d.antworten);
    else if ("schreiben" in d) schreiben("neu");
    else if (d.seite !== undefined) o.seite(d.seite);
    else if (d.aendern) schreiben(`neu:${d.aendern}`);
    else if (d.verwerfen) void verwerfen(d.verwerfen);
    else if ("zu" in d) o.zu();
  });
  // Mausrad über der Reihe schiebt sie zur Seite
  band.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || band.scrollWidth <= band.clientWidth) return;
    e.preventDefault();
    band.scrollLeft += e.deltaY;
  }, { passive: false });
  // Vor allen anderen (window): Esc gehört dem Profil, nicht dem Menü darunter
  const taste = (e: KeyboardEvent): void => {
    if ([...document.querySelectorAll(".dlg-overlay")].at(-1)?.contains(root) === false) return;
    const tippt = (e.target as Element | null)?.closest?.("input:not([type=checkbox]), textarea");
    const n = tippt ? 0 : e.key === (beiTickets ? "ArrowUp" : "ArrowLeft") ? -1 : e.key === (beiTickets ? "ArrowDown" : "ArrowRight") ? 1 : 0;
    if ((!n && e.key !== "Escape") || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.key === "Escape") return wer.getAttribute("aria-expanded") === "true" ? klappen(false) : o.zu();
    if (!beiTickets) return blaettern(n);
    const l = ticketFolge();
    const ziel = l[l.findIndex((t) => t.id === offenes) + n];
    if (ziel) ticketWaehlen(ziel.id);
  };
  window.addEventListener("keydown", taste, true);
  zeichnen();
  gelesen();
  nachsehen();
  const neuZeichnen = (): void => {
    zeichnen();
    gelesen();
  };
  const ab = [onKonto(neuZeichnen), onTickets(neuZeichnen)];
  return {
    root,
    aus: () => {
      ab.forEach((f) => f());
      einst.aus();
      nachEntwurf = null;
      window.removeEventListener("keydown", taste, true);
    },
  };
}
