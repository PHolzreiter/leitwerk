/**
 * Messwerte des Patienten für den Monitor der Pilotenansicht (1.0.5-beta).
 *
 * Grundlage ist das Lagebild des Falls. Zahlen, die dort stehen, gelten immer („Blutdruck 85 zu 50“, „Puls 120“).
 * Alles andere wird aus Alter, Zustand und einem festen Zufall je Einsatz ergänzt – derselbe Einsatz ergibt auf jedem
 * Gerät dieselben Werte und dasselbe EKG. Ändert sich das Lagebild, ändern sich die Werte mit.
 */

export type Co2Form = "normal" | "hai" | "beatmet";

export interface PatientWerte {
  /** Kammerfrequenz (0 = kein Puls) */
  hf: number;
  /** null = nicht messbar */
  sys: number | null;
  dia: number | null;
  spo2: number | null;
  af: number;
  temp: number;
  bz: number;
  /** Glasgow Coma Scale 3–15 */
  gcs: number;
  co2: { et: number; form: Co2Form; weg: "Tubus" | "Nase" };
  /** Befund der EKG-Engine; hf = gewünschte Frequenz */
  ekg: { fall: string; variante?: string; hf?: number; seed: number };
  grenzen: { hf: [number, number]; spo2: [number, number]; co2: [number, number]; af: [number, number]; temp: [number, number]; bz: [number, number]; sys: [number, number] };
  /** wird gerade wiederbelebt / verstorben */
  still: "" | "rea" | "tot";
}

export interface WerteEingabe {
  /** Kennung des Einsatzes (für den festen Zufall) */
  id: string;
  lage: string;
  alter: number;
  bw: "ja" | "getruebt" | "nein";
  at: "normal" | "abnorm" | "agonal" | "keine";
  sichtung: string;
  /** Name der Verdachtsdiagnose bzw. Symptom */
  verdacht?: string;
  /** was man sieht (Untersuchung) – nur für das Bewusstsein */
  bild?: string;
  vorerkrankungen?: string[];
  /** womit es angefangen hat (nach einer Verschlechterung steht das nicht mehr im Lagebild) */
  ursache?: string;
}

