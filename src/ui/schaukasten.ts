/** „Mein Konto“ mit verbundenem Konto: ein Stück groß in der Mitte, unten alle in einer Reihe. Ein neues Abzeichen steht von selbst in der Reihe. */
import { ERFOLGE, FARBEN, STUFEN, abzeichenBild, bereiche, bildOderBuchstabe, gradName, grad, html, klappe, laufbahn, leistung, naechsterRang, rangKarte, seitText, stand, stufe, zahl, zielStufe, type Abzeichen, type Profil } from "../konto/dienstgrade.js";
import { onKonto } from "../net/kontoSpeicher";
import type { DialogHandle } from "./dialog";
import { el } from "./dom";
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

export function schaukasten(o: { profil: () => Profil | null; zu: () => void; einstellungen: () => DialogHandle }): { root: HTMLElement; aus: () => void } {
  const root = el("div", { class: "ska dg" });
  root.innerHTML = `<header><button type="button" class="ska-text" data-zu>${LINKS}Zurück</button><div class="dg-kopf"></div><button type="button" class="ska-text" data-ein>Einstellungen</button></header>
<div class="ska-mitte"><button type="button" class="ska-pfeil" data-weiter="-1" aria-label="Zurückblättern">${LINKS}</button><div class="ska-schau" aria-live="polite"></div><button type="button" class="ska-pfeil" data-weiter="1" aria-label="Weiterblättern">${RECHTS}</button></div>
<nav class="ska-reihe" aria-label="Deine Sammlung"></nav>`;
  root.prepend(fotoLaden());
  const [kopf, schau, band] = [".dg-kopf", ".ska-schau", ".ska-reihe"].map((s) => root.querySelector<HTMLElement>(s)!);
  const stuecke = (): HTMLElement[] => [...band.querySelectorAll<HTMLElement>("[data-stueck]")];
  let gewaehlt = "grad";
  const alt = new Map<HTMLElement, string>();
  /** Nur neu zeichnen, was sich geändert hat, sonst fängt jede Bewegung von vorne an */
  const setzen = (wo: HTMLElement, neu: string): void => {
    const ohneNummern = neu.replace(/dg\d+/g, "");
    if (alt.get(wo) === ohneNummern) return;
    alt.set(wo, ohneNummern);
    const fokus = wo.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.stueck : undefined;
    wo.innerHTML = neu;
    if (fokus) wo.querySelector<HTMLElement>(`[data-stueck="${fokus}"]`)?.focus({ preventScroll: true });
  };
  const zeichnen = (): void => {
    const p = o.profil();
    if (!p) return;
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
  root.addEventListener("click", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("button");
    if (!k) return;
    if (k.dataset.stueck) waehlen(k.dataset.stueck);
    else if (k.dataset.weiter) blaettern(Number(k.dataset.weiter));
    else if ("ein" in k.dataset) o.einstellungen();
    else o.zu();
  });
  // Mausrad über der Reihe schiebt sie zur Seite
  band.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || band.scrollWidth <= band.clientWidth) return;
    e.preventDefault();
    band.scrollLeft += e.deltaY;
  }, { passive: false });
  const taste = (e: KeyboardEvent): void => {
    const n = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (!n || e.altKey || e.ctrlKey || e.metaKey || [...document.querySelectorAll(".dlg-overlay")].at(-1)?.contains(root) === false) return;
    e.preventDefault();
    e.stopPropagation();
    blaettern(n);
  };
  document.addEventListener("keydown", taste, true);
  zeichnen();
  const ab = onKonto(zeichnen);
  return {
    root,
    aus: () => {
      ab();
      document.removeEventListener("keydown", taste, true);
    },
  };
}
