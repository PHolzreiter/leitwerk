// Dienstgrade, Abzeichen und Erfolge: Regeln und Bausteine für „Mein Konto“. Die Bilder zeichnet dienstbilder.js.
// Die Seite selbst steht im Spiel in ui/schaukasten.ts und auf der Website in kontoseite.js.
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

// ---- Bausteine für „Mein Konto“ ----

export const html = (s) => String(s ?? "").replace(/[&<>"']/g, (z) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[z]);
export const zahl = (n) => n.toLocaleString("de-AT", { maximumFractionDigits: 1 });
const datum = (seit) => new Date(`${seit}T12:00:00Z`).toLocaleDateString("de-AT", { day: "numeric", month: "long", year: "numeric" });
const tageText = (n) => `${zahl(n)} Tag${n === 1 ? "" : "e"}`;
export const bildOderBuchstabe = (name, bild, groesse = 40) => bildPruefen(bild) ? `<img class="dg-av" src="${bild}" alt="" width="${groesse}" height="${groesse}">`
  : `<span class="dg-av" style="width:${groesse}px;height:${groesse}px;font-size:${Math.round(groesse * 0.42)}px" aria-hidden="true">${html((String(name).trim()[0] || "?").toUpperCase())}</span>`;

/** Was man dafür getan hat, z. B. „5 Geburten disponiert“ */
export const leistung = (a, n) => a.einmal ?? `${zahl(n)} ${n === 1 && a.eins ? a.eins : a.text}`;
/** „LW-001, dabei seit 11. Oktober 2026“ */
export const seitText = (p) => [p.nummer && html(p.nummer), p.seit && `dabei seit ${datum(p.seit)}`].filter(Boolean).join(", ");

/** Stand bei einem Abzeichen: n = Wert, s = Stufe, ziel = nächstes Ziel (fehlt nach dem letzten), teile = wie voll jede Stufe ist (0 bis 1) */
export function stand(a, werte) {
  const n = a.wert(werte);
  return { n, s: stufe(a, werte), ziel: a.ziele[erreicht(a, n)], teile: a.ziele.map((z, i) => { const ab = a.ziele[i - 1] ?? 0; return Math.max(0, Math.min(1, (n - ab) / (z - ab))); }) };
}
/** Farbe zum i-ten Ziel. Einmalige Erfolge sind gleich EPISCH */
export const zielStufe = (a, i) => (a.ziele.length > 1 ? i + 1 : 4);

/** Alle Bereiche der Sammlung. Ein neuer entsteht von selbst, sobald ein Abzeichen eine neue gruppe hat. Von den Erfolgen nur die entdeckten */
export function bereiche(p) {
  const hat = (l) => l.filter((a) => stufe(a, p.werte));
  return [...[...new Set(ABZEICHEN.map((a) => a.gruppe))].map((name) => { const liste = ABZEICHEN.filter((a) => a.gruppe === name); return { name, liste, hat: hat(liste).length }; }),
    { name: "Erfolge", geheim: true, liste: hat(ERFOLGE), hat: hat(ERFOLGE).length }];
}

export const rangKarte = (p) => { const g = grad(p); return karte(g, VERLIEHEN[g] ? "Besonderer Dienstgrad" : "Dein Dienstgrad", gradName(g), `${tageText(tageSeit(p.seit))} dabei`); };
/** Der Weg zum nächsten Dienstgrad: Text und wie viel davon schon geschafft ist */
export function naechsterRang(p) {
  const t = tageSeit(p.seit), r = rangNach(t), w = RAENGE[r + 1];
  return w ? { text: `Noch ${tageText(w[1] - t)} bis ${w[0]}`, teil: (t - RAENGE[r][1]) / (w[1] - RAENGE[r][1]) } : { text: "Höchster Dienstgrad erreicht", teil: 1 };
}
/** Laufbahn mit allen Dienstgraden. Ein verliehener erscheint erst, wenn man ihn hat, und verlängert die Linie in Gold */
export function laufbahn(p, breite = 34) {
  const r = rangNach(tageSeit(p.seit)), v = VERLIEHEN[grad(p)], weg = r === RAENGE.length - 1 ? r : r + naechsterRang(p).teil;
  const punkt = (g, name, unten, klasse) => `<li class="${klasse}">${klappe(g, breite)}<i></i><b>${name.replace(/(?=meister|direktor|inspektor)/, "&shy;")}</b><small>${unten}</small></li>`;
  return `<ol class="dg-bahn" style="--n:${RAENGE.length + (v ? 1 : 0)};--x:${Math.round(weg * 1000) / 1000};--by:${Math.round(breite * 1.7) + 17}px">${v ? '<li class="dg-gold" aria-hidden="true"></li>' : ""}${RAENGE.map(([name, ab], i) => punkt(i, name, i ? spanne(ab) : "Tag 1", i > r ? "" : i === r && !v ? "da ist" : "da")).join("")}${v ? punkt(grad(p), v, "Verliehen", "da vl") : ""}</ol>`;
}

/** Kompakte Karte für andere (Lobby). k = Kurzfassung oder null */
export function kurzKarte(name, k, bild) {
  return `<div class="dg dg-kurz"><div class="dg-kopf">${bildOderBuchstabe(name, bild, 44)}<div><b>${html(name)}</b><small>${k ? `${gradName(k.g)} · ${tageText(k.t)} dabei` : "Zeigt keinen Dienstgrad"}</small></div>${k ? klappe(k.g, 28) : ""}</div>${k?.b.length ? `<div class="dg-beste">${k.b.map(([id, s]) => { const a = ABZEICHEN.find((x) => x.id === id); return `<span>${abzeichenBild(a, s, 46)}${html(a.name)}<small>${STUFEN[s]}</small></span>`; }).join("")}</div>` : ""}</div>`;
}

/** Laufbahn: --n Stationen, --x eigener Stand, --by Höhe der Linie. In einem schmalen Behälter (container-type) läuft sie von oben nach unten.
 *  dg-still: Abzeichen stehen still und bewegen sich, sobald man hinzeigt */
export const KONTO_STIL = `${BILD_STIL}.dg{color:#e9f0fb;font-size:14px;line-height:1.45;text-align:left}
.dg small{display:block;font-size:13px;color:#a9b8cd;font-weight:400}
.dg b{font-weight:600}
.dg svg{flex:none}
.dg-av{border-radius:50%;background:#2f7cf6;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:600;flex:none;object-fit:cover}
.dg-kopf{display:flex;align-items:center;gap:14px}
.dg-kopf>div{flex:1;min-width:0}
.dg-kopf b{display:block;font-size:16px;line-height:1.25;overflow-wrap:anywhere}
.dg-beste{display:flex;gap:6px;margin-top:12px}
.dg-beste span{flex:1;text-align:center;font-size:12px}
.dg-beste svg{display:block;margin:0 auto 4px}
.dg-still:not(:hover,:focus-visible) .dg-bild *,.dg-beste span:not(:hover) .dg-bild *{animation:none}
.dg-bahn{display:grid;grid-template-columns:repeat(var(--n),1fr);position:relative;text-align:center;list-style:none;margin:0;padding:0}
.dg-bahn>li:not(.dg-gold){display:flex;flex-direction:column;align-items:center;min-width:0;margin:0;padding:0 5px}
.dg-bahn svg{opacity:.3}
.dg-bahn .da svg{opacity:1}
.dg-bahn i{width:12px;height:12px;border-radius:50%;background:#2d3a52;margin:12px 0 10px;z-index:1}
.dg-bahn .da>i{background:#3b8bff}
.dg-bahn .ist>i{box-shadow:0 0 0 4px rgba(59,139,255,.3)}
.dg-bahn b{font-size:12px;line-height:1.35;font-weight:550;color:#a3b0c5;-webkit-hyphens:manual;hyphens:manual}
.dg-bahn .da b{color:#fff}
.dg-bahn small{font-size:12px;line-height:1.45;color:#a9b4c6}
.dg-bahn:before,.dg-bahn:after,.dg-gold{content:"";position:absolute;height:3px;margin:-.5px 0 0;left:calc(50%/var(--n));top:var(--by)}
.dg-bahn:before{width:calc((var(--n) - 1)*100%/var(--n));background:#2d3a52}
.dg-bahn:after{width:calc(var(--x)*100%/var(--n));background:#3b8bff}
.dg-gold{left:calc((var(--x) + .5)*100%/var(--n));width:calc((var(--n) - 1 - var(--x))*100%/var(--n));background:linear-gradient(90deg,#3b8bff,#f0c14b 22%);overflow:hidden;z-index:1}
.dg-gold:after{content:"";position:absolute;inset:0;width:70px;background:linear-gradient(90deg,transparent,#fff3c9,transparent);animation:dg-gold 4.8s linear infinite}
@keyframes dg-gold{0%{transform:translateX(-80px)}60%,100%{transform:translateX(1000px)}}
.dg-gold~li:not(.da)>i{background:#141b2b;box-shadow:inset 0 0 0 2px #a98a3c}
.dg-bahn .vl>i{background:#f0c14b;box-shadow:0 0 0 4px rgba(240,193,75,.28);z-index:2}
.dg-bahn .vl b{color:#f0c14b}
@container (max-width:700px){.dg-bahn{grid-template-columns:1fr}
.dg-bahn>li:not(.dg-gold){display:grid;grid-template-columns:30px 12px 1fr auto;gap:14px;text-align:left;height:58px;align-items:center;padding:0}
.dg-bahn svg{width:26px;height:44px;justify-self:center}
.dg-bahn i{margin:0}
.dg-bahn b{font-size:15px}
.dg-bahn small{font-size:13px}
.dg-bahn:before,.dg-bahn:after,.dg-gold{left:49px;top:29px;width:2px;height:calc((var(--n) - 1)*58px);margin:0}
.dg-bahn:after{height:calc(var(--x)*58px)}
.dg-gold{top:calc((var(--x) + .5)*58px);height:calc((var(--n) - 1 - var(--x))*58px);background:linear-gradient(#3b8bff,#f0c14b 22%)}
.dg-gold:after{display:none}}
@media (prefers-reduced-motion:reduce){.dg-gold:after{display:none}}
.ohne-animation .dg-gold:after{display:none}
`;