export function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function zufall(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Normalwerte und Alarmgrenzen nach Alter */
function nachAlter(a: number): { hf: number; sys: number; af: number; hfG: [number, number]; afG: [number, number]; sysG: [number, number] } {
  if (a < 1) return { hf: 132, sys: 84, af: 34, hfG: [90, 180], afG: [20, 60], sysG: [65, 120] };
  if (a < 3) return { hf: 116, sys: 94, af: 26, hfG: [80, 160], afG: [16, 45], sysG: [72, 125] };
  if (a < 6) return { hf: 102, sys: 98, af: 23, hfG: [70, 150], afG: [15, 40], sysG: [76, 130] };
  if (a < 12) return { hf: 90, sys: 106, af: 20, hfG: [60, 140], afG: [12, 35], sysG: [82, 140] };
  if (a < 16) return { hf: 80, sys: 114, af: 17, hfG: [50, 130], afG: [10, 30], sysG: [90, 150] };
  return { hf: 74, sys: Math.round(118 + Math.min(24, Math.max(0, a - 25) * 0.45)), af: 14, hfG: [50, 120], afG: [8, 25], sysG: [90, 180] };
}

const klemm = (x: number, u: number, o: number) => Math.max(u, Math.min(o, x));
const zahl = (s: string) => Number(s.replace(",", "."));

/** „Schlaganfall ausgeschlossen“, „kein Fieber“ usw. zählen nicht */
function ohneVerneintes(t: string): string {
  return t.replace(/\b(?:keine?[nr]?|ohne|nicht)\s+(?:Anzeichen (?:für|von)\s+)?(?:[a-zäöü-]+\s+)?[\wäöüÄÖÜß-]+(?:\s+(?:und|oder)\s+[\wäöüÄÖÜß-]+)?/gi, " ");
}

export function patientWerte(e: WerteEingabe): PatientWerte {
  const seed = hash(e.id);
  const r = zufall(seed);
  const um = (mitte: number, weit: number) => Math.round(mitte + (r() * 2 - 1) * weit);
  const a = e.alter;
  const n = nachAlter(a);
  // feste Reihenfolge der Zufallszahlen: Änderungen im Verlauf verschieben die anderen Werte nicht
  const z = { hf: um(0, 6), sys: um(0, 7), dia: um(0, 4), spo2: um(0, 1), af: um(0, 2), temp: um(0, 3) / 10, bz: um(0, 13), et: um(0, 2), w: r() };
  const L = e.lage;
  const T = ohneVerneintes(L);
  const V = `${T} ${ohneVerneintes(e.verdacht ?? "")}`;
  const vor = (e.vorerkrankungen ?? []).join(" ");
  const hat = (re: RegExp) => re.test(T);
  const auch = (re: RegExp) => re.test(V);

  const rosc = /Kreislauf wieder da|\bROSC\b|erfolgreich (?:reanimiert|wiederbelebt)/i.test(L);
  const tot = e.sichtung === "tot" || /verstorben|erfolglos beendet|Todesfeststellung|\btot\b|leblos aufgefunden/i.test(L);
  const rea = !tot && !rosc && (/Reanimation (?:läuft|durch)|Kreislaufstillstand|Herz-?stillstand|Kammerflimmern|Atem-Kreislauf/i.test(L) || (e.bw === "nein" && (e.at === "keine" || e.at === "agonal") && !/atmet|beatmet|Atmung vorhanden/i.test(L)));

  let hf = n.hf + z.hf;
  let sys = n.sys + z.sys + (/hoher Blutdruck/i.test(vor) && a > 30 ? 12 : 0);
  let spo2 = (a > 70 ? 96 : 98) + z.spo2;
  let af = n.af + z.af;
  let temp = 36.7 + z.temp;
  let bz = (/Diabetes/i.test(vor) ? 158 : 108) + z.bz;
  let et = 38 + z.et;
  let form: Co2Form = "normal";
  let druckQuote = 0.62;
  let fall = "";
  let variante: string | undefined;

  // ---- Bewusstsein
  let gcs = e.bw === "ja" ? 15 : e.bw === "getruebt" ? 12 : 6;
  if (e.bw === "getruebt" && hat(/verwirrt|alkoholisiert|benommen|verlangsamt/i)) gcs = 13;
  if (/kurze[rn]? Bewusstlosigkeit|Gehirnerschütterung|Commotio/i.test(L)) gcs = 14;
  if (hat(/verwirrt|desorientiert|Delir|durcheinander|benommen|Amnesie/i)) gcs = Math.min(gcs, 14);
  if (e.bw === "getruebt" && /aufgewacht|orientiert/i.test(T)) gcs = 14;
  if (hat(/eingetrübt|somnolent|schläfrig|verlangsamt|postiktal/i)) gcs = Math.min(gcs, 12);
  if (hat(/soporös/i)) gcs = Math.min(gcs, 8);
  if (hat(/bewusstlos(?!igkeit)|krampft|komatös|Koma\b|Status epilepticus/i) && !hat(/(?:kurz|war) (?:\w+ )?bewusstlos|wieder (?:wach|da|bei Bewusstsein)|jetzt wach/i)) gcs = Math.min(gcs, 6);
  if (/\bwach\b/i.test(T) && !/eingetrübt|somnolent|benommen|verwirrt|wieder wach\?/i.test(T)) gcs = 15;

  // was man sieht, geht vor: „kommt wieder zu sich“, „redet durcheinander“
  if (e.bild && gcs < 9 && /kommt (?:\S+ )?(?:\S+ )?zu sich|blinzelt/i.test(e.bild)) gcs = 13;
  if (e.bild && gcs === 15 && /durcheinander|immer wieder, was passiert|weiß nicht (?:recht|mehr),? was|\bverwirrt\b|\bbenommen\b/i.test(e.bild)) gcs = 14;

  // ---- Zustand
  const schmerz = auch(/Schmerz|Fraktur|bruch\b|Luxation|Kolik|Verbrenn|Verbrüh|Prellung|Trauma|Amputation/i);
  if (schmerz) (hf += 9), (sys += 8);
  if (e.sichtung === "gelb") hf += 5;
  if (e.sichtung === "rot") (hf += 14), (spo2 -= 2), (af += 3);
  if (hat(/kaltschweißig|blass/i)) hf += 8;

  const fieber = !/fieberfrei/i.test(L) && hat(/Fieber|Seps|septisch|Meningitis|Pneumonie|fiebr|Infekt|Hitzschlag|Hyperthermie/i);
  if (fieber) (temp = 38.7 + z.temp), (hf += a < 12 ? 24 : 16), (af += 4);
  if (hat(/Hitzschlag|Hyperthermie/i)) temp = 40.4 + z.temp;
  if (hat(/leicht (?:unterkühl|ausgekühl)/i)) temp = 35.4 + z.temp / 2;
  else if (hat(/unterkühl|ausgekühlt|Hypothermie/i)) (temp = 34.2 + z.temp), (hf -= 12);

  const lunge = [
    [/Asthma|Bronchospas|obstruktiv|Status asthmaticus/i, 89, 30, 30, "hai"],
    [/COPD|CO2-Narkose|CO₂-Narkose/i, 85, 27, 54, "hai"],
    [/Lungenödem|dekompensierte Herz|Orthopnoe/i, 85, 30, 32, "normal"],
    [/Lungenembolie/i, 87, 28, 24, "normal"],
    [/Pneumothorax|Thoraxtrauma|Lungenkontusion/i, 90, 28, 32, "normal"],
    [/Anaphyla|allergischer Schock/i, 90, 27, 32, "hai"],
    [/Pneumonie/i, 91, 25, 33, "normal"],
    [/Pseudokrupp|Epiglottitis|Stridor|Bolus|Fremdkörper vermutlich|Atemweg\w* (?:\w+ )?verlegt/i, 92, 30, 36, "normal"],
    [/Ertrink|untergegangen|Rauchgas|Aspiration/i, 88, 26, 38, "normal"],
  ] as const;
  const lu = /Atemweg\w* frei|ausgehustet|frei atmend/i.test(T) ? undefined : lunge.find(([re]) => auch(re));
  if (lu) {
    spo2 = lu[1] + z.spo2;
    af = Math.max(af, a < 12 ? Math.round(lu[2] * 1.35) : lu[2]) + z.af;
    et = lu[3] + z.et;
    form = lu[4];
    hf += lu === lunge[0] ? 38 : 18;
  } else if (hat(/Atemnot|Dyspnoe|Zyanose|zyanotisch/i) || (e.at === "abnorm" && gcs > 8 && !/Kussmaul|Ketoazidose/i.test(L))) {
    spo2 = Math.min(spo2, 92 + z.spo2);
    af = Math.max(af, Math.round(n.af * 1.75)) + z.af;
    et = 32 + z.et;
    hf += 12;
  }
  const zu = /komplett\w* (?:Atemwegs)?verleg/i.test(L);
  if (hat(/erschöpft|Erschöpfung/i) && lu) (et = 58 + z.et), (af = Math.round(af * 0.6)), (spo2 -= 4);
  if (auch(/Hyperventilation|Panik/i) && !lu) (spo2 = 99), (af = (a < 12 ? 40 : 30) + z.af), (et = 24 + z.et), (hf += 12);
  if (/COPD/i.test(vor) && !lu) (spo2 = Math.min(spo2, 92 + z.spo2)), (et = 44 + z.et), (form = "hai");

  if (hat(/Bewusstlos|Intoxikation|SHT|Hirnblutung|Subarachnoidal|schnarchende/i) && gcs <= 8) (af = 10 + z.af), (et = 48 + z.et), (spo2 = Math.min(spo2, 91 + z.spo2));
  if (auch(/Opiat|Opioid|Heroin/i) && gcs <= 12) (af = 6 + Math.max(0, z.af)), (et = 62 + z.et), (spo2 = 84 + z.spo2);
  if (hat(/Kussmaul|Ketoazidose/i)) (af = 28 + z.af), (et = 20 + z.et), (hf += 20), (bz = 480 + z.bz * 4);
  if (hat(/Hyperglykämie/i)) bz = Math.max(bz, 430 + z.bz * 4);
  if (hat(/Hypoglykämie|Unterzucker/i)) (bz = 36 + Math.round(z.bz / 3)), (hf += 10);
  // Luftweg ganz zu: kaum Sauerstoff, fast kein CO₂ mehr in der Ausatmung
  if (zu) (spo2 = 68 + z.spo2), (af = 6), (et = 12 + z.et), (hf += 15);
  if (hat(/krampft|Status epilepticus/i)) (hf += 35), (sys += 18), (spo2 = 86 + z.spo2), (et = 52 + z.et);

  // ---- Kreislauf
  const schock = hat(/Schock|septisch|instabil(?!e Angina)|Kreislaufversagen|hämorrhagisch/i);
  if (schock) {
    const beginn = /Schock beginnend|beginnende\w* Schock|Schockzeichen|drohend/i.test(T);
    sys = Math.round(n.sys * (beginn ? 0.76 : 0.64)) + z.sys;
    hf = Math.max(hf, Math.round(n.hf * (beginn ? 1.5 : 1.68)) + z.hf);
    spo2 = Math.min(spo2, (beginn ? 95 : 92) + z.spo2);
    af = Math.max(af, Math.round(n.af * 1.7) + z.af);
    if (gcs > 8) et = Math.min(et, (beginn ? 31 : 26) + z.et);
    druckQuote = 0.6;
  } else if (hat(/Synkope|Kollaps|Exsikk|ausgetrocknet|orthostat|vasovagal|\bhypoton/i)) (sys = Math.round(n.sys * 0.84) + z.sys), (hf += hat(/vasovagal|Synkope/i) ? -10 : 12);
  if (hat(/hypertensive|Hypertensiv|Bluthochdruck|hyperton\b/i)) (sys = 208 + z.sys), (druckQuote = 0.54);
  if (auch(/Insult|Schlaganfall|Halbseitenzeichen|Aphasie|Hirnblutung|Subarachnoidal/i)) (sys = Math.max(sys, 172 + z.sys)), (druckQuote = 0.55);

  // ---- Herzrhythmus und EKG
  const eins = (l: string[]) => l[Math.floor(z.w * l.length)];
  if (hat(/Hebung|STEMI|Vorderwandinfarkt|Hinterwandinfarkt/i) && !/NSTEMI|ohne ST-Hebung|keine Hebung/i.test(L)) {
    if (/Hinterwand|inferior|II, ?III|aVF/i.test(L)) (fall = "stemi_inf"), (variante = "rca"), (hf = 58 + z.hf);
    else if (/Vorderwand|anterior/i.test(L)) (fall = "stemi_vw"), (variante = "mid"), (hf = 92 + z.hf);
    else if (/Seitenwand|lateral/i.test(L)) (fall = "stemi_lat"), (variante = "akut"), (hf = 88 + z.hf);
    else if (z.w < 0.5) (fall = "stemi_vw"), (variante = "mid"), (hf = 92 + z.hf);
    else (fall = "stemi_inf"), (variante = "rca"), (hf = 64 + z.hf);
  } else if (/NSTEMI|ST-Senkung/i.test(L)) (fall = "nste"), (variante = "lat"), (hf = 88 + z.hf);
  else if (/AV-Block/i.test(L)) (fall = "av3"), (variante = "vent"), (hf = 34 + Math.round(z.hf / 2)), (sys = Math.min(sys, 92 + z.sys));
  else if (hat(/Kammertachykardie|ventrikuläre Tachykardie|\bVT\b/i)) (fall = "vt"), (variante = "mono"), (hf = 178 + z.hf);
  else if (hat(/Vorhofflimmern|Tachyarrhythmie/i)) {
    fall = "vhf";
    const schnell = hat(/Tachy|Frequenz 1|schnell|rast/i);
    variante = schnell ? "tachy" : "normo";
    hf = (schnell ? 142 : 84) + z.hf;
  } else if (/\bSVT\b|Tachykardie 1[6-9]\d|Tachykardie 2\d\d|supraventrikuläre|AVNRT|paroxysmale Tachykardie/i.test(T)) (fall = "svt"), (variante = "typ"), (hf = 184 + z.hf);
  else if (hat(/Bradykardie/i)) (fall = "sinusknoten"), (variante = "brady"), (hf = 38 + Math.round(z.hf / 2));
  else if (hat(/Lungenembolie/i)) (fall = "le"), (variante = schock ? "massiv" : z.w < 0.6 ? "rv" : "tachy"), (hf = Math.max(hf, 112 + z.hf));
  else if (/Angina pectoris/i.test(T) && /ohne ST-Hebung/i.test(L)) (fall = "nste"), (variante = "tneg");
  else if (/Rhythmusstörung/i.test(L)) (fall = "extrasystolen"), (variante = eins(["couplet", "bigem", "multi"]));
  else if (/Vorhofflimmern/i.test(vor) && !/EKG unauffällig|Sinus/i.test(L)) (fall = "vhf"), (variante = hf > 112 ? "tachy" : "normo");
  else if (hat(/Tachykardie|Herzrasen/i)) hf = Math.max(hf, Math.round(n.hf * 1.6) + z.hf);

  // ---- Zahlen aus dem Lagebild gelten immer
  const m = (re: RegExp) => re.exec(L);
  const rr = m(/(?:Blutdruck|\bRR|Blutdruckdifferenz\s+rechts)\s*(?:nur |bei |um |von )?(\d{2,3})\s*(?:zu|\/)\s*(\d{2,3})/i) ?? m(/\b(\d{2,3})\s*\/\s*(\d{2,3})\b(?!\s*(?:min|h))/);
  let dia: number | null = null;
  const rrLinks = m(/rechts (\d{2,3}) zu links/i);
  if (rrLinks) sys = zahl(rrLinks[1]);
  else if (rr) (sys = zahl(rr[1])), (dia = zahl(rr[2]));
  const pz = m(/(?:Puls|Herzfrequenz|\bHF|(?<!Atem)Frequenz|\w*[Tt]achykardie|\w*[Bb]radykardie)\s*(?:von |bei |um |nur )?(\d{2,3})\b/);
  if (pz) hf = zahl(pz[1]);
  // niedriger Blutdruck als Zahl: Das Herz schlägt schneller (außer der Rhythmus oder die Ohnmacht ist schuld)
  else if (rr && (!fall || fall === "vhf") && sys < n.sys * 0.8 && !hat(/vasovagal|Synkope|Bradykardie/i)) hf = Math.max(hf, Math.round(n.hf * 1.55) + z.hf);
  const sz = m(/(?:Sättigung|SpO2|SpO₂)\D{0,22}?(\d{2,3})/i);
  if (sz) spo2 = zahl(sz[1]);
  const gz = m(/\bGCS\s*(\d{1,2})/i);
  if (gz) gcs = zahl(gz[1]);
  const tz = m(/(?:Fieber|Temperatur|Hyperthermie|unterkühlt|Unterkühlung|Hypothermie)\D{0,12}?(\d{2}(?:[,.]\d)?)(?!\d)/i);
  if (tz && zahl(tz[1]) > 20 && zahl(tz[1]) < 45) temp = zahl(tz[1]);
  const zz = m(/(?:Blutzucker|\bBZ|Hypoglykämie|Hyperglykämie|Zucker)\s*(über |unter |bei |von )?(\d{2,3})/i);
  if (zz) bz = zahl(zz[2]) + (/über/.test(zz[1] ?? "") ? 24 : 0);
  else if (/Zucker normal/i.test(L)) bz = 112 + z.bz;
  if (sz && spo2 >= 95 && lu && !/Pseudokrupp/i.test(L)) af = Math.min(af, n.af + 4 + z.af);
  const fz = m(/(?:Atemfrequenz|\bAF)\s*(\d{1,2})/i);
  if (fz) af = zahl(fz[1]);
  const krStabil = !rr && !schock && /stabil/i.test(L.replace(/instabil/gi, ""));
  if (krStabil) (sys = klemm(sys, n.sys - 14, Math.max(n.sys + 24, sys > 170 ? 168 : 0))), !pz && !fall && (hf = Math.min(hf, Math.round(n.hf * 1.32)));

  const beatmet = !tot && !rea && /beatmet|intubiert/i.test(T);
  if (rosc) {
    if (!pz) hf = Math.round(n.hf * 1.36) + z.hf;
    if (!rr) sys = Math.round(n.sys * 0.86) + z.sys;
    if (!sz) spo2 = 95 + z.spo2;
    if (!gz) gcs = Math.min(gcs, 5);
    if (!fz) af = beatmet ? 14 : 12;
    et = 46 + z.et;
    form = "normal";
    if (!fall) (fall = "nste"), (variante = "diffus");
  }
  if (beatmet) (form = "beatmet"), (gcs = gz ? gcs : 3), fz || (af = a < 6 ? 24 : 14), (et = 37 + z.et), sz || (spo2 = Math.max(spo2, 95 + z.spo2));

  if (hat(/Geburt läuft|Wehen/i)) (hf += 14), (af += 3);
  hf = Math.round(klemm(hf, 20, 230));
  if (fall === "vhf") variante = hf > 110 ? "tachy" : hf < 52 ? "brady" : "normo";
  if (!fall) {
    if (hf > 100 && a >= 12) fall = "sinustachy";
    else if (hf > (a < 1 ? 165 : a < 3 ? 145 : 125)) fall = "sinustachy";
    else if (hf < 50) (fall = "sinusknoten"), (variante = "brady");
    else if (temp < 34.5) (fall = "hypothermie"), (variante = "leicht");
    else (fall = "normal"), (variante = "sauber");
  }
  sys = Math.round(klemm(sys, 40, 250));
  let still: PatientWerte["still"] = "";
  let sysN: number | null = sys;
  let spo2N: number | null = Math.round(klemm(spo2, 50, 100));
  dia = Math.round(klemm(dia ?? sys * druckQuote + 2 + z.dia, 20, sys - 12));
  af = Math.round(klemm(af, 4, 70));
  et = Math.round(klemm(et, 8, 90));
  const ekg: PatientWerte["ekg"] = { fall, variante, hf, seed: (seed % 900000) + 1 };

  if (rea || tot) {
    still = rea ? "rea" : "tot";
    hf = 0;
    sysN = dia = spo2N = null;
    gcs = 3;
    ekg.hf = undefined;
    if (tot) (ekg.fall = "asystolie"), (ekg.variante = "asys"), (af = 0), (et = 0);
    else {
      // Wiederbelebung: Beatmung mit niedrigem CO₂
      // Sauerstoffmangel (Ersticken, Ertrinken, Asthma) und Kinder: meist Asystolie; steht der Rhythmus im Lagebild, gilt der
      const asys = /Asystolie/i.test(L) || (!/Kammerflimmern/i.test(L) && (a < 12 || /Erstick|Ertrink|Ertrunken|Bolus|Fremdkörper|Asthma|Atemweg/i.test(`${L} ${e.verdacht ?? ""} ${e.ursache ?? ""}`)));
      if (asys) (ekg.fall = "asystolie"), (ekg.variante = "asys");
      else (ekg.fall = "vf"), (ekg.variante = eins(["grob", "fein"]));
      af = a < 12 ? 20 : 10;
      et = 16 + z.et;
      form = "beatmet";
    }
  }

  return {
    hf,
    sys: sysN,
    dia,
    spo2: spo2N,
    af,
    temp: Math.round(temp * 10) / 10,
    bz: Math.round(klemm(bz, 15, 700)),
    gcs: klemm(gcs, 3, 15),
    co2: { et, form, weg: beatmet || rea ? "Tubus" : "Nase" },
    ekg,
    grenzen: { hf: n.hfG, spo2: [92, 100], co2: [30, 50], af: n.afG, temp: [35, 38.5], bz: [60, 250], sys: n.sysG },
    still,
  };
}

/** Niemand da, bei dem etwas gemessen werden kann (Fehlalarm, Suche läuft, noch nicht erreichbar) */
export function ohneMessung(lage: string): boolean {
  return /kein Notfall|Fehlalarm|versehentlich|aus Versehen|Suche (?:im|läuft|nach)|außen am Brückengeländer|kein Patient/i.test(lage);
}
