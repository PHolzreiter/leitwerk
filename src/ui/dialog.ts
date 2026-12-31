/** Einfache modale Dialoge (ohne Browser-Alerts, die im Programmfenster stören). */
import { el } from "./dom";

export interface DialogAction {
  label: string;
  kind?: "primary" | "danger" | "plain";
  /** Rückgabe false = Dialog bleibt offen */
  onClick?: () => boolean | void | Promise<boolean | void>;
}

export interface DialogHandle {
  root: HTMLElement;
  close(): void;
  hide(): void;
  show(): void;
  setActionEnabled(index: number, on: boolean): void;
}

export function openDialog(opts: {
  title: string;
  body: HTMLElement;
  actions: DialogAction[];
  wide?: boolean;
  /** Esc wirkt wie dieser Knopf (Index in actions), statt das Fenster nur zu schließen, z. B. „Abbrechen“ bei laufender Arbeit */
  escKnopf?: number;
}): DialogHandle {
  const overlay = el("div", { class: "dlg-overlay" });
  // liegt ein angehobener Dialog offen (z. B. über dem Hauptmenü), kommt der neue auf dieselbe Ebene und damit darüber
  overlay.style.zIndex = [...document.querySelectorAll<HTMLElement>(".dlg-overlay")].at(-1)?.style.zIndex ?? "";
  const box = el("div", { class: `dlg${opts.wide ? " wide" : ""}`, role: "dialog", "aria-modal": "true" });
  const head = el("div", { class: "dlg-head" }, opts.title);
  const body = el("div", { class: "dlg-body" });
  body.appendChild(opts.body);
  const foot = el("div", { class: "dlg-foot" });
  const buttons: HTMLButtonElement[] = [];

  const close = () => {
    document.removeEventListener("keydown", onKey);
    overlay.remove();
  };
  const onKey = (e: KeyboardEvent) => {
    // liegt noch ein Dialog darüber, schließt Esc nur den
    const oben = [...document.querySelectorAll<HTMLElement>(".dlg-overlay")].filter((o) => o.style.display !== "none").at(-1);
    if (e.key !== "Escape" || overlay !== oben) return;
    e.preventDefault();
    const knopf = opts.escKnopf === undefined ? undefined : buttons[opts.escKnopf];
    if (knopf) knopf.click();
    else close();
  };

  for (const a of opts.actions) {
    const b = el("button", { class: `btn ${a.kind ?? "plain"}` }, a.label);
    b.addEventListener("click", async () => {
      const r = a.onClick ? await a.onClick() : undefined;
      if (r !== false) close();
    });
    buttons.push(b);
    foot.appendChild(b);
  }

  box.append(head, body, foot);
  overlay.appendChild(box);
  document.body.appendChild(overlay);
  document.addEventListener("keydown", onKey);
  const firstInput = body.querySelector<HTMLElement>("input, select, textarea");
  setTimeout(() => firstInput?.focus(), 0);

  return {
    root: body,
    close,
    hide: () => (overlay.style.display = "none"),
    show: () => (overlay.style.display = ""),
    setActionEnabled: (i, on) => {
      if (buttons[i]) buttons[i].disabled = !on;
    },
  };
}

/** Frage mit mehreren Knöpfen („Abbrechen“ kommt davor dazu); null = abgebrochen. */
export function wahlDialog<T extends string>(title: string, text: string, knoepfe: { id: T; label: string; kind?: DialogAction["kind"] }[]): Promise<T | null> {
  return new Promise((resolve) => {
    let result: T | null = null;
    const body = el("p", { style: "white-space:pre-line" }, text);
    const d = openDialog({
      title,
      body,
      actions: [{ label: "Abbrechen" }, ...knoepfe.map((k) => ({ label: k.label, kind: k.kind, onClick: () => void (result = k.id) }))],
    });
    // Auflösen, sobald der Dialog weg ist
    const obs = new MutationObserver(() => {
      if (!document.body.contains(d.root)) {
        obs.disconnect();
        resolve(result);
      }
    });
    obs.observe(document.body, { childList: true });
  });
}

/** Ja/Nein-Abfrage. */
export function confirmDialog(title: string, text: string, okLabel = "OK", danger = false): Promise<boolean> {
  return wahlDialog(title, text, [{ id: "ja", label: okLabel, kind: danger ? "danger" : "primary" }]).then((x) => x === "ja");
}

/** Mehrzeiliger Text; null = abgebrochen. */
export function textDialog(title: string, hinweis: string, vorgabe = "", okLabel = "Speichern"): Promise<string | null> {
  return new Promise((resolve) => {
    let result: string | null = null;
    const body = el("div", { class: "text-dialog" });
    const ta = el("textarea", { rows: "5", style: "width:100%;min-width:min(480px,80vw)" });
    ta.value = vorgabe;
    body.append(el("p", { class: "muted" }, hinweis), ta);
    const d = openDialog({
      title,
      body,
      actions: [
        { label: "Abbrechen" },
        {
          label: okLabel,
          kind: "primary",
          onClick: () => {
            result = ta.value.trim();
          },
        },
      ],
    });
    const obs = new MutationObserver(() => {
      if (!document.body.contains(d.root)) {
        obs.disconnect();
        resolve(result);
      }
    });
    obs.observe(document.body, { childList: true });
  });
}
