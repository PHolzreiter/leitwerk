// Formulare für „Neues Ticket“. Eine Beschreibung für beides: So sieht die Seite aus, und so prüft der Server.
//
// art     Art im Ticket-Dienst (oder eine Funktion, wenn sie von den Antworten abhängt)
// titel   Überschrift des Tickets aus den Antworten
// felder  id, wort (Beschriftung), pflicht, max (Zeichen), hilfe, beispiel, lang (mehrzeilig), auswahl
//         Das Feld „text“ wird die Beschreibung des Tickets, alle anderen stehen darunter als Angaben.

const TEXT = { id: "text", lang: true, max: 4000 };
const SIMULATOR = ["MSFS 2024", "MSFS 2020", "X-Plane 12", "X-Plane 11"];

export const FORMULARE = {
  fehler: {
    wort: "Fehler melden",
    kurz: "Etwas funktioniert nicht oder sieht falsch aus.",
    zeichen: '<path d="M12 8.5v4.5M12 16.6v.1"/><path d="M10.4 4.2 2.9 17.3A1.8 1.8 0 0 0 4.5 20h15a1.8 1.8 0 0 0 1.6-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0Z"/>',
    art: "fehler",
    felder: [
      { id: "titel", wort: "Worum geht es?", pflicht: true, max: 120, beispiel: "Karte bleibt nach dem Alarm stehen" },
      { ...TEXT, wort: "Was ist passiert?", pflicht: true, hilfe: "Am besten Schritt für Schritt, damit wir es nachmachen können." },
      { id: "erwartet", wort: "Was hättest du erwartet?", max: 1000 },
      { id: "geraet", wort: "Womit spielst du?", auswahl: ["Windows", "Mac", "Pilotenansicht am Handy", "Weiß ich nicht"], halb: true },
      { id: "version", wort: "Version von LeitWerk", max: 30, beispiel: "1.0.4", halb: true },
    ],
  },
  idee: {
    wort: "Wunsch oder Idee",
    kurz: "Das würde LeitWerk besser machen.",
    zeichen: '<path d="M9 18h6M10 21h4"/><path d="M8.6 15.2A6.5 6.5 0 1 1 15.4 15.2c-.6.4-.9 1-.9 1.6V18h-5v-1.2c0-.6-.3-1.2-.9-1.6Z"/>',
    art: "idee",
    felder: [
      { id: "titel", wort: "Was wünschst du dir?", pflicht: true, max: 120, beispiel: "Mehrere Einsätze gleichzeitig markieren" },
      { ...TEXT, wort: "Beschreib deine Idee", pflicht: true, hilfe: "Wobei würde sie dir helfen?" },
    ],
  },
  fahrzeug: {
    wort: "Fahrzeug",
    kurz: "Ein Fahrzeug fehlt, stimmt nicht oder ist zu viel.",
    zeichen: '<path d="M14 17H9M5 17H3.5A1.5 1.5 0 0 1 2 15.5V7.5A1.5 1.5 0 0 1 3.5 6H14v11M14 9.5h4l3.5 4V17H19"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/><path d="M8 8.7v5M5.5 11.2h5"/>',
    art: "fahrzeug",
    titel: (f) => `${{ "Es fehlt": "Fahrzeug fehlt", "Es gibt es nicht mehr": "Fahrzeug gibt es nicht mehr" }[f.was] || "Fahrzeug korrigieren"}: ${f.name} (${f.dienststelle})`,
    felder: [
      { id: "was", wort: "Was ist los?", pflicht: true, auswahl: ["Es fehlt", "Die Angaben stimmen nicht", "Es gibt es nicht mehr"] },
      { id: "name", wort: "Funkrufname", pflicht: true, max: 60, halb: true },
      { id: "typ", wort: "Typ", auswahl: ["RTW", "RTW-C", "KTW", "NEF", "Hubschrauber", "Anderer"], halb: true },
      { id: "dienststelle", wort: "Dienststelle", pflicht: true, max: 100, beispiel: "Name oder Ort" },
      { id: "zeiten", wort: "Dienstzeiten", max: 200, beispiel: "Montag bis Freitag, 6 bis 18 Uhr" },
      { ...TEXT, wort: "Was sollen wir noch wissen?" },
    ],
  },
  ort: {
    wort: "Ort auf der Karte",
    kurz: "Dienststelle, Krankenhaus oder ein anderer Ort.",
    zeichen: '<path d="M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5Z"/><circle cx="12" cy="10" r="2.5"/>',
    art: (f) => ({ Dienststelle: "dienststelle", Krankenhaus: "krankenhaus" })[f.sorte] || "poi",
    titel: (f) => `${f.sorte === "Anderer Ort" ? "Ort" : f.sorte} ${f.was === "Fehlt" ? "fehlt" : "korrigieren"}: ${f.name}`,
    felder: [
      { id: "sorte", wort: "Welche Art von Ort?", pflicht: true, auswahl: ["Dienststelle", "Krankenhaus", "Anderer Ort"], halb: true },
      { id: "was", wort: "Was ist los?", pflicht: true, auswahl: ["Fehlt", "Die Angaben stimmen nicht"], halb: true },
      { id: "name", wort: "Name", pflicht: true, max: 100 },
      { id: "adresse", wort: "Adresse", max: 200, hilfe: "Oder eine Beschreibung, wie wir den Ort finden." },
      { ...TEXT, wort: "Beschreibung", hilfe: "Was fehlt oder stimmt nicht? Bei Krankenhäusern auch die Abteilungen." },
    ],
  },
  hubschrauber: {
    wort: "Hubschrauber",
    kurz: "Ein Modell für den Flugsimulator, das LeitWerk unterstützen soll.",
    zeichen: '<path d="M4 4.5h14M11 4.5V8M3 11.5l4 1M3 9.5v4"/><path d="M7 12.5C7 10 8.8 8 11.5 8H14c4 0 7 3 7 6.5 0 1-.8 1.5-1.7 1.5H11c-2.2 0-4-1.5-4-3.5Z"/><path d="M15 8v4.5h5.5M10 16v3M17 16v3M7.5 19.5h12"/>',
    art: "hubschrauber",
    titel: (f) => `Hubschrauber-Wunsch: ${f.hersteller} ${f.modell} – ${f.simulator}`,
    felder: [
      { id: "simulator", wort: "Simulator", pflicht: true, auswahl: SIMULATOR },
      { id: "hersteller", wort: "Hersteller im Simulator", pflicht: true, max: 60, halb: true },
      { id: "modell", wort: "Modell", pflicht: true, max: 60, beispiel: "H145", halb: true },
      { id: "link", wort: "Link zum Modell", max: 300, beispiel: "https://", hilfe: "Damit wir das richtige finden." },
      { ...TEXT, wort: "Was soll damit gehen?", hilfe: "Zum Beispiel Tablet im Cockpit, Funkgerät oder Flugplan im Navi." },
    ],
  },
  vorschlag: {
    wort: "Etwas anderes",
    kurz: "Alles, was sonst nirgends passt.",
    zeichen: '<path d="M20.5 11.5a8 8 0 0 1-8.5 8 9.5 9.5 0 0 1-3.7-.8L3.5 20l1.4-4.2a7.7 7.7 0 0 1-1.4-4.3 8 8 0 0 1 8.5-8 8 8 0 0 1 8.5 8Z"/><path d="M8.5 11.5h.1M12 11.5h.1M15.5 11.5h.1"/>',
    art: "vorschlag",
    felder: [
      { id: "titel", wort: "Worum geht es?", pflicht: true, max: 120 },
      { ...TEXT, wort: "Deine Nachricht", pflicht: true },
    ],
  },
};

