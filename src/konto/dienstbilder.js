// Bilder zu Dienstgraden, Abzeichen und Erfolgen: flach und bewegt. Nur Zeichnung, die Regeln stehen in dienstgrade.js.
// Diese Datei gibt es zweimal, im Spiel (src/konto/) und auf der Website (tickets-seite/). Sie muss in beiden gleich sein.
// Ohne Bewegung (BILD_STIL fehlt, „Animationen“ aus) ist jedes Bild vollständig zu sehen.

export const FARBEN = ["#5b6679", "#c58a5a", "#c3ccd9", "#f0c14b", "#c9a7ff"];
const SILBER = "#c3ccd9", GOLD = "#f0c14b";
let nummer = 0;

// ---- Schulterklappen ----

const KLAPPE = "M4 14 20 3 36 14V64H4Z";
const stern = (x, y, f, k = 1) => `<path transform="translate(${x} ${y}) scale(${k})" d="m0-7 2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z" fill="${f}"/>`;
const r2 = (n) => Math.round(n * 100) / 100;
const blatt = (x, y, winkel, l, f) => `<path transform="translate(${r2(x)} ${r2(y)}) rotate(${Math.round(winkel)})" d="M0 0C${r2(l * 0.36)} ${r2(-l * 0.3)} ${r2(l * 0.32)} ${r2(-l * 0.75)} 0 ${r2(-l)}C${r2(-l * 0.32)} ${r2(-l * 0.75)} ${r2(-l * 0.36)} ${r2(-l * 0.3)} 0 0Z" fill="${f}"/>`;
/** Lorbeer als Ellipse: l Blattlänge, paare je Seite, bis = Winkel des oberen Endes */
function lorbeer(cx, cy, rx, ry, l, paare, bis, f, dick) {
  let s = "";
  for (const v of [-1, 1]) {
    const p = (g) => [cx + v * rx * Math.sin((g * Math.PI) / 180), cy - ry * Math.cos((g * Math.PI) / 180)];
    const richtung = (g) => { const [a, b] = p(g + 1), [c, d] = p(g - 1); return (Math.atan2(c - a, b - d) * 180) / Math.PI; };
    const [a, b] = p(176), [c, d] = p(bis);
    s += `<path d="M${r2(a)} ${r2(b)}A${rx} ${ry} 0 0 ${v > 0 ? 0 : 1} ${r2(c)} ${r2(d)}" fill="none" stroke="${f}" stroke-width="${dick}"/>`;
    for (let j = 0; j < paare; j++) {
      const g = 169 - (j * (169 - bis)) / paare, [x, y] = p(g);
      s += blatt(x, y, richtung(g) - 38, l, f) + blatt(x, y, richtung(g) + 38, l * 0.88, f);
    }
    s += blatt(c, d, richtung(bis), l, f);
  }
  return s;
}

/** Schulterklappe zum Dienstgrad. g = 0 bis 7, "supervisor" oder "leitung" */
export function klappe(g, breite = 40) {
  let innen = "", grund = "#173a78", rand = "#3b8bff";
  if (g === "supervisor" || g === "leitung") {
    grund = "#17181d"; rand = GOLD;
    const kranz = (y) => lorbeer(20, y, 10.2, 10.2, 4, 6, 52, GOLD, 0.8);
    innen = `<circle cx="20" cy="13" r="2" fill="${GOLD}"/>` + (g === "supervisor" ? kranz(44) + stern(20, 44, GOLD)
      : `<rect x="8" y="58" width="24" height="3" fill="${GOLD}"/>${kranz(40)}${stern(20, 40, GOLD)}${stern(20, 23, GOLD, 0.75)}${stern(11, 28, GOLD, 0.55)}${stern(29, 28, GOLD, 0.55)}`);
  } else {
    const f = g > 4 ? GOLD : SILBER;
    if (g > 4) rand = GOLD;
    if (g === 7) innen = `<circle cx="20" cy="40" r="11" fill="none" stroke="${f}" stroke-width="3"/>${stern(20, 40, f)}`;
    else for (let j = 0; j < (g < 4 ? g : g - 3); j++) innen += g < 4 ? `<rect x="8" y="${52 - j * 12}" width="24" height="5" fill="${f}"/>` : stern(20, 55 - j * 13, f);
  }
  return `<svg class="dg-klappe" width="${breite}" height="${Math.round(breite * 1.7)}" viewBox="0 0 40 68" aria-hidden="true"><path d="${KLAPPE}" fill="${grund}" stroke="${rand}" stroke-width="2"/>${innen}</svg>`;
}

