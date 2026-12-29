// Dienstgrade, Abzeichen und Erfolge: Regeln, Bilder und die Ansicht „Mein Konto“.
// Diese Datei gibt es zweimal, im Spiel (src/konto/) und auf der Website (tickets-seite/). Sie muss in beiden gleich sein.

// ---- Regeln ----

/** Dienstgrade nach Tagen seit dem ersten Tag (Beitritt auf Discord oder erster Spieltag) */
export const RAENGE = [["Anwärter", 0], ["Helfer", 7], ["Oberhelfer", 30], ["Haupthelfer", 91], ["Dienstmeister", 182], ["Oberdienstmeister", 365], ["Hauptdienstmeister", 730], ["Ehrendienstmeister", 1826]];
/** verliehen, hängt an einer Rolle auf dem Discord-Server */
export const VERLIEHEN = { supervisor: "Dienstinspektor", leitung: "Dienstdirektor" };
export const STUFEN = ["", "Bronze", "Silber", "Gold", "EPISCH"];
export const FARBEN = ["#5b6679", "#c58a5a", "#c3ccd9", "#f0c14b", "#c9a7ff"];

const summe = (...namen) => (w) => namen.reduce((s, n) => s + (w[n] || 0), 0);
const stunden = (name) => (w) => Math.floor(((w[name] || 0) / 60) * 10) / 10;

/** Immer sichtbar, auch bei 0. ziele = Bronze, Silber, Gold, EPISCH */
export const ABZEICHEN = [
  { id: "dienst", gruppe: "Leitstelle", name: "Dienststunden", bild: "headset", wert: stunden("dispo"), ziele: [10, 50, 200, 500], text: "Stunden als Disponent", eins: "Stunde als Disponent" },
  { id: "notfall", gruppe: "Leitstelle", name: "Notfälle", bild: "alarm", wert: summe("nf"), ziele: [25, 100, 500, 2000], text: "Notfälle disponiert", eins: "Notfall disponiert" },
  { id: "transport", gruppe: "Leitstelle", name: "Transporte", bild: "auto", wert: summe("kt", "sek"), ziele: [25, 100, 500, 2000], text: "Transporte disponiert", eins: "Transport disponiert" },
  { id: "anruf", gruppe: "Leitstelle", name: "Anrufe", bild: "telefon", wert: summe("anrufe"), ziele: [50, 250, 1000, 5000], text: "Anrufe angenommen", eins: "Anruf angenommen" },
  { id: "flug", gruppe: "Pilot", name: "Flugstunden", bild: "heli", wert: stunden("flug"), ziele: [5, 25, 100, 300], text: "Stunden geflogen", eins: "Stunde geflogen" },
  { id: "einsatzflug", gruppe: "Pilot", name: "Einsatzflüge", bild: "ort", wert: summe("pEins"), ziele: [10, 50, 200, 500], text: "Einsätze geflogen", eins: "Einsatz geflogen" },
  { id: "ueberstellung", gruppe: "Pilot", name: "Überstellungen", bild: "haus", wert: summe("pUeb"), ziele: [5, 25, 100, 300], text: "Überstellungen geflogen", eins: "Überstellung geflogen" },
  { id: "funk", gruppe: "Gemeinschaft", name: "Funkfreudig", bild: "chat", wert: summe("nachrichten"), ziele: [50, 250, 1000, 5000], text: "Nachrichten auf Discord", eins: "Nachricht auf Discord" },
  { id: "mithelfer", gruppe: "Gemeinschaft", name: "Mithelfer", bild: "ticket", wert: summe("tickets"), ziele: [1, 5, 20, 50], text: "Tickets geschrieben", eins: "Ticket geschrieben" },
];

