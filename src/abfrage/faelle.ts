/**
 * Fallkatalog: Jeder Einsatz entsteht aus einem Fall – einer verborgenen Wahrheit, aus der Telefonat,
 * Verlauf, Lagemeldung, Notarzt-Bedarf und Krankenhaus abgeleitet werden. Kein Code steht hier drin,
 * nur was wirklich los ist (neutrale Merkmale, siehe themen.ts). Lesbare Fassung zum Prüfen:
 * Dokument „LeitWerk – Fall-Format und Probefälle“.
 *
 * Aufbau:
 * - Teil A (Rahmen) und B (Telefonat) wie bei den Fallgeschichten (SzenarioVorlage): Thema, Alter, Orte,
 *   Anrufer, Hergang, feste Antworten, Details. Texte mit „[variante=A]“ gelten nur für diese Variante.
 * - varianten: Ausgang mit Wahrscheinlichkeit, Zeitleiste (Verlauf, Anrufer meldet sich wieder),
 *   was die Besatzung sieht (Lagemeldung), Notarzt-Bedarf nach Kompetenz, Partner, Krankenhaus.
 */
import { merken } from "../speicherVoll";
import { FAELLE_NEU } from "./faelleNeu";
import { FAELLE_SPEZIAL } from "./faelleSpezial";
import { FAELLE_SONDER } from "./faelleSonder";
import { FAELLE_RUFHILFE } from "./faelleRufhilfe";
import { gruppeVon, themaFaktoren } from "./themaAnteil";
import type { Vorlage } from "../sim/stufenKurven";
import { FAELLE_PAKET1 } from "./faellePaket1";
import { FAELLE_PAKET2 } from "./faellePaket2";
import { FAELLE_PAKET3 } from "./faellePaket3";
import { verbotZerlegen } from "./verbote";
import type { Antworten } from "./schema";
import { tageszeitPasst, type SzenarioVorlage } from "./szenario";
import type { Atmung, Bewusstsein, Sichtung } from "../sim/lage";
import type { PartnerGrund } from "../sim/partner";

/** Anleitungen, die der Calltaker geben kann */
export type AnleitungTyp =
  | "reanimation"
  | "fremdkoerper"
  | "seitenlage"
  | "oberkoerper_hoch"
  | "beine_hoch"
  | "druck_blutung"
  | "beruhigen"
  | "zucker"
  | "spray"
  | "geburt"
  | "nicht_bewegen"
  | "absichern"
  | "tuer";

/**
 * Notarzt-Bedarf: "nein", "immer" oder die höchste Sanitäter-Qualifikation, die noch einen NA braucht
 * (z. B. "NFS-NKV": RS bis NKV brauchen einen NA, ein NKI nicht). NKA zählt wie NFS (kein eigener Zugang).
 */
export type NaBedarf = "nein" | "immer" | "RS" | "NFS" | "NFS-NKA" | "NFS-NKV" | "NFS-NKI";
const NA_BEDARF: NaBedarf[] = ["nein", "immer", "RS", "NFS", "NFS-NKA", "NFS-NKV", "NFS-NKI"];

/**
 * Welche Kompetenz der Patient vor Ort braucht (Paul 12.11.2026, nach der Scope-of-Practice-Matrix für NÖ):
 * RS (Basismaßnahmen), NFS (Arzneimittelliste 1: z. B. Salbutamol, Methoxyfluran, Adrenalin i.m.), NKV (Venenzugang,
 * Liste 2: z. B. Esketamin, Glukose i.v., Urapidil, Infusion), NKI (Intubation), NA (alles für Sanitäter Gesperrte:
 * Opioide, Katecholamine, NIV, Kardioversion, Pacing …). NKA zählt wie NFS.
 */
export type Kompetenz = "RS" | "NFS" | "NKV" | "NKI" | "NA";
export const KOMPETENZEN: Kompetenz[] = ["RS", "NFS", "NKV", "NKI", "NA"];
export const kompetenzRang = (k: Kompetenz): number => KOMPETENZEN.indexOf(k);

/** alter Notarzt-Bedarf (höchste Qualifikation, die noch einen NA braucht) → benötigte Kompetenz */
export function brauchtAusNa(na: NaBedarf | undefined): Kompetenz {
  switch (na) {
    case "RS":
      return "NFS";
    case "NFS":
    case "NFS-NKA":
      return "NKV";
    case "NFS-NKV":
      return "NKI";
    case "NFS-NKI":
    case "immer":
      return "NA";
    default:
      return "RS";
  }
}

/** benötigte Kompetenz einer Variante bzw. eines Ereignisses (neues Feld „braucht“, sonst aus dem alten „na“) */
export function brauchtVon(x: { braucht?: Kompetenz; na?: NaBedarf }): Kompetenz {
  return x.braucht ?? brauchtAusNa(x.na);
}

/** Was sich ändert (Patient, Lagebild, Bedarf) */
export interface FallSetze {
  bw?: Bewusstsein;
  at?: Atmung;
  sichtung?: Sichtung;
  /** neues Lagebild für die Lagemeldung */
  lage?: string;
  /** dasselbe in Alltagssprache: was das Team jetzt sieht (Pilotenansicht, Platzhalter wie {Er} erlaubt) */
  bild?: string;
  /** veraltet (eigene Fälle älterer Versionen) – neu: braucht */
  na?: NaBedarf;
  braucht?: Kompetenz;
}

/** Ereignis auf der Zeitleiste (Minuten ab dem Notruf) */
export interface FallEreignis extends FallSetze {
  nachMin: [number, number];
  art?: "verschlechterung" | "besserung";
  /** Wahrscheinlichkeit, dass es eintritt (Standard 1) */
  chance?: number;
  /** mit dieser Anleitung am Telefon gilt diese Chance */
  mitAnleitung?: { typ: AnleitungTyp; chance: number };
  /** ohne Notarzt vor Ort gilt diese Chance */
  chanceOhneNa?: number;
  /** tritt erst ein, wenn ein Notarzt vor Ort ist (z. B. Reanimationsabbruch) */
  nurMitNa?: boolean;
  /** so meldet es der Anrufer (vor dem Eintreffen) – Platzhalter wie in den Fallgeschichten */
  text?: string;
  /** danach gilt diese Variante (Lagebild, Bedarf, Krankenhaus) */
  wechselZu?: string;
}

export interface FallVariante {
  id: string;
  /** Wahrscheinlichkeit beim Entstehen (Summe aller Varianten = 1; 0 = nur über wechselZu) */
  p: number;
  /** Antworten in dieser Variante (überschreiben fest) */
  fest?: Antworten;
  /** wahrer Zustand, wenn der Anrufer ihn nicht kennt (z. B. Tür versperrt) */
  wahr?: { bw?: Bewusstsein; at?: Atmung };
  /** Sichtung beim Eintreffen */
  sichtung: Sichtung;
  /** Lagebild für die Lagemeldung, z. B. „wach, stabil, EKG unauffällig“ */
  lage: string;
  /**
   * Was das Team beim Eintreffen sieht – ein Satz in Alltagssprache für die Pilotenansicht
   * (z. B. „{Er} sitzt blass und verschwitzt am Küchentisch und drückt sich die Hand auf die Brust“). Platzhalter wie {Er} erlaubt.
   */
  bild?: string;
  /** benötigte Kompetenz vor Ort (RS, NFS, NKV, NKI, NA) */
  braucht?: Kompetenz;
  /** Chance (0–1), dass die Maßnahmen dieser Stufe nicht reichen (z. B. Schmerztherapie) – dann braucht es einen NA */
  reichtNicht?: number;
  /** veraltet (eigene Fälle älterer Versionen) – neu: braucht */
  na?: NaBedarf;
  /** NA vor Ort fährt mit (Standard: rot oder NA-Bedarf → ja, gelb → oft, grün → nein) */
  naBegleitet?: boolean;
  /** Verschlechterung, solange der nötige NA fehlt (ab der Lagemeldung) */
  ohneNa?: { nachMin: number } & FallSetze;
  verlauf?: FallEreignis[];
  /** Feuerwehr, Polizei … (ersetzt die Regeln aus partner.ts) */
  partner?: PartnerGrund[];
  /** Transport ins Krankenhaus (Standard ja) */
  transport?: boolean;
  /** Transportverweigerung bei Einstellung „normal“ (nur wache, stabile Patienten) */
  revers?: number;
  /** Zuweisung: Symptom (ID aus zuweisung.json) – danach bucht der RTW */
  symptom?: string;
  /** Dringlichkeit: 10 stabil (grün), 20 dringend (gelb), 30 Schockraum/Intensiv (rot) */
  dringlichkeit?: 10 | 20 | 30;
  /** Verdachtsdiagnose aus klinik.json (ältere Fälle; ohne Symptom wird daraus das Symptom abgeleitet) */
  buchung: string;
  /** Patient verstorben (Tod stellt der NA fest) */
  tot?: boolean;
  /** Fehleinsatz: am Einsatzort kein Einsatzgrund – Text für den Funkspruch der Besatzung (z. B. Rufhilfe aus Versehen) */
  fehleinsatz?: string;
}

export interface FallVorlage extends SzenarioVorlage {
  /** Name zum Anzeigen (Fall-Editor) */
  name?: string;
  /** wie oft: 1 selten, 2 mittel, 3 häufig, 5 sehr häufig */
  haeufigkeit: number;
  /** eigene Gruppe für die Verteilung (sonst das Thema), z. B. „rufhilfe“ im Kapitel „Unklare Lage“ */
  gruppe?: string;
  varianten: FallVariante[];
  /**
   * Rufhilfe: was die externe Annahme unter „Was ist passiert?“ einträgt (Texte mit „[variante=A]“ nur für diese
   * Variante, alles mit „, “ verbunden). Ohne Text kommt der Fall bei externer Annahme gar nicht (z. B. rein versehentlich).
   */
  extern?: string[];
}

// ------------------------------------------------------------------ Katalog

