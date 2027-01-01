/** Ticket schreiben im Profil („Meine Tickets“): Thema wählen, Formular ausfüllen, absenden. Dieselben Formulare wie auf leitwerk.org (konto/formulare.js) */
import { ANTWORT, BILDER, FORMULARE, auswerten, type Feld, type Formular } from "../konto/formulare.js";
import { beantwortetMerken, ticketSchicken, ticketVerwerfen, type MeinTicket, type TicketArt } from "../net/tickets";
import { store } from "../data/store";
import { el, esc, toast } from "./dom";
import { setzeSprache, sprachPrefs } from "./sprache";

/** Weiß das Spiel selbst */
const VON_SELBST = ["geraet", "version"];
const version = (): string => (document.getElementById("app-version")?.textContent ?? "").trim().replace(/^v/, "");

/** Bild verkleinern, bis es unter die Grenze passt. null = kein Bild */
async function verkleinern(f: File): Promise<string | null> {
  const bild = await createImageBitmap(f).catch(() => null);
  if (!bild) return null;
  for (const [seite, guete] of [[2200, 0.88], [1800, 0.8], [1300, 0.7]]) {
    const k = Math.min(1, seite / Math.max(bild.width, bild.height));
    const c = el("canvas", { width: String(Math.round(bild.width * k)), height: String(Math.round(bild.height * k)) });
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.drawImage(bild, 0, 0, c.width, c.height);
    const b64 = c.toDataURL("image/jpeg", guete).split(",")[1];
    if (b64.length * 0.75 < BILDER.bytes) return b64;
  }
  return null;
}

function feldHtml(f: Feld): string {
  const g = `id="tf-${f.id}" name="${f.id}" aria-describedby="tf-${f.id}-f"`;
  const wort = `${esc(f.wort)}${f.pflicht ? "" : " <small>freiwillig</small>"}`;
  const fehler = `<p class="tf-fehler" id="tf-${f.id}-f" hidden></p>`;
  if (f.auswahl)
    return `<fieldset class="tf-feld" data-feld="${f.id}"><legend>${wort}</legend><div class="tf-wahl">${f.auswahl.map((o) => `<label><input type="radio" name="${f.id}" value="${esc(o)}"><span>${esc(o)}</span></label>`).join("")}</div>${fehler}</fieldset>`;
  return `<div class="tf-feld${f.halb ? " halb" : ""}" data-feld="${f.id}"><label for="tf-${f.id}">${wort}</label>${f.hilfe ? `<small>${esc(f.hilfe)}</small>` : ""}${f.lang ? `<textarea ${g} rows="4" maxlength="${f.max}"></textarea>` : `<input ${g} type="text" maxlength="${f.max}" autocomplete="off" placeholder="${esc(f.beispiel ?? "")}">`}${fehler}</div>`;
}

export interface TicketFormular {
  root: HTMLElement;
  /** Antwort auf dieses Ticket; undefined = neues Ticket */
  zu?: MeinTicket;
}

/** Nicht angenommenes Ticket noch einmal öffnen: das passende Formular und was darin stand */
function vonVorher(t: MeinTicket): { form: Formular; thema: string; werte: Record<string, string> } {
  const daten = (t.eingabe?.daten ?? {}) as { quelle?: string; zu?: number; angaben?: Record<string, string> };
  const werte: Record<string, string> = { titel: t.titel, text: t.eingabe?.text ?? t.text ?? "" };
  if (daten.zu) return { form: ANTWORT, thema: "", werte };
  const thema = daten.quelle !== "Spiel" ? "vorschlag" : ["dienststelle", "krankenhaus", "poi"].includes(t.art) ? "ort" : t.art in FORMULARE ? t.art : "vorschlag";
  // Angaben stehen unter ihrer Beschriftung im Ticket
  for (const f of FORMULARE[thema].felder) werte[f.id] ??= daten.angaben?.[f.wort.replace(/\?$/, "")] ?? "";
  return { form: FORMULARE[thema], thema, werte };
}

