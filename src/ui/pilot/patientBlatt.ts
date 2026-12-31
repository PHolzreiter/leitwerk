/**
 * Patientenblatt der Pilotenansicht (1.0.5-beta): ein durchgehendes Blatt mit Kopf (Ampel, Verdacht), Monitor,
 * Anamnese, Untersuchung und Vorgeschichte. Alles steht sofort bei der Landung da; ändert sich der Zustand,
 * ändern sich Text und Messwerte. Gleiche Daten für PC, Handy und Tablet.
 *
 * Großschaden (zugeteilter Patient) hat kein Blatt – dort bleibt die bisherige Anzeige.
 */
import type { Einsatz, PilotKeinGrund } from "../../sim/engine";
import { buchungName } from "../../data/klinik";
import { zuweisungBuchung, zuweisungLesen } from "../../data/zuweisung";
import { anamneseText } from "./anamnese";
import { fallTeile, fuer, inAlltag, satzAnfang, satzEnde } from "./patientAkte";
import { ohneMessung, patientWerte, type PatientWerte } from "./patientWerte";

export interface PatientBlatt {
  /** wechselt, wenn ein anderer Patient oder andere Messwerte zu zeigen sind */
  id: string;
  ampel: "ROT" | "GELB" | "GRÜN" | "TOT";
  stufe: string;
  farbe: string;
  verdacht: string;
  wer: string;
  /** Besonderheit für den Transport (sehr schwer) */
  achtung: string;
  ana: string;
  unt: string;
  gcs: number | null;
  /** Erkrankungen, Medikamente, Allergien; a = auffällig (bekannte Allergie) */
  vg: { k: string; w: string; a: boolean }[];
  /** Messwerte für den Monitor – null: niemand da, bei dem gemessen werden kann */
  w: PatientWerte | null;
}

const AMPEL: Record<string, [PatientBlatt["ampel"], string, string]> = {
  rot: ["ROT", "lebensbedrohlich", "#ff5a5f"],
  gelb: ["GELB", "dringend", "#ffc73a"],
  gruen: ["GRÜN", "stabil", "#46cf7a"],
  tot: ["TOT", "verstorben", "#8d97a6"],
};

const SAMMEL = /^(?:Isolierte|Verletztes Kind|Internistischer Kinder|Kritisch krankes|Hausärztlich|Exsikkose|Bagatell|CO-Vergiftung|Pneumonie \/|Nierenkolik|Starkes Nasen|Hyperkali|Erstmaliger|Onkologischer|ACS ohne)/;
const VERDACHT_KLAR: Record<string, string> = {
  "Kranke Person": "Schlechter Allgemeinzustand",
  "Soziale Indikation": "Hilfsbedürftig, nicht verletzt",
  "Krampfanfall - bekannte Epilepsie": "Krampfanfall",
  "Akutes Koronarsyndrom ohne oder unspezifische ST-Strecken-Veränderung": "Akutes Koronarsyndrom ohne ST-Hebung",
  "ACS ohne EKG Diagnostik": "Akutes Koronarsyndrom",
  "Terminales Zustandsbild": "Endstadium einer schweren Krankheit",
  "UbG Einweisung": "Psychische Krise",
  "Schwerwiegender Unfallmechanismus ohne offensichtliche Verletzung": "Schwerer Unfall, keine schwere Verletzung sichtbar",
};

/** Diagnosen, die nur bei Rot stimmen – sonst sagt das Symptom, was der Patient wirklich hat */
const NUR_ROT = /^(?:Schweres (?:SHT|Schädel|Thorax)|Polytrauma|Instabile Rhythmus|Anaphylaxie)/;