/** Geheim, bis man sie hat. Ein einziges Ziel = einmalig und gleich EPISCH */
export const ERFOLGE = [
  { id: "storch", name: "Storch", bild: "baby", wert: summe("geb"), ziele: [1, 5, 25, 100], text: "Geburten disponiert", eins: "Geburt disponiert" },
  { id: "herz", name: "Herzschlag", bild: "herz", wert: summe("rea"), ziele: [1, 10, 50, 200], text: "Reanimationen disponiert", eins: "Reanimation disponiert" },
  { id: "gross", name: "Großlage", bild: "leute", wert: summe("gl"), ziele: [1, 5, 20, 50], text: "Großeinsätze geleitet", eins: "Großeinsatz geleitet" },
  { id: "wetter", name: "Wetterfest", bild: "blitz", wert: summe("wet"), ziele: [1, 10, 50, 200], text: "Notfälle bei Gewitter, Schnee oder Sturm", eins: "Notfall bei Gewitter, Schnee oder Sturm" },
  { id: "eule", name: "Nachteule", bild: "mond", wert: stunden("nacht"), ziele: [1, 10, 50, 200], text: "Stunden zwischen 2 und 5 Uhr gespielt", eins: "Stunde zwischen 2 und 5 Uhr gespielt" },
  { id: "nachtflug", name: "Nachtflieger", bild: "sterne", wert: summe("nflug"), ziele: [1, 10, 50, 200], text: "Einsätze bei Nacht geflogen", eins: "Einsatz bei Nacht geflogen" },
  { id: "blind", name: "Blindflug", bild: "nebel", wert: summe("blind"), ziele: [1, 5, 20, 50], text: "Einsätze bei schlechter Sicht geflogen", eins: "Einsatz bei schlechter Sicht geflogen" },
  { id: "land", name: "Landeskenner", bild: "karte", wert: summe("fg"), ziele: [2, 3, 4, 6], text: "Funkgruppen mit eigenen Notfällen" },
  { id: "voll", name: "Volles Haus", bild: "vier", wert: summe("voll"), ziele: [1, 5, 20, 50], text: "Tage mindestens zu viert gespielt", eins: "Tag mindestens zu viert gespielt" },
  { id: "christ", name: "Christkind", bild: "geschenk", wert: summe("christ"), ziele: [1], einmal: "Am Heiligen Abend einen Einsatz abgeschlossen" },
  { id: "neujahr", name: "Prosit Neujahr", bild: "rakete", wert: summe("neujahr"), ziele: [1], einmal: "Zu Neujahr um Mitternacht im Dienst" },
  { id: "doppel", name: "Doppelschicht", bild: "uhr", wert: summe("doppel"), ziele: [1], einmal: "Acht Stunden Dienst an einem Tag" },
  { id: "beide", name: "Beide Seiten", bild: "tausch", wert: summe("beide"), ziele: [1], einmal: "Am selben Tag disponiert und geflogen" },
];
export const ALLE = [...ABZEICHEN, ...ERFOLGE];
/** Zähler je Tag für die Erfolge, dazu fg:<Funkgruppe> */
export const ZUSATZ = ["geb", "rea", "gl", "wet", "nacht", "nflug", "blind", "voll", "christ", "neujahr", "doppel", "beide"];
export const istZusatz = (k) => ZUSATZ.includes(k) || /^fg:NÖ-0[1-6]$/.test(k);

const erreicht = (a, wert) => a.ziele.filter((z) => wert >= z).length;
/** 0 = noch nichts, 1 bis 4 = Bronze bis EPISCH */
export const stufe = (a, werte) => { const n = erreicht(a, a.wert(werte)); return a.ziele.length === 1 && n ? 4 : n; };

export const tageSeit = (seit, jetzt = Date.now()) => {
  const von = Date.parse(`${seit}T00:00:00Z`);
  return Number.isFinite(von) ? Math.max(0, Math.floor((jetzt - von) / 86400000)) : 0;
};
export const rangNach = (tage) => RAENGE.filter(([, ab]) => tage >= ab).length - 1;
/** Schlüssel des Dienstgrads: "supervisor", "leitung" oder 0 bis 7 */
export const grad = (p) => (Object.hasOwn(VERLIEHEN, p.rolle ?? "") ? p.rolle : rangNach(tageSeit(p.seit)));
export const gradName = (g) => VERLIEHEN[g] ?? RAENGE[g]?.[0] ?? RAENGE[0][0];

/** Das sehen andere: Dienstgrad, Tage und die drei besten Abzeichen (nie die geheimen Erfolge) */
export function kurzfassung(p) {
  const beste = ABZEICHEN.map((a) => [a.id, stufe(a, p.werte), a.wert(p.werte) / a.ziele[3]]).filter((x) => x[1]).sort((a, b) => b[1] - a[1] || b[2] - a[2]);
  return { g: grad(p), t: tageSeit(p.seit), b: beste.slice(0, 3).map(([id, s]) => [id, s]) };
}
/** Kommt von einem anderen Rechner: nur durchlassen, was sicher passt */
export function kurzPruefen(k) {
  if (!k || typeof k !== "object") return null;
  const g = Object.hasOwn(VERLIEHEN, k.g) ? k.g : Number.isInteger(k.g) && RAENGE[k.g] ? k.g : null;
  if (g === null || !Number.isInteger(k.t) || k.t < 0 || k.t > 40000) return null;
  const b = (Array.isArray(k.b) ? k.b : []).slice(0, 3).filter((x) => ABZEICHEN.some((a) => a.id === x?.[0]) && [1, 2, 3, 4].includes(x[1])).map((x) => [x[0], x[1]]);
  return { g, t: k.t, b };
}
export const bildPruefen = (b) => (typeof b === "string" && b.length < 40000 && /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(b) ? b : null);

