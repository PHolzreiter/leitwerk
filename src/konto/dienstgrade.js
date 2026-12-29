// Dienstgrade, Abzeichen und Erfolge: Regeln und die Ansicht „Mein Konto“. Die Bilder zeichnet dienstbilder.js.
// Diese Datei gibt es zweimal, im Spiel (src/konto/) und auf der Website (tickets-seite/). Sie muss in beiden gleich sein.

import { BILD_STIL, FARBEN, abzeichen, karte, klappe } from "./dienstbilder.js";
export { FARBEN, klappe };

// ---- Regeln ----

/** Dienstgrade nach Tagen seit dem ersten Tag (Beitritt auf Discord oder erster Spieltag) */
export const RAENGE = [["Anwärter", 0], ["Helfer", 7], ["Oberhelfer", 30], ["Haupthelfer", 91], ["Dienstmeister", 182], ["Oberdienstmeister", 365], ["Hauptdienstmeister", 730], ["Ehrendienstmeister", 1826]];
/** verliehen, hängt an einer Rolle auf dem Discord-Server */
export const VERLIEHEN = { supervisor: "Dienstinspektor", leitung: "Dienstdirektor" };
export const STUFEN = ["", "Bronze", "Silber", "Gold", "EPISCH"];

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

/** Verglichen wird immer mit dem Höchsten bisher, damit nichts zweimal gemeldet wird. Zum Merken: { rang, verliehen } als Zahlen */
export const gradStand = (p) => ({ rang: rangNach(tageSeit(p.seit)), verliehen: Object.keys(VERLIEHEN).indexOf(p.rolle ?? "") + 1 });
/** Neuer Dienstgrad seit alt oder null. Mit einem verliehenen zählt der nach Tagen nicht als neu */
export const gradNeu = (alt, jetzt) => (jetzt.verliehen > alt.verliehen ? Object.keys(VERLIEHEN)[jetzt.verliehen - 1] : !jetzt.verliehen && jetzt.rang > alt.rang ? jetzt.rang : null);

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

/** Abzeichen als Wappen, Erfolge rund */
export const abzeichenBild = (a, s, groesse) => abzeichen(a.bild, s, ERFOLGE.includes(a), groesse);
const spanne = (tage) => ({ 0: "ab Tag 1", 7: "1 Woche", 30: "1 Monat", 91: "3 Monate", 182: "6 Monate", 365: "1 Jahr", 730: "2 Jahre", 1826: "5 Jahre" })[tage];
/** Karte zum neuen Dienstgrad (Meldung im Spiel und auf Discord) */
export const neueKarte = (g) => karte(g, VERLIEHEN[g] ? "Besonderer Dienstgrad" : "Neuer Dienstgrad", gradName(g), VERLIEHEN[g] ? "Verliehen vom LeitWerk-Team" : g ? `${spanne(RAENGE[g][1])} dabei` : "Willkommen bei LeitWerk");

// ---- Ansicht „Mein Konto“ ----

const html = (s) => String(s ?? "").replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);
export const zahl = (n) => n.toLocaleString("de-AT", { maximumFractionDigits: 1 });
const datum = (seit) => new Date(`${seit}T12:00:00Z`).toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" });
const tageText = (n) => `${zahl(n)} Tag${n === 1 ? "" : "e"}`;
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
<div class="dg-rang">${karte(g, VERLIEHEN[g] ? "Besonderer Dienstgrad" : "Dein Dienstgrad", gradName(g), `${tageText(tage)} dabei`)}${fort}</div>
<details class="dg-alle"><summary>Alle Dienstgrade</summary><div>${RAENGE.map(([name, ab], i) => `<span${i === g ? ' class="ist"' : ""}>${klappe(i, 40)}${name}<small>${spanne(ab)}</small></span>`).join("")}${Object.keys(VERLIEHEN).map((k) => `<span${k === g ? ' class="ist"' : ""}>${klappe(k, 40)}${VERLIEHEN[k]}<small>verliehen</small></span>`).join("")}</div></details>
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

/** In der Übersicht stehen die Abzeichen still und bewegen sich, sobald man hinzeigt oder tippt */
export const KONTO_STIL = `${BILD_STIL}.dg{color:#e9f0fb;font-size:14px;line-height:1.45;text-align:left}
.dg small{display:block;font-size:13px;color:#a9b8cd;font-weight:400}
.dg b{font-weight:600}
.dg svg{flex:none}
.dg-kopf{display:flex;align-items:center;gap:14px}
.dg-kopf>div{flex:1;min-width:0}
.dg-kopf b{display:block;font-size:20px;line-height:1.25;overflow-wrap:anywhere}
.dg-av{border-radius:50%;background:#2f7cf6;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:600;flex:none;object-fit:cover}
.dg-rang{max-width:520px;margin:18px 0 10px}
.dg-rang>small{margin-top:8px}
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
.dg-ab:not(:hover,:focus,[aria-pressed=true]) .dg-bild *,.dg-beste span:not(:hover) .dg-bild *{animation:none}
`;
