/**
 * Meldung, wenn ein Abzeichen oder Erfolg eine neue Stufe erreicht oder ein neuer Dienstgrad da ist (Paul 29.12.2026).
 * Bronze, Silber und Gold erscheinen unten rechts, EPISCH über den ganzen Bildschirm, der Dienstgrad als Karte im Eck. Jede Stufe hat eigene Animation und eigenen Ton.
 * Nur im Hauptfenster von LeitWerk (nie im Flugsimulator oder auf der Handy-Seite) und nie während eines Anrufs oder Funkspruchs.
 * Klicks gehen durch. „Animationen“ aus oder „Bewegung reduzieren“: Die Meldung blendet nur ein.
 */
import "./erfolgMeldung.css";
import { ERFOLGE, FARBEN, STUFEN, abzeichenBild, leistung, neueKarte, type Grad } from "../konto/dienstgrade.js";
import { ausstehende, gezeigt, neueStufen, type NeueStufe } from "../net/kontoWerte";
import { sofortAbgleichen } from "../net/konto";
import { mp } from "../net/mehrspieler";
import { sim } from "../sim/engine";
import { el, esc, toast } from "./dom";
import { klingeltFuerMich, meinGespraech } from "./panels/telefon";
import { klangSpielen } from "./sounds";
import { aufnahmeLaeuftJetzt } from "./sprache";
import { funkSendeZustand } from "./sprechfunk";
import { pers } from "./ws/persoenlich";

const HELL = ["", "#e0b088", "#ffffff", "#ffe7a0", "#f0c14b"];
const DAUER = [0, 5200, 5400, 6000, 8200];
const ohneAnimation = () => document.documentElement.classList.contains("ohne-animation") || matchMedia("(prefers-reduced-motion: reduce)").matches;

// ------------------------------------------------------------------ Warteschlange

type Neu = NeueStufe | { grad: Grad };
const GRAD_DAUER = 7500;
const warten: Neu[] = [];
let zeigt = false;
let nachgeholt = false;
let uhr = 0;

/** Telefon und Funk gehen vor. Klingelt es bei viel Betrieb ohne Pause, kommt die Meldung nach drei Minuten trotzdem */
let klingeltSeit = 0;
function klingelt(): boolean {
  if (!klingeltFuerMich()) klingeltSeit = 0;
  else klingeltSeit ||= performance.now();
  return klingeltSeit > 0 && performance.now() - klingeltSeit < 180_000;
}
const frei = (): boolean => !klingelt() && !meinGespraech() && !funkSendeZustand() && !aufnahmeLaeuftJetzt() && !(sim.state.funkGespraeche ?? []).some((g) => g.status === "offen" && (!g.fuehrer || g.fuehrer.pid === mp.ich.pid));

function weiter(): void {
  window.clearTimeout(uhr);
  if (zeigt || !warten.length) return;
  if (!frei()) {
    uhr = window.setTimeout(weiter, 1000);
    return;
  }
  zeigt = true;
  const n = warten.shift()!;
  gezeigt(n);
  const seit = performance.now();
  const weg = "grad" in n ? gradZeigen(n.grad) : zeigen(n);
  const fertig = () => {
    window.clearTimeout(ende);
    aus();
    zeigt = false;
    uhr = window.setTimeout(weiter, 400);
  };
  const ende = window.setTimeout(fertig, "grad" in n ? GRAD_DAUER : DAUER[n.stufe]);
  // Beginnt inzwischen ein Gespräch, verschwindet die Meldung sofort. War sie kaum zu sehen, kommt sie danach noch einmal.
  const aus = sim.onChange(() => {
    if (!meinGespraech()) return;
    weg();
    if (performance.now() - seit < 2500) warten.unshift(n);
    fertig();
  });
}

export function erfolgMelden(l: Neu[]): void {
  warten.push(...l);
  weiter();
}