// ---- Bilder ----

const SILBER = "#c3ccd9", GOLD = "#f0c14b";
const stern = (x, y, f, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="m0-7 2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="${f}"/>`;
const kranz = (y) => `<path d="M10 ${y}c-1 8 4 13 10 14 6-1 11-6 10-14M12 ${y + 6}l-4-2M14 ${y + 11}l-4 1M28 ${y + 6}l4-2M26 ${y + 11}l4 1" fill="none" stroke="${GOLD}" stroke-width="2"/>`;

/** Schulterklappe zum Dienstgrad */
export function klappe(g, breite = 40) {
  let innen = "", grund = "#173a78", rand = "#3b8bff";
  if (g === "supervisor" || g === "leitung") {
    grund = "#17181d"; rand = GOLD;
    innen = `<circle cx="20" cy="13" r="2" fill="${GOLD}"/>` + (g === "supervisor" ? kranz(42) + stern(20, 44, GOLD)
      : `<rect x="8" y="58" width="24" height="3" fill="${GOLD}"/>${kranz(39)}${stern(20, 40, GOLD)}${stern(20, 23, GOLD, 0.75)}${stern(11, 28, GOLD, 0.55)}${stern(29, 28, GOLD, 0.55)}`);
  } else {
    const f = g > 4 ? GOLD : SILBER;
    if (g > 4) rand = GOLD;
    if (g === 7) innen = `<circle cx="20" cy="40" r="11" fill="none" stroke="${f}" stroke-width="3"/>${stern(20, 40, f)}`;
    else for (let j = 0; j < (g < 4 ? g : g - 3); j++) innen += g < 4 ? `<rect x="8" y="${52 - j * 12}" width="24" height="5" fill="${f}"/>` : stern(20, 55 - j * 13, f);
  }
  return `<svg class="dg-klappe" width="${breite}" height="${Math.round(breite * 1.7)}" viewBox="0 0 40 68" aria-hidden="true"><path d="M4 14 20 3 36 14V64H4Z" fill="${grund}" stroke="${rand}" stroke-width="2"/>${innen}</svg>`;
}

// Zeichen, 24 × 24, nur Linien
const ZEICHEN = {
  headset: "M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H5a1 1 0 0 1-1-1zM20 13h-3v6h2a1 1 0 0 0 1-1zM19 19c0 2-2 2.500-5 2.500",
  alarm: "M7 18v-5a5 5 0 0 1 10 0v5M5 21h14M5 18h14M12 2v2M3.500 6l1.500 1.500M20.500 6 19 7.500",
  auto: "M3 17V7h11v10M14 10h4l3 4v3h-2M9 17h5M8.500 9.500v5M6 12h5M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  telefon: "M5 4h4l2 5-2.500 1.500a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  heli: "M4 5h16M12 5v4M3 9h3l2 3M8 12c0-2 2-3 5-3 4 0 7 3 7 6s-2 3-4 3h-4c-3 0-4-3-4-6zM14 9v5h6M9 21h10M12 18v3M16 18v3",
  ort: "M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 7v6M9 10h6",
  haus: "M4 21V7l8-4 8 4v14zM12 8v6M9 11h6M10 21v-4h4v4",
  chat: "M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5",
  ticket: "M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2",
  baby: "M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 6c0-2 2-3 3-2M9.500 12h.01M14.500 12h.01M9.500 15.500c1.500 1.300 3.500 1.300 5 0",
  herz: "M12 20S4 15 4 9.500A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20zM3 12h5l2-3 3 6 2-3h6",
  leute: "M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 19c0-4 2.500-6 6-6s6 2 6 6M5 10a2 2 0 1 0 0-4M19 10a2 2 0 1 1 0-4M2 17c0-2 1-4 3-4M22 17c0-2-1-4-3-4",
  blitz: "M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.500-1A4.500 4.500 0 0 1 17 15M13 11l-3 5h4l-3 5",
  mond: "M20 14A8.500 8.500 0 1 1 10 4a7 7 0 0 0 10 10zM17 4v4M15 6h4",
  sterne: "M10 5l1.500 4.500L16 11l-4.500 1.500L10 17l-1.500-4.500L4 11l4.500-1.500zM18 3v4M16 5h4M18 16v4M16 18h4",
  nebel: "M6 12a4 4 0 0 1 1-7.500A5 5 0 0 1 16.500 5 3.700 3.700 0 0 1 18 12M4 15h12M8 18h12M5 21h9",
  karte: "M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14",
  vier: "M8 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM16 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM3 19c0-4 2-6 5-6 2 0 3 .7 4 2 1-1.300 2-2 4-2 3 0 5 2 5 6",
  geschenk: "M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-2.500-4C11.500 3 12 7 12 7zM12 7c5 0 5-4 2.500-4C12.500 3 12 7 12 7z",
  rakete: "M12 21v-7M12 10V5M8 11 5 8M16 11l3-3M7 14H3M17 14h4M9 6 8 3M15 6l1-3",
  uhr: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3",
  tausch: "M7 4 3 8l4 4M3 8h14M17 12l4 4-4 4M21 16H7",
};
let nummer = 0;
const zeichen = (name, farbe, x, y, g) => `<svg x="${x}" y="${y}" width="${g}" height="${g}" viewBox="0 0 24 24"><path d="${ZEICHEN[name]}" fill="none" stroke="${farbe}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const funke = (x, y, t) => `<path class="dg-funke" style="animation-delay:${t}s" d="M${x} ${y - 6}l1.500 4.500 4.500 1.500-4.500 1.500-1.500 4.500-1.500-4.500-4.500-1.500 4.500-1.500z" fill="#fff"/>`;

/** Abzeichen als Wappen, Erfolge rund. Die höchste Stufe dreht, glänzt und funkelt */
export function abzeichenBild(a, s, groesse = 60) {
  const rund = ERFOLGE.includes(a), f = FARBEN[s], id = `dg${++nummer}`;
  const form = rund ? '<circle cx="40" cy="40" r="28"' : '<path d="M40 12 65 21V42C65 57 55 65 40 70 25 65 15 57 15 42V21Z"';
  const innen = zeichen(a.bild, s === 4 ? "#fff" : f, 26, rund ? 26 : 25, 28);
  const episch = s !== 4 ? "" : `<clipPath id="${id}">${form}/></clipPath><g clip-path="url(#${id})"><path class="dg-glanz" d="M30 0h12L24 80H12z" fill="#fff" opacity=".3"/></g><g class="dg-ring"><circle cx="40" cy="40" r="37" fill="none" stroke="${f}" stroke-width="2" stroke-dasharray="42 16.1"/><circle cx="40" cy="3" r="3" fill="${GOLD}"/><circle cx="40" cy="77" r="3" fill="${GOLD}"/></g>${funke(68, 16, 0)}${funke(12, 22, 0.8)}${funke(64, 66, 1.6)}`;
  return `<svg class="dg-bild" width="${groesse}" height="${groesse}" viewBox="0 0 80 80" aria-hidden="true">${form} fill="${s === 4 ? "#2a2140" : "#1b2436"}" stroke="${f}" stroke-width="4"/>${episch}${innen}</svg>`;
}

