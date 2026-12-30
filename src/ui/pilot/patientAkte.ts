/**
 * Falldaten für das Patientenblatt der Pilotenansicht: Fachsprache → Alltagssprache, Bild zum Lagebild, Platzhalter.
 * (Bis 1.0.4-beta stand hier auch der zeitlich gestaffelte Teambericht – seit 1.0.5-beta ersetzt durch patientBlatt.ts.)
 */
import type { Einsatz } from "../../sim/engine";
import { fallVariante, fallVorlage, type FallVariante } from "../../abfrage/faelle";
import { fuellen } from "../../abfrage/szenario";

// ------------------------------------------------------------------ Fachsprache → Alltagssprache

type Alter = number;

/** Normbereich nach Alter (grob, für die Einordnung „zu schnell / zu langsam“) */
function pulsBereich(a: Alter): [number, number] {
  if (a < 1) return [100, 170];
  if (a < 3) return [90, 150];
  if (a < 6) return [80, 140];
  if (a < 12) return [70, 120];
  if (a < 16) return [60, 110];
  return [50, 100];
}
function sysUnten(a: Alter): number {
  if (a < 1) return 65;
  if (a < 10) return 70 + 2 * a;
  return 90;
}
function afBereich(a: Alter): [number, number] {
  if (a < 1) return [25, 60];
  if (a < 6) return [20, 40];
  if (a < 12) return [16, 30];
  return [10, 24];
}

const zahl = (s: string) => Number(s.replace(",", "."));

/** Regeln für Messwerte: Muster → Alltagssatz (mit Alter) */
const WERTE: [RegExp, (m: RegExpMatchArray, a: Alter) => string][] = [
  [/^(?:Blutdruck|RR)\s*(\d+)\s*(?:zu|\/)\s*(\d+)/i, (m, a) => {
    const s = zahl(m[1]);
    return s < sysUnten(a) ? "Blutdruck zu niedrig" : s >= 180 ? "Blutdruck sehr hoch" : s >= 160 ? "Blutdruck hoch" : "Blutdruck in Ordnung";
  }],
  [/^(?:Puls|Herzfrequenz|HF|Tachykardie)\s*(\d+)/i, (m, a) => {
    const p = zahl(m[1]);
    const [u, o] = pulsBereich(a);
    return p > o + 30 ? "Herz schlägt sehr schnell" : p > o ? "Herz schlägt schnell" : p < u - 10 ? "Herz schlägt sehr langsam" : p < u ? "Herz schlägt langsam" : "Puls in Ordnung";
  }],
  [/^(?:Sättigung|SpO2|Sauerstoffsättigung)\s*(\d+)/i, (m) => {
    const s = zahl(m[1]);
    return s < 88 ? "viel zu wenig Sauerstoff im Blut" : s < 94 ? "zu wenig Sauerstoff im Blut" : "genug Sauerstoff im Blut";
  }],
  [/^GCS\s*(\d+)/i, (m) => {
    const g = zahl(m[1]);
    return g >= 15 ? "voll ansprechbar" : g >= 13 ? "leicht benommen" : g >= 9 ? "stark benommen" : "tief bewusstlos";
  }],
  [/^(?:Fieber|Temperatur)\s*([\d,.]+)|^([\d,.]+)\s*°C/i, (m) => {
    const t = zahl(m[1] ?? m[2]);
    return t >= 39 ? "hohes Fieber" : t >= 38 ? "Fieber" : t >= 37.5 ? "leicht erhöhte Temperatur" : t < 32 ? "stark unterkühlt" : t < 35 ? "unterkühlt" : "Temperatur normal";
  }],
  [/^(?:Blutzucker|BZ|Zucker)\s*(\d+)/i, (m) => {
    const z = zahl(m[1]);
    return z < 60 ? "Unterzucker" : z > 300 ? "Zucker sehr hoch" : z > 200 ? "Zucker hoch" : "Zucker in Ordnung";
  }],
  [/^(?:Atemfrequenz|AF)\s*(\d+)/i, (m, a) => {
    const f = zahl(m[1]);
    const [u, o] = afBereich(a);
    return f > o ? "atmet zu schnell" : f < u ? "atmet zu langsam" : "Atmung ruhig";
  }],
];