/** Nach jedem Zählen und nach jedem Abgleich: ist etwas dazugekommen? */
export function erfolgePruefen(vonWebsite = false): void {
  // Beim ersten Mal nach dem Start: was vor dem Beenden nicht mehr gezeigt wurde
  if (!nachgeholt) {
    nachgeholt = true;
    erfolgMelden(ausstehende());
  }
  const { neu, grad, erste } = neueStufen(vonWebsite);
  if (erste) toast(erste === 1 ? "Du hast schon ein Abzeichen. Du findest es unter „Mein Konto“." : `Du hast schon ${erste} Abzeichen und Erfolge. Du findest sie unter „Mein Konto“.`);
  if (!neu.length && grad === null) return;
  erfolgMelden(grad === null ? neu : [{ grad }, ...neu]);
  if (!vonWebsite) sofortAbgleichen();
}

// ------------------------------------------------------------------ Funken

interface Funke { x: number; y: number; vx: number; vy: number; l: number; z: number; f: string; r: number; s: number; stern: boolean }

class Buehne {
  private c: CanvasRenderingContext2D;
  private p: Funke[] = [];
  private w: { x: number; y: number; r: number; f: string; v: number; l: number; d: number }[] = [];
  private strahl = 0;
  private mitte = [0, 0];
  private dreh = 0;
  private lauf = 0;
  private letzt = 0;
  private b: number;
  private h: number;
  constructor(cv: HTMLCanvasElement) {
    this.b = cv.clientWidth;
    this.h = cv.clientHeight;
    const q = Math.min(2, devicePixelRatio || 1);
    cv.width = this.b * q;
    cv.height = this.h * q;
    this.c = cv.getContext("2d")!;
    this.c.setTransform(q, 0, 0, q, 0, 0);
  }
  private los(): void {
    if (this.lauf) return;
    this.letzt = performance.now();
    this.lauf = requestAnimationFrame((t) => this.bild(t));
  }
  funken(n: number, x: number, y: number, v: number, f: string[], schwer = 260): void {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * 6.283;
      const s = v * (0.35 + Math.random() * 0.75);
      this.p.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.15, l: 1, z: 0.55 + Math.random() * 0.8, f: f[k % f.length], r: 1.5 + Math.random() * 2.6, s: schwer, stern: k % 3 === 0 });
    }
    this.los();
  }
  /** zieht einen Funken von außen in die Mitte */
  sog(x: number, y: number, r: number, f: string): void {
    const a = Math.random() * 6.283;
    this.p.push({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r, vx: -Math.cos(a) * r * 1.7, vy: -Math.sin(a) * r * 1.7, l: 0.7, z: 0.6, f, r: 2.4, s: 0, stern: false });
    this.los();
  }
  welle(x: number, y: number, f: string, v: number, d: number): void {
    this.w.push({ x, y, r: 20, f, v, l: 1, d });
    this.los();
  }
  strahlen(x: number, y: number, s: number): void {
    this.mitte = [x, y];
    this.strahl = s;
    this.los();
  }
  private bild(t: number): void {
    const d = Math.min(0.04, (t - this.letzt) / 1000);
    this.letzt = t;
    const c = this.c;
    c.clearRect(0, 0, this.b, this.h);
    if (this.strahl > 0) {
      const r = Math.hypot(this.b, this.h);
      c.save();
      c.translate(this.mitte[0], this.mitte[1]);
      c.rotate((this.dreh += d * 0.3));
      c.globalAlpha = Math.min(1, this.strahl) * 0.13;
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * 6.283;
        c.fillStyle = k % 2 ? FARBEN[4] : FARBEN[3];
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.lineTo(Math.cos(a + 0.17) * r, Math.sin(a + 0.17) * r);
        c.fill();
      }
      c.restore();
      this.strahl -= d * 0.45;
    }
    this.w = this.w.filter((w) => w.l > 0);
    for (const w of this.w) {
      w.r += w.v * d;
      w.l -= d * 1.4;
      c.globalAlpha = Math.max(0, w.l);
      c.strokeStyle = w.f;
      c.lineWidth = w.d * Math.max(0, w.l) + 0.5;
      c.beginPath();
      c.arc(w.x, w.y, w.r, 0, 6.283);
      c.stroke();
    }
    this.p = this.p.filter((p) => p.l > 0);
    for (const p of this.p) {
      p.vx *= 1 - d * 1.6;
      p.vy = p.vy * (1 - d * 1.6) + p.s * d;
      const [a, b] = [p.x, p.y];
      p.x += p.vx * d;
      p.y += p.vy * d;
      p.l -= d / p.z / 1.5;
      c.globalAlpha = Math.max(0, p.l);
      c.fillStyle = c.strokeStyle = p.f;
      c.beginPath();
      if (p.stern) {
        for (let k = 0; k < 8; k++) {
          const h = p.r * (k % 2 ? 0.66 : 2.2);
          c.lineTo(p.x + Math.cos(k * 0.785) * h, p.y + Math.sin(k * 0.785) * h);
        }
        c.fill();
      } else {
        c.lineWidth = p.r;
        c.moveTo(a, b);
        c.lineTo(p.x - p.vx * 0.02, p.y - p.vy * 0.02);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    this.lauf = this.p.length || this.w.length || this.strahl > 0 ? requestAnimationFrame((x) => this.bild(x)) : 0;
  }
}

