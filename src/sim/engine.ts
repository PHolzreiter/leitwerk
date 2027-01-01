/**
 * Simulationskern: Uhr, Fahrzeuge, Einsätze, Funkmeldungen.
 *
 * Der Zustand besteht nur aus einfachen Objekten, damit er später im Multiplayer
 * vom Host an die Mitspieler übertragen werden kann. Alle Eingriffe des Spielers
 * laufen über die öffentlichen Methoden (alarmieren, Adresse setzen, …).
 */
import { falscheAdresseZiehen } from "./falscheAdresse";
import { ohneKopf, absichtErkennen, fragtObBenoetigt, istQuittung, sagtEintreffzeit } from "./funkAbsicht";
import { funkSprechform, zahlenAlsZiffern } from "./funkErkennung";
import { fahrzeugAmAnfang, fahrzeugUngefaehr, fahrzeugZuName, kurzeRufnamen, ortAusDienststelle, redetUeber, rufnamen, rufnameUnklar } from "./funkname";
import { aktuelleSchicht, dienstEnde, imDienst, naechsterBeginn, type Schicht } from "./dienst";
import { nachKlick } from "../klick";
import { ACTIVE_CATEGORIES, bereicheVon, khAnkunft, khLandung, type Einsatzvorlage, type Hospital, type Station, type Vehicle, type Zufahrt } from "../data/model";
import { bestesKh, buchung, buchungName, eignung as khEignung, khVorschlaege, noeZuerst, type KhVorschlag } from "../data/klinik";
import { grundbelegungTick, platzFuer, RESSOURCE, ressourcenFuer, type BelegungMap } from "./khStatus";
import {  GS_SZENARIEN, type GsAnrufer, type GsOrt, type GsPatient, type NfStufe } from "./grossschaden";
import { verdachtFuer } from "./verdacht";
import { GsKern } from "./grossschadenLauf";
import { altersgruppeVon, dringlichkeitFuer, istZuweisung, symptom, symptomAusDiagnose, zuweisungId, type Dringlichkeit } from "../data/zuweisung";
import { store } from "../data/store";
import { streuung } from "../data/schema";
import { ACN_CODES, allCodes, findCode, hasCodes, istAcnCode, type Einsatzcode } from "./codes";
import { rendezvousPunkt } from "./rendezvous";
import { khImText, naechsterOrt, standortText, treffpunktGenau, treffpunktWort, zielImText } from "./funkOrte";
import { abwandeln } from "./funkVielfalt";
import { distanceM, erreichbar, flightRoute, geoStatus, randomAddresses, route, searchAddress, travelTimes, type LatLon, type Route } from "./geo";
import { generiereBesetzung, hatNFS, hoechsteQuali, rmTypVon, type Platz, type RmTyp } from "./crew";
import { defaultStufeFuer, raenge, stufeRaten, type Kategorie, type NotarztRegel, type Settings, type StatusKey, type StufeDef } from "./settings";
import {
  fahrFaktor,
  flugverbot,
  istNacht,
  jahreszeitVon,
  lageArt,
  lageVon,
  nextWetter,
  planAuffuellen,
  prognose,
  temperatur,
  wetterFortschreiben,
  wetterJetzt,
  wetterSetzen,
  WETTER_LABEL,
  echtBei,
  type EchtStunde,
  type PrognoseStunde,
  type Wetter,
  type WetterLage,
  type WetterOpt,
  type WetterWerte,
  LAGE,
} from "./weather";
import { bestimmeCode, codeGesperrt, fallZiehen, kapitelFuerAnrufer, kapitelVonCode, nfStufe, wahrheitFuer, type Antworten, type Schema } from "../abfrage/schema";
import { alterGeschaetzt, anruferWaehlen, flughafenAnrufer, rufhilfeSafe, stimmungZumFall, ortKandidaten, veraenderungText, zufallsName, type Anrufer } from "../abfrage/anrufer";
import { personaWaehlen } from "../abfrage/persona";
import { alleOrte, kategorienFuerOrtArt, ortGewicht, ortKategorie, poiKategorien } from "../data/orte";
import { ortAnStelle, ortPartner } from "../data/ortProfile";
import { ortRegeln } from "../abfrage/ortRegeln";
import { acnKurve, FUNKGRUPPE_ANTEIL, stufenAnteile, stufenKurven, VORLAGEN, vorlageVon, type Vorlage } from "./stufenKurven";
import { katKtOffen, katOffen, ortArtOffen } from "../data/ortZeiten";
import {  stellen, stellenInGruppe, stellenLaden, stelleBeschreibung, type Einsatzstelle } from "../data/einsatzstellen";
import { bezugFuer, fuellen, ORT_IM_FREIEN, stimmungAusVerlauf, szenarioBauen, altersPlausibel, sichtUnbekannt, vorlageFest, vorlageWaehlen, type AnruferTyp, type OrtArt, type OrtModus, type Szenario, type SzenarioVorlage } from "../abfrage/szenario";

/** Einsatzorte, die eine echte Einrichtung brauchen (sonst ruft z. B. eine Pflegekraft aus einem Wohnhaus an) */
/** Orte, die es im Gebiet geben muss (Einrichtung als POI bzw. Strecke/Fläche als Einsatzstelle) */
const ORT_NUR_MIT_POI: OrtArt[] = ["pflegeheim", "arzt", "schule", "bahnhof", "landstrasse", "autobahn", "feldweg", "wald", "berg", "ufer", "feld"];
/** Einsatzstellen ohne Hausnummer in der Nähe: Strecken und Flächen */
const STELLE_FLAECHE = new Set(["autobahn", "landstrasse", "feldweg", "radweg", "wald", "berg", "ufer", "weinberg", "feld", "hochstand", "kletterfels", "klettersteig"]);
/** Wie oft ein Fall an einem echten Ort (POI) spielt, wenn er auch woanders passieren kann */
const POI_ANTEIL: Partial<Record<OrtArt, number>> = { strasse: 0.25 };
/** Flughafen-Fälle pro Tag (bei normalem Aufkommen) – selten */
const FLUGHAFEN_PRO_TAG: [FlughafenArt, number][] = [
  ["landung", 0.6],
  ["flugzeug", 0.8],
  ["personal", 0.8],
];
/** Krankheitsbild, wie es die Crew bzw. die Kollegen melden */
const FLUG_BILD: Record<string, string> = {
  brustschmerz: "starke Brustschmerzen",
  schwangerschaft: "Wehen, die Geburt hat eingesetzt",
  schlaganfall: "Verdacht auf Schlaganfall",
  atemnot: "schwere Atemnot",
  bewusstlos: "ist zusammengebrochen",
  krampf: "hatte einen Krampfanfall",
  allergie: "allergische Reaktion",
  zucker: "Unterzucker, ist Diabetiker",
  krank: "fühlt sich sehr schlecht",
  sturz: "ist gestürzt",
  eingeklemmt: "ist eingeklemmt",
  verletzung: "hat sich verletzt",
  blutung: "blutet stark",
  hitze_kaelte: "Kreislaufprobleme",
  gefahrstoff: "Kontakt mit Gefahrgut",
  ruecken: "starke Rückenschmerzen",
  herz: "Herzprobleme",
};

const WORT_WEIBLICH = /\b(?:(?:ehe)?frau|dame|mutter|mama|oma|großmutter|tochter|schwester|tante|mädchen|schwangere|seniorin|freundin|kollegin|kundin|(?:bewohner|patient|nachbar|schüler|lehrer|fahrer|lenker|beifahrer|radfahrer|motorradfahrer|fußgänger|reiter|arbeiter|mitarbeiter|pensionist|urlauber|wander|besucher|partner)in)\b/i;
const WORT_MAENNLICH = /\b(?:(?:ehe)?mann|herr|vater|papa|opa|großvater|sohn|bruder|onkel|bub|bursche|senior|freund|kollege|kunde|bewohner|patient|nachbar|schüler|lehrer|fahrer|lenker|beifahrer|radfahrer|motorradfahrer|fußgänger|reiter|arbeiter|mitarbeiter|pensionist|urlauber|wanderer|besucher|partner)\b/i;
/** Geschlecht des Patienten aus der Meldung einer Einsatzvorlage („Bewohnerin …“) – nur, wenn es eindeutig ist */
function geschlechtAus(meldung: string): "m" | "w" | undefined {
  const w = WORT_WEIBLICH.test(meldung);
  return w === WORT_MAENNLICH.test(meldung) ? undefined : w ? "w" : "m";
}

/** Meldung der Flughafen-Leitstelle (nur, was gemeldet wurde) */
function flughafenMeldung(art: FlughafenArt, ortName: string, f: Fall, flug: Flug | null, flugNr: string, th: string): { meldung: string; bekannt: string[]; unbekannt: string } {
  const a = f.antworten;
  const alter = typeof a.alter === "number" ? a.alter : null;
  const w = a.geschlecht === "w";
  const person = alter !== null && alter < 14 ? `ein Kind, etwa ${jahreWort(Math.max(1, Math.round(alter)))}` : `${w ? "eine Frau" : "ein Mann"}${alter !== null ? `, etwa ${Math.round(alter / 5) * 5} Jahre` : ""}`;
  const reanimiert = a.at === "keine" || a.at === "agonal";
  const bw = reanimiert ? "atmet nicht normal, die Crew reanimiert" : a.bw === "nein" ? "reagiert nicht" : a.bw === "getruebt" ? "ist nur eingetrübt ansprechbar" : "ist wach";
  const bild = reanimiert ? "" : (FLUG_BILD[th] ?? "medizinischer Notfall");
  const zustand = [bild, bw].filter(Boolean).join(", ");
  if (art === "landung" && flug) {
    return {
      meldung: `Angekündigter Notfall an Bord von Flug ${flug.nummer} aus ${flug.von}: ${person}, ${zustand}. Landung voraussichtlich um ${hhmm(flug.landung)} auf Piste ${flug.piste}, das Flugzeug rollt dann auf die Abstellposition für Notfälle am Werft-Vorfeld. Bitte schicken Sie die Rettung zum Warteort bei der Feuerwehr-Wache 1.`,
      bekannt: ["bw", "at", "alter", "geschlecht"],
      unbekannt: "Das hat uns die Crew nicht gemeldet.",
    };
  }
  if (art === "flugzeug") {
    return {
      meldung: `Notfall an Bord von Flug ${flugNr}, ${ortName.replace(/^Flugzeug /, "Flugzeug ")}: ${person}, ${zustand}. Die Crew ist beim Patienten.`,
      bekannt: ["bw", "at", "alter", "geschlecht"],
      unbekannt: "Das hat uns die Crew nicht gemeldet.",
    };
  }
  return {
    meldung: `Notfall beim Personal, ${ortName}: ${person}, ${zustand}. Kollegen sind beim Verletzten und zeigen den Weg.`,
    bekannt: ["bw", "at", "alter", "geschlecht", "blutung", "eingeklemmt", "verletzung", "sturz", "hoehe", "schmerz"],
    unbekannt: "Das wissen wir nicht, das können die Kollegen vor Ort sagen.",
  };
}
import { SZENARIEN } from "../abfrage/szenarien";
import { ist, kapitelFuerThema, kapitelZuThema, merkmaleAusSchema, merkmaleInSchema, thema } from "../abfrage/themen";
import { istZusammengesetzt, wahrheitAnpassen } from "../abfrage/normalisieren";
import { abfrageBlock, abfrageSaetze } from "../abfrage/protokollText";
import {
  dauerDaten,
  EINRICHTUNG_LABEL,
  hhmm,
  hotlineAnrufer,
  khOrt,
  neueDaten,
  passt,
  sekLeer,
  zufallsDaten,
  type KtAuftrag,
  type KtDaten,
  type KtOrt,
  type KtPlan,
} from "./kt";
import { dauerOffen } from "./kt";
import { jahreWort, khWo, khWohin, minutenWort } from "./woerter";
import { codeInfo, codeVorschlag, istUeberstellung } from "./ktCodes";
import { amFlughafen, flugPlanen, HEALTH_CENTER, istFlughafenFz, istFlughafenZiel, kontrolleSek, MEDICAL_CENTER, mitKontrolle, NOTFALL_STAND, WARTEORT, type Flug } from "./flughafen";
import { PARTNER, PARTNER_ANZAHL, partnerArtVonTyp, partnerNoetig, partnerSchonDa, type PartnerArt, type PartnerGrund } from "./partner";
import { FUNKGRUPPEN, funkgruppe, funkgruppeVon, inFunkgruppe, mitteVon, type Funkgruppe } from "./funkgruppen";
import { echtwetterLaden } from "./echtwetter";
import { sekZufall } from "./sek";
import { bedarf, ereignisseEinplanen, istStillstand, lageAusFall, lageErzeugen, lagemeldungText, patientText, rtwBedarf, type Lage } from "./lage";
import { gruppeVon, THEMA_ANTEIL_JE } from "../abfrage/themaAnteil";
import { alleFaelle, anleitungAus, brauchtAusNa, brauchtVon, fallPaare, fallVariante, fallUndVariante, fallVorlage, grundAntworten, kompetenzRang, varianteWaehlen, type FallVariante, type FallVorlage, type Kompetenz } from "../abfrage/faelle";
import { nachrichtArt } from "../abfrage/runde";
import { nahFallZiehen, nahStufe, nahZusatz } from "./nahTest";

export const MIN = 60_000;
/** was die Besatzung funkt, wenn die Maßnahmen ihrer Stufe nicht reichen */
const MASSNAHME_REICHT_NICHT: Partial<Record<Kompetenz, string>> = {
  NFS: "Maßnahmen im Rahmen der Notfallkompetenz reichen nicht aus",
  NKV: "Therapie mit Venenzugang und Medikamenten reicht nicht aus",
  NKI: "unsere Maßnahmen reichen nicht aus",
};
const NF_NAME = { NA: "Notarzt", RTW: "Rettungsmittel", BIT: "BIT (Schwerlasttransport)", NFS: "NEF oder RTW-C (Notfallsanitäter)" } as const;

/**
 * Information der Leitstelle in Kurzform für die Quittung („Hier LEO, zur Info, laut Anrufer ist der Patient jetzt bewusstlos,
 * kommen“ → „laut Anrufer ist der Patient jetzt bewusstlos“) – aus Sicht der Besatzung („ihr/euch“ → „wir/uns“).
 */
function infoKurz(text: string): string {
  let t = ohneKopf(text.replace(/\s+/g, " ").trim())
    .replace(/^(zur info(rmation)?|info|hinweis|achtung|zusatzinfo(rmation)?|nachtrag|bitte beachten?|beachtet)\b[,:]?\s*/i, "")
    .replace(/[.!]+$/, "")
    .trim();
  t = t.split(/(?<=[.!?])\s+/)[0] ?? t;
  const w = t.split(/\s+/);
  if (w.length > 16) t = w.slice(0, 16).join(" ");
  t = ` ${t} `
    .replace(/ ihr /gi, " wir ")
    .replace(/ euch /gi, " uns ")
    .replace(/ eure /gi, " unsere ")
    .replace(/ euer /gi, " unser ")
    .replace(/ euren /gi, " unseren ")
    .trim();
  return t.replace(/^\w/, (c) => c.toLowerCase());
}

/** Storno/Endegrund je Fahrzeug (Paul 15.11.2026) – steht bei den erledigten Einsätzen, leer = mit Transport */
// 1.0.2 (Paul 20.12.2026): dazu „abbestellt vor Ort“, „abbestellt durch Anrufer/Patient“ und „Patient nicht angetroffen“
// (getrennt vom Fehleinsatz ohne Einsatzgrund) – so unterscheiden es auch übliche Einsatzprotokolle.
export type Endegrund = "uebergabe" | "storno" | "abbestelltVorOrt" | "abbestelltAnrufer" | "revers" | "belassung" | "verstorben" | "nichtAngetroffen" | "fehleinsatz";
export const ENDEGRUND_TEXT: Record<Endegrund, string> = {
  uebergabe: "Übergabe an anderes Einsatzmittel",
  storno: "Storno durch Leitstelle",
  abbestelltVorOrt: "Abbestellt durch Einsatzmittel vor Ort",
  abbestelltAnrufer: "Abbestellt durch Anrufer/Patient",
  revers: "Patient verweigert Mitfahrt",
  belassung: "Untersuchung/Behandlung ohne Transport",
  verstorben: "NACA 7: Patient verstorben",
  nichtAngetroffen: "Patient nicht angetroffen",
  fehleinsatz: "Fehleinsatz",
};
/** Kurze Erklärung je Endegrund (Auswahlliste, Hilfe) */
export const ENDEGRUND_HILFE: Record<Endegrund, string> = {
  uebergabe: "Ein anderes Fahrzeug (RTW, Notarzt, Hubschrauber) hat den Patienten übernommen",
  storno: "Die Leitstelle hat das Fahrzeug abbestellt oder für einen anderen Einsatz abgezogen",
  abbestelltVorOrt: "Die Besatzung vor Ort hat das Fahrzeug abbestellt (z. B. Notarzt nicht mehr nötig)",
  abbestelltAnrufer: "Der Anrufer oder Patient hat den Einsatz abgesagt",
  revers: "Der Patient lehnt den Transport ab und unterschreibt einen Revers",
  belassung: "Der Patient wurde untersucht bzw. behandelt und bleibt vor Ort",
  verstorben: "Der Notarzt hat den Tod festgestellt",
  nichtAngetroffen: "Am Einsatzort war kein Patient (schon weg, nicht auffindbar)",
  fehleinsatz: "Es gab keinen Einsatzgrund (z. B. Alarm aus Versehen)",
};
/** Wie ein Einsatz ausging, nach Wichtigkeit: das erste, das bei einem Fahrzeug vorkommt, gilt für den Einsatz */
export const ENDEGRUND_RANG: Endegrund[] = ["verstorben", "revers", "belassung", "nichtAngetroffen", "fehleinsatz", "abbestelltAnrufer", "abbestelltVorOrt", "storno", "uebergabe"];
/** Ausgang eines ganzen Einsatzes (1.0.2): Transport, ein Grund ohne Transport, nur Storno oder nur Übergabe */
export type EinsatzAusgang = Endegrund | "transport";
export function einsatzAusgang(e: Pick<Einsatz, "endegrund" | "fahrzeuge" | "kh" | "gs" | "gsKind" | "zustand">): EinsatzAusgang | null {
  if (e.gsKind || e.gs) return null;
  const g = Object.values(e.endegrund ?? {});
  // ein Grund ohne Transport geht vor (Revers, Belassung, verstorben, nicht angetroffen, Fehleinsatz, abgesagt)
  const kein = ENDEGRUND_RANG.slice(0, 6).find((x) => g.includes(x));
  if (kein) return kein;
  // Krankenhaus gebucht, aber jedes Fahrzeug vorher abgezogen: niemand hat den Patienten hingebracht
  if (e.kh) return g.includes("storno") && e.fahrzeuge.every((id) => e.endegrund?.[id]) ? "storno" : "transport";
  if (!g.length) return null;
  if (g.every((x) => x === "storno" || x === "abbestelltVorOrt")) return g.includes("storno") ? "storno" : "abbestelltVorOrt";
  return g.includes("uebergabe") ? "uebergabe" : null;
}
export const AUSGANG_TEXT: Record<EinsatzAusgang, string> = { ...ENDEGRUND_TEXT, transport: "Transport ins Krankenhaus" };

/** Partner nur als Bitte (Krisenintervention, Berg-/Wasserrettung ohne die es auch geht): einmal fragen, keine Folgen */
function partnerNurBitte(x: PartnerGrund): boolean {
  return x.art === "ki" || ((x.art === "berg" || x.art === "wasser") && !x.blockiert);
}
/** So lange wartet die Besatzung auf den BIT, dann transportiert sie selbst */
const BIT_WARTEN = 35 * MIN;

export interface Ort extends LatLon {
  label: string;
}

/** Fahrt entlang einer Route; times sind bereits auf Sondersignal umgerechnet. */
export interface Fahrt {
  coords: [number, number][];
  times: number[];
  start: number;
  dauer: number;
  /** Hubschrauber: Sekunde, ab der er über dem Einsatzort kreist, und ab der er landet */
  kreisAb?: number;
  landungAb?: number;
  /** mit Sondersignal (Blaulicht) */
  blau?: boolean;
}

export type Phase =
  | "frei"
  | "ausruecken"
  | "anfahrt"
  | "suche"
  | "vorOrt"
  | "warteKH"
  | "transport"
  | "uebergabe"
  | "rueckfahrt"
  | "routing"
  /** Gewalt/Waffen: Fahrt in den Bereitstellungsraum und Warten dort, bis die Polizei den Einsatzort sichert */
  | "bereitstellung"
  | "wartetBR"
  | "ktFahrt"
  | "ktHalt"
  | "ktReinigung"
  /** Rendezvous: Fahrt zum Treffpunkt mit dem NEF bzw. Warten/Übergabe dort */
  | "rendezvous"
  | "treffpunkt"
  /** NEF: Fahrt ins Krankenhaus, um den Notarzt abzuholen, und Warten, bis er eingestiegen ist */
  | "naAbholung"
  | "naEinstieg";

/** Art des Fahrzeugs aus den Stammdaten: Anzeige-Typ, Großraum, ohne Blaulicht */
function fzArt(v: Vehicle, rmTyp: RmTyp): { typ: string; gross: boolean; ohneBlaulicht: boolean; ersatzFuer?: string; modell: string } {
  const typ = (v.typ || rmTyp).trim();
  const istKtwB = /^KTW-?B$/i.test(typ.replace(/\s+/g, ""));
  const gross = v.aufbau ? v.aufbau === "gross" : rmTyp === "RTW-C";
  const ersatzFuer = v.ersatzFuer?.trim() || undefined;
  return {
    typ: istKtwB ? "KTW-B" : rmTyp === "RTW-C" ? "RTW-C" : rmTyp === "RTW" ? "RTW" : rmTyp === "NEF" && ersatzFuer ? "NEF Luftrettung" : typ,
    gross,
    ohneBlaulicht: istKtwB,
    ersatzFuer,
    modell: modellVon(v, rmTyp, gross, typ, ersatzFuer),
  };
}

/** 3D-Modell eines Fahrzeugs */
export function modellVon(v: Pick<Vehicle, "funkrufname" | "modell">, rmTyp: RmTyp, gross: boolean, typ: string, ersatzFuer?: string): string {
  const zufall = (a: string, b: string) => (streuung(`${v.funkrufname}#modell`) < 0.5 ? a : b);
  switch (rmTyp) {
    case "RTW":
    case "RTW-C":
      return gross || rmTyp === "RTW-C" ? "crafter" : "t6hoch";
    case "KTW":
      return v.modell === "t6hoch" || v.modell === "sprinter_kurz" ? v.modell : zufall("t6hoch", "sprinter_kurz");
    case "NEF":
      return ersatzFuer || /luftrettung/i.test(typ) ? "tiguan" : "t6";
    case "BEL":
      return v.modell === "passat" || v.modell === "t6" ? v.modell : zufall("passat", "t6");
    case "EL ÖBB":
      return "caddy";
    case "SKTW":
      return "sprinter_lang";
    case "SRTW":
    case "SNAW":
      return "sprinter_gross";
    case "NAW":
      return "crafter";
    case "BIT":
      return "man";
    case "NAH":
    case "ITH":
      return "ec135";
    case "ACN":
      return "passat";
    default:
      return "t6hoch";
  }
}

export interface SimFahrzeug {
  /** wann dieses Fahrzeug zuletzt alarmiert wurde (Spielzeit; Plausibilität am Funk) */
  alarmiertUm?: number | null;
  id: string;
  funkrufname: string;
  kurzname: string;
  kategorie: Vehicle["kategorie"];
  /** Rettungsmitteltyp (RTW-C, RTW, KTW, NEF, NAH) */
  rmTyp: RmTyp;
  besetzung: Platz[];
  stationId: string;
  stationName: string;
  heim: LatLon;
  lat: number;
  lon: number;
  status: StatusKey;
  phase: Phase;
  phaseEnde: number | null;
  einsatzId: string | null;
  fahrt: Fahrt | null;
  nachtflug: boolean;
  /** begleitet den Transport (NEF/NAH bei kritischen Einsätzen) */
  begleitet: boolean;
  /** Leitstelle hat eine Lagemeldung beim Eintreffen angefordert */
  lagemeldungAngefordert?: boolean;
  /** seit wann vor Ort (für die Zwischenmeldung) */
  vorOrtSeit?: number | null;
  zwischenGemeldet?: boolean;
  /** Transport per Funk angekündigt */
  transportGemeldet?: boolean;
  /** technischer Defekt: nicht einsatzbereit bis */
  defektBis?: number | null;
  /** KT auf der Wache alarmiert: quittiert um (Status „Alarmiert und quittiert“) */
  quittUm?: number | null;
  /** Spielzeit der letzten Alarmierung (NEF rückt bei gleichzeitiger Alarmierung nach dem RTW aus) */
  alarmUm?: number;
  /** Blaulicht an (Fahrt mit Sondersignal; bleibt am Einsatzort an, wenn mit Blaulicht angefahren) */
  blaulicht?: boolean;
  /** Typ zur Anzeige (z. B. „KTW-B“, „RTW“) */
  typ?: string;
  /** Großraum-Fahrzeug (VW Crafter) */
  gross?: boolean;
  /** KTW-B (Zivildienst): fährt ohne Blaulicht */
  ohneBlaulicht?: boolean;
  /** laufende Schicht (Kennung) – ändert sich beim Schichtwechsel */
  schicht?: string | null;
  /** laut Dienstplan nicht im Dienst */
  ausserDienst?: boolean;
  /** echtes Dienstende (für den Hinweis eine Stunde vorher) */
  dienstEnde?: number | null;
  /** außer Dienst: nächster Dienstbeginn */
  dienstBeginn?: number | null;
  /** Schichtwechsel bzw. Dienstende fällig, aber noch nicht auf der Dienststelle (gewechselt wird nur dort) */
  wechselOffen?: "wechsel" | "ende" | null;
  /** über der Dienstzeit für diesen Einsatz vorgemerkt – wird erst nach dem Anfunken alarmiert */
  ueberzeitFuer?: string | null;
  /** Ersatz-NEF eines Hubschraubers (dessen Funkrufname): nur angemeldet, wenn der nicht fliegen kann */
  ersatzFuer?: string;
  /** NEF: Notarzt wird in diesem Krankenhaus abgeholt (ID) */
  naAbholung?: string;
  /** Notarzt sitzt im NEF (abgeholt) */
  naAnBord?: boolean;
  /** NEF holt den Notarzt ab: bis dahin (Zeit) soll es „zum Berufungsort“ fahren – Abholen gehört zur Ausrückzeit (Beta 72) */
  naFrist?: number | null;
  /** nach dem Abholen: eigentliches Ziel */
  nachNa?: { ziel: LatLon; phase: Phase; blau: boolean } | null;
  /** Rückfahrt bringt zuerst den Notarzt ins Krankenhaus */
  naZurueck?: boolean;
  /** Besatzung zu Fuß unterwegs (Fahrzeug steht auf der Straße, Patient abseits) */
  fuss?: Fussweg | null;
  /** NAH im Großeinsatz: das Team wird vom Bereitstellungsraum zum Einsatzort gebracht (Ankunft um) */
  gsFussBis?: number | null;
  /** NAH im Großeinsatz: der Hubschrauber steht im Bereitstellungsraum, das Team ist am Einsatzort */
  gsAmBr?: boolean;
  /** Computer-NAH im Großeinsatz: Patient ist (mit dem Fahrzeug) beim Hubschrauber im Bereitstellungsraum */
  gsPatBr?: boolean;
  /** Spieler-NAH im Sammelruf der Einsatzleitung: Gespräch, in dem er sich melden soll */
  gsRufOffen?: number | null;
  /** eigentliches Ziel der Fahrt (Haus/Patient), wenn das Fahrzeug auf der Straße davor stehen bleibt */
  fussZiel?: LatLon | null;
  /** 3D-Modell (t6hoch, crafter, t6, tiguan, passat, caddy, sprinter_kurz/_lang/_gross, man, ec135) */
  modell?: string;
  /** Hubschrauber vom Spiel abgemeldet, weil er nicht fliegen kann (meldet sich bei Flugwetter wieder an) */
  flugAbgemeldet?: boolean;
  /** Strecke wird gerade berechnet: wohin es geht (nach dem Laden eines Spielstands fährt das Fahrzeug dorthin weiter) */
  fahrtZiel?: { ziel: LatLon; phase: Phase; blau: boolean } | null;
  /** aus den Leitstellendaten gelöscht: macht den laufenden Einsatz noch fertig und verschwindet dann */
  geloescht?: boolean;
  /** DispoMobil (Großschaden): bucht am Einsatzort die Krankenhäuser, transportiert nie */
  dispoMobil?: boolean;
  /** Spieler-NAH: wird von einem Mitspieler geflogen (das Programm wartet auf seine Status und Entscheidungen) */
  pilot?: PilotInfo | null;
  /**
   * Standort auf Anweisung der Leitstelle (Paul 15.11.2026): „halten“ = am aktuellen Ort warten (höchstens bis), danach
   * weiter wie vorher; „verlegt“ = zur Gebietsabdeckung an einem anderen Ort bzw. einer anderen Dienststelle, bis zum
   * nächsten erledigten Auftrag oder „zurück zur Dienststelle“; „richtung“ = nach dem Abziehen in Richtung des nächsten Einsatzes.
   */
  standort?: { art: "halten" | "verlegt" | "richtung"; ziel?: (LatLon & { label: string; funk: string }) | null; bis?: number | null; unterwegs?: boolean; danach?: { art: "verlegt"; ziel: LatLon & { label: string; funk: string } } | null } | null;
  /** Krankentransport-Plan (vorgemerkte bzw. laufende Fahrten) */
  kt?: (KtPlan & {
    reinigen?: boolean;
    wartetAuf?: string | null;
    wartetKt?: string | null;
    wartetSeit?: number | null;
    /** am Abholort mehr als 30 min zu früh: Frage an die Leitstelle (Transport-ID), warten oder frei melden */
    fruehFrage?: string | null;
  }) | null;
}

/** Was der Pilot am Berufungsort mit dem Patienten vorhat */
export type PilotPlan =
  /** selbst transportieren, Ziel frei gewählt (wird immer genehmigt) */
  | { art: "transport"; hospitalId: string; grund?: string }
  /** Patient an den RTW übergeben (mit oder ohne Notarzt im RTW); der Pilot kann das Krankenhaus gleich buchen */
  | { art: "uebergabe"; naMit: boolean; hospitalId?: string; grund?: string }
  /** kein Transport: Patient bleibt vor Ort (Belassung), Revers, verstorben oder Fehleinsatz – wird der Endegrund */
  | { art: "kein"; grund: PilotKeinGrund };

/** Gründe für „kein Transport“ beim Spieler-NAH (Paul 15.11.2026: wie die Endegründe der Leitstelle) */
export type PilotKeinGrund = "kein" | "revers" | "tot" | "fehleinsatz";
export const PILOT_KEIN: { id: PilotKeinGrund; t: string; s: string; g: Endegrund }[] = [
  { id: "kein", t: "Untersuchung/Behandlung ohne Transport", s: "Patient bleibt vor Ort (Belassung)", g: "belassung" },
  { id: "revers", t: "Patient verweigert Mitfahrt", s: "Revers unterschrieben", g: "revers" },
  { id: "tot", t: "NACA 7: Patient verstorben", s: "Tod durch den Notarzt festgestellt", g: "verstorben" },
  { id: "fehleinsatz", t: "Fehleinsatz", s: "kein Patient, kein Einsatzgrund", g: "fehleinsatz" },
];

/** Spieler-NAH: ein Mitspieler fliegt diesen Hubschrauber über das Piloten-Interface */
export interface PilotInfo {
  pid: string;
  name: string;
  /** Spielzeit der Übernahme */
  seit: number;
  /** nicht verbunden seit (echte Zeit, ms) – nach einer Minute übernimmt wieder der Computer */
  offlineSeit?: number | null;
  /** Entscheidung am Berufungsort */
  plan?: PilotPlan | null;
  /** Übungsflug ohne Flugsimulator: Ziel des laufenden Flugs */
  flugZiel?: string | null;
  /** zuletzt aus dem Flugsimulator: Höhe/über Grund (Fuß), Kurs, Knoten, am Boden, Triebwerk; um = echte Zeit (ms) */
  sim?: PilotSimDaten | null;
  /** Pilot erlaubt den Zeitraffer (steht am Berufungsort oder Krankenhaus am Boden) */
  zeitOk?: boolean;
}

export interface PilotSimDaten {
  hoehe: number;
  agl: number;
  kurs: number;
  kts: number;
  amBoden: boolean;
  motor: boolean;
  um: number;
}

/** Daten aus dem Flugsimulator gelten so lange als aktuell (echte Zeit) */
export const PILOT_SIM_FRISCH_MS = 10_000;

/** Status, die der Pilot selbst drückt (Ziffern wie beim RTW) */
export const PILOT_STATUS: StatusKey[] = ["alarmiert", "zumBO", "amBO", "zumZO", "amZO", "freiFunk", "freiWache", "bereitschaft"];

/** Nach so langer Zeit ohne Verbindung übernimmt der Computer den Hubschrauber wieder */
export const PILOT_OFFLINE_MS = 60_000;

/** Fahrzeugvorschlag für einen Krankentransport oder eine Überstellung */
export interface KtVorschlag {
  fz: SimFahrzeug;
  /** mitfahrendes NEF (Notarzt-Überstellung mit RTW/SRTW) */
  begleit: SimFahrzeug | null;
  sekunden: number | null;
  hinweis: string | null;
  losSpaetestens: number | null;
  /** nur Ersatz (Regelrettungsdienst), wenn nichts Passendes frei ist */
  ersatz: boolean;
  rang: number;
  /** NEF: fährt nur als Notarzt-Begleitung zu einem Transportfahrzeug mit */
  nurBegleit?: boolean;
}

export interface Vorschlag {
  fz: SimFahrzeug;
  /** Zeit bis zum Eintreffen inkl. Ausrücken (s), null = nicht erreichbar */
  sekunden: number | null;
  hinweis: string | null;
  /** fährt gerade einen Krankentransport ohne Patient (wird beim Alarmieren abgezogen) */
  kt?: boolean;
}

export interface Protokoll {
  zeit: number;
  text: string;
  /** Spieler, der es ausgelöst hat (Multiplayer) */
  von?: string;
}

/** Fall aus dem Abfrageschema (Kapitel, wahre Antworten, Code) */
export interface Fall {
  kapitel: string;
  antworten: Antworten;
  code: string;
  /** Fallgeschichte (Vorlage) und gewählter Ort */
  vorlage?: string;
  ortArt?: OrtArt;
  /** genaue Kategorie des echten Ortes (Freibad, Bahnhof, Tierpark …) */
  ortKat?: string;
  /** der Ort hat gerade zu – es passiert draußen davor */
  geschlossen?: boolean;
  /** Fall aus dem Fallkatalog (faelle.ts) mit der gezogenen Variante */
  katalog?: { id: string; variante: string };
  /** Wahrheit, die das Schema nicht abfragen kann (z. B. Schnappatmung bei „atmet normal: ja/nein“) – für Anrufer und Lage */
  roh?: Antworten;
}

/** So heißt der Ort beim Anrufer */
const ORT_LABEL: Record<OrtArt, string> = {
  wohnung: "Wohnung",
  haus: "Einfamilienhaus",
  garten: "Garten",
  pflegeheim: "Pflegeheim",
  strasse: "Straße / Gehsteig im Ort",
  geschaeft: "Geschäft",
  lokal: "Lokal",
  arbeit: "Arbeitsplatz",
  baustelle: "Baustelle",
  schule: "Schule",
  sport: "Sportplatz",
  freizeit: "Freizeitanlage",
  natur: "im Freien, abseits der Straße",
  wasser: "am Wasser (Badeplatz)",
  auto: "im Auto",
  arzt: "Arztpraxis",
  bahnhof: "Bahnhof",
  landstrasse: "Landstraße (außerorts)",
  autobahn: "Autobahn / Schnellstraße",
  feldweg: "Feld-, Forst- oder Radweg",
  wald: "im Wald",
  berg: "am Berg",
  ufer: "am Fluss- oder Seeufer",
  feld: "auf dem Feld / im Weingarten",
};

/** Name einer unauffälligen Stelle: „Bahnübergang an der L14“, „Brücke B32 über Kamp“, „Kellergasse Bühl“ */
function stellenName(kat: string, name: string): string {
  const n = name.includes("_") ? "" : name.trim();
  const art = kat === "kellergasse" ? "Kellergasse" : (ortKategorie(kat)?.label ?? kat).split(" / ")[0];
  if (!n) return art;
  if (n.toLowerCase().includes(art.toLowerCase().slice(0, 6))) return n;
  if (kat === "bahnuebergang" || kat === "kreisverkehr") return `${art} an der ${n}`;
  return `${art} ${n}`;
}

/** Gemeinde aus einer Adresse („Hauptstraße 3, 3500 Krems“ → „Krems“) */
function gemeindeVon(adresse: string): string {
  const m = adresse.match(/\d{4}\s+([^,()]+)/) ?? adresse.match(/,\s*([^,()]+)\s*$/);
  return (m?.[1] ?? "").trim() || "dem Ort";
}

/**
 * Fall eines anderen Kapitels als Anforderung durch Arzt/Pflege (Kapitel 33) ausdrücken:
 * Hauptbeschwerde → „Grund der Anforderung“, Zustand und Patient bleiben gleich.
 */
function alsAnforderung33(schema: Schema, f: Fall): Fall | null {
  const k33 = kapitelZuThema("anforderung_arzt", schema);
  if (!k33) return null;
  const a = f.antworten;
  const GRUND: Record<string, string> = { brustschmerz: "herz", herz: "herz", atemnot: "atmung", schlaganfall: "neuro", zucker: "bz", blutung: "blutung", sturz: "sturz", krampf: "neuro", allergie: "atmung", ersticken: "atmung" };
  const t = thema(f.kapitel, schema);
  let grund = GRUND[t] ?? "transport";
  // wer schlecht Luft kriegt, wird nicht als „nur Transport“ angefordert
  if (grund === "transport" && a.at === "abnorm") grund = "atmung";
  if (a.bw === "nein" || a.bw === "getruebt") grund = grund === "transport" ? "bewusstsein" : grund;
  if (t === "sturz" && a.umstand && !/boden/.test(String(a.umstand))) grund = "transport";
  const fest: Antworten = { anforderer: "normal", grund };
  for (const id of ["alter", "geschlecht", "bw", "at", "anzahl_patienten"]) if (a[id] !== undefined) fest[id] = a[id];
  if (grund === "transport") {
    fest.dringlichkeit = "sofort";
    fest.transportart = a.bw === "ja" && a.at === "normal" ? "sitzend" : "liegend";
  }
  const z = fallZiehen(schema, k33, Math.random, 0, fest);
  if (!z || z.ergebnis.pfad[0] !== k33 || codeGesperrt(schema, z.ergebnis.code)) return null;
  return { ...f, kapitel: k33, antworten: z.antworten, code: z.ergebnis.code };
}

/** Medizinisch plausibel? (z. B. keine Geburt mit 60, keine Schwangerschaft beim Mann) */
export function plausibel(kapitel: string, a: Antworten, codeName: string): boolean {
  const alter = typeof a.alter === "number" ? a.alter : null;
  const schwanger =
    thema(kapitel) === "schwangerschaft" ||
    a.problem === "geburt" ||
    (a.schwanger !== undefined && a.schwanger !== "nein" && a.schwanger !== "unbekannt") ||
    /schwanger|geburt|eklampsie|wehen|fruchtwasser|postpartal|entbind/i.test(codeName);
  if (schwanger && (a.geschlecht === "m" || (alter !== null && (alter < 14 || alter > 46)))) return false;
  if (/\bMann\b|Hoden|Prostata/.test(codeName) && a.geschlecht === "w") return false;
  if (/\bFrau(en)?\b/.test(codeName) && a.geschlecht === "m") return false;
  return true;
}

/** Wetter macht manche Notrufe häufiger: Hitze → Hitzenotfälle, Badeunfälle; Kälte → Unterkühlung, Infekte; Glätte → Stürze, Unfälle */
export function wetterFaktor(kap: string, temp: number, lage: WetterLage, wind = 0): number {
  const art = lageArt(lage);
  const glatt = lage === "eisregen" || (temp < 1 && (art === "schnee" || art === "regen" || art === "nebel"));
  const sturm = wind >= 45 || lage === "unwetter";
  const nass = art === "regen" || art === "gewitter";
  switch (thema(kap)) {
    case "hitze_kaelte":
      return temp >= 30 ? 6 : temp >= 26 ? 3 : temp <= -5 ? 5 : temp <= 0 ? 3 : temp <= 5 ? 1.2 : 0.15;
    case "wasser":
      return temp >= 28 ? 3.5 : temp >= 23 ? 2 : temp < 12 ? 0.3 : 1;
    case "allergie":
      return temp >= 20 ? 1.6 : temp < 5 ? 0.6 : 1;
    case "tierbiss":
      return temp >= 18 ? 1.3 : temp < 3 ? 0.7 : 1;
    case "gefahrstoff":
      return temp <= 0 ? 2.2 : temp <= 6 ? 1.5 : 0.8;
    case "atemnot":
      return (temp <= 0 ? 1.5 : temp >= 30 ? 1.3 : 1) * (lage === "hochnebel" ? 1.3 : 1);
    case "infekt":
      return temp <= 5 ? 2.2 : temp >= 22 ? 0.4 : 1;
    case "krank":
    case "bewusstlos":
      return temp >= 30 ? 1.5 : temp >= 27 ? 1.2 : 1;
    case "sturz":
      return (lage === "eisregen" ? 3 : glatt ? 1.8 : 1) * (sturm ? 1.3 : 1);
    case "verletzung":
      return sturm ? 1.6 : glatt ? 1.3 : 1;
    case "verkehrsunfall":
      return (lage === "eisregen" ? 2.6 : glatt ? 2 : lage === "nebel" ? 1.5 : lage === "starkregen" || lage === "unwetter" ? 1.5 : nass ? 1.3 : 1) * (sturm ? 1.3 : 1);
    case "strom":
      return art === "gewitter" ? 6 : 1;
    default:
      return 1;
  }
}

/** Kapitel für einen neuen Fall aus dem Abfrageschema: Anteil in % je Spieltyp (Beta 72/73) */
function kapitelZiehen(schema: Schema, faktor: (kap: string) => number = () => 1, vorlage: Vorlage = "standard"): string {
  const kaps = Object.keys(schema.kapitel);
  const gewicht = THEMA_ANTEIL_JE[vorlage];
  const g = (k: string) => (gewicht[thema(k, schema)] ?? 1) * faktor(k);
  const sum = kaps.reduce((s, k) => s + g(k), 0);
  let r = Math.random() * sum;
  for (const k of kaps) {
    r -= g(k);
    if (r <= 0) return k;
  }
  return kaps[0];
}

/** Passt der gezogene Fall zum Wetter? (Hitze-/Kältenotfall, Blitzschlag) */
function passtZumWetter(kap: string, a: Antworten, codeName: string, temp: number, lage: WetterLage): boolean {
  if (thema(kap) === "hitze_kaelte" || /Hitze|Kälte|Unterkühl|Erfrier|Sonnenstich/i.test(codeName)) {
    const kalt = a.art === "kaelte" || /Kälte|Unterkühl|Erfrier/i.test(codeName);
    if (kalt && temp > 12) return Math.random() < 0.05;
    if (!kalt && temp < 18) return Math.random() < 0.05;
  }
  if (/Blitz/i.test(codeName) && lageArt(lage) !== "gewitter") return Math.random() < 0.1;
  return true;
}

/** Ein Funkspruch („Hier LEO …“, „LEO von 75/001 kommen“) */
export interface FunkSpruch {
  zeit: number;
  /** Funkrufname des Fahrzeugs oder „LEO“ */
  von: string;
  text: string;
  /** Disponent, der für LEO gesprochen hat */
  wer?: string;
  /** von der KI formuliert („ki“) oder fester Text („fest“) */
  quelle?: "ki" | "fest";
  /** von einem Menschen gesprochen und live übertragen (Sprechfunk) – nicht noch einmal vorlesen */
  stimme?: boolean;
  /** echte Zeit (ms) – Reihenfolge im Funk-Chat */
  echt?: number;
}

/** Wer gerade am Sprechfunk sendet (Sprechtaste gedrückt) */
export interface FunkSendet {
  pid: string;
  name: string;
  /** Gespräch, in das gesprochen wird (null = Leitstelle spricht frei, der Text entscheidet) */
  gId: number | null;
  /** Rufname („C2“) bzw. „LEO“ */
  von: string;
  /** echte Zeit (ms) */
  seit: number;
  /** Sprechgruppe (null = normale TETRA-Gruppe, „gs“ = Großeinsatz) */
  gruppe?: Sprechgruppe;
  /** Ziel des Piloten (Leitstelle oder RTW) */
  ziel?: "leo" | "rtw";
  /** Kennung der Sendung (Sprechtaste): Loslassen gibt nur genau diese Sendung frei */
  sid?: string;
}

/**
 * Satz, den eine Besatzung als Nächstes sagt. Den Inhalt bestimmt das Programm (fest);
 * formuliert wird er von der KI beim Gesprächsführer – kommt bis `bis` (echte Zeit) nichts, gilt der feste Text.
 */
export interface FunkAusstehend {
  /** wer spricht (Rufname) */
  von: string;
  art: FunkAnliegen | "antwort" | "frage" | "satz";
  /** ganzer fester Funkspruch („Hier 75/001, …, kommen“) */
  fest: string;
  /** worauf geantwortet wird (Funkspruch der LEO bzw. der Gegenstelle) */
  frage?: string;
  /** Gegenstelle beim Funk zwischen zwei Fahrzeugen */
  an?: string;
  /** echte Zeit (ms), ab der der feste Text gesprochen wird */
  bis: number;
  /** passiert, wenn der Satz gesprochen ist */
  aktion?: FunkAktion;
}

/** Was ein Funkspruch auslöst: Storno an das NEF/den NAH (Computer) bzw. an den Hubschrauber eines Piloten */
export type FunkAktion = "nefStorno" | "naStornoPilot";

export type FunkAnliegen = "lage" | "nachforderung" | "storno" | "kh" | "adresse" | "info";

/** Funkgespräch zwischen LEO und einem Fahrzeug (bzw. zwischen zwei Fahrzeugen, LEO hört mit) */
export interface FunkGespraech {
  /** die Besatzung hat zurückgefragt („verstehe ich richtig, …?“) – die nächste Antwort von LEO bestätigt oder verneint */
  rueckfrage?: { art: "storno" | "dritteStorno"; wer?: string } | null;
  id: number;
  fzId: string;
  funkname: string;
  einsatzId: string | null;
  /** wartet = Fahrzeug will funken, der Kanal ist belegt (oder es wird telefoniert); ruft = Fahrzeug ruft LEO;
   *  sprechwunsch = dreimal gerufen, keine Antwort; leoWartet = LEO will rufen, der Kanal ist belegt;
   *  leoRuft = LEO ruft das Fahrzeug; offen = verbunden; direkt = zwei Fahrzeuge funken miteinander;
   *  mithoeren = ein Fahrzeug fragt, ob LEO mitgehört hat; mensch = Sprechfunk zwischen Menschen (Pilot ↔ Leitstelle, Pilot ↔ RTW) */
  status: "wartet" | "ruft" | "sprechwunsch" | "leoWartet" | "leoRuft" | "offen" | "ende" | "direkt" | "mithoeren" | "mensch";
  seit: number;
  /** ruft: nächster Wiederholungsruf; leoRuft: Fahrzeug meldet sich */
  naechster: number | null;
  rufe: number;
  anliegen: { art: FunkAnliegen; text: string } | null;
  fuehrer: Bearbeiter | null;
  sprueche: FunkSpruch[];
  /** freie Frage der Leitstelle – Antwort kommt von der KI des Gesprächsführers */
  wartetAufKi?: boolean;
  /** dringender Ruf (Nachforderung, Verschlechterung, Eigenschutz) – steht oben */
  dringend?: boolean;
  /** Funk von Fahrzeug zu Fahrzeug: Gegenstelle (fzId/funkname = wer ruft) */
  an?: { fzId: string; funkname: string } | null;
  /** noch zu sprechende Sätze (Funk von Fahrzeug zu Fahrzeug) */
  ablauf?: FunkSatz[];
  /** am Ende fragt dieses Fahrzeug, ob LEO mitgehört hat (Wiederholung) */
  mithoeren?: { von: string; text: string } | null;
  /** Funk läuft in echter Zeit: letzter Funkspruch bzw. nächster Schritt (ms) */
  echtLetzt?: number;
  echtNaechster?: number | null;
  /** seit wann das Fahrzeug funken will (echte Zeit, für die Reihenfolge) */
  echtSeit?: number;
  /** nächster Satz der Besatzung (wird gerade formuliert) */
  ausstehend?: FunkAusstehend | null;
  /** wartet, weil telefoniert wird (Hinweiston) */
  wegenTelefon?: boolean;
  /** LEO will rufen (Kanal war belegt): Anruf und gleich danach diese Durchsage */
  leoRuf?: { text: string; nachricht?: string; inhalt?: string } | null;
  /** das Anliegen des Fahrzeugs ist schon durchgegeben */
  anliegenGesagt?: boolean;
  /** Sprechfunk: Menschen sprechen selbst (Pilot ↔ Leitstelle; mit „an“: Pilot ↔ RTW, der RTW antwortet über die KI) */
  mensch?: boolean;
  /** wartet, weil ein Spieler-NAH am Einsatzort ist (dann funkt kein anderes Fahrzeug dieses Einsatzes) */
  wegenNah?: boolean;
  /** eigener Kanal (Großschaden-Sprechgruppe): belegt den normalen Funk nicht */
  kanal?: "gs" | "gs2";
  /** Großschaden: Meldungen der Einsatzleitung in diesem Gespräch (kommen in den Reiter Großeinsatz, sobald gesagt) */
  gsMeldungen?: { art: "sicht" | "lage" | "info" | "nachforderung" | "notiz"; text: string }[];
  /** äußerst dringend (Reanimation, Gefahr für die Besatzung): darf zwischen zwei Funksprüchen eines anderen Gesprächs rufen */
  notfall?: boolean;
  /** echte Zeit (ms), bis der letzte Funkspruch dieses Gesprächs gesprochen ist (Kanal belegt) */
  sprichtBis?: number;
  /** wie oft die Besatzung in diesem Gespräch nichts verstanden hat */
  unklar?: number;
  /** Sprechfunk mit einem Piloten: das Bodenfahrzeug (an) will ihm das sagen, sobald er sich meldet */
  rtwWill?: { text: string; aktion?: FunkAktion; versuche: number } | null;
  /** Sammelruf: wartet auf die Meldung des Spieler-NAH (bis echte Zeit) */
  gsWarte?: { fzId: string; bis: number } | null;
  /** Sammelruf: diese Spieler-NAH haben sich nicht gemeldet – werden danach einzeln gerufen */
  gsVerpasst?: string[];
  /** Einzelruf an einen Spieler-NAH nach dem Sammelruf (nicht noch einmal) */
  gsNachruf?: boolean;
}

/** Satz im Funk zwischen zwei Fahrzeugen; aktion passiert, wenn er gesprochen ist */
export interface FunkSatz {
  von: string;
  text: string;
  /** genau so sprechen (nicht von der KI umformulieren) */
  fest?: boolean;
  aktion?: FunkAktion;
  /** Sammelruf: hier soll sich der Spieler-NAH (Fahrzeug-ID) selbst melden – ca. 10 s warten */
  wartePilot?: string;
}

export interface Nachforderung {
  art: "NA" | "RTW" | "BIT" | "NFS";
  anzahl: number;
  seit: number;
  von: string;
  erinnert: number;
  erledigt: boolean;
  /** so oft schon erinnert (Paul 15.11.2026: nach 5 Minuten, danach alle 10 Minuten) */
  erinnerungen?: number;
}

export interface ChatNachricht {
  /** laufende Nummer (fehlt in älteren Spielständen) */
  nr?: number;
  zeit: number;
  von: string;
  text: string;
}

/** Nummer der letzten Nachricht: wächst auch dann weiter, wenn die ältesten schon wegfallen (0 = noch keine) */
export function letzteChatNr(chat: { nr?: number }[] | undefined): number {
  return chat?.at(-1)?.nr ?? chat?.length ?? 0;
}

export interface AnrufNachricht {
  zeit: number;
  /** echte Uhrzeit (ms) – für den Gesprächsexport */
  echt?: number;
  /** wie die Antwort entstand (KI oder feste Antwort) */
  quelle?: "ki" | "fest";
  von: "leitstelle" | "anrufer" | "system";
  text: string;
  /** Name des Disponenten (bei „leitstelle“) */
  wer?: string;
}

/** Notruf als Anruf mit Abfrage (nur mit importiertem Abfrageschema) */
export interface Anruf {
  status: "klingelt" | "aktiv" | "gehalten" | "verpasst" | "beendet";
  /** Simulationszeit des letzten Statuswechsels */
  seit: number;
  /** gehalten: so lange wartet der Anrufer, dann legt er auf */
  haltenBis?: number | null;
  /** klingelt bis (danach legt der Anrufer auf) */
  klingelBis: number;
  /** verpasst: ruft um diese Zeit wieder an */
  rueckrufUm: number | null;
  versuche: number;
  /** Leitstelle hat zurückgerufen */
  rueckruf: boolean;
  /** KT-Hotline: der Anrufer will nur wissen, wo der Transport bleibt (der Auftrag ist längst aufgenommen) */
  nurNachfrage?: boolean;
  angenommenVon: Bearbeiter | null;
  gespraech: AnrufNachricht[];
  /** Antworten der Abfrage (vom Calltaker angeklickt) */
  antworten: Antworten;
  kapitel: string | null;
  /** Kapitel kam automatisch aus „Wer ruft an?“ (Grund für den Hinweis); null = selbst gewählt */
  kapitelAuto?: string | null;
  /** „Wer ruft an?“-Wert, aus dem das Kapitel automatisch kam */
  kapitelVor?: string | null;
  extra: { aufwertung: string | null; zusatz: string | null; polizei: boolean };
  /** vorläufiger Code und Reanimationshinweis aus der Abfrage */
  ergebnis: { code: string; reanimation: boolean } | null;
  /** Folgeanruf: das sagt der Anrufer, sobald angenommen wird */
  folge?: string | null;
  /** Handy-Ortung (AML/GPS oder Funkzelle) */
  ortung?: { status: "laeuft" | "fertig"; fertigUm: number; lat?: number; lon?: number; radius?: number; art?: string } | null;
}

/** Wer einen Einsatz gerade bearbeitet (Multiplayer) */
export interface Bearbeiter {
  pid: string;
  name: string;
}

export interface Einsatz {
  id: string;
  nummer: string;
  erstellt: number;
  zustand: "neu" | "offen" | "laufend" | "abgeschlossen";
  /** Wahrheit der Simulation – für den Disponenten verborgen */
  wahr: {
    lat: number;
    lon: number;
    adresse: string;
    code: string;
    patientAlter: number;
    transport: boolean;
    /** Zuweisung (Symptom, Dringlichkeit, Altersgruppe) – ergibt sich erst beim Patienten */
    verdacht?: string;
    /** Verdachtsdiagnose (Buchungs-ID aus klinik.json), aus der die Zuweisung entsteht */
    diagnose?: string;
    /** Fallkatalog: Transportverweigerung geprüft bzw. Revers unterschrieben */
    reversGeprueft?: boolean;
    /** einmal gewürfelt: Der Patient möchte nicht mitfahren (gilt nur, solange er wach und nicht rot ist) */
    reversWunsch?: boolean;
    revers?: boolean;
    /** Fehleinsatz (Paul 15.11.2026): am Einsatzort kein Patient – Grund für den Funkspruch */
    fehleinsatz?: string | null;
    /** veraltet (ältere Spielstände) */
    abteilung?: string;
    rtwBuchtSelbst: boolean;
    /** Wahrheit für den Anrufer (Abfrageschema) */
    abfrage?: {
      kapitel: string;
      antworten: Antworten;
      code: string;
      anrufer: Anrufer;
      lage: string;
      ortUnbekannt?: boolean;
      szenario?: Szenario;
      verlauf?: string[];
      /** was der Anrufer auf Anweisung schon macht (Seitenlage, Druck auf die Wunde …) */
      massnahmen?: string[];
      /** schon gegebene Anleitungen (Art#) und verbrauchte einmalige Abweichungen (Art:id) */
      anleitungGesagt?: string[];
      /** Herzdruckmassage: Runden und schon Gesagtes (Rückfrage, Erschöpfung, Schnappatmung, Lautsprecher, Ablöse) */
      rea?: { runden: number; gesagt: string[] };
      /** Stimmung im Gespräch (0 ruhig … 3 panisch) und wie viele Veränderungen schon eingerechnet sind */
      stimmung?: { stufe: number; verlauf: number; beruhigt: boolean; hektischBei?: number; hochSeit?: number; hektischZahl?: number };
      /** genauere Wahrheit, als das Schema abfragen kann (fremdes Codesystem) */
      roh?: Antworten;
      /** Bewusstsein/Atmung zu Gesprächsbeginn (vor einer Veränderung) – für den Vergleich im Export */
      antwortenAnfang?: Antworten;
    };
    /** Verborgene Lage: Patienten und ihr Verlauf */
    lage?: Lage;
    /** Großschaden: was wirklich passiert ist (Patienten, Anrufer, Ort) */
    gs?: GsWahr;
  };
  /** Was gemeldet wurde (später: Ergebnis der Notrufabfrage) */
  meldung: { text: string; adresse: string; adresseFalsch: boolean };
  /** Platz für das spätere Abfrageschema (Calltaker) */
  abfrage: Record<string, string> | null;
  /** Eingaben des Disponenten */
  code: string | null;
  /** dispo = vom Disponenten gewählt (die Abfrage überschreibt ihn dann nicht mehr) */
  codeQuelle: "dispo" | "abfrage" | null;
  adresse: Ort | null;
  zusatz: string;
  infoRtw: string;
  /** automatisch aus der Abfrage (Geschlecht, Alter, B, A) – steht vorne in infoRtw */
  infoAuto?: string;
  /** der Disponent hat die ganze Zeile („83w B+ A~ // …“) selbst geändert: die Abfrage schreibt nicht mehr hinein */
  infoManuell?: boolean;
  infoIntern: string;
  bo: Ort | null;
  zo: Ort | null;
  /** grund = Buchung (Verdachtsdiagnose, ID aus klinik.json) */
  kh: { hospitalId: string; grund: string; durch: "dispo" | "rtw" | "nah"; zeit: number } | null;
  /** Besatzung bittet um Buchung und nennt die Verdachtsdiagnose */
  khAnfrage: { verdacht: string; seit: number; von: string; voranmeldung?: string | null; erinnert?: boolean } | null;
  /** von der Besatzung genannte Verdachtsdiagnose (sichtbar) */
  verdacht?: string | null;
  rueckrufGemacht: boolean;
  /** „extern“: von einer externen Stelle fertig aufgenommen (Rufhilfe) – nur noch zu disponieren, kein Rückruf */
  aufnahme?: "extern";
  /** vom Calltaker aufgenommene Rückrufnummer */
  telefon?: string;
  adressePruefen: boolean;
  /** so oft hat eine Besatzung an der eingetragenen Adresse keinen Patienten gefunden */
  adresseFalsch?: number;
  /** ein Patient: Fahrzeug (ID), das ihn vom Einsatzort weggebracht hat – für die anderen ist niemand mehr da */
  patientWeg?: string | null;
  /** der Notarzt hat den Tod festgestellt (Zeitpunkt) */
  todFestgestellt?: number | null;
  fahrzeuge: string[];
  protokoll: Protokoll[];
  bearbeiter?: Bearbeiter | null;
  anruf?: Anruf | null;
  /** offene Nachforderungen der Besatzung (Notarzt, weitere RTW) */
  nachforderungen?: Nachforderung[];
  /** Einsatz einer Nachbarzone (vom Kollegen dort angelegt und disponiert) */
  fremd?: { zone: string; rtwText?: string };
  /** BIT kam nicht: Besatzung transportiert selbst */
  bitVerzicht?: boolean;
  /** Wer transportiert bei NAH + RTW: Funkrufname-ID des NAH, "" = der RTW (einmal je Einsatz entschieden) */
  nahEntscheid?: string;
  /** seit wann der RTW auf die Entscheidung bzw. das Eintreffen des NAH wartet */
  nahWartenSeit?: number | null;
  /** RTW hat den Notarzt (auch den Spieler-NAH) storniert – danach bucht er wieder selbst */
  naStorniert?: boolean;
  /** Spieler-NAH hat den Patienten ohne Notarztbegleitung an den RTW übergeben: der fährt ohne Notarzt, niemand fordert einen nach */
  naFreigegeben?: boolean;
  /** zuletzt ins Protokoll geschriebene Abfrage (Erstaufnahme, Änderungen) */
  abfrageStand?: { antworten: Antworten; kapitel: string | null; code: string | null } | null;
  /** letzte „Änderung“ im Protokoll (Eintrag, Stand davor): weitere Änderungen kurz danach kommen in denselben Eintrag */
  abfrageAenderung?: { idx: number; stand: { antworten: Antworten; kapitel: string | null; code: string | null } } | null;
  /** alarmierte Partner-Organisationen (Zeitpunkt der Alarmierung) */
  partner?: Partial<Record<PartnerArt, number>>;
  /** erstes Fahrzeug der Organisation am Einsatzort (Zeitpunkt) */
  partnerDa?: Partial<Record<PartnerArt, number>>;
  /** Bereitstellungsraum (Gewalt/Waffen): Rettungsdienst wartet dort, bis die Polizei den Einsatzort sichert */
  br?: Ort | null;
  /** Polizei hat den Einsatzort gesichert (Zeitpunkt) bzw. meldet ihn gesichert um … */
  boSicher?: number | null;
  boSicherUm?: number | null;
  /** Lagemeldung kommt ein paar Minuten nach dem Eintreffen */
  lageGeplant?: { um: number; fzId: string; angefordert: boolean; erstes: boolean } | null;
  /** die Besatzung wartet mit dem Patienten auf den Notarzt (seit, schon über Funk gemeldet) */
  naWarten?: { seit: number; gemeldet: boolean; rv?: "rechnet" | "nein" | null } | null;
  /** wann die Besatzung entschieden hat, ob sie einen Notarzt braucht (Nachforderung bzw. Storno erst nach dem Anschauen) */
  naEntscheidUm?: number | null;
  naEntschieden?: boolean;
  /** die Leitstelle hat gesagt, dass kein Notarzt in Reichweite ist: die Besatzung wartet noch kurz, dann ohne Notarzt */
  naKeiner?: { seit: number } | null;
  /** zuletzt durchgegebene Lagemeldung (gegen doppeltes Melden derselben Lage) */
  lageGemeldet?: { fzId: string; text: string; um: number } | null;
  /** die Besatzung vor Ort wartet auf den Notarzt, den die Leitstelle angekündigt hat (Funk „NEF ist alarmiert“) */
  naAngekuendigt?: { um: number; wer: string } | null;
  /** zuletzt an fehlende Partner erinnert */
  partnerErinnert?: number;
  /** Partner-Nachforderung über Funk: wann zuletzt erinnert, wie oft (Polizei/Feuerwehr, Paul 15.11.2026) */
  partnerNf?: Partial<Record<PartnerArt, { erinnert: number; n: number }>>;
  /** Storno/Endegrund je Fahrzeug (Fahrzeug-ID → Grund) – automatisch gesetzt, vom Disponenten änderbar */
  endegrund?: Record<string, Endegrund>;
  /** Fahrzeuge, deren Endgrund der Disponent (bzw. der Pilot) selbst gewählt hat – die Automatik überschreibt ihn nicht */
  endegrundHand?: string[];
  /** letztes Fahrzeug im Gespräch storniert, der Patient ist aber schon versorgt: mit dem Auflegen abschließen */
  endeNachGespraech?: boolean;
  /** mehrere Patienten: so viele Transportfahrzeuge sind schon mit einem Patienten abgefahren */
  abfahrten?: number;
  /** Nachforderung eines KTW (Patient verschlechtert sich im Krankentransport): was gebraucht wird */
  ktHilfe?: { braucht: "NA" | "NFS"; ktwId: string; ktId: string; grund?: string; weiterImKtw?: boolean } | null;
  /** Rendezvous: RTW fährt dem (zu weit entfernten) NEF entgegen, Treffpunkt unterwegs */
  rendezvous?: { rtwId: string; nefId: string; punkt: Ort; status: "anfahrt" | "treffen" | "fertig"; bis?: number | null } | null;
  /** Besatzung hat gefragt, ob der Hubschrauber verfügbar ist (Rufname, z. B. „C2“) – LEOs Antwort wird verstanden */
  heliFrage?: string | null;
  /** Flughafen: Patient im Medical Center, Überstellung (KT-Auftrag) ins passende Klinikum angelegt */
  mcUeberstellung?: string | null;
  /** Flughafen-Fall (die Flughafen-Leitstelle ruft an): Art, Ort und bei angekündigten Notfällen der Flug */
  flughafen?: { art: FlughafenArt; ortKat: string; flug?: Flug | null } | null;
  /** Großschaden: Ablauf (Bereitstellungsraum, Einsatzleitung, Meldungen, Patienten) */
  gs?: GsLauf | null;
  /** Großschaden: ein Patient als eigener Einsatz (Buchung und Transport; in der Einsatzliste nicht zu sehen) */
  gsKind?: { parent: string; nr: number; naMit: boolean; stirbtUm?: number | null; naNoetig?: boolean; naWartet?: number | null } | null;
  /** weiterer Notruf zu einem Großschaden (Einsatz-ID des ersten Notrufs) */
  gsZu?: string | null;
  /** mit diesem Einsatz zusammengelegt (zweiter Anruf zum selben Ereignis) */
  zusammengelegt?: string | null;
  /** weitere Anrufe, die hier zusammengelegt wurden */
  weitereAnrufe?: { zeit: number; id: string; nummer: string }[];
}

/** Großschaden: Wahrheit */
export interface GsWahr {
  szenario: string;
  titel: string;
  art: string;
  sicht: string;
  gefahren: string[];
  zufahrt: string;
  patienten: GsPatient[];
  unverletzt: number;
  partner: PartnerArt[];
  fwMin: [number, number];
  start: number;
  ort: GsOrt;
  /** Thema des Abfragekapitels (verkehrsunfall, brand …) */
  thema: string;
  anrufer: GsAnrufer[];
  /** weitere Anrufe: geplant um, Index in anrufer, erzeugter Einsatz */
  anrufe: { um: number; i: number; erzeugt?: string | null }[];
  /** Anrainer-Anrufe (je ein Patient), noch offen */
  anrainer: number;
  anrainerUm?: number | null;
}

/** Großschaden: Ablauf am Berufungsort, wie ihn die Leitstelle sieht */
export interface GsZeile {
  art: string;
  soll: number;
  ist: number;
}

/** Großschaden: RTW-C/RTW (NAW zählt mit) */
export function gsRtw(f: SimFahrzeug): boolean {
  return ["RTW-C", "RTW", "NAW"].includes(f.rmTyp);
}
/** Großschaden: Notarztmittel (NEF, Hubschrauber, NAW) */
export function gsNaMittel(f: SimFahrzeug): boolean {
  return f.kategorie === "NEF" || fliegt(f) || f.rmTyp === "NAW";
}

export interface GsLauf {
  /** eigene Sprechgruppe (RD-NOE-09 bzw. beim zweiten gleichzeitigen Großeinsatz RD-NOE-10) */
  gruppe?: "gs" | "gs2";
  /** Stufe aus der Abfrage bzw. der Lagemeldung */
  stufe: NfStufe | null;
  /** Bereitstellungsraum (vom Disponenten festgelegt) */
  br: Ort | null;
  /** Fahrzeuge warten auf den Bereitstellungsraum (Fenster blinkt) */
  brNoetig: boolean;
  /** Fahrzeug → Berufungsort (SEG) oder Bereitstellungsraum */
  ziel: Record<string, "bo" | "br">;
  /** Einsatzleiter vor Ort (Fahrzeug-ID) */
  el: string | null;
  /** BEL hat die Einsatzleitung übernommen */
  bel: boolean;
  phase: "alarm" | "sicht" | "lage" | "ende";
  meldungen: { zeit: number; von: string; art: "sicht" | "lage" | "info" | "nachforderung" | "notiz"; text: string }[];
  /** Lagemeldung (Feld im Reiter Großeinsatz; Meldungen aus dem Funk werden angehängt) */
  lageText: string;
  lageUm: number | null;
  /** aufgedeckte Patienten (Nummern) */
  gezeigt: number[];
  aufdeckenUm: number | null;
  /** Patient (Nummer) → Einsatz für Buchung und Transport */
  kinder: Record<number, string>;
  /** ab wann ein Patient erreichbar ist (Befreiung/Rettung durch die Feuerwehr) */
  erreichbar: Record<number, number>;
  voraviso: string[];
  abrufUm?: number | null;
  nachforderungUm?: number | null;
  /** DispoMobil am Einsatzort: bucht die Krankenhäuser */
  dm?: string | null;
  ende?: number | null;
  /** kein Großschaden (Lage vor Ort anders als gemeldet) */
  aufgehoben?: boolean;
  letzterTick?: number;
  /** zuletzt an die fehlende Feuerwehr erinnert */
  fwErinnert?: number | null;
  /** erste Alarmierung (SEG) erfolgt – danach geht alles in den Bereitstellungsraum */
  segUm?: number | null;
  /** in den Bereitstellungsraum alarmiert (für Soll/Ist) */
  brAlarm?: string[];
  /** seit wann im Bereitstellungsraum Notarztmittel stehen, die kein Patient mehr braucht (Ticket 10) */
  naUnnoetigSeit?: number | null;
  /** Spieler-NAH, denen schon gesagt wurde, dass sie im BR nicht mehr gebraucht werden */
  naUnnoetigGesagt?: string[];
  /** zweiter BEL: bleibt im Bereitstellungsraum, bis er leer ist */
  brBel?: string | null;
  brLeerSeit?: number | null;
  /** Stufe, die die Abfrage zuletzt vorgeschlagen hat (ändert sich die Antwort, gilt wieder die Abfrage) */
  stufeAbfrage?: NfStufe | null;
  /** braucht der Patient einen Notarzt? (je Patient einmal aus dem Fallkatalog bestimmt) */
  naBedarf?: Record<number, boolean>;
  /** Disponent hat dem Spieler-NAH (noch vor dem Eintreffen) einen Patienten zugewiesen: Fahrzeug → Patient */
  pilotWunsch?: Record<string, number>;
  /** Ticket 23: Patienten, deren Fahrzeuge der Disponent selbst festgelegt hat – die Einsatzleitung ändert dort nichts */
  fest?: Record<number, true>;
  /** Ticket 23: Fahrzeug für diesen Patienten vorgemerkt (noch auf Anfahrt, im BR oder der Patient wird noch befreit) */
  fuer?: Record<string, number>;
}

/** Großschaden: Fahrzeug, das ein NAH-Team (bzw. den Patienten) zwischen Bereitstellungsraum und Einsatzort bringt – keine Ressource */
export interface GsShuttle {
  id: string;
  fzId: string;
  /** Rufname des Hubschraubers */
  name: string;
  einsatzId: string;
  lat: number;
  lon: number;
  fahrt: Fahrt | null;
  /** Ankunft (Spielzeit, ms) */
  bis: number;
}

export type FlughafenArt = "landung" | "flugzeug" | "personal";

export interface Funkmeldung {
  id: number;
  zeit: number;
  von: string;
  einsatzId: string | null;
  text: string;
  art: "status" | "sprechwunsch" | "info" | "warnung";
  quittiert: boolean;
}

/** Eigene Kennung für jedes Spiel (nicht über Math.random, das ist im Test festgelegt) */
const neueSpielId = (): string => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, "0")).join("");

export interface SimState {
  /** Kennung des Spiels: bleibt beim Speichern, Laden und Beitreten gleich, jedes neue Spiel bekommt eine eigene */
  spielId?: string;
  /**
   * Was die Spieler schon getan haben, je Zweig gezählt: Ein geladener oder übernommener Stand geht als neuer Zweig weiter.
   * So erkennt man, ob ein Stand die Fortsetzung eines anderen ist oder ob beide verschieden weitergegangen sind.
   */
  taten?: Record<string, number>;
  zeit: number;
  tempo: number;
  /** Spielhilfen (Voreinstellung Standard/Stressig): Zeitpunkt des letzten Notrufs bzw. des letzten fordernden Einsatzes */
  hilfe?: { letzterNotruf: number; letzterFordernd: number };
  laeuft: boolean;
  fahrzeuge: Record<string, SimFahrzeug>;
  einsaetze: Einsatz[];
  funk: Funkmeldung[];
  wetter: Wetter;
  naechster: Record<Kategorie, number>;
  zaehler: number;
  funkZaehler: number;
  chat?: ChatNachricht[];
  funkGespraeche?: FunkGespraech[];
  /** Großschaden: Fahrzeuge zwischen Bereitstellungsraum und Einsatzort (nur während der Fahrt) */
  gsShuttles?: GsShuttle[];
  funkGZaehler?: number;
  /** Sprechfunk: wer gerade sendet */
  funkSendet?: FunkSendet | null;
  /** wartet auf den Kanal (Sprechtaste gedrückt, während jemand spricht) – es gibt nur einen Platz */
  funkWartet?: FunkSendet | null;
  /** Krankentransporte */
  kt?: KtAuftrag[];
  ktZaehler?: number;
  /** Tag, für den die Daueraufträge schon angelegt sind (yyyy-mm-dd) */
  ktDauerTag?: number;
  /** Fahrzeuge von Feuerwehr, Polizei, Berg- und Wasserrettung im Einsatz */
  partnerFz?: PartnerFz[];
  /** Belegung der Akut-Plätze in den Krankenhäusern */
  khBelegung?: BelegungMap;
  khGrundZeit?: number;
  partnerZaehler?: number;
  /** Statusänderungen aller Fahrzeuge (neueste zuletzt, begrenzt) */
  statusLog?: StatusEintrag[];
  /** Multiplayer: Lobby auf der Startseite offen (Mitspieler warten, bis der Host startet) */
  lobby?: boolean;
  /** echtes Wetter (stündlich, aus dem Internet) – nur wenn eingestellt */
  wetterEcht?: EchtStunde[];
  /** Stand beim Laden des echten Wetters (für die Anzeige) */
  wetterEchtStand?: { ok: boolean; text: string };
}

/** Eine Statusänderung (für den Reiter „Statusänderungen“) */
export interface StatusEintrag {
  zeit: number;
  fzId: string;
  funkrufname: string;
  von: StatusKey;
  nach: StatusKey;
  /** Einsatznummer bzw. KT-Auftrag, falls im Einsatz */
  einsatz?: string;
  /** warum (Dienstende, Flugwetter, von Hand …) */
  grund?: string;
}

/** Fahrzeug einer Partner-Organisation (nur im Einsatz vorhanden; transportiert nie Patienten) */
export interface PartnerFz {
  id: string;
  art: PartnerArt;
  name: string;
  einsatzId: string;
  station: string;
  heim: LatLon;
  lat: number;
  lon: number;
  fahrt: Fahrt | null;
  blaulicht: boolean;
  phase: "ausruecken" | "anfahrt" | "bereitstellung" | "wartetBR" | "vorOrt" | "begleitung" | "amKH" | "rueckfahrt" | "routing";
  phaseEnde: number | null;
  /** Strecke wird gerade berechnet: wohin es geht (für das Laden eines Spielstands) */
  fahrtZiel?: { ziel: LatLon; phase: PartnerFz["phase"]; blau: boolean } | null;
  /** Feuerwehr bleibt nach dem Rettungsdienst noch eine Weile */
  bleibtBis?: number | null;
  /** Polizei begleitet dieses Rettungsmittel ins Krankenhaus */
  begleitet?: string;
}

export const PARTNER_PHASE_TEXT: Record<PartnerFz["phase"], string> = {
  ausruecken: "rückt aus",
  routing: "Anfahrt",
  anfahrt: "Anfahrt",
  bereitstellung: "Anfahrt Bereitstellungsraum",
  wartetBR: "im Bereitstellungsraum",
  vorOrt: "am Einsatzort",
  begleitung: "begleitet ins Krankenhaus",
  amKH: "im Krankenhaus",
  rueckfahrt: "rückt ein",
};

/** Befehle, die Spieler auslösen können (im Multiplayer laufen sie beim Host). */
/** Reiner Anruf bzw. Antwort auf einen Anruf („LEO von 75/001, kommen“, „Hier LEO, kommen“, „75/001 hört“) */
export function istRufSpruch(text: string): boolean {
  return /^([^,]+ von [^,]+,? kommen|Hier [^,]+,? kommen|[^,]{2,20} hört|Hier LEO,? (verstanden,? )?Ende|Hier LEO,? mitgehört,? Ende)\W*$/i.test(text.trim());
}

/** Fester Funkspruch einer Besatzung aus dem Inhalt („Hier 75/001 mit einer Lagemeldung, …, kommen“) */
export function festerSpruch(rufname: string, art: FunkAnliegen, inhalt: string): string {
  // „kommen“ steht schon im Inhalt? Nicht doppelt sagen
  const t = inhalt.replace(/^Lagemeldung:\s*/i, "").replace(/[.,;\s]+$/, "").replace(/[,\s]*\bkommen$/i, "");
  const kopf = /^Lagemeldung:/i.test(inhalt) || art === "lage" ? `Hier ${rufname} mit einer Lagemeldung` : `Hier ${rufname}`;
  return `${kopf}, ${t}, kommen`;
}

const VITAL_NAME = "(?:Sauerstoff-?|Körper-?|Kern-?)?(?:Sättigung|SpO2|SpO₂|SaO2|Blutdruck|RR|Puls|Herzfrequenz|HF|Blutzucker|BZ|Temperatur|Fieber|GCS|Atemfrequenz|AF|etCO2)";
const VITAL_ZAHL = "(?:ca\\.?\\s*|etwa\\s*|unter\\s*|über\\s*)?\\d+(?:[.,/]\\d+)*";
const VITAL = new RegExp(`(?:,?\\s*(?<![\\wäöüß])(?:und|mit|bei)(?=\\s))?,?\\s*(?<![\\wäöüßÄÖÜ])${VITAL_NAME}\\s*(?:von|bei|um|auf)?\\s*${VITAL_ZAHL}(?:\\s*(?:zu|auf|bis|–|-)\\s*${VITAL_ZAHL})*(?:\\s*(?:%|Prozent|mmHg|mg/dl|mmol(?:/l)?|°C?|/min|Grad))?(?:,?\\s*mit (?:\\d+ Litern? )?Sauerstoff\\s*\\d+(?:\\s*(?:%|Prozent))?)?`, "gi");

/** Messwerte (Sättigung, Blutdruck „85 zu 50“, Puls …) gehören nicht in Meldungen – nur auf Nachfrage */
export function ohneVitalwerte(text: string): string {
  const t = text
    .replace(VITAL, "")
    .replace(/\(\s*\)/g, "")
    .replace(/,\s*,/g, ",")
    .replace(/^\s*,\s*|\s*,\s*$/g, "")
    .trim();
  // „Blutdruck 230 zu 125 mit Sehstörung“ → „Sehstörung“
  return /^mit /.test(text.trim()) ? t : t.replace(/^mit /, "");
}

/** Wie ähnlich sind zwei Funksprüche? (Anteil gemeinsamer Wörter, 0–1) */
export function aehnlich(a: string, b: string): number {
  const w = (x: string) => new Set(x.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, " ").split(/\s+/).filter((y) => y.length > 2 && !/^(hier|mit|einer|kommen|und|der|die|das|ist|sind|wir)$/.test(y)));
  const A = w(a);
  const B = w(b);
  if (!A.size || !B.size) return 0;
  let n = 0;
  for (const x of A) if (B.has(x)) n++;
  return n / Math.min(A.size, B.size);
}

/** Wartenden Funkspruch ergänzen – dieselbe Frage bzw. Meldung („Frage nochmal: …“) steht nur einmal darin */
function spruchDazu(wartet: string, neu: string): string {
  const kern = (x: string) => ` ${x.toLowerCase().replace(/\bnochmal\b/g, "").replace(/[^a-zäöüß0-9]+/g, " ").trim()} `;
  return kern(wartet).includes(kern(neu)) ? wartet : `${wartet}; ${neu}`;
}

function funkZufall<T>(l: T[]): T {
  return l[Math.floor(Math.random() * l.length)];
}

export const BEFEHLE = {
  disponieren: [
    "alarmiere",
    "aktualisiere",
    "bucheKh",
    "entlasse",
    "schliesse",
    "rueckruf",
    "quittiere",
    "manualStatus",
    "setzeBesetzung",
    "oeffne",
    "anrufAnnehmen",
    "anrufNachricht",
    "anrufBeenden",
    "anruferLegtAuf",
    "anrufHalten",
    "abfrageSetze",
    "abfrageExtra",
    "abfrageCode",
    "ortung",
    "funkAntworten",
    "funkMitgehoert",
    "funkRufen",
    "funkLeo",
    "funkSenden",
    "funkTippt",
    "funkEnde",
    "storno",
    "partnerAnfordern",
    "gsBr",
    "gsVoraviso",
    "gsStufe",
    "gsSpielerPatient",
    "gsPatientZuteilen",
    "gsPatientAutomatisch",
    "gsLageText",
    "gsNotiz",
    "zusammenlegen",
    "endegrundSetzen",
  ],
  steuern: ["start", "pause", "setTempo", "generiere", "grossschadenAusloesen", "setWetter", "wetterUebernehmen", "neuPlanen", "reset", "generiereKt", "generiereSek", "neuesSpiel"],
  kt: [
    "ktNeuManuell",
    "ktAnrufAnnehmen",
    "ktAnrufNachricht",
    "ktAnrufBeenden",
    "ktAnrufHalten",
    "ktSetze",
    "ktAnlegen",
    "ktVormerken",
    "ktSchicken",
    "ktLoesen",
    "ktStorno",
    "ktFunkStorno",
    "ktFrueh",
  ],
  immer: ["chat", "funkFzAntwort", "funkFzSpricht", "funkFzFertig", "funkMensch", "funkMenschText"],
  /** Pilot (Spieler-NAH): jeder darf, geprüft wird, ob er diesen Hubschrauber fliegt */
  pilot: ["pilotUebernehmen", "pilotAbgeben", "pilotStatus", "pilotPlan", "pilotFliegen", "pilotPosition", "pilotZeit", "pilotTestEinsatz"],
} as const;
/** Befehle, mit denen der Spieler im Spiel nichts weiterbringt (ansehen, Uhr, Wetter, Chat, Vorlesen) */
const KEINE_TAT = new Set<string>([
  ...["start", "pause", "setTempo", "setWetter", "wetterUebernehmen", "neuPlanen", "reset", "neuesSpiel"],
  ...["oeffne", "quittiere", "funkMitgehoert", "funkTippt", "funkEnde"],
  ...BEFEHLE.immer,
]);
export type Befehl = (typeof BEFEHLE)[keyof typeof BEFEHLE][number];
export type Berechtigung = "disponieren" | "steuern" | "einstellungen" | "kt";

export function berechtigungFuer(b: Befehl): Berechtigung | null {
  if ((BEFEHLE.disponieren as readonly string[]).includes(b)) return "disponieren";
  if ((BEFEHLE.steuern as readonly string[]).includes(b)) return "steuern";
  if ((BEFEHLE.kt as readonly string[]).includes(b)) return "kt";
  return null;
}

export function rnd(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

/**
 * Flugroute mit Platzrunden: gerade bis an den Kreis (Radius 350 m), n Runden mit ca. 120 km/h,
 * dann Landeanflug zur Mitte.
 */
function platzrunden(r: Route, ziel: LatLon, n: number): Route & { kreisAb: number; landungAb: number } {
  const R = 350;
  const [sx, sy] = r.coords[0];
  const mLat = 111_320;
  const mLon = 111_320 * Math.cos((ziel.lat * Math.PI) / 180);
  // Einflugpunkt: auf dem Kreis, Richtung Startpunkt
  let dx = (sx - ziel.lon) * mLon;
  let dy = (sy - ziel.lat) * mLat;
  const d = Math.hypot(dx, dy);
  if (d < R * 1.5) return { ...r, kreisAb: r.duration, landungAb: r.duration };
  dx /= d;
  dy /= d;
  const a0 = Math.atan2(dy, dx);
  const ein: [number, number] = [ziel.lon + (dx * R) / mLon, ziel.lat + (dy * R) / mLat];
  const geradeS = r.duration * ((d - R) / d);
  const coords: [number, number][] = [r.coords[0], ein];
  const times = [0, geradeS];
  const v = 120 / 3.6;
  const schritte = 24;
  const dt = (2 * Math.PI * R) / v / schritte;
  let t = geradeS;
  for (let i = 1; i <= n * schritte; i++) {
    const a = a0 + (i / schritte) * 2 * Math.PI;
    t += dt;
    coords.push([ziel.lon + (Math.cos(a) * R) / mLon, ziel.lat + (Math.sin(a) * R) / mLat]);
    times.push(t);
  }
  const landungAb = t;
  t += 35;
  coords.push([ziel.lon, ziel.lat]);
  times.push(t);
  return { coords, times, duration: t, distance: r.distance + n * 2 * Math.PI * R + R, kreisAb: geradeS, landungAb };
}

/** Hubschrauber (NAH, ITH) */
export function fliegt(fz: Pick<SimFahrzeug, "kategorie">): boolean {
  return fz.kategorie === "NAH" || fz.kategorie === "ITH";
}

/** Freitext aus der Info an den RTW (ohne den automatischen Teil vorne) */
export function infoFreitext(info: string, auto: string): string {
  if (!auto) return info.trim();
  if (info.startsWith(auto)) return info.slice(auto.length).replace(/^\s*\/\/\s*/, "").trim();
  return info.trim();
}

/** Punkt in gegebener Entfernung (m) und Richtung (Grad) */
/** Kurzer Funkname einer Partner-Dienststelle: „Freiwillige Feuerwehr Tulln“ → „FF Tulln“ */
function kurzName(name: string, art: PartnerArt): string {
  let n = name
    .replace(/Freiwillige Feuerwehr|Feuerwehr/i, "FF")
    .replace(/Bezirksfeuerwehrkommando/i, "BFKdo")
    .replace(/Polizeiinspektion|Polizei-Inspektion|Polizei/i, "PI")
    .replace(/Österreichische Wasserrettung|Wasserrettung/i, "WR")
    .replace(/Österreichischer Bergrettungsdienst|Bergrettung/i, "BR")
    .replace(/\s*-\s*Ortsstelle|\s*Ortsstelle|\s*Einsatzstelle/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!n) n = PARTNER[art].kurz;
  return n;
}

export function versetzt(lat: number, lon: number, meter: number, grad: number): { lat: number; lon: number } {
  const r = (grad * Math.PI) / 180;
  const dLat = (meter * Math.cos(r)) / 111_320;
  const dLon = (meter * Math.sin(r)) / (111_320 * Math.cos((lat * Math.PI) / 180));
  return { lat: lat + dLat, lon: lon + dLon };
}

/** Wahrscheinlichkeit je Kapitel, dass der Anrufer draußen ist und den Ort nicht genau kennt */
const ORT_UNBEKANNT: Record<string, number> = { alpin: 0.8, wasser: 0.4, verkehrsunfall: 0.2, sturz: 0.12, verletzung: 0.12, hitze_kaelte: 0.15, eingeklemmt: 0.15, tierbiss: 0.15, allergie: 0.08 };

/** Grobe Ortsbeschreibung, wie ein Anrufer ohne Adresse sie gibt (oder null = Adresse bekannt) */
function ortUnbekanntBeschreibung(kapitel: string, ort: string): string | null {
  const t = thema(kapitel);
  if (Math.random() >= (ORT_UNBEKANNT[t] ?? 0)) return null;
  const bei = ort.replace(/^.*,\s*/, "").replace(/^\d{4}\s+/, "") || "dem Ort";
  const varianten: Record<string, string[]> = {
    alpin: [`am Berg oberhalb von ${bei}, irgendwo am Wanderweg`, `im Wald über ${bei}, auf einem Steig, ich seh nur Bäume`, `auf einer Forststraße bei ${bei}, wir sind schon ewig gegangen`],
    wasser: [`am Wasser bei ${bei}, beim Ufer, da ist so ein Badeplatz`, `an der Donau bei ${bei}, irgendwo am Radweg`],
    verkehrsunfall: [`auf der Landstraße bei ${bei}, kurz nach dem Ortsende`, `auf der Straße zwischen ${bei} und dem nächsten Ort, bei einer Kurve`],
  };
  const allgemein = [`auf einem Feldweg bei ${bei}`, `im Wald bei ${bei}, beim Weg`, `am Radweg bei ${bei}, zwischen den Feldern`];
  return pick(varianten[t] ?? allgemein);
}

export function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function pad(n: number, w: number): string {
  return String(n).padStart(w, "0");
}

/** Fußweg der Besatzung vom Fahrzeug zum Patienten und zurück (Zeiten in Spielzeit-ms bzw. Sekunden) */
export interface Fussweg {
  park: LatLon;
  ziel: LatLon;
  /** Länge in Metern */
  m: number;
  ab: number;
  hinSek: number;
  zurueckSek: number;
  /** Rückweg beginnt (gesetzt, sobald die Besatzung zum Fahrzeug zurückgeht) */
  zurueckAb?: number;
}

/** Gehgeschwindigkeit in m/s: mit Ausrüstung hin, mit Patient (Trage/Tragesessel) zurück */
const GEHEN = 1.1;
const TRAGEN = 0.7;

/** Ein Patient, mehrere abfahrbereite Fahrzeuge: das höherwertige übernimmt (RTW-C/NAW vor RTW vor KTW) */
function transportRang(x: SimFahrzeug): number {
  return ["RTW-C", "NAW", "SNAW"].includes(x.rmTyp) ? 3 : ["RTW", "SRTW", "BIT"].includes(x.rmTyp) ? 2 : 1;
}
/** ab dieser Entfernung meldet die Besatzung den Fußweg */
const FUSS_MELDEN_M = 300;
/** Fahrten, nach denen das Fahrzeug auf der Straße stehen bleibt (nicht ins Haus fährt) */
const AN_STRASSE = new Set<Phase>(["anfahrt", "ktFahrt"]);

/**
 * Route endet auf der Straße: das letzte Stück (Straße → Haus, quer durchs Gelände) fällt weg,
 * das Fahrzeug hält am nächsten Punkt der letzten Straße.
 */
export function anStrasse(r: Route): Route {
  const c = r.coords;
  const n = c.length;
  if (n < 3) return r;
  const ziel = c[n - 1];
  const b = c[n - 2];
  // ohne echte letzte Straßenkante (nur Zubringer): am letzten Straßenknoten halten
  if (n < 4) return { ...r, coords: c.slice(0, n - 1), times: r.times.slice(0, n - 1), duration: r.times[n - 2] };
  const a = c[n - 3];
  const kx = Math.cos((b[1] * Math.PI) / 180);
  const dx = (b[0] - a[0]) * kx;
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  const k = l2 > 0 ? Math.min(1, Math.max(0, ((ziel[0] - a[0]) * kx * dx + (ziel[1] - a[1]) * dy) / l2)) : 1;
  const p: [number, number] = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  const tp = r.times[n - 3] + (r.times[n - 2] - r.times[n - 3]) * k;
  return { ...r, coords: [...c.slice(0, n - 2), p], times: [...r.times.slice(0, n - 2), tp], duration: tp };
}

/** Einsatzaufkommen (Startseite): ruhig / normal / stressig */

/** Fahrten, für die ein NEF den Notarzt an Bord braucht */
const NA_PHASEN = new Set<Phase>(["anfahrt", "bereitstellung", "rendezvous"]);

/** Rettungszufahrt des Krankenhauses, zu dem dieses Ziel gehört (Ziel = Haus oder Punkt P), sonst null */
export function khZufahrtBei(ziel: LatLon): Zufahrt | null {
  for (const h of store.list("hospitals")) {
    const z = h.zufahrt;
    if (z?.p && (distanceM(ziel, h) < 5 || distanceM(ziel, z.p) < 5)) return z;
  }
  return null;
}

/** Wer Rufhilfe-Alarme aufnimmt, wenn man sie nicht selbst abfragt */
export const EXTERNE_ANNAHME: Bearbeiter = { pid: "extern", name: "Externe Annahme (Rufhilfe)" };

/** „Was ist passiert?“ der externen Annahme aus dem Fall (Texte mit [variante=X] nur für diese Variante) */
export function externText(f: FallVorlage | undefined, variante: string | undefined): string {
  const teile: string[] = [];
  for (const z of f?.extern ?? []) {
    const m = /^\[variante=([^\]]+)\]\s*(.*)$/.exec(z);
    if (!m) teile.push(z);
    else if (variante && m[1].split(",").map((x) => x.trim()).includes(variante)) teile.push(m[2]);
  }
  return teile.join(", ");
}

/** Rettungszufahrt, an deren Punkt P das Fahrzeug gerade steht (≤ 15 m), sonst null */
export function khZufahrtAb(von: LatLon): Zufahrt | null {
  for (const h of store.list("hospitals")) {
    const z = h.zufahrt;
    if (z?.p && distanceM(von, z.p) < 15) return z;
  }
  return null;
}

/** Eingezeichneter Weg auf dem KH-Gelände (Schritttempo, ca. 15 km/h) als Route */
export function gelaendeWeg(punkte: LatLon[], kmh = 15): Route {
  const coords: [number, number][] = [];
  const times: number[] = [];
  let dist = 0;
  punkte.forEach((pt, i) => {
    if (i > 0) dist += distanceM(punkte[i - 1], pt);
    coords.push([pt.lon, pt.lat]);
    times.push(dist / (kmh / 3.6));
  });
  const duration = times[times.length - 1] ?? 0;
  return { coords, times, duration, distance: dist };
}

/** Zwei Routen hintereinander (die zweite beginnt dort, wo die erste endet) */
function routenVerbinden(a: Route, b: Route): Route {
  const coords = [...a.coords, ...b.coords.slice(1)];
  const times = [...a.times, ...b.times.slice(1).map((t) => t + a.duration)];
  return { coords, times, duration: a.duration + b.duration, distance: a.distance + b.distance };
}

/** Krankenhaus, dessen Mitte oder Punkt P dieses Ziel ist */
function khAmZiel(ziel: LatLon): Hospital | null {
  for (const h of store.list("hospitals")) if (distanceM(ziel, h) < 5 || (h.zufahrt?.p && distanceM(ziel, h.zufahrt.p) < 5)) return h;
  return null;
}

/** Zufälliges Patientenalter, passend zur Gruppe. */
function alterFuer(code: Einsatzcode): number {
  if (code.gruppe === 24) return Math.round(rnd(18, 42));
  const r = Math.random();
  if (r < 0.1) return Math.round(rnd(1, 14));
  if (r < 0.35) return Math.round(rnd(15, 49));
  return Math.round(rnd(50, 95));
}

type Listener = () => void;

/** wie lange ein Funkspruch dauert (ms): Töne und etwa 2,6 Wörter je Sekunde */
export function funkDauer(text: string): number {
  return 900 + text.trim().split(/\s+/).length * 380;
}

/** Ruft ein Fahrzeug und niemand antwortet: nach 30 s wieder, dann nach 1, 3, 6, 12 … Minuten (rufe = bisherige Rufe) */
export function funkWiederholung(rufe: number): number {
  const s = [30, 60, 180][rufe - 1] ?? Math.min(1800, 180 * 2 ** (rufe - 3));
  return s * 1000;
}

/**
 * Was ein Ruf außer dem Anruf noch sagt („NEF Hollabrunn, mitgehört?“ → „mitgehört?“); leer = nur der Anruf
 * („75/001 von LEO, kommen“). namen = Rufnamen des gerufenen Fahrzeugs.
 */
export function funkRufInhalt(text: string, namen: string[]): string {
  let t = ` ${text.toLowerCase()} `;
  // „RTW, Köl von LEO, kommen“: davor steht nur der (falsch gehörte) Rufname, kein Inhalt
  const kopf = t.match(/^(.{1,42}?)\s+von\s+leo\b/)?.[1];
  if (kopf) {
    let rest = kopf;
    for (const n of namen.filter(Boolean).sort((x, y) => y.length - x.length)) rest = rest.split(n.toLowerCase()).join(" ");
    // auch wenn nur die Fahrzeugart falsch gehört wurde („LTV Gföhl von LEO“)
    const worte = rest.split(/[^\p{L}\d]+/u).filter(Boolean);
    // „60/001, Storno von LEO“: das ist schon die Nachricht
    const nachricht = worte.some((w) => /^(storno\w*|status|lage\w*|mitgehört|eintreff\w*|standort|werte|ziel\w*|abbrechen|einrücken|verstanden|ende)$/.test(w));
    if (!nachricht && (rest.trim() === kopf.trim() || worte.length <= 1)) t = t.slice(kopf.length);
  }
  for (const n of namen.filter(Boolean).sort((a, b) => b.length - a.length)) t = t.split(n.toLowerCase()).join(" ");
  // reiner Anruf („RTW Krems 56/006 von LEO, kommen bitte“) hat keinen Inhalt – sonst meldet sich die Besatzung
  // gleich mit Lage und Status, obwohl niemand gefragt hat
  t = t
    .replace(/[\d/.,;:!?-]+/g, " ")
    .replace(/\b(von|hier|an|für|frage|bitte|kommen|melden|melde|meldet|hört|hören|hoeren|ruft|rufe|leo|leitstelle|rtw|ktw|nef|nah|sew|btw|rettung|rettungswagen|krankentransport|notarzt|notarztwagen|fahrzeug|wagen|auto|null|eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|elf|zwölf|hundert|tausend)\b/g, " ")
    .replace(/\b[a-zäöüß]*(zig|zehn)\b/g, " ");
  return /[a-zäöüß]{3,}/i.test(t) ? text : "";
}

/** Sprechgruppe: null = normale Gruppe (RD-NOE-xx), „gs“ = Großeinsatz (RD-NOE-09), „gs2“ = zweiter Großeinsatz (RD-NOE-10) */
export type Sprechgruppe = "gs" | "gs2" | null;
export const SPRECHGRUPPEN: Sprechgruppe[] = [null, "gs", "gs2"];

/** Dauer so, wie man sie am Funk sagt: „wenige Minuten“, „10 Minuten“, „1 Stunde 15 Minuten“ (statt „354 Minuten“) */
export function dauerGesprochen(min: number): string {
  if (min < 5) return "wenige Minuten";
  if (min < 60) return `${Math.round(min / 5) * 5} Minuten`;
  const v = Math.round(min / 15) * 15;
  const h = Math.floor(v / 60);
  const m = v % 60;
  return `${h} ${h === 1 ? "Stunde" : "Stunden"}${m ? ` ${m} Minuten` : ""}`;
}

/** altes Rendezvous (RTW fährt ab 15 min NEF-Entfernung gleich los) – abgeschaltet */
const rendezvousAlt = false as boolean;

/** Angaben für einen neuen Einsatz (erstelleEinsatz) */
export type EinsatzNeu = {
  lat: number;
  lon: number;
  adresse: string;
  code: Einsatzcode;
  meldung?: string;
  gemeldeteAdresse?: string;
  /** echte Gemeinde (bei Orten ohne Adresse) */
  gemeinde?: string;
  patientAlter?: number | null;
  transport?: boolean | null;
  /** Fall aus dem Abfrageschema: Einsatz kommt als Anruf */
  fall?: Fall | null;
  /** eigene Fallgeschichte (Großschaden: jeder Anrufer erzählt anders) */
  vorlageObj?: SzenarioVorlage;
};

export class Simulation extends GsKern {
  state: SimState;
  /** solo = allein, host = Simulation läuft hier, client = Spiegel des Hosts */
  mode: "solo" | "host" | "client" = "solo";
  /** Im Client-Modus: schickt Befehle an den Host */
  remote: ((name: Befehl, args: unknown[]) => Promise<unknown>) | null = null;
  /** Wer den gerade laufenden Befehl ausgelöst hat */
  actor: Bearbeiter | null = null;
  /** Multiplayer: ist ein Spieler gerade verbunden? */
  istOnline: ((pid: string) => boolean) | null = null;
  /** Ich selbst (Name im Multiplayer) */
  ich: Bearbeiter | null = null;
  /** Testmodus für Piloten: Spiel nur auf diesem Rechner, ohne Leitstelle und ohne eigene Einsätze – Einsätze per Testmenü */
  pilotTest = false;
  /** Testmodus: Einsätze, die der Pilot verlassen hat, ohne beim Patienten gewesen zu sein */
  private testVorbei = new Set<string>();
  /** Testmodus: Wetter zum Ausprobieren (Testmenü), sonst immer klar */
  pilotTestLage: WetterLage | null = null;
  /** Testmodus: Funkgruppe um den Stützpunkt des Hubschraubers (statt der Einstellung) */
  private pilotTestFg: string | null = null;
  private listeners = new Set<Listener>();
  /** Fahrzeuge, deren Route zum Einsatzort gerade berechnet wird */
  private anfahrtRechnet = new Set<string>();
  private routingBusy = new Set<string>();
  /** Warnung „funkt in 09/10 ohne Großeinsatz“ höchstens einmal pro Minute je Hubschrauber */
  private grWarnUm = new Map<string, number>();
  /** laufende Nummer der Fahrt je Fahrzeug – eine ältere Routenberechnung wird verworfen */
  private fahrtNr = new Map<string, number>();
  /** Abziehen läuft: dieser Einsatz bleibt offen, auch wenn kein Fahrzeug mehr dran ist */
  private abzugOffen: string | null = null;
  /** mehrere Patienten: „bleibt am Einsatzort“ schon protokolliert */
  private bleibtGeloggt = new Set<string>();
  private lastReal = 0;
  private timer: number | undefined;

  constructor() {
    super();
    this.state = Simulation.leererZustand();
    this.syncVehicles();
    this.planGenerator(true);
    store.onChange(() => this.syncVehicles());
  }

  static leererZustand(): SimState {
    const now = Date.now();
    return {
      spielId: neueSpielId(),
      zeit: now,
      tempo: 1,
      laeuft: false,
      fahrzeuge: {},
      einsaetze: [],
      funk: [],
      wetter: nextWetter(now, null),
      naechster: { stabil: 0, dringend: 0, kritisch: 0 },
      zaehler: 0,
      funkZaehler: 0,
      chat: [],
      funkGespraeche: [],
      funkGZaehler: 0,
      kt: [],
      ktZaehler: 0,
    };
  }

  /**
   * Zählt bei jedem Spielwechsel hoch. Einsätze und Aufträge entstehen mit Wartezeit (Adresssuche): ist inzwischen ein
   * anderes Spiel da, wird das Ergebnis verworfen.
   */
  private spielNr = 0;

  /** Zweig, unter dem die Taten gezählt werden */
  private zweig = neueSpielId();

  /** Ein anderer Stand gilt (geladen, vom Host): ab hier geht es als neuer Zweig weiter */
  neuerZweig(): void {
    this.zweig = neueSpielId();
  }

  /** Gleich beim Befehl zählen: manche dauern (Route berechnen), gesichert wird vielleicht vorher */
  private tatZaehlen(name: string): void {
    if (KEINE_TAT.has(name)) return;
    const t = (this.state.taten ??= {});
    t[this.zweig] = (t[this.zweig] ?? 0) + 1;
  }

  /** Neue, leere Leitstelle (z. B. nach dem Verlassen eines Spiels). */
  neu(): void {
    this.pause();
    this.spielNr++;
    this.state = Simulation.leererZustand();
    this.syncVehicles();
    this.planGenerator(true);
    this.emit();
  }

  get settings(): Settings {
    return store.settings;
  }

  onChange(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** > 0: gerade nicht neu zeichnen (z. B. während die externe Annahme einen Einsatz in einem Zug ausfüllt) */
  private emitPause = 0;

  protected emit(): void {
    if (this.emitPause) return;
    // nicht neu zeichnen, während ein Knopf gedrückt ist (sonst geht der Klick verloren)
    nachKlick(this.emitJetzt);
  }

  private readonly emitJetzt = (): void => {
    for (const fn of this.listeners) fn();
  };

  /** Benachrichtigt die Oberfläche (z. B. nach Daten vom Host). */
  notify(): void {
    this.emit();
  }

  /**
   * Führt einen Befehl aus – allein oder als Host sofort, als Mitspieler beim Host.
   * Die Oberfläche ruft Änderungen immer hierüber auf.
   */
  async call<K extends Befehl>(name: K, ...args: Parameters<Simulation[K]>): Promise<Awaited<ReturnType<Simulation[K]>>> {
    if (!this.remote && !(this.mode === "host" && this.ich)) this.tatZaehlen(name);
    const r = (
      this.remote
        ? await this.remote(name, args)
        : this.mode === "host" && this.ich
          ? await this.ausfuehren(name, args, this.ich)
          : await (this[name] as (...a: unknown[]) => unknown)(...args)
    ) as Awaited<ReturnType<Simulation[K]>>;
    // eigene Befehle dieses Spielers (Spielstatistik)
    this.nachBefehl?.(name, args, r);
    return r;
  }

  /** wird nach jedem eigenen Befehl gerufen (Spielstatistik, nur im Hauptfenster gesetzt) */
  nachBefehl: ((name: string, args: unknown[], ergebnis: unknown) => void) | null = null;

  /** Beim Host: Befehl eines Mitspielers ausführen (Berechtigung ist schon geprüft). */
  async ausfuehren(name: Befehl, args: unknown[], von: Bearbeiter): Promise<unknown> {
    const vorher = this.actor;
    this.actor = von;
    try {
      const fn = this[name] as (...a: unknown[]) => unknown;
      if (typeof fn !== "function") throw new Error(`Unbekannter Befehl ${name}`);
      this.tatZaehlen(name);
      // Wer an einem Einsatz arbeitet, wird als Bearbeiter vermerkt
      const eid = typeof args[0] === "string" ? this.einsatz(args[0]) : undefined;
      if (eid && name !== "schliesse" && name !== "oeffne" && (BEFEHLE.disponieren as readonly string[]).includes(name)) {
        eid.bearbeiter = { ...von };
      }
      const { laeuft, tempo } = this.state;
      const r = fn.apply(this, args);
      if ((name === "start" || name === "pause") && this.state.laeuft !== laeuft) this.nachZeitBefehl?.(von, this.state.laeuft ? "weiter" : "pause");
      if (name === "setTempo" && this.state.tempo !== tempo) this.nachZeitBefehl?.(von, this.state.tempo);
      return await r;
    } finally {
      this.actor = vorher;
    }
  }

  /** Host: Jemand hat pausiert, weiterlaufen lassen oder das Tempo geändert (Zahl = neues Tempo) */
  nachZeitBefehl: ((von: Bearbeiter, was: "pause" | "weiter" | number) => void) | null = null;

  /** Ersetzt den ganzen Zustand (Spielstand laden, Daten vom Host). */
  ladeZustand(st: SimState): void {
    this.pause();
    this.spielNr++;
    st.chat ??= [];
    // ältere Spielstände: Partner waren sofort vor Ort
    for (const e of st.einsaetze) {
      if (e.khAnfrage && !e.khAnfrage.verdacht) e.khAnfrage.verdacht = "";
      // ältere Spielstände: Patient ist unterwegs oder schon im Krankenhaus – kein zweites Fahrzeug holt ihn noch einmal
      if (e.patientWeg === undefined && e.zustand !== "abgeschlossen" && this.einPatient(e)) {
        const traeger = e.fahrzeuge.map((id) => st.fahrzeuge[id]).find((x) => x && x.einsatzId === e.id && ["zumZO", "amZO"].includes(x.status) && this.bringtPatient(e, x));
        const fertig = e.fahrzeuge.map((id) => st.fahrzeuge[id]).find((x) => x && x.einsatzId !== e.id && this.transportfaehig(x) && e.protokoll.some((p) => p.text === `${x.funkrufname}: Übergabe abgeschlossen`));
        if (traeger ?? fertig) e.patientWeg = (traeger ?? fertig)!.id;
      }
      if (e.todFestgestellt === undefined && e.zustand !== "abgeschlossen" && Object.values(e.endegrund ?? {}).includes("verstorben")) this.todFeststellen(e, st.zeit);
      if (e.partner && !e.partnerDa) {
        e.partnerDa = { ...e.partner };
        e.boSicher ??= e.partner.pol ?? null;
      }
      // Ticket 20: zusammengelegt, aber das Gespräch lief noch (Rauschen blieb) – beenden
      if (e.zustand === "abgeschlossen" && e.anruf && ["aktiv", "gehalten", "klingelt"].includes(e.anruf.status)) e.anruf.status = "beendet";
    }
    this.state = st;
    this.neuerZweig();
    this.state.laeuft = false;
    this.fahrtenFortsetzen();
    this.emit();
  }

  /** Beim Speichern (bzw. beim alten Host) wurde gerade eine Strecke berechnet: diese Fahrten neu beginnen */
  fahrtenFortsetzen(): void {
    const t = this.state.zeit;
    for (const fz of Object.values(this.state.fahrzeuge)) {
      if (fz.phase !== "routing" || fz.pilot) continue;
      if (fz.fahrtZiel) {
        this.fahre(fz, fz.fahrtZiel.ziel, fz.fahrtZiel.phase, fz.fahrtZiel.blau);
        continue;
      }
      // ältere Spielstände: das Ziel ergibt sich aus Einsatz und Status
      const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
      const rv = e?.rendezvous && e.rendezvous.status !== "fertig" && [e.rendezvous.rtwId, e.rendezvous.nefId].includes(fz.id) ? e.rendezvous : null;
      const h = fz.status === "zumZO" && e?.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
      fz.fahrt = null;
      fz.phaseEnde = t;
      if (!e && fz.kt?.aktiv) this.ktNaechsterHalt(fz);
      else if (!e) this.fahre(fz, fz.heim, "rueckfahrt", false);
      else if (rv) this.fahre(fz, rv.punkt, "rendezvous", true);
      else if (h) this.fahre(fz, h, "transport", this.kritisch(e));
      else fz.phase = fz.status === "amBO" ? "vorOrt" : "ausruecken";
    }
    for (const u of this.state.partnerFz ?? []) {
      if (u.phase !== "routing") continue;
      if (u.fahrtZiel) {
        this.partnerFahre(u, u.fahrtZiel.ziel, u.fahrtZiel.phase, u.fahrtZiel.blau);
        continue;
      }
      // ältere Spielstände: war die Organisation schon da, fuhr sie heim, sonst rückt sie noch einmal aus
      u.fahrt = null;
      u.phase = this.einsatz(u.einsatzId)?.partnerDa?.[u.art] ? "rueckfahrt" : "ausruecken";
      u.phaseEnde = t;
    }
  }

  /** Spieler öffnet einen Einsatz (Multiplayer: andere sehen, wer daran arbeitet). */
  oeffne(id: string): void {
    const e = this.einsatz(id);
    if (!e || !this.actor || e.zustand === "abgeschlossen") return;
    // Nur ansehen nimmt den Einsatz niemandem weg (auch keinen Entwurf) – erst eine Eingabe übernimmt ihn
    if (!e.bearbeiter) {
      e.bearbeiter = { ...this.actor };
      this.emit();
    }
  }

  chat(text: string): void {
    const t = text.trim().slice(0, 500);
    if (!t) return;
    this.state.chat ??= [];
    this.state.chat.push({ nr: letzteChatNr(this.state.chat) + 1, zeit: Date.now(), von: this.actor?.name ?? "Leitstelle", text: t });
    if (this.state.chat.length > 200) this.state.chat.splice(0, this.state.chat.length - 200);
    this.emit();
  }

  /** Gewählte Funkgruppe (= Einsatzgebiet) */
  funkgruppe(): Funkgruppe {
    return funkgruppe(this.pilotTestFg ?? this.settings.funkgruppe);
  }

  /** Zufällige Adresse innerhalb der Funkgruppe (Adressen kommen aus der Box, hier wird genau geprüft) */
  /** POIs im eigenen Gebiet mit einer Kategorie, die zum Einsatzort passt */
  private poisFuer(art: OrtArt, alter: number | null, nurKat?: string[], auchGeschlossen = false) {
    // Fall mit eigenen Orten (Bahnübergang, Hochstand …): die zählen auch ohne passende Ortsart
    const keys = nurKat?.length ? nurKat.filter((k) => kategorienFuerOrtArt(art, alter).includes(k) || !ortKategorie(k)?.ortArt) : kategorienFuerOrtArt(art, alter);
    if (!keys.length) return [];
    // nur Orte, die gerade offen sind (Schule nicht am Sonntag, Disco nur Fr/Sa nachts)
    const t = this.state.zeit;
    return this.orteImGebiet().filter((o) => o.kategorien.some((k) => keys.includes(k) && (auchGeschlossen || katOffen(k, t))));
  }

  /** POIs und Einsatzstellen der eigenen Funkgruppe (zwischengespeichert – der Generator fragt oft) */
  private orteCache: { g: string; quelle: unknown; stellen: number; orte: ReturnType<typeof alleOrte> } | null = null;
  private orteImGebiet(): ReturnType<typeof alleOrte> {
    const g = this.funkgruppe();
    const quelle = alleOrte();
    const st = stellen().length;
    if (this.orteCache && this.orteCache.g === g.id && this.orteCache.quelle === quelle && this.orteCache.stellen === st) return this.orteCache.orte;
    const orte = [...quelle.filter((o) => o.kind === "pois" && inFunkgruppe(g, o.lat, o.lon)), ...stellenInGruppe(g)];
    this.orteCache = { g: g.id, quelle, stellen: st, orte };
    return orte;
  }

  /** Welche Einrichtung (Pflegeheim, Arztpraxis, Schule) steht an dieser Stelle? Aus den Orten (POIs) */
  private einrichtungAmOrt(lat: number, lon: number): { arten: OrtArt[]; name?: string } {
    const arten: OrtArt[] = [];
    let name: string | undefined;
    for (const art of ["pflegeheim", "arzt", "schule"] as OrtArt[]) {
      const o = this.poisFuer(art, null).find((x) => distanceM(x, { lat, lon }) < 150);
      if (o) {
        arten.push(art);
        if (art === "pflegeheim") name = o.name;
      }
    }
    return { arten, name };
  }

  /** Einsatzort der Fallgeschichte: Orte, für die es echte POIs gibt, werden bevorzugt */
  private ortArtWaehlen(v: { orte: OrtArt[]; ortModus?: OrtModus; anrufer: AnruferTyp[]; auchGeschlossen?: boolean }, alter: number | null, thema?: string | null): OrtArt {
    let kand = ortKandidaten(v);
    // Orte, die gerade zu haben, fallen weg (außer der Fall darf auch dort passieren, z. B. betrunkene Person)
    if (!v.auchGeschlossen) {
      const offen = kand.filter(([o]) => ortArtOffen(o, this.state.zeit));
      if (offen.length) kand = offen;
    }
    // Arbeit und Baustelle nur im Arbeitsalter (wenn es noch etwas anderes gibt)
    if (typeof alter === "number" && (alter < 15 || alter > 72)) {
      const ohne = kand.filter(([o]) => o !== "arbeit" && o !== "baustelle");
      if (ohne.length) kand = ohne;
    }
    // Orte, die zum Fall passen (Tierbiss → Tierpark/Reitanlage, Intoxikation → Disco), kommen öfter vor
    if (thema) kand = kand.map(([o, w]) => [o, this.poisFuer(o, alter).some((x) => ortGewicht(x.kategorien, thema, alter) >= 4) ? w * 2.5 : w] as [OrtArt, number]);
    // Einrichtungen (Pflegeheim, Ordination, Schule, Bahnhof) nur, wo es so einen Ort im Gebiet gibt
    const ohneEinrichtung = kand.filter(([o]) => !ORT_NUR_MIT_POI.includes(o) || this.poisFuer(o, alter, undefined, v.auchGeschlossen).length > 0);
    if (ohneEinrichtung.length) kand = ohneEinrichtung;
    if (!v.ortModus || v.ortModus === "nur") {
      const orte = kand.map(([o]) => o);
      const mitPoi = orte.filter((o) => this.poisFuer(o, alter).length > 0);
      const passend = thema ? mitPoi.filter((o) => this.poisFuer(o, alter).some((x) => ortGewicht(x.kategorien, thema, alter) >= 4)) : [];
      if (passend.length && Math.random() < 0.6) return pick(passend);
      return mitPoi.length && Math.random() < 0.6 ? pick(mitPoi) : pick(orte);
    }
    const sum = kand.reduce((a, [, w]) => a + w, 0);
    let r = Math.random() * sum;
    for (const [o, w] of kand) if ((r -= w) <= 0) return o;
    return kand[kand.length - 1][0];
  }

  /** Adresse eines passenden POI (meistens – manchmal passiert es trotzdem woanders) */
  private async poiAdresse(
    art: OrtArt,
    alter: number | null,
    thema?: string | null,
    nurKat?: string[],
    filter?: (o: { lat: number; lon: number }) => boolean,
    auchGeschlossen = false,
  ): Promise<(Awaited<ReturnType<typeof randomAddresses>>[number] & { kat?: string; stelle?: Einsatzstelle; geschlossen?: boolean }) | null> {
    // offene Orte zuerst; geschlossene nur, wenn der Fall auch dort passieren kann
    let kand = this.poisFuer(art, alter, nurKat).filter((o) => !filter || filter(o));
    if (!kand.length && auchGeschlossen) kand = this.poisFuer(art, alter, nurKat, true).filter((o) => !filter || filter(o));
    else if (auchGeschlossen && Math.random() < 0.5) kand = this.poisFuer(art, alter, nurKat, true).filter((o) => !filter || filter(o));
    // Pflegeheim, Ordination, Schule und Fälle mit eigenem Ort: immer dort; sonst passiert es manchmal auch woanders (auf der Straße meist nicht an einer Haltestelle)
    if (!kand.length || (!nurKat?.length && !ORT_NUR_MIT_POI.includes(art) && Math.random() > (POI_ANTEIL[art] ?? 0.8))) return null;
    // genaue Kategorie mit passendem Thema und Alter bevorzugt (Huftritt → Reitanlage, Fieberkrampf → Kindergarten)
    const gew = kand.map((x) => ortGewicht(x.kategorien, thema, alter));
    let r = Math.random() * gew.reduce((a, b) => a + b, 0);
    let o = kand[kand.length - 1];
    for (let i = 0; i < kand.length; i++) if ((r -= gew[i]) <= 0) {
      o = kand[i];
      break;
    }
    // Einsatzstelle (Strecke, Fläche): keine Hausnummer – der Anrufer beschreibt, wo er ist
    if (o.kind === "stellen" && o.stelle && STELLE_FLAECHE.has(o.stelle.typ)) {
      const b = stelleBeschreibung(o.stelle);
      return { kat: o.stelle.typ, stelle: o.stelle, label: b, street: o.stelle.name, number: "", postcode: "", city: o.stelle.ort, lat: o.lat, lon: o.lon, place: false };
    }
    const d = 0.002;
    const hits = (await randomAddresses([o.lon - d, o.lat - d, o.lon + d, o.lat + d], 8)).filter((h) => !h.place);
    hits.sort((a, b) => distanceM(a, o) - distanceM(b, o));
    const h = hits[0] && distanceM(hits[0], o) < 250 ? hits[0] : null;
    // welche Kategorie des Ortes passt zum Fall (ein Ort kann Bahnhof und Bushaltestelle sein)
    const keys = nurKat?.length ? nurKat.filter((k) => kategorienFuerOrtArt(art, alter).includes(k) || !ortKategorie(k)?.ortArt) : kategorienFuerOrtArt(art, alter);
    // bei mehreren passenden Kategorien eine, die gerade offen hat (Lokal ja, Heuriger um 3 Uhr nicht)
    const passendeKat = o.kategorien.filter((k) => keys.includes(k));
    const offeneKat = passendeKat.filter((k) => katOffen(k, this.state.zeit));
    const kat = (offeneKat.length ? offeneKat : passendeKat).sort((a, b) => ortGewicht([b], thema, alter) - ortGewicht([a], thema, alter))[0];
    // unauffällige Stelle (Bahnübergang, Kreisverkehr …): heißt nach der Art, nicht nach dem Namen
    const name = o.kind === "stellen" ? stellenName(kat, o.name) : o.name;
    if (o.kind === "stellen" && !h && o.stelle) {
      const b = stelleBeschreibung(o.stelle);
      return { kat, stelle: o.stelle, label: b, street: o.stelle.name, number: "", postcode: "", city: o.stelle.ort, lat: o.lat, lon: o.lon, place: false };
    }
    return {
      kat,
      ...(kat && !katOffen(kat, this.state.zeit) ? { geschlossen: true } : {}),
      label: h ? `${name}, ${h.label}` : `${name}${o.ort ? `, ${o.ort}` : ""}`,
      street: h?.street ?? o.name,
      number: h?.number ?? "",
      postcode: h?.postcode ?? "",
      city: h?.city || o.ort,
      lat: o.lat,
      lon: o.lon,
      place: false,
    };
  }

  /** Zufällige Adresse im Umkreis eines Punktes (in der bespielten Funkgruppe) */
  private async adresseNahe(p: LatLon | undefined, radius: number): Promise<Awaited<ReturnType<typeof randomAddresses>>[number] | null> {
    if (!p) return null;
    const g = this.funkgruppe();
    const dLat = radius / 111_320;
    const dLon = radius / (111_320 * Math.cos((p.lat * Math.PI) / 180));
    for (let i = 0; i < 4; i++) {
      const hits = await randomAddresses([p.lon - dLon, p.lat - dLat, p.lon + dLon, p.lat + dLat], 8);
      const drin = hits.find((h) => inFunkgruppe(g, h.lat, h.lon) && distanceM(h, p) <= radius);
      if (drin) return drin;
    }
    return null;
  }

  /** Echte Hausadresse (Straße + Hausnummer), nicht direkt bei einem Krankenhaus – für Wohnadressen von KT-Patienten */
  private istWohnadresse(h: { number: string; place: boolean; lat: number; lon: number }): boolean {
    if (h.place || !h.number.trim()) return false;
    return !store.list("hospitals").some((k) => distanceM(k, h) < 300);
  }

  private async wohnadresseImGebiet(): Promise<Awaited<ReturnType<typeof randomAddresses>>[number] | null> {
    const g = this.funkgruppe();
    for (let i = 0; i < 8; i++) {
      const hits = await randomAddresses(g.bbox, 8);
      const drin = hits.find((h) => inFunkgruppe(g, h.lat, h.lon) && this.istWohnadresse(h));
      if (drin) return drin;
    }
    return null;
  }

  private async adresseImGebiet(): Promise<Awaited<ReturnType<typeof randomAddresses>>[number] | null> {
    const g = this.funkgruppe();
    for (let i = 0; i < 6; i++) {
      const hits = await randomAddresses(g.bbox, 8);
      const drin = hits.find((h) => inFunkgruppe(g, h.lat, h.lon));
      if (drin) return drin;
    }
    return null;
  }

  /** Wetter-Einstellungen */
  wetterOpt(): WetterOpt {
    const s = this.settings;
    // Testmodus des Piloten: immer Flugwetter (feste, ruhige Lage ohne Wechsel)
    if (this.pilotTest) return { wechsel: 0, jahreszeit: s.jahreszeit ?? "auto", festLage: lageVon(this.pilotTestLage ?? "klar"), festTemp: this.pilotTestLage && LAGE[this.pilotTestLage].art === "schnee" ? -3 : (s.wetterFestTemp ?? 15), echt: undefined };
    const alt = s.wetterModus === "fest" ? 0 : s.wetterModus === "wechselhaft" ? 80 : 50;
    return {
      wechsel: Math.max(0, Math.min(100, s.wetterWechsel ?? alt)),
      jahreszeit: s.jahreszeit ?? "auto",
      festLage: lageVon(s.wetterFestLage ?? "klar"),
      festTemp: s.wetterFestTemp ?? 18,
      echt: s.wetterEcht ? this.state.wetterEcht : undefined,
    };
  }

  /** Fahrzeuge über der Dienstzeit, die gerade per Funk zugesagt haben (Alarmierung darf durch) */
  private ueberzeitFreigabe = new Set<string>();
  private echtLaedt = false;
  private echtNaechsterVersuch = 0;
  private echtFehlerGemeldet = false;

  /** Echtes Wetter laden, wenn eingestellt und die geladenen Stunden nicht (mehr) reichen */
  private echtwetterPruefen(t: number): void {
    if (!this.settings.wetterAktiv || !this.settings.wetterEcht || this.echtLaedt || performance.now() < this.echtNaechsterVersuch) return;
    const e = this.state.wetterEcht;
    const STD = 3_600_000;
    if (e?.length && t >= e[0].t && t < e[e.length - 1].t - 6 * STD) return;
    const ganzNeu = !e?.length || t < e[0].t || t >= e[e.length - 1].t + STD;
    this.echtLaedt = true;
    const g = mitteVon(this.funkgruppe());
    void echtwetterLaden(g.lat, g.lon, t)
      .then((daten) => {
        this.state.wetterEcht = daten;
        this.state.wetterEchtStand = { ok: true, text: "Echtes Wetter (Open-Meteo)" };
        this.echtFehlerGemeldet = false;
        this.echtNaechsterVersuch = performance.now() + 60_000;
        const o = this.wetterOpt();
        const jetzt = echtBei(this.state.zeit, o);
        if (ganzNeu && jetzt) {
          // sofort aufs echte Wetter umstellen (ohne Übergang)
          this.state.wetter = wetterSetzen(jetzt.lage, this.state.zeit, o, this.state.wetter);
          this.state.wetter.vorher = null;
          this.state.wetter.bis = jetzt.t + STD;
          this.state.wetter.wind = Math.round(jetzt.wind);
          this.state.wetter.richtung = Math.round(jetzt.richtung);
        }
        this.state.wetter.plan = [];
        this.emit();
      })
      .catch((err) => {
        const text = String((err as Error)?.message ?? err);
        this.state.wetterEchtStand = { ok: false, text };
        this.echtNaechsterVersuch = performance.now() + 5 * 60_000;
        if (!this.echtFehlerGemeldet) {
          this.echtFehlerGemeldet = true;
          this.funk("Wetterdienst", null, `Echtes Wetter nicht verfügbar – simuliertes Wetter. ${text}`, "info");
        }
        this.emit();
      })
      .finally(() => {
        this.echtLaedt = false;
      });
  }

  /** aktuelle Temperatur (°C) */
  temperatur(): number {
    const w = this.state.wetter;
    return temperatur(this.state.zeit, lageVon(w.lage), this.wetterOpt(), { lage: w.vorher, seit: w.seit });
  }

  /** alle aktuellen Wetterwerte (Wind, Sicht …) */
  wetterWerte(): WetterWerte {
    return wetterJetzt(this.state.wetter, this.state.zeit, this.wetterOpt());
  }

  /** stündliche Wetterprognose */
  wetterPrognose(stunden = 12): PrognoseStunde[] {
    return prognose(this.state.wetter, this.state.zeit, this.wetterOpt(), stunden);
  }

  /** Flugbetrieb wetterbedingt nicht möglich? */
  flugverbotJetzt(): boolean {
    return this.settings.wetterAktiv && flugverbot(this.state.wetter.lage, this.state.wetter.wind ?? 0);
  }

  /**
   * Geänderte Wetter-Einstellungen übernehmen.
   * fliessend: das aktuelle Wetter bleibt, nur die Vorhersage wird nach den neuen Einstellungen neu gerechnet –
   * das Wetter geht mit den nächsten Wechseln sanft in das neue Muster über.
   * neu: Wetter und Vorhersage werden sofort komplett neu gesetzt.
   */
  wetterUebernehmen(art: "fliessend" | "neu"): void {
    const o = this.wetterOpt();
    const t = this.state.zeit;
    const w = this.state.wetter;
    if (art === "neu" || o.wechsel <= 0) {
      const start = o.wechsel <= 0 ? o.festLage : nextWetter(t, null, o).lage;
      this.state.wetter = wetterSetzen(lageVon(start), t, o, w);
      this.state.wetter.vorher = null; // kein Übergang: sofort das neue Wetter
    } else {
      // nächster Wechsel spätestens nach dem neuen Takt, Vorhersage neu
      w.plan = [];
      const takt = nextWetter(t, w.lage, o, w.wind, w.richtung);
      w.bis = Math.min(w.bis, t + Math.max(10 * 60_000, takt.bis - t));
      planAuffuellen(w, o);
    }
    this.funk("Wetterdienst", null, `Wetter: ${WETTER_LABEL[lageVon(this.state.wetter.lage)]}`, "info");
    this.emit();
  }

  setWetter(lage: Wetter["lage"]): void {
    this.state.wetter = wetterSetzen(lageVon(lage), this.state.zeit, this.wetterOpt(), this.state.wetter);
    this.funk("Wetterdienst", null, `Wetter: ${WETTER_LABEL[lageVon(lage)]}`, flugverbot(lageVon(lage)) ? "warnung" : "info");
    this.emit();
  }

  // ------------------------------------------------------------------ Uhr

  start(): void {
    if (this.timer !== undefined) return;
    this.lastReal = performance.now();
    this.timer = window.setInterval(() => this.tick(), 250);
    this.state.laeuft = true;
    this.emit();
  }

  pause(): void {
    if (this.timer !== undefined) window.clearInterval(this.timer);
    this.timer = undefined;
    this.state.laeuft = false;
    this.emit();
  }

  /** Wie schnell die Spielzeit gerade wirklich läuft (0 = Pause; Spieler-NAH in der Luft bremst auf 1) */
  wirksamesTempo(): number {
    if (!this.state.laeuft) return 0;
    return this.state.tempo > 1 && this.zeitBremse() ? 1 : this.state.tempo;
  }

  setTempo(t: number): void {
    this.state.tempo = t;
    this.emit();
  }

  private tick(): void {
    const nowReal = performance.now();
    // Spieler-NAH in der Luft: Flugsimulatoren laufen in Echtzeit – dann kein Zeitraffer
    const tempo = this.state.tempo > 1 && this.zeitBremse() ? 1 : this.state.tempo;
    const dt = Math.min(2000, nowReal - this.lastReal) * tempo;
    this.lastReal = nowReal;
    this.state.zeit += dt;
    const t = this.state.zeit;

    this.echtwetterPruefen(t);
    if (this.settings.wetterAktiv && (t >= this.state.wetter.bis || !this.state.wetter.plan?.length || (this.wetterOpt().wechsel <= 0 && this.state.wetter.lage !== this.wetterOpt().festLage))) {
      if (wetterFortschreiben(this.state.wetter, t, this.wetterOpt())) {
        this.funk("Wetterdienst", null, `Wetter: ${WETTER_LABEL[this.state.wetter.lage]}`, flugverbot(this.state.wetter.lage, this.state.wetter.wind) ? "warnung" : "info");
      }
    }
    this.runGenerator(dt);
    this.ktTick(t, dt);
    this.dienstTick(t);
    this.pilotWache();
    for (const fz of Object.values(this.state.fahrzeuge)) this.updateVehicle(fz, t);
    this.partnerTick(t);
    this.flugTick(t);
    this.gsTick(t);
    this.khTick(t);
    this.checkKhAnfragen(t);
    this.standortTick(t);
    this.anrufeTick(t);
    this.lageTick(t);
    this.funkTick(t);
    this.emit();
  }

  // ------------------------------------------------------------------ Fahrzeuge

  /** Übernimmt aktive RTW/KTW/NEF/NAH aus den Stammdaten (neue kommen dazu, gelöschte gehen). */
  private syncVehicles(): void {
    if (this.mode === "client") return;
    const stations = store.stationsById();
    const wanted = store
      .list("vehicles")
      .filter((v) => v.aktiv && ACTIVE_CATEGORIES.includes(v.kategorie) && stations.has(v.dienststelleId));
    const ids = new Set(wanted.map((v) => v.id));
    for (const id of Object.keys(this.state.fahrzeuge)) {
      const fz = this.state.fahrzeuge[id];
      if (fz.dispoMobil) continue;
      fz.geloescht = !ids.has(id) || undefined;
      if (fz.geloescht) this.geloeschtesEntfernen(fz);
    }
    for (const v of wanted) {
      const st = stations.get(v.dienststelleId)!;
      const existing = this.state.fahrzeuge[v.id];
      const rmTyp = rmTypVon(v);
      if (existing) {
        if (existing.rmTyp !== rmTyp) existing.besetzung = generiereBesetzung(rmTyp);
        if (existing.stationId !== st.id || existing.heim.lat !== st.lat || existing.heim.lon !== st.lon) this.umstationieren(existing, st);
        Object.assign(existing, {
          funkrufname: v.funkrufname,
          kurzname: v.kurzname,
          kategorie: v.kategorie,
          rmTyp,
          nachtflug: v.nachtflug,
          stationName: st.name,
          naAbholung: v.naAbholung?.trim() || undefined,
          ...fzArt(v, rmTyp),
        });
        continue;
      }
      this.state.fahrzeuge[v.id] = {
        id: v.id,
        funkrufname: v.funkrufname,
        kurzname: v.kurzname,
        kategorie: v.kategorie,
        rmTyp,
        besetzung: generiereBesetzung(rmTyp),
        stationId: st.id,
        stationName: st.name,
        heim: { lat: st.lat, lon: st.lon },
        lat: st.lat,
        lon: st.lon,
        status: "freiWache",
        phase: "frei",
        phaseEnde: null,
        einsatzId: null,
        fahrt: null,
        nachtflug: v.nachtflug,
        begleitet: false,
        naAbholung: v.naAbholung?.trim() || undefined,
        ...fzArt(v, rmTyp),
      };
    }
    this.dispoMobilSync();
    this.dienstplaene = new Map(wanted.map((v) => [v.id, v.dienstplan ?? []]));
    this.dienstTick(this.state.zeit, true);
  }

  /** Andere Dienststelle (oder die Dienststelle liegt woanders): steht es daheim, steht es gleich dort, sonst fährt es nach dem Einsatz hin */
  private umstationieren(fz: SimFahrzeug, st: Station): void {
    const daheim = this.aufWache(fz) && !fz.standort && !fz.pilot && !fz.einsatzId && !fz.kt?.aktiv;
    const heimwaerts = !fz.pilot && !fz.naZurueck && !fz.standort?.unterwegs && (fz.phase === "rueckfahrt" || (fz.phase === "routing" && fz.fahrtZiel?.phase === "rueckfahrt"));
    fz.stationId = st.id;
    fz.heim = { lat: st.lat, lon: st.lon };
    if (daheim) Object.assign(fz, fz.heim);
    else if (heimwaerts) {
      this.position(fz, this.state.zeit);
      this.fahre(fz, fz.heim, "rueckfahrt", false);
    }
    if (fz.kt && !fz.kt.aktiv) void this.ktLosUmRechnen(fz).then(() => this.emit());
  }

  /** Aus den Daten gelöscht: weg damit, sobald nichts mehr läuft (true = entfernt) */
  private geloeschtesEntfernen(fz: SimFahrzeug): boolean {
    if (fz.einsatzId || fz.kt?.aktiv) return false;
    this.ktPlanLoesen(fz, `${fz.funkrufname} gibt es nicht mehr`, false);
    delete this.state.fahrzeuge[fz.id];
    return true;
  }

  /** Zusatz zur Löschfrage: Fahrzeuge (auch die einer Dienststelle), die gerade unterwegs sind, verschwinden erst danach */
  loeschHinweis(kind: string, id: string): string {
    const weg = Object.values(this.state.fahrzeuge).filter((f) => (kind === "vehicles" ? f.id === id : kind === "stations" && f.stationId === id) && (f.einsatzId || f.kt?.aktiv));
    if (!weg.length) return "";
    const eins = weg.length === 1;
    return ` ${weg.map((f) => f.funkrufname).join(", ")} ${eins ? "ist" : "sind"} gerade im Einsatz: ${eins ? "Das Fahrzeug macht" : "Die Fahrzeuge machen"} ihn noch fertig und ${eins ? "verschwindet" : "verschwinden"} dann.`;
  }

  /** Dienstpläne der Fahrzeuge (aus den Stammdaten) */
  private dienstplaene = new Map<string, Schicht[]>();
  private letzterDienstTick = 0;

  /** Dienstplan eines Fahrzeugs (leer = rund um die Uhr) */
  dienstplanVon(id: string): Schicht[] {
    return this.dienstplaene.get(id) ?? [];
  }

  /** Ist das Fahrzeug zum Zeitpunkt t laut Dienstplan im Dienst? */
  imDienstUm(fz: SimFahrzeug, t: number): boolean {
    if (fz.ersatzFuer) return !fz.ausserDienst && t <= this.state.zeit + 30 * MIN; // hängt am Flugwetter, nicht am Plan
    return imDienst(this.dienstplanVon(fz.id), t, fz.heim);
  }

  /**
   * Schichtwechsel und Dienstende: neue Schicht = neues Team. Läuft gerade ein Einsatz oder Transport,
   * macht das alte Team ihn fertig; gewechselt (bzw. abgemeldet) wird danach.
   */
  private dienstTick(t: number, sofort = false): void {
    if (!sofort && t - this.letzterDienstTick < 20_000 && t >= this.letzterDienstTick) return;
    this.letzterDienstTick = t;
    let geaendert = false;
    for (const fz of Object.values(this.state.fahrzeuge)) if (fz.geloescht && this.geloeschtesEntfernen(fz)) geaendert = true;
    // Hubschrauber: kann er nicht fliegen (Wetter, Nacht ohne Nachtflug), meldet er sich ab – und bei Flugwetter wieder an
    for (const fz of Object.values(this.state.fahrzeuge)) {
      if (!fliegt(fz) || fz.ausserDienst) continue;
      const hindernis = this.flugHindernis(fz);
      if (hindernis && !fz.flugAbgemeldet && fz.status !== "abgemeldet" && this.dienstfrei(fz) && !fz.kt) {
        fz.flugAbgemeldet = true;
        this.statusWechsel(fz, "abgemeldet", "kein Flugwetter");
        geaendert = true;
      } else if (!hindernis && fz.flugAbgemeldet) {
        fz.flugAbgemeldet = false;
        if (fz.status === "abgemeldet" && !(fz.defektBis && fz.defektBis > t)) this.statusWechsel(fz, fz.phase === "frei" && distanceM(fz, fz.heim) < 80 ? "freiWache" : "freiFunk", "wieder Flugwetter");
        geaendert = true;
      }
    }
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const plan = this.dienstplaene.get(fz.id);
      if (!plan) continue;
      let w = aktuelleSchicht(plan, t, fz.heim);
      let nah: SimFahrzeug | undefined;
      if (fz.ersatzFuer) {
        // Ersatz-NEF: angemeldet, solange „sein“ Hubschrauber im Dienst ist, aber nicht fliegen kann
        nah = Object.values(this.state.fahrzeuge).find((x) => x.funkrufname === fz.ersatzFuer || x.kurzname === fz.ersatzFuer);
        const nahW = nah ? aktuelleSchicht(this.dienstplanVon(nah.id), t, nah.heim) : null;
        // Hubschrauber im Dienst, kann aber wegen des WETTERS nicht fliegen → Ausweich-NEF fährt.
        // Nacht ist kein Grund: ein Hubschrauber, der nur bei Tag fliegt, hat in der Nacht kein Ersatz-NEF.
        w = nah && nahW && !nah.ausserDienst && this.wetterHindertFlug(nah) ? { ...nahW, key: `${nahW.key}#boden` } : null;
        fz.dienstEnde = null;
        fz.dienstBeginn = null;
      } else {
        fz.dienstEnde = w ? dienstEnde(plan, t, fz.heim) : null;
        fz.dienstBeginn = w ? null : naechsterBeginn(plan, t, fz.heim);
      }
      const key = w?.key ?? null;
      if (fz.schicht === undefined) {
        // erster Blick (Programmstart): ohne Teamwechsel übernehmen
        fz.schicht = key;
        if (!key && this.dienstfrei(fz) && !(fz.kt?.fahrten.length ?? 0)) this.abmeldenDienst(fz, false);
        geaendert = true;
        continue;
      }
      if (key === fz.schicht) {
        // laut Dienstplan nicht im Dienst, aber nicht abgemeldet (ältere Spielstände): abmelden
        if (!key && fz.ausserDienst && fz.status !== "abgemeldet" && this.dienstfrei(fz) && !(fz.kt?.fahrten.length ?? 0)) {
          this.abmeldenDienst(fz, false);
          geaendert = true;
        }
        if (fz.wechselOffen) {
          fz.wechselOffen = null;
          geaendert = true;
        }
        this.heimWennFrei(fz);
        continue;
      }
      // alte Mannschaft macht laufende Arbeit fertig; gewechselt (bzw. abgemeldet) wird nur auf der Dienststelle
      const offen: "wechsel" | "ende" = key ? "wechsel" : "ende";
      if (fz.wechselOffen !== offen) {
        fz.wechselOffen = offen;
        geaendert = true;
      }
      if (!this.dienstfrei(fz) || (!key && (fz.kt?.fahrten.length ?? 0) > 0)) continue;
      if (!fz.ersatzFuer && !fliegt(fz) && !this.aufWache(fz)) {
        // frei, aber unterwegs: still zurück zur Dienststelle (Status bleibt, weiter alarmierbar)
        this.heimWennFrei(fz, true);
        continue;
      }
      fz.schicht = key;
      fz.wechselOffen = null;
      geaendert = true;
      const vorgemerkt = fz.ueberzeitFuer;
      if (key) {
        // Ersatz-NEF: dieselbe Besatzung wie am Hubschrauber (ohne Pilot)
        const crew = nah?.besetzung.filter((x) => x.quali !== "Pilot");
        fz.besetzung = crew?.length ? crew.map((x) => ({ ...x })) : generiereBesetzung(fz.rmTyp);
        if (fz.ausserDienst) {
          fz.ausserDienst = false;
          if (fz.status === "abgemeldet" && !(fz.defektBis && fz.defektBis > t)) this.statusWechsel(fz, fz.phase === "frei" && distanceM(fz, fz.heim) < 80 ? "freiWache" : "freiFunk", "Dienstbeginn");
        }
        // war für einen Einsatz vorgemerkt: das neue Team übernimmt – normal alarmieren
        if (vorgemerkt) {
          fz.ueberzeitFuer = null;
          const ev = this.einsatz(vorgemerkt);
          if (ev && ev.zustand !== "abgeschlossen") this.alarmiere(ev.id, [fz.id]);
        }
      } else {
        fz.ueberzeitFuer = null;
        this.abmeldenDienst(fz);
      }
    }
    if (geaendert && !sofort) this.emit();
  }

  /** Steht frei auf der Dienststelle */
  private aufWache(fz: SimFahrzeug): boolean {
    return fz.phase === "frei" && distanceM(fz, fz.heim) < 80;
  }

  /** Frei über Funk und nicht auf der Dienststelle: still heimfahren (auch ohne Wechsel – so ist es immer).
   *  Bereitschaft an einem anderen Ort bleibt stehen, außer ein Wechsel ist fällig. */
  private heimWennFrei(fz: SimFahrzeug, wechsel = false): void {
    if (fz.phase !== "frei" || fz.einsatzId || fz.kt || fliegt(fz) || fz.ersatzFuer || this.routingBusy.has(fz.id)) return;
    // auf Anweisung der Leitstelle woanders (halten, verlegt): bleibt – nur zum Schichtwechsel heim
    if (fz.standort) {
      if (!wechsel) return;
      fz.standort = null;
    }
    if (distanceM(fz, fz.heim) < 80) return;
    if (fz.status === "bereitschaft" && !wechsel) return;
    if (fz.status !== "freiFunk" && fz.status !== "bereitschaft") return;
    this.fahre(fz, fz.heim, "rueckfahrt", false);
  }

  /** Nichts zu tun (kein Einsatz, kein Transport, nichts vorgemerkt) – Wechsel/Dienstende möglich */
  private dienstfrei(fz: SimFahrzeug): boolean {
    if (fz.einsatzId || fz.kt?.aktiv) return false;
    return fz.phase === "frei" || fz.phase === "rueckfahrt";
  }

  /** Dienstende: Fahrzeug meldet sich ab (fährt ggf. noch heim) */
  private abmeldenDienst(fz: SimFahrzeug, merken = true): void {
    fz.ausserDienst = true;
    if (merken) this.statusWechsel(fz, "abgemeldet", "Dienstende");
    else fz.status = "abgemeldet";
    if (fz.phase === "frei" && distanceM(fz, fz.heim) >= 80 && !this.routingBusy.has(fz.id)) this.fahre(fz, fz.heim, "rueckfahrt", false);
  }

  statusDef(key: StatusKey) {
    return this.settings.status.find((s) => s.key === key)!;
  }

  /** Besetzung manuell ändern (Kontextmenü „Besetzung ändern“). */
  setzeBesetzung(id: string, besetzung: Platz[]): void {
    const fz = this.state.fahrzeuge[id];
    if (!fz) return;
    fz.besetzung = besetzung.map((p) => ({ ...p }));
    this.emit();
  }

  /** Kann Patienten transportieren (RTW, RTW-C, KTW, Sekundärfahrzeuge) */
  transportfaehig(fz: SimFahrzeug): boolean {
    return ["RTW", "RTW-C", "NAW", "KTW", "SKTW", "SRTW", "SNAW", "BIT"].includes(fz.rmTyp);
  }

  /** Hat einen Notarzt an Bord (NEF, NAH, SNAW) */
  mitNotarzt(fz: SimFahrzeug): boolean {
    return ["NEF", "NAH", "ITH", "SNAW", "NAW"].includes(fz.rmTyp);
  }

  /** Wer spricht am Funk für den Einsatz? Der BEL vor Ort ist Ansprechpartner Nr. 1. */
  private sprecher(e: Einsatz, sonst: SimFahrzeug): SimFahrzeug {
    return this.einsatzFz(e).find((x) => x.rmTyp === "BEL" && x.phase === "vorOrt") ?? sonst;
  }

  verfuegbar(fz: SimFahrzeug): boolean {
    return this.statusDef(fz.status).verfuegbar && !fz.einsatzId && !fz.kt?.aktiv && !fz.ausserDienst && !fz.geloescht;
  }

  /** Hält gerade nur das Wetter den Hubschrauber am Boden? (Nacht ohne Nachtflug zählt nicht – dann fliegt er ohnehin nicht) */
  wetterHindertFlug(fz: SimFahrzeug): boolean {
    if (!this.flugverbotJetzt()) return false;
    return !(istNacht(this.state.zeit, fz.heim.lat, fz.heim.lon) && !fz.nachtflug);
  }

  /** Kann der Hubschrauber gerade fliegen? Gibt den Grund zurück, wenn nicht. */
  flugHindernis(fz: SimFahrzeug): string | null {
    if (!fliegt(fz)) return null;
    if (this.flugverbotJetzt()) {
      const w = this.state.wetter;
      return `Flug wetterbedingt nicht möglich (${WETTER_LABEL[lageVon(w.lage)]}${(w.wind ?? 0) >= 50 ? ", Sturm" : ""})`;
    }
    if (istNacht(this.state.zeit, fz.heim.lat, fz.heim.lon) && !fz.nachtflug) {
      return "Kein Nachtflug möglich";
    }
    return null;
  }

  /** Status setzen und für „Statusänderungen“ merken */
  private statusWechsel(fz: SimFahrzeug, s: StatusKey, grund?: string): void {
    if (fz.status === s) return;
    const log = (this.state.statusLog ??= []);
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    const kt = !e && fz.kt?.aktiv ? fz.kt.fahrten.flat()[0] : undefined;
    log.push({ zeit: this.state.zeit, fzId: fz.id, funkrufname: fz.funkrufname, von: fz.status, nach: s, ...(e ? { einsatz: e.nummer } : kt ? { einsatz: this.ktAuftrag(kt)?.nummer } : {}), ...(grund ? { grund } : {}) });
    if (log.length > 500) log.splice(0, log.length - 500);
    fz.status = s;
  }

  protected setStatus(fz: SimFahrzeug, s: StatusKey, quiet = false, grund?: string): void {
    if (fz.status === s) return;
    this.statusWechsel(fz, s, grund);
    const def = this.statusDef(s);
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (e) this.log(e, /^\d+$/.test(def.nummer) ? `${fz.funkrufname}: Status ${def.nummer} – ${def.name}` : `${fz.funkrufname}: ${def.name}`);
    // „Alarmiert auf Wache/über Funk“ setzt die Leitstelle, nicht das Fahrzeug
    if (s === "alarmWache" || s === "alarmFunk") return;
    if (!quiet) this.funk(fz.funkrufname, fz.einsatzId, `Status ${def.nummer} – ${def.name}`, "status");
  }

  /** Manuelle Statusänderung durch den Disponenten (nur ohne Einsatz). */
  manualStatus(id: string, s: StatusKey): string | null {
    const fz = this.state.fahrzeuge[id];
    if (!fz) return "Fahrzeug nicht gefunden";
    if (fz.einsatzId) return "Fahrzeug ist im Einsatz – zuerst freigeben";
    if (fz.kt?.aktiv) return "Fahrzeug hat einen Krankentransport – zuerst den Auftrag beenden oder stornieren";
    // von Hand in Dienst genommen bzw. abgemeldet: gilt bis zum nächsten Schichtwechsel
    if (s !== "abgemeldet" && this.statusDef(s).verfuegbar) fz.ausserDienst = false;
    this.setStatus(fz, s, true, "von Hand");
    if (s === "freiWache") {
      fz.lat = fz.heim.lat;
      fz.lon = fz.heim.lon;
      fz.fahrt = null;
      fz.phase = "frei";
    }
    this.emit();
    return null;
  }

  private position(fz: { fahrt: Fahrt | null; lat: number; lon: number }, t: number): void {
    const f = fz.fahrt;
    if (!f) return;
    const el = (t - f.start) / 1000;
    if (el >= f.dauer) {
      const last = f.coords[f.coords.length - 1];
      fz.lon = last[0];
      fz.lat = last[1];
      return;
    }
    let i = 1;
    while (i < f.times.length && f.times[i] < el) i++;
    const t0 = f.times[i - 1];
    const t1 = f.times[i] ?? t0;
    const k = t1 > t0 ? (el - t0) / (t1 - t0) : 1;
    const a = f.coords[i - 1];
    const b = f.coords[i] ?? a;
    fz.lon = a[0] + (b[0] - a[0]) * k;
    fz.lat = a[1] + (b[1] - a[1]) * k;
  }

  private faktor(e: Einsatz | undefined): number {
    const st = e ? this.stufeVon(e) : undefined;
    return st?.sondersignal ? this.settings.sondersignalFaktor : 1;
  }

  /** Startet eine Fahrt (asynchron, Routing) und setzt danach die Phase. */
  protected fahre(fz: SimFahrzeug, ziel: LatLon, phase: Phase, sondersignal: boolean): void {
    // Spieler-NAH: der Pilot fliegt selbst
    if (fz.pilot) return;
    // NEF mit Notarzt im Krankenhaus: zuerst abholen bzw. nach dem Einsatz zurückbringen
    fz.naZurueck = false;
    const kh = this.naKh(fz);
    if (kh) {
      const p = khAnkunft(kh);
      if (!fz.naAnBord && NA_PHASEN.has(phase)) {
        fz.nachNa = { ziel, phase, blau: sondersignal };
        if (distanceM(fz, p) < 40) {
          fz.fahrt = null;
          fz.phase = "naEinstieg";
          fz.phaseEnde = this.state.zeit + this.naEinstiegMs(fz);
          return;
        }
        ziel = p;
        phase = "naAbholung";
      } else if (fz.naAnBord && phase === "rueckfahrt") {
        // schon beim Krankenhaus (z. B. nach dem Transport): Notarzt steigt aus
        if (distanceM(fz, p) < 40) fz.naAnBord = false;
        else {
          fz.naZurueck = true;
          ziel = p;
        }
      }
    }
    this.routingBusy.add(fz.id);
    // jede neue Fahrt (bzw. Halten) macht eine noch laufende Routenberechnung ungültig
    const nr = (this.fahrtNr.get(fz.id) ?? 0) + 1;
    this.fahrtNr.set(fz.id, nr);
    if (phase === "anfahrt") this.anfahrtRechnet.add(fz.id);
    else this.anfahrtRechnet.delete(fz.id);
    fz.phase = "routing";
    fz.fahrtZiel = { ziel: { lat: ziel.lat, lon: ziel.lon }, phase, blau: sondersignal };
    // KTW-B (Zivildienst) fährt nie mit Blaulicht
    if (fz.ohneBlaulicht) sondersignal = false;
    fz.blaulicht = sondersignal && !fliegt(fz);
    const von = { lat: fz.lat, lon: fz.lon };
    // Besatzung steigt ein; bei Fahrten zum Patienten bleibt das Fahrzeug auf der Straße stehen
    fz.fuss = null;
    const strasse = AN_STRASSE.has(phase) && !fliegt(fz) && !khAmZiel(ziel);
    fz.fussZiel = strasse ? { lat: ziel.lat, lon: ziel.lon } : null;
    // Hubschrauber ins Krankenhaus: auf dem Landeplatz
    if (fliegt(fz)) {
      const h = khAmZiel(ziel);
      const l = h ? khLandung(h) : null;
      if (l) ziel = l;
    }
    const p: Promise<Route> =
      fliegt(fz) ? Promise.resolve(flightRoute(von, ziel, this.settings.nahGeschwindigkeit)) : this.strassenRoute(von, ziel);
    void p.then((r) => {
      if (this.fahrtNr.get(fz.id) !== nr) return;
      this.routingBusy.delete(fz.id);
      this.anfahrtRechnet.delete(fz.id);
      fz.fahrtZiel = null;
      // inzwischen hat ein Pilot übernommen: er fliegt selbst
      if (fz.pilot) return;
      const wf = !fliegt(fz) && this.settings.wetterAktiv ? fahrFaktor(this.state.wetter.lage, this.temperatur()) : 1;
      const f = (sondersignal && !fliegt(fz) ? this.settings.sondersignalFaktor : 1) * wf;
      // Hubschrauber kreist 1–3 Mal über Einsatzorten (nicht über Krankenhäusern und Landeplätzen)
      const kreis = fliegt(fz) && phase === "anfahrt" && !this.istLandeplatz(ziel) ? platzrunden(r, ziel, 1 + Math.floor(Math.random() * 3)) : null;
      const r0 = kreis ?? (strasse ? anStrasse(r) : r);
      let rr: Route = { ...r0, times: r0.times.map((x) => x * f), duration: r0.duration * f };
      // Flughafen: Fahrzeuge von außen stehen an der Einfahrt eine Minute (Sicherheitskontrolle), hinein und hinaus
      if (!fliegt(fz) && !istFlughafenFz(fz)) rr = mitKontrolle(rr).route;
      fz.fahrt = { coords: rr.coords, times: rr.times, start: this.state.zeit, dauer: rr.duration, blau: sondersignal };
      if (kreis) Object.assign(fz.fahrt, { kreisAb: kreis.kreisAb, landungAb: kreis.landungAb });
      fz.phase = phase;
      fz.phaseEnde = this.state.zeit + fz.fahrt.dauer * 1000;
      // ab und zu: Zufahrt gesperrt, Umweg (die Besatzung meldet die Verspätung)
      const ev = phase === "anfahrt" && !fliegt(fz) && fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
      if (ev && !ev.gs && !ev.gsKind && fz.fahrt.dauer > 6 * 60 && this.settings.funkVielfalt !== false && Math.random() < 0.03) {
        // meist ein paar Minuten (gefunkt wird das nicht), selten eine Sperre mit großem Umweg
        const gross = Math.random() < 0.2;
        const plus = Math.round(gross ? rnd(10, 15) : rnd(2, 5));
        fz.phaseEnde += plus * MIN;
        fz.fahrt.dauer += plus * 60;
        fz.fahrt.times = fz.fahrt.times.map((x, i, a) => x + (plus * 60 * i) / Math.max(1, a.length - 1));
        // gemeldet wird erst ab 10 Minuten (Paul 12.11.: für 3 Minuten funkt niemand)
        if (plus >= 10) {
          const grund = pick(["Unfall auf der Strecke, Straße gesperrt", "Straße gesperrt, großräumige Umleitung", "Brückensperre, Umweg"]);
          this.fzRuft(fz, ev, "info", `${grund}, Eintreffen verzögert sich um ca. ${plus} Minuten`);
        }
      }
      this.emit();
    });
  }

  /**
   * Fahrzeug ist angekommen und steht auf der Straße: die Besatzung geht zu Fuß zum Patienten
   * (Zeit bis zum Patientenkontakt wird länger). Größere Entfernungen meldet sie per Funk.
   */
  private zuFuss(fz: SimFahrzeug, patient: LatLon, t: number, e: Einsatz | null): void {
    const ziel = fz.fussZiel;
    fz.fussZiel = null;
    if (!ziel || fliegt(fz) || fz.phaseEnde === null) return;
    const park = { lat: fz.lat, lon: fz.lon };
    // Patient liegt dort, wo er wirklich ist (Einsatz), sonst am Ziel der Fahrt (KT)
    const p = distanceM(patient, ziel) <= this.settings.verortungRadius ? patient : ziel;
    const m = distanceM(park, p);
    if (m < 15) return;
    const hinSek = m / GEHEN;
    fz.fuss = { park, ziel: { lat: p.lat, lon: p.lon }, m, ab: t, hinSek, zurueckSek: m / TRAGEN };
    fz.phaseEnde += hinSek * 1000;
    if (m >= FUSS_MELDEN_M) {
      const gerundet = Math.round(m / 50) * 50;
      const min = Math.max(1, Math.round(hinSek / 60));
      // nur das erste Fahrzeug meldet
      const schon = e && this.einsatzFz(e).some((x) => x !== fz && x.fuss && x.fuss.m >= FUSS_MELDEN_M);
      if (!schon) {
        if (e) this.log(e, `${fz.funkrufname}: Patient abseits der Straße, ca. ${gerundet} m Fußweg`);
        this.fzRuft(fz, e, "info", `Patient liegt abseits der Straße, ca. ${gerundet} Meter Fußweg, Patientenkontakt in ca. ${min} Minute${min === 1 ? "" : "n"}`);
      }
    }
  }

  /** Krankenhaus, in dem dieses NEF den Notarzt abholt (ID oder Name), sonst null */
  private naKh(fz: SimFahrzeug): Hospital | null {
    if (!fz.naAbholung || fliegt(fz)) return null;
    const x = fz.naAbholung;
    const h = store.get("hospitals", x) ?? store.list("hospitals").find((k) => k.kurzname === x || k.name === x);
    return h ?? null;
  }

  /** Notarzt steigt ein: sonst 1–2 Minuten, mit Frist (Abholen gehört zur Ausrückzeit) so, dass sie hält – mindestens 15 s */
  private naEinstiegMs(fz: SimFahrzeug): number {
    const normal = rnd(60, 120) * 1000;
    if (!fz.naFrist) return normal;
    return Math.max(15_000, Math.min(normal, fz.naFrist - this.state.zeit));
  }

  /** Umweg über das Krankenhaus (Notarzt abholen) für die Ankunftsschätzung: Startpunkt und Zusatzzeit */
  private naUmweg(fz: SimFahrzeug): { start: LatLon; sek: number } | null {
    const kh = this.naKh(fz);
    if (!kh || fz.naAnBord) return null;
    const p = khAnkunft(kh);
    return { start: p, sek: (distanceM(fz, p) * 1.3) / (45 / 3.6) + 90 };
  }

  /**
   * Route auf der Straße. Ziel ist ein Krankenhaus mit Rettungszufahrt? Dann über die Einfahrt zum Punkt P
   * (dort geht die Besatzung „ins KH“) – nicht irgendwo ans Haus. Ist der Weg auf dem Gelände eingezeichnet
   * (hin), fährt das Fahrzeug genau diesen Weg; steht es an P eines Hauses mit eingezeichneter Ausfahrt (aus),
   * fährt es zuerst diesen Weg hinaus.
   */
  protected strassenRoute(von: LatLon, ziel: LatLon): Promise<Route> {
    const start = khZufahrtAb(von);
    if (start?.aus?.length && distanceM(von, ziel) > 30) {
      const hinaus = gelaendeWeg([von, ...start.aus]);
      const ausfahrt = start.aus[start.aus.length - 1];
      return this.strassenRouteZiel(ausfahrt, ziel).then((rest) => routenVerbinden(hinaus, rest));
    }
    return this.strassenRouteZiel(von, ziel);
  }

  private strassenRouteZiel(von: LatLon, ziel: LatLon): Promise<Route> {
    const z = khZufahrtBei(ziel);
    if (!z) return route(von, ziel);
    const p = z.p;
    const ein = z.ein;
    // schon auf dem Gelände (näher an P als die Einfahrt) oder keine Einfahrt: direkt zu P
    if (!ein || distanceM(von, p) <= distanceM(ein, p) || distanceM(von, ein) < 30) return route(von, p);
    const aufGelaende = z.hin?.length ? Promise.resolve(gelaendeWeg([ein, ...z.hin, p])) : route(ein, p);
    return Promise.all([route(von, ein), aufGelaende]).then(([a, b]) => routenVerbinden(a, b));
  }

  /** Krankenhaus, Hubschrauberstützpunkt oder Landeplatz in der Nähe (≤ 300 m)? */
  private istLandeplatz(p: LatLon): boolean {
    const nah = (x: LatLon) => distanceM(p, x) < 300;
    if (store.list("hospitals").some(nah)) return true;
    if (store.list("pois").some((x) => poiKategorien(x).includes("landeplatz") && nah(x))) return true;
    return Object.values(this.state.fahrzeuge).some((f) => fliegt(f) && nah(f.heim));
  }

  private updateVehicle(fz: SimFahrzeug, t: number): void {
    if (fz.pilot) return this.pilotUpdate(fz, t);
    if (fz.phase === "routing") return;
    this.position(fz, t);
    if (fz.kt?.aktiv && !fz.einsatzId) {
      if (fz.quittUm && t >= fz.quittUm) {
        fz.quittUm = null;
        if (fz.status === "alarmWache") this.setStatus(fz, "alarmiert");
      }
      if (fz.phaseEnde !== null && t >= fz.phaseEnde) this.ktUpdate(fz, t);
      return;
    }
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (e && fz.phase === "warteKH") this.begleiterPruefen(fz, e, t);
    if (fz.phaseEnde === null || t < fz.phaseEnde) return;

    switch (fz.phase) {
      case "ausruecken": {
        if (!e || !e.adresse) return this.freigeben(fz);
        // Großschaden: alles außer der Schnelleinsatzgruppe in den Bereitstellungsraum (wartet, bis er festgelegt ist)
        if (e.gs && !e.gs.aufgehoben && e.gs.ziel[fz.id] === "br") {
          if (!e.gs.br) {
            e.gs.brNoetig = true;
            fz.phaseEnde = t + 20_000;
            break;
          }
          this.setStatus(fz, "zumBO");
          this.fahre(fz, e.gs.br, "bereitstellung", this.faktor(e) < 1);
          break;
        }
        // selten: technischer Defekt beim Ausrücken
        if (Math.random() < 0.004 && !fliegt(fz)) {
          this.log(e, `${fz.funkrufname}: technischer Defekt, nicht einsatzbereit`);
          this.fzRuft(fz, e, "nachforderung", "technischer Defekt am Fahrzeug, sind nicht einsatzbereit, bitte anderes Rettungsmittel alarmieren");
          // beim Patienten war noch niemand: ohne anderes Fahrzeug bleibt der Einsatz offen
          this.endegrund(e, fz, "storno");
          this.freigebenOffen(fz);
          fz.defektBis = t + rnd(30, 60) * MIN;
          this.setStatus(fz, "abgemeldet");
          return;
        }
        // NEF, das den Notarzt erst abholt: bleibt „alarmiert und quittiert“, bis es beim Krankenhaus losfährt
        this.setStatus(fz, this.naUmweg(fz) ? "alarmiert" : "zumBO");
        // Gewalt/Waffen: zuerst in den Bereitstellungsraum, bis die Polizei den Einsatzort sichert
        if (e.br && !e.boSicher) this.fahre(fz, e.br, "bereitstellung", this.faktor(e) < 1);
        else this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
        break;
      }
      case "bereitstellung": {
        fz.fahrt = null;
        if (!e) return this.freigeben(fz);
        if (this.gsZuSpaet(fz, e)) return;
        if (e.gs && !e.gs.aufgehoben && e.gs.ziel[fz.id] === "br") {
          // Großschaden: warten im Bereitstellungsraum (Status 3), bis die Einsatzleitung abruft
          fz.phase = "wartetBR";
          fz.phaseEnde = null;
          this.setStatus(fz, "amBO");
          this.log(e, `${fz.funkrufname} im Bereitstellungsraum`);
          this.funk(this.rufname(fz), e.id, "im Bereitstellungsraum eingetroffen", "status");
          break;
        }
        if (e.boSicher && e.adresse) {
          this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
          break;
        }
        const flug = e.flughafen?.flug;
        if (flug) {
          // angekündigter Notfall an Bord: am Warteort, bis das Flugzeug an der Abstellposition steht
          this.log(e, `${fz.funkrufname} am Warteort (Flug ${flug.nummer})`);
          if (!this.einsatzFz(e).some((x) => x !== fz && x.phase === "wartetBR")) this.fzRuft(fz, e, "info", `am Warteort bei der Feuerwehr-Wache 1, warten auf Flug ${flug.nummer}, Landung um ${hhmm(flug.landung)}`);
          fz.phase = "wartetBR";
          fz.phaseEnde = Math.max(t + MIN, flug.amStand + MIN);
          break;
        }
        this.log(e, `${fz.funkrufname} im Bereitstellungsraum`);
        if (!this.einsatzFz(e).some((x) => x !== fz && x.phase === "wartetBR")) {
          this.fzRuft(fz, e, "info", e.partner?.pol ? "im Bereitstellungsraum, warten auf Freigabe durch die Polizei" : "im Bereitstellungsraum, Polizei ist noch nicht alarmiert, bitte Polizei verständigen");
        }
        fz.phase = "wartetBR";
        fz.phaseEnde = t + 6 * MIN;
        break;
      }
      case "wartetBR": {
        if (!e) return this.freigeben(fz);
        if (e.boSicher && e.adresse) {
          this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
          break;
        }
        fz.phaseEnde = t + 6 * MIN;
        if (e.flughafen?.flug) break;
        // nur ein Fahrzeug erinnert
        const erstes = this.einsatzFz(e).find((x) => x.phase === "wartetBR");
        if (erstes === fz) this.fzRuft(fz, e, "nachforderung", e.partner?.pol ? "stehen weiterhin im Bereitstellungsraum, Einsatzort noch nicht freigegeben" : "stehen im Bereitstellungsraum, Polizei ist noch nicht alarmiert, bitte Polizei verständigen");
        break;
      }
      case "anfahrt": {
        fz.fahrt = null;
        if (!e) return this.freigeben(fz);
        this.setStatus(fz, "amBO");
        if (!e.adresse || this.niemandMehrDa(fz, e)) return;
        const d = distanceM(e.adresse, e.wahr);
        // Stimmt die Adresse (Anrufer hat sie richtig genannt) und liegt der Patient nur ein Stück weiter (Hinterhaus,
        // großes Gelände, Nachbarhaus), findet die Besatzung ihn nach kurzer Suche – „bitte Adresse prüfen“ nur, wenn
        // die Adresse wirklich falsch ist (Paul 12.11.2026: kam viel zu oft)
        const nahGenug = d <= this.settings.verortungRadius || (!e.meldung?.adresseFalsch && d <= Math.max(600, this.settings.verortungRadius * 2.4));
        if (nahGenug && d > this.settings.verortungRadius && (!e.wahr.fehleinsatz || e.gs || e.gsKind)) {
          this.log(e, `${fz.funkrufname}: Patient nach kurzer Suche gefunden (ca. ${Math.round(d / 10) * 10} m entfernt)`);
          if (this.settings.funkVielfalt !== false && Math.random() < 0.25)
            this.fzRuft(fz, e, "info", `zur Info: Patient im ${pick(["Hinterhaus", "Nachbarhaus", "Innenhof", "hinteren Teil des Geländes", "Nebengebäude"])} angetroffen, sind beim Patienten`);
        }
        if (!nahGenug) {
          fz.phase = "suche";
          fz.phaseEnde = t + 5 * MIN;
          if (!e.adressePruefen) {
            e.adressePruefen = true;
            e.adresseFalsch = (e.adresseFalsch ?? 0) + 1;
            const auch = e.adresseFalsch > 1 ? "auch hier " : "";
            this.log(e, `${fz.funkrufname}: ${auch}kein Patient an der angegebenen Adresse`);
            this.fzRuft(fz, e, "adresse", `${auch}kein Patient an der angegebenen Adresse, bitte Adresse prüfen`);
          }
        } else if (e.wahr.fehleinsatz && !e.gs && !e.gsKind) {
          // Fehleinsatz: kurz suchen, dann über Funk melden und einrücken
          fz.phase = "suche";
          fz.phaseEnde = t + rnd(3, 6) * MIN;
          this.log(e, `${fz.funkrufname}: kein Patient an der Adresse – suchen`);
        } else {
          fz.phase = "vorOrt";
          fz.phaseEnde = t + rnd(10, 22) * MIN + (d > this.settings.verortungRadius ? rnd(1, 3) * MIN : 0);
          fz.vorOrtSeit = t;
          fz.zwischenGemeldet = false;
          // Großschaden: die Einsatzleitung teilt die Patienten zu
          if (e.gs && !e.gs.aufgehoben) {
            fz.zwischenGemeldet = true;
            this.eintreffenLage(fz, e);
            break;
          }
          // manchmal: schwierige Zufahrt / Hausnummer schlecht auffindbar
          if (Math.random() < 0.06 && this.transportfaehig(fz)) {
            // kurze Verzögerung – wird nicht gefunkt (erst ab 10 Minuten)
            const plus = rnd(2, 4);
            fz.phaseEnde += plus * MIN;
          }
          if (fz.rmTyp === "BIT") fz.phaseEnde = t + rnd(20, 35) * MIN; // Schwerlast: Umlagern dauert
          if (istAcnCode(e.wahr.code)) {
            // Akutpflege zu Hause: die ACN versorgt 30–60 Minuten, der Patient bleibt daheim;
            // ein KTW/RTW kann das nicht – er nimmt den Patienten mit ins Krankenhaus
            if (fz.rmTyp === "ACN") fz.phaseEnde = t + rnd(30, 60) * MIN;
            else if (this.transportfaehig(fz) && !this.einsatzFz(e).some((x) => x.rmTyp === "ACN")) e.wahr.transport = true;
          }
          this.eintreffenLage(fz, e);
          // weiterer Notruf zum selben Großschaden: gehört jetzt zum ersten Einsatz bzw. rückt schon wieder ein
          if (fz.einsatzId !== e.id) break;
          this.ktHilfeDa(e, fz);
          const p0 = e.wahr.lage?.patienten[0];
          if (p0 && istStillstand(p0)) fz.phaseEnde = t + (this.fallVar(e)?.tot ? rnd(8, 15) : rnd(30, 45)) * MIN;
          // Fahrzeug steht auf der Straße: zu Fuß zum Patienten
          this.zuFuss(fz, e.wahr, t, e);
        }
        break;
      }
      case "vorOrt": {
        if (!e) return this.freigeben(fz);
        // Großschaden: am Berufungsort bis zur Zuteilung an einen Patienten (bzw. bis zum Ende)
        if (e.gs && !e.gs.aufgehoben && e.wahr.gs) {
          if (e.gs.phase === "ende") return this.freigeben(fz);
          fz.phaseEnde = null;
          break;
        }
        if (this.niemandMehrDa(fz, e)) return;
        // ohne Feuerwehr/Polizei/Berg-/Wasserrettung geht es nicht weiter (Befreiung, Eigenschutz, Suche)
        // Spieler-NAH ist mit Status 4 los (Patient an Bord bzw. bereit): niemand wartet mehr auf Feuerwehr/Polizei
        const warten = this.pilotPatientLos(e) ? [] : this.partnerBlockiert(e);
        if (warten.length) {
          fz.phaseEnde = t + 2 * MIN;
          const fehlen = warten.filter((x) => !e.partner?.[x.art]);
          // gefragt bzw. erinnert wird über partnerNachforderungTick (nach 5, dann alle 10 Minuten)
          if (e.partnerErinnert == null) {
            e.partnerErinnert = t;
            if (fehlen.length) {
              this.log(e, `${fz.funkrufname} wartet auf ${fehlen.map((x) => PARTNER[x.art].name).join(", ")}`);
              this.fzRuft(this.sprecher(e, fz), e, "nachforderung", `benötigen ${fehlen.map((x) => `${PARTNER[x.art].name} (${x.grund})`).join(" und ")}, ohne können wir nicht weiterarbeiten`);
            } else this.log(e, `${fz.funkrufname} wartet auf ${warten.map((x) => PARTNER[x.art].name).join(", ")} (unterwegs)`);
          }
          break;
        }
        // zu Fuß zurück zum Fahrzeug (mit Patient langsamer)
        if (fz.fuss && fz.fuss.zurueckAb === undefined) {
          const mitPatient = this.transportfaehig(fz) && !!e.wahr.transport;
          fz.fuss.zurueckSek = fz.fuss.m / (mitPatient ? TRAGEN : GEHEN);
          fz.fuss.zurueckAb = t;
          fz.phaseEnde = t + fz.fuss.zurueckSek * 1000;
          break;
        }
        this.entscheideTransport(fz, e, t);
        break;
      }
      case "warteKH":
        break;
      case "suche": {
        if (!e) return this.freigeben(fz);
        // falsche Adresse: warten auf eine neue; die Besatzung erinnert (nur ein Fahrzeug)
        if (e.adressePruefen || !e.wahr.fehleinsatz) {
          if (this.niemandMehrDa(fz, e)) return;
          fz.phaseEnde = t + 10 * MIN;
          if (e.adressePruefen && this.einsatzFz(e).find((x) => x.phase === "suche") === fz) {
            this.log(e, `${fz.funkrufname}: weiterhin kein Patient gefunden`);
            this.fzRuft(fz, e, "adresse", "finden hier weiterhin keinen Patienten, bitte Adresse prüfen");
          }
          break;
        }
        // Fehleinsatz: nach der Suche melden, alle Fahrzeuge des Einsatzes werden frei
        const grund = e.wahr.fehleinsatz;
        const fg: Endegrund = /kein Einsatzgrund|aus Versehen/i.test(grund) ? "fehleinsatz" : "nichtAngetroffen";
        e.wahr.fehleinsatz = null;
        e.wahr.transport = false;
        this.log(e, `${fz.funkrufname}: Fehleinsatz – ${grund}`);
        const andere = this.einsatzFz(e).filter((x) => x.id !== fz.id && !x.pilot);
        this.fzRuft(fz, e, "info", `${grund}, rücken ein${andere.length ? `, ${andere.map((x) => this.rufname(x)).join(" und ")} kann storniert werden` : ""}`);
        for (const x of andere) {
          this.log(e, `Storno an ${x.funkrufname} (Fehleinsatz)`);
          this.endegrund(e, x, fg);
          this.freigeben(x);
        }
        this.endegrund(e, fz, fg);
        this.freigeben(fz);
        break;
      }
      case "rendezvous": {
        if (!e) return this.freigeben(fz);
        this.amTreffpunkt(fz, e, t);
        break;
      }
      case "treffpunkt": {
        if (!e) return this.freigeben(fz);
        this.rendezvousEnde(e, t);
        break;
      }
      case "transport": {
        fz.fahrt = null;
        fz.blaulicht = false;
        this.setStatus(fz, "amZO");
        // Flughafen: Patient im Medical Center – braucht er ein Krankenhaus, wird er von dort überstellt
        if (e?.kh?.hospitalId === MEDICAL_CENTER && this.transportfaehig(fz)) this.mcUeberstellung(e);
        fz.phase = "uebergabe";
        fz.phaseEnde = t + rnd(8, 18) * MIN;
        // manchmal: Notaufnahme voll, Wartezeit bei der Übergabe
        if (e && this.transportfaehig(fz) && !e.gs && !e.gsKind && !this.kritisch(e) && this.settings.funkVielfalt !== false && Math.random() < 0.08) {
          const warte = Math.round(rnd(10, 25) / 5) * 5;
          fz.phaseEnde += warte * MIN;
          const kh = e.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
          this.fzRuft(fz, e, "info", `warten ${khWo(kh)} auf die Übernahme, Aufnahme ist voll, dauert ca. ${warte} Minuten`);
        }
        break;
      }
      case "uebergabe": {
        if (e) this.log(e, `${fz.funkrufname}: Übergabe abgeschlossen`);
        this.freigeben(fz);
        break;
      }
      case "naAbholung": {
        fz.fahrt = null;
        fz.phase = "naEinstieg";
        fz.phaseEnde = t + this.naEinstiegMs(fz);
        break;
      }
      case "naEinstieg": {
        const n = fz.nachNa;
        fz.nachNa = null;
        fz.naAnBord = true;
        fz.naFrist = null;
        if (!e || !n) return this.freigeben(fz);
        this.log(e, `${fz.funkrufname}: Notarzt ${khWo(this.naKh(fz))} übernommen`);
        this.setStatus(fz, "zumBO");
        // Einsatzort kann sich inzwischen geändert haben
        const ziel = n.phase === "anfahrt" ? (e.adresse ?? n.ziel) : n.ziel;
        this.fahre(fz, ziel, n.phase, n.blau);
        break;
      }
      case "rueckfahrt": {
        fz.fahrt = null;
        if (fz.naZurueck) {
          // Notarzt im Krankenhaus abgesetzt: Bereitschaft, weiter zur Dienststelle
          fz.naZurueck = false;
          fz.naAnBord = false;
          if (!fz.ausserDienst && !(fz.defektBis && t < fz.defektBis)) this.setStatus(fz, "bereitschaft");
          this.fahre(fz, fz.heim, "rueckfahrt", false);
          break;
        }
        // Verlegung bzw. Richtung nach dem Abziehen: dort frei über Funk stehen bleiben (Paul 15.11.2026)
        if (fz.standort?.unterwegs && fz.standort.ziel) {
          const st = fz.standort;
          fz.phase = "frei";
          fz.phaseEnde = null;
          fz.lat = st.ziel!.lat;
          fz.lon = st.ziel!.lon;
          st.unterwegs = false;
          if (st.art === "richtung") {
            st.art = "halten";
            st.bis = t + 10 * MIN;
            st.danach = null;
          }
          break;
        }
        fz.phase = "frei";
        fz.phaseEnde = null;
        fz.lat = fz.heim.lat;
        fz.lon = fz.heim.lon;
        if ((fz.defektBis && t < fz.defektBis) || fz.ausserDienst || fz.flugAbgemeldet) this.setStatus(fz, "abgemeldet", true);
        else this.setStatus(fz, "freiWache", true);
        break;
      }
      default:
        break;
    }
  }

  /**
   * Transportiert der NAH dieses Einsatzes den Patienten? Spieler-NAH: der Pilot entscheidet (bis dahin warten).
   * KI-NAH: bei kritischem Patienten und weitem Weg ins passende Krankenhaus (über 20 km Luftlinie), wenn er fliegen darf –
   * sonst übergibt der Notarzt an den RTW. „warten“: der NAH ist noch nicht entschieden bzw. noch nicht da.
   */
  private nahTransportiert(e: Einsatz, t: number): SimFahrzeug | null | "warten" {
    if (!e.wahr.transport) return null;
    const fzs = this.einsatzFz(e);
    const pilot = fzs.find((x) => x.pilot && fliegt(x));
    if (pilot) {
      const p = this.pilotTransport(e);
      if (p) return p;
      // Spieler-NAH (kein Großeinsatz): der RTW wartet ohne Zeitgrenze, bis der Pilot im Tablet entschieden hat (Paul 10.11.2026)
      if (!pilot.pilot?.plan && this.spielerNah(e)) return "warten";
      // Pilot ist am Einsatzort (oder im Anflug) und hat noch nicht entschieden: der RTW wartet (höchstens 20 Minuten)
      const kritisch = e.wahr.lage?.fall ? this.naBegleitetFall(e) : this.kritisch(e);
      if (!pilot.pilot?.plan && (pilot.status === "amBO" || (kritisch && ["alarmiert", "zumBO"].includes(pilot.status)))) {
        e.nahWartenSeit ??= t;
        if (t - e.nahWartenSeit < 20 * MIN) return "warten";
      }
      return null;
    }
    if (e.nahEntscheid !== undefined) return (e.nahEntscheid && this.state.fahrzeuge[e.nahEntscheid]) || null;
    const nah = fzs.find((x) => fliegt(x) && !x.pilot);
    if (!nah) return null;
    const naMit = e.wahr.lage?.fall ? this.naBegleitetFall(e) : this.kritisch(e);
    if (!naMit) {
      e.nahEntscheid = "";
      return null;
    }
    // Ziel und Entscheidung: ohne NEF übernimmt der NAH, wann immer er fliegen kann (der RTW wird frei);
    // mit NEF fliegt er nur bei weitem Weg (über 40 km Luftlinie) oder sehr zeitkritisch ab 25 km – sonst RTW mit NEF
    const ort = e.adresse ?? { lat: e.wahr.lat, lon: e.wahr.lon };
    const kind = (e.wahr.lage?.patienten[0]?.alter ?? 50) < 15;
    const kh = e.kh ? store.get("hospitals", e.kh.hospitalId) : this.naechstesKh(ort, this.verdacht(e), this.patientRot(e), kind, true, this.cacVorrang(e));
    const km = kh ? distanceM(ort, kh) / 1000 : 0;
    const nef = fzs.find((x) => x.kategorie === "NEF" && !fliegt(x) && x.einsatzId === e.id);
    const kannFliegen = !this.flugHindernis(nah) && !!kh && khLandung(kh) !== null;
    const willFliegen = kannFliegen && (!nef || km > 40 || (this.zeitkritisch(e) && km > 25));
    if ((willFliegen || !nef) && nah.phase !== "vorOrt" && nah.phase !== "warteKH") {
      // NAH fliegt noch an: kurz auf ihn warten (höchstens 20 Minuten)
      e.nahWartenSeit ??= t;
      if (t - e.nahWartenSeit < 20 * MIN && ["ausruecken", "anfahrt", "routing"].includes(nah.phase)) return "warten";
      e.nahEntscheid = "";
      return null;
    }
    const fliegtHin = willFliegen;
    e.nahEntscheid = fliegtHin ? nah.id : "";
    this.log(e, fliegtHin ? `Notarzt ${nah.funkrufname}: Transport mit dem Hubschrauber` : nef ? `${nef.funkrufname} begleitet bodengebunden, ${nah.funkrufname} wird frei` : `Notarzt ${nah.funkrufname}: Transport im RTW`);
    return fliegtHin ? nah : null;
  }

  /** sehr zeitkritisch: STEMI, Schlaganfall, Polytrauma, nach Reanimation */
  private zeitkritisch(e: Einsatz): boolean {
    const p0 = e.wahr.lage?.patienten[0];
    if (p0 && istStillstand(p0)) return true;
    const v = this.verdacht(e);
    if (buchung(v)?.zeitkritisch) return true;
    return /schlaganfall|insult|stroke|polytrauma|stemi|infarkt|reanimation|rosc|kreislaufstillstand/i.test(`${v ? buchungName(v) : ""} ${e.wahr.lage?.fall?.kern ?? ""}`);
  }

  /** Braucht der Fall eine Voranmeldung (Polytrauma, Herzinfarkt, Schlaganfall)? Dann wofür – sonst null */
  private voranmeldungArt(e: Einsatz, verdacht: string): string | null {
    const text = `${verdacht ? buchungName(verdacht) : ""} ${e.wahr.lage?.fall?.kern ?? ""}`;
    if (/polytrauma|schädel-?hirn|\bsht\b|schwerverletzt/i.test(text)) return "Schockraum";
    if (/stemi|herzinfarkt|myokardinfarkt|\bacs\b|infarkt/i.test(text) && !/hirninfarkt/i.test(text)) return "Herzkatheter";
    if (/schlaganfall|insult|stroke|hirninfarkt/i.test(text)) return "Stroke Unit";
    return null;
  }

  private kritisch(e: Einsatz): boolean {
    if (e.gsKind) return e.wahr.lage?.patienten[0]?.sichtung === "rot";
    return this.stufeVon(e)?.kategorie === "kritisch";
  }

  /** Tod durch den Notarzt festgestellt: einmal je Einsatz gemerkt – danach braucht niemand mehr einen Notarzt */
  private todFeststellen(e: Einsatz, t: number): void {
    if (this.fallVar(e)?.tot && this.einPatient(e)) e.todFestgestellt ??= t;
  }

  /** Genau ein Patient, den eigene Fahrzeuge vom Einsatzort wegbringen (auch ein einzelner Patient im Großeinsatz)? */
  private einPatient(e: Einsatz): boolean {
    return !(e.gs && !e.gs.aufgehoben) && !e.fremd && !e.ktHilfe && (e.wahr.lage?.patienten.length ?? 1) <= 1;
  }

  /** Fährt bzw. fliegt dieses Fahrzeug den Patienten selbst (nicht nur der Notarzt begleitet)? */
  private bringtPatient(e: Einsatz, fz: SimFahrzeug): boolean {
    if (this.transportfaehig(fz)) return true;
    return fliegt(fz) && (fz.pilot?.plan ? fz.pilot.plan.art === "transport" : e.nahEntscheid === fz.id);
  }

  /** Ist dieses Transportfahrzeug schon beim Patienten bzw. mit ihm unterwegs (nicht erst alarmiert oder auf Anfahrt)? */
  private traegerDa(fz: SimFahrzeug): boolean {
    return this.transportfaehig(fz) && (["vorOrt", "warteKH", "treffpunkt"].includes(fz.phase) || fz.status === "zumZO" || fz.status === "amZO");
  }

  /**
   * Der Notarzt (bzw. die ACN) wartet auf die Abfahrt, aber das Transportfahrzeug ist weggefallen (Revers, Storno, Defekt,
   * umdisponiert) oder noch gar nicht da (ältere Spielstände): zurück zum Patienten und neu entscheiden.
   */
  private begleiterPruefen(fz: SimFahrzeug, e: Einsatz, t: number): void {
    if (this.bringtPatient(e, fz) || this.einsatzFz(e).some((x) => this.traegerDa(x))) return;
    fz.begleitet = false;
    fz.phase = "vorOrt";
    fz.phaseEnde = t + rnd(1, 2) * MIN;
    if (e.wahr.transport && !e.patientWeg) this.log(e, `${fz.funkrufname}: kein Transportfahrzeug beim Patienten, bleiben vor Ort`);
  }

  /** Dieses Fahrzeug ist mit dem Patienten weg: merken, die anderen am Einsatzort warten nicht ihre volle Versorgungszeit ab */
  private patientAbtransportiert(e: Einsatz, fz: SimFahrzeug): void {
    if (this.einPatient(e)) e.patientWeg = fz.id;
    if (!e.gs && !e.gsKind) this.amOrtBaldFertig(e, fz, true);
  }

  /** Fahrzeuge am Einsatzort sind in Kürze fertig (ohnePatient: sie melden sich frei, sonst fährt der RTW mit dem Patienten los) */
  private amOrtBaldFertig(e: Einsatz, ausser: SimFahrzeug, ohnePatient: boolean): void {
    const t = this.state.zeit;
    for (const x of this.einsatzFz(e)) {
      if (x === ausser || x.phase !== "vorOrt") continue;
      let bis = t + (ohnePatient ? 60 + Math.random() * 60 : 20 + Math.random() * 40) * 1000;
      // zu Fuß beim Patienten: der Rückweg zum Fahrzeug beginnt jetzt
      if (x.fuss) {
        if (x.fuss.zurueckAb === undefined) {
          x.fuss.zurueckSek = x.fuss.m / (ohnePatient ? GEHEN : TRAGEN);
          x.fuss.zurueckAb = Math.max(t, x.fuss.ab + x.fuss.hinSek * 1000);
        }
        bis = Math.max(bis, x.fuss.zurueckAb + (x.fuss.zurueckSek ?? 0) * 1000);
      }
      if (x.phaseEnde === null || x.phaseEnde === undefined || x.phaseEnde > bis) x.phaseEnde = bis;
    }
  }

  /** Der einzige Patient ist schon weg bzw. der Tod schon festgestellt: das Fahrzeug wird frei (true) */
  private niemandMehrDa(fz: SimFahrzeug, e: Einsatz): boolean {
    if (fz.begleitet) return false;
    if (e.todFestgestellt && fz.phase !== "vorOrt") {
      this.log(e, `${fz.funkrufname}: Tod wurde schon festgestellt, frei`);
      this.endegrund(e, fz, "verstorben");
      this.freigeben(fz);
      return true;
    }
    if (!e.patientWeg || (e.patientWeg === fz.id && fz.phase === "vorOrt")) return false;
    const weg = this.state.fahrzeuge[e.patientWeg];
    // war schon beim Patienten, der RTW ist eben los: Notarzt bzw. ACN entscheidet selbst, ob er nachfährt
    if (fz.phase === "vorOrt" && weg?.einsatzId === e.id && !fliegt(weg) && !fliegt(fz) && !this.transportfaehig(fz)) return false;
    const wer = weg?.funkrufname ?? "einem anderen Fahrzeug";
    this.log(e, fz.phase === "vorOrt" ? `${fz.funkrufname}: Patient an ${wer} übergeben${weg && fliegt(weg) ? " – Transport mit dem Hubschrauber" : ""}` : `${fz.funkrufname}: kein Patient mehr vor Ort, ${wer} hat ihn schon abtransportiert`);
    this.endegrund(e, fz, "uebergabe");
    if (!e.gsKind) this.funk(fz.funkrufname, e.id, fz.phase === "vorOrt" ? `Patient an ${wer} übergeben, sind frei` : `Patient ist schon mit ${wer} weg, sind frei`, "info");
    this.fertigBeimPatienten(fz, e);
    return true;
  }

  private entscheideTransport(fz: SimFahrzeug, e: Einsatz, t: number): void {
    // Spieler-NAH hat „kein Transport“ gewählt: die anderen bleiben beim Patienten, bis er selbst frei meldet
    if (this.wartetAufPilotFrei(fz, e)) {
      fz.phaseEnde = t + MIN;
      return;
    }
    if (e.gsKind) {
      const fzs = this.einsatzFz(e);
      // Großschaden: ohne Transportmittel wartet, wer beim Patienten ist (Notarzt zuerst da)
      if (!fzs.some((x) => this.transportfaehig(x) || (fliegt(x) && e.nahEntscheid === x.id))) {
        fz.phaseEnde = t + MIN;
        return;
      }
      // braucht der Patient einen Notarzt, wartet der RTW auf ihn (höchstens 10 Minuten)
      if (e.gsKind.naNoetig && !e.naFreigegeben && !fzs.some((x) => this.mitNotarzt(x)) && t - (e.gsKind.naWartet ??= t) < 10 * MIN) {
        fz.phaseEnde = t + MIN;
        return;
      }
    }
    if (!this.transportfaehig(fz)) {
      // NEF/NAH: begleitet bei kritischen Transporten, sonst frei
      const rtwMitTransport = !!e.wahr.transport && this.einsatzFz(e).some((x) => this.transportfaehig(x));
      // Notarzt fährt mit: kritischer Einsatz oder (beim BIT-Transport) Notarzt nötig
      const naMit = e.gsKind ? e.gsKind.naMit : e.wahr.lage?.fall ? this.naBegleitetFall(e) : this.kritisch(e) || (!!e.wahr.lage?.bit && bedarf(e.wahr.lage).na > 0);
      // NEF und NAH am Einsatz: eine gemeinsame Entscheidung – fliegt der NAH, wird das NEF frei
      const nahEntscheid = rtwMitTransport && naMit && fz.kategorie === "NEF" && !fliegt(fz) && this.einsatzFz(e).some((x) => fliegt(x)) ? this.nahTransportiert(e, t) : null;
      if (nahEntscheid === "warten") {
        fz.phaseEnde = t + MIN;
        return;
      }
      if (nahEntscheid) {
        this.log(e, `${fz.funkrufname}: Patient wird mit ${nahEntscheid.funkrufname} transportiert, NEF frei`);
        this.endegrund(e, fz, "uebergabe");
        if (!e.gsKind) this.funk(fz.funkrufname, e.id, `Patient an ${nahEntscheid.funkrufname} übergeben, sind frei`, "info");
        return this.fertigBeimPatienten(fz, e);
      }
      // Hubschrauber am Einsatz: ist er schon beim Patienten, übernimmt er – dann wird das NEF frei
      const heli = this.einsatzFz(e).find((x) => x !== fz && fliegt(x));
      const nefFaehrtMit = rtwMitTransport && naMit && fz.kategorie === "NEF";
      const acnFaehrtMit = fz.rmTyp === "ACN" && rtwMitTransport && !istAcnCode(e.wahr.code) && !this.einsatzFz(e).some((x) => this.mitNotarzt(x)) && !this.einsatzFz(e).some((x) => this.transportfaehig(x) && hatNFS(x.besetzung));
      const nahFaehrtMit = fliegt(fz) && rtwMitTransport && naMit && !this.einsatzFz(e).some((x) => x.kategorie === "NEF" && !fliegt(x));
      // Das Transportfahrzeug ist noch unterwegs: Wer mitfährt oder allein beim Patienten ist, bleibt, bis es da ist
      if (rtwMitTransport && !this.einsatzFz(e).some((x) => this.traegerDa(x)) && !(fliegt(fz) && this.nahTransportiert(e, t) === fz)) {
        const allein = !e.gsKind && !e.fremd && !e.ktHilfe && !e.abfahrten && !!this.kompetenzVon(fz) && !this.einsatzFz(e).some((x) => x !== fz && x.phase === "vorOrt" && this.kompetenzVon(x));
        if (nefFaehrtMit || acnFaehrtMit || nahFaehrtMit || allein) {
          fz.phaseEnde = t + MIN;
          return;
        }
      }
      if (nefFaehrtMit) {
        fz.begleitet = true;
        this.log(e, `${fz.funkrufname}: Notarzt begleitet den Transport`);
      } else if (acnFaehrtMit) {
        // ACN statt Notarzt (RS-RTW ohne NFS): fährt mit ins Krankenhaus
        fz.begleitet = true;
        this.log(e, `${fz.funkrufname}: ACN begleitet den Transport`);
      } else if (fliegt(fz) && e.wahr.transport && this.nahTransportiert(e, t) === fz) {
        // Großschaden: der Hubschrauber steht im Bereitstellungsraum – ein Fahrzeug bringt Patient und Team hin
        const par = e.gsKind && fz.gsAmBr && !fz.pilot && !fz.gsPatBr ? this.einsatz(e.gsKind.parent) : undefined;
        if (par?.gs?.br && e.adresse) {
          fz.gsPatBr = true;
          fz.phaseEnde = t + MIN;
          this.log(e, `${fz.funkrufname}: Patient wird zum Hubschrauber in den Bereitstellungsraum gebracht`);
          this.gsShuttleFahrt(fz, par, e.adresse, par.gs.br, (bis) => {
            if (fz.einsatzId === e.id && fz.phase === "vorOrt") fz.phaseEnde = bis;
          });
          return;
        }
        // NAH fliegt den Patienten, der RTW übergibt und wird frei
        this.log(e, `${fz.funkrufname}: Patient wird mit dem NAH transportiert`);
        fz.begleitet = true;
      } else if (nahFaehrtMit) {
        // NAH kann nicht fliegen (Wetter, kein Landeplatz) und kein NEF da: der Notarzt fährt im RTW mit, der Hubschrauber kommt nach
        this.log(e, `${fz.funkrufname}: Notarzt fährt im RTW mit, Transport bodengebunden`);
        this.funk(fz.funkrufname, e.id, "Transport bodengebunden, Notarzt fährt im RTW mit", "info");
        fz.begleitet = true;
      } else if (fliegt(fz) && rtwMitTransport) {
        // Notarzt übergibt an den RTW, der RTW transportiert, der NAH wird frei
        this.log(e, `${fz.funkrufname}: Patient an RTW übergeben, Transport bodengebunden`);
        this.endegrund(e, fz, "uebergabe");
        if (!e.gsKind) this.funk(fz.funkrufname, e.id, "Patient an RTW übergeben, Transport bodengebunden, sind frei", "info");
        return this.fertigBeimPatienten(fz, e);
      } else if (e.wahr.transport && !rtwMitTransport && !e.gsKind && !e.fremd && !e.ktHilfe && !e.abfahrten && this.kompetenzVon(fz) && heli?.phase !== "vorOrt") {
        // Patient muss ins Krankenhaus und niemand kann ihn fahren: beim Patienten bleiben, bis ein RTW (oder Hubschrauber) kommt
        fz.phaseEnde = t + 2 * MIN;
        if (!heli && !(e.nachforderungen ?? []).some((n) => n.art === "RTW" && !n.erledigt)) {
          this.nachfordern(e, fz, { na: 0, rtw: 1, bit: 0 });
          this.fzRuft(this.sprecher(e, fz), e, "nachforderung", "Patient muss ins Krankenhaus, benötigen einen RTW, bleiben bis dahin beim Patienten");
        }
        return;
      } else {
        if (this.mitNotarzt(fz)) this.todFeststellen(e, t);
        this.log(e, `${fz.funkrufname}: Einsatz beendet`);
        // Notarzt übergibt an den RTW bzw. kein Transport (Revers, Belassung, verstorben)
        this.endegrund(e, fz, e.wahr.transport || e.ktHilfe?.weiterImKtw ? "uebergabe" : this.fallVar(e)?.tot ? "verstorben" : e.wahr.revers ? "revers" : "belassung");
        return this.fertigBeimPatienten(fz, e);
      }
      fz.phase = "warteKH";
      fz.phaseEnde = null;
      if (e.kh) this.startTransport(e);
      else if (fliegt(fz) && e.nahEntscheid === fz.id && !e.khAnfrage) {
        // NAH fliegt den Patienten (der RTW ist schon frei): Krankenhaus mit Landeplatz buchen bzw. anfragen
        const p0 = e.wahr.lage?.patienten[0];
        const anfragen = (p0 && istStillstand(p0)) || (e.wahr.lage?.patienten.length ?? 1) > 1;
        if (e.wahr.rtwBuchtSelbst && !anfragen) this.bucheKhAuto(e, fz.funkrufname);
        else {
          const verdacht = this.verdacht(e);
          e.verdacht = verdacht;
          e.khAnfrage = { verdacht, seit: t, von: fz.funkrufname };
          // Großschaden: die Buchung steht im Reiter Großeinsatz (kein eigener Funkspruch)
          if (!e.gsKind) this.fzRuft(fz, e, "kh", `erbitte KH-Buchung mit Landeplatz, Verdacht ${buchungName(verdacht)}`);
          this.log(e, `${fz.funkrufname} erbittet KH-Buchung (Verdacht ${buchungName(verdacht)})`);
        }
      }
      return;
    }
    // Ticket 32: ein Patient, ein anderes Transportfahrzeug hat ihn schon (fährt bzw. ist abfahrbereit) – dieses
    // Fahrzeug wird nicht mehr gebraucht (sonst wartet z. B. der KTW weiter auf den Notarzt und fordert ihn neu an)
    const hatPatient = this.patientBeiAnderem(e, fz);
    if (hatPatient) {
      e.naWarten = null;
      this.log(e, `${fz.funkrufname}: Patient wird von ${hatPatient.funkrufname} transportiert, frei`);
      this.endegrund(e, fz, "uebergabe");
      this.funk(fz.funkrufname, e.id, `Patient an ${hatPatient.funkrufname} übergeben, sind frei`, "info");
      return this.freigeben(fz);
    }
    // Schwerer Patient: der BIT transportiert; bis er da ist, wartet die Besatzung
    const l = e.wahr.lage;
    if (l?.bit && e.wahr.transport && !e.bitVerzicht && fz.rmTyp !== "BIT") {
      const bit = this.einsatzFz(e).find((x) => x.rmTyp === "BIT");
      if (bit && (bit.phase === "vorOrt" || bit.phase === "warteKH")) {
        this.log(e, `${fz.funkrufname}: Patient wird vom BIT ${bit.funkrufname} transportiert`);
        this.funk(fz.funkrufname, e.id, `Patient an BIT ${bit.funkrufname} übergeben`, "info");
        this.endegrund(e, fz, "uebergabe");
        return this.freigeben(fz);
      }
      const nf = e.nachforderungen?.find((n) => n.art === "BIT");
      const seit = nf?.seit ?? t;
      // BIT ist unterwegs: auf ihn warten; sonst nur begrenzt
      if (bit || t - seit < BIT_WARTEN) {
        fz.phaseEnde = t + 2 * MIN;
        return;
      }
      e.bitVerzicht = true;
      if (nf) nf.erledigt = true;
      this.log(e, `${fz.funkrufname}: kein BIT verfügbar – Transport mit eigenem Fahrzeug`);
      this.fzRuft(fz, e, "info", "kein BIT gekommen, wir transportieren mit eigenem Fahrzeug, mit zusätzlicher Tragehilfe");
    }
    // Fallkatalog: Todesfall, Transportverweigerung
    const fvar = this.fallVar(e);
    if (fvar?.tot) {
      const naDa = this.einsatzFz(e).some((x) => this.mitNotarzt(x) && x.phase === "vorOrt");
      if (naDa) this.todFeststellen(e, t);
      if (!naDa && !e.todFestgestellt) {
        // ohne Arzt keine Todesfeststellung: warten, bis der Notarzt da ist
        if (!this.einsatzFz(e).some((x) => this.mitNotarzt(x))) this.nachfordern(e, fz, { na: 1, rtw: 0, bit: 0 });
        fz.phaseEnde = t + 3 * MIN;
        return;
      }
      // Paul 14./15.11.2026: nicht über Funk – steht als Storno/Endegrund beim erledigten Einsatz
      this.log(e, `${fz.funkrufname}: Patient verstorben, Todesfeststellung durch den Notarzt`);
      this.endegrund(e, fz, "verstorben");
      return this.freigeben(fz);
    }
    if (fvar?.revers && e.wahr.transport && !e.wahr.reversGeprueft) {
      e.wahr.reversGeprueft = true;
      const p0 = l?.patienten[0];
      if (this.reversWuerfeln(e) && p0 && p0.bw === "ja" && p0.sichtung !== "rot") {
        e.wahr.transport = false;
        e.wahr.revers = true;
      }
    }
    if (!e.wahr.transport) {
      // Paul 14./15.11.2026: Revers und Belassung nicht über Funk – stehen als Storno/Endegrund beim erledigten Einsatz
      if (e.ktHilfe?.weiterImKtw) {
        // Patient fährt im KTW weiter (Notarzt hat dort versorgt): der RTW wird nicht mehr gebraucht
        this.log(e, `${fz.funkrufname}: Patient bleibt im KTW, Transport dort weiter`);
        this.endegrund(e, fz, "uebergabe");
        return this.freigeben(fz);
      }
      this.log(e, `${fz.funkrufname}: ${e.wahr.revers ? "Transportverweigerung, Revers unterschrieben" : "kein Transport erforderlich"}`);
      this.endegrund(e, fz, e.wahr.revers ? "revers" : "belassung");
      return this.freigeben(fz);
    }
    // Notarzt angefordert bzw. angekündigt und unterwegs: die Besatzung wartet mit dem Patienten auf ihn
    if (this.wartetAufNotarzt(fz, e, t)) {
      fz.phaseEnde = t + MIN;
      return;
    }
    // NAH am Einsatz: transportiert der NAH, übergibt der RTW und wird frei (Spieler-NAH: der Pilot entscheidet).
    // Mehrere Patienten: der NAH nimmt den kritischen Patienten – den des RTW, der den Notarzt nachgefordert hat (Ticket 23)
    const nah = this.naRtwAnderer(e, fz) ? null : this.nahTransportiert(e, t);
    if (nah === "warten") {
      fz.phaseEnde = t + MIN;
      return;
    }
    if (nah) {
      this.log(e, `${fz.funkrufname}: Patient an ${nah.funkrufname} übergeben – Transport mit dem Hubschrauber`);
      this.endegrund(e, fz, "uebergabe");
      // Großschaden: der RTW bekommt von der Einsatzleitung einen neuen Patienten
      if (!e.gsKind) this.funk(fz.funkrufname, e.id, `Patient an ${nah.funkrufname} übergeben, sind frei`, "info");
      return this.fertigBeimPatienten(fz, e);
    }
    fz.phase = "warteKH";
    fz.phaseEnde = null;
    const verdacht = this.verdacht(e);
    // Ticket 12 (Paul 18.11.2026): NA vom Spieler-NAH fährt im RTW mit – das sagt der RTW auch so (nicht „ohne Notarzt“)
    const naHeli = this.einsatzFz(e).find((x) => x.pilot?.plan?.art === "uebergabe" && x.pilot.plan.naMit);
    if (naHeli && !e.gs && !e.gsKind) {
      const kh = this.khFuerTransport(e);
      this.log(e, `${fz.funkrufname}: Transport mit dem Notarzt von ${naHeli.funkrufname} im RTW`);
      this.funk(fz.funkrufname, e.id, `fahren mit dem Notarzt vom ${this.rufname(naHeli)} im RTW ${khWohin(kh)}`, "info");
    }
    if (e.kh) {
      this.startTransport(e);
      return this.rendezvousLos(e, fz);
    }
    // Spieler-NAH hat an den RTW übergeben (ohne Krankenhaus): der RTW bucht im Anschluss selbst
    const sn = this.spielerNah(e);
    if (sn?.pilot?.plan?.art === "uebergabe") {
      this.bucheKhAuto(e, fz.funkrufname);
      if (e.kh) return this.rendezvousLos(e, fz);
    }
    // Die Besatzung bucht selbst – über Funk fragt sie nur bei Reanimation oder mehreren Patienten an
    const p0 = l?.patienten[0];
    const anfragen = (p0 && istStillstand(p0)) || (l?.patienten.length ?? 1) > 1;
    // Voranmeldung (Paul 15.11.2026): bei Polytrauma, Herzinfarkt und Schlaganfall etwa jedes zweite Mal – die Besatzung
    // bittet die Leitstelle, im Krankenhaus anzumelden (gebucht = vorangemeldet); sonst bucht sie selbst
    const vor = e.wahr.rtwBuchtSelbst && !anfragen && !sn && !e.gs && !e.gsKind ? this.voranmeldungArt(e, verdacht) : null;
    if (vor && Math.random() < 0.5) {
      const kh = this.khFuerTransport(e);
      const min = Math.max(1, Math.round(this.khFahrzeit(fz, e) / MIN));
      const p0v = l?.patienten[0];
      const wer = p0v ? (p0v.alter < 14 ? `Kind ${jahreWort(p0v.alter)}` : `${p0v.geschlecht === "w" ? "Frau" : "Mann"} ${p0v.alter}`) : "";
      e.verdacht = verdacht;
      e.khAnfrage = { verdacht, seit: t, von: fz.funkrufname, voranmeldung: kh?.id ?? null };
      this.log(e, `${fz.funkrufname} bittet um Voranmeldung ${vor}${kh ? ` ${khWo(kh)}` : ""}`);
      this.fzRuft(fz, e, "kh", `bitte Voranmeldung ${vor}${kh ? ` ${khWo(kh)}` : ""}${wer ? `, ${wer}` : ""}, Verdacht ${buchungName(verdacht)}, Eintreffen in ca. ${minutenWort(min)}`);
      return this.rendezvousLos(e, fz);
    }
    if (e.wahr.rtwBuchtSelbst && !anfragen && !sn) {
      this.bucheKhAuto(e, fz.funkrufname);
      return this.rendezvousLos(e, fz);
    }
    e.verdacht = verdacht;
    e.khAnfrage = { verdacht, seit: t, von: fz.funkrufname };
    if (!e.gsKind) this.fzRuft(fz, e, "kh", `erbitte KH-Buchung, Verdacht ${buchungName(verdacht)}`);
    this.log(e, `${fz.funkrufname} erbittet KH-Buchung (Verdacht ${buchungName(verdacht)})`);
    this.rendezvousLos(e, fz);
  }

  // ------------------------------------------------------------------ Rendezvous RTW – NEF

  /**
   * Rendezvous: Braucht der Patient (mindestens gelb) einen Notarzt und ist das alarmierte NEF noch mehr als
   * 15 Minuten entfernt, fährt die Besatzung mit dem Patienten los; beide treffen sich unterwegs so, dass
   * beide gleich lange fahren. Der Funk RTW–NEF läuft über die Gruppe (LEO hört mit).
   */
  private rendezvousPruefen(e: Einsatz, t: number): void {
    if (e.gsKind || e.gs) return;
    const rv = e.rendezvous;
    if (rv) {
      if (rv.status !== "fertig") this.rendezvousUeberwachen(e, rv);
      return;
    }
    // neu (Paul 12.11.): Rendezvous nur noch aus dem Warten auf den Notarzt heraus (wartetAufNotarzt → rendezvousRechnen)
    if (rendezvousAlt === false) return;
    if (e.fremd || e.lageGeplant || !e.wahr.transport || this.settings.rendezvous === false) return;
    const l = e.wahr.lage;
    if (!l?.aufgedeckt || l.patienten.length !== 1 || l.bit) return;
    const p0 = l.patienten[0];
    if (istStillstand(p0) || (p0.sichtung !== "gelb" && p0.sichtung !== "rot")) return;
    if (this.fallVar(e)?.tot || this.partnerBlockiert(e).length) return;
    if (this.bedarfVon(e).na <= 0) return;
    const fzs = this.einsatzFz(e);
    if (fzs.some((x) => this.mitNotarzt(x) && x.phase === "vorOrt")) return;
    const rtw = fzs.find((x) => this.transportfaehig(x) && x.rmTyp !== "BIT" && x.phase === "vorOrt" && x.phaseEnde !== null);
    if (!rtw) return;
    // nur ein mit- bzw. nachalarmiertes NEF (kein Hubschrauber), das noch weit weg ist
    const nef = fzs.find((x) => x.kategorie === "NEF" && !fliegt(x) && x.phase === "anfahrt" && !!x.fahrt && x.phaseEnde !== null && x.phaseEnde - t > 15 * MIN);
    if (!nef?.fahrt || nef.phaseEnde === null) return;
    // Patient einladen, dann los; Treffpunkt auf der Route des NEF, wo beide gleich lange fahren
    const los = Math.min(rtw.phaseEnde!, t + rnd(3, 6) * MIN);
    rtw.phaseEnde = los;
    const f = nef.fahrt;
    const bisLos = (los - f.start) / 1000;
    const sek = (f.dauer + bisLos) / 2;
    let i = 1;
    while (i < f.times.length && f.times[i] < sek) i++;
    const a = f.coords[i - 1];
    const b = f.coords[i] ?? a;
    const t0 = f.times[i - 1];
    const t1 = f.times[i] ?? t0;
    const k = t1 > t0 ? Math.min(1, Math.max(0, (sek - t0) / (t1 - t0))) : 0;
    const punkt = { lat: a[1] + (b[1] - a[1]) * k, lon: a[0] + (b[0] - a[0]) * k };
    const label = this.treffpunktName(punkt, e.adresse ?? e.wahr);
    e.rendezvous = { rtwId: rtw.id, nefId: nef.id, punkt: { ...punkt, label }, status: "anfahrt", bis: null };
    const eta = Math.round((nef.phaseEnde - t) / MIN);
    this.log(e, `Rendezvous ${rtw.funkrufname} – ${nef.funkrufname}: ${label} (NEF noch ca. ${minutenWort(eta)} entfernt)`);
    this.fahre(nef, punkt, "rendezvous", true);
    const r = this.rufname(this.sprecher(e, rtw));
    const n = this.rufname(nef);
    this.fzFunk(this.sprecher(e, rtw), nef, e, [
      { von: r, text: `${n} von ${r}, kommen` },
      { von: n, text: `Hier ${n}, kommen` },
      { von: r, text: `Hier ${r}, Patient braucht Notarzt, ihr seid noch ca. ${minutenWort(eta)} entfernt, wir fahren euch entgegen, Rendezvous ${label}, kommen` },
      { von: n, text: `Hier ${n}, Rendezvous ${label} verstanden, Ende` },
    ]);
  }

  /** Name des Treffpunkts: nächster Ort in der Nähe, sonst Richtung und Entfernung vom Einsatzort */
  private treffpunktName(p: LatLon, bo: LatLon): string {
    // Paul 15.11.2026: am Funk ein einfacher Begriff („beim Sportplatz Mautern“, „in Mautern“)
    const wort = treffpunktWort(p);
    if (wort !== "am Weg") return wort;
    let best: { ort: string; d: number } | null = null;
    for (const o of alleOrte()) {
      if (!o.ort) continue;
      const d = distanceM(p, o);
      if (d < 6000 && (!best || d < best.d)) best = { ort: o.ort, d };
    }
    if (best) return `im Bereich ${best.ort}`;
    const grad = (Math.atan2((p.lon - bo.lon) * Math.cos((bo.lat * Math.PI) / 180), p.lat - bo.lat) * 180) / Math.PI;
    const richtung = ["nördlich", "nordöstlich", "östlich", "südöstlich", "südlich", "südwestlich", "westlich", "nordwestlich"][Math.round((((grad % 360) + 360) % 360) / 45) % 8];
    return `ca. ${Math.max(1, Math.round(distanceM(p, bo) / 1000))} km ${richtung} vom Einsatzort`;
  }

  /** RTW fährt mit dem Patienten zum Treffpunkt (nach der KH-Buchung bzw. -Anfrage) */
  private rendezvousLos(e: Einsatz, fz: SimFahrzeug): void {
    const rv = e.rendezvous;
    if (!rv || rv.status !== "anfahrt" || rv.rtwId !== fz.id || fz.phase !== "warteKH") return;
    this.setStatus(fz, "zumZO");
    if (this.einPatient(e)) this.patientAbtransportiert(e, fz);
    this.log(e, `${fz.funkrufname} fährt mit dem Patienten zum Treffpunkt (${rv.punkt.label})`);
    this.fahre(fz, rv.punkt, "rendezvous", true);
  }

  /** Einer der beiden nicht mehr im Einsatz (Storno, Umdisponieren, Revers): Rendezvous aufgeben */
  private rendezvousUeberwachen(e: Einsatz, rv: NonNullable<Einsatz["rendezvous"]>): void {
    const rtw = this.state.fahrzeuge[rv.rtwId];
    const nef = this.state.fahrzeuge[rv.nefId];
    const rtwDa = !!rtw && rtw.einsatzId === e.id;
    const nefDa = !!nef && nef.einsatzId === e.id;
    if (rtwDa && nefDa) return;
    rv.status = "fertig";
    rv.bis = null;
    this.log(e, "Rendezvous aufgehoben");
    if (rtwDa && rtw.phase === "treffpunkt") {
      rtw.phase = "warteKH";
      rtw.phaseEnde = null;
      this.startTransport(e);
    }
    // ohne RTW (z. B. Revers): das NEF fährt zum Einsatzort
    if (nefDa && (nef.phase === "treffpunkt" || nef.phase === "rendezvous") && e.adresse) this.fahre(nef, e.adresse, "anfahrt", true);
  }

  /** Am Treffpunkt angekommen; sind beide da, übernimmt der Notarzt (3–8 Minuten) */
  private amTreffpunkt(fz: SimFahrzeug, e: Einsatz, t: number): void {
    fz.fahrt = null;
    const rv = e.rendezvous;
    if (!rv || rv.status === "fertig") {
      // Rendezvous aufgehoben: RTW fährt ins Krankenhaus, NEF zum Einsatzort
      if (this.transportfaehig(fz)) {
        fz.phase = "warteKH";
        fz.phaseEnde = null;
        this.startTransport(e);
      } else if (e.adresse) this.fahre(fz, e.adresse, "anfahrt", true);
      else this.freigeben(fz);
      return;
    }
    fz.phase = "treffpunkt";
    fz.phaseEnde = null;
    if (!this.transportfaehig(fz)) this.setStatus(fz, "amBO");
    const rtw = this.state.fahrzeuge[rv.rtwId];
    const nef = this.state.fahrzeuge[rv.nefId];
    if (rtw?.phase === "treffpunkt" && nef?.phase === "treffpunkt") {
      rv.status = "treffen";
      rv.bis = t + rnd(3, 8) * MIN;
      rtw.phaseEnde = rv.bis;
      this.log(e, `Rendezvous: ${nef.funkrufname} beim Patienten in ${rtw.funkrufname}`);
    } else this.log(e, `${fz.funkrufname} am Treffpunkt, wartet auf ${fz.id === rv.rtwId ? nef?.funkrufname : rtw?.funkrufname}`);
  }

  /** Übergabe am Treffpunkt fertig: wie am Einsatzort entscheidet der Notarzt, ob er mitfährt */
  private rendezvousEnde(e: Einsatz, t: number): void {
    const rv = e.rendezvous;
    if (!rv) return;
    rv.status = "fertig";
    rv.bis = null;
    const rtw = this.state.fahrzeuge[rv.rtwId];
    const nef = this.state.fahrzeuge[rv.nefId];
    if (rtw && rtw.einsatzId === e.id) {
      rtw.phase = "warteKH";
      rtw.phaseEnde = null;
    }
    if (nef && nef.einsatzId === e.id && nef.phase === "treffpunkt") {
      nef.phase = "vorOrt";
      this.entscheideTransport(nef, e, t);
    }
    // Tod festgestellt (bzw. doch kein Transport): auch der RTW ist hier fertig
    if (rtw && rtw.einsatzId === e.id && (e.todFestgestellt || !e.wahr.transport)) {
      rtw.phase = "vorOrt";
      return this.entscheideTransport(rtw, e, t);
    }
    this.startTransport(e);
  }

  /** Fallkatalog: fährt der Notarzt mit? (rot, NA-Bedarf oder Vorgabe des Falls; gelb oft, grün nie) */
  private naBegleitetFall(e: Einsatz): boolean {
    const lf = e.wahr.lage?.fall;
    if (!lf) return false;
    if (lf.naMit !== undefined) return lf.naMit;
    const v = this.fallVar(e);
    const p0 = e.wahr.lage!.patienten[0];
    let mit: boolean;
    if (v?.tot) mit = false;
    else if (p0.sichtung === "rot" || istStillstand(p0)) mit = true;
    else if (v?.naBegleitet !== undefined) mit = v.naBegleitet;
    else if (this.brauchtJetzt(e) === "NA") mit = true;
    else mit = p0.sichtung === "gelb" ? Math.random() < 0.5 : false;
    lf.naMit = mit;
    return mit;
  }

  /** Verdachtsdiagnose des Einsatzes (einmal festgelegt, sobald die Besatzung beim Patienten war) */
  verdacht(e: Einsatz): string {
    if (e.wahr.verdacht && istZuweisung(e.wahr.verdacht)) return e.wahr.verdacht;
    // ältere Spielstände: dort steht die Diagnose direkt in verdacht
    if (e.wahr.verdacht && !e.wahr.diagnose) e.wahr.diagnose = e.wahr.verdacht;
    const diag = this.diagnose(e);
    const l = e.wahr.lage;
    const p0 = l?.patienten[0];
    const fv = this.fallVar(e);
    // Fall mit hinterlegtem Symptom: das gilt; sonst aus der Verdachtsdiagnose
    const sid = fv?.symptom && symptom(fv.symptom) ? fv.symptom : symptomAusDiagnose(diag, `${l?.fall?.kern ?? ""} ${e.meldung?.text ?? ""} ${p0 ? patientText(p0) : ""}`);
    const s = symptom(sid)!;
    const nachSichtung: Dringlichkeit = p0 ? (istStillstand(p0) || p0.sichtung === "rot" ? 30 : p0.sichtung === "gelb" ? 20 : 10) : this.kritisch(e) ? 30 : 20;
    // hinterlegte Dringlichkeit; hat sich der Patient seither verschlechtert, zählt die höhere
    const wunsch: Dringlichkeit = fv?.dringlichkeit ? (Math.max(fv.dringlichkeit, p0 && (istStillstand(p0) || p0.sichtung === "rot") ? 30 : 0) as Dringlichkeit) : nachSichtung;
    const alter = p0?.alter ?? e.wahr.patientAlter;
    e.wahr.verdacht = zuweisungId(sid, dringlichkeitFuer(s, wunsch), altersgruppeVon(alter));
    return e.wahr.verdacht;
  }

  /** Verdachtsdiagnose aus Fall bzw. Abfrage (Grundlage für Symptom und Dringlichkeit der Zuweisung) */
  diagnose(e: Einsatz): string {
    if (e.wahr.diagnose) return e.wahr.diagnose;
    const fv = this.fallVar(e);
    if (fv) return (e.wahr.diagnose = fv.buchung);
    const w = e.wahr.abfrage;
    const c = findCode(e.wahr.code);
    const l = e.wahr.lage;
    const p0 = l?.patienten[0];
    const kap = w?.kapitel ?? (c?.gruppe ? String(c.gruppe) : "");
    e.wahr.diagnose = verdachtFuer({
      thema: thema(kap),
      antworten: w ? (store.schema ? merkmaleAusSchema(store.schema, w.antworten) : w.antworten) : {},
      name: `${c?.beschreibung ?? ""} ${store.schema?.codes[w?.code ?? e.wahr.code]?.name ?? ""}`,
      alter: p0?.alter ?? e.wahr.patientAlter,
      patient: p0,
      rea: !!p0 && istStillstand(p0),
    });
    return e.wahr.diagnose;
  }

  /** Patient rot (für die Wahl des Krankenhauses)? */
  patientRot(e: Einsatz): boolean {
    const p0 = e.wahr.lage?.patienten[0];
    return p0 ? p0.sichtung === "rot" : this.kritisch(e);
  }

  /** Krankenhäuser zur Verdachtsdiagnose, nach Eignung und Entfernung – mit offen/zu und freien Plätzen */
  khFuer(pos: LatLon, verdacht: string | null | undefined, rot: boolean, kind = false, nurLandeplatz = false, cacVorrang = false): KhVorschlag[] {
    // Medical Center am Flughafen: nur für Patienten vom Gelände (eigene Regel unten)
    const alle = store.list("hospitals").filter((h) => this.khImNetz(h) && h.id !== MEDICAL_CENTER && (!nurLandeplatz || khLandung(h) !== null));
    // NÖ zuerst – nur für Einsatzorte in Niederösterreich (in Linz oder Graz gilt das jeweilige Bundesland)
    const imNoe = !!funkgruppeVon(pos.lat, pos.lon);
    const roh = khVorschlaege(alle, buchung(verdacht), rot, (h) => distanceM(pos, h) / 1000, { t: this.state.zeit, belegung: this.state.khBelegung, kind, cacVorrang });
    const v = imNoe ? noeZuerst(roh) : roh;
    // Flughafen (Vorgabe Paul): kritisch → direkt in die passende Klinik; kann es das Health Center allein (offen, Platz frei) → dorthin;
    // sonst ins Medical Center (rund um die Uhr) – was weiter muss, wird von dort überstellt
    if (!amFlughafen(pos) || rot) return v;
    if (bestesKh(v)?.h.id === HEALTH_CENTER) return v;
    const mc = store.get("hospitals", MEDICAL_CENTER);
    if (!mc || !this.khImNetz(mc) || (nurLandeplatz && khLandung(mc) === null)) return v;
    return [{ h: mc, eignung: "passend", km: distanceM(pos, mc) / 1000, zu: false, voll: false, platz: null, frei: 0, gesamt: 0 }, ...v];
  }

  /** Buchung, die das Medical Center selbst erledigt (hausärztlich, Bagatellverletzung) – alles andere wird überstellt */
  private mcReicht(verdacht: string | null | undefined): boolean {
    const b = buchung(verdacht);
    return !!b && (b.optionen.every((alt) => alt.every((a) => a.startsWith("ak_primaerversorgung"))) || !!(b as { pvz?: boolean }).pvz);
  }

  /**
   * Patient ist im Medical Center am Flughafen angekommen und braucht ein Krankenhaus: das Medical Center ruft an der
   * KT-Hotline an – Überstellung mit KTW ins passende Klinikum (Vorgabe Paul).
   */
  private mcUeberstellung(e: Einsatz): void {
    if (e.mcUeberstellung || !e.kh || this.mcReicht(e.kh.grund)) return;
    const mc = store.get("hospitals", MEDICAL_CENTER);
    if (!mc) return;
    const p0 = e.wahr.lage?.patienten[0];
    const alter = p0?.alter ?? e.wahr.patientAlter ?? null;
    const kind = (alter ?? 99) < 15;
    const alle = store.list("hospitals").filter((h) => this.khImNetz(h) && !istFlughafenZiel(h.id));
    const ziel = bestesKh(khVorschlaege(alle, buchung(e.kh.grund), false, (h) => distanceM(mc, h) / 1000, { t: this.state.zeit, belegung: this.state.khBelegung, kind }))?.h;
    if (!ziel) return;
    const g0 = e.wahr.abfrage?.antworten.geschlecht;
    const geschlecht: "m" | "w" = g0 === "w" || g0 === "m" ? g0 : Math.random() < 0.5 ? "w" : "m";
    const e2 = new Set(ziel.einrichtungen ?? []);
    const bereich = ["amb_notaufnahme", "amb_unfall", "amb_kindernotaufnahme"].find((x) => e2.has(x)) ?? "amb_notaufnahme";
    const trauma = buchung(e.kh.grund)?.kategorie === "Trauma";
    const abholung = Math.round((this.state.zeit + rnd(20, 45) * MIN) / (5 * MIN)) * 5 * MIN;
    const d: KtDaten = {
      ...neueDaten(),
      art: "KTx",
      sofort: false,
      patient: { name: zufallsName(geschlecht), alter, geschlecht, info: `Erstversorgung im Medical Center Flughafen (Einsatz ${e.nummer})` },
      von: khOrt(mc, "amb_pvz"),
      nach: khOrt(ziel, bereich),
      grund: `Weiterversorgung nach Erstversorgung am Flughafen – Verdacht ${buchungName(e.kh.grund)}`,
      lage: trauma || Math.random() < 0.4 ? "liegend" : "sitzend",
      abholung,
      telefon: "01 7007 22245",
    };
    const k = this.ktNeu(d, "hotline");
    e.mcUeberstellung = k.id;
    this.log(e, `Medical Center Flughafen: Patient wird ${khWohin(ziel)} überstellt – Anruf an der KT-Hotline`);
    this.emit();
  }

  /** Grundbelegung der Krankenhäuser fortschreiben (einmal pro Simulationsminute) */
  private khTick(t: number): void {
    const b = (this.state.khBelegung ??= {});
    // Die Uhr ging zurück (ältere Spielstände nach „Neue Simulation“): Grundbelegung neu ansetzen, sonst stünde sie still
    if (t < (this.state.khGrundZeit ?? t)) {
      for (const proKh of Object.values(b)) for (const r of Object.keys(proKh) as (keyof typeof proKh)[]) proKh[r] = proKh[r]?.filter((x) => x.einsatz && this.einsatz(x.einsatz));
      this.state.khGrundZeit = undefined;
    }
    const letzte = this.state.khGrundZeit ?? t;
    const dt = (t - letzte) / MIN;
    if (dt < 1 && this.state.khGrundZeit !== undefined) return;
    this.state.khGrundZeit = t;
    const an = this.settings.khGrundAktiv !== false;
    grundbelegungTick(b, store.list("hospitals"), t, Math.min(dt || 1, 30), an ? (this.settings.khGrundFaktor ?? 1) : 0, Math.random, (h) => this.fremdBucher(h));
  }

  /** Wer aus einem anderen Bereich einen Schockraum/PCI-Platz belegt: Rettungsmittel einer anderen Funkgruppe in der Nähe oder ein Hubschrauber */
  private fremdBucher(h: LatLon): string | null {
    const fg = this.funkgruppe();
    const fremd = Object.values(this.state.fahrzeuge).filter((f) => !f.dispoMobil && !f.pilot && !inFunkgruppe(fg, f.heim.lat, f.heim.lon));
    const boden = fremd.filter((f) => ["RTW", "RTW-C", "NAW"].includes(f.rmTyp) && distanceM(f.heim, h) < 60_000);
    const heli = fremd.filter((f) => f.rmTyp === "NAH" && distanceM(f.heim, h) < 150_000);
    const l = heli.length && (Math.random() < 0.3 || !boden.length) ? heli : boden;
    const f = l[Math.floor(Math.random() * l.length)];
    return f ? `${f.funkrufname} (${f.typ ?? f.rmTyp})` : null;
  }

  /** Platz im gebuchten Krankenhaus belegen (ab Buchung bis Ende der Behandlung) */
  protected khPlatzBelegen(e: Einsatz): void {
    const b = (this.state.khBelegung ??= {});
    // frühere Reservierung dieses Einsatzes lösen (Umbuchung)
    for (const proKh of Object.values(b)) for (const liste of Object.values(proKh)) if (liste) for (let i = liste.length - 1; i >= 0; i--) if (liste[i].einsatz === e.id) liste.splice(i, 1);
    if (!e.kh) return;
    const h = store.get("hospitals", e.kh.hospitalId);
    if (!h) return;
    const t = this.state.zeit;
    const bu = buchung(e.kh.grund);
    const eig = khEignung(h, bu, this.patientRot(e)) ?? "rueckfall";
    const kind = (e.wahr.lage?.patienten[0]?.alter ?? e.wahr.patientAlter) < 15;
    const p = platzFuer(h, b, ressourcenFuer(bu?.id, eig, kind), t);
    if (!p) return;
    const def = RESSOURCE.get(p.r)!;
    const fahrt = (distanceM(e.wahr, h) / 1000) * 1.3 * MIN;
    ((b[h.id] ??= {})[p.r] ??= []).push({ bis: t + fahrt + rnd(def.dauer[0], def.dauer[1]) * MIN, einsatz: e.id });
  }

  /** Bucht automatisch das nächstgelegene passende Krankenhaus (RTW bucht selbst). */
  protected bucheKhAuto(e: Einsatz, von: string): void {
    const verdacht = this.verdacht(e);
    const kind = (e.wahr.lage?.patienten[0]?.alter ?? e.wahr.patientAlter) < 15;
    const ziel = (this.hubschrauberTransport(e) && this.naechstesKh(e.wahr, verdacht, this.patientRot(e), kind, true, this.cacVorrang(e))) || this.naechstesKh(e.wahr, verdacht, this.patientRot(e), kind, false, this.cacVorrang(e));
    if (!ziel) return;
    e.verdacht = verdacht;
    e.kh = { hospitalId: ziel.id, grund: verdacht, durch: "rtw", zeit: this.state.zeit };
    e.zo = { lat: ziel.lat, lon: ziel.lon, label: ziel.name };
    e.khAnfrage = null;
    this.log(e, `${von} bucht ${ziel.name} (Verdacht ${buchungName(verdacht)})`);
    this.funk(von, e.id, `KH gebucht: ${ziel.kurzname || ziel.name} – Verdacht ${buchungName(verdacht)}`, "info");
    this.khPlatzBelegen(e);
    this.startTransport(e);
  }

  /** Bestes Krankenhaus zur Verdachtsdiagnose (passend vor Ausweichen, sonst Rückfall) */
  naechstesKh(pos: LatLon, verdacht: string, rot: boolean, kind = false, nurLandeplatz = false, cacVorrang = false): Hospital | undefined {
    return bestesKh(this.khFuer(pos, verdacht, rot, kind, nurLandeplatz, cacVorrang))?.h;
  }

  /** Laufende Reanimation bei einem Patienten unter 60: Cardiac Arrest Center geht vor (Vorgabe Paul) */
  cacVorrang(e: Einsatz | undefined | null): boolean {
    const p0 = e?.wahr.lage?.patienten[0];
    if (!p0 || !istStillstand(p0)) return false;
    return (p0.alter ?? e!.wahr.patientAlter ?? 99) < 60;
  }

  /** Transportiert in diesem Einsatz ein Hubschrauber den Patienten? */
  private hubschrauberTransport(e: Einsatz): boolean {
    return this.einsatzFz(e).some((x) => fliegt(x) && x.begleitet);
  }

  /** Hubschrauber soll in ein Haus ohne Landeplatz: Patient fährt bodengebunden, Hubschrauber ist frei */
  private ohneLandeplatz(fz: SimFahrzeug, e: Einsatz, h: Hospital): boolean {
    if (!fliegt(fz) || khLandung(h) !== null) return false;
    // kein anderes Fahrzeug mehr für den Transport da: der Hubschrauber fliegt trotzdem hin
    if (!this.einsatzFz(e).some((x) => x !== fz && this.transportfaehig(x))) return false;
    fz.begleitet = false;
    this.log(e, `${fz.funkrufname}: ${h.kurzname || h.name} hat keinen Hubschrauberlandeplatz – Patient wird bodengebunden transportiert`);
    this.funk(fz.funkrufname, e.id, `${h.kurzname || h.name} hat keinen Landeplatz – Transport bodengebunden, ${fz.funkrufname} frei`, "info");
    this.freigeben(fz);
    return true;
  }

  private checkKhAnfragen(t: number): void {
    for (const e of this.state.einsaetze) {
      // Spieler-NAH im Einsatz: niemand bucht von selbst – der Pilot bucht im Tablet (außer er hat an den RTW übergeben)
      const sn = this.spielerNah(e);
      if (sn && sn.pilot?.plan?.art !== "uebergabe") continue;
      // Voranmeldung: nach ca. 2½ Minuten nachfragen, nach 5 Minuten meldet die Besatzung selbst an
      if (e.khAnfrage && "voranmeldung" in e.khAnfrage) {
        const a = e.khAnfrage;
        if (!a.erinnert && t - a.seit > 2.5 * MIN) {
          a.erinnert = true;
          const fz = Object.values(this.state.fahrzeuge).find((x) => x.funkrufname === a.von);
          const kh = a.voranmeldung ? store.get("hospitals", a.voranmeldung) : undefined;
          if (fz) this.fzRuft(fz, e, "kh", `Frage, ist die Voranmeldung${kh ? ` ${khWo(kh)}` : ""} schon erfolgt`);
        }
        if (t - a.seit > 5 * MIN) {
          this.funk(a.von, e.id, "Keine Rückmeldung – melden selbst an", "info");
          this.bucheKhAuto(e, a.von);
        }
        continue;
      }
      if (e.khAnfrage && t - e.khAnfrage.seit > (e.gsKind ? 6 : 4) * MIN) {
        this.funk(e.khAnfrage.von, e.id, e.gsKind ? "Keine Buchung – die Einsatzleitung bucht selbst" : "Keine Rückmeldung – buchen selbst", "info");
        this.bucheKhAuto(e, e.khAnfrage.von);
      }
    }
  }

  /** Alle Fahrzeuge des Einsatzes, die auf das KH warten, fahren los. */
  private startTransport(e: Einsatz): void {
    if (!e.kh) return;
    const h = store.get("hospitals", e.kh.hospitalId);
    if (!h) return;
    const rv = e.rendezvous && e.rendezvous.status !== "fertig" ? e.rendezvous : null;
    // mehrere Patienten (Paul 15.11.2026): solange noch Patienten am Einsatzort sind, bleibt immer ein Fahrzeug dort –
    // nur mit dem letzten Patienten fährt auch das letzte Fahrzeug
    const mehrere = !e.gs && !e.gsKind && (e.wahr.lage?.patienten.length ?? 1) > 1;
    const einheiten = mehrere ? this.bedarfVon(e).transport : 0;
    const traeger = this.einPatient(e) ? this.traegerWaehlen(e, h) : undefined;
    // zuerst die Fahrzeuge mit Patient, dann wer sie begleitet
    const fzs = this.einsatzFz(e);
    for (const fz of [...fzs.filter((x) => this.bringtPatient(e, x)), ...fzs.filter((x) => !this.bringtPatient(e, x))]) {
      const id = fz.id;
      if (fz.einsatzId !== e.id || fz.phase !== "warteKH") continue;
      // Rendezvous: erst zum Treffpunkt
      if (rv && (id === rv.rtwId || id === rv.nefId)) continue;
      // der Notarzt fährt nicht ohne Patient voraus: warten, bis das Transportfahrzeug losfährt
      if (!this.bringtPatient(e, fz) && !e.patientWeg && !fzs.some((x) => x.einsatzId === e.id && this.transportfaehig(x) && (x.status === "zumZO" || x.status === "amZO"))) continue;
      // ein Patient fährt nur mit einem Fahrzeug
      if (traeger && fz !== traeger && this.transportfaehig(fz)) {
        this.log(e, `${fz.funkrufname}: Patient wird von ${traeger.funkrufname} transportiert, frei`);
        this.endegrund(e, fz, "uebergabe");
        this.fertigBeimPatienten(fz, e);
        continue;
      }
      if (mehrere && this.transportfaehig(fz)) {
        const rest = einheiten - (e.abfahrten ?? 0);
        const vorOrt = this.einsatzFz(e).filter((x) => x.id !== fz.id && this.transportfaehig(x) && (x.phase === "warteKH" || x.phase === "vorOrt"));
        // fährt es, bleiben noch Patienten – dann muss ein anderes Transportfahrzeug vor Ort sein
        if (rest > 1 && !vorOrt.length) {
          if (!this.bleibtGeloggt.has(`${e.id}|${fz.id}`)) this.log(e, `${fz.funkrufname} bleibt am Einsatzort – noch ${rest - 1} Patient${rest - 1 === 1 ? "" : "en"} ohne Transport`);
          this.bleibtGeloggt.add(`${e.id}|${fz.id}`);
          continue;
        }
        e.abfahrten = (e.abfahrten ?? 0) + 1;
      }
      if (this.ohneLandeplatz(fz, e, h)) continue;
      this.setStatus(fz, "zumZO");
      if (fz === traeger) this.patientAbtransportiert(e, fz);
      this.fahre(fz, h, "transport", this.kritisch(e));
      if (this.transportfaehig(fz)) this.polizeiBegleitung(e, fz, h);
    }
  }

  /** Ein Patient: welches der abfahrbereiten Fahrzeuge bringt ihn ins Krankenhaus (Hubschrauber, sonst das höherwertige)? */
  private traegerWaehlen(e: Einsatz, h: Hospital): SimFahrzeug | undefined {
    if (e.patientWeg) return this.state.fahrzeuge[e.patientWeg];
    const bereit = this.einsatzFz(e).filter((x) => x.phase === "warteKH" && this.bringtPatient(e, x));
    const boden = bereit.filter((x) => this.transportfaehig(x)).sort((a, b) => transportRang(b) - transportRang(a))[0];
    return bereit.find((x) => !this.transportfaehig(x) && (khLandung(h) !== null || !boden)) ?? boden;
  }

  /** Bleibt das Fahrzeug im Einsatz, weil ein Spieler-NAH „kein Transport“ gewählt, aber noch nicht frei gemeldet hat? */
  private wartetAufPilotFrei(fz: SimFahrzeug, e: Einsatz): boolean {
    if (fz.pilot || e.gs || e.gsKind) return false;
    return this.einsatzFz(e).some((x) => x.id !== fz.id && x.pilot?.plan?.art === "kein");
  }

  /** Spieler-NAH ist nach „kein Transport“ frei: RTW und NEF werden mit ihm frei, mit demselben Endegrund */
  private mitPilotFrei(nah: SimFahrzeug, e: Einsatz, plan: PilotPlan | null | undefined): void {
    if (plan?.art !== "kein" || e.gs || e.gsKind) return;
    const g: Endegrund = e.endegrund?.[nah.id] ?? PILOT_KEIN.find((x) => x.id === plan.grund)?.g ?? "belassung";
    for (const x of this.einsatzFz(e)) {
      if (x === nah || x.pilot || x.einsatzId !== e.id || x.phase === "transport" || x.phase === "uebergabe") continue;
      this.log(e, `${x.funkrufname}: mit ${nah.funkrufname} frei`);
      this.endegrund(e, x, g);
      this.freigeben(x);
    }
  }

  /** Fahrzeug aus dem Einsatz lösen und zurück zur Wache schicken. */
  freigeben(fz: SimFahrzeug): void {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (e && fz.pilot) this.mitPilotFrei(fz, e, fz.pilot.plan);
    if (this.pilotTest && e && fz.pilot && !fz.vorOrtSeit && !e.gs && !e.gsKind) this.testVorbei.add(e.id);
    // unterwegs aus dem Einsatz genommen (Storno): der Patient ist nicht im Krankenhaus, ein anderes Fahrzeug muss ihn übernehmen
    if (e?.patientWeg === fz.id && !fz.pilot && fz.phase !== "uebergabe") e.patientWeg = null;
    // sollte der Hubschrauber fliegen und hat nicht übergeben: für die nächsten Fahrzeuge wird neu entschieden
    if (e?.nahEntscheid === fz.id && fz.phase !== "uebergabe") {
      e.nahEntscheid = undefined;
      e.nahWartenSeit = null;
    }
    // mehrere Patienten: dieser ist nicht angekommen und zählt wieder als „noch zu holen“
    if (e?.abfahrten && this.transportfaehig(fz) && (fz.phase === "routing" ? fz.fahrtZiel?.phase : fz.phase) === "transport") e.abfahrten--;
    // im Krankenhaus übergeben: ein vorher gewählter Grund ohne Transport stimmt nicht mehr
    if (e?.endegrund?.[fz.id] && fz.phase === "uebergabe" && this.bringtPatient(e, fz)) {
      delete e.endegrund[fz.id];
      this.endegrundHand(e, fz.id, false);
      this.log(e, `Endgrund ${fz.funkrufname} zurückgesetzt: mit Transport (Patient im Krankenhaus übergeben)`);
    }
    fz.einsatzId = null;
    fz.begleitet = false;
    fz.blaulicht = false;
    fz.vorOrtSeit = null;
    fz.transportGemeldet = false;
    fz.gsFussBis = null;
    fz.gsAmBr = false;
    fz.gsPatBr = false;
    fz.gsRufOffen = null;
    fz.nachNa = null;
    // nach einem erledigten Auftrag zurück zur eigenen Dienststelle (auch aus einer Verlegung, Paul 15.11.2026)
    fz.standort = null;
    this.setStatus(fz, "freiFunk");
    if (fz.pilot) {
      // Spieler-NAH: bleibt, wo er ist – der Pilot fliegt selbst zurück und drückt dort Status 1
      fz.phase = "frei";
      fz.phaseEnde = null;
      fz.pilot.plan = null;
    } else if (distanceM(fz, fz.heim) < 80) {
      fz.naAnBord = false;
      fz.phase = "frei";
      fz.phaseEnde = null;
      fz.fahrt = null;
      this.setStatus(fz, "freiWache", true);
    } else {
      this.fahre(fz, fz.heim, "rueckfahrt", false);
    }
    if (e) this.pruefeAbschluss(e, fz);
  }

  /** Freigeben, obwohl der Patient noch wartet: ist kein anderes Fahrzeug mehr dran, bleibt der Einsatz offen */
  private freigebenOffen(fz: SimFahrzeug): void {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    this.abzugOffen = e?.id ?? null;
    try {
      this.freigeben(fz);
    } finally {
      this.abzugOffen = null;
    }
    if (!e || e.zustand === "abgeschlossen" || this.einsatzFz(e).length) return;
    e.khAnfrage = null;
    if (e.gsKind) this.gsWiederOffen(e);
    else e.zustand = "offen";
  }

  /** Fährt bzw. fliegt dieses Fahrzeug gerade mit dem Patienten ins Krankenhaus (oder zum Treffpunkt)? */
  patientAnBord(fz: SimFahrzeug): boolean {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    return !!e && fz.status === "zumZO" && this.bringtPatient(e, fz);
  }

  /** Vom Disponenten herausgenommen (Storno, Freigeben). offen = der Patient wartet noch, der Einsatz bleibt offen */
  private herausnehmen(fz: SimFahrzeug, offen: boolean): void {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    // Großeinsatz: solange der Patient nicht im Krankenhaus ist, teilt ihm die Einsatzleitung ein neues Fahrzeug zu
    if (e?.gsKind && e.wahr.transport && fz.status !== "amZO") offen = true;
    const anBord = !!e && this.patientAnBord(fz);
    const andere = e && anBord ? this.einsatzFz(e).filter((x) => x !== fz) : [];
    // mehrere Patienten: ist noch einer unterwegs, bleiben die Begleiter bei ihm
    const nochEiner = andere.some((x) => (x.status === "zumZO" || x.status === "amZO") && this.bringtPatient(e!, x));
    const mit = nochEiner ? [] : andere.filter((x) => !x.pilot && x.begleitet && x.status === "zumZO");
    // auch beim Spieler-Hubschrauber: der Patient ist nicht im Krankenhaus angekommen
    if (e && anBord && e.patientWeg === fz.id) e.patientWeg = null;
    if (offen) this.freigebenOffen(fz);
    // wer diesen Transport nur begleitet hat, ist damit auch frei
    for (const x of mit) {
      if (!e || x.einsatzId !== e.id) continue;
      this.endegrund(e, x, "storno");
      if (offen) this.freigebenOffen(x);
      else this.freigeben(x);
    }
    if (!offen) this.freigeben(fz);
  }

  /** zuletzt = Fahrzeug, das gerade frei geworden ist */
  protected pruefeAbschluss(e: Einsatz, zuletzt?: SimFahrzeug): void {
    if (this.abzugOffen === e.id) return;
    // Großschaden: erst, wenn alle Patienten abtransportiert sind
    if (e.wahr.gs && e.gs && !e.gs.aufgehoben && e.gs.phase !== "ende" && !e.gsZu) return;
    const aktiv = Object.values(this.state.fahrzeuge).some((f) => f.einsatzId === e.id);
    if (!aktiv && e.fahrzeuge.length > 0 && e.zustand !== "abgeschlossen") {
      // Letztes Fahrzeug storniert, der Anrufer ist noch dran: der Einsatz bleibt offen, neu alarmieren geht
      if ((e.anruf?.status === "aktiv" || e.anruf?.status === "gehalten") && zuletzt && e.endegrund?.[zuletzt.id] === "storno") {
        // war schon ein anderes Fahrzeug beim Patienten fertig, ist der Einsatz mit dem Auflegen zu Ende
        e.endeNachGespraech = e.fahrzeuge.some((id) => !["storno", "abbestelltVorOrt"].includes(e.endegrund?.[id] ?? ""));
        e.zustand = "offen";
        e.khAnfrage = null;
        return;
      }
      this.anrufSchluss(e, "Einsatz abgeschlossen");
      e.zustand = "abgeschlossen";
      e.khAnfrage = null;
      this.log(e, "Einsatz abgeschlossen");
    }
  }

  // ------------------------------------------------------------------ Einsätze

  einsatz(id: string): Einsatz | undefined {
    return this.state.einsaetze.find((e) => e.id === id);
  }

  stufeVon(e: Einsatz): StufeDef | undefined {
    const c = findCode(e.code ?? undefined);
    return c ? this.stufeDef(c.stufe) : undefined;
  }

  /** Bedeutung einer Stufe; unbekannte Stufen (neu importiert) bekommen Standardwerte. */
  stufeDef(stufe: string): StufeDef | undefined {
    if (!stufe) return undefined;
    return this.settings.stufen.find((s) => s.stufe === stufe) ?? stufeRaten(stufe) ?? store.uebersetzung.stufen[stufe] ?? defaultStufeFuer(stufe);
  }

  log(e: Einsatz, text: string): void {
    const p: Protokoll = { zeit: this.state.zeit, text };
    if (this.actor && this.mode !== "solo") p.von = this.actor.name;
    e.protokoll.push(p);
  }

  funk(von: string, einsatzId: string | null, text: string, art: Funkmeldung["art"]): void {
    // Einsätze der Nachbarzone laufen auf deren Funk – man hört sie nur, wenn man selbst anfunkt
    if (this.stumm || (einsatzId && this.einsatz(einsatzId)?.fremd)) return;
    this.state.funk.unshift({
      id: ++this.state.funkZaehler,
      zeit: this.state.zeit,
      von,
      einsatzId,
      text,
      art,
      quittiert: art === "status" || art === "info",
    });
    if (this.state.funk.length > 300) this.state.funk.length = 300;
  }

  quittiere(funkId: number): void {
    const m = this.state.funk.find((f) => f.id === funkId);
    if (m) m.quittiert = true;
    this.emit();
  }

  private neueNummer(): string {
    const d = new Date(this.state.zeit);
    this.state.zaehler++;
    return `${pad(d.getFullYear() % 100, 2)}${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}-${pad(this.state.zaehler, 4)}`;
  }

  /** Legt einen Einsatz an (vom Generator, aus einer Vorlage oder später vom Calltaker). */
  erstelleEinsatz(p: EinsatzNeu): Einsatz {
    const stufe = this.stufeDef(p.code.stufe);
    const alter = p.patientAlter ?? alterFuer(p.code);
    const kritisch = stufe?.kategorie === "kritisch";
    const transport = p.transport ?? Math.random() * 100 < (stufe?.transportProzent ?? 70);
    const gemeldet = p.gemeldeteAdresse ?? p.adresse;
    const e: Einsatz = {
      id: `e${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      nummer: this.fallWunsch?.probe ? "PROBE" : this.neueNummer(),
      erstellt: this.state.zeit,
      zustand: "neu",
      wahr: {
        lat: p.lat,
        lon: p.lon,
        adresse: p.adresse,
        code: p.code.code,
        patientAlter: alter,
        transport,
        rtwBuchtSelbst: true,
      },
      meldung: {
        text: p.meldung || `${p.code.beschreibung}. Patient ca. ${jahreWort(alter)}.`,
        adresse: gemeldet,
        adresseFalsch: gemeldet !== p.adresse,
      },
      abfrage: null,
      code: null,
      codeQuelle: null,
      adresse: null,
      zusatz: "",
      infoRtw: "",
      infoIntern: "",
      bo: null,
      zo: null,
      kh: null,
      khAnfrage: null,
      rueckrufGemacht: false,
      adressePruefen: false,
      fahrzeuge: [],
      protokoll: [],
    };
    // Polizei ist schon dort (Anforderung durch die Polizei): Einsatzort gilt als sicher
    for (const art of partnerSchonDa(p.fall?.kapitel)) {
      (e.partner ??= {})[art] = this.state.zeit;
      (e.partnerDa ??= {})[art] = this.state.zeit;
      if (art === "pol") e.boSicher = this.state.zeit;
    }
    if (p.fall && store.schema) {
      const schema = store.schema;
      /** Wahrheit für Anrufer und Lage (mit dem, was das Schema nicht abfragen kann) */
      const wahr = (f: Fall): Antworten => (f.roh ? { ...f.antworten, ...f.roh } : f.antworten);
      const vorlage = p.vorlageObj ?? (p.fall.vorlage ? (fallVorlage(p.fall.vorlage) ?? SZENARIEN.find((v) => v.id === p.fall!.vorlage)) : undefined);
      const ortArt: OrtArt | undefined = p.fall.ortArt ?? vorlage?.orte[0];
      const anrufer = anruferWaehlen(
        p.fall.kapitel,
        wahr(p.fall),
        Math.random,
        gemeldet,
        vorlage && ortArt ? { typen: vorlage.anrufer, ort: ORT_LABEL[ortArt], ortArt, ortKat: p.fall.ortKat, geschlossen: p.fall.geschlossen } : undefined,
        this.einrichtungAmOrt(p.lat, p.lon),
      );
      // Ruft Pflege, Arzt oder Ordination an, fragt man in Kapitel 33 ab (Anforderung durch Einrichtung) –
      // dann muss auch die richtige Lösung dort liegen
      if (anrufer.art === "einrichtung" && !ist(p.fall.kapitel, "anforderung_arzt", "anforderung_polizei", "anforderung_ls", "ecall", "alpin")) {
        const neu = alsAnforderung33(schema, p.fall);
        if (neu) {
          p.fall = neu;
          e.wahr.code = neu.code;
        }
      }
      // Ruft die Polizei an, gehört „-Polizei“ zum richtigen Code (wo es ihn gibt) – und sie ist schon dort
      if (anrufer.anruferWert === "polizei" && !ist(p.fall.kapitel, "anforderung_polizei")) {
        const erg = bestimmeCode(schema, p.fall.kapitel, { ...p.fall.antworten, anrufer: "polizei" });
        if (erg && erg.code !== p.fall.code && findCode(erg.code)) {
          p.fall = { ...p.fall, code: erg.code };
          e.wahr.code = erg.code;
        }
        (e.partner ??= {}).pol = this.state.zeit;
        (e.partnerDa ??= {}).pol = this.state.zeit;
        e.boSicher = this.state.zeit;
      }
      let szenario: Szenario | undefined;
      if (vorlage) {
        const a = wahr(p.fall);
        const w = a.geschlecht === "w";
        const alt = typeof a.alter === "number" ? a.alter : alter;
        // Familie heißt gleich
        // („Pflegeheim“ enthält „ehe“ – deshalb nach Typ bzw. ganzen Wörtern)
        const familie = ["partner", "kind", "eltern"].includes(anrufer.typ ?? "") || /\b(ehefrau|ehemann|lebensgef\w*|mutter|vater|tochter|sohn)\b/i.test(anrufer.rolle);
        let neu = zufallsName(w ? "w" : "m");
        // Fremde heißen nicht zufällig gleich wie der Anrufer
        for (let i = 0; i < 5 && !familie && !anrufer.selbst && neu.split(" ").slice(1).join(" ") === anrufer.name.split(" ").slice(1).join(" "); i++) neu = zufallsName(w ? "w" : "m");
        // … und niemand heißt mit Vornamen gleich wie der Anrufer (Mutter Sophie, Tochter Sophie)
        for (let i = 0; i < 8 && !anrufer.selbst && neu.split(" ")[0] === anrufer.name.split(" ")[0]; i++) neu = zufallsName(w ? "w" : "m");
        const pname = anrufer.selbst ? anrufer.name : familie ? `${neu.split(" ")[0]} ${anrufer.name.split(" ").slice(1).join(" ")}` : neu;
        const merkmale = store.schema ? merkmaleAusSchema(store.schema, a) : { ...a };
        // Fallkatalog: Texte mit [variante=…] gelten nur für die gezogene Variante
        if (p.fall.katalog) merkmale.variante = p.fall.katalog.variante;
        const privat = (anrufer.art ?? "privat") === "privat";
        // Persönlichkeit (Wissen, Art zu reden, Einstieg …) – auch Texte mit [wissen=fremd] bzw. [anrufer=…] richten sich danach
        if (privat || anrufer.art === "einrichtung") {
          const [vn, ...nn] = pname.split(" ");
          anrufer.persona = personaWaehlen(
            anrufer,
            { alter: alt, w, vorname: vn, nachname: nn.join(" "), wach: (a.bw ?? "ja") === "ja" || a.bw === "getruebt", sicht: !vorlage.ohneSicht },
            { ortUnbekannt: false, heim: ortArt === "pflegeheim", draussen: !!ortArt && ORT_IM_FREIEN.includes(ortArt), zuhause: !ortArt || ["wohnung", "haus", "garten"].includes(ortArt), oeffentlich: !!ortArt && ["geschaeft", "lokal", "bahnhof", "sport", "freizeit", "schule", "arbeit", "baustelle", "arzt"].includes(ortArt) },
            Math.random,
          );
          merkmale.wissen = anrufer.persona.wissen;
        }
        if (anrufer.typ) merkmale.anrufer_typ = anrufer.typ;
        szenario = szenarioBauen(vorlage, merkmale, { bezug: bezugFuer(anrufer.rolle, anrufer.selbst, w, alt), selbst: anrufer.selbst, ort: p.gemeinde ?? gemeindeVon(p.adresse), name: pname, ortArt, ortKat: p.fall.ortKat, geschlossen: p.fall.geschlossen }, Math.random);
        for (const x of ["variante", "wissen", "anrufer_typ", "ort", "ortkat", "selbst"]) delete szenario.zusatz[x];
        const st = stimmungAusVerlauf(szenario.verlauf);
        if (st && privat) anrufer.emotion = st;
        // Stimmung passend zum Fall (Stufe und besondere Art: weinend, geschockt, beschämt …)
        if (privat && !st) {
          const kv = p.fall.katalog ? fallVorlage(p.fall.katalog.id)?.varianten.find((v) => v.id === p.fall!.katalog!.variante) : undefined;
          stimmungZumFall(anrufer, { thema: `${vorlage.thema} ${vorlage.id}`, texte: [...(szenario.geschehen ?? []), ...(szenario.details ?? []), ...(szenario.verlauf ?? [])].join(" "), sichtung: kv?.sichtung, alter: alt, schlimm: a.bw === "nein" || a.at === "keine" || a.at === "agonal" });
        }
      }
      e.wahr.abfrage = {
        kapitel: p.fall.kapitel,
        antworten: p.fall.antworten,
        code: p.fall.code,
        anrufer,
        lage: `${schema.codes[p.fall.code]?.name ?? p.code.beschreibung} (${schema.kapitel[p.fall.kapitel]?.titel ?? ""})`,
        szenario,
        ...(p.fall.roh && Object.keys(p.fall.roh).length ? { roh: p.fall.roh } : {}),
      };
      e.meldung.text = "";
      const fv = p.fall.katalog ? fallVorlage(p.fall.katalog.id) : undefined;
      const fvar = fv && p.fall.katalog ? fallVariante(fv, p.fall.katalog.variante) : undefined;
      if (fv && fvar) {
        e.wahr.lage = lageAusFall(fv.id, fvar, store.schema ? merkmaleAusSchema(store.schema, wahr(p.fall)) : wahr(p.fall), this.state.zeit);
        e.wahr.transport = fvar.transport !== false;
      } else e.wahr.lage = lageErzeugen(p.fall.kapitel, wahr(p.fall), this.state.zeit, kritisch, this.settings.komplikationen ?? "normal");
      // Fehleinsatz (Paul 15.11.2026, selten): am Einsatzort ist kein Patient – die Besatzung meldet es über Funk
      {
        const l0 = e.wahr.lage;
        const p0 = l0.patienten[0];
        const fk = { ruhig: 0.5, normal: 1, fordernd: 1.5 }[this.settings.komplikationen ?? "normal"] ?? 1;
        // Fall mit festem Fehleinsatz (Rufhilfe aus Versehen ausgelöst)
        if (fvar?.fehleinsatz) e.wahr.fehleinsatz = fvar.fehleinsatz;
        else if (l0.patienten.length === 1 && p0 && !istStillstand(p0) && p0.sichtung !== "rot" && !fvar?.tot && !istAcnCode(p.fall.code) && anrufer.art !== "rufhilfe" && Math.random() < 0.02 * fk)
          e.wahr.fehleinsatz = pick([
            "kein Patient angetroffen, laut Nachbarn ist er schon selbst ins Krankenhaus gefahren",
            "Einsatzort abgesucht, kein Patient auffindbar, der Anrufer ist nicht mehr vor Ort",
            "kein Patient angetroffen, laut Angehörigen schon mit dem Taxi zum Hausarzt",
            "kein Patient vor Ort, laut Passanten ist die Person selbstständig weggegangen",
          ]);
      }
      // Alter: die Lage (Besatzung) kennt das echte; wer den Patienten nicht kennt, schätzt am Telefon ein paar Jahre daneben
      const echt = e.wahr.lage.patienten.length === 1 ? e.wahr.lage.patienten[0].alter : null;
      if (echt !== null && e.wahr.abfrage && typeof e.wahr.abfrage.antworten.alter === "number") {
        const sch = alterGeschaetzt(echt, anrufer);
        if (sch !== echt) {
          e.wahr.abfrage.antworten = { ...e.wahr.abfrage.antworten, alter: sch };
          // die Geschichte des Anrufers erzählt sein geschätztes Alter
          if (e.wahr.abfrage.szenario?.patient) e.wahr.abfrage.szenario.patient.alter = sch;
        }
      }
      e.anruf = {
        status: "klingelt",
        seit: this.state.zeit,
        klingelBis: this.state.zeit + rnd(45, 75) * 1000,
        rueckrufUm: null,
        versuche: 1,
        rueckruf: false,
        angenommenVon: null,
        gespraech: [],
        antworten: {},
        kapitel: null,
        extra: { aufwertung: null, zusatz: null, polizei: false },
        ergebnis: null,
      };
      // Rufhilfe: die Adresse der Kundin kommt mit der Meldung (sie ist immer dort) – beim Annehmen eingetragen
      if (e.wahr.abfrage.anrufer.art === "rufhilfe")
        e.anruf.ortung = { status: "fertig", fertigUm: this.state.zeit, lat: e.wahr.lat, lon: e.wahr.lon, radius: 5, art: "Adresse der Rufhilfe übermittelt" };
      // Automatische Unfallmeldung: die Position (GPS) kommt mit der Meldung
      if (e.wahr.abfrage.anrufer.art === "ecall") {
        const radius = Math.round(rnd(5, 25));
        const pos = versetzt(e.wahr.lat, e.wahr.lon, Math.random() * radius * 0.6, rnd(0, 360));
        e.anruf.ortung = { status: "fertig", fertigUm: this.state.zeit, lat: pos.lat, lon: pos.lon, radius, art: "automatisch übermittelt (GPS)" };
      }
    }
    // Probe aus dem Fall-Editor: nur die Wahrheit bauen, nicht ins Spiel nehmen
    if (this.fallWunsch?.probe) return e;
    const extern = !!e.anruf && e.wahr.abfrage?.anrufer.art === "rufhilfe" && this.rufhilfeExtern();
    this.log(e, extern ? "Rufhilfe-Alarm eingegangen" : e.anruf ? "Notruf klingelt" : "Notruf eingegangen");
    this.state.einsaetze.unshift(e);
    // Rufhilfe (Paul 25.11.2026): die externe Annahme nimmt den Alarm auf – der Einsatz kommt fertig zum Disponieren
    if (extern) this.externAufnehmen(e);
    if (e.anruf && !e.fremd) {
      // Spielhilfen: letzter Notruf, letzter fordernder Einsatz
      if (this.state.hilfe) {
        this.state.hilfe.letzterNotruf = this.state.zeit;
        if (/ALS (orange|rot)/.test(e.code ?? "") || /ALS (orange|rot)/.test(findCode(e.wahr.code)?.stufe ?? "")) this.state.hilfe.letzterFordernd = this.state.zeit;
      }
      // Zeitraffer: bei einem neuen Notruf zurück auf 1×
      if (this.settings.tempoBeiNotruf !== false && this.state.tempo > 1) this.state.tempo = 1;
    }
    this.funk("Notruf", e.id, extern ? `Neuer Einsatz ${e.nummer} (Rufhilfe, fertig aufgenommen)` : `Neuer Einsatz ${e.nummer}`, "info");
    this.emit();
    return e;
  }

  /** Rufhilfe-Alarme nimmt eine externe Stelle auf (Einstellung, Standard) */
  protected rufhilfeExtern(): boolean {
    return (this.settings.rufhilfeAufnahme ?? "extern") === "extern" && !!store.schema;
  }

  /**
   * Externe Annahme (Rufhilfe): füllt die Abfrage so aus, wie es ein Calltaker tun würde (Wer ruft an, Sprechverbindung,
   * Bewusstsein, Atmung, Alter, Geschlecht, Schlüsselsafe, Was ist passiert), beendet das Gespräch und legt die
   * Erstaufnahme an. Danach ist der Einsatz nur noch zu disponieren. In einem Zug – ohne Klingeln, ohne Zwischenstände.
   */
  private externAufnehmen(e: Einsatz): void {
    const a = e.anruf;
    const w = e.wahr.abfrage;
    if (!a || !w) return;
    const vorher = this.actor;
    this.actor = EXTERNE_ANNAHME;
    this.emitPause++;
    try {
      e.aufnahme = "extern";
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.klingelBis = this.state.zeit;
      a.angenommenVon = { ...EXTERNE_ANNAHME };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `Rufhilfe-Alarm aufgenommen von: ${EXTERNE_ANNAHME.name}` });
      this.log(e, `Aufgenommen von: ${EXTERNE_ANNAHME.name}`);
      e.adresse = { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse };
      e.bo = e.adresse;
      this.log(e, `Adresse: ${e.adresse.label} (aus der Rufhilfe-Meldung)`);
      const t = w.antworten;
      const kontakt = t.rh_kontakt === "nein" ? "nein" : "ja";
      const setze = (k: string, v: string | number | undefined) => {
        if (v !== undefined && v !== null && v !== "") this.abfrageSetze(e.id, k, v);
      };
      setze("anrufer", "rufhilfe");
      setze("rh_kontakt", kontakt);
      if (kontakt === "ja") {
        setze("bw", t.bw as string);
        setze("at", t.at as string);
      }
      setze("alter", t.alter as number);
      setze("geschlecht", t.geschlecht as string);
      setze("rh_safe_nr", t.rh_safe_nr as string);
      setze("rh_safe_ort", t.rh_safe_ort as string);
      const fv = e.wahr.lage?.fall ? fallVorlage(e.wahr.lage.fall.id) : undefined;
      setze("rh_was", externText(fv, e.wahr.lage?.fall?.variante) || (kontakt === "nein" ? "Alarm ausgelöst, keine Sprechverbindung" : "Rufhilfe-Alarm, Person meldet sich"));
      this.anrufBeenden(e.id);
    } finally {
      this.emitPause--;
      this.actor = vorher;
    }
  }

  /** Disponent setzt Code, Adresse und Texte. */
  aktualisiere(
    id: string,
    patch: Partial<Pick<Einsatz, "code" | "adresse" | "zusatz" | "infoRtw" | "infoIntern" | "bo" | "zo" | "telefon">>,
  ): void {
    const e = this.einsatz(id);
    if (!e) return;
    const versatz = patch.adresse ? (e.adresse ? distanceM(patch.adresse, e.adresse) : Infinity) : 0;
    const adresseNeu = versatz > 5;
    // die ganze Info-Zeile von Hand geändert (auch den automatischen Teil vorne): ab jetzt gehört sie dem Disponenten
    if (patch.infoRtw !== undefined && e.infoAuto && !patch.infoRtw.startsWith(e.infoAuto)) {
      e.infoManuell = true;
      e.infoAuto = "";
    }
    Object.assign(e, patch);
    if (patch.code !== undefined) e.codeQuelle = "dispo";
    if (e.zustand === "neu") e.zustand = "offen";
    if (patch.adresse) {
      e.bo = patch.adresse;
      if (adresseNeu) {
        this.log(e, `Adresse: ${patch.adresse.label}`);
        this.adresseKorrigiert(e, versatz > 50);
      }
    }
    if (patch.code) this.log(e, `Code: ${patch.code}`);
    if (patch.telefon) {
      this.log(e, `Rückrufnummer: ${patch.telefon}`);
      // gleiche Nummer in der Abfrage (Frage nach der Rückrufnummer)
      if (e.anruf) e.anruf.antworten.rueckrufnummer = patch.telefon;
    }
    this.emit();
  }

  /**
   * Neue Adresse: suchende und anfahrende Fahrzeuge fahren dorthin. Nicht umgelenkt werden Fahrzeuge zum Bereitstellungsraum
   * (sie fahren von dort zur neuen Adresse) und der Spieler-Hubschrauber (der Pilot fliegt selbst).
   */
  private adresseKorrigiert(e: Einsatz, melden: boolean): void {
    if (!e.adresse) return;
    // ob die neue Adresse stimmt, zeigt sich erst bei der Ankunft – ist sie wieder falsch, meldet sich die Besatzung wieder
    e.adressePruefen = false;
    for (const fz of this.einsatzFz(e)) {
      if (fz.pilot || !(fz.phase === "suche" || fz.phase === "anfahrt" || this.anfahrtRechnet.has(fz.id))) continue;
      this.position(fz, this.state.zeit);
      this.setStatus(fz, "zumBO");
      // nur eine Hausnummer weiter: ohne Funkspruch
      if (melden) {
        this.log(e, `${fz.funkrufname}: neue Adresse verstanden, fährt hin`);
        this.funk(fz.funkrufname, e.id, "Neue Adresse verstanden, fahren hin", "info");
      }
      this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
    }
  }

  /** Rückruf beim Anrufer: liefert die tatsächliche Adresse. */
  rueckruf(id: string): string | null {
    const e = this.einsatz(id);
    if (!e || e.aufnahme === "extern") return null;
    e.rueckrufGemacht = true;
    this.log(e, `Rückruf beim Anrufer: Adresse ${e.wahr.adresse}`);
    this.emit();
    return e.wahr.adresse;
  }

  /** Alarmiert Fahrzeuge. Gibt Hinweise zurück (z. B. NAH darf nicht fliegen). */
  alarmiere(id: string, fahrzeugIds: string[]): string[] {
    const e = this.einsatz(id);
    const hinweise: string[] = [];
    if (!e) return ["Einsatz nicht gefunden"];
    if (!e.adresse) return ["Bitte zuerst eine Adresse eingeben"];
    if (fahrzeugIds.length) this.abfrageProtokoll(e);
    this.bereitstellungPruefen(e, fahrzeugIds);
    // Großschaden: erste Alarmierung (SEG) fährt zum Berufungsort, alles danach in den Bereitstellungsraum
    const gs = this.gsStart(e);
    const ersteGs = !!gs && !gs.segUm;
    const gsNeu: string[] = [];
    for (const fid of fahrzeugIds) {
      const fz = this.state.fahrzeuge[fid];
      if (!fz) continue;
      if (gs && !gs.ziel[fz.id] && fz.einsatzId !== e.id) {
        const z = this.gsZielFuer(e, fz, ersteGs, gsNeu);
        if (z === "br" && !gs.br) {
          hinweise.push(`${fz.funkrufname}: zuerst den Bereitstellungsraum festlegen (Reiter Großeinsatz) – weitere Kräfte fahren in den Bereitstellungsraum`);
          continue;
        }
      }
      const abziehen = this.ktAbziehbar(fz);
      if (!this.verfuegbar(fz) && !abziehen) {
        hinweise.push(`${fz.funkrufname} ist nicht verfügbar`);
        continue;
      }
      // Flughafenambulanz fährt nur am Flughafengelände
      if (istFlughafenFz(fz) && !amFlughafen(e.adresse)) {
        hinweise.push(`${fz.funkrufname} fährt nur am Flughafengelände`);
        continue;
      }
      // über der Dienstzeit (Wechsel ausständig / Dienstende): nur vormerken – alarmiert wird erst nach dem Anfunken
      if (fz.wechselOffen && !this.ueberzeitFreigabe.has(fz.id)) {
        if (fz.ueberzeitFuer !== e.id) {
          fz.ueberzeitFuer = e.id;
          this.log(e, `${fz.funkrufname} vorgemerkt (${fz.wechselOffen === "ende" ? "Dienstende vorbei" : "Wechsel ausständig"}) – zuerst anfunken`);
        }
        hinweise.push(`${fz.funkrufname} vorgemerkt – ${fz.wechselOffen === "ende" ? "über Dienstende" : "Wechsel ausständig"}: zuerst anfunken und fragen, ob sie den Einsatz noch übernehmen`);
        continue;
      }
      const hindernis = this.flugHindernis(fz);
      if (hindernis) {
        hinweise.push(`${fz.funkrufname}: ${hindernis}`);
        this.funk(fz.funkrufname, e.id, hindernis, "warnung");
        continue;
      }
      // Vorgemerkte Krankentransporte gehen zurück in „nicht disponiert“
      if (fz.kt && !fz.kt.aktiv) this.ktPlanLoesen(fz, `${fz.funkrufname} für Notfall ${e.nummer} alarmiert`);
      // Fahrzeug fährt KT ohne Patient: wird abgezogen, die Transporte sind wieder offen
      if (abziehen) {
        this.ktPlanLoesen(fz, `${fz.funkrufname} für Notfall ${e.nummer} abgezogen`, false);
        this.funk(fz.funkrufname, e.id, "Krankentransport abgebrochen – übernehmen Notfall", "info");
      }
      fz.ueberzeitFuer = null;
      fz.standort = null;
      fz.einsatzId = e.id;
      fz.alarmiertUm = this.state.zeit;
      if (!e.fahrzeuge.includes(fz.id)) e.fahrzeuge.push(fz.id);
      // nach einem Storno wieder alarmiert: der alte Endegrund gilt nicht mehr
      delete e.endegrund?.[fz.id];
      this.endegrundHand(e, fz.id, false);
      let sek = this.ausrueckSek(fz, false);
      // NEF holt den Notarzt im Krankenhaus ab: Abholen zählt zur Ausrückzeit (Ticket 14) – erst „zum BO“, wenn der Arzt drin ist
      const umweg = this.naUmweg(fz);
      fz.naFrist = umweg ? this.state.zeit + sek * 1000 : null;
      if (umweg) sek = Math.max(10, sek - umweg.sek);
      const aufWache = fz.status === "freiWache" || (fz.status === "bereitschaft" && fz.phase !== "rueckfahrt");
      fz.quittUm = null;
      this.setStatus(fz, aufWache ? "alarmWache" : "alarmFunk");
      fz.fahrt = null;
      fz.phase = "ausruecken";
      fz.phaseEnde = this.state.zeit + sek * 1000;
      fz.alarmUm = this.state.zeit;
      this.log(e, `${fz.funkrufname} alarmiert`);
      if (gs) gsNeu.push(fz.id);
      // Fahrzeug von außerhalb der Funkgruppe: wechselt für den Einsatz auf unsere Gruppe
      const fg = this.funkgruppe();
      if (!inFunkgruppe(fg, fz.heim.lat, fz.heim.lon)) {
        this.log(e, `${fz.funkrufname} wechselt auf TETRA ${fg.id}`);
        this.funk(fz.funkrufname, e.id, `wechselt auf TETRA ${fg.id}`, "info");
      }
    }
    if (gs) this.gsAlarm(e, gsNeu, ersteGs);
    this.nefNachRtw(e);
    if (e.fahrzeuge.length > 0) e.zustand = "laufend";
    this.emit();
    return hinweise;
  }

  /**
   * Gleichzeitig alarmiert (innerhalb einer Minute): ein NEF von der Wache rückt immer nach dem RTW aus –
   * der Notarzt muss erst dazukommen. (Später: Notarzt-Abholstützpunkte je NEF.)
   */
  private nefNachRtw(e: Einsatz): void {
    const jetzt = this.state.zeit;
    const fz = e.fahrzeuge.map((id) => this.state.fahrzeuge[id]).filter((f): f is SimFahrzeug => !!f && f.phase === "ausruecken" && jetzt - (f.alarmUm ?? -1e15) <= 60_000);
    const rtwEnde = Math.max(...fz.filter((f) => f.kategorie !== "NEF" && !fliegt(f)).map((f) => f.phaseEnde ?? 0), 0);
    if (!rtwEnde) return;
    // höchstens bis zum Ende der NEF-Ausrückzeit (Ticket 14); ein NEF, das den Notarzt abholt, wartet nicht auf den RTW
    const a = this.settings.ausrueck;
    const max = (this.istTag() ? (a.nefTag ?? [30, 180]) : (a.nefNacht ?? [60, 300]))[1] * 1000;
    for (const nef of fz.filter((f) => f.kategorie === "NEF" && f.status === "alarmWache" && !f.naFrist))
      if ((nef.phaseEnde ?? 0) < rtwEnde + 20_000) nef.phaseEnde = Math.max(nef.phaseEnde ?? 0, Math.min(rtwEnde + rnd(20, 90) * 1000, (nef.alarmUm ?? jetzt) + max));
  }

  /** Tagsüber laut Einstellung (Standard 5–22 Uhr)? */
  istTag(t = this.state.zeit): boolean {
    const a = this.settings.ausrueck;
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    return a.tagVon <= a.tagBis ? h >= a.tagVon && h < a.tagBis : h >= a.tagVon || h < a.tagBis;
  }

  /**
   * Ausrückzeit in Sekunden: auf der Wache nach Tag/Nacht und Fahrzeugart (zufällig im Bereich,
   * bei schaetzung der Mittelwert), frei unterwegs wenige Sekunden, Bereitschaft + Zuschlag.
   */
  ausrueckSek(fz: SimFahrzeug, schaetzung: boolean): number {
    const a = this.settings.ausrueck;
    const z = (r: [number, number]) => (schaetzung ? (r[0] + r[1]) / 2 : rnd(r[0], r[1]));
    const wache = () => {
      const tag = this.istTag();
      if (fliegt(fz)) return z(tag ? a.nahTag : a.nahNacht);
      // NEF streut stärker als RTW/KTW
      if (fz.kategorie === "NEF") return z(tag ? (a.nefTag ?? [30, 180]) : (a.nefNacht ?? [60, 300]));
      return z(tag ? a.bodenTag : a.bodenNacht);
    };
    if (fz.status === "freiWache") return wache();
    // Bereitschaft unterwegs (NEF nach dem Zurückbringen des Notarztes): wie unterwegs
    if (fz.status === "bereitschaft" && fz.phase !== "rueckfahrt") return wache() + a.bereitschaftPlusMin * 60;
    return schaetzung ? a.unterwegs : a.unterwegs * rnd(0.7, 1.5);
  }

  /** Disponent bucht ein Krankenhaus. */
  bucheKh(id: string, hospitalId: string, grund: string): void {
    const e = this.einsatz(id);
    const h = store.get("hospitals", hospitalId);
    if (!e || !h) return;
    const traeger = e.patientWeg ? this.state.fahrzeuge[e.patientWeg] : undefined;
    if (e.patientWeg && (traeger?.einsatzId !== e.id || traeger.status === "amZO")) throw new Error("Der Patient ist schon im Krankenhaus – umbuchen geht nicht mehr");
    const anderes = e.kh?.hospitalId !== hospitalId;
    e.kh = { hospitalId, grund, durch: "dispo", zeit: this.state.zeit };
    e.zo = { lat: h.lat, lon: h.lon, label: h.name };
    e.khAnfrage = null;
    if (grund) e.verdacht ??= grund;
    this.log(e, `KH gebucht durch Leitstelle: ${h.name}${grund ? ` (${buchungName(grund)})` : ""}`);
    this.khPlatzBelegen(e);
    // schon unterwegs: umleiten (mehrere Patienten: nur, wenn die Buchung nicht für einen gilt, der noch am Einsatzort ist)
    if (anderes && (this.einPatient(e) || !this.einsatzFz(e).some((x) => this.transportfaehig(x) && ["vorOrt", "warteKH"].includes(x.phase)))) this.transportUmleiten(e, h);
    // RTW wartet schon? Dann losfahren
    this.startTransport(e);
    this.emit();
  }

  /** Wer mit dem Patienten fährt (auch die Begleitung), fährt ab jetzt in dieses Krankenhaus */
  private transportUmleiten(e: Einsatz, h: Hospital): void {
    for (const x of this.einsatzFz(e)) {
      if ((x.phase === "routing" ? x.fahrtZiel?.phase : x.phase) !== "transport") continue;
      this.position(x, this.state.zeit);
      this.fahre(x, h, "transport", this.kritisch(e));
    }
  }

  /** Fahrzeug manuell aus dem Einsatz entlassen. offen = der Einsatz bleibt offen, auch wenn es das letzte Fahrzeug war */
  entlasse(fahrzeugId: string, offen = false): void {
    const fz = this.state.fahrzeuge[fahrzeugId];
    if (!fz || !fz.einsatzId) return;
    const e = this.einsatz(fz.einsatzId);
    if (e) this.log(e, `${fz.funkrufname} durch Leitstelle freigegeben`);
    // im Krankenhaus bei der Übergabe: der Transport zählt
    if (e && fz.phase !== "uebergabe") this.endegrund(e, fz, "storno");
    this.herausnehmen(fz, offen);
    this.emit();
  }

  /** Storno/Endegrund eines Fahrzeugs (automatisch; überschreibt nichts, was der Disponent gesetzt hat) */
  protected endegrund(e: Einsatz | null | undefined, fz: SimFahrzeug, g: Endegrund): void {
    if (!e || e.gsKind || (e.gs && !e.gs.aufgehoben)) return;
    e.endegrund ??= {};
    if (e.endegrund[fz.id] && e.endegrundHand?.includes(fz.id)) return;
    if (e.endegrund[fz.id] === g) return;
    e.endegrund[fz.id] = g;
    // 1.0.2: auch automatisch gesetzte Endegründe stehen im Einsatzprotokoll
    this.log(e, `Storno/Endgrund ${fz.funkrufname}: ${ENDEGRUND_TEXT[g]}`);
  }

  /** Merken bzw. vergessen, dass der Endgrund dieses Fahrzeugs von Hand gewählt ist */
  private endegrundHand(e: Einsatz, fzId: string, an: boolean): void {
    const ohne = (e.endegrundHand ?? []).filter((x) => x !== fzId);
    if (an || e.endegrundHand) e.endegrundHand = an ? [...ohne, fzId] : ohne;
  }

  /** Disponent setzt bzw. ändert den Storno/Endegrund (leer = mit Transport) */
  endegrundSetzen(eId: string, fzId: string, g: Endegrund | null): void {
    const e = this.einsatz(eId);
    if (!e) return;
    e.endegrund ??= {};
    const vorher = e.endegrund[fzId] ?? null;
    if (g && g in ENDEGRUND_TEXT) e.endegrund[fzId] = g;
    else delete e.endegrund[fzId];
    this.endegrundHand(e, fzId, true);
    if ((e.endegrund[fzId] ?? null) === vorher) return this.emit();
    const fz = this.state.fahrzeuge[fzId];
    this.log(e, `Storno/Endgrund ${fz?.funkrufname ?? fzId}: ${g ? ENDEGRUND_TEXT[g] : "mit Transport"}`);
    this.emit();
  }

  /** Einsatz ohne Fahrzeuge schließen (z. B. Telemedizin, Fehlalarm). */
  schliesse(id: string, grund: string): void {
    const e = this.einsatz(id);
    if (!e) return;
    if (e.anruf?.status === "aktiv" || e.anruf?.status === "gehalten") this.abfrageProtokoll(e);
    this.anrufSchluss(e, "Einsatz geschlossen");
    for (const fid of e.fahrzeuge) {
      const fz = this.state.fahrzeuge[fid];
      if (fz?.einsatzId !== e.id) continue;
      if (fz.phase !== "uebergabe" && !e.endegrund?.[fz.id]) this.endegrund(e, fz, "storno");
      this.freigeben(fz);
    }
    e.zustand = "abgeschlossen";
    e.khAnfrage = null;
    e.bearbeiter = null;
    for (const u of this.partnerVon(e)) if (u.phase !== "rueckfahrt") this.partnerHeim(u);
    this.log(e, `Einsatz geschlossen: ${grund}`);
    this.emit();
  }

  /** Fahrzeuge mit Fahrzeit zum Einsatzort, sortiert. */
  async vorschlaege(id: string): Promise<Vorschlag[]> {
    const e = this.einsatz(id);
    if (!e?.adresse) return [];
    return this.vorschlaegeAn(e.adresse, this.faktor(e));
  }

  /** Fahrzeuge mit Ankunftszeit zu einem Ziel (faktor = Sondersignal-Faktor) */
  async vorschlaegeAn(ziel: LatLon, faktor: number): Promise<Vorschlag[]> {
    // Flughafenambulanz: nur für Einsätze am Flughafengelände
    const amFh = amFlughafen(ziel);
    const frei = Object.values(this.state.fahrzeuge).filter((f) => (this.verfuegbar(f) || this.ktAbziehbar(f)) && (amFh || !istFlughafenFz(f)));
    const boden = frei.filter((f) => !fliegt(f));
    const umweg = boden.map((f) => this.naUmweg(f));
    const zeiten = await travelTimes(ziel, boden.map((f, i) => umweg[i]?.start ?? { lat: f.lat, lon: f.lon }));
    const out = boden.map((fz, i) => {
      const z = zeiten[i] === null ? null : zeiten[i]! + (umweg[i]?.sek ?? 0);
      const ausr = this.ausrueckSek(fz, true);
      // KT-Fahrzeug ohne Patient: nur auf ausdrückliche Wahl (nicht in der Empfehlung)
      // von außen auf das Flughafengelände (oder hinaus): eine Minute Sicherheitskontrolle
      const kontrolle = istFlughafenFz(fz) ? 0 : kontrolleSek(fz, ziel);
      return { fz, sekunden: z === null ? null : z * (fz.ohneBlaulicht ? 1 : faktor) + ausr + kontrolle, hinweis: null as string | null, kt: !!fz.kt?.aktiv };
    });
    for (const fz of frei.filter((f) => fliegt(f))) {
      const flug = distanceM(fz, ziel) / (this.settings.nahGeschwindigkeit / 3.6) + this.ausrueckSek(fz, true) + 90;
      out.push({ fz, sekunden: flug, hinweis: this.flugHindernis(fz), kt: !!fz.kt?.aktiv });
    }
    return out.sort((a, b) => (a.sekunden ?? 1e9) - (b.sekunden ?? 1e9));
  }

  /**
   * Einsatzmittelvorschlag nach Stufe:
   * - Rettungsmittel nach Rangfolge; jeder Rang schlechter darf die Toleranz kürzer brauchen
   *   (Punktzahl = Fahrzeit + Rang × Toleranz)
   * - NFS erforderlich: RM ohne NFS bekommt + Toleranz und zusätzlich ein NEF (NAH, wenn kein NEF)
   * - Notarzt „nef“: NEF, NAH nur wenn mehr als die Toleranz schneller; „schnellster“: NEF oder NAH
   * Bereits alarmierte Fahrzeuge werden berücksichtigt.
   */
  /** ids = vorausgewählt; oben = nur oben in der Liste zeigen (z. B. EL ÖBB, selbst alarmieren) */
  empfehlung(id: string, liste: Vorschlag[]): { ids: string[]; gruende: string[]; oben?: string[]; fehlt?: string[] } {
    const e = this.einsatz(id);
    const stufe = e ? this.stufeVon(e) : undefined;
    if (!e) return { ids: [], gruende: [] };
    // Großschaden (ab 6 Betroffenen): Schnelleinsatzgruppe und Kräfte für den Bereitstellungsraum (auch ohne Code)
    const nf = e.gsKind || e.gs?.aufgehoben ? null : (e.gs?.stufe ?? nfStufe(e.anruf?.antworten));
    if (nf) return this.gsEmpfehlung(e, nf, liste);
    if (!stufe) {
      // ohne Code: nur offene Nachforderungen
      const ids: string[] = [];
      const gruende: string[] = [];
      const frei = liste.filter((v) => v.sekunden !== null && !v.hinweis && !v.kt);
      this.nachforderungEmpfehlung(e, "nef", frei, ids, gruende);
      this.bitEmpfehlung(e, frei, ids, gruende);
      return { ids, gruende };
    }
    const tol = this.settings.toleranzMin * 60;
    const ids: string[] = [];
    const oben: string[] = [];
    const gruende: string[] = [];
    const min = (s: number) => `${Math.round(s / 60)} min`;
    const nutzbar = liste.filter((v) => v.sekunden !== null && !v.hinweis && !v.kt);

    const imEinsatz = e.fahrzeuge.map((fid) => this.state.fahrzeuge[fid]).filter((f) => f && f.einsatzId === e.id);
    let rm: SimFahrzeug | undefined = imEinsatz.find((f) => this.transportfaehig(f));
    let arzt: SimFahrzeug | undefined = imEinsatz.find((f) => this.mitNotarzt(f));
    const acnFrei = nutzbar.find((v) => v.fz.rmTyp === "ACN");

    const rangListe = raenge(stufe);
    // ACN-Code: nur die ACN fährt hin – ist keine frei, wartet der Einsatz (keine zeitliche Dringlichkeit)
    if (rangListe.flat().every((t) => t === "ACN")) {
      if (imEinsatz.length) return { ids, gruende, oben };
      if (acnFrei) {
        ids.push(acnFrei.fz.id);
        gruende.push(`${acnFrei.fz.funkrufname} (ACN, ${min(acnFrei.sekunden!)}): Akutpflege zu Hause`);
      } else gruende.push("Keine ACN frei – der Einsatz wartet, bis eine frei wird");
      return { ids, gruende, oben };
    }
    if (!rm && rangListe.length) {
      // NAW (RTW-C und Notarzt in einem): steht für einen RTW-C oder einen RTW mit Notarzt; braucht es nur einen RTW,
      // kommt er erst nach dem RTW dran (Vorgabe Paul)
      const rangC = rangListe.findIndex((g) => g.includes("RTW-C"));
      const rangR = rangListe.findIndex((g) => g.includes("RTW"));
      const rangK = rangListe.findIndex((g) => g.includes("KTW"));
      const nawRang = Math.min(...[rangC, rangR, rangK].filter((x) => x >= 0));
      // nur ein RTW nötig (RTW vor RTW-C, kein Notarzt): NAW knapp hinter dem RTW
      const nawNach = stufe.notarzt === "nein" && !(rangC >= 0 && rangC === nawRang);
      let best: { v: Vorschlag; punkte: number; rang: number } | null = null;
      for (const v of nutzbar) {
        // „KTW-B“ kann in der Rangfolge eigens stehen, sonst zählt er als KTW
        const eigen = v.fz.typ?.toUpperCase();
        let r = eigen && eigen !== v.fz.rmTyp ? rangListe.findIndex((g) => g.includes(eigen)) : -1;
        if (r < 0) r = rangListe.findIndex((g) => g.includes(v.fz.rmTyp));
        if (r < 0 && v.fz.rmTyp === "NAW" && Number.isFinite(nawRang)) r = nawRang;
        if (r < 0) continue;
        let punkte = v.sekunden! + r * tol;
        if (v.fz.rmTyp === "NAW") punkte += stufe.notarzt !== "nein" ? -tol : nawNach ? tol / 2 : 0;
        // Flughafenambulanz ist schon am Gelände: ihr RTW geht vor Fahrzeugen von außen (die durch die Kontrolle müssen)
        else if (istFlughafenFz(v.fz)) punkte -= tol;
        if (stufe.nfsErforderlich && !hatNFS(v.fz.besetzung)) punkte += tol;
        // KTW-B fährt ohne Blaulicht: bei Blaulicht-Einsätzen nachrangig
        if (v.fz.ohneBlaulicht && stufe.sondersignal) punkte += tol;
        if (!best || punkte < best.punkte) best = { v, punkte, rang: r };
      }
      if (best) {
        rm = best.v.fz;
        ids.push(rm.id);
        const text = `${rm.funkrufname} (${rm.typ ?? rm.rmTyp}${rm.ohneBlaulicht && stufe.sondersignal ? ", ohne Blaulicht" : ""}, ${min(best.v.sekunden!)})`;
        gruende.push(best.rang === 0 ? `${text}: passendes Rettungsmittel` : `${text}: besser passende sind deutlich weiter weg`);
      } else {
        // Kein Primärfahrzeug: Sekundärfahrzeug, das mindestens gleichwertig ausgestattet ist
        const typen = rangListe.flat();
        // BIT und ITH nur über Nachforderung bzw. von Hand
        const erlaubt = typen.includes("RTW-C") ? ["SNAW", "SRTW"] : typen.includes("RTW") ? ["SRTW", "SNAW"] : ["SKTW", "SRTW", "SNAW"];
        const sek = nutzbar.find((v) => erlaubt.includes(v.fz.rmTyp));
        if (sek) {
          rm = sek.fz;
          ids.push(rm.id);
          gruende.push(`${rm.funkrufname} (${rm.rmTyp}, ${min(sek.sekunden!)}): kein Primärfahrzeug verfügbar – Sekundärfahrzeug`);
        } else gruende.push(`Kein passendes Rettungsmittel (${stufe.rettungsmittel}) verfügbar`);
      }
    }

    if (!arzt && rm && this.mitNotarzt(rm)) arzt = rm;
    const nfsFehlt = stufe.nfsErforderlich && rm !== undefined && !hatNFS(rm.besetzung);
    const regel = stufe.notarzt !== "nein" ? stufe.notarzt : nfsFehlt ? "nef" : "nein";
    // Kein NFS am Rettungsmittel (z. B. nur ein RS-RTW, weil der RTW-C nicht frei ist): eine freie ACN (NKV/NKI)
    // ersetzt den Notarzt, wenn sie nicht später als NEF/NAH da ist – spart Notarztmittel
    if (!arzt && regel === "nef" && stufe.notarzt === "nein" && nfsFehlt && !imEinsatz.some((f) => f.rmTyp === "ACN") && acnFrei) {
      const naSek = Math.min(...nutzbar.filter((v) => v.fz.rmTyp === "NEF" || v.fz.rmTyp === "NAH").map((v) => v.sekunden!), Number.POSITIVE_INFINITY);
      if (acnFrei.sekunden! <= naSek + tol) {
        ids.push(acnFrei.fz.id);
        gruende.push(`${acnFrei.fz.funkrufname} (ACN, ${min(acnFrei.sekunden!)}): kein NFS am Rettungsmittel – ACN (NKV/NKI) statt Notarzt`);
        arzt = acnFrei.fz;
      }
    }
    if (!arzt && regel !== "nein") {
      const wahl = this.notarztWahl(nutzbar, regel);
      if (wahl) {
        arzt = wahl.fz;
        ids.push(arzt.id);
        const grund = nfsFehlt && stufe.notarzt === "nein" ? "kein NFS am Rettungsmittel" : "Notarzt erforderlich";
        gruende.push(`${arzt.funkrufname} (${arzt.rmTyp}, ${min(wahl.sekunden!)}): ${grund}`);
      } else {
        gruende.push("Kein Notarztmittel (NEF/NAH) verfügbar");
      }
    }
    // ACN als First Responder: Notarzt-Einsatz (ALS orange/rot) und die ACN ist das nächste Fahrzeug
    if (stufe.notarzt !== "nein" && acnFrei && !ids.includes(acnFrei.fz.id) && !imEinsatz.some((f) => f.rmTyp === "ACN")) {
      const andere = [...ids.map((x) => nutzbar.find((v) => v.fz.id === x)?.sekunden ?? Number.POSITIVE_INFINITY), ...imEinsatz.map((f) => (f.phase === "vorOrt" ? 0 : (f.phaseEnde ?? Number.POSITIVE_INFINITY) - this.state.zeit) / (f.phase === "vorOrt" ? 1 : 1000))];
      if (andere.length && acnFrei.sekunden! < Math.min(...andere)) {
        ids.push(acnFrei.fz.id);
        gruende.push(`${acnFrei.fz.funkrufname} (ACN, ${min(acnFrei.sekunden!)}): First Responder – ist als Erstes beim Patienten`);
      }
    }
    // BEL bei Großeinsätzen: mehrere Rettungsmittel oder Großaufgebot (Feuerwehr/Polizei)
    if (!imEinsatz.some((f) => f.rmTyp === "BEL")) {
      const transport = imEinsatz.filter((f) => this.transportfaehig(f)).length + (rm && !imEinsatz.includes(rm) ? 1 : 0);
      const offen = (e.nachforderungen ?? []).filter((n) => !n.erledigt && n.art === "RTW").reduce((a, n) => a + n.anzahl, 0);
      const kap = e.wahr.abfrage?.kapitel ?? "";
      const gross = stufe.kategorie === "kritisch" && ist(kap, "verkehrsunfall", "eingeklemmt", "brand", "gefahrstoff", "ecall", "anforderung_ls");
      if (transport + offen >= 3 || gross) {
        const bel = nutzbar.find((v) => v.fz.rmTyp === "BEL");
        if (bel) {
          ids.push(bel.fz.id);
          gruende.push(`${bel.fz.funkrufname} (BEL, ${min(bel.sekunden!)}): Großeinsatz – Einsatzleitung vor Ort`);
        }
      }
    }
    this.nachforderungEmpfehlung(e, stufe.notarzt, nutzbar, ids, gruende);
    this.bitEmpfehlung(e, nutzbar, ids, gruende);
    // EL ÖBB bei Unfällen auf oder an Bahngleisen
    const bahnText = `${findCode(e.code ?? undefined)?.beschreibung ?? ""} ${e.wahr.abfrage?.lage ?? ""} ${e.infoRtw} ${e.infoIntern} ${e.adresse?.label ?? ""}`;
    if (/bahn|gleis|zug|schiene|öbb/i.test(bahnText) && !imEinsatz.some((f) => f.rmTyp === "EL ÖBB")) {
      // nur Hinweis – den Einsatzleiter der ÖBB schickt der Disponent selbst
      const el = nutzbar.find((v) => v.fz.rmTyp === "EL ÖBB");
      if (el) {
        oben.push(el.fz.id);
        gruende.push(`Hinweis: ${el.fz.funkrufname} (EL ÖBB, ${min(el.sekunden!)}) bei Unfall an Bahngleisen selbst dazu alarmieren`);
      }
    }
    return { ids, gruende, oben };
  }

  /** Notarztmittel nach der Regel der Stufe: der schnellste, sonst NEF (Hubschrauber nur, wenn er deutlich schneller ist) */
  private notarztWahl(nutzbar: Vorschlag[], regel: NotarztRegel): Vorschlag | undefined {
    const nef = nutzbar.find((v) => v.fz.rmTyp === "NEF");
    const nah = nutzbar.find((v) => v.fz.rmTyp === "NAH") ?? (nef ? undefined : nutzbar.find((v) => v.fz.rmTyp === "ITH"));
    if (!nef || !nah) return nef ?? nah;
    return nah.sekunden! + (regel === "schnellster" ? 0 : this.settings.toleranzMin * 60) < nef.sekunden! ? nah : nef;
  }

  /** Besatzung vor Ort hat nachgefordert (Notarzt, NEF/RTW-C, weitere Rettungsmittel): das schnellste passende vorschlagen */
  private nachforderungEmpfehlung(e: Einsatz, regel: NotarztRegel, nutzbar: Vorschlag[], ids: string[], gruende: string[]): void {
    const offen = (e.nachforderungen ?? []).filter((n) => !n.erledigt && n.art !== "BIT");
    if (!offen.length || e.gsKind) return;
    // was schon unterwegs ist, zählt nicht mehr als fehlend
    const fehlt = this.fehlendeKraefte(e);
    const typ = (v: Vorschlag, ...t: string[]) => t.includes(v.fz.rmTyp);
    for (const [art, noch, name] of [["NA", fehlt.na, "Notarzt"], ["NFS", fehlt.nfs ?? 0, "NEF oder RTW-C"], ["RTW", fehlt.rtw, "Rettungsmittel"]] as const) {
      const n = offen.find((x) => x.art === art);
      if (!n) continue;
      const passt = (f: SimFahrzeug) => (art === "RTW" ? this.transportfaehig(f) : this.mitNotarzt(f) || (art === "NFS" && f.rmTyp === "RTW-C"));
      const schon = ids.filter((id) => passt(this.state.fahrzeuge[id])).length;
      for (let i = schon; i < Math.min(n.anzahl, noch); i++) {
        const frei = nutzbar.filter((v) => !ids.includes(v.fz.id));
        const wahl =
          art === "NA" ? this.notarztWahl(frei, regel) : art === "NFS" ? frei.find((v) => typ(v, "NEF", "RTW-C")) : (frei.find((v) => typ(v, "RTW", "RTW-C", "NAW")) ?? frei.find((v) => typ(v, "SRTW", "SNAW")));
        if (!wahl) {
          gruende.push(`Nachforderung ${name}: keines frei`);
          break;
        }
        ids.push(wahl.fz.id);
        gruende.push(`${wahl.fz.funkrufname} (${wahl.fz.typ ?? wahl.fz.rmTyp}, ${Math.round(wahl.sekunden! / 60)} min): Nachforderung ${name}`);
      }
    }
  }

  /** BIT nachgefordert (Patient zu schwer für die normale Trage): BIT vorschlagen */
  private bitEmpfehlung(e: Einsatz, nutzbar: Vorschlag[], ids: string[], gruende: string[]): void {
    const imEinsatz = this.einsatzFz(e);
    if (!(e.nachforderungen ?? []).some((n) => n.art === "BIT" && !n.erledigt) || imEinsatz.some((f) => f.rmTyp === "BIT")) return;
    const bit = nutzbar.find((v) => v.fz.rmTyp === "BIT");
    if (bit) {
      ids.push(bit.fz.id);
      gruende.push(`${bit.fz.funkrufname} (BIT, ${Math.round(bit.sekunden! / 60)} min): Nachforderung Schwerlasttransport`);
    } else gruende.push("Kein BIT verfügbar – die Besatzung transportiert nach Wartezeit selbst");
  }

  // ------------------------------------------------------------------ Generator

  private planGenerator(init = false): void {
    for (const k of ["stabil", "dringend", "kritisch"] as Kategorie[]) {
      if (init || this.state.naechster[k] === 0) this.planNaechsten(k);
    }
  }

  private planNaechsten(k: Kategorie): void {
    const proStunde = this.settings.aufkommen[k];
    if (!proStunde || proStunde <= 0) {
      this.state.naechster[k] = Number.POSITIVE_INFINITY;
      return;
    }
    // Poisson-Prozess: exponentiell verteilte Abstände
    const minuten = (-Math.log(1 - Math.random()) * 60) / proStunde;
    this.state.naechster[k] = this.state.zeit + minuten * MIN;
  }

  /** Nach Änderung des Aufkommens neu planen. */
  neuPlanen(): void {
    for (const k of ["stabil", "dringend", "kritisch"] as Kategorie[]) this.planNaechsten(k);
    this.emit();
  }

  /** Notrufe, die gerade auf Annahme warten (klingelt, gehalten, verpasst) */
  private notrufeWartend(): number {
    return this.state.einsaetze.filter((e) => e.anruf && !e.fremd && e.zustand !== "abgeschlossen" && ["klingelt", "gehalten", "verpasst"].includes(e.anruf.status)).length;
  }

  private hilfeLaeuft = false;

  /** Notruf in einer bestimmten Versorgungsstufe erzeugen (Generator bzw. Spielhilfe) */
  private notrufInStufe(stufe: string | null, k?: Kategorie): void {
    // Großunfall: manchmal ein Großschadensfall (ab 6 Betroffenen, an einem passenden Ort), sonst ein normaler Einsatz
    if (stufe === "Großunfall" && Math.random() < 0.3 && !this.grossschaeden().length && GS_SZENARIEN.some((s) => s.funkgruppe === this.funkgruppe().id)) {
      void this.grossschadenAusloesen(null, true)
        .catch(() => null)
        .then((id) => {
          if (!id) void this.generiere("kritisch");
        });
      return;
    }
    if (stufe) this.stufeWunsch = stufe;
    const kat: Kategorie = k ?? (stufe && /rot|orange|großunfall/i.test(stufe) ? "kritisch" : stufe && /gelb|aufwertbar/i.test(stufe) ? "dringend" : "stabil");
    void this.generiere(kat).finally(() => {
      if (stufe && this.stufeWunsch === stufe) this.stufeWunsch = null;
    });
  }

  /** Neue Notfälle nach dem Aufkommen der aktuellen Stunde (Einstellungen → Einsatzaufkommen) */
  private runGenerator(dt: number): void {
    if (!this.settings.generatorAktiv || this.pilotTest) return;
    const t = this.state.zeit;
    const h = new Date(t).getHours();
    const vorlage = vorlageVon(this.settings);
    const vd = VORLAGEN[vorlage];
    const stufenModus = !!this.stufenZiel();
    const kurven = stufenModus ? stufenKurven(this.settings.stufenStunden, vorlage) : null;
    const anteil = FUNKGRUPPE_ANTEIL[this.funkgruppe().id] ?? 1 / 6;
    if (this.settings.rdAktiv !== false) {
      const hilfe = vd.hilfen;
      const stau = !!hilfe && this.notrufeWartend() >= hilfe.stau;
      // Notfälle: nach den Stufenkurven (ganz NÖ × Anteil der Funkgruppe) bzw. nach der Stundentabelle × Menge der Voreinstellung
      if (!stau && kurven) {
        for (const [stufe, a] of Object.entries(kurven)) {
          const rate = (a[h] ?? 0) * anteil;
          if (rate > 0 && Math.random() < (rate * dt) / 3_600_000) this.notrufInStufe(stufe);
        }
      } else if (!stau) {
        const proStunde = (this.settings.stunden?.[h]?.rd ?? 6) * vd.rd;
        const anteile = this.settings.aufkommen;
        const summe = (["stabil", "dringend", "kritisch"] as Kategorie[]).reduce((x, k) => x + Math.max(0, anteile[k] ?? 0), 0) || 1;
        for (const k of ["stabil", "dringend", "kritisch"] as Kategorie[]) {
          const rate = (proStunde * Math.max(0, anteile[k] ?? 0)) / summe;
          if (Math.random() < (rate * dt) / 3_600_000) void this.generiere(k);
        }
      }
      // Spielhilfen (Standard, Stressig): schneller Start, keine langen Pausen, ab und zu ein fordernder Einsatz
      if (hilfe && !stau && !this.hilfeLaeuft) {
        // Zeitpunkte aus der Zukunft (ältere Spielstände nach „Neue Simulation“) gelten nicht
        if (this.state.hilfe && Math.max(this.state.hilfe.letzterNotruf, this.state.hilfe.letzterFordernd) > t) this.state.hilfe = undefined;
        this.state.hilfe ??= { letzterNotruf: hilfe.start ? t - (hilfe.pauseMin - 1 - Math.random()) * MIN : t, letzterFordernd: t };
        const hz = this.state.hilfe;
        const fordernd = t - hz.letzterFordernd > hilfe.forderndMin * MIN;
        if (fordernd || t - hz.letzterNotruf > hilfe.pauseMin * MIN) {
          this.hilfeLaeuft = true;
          hz.letzterNotruf = t;
          let stufe: string | null = null;
          if (fordernd) {
            hz.letzterFordernd = t;
            stufe = kurven ? (Math.random() < (kurven["ALS rot"]?.[h] ?? 0) / ((kurven["ALS rot"]?.[h] ?? 0) + (kurven["ALS orange"]?.[h] ?? 1)) ? "ALS rot" : "ALS orange") : null;
          } else if (kurven) {
            const w = Object.entries(kurven).map(([k, a]) => [k, a[h] ?? 0] as const);
            let r = Math.random() * w.reduce((x, [, v]) => x + v, 0);
            stufe = w.find(([, v]) => (r -= v) <= 0)?.[0] ?? null;
          }
          if (stufe) this.stufeWunsch = stufe;
          void this.generiere(fordernd ? "kritisch" : undefined).finally(() => {
            this.hilfeLaeuft = false;
            if (stufe && this.stufeWunsch === stufe) this.stufeWunsch = null;
          });
        }
      }
      // Flughafen Wien (selten): angekündigter Notfall an Bord, Notfall an Bord am Gate, Arbeitsunfall beim Personal
      if (inFunkgruppe(this.funkgruppe(), NOTFALL_STAND.lat, NOTFALL_STAND.lon)) {
        for (const [art, proTag] of FLUGHAFEN_PRO_TAG) if (Math.random() < (proTag * vd.rd * dt) / 86_400_000) void this.generiereFlughafen(art);
      }
      // Work in Progress: Einsätze in Nachbarzonen
      if (this.settings.fremdzoneAktiv && Math.random() < ((this.settings.fremdzoneProStunde ?? 1) * dt) / 3_600_000) void this.generiereFremd();
    }
    // ACN: Akutpflege zu Hause, je Standort (dessen ACN gerade Dienst hat) laut ACN-Kurve × Voreinstellung
    const acnRate = this.settings.acnAktiv === false ? 0 : acnKurve(this.settings)[h] * vd.acn;
    if (acnRate > 0) {
      const g = this.funkgruppe();
      const standorte = new Set(Object.values(this.state.fahrzeuge).filter((f) => f.rmTyp === "ACN" && !f.ausserDienst && inFunkgruppe(g, f.heim.lat, f.heim.lon)).map((f) => f.stationId));
      for (const st of standorte) if (Math.random() < (acnRate * dt) / 3_600_000) void this.generiereAcn(st);
    }
  }

  private stumm = 0;
  private fremdLaeuft = false;

  /**
   * ACN-Einsatz (Akutpflege zu Hause): kommt über die Gesundheitshotline schon mit ACN-Code herein,
   * Adresse im Umkreis des ACN-Standorts, meist ältere Patienten. Keine zeitliche Dringlichkeit.
   */
  async generiereAcn(stationId?: string): Promise<Einsatz | null> {
    if (!hasCodes()) return null;
    const g = this.funkgruppe();
    const acns = Object.values(this.state.fahrzeuge).filter((f) => f.rmTyp === "ACN" && inFunkgruppe(g, f.heim.lat, f.heim.lon) && (!stationId || f.stationId === stationId));
    if (!acns.length) return null;
    const nr = this.spielNr;
    const basis = pick(acns).heim;
    let adr: Awaited<ReturnType<typeof randomAddresses>>[number] | null = null;
    for (let i = 0; i < 6 && !adr; i++) {
      const p = versetzt(basis.lat, basis.lon, rnd(300, 15000), rnd(0, 360));
      const d = 0.01;
      const hits = (await randomAddresses([p.lon - d, p.lat - d, p.lon + d, p.lat + d], 6)).filter((h) => !h.place && inFunkgruppe(g, h.lat, h.lon));
      adr = hits[0] ?? null;
    }
    if (!adr || nr !== this.spielNr) return null;
    const gew: [string, number][] = [["ACN-O1", 25], ["ACN-O3", 20], ["ACN-O2", 12], ["ACN-O4", 12], ["ACN-O7", 10], ["ACN-O5", 8], ["ACN-O8", 7], ["ACN-O6", 6]];
    let r = Math.random() * gew.reduce((a, [, w]) => a + w, 0);
    let wahl = gew[0][0];
    for (const [c, w] of gew) if ((r -= w) <= 0) {
      wahl = c;
      break;
    }
    const code = findCode(wahl) ?? ACN_CODES.find((c) => c.code === wahl)!;
    const alter = Math.round(Math.random() < 0.7 ? rnd(75, 96) : rnd(55, 75));
    const w = Math.random() < 0.6;
    const label = adr.label;
    const e = this.erstelleEinsatz({
      lat: adr.lat,
      lon: adr.lon,
      adresse: label,
      code,
      meldung: `Gesundheitshotline: ${code.beschreibung}. ${w ? "Patientin" : "Patient"} ca. ${jahreWort(alter)}, zu Hause. Keine zeitliche Dringlichkeit.`,
      patientAlter: alter,
      transport: false,
    });
    e.adresse = { lat: adr.lat, lon: adr.lon, label };
    e.bo = e.adresse;
    e.code = code.code;
    e.codeQuelle = "abfrage";
    this.log(e, `Von der Gesundheitshotline übernommen (${code.code})`);
    this.emit();
    return e;
  }

  /**
   * Einsatz in einer Nachbarzone (Work in Progress): der Kollege dort legt ihn mit dem planmäßigen Code an und
   * disponiert nach dem Vorschlag. Angezeigt wird er nur, wenn eigene Fahrzeuge hinfahren – was die Nachbarzone
   * schneller selbst schafft (dort sind noch kaum Fahrzeuge hinterlegt: simuliert), fährt nicht.
   * Nur normale Einsätze mit einem Patienten, meist mit Notarzt (NEF).
   */
  async generiereFremd(): Promise<Einsatz | null> {
    if (this.fremdLaeuft || !hasCodes()) return null;
    this.fremdLaeuft = true;
    const nr = this.spielNr;
    try {
      const g = this.funkgruppe();
      // Ausgangspunkt: ein freies eigenes Fahrzeug (meist NEF) – der Einsatz liegt ein Stück außerhalb der Zone
      const eigene = Object.values(this.state.fahrzeuge).filter((f) => this.verfuegbar(f) && inFunkgruppe(g, f.heim.lat, f.heim.lon));
      const nefs = eigene.filter((f) => f.rmTyp === "NEF");
      const rms = eigene.filter((f) => this.transportfaehig(f));
      let adr: Awaited<ReturnType<typeof randomAddresses>>[number] | null = null;
      let zone: Funkgruppe | undefined;
      for (let i = 0; i < 8 && !adr; i++) {
        const basis = Math.random() < 0.8 && nefs.length ? pick(nefs) : rms.length ? pick(rms) : null;
        if (!basis) return null;
        const p = versetzt(basis.heim.lat, basis.heim.lon, rnd(5000, 16000), rnd(0, 360));
        const d = 0.02;
        const hits = await randomAddresses([p.lon - d, p.lat - d, p.lon + d, p.lat + d], 8);
        for (const h of hits) {
          if (h.place || inFunkgruppe(g, h.lat, h.lon)) continue;
          zone = FUNKGRUPPEN.find((x) => x.id !== g.id && inFunkgruppe(x, h.lat, h.lon));
          if (zone) {
            adr = h;
            break;
          }
        }
      }
      if (!adr || !zone) return null;
      // nicht in der Gegend eines Notrufs, der gerade läutet oder abgefragt wird
      if (this.state.einsaetze.some((x) => x.anruf && ["klingelt", "aktiv", "gehalten"].includes(x.anruf.status) && distanceM(x.wahr, adr!) < 15_000)) return null;
      const code = this.fremdCode();
      if (!code) return null;
      const stufe = this.stufeDef(code.stufe);
      const liste = await this.vorschlaegeAn(adr, stufe?.sondersignal ? this.settings.sondersignalFaktor : 1);
      if (nr !== this.spielNr) return null;
      // Kräfte der Nachbarzone (simuliert): wer langsamer wäre, fährt nicht
      const grenzeRm = rnd(8, 15) * 60;
      const grenzeNa = rnd(12, 22) * 60;
      const gefiltert = liste.filter((v) => {
        if (v.sekunden === null || v.hinweis || v.kt) return false;
        if (this.transportfaehig(v.fz)) {
          // KTW nur, wenn die Stufe ohnehin zuerst einen KTW will
          if (v.fz.rmTyp === "KTW" && !(stufe ? (raenge(stufe)[0] ?? []) : []).some((t) => t.startsWith("KTW"))) return false;
          return v.sekunden <= grenzeRm;
        }
        if (v.fz.rmTyp === "NEF" || fliegt(v.fz)) return v.sekunden <= grenzeNa;
        return false;
      });
      const label = adr.label;
      this.stumm++;
      let e: Einsatz;
      try {
        e = this.erstelleEinsatz({ lat: adr.lat, lon: adr.lon, adresse: label, code, meldung: `${code.beschreibung}. Einsatz der Zone ${zone.id}.` });
      } finally {
        this.stumm--;
      }
      e.fremd = { zone: zone.id };
      e.adresse = { lat: adr.lat, lon: adr.lon, label };
      e.bo = e.adresse;
      e.code = code.code;
      e.codeQuelle = "dispo";
      e.zustand = "offen";
      e.wahr.rtwBuchtSelbst = true;
      // Partner (Feuerwehr, Polizei …) hat die Nachbarzone selbst alarmiert
      for (const x of this.partnerFehlt(e)) {
        (e.partner ??= {})[x.art] = this.state.zeit;
        (e.partnerDa ??= {})[x.art] = this.state.zeit;
      }
      e.boSicher = this.state.zeit;
      const { ids } = this.empfehlung(e.id, gefiltert);
      const meine = ids.filter((id) => {
        const f = this.state.fahrzeuge[id];
        return f && inFunkgruppe(g, f.heim.lat, f.heim.lon);
      });
      if (!meine.length) {
        this.state.einsaetze = this.state.einsaetze.filter((x) => x.id !== e.id);
        this.state.zaehler--;
        return null;
      }
      if (!ids.some((id) => this.state.fahrzeuge[id] && this.transportfaehig(this.state.fahrzeuge[id]))) e.fremd.rtwText = `Rettungswagen der Zone ${zone.id}`;
      e.zusatz = `Einsatz der Zone ${zone.id} – angelegt und disponiert vom Kollegen dort${e.fremd.rtwText ? `; ${e.fremd.rtwText} fährt mit` : ""}`;
      this.log(e, `Zone ${zone.id}: Einsatz angelegt (${code.code}), alarmiert ${ids.map((id) => this.state.fahrzeuge[id]?.funkrufname).join(", ")}`);
      this.alarmiere(e.id, ids);
      this.emit();
      return e;
    } finally {
      this.fremdLaeuft = false;
    }
  }

  /** Planmäßiger Code für einen Nachbarzonen-Einsatz: meist mit Notarzt, keine Großlagen, ein Patient */
  private fremdCode(): Einsatzcode | null {
    const codes = allCodes().filter((c) => {
      const st = this.stufeDef(c.stufe);
      if (!st || !st.rettungsmittel) return false;
      if (/Großunfall|Großschaden|Massen|MANV|mehrere|Mehrere|Alpin|Lawine/i.test(`${c.stufe} ${c.beschreibung}`)) return false;
      return !/Aufwertung|aufgewertet/i.test(c.beschreibung);
    });
    const na = codes.filter((c) => this.stufeDef(c.stufe)?.notarzt === "nef");
    const schnell = codes.filter((c) => this.stufeDef(c.stufe)?.notarzt === "schnellster");
    const sonst = codes.filter((c) => this.stufeDef(c.stufe)?.notarzt === "nein");
    const r = Math.random();
    const pool = r < 0.65 && na.length ? na : r < 0.85 && schnell.length ? schnell : sonst.length ? sonst : codes;
    return pool.length ? pick(pool) : null;
  }

  /** Erzeugt sofort einen Einsatz (Kategorie zufällig, wenn nicht angegeben). */
  async generiere(k?: Kategorie): Promise<Einsatz | null> {
    const s = this.settings;
    const nr = this.spielNr;
    await stellenLaden();
    if (!hasCodes() || nr !== this.spielNr) return null;
    const schema = s.anrufe ? store.schema : null;
    if (s.generatorQuelle === "vorlagen" && !this.fallWunsch) {
      // Vorlagen, deren Code es (mit der geladenen Codeliste) nicht gibt, kommen nicht
      const vorlagen = store.list("templates").filter((v) => findCode(v.code));
      if (vorlagen.length) {
        const v = pick(vorlagen);
        const code = findCode(v.code)!;
        const fall = schema ? this.fallFuerCode(schema, code.code, v.patientAlter, geschlechtAus(v.meldung)) : null;
        return this.erstelleEinsatz({
          lat: v.lat,
          lon: v.lon,
          adresse: v.adresse || "Adresse lt. Vorlage",
          code,
          meldung: v.meldung,
          patientAlter: typeof fall?.antworten.alter === "number" ? fall.antworten.alter : v.patientAlter,
          transport: v.transport,
          fall,
          vorlageObj: fall ? this.geschichteAusVorlage(v, fall) : undefined,
        });
      }
    }
    const kat: Kategorie = k ?? pick(["stabil", "dringend", "dringend", "kritisch"] as Kategorie[]);
    const passt = (stufe: string) => {
      const st = this.stufeDef(stufe);
      return !!st && st.kategorie === kat && raenge(st).length > 0;
    };
    let code: Einsatzcode | undefined;
    let fall: Fall | null = null;
    // Fallkatalog: der Fall (die Wahrheit) zuerst, alles andere wird daraus abgeleitet
    const katalogModus = this.fallWunsch ? "nur" : (s.fallKatalog ?? "nur");
    if (schema && katalogModus !== "aus" && (katalogModus === "nur" || Math.random() < 0.6)) {
      const kf = this.fallAusKatalog(schema);
      if (kf) {
        code = kf.code;
        fall = kf.fall;
      }
    }
    // Gewünschter Fall ist nicht spielbar: kein fremder Notruf an seiner Stelle
    if (this.fallWunsch && !fall) return null;
    if (schema && !fall) {
      // Fall aus dem Abfrageschema ziehen: Antworten und Code passen garantiert zusammen
      const temp = this.temperatur();
      const lage = lageVon(this.state.wetter.lage);
      const wetter = this.settings.wetterAktiv;
      const glatt = lage === "eisregen" || (temp < 1 && ["schnee", "regen", "nebel"].includes(lageArt(lage)));
      const ctx = { jahreszeit: jahreszeitVon(this.state.zeit, this.wetterOpt()), stunde: new Date(this.state.zeit).getHours(), temp: wetter ? temp : 15, glatt: wetter && glatt };
      for (let i = 0; i < 400 && !fall; i++) {
        const kap = kapitelZiehen(schema, wetter ? (kp) => wetterFaktor(kp, temp, lage, this.state.wetter.wind ?? 0) : undefined, vorlageVon(this.settings));
        // Fallgeschichte zuerst: sie legt Ort, Hergang und die wichtigsten Antworten fest
        const vorlage = vorlageWaehlen(SZENARIEN, thema(kap, schema), ctx, Math.random);
        // nicht dieselbe Fallgeschichte wie in den letzten Einsätzen (Ticket 15)
        if (vorlage && i < 300 && this.letzteFaelle.includes(vorlage.id)) continue;
        // Ort zuerst: manche Antworten hängen vom Ort ab (außerorts schneller als im Ort)
        const vFest = vorlage ? vorlageFest(vorlage, Math.random) : {};
        const vOrt = vorlage ? this.ortArtWaehlen(vorlage, typeof vFest.alter === "number" ? vFest.alter : null, vorlage.thema) : undefined;
        if (vorlage) ortRegeln(vOrt, vorlage.thema, vFest, new Set(Object.keys(vorlage.fest ?? {})));
        const fest = vorlage ? this.anpassen(schema, merkmaleInSchema(schema, vFest)) : { antworten: {}, roh: {} };
        let f = fallZiehen(schema, kap, Math.random, 0.04, fest.antworten);
        // fremdes Codesystem: zusammengesetzte Fragen aus den gewürfelten Merkmalen berechnen
        if (f && !store.uebersetzung.kompatibel) {
          const korr = this.anpassen(schema, Object.fromEntries(Object.entries(f.antworten).filter(([k]) => !istZusammengesetzt(schema, k))));
          const erg = bestimmeCode(schema, kap, korr.antworten);
          if (erg) f = { antworten: erg.antworten, ergebnis: erg };
        }
        const c = f ? findCode(f.ergebnis.code) : undefined;
        const name = `${c?.beschreibung ?? ""} ${c ? (schema.codes[c.code]?.name ?? "") : ""}`;
        if (
          f &&
          c &&
          !codeGesperrt(schema, c.code) &&
          passt(c.stufe) &&
          plausibel(f.ergebnis.pfad[0], f.antworten, name) &&
          (!wetter || passtZumWetter(f.ergebnis.pfad[0], f.antworten, name, temp, lage)) &&
          // Wasserrettung gibt es nur an manchen Gewässern: Person im Wasser nur, wo eine Ortsstelle ist
          (!partnerNoetig(f.ergebnis.pfad[0], f.antworten, name).some((x) => x.art === "wasser") || this.partnerStationenImGebiet("wasser").length > 0)
        ) {
          code = c;
          fall = { kapitel: f.ergebnis.pfad[0], antworten: f.antworten, code: c.code, ...(Object.keys(fest.roh).length ? { roh: fest.roh } : {}) };
          if (vorlage) {
            this.fallMerken(vorlage.id, vorlage.thema);
            fall.vorlage = vorlage.id;
            fall.ortArt = vOrt ?? this.ortArtWaehlen(vorlage, typeof f.antworten.alter === "number" ? f.antworten.alter : null, thema(f.ergebnis.pfad[0]));
          }
        }
      }
    }
    if (!code) {
      const temp = this.temperatur();
      const lage = lageVon(this.state.wetter.lage);
      const codes = allCodes().filter(
        (c) => passt(c.stufe) && !/Aufwertung/i.test(c.beschreibung) && (!s.wetterAktiv || passtZumWetter("", {}, c.beschreibung, temp, lage)),
      );
      if (codes.length === 0) return null;
      code = pick(codes);
    }
    // Person im Wasser: in der Nähe einer Wasserrettung (die liegen dort, wo so etwas passiert)
    const cname = `${code.beschreibung} ${schema?.codes[code.code]?.name ?? ""}`;
    const imWasser = !!fall && partnerNoetig(fall.kapitel, fall.antworten, cname).some((x) => x.art === "wasser");
    const vKat = fall?.vorlage ? (fallVorlage(fall.vorlage) ?? SZENARIEN.find((v) => v.id === fall!.vorlage))?.kategorien : undefined;
    // Person im offenen Gewässer: an einem echten See/Hafen in Reichweite einer Wasserrettung, sonst irgendwo in deren Nähe
    const wStationen = imWasser ? this.partnerStationenImGebiet("wasser") : [];
    const wasserPoi =
      imWasser && fall
        ? await this.poiAdresse("wasser", null, thema(fall.kapitel), vKat?.length ? vKat : ["badesee", "hafen"], (o) => wStationen.some((st) => distanceM(st, o) < 15000))
        : null;
    if (fall && wasserPoi?.kat) fall.ortKat = wasserPoi.kat;
    const wasserAdr = imWasser ? (wasserPoi ?? (await this.adresseNahe(pick(wStationen), 5000))) : null;
    // Anforderung durch Arzt/Pflege: meist aus einem echten Pflegeheim im Gebiet (die Adresse muss dazu passen)
    if (fall && !fall.ortArt && ist(fall.kapitel, "anforderung_arzt") && String(fall.antworten.anforderer ?? "normal") === "normal" && this.poisFuer("pflegeheim", null).length && Math.random() < 0.6)
      fall.ortArt = "pflegeheim";
    // passender echter Ort (Pflegeheim, Schule, Bahnhof …), wenn es einen im Gebiet gibt
    const vAuchZu = !!(fall?.vorlage && (fallVorlage(fall.vorlage) ?? SZENARIEN.find((v) => v.id === fall!.vorlage))?.auchGeschlossen);
    const poiAdr = !wasserAdr && fall?.ortArt ? await this.poiAdresse(fall.ortArt, typeof fall.antworten.alter === "number" ? fall.antworten.alter : null, thema(fall.kapitel), vKat, undefined, vAuchZu) : null;
    if (fall && poiAdr?.kat) fall.ortKat = poiAdr.kat;
    // Ort hat gerade zu (nur bei Fällen, die das erlauben): es passiert draußen davor
    if (fall && vAuchZu && (poiAdr?.geschlossen || (!poiAdr && fall.ortArt && !ortArtOffen(fall.ortArt, this.state.zeit)))) fall.geschlossen = true;
    let adr = wasserAdr ?? poiAdr ?? (await this.adresseImGebiet());
    if (!adr || nr !== this.spielNr) return null;
    // Einsatzstelle ohne Hausnummer (Autobahn-Kilometer, Landstraße, Wald, Berg …): genau dort, der Anrufer beschreibt sie
    const stelleOhne = (adr as { stelle?: Einsatzstelle }).stelle;
    if (fall && stelleOhne && adr.number === "" && !adr.postcode) {
      const b = adr.label;
      // Autobahn und Landstraße findet der Disponent über die Suche („A1 85“, „B37 Gföhl“), sonst braucht es die Ortung
      const findbar = stelleOhne.typ === "autobahn" || stelleOhne.typ === "landstrasse";
      const e = this.erstelleEinsatz({
        lat: adr.lat,
        lon: adr.lon,
        adresse: findbar ? b.replace(/^auf der /, "") : `Koordinate ${adr.lat.toFixed(5)}, ${adr.lon.toFixed(5)} (${b})`,
        code,
        gemeldeteAdresse: b,
        gemeinde: stelleOhne.ort || undefined,
        fall,
        patientAlter: typeof fall.antworten.alter === "number" ? fall.antworten.alter : null,
      });
      if (e.wahr.abfrage && !findbar) e.wahr.abfrage.ortUnbekannt = true;
      return e;
    }
    let gemeldet = adr.label;
    // Manche Anrufer nennen eine falsche Adresse (andere Hausnummer derselben Straße) – die Rufhilfe kennt sie genau
    // – nie mehrere kurz hintereinander, im Schnitt so oft wie eingestellt (falscheAdresse.ts)
    if (fall?.antworten.anrufer !== "rufhilfe" && falscheAdresseZiehen(s.falscheAdresseProzent, this.seitFalscherAdresse)) {
      const andere = (await searchAddress(`${adr.street} ${adr.city}`, 40)).filter(
        (h) => !h.place && distanceM(h, adr!) > s.verortungRadius * 1.5,
      );
      if (nr !== this.spielNr) return null;
      if (andere.length) gemeldet = pick(andere).label;
    }
    this.seitFalscherAdresse = gemeldet !== adr.label ? 0 : this.seitFalscherAdresse + 1;
    const alter = typeof fall?.antworten.alter === "number" ? fall.antworten.alter : null;
    // Notruf aus der Natur: Anrufer weiß nicht genau, wo er ist (Ortung nötig)
    const vorlage = fall?.vorlage ? (fallVorlage(fall.vorlage) ?? SZENARIEN.find((v) => v.id === fall!.vorlage)) : undefined;
    let draussen: string | null = null;
    if (vorlage) {
      // Geschichte im Freien (Wald, Feldweg, Landstraße): Ort nur grob bekannt
      if (vorlage.wo?.length && (fall!.ortArt === "natur" || (fall!.ortArt === "strasse" && Math.random() < 0.5))) {
        // Verirrt in der Natur (Bergrettung nötig): meist dort, wo es eine Bergrettung gibt
        if (fall!.ortArt === "natur") {
          const berg = this.partnerStationenImGebiet("berg");
          const nah = berg.some((b) => distanceM(b, adr!) < 15000);
          if (!nah && berg.length && Math.random() < 0.7) adr = (await this.adresseNahe(pick(berg), 8000)) ?? adr;
          else if (!nah && !berg.length && Math.random() < 0.5) {
            // keine Bergrettung im Gebiet: der Anrufer weiß meist, wo er ist
            return this.erstelleEinsatz({ lat: adr.lat, lon: adr.lon, adresse: adr.label, code, gemeldeteAdresse: gemeldet, fall, patientAlter: alter });
          }
        }
        if (nr !== this.spielNr) return null;
        draussen = fuellen(pick(vorlage.wo), { w: fall!.antworten.geschlecht === "w", bezug: "", ort: adr.city || gemeindeVon(adr.label), name: "" }, Math.random);
      }
    } else if (fall) draussen = ortUnbekanntBeschreibung(fall.kapitel, adr.city || adr.label);
    if (fall && draussen) {
      const p = versetzt(adr.lat, adr.lon, rnd(400, 1800), rnd(0, 360));
      const e = this.erstelleEinsatz({ lat: p.lat, lon: p.lon, adresse: `Koordinate ${p.lat.toFixed(5)}, ${p.lon.toFixed(5)} (${draussen})`, code, gemeldeteAdresse: draussen, gemeinde: adr.city || gemeindeVon(adr.label), fall, patientAlter: alter });
      if (e.wahr.abfrage) e.wahr.abfrage.ortUnbekannt = true;
      return e;
    }
    return this.erstelleEinsatz({ lat: adr.lat, lon: adr.lon, adresse: adr.label, code, gemeldeteAdresse: gemeldet, fall, patientAlter: alter });
  }

  // ------------------------------------------------------------------ Flughafen Wien

  /**
   * Notfall am Flughafen, bei dem die Flughafen-Leitstelle anruft (Vorgabe Paul):
   * - landung: angekündigter Notfall an Bord – Landung in 10–25 Minuten, Fahrzeuge warten am Warteort
   * - flugzeug: Notfall an Bord eines gelandeten Flugzeugs (Gate oder Außenposition)
   * - personal: Arbeitsunfall bzw. Notfall beim Personal (Hangar, Vorfeld, Fracht, Gepäcksortierung)
   * Die Leitstelle ist nicht beim Patienten: sie kennt nur Krankheitsbild, Bewusstsein, Alter und Geschlecht.
   */
  async generiereFlughafen(art: FlughafenArt = pick(["landung", "flugzeug", "personal"] as FlughafenArt[]), landungInMin?: number): Promise<Einsatz | null> {
    const schema = this.settings.anrufe ? store.schema : null;
    if (!schema || !hasCodes()) return null;
    const kats: Record<FlughafenArt, string[]> = {
      landung: ["flughafen_notlandung"],
      flugzeug: ["flughafen_flugzeug_gate", "flughafen_flugzeug_vorfeld"],
      personal: ["flughafen_hangar", "flughafen_vorfeld", "flughafen_cargo", "flughafen_gepaecksortierung"],
    };
    const pois = store.list("pois").filter((p) => poiKategorien(p).some((k) => kats[art].includes(k)));
    if (!pois.length) return null;
    const poi = pick(pois);
    const ortKat = poiKategorien(poi).find((k) => kats[art].includes(k))!;
    const themen = ortKategorie(ortKat)?.themen ?? ["bewusstlos"];
    let fall: Fall | null = null;
    let code: Einsatzcode | undefined;
    for (let i = 0; i < 300 && !fall; i++) {
      const th = pick(themen);
      const kap = kapitelFuerThema(th, schema);
      if (!kap) continue;
      const f = fallZiehen(schema, kap, Math.random, 0.04);
      const c = f ? findCode(f.ergebnis.code) : undefined;
      if (!f || !c || codeGesperrt(schema, c.code)) continue;
      const st = this.stufeDef(c.stufe);
      const alter = typeof f.antworten.alter === "number" ? f.antworten.alter : null;
      // angekündigte Landung nur bei echten Notfällen; Personal ist erwachsen; an Bord eher keine Kleinkinder allein
      if (art === "landung" && !(st && (st.kategorie === "kritisch" || st.notarzt !== "nein" || ist(kap, "schwangerschaft")))) continue;
      if (art === "personal" && (alter === null || alter < 18 || alter > 65)) continue;
      if (ist(kap, "schwangerschaft") && f.antworten.geschlecht === "m") continue;
      code = c;
      fall = { kapitel: f.ergebnis.pfad[0], antworten: f.antworten, code: c.code, ortKat };
    }
    if (!fall || !code) return null;
    const flug = art === "landung" ? flugPlanen(this.state.zeit + (landungInMin ?? rnd(10, 25)) * MIN) : null;
    const flugNr = flug?.nummer ?? flugPlanen(this.state.zeit).nummer;
    const { meldung, bekannt, unbekannt } = flughafenMeldung(art, poi.name, fall, flug, flugNr, thema(fall.kapitel));
    const alter = typeof fall.antworten.alter === "number" ? fall.antworten.alter : null;
    const e = this.erstelleEinsatz({ lat: poi.lat, lon: poi.lon, adresse: `${poi.name}, Flughafen Wien, 1300 Schwechat`, code, fall, patientAlter: alter, gemeldeteAdresse: `${poi.name}, Flughafen Wien` });
    if (e.wahr.abfrage) e.wahr.abfrage.anrufer = flughafenAnrufer(meldung, bekannt, unbekannt);
    e.flughafen = { art, ortKat, flug };
    if (flug) {
      e.br = { lat: WARTEORT.lat, lon: WARTEORT.lon, label: WARTEORT.label };
      this.log(e, `Angekündigter Notfall an Bord von Flug ${flug.nummer} aus ${flug.von} – Landung um ${hhmm(flug.landung)} auf Piste ${flug.piste}, Fahrzeuge zum ${WARTEORT.label}`);
    }
    this.emit();
    return e;
  }

  /** Flugzeug steht an der Abstellposition: wartende Fahrzeuge fahren hin */
  private flugTick(t: number): void {
    for (const e of this.state.einsaetze) {
      const flug = e.flughafen?.flug;
      if (!flug || e.boSicher || t < flug.amStand || e.zustand === "abgeschlossen") continue;
      e.boSicher = t;
      this.log(e, `Flug ${flug.nummer} steht an der Abstellposition – Patient kann übernommen werden`);
      this.funk("Flughafen-Leitstelle", e.id, `${e.nummer}: Flug ${flug.nummer} steht an der Abstellposition, Zufahrt frei`, "warnung");
      for (const fz of this.einsatzFz(e)) if ((fz.phase === "wartetBR" || fz.phase === "bereitstellung") && e.adresse) this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
    }
  }

  /** Nächster Einsatz kommt aus diesem Fall (für Tests und den Fall-Editor) */
  private fallWunsch: { id: string; variante?: string; probe?: boolean } | null = null;
  /** Probe für den Fall-Editor: Einsatz mit Anrufer und Fallgeschichte bauen, ohne ihn ins Spiel zu nehmen */
  async probeFall(id: string, variante?: string): Promise<Einsatz | null> {
    this.fallWunsch = { id, variante, probe: true };
    try {
      return await this.generiere();
    } finally {
      this.fallWunsch = null;
    }
  }

  async generiereFall(id: string, variante?: string): Promise<Einsatz | null> {
    this.fallWunsch = { id, variante };
    try {
      return await this.generiere();
    } finally {
      this.fallWunsch = null;
    }
  }

  /** Fall aus dem Katalog ziehen: Variante, Antworten (Wahrheit), Kapitel und der Code, der dazu passt */
  private fallAusKatalog(schema: Schema): { fall: Fall; code: Einsatzcode } | null {
    const temp = this.temperatur();
    const lage = lageVon(this.state.wetter.lage);
    const wetter = this.settings.wetterAktiv;
    const glatt = lage === "eisregen" || (temp < 1 && ["schnee", "regen", "nebel"].includes(lageArt(lage)));
    const ctx = { jahreszeit: jahreszeitVon(this.state.zeit, this.wetterOpt()), stunde: new Date(this.state.zeit).getHours(), temp: wetter ? temp : 15, glatt: wetter && glatt };
    const stufenZiel = this.stufenZiel();
    for (let i = 0; i < 12; i++) {
      const wunsch = this.fallWunsch;
      // ohne Wunsch: zuerst die Versorgungsstufe (bzw. Schwere) nach der Verteilung in den Einstellungen, dann Fall und Variante
      let zielStufe: string | null = null;
      const nachStufe = !wunsch && stufenZiel ? this.nachStufeZiehen(ctx, schema, stufenZiel, this.stufeWunsch) : null;
      if (nachStufe) zielStufe = nachStufe.stufe;
      const gezogen = wunsch ? null : (nachStufe ?? fallUndVariante(ctx, this.settings.schwere ?? { harmlos: 35, mittel: 50, kritisch: 15 }, this.settings.komplikationen ?? "normal", Math.random, this.letzteFaelleSet(), vorlageVon(this.settings)));
      const f = wunsch ? fallVorlage(wunsch.id) : (gezogen?.f ?? null);
      if (!f) return null;
      // Rufhilfe mit externer Annahme: rein versehentliche Alarme klärt sie selbst – die kommen nicht
      if (!wunsch && f.gruppe === "rufhilfe" && !f.extern?.length && this.rufhilfeExtern()) continue;
      const kap = kapitelFuerThema(f.thema, schema);
      if (!kap) continue;
      const v = gezogen?.v ?? (wunsch?.variante ? fallVariante(f, wunsch.variante) : undefined) ?? varianteWaehlen(f, this.settings.komplikationen ?? "normal", Math.random);
      const a: Antworten = { ...vorlageFest(f, Math.random), ...(v.fest ?? {}) };
      altersPlausibel({ alter: f.alter, fest: { ...(f.fest ?? {}), ...(v.fest ?? {}) }, anrufer: f.anrufer }, a, Math.random);
      grundAntworten(f, v, a);
      // erst der Ort, dann die Antworten, die vom Ort abhängen (außerorts schneller als im Ort), dann der Code
      const ortArt = this.ortArtWaehlen(f, typeof a.alter === "number" ? a.alter : null, f.thema);
      // Rufhilfe: Schlüsselsafe (Nummer und Ort) – kommt ins Band und ist die richtige Antwort
      if (a.anrufer === "rufhilfe") rufhilfeSafe(a, ortArt === "wohnung", Math.random);
      ortRegeln(ortArt, f.thema, a, new Set([...Object.keys(f.fest ?? {}), ...Object.keys(v.fest ?? {})]));
      sichtUnbekannt(schema, kap, f.ohneSicht, a);
      const { antworten, roh } = this.anpassen(schema, merkmaleInSchema(schema, a));
      const erg = bestimmeCode(schema, kap, antworten);
      const c = erg ? findCode(erg.code) : undefined;
      if (!erg || !c) {
        console.warn("Fallkatalog: kein Code für", f.id, v.id);
        continue;
      }
      // „Weitergabe“-Codes (und andere gesperrte) kommen in keinem Fall vor
      if (codeGesperrt(schema, erg.code)) continue;
      // Code landet in einer anderen Versorgungsstufe als gezogen (zufällige Antworten): noch einmal ziehen
      if (zielStufe && c.stufe !== zielStufe && i < 8) continue;
      // Geschichte im Pflegeheim, in der Ordination, Schule …: nur, wo es so einen Ort im Gebiet gibt (sonst ein anderer Fall)
      if (!wunsch && ORT_NUR_MIT_POI.includes(ortArt) && !this.poisFuer(ortArt, typeof a.alter === "number" ? a.alter : null, undefined, f.auchGeschlossen).length) continue;
      // Fall an einem bestimmten Ort (Freibad, Bahnhof, Tierpark …): nur, wo es den gibt
      if (!wunsch && f.kategorien?.length && !this.poisFuer(ortArt, typeof a.alter === "number" ? a.alter : null, f.kategorien, f.auchGeschlossen).length) continue;
      // braucht die Wasserrettung: nur, wo es eine gibt
      if (!wunsch && v.partner?.some((x) => x.art === "wasser") && !this.partnerStationenImGebiet("wasser").length) continue;
      this.fallMerken(f.id, gruppeVon(f));
      return { fall: { kapitel: kap, antworten, code: c.code, vorlage: f.id, ortArt, katalog: { id: f.id, variante: v.id }, ...(Object.keys(roh).length ? { roh } : {}) }, code: c };
    }
    return null;
  }

  /** Fälle der letzten Notrufe (Katalog-ID bzw. Fallgeschichte) – derselbe Fall kommt nicht kurz hintereinander (Ticket 15) */
  private letzteFaelle: string[] = [];
  /** Einsätze seit der letzten falschen Adresse (gegen Häufungen) */
  protected seitFalscherAdresse = Infinity;
  /** Gruppen (Themen) der letzten Notrufe – bei Standard und Stressig kein Thema öfter als 2-mal hintereinander (Beta 73) */
  private letzteGruppen: string[] = [];
  static readonly FALL_SPERRE = 6;
  private fallMerken(id: string, gruppe?: string): void {
    this.letzteFaelle = [...this.letzteFaelle.filter((x) => x !== id), id].slice(-Simulation.FALL_SPERRE);
    if (gruppe) this.letzteGruppen = [...this.letzteGruppen, gruppe].slice(-2);
  }
  /** Gesperrtes Thema: kam zweimal hintereinander (nur Standard und Stressig – Realistisch bleibt wie in echt) */
  private gesperrteGruppe(): string | null {
    if (vorlageVon(this.settings) === "realistisch") return null;
    const [a, b] = this.letzteGruppen;
    return this.letzteGruppen.length === 2 && a === b ? a : null;
  }
  /** Fälle, die jetzt nicht kommen: die der letzten 6 Notrufe und die des gesperrten Themas */
  private letzteFaelleSet(): ReadonlySet<string> {
    const s = new Set(this.letzteFaelle);
    const g = this.gesperrteGruppe();
    if (g) for (const f of alleFaelle()) if (gruppeVon(f) === g) s.add(f.id);
    return s;
  }

  /**
   * Verteilung nach Versorgungsstufe (Telemedizin … ALS rot): Ziel aus den Einstellungen bzw. der Statistik –
   * nur, wenn das aktive Codesystem diese Stufen auch kennt (sonst gilt die Schwere harmlos/mittel/kritisch)
   */
  private stufenZiel(): Record<string, number> | null {
    if (this.settings.verteilungNach === "schwere") return null;
    const ziel = stufenAnteile(stufenKurven(this.settings.stufenStunden, vorlageVon(this.settings)));
    const da = new Set(allCodes().map((c) => c.stufe));
    return Object.keys(ziel).filter((k) => da.has(k)).length >= 3 ? ziel : null;
  }

  /** Stufe, die der Generator für den nächsten Notruf gezogen hat (Kurve der aktuellen Stunde) */
  private stufeWunsch: string | null = null;

  private stufenCache: { schema: Schema; anzahl: number; m: Map<string, Record<string, number>> } | null = null;

  /** Geschätzte Versorgungsstufen eines Ausgangs (Anteile 0…1) – wie beim Entstehen gerechnet, je Codesystem gemerkt */
  private stufenSchaetzung(schema: Schema, f: FallVorlage, v: FallVariante): Record<string, number> {
    const anzahl = alleFaelle().length;
    if (!this.stufenCache || this.stufenCache.schema !== schema || this.stufenCache.anzahl !== anzahl) this.stufenCache = { schema, anzahl, m: new Map() };
    const key = `${f.id}|${v.id}`;
    const alt = this.stufenCache.m.get(key);
    if (alt) return alt;
    const out: Record<string, number> = {};
    const kap = kapitelFuerThema(f.thema, schema);
    const N = 4;
    if (kap)
      for (let i = 0; i < N; i++) {
        const a: Antworten = { ...vorlageFest(f, Math.random), ...(v.fest ?? {}) };
        altersPlausibel({ alter: f.alter, fest: { ...(f.fest ?? {}), ...(v.fest ?? {}) }, anrufer: f.anrufer }, a, Math.random);
        grundAntworten(f, v, a);
        const ortArt = f.orte[Math.floor(Math.random() * f.orte.length)] ?? "wohnung";
        ortRegeln(ortArt, f.thema, a, new Set([...Object.keys(f.fest ?? {}), ...Object.keys(v.fest ?? {})]));
        sichtUnbekannt(schema, kap, f.ohneSicht, a);
        const erg = bestimmeCode(schema, kap, this.anpassen(schema, merkmaleInSchema(schema, a)).antworten);
        const k = erg ? findCode(erg.code)?.stufe : undefined;
        if (k) out[k] = (out[k] ?? 0) + 1 / N;
      }
    this.stufenCache.m.set(key, out);
    return out;
  }

  /** Versorgungsstufe nach dem Ziel ziehen, dann einen Fall, der dort landet (Häufigkeit × Anteil) */
  private nachStufeZiehen(ctx: { jahreszeit: string; stunde: number; temp: number; glatt: boolean }, schema: Schema, ziel: Record<string, number>, erzwungen?: string | null): { f: FallVorlage; v: FallVariante; stufe: string } | null {
    const paare = fallPaare(ctx, this.settings.komplikationen ?? "normal", undefined, vorlageVon(this.settings)).map((p) => ({ ...p, st: this.stufenSchaetzung(schema, p.f, p.v) }));
    // nicht derselbe Fall wie in den letzten Einsätzen (Ticket 15): nur Stufen, in denen es noch einen anderen Fall gibt
    const ohne = this.letzteFaelleSet();
    const alle = Object.entries(ziel).filter(([k, w]) => w > 0 && paare.some((p) => (p.st[k] ?? 0) > 0));
    const frischDa = alle.filter(([k]) => paare.some((p) => (p.st[k] ?? 0) > 0 && !ohne.has(p.f.id)));
    const moeglich = frischDa.length ? frischDa : alle;
    const summe = moeglich.reduce((x, [, w]) => x + w, 0);
    if (!summe) return null;
    let r = Math.random() * summe;
    let stufe = moeglich[moeglich.length - 1][0];
    for (const [k, w] of moeglich) if ((r -= w) <= 0) {
      stufe = k;
      break;
    }
    // vom Generator vorgegebene Stufe (Kurve der aktuellen Stunde) – wenn es dafür Fälle gibt
    if (erzwungen && moeglich.some(([k]) => k === erzwungen)) stufe = erzwungen;
    // gibt es in der Stufe sonst keinen, doch
    const alleKand = paare.filter((p) => (p.st[stufe] ?? 0) > 0);
    const frisch = alleKand.filter((p) => !ohne.has(p.f.id));
    const kand = frisch.length ? frisch : alleKand;
    const ges = kand.reduce((x, p) => x + p.w * p.st[stufe], 0);
    let q = Math.random() * ges;
    for (const p of kand) if ((q -= p.w * p.st[stufe]) <= 0) return { f: p.f, v: p.v, stufe };
    const l = kand[kand.length - 1];
    return { f: l.f, v: l.v, stufe };
  }

  /** Fremdes Codesystem: Wahrheit an die Antwortmöglichkeiten anpassen (das eigene bzw. kompatible bleibt unverändert) */
  protected anpassen(schema: Schema, a: Antworten): { antworten: Antworten; roh: Antworten } {
    if (store.uebersetzung.kompatibel) return { antworten: a, roh: {} };
    return wahrheitAnpassen(schema, a);
  }

  private fallFuerCode(schema: Schema, code: string, alter?: number | null, geschlecht?: "m" | "w"): Fall | null {
    const kap = kapitelVonCode(schema, code);
    // Alter und Geschlecht aus der Einsatzvorlage gelten auch für den Anrufer – außer der Code passt nicht dazu
    const g: Antworten = geschlecht ? { geschlecht } : {};
    const mitAlter: Antworten = alter != null ? { alter } : {};
    const versuche: Antworten[] = [{ ...mitAlter, ...g }, mitAlter, g, {}];
    let a: Antworten | null = null;
    for (const fest of versuche.filter((x, i) => versuche.findIndex((y) => Object.keys(x).join() === Object.keys(y).join()) === i)) if ((a = wahrheitFuer(schema, code, Math.random, fest))) break;
    return kap && a ? { kapitel: kap, antworten: a, code } : null;
  }

  /** Einsatzvorlage: Die eigene Meldung ist das, was passiert ist – der Anrufer erzählt sie */
  private geschichteAusVorlage(v: Einsatzvorlage, fall: Fall): SzenarioVorlage | undefined {
    const text = v.meldung.replace(/[{}[\]]/g, "").trim();
    if (!text) return undefined;
    const alter = typeof fall.antworten.alter === "number" ? fall.antworten.alter : 50;
    const satz = /[.!?…]$/.test(text) ? text : `${text}.`;
    return {
      id: "einsatzvorlage",
      thema: thema(fall.kapitel) ?? "",
      alter: [alter, alter],
      orte: [/\d/.test(v.adresse) ? "haus" : "strasse"],
      stelle: [""],
      anrufer: ["partner", "kind", "eltern", "nachbar", "passant"],
      geschehen: [satz],
      hergang: [satz],
    };
  }

  // ------------------------------------------------------------------ Anrufe

  private anrufeTick(t: number): void {
    for (const e of this.state.einsaetze) {
      const a = e.anruf;
      if (!a || e.zustand === "abgeschlossen") continue;
      if (a.ortung?.status === "laeuft" && t >= a.ortung.fertigUm) this.ortungFertig(e);
      if (a.status === "gehalten" && t >= (a.haltenBis ?? t)) {
        a.status = "verpasst";
        a.seit = t;
        a.haltenBis = null;
        a.rueckrufUm = t + rnd(1, 2) * MIN;
        a.gespraech.push({ zeit: t, echt: Date.now(), von: "system", text: "Der Anrufer hat aufgelegt – zu lange in der Warteschleife" });
        this.log(e, "Anrufer hat in der Warteschleife aufgelegt");
        this.funk("Notruf", e.id, `Anrufer ${e.nummer} hat in der Warteschleife aufgelegt`, "warnung");
      } else if (a.status === "klingelt" && t >= a.klingelBis) {
        a.status = "verpasst";
        a.seit = t;
        a.rueckrufUm = t + rnd(2, 3) * MIN;
        this.log(e, `Anruf nicht angenommen – Anrufer hat aufgelegt (${a.versuche}. Versuch)`);
        this.funk("Notruf", e.id, `Verpasster Anruf ${e.nummer}`, "warnung");
      } else if (a.status === "verpasst" && a.rueckrufUm !== null && t >= a.rueckrufUm) {
        a.status = "klingelt";
        a.seit = t;
        a.versuche++;
        a.klingelBis = t + rnd(45, 75) * 1000;
        a.rueckrufUm = null;
        this.log(e, `Anrufer ruft erneut an (${a.versuche}. Versuch)`);
        this.funk("Notruf", e.id, `Erneuter Anruf ${e.nummer}`, "warnung");
      }
    }
  }

  private calltaker(): Bearbeiter {
    return this.actor ?? this.ich ?? { pid: "solo", name: "Leitstelle" };
  }

  private nurCalltaker(e: Einsatz): Anruf {
    const a = e.anruf;
    if (!a) throw new Error("Kein Anruf zu diesem Einsatz");
    const ich = this.calltaker();
    if (a.status === "klingelt" || a.status === "verpasst") throw new Error("Bitte zuerst den Anruf annehmen");
    // nach dem Gespräch darf jeder Disponent die Abfrage ändern (Telefon-Reiter → Abfrage)
    if (a.status === "beendet") return a;
    if (a.angenommenVon && a.angenommenVon.pid !== ich.pid && this.mode !== "solo") {
      throw new Error(`Das Gespräch führt ${a.angenommenVon.name}`);
    }
    return a;
  }

  /** Anruf annehmen (klingelt), zurückrufen (verpasst) oder übernehmen (Gesprächsführer getrennt) */
  anrufAnnehmen(id: string): void {
    const e = this.einsatz(id);
    const a = e?.anruf;
    if (!e || !a) throw new Error("Kein Anruf zu diesem Einsatz");
    if (e.aufnahme === "extern") throw new Error("Fertig aufgenommener Rufhilfe-Einsatz – kein Rückruf möglich");
    const ich = this.calltaker();
    if (a.status === "gehalten") {
      // Gehaltene Anrufe kann jeder Disponent aufgreifen
      const vorher = a.angenommenVon;
      this.andereHalten(ich, e.id);
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.haltenBis = null;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: vorher && vorher.pid !== ich.pid ? `${ich.name} übernimmt das Gespräch` : "Gespräch fortgesetzt" });
      if (a.folge) {
        a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: a.folge });
        a.folge = null;
      }
      e.bearbeiter = { ...ich };
      this.emit();
      return;
    }
    if (a.status === "aktiv") {
      const fuehrer = a.angenommenVon;
      if (fuehrer && fuehrer.pid !== ich.pid && (this.istOnline?.(fuehrer.pid) ?? true)) {
        throw new Error(`Das Gespräch führt bereits ${fuehrer.name}`);
      }
      this.andereHalten(ich, e.id);
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `${ich.name} übernimmt das Gespräch` });
    } else if (a.status === "klingelt" || a.status === "verpasst") {
      this.andereHalten(ich, e.id);
      a.rueckruf = a.status === "verpasst";
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.rueckrufUm = null;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: a.rueckruf ? `Rückruf durch ${ich.name}` : `Anruf angenommen von ${ich.name}` });
      this.log(e, a.rueckruf ? "Leitstelle ruft zurück" : "Anruf angenommen");
      // Rufhilfe (Beta 73): die Adresse kommt automatisch mit der Meldung
      if (e.wahr.abfrage?.anrufer.art === "rufhilfe" && !e.adresse) {
        e.adresse = { lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse };
        e.bo = e.adresse;
        this.log(e, `Adresse: ${e.adresse.label} (aus der Rufhilfe-Meldung)`);
      }
      if (a.folge) {
        a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: a.folge });
        a.folge = null;
      }
    } else if (a.status === "beendet") {
      // Leitstelle ruft den Anrufer zurück (Nachfragen nach dem Gespräch)
      this.andereHalten(ich, e.id);
      a.rueckruf = true;
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `Rückruf durch ${ich.name}` });
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: pick(["Ja, hallo?", "Hallo? Ja?", "Ja, bitte?", "Hallo, ja, ich bin's."]) });
      this.log(e, "Leitstelle ruft den Anrufer zurück");
    } else {
      throw new Error("Das Gespräch ist bereits beendet");
    }
    e.bearbeiter = { ...ich };
    if (e.zustand === "neu") e.zustand = "offen";
    this.emit();
  }

  anrufNachricht(id: string, von: "leitstelle" | "anrufer", text: string, quelle?: "ki" | "fest"): void {
    const e = this.einsatz(id);
    if (!e) return;
    const a = this.nurCalltaker(e);
    // Zahlen des Anrufers immer als Ziffern („eins“ → „1“)
    const t = (von === "anrufer" ? zahlenAlsZiffern(text) : text).trim().slice(0, 1500);
    if (!t) return;
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von, text: t, wer: von === "leitstelle" ? this.calltaker().name : undefined, quelle });
    if (a.gespraech.length > 200) a.gespraech.splice(1, a.gespraech.length - 200);
    // Anleitung am Telefon (Fallkatalog): wirkt auf den Verlauf
    const lf = e.wahr.lage?.fall;
    if (von === "leitstelle" && lf) {
      for (const typ of anleitungAus(t, nachrichtArt(t) === "anweisung")) {
        if (lf.anleitungen[typ] === undefined) {
          lf.anleitungen[typ] = this.state.zeit;
          this.log(e, `Anleitung am Telefon: ${typ.replace(/_/g, " ")}`);
        }
      }
    }
    this.emit();
  }

  anrufBeenden(id: string): void {
    const e = this.einsatz(id);
    if (!e) return;
    const a = this.nurCalltaker(e);
    a.status = "beendet";
    a.seit = this.state.zeit;
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: "Gespräch beendet" });
    this.log(e, "Notrufgespräch beendet");
    this.abfrageProtokoll(e);
    this.nachGespraech(e);
    this.emit();
  }

  /** Aufgelegt: war nur noch das Gespräch offen (siehe pruefeAbschluss), ist der Einsatz jetzt abgeschlossen */
  private nachGespraech(e: Einsatz): void {
    if (!e.endeNachGespraech) return;
    e.endeNachGespraech = false;
    this.pruefeAbschluss(e);
  }

  /** Der Anrufer legt selbst auf (z. B. Scherzanruf nach der Belehrung) */
  anruferLegtAuf(id: string): void {
    const e = this.einsatz(id);
    const a = e?.anruf;
    if (!e || !a || a.status !== "aktiv") return;
    a.status = "beendet";
    a.seit = this.state.zeit;
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: "Der Anrufer hat aufgelegt" });
    this.log(e, "Anrufer hat aufgelegt");
    this.abfrageProtokoll(e);
    this.nachGespraech(e);
    this.emit();
  }

  /** Anrufer in die Warteschleife legen (er legt auf, wenn es zu lange dauert) */
  anrufHalten(id: string): void {
    const e = this.einsatz(id);
    if (!e) return;
    const a = this.nurCalltaker(e);
    if (a.status !== "aktiv") return;
    this.halten(a);
    this.log(e, "Anrufer wird gehalten");
    this.emit();
  }

  private halten(a: Anruf): void {
    a.status = "gehalten";
    a.seit = this.state.zeit;
    a.haltenBis = this.state.zeit + rnd(100, 160) * 1000;
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: "Anrufer wird gehalten" });
  }

  /** Wer einen Anruf annimmt, legt sein laufendes Gespräch in die Warteschleife */
  private andereHalten(ich: Bearbeiter, ausser: string): void {
    const meins = (a: Anruf | null | undefined) => a?.status === "aktiv" && (!a.angenommenVon || a.angenommenVon.pid === ich.pid || this.mode === "solo");
    for (const x of this.state.einsaetze) {
      if (x.id !== ausser && x.zustand !== "abgeschlossen" && meins(x.anruf)) {
        this.halten(x.anruf!);
        this.log(x, "Anrufer wird gehalten");
      }
    }
    for (const k of this.state.kt ?? []) if (k.id !== ausser && meins(k.anruf)) this.halten(k.anruf!);
  }

  /** Antwort in der Abfrage setzen (wert null = zurücknehmen); „kapitel“ wählt das Kapitel */
  abfrageSetze(id: string, frage: string, wert: string | number | null): void {
    const e = this.einsatz(id);
    if (!e) return;
    const a = this.nurCalltaker(e);
    if (frage === "kapitel") {
      a.kapitel = wert === null ? null : String(wert);
      a.kapitelAuto = null;
    } else if (wert === null) delete a.antworten[frage];
    else a.antworten[frage] = wert;
    // „Wer ruft an?“: Sonderanrufer wählen das Kapitel automatisch (überstimmen geht, dann bleibt es)
    if (frage === "anrufer" || frage === "kapitel") this.kapitelAusAnrufer(e, a);
    // automatische Unfallmeldung ohne Sprachkontakt: Anzahl, Bewusstsein, Atmung, Alter und Geschlecht sind unbekannt
    if (frage === "sprachkontakt" && wert === "nein" && store.schema) {
      for (const f of store.schema.globale_fragen.phase_4_primaerabfrage ?? [])
        if (["anzahl_patienten", "bw", "at", "alter", "geschlecht"].includes(f.id) && a.antworten[f.id] === undefined && (f.typ === "zahl" || f.optionen?.some((o) => o.wert === "unbekannt"))) a.antworten[f.id] = "unbekannt";
    }
    // Rufhilfe ohne Sprechverbindung: Bewusstsein und Atmung sind unbekannt (Alter und Geschlecht kommen aus der Meldung)
    if (frage === "rh_kontakt" && wert === "nein" && store.schema) {
      for (const f of store.schema.globale_fragen.phase_4_primaerabfrage ?? [])
        if (["bw", "at"].includes(f.id) && a.antworten[f.id] === undefined && f.optionen?.some((o) => o.wert === "unbekannt")) a.antworten[f.id] = "unbekannt";
    }
    // Rückrufnummer aus der Abfrage = Rückrufnummer des Einsatzes (erst damit ist ein Rückruf möglich)
    if (frage === "rueckrufnummer" && typeof wert === "string" && wert.trim() && wert.trim() !== e.telefon) {
      e.telefon = wert.trim();
      this.log(e, `Rückrufnummer: ${e.telefon}`);
    }
    this.abfrageAuswerten(e);
    // Rufhilfe: „Was ist passiert?“ geht als Freitext in die Info an den RTW (hinter Alter, Bewusstsein, Atmung)
    if (frage === "rh_was" && !e.infoManuell) {
      const auto = e.infoAuto ?? "";
      const frei = typeof wert === "string" ? wert.trim() : "";
      e.infoRtw = auto && frei ? `${auto} // ${frei}` : auto || frei;
    }
    if (frage === "anzahl_patienten" || frage === "sprachkontakt" || frage === "anrufer") this.gsAusAbfrage(e);
    this.emit();
  }

  /** Kapitel zum Anrufer (Einrichtung, Hotline, Pistenrettung, Polizei, Feuerwehr …, automatische Unfallmeldung) */
  private kapitelAusAnrufer(e: Einsatz, a: Anruf): void {
    const schema = store.schema;
    if (!schema) return;
    const x = kapitelFuerAnrufer(schema, a.antworten.anrufer);
    // selbst gewähltes Kapitel bleibt (ist es das des Anrufers, gelten dessen Vorbelegungen)
    if (a.kapitel && !a.kapitelAuto) {
      if (x && x.kapitel === a.kapitel) for (const [k, v] of Object.entries(x.vor)) if (a.antworten[k] === undefined) a.antworten[k] = v;
      return;
    }
    // vorbelegte Antworten des vorigen Sonderanrufers zurücknehmen
    const vorher = a.kapitelAuto ? kapitelFuerAnrufer(schema, a.kapitelVor ?? null) : null;
    for (const k of Object.keys(vorher?.vor ?? {})) delete a.antworten[k];
    if (!x) {
      if (a.kapitelAuto) {
        a.kapitel = null;
        a.kapitelAuto = null;
        a.kapitelVor = null;
      }
      return;
    }
    a.kapitel = x.kapitel;
    a.kapitelAuto = x.grund;
    a.kapitelVor = String(a.antworten.anrufer);
    for (const [k, v] of Object.entries(x.vor)) a.antworten[k] = v;
    this.log(e, `Kapitel ${x.kapitel} automatisch gewählt (${x.grund})`);
  }

  abfrageExtra(id: string, extra: Partial<Anruf["extra"]>): void {
    const e = this.einsatz(id);
    if (!e) return;
    const a = this.nurCalltaker(e);
    a.extra = { ...a.extra, ...extra };
    this.abfrageAuswerten(e);
    this.emit();
  }

  /** Vorläufigen Code aus der Abfrage berechnen und in den Einsatz übernehmen */
  private abfrageAuswerten(e: Einsatz): void {
    const a = e.anruf;
    const schema = store.schema;
    if (a) this.infoAusAbfrage(e, a.antworten);
    if (!a || !schema || !a.kapitel) {
      if (a) a.ergebnis = null;
      return;
    }
    const erg = bestimmeCode(schema, a.kapitel, a.antworten, a.extra);
    const vorErg = a.ergebnis?.code ?? null;
    a.ergebnis = erg ? { code: erg.code, reanimation: erg.reanimation } : null;
    // Nach der Erstaufnahme: jede Änderung der Abfrage kommt ins Protokoll – „Änderung“ mit nur dem, was sich geändert hat (Ticket 18)
    const st = e.abfrageStand;
    if (st && (st.kapitel !== a.kapitel || (erg?.code ?? null) !== st.code || JSON.stringify(st.antworten) !== JSON.stringify(a.antworten))) this.abfrageProtokoll(e, true);
    // Selbst gewählter Code bleibt; die Abfrage zeigt ihren Vorschlag nur an – außer die Abfrage wird nach dem
    // Gespräch geändert (Telefon-Reiter): dann gilt der neue Code
    if (e.codeQuelle === "dispo" && !(a.status === "beendet" && erg && erg.code !== vorErg)) return;
    if (erg && erg.code !== e.code && findCode(erg.code)) {
      const vorher = e.code;
      e.code = erg.code;
      e.codeQuelle = "abfrage";
      if (e.zustand === "neu") e.zustand = "offen";
      this.log(e, `${vorher ? "Code geändert" : "Code"} (Abfrage): ${erg.code}`);
    }
  }

  /** Ausgefüllte Abfrage als Text ins Protokoll: Erstaufnahme (beim Alarmieren oder Auflegen) bzw. Änderung */
  private abfrageProtokoll(e: Einsatz, aenderung = false): void {
    const a = e.anruf;
    const schema = store.schema;
    if (!a || !schema) return;
    if (!aenderung && e.abfrageStand) return;
    // weitere Änderung kurz nach der letzten (≤ 1 min, nichts anderes dazwischen): derselbe Eintrag, verglichen mit dem Stand davor
    const offen = aenderung ? e.abfrageAenderung : null;
    const zusammen = !!offen && offen.idx === e.protokoll.length - 1 && this.state.zeit - (e.protokoll[offen.idx]?.zeit ?? 0) <= MIN;
    const alt = zusammen ? offen!.stand : e.abfrageStand;
    let nur: Set<string> | undefined;
    if (aenderung && alt) {
      nur = new Set<string>();
      for (const id of new Set([...Object.keys(alt.antworten), ...Object.keys(a.antworten)])) {
        if (JSON.stringify(alt.antworten[id] ?? null) !== JSON.stringify(a.antworten[id] ?? null)) nur.add(id);
      }
    }
    const saetze = abfrageSaetze(schema, a.kapitel, a.antworten, nur);
    const code = a.ergebnis?.code ?? null;
    if (!saetze.length && !aenderung && !a.kapitel) return;
    const K = a.kapitel ? schema.kapitel[a.kapitel] : undefined;
    const kopf: string[] = [];
    if (!aenderung && e.aufnahme === "extern") kopf.push(`Aufgenommen von: ${EXTERNE_ANNAHME.name}`);
    if (aenderung && alt && alt.kapitel !== a.kapitel && K) kopf.push(`Neue Hauptbeschwerde: ${a.kapitel} ${K.titel}`);
    else if (!aenderung && K) kopf.push(`Hauptbeschwerde: ${a.kapitel} ${K.titel}`);
    if (code && (!aenderung || code !== alt?.code)) kopf.push(`${aenderung && alt?.code ? `Code geändert: ${alt.code} → ` : "Code: "}${code} ${schema.codes[code]?.name ?? ""}`.trim());
    const neuStand = { antworten: { ...a.antworten }, kapitel: a.kapitel, code };
    if (aenderung) {
      // nichts mehr anders (z. B. zurückgeändert): den offenen Eintrag wieder weg
      if (!saetze.length && !kopf.length) {
        if (zusammen) {
          e.protokoll.splice(offen!.idx, 1);
          e.abfrageAenderung = null;
        }
        e.abfrageStand = neuStand;
        return;
      }
      const text = abfrageBlock("Änderung", this.state.zeit, saetze, kopf);
      if (zusammen) e.protokoll[offen!.idx] = { ...e.protokoll[offen!.idx], zeit: this.state.zeit, text };
      else {
        e.abfrageAenderung = { idx: e.protokoll.length, stand: alt ?? neuStand };
        this.log(e, text);
      }
      e.abfrageStand = neuStand;
      return;
    }
    this.log(e, abfrageBlock("Erstaufnahme", this.state.zeit, saetze, kopf));
    e.abfrageStand = neuStand;
  }

  /**
   * „83w B+ A~“ aus der Abfrage vorne in die Info an den RTW schreiben, Freitext bleibt hinter „//“.
   * Alter und Geschlecht zusammen, B = Bewusstsein, A = Atmung: + normal, ~ erschwert, - nein, ? unklar.
   */
  private infoAusAbfrage(e: Einsatz, a: Antworten): void {
    const teile: string[] = [];
    const g = a.geschlecht === "m" || a.geschlecht === "w" ? a.geschlecht : "";
    const alter = typeof a.alter === "number" ? String(a.alter) : "";
    if (alter || g) teile.push(`${alter}${g}`);
    const b: Record<string, string> = { ja: "B+", getruebt: "B~", nein: "B-", unbekannt: "B?" };
    const at: Record<string, string> = { normal: "A+", abnorm: "A~", agonal: "A-", keine: "A-", unbekannt: "A?" };
    if (typeof a.bw === "string" && b[a.bw]) teile.push(b[a.bw]);
    if (typeof a.at === "string" && at[a.at]) teile.push(at[a.at]);
    const neu = teile.join(" ");
    const alt = e.infoAuto ?? "";
    if (neu === alt || e.infoManuell) return;
    const frei = infoFreitext(e.infoRtw, alt);
    e.infoAuto = neu;
    e.infoRtw = neu && frei ? `${neu} // ${frei}` : neu || frei;
  }

  /** Den Code aus der Abfrage übernehmen (nachdem der Disponent selbst einen gewählt hatte) */
  abfrageCode(id: string): void {
    const e = this.einsatz(id);
    if (!e?.anruf) return;
    e.codeQuelle = "abfrage";
    this.abfrageAuswerten(e);
    this.emit();
  }

  // ------------------------------------------------------------------ Lage (Verlauf)

  /** Geplante Veränderungen eintreten lassen und melden (Anrufer bzw. Besatzung) */
  private lageTick(t: number): void {
    for (const e of this.state.einsaetze) {
      if (e.lageGeplant && t >= e.lageGeplant.um && e.zustand !== "abgeschlossen") this.lageMeldungJetzt(e);
      const l = e.wahr.lage;
      if (!l || e.zustand === "abgeschlossen") continue;
      this.rendezvousPruefen(e, t);
      this.naEntscheiden(e, t);
      this.reichtNichtPruefen(e, t);
      for (const ev of l.ereignisse) {
        if (ev.eingetreten || t < ev.um) continue;
        if (l.fall) {
          this.fallEreignis(e, l, ev, t);
          continue;
        }
        ev.eingetreten = true;
        const p = l.patienten[ev.patient - 1];
        if (!p) continue;
        p.bw = ev.bw;
        p.at = ev.at;
        p.sichtung = ev.art === "verschlechterung" ? "rot" : p.sichtung === "rot" ? "gelb" : p.sichtung;
        l.verlauf.push({ zeit: t, text: `${ev.art === "verschlechterung" ? "Verschlechterung" : "Besserung"}: ${patientText(p)}` });
        this.lageMelden(e, ev.art === "besserung", t);
      }
    }
  }

  /**
   * Testlauf (Fall-Editor): das nächste Ereignis des Falls sofort eintreten lassen (Verschlechterung/Besserung),
   * damit man sieht, wie der Anrufer es meldet. Chancen gelten wie im Spiel, Anleitungen am Telefon zählen.
   * Gibt zurück, ob sich etwas getan hat.
   */
  testEreignis(e: Einsatz): boolean {
    const l = e.wahr.lage;
    if (!l?.fall) return false;
    const ev = l.ereignisse.filter((x) => !x.eingetreten && (!x.variante || x.variante === l.fall!.variante) && !x.nurMitNa).sort((a, b) => a.um - b.um)[0];
    if (!ev) return false;
    const vorher = e.anruf?.gespraech.length ?? 0;
    this.fallEreignis(e, l, ev, Math.max(this.state.zeit, ev.um));
    return (e.anruf?.gespraech.length ?? 0) > vorher;
  }

  /** Anleitung am Telefon für den Testlauf merken (wie bei einer echten Nachricht der Leitstelle) */
  testAnleitung(e: Einsatz, text: string): void {
    const lf = e.wahr.lage?.fall;
    if (!lf) return;
    for (const typ of anleitungAus(text, nachrichtArt(text) === "anweisung")) if (lf.anleitungen[typ] === undefined) lf.anleitungen[typ] = this.state.zeit;
  }

  /** Ereignis eines Falls aus dem Katalog (Chance, Anleitung, Notarzt vor Ort, Variantenwechsel) */
  private fallEreignis(e: Einsatz, l: Lage, ev: Lage["ereignisse"][number], t: number): void {
    const lf = l.fall!;
    if (ev.variante && ev.variante !== lf.variante) {
      ev.eingetreten = true;
      return;
    }
    const naDa = this.einsatzFz(e).some((x) => this.mitNotarzt(x) && (x.phase === "vorOrt" || (x.phase === "treffpunkt" && e.rendezvous?.status === "treffen")));
    if (ev.nurMitNa && !naDa) {
      ev.um = t + 3 * MIN;
      return;
    }
    ev.eingetreten = true;
    // „ohne Notarzt“ heißt jetzt: ohne die nötige Kompetenz (z. B. NKV) beim Patienten
    const versorgt = naDa || this.versorgt(e);
    if (ev.nurOhneNa && versorgt) return;
    let chance = ev.chance ?? 1;
    const gegeben = ev.mitAnleitung ? lf.anleitungen[ev.mitAnleitung.typ] : undefined;
    if (ev.mitAnleitung && gegeben !== undefined && gegeben <= t) chance = ev.mitAnleitung.chance;
    else if (ev.chanceOhneNa !== undefined && !versorgt) chance = ev.chanceOhneNa;
    if (Math.random() >= chance) return;
    const p = l.patienten[0];
    if (!ev.nurText) {
      p.bw = ev.bw;
      p.at = ev.at;
    }
    if (ev.sichtung) p.sichtung = ev.sichtung;
    if (ev.wechselZu) {
      const fv = fallVorlage(lf.id);
      const nv = fv ? fallVariante(fv, ev.wechselZu) : undefined;
      if (nv) {
        lf.variante = nv.id;
        lf.kern = nv.lage;
        lf.na = nv.na;
        lf.braucht = brauchtVon(nv);
        lf.reichtNicht = Math.random() < (nv.reichtNicht ?? 0);
        lf.reichtNichtUm = null;
        lf.ohneNaGeplant = false;
        lf.naMit = undefined;
        e.wahr.transport = nv.transport !== false;
        if (!e.kh) {
          e.wahr.verdacht = undefined;
          e.wahr.diagnose = undefined;
        }
        ereignisseEinplanen(l, nv, t);
      }
    }
    if (ev.kern) lf.kern = ev.kern;
    if (ev.braucht) lf.braucht = ev.braucht;
    else if (ev.na) lf.braucht = brauchtAusNa(ev.na);
    l.verlauf.push({ zeit: t, text: `${ev.art === "verschlechterung" ? "Verschlechterung" : "Veränderung"}: ${lf.kern}` });
    if (naDa) this.todFeststellen(e, t);
    this.lageMelden(e, ev.art !== "verschlechterung", t, ev.text, ev.nurText);
    // Tod festgestellt: alle sind bald fertig (Spieler-NAH: das Team bleibt, bis der Pilot entschieden hat)
    if (e.todFestgestellt === t && !this.spielerNah(e)) for (const x of this.einsatzFz(e)) if (x.phase === "vorOrt" && x.phaseEnde !== null) x.phaseEnde = t + rnd(5, 10) * MIN;
  }

  private lageMelden(e: Einsatz, besserung: boolean, t: number, fallText?: string, nurText?: boolean): void {
    const l = e.wahr.lage!;
    const p0 = l.patienten[0];
    if (l.aufgedeckt) {
      // Besatzung vor Ort meldet sich
      const fz = e.fahrzeuge.map((id) => this.state.fahrzeuge[id]).find((f) => f && f.einsatzId === e.id && f.phase === "vorOrt");
      if (!fz) return;
      const kern = l.fall?.kern;
      const text = l.fall && kern
        ? istStillstand(p0) && !/Reanimation|verstorben/i.test(kern)
          ? "Patient jetzt reanimationspflichtig, Reanimation läuft"
          : nurText || besserung
            ? `Lage verändert: ${kern}`
            : `Patient verschlechtert sich, ${kern}`
        : besserung
          ? `Patient hat sich gebessert, ${patientText(p0).replace(/ \(.*\)$/, "")}`
          : istStillstand(p0)
            ? "Patient jetzt reanimationspflichtig, Reanimation läuft"
            : `Patient verschlechtert sich, ${patientText(p0).replace(/ \(.*\)$/, "")}`;
      const fehlt = this.fehlendeKraefte(e);
      this.nachfordern(e, fz, fehlt);
      const brauchen = [fehlt.na && "Notarzt", fehlt.rtw && (fehlt.ersterRtw ? (fehlt.rtw > 1 ? `${fehlt.rtw} RTW` : "einen RTW") : `${fehlt.rtw} weitere${fehlt.rtw > 1 ? "" : "s"} Rettungsmittel`), fehlt.bit && "BIT"].filter(Boolean);
      const zusatz = (brauchen.length ? `, benötigen ${brauchen.join(" und ")}` : "") + (!fehlt.na && fehlt.nfs ? ", Frage: ist ein NEF oder RTW-C verfügbar" : "");
      if (!fehlt.na && fehlt.nfs) brauchen.push("NFS");
      this.fzRuft(this.sprecher(e, fz), e, brauchen.length ? "nachforderung" : "lage", `${text}${zusatz}`);
      if (istStillstand(p0) && fz.phaseEnde !== null) fz.phaseEnde = Math.max(fz.phaseEnde, t + rnd(30, 40) * MIN);
      return;
    }
    // Vor dem Eintreffen weiß es nur der Anrufer
    const w = e.wahr.abfrage;
    const a = e.anruf;
    if (!w || !a) return;
    let text: string | null;
    if (fallText) {
      const weg = w.anrufer.selbst && !besserung && p0.bw !== "ja";
      const pw = p0.geschlecht === "w";
      text = weg ? null : fuellen(fallText, { w: pw, bezug: bezugFuer(w.anrufer.rolle, w.anrufer.selbst, pw, p0.alter), ort: "", name: w.szenario?.patient.name ?? "" }, Math.random);
      // „(nur noch Keuchen am Telefon)“ gilt nur, wenn der Patient selbst telefoniert – sonst erzählt der Anrufer, was er sieht
      if (text && /^\(/.test(text) && !w.anrufer.selbst) text = veraenderungText(w.anrufer, pw, p0, besserung, a.status === "beendet");
      if (text && /^\(/.test(text)) {
        if (a.status === "aktiv") a.gespraech.push({ zeit: t, echt: Date.now(), von: "system", text: text.replace(/^\(|\)$/g, "") });
        (w.verlauf ??= []).push(`Am Telefon ist jetzt nur noch zu hören: ${text.replace(/^\(|\)$/g, "")} – du kannst kaum noch sprechen.`);
        w.antwortenAnfang ??= { bw: w.antworten.bw, at: w.antworten.at };
    w.antworten = { ...w.antworten, bw: p0.bw, at: p0.at };
        return;
      }
    } else text = veraenderungText(w.anrufer, p0.geschlecht === "w", p0, besserung, a.status === "beendet");
    if (!text) {
      if (a.status === "aktiv" && w.anrufer.selbst) {
        a.gespraech.push({ zeit: t, echt: Date.now(), von: "system", text: "Der Anrufer antwortet nicht mehr – man hört nur noch Geräusche." });
      }
      w.antwortenAnfang ??= { bw: w.antworten.bw, at: w.antworten.at };
    w.antworten = { ...w.antworten, bw: p0.bw, at: p0.at };
      return;
    }
    // Was der Anrufer jetzt weiß (für die KI und die Abfrage-Antworten) – und was sich verändert hat (die KI reagiert darauf)
    w.antwortenAnfang ??= { bw: w.antworten.bw, at: w.antworten.at };
    w.antworten = { ...w.antworten, bw: p0.bw, at: p0.at };
    (w.verlauf ??= []).push(text);
    if (a.status === "aktiv") {
      a.gespraech.push({ zeit: t, echt: Date.now(), von: "anrufer", text });
      this.log(e, "Anrufer meldet eine Veränderung");
    } else if (a.status === "gehalten") {
      a.folge = text;
    } else if (a.status === "beendet") {
      a.status = "klingelt";
      a.seit = t;
      a.klingelBis = t + rnd(45, 75) * 1000;
      a.rueckruf = false;
      a.folge = text;
      a.gespraech.push({ zeit: t, echt: Date.now(), von: "system", text: "Folgeanruf" });
      this.log(e, "Folgeanruf vom Anrufer");
      this.funk("Notruf", e.id, `Folgeanruf ${e.nummer}`, "warnung");
    }
  }

  /**
   * Fahrzeug trifft ein: das erste Fahrzeug sieht die Lage. Die Lagemeldung kommt erst nach ein paar
   * Minuten (Patient angeschaut), beim Verkehrsunfall nach etwa einer Minute; Reanimation sofort.
   */
  protected eintreffenLage(fz: SimFahrzeug, e: Einsatz): void {
    // weiterer Notruf zum selben Großschaden: die Fahrzeuge gehören zum ersten Einsatz
    if (e.gsZu && !e.gs) {
      const p = this.einsatz(e.gsZu);
      if (p && p.zustand !== "abgeschlossen") return this.gsUebernehmen(fz, e, p);
      if (p) return this.gsVorbei(fz, e);
    }
    if (e.gs && !e.gs.aufgehoben) return this.gsEintreffen(fz, e);
    const l = e.wahr.lage;
    const angefordert = !!fz.lagemeldungAngefordert;
    fz.lagemeldungAngefordert = false;
    const t = this.state.zeit;
    const kap = e.wahr.abfrage?.kapitel ?? "";
    const erstes = !!l && !l.aufgedeckt;
    if (l) {
      l.aufgedeckt = true;
      if (erstes) l.verlauf.push({ zeit: t, text: `${fz.funkrufname} als erstes Fahrzeug vor Ort` });
    }
    // fehlende Partner: Eigenschutz bei Gewalt – die Besatzung wartet und meldet sich gleich
    const gefahr = this.partnerBlockiert(e).find((x) => x.eigenschutz);
    if (erstes && gefahr) {
      this.log(e, `${fz.funkrufname} wartet zum Eigenschutz in sicherem Abstand auf die Polizei`);
      this.fzRuft(this.sprecher(e, fz), e, "nachforderung", e.partner?.pol ? "vor Ort, warten zum Eigenschutz in sicherem Abstand, bis die Polizei die Lage sichert" : "vor Ort, warten zum Eigenschutz in sicherem Abstand, benötigen Polizei");
      e.partnerErinnert = t;
    }
    if (!erstes && !angefordert) return;
    const sofort = !!l && istStillstand(l.patienten[0]);
    // ob ein Notarzt nötig ist, weiß die Besatzung erst nach dem Anschauen (rot früher, Reanimation sofort)
    if (erstes && l && e.naEntscheidUm == null) e.naEntscheidUm = t + (sofort ? 0 : l.patienten[0]?.sichtung === "rot" ? rnd(2, 4) : rnd(5, 9)) * MIN;
    const vu = ist(kap, "verkehrsunfall", "ecall");
    const um = sofort ? t : t + (vu ? rnd(0.8, 1.3) : rnd(2, 5)) * MIN;
    e.lageGeplant = { um, fzId: fz.id, angefordert, erstes };
    if (sofort) this.lageMeldungJetzt(e);
  }

  /** Geplante Lagemeldung senden (aus lageTick oder sofort) */
  private lageMeldungJetzt(e: Einsatz): void {
    const plan = e.lageGeplant;
    e.lageGeplant = null;
    if (!plan) return;
    const fz = this.state.fahrzeuge[plan.fzId];
    if (!fz || fz.einsatzId !== e.id) return;
    const l = e.wahr.lage;
    if (!l) {
      if (plan.angefordert) this.fzRuft(fz, e, "lage", "vor Ort, Lage entspricht der Meldung");
      return;
    }
    const kap = e.wahr.abfrage?.kapitel ?? "";
    const ant = e.wahr.abfrage?.antworten ?? {};
    const angenommenRea = ant.at === "keine" || ant.at === "agonal";
    const p0 = l.patienten[0];
    const fehlt = this.fehlendeKraefte(e);
    // Notarzt nachfordern bzw. stornieren erst, wenn die Besatzung den Patienten angeschaut hat (naEntscheidUm)
    const naJetzt = e.naEntscheidUm == null || this.state.zeit >= e.naEntscheidUm;
    if (!naJetzt) {
      fehlt.na = 0;
      fehlt.nfs = 0;
    }
    else if (plan.erstes) {
      e.naEntschieden = true;
      this.naStornoWennUnnoetig(e, fz);
    }
    const partner = this.partnerFehlt(e);
    // Lagemeldung nur bei besonderen Umständen (Verkehrsunfall, Brand, mehrere Patienten, Lage ganz anders als gemeldet …),
    // bei Nachforderung oder wenn LEO darum gebeten hat – nicht bei jedem Einsatz
    const abweichung = l.irrtum !== null || angenommenRea !== istStillstand(p0) || l.patienten.length > 1 || ist(kap, "verkehrsunfall", "ecall", "eingeklemmt", "brand", "gefahrstoff", "alpin", "wasser", "strom", "stich_schuss");
    if ((plan.erstes && (abweichung || fehlt.na > 0 || (fehlt.nfs ?? 0) > 0 || fehlt.rtw > 0 || fehlt.bit > 0 || partner.length > 0)) || plan.angefordert) {
      let text = lagemeldungText(l, kap, fehlt, false);
      const da = (Object.keys(e.partnerDa ?? {}) as PartnerArt[]).map((a) => PARTNER[a].name);
      if (da.length) text += `, ${da.join(" und ")} vor Ort`;
      const noetig = partner.filter((x) => !partnerNurBitte(x));
      const bitte = partner.filter((x) => partnerNurBitte(x));
      if (noetig.length) {
        text += `, benötigen ${noetig.map((x) => `${PARTNER[x.art].name} (${x.grund})`).join(" und ")}`;
        e.partnerErinnert = this.state.zeit;
      }
      // Spezialkräfte nur als Bitte (Paul 15.11.2026): schickt der Disponent nichts, passiert nichts
      if (bitte.length) {
        text += `, Frage, ${bitte.length === 1 ? `ist eine ${PARTNER[bitte[0].art].name}` : `sind ${bitte.map((x) => PARTNER[x.art].name).join(" und ")}`} möglich (${bitte.map((x) => x.grund).join(", ")})`;
        this.log(e, `${fz.funkrufname} bittet um ${bitte.map((x) => PARTNER[x.art].name).join(", ")} (ohne Folgen, wenn nicht)`);
      }
      this.nachfordern(e, fz, fehlt);
      this.ohneNaEinplanen(e, fehlt.na > 0 || (fehlt.nfs ?? 0) > 0);
      const art: FunkAnliegen = fehlt.na || fehlt.nfs || fehlt.rtw || fehlt.bit || partner.length ? "nachforderung" : "lage";
      // Notarzt nötig, kein NEF in der Nähe: Frage nach dem Hubschrauber (LEOs Antwort wird verstanden)
      const heli = fehlt.na > 0 ? this.heliFrageFuer(e) : null;
      if (heli) {
        text += `, Frage: ist der ${heli} verfügbar`;
        e.heliFrage = heli;
      }
      const sprecher = this.sprecher(e, fz);
      this.fzRuft(sprecher, e, art, `Lagemeldung: ${this.unvollstaendig(ohneVitalwerte(text), sprecher)}`);
      l.verlauf.push({ zeit: this.state.zeit, text: `${fz.funkrufname}: ${text}` });
    }
  }

  /** Kommt der Patient ohne Notarzt aus? */
  private naUnnoetig(e: Einsatz): boolean {
    if (this.bedarfVon(e).na !== 0) return false;
    // braucht der Patient eine Kompetenz, die nur der Notarzt bringt (z. B. NKV, aber nur RS da), bleibt er
    const braucht = this.brauchtJetzt(e);
    const ohneNa = this.kompetenzMitZufahrt(e, (x) => this.mitNotarzt(x));
    return !(braucht && (ohneNa === null || kompetenzRang(ohneNa) < kompetenzRang(braucht)));
  }

  /** Warum die Besatzung den Notarzt braucht, in wenigen Worten (Antwort auf „Werden wir benötigt?“) */
  private naGrund(e: Einsatz): string {
    const l = e.wahr.lage;
    const p = l?.patienten[0];
    const kern = l?.fall?.kern ?? "";
    if (p && istStillstand(p)) return "Patient unter Reanimation";
    if (/Hebung|STEMI/i.test(kern) && !/NSTEMI|(ohne|keine) (ST-)?Hebung/i.test(kern)) return "Patient mit Hebungen im EKG";
    if (p?.bw === "nein") return "Patient bewusstlos";
    if (p?.sichtung === "rot" || this.kritisch(e)) return "Patient kritisch";
    if (p?.bw === "getruebt") return "Patient eingetrübt";
    return "Patient braucht einen Notarzt";
  }

  /**
   * Ticket 34: Der Pilot fragt den RTW, ob er gebraucht wird. Ja mit Grund, nein mit Storno (gilt, sobald es gesagt ist) –
   * oder noch nicht abschätzbar, solange die Besatzung nicht da ist bzw. noch untersucht (gleiche Zeit wie für ihre eigene Entscheidung).
   */
  private nahBedarfAntwort(rtw: SimFahrzeug, heli: SimFahrzeug | undefined): { text: string; aktion?: FunkAktion } {
    const hier = `Hier ${this.rufname(rtw)}`;
    const e = rtw.einsatzId ? this.einsatz(rtw.einsatzId) : undefined;
    if (!e) return { text: `${hier}, sind in keinem Einsatz, kommen` };
    const da = heli?.einsatzId === e.id && heli.phase === "vorOrt";
    const weiter = da ? "" : funkZufall([", bitte weiter zufahren", ", bitte weiter zu uns"]);
    if (e.gs || e.gsKind) return { text: `${hier}, ja, ihr werdet benötigt, mehrere Verletzte${weiter}, kommen` };
    const unterwegs = rtw.phase === "transport" || rtw.phase === "uebergabe" || rtw.phase === "rendezvous" || rtw.phase === "treffpunkt";
    if (!unterwegs && rtw.phase !== "vorOrt" && rtw.phase !== "warteKH") return { text: `${hier}, noch nicht abschätzbar, sind selbst noch nicht beim Patienten${weiter}, kommen` };
    const nein = (grund: string) => {
      const text = `${hier}, nein, ${grund ? `${grund}, ` : ""}ihr werdet nicht benötigt`;
      if (da || heli?.einsatzId !== e.id) return { text: `${text}, kommen` };
      return { text: `${text}, Storno für euch, kommen`, aktion: "naStornoPilot" as const };
    };
    if (e.todFestgestellt) return nein("Patient verstorben");
    if (rtw.phase === "uebergabe") return nein("sind schon im Krankenhaus");
    // ein anderer Notarzt ist schon beim Patienten: der Hubschrauber lohnt sich nur noch für den raschen Transport
    if (this.einsatzFz(e).some((x) => x !== heli && this.mitNotarzt(x) && (this.beimPatienten(e, x) || x.phase === "transport"))) {
      if (unterwegs) return nein("sind schon mit dem Notarzt unterwegs ins Krankenhaus");
      if (!this.zeitkritisch(e)) return nein("Notarzt ist schon bei uns");
      return { text: `${hier}, ja, Notarzt ist schon bei uns, brauchen euch für den raschen Transport${weiter}, kommen` };
    }
    const p = e.wahr.lage?.patienten[0];
    if (!unterwegs && e.naEntscheidUm != null && this.state.zeit < e.naEntscheidUm && !(p && istStillstand(p)))
      return { text: `${hier}, noch nicht abschätzbar, ${funkZufall(["sind gerade erst in der Untersuchung", "haben gerade erst mit der Untersuchung begonnen"])}${weiter}, kommen` };
    if (!this.naUnnoetig(e)) return { text: `${hier}, ja, ${this.naGrund(e)}, ihr werdet benötigt${rtw.phase === "transport" ? ", sind schon mit dem Patienten unterwegs" : weiter}, kommen` };
    return nein(this.stornoGrund(e).replace(/,? ?kein Notarzt erforderlich$/, ""));
  }

  /** NEF/NAH unterwegs, aber kein Notarzt nötig → die Besatzung storniert ihn selbst über Funk (LEO hört mit) */
  private naStornoWennUnnoetig(e: Einsatz, fz: SimFahrzeug): void {
    if (!this.transportfaehig(fz) || !this.naUnnoetig(e)) return;
    const naUnterwegs = this.einsatzFz(e).filter((x) => (x.kategorie === "NEF" || fliegt(x)) && x.phase !== "vorOrt" && x.phase !== "treffpunkt");
    for (const na of naUnterwegs) this.naStornoFunk(e, this.sprecher(e, fz), na);
  }

  /**
   * „Reicht nicht immer“ (Paul 12.11.2026): Ist die passende Kompetenz beim Patienten (z. B. NKV mit Esketamin), zeigt
   * sich nach einigen Minuten, ob die Maßnahmen reichen. Wenn nicht, fordert die Besatzung einen Notarzt nach.
   */
  private reichtNichtPruefen(e: Einsatz, t: number): void {
    const lf = e.wahr.lage?.fall;
    if (!lf?.reichtNicht || e.gs || e.gsKind || e.fremd) return;
    const stufe = brauchtVon(lf);
    if (stufe === "NA") return;
    if (lf.reichtNichtUm == null) {
      const k = this.kompetenzVorOrt(e);
      if (k && kompetenzRang(k) >= kompetenzRang(stufe) && k !== "NA") lf.reichtNichtUm = t + rnd(5, 10) * MIN;
      return;
    }
    if (t < lf.reichtNichtUm || lf.reichtNichtGemeldet) return;
    lf.reichtNichtGemeldet = true;
    if (this.kompetenzVorOrt(e) === "NA") return;
    const fz = this.einsatzFz(e).find((x) => this.beimPatienten(e, x) && this.transportfaehig(x)) ?? this.einsatzFz(e).find((x) => this.beimPatienten(e, x));
    if (!fz) return;
    this.log(e, `${fz.funkrufname}: Maßnahmen reichen nicht aus – Notarzt nötig`);
    const fehlt = this.fehlendeKraefte(e);
    if (fehlt.na <= 0) return;
    this.nachfordern(e, fz, { na: fehlt.na, rtw: 0, bit: 0 });
    this.fzRuft(this.sprecher(e, fz), e, "nachforderung", `${MASSNAHME_REICHT_NICHT[stufe] ?? "unsere Maßnahmen reichen nicht aus"}, benötigen zusätzlich einen Notarzt`);
  }

  /** Zeit für die Notarzt-Entscheidung gekommen (ohne eigene Lagemeldung): nachfordern bzw. stornieren */
  private naEntscheiden(e: Einsatz, t: number): void {
    if (e.naEntschieden || e.naEntscheidUm == null || t < e.naEntscheidUm || e.gs || e.gsKind || e.fremd) return;
    if (e.lageGeplant) return; // kommt mit der Lagemeldung
    e.naEntschieden = true;
    const fz = this.einsatzFz(e).find((x) => this.transportfaehig(x) && ["vorOrt", "suche"].includes(x.phase));
    if (!fz) return;
    this.naStornoWennUnnoetig(e, fz);
    const fehlt = this.fehlendeKraefte(e);
    if ((fehlt.nfs ?? 0) > 0 && !(e.nachforderungen ?? []).some((n) => n.art === "NFS" && !n.erledigt)) {
      this.nachfordern(e, fz, { na: 0, rtw: 0, bit: 0, nfs: 1 });
      this.ohneNaEinplanen(e, true);
      this.fzRuft(this.sprecher(e, fz), e, "nachforderung", "Frage: ist ein NEF oder RTW-C verfügbar");
      return;
    }
    if (fehlt.na <= 0 || (e.nachforderungen ?? []).some((n) => n.art === "NA" && !n.erledigt)) return;
    this.nachfordern(e, fz, { na: fehlt.na, rtw: 0, bit: 0 });
    this.ohneNaEinplanen(e, true);
    const heli = this.heliFrageFuer(e);
    if (heli) e.heliFrage = heli;
    const sprecher = this.sprecher(e, fz);
    this.fzRuft(sprecher, e, "nachforderung", `benötigen zusätzlich einen Notarzt${heli ? `, Frage: ist der ${heli} verfügbar` : ""}`);
  }

  /** Fragt die Besatzung nach dem Hubschrauber? (Notarzt nötig, kein freies NEF in der Nähe, ein Hubschrauber frei und Flugwetter) */
  private heliFrageFuer(e: Einsatz): string | null {
    const ort = e.wahr;
    const km = (x: SimFahrzeug) => distanceM(x, ort) / 1000;
    const alle = Object.values(this.state.fahrzeuge);
    const nef = alle.filter((x) => x.kategorie === "NEF" && !x.ersatzFuer && this.verfuegbar(x)).map(km).sort((a, b) => a - b)[0] ?? Infinity;
    const nah = alle.filter((x) => fliegt(x) && this.verfuegbar(x) && !this.flugHindernis(x)).sort((a, b) => km(a) - km(b))[0];
    if (!nah || km(nah) > 80) return null;
    const zeitkritisch = this.kritisch(e) || /schlaganfall|insult|stroke|polytrauma|schädel|stemi|infarkt|herzinfarkt/i.test(`${e.wahr.verdacht ? buchungName(e.wahr.verdacht) : ""} ${e.wahr.lage?.fall?.kern ?? ""}`);
    return nef > 25 || (zeitkritisch && nef > 12) ? this.rufname(nah) : null;
  }

  /** Nicht jede Besatzung meldet vollständig: BEL fast immer, NEF meist, RTW öfter nicht, KTW am öftesten – dann muss LEO nachfragen */
  private unvollstaendig(text: string, fz: SimFahrzeug): string {
    if (this.settings.funkUnvollstaendig === false) return text;
    const typ = fz.rmTyp.toUpperCase();
    const p = typ === "BEL" || /ÖBB/.test(typ) ? 0.02 : fz.kategorie === "NEF" || fliegt(fz) ? 0.12 : fz.kategorie === "RTW" ? 0.25 : 0.4;
    // an Kommas trennen – aber nicht innerhalb von Klammern („Feuerwehr (Tragehilfe, Treppe)“)
    const teile: string[] = [];
    let tiefe = 0;
    let akt = "";
    for (const c of text) {
      if (c === "(") tiefe++;
      if (c === ")") tiefe = Math.max(0, tiefe - 1);
      if (c === "," && tiefe === 0) {
        teile.push(akt.trim());
        akt = "";
      } else akt += c;
    }
    if (akt.trim()) teile.push(akt.trim());
    if (teile.length < 3 || Math.random() >= p) return text;
    // weggelassen wird nur Beschreibendes – nie der Patient selbst, eine Anforderung, ein Storno oder eine Frage
    const kand = teile.map((_, i) => i).filter((i) => i > 0 && !/benötig|storn|bitte|frage|feuerwehr|polizei|bergrettung|wasserrettung|vor ort|reanimation|verstorben|betroffen|rot|gelb|grün/i.test(teile[i]));
    if (!kand.length) return text;
    const weg = kand[Math.floor(Math.random() * kand.length)];
    return teile.filter((_, i) => i !== weg).join(", ");
  }

  /** RTW storniert den Notarzt direkt über Funk; der Notarzt fragt, ob LEO mitgehört hat */
  private naStornoFunk(e: Einsatz, rtw: SimFahrzeug, na: SimFahrzeug): void {
    const r = this.rufname(rtw);
    const n = this.rufname(na);
    const grund = this.stornoGrund(e);
    this.log(e, `${r} storniert ${n} (kein Notarzt nötig)`);
    // Hubschrauber mit echtem Piloten: der RTW ruft ihn – antworten muss der Pilot selbst (nie die KI für ihn)
    if (na.pilot) {
      this.rtwRuftPilot(e, rtw, na, `Hier ${r}, ${grund}, das wäre ein Storno für euch, kommen`, "naStornoPilot");
      return;
    }
    this.fzFunk(
      rtw,
      na,
      e,
      [
        { von: r, text: `${n} von ${r}, kommen` },
        { von: n, text: `Hier ${n}, kommen` },
        { von: r, text: `Hier ${r}, ${grund}, das wäre ein Storno für euch, kommen` },
        { von: n, text: `Hier ${n}, Storno verstanden, frage LEO mitgehört, kommen`, aktion: "nefStorno" },
      ],
      { von: n, text: `LEO von ${n}, Storno durch ${r} mitgehört, kommen?` },
    );
  }

  /**
   * Wartet die Besatzung vor Ort auf die nötige Kompetenz (Notarzt, ACN, NFS)? Regeln Paul 12.11.2026 (Beta 48):
   * - Notarzt ist da und versorgt noch: warten, bis er entschieden hat (höchstens 25 Minuten).
   * - Kompetenz vor Ort reicht: nicht warten.
   * - Hubschrauber kommt: immer warten (nur ein Storno beendet das) – kein Rendezvous.
   * - ROT, NEF kommt am Weg ins Krankenhaus entgegen (Treffpunkt möglich): sofort losfahren, Rendezvous.
   * - ROT, Einheit nicht am Weg: warten, solange sie höchstens etwa 130 % der Fahrzeit ins Krankenhaus braucht; sonst
   *   losfahren („wir sind schneller im KH als das NEF bei uns“) – das NEF kann storniert werden.
   * - nicht ROT: höchstens 30 Minuten warten, dann Rendezvous, wenn ein Treffpunkt am Weg geht, sonst ohne los
   *   („… kann storniert werden“).
   * - nichts alarmiert: nachgefordert ist schon; nach 10 Minuten ohne Antwort bzw. nach „keiner verfügbar“ fährt sie los.
   */
  private wartetAufNotarzt(fz: SimFahrzeug, e: Einsatz, t: number): boolean {
    if (e.gs || e.gsKind || e.fremd || !this.transportfaehig(fz)) return false;
    // Spieler-NAH hat entschieden: er fliegt den Patienten bzw. sein Notarzt fährt im RTW mit – niemand wartet auf einen Notarzt (Paul 18.11.2026)
    const sp = this.einsatzFz(e).find((x) => x.pilot?.plan && (x.pilot.plan.art === "transport" || (x.pilot.plan.art === "uebergabe" && x.pilot.plan.naMit)));
    if (sp) {
      e.naWarten = null;
      return false;
    }
    // Ticket 21: der (Computer-)NAH fliegt den Patienten – der RTW übergibt, niemand wartet auf einen Notarzt
    const nahFliegt = (e.nahEntscheid && this.state.fahrzeuge[e.nahEntscheid]) || this.einsatzFz(e).find((x) => x.id !== fz.id && fliegt(x) && !x.pilot && x.begleitet);
    if (nahFliegt && nahFliegt.id !== fz.id) {
      e.naWarten = null;
      return false;
    }
    // mehrere Patienten (Paul 19.11.2026): der RTW, der den Notarzt nachgefordert hat, hat den kritischen Patienten – er wartet
    // auf den Notarzt bzw. fährt zum Rendezvous; die anderen RTW fahren mit ihren Patienten, ohne auf den Notarzt zu warten
    if (this.naRtwAnderer(e, fz)) return false;
    const naDa = this.einsatzFz(e).filter((x) => x.id !== fz.id && this.mitNotarzt(x) && ["vorOrt", "warteKH", "treffpunkt"].includes(x.phase));
    if (naDa.length) {
      if (naDa.some((x) => x.phase === "vorOrt") && (!e.naWarten || t - e.naWarten.seit < 25 * MIN)) {
        e.naWarten ??= { seit: t, gemeldet: true };
        return true;
      }
      e.naWarten = null;
      return false;
    }
    if (this.mitNotarzt(fz) || e.naStorniert || e.naFreigegeben) return false;
    // was braucht der Patient? Fälle aus dem Katalog nach Kompetenz, sonst nach dem Notarzt-Bedarf der Lage
    const braucht: Kompetenz | null = this.brauchtJetzt(e) ?? (this.bedarfVon(e).na > 0 ? "NA" : null);
    const vorOrt = this.kompetenzVorOrt(e);
    if (braucht && vorOrt && kompetenzRang(vorOrt) >= kompetenzRang(braucht)) {
      e.naWarten = null;
      return false;
    }
    const offen = (e.nachforderungen ?? []).some((n) => (n.art === "NA" || n.art === "NFS") && !n.erledigt);
    const noetig = !!braucht || offen || !!e.naAngekuendigt;
    if (!noetig) return false;
    const ziel = braucht ?? "NA";
    // wer bringt die Kompetenz noch? (NEF, Hubschrauber, ACN, RTW-C …)
    const kommt = this.einsatzFz(e)
      .filter((x) => x.id !== fz.id && this.kommtNoch(e, x))
      .filter((x) => {
        const k = this.kompetenzVon(x);
        return !!k && kompetenzRang(k) >= kompetenzRang(ziel);
      });
    const w = (e.naWarten ??= { seit: t, gemeldet: false });
    const eta = (x: SimFahrzeug) => this.etaZumPatienten(x, e, t);
    const wen = (x: SimFahrzeug) => (this.mitNotarzt(x) ? "den Notarzt" : x.rmTyp === "ACN" ? "die ACN" : this.rufname(x));
    const melden = () => {
      if (w.gemeldet || t - w.seit < 2 * MIN || !kommt.length) return;
      w.gemeldet = true;
      const erster = kommt.slice().sort((a, b) => eta(a) - eta(b))[0];
      const m = eta(erster);
      this.log(e, `${fz.funkrufname} wartet auf ${kommt.map((x) => x.funkrufname).join(", ")}`);
      this.fzRuft(fz, e, "info", `Patient versorgt und transportbereit, warten auf ${wen(erster)}${m > 0 && m < 120 * MIN ? `, ${this.mitNotarzt(erster) ? "er ist" : "Eintreffen"} in ca. ${minutenWort(Math.max(1, Math.round(m / MIN)))}${this.mitNotarzt(erster) ? " da" : ""}` : ""}`);
    };
    if (kommt.length) {
      // Hubschrauber: immer warten, bis er da ist (oder storniert wird)
      if (kommt.some((x) => fliegt(x))) {
        melden();
        return true;
      }
      const naechste = kommt.slice().sort((a, b) => eta(a) - eta(b))[0];
      // Rendezvous nur mit einem NEF, das den Notarzt schon an Bord hat (nicht beim Abholen im Krankenhaus)
      const nef = kommt.find((x) => x.kategorie === "NEF" && !fliegt(x) && x.phase !== "naAbholung" && x.phase !== "naEinstieg");
      const rot = e.wahr.lage?.patienten[0]?.sichtung === "rot";
      // Rendezvous steht: der RTW fährt los
      if (e.rendezvous && e.rendezvous.status === "anfahrt" && e.rendezvous.rtwId === fz.id) {
        e.naWarten = null;
        return false;
      }
      // Ticket 13 (Paul 18.11.2026): zwei RTW (zwei Patienten) warten auf dasselbe NEF – ein Rendezvous gilt, der andere RTW
      // macht kein neues aus (früher überschrieben sie sich gegenseitig, alle 1–2 Minuten ein neuer Treffpunkt am Funk)
      const rvAnderer = !!e.rendezvous && e.rendezvous.status !== "fertig" && e.rendezvous.rtwId !== fz.id;
      const rvMoeglich = !!nef && this.settings.rendezvous !== false && !rvAnderer;
      if (rot) {
        melden();
        // ROT: gleich schauen, ob das NEF am Weg ins Krankenhaus entgegenkommt
        if (rvMoeglich && !w.rv) {
          w.rv = "rechnet";
          void this.rendezvousRechnen(e, fz, nef!);
          return true;
        }
        if (w.rv === "rechnet") return true;
        // nicht am Weg: warten, solange die Einheit höchstens etwa 130 % der Fahrzeit ins Krankenhaus braucht
        const kh = this.khFahrzeit(fz, e);
        if (!kh || eta(naechste) <= 1.3 * kh) return true;
        this.losOhne(e, fz, kommt, "schneller");
        return false;
      }
      // nicht ROT: höchstens 30 Minuten warten
      melden();
      if (t - w.seit < 30 * MIN) return true;
      if (rvMoeglich && !w.rv) {
        w.rv = "rechnet";
        void this.rendezvousRechnen(e, fz, nef!);
        return true;
      }
      if (w.rv === "rechnet") return true;
      this.losOhne(e, fz, kommt, "dreissig");
      return false;
    }
    // niemand kommt: nachgefordert wurde mit der Lagemeldung bzw. Notarzt-Entscheidung
    const nurNfs = ziel === "NFS";
    if (e.naKeiner) {
      if (t - e.naKeiner.seit < 10 * MIN) return true;
    } else {
      if (!w.gemeldet && t - w.seit > 3 * MIN && !offen) {
        w.gemeldet = true;
        this.fzRuft(fz, e, "nachforderung", nurNfs ? "Patient transportbereit, Frage: ist ein NEF oder RTW-C verfügbar" : "Patient transportbereit, benötigen Notarzt, wann können wir damit rechnen");
      }
      // keine Antwort, nichts geschickt: nach 10 Minuten ohne los (Paul 12.11.2026: wie bei „keiner verfügbar“)
      if (t - w.seit < 10 * MIN) return true;
    }
    this.losOhne(e, fz, [], nurNfs ? "ohneNfs" : "ohneNa");
    return false;
  }

  /**
   * Geschätzte Zeit, bis ein Fahrzeug beim Patienten ist (ms): auf Anfahrt das Ende der Fahrt; beim Ausrücken bzw. beim
   * Abholen des Notarztes im Krankenhaus kommt die Fahrt zum Einsatzort dazu (Luftlinie × 1,35 mit Blaulicht ≈ 70 km/h).
   */
  private etaZumPatienten(fz: SimFahrzeug, e: Einsatz, t: number): number {
    const rest = fz.phaseEnde ? Math.max(0, fz.phaseEnde - t) : 0;
    const ort: LatLon = e.adresse ?? e.wahr;
    const fahrt = (von: LatLon) => ((distanceM(von, ort) * 1.35) / (70 / 3.6)) * 1000;
    switch (fz.phase) {
      case "anfahrt":
      case "rendezvous":
      case "bereitstellung":
        return rest;
      case "ausruecken":
        return rest + fahrt(fz);
      case "naAbholung":
        return rest + 3 * MIN + fahrt(this.naKh(fz) ?? fz);
      case "naEinstieg":
        return rest + fahrt(this.naKh(fz) ?? fz);
      default:
        return fahrt(fz);
    }
  }

  /**
   * Die Besatzung fährt ohne die erwartete Einheit los: schneller im KH als die Einheit bei uns (ROT), nach 30 Minuten
   * Warten (stabil) oder weil keine kommt. Offene Nachforderungen (NA/NFS) sind damit hinfällig.
   */
  private losOhne(e: Einsatz, fz: SimFahrzeug, kommt: SimFahrzeug[], grund: "schneller" | "dreissig" | "ohneNa" | "ohneNfs"): void {
    e.naWarten = null;
    e.naAngekuendigt = null;
    for (const n of e.nachforderungen ?? []) if ((n.art === "NA" || n.art === "NFS") && !n.erledigt) n.erledigt = true;
    const kh = this.khFuerTransport(e);
    const einheit = kommt.slice().sort((a, b) => (a.phaseEnde ?? 0) - (b.phaseEnde ?? 0))[0];
    const name = einheit ? (this.mitNotarzt(einheit) && einheit.kategorie === "NEF" ? "das NEF" : this.rufname(einheit)) : "";
    if (grund === "schneller") {
      this.log(e, `${fz.funkrufname} fährt los – mit dem Patienten schneller ${khWo(kh)} als ${einheit?.funkrufname ?? "die Einheit"} am Einsatzort`);
      this.fzRuft(fz, e, "info", `wir sind mit dem Patienten schneller ${khWo(kh)} als ${name} bei uns, fahren los, ${einheit ? this.rufname(einheit) : "die Einheit"} kann storniert werden`);
    } else if (grund === "dreissig") {
      this.log(e, `${fz.funkrufname} fährt nach 30 Minuten Warten ohne ${einheit?.funkrufname ?? "Einheit"} los`);
      this.fzRuft(fz, e, "info", `warten jetzt seit 30 Minuten, fahren mit dem Patienten ${khWohin(kh)} los, ${einheit ? this.rufname(einheit) : "die Einheit"} kann storniert werden`);
    } else {
      this.log(e, `${fz.funkrufname} fährt ohne ${grund === "ohneNfs" ? "NEF/RTW-C" : "Notarzt"} los`);
      this.fzRuft(fz, e, "info", grund === "ohneNfs" ? "fahren jetzt mit dem Patienten los" : "fahren ohne Notarzt los");
    }
  }

  /**
   * Antwort in der Phase „ausrücken“ (Ticket 14): ehrlich „noch auf der Dienststelle“ bzw. „holen den Notarzt ab“,
   * Eintreffen = restliche Ausrückzeit + grob geschätzte Anfahrt (Straße ≈ 1,35 × Luftlinie)
   */
  private nochAufWache(fz: SimFahrzeug, e: Einsatz | undefined, hier: string): string {
    const rest = fz.phaseEnde ? Math.max(0, fz.phaseEnde - this.state.zeit) : 60_000;
    const umweg = this.naUmweg(fz);
    const von = umweg?.start ?? fz;
    const ziel = e?.adresse ?? e?.wahr;
    const blau = e ? this.faktor(e) < 1 : false;
    const fahrt = fliegt(fz)
      ? (ziel ? distanceM(fz, ziel) / (this.settings.nahGeschwindigkeit / 3.6) * 1000 + 90_000 : 0)
      : (ziel ? ((distanceM(von, ziel) * 1.35) / ((blau ? 70 : 55) / 3.6)) * 1000 : 0) + (umweg ? umweg.sek * 1000 : 0);
    const min = Math.max(1, Math.round((rest + fahrt) / MIN));
    const was = umweg ? `rücken gleich aus, holen noch den Notarzt ${khWo(this.naKh(fz))} ab` : fz.status === "alarmFunk" ? "fahren gleich los" : "sind noch auf der Dienststelle, rücken gleich aus";
    return `${hier}, ${was}, Eintreffen in ca. ${min} Minute${min === 1 ? "" : "n"}, kommen`;
  }

  /** Geschätzte Fahrzeit des RTW vom Einsatzort ins geeignete Krankenhaus (gebucht, sonst der Vorschlag der Zuweisung) */
  private khFahrzeit(fz: SimFahrzeug, e: Einsatz): number {
    const kh = this.khFuerTransport(e);
    if (!kh) return 0;
    // Straße ≈ 1,35 × Luftlinie; mit Blaulicht im Schnitt ca. 70 km/h, sonst 55 km/h
    const kmh = this.kritisch(e) ? 70 : 55;
    return ((distanceM(fz, kh) * 1.35) / (kmh / 3.6)) * 1000;
  }

  /** Krankenhaus für den Transport: gebucht, sonst das, das die Zuweisung vorschlagen würde */
  private khFuerTransport(e: Einsatz): Hospital | undefined {
    if (e.kh) {
      const h = store.get("hospitals", e.kh.hospitalId) as Hospital | undefined;
      if (h) return h;
    }
    const kind = (e.wahr.lage?.patienten[0]?.alter ?? e.wahr.patientAlter) < 15;
    return this.naechstesKh(e.wahr, this.verdacht(e), this.patientRot(e), kind, false, this.cacVorrang(e));
  }

  /**
   * Treffpunkt auf der Strecke des RTW ins Krankenhaus: die erste Stelle, die das NEF (von dort, wo es jetzt ist)
   * nicht später erreicht als der RTW. Gibt es keine (Gegenrichtung) oder erst kurz vor dem Krankenhaus, kein Rendezvous.
   */
  private async rendezvousRechnen(e: Einsatz, rtw: SimFahrzeug, nef: SimFahrzeug): Promise<void> {
    const w = e.naWarten;
    const kh = this.khFuerTransport(e);
    if (!w || !kh) {
      if (w) w.rv = "nein";
      return;
    }
    let route: Route;
    try {
      route = await this.strassenRoute({ lat: rtw.lat, lon: rtw.lon }, kh);
    } catch {
      w.rv = "nein";
      return;
    }
    // inzwischen da, storniert oder fertig – oder hat schon ein anderer RTW ein Rendezvous mit dem NEF?
    if (e.rendezvous && e.rendezvous.status !== "fertig" && e.rendezvous.rtwId !== rtw.id) {
      if (e.naWarten === w) w.rv = null;
      return;
    }
    if (e.naWarten !== w || rtw.einsatzId !== e.id || nef.einsatzId !== e.id || nef.phase === "vorOrt") {
      if (e.naWarten === w) w.rv = null;
      return;
    }
    const f = this.settings.sondersignalFaktor;
    const kmhNef = 75;
    const punkt = rendezvousPunkt(route.coords, route.times.map((x) => x * (this.kritisch(e) ? f : 1)), { lat: nef.lat, lon: nef.lon }, kmhNef * (1 / f));
    if (!punkt) {
      w.rv = "nein";
      this.log(e, `Kein Rendezvous mit ${nef.funkrufname} möglich (nicht am Weg ins Krankenhaus)`);
      return;
    }
    // am Funk ein einfacher, aber genauer Begriff (größere Orte mit Straße – Paul 15.11.2026)
    const label = await treffpunktGenau(punkt);
    if (e.naWarten !== w || rtw.einsatzId !== e.id || nef.einsatzId !== e.id || (e.rendezvous && e.rendezvous.status !== "fertig" && e.rendezvous.rtwId !== rtw.id)) {
      if (e.naWarten === w) w.rv = null;
      return;
    }
    e.rendezvous = { rtwId: rtw.id, nefId: nef.id, punkt: { ...punkt, label }, status: "anfahrt", bis: null };
    w.rv = null;
    this.log(e, `Rendezvous ${rtw.funkrufname} – ${nef.funkrufname}: ${label}`);
    this.fahre(nef, punkt, "rendezvous", true);
    const sp = this.sprecher(e, rtw);
    const r = this.rufname(sp);
    const n = this.rufname(nef);
    // Paul 15.11.2026: das machen die Fahrzeuge untereinander aus – am Funk ein einfacher Begriff, der genaue Punkt bleibt im System
    if (Math.random() < 0.5) {
      // das NEF fragt nach dem Standort und schlägt den Treffpunkt vor
      this.fzFunk(nef, sp, e, [
        { von: n, text: `${r} von ${n}, kommen` },
        { von: r, text: `Hier ${r}, kommen` },
        { von: n, text: `Hier ${n}, Frage, wo ist gerade euer Standort?` },
        { von: r, text: `Hier ${r}, befinden uns gerade ${standortText(rtw)}, kommen` },
        { von: n, text: `Hier ${n}, verstanden, dann bitte um Rendezvous ${label}, kommen` },
        { von: r, text: `Hier ${r}, Rendezvous ${label} verstanden, kommen` },
        { von: n, text: `Hier ${n}, Ende` },
      ]);
    } else {
      this.fzFunk(sp, nef, e, [
        { von: r, text: `${n} von ${r}, kommen` },
        { von: n, text: `Hier ${n}, kommen` },
        { von: r, text: `Hier ${r}, fahren mit dem Patienten Richtung ${kh.kurzname || kh.name} los, Frage, Rendezvous ${label} möglich, kommen` },
        { von: n, text: `Hier ${n}, Rendezvous ${label} möglich, kommen` },
        { von: r, text: `Hier ${r}, verstanden, Ende` },
      ]);
    }
    this.emit();
  }

  /**
   * Bodenfahrzeug ruft den Hubschrauber eines Piloten („C2 von 69/061, kommen“) und sagt ihm danach text – sobald der
   * Pilot sich meldet (er spricht selbst). Meldet er sich nicht (3 Rufe), bittet das Fahrzeug die Leitstelle, es weiterzugeben.
   */
  private rtwRuftPilot(e: Einsatz, rtw: SimFahrzeug, heli: SimFahrzeug, text: string, aktion?: FunkAktion): void {
    const offen = this.state.funkGespraeche?.find((g) => g.mensch && g.status !== "ende" && g.fzId === heli.id && g.an?.fzId === rtw.id);
    const g = offen ?? this.neuesGespraech(heli, e, "mensch");
    g.mensch = true;
    g.an = { fzId: rtw.id, funkname: this.rufname(rtw) };
    g.fuehrer = { ...this.funkErzeuger(e) };
    const kv = this.kanalVon(e);
    if (kv) g.kanal = kv;
    else delete g.kanal;
    g.rtwWill = { text, aktion, versuche: 1 };
    g.ablauf = [{ von: this.rufname(rtw), text: `${this.rufname(heli)} von ${this.rufname(rtw)}, kommen` }];
    g.echtNaechster = Date.now();
    g.echtLetzt = Date.now();
    this.funkUhrAn();
  }

  /** Warum die Besatzung den Notarzt storniert (aus der Lage, nicht fest „stabil“) */
  private stornoGrund(e: Einsatz): string {
    const p = e.wahr.lage?.patienten[0];
    if (!p) return "kein Notarzt erforderlich";
    if (p.sichtung === "gruen") return "Patient stabil";
    if (p.bw === "ja" && p.at === "normal") return "Patient wach, Atmung unauffällig, kein Notarzt erforderlich";
    return "kein Notarzt erforderlich";
  }

  /** Fallkatalog: fehlt der nötige Notarzt, verschlechtert sich der Patient nach der Zeit aus dem Fall */
  private ohneNaEinplanen(e: Einsatz, fehltNa: boolean): void {
    const l = e.wahr.lage;
    const lf = l?.fall;
    if (!l || !lf || !fehltNa || lf.ohneNaGeplant) return;
    const fv = fallVorlage(lf.id);
    const v = fv ? fallVariante(fv, lf.variante) : undefined;
    if (!v?.ohneNa) return;
    lf.ohneNaGeplant = true;
    const p0 = l.patienten[0];
    const o = v.ohneNa;
    l.ereignisse.push({ um: this.state.zeit + o.nachMin * MIN, art: "verschlechterung", patient: 1, bw: o.bw ?? p0.bw, at: o.at ?? p0.at, eingetreten: false, sichtung: o.sichtung, kern: o.lage, braucht: o.braucht ?? (o.na ? brauchtAusNa(o.na) : undefined), variante: v.id, nurOhneNa: true });
    l.ereignisse.sort((x, y) => x.um - y.um);
  }

  /** Möchte der Patient nicht mitfahren? Je Einsatz einmal gewürfelt, damit der Pilot dasselbe erfährt wie später das Team */
  private reversWuerfeln(e: Einsatz): boolean {
    const f = this.settings.revers === "aus" ? 0 : this.settings.revers === "selten" ? 0.5 : 1;
    return (e.wahr.reversWunsch ??= Math.random() < (this.fallVar(e)?.revers ?? 0) * f);
  }

  /** Aktuelle Variante eines Katalog-Falls */
  private fallVar(e: Einsatz): FallVariante | undefined {
    const lf = e.wahr.lage?.fall;
    const fv = lf ? fallVorlage(lf.id) : undefined;
    return fv && lf ? fallVariante(fv, lf.variante) : undefined;
  }

  // ------------------------------------------------------------------ Großschaden
  //
  // Ab 6 Betroffenen (NF5): Schnelleinsatzgruppe (1 BEL, 2 NEF, 3 RTW) zum Berufungsort, alle weiteren Fahrzeuge in den
  // Bereitstellungsraum (BR). Das erste Fahrzeug gibt die Sichtmeldung und übernimmt die Einsatzleitung, nach ein paar
  // Minuten folgt die Lagemeldung. Danach meldet die Einsatzleitung die Patienten einzeln (Sichtung, Verletzungsmuster,
  // Alter); jeder Patient wird ein eigener (verborgener) Einsatz, den die Leitstelle bucht. Den Abtransport plant die
  // Einsatzleitung selbst (rot: RTW + Notarzt bzw. Hubschrauber, gelb: RTW-C, grün: KTW/RTW) und ruft Fahrzeuge aus dem
  // BR per Sammelfunk ab. Erst wenn mehr gebraucht wird, als da ist, kommt eine Nachforderung an die Leitstelle.

  /** laufende Großschäden (erster Notruf des Ereignisses) */
  grossschaeden(): Einsatz[] {
    return this.state.einsaetze.filter((e) => !!e.wahr.gs && !e.gsKind && !e.gsZu && e.zustand !== "abgeschlossen");
  }

  /** Was der Einsatz laut Lage (Wahrheit) braucht */
  partnerBedarf(e: Einsatz): PartnerGrund[] {
    if (e.gsKind) return [];
    // Großschaden: Feuerwehr, Polizei, Krisenintervention laut Ereignis (die Patienten warten einzeln auf die Feuerwehr)
    const g = e.wahr.gs ?? (e.gsZu ? this.einsatz(e.gsZu)?.wahr.gs : undefined);
    if (g) return g.partner.map((art) => ({ art, grund: art === "fw" ? "Großschaden – Rettung, Brandschutz, Absicherung" : art === "pol" ? "Großschaden – Absperrung, Verkehr" : "Betreuung unverletzter Betroffener" }));
    const fv = this.fallVar(e);
    const w = e.wahr.abfrage;
    const ortKat = w?.szenario?.ortKat ?? e.flughafen?.ortKat;
    if (fv) return ortPartner(fv.partner ?? [], ortKat, thema(w?.kapitel));
    const name = `${findCode(e.wahr.code)?.beschreibung ?? ""} ${store.schema?.codes[w?.code ?? e.wahr.code]?.name ?? ""}`;
    return ortPartner(partnerNoetig(w?.kapitel, w?.antworten ?? {}, name, { ortArt: w?.szenario?.ortArt, ortUnbekannt: w?.ortUnbekannt }), ortKat, thema(w?.kapitel));
  }

  /** Was der Disponent aus Abfrage und Code erkennen kann (Knopf leuchtet, Bereitstellungsraum) */
  partnerErkannt(e: Einsatz): PartnerGrund[] {
    const a = e.anruf;
    const name = `${findCode(e.code ?? undefined)?.beschreibung ?? ""} ${store.schema?.codes[e.code ?? ""]?.name ?? ""}`;
    const w = e.wahr.abfrage;
    const erkannt = partnerNoetig(a?.kapitel, a?.antworten ?? {}, name, { ortArt: a?.antworten && Object.keys(a.antworten).length ? w?.szenario?.ortArt : undefined, ortUnbekannt: w?.ortUnbekannt });
    // der Ort ist erkennbar, sobald der Disponent die Adresse (an einem echten Ort) eingetragen hat
    const amOrt = typeof e.adresse?.lat === "number" ? ortAnStelle(e.adresse.lat, e.adresse.lon) : null;
    return ortPartner(erkannt, amOrt?.kat, thema(a?.kapitel));
  }

  /** Partner, die laut Lage gebraucht werden, aber noch nicht angefordert sind */
  partnerFehlt(e: Einsatz): PartnerGrund[] {
    return this.partnerBedarf(e).filter((x) => !e.partner?.[x.art]);
  }

  /** Ohne diese Partner kann der Rettungsdienst nicht arbeiten (noch nicht da bzw. Einsatzort nicht gesichert) */
  partnerBlockiert(e: Einsatz): PartnerGrund[] {
    return this.partnerBedarf(e).filter((x) => x.blockiert && (!e.partnerDa?.[x.art] || (x.eigenschutz && !e.boSicher)));
  }

  /** Fahrzeuge der Partner in diesem Einsatz */
  partnerVon(e: Einsatz): PartnerFz[] {
    return (this.state.partnerFz ?? []).filter((u) => u.einsatzId === e.id);
  }

  /** Nächste Dienststelle der Organisation */
  private partnerStation(art: PartnerArt, ziel: LatLon): { id: string; name: string; lat: number; lon: number } | null {
    let best: { id: string; name: string; lat: number; lon: number } | null = null;
    let bd = Infinity;
    const amFh = amFlughafen(ziel);
    for (const st of store.list("stations")) {
      if (partnerArtVonTyp(st.typ) !== art) continue;
      // Betriebsfeuerwehr des Flughafens fährt nur am Gelände
      if (art === "fw" && !amFh && amFlughafen(st)) continue;
      const d = distanceM(st, ziel);
      if (d < bd) {
        bd = d;
        best = st;
      }
    }
    return best;
  }

  /** Dienststellen einer Organisation in der bespielten Funkgruppe */
  partnerStationenImGebiet(art: PartnerArt): { lat: number; lon: number }[] {
    const g = this.funkgruppe();
    return store.list("stations").filter((st) => partnerArtVonTyp(st.typ) === art && inFunkgruppe(g, st.lat, st.lon));
  }

  /** Partner-Organisation alarmieren: Fahrzeuge rücken von der nächsten Dienststelle aus */
  partnerAnfordern(id: string, art: PartnerArt): void {
    const e = this.einsatz(id);
    if (!e) return;
    e.partner ??= {};
    if (e.partner[art]) return;
    const t = this.state.zeit;
    e.partner[art] = t;
    const ziel: LatLon = e.adresse ?? e.wahr;
    // Krisenintervention: fährt von zu Hause los (irgendwo im Umkreis von 20 km)
    const st = art === "ki" ? null : this.partnerStation(art, ziel);
    const heim0 = st ? { lat: st.lat, lon: st.lon } : versetzt(ziel.lat, ziel.lon, art === "ki" ? rnd(2000, 20000) : rnd(6000, 12000), rnd(0, 360));
    const kurz = st ? kurzName(st.name, art) : art === "ki" ? "KIT" : PARTNER[art].name;
    // Krisenintervention: je nach Größe mehrere Leute, jede(r) fährt mit dem eigenen Auto von zu Hause
    const stufe = e.gs && !e.gs.aufgehoben ? e.gs.stufe : null;
    const n = art === "ki" ? (stufe === "NF30" ? 5 : stufe === "NF10" ? (Math.random() < 0.5 ? 3 : 4) : stufe === "NF5" ? 2 : 1) : PARTNER_ANZAHL[art];
    this.state.partnerFz ??= [];
    for (let i = 0; i < n; i++) {
      this.state.partnerZaehler = (this.state.partnerZaehler ?? 0) + 1;
      const heim = art === "ki" && i > 0 ? versetzt(ziel.lat, ziel.lon, rnd(2000, 20000), rnd(0, 360)) : heim0;
      this.state.partnerFz.push({
        id: `p${this.state.partnerZaehler}`,
        art,
        name: n > 1 ? `${kurz} ${i + 1}` : kurz,
        einsatzId: e.id,
        station: st?.name ?? PARTNER[art].name,
        heim,
        lat: heim.lat,
        lon: heim.lon,
        fahrt: null,
        blaulicht: false,
        phase: "ausruecken",
        // rücken innerhalb von 2 Minuten aus
        phaseEnde: art === "ki" ? t + rnd(3, 12) * MIN : t + rnd(0.7, 2) * MIN + i * rnd(5, 20) * 1000,
      });
    }
    this.log(e, `${PARTNER[art].name} alarmiert${st ? ` (${st.name}, ${n} Fahrzeug${n > 1 ? "e" : ""})` : n > 1 ? ` (${n} Fahrzeuge, jeweils von zu Hause)` : ""}`);
    if (art === "pol") this.bereitstellungPruefen(e, []);
    this.emit();
  }

  /**
   * Gewalt/Waffen bekannt: Bereitstellungsraum ca. 500 m vom Einsatzort festlegen (auf der Seite, von der die
   * Fahrzeuge kommen). Alle Nicht-Polizei-Fahrzeuge fahren zuerst dorthin.
   */
  private bereitstellungPruefen(e: Einsatz, fahrzeugIds: string[]): void {
    if (e.br || e.boSicher || !e.adresse || e.fremd) return;
    if (!this.partnerErkannt(e).some((x) => x.eigenschutz)) return;
    const pos = [...fahrzeugIds.map((id) => this.state.fahrzeuge[id]), ...this.einsatzFz(e)].filter((x): x is SimFahrzeug => !!x);
    let grad = rnd(0, 360);
    if (pos.length) {
      const lat = pos.reduce((a, x) => a + x.lat, 0) / pos.length;
      const lon = pos.reduce((a, x) => a + x.lon, 0) / pos.length;
      if (distanceM({ lat, lon }, e.adresse) > 300) grad = (Math.atan2((lon - e.adresse.lon) * Math.cos((e.adresse.lat * Math.PI) / 180), lat - e.adresse.lat) * 180) / Math.PI;
    }
    const p = versetzt(e.adresse.lat, e.adresse.lon, rnd(450, 550), grad + rnd(-20, 20));
    const richtung = ["nördlich", "nordöstlich", "östlich", "südöstlich", "südlich", "südwestlich", "westlich", "nordwestlich"][Math.round((((grad % 360) + 360) % 360) / 45) % 8];
    e.br = { lat: p.lat, lon: p.lon, label: `Bereitstellungsraum ca. 500 m ${richtung} vom Einsatzort` };
    this.log(e, `${e.br.label} – Rettungsdienst wartet dort auf Freigabe durch die Polizei`);
  }

  /** Partner-Fahrzeuge bewegen, eintreffen lassen und wieder heimschicken */
  private partnerTick(t: number): void {
    this.partnerUmgekehrt();
    const liste = this.state.partnerFz;
    if (!liste?.length) return;
    // Polizei meldet den Einsatzort als sicher
    for (const e of this.state.einsaetze) {
      if (e.boSicherUm && t >= e.boSicherUm) {
        e.boSicherUm = null;
        e.boSicher = t;
        this.log(e, "Polizei-Leitstelle: Einsatzort gesichert, Rettungsdienst kann zufahren");
        this.funk("Polizei-Leitstelle", e.id, `${e.nummer}: Einsatzort ist gesichert, Rettungsdienst kann zufahren`, "warnung");
        for (const fz of this.einsatzFz(e)) {
          if (fz.phase === "wartetBR" && e.adresse) this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
          else if (fz.phase === "vorOrt" && fz.phaseEnde !== null) fz.phaseEnde = Math.min(fz.phaseEnde, t + rnd(1, 3) * MIN);
        }
      }
    }
    for (const u of [...liste]) {
      if (u.phase === "routing") continue;
      this.position(u, t);
      const e = this.einsatz(u.einsatzId);
      const ziel: LatLon | null = e ? (e.adresse ?? e.wahr) : null;
      if (!e || !ziel) {
        if (u.phase !== "rueckfahrt") this.partnerHeim(u);
        else if (u.phaseEnde !== null && t >= u.phaseEnde) this.state.partnerFz = this.state.partnerFz!.filter((x) => x !== u);
        continue;
      }
      // Verbleib am Einsatzort: mit dem Rettungsdienst weg (Feuerwehr bleibt 10–20 Minuten länger)
      if (u.phase === "vorOrt" || u.phase === "wartetBR" || u.phase === "ausruecken" || u.phase === "anfahrt" || u.phase === "bereitstellung") {
        if (!this.rdNochDa(e, u, t)) {
          if (u.art === "fw" && u.phase === "vorOrt") {
            u.bleibtBis ??= t + rnd(10, 20) * MIN;
            if (t < u.bleibtBis) continue;
          }
          this.partnerHeim(u);
          continue;
        }
      }
      if (u.phase === "wartetBR" && e.boSicher) {
        this.partnerFahre(u, ziel, "anfahrt", true);
        continue;
      }
      if (u.phase === "amKH") {
        const fz = u.begleitet ? this.state.fahrzeuge[u.begleitet] : undefined;
        if (!fz || fz.einsatzId !== e.id || (fz.phase !== "transport" && fz.phase !== "uebergabe" && fz.phase !== "routing")) this.partnerHeim(u);
        continue;
      }
      if (u.phaseEnde === null || t < u.phaseEnde) continue;
      switch (u.phase) {
        case "ausruecken":
          if (u.art !== "pol" && e.br && !e.boSicher) this.partnerFahre(u, e.br, "bereitstellung", true);
          // Krisenintervention ohne Sondersignal
          else this.partnerFahre(u, ziel, "anfahrt", u.art !== "ki");
          break;
        case "bereitstellung":
          u.fahrt = null;
          u.blaulicht = false;
          u.phase = "wartetBR";
          u.phaseEnde = null;
          break;
        case "anfahrt":
          u.fahrt = null;
          u.blaulicht = false;
          u.phase = "vorOrt";
          u.phaseEnde = null;
          this.partnerEingetroffen(e, u, t);
          break;
        case "begleitung":
          u.fahrt = null;
          u.blaulicht = false;
          u.phase = "amKH";
          u.phaseEnde = null;
          break;
        case "rueckfahrt":
          this.state.partnerFz = this.state.partnerFz!.filter((x) => x !== u);
          break;
      }
    }
  }

  /** Ist der Rettungsdienst noch am Einsatzort (oder auf dem Weg dorthin)? */
  private rdNochDa(e: Einsatz, u: PartnerFz, t: number): boolean {
    if (e.zustand === "abgeschlossen") return false;
    const rd = this.einsatzFz(e);
    if (!rd.length) {
      // kein Rettungsdienst alarmiert (noch keiner oder alle storniert, der Einsatz ist noch offen): höchstens eine Stunde warten
      const seit = e.partner?.[u.art] ?? t;
      return (e.fahrzeuge.length === 0 || (e.zustand === "offen" && !e.endeNachGespraech)) && t - seit < 60 * MIN;
    }
    return rd.some((x) => this.rdVorOrtOderKommt(x));
  }

  /** Rettungsmittel ist am Einsatzort oder auf dem Weg dorthin (auch, wenn es vorher den Notarzt abholt) */
  private rdVorOrtOderKommt(x: SimFahrzeug): boolean {
    return x.phase === "routing"
      ? x.status !== "zumZO" && x.status !== "freiFunk"
      : ["ausruecken", "naAbholung", "naEinstieg", "anfahrt", "suche", "vorOrt", "warteKH", "bereitstellung", "wartetBR"].includes(x.phase);
  }

  /**
   * Partner ist umgekehrt, bevor er am Einsatzort war (z. B. war kein Rettungsdienst mehr im Einsatz): Er gilt nicht mehr als
   * alarmiert. So kann man ihn neu alarmieren, und die Besatzung fordert ihn wieder an, statt ewig auf ihn zu warten.
   */
  private partnerUmgekehrt(): void {
    for (const e of this.state.einsaetze) {
      if (!e.partner || e.zustand === "abgeschlossen") continue;
      const rd = this.einsatzFz(e);
      // Patient ist schon weg: Der Partner wird nicht mehr gebraucht
      if (rd.length ? !rd.some((x) => this.rdVorOrtOderKommt(x)) : e.endeNachGespraech) continue;
      for (const art of Object.keys(e.partner) as PartnerArt[]) {
        if (e.partnerDa?.[art] || this.partnerVon(e).some((u) => u.art === art && u.phase !== "rueckfahrt")) continue;
        delete e.partner[art];
        this.log(e, `${PARTNER[art].name} ist umgekehrt, bei Bedarf neu alarmieren`);
      }
    }
  }

  /** Erstes Fahrzeug einer Organisation trifft ein */
  private partnerEingetroffen(e: Einsatz, u: PartnerFz, t: number): void {
    e.partnerDa ??= {};
    if (e.partnerDa[u.art]) return;
    e.partnerDa[u.art] = t;
    this.log(e, `${PARTNER[u.art].name} am Einsatzort eingetroffen (${u.name})`);
    // Polizei sichert den Einsatzort: nach 5–10 Minuten meldet die Polizei-Leitstelle „sicher“
    if (u.art === "pol" && !e.boSicher && (e.br || this.partnerBedarf(e).some((x) => x.eigenschutz))) {
      e.boSicherUm = t + rnd(5, 10) * MIN;
      return;
    }
    if (u.art === "pol" && !e.boSicher) e.boSicher = t;
    // wartende Besatzungen können jetzt arbeiten
    if (!this.partnerBlockiert(e).length) {
      for (const fz of this.einsatzFz(e)) if (fz.phase === "vorOrt" && fz.phaseEnde !== null && fz.phaseEnde > t + 3 * MIN) fz.phaseEnde = t + rnd(1, 3) * MIN;
    }
  }

  /** Polizei begleitet bei Gewalt/Unterbringung den Transport ins Krankenhaus (ein Fahrzeug) */
  private polizeiBegleitung(e: Einsatz, fz: SimFahrzeug, h: LatLon): void {
    if (!this.partnerBedarf(e).some((x) => x.art === "pol" && x.begleitung)) return;
    const u = this.partnerVon(e).find((x) => x.art === "pol" && x.phase === "vorOrt" && !x.begleitet);
    if (!u) return;
    u.begleitet = fz.id;
    this.log(e, `${u.name} begleitet ${fz.funkrufname} ins Krankenhaus`);
    this.partnerFahre(u, h, "begleitung", false);
  }

  /** Partner-Fahrzeug fährt zurück zur Dienststelle */
  private partnerHeim(u: PartnerFz): void {
    u.bleibtBis = null;
    if (distanceM(u, u.heim) < 80) {
      this.state.partnerFz = (this.state.partnerFz ?? []).filter((x) => x !== u);
      return;
    }
    this.partnerFahre(u, u.heim, "rueckfahrt", false);
  }

  private partnerFahre(u: PartnerFz, ziel: LatLon, phase: PartnerFz["phase"], blau: boolean): void {
    u.phase = "routing";
    u.fahrtZiel = { ziel: { lat: ziel.lat, lon: ziel.lon }, phase, blau };
    u.blaulicht = blau;
    void route({ lat: u.lat, lon: u.lon }, ziel).then((r) => {
      if (!this.state.partnerFz?.includes(u)) return;
      u.fahrtZiel = null;
      const wf = this.settings.wetterAktiv ? fahrFaktor(this.state.wetter.lage, this.temperatur()) : 1;
      const f = (blau ? this.settings.sondersignalFaktor : 1) * wf;
      let rr: Route = { ...r, times: r.times.map((x) => x * f), duration: r.duration * f };
      // Flughafen: Kontrolle an der Einfahrt – außer für die Kräfte vom Gelände (Betriebsfeuerwehr, Polizei am Terminal)
      if (!amFlughafen(u.heim)) rr = mitKontrolle(rr).route;
      u.fahrt = { coords: rr.coords, times: rr.times, start: this.state.zeit, dauer: rr.duration, blau };
      u.phase = phase;
      u.phaseEnde = this.state.zeit + u.fahrt.dauer * 1000;
      this.emit();
    });
  }

  /** Fahrzeuge, die gerade für den Einsatz unterwegs oder vor Ort sind */
  protected einsatzFz(e: Einsatz): SimFahrzeug[] {
    return e.fahrzeuge.map((id) => this.state.fahrzeuge[id]).filter((x): x is SimFahrzeug => !!x && x.einsatzId === e.id);
  }

  /**
   * Kompetenz, die ein Fahrzeug an den Patienten bringt (Paul 12.11.2026): Notarzt an Bord → NA, sonst die höchste
   * Sanitäter-Qualifikation (NKA zählt wie NFS – ohne eigenen Zugang). Die ACN bringt NKV bzw. NKI. Der BEL versorgt nicht.
   */
  kompetenzVon(fz: SimFahrzeug): Kompetenz | null {
    if (fz.rmTyp === "BEL" || fz.rmTyp === "EL ÖBB") return null;
    if (this.mitNotarzt(fz)) return "NA";
    const q = hoechsteQuali(fz.besetzung);
    if (!q || q === "NA" || q === "Pilot") return null;
    return q === "NFS-NKI" ? "NKI" : q === "NFS-NKV" ? "NKV" : q === "RS" ? "RS" : "NFS";
  }

  private kompetenzMax(fzs: SimFahrzeug[]): Kompetenz | null {
    let best: Kompetenz | null = null;
    for (const fz of fzs) {
      const k = this.kompetenzVon(fz);
      if (k && (best === null || kompetenzRang(k) > kompetenzRang(best))) best = k;
    }
    return best;
  }

  /** beim Patienten (vor Ort bzw. am Treffpunkt beim Rendezvous) */
  private beimPatienten(e: Einsatz, fz: SimFahrzeug): boolean {
    return fz.phase === "vorOrt" || fz.phase === "warteKH" || (fz.phase === "treffpunkt" && e.rendezvous?.status === "treffen");
  }

  /** Kompetenz beim Patienten */
  private kompetenzVorOrt(e: Einsatz): Kompetenz | null {
    return this.kompetenzMax(this.einsatzFz(e).filter((x) => this.beimPatienten(e, x)));
  }

  /** Fahrzeuge, die für den Patienten noch kommen (alarmiert, auf Anfahrt, holen den Notarzt ab …) */
  private kommtNoch(e: Einsatz, fz: SimFahrzeug): boolean {
    return !this.beimPatienten(e, fz) && !["transport", "uebergabe", "rueckfahrt", "frei", "treffpunkt"].includes(fz.phase);
  }

  /** Kompetenz vor Ort und auf Zufahrt zusammen (ohne = diese Fahrzeuge nicht mitzählen) */
  private kompetenzMitZufahrt(e: Einsatz, ohne?: (fz: SimFahrzeug) => boolean): Kompetenz | null {
    return this.kompetenzMax(this.einsatzFz(e).filter((x) => (this.beimPatienten(e, x) || this.kommtNoch(e, x)) && !(ohne && ohne(x))));
  }

  /**
   * Was der Patient jetzt vor Ort braucht (Fall aus dem Katalog): Reanimation immer NA; reichen die Maßnahmen der
   * Stufe nicht (gewürfelt, zeigt sich erst vor Ort), dann NA.
   */
  brauchtJetzt(e: Einsatz): Kompetenz | null {
    const l = e.wahr.lage;
    const lf = l?.fall;
    if (!l || !lf) return null;
    if (istStillstand(l.patienten[0])) return "NA";
    if (lf.reichtNicht && lf.reichtNichtUm != null && this.state.zeit >= lf.reichtNichtUm) return "NA";
    return brauchtVon(lf);
  }

  /** Ist die nötige Kompetenz beim Patienten? (Fälle ohne Katalog: ein Notarzt, wenn die Lage einen braucht) */
  private versorgt(e: Einsatz): boolean {
    const b = this.brauchtJetzt(e);
    const k = this.kompetenzVorOrt(e);
    if (!b) return k === "NA";
    return k !== null && kompetenzRang(k) >= kompetenzRang(b);
  }

  /** Braucht der Fall (Katalog) einen Notarzt? */
  private naBedarfFall(e: Einsatz): boolean {
    return this.brauchtJetzt(e) === "NA";
  }

  /** Bedarf an Notärzten und Transportmitteln (Fallkatalog: nach Kompetenz vor Ort) */
  bedarfVon(e: Einsatz): { na: number; transport: number } {
    const l = e.wahr.lage;
    if (!l) return { na: 0, transport: 1 };
    if (l.fall && l.patienten.length === 1) return { na: this.naBedarfFall(e) ? 1 : 0, transport: 1 };
    const b = bedarf(l);
    return l.fall ? { na: Math.max(b.na, this.naBedarfFall(e) ? 1 : 0), transport: b.transport } : b;
  }

  /**
   * Wie viele Notärzte / transportfähige Fahrzeuge fehlen laut Lage? nfs = es fehlt nur ein NFS (die Besatzung fragt,
   * ob ein NEF oder RTW-C verfügbar ist). Reicht die Kompetenz vor Ort und auf Zufahrt nicht, fordert die Besatzung
   * einen Notarzt nach (Paul 12.11.2026) – kommt stattdessen eine ACN und reicht das, ist die Nachforderung erledigt.
   */
  fehlendeKraefte(e: Einsatz): { na: number; rtw: number; bit: number; nfs?: number; ersterRtw?: boolean } {
    if (e.gs && !e.gs.aufgehoben && e.wahr.gs) {
      const f = this.gsFehlt(e);
      return { na: f.na, rtw: f.rtw, bit: 0 };
    }
    if (e.gsKind) return { na: 0, rtw: 0, bit: 0 };
    // Tod festgestellt bzw. Patient schon im Krankenhaus: niemand fehlt mehr
    if (e.todFestgestellt || (e.patientWeg && this.state.fahrzeuge[e.patientWeg]?.einsatzId !== e.id)) return { na: 0, rtw: 0, bit: 0 };
    // Nachforderung eines KTW: gebraucht wird nur die Kompetenz (NEF bzw. NEF oder RTW-C), transportiert wird trotzdem
    if (e.ktHilfe) {
      const fz = this.einsatzFz(e);
      const naDa = fz.some((x) => this.mitNotarzt(x));
      const nfsDa = naDa || fz.some((x) => x.rmTyp === "RTW-C" || hatNFS(x.besetzung));
      return { na: e.ktHilfe.braucht === "NA" && !naDa ? 1 : 0, rtw: 0, bit: 0, nfs: e.ktHilfe.braucht === "NFS" && !nfsDa ? 1 : 0 };
    }
    const l = e.wahr.lage;
    if (!l) return { na: 0, rtw: 0, bit: 0 };
    const b = this.bedarfVon(e);
    const fz = this.einsatzFz(e);
    const na = fz.filter((x) => this.mitNotarzt(x)).length;
    // mehrere Patienten: wer schon mit einem Patienten abgefahren ist, zählt weiter mit (auch wenn er wieder frei ist)
    const tr = (e.abfahrten ?? 0) + fz.filter((x) => this.transportfaehig(x) && !(e.abfahrten && (x.phase === "transport" || x.phase === "uebergabe" || x.status === "zumZO" || x.status === "amZO"))).length;
    const bit = l.bit && !e.bitVerzicht && !fz.some((x) => x.rmTyp === "BIT") ? 1 : 0;
    let naFehlt = Math.max(0, b.na - na);
    let nfs = 0;
    const braucht = l.fall && l.patienten.length === 1 ? this.brauchtJetzt(e) : null;
    if (braucht && braucht !== "NA" && naFehlt === 0) {
      const hat = this.kompetenzMitZufahrt(e);
      if (hat === null || kompetenzRang(hat) < kompetenzRang(braucht)) {
        if (braucht === "NFS") nfs = 1;
        else naFehlt = 1;
      }
    }
    return { na: naFehlt, rtw: Math.max(0, b.transport - tr), bit, nfs, ersterRtw: tr === 0 };
  }

  protected nachfordern(e: Einsatz, fz: SimFahrzeug, fehlt: { na: number; rtw: number; bit: number; nfs?: number }): void {
    e.nachforderungen ??= [];
    const t = this.state.zeit;
    for (const art of ["NA", "RTW", "BIT", "NFS"] as const) {
      const n = art === "NA" ? fehlt.na : art === "RTW" ? fehlt.rtw : art === "NFS" ? (fehlt.nfs ?? 0) : fehlt.bit;
      if (n <= 0) continue;
      const offen = e.nachforderungen.find((x) => x.art === art && !x.erledigt);
      if (offen) offen.anzahl = Math.max(offen.anzahl, n);
      else e.nachforderungen.push({ art, anzahl: n, seit: t, von: fz.funkrufname, erinnert: t, erledigt: false });
      this.log(e, `${fz.funkrufname} fordert nach: ${n}× ${NF_NAME[art]}`);
    }
  }

  // ------------------------------------------------------------------ Funk
  //
  // Sprechfunk in echter Zeit auf EINEM Kanal (der eigenen Funkgruppe):
  // - immer nur ein Gespräch gleichzeitig – wer funken will, wartet, bis das laufende zu Ende ist (nichts wird unterbrochen)
  // - Anruf zuerst („LEO von 75/001, kommen“ → „Hier LEO, kommen“), dann die Meldung
  // - Ende, wenn das letzte Wort „verstanden“, „Ende“ oder „danke“ ist – oder nach 30 Sekunden Stille
  // - keine Antwort: nach 30 Sekunden nochmal rufen, höchstens dreimal, dann bleibt ein Sprechwunsch
  // - wer telefoniert, für den wartet der Funk (allein: immer; im Mehrspieler nur, wenn alle telefonieren)
  // - den Inhalt bestimmt das Programm (fest); formuliert wird er von der KI beim Gesprächsführer

  /** echte Zeit, nach der ein fester Satz gesprochen wird, wenn die KI nichts liefert (ms) */
  funkFestNach = 9000;
  /** Sicherheit der Spracherkennung beim gerade bearbeiteten Funkspruch (1 = getippt bzw. sicher) */
  private funkSicherheit = 1;
  /** Mehrspieler: wer ist gerade verbunden (vom Host gesetzt) */
  onlineSpieler: (() => Bearbeiter[]) | null = null;
  private funkUhr: number | undefined;
  private rufnamenCache: Map<string, string> | null = null;

  /** Rufname am Funk („75/001“, „RTW Spitz“, „C2“, „NEF Tulln“, „BEL Krems“ …) */
  rufname(fz: SimFahrzeug): string {
    if (!this.rufnamenCache || !this.rufnamenCache.has(fz.id)) this.rufnamenCache = rufnamen(Object.values(this.state.fahrzeuge));
    return this.rufnamenCache.get(fz.id) ?? fz.funkrufname;
  }

  /** Echtzeit-Uhr für den Funk (läuft auch in der Pause, damit laufende Gespräche fertig werden) */
  private funkUhrAn(): void {
    if (this.funkUhr !== undefined || this.mode === "client" || typeof window === "undefined") return;
    this.funkUhr = window.setInterval(() => this.funkKanal(), 400);
  }

  private neuesGespraech(fz: SimFahrzeug, e: Einsatz | null, status: FunkGespraech["status"]): FunkGespraech {
    this.state.funkGespraeche ??= [];
    const jetzt = Date.now();
    const g: FunkGespraech = {
      id: (this.state.funkGZaehler = (this.state.funkGZaehler ?? 0) + 1),
      fzId: fz.id,
      funkname: this.rufname(fz),
      einsatzId: e?.id ?? null,
      status,
      seit: this.state.zeit,
      naechster: null,
      rufe: 0,
      anliegen: null,
      fuehrer: null,
      sprueche: [],
      echtLetzt: jetzt,
      echtSeit: jetzt,
      echtNaechster: null,
    };
    const kv = this.kanalVon(e);
    if (kv) g.kanal = kv;
    this.state.funkGespraeche.unshift(g);
    if (this.state.funkGespraeche.length > 150) this.state.funkGespraeche.length = 150;
    this.funkUhrAn();
    return g;
  }

  private spruch(g: FunkGespraech, von: string, text: string, wer?: string, quelle?: "ki" | "fest"): void {
    // Ein Hubschrauber mit echtem Piloten wird nie vom Programm gesprochen – nur der Pilot selbst (wer = Spieler)
    if (!wer && von !== "LEO" && this.spielerFzMitRufname(von)) {
      const e = g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
      if (e) this.log(e, `(nicht gefunkt – ${von} wird von einem Spieler geflogen: ${text})`);
      return;
    }
    // feste Sätze der Fahrzeuge: gängige Wendungen abwechseln (KI-Sätze formuliert die KI selbst)
    if (!wer && von !== "LEO" && quelle !== "ki" && this.settings.funkVielfalt !== false) {
      const sp = Object.values(this.state.fahrzeuge).find((f) => this.rufname(f) === von || f.funkrufname === von);
      if (sp) text = abwandeln(text, sp.id, Math.random());
    }
    const jetzt = Date.now();
    g.sprueche.push({ zeit: this.state.zeit, von, text, wer, echt: jetzt, ...(quelle ? { quelle } : {}) });
    g.echtLetzt = jetzt;
    // ein Fahrzeug spricht (Stimme mit Tönen davor und danach): so lange ist der Kanal belegt
    if (!wer && von !== "LEO") g.sprichtBis = Math.max(g.sprichtBis ?? 0, jetzt) + funkDauer(text);
    // Inhaltliche Funksprüche stehen auch im Einsatzprotokoll (nicht das reine Rufen)
    const e = g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
    if (e && text && !istRufSpruch(text)) this.log(e, `📻 ${von}: ${text}`);
  }

  /** Fahrzeug mit echtem Piloten zu diesem Rufnamen */
  private spielerFzMitRufname(von: string): SimFahrzeug | undefined {
    for (const f of Object.values(this.state.fahrzeuge)) if (f.pilot && (this.rufname(f) === von || f.funkrufname === von)) return f;
    return undefined;
  }

  /** Laufendes Gespräch des Fahrzeugs mit LEO (nicht der Funk zwischen zwei Fahrzeugen) */
  protected leoGespraech(fzId: string): FunkGespraech | undefined {
    return this.state.funkGespraeche?.find((g) => g.fzId === fzId && g.status !== "ende" && !g.an);
  }

  /** Gespräch, das gerade den Kanal belegt (es kann nur eines je Kanal geben; „gs“ = Großschaden-Sprechgruppe) */
  funkKanalBelegt(kanal: Sprechgruppe = null): FunkGespraech | undefined {
    return this.state.funkGespraeche?.find((g) => (g.kanal ?? null) === kanal && (["ruft", "leoRuft", "offen", "direkt", "mithoeren", "mensch"].includes(g.status) || !!g.ausstehend));
  }

  /**
   * Spricht gerade jemand auf dieser Sprechgruppe (Sprechtaste gedrückt, Fahrzeug spricht oder formuliert gerade)?
   * Dann darf niemand dazwischen – auch nicht die Leitstelle; gesprochen wird erst nach dem Ende-Ton.
   */
  funkKanalSpricht(kanal: Sprechgruppe = null): boolean {
    const s = this.state.funkSendet;
    if (s && (s.gruppe ?? null) === kanal) return true;
    const jetzt = Date.now();
    return (this.state.funkGespraeche ?? []).some((g) => (g.kanal ?? null) === kanal && g.status !== "ende" && (!!g.ausstehend || (g.sprichtBis ?? 0) > jetzt));
  }

  /**
   * Gespräch wird unterbrochen (LEO ruft ein anderes Fahrzeug, ein Notfall-Ruf kommt dazwischen):
   * Was das Fahrzeug noch sagen wollte, meldet es später wieder („LEO von …, kommen“); Funk zwischen Fahrzeugen geht danach weiter.
   */
  private unterbrechen(g: FunkGespraech): void {
    const jetzt = Date.now();
    g.ausstehend = null;
    g.wartetAufKi = false;
    if (g.status === "direkt" || g.status === "mithoeren") {
      g.status = "wartet";
      g.echtNaechster = jetzt + 15_000;
      return;
    }
    if (g.status === "ruft") {
      g.status = "wartet";
      g.echtNaechster = jetzt + funkWiederholung(g.rufe);
      return;
    }
    const nochWas = !!g.anliegen && !g.anliegenGesagt;
    if (g.status === "offen" && nochWas && !g.mensch) {
      g.status = "wartet";
      g.rufe = 0;
      g.echtNaechster = jetzt + 20_000;
      return;
    }
    if (g.status !== "mensch") this.funkSchliessen(g);
  }

  /** Großschaden-Einsätze funken auf einer eigenen Sprechgruppe */
  kanalVon(e: Einsatz | null | undefined): Sprechgruppe {
    if (!e) return null;
    if (e.gsKind) {
      const p = this.einsatz(e.gsKind.parent);
      return p?.gs?.gruppe ?? "gs";
    }
    if (e.gs && !e.gs.aufgehoben) return e.gs.gruppe ?? "gs";
    return null;
  }

  /** Sprechgruppe, auf der ein Fahrzeug funkt (die seines Einsatzes) */
  kanalVonFz(fz: SimFahrzeug): Sprechgruppe {
    return this.kanalVon(fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined);
  }

  /** offene Sprechgruppen (die normale immer, dazu laufende Großeinsätze) */
  offeneGruppen(): Sprechgruppe[] {
    const offen = new Set<Sprechgruppe>([null]);
    for (const e of this.state.einsaetze) if (e.zustand !== "abgeschlossen") offen.add(this.kanalVon(e));
    for (const g of this.state.funkGespraeche ?? []) if (g.status !== "ende" && g.kanal) offen.add(g.kanal);
    return SPRECHGRUPPEN.filter((k) => offen.has(k));
  }

  /** Name der Sprechgruppe am Funkgerät („RD-NOE-03“, Großeinsatz „RD-NOE-09“ bzw. „RD-NOE-10“) */
  /** Läuft in dieser Sprechgruppe (09/10) gerade ein Großeinsatz? Die eigene Gruppe (null) ist immer in Betrieb. */
  gsGruppeAktiv(k: Sprechgruppe): boolean {
    if (k === null) return true;
    return this.state.einsaetze.some((e) => !!e.gs && !e.gs.aufgehoben && !e.gsKind && e.zustand !== "abgeschlossen" && (e.gs.gruppe ?? "gs") === k);
  }

  sprechgruppeName(k: Sprechgruppe): string {
    if (k === "gs") return "RD-NOE-09";
    if (k === "gs2") return "RD-NOE-10";
    return `RD-NOE-${this.funkgruppe().id.replace(/^N[ÖO]E?-?/i, "")}`;
  }

  /** Telefoniert dieser Spieler gerade (Notruf oder KT-Hotline)? Allein: telefoniert überhaupt jemand? */
  telefoniert(pid?: string): boolean {
    const mein = (a: { status: string; angenommenVon?: Bearbeiter | null } | null | undefined) => !!a && a.status === "aktiv" && (pid === undefined || !a.angenommenVon || a.angenommenVon.pid === pid);
    return this.state.einsaetze.some((e) => e.zustand !== "abgeschlossen" && mein(e.anruf)) || (this.state.kt ?? []).some((k) => mein(k.anruf));
  }

  /** Muss der Funk wegen Telefonaten warten? (allein: ja, wenn telefoniert wird; Mehrspieler: nur wenn alle telefonieren) */
  private funkWegenTelefon(): boolean {
    // nur Disponenten telefonieren – ein Pilot zählt hier nicht (er hört den Funk, sitzt aber nicht am Telefon)
    const spieler = this.disponentenOnline();
    if (!spieler.length) return this.telefoniert();
    return spieler.every((s) => this.telefoniert(s.pid));
  }

  /** verbundene Disponenten (Mehrspieler ohne die Piloten; allein: leer) */
  private disponentenOnline(): Bearbeiter[] {
    const spieler = this.mode === "solo" ? [] : (this.onlineSpieler?.() ?? []);
    return spieler.filter((s) => !this.pilotVon(s.pid));
  }

  /**
   * Wer formuliert die Sätze beim Funk zwischen Fahrzeugen? Ein Disponent (nie ein Pilot) – wer gerade nicht telefoniert,
   * am liebsten der Bearbeiter des Einsatzes; ohne Disponenten der Host.
   */
  private funkErzeuger(e: Einsatz | undefined): Bearbeiter {
    const dispos = this.disponentenOnline();
    const frei = dispos.filter((s) => !this.telefoniert(s.pid));
    return (e?.bearbeiter && frei.find((s) => s.pid === e.bearbeiter!.pid)) ?? frei[0] ?? dispos[0] ?? this.ich ?? this.calltaker();
  }

  /** Nächster Satz einer Besatzung: KI formuliert, sonst nach funkFestNach der feste Text */
  private ausstehendSetzen(g: FunkGespraech, a: Omit<FunkAusstehend, "bis">): void {
    g.ausstehend = { ...a, bis: Date.now() + this.funkFestNach };
    g.wartetAufKi = true;
    this.funkUhrAn();
  }

  /** Den ausstehenden Satz sprechen (von der KI oder fest) */
  private ausstehendSprechen(g: FunkGespraech, text: string, quelle: "ki" | "fest"): void {
    const a = g.ausstehend;
    if (!a) return;
    g.ausstehend = null;
    g.wartetAufKi = false;
    const t = text.trim().slice(0, 600) || a.fest;
    this.spruch(g, a.von, t, undefined, quelle);
    // Großschaden: Meldungen der Einsatzleitung sind jetzt durchgegeben
    if (g.gsMeldungen?.length && a.von === g.funkname && g.einsatzId) {
      const e = this.einsatz(g.einsatzId);
      if (e) for (const m of g.gsMeldungen) this.gsMeldungDa(e, a.von, m.art, m.text);
      g.gsMeldungen = [];
    }
    if (a.aktion) this.funkAktion(g.einsatzId ? this.einsatz(g.einsatzId) : undefined, g.an ? this.state.fahrzeuge[g.an.fzId] : undefined, a.aktion, g);
    if (g.status === "direkt") {
      g.echtNaechster = Date.now() + rnd(2, 4) * 1000;
      return;
    }
    // Besatzung beendet selbst („…, Ende“)
    if (/\bende\W*$/i.test(t)) this.funkSchliessen(g);
    // LEO hat mit einer Durchsage gerufen (Storno …): nach der Quittung beendet LEO
    else if (g.leoRuf?.nachricht) {
      g.leoRuf = null;
      this.spruch(g, "LEO", "Hier LEO, Ende", g.fuehrer?.name);
      this.funkSchliessen(g);
    }
  }

  private funkSchliessen(g: FunkGespraech): void {
    g.status = "ende";
    g.ausstehend = null;
    g.wartetAufKi = false;
    g.naechster = null;
    g.echtNaechster = null;
  }

  /**
   * Funk von Fahrzeug zu Fahrzeug (z. B. RTW storniert das NEF): läuft von selbst ab, LEO hört mit.
   * Wartet wie jeder andere, bis der Kanal frei ist. mithoeren: am Ende fragt dieses Fahrzeug „LEO mitgehört?“.
   */
  protected fzFunk(von: SimFahrzeug, an: SimFahrzeug, e: Einsatz, saetze: FunkSatz[], mithoeren?: { von: string; text: string }): FunkGespraech | null {
    if (e.fremd) {
      for (const s of saetze) {
        if (s.text) this.log(e, `${s.von} (Funk der Zone ${e.fremd.zone}): ${s.text}`);
        if (s.aktion) this.funkAktion(e, an, s.aktion);
      }
      return null;
    }
    const g = this.neuesGespraech(von, e, "wartet");
    g.an = { fzId: an.id, funkname: this.rufname(an) };
    g.ablauf = saetze;
    // im Testmodus gibt es keine Leitstelle, die „mitgehört“ sagen könnte
    g.mithoeren = this.pilotTest ? null : (mithoeren ?? null);
    g.dringend = true;
    g.echtNaechster = Date.now();
    return g;
  }

  /** Was ein Funkspruch zwischen Fahrzeugen auslöst */
  private funkAktion(e: Einsatz | undefined, an: SimFahrzeug | undefined, aktion: FunkSatz["aktion"], g?: FunkGespraech): void {
    if (aktion === "nefStorno" && e && an && an.einsatzId === e.id) {
      this.log(e, `Storno an ${an.funkrufname} durch die Besatzung vor Ort`);
      this.endegrund(e, an, "abbestelltVorOrt");
      this.freigeben(an);
    }
    // Storno an den Hubschrauber eines Piloten: hat er geantwortet, gilt der Storno (der Pilot fliegt selbst weiter)
    if (aktion === "naStornoPilot" && e && g) {
      const heli = this.state.fahrzeuge[g.fzId];
      if (heli && heli.einsatzId === e.id) {
        e.naStorniert = true;
        this.log(e, `Storno an ${heli.funkrufname} durch ${g.an?.funkname ?? "die Besatzung vor Ort"} (Sprechfunk mit dem Piloten)`);
        this.endegrund(e, heli, "abbestelltVorOrt");
        this.freigeben(heli);
      }
    }
  }

  /** LEO bestätigt, dass sie den Funk zwischen zwei Fahrzeugen mitgehört hat */
  funkMitgehoert(id: number, text?: string, gesprochen?: boolean): void {
    const g = this.gespraech(id);
    if (g.status !== "mithoeren" && g.status !== "direkt" && !(g.status === "wartet" && g.mithoeren && !g.ablauf?.length)) return;
    this.nurFunkfuehrer(g);
    if (g.status === "direkt") return;
    this.spruch(g, "LEO", text?.trim() || "Hier LEO, mitgehört, Ende", this.calltaker().name);
    if (gesprochen && text) g.sprueche[g.sprueche.length - 1].stimme = true;
    this.funkSchliessen(g);
    this.emit();
  }

  /**
   * Fahrzeug will LEO etwas melden: es reiht sich ein und ruft, sobald der Kanal frei ist
   * („LEO von 75/001, kommen“). Der Text ist der feste Inhalt – formuliert wird er erst, wenn LEO antwortet.
   */
  fzRuft(fz: SimFahrzeug, e: Einsatz | null, art: FunkAnliegen, text: string): void {
    // Spieler-NAH: der Pilot funkt selbst – das Programm spricht nicht für ihn
    if (fz.pilot) {
      if (e) this.log(e, `${fz.funkrufname} (Pilot ${fz.pilot.name}): ${ohneVitalwerte(text)}`);
      return;
    }
    if (e?.fremd) {
      this.log(e, `${fz.funkrufname} (Funk der Zone ${e.fremd.zone}): ${text}`);
      return;
    }
    const inhalt = ohneVitalwerte(text);
    // Testmodus für Piloten (Ticket 34): dort sitzt niemand in der Leitstelle – steht nur im Einsatzprotokoll, niemand ruft LEO
    if (this.pilotTest) {
      if (e) this.log(e, `${fz.funkrufname} (Testmodus, ohne Funk): ${inhalt}`);
      return;
    }
    // dieselbe Lage nicht zweimal melden (z. B. geplante Lagemeldung, nachdem LEO sie schon abgefragt hat)
    if (e && (art === "lage" || art === "nachforderung") && e.lageGemeldet && e.lageGemeldet.fzId === fz.id && this.state.zeit - e.lageGemeldet.um < 20 * MIN && aehnlich(e.lageGemeldet.text, inhalt) > 0.6) {
      this.log(e, `${fz.funkrufname}: Lage schon gemeldet – nicht noch einmal`);
      return;
    }
    if (e && (art === "lage" || art === "nachforderung") && /lagemeldung|lage|patient/i.test(inhalt)) e.lageGemeldet = { fzId: fz.id, text: inhalt, um: this.state.zeit };
    const dringend = art === "nachforderung" || /Reanimation|reanimationspflichtig|verschlechtert|Eigenschutz|Defekt/i.test(inhalt);
    // äußerst dringend: darf zwischen zwei Funksprüchen eines anderen Gesprächs rufen („LEO von …, dringend, kommen“)
    const notfall = /Reanimation|reanimationspflichtig|Eigenschutz|Gefahr für die Besatzung|bedroht|angegriffen/i.test(inhalt);
    const offen = this.leoGespraech(fz.id);
    if (offen && offen.status === "offen") {
      // schon verbunden: gleich durchgeben (oder nach dem gerade formulierten Satz)
      if (!offen.ausstehend) {
        offen.anliegen = { art, text: inhalt };
        offen.anliegenGesagt = true;
        this.ausstehendSetzen(offen, { von: offen.funkname, art, fest: festerSpruch(offen.funkname, art, inhalt) });
      } else offen.anliegen = { art, text: offen.anliegen && !offen.anliegenGesagt ? spruchDazu(offen.anliegen.text, inhalt) : inhalt };
      return;
    }
    if (offen && ["wartet", "ruft", "sprechwunsch", "leoWartet", "leoRuft"].includes(offen.status)) {
      offen.anliegen = offen.anliegen && !offen.anliegenGesagt ? { art: art === "nachforderung" ? art : offen.anliegen.art, text: spruchDazu(offen.anliegen.text, inhalt) } : { art, text: inhalt };
      offen.anliegenGesagt = false;
      if (dringend) offen.dringend = true;
      if (notfall) {
        offen.notfall = true;
        if (offen.status === "wartet") offen.echtNaechster = Date.now();
      }
      if (offen.status === "sprechwunsch") {
        // neuer Grund: wieder rufen
        offen.status = "wartet";
        offen.rufe = 0;
        offen.echtNaechster = Date.now();
      }
      return;
    }
    const g = this.neuesGespraech(fz, e, "wartet");
    g.anliegen = { art, text: inhalt };
    g.dringend = dringend;
    if (notfall) g.notfall = true;
    g.echtNaechster = Date.now();
    if (e) this.log(e, `${fz.funkrufname} möchte funken`);
  }

  /** letzter Aufruf von funkKanal (Rechneruhr) */
  private funkUhrZuletzt = 0;
  private funkZeitenVerschieben(ms: number): void {
    for (const g of this.state.funkGespraeche ?? []) {
      if (g.echtLetzt) g.echtLetzt += ms;
      if (g.echtSeit) g.echtSeit += ms;
      if (g.echtNaechster) g.echtNaechster += ms;
      if (g.sprichtBis) g.sprichtBis += ms;
      if (g.ausstehend) g.ausstehend.bis += ms;
    }
    if (this.state.funkSendet) this.state.funkSendet.seit += ms;
    if (this.state.funkWartet) this.state.funkWartet.seit += ms;
  }

  /** Der Funkkanal (echte Zeit): Antworten, Ende nach Stille, wiederholte Rufe, und wer als Nächstes funken darf */
  private funkKanal(): void {
    if (this.mode === "client") return;
    const jetzt = Date.now();
    const alle = this.state.funkGespraeche ?? [];
    let geaendert = false;
    // Rechneruhr zurückgestellt: alle Funkzeiten mitnehmen, sonst schwiege der Funk bis zur alten Uhrzeit
    const sprung = this.funkUhrZuletzt - jetzt;
    this.funkUhrZuletzt = jetzt;
    if (sprung > 2000) this.funkZeitenVerschieben(-sprung);
    // Sprechtaste hängt (Verbindung weg, Fenster zu): nach 10 Minuten bzw. sobald der Spieler weg ist frei geben (Funksprüche dürfen lang sein)
    const sendet = this.state.funkSendet;
    if (sendet && (jetzt - sendet.seit > 600_000 || (this.mode === "host" && this.istOnline && !this.istOnline(sendet.pid)))) {
      this.state.funkSendet = null;
      geaendert = true;
    }
    for (const g of alle) {
      if (g.status === "ende") continue;
      if (g.status === "mensch") {
        if (g.ausstehend && jetzt >= g.ausstehend.bis) {
          this.ausstehendSprechen(g, g.ausstehend.fest, "fest");
          geaendert = true;
        } else if (!g.ausstehend && g.ablauf?.length && g.echtNaechster != null && jetzt >= g.echtNaechster && !(this.state.funkSendet && (this.state.funkSendet.gruppe ?? null) === (g.kanal ?? null) && this.state.funkSendet.gId !== g.id)) {
          // Pilot ↔ RTW: der RTW meldet sich („Hier 75/001, kommen“)
          const s = g.ablauf.shift()!;
          this.spruch(g, s.von, s.text);
          g.echtNaechster = g.ablauf.length ? jetzt + 2000 : null;
          geaendert = true;
        } else if (g.rtwWill && !g.ausstehend && !g.ablauf?.length && this.state.funkSendet?.von !== this.rufname(this.state.fahrzeuge[g.fzId] ?? ({} as SimFahrzeug)) && jetzt - (g.echtLetzt ?? jetzt) > 15_000) {
          // das Bodenfahrzeug ruft den Piloten, der antwortet nicht: nochmal rufen, nach dem dritten Mal über die Leitstelle
          const rtw = g.an ? this.state.fahrzeuge[g.an.fzId] : undefined;
          const heli = this.state.fahrzeuge[g.fzId];
          if (!g.an && heli) {
            // LEO ruft den Piloten
            if (g.rtwWill.versuche < 3) {
              g.rtwWill.versuche++;
              g.ablauf = [{ von: "LEO", text: `${this.rufname(heli)} von LEO, kommen` }];
              g.echtNaechster = jetzt;
            } else {
              const e = g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
              g.rtwWill = null;
              this.funkSchliessen(g);
              if (e) this.log(e, `${this.rufname(heli)} über Funk nicht erreicht (Durchsage nur digital)`);
            }
          } else if (!rtw || !heli) this.funkSchliessen(g);
          else if (g.rtwWill.versuche < 3) {
            g.rtwWill.versuche++;
            g.ablauf = [{ von: this.rufname(rtw), text: `${this.rufname(heli)} von ${this.rufname(rtw)}, kommen` }];
            g.echtNaechster = jetzt;
          } else {
            const e = g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
            const w = g.rtwWill;
            g.rtwWill = null;
            this.funkSchliessen(g);
            if (e) {
              this.log(e, `${this.rufname(rtw)} erreicht ${this.rufname(heli)} nicht über Funk`);
              this.fzRuft(rtw, e, "info", `${this.rufname(heli)} über Funk nicht erreichbar, bitte weitergeben: ${w.text.replace(/^Hier [^,]+,\s*/i, "").replace(/,?\s*kommen\W*$/i, "")}`);
            }
          }
          geaendert = true;
        } else if (!g.ausstehend && !g.ablauf?.length && !g.rtwWill && this.state.funkSendet?.gId !== g.id && jetzt - (g.echtLetzt ?? jetzt) > 60_000) {
          // eine Minute Stille: Gespräch ist aus
          this.funkSchliessen(g);
          geaendert = true;
        }
        continue;
      }
      // KI zu langsam oder aus: der feste Satz
      if (g.ausstehend && jetzt >= g.ausstehend.bis) {
        this.ausstehendSprechen(g, g.ausstehend.fest, "fest");
        geaendert = true;
        continue;
      }
      if (g.ausstehend) continue;
      if (g.status === "leoRuft" && g.echtNaechster != null && jetzt >= g.echtNaechster) {
        // das Fahrzeug meldet sich
        g.status = "offen";
        g.echtNaechster = null;
        const inhalt = g.leoRuf?.inhalt;
        if (inhalt) {
          // Ruf mit Inhalt („NEF Hollabrunn, mitgehört?“): gleich die Antwort darauf
          g.leoRuf = null;
          const antwort = this.funkVerstehen(g, inhalt);
          if (antwort !== "") this.ausstehendSetzen(g, { von: g.funkname, art: antwort === null ? "frage" : "antwort", fest: antwort || `Hier ${g.funkname}, verstanden, kommen`, frage: inhalt });
          geaendert = true;
          continue;
        }
        this.spruch(g, g.funkname, funkZufall([`Hier ${g.funkname}, kommen`, `${g.funkname} hört`, `Hier ${g.funkname}, kommen`]));
        const nachricht = g.leoRuf?.nachricht;
        if (nachricht) {
          this.spruch(g, "LEO", nachricht, g.fuehrer?.name);
          const antwort = this.funkVerstehen(g, nachricht);
          this.ausstehendSetzen(g, { von: g.funkname, art: "antwort", fest: antwort || `Hier ${g.funkname}, verstanden, kommen`, frage: nachricht });
        }
        geaendert = true;
      } else if (g.status === "direkt" && g.echtNaechster != null && jetzt >= g.echtNaechster) {
        // Funk zwischen zwei Fahrzeugen: Satz für Satz (Anrufe fest, Inhalte formuliert die KI)
        const s = g.ablauf?.shift();
        if (s?.wartePilot) {
          // Sammelruf: der Spieler-NAH meldet sich selbst – ca. 10 s warten, sonst weiter (danach einzeln)
          const pf = this.state.fahrzeuge[s.wartePilot];
          if (pf?.pilot && !g.gsWarte) {
            g.gsWarte = { fzId: pf.id, bis: jetzt + 10_000 };
            pf.gsRufOffen = g.id;
          }
          if (pf?.pilot && g.gsWarte && pf.gsRufOffen === g.id && jetzt < g.gsWarte.bis) {
            g.ablauf!.unshift(s);
            g.echtNaechster = jetzt + 400;
            continue;
          }
          if (pf && pf.gsRufOffen === g.id) {
            pf.gsRufOffen = null;
            if (!g.gsNachruf) (g.gsVerpasst ??= []).push(pf.id);
          }
          g.gsWarte = null;
          g.echtNaechster = jetzt + rnd(1.5, 3) * 1000;
        } else if (s) {
          if (istRufSpruch(s.text) || s.fest) {
            this.spruch(g, s.von, s.text);
            if (s.aktion) this.funkAktion(g.einsatzId ? this.einsatz(g.einsatzId) : undefined, g.an ? this.state.fahrzeuge[g.an.fzId] : undefined, s.aktion);
            g.echtNaechster = jetzt + rnd(2, 4) * 1000;
          } else {
            const vorher = [...g.sprueche].reverse().find((x) => !istRufSpruch(x.text));
            this.ausstehendSetzen(g, { von: s.von, art: "satz", fest: s.text, frage: vorher?.text, an: s.von === g.funkname ? g.an?.funkname : g.funkname, aktion: s.aktion });
            g.echtNaechster = null;
          }
        }
        if (!g.ablauf?.length && !g.ausstehend) {
          if (g.mithoeren) {
            g.status = "mithoeren";
            // hat das Fahrzeug schon gefragt („frage LEO mitgehört, kommen“), wartet es nur auf die Antwort – kein
            // zweiter Ruf an LEO (Paul 12.11.2026); ohne Antwort ist das Gespräch nach einer halben Minute aus
            const gefragt = /mitgeh[öo]r/i.test(g.sprueche[g.sprueche.length - 1]?.text ?? "");
            g.rufe = gefragt ? 3 : 1;
            if (!gefragt) this.spruch(g, g.mithoeren.von, g.mithoeren.text);
          } else {
            const nach = g.gsVerpasst;
            this.funkSchliessen(g);
            if (nach?.length) this.gsNachrufen(g, nach);
          }
        }
        geaendert = true;
      } else if (g.status === "offen" && jetzt - Math.max(g.echtLetzt ?? jetzt, g.sprichtBis ?? 0) > 60_000) {
        // eine Minute nichts: Gespräch ist aus (danach muss wieder gerufen werden)
        this.funkSchliessen(g);
        geaendert = true;
      } else if ((g.status === "ruft" || g.status === "mithoeren") && jetzt - Math.max(g.echtLetzt ?? jetzt, g.sprichtBis ?? 0) > (g.status === "mithoeren" && g.rufe >= 3 ? 30_000 : 12_000)) {
        // keine Antwort: Kanal frei geben, später nochmal rufen (nach 30 s, 1, 3, 6, 12 … Minuten)
        if (g.status === "mithoeren" && g.rufe >= 3) this.funkSchliessen(g);
        else {
          g.echtNaechster = jetzt + (g.status === "mithoeren" ? 30_000 : funkWiederholung(g.rufe));
          g.status = "wartet";
        }
        geaendert = true;
      }
    }
    // Kanal frei? Dann darf der Nächste
    // Spieler-NAH am Einsatzort: kein anderes Fahrzeug dieses Einsatzes funkt (der Pilot meldet selbst)
    for (const g of alle) {
      if (g.status !== "wartet") continue;
      const gesperrt = this.funkWegenNah(g);
      if (!!g.wegenNah !== gesperrt) {
        g.wegenNah = gesperrt;
        geaendert = true;
      }
    }
    // Sprechtaste wartet auf den Kanal: nach dem Ende des laufenden Funkspruchs ist sie dran
    const w = this.state.funkWartet;
    if (w && !this.funkKanalSpricht(w.gruppe ?? null)) {
      if (this.mode === "host" && this.istOnline && !this.istOnline(w.pid)) this.state.funkWartet = null;
      else {
        this.state.funkWartet = null;
        this.state.funkSendet = { ...w, seit: jetzt };
        const g = w.gId !== null ? alle.find((x) => x.id === w.gId) : undefined;
        if (g) g.echtLetzt = jetzt;
      }
      geaendert = true;
    }
    // Ein Pilot funkt gerade (Taste gedrückt) oder hat LEO gerufen und wartet auf Antwort: dann beginnt kein Fahrzeug
    // einen neuen Ruf – auch nicht auf einer anderen Gruppe (die Leitstelle hört beide und soll ihm antworten können)
    const pilotDran =
      (!!this.state.funkSendet && this.state.funkSendet.von !== "LEO") ||
      alle.some((g) => g.mensch && !g.an && g.status === "mensch" && jetzt - (g.echtLetzt ?? 0) < 25_000 && g.sprueche.length > 0 && g.sprueche[g.sprueche.length - 1].von !== "LEO" && !/\b(ende|verstanden)\W*$/i.test(g.sprueche[g.sprueche.length - 1].text));
    for (const kanal of SPRECHGRUPPEN) {
    // während jemand spricht oder auf den Kanal wartet, ruft niemand
    if (this.funkKanalSpricht(kanal) || (this.state.funkWartet && (this.state.funkWartet.gruppe ?? null) === kanal)) continue;
    if (pilotDran && !alle.some((g) => (g.kanal ?? null) === kanal && g.status === "wartet" && g.notfall)) {
      // LEO-Rufe und laufende Gespräche bleiben, nur neue Fahrzeug-Rufe warten
      const leo = alle.find((g) => (g.kanal ?? null) === kanal && g.status === "leoWartet" && (g.echtNaechster ?? 0) <= jetzt);
      if (!leo) continue;
    }
    const belegt = this.funkKanalBelegt(kanal);
    if (belegt) {
      // nur ein Notfall (Reanimation, Gefahr für die Besatzung) darf zwischen zwei Funksprüchen dazwischen
      const notfall = alle.find((g) => g !== belegt && (g.kanal ?? null) === kanal && g.status === "wartet" && g.notfall && (g.echtNaechster ?? 0) <= jetzt && !belegt.notfall);
      if (!notfall || belegt.status === "mensch") continue;
      this.unterbrechen(belegt);
      geaendert = true;
    }
    {
      const wartend = alle.filter((g) => (g.kanal ?? null) === kanal && (g.status === "wartet" || g.status === "leoWartet") && (g.echtNaechster ?? 0) <= jetzt && !g.wegenNah);
      // LEO zuerst, dann Dringendes, dann wer länger wartet
      wartend.sort((a, b) => Number(!!b.notfall) - Number(!!a.notfall) || Number(b.status === "leoWartet") - Number(a.status === "leoWartet") || Number(!!b.dringend) - Number(!!a.dringend) || (a.echtSeit ?? 0) - (b.echtSeit ?? 0));
      const naechster = wartend[0];
      if (naechster?.status === "leoWartet") {
        naechster.status = "leoRuft";
        this.spruch(naechster, "LEO", naechster.leoRuf?.text || `${naechster.funkname} von LEO, kommen`, naechster.fuehrer?.name);
        naechster.echtNaechster = jetzt + rnd(2, 5) * 1000;
        geaendert = true;
      } else if (naechster) {
        // Fahrzeugfunk in der Großschaden-Sprechgruppe wartet nicht aufs Telefon
        const sperre = (kanal && naechster.an) || naechster.notfall ? false : this.funkWegenTelefon();
        if (sperre || !this.state.laeuft) {
          // Telefon hat Vorrang (in der Pause ruft auch niemand)
          for (const g of wartend) if (sperre && !g.wegenTelefon) {
            g.wegenTelefon = true;
            geaendert = true;
          }
        } else {
          const g = naechster;
          g.wegenTelefon = false;
          if (g.an && g.ablauf?.length) {
            g.status = "direkt";
            g.fuehrer = { ...this.funkErzeuger(g.einsatzId ? this.einsatz(g.einsatzId) : undefined) };
            g.echtNaechster = jetzt;
          } else if (g.mithoeren && g.an) {
            g.status = "mithoeren";
            g.rufe++;
            this.spruch(g, g.mithoeren.von, g.mithoeren.text);
          } else {
            g.status = "ruft";
            g.rufe++;
            this.spruch(g, g.funkname, g.notfall ? `LEO von ${g.funkname}, dringend, kommen` : `LEO von ${g.funkname}, kommen`);
            const e = g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
            if (e && g.rufe === 1) this.log(e, `${g.funkname} ruft LEO`);
          }
          geaendert = true;
        }
      }
    }
    }
    if (geaendert) this.emit();
  }

  private funkTick(t: number): void {
    this.funkUhrAn();
    this.testAufraeumen();
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
      // Zwischenmeldung bei langer Versorgung
      if (e && fz.phase === "vorOrt" && fz.vorOrtSeit && !fz.zwischenGemeldet && !e.todFestgestellt && t - fz.vorOrtSeit > 20 * MIN && fz.phaseEnde && fz.phaseEnde - t > 5 * MIN && this.transportfaehig(fz)) {
        fz.zwischenGemeldet = true;
        this.fzRuft(fz, e, "info", `Zwischenmeldung: Versorgung dauert noch an, voraussichtlich ${minutenWort(Math.max(1, Math.round((fz.phaseEnde - t) / MIN)))}`);
      }
      // Transport: Ankündigung nur, wenn noch keine Buchung da ist (Paul 12.11.: Status 4 und Buchung sagen es schon)
      if (e && fz.phase === "transport" && !fz.transportGemeldet && fz.phaseEnde && this.transportfaehig(fz) && !e.gsKind) {
        fz.transportGemeldet = true;
        const krit = this.kritisch(e);
        if (!e.kh) {
          const h = this.khFuerTransport(e);
          const min = Math.max(1, Math.round((fz.phaseEnde - t) / MIN));
          const p0 = e.wahr.lage?.patienten[0];
          const b = buchung(e.verdacht ?? e.wahr.verdacht);
          const schock = b?.kategorie === "Trauma" && b.zeitkritisch;
          const vor = krit ? `, Voranmeldung ${schock ? "Schockraum" : "Notaufnahme"}${p0 ? `: ${patientText(p0).replace(/ \(.*\)$/, "")}` : ""}` : "";
          this.fzRuft(fz, e, "info", `Patient übernommen, Transport ${khWohin(h)}, Eintreffen in ca. ${min} Minute${min === 1 ? "" : "n"}${vor}`);
        }
      }
      // nach einem Defekt wieder einsatzbereit
      if (fz.defektBis && t >= fz.defektBis) {
        fz.defektBis = null;
        if (fz.status === "abgemeldet") {
          this.setStatus(fz, fz.phase === "frei" ? "freiWache" : "freiFunk");
          this.funk(fz.funkrufname, null, "Defekt behoben, wieder einsatzbereit", "info");
        }
      }
    }
    // Nachforderungen: erledigt, sobald genug alarmiert ist; sonst nach 5 Minuten erinnern
    for (const e of this.state.einsaetze) {
      if (!e.nachforderungen?.length || e.zustand === "abgeschlossen") continue;
      const fehlt = this.fehlendeKraefte(e);
      for (const n of e.nachforderungen) {
        if (n.erledigt) continue;
        const noch = n.art === "NA" ? fehlt.na : n.art === "RTW" ? fehlt.rtw : n.art === "NFS" ? (fehlt.nfs ?? 0) : fehlt.bit;
        if (noch === 0) {
          n.erledigt = true;
          this.log(e, `Nachforderung ${NF_NAME[n.art]} erledigt`);
          continue;
        }
        // was schon alarmiert ist (auch auf Anfahrt bzw. im Bereitstellungsraum), fehlt nicht mehr
        n.anzahl = noch;
        // Paul 15.11.2026: nach 5 Minuten erinnern, danach alle 10 Minuten (solange nichts alarmiert wird)
        if (t - n.erinnert > ((n.erinnerungen ?? 0) === 0 ? 5 : 10) * MIN) {
          n.erinnert = t;
          n.erinnerungen = (n.erinnerungen ?? 0) + 1;
          const fz = this.einsatzFz(e).find((x) => x.funkrufname === n.von) ?? Object.values(this.state.fahrzeuge).find((x) => x.funkrufname === n.von) ?? this.einsatzFz(e)[0];
          const wer = n.art === "RTW" ? (fehlt.ersterRtw ? (n.anzahl === 1 ? "der RTW" : "die RTW") : n.anzahl === 1 ? "der weitere RTW" : `die ${n.anzahl} weiteren RTW`) : n.art === "NA" ? "der Notarzt" : n.art === "BIT" ? "der BIT" : "";
          if (fz) this.fzRuft(fz, e, "nachforderung", n.art === "NFS" ? "Frage nochmal: ist ein NEF oder RTW-C verfügbar" : `Frage, ${n.art === "RTW" && n.anzahl > 1 ? "sind" : "ist"} ${wer} schon unterwegs, Nachforderung noch offen`);
        }
      }
    }
    this.partnerNachforderungTick(t);
  }

  /**
   * Polizei bzw. Feuerwehr nachgefordert, aber nicht alarmiert (Paul 15.11.2026): die Besatzung meldet sich nach 5 Minuten
   * wieder, danach alle 10 Minuten. Bitten (Krisenintervention, nicht nötige Berg-/Wasserrettung) nur einmal – ohne Folgen.
   */
  private partnerNachforderungTick(t: number): void {
    for (const e of this.state.einsaetze) {
      if (e.zustand === "abgeschlossen" || e.gs || e.gsKind || e.fremd || e.partnerErinnert == null) continue;
      const fehlt = this.partnerFehlt(e).filter((x) => !partnerNurBitte(x));
      if (!fehlt.length) continue;
      const fz = this.einsatzFz(e).find((x) => this.beimPatienten(e, x) || x.phase === "suche");
      if (!fz) continue;
      e.partnerNf ??= {};
      const faellig = fehlt.filter((x) => {
        const nf = (e.partnerNf![x.art] ??= { erinnert: e.partnerErinnert ?? t, n: 0 });
        return t - nf.erinnert > (nf.n === 0 ? 5 : 10) * MIN;
      });
      if (!faellig.length) continue;
      for (const x of faellig) {
        const nf = e.partnerNf![x.art]!;
        nf.erinnert = t;
        nf.n++;
      }
      e.partnerErinnert = t;
      const blockiert = faellig.some((x) => x.blockiert);
      this.log(e, `${fz.funkrufname} fragt nach ${faellig.map((x) => PARTNER[x.art].name).join(", ")}`);
      this.fzRuft(this.sprecher(e, fz), e, "nachforderung", `Frage, ${faellig.length === 1 ? `ist die ${PARTNER[faellig[0].art].name}` : `sind ${faellig.map((x) => PARTNER[x.art].name).join(" und ")}`} schon unterwegs, benötigen ${faellig.map((x) => `${PARTNER[x.art].name} (${x.grund})`).join(" und ")}${blockiert ? ", ohne können wir nicht weiterarbeiten" : ""}`);
    }
  }

  private gespraech(id: number): FunkGespraech {
    const g = this.state.funkGespraeche?.find((x) => x.id === id);
    if (!g) throw new Error("Funkgespräch nicht gefunden");
    return g;
  }

  /** Wer spricht, führt das Gespräch (ein Kanal für alle – jeder Disponent darf weiterfunken) */
  private nurFunkfuehrer(g: FunkGespraech): void {
    g.fuehrer = { ...this.calltaker() };
  }

  /**
   * Leitstelle will auf dem Kanal sprechen. Spricht gerade jemand, muss sie warten (getippt: Fehlermeldung;
   * gesprochen war sie ohnehin erst nach dem Ende-Ton dran). Ein anderes laufendes Gespräch wird dabei unterbrochen
   * (zwischen zwei Funksprüchen) – was das Fahrzeug noch sagen wollte, meldet es später.
   */
  private kanalFrei(fuer: FunkGespraech | null, kanal: Sprechgruppe = fuer?.kanal ?? null, gesprochen = false): void {
    const s = this.state.funkSendet;
    const ich = this.calltaker();
    if (!gesprochen && this.funkKanalSpricht(kanal) && !(s && s.pid === ich.pid)) {
      const wer = s && (s.gruppe ?? null) === kanal ? s.von : (this.state.funkGespraeche ?? []).find((g) => (g.kanal ?? null) === kanal && g.status !== "ende" && (g.ausstehend || (g.sprichtBis ?? 0) > Date.now()))?.funkname;
      throw new Error(`Funk belegt – ${wer ?? "es"} spricht gerade. Bitte kurz warten.`);
    }
    for (const b of this.state.funkGespraeche ?? []) {
      if (b === fuer || (b.kanal ?? null) !== kanal || b.mensch) continue;
      if (["ruft", "leoRuft", "offen", "direkt", "mithoeren"].includes(b.status)) this.unterbrechen(b);
    }
  }

  /** LEO antwortet auf einen Ruf („Hier LEO, kommen“); das Fahrzeug gibt sein Anliegen durch */
  /**
   * LEO antwortet auf einen Ruf („Hier LEO, kommen“) bzw. ruft ein Fahrzeug, das ohnehin etwas melden will;
   * das Fahrzeug gibt sein Anliegen durch. text = was LEO gesagt bzw. getippt hat.
   */
  funkAntworten(id: number, text?: string, gesprochen?: boolean): void {
    const g = this.gespraech(id);
    if (g.status === "mithoeren") return this.funkMitgehoert(id);
    if (!["ruft", "wartet", "sprechwunsch"].includes(g.status)) return;
    this.kanalFrei(g, g.kanal ?? null, gesprochen);
    this.nurFunkfuehrer(g);
    const ruft = g.status === "ruft";
    this.spruch(g, "LEO", text?.trim() || (ruft ? funkZufall(["Hier LEO, kommen", "LEO hört", "Hier LEO, kommen"]) : `${g.funkname} von LEO, kommen`), this.calltaker().name);
    if (gesprochen) g.sprueche[g.sprueche.length - 1].stimme = true;
    g.status = "offen";
    g.wegenTelefon = false;
    g.naechster = null;
    g.echtNaechster = null;
    if (g.anliegen && !g.anliegenGesagt) {
      g.anliegenGesagt = true;
      this.ausstehendSetzen(g, { von: g.funkname, art: g.anliegen.art, fest: festerSpruch(g.funkname, g.anliegen.art, g.anliegen.text) });
    } else if (!ruft) this.spruch(g, g.funkname, funkZufall([`Hier ${g.funkname}, kommen`, `${g.funkname} hört`]));
    this.emit();
  }

  /**
   * LEO ruft ein Fahrzeug („75/001 von LEO, kommen“); text = eigener Anruf (gesprochen oder getippt).
   * Ist der Kanal belegt, wird der Ruf vorgemerkt und geht hinaus, sobald er frei ist.
   */
  funkRufen(fzId: string, text?: string, stimme?: boolean): number {
    const fz = this.state.fahrzeuge[fzId];
    if (!fz) throw new Error("Fahrzeug nicht gefunden");
    if (fz.pilot) throw new Error(`${fz.funkrufname} wird von ${fz.pilot.name} geflogen – zum Sprechen die Funktaste gedrückt halten`);
    // „Hier LEO, mitgehört, Ende“ (gesprochen oder getippt) auf eine Frage aus dem Fahrzeugfunk
    if (text && /mitgeh[öo]r/i.test(text)) {
      const mg = this.state.funkGespraeche?.find((g) => (g.status === "mithoeren" || (g.status === "wartet" && g.mithoeren && !g.ablauf?.length)) && (g.an?.fzId === fz.id || g.fzId === fz.id));
      if (mg) {
        this.funkMitgehoert(mg.id);
        return mg.id;
      }
    }
    const offen = this.leoGespraech(fz.id);
    const t = text?.trim().slice(0, 300) || `${this.rufname(fz)} von LEO, kommen`;
    const inhalt = funkRufInhalt(t, [fz.funkrufname, this.rufname(fz), fz.kurzname ?? "", fz.stationName ?? "", ortAusDienststelle(fz.stationName ?? ""), funkSprechform(this.rufname(fz)), funkSprechform(fz.funkrufname)]);
    if (offen) {
      if (["ruft", "wartet", "sprechwunsch"].includes(offen.status)) this.funkAntworten(offen.id, t, stimme);
      else if (offen.status === "offen" && inhalt) this.funkSenden(offen.id, t, stimme);
      else if (text && (offen.status === "offen" || offen.status === "leoRuft")) this.nochmalGerufen(offen, t, inhalt, stimme);
      return offen.id;
    }
    const id = this.leoRuftAn(fz, t, undefined, stimme);
    const g = this.state.funkGespraeche?.find((x) => x.id === id);
    // gesprochen und live übertragen: nicht noch einmal vorlesen
    const sp = g?.sprueche[g.sprueche.length - 1];
    if (stimme && text && sp && sp.von === "LEO") sp.stimme = true;
    // mit Inhalt („NEF Hollabrunn, mitgehört?“): das Fahrzeug antwortet gleich darauf
    if (g && inhalt && g.leoRuf) g.leoRuf.inhalt = t;
    return id;
  }

  /** Orte aller Dienststellen (auch ohne Rettungsfahrzeuge, z. B. Feuerwehren) */
  private stellenOrte(): string[] {
    return store.list("stations").map((s) => ortAusDienststelle(s.name));
  }

  /** Derselbe Ruf noch einmal im laufenden Gespräch: das Fahrzeug meldet sich wieder (Tickets 39–41) */
  private nochmalGerufen(g: FunkGespraech, t: string, inhalt: string, stimme?: boolean): void {
    // es meldet sich gleich: Frage oder Auftrag im zweiten Ruf dann gleich mit beantworten
    if (inhalt && g.status === "leoRuft" && g.leoRuf && !g.leoRuf.nachricht) g.leoRuf.inhalt = inhalt;
    if (!g.ausstehend) this.kanalFrei(g, g.kanal ?? null, stimme);
    this.nurFunkfuehrer(g);
    this.spruch(g, "LEO", t, this.calltaker().name);
    if (stimme) g.sprueche[g.sprueche.length - 1].stimme = true;
    if (!g.ausstehend && g.status === "offen") {
      g.status = "leoRuft";
      g.leoRuf = { text: t };
      g.echtNaechster = Date.now() + rnd(1.5, 3) * 1000;
    }
    this.emit();
  }

  /** LEO-Ruf starten bzw. vormerken; nachricht = Durchsage gleich nach der Antwort (Storno …) */
  private leoRuftAn(fz: SimFahrzeug, text: string, nachricht?: string, gesprochen?: boolean): number {
    const e = fz.einsatzId ? (this.einsatz(fz.einsatzId) ?? null) : null;
    const kanal = this.kanalVon(e);
    // die Leitstelle selbst: wartet nur, solange jemand spricht – ein laufendes Gespräch wird unterbrochen
    let frei = !this.funkKanalSpricht(kanal) || !!gesprochen;
    if (!nachricht && frei) this.kanalFrei(null, kanal, true);
    else frei = frei && !this.funkKanalBelegt(kanal);
    const g = this.neuesGespraech(fz, e, frei ? "leoRuft" : "leoWartet");
    g.fuehrer = { ...this.calltaker() };
    g.leoRuf = { text, ...(nachricht ? { nachricht } : {}) };
    if (frei) {
      this.spruch(g, "LEO", text, g.fuehrer.name);
      g.echtNaechster = Date.now() + rnd(2, 5) * 1000;
    }
    this.emit();
    return g.id;
  }

  /** LEO spricht im offenen Gespräch; die Besatzung antwortet (Inhalt vom Programm, formuliert von der KI) */
  funkSenden(id: number, text: string, stimme?: boolean): void {
    const g = this.gespraech(id);
    const t = text.trim().slice(0, 500);
    if (!t) return;
    if (g.status === "ende") throw new Error("Das Funkgespräch ist beendet");
    if (g.status !== "offen") throw new Error("Das Fahrzeug hat sich noch nicht gemeldet");
    if (g.ausstehend) throw new Error(`${g.funkname} spricht gerade`);
    this.kanalFrei(g, g.kanal ?? null, stimme);
    this.nurFunkfuehrer(g);
    this.spruch(g, "LEO", t, this.calltaker().name);
    if (stimme) g.sprueche[g.sprueche.length - 1].stimme = true;
    const antwort = this.funkVerstehen(g, t);
    // Letztes Wort „verstanden“, „Ende“ oder „danke“: Gespräch ist aus (Aufträge darin gelten trotzdem)
    if (/\b(verstanden|ende|danke)\W*$/i.test(t)) {
      this.funkSchliessen(g);
      this.emit();
      return;
    }
    if (antwort === "") {
      this.emit();
      return;
    }
    // noch nicht durchgegebenes Anliegen hängt die Besatzung an
    let fest = antwort ?? `Hier ${g.funkname}, dazu können wir noch nichts sagen, kommen`;
    if (g.anliegen && !g.anliegenGesagt && !/bitte wiederholen|nicht verstanden/i.test(fest)) {
      g.anliegenGesagt = true;
      fest = `${fest.replace(/,?\s*kommen\W*$/i, "")}, außerdem: ${g.anliegen.text}, kommen`;
    }
    this.ausstehendSetzen(g, { von: g.funkname, art: antwort === null ? "frage" : "antwort", fest, frage: t });
    this.emit();
  }

  /** Funkspruch der Besatzung, den die KI beim Gesprächsführer formuliert hat */
  funkFzAntwort(id: number, text: string, quelle: "ki" | "fest" = "ki", stimme?: boolean): void {
    const g = this.gespraech(id);
    if (!g.ausstehend) return;
    const n = g.sprueche.length;
    this.ausstehendSprechen(g, zahlenAlsZiffern(text), quelle);
    // mit Stimme (Cloud) schon übertragen: nicht noch einmal vorlesen; der Ton läuft noch kurz aus – das genaue Ende meldet funkFzFertig
    if (stimme && g.sprueche.length > n) {
      g.sprueche[n].stimme = true;
      g.sprichtBis = Date.now() + 6000;
    }
    this.emit();
  }

  /** Die Besatzung spricht gerade (Stimme aus der Cloud läuft): nicht nach der Wartezeit den festen Text nehmen */
  funkFzSpricht(id: number): void {
    const g = (this.state.funkGespraeche ?? []).find((x) => x.id === id);
    if (!g || g.status === "ende" && !g.ausstehend) return;
    if (g.ausstehend) g.ausstehend.bis = Math.max(g.ausstehend.bis, Date.now() + 30_000);
    // die Stimme läuft: Kanal belegt, bis funkFzFertig kommt (höchstens 30 s)
    else g.sprichtBis = Math.max(g.sprichtBis ?? 0, Date.now() + 30_000);
  }

  /** Die Stimme des Fahrzeugs ist fertig (mit Ende-Ton): der Kanal ist gleich wieder frei */
  funkFzFertig(id: number): void {
    const g = (this.state.funkGespraeche ?? []).find((x) => x.id === id);
    if (!g || g.ausstehend) return;
    const jetzt = Date.now();
    if ((g.sprichtBis ?? 0) > jetzt + 150) {
      g.sprichtBis = jetzt + 150;
      this.emit();
    }
  }

  /** Die Leitstelle schreibt gerade einen Funkspruch: das Gespräch nicht wegen Stille beenden */
  funkTippt(id: number): void {
    const g = (this.state.funkGespraeche ?? []).find((x) => x.id === id);
    if (!g || g.status === "ende") return;
    if (g.status === "offen" || g.status === "ruft" || g.status === "mithoeren") g.echtLetzt = Date.now();
  }

  funkEnde(id: number): void {
    const g = this.gespraech(id);
    if (g.status === "ende") return;
    if (g.status === "leoWartet") {
      this.funkSchliessen(g);
      this.emit();
      return;
    }
    if (g.status === "ruft" || g.status === "wartet" || g.status === "sprechwunsch") throw new Error("Bitte zuerst antworten");
    this.nurFunkfuehrer(g);
    this.spruch(g, "LEO", "Hier LEO, verstanden, Ende", this.calltaker().name);
    this.funkSchliessen(g);
    this.emit();
  }

  // ------------------------------------------------------------------ Sprechfunk Mensch zu Mensch (Spieler-NAH)
  //
  // Pilot und Leitstelle sprechen selbst: die Sprache geht direkt über den Relay an alle (ui/sprechfunk.ts).
  // Die Engine führt nur den Kanal – wer gerade sendet, welches Gespräch ihn belegt – und den Text aus der
  // Spracherkennung. Ein Gespräch zwischen Menschen belegt den Kanal wie jedes andere, bis zum letzten Wort
  // „verstanden“, „Ende“ oder „danke“ oder 30 Sekunden Stille. Pilot ↔ RTW: der RTW antwortet über die Funk-KI.

  /** Spieler-NAH dieses Einsatzes steht am Einsatzort (Status 3)? Dann wartet der übrige Funk des Einsatzes. */
  private funkWegenNah(g: FunkGespraech): boolean {
    if (g.mensch || !g.einsatzId) return false;
    const e = this.einsatz(g.einsatzId);
    if (!e || e.zustand === "abgeschlossen") return false;
    // Großeinsatz: die Einsatzleitung funkt weiter, auch wenn ein Spieler-NAH im BR oder am Einsatzort steht
    if (e.gs && !e.gs.aufgehoben) return false;
    return this.einsatzFz(e).some((f) => f.pilot && f.status === "amBO" && f.id !== g.fzId);
  }

  /** Bodenfahrzeug, mit dem der Pilot im Anflug funken kann (RTW zuerst, wer vor Ort ist zuerst) */
  nahRtwPartner(heli: SimFahrzeug, e: Einsatz): SimFahrzeug | undefined {
    const rang = (f: SimFahrzeug) => (f.kategorie === "RTW" ? 0 : f.kategorie === "NEF" ? 1 : 2) + (["vorOrt", "warteKH", "suche"].includes(f.phase) ? 0 : 3);
    return this.einsatzFz(e)
      .filter((f) => f.id !== heli.id && !fliegt(f) && !f.pilot)
      .sort((a, b) => rang(a) - rang(b))[0];
  }

  /** offenes Sprechfunk-Gespräch (an = mit diesem Fahrzeug; ohne = mit der Leitstelle) */
  private menschGespraech(fzId: string | null, an: string | null): FunkGespraech | undefined {
    return this.state.funkGespraeche?.find((g) => g.mensch && g.status !== "ende" && (fzId === null || g.fzId === fzId) && (an === null ? !g.an : g.an?.fzId === an));
  }

  /**
   * Sprechtaste gedrückt (an = true) bzw. losgelassen. Pilot: ziel „leo“ (Leitstelle) oder „rtw“ (Bodenfahrzeug am Einsatz).
   * Leitstelle: ins laufende Gespräch mit einem Piloten, sonst ein neues. Gibt die Gesprächsnummer zurück.
   * Nichts wird unterbrochen: belegt ein anderes Gespräch den Kanal oder spricht jemand, kommt eine Fehlermeldung.
   */
  funkMensch(an: boolean, ziel: "leo" | "rtw" = "leo", gruppe?: Sprechgruppe, sid?: string): { id: number | null; wartet: boolean } | null {
    const ich = this.wer();
    const jetzt = Date.now();
    const s = this.state.funkSendet;
    // gehört der Platz zu dieser Sendung? (ohne Kennung: alte Programme – dann zählt der Spieler)
    const meine = (x: FunkSendet | null | undefined) => !!x && x.pid === ich.pid && (!sid || !x.sid || x.sid === sid);
    if (!an) {
      // losgelassen, während noch gewartet wurde: Platz frei geben
      if (meine(this.state.funkWartet)) {
        this.state.funkWartet = null;
        this.emit();
        return null;
      }
      if (s && meine(s)) {
        const g = s.gId !== null ? this.state.funkGespraeche?.find((x) => x.id === s.gId) : undefined;
        if (g) g.echtLetzt = jetzt;
        this.state.funkSendet = null;
        this.emit();
        return { id: s.gId, wartet: false };
      }
      return null;
    }
    if (s?.pid === ich.pid) {
      // derselbe Spieler drückt neu, bevor das Loslassen der letzten Sendung ankam: die neue übernimmt den Platz
      if (sid) s.sid = sid;
      return { id: s.gId, wartet: false };
    }
    const heli = this.pilotVon(ich.pid);
    let g: FunkGespraech | undefined;
    let von = "LEO";
    let kanal: Sprechgruppe = gruppe ?? null;
    if (heli) {
      // Pilot: EIN Funk – wem der Spruch gilt, entscheidet der Text („LEO von C2“, „75/001 von C2“)
      von = this.rufname(heli);
      const e = heli.einsatzId ? this.einsatz(heli.einsatzId) : undefined;
      kanal = gruppe === undefined ? this.kanalVon(e) : gruppe;
      void ziel;
    }
    // Leitstelle: spricht frei – wem der Funkspruch gilt, entscheidet der Text (funkLeo)
    const platz: FunkSendet = { pid: ich.pid, name: ich.name, gId: g?.id ?? null, von, seit: jetzt, gruppe: kanal, ziel, ...(sid ? { sid } : {}) };
    if (!this.funkKanalSpricht(kanal) && !(this.state.funkWartet && this.state.funkWartet.pid !== ich.pid)) {
      this.state.funkSendet = platz;
      if (g) g.echtLetzt = jetzt;
      this.emit();
      return { id: platz.gId, wartet: false };
    }
    // jemand spricht: nach seinem Ende-Ton ist man dran – es gibt nur einen Warteplatz
    const w = this.state.funkWartet;
    if (w && w.pid !== ich.pid && !(this.mode === "host" && this.istOnline && !this.istOnline(w.pid))) throw new Error(`Funk belegt – ${w.von === "LEO" ? `LEO (${w.name})` : w.von} wartet schon`);
    this.state.funkWartet = platz;
    this.emit();
    return { id: platz.gId, wartet: true };
  }

  /** Erkannter Text eines Sprechfunk-Spruchs (kommt nach dem Loslassen, von der Spracherkennung des Sprechers) */
  funkMenschText(_gId: number | null, text: string, gruppe?: Sprechgruppe, sicherheit = 1): void {
    const t = text.replace(/\s+/g, " ").trim().slice(0, 500);
    if (!t) return;
    // wie sicher die Spracherkennung war (0–1): sehr unsicher = für die Besatzung „nicht verstanden“
    this.funkSicherheit = sicherheit;
    try {
      this.funkMenschTextInnen(t, gruppe);
    } finally {
      this.funkSicherheit = 1;
    }
  }

  private funkMenschTextInnen(t: string, gruppe?: Sprechgruppe): void {
    const ich = this.wer();
    const heli = this.pilotVon(ich.pid);
    // Leitstelle: ein Kanal, eine Eingabe – der Text entscheidet, wem er gilt (Pilot oder Fahrzeug)
    if (!heli) {
      this.funkLeo(t, gruppe ?? null, true);
      return;
    }
    // Sammelruf der Einsatzleitung: der Pilot meldet sich („Hier C2, kommen“)
    if (heli.gsRufOffen != null) {
      const sg = (this.state.funkGespraeche ?? []).find((x) => x.id === heli.gsRufOffen && x.status === "direkt");
      heli.gsRufOffen = null;
      if (sg) {
        this.spruch(sg, this.rufname(heli), t, ich.name);
        sg.sprueche[sg.sprueche.length - 1].stimme = true;
        sg.echtLetzt = Date.now();
        return this.emit();
      }
    }
    if (gruppe && !this.gsGruppeAktiv(gruppe) && Date.now() - (this.grWarnUm.get(heli.id) ?? 0) > 60_000) {
      this.grWarnUm.set(heli.id, Date.now());
      this.funk("System", heli.einsatzId ?? null, `${this.rufname(heli)} funkt in ${this.sprechgruppeName(gruppe)} – dort läuft kein Großeinsatz (eigene Gruppe ${this.sprechgruppeName(null)})`, "warnung");
    }
    const g = this.pilotGespraech(heli, t, gruppe);
    if (!g) return;
    const von = this.rufname(heli);
    this.spruch(g, von, t, ich.name);
    g.sprueche[g.sprueche.length - 1].stimme = true;
    if (g.status === "ende") return this.emit();
    if (!g.an && g.rtwWill && !/\b(ende)\W*$/i.test(t)) {
      // LEO hat den Piloten gerufen: er meldet sich – jetzt die Durchsage
      const w = g.rtwWill;
      g.rtwWill = null;
      g.ablauf = [{ von: "LEO", text: w.text }];
      g.echtNaechster = Date.now() + 1500;
      g.echtLetzt = Date.now();
      return this.emit();
    }
    if (g.an) this.nahRtwHoert(g, t);
    else if (/\b(verstanden|ende|danke)\W*$/i.test(t)) this.funkSchliessen(g);
    this.emit();
  }

  /**
   * Gespräch für den Spruch eines Piloten: „75/001 von C2“ → mit diesem Fahrzeug (Einsatz egal, die am Einsatz zuerst),
   * „LEO von C2“ → mit der Leitstelle; ohne Rufnamen weiter mit dem, mit dem er zuletzt gefunkt hat (unter einer Minute).
   */
  private pilotGespraech(heli: SimFahrzeug, t: string, gruppe?: Sprechgruppe): FunkGespraech | null {
    const e = heli.einsatzId ? (this.einsatz(heli.einsatzId) ?? null) : null;
    const kanal = gruppe === undefined ? this.kanalVon(e) : gruppe;
    const neu = (an?: SimFahrzeug) => {
      const g = this.neuesGespraech(heli, e, "mensch");
      g.mensch = true;
      if (an) {
        g.an = { fzId: an.id, funkname: this.rufname(an) };
        // die Antworten des Fahrzeugs formuliert ein Disponent (die KI läuft dort)
        g.fuehrer = { ...this.funkErzeuger(e ?? undefined) };
      }
      if (kanal) g.kanal = kanal;
      else delete g.kanal;
      return g;
    };
    const vor = t.match(/^(.{1,40}?)\s+von\s+/i)?.[1];
    if (vor && /\bleo\b/i.test(vor)) return this.menschGespraech(heli.id, null) ?? neu();
    if (vor) {
      const boden = (e ? this.einsatzFz(e) : []).filter((f) => f.id !== heli.id && !fliegt(f) && !f.pilot);
      const ziel = fahrzeugZuName(vor, boden);
      if (ziel) return this.menschGespraech(heli.id, ziel.id) ?? neu(ziel);
      // auch Fahrzeuge ohne gemeinsamen Einsatz: sie antworten ganz normal
      const andere = Object.values(this.state.fahrzeuge).filter((f) => f.id !== heli.id && !f.pilot && !fliegt(f));
      const sonst = fahrzeugZuName(vor, andere) ?? fahrzeugUngefaehr(vor, andere, new Set(boden.map((f) => f.id)), this.stellenOrte());
      if (sonst) return this.menschGespraech(heli.id, sonst.id) ?? neu(sonst);
    }
    // ohne Rufnamen: das zuletzt laufende Gespräch des Piloten
    const zuletzt = (this.state.funkGespraeche ?? [])
      .filter((g) => g.mensch && g.status !== "ende" && g.fzId === heli.id)
      .sort((a, b) => Number(!!b.rtwWill) - Number(!!a.rtwWill) || (b.echtLetzt ?? 0) - (a.echtLetzt ?? 0))[0];
    return zuletzt ?? this.menschGespraech(heli.id, null) ?? neu();
  }

  /**
   * Funkspruch der Leitstelle (getippt oder gesprochen) auf dem Kanal – EINE Eingabe für alles:
   * - „56/006 von LEO, kommen“ bzw. „NEF Hollabrunn, mitgehört?“: ruft dieses Fahrzeug (ein anderes Gespräch endet)
   * - „Hier LEO, kommen“: antwortet dem Fahrzeug, das gerade ruft
   * - sonst: geht an das Fahrzeug, mit dem gerade gefunkt wird (ohne Rufnamen); „…, Ende“ beendet
   * Gibt das Gespräch zurück.
   */
  funkLeo(text: string, gruppe: Sprechgruppe = null, gesprochen = false): number | null {
    const t = text.replace(/\s+/g, " ").trim().slice(0, 500);
    if (!t) return null;
    const ich = this.calltaker();
    const alle = Object.values(this.state.fahrzeuge);
    const gespr = (this.state.funkGespraeche ?? []).filter((g) => g.status !== "ende");
    const imKanal = (g: FunkGespraech) => (g.kanal ?? null) === gruppe;
    const jetzt = Date.now();
    // Sprechfunk mit einem Piloten (auch auf einer anderen Gruppe – die Leitstelle hört alle): in der letzten Minute aktiv
    const pilotGespr = gespr
      .filter((g) => g.mensch && !g.an && g.status === "mensch" && jetzt - (g.echtLetzt ?? 0) < 60_000)
      .sort((a, b) => (b.echtLetzt ?? 0) - (a.echtLetzt ?? 0))[0];
    // aktueller Gesprächspartner: zuletzt aktives Gespräch der Leitstelle auf dieser Gruppe – ein Pilot, der gerade
    // mit der Leitstelle spricht, geht vor
    let partner = gespr.filter((g) => imKanal(g) && !g.an && ["offen", "leoRuft", "mensch"].includes(g.status)).sort((a, b) => (b.echtLetzt ?? 0) - (a.echtLetzt ?? 0))[0];
    if (pilotGespr && (!partner || (pilotGespr.echtLetzt ?? 0) >= (partner.echtLetzt ?? 0))) partner = pilotGespr;
    // 1) Ruf an ein Fahrzeug: Name am Anfang („56/006 von LEO …“, „Frage NEF Hollabrunn …“)
    const kopf = t.replace(/^(frage|an|für)\b[,:]?\s*/i, "");
    const vorVon = kopf.match(/^(.{1,40}?)\s+von\s+leo\b/i)?.[1];
    let ziel = vorVon ? fahrzeugZuName(vorVon, alle) : undefined;
    // ungefähr gehört („Neptun von LEO“ = NEF Tulln, Ticket 29): Fahrzeuge im Einsatz bzw. im Funk zählen zuerst
    if (vorVon && !ziel && !/\bleo\b/i.test(vorVon)) {
      const wichtig = new Set([...alle.filter((f) => f.einsatzId || f.kt).map((f) => f.id), ...gespr.map((g) => g.fzId)]);
      ziel = fahrzeugUngefaehr(vorVon, alle, wichtig, this.stellenOrte());
      // Ruf an jemanden, den es nicht gibt: nicht beim bisherigen Partner landen lassen
      if (!ziel) throw new Error(rufnameUnklar(vorVon, alle, wichtig));
    }
    // Rufname nur ganz am Anfang („C9 kommt …“), nicht mitten im Satz („Notarztmittel ist der C9“, Ticket 29)
    if (!ziel && !/^hier\b/i.test(kopf)) {
      const z = fahrzeugAmAnfang(kopf, alle);
      // „RTW Zwettl kommt zu euch“ im laufenden Gespräch: das ist eine Nachricht an den Partner, kein Ruf
      if (z && z.id !== partner?.fzId && !(partner && redetUeber(kopf))) ziel = z;
    }
    // „Hier LEO, kommen“ (evtl. mit Rufnamen davor): Antwort auf einen Ruf
    const nurAntwort = /^(?:(.{1,40}?)[,\s]+)?(?:hier\s+leo|leo\s+hört)\W*(?:kommen)?\W*$/i.exec(t);
    if (nurAntwort) {
      const wer = nurAntwort[1] ? fahrzeugZuName(nurAntwort[1], alle) : undefined;
      // ein Pilot hat gerade gerufen (egal auf welcher Gruppe, noch ohne Antwort): er bekommt die Antwort zuerst
      const pilotRuf = gespr
        .filter((g) => g.mensch && !g.an && g.status === "mensch" && !g.sprueche.some((x) => x.von === "LEO") && jetzt - (g.echtLetzt ?? 0) < 30_000)
        .sort((a, b) => (b.echtLetzt ?? 0) - (a.echtLetzt ?? 0))[0];
      if (pilotRuf && (!wer || pilotRuf.fzId === wer.id)) return this.leoAnPilot(pilotRuf, t, gesprochen);
      const rufer = gespr.filter((g) => imKanal(g) && !g.an && (g.status === "ruft" || (g.status === "mensch" && !g.sprueche.some((x) => x.von === "LEO")))).find((g) => !wer || g.fzId === wer.id);
      if (rufer) {
        if (rufer.mensch) return this.leoAnPilot(rufer, t, gesprochen);
        this.funkAntworten(rufer.id, t, gesprochen);
        return rufer.id;
      }
      if (wer) ziel = wer;
    }
    // „mitgehört“: auf die Frage aus dem Funk zwischen Fahrzeugen – auch „LEO verstanden, Storno fürs NEF Krems, Ende“
    // (Paul 12.11.2026), solange gerade ein Fahrzeug auf diese Antwort wartet
    {
      const mg = gespr.find((g) => imKanal(g) && (g.status === "mithoeren" || (g.status === "wartet" && g.mithoeren && !g.ablauf?.length)) && (!ziel || g.an?.fzId === ziel.id || g.fzId === ziel.id));
      const antwort = /mitgeh[öo]r/i.test(t) || (mg?.status === "mithoeren" && !/\?/.test(t) && (/\b(verstanden|storno|storniert|ende|passt|danke|alles klar|okay|ok)\b/i.test(t) || istQuittung(t)));
      if (mg && antwort) {
        this.funkMitgehoert(mg.id, t, gesprochen);
        return mg.id;
      }
    }
    // Fahrzeug funkt auf einer anderen Sprechgruppe: der Ruf geht hinaus, aber es hört ihn nicht
    if (ziel && !ziel.pilot && this.kanalVonFz(ziel) !== gruppe) {
      const g = this.neuesGespraech(ziel, null, "ende");
      if (gruppe) g.kanal = gruppe;
      else delete g.kanal;
      this.spruch(g, "LEO", t, ich.name);
      if (gesprochen) g.sprueche[g.sprueche.length - 1].stimme = true;
      this.emit();
      throw new Error(`${this.rufname(ziel)} ist auf ${this.sprechgruppeName(this.kanalVonFz(ziel))} – dort rufen (Steuerkreuz am Funkgerät oder Funktaste der Gruppe)`);
    }
    if (ziel) {
      if (ziel.pilot) {
        const g = this.menschGespraech(ziel.id, null) ?? (() => {
          const e = ziel!.einsatzId ? (this.einsatz(ziel!.einsatzId) ?? null) : null;
          const n = this.neuesGespraech(ziel!, e, "mensch");
          n.mensch = true;
          if (gruppe) n.kanal = gruppe;
          else delete n.kanal;
          return n;
        })();
        return this.leoAnPilot(g, t, gesprochen);
      }
      return this.funkRufen(ziel.id, t, gesprochen);
    }
    if (partner) {
      if (partner.mensch) return this.leoAnPilot(partner, t, gesprochen);
      if (partner.status === "leoRuft") throw new Error(`${partner.funkname} hat sich noch nicht gemeldet`);
      this.funkSenden(partner.id, t, gesprochen);
      return partner.id;
    }
    throw new Error("Kein laufendes Funkgespräch – zuerst rufen, z. B. „75/001 von LEO, kommen“");
  }

  /** Leitstelle spricht mit einem Piloten (Sprechfunk) */
  private leoAnPilot(g: FunkGespraech, t: string, gesprochen: boolean): number {
    if (!gesprochen) this.kanalFrei(g, g.kanal ?? null);
    g.fuehrer = { ...this.calltaker() };
    this.spruch(g, "LEO", t, this.calltaker().name);
    if (gesprochen) g.sprueche[g.sprueche.length - 1].stimme = true;
    if (/\b(verstanden|ende|danke)\W*$/i.test(t)) this.funkSchliessen(g);
    this.emit();
    return g.id;
  }

  /** Der RTW hört den Piloten: meldet sich auf den Anruf, beantwortet Fragen (Inhalt vom Programm, formuliert von der KI) */
  private nahRtwHoert(g: FunkGespraech, t: string): void {
    const rtw = this.state.fahrzeuge[g.an!.fzId];
    if (!rtw) return this.funkSchliessen(g);
    const r = g.an!.funkname;
    // das Fahrzeug hat den Piloten gerufen und will ihm etwas sagen: sobald er antwortet („Hier C2, kommen“), sagt es das
    if (g.rtwWill && !/\b(ende)\W*$/i.test(t)) {
      const w = g.rtwWill;
      g.rtwWill = null;
      g.ablauf = [];
      this.ausstehendSetzen(g, { von: r, art: "satz", fest: w.text, frage: t, an: g.funkname, aktion: w.aktion });
      return;
    }
    if (/\b(verstanden|ende|danke)\W*$/i.test(t) || /\bstorno\b.{0,20}\bverstanden\b/i.test(t)) return this.funkSchliessen(g);
    // vor dem Anruf prüfen: „Eintreffzeit von uns 10 Minuten“ sieht sonst aus wie „75/001 von C2“
    if (fragtObBenoetigt(t)) {
      g.ablauf = [];
      const b = this.nahBedarfAntwort(rtw, this.state.fahrzeuge[g.fzId]);
      this.ausstehendSetzen(g, { von: r, art: "antwort", fest: b.text, frage: t, an: g.funkname, aktion: b.aktion });
      return;
    }
    const eta = sagtEintreffzeit(zahlenAlsZiffern(t));
    if (eta !== null) {
      g.ablauf = [];
      this.ausstehendSetzen(g, { von: r, art: "antwort", fest: `Hier ${r}, verstanden, Eintreffen in ${eta} Minute${eta === 1 ? "" : "n"}, kommen`, frage: t, an: g.funkname });
      return;
    }
    if (istRufSpruch(t) || /^[^,]{1,30} von [^,]{1,30}\W*(kommen)?\W*$/i.test(t)) {
      g.ablauf = [{ von: r, text: funkZufall([`Hier ${r}, kommen`, `${r} hört`, `Hier ${r}, kommen`]) }];
      g.echtNaechster = Date.now() + rnd(1.5, 3) * 1000;
      return;
    }
    g.ablauf = [];
    const antwort = this.nahRtwAntwort(rtw, t);
    if (antwort === "") return;
    this.ausstehendSetzen(g, { von: r, art: antwort === null ? "frage" : "antwort", fest: antwort ?? `Hier ${r}, verstanden, kommen`, frage: t, an: g.funkname });
  }

  /** Was der RTW dem anfliegenden Hubschrauber sagt (null = freie Frage für die KI, "" = keine Antwort) */
  private nahRtwAntwort(rtw: SimFahrzeug, text: string): string | null {
    const t = text.toLowerCase();
    const e = rtw.einsatzId ? this.einsatz(rtw.einsatzId) : undefined;
    const hier = `Hier ${this.rufname(rtw)}`;
    const vorOrt = rtw.phase === "vorOrt" || rtw.phase === "warteKH" || rtw.phase === "suche";
    const min = rtw.phaseEnde ? Math.max(1, Math.round((rtw.phaseEnde - this.state.zeit) / MIN)) : null;
    // Ticket 11 (Paul 18.11.2026): „… könnt ihr uns entgegenkommen“ – der RTW bestätigt (im Spiel ändert sich nichts)
    if (/entgegen ?(kommen|fahren)|kommt (uns )?entgegen|fahrt (uns )?entgegen/.test(t)) {
      if (!vorOrt) return `${hier}, verstanden, sind selbst noch auf Anfahrt, kommen`;
      return `${hier}, verstanden, kommen euch mit dem Patienten entgegen, kommen`;
    }
    if (/\blande|landeplatz|landung|aufsetzen|wo (können|koennen|sollen|dürfen) wir/.test(t)) {
      if (!vorOrt || !e) return `${hier}, sind selbst noch nicht vor Ort${min ? `, Eintreffen in ca. ${min} Minute${min === 1 ? "" : "n"}` : ""}, kommen`;
      // gleiche Antwort für denselben Einsatz
      let h = 0;
      for (const c of e.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
      const ort = ["auf einer Wiese", "am Sportplatz", "am Parkplatz", "auf einem Feld", "auf einer Wiese"][h % 5];
      const richtung = ["nördlich", "östlich", "südlich", "westlich"][(h >>> 3) % 4];
      const meter = [50, 80, 100, 150, 200][(h >>> 6) % 5];
      return `${hier}, Landemöglichkeit ${ort} ca. ${meter} Meter ${richtung} vom Einsatzort, wir weisen euch ein, kommen`;
    }
    if (/status|wo seid|wo bist|eintreff|wie lange|wann seid|position|fahrzeit|seid ihr (schon )?(vor ort|da)/.test(t)) {
      if (vorOrt) return `${hier}, sind vor Ort beim Patienten, kommen`;
      if (rtw.phase === "anfahrt" || rtw.phase === "ausruecken") return `${hier}, sind auf Anfahrt, Eintreffen in ca. ${min ?? "?"} Minute${min === 1 ? "" : "n"}, kommen`;
      return `${hier}, sind nicht beim Patienten, kommen`;
    }
    if (/sättigung|spo2|blutdruck|\brr\b|puls|herzfrequenz|blutzucker|\bbz\b|vitalwerte|vitalparameter|temperatur|\bgcs\b|atemfrequenz|werte/.test(t)) {
      if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, kommen`;
      const werte = (e.wahr.lage?.fall?.kern ?? "").split(/,\s*/).filter((x) => ohneVitalwerte(x) !== x.trim());
      return werte.length ? `${hier}, ${werte.join(", ")}, kommen` : `${hier}, Werte noch nicht erhoben, kommen`;
    }
    if (/patient|zustand|wie geht|lage|was habt ihr|reanim/.test(t)) {
      if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, kommen`;
      const l = e.wahr.lage;
      if (!l) return `${hier}, Patient wird versorgt, kommen`;
      return `${hier}, ${l.patienten.length > 1 ? `${l.patienten.length} Patienten, ` : ""}${ohneVitalwerte(patientText(l.patienten[0]).replace(/ \(.*\)$/, ""))}, kommen`;
    }
    if (/verdacht|diagnose/.test(t)) {
      if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, kommen`;
      const v = e.verdacht ?? this.verdacht(e);
      return v ? `${hier}, Verdacht ${buchungName(v)}, kommen` : `${hier}, noch nicht beurteilbar, kommen`;
    }
    if (/funkcheck|wie hört ihr|wie hören sie|verständigung/.test(t)) return `${hier}, höre euch laut und klar, kommen`;
    if (/^(hier [^,]+,? )?(verstanden|danke|passt|ok|okay)\W*(kommen)?\W*$/.test(t)) return "";
    return null;
  }

  /** Storno an ein Fahrzeug: es rückt sofort ein, die Durchsage geht über Funk, sobald der Kanal frei ist */
  /**
   * Storno-Knopf (Paul 12.11.2026): wie eine Nachricht aufs Diensthandy – das Fahrzeug wird sofort frei (Frei Wache,
   * wenn es an der Dienststelle steht, sonst Frei Funk und Rückfahrt) und meldet sich NICHT am Funk. Ein Storno über
   * Funk („Storno für euch“) quittiert die Besatzung dagegen mit „Storno verstanden“ (funkVerstehen).
   * offen = der Einsatz bleibt offen, auch wenn es das letzte Fahrzeug war.
   */
  storno(fzId: string, offen = false): void {
    const fz = this.state.fahrzeuge[fzId];
    if (!fz?.einsatzId) return;
    const e = this.einsatz(fz.einsatzId) ?? null;
    if (e) this.log(e, `Storno an ${fz.funkrufname} (Diensthandy)`);
    this.endegrund(e, fz, "storno");
    // ein laufender Ruf von LEO an dieses Fahrzeug wird hinfällig
    for (const g of this.state.funkGespraeche ?? []) if (g.fzId === fz.id && g.status === "leoRuft") this.funkSchliessen(g);
    this.herausnehmen(fz, offen);
    this.emit();
  }

  /**
   * Funk-Probe (Testlauf, ohne Nebenwirkungen): typische Funksprüche zu einem Einsatz mit ihrem festen Inhalt –
   * Lagemeldung, Zustand auf Nachfrage, Messwert auf Nachfrage, Transport mit Voranmeldung, Rendezvous, NEF-Storno.
   */
  funkProbe(e: Einsatz, fz: SimFahrzeug, nef?: SimFahrzeug): FunkAusstehend[] {
    const l = e.wahr.lage;
    const kap = e.wahr.abfrage?.kapitel ?? "";
    const r = this.rufname(fz);
    const bis = Number.MAX_SAFE_INTEGER;
    const out: FunkAusstehend[] = [];
    if (!l) return out;
    const p0 = l.patienten[0];
    // so, als wäre die meldende Besatzung schon vor Ort
    const vorher = { fz: [...e.fahrzeuge], eid: fz.einsatzId };
    if (!e.fahrzeuge.includes(fz.id)) e.fahrzeuge.push(fz.id);
    fz.einsatzId = e.id;
    fz.alarmiertUm = this.state.zeit;
    const fehlt = this.fehlendeKraefte(e);
    e.fahrzeuge = vorher.fz;
    fz.einsatzId = vorher.eid;
    let lage = lagemeldungText(l, kap, fehlt, false);
    const heli = fehlt.na > 0 ? this.heliFrageFuer(e) : null;
    if (heli) lage += `, Frage: ist der ${heli} verfügbar`;
    out.push({ von: r, art: fehlt.na || fehlt.rtw || fehlt.bit ? "nachforderung" : "lage", fest: festerSpruch(r, "lage", `Lagemeldung: ${ohneVitalwerte(lage)}`), bis });
    const zustandFrage = "Hier LEO, wie ist der Zustand des Patienten, braucht ihr weitere Kräfte, kommen";
    const bedarf = fehlt.na || fehlt.rtw ? `, ${[fehlt.na && "benötigen Notarzt", fehlt.rtw && rtwBedarf(fehlt.rtw, this.transportfaehig(fz))].filter(Boolean).join(", ")}` : ", keine weiteren Kräfte erforderlich";
    out.push({ von: r, art: "antwort", fest: `Hier ${r}, ${l.patienten.length > 1 ? `${l.patienten.length} Patienten, ` : ""}${ohneVitalwerte(patientText(p0).replace(/ \(.*\)$/, ""))}${bedarf}, kommen`, frage: zustandFrage, bis });
    const werte = (l.fall?.kern ?? "").split(/,\s*/).filter((x) => ohneVitalwerte(x) !== x.trim());
    out.push({ von: r, art: "antwort", fest: `Hier ${r}, ${werte.length ? werte.join(", ") : "Werte noch nicht erhoben"}, kommen`, frage: "Hier LEO, wie sind die Vitalwerte, kommen", bis });
    const verdacht = this.verdacht(e);
    out.push({ von: r, art: "antwort", fest: `Hier ${r}, Verdacht ${buchungName(verdacht)}, kommen`, frage: "Hier LEO, was habt ihr für einen Verdacht, kommen", bis });
    const h = this.naechstesKh(e.wahr, verdacht, this.patientRot(e), (p0?.alter ?? 50) < 15, false, this.cacVorrang(e));
    const vor = this.kritisch(e) ? `, Voranmeldung Notaufnahme: ${ohneVitalwerte(patientText(p0).replace(/ \(.*\)$/, ""))}` : "";
    out.push({ von: r, art: "info", fest: festerSpruch(r, "info", `Patient übernommen, Transport ${khWohin(h)}, Eintreffen in ca. ${12 + Math.floor(Math.random() * 20)} Minuten${vor}`), bis });
    if (nef) {
      const n = this.rufname(nef);
      out.push({ von: r, art: "satz", an: n, fest: `Hier ${r}, Patient braucht Notarzt, ihr seid noch ca. 17 Minuten entfernt, wir fahren euch entgegen, Rendezvous Gföhl, kommen`, bis });
      out.push({ von: r, art: "satz", an: n, fest: `Hier ${r}, Patient stabil, das wäre ein Storno für euch, kommen`, bis });
    }
    return out;
  }

  /** Bekannte Anliegen der Leitstelle erkennen und den Inhalt der Antwort festlegen (null = freie Frage, "" = keine Antwort) */
  private funkVerstehen(g: FunkGespraech, text: string): string | null {
    const fz = this.state.fahrzeuge[g.fzId];
    if (!fz) return null;
    const t = text.toLowerCase();
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : g.einsatzId ? this.einsatz(g.einsatzId) : undefined;
    const hier = `Hier ${g.funkname}`;
    const vorOrt = fz.phase === "vorOrt" || fz.phase === "warteKH" || fz.phase === "suche";
    if (/\bende\b/.test(t) && t.length < 30) return "";
    // zu früh am Abholort: warten oder frei melden
    if (fz.kt?.fruehFrage) {
      const frei = /frei|zurück|einrück|wache|dienststelle|heim|abbrech|später|fahrt? (zurück|heim)/.test(t);
      const warten = /wart|bleib|steh|ausharr/.test(t);
      if (frei !== warten) return `${hier}, ${this.ktFrueh(fz.id, frei ? "frei" : "warten")}, kommen`;
    }
    // über der Dienstzeit vorgemerkt: nach der Frage übernehmen sie (sagen nie nein) → alarmiert über Funk
    if (fz.ueberzeitFuer && (/einsatz|übernehm|bereit|brauch|dringend|alarm|noch|könn|fahrt|fahren|bitte|\?/.test(t))) {
      const ev = this.einsatz(fz.ueberzeitFuer);
      fz.ueberzeitFuer = null;
      if (ev && ev.zustand !== "abgeschlossen") {
        this.ueberzeitFreigabe.add(fz.id);
        try {
          this.alarmiere(ev.id, [fz.id]);
        } finally {
          this.ueberzeitFreigabe.delete(fz.id);
        }
        this.log(ev, `${fz.funkrufname} übernimmt den Einsatz trotz ${fz.wechselOffen === "ende" ? "Dienstende" : "ausständigem Wechsel"}`);
        return `${hier}, ja, übernehmen wir noch, sind unterwegs zu ${ev.adresse?.label ?? "Einsatzort"}, kommen`;
      }
    }
    // Antwort auf die Frage nach dem Hubschrauber
    if (e?.heliFrage && /christophorus|\bc ?\d+\b|hubschrauber|\bnah\b|verfügbar/.test(t)) {
      const ja = /\b(ja|kommt|alarmier|unterwegs|fliegt|schick|ist verfügbar)\b/.test(t) && !/\b(nicht|kein|nein)\b/.test(t);
      const h = e.heliFrage;
      e.heliFrage = null;
      return ja ? `${hier}, verstanden, warten auf ${h}, kommen` : `${hier}, verstanden, kein Hubschrauber, kommen`;
    }
    // Rückfrage der Besatzung („verstehe ich richtig …?“): LEO bestätigt oder verneint
    if (g.rueckfrage) {
      const rf = g.rueckfrage;
      g.rueckfrage = null;
      const nein = /\b(nein|negativ|falsch|kein storno|nicht storniert|nicht abbestellt)\b/.test(t);
      const ja = !nein && /\b(ja|jawohl|richtig|korrekt|genau|positiv|bestätigt|stimmt|so ist es|affirmativ)\b/.test(t);
      if (ja && rf.art === "storno") {
        if (fz.einsatzId) {
          const ev = this.einsatz(fz.einsatzId);
          if (ev) this.log(ev, `Storno an ${fz.funkrufname} (Funk, nach Rückfrage)`);
          this.endegrund(ev, fz, "storno");
          this.freigeben(fz);
        }
        return `${hier}, Storno verstanden, rücken ein, kommen`;
      }
      if (ja) return `${hier}, verstanden, ${rf.wer ? `${rf.wer} storniert, ` : ""}kommen`;
      if (nein) return rf.art === "storno" ? `${hier}, verstanden, kein Storno, wir bleiben dran, kommen` : `${hier}, verstanden, kommen`;
    }
    const sicherheitJetzt = this.funkSicherheit;
    // Absicht zuerst – geantwortet wird nur auf das, was die Besatzung wirklich verstanden hat
    const absicht = absichtErkennen(text, { sicherheit: this.funkSicherheit, angesprochen: [g.funkname, fz.funkrufname, this.rufname(fz), fz.kurzname ?? "", fz.stationName ?? "", ...kurzeRufnamen(fz)] });
    this.funkSicherheit = 1;
    if (e) this.log(e, `Funk verstanden als: ${absicht.art}${"thema" in absicht ? ` (${absicht.thema})` : ""}${absicht.art === "unklar" ? ` – ${absicht.grund}` : ""}`);
    const min = fz.phaseEnde ? Math.max(1, Math.round((fz.phaseEnde - this.state.zeit) / MIN)) : null;
    const patientKurz = () => {
      const l = e?.wahr.lage;
      if (!l) return "Patient wird versorgt";
      return `${l.patienten.length > 1 ? `${l.patienten.length} Patienten, ` : ""}${ohneVitalwerte(patientText(l.patienten[0]).replace(/ \(.*\)$/, ""))}`;
    };
    switch (absicht.art) {
      case "ende":
      case "quittung":
        return "";
      case "unklar":
        g.unklar = (g.unklar ?? 0) + 1;
        return `${hier}, ${g.unklar > 1 ? "nicht verstanden, bitte nochmal" : "bitte wiederholen"}, kommen`;
      case "lageAnfordern": {
        if (vorOrt && e) {
          const l = e.wahr.lage;
          const fehlt = this.fehlendeKraefte(e);
          if (l) this.nachfordern(e, fz, fehlt);
          const text2 = ohneVitalwerte(l ? lagemeldungText(l, e.wahr.abfrage?.kapitel ?? "", fehlt, false) : "Lage entspricht der Meldung");
          // geplante Lagemeldung dieses Fahrzeugs entfällt (sie ist jetzt gesagt)
          if (e.lageGeplant?.fzId === fz.id) e.lageGeplant = null;
          const schon = e.lageGemeldet && e.lageGemeldet.fzId === fz.id && aehnlich(e.lageGemeldet.text, text2) > 0.6;
          e.lageGemeldet = { fzId: fz.id, text: text2, um: this.state.zeit };
          if (schon) return `${hier}, Lage unverändert, ${patientKurz()}, kommen`;
          return `${hier} mit einer Lagemeldung, ${text2}, kommen`;
        }
        fz.lagemeldungAngefordert = true;
        return `${hier}, verstanden, Lagemeldung kommt, sobald wir vor Ort sind, kommen`;
      }
      case "storno": {
        // Plausibilität: eben erst alarmiert und die Erkennung war unsicher → lieber nachfragen
        if (fz.einsatzId && sicherheitJetzt < 0.75 && fz.alarmiertUm != null && this.state.zeit - fz.alarmiertUm < 5 * MIN) {
          g.rueckfrage = { art: "storno" };
          return `${hier}, verstehe ich richtig, Storno für uns, kommen`;
        }
        if (fz.einsatzId) {
          const ev = this.einsatz(fz.einsatzId);
          if (ev) this.log(ev, `Storno an ${fz.funkrufname} (Funk)`);
          this.endegrund(ev, fz, "storno");
          this.freigeben(fz);
        }
        return `${hier}, Storno verstanden, rücken ein, kommen`;
      }
      case "einsatz":
        return fz.einsatzId ? `${hier}, Einsatz verstanden, kommen` : `${hier}, Einsatz verstanden, rücken aus, kommen`;
      case "abziehen": {
        // Paul 15.11.2026: geht bis Status 4 – solange das Fahrzeug noch keinen Zielort gebucht hat
        if (!fz.einsatzId) {
          this.standortHalten(fz);
          return `${hier}, verstanden, warten auf den neuen Einsatz, kommen`;
        }
        const ev = this.einsatz(fz.einsatzId);
        if (["transport", "uebergabe"].includes(fz.phase) || (ev?.kh && this.transportfaehig(fz) && ["warteKH", "rendezvous", "treffpunkt"].includes(fz.phase)) || fz.begleitet)
          return `${hier}, haben den Patienten schon übernommen, Zielort ist gebucht, Abziehen nicht möglich, kommen`;
        const ziel = /\b(richtung|nach|weiter)\b/i.test(text) ? zielImText(text, fz) : null;
        this.abziehen(fz, ziel);
        return `${hier}, verstanden, Einsatz abgegeben${ziel ? `, fahren ${ziel.wohin.replace(/^auf die /, "Richtung ").replace(/^nach /, "Richtung ")}` : ""}, warten auf den neuen Einsatz, kommen`;
      }
      case "halten": {
        if (fz.einsatzId && e) {
          // im Einsatz heißt „warten“ wie bisher: auf den Notarzt bzw. die Leitstelle warten
          e.naAngekuendigt ??= { um: this.state.zeit, wer: "Notarzt" };
          return `${hier}, verstanden, wir warten, kommen`;
        }
        if (fz.kt?.aktiv) return `${hier}, sind im Krankentransport, Standort halten nicht möglich, kommen`;
        if (this.aufWache(fz)) return `${hier}, stehen auf der Dienststelle, bleiben hier, kommen`;
        this.standortHalten(fz);
        return `${hier}, verstanden, halten Standort ${standortText(fz)}, kommen`;
      }
      case "verlegen": {
        if (fz.einsatzId || fz.kt?.aktiv) return `${hier}, sind noch im Einsatz, Standortwechsel erst danach möglich, kommen`;
        const ziel = zielImText(text, fz);
        if (!ziel) return `${hier}, Ziel nicht verstanden, bitte wiederholen, kommen`;
        if (distanceM(ziel, fz.heim) < 300) return this.zurueckHeim(fz, hier);
        this.verlegen(fz, ziel);
        return `${hier}, verstanden, verlegen Standort ${ziel.wohin}, melden uns frei Funk, kommen`;
      }
      case "heim": {
        if (fz.einsatzId || fz.kt?.aktiv) return `${hier}, verstanden, nach dem Einsatz zurück zur Dienststelle, kommen`;
        return this.zurueckHeim(fz, hier);
      }
      case "info": {
        if (absicht.thema === "naKommt" && e) {
          // die Besatzung richtet sich danach: sie wartet mit dem Transport auf den Notarzt
          e.naAngekuendigt = { um: this.state.zeit, wer: absicht.wer ?? "Notarzt" };
          const wer = /nef|notarzt|na\b/i.test(absicht.wer ?? "") ? "den Notarzt" : (absicht.wer ?? "den Notarzt");
          return vorOrt ? `${hier}, verstanden, warten auf ${wer}, kommen` : `${hier}, verstanden, kommen`;
        }
        if (absicht.thema === "naKommt" && e && this.einsatzFz(e).some((x) => x.id !== fz.id && this.mitNotarzt(x) && x.phase === "vorOrt"))
          return `${hier}, Notarzt ist schon bei uns, kommen`;
        if (absicht.thema === "dritteStorno" && e) {
          // Plausibilität: das genannte Fahrzeug wurde eben erst zu diesem Einsatz alarmiert → nachfragen
          const wer = absicht.wer ?? "";
          const kurz = wer.replace(/\s/g, "").toLowerCase();
          const frisch = this.einsatzFz(e).some((x) => x.id !== fz.id && x.alarmiertUm != null && this.state.zeit - x.alarmiertUm < 5 * MIN && (!kurz || [x.funkrufname, this.rufname(x), x.kategorie, x.stationName ?? ""].some((n) => n && (n.replace(/\s/g, "").toLowerCase().includes(kurz) || kurz.includes(n.replace(/\s/g, "").toLowerCase())))));
          if (frisch) {
            g.rueckfrage = { art: "dritteStorno", wer: wer.toUpperCase() === wer ? wer : wer.replace(/^\w/, (c) => c.toUpperCase()) };
            return `${hier}, verstehe ich richtig, ${wer || "das Fahrzeug"} ist abbestellt, kommen`;
          }
        }
        if (absicht.thema === "keinNa" && e) {
          e.naKeiner = { seit: this.state.zeit };
          e.naAngekuendigt = null;
          const nurNfs = (e.nachforderungen ?? []).some((n) => n.art === "NFS" && !n.erledigt) && !(e.nachforderungen ?? []).some((n) => n.art === "NA" && !n.erledigt);
          for (const n of e.nachforderungen ?? []) if (n.art === "NA" || n.art === "NFS") n.erledigt = true;
          this.log(e, `LEO: ${nurNfs ? "kein NEF oder RTW-C" : "kein Notarzt"} in Reichweite – ${fz.funkrufname} fährt nach kurzer Zeit ohne`);
          return vorOrt ? `${hier}, verstanden, ${nurNfs ? "wir fahren in Kürze los" : "kein Notarzt, wir fahren in Kürze ohne Notarzt los"}, kommen` : `${hier}, verstanden, kommen`;
        }
        if (absicht.thema === "warten" && e) {
          e.naAngekuendigt ??= { um: this.state.zeit, wer: "Notarzt" };
          return `${hier}, verstanden, wir warten, kommen`;
        }
        if (absicht.thema === "ziel") {
          // Krankenhaus ändern (Paul 15.11.2026): neue Route, alter Platz frei, neuer gebucht
          const h = e ? khImText(text) : null;
          if (h && e && this.transportfaehig(fz) && ["transport", "warteKH"].includes(fz.phase) && e.kh?.hospitalId !== h.id) {
            const min = this.khAendern(e, h);
            return `${hier}, verstanden, fahren ${khWohin(h)}${min ? `, Eintreffen in ca. ${min} Minute${min === 1 ? "" : "n"}` : ""}, kommen`;
          }
          if (h && e?.kh?.hospitalId === h.id) return `${hier}, verstanden, fahren ${khWohin(h)}, kommen`;
          return `${hier}, Zielkrankenhaus verstanden, kommen`;
        }
        if (absicht.thema === "zusatz") {
          // Infos (auch aus Folgeanrufen) quittiert die Besatzung mit dem Inhalt – ohne weitere Folgen (Paul 15.11.2026)
          const inhalt = infoKurz(text);
          return inhalt ? `${hier}, verstanden, ${inhalt}, kommen` : `${hier}, Information verstanden, kommen`;
        }
        return `${hier}, verstanden, kommen`;
      }
      case "frage":
        switch (absicht.thema) {
          case "status":
          case "eintreffen":
            if (fz.phase === "ausruecken") return this.nochAufWache(fz, e, hier);
            if (fz.phase === "anfahrt") return `${hier}, sind auf Anfahrt, Eintreffen in ca. ${min ?? "?"} Minute${min === 1 ? "" : "n"}, kommen`;
            if (fz.phase === "naAbholung" || fz.phase === "naEinstieg") return `${hier}, holen gerade den Notarzt ${khWo(this.naKh(fz))} ab, dann direkt zum Einsatzort, kommen`;
            if (vorOrt) return `${hier}, sind vor Ort beim Patienten, kommen`;
            if (fz.phase === "transport") return `${hier}, sind mit Patient auf dem Weg ins Krankenhaus, ca. ${minutenWort(min ?? "?")}, kommen`;
            if (fz.phase === "rendezvous") return `${hier}, sind auf dem Weg zum Rendezvous${e?.rendezvous ? ` ${e.rendezvous.punkt.label}` : ""}, ca. ${minutenWort(min ?? "?")}, kommen`;
            if (fz.phase === "treffpunkt") return `${hier}, sind am Treffpunkt${e?.rendezvous?.status === "treffen" ? ", Notarzt ist beim Patienten" : ", warten auf das Rendezvous"}, kommen`;
            if (fz.phase === "uebergabe") return `${hier}, sind bei der Übergabe im Krankenhaus, kommen`;
            if (fz.phase === "rueckfahrt") return `${hier}, sind frei und auf dem Rückweg zur Dienststelle, kommen`;
            return `${hier}, sind frei, kommen`;
          case "standort":
            return `${hier}, befinden uns gerade ${standortText(fz, this.fahrtRichtung(fz))}${this.phaseKurz(fz, e)}, kommen`;
          case "frei": {
            const m = this.minutenBisFrei(fz, e);
            if (m === 0) return `${hier}, sind frei, kommen`;
            if (m === null && fz.phase === "ausruecken") return this.nochAufWache(fz, e, hier).replace(/, kommen$/, ", wann wir frei sind, ist noch offen, kommen");
            if (m === null) return `${hier}, sind auf Anfahrt, Eintreffen in ca. ${min ?? "?"} Minute${min === 1 ? "" : "n"}, wann wir frei sind, ist noch offen, kommen`;
            return `${hier}, voraussichtlich in ca. ${minutenWort(m)} wieder frei, kommen`;
          }
          case "imKh": {
            const kh = e ? this.khFuerTransport(e) : undefined;
            const wo = khWo(kh);
            if (fz.phase === "transport") return `${hier}, Eintreffen ${wo} in ca. ${min ?? "?"} Minute${min === 1 ? "" : "n"}, kommen`;
            if (e && (vorOrt || fz.phase === "rendezvous" || fz.phase === "treffpunkt") && this.transportfaehig(fz)) {
              const rest = fz.phaseEnde ? Math.max(0, fz.phaseEnde - this.state.zeit) : 5 * MIN;
              return `${hier}, sind noch beim Patienten, ${wo} in ca. ${minutenWort(Math.max(1, Math.round((rest + this.khFahrzeit(fz, e)) / MIN)))}, kommen`;
            }
            if (fz.phase === "uebergabe") return `${hier}, sind bereits ${wo} bei der Übergabe, kommen`;
            return `${hier}, haben keinen Transport, kommen`;
          }
          case "werte": {
            // Messwerte nur auf ausdrückliche Nachfrage – und nur die, die es im Fall gibt
            if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, kommen`;
            const kern = e.wahr.lage?.fall?.kern ?? "";
            const werte = kern.split(/,\s*/).filter((x) => ohneVitalwerte(x) !== x.trim());
            return werte.length ? `${hier}, ${werte.join(", ")}, kommen` : `${hier}, Werte noch nicht erhoben, kommen`;
          }
          case "patient":
          case "bedarf": {
            if (!vorOrt || !e) return `${hier}, sind noch nicht vor Ort, kommen`;
            const fehlt = this.fehlendeKraefte(e);
            const bedarfText = fehlt.na || fehlt.nfs || fehlt.rtw ? `, ${[fehlt.na && "benötigen Notarzt", !fehlt.na && fehlt.nfs && "Frage: ist ein NEF oder RTW-C verfügbar", fehlt.rtw && rtwBedarf(fehlt.rtw, this.transportfaehig(fz))].filter(Boolean).join(", ")}` : ", keine weiteren Kräfte erforderlich";
            return absicht.thema === "bedarf" ? `${hier}${bedarfText.replace(/^, /, ", ")}, kommen` : `${hier}, ${patientKurz()}${bedarfText}, kommen`;
          }
          case "grund": {
            // „Was ist der Nachforderungsgrund?“ (Ticket 27): Zustand bzw. Grund statt nur die Anforderung wiederholen
            if (!e) return `${hier}, keine Nachforderung, kommen`;
            const offen = (e.nachforderungen ?? []).filter((n) => !n.erledigt).map((n) => (n.art === "NA" ? "Notarzt" : n.art === "NFS" ? "NEF oder RTW-C" : n.art));
            const wofuer = offen.length ? `, deshalb ${offen.join(" und ")}` : "";
            if (e.ktHilfe?.grund && e.ktHilfe.ktwId === fz.id) return `${hier}, ${e.ktHilfe.grund}${wofuer}, kommen`;
            if (!vorOrt) return `${hier}, sind noch nicht beim Patienten, kommen`;
            const v = e.verdacht ?? this.verdacht(e);
            return `${hier}, ${patientKurz()}${v ? `, Verdacht ${buchungName(v)}` : ""}${wofuer}, kommen`;
          }
          case "verdacht": {
            if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, kommen`;
            const v = e.kh?.grund ?? e.verdacht ?? this.verdacht(e);
            return v ? `${hier}, Verdacht ${buchungName(v)}, kommen` : `${hier}, noch nicht beurteilbar, kommen`;
          }
          case "naMit": {
            if (!e) return `${hier}, kein Notarzt bei uns, kommen`;
            const na = this.einsatzFz(e).find((x) => x.id !== fz.id && this.mitNotarzt(x));
            if (!na) return `${hier}, kein Notarzt bei uns, ${e.naAngekuendigt ? "warten auf den Notarzt" : "keiner angefordert"}, kommen`;
            const da = ["vorOrt", "warteKH", "treffpunkt"].includes(na.phase);
            if (!da) {
              const m2 = na.phaseEnde ? Math.max(1, Math.round((na.phaseEnde - this.state.zeit) / MIN)) : null;
              return `${hier}, Notarzt ist noch nicht bei uns${m2 ? `, Eintreffen in ca. ${minutenWort(m2)}` : ""}, kommen`;
            }
            return na.begleitet || (this.transportfaehig(fz) && fz.begleitet) ? `${hier}, Notarzt fährt mit, kommen` : `${hier}, Notarzt fährt nicht mit, kommen`;
          }
          case "ziel": {
            const gebucht = e?.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
            if (gebucht) return `${hier}, Ziel ist ${gebucht.kurzname || gebucht.name}, kommen`;
            if (!vorOrt || !e) return `${hier}, sind noch nicht beim Patienten, Ziel noch offen, kommen`;
            const verdacht = this.verdacht(e);
            const h = this.naechstesKh(e.wahr, verdacht, this.patientRot(e), (e.wahr.lage?.patienten[0]?.alter ?? e.wahr.patientAlter) < 15, false, this.cacVorrang(e));
            return h ? `${hier}, wir würden ${khWohin(h)} fahren, kommen` : `${hier}, Ziel noch offen, kommen`;
          }
          case "funkcheck":
            return `${hier}, höre euch laut und klar, kommen`;
          case "landeplatz":
            return vorOrt ? `${hier}, Landemöglichkeit in der Nähe, wir weisen ein, kommen` : `${hier}, sind selbst noch nicht vor Ort, kommen`;
          default:
            // freie Frage: die KI beantwortet genau diese Frage (mit dem, was die Besatzung weiß)
            return null;
        }
    }
    return null;
  }

  // ------------------------------------------------------------------ Standort (Paul 15.11.2026)

  /** Freies Fahrzeug hält am aktuellen Standort – höchstens 10 Minuten, danach weiter wie vorher (Status bleibt) */
  private standortHalten(fz: SimFahrzeug, minuten = 10): void {
    const t = this.state.zeit;
    this.position(fz, t);
    const vorher = fz.standort?.art === "verlegt" && fz.standort.unterwegs && fz.standort.ziel ? { art: "verlegt" as const, ziel: fz.standort.ziel } : null;
    if (fz.standort?.art === "verlegt" && !fz.standort.unterwegs) return; // steht schon am Verlegungsort
    this.routingBusy.delete(fz.id);
    this.fahrtNr.set(fz.id, (this.fahrtNr.get(fz.id) ?? 0) + 1);
    fz.fahrt = null;
    fz.phase = "frei";
    fz.phaseEnde = null;
    fz.standort = { art: "halten", bis: t + minuten * MIN, danach: vorher };
  }

  /** Zur Gebietsabdeckung an einen anderen Ort bzw. auf eine andere Dienststelle (Status 6, bis zum nächsten Auftrag) */
  private verlegen(fz: SimFahrzeug, ziel: LatLon & { label: string; funk: string }): void {
    this.position(fz, this.state.zeit);
    fz.standort = { art: "verlegt", ziel: { lat: ziel.lat, lon: ziel.lon, label: ziel.label, funk: ziel.funk }, unterwegs: true };
    if (fz.status !== "freiFunk") this.setStatus(fz, "freiFunk");
    this.fahre(fz, ziel, "rueckfahrt", false);
  }

  /** Zurück zur eigenen Dienststelle („dann mit Frei Wache bestätigen“) */
  private zurueckHeim(fz: SimFahrzeug, hier: string): string {
    fz.standort = null;
    if (this.aufWache(fz)) return `${hier}, stehen bereits auf der Dienststelle, kommen`;
    this.position(fz, this.state.zeit);
    this.fahre(fz, fz.heim, "rueckfahrt", false);
    return `${hier}, verstanden, fahren zurück zur Dienststelle, melden uns mit Frei Wache, kommen`;
  }

  /** Abziehen: das Fahrzeug gibt seinen Einsatz ab und wartet (bzw. fährt in Richtung) auf den neuen Einsatz */
  private abziehen(fz: SimFahrzeug, ziel: (LatLon & { label: string; funk: string }) | null): void {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    const bleiben = e ? this.einsatzFz(e).filter((x) => x.id !== fz.id) : [];
    if (e) {
      this.log(e, `${fz.funkrufname} abgezogen (Funk)${bleiben.length ? "" : " – Einsatz braucht ein neues Fahrzeug"}`);
      this.endegrund(e, fz, "storno");
    }
    this.freigebenOffen(fz);
    if (ziel) {
      this.position(fz, this.state.zeit);
      fz.standort = { art: "richtung", ziel: { lat: ziel.lat, lon: ziel.lon, label: ziel.label, funk: ziel.funk }, unterwegs: true };
      this.fahre(fz, ziel, "rueckfahrt", false);
    } else this.standortHalten(fz);
  }

  /** Krankenhaus während des Transports ändern: neue Buchung (alter Platz frei), alle Transportfahrzeuge fahren um */
  private khAendern(e: Einsatz, h: Hospital): number | null {
    const grund = e.kh?.grund ?? e.verdacht ?? this.verdacht(e);
    const warten = this.einsatzFz(e).some((x) => x.phase === "warteKH");
    if (!e.kh && warten) {
      this.bucheKh(e.id, h.id, grund);
    } else {
      e.kh = { hospitalId: h.id, grund, durch: "dispo", zeit: this.state.zeit };
      e.zo = { lat: h.lat, lon: h.lon, label: h.name };
      e.khAnfrage = null;
      this.log(e, `Zielkrankenhaus geändert (Funk): ${h.name}`);
      this.khPlatzBelegen(e);
      this.transportUmleiten(e, h);
      this.startTransport(e);
    }
    const fz = this.einsatzFz(e).find((x) => this.transportfaehig(x));
    return fz ? Math.max(1, Math.round(((distanceM(fz, h) * 1.35) / ((this.kritisch(e) ? 70 : 55) / 3.6)) / 60)) : null;
  }

  /** Wohin das Fahrzeug gerade fährt (Ortsname am Ende der Fahrt) */
  private fahrtRichtung(fz: SimFahrzeug): string | null {
    const c = fz.fahrt?.coords?.[fz.fahrt.coords.length - 1];
    if (!c) return null;
    return naechsterOrt({ lat: c[1], lon: c[0] }, 6000)?.ort ?? null;
  }

  /** Kurzer Zusatz zum Standort: was das Fahrzeug gerade tut */
  private phaseKurz(fz: SimFahrzeug, e: Einsatz | undefined): string {
    switch (fz.phase) {
      case "ausruecken":
      case "anfahrt":
        return ", sind auf Anfahrt zum Einsatzort";
      case "vorOrt":
      case "warteKH":
      case "suche":
        return ", sind beim Patienten";
      case "transport": {
        const kh = e ? this.khFuerTransport(e) : undefined;
        return `, mit Patient auf dem Weg ${khWohin(kh)}`;
      }
      case "uebergabe":
        return ", bei der Übergabe im Krankenhaus";
      case "rueckfahrt":
        return fz.standort?.unterwegs ? `, unterwegs ${fz.standort.art === "verlegt" ? "zum neuen Standort" : "Richtung neuer Einsatz"}` : ", frei auf der Rückfahrt zur Dienststelle";
      case "frei":
        return fz.standort?.art === "halten" ? ", halten Standort" : fz.standort?.art === "verlegt" ? ", stehen frei Funk am Verlegungsort" : "";
      default:
        return "";
    }
  }

  /** In wie vielen Minuten ist das Fahrzeug voraussichtlich frei? 0 = jetzt frei, null = noch nicht absehbar (Anfahrt) */
  private minutenBisFrei(fz: SimFahrzeug, e: Einsatz | undefined): number | null {
    if (!fz.einsatzId || !e) return 0;
    const t = this.state.zeit;
    const rest = fz.phaseEnde ? Math.max(0, fz.phaseEnde - t) : 5 * MIN;
    const uebergabe = 12 * MIN;
    let ms: number;
    switch (fz.phase) {
      case "ausruecken":
      case "anfahrt":
      case "naAbholung":
      case "naEinstieg":
        return null;
      case "vorOrt":
      case "warteKH":
      case "suche":
      case "rendezvous":
      case "treffpunkt":
        ms = this.transportfaehig(fz) && e.wahr.transport ? rest + this.khFahrzeit(fz, e) + uebergabe : rest;
        break;
      case "transport":
        ms = rest + uebergabe;
        break;
      case "uebergabe":
        ms = rest;
        break;
      default:
        ms = rest;
    }
    return Math.max(1, Math.round(ms / MIN));
  }

  /** Standort-Anweisungen: Halten läuft nach 10 Minuten ab, nach dem Abziehen wartet das Fahrzeug am Ziel der Richtung */
  private standortTick(t: number): void {
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const st = fz.standort;
      if (!st) continue;
      if (fz.einsatzId || fz.kt?.aktiv || fz.pilot) {
        fz.standort = null;
        continue;
      }
      if (st.art === "halten" && st.bis != null && t >= st.bis && fz.phase === "frei") {
        fz.standort = null;
        if (st.danach) this.verlegen(fz, st.danach.ziel);
        else if (distanceM(fz, fz.heim) >= 80 && !this.routingBusy.has(fz.id)) this.fahre(fz, fz.heim, "rueckfahrt", false);
      }
    }
  }

  /** Handy-Ortung anstoßen; das Ergebnis kommt nach einigen Sekunden (Spielzeit, spätestens nach ein paar echten Sekunden) */
  ortung(id: string): void {
    const e = this.einsatz(id);
    const a = e?.anruf;
    if (!e || !a) throw new Error("Ortung gibt es nur bei Notrufen");
    if (a.status === "klingelt") throw new Error("Bitte zuerst den Anruf annehmen");
    if (a.ortung?.status === "laeuft") return;
    a.ortung = { status: "laeuft", fertigUm: this.state.zeit + rnd(12, 40) * 1000 };
    this.log(e, "Ortung angefordert");
    this.emit();
    // auch bei pausiertem Spiel: nach ein paar echten Sekunden fertig (läuft das Spiel, kann die Spielzeit schneller sein)
    const o = a.ortung;
    setTimeout(() => {
      if (e.anruf?.ortung !== o || o.status !== "laeuft") return;
      this.ortungFertig(e);
      this.emit();
    }, rnd(4, 9) * 1000);
  }

  private ortungFertig(e: Einsatz): void {
    const o = e.anruf?.ortung;
    if (!o) return;
    const draussen = !!e.wahr.abfrage?.ortUnbekannt;
    const gps = Math.random() < (draussen ? 0.75 : 0.65);
    const radius = Math.round(gps ? rnd(8, 60) : rnd(300, 2500) / 50) * (gps ? 1 : 50);
    const p = versetzt(e.wahr.lat, e.wahr.lon, Math.random() * radius * 0.6, rnd(0, 360));
    Object.assign(o, { status: "fertig", lat: p.lat, lon: p.lon, radius, art: gps ? "GPS (AML)" : "Funkzelle" });
    this.log(e, `Ortung: ${o.art} ±${radius} m`);
  }

  // ------------------------------------------------------------------ Krankentransporte

  ktAuftrag(id: string): KtAuftrag | undefined {
    return this.state.kt?.find((k) => k.id === id);
  }

  private ktLog(k: KtAuftrag, text: string): void {
    const p: Protokoll = { zeit: this.state.zeit, text };
    if (this.actor && this.mode !== "solo") p.von = this.actor.name;
    k.protokoll.push(p);
  }

  private ktNummer(): string {
    const d = new Date(this.state.zeit);
    this.state.ktZaehler = (this.state.ktZaehler ?? 0) + 1;
    return `KT-${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}-${pad(this.state.ktZaehler, 3)}`;
  }

  /** Krankenhäuser, die im geladenen Straßennetz liegen (null = alle; im Browser oder noch nicht geprüft) */
  khErreichbar: Set<string> | null = null;
  private abdeckungLaeuft = 0;

  /** Prüft, welche Krankenhäuser mit den installierten Straßenpaketen erreichbar sind */
  async abdeckungAktualisieren(): Promise<void> {
    const lauf = ++this.abdeckungLaeuft;
    // warten, bis das Straßennetz geladen ist
    for (let i = 0; i < 120; i++) {
      const g = await geoStatus().catch(() => null);
      if (!g || g.roads !== "laden") break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (lauf !== this.abdeckungLaeuft) return;
    const khs = store.list("hospitals");
    try {
      const ok = await erreichbar(khs);
      this.khErreichbar = new Set(khs.filter((_, i) => ok[i]).map((h) => h.id));
    } catch {
      this.khErreichbar = null;
    }
  }

  /** Krankenhaus im Straßennetz? */
  khImNetz(h: { id: string }): boolean {
    return !this.khErreichbar || this.khErreichbar.has(h.id);
  }

  /** Krankenhäuser mit dieser Station/Ambulanz, nach Entfernung (bis 70 km) */
  private khMit(bereich: string, nahe: LatLon) {
    return store
      .list("hospitals")
      .filter((h) => bereicheVon(h).includes(bereich) && distanceM(h, nahe) < 70_000 && this.khImNetz(h))
      .sort((a, b) => distanceM(a, nahe) - distanceM(b, nahe));
  }

  private ktNeu(d: KtDaten, quelle: KtAuftrag["quelle"], serie?: string, probe = false): KtAuftrag {
    const hotline = quelle === "hotline";
    const vonHeim = !d.von?.khId;
    const k: KtAuftrag = {
      id: `kt${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`,
      nummer: probe ? "PROBE" : this.ktNummer(),
      quelle,
      eingang: this.state.zeit,
      status: hotline ? "aufnahme" : "offen",
      d: hotline ? { ...neueDaten(), sek: d.sek ? sekLeer() : null } : structuredClone(d),
      wahr: {
        d: structuredClone(d),
        anrufer: hotlineAnrufer(d),
        verzoegerungMin: (vonHeim ? rnd(0, 8) : rnd(0, 4)) + (Math.random() < 0.1 ? rnd(8, 20) : 0),
        nichtDa: !d.sek && Math.random() < 0.03,
        verschlechterung: !d.sek && Math.random() < Math.max(0, Math.min(100, this.settings.ktVerschlechterungProzent ?? 1)) / 100,
      },
      fz: null,
      anruf: hotline ? this.ktNeuerAnruf(null) : null,
      protokoll: [],
      serie,
    };
    k.wahr.d.code ??= this.ktCodeFuer(k.wahr.d);
    if (!hotline) k.d.code ??= k.wahr.d.code;
    // Probe (Testlauf): kommt nicht ins Spiel
    if (probe) return k;
    this.ktLog(
      k,
      hotline ? "Anruf an der KT-Hotline" : quelle === "online" ? "Online-Anmeldung eingegangen" : quelle === "manuell" ? "Auftrag von Hand angelegt" : "Dauerauftrag",
    );
    (this.state.kt ??= []).unshift(k);
    if (this.state.kt.length > 400) this.state.kt = this.state.kt.filter((x, i) => i < 300 || (x.status !== "erledigt" && x.status !== "storniert"));
    return k;
  }

  /** Code-Vorschlag zu den Angaben (Hubschrauber nur bei weiter Strecke) */
  ktCodeFuer(d: KtDaten, fzTyp?: string | null): string | null {
    const km = d.von && d.nach ? distanceM(d.von, d.nach) / 1000 : 0;
    // nur das gewählte Fahrzeug einer SOFORT-Notarzt-Überstellung beeinflusst den Code (SNAW / Hubschrauber)
    return codeVorschlag(d, km, fzTyp) ?? (fzTyp ? codeVorschlag(d, km) : null);
  }

  /** Typ des zugeteilten Fahrzeugs (für den Code bei SOFORT-Notarzt-Überstellungen) */
  private ktFzTyp(k: KtAuftrag): string | null {
    const t = k.fz ? this.state.fahrzeuge[k.fz]?.rmTyp : null;
    return t === "SNAW" || t === "ITH" || t === "NAH" ? t : null;
  }

  /** Leeren Auftrag anlegen (z. B. Anruf direkt beim Disponenten) */
  ktNeuManuell(): string {
    const k = this.ktNeu(neueDaten(), "manuell");
    k.status = "aufnahme";
    k.d = neueDaten();
    k.wahr.d = neueDaten();
    this.emit();
    return k.id;
  }

  /**
   * Probe-Auftrag für den Testlauf: ein zufälliger Krankentransport bzw. eine Überstellung mit Anruf an der Hotline,
   * genau wie im Spiel erzeugt – kommt aber nicht in die Auftragsliste.
   */
  async probeKt(art: "kt" | "sek"): Promise<KtAuftrag | null> {
    let d: KtDaten | null = null;
    if (art === "sek") {
      const mitte = mitteVon(this.funkgruppe());
      const khs = store.list("hospitals").filter((h) => this.khImNetz(h));
      d = sekZufall({ mitte, khs, jetzt: this.state.zeit })?.[0] ?? null;
    } else
      for (let i = 0; i < 4 && !d; i++) {
        const adr = await this.wohnadresseImGebiet();
        if (!adr) continue;
        const heim: KtOrt = { lat: adr.lat, lon: adr.lon, label: adr.label };
        d = zufallsDaten({ heim, khMit: (b) => this.khMit(b, heim) }, this.state.zeit);
      }
    return d ? this.ktNeu(d, "hotline", undefined, true) : null;
  }

  /** Neue zufällige Überstellung zwischen Krankenhäusern (dringend: immer Anruf) */
  async generiereSek(quelle?: "online" | "hotline"): Promise<KtAuftrag | null> {
    const mitte = mitteVon(this.funkgruppe());
    // nur Häuser, die mit den installierten Straßenpaketen erreichbar sind
    const khs = store.list("hospitals").filter((h) => this.khImNetz(h));
    const ds = sekZufall({ mitte, khs, jetzt: this.state.zeit });
    if (!ds) return null;
    const q = quelle ?? (ds[0].sofort || Math.random() < 0.3 ? "hotline" : "online");
    const serie = ds.length > 1 ? `SEK-${Date.now().toString(36)}` : undefined;
    const k = this.ktNeu(ds[0], q, serie);
    if (ds[1]) this.ktNeu(ds[1], "online", serie);
    this.emit();
    return k;
  }

  private ktNeuerAnruf(folge: string | null): Anruf {
    return {
      status: "klingelt",
      seit: this.state.zeit,
      klingelBis: this.state.zeit + rnd(50, 80) * 1000,
      rueckrufUm: null,
      versuche: 1,
      rueckruf: false,
      angenommenVon: null,
      gespraech: [],
      antworten: {},
      kapitel: null,
      extra: { aufwertung: null, zusatz: null, polizei: false },
      ergebnis: null,
      folge,
    };
  }

  /** Neuer zufälliger Krankentransport (online angemeldet oder über die Hotline) */
  // (Ziele: das nächste passende Haus, siehe khMit – höchstens 70 km)
  async generiereKt(quelle?: "online" | "hotline"): Promise<KtAuftrag | null> {
    const nr = this.spielNr;
    let d: KtDaten | null = this.ktVonEinrichtung();
    for (let i = 0; i < 4 && !d; i++) {
      const adr = await this.wohnadresseImGebiet();
      if (!adr) continue;
      const heim: KtOrt = { lat: adr.lat, lon: adr.lon, label: adr.label };
      d = zufallsDaten({ heim, khMit: (b) => this.khMit(b, heim) }, this.state.zeit);
    }
    if (!d || nr !== this.spielNr) return null;
    const k = this.ktNeu(d, quelle ?? (Math.random() < 0.45 ? "hotline" : "online"));
    this.emit();
    return k;
  }

  /**
   * Etwa ein Drittel der Krankentransporte kommt aus Einrichtungen (Pflegeheim, Betreutes Wohnen, Reha,
   * Arztpraxis …) – nur zu deren KT-Zeiten (Abholung bzw. Ankunft dort). Arztpraxis = Einweisung ins KH.
   */
  private ktVonEinrichtung(): KtDaten | null {
    if (Math.random() > 0.35) return null;
    const GEWICHT: Record<string, number> = { pflegeheim: 5, betreutes_wohnen: 1.5, behinderteneinrichtung: 1, reha: 1.5, arztpraxis: 1, primaerversorgung: 1 };
    const orte = this.orteImGebiet().filter((o) => o.kind === "pois" && o.kategorien.some((k) => GEWICHT[k]));
    if (!orte.length) return null;
    for (let i = 0; i < 4; i++) {
      const gew = orte.map((o) => Math.max(...o.kategorien.map((k) => GEWICHT[k] ?? 0)));
      let r = Math.random() * gew.reduce((x, y) => x + y, 0);
      let o = orte[orte.length - 1];
      for (let j = 0; j < orte.length; j++) if ((r -= gew[j]) <= 0) {
        o = orte[j];
        break;
      }
      const kat = o.kategorien.find((k) => GEWICHT[k])!;
      // Einrichtung mit ihrem echten Namen, aber als Einrichtung gekennzeichnet (nicht „zu Hause“)
      const heim: KtOrt = { lat: o.lat, lon: o.lon, label: `${o.name}${o.ort ? `, ${o.ort}` : ""}`, einrichtung: EINRICHTUNG_LABEL[kat] ?? "Einrichtung" };
      if (store.list("hospitals").some((k) => distanceM(k, heim) < 300)) continue;
      const praxis = kat === "arztpraxis" || kat === "primaerversorgung";
      const d = zufallsDaten({ heim, khMit: (b) => this.khMit(b, heim), ...(praxis ? { typ: "einweisung" as const } : {}) }, this.state.zeit);
      if (!d) continue;
      // Zeitpunkt in der Einrichtung: Abholung dort bzw. Ankunft dort
      const dort = d.von === heim ? (d.abholung ?? (d.termin ? d.termin - 60 * 60_000 : this.state.zeit)) : (d.termin ?? d.abholung ?? this.state.zeit);
      if (katKtOffen(kat, dort)) return d;
    }
    return null;
  }

  /** Daueraufträge (Dialyse, Bestrahlung) für einen Tag anlegen – nur, was noch bevorsteht */
  private ktDauerLaeuft = false;
  private async ktDauer(tag0: number): Promise<void> {
    if (this.ktDauerLaeuft) return;
    this.ktDauerLaeuft = true;
    const nr = this.spielNr;
    try {
      const g = this.funkgruppe();
      const imGebiet = (h: { lat: number; lon: number }) => inFunkgruppe(g, h.lat, h.lon);
      const mitte = mitteVon(g);
      const alle = store.list("hospitals").filter((h) => this.khImNetz(h));
      for (const [bereich, jeKh] of [
        ["DIA", this.settings.dauerDialyseJeKh ?? 6],
        ["STR", this.settings.dauerStrahlJeKh ?? 3],
        ["CHE", this.settings.dauerChemoJeKh ?? 1],
      ] as const) {
        if (!dauerOffen(bereich, tag0)) continue;
        const moeglich = alle.filter((h) => bereicheVon(h).includes(bereich));
        // KH im Gebiet; gibt es dort keines, das nächstgelegene (bis 70 km)
        let mit = moeglich.filter(imGebiet);
        if (!mit.length) mit = moeglich.filter((h) => distanceM(h, mitte) < 70_000).sort((x, y) => distanceM(x, mitte) - distanceM(y, mitte)).slice(0, 1);
        const n = Math.round(mit.length * jeKh);
        if (!n) continue;
        const adressen = (await randomAddresses(g.bbox, n * 4)).filter((a) => inFunkgruppe(g, a.lat, a.lon) && this.istWohnadresse(a)).slice(0, n);
        if (nr !== this.spielNr) return;
        for (const a of adressen) {
          const heim: KtOrt = { lat: a.lat, lon: a.lon, label: a.label };
          const kh = mit.slice().sort((x, y) => distanceM(x, heim) - distanceM(y, heim))[0];
          const [hin, zurueck] = dauerDaten(heim, kh, bereich, tag0);
          const serie = `${bereich}-${a.lat.toFixed(4)}`;
          // nur Fahrten, die man noch schaffen kann (sonst wären sie gleich beim Start überfällig)
          for (const d of [hin, zurueck]) if (d.abholung! > this.state.zeit + 20 * MIN) this.ktNeu(d, "dauer", serie);
        }
      }
      this.emit();
    } finally {
      this.ktDauerLaeuft = false;
    }
  }

  private ktTick(t: number, dt: number): void {
    // vorgemerkte Fahrzeuge fahren zur berechneten Zeit selbst los
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const plan = fz.kt;
      if (!plan || plan.aktiv || !plan.losUm || t < plan.losUm || fz.einsatzId) continue;
      if (!this.statusDef(fz.status).verfuegbar || this.flugHindernis(fz)) continue;
      plan.losUm = null;
      plan.aktiv = true;
      this.ktFahrtStarten(fz, true);
    }
    // Daueraufträge für den aktuellen Tag
    const d = new Date(t);
    // ab dem Nachmittag sind auch die Fahrten des nächsten Tages schon bestellt
    if (this.mode !== "client" && !this.ktDauerLaeuft && this.settings.ktAktiv !== false && this.settings.generatorAktiv && !this.pilotTest) {
      const heute0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      const bis = d.getHours() >= 16 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime() : heute0;
      const geplant = typeof this.state.ktDauerTag === "number" ? this.state.ktDauerTag : -Infinity;
      if (geplant < bis) {
        const tag0 = geplant < heute0 ? heute0 : bis;
        this.state.ktDauerTag = tag0;
        void this.ktDauer(tag0);
      }
    }
    // Neue Aufträge nach Aufkommen der Stunde
    if (this.settings.generatorAktiv && !this.pilotTest) {
      const vd = VORLAGEN[vorlageVon(this.settings)];
      const rate = this.settings.ktAktiv === false ? 0 : (this.settings.stunden?.[d.getHours()]?.kt ?? 0) * vd.kt;
      if (Math.random() < (rate * dt) / 3_600_000) void this.generiereKt();
      const sekRate = this.settings.sekAktiv === false ? 0 : (this.settings.stunden?.[d.getHours()]?.sek ?? 0) * vd.sek;
      if (Math.random() < (sekRate * dt) / 3_600_000) void this.generiereSek();
    }
    for (const k of this.state.kt ?? []) {
      // vorgemerkt, aber im Plan des Fahrzeugs steht die Fahrt nicht (ältere Spielstände): wieder zu disponieren
      if (k.status === "vorgemerkt" && !(k.fz && this.state.fahrzeuge[k.fz]?.kt?.fahrten.some((f) => f.includes(k.id)))) {
        this.ktBegleitLoesen(k);
        k.fz = null;
        k.status = "offen";
        this.ktLog(k, "Kein Fahrzeug mehr vorgemerkt – neu disponieren");
      }
      const a = k.anruf;
      const kfz = k.fz ? this.state.fahrzeuge[k.fz] : undefined;
      const schonDa = !!kfz && kfz.status === "amBO" && (kfz.einsatzId === k.id || kfz.kt?.fahrten?.[0]?.[0] === k.id);
      // „Wo bleibt der Transport?“ nicht angenommen, inzwischen ist der Wagen da oder alles erledigt: kein Anruf mehr
      if (a?.nurNachfrage && ["klingelt", "verpasst"].includes(a.status) && (schonDa || ["anBord", "erledigt", "storniert"].includes(k.status))) {
        a.status = "beendet";
        a.seit = t;
        a.rueckrufUm = null;
        this.ktLog(k, "Nachfrage hat sich erledigt, der Anrufer hat aufgelegt");
      }
      // Anrufe: nicht angenommen → aufgelegt, später neuer Versuch
      if (a && a.status === "gehalten" && t >= (a.haltenBis ?? t)) {
        a.status = "verpasst";
        a.seit = t;
        a.haltenBis = null;
        a.rueckrufUm = t + rnd(2, 4) * MIN;
        a.gespraech.push({ zeit: t, echt: Date.now(), von: "system", text: "Der Anrufer hat aufgelegt – zu lange in der Warteschleife" });
        this.ktLog(k, "Anrufer hat in der Warteschleife aufgelegt");
      } else if (a && a.status === "klingelt" && t >= a.klingelBis) {
        a.status = "verpasst";
        a.seit = t;
        a.rueckrufUm = t + rnd(2, 4) * MIN;
        this.ktLog(k, "Anruf an der KT-Hotline nicht angenommen");
      } else if (a && a.status === "verpasst" && a.rueckrufUm !== null && t >= a.rueckrufUm) {
        a.status = "klingelt";
        a.seit = t;
        a.versuche++;
        a.klingelBis = t + rnd(50, 80) * 1000;
        a.rueckrufUm = null;
      }
      // „Wo bleibt der Transport?“ – wenn das Fahrzeug deutlich zu spät ist
      // (nicht, wenn der Wagen schon beim Patienten steht)
      if (!k.nachfrage && !schonDa && ["offen", "vorgemerkt", "unterwegs"].includes(k.status) && k.d.termin) {
        const soll = k.d.abholung ?? k.d.termin - 30 * MIN;
        if (t > soll + 15 * MIN) {
          k.nachfrage = true;
          const freundlich = Math.random() < 0.6;
          const wer = /^(Pflegekraft|Ärzt|Arzt) auf der/.test(k.wahr.anrufer.rolle) ? `${k.wahr.anrufer.name}, ${k.wahr.anrufer.rolle.replace(/^(Pflegekraft|Ärztin|Arzt) /, "")}` : k.wahr.anrufer.name;
          // der Patient selbst wartet auf „meinen Transport“
          const selbst = /^patient selbst/i.test(k.wahr.anrufer.rolle);
          const warten = selbst ? "Ich warte" : "Wir warten";
          const text = freundlich
            ? `Grüß Gott, ${wer} hier. ${warten} auf ${selbst ? "meinen Transport" : `den Transport für ${k.d.patient.name || "unseren Patienten"}`} – wissen Sie, wann der Wagen kommt?`
            : `Hallo?! ${wer}. ${warten} jetzt schon ewig auf ${selbst ? "meinen Transport" : `den Transport für ${k.d.patient.name || "den Patienten"}`}! Wo bleibt der denn?`;
          if (!k.anruf || k.anruf.status === "beendet") k.anruf = { ...this.ktNeuerAnruf(text), nurNachfrage: true };
          else k.anruf.folge = text;
          this.ktLog(k, "Nachfrage: Wo bleibt der Transport?");
        }
      }
    }
  }

  // ---------------- Hotline-Gespräch

  ktAnrufAnnehmen(id: string): void {
    const k = this.ktAuftrag(id);
    const a = k?.anruf;
    if (!k || !a) throw new Error("Kein Anruf");
    const ich = this.calltaker();
    if (a.status === "gehalten") {
      // Gehaltene Anrufe kann jeder Disponent aufgreifen
      if (a.angenommenVon && a.angenommenVon.pid !== ich.pid) a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `${ich.name} übernimmt das Gespräch` });
      this.andereHalten(ich, k.id);
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.haltenBis = null;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: "Gespräch fortgesetzt" });
      if (a.folge) {
        a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: a.folge });
        a.folge = null;
      }
    } else if (a.status === "aktiv") {
      if (a.angenommenVon && a.angenommenVon.pid !== ich.pid && (this.istOnline?.(a.angenommenVon.pid) ?? true)) {
        throw new Error(`Das Gespräch führt bereits ${a.angenommenVon.name}`);
      }
      this.andereHalten(ich, k.id);
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `${ich.name} übernimmt das Gespräch` });
    } else if (a.status === "klingelt" || a.status === "verpasst") {
      this.andereHalten(ich, k.id);
      a.rueckruf = a.status === "verpasst";
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.rueckrufUm = null;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `${a.rueckruf ? "Rückruf durch" : "Angenommen von"} ${ich.name}` });
      if (a.folge) {
        a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: a.folge });
        a.folge = null;
      }
    } else if (a.status === "beendet") {
      // Leitstelle ruft den Anrufer zurück
      this.andereHalten(ich, k.id);
      a.rueckruf = true;
      a.status = "aktiv";
      a.seit = this.state.zeit;
      a.angenommenVon = { ...ich };
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: `Rückruf durch ${ich.name}` });
      a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "anrufer", text: pick(["Ja, hallo?", "Ja, bitte?", "Hallo, ja?"]) });
    } else throw new Error("Das Gespräch ist beendet");
    k.bearbeiter = { ...ich };
    this.emit();
  }

  ktAnrufNachricht(id: string, von: "leitstelle" | "anrufer", text: string, quelle?: "ki" | "fest"): void {
    const a = this.ktAuftrag(id)?.anruf;
    if (!a || a.status !== "aktiv") return;
    // Zahlen des Anrufers immer als Ziffern („eins“ → „1“)
    const t = (von === "anrufer" ? zahlenAlsZiffern(text) : text).trim().slice(0, 1500);
    if (!t) return;
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von, text: t, wer: von === "leitstelle" ? this.calltaker().name : undefined, quelle });
    this.emit();
  }

  ktAnrufHalten(id: string): void {
    const k = this.ktAuftrag(id);
    const a = k?.anruf;
    if (!k || !a || a.status !== "aktiv") return;
    this.halten(a);
    this.ktLog(k, "Anrufer wird gehalten");
    this.emit();
  }

  ktAnrufBeenden(id: string): void {
    const k = this.ktAuftrag(id);
    const a = k?.anruf;
    if (!k || !a || (a.status !== "aktiv" && a.status !== "gehalten")) return;
    a.status = "beendet";
    a.gespraech.push({ zeit: this.state.zeit, echt: Date.now(), von: "system", text: "Gespräch beendet" });
    this.emit();
  }

  // ---------------- Auftrag bearbeiten

  ktSetze(id: string, patch: Partial<KtDaten>): void {
    const k = this.ktAuftrag(id);
    if (!k) return;
    if (k.status === "anBord" || k.status === "erledigt" || k.status === "storniert") throw new Error("Der Auftrag kann nicht mehr geändert werden");
    k.d = { ...k.d, ...patch, patient: { ...k.d.patient, ...(patch.patient ?? {}) } };
    if (patch.sek) k.d.sek = { ...patch.sek };
    // Krankenhaus → Krankenhaus: Überstellung mit Zusatzangaben
    const beideKh = !!k.d.von?.khId && !!k.d.nach?.khId;
    if (beideKh && !k.d.sek) k.d.sek = sekLeer();
    // ein Ort ist eine Adresse: Krankentransport, keine Überstellung
    if (!beideKh && k.d.sek && k.d.von && k.d.nach) k.d.sek = null;
    if ("code" in patch) k.d.codeManuell = !!patch.code;
    if (!k.d.codeManuell) k.d.code = this.ktCodeFuer(k.d, this.ktFzTyp(k));
    // Entweder Abholzeit oder Termin: die andere Zeit rechnet das Spiel aus
    if ("abholung" in patch) k.d.zeitVorgabe = patch.abholung ? "abholung" : k.d.termin && k.d.zeitVorgabe === "abholung" ? null : k.d.zeitVorgabe;
    if ("termin" in patch) k.d.zeitVorgabe = patch.termin ? "termin" : k.d.abholung && k.d.zeitVorgabe === "termin" ? null : k.d.zeitVorgabe;
    if ("abholung" in patch || "termin" in patch || "von" in patch || "nach" in patch || "lage" in patch) void this.ktZeitenRechnen(k.id);
    this.emit();
  }

  /** Aus der vorgegebenen Zeit die andere berechnen: Fahrzeit Abholort → Ziel plus Einladen und Übergabe */
  private async ktZeitenRechnen(id: string): Promise<void> {
    const k = this.ktAuftrag(id);
    if (!k || !k.d.zeitVorgabe || !k.d.von || !k.d.nach) return;
    const sek = (await travelTimes(k.d.nach, [k.d.von]))[0];
    const k2 = this.ktAuftrag(id);
    if (!k2 || !k2.d.von || !k2.d.nach || sek === null || sek === undefined) return;
    const laden = (k2.d.lage === "liegend" ? 15 : 10) * MIN + 10 * MIN;
    const fuenf = 5 * MIN;
    if (k2.d.zeitVorgabe === "termin" && k2.d.termin) {
      k2.d.abholung = Math.floor((k2.d.termin - sek * 1000 - laden) / fuenf) * fuenf;
    } else if (k2.d.zeitVorgabe === "abholung" && k2.d.abholung) {
      k2.d.termin = Math.ceil((k2.d.abholung + sek * 1000 + laden) / fuenf) * fuenf;
    } else return;
    this.emit();
  }

  /** Telefonisch aufgenommenen Auftrag anlegen (Pflichtfelder prüfen) */
  ktAnlegen(id: string): void {
    const k = this.ktAuftrag(id);
    if (!k || k.status !== "aufnahme") return;
    const fehlt = [
      !k.d.patient.name && "Name",
      !k.d.von && "Abholort",
      !k.d.nach && "Ziel",
      // sofort: die Abholzeit ist egal (Paul 12.11.2026)
      !k.d.sofort && !codeInfo(k.d.code).sofort && !k.d.termin && !k.d.abholung && "Termin oder Abholzeit",
      !k.d.lage && "Transportart (gehfähig/Tragsessel/liegend)",
      !k.d.code && "Code",
    ].filter(Boolean);
    if (fehlt.length) throw new Error(`Bitte noch eintragen: ${fehlt.join(", ")}`);
    k.status = "offen";
    this.ktLog(k, "Auftrag angelegt");
    this.emit();
  }

  /** Auftrag stornieren (z. B. Termin abgesagt) */
  ktStorno(id: string, grund = "storniert"): void {
    const k = this.ktAuftrag(id);
    if (!k) return;
    if (k.status === "anBord") throw new Error("Patient ist schon an Bord");
    if (k.fz) this.ktAusPlan(k);
    else this.ktBegleitLoesen(k);
    k.status = "storniert";
    this.ktLog(k, `Storniert: ${grund}`);
    this.emit();
  }

  // ---------------- Disposition

  /** Fahrzeugvorschläge für einen Auftrag: zuerst die passenden, darunter Ersatz (Regelrettungsdienst) */
  /** alle = jedes Fahrzeug, das nicht im Notfalleinsatz ist (für die Suche), sonst nur passende und Ersatz */
  async ktVorschlaege(id: string, alle_ = false): Promise<KtVorschlag[]> {
    const k = this.ktAuftrag(id);
    const von = k?.d.von;
    if (!k || !von) return [];
    const info = codeInfo(k.d.code);
    // Fahrzeit vom Abholort zum Ziel (für „los spätestens“ und die Hubschrauber-Frage)
    let fahrzeit = 0;
    if (k.d.nach) fahrzeit = (await travelTimes(k.d.nach, [von]))[0] ?? 0;
    const soll = k.d.abholung ?? (k.d.termin ? k.d.termin - fahrzeit * 1000 - 15 * MIN : null);
    const um = Math.max(this.state.zeit, soll ?? this.state.zeit);
    // abgemeldete Fahrzeuge fallen weg (Paul 12.11.2026) – außer sie haben zur Abholzeit laut Dienstplan Dienst:
    // die kann man für später vormerken (Ticket 28, Paul 14.12.2026). Von Hand abgemeldete und defekte bleiben weg.
    const spaeterImDienst = (f: SimFahrzeug) => !!f.ausserDienst && f.dienstBeginn != null && f.dienstBeginn <= um && !f.ersatzFuer && !(f.defektBis && f.defektBis > um) && um > this.state.zeit && this.imDienstUm(f, um);
    let alle = Object.values(this.state.fahrzeuge).filter(
      (f) => !f.einsatzId && !istFlughafenFz(f) && ((!f.ausserDienst && f.status !== "abgemeldet" && (this.verfuegbar(f) || f.kt)) || spaeterImDienst(f)),
    );
    // nur Fahrzeuge, die zur Abholzeit laut Dienstplan im Dienst sind (auch solche, die erst später anfangen)
    const imDienst = new Set(alle.filter((f) => this.imDienstUm(f, um)).map((f) => f.id));
    if (!alle_) alle = alle.filter((f) => imDienst.has(f.id));

    // Welche Typen passen (Vorschlag), welche nur als Ersatz; Paare = mit NEF
    type Wahl = { typen: RmTyp[]; nef?: boolean; ersatz: boolean; hinweis?: string };
    const w: Wahl[] = [];
    const flugSinnvoll = fahrzeit > 30 * 60 && !k.d.sek?.instabil;
    if (info.gruppe === "KT") {
      w.push({ typen: ["KTW"], ersatz: false });
      w.push({ typen: ["RTW", "RTW-C"], ersatz: true, hinweis: "RTW – nur wenn nötig" });
    } else {
      // Art der Überstellung aus den Bedingungen des Codes (früher aus der Ziffer im Code)
      const z = info.inkubator ? 8 : info.arzt ? (info.flug ? 7 : 6) : info.monitoring ? 6 : 3;
      const ith: Wahl = { typen: ["ITH"], ersatz: false, hinweis: "Intensivtransporthubschrauber" };
      const nah: Wahl = { typen: ["NAH"], ersatz: false, hinweis: "Hubschrauber" };
      // Notarzt-Überstellung bodengebunden: Transportfahrzeug + NEF (Paul 12.11.2026: RTW(-C), SRTW oder KTW mit NEF)
      const mitNef: Wahl = { typen: ["SRTW", "RTW", "RTW-C", "KTW"], nef: true, ersatz: true, hinweis: "mit NEF" };
      if (z <= 3) {
        w.push({ typen: ["SKTW"], ersatz: false });
        w.push({ typen: ["KTW", "SRTW", "RTW", "RTW-C"], ersatz: true, hinweis: "kein SKTW frei" });
      } else if (z === 6 && (info.fahrzeug === "SRTW" || (info.monitoring && !info.arzt))) {
        w.push({ typen: ["SRTW"], ersatz: false });
        w.push({ typen: ["RTW", "RTW-C"], ersatz: true, hinweis: "kein SRTW frei" });
      } else if (z === 6) {
        if (!info.fahrzeug && flugSinnvoll) w.push(ith, nah);
        w.push({ typen: ["SNAW"], ersatz: false });
        w.push(mitNef);
        if (info.fahrzeug && flugSinnvoll) w.push({ ...ith, ersatz: true }, { ...nah, ersatz: true });
      } else if (z === 7) {
        w.push(ith, nah);
        w.push({ typen: ["SNAW"], ersatz: true, hinweis: "kein Hubschrauber" });
        w.push(mitNef);
      } else {
        // Inkubator-/Kinderüberstellung: ITH oder SNAW
        if (info.fahrzeug === "SNAW") w.push({ typen: ["SNAW"], ersatz: false }, { ...ith, ersatz: true });
        else if (info.fahrzeug === "ITH") w.push(ith, nah, { typen: ["SNAW"], ersatz: true });
        else w.push(ith, { typen: ["SNAW"], ersatz: false });
        w.push({ ...mitNef, hinweis: "mit NEF, Inkubator vom Krankenhaus" });
      }
    }

    // Überstellung eines sehr schweren Patienten: BIT zuerst (mit NEF, wenn ein Arzt nötig ist)
    if (info.gruppe === "SEK" && k.d.sek?.bit) w.unshift({ typen: ["BIT"], nef: info.arzt, ersatz: false, hinweis: info.arzt ? "Schwerlast, mit NEF" : "Schwerlast" });
    const typVon = new Map<string, Wahl>();
    for (const x of w) for (const t of x.typen) if (!typVon.has(t)) typVon.set(t, x);
    const anders: Wahl = { typen: [], ersatz: true, hinweis: "anderer Fahrzeugtyp" };
    const kandidaten = alle_ ? alle : alle.filter((f) => typVon.has(f.rmTyp) && (info.gruppe !== "KT" || f.rmTyp !== "SKTW"));
    const boden = kandidaten.filter((f) => !fliegt(f));
    const zeiten = await travelTimes(von, boden.map((f) => ({ lat: f.lat, lon: f.lon })));
    const faktor = info.sondersignal ? this.settings.sondersignalFaktor : 1;
    const eta = new Map<string, number | null>();
    boden.forEach((f, i) => eta.set(f.id, zeiten[i] === null ? null : zeiten[i]! * faktor + this.ausrueckSek(f, true)));
    for (const f of kandidaten.filter((x) => fliegt(x))) {
      eta.set(f.id, distanceM(f, von) / (this.settings.nahGeschwindigkeit / 3.6) + this.ausrueckSek(f, true) + 90);
    }
    // bestes freies NEF für Paare
    let nef: { fz: SimFahrzeug; sek: number } | null = null;
    const nefListe: { fz: SimFahrzeug; sek: number }[] = [];
    if (w.some((x) => x.nef) || info.gruppe === "SEK") {
      const nefs = Object.values(this.state.fahrzeuge).filter((f) => f.rmTyp === "NEF" && this.verfuegbar(f) && !f.kt);
      const nu = nefs.map((f) => this.naUmweg(f));
      const nz = await travelTimes(von, nefs.map((f, i) => nu[i]?.start ?? { lat: f.lat, lon: f.lon }));
      nefs.forEach((f, i) => {
        const s = nz[i] === null ? null : (nz[i]! + (nu[i]?.sek ?? 0)) * faktor + this.ausrueckSek(f, true);
        if (s === null) return;
        nefListe.push({ fz: f, sek: s });
        if (w.some((x) => x.nef) && (!nef || s < nef.sek)) nef = { fz: f, sek: s };
      });
    }
    const out: KtVorschlag[] = [];
    for (const fz of kandidaten) {
      const wahl = typVon.get(fz.rmTyp) ?? anders;
      const hinweise: string[] = [];
      if (wahl.hinweis) hinweise.push(wahl.hinweis);
      if (!imDienst.has(fz.id)) hinweise.push("zur Abholzeit nicht im Dienst");
      else if (fz.ausserDienst) hinweise.push(fz.dienstBeginn ? `Dienstbeginn ${hhmm(fz.dienstBeginn)} – nur vormerken` : "jetzt außer Dienst – nur vormerken");
      const hindernis = this.flugHindernis(fz);
      if (hindernis && !alle_) continue;
      if (hindernis) hinweise.push(hindernis);
      let sek = eta.get(fz.id) ?? null;
      let begleit: SimFahrzeug | null = null;
      if (wahl.nef) {
        const n = nef as { fz: SimFahrzeug; sek: number } | null;
        if (!n) hinweise.push("kein NEF frei");
        else {
          begleit = n.fz;
          if (sek !== null) sek = Math.max(sek, n.sek);
        }
      }
      if (fz.kt?.aktiv) hinweise.push(`fährt KT, ${fz.kt.fahrten.length} Fahrt(en) geplant`);
      else if (fz.kt) hinweise.push(`vorgemerkt (${fz.kt.fahrten.flat().length})`);
      out.push({ fz, begleit, sekunden: sek, hinweis: hinweise.join(" · ") || null, losSpaetestens: soll && sek !== null ? soll - sek * 1000 : null, ersatz: wahl.ersatz, rang: wahl === anders ? 99 : w.indexOf(wahl) });
    }
    // Überstellung: freie NEF zum Dazu-Alarmieren (Notarzt-Begleitung zu jedem bodengebundenen Transportfahrzeug)
    if (info.gruppe === "SEK" && !alle_)
      for (const n of nefListe.sort((a, b) => a.sek - b.sek).slice(0, 4))
        out.push({ fz: n.fz, begleit: null, sekunden: n.sek, hinweis: "Notarzt-Begleitung", losSpaetestens: null, ersatz: true, rang: 98, nurBegleit: true });
    return out.sort((a, b) => Number(a.ersatz) - Number(b.ersatz) || (a.ersatz ? 0 : a.rang - b.rang) || (a.sekunden ?? 1e9) - (b.sekunden ?? 1e9));
  }

  /**
   * Transport einem Fahrzeug zuteilen.
   * modus: „neu“ = eigene Fahrt (hinten anhängen), „sammel“ = zur letzten noch nicht begonnenen Fahrt dazu
   * (Sammelfahrt; auch zur laufenden, solange noch kein Patient an Bord ist).
   * begleitId: NEF, das mitfährt (Notarzt-Überstellung mit RTW/SRTW)
   */
  /**
   * Geht „Zusätzlich mitnehmen“ (Mehrfachtransport) mit diesem Fahrzeug? null = ja, sonst der Grund
   * (dieselben Prüfungen wie ktVormerken mit modus „sammel“, inkl. Platz im Fahrzeug)
   */
  ktSammelGrund(id: string, fzId: string, begleitId?: string | null): string | null {
    const k = this.ktAuftrag(id);
    const fz = this.state.fahrzeuge[fzId];
    const plan = fz?.kt;
    if (!k || !fz || !plan?.fahrten.length) return "keine andere Fahrt";
    const letzte = plan.fahrten[plan.fahrten.length - 1].filter((x) => x !== k.id);
    if (!letzte.length) return "keine andere Fahrt";
    const laufend = plan.aktiv && plan.fahrten.length === 1;
    if (laufend && letzte.some((x) => this.ktAuftrag(x)?.status === "anBord")) return "es ist schon ein Patient an Bord";
    if (letzte.some((x) => this.ktAuftrag(x)?.begleit) || begleitId || k.begleit) return "Notarzt-Überstellung: kein Mehrfachtransport";
    if ([...letzte.map((x) => this.ktAuftrag(x)?.d.code), k.d.code].some((c) => codeInfo(c).sondersignal)) return "Fahrt mit Blaulicht: kein Mehrfachtransport";
    return passt([...letzte.map((x) => this.ktAuftrag(x)?.d), k.d].filter((x): x is KtDaten => !!x));
  }

  async ktVormerken(id: string, fzId: string, modus: "neu" | "sammel" = "neu", begleitId?: string | null): Promise<void> {
    const k = this.ktAuftrag(id);
    const fz = this.state.fahrzeuge[fzId];
    if (!k || !fz) throw new Error("Nicht gefunden");
    if (!["offen", "vorgemerkt"].includes(k.status)) throw new Error("Der Auftrag ist nicht offen");
    const info = codeInfo(k.d.code);
    if (fz.rmTyp === "SKTW" && info.gruppe === "KT") throw new Error("SKTW fahren nur Überstellungen zwischen Krankenhäusern");
    if (fz.einsatzId) throw new Error(`${fz.funkrufname} ist in einem Notfalleinsatz`);
    const hindernis = this.flugHindernis(fz);
    if (hindernis) throw new Error(`${fz.funkrufname}: ${hindernis}`);
    if (fz.rmTyp === "NEF") throw new Error("Das NEF fährt nur als Notarzt-Begleitung mit – bitte zusätzlich ein Transportfahrzeug wählen");
    if (fz.ausserDienst) {
      const ab = Math.max(this.state.zeit, k.d.abholung ?? (k.d.termin ? k.d.termin - 60 * MIN : this.state.zeit));
      if (!this.imDienstUm(fz, ab)) throw new Error(`${fz.funkrufname} hat zur Abholzeit keinen Dienst`);
    }
    const nef = begleitId ? this.state.fahrzeuge[begleitId] : undefined;
    if (begleitId && (!nef || nef.einsatzId || nef.kt)) throw new Error("Das NEF ist nicht mehr frei");
    if (nef && fliegt(fz)) throw new Error(`${fz.funkrufname} fliegt – ohne NEF-Begleitung`);
    if (k.fz) this.ktAusPlan(k);
    const plan = (fz.kt ??= { fahrten: [], aktiv: false, halte: [], halt: 0 });
    let ziel: string[] | null = null;
    if (modus === "sammel" && plan.fahrten.length) {
      const letzte = plan.fahrten[plan.fahrten.length - 1];
      const laufend = plan.aktiv && plan.fahrten.length === 1;
      const schonAnBord = laufend && letzte.some((x) => this.ktAuftrag(x)?.status === "anBord");
      if (schonAnBord) throw new Error("Es ist schon ein Patient an Bord – bitte als eigene Fahrt anhängen");
      if (letzte.some((x) => this.ktAuftrag(x)?.begleit) || begleitId) throw new Error("Notarzt-Überstellung: kein Mehrfachtransport");
      if ([...letzte.map((x) => this.ktAuftrag(x)?.d.code), k.d.code].some((c) => codeInfo(c).sondersignal)) throw new Error("Fahrt mit Blaulicht: kein Mehrfachtransport");
      ziel = letzte;
    }
    const gruppe = ziel ? [...ziel, k.id] : [k.id];
    const grund = passt(gruppe.map((x) => (x === k.id ? k.d : this.ktAuftrag(x)?.d)).filter((x): x is KtDaten => !!x));
    if (grund) {
      if (!plan.fahrten.length && !plan.aktiv) fz.kt = null;
      throw new Error(grund);
    }
    if (ziel) ziel.push(k.id);
    else plan.fahrten.push([k.id]);
    k.fz = fz.id;
    // SOFORT mit Notarzt: das geschickte Fahrzeug (SNAW, Hubschrauber, RTW + NEF) bestimmt den Code
    if (!k.d.codeManuell && codeInfo(k.d.code).arzt && k.d.sofort) {
      const neu = this.ktCodeFuer(k.d, this.ktFzTyp(k));
      if (neu && neu !== k.d.code) {
        k.d.code = neu;
        this.ktLog(k, `Code ${neu} (${fz.rmTyp})`);
      }
    }
    if (nef) {
      nef.kt = { fahrten: [[k.id]], aktiv: false, halte: [], halt: 0 };
      k.begleit = nef.id;
    }
    const sofort = plan.aktiv && plan.fahrten[0].includes(k.id);
    k.status = sofort ? "unterwegs" : "vorgemerkt";
    this.ktLog(k, `${fz.funkrufname}${nef ? ` + ${nef.funkrufname}` : ""} ${sofort ? "zugeteilt (Mehrfachtransport)" : ziel ? "vorgemerkt (Mehrfachtransport)" : "vorgemerkt"}`);
    if (sofort) this.ktFunkSpruch(fz, `zusätzlicher Transport ${k.nummer}: ${k.d.patient.name || "Patient"}, ${k.d.von?.label ?? ""}, nach ${k.d.nach?.label ?? ""}`);
    if (sofort) this.ktHalteNeu(fz);
    else if (!plan.aktiv && plan.fahrten[0]?.includes(k.id)) await this.ktLosUmRechnen(fz);
    this.emit();
  }

  /**
   * Ausrückzeitpunkt der ersten vorgemerkten Fahrt: früheste Abholzeit minus Anfahrt und Ausrücken.
   * Zu diesem Zeitpunkt fährt das Fahrzeug selbst los.
   */
  private async ktLosUmRechnen(fz: SimFahrzeug): Promise<void> {
    const plan = fz.kt;
    if (!plan || plan.aktiv) return;
    const ks = (plan.fahrten[0] ?? []).map((x) => this.ktAuftrag(x)).filter((x): x is KtAuftrag => !!x && !!x.d.von);
    if (!ks.length) return;
    const zeitAb = (k: KtAuftrag) => k.d.abholung ?? (k.d.termin ?? this.state.zeit) - 45 * MIN;
    const erste = ks.sort((a, b) => zeitAb(a) - zeitAb(b))[0];
    const sek = (await travelTimes(erste.d.von!, [{ lat: fz.lat, lon: fz.lon }]))[0] ?? 15 * 60;
    if (fz.kt !== plan || plan.aktiv) return;
    plan.losUm = Math.floor((zeitAb(erste) - sek * 1000 - 3 * MIN) / MIN) * MIN;
    for (const k of ks) this.ktLog(k, `${fz.funkrufname} rückt um ${hhmm(Math.max(plan.losUm, this.state.zeit))} aus`);
  }

  /**
   * Fahrzeug ist mehr als 30 Minuten zu früh am Abholort: Entscheidung der Leitstelle.
   * „warten“: wartet, bis der Patient fertig ist. „frei“: meldet sich frei und fährt zur Dienststelle,
   * der Transport steht wieder undisponiert in der Liste.
   */
  ktFrueh(fzId: string, wahl: "warten" | "frei"): string {
    const fz = this.state.fahrzeuge[fzId];
    const plan = fz?.kt;
    const k = plan?.fruehFrage ? this.ktAuftrag(plan.fruehFrage) : undefined;
    if (!fz || !plan || !k) throw new Error("Keine offene Frage dieses Fahrzeugs");
    plan.fruehFrage = null;
    if (wahl === "warten") {
      this.ktLog(k, `${fz.funkrufname} wartet am Abholort, bis der Patient fertig ist`);
      this.emit();
      return "warten am Abholort, bis der Patient fertig ist";
    }
    this.ktAusPlan(k);
    k.status = "offen";
    this.ktLog(k, `${fz.funkrufname} meldet sich frei (zu früh) – Transport undisponiert`);
    // weitere Transporte des Fahrzeugs: gleich weiter, sonst frei – es steht am Abholort, also Frei Funk und zurück zur Wache
    if (fz.kt?.aktiv && fz.phase === "ktHalt") this.ktNaechsterHalt(fz);
    else if (!fz.kt && !["rueckfahrt", "routing"].includes(fz.phase)) this.freigeben(fz);
    this.emit();
    return fz.kt ? "verstanden, fahren weiter zum nächsten Transport" : "verstanden, frei über Funk, fahren zurück zur Dienststelle";
  }

  /** Vorgemerktes Fahrzeug losschicken (ein begleitendes NEF fährt mit los) */
  ktSchicken(fzId: string): void {
    const fz = this.state.fahrzeuge[fzId];
    const plan = fz?.kt;
    if (!fz || !plan || !plan.fahrten.length) throw new Error("Nichts vorgemerkt");
    if (plan.aktiv) return;
    if (fz.einsatzId) throw new Error(`${fz.funkrufname} ist in einem Notfalleinsatz`);
    if (!this.statusDef(fz.status).verfuegbar) throw new Error(`${fz.funkrufname} ist nicht verfügbar`);
    const hindernis = this.flugHindernis(fz);
    if (hindernis) throw new Error(`${fz.funkrufname}: ${hindernis}`);
    plan.aktiv = true;
    this.ktFahrtStarten(fz, true);
    this.emit();
  }

  /** Vormerkung eines Transports lösen (Fahrzeug steht noch) */
  ktLoesen(id: string): void {
    const k = this.ktAuftrag(id);
    if (!k?.fz) return;
    const fz = this.state.fahrzeuge[k.fz];
    if (fz?.kt?.aktiv && fz.kt.fahrten[0]?.includes(k.id)) throw new Error("Das Fahrzeug ist schon unterwegs – Storno über Funk");
    this.ktAusPlan(k);
    k.status = "offen";
    this.ktLog(k, "Vormerkung gelöst");
    this.emit();
  }

  /** Storno über Funk: Fahrzeug ohne Patient an Bord bricht die Fahrten ab */
  ktFunkStorno(fzId: string): void {
    const fz = this.state.fahrzeuge[fzId];
    const plan = fz?.kt;
    if (!fz || !plan) return;
    if (plan.aktiv && this.ktPatientAnBord(fz)) throw new Error("Es ist ein Patient an Bord – Storno nicht möglich");
    if (plan.aktiv) this.ktFunkSpruch(fz, "Storno für eure Krankentransporte");
    this.ktPlanLoesen(fz, plan.aktiv ? "Storno über Funk" : "Vormerkung aufgehoben");
    this.emit();
  }

  /** Durchsage an ein KT-Fahrzeug: geht über Funk hinaus, sobald der Kanal frei ist */
  private ktFunkSpruch(fz: SimFahrzeug, text: string): void {
    this.leoRuftAn(fz, `${this.rufname(fz)} von LEO, kommen`, `Hier LEO, ${text}, kommen`);
  }

  /** Hat das Fahrzeug einen eigenen Patienten an Bord? (Begleit-NEF zählt nicht) */
  ktPatientAnBord(fz: SimFahrzeug): boolean {
    return !!fz.kt?.aktiv && (fz.kt.fahrten[0] ?? []).some((x) => {
      const k = this.ktAuftrag(x);
      return k?.status === "anBord" && k.fz === fz.id;
    });
  }

  /** Fahrzeug fährt KT ohne Patient an Bord: kann für einen Notfall abgezogen werden */
  ktAbziehbar(fz: SimFahrzeug): boolean {
    return !!fz.kt?.aktiv && !fz.einsatzId && !this.ktPatientAnBord(fz) && fz.phase !== "ktReinigung";
  }

  /** Alle Transporte eines Fahrzeugs zurück in „nicht disponiert“ */
  private ktPlanLoesen(fz: SimFahrzeug, grund: string, frei = true): void {
    const plan = fz.kt;
    if (!plan) return;
    const warAktiv = plan.aktiv;
    for (const id of plan.fahrten.flat()) {
      const k = this.ktAuftrag(id);
      if (!k || k.status === "erledigt" || k.status === "storniert") continue;
      if (k.begleit === fz.id && k.fz !== fz.id) {
        // nur Begleitung (NEF): der Transport bleibt, der Notarzt fehlt
        k.begleit = null;
        this.ktLog(k, `${grund}: ${fz.funkrufname} begleitet nicht mehr – Notarzt fehlt`);
        continue;
      }
      if (k.status === "anBord") continue;
      this.ktBegleitLoesen(k);
      k.status = "offen";
      k.fz = null;
      this.ktLog(k, `${grund} – neu disponieren`);
    }
    fz.kt = null;
    fz.blaulicht = false;
    if (warAktiv && !fz.einsatzId && frei) this.freigeben(fz);
  }

  /** Begleitendes NEF eines Transports freigeben */
  private ktBegleitLoesen(k: KtAuftrag): void {
    const nef = k.begleit ? this.state.fahrzeuge[k.begleit] : undefined;
    k.begleit = null;
    if (!nef?.kt) return;
    const warAktiv = nef.kt.aktiv;
    nef.kt.fahrten = nef.kt.fahrten.map((f) => f.filter((x) => x !== k.id)).filter((f) => f.length);
    if (!nef.kt.fahrten.length) {
      nef.kt = null;
      if (warAktiv && !nef.einsatzId) this.freigeben(nef);
    }
  }

  /** Transport aus dem Plan seines Fahrzeugs entfernen */
  private ktAusPlan(k: KtAuftrag): void {
    this.ktBegleitLoesen(k);
    const fz = k.fz ? this.state.fahrzeuge[k.fz] : undefined;
    k.fz = null;
    const plan = fz?.kt;
    if (!fz || !plan) return;
    const lief = plan.aktiv && plan.fahrten[0]?.includes(k.id);
    // die laufende Fahrt bleibt stehen, auch wenn sie jetzt leer ist: ktFahrtFertig nimmt sie weg (sonst fiele die nächste aus)
    plan.fahrten = plan.fahrten.map((f) => f.filter((x) => x !== k.id)).filter((f, i) => f.length || (lief && i === 0));
    if (lief) {
      if (!plan.fahrten[0].some((x) => ["unterwegs", "anBord"].includes(this.ktAuftrag(x)?.status ?? ""))) {
        // laufende Fahrt ist leer: nächste Fahrt oder Ende
        this.ktFahrtFertig(fz, false);
      } else this.ktHalteNeu(fz);
    } else if (!plan.fahrten.length && !plan.aktiv) fz.kt = null;
    else if (!plan.aktiv) {
      plan.losUm = null;
      void this.ktLosUmRechnen(fz).then(() => this.emit());
    }
  }

  /**
   * Halte der laufenden Fahrt (neu) berechnen. Mehrfachtransport: die kürzeste Reihenfolge über alle
   * Abhol- und Zielorte (jeder Patient wird abgeholt, bevor er abgeliefert wird; gleiche Orte zählen einmal).
   */
  private ktHalteNeu(fz: SimFahrzeug): void {
    const plan = fz.kt!;
    const ids = plan.fahrten[0] ?? [];
    const ks = ids.map((x) => this.ktAuftrag(x)).filter((x): x is KtAuftrag => !!x);
    const zeitAb = (k: KtAuftrag) => k.d.abholung ?? (k.d.termin ?? 0) - 45 * MIN;
    const ab = ks.filter((k) => k.status === "unterwegs" || k.status === "vorgemerkt").sort((a, b) => zeitAb(a) - zeitAb(b));
    const an = ks.filter((k) => k.status !== "erledigt" && k.status !== "storniert").sort((a, b) => (a.d.termin ?? 0) - (b.d.termin ?? 0));
    type Halt = { kt: string; art: "ab" | "an" };
    // gerade an einem Halt (Patient wird eingeladen / übergeben): der bleibt der erste
    const jetzt = fz.phase === "ktHalt" ? plan.halte[plan.halt] : undefined;
    const fest = jetzt && this.ktHaltGilt(fz, jetzt) ? jetzt : undefined;
    let offen: Halt[] = [...ab.map((k) => ({ kt: k.id, art: "ab" as const })), ...an.map((k) => ({ kt: k.id, art: "an" as const }))];
    if (fest) offen = offen.filter((h) => !(h.kt === fest.kt && h.art === fest.art));
    const ort = (h: Halt) => {
      const k = this.ktAuftrag(h.kt)!;
      return h.art === "ab" ? k.d.von : k.d.nach;
    };
    const start = fest ? (ort(fest) ?? fz) : fz;
    let beste = offen;
    if (ks.length > 1 && offen.length <= 8) {
      let besteKm = Infinity;
      const weg: Halt[] = [];
      const genutzt = new Set<number>();
      const suche = (von: LatLon, km: number) => {
        if (km >= besteKm) return;
        if (weg.length === offen.length) {
          besteKm = km;
          beste = [...weg];
          return;
        }
        offen.forEach((h, i) => {
          if (genutzt.has(i)) return;
          // abliefern erst, wenn der Patient an Bord ist bzw. vorher abgeholt wurde
          if (h.art === "an" && offen.some((x, j) => x.kt === h.kt && x.art === "ab" && !genutzt.has(j))) return;
          const o = ort(h);
          const d = o ? distanceM(von, o) / 1000 : 0;
          genutzt.add(i);
          weg.push(h);
          suche(o ?? von, km + d + weg.length * 1e-6);
          weg.pop();
          genutzt.delete(i);
        });
      };
      suche(start, 0);
    }
    plan.halte = fest ? [fest, ...beste] : beste;
    plan.halt = 0;
    // fährt gerade: zum (neuen) ersten Halt umleiten
    if (plan.aktiv && (fz.phase === "ktFahrt" || fz.phase === "routing") && plan.halte.length) this.ktNaechsterHalt(fz);
  }

  private ktFahrtStarten(fz: SimFahrzeug, ausruecken: boolean): void {
    const plan = fz.kt!;
    for (const id of plan.fahrten[0] ?? []) {
      const k = this.ktAuftrag(id);
      if (k && k.status === "vorgemerkt" && k.fz === fz.id) {
        k.status = "unterwegs";
        this.ktLog(k, `${fz.funkrufname} unterwegs`);
      }
      // begleitendes NEF fährt mit los
      const nef = k?.begleit && k.fz === fz.id ? this.state.fahrzeuge[k.begleit] : undefined;
      if (nef?.kt && !nef.kt.aktiv && nef.kt.fahrten[0]?.includes(id) && !nef.einsatzId) {
        nef.kt.aktiv = true;
        this.ktLog(k!, `${nef.funkrufname} unterwegs (Begleitung)`);
        this.ktFahrtStarten(nef, true);
      }
    }
    plan.halte = [];
    plan.wartetSeit = null;
    plan.fruehFrage = null;
    this.ktHalteNeu(fz);
    const aufWache = ausruecken && (fz.status === "freiWache" || fz.status === "bereitschaft");
    const sek = ausruecken ? this.ausrueckSek(fz, false) : rnd(5, 15);
    this.setStatus(fz, aufWache ? "alarmWache" : "alarmFunk");
    fz.fahrt = null;
    fz.phase = "ausruecken";
    if (fz.pilot) {
      // Spieler-Hubschrauber: Melder wie beim Notfall, der Pilot quittiert und fliegt selbst
      fz.pilot.flugZiel = null;
      fz.quittUm = null;
      fz.phaseEnde = null;
      for (const id of plan.fahrten[0] ?? []) {
        const k = this.ktAuftrag(id);
        if (k) this.ktLog(k, `${fz.funkrufname} (Pilot ${fz.pilot.name}) alarmiert`);
      }
      return;
    }
    // KT auf der Wache: nach ca. 20 s „Alarmiert und quittiert“, danach Ausrücken
    fz.quittUm = aufWache ? this.state.zeit + rnd(15, 25) * 1000 : null;
    fz.phaseEnde = Math.max(this.state.zeit + sek * 1000, fz.quittUm ? fz.quittUm + rnd(10, 30) * 1000 : 0);
  }

  /** Ist der Halt für dieses Fahrzeug (noch) anzufahren? */
  private ktHaltGilt(fz: SimFahrzeug, h: { kt: string; art: "ab" | "an" }): boolean {
    const k = this.ktAuftrag(h.kt);
    if (!k || k.status === "erledigt" || k.status === "storniert") return false;
    if (k.fz !== fz.id) {
      // Begleitung: zum Abholort, solange der Patient noch nicht weg ist; dann zum Ziel
      if (k.begleit !== fz.id) return false;
      return h.art === "ab" ? k.status === "unterwegs" || k.status === "vorgemerkt" : true;
    }
    return h.art === "ab" ? k.status === "unterwegs" : k.status === "anBord";
  }

  private ktNaechsterHalt(fz: SimFahrzeug): void {
    const plan = fz.kt!;
    // Halte von stornierten oder übergebenen Transporten überspringen
    while (plan.halt < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[plan.halt])) plan.halt++;
    // Spieler-Hubschrauber: der Pilot fliegt selbst und meldet den Status selbst
    if (fz.pilot) return;
    if (plan.halt >= plan.halte.length) return this.ktFahrtFertig(fz, false);
    const h = plan.halte[plan.halt];
    const k = this.ktAuftrag(h.kt)!;
    const ziel = h.art === "ab" ? k.d.von : k.d.nach;
    if (!ziel) return this.ktFahrtFertig(fz, false);
    // Status: zum BO, bis der letzte Abholort erreicht ist; dann zum ZO
    this.setStatus(fz, h.art === "ab" ? "zumBO" : "zumZO");
    const blau = (plan.fahrten[0] ?? []).some((x) => codeInfo(this.ktAuftrag(x)?.d.code).sondersignal);
    plan.wartetSeit = null;
    this.fahre(fz, ziel, "ktFahrt", blau);
  }

  private ktUpdate(fz: SimFahrzeug, t: number): void {
    const plan = fz.kt!;
    switch (fz.phase) {
      case "ausruecken":
        this.ktNaechsterHalt(fz);
        break;
      case "ktFahrt": {
        fz.fahrt = null;
        const h = plan.halte[plan.halt];
        const k = h && this.ktAuftrag(h.kt);
        if (!h || !k) return this.ktNaechsterHalt(fz);
        fz.phase = "ktHalt";
        const sek = istUeberstellung(k.d);
        const s = k.d.sek;
        if (h.art === "ab") {
          this.setStatus(fz, "amBO");
          // mehr als 30 Minuten vor der Abholzeit da: über Funk fragen – warten oder frei melden
          // SOFORT-Transporte: Patient ist gleich bereit
          const bereit = k.fz === fz.id && !k.d.sofort ? (k.d.abholung ?? (k.d.termin ? k.d.termin - 45 * MIN : null)) : null;
          if (bereit !== null && bereit - t > 30 * MIN) {
            plan.fruehFrage = k.id;
            const zuFrueh = dauerGesprochen(Math.round((bereit - t) / MIN));
            this.ktLog(k, `${fz.funkrufname} am Abholort – ${zuFrueh} zu früh, fragt: warten oder frei melden`);
            this.fzRuft(fz, null, "info", `sind am Abholort für ${k.d.patient.name || k.nummer}, Patient ist erst um ${hhmm(bereit)} fertig, wir sind ${zuFrueh} zu früh, sollen wir warten oder uns frei melden`);
          }
          const heim = !k.d.von?.khId;
          const min = sek
            ? s?.arzt || s?.beatmet || s?.inkubator
              ? rnd(15, 30)
              : s?.monitoring
                ? rnd(10, 20)
                : rnd(8, 16)
            : k.wahr.nichtDa
              ? rnd(6, 10)
              : (heim ? rnd(5, 12) : rnd(6, 18)) + k.wahr.verzoegerungMin;
          // zu früh: bis zur Abholzeit warten, dann einladen
          fz.phaseEnde = Math.max(t, plan.fruehFrage === k.id && bereit !== null ? bereit : t) + min * MIN;
        } else {
          this.setStatus(fz, "amZO");
          fz.phaseEnde = t + (sek && (s?.arzt || s?.monitoring) ? rnd(10, 20) : k.d.lage === "liegend" ? rnd(8, 15) : rnd(4, 10)) * MIN;
        }
        // auf der Straße geparkt: hin und mit dem Patienten zurück zu Fuß
        if (fz.fussZiel && fz.phaseEnde !== null) {
          const ende = fz.phaseEnde;
          this.zuFuss(fz, fz.fussZiel, t, null);
          if (fz.fuss) {
            fz.phaseEnde = ende + (fz.fuss.hinSek + fz.fuss.zurueckSek) * 1000;
            fz.fuss.zurueckAb = fz.phaseEnde - fz.fuss.zurueckSek * 1000;
          }
        }
        break;
      }
      case "ktHalt": {
        if (plan.wartetKt) {
          // Warten auf Nachforderung vorbei (Hilfe da oder Zeit abgelaufen): weiter mit dem nächsten Halt
          plan.wartetAuf = null;
          plan.wartetKt = null;
          return this.ktNaechsterHalt(fz);
        }
        const h = plan.halte[plan.halt];
        const k = h && this.ktAuftrag(h.kt);
        if (h && k && k.fz !== fz.id) {
          // Begleitung (NEF): am Abholort warten, bis der Patient im Fahrzeug ist
          if (h.art === "ab" && (k.status === "unterwegs" || k.status === "vorgemerkt")) {
            plan.wartetSeit ??= t;
            if (t - plan.wartetSeit < 45 * MIN) {
              fz.phaseEnde = t + MIN;
              return;
            }
          }
        } else if (h && k) {
          if (h.art === "ab") {
            // Notarzt-Überstellung: ohne das begleitende NEF fährt der Patient nicht ab
            const nef = k.begleit ? this.state.fahrzeuge[k.begleit] : undefined;
            if (nef && nef.status !== "amBO") {
              plan.wartetSeit ??= t;
              if (t - plan.wartetSeit < 30 * MIN) {
                fz.phaseEnde = t + MIN;
                return;
              }
            }
            if (k.wahr.nichtDa) {
              k.status = "storniert";
              this.ktLog(k, `${fz.funkrufname}: Patient nicht angetroffen`);
              this.fzRuft(fz, null, "info", `Patient ${k.d.patient.name} am Abholort nicht angetroffen, ${k.nummer} wird storniert`);
              this.ktBegleitLoesen(k);
            } else {
              if (plan.fruehFrage === k.id) plan.fruehFrage = null;
              k.status = "anBord";
              this.ktLog(k, `${fz.funkrufname}: Patient an Bord`);
              if (k.wahr.verschlechterung) {
                k.wahr.verschlechterung = false;
                plan.halt++;
                return this.ktHilfeAnfordern(fz, k);
              }
            }
          } else {
            k.status = "erledigt";
            this.ktLog(k, `${fz.funkrufname}: am Ziel übergeben`);
            if (k.d.infektion) plan.reinigen = true;
          }
        }
        plan.halt++;
        this.ktNaechsterHalt(fz);
        break;
      }
      case "ktReinigung":
        this.ktFahrtFertig(fz, true);
        break;
      default:
        break;
    }
  }

  /** Fahrt abgeschlossen: Desinfektion nach Infektionstransport, dann nächste Fahrt oder frei */
  private ktFahrtFertig(fz: SimFahrzeug, nachReinigung: boolean): void {
    const plan = fz.kt;
    if (!plan) return;
    if (!nachReinigung) {
      plan.fahrten.shift();
      plan.halte = [];
      plan.halt = 0;
      fz.blaulicht = false;
      if (plan.reinigen) {
        plan.reinigen = false;
        this.setStatus(fz, "bereitschaft");
        fz.fahrt = null;
        fz.phase = "ktReinigung";
        fz.phaseEnde = this.state.zeit + rnd(5, 10) * MIN;
        this.funk(fz.funkrufname, null, "Fahrzeug wird nach Infektionstransport desinfiziert", "info");
        return;
      }
    }
    if (plan.fahrten.length) {
      // Folgeauftrag (Mehrfachauftrag): direkt weiter
      this.ktFahrtStarten(fz, false);
      return;
    }
    fz.kt = null;
    this.freigeben(fz);
  }

  /** Patient verschlechtert sich im KTW: Nachforderung als Notfall an der Position des KTW */
  private ktHilfeAnfordern(fz: SimFahrzeug, k: KtAuftrag): void {
    const codes = allCodes().filter((c) => this.stufeDef(c.stufe)?.kategorie === "dringend");
    const code = codes.length ? pick(codes) : allCodes()[0];
    const label = `KTW ${fz.funkrufname} – Position ${fz.lat.toFixed(5)}, ${fz.lon.toFixed(5)}`;
    if (!code) {
      this.ktFahrtWeiter(fz);
      return;
    }
    const e = this.erstelleEinsatz({ lat: fz.lat, lon: fz.lon, adresse: label, code, meldung: `Nachforderung ${fz.funkrufname}: Patient ${k.d.patient.name} verschlechtert sich während des Krankentransports (${k.d.grund}).` });
    e.adresse = { lat: fz.lat, lon: fz.lon, label };
    e.zustand = "offen";
    // nach den Kompetenz-Regeln (Paul 15.11.2026): ein NEF bzw. „NEF oder RTW-C“ (Notfallsanitäter reicht)
    const braucht: "NA" | "NFS" = Math.random() < 0.6 ? "NA" : "NFS";
    e.ktHilfe = { braucht, ktwId: fz.id, ktId: k.id };
    this.log(e, `Nachforderung durch ${fz.funkrufname} (Krankentransport ${k.nummer})`);
    this.ktLog(k, `Patient verschlechtert sich – Nachforderung ${e.nummer}`);
    fz.kt!.wartetAuf = e.id;
    fz.kt!.wartetKt = k.id;
    // KTW bleibt stehen, bis die Nachforderung da ist (spätestens 40 min, dann fährt er selbst weiter)
    fz.phase = "ktHalt";
    fz.phaseEnde = this.state.zeit + 40 * MIN;
    this.nachfordern(e, fz, braucht === "NA" ? { na: 1, rtw: 0, bit: 0 } : { na: 0, rtw: 0, bit: 0, nfs: 1 });
    const wo = standortText(fz);
    const was = pick(["Atemnot", "Brustschmerzen", "zunehmend eingetrübt", "Kreislauf instabil", "Krampfanfall"]);
    e.ktHilfe.grund = `Patient verschlechtert sich während des Transports, ${was}`;
    this.fzRuft(fz, e, "nachforderung", braucht === "NA" ? `Patient verschlechtert sich während des Transports, ${was}, benötigen NEF, Standort ${wo}` : `Patient verschlechtert sich während des Transports, ${was}, Frage: ist ein NEF oder RTW-C verfügbar, Standort ${wo}`);
  }

  /**
   * Ein Fahrzeug der Nachforderung ist da: kann es transportieren (RTW, RTW-C), übergibt der KTW den Patienten und fährt
   * weiter; ist es ein NEF, versorgt der Notarzt, danach fährt der KTW mit dem Patienten weiter (Notarzt-Begleitung).
   */
  private ktHilfeDa(e: Einsatz, da?: SimFahrzeug): void {
    for (const fz of Object.values(this.state.fahrzeuge)) {
      if (fz.kt?.wartetAuf !== e.id) continue;
      const plan = fz.kt;
      const k = plan.wartetKt ? this.ktAuftrag(plan.wartetKt) : undefined;
      if (da && !this.transportfaehig(da)) {
        // NEF: versorgt im KTW, danach geht der Transport weiter; das NEF ist danach frei (Lage ohne weiteren Bedarf)
        plan.wartetAuf = null;
        if (k) this.ktLog(k, `${da.funkrufname} versorgt den Patienten im ${fz.funkrufname}, danach Transport weiter`);
        fz.phaseEnde = this.state.zeit + rnd(10, 15) * MIN;
        e.wahr.transport = false;
        // der Patient fährt im KTW weiter: für die anderen Fahrzeuge des Einsatzes „Übergabe“, nicht „Belassung“ (Ticket 26)
        if (e.ktHilfe) e.ktHilfe.weiterImKtw = true;
        continue;
      }
      plan.wartetAuf = null;
      if (k && k.status === "anBord") {
        k.status = "erledigt";
        this.ktLog(k, `Patient an ${e.nummer} übergeben`);
      }
      // Ticket 26: ein RTW übernimmt den Patienten aus dem KTW – dann transportiert er auch (kein „kein Transport erforderlich“)
      if (da && e.ktHilfe && !e.ktHilfe.weiterImKtw) {
        e.wahr.transport = true;
        e.wahr.revers = false;
        e.wahr.reversGeprueft = true;
        this.endegrund(e, fz, "uebergabe");
      }
      fz.phaseEnde = this.state.zeit + rnd(3, 8) * MIN;
    }
  }

  private ktFahrtWeiter(fz: SimFahrzeug): void {
    fz.phaseEnde = this.state.zeit;
  }

  /**
   * Neues Spiel (Startseite): alles zurücksetzen, Uhr auf die Startzeit, Wetter dazu neu, Dienstpläne neu.
   * Danach läuft die Simulation.
   */
  // ------------------------------------------------------------------ Spieler-NAH (Pilot)

  /** Wer gerade einen Befehl gibt (Multiplayer: der Mitspieler, allein: ich) */
  private wer(): Bearbeiter {
    return this.actor ?? this.ich ?? { pid: "solo", name: "Pilot" };
  }

  /** Hubschrauber, den dieser Spieler fliegt */
  pilotVon(pid: string): SimFahrzeug | undefined {
    return Object.values(this.state.fahrzeuge).find((x) => x.pilot?.pid === pid);
  }

  /** Kann dieser Hubschrauber gerade von einem Piloten übernommen werden? Sonst der Grund. */
  pilotHindernis(fz: SimFahrzeug, pid: string): string | null {
    if (!fliegt(fz)) return "Nur Hubschrauber können geflogen werden";
    if (fz.pilot && fz.pilot.pid !== pid) return `wird schon von ${fz.pilot.name} geflogen`;
    if (fz.ausserDienst) return "abgemeldet (laut Dienstplan nicht im Dienst)";
    if (fz.ersatzFuer) return "Ersatz-NEF";
    return null;
  }

  /** Befehl des Piloten: nur für den Hubschrauber, den er selbst fliegt */
  private meinHubschrauber(fzId: string): SimFahrzeug {
    const fz = this.state.fahrzeuge[fzId];
    if (!fz) throw new Error("Hubschrauber nicht gefunden");
    if (!fz.pilot) throw new Error(`${fz.funkrufname} wird vom Computer geflogen – zuerst übernehmen`);
    if (fz.pilot.pid !== this.wer().pid) throw new Error(`${fz.funkrufname} wird von ${fz.pilot.name} geflogen`);
    return fz;
  }

  /** Testmodus für Piloten starten: neues Spiel nur auf diesem Rechner (ohne Leitstelle, ohne Einsätze von selbst) */
  pilotTestStarten(ich: Bearbeiter): void {
    this.pilotTest = true;
    this.testVorbei.clear();
    this.pilotTestFg = null;
    this.pilotTestLage = null;
    this.ich = ich;
    // nie nachts (sonst darf der Hubschrauber nicht fliegen): dann am selben Tag um 10 Uhr beginnen
    let start = Date.now();
    if (istNacht(start, 48.2, 15.62)) {
      const d = new Date(start);
      if (d.getHours() >= 12) d.setDate(d.getDate() + 1);
      d.setHours(10, 0, 0, 0);
      start = d.getTime();
    }
    this.neuesSpiel(start);
  }

  /**
   * Testmodus (Ticket 34): Einsätze still beenden, die der Pilot vor dem Eintreffen verlassen hat. Hat er den Patienten dem RTW
   * übergeben, läuft der Einsatz weiter, bis der RTW fertig ist (Paul 30.12.2026) – gefunkt wird dabei nicht.
   */
  private testAufraeumen(): void {
    for (const id of this.testVorbei) {
      const e = this.einsatz(id);
      const fzs = e ? this.einsatzFz(e) : [];
      if (fzs.some((x) => x.pilot)) continue;
      // der Pilot spricht noch mit dem RTW („Storno verstanden“): erst danach
      if ((this.state.funkGespraeche ?? []).some((g) => g.einsatzId === id && g.status === "mensch")) continue;
      this.testVorbei.delete(id);
      if (!e || e.zustand === "abgeschlossen") continue;
      for (const g of this.state.funkGespraeche ?? []) if (g.einsatzId === id && g.status !== "ende") this.funkSchliessen(g);
      this.schliesse(id, "Testeinsatz vorbei");
    }
  }

  /** Testmodus: Wetter zum Ausprobieren setzen (z. B. für die Wetter-Übernahme in MSFS/X-Plane) */
  pilotTestWetter(lage: WetterLage): void {
    if (!this.pilotTest) throw new Error("Nur im Testmodus");
    this.pilotTestLage = lageVon(lage);
    this.setWetter(this.pilotTestLage);
  }

  /** Testmodus beenden (zurück zum normalen Spiel ohne Einsätze) */
  pilotTestBeenden(): void {
    if (!this.pilotTest) return;
    this.pilotTest = false;
    this.pilotTestFg = null;
    this.pause();
    this.neu();
  }

  /** Testmodus: Gebiet = Funkgruppe um den Stützpunkt des gewählten Hubschraubers (wenn spielbar) */
  pilotTestGebiet(fzId: string): void {
    const fz = this.state.fahrzeuge[fzId];
    if (!this.pilotTest || !fz) return;
    const g = funkgruppeVon(fz.heim.lat, fz.heim.lon);
    if (g?.verfuegbar) this.pilotTestFg = g.id;
    this.emit();
  }

  /**
   * Testmodus: Einsatz für den eigenen Hubschrauber – wie vom Disponenten: Notfall in der Funkgruppe, Anruf erledigt,
   * Adresse und Code gesetzt, Bodenfahrzeuge nach Vorschlag und der Hubschrauber alarmiert. „gross“ = Großschadensfall
   * (SEG zum Berufungsort, Bereitstellungsraum, Kräfte für den BR samt Hubschrauber). Gibt Hinweise zurück.
   */
  async pilotTestEinsatz(fzId: string, art: "normal" | "gross"): Promise<string[]> {
    if (!this.pilotTest) throw new Error("Nur im Testmodus");
    const fz = this.meinHubschrauber(fzId);
    if (fz.einsatzId) throw new Error("Du bist noch im Einsatz – zuerst mit Status 6 frei melden");
    const ziel = (e: Einsatz) => ({ lat: e.wahr.lat, lon: e.wahr.lon, label: e.wahr.adresse });
    const ohneAnruf = (e: Einsatz, a?: Record<string, string>) => {
      if (!e.anruf || e.anruf.status === "beendet") return;
      this.anrufAnnehmen(e.id);
      for (const [k, v] of Object.entries(a ?? {})) this.abfrageSetze(e.id, k, v);
      this.anrufBeenden(e.id);
    };
    const boden = (ids: string[]) => ids.filter((id) => { const f = this.state.fahrzeuge[id]; return !!f && !fliegt(f); });
    if (art === "normal") {
      let e: Einsatz | null = null;
      // Paul 18.11.2026: nah (5–20 km, wenige Minuten Flug). 23.12.2026: nur Einsätze, zu denen wirklich ein Hubschrauber
      // fliegt (nahTest.ts), Code ALS orange/rot, mit Zusatztext der Leitstelle und ausgefüllter Abfrage
      const lage = lageVon(this.state.wetter.lage);
      const temp = this.temperatur();
      const glatt = lage === "eisregen" || (temp < 1 && ["schnee", "regen", "nebel"].includes(lageArt(lage)));
      const wx = this.settings.wetterAktiv;
      const ctx = { jahreszeit: jahreszeitVon(this.state.zeit, this.wetterOpt()), stunde: new Date(this.state.zeit).getHours(), temp: wx ? temp : 15, glatt: wx && glatt };
      const zuletzt = new Set(this.letzteFaelle);
      // Freibad, See, Ordination …: nur, wo es so einen Ort im Gebiet gibt
      const moeglich = (f: FallVorlage, v: FallVariante) =>
        (!f.kategorien?.length || f.orte.some((o) => this.poisFuer(o, null, f.kategorien, f.auchGeschlossen).length > 0)) &&
        (f.orte.some((o) => !ORT_NUR_MIT_POI.includes(o)) || f.orte.some((o) => this.poisFuer(o, null, undefined, f.auchGeschlossen).length > 0)) &&
        (!v.partner?.some((x) => x.art === "wasser") || this.partnerStationenImGebiet("wasser").length > 0);
      for (let i = 0; i < 120 && !e; i++) {
        const w = store.schema ? nahFallZiehen(ctx, zuletzt, moeglich, Math.random) : null;
        // derselbe Fall mehrmals: oft liegt nur der Ort zu weit weg
        for (let j = 0; j < (w ? 6 : 1) && !e; j++) {
          const x = w ? await this.generiereFall(w.f.id, w.v.id) : await this.generiere("kritisch");
          if (!x) continue;
          const km = distanceM(x.wahr, fz) / 1000;
          const stufe = findCode(x.wahr.code)?.stufe ?? "";
          if (nahStufe(stufe, x.wahr.code) && km >= 5 && km <= (i < 30 ? 20 : 25)) e = x;
          else {
            if (x.anruf) x.anruf.status = "beendet";
            x.zustand = "abgeschlossen";
            x.khAnfrage = null;
            // die Stufe liegt am Fall, nicht am Ort: gleich einen anderen nehmen
            if (!nahStufe(stufe, x.wahr.code)) break;
          }
        }
      }
      if (!e) throw new Error("Kein passender Notfall gefunden – bitte noch einmal");
      // Abfrage so ausgefüllt, wie sie der Kollege am Telefon aufgenommen hat (Anrufer zuerst: er bestimmt das Kapitel)
      const wa = e.wahr.abfrage;
      const { anrufer, ...rest } = wa?.antworten ?? {};
      ohneAnruf(e, Object.fromEntries([["anrufer", anrufer], ["kapitel", wa?.kapitel], ...Object.entries(rest)].filter(([, x]) => x !== undefined && x !== null && x !== "")) as Record<string, string>);
      this.aktualisiere(e.id, { adresse: ziel(e), code: e.wahr.code });
      const partner = this.partnerBedarf(e).map((x) => x.art).filter((x) => x !== "ki");
      for (const art of partner) this.partnerAnfordern(e.id, art);
      const lf = e.wahr.lage?.fall;
      const text = [nahZusatz(lf?.id ?? "", lf?.variante, wa?.szenario?.seitMin), partner.length ? `${partner.map((x) => PARTNER[x].name).join(" und ")} alarmiert` : ""].filter(Boolean).join(" · ");
      if (text) this.aktualisiere(e.id, { infoRtw: e.infoAuto ? `${e.infoAuto} // ${text}` : text });
      const v = await this.vorschlaege(e.id);
      const emp = boden(this.empfehlung(e.id, v).ids).filter((id) => this.state.fahrzeuge[id]?.kategorie !== "NEF");
      this.log(e, "Testmodus: Einsatz für den Piloten");
      return this.alarmiere(e.id, [...emp, fz.id]);
    }
    if (this.funkgruppe().id !== "NÖ-03") throw new Error("Großschadensfälle gibt es vorerst nur in TETRA NÖ-03 (Krems, Tulln, Hollabrunn) – dort einen Hubschrauber wählen");
    const id = await this.grossschadenAusloesen();
    const e = id ? this.einsatz(id) : undefined;
    if (!e) throw new Error("Kein Großschadensfall möglich");
    const anz = String(e.wahr.abfrage?.antworten?.anzahl_patienten ?? "");
    ohneAnruf(e, { anzahl_patienten: ["6-10", "11-30", "30+"].includes(anz) ? anz : "11-30" });
    this.aktualisiere(e.id, { adresse: ziel(e), code: e.wahr.code });
    // Schritt 1: Schnelleinsatzgruppe
    const v = await this.vorschlaege(e.id);
    const h: string[] = this.alarmiere(e.id, boden(this.empfehlung(e.id, v).ids));
    for (const pb of this.partnerBedarf(e)) if (pb.art !== "ki") this.partnerAnfordern(e.id, pb.art);
    // Bereitstellungsraum, Schritt 2 mit dem eigenen Hubschrauber
    const br = this.gsBrVorschlag(e.id);
    if (br) this.gsBr(e.id, br);
    const v2 = await this.vorschlaege(e.id);
    h.push(...this.alarmiere(e.id, [...boden(this.empfehlung(e.id, v2).ids), fz.id]));
    this.log(e, "Testmodus: Großeinsatz für den Piloten");
    return h;
  }

  /** Mitspieler übernimmt einen Hubschrauber (auch Wiedereinstieg nach Verbindungsverlust) */
  pilotUebernehmen(fzId: string): void {
    const fz = this.state.fahrzeuge[fzId];
    if (!fz) throw new Error("Hubschrauber nicht gefunden");
    const ich = this.wer();
    const grund = this.pilotHindernis(fz, ich.pid);
    if (grund) throw new Error(`${fz.funkrufname}: ${grund}`);
    if (fz.pilot) {
      fz.pilot.offlineSeit = null;
      this.emit();
      return;
    }
    const anderer = this.pilotVon(ich.pid);
    if (anderer) throw new Error(`Du fliegst schon ${anderer.funkrufname}`);
    const t = this.state.zeit;
    this.position(fz, t);
    this.routingBusy.delete(fz.id);
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    // laufende Computer-Phase in den Stand des Piloten übersetzen: er steht bzw. schwebt dort, wo der Hubschrauber gerade ist
    let plan: PilotPlan | null = null;
    if (fz.phase === "warteKH" || fz.phase === "routing") {
      if (e && fz.begleitet && e.kh) plan = { art: "transport", hospitalId: e.kh.hospitalId };
      fz.phase = e ? (fz.status === "zumZO" ? "transport" : fz.status === "zumBO" ? "anfahrt" : "vorOrt") : "frei";
    } else if (fz.phase === "rueckfahrt") fz.phase = "frei";
    fz.fahrt = null;
    fz.phaseEnde = null;
    fz.pilot = { pid: ich.pid, name: ich.name, seit: t, offlineSeit: null, plan, flugZiel: null };
    // war der Spieler vorher Disponent (Rollenwechsel): seine Telefonate in die Warteschleife, seine Funkgespräche
    // führt ab jetzt ein anderer Disponent – ein Pilot formuliert keine Funksprüche der Fahrzeuge
    this.andereHalten(ich, "");
    for (const g of this.state.funkGespraeche ?? []) {
      if (g.status === "ende" || g.fuehrer?.pid !== ich.pid || (g.mensch && g.fzId === fz.id)) continue;
      g.fuehrer = { ...this.funkErzeuger(g.einsatzId ? this.einsatz(g.einsatzId) : undefined) };
    }
    if (e) this.log(e, `${fz.funkrufname} wird ab jetzt von ${ich.name} geflogen`);
    this.funk(fz.funkrufname, fz.einsatzId, `wird ab jetzt von ${ich.name} geflogen (Pilot)`, "info");
    this.emit();
  }

  /** Pilot verlässt den Hubschrauber: der Computer fliegt mit dem Stand des Piloten weiter */
  pilotAbgeben(fzId: string): void {
    const fz = this.meinHubschrauber(fzId);
    this.computerUebernimmt(fz, `${fz.pilot!.name} hat den Hubschrauber abgegeben`);
    this.emit();
  }

  /** Multiplayer: Pilot ohne Verbindung → nach einer Minute übernimmt der Computer */
  private pilotWache(): void {
    const online = this.istOnline;
    if (this.mode !== "host" || !online) return;
    const jetzt = Date.now();
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const p = fz.pilot;
      if (!p) continue;
      if (online(p.pid)) {
        p.offlineSeit = null;
        continue;
      }
      p.offlineSeit ??= jetzt;
      if (jetzt - p.offlineSeit >= PILOT_OFFLINE_MS) this.computerUebernimmt(fz, `Verbindung zu ${p.name} verloren`);
    }
  }

  /**
   * Der Computer übernimmt einen Spieler-NAH genau dort, wo der Pilot war: Position, Status, Einsatz,
   * gewähltes Ziel und Patient an Bord bleiben – der Hubschrauber fliegt von dort normal weiter.
   */
  private computerUebernimmt(fz: SimFahrzeug, grund: string): void {
    const p = fz.pilot;
    if (!p) return;
    const t = this.state.zeit;
    this.position(fz, t);
    fz.pilot = null;
    fz.fahrt = null;
    fz.phaseEnde = null;
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (e) this.log(e, `${fz.funkrufname}: ${grund} – Computer fliegt weiter`);
    this.funk(fz.funkrufname, fz.einsatzId, `${grund} – Computer fliegt weiter`, "info");
    if (!e && fz.kt?.aktiv) return this.ktComputerWeiter(fz, `${grund} – Computer fliegt weiter`);
    if (!e) {
      if (fz.status === "freiWache" || fz.status === "abgemeldet" || fz.status === "bereitschaft") {
        fz.phase = "frei";
        if (distanceM(fz, fz.heim) >= 80) this.fahre(fz, fz.heim, "rueckfahrt", false);
      } else this.freigeben(fz);
      return;
    }
    switch (fz.status) {
      case "alarmWache":
      case "alarmFunk":
      case "alarmiert":
        fz.phase = "ausruecken";
        fz.phaseEnde = t + 30_000;
        return;
      case "zumBO":
        if (!e.adresse) return this.freigeben(fz);
        this.fahre(fz, e.adresse, "anfahrt", this.faktor(e) < 1);
        return;
      case "amBO": {
        const plan = p.plan;
        if (plan?.art === "transport" && e.kh) {
          e.nahEntscheid = fz.id;
          fz.begleitet = true;
          fz.phase = "warteKH";
          this.startTransport(e);
          return;
        }
        if (plan) {
          this.log(e, `${fz.funkrufname}: Einsatz beendet`);
          this.mitPilotFrei(fz, e, plan);
          return this.freigeben(fz);
        }
        // noch nichts entschieden: kurz weiter versorgen, dann entscheidet das Programm wie sonst
        fz.phase = "vorOrt";
        fz.vorOrtSeit ??= t;
        fz.phaseEnde = t + rnd(3, 8) * MIN;
        return;
      }
      case "zumZO": {
        const h = e.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
        if (!h || !fz.begleitet) return this.freigeben(fz);
        // der Patient bleibt an Bord (Rückfrage beim Freigeben, nächste Fahrzeuge)
        e.nahEntscheid = fz.id;
        this.fahre(fz, h, "transport", this.kritisch(e));
        return;
      }
      case "amZO":
        fz.phase = "uebergabe";
        fz.phaseEnde = t + rnd(3, 8) * MIN;
        return;
      default:
        this.freigeben(fz);
    }
  }

  /** Überstellung eines Spieler-NAH: der Computer macht beim aktuellen Halt weiter (Alarm, Flug, am Abhol- oder Zielort) */
  private ktComputerWeiter(fz: SimFahrzeug, text: string): void {
    const plan = fz.kt!;
    const t = this.state.zeit;
    for (const id of plan.fahrten[0] ?? []) {
      const k = this.ktAuftrag(id);
      if (k) this.ktLog(k, `${fz.funkrufname}: ${text}`);
    }
    if (["alarmWache", "alarmFunk", "alarmiert"].includes(fz.status)) {
      fz.phase = "ausruecken";
      fz.phaseEnde = t + 30_000;
      return;
    }
    if (fz.phase === "ktReinigung") {
      fz.phaseEnde = t + rnd(5, 10) * MIN;
      return;
    }
    while (plan.halt < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[plan.halt])) plan.halt++;
    const z = this.pilotKt(fz);
    if (z && fz.status === (z.art === "ab" ? "amBO" : "amZO") && distanceM(fz, z.ziel) <= 600) {
      // steht schon dort: wie eben angekommen, Ein- bzw. Ausladen läuft
      fz.phase = "ktFahrt";
      fz.phaseEnde = t;
      return;
    }
    this.ktNaechsterHalt(fz);
  }

  /** Transportiert in diesem Einsatz ein Spieler-NAH den Patienten selbst? */
  /**
   * Spieler-NAH, der an diesem Einsatz beteiligt ist (kein Großeinsatz, nicht vom RTW storniert):
   * solange er da ist, bucht kein Fahrzeug vor Ort von selbst (Paul 10.11.2026).
   */
  spielerNah(e: Einsatz): SimFahrzeug | undefined {
    if ((e.gs && !e.gs.aufgehoben) || e.gsKind || e.naStorniert) return undefined;
    return this.einsatzFz(e).find((x) => !!x.pilot && fliegt(x) && x.einsatzId === e.id);
  }

  /**
   * Ticket 32: Ein Patient – hat ihn schon ein anderes Transportfahrzeug des Einsatzes (fährt ins Krankenhaus, zum
   * Treffpunkt oder steht abfahrbereit)? Steht es nur abfahrbereit und ist dieses Fahrzeug höherwertig (RTW vor KTW),
   * übernimmt dieses – dann gilt der Patient nicht als „beim anderen“.
   */
  private patientBeiAnderem(e: Einsatz, fz: SimFahrzeug): SimFahrzeug | undefined {
    if (e.gs || e.gsKind || e.fremd || e.ktHilfe || fz.begleitet) return undefined;
    if ((e.wahr.lage?.patienten.length ?? 1) > 1) return undefined;
    return this.einsatzFz(e).find((x) => {
      if (x.id === fz.id) return false;
      // der Computer-Hubschrauber hat ihn übernommen und wartet nur noch auf das Krankenhaus
      if (fliegt(x) && !x.pilot && x.begleitet && e.nahEntscheid === x.id) return true;
      if (!this.transportfaehig(x) || x.begleitet) return false;
      if (x.phase === "transport" || x.phase === "treffpunkt" || x.status === "zumZO" || x.status === "amZO") return true;
      return x.phase === "warteKH" && transportRang(x) >= transportRang(fz);
    });
  }

  /**
   * Mehrere Patienten: gibt es einen anderen RTW, der den Notarzt nachgefordert hat und noch vor Ort ist? Dann hat der den
   * kritischen Patienten (wartet auf den Notarzt, Rendezvous) – dieser RTW nicht (Paul 19.11.2026).
   */
  private naRtwAnderer(e: Einsatz, fz: SimFahrzeug): boolean {
    if ((e.wahr.lage?.patienten.length ?? 1) < 2) return false;
    const n = [...(e.nachforderungen ?? [])].reverse().find((x) => x.art === "NA" || x.art === "NFS");
    if (!n || n.von === fz.funkrufname) return false;
    return this.einsatzFz(e).some((x) => x.id !== fz.id && x.funkrufname === n.von && this.transportfaehig(x) && ["vorOrt", "suche", "warteKH", "treffpunkt"].includes(x.phase));
  }

  /** Spieler-NAH hat entschieden (Transport oder NA im RTW) und ist mit Status 4 los – der Patient ist transportbereit */
  private pilotPatientLos(e: Einsatz): boolean {
    if (e.gs || e.gsKind) return false;
    return this.einsatzFz(e).some((x) => {
      const pl = x.pilot?.plan;
      return !!pl && (pl.art === "transport" || (pl.art === "uebergabe" && pl.naMit)) && (x.status === "zumZO" || x.status === "amZO");
    });
  }

  private pilotTransport(e: Einsatz): SimFahrzeug | undefined {
    return this.einsatzFz(e).find((x) => x.pilot?.plan?.art === "transport");
  }

  /** Spieler-NAH: Position (Übungsflug) – sonst passiert nichts von selbst */
  private pilotUpdate(fz: SimFahrzeug, t: number): void {
    const f = fz.fahrt;
    if (!f) return;
    this.position(fz, t);
    if (t >= f.start + f.dauer * 1000) {
      fz.fahrt = null;
      if (fz.pilot) fz.pilot.flugZiel = null;
    }
  }

  /** Pilot drückt einen Status (Ziffern wie beim RTW). Gibt eine Fehlermeldung zurück oder null. */
  pilotStatus(fzId: string, s: StatusKey): string | null {
    const fz = this.meinHubschrauber(fzId);
    const p = fz.pilot!;
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    const t = this.state.zeit;
    if (!PILOT_STATUS.includes(s)) return "Diesen Status setzt die Leitstelle";
    if (fz.status === s) return null;
    // Überstellung bzw. Krankentransport (kein Notfalleinsatz)
    if (!e && fz.kt?.aktiv) {
      const r = this.pilotKtStatus(fz, s);
      if (r) return r;
      this.emit();
      return null;
    }
    switch (s) {
      case "alarmiert":
        // Quittieren: Alarm angenommen – jetzt wird eingestiegen und der Rotor gestartet, Status 2 kommt beim Abheben
        if (!e || !["alarmWache", "alarmFunk"].includes(fz.status)) return "Quittieren geht nur direkt nach der Alarmierung";
        this.setStatus(fz, "alarmiert");
        break;
      case "zumBO":
        if (!e) return "Kein Einsatz – Status 2 geht erst nach der Alarmierung";
        if (p.plan?.art === "transport" && (fz.status === "zumZO" || fz.status === "amZO")) return "Der Patient ist an Bord – zuerst den Transport abschließen (Status 5 am Zielort)";
        this.setStatus(fz, "zumBO");
        fz.phase = "anfahrt";
        break;
      case "amBO": {
        if (!e) return "Kein Einsatz";
        // Status 4 war ein Versehen: der Patient ist noch da
        if (e.patientWeg === fz.id) e.patientWeg = null;
        this.setStatus(fz, "amBO");
        this.reversWuerfeln(e);
        // Großeinsatz: im Bereitstellungsraum warten (wo er gerade ist) bzw. am Einsatzort bei der Einsatzleitung melden
        const gs = e.gs && !e.gs.aufgehoben && !e.gsKind ? e.gs : null;
        if (gs) {
          const br = gs.br;
          const imBr = !!br && gs.ziel[fz.id] === "br" && distanceM(fz, br) < (e.adresse ? distanceM(fz, e.adresse) : Infinity);
          if (imBr) {
            fz.phase = "wartetBR";
            this.log(e, `${fz.funkrufname} im Bereitstellungsraum`);
            this.funk(this.rufname(fz), e.id, "im Bereitstellungsraum eingetroffen", "status");
            break;
          }
          gs.ziel[fz.id] = "bo";
          fz.phase = "vorOrt";
          fz.vorOrtSeit = t;
          this.gsEintreffen(fz, e);
          if (!e.gs?.aufgehoben) break;
        }
        fz.phase = "vorOrt";
        fz.vorOrtSeit = t;
        const l = e.wahr.lage;
        if (l && !l.aufgedeckt) {
          l.aufgedeckt = true;
          l.verlauf.push({ zeit: t, text: `${fz.funkrufname} als erstes Fahrzeug vor Ort` });
        }
        this.ktHilfeDa(e);
        // Verdacht steht fest, sobald jemand beim Patienten ist (fürs Patientenblatt und die Zielwahl)
        if (l || e.wahr.abfrage) this.verdacht(e);
        break;
      }
      case "zumZO":
        if (!e) return "Kein Einsatz";
        if (!p.plan) return "Zuerst festlegen, was mit dem Patienten passiert";
        if (p.plan.art === "kein") return "Kein Transport gewählt – Status 6, wenn ihr frei seid";
        if (!e.kh) return "Der RTW hat noch kein Zielkrankenhaus – bitte warten";
        if (this.pilotVersorgtIn(fz) > 0) return `Der Patient wird noch versorgt – noch ca. ${Math.max(1, Math.round(this.pilotVersorgtIn(fz) / MIN))} min`;
        fz.gsAmBr = false;
        fz.begleitet = p.plan.art === "transport";
        this.setStatus(fz, "zumZO");
        fz.phase = "transport";
        // Paul 18.11.2026: der Patient ist weg bzw. bereit – die Fahrzeuge am Einsatzort warten nicht ihre volle Versorgungszeit ab.
        // NAH transportiert: RTW (und NEF) melden sich kurz darauf frei. NA im RTW, NAH fliegt allein: der RTW fährt jetzt los.
        if (p.plan.art === "transport") this.patientAbtransportiert(e, fz);
        else if (!e.gs && !e.gsKind) this.amOrtBaldFertig(e, fz, false);
        break;
      case "amZO":
        if (!e) return "Kein Einsatz";
        if (fz.status !== "zumZO") return "Zuerst Status 4 (zum Zielort)";
        this.setStatus(fz, "amZO");
        fz.phase = "uebergabe";
        fz.blaulicht = false;
        break;
      case "freiFunk":
        if (e) {
          if (p.plan?.art === "transport" && fz.status === "zumZO") return "Zuerst den Transport abschließen (Status 5 am Zielort)";
          // Großeinsatz ohne zugeteilten Patienten: darf jederzeit frei melden
          const amPatient = fz.status === "amBO" && !!e.wahr.lage?.aufgedeckt && !(e.gs && !e.gs.aufgehoben);
          const patientFort = !!e.patientWeg && e.patientWeg !== fz.id;
          if (amPatient && !p.plan && !patientFort && !this.einsatzFz(e).some((x) => x !== fz && this.transportfaehig(x))) return "Zuerst festlegen, was mit dem Patienten passiert";
          this.log(e, fz.status === "amZO" ? `${fz.funkrufname}: Übergabe abgeschlossen` : `${fz.funkrufname}: Einsatz beendet`);
          // Patient bleibt beim RTW: Endegrund „Übergabe“ – der Einsatz läuft weiter, bis der RTW fertig ist (Paul 30.12.2026)
          if (amPatient && (!p.plan || (p.plan.art === "uebergabe" && !p.plan.naMit))) this.endegrund(e, fz, "uebergabe");
          this.freigeben(fz);
        } else {
          this.setStatus(fz, "freiFunk");
          fz.phase = "frei";
        }
        break;
      case "bereitschaft":
        // Status 8 (Paul 12.11.2026): nur aus Frei Wache bzw. Frei Funk; rein zur Anzeige – alarmiert wird ganz normal
        if (e) return "Zuerst Status 6 (Einsatz beenden)";
        if (fz.status !== "freiWache" && fz.status !== "freiFunk") return "Status 8 geht nur nach Status 1 oder 6";
        this.setStatus(fz, "bereitschaft");
        fz.phase = "frei";
        break;
      case "freiWache":
        if (e) return "Zuerst Status 6 (Einsatz beenden)";
        this.setStatus(fz, "freiWache");
        fz.phase = "frei";
        fz.naAnBord = false;
        break;
    }
    fz.phaseEnde = null;
    this.emit();
    return null;
  }

  /** Spieler-Hubschrauber mit Überstellung: aktueller Halt (Abholort oder Ziel) mit Auftrag und Landepunkt */
  pilotKt(fz: SimFahrzeug): { k: KtAuftrag; art: "ab" | "an"; ziel: LatLon & { label: string }; alle: KtAuftrag[] } | null {
    const plan = fz.kt;
    if (!plan?.aktiv || fz.einsatzId) return null;
    let i = plan.halt;
    while (i < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[i])) i++;
    const h = plan.halte[i];
    const k = h ? this.ktAuftrag(h.kt) : undefined;
    const alle = (plan.fahrten[0] ?? []).map((x) => this.ktAuftrag(x)).filter((x): x is KtAuftrag => !!x);
    if (!h || !k) return null;
    const o = h.art === "ab" ? k.d.von : k.d.nach;
    if (!o) return null;
    const kh = o.khId ? store.get("hospitals", o.khId) : undefined;
    const l = kh ? (khLandung(kh) ?? kh) : o;
    return { k, art: h.art, ziel: { lat: l.lat, lon: l.lon, label: o.label ?? (kh ? kh.kurzname || kh.name : "") }, alle };
  }

  /** Status des Piloten bei einer Überstellung: 9 quittieren, 2 Abflug, 3 am Abholort, 4 Patient an Bord, 5 am Ziel, 6 frei */
  private pilotKtStatus(fz: SimFahrzeug, s: StatusKey): string | null {
    const plan = fz.kt!;
    while (plan.halt < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[plan.halt])) plan.halt++;
    const h = plan.halte[plan.halt];
    const k = h ? this.ktAuftrag(h.kt) : undefined;
    const name = fz.funkrufname;
    switch (s) {
      case "alarmiert":
        if (!["alarmWache", "alarmFunk"].includes(fz.status)) return "Quittieren geht nur direkt nach der Alarmierung";
        this.setStatus(fz, "alarmiert");
        if (k) this.ktLog(k, `${name}: Alarm quittiert`);
        break;
      case "zumBO":
        if (!h || !k) return "Kein Abholort offen";
        if (h.art !== "ab") return "Der Patient ist schon an Bord – Status 4 (zum Zielort)";
        this.setStatus(fz, "zumBO");
        fz.phase = "ktFahrt";
        this.ktLog(k, `${name}: Abflug zum Abholort`);
        break;
      case "amBO":
        if (!h || !k || h.art !== "ab") return "Kein Abholort offen";
        this.setStatus(fz, "amBO");
        fz.phase = "ktHalt";
        this.ktLog(k, `${name}: am Abholort gelandet`);
        break;
      case "zumZO": {
        if (!h || !k) return "Kein Zielort offen";
        if (h.art === "ab") {
          if (fz.status !== "amBO") return "Zuerst am Abholort landen (Status 3)";
          k.status = "anBord";
          this.ktLog(k, `${name}: Patient an Bord`);
          plan.halt++;
          while (plan.halt < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[plan.halt])) plan.halt++;
          // noch ein Patient abzuholen (Mehrfachtransport): weiter zum nächsten Abholort
          if (plan.halte[plan.halt]?.art === "ab") {
            this.setStatus(fz, "zumBO");
            fz.phase = "ktFahrt";
            break;
          }
        } else if (fz.status !== "amBO" && fz.status !== "amZO") return null;
        this.setStatus(fz, "zumZO");
        fz.phase = "ktFahrt";
        fz.blaulicht = (plan.fahrten[0] ?? []).some((x) => codeInfo(this.ktAuftrag(x)?.d.code).sondersignal);
        break;
      }
      case "amZO":
        if (!h || !k || h.art !== "an") return "Zuerst den Patienten aufnehmen (Status 4)";
        if (fz.status !== "zumZO") return "Zuerst Status 4 (zum Zielort)";
        this.setStatus(fz, "amZO");
        fz.phase = "ktHalt";
        fz.blaulicht = false;
        this.ktLog(k, `${name}: am Zielort gelandet`);
        break;
      case "freiFunk": {
        if (fz.status !== "amZO" || !h || !k || h.art !== "an") return "Zuerst den Transport abschließen (Status 5 am Zielort) – oder die Leitstelle storniert";
        // alle Patienten für diesen Zielort übergeben
        const hier = plan.halte[plan.halt];
        const ort = (x: { kt: string; art: "ab" | "an" }) => this.ktAuftrag(x.kt)?.d.nach;
        const o0 = ort(hier);
        for (const x of plan.halte.slice(plan.halt)) {
          const kk = this.ktAuftrag(x.kt);
          const o = ort(x);
          if (x.art !== "an" || !kk || kk.status !== "anBord" || !o || !o0 || distanceM(o, o0) > 600) continue;
          kk.status = "erledigt";
          this.ktLog(kk, `${name}: am Ziel übergeben`);
        }
        plan.halt++;
        while (plan.halt < plan.halte.length && !this.ktHaltGilt(fz, plan.halte[plan.halt])) plan.halt++;
        if (plan.halt < plan.halte.length) {
          // noch ein Patient an Bord bzw. abzuholen
          const n = plan.halte[plan.halt];
          this.setStatus(fz, n.art === "ab" ? "zumBO" : "zumZO");
          fz.phase = "ktFahrt";
          break;
        }
        plan.fahrten.shift();
        plan.halte = [];
        plan.halt = 0;
        fz.blaulicht = false;
        this.setStatus(fz, "freiFunk");
        fz.phase = "frei";
        if (plan.fahrten.length) this.ktFahrtStarten(fz, false);
        else fz.kt = null;
        break;
      }
      default:
        return "Zuerst den Transport abschließen (Status 6 nach der Übergabe)";
    }
    fz.phaseEnde = null;
    return null;
  }

  /** Pilot legt am Berufungsort fest, was mit dem Patienten passiert (alles wird genehmigt) */
  pilotPlan(fzId: string, plan: PilotPlan): string | null {
    const fz = this.meinHubschrauber(fzId);
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (!e) return "Kein Einsatz";
    if (fz.status !== "amBO") return "Erst am Berufungsort (Status 3)";
    const p = fz.pilot!;
    const name = fz.funkrufname;
    const lf = e.wahr.lage?.fall;
    if (plan.art === "kein" && !PILOT_KEIN.some((x) => x.id === plan.grund)) return "Unbekannter Grund";
    // vorher „kein Transport“ gewählt, jetzt doch Transport/Übergabe: der gewählte Endegrund fällt weg
    if (plan.art !== "kein" && p.plan?.art === "kein" && e.endegrund?.[fz.id]) {
      delete e.endegrund[fz.id];
      this.endegrundHand(e, fz.id, false);
      if (p.plan.grund === "revers") e.wahr.revers = false;
    }
    // der Pilot hat entschieden: Das Team fragt den Patienten nicht noch einmal
    e.wahr.reversGeprueft = true;
    switch (plan.art) {
      case "transport": {
        const h = store.get("hospitals", plan.hospitalId);
        if (!h) return "Krankenhaus nicht gefunden";
        const verdacht = this.verdacht(e);
        const grund = plan.grund || verdacht;
        e.wahr.transport = true;
        e.verdacht = verdacht;
        e.kh = { hospitalId: h.id, grund, durch: "nah", zeit: this.state.zeit };
        e.zo = { lat: h.lat, lon: h.lon, label: h.name };
        e.khAnfrage = null;
        this.khPlatzBelegen(e);
        this.log(e, `${name}: Transport mit dem NAH ${khWohin(h)} (${buchungName(grund)})`);
        this.funk(name, e.id, `Transport mit NAH: ${h.kurzname || h.name} – ${buchungName(grund)}`, "info");
        // RTW, die schon auf das Krankenhaus warten, werden frei – der Patient fliegt
        for (const x of this.einsatzFz(e)) if (x !== fz && this.transportfaehig(x) && (x.phase === "warteKH" || (e.gsKind && x.phase === "vorOrt"))) {
          this.log(e, `${x.funkrufname}: Patient wird mit ${name} transportiert`);
          this.fertigBeimPatienten(x, e);
        }
        break;
      }
      case "uebergabe": {
        if (!this.einsatzFz(e).some((x) => x !== fz && this.transportfaehig(x))) return "Kein RTW im Einsatz – bitte zuerst bei der Leitstelle anfordern";
        e.wahr.transport = true;
        if (lf) lf.naMit = plan.naMit;
        if (e.gsKind) e.gsKind.naMit = plan.naMit;
        // Krankenhaus gleich mitbuchen (wie die Leitstelle)
        const h = plan.hospitalId ? store.get("hospitals", plan.hospitalId) : undefined;
        if (plan.hospitalId && !h) return "Krankenhaus nicht gefunden";
        if (h) {
          const grund = plan.grund || this.verdacht(e);
          e.verdacht ??= this.verdacht(e);
          e.kh = { hospitalId: h.id, grund, durch: "nah", zeit: this.state.zeit };
          e.zo = { lat: h.lat, lon: h.lon, label: h.name };
          e.khAnfrage = null;
          this.khPlatzBelegen(e);
          this.startTransport(e);
        }
        const wohin = h ? ` ${khWohin(h)}` : "";
        this.log(e, `${name}: Patient wird an den RTW übergeben${wohin}${plan.naMit ? ", Notarzt begleitet im RTW, NAH fliegt leer nach" : ""}`);
        this.funk(name, e.id, `Übergabe an RTW${wohin}${plan.naMit ? " – Notarzt fährt im RTW mit, NAH fliegt leer nach" : ""}`, "info");
        break;
      }
      case "kein": {
        e.wahr.transport = false;
        if (plan.grund === "revers") e.wahr.revers = true;
        const text = plan.grund === "revers" ? "Transportverweigerung, Revers unterschrieben" : plan.grund === "tot" ? "Patient verstorben, Tod durch den Notarzt festgestellt" : plan.grund === "fehleinsatz" ? "Fehleinsatz" : "kein Transport erforderlich";
        // nicht über Funk (Paul 14./15.11.2026) – Storno/Endegrund beim Einsatz
        this.log(e, `${name}: ${text}`);
        const g: Endegrund = PILOT_KEIN.find((x) => x.id === plan.grund)?.g ?? "belassung";
        // der Pilot wählt selbst – gilt wie von Hand gesetzt (auch eine spätere Änderung)
        this.endegrundHand(e, fz.id, false);
        this.endegrund(e, fz, g);
        this.endegrundHand(e, fz.id, true);
        // RTW und NEF bleiben im Einsatz und werden mit dem Piloten frei (mitPilotFrei). Wer schon auf ein Krankenhaus
        // wartet, versorgt weiter – so kann der Pilot es sich noch anders überlegen. Großeinsatz: wartende RTW sofort frei.
        if (!e.gs && !e.gsKind) e.khAnfrage = null;
        for (const x of this.einsatzFz(e)) {
          if (x === fz || x.pilot || x.phase !== "warteKH") continue;
          if (e.gs || e.gsKind) {
            this.endegrund(e, x, g);
            this.log(e, `${x.funkrufname}: ${text} – frei`);
            this.freigeben(x);
          } else {
            x.phase = "vorOrt";
            x.phaseEnde = this.state.zeit + MIN;
          }
        }
        break;
      }
      default:
        return "Unbekannte Auswahl";
    }
    p.plan = plan;
    e.naFreigegeben = plan.art === "uebergabe" && !plan.naMit;
    this.emit();
    return null;
  }

  /**
   * Übungsflug ohne Flugsimulator: der Hubschrauber fliegt in gerader Linie mit Reisegeschwindigkeit
   * zum Berufungsort, Zielkrankenhaus, Stützpunkt oder einem Punkt; null hält an.
   */
  pilotFliegen(fzId: string, ziel: "bo" | "zo" | "heim" | (LatLon & { label?: string }) | null): string | null {
    const fz = this.meinHubschrauber(fzId);
    const t = this.state.zeit;
    this.position(fz, t);
    if (ziel === null) {
      fz.fahrt = null;
      fz.pilot!.flugZiel = null;
      this.emit();
      return null;
    }
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    let p: LatLon | null = null;
    let label = "";
    if (ziel === "bo") {
      // Großeinsatz: zuerst in den Bereitstellungsraum (solange nicht abgerufen)
      const z = this.pilotBo(fz);
      if (!z) return e?.gs && !e.gs.aufgehoben && !e.gs.br ? "Bereitstellungsraum ist noch nicht festgelegt" : "Kein Einsatzort";
      p = z;
      label = z.label;
    } else if (ziel === "zo" && !e && this.pilotKt(fz)) {
      // Überstellung: Ziel des aktuellen Halts
      const z = this.pilotKt(fz)!;
      p = z.ziel;
      label = z.ziel.label;
    } else if (ziel === "zo") {
      const h = e?.kh ? store.get("hospitals", e.kh.hospitalId) : undefined;
      if (!h) return "Kein Zielkrankenhaus";
      p = khLandung(h) ?? h;
      label = h.kurzname || h.name;
    } else if (ziel === "heim") {
      p = fz.heim;
      label = fz.stationName || "Stützpunkt";
    } else {
      p = { lat: ziel.lat, lon: ziel.lon };
      label = ziel.label || "Punkt";
    }
    const r = flightRoute({ lat: fz.lat, lon: fz.lon }, p, this.settings.nahGeschwindigkeit);
    fz.fahrt = { coords: r.coords, times: r.times, start: t, dauer: r.duration };
    fz.pilot!.flugZiel = label;
    fz.pilot!.zeitOk = false;
    this.emit();
    return null;
  }

  /**
   * Spieler-NAH: wohin er für seinen Einsatz fliegt – Einsatzort oder im Großeinsatz der Bereitstellungsraum
   * (bis die Einsatzleitung ihn abruft). null: kein Ziel (bzw. Bereitstellungsraum noch nicht festgelegt).
   */
  pilotBo(fz: SimFahrzeug): (LatLon & { label: string; br: boolean }) | null {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (!e) {
      const kt = this.pilotKt(fz);
      return kt ? { ...kt.ziel, label: kt.art === "ab" ? `Abholort ${kt.ziel.label}` : `Ziel ${kt.ziel.label}`, br: false } : null;
    }
    const gs = e.gs && !e.gs.aufgehoben ? e.gs : null;
    if (gs && gs.ziel[fz.id] === "br") return gs.br ? { lat: gs.br.lat, lon: gs.br.lon, label: "Bereitstellungsraum", br: true } : null;
    // der Hubschrauber steht im Bereitstellungsraum (Team am Einsatzort bzw. beim Patienten)
    const p = e.gsKind ? this.einsatz(e.gsKind.parent)?.gs : gs;
    if (fz.gsAmBr && p?.br) return { lat: p.br.lat, lon: p.br.lon, label: "Bereitstellungsraum (Hubschrauber)", br: true };
    return e.adresse ? { lat: e.adresse.lat, lon: e.adresse.lon, label: "Einsatzort", br: false } : null;
  }

  /** Spieler-NAH beim Großschaden-Patienten: wie lange die Versorgung noch dauert (ms, 0 = fertig) */
  pilotVersorgtIn(fz: SimFahrzeug): number {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (!e?.gsKind || fz.phase !== "vorOrt" || fz.phaseEnde === null) return 0;
    return Math.max(0, fz.phaseEnde - this.state.zeit);
  }

  /** Spieler-NAH im Großeinsatz: was er gerade tun soll (für das Piloten-Interface) – null außerhalb eines Großeinsatzes */
  pilotGsHinweis(fz: SimFahrzeug): { text: string; abruf?: boolean } | null {
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    if (!e) return null;
    if (e.gsKind) {
      const p = this.einsatz(e.gsKind.parent);
      const rtw = this.einsatzFz(e).some((x) => this.transportfaehig(x));
      const noch = this.pilotVersorgtIn(fz);
      const stand = noch > 0 ? `Patient wird versorgt – noch ca. ${Math.max(1, Math.round(noch / MIN))} min, dann ist er transportbereit.` : rtw ? "Versorgt – Transport mit dem NAH (Zielort buchen, dann abfliegen) oder Übergabe an den RTW." : `Versorgt – Zielort buchen, dann abfliegen${fz.gsAmBr ? " (der Patient ist beim Hubschrauber im Bereitstellungsraum)" : ""}.`;
      return { text: `Großeinsatz ${p?.nummer ?? ""} – Patient ${e.gsKind.nr}: ${e.meldung.text.replace(/^Patient \d+, /, "")}. ${stand}` };
    }
    const gs = e.gs && !e.gs.aufgehoben ? e.gs : null;
    if (!gs) return null;
    const stufe = gs.stufe ? ` ${gs.stufe}` : "";
    if (gs.phase === "ende") return { text: `Großeinsatz${stufe} beendet – alle Patienten abtransportiert, du bist frei.` };
    if (gs.ziel[fz.id] === "br") {
      if (!gs.br) return { text: `Großeinsatz${stufe}: Der Bereitstellungsraum wird noch festgelegt – bitte warten.` };
      if (fz.phase === "wartetBR") return { text: `Großeinsatz${stufe}: Im Bereitstellungsraum – warten, bis die Einsatzleitung abruft.` };
      return { text: `Großeinsatz${stufe}: In den Bereitstellungsraum fliegen (${gs.br.label}), dort Status 3 und auf Abruf warten.` };
    }
    if (fz.phase === "wartetBR" && fz.gsFussBis) return { text: `Abruf durch die Einsatzleitung: dein Team wird mit einem Fahrzeug zum Einsatzort gebracht (noch ca. ${Math.max(1, Math.round((fz.gsFussBis - this.state.zeit) / MIN))} min). Der Hubschrauber bleibt im Bereitstellungsraum (Status 3).`, abruf: true };
    if (fz.phase === "wartetBR") return { text: `Abruf durch die Einsatzleitung: zum Einsatzort.`, abruf: true };
    if (fz.gsAmBr && fz.phase === "vorOrt") return { text: `Großeinsatz${stufe}: Team am Einsatzort – die Einsatzleitung teilt euch einen Patienten zu. Der Hubschrauber steht im Bereitstellungsraum.` };
    if (fz.status === "amBO") return { text: gs.el === fz.id ? `Großeinsatz${stufe}: Du bist als Erster vor Ort und hast die Einsatzleitung.` : `Großeinsatz${stufe}: Am Einsatzort – die Einsatzleitung teilt dir einen Patienten zu.` };
    return { text: `Großeinsatz${stufe}: zum Einsatzort.` };
  }

  /** Position (und Flugdaten) von außen – Flugsimulator, etwa einmal pro Sekunde */
  pilotPosition(fzId: string, lat: number, lon: number, d?: Omit<PilotSimDaten, "um"> | null): void {
    const fz = this.meinHubschrauber(fzId);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return;
    const p = fz.pilot!;
    fz.fahrt = null;
    p.flugZiel = null;
    fz.lat = lat;
    fz.lon = lon;
    if (d) {
      p.sim = { hoehe: +d.hoehe || 0, agl: +d.agl || 0, kurs: +d.kurs || 0, kts: +d.kts || 0, amBoden: !!d.amBoden, motor: !!d.motor, um: Date.now() };
      if (!p.sim.amBoden) p.zeitOk = false;
    }
  }

  /** Pilot erlaubt (oder verbietet) den Zeitraffer, solange er am Boden steht */
  pilotZeit(fzId: string, ok: boolean): string | null {
    const fz = this.meinHubschrauber(fzId);
    if (ok && this.inDerLuft(fz)) return "Zeitraffer geht nur am Boden";
    fz.pilot!.zeitOk = ok;
    this.emit();
    return null;
  }

  /** Spieler-NAH fliegt gerade (Flugsimulator: nicht am Boden; Übungsflug: Flug läuft) */
  inDerLuft(fz: SimFahrzeug): boolean {
    const p = fz.pilot;
    if (!p) return false;
    if (fz.fahrt) return true;
    const d = p.sim;
    return !!d && Date.now() - d.um < PILOT_SIM_FRISCH_MS && !d.amBoden;
  }

  /**
   * Zeitraffer gesperrt? Gibt den Grund zurück. Erlaubt nur, wenn JEDER Spieler-NAH mit Flugsimulator am Boden steht –
   * am eigenen Stützpunkt oder mit Zustimmung des Piloten (am Berufungsort, im Krankenhaus).
   */
  zeitBremse(): string | null {
    for (const fz of Object.values(this.state.fahrzeuge)) {
      const p = fz.pilot;
      if (!p || p.offlineSeit) continue;
      // nur mit Flugsimulator (der läuft in Echtzeit) – der Übungsflug geht mit dem Zeitraffer mit
      if (!p.sim || Date.now() - p.sim.um > 6 * PILOT_SIM_FRISCH_MS) continue;
      const name = fz.kurzname || fz.funkrufname;
      if (!p.sim.amBoden && Date.now() - p.sim.um < PILOT_SIM_FRISCH_MS) return `${name} fliegt (${p.name})`;
      const daheim = distanceM(fz, fz.heim) < 300;
      if (!daheim && !p.zeitOk) return `${name}: ${p.name} hat den Zeitraffer nicht freigegeben`;
    }
    return null;
  }

  /** Spieler-NAH: Ziel und geschätzte Ankunft (Übungsflug: Rest der Flugzeit; Flugsimulator: echte Geschwindigkeit) */
  pilotAnkunft(fz: SimFahrzeug): { ziel: string; min: number } | null {
    const p = fz.pilot;
    if (!p) return null;
    const e = fz.einsatzId ? this.einsatz(fz.einsatzId) : undefined;
    let z: LatLon | null = null;
    let ziel = "";
    const kt = e ? null : this.pilotKt(fz);
    if (kt && ["alarmWache", "alarmFunk", "alarmiert", "zumBO", "zumZO"].includes(fz.status)) {
      z = kt.ziel;
      ziel = kt.ziel.label;
    } else if (e && ["alarmWache", "alarmFunk", "alarmiert", "zumBO"].includes(fz.status) && e.adresse) {
      z = e.adresse;
      ziel = "Einsatzort";
    } else if (e?.kh && fz.status === "zumZO") {
      const h = store.get("hospitals", e.kh.hospitalId);
      if (h) {
        z = khLandung(h) ?? h;
        ziel = h.kurzname || h.name;
      }
    } else if (fz.status === "freiFunk" && distanceM(fz, fz.heim) > 300) {
      z = fz.heim;
      ziel = "Stützpunkt";
    }
    if (fz.fahrt) {
      const rest = (fz.fahrt.start + fz.fahrt.dauer * 1000 - this.state.zeit) / 60_000;
      return { ziel: p.flugZiel || ziel, min: Math.max(0, rest) };
    }
    if (!z) return null;
    const d = p.sim && Date.now() - p.sim.um < PILOT_SIM_FRISCH_MS ? p.sim : null;
    const kmh = d && d.kts > 25 ? d.kts * 1.852 : this.settings.nahGeschwindigkeit;
    return { ziel, min: distanceM(fz, z) / 1000 / kmh * 60 };
  }

  neuesSpiel(zeit: number): void {
    this.pause();
    this.state.zeit = zeit;
    this.reset();
    this.state.wetterEcht = undefined;
    this.state.wetterEchtStand = undefined;
    this.echtNaechsterVersuch = 0;
    this.echtFehlerGemeldet = false;
    const o = this.wetterOpt();
    const start = o.wechsel <= 0 ? o.festLage : nextWetter(zeit, null, o).lage;
    this.state.wetter = wetterSetzen(lageVon(start), zeit, o);
    this.state.wetter.vorher = null;
    this.state.lobby = false;
    this.dienstTick(zeit, true);
    this.start();
  }

  /** Multiplayer-Lobby der Startseite offen/zu (Mitspieler warten bis zum Start) */
  lobbySetzen(an: boolean): void {
    this.state.lobby = an;
    this.emit();
  }

  /**
   * Alle Einsätze und Fahrzeugzustände zurücksetzen – vom alten Spiel bleibt nichts übrig, nur im Mehrspieler der Chat.
   * Die Einsatznummern beginnen neu (gezählt wird überall nach der id, der Statusverlauf ist leer). Die Zähler von Funk und
   * Partnern laufen weiter: Vorlesen, Funkfenster und Mitspieler erkennen neue Sprüche an der fortlaufenden Nummer.
   */
  reset(): void {
    this.spielNr++;
    this.state.spielId = neueSpielId();
    this.state.taten = undefined;
    this.state.einsaetze = [];
    this.state.partnerFz = [];
    this.state.funk = [];
    this.state.kt = [];
    this.state.ktDauerTag = undefined;
    this.state.funkGespraeche = [];
    this.state.funkSendet = null;
    this.state.funkWartet = null;
    this.state.gsShuttles = [];
    this.state.statusLog = [];
    this.state.khBelegung = {};
    this.state.khGrundZeit = undefined;
    this.state.hilfe = undefined;
    this.state.zaehler = 0;
    this.state.ktZaehler = 0;
    this.state.tempo = 1;
    if (this.mode === "solo") this.state.chat = [];
    this.ueberzeitFreigabe.clear();
    this.bleibtGeloggt.clear();
    for (const fz of Object.values(this.state.fahrzeuge)) {
      // eine noch laufende Routenberechnung gehört zum alten Spiel
      this.routingBusy.delete(fz.id);
      this.fahrtNr.set(fz.id, (this.fahrtNr.get(fz.id) ?? 0) + 1);
      if (fz.pilot) Object.assign(fz.pilot, { plan: null, flugZiel: null });
      Object.assign(fz, {
        lat: fz.heim.lat,
        lon: fz.heim.lon,
        status: "freiWache",
        phase: "frei",
        phaseEnde: null,
        einsatzId: null,
        fahrt: null,
        begleitet: false,
        kt: null,
        // Dienstplan neu ansehen (sonst blieb „außer Dienst“ mit Status „Frei auf Wache“ stehen – Paul 15.11.2026)
        ausserDienst: false,
        schicht: undefined,
        wechselOffen: null,
        ueberzeitFuer: null,
        standort: null,
        flugAbgemeldet: false,
        fahrtZiel: null,
        defektBis: null,
        alarmiertUm: null,
        quittUm: null,
        alarmUm: 0,
        blaulicht: false,
        lagemeldungAngefordert: false,
        vorOrtSeit: null,
        zwischenGemeldet: false,
        transportGemeldet: false,
        naAnBord: false,
        naFrist: null,
        nachNa: null,
        naZurueck: false,
        fuss: null,
        fussZiel: null,
        gsFussBis: null,
        gsAmBr: false,
        gsPatBr: false,
        gsRufOffen: null,
      });
    }
    this.planGenerator(true);
    this.emit();
  }
}

export const sim = new Simulation();