// ---- Ansicht „Mein Konto“ ----

const html = (s) => String(s ?? "").replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);
export const zahl = (n) => n.toLocaleString("de-AT", { maximumFractionDigits: 1 });
const datum = (seit) => new Date(`${seit}T12:00:00Z`).toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" });
const tageText = (n) => `${zahl(n)} Tag${n === 1 ? "" : "e"}`;
const spanne = (tage) => ({ 0: "ab Tag 1", 7: "1 Woche", 30: "1 Monat", 91: "3 Monate", 182: "6 Monate", 365: "1 Jahr", 730: "2 Jahre", 1826: "5 Jahre" })[tage];
const balken = (teil) => `<span class="dg-balken"><i style="width:${Math.max(0, Math.min(100, Math.floor(teil * 100)))}%"></i></span>`;
export const bildOderBuchstabe = (name, bild, groesse = 40) => bildPruefen(bild) ? `<img class="dg-av" src="${bild}" alt="" width="${groesse}" height="${groesse}">`
  : `<span class="dg-av" style="width:${groesse}px;height:${groesse}px;font-size:${Math.round(groesse * 0.42)}px" aria-hidden="true">${html((String(name).trim()[0] || "?").toUpperCase())}</span>`;

/** Was man dafür getan hat, z. B. „5 Geburten disponiert“ */
export const leistung = (a, n) => a.einmal ?? `${zahl(n)} ${n === 1 && a.eins ? a.eins : a.text}`;