// ------------------------------------------------------------------ Töne

/** Bronze = Stempel, Silber = Zweiklang, Gold = Münze mit Akkord, EPISCH = Aufladen, Knall und Fanfare */
function klang(s: number): (c: BaseAudioContext, ziel: AudioNode) => void {
  return (c, ziel) => {
    const t0 = c.currentTime + 0.03;
    const ton = (f: number, t: number, d: number, v = 0.3, art: OscillatorType = "sine", f2?: number) => {
      const o = c.createOscillator();
      const a = c.createGain();
      o.type = art;
      o.frequency.setValueAtTime(f, t0 + t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + t + d);
      a.gain.setValueAtTime(0.0001, t0 + t);
      a.gain.exponentialRampToValueAtTime(v, t0 + t + 0.012);
      a.gain.exponentialRampToValueAtTime(0.0001, t0 + t + d);
      o.connect(a).connect(ziel);
      o.start(t0 + t);
      o.stop(t0 + t + d + 0.05);
    };
    const glocke = (f: number, t: number, d = 1.2, v = 0.3) => {
      ton(f, t, d, v);
      ton(f * 2.01, t, d * 0.6, v * 0.35);
      ton(f * 3.98, t, d * 0.3, v * 0.16);
    };
    const rauschen = (d: number, v: number, von: number, bis: number) => {
      const b = c.createBuffer(1, c.sampleRate * d, c.sampleRate);
      const x = b.getChannelData(0);
      for (let k = 0; k < x.length; k++) x[k] = Math.random() * 2 - 1;
      const q = c.createBufferSource();
      const f = c.createBiquadFilter();
      const a = c.createGain();
      q.buffer = b;
      f.type = "bandpass";
      f.Q.value = 1.2;
      f.frequency.setValueAtTime(von, t0);
      f.frequency.exponentialRampToValueAtTime(bis, t0 + d);
      a.gain.setValueAtTime(0.0001, t0);
      a.gain.exponentialRampToValueAtTime(v, t0 + d * 0.8);
      a.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
      q.connect(f).connect(a).connect(ziel);
      q.start(t0);
    };
    if (s === 1) {
      ton(170, 0.24, 0.16, 0.6, "sine", 80);
      glocke(392, 0.3, 0.9);
    } else if (s === 2) {
      rauschen(0.35, 0.1, 900, 4000);
      glocke(523.25, 0.3, 1);
      glocke(784, 0.46, 1.4);
    } else if (s === 3) {
      rauschen(0.4, 0.12, 500, 5000);
      [523.25, 659.25, 784, 1046.5].forEach((f, k) => glocke(f, 0.35 + k * 0.1, 1.5, 0.28));
      glocke(1568, 0.85, 1.6, 0.12);
      ton(130.8, 0.36, 1.4, 0.3, "triangle");
    } else {
      rauschen(0.95, 0.3, 180, 6000);
      ton(55, 0, 0.95, 0.35, "sawtooth", 110);
      ton(95, 0.95, 1.1, 0.95, "sine", 34);
      [130.8, 196, 261.6, 329.6, 392].forEach((f) => ton(f, 1, 3.2, 0.17, "triangle"));
      [523.25, 659.25, 784, 1046.5, 1318.5, 1568].forEach((f, k) => glocke(f, 1.25 + k * 0.09, 2, 0.22));
      glocke(2093, 1.95, 2.2, 0.12);
      glocke(2637, 2.15, 2, 0.07);
    }
  };
}