// ---- Dienstgrad-Karten ----
// Der Aufbau ist bei jedem Dienstgrad gleich. Mit jeder Stufe kommt nur etwas dazu.

const GEWEBE = {
  0: { stoff: ["#1a2230", "#1e2736"], ton: "#7f93b2", naht: 0 },
  1: { stoff: ["#14243f", "#182b4b"], ton: "#5b93e8", naht: 1, glanz: 1 },
  2: { stoff: ["#12274a", "#163058"], ton: "#4a92ff", naht: 2, glanz: 1 },
  3: { stoff: ["#102a56", "#153568"], ton: "#4a96ff", naht: 2, glanz: 1, ecke: 1, licht: 0.5 },
  4: { stoff: ["#1a2c47", "#223858"], ton: "#d5dde9", naht: 2, glanz: 1, ecke: 1, licht: 0.45, rand: 1, funken: 1, metall: ["#ffffff", "#a9b6c8", "#f4f7fb"] },
  5: { stoff: ["#10264d", "#15305f"], ton: GOLD, naht: 2, glanz: 1, ecke: 1, licht: 0.5, rand: 1, funken: 2 },
  6: { stoff: ["#0c1f47", "#112a5c"], ton: GOLD, naht: 2, glanz: 1, ecke: 1, licht: 0.6, rand: 2, funken: 3, kranz: 1 },
  7: { stoff: ["#0a1838", "#0e2048"], ton: GOLD, naht: 2, glanz: 1, ecke: 1, licht: 0.7, rand: 3, funken: 4, kranz: 1, strahlen: 0.13, staub: 12 },
  supervisor: { stoff: ["#17171b", "#1e1e23"], ton: GOLD, naht: 2, glanz: 1, ecke: 1, licht: 0.55, rand: 2, funken: 3, kranz: 1, strahlen: 0.08 },
  leitung: { stoff: ["#0f0f12", "#17171b"], ton: GOLD, naht: 2, glanz: 1, ecke: 1, licht: 0.8, rand: 3, funken: 5, kranz: 2, strahlen: 0.18, staub: 22 },
};
const GOLDMETALL = ["#fff0b8", "#d9a132", "#ffe08a"];
const FUNKEN = [[168, 52, 1.2, 0], [478, 46, 1.5, 0.8], [30, 182, 1, 1.5], [440, 92, 1.1, 0.4], [212, 214, 1.2, 1.9]];
const funke = (x, y, k, t) => `<path class="dg-funke" style="animation-delay:${t}s;transform-origin:${x}px ${y}px" d="M${x} ${r2(y - 6 * k)}l${r2(1.5 * k)} ${r2(4.5 * k)} ${r2(4.5 * k)} ${r2(1.5 * k)} ${r2(-4.5 * k)} ${r2(1.5 * k)} ${r2(-1.5 * k)} ${r2(4.5 * k)} ${r2(-1.5 * k)} ${r2(-4.5 * k)} ${r2(-4.5 * k)} ${r2(-1.5 * k)} ${r2(4.5 * k)} ${r2(-1.5 * k)}z" fill="#fff"/>`;