/** Fachwörter → Alltagssprache (Teilstücke; was hier fehlt, bleibt wie es ist) */
const WORTE: [RegExp, string][] = [
  [/\bsomnolent\b/gi, "schläfrig, schwer zu wecken"],
  [/\bsoporös\b/gi, "kaum zu wecken"],
  [/\beingetrübt\b/gi, "nicht ganz klar"],
  [/\bkaltschweißig\b/gi, "kalter Schweiß"],
  [/\bexsikkiert\b|\bExsikkose\b/gi, "ausgetrocknet"],
  [/\bStridor\b/g, "pfeifendes Geräusch beim Einatmen"],
  [/\bMeningismus\b/g, "steifer Nacken (Hinweis auf Hirnhautentzündung)"],
  [/\bHypoglykämie\b/g, "Unterzucker"],
  [/\bHyperglykämie\b/g, "Zucker viel zu hoch"],
  [/\bAmnesie\b/g, "Erinnerungslücke"],
  [/im EKG Hebungen/gi, "Herzstromkurve zeigt einen Herzinfarkt"],
  [/\bEKG unauffällig\b/gi, "Herzstromkurve unauffällig"],
  [/\bSchock beginnend\b|\bSchockzeichen\b|\bbeginnender Schock\b/gi, "Kreislauf droht zu versagen"],
  [/\bneurologisch unauffällig\b|\bNeurologie unauffällig\b/gi, "keine Lähmung, spricht normal"],
  [/\bHalbseitenzeichen\b/g, "eine Körperseite gelähmt"],
  [/\bAphasie\b|\bSprachstörung\b/g, "kann nicht richtig sprechen"],
  [/\bLungenödem\b/g, "Wasser in der Lunge"],
  [/\bPneumonie\b/g, "Lungenentzündung"],
  [/\bStatus epilepticus\b/g, "Krampfanfall hört nicht auf"],
  [/\bKrampfanfall\b/g, "Krampfanfall"],
  [/\bThoraxtrauma\b/g, "Verletzung am Brustkorb"],
  [/\bSchädel-Hirn-Trauma\b|\bSHT\b/g, "Kopfverletzung"],
  [/\bPolytrauma\b/g, "mehrere schwere Verletzungen"],
  [/\bSchenkelhalsbruch\b|\bSchenkelhalsfraktur\b/g, "Bruch an der Hüfte"],
  [/\bBeckenfraktur\b/g, "Beckenbruch"],
  [/(\w+)fraktur\b/g, "$1bruch"],
  [/\bFraktur\b/g, "Knochenbruch"],
  [/\bDistorsion\b|(\w+)distorsion\b/g, "Verstauchung"],
  [/%\s*(?:KOF|Körperoberfläche)/g, "% der Haut verbrannt"],
  [/\bSSW\b/g, "Schwangerschaftswoche"],
  [/\bSubarachnoidalblutung\b/g, "Hirnblutung"],
  [/\bLungenembolie\b/g, "Blutgerinnsel in der Lunge"],
  [/\bvasovagale Synkope\b|\bSynkope\b/g, "kurz ohnmächtig"],
  [/\bdekompensierte Herzinsuffizienz\b/g, "Herzschwäche hat sich verschlechtert"],
  [/\bHerzinsuffizienz\b/g, "Herzschwäche"],
  [/\bexazerbierte COPD\b/g, "chronische Lungenkrankheit hat sich verschlechtert"],
  [/\bCOPD\b/g, "chronische Lungenkrankheit"],
  [/\bAlkoholintoxikation\b/g, "Alkoholvergiftung"],
  [/\bIntoxikation\b/g, "Vergiftung"],
  [/\bakute Suizidalität\b|\bSuizidalität\b/g, "denkt daran, sich das Leben zu nehmen"],
  [/\bHarnverhalt\b/g, "kann kein Wasser lassen"],
  [/\bTachykardie\b/g, "Herz rast"],
  [/\bBradykardie\b/g, "Herz schlägt sehr langsam"],
  [/\bHypothermie\b/g, "Unterkühlung"],
  [/\bAnaphylaxie\b|\banaphylaktisch\w*/g, "schwere allergische Reaktion"],
  [/\bhypoton\b/g, "Blutdruck niedrig"],
  [/\bhyperton\b/g, "Blutdruck hoch"],
  [/\bzyanotisch\b|\bZyanose\b/g, "blaue Lippen"],
  [/\bdyspnoisch\b|\bDyspnoe\b/g, "Atemnot"],
  [/\bApnoe\b/g, "Atemstillstand"],
  [/\bROSC\b|nach (?:Reanimation|Defibrillation) Kreislauf wieder da/g, "Herz schlägt nach der Wiederbelebung wieder"],
  [/\bReanimation läuft\b/g, "Wiederbelebung läuft"],
  [/\bReanimation erfolglos beendet\b/g, "Wiederbelebung ohne Erfolg beendet"],
  [/\bbeatmet\b/g, "wird beatmet"],
  [/\bintubiert\b/g, "Beatmungsschlauch gelegt"],
  [/\bWirbelsäulentrauma\b/g, "Verletzung der Wirbelsäule"],
  [/\bAtemwege frei\b/g, "Atemwege frei"],
  [/\bAtemwege gefährdet\b/g, "Atemwege in Gefahr"],
];