function knopf(a, werte) {
  const n = a.wert(werte), s = stufe(a, werte), naechste = a.ziele[erreicht(a, n)];
  const mehr = naechste ? `${balken(n / naechste)}<small>${STUFEN[s + 1]} ab ${zahl(naechste)}</small>` : a.einmal ? "" : "<small>Höchste Stufe erreicht</small>";
  return `<button type="button" class="dg-ab dg-s${s}" aria-pressed="false">${abzeichenBild(a, s)}<b>${html(a.name)}</b><small>${s ? STUFEN[s] : `${zahl(n)} / ${zahl(naechste)}`}</small><span class="dg-mehr" hidden><b>${html(a.name)}${s ? ` · ${STUFEN[s]}` : ""}</b><span>${html(leistung(a, n))}</span>${mehr}</span></button>`;
}

/** p = { name, nummer, bild, seit: "2026-08-12", rolle, werte } */
export function kontoAnsicht(p) {
  const g = grad(p), tage = tageSeit(p.seit), r = rangNach(tage), weiter = RAENGE[r + 1];
  const fort = VERLIEHEN[g] ? "<small>Verliehen vom LeitWerk-Team</small>"
    : weiter ? `${balken((tage - RAENGE[r][1]) / (weiter[1] - RAENGE[r][1]))}<small>Noch ${tageText(weiter[1] - tage)} bis ${weiter[0]}</small>` : "<small>Höchster Dienstgrad erreicht</small>";
  const entdeckt = ERFOLGE.filter((a) => stufe(a, p.werte));
  const gruppen = [...new Set(ABZEICHEN.map((a) => a.gruppe))];
  return `<div class="dg">
<div class="dg-kopf">${bildOderBuchstabe(p.name, p.bild, 56)}<div><b>${html(p.name)}</b><small>${[p.nummer && html(p.nummer), p.seit && `dabei seit ${datum(p.seit)}`].filter(Boolean).join(" · ")}</small></div></div>
<div class="dg-rang">${klappe(g, 44)}<div><b>${gradName(g)}</b><small>${tageText(tage)} dabei</small>${fort}</div></div>
<details class="dg-alle"><summary>Alle Dienstgrade</summary><div>${RAENGE.map(([name, ab], i) => `<span${i === g ? ' class="ist"' : ""}>${klappe(i, 30)}${name}<small>${spanne(ab)}</small></span>`).join("")}${Object.keys(VERLIEHEN).map((k) => `<span${k === g ? ' class="ist"' : ""}>${klappe(k, 30)}${VERLIEHEN[k]}<small>verliehen</small></span>`).join("")}</div></details>
${gruppen.map((x) => `<h3>${x}</h3><div class="dg-netz">${ABZEICHEN.filter((a) => a.gruppe === x).map((a) => knopf(a, p.werte)).join("")}</div>`).join("")}
<h3>Erfolge${entdeckt.length ? ` <span>${entdeckt.length} entdeckt</span>` : ""}</h3>${entdeckt.length ? `<div class="dg-netz">${entdeckt.map((a) => knopf(a, p.werte)).join("")}</div>` : ""}
<p class="dg-leer">${entdeckt.length ? "Es gibt noch mehr zu entdecken." : "Noch keine entdeckt. Erfolge sind geheim, bis du sie beim Spielen erreichst."}</p>
<div class="dg-info" aria-live="polite" hidden></div></div>`;
}

/** Kompakte Karte für andere (Lobby). k = Kurzfassung oder null */
export function kurzKarte(name, k, bild) {
  return `<div class="dg dg-kurz"><div class="dg-kopf">${bildOderBuchstabe(name, bild, 44)}<div><b>${html(name)}</b><small>${k ? `${gradName(k.g)} · ${tageText(k.t)} dabei` : "Zeigt keinen Dienstgrad"}</small></div>${k ? klappe(k.g, 28) : ""}</div>${k?.b.length ? `<div class="dg-beste">${k.b.map(([id, s]) => { const a = ABZEICHEN.find((x) => x.id === id); return `<span>${abzeichenBild(a, s, 46)}${html(a.name)}<small>${STUFEN[s]}</small></span>`; }).join("")}</div>` : ""}</div>`;
}