/** Karte zum Dienstgrad, 520 × 250. oben = kleine Zeile, name = Dienstgrad, unten = z. B. „1 Jahr dabei“ (alles ohne HTML-Zeichen) */
export function karte(g, oben, name, unten) {
  const k = GEWEBE[g], id = `dg${++nummer}`, metall = k.metall ?? (k.ton === GOLD ? GOLDMETALL : null), m = metall ? `url(#${id}m)` : k.ton;
  const seite = "M0 0H196C176 80 176 170 196 250H0Z", hoehe = metall ? 4 : 3, gross = name.length > 13 ? 28 : typeof g === "string" ? 33 : 37;
  const h = [`<defs><pattern id="${id}s" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="${k.stoff[0]}"/><rect width="4" height="8" fill="${k.stoff[1]}"/></pattern>`,
    metall ? `<linearGradient id="${id}m" x1="0" y1="0" x2="1" y2="1">${metall.map((f, i) => `<stop offset="${i / 2}" stop-color="${f}"/>`).join("")}</linearGradient>` : "",
    `<radialGradient id="${id}l"><stop offset="0" stop-color="${k.ton}" stop-opacity=".75"/><stop offset="1" stop-color="${k.ton}" stop-opacity="0"/></radialGradient><clipPath id="${id}k"><path transform="translate(42 24) scale(2.8)" d="${KLAPPE}"/></clipPath><clipPath id="${id}a"><path d="${seite}"/></clipPath></defs><rect width="520" height="250" fill="url(#${id}s)"/>`];
  if (k.strahlen) h.push(`<g class="dg-schein" opacity="${k.strahlen}">${Array.from({ length: 12 }, (_, j) => `<path transform="rotate(${j * 30} 98 125)" d="M98 125L36-400H160Z" fill="${k.ton}"/>`).join("")}</g>`);
  h.push(`<path d="${seite}" fill="#000" opacity=".24"/>`);
  if (k.licht) h.push(`<g clip-path="url(#${id}a)" opacity="${k.licht}"><circle class="dg-atem" cx="98" cy="125" r="118" fill="url(#${id}l)"/></g>`);
  h.push(`<path d="M196 0C176 80 176 170 196 250" fill="none" stroke="${k.rand ? m : k.stoff[1]}" stroke-width="${k.rand ? 4 : 3}"/>`);
  for (let j = 0; j < k.naht; j++) h.push(`<path transform="translate(${8 + j * 7})" d="M196 0C176 80 176 170 196 250" fill="none" stroke="${k.ton}" stroke-width="1.6" stroke-dasharray="8 5" opacity="${j ? 0.4 : 0.8}"/>`);
  if (k.ecke) h.push(`<path d="M520 250V190L460 250Z" fill="${m}" opacity=".9"/><path d="M520 178 448 250" stroke="${k.ton}" stroke-width="2" opacity=".5"/>`);
  for (let j = 0; j < (k.staub ?? 0); j++) h.push(`<circle class="dg-staub" style="animation-delay:-${((j * 37) % 48) / 10}s" cx="${((j * 97 + 215) % 505) + 8}" cy="258" r="${r2(1.2 + (j % 3) * 0.6)}" fill="#ffe08a"/>`);
  h.push(`<g class="dg-wackel">${k.kranz ? lorbeer(98, 122, 66, 90, 17, k.kranz > 1 ? 11 : 9, k.kranz > 1 ? 22 : 46, m, 2.4) : ""}<path transform="translate(40 29) scale(2.9)" d="${KLAPPE}" fill="#000" opacity=".4"/>${klappe(g, 112).replace("<svg ", '<svg x="42" y="24" ')}${k.glanz ? `<g clip-path="url(#${id}k)"><path class="dg-streif" d="M-36 226l56-213h25l-56 213z" fill="#fff" opacity=".35"/></g>` : ""}</g>`);
  h.push(`<text x="232" y="96" font-size="16" font-weight="500" fill="${k.ton}">${oben}</text><text x="231" y="136" font-size="${gross}" font-weight="700" fill="${metall ? m : "#fff"}">${name}</text><rect x="232" y="154" width="250" height="${hoehe}" rx="2" fill="${k.ton}" opacity=".28"/><rect class="dg-lauf" x="232" y="154" width="70" height="${hoehe}" rx="2" fill="${m}"/><text x="232" y="186" font-size="17" fill="${metall ? k.ton : "#c3cfe0"}">${unten}</text>`);
  if (k.rand) h.push(`<rect x="2" y="2" width="516" height="246" rx="6" fill="none" stroke="${m}" stroke-width="${2 + k.rand}"/>`);
  if (k.rand > 1) h.push(`<path d="M434 241H9V9H511V163" fill="none" stroke="${k.ton}" stroke-width="1.2" opacity=".65"/>`);
  if (k.rand > 2) for (const [x, y, a, b] of [[9, 9, 1, 1], [511, 9, -1, 1], [9, 241, 1, -1]]) h.push(`<g transform="translate(${x} ${y}) scale(${a} ${b})"><path d="M0 0H34L0 34Z" fill="${m}"/><path d="M42 0 0 42" stroke="${m}" stroke-width="2"/></g>`);
  h.push(...FUNKEN.slice(0, k.funken ?? 0).map((f) => funke(...f)));
  return `<svg class="dg-karte" viewBox="0 0 520 250" role="img" aria-label="${name}, ${unten}">${h.join("")}</svg>`;
}

