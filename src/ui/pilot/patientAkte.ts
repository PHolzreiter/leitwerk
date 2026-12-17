/**
 * Patientenakte für die Pilotenansicht (1.0.2-beta): „Dein Team berichtet“.
 *
 * Der Pilot untersucht nicht selbst – er erfährt alles vom eigenen Team. Darum zeigt LeitWerk den Patienten als
 * Bericht des Teams, der nach und nach kommt, in Alltagssprache (für alle verständlich) und mit dem Fachtext
 * daneben (für Erfahrene).
 *
 * Tiefe 1 „Auf einen Blick“: Ampel mit Trend, ein Satz „was das Team sieht“, „was jetzt wichtig ist“.
 * Tiefe 2 „Teambericht“: Ersteindruck bei der Landung, Messungen nach ca. 2 min, Verdacht und Plan nach ca. 5 min,
 *         danach jede Veränderung aus dem Fall.
 * Dazu die Vorgeschichte aus dem Szenario (Vorerkrankungen, Medikamente, Allergien, Gewicht).
 *
 * Alles wird aus den vorhandenen Falldaten berechnet – so passt es für jeden Patienten (jung/alt, m/w, krank/gesund).
 */
import type { Einsatz } from "../../sim/engine";
import { fallVariante, fallVorlage, type FallVariante } from "../../abfrage/faelle";
import { fuellen } from "../../abfrage/szenario";
import { zuweisungBuchung, zuweisungLesen } from "../../data/zuweisung";
import { buchungName } from "../../data/klinik";

const MIN = 60_000;
/** Messungen und Plan kommen so viele Minuten nach der Landung */
export const BERICHT_MIN = { messung: 2, plan: 5 };

export type Trend = "besser" | "gleich" | "schlechter";

export interface BerichtZeile {
  /** Spielzeit (ms) */
  um: number;
  art: "eindruck" | "messung" | "plan" | "besser" | "schlechter" | "info";
  /** für alle verständlich */
  t: string;
  /** Fachsprache (wie es die Besatzung meldet) */
  fach?: string;
}

export interface PatientAkte {
  trend: Trend;
  /** Was das Team sieht – Alltagssprache */
  satz: string;
  /** Was jetzt wichtig ist (Ziel, Eile, Notarzt) */
  wichtig: string;
  bericht: BerichtZeile[];
  /** wann die nächste Meldung kommt (Spielzeit) oder null */
  naechste: number | null;
  vorgeschichte: { k: string; w: string }[];
}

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