/** fertig: das Ticket ist angelegt (gesendet oder in der Warteschlange) */
export function ticketFormular(o: { zu?: MeinTicket; vorher?: MeinTicket; erstes?: boolean; fertig: () => void; abbrechen: () => void }): TicketFormular {
  const root = el("div", { class: "tf" });
  let bilder: { name: string; inhalt: string }[] = [];
  /** Was schon geschrieben ist: bleibt beim Wechsel des Themas erhalten */
  const werte: Record<string, string> = {};

  const themen = (): void => {
    root.innerHTML = `<h2>${o.erstes ? "Schreib uns" : "Neues Ticket"}</h2><p>${o.erstes ? "Fehlt etwas, stimmt etwas nicht oder hast du eine Idee? Den Stand und unsere Antwort siehst du danach hier." : "Worum geht es?"}</p>
<div class="tf-themen">${Object.entries(FORMULARE)
      .map(([k, f]) => `<button type="button" data-thema="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${f.zeichen}</svg><span><b>${esc(f.wort)}</b><small>${esc(f.kurz ?? "")}</small></span></button>`)
      .join("")}</div>`;
  };

  const formular = (form: Formular, thema = ""): void => {
    const zu = o.zu;
    const frage = zu?.status === "rueckfrage";
    root.innerHTML = `<h2>${zu ? (frage ? "Rückfrage beantworten" : "Etwas ergänzen") : esc(form.wort)}</h2><p>${zu ? `Zu #${zu.nr}: ${esc(zu.titel)}` : esc(form.kurz ?? "")}</p>
${zu?.antwort ? `<div class="ska-antwort"><h3>Antwort vom Team</h3><p>${esc(zu.antwort)}</p></div>` : ""}
<form novalidate>${form.felder.filter((f) => !VON_SELBST.includes(f.id)).map(feldHtml).join("")}
${thema === "fehler" ? '<label class="tf-haken"><input type="checkbox" name="bericht" checked><span>Fehlerbericht und Protokoll mitschicken<small>Damit finden wir den Fehler viel schneller.</small></span></label><label class="tf-haken"><input type="checkbox" name="aufnahmen"><span>Funk-Aufnahmen mitschicken<small>Deine letzten 10 Funksprüche zum Anhören.</small></span></label>' : ""}
<div class="tf-bilder"><label class="ska-knopf" tabindex="0">Bild anhängen<input type="file" accept="image/png,image/jpeg,image/webp" multiple hidden></label><small>Höchstens ${BILDER.anzahl}. Achte darauf, dass keine privaten Daten zu sehen sind.</small><div></div></div>
<p class="tf-fehler" data-gesamt role="alert" hidden></p>
<div class="ska-tun"><button type="submit" class="ska-knopf voll">${zu ? "Antwort senden" : "Ticket senden"}</button><button type="button" class="ska-knopf" data-weg>${zu || o.vorher ? "Abbrechen" : "Anderes Thema"}</button></div></form>`;
    const f = root.querySelector("form")!;
    const gesamt = root.querySelector<HTMLElement>("[data-gesamt]")!;
    const ort = root.querySelector<HTMLElement>(".tf-bilder > div")!;
    const datei = root.querySelector<HTMLInputElement>('input[type="file"]')!;
    const melden = (t = ""): void => {
      gesamt.textContent = t;
      gesamt.hidden = !t;
    };
    const bilderZeigen = (): void => {
      ort.innerHTML = bilder.map((b, i) => `<button type="button" data-bild="${i}" aria-label="Bild ${i + 1} entfernen"><img src="data:image/jpeg;base64,${b.inhalt}" alt=""></button>`).join("");
    };
    bilderZeigen();
    for (const x of f.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[name]")) {
      const wert = werte[x.name];
      if (wert === undefined) continue;
      if (x.type === "radio") (x as HTMLInputElement).checked = x.value === wert;
      else if (x.type === "checkbox") (x as HTMLInputElement).checked = !!wert;
      else x.value = wert;
    }
    // Aufnahmen gehen nur zusammen mit dem Bericht; die Wahl ist dieselbe wie bei „Fehler melden“ und in den Einstellungen
    const bericht = f.querySelector<HTMLInputElement>('[name="bericht"]');
    const aufn = f.querySelector<HTMLInputElement>('[name="aufnahmen"]');
    if (bericht && aufn) {
      const stand = (): void => {
        aufn.disabled = !bericht.checked;
        aufn.checked = bericht.checked && sprachPrefs().berichtAufnahmen;
      };
      stand();
      bericht.addEventListener("change", stand);
      aufn.addEventListener("change", () => setzeSprache({ berichtAufnahmen: aufn.checked }));
    }
    const weg = root.querySelector<HTMLButtonElement>("[data-weg]")!;
    weg.addEventListener("click", () => {
      if (zu || o.vorher) return o.abbrechen();
      if (thema === "fehler") werte.bericht = "";
      for (const [k, v] of new FormData(f)) if (typeof v === "string") werte[k] = v;
      themen();
    });
    datei.parentElement!.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      e.preventDefault();
      datei.click();
    });
    ort.addEventListener("click", (e) => {
      const b = (e.target as Element).closest<HTMLElement>("[data-bild]");
      if (!b) return;
      bilder.splice(Number(b.dataset.bild), 1);
      bilderZeigen();
    });
    datei.addEventListener("change", async () => {
      const neu = [...(datei.files ?? [])];
      datei.value = "";
      melden();
      for (const x of neu) {
        if (bilder.length >= BILDER.anzahl) {
          melden(`Höchstens ${BILDER.anzahl} Bilder.`);
          break;
        }
        const inhalt = await verkleinern(x);
        if (inhalt) bilder.push({ name: `bild-${bilder.length + 1}.jpg`, inhalt });
        else melden(`${x.name} ist kein Bild, das wir lesen können.`);
      }
      bilderZeigen();
    });
    f.addEventListener("input", (e) => {
      const x = (e.target as Element).closest<HTMLElement>(".falsch");
      if (!x) return;
      x.classList.remove("falsch");
      x.querySelector<HTMLElement>(".tf-fehler")!.hidden = true;
    });
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const roh = Object.fromEntries([...new FormData(f)].filter((x): x is [string, string] => typeof x[1] === "string"));
      const { ticket, fehler } = auswerten(form, { ...roh, version: version().slice(0, 30) });
      for (const x of root.querySelectorAll<HTMLElement>("[data-feld]")) {
        const t = fehler?.[x.dataset.feld!] ?? "";
        const p = x.querySelector<HTMLElement>(".tf-fehler")!;
        p.textContent = t;
        p.hidden = !t;
        x.classList.toggle("falsch", !!t);
      }
      melden();
      if (!ticket) {
        root.querySelector<HTMLElement>(".falsch :is(input, textarea)")?.focus();
        return;
      }
      const knopf = f.querySelector<HTMLButtonElement>('[type="submit"]')!;
      const wort = knopf.textContent!;
      knopf.disabled = weg.disabled = true;
      knopf.textContent = "Wird gesendet …";
      const anhaenge = bilder.map((b, i) => ({ ...b, name: `bild-${i + 1}.jpg` }));
      const senden = async (): Promise<{ nr?: number; wartet?: boolean; fehler?: string }> => {
        if (thema === "fehler" && roh.bericht) {
          const { fehlerTicketSenden } = await import("./fehlerMelden");
          return fehlerTicketSenden([ticket.titel, ticket.text, ...Object.entries(ticket.angaben).map(([k, v]) => `${k}: ${v}`)].join("\n"), { bilder: anhaenge });
        }
        const alt = o.vorher?.eingabe;
        // aus einem anderen Formular (z. B. Mithelfen) oder eine Antwort: Die Angaben von damals bleiben dabei
        const wieDamals = alt && (alt.daten?.quelle !== "Spiel" || alt.daten.zu);
        const r = await ticketSchicken(
          wieDamals
            ? { ...alt, titel: ticket.titel || alt.titel, text: ticket.text || undefined, anhaenge: [...(alt.anhaenge ?? []), ...anhaenge] }
            : {
                art: (zu ? ((zu.art as string) === "frage" ? "vorschlag" : zu.art) : ticket.art) as TicketArt,
                titel: (zu ? `Antwort zu #${zu.nr}: ${zu.titel}` : ticket.titel).slice(0, 200),
                text: ticket.text || undefined,
                version: version(),
                funkgruppe: store.settings.funkgruppe,
                daten: { quelle: "Spiel", ...(zu ? { zu: zu.nr } : {}), ...(Object.keys(ticket.angaben).length ? { angaben: ticket.angaben } : {}) },
                anhaenge: anhaenge.length ? anhaenge : undefined,
              },
        );
        return r.ergebnis === "gesendet" ? { nr: r.nr } : r.ergebnis === "wartet" ? { wartet: true } : { fehler: r.fehler };
      };
      const r = await senden().catch(() => ({ fehler: "Das Ticket konnte nicht gesendet werden" }) as { nr?: number; wartet?: boolean; fehler?: string });
      knopf.disabled = weg.disabled = false;
      knopf.textContent = wort;
      if (r.fehler) {
        const grund = r.fehler.replace(/\.$/, "");
        melden(`${grund}. Dein Text bleibt hier stehen.`);
        // Profil zu oder etwas anderes offen: Sonst merkt niemand, dass es nicht angekommen ist
        if (!root.isConnected || root.closest("[inert]")) toast(`Dein Ticket wurde nicht gesendet: ${grund}. Dein Text steht noch unter „Meine Tickets“.`, "error");
        return;
      }
      const antwortZu = zu?.nr ?? (o.vorher?.eingabe?.daten?.zu as number | undefined);
      if (antwortZu && r.nr) beantwortetMerken(antwortZu, r.nr);
      if (o.vorher) ticketVerwerfen(o.vorher.id);
      toast(r.nr ? `Danke! Ticket #${r.nr} ist angekommen.` : "Danke! Unser Server ist gerade nicht erreichbar. Dein Ticket wird automatisch nachgeschickt.");
      o.fertig();
    });
  };

  root.addEventListener("click", (e) => {
    const k = (e.target as Element).closest<HTMLElement>("[data-thema]")?.dataset.thema;
    if (!k) return;
    formular(FORMULARE[k], k);
    root.querySelector<HTMLElement>("input, textarea")?.focus({ preventScroll: true });
  });
  if (o.vorher) {
    const v = vonVorher(o.vorher);
    Object.assign(werte, v.werte);
    formular(v.form, v.thema);
  } else if (o.zu) formular(ANTWORT);
  else themen();
  return { root, zu: o.zu };
}