// ------------------------------------------------------------------ Anzeige

type Spaeter = ((fn: () => void, ms: number) => void) | null;
/** Meldung einhängen und nach ms (oder mit weg) wieder entfernen. spaeter = null: ohne Animation, dann blendet sie nur ein */
function einhaengen(root: HTMLElement, ms: number, ton: number): { spaeter: Spaeter; weg: () => void } {
  document.body.append(root);
  if (pers().erfolgTon !== false) klangSpielen(klang(ton), 4.6);
  const uhren: number[] = [];
  const weg = () => {
    uhren.forEach((u) => window.clearTimeout(u));
    root.remove();
  };
  uhren.push(window.setTimeout(weg, ms));
  root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 450, delay: ms - 470, fill: "forwards" });
  if (!ohneAnimation()) return { spaeter: (fn, nach) => uhren.push(window.setTimeout(fn, nach)), weg };
  root.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
  return { spaeter: null, weg };
}
const animieren = (e: Element, k: Keyframe[], o: KeyframeAnimationOptions) => e.animate(k, { fill: "backwards", easing: "cubic-bezier(.2,.9,.3,1)", ...o });
/** Leinwand für Funken und die Mitte des Bildes darauf */
function buehneZu(root: HTMLElement, bild: Element): { b: Buehne; x: number; y: number; flaeche: DOMRect } {
  const cv = root.querySelector("canvas")!;
  const r = bild.getBoundingClientRect();
  const flaeche = cv.getBoundingClientRect();
  return { b: new Buehne(cv), x: r.left - flaeche.left + r.width / 2, y: r.top - flaeche.top + r.height / 2, flaeche };
}

