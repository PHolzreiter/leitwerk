/** „Meine Tickets“ in „Mein Konto“: links alle Tickets, rechts das gewählte mit Stand und Antwort. Zusammengesetzt in schaukasten.ts */
import { ART_LABEL, STATUS_LABEL, eigeneTickets, ticketVerwerfen, type MeinTicket } from "../net/tickets";
import { konto } from "../net/kontoSpeicher";
import { confirmDialog } from "./dialog";
import { esc } from "./dom";

type Stand = MeinTicket["status"];
const FERTIG: Stand[] = ["eingebaut", "erledigt", "abgelehnt"];
const SATZ: Record<Stand, string> = {
  wartet: "Wird automatisch nachgeschickt, sobald unser Server erreichbar ist.",
  nicht_angenommen: "Unser Server hat das Ticket so nicht genommen. Du kannst es ändern und noch einmal senden.",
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

export const woandersDa = (): boolean => woanders() > 0;

/** Nicht gesendetes Ticket löschen, aber erst nach einer Rückfrage */
export async function ticketLoeschenFragen(id: string): Promise<void> {
  if (await confirmDialog("Ticket löschen?", "Das Ticket wird nicht gesendet und dein Text ist danach weg.", "Löschen", true)) ticketVerwerfen(id);
}

export function ticketListe(neu: Set<string>): string {
  const gruppe = (name: string, l: MeinTicket[]): string =>
    l.length
      ? `<h3>${name} <small>${l.length}</small></h3>${l
          .map((t) => `<button type="button" data-ticket="${esc(t.id)}" class="s-${t.status}"><b>${esc(t.titel)}</b><span>${esc(wort(t))}</span>${neu.has(t.id) ? "<em>Neu</em>" : ""}</button>`)
          .join("")}`
      : "";
  const mehr = woanders();
  return `<button type="button" class="ska-knopf voll" data-schreiben>Neues Ticket</button>${gruppe("Offen", offene())}${gruppe("Abgeschlossen", fertige())}${mehr ? `<p>${mehr === 1 ? "Ein weiteres Ticket hast" : `${mehr} weitere Tickets hast`} du auf leitwerk.org oder einem anderen Rechner geschrieben. <button type="button" class="ska-link" data-seite="">Dort ansehen</button></p>` : ""}`;
}

export function ticketGross(id: string): string {
  const t = ticketFolge().find((x) => x.id === id);
  if (!t) return "";
  const mitte = t.status === "rueckfrage" ? "Rückfrage" : "In Arbeit";
  const ende = FERTIG.includes(t.status) ? wort(t) : "Fertig";
  const nicht = t.status === "nicht_angenommen";
  const schritte = nicht ? [wort(t)] : t.status === "abgelehnt" ? ["Eingegangen", ende] : ["Eingegangen", mitte, ende];
  const jetzt = t.status === "wartet" ? -1 : nicht || t.status === "eingegangen" ? 0 : FERTIG.includes(t.status) ? schritte.length - 1 : 1;
  const frage = t.status === "rueckfrage" && !t.beantwortet;
  const tun =
    t.status === "wartet"
      ? `<button type="button" class="ska-knopf" data-verwerfen="${esc(t.id)}">Nicht mehr senden</button>`
      : nicht
      ? `<button type="button" class="ska-knopf voll" data-aendern="${esc(t.id)}">Ändern und neu senden</button><button type="button" class="ska-knopf" data-verwerfen="${esc(t.id)}">Löschen</button>`
      : t.nr
        ? `<button type="button" class="ska-knopf${frage ? " voll" : ""}" data-antworten="${t.nr}">${frage ? "Rückfrage beantworten" : "Etwas ergänzen"}</button><button type="button" class="ska-knopf" data-seite="#t${t.nr}">Auf leitwerk.org ansehen</button>`
        : "";
  return `<small>${t.nr ? `#${t.nr}, ` : ""}${esc(ART_LABEL[t.art] ?? "Ticket")}, geschrieben am ${tag(t.erstellt)}</small><h2>${esc(t.titel)}</h2>
<ol class="ska-lauf s-${t.status}">${schritte.map((w, n) => `<li${n <= jetzt ? ' class="da"' : ""}${n === jetzt ? ' aria-current="step"' : ""}>${esc(w)}</li>`).join("")}</ol>
<p>${t.beantwortet ? `Deine Antwort #${t.beantwortet} ist bei uns. Wir sehen sie uns an.` : SATZ[t.status]}</p>${nicht && t.grund ? `<div class="ska-antwort"><h3>Grund</h3><p>${esc(t.grund)}</p></div>` : ""}${t.antwort ? `<div class="ska-antwort"><h3>Antwort vom Team</h3><p>${esc(t.antwort)}</p></div>` : ""}${t.text ? `<h3 class="ska-deins">Deine Meldung</h3><p>${esc(t.text)}</p>` : ""}<div class="ska-tun">${tun}</div>`;
}
