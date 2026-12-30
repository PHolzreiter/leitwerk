/** „Meine Tickets“ in „Mein Konto“: links alle Tickets, rechts das gewählte mit Stand und Antwort. Zusammengesetzt in schaukasten.ts */
import { ART_LABEL, STATUS_LABEL, eigeneTickets, type MeinTicket } from "../net/tickets";
import { konto } from "../net/kontoSpeicher";
import { esc } from "./dom";

type Stand = MeinTicket["status"];
const FERTIG: Stand[] = ["eingebaut", "erledigt", "abgelehnt"];
const SATZ: Record<Stand, string> = {
  wartet: "Wird geschickt, sobald du wieder Internet hast.",
  eingegangen: "Dein Ticket ist bei uns. Wir sehen es uns an.",
  in_arbeit: "Wir arbeiten gerade daran.",
  rueckfrage: "Wir brauchen noch etwas von dir.",
  eingebaut: "Fertig und in LeitWerk eingebaut.",
  erledigt: "Dieses Ticket ist abgeschlossen.",
  abgelehnt: "Das setzen wir nicht um.",
};
const gross = (t: string): string => t[0].toUpperCase() + t.slice(1);
const wort = (t: MeinTicket): string => gross(STATUS_LABEL[t.status]) + (t.status === "eingebaut" && t.version ? ` in ${t.version}` : "");
const tag = (n: number): string => new Date(n).toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" });

const offene = (): MeinTicket[] => eigeneTickets().filter((t) => !FERTIG.includes(t.status));
const fertige = (): MeinTicket[] => eigeneTickets().filter((t) => FERTIG.includes(t.status));
/** In der Reihenfolge, in der sie in der Liste stehen */
export const ticketFolge = (): MeinTicket[] => [...offene(), ...fertige()];
/** Zuerst zeigen: etwas Neues, sonst eine offene Rückfrage, sonst das oberste */
export const erstesTicket = (): string => {
  const l = ticketFolge();
  return (l.find((t) => t.neu) ?? l.find((t) => t.status === "rueckfrage") ?? l[0])?.id ?? "";
};
/** Tickets, die zum Konto gehören, aber nicht auf diesem Rechner geschrieben wurden */
const woanders = (): number => {
  const hier = new Set(eigeneTickets().map((t) => t.nr));
  return (konto()?.profil?.nummern ?? []).filter((n) => !hier.has(n)).length;
};

export function ticketListe(neu: Set<string>): string {
  const gruppe = (name: string, l: MeinTicket[]): string =>
    l.length
      ? `<h3>${name} <small>${l.length}</small></h3>${l
          .map((t) => `<button type="button" data-ticket="${esc(t.id)}" class="s-${t.status}"><b>${esc(t.titel)}</b><span>${esc(wort(t))}</span>${neu.has(t.id) ? "<em>Neu</em>" : ""}</button>`)
          .join("")}`
      : "";
  const mehr = woanders();
  return `${gruppe("Offen", offene())}${gruppe("Abgeschlossen", fertige())}${mehr ? `<p>${mehr === 1 ? "Ein weiteres Ticket hast" : `${mehr} weitere Tickets hast`} du nicht auf diesem Rechner geschrieben. <button type="button" class="ska-link" data-seite="">Auf leitwerk.org ansehen</button></p>` : ""}`;
}

export function ticketGross(id: string): string {
  const t = ticketFolge().find((x) => x.id === id);
  if (!t) {
    const mehr = woanders();
    return mehr
      ? `<h2>Deine Tickets</h2><p>${mehr === 1 ? "Dein Ticket steht" : `Deine ${mehr} Tickets stehen`} auf leitwerk.org. Hier siehst du, was du auf diesem Rechner schreibst.</p><div class="ska-tun"><button type="button" class="ska-knopf voll" data-seite="">Auf leitwerk.org ansehen</button></div>`
      : `<h2>Noch keine Tickets</h2><p>Fehlt etwas, stimmt etwas nicht oder hast du eine Idee? Im Hauptmenü unter „Mithelfen“ kannst du es uns schreiben. Den Stand und unsere Antwort siehst du dann hier.</p>`;
  }
  const mitte = t.status === "rueckfrage" ? "Rückfrage" : "In Arbeit";
  const ende = FERTIG.includes(t.status) ? wort(t) : "Fertig";
  const schritte = t.status === "abgelehnt" ? ["Eingegangen", ende] : ["Eingegangen", mitte, ende];
  const jetzt = t.status === "wartet" ? -1 : t.status === "eingegangen" ? 0 : FERTIG.includes(t.status) ? schritte.length - 1 : 1;
  const tun =
    t.status === "wartet"
      ? `<button type="button" class="ska-knopf" data-verwerfen="${esc(t.id)}">Nicht mehr senden</button>`
      : t.nr
        ? `${t.status === "rueckfrage" ? `<button type="button" class="ska-knopf voll" data-seite="/neu?zu=${t.nr}">Rückfrage beantworten</button>` : ""}<button type="button" class="ska-knopf" data-seite="#t${t.nr}">Auf leitwerk.org ansehen</button>`
        : "";
  return `<small>${t.nr ? `#${t.nr}, ` : ""}${esc(ART_LABEL[t.art] ?? "Ticket")}, geschrieben am ${tag(t.erstellt)}</small><h2>${esc(t.titel)}</h2>
<ol class="ska-lauf s-${t.status}">${schritte.map((w, n) => `<li${n <= jetzt ? ' class="da"' : ""}${n === jetzt ? ' aria-current="step"' : ""}>${esc(w)}</li>`).join("")}</ol>
<p>${SATZ[t.status]}</p>${t.antwort ? `<div class="ska-antwort"><h3>Antwort vom Team</h3><p>${esc(t.antwort)}</p></div>` : ""}<div class="ska-tun">${tun}</div>`;
}