export const FAELLE: FallVorlage[] = [
  // ---------------------------------------------------------------- 1 Fremdkörper Kleinkind
  {
    id: "fk_kleinkind",
    name: "Fremdkörper beim Kleinkind",
    thema: "ersticken",
    haeufigkeit: 1,
    alter: [1, 3],
    orte: ["wohnung", "haus"],
    stelle: ["[woran=essen] beim Essen am Tisch in der Küche", "[woran!=essen] im Wohnzimmer", "[woran!=essen] im Kinderzimmer"],
    anrufer: ["eltern"],
    hintergrund: ["p:husten", "p:kind_weint?"],
    anleitung: { fremdkoerper: ["klein", "[variante=A] kommt_raus"] },
    geschehen: [
      "[woran=suessigkeit] {P} hat {beim Spielen|beim Fernschauen|auf dem Sofa} ein Zuckerl gelutscht und sich plötzlich daran verschluckt.",
      "[woran=essen] {P} hat beim Essen eine ganze Weintraube in den Mund gesteckt und sich verschluckt.",
      "[woran=objekt] {P} hat beim Spielen einen kleinen Legostein in den Mund gesteckt und sich verschluckt.",
      "Seitdem hustet und würgt {er} heftig, beim Einatmen pfeift es.",
      "[variante=C] Jetzt hustet {er} nicht mehr, ist ganz blau und reagiert nicht.",
      "Du hast {ihm} schon {auf den Rücken geklopft|in den Mund geschaut}, aber es ist nichts herausgekommen.",
    ],
    hergang: [
      "[woran=suessigkeit] {P} hat sich an einem Zuckerl verschluckt, {er} hustet und kriegt so schlecht Luft!",
      "[woran=essen] {P} hat sich an einer Weintraube verschluckt, {er} hustet und würgt!",
      "[woran=objekt] {P} hat einen Legostein in den Mund gesteckt und sich verschluckt, {er} hustet!",
    ],
    seitMin: [1, 2],
    fest: { woran: ["suessigkeit", "essen", "objekt"], atemweg: "teilweise", bw: "ja", at: "abnorm", anzahl_patienten: "1", lungenerkrankung: "nein" },
    details: [
      "{Er} hustet kräftig, und beim Luftholen pfeift es.",
      "{Er} kann zwischendurch schreien, dann hustet {er} wieder.",
      "Rot ist {er} im Gesicht, blau nicht.",
      "{Er} ist sonst gesund, nimmt keine Medikamente.",
    ],
    verlauf: ["Wenn man dir Rückenschläge oder Kompressionen erklärt, machst du es sofort und sagst, was passiert."],
    varianten: [
      {
        id: "A",
        p: 0.6,
        sichtung: "gelb",
        lage: "Atemweg verlegt, hustet",
        bild: "Das Kind sitzt auf dem Schoß der Eltern, hustet und würgt kräftig und weint zwischendurch, das Gesicht ist rot.",
        braucht: "RS",
        verlauf: [{ nachMin: [1.5, 2.5], art: "besserung", at: "normal", sichtung: "gruen", lage: "wach, Fremdkörper ausgehustet, Atemweg frei, Sättigung 98", text: "Es ist draußen! {Er} hat es ausgespuckt, jetzt weint {er} nur noch." }],
        revers: 0.1,
        symptom: "ersticken_durch_fremdkoerper", dringlichkeit: 20, buchung: "bu_internistischer_kindernotfall",
      },
      {
        id: "B",
        p: 0.3,
        sichtung: "gelb",
        lage: "wach, Stridor, Fremdkörper vermutlich noch in den Atemwegen, Sättigung 90",
        bild: "Das Kind sitzt verängstigt auf dem Schoß, bei jedem Atemzug pfeift es hörbar, es wirkt angestrengt und hustet immer wieder.",
        braucht: "NA",
        naBegleitet: true,
        ohneNa: { nachMin: 15, at: "abnorm", sichtung: "rot", lage: "Fremdkörper vermutlich im Atemweg, zunehmend erschöpft, Sättigung fällt auf 84", braucht: "NA" },
        symptom: "ersticken_durch_fremdkoerper", dringlichkeit: 20, buchung: "bu_starkes_nasenbluten_fremdkoerper_hno",
      },
      {
        id: "C",
        p: 0.1,
        sichtung: "rot",
        lage: "bewusstlos, Atemwege komplett verlegt",
        bild: "Das Kind liegt schlaff und bläulich am Boden, es rührt sich nicht, die Eltern schreien verzweifelt.",
        braucht: "NA",
        verlauf: [
          { nachMin: [3, 4], art: "verschlechterung", bw: "nein", at: "keine", sichtung: "rot", text: "{Er} hustet nicht mehr, {er} wird ganz blau und schlaff, bitte!" },
          {
            nachMin: [4.5, 5.5],
            art: "besserung",
            chance: 0.15,
            mitAnleitung: { typ: "fremdkoerper", chance: 0.5 },
            bw: "ja",
            at: "abnorm",
            sichtung: "gelb",
            text: "Da ist was rausgekommen! {Er} atmet wieder, {er} weint!",
            wechselZu: "B",
          },
        ],
        symptom: "ersticken_durch_fremdkoerper", dringlichkeit: 30, buchung: "bu_kritisch_krankes_kind",
      },
    ],
  },

  // ---------------------------------------------------------------- 2 Brustschmerz
  {
    id: "brustschmerz",
    name: "Brustschmerz",
    thema: "brustschmerz",
    haeufigkeit: 5,
    alter: [50, 85],
    orte: ["wohnung", "haus", "garten", "arbeit"],
    stelle: ["[ort=wohnung|haus] im Wohnzimmer", "[ort=wohnung|haus] in der Küche", "[ort=garten] im Garten auf der Bank", "[ort=arbeit] im Büro"],
    anrufer: ["partner", "selbst", "kollege", "kind"],
    hintergrund: [],
    geschehen: [
      "[ort=wohnung|haus] {P} ist {beim Fernsehen|beim Zeitunglesen|nach dem Essen} gesessen, da haben auf einmal Schmerzen in der Brust angefangen.",
      "[ort=garten] {P} hat sich nach der Gartenarbeit auf die Bank gesetzt, da haben auf einmal Schmerzen in der Brust angefangen.",
      "[ort=arbeit] {P} ist am Schreibtisch gesessen, da haben auf einmal Schmerzen in der Brust angefangen.",
      "[variante=0] Es sticht, vor allem beim tiefen Einatmen und wenn {er} sich dreht.",
      "[variante=0] {Er} ist seit ein paar Tagen verkühlt und hustet.",
      "[variante!=0] Es drückt wie ein Stein auf der Brust und zieht in den linken Arm und in den Kiefer.",
      "[variante!=0] {Er} ist auf einmal ganz blass geworden und schwitzt stark.",
      "{Er} hat zuerst gemeint, das geht von selbst weg, und hat darum gewartet.",
    ],
    hergang: [
      "[variante=0] {P} hat seit einer halben Stunde Schmerzen in der Brust, es sticht, wenn {er} tief einatmet.",
      "[variante!=0] {P} hat seit einer halben Stunde ganz starke Schmerzen in der Brust, es drückt wie ein Stein und zieht in den linken Arm, und {er} schwitzt total.",
    ],
    hergangIch: [
      "[variante=0] Ich hab seit einer halben Stunde Schmerzen in der Brust, es sticht beim Einatmen.",
      "[variante!=0] Ich hab so starke Schmerzen in der Brust, es drückt wie ein Stein, und ich schwitz total.",
    ],
    seitMin: [20, 40],
    fest: { herz_vg: ["nein", "nein", "ja"], kokain: "nein", drogen_12h: "medikamente", bw: "ja", at: "normal", sprachschw: "nein", anzahl_patienten: "1" },
    details: [
      "[variante=0] {Er} schwitzt nicht, die Farbe ist normal.",
      "[variante=0] Schlecht ist {ihm} nicht.",
      "[variante!=0] {Er} ist ganz blass und nass geschwitzt.",
      "[variante!=0] Schlecht ist {ihm} auch.",
      "Es hat in Ruhe angefangen, {er} ist einfach dagesessen.",
    ],
    vorerkrankungen: ["hoher Blutdruck", "Diabetes"],
    varianten: [
      {
        id: "0",
        p: 0.4,
        fest: { hautfarbe: "nein", kaltschweiss: "nein" },
        sichtung: "gelb",
        lage: "wach, stabil, Brustschmerz atemabhängig, EKG unauffällig",
        bild: "{Er} sitzt in normaler Gesichtsfarbe da, hält sich die Seite und verzieht beim tiefen Einatmen und Husten das Gesicht.",
        braucht: "RS",
        naBegleitet: false,
        revers: 0.05,
        symptom: "thoraxschmerz_nicht_traumatisch", dringlichkeit: 20, buchung: "bu_acs_ohne_st_hebung_unklarer_thoraxschmer",
      },
      {
        id: "A",
        p: 0.35,
        fest: { hautfarbe: "ja", kaltschweiss: "ja" },
        sichtung: "rot",
        lage: "Brustschmerz seit 30 Minuten, kaltschweißig und blass, im EKG Hebungen",
        bild: "{Er} sitzt blass und verschwitzt da, drückt sich die Hand auf die Brust und hat sichtlich Angst.",
        braucht: "NA",
        symptom: "st_hebungsinfarkt_oder_stemi_aequivalent", dringlichkeit: 30, buchung: "bu_stemi",
      },
      {
        id: "B",
        p: 0.15,
        fest: { hautfarbe: "ja", kaltschweiss: "ja" },
        sichtung: "rot",
        lage: "Brustschmerz, kaltschweißig, im EKG Hebungen",
        bild: "{Er} sitzt grau und nass geschwitzt im Sessel, presst die Hand auf die Brust und sagt, es drückt wie ein Stein.",
        braucht: "NA",
        verlauf: [{ nachMin: [10, 20], art: "verschlechterung", bw: "getruebt", at: "abnorm", sichtung: "rot", lage: "Blutdruck 85 zu 50, Puls 40, im EKG Hebungen", text: "{Er} wird ganz grau und ist so komisch weg, {er} redet kaum noch!" }],
        symptom: "st_hebungsinfarkt_oder_stemi_aequivalent", dringlichkeit: 30, buchung: "bu_stemi",
      },
      {
        id: "C",
        p: 0.1,
        fest: { hautfarbe: "ja", kaltschweiss: "ja" },
        sichtung: "rot",
        lage: "Brustschmerz, kaltschweißig und blass, im EKG Hebungen",
        bild: "{Er} sitzt aschfahl und schweißnass da, hält sich die Brust und wirkt so, als könnte {er} jeden Moment umkippen.",
        braucht: "NA",
        verlauf: [
          { nachMin: [6, 10], art: "verschlechterung", bw: "nein", at: "agonal", sichtung: "rot", text: "{Er} ist umgefallen, {er} antwortet nicht mehr, {er} macht so komische Atemzüge!" },
          { nachMin: [11, 14], art: "besserung", chance: 0.1, mitAnleitung: { typ: "reanimation", chance: 0.4 }, bw: "nein", at: "normal", sichtung: "rot", lage: "nach Reanimation Kreislauf wieder da, bewusstlos, atmet", text: "Das Gerät hat geschockt … {er} atmet wieder!", wechselZu: "C_rosc" },
        ],
        symptom: "reanimation_stemi", dringlichkeit: 30, buchung: "bu_reanimation_mit_rosc",
      },
      { id: "C_rosc", p: 0, sichtung: "rot", lage: "nach Reanimation Kreislauf wieder da, im EKG Hebungen, bewusstlos, atmet", bild: "{Er} liegt nach der Wiederbelebung am Boden, atmet wieder von selbst, reagiert aber nicht, ringsum liegen Geräte und Verpackungen.", braucht: "NA", symptom: "reanimation_stemi", dringlichkeit: 30, buchung: "bu_reanimation_mit_rosc" },
    ],
  },

  // ---------------------------------------------------------------- 3 Schlaganfall
  {
    id: "insult",
    name: "Schlaganfall",
    thema: "schlaganfall",
    haeufigkeit: 3,
    alter: [60, 92],
    orte: ["wohnung", "haus", "geschaeft"],
    stelle: ["[ort=wohnung|haus] im Wohnzimmer im Sessel", "[ort=wohnung|haus] in der Küche", "[ort=geschaeft] bei der Kassa"],
    anrufer: ["kind", "partner", "verkauf"],
    hintergrund: [],
    geschehen: [
      "[wissen=nah] Kurz vorher war noch alles normal, da habt ihr noch geredet.",
      "[wissen=nah] Dann ist {P} auf einmal komisch geworden: {er} redet ganz verwaschen, man versteht {ihn} kaum.",
      "[wissen!=nah] {P} wollte an der Kassa zahlen, auf einmal ist {ihm} das Geldtaschl aus der Hand gefallen und {er} redet ganz verwaschen.",
      "[wissen!=nah] Wie lange {er} das schon hat, weißt du nicht – du kennst {ihn} nur vom Sehen als Kunden.",
      "Der Mund hängt auf der {rechten|linken} Seite runter, den Arm auf derselben Seite kann {er} kaum heben.",
    ],
    hergang: [
      "{P} ist auf einmal so komisch, {er} redet ganz verwaschen und der Mund hängt {rechts|links} runter!",
      "{P} ist auf einmal ganz komisch, {er} kann nicht mehr richtig reden!",
      "{P} kann den {rechten|linken} Arm nicht mehr heben und redet so komisch!",
    ],
    seitMin: [30, 60],
    fest: {
      sprachstoerung: "ja",
      schwaeche: "ja",
      laehmung: "ja",
      gleichgewicht: "nein",
      sehen: "nein",
      kopfschmerz: "nein",
      vg_schlaganfall: "nein",
      vg_tia: "nein",
      fast_gesicht: "ja",
      fast_arm: "ja",
      fast_sprache: "ja",
      seit: "unter",
      bw: "ja",
      at: "normal",
      anzahl_patienten: "1",
    },
    details: [
      "{Er} versteht, was man sagt, aber man versteht {ihn} kaum.",
      "Den {rechten|linken} Arm kann {er} nicht richtig heben.",
      "Gestürzt ist {er} nicht.",
      "Atmen tut {er} normal.",
    ],
    vorerkrankungen: ["!Vorhofflimmern", "hoher Blutdruck"],
    verlauf: ["Wenn man dich bittet, {ihn} lächeln oder die Arme heben zu lassen, machst du es und sagst, was du siehst."],
    varianten: [
      {
        id: "A",
        p: 0.9,
        sichtung: "gelb",
        lage: "wach, Halbseitenzeichen und Sprachstörung, Beginn vor einer Stunde, Zucker normal, Transport mit Sondersignal zur Stroke Unit",
        bild: "{Er} sitzt wach da, ein Mundwinkel hängt herunter, ein Arm liegt kraftlos im Schoß und {er} redet verwaschen.",
        braucht: "RS",
        naBegleitet: false,
        symptom: "schlaganfall_apss_1_3", dringlichkeit: 20, buchung: "bu_schlaganfall",
      },
      {
        id: "B",
        p: 0.1,
        sichtung: "gelb",
        lage: "wach, Halbseitenzeichen und Sprachstörung",
        bild: "{Er} sitzt wach, aber etwas verlangsamt da, der Mund hängt schief, ein Arm ist schlaff und man versteht {ihn} kaum.",
        braucht: "RS",
        verlauf: [{ nachMin: [8, 15], art: "verschlechterung", bw: "getruebt", at: "abnorm", sichtung: "rot", lage: "eingetrübt, schnarchende Atmung, Halbseitenzeichen", braucht: "NA", text: "Jetzt ist {er} ganz schläfrig, {er} reagiert kaum noch." }],
        symptom: "schlaganfall_apss_4_9", dringlichkeit: 20, buchung: "bu_schlaganfall_mit_v_a_grossen_gefaessvers",
      },
    ],
  },

  // ---------------------------------------------------------------- 4 Sturz, Hüfte
  {
    id: "sturz_huefte",
    name: "Sturz mit Hüftverletzung",
    thema: "sturz",
    haeufigkeit: 6,
    alter: [75, 95],
    geschlecht: "w",
    orte: ["wohnung"],
    stelle: ["im Bad", "am Gang vor dem Bad", "im Schlafzimmer"],
    umgebung: ["{3. Stock, das Stiegenhaus ist eng und der Lift winzig|2. Stock, enges Stiegenhaus, kein Lift}", "Tür {4|7|11}"],
    anrufer: ["nachbar", "kind", "selbst"],
    hintergrund: ["p:stoehnen?"],
    geschehen: [
      "{P} ist {auf dem Weg ins Bad|beim Aufstehen vom Sessel|beim Aufhängen der Wäsche} ausgerutscht und auf die {rechte|linke} Seite gefallen.",
      "Seitdem liegt {er} am Boden und kommt nicht mehr auf, die Hüfte tut weh.",
      "[selbst=ja] Du hast dich mit Mühe bis zum Telefon geschoben.",
      "[anrufer_typ=nachbar] Du hast {ihn} durch die Wand rufen gehört und mit dem Reserveschlüssel aufgesperrt.",
      "[anrufer_typ=kind] Du wolltest nur kurz vorbeischauen und hast {ihn} am Boden gefunden.",
      "[variante=B] {Er} zittert vor Kälte, die Lippen sind ganz trocken – getrunken hat {er} seit dem Sturz nichts.",
    ],
    hergang: ["{P} ist gestürzt, {er} liegt am Boden und kommt nicht mehr auf.", "{P} ist hingefallen und kann nicht mehr aufstehen, die Hüfte tut {ihm} so weh.", "{P} ist gestürzt und liegt am Boden, {er} kommt allein nicht mehr hoch."],
    hergangIch: ["Ich bin gestürzt und komm nicht mehr auf, die Hüfte tut so weh."],
    seitMin: [60, 150],
    fest: {
      hoehe: "boden",
      verletzt: "ja",
      region: "rumpf",
      blutung_stark: "nein",
      fehlstellung: "ja",
      aelter6h: "nein",
      ohnmacht: "nein",
      umstand: "boden_2",
      schwer_pat: "nein",
      blutverduenner: "ja",
      bw: "ja",
      at: "normal",
      anzahl_patienten: "1",
    },
    details: [
      "Die {rechte|linke} Hüfte tut {ihm} weh, das Bein liegt so komisch nach außen gedreht.",
      "Am Kopf hat {er} sich nicht angeschlagen.",
      "{Er} redet ganz normal.",
      "{Er} friert ein bisschen und hat Durst.",
    ],
    vorerkrankungen: ["!Osteoporose", "Herzschwäche"],
    verlauf: ["[selbst=ja] Du bist alt, ein bisschen schwerhörig und sprichst langsam."],
    varianten: [
      {
        id: "A",
        p: 0.7,
        sichtung: "gelb",
        lage: "wach, Verdacht auf Schenkelhalsbruch, liegt seit zwei Stunden",
        bild: "{Er} liegt wach am Boden, kann nicht aufstehen, ein Bein ist nach außen gedreht und jede Bewegung tut sichtlich weh.",
        braucht: "NFS", reichtNicht: 0.25,
        naBegleitet: false,
        partner: [{ art: "fw", grund: "Tragehilfe, enges Stiegenhaus", blockiert: true }],
        symptom: "schenkelhalsfraktur", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung",
      },
      {
        id: "B",
        p: 0.3,
        fest: { umstand: "boden_3" },
        sichtung: "gelb",
        lage: "wach, Verdacht auf Schenkelhalsbruch, ausgekühlt und ausgetrocknet",
        bild: "{Er} liegt zitternd und blass am Boden, die Lippen sind trocken, ein Bein ist nach außen gedreht und {er} jammert vor Schmerzen.",
        braucht: "NKV", reichtNicht: 0.2,
        naBegleitet: false,
        partner: [{ art: "fw", grund: "Tragehilfe, enges Stiegenhaus", blockiert: true }],
        symptom: "schenkelhalsfraktur", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung",
      },
    ],
  },

  // ---------------------------------------------------------------- 5 Kreislaufstillstand
  {
    id: "kreislaufstillstand",
    name: "Kreislaufstillstand",
    thema: "stillstand",
    haeufigkeit: 1.5,
    alter: [45, 85],
    geschlecht: "m",
    orte: ["geschaeft", "wohnung", "sport"],
    stelle: ["[ort=geschaeft] an der Kassa", "[ort=wohnung] im Wohnzimmer", "[ort=sport] am Spielfeldrand"],
    anrufer: ["passant", "verkauf", "partner", "trainer"],
    hintergrund: ["[ort=geschaeft|sport] stimmen?"],
    anleitung: { reanimation: ["[anrufer_typ=passant] angst"] },
    geschehen: [
      "[ort=geschaeft] {P} ist an der Kassa gestanden und auf einmal zusammengesackt.",
      "[ort=wohnung] {P} ist {beim Fernsehen|nach dem Essen} auf einmal vom Sessel gekippt.",
      "[ort=sport] {P} ist {beim Zuschauen|nach dem Spiel|beim Reden mit den anderen} am Spielfeldrand einfach umgefallen.",
      "Vorher hat {er} nichts gesagt.",
      "Seitdem reagiert {er} nicht mehr, auch nicht aufs Rütteln.",
    ],
    hergang: ["[wissen!=nah|bekannt] Da ist ein Mann umgefallen, {er} rührt sich nicht!", "{P} ist umgefallen, {er} reagiert nicht mehr!"],
    seitMin: [1, 2],
    fest: { tod: "nein", ursache_9: "keine", beobachtet: "ja", bw: "nein", at: "agonal", anzahl_patienten: "1" },
    details: [
      "{Er} reagiert gar nicht, auch nicht aufs Schütteln.",
      "{Er} macht so komische Geräusche, so ein Schnarchen, ganz selten.",
      "{Er} wird ganz grau im Gesicht.",
      "[ort=geschaeft|sport] Da hängt so ein Gerät an der Wand, mit einem Herz drauf (sagst du nur, wenn nach einem Defi gefragt wird).",
      "[ort=wohnung] Einen Defi habt ihr daheim keinen.",
      "[ort=sport] Am Kopf blutet {er} ein bisschen vom Hinfallen.",
    ],
    verlauf: ["Du willst helfen. Wenn man dir die Herzdruckmassage erklärt, machst du sie und zählst laut mit."],
    varianten: [
      {
        id: "rea",
        p: 1,
        sichtung: "rot",
        lage: "Kreislaufstillstand, Reanimation läuft",
        bild: "{Er} liegt reglos und grau am Boden, Helfer drücken abwechselnd auf {seinen} Brustkorb.",
        braucht: "NA",
        verlauf: [
          { nachMin: [3.5, 5], art: "besserung", chance: 0.05, mitAnleitung: { typ: "reanimation", chance: 0.35 }, bw: "nein", at: "normal", sichtung: "rot", text: "Moment … {er} hustet … {er} atmet wieder! Richtig atmen tut {er}, aber wach ist {er} nicht!", wechselZu: "rosc" },
          { nachMin: [22, 30], art: "besserung", chance: 0.3, chanceOhneNa: 0.15, bw: "nein", at: "normal", sichtung: "rot", lage: "nach Reanimation Kreislauf wieder da, bewusstlos, beatmet", wechselZu: "rosc" },
          { nachMin: [32, 42], art: "verschlechterung", nurMitNa: true, at: "keine", bw: "nein", sichtung: "rot", lage: "Reanimation erfolglos beendet, Patient verstorben", wechselZu: "tot" },
        ],
        symptom: "reanimation_medizinische_ursache", dringlichkeit: 30, buchung: "bu_laufende_reanimation_ecpr",
      },
      { id: "rosc", p: 0, sichtung: "rot", lage: "nach Reanimation Kreislauf wieder da, bewusstlos, atmet", bild: "{Er} liegt nach der Wiederbelebung am Boden, atmet wieder, reagiert aber nicht, das Team ist rundherum beschäftigt.", braucht: "NA", naBegleitet: true, symptom: "reanimation_medizinische_ursache", dringlichkeit: 30, buchung: "bu_reanimation_mit_rosc" },
      {
        id: "tot",
        p: 0,
        sichtung: "rot",
        lage: "Reanimation erfolglos beendet, Patient verstorben, Todesfeststellung durch den Notarzt",
        bild: "{Er} liegt leblos am Boden, die Wiederbelebung ist beendet, {er} wird zugedeckt und die Angehörigen werden betreut.",
        braucht: "NA",
        naBegleitet: false,
        transport: false,
        tot: true,
        partner: [{ art: "pol", grund: "unklare Todesursache" }],
        symptom: "reanimation_medizinische_ursache", dringlichkeit: 30, buchung: "bu_laufende_reanimation_ecpr",
      },
    ],
  },

  // ---------------------------------------------------------------- 6 Verkehrsunfall, eingeklemmt
  {
    id: "vu_eingeklemmt",
    name: "Verkehrsunfall, eingeklemmt",
    thema: "verkehrsunfall",
    haeufigkeit: 2,
    alter: [18, 60],
    geschlecht: "m",
    orte: ["landstrasse"],
    stelle: ["auf der Landstraße nach dem Ortsende, bei einer Kurve"],
    wo: ["auf der Landstraße kurz nach {ort}, bei einer Kurve"],
    anrufer: ["lenker", "passant"],
    hintergrund: ["warnblinker", "p:stoehnen"],
    geschehen: [
      "[anrufer_typ=lenker] Das Auto vor dir ist in der Kurve von der Straße abgekommen und frontal gegen einen Baum gefahren.",
      "[anrufer_typ!=lenker] Du hast einen lauten Krach gehört und bist hingelaufen: ein Auto steht frontal an einem Baum.",
      "Der Fahrer sitzt noch drin, die Fahrertür klemmt und geht nicht auf.",
      "Es ist nur das eine Auto, und nur der Fahrer ist drin.",
    ],
    hergang: ["Da ist ein Auto gegen einen Baum gefahren, der Fahrer sitzt noch drin, die Tür geht nicht auf!", "Ein Unfall! Ein Auto ist gegen einen Baum, der Mann kommt nicht raus!", "Da hat's grad gekracht, ein Auto ist frontal an einem Baum, der Fahrer steckt fest!"],
    seitMin: [2, 5],
    fest: {
      verletzte: "ja",
      grossunfall: "nein",
      mechanismus: "nein",
      hohe_geschw: "ja",
      gefahrgut: "nein",
      eingeklemmt: "ja",
      blutung_stark: "nein",
      andere_gefahren: "nein",
      gering: "nein",
      anrufer_selbst: "nein",
      anzahl: "1",
      anzahl_patienten: "1",
      bw: "ja",
      at: "abnorm",
    },
    details: [
      "Nur das eine Auto, nur er drin.",
      "Er stöhnt und fragt immer wieder, was passiert ist – dazwischen schnappt er nach Luft.",
      "Er atmet schnell und sagt, es tut weh beim Luftholen.",
      "Seine Beine stecken im Fußraum fest.",
      "Am Kopf hat er eine kleine Platzwunde, die blutet ein bisschen.",
      "Vorne dampft es raus, brennen tut nichts.",
      "Das Auto steht halb auf der Straße, es ist ziemlich dunkel.",
      "Der Airbag ist aufgegangen, angeschnallt war er.",
    ],
    verlauf: ["Wenn man dir sagt, du sollst die Stelle absichern, machst du das."],
    varianten: [
      {
        id: "A",
        p: 0.65,
        sichtung: "rot",
        lage: "Pkw gegen Baum, eine Person eingeklemmt, wach, Thoraxtrauma und Beinverletzung",
        bild: "{Er} sitzt eingeklemmt im zerdrückten Auto, stöhnt, atmet schnell und hält sich die Brust, die Beine stecken im Fußraum fest.",
        braucht: "NA",
        naBegleitet: true,
        partner: [
          { art: "fw", grund: "Person eingeklemmt", blockiert: true },
          { art: "pol", grund: "Unfallaufnahme und Absicherung" },
        ],
        symptom: "thoraxverletzung_stumpf", dringlichkeit: 30, buchung: "bu_schweres_thoraxtrauma",
      },
      {
        id: "B",
        p: 0.35,
        sichtung: "rot",
        lage: "Pkw gegen Baum, eine Person eingeklemmt, wach, Thoraxtrauma",
        bild: "{Er} sitzt blass und eingeklemmt im zerdrückten Auto, schnappt nach Luft und fragt immer wieder, was passiert ist.",
        braucht: "NA",
        verlauf: [{ nachMin: [8, 12], art: "verschlechterung", bw: "getruebt", at: "abnorm", sichtung: "rot", lage: "eingeklemmt, eingetrübt, Schockzeichen, Blutdruck 85 zu 55, Puls 130", braucht: "NA", text: "Er redet nicht mehr mit mir, er ist so weggetreten." }],
        partner: [
          { art: "fw", grund: "Person eingeklemmt", blockiert: true },
          { art: "pol", grund: "Unfallaufnahme und Absicherung" },
        ],
        symptom: "polytrauma_ohne_sht", dringlichkeit: 30, buchung: "bu_polytrauma",
      },
    ],
  },

  // ---------------------------------------------------------------- 7 Unterzucker
  {
    id: "hypoglykaemie",
    name: "Unterzucker",
    thema: "zucker",
    haeufigkeit: 2,
    alter: [25, 80],
    orte: ["wohnung", "haus", "arbeit"],
    stelle: ["[ort=wohnung|haus] im Wohnzimmer", "[ort=wohnung|haus] in der Küche", "[ort=arbeit] im Büro"],
    anrufer: ["partner", "kollege"],
    hintergrund: [],
    anleitung: { zucker: ["[ort=arbeit] nichts_suesses"] },
    geschehen: [
      "[wissen=nah|bekannt] {P} ist zuckerkrank und spritzt Insulin.",
      "[anrufer_typ=partner] {Er} war vorhin Rad fahren und hat danach kaum was gegessen.",
      "[anrufer_typ=kollege] {Er} hat heute das Essen ausgelassen, weil so viel los war.",
      "Vor ein paar Minuten ist {er} komisch geworden: verwirrt, verschwitzt und zittrig.",
    ],
    hergang: ["{P} ist Diabetiker{in}, {er} ist total verwirrt und schwitzt, ich glaub, {er} ist unterzuckert.", "{P} ist auf einmal ganz komisch, total durcheinander und klatschnass geschwitzt – {er} hat Zucker.", "{P} redet auf einmal wirres Zeug und schwitzt so, {er} ist zuckerkrank."],
    seitMin: [5, 20],
    fest: { verhalten: "ja", gewalttaetig: "nein", diabetiker: "ja", bw: "getruebt", at: "normal", anzahl_patienten: "1" },
    extra: { kaltschweiss: "ja", hautfarbe: "ja" },
    details: [
      "{Er} redet wirres Zeug und weiß nicht, wo {er} ist.",
      "{Er} ist klatschnass geschwitzt und zittert.",
      "[anrufer_typ=partner] Du hast gemessen, 38 steht auf dem Gerät.",
      "[anrufer_typ=kollege] {Er} hat ein Messgerät in der Tasche, aber du weißt nicht, wie das geht.",
      "Du hast {ihm} Saft hingestellt, aber von selbst trinkt {er} nichts – hält man {ihm} das Glas hin, nimmt {er} vielleicht ein paar Schlucke.",
      "[anrufer_typ=partner] Ihr habt so ein Notfallset, aber du weißt nicht, wie das geht.",
    ],
    vorerkrankungen: ["!Diabetes, spritzt Insulin"],
    verlauf: ["Wenn man dir sagt, du sollst Zucker oder Saft geben, versuchst du es."],
    varianten: [
      {
        id: "A",
        p: 0.75,
        sichtung: "gelb",
        lage: "Hypoglykämie, Blutzucker 36, verwirrt",
        bild: "{Er} sitzt verwirrt und klatschnass geschwitzt da, zittert und redet wirres Zeug.",
        braucht: "NKV",
        verlauf: [
          { nachMin: [6, 12], art: "besserung", chance: 0, mitAnleitung: { typ: "zucker", chance: 0.4 }, bw: "ja", sichtung: "gruen", lage: "nach Zucker zum Trinken wieder wach und orientiert, Blutzucker 90", braucht: "RS", text: "Jetzt hat {er} Saft getrunken, {er} wird wieder normal!" },
        ],
        revers: 0.15,
        symptom: "blutzuckerentgleisung", dringlichkeit: 20, buchung: "bu_blutzuckerentgleisung",
      },
      {
        id: "B",
        p: 0.25,
        sichtung: "gelb",
        lage: "Hypoglykämie, verwirrt",
        bild: "{Er} ist zittrig und schweißnass, redet durcheinander, reagiert immer langsamer und erkennt die Leute um sich kaum.",
        braucht: "NKV",
        verlauf: [{ nachMin: [5, 10], art: "verschlechterung", bw: "nein", sichtung: "rot", lage: "bewusstlos, krampft, Blutzucker 28", text: "{Er} reagiert gar nicht mehr, und jetzt zuckt {er}!" }],
        symptom: "blutzuckerentgleisung", dringlichkeit: 20, buchung: "bu_blutzuckerentgleisung",
      },
    ],
  },

  // ---------------------------------------------------------------- 8 Asthma
  {
    id: "asthma",
    name: "Asthmaanfall",
    thema: "atemnot",
    haeufigkeit: 1.5,
    alter: [12, 25],
    orte: ["wohnung", "schule", "sport"],
    stelle: ["[ort=wohnung] im Kinderzimmer", "[ort=wohnung] im Wohnzimmer", "[ort=schule] im Klassenzimmer", "[ort=schule] am Gang vor dem Turnsaal", "[ort=sport] in der Garderobe", "[ort=sport] am Spielfeldrand"],
    anrufer: ["selbst", "eltern", "lehrer", "begleiter"],
    hintergrund: ["p:husten?"],
    geschehen: [
      "{P} hat seit der Kindheit Asthma.",
      "[ort=schule] Es hat im Turnunterricht angefangen.",
      "[ort=sport] Es hat beim Training angefangen.",
      "[ort=wohnung] Es hat daheim angefangen, {er} ist seit ein paar Tagen verkühlt.",
      "{Er} hat in den letzten 20 Minuten mehrmals das Spray genommen, aber es hilft kaum.",
      "Es wird nicht besser, {er} kriegt immer schlechter Luft.",
    ],
    hergang: ["{P} kriegt keine Luft, {er} hat Asthma und das Spray hilft nicht!", "{P} hat einen Asthmaanfall, es wird immer schlimmer!", "{P} kriegt ganz schlecht Luft, das Spray hat nichts gebracht!"],
    hergangIch: ["Ich … krieg keine Luft … Asthma … das Spray hilft nicht."],
    seitMin: [15, 30],
    fest: { lungenerkrankung: "asthma", tracheostoma: "nein", sprachschw: "ja", hautfarbe: "nein", kaltschweiss: "nein", bw: "ja", at: "abnorm", anzahl_patienten: "1" },
    details: [
      "{Er} hat seitdem schon ein paar Mal das Spray genommen, hilft kaum.",
      "[wissen=nah] {Er} ist verkühlt und war gestern bei jemandem mit Katze.",
      "Es pfeift beim Atmen, {er} kann nur zwei, drei Wörter am Stück sagen.",
      "Asthma hat {er} seit der Kindheit.",
    ],
    verlauf: ["[selbst=ja] Du kannst nur in kurzen Satzfetzen sprechen, mit Pausen zum Luftholen."],
    varianten: [
      {
        id: "A",
        p: 0.75,
        sichtung: "gelb",
        lage: "schwerer Asthmaanfall, Sättigung 89, Spray ohne Wirkung",
        bild: "{Er} sitzt vornübergebeugt und stützt sich mit den Armen ab, beim Atmen pfeift es laut, {er} bringt nur einzelne Wörter heraus.",
        braucht: "NFS", reichtNicht: 0.3,
        ohneNa: { nachMin: 15, sichtung: "rot", lage: "Asthmaanfall, zunehmend erschöpft, Sättigung 84", braucht: "NA" },
        symptom: "atemnot", dringlichkeit: 20, buchung: "bu_pneumonie_atemnot_copd",
      },
      {
        id: "B",
        p: 0.25,
        sichtung: "gelb",
        lage: "schwerer Asthmaanfall, Sättigung 88",
        bild: "{Er} sitzt aufrecht und kämpft um jeden Atemzug, es pfeift laut, {er} wirkt erschöpft und spricht kaum noch.",
        braucht: "NFS", reichtNicht: 0.3,
        verlauf: [{ nachMin: [6, 10], art: "verschlechterung", mitAnleitung: { typ: "oberkoerper_hoch", chance: 0.7 }, bw: "getruebt", sichtung: "rot", lage: "Asthmaanfall, erschöpft, kaum Atemgeräusch, Sättigung 82", braucht: "NA", text: "(nur noch Keuchen und Pfeifen am Telefon)" }],
        symptom: "atemnot", dringlichkeit: 20, buchung: "bu_pneumonie_atemnot_copd",
      },
    ],
  },

  // ---------------------------------------------------------------- 9 Geburt
  {
    id: "geburt",
    name: "Geburt",
    thema: "schwangerschaft",
    haeufigkeit: 1,
    alter: [22, 40],
    geschlecht: "w",
    orte: ["wohnung", "haus"],
    stelle: ["im Schlafzimmer", "im Wohnzimmer", "im Bad"],
    anrufer: ["partner", "selbst"],
    hintergrund: ["p:stoehnen", "p:schreien?"],
    anleitung: { geburt: ["[variante=B] kopf_sichtbar", "[variante=C] schreit_nicht"] },
    geschehen: [
      "Es ist das zweite Kind, der Termin wäre nächste Woche.",
      "Die Wehen kommen jetzt alle zwei Minuten und sind sehr stark.",
      "Die Fruchtblase ist vorhin geplatzt, das Fruchtwasser war klar.",
      "Ihr wolltet gerade ins Spital fahren, aber sie sagt, sie muss schon pressen.",
    ],
    hergang: ["{P} kriegt das Baby, die Wehen kommen ganz schnell, wir schaffen es nicht mehr ins Spital!", "Das Baby kommt! Die Wehen sind schon ganz knapp hintereinander!", "{P} hat Wehen, alle paar Minuten, und die Fruchtblase ist geplatzt!"],
    hergangIch: ["Ich krieg das Baby, die Wehen kommen alle zwei Minuten, ich schaff es nicht mehr ins Spital!"],
    seitMin: [30, 60],
    fest: { ssw: 39, mehrlinge: "nein", situation: "unmittelbar", kompl_baby: "nein", kompl_mutter: "nein", blutung_stark: "nein", komplikationen: "nein", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: [
      "Beim ersten Kind ist es auch schnell gegangen.",
      "Ein bisschen Blut, nicht viel.",
      "Bei den Kontrollen war alles normal.",
    ],
    verlauf: ["Wenn man dir die Geburt erklärt, machst du mit."],
    varianten: [
      {
        id: "A",
        p: 0.75,
        sichtung: "gelb",
        lage: "Geburt läuft",
        bild: "{Er} liegt mit starken Wehen im Zimmer, stöhnt und presst, der Partner ist aufgeregt und hält Handtücher bereit.",
        braucht: "RS",
        naBegleitet: false,
        verlauf: [{ nachMin: [4, 6], lage: "Geburt vor Eintreffen, Kind wohlauf, Mutter stabil, Nachgeburt ausständig", text: "Da ist der Kopf! … Es ist da, es schreit!" }],
        symptom: "drohende_geburt_ueber_ssw_37", dringlichkeit: 20, buchung: "bu_geburt_wehen",
      },
      { id: "B", p: 0.15, sichtung: "gelb", lage: "Geburt läuft, Kopf sichtbar", bild: "{Er} liegt in den Wehen und presst, das Köpfchen des Babys ist schon zu sehen.", braucht: "NFS", symptom: "drohende_geburt_ueber_ssw_37", dringlichkeit: 20, buchung: "bu_geburt_wehen" },
      {
        id: "C",
        p: 0.1,
        sichtung: "gelb",
        lage: "Geburt läuft",
        bild: "{Er} liegt in kräftigen Wehen und presst, das Baby ist kurz vor der Geburt, alle im Raum sind aufgeregt.",
        braucht: "NFS",
        verlauf: [
          { nachMin: [4, 6], art: "verschlechterung", sichtung: "rot", lage: "Kind geboren, Neugeborenes schlaff, atmet nicht ausreichend", braucht: "NA", text: "Es ist da … es schreit nicht, es ist ganz schlaff, bewegt sich nicht und ist ganz bläulich-blass!" },
          { nachMin: [8, 10], art: "besserung", chance: 0.3, mitAnleitung: { typ: "geburt", chance: 0.5 }, sichtung: "gelb", lage: "Neugeborenes nach Abtrocknen und Wärmen rosig, schreit", text: "Jetzt schreit es!", wechselZu: "A" },
        ],
        symptom: "neugeborenenversorgung", dringlichkeit: 20, buchung: "bu_kritisch_krankes_neugeborenes",
      },
    ],
  },

  // ---------------------------------------------------------------- 10 Psychische Krise
  {
    id: "psych_eingesperrt",
    name: "Psychische Krise, eingesperrt",
    thema: "psych",
    haeufigkeit: 2,
    alter: [20, 60],
    orte: ["wohnung"],
    stelle: ["vor {seiner} Wohnungstür"],
    umgebung: ["{1.|2.|3.} Stock", "die Haustür unten war offen, du stehst schon oben vor {seiner} Wohnungstür"],
    anrufer: ["begleiter", "nachbar"],
    hintergrund: ["fernseher"],
    ohneSicht: true,
    geschehen: [
      "[anrufer_typ=begleiter] Vorhin hat {er} dir geschrieben, dass es {ihm} leid tut und {er} nicht mehr kann.",
      "[anrufer_typ=nachbar] Eine Freundin von {ihm} hat dich angerufen und gebeten nachzuschauen – {er} hat ihr geschrieben, dass {er} nicht mehr will. Du wohnst nebenan.",
      "Seitdem hebt {er} nicht mehr ab.",
      "Du stehst vor {seiner} Wohnungstür, {er} macht nicht auf. Drinnen läuft der Fernseher.",
    ],
    hergang: [
      "[anrufer_typ=begleiter] {P} hat mir geschrieben, dass {er} nicht mehr will. {Er} macht nicht auf, ich steh vor {seiner} Tür.",
      "[anrufer_typ=begleiter] Ich mach mir große Sorgen, {P} hat geschrieben, dass {er} nicht mehr kann, und jetzt macht {er} nicht auf.",
      "[anrufer_typ=nachbar] {P} hat einer Freundin geschrieben, dass {er} nicht mehr will – und jetzt macht {er} nicht auf.",
      "[anrufer_typ=nachbar] {P} hat angekündigt, dass {er} sich was antut. Ich steh vor {seiner} Tür, {er} macht nicht auf.",
    ],
    seitMin: [20, 40],
    fest: { ubg: "dringend", lage: "absicht", substanzen: "unbekannt", verwirrt: "nein", ploetzlich: "nein", psych_vorerkrankung: "ja", blutung: "unbekannt", gewalt: "nein", waffen: "nein", selbstverbrennung: "nein", krisenteam: "nein", bw: "unbekannt", at: "unbekannt", anzahl_patienten: "1" },
    details: [
      "Waffen hat {er} keine, soweit du weißt.",
      "[wissen=bekannt] {Er} hat Depressionen, ist in Behandlung, und vor zwei Wochen hat sich {sein} Partner getrennt.",
      "Vor drei Jahren war schon einmal so was.",
      "{Er} trinkt in letzter Zeit viel.",
      "Einen Schlüssel hab ich nicht.",
      "Durch die Tür hörst du nur den Fernseher, sonst nichts.",
      "Ob die Polizei schon Bescheid weiß, weißt du nicht – du hast nur die Rettung angerufen.",
    ],
    vorerkrankungen: ["!Depressionen"],
    verlauf: ["Du siehst {ihn} nicht – was du nicht siehst, weißt du nicht. Du bist sehr besorgt."],
    varianten: [
      {
        id: "A",
        p: 0.525,
        wahr: { bw: "ja", at: "normal" },
        sichtung: "gelb",
        lage: "wach, unverletzt, alkoholisiert, akute Suizidalität, fährt freiwillig mit in die Psychiatrie",
        bild: "{Er} sitzt nach dem Öffnen der Tür verweint auf dem Sofa, riecht nach Alkohol, wirkt verzweifelt, ist aber bereit mitzufahren.",
        braucht: "RS",
        naBegleitet: false,
        partner: [{ art: "pol", grund: "Türöffnung und Eigenschutz", blockiert: true, eigenschutz: true }],
        symptom: "suizidalitaet", dringlichkeit: 20, buchung: "bu_psychische_krise_suizidalitaet",
      },
      {
        id: "A2",
        p: 0.225,
        wahr: { bw: "ja", at: "normal" },
        sichtung: "gelb",
        lage: "wach, unverletzt, alkoholisiert, akute Suizidalität, will nicht mit, Unterbringung mit Polizeibegleitung",
        bild: "{Er} sitzt verweint und nach Alkohol riechend in der Wohnung, ist abweisend und will auf keinen Fall mitkommen, die Polizei steht daneben.",
        braucht: "RS",
        naBegleitet: false,
        partner: [{ art: "pol", grund: "Türöffnung, Eigenschutz und Unterbringung", blockiert: true, eigenschutz: true, begleitung: true }],
        symptom: "ubg_einweisung", dringlichkeit: 20, buchung: "bu_psychische_krise_suizidalitaet",
      },
      {
        id: "B",
        p: 0.25,
        wahr: { bw: "getruebt", at: "abnorm" },
        sichtung: "rot",
        lage: "nach Türöffnung Patient eingetrübt, Ursache unklar, Verdacht auf Vergiftung",
        bild: "{Er} liegt nach dem Öffnen der Tür kaum ansprechbar auf dem Sofa, neben {ihm} liegen leere Tablettenpackungen und Flaschen.",
        braucht: "NA",
        partner: [{ art: "pol", grund: "Türöffnung", blockiert: true }],
        symptom: "vergiftung_oral_iv", dringlichkeit: 30, buchung: "bu_intoxikation",
      },
    ],
  },

  // ---------------------------------------------------------------- 11 Kollaps – klingt bewusstlos
  {
    id: "kollaps",
    name: "Kollaps",
    thema: "bewusstlos",
    haeufigkeit: 5,
    alter: [16, 85],
    orte: ["geschaeft", "freizeit", "strasse", "arzt"],
    stelle: ["[ort=freizeit] in der Kirche", "[ort=geschaeft] an der Kassa", "[ort=strasse] an der Bushaltestelle", "[ort=arzt] im Wartezimmer"],
    anrufer: ["passant", "verkauf", "eltern", "partner"],
    hintergrund: ["[ort=geschaeft|freizeit] stimmen?"],
    wissen: { ungefaehr: ["[anrufer_typ=passant|verkauf] hautfarbe"], unbekannt: ["[anrufer_typ=passant|verkauf] herzleiden"] },
    geschehen: [
      "[ort=freizeit] {P} ist in der Messe nach langem Stehen auf einmal ganz blass geworden und zusammengesackt.",
      "[ort=geschaeft] {P} hat an der Kassa gewartet, ist auf einmal ganz blass geworden und zusammengesackt.",
      "[ort=strasse] {P} hat auf den Bus gewartet, ist auf einmal ganz blass geworden und zusammengesackt.",
      "[ort=arzt] {P} ist im Wartezimmer aufgestanden, auf einmal ganz blass geworden und zusammengesackt.",
      "[wissen=fremd] Du hast gesehen, wie {er} umgefallen ist – {er} ist eher hingerutscht als hingefallen.",
      "Jetzt liegt {er} am Boden und reagiert nicht, aber {er} atmet.",
    ],
    hergang: ["{P} ist umgefallen, {er} ist bewusstlos!", "[wissen!=nah|bekannt] Da ist grad jemand zusammengebrochen, {er} reagiert nicht!", "{P} ist einfach umgekippt und rührt sich nicht!"],
    seitMin: [1, 2],
    fest: { hautfarbe: "ja", herzleiden: "nein", bauchschmerz: "nein", bw: "nein", at: "normal", anzahl_patienten: "1" },
    details: [
      "Atmen tut {er} normal.",
      "{Er} ist ganz blass.",
      "Gekrampft hat {er} nicht.",
      "Verletzt hat {er} sich nicht, {er} ist eher hingerutscht.",
      "{Er} hat heute noch nichts gegessen, sagt {er}.",
    ],
    verlauf: ["Du bist am Anfang sehr aufgeregt, wirst ruhiger, sobald {er} wieder zu sich kommt."],
    varianten: [
      {
        id: "A",
        p: 0.95,
        sichtung: "gelb",
        lage: "Patient bewusstlos",
        bild: "{Er} liegt blass am Boden, jemand hält {ihm} die Beine hoch, {er} blinzelt und kommt langsam wieder zu sich.",
        braucht: "RS",
        verlauf: [{ nachMin: [0.5, 1.5], art: "besserung", bw: "ja", sichtung: "gruen", lage: "wach und orientiert, Kreislaufkollaps, Vitalwerte unauffällig", text: "Jetzt macht {er} die Augen auf … {er} redet!" }],
        naBegleitet: false,
        revers: 0.15,
        symptom: "kollaps", dringlichkeit: 20, buchung: "bu_exsikkose_synkope_az_verschlechterung",
      },
      {
        id: "R",
        p: 0.05,
        sichtung: "gelb",
        lage: "Patient bewusstlos, im EKG Rhythmusstörung",
        bild: "{Er} liegt blass am Boden, kommt langsam zu sich, ist aber noch wackelig und weiß nicht genau, was passiert ist.",
        braucht: "RS",
        verlauf: [{ nachMin: [0.5, 1.5], art: "besserung", bw: "ja", sichtung: "gelb", lage: "wach, nach Synkope im EKG Rhythmusstörung", braucht: "NA", text: "Jetzt macht {er} die Augen auf … {er} redet!" }],
        symptom: "herzrhythmusstoerung", dringlichkeit: 20, buchung: "bu_instabile_rhythmusstoerung",
      },
    ],
  },

  // ---------------------------------------------------------------- 12 Hyperventilation
  {
    id: "hyperventilation",
    name: "Hyperventilation",
    thema: "atemnot",
    haeufigkeit: 2,
    alter: [15, 40],
    geschlecht: "w",
    orte: ["wohnung", "schule", "arbeit", "lokal"],
    stelle: ["[ort=wohnung] im Wohnzimmer", "[ort=schule] am Gang", "[ort=arbeit] im Pausenraum", "[ort=lokal] vor dem Lokal"],
    anrufer: ["begleiter", "eltern", "lehrer", "kollege"],
    hintergrund: ["[ort=schule] p:weinen?"],
    vorerkrankungen: ["[variante=AN] !Angststörung"],
    geschehen: [
      "[ort=wohnung] {P} hat sich am Telefon heftig mit jemandem gestritten.",
      "[ort=schule] Nach einer Prüfung hat {er} zu weinen angefangen.",
      "[ort=arbeit] Nach einem Streit mit dem Chef ist {er} rausgelaufen.",
      "[ort=lokal] Beim Fortgehen hat es einen Streit gegeben, {er} ist rausgegangen.",
      "Danach hat {er} angefangen, ganz schnell zu atmen, und sagt, {er} kriegt keine Luft.",
      "Jetzt sind die Hände verkrampft, und um den Mund kribbelt es.",
    ],
    hergang: ["{P} kriegt keine Luft mehr, die Hände sind ganz verkrampft, bitte schnell!", "{P} atmet ganz schnell und sagt, {er} erstickt, die Finger sind ganz verkrampft!", "{P} hyperventiliert, {er} kriegt sich gar nicht mehr ein!"],
    seitMin: [5, 15],
    fest: { lungenerkrankung: "nein", tracheostoma: "nein", sprachschw: "nein", hautfarbe: "nein", kaltschweiss: "nein", bw: "ja", at: "abnorm", anzahl_patienten: "1" },
    details: [
      "{Er} atmet total schnell und sagt, {er} stirbt.",
      "Die Hände sind so verkrampft, und es kribbelt im Gesicht.",
      "Rot im Gesicht, nicht blau.",
      "[wissen=nah|bekannt] Das hatte {er} schon einmal, Asthma hat {er} keins.",
    ],
    verlauf: ["Wenn man dir sagt, du sollst {ihn} beruhigen und mit {ihm} langsam atmen, machst du es."],
    varianten: [
      // Ticket 31 (Paul 14.12.2026): meist als Atemnot (nächste Innere/Notaufnahme), Angstsymptomatik nur bei bekannter Angststörung
      {
        id: "A",
        p: 0.7,
        sichtung: "gruen",
        lage: "Hyperventilation, wach, Sättigung 100",
        bild: "{Er} sitzt aufgeregt da, atmet sehr schnell, die Finger sind verkrampft, aber die Gesichtsfarbe ist normal.",
        braucht: "RS",
        naBegleitet: false,
        verlauf: [{ nachMin: [3, 6], art: "besserung", chance: 0.2, mitAnleitung: { typ: "beruhigen", chance: 0.5 }, at: "normal", sichtung: "gruen", lage: "beruhigt, Atmung normal, alle Werte unauffällig", text: "Es wird besser, {er} atmet langsamer." }],
        revers: 0.15,
        symptom: "atemnot", dringlichkeit: 10, buchung: "bu_hausaerztlich",
      },
      {
        id: "AN",
        p: 0.28,
        sichtung: "gruen",
        lage: "Hyperventilation bei bekannter Angststörung, wach, Sättigung 100",
        bild: "{Er} sitzt verängstigt da, atmet hastig, die Hände sind verkrampft und {er} sagt, so etwas kennt {er} schon.",
        braucht: "RS",
        naBegleitet: false,
        verlauf: [{ nachMin: [3, 6], art: "besserung", chance: 0.2, mitAnleitung: { typ: "beruhigen", chance: 0.5 }, at: "normal", sichtung: "gruen", lage: "beruhigt, Atmung normal, alle Werte unauffällig", text: "Es wird besser, {er} atmet langsamer." }],
        revers: 0.15,
        symptom: "angstsymptomatik", dringlichkeit: 10, buchung: "bu_hausaerztlich",
      },
      { id: "LE", p: 0.02, sichtung: "rot", lage: "Atemnot, Sättigung 86, Verdacht auf Lungenembolie", bild: "{Er} sitzt blass und schwer atmend da, ringt nach Luft, hat Angst und die Lippen schimmern bläulich.", braucht: "NA", symptom: "atemnot", dringlichkeit: 30, buchung: "bu_lungenembolie" },
    ],
  },

  // ---------------------------------------------------------------- 13 Person auf Parkbank
  {
    id: "parkbank",
    name: "Person auf der Parkbank",
    thema: "bewusstlos",
    haeufigkeit: 3,
    alter: [25, 65],
    geschlecht: "m",
    auchGeschlossen: true,
    orte: ["bahnhof", "strasse"],
    stelle: ["auf der Bank beim Bahnhof", "an der Bushaltestelle", "auf einer Parkbank"],
    anrufer: ["passant", "verkauf"],
    hintergrund: [],
    wissen: { unbekannt: ["herzleiden", "diabetiker", "epilepsie"] },
    gefunden: true,
    vorerkrankungen: ["[variante=D] !Diabetes, spritzt Insulin"],
    geschehen: [
      "Du bist {mit dem Hund|auf dem Heimweg von der Arbeit|vom Zug kommend} vorbeigegangen und hast {ihn} auf der Bank liegen gesehen.",
      "Du hast {ihn} angesprochen, {er} brummt nur und macht kurz die Augen auf.",
      "[variante!=D] Neben {ihm} stehen ein paar leere Bierdosen, es riecht nach Alkohol.",
      "[variante=D] Neben {ihm} liegt eine Tasche, Alkohol siehst du keinen.",
      "Wie {er} heißt, weißt du nicht – {er} sagt nichts Verständliches.",
      "[variante=C] Wie du {ihn} angestupst hast, hat {er} nach dir geschlagen und geschimpft.",
    ],
    hergang: [
      "[variante!=D] Da liegt ein Mann auf der Bank, der brummt nur, wenn ich ihn anred – ich glaub, der ist betrunken.",
      "[variante!=C,variante!=D] Auf einer Bank liegt ein Mann, ganz benommen, neben ihm lauter Bierdosen.",
      "[variante=C] Da liegt einer auf der Bank, total betrunken, und wie ich ihn angestupst hab, hat er nach mir geschlagen.",
      "[variante=D] Da liegt ein Mann auf der Bank, der ist kaum wach zu kriegen – betrunken schaut er aber nicht aus.",
    ],
    seitMin: [5, 30],
    stunden: [18, 6],
    fest: { hautfarbe: "nein", herzleiden: "unbekannt", bauchschmerz: "nein", bw: "getruebt", at: "normal", anzahl_patienten: "1" },
    details: [
      "{Er} schnarcht.",
      "Verletzt ist {er} nicht, soweit du siehst.",
    ],
    verlauf: ["Du traust dich nicht ganz hin. Wenn man dich bittet, gehst du hin und sprichst {ihn} an."],
    varianten: [
      { id: "A", p: 0.7, sichtung: "gruen", lage: "alkoholisiert, weckbar, unverletzt, Zucker normal", bild: "{Er} liegt schnarchend auf der Bank, rundherum leere Bierdosen, auf lautes Ansprechen brummt {er} und macht die Augen auf.", braucht: "RS", naBegleitet: false, symptom: "vergiftung_oral_iv", dringlichkeit: 10, buchung: "bu_intoxikation" },
      { id: "B", p: 0.1, sichtung: "gruen", lage: "aufgewacht, alkoholisiert, geht selbstständig weg, kein Transport", bild: "{Er} sitzt verschlafen und betrunken auf der Bank, steht auf und wankt davon, Hilfe will {er} keine.", braucht: "RS", naBegleitet: false, transport: false, symptom: "vergiftung_oral_iv", dringlichkeit: 10, buchung: "bu_intoxikation" },
      {
        id: "C",
        p: 0.15,
        sichtung: "gruen",
        lage: "alkoholisiert und aggressiv",
        bild: "{Er} liegt betrunken auf der Bank, schimpft laut und schlägt nach jedem, der {ihm} zu nahe kommt.",
        braucht: "RS",
        naBegleitet: false,
        partner: [{ art: "pol", grund: "Patient aggressiv", blockiert: true, eigenschutz: true }],
        symptom: "vergiftung_oral_iv", dringlichkeit: 10, buchung: "bu_intoxikation",
      },
      { id: "D", p: 0.05, sichtung: "gelb", lage: "eingetrübt, Blutzucker 35, kein Alkohol", bild: "{Er} liegt schläfrig und verschwitzt auf der Bank, ist kaum wach zu bekommen, nach Alkohol riecht {er} nicht.", braucht: "NKV", symptom: "blutzuckerentgleisung", dringlichkeit: 20, buchung: "bu_blutzuckerentgleisung" },
    ],
  },

  // ---------------------------------------------------------------- 14 Schnittwunde
  {
    id: "schnittwunde",
    name: "Schnittwunde",
    thema: "blutung",
    haeufigkeit: 3,
    alter: [15, 85],
    orte: ["wohnung", "haus", "garten"],
    stelle: ["[ort=wohnung|haus] in der Küche", "[ort=garten] im Garten"],
    anrufer: ["selbst", "partner"],
    hintergrund: [],
    anleitung: { druck_blutung: ["[ort=garten] kein_tuch"] },
    geschehen: [
      "[ort=wohnung|haus] {P} hat sich beim Gemüseschneiden mit dem Küchenmesser in den linken Zeigefinger geschnitten.",
      "[ort=garten] {P} hat sich beim Heckenschneiden mit der Gartenschere in den linken Finger geschnitten.",
      "[variante!=C] Seitdem wird mit einem Tuch draufgedrückt. Solange man drückt, geht es – aber sobald man loslässt, blutet es wieder.",
      "[variante=C] Seitdem wird mit einem Tuch draufgedrückt, aber es blutet durch das Tuch durch.",
    ],
    hergang: ["{P} hat sich in den Finger geschnitten, das ist ziemlich tief und blutet immer wieder.", "{P} hat sich mit dem Messer tief in den Finger geschnitten, ich glaub, das gehört genäht.", "Ein tiefer Schnitt in den Finger – sobald man loslässt, blutet es wieder."],
    hergangIch: ["Ich hab mich in den Finger geschnitten, ziemlich tief – sobald ich loslass, blutet es wieder."],
    seitMin: [5, 15],
    fest: { ursache: "trauma", stelle: "keine", staerke: "schwach", region: "extremitaet", bluter: "nein", blutverduenner: ["ja", "nein"], bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: [
      "Am Zeigefinger, ziemlich tief, so zwei Zentimeter.",
      "[variante!=C] Das Tuch ist rot durchgeblutet, es tropft, wenn man loslässt.",
      "[variante!=C] Spüren tut {er} den Finger normal.",
      "[variante=C] Die Fingerspitze ist taub, und abbiegen kann {er} den Finger nicht mehr richtig.",
      "Ein bisschen flau ist {ihm}.",
    ],
    verlauf: ["[selbst=ja] Dir ist ein bisschen flau.", "[selbst=nein] Du bist ein bisschen aufgeregt, weil du kein Blut sehen kannst."],
    varianten: [
      {
        id: "A",
        p: 0.6,
        sichtung: "gruen",
        lage: "Schnittverletzung Finger, Blutung steht unter Druck",
        bild: "{Er} sitzt in der Küche und drückt ein blutiges Tuch auf den Finger, sonst geht es {ihm} gut.",
        braucht: "RS",
        naBegleitet: false,
        verlauf: [{ nachMin: [2, 4], art: "besserung", chance: 0.3, mitAnleitung: { typ: "druck_blutung", chance: 0.7 }, lage: "Schnittverletzung Finger, Blutung gestillt", text: "Jetzt blutet es fast nicht mehr." }],
        revers: 0.05,
        symptom: "handverletzung_ohne_amputation", dringlichkeit: 10, buchung: "bu_bagatellverletzung",
      },
      { id: "B", p: 0.35, sichtung: "gruen", lage: "Schnittverletzung Finger, Druckverband angelegt", bild: "{Er} sitzt mit einem verbundenen Finger am Tisch, ist etwas blass, aber ruhig und gesprächig.", braucht: "RS", naBegleitet: false, symptom: "handverletzung_ohne_amputation", dringlichkeit: 10, buchung: "bu_bagatellverletzung" },
      { id: "C", p: 0.05, fest: { staerke: "stark" }, sichtung: "gelb", lage: "tiefe Schnittverletzung, Sehnen und Gefäße betroffen, starke Blutung, abgebunden", bild: "{Er} sitzt blass da, der Finger ist abgebunden, das Tuch darum ist durchgeblutet, auf dem Boden ist Blut, den Finger kann {er} kaum bewegen.", braucht: "NFS", symptom: "handverletzung_ohne_amputation", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
    ],
  },

  // ---------------------------------------------------------------- 15 Pflegeheim, Fieber
  {
    id: "pflegeheim_fieber",
    name: "Pflegeheim, Fieber",
    thema: "krank",
    haeufigkeit: 3,
    alter: [78, 96],
    orte: ["pflegeheim"],
    stelle: ["im Zimmer auf Station {1|2|3}", "in {seinem} Zimmer, Zimmer {12|14|21|23}", "im Aufenthaltsraum auf der Station"],
    anrufer: ["pflege"],
    hintergrund: ["p:husten?"],
    geschehen: [
      "{P} hat Fieber, beim letzten Messen {38,9|39,2|38,7}.",
      "{Seit ein paar Stunden ist {er} deutlich schläfriger als sonst und trinkt kaum.|Heute ist {er} viel schwächer als sonst, {er} isst und trinkt fast nichts.|{Er} ist heute matt, schläft viel und mag nichts trinken.}",
      "{Der Hausarzt ist nicht erreichbar, deshalb rufst du an.|Der Hausarzt hat am Telefon gesagt, {er} soll ins Krankenhaus.|Die Stationsleitung hat gesagt, du sollst die Rettung rufen.}",
    ],
    hergang: [
      "{P} hat seit gestern Fieber und ist heute deutlich schläfriger.",
      "{P} hat Fieber, {er} ist heute kaum munter und trinkt nichts.",
      "Ich bräuchte die Rettung, {P} fiebert seit gestern und baut heute deutlich ab.",
    ],
    seitMin: [1500, 2000],
    fest: { sonderdiagnose: "nein", verwirrt: "nein", hauptbeschwerde: "fieber", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: [
      "{Er} ist erweckbar, aber schläfriger als sonst.",
      "Atmen tut {er} ruhig, {er} hustet nur ab und zu.",
      "[variante!=B] Blutdruck {125 zu 70|115 zu 65|135 zu 80}, Puls {98|104|92}, Sättigung {91|92|90}.",
      "[variante=B] Blutdruck {90 zu 55|85 zu 50}, Puls {118|124}, Sättigung {89|90}. Die Hände sind kalt und {er} schaut grau aus.",
      "{Er} trinkt seit gestern fast nichts.",
      "{Es gibt eine Patientenverfügung, keine Reanimation.|Eine Patientenverfügung gibt es nicht.}",
      "Arztbrief und Medikamentenliste liegen bereit.",
    ],
    vorerkrankungen: ["!beginnende Demenz", "Herzschwäche", "Diabetes"],
    verlauf: ["Du bist Pflegekraft, ruhig und sachlich, und verwendest Fachbegriffe."],
    varianten: [
      { id: "A", p: 0.85, sichtung: "gelb", lage: "Fieber 38,9, Sättigung 91, stabil", bild: "{Er} liegt müde und mit heißer Stirn im Bett, hustet ab und zu und ist schläfriger als sonst.", braucht: "RS", naBegleitet: false, symptom: "fieber", dringlichkeit: 20, buchung: "bu_pneumonie_atemnot_copd" },
      { id: "B", p: 0.15, fest: { hautfarbe: "ja", dringlichkeit: "geraete", transportart: "liegend" }, sichtung: "rot", lage: "Blutdruck 85 zu 50, Puls 120, sehr schläfrig, Verdacht auf Sepsis", bild: "{Er} liegt grau und schläfrig im Bett, die Hände sind kalt, {er} reagiert kaum und atmet schnell.", braucht: "NKV", reichtNicht: 0.3, symptom: "sepsis", dringlichkeit: 30, buchung: "bu_sepsis" },
    ],
  },

  // ---------------------------------------------------------------- 16 Hexenschuss
  {
    id: "hexenschuss",
    name: "Hexenschuss",
    thema: "ruecken",
    haeufigkeit: 3,
    alter: [30, 75],
    geschlecht: "m",
    orte: ["haus", "wohnung", "arbeit"],
    stelle: ["[ort=haus] im Keller", "[ort=wohnung] im Schlafzimmer", "[ort=arbeit] im Lager"],
    anrufer: ["selbst", "partner", "kollege"],
    hintergrund: ["p:stoehnen"],
    geschehen: [
      "[ort=haus|wohnung] {P} hat {eine schwere Kiste|einen Getränkekisten|den vollen Wäschekorb} gehoben, da hat es im Kreuz reingeschossen.",
      "[ort=arbeit] {P} hat beim Umräumen eine schwere Schachtel gehoben, da hat es im Kreuz reingeschossen.",
      "Seitdem liegt {er} am Boden und traut sich nicht mehr bewegen, jede Bewegung tut höllisch weh.",
      "Gestürzt ist {er} nicht, {er} hat sich selbst hingelegt.",
    ],
    hergang: ["{P} liegt am Boden und kann sich nicht mehr bewegen, der Rücken!", "{P} hat sich verhoben, {er} kommt vor Schmerzen nicht mehr hoch!", "Es hat {ihm} im Kreuz reingeschossen, {er} kann sich nicht mehr rühren."],
    hergangIch: ["Ich lieg am Boden, ich kann mich nicht mehr bewegen, der Rücken … bitte kommen Sie!"],
    seitMin: [10, 30],
    fest: { ursache: "nein", zerreiss: "nein", aneurysma: "nein", ohnmacht: "nein", grau: "nein", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: [
      "Die Beine kann {er} bewegen.",
      "Die Beine spürt {er} normal.",
      "Vor zwei Jahren hatte {er} das auch schon.",
    ],
    verlauf: ["[selbst=ja] Du stöhnst und klingst dramatisch, bist aber klar im Kopf."],
    varianten: [
      { id: "A", p: 0.97, sichtung: "gruen", lage: "akuter Rückenschmerz nach Heben, Neurologie unauffällig", bild: "{Er} liegt am Boden, traut sich vor Schmerzen kaum zu bewegen und stöhnt bei jeder Bewegung, ist aber klar im Kopf.", braucht: "RS", naBegleitet: false, revers: 0.12, symptom: "rueckenschmerzen_nicht_traumatisch_ohne_neurolog", dringlichkeit: 10, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "C", p: 0.03, sichtung: "rot", lage: "blass, Blutdruck 90 zu 60, Schmerz in Bauch und Rücken", bild: "{Er} liegt blass und verschwitzt am Boden, hält sich Bauch und Rücken und wirkt sehr krank.", braucht: "NA", symptom: "bauchaortenaneurysma_rupturiert", dringlichkeit: 30, buchung: "bu_rupturiertes_bauchaortenaneurysma" },
    ],
  },
  // ================================================================ Fälle an bestimmten Orten (POIs)
  // „kategorien“: spielt nur an solchen Orten (Freibad ≠ Badesee, Bahnhof ≠ Bushaltestelle) – fehlt so ein Ort im Gebiet, kommt der Fall nicht.

  // ---------------------------------------------------------------- Freibad: Kopfsprung ins Seichte
  {
    id: "freibad_kopfsprung",
    name: "Kopfsprung ins seichte Becken (Freibad)",
    thema: "wasser",
    haeufigkeit: 1,
    alter: [13, 30],
    geschlecht: "m",
    orte: ["wasser"],
    kategorien: ["freibad", "hallenbad"],
    stelle: ["beim Nichtschwimmerbecken", "am Beckenrand beim Schwimmerbecken"],
    anrufer: ["bademeister", "begleiter"],
    hintergrund: [],
    geschehen: [
      "{P} ist vom Beckenrand mit dem Kopf voraus ins Nichtschwimmerbecken gesprungen – dort ist es nur etwa einen Meter tief.",
      "{Er} ist mit dem Kopf am Boden angeschlagen und ist kurz reglos im Wasser getrieben.",
      "[anrufer_typ!=bademeister] Der Bademeister hat {ihn} sofort herausgeholt und am Beckenrand flach hingelegt.", "[anrufer_typ=bademeister] Du hast {ihn} sofort herausgeholt und am Beckenrand flach hingelegt.",
      "[variante=A] {Er} ist wach, hat Schmerzen im Nacken, kann aber Arme und Beine bewegen.",
      "[variante=B] {Er} ist wach, sagt aber, {er} spürt die Beine nicht richtig und die Finger kribbeln.",
    ],
    hergang: ["{P} ist ins seichte Becken gesprungen und mit dem Kopf am Boden aufgeschlagen!", "[wissen!=nah|bekannt] Da ist einer kopfüber ins Nichtschwimmerbecken gesprungen, jetzt hat er Schmerzen im Genick!"],
    seitMin: [2, 6],
    jahreszeit: ["sommer"],
    fest: { art: "kopfsprung", wo: "land", ueber6h: "nein", reanimiert: "nein", deko: "nein", hws: "ja", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Wir haben {ihn} nicht mehr bewegt, {er} liegt am Rücken.", "Eine Schramme an der Stirn hat {er}, die blutet ein bisschen.", "Getrunken hat {er} nichts, sagen die Freunde."],
    verlauf: ["Du bist ruhig und routiniert, hältst den Kopf ruhig, wenn man dich darum bittet."],
    varianten: [
      { id: "A", p: 0.75, sichtung: "gelb", lage: "Nackenschmerz nach Kopfsprung, Neurologie unauffällig, HWS immobilisiert", bild: "{Er} liegt am Beckenrand auf dem Rücken, jemand hält {seinen} Kopf ruhig, {er} klagt über Nackenschmerzen und bewegt Arme und Beine.", braucht: "RS", symptom: "wirbelsaeulenverletzung_ohne_neurologische_ausfa", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "B", p: 0.25, sichtung: "rot", lage: "Verdacht auf Halswirbelsäulenverletzung mit Gefühlsstörung an Beinen und Händen", bild: "{Er} liegt am Beckenrand und hat Angst, weil {er} die Beine kaum spürt und die Finger kribbeln.", braucht: "NA", symptom: "wirbelsaeulenverletzung_mit_neurologischen_ausfa", dringlichkeit: 30, buchung: "bu_wirbelsaeulenverletzung_mit_neurologisch" },
    ],
  },

  // ---------------------------------------------------------------- Badesee/Donau: Person untergegangen (offenes Gewässer)
  {
    id: "see_untergegangen",
    name: "Schwimmer untergegangen (offenes Gewässer)",
    thema: "wasser",
    haeufigkeit: 1,
    alter: [16, 70],
    geschlecht: "m",
    orte: ["wasser"],
    kategorien: ["badesee", "hafen"],
    stelle: ["im Wasser, etwa 30 Meter vom Ufer", "beim Steg"],
    anrufer: ["passant", "begleiter"],
    hintergrund: ["schreien", "stimmen?"],
    geschehen: [
      "{P} ist hinausgeschwommen und auf einmal untergegangen – {er} ist nicht mehr aufgetaucht.",
      "Du hast gesehen, wo {er} zuletzt war, ungefähr {30|40} Meter vom Ufer.",
      "Ein paar Leute sind schon hineingeschwommen und suchen, aber man sieht nichts.",
      "Einen Bademeister gibt es hier nicht.",
    ],
    hergang: ["{P} ist untergegangen und nicht mehr aufgetaucht!", "[wissen!=nah|bekannt] Ein Schwimmer ist im See verschwunden, wir finden ihn nicht!"],
    seitMin: [1, 4],
    jahreszeit: ["sommer"],
    fest: { art: "ertrinken", wo: "untergegangen", ueber6h: "nein", reanimiert: "nein", hws: "nein", deko: "nein", tod: "nein", ursache_9: "keine", beobachtet: "ja", bw: "nein", at: "keine", anzahl_patienten: "1" },
    details: ["Das Wasser ist trüb, man sieht nicht bis zum Grund.", "{Er} war vorher beim Grillen, getrunken hat {er} auch was."],
    verlauf: ["Du bist sehr aufgeregt und schaust die ganze Zeit aufs Wasser."],
    varianten: [
      {
        id: "A",
        p: 1,
        sichtung: "rot",
        lage: "Person untergegangen, Suche im Wasser läuft",
        bild: "Am Ufer stehen aufgeregte Leute, Helfer suchen im trüben Wasser, von {ihm} ist nichts zu sehen.",
        braucht: "NA",
        partner: [
          { art: "wasser", grund: "Person im Wasser untergegangen", blockiert: true },
          { art: "fw", grund: "Wasserdienst/Taucher", blockiert: true },
        ],
        symptom: "ertrinkungsunfall", dringlichkeit: 30, buchung: "bu_laufende_reanimation_ecpr",
      },
    ],
  },

  // ---------------------------------------------------------------- Therme: Kollaps nach der Sauna
  {
    id: "therme_kollaps",
    name: "Kollaps nach der Sauna (Therme)",
    thema: "bewusstlos",
    haeufigkeit: 1,
    alter: [55, 85],
    orte: ["wasser"],
    kategorien: ["therme", "hallenbad"],
    stelle: ["im Ruheraum vor der Sauna", "beim Tauchbecken"],
    anrufer: ["bademeister", "partner"],
    hintergrund: [],
    geschehen: [
      "{P} ist aus der Sauna gekommen, hat sich unter die kalte Dusche gestellt und ist dann zusammengesackt.",
      "[anrufer_typ!=bademeister] Die Bademeisterin war gleich da, {er} liegt jetzt am Boden mit hochgelagerten Beinen.", "[anrufer_typ=bademeister] Du warst gleich da, {er} liegt jetzt am Boden mit hochgelagerten Beinen.",
      "[variante=A] Nach kurzer Zeit macht {er} die Augen wieder auf.",
    ],
    hergang: ["{P} ist nach der Sauna umgekippt!", "[wissen!=nah|bekannt] Da ist jemand beim Tauchbecken zusammengebrochen!"],
    seitMin: [1, 3],
    fest: { hautfarbe: "ja", herzleiden: ["nein", "ja"], bauchschmerz: "nein", bw: "nein", at: "normal", anzahl_patienten: "1" },
    details: ["{Er} atmet, ganz normal.", "{Er} ist sehr blass.", "{Er} war schon drei Saunagänge drinnen."],
    varianten: [
      { id: "A", p: 0.85, sichtung: "gelb", lage: "Kreislaufkollaps nach Saunagang", bild: "{Er} liegt im Bademantel blass am Boden, die Beine hochgelagert, und kommt langsam wieder zu sich.", braucht: "RS", verlauf: [{ nachMin: [0.5, 1.5], art: "besserung", bw: "ja", sichtung: "gruen", lage: "wach, Kreislauf stabil", text: "Jetzt kommt {er} wieder zu sich!" }], naBegleitet: false, symptom: "kollaps", dringlichkeit: 20, buchung: "bu_exsikkose_synkope_az_verschlechterung" },
      { id: "R", p: 0.15, sichtung: "rot", lage: "bewusstlos, im EKG Kammertachykardie, Blutdruck 75 zu 40", bild: "{Er} liegt bewusstlos und sehr blass am Boden beim Tauchbecken, der Bademeister kniet neben {ihm}.", braucht: "NA", symptom: "herzrhythmusstoerung", dringlichkeit: 30, buchung: "bu_instabile_rhythmusstoerung" },
    ],
  },

  // ---------------------------------------------------------------- Bahnhof: Sturz auf der Stiege
  {
    id: "bahnhof_stiege",
    name: "Sturz auf der Stiege zum Bahnsteig",
    thema: "sturz",
    haeufigkeit: 1,
    alter: [55, 88],
    tageszeit: "tag",
    orte: ["bahnhof"],
    kategorien: ["bahnhof"],
    stelle: ["auf der Stiege in der Unterführung", "auf der Stiege zum Bahnsteig {2|3}"],
    anrufer: ["passant", "begleiter"],
    hintergrund: ["p:stoehnen?"],
    geschehen: [
      "{P} ist mit dem Koffer die Stiege hinuntergegangen, ausgerutscht und ein paar Stufen hinuntergefallen.",
      "Jetzt sitzt {er} unten an der Stiege und hält sich das rechte Handgelenk.",
      "[variante=B] {Er} hat sich auch den Kopf angeschlagen und blutet an der Stirn.",
    ],
    hergang: ["{P} ist die Stiege in der Unterführung hinuntergefallen!", "[wissen!=nah|bekannt] Da ist jemand auf der Bahnhofsstiege gestürzt!"],
    seitMin: [2, 8],
    fest: { schwer_pat: "nein", hoehe: "treppe", verletzt: "ja", blutung_stark: "nein", ohnmacht: "nein", aelter6h: "nein", umstand: "oeffentlich", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Der Zug fährt gleich, {er} will unbedingt mit.", "Ein Mitarbeiter von der ÖBB ist auch schon da."],
    varianten: [
      { id: "A", p: 0.7, sichtung: "gelb", lage: "Verdacht auf Handgelenksbruch nach Treppensturz", bild: "{Er} sitzt unten an der Stiege neben {seinem} Koffer und hält sich das schief stehende Handgelenk.", braucht: "NFS", reichtNicht: 0.1, fest: { region: "extremitaet", fehlstellung: "ja" }, symptom: "handgelenksverletzung", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "B", p: 0.3, sichtung: "gelb", lage: "Platzwunde Stirn, Handgelenk geprellt, nimmt Blutverdünner", bild: "{Er} sitzt am Fuß der Stiege, an der Stirn blutet eine Wunde und {er} hält sich das Handgelenk.", braucht: "RS", fest: { region: "mehrere", fehlstellung: "nein", blutverduenner: "ja" }, symptom: "kopfverletzung", dringlichkeit: 20, buchung: "bu_gesichtsschaedelverletzung" },
    ],
  },

  // ---------------------------------------------------------------- Bushaltestelle: Krampfanfall im Bus
  {
    id: "bus_krampf",
    name: "Krampfanfall im Bus",
    thema: "krampf",
    haeufigkeit: 1,
    alter: [16, 60],
    orte: ["strasse"],
    stelle: ["im Bus, der an der Haltestelle steht", "beim Aussteigen aus dem Bus"],
    anrufer: ["busfahrer", "passant"],
    hintergrund: [],
    geschehen: [
      "{P} ist im Bus gesessen und hat auf einmal zu zucken angefangen, Arme und Beine.",
      "[anrufer_typ!=busfahrer] Der Busfahrer ist bei der Haltestelle stehen geblieben, die anderen Fahrgäste sind ausgestiegen.", "[anrufer_typ=busfahrer] Du bist bei der Haltestelle stehen geblieben, die anderen Fahrgäste sind ausgestiegen.",
      "Nach ungefähr zwei Minuten hat das Zucken aufgehört, jetzt liegt {er} im Gang und ist ganz benommen.",
    ],
    hergang: ["Ein Fahrgast hat bei uns im Bus einen Anfall, {er} zuckt am ganzen Körper!", "Da krampft wer im Bus!"],
    seitMin: [2, 5],
    fest: { krampft: "nein", atmung_geprueft: "ja", epilepsie: ["ja", "unbekannt"], atypisch: "unbekannt", schwanger: "nein", diabetiker: "unbekannt", vergiftung: "unbekannt", vg_schlaganfall: "unbekannt", bw: "getruebt", at: "normal", anzahl_patienten: "1" },
    details: ["{Er} hat sich auf die Zunge gebissen, da ist ein bisschen Blut.", "In der Tasche ist ein Ausweis, sonst kenn ich {ihn} nicht."],
    verlauf: ["Du musst nebenbei den Fahrgästen sagen, dass es nicht weitergeht."],
    varianten: [
      { id: "A", p: 0.85, sichtung: "gelb", lage: "postiktal nach Krampfanfall", bild: "{Er} liegt benommen im Gang des Busses, hat etwas Blut am Mund und weiß nicht recht, was passiert ist.", braucht: "RS", verlauf: [{ nachMin: [3, 6], art: "besserung", bw: "ja", sichtung: "gruen", lage: "wieder orientiert nach Krampfanfall", text: "{Er} wird wieder klarer und fragt, was los war." }], symptom: "krampfanfall_bekannte_epilepsie", dringlichkeit: 20, buchung: "bu_erstmaliger_krampfanfall" },
      { id: "S", p: 0.15, sichtung: "rot", lage: "erneuter Krampfanfall, Status epilepticus", bild: "{Er} liegt im Gang des Busses und zuckt wieder am ganzen Körper, {er} reagiert nicht und hat Schaum vor dem Mund.", braucht: "NKV", reichtNicht: 0.4, symptom: "status_epilepticus", dringlichkeit: 30, buchung: "bu_status_epilepticus" },
    ],
  },

  // ---------------------------------------------------------------- Raststation: LKW-Fahrer mit Brustschmerz
  {
    id: "rast_lkw_brust",
    name: "LKW-Fahrer mit Brustschmerz (Raststation)",
    thema: "brustschmerz",
    haeufigkeit: 1,
    alter: [40, 64],
    geschlecht: "m",
    orte: ["strasse"],
    kategorien: ["raststation"],
    stelle: ["im LKW auf dem Rastplatz", "im Raststättenrestaurant"],
    anrufer: ["verkauf", "lenker", "selbst"],
    hintergrund: [],
    geschehen: [
      "{P} ist mit dem LKW auf den Rastplatz gefahren, weil {er} seit einer halben Stunde einen Druck auf der Brust hat.",
      "Der Schmerz zieht in den linken Arm, {er} schwitzt stark.",
      "{Er} ist aus dem Ausland, spricht aber Deutsch.",
    ],
    hergang: ["Ein LKW-Fahrer hat starke Schmerzen in der Brust, er schwitzt total!"],
    hergangIch: ["Ich hab so einen Druck auf der Brust, das zieht in den Arm, ich steh am Rastplatz."],
    seitMin: [20, 50],
    fest: { herz_vg: ["nein", "unbekannt"], bw: "ja", at: "normal", kaltschweiss: "ja", hautfarbe: ["ja", "nein"], sprachschw: "nein", kokain: "nein", drogen_12h: ["keine", "medikamente"], anzahl_patienten: "1" },
    details: ["Der LKW steht ganz hinten auf dem LKW-Parkplatz.", "{Er} raucht viel, sagt {er}."],
    varianten: [
      { id: "A", p: 0.75, sichtung: "rot", lage: "STEMI der Hinterwand im 12-Kanal-EKG", bild: "{Er} sitzt grau und schweißnass im Führerhaus, hält sich die Brust und den linken Arm.", braucht: "NA", symptom: "st_hebungsinfarkt_oder_stemi_aequivalent", dringlichkeit: 30, buchung: "bu_stemi" },
      { id: "B", p: 0.25, sichtung: "gelb", lage: "unklarer Thoraxschmerz, EKG ohne Hebungen", bild: "{Er} sitzt verschwitzt im Führerhaus, klagt über Druck in der Brust, wirkt aber ruhig und redet normal.", braucht: "RS", symptom: "akutes_koronarsyndrom_ohne_oder_unspezifische_st", dringlichkeit: 20, buchung: "bu_acs_ohne_st_hebung_unklarer_thoraxschmer" },
    ],
  },

  // ---------------------------------------------------------------- Tierpark: Biss im Streichelgehege
  {
    id: "tierpark_biss",
    name: "Biss im Tierpark",
    thema: "tierbiss",
    haeufigkeit: 1,
    alter: [4, 12],
    tageszeit: "tag",
    orte: ["freizeit"],
    kategorien: ["tierpark"],
    stelle: ["beim Streichelgehege", "beim Wildschweingehege"],
    anrufer: ["tierpfleger", "eltern"],
    hintergrund: ["p:kind_weint"],
    geschehen: [
      "{P} hat durch den Zaun gefüttert und ist von einem {Esel|Damhirsch|Wildschwein} in die rechte Hand gebissen worden.",
      "[anrufer_typ!=tierpfleger] Das Tier ist im Gehege, die Tierpflegerin hat das Tor zugemacht.", "[anrufer_typ=tierpfleger] Das Tier ist im Gehege, du hast das Tor zugemacht.",
      "Die Hand blutet, man sieht die Bisswunde.",
    ],
    hergang: ["{P} ist im Tierpark gebissen worden, die Hand blutet!"],
    seitMin: [3, 10],
    stunden: [9, 18],
    fest: { tierart: ["gross", "normal"], angriff_laeuft: "nein", region: "extremitaet", schwer: ["ja", "nein"], blutung_stark: "nein", fehlstellung: "nein", aelter6h: "nein", oberflaechlich: "nein", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Wir haben ein sauberes Tuch draufgedrückt.", "{Er} weint, ist aber ganz wach.", "Geimpft ist {er}, glaub ich."],
    varianten: [{ id: "A", p: 1, sichtung: "gelb", lage: "Bissverletzung der Hand, Sehnen fraglich betroffen", bild: "Das Kind sitzt weinend bei den Eltern, auf der gebissenen Hand liegt ein blutiges Tuch.", braucht: "RS", naBegleitet: false, symptom: "handverletzung_ohne_amputation", dringlichkeit: 20, buchung: "bu_verletztes_kind" }],
  },

  // ---------------------------------------------------------------- Museum: Sturz eines älteren Besuchers
  {
    id: "museum_sturz",
    name: "Sturz im Museum",
    thema: "sturz",
    haeufigkeit: 1,
    alter: [65, 90],
    tageszeit: "tag",
    orte: ["freizeit"],
    kategorien: ["museum"],
    stelle: ["auf der Stiege im Museum", "in der Ausstellung im 1. Stock"],
    anrufer: ["aufsicht", "begleiter"],
    hintergrund: ["p:stoehnen?"],
    geschehen: [
      "{P} hat bei einer Führung auf der Stiege eine Stufe übersehen und ist hingefallen.",
      "{Er} liegt am Boden und kann das rechte Bein nicht bewegen, die Hüfte tut weh.",
      "Einen Lift gibt es im Haus nicht, nur die Stiege.",
    ],
    hergang: ["{P} ist hier im Museum gestürzt und kann nicht mehr aufstehen!"],
    seitMin: [3, 10],
    stunden: [9, 18],
    fest: { schwer_pat: "nein", hoehe: "treppe", verletzt: "ja", region: "rumpf", blutung_stark: "nein", fehlstellung: ["ja", "nein"], ohnmacht: "nein", aelter6h: "nein", umstand: "oeffentlich", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Das Bein schaut ein bisschen nach außen gedreht aus.", "Die Führung ist unterbrochen, die Gruppe wartet."],
    varianten: [{ id: "A", p: 1, sichtung: "gelb", lage: "Verdacht auf Schenkelhalsbruch nach Treppensturz", bild: "{Er} liegt am Fuß der Museumsstiege, kann nicht aufstehen, ein Bein ist nach außen gedreht und {er} stöhnt vor Schmerzen.", braucht: "NFS", reichtNicht: 0.25, symptom: "schenkelhalsfraktur", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" }],
  },

  // ---------------------------------------------------------------- Reitanlage: Sturz vom Pferd
  {
    id: "reiten_sturz",
    name: "Sturz vom Pferd",
    thema: "sturz",
    haeufigkeit: 1,
    alter: [10, 45],
    geschlecht: "w",
    orte: ["sport"],
    kategorien: ["reitanlage"],
    stelle: ["in der Reithalle", "auf dem Reitplatz"],
    anrufer: ["trainer", "eltern"],
    hintergrund: ["p:stoehnen?"],
    geschehen: [
      "Das Pferd hat beim Springen verweigert und {P} ist im hohen Bogen heruntergefallen, mit dem Rücken auf die Stange.",
      "{Er} hatte einen Helm auf.",
      "[variante=A] {Er} liegt am Boden, hat Schmerzen im Rücken, kann aber die Beine bewegen.",
      "[variante=B] {Er} war kurz weg und weiß nicht genau, was passiert ist.",
    ],
    hergang: ["{P} ist vom Pferd gestürzt und liegt am Boden!"],
    seitMin: [3, 10],
    fest: { schwer_pat: "nein", hoehe: "boden", verletzt: "ja", blutung_stark: "nein", fehlstellung: "nein", aelter6h: "nein", umstand: "keine", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Das Pferd ist schon angebunden.", "Wir haben {ihn} liegen lassen und zugedeckt."],
    varianten: [
      { id: "A", p: 0.7, sichtung: "gelb", lage: "Rückenprellung nach Sturz vom Pferd, Neurologie unauffällig", bild: "{Er} liegt zugedeckt im Sand, mit Helm, klagt über Rückenschmerzen, bewegt aber die Beine.", braucht: "RS", fest: { region: "rumpf", ohnmacht: "nein" }, symptom: "wirbelsaeulenverletzung_ohne_neurologische_ausfa", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "B", p: 0.3, sichtung: "rot", lage: "Schädel-Hirn-Trauma nach Sturz vom Pferd, eingetrübt", bild: "{Er} liegt benommen im Sand, wirkt verwirrt, fragt immer wieder dasselbe und dämmert immer wieder weg.", braucht: "NA", fest: { region: "mehrere", ohnmacht: "ja" }, verlauf: [{ nachMin: [4, 8], art: "verschlechterung", bw: "getruebt", lage: "zunehmend eingetrübt", text: "{Er} wird so komisch, {er} antwortet nicht mehr richtig!" }], symptom: "schaedelhirntrauma", dringlichkeit: 30, buchung: "bu_schweres_sht" },
    ],
  },

  // ---------------------------------------------------------------- Disco: Alkoholvergiftung
  {
    id: "disco_alkohol",
    name: "Alkoholvergiftung in der Disco",
    thema: "vergiftung",
    haeufigkeit: 1.5,
    alter: [16, 22],
    orte: ["lokal"],
    kategorien: ["disco"],
    stelle: ["auf der Toilette", "vor dem Eingang"],
    anrufer: ["begleiter", "wirt"],
    hintergrund: ["p:erbrechen?"],
    geschehen: [
      "{P} hat den ganzen Abend Wodka und Shots getrunken.",
      "Jetzt liegt {er} auf der Toilette am Boden, hat erbrochen und ist kaum wach zu kriegen.",
      "[variante=B] Jemand sagt, {er} hat auch irgendeine Tablette genommen.",
    ],
    hergang: ["{P} ist total betrunken und wird nicht mehr wach!", "[wissen!=nah|bekannt] Da liegt wer auf dem Klo und reagiert kaum mehr!"],
    seitMin: [5, 20],
    stunden: [22, 5],
    fest: { absicht: "drogen", substanz: ["andere", "unbekannt"], viz: "nein", hautfarbe: "nein", aggressiv: "nein", waffen: "nein", bw: "getruebt", at: "normal", anzahl_patienten: "1" },
    details: ["Wir haben {ihn} auf die Seite gedreht.", "Die Security ist auch da."],
    verlauf: ["Du bist selbst angetrunken, im Hintergrund ist laute Musik."],
    varianten: [
      { id: "A", p: 0.8, sichtung: "gelb", lage: "Alkoholintoxikation, Atemwege frei", bild: "{Er} liegt in Seitenlage am Toilettenboden, hat erbrochen, ist schwer wach zu bekommen und riecht stark nach Alkohol.", braucht: "RS", symptom: "vergiftung_oral_iv", dringlichkeit: 20, buchung: "bu_intoxikation" },
      { id: "B", p: 0.2, sichtung: "rot", lage: "Mischintoxikation Alkohol und Tabletten, Atemwege gefährdet, GCS 8, Sättigung 90", bild: "{Er} liegt schlaff am Toilettenboden in Erbrochenem, reagiert kaum, atmet röchelnd und die Freunde sind in Panik.", braucht: "NA", symptom: "vergiftung_oral_iv", dringlichkeit: 30, buchung: "bu_intoxikation" },
    ],
  },
  // ================================================================ Fälle an Straßen und im Gelände (unsichtbare Einsatzstellen)

  // ---------------------------------------------------------------- Autobahn: Auffahrunfall im Stau
  {
    id: "autobahn_auffahr",
    name: "Auffahrunfall auf der Autobahn",
    thema: "verkehrsunfall",
    haeufigkeit: 2,
    alter: [20, 65],
    orte: ["autobahn"],
    stelle: ["auf der rechten Fahrspur", "am Stauende"],
    anrufer: ["lenker", "selbst"],
    hintergrund: ["warnblinker", "hupe?", "p:stoehnen?"],
    geschehen: [
      "Am Stauende ist ein Auto ungebremst auf ein stehendes Auto aufgefahren.",
      "[anrufer_typ=lenker] Du bist hinten nachgekommen und hast am Pannenstreifen angehalten.",
      "[variante=B] Im vorderen Auto sitzt {P}, {er} ist ganz blass und hat starke Schmerzen in der Brust, vor allem beim Einatmen.",
      "[variante=A] Im vorderen Auto sitzt {P}, {er} klagt über Schmerzen im Nacken und ist ganz durcheinander.",
      "Rauch oder Feuer gibt es nicht, die Autos stehen auf der rechten Spur.",
    ],
    hergang: ["Auf der Autobahn ist einer ins Stauende gekracht!", "Da ist grad ein Auffahrunfall auf der Autobahn, ein Verletzter!"],
    hergangIch: ["Mir ist einer hinten draufgefahren, auf der Autobahn, mir tut das Genick weh."],
    seitMin: [2, 6],
    fest: { verletzte: "ja", grossunfall: "nein", mechanismus: "nein", gefahrgut: "nein", eingeklemmt: "nein", blutung_stark: "nein", andere_gefahren: "nein", gering: "nein", anrufer_selbst: "nein", anzahl: "1", anzahl_patienten: "1", bw: "ja", at: "normal" },
    details: ["Warnblinkanlage ist an, ein Pannendreieck haben wir aufgestellt.", "Die Autos hinter uns fahren langsam vorbei."],
    verlauf: ["Im Hintergrund hörst du den Verkehr vorbeirauschen."],
    varianten: [
      { id: "A", p: 0.8, sichtung: "gelb", lage: "Auffahrunfall, Schleudertrauma der Halswirbelsäule, sonst stabil", bild: "{Er} sitzt angeschnallt im Auto, hält sich den Nacken und ist durcheinander, wirkt aber nicht schwer verletzt.", braucht: "RS", fest: { hohe_geschw: "nein" }, symptom: "wirbelsaeulenverletzung_ohne_neurologische_ausfa", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "B", p: 0.2, sichtung: "rot", lage: "Auffahrunfall mit hoher Geschwindigkeit, Thoraxtrauma", bild: "{Er} sitzt blass im stark zerdrückten Auto, hält sich die Brust und bekommt schlecht Luft.", braucht: "NA", fest: { hohe_geschw: "ja" }, symptom: "thoraxverletzung_stumpf", dringlichkeit: 30, buchung: "bu_schweres_thoraxtrauma" },
    ],
  },

  // ---------------------------------------------------------------- Bahnübergang: Auto gegen Zug
  {
    id: "bahnuebergang_zug",
    name: "Auto am Bahnübergang vom Zug erfasst",
    thema: "verkehrsunfall",
    haeufigkeit: 1,
    alter: [18, 85],
    orte: ["landstrasse", "strasse"],
    kategorien: ["bahnuebergang"],
    stelle: ["direkt am Bahnübergang", "neben den Gleisen beim Bahnübergang"],
    anrufer: ["lenker", "passant"],
    hintergrund: ["stimmen?"],
    geschehen: [
      "Ein Auto ist über den Bahnübergang gefahren und vom Zug seitlich erfasst worden.",
      "Das Auto ist etwa zwanzig Meter mitgeschleift worden und liegt neben den Gleisen.",
      "Der Zug steht, der Lokführer ist ausgestiegen.",
      "{P} sitzt noch drin, die Tür ist eingedrückt.",
    ],
    hergang: ["Am Bahnübergang hat der Zug ein Auto erwischt!", "Ein Zug ist in ein Auto gekracht, beim Bahnübergang!"],
    seitMin: [1, 4],
    fest: { verletzte: "ja", grossunfall: "zug", mechanismus: "geschleudert", hohe_geschw: "ja", gefahrgut: "nein", eingeklemmt: "ja", blutung_stark: "nein", andere_gefahren: "ja", gering: "nein", anrufer_selbst: "nein", anzahl: "1", anzahl_patienten: "1", bw: "getruebt", at: "abnorm" },
    details: ["Die Oberleitung hängt nicht herunter, glaub ich.", "Der Schranken war offen – oder kaputt, ich weiß es nicht."],
    verlauf: ["Du bist schockiert und redest schnell."],
    varianten: [
      {
        id: "A",
        p: 1,
        sichtung: "rot",
        lage: "Pkw vom Zug erfasst, Lenker eingeklemmt, eingetrübt, Polytrauma",
        bild: "{Er} sitzt eingeklemmt im völlig zerdrückten Auto neben den Gleisen, blutet und reagiert kaum.",
        braucht: "NA",
        partner: [
          { art: "fw", grund: "Person eingeklemmt – Bahnunfall, Oberleitung erden", blockiert: true },
          { art: "pol", grund: "Unfall im Bahnbereich" },
        ],
        symptom: "polytrauma_mit_sht", dringlichkeit: 30, buchung: "bu_polytrauma",
      },
    ],
  },

  // ---------------------------------------------------------------- Brücke: Person droht zu springen
  {
    id: "bruecke_sprung",
    name: "Person auf dem Brückengeländer",
    thema: "psych",
    haeufigkeit: 1,
    alter: [17, 55],
    orte: ["strasse", "landstrasse"],
    kategorien: ["bruecke"],
    stelle: ["außen am Brückengeländer"],
    anrufer: ["passant", "lenker"],
    hintergrund: [],
    gefunden: true,
    geschehen: [
      "Auf der Brücke ist {P} über das Geländer geklettert und steht jetzt außen auf dem schmalen Rand.",
      "{Er} schaut hinunter. Wenn man {ihn} anspricht, sagt {er} nur, man soll weggehen.",
      "Du stehst ein paar Meter entfernt und traust dich nicht näher.",
    ],
    hergang: ["Da steht jemand außen am Brückengeländer und will runterspringen!"],
    seitMin: [2, 8],
    fest: { lage: "springen", ubg: "dringend", substanzen: "unbekannt", verwirrt: "unbekannt", ploetzlich: "unbekannt", psych_vorerkrankung: "unbekannt", blutung: "nein", gewalt: "nein", waffen: "nein", selbstverbrennung: "nein", krisenteam: "nein", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Unten ist der Fluss, ziemlich tief.", "Es bleiben schon Autos stehen."],
    verlauf: ["Du flüsterst fast, damit {er} dich nicht hört. Wenn man dich bittet, sprichst du ruhig mit {ihm}."],
    varianten: [{ id: "A", p: 1, sichtung: "gelb", lage: "akute Suizidgefahr, Person außen am Brückengeländer", bild: "{Er} steht außen am Brückengeländer und starrt nach unten, reagiert kaum auf Ansprache, die Polizei redet ruhig mit {ihm}.", braucht: "RS", partner: [{ art: "pol", grund: "Suizidgefahr – Verhandlung, Absperrung", blockiert: true, begleitung: true }, { art: "fw", grund: "Sicherung/Sprungpolster" }], symptom: "suizidalitaet", dringlichkeit: 20, buchung: "bu_psychische_krise_suizidalitaet" }],
  },

  // ---------------------------------------------------------------- Kellergasse: Gärgas im Weinkeller
  {
    id: "kellergasse_gaergas",
    name: "Gärgas im Weinkeller",
    thema: "gefahrstoff",
    haeufigkeit: 1,
    alter: [40, 80],
    geschlecht: "m",
    orte: ["feld", "haus"],
    kategorien: ["kellergasse"],
    stelle: ["im Weinkeller"],
    anrufer: ["partner", "kind", "nachbar"],
    hintergrund: [],
    geschehen: [
      "{P} ist in den Weinkeller hinunter, um nach dem gärenden Most zu schauen, und nicht mehr heraufgekommen.",
      "Von der Stiege aus siehst du {ihn} unten am Boden liegen, {er} rührt sich nicht.",
      "Die Kerze, die ihr immer mitnehmt, ist ausgegangen.",
    ],
    hergang: ["{P} liegt unten im Keller und rührt sich nicht – da ist sicher das Gärgas!"],
    seitMin: [2, 6],
    jahreszeit: ["herbst"],
    fest: { substanz: "gas", betroffene: "ja", mehrere_verletzte: "nein", sprachschw: "unbekannt", bw: "nein", at: "abnorm", anzahl_patienten: "1" },
    details: ["Du warst nicht unten, du stehst oben bei der Kellertür.", "Die Kellertür steht offen."],
    verlauf: ["Du willst unbedingt hinunter zu {ihm}. Wenn man dir sagt, du sollst oben bleiben, bleibst du oben."],
    varianten: [
      {
        id: "A",
        p: 1,
        sichtung: "rot",
        lage: "bewusstlos nach CO₂-Exposition im Gärkeller, nach Rettung durch Atemschutztrupp",
        bild: "{Er} liegt nach der Rettung aus dem Keller reglos vor der Kellertür, Feuerwehrleute mit Atemschutz stehen daneben.",
        braucht: "NA",
        partner: [{ art: "fw", grund: "Gärgas im Keller – Atemschutz", blockiert: true, eigenschutz: true }],
        symptom: "vergiftung_inhalativ", dringlichkeit: 30, buchung: "bu_co_vergiftung_tauchunfall",
      },
    ],
  },

  // ---------------------------------------------------------------- Hochstand: Jäger gestürzt
  {
    id: "hochstand_sturz",
    name: "Jäger vom Hochstand gestürzt",
    thema: "sturz",
    haeufigkeit: 1,
    alter: [35, 80],
    geschlecht: "m",
    orte: ["wald", "feld"],
    kategorien: ["hochstand"],
    stelle: ["unter dem Hochstand"],
    anrufer: ["begleiter", "selbst"],
    hintergrund: ["p:stoehnen"],
    geschehen: [
      "{P} ist beim Hinunterklettern vom Hochstand von der Leiter gerutscht, aus ungefähr drei Metern.",
      "{Er} liegt am Boden und hat starke Schmerzen im Rücken und im rechten Bein.",
      "Ihr seid im Revier, die nächste Forststraße ist ein paar hundert Meter entfernt.",
    ],
    hergang: ["Mein Jagdkollege ist vom Hochstand gefallen!"],
    hergangIch: ["Ich bin vom Hochstand gefallen, ich kann nicht aufstehen."],
    seitMin: [5, 20],
    fest: { schwer_pat: "nein", hoehe: "gross", verletzt: "ja", region: "mehrere", blutung_stark: "nein", fehlstellung: ["ja", "nein"], ohnmacht: "nein", aelter6h: "nein", umstand: "erschwert", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Das Gewehr ist entladen und liegt oben am Hochstand.", "Es wird langsam dunkel."],
    varianten: [{ id: "A", p: 1, sichtung: "gelb", lage: "Sturz aus 3 m, Verdacht auf Wirbelsäulen- und Beinverletzung, im Gelände", bild: "{Er} liegt am Waldboden unter der Hochstandleiter, stöhnt und hält sich Rücken und Bein.", braucht: "NA", symptom: "wirbelsaeulenverletzung_ohne_neurologische_ausfa", dringlichkeit: 20, buchung: "bu_polytrauma" }],
  },

  // ---------------------------------------------------------------- Wald: Forstarbeiter unter Baum
  {
    id: "forst_baum",
    name: "Forstarbeiter unter einem Baum",
    thema: "eingeklemmt",
    haeufigkeit: 1,
    alter: [25, 70],
    geschlecht: "m",
    orte: ["wald"],
    stelle: ["im Holzschlag"],
    anrufer: ["kollege", "partner"],
    hintergrund: ["p:schreien"],
    geschehen: [
      "Beim Baumfällen ist ein Stamm anders gefallen als geplant und hat {Pwen} am linken Unterschenkel eingeklemmt.",
      "Mit der Motorsäge allein bekommst du den Stamm nicht weg.",
      "{Er} ist wach und schreit vor Schmerzen.",
    ],
    hergang: ["{P} liegt unter einem Baum, das Bein ist eingeklemmt!"],
    seitMin: [3, 10],
    fest: { lage: "eingeklemmt", koerperteil: "mittel", sicher_betroffen: "ja", schwer_verletzt: "ja", verletzt: "ja", anz_eingeklemmt: "1", anz_verletzt: "1", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Wir sind mitten im Wald, das Auto steht unten an der Forststraße.", "Blut seh ich nicht viel."],
    varianten: [{ id: "A", p: 1, sichtung: "rot", lage: "Bein unter Baumstamm eingeklemmt, Unterschenkelfraktur, Schmerz", bild: "{Er} liegt im Holzschlag, das Bein unter einem Baumstamm, und schreit vor Schmerzen.", braucht: "NA", partner: [{ art: "fw", grund: "Person unter Baum eingeklemmt", blockiert: true }], symptom: "unterschenkelverletzung", dringlichkeit: 30, buchung: "bu_isolierte_extremitaetenverletzung" }],
  },

  // ---------------------------------------------------------------- Feld/Weingarten: Traktor umgestürzt
  {
    id: "traktor_umsturz",
    name: "Traktor umgestürzt",
    thema: "eingeklemmt",
    haeufigkeit: 1,
    alter: [30, 80],
    geschlecht: "m",
    orte: ["feld"],
    stelle: ["am Feldrand beim Graben", "am Hang im Weingarten"],
    anrufer: ["partner", "kind", "passant"],
    hintergrund: ["p:stoehnen"],
    geschehen: [
      "Der Traktor ist am Hang umgekippt, {P} liegt halb darunter.",
      "{Er} ist wach, kann sich aber nicht bewegen, das Becken steckt fest.",
      "Der Motor ist aus.",
    ],
    hergang: ["Der Traktor ist umgekippt, {P} liegt drunter!"],
    seitMin: [3, 10],
    fest: { lage: "unter_fahrzeug", koerperteil: "gross", sicher_betroffen: "ja", schwer_verletzt: "ja", verletzt: "ja", anz_eingeklemmt: "1", anz_verletzt: "1", bw: "ja", at: "abnorm", anzahl_patienten: "1" },
    details: ["Diesel rinnt aus.", "Zum Feld kommt man nur über den Güterweg."],
    varianten: [{ id: "A", p: 1, sichtung: "rot", lage: "unter Traktor eingeklemmt, Beckenverletzung, Schockzeichen", bild: "{Er} liegt blass und verschwitzt halb unter dem umgekippten Traktor, stöhnt und kann sich nicht bewegen, es riecht nach Diesel.", braucht: "NA", partner: [{ art: "fw", grund: "Person unter Traktor eingeklemmt", blockiert: true }], symptom: "polytrauma_ohne_sht", dringlichkeit: 30, buchung: "bu_polytrauma" }],
  },

  // ---------------------------------------------------------------- Radweg: Sturz eines Radfahrers
  {
    id: "radweg_sturz",
    name: "Radfahrer am Radweg gestürzt",
    thema: "sturz",
    haeufigkeit: 2,
    alter: [25, 80],
    orte: ["feldweg"],
    kategorien: ["radweg"],
    stelle: ["auf dem Radweg", "neben dem Radweg in der Wiese"],
    anrufer: ["begleiter", "passant", "selbst"],
    hintergrund: ["[variante=A] p:stoehnen?"],
    geschehen: [
      "{P} ist am Radweg auf Rollsplitt weggerutscht und über den Lenker gestürzt.",
      "{Er} hatte einen Helm auf, der ist gesprungen.",
      "[variante=A] {Er} hält sich die linke Schulter und kann den Arm nicht heben.",
      "[variante=B] {Er} weiß nicht mehr, was passiert ist, und fragt immer wieder dasselbe.",
    ],
    hergang: ["{P} ist mit dem Rad gestürzt, {er} liegt am Radweg!"],
    hergangIch: ["Ich bin mit dem Rad gestürzt, die Schulter tut voll weh."],
    seitMin: [3, 10],
    stunden: [8, 20],
    fest: { schwer_pat: "nein", hoehe: "boden", verletzt: "ja", blutung_stark: "nein", aelter6h: "nein", umstand: "keine", bw: "ja", at: "normal", anzahl_patienten: "1" },
    details: ["Da ist keine Straße in der Nähe, nur der Radweg.", "Das Rad ist kaputt."],
    varianten: [
      { id: "A", p: 0.7, sichtung: "gelb", lage: "Schlüsselbeinfraktur nach Radsturz", bild: "{Er} sitzt neben dem Rad am Radweg, hält den Arm an den Körper gepresst und kann ihn nicht heben, der Helm ist gesprungen.", braucht: "NFS", reichtNicht: 0.1, fest: { region: "extremitaet", fehlstellung: "ja", ohnmacht: "nein" }, symptom: "schluesselbeinverletzung", dringlichkeit: 20, buchung: "bu_isolierte_extremitaetenverletzung" },
      { id: "B", p: 0.3, sichtung: "gelb", lage: "Gehirnerschütterung nach Radsturz, Amnesie", bild: "{Er} sitzt mit gesprungenem Helm am Radweg, wirkt verwirrt und fragt immer wieder, was passiert ist.", braucht: "RS", fest: { region: "kopf", fehlstellung: "nein", ohnmacht: "ja" }, symptom: "kopfverletzung", dringlichkeit: 20, buchung: "bu_schweres_sht" },
    ],
  },
  // weitere Fälle (eigene Datei)
  ...FAELLE_NEU,
  ...FAELLE_SPEZIAL,
  ...FAELLE_SONDER,
  ...FAELLE_RUFHILFE,
  ...FAELLE_PAKET1,
  ...FAELLE_PAKET2,
  ...FAELLE_PAKET3,
];

// ------------------------------------------------------------------ Auswahl

export function fallVorlage(id: string | undefined): FallVorlage | undefined {
  return id ? alleFaelle(true).find((f) => f.id === id) : undefined;
}

export function fallVariante(f: FallVorlage, id: string): FallVariante | undefined {
  return f.varianten.find((v) => v.id === id);
}

/** Fall wählen (Häufigkeit, Uhrzeit, Jahreszeit, Wetter) */
/** Passt der Fall zu Jahreszeit, Uhrzeit und Wetter? */
function fallPasst(v: FallVorlage, ctx: { jahreszeit: string; stunde: number; temp: number; glatt: boolean }): boolean {
  if (v.jahreszeit && !v.jahreszeit.includes(ctx.jahreszeit as never)) return false;
  if (!tageszeitPasst(v.tageszeit, ctx.stunde)) return false;
  if (v.stunden) {
    const [a, b] = v.stunden;
    const drin = a <= b ? ctx.stunde >= a && ctx.stunde < b : ctx.stunde >= a || ctx.stunde < b;
    if (!drin) return false;
  }
  if (v.wetter === "hitze" && ctx.temp < 25) return false;
  if (v.wetter === "kaelte" && ctx.temp > 3) return false;
  if (v.wetter === "glatt" && !ctx.glatt) return false;
  return true;
}

export function fallWaehlen(ctx: { jahreszeit: string; stunde: number; temp: number; glatt: boolean }, rnd: () => number): FallVorlage | null {
  const passend = alleFaelle().filter((v) => fallPasst(v, ctx));
  if (!passend.length) return null;
  const sum = passend.reduce((s, v) => s + v.haeufigkeit, 0);
  let r = rnd() * sum;
  for (const v of passend) {
    r -= v.haeufigkeit;
    if (r <= 0) return v;
  }
  return passend[passend.length - 1];
}

export type Schwere = "harmlos" | "mittel" | "kritisch";

/** Schwere einer Variante: Dringlichkeit (10/20/30), sonst die Sichtung (grün/gelb/rot) */
export function schwereVon(v: FallVariante): Schwere {
  const d = v.dringlichkeit ?? (v.sichtung === "rot" ? 30 : v.sichtung === "gelb" ? 20 : 10);
  return d >= 30 ? "kritisch" : d >= 20 ? "mittel" : "harmlos";
}

/** Alle Fälle mit Ausgang, die jetzt passen (Jahreszeit, Uhrzeit, Wetter), mit Gewicht (Häufigkeit × Wahrscheinlichkeit) */
export function fallPaare(
  ctx: { jahreszeit: string; stunde: number; temp: number; glatt: boolean },
  komplikationen: "ruhig" | "normal" | "fordernd",
  ohne?: ReadonlySet<string>,
  vorlage: Vorlage = "standard",
): { f: FallVorlage; v: FallVariante; s: Schwere; w: number }[] {
  const faktor = komplikationen === "fordernd" ? 2 : komplikationen === "ruhig" ? 0.5 : 1;
  const alle = alleFaelle();
  // Themen je Spieltyp (Beta 72/73): alle Fälle eines Themas (bzw. einer Gruppe) zusammen haben ihren Anteil
  const thema = themaFaktoren(alle, vorlage);
  return alle
    .filter((f) => fallPasst(f, ctx) && !ohne?.has(f.id))
    .flatMap((f) => {
      const sum = f.varianten.reduce((x, v) => x + Math.max(0, v.p), 0) || 1;
      const tf = thema(gruppeVon(f));
      return f.varianten.filter((v) => v.p > 0).map((v) => ({ f, v, s: schwereVon(v), w: (f.haeufigkeit * tf * v.p * (kritischeVariante(v) ? faktor : 1)) / sum }));
    });
}

/**
 * Fall und Variante zusammen ziehen: zuerst die Schwere nach der Verteilung (z. B. 35/50/15),
 * dann unter den passenden Fällen nach Häufigkeit × Wahrscheinlichkeit der Variante.
 */
export function fallUndVariante(
  ctx: { jahreszeit: string; stunde: number; temp: number; glatt: boolean },
  verteilung: Record<Schwere, number>,
  komplikationen: "ruhig" | "normal" | "fordernd",
  rnd: () => number,
  ohne?: ReadonlySet<string>,
  vorlage: Vorlage = "standard",
): { f: FallVorlage; v: FallVariante } | null {
  // ohne: Fälle der letzten Einsätze (nicht derselbe Fall kurz hintereinander) – gibt es sonst keinen, gilt es nicht
  let paare = fallPaare(ctx, komplikationen, ohne, vorlage);
  if (!paare.length && ohne?.size) paare = fallPaare(ctx, komplikationen, undefined, vorlage);
  if (!paare.length) return null;
  const klassen = (["harmlos", "mittel", "kritisch"] as Schwere[]).filter((k) => paare.some((p) => p.s === k));
  const gew = klassen.map((k) => [k, Math.max(0, verteilung[k] ?? 0)] as const);
  const summe = gew.reduce((x, [, w]) => x + w, 0);
  let klasse: Schwere | null = null;
  if (summe > 0) {
    let r = rnd() * summe;
    for (const [k, w] of gew) if ((r -= w) <= 0) {
      klasse = k;
      break;
    }
    klasse ??= gew[gew.length - 1][0];
  }
  const auswahl = klasse ? paare.filter((p) => p.s === klasse) : paare;
  const ges = auswahl.reduce((x, p) => x + p.w, 0);
  let r = rnd() * ges;
  for (const p of auswahl) if ((r -= p.w) <= 0) return { f: p.f, v: p.v };
  const l = auswahl[auswahl.length - 1];
  return l ? { f: l.f, v: l.v } : null;
}

/** Ist die Variante „kritisch“ (rot oder mit Verschlechterung)? – für die Einstellung „Komplikationen“ */
function kritischeVariante(v: FallVariante): boolean {
  return v.sichtung === "rot" || (v.verlauf ?? []).some((e) => e.art === "verschlechterung");
}

/** Variante wählen; „Komplikationen“ verschiebt die Gewichte (fordernd = kritische Verläufe häufiger) */
export function varianteWaehlen(f: FallVorlage, komplikationen: "ruhig" | "normal" | "fordernd", rnd: () => number): FallVariante {
  const faktor = komplikationen === "fordernd" ? 2 : komplikationen === "ruhig" ? 0.5 : 1;
  const liste = f.varianten.filter((v) => v.p > 0).map((v) => [v, v.p * (kritischeVariante(v) ? faktor : 1)] as const);
  const sum = liste.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * sum;
  for (const [v, w] of liste) {
    r -= w;
    if (r <= 0) return v;
  }
  // alle Ausgänge auf 0 %: der erste
  return liste.at(-1)?.[0] ?? f.varianten[0];
}

/** Hinweise in den Texten, dass der Patient nicht einfach wach ist bzw. nicht normal atmet */
const NICHT_WACH = /bewusstlos|ansprechbar|reagiert(?! allergisch)|reaktion auf|keine reaktion|(?:keine|nicht|nimmer) antwort|antwortet (?:nicht|nimmer)|nicht wach|wach zu|halbwach|weckbar|wacht (?:nicht|nimmer)|nicht (?:mehr )?auf(?:wach|zuwach|gewacht|zuweck|weck)|benommen|schläfrig|verwirrt|desorientiert|somnolen|sopor|koma|getrübt|trübt|apathisch|teilnahmslos|weggetreten|bewusstsein|bewußt|krampf(?!art|ader)|reanim|stillstand|leblos|regungslos|reglos|bewegungslos|(?:rührt|bewegt) sich (?:nicht|nimmer|kaum)|augen (?:sind |hat (?:er|sie) )?(?:zu\b|geschlossen)|gcs\D{0,3}(?:[3-9]|1[0-4])\b|\btot\b|verstorben/i;
const NICHT_NORMAL = /atmet|atmung|atem|luft|röchel|schnapp|schnauf|keuch|japs|hechel|würg|verschluck|dyspno|apnoe|zyano|blau (?:angelaufen|im gesicht|um den mund)|(?:läuft|wird)(?: ganz)? blau|blaue? lippen|lippen (?:sind |ganz )*blau|erstick|(?:stück|bissen)[^.!?]{0,25} im hals|hals (?:steck|zugeschwollen|schwillt)|hyperventil|stridor|asthma|giemen|untergegangen|ertrunken|ertrink|(?:spo2|sättigung)\D{0,6}[1-8]\d\b|reanim|stillstand|leblos|\btot\b|verstorben/i;
/** … auch verneint oder nur teilweise: „nicht ganz bei Bewusstsein“, „kaum ansprechbar“ */
const NICHT_KLAR = /\b(?:nicht|nimmer|nie|kaum|schlecht|schwer|weder|bedingt|eingeschränkt|verzögert|zeitweise|schmerz\w*)(?: mehr| ganz| so| richtig| gut| voll| normal| wirklich| immer)* (?:ansprechbar|wach\b|orientiert|bei (?:vollem )?bewusstsein)|ansprechbar: ?nein/i;
/** Umgefallen, untergegangen …: Wie es ihm jetzt geht, ist damit nicht gesagt */
const ZWEIFEL_WACH = /ohnmächtig|ohnmacht|kollab|kollaps|synkop|zusammen(?:ge)?(?:brochen|brech|bricht|sackt|sunken|klappt)|umgekippt|umgefallen|untergegangen|ertrunken|ertrink/i;
/** Was heißt, dass er wach ist bzw. normal atmet */
const IST_WACH = /(?:keine?|ohne) (?:bewusstlosigkeit|bewusstseinsverlust|bewusstseinsstörung|bewusstseinstrübung)|nicht (?:bewusstlos|benommen|verwirrt|schläfrig)|\bansprechbar\b(?!: ?nein)|bei (?:vollem )?bewusstsein|bewusstsein(?: ist)? (?:klar|erhalten|unauffällig)|reagiert normal|bewusstseinsklar|\borientiert|gcs\D{0,3}15\b|\bwach\b(?! (?:zu|bekomm|krieg))/gi;
const ATMET_NORMAL = /(?:keine?|ohne) (?:atemnot|atembeschwerden|atemprobleme|luftnot)|(?:atmet|atmung)(?: ist)?(?: ganz)? (?:normal|ruhig|unauffällig|frei|gut|gleichmäßig|regelmäßig)|(?:be)?kommt (?:gut|normal) luft/gi;
/** … und was gar nichts heißt */
const EGAL = /nicht ohnmächtig|atemwege?(?: sind| ist)? frei/gi;
/** Themen, die selbst schon sagen, dass es am Bewusstsein bzw. an der Atmung fehlen kann */
const THEMA_WACH = new Set(["bewusstlos", "stillstand", "krampf", "ersticken", "wasser"]);
const THEMA_ATMUNG = new Set([...THEMA_WACH, "atemnot"]);

/**
 * Offene Grundfragen aus der Lage des Patienten beantworten: eine Person, wach, atmet normal (so sieht ihn auch die
 * Besatzung, siehe lageAusFall). Sonst wüsste der Anrufer nicht einmal, ob der Patient neben ihm wach ist. Klingen
 * die Texte des Falls nach etwas anderem, bleibt die Frage offen – der Editor weist darauf hin. Sagt schon das Thema
 * oder die Schwere (rot), dass es ernst ist, wird nur ergänzt, was ausdrücklich in den Texten steht.
 */
export function grundAntworten(f: FallVorlage, v: FallVariante, a: Antworten): void {
  if (f.ohnePatient || f.spezial) return;
  if (a.anzahl_patienten === undefined && a.anzahl === undefined && a.verletzte === undefined && a.mehrere_verletzte === undefined) a.anzahl_patienten = "1";
  if (v.tot || (a.bw !== undefined && a.at !== undefined)) return;
  const gilt = (t: string) => {
    const m = /^\[[^\]]*\bvariante(!?)=([^,\]]*)/.exec(t);
    return !m || m[2].split("|").includes(v.id) !== (m[1] === "!");
  };
  const roh = [v.lage, v.bild ?? "", ...[...(f.geschehen ?? []), ...(f.details ?? []), ...f.hergang, ...(f.hergangIch ?? [])].filter(gilt)].join(" . ").replace(EGAL, " ");
  const ohneWach = roh.replace(IST_WACH, " ");
  const ohneAtmung = roh.replace(ATMET_NORMAL, " ");
  const rot = v.sichtung === "rot";
  const nichtWach = NICHT_KLAR.test(roh) || NICHT_WACH.test(ohneWach);
  const wach = !nichtWach && (ohneWach !== roh || !(rot || THEMA_WACH.has(f.thema) || ZWEIFEL_WACH.test(roh)));
  if (a.bw === undefined && !v.wahr?.bw && wach) a.bw = "ja";
  // wer vielleicht nicht wach ist, atmet nur dann normal, wenn es dasteht
  const atmet = !NICHT_NORMAL.test(ohneAtmung) && (ohneAtmung !== roh || !(rot || THEMA_ATMUNG.has(f.thema) || (v.wahr?.bw ?? a.bw) !== "ja"));
  if (a.at === undefined && !v.wahr?.at && atmet) a.at = "normal";
}

// ------------------------------------------------------------------ Anleitungen am Telefon erkennen

const ANLEITUNG_MUSTER: [AnleitungTyp, RegExp][] = [
  ["druck_blutung", /(wunde|blut(?!verd|druck|zucker|wert|gerinn)|(?<!hand)tuch|(?<!hand)tücher|handt(?:uch|ücher)[^.?!]*\b(?:drück|drauf|darauf|fest\b|press\w* sie\b(?! (?:nicht|noch|kein)))|(?:drück|druck)\w*[^.?!]*handt(?:uch|ücher)|press\w* sie\b(?! (?:nicht|noch|kein))(?:(?! und )[^.?!,])*handt(?:uch|ücher)|verband|abbind|kompress|(drück|druck|press|halt)\w*[^.?!]*\bauf (den|die|das|ihren|seinen|ihre|seine) (finger|daumen|hand|arm|unterarm|oberarm|bein|fuß|zeh|kopf|stirn|stelle|schnitt|verletzung))/],
  // Rücken nur zusammen mit klopfen bzw. schlagen („legen Sie ihn auf den Rücken“ ist etwas anderes); der Heimlich-Griff auch umschrieben
  ["fremdkoerper", /((?:klopf|schlag|schläg|klaps|\bhau(?:en|t)?\b)(?:(?! und )[^.?!])*\brücken|\brücken(?:(?! und |,)[^.?!])*(?:klopf|schlag|schläg|klaps|hauen)|rückenschl|schulterbl|heimlich|oberbauch|umfass\w*[^.?!]*(?:bauch|zieh|drück)|(?:arme|hände) um (?:den|seinen|ihren) bauch|\bfaust\b[^.?!]*\bbauch|bäuchlings|kopf (nach )?(unten|tiefer)|über (?:den|ihren|dem|ihrem) (?:\S+ )?unterarm|(weiter|kräftig|fest) (zu )?husten|zum husten|husten lassen)/],
  ["reanimation", /(herzdruck|reanim|wiederbeleb|brustkorb|brustmitte|brustbein|hände[^.?!]*\bbrust|auf (die|seine|ihre) brust|drück|drueck|pump|mitzählen|defi|aed)/],
  ["seitenlage", /(seitenlage|auf die (?:linke |rechte )?seite|(?:dreh|leg|roll|kipp)\w*(?:(?!telefon|handy|hörer|kopf)[^.?!])*\bzur seite\b)/],
  ["oberkoerper_hoch", /(oberkörper|aufsetzen|hinsetzen|aufrecht|kutscher|sitzen)/],
  ["beine_hoch", /(\b(?:beine|füße)\b[^.?!,]*(?:\bhoch|anheb|\bheben|nach oben)|(?:heb|lager|leg)\w*[^.?!,]*\b(?:beine|füße)\b[^.?!,]*(?:\ban\b|\bhoch|höher|auf (?:einen|den) (?:sessel|stuhl|polster|hocker))|hochlagern)/],
  ["zucker", /(zucker|saft|cola|limo|trinken)/],
  ["spray", /(spray|inhal|hub|hübe)/],
  ["geburt", /(handtuch|handtücher|pressen|abtrocknen|nabelschnur|baby|neugeboren|warm halten)/],
  ["beruhigen", /(beruhig|ruhig|langsam|tief (ein|durch)|mit ihm atmen|mit ihr atmen|ein und aus)/],
  ["nicht_bewegen", /(nicht bewegen|liegen (lassen|bleiben)|nicht aufheben|zudecken|decke)/],
  ["absichern", /(warnblink|warndreieck|absicher|warnweste|von der straße)/],
  ["tuer", /(tür|schlüssel|eingang|einweis|aufsperren)/],
];

/** Welche Anleitung steckt in diesem Satz der Leitstelle? (nur bei Anweisungen bzw. Bitten; Verbote zählen nicht) */
export function anleitungAus(text: string, istAnweisung: boolean): AnleitungTyp[] {
  const t = text.toLowerCase();
  const bitte = istAnweisung || /\b(bitte|lassen sie|machen sie|legen sie|geben sie|drücken sie|können sie|könnten sie|versuchen sie|setzen sie|holen sie|bleiben sie)\b/.test(t);
  if (!bitte) return [];
  const typen = (x: string) => ANLEITUNG_MUSTER.filter(([, re]) => re.test(x)).map(([typ]) => typ);
  let out = typen(t);
  const z = verbotZerlegen(t);
  if (z) {
    const alle = out;
    out = typen(z.rest);
    // „nicht bewegen“, „nicht aufstehen lassen“ ist selbst die Anleitung
    if (z.verboten.includes("bewegen") && !out.includes("nicht_bewegen")) out.push("nicht_bewegen");
    // „nicht abbinden, nur fest drücken“: gedrückt wird auf die Wunde, nicht auf die Brust
    if (out.includes("reanimation") && !out.includes("druck_blutung") && alle.includes("druck_blutung") && !/brust|herzdruck|reanim|wiederbeleb/.test(z.rest)) out.unshift("druck_blutung");
  }
  // Handtücher: beim Baby gehören sie zur Geburt, sonst auf die Wunde
  // „Pressen Sie ein Handtuch drauf“ meint die Wunde, „sie soll pressen“ die Geburt
  const pressWunde = /press\w* sie\b(?! (?:nicht|noch|kein))(?:(?! und )[^.?!,])*(?:tuch|tücher|wunde|verband|kompress|stelle|drauf|darauf|\bauf (?:den|die|das|ihren|seinen|ihre|seine)\b)|handt[^.?!]*press\w* sie\b(?! (?:nicht|noch|kein))/.test(t);
  const baby = /baby|neugeboren|nabelschnur|abtrock|trockne|rubbel|geburt|entbind|handt[^.?!]*\bum (?:das|ihr) (?:kind|kleine)/.test(t) || (/pressen/.test(t) && !pressWunde);
  if (baby && out.includes("geburt") && !/wunde|blut|verband|kompress|drück|abbind/.test(t)) out = out.filter((x) => x !== "druck_blutung");
  if (!baby && out.includes("druck_blutung")) out = out.filter((x) => x !== "geburt");
  // Kühlen mit einem nassen Handtuch ist weder das eine noch das andere
  if (!baby && /kühl|(?:nass|feucht|kalt)\S* handt/.test(t)) out = out.filter((x) => x !== "geburt");
  // „Legen Sie das Baby auf den Unterarm und klopfen Sie“ ist keine Geburt
  if (out.includes("fremdkoerper") && !/geburt|entbind|nabelschnur|handt|abtrock|pressen/.test(t)) out = out.filter((x) => x !== "geburt");
  // „umfassen und fest in den Bauch drücken“ ist keine Herzdruckmassage
  if (out.includes("fremdkoerper") && !/brust|herz|reanim|wiederbeleb|pump|mitzähl|defi|aed/.test(t)) out = out.filter((x) => x !== "reanimation");
  // „drücken“ auf die Wunde ist keine Reanimation
  if (out.includes("druck_blutung")) out = out.filter((x) => x !== "reanimation");
  return out;
}

// ------------------------------------------------------------------ eigene und geänderte Fälle (Fall-Editor)

/**
 * Eigene Fälle (jeder kann sie anlegen) und Änderungen an eingebauten Fällen (nur mit Admin-Passwort im Editor)
 * liegen auf diesem Rechner; ausgeschaltete Fälle kommen im Spiel nicht vor.
 */
export interface FallSammlung {
  eigene: FallVorlage[];
  geaendert: Record<string, FallVorlage>;
  aus: string[];
}

const SAMMLUNG_KEY = "leitwerk.faelle";
const EINGEBAUT = new Map(FAELLE.map((f) => [f.id, f]));
let sammlung: FallSammlung = sammlungLaden();
const hoerer = new Set<() => void>();

function sammlungLaden(): FallSammlung {
  try {
    const j = JSON.parse(localStorage.getItem(SAMMLUNG_KEY) ?? "null") as Partial<FallSammlung> | null;
    if (j && typeof j === "object") return { eigene: Array.isArray(j.eigene) ? j.eigene : [], geaendert: j.geaendert && typeof j.geaendert === "object" ? j.geaendert : {}, aus: Array.isArray(j.aus) ? j.aus : [] };
  } catch {
    /* kein Speicher */
  }
  return { eigene: [], geaendert: {}, aus: [] };
}

/** false = nicht gespeichert, die Änderung gilt nur bis zum Beenden (der Spieler bekommt eine Meldung) */
function sammlungSpeichern(): boolean {
  const ok = merken(SAMMLUNG_KEY, JSON.stringify(sammlung));
  for (const h of hoerer) h();
  return ok;
}

/** Bei Änderungen benachrichtigen (gibt die Abmeldung zurück) */
export function faelleGeaendert(fn: () => void): () => void {
  hoerer.add(fn);
  return () => hoerer.delete(fn);
}

/** Alle Fälle: eingebaute (ggf. geändert) und eigene; ohne mitAus nur die eingeschalteten */
export function alleFaelle(mitAus = false): FallVorlage[] {
  const aus = new Set(mitAus ? [] : sammlung.aus);
  const out = FAELLE.map((f) => sammlung.geaendert[f.id] ?? f);
  for (const f of sammlung.eigene) if (!EINGEBAUT.has(f.id)) out.push(f);
  return out.filter((f) => !aus.has(f.id));
}

/** Original eines eingebauten Falls (undefined bei eigenen Fällen) */
export function eingebauterFall(id: string): FallVorlage | undefined {
  return EINGEBAUT.get(id);
}

export function istGeaendert(id: string): boolean {
  return !!sammlung.geaendert[id];
}

export function istFallAktiv(id: string): boolean {
  return !sammlung.aus.includes(id);
}

export function fallAktivSetzen(id: string, an: boolean): void {
  sammlung.aus = sammlung.aus.filter((x) => x !== id);
  if (!an) sammlung.aus.push(id);
  sammlungSpeichern();
}

/** Fall speichern: eingebaut → als Änderung neben dem Original, sonst als eigener Fall */
export function fallSpeichern(f: FallVorlage): void {
  if (EINGEBAUT.has(f.id)) sammlung.geaendert[f.id] = f;
  else {
    const i = sammlung.eigene.findIndex((x) => x.id === f.id);
    if (i >= 0) sammlung.eigene[i] = f;
    else sammlung.eigene.push(f);
  }
  sammlungSpeichern();
}

/** Eigenen Fall löschen bzw. Änderung an einem eingebauten verwerfen */
export function fallLoeschen(id: string): void {
  if (EINGEBAUT.has(id)) delete sammlung.geaendert[id];
  else {
    sammlung.eigene = sammlung.eigene.filter((x) => x.id !== id);
    sammlung.aus = sammlung.aus.filter((x) => x !== id);
  }
  sammlungSpeichern();
}

const PAKET_FORMAT = "leitwerk-faelle";

/** Fallpaket (JSON) mit den gewählten Fällen */
export function fallpaketExport(ids: string[]): string {
  const alle = alleFaelle(true);
  const faelle = ids.map((id) => alle.find((f) => f.id === id)).filter((f): f is FallVorlage => !!f);
  return JSON.stringify({ format: PAKET_FORMAT, version: 1, erstellt: new Date().toISOString(), faelle }, null, 2);
}

/** Grobe Formprüfung eines Falls aus einer Datei (null = in Ordnung) */
export function fallFormFehler(x: unknown): string | null {
  if (!x || typeof x !== "object") return "kein Fall";
  const f = x as Partial<FallVorlage>;
  const str = (v: unknown) => typeof v === "string";
  const strs = (v: unknown) => Array.isArray(v) && v.every(str);
  if (!str(f.id) || !f.id) return "ID fehlt";
  if (!str(f.thema)) return "Thema fehlt";
  if (!Array.isArray(f.alter) || f.alter.length !== 2 || !f.alter.every((n) => typeof n === "number")) return "Alter fehlt";
  if (!strs(f.orte) || !strs(f.stelle) || !strs(f.anrufer) || !strs(f.hergang)) return "Orte, Stelle, Anrufer oder Hergang fehlen";
  if (typeof f.haeufigkeit !== "number") return "Häufigkeit fehlt";
  if (!Array.isArray(f.varianten) || !f.varianten.length) return "keine Ausgänge";
  for (const v of f.varianten) {
    if (!v || typeof v !== "object" || !str(v.id) || typeof v.p !== "number" || !str(v.sichtung) || !str(v.lage) || !str(v.buchung)) return "Ausgang unvollständig";
    // Bedarf vor Ort: „braucht“, in Fallpaketen älterer Versionen „na“
    if (v.braucht === undefined && v.na === undefined) return "Ausgang unvollständig (Bedarf vor Ort fehlt)";
    if (v.braucht !== undefined && !KOMPETENZEN.includes(v.braucht)) return `Bedarf vor Ort unbekannt („${String(v.braucht)}“)`;
    if (v.na !== undefined && !NA_BEDARF.includes(v.na)) return `Notarzt-Bedarf unbekannt („${String(v.na)}“)`;
  }
  return null;
}

/**
 * Fallpaket einlesen. Eigene Fälle mit gleicher ID werden ersetzt; eingebaute nur mit Admin-Freigabe
 * (sonst kommt der Fall als eigener mit neuer ID dazu).
 */
export function fallpaketImport(text: string, admin: boolean): { neu: number; ersetzt: number; fehler: string[]; gespeichert: boolean } {
  const out = { neu: 0, ersetzt: 0, fehler: [] as string[], gespeichert: true };
  let j: unknown;
  try {
    j = JSON.parse(text);
  } catch {
    out.fehler.push("Die Datei ist kein gültiges JSON.");
    return out;
  }
  const liste = Array.isArray(j) ? j : (j as { format?: string; faelle?: unknown[] } | null)?.faelle;
  if (!Array.isArray(liste)) {
    out.fehler.push("Kein Fallpaket (es fehlt die Liste „faelle“).");
    return out;
  }
  const ids = new Set(alleFaelle(true).map((f) => f.id));
  for (const x of liste) {
    const fehler = fallFormFehler(x);
    const f = structuredClone(x) as FallVorlage;
    if (fehler) {
      out.fehler.push(`${(x as { name?: string; id?: string })?.name ?? (x as { id?: string })?.id ?? "?"}: ${fehler}`);
      continue;
    }
    if (EINGEBAUT.has(f.id)) {
      if (admin) {
        out.ersetzt++;
        sammlung.geaendert[f.id] = f;
        continue;
      }
      let n = 2;
      while (ids.has(`${f.id}_${n}`)) n++;
      f.id = `${f.id}_${n}`;
    }
    const i = sammlung.eigene.findIndex((e) => e.id === f.id);
    if (i >= 0) {
      sammlung.eigene[i] = f;
      out.ersetzt++;
    } else {
      sammlung.eigene.push(f);
      out.neu++;
    }
    ids.add(f.id);
  }
  out.gespeichert = sammlungSpeichern();
  return out;
}