/** Verdacht, der sich aus dem Zustand ergibt und vor Diagnose und Symptom geht */
function verdachtAusZustand(e: Einsatz, n: string): string {
  const kern = e.wahr.lage?.fall?.kern ?? "";
  const p0 = e.wahr.lage?.patienten[0];
  if (/kein Notfall|Fehlalarm|versehentlich|aus Versehen/i.test(kern)) return "Kein Notfall";
  if (/Suche (?:im|läuft|nach)/i.test(kern)) return "Ertrinkungsunfall";
  if (/ROSC/.test(n) && /Kreislaufstillstand|Kammerflimmern/i.test(kern) && !/Kreislauf wieder da/i.test(kern)) return "Laufende Reanimation";
  if (/ROSC/.test(n) && p0?.bw === "ja" && !/Kreislauf wieder da/i.test(kern)) return "Herzinfarkt mit ST-Hebung";
  if (/^Neugeb/.test(n) && /Geburt läuft/i.test(kern)) return "Geburt";
  if (/^Hypertensiv/i.test(n) && p0?.sichtung === "gruen") return "Stark erhöhter Blutdruck";
  return "";
}

/** Verdacht in Worten: die Diagnose des Falls, sonst das Symptom der Zuweisung */
export function verdachtText(e: Einsatz): string {
  const teile = fallTeile(e);
  if (teile.v?.fehleinsatz) return "Kein Notfall";
  if (teile.v?.tot) return "Verstorben";
  const d = e.wahr.diagnose;
  const n = d && !zuweisungLesen(d) ? buchungName(d) : "";
  const sym = zuweisungLesen(e.wahr.verdacht)?.s.name ?? "";
  const zustand = verdachtAusZustand(e, n || sym);
  if (zustand) return zustand;
  const rot = e.wahr.lage?.patienten[0]?.sichtung === "rot";
  if (rot && /^Polytrauma/.test(n) && /^Wunde/.test(sym)) return "Lebensbedrohliche Blutung";
  // Sammelbegriffe („Isolierte Extremitätenverletzung“) und zu schwere Diagnosen: das Symptom sagt mehr
  const zuSchwer = NUR_ROT.test(n) && (!rot || (/^Polytrauma/.test(n) && !/^Polytrauma/.test(sym)));
  const t = (n && !((SAMMEL.test(n) || zuSchwer) && sym) ? n : sym).replace(/\s*\([^)]*\)/g, "").replace(/^hyper/, "Hyper");
  return VERDACHT_KLAR[t] ?? (t || "Noch unklar");
}

export function patientBlatt(e: Einsatz): PatientBlatt | null {
  const l = e.wahr.lage;
  const p0 = l?.patienten[0];
  const lf = l?.fall;
  if (!l || !p0 || !lf || e.gsKind) return null;
  const sz = e.wahr.abfrage?.szenario;
  const w = p0.geschlecht === "w";
  const teile = fallTeile(e);
  const v = teile.v;
  const kern = lf.kern;
  const name = sz?.patient.name ?? "";
  const bild = teile.bildZuKern(kern);
  const verdacht = verdachtText(e);
  const werte = v?.fehleinsatz || ohneMessung(kern) ? null : patientWerte({ id: e.id, lage: kern, alter: p0.alter, bw: p0.bw, at: p0.at, sichtung: p0.sichtung, verdacht, bild, vorerkrankungen: sz?.patient.vorerkrankungen, ursache: `${v?.lage ?? ""} ${zuweisungLesen(e.wahr.verdacht)?.s.name ?? ""}` });
  const [ampel, stufe, farbe] = AMPEL[werte?.still === "tot" || v?.tot ? "tot" : p0.sichtung] ?? AMPEL.gelb;
  const unt = bild ? fuer(bild, w, name) : inAlltag(kern, p0.alter).join(", ");
  const vg: PatientBlatt["vg"] = [];
  if (sz) {
    const pa = sz.patient;
    const liste = (x: string[], leer: string) => (x.length ? satzAnfang(x.join(", ")) : leer);
    vg.push({ k: "Erkrankungen", w: liste(pa.vorerkrankungen, "Keine bekannt"), a: false });
    vg.push({ k: "Medikamente", w: liste(pa.medikamente, "Keine"), a: false });
    const al = (pa.allergien ?? "").trim();
    const keine = !al || /^(?:keine?|nein|nicht)\b/i.test(al);
    vg.push({ k: "Allergien", w: keine ? "Keine bekannt" : satzAnfang(al), a: !keine });
  }
  const jahre = p0.alter < 1 ? "unter 1 Jahr" : p0.alter === 1 ? "1 Jahr" : `${p0.alter} Jahre`;
  return {
    id: `${e.id}|${kern}|${p0.bw}|${p0.at}|${p0.sichtung}`,
    ampel,
    stufe,
    farbe,
    verdacht,
    wer: `${p0.alter < 14 ? "Kind" : w ? "Frau" : "Mann"}, ${jahre}`,
    achtung: l.bit ? "Sehr schwer (über ca. 150 kg): Der Transport braucht ein Spezialfahrzeug." : "",
    ana: anamneseText(sz, lf.variante, e.meldung?.text ?? "", e.erstellt),
    unt: satzEnde(satzAnfang(unt)),
    gcs: werte && werte.still !== "tot" ? werte.gcs : null,
    vg,
    w: werte,
  };
}