// ---- Abzeichen ----
// Zeichen, 24 × 24, nur Linien. Jedes ist so in Teile zerlegt, dass es sich passend bewegt.

const EINS = 'pathLength="1"';
const teil = (d, klasse = "", mehr = "") => `<path d="${d}"${klasse && ` class="${klasse}"`}${mehr && ` ${mehr}`}/>`;
const ZEICHEN = {
  alarm: teil("M7 18v-5a5 5 0 0 1 10 0v5z", "dg-licht") + teil("M7 18v-5a5 5 0 0 1 10 0v5M5 21h14M5 18h14") + teil("M12 2v2", "dg-st1") + teil("M3.5 6l1.5 1.5", "dg-st2") + teil("M20.5 6 19 7.5", "dg-st2"),
  telefon: `<g class="dg-laeut">${teil("M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z")}</g>` + teil("M14.5 7.5a4 4 0 0 1 2.5 2.5", "dg-w1") + teil("M15.5 3.5a8 8 0 0 1 5.3 5.3", "dg-w2"),
  heli: `<g class="dg-schweb">${teil("M4 5h16", "dg-rotor")}${teil("M12 5v4M3 9h3l2 3M8 12c0-2 2-3 5-3 4 0 7 3 7 6s-2 3-4 3h-4c-3 0-4-3-4-6zM14 9v5h6M9 21h10M12 18v3M16 18v3")}</g>`,
  headset: teil("M4 14v-2a8 8 0 0 1 16 0v2M4 13h3v6H5a1 1 0 0 1-1-1zM20 13h-3v6h2a1 1 0 0 0 1-1zM19 19c0 2-2 2.5-5 2.5") + teil("M10 12v3", "dg-b1") + teil("M12 10.5v6", "dg-b2") + teil("M14 12v3", "dg-b3"),
  auto: `<g class="dg-ruck">${teil("M7 15H3V7h11v10M14 10h4l3 4v3h-2M9 17h5M8.5 9v4M6.5 11h4")}</g>` + teil("M7 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z") + teil("M1 21.5h22", "dg-strasse"),
  ort: teil("M8.5 21.5h7", "dg-schatten") + `<g class="dg-huepf">${teil("M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 7v6M9 10h6")}</g>`,
  haus: teil("M4 21V7l8-4 8 4v14z") + teil("M12 8v6M9 11h6", "dg-puls") + teil("M10 21v-4h4v4"),
  chat: teil("M4 5h16v11H10l-5 4v-4H4z") + teil("M8.5 10.5h.01", "dg-p1 dg-dick") + teil("M12 10.5h.01", "dg-p2 dg-dick") + teil("M15.5 10.5h.01", "dg-p3 dg-dick"),
  ticket: `<g class="dg-kipp">${teil("M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4zM14 7v2M14 11v2M14 15v2")}${teil("M6 12.2l1.6 1.6 3-3.5", "dg-haken", EINS)}</g>`,
  baby: `<g class="dg-wieg">${teil("M12 20a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM12 6c0-2 2-3 3-2M9.5 15.5c1.5 1.3 3.5 1.3 5 0")}${teil("M9.5 12h.01M14.5 12h.01", "dg-zwinker dg-dick")}</g>`,
  herz: `<g class="dg-puls">${teil("M12 20S4 15 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.5C20 15 12 20 12 20z")}</g>` + teil("M3 12h5l2-3 3 6 2-3h6", "dg-ekg", EINS),
  blitz: teil("M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1A4.5 4.5 0 0 1 17 15", "dg-wolke") + teil("M13 11l-3 5h4l-3 5", "dg-zuck"),
  mond: `<g class="dg-wieg">${teil("M20 14A8.5 8.5 0 1 1 10 4a7 7 0 0 0 10 10z")}</g>` + teil("M17 4v4M15 6h4", "dg-funk"),
  leute: teil("M5 10a2 2 0 1 0 0-4M2 17c0-2 1-4 3-4", "dg-l1") + teil("M12 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 19c0-4 2.5-6 6-6s6 2 6 6", "dg-l2") + teil("M19 10a2 2 0 1 1 0-4M22 17c0-2-1-4-3-4", "dg-l3"),
  sterne: teil("M10 5l1.5 4.5L16 11l-4.5 1.5L10 17l-1.5-4.5L4 11l4.5-1.5z", "dg-t1") + teil("M18 3v4M16 5h4", "dg-t2") + teil("M18 16v4M16 18h4", "dg-t3"),
  nebel: teil("M6 12a4 4 0 0 1 1-7.5A5 5 0 0 1 16.5 5 3.7 3.7 0 0 1 18 12") + teil("M4 15h12", "dg-n1") + teil("M8 18h12", "dg-n2") + teil("M5 21h9", "dg-n1"),
  karte: teil("M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14") + teil("M5.5 14.5l5-4 3 3 5-5", "dg-weg", EINS),
  vier: teil("M8 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 19c0-4 2-6 5-6 2 0 3 .7 4 2", "dg-l1") + teil("M16 10a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM12 15c1-1.3 2-2 4-2 3 0 5 2 5 6", "dg-l3"),
  geschenk: teil("M4 11h16v9H4zM12 11v9") + `<g class="dg-deckel">${teil("M3 7h18v4H3zM12 7v4M12 7c-5 0-5-4-2.5-4C11.5 3 12 7 12 7zM12 7c5 0 5-4 2.5-4C12.5 3 12 7 12 7z")}</g>`,
  rakete: teil("M12 21v-7", "dg-steig", EINS) + `<g class="dg-knall">${teil("M12 10V5M8 11 5 8M16 11l3-3M7 14H3M17 14h4M9 6 8 3M15 6l1-3")}</g>`,
  uhr: teil("M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z") + teil("M12 12V7", "dg-zg") + teil("M12 12h3.5", "dg-zk"),
  tausch: teil("M7 4 3 8l4 4M3 8h14", "dg-tl") + teil("M17 12l4 4-4 4M21 16H7", "dg-tr"),
};