/** Lagebild (Fachsprache, mit Kommas) → einzelne Sätze in Alltagssprache */
export function inAlltag(kern: string, alter: Alter): string[] {
  const out: string[] = [];
  for (const roh of kern.split(/,(?!\d)\s*|\s+–\s+|;\s*/)) {
    let t = roh.trim();
    if (!t) continue;
    const w = WERTE.find(([re]) => re.test(t));
    if (w) {
      const s = w[1](t.match(w[0])!, alter);
      if (!out.includes(s)) out.push(s);
      continue;
    }
    for (const [re, neu] of WORTE) t = t.replace(re, neu);
    if (!out.includes(t)) out.push(t);
  }
  return out;
}

export function satzAnfang(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
export function satzEnde(s: string): string {
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

// ------------------------------------------------------------------ aus dem Fall

export interface FallTeile {
  v: FallVariante | undefined;
  bildZuKern: (kern: string) => string | undefined;
  artZuKern: (kern: string) => "verschlechterung" | "besserung" | undefined;
}

export function fallTeile(e: Einsatz): FallTeile {
  const lf = e.wahr.lage?.fall;
  const f = lf ? fallVorlage(lf.id) : undefined;
  const v = f && lf ? fallVariante(f, lf.variante) : undefined;
  // zuerst die eigene Variante: Mehrere können dasselbe Lagebild haben
  const alle = [...(v ? [v] : []), ...(f?.varianten ?? [])];
  return {
    v,
    bildZuKern: (kern) => {
      for (const x of alle) {
        if (x.lage === kern && x.bild) return x.bild;
        for (const ev of x.verlauf ?? []) if (ev.lage === kern && ev.bild) return ev.bild;
        if (x.ohneNa?.lage === kern && x.ohneNa.bild) return x.ohneNa.bild;
      }
      return undefined;
    },
    artZuKern: (kern) => {
      for (const x of alle) {
        for (const ev of x.verlauf ?? []) if (ev.lage === kern) return ev.art ?? "besserung";
        if (x.ohneNa?.lage === kern) return "verschlechterung";
      }
      return undefined;
    },
  };
}

/** Platzhalter ({Er}, {sein} …) für den Patienten füllen */
export function fuer(t: string, w: boolean, name: string): string {
  return fuellen(t, { w, bezug: w ? "die Patientin" : "der Patient", ort: "", name }, () => 0);
}
