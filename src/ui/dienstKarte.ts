/**
 * Mitspieler ansehen: Wer im Haupt- oder Pausenmenü auf einen Namen zeigt oder tippt (data-dienst = Spieler-ID),
 * bekommt eine kleine Karte mit Bild, Dienstgrad, Tagen und den drei besten Abzeichen.
 */
import { kurzKarte } from "../konto/dienstgrade.js";
import { mp } from "../net/mehrspieler";
import { el } from "./dom";

let karte: HTMLElement | null = null;
let fuer = "";
let fest = false;

function weg(): void {
  karte?.remove();
  karte = null;
  fuer = "";
  fest = false;
}

function zeigen(ziel: HTMLElement): void {
  const pid = ziel.dataset.dienst ?? "";
  const s = mp.spieler.find((x) => x.pid === pid);
  if (!s) return weg();
  if (karte && fuer === pid) return;
  weg();
  fuer = pid;
  karte = el("div", { class: "dk-schwebe", role: "tooltip" });
  karte.innerHTML = kurzKarte(s.name, s.dienst ?? null, mp.bilder.get(pid));
  document.body.append(karte);
  const r = ziel.getBoundingClientRect();
  const k = karte.getBoundingClientRect();
  const unten = r.bottom + 8 + k.height < innerHeight;
  karte.style.left = `${Math.max(8, Math.min(innerWidth - k.width - 8, r.left))}px`;
  karte.style.top = `${unten ? r.bottom + 8 : Math.max(8, r.top - k.height - 8)}px`;
}

export function dienstKarteStarten(): void {
  const ziel = (e: Event) => (e.target as Element | null)?.closest?.<HTMLElement>("[data-dienst]") ?? null;
  document.addEventListener("mouseover", (e) => {
    const z = ziel(e);
    if (z) zeigen(z);
    else if (!fest) weg();
  });
  document.addEventListener("focusin", (e) => {
    const z = ziel(e);
    if (z?.matches(":focus-visible")) zeigen(z);
    else if (!fest) weg();
  });
  document.addEventListener("click", (e) => {
    const z = ziel(e);
    if (!z) return weg();
    const offen = fest && fuer === z.dataset.dienst;
    if (offen) return weg();
    zeigen(z);
    fest = !!karte;
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") weg();
  });
}