/** zeichen = Name aus ZEICHEN, s = Stufe 0 bis 4, rund = Erfolg statt Wappen. Silber glänzt, Gold strahlt, EPISCH dreht und funkelt */
export function abzeichen(zeichen, s, rund = false, groesse = 68) {
  const f = FARBEN[s], id = `dg${++nummer}`;
  const form = rund ? '<circle cx="40" cy="41" r="28"' : '<path d="M40 12 65 21V42C65 57 55 65 40 70 25 65 15 57 15 42V21Z"';
  const hinten = s === 3 ? `<g class="dg-kranz">${Array.from({ length: 12 }, (_, j) => `<path transform="rotate(${j * 30} 40 41)" d="M38.2 5h3.6L40.7-3h-1.4z" fill="${f}"/>`).join("")}</g>`
    : s === 4 ? `<circle class="dg-welle" cx="40" cy="41" r="30" fill="none" stroke="${f}" stroke-width="2"/><g class="dg-ring"><circle cx="40" cy="41" r="38" fill="none" stroke="${f}" stroke-width="2" stroke-dasharray="43.7 16"/><circle cx="40" cy="3" r="3" fill="${GOLD}"/><circle cx="40" cy="79" r="3" fill="${GOLD}"/></g>` : "";
  const funken = s === 3 ? funke(66, 20, 0.8, 0.4) + funke(15, 58, 0.6, 1.7) : s === 4 ? funke(68, 17, 1, 0) + funke(12, 26, 0.8, 0.8) + funke(64, 67, 0.9, 1.6) : "";
  return `<svg class="dg-bild" width="${groesse}" height="${groesse}" viewBox="-3 -2 86 86" aria-hidden="true"><clipPath id="${id}">${form}/></clipPath>${hinten && `<g class="dg-hinten">${hinten}</g>`}${form} fill="${s === 4 ? "#2a2140" : "#1b2436"}"/><path d="M40 0h40v80H40z" clip-path="url(#${id})" fill="${f}" opacity=".1"/>${form} fill="none" stroke="${f}" stroke-width="4" stroke-linejoin="round"/><svg class="dg-zei" x="25" y="${rund ? 26 : 24}" width="30" height="30" viewBox="0 0 24 24" style="color:${s === 4 ? "#fff" : f}">${ZEICHEN[zeichen]}</svg>${s >= 2 ? `<g clip-path="url(#${id})"><path class="dg-glanz" d="M30 0h11L23 84H12z" fill="#fff"/></g>` : ""}${funken}</svg>`;
}