// ------------------------------------------------------------------ Vorschlag für die Buchung

export type BuchArt = "nah" | "rtw" | "naMit" | "kein";
export interface BuchVorschlag {
  art: BuchArt;
  /** nur bei „kein Transport“ */
  kein?: PilotKeinGrund;
  /** ein Satz: warum */
  warum: string;
}

/** Welches Krankenhaus passt – „ein Krankenhaus mit …“ */
function passendesHaus(e: Einsatz): string {
  const b = e.wahr.verdacht ? zuweisungBuchung(e.wahr.verdacht) : undefined;
  if (b?.platz === "herzkatheter") return "ein Krankenhaus mit Herzkatheter";
  if (b?.platz === "stroke_unit") return "ein Krankenhaus mit Schlaganfall-Station";
  if (b?.platz === "kreisssaal") return "ein Krankenhaus mit Kreißsaal";
  if (b?.platz === "druckkammer") return "ein Krankenhaus mit Druckkammer";
  // was das am besten passende Haus können muss (dieselbe Reihenfolge wie in der Krankenhausliste)
  const erste = b?.optionen[0] ?? [];
  if (erste.includes("ak_verbrennungszentrum")) return "ein Verbrennungszentrum";
  if (erste.includes("ak_kinder_jugend_psychiatrie")) return "eine Kinder- und Jugendpsychiatrie";
  if (b?.optionen.some((alt) => alt.includes("ak_cardiac_arrest_center"))) return "ein Krankenhaus für Patienten nach Herzstillstand";
  if (b?.kind) return b.art === "trauma" ? "eine Kinder-Unfallchirurgie" : "eine Kinderabteilung";
  if (erste.includes("ak_herzkatheter")) return "ein Krankenhaus mit Herzkatheter";
  if (erste.includes("ak_augenheilkunde")) return "ein Krankenhaus mit Augenabteilung";
  if (erste.includes("ak_psychiatrie")) return "ein Krankenhaus mit Psychiatrie";
  if (erste.includes("ak_urologie")) return "ein Krankenhaus mit Urologie";
  if (erste.includes("ak_neurochirurgie")) return "ein Krankenhaus mit Neurochirurgie";
  if (erste.includes("ak_gefaesschirurgie")) return "ein Krankenhaus mit Gefäßchirurgie";
  if (erste.includes("ak_herzchirurgie")) return "ein Krankenhaus mit Herzchirurgie";
  if (erste.includes("ak_neurologie")) return "ein Krankenhaus mit Neurologie";
  if (b?.schock === "trauma") return "ein Unfallzentrum mit Schockraum";
  if (b?.schock === "intern") return "einen Schockraum";
  if (b?.art === "trauma") return "eine Unfallchirurgie";
  return "eine Notaufnahme";
}

/**
 * Vorschlag für Transport und Grund. rtw = ein RTW ist beim Einsatz, km = Weg zum nächsten passenden Krankenhaus.
 * Braucht der Patient den Hubschrauber nicht, wird die Übergabe an den RTW vorgeschlagen.
 */