/** Details beim Zeigen, Antippen oder mit der Tastatur. Wird auf der Website als Text ausgeliefert, daher ohne Bezug nach außen */
export function kontoBedienen(wurzel) {
  const zeig = (e) => {
    const k = e.target.closest?.(".dg-ab"), info = wurzel.querySelector(".dg-info");
    if (!k || !info) return;
    for (const x of wurzel.querySelectorAll(".dg-ab")) x.setAttribute("aria-pressed", String(x === k));
    info.innerHTML = k.querySelector(".dg-mehr").innerHTML;
    info.hidden = false;
  };
  for (const art of ["mouseover", "focusin", "click"]) wurzel.addEventListener(art, zeig);
}

export const KONTO_STIL = `
.dg{color:#e9f0fb;font-size:14px;line-height:1.45;text-align:left}
.dg small{display:block;font-size:13px;color:#a9b8cd;font-weight:400}
.dg b{font-weight:600}
.dg svg{flex:none;overflow:visible}
.dg-kopf{display:flex;align-items:center;gap:14px}
.dg-kopf>div{flex:1;min-width:0}
.dg-kopf b{display:block;font-size:20px;line-height:1.25;overflow-wrap:anywhere}
.dg-av{border-radius:50%;background:#2f7cf6;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:600;flex:none;object-fit:cover}
.dg-rang{display:flex;align-items:center;gap:18px;margin:18px 0 10px;padding:16px 18px;background:rgba(255,255,255,.05);border-radius:12px}
.dg-rang>div{flex:1}
.dg-rang b{font-size:18px}
.dg-balken{display:block;height:6px;border-radius:3px;background:rgba(255,255,255,.14);margin:9px 0 5px;overflow:hidden}
.dg-balken i{display:block;height:100%;background:#3b8bff;border-radius:3px}
.dg-alle summary{cursor:pointer;color:#8fb8ff;font-size:14px;padding:6px 0;width:fit-content}
.dg-alle>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(126px,1fr));gap:16px 8px;padding:12px 0 6px;text-align:center;font-size:13px}
.dg-alle>div span{padding:8px 2px;border-radius:10px}
.dg-alle>div .ist{background:rgba(59,139,255,.16)}
.dg-alle svg{display:block;margin:0 auto 6px}
.dg h3{font-size:14px;font-weight:600;color:#c4d0e2;margin:20px 0 6px;padding:0;border:0}
.dg h3 span{color:#a9b8cd;font-weight:400;margin-left:6px}
.dg-netz{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:6px}
.dg-ab{font:inherit;color:inherit;background:none;border:1px solid transparent;border-radius:12px;padding:12px 4px 10px;cursor:pointer;text-align:center;min-width:0}
.dg-ab>b{display:block;font-size:13px}
.dg-ab .dg-bild{display:block;margin:0 auto 8px}
.dg-ab:hover,.dg-ab[aria-pressed=true]{background:rgba(59,139,255,.14);border-color:rgba(59,139,255,.7)}
.dg-ab:focus-visible{outline:2px solid #8fb8ff;outline-offset:2px}
.dg-s4>small{color:#d9c2ff;font-weight:600}
.dg .dg-leer{margin:8px 0 0;color:#a9b8cd;font-size:14px}
.dg-info{position:sticky;bottom:0;margin-top:14px;padding:12px 16px;border-radius:12px;background:#1a2333;border:1px solid rgba(150,185,235,.28)}
.dg-info>span{display:block}
.dg-kurz .dg-kopf b{font-size:16px}
.dg-beste{display:flex;gap:6px;margin-top:12px}
.dg-beste span{flex:1;text-align:center;font-size:12px}
.dg-beste svg{display:block;margin:0 auto 4px}
.dg-ring{transform-origin:40px 40px;animation:dg-dreh 9s linear infinite}
.dg-glanz{animation:dg-glanz 3.6s ease-in-out infinite}
.dg-funke{transform-box:fill-box;transform-origin:center;animation:dg-funke 2.4s ease-in-out infinite}
@keyframes dg-dreh{to{transform:rotate(360deg)}}
@keyframes dg-glanz{0%,55%{transform:translateX(-60px)}100%{transform:translateX(75px)}}
@keyframes dg-funke{0%,100%{transform:scale(.2);opacity:.2}50%{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){.dg-ring,.dg-glanz,.dg-funke{animation:none}.dg-glanz{opacity:0}}
.ohne-animation :is(.dg-ring,.dg-glanz,.dg-funke){animation:none}.ohne-animation .dg-glanz{opacity:0}
`;
