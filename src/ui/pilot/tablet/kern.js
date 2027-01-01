/* Tablet im Hubschrauber, gemeinsamer Kern beider Aussehen: Daten holen, Karte, Zielort buchen, Monitor, Sprechen, Blättern.
   Ein Aussehen (standard.js, avionik.js) meldet sich mit K.dazu({ name, geruest, zeichnen(m, A) → { bereich: html } … }).
   Geschrieben in heutigem JavaScript, tools/tablet_bauen.mjs macht ES5 daraus. Nur Browser-Funktionen verwenden, die es
   auch in alten Browsern gibt (kein fetch, kein Promise, keine Pointer-Ereignisse). */
const K = (() => {
  // Ansicht (nur hier): Reiter, offener Einsatz, Buchen-Schritt …
  const A = { tab: "einsatz", sub: "einsatz", liste: "", was: "", sel: "", adr: "", neu: {}, buchen: false, bs: "v", kh: "", seite: "", seiteAb: 0, auf: {}, alarmKlein: "", alarmWeg: 0 };
  const AUSSEHEN = {};
  let S = {}, online = false, daten = false, fehl = 9, D = null, letzt = "", warB = false, warA = false, warP = 0;
  let tabv = null, verbSpaeter = false; // H145: { laeuft, andere }
  let P = {};
  try { P = JSON.parse(localStorage.getItem("lw-efb") || "{}") || {}; } catch (x) { P = {}; }
  const $ = (s, w) => (w || document).querySelector(s);
  const $$ = (s, w) => { const l = (w || document).querySelectorAll(s), a = []; for (let i = 0; i < l.length; i++) a.push(l[i]); return a; };
  const id$ = (i) => document.getElementById(i);
  const e = (s) => String(s === undefined || s === null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const jede = (l, f) => (l || []).map(f).join("");
  const weg$ = (el) => { if (el.parentNode) el.parentNode.removeChild(el); };
  const darueber = (el, sel) => { for (; el && el.nodeType === 1; el = el.parentNode) if ((el.matches || el.webkitMatchesSelector).call(el, sel)) return el; return null; };
  const hoch = () => innerWidth < innerHeight;
  // Jedes Tablet hat eine andere Auflösung (EC135 T1 nur rund 480 x 720). Die Seite wird immer mindestens in der Größe
  // aufgebaut, für die sie gestaltet ist, und dann als Ganzes verkleinert: überall gleiche Schrift, nichts muss geblättert werden.
  let mass = 1;
  const rand = (x) => { const b = x.getBoundingClientRect(); return { top: b.top / mass, bottom: b.bottom / mass, left: b.left / mass, width: b.width / mass, height: b.height / mass }; };
  function anpassen() {
    const W = innerWidth, H = innerHeight, b = document.body, s = b.style; if (!W || !H) return;
    // Das Tablet der H145 (nur es antwortet, siehe unten) bleibt, wie es ist
    const f = tabv ? 1 : Math.max(0.55, Math.min(1, W / (hoch() ? 700 : 1000), H / (hoch() ? 1000 : 640)));
    const neu = f < 1 ? [f, W, H, D.name].join() : ""; if (neu === b.getAttribute("data-mass")) return; b.setAttribute("data-mass", neu); mass = f;
    s.position = f < 1 ? "absolute" : ""; s.width = f < 1 ? W / f + "px" : ""; s.height = f < 1 ? H / f + "px" : "";
    s.webkitTransformOrigin = s.transformOrigin = "0 0"; s.webkitTransform = s.transform = f < 1 ? `scale(${f})` : "";
    // die Leisten des Simulators werden nicht mit verkleinert
    const o = 46 / f, u = 62 / f, av = D.name === "avionik";
    id$("leisten").textContent = f < 1 ? `#app,#buchen:not(:empty),#verb:not(:empty),#alarm.offen{top:${o}px;bottom:${u}px}.alk{top:${o + (av ? 48 : 8)}px}#toast,#meld{top:${o + (av ? 100 : 64)}px}` : "";
  }
  const merken = () => { try { localStorage.setItem("lw-efb", JSON.stringify(P)); } catch (x) {} };

  // ---------------------------------------------------------------- Einsatzcode: Farbe und Muster (Kopie von src/ui/fenster/pilot/marke.js)
  const C = { rot: ["#d32f2f", "#f2a7a7", "#fff"], orange: ["#f57c00", "#ffcc99", "#15181c"], gelb: ["#fbc02d", "#fde68a", "#15181c"], "grün": ["#2e9d4a", "#a9dcb6", "#fff"] };
  function code(c, stufe) {
    const s = String(stufe || ""), f = Object.keys(C).filter((k) => s.indexOf(k) >= 0)[0], i = "background:#fff;color:#15181c;padding:1px 7px;";
    let a = "background:#6b7280;padding:4px 10px;", b = "color:#fff;";
    if (/^ALS/.test(s) && f) { a = `background:${C[f][0]};padding:4px 10px;`; b = `color:${C[f][2]};`; }
    else if (/^BLS\/ALS/.test(s)) { a = "background:repeating-linear-gradient(135deg,#7d64cc 0 5px,#d9d0f7 5px 9px);padding:3px;"; b = "background:#7d64cc;color:#fff;padding:1px 7px;"; }
    else if (/^BLS/.test(s) && f) { a = `background:repeating-linear-gradient(135deg,${C[f][0]} 0 5px,${C[f][1]} 5px 9px);padding:3px;`; b = i; }
    else if (/^Sekundär.*sofort/.test(s)) { a = "border:2px solid #b4232a;background:repeating-linear-gradient(90deg,#fde3e3 0 6px,#ffffff 6px 12px);padding:2px 8px;"; b = "color:#8f1b21;"; }
    else if (/^Sekundär/.test(s)) { a = "border:2px solid #2f6fb5;background:#e8f0fa;padding:2px 8px;"; b = "color:#1f4f8a;"; }
    else if (/^Akut/.test(s)) { a = "background:#3a9c8f;padding:3px;"; b = i; }
    else if (/^Telemed/.test(s)) { a = "border:2px dashed #2563eb;background:#eef3fe;padding:2px 8px;"; b = "color:#1d4ed8;"; }
    else if (/^Weitergabe/.test(s)) { a = "border:2px dotted #6b7280;background:#f3f5f8;padding:2px 8px;"; b = "color:#374151;"; }
    else if (/^Gro/.test(s)) { a = "background:repeating-linear-gradient(45deg,#475569 0 6px,#fbc02d 6px 12px);padding:3px;"; b = i; }
    else if (/^Alpin/.test(s)) { a = "background:linear-gradient(135deg,#8d6e63 0 60%,#5d4037 60%);padding:4px 10px;"; }
    return `<span class="code" style="${a}"><span style="${b}">${e(c)}</span></span>`;
  }

  // ---------------------------------------------------------------- Daten übersichtlich
  const PHASEN = ["Bereitschaft", "Alarm", "Anflug", "Am Einsatzort", "Transport", "Am Krankenhaus", "Frei"];
  const LANG = { 1: "Frei auf Wache", 2: "Zum Berufungsort", 3: "Am Berufungsort", 4: "Zum Zielort", 5: "Am Zielort", 6: "Frei über Funk", 8: "Bereitschaft", 9: "Quittieren" };
  const mmss = (s) => Math.floor(s / 60) + ":" + ("0" + (s % 60)).slice(-2);
  function M() {
    const n = S.neu || {}, t = n.tab || {}, L = n.liste || [], akt = L.filter((x) => x.laeuft)[0] || null, st = t.st || n.st || { n: "–", t: "", f: "#9aa3b5" };
    const m = { S, n, t, L, akt, st, online, hoch: hoch(), heli: t.heli || S.heli || "LeitWerk", unter: S.unter || "", uhr: t.uhr || n.uhr || "", ent: n.ent, plan: (n.planT || "").replace(/\s*·\s*danach.*$/, ""), bl: ((n.pats || [])[0] || {}).blatt || null, gs: t.gs, alarm: Date.now() < A.alarmWeg ? null : n.alarm, meldung: n.meldung && n.meldung.text, wx: n.wx, flug: t.flug || null, wetter: t.wetter || "", bereit: n.bereitIn > 0 ? mmss(n.bereitIn) : "" };
    m.phase = n.alarm ? 1 : { 9: 1, A: 1, F: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }[st.n] || 0;
    m.imBr = !!m.gs && m.phase === 3 && (m.gs.schritt === 1 || m.gs.schritt === 2);
    m.phasen = PHASEN.map((p, i) => (i === 3 && m.imBr ? "Im Bereitstellungsraum" : p));
    m.sel = A.sel ? L.filter((x) => x.id === A.sel)[0] || null : null;
    // basis: der Einsatz, um den es geht; it: was gerade offen ist (nichts, solange die Liste offen ist)
    m.basis = m.sel || akt; m.bLive = !!m.basis && m.basis === akt;
    m.it = A.liste ? null : m.basis; m.live = !!m.it && m.bLive;
    m.subs = !m.basis ? [] : [["einsatz", "Einsatz"], m.bLive && m.gs ? ["gs", "Großeinsatz"] : null, !m.bLive || m.bl || n.kt || (m.phase >= 3 && (!m.gs || (n.pats || []).length)) ? ["patient", "Patient"] : null, m.bLive && m.bl && m.bl.w ? ["monitor", "Monitor"] : null, fzVon(m).some((f) => !f.ich) ? ["einheiten", "Einheiten"] : null, m.bLive && ((t.abf || []).length || (m.basis.meldebild && !m.gs)) ? ["abfrage", "Abfrage"] : null, ["verlauf", "Verlauf"]].filter(Boolean);
    if (m.basis && !m.subs.some((s) => s[0] === A.sub)) A.sub = "einsatz"; // gibt es den Reiter nicht mehr, bleibt es bei „Einsatz“
    m.sub = m.it ? A.sub : "einsatz";
    m.keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((nr) => { const k = nr === "7" ? null : (n.alleSt || []).filter((x) => x.nummer === nr)[0]; return { nr, da: !!k, f: k ? k.farbe : "", kurz: k ? k.kurz : "", lang: LANG[nr] || "", an: !!k && (k.aktiv || st.n === nr), cmd: k ? k.aktion : "" }; });
    m.kommt = !akt && /^[AF]$/.test(st.n);
    m.leer = m.kommt ? ["Alarm", "Der Einsatz erscheint gleich."] : S.heli ? ["Kein Alarm", "Neue Einsätze erscheinen hier von selbst, der Melder klingelt."] : ["Kein Hubschrauber", "Wähle am PC im Piloten-Interface deinen Hubschrauber."];
    const tt = n.tetra || {}, kanal = (S.funk && S.funk.kanal) || "Funk frei";
    m.grWarn = !!(t.gr && t.gr.warn); m.funkWarn = /kein Großeinsatz/.test(kanal);
    m.funk = tt.kopf ? tt.kopf + (tt.wer ? ", " + tt.wer : "") : kanal.replace(/^⚠\s*/, "").replace(/^RD-NOE-\d+ · /, "");
    // Karte: auf dem Heimweg (Status 6) ist der Stützpunkt das Ziel
    const k = t.karte || null, h = k && !k.ziel && k.heimweg;
    m.karte = h ? { ...k, ziel: h.ziel, nav: h.nav } : k;
    m.nav = m.karte && m.karte.nav;
    m.kann = !!(S.funk && (S.funk.knoepfe || []).length);
    return m;
  }
  const kursT = (n) => (n && n.mag ? n.mag + "°" : "");

  // ---------------------------------------------------------------- Karte: Kacheln von basemap.at
  const REL = "bmapgelaende/grau/google3857/#.jpeg", TXT = "bmapoverlay/normal/google3857/#.png";
  const FARBEN = { strasse: ["Hell", ["geolandbasemap/normal/google3857/#.png"]], topo: ["Gedämpft", ["geolandbasemap/normal/google3857/#.png", "rgba(8,12,18,.3)"]], dunkel: ["Dunkel", [REL, "rgba(9,13,19,.76)", TXT]], gruen: ["Gelände", [REL, "rgba(16,66,32,.76)", TXT]], luft: ["Luftbild", ["bmaporthofoto30cm/normal/google3857/#.jpeg", TXT]] };
  const farbe = () => (FARBEN[P["karte_" + D.name]] ? P["karte_" + D.name] : D.karte || "strasse");
  const PI = Math.PI;
  let zieht = null; // Karte, die gerade mit der Maus gezogen wird
  class Karte {
    constructor() {
      this.el = document.createElement("div"); this.el.className = "karte"; this.z = 12; this.lat = 48.4; this.lon = 15.6; this.modus = "passend"; this.imgs = {};
      this.el.innerHTML = '<div class="kach"></div><div class="mkn"></div><div class="quelle">Datenquelle: basemap.at</div>';
      this.kach = this.el.childNodes[0]; this.mk = this.el.childNodes[1];
      this.el.onmousedown = (v) => { zieht = { k: this, x: v.clientX, y: v.clientY, p: this.px(this.lat, this.lon), los: false }; v.preventDefault(); };
      this.el.onwheel = (v) => { v.preventDefault(); this.zoom(v.deltaY < 0 ? 1 : -1); };
    }
    ziehen(z, v) {
      const dx = (v.clientX - z.x) / mass, dy = (v.clientY - z.y) / mass;
      if (!z.los && Math.abs(dx) + Math.abs(dy) < 6) return;
      if (!z.los) { z.los = true; this.modus = "frei"; knoepfe(); }
      const l = this.ll(z.p.x - dx, z.p.y - dy); this.lat = l.lat; this.lon = l.lon; this.zeichnen();
    }
    px(lat, lon) { const n = 256 * 2 ** this.z, s = Math.sin((lat * PI) / 180); return { x: ((lon + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * PI)) * n }; }
    ll(x, y) { const n = 256 * 2 ** this.z, m = PI - (2 * PI * y) / n; return { lat: (180 / PI) * Math.atan(0.5 * (Math.exp(m) - Math.exp(-m))), lon: (x / n) * 360 - 180 }; }
    zoom(d) { this.z = Math.max(7, Math.min(18, this.z + d)); if (this.modus === "passend") { this.modus = "folgen"; this.mitte(); } this.zeichnen(); knoepfe(); }
    rand() { return D.kartenRand ? D.kartenRand(this.el) : { l: 46, r: 90, o: 46, u: 40 }; }
    mitte() { const d = this.d; if (d && d.ich) this.zentriere(this.px(d.ich.lat, d.ich.lon)); }
    zentriere(p) { const r = this.rand(), l = this.ll(p.x - (r.l - r.r) / 2, p.y - (r.o - r.u) / 2); this.lat = l.lat; this.lon = l.lon; }
    setzen(d, heim) {
      this.d = d; this.heim = heim; if (!d || !d.ich) return;
      const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
      if (this.modus === "folgen") this.mitte();
      if (this.modus === "passend") {
        const r = this.rand(), a = d.ich, b = d.ziel || null; this.z = b ? 14 : 12;
        if (b) for (let z = 14; z >= 7; z--) { this.z = z; const p = this.px(a.lat, a.lon), q = this.px(b.lat, b.lon); if (Math.abs(p.x - q.x) < w - r.l - r.r && Math.abs(p.y - q.y) < h - r.o - r.u) break; }
        const p = this.px(a.lat, a.lon), q = b ? this.px(b.lat, b.lon) : p; this.zentriere({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
      }
      this.zeichnen();
    }
    zeichnen() {
      const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
      const c = this.px(this.lat, this.lon), x0 = c.x - w / 2, y0 = c.y - h / 2, n = 2 ** this.z, neu = {}; this.x0 = x0; this.y0 = y0;
      for (let x = Math.floor(x0 / 256); x <= Math.floor((x0 + w) / 256); x++) for (let y = Math.floor(y0 / 256); y <= Math.floor((y0 + h) / 256); y++) {
        if (y < 0 || y >= n) continue;
        const k = `${this.z}/${y}/${((x % n) + n) % n}`; let i = this.imgs[k];
        if (!i) { i = document.createElement("div"); i.className = "ka"; i.innerHTML = jede(FARBEN[farbe()][1], (u) => /^rgba/.test(u) ? `<i style="background:${u}"></i>` : `<img alt="" src="https://mapsneu.wien.gv.at/basemap/${u.replace("#", k)}">`); this.kach.appendChild(i); }
        i.style.left = Math.round(x * 256 - x0) + "px"; i.style.top = Math.round(y * 256 - y0) + "px"; neu[k] = i;
      }
      for (const k in this.imgs) if (!neu[k]) weg$(this.imgs[k]);
      this.imgs = neu; this.marken();
    }
    leeren() { this.kach.innerHTML = ""; this.imgs = {}; }
    pos(p) { const q = this.px(p.lat, p.lon); return { x: Math.round(q.x - this.x0), y: Math.round(q.y - this.y0) }; }
    marken() {
      const d = this.d; if (!d || !d.ich) { this.mk.innerHTML = ""; return; }
      const at = (p) => `left:${p.x}px;top:${p.y}px;`, weit = (p, q) => Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)), i = this.pos(d.ich), b = this.heim, w = this.el.clientWidth, hh = this.el.clientHeight; let h = "";
      if (d.ziel) { const z = this.pos(d.ziel), g = (Math.atan2(z.y - i.y, z.x - i.x) * 180) / PI; h += `<div class="m-linie" style="${at(i)}width:${Math.round(weit(z, i))}px;-webkit-transform:rotate(${g}deg);transform:rotate(${g}deg)"></div>`; }
      if (b) { const p = this.pos(b); if (weit(p, i) > 3) h += `<div class="m-basis" style="${at(p)}"></div><div class="m-lbl" style="${at(p)}">Stützpunkt</div>`; }
      h += jede(d.fz, (f) => { const p = this.pos(f); return p.x < -20 || p.y < -20 || p.x > w + 20 || p.y > hh + 20 ? "" : `<div class="m-fz${f.nah ? " nah" : ""}${f.ein ? " ein" : ""}" style="${at(p)}background:${e(f.f)}"></div>` + (f.ein ? `<div class="m-lbl" style="${at(p)}">${e(f.ruf)}</div>` : ""); });
      if (d.ziel && !d.ziel.heim) { const p = this.pos(d.ziel); h += `<div class="m-ziel${d.ziel.kh ? " kh" : ""}" style="${at(p)}">${d.ziel.kh ? "H" : ""}</div>` + (weit(p, i) > 24 ? `<div class="m-lbl z" style="${at(p)}">${e(d.ziel.t)}</div>` : ""); }
      // Flugrichtung nur, wenn sie wirklich vom Simulator kommt, sonst ein Punkt
      const k = d.ich.kurs, da = k !== null && k !== undefined;
      if (da && D.marken) h += D.marken(this, d, i, k);
      const dreh = da ? `-webkit-transform:rotate(${k}deg);transform:rotate(${k}deg)` : "";
      this.mk.innerHTML = h + `<div class="m-ich" style="${at(i)}${dreh}"><svg width="40" height="40" viewBox="-20 -20 40 40">${!da ? '<circle r="8" stroke="#fff" stroke-width="3"/>' : D.ich || '<path d="M0-17 11 14 0 8-11 14Z"/>'}</svg></div>`;
    }
  }
  const karten = {}, alleKarten = () => Object.keys(karten).map((k) => karten[k]), imBild = (el) => document.body.contains(el);
  function knoepfe() { const an = alleKarten().some((k) => imBild(k.el) && k.modus === "folgen"); $$("[data-folgen]").forEach((b) => b.setAttribute("aria-pressed", an)); }
  // Plus und Minus auf jeder Karte: im Simulator lässt sich kaum mit dem Rad zoomen
  const zoomKnoepfe = () => `<div class="zkn"><button data-zoom="1" aria-label="Karte vergrößern"><svg viewBox="0 0 20 20"><path d="M3 10h14M10 3v14"/></svg></button><button data-zoom="-1" aria-label="Karte verkleinern"><svg viewBox="0 0 20 20"><path d="M3 10h14"/></svg></button></div>`;
  const kartenKnoepfe = (m) => { const al = !!(m.karte && m.karte.alle); return zoomKnoepfe() + `<div class="kkn"><button data-passend="1">Ganze Route</button><button data-folgen="1" aria-pressed="false">Mitfliegen</button><button data-cmd="ka:alle:${al ? 0 : 1}" aria-pressed="${al}">Alle Fahrzeuge</button></div>`; };

  // ---------------------------------------------------------------- Bausteine (gleiche Inhalte, jedes Aussehen gestaltet sie selbst)
  const teil = (t, inhalt, cls) => `<section class="teil ${cls || ""}">${t ? `<h3>${t}</h3>` : ""}${inhalt}</section>`;
  const kurz = (p) => {
    const s = String(p || "").replace(", NAH fliegt leer nach", ""), rtw = / – RTW bucht selbst$/; if (rtw.test(s)) return { ort: "RTW sucht aus", art: s.replace(rtw, "") };
    const x = /^(.*?) (?:in die|ins?|nach) (.+?)(?: \(|$)/.exec(s); return x ? { ort: x[2], art: x[1] } : { ort: s.replace(/ \(.*$/, ""), art: "" };
  };
  const mitKarte = () => P.kb !== 0;
  // Ohne Karte steht der Weg als Text da, mit einer Taste zur großen Karte
  const weg2 = (m) => { const n = m.nav, z = m.karte && m.karte.ziel, w = (t, x) => (x ? `<div><dt>${t}</dt><dd>${e(x)}</dd></div>` : ""); return `<div class="wegz">${n ? `<dl>${w("Nach", z ? z.t : "Ziel")}${w("Kurs", kursT(n))}${w("Entfernung", n.km)}${w("Flugzeit", n.min)}${w("Ankunft", n.an)}</dl>` : '<p class="leise">Gerade kein Ziel.</p>'}<button class="zweit" data-tab="karte">Karte öffnen</button></div>`; };
  // Zielort erst zeigen, wenn es etwas zu tun oder zu lesen gibt
  const zielDa = (m) => !m.live || !!(m.plan || m.ent || m.bereit || m.n.kt || m.phase >= 3);
  // ---- Einheiten: kurz auf der ersten Seite (nie scrollen), ausführlich im eigenen Reiter
  const fzVon = (m) => (m.bLive ? (m.t.fz || []).concat(m.t.fzMehr || []) : m.basis && m.basis.fz) || [];
  const GRUPPEN = [["ort", "Vor Ort", "#EDB06A"], ["anfahrt", "Anfahrt", "#F6D680"], ["alarm", "Alarmiert", "#F2E96E"], ["weg", "Transport", "#E8D5EA"], ["frei", "Frei", "#C9F09B"]];
  const lage = (f) => ({ 3: "ort", 2: "anfahrt", A: "alarm", F: "alarm", 9: "alarm", 4: "weg", 5: "weg" })[f.s] || "frei";
  const rest = (f) => { const z = /(\d+)\s*(h|min)?/.exec(f.eta || ""); return z ? +z[1] * (z[2] === "h" ? 3600 : 60) : 9e9; };
  const wache = (f) => (f.txt || "").split(" · ").slice(1).join(" · ");
  const stelle = (f) => { const l = lage(f); for (let i = 0; i < GRUPPEN.length; i++) if (GRUPPEN[i][0] === l) return i; return 9; };
  const fzSort = (l) => l.map((f, i) => [f, i]).sort((a, b) => stelle(a[0]) - stelle(b[0]) || rest(a[0]) - rest(b[0]) || a[1] - b[1]).map((x) => x[0]);
  const kurzLage = (f) => f.eta || { ort: "vor Ort", anfahrt: "Anfahrt", alarm: "alarmiert", weg: f.s === "5" ? "im KH" : "Transport", frei: "frei" }[lage(f)];
  const fzKurz = (m) => {
    const l = fzSort(fzVon(m).filter((f) => !f.ich)), kopf = `<div class="fzkopf"><h3>Mit dir im Einsatz</h3><b>${l.length || ""}</b><span>Alle ansehen</span></div>`, box = (x) => `<div class="teil fzk" role="button" tabindex="0" data-sub="einheiten">${kopf}${x}</div>`;
    if (!l.length) return !m.live ? "" : '<section class="teil fzk leer"><h3>Mit dir im Einsatz</h3><p class="leise">Kein anderes Fahrzeug</p></section>';
    if (m.live && m.gs) return box(`<div class="fzz">${jede(GRUPPEN, ([id, t, f]) => { const n = l.filter((x) => lage(x) === id).length; return n ? `<div style="border-color:${f}"><b>${n}</b><span>${t}</span></div>` : ""; })}</div>`);
    return box(`<div class="fzg" data-anzahl="${l.length}">${jede(l, (f) => `<div class="fzi"><b style="background:${e(f.f)}">${e(f.s)}</b><span>${e(f.ruf)}</span><i>${e(f.typ)}</i><small>${e(wache(f))}</small><em class="${f.eta ? "" : "wort"}">${e(kurzLage(f))}</em></div>`)}<div class="fzi mehr" hidden></div></div>`);
  };
  // nur so viele zeigen, wie ganz hineinpassen, der Rest als „+3 weitere“
  function einpassen() {
    $$(".fzg").forEach((g) => {
      const a = $$(".fzi", g).filter((x) => !/ mehr/.test(x.className)), mehr = $(".mehr", g), alle = a.length; a.forEach((x) => (x.hidden = false)); mehr.hidden = true; g.hidden = false;
      const fest = darueber(g, ".fest"), voll = () => g.scrollHeight > g.clientHeight + 4; // die letzten 4 px sind nur Abstand
      // bis drei Fahrzeuge: eine Zeile je Fahrzeug mit Wache, wenn der Platz reicht
      g.className = alle < 4 ? "fzg weit" : "fzg"; if (alle < 4 && fest && voll()) g.className = "fzg";
      if (!fest) return;
      // bleibt nicht einmal eine Zeile, steht nur die Zahl da
      if (g.clientHeight < a[0].offsetHeight || fest.scrollHeight > fest.clientHeight + 1) { g.hidden = true; return; }
      if (!voll()) return;
      const z = a[0].offsetHeight + 4, spalten = Math.max(1, Math.round(g.clientWidth / a[0].offsetWidth)), platz = Math.max(1, Math.floor((g.clientHeight + 4) / z)) * spalten, n = Math.max(0, platz - 1); if (platz >= alle) return;
      a.forEach((x, i) => (x.hidden = i >= n)); mehr.hidden = false; mehr.textContent = n ? `+${alle - n} weitere` : `${alle} ansehen`;
    });
  }
  const koord = (x) => { const g = /\((.*)\)/.exec(x.k); return g ? g[1] : x.k; };
  const T = {
    fzAlle: (m) => { const l = fzSort(fzVon(m).filter((f) => !f.ich)); return `<div class="fza">${jede(GRUPPEN, ([id, t]) => { const g = l.filter((x) => lage(x) === id); return g.length ? `<h4>${t} <b>${g.length}</b></h4><div class="fzv">${jede(g, (f) => `<div class="fzi"><b style="background:${e(f.f)}">${e(f.s)}</b><p><span>${e(f.ruf)}</span> <i>${e(f.typ)}</i><small>${e(wache(f) || f.txt)}</small></p><em>${e(f.eta)}</em></div>`)}</div>` : ""; })}</div>`; },
    zeiten: (m) => `<ol class="zeiten">${jede((m.live ? m.n.zeiten : m.it && m.it.zeiten) || [], (z) => `<li class="${z.leer ? "leer" : ""}"><span>${e(z.t)}</span><time>${z.leer ? "" : e(z.z)}</time></li>`)}</ol>`,
    verlauf: (m) => `<ol class="verlauf">${jede((m.live ? m.n.verlauf : m.it && m.it.verlauf) || [], (x) => `<li><time>${e(x.z)}</time><span>${x.abf ? jede(x.abf, (a) => `<span class="az">${e(a.t)}</span>`) : (x.von ? `<b>${e(x.von)}</b> ` : "") + e(x.t)}</span></li>`)}</ol>`,
    abfrage: (m) => { const l = (m.live && m.t.abf) || [], b = m.it && m.it.meldebild, z = (f, a) => `<div><dt>${e(f)}</dt><dd>${e(a)}</dd></div>`; return `<dl class="abfrage">${b && !m.n.kt && !l.some((a) => a.a === b) ? z("Meldebild", b) : ""}${jede(l, (a) => z(a.f, a.a))}</dl>`; },
    // links was passiert ist, rechts Befund und Vorgeschichte (einzeln, damit jedes Aussehen sie anordnen kann)
    befund: (b, ohneGcs, ohneTitel) => {
      const h = (t) => (ohneTitel ? "" : `<h4>${t}</h4>`);
      return [(b.achtung ? `<div class="bef achtung"><h4>Achtung</h4><p>${e(b.achtung)}</p></div>` : "") + (b.ana ? `<div class="bef">${h("Anamnese")}<p>${e(b.ana)}</p></div>` : ""),
        `<div class="bef">${h("Untersuchung")}<p>${e(b.unt)}</p>${b.gcs && !ohneGcs ? `<p class="gcs">GCS <b>${e(b.gcs)}</b> von 15</p>` : ""}</div>` + ((b.vg || []).length ? `<div class="bef"><h4>Vorgeschichte</h4><dl class="vg">${jede(b.vg, (v) => `<div><dt>${e(v.k)}</dt><dd class="${v.a ? "warnt" : ""}">${e(v.w)}</dd></div>`)}</dl></div>` : "")].filter(Boolean);
    },
    hinweis: '<p class="bl-hinw">LeitWerk ist ein Spiel. Fälle, Werte und EKGs können medizinisch ungenau sein.</p>',
    patKopf: (b) => `<div class="patk" style="border-color:${e(b.farbe)}"><div><b>${e(b.verdacht || b.wer)}</b><span>${b.verdacht ? e(b.wer) : ""}</span></div><div class="ampel"><b style="color:${e(b.farbe)}">${e(b.ampel)}</b><span>${e(b.stufe)}</span></div></div>`,
    pats: (m) => { const l = m.live ? m.n.pats || [] : [], x = m.it || {}, zu = m.live ? m.t.patZu || m.n.patZu : [x.patient ? "Patient " + x.patient : "", x.patText || ""].filter(Boolean).join(", "), ver = (m.live && m.n.patVerlauf) || []; return (!m.live && x.meldebild ? `<p>${e(x.meldebild)}</p>` : "") + (zu ? `<p class="leise">${e(zu)}</p>` : "") + jede(l, (p) => `<div class="pat"><i style="background:${e(p.sf)};color:${e(p.sc)}">${e(p.s)}</i><b>${e(p.t)}</b>${p.l ? `<p>${e(p.l)}</p>` : ""}${jede(p.v, (v) => `<p class="${v.c === "w" ? "warnt" : ""}">${e(v.t)}</p>`)}</div>`) + (ver.length ? `<ol class="verlauf">${jede(ver, (v) => `<li><time>${e(v.z)}</time><span>${e(v.t)}</span></li>`)}</ol>` : "") || '<p class="leise">Noch keine Angaben.</p>'; },
    ort: (m) => { const n = (m.live ? m.n.nav || [] : []).filter((x) => !/^Landeplatz/.test(x.t)), ein = (m.live && m.t.ein) || {}, zus = ein.zusatz || (!m.live && m.it && m.it.zusatz); return `${ein.gs && !m.gs ? `<p class="warnt">${e(ein.gs)}</p>` : ""}<button class="adr${A.adr ? " lang" : ""}" data-zustand="adr:${A.adr ? "" : 1}">${e(ein.adr || (m.it && m.it.adr))}</button>${zus ? `<p class="leise zusatz${A.adr ? " lang" : ""}">${e(zus)}</p>` : ""}${jede(n, (x) => `<p class="koord"><span>${e(x.t)}</span> <b>${e(koord(x))}</b></p>`)}`; },
    ziel: (m) => {
      const lp = m.live && (m.n.nav || []).filter((x) => /^Landeplatz/.test(x.t))[0], w = m.live ? m.plan || (m.n.kt ? m.it.ziel : "") : (m.it && m.it.ziel) || "Kein Zielort", k = m.live && m.plan ? kurz(m.plan) : { ort: w, art: "" };
      const h = !m.live ? (m.it && m.it.offen ? "RTW noch unterwegs. " : "") + e((m.it && m.it.zielArt) || "") : m.bereit ? `Patient transportbereit in <b>${m.bereit}</b>` : m.ent || m.plan ? "" : e(m.t.buchenText || m.n.amOrtText || "Buchen geht am Einsatzort (Status 3).");
      return `<div class="zielz"><div><span>Zielort</span><b class="${w ? "" : "offen"}">${e(k.ort || "Noch offen")}</b>${k.art ? `<small>${e(k.art)}</small>` : ""}${h ? `<small>${h}</small>` : ""}${lp ? `<small class="koord">Landeplatz <b>${e(koord(lp))}</b></small>` : ""}</div>${m.live && m.ent ? `<button class="${m.plan ? "zweit" : "haupt"}" data-buchen="1">${m.plan ? "Ändern" : "Zielort buchen"}</button>` : ""}</div>`;
    },
    gs: (m) => { const g = m.gs; if (!g) return ""; return `<ol class="gsweg">${jede(["Alarm", "Bereit&shy;stellungs&shy;raum", "Abruf", "Einsatzort", "Patient"], (t, i) => `<li class="${i < g.schritt ? "war" : i === g.schritt ? "jetzt" : ""}">${t}</li>`)}</ol><p class="auftrag">${e(g.auftrag)}</p>${g.abruf ? `<p class="abruf"><b>Abruf durch die Einsatzleitung</b> ${e((m.n.gs && m.n.gs.abruf && m.n.gs.abruf.t) || "")}</p>` : ""}${g.zahlen ? `<div class="zahlen">${jede(g.zahlen, (z) => `<div style="border-color:${e(z.f)}"><b>${e(z.n)}</b><span>${e(z.t)}</span></div>`)}</div>` : ""}<dl class="werte">${m.it && m.it.meldebild ? `<div><dt>Meldebild</dt><dd>${e(m.it.meldebild)}</dd></div>` : ""}${jede(g.werte, (w) => `<div><dt>${e(w.l)}</dt><dd>${e(w.v)}</dd></div>`)}</dl>${g.liste ? `<h4>Reihenfolge im Bereitstellungsraum</h4><ol class="brl">${jede(g.liste, (x) => `<li class="${e(x.c)}"><b>${e(x.nr)}</b><span>${e(x.t)}</span><small>${e(x.z)}</small></li>`)}</ol>` : ""}${(g.meld || []).length ? `<h4>Lagemeldungen</h4><ol class="verlauf">${jede(g.meld, (x) => `<li><time>${e(x.z)}</time><span>${e(x.t)}</span></li>`)}</ol>` : ""}`; },
    liste: (m) => (m.L.length ? `<div class="eliste">${jede(m.L, (x) => `<button data-einsatz="${e(x.id)}" class="${m.it && m.it.id === x.id && A.tab === "einsatz" ? "an" : ""}">${code(x.code, x.stufe)}<b>${e(x.sw)}</b><span>${e(x.ort)}</span><em class="${x.laeuft || x.offen ? "l" : ""}">${x.laeuft ? "läuft seit " + e(x.zeit) : x.offen ? "läuft noch, " + e(x.ziel || "übergeben") : e(x.zeit) + ", " + e(x.ziel || "beendet")}</em></button>`)}</div>` : '<p class="leise">Noch keine Einsätze in dieser Sitzung.</p>'),
    tasten: (m, lang) => `<div class="tasten" role="group" aria-label="Status geben">${jede(m.keys, (k) => k.da ? `<button data-cmd="${e(k.cmd)}" data-st="${k.nr}" class="${k.an ? "an" : ""}" style="background:${e(k.f)};border-color:${e(k.f)}" aria-pressed="${k.an}"><b>${k.nr}</b>${lang ? `<span>${e(lang === 2 ? k.lang : k.kurz)}</span>` : ""}</button>` : `<button disabled><b>${k.nr}</b>${lang ? "<span>gesperrt</span>" : ""}</button>`)}</div>`,
    funk: (m) => `<div class="funk"><div class="gruppe${m.grWarn ? " warn" : ""}"><button data-cmd="gr:-1" aria-label="Vorige Sprechgruppe">‹</button><b>${e(m.n.gruppe || "RD-NOE-03")}</b><button data-cmd="gr:1" aria-label="Nächste Sprechgruppe">›</button></div><p class="kanal${S.funk && S.funk.sendet ? " an" : m.funkWarn ? " warn" : ""}">${e(m.funk)}</p>${m.kann ? '<button class="ptt" data-ptt="1"><b>Sprechen</b><small>Gedrückt halten</small></button>' : ""}</div>`,
    // H145: Funkgerät und Tablet laufen über die Mission „LeitWerk Leitstelle“
    verb: () => (!tabv ? "" : `<div><span><b>Funkgerät und Tablet der H145</b><small>${tabv.laeuft ? "Verbunden. Alarm, Funkgerät und Briefing laufen über LeitWerk" : tabv.andere ? "Nicht verbunden, es läuft eine andere Mission" : "Nicht verbunden"}</small></span><button class="zweit" data-verb="1">${tabv.laeuft ? "Neu verbinden" : "Verbinden"}</button></div>`),
    einst: (m) => {
      const w = (k, l, jetzt) => `<span class="wahl">${jede(l, (x) => `<button data-pref="${k}:${x[0]}" aria-pressed="${jetzt === x[0]}">${x[1]}</button>`)}</span>`, z = (t, d, r) => `<div><span><b>${t}</b><small>${d}</small></span>${r}</div>`, an = [[0, "Aus"], [1, "An"]];
      return `<div class="einst">${T.verb()}` + z("Aussehen", "Beide können dasselbe. Deine Wahl bleibt gespeichert.", w("design", [["standard", "Standard"], ["avionik", "Avionik"]], D.name)) +
        z("Karte beim Einsatz", "Aus, wenn du im Cockpit schon ein anderes Navi nutzt", w("kb", an, mitKarte() ? 1 : 0)) +
        z("Kartenfarbe", "Gilt für dieses Aussehen. Daten: basemap.at (CC BY 4.0)", w("karte_" + D.name, Object.keys(FARBEN).map((k) => [k, FARBEN[k][0]]), farbe())) +
        (D.name === "avionik" ? z("Rahmen mit Tasten", "Aus, wenn das Bild schon in einem echten Bildschirmrahmen steckt", w("rahmen", an, P.rahmen ? 1 : 0)) : "") +
        z("Textgröße", "Groß ist für Cockpit und VR gedacht", w("gross", [[0, "Normal"], [1, "Groß"]], P.gross ? 1 : 0)) +
        (S.flug ? z("Übungsflug", e(S.flug), `<button class="zweit" data-cmd="fliegen">${/^Anhalten/.test(S.flug) ? "Anhalten" : "Starten"}</button>`) : "") +
        z("LeitWerk am PC", "Funk, Tasten, Alarmtöne und Flugsimulator stellst du dort im Piloten-Interface ein", '<em class="ok">Verbunden</em>') + "</div>";
    },
  };
  // LeitWerk antwortet nicht mehr (beendet) oder niemand ist als Pilot dabei
  const weg = () => A.was ? `<div class="weg"><h1>Was ist LeitWerk?</h1><p>LeitWerk ist ein Leitstellensimulator für Niederösterreich. Eine Leitstelle nimmt Notrufe an und schickt Fahrzeuge los. Du fliegst den Notarzthubschrauber in deinem Flugsimulator: Alarm, Einsatzort, Patient und Krankenhaus siehst du auf diesem Tablet.</p><h2>So bekommst du es</h2><ol><li><b>Herunterladen.</b> Öffne auf deinem PC leitwerk.org und lade LeitWerk für Windows oder Mac.</li><li><b>Installieren.</b> Öffne die geladene Datei und folge den Schritten.</li><li><b>Starten.</b> Wähle im Hauptmenü „Als Pilot beitreten“ und dann deinen Hubschrauber.</li><li><b>Fertig.</b> Das Tablet verbindet sich von selbst.</li></ol><button class="zweit" data-zustand="was:">Zurück</button></div>` : online ? `<div class="weg"><h1>LeitWerk läuft</h1><p>Wähle am PC im Hauptmenü „Als Pilot beitreten“ und dann deinen Hubschrauber. Danach geht es hier von selbst weiter.</p><p class="sucht"><i></i>Warte auf deinen Hubschrauber</p></div>` : `<div class="weg"><h1>LeitWerk ist nicht gestartet</h1><p>Starte LeitWerk auf diesem PC und wähle im Hauptmenü „Als Pilot beitreten“. Das Tablet verbindet sich dann von selbst.</p><p class="sucht"><i></i>Suche LeitWerk</p><button class="zweit" data-zustand="was:1">Was ist LeitWerk?</button></div>`;

  // ---------------------------------------------------------------- Zielort buchen (Befehle „bu:…“)
  const folge = () => { const s = ((S.neu || {}).ent || {}).seite || "nah"; return s === "kein" ? ["art", "kein"] : s === "rtw" || s === "naMit" ? ["art", "wer", "alter", "symptom", "dring", "vorschlag"] : ["art", "alter", "symptom", "dring", "vorschlag"]; };
  const opt = (t, d, an, attr, zus, f) => `<button class="opt${an ? " an" : ""}" ${attr}${f && !an ? ` style="${D.name === "avionik" ? "border-left-color" : "border-color"}:${f}"` : ""}><span class="ox"><span><b>${e(t)}</b>${d ? `<small>${e(d)}</small>` : ""}</span>${zus || ""}</span></button>`;
  const khOpt = (x, an, E) => opt(x.n, x.km + (x.min || "").replace(" · ", ", "), an, `data-b="kh|${e(x.id)}"`, `<span class="merk">${E.gebuchtId === x.id ? '<i class="ok">gebucht</i>' : ""}${jede(x.merk, (k) => `<i class="${e(k.c)}">${e(k.t)}</i>`)}${x.frei ? `<i class="${/rot/.test(x.freiCls) ? "rot" : /gelb/.test(x.freiCls) ? "gelb" : "ok"}">${e(x.frei)}</i>` : ""}</span>`);
  const mitId = (l, id) => (l || []).filter((x) => x.id === id)[0];
  const KEIN_RTW = '<p class="hinw">Noch kein RTW im Einsatz. Bitte bei der Leitstelle über Funk anfordern.</p>';
  function buchenHtml(m) {
    const E = m.ent; if (!A.buchen || !E) { A.buchen = false; return ""; }
    // an einem anderen Gerät inzwischen anders entschieden: die Schritte passen nicht mehr, von vorne
    if (A.seite && A.seite !== E.seite && Date.now() > A.seiteAb && !/^(art|v)$/.test(A.bs)) { A.bs = "art"; A.seite = ""; A.kh = ""; toast("Auswahl wurde an einem anderen Gerät geändert"); }
    const f = folge(), bs = A.bs, wahl = (x, leer) => (x ? (E.gebuchtId === x.id ? `<button class="haupt" disabled>${e(x.n)} ist gebucht</button>` : `<button class="haupt" data-b="fix|${e(x.id)}">${e(x.n)} buchen</button>`) : `<button class="haupt" disabled>${leer}</button>`);
    let h = "", fuss = "", schritt = "";
    if (bs === "v" || bs === "vAlle") {
      const V = E.vor || {}, kein = E.seite === "kein", alle = bs === "vAlle", dd = (t, w) => `<div><dt>${t}</dt><dd>${e(w)}</dd></div>`; schritt = alle ? "Alle Krankenhäuser" : "Vorschlag von LeitWerk";
      if (!alle) h += `<div class="vor"><dl>${dd("Transport", V.art)}${dd("Grund", V.grund)}${kein ? "" : dd("Alter", V.alter) + dd("Dringlichkeit", V.dring)}</dl><p>${e(V.warum)}</p><button class="zweit" data-b="selbst|">Selbst entscheiden</button></div>`;
      if (kein && !alle) fuss = `<button class="haupt" data-b="kein|${e(V.kein)}">Ohne Transport beenden</button>`;
      else if (E.rtwFehlt) h += KEIN_RTW;
      else {
        const such = (E.andereQ || "").trim(), L = alle ? (such ? E.khAndere || [] : (E.khs || []).concat(E.khAndere || [])) : ((E.khs || []).length ? E.khs : E.khAndere || []).slice(0, 3), rtw = E.rtwWahl && !alle, w = A.kh || (alle ? "" : rtw ? "rtw" : (L[0] || {}).id || "");
        h += (alle ? '<div data-such="mq"></div>' : "<h3>Wohin?</h3>") + `<div class="opts">${rtw ? opt("Der RTW sucht aus", "Ihr meldet euch danach frei (Status 6)", w === "rtw", 'data-b="kh|rtw"') : ""}${jede(L, (x) => khOpt(x, x.id === w, E))}</div>` + (alle ? (L.length ? "" : '<p class="hinw">Nichts gefunden. Versuch einen anderen Namen.</p>') : '<button class="zweit breit" data-b="alle|">Alle Krankenhäuser zeigen</button>');
        fuss = w === "rtw" ? '<button class="haupt" data-b="rtw|">An den RTW übergeben</button>' : wahl(mitId(L, w), "Krankenhaus wählen");
      }
    } else {
      const i = Math.max(0, f.indexOf(bs)); schritt = `Schritt ${i + 1} von ${f.length}`; let o = "", frage = "", hinw = "";
      if (bs === "art") { frage = "Was passiert mit dem Patienten?"; o = jede(E.wahl, (x) => opt(x.t, x.d, x.on, `data-b="seite|${e(x.id)}"`)); }
      if (bs === "kein") { frage = "Warum kein Transport?"; o = jede(E.keinWahl, (x) => opt(x.t, x.s, x.on, `data-b="kein|${e(x.id)}"`)); }
      if (bs === "wer") { frage = "Wer sucht das Krankenhaus aus?"; o = E.rtwFehlt ? KEIN_RTW : opt("Der RTW sucht aus", "Ihr meldet euch danach frei (Status 6)", false, 'data-b="rtw|"') + opt("Selbst buchen", "Du wählst, der RTW fährt hin", false, 'data-b="geh|alter"'); }
      if (bs === "alter") { frage = "Wie alt ist der Patient?"; o = jede(E.altW, (x) => opt(x.t, x.s, x.on, `data-b="alter|${e(x.id)}"`)); }
      if (bs === "symptom") { frage = "Was hat der Patient?"; hinw = E.symHinweis || ""; h += '<div data-such="q"></div>'; const w = E.schritte && E.schritte[1] && E.schritte[1].wert, q = (E.symQ || "").trim(); o = q ? jede(E.symW, (x) => opt(x.t, x.kat, false, `data-b="sym|${e(x.id)}"`)) : w && w !== "–" ? opt(w, "So übernehmen", true, 'data-b="geh|dring"') : ""; }
      if (bs === "dring") { frage = "Wie dringend ist es?"; o = jede(E.drW, (x) => opt(x.t, x.s, x.on, `data-b="dring|${e(x.id)}"`, "", { 10: "#2e9d4a", 20: "#f57c00", 30: "#d32f2f" }[x.id])); }
      if (bs === "vorschlag") { frage = "Welches Krankenhaus?"; hinw = E.khLeer || ""; const w = A.kh || (mitId(E.khs, E.gebuchtId) ? E.gebuchtId : ""); o = jede(E.khs, (x) => khOpt(x, x.id === w, E)) + '<button class="zweit breit" data-b="alle|">Alle Krankenhäuser zeigen</button>'; fuss = wahl(mitId(E.khs, w), "Krankenhaus wählen"); }
      h = `<h3>${frage}</h3>${hinw ? `<p class="hinw">${e(hinw)}</p>` : ""}${h}<div class="opts">${o}</div>`;
    }
    return `<div class="bu" role="dialog" aria-label="Zielort buchen"><header>${bs === "v" || (bs === "art" && E.std !== "v") ? "" : '<button class="zweit" data-b="zur|">Zurück</button>'}<div><h2>Zielort buchen</h2><span>${schritt}</span></div><button class="zweit" data-b="zu|">Schließen</button></header><div class="bi" data-roll="bu-${bs}">${h}</div>${fuss ? `<footer>${fuss}</footer>` : ""}</div>`;
  }
  // Nach einem Befehl erst weiterblättern, wenn der neue Stand da ist (sonst stünde kurz die alte Liste da)
  let wartet = false;
  function buchenTun(a, w) {
    if (wartet) return;
    if (a !== "kh") clearTimeout(ft); // eine noch wartende Suche darf die nächste Seite nicht wieder füllen
    const E = (S.neu || {}).ent || {}, dann = (c, neu) => { wartet = true; senden(c, (ok) => { wartet = false; if (A.buchen && ok) { for (const k in neu) A[k] = neu[k]; zeichnen(); } }); }, fertig = (c, t) => { wartet = true; senden(c, (ok) => { wartet = false; if (ok) { A.buchen = false; toast(t); zeichnen(); } }); };
    if (a === "zu") A.buchen = false;
    if (a === "geh") A.bs = w;
    if (a === "alle") { A.seite = E.seite; A.seiteAb = Date.now() + 2500; return dann("bu:alle", { bs: "vAlle", kh: "", vor: A.bs }); }
    if (a === "selbst") return dann("bu:selbst", { bs: "art", kh: "" });
    if (a === "seite") { A.seite = w; A.seiteAb = Date.now() + 2500; return dann("bu:seite:" + w, { bs: w === "kein" ? "kein" : w === "rtw" || w === "naMit" ? "wer" : "alter" }); }
    if (a === "alter") return dann("bu:alter:" + w, { bs: "symptom" });
    if (a === "sym") return dann("bu:sym:" + w, { bs: "dring" });
    if (a === "dring") return dann("bu:dring:" + w, { bs: "vorschlag", kh: "" });
    if (a === "kh") A.kh = w;
    if (a === "fix") { const x = mitId((E.khs || []).concat(E.khAndere || []), w); fertig("bu:kh:" + w, (x ? x.n : "Krankenhaus") + " gebucht"); }
    if (a === "rtw") fertig("bu:rtwbucht", "An den RTW übergeben");
    if (a === "kein") fertig("bu:kein:" + w, "Ohne Transport gebucht");
    if (a === "zur") { const f = folge(), i = f.indexOf(A.bs); if (A.bs === "vAlle") { A.bs = A.vor === "vorschlag" ? "vorschlag" : "v"; A.kh = ""; } else if (i <= 0) return buchenAuf(); else A.bs = f[i - 1]; }
    zeichnen();
  }
  function buchenAuf() { senden("bu:auf"); const E = (S.neu || {}).ent || {}; A.buchen = true; A.bs = E.std === "v" && E.vor ? "v" : "art"; A.kh = ""; A.seite = ""; zeichnen(); }
  const feld = document.createElement("input"); let feldArt = "", ft = 0; feld.className = "feld"; feld.setAttribute("autocomplete", "off");
  feld.oninput = () => { clearTimeout(ft); ft = setTimeout(() => senden(`bu:${feldArt}:${feld.value}`), 250); };
  // Enter nimmt den ersten Treffer, aber erst, wenn die Treffer zum getippten Text gehören
  feld.onkeydown = (v) => {
    if (v.keyCode !== 13 || feldArt !== "q" || wartet) return;
    const text = () => feld.value.slice(0, 60).trim(), q = text(), ent = () => (S.neu || {}).ent || {}, passt = () => (ent().symQ || "").trim() === q; if (!q) return;
    const nimm = () => { const x = (ent().symW || [])[0]; if (x && A.buchen && A.bs === "symptom" && text() === q && passt()) { feld.blur(); buchenTun("sym", x.id); } };
    clearTimeout(ft); if (passt()) nimm(); else senden("bu:q:" + feld.value, (ok) => { if (ok) nimm(); });
  };

  // ---------------------------------------------------------------- Monitor: ein bleibendes Element, die EKG-Kurven haben eine eigene Adresse
  let mon = null, ekgL = "";
  function monitor(m) {
    const p = $("[data-monitor]"), b = m.bl; if (!window.LWMonitor) return;
    if (!p || !b || !b.w) { if (mon) mon.zu(); return; }
    if (!mon) mon = window.LWMonitor.bauen({ ton: { pumpe: "/ton/pumpe.wav", drucker: "/ton/drucker.wav" }, bilder: 30, druck: 7 });
    const el = mon.el; if (el.parentNode !== p) p.appendChild(el);
    // so verkleinern, dass er ganz auf die Seite passt
    const W = p.clientWidth, H = p.clientHeight; let f = 1; el.style.webkitTransform = el.style.transform = ""; el.style.width = W + "px";
    for (let i = 0; i < 3; i++) { f = Math.min(1, H / el.offsetHeight); if (f < 1) { f = Math.min(1, W / el.offsetWidth * 1, f); el.style.width = Math.floor(W / f) + "px"; } }
    f = Math.min(1, H / el.offsetHeight, W / el.offsetWidth); el.style.webkitTransformOrigin = el.style.transformOrigin = "0 0"; el.style.webkitTransform = el.style.transform = f < 1 ? `scale(${f})` : "";
    mon.setzen({ id: b.id, pid: b.pid, w: b.w, wer: b.wer, datum: b.datum, ausw: b.ausw, uhr: String(m.n.uhr || m.uhr).slice(0, 5) });
    if (b.ekg && mon.ekgId() !== b.ekg && ekgL !== b.ekg) {
      ekgL = b.ekg;
      hole("/ekg", (t) => { let k = null; try { k = JSON.parse(t); } catch (x) {} if (k && k.id) mon.ekg(k); setTimeout(() => { ekgL = ""; }, 700); }); // noch nicht berechnet: gleich noch einmal
    }
  }

  // ---------------------------------------------------------------- Zeichnen: nur geänderte Bereiche, Karte und Monitor bleiben bestehen
  let alt = {}, alterAkt = "", tt = 0;
  function toast(t) { const b = id$("toast"); b.textContent = t; b.hidden = false; clearTimeout(tt); tt = setTimeout(() => { b.hidden = true; }, 2600); }
  // Aussehen wechseln: Stil und Gerüst tauschen, alles andere bleibt (offener Einsatz, Seite, Daten)
  function aufbauen(name) {
    D = AUSSEHEN[name] || AUSSEHEN.standard;
    const st = id$("stil"); st.textContent = id$("css-" + D.name).textContent;
    alleKarten().forEach((k) => { k.leeren(); weg$(k.el); }); if (mon) weg$(mon.el); weg$(feld);
    alt = {}; ["buchen", "blt", "alarm", "verb", "weg"].forEach((i) => { id$(i).innerHTML = ""; }); id$("blt").removeAttribute("data-h");
    id$("app").innerHTML = D.geruest;
  }
  // Solange eine Taste gedrückt ist, nicht neu zeichnen: sonst ist sie beim Loslassen schon ersetzt und der Druck geht verloren
  let druck = 0, spaeter = false;
  const drueckt = () => { druck = Date.now(); }, los$ = () => { if (druck) setTimeout(() => { druck = 0; if (spaeter) zeichnen(); }, 40); };
  function zeichnen() {
    spaeter = false; anpassen(); const m = M(), id = m.akt ? m.akt.id : "";
    if (id !== alterAkt) { alterAkt = id; A.sel = ""; A.liste = ""; A.adr = ""; A.sub = "einsatz"; warB = warA = false; A.neu = {}; A.buchen = false; alleKarten().forEach((k) => { k.modus = "passend"; }); if (id) A.tab = "einsatz"; return zeichnen(); }
    // am Einsatzort kommen Patient und Monitor dazu und blinken, bis man sie das erste Mal öffnet
    if (m.akt && m.phase === 3 && (m.bl || (m.n.pats || []).length) && !warB) { warB = true; A.neu.patient = A.neu.monitor = 1; }
    // ebenso „Großeinsatz“, sobald die Einsatzleitung abruft
    const ab = !!(m.akt && m.gs && m.gs.abruf); if (ab && !warA) A.neu.gs = 1; warA = ab; if (!ab) delete A.neu.gs;
    if (m.live && A.tab === "einsatz") delete A.neu[m.sub];
    if (!m.akt || m.phase !== 3) { delete A.neu.patient; delete A.neu.monitor; }
    m.neu = (s) => (m.bLive && A.neu[s] && m.subs.some((x) => x[0] === s) ? " neu" : ""); m.neuDa = m.neu("patient") || m.neu("monitor") || m.neu("gs");
    // beim Abflug zurück zum Einsatz mit der Karte
    if (m.live && m.phase === 4 && warP === 3 && A.sub === "patient") { warP = 4; A.sub = "einsatz"; return zeichnen(); }
    warP = m.phase;
    document.body.className = [m.hoch ? "hoch" : "quer", P.gross ? "gross" : "", D.klasse ? D.klasse(m, A) : ""].join(" ");
    if (!m.alarm) A.alarmKlein = "";
    const teile = daten ? { ...D.zeichnen(m, A), buchen: buchenHtml(m), alarm: alarm(m), verb: verb(), weg: "" } : { verb: "", weg: weg() };
    for (const k in teile) {
      const el = id$(k); if (!el || alt[k] === teile[k]) continue;
      const roll = {}, fokus = document.activeElement === feld; $$("[data-roll]", el).forEach((r) => { roll[r.getAttribute("data-roll")] = r.scrollTop; }); $$(".karte,.lwm", el).forEach(weg$);
      alt[k] = teile[k]; el.innerHTML = teile[k];
      $$("[data-roll]", el).forEach((r) => { const s = roll[r.getAttribute("data-roll")] || 0; if (s) { r.style.paddingBottom = "3000px"; r.scrollTop = s; } });
      const s = $("[data-such]", el);
      if (s) { const art = s.getAttribute("data-such"); if (feldArt !== art) { const E = m.ent || {}; feldArt = art; feld.value = (art === "mq" ? E.andereQ : E.symQ) || ""; feld.placeholder = art === "mq" ? "Krankenhaus suchen, z. B. Tulln" : "Symptom eintippen, z. B. Atemnot"; feld.setAttribute("aria-label", feld.placeholder); } s.appendChild(feld); if (fokus) feld.focus(); }
      else if (k === "buchen") feldArt = "";
    }
    if (!A.buchen) feldArt = "";
    id$("alarm").className = teile.alarm && !A.alarmKlein ? "offen" : "";
    id$("weg").hidden = daten; const me = id$("meld"); me.hidden = !daten || !m.meldung; if (m.meldung && me.textContent !== m.meldung) me.textContent = m.meldung;
    $$("[data-karte]").forEach((p) => { const n = p.getAttribute("data-karte"), k = (karten[n] = karten[n] || new Karte()); if (k.el.parentNode !== p) p.insertBefore(k.el, p.firstChild); k.setzen(m.karte, m.t.heim); });
    knoepfe(); monitor(m); einpassen(); blaettern(); if (ptt) $$("[data-ptt]").forEach((b) => { b.className = "ptt an"; });
  }
  // Passt etwas nicht auf eine Seite, kommen zwei große Tasten zum Blättern (Scrollen geht im Simulator schlecht).
  // Seiten enden immer zwischen zwei Zeilen; was darunter angeschnitten wäre, deckt die Leiste ab.
  let blaetter = [];
  function seitenVon(x, H) {
    const o = rand(x).top - x.scrollTop, z = [], a = [0]; let ende = 0;
    $$("*", x).forEach((q) => { const b = rand(q); if (b.height > 3 && b.height <= 76) { const r = [b.top - o, b.bottom - o + (/^H[34]$/.test(q.tagName) ? 34 : 0)]; z.push(r); ende = Math.max(ende, r[1]); } });
    for (let p = 0; p + H < ende && a.length < 40; ) {
      let y = p + H;
      for (let i = 0; i < 40; i++) { let q = null; z.forEach((c) => { if (c[0] < y - 3 && c[1] > y + 3 && (!q || c[0] < q[0])) q = c; }); if (!q) break; y = q[0]; }
      if (y < p + H * 0.45) y = p + H;
      a.push(y - 2); p = y - 2;
    }
    return a;
  }
  const grund = (x) => { for (; x && x.nodeType === 1; x = x.parentNode) { const c = getComputedStyle(x).backgroundColor; if (c && !/, 0\)$|transparent/.test(c)) return c; } return "#000"; };
  const mitKlasse = (x, an) => { x.className = x.className.replace(/ pag\b/g, "") + (an ? " pag" : ""); };
  // von = "hand": der Spieler zieht gerade selbst, dann nicht auf den Seitenanfang rücken
  function blaettern(von) {
    const box = id$("blt"), oben = $("#buchen .bu"); let h = ""; blaetter = [];
    $$("[data-roll]", daten ? document : box).forEach((x) => {
      const s = x.scrollTop; if (oben && !oben.contains(x)) return;
      mitKlasse(x, false); x.style.paddingBottom = "";
      if (!x.clientHeight || x.scrollHeight <= x.clientHeight + 6) return;
      mitKlasse(x, true); const H = x.clientHeight, a = seitenVon(x, H), n = a.length; if (n < 2) { mitKlasse(x, false); return; }
      const fehlt = a[n - 1] + H - x.scrollHeight; if (fehlt > 0) x.style.paddingBottom = parseFloat(getComputedStyle(x).paddingBottom) + fehlt + "px";
      x.scrollTop = s; let i = 0; while (i < n - 1 && Math.abs(a[i + 1] - s) <= Math.abs(a[i] - s)) i++;
      if (von !== "hand") x.scrollTop = a[i];
      const b = rand(x), voll = i < n - 1 ? a[i + 1] - x.scrollTop : H, auf = b.top + Math.max(0, Math.min(H, voll)), nr = blaetter.length;
      h += `<div class="blt" style="left:${b.left}px;top:${auf}px;width:${b.width}px;height:${b.bottom + 48 - auf}px;background:${grund(x)}"><button data-blatt="${nr}:-1" ${i ? "" : "disabled"} aria-label="Seite zurück"><svg viewBox="0 0 16 16"><path d="M3 11l5-5 5 5"/></svg></button><span>Seite ${i + 1} von ${n}</span><button data-blatt="${nr}:1" ${i < n - 1 ? "" : "disabled"} aria-label="Seite weiter"><svg viewBox="0 0 16 16"><path d="M3 5l5 5 5-5"/></svg></button></div>`; blaetter.push([x, a, i]);
    });
    if (box.getAttribute("data-h") !== h) { box.setAttribute("data-h", h); box.innerHTML = h; }
  }
  const blatt = (b, w) => { if (b) b[0].scrollTop = b[1][Math.max(0, Math.min(b[1].length - 1, b[2] + w))]; blaettern(); };
  function alarm(m) {
    const a = m.alarm, i = m.akt || {}, q = m.keys[8], z = m.keys[1]; if (!a) return "";
    if (A.alarmKlein) return `<button class="alk" data-alarm="auf"><b>Alarm</b><span>${e(i.code ? i.code + " " + i.sw : a.t)}</span><em>Öffnen</em></button>`;
    const stk = (k, t) => `<button data-cmd="${e(k.cmd)}" data-alarm="fertig" style="background:${e(k.f)};border-color:${e(k.f)}" class="stk"><b>${k.nr}</b>${t}</button>`;
    return `<div class="al" role="alertdialog" aria-label="Alarm"><header><b>Alarm</b><span>${e(m.heli)}, ${e(m.uhr)} Uhr</span></header><div class="ali">${i.code ? code(i.code, i.stufe) : ""}<h2>${e(i.sw || a.t)}</h2><p class="als">${e(a.s)}</p>${a.ziB || a.ziT ? `<p class="alz">${a.ziB ? `<b>${e(a.ziB)}</b> ` : ""}${e(a.ziT)}</p>` : ""}</div><footer><button data-alarm="zu" class="zweit">Minimieren</button>${stk(q, "Quittieren")}${stk(z, "Zum Berufungsort")}</footer></div>`;
  }
  const verb = () => (tabv && !tabv.laeuft && !tabv.andere && !verbSpaeter ? '<div class="vp" role="dialog"><h2>Funkgerät und Tablet verbinden</h2><p>Damit laufen Alarm, CARLS-Funkgerät und Briefing der H145 über LeitWerk. Dafür startet das Tablet die Mission „LeitWerk Leitstelle“.</p><button class="haupt" data-verb="1">Verbinden</button><button class="zweit" data-verb="0">Später</button></div>' : "");

  // ---------------------------------------------------------------- Bedienen
  function hole(pfad, f) {
    const x = new XMLHttpRequest(); let fertig = false; const ende = (t) => { if (!fertig) { fertig = true; f(t); } };
    try { x.open("GET", pfad + "?z=" + Date.now()); x.timeout = 2500; x.onreadystatechange = () => { if (x.readyState === 4) ende(x.status === 200 ? x.responseText : null); }; x.ontimeout = () => ende(null); x.send(); } catch (q) { ende(null); }
  }
  // f(ok) erst, wenn der neue Stand da ist. Kommt der Befehl nicht an, bleibt alles stehen und es steht „Nicht gesendet“ da.
  function senden(c, f) {
    const x = new XMLHttpRequest(); let fertig = false;
    const ende = (ok) => { if (fertig) return; fertig = true; if (!ok) { if (A.alarmWeg) { A.alarmWeg = 0; zeichnen(); } if (!/^funk_/.test(c)) toast("Nicht gesendet, LeitWerk antwortet nicht"); } setTimeout(() => holen(() => { if (f) f(ok); }), 250); };
    try { x.open("POST", "/befehl"); x.timeout = 2500; x.onreadystatechange = () => { if (x.readyState === 4) ende(x.status === 200); }; x.ontimeout = () => ende(false); x.send(c); } catch (q) { ende(false); }
  }
  function holen(f) {
    hole("/stand", (t) => {
      let neu = null; if (t !== null) try { neu = t === letzt ? S : JSON.parse(t); } catch (x) {}
      // einzelne Aussetzer übergehen, erst nach drei Versuchen gilt LeitWerk als beendet
      if (!neu) { if (++fehl >= 3 && (online || !alt.weg)) { online = daten = false; letzt = ""; zeichnen(); } if (f) f(); return; }
      const gleich = t === letzt && online; fehl = 0; online = true; letzt = t; S = neu; daten = !!S.neu;
      if (!gleich || spaeter || (A.alarmWeg && Date.now() > A.alarmWeg)) { if (Date.now() > A.alarmWeg) A.alarmWeg = 0; if (druck && !ptt && Date.now() - druck < 1500) spaeter = true; else zeichnen(); }
      if (f) f();
    });
  }
  let ptt = null;
  const pttAn = (v) => { const b = darueber(v.target, "[data-ptt]"); if (!b || ptt) return; v.preventDefault(); b.className = "ptt an"; senden("funk_an");
    // bei Berührung meldet sich das Loslassen nur am berührten Element, auch wenn es inzwischen ersetzt ist
    if (v.type === "touchstart") ["touchend", "touchcancel"].forEach((n) => v.target.addEventListener(n, pttAus));
    ptt = setInterval(() => senden("funk_halt"), 1000); };
  const pttAus = () => { if (!ptt) return; clearInterval(ptt); ptt = null; $$("[data-ptt]").forEach((b) => { b.className = "ptt"; }); senden("funk_aus"); };
  function klick(v) {
    const b = darueber(v.target, "button,[role=button]"); if (!b || b.disabled) return;
    const d = (n) => b.getAttribute("data-" + n); let x;
    if ((x = d("blatt"))) { const [i, w] = x.split(":"); return blatt(blaetter[+i], +w); }
    if ((x = d("b"))) { const i = x.indexOf("|"); return buchenTun(x.slice(0, i), x.slice(i + 1)); }
    if (d("buchen")) return buchenAuf();
    if ((x = d("verb"))) { verbSpaeter = true; if (x === "1") try { window.parent.postMessage({ leitwerk: "mission" }, "*"); } catch (q) {} }
    const befehl = d("cmd"); // erst unten schicken, dann steht „alarmWeg“ schon
    if ((x = d("tab"))) { A.liste = x === "einsatz" && A.tab === "einsatz" && !A.liste ? "1" : ""; A.tab = x; A.sel = ""; }
    if ((x = d("sub"))) A.sub = x;
    x = d("sprung"); if (x === "jetzt" || x === "gs") A.sel = ""; if (x === "jetzt") x = "einsatz"; // zurück zum laufenden Einsatz
    if (x && d("sprung")) { A.tab = "einsatz"; A.liste = x === "liste" ? "1" : ""; if (x !== "liste") A.sub = x; }
    if ((x = d("einsatz"))) { A.sel = x; A.tab = "einsatz"; A.liste = ""; A.sub = "einsatz"; }
    if ((x = d("alarm"))) { A.alarmKlein = x === "zu" ? "1" : ""; if (x === "fertig") { A.alarmWeg = Date.now() + 2500; A.tab = "einsatz"; A.liste = ""; } }
    if ((x = d("pref"))) { const [k, w] = x.split(":"); P[k] = isNaN(+w) ? w : +w; merken(); if (/^karte_/.test(k)) alleKarten().forEach((q) => q.leeren()); if (k === "design" && w !== D.name) aufbauen(w); }
    if ((x = d("zustand"))) { const [k, w] = x.split(":"); A[k] = w; }
    const k = alleKarten().filter((q) => imBild(q.el))[0];
    if (k && d("zoom")) k.zoom(+d("zoom"));
    if (k && d("folgen")) k.modus = k.modus === "folgen" ? "frei" : "folgen";
    if (k && d("passend")) k.modus = "passend";
    if (befehl) senden(befehl);
    zeichnen();
  }
  let radZeit = 0;
  function rad(v) {
    if (darueber(v.target, ".karte") || !blaetter.length || v.ctrlKey) return;
    v.preventDefault(); if (Math.abs(v.deltaY) < 4 || Date.now() - radZeit < 350) return; radZeit = Date.now();
    blatt(blaetter.filter((x) => x[0].contains(v.target))[0] || blaetter[0], v.deltaY > 0 ? 1 : -1);
  }
  function los() {
    aufbauen(P.design);
    document.addEventListener("click", klick);
    window.addEventListener("mousedown", pttAn); window.addEventListener("touchstart", pttAn, { passive: false });
    window.addEventListener("mousemove", (v) => { if (zieht) zieht.k.ziehen(zieht, v); });
    window.addEventListener("mouseup", () => { zieht = null; pttAus(); }); window.addEventListener("touchend", pttAus); window.addEventListener("touchcancel", pttAus); window.addEventListener("blur", pttAus);
    ["mousedown", "touchstart"].forEach((n) => window.addEventListener(n, drueckt, true)); ["mouseup", "touchend", "touchcancel"].forEach((n) => window.addEventListener(n, los$, true)); window.addEventListener("blur", los$); // ohne „true“: sonst zählt auch jedes Feld, das den Fokus verliert
    window.addEventListener("wheel", rad, { passive: false });
    document.addEventListener("scroll", (v) => { if (v.target.getAttribute && v.target.getAttribute("data-roll")) blaettern("hand"); }, true);
    window.addEventListener("resize", () => zeichnen());
    // Im Tablet der H145: Mission „LeitWerk Leitstelle“ (CARLS-Funkgerät, Briefing, Alarm). Nur die H145 antwortet (leitwerk-app.js).
    if (window.parent && window.parent !== window) {
      window.addEventListener("message", (v) => {
        const d = v && v.data; if (!d || d.leitwerk !== "missionStand") return;
        const neu = { laeuft: !!d.laeuft, andere: !!d.andere };
        if (!tabv || tabv.laeuft !== neu.laeuft || tabv.andere !== neu.andere) { tabv = neu; zeichnen(); }
      });
      const fragen = () => { try { window.parent.postMessage({ leitwerk: "stand" }, "*"); } catch (x) {} };
      fragen(); setInterval(fragen, 3000);
    }
    holen(); setInterval(() => holen(), 1000);
  }
  return { A, P, karten, e, jede, code, T, teil, kartenKnoepfe, zoomKnoepfe, zielDa, fzKurz, mitKarte, weg2, kursT, verbunden: () => tabv, dazu: (d) => { AUSSEHEN[d.name] = d; }, los };
})();