/** Antwort auf ein eigenes Ticket, erreichbar über den Knopf im Ticket */
export const ANTWORT = {
  wort: "Antworten",
  felder: [{ ...TEXT, wort: "Deine Antwort", pflicht: true }],
};

export const BILDER = { anzahl: 3, bytes: 1_600_000 };

/** Prüft die Antworten. Ergebnis: { fehler: {feld: Text} } oder { ticket: {art, titel, text, angaben} } */
export function auswerten(form, roh) {
  const werte = {}, fehler = {};
  for (const f of form.felder) {
    const v = typeof roh?.[f.id] === "string" ? roh[f.id].replace(/\u0000/g, "").trim() : "";
    if (!v) { if (f.pflicht) fehler[f.id] = f.auswahl ? "Bitte wähle etwas aus." : "Bitte füll dieses Feld aus."; }
    else if (f.auswahl && !f.auswahl.includes(v)) fehler[f.id] = "Bitte wähle etwas aus.";
    else if (f.max && v.length > f.max) fehler[f.id] = `Höchstens ${f.max} Zeichen.`;
    else if (f.id === "link" && !/^https?:\/\/[^\s/]+\.\S+$/i.test(v)) fehler[f.id] = "Der Link muss mit https:// beginnen.";
    werte[f.id] = v;
  }
  if (Object.keys(fehler).length) return { fehler };
  return { ticket: {
    art: typeof form.art === "function" ? form.art(werte) : form.art,
    titel: (form.titel ? form.titel(werte) : werte.titel || "").slice(0, 200),
    text: werte.text || "",
    version: werte.version || "",
    angaben: Object.fromEntries(form.felder.filter((f) => !["titel", "text", "version"].includes(f.id) && werte[f.id]).map((f) => [f.wort.replace(/\?$/, ""), werte[f.id]])),
  } };
}