export function buchVorschlag(e: Einsatz, rtw: boolean, km: number | null): BuchVorschlag {
  const v = fallTeile(e).v;
  const p0 = e.wahr.lage?.patienten[0];
  const lf = e.wahr.lage?.fall;
  const P = !p0 ? "Der Patient" : p0.alter < 14 ? "Das Kind" : p0.geschlecht === "w" ? "Die Patientin" : "Der Patient";
  if (v?.tot || /verstorben|Todesfeststellung|erfolglos beendet/i.test(lf?.kern ?? "")) return { art: "kein", kein: "tot", warum: `${P} ist verstorben. Der Notarzt stellt den Tod fest.` };
  if (v?.fehleinsatz) return { art: "kein", kein: "fehleinsatz", warum: "Es gibt keinen Patienten, der Hilfe braucht." };
  const kern = lf?.kern ?? "";
  if (/kein Notfall|Fehlalarm|versehentlich|aus Versehen/i.test(kern)) return { art: "kein", kein: "fehleinsatz", warum: "Es gibt keinen Patienten, der Hilfe braucht." };
  if (/Suche (?:im|läuft|nach)/i.test(kern)) return { art: "nah", warum: `${P} ist noch nicht gefunden. Entscheidet erst über den Transport, wenn die Person geborgen ist.` };
  if (/außen am Brückengeländer/i.test(kern)) return { art: rtw ? "rtw" : "nah", warum: "Die Person ist noch in Gefahr, die Polizei spricht mit ihr. Erst wenn sie in Sicherheit ist, kann sie untersucht und transportiert werden." };
  if (e.wahr.revers || (e.wahr.reversWunsch && p0?.bw === "ja" && p0.sichtung !== "rot")) return { art: "kein", kein: "revers", warum: p0 && p0.alter < 14 ? "Die Eltern möchten nicht, dass das Kind mitfährt, und unterschreiben das." : `${P} möchte nicht mitfahren und unterschreibt das.` };
  if (e.wahr.transport === false && v?.transport === false) return { art: "kein", kein: "kein", warum: "Die Behandlung vor Ort reicht, ein Transport ist nicht nötig." };
  const d = zuweisungLesen(e.wahr.verdacht)?.d ?? (p0?.sichtung === "rot" ? 30 : p0?.sichtung === "gruen" ? 10 : 20);
  const na = d === 30 || p0?.sichtung === "rot" || lf?.braucht === "NA" || v?.naBegleitet === true;
  const haus = passendesHaus(e);
  if (e.wahr.lage?.bit) return { art: na ? "naMit" : "rtw", warum: `${P} ist zu schwer für den Hubschrauber.${na ? " Euer Notarzt fährt im RTW mit." : ""} Nötig ist ${haus.replace(/^einen /, "ein ")}.` };
  if (na && (d === 30 || p0?.sichtung === "rot")) return { art: "nah", warum: `Lebensbedrohlich, jede Minute zählt. ${P} braucht ${haus}.` };
  if (na) return { art: "nah", warum: `Der Notarzt soll beim Transport dabei sein. ${P} braucht ${haus}.` };
  if (!rtw) return { art: "nah", warum: `Es ist kein RTW beim Einsatz, darum fliegt ihr. ${P} braucht ${haus}.` };
  const eilig = !!zuweisungLesen(e.wahr.verdacht)?.s.zeitkritisch;
  if (d === 20 && km !== null && km > (eilig ? 25 : 40)) return { art: "nah", warum: `Das nächste passende Krankenhaus ist ${Math.round(km)} km weg, mit dem Hubschrauber geht es schneller. ${P} braucht ${haus}.` };
  return { art: "rtw", warum: `${P} ist ${d === 10 ? "stabil" : "stabil genug für den RTW"}, der Hubschrauber wird nicht gebraucht. Das Ziel ist ${haus.replace(/^einen /, "ein ")}.` };
}