/** Neuer Dienstgrad: Karte schiebt sich ins Eck, die Schulterklappe schlägt auf */
function gradZeigen(g: Grad): () => void {
  const edel = typeof g === "string" || g > 3;
  const f = FARBEN[typeof g === "string" || g > 4 ? 3 : 2];
  const root = el("div", { class: "em em-grad", role: "status" });
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="em-karte">${neueKarte(g)}</div>`;
  const { spaeter, weg } = einhaengen(root, GRAD_DAUER, edel ? 3 : 2);
  if (!spaeter) return weg;
  const klappe = root.querySelector(".dg-wackel")!;
  const { b, x, y } = buehneZu(root, klappe);
  animieren(root.querySelector(".em-karte")!, [{ opacity: 0, transform: "translateX(140px)" }, { opacity: 1, transform: "none" }], { duration: 520 });
  animieren(klappe, [{ opacity: 0, transform: "scale(1.9) rotate(-24deg)" }, { opacity: 1, transform: "scale(.93) rotate(-8deg)", offset: 0.75 }, { transform: "rotate(-8.5deg)" }], { duration: 460, delay: 380, easing: "ease-in" });
  root.querySelectorAll("text").forEach((t, k) => animieren(t, [{ opacity: 0, transform: "translateX(-16px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: 560 + k * 110 }));
  spaeter(() => (b.welle(x, y, f, 260, 3), b.funken(edel ? 60 : 26, x, y, edel ? 280 : 190, [f, "#fff"])), 730);
  if (edel) spaeter(() => b.funken(26, x, y, 200, [f, "#fff"]), 1150);
  return weg;
}

function zeigen({ a, stufe: s, wert }: NeueStufe): () => void {
  const episch = s === 4;
  const [f, hell] = [FARBEN[s], HELL[s]];
  const art = !ERFOLGE.includes(a) ? (s === 1 ? "Neues Abzeichen" : "Neue Stufe") : s === 1 || a.ziele.length === 1 ? "Erfolg entdeckt" : "Neue Stufe";
  const text = leistung(a, a.ziele.length === 1 ? wert : Math.max(a.ziele[s - 1], Math.floor(wert)));
  const root = el("div", { class: `em em-s${s}`, role: "status" });
  root.innerHTML = `<canvas aria-hidden="true"></canvas><div class="em-karte"><div class="em-bg"></div><div class="em-bild">${abzeichenBild(a, s, episch ? 180 : 84)}</div><div class="em-text"><small>${art}</small><b>${esc(a.name)} <span>${STUFEN[s]}</span></b><p>${esc(text)}</p></div></div>`;
  root.style.setProperty("--em-f", f);
  const { spaeter, weg } = einhaengen(root, DAUER[s], s);
  if (!spaeter) return weg;

  const q = <T extends Element>(x: string) => root.querySelector<T>(x)!;
  const [bg, bild, tx] = [q(".em-bg"), q(".em-bild"), q(".em-text")];
  const { b, x, y, flaeche: c } = buehneZu(root, bild);
  const an = animieren;
  const text1 = (d: number) => [...tx.children].forEach((e, k) => an(e, [{ opacity: 0, transform: episch ? "translateY(18px)" : "translateX(-14px)" }, { opacity: 1, transform: "none" }], { duration: 420, delay: d + k * 110 }));

  if (s === 1) {
    an(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    an(bild, [{ opacity: 0, transform: "scale(2.3) rotate(-14deg)" }, { opacity: 1, transform: "scale(.92)", offset: 0.7 }, { transform: "none" }], { duration: 380, easing: "ease-in" });
    text1(300);
    spaeter(() => (b.welle(x, y, f, 110, 2), b.funken(12, x, y, 110, [f, hell])), 270);
  } else if (s === 2) {
    an(bg, [{ opacity: 0, transform: "translateX(120px)" }, { opacity: 1, transform: "none" }], { duration: 450 });
    an(bild, [{ opacity: 0, transform: "translateX(200px) rotate(360deg)" }, { opacity: 1, transform: "none" }], { duration: 650 });
    text1(380);
    spaeter(() => (b.welle(x, y, hell, 170, 2), b.funken(24, x, y, 170, [f, hell], 80)), 620);
  } else if (s === 3) {
    an(bg, [{ opacity: 0, clipPath: "inset(0 100% 0 0 round 16px)" }, { opacity: 1, clipPath: "inset(0 0 0 0 round 16px)" }], { duration: 450, delay: 330 });
    an(bild, [{ opacity: 0, transform: "translateY(110px) scale(.4) rotateY(0)" }, { opacity: 1, transform: "translateY(-34px) scale(1.5) rotateY(540deg)", offset: 0.6 }, { transform: "rotateY(720deg)" }], { duration: 850 });
    text1(620);
    spaeter(() => (b.welle(x, y, f, 280, 3), b.funken(60, x, y, 290, [f, hell, "#fff"])), 480);
    spaeter(() => b.funken(26, x, y, 210, [f, hell]), 850);
  } else {
    const weit = Math.min(c.width, c.height);
    an(bg, [{ opacity: 0 }, { opacity: 1 }], { duration: 700 });
    an(bild, [{ opacity: 0, transform: "scale(.05) rotate(-300deg)", easing: "ease-in" }, { opacity: 1, transform: "scale(.7) rotate(0)", offset: 0.38 }, { transform: "scale(1.55)", offset: 0.46 }, { transform: "scale(1.3)", offset: 0.72, easing: "ease-in-out" }, { transform: "none" }], { duration: 2450, easing: "linear" });
    text1(1700);
    for (let k = 0; k < 44; k++) spaeter(() => b.sog(x, y, weit * 0.42, k % 2 ? f : hell), k * 20);
    spaeter(() => {
      b.strahlen(x, y, 2.6);
      b.welle(x, y, "#fff", 1100, 8);
      b.welle(x, y, f, 760, 5);
      b.funken(190, x, y, 720, [f, hell, "#fff"]);
      q(".em-karte").animate([{ transform: "none" }, { transform: "translate(-7px,4px)" }, { transform: "translate(7px,-4px)" }, { transform: "translate(-4px,-3px)" }, { transform: "none" }], { duration: 340 });
    }, 960);
    spaeter(() => (b.welle(x, y, hell, 620, 4), b.funken(90, x, y, 500, [hell, f], 120)), 1450);
    spaeter(() => b.funken(60, x, y, 340, [hell, f], 40), 2500);
  }
  return weg;
}