function satzAnfang(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
function satzEnde(s: string): string {
  return /[.!?]$/.test(s) ? s : `${s}.`;
}

// ------------------------------------------------------------------ aus dem Fall

interface FallTeile {
  v: FallVariante | undefined;
  bildZuKern: (kern: string) => string | undefined;
  artZuKern: (kern: string) => "verschlechterung" | "besserung" | undefined;
}

function fallTeile(e: Einsatz): FallTeile {
  const lf = e.wahr.lage?.fall;
  const f = lf ? fallVorlage(lf.id) : undefined;
  const v = f && lf ? fallVariante(f, lf.variante) : undefined;
  const alle = f?.varianten ?? [];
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
function fuer(t: string, w: boolean, name: string): string {
  return fuellen(t, { w, bezug: w ? "die Patientin" : "der Patient", ort: "", name }, () => 0);
}

/** Was jetzt wichtig ist: Eile, passendes Krankenhaus, Notarzt */
export function wichtigText(e: Einsatz, v?: FallVariante): string {
  const p0 = e.wahr.lage?.patienten[0];
  if (v?.tot || p0?.sichtung === ("tot" as string)) return "Der Notarzt stellt den Tod fest – kein Transport.";
  if (v?.fehleinsatz) return "Kein Notfall – kein Transport nötig.";
  if (e.wahr.transport === false) return "Versorgung vor Ort – ein Transport ist wohl nicht nötig.";
  const z = zuweisungLesen(e.wahr.verdacht);
  const b = e.wahr.verdacht ? zuweisungBuchung(e.wahr.verdacht) : undefined;
  const d = z?.d ?? v?.dringlichkeit ?? (p0?.sichtung === "rot" ? 30 : p0?.sichtung === "gruen" ? 10 : 20);
  const eile = d === 30 ? "Rasch" : d === 20 ? "Zügig" : "Ohne Eile";
  let wohin = "in eine Notaufnahme";
  if (b?.platz === "herzkatheter") wohin = "in ein Spital mit Herzkatheter";
  else if (b?.platz === "stroke_unit") wohin = "in ein Spital mit Schlaganfall-Station (Stroke Unit)";
  else if (b?.platz === "kreisssaal") wohin = "in ein Spital mit Kreißsaal";
  else if (b?.platz === "druckkammer") wohin = "in ein Spital mit Druckkammer";
  else if (b?.optionen.some((alt) => alt.includes("ak_cardiac_arrest_center"))) wohin = "in ein Spital für Patienten nach Herzstillstand";
  else if (b?.kind) wohin = b.art === "trauma" ? "in ein Spital mit Kinder-Unfallchirurgie" : "in ein Spital mit Kinderabteilung";
  else if (b?.schock === "trauma") wohin = "in ein Unfallzentrum mit Schockraum";
  else if (b?.schock === "intern") wohin = "in ein Spital mit Schockraum";
  else if (b?.art === "trauma") wohin = "in ein Spital mit Unfallchirurgie";
  const lf = e.wahr.lage?.fall;
  const na = lf?.naMit === true || lf?.braucht === "NA" || (lf?.naMit === undefined && d === 30);
  return `${eile} ${wohin}${na ? " – der Notarzt begleitet den Transport" : ""}.`;
}

/** Ankunft des Teams beim Patienten (Status 3 dieses Fahrzeugs bei diesem Einsatz) */
export function ankunft(log: { zeit: number; fzId: string; nach: string; einsatz?: string }[] | undefined, fzId: string, e: Einsatz): number | null {
  const x = (log ?? []).filter((l) => l.fzId === fzId && l.nach === "amBO" && l.einsatz === e.nummer);
  return x.length ? x[x.length - 1].zeit : null;
}

/**
 * Die Akte zu einem Einsatz zum Zeitpunkt „jetzt“ (Spielzeit). ab = Landung/Ankunft des Teams beim Patienten.
 * Gibt null zurück, wenn der Einsatz keinen Fall aus dem Katalog hat (dann bleibt die bisherige Anzeige).
 */
export function patientAkte(e: Einsatz, ab: number, jetzt: number): PatientAkte | null {
  const l = e.wahr.lage;
  const p0 = l?.patienten[0];
  const lf = l?.fall;
  if (!l || !p0 || !lf) return null;
  const sz = e.wahr.abfrage?.szenario;
  const w = p0.geschlecht === "w";
  const name = sz?.patient.name ?? "";
  const alter = p0.alter;
  const teile = fallTeile(e);
  const v = teile.v;

  // Veränderungen seit dem Notruf (nur, was wirklich eingetreten ist)
  const veraenderungen = l.verlauf
    .map((x) => {
      const m = /^(Verschlechterung|Veränderung|Besserung): (.+)$/.exec(x.text);
      if (!m) return null;
      const kern = m[2];
      const art = m[1] === "Verschlechterung" ? "verschlechterung" : (teile.artZuKern(kern) ?? "besserung");
      return { um: x.zeit, kern, art };
    })
    .filter((x): x is { um: number; kern: string; art: "verschlechterung" | "besserung" } => !!x);

  // Bild beim Eintreffen: der Stand bei der Ankunft (letzte Veränderung davor, sonst die Variante)
  const vorAnkunft = veraenderungen.filter((x) => x.um <= ab);
  const kernBeiAnkunft = vorAnkunft.length ? vorAnkunft[vorAnkunft.length - 1].kern : (v?.lage ?? lf.kern);
  const bildRoh = teile.bildZuKern(kernBeiAnkunft) ?? (kernBeiAnkunft === lf.kern && v?.bild ? v.bild : undefined);
  const wer = alter < 14 ? (w ? "Das Mädchen" : "Der Bub") : w ? "Die Patientin" : "Der Patient";
  const bewusst = { ja: "ist wach", getruebt: "ist benommen", nein: "reagiert nicht" }[p0.bw];
  const satz = bildRoh
    ? satzEnde(satzAnfang(fuer(bildRoh, w, name)))
    : satzEnde(`${wer} ${bewusst}: ${inAlltag(kernBeiAnkunft, alter).slice(0, 3).join(", ")}`);

  const wichtig = wichtigText(e, v);

  // Teambericht
  const bericht: BerichtZeile[] = [];
  bericht.push({ um: ab, art: "eindruck", t: `Sind beim Patienten. ${satz}` });
  const tMess = ab + BERICHT_MIN.messung * MIN;
  const tPlan = ab + BERICHT_MIN.plan * MIN;
  if (jetzt >= tMess) {
    const alltag = inAlltag(kernBeiAnkunft, alter);
    bericht.push({ um: tMess, art: "messung", t: `Erste Untersuchung: ${satzEnde(alltag.join(", "))}`, fach: kernBeiAnkunft });
  }
  if (jetzt >= tPlan) {
    const vd = e.wahr.verdacht ? buchungName(e.wahr.verdacht) : "";
    bericht.push({ um: tPlan, art: "plan", t: `${vd ? `Verdacht: ${vd}. ` : ""}${wichtig}` });
  }
  for (const x of veraenderungen) {
    if (x.um <= ab || x.um > jetzt) continue;
    const bild = teile.bildZuKern(x.kern);
    const schlechter = x.art === "verschlechterung";
    bericht.push({
      um: x.um,
      art: schlechter ? "schlechter" : "besser",
      t: `${schlechter ? "Zustand wird schlechter" : "Zustand ändert sich"}: ${bild ? satzEnde(fuer(bild, w, name)) : satzEnde(inAlltag(x.kern, alter).join(", "))}`,
      fach: x.kern,
    });
  }
  bericht.sort((a, b) => a.um - b.um);
  const naechste = jetzt < tMess ? tMess : jetzt < tPlan ? tPlan : null;

  const letzte = veraenderungen.filter((x) => x.um <= jetzt).pop();
  const trend: Trend = !letzte ? "gleich" : letzte.art === "verschlechterung" ? "schlechter" : "besser";

  // Vorgeschichte (nur, was das Szenario kennt)
  const vorgeschichte: { k: string; w: string }[] = [];
  if (sz) {
    const pa = sz.patient;
    if (pa.name) vorgeschichte.push({ k: "Name", w: pa.name });
    vorgeschichte.push({ k: "Alter", w: `${alter} Jahre` });
    if (pa.gewicht) vorgeschichte.push({ k: "Gewicht", w: pa.gewicht });
    vorgeschichte.push({ k: "Vorerkrankungen", w: pa.vorerkrankungen.length ? pa.vorerkrankungen.join(", ") : "keine bekannt" });
    vorgeschichte.push({ k: "Medikamente", w: pa.medikamente.length ? pa.medikamente.join(", ") : "keine" });
    if (pa.allergien) vorgeschichte.push({ k: "Allergien", w: pa.allergien });
  }
  return { trend, satz, wichtig, bericht, naechste, vorgeschichte };
}