// ---- Bewegung ----

export const BILD_STIL = `
.dg-karte{display:block;width:100%;height:auto;border-radius:10px}
.dg-karte text{font-family:Inter,system-ui,sans-serif}
.dg-wackel{transform-origin:98px 125px;transform:rotate(-6deg);animation:dg-wackel 2.4s ease-in-out infinite}
@keyframes dg-wackel{0%,100%{transform:rotate(-8.5deg)}50%{transform:rotate(-3.5deg)}}
.dg-schein{transform-origin:98px 125px;animation:dg-schein 4.8s linear infinite}
@keyframes dg-schein{to{transform:rotate(30deg)}}
.dg-atem{transform-origin:98px 125px;animation:dg-atem 2.4s ease-in-out infinite}
@keyframes dg-atem{50%{transform:scale(1.15)}}
.dg-streif{animation:dg-streif 4.8s ease-in-out infinite}
@keyframes dg-streif{0%,25%{transform:none}60%,100%{transform:translateX(360px)}}
.dg-lauf{animation:dg-lauf 4.8s ease-in-out infinite}
@keyframes dg-lauf{50%{transform:translateX(180px)}}
.dg-staub{opacity:0;animation:dg-staub 4.8s linear infinite}
@keyframes dg-staub{0%{transform:none;opacity:0}15%,75%{opacity:.85}100%{transform:translateY(-270px);opacity:0}}
.dg-bild,.dg-zei{overflow:visible}
.dg-zei path{fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.dg-zei *{transform-box:view-box}
.dg-zei .dg-dick{stroke-width:2.6}
.dg-zei .dg-licht{fill:currentColor;stroke:none;opacity:.3;animation:dg-licht 1.6s linear infinite}
.dg-st1,.dg-st2{animation:dg-strahl 1.6s linear infinite}
.dg-st2{animation-delay:.12s}
@keyframes dg-licht{0%,8%{opacity:.75}16%{opacity:.1}24%,32%{opacity:.75}42%,100%{opacity:.08}}
@keyframes dg-strahl{0%,8%{opacity:1}16%{opacity:.25}24%,34%{opacity:1}44%,100%{opacity:.25}}
.dg-laeut{transform-origin:12px 12px;animation:dg-laeut 2.4s ease-in-out infinite}
@keyframes dg-laeut{0%,45%,100%{transform:none}5%,15%,25%,35%{transform:rotate(-11deg)}10%,20%,30%,40%{transform:rotate(9deg)}}
.dg-w1,.dg-w2{animation:dg-welle2 2.4s linear infinite}
.dg-w2{animation-delay:.12s}
@keyframes dg-welle2{0%,60%,100%{opacity:0}8%,18%{opacity:1}24%{opacity:.2}30%,46%{opacity:1}}
.dg-rotor{transform-origin:12px 5px;animation:dg-rotor .32s linear infinite}
@keyframes dg-rotor{0%,100%{transform:scaleX(1)}50%{transform:scaleX(.12)}}
.dg-schweb{animation:dg-schweb 2.8s ease-in-out infinite;transform-origin:12px 12px}
@keyframes dg-schweb{0%,100%{transform:translateY(.6px) rotate(-2deg)}50%{transform:translateY(-1.4px) rotate(3deg)}}
.dg-b1,.dg-b2,.dg-b3{transform-origin:12px 13.5px;animation:dg-pegel 1s ease-in-out infinite}
.dg-b2{animation-delay:.18s}
.dg-b3{animation-delay:.36s}
@keyframes dg-pegel{0%,100%{transform:scaleY(.3)}50%{transform:scaleY(1.15)}}
.dg-ruck{animation:dg-ruck .5s ease-in-out infinite}
@keyframes dg-ruck{50%{transform:translateY(-.5px)}}
.dg-strasse{stroke-dasharray:4 3;animation:dg-strasse .6s linear infinite}
@keyframes dg-strasse{to{stroke-dashoffset:7}}
.dg-huepf{transform-origin:12px 21px;animation:dg-huepf 1.8s cubic-bezier(.3,0,.5,1) infinite}
@keyframes dg-huepf{0%,50%,100%{transform:none}8%{transform:scale(1.08,.92)}25%{transform:translateY(-4px)}42%{transform:scale(1.06,.94)}}
.dg-schatten{transform-origin:12px 21.5px;animation:dg-schatten 1.8s ease-in-out infinite;opacity:.5}
@keyframes dg-schatten{0%,45%,100%{transform:none}25%{transform:scaleX(.35)}}
.dg-puls{transform-origin:12px 12px;animation:dg-puls 1.5s ease-in-out infinite}
@keyframes dg-puls{0%,50%,100%{transform:scale(1)}12%{transform:scale(1.14)}24%{transform:scale(1)}34%{transform:scale(1.09)}}
.dg-p1,.dg-p2,.dg-p3{animation:dg-tipp 1.4s ease-in-out infinite}
.dg-p2{animation-delay:.18s}
.dg-p3{animation-delay:.36s}
@keyframes dg-tipp{0%,60%,100%{transform:none;opacity:.45}28%{transform:translateY(-2.2px);opacity:1}}
.dg-kipp{transform-origin:12px 12px;animation:dg-kipp 3s ease-in-out infinite}
@keyframes dg-kipp{0%,60%,100%{transform:rotate(-5deg)}30%{transform:rotate(4deg)}}
.dg-haken{stroke-dasharray:1;animation:dg-haken 3s ease-out infinite}
@keyframes dg-haken{0%,15%{stroke-dashoffset:1;opacity:0}16%{opacity:1}35%,90%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.dg-wieg{transform-origin:12px 18px;animation:dg-wieg 2.6s ease-in-out infinite}
@keyframes dg-wieg{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
.dg-zwinker{transform-origin:12px 12px;animation:dg-zwinker 2.6s linear infinite}
@keyframes dg-zwinker{0%,86%,96%,100%{opacity:1}89%,93%{opacity:0}}
.dg-ekg{animation:dg-ekg 1.5s linear infinite}
@keyframes dg-ekg{from{stroke-dasharray:.42 1;stroke-dashoffset:.42}to{stroke-dasharray:.42 1;stroke-dashoffset:-1}}
.dg-wolke{animation:dg-wolke 3s ease-in-out infinite}
@keyframes dg-wolke{50%{transform:translateX(1px)}}
.dg-zuck{animation:dg-zuck 2.2s linear infinite}
@keyframes dg-zuck{0%,8%{opacity:1}12%{opacity:.1}16%,34%{opacity:1}48%,96%{opacity:.18}}
.dg-funk{transform-origin:17px 6px;animation:dg-funke 2s ease-in-out infinite}
.dg-l1,.dg-l2,.dg-l3{animation:dg-nick 2.4s ease-in-out infinite}
.dg-l2{animation-delay:.2s}
.dg-l3{animation-delay:.4s}
@keyframes dg-nick{0%,50%,100%{transform:none}25%{transform:translateY(-1.8px)}}
.dg-t1,.dg-t2,.dg-t3{transform-origin:10px 11px;animation:dg-blink 2.4s ease-in-out infinite}
.dg-t2{transform-origin:18px 5px;animation-delay:.7s}
.dg-t3{transform-origin:18px 18px;animation-delay:1.4s}
@keyframes dg-blink{0%,100%{transform:scale(1);opacity:1}50%{transform:scale(.55);opacity:.45}}
.dg-n1,.dg-n2{animation:dg-zieh 4.8s ease-in-out infinite}
.dg-n2{animation-direction:reverse}
@keyframes dg-zieh{0%,100%{transform:translateX(-1.8px)}50%{transform:translateX(1.8px)}}
.dg-weg{stroke-dasharray:1;animation:dg-weg 4.8s ease-in-out infinite}
@keyframes dg-weg{0%,8%{stroke-dashoffset:1;opacity:0}9%{opacity:1}50%,85%{stroke-dashoffset:0;opacity:1}100%{stroke-dashoffset:0;opacity:0}}
.dg-deckel{transform-origin:20px 11px;animation:dg-deckel 2.4s ease-in-out infinite}
@keyframes dg-deckel{0%,40%,100%{transform:none}10%{transform:rotate(3deg) translateY(-.5px)}22%{transform:rotate(12deg) translateY(-1.5px)}}
.dg-steig{stroke-dasharray:1;animation:dg-steig 2.4s ease-out infinite}
@keyframes dg-steig{0%{stroke-dashoffset:1;opacity:1}25%{stroke-dashoffset:0;opacity:1}45%,100%{stroke-dashoffset:0;opacity:.15}}
.dg-knall{transform-origin:12px 11px;animation:dg-knall 2.4s ease-out infinite}
@keyframes dg-knall{0%,22%{transform:scale(0);opacity:0}38%{transform:scale(1.08);opacity:1}65%{transform:scale(1);opacity:1}100%{transform:scale(1.05);opacity:0}}
.dg-zg,.dg-zk{transform-origin:12px 12px;animation:dg-dreh 2.4s linear infinite}
.dg-zk{animation-duration:4.8s}
.dg-tl{animation:dg-tl 1.6s ease-in-out infinite}
.dg-tr{animation:dg-tr 1.6s ease-in-out infinite}
@keyframes dg-tl{50%{transform:translateX(-1.5px)}}
@keyframes dg-tr{50%{transform:translateX(1.5px)}}
.dg-glanz{opacity:.28;transform:translateX(-62px);animation:dg-glanz 3.6s ease-in-out infinite}
@keyframes dg-glanz{0%,50%{transform:translateX(-62px)}90%,100%{transform:translateX(78px)}}
.dg-kranz{transform-origin:40px 41px;animation:dg-kranz 2.4s ease-in-out infinite}
@keyframes dg-kranz{0%,100%{transform:scale(.94);opacity:.45}50%{transform:scale(1.02);opacity:1}}
.dg-ring{transform-origin:40px 41px;animation:dg-dreh 9s linear infinite}
@keyframes dg-dreh{to{transform:rotate(360deg)}}
.dg-welle{opacity:0;transform-origin:40px 41px;animation:dg-welle 2.4s ease-out infinite}
@keyframes dg-welle{0%{transform:scale(.95);opacity:.8}100%{transform:scale(1.55);opacity:0}}
.dg-funke{animation:dg-funke 2.4s ease-in-out infinite}
@keyframes dg-funke{0%,100%{transform:scale(.2);opacity:.2}50%{transform:scale(1);opacity:1}}
@keyframes dg-auf{from{transform:scale(.3);opacity:0}}
@media (prefers-reduced-motion:reduce){:is(.dg-bild,.dg-karte) *{animation:none!important}}
.ohne-animation :is(.dg-bild,.dg-karte) *{animation:none!important}
`;
