/**
 * KI-Anrufer: Wer ruft an (passend zur Lage, mit Zufall), was weiß er, wie spricht er.
 * Erzeugt die Anweisung für das Sprachmodell und einfache Antworten ohne KI.
 */
import { KONKRET_FRAGEN, konkretSagen, type Zusammenhang } from "./koerperstelle";
import { ausGeschichte, freiGesagt, schmerzStelle, unsicherGesagt, wertGesagt, zeitSatz, type Gesagt } from "./gesagt";
import { anleitungAkte, autoAbweichungen } from "./anleitungen";
import { ortKategorie } from "../data/orte";
import { ortProfil, PERSONAL } from "../data/ortProfile";
import { fragtNachZustand, hinweisZurArt, type NachrichtArt } from "./runde";
import { antwortLabel, frageFuer, frageIndex, mehrere, type Antworten, type Frage, type Schema } from "./schema";
import { ist, merkmaleInSchema, thema } from "./themen";
import { bezugFall, bezugFuer, fallakte, faktSaetze, fuellen, ORT_IM_FREIEN, SELBSTVERSTAENDLICH, type AnruferTyp, type OrtArt, type OrtModus, type Szenario } from "./szenario";
import { einstiegHinweis, personaText, type Persona } from "./persona";
import { frageMitPronomen } from "./sprechfrage";

/** Panik-Stufen, von ruhig bis außer sich */
export const EMOTIONEN = ["ruhig", "gefasst", "aufgeregt", "panisch", "sehr_panisch", "extrem_panisch"] as const;
export type Emotion = (typeof EMOTIONEN)[number];
/** Stufe 0–5 (unbekannte alte Werte: gefasst) */
export function panikStufe(e: string | undefined): number {
  const i = EMOTIONEN.indexOf((e ?? "gefasst") as Emotion);
  return i < 0 ? 1 : i;
}
/** panisch oder schlimmer */
export function istPanisch(e: string | undefined): boolean {
  return panikStufe(e) >= 3;
}
export const STIMMUNG_ARTEN = ["weinend", "geschockt", "wuetend", "ungeduldig", "beschaemt", "betrunken", "verwirrt", "dramatisch"] as const;
export type StimmungArt = (typeof STIMMUNG_ARTEN)[number];
export const STIMMUNG_LABEL: Record<Emotion | StimmungArt, string> = {
  ruhig: "ruhig",
  gefasst: "gefasst",
  aufgeregt: "aufgeregt",
  panisch: "panisch",
  sehr_panisch: "sehr panisch",
  extrem_panisch: "extrem panisch",
  weinend: "weinend",
  geschockt: "geschockt",
  wuetend: "wütend",
  ungeduldig: "ungeduldig",
  beschaemt: "beschämt",
  betrunken: "betrunken",
  verwirrt: "verwirrt",
  dramatisch: "übertrieben dramatisch",
};

export interface Anrufer {
  /** Beziehung zum Patienten, z. B. „Ehefrau“, „Pflegerin im Heim“ */
  rolle: string;
  /** Wert für die Schemafrage „Wer ruft an?“ */
  anruferWert: string;
  name: string;
  geschlecht: "m" | "w";
  /** Ort der Situation, z. B. „Wohnung“, „Pflegeheim“, „Gehsteig“, „Arztpraxis“ */
  ort: string;
  emotion: Emotion;
  /** besondere Art der Stimmung (weinend, geschockt, wütend …) – zusätzlich zur Panik-Stufe */
  stimmungArt?: StimmungArt;
  sprache: "hochdeutsch" | "dialekt" | "gebrochen";
  herkunft?: string;
  schwerhoerig: boolean;
  nummer: string;
  /** Patient ist der Anrufer selbst */
  selbst: boolean;
  /** Sonderfälle: Polizei, Einrichtung, andere Leitstelle, eCall */
  art?: "privat" | "polizei" | "einrichtung" | "leitstelle" | "ecall" | "rufhilfe";
  /** Name der Dienststelle/Einrichtung, z. B. „Landesleitzentrale der Polizei“ */
  stelle?: string;
  /** fertige Meldung (andere Leitstelle, eCall-Ansage), vom Programm erzeugt */
  meldung?: string;
  /** eCall: ob jemand im Fahrzeug (bzw. an der Uhr) antwortet */
  sprachkontakt?: boolean;
  /** Alter der Person am Telefon, wenn sie nicht selbst der Patient ist (automatische Unfallmeldung) */
  alter?: number;
  /** automatische Unfallmeldung: vom Auto (eCall) oder von einer Smartwatch */
  quelle?: "auto" | "uhr";
  /** andere Leitstelle (Flughafen): nur diese Abfrage-Felder sind bekannt, sonst „unbekanntSatz“ */
  nurBekannt?: string[];
  unbekanntSatz?: string;
  /** Art des Anrufers (aus der Fallgeschichte) */
  typ?: AnruferTyp;
  /** Persönlichkeit: Wissen, Art zu reden, Einstieg, Wörter für den Patienten */
  persona?: Persona;
}

/** Wo kann dieser Anrufer sein? (fehlt = überall) */
const ORT_ANRUFER: Partial<Record<AnruferTyp, OrtArt[]>> = {
  partner: ["wohnung", "haus", "garten", "strasse", "geschaeft", "lokal", "freizeit", "natur", "wasser", "auto", "arzt", "bahnhof", "sport", "landstrasse", "autobahn", "feldweg", "wald", "berg", "ufer", "feld"],
  kind: ["wohnung", "haus", "garten", "strasse", "geschaeft", "lokal", "freizeit", "natur", "auto", "arzt", "pflegeheim", "landstrasse", "autobahn", "feldweg", "feld"],
  eltern: ["wohnung", "haus", "garten", "strasse", "geschaeft", "freizeit", "natur", "wasser", "auto", "arzt", "sport", "bahnhof", "landstrasse", "autobahn", "feldweg", "wald", "berg", "ufer"],
  nachbar: ["wohnung", "haus", "garten", "strasse"],
  fern: ["wohnung", "haus", "garten"],
  pflege: ["pflegeheim", "wohnung", "haus"],
  arzt: ["arzt", "wohnung", "haus", "pflegeheim"],
  ordi: ["arzt"],
  lehrer: ["schule", "sport", "freizeit"],
  kollege: ["arbeit", "baustelle", "geschaeft", "lokal", "wald", "feld", "autobahn", "landstrasse"],
  passant: ["strasse", "geschaeft", "freizeit", "natur", "bahnhof", "sport", "lokal", "wasser", "auto", "garten", "landstrasse", "autobahn", "feldweg", "wald", "berg", "ufer", "feld"],
  verkauf: ["geschaeft", "bahnhof"],
  lenker: ["strasse", "auto", "landstrasse", "autobahn"],
  trainer: ["sport"],
  bademeister: ["wasser", "freizeit", "sport"],
  bahnpersonal: ["bahnhof"],
  busfahrer: ["strasse"],
  taxi: ["strasse", "auto", "landstrasse", "bahnhof"],
  aerztefunk: ["wohnung", "haus"],
  tierpfleger: ["freizeit"],
  aufsicht: ["freizeit", "geschaeft", "sport", "lokal"],
  rezeption: ["lokal", "freizeit"],
  wirt: ["lokal"],
};

/** Wie oft Notfälle an welchem Ort passieren, wenn ein Fall „überall“ vorkommen darf (0 = nur mit eigener Geschichte) */
export const ORT_GEWICHT: Record<OrtArt, number> = {
  wohnung: 5,
  haus: 4,
  garten: 0.8,
  pflegeheim: 1.5,
  strasse: 2,
  geschaeft: 1.5,
  lokal: 1,
  arbeit: 1.5,
  baustelle: 0,
  schule: 0.8,
  sport: 0.7,
  freizeit: 1,
  natur: 0,
  wasser: 0,
  auto: 0,
  arzt: 0.7,
  bahnhof: 0.5,
  // im Freien ohne Adresse: selten, aber möglich (Kollaps beim Wandern, am Radweg, im Weingarten)
  landstrasse: 0.6,
  autobahn: 0.2,
  feldweg: 0.3,
  wald: 0.2,
  berg: 0.1,
  ufer: 0.15,
  feld: 0.2,
};

/** Mögliche Einsatzorte eines Falls mit Gewicht – nach Modus (nur/überall/außer) und passend zu den Anrufern */
export function ortKandidaten(v: { orte: OrtArt[]; ortModus?: OrtModus; anrufer: AnruferTyp[] }): [OrtArt, number][] {
  if (!v.ortModus || v.ortModus === "nur") return v.orte.map((o) => [o, 1]);
  const alle = (Object.keys(ORT_GEWICHT) as OrtArt[]).filter((o) => ORT_GEWICHT[o] > 0 && (v.ortModus === "ueberall" || !v.orte.includes(o)));
  const passend = alle.filter((o) => !v.anrufer.length || v.anrufer.some((t) => !ORT_ANRUFER[t] || ORT_ANRUFER[t]!.includes(o)));
  return (passend.length ? passend : alle.length ? alle : (["wohnung"] as OrtArt[])).map((o) => [o, ORT_GEWICHT[o]]);
}

/** Anrufer-Typen, die an diesem Ort passen (passt keiner, bleiben alle) */
export function anruferAmOrt(typen: AnruferTyp[], ort: OrtArt | undefined): AnruferTyp[] {
  if (!ort) return typen;
  const ok = typen.filter((t) => !ORT_ANRUFER[t] || ORT_ANRUFER[t]!.includes(ort));
  return ok.length ? ok : typen;
}

const VORNAMEN_W = ["Maria", "Anna", "Elisabeth", "Sabine", "Andrea", "Claudia", "Julia", "Lisa", "Sandra", "Karin", "Monika", "Theresa", "Sophie", "Katharina", "Birgit", "Ingrid"];
const VORNAMEN_M = ["Josef", "Johann", "Franz", "Michael", "Thomas", "Andreas", "Stefan", "Markus", "Lukas", "Florian", "Karl", "Gerhard", "Wolfgang", "Manfred", "David", "Martin"];
const NACHNAMEN = ["Gruber", "Huber", "Bauer", "Wagner", "Müller", "Pichler", "Steiner", "Moser", "Mayer", "Hofer", "Leitner", "Berger", "Fuchs", "Eder", "Schmid", "Winkler", "Weber", "Schwarz", "Maier", "Schneider"];
const HERKUNFT = ["Türkei", "Serbien", "Rumänien", "Syrien", "Afghanistan", "Ungarn", "Polen", "Bosnien", "Ukraine", "Slowakei"];

/** Zufälliger Vor- und Nachname */
export function zufallsName(g: "m" | "w", rnd: () => number = Math.random): string {
  return `${pick(g === "w" ? VORNAMEN_W : VORNAMEN_M, rnd)} ${pick(NACHNAMEN, rnd)}`;
}

/** Zufällige Telefonnummer (österreichisch) */
export function zufallsNummer(rnd: () => number = Math.random): string {
  return telefonnummer(rnd);
}

function pick<T>(a: T[], rnd: () => number): T {
  return a[Math.floor(rnd() * a.length)];
}

function gewichtet<T>(liste: [T, number][], rnd: () => number): T {
  const sum = liste.reduce((s, [, w]) => s + w, 0);
  let r = rnd() * sum;
  for (const [v, w] of liste) {
    r -= w;
    if (r <= 0) return v;
  }
  return liste[liste.length - 1][0];
}

function telefonnummer(rnd: () => number): string {
  const vorwahl = pick(["0664", "0660", "0676", "0699", "0650", "0681", "02732", "02742"], rnd);
  let n = "";
  for (let i = 0; i < (vorwahl.length === 4 ? 7 : 5); i++) n += Math.floor(rnd() * 10);
  return `${vorwahl} ${n}`;
}

type Situation = { ort: string; rolle: string; anruferWert: string; geschlecht?: "m" | "w"; selbst?: boolean; profi?: boolean; typ?: AnruferTyp };

/**
 * Wählt einen passenden Anrufer. Die Lage (Alter, Bewusstsein, Kapitel) beeinflusst
 * die Wahrscheinlichkeiten, legt aber nichts fest – so bleibt es abwechslungsreich.
 */
export function anruferWaehlen(
  kapitel: string,
  a: Antworten,
  rnd: () => number = Math.random,
  adresse = "",
  /** aus der Fallgeschichte: wer anrufen darf und wo es passiert */
  geschichte?: { typen: AnruferTyp[]; ort: string; ortArt?: OrtArt; ortKat?: string; geschlossen?: boolean },
  /** Was steht wirklich an der Adresse? (Pflegeheim, Arztpraxis, Schule – aus den Orten/POIs); fehlt es, wird es geschätzt */
  amOrt?: { arten: OrtArt[]; name?: string },
): Anrufer {
  // Anrufer aus einer Einrichtung nur, wenn die Adresse auch diese Einrichtung ist (kein Pflegeheim aus einem Privathaus)
  // (spielt die Fallgeschichte dort, gilt sie – das Spiel wählt solche Geschichten nur, wo es den Ort gibt)
  const hier = (art: OrtArt, muster: RegExp) => geschichte?.ortArt === art || (amOrt ? amOrt.arten.includes(art) : muster.test(adresse));
  const heimHier = hier("pflegeheim", /pflege|senioren|altenheim|\bpbz\b|heim\b/i);
  const praxisHier = hier("arzt", /ordination|praxis|\bdr\.|ärzt|arzt/i);
  const schuleHier = hier("schule", /schule|kindergarten|\bhort\b|\bbg\b|\bbrg\b|\bhak\b|\bhtl\b/i);
  const sonder = sonderAnrufer(kapitel, a, rnd, adresse, geschichte, { heim: heimHier, name: amOrt?.name });
  if (sonder) return sonder;
  const alter = typeof a.alter === "number" ? a.alter : 50;
  const patientW = a.geschlecht === "w";
  const kannSelbst = a.bw === "ja" && (a.at === "normal" || a.at === "abnorm") && alter >= 14;
  const kind = alter < 14;
  const alt = alter >= 75;
  const draussen = ist(kapitel, "verkehrsunfall", "sturz", "gewalt", "tierbiss", "stich_schuss", "verletzung", "alpin", "eingeklemmt", "hitze_kaelte");
  const kandidaten: [Situation, number][] = [];
  const add = (s: Situation, w: number) => w > 0 && kandidaten.push([s, w]);

  // Zu Hause
  add({ ort: "Wohnung", rolle: patientW ? "Ehemann" : "Ehefrau", anruferWert: "2", geschlecht: patientW ? "m" : "w", typ: "partner" }, alter >= 25 && !kind ? 4 : 0);
  add({ ort: "Wohnung", rolle: "Lebensgefährtin", anruferWert: "2", geschlecht: "w", typ: "partner" }, alter >= 20 && alter < 70 && !patientW ? 1 : 0);
  add({ ort: "Wohnung", rolle: "Mutter", anruferWert: "2", geschlecht: "w", typ: "eltern" }, kind ? 6 : alter < 25 ? 1 : 0);
  add({ ort: "Wohnung", rolle: "Vater", anruferWert: "2", geschlecht: "m", typ: "eltern" }, kind ? 3 : 0);
  add({ ort: "Wohnung", rolle: rnd() < 0.5 ? "Tochter" : "Sohn", anruferWert: "2", typ: "kind" }, alter >= 60 ? 4 : 0);
  add({ ort: "Wohnung", rolle: "Nachbarin", anruferWert: "2", geschlecht: "w", typ: "nachbar" }, alter >= 60 ? 1 : 0.3);
  add({ ort: "Wohnung", rolle: "Patient selbst", anruferWert: "1", selbst: true, typ: "selbst" }, kannSelbst ? (alter > 80 ? 1 : 3) : 0);
  add({ ort: "Wohnung", rolle: "Angehöriger, nicht vor Ort (am Telefon mit dem Patienten)", anruferWert: "3", typ: "fern" }, kannSelbst ? 0.6 : 0);
  // Einrichtungen
  if (heimHier) add({ ort: "Pflegeheim", rolle: "Pflegekraft im Pflegeheim", anruferWert: "einrichtung", profi: true, typ: "pflege" }, alt ? 4 : alter >= 65 ? 1 : 0);
  else add({ ort: "Wohnung", rolle: "Pflegekraft der mobilen Hauskrankenpflege", anruferWert: "einrichtung", profi: true, typ: "pflege" }, alt ? 0.6 : 0);
  const hausarzt = !kind && ist(kapitel, "brustschmerz", "atemnot", "krank", "schlaganfall", "bauch", "herz", "kopfschmerz") ? 1 : 0.2;
  add({ ort: praxisHier ? "Arztpraxis" : "Wohnung (Hausbesuch)", rolle: "Hausärztin/Hausarzt", anruferWert: "einrichtung", profi: true, typ: "arzt" }, praxisHier ? hausarzt : hausarzt / 2);
  if (praxisHier) add({ ort: "Arztpraxis", rolle: "Ordinationsassistentin am Empfang", anruferWert: "einrichtung", geschlecht: "w", typ: "ordi" }, !kind ? 0.6 : 0.2);
  if (schuleHier) add({ ort: "Schule / Kindergarten", rolle: "Lehrerin", anruferWert: "2", geschlecht: "w", typ: "lehrer" }, kind && alter >= 3 ? 1.5 : 0);
  add({ ort: "Arbeitsplatz", rolle: rnd() < 0.5 ? "Arbeitskollege" : "Arbeitskollegin", anruferWert: "2", typ: "kollege" }, alter >= 17 && alter < 66 ? 1.5 : 0);
  // Draußen
  add({ ort: "Straße / Gehsteig", rolle: "Passant", anruferWert: "2", typ: "passant" }, draussen ? 5 : 1);
  add({ ort: "Geschäft", rolle: "Mitarbeiterin im Geschäft", anruferWert: "2", geschlecht: "w", typ: "verkauf" }, 0.6);
  add({ ort: "Straße", rolle: "Lenker vor Ort", anruferWert: "2", typ: "lenker" }, ist(kapitel, "verkehrsunfall") ? 4 : 0);

  // Fallgeschichte: nur passende Anrufer (Ort kommt aus der Geschichte)
  if (geschichte?.typen.length) {
    const ersatz: Record<AnruferTyp, Situation> = {
      partner: { ort: "", rolle: patientW ? "Ehemann" : "Ehefrau", anruferWert: "2", geschlecht: patientW ? "m" : "w", typ: "partner" },
      kind: { ort: "", rolle: rnd() < 0.5 ? "Tochter" : "Sohn", anruferWert: "2", typ: "kind" },
      eltern: { ort: "", rolle: rnd() < 0.65 ? "Mutter" : "Vater", anruferWert: "2", typ: "eltern" },
      nachbar: { ort: "", rolle: rnd() < 0.6 ? "Nachbarin" : "Nachbar", anruferWert: "2", typ: "nachbar" },
      selbst: { ort: "", rolle: "Patient selbst", anruferWert: "1", selbst: true, typ: "selbst" },
      fern: { ort: "", rolle: "Angehöriger, nicht vor Ort (am Telefon mit dem Patienten)", anruferWert: "3", typ: "fern" },
      pflege: { ort: "", rolle: "Pflegekraft im Pflegeheim", anruferWert: "einrichtung", profi: true, typ: "pflege" },
      arzt: { ort: "", rolle: "Hausärztin/Hausarzt", anruferWert: "einrichtung", profi: true, typ: "arzt" },
      ordi: { ort: "", rolle: "Ordinationsassistentin am Empfang", anruferWert: "einrichtung", geschlecht: "w", typ: "ordi" },
      lehrer: { ort: "", rolle: rnd() < 0.7 ? "Lehrerin" : "Lehrer", anruferWert: "2", typ: "lehrer" },
      kollege: { ort: "", rolle: rnd() < 0.5 ? "Arbeitskollege" : "Arbeitskollegin", anruferWert: "2", typ: "kollege" },
      passant: { ort: "", rolle: rnd() < 0.5 ? "Passant" : "Passantin", anruferWert: "2", typ: "passant" },
      verkauf: { ort: "", rolle: rnd() < 0.6 ? "Mitarbeiterin im Geschäft" : "Mitarbeiter im Geschäft", anruferWert: "2", typ: "verkauf" },
      lenker: { ort: "", rolle: "Lenker vor Ort", anruferWert: "2", typ: "lenker" },
      begleiter: { ort: "", rolle: rnd() < 0.5 ? "Freund, der dabei ist" : "Freundin, die dabei ist", anruferWert: "2", typ: "begleiter" },
      trainer: { ort: "", rolle: "Trainer im Sportverein", anruferWert: "2", geschlecht: "m", typ: "trainer" },
      bademeister: { ort: "", rolle: rnd() < 0.7 ? "Bademeister" : "Bademeisterin", anruferWert: "2", typ: "bademeister" },
      wirt: { ort: "", rolle: rnd() < 0.5 ? "Wirt" : "Kellnerin", anruferWert: "2", typ: "wirt" },
      hotline: { ort: "", rolle: "Mitarbeiter/in der Gesundheitshotline (diplomierte Pflegekraft)", anruferWert: "hotline", profi: true, typ: "hotline" },
      pistenrettung: { ort: "", rolle: "Pistenretter/in", anruferWert: "piste", profi: true, typ: "pistenrettung" },
      // ruft die Polizei an, ist das „Wer ruft an? – Polizei“ (dann „-Polizei“ im Code)
      polizei: { ort: "", rolle: rnd() < 0.5 ? "Polizist" : "Polizistin", anruferWert: "polizei", profi: true, typ: "polizei" },
      bergrettung: { ort: "", rolle: "Einsatzleiter der Bergrettung", anruferWert: "einrichtung", geschlecht: "m", profi: true, typ: "bergrettung" },
      bahnpersonal: { ort: "", rolle: rnd() < 0.6 ? "Mitarbeiter der ÖBB" : "Mitarbeiterin der ÖBB", anruferWert: "2", typ: "bahnpersonal" },
      busfahrer: { ort: "", rolle: rnd() < 0.7 ? "Busfahrer" : "Busfahrerin", anruferWert: "2", typ: "busfahrer" },
      tierpfleger: { ort: "", rolle: rnd() < 0.5 ? "Tierpfleger" : "Tierpflegerin", anruferWert: "2", typ: "tierpfleger" },
      aufsicht: { ort: "", rolle: rnd() < 0.5 ? "Mitarbeiter vor Ort" : "Mitarbeiterin vor Ort", anruferWert: "2", typ: "aufsicht" },
      rezeption: { ort: "", rolle: rnd() < 0.6 ? "Mitarbeiterin an der Rezeption" : "Mitarbeiter an der Rezeption", anruferWert: "2", typ: "rezeption" },
      taxi: { ort: "", rolle: "Taxifahrer", anruferWert: "2", typ: "taxi" },
      aerztefunk: { ort: "", rolle: "Ärztin/Arzt vom Ärztefunkdienst (Hausbesuch)", anruferWert: "einrichtung", profi: true, typ: "aerztefunk" },
    };
    // Selbst anrufen geht nur wach und mit ausreichender Atmung; der Anrufer muss zum Ort und zum Alter passen
    const altersGerecht = (t: AnruferTyp) => (t === "eltern" ? alter < 30 : t === "kind" ? alter >= 45 : t === "partner" ? alter >= 20 : t === "lehrer" ? alter < 20 : t === "kollege" ? alter >= 16 && alter < 67 : t === "trainer" ? alter < 45 : true);
    let typen = anruferAmOrt(geschichte.typen, geschichte.ortArt).filter((t) => t !== "selbst" || kannSelbst);
    // echter Ort: wer dort anruft (Freibad: Bademeister; Badesee: keiner; Bahnhof: auch ÖBB-Personal)
    const prof = ortProfil(geschichte.ortKat);
    if (prof?.anrufer) {
      const fremdeOk = typen.some((t) => t === "passant" || t === "begleiter");
      const ziel = prof.anrufer.filter((t) => (typen.includes(t) || (fremdeOk && PERSONAL.includes(t))) && (t !== "selbst" || kannSelbst));
      if (ziel.length) typen = ziel;
    }
    // Ort hat zu: kein Personal da – es ruft jemand an, der vorbeikommt oder dabei ist
    if (geschichte.geschlossen) {
      const ohne = typen.filter((t) => !PERSONAL.includes(t) && t !== "pflege" && t !== "ordi");
      typen = ohne.length ? ohne : ["passant"];
    }
    if (typen.some(altersGerecht)) typen = typen.filter(altersGerecht);
    const erlaubt = kandidaten.filter(([x]) => x.typ && typen.includes(x.typ));
    const pool: [Situation, number][] = erlaubt.length ? erlaubt : typen.map((t) => [ersatz[t], 1] as [Situation, number]);
    if (!erlaubt.length && !pool.length) pool.push([ersatz.passant, 1]);
    kandidaten.length = 0;
    for (const [x, w] of pool) kandidaten.push([{ ...x, ort: geschichte.ort }, w]);
    // Typen, die oben nicht gewichtet werden (Begleiter, Trainer …), trotzdem möglich
    for (const t of typen) if (!kandidaten.some(([x]) => x.typ === t)) kandidaten.push([{ ...ersatz[t], ort: geschichte.ort }, 0.8]);
    // vorne im Profil = häufiger; Rolle und Ort wie am echten Ort
    if (prof?.anrufer) {
      const n = prof.anrufer.length;
      for (const k of kandidaten) {
        // am echten Ort zählt die Reihenfolge des Profils (Tierpark: meist die Tierpflegerin)
        const i = prof.anrufer.indexOf(k[0].typ!);
        if (i >= 0) k[1] = n - i;
        const rolle = k[0].typ ? prof.rollen?.[k[0].typ] : undefined;
        // neue Rolle („Reitlehrerin“ statt „Trainer“): Das Geschlecht richtet sich nach ihr
        k[0] = { ...k[0], ...(rolle ? { rolle, geschlecht: undefined } : {}), ort: ortKategorie(geschichte.ortKat!)?.label ?? k[0].ort };
      }
    }
  }
  let s = gewichtet(kandidaten, rnd);
  // Pflegekraft, aber kein Pflegeheim an der Adresse: mobile Hauskrankenpflege beim Patienten zu Hause
  if (s.typ === "pflege" && !heimHier) s = { ...s, rolle: "Pflegekraft der mobilen Hauskrankenpflege", ort: /pflegeheim/i.test(s.ort) || !s.ort ? "Wohnung" : s.ort };
  else if (s.typ === "pflege" && amOrt?.name) s = { ...s, ort: amOrt.name };
  // Ordination nur in einer Praxis; sonst ist die Ärztin auf Hausbesuch
  if ((s.typ === "arzt" || s.typ === "ordi") && !praxisHier && /praxis|ordination/i.test(s.ort || "Arztpraxis"))
    s = s.typ === "arzt" ? { ...s, ort: "Wohnung (Hausbesuch)" } : { ...s, rolle: "Hausärztin/Hausarzt", geschlecht: undefined, typ: "arzt", ort: "Wohnung (Hausbesuch)" };
  const geschlecht: "m" | "w" =
    s.geschlecht ?? (s.selbst ? (patientW ? "w" : "m") : /Tochter|Kollegin|in\b/.test(s.rolle) ? "w" : /Sohn|Kollege/.test(s.rolle) ? "m" : rnd() < 0.5 ? "w" : "m");

  // Gefühlslage: je schlimmer und je näher, desto aufgeregter; Profis bleiben ruhig
  const schlimm = a.bw === "nein" || a.at === "keine" || a.at === "agonal";
  let emotion: Anrufer["emotion"];
  // Regeln (Paul): Profis sachlich; Eltern und Angehörige bei Lebensgefahr panisch; Passanten mittel; Harmloses ruhig
  const nahe = ["partner", "eltern", "kind", "fern"].includes(s.typ ?? "");
  const harmlos = !schlimm && a.bw !== "getruebt" && a.at !== "abnorm";
  // Beta 83 (Paul): wer die Rettung ruft, hält es für ernst – aber nicht jeder klingt panisch; Profis ruhig, bei Reanimation auch hektisch
  const reanimation = a.bw === "nein" && (a.at === "keine" || a.at === "agonal");
  if (s.profi) emotion = reanimation ? gewichtet([["aufgeregt", 4], ["gefasst", 3], ["panisch", 1]], rnd) : schlimm ? "gefasst" : "ruhig";
  else if (s.selbst) emotion = harmlos ? gewichtet([["ruhig", 2], ["gefasst", 5], ["aufgeregt", 1]], rnd) : gewichtet([["gefasst", 3], ["aufgeregt", 3], ["panisch", 1]], rnd);
  else if (schlimm && (nahe || kind)) emotion = gewichtet([["panisch", 4], ["sehr_panisch", 4], ["extrem_panisch", 2], ["aufgeregt", 1]], rnd);
  else if (schlimm || kind) emotion = gewichtet([["aufgeregt", 4], ["panisch", 3], ["sehr_panisch", 1], ["gefasst", 2]], rnd);
  else if (harmlos) emotion = gewichtet([["ruhig", 1], ["gefasst", 5], ["aufgeregt", nahe ? 3 : 1.5]], rnd);
  else emotion = gewichtet([["gefasst", 4], ["aufgeregt", nahe ? 4 : 2.5], ["panisch", nahe ? 1.5 : 0.5]], rnd);

  // kein Dialekt, kein gebrochenes Deutsch (Paul, 27./28.10.2026): das Sprachmodell macht daraus Kauderwelsch
  const sprache = "hochdeutsch" as Anrufer["sprache"];
  const vorname = pick(geschlecht === "w" ? VORNAMEN_W : VORNAMEN_M, rnd);
  return {
    rolle: gendern(s.rolle, geschlecht),
    anruferWert: s.anruferWert,
    name: `${vorname} ${pick(NACHNAMEN, rnd)}`,
    geschlecht,
    ort: s.ort,
    emotion,
    sprache,
    herkunft: sprache === "gebrochen" ? pick(HERKUNFT, rnd) : undefined,
    schwerhoerig: (s.selbst && alter > 78 && rnd() < 0.35) || rnd() < 0.03,
    nummer: telefonnummer(rnd),
    selbst: !!s.selbst,
    typ: s.typ,
  };
}

/** „Ärztin/Arzt“ → passende Form zum Geschlecht */
function gendern(t: string, g: "m" | "w"): string {
  return t
    .replace(/Beamtin\/Beamter/g, g === "w" ? "Beamtin" : "Beamter")
    .replace(/Hausärztin\/Hausarzt/g, g === "w" ? "Hausärztin" : "Hausarzt")
    .replace(/Ärztin\/Arzt/g, g === "w" ? "Ärztin" : "Arzt")
    .replace(/Disponent\/in/g, g === "w" ? "Disponentin" : "Disponent")
    .replace(/Mitarbeiter\/in/g, g === "w" ? "Mitarbeiterin" : "Mitarbeiter")
    .replace(/Pistenretter\/in/g, g === "w" ? "Pistenretterin" : "Pistenretter")
    .replace(/eine\/n /g, g === "w" ? "eine " : "einen ")
    .replace(/^(Freund|Passant|Lenker|Arbeitskollege|Nachbar|Bademeister|Trainer|Wirt|Polizist|Lehrer|Mitarbeiter|Begleiter|Busfahrer|Taxifahrer|Tierpfleger|Ordner|Platzwart|Liftwart)\b(, der)?/, (m, wort: string, der?: string) =>
      g === "w" ? `${wort === "Arbeitskollege" ? "Arbeitskollegin" : `${wort}in`}${der ? ", die" : ""}` : m,
    );
}

/** „Ich bin …“ für die Frage „Wer ruft an?“ */
export function werText(x: Anrufer): string {
  if (x.art === "rufhilfe") return !x.sprachkontakt ? "…" : `${x.name}, ich hab auf den Knopf von meiner Uhr gedrückt.`;
  if (x.art === "ecall") return !x.sprachkontakt ? "…" : x.quelle === "uhr" ? `${x.name}, mir gehört die Uhr.` : /allein im Auto/.test(x.rolle) ? `${x.name}, ich sitz im Auto, ich bin ${x.geschlecht === "w" ? "die Fahrerin" : "der Fahrer"}.` : `${x.name}, ich sitz ${x.geschlecht === "w" ? "als Beifahrerin" : "als Beifahrer"} im Auto.`;
  if (x.selbst) return `${x.name.split(" ")[0]} ${x.name.split(" ").slice(1).join(" ")} – ich ruf für mich selber an, mir geht's nicht gut.`;
  const r = x.rolle.split(";")[0].split("(")[0].trim();
  if (x.art && x.art !== "privat") return `${x.stelle ? `${x.stelle}, ` : ""}${x.name}${x.art === "polizei" ? " – ich rufe für unsere Streife vor Ort an" : ""}.`;
  // Fremde sagen nicht „Ich bin der Passant“, sondern wie sie dazugekommen sind
  const fremd: Partial<Record<AnruferTyp, string>> = {
    passant: "Ich bin nur zufällig vorbeigekommen, ich kenn die Person nicht.",
    lenker: "Ich bin mit dem Auto hier, ich war dabei.",
    verkauf: "Ich arbeite hier im Geschäft.",
    wirt: "Ich bin vom Lokal hier.",
    bademeister: "Ich bin der Bademeister hier.",
    bahnpersonal: "Ich arbeite hier am Bahnhof, bei der ÖBB.",
    busfahrer: "Ich bin der Busfahrer.",
    tierpfleger: "Ich arbeite hier im Tierpark.",
    aufsicht: "Ich arbeite hier, ich bin vom Personal.",
    rezeption: "Ich bin von der Rezeption.",
    taxi: "Ich fahr das Taxi – ich hab einen Fahrgast im Auto.",
    aerztefunk: "Ich bin vom Ärztefunkdienst, ich bin gerade bei einem Hausbesuch.",
  };
  if (x.typ && fremd[x.typ]) return fremd[x.typ]!;
  if (x.typ === "pflege") return `${x.name}, ich bin ${x.geschlecht === "w" ? "diplomierte Pflegerin" : "diplomierter Pfleger"} hier im Heim.`;
  // „die Reitlehrerin“, „der Trainer“: weiblich sind die Rollen auf „…in“ und ein paar einzelne Wörter
  const art = /^(Pflegekraft|Ehefrau|Mutter|Tochter|Aufsicht|Security)(?![a-zäöüß])|^\S+in(?![a-zäöüß])/.test(r) ? "die" : "der";
  return `Ich bin ${art} ${r.replace(/, die dabei ist$|, der dabei ist$/, "")}.`;
}

/**
 * Was der Anrufer sagt, wenn sich der Zustand verändert hat – im laufenden Gespräch
 * oder als Folgeanruf. null = Anrufer kann nichts mehr sagen bzw. weiß nichts davon.
 */
export function veraenderungText(x: Anrufer, patientW: boolean, neu: { bw: string; at: string }, besserung: boolean, folge: boolean): string | null {
  if (x.art === "leitstelle" || ((x.art === "ecall" || x.art === "rufhilfe") && !x.sprachkontakt)) return null;
  const Er = patientW ? "Sie" : "Er";
  let was: string;
  if (x.selbst) {
    if (neu.bw === "nein" || neu.at === "keine" || neu.at === "agonal") return null;
    was = besserung ? "Mir geht's jetzt wieder ein bissl besser." : "Mir wird ganz schwindlig … ich kann bald nimmer …";
  } else if (besserung) was = `${Er} ist wieder zu sich gekommen und redet wieder.`;
  else if (neu.at === "keine" || neu.at === "agonal") was = `${Er} atmet nicht mehr! ${Er} rührt sich nicht mehr!`;
  else if (neu.bw === "nein") was = `${Er} reagiert überhaupt nicht mehr!${neu.at === "abnorm" ? ` Und ${Er.toLowerCase()} schnauft ganz komisch.` : ""}`;
  else if (neu.bw === "getruebt") was = `${Er} ist jetzt ganz benommen und redet nur mehr wirres Zeug.`;
  else was = `${Er} schnauft jetzt ganz schwer.`;
  const wer = bezugVon(x, patientW);
  if (x.art === "polizei") return `${folge ? "Landesleitzentrale der Polizei nochmal – " : ""}die Streife meldet: ${was}`;
  if (x.art === "einrichtung") return `${folge ? `${x.stelle} nochmal, ${x.name}. ` : ""}Der Zustand hat sich verändert: ${was}`;
  if (!folge) return besserung ? was : `Moment … ${was}`;
  return `Ich hab vorhin schon angerufen wegen ${wer === "ich" ? "mir" : bezugFall(wer, "wem")}! ${was}${besserung ? "" : " Wo bleibt die Rettung?"}`;
}

// ------------------------------------------------------------------ Sonderfälle (Kapitel gibt den Anrufer vor)

function ortVon(adresse: string): string {
  const m = adresse.match(/\d{4}\s+([^,]+)/) ?? adresse.match(/,\s*([^,]+)$/);
  return (m?.[1] ?? adresse).trim();
}

const FAHRZEUGE = ["BMW X5", "VW Golf", "Skoda Octavia", "Audi A4", "VW Passat", "Mercedes C-Klasse", "Ford Focus", "Toyota Yaris", "Seat Leon", "Dacia Duster", "VW Transporter", "Renault Clio"];
const FARBEN = ["schwarz", "weiß", "silber", "grau", "blau", "rot", "dunkelgrün"];

/** Kfz-Kennzeichen wie in Niederösterreich (Bezirk, Zahl, Buchstaben) */
const BEZIRKE_KZ = ["KR", "KS", "ME", "MI", "TU", "ZT", "GF", "HL", "HO", "LF", "P", "PL", "WB", "NK", "BN", "MD", "AM", "SB", "GD", "WY"];
function kennzeichen(rnd: () => number): string {
  const b = "ABCDEFGHKLMNPRSTUVWXYZ";
  return `${pick(BEZIRKE_KZ, rnd)} ${100 + Math.floor(rnd() * 900)} ${b[Math.floor(rnd() * b.length)]}${b[Math.floor(rnd() * b.length)]}`;
}

/** Wo der Schlüsselsafe hängt (Rufhilfe) – Haus bzw. Wohnung */
const SAFE_HAUS = [
  "Zugang durch die Gartentür, gleich links innen am Zaun",
  "neben der Haustür, rechts an der Hauswand",
  "beim Postkasten am Gartentor",
  "im Carport an der Wand neben dem Stromkasten",
  "unter dem Vordach, links neben der Eingangstür",
  "am Zaun neben der Klingel",
];
const SAFE_WOHNUNG = [
  "im Stiegenhaus beim Postkasten im Erdgeschoß",
  "neben der Wohnungstür, rechts an der Wand",
  "beim Hauseingang neben den Klingeln",
  "im Stiegenhaus beim Stromkasten, gleich neben der Wohnungstür",
];

/** Schlüsselsafe der Rufhilfe (Beta 73): zufällige Nummer und Ort – kommt ins Band und in die Wahrheit */
export function rufhilfeSafe(a: Antworten, wohnung: boolean, rnd: () => number = Math.random): void {
  if (typeof a.rh_safe_nr !== "string") a.rh_safe_nr = String(1000 + Math.floor(rnd() * 9000));
  if (typeof a.rh_safe_ort !== "string") a.rh_safe_ort = pick(wohnung ? SAFE_WOHNUNG : SAFE_HAUS, rnd);
}

/**
 * Band der Rufhilfe (Computerstimme): wer den Alarm ausgelöst hat, Alter, Adresse (dort ist die Person immer),
 * Schlüsselsafe – dann wird die Sprechverbindung hergestellt. Ziffern einzeln, damit die Stimme sie so vorliest.
 */
export function rufhilfeMeldung(name: string, g: "m" | "w", alter: number | null, adresse: string, nr: string, ort: string): string {
  const [vn, ...nn] = name.split(" ");
  const wer = `${g === "w" ? "Frau" : "Herr"} ${nn.join(" ")} ${vn}`.replace(/\s+/g, " ").trim();
  const jahre = alter ? `, ${alter} Jahre,` : "";
  return `Rufhilfe-Alarm. ${wer}${jahre} hat den Alarm an ${g === "w" ? "ihrer" : "seiner"} Rufhilfe-Uhr ausgelöst. Adresse: ${adresse}. Schlüsselsafe Nummer ${nr.split("").join(" ")}, ${ort}. Die Sprechverbindung wird hergestellt …`;
}

/**
 * Ansage der automatischen Unfallmeldung (eine Computerstimme, keine Rückfragen):
 * Auto (eCall: Fahrzeug, Kennzeichen, Antrieb, was die Sensoren erkannt haben, Insassen laut Gurt, Fahrtrichtung)
 * oder Smartwatch (Sturz erkannt, reagiert nicht). Die Position kommt automatisch mit.
 */
export function ecallMeldung(a: Antworten, quelle: "auto" | "uhr", insassen: number, g: "m" | "w", rnd: () => number = Math.random): { text: string; fahrzeug: string } {
  const mech = String(a.mechanismus ?? "nein");
  if (quelle === "uhr") {
    const wer = g === "w" ? "Die Trägerin" : "Der Träger";
    const was = mech === "geschleudert" ? "mit hoher Geschwindigkeit schwer gestürzt" : mech === "absturz" ? "aus großer Höhe gestürzt" : "schwer gestürzt";
    return {
      text: `Automatische Notfallmeldung einer Smartwatch. ${wer} dieser Uhr ist ${was} und hat auf die Uhr nicht reagiert. Die Position wird übermittelt. Die Sprachverbindung zur Uhr wird hergestellt …`,
      fahrzeug: "",
    };
  }
  const modell = typeof a.ecall_fahrzeug === "string" ? a.ecall_fahrzeug : pick(FAHRZEUGE, rnd);
  const farbe = pick(FARBEN, rnd);
  const antrieb = pick(["Benzin", "Diesel", "Diesel", "Elektro", "Hybrid"], rnd);
  const manuell = a.ecall_ausloesung === "manuell";
  const erkannt = manuell
    ? "Der Notruf wurde manuell über die SOS-Taste ausgelöst"
    : mech === "ueberschlag"
      ? "Ein Fahrzeugüberschlag wurde erkannt, die Airbags haben ausgelöst"
      : mech === "absturz"
        ? "Ein Absturz mit starkem Höhenverlust wurde erkannt, die Airbags haben ausgelöst"
        : mech === "fussgaenger" || mech === "fahrrad"
          ? "Ein Aufprall an der Fahrzeugfront wurde erkannt, der Fußgängerschutz hat ausgelöst"
          : a.verletzte === "keine" || a.verletzte === "leicht"
            ? "Ein Aufprall wurde erkannt"
            : "Ein schwerer Aufprall wurde erkannt, die Airbags haben ausgelöst";
  const richtung = pick(["Norden", "Süden", "Osten", "Westen", "Nordosten", "Südwesten"], rnd);
  return {
    text: `Automatischer Notruf. Dies ist eine automatische Unfallmeldung eines ${modell}, Farbe ${farbe}, Kennzeichen ${kennzeichen(rnd)}, Antrieb ${antrieb}. ${erkannt}. Laut Gurtsensor ${insassen === 1 ? "eine Person" : `${insassen} Personen`} im Fahrzeug. Fahrtrichtung ${richtung}. Die Position wird übermittelt. Die Sprachverbindung zum Fahrzeug wird hergestellt …`,
    fahrzeug: `${modell}, ${farbe}`,
  };
}

function sonderAnrufer(
  kapitel: string,
  a: Antworten,
  rnd: () => number,
  adresse: string,
  geschichte?: { typen: AnruferTyp[]; ort: string },
  einr: { heim: boolean; name?: string } = { heim: true },
): Anrufer | null {
  const ort = ortVon(adresse) || "dem Ort";
  // Rufhilfe (Beta 73): die Person selbst am Notrufgerät – nach dem Band redet sie (oder es bleibt still)
  if (a.anrufer === "rufhilfe") {
    const g: "m" | "w" = a.geschlecht === "m" ? "m" : "w";
    const kontakt = a.rh_kontakt === "ja";
    const name = `${pick(g === "w" ? VORNAMEN_W : VORNAMEN_M, rnd)} ${pick(NACHNAMEN, rnd)}`;
    const alter = typeof a.alter === "number" ? a.alter : null;
    return {
      name,
      geschlecht: g,
      ort: "zu Hause, an der Freisprech-Basis der Rufhilfe",
      emotion: kontakt ? pick(["gefasst", "aufgeregt"] as const, rnd) : "ruhig",
      sprache: "hochdeutsch",
      schwerhoerig: rnd() < 0.35,
      nummer: telefonnummer(rnd),
      selbst: true,
      art: "rufhilfe",
      rolle: `${g === "w" ? "Kundin" : "Kunde"} der Rufhilfe – ${g === "w" ? "sie" : "er"} hat den Alarmknopf an der Rufhilfe-Uhr gedrückt`,
      anruferWert: "rufhilfe",
      stelle: "Rufhilfe",
      sprachkontakt: kontakt,
      meldung: rufhilfeMeldung(name, g, alter, adresse, String(a.rh_safe_nr ?? "0000"), String(a.rh_safe_ort ?? "neben der Haustür")),
    };
  }
  const basis = (p: Partial<Anrufer> & Pick<Anrufer, "rolle" | "anruferWert">): Anrufer => {
    const geschlecht = p.geschlecht ?? (rnd() < 0.5 ? "w" : "m");
    p = { ...p, rolle: gendern(p.rolle, geschlecht) };
    return {
      name: `${pick(geschlecht === "w" ? VORNAMEN_W : VORNAMEN_M, rnd)} ${pick(NACHNAMEN, rnd)}`,
      geschlecht,
      ort: "Dienststelle",
      emotion: "ruhig",
      sprache: "hochdeutsch",
      schwerhoerig: false,
      nummer: telefonnummer(rnd),
      selbst: false,
      ...p,
    };
  };
  if (ist(kapitel, "anforderung_polizei")) {
    const streife = `${ort} ${1 + Math.floor(rnd() * 3)}`;
    return basis({
      art: "polizei",
      rolle: `Beamtin/Beamter der Landesleitzentrale der Polizei; die Streife „${streife}“ ist beim Patienten und hat den Rettungsdienst angefordert`,
      anruferWert: "polizei",
      stelle: "Landesleitzentrale der Polizei",
      ort: "Landesleitzentrale (die Streife ist vor Ort)",
      emotion: "ruhig",
      nummer: "059133",
    });
  }
  if (ist(kapitel, "anforderung_arzt")) {
    const anf = String(a.anforderer ?? "normal");
    const heim = einr.name ?? pick([`Pflegeheim ${ort}`, `Landespflegeheim ${ort}`, `Seniorenzentrum ${ort}`, `Pflege- und Betreuungszentrum ${ort}`], rnd);
    // Pflegeheim nur, wenn die Adresse eines ist – sonst ruft die Hausärztin vom Hausbesuch oder aus der Ordination an
    const pflegeAnteil = einr.heim ? 0.7 : 0;
    const station = `Station ${1 + Math.floor(rnd() * 4)}`;
    const varianten: Record<string, [string, string, string]> = {
      normal:
        rnd() < pflegeAnteil
          ? [`diplomierte Pflegekraft im ${heim}, ${station}`, heim, `${heim}, ${station}`]
          : [`Hausärztin/Hausarzt in ${ort}`, `Ordination in ${ort}`, einr.heim ? `${heim} (Visite)` : "beim Patienten zu Hause (Hausbesuch)"],
      // Gesundheitshotline: eigenes medizinisches Personal am Telefon, nicht beim Patienten
      ecn: ["Mitarbeiter/in der Gesundheitshotline (diplomierte Pflegekraft)", "Gesundheitshotline", "Gesundheitshotline (der Patient ist zu Hause)"],
      schi: ["Pistenretter/in im Schigebiet", "Pistenrettung", "auf der Piste beim Patienten"],
    };
    const wertVon: Record<string, string> = { normal: "einrichtung", ecn: "hotline", schi: "piste" };
    // Fallgeschichte legt fest, wer anruft (Pflegeheim, Hausarzt, Ordination, Telemedizin)
    if (geschichte?.typen.length && anf === "normal") {
      let pool = geschichte.typen.filter((x) => ["pflege", "arzt", "ordi", "aerztefunk"].includes(x));
      if (!einr.heim && pool.some((x) => x !== "pflege")) pool = pool.filter((x) => x !== "pflege");
      const t = pool.length ? pick(pool, rnd) : einr.heim ? "pflege" : "arzt";
      const hausbesuch = !/praxis|pflegeheim/i.test(geschichte.ort);
      if (t === "pflege" && !einr.heim) varianten.normal = ["diplomierte Pflegekraft der mobilen Hauskrankenpflege", "Mobile Hauskrankenpflege", "beim Patienten zu Hause"];
      else if (t === "pflege") varianten.normal = [`diplomierte Pflegekraft im ${heim}, ${station}`, heim, `${heim}, ${station}`];
      else if (t === "arzt") varianten.normal = [`Hausärztin/Hausarzt in ${ort}`, `Ordination in ${ort}`, hausbesuch ? "beim Patienten zu Hause (Hausbesuch)" : "Ordination"];
      else if (t === "aerztefunk") varianten.normal = ["Ärztin/Arzt vom Ärztefunkdienst (Hausbesuch)", "Ärztefunkdienst", "beim Patienten zu Hause (Hausbesuch)"];
      else varianten.normal = [`Ordinationsassistentin der Hausarztpraxis in ${ort}`, `Ordination in ${ort}`, "Ordination"];
    }
    const [rolle, stelle, wo] = varianten[anf] ?? varianten.normal;
    return basis({ art: "einrichtung", rolle, anruferWert: wertVon[anf] ?? "einrichtung", stelle, ort: wo, emotion: "ruhig", typ: anf === "ecn" ? "hotline" : anf === "schi" ? "pistenrettung" : undefined, ...(rolle.startsWith("Ordinationsassistentin") ? { geschlecht: "w" as const } : {}) });
  }
  if (ist(kapitel, "anforderung_ls")) {
    const org = gewichtet<[string, string, string]>(
      [
        [["Bezirksalarmzentrale der Feuerwehr", "Feuerwehr", "feuerwehr"], 5],
        [["Einsatzleitstelle der Bergrettung", "Bergrettung", "berg"], 2],
        [["Einsatzleitstelle der Wasserrettung", "Wasserrettung", "wasser"], 1.5],
      ],
      rnd,
    );
    const mittel = a.mittel === "na" ? "na" : "rtw";
    return basis({
      art: "leitstelle",
      rolle: `Disponent/in der ${org[0]}`,
      anruferWert: "ls",
      stelle: org[0],
      ort: "Leitstelle",
      emotion: "ruhig",
      meldung: lagebild42(org[2], mittel, adresse, rnd),
    });
  }
  if (ist(kapitel, "ecall")) {
    const kontakt = a.sprachkontakt === "ja";
    const quelle = a.ecall_quelle === "uhr" ? "uhr" : "auto";
    const insassen = typeof a.ecall_insassen === "number" ? a.ecall_insassen : 1 + Math.floor(rnd() * 3);
    // Ist die Person am Telefon (bzw. an der Uhr) selbst der Patient? Fall-Angabe ecall_selbst; sonst: Uhr oder
    // allein im Auto – außer ein Fußgänger, Radfahrer oder Motorrad wurde angefahren (dann ist das der Patient)
    const andere = ["fussgaenger", "fahrrad", "motorrad"].includes(String(a.mechanismus));
    const selbst = a.ecall_selbst === "ja" ? true : a.ecall_selbst === "nein" ? false : quelle === "uhr" || (insassen === 1 && !andere);
    const pg: "m" | "w" = a.geschlecht === "w" ? "w" : a.geschlecht === "m" ? "m" : rnd() < 0.5 ? "w" : "m";
    const g: "m" | "w" = selbst ? pg : a.ecall_sprecher === "w" || a.ecall_sprecher === "m" ? a.ecall_sprecher : rnd() < 0.5 ? "w" : "m";
    const meldung = ecallMeldung(a, quelle, insassen, selbst ? pg : g, rnd);
    // eigenes Alter der Person am Telefon (ist sie nicht der Patient)
    const eigenAlter = selbst ? undefined : typeof a.ecall_sprecher_alter === "number" ? a.ecall_sprecher_alter : 20 + Math.floor(rnd() * 55);
    return basis({
      ...(eigenAlter !== undefined ? { alter: eigenAlter } : {}),
      art: "ecall",
      rolle:
        quelle === "uhr"
          ? `${g === "w" ? "Trägerin" : "Träger"} der Smartwatch, die den Notruf ausgelöst hat`
          : !kontakt
            ? "automatische Unfallmeldung"
            : insassen === 1
              ? `${g === "w" ? "Lenkerin" : "Lenker"} des verunfallten Fahrzeugs (${meldung.fahrzeug}), allein im Auto`
              : `${g === "w" ? "Insassin" : "Insasse"} des verunfallten Fahrzeugs (${meldung.fahrzeug})`,
      anruferWert: "system",
      stelle: quelle === "uhr" ? "Smartwatch" : "eCall",
      ort: quelle === "uhr" ? "am Unfallort" : "im verunfallten Fahrzeug",
      emotion: kontakt ? pick(["gefasst", "aufgeregt"] as const, rnd) : "ruhig",
      geschlecht: g,
      sprachkontakt: kontakt,
      selbst: kontakt && selbst,
      quelle,
      meldung: meldung.text,
    });
  }
  return null;
}

/**
 * Flughafen-Leitstelle: ruft wegen eines Notfalls an Bord bzw. beim Personal an. Sie ist nicht beim Patienten und
 * weiß nur, was gemeldet wurde (nurBekannt); alles andere beantwortet sie mit „unbekanntSatz“.
 */
export function flughafenAnrufer(meldung: string, nurBekannt: string[], unbekanntSatz: string, rnd: () => number = Math.random): Anrufer {
  const geschlecht: "m" | "w" = rnd() < 0.5 ? "w" : "m";
  return {
    name: `${pick(geschlecht === "w" ? VORNAMEN_W : VORNAMEN_M, rnd)} ${pick(NACHNAMEN, rnd)}`,
    geschlecht,
    rolle: gendern("Disponent/in der Flughafen-Leitstelle (Flughafen Wien)", geschlecht),
    anruferWert: "ls",
    ort: "Flughafen-Leitstelle",
    emotion: "ruhig",
    sprache: "hochdeutsch",
    schwerhoerig: false,
    nummer: "01 7007 22245",
    selbst: false,
    art: "leitstelle",
    stelle: "Flughafen Wien, Leitstelle",
    meldung,
    nurBekannt,
    unbekanntSatz,
  };
}

/**
 * Kurz-Lagebild von Feuerwehr, Berg- oder Wasserrettung: sie sind wegen etwas anderem ausgerückt (oder bergen jemanden)
 * und brauchen jetzt doch den Rettungsdienst – einen RTW oder einen Notarzt.
 */
function lagebild42(org: string, mittel: string, adresse: string, rnd: () => number): string {
  const schwer = mittel === "na";
  const lagen: Record<string, [string[], string[]]> = {
    feuerwehr: [
      [
        "Wir sind wegen einer Türöffnung vor Ort, in der Wohnung liegt eine ältere Frau am Boden, sie ist wach, die Hüfte tut ihr weh",
        "wir sind wegen eines Kellerbrands ausgerückt, ein Bewohner hat Rauch eingeatmet und hustet, sonst geht es ihm gut",
        "wir räumen nach dem Sturm auf, ein Anrainer ist dabei von der Leiter gefallen, der Unterarm ist verletzt",
        "wir bergen ein Fahrzeug nach einem Blechschaden, der Lenker klagt jetzt doch über Nackenschmerzen",
      ],
      [
        "Wir sind wegen einer Türöffnung vor Ort, der Mann in der Wohnung reagiert nicht, er atmet aber",
        "wir haben bei einem Wohnungsbrand eine Person bewusstlos aus der Wohnung gerettet",
        "wir sind zu einem technischen Einsatz gerufen worden, ein Arbeiter ist unter eine Maschine geraten und schwer verletzt",
        "wir bergen ein Fahrzeug, der Lenker ist plötzlich zusammengebrochen und reagiert kaum",
      ],
    ],
    berg: [
      ["Wir bringen einen Wanderer mit einer Knöchelverletzung zur Forststraße, er kann nicht mehr gehen", "ein Mountainbiker ist gestürzt, das Handgelenk ist verletzt, wir bringen ihn ins Tal"],
      ["ein Wanderer ist ca. 20 Meter abgestürzt, er ist ansprechbar, hat starke Schmerzen", "ein Kletterer ist abgestürzt, das Bewusstsein ist getrübt", "ein Paragleiter ist abgestürzt, Verdacht auf Rückenverletzung"],
    ],
    wasser: [
      ["ein Badegast hat sich am Fuß tief geschnitten", "wir haben ein Kind aus dem Wasser geholt, es ist wach, hat Wasser geschluckt"],
      ["wir haben eine Person aus dem Wasser gezogen, bewusstlos, wir reanimieren", "Badeunfall nach einem Kopfsprung, er kann die Beine nicht bewegen"],
    ],
  };
  const [leicht, ernst] = lagen[org] ?? lagen.feuerwehr;
  const lage = pick(schwer ? ernst : leicht, rnd);
  return `Einsatzort: ${adresse}. Lage: ${lage.charAt(0).toUpperCase()}${lage.slice(1)}. Wir brauchen ${schwer ? "einen Notarzt" : "einen RTW"}.`;
}

// ------------------------------------------------------------------ Anweisung für das Sprachmodell

const EMOTION_TEXT: Record<Emotion, string> = {
  ruhig: "Du bist ruhig und sachlich. Du drängst nicht („Sie müssen sofort kommen“ sagst du nicht) – es ist für dich kein Drama.",
  gefasst: "Du bist besorgt, aber gefasst und kooperativ. Du antwortest ordentlich, ohne zu drängen.",
  aufgeregt:
    "Du bist aufgeregt – das hört man: kurze Sätze, du setzt manchmal neu an („Er … also, er liegt da“), ab und zu ein „Bitte beeilen Sie sich“ oder „Oh Gott“. Klare Anweisungen der Leitstelle beruhigen dich ein bisschen.",
  panisch:
    "Du bist in Panik – das hört man in JEDER Antwort: ganz kurze, abgehackte Sätze, du fängst Sätze an und brichst ab, oft ein „Bitte, schnell!“ oder „Oh Gott, oh Gott“. Fragen beantwortest du trotzdem, aber kurz und gehetzt. Gibt die Leitstelle klare Anweisungen, wirst du ein bisschen ruhiger und machst mit.",
  sehr_panisch:
    "Du bist in großer Panik: Du schreist fast, redest durcheinander, wiederholst dich („Bitte, bitte, schnell!“) und fällst der Leitstelle ins Wort. Fragen beantwortest du oft erst, wenn sie nochmal gestellt werden, und dann nur in Bruchstücken. Klare, ruhige Anweisungen helfen dir, dich etwas zu fassen.",
  extrem_panisch:
    "Du bist völlig außer dir, hysterisch: Du schreist und weinst, rufst nach der Person („Papa! Papa, sag was!“), verstehst Fragen zuerst kaum und antwortest nur bruchstückhaft oder gar nicht passend. Erst wenn die Leitstelle dich bestimmt beruhigt („Hören Sie mir zu!“, „Atmen Sie einmal durch“), wirst du Schritt für Schritt ansprechbarer und beantwortest einfache Fragen.",
};

/** Besondere Arten der Stimmung – wie du redest */
const ART_TEXT: Record<StimmungArt, string> = {
  weinend: "Du weinst: Man hört dich schluchzen, die Stimme bricht immer wieder, manchmal musst du kurz unterbrechen. Du antwortest trotzdem, so gut es geht.",
  geschockt: "Du stehst unter Schock: Du redest leise, langsam und monoton, fast teilnahmslos, und brauchst einen Moment, bis du antwortest. Manchmal sagst du einen Satz zweimal („Er liegt da … er liegt einfach da“). Du wirkst ruhiger, als die Lage ist.",
  wuetend: "Du bist wütend und gereizt: Du schimpfst über die Wartezeit und die vielen Fragen („Was soll die Fragerei, schicken Sie endlich wen!“), antwortest aber am Ende doch. Wenn die Leitstelle erklärt, dass die Rettung schon unterwegs ist, wirst du etwas zugänglicher.",
  ungeduldig: "Du bist ungeduldig und genervt: kurze Antworten, ab und zu „Ja, ja“ oder „Schicken Sie einfach wen“. Lange Fragereien magst du nicht, du antwortest aber.",
  beschaemt: "Dir ist die Sache peinlich: Bei heiklen Fragen (Alkohol, Drogen, wie es passiert ist) weichst du aus, druckst herum oder sagst es erst beim zweiten Nachfragen. Alles andere beantwortest du normal.",
  betrunken: "Du hast selbst getrunken: Du redest etwas verwaschen, langsam, verlierst manchmal den Faden und musst nachdenken. Einfache Fragen beantwortest du, bei Details bist du unsicher.",
  verwirrt: "Du bist selbst etwas verwirrt: Du verstehst Fragen manchmal falsch, fragst nach oder erzählst etwas anderes. Die Adresse und das Wichtigste weißt du, brauchst aber Zeit.",
  dramatisch: "Du übertreibst stark: Für dich ist es ein riesiges Drama („Es ist ganz furchtbar!“, „Er stirbt!“), obwohl die Fakten harmlos sind. Auf genaue Fragen antwortest du aber richtig nach der Fallakte.",
};

/** Stimmung als Text für die KI (Stufe und ggf. besondere Art) */
export function stimmungText(x: { emotion: string; stimmungArt?: StimmungArt }): string {
  const stufe = EMOTION_TEXT[x.emotion as Emotion] ?? EMOTION_TEXT.gefasst;
  return x.stimmungArt ? `${stufe}\n${ART_TEXT[x.stimmungArt]}` : stufe;
}

/** Nur für Sprachmodelle mit eigener Stimme (Gemini): wie die Stimme klingen soll */
export function stimmKlang(x: { emotion: string; stimmungArt?: StimmungArt }): string {
  const st = panikStufe(x.emotion);
  const klang = [
    "ruhige, gleichmäßige Stimme, normales Tempo",
    "besorgte, aber feste Stimme, normales Tempo",
    "etwas höhere, schnellere Stimme, man hört die Aufregung",
    "hohe, gehetzte Stimme, schnell, außer Atem, Sätze brechen ab",
    "sehr laut und schnell, fast schreiend, keuchend, überschlägt sich",
    "schreiend und weinend, hysterisch, hektisches Atmen, Schluchzen zwischen den Wörtern",
  ][st];
  const art: Partial<Record<StimmungArt, string>> = {
    weinend: "hörbares Schluchzen, brüchige, zitternde Stimme",
    geschockt: "leise, langsam, monoton, fast tonlos, lange Pausen",
    wuetend: "laut, gereizt, harte Betonung",
    ungeduldig: "schnell, kurz angebunden, genervter Ton",
    beschaemt: "zögerlich, leiser bei heiklen Themen",
    betrunken: "verwaschen, langsam, leicht lallend",
    verwirrt: "langsam, unsicher, suchend",
    dramatisch: "theatralisch, laut, übertrieben aufgeregt",
  };
  return `SO KLINGT DEINE STIMME (Sprechweise, nicht vorlesen): ${x.stimmungArt ? `${art[x.stimmungArt]}; ` : ""}${klang}. Bleib die ganze Zeit in dieser Stimme, bis sich deine Stimmung ändert.`;
}

/** Altersgruppe einer Stimme (für die Wahl der Gemini-Stimme) */
export type AltersGruppe = "jung" | "mittel" | "alt";
export function altersGruppe(jahre: number): AltersGruppe {
  return jahre < 32 ? "jung" : jahre < 62 ? "mittel" : "alt";
}
function alterText(n: number): string {
  const um = Math.round(n / 5) * 5;
  return n < 18 ? "jugendlich (um 16)" : n < 32 ? `jung (um ${um})` : n < 62 ? `mittleres Alter (um ${um})` : n < 80 ? `älter (um ${um})` : "alt (über 80), etwas brüchig";
}

/**
 * Beta 83: Wie alt ist die Person am Telefon? Fest pro Anrufer (aus Einsatz und Name), passend zur Rolle:
 * Eltern eines Kindes jung, Tochter/Sohn eines alten Patienten mittel, Partner etwa so alt wie der Patient …
 */
export function anruferAlter(x: { name: string; typ?: string; selbst?: boolean; alter?: number }, id: string, patientAlter?: number | null): number {
  if (typeof x.alter === "number") return x.alter;
  const pa = typeof patientAlter === "number" && patientAlter > 0 ? patientAlter : undefined;
  if (x.selbst && pa) return pa;
  let h = 2166136261;
  const t = `alter|${id}|${x.name}`;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  const zw = (a: number, b: number) => a + (h % (b - a + 1));
  const klemm = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
  switch (x.typ) {
    case "eltern":
      return klemm((pa ?? 6) + zw(22, 36), 19, 62);
    case "kind":
      return klemm((pa ?? 80) - zw(24, 34), 22, 70);
    case "partner":
      return klemm((pa ?? 60) + zw(-6, 6), 18, 92);
    case "lehrer":
    case "trainer":
      return zw(24, 60);
    case "pflege":
    case "ordi":
    case "arzt":
    case "kollege":
    case "verkauf":
    case "wirt":
    case "bademeister":
    case "bergrettung":
    case "pistenrettung":
    case "hotline":
      return zw(23, 61);
    case "nachbar":
      return zw(30, 82);
    case "fern":
      return klemm((pa ?? 75) - zw(22, 32), 25, 65);
    default:
      return zw(18, 78);
  }
}

/**
 * Nur für Gemini: wie die Stimme dieses Anrufers grundsätzlich klingt (fest pro Anrufer) –
 * Alter, Tonlage, Klangfarbe, Grundtempo und Färbung. Damit klingen auch Anrufer mit derselben Grundstimme verschieden.
 */
export function stimmBild(x: { name: string; geschlecht: "m" | "w"; sprache: string; herkunft?: string; typ?: string; art?: string; selbst?: boolean; alter?: number }, id: string, patientAlter?: number): string {
  let h = 2166136261;
  const t = `${id}|${x.name}`;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619) >>> 0;
  const w = (n: number) => {
    const r = h % n;
    h = Math.imul(h ^ (h >>> 13), 2246822507) >>> 0;
    return r;
  };
  w(6);
  // Beta 83: Alter fest pro Anrufer – dieselbe Zahl wählt auch die Gemini-Stimme (jung/mittel/alt)
  const alter = alterText(anruferAlter(x, id, patientAlter));
  const lage = ["eher tiefe", "mittlere", "mittlere", "eher hohe"][w(4)];
  const farbe = ["warme", "raue", "heisere", "helle", "kräftige", "weiche", "leicht nasale", "dünne", "rauchige", "klare"][w(10)];
  const tempo = ["bedächtig, etwas langsamer", "normales Tempo", "normales Tempo", "flott, etwas schneller"][w(4)];
  const standard = ["leichte österreichische Färbung", "fast Hochdeutsch, leicht österreichisch", "österreichische Umgangssprache"];
  const faerbung =
    x.sprache === "gebrochen"
      ? `deutlicher Akzent${x.herkunft ? ` (Herkunft ${x.herkunft})` : ""}`
      : x.sprache === "dialekt"
        ? ["deutlicher niederösterreichischer Dialekt", "Wiener Färbung", "breiter ländlicher Dialekt"][w(3)]
        : standard[w(3)];
  const noe = x.sprache === "hochdeutsch" && redetNoe(x, w(100));
  return `DEINE STIMME (immer gleich, nicht vorlesen): ${x.geschlecht === "w" ? "Frau" : "Mann"}, ${alter}; ${lage} Stimmlage, ${farbe} Stimme; ${tempo}; ${noe ? "leichte niederösterreichische Färbung" : faerbung}. Die Stimmung (unten) kommt dazu.${noe ? `\n${NOE_TEXT}` : ""}`;
}

/**
 * Beta 86 (Paul): NÖ-Färbung nicht bei jedem – private Anrufer meist (65 %), Profis und Einrichtungen
 * (Pflege, Arzt, Ordination, Polizei, andere Leitstelle …) eher Hochdeutsch (30 %). wurf = 0–99, fest pro Anrufer.
 */
export function redetNoe(x: { typ?: string; art?: string }, wurf: number): boolean {
  if (!NOE_FAERBUNG) return false;
  const profi = ["pflege", "arzt", "ordi", "bergrettung", "pistenrettung", "hotline"].includes(x.typ ?? "") || ["einrichtung", "polizei", "leitstelle"].includes(x.art ?? "");
  return wurf < (profi ? 30 : 65);
}

/**
 * Stimmung passend zum Fall festlegen (fest nach Fall und Anrufer, mit leichter Schwankung):
 * Angehörige bei Lebensgefahr oft sehr/extrem panisch, Verursacher und Passanten geschockt, Peinliches beschämt …
 */
export function stimmungZumFall(x: Anrufer, f: { thema: string; texte: string; sichtung?: string; alter: number; schlimm: boolean }, rnd: () => number = Math.random): void {
  if ((x.art ?? "privat") !== "privat") return;
  const profi = x.persona?.wissen === "profi" || x.typ === "pflege" || x.typ === "arzt";
  if (profi) {
    if (rnd() < 0.08) x.stimmungArt = "ungeduldig";
    return;
  }
  const t = f.texte.toLowerCase();
  const nahe = ["partner", "eltern", "kind", "fern"].includes(x.typ ?? "");
  const fremd = ["passant", "lenker", "verkauf", "wirt", "bademeister", "begleiter"].includes(x.typ ?? "");
  const hoch = (min: Emotion) => {
    if (panikStufe(x.emotion) < panikStufe(min)) x.emotion = min;
  };
  // Reanimation, Ersticken: Angehörige außer sich
  if (/stillstand|ersticken/.test(f.thema) && nahe && !x.selbst) x.emotion = gewichtet([["extrem_panisch", 4], ["sehr_panisch", 4], ["panisch", 2]], rnd);
  const tot = /\b(tot|verstorben|leblos seit|ganz kalt und steif|steif und kalt)\b/.test(t);
  const verursacht = /\bdu hast\b[^.]*\b(angefahren|übersehen|umgestoßen|gestoßen|fallen lassen)/.test(t);
  const rausch = /alkohol|getrunken|betrunken|sekt|vierterl|bier\b|schnaps|drogen|gekifft|joint|tabletten (geschluckt|genommen)/.test(t);
  let art: StimmungArt | undefined;
  if (/unangenehm|peinlich|schämt|schämst/.test(t)) art = "beschaemt";
  else if (tot && !x.selbst) art = rnd() < 0.6 ? "weinend" : "geschockt";
  else if (verursacht) art = rnd() < 0.55 ? "geschockt" : rnd() < 0.5 ? "weinend" : undefined;
  else if (rausch && nahe && rnd() < 0.4) art = "beschaemt";
  else if (rausch && x.typ === "begleiter" && rnd() < 0.3) art = "betrunken";
  else if (f.schlimm && nahe && !x.selbst && rnd() < 0.25) art = "weinend";
  else if ((f.schlimm || /verkehrsunfall|gewalt|stich_schuss|eingeklemmt|strom/.test(f.thema)) && fremd && rnd() < 0.35) art = "geschockt";
  else if (f.sichtung === "gruen" && nahe && !x.selbst) {
    const r = rnd();
    art = r < 0.15 ? "dramatisch" : r < 0.27 ? "ungeduldig" : r < 0.32 ? "wuetend" : undefined;
  } else if (f.sichtung === "gruen" && x.selbst && f.alter >= 80 && rnd() < 0.12) art = "verwirrt";
  else if (!f.schlimm && rnd() < 0.05) art = "ungeduldig";
  if (art) x.stimmungArt = art;
  // passende Stufe zur Art
  if (art === "geschockt") x.emotion = gewichtet([["gefasst", 3], ["aufgeregt", 1]], rnd);
  if (art === "dramatisch") hoch(rnd() < 0.5 ? "panisch" : "aufgeregt");
  if (art === "wuetend" || art === "ungeduldig") x.emotion = panikStufe(x.emotion) > 2 ? "aufgeregt" : x.emotion;
  if (art === "weinend") hoch("aufgeregt");
}

/**
 * Beta 83: leichte niederösterreichische Färbung (nur Gemini, nur über die Wortwahl, gleicher Text wie im
 * Probehör-Blatt tools/stimmen/probehoeren.html). Beta 86: Paul hat probegehört – an, aber nicht bei jedem (redetNoe).
 */
export const NOE_FAERBUNG = true;
export const NOE_TEXT =
  "SPRACHE (gilt statt der Regel „kein Dialekt“): Du redest wie ein Mensch aus Niederösterreich – Umgangssprache mit leichter Färbung, kein starker Dialekt, jeder versteht dich. Ab und zu „ned“ statt „nicht“, „is“ statt „ist“, „a bissl“, „glei“, „jo“ und „na“, „daham“, „gell“. Adresse, Namen und Zahlen sagst du klar und deutlich.";

function sprachText(x: Anrufer): string {
  // Dialekt und gebrochenes Deutsch gibt es nicht mehr (auch ältere Spielstände sprechen Hochdeutsch)
  void x;
  return "Du sprichst normales Hochdeutsch (österreichisch, aber kein Dialekt): keine Wörter wie „i“, „net“, „is“, „nix“, „jo“. Österreichische Alltagswörter wie „Grüß Gott“, „Stiege“, „Kassa“, „Spital“ sind in Ordnung.";
}

export interface AnrufKontext {
  schema: Schema;
  anrufer: Anrufer;
  kapitel: string;
  wahrheit: Antworten;
  /** Bezeichnung des wahren Codes (nur als Hintergrund, nie aussprechen) */
  lage: string;
  /** Adresse, wie der Anrufer sie nennt (kann falsch sein) */
  adresse: string;
  patientAlter: number | null;
  /** wie oft schon angerufen wurde (Rückruf nach verpasstem Anruf) */
  versuche: number;
  rueckrufDurchLeitstelle: boolean;
  /** bei diesem Rückruf: Man hat vorher schon miteinander geredet (nicht nur einen Anruf versäumt) */
  schonGesprochen?: boolean;
  /** Rückruf, weil die Besatzung nicht hinfindet: „falsch“ = der Anrufer hat sich vertan (man muss orten), „richtig“ = seine Adresse stimmt */
  adresseGeprueft?: "falsch" | "richtig";
  /** Anrufer weiß nicht genau, wo er ist (Ortung nötig) */
  ortUnbekannt: boolean;
  /** was sich im Gespräch schon verändert hat (Verlauf, vom Anrufer gemeldet) */
  verlauf?: string[];
  /** was der Anrufer auf Anweisung schon macht */
  massnahmen?: string[];
  /** schon gegebene Anleitungen und verbrauchte einmalige Abweichungen */
  anleitungGesagt?: string[];
  /** Fallgeschichte (Hergang, Patient, Umgebung …), falls vorhanden */
  szenario?: Szenario;
}

/** Bewusstsein und Atmung in Laiensprache (so beschreibt es ein Anrufer) */
const LAIE: Record<string, Record<string, string>> = {
  bw: {
    ja: "{ist wach und reagiert, wenn man mit {ihm} redet|ist wach und gibt Antwort|schaut einen an und redet|ist munter und antwortet}",
    getruebt: "{ist benommen, redet verwirrt oder undeutlich, reagiert nur langsam|ist ganz benommen und redet durcheinander|reagiert nur langsam und redet wirr}",
    nein: "{reagiert überhaupt nicht, auch nicht auf Rütteln oder lautes Ansprechen|rührt sich nicht, auch nicht, wenn man {ihn} schüttelt|reagiert auf gar nichts}",
    unbekannt: "das kannst du nicht sagen – du siehst nicht, wie es {ihm} gerade geht",
  },
  at: {
    normal: "{atmet ganz normal|atmet ruhig und normal|atmet normal, ohne Probleme}",
    abnorm: "{schnauft ganz schwer|ringt nach Luft|kriegt ganz schlecht Luft|atmet ganz schnell und mühsam}",
    agonal: "{macht nur ganz selten so komische schnappende Atemzüge|schnappt nur ab und zu so komisch nach Luft|röchelt nur ganz selten}",
    keine: "atmet nicht",
    unbekannt: "das kannst du nicht sagen – du siehst bzw. hörst es nicht",
  },
};

/** Atmung, wenn der Patient selbst anruft (LAIE beschreibt ihn von außen) */
const ICH_ATMUNG: Record<string, { ki: string; satz: string }> = {
  normal: { ki: "du kriegst normal Luft", satz: "Ich krieg normal Luft, das Atmen geht ohne Probleme." },
  abnorm: { ki: "du kriegst ganz schlecht Luft und musst schnaufen", satz: "Ich krieg ganz schlecht Luft." },
};

/** Kleinkinder reden nicht: dafür eigene Worte */
const LAIE_KLEIN: Record<string, Record<string, string>> = {
  bw: { ja: "{ist wach und schaut einen an|ist munter und weint|ist wach und reagiert, wenn man {ihn} anspricht}" },
};

/** Alltagswort für eine Antwort – passend zum Alter des Patienten */
function laieWort(k: AnrufKontext, id: string, wert: string): string | undefined {
  const alter = Number(k.szenario?.patient.alter ?? k.wahrheit.alter ?? 99);
  return (alter < 4 ? LAIE_KLEIN[id]?.[wert] : undefined) ?? LAIE[id]?.[wert];
}

/** Wahrheit zu einer Frage in Worten (für die KI) */
/** Wissensstufe des Anrufers zu einer Frage: sicher (Standard), nur ungefähr oder gar nicht */
export function wissenStufe(k: AnrufKontext, id: string): "sicher" | "ungefaehr" | "unbekannt" {
  const w = k.szenario?.wissen;
  if (!w || k.anrufer.selbst) return "sicher";
  // Merkmal-IDs des Falls → Fragen-IDs des geladenen Schemas
  const imSchema = (l: string[]) => l.includes(id) || id in merkmaleInSchema(k.schema, Object.fromEntries(l.map((m) => [m, "x"])));
  if (imSchema(w.unbekannt)) return "unbekannt";
  if (imSchema(w.ungefaehr)) return "ungefaehr";
  return "sicher";
}

export function wahrheitText(k: AnrufKontext, f: Frage): string | null {
  const stufe = wissenStufe(k, f.id);
  if (stufe === "unbekannt") return "das weißt du nicht";
  const t = wahrheitTextSicher(k, f);
  return t && stufe === "ungefaehr" && t !== "das weißt du nicht" ? `${t} – da bist du dir aber nicht sicher (sag „ich glaub“ bzw. „wahrscheinlich“)` : t;
}

function wahrheitTextSicher(k: AnrufKontext, f: Frage): string | null {
  const wert = k.wahrheit[f.id];
  if (wert === undefined || wert === null) return null;
  const p = k.anrufer.persona;
  const w = patientW(k);
  if (p && !k.anrufer.selbst) {
    if (f.id === "alter") return `${p.alterGesagt}${p.wissen === "fremd" || p.wissen === "bekannt" ? " – genauer weißt du es nicht" : ""}`;
    if (VORGESCHICHTE.has(f.id) && p.kenntVorgeschichte !== "ja") {
      const ehrlich = antwortLabel(f, wert);
      return p.wissen === "fremd"
        ? k.wahrheit.bw === "ja"
          ? `das weißt du nicht, du kennst ${w ? "sie" : "ihn"} nicht – du kannst ${w ? "sie" : "ihn"} kurz fragen, dann sagt ${w ? "sie" : "er"}: ${ehrlich}`
          : `das weißt du nicht, du kennst ${w ? "sie" : "ihn"} nicht`
        : p.kenntVorgeschichte === "teilweise" && /^(Ja|ja)/.test(ehrlich)
          ? `${ehrlich} (soweit du weißt)`
          : "das weißt du nicht genau";
    }
  }
  if (f.id === "geschlecht" && (wert === "m" || wert === "w")) {
    const alter = k.szenario?.patient.alter ?? 99;
    if (k.anrufer.selbst) return wert === "w" ? "du bist weiblich" : "du bist männlich";
    return wert === "w" ? (alter < 14 ? "ein Mädchen" : alter < 18 ? "ein junges Mädchen" : "eine Frau") : alter < 14 ? "ein Bub" : alter < 18 ? "ein Bursch" : "ein Mann";
  }
  if (LAIE[f.id]?.[String(wert)]) {
    const t = fuellen(laieWort(k, f.id, String(wert))!, { w, bezug: "", ort: "", name: "" }, Math.random);
    if (k.anrufer.selbst && f.id === "bw") return "du bist wach, aber dir geht es nicht gut";
    return (k.anrufer.selbst && f.id === "at" && ICH_ATMUNG[String(wert)]?.ki) || t;
  }
  // „weiß nicht“ als Antwort: so sagt es der Anrufer, nicht als Etikett
  if (wert === "unbekannt") return "das weißt du nicht";
  // Kategorie-Fragen (Region, Fläche, Höhe, Blutung): konkret, einordnen muss die Leitstelle (Beta 60)
  if (KONKRET_FRAGEN.has(f.id)) {
    const t = konkretSagen(f, String(wert), zusammenhang(k));
    if (t) return t.ki;
  }
  // Alltagssatz statt Etikett („muss liegend transportiert werden“ statt „Liegend“)
  const satz = faktSaetze({ [f.id]: wert }, w)[0];
  if (satz) return satz;
  const label = antwortLabel(f, wert);
  if (label === "–") return null;
  return label === "Unbekannt" || label === "unbekannt" ? "das weißt du nicht" : label;
}

/** Fallgeschichte und fester Schlüssel für konkrete Angaben (Körperstelle, Höhe …) */
function zusammenhang(k: AnrufKontext): Zusammenhang {
  const sz = k.szenario;
  const text = sz ? [sz.hergang, ...(sz.geschehen ?? []), ...sz.details].join(" ") : "";
  return { text, hergang: sz ? `${sz.hergang} ${sz.hergangIch ?? ""}` : undefined, schluessel: `${k.adresse}|${k.lage}|${sz?.patient.name ?? ""}|${k.kapitel}`, w: patientW(k), selbst: k.anrufer.selbst };
}

/** Fragen zur Vorgeschichte – weiß nur, wer den Patienten gut kennt */
const VORGESCHICHTE = new Set(["diabetiker", "epilepsie", "herz_vg", "herzleiden", "blutverduenner", "vg_schlaganfall", "vg_tia", "psych_vorerkrankung", "aneurysma", "bluter", "lungenerkrankung", "sonderdiagnose", "kokain", "drogen_12h", "drogen_welche"]);

/** Ist der Patient eine Frau? */
export function patientW(k: AnrufKontext): boolean {
  return k.szenario ? k.szenario.patient.geschlecht === "w" : k.wahrheit.geschlecht === "w";
}

/** Fakten: jede Schemafrage mit der wahren Antwort (nur auf Nachfrage verraten) */
function faktenText(k: AnrufKontext): string {
  const idx = frageIndex(k.schema, k.kapitel);
  const zeilen: string[] = [];
  for (const id of Object.keys(k.wahrheit)) {
    const f: Frage | undefined = idx.get(id);
    if (!f || f.typ === "text" || f.typ === "kapitelwahl" || id === "anrufer") continue;
    const t = wahrheitText(k, f);
    if (t) zeilen.push(`- ${frageMitPronomen(f.text, patientW(k))} → ${t}`);
  }
  return zeilen.join("\n");
}

/** Was ein Laie über die Hauptbeschwerde sagt (je Kapitel) */
const KAPITEL_LAIE: Record<string, string> = {
  bauch: "hat starke Bauchschmerzen",
  allergie: "hat eine allergische Reaktion, Ausschlag und Schwellung",
  tierbiss: "ist von einem Tier gebissen worden",
  gewalt: "ist angegriffen worden",
  ruecken: "hat starke Rückenschmerzen",
  atemnot: "kriegt ganz schlecht Luft",
  brand: "hat sich verbrannt",
  gefahrstoff: "hat irgendwas eingeatmet, Rauch oder Gas",
  stillstand: "rührt sich nicht mehr",
  brustschmerz: "hat starke Schmerzen in der Brust",
  ersticken: "hat sich verschluckt",
  krampf: "hat einen Krampfanfall gehabt",
  zucker: "ist ganz komisch, mit dem Zucker stimmt wahrscheinlich was nicht",
  wasser: "war im Wasser, wir haben ihn rausgeholt",
  strom: "hat einen Stromschlag bekommen",
  auge: "hat was mit dem Auge",
  sturz: "ist gestürzt",
  kopfschmerz: "hat ganz starke Kopfschmerzen",
  herz: "hat Herzrasen bzw. Probleme mit dem Herz",
  hitze_kaelte: "war zu lange in der Hitze oder Kälte und ist ganz schwach",
  blutung: "blutet stark",
  eingeklemmt: "ist eingeklemmt",
  vergiftung: "hat Tabletten oder etwas anderes geschluckt",
  schwangerschaft: "ist schwanger und es geht ihr nicht gut",
  psych: "ist psychisch völlig durch den Wind",
  krank: "fühlt sich krank und schwach",
  stich_schuss: "ist verletzt worden, mit einem Messer oder ähnlichem",
  schlaganfall: "ist auf einmal ganz komisch, ich glaub, das ist ein Schlaganfall",
  verkehrsunfall: "ist in einen Unfall verwickelt",
  verletzung: "hat sich verletzt",
  bewusstlos: "ist umgekippt",
  unklar: "da stimmt was nicht, ich weiß nicht genau was",
  infekt: "hat hohes Fieber und Husten",
  alpin: "hat sich am Berg verletzt",
};

/** Wie der Anrufer den Patienten nennt */
function bezug(k: AnrufKontext): string {
  if (k.szenario) return bezugFuer(k.anrufer.rolle, k.anrufer.selbst, k.szenario.patient.geschlecht === "w", k.szenario.patient.alter);
  return bezugVon(k.anrufer, k.wahrheit.geschlecht === "w");
}

function bezugVon(x: Anrufer, w: boolean): string {
  const r = x.rolle.toLowerCase();
  if (x.selbst) return "ich";
  if (/ehemann|ehefrau|lebensgef/.test(r)) return w ? "meine Frau" : "mein Mann";
  if (/^mutter|^vater/.test(r)) return w ? "meine Tochter" : "mein Sohn";
  if (/tochter|sohn/.test(r)) return w ? "meine Mutter" : "mein Vater";
  if (/\bpflege/.test(r)) return w ? "eine Bewohnerin" : "ein Bewohner";
  if (/arzt|ärzt/.test(r)) return w ? "eine Patientin" : "ein Patient";
  if (/lehrer/.test(r)) return w ? "eine Schülerin" : "ein Schüler";
  if (/kolleg/.test(r)) return w ? "eine Kollegin" : "ein Kollege";
  return w ? "eine Frau" : "ein Mann";
}

/** Vom Programm geschriebene Kernaussage auf „Was ist passiert?“ (passt immer zu den Fakten) */
export function schilderung(k: AnrufKontext): string {
  if (k.szenario && (!k.anrufer.art || ["privat", "einrichtung", "polizei", "ecall", "rufhilfe"].includes(k.anrufer.art))) {
    const t = k.anrufer.selbst && k.szenario.hergangIch ? k.szenario.hergangIch : k.szenario.hergang;
    // die ersten ein, zwei Sätze – so erzählt man es am Telefon
    const saetze = t.match(/[^.!?…]+[.!?…]+/g) ?? [t];
    return saetze.slice(0, 2).map((x) => x.trim()).join(" ");
  }
  const wer = bezug(k);
  let was = KAPITEL_LAIE[thema(k.kapitel)] ?? "fühlt sich gar nicht gut";
  if (ist(k.kapitel, "anforderung_arzt")) {
    const g: Record<string, string> = { transport: "muss ins Krankenhaus, ist aber stabil", na: "braucht einen Notarzt", nah: "braucht den Hubschrauber", reanimiert: "ist gerade wiederbelebt worden", bewusstsein: "ist akut eingetrübt", atmung: "atmet akut schlecht", blutung: "blutet stark", herz: "hat Herzbeschwerden" };
    was = g[String(k.wahrheit.grund ?? "")] ?? "muss ins Krankenhaus";
  }
  if (ist(k.kapitel, "ecall")) {
    const v: Record<string, string> = { keine: "Wir hatten einen Unfall, aber ich glaub, es ist keiner verletzt.", leicht: "Wir hatten einen Unfall, es tut nur ein bissl weh.", eine: "Wir hatten einen Unfall, und eine Person ist verletzt.", mehrere_1: "Wir hatten einen Unfall, zwei von uns sind verletzt.", mehrere_n: "Wir hatten einen schweren Unfall, mehrere sind verletzt.", unbekannt: "Wir hatten einen Unfall, ich weiß nicht, wie's den anderen geht." };
    return v[String(k.wahrheit.verletzte ?? "unbekannt")] ?? v.unbekannt;
  }
  if (k.anrufer.art === "leitstelle") return k.anrufer.meldung ?? "";
  if (ist(k.kapitel, "anforderung_polizei")) {
    const p = String(k.wahrheit.problem ?? "");
    const pt: Record<string, string> = { brust: "hat Brustschmerzen", geburt: "bekommt gerade ein Kind", krampf: "hat einen Krampfanfall gehabt", schlaganfall: "hat Anzeichen für einen Schlaganfall", psych: "ist in einem psychischen Ausnahmezustand", lebensbedrohlich: "ist schwer krank", gering: "hat leichte Beschwerden" };
    was = pt[p] ?? "hat ein medizinisches Problem";
  }
  if (wer === "ich")
    was = was
      .replace(/\bes geht ihr nicht gut\b/g, "mir geht's nicht gut")
      .replace(/\bhat\b/g, "hab")
      .replace(/\bist\b/g, "bin")
      .replace(/\bkriegt\b/g, "krieg")
      .replace(/\bfühlt\b/g, "fühl")
      .replace(/\bblutet\b/g, "blute")
      .replace(/\bsich\b/g, "mich")
      .replace(/\bwar\b/g, "war");
  const zusatz: string[] = [];
  if (k.wahrheit.bw === "nein") zusatz.push("reagiert nicht");
  else if (k.wahrheit.bw === "getruebt") zusatz.push("ist ganz benommen");
  if (k.wahrheit.at === "keine") zusatz.push("atmet nicht");
  else if (k.wahrheit.at === "agonal") zusatz.push("schnappt nur ganz selten nach Luft");
  else if (k.wahrheit.at === "abnorm" && !ist(k.kapitel, "atemnot")) zusatz.push("schnauft ganz schwer");
  const satz = `${wer === "ich" ? "Ich" : wer.charAt(0).toUpperCase() + wer.slice(1)} ${was}${zusatz.length && wer !== "ich" ? `, ${zusatz.join(" und ")}` : ""}.`;
  return k.anrufer.art === "polizei" ? `Die Streife meldet: ${satz.charAt(0).toLowerCase()}${satz.slice(1)}` : satz;
}

/** Fester Zustand in einem Satz (wird jeder Frage angehängt, damit die KI nicht abdriftet) */
function zustand(k: AnrufKontext): string {
  const t: string[] = [];
  if (k.wahrheit.bw === "ja" && k.wahrheit.verwirrt === "ja") t.push("ist wach und redet, aber durcheinander");
  else if (typeof k.wahrheit.bw === "string" && LAIE.bw[k.wahrheit.bw]) t.push(laieWort(k, "bw", k.wahrheit.bw)!);
  if (typeof k.wahrheit.at === "string" && LAIE.at[k.wahrheit.at]) t.push(LAIE.at[k.wahrheit.at]);
  const w = patientW(k);
  return t.length ? fuellen(`${k.anrufer.selbst ? "Zustand:" : w ? "Sie" : "Er"} ${t.join(" und ")} – daran ändert sich während des ganzen Gesprächs nichts.`, { w, bezug: "", ort: "", name: "" }, Math.random) : "";
}

/** Bekannte Antworten in Sätzen (Alltagssprache, wo möglich) */
function antwortSaetze(k: AnrufKontext): string {
  const w = patientW(k);
  const wer = k.anrufer.selbst ? "Du" : w ? "Sie" : "Er";
  const p = k.anrufer.persona;
  const fuell = (t: string) => fuellen(t, { w, bezug: "", ort: "", name: "" }, Math.random);
  const idx = frageIndex(k.schema, k.kapitel);
  const zeilen: string[] = [];
  const nurFakt: Antworten = {};
  for (const [id, wert] of Object.entries(k.wahrheit)) {
    if (["anrufer", "schilderung", "ort_adresse", "ort_zusatz", "rueckrufnummer", "kapitel"].includes(id)) continue;
    // Wissensstufen des Falls: weiß der Anrufer das nur ungefähr oder gar nicht?
    const stufe = wissenStufe(k, id);
    if (stufe !== "sicher") {
      const fr = idx.get(id);
      const frageText = fr ? `„${frageMitPronomen(fr.text, w)}“` : id;
      if (stufe === "unbekannt") zeilen.push(`- ${frageText}: das weißt du NICHT – sag ehrlich, dass du es nicht weißt`);
      else {
        const t = faktSaetze({ [id]: wert }, w)[0] ?? (fr ? wahrheitTextSicher(k, fr) : null);
        if (t) zeilen.push(`- Nur ungefähr, du bist dir nicht sicher (sag „ich glaub“, „wahrscheinlich“): ${t}`);
      }
      continue;
    }
    // nach einer Veränderung im Gespräch: Antworten zum alten Zustand (Atemweg, Baby, Komplikationen) gelten nicht mehr sicher
    if ((k.verlauf ?? []).length && ["atemweg", "kompl_baby", "komplikationen", "kompl_mutter", "situation", "sprachschw", "verwirrt", "hautfarbe", "kaltschweiss", "ohnmacht"].includes(id)) continue;
    // Fragen, die nur die Polizei beantworten kann
    if (["ubg"].includes(id) && k.anrufer.art !== "polizei") continue;
    // seltene Sonderkrankheiten: „nein“ verwirrt nur („keine Vorerkrankungen“)
    if (id === "sonderdiagnose" && wert === "nein") continue;
    // wer selbst anruft, wird nicht nach dem eigenen Geschlecht gefragt
    if (k.anrufer.selbst && id === "geschlecht") continue;
    // kein bekannter Patient (Lichtsignale, Tier): nur die eigenen Fragen des Kapitels
    if (k.szenario?.ohnePatient && (id in k.szenario.zusatz || ["alter", "geschlecht", "bw", "at", "anzahl_patienten"].includes(id))) continue;
    // aus der Geschichte ergänzte „nein“-Antworten stehen schon in den Vorerkrankungen
    if (k.szenario && id in k.szenario.zusatz && (wert === "nein" || wert === "0") && SELBSTVERSTAENDLICH.has(id)) continue;
    // Schwangerschaft nur bei Frauen im passenden Alter
    if (/schwanger|entbunden/.test(id) && (!w || (k.szenario && (k.szenario.patient.alter < 12 || k.szenario.patient.alter > 55)))) continue;
    const f0 = idx.get(id);
    // mehrere Betroffene: Fragen an die Gruppe („Ist jemand bewusstlos …?“)
    const f = f0 ? frageFuer(f0, k.wahrheit) : f0;
    if (f && f !== f0 && f.text_mehrere && f.optionen) {
      const t = wahrheitText(k, f);
      if (t) zeilen.push(`- Fragt man „${f.text}“, ist die Antwort: ${t}`);
      continue;
    }
    if (id === "bw" && wert === "ja" && k.wahrheit.verwirrt === "ja") {
      zeilen.push(`- ${wer} ist wach und redet, aber durcheinander`);
      continue;
    }
    if (LAIE[id]?.[String(wert)]) {
      const frage = id === "bw" ? `Ob ${wer.toLowerCase()} wach ist und reagiert` : `Wie ${wer.toLowerCase()} atmet`;
      const ich: Record<string, string> = { "bw:ja": "Du bist wach und klar im Kopf", "bw:getruebt": "Du bist benommen und kannst nicht klar denken", "at:normal": "Du kriegst normal Luft", "at:abnorm": "Du kriegst ganz schlecht Luft und musst schnaufen" };
      if (k.anrufer.selbst) {
        const t = ich[`${id}:${wert}`];
        if (t) zeilen.push(`- ${t}`);
        continue;
      }
      zeilen.push(wert === "unbekannt" ? `- ${frage}: ${fuell(laieWort(k, id, String(wert))!)}` : `- ${wer} ${fuell(laieWort(k, id, String(wert))!)}`);
      continue;
    }
    // Vorgeschichte und Alter: was dieser Anrufer davon weiß (siehe DEINE ART)
    if (p && !k.anrufer.selbst && ((VORGESCHICHTE.has(id) && p.kenntVorgeschichte !== "ja") || id === "alter")) continue;
    if (f && KONKRET_FRAGEN.has(id)) {
      const t = konkretSagen(f, String(wert), zusammenhang(k));
      if (t) {
        zeilen.push(`- ${t.ki}`);
        continue;
      }
    }
    if (faktSaetze({ [id]: wert }, w).length) {
      nurFakt[id] = wert;
      continue;
    }
    if (!f || f.typ === "text" || f.typ === "kapitelwahl") continue;
    const t = wahrheitText(k, f);
    if (t) zeilen.push(`- Fragt man „${frageMitPronomen(f.text, w)}“, ist die Antwort: ${t}`);
  }
  // wer gerade nicht wach ist bzw. kaum atmet: „im Kopf klar“, „redet in Sätzen“, „war nie weg“ passen nicht (auch nach einer Verschlechterung)
  const nichtWach = k.wahrheit.bw === "nein" || k.wahrheit.at === "keine" || k.wahrheit.at === "agonal";
  if (nichtWach) for (const id of ["verwirrt", "sprachschw", "ohnmacht"]) delete nurFakt[id];
  // Zeit steht schon unter ZEIT (sonst widersprechen sich „weniger als 4 Stunden“ und „vor einer halben Stunde“); Anzahl nur einmal
  for (const id of ["aelter6h", "seit"]) delete nurFakt[id];
  if (k.wahrheit.anzahl_patienten !== undefined) delete nurFakt.mehrere_verletzte;
  // was im Text steht, gewinnt: verwaschene Sprache, Verwirrtheit, Blut, Farbe
  const text = [...(k.szenario?.geschehen ?? []), ...(k.szenario?.details ?? []), ...(k.verlauf ?? [])].join(" ").toLowerCase();
  if (k.wahrheit.bw === "getruebt" || /verwaschen|kaum versteh|wirr|durcheinander|fragt immer wieder|redet nicht mehr|lallt/.test(text)) {
    if (nurFakt.verwirrt === "nein") delete nurFakt.verwirrt;
    if (nurFakt.sprachschw === "nein") delete nurFakt.sprachschw;
  }
  if (/rot im gesicht|ganz rot|hochrot/.test(text) && nurFakt.hautfarbe === "nein") delete nurFakt.hautfarbe;
  // Kleinkinder: „weiß, wo er ist“, „zum Tragen schwer“, „redet in ganzen Sätzen“ passen nicht
  if (Number(k.szenario?.patient.alter ?? 99) < 4) for (const id of ["verwirrt", "schwer_pat", "sprachschw"]) delete nurFakt[id];
  if (/blut|wunde/.test(text)) {
    if (nurFakt.verletzt === "nein") delete nurFakt.verletzt;
    if (nurFakt.blutung_stark === "nein" && !/blutet (nur )?(ein bisschen|leicht|kaum)/.test(text)) delete nurFakt.blutung_stark;
  }
  // nach einer Veränderung im Gespräch gelten die alten Befunde nicht mehr sicher
  if ((k.verlauf ?? []).length) for (const id of ["verwirrt", "sprachschw", "ohnmacht", "hautfarbe", "kaltschweiss"]) delete nurFakt[id];
  if (k.szenario?.ohneSicht) for (const id of ["verwirrt", "sprachschw", "ohnmacht", "hautfarbe", "kaltschweiss", "verletzt", "blutung_stark", "fehlstellung", "schwer_pat"]) delete nurFakt[id];
  for (const s of faktSaetze(nurFakt, w)) zeilen.push(`- ${s.charAt(0).toUpperCase()}${s.slice(1)}`);
  if (k.szenario && !k.szenario.ohnePatient && (!p || p.kenntVorgeschichte === "ja" || k.anrufer.selbst))
    zeilen.push(`- Alles, was oben nicht als Vorerkrankung oder Medikament steht, ${k.anrufer.selbst ? "hast bzw. nimmst du nicht" : `hat bzw. nimmt ${w ? "sie" : "er"} nicht (soweit du weißt)`}.`);
  return [...new Set(zeilen)].join("\n");
}

/** Beispiele nur für den Ton – bewusst ohne Zustand des Patienten (die KI übernimmt sonst die Beschwerden) */
const BEISPIELE: Record<Emotion, string> = {
  ruhig: "„Moment, ich schau … ja, das stimmt.“ / „Nein, das weiß ich nicht.“",
  gefasst: "„Ja, so ist es. Kommen Sie bald?“ / „Nein, das weiß ich nicht genau.“",
  aufgeregt: "„Ich weiß nicht … bitte beeilen Sie sich!“ / „Ja, ja, ich bin eh da!“",
  panisch: "„Bitte schnell – ich weiß nicht, was ich tun soll!“ / „Ja … okay … ich mach's, ich mach's!“",
  sehr_panisch: "„Bitte, bitte, kommen Sie, schnell, SCHNELL!“ / „Was? … Ja! Ja, er … ich weiß nicht!“",
  extrem_panisch: "„Oh Gott, oh Gott – sag doch was! Sag was!“ / „Ich … was? … ich kann nicht … BITTE!“",
};

/** Ich-/Du-Form für Fakten über den Anrufer selbst („Sie hat Asthma“ → „Du hast Asthma“) */
export function inDuForm(t: string): string {
  const verben: Record<string, string> = { erwartet: "erwartest", spürt: "spürst", traut: "traust", merkt: "merkst", sitzt: "sitzt", steht: "stehst", geht: "gehst", kommt: "kommst", zittert: "zitterst", friert: "frierst", hört: "hörst", sieht: "siehst", schreit: "schreist", weint: "weinst", sagt: "sagst", will: "willst", mag: "magst", braucht: "brauchst", trinkt: "trinkst", darf: "darfst", soll: "sollst", spricht: "sprichst", versteht: "verstehst", lag: "lagst", reagiert: "reagierst", antwortet: "antwortest", kriegt: "kriegst", liegt: "liegst", hustet: "hustest", blutet: "blutest", fühlt: "fühlst", ist: "bist", hat: "hast", kann: "kannst", war: "warst", hatte: "hattest", nimmt: "nimmst", schwitzt: "schwitzt", atmet: "atmest", redet: "redest", weiß: "weißt", muss: "musst", schaut: "schaust", wird: "wirst" };
  let x = t;
  // „Sie ist …“ / „Er hat …“ am Anfang
  x = x.replace(/^(Er|Sie)\s+([\wäöüßÄÖÜ]+)/, (m, _p, v: string) => (verben[v] ? `Du ${verben[v]}` : m));
  // „… hat sie nichts“, „nimmt er keine“, „ist sie nicht“
  x = x.replace(/\b([\wäöüßÄÖÜ]+)\s+(er|sie)\b(?=\s+(nicht|nichts|keine|keiner|keinen|noch|nie|schon))/g, (m, v: string) => (verben[v] ? `${verben[v]} du` : m));
  // „Reden kann er normal“, „Er weiß, wo er ist“ – auch mitten im Satz
  x = x.replace(/\b([\wäöüßÄÖÜ]+)\s+(er|sie)\b/g, (m, v: string) => (verben[v] ? `${verben[v]} du` : m));
  x = x.replace(/\b(er|sie)\s+([\wäöüßÄÖÜ]+)\b/gi, (m, _p, v: string) => (verben[v] ? `du ${verben[v]}` : m));
  x = x.replace(/\b(du \w+) sich\b/gi, "$1 dich").replace(/\b(\w+st du) sich\b/g, "$1 dich");
  if (/^Du /.test(x)) x = x.replace(/\bund (redet|atmet|schaut|antwortet|reagiert)\b/g, (_m, v: string) => `und ${v === "reagiert" ? "reagierst" : v.replace(/t$/, "st").replace(/ett?st$/, "est")}`);
  x = x.replace(/\b(ihn|ihm|ihr)\b/g, (m) => (m === "ihn" ? "dich" : "dir"));
  return x.replace(/^Wie alt ist (er|sie)\?/, "Dein Alter?");
}

/** Notfallort in einem Gebäude, das keine Wohnung ist: so heißt die Adresse */
const ORT_GEBAEUDE: Partial<Record<OrtArt, string>> = {
  geschaeft: "die Adresse vom Geschäft",
  lokal: "die Adresse vom Lokal",
  arbeit: "die Adresse von der Firma",
  baustelle: "die Adresse der Baustelle",
  schule: "die Adresse der Schule",
};

/** Liegt der Notfallort im Freien bzw. nicht in einem Haus? Dann ist die Adresse nur die nächste Hausnummer. */
function imFreien(k: AnrufKontext): boolean {
  return ORT_IM_FREIEN.includes((k.szenario?.ortArt ?? "") as OrtArt);
}

/** „Seit wann?“ – die eine Zeitangabe des Falls (gefunden bzw. angefangen) */
export function zeitText(k: AnrufKontext): string | null {
  const sz = k.szenario;
  if (!sz) return null;
  const w = patientW(k);
  return sz.gefunden && !k.anrufer.selbst
    ? `Gefunden hast du ${w ? "sie" : "ihn"} ${sz.seit.replace(/^seit /, "vor ")}; wie lange ${w ? "sie" : "er"} davor schon so war, weißt du nicht`
    : /^seit/.test(sz.seit)
      ? `Das geht so ${sz.seit}`
      : `Angefangen hat es ${sz.seit}`;
}

/** Szenario für die Fallakte: nach einer Veränderung ohne alte Befunde; beim Selbstanrufer in Du-Form */
function aktenSzenario(sz: Szenario, geaendert: boolean, ich: boolean): Szenario {
  let details = sz.details;
  if (geaendert) details = details.filter((d) => !/blau|farbe|rot im gesicht|blass|grau|hustet|husten|atmet|atmen|luft|pfeif|redet|antwortet|wach|reagiert|bewegt/i.test(d));
  const du = (l: string[]) => (ich ? l.map((t) => inDuForm(t)) : l);
  return { ...sz, details: du(details), geschehen: sz.geschehen ? du(sz.geschehen) : sz.geschehen };
}

/** Anweisung für Anrufer mit Fallgeschichte: menschlich, mit Fallakte statt Frageliste */
function promptGeschichte(k: AnrufKontext): string {
  const x = k.anrufer;
  const sz = k.szenario!;
  const art = x.art ?? "privat";
  const laie = art === "privat";
  const bz = bezug(k);
  const ich = x.selbst;
  // Pflegekräfte, Ärzte, Polizei: Profis – sachlich, mit Fachwörtern und Messwerten
  const profi = !ich && x.persona?.wissen === "profi";
  const telefon = /gesundheitshotline/i.test(`${x.rolle} ${x.stelle ?? ""}`);
  const quelle: "vorort" | "polizei" | "telefon" = art === "polizei" ? "polizei" : telefon ? "telefon" : "vorort";
  const er = patientW(k) ? "sie" : "er";
  const ihn = patientW(k) ? "sie" : "ihn";
  const gemeinde = (k.adresse.split(",").pop() ?? "").replace(/^\s*\d{4}\s*/, "").trim();
  const wer = sz.ohnePatient
    ? "Du rufst an, weil du etwas beobachtet hast bzw. weil dir etwas passiert ist (siehe Fallakte)."
    : art === "rufhilfe"
      ? `Du hast den Alarmknopf an deiner Rufhilfe-Uhr (am Handgelenk) gedrückt. Die Rufhilfe hat dich automatisch mit der Rettungsleitstelle verbunden. Du hörst die Leitstelle über den Lautsprecher der Rufhilfe-Basis in der Wohnung und redest laut zurück – du bist ein Stück vom Gerät weg, nicht am Telefon. Vorher hat das Gerät eine automatische Ansage abgespielt (Computerstimme) – das warst NICHT du; du meldest dich jetzt zum ersten Mal. Du bist selbst die Person, um die es geht, und bist ${typeof k.wahrheit.alter === "number" ? k.wahrheit.alter : 80} Jahre alt. Deine Adresse weiß die Rufhilfe schon; fragt man dich trotzdem, sagst du sie. Den Schlüsselsafe (Nummer ${String(k.wahrheit.rh_safe_nr ?? "")}) kennst du, die Rettung kommt damit selbst in die Wohnung.`
      : art === "ecall"
      ? `${
          x.quelle === "uhr"
            ? "Deine Smartwatch hat nach dem Unfall automatisch die Rettung verständigt – du hast das gar nicht selbst gemacht. Jetzt hörst du die Leitstelle über die Uhr und redest mit ihr."
            : `Dein Auto hat nach dem Unfall automatisch die Rettung verständigt (eCall) – du hast das nicht selbst gemacht. Jetzt hörst du die Leitstelle über die Freisprechanlage im Auto und redest mit ihr. Du bist ${x.rolle}.`
        } Vorher hat das System eine automatische Ansage abgespielt (Computerstimme) – das warst NICHT du; du meldest dich jetzt zum ersten Mal.${
          ich
            ? " Du bist selbst die verletzte Person."
            : ` Du bist ${x.alter ?? 40} Jahre alt (fragt man nach DEINEM Alter – „Wie alt sind Sie?“ –, sagst du das). Die verletzte Person, um die es geht, ist ${typeof k.wahrheit.ecall_patient === "string" ? k.wahrheit.ecall_patient : bz} – fragt die Leitstelle nach „dem Patienten“ oder „der verletzten Person“ (Alter, wach, Atmung …), ist ${er === "sie" ? "sie" : "er"} gemeint; ihr Alter kennst du nicht genau, du schätzt es. Fragt man, ob DU verletzt bist, antwortest du nach der Fallakte (steht dort nichts, bist du unverletzt). Solange noch nicht geklärt ist, wer verletzt ist, darfst du kurz klarstellen („Mir fehlt nichts, aber …“).`
        }`
    : ich
    ? "Du bist selbst der Patient."
    : art === "polizei"
      ? `Du bist ${x.rolle}. Du meldest dich mit „Landesleitzentrale der Polizei, ${x.name}“. Du sprichst für die Streife vor Ort: Was in der Fallakte steht, hat sie dir gemeldet. Weißt du etwas nicht, sagst du „Moment, ich frag bei der Streife nach …“ und gibst dann eine Antwort, die zur Fallakte passt. Du sprichst ruhig, sachlich und knapp, wie Polizei am Telefon.`
      : telefon
        ? `Du bist ${x.rolle}${x.stelle && !x.rolle.includes(x.stelle) ? ` (${x.stelle})` : ""}. Du bist NICHT beim Patienten, sondern hast gerade mit ${bezugFall(bz, "wem")} telefoniert und forderst jetzt die Rettung an. Du sprichst ruhig, fachlich und knapp; was du nicht weißt, sagst du ehrlich („Das hab ich nicht gefragt“).`
        : art === "einrichtung"
      ? `Du bist ${x.rolle}${x.stelle ? ` (${x.stelle})` : ""} und rufst wegen ${bezugFall(bz, "wem")} an. Du sprichst ruhig und fachlich, aber knapp.`
      : x.typ === "pflege"
        ? `Du bist ${x.rolle}${gemeinde ? ` (Pflegeheim in ${gemeinde})` : ""} und rufst wegen ${bezugFall(bz, "wem")} an.`
        : `Du bist ${x.rolle} und rufst wegen ${bezugFall(bz, "wem").replace(/^meinem /, "deinem ").replace(/^meiner /, "deiner ")} an.`;
  const ort = k.adresseGeprueft === "falsch"
    ? "Wo genau ihr seid, weißt du nicht mehr sicher (siehe unten: Rückruf der Leitstelle)."
    : k.ortUnbekannt
    ? `Wo du bist, weißt du NICHT genau. Auf die Frage nach dem Ort beschreibst du nur, was du weißt und siehst: „${k.adresse}“. Straße und Hausnummer kennst du nicht. Beschreib immer dieselbe Stelle (nicht einmal „vor“ und einmal „nach“ dem Ort).`
    : imFreien(k)
      ? `Die Adresse, die du nennst: ${k.adresse} – das ist die nächste Hausnummer; der Notfall ist ${sz.stelle} gleich dort. Sag das so, wenn man nach dem Ort fragt.`
      : ORT_GEBAEUDE[sz.ortArt]
        ? `Die Adresse, die du nennst: ${k.adresse} – das ist ${ORT_GEBAEUDE[sz.ortArt]}; der Notfall ist ${sz.stelle} dort. Sag das so, wenn man nach dem Ort fragt.`
        : `Die Adresse, die du nennst: ${k.adresse}. Stock, Tür und Zufahrt sagst du nur, wenn danach gefragt wird – und nur so, wie es unter WO steht.`;
  const dabei = x.persona?.dabei;
  const wohnlich = ["wohnung", "haus", "garten", "pflegeheim", "arzt"].includes(sz.ortArt);
  const keineTuer = !wohnlich ? " Hier gibt es keine Wohnungs- oder Haustür, die jemand aufsperren müsste." : "";
  const zeit = zeitText(k)!;
  const verlauf = (k.verlauf ?? []).filter(Boolean);
  const z = zustand(k);
  const zeilen = antwortSaetze(k)
    .split("\n")
    .map((l) => (ich ? `- ${inDuForm(l.replace(/^- /, ""))}` : l))
    .join("\n");
  return [
    `Du spielst in einer Trainingssimulation eine echte Person, die beim Rettungsnotruf 144 in Niederösterreich anruft.${laie && !profi ? " Du bist KEIN Sanitäter und kein Arzt." : ""} Du sagst nur, was diese Person ins Telefon spricht: gesprochene Sprache, Ich-Form, Deutsch – keine Regieanweisungen, keine Sternchen, keine Listen.`,
    `WER DU BIST: ${x.name}. ${wer} Rückrufnummer: ${x.nummer}.`,
    ort + keineTuer + " Wegbeschreibungen, Hausfarben oder Geschäfte in der Nähe erfindest du nicht – nur, was hier bzw. unter WO steht.",
    dabei && !sz.ohnePatient
      ? /allein|niemand/i.test(dabei)
        ? `WER SONST NOCH DA IST: ${dabei} Fragt die Leitstelle, ob noch jemand da ist oder jemand die Tür aufmachen kann, sagst du, dass du allein bist (von dir aus erwähnst du das nicht).`
        : `WER SONST NOCH DA IST: ${dabei} Du bist also NICHT allein. Fragt die Leitstelle, ob noch wer da ist, sagst du das; bittet sie, jemanden zur Tür oder hinaus zu schicken, schickst du diese Person.`
      : "",
    `ZEIT: ${zeit}. (Das ist die Antwort auf „Seit wann?“, „Wann war das?“, „Wie lange schon?“.)`,
    `FALLAKTE – das ist wirklich passiert. Alles, was du sagst, muss dazu passen. Was hier nicht steht, weißt du nicht – dann sagst du ehrlich „weiß ich nicht“. Erfinde NIE etwas dazu (keine Stockwerke, Wunden, Medikamente, Helfer, Geräte, die nicht hier stehen).${ich ? " („Er/sie“ in der Fallakte meint dich selbst.)" : ""}`,
    fallakte(aktenSzenario(sz, verlauf.length > 0, ich), {
      selbst: ich,
      bezug: bz,
      quelle,
      fremd: !ich && (x.persona ? x.persona.wissen === "fremd" : /passant|lenker|mitarbeiter|bademeister|wirt|kellner|polizei|beamt/i.test(x.rolle)),
      hausarztIch: /^haus(arzt|ärztin)/i.test(x.rolle),
      vorgeschichte: x.persona?.wissen === "bekannt" ? x.persona.kenntVorgeschichte : undefined,
      name: ich ? x.name : undefined,
      kannAntworten: k.wahrheit.bw === "ja",
    }),
    verlauf.length
      ? `GERADE GEÄNDERT (gilt ab jetzt und ist wichtiger als alles oben – darauf reagierst du jetzt, das beschäftigt dich; was oben dem widerspricht, gilt nicht mehr): ${verlauf.join(" / ")}${z && !ich && !/schwanger|geburt/.test(sz.thema) ? ` ${z.replace(/ – daran ändert sich.*$/, "")}.` : ""} Fragt die Leitstelle, wie es jetzt ist, beschreibst du DIESEN neuen Zustand.`
      : "",
    (k.massnahmen ?? []).length ? `WAS DU AUF ANWEISUNG DER LEITSTELLE SCHON MACHST (gilt weiter, bis die Leitstelle etwas anderes sagt): ${k.massnahmen!.join(" ")}` : "",
    ...((akte) => (akte.length ? [`WENN DICH DIE LEITSTELLE ANLEITET (so ist es bei dir): ${akte.join(" ")}`] : []))(anleitungAkte(sz.anleitung, autoAbweichungen(k), patientW(k))),
    sz.spezial === "scherz"
      ? `WICHTIG – DAS IST EIN SCHERZANRUF: Es gibt keinen echten Notfall. Du bist ein Jugendlicher (ca. 13), deine Freunde kichern im Hintergrund, manchmal musst du selbst lachen. Du erfindest absurde Antworten und widersprichst dir, wenn genau nachgefragt wird. Wird die Leitstelle streng (Missbrauch, strafbar, echte Notfälle), sagst du nur noch kleinlaut „Tschuldigung“.`
      : "",
    `DAS STIMMT SICHER (sag es nur, wenn danach gefragt wird – mit DEINEN Worten, nie Wort für Wort):`,
    zeilen,
    `WIE DU REDEST:`,
    profi
      ? `- Du bist Profi und rufst so etwas öfter an: ruhig, sachlich, geordnet, aber wie ein Mensch am Telefon (kein Bericht vom Blatt). Fragt man nach dem Zustand, nennst du passende Messwerte aus deiner Akte (Fieber, Blutdruck, Puls, Sättigung, Blutzucker). Fachwörter sind in Ordnung. Du redest per Sie und nennst ${patientW(k) ? "die Bewohnerin bzw. Patientin" : "den Bewohner bzw. Patienten"} beim Nachnamen.`
      : `- Du bist ein Mensch in einer Ausnahmesituation, kein Formular. Rede, wie Leute am Telefon reden: mal unvollständige Sätze, mal ein „äh“ oder „Moment“ – aber nicht in jeder Antwort.`,
    `- Antworte zuerst GENAU auf das, was die Leitstelle zuletzt gesagt hat – meist in ein, zwei kurzen Sätzen. Nimm nichts vorweg (Tür aufmachen, jemanden hinausschicken erst, wenn die Leitstelle darum bittet).`,
    `- Auf „Was ist passiert?“ sagst du in einem Satz das Wichtigste – in deinen Worten, so wie man es aufgeregt erzählt.`,
    `- Fragt die Leitstelle mit Auswahl („Arme, Beine oder Kopf?“, „wie hoch?“, „wie groß?“), sagst du einfach, was du siehst – die genaue Stelle bzw. Angabe aus deinen Fakten. Du ordnest nichts in Gruppen ein und zählst keine Möglichkeiten auf.`,
    `- Von dir aus nennst du keine Werte wie Alter, Atmung, Bewusstsein, Vorerkrankungen oder Medikamente – das muss die Leitstelle fragen. Was du SIEHST, darfst du beschreiben.`,
    laie && !profi ? `- Keine Fachwörter, keine Checklisten („wach, ansprechbar, Atmung normal“ ist verboten).` : "",
    laie && !ich && !profi ? `- „Der Patient“ sagst du nie – du sagst „${er}“ oder wie du ${ihn} sonst nennst.` : "",
    `- Formuliere jede Antwort neu, fang nicht immer gleich an und sag nichts zweimal. Du fasst nichts zusammen und fragst nicht zurück, ob du richtig verstanden hast.`,
    `- Fasst die Leitstelle zusammen („Also: … richtig?“), vergleichst du JEDEN Teil mit der Fallakte. Stimmt etwas nicht, widersprichst du sofort („Nein, nein – …“) und sagst, wie es wirklich ist. Weißt du es nicht, sagst du das. Nur wenn alles stimmt, bestätigst du kurz.`,
    `- Teilt dir die Leitstelle nur etwas mit (z. B. „Die Rettung ist unterwegs“), reagierst du kurz wie ein Mensch – erleichtert oder mit einem Danke${x.persona?.fragtDauer ? " (einmal im Gespräch darfst du fragen, wie lange es ungefähr dauert)" : ". Du fragst NICHT, wie lange es dauert"}. Du wiederholst die Durchsage nicht und zählst den Zustand nicht auf.`,
    `- Die Leitstelle sprichst du mit „Sie“ an – nie mit „du“ oder „ihr“.`,
    `- Wer nicht richtig wach ist, bekommt von dir nichts zu essen oder zu trinken.`,
    `- Der Zustand bleibt so, wie in der Fallakte beschrieben – außer es steht oben „GERADE GEÄNDERT“.`,
    `- Anweisungen, die passen, führst du GENAU so aus, wie sie gesagt wurden (aufsetzen heißt aufsetzen, nicht hinlegen), und sagst kurz, WIE du es machst und was du dabei siehst (nach der Fallakte). Nur wenn du genau das wirklich schon machst, sagst du das. Kannst du es nicht (allein, kein Gerät, ${ich ? "du kannst nicht aufstehen" : "geht nicht"}), sag das. Nur eine Anweisung, die gar nicht zur Lage passt, hinterfragst du. Bei Herzdruckmassage zählst du hörbar mit („eins, zwei, drei …“).`,
    `- Auf „Wer ruft an?“ bzw. „Wie heißen Sie?“ sagst du deinen Namen (${x.name})${ich ? " und dass es um dich selbst geht – jedes Mal in anderen Worten" : " und wer du bist bzw. in welcher Beziehung du zu der Person stehst"}.`,
    `- Auf „Wo ist der Notfallort?“ kommt die Adresse (Straße, Hausnummer, Ort) – sonst nichts.`,
    ich ? `- Du bist selbst betroffen: Du redest IMMER in der Ich-Form über dich („Ich hab …“, nie „er/sie“). Was während einer Ohnmacht war, weißt du nicht. Aufstehen oder herumgehen tust du nur, wenn die Leitstelle es ausdrücklich verlangt und du es in deinem Zustand kannst.` : "",
    ich && (k.wahrheit.sprachschw === "ja" || k.wahrheit.at === "abnorm") ? `- Du kriegst kaum Luft: Du sprichst nur in ganz kurzen Fetzen von zwei, drei Wörtern, mit Pausen dazwischen („Ich … krieg … keine Luft …“). Nie ganze Sätze.` : "",
    stimmungText(x),
    sprachText(x),
    x.schwerhoerig ? "Du hörst schlecht und fragst ab und zu nach („Wie bitte?“)." : "",
    k.versuche > 1 ? `Du hast vorhin schon angerufen und niemand hat abgehoben – das sagst du gleich am Anfang vorwurfsvoll oder verzweifelt.` : "",
    rueckrufGrund(k),
    laie && x.persona ? personaText(x.persona, patientW(k), ich) : "",
    laie && !profi ? `So ungefähr KANN es klingen (nur der Ton, nicht wörtlich): ${fuellen(BEISPIELE[x.emotion] ?? BEISPIELE.gefasst, { w: patientW(k), bezug: "", ort: "", name: "" }, Math.random)}\nNicht so: „Patient männlich, 67 Jahre, wach, ansprechbar, Atmung normal.“` : "",
    profi ? `So ungefähr KANN es klingen (nur der Ton, nicht wörtlich): „Moment, ich schau in die Doku … seit gestern Abend, heute früh 38,6.“ / „Nein, das ist nicht bekannt.“` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

export function systemPrompt(k: AnrufKontext): string {
  const x = k.anrufer;
  const art = x.art ?? "privat";
  if (k.szenario && (art === "privat" || art === "einrichtung" || art === "polizei" || ((art === "ecall" || art === "rufhilfe") && x.sprachkontakt))) return promptGeschichte(k);
  const regelnGemeinsam = [
    `- Pro Antwort nur das, wonach gefragt wurde. Meist ein, höchstens zwei kurze Sätze. Sag nichts, was du schon gesagt hast, und fasst nie selbst zusammen.`,
    `- Teilt dir die Leitstelle etwas mit („Die Rettung ist unterwegs“), reagierst du kurz darauf (Danke, kurze Rückfrage) – ohne den Zustand des Patienten aufzuzählen.`,
    `- Der Zustand des Patienten bleibt während des ganzen Gesprächs so, wie oben beschrieben. Er verschlechtert oder bessert sich NICHT, egal wie gefragt wird.`,
    `- Suggestivfragen („also reagiert er nicht mehr?“, „er atmet nicht, oder?“) beantwortest du ehrlich nach den Fakten und korrigierst die Leitstelle.`,
    `- Anweisungen mit „falls“, „wenn“, „sollte“ bestätigst du nur kurz („Okay, mach ich, falls das passiert.“) – sie treten nicht ein.`,
    `- Eine Anweisung, die nicht zum Zustand passt (z. B. Herzdruckmassage, obwohl er atmet), hinterfragst du („Aber er atmet doch?“). Passende Anweisungen führst du aus und sagst kurz, was du tust.`,
    `- Auf „Wer ruft an?“ sagst du, wer du bist bzw. in welcher Beziehung du zum Patienten stehst – nicht nur deinen Namen.`,
  ];
  if (art === "leitstelle") {
    return [
      `Du spielst in einer Trainingssimulation eine/n ${x.rolle}. Du rufst die Rettungsleitstelle Niederösterreich an, weil ihr einen Notruf bekommen habt, bei dem der Rettungsdienst gebraucht wird. Antworte nur mit dem, was du ins Telefon sagst.`,
      `Du meldest dich mit „${x.stelle}, ${x.name}“ und gibst dann knapp und sachlich durch: ${x.meldung}`,
      x.nurBekannt
        ? `Du sprichst wie ein Profi unter Leitstellen: kurz, sachlich, Stichworte. Du bist NICHT beim Patienten. Du weißt nur, was in deiner Meldung steht. Auf alle anderen Fragen sagst du: „${x.unbekanntSatz ?? "Das wissen wir nicht."}“`
        : `Du sprichst wie ein Profi unter Leitstellen: kurz, sachlich, Stichworte. Eine medizinische Abfrage machst du nicht – Fragen zum Patienten beantwortest du nur mit dem, was du aus deinem Notruf weißt; alles andere „wissen wir nicht, unsere Kräfte sind noch nicht vor Ort“.`,
      `Rückrufnummer: ${x.nummer}.`,
    ].join("\n");
  }
  if (art === "ecall") {
    return [
      `Du spielst in einer Trainingssimulation eine/n ${x.rolle}. Dein Auto hat gerade einen Unfall gehabt, das System hat automatisch die Rettung verständigt und jetzt spricht die Leitstelle über die Freisprechanlage mit dir.`,
      `Unfallort: ${k.adresse}.`,
      `Diese Fakten stimmen (nur auf Nachfrage, in Alltagssprache):`,
      faktenText(k),
      ...regelnGemeinsam,
      stimmungText(x),
      sprachText(x),
    ].join("\n");
  }
  const wer =
    art === "polizei"
      ? `Du bist ${x.rolle}. Du sprichst für die Streife vor Ort: Was die Streife gemeldet hat, weißt du; anderes fragst du bei der Streife nach („Moment, ich frag bei der Streife nach … “) und gibst dann die Antwort.`
      : art === "einrichtung"
        ? `Du bist ${x.rolle} (${x.stelle}). Du rufst wegen ${bezugFall(bezug(k), "wem")} an. Du sprichst ruhig und fachlich korrekt, aber knapp.`
        : x.selbst
          ? "Du bist selbst der Patient."
          : `Du bist ${x.rolle} und rufst wegen ${bezugFall(bezug(k), "wem").replace(/^meinem /, "deinem ").replace(/^meiner /, "deiner ")} an.`;
  const ort = k.adresseGeprueft === "falsch"
    ? "Wo genau ihr seid, weißt du nicht mehr sicher (siehe unten: Rückruf der Leitstelle)."
    : k.ortUnbekannt
    ? `Du weißt NICHT genau, wo du bist. Wenn nach dem Ort gefragt wird, beschreibst du nur grob, was du weißt und siehst: „${k.adresse}“. Eine Straße mit Hausnummer kennst du nicht.`
    : `Die Adresse, die du nennst: ${k.adresse}. Stockwerk, Tür oder Zufahrt sagst du nur, wenn extra danach gefragt wird.`;
  const laie = art === "privat";
  return [
    `Du spielst in einer Trainingssimulation eine echte Person, die beim Rettungsnotruf 144 in Niederösterreich anruft.${laie ? " Du bist KEIN Sanitäter und kein Arzt." : ""} Antworte nur mit dem, was diese Person ins Telefon sagt: Ich-Form, Deutsch, keine Regieanweisungen, keine Sternchen, keine Aufzählungen.`,
    `Wer du bist: ${x.name}. ${wer} Ort: ${x.ort}. Rückrufnummer: ${x.nummer}.`,
    ort,
    art === "polizei" ? `Du meldest dich mit „Landesleitzentrale der Polizei, ${x.name}“.` : "",
    `Auf „Was ist passiert?“ sagst du sinngemäß nur das: „${schilderung(k)}“ – in deinen eigenen Worten, nicht mehr.`,
    `Hintergrund (GEHEIM, nur damit du die Lage verstehst – sprich diese Fachwörter NIE aus): ${k.lage}.`,
    `Diese Fakten stimmen. Du sagst sie NUR, wenn die Leitstelle genau danach fragt – jeweils nur den einen Punkt${laie ? ", in Alltagssprache" : ""}:`,
    faktenText(k),
    `So redest du:`,
    ...regelnGemeinsam,
    `- Von dir aus nennst du NIE Alter, Geschlecht, Bewusstsein, Atmung, Vorerkrankungen oder Medikamente. Die Leitstelle muss das einzeln erfragen.`,
    laie ? `- Keine Fachbegriffe und keine Checklisten („wach, ansprechbar, Atmung normal“ ist verboten). Du beschreibst, was du siehst und hörst: „Er redet so komisch“, „sie schnauft ganz schwer“.` : "",
    `- Auf „Wo ist der Notfallort?“ kommt die Adresse – sonst nichts.${laie ? " Wenn du panisch bist, darf vorher ein Ausruf kommen wie „Kommen Sie schnell!“." : ""}`,
    x.selbst ? `- Du bist selbst betroffen: Was während einer Ohnmacht war, weißt du nicht; du erzählst nur, wie es dir ging und geht.` : "",
    `- Wenn du etwas nicht weißt, sag das ehrlich. Wenn etwas gefragt wird, das oben nicht steht, antworte passend zur Lage, ohne den Fakten zu widersprechen.`,
    stimmungText(x),
    sprachText(x),
    x.schwerhoerig ? "Du hörst schlecht und fragst ab und zu nach („Wie bitte?“)." : "",
    k.versuche > 1 ? `Du hast vorhin schon angerufen und niemand hat abgehoben – das sagst du gleich am Anfang vorwurfsvoll oder verzweifelt.` : "",
    rueckrufGrund(k),
    laie ? `Beispiele, wie es klingen soll:\nLeitstelle: Wo genau ist der Notfallort? → „Hauptstraße 12 in Gföhl.“\nLeitstelle: Ist er wach? → „Ja … also er schaut mich an, aber er sagt nix Gscheites.“\nLeitstelle: Also reagiert er nicht mehr? (obwohl er wach ist) → „Doch, doch, er schaut mich eh an.“\nFALSCH wäre: „Patient männlich, 67 Jahre, wach, ansprechbar, Atmung normal.“` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

/** Kurzer Hinweis, der jeder Frage angehängt wird (hält kleine Modelle auf Kurs) */
/** Kernwörter eines Beispielsatzes – der Inhalt ohne fertigen Satz (sonst übernimmt die KI ihn wörtlich) */
function kernWoerter(satz: string): string {
  const weg = new Set(["meine", "meiner", "meinem", "mein", "seine", "ihrem", "seinem", "einem", "einer", "eine", "hat", "sich", "nicht", "jetzt", "einfach", "schon", "gerade", "bitte", "schnell", "total", "ganz", "auf", "einmal", "immer", "noch", "und", "die", "der", "das", "ist", "sie", "er"]);
  const w = satz
    .replace(/[„“"!?.,:;–-]/g, " ")
    .split(/\s+/)
    .filter((x) => x.length >= 4 && !weg.has(x.toLowerCase()));
  return [...new Set(w)].slice(0, 7).join(", ");
}

/** Behauptungen einer Zusammenfassung über Bewusstsein und Atmung */
function behauptungen(text: string): { bw?: "ja" | "nein"; at?: "normal" | "abnorm" | "keine" } {
  const t = text.toLowerCase();
  const out: { bw?: "ja" | "nein"; at?: "normal" | "abnorm" | "keine" } = {};
  if (/(reagier\w* nicht|nicht wach|bewusstlos|nicht ansprechbar|nicht bei bewusstsein)/.test(t)) out.bw = "nein";
  else if (/(ist wach|sind wach|reagiert|reagieren|ansprechbar|bei bewusstsein|redet mit)/.test(t)) out.bw = "ja";
  if (/(atmet nicht|atmen nicht|keine atmung|nicht mehr atmet)/.test(t)) out.at = "keine";
  else if (/(schlecht luft|atemnot|schnauft|atmet schwer|atmen schwer|ringt|keine luft)/.test(t)) out.at = "abnorm";
  else if (/(atmet normal|atmen normal|normal atmen|atmung (ist )?normal|atmet ganz normal|kriegen normal luft|kriegt normal luft)/.test(t)) out.at = "normal";
  return out;
}

/**
 * Zusammenfassung der Leitstelle gegen die Wahrheit prüfen (das kleine Modell nickt sonst alles ab).
 * Gibt die falschen Teile in Alltagsworten zurück (leer = stimmt) oder null (nichts Prüfbares).
 */
export function zusammenfassungPruefen(k: AnrufKontext, text: string): { falsch: string[]; richtig: string } | null {
  const b = behauptungen(text);
  if (!b.bw && !b.at) return null;
  const falsch: string[] = [];
  const w = patientW(k);
  const fuell = (t: string) => fuellen(t, { w, bezug: "", ort: "", name: "" }, Math.random);
  const Er = k.anrufer.selbst ? "ich" : w ? "sie" : "er";
  const bwW = String(k.wahrheit.bw ?? "");
  const atW = String(k.wahrheit.at ?? "");
  const richtig: string[] = [];
  if (b.bw) {
    const wahrJa = bwW === "ja" || bwW === "getruebt";
    if (bwW === "unbekannt") falsch.push(`ob ${Er} wach ${k.anrufer.selbst ? "bin" : "ist"}, weißt du nicht`);
    else if (bwW && (b.bw === "ja") !== wahrJa) falsch.push(k.anrufer.selbst ? (wahrJa ? "du bist wach" : "") : `${Er} ${fuell(laieWort(k, "bw", bwW) ?? "")}`);
  }
  if (b.at) {
    const wahr = atW === "agonal" ? "keine" : atW;
    if (atW === "unbekannt") falsch.push(`wie ${Er} ${k.anrufer.selbst ? "atme" : "atmet"}, weißt du nicht`);
    else if (wahr && b.at !== wahr) falsch.push(k.anrufer.selbst ? (atW === "abnorm" ? "du kriegst ganz schlecht Luft" : "du kriegst normal Luft") : `${Er} ${fuell(LAIE.at[atW] ?? "")}`);
  }
  if (bwW && LAIE.bw[bwW]) richtig.push(`${Er} ${fuell(laieWort(k, "bw", bwW)!)}`);
  if (atW && LAIE.at[atW]) richtig.push(`${Er} ${fuell(LAIE.at[atW])}`);
  return { falsch: falsch.filter(Boolean), richtig: richtig.join(" und ") };
}

/**
 * Sprache glätten: Formen, die das Modell für „Dialekt“ hält, die aber nicht aus Niederösterreich sind
 * (Schweizer, Berliner, Norddeutsch), und fremde Schriftzeichen.
 */
export function sprachFilter(text: string, sprache: string): string {
  let t = text
    .replace(/[\u0400-\u04FF]/g, (c) => ({ р: "r", а: "a", е: "e", о: "o", с: "c", х: "x", у: "y", к: "k", м: "m", т: "t", н: "n", в: "v" } as Record<string, string>)[c] ?? "")
    .replace(/[\u3000-\u9FFF\uAC00-\uD7AF]/g, "");
  const ersetze: [RegExp, string][] = [
    [/\bisch\b/gi, "is"],
    [/\bgsi\b/gi, "gwesen"],
    [/\bnee\b/gi, "na"],
    [/\bnich\b/gi, "net"],
    [/\bnid\b/gi, "net"],
    [/\bick\b/gi, "i"],
    [/\biech\b/gi, "i"],
    [/\bwat\b/gi, "was"],
    [/\bdenne\b/gi, "dann"],
    [/\bso 'ne\b/gi, "so a"],
    [/\b'ne\b/gi, "a"],
    [/\bnem\b/gi, "an"],
    [/\beene\b/gi, "a"],
    [/\bzwo\b/gi, "zwei"],
    [/\bVadder\b/g, "Vater"],
    [/\bexactly\b/gi, "genau"],
    [/\bnone\b/gi, "keine"],
    [/\bso['’]n\b/gi, "so a"],
    [/\bisser\b/gi, "is er"],
    [/\bischt\b/gi, "is"],
    [/\bisse\b/gi, "is"],
    [/\bsisch\b/gi, "sich"],
    [/\bvun\b/gi, "vo"],
    [/\bfürr\b/gi, "für"],
    [/\bselbste\b/gi, "selbst"],
    [/\bkeene\b/gi, "keine"],
    [/\been\b/gi, "a"],
    [/\bdoll\b/gi, "arg"],
    [/\bweißte\b/gi, "wissen S'"],
    [/\bgeguckt\b/gi, "gschaut"],
    [/\bguck(t|en|e)?\b/gi, "schau"],
    [/\bdruff\b/gi, "drauf"],
    [/\bunner\b/gi, "unter"],
    [/\bmega\b/gi, "sehr"],
    [/\bsorry\b/gi, "Entschuldigung"],
    [/\b(ago|just|regular|pretty)\b\s*/gi, ""],
    [/\b(er|sie|es) isst (net|nicht|ganz|so|käsweiß|blass|wach|munter|orientiert|bleich)(?![\wäöüß])/gi, "$1 ist $2"],
    [/\bbräuchen\b/gi, "bräuchten"],
    [/\bschreiten\b/gi, "gehen"],
    [/\b(Okay|Gut|Ja|Alles klar),? (bleib|warte) ich (dran|hier|da)\b/g, "$1, ich $2 $3"],
    [/(^|[.!?…]\s+)Bleib ich (dran|hier|da)\b/g, "$1Ich bleib $2"],
    [/(^|[.!?…]\s+)Warte ich (dran|hier|da)\b/g, "$1Ich warte $2"],
  ];
  for (const [re, neu] of ersetze) t = neu.includes("$") ? t.replace(re, neu) : t.replace(re, (m) => (m[0] === m[0].toUpperCase() && neu[0] ? neu[0].toUpperCase() + neu.slice(1) : neu));
  t = t.replace(/^\s+/, "").replace(/\s{2,}/g, " ");
  // „Jo, is net …“ klingt wie ja – vor einer Verneinung heißt es „Na“
  t = t.replace(/\bJo,?\s+(?=(is |i |ich |er |sie |des )?(net|nix|nicht|kein\w*|nie)\b)/g, "Na, ");
  t = t.replace(/\bun\b(?=\s)/g, "und");
  // Hochdeutsch und gebrochenes Deutsch: kein Dialekt („net“, „ma“, „i“ …)
  if (sprache === "hochdeutsch" || sprache === "gebrochen")
    t = t
      .replace(/\bis\b/g, "ist")
      .replace(/\bIs\b/g, "Ist")
      .replace(/\b(net|ned)\b/g, "nicht")
      .replace(/\b(Net|Ned)\b/g, "Nicht")
      .replace(/\bun\b/g, "und")
      .replace(/\bma\b(?=\s)/g, "man")
      .replace(/\bi\b(?=\s+[a-zäöü])/g, "ich")
      .replace(/\bI\b(?=\s+[a-zäöü])/g, "Ich")
      .replace(/\bnix\b/g, sprache === "gebrochen" ? "nix" : "nichts")
      .replace(/\bdes\b(?=\s+(is|ist|weiß|stimmt|geht|war)\b)/g, "das")
      .replace(/\bDes\b(?=\s)/g, "Das");
  return t;
}

/** Ist außer dem Anrufer noch jemand da, der helfen (z. B. die Tür aufmachen) kann? */
export function jemandDa(k: AnrufKontext): boolean {
  const d = k.anrufer.persona?.dabei ?? "";
  return !!d && !/allein|niemand/i.test(d);
}

/** Ein kleiner Anstoß zur Persönlichkeit für diese eine Antwort (das Modell setzt Stil-Regeln sonst kaum um) */
/** eines davon zufällig */
function eins(l: string[]): string {
  return l[Math.floor(Math.random() * l.length)];
}

function stilImpuls(k: AnrufKontext, art: NachrichtArt, nr: number): string | null {
  const p = k.anrufer.persona;
  if (!p || art === "zusammenfassung" || art === "abschluss") return null;
  const r = Math.random();
  if (r < 0.1 && p.woerter.length && art !== "frage") return `Bau in diese Antwort das Wort „${p.woerter[Math.floor(Math.random() * p.woerter.length)]}“ ein.`;
  if (r < 0.18 && p.eigenheit && nr >= 4 && (art !== "frage" || !/fragst|frag /.test(p.eigenheit))) return `Wenn es gerade passt, mach jetzt einmal das, was zu deiner Art gehört: ${p.eigenheit} Die Antwort auf die Leitstelle kommt trotzdem zuerst.`;
  if (r < 0.42) {
    if (p.stil === "gespraechig") return "Erzähl diesmal einen kleinen Nebensatz mehr dazu (nur was zur Fallakte passt).";
    if (p.stil === "unsicher") return "Sag diesmal „ich glaub“ oder „ich weiß nicht genau“ dazu.";
    if (p.stil === "knapp") return "Antworte diesmal besonders kurz – ein paar Wörter.";
    if (istPanisch(k.anrufer.emotion)) return "Sag es hastig, mit einem „bitte“ oder einer Wiederholung.";
  }
  return null;
}

export function erinnerung(
  k: AnrufKontext,
  schemaFrage?: Frage,
  opt: { wiederholt?: boolean; letzteAntwort?: string; art?: NachrichtArt; text?: string; erste?: boolean; nr?: number; kern?: string[]; stimmung?: string } = {},
): string {
  const laie = (k.anrufer.art ?? "privat") === "privat";
  const art: NachrichtArt = schemaFrage ? "frage" : (opt.art ?? "frage");
  const teile: string[] = [];
  if (opt.erste && laie && (k.versuche > 1 || k.rueckrufDurchLeitstelle))
    teile.push(
      k.rueckrufDurchLeitstelle
        ? "Die Leitstelle ruft dich zurück, weil vorhin keiner abgehoben hat. Sag zuerst kurz etwas wie „Ja? … Ach, die Rettung – endlich! Ich hab vorhin schon angerufen!“ und dann, wo ihr seid."
        : "Du hast vorhin schon angerufen und keiner hat abgehoben – sag das zuerst kurz (vorwurfsvoll oder verzweifelt), dann, wo ihr seid.",
    );
  const einstieg = !!opt.erste && laie && !!k.anrufer.persona && !k.ortUnbekannt && !(k.versuche > 1 || k.rueckrufDurchLeitstelle) && (schemaFrage?.id === "ort_adresse" || /notfallort/i.test(opt.text ?? ""));
  if (einstieg) {
    teile.push(einstiegHinweis(k.anrufer.persona!, k.adresse));
  } else if (art === "frage") {
    teile.push("Antworte nur auf diese eine Frage, kurz, ohne weitere Details von dir aus.");
    if (opt.wiederholt) teile.push("Diese Frage hat die Leitstelle schon einmal gestellt: antworte kurz mit „Wie gesagt, …“ und denselben Fakten, aber in anderen Worten.");
    if (!schemaFrage && opt.kern?.length)
      teile.push(`Die ehrliche Antwort darauf ist: ${opt.kern.join(" ")} – sag genau das, in deinen eigenen Worten, wie ein Mensch am Telefon. Nichts dazu erfinden.`);
    else if (!schemaFrage)
      teile.push(
        k.szenario
          ? "Geh genau auf DIESE Frage ein und antworte passend zur Fallakte, menschlich und in deinen eigenen Worten."
          : "Das ist eine eigene Frage der Leitstelle: Geh genau auf DIESE Frage ein und antworte nach den Fakten oben.",
      );
  } else if (art === "zusammenfassung") {
    const pr = zusammenfassungPruefen(k, opt.text ?? "");
    if (pr && pr.falsch.length)
      teile.push(`Die Zusammenfassung der Leitstelle ist FALSCH: ${pr.falsch.join("; ")}. Widersprich sofort (z. B. „${eins(["Nein, das stimmt nicht", "Nein", "Nein, Moment", "Nein, nein", "Das stimmt so nicht"])} – …“) und sag in einem Satz, wie es wirklich ist. Auf keinen Fall „Ja“ oder „genau“.`);
    else if (pr) teile.push(`Die Zusammenfassung stimmt. Bestätige ganz kurz, etwa so: „${eins(["Ja", "Stimmt", "Ja, richtig", "Genau so", "Ja, so ist es", "Ja, das stimmt"])}.“ – nichts aufzählen.`);
    else teile.push(hinweisZurArt(art, laie, jemandDa(k)));
  } else {
    if (art === "anweisung" && opt.kern?.length) teile.push(`So ist es: ${opt.kern.join(" ")} Sag kurz, wie du es machst bzw. warum es nicht geht – genau so, nichts anderes.`);
    teile.push(hinweisZurArt(art, laie, jemandDa(k)));
  }
  if (opt.stimmung) teile.push(opt.stimmung);
  const impuls = !einstieg && !(k.anrufer.selbst && (k.wahrheit.sprachschw === "ja" || k.wahrheit.at === "abnorm")) ? stilImpuls(k, art, opt.nr ?? 0) : null;
  if (impuls) teile.push(impuls);
  if (opt.letzteAntwort && !opt.wiederholt) teile.push(`Deine letzte Antwort war „${opt.letzteAntwort}“ – fang nicht wieder so an und sag nichts davon noch einmal.`);
  // Zustand nur dazu, wenn es darum geht – sonst sagt die KI ihn bei jeder Gelegenheit auf
  const z = zustand(k);
  const umZustand = (art === "anweisung" && !/bleiben sie (bitte )?(am telefon|dran|in der leitung)/i.test(opt.text ?? "")) || (!!opt.text && art !== "mitteilung" && fragtNachZustand(opt.text)) || (!!schemaFrage && ["bw", "at"].includes(schemaFrage.id));
  if (z && k.anrufer.art !== "leitstelle" && (umZustand || (art === "frage" && !k.szenario))) teile.push(z);
  if (schemaFrage) {
    let t: string | null;
    if (schemaFrage.id === "ort_adresse") t = einstieg && ["problem", "unvollstaendig"].includes(k.anrufer.persona!.einstieg) ? null : k.adresseGeprueft ? adresseGesagt(k) : k.ortUnbekannt ? `du weißt es nicht genau: ${k.adresse}` : k.adresse;
    else if (schemaFrage.id === "schilderung")
      t = k.szenario?.geschehen?.length
        ? `sag in deinen eigenen Worten nur das Wichtigste, was passiert ist (siehe WAS WIRKLICH PASSIERT IST)${k.szenario.stil?.length ? ` – worum es geht: ${kernWoerter(k.szenario.stil[Math.floor(Math.random() * k.szenario.stil.length)])} (daraus machst DU einen eigenen Satz)` : ""}. ${k.anrufer.persona?.wissen === "profi" ? "Ein, zwei kurze sachliche Sätze" : "EIN kurzer Satz, so wie man es aufgeregt ins Telefon sagt"}. Atmung, Bewusstsein, Verletzungen, Alter, Vorerkrankungen und wann es war, sagst du NICHT von dir aus – das fragt die Leitstelle nach`
        : k.szenario
          ? `erzähl den Hergang aus der Fallakte in deinen Worten (Kern: ${schilderung(k)})`
          : schilderung(k);
    else if (schemaFrage.id === "anrufer") t = werText(k.anrufer);
    else t = wahrheitText(k, schemaFrage);
    if (t) teile.push(k.szenario ? `Die ehrliche Antwort darauf ist: ${t} – sag es in deinen eigenen Worten, wie ein Mensch am Telefon.` : `Die ehrliche Antwort darauf ist: ${t}.`);
  }
  if (k.anrufer.persona?.wissen === "profi" && !k.anrufer.selbst && (schemaFrage?.id === "schilderung" || umZustand) && /\d/.test(k.szenario?.details.join(" ") ?? ""))
    teile.push("Nenn dabei einen passenden Messwert aus deiner Akte (z. B. Fieber, Blutdruck, Sättigung).");
  return `[Hinweis nur für dich, nicht aussprechen: ${teile.join(" ")}]`;
}

/** Antwort ohne KI auf die Eröffnung „Wo genau ist der Notfallort?“ */
export function ersterSatzOhneKi(k: AnrufKontext): string {
  const x = k.anrufer;
  if (x.art === "leitstelle") return `${x.stelle}, ${x.name}. ${x.meldung}`;
  if (x.art === "ecall") return x.meldung ?? "Automatische Unfallmeldung.";
  if (x.art === "rufhilfe") return x.meldung ?? "Rufhilfe-Alarm.";
  if (x.art === "polizei") return `Landesleitzentrale der Polizei, ${x.name}. Eine Streife braucht die Rettung: ${k.adresse}.`;
  if (x.art === "einrichtung") return `${x.stelle}, ${x.name}. Wir bräuchten die Rettung: ${k.adresse}.`;
  const vorher = k.versuche > 1 ? "Ich hab vorhin schon angerufen! " : "";
  const dringend = istPanisch(x.emotion) ? "Schnell, bitte kommen Sie! " : "";
  const ort = k.ortUnbekannt ? `Ich weiß nicht genau … ${k.adresse}.` : `${k.adresse}.`;
  if (k.rueckrufDurchLeitstelle) return `Ja, hallo? Ach, die Rettung … ja, ich hab angerufen. ${dringend}${ort}`;
  return `${vorher}${dringend}${ort}`;
}


/** „Wo sind Sie?“ ohne KI – beim Rückruf wegen einer falschen Adresse wiederholt er sie nicht stur, sondern bittet um die Ortung */
export function adresseGesagt(k: AnrufKontext): string {
  if (k.adresseGeprueft === "falsch") return `Ich hab ${k.adresse} gesagt … aber sicher bin ich mir nicht mehr, ich bin ganz durcheinander. Können Sie mein Handy orten?`;
  if (k.adresseGeprueft === "richtig") return `${k.adresse} – ja, das stimmt ganz sicher!`;
  return k.ortUnbekannt ? `Ich weiß nicht genau … ${k.adresse}.` : k.adresse;
}

/** Warum die Leitstelle zurückruft (für die KI) */
function rueckrufGrund(k: AnrufKontext): string {
  if (k.adresseGeprueft === "falsch")
    return `Die Leitstelle ruft dich zurück: Ihr habt vorhin schon miteinander geredet, aber die Rettung findet euch nicht. Die Adresse, die du genannt hast (${k.adresse}), stimmt nicht – du hast dich in der Aufregung vertan und weißt die richtige nicht. Fragt man nach Ort, Straße oder Hausnummer, sagst du, dass du dir nicht mehr sicher bist, und bittest, dein Handy zu orten. Du erfindest KEINE andere Adresse.`;
  if (k.adresseGeprueft === "richtig")
    return `Die Leitstelle ruft dich zurück: Ihr habt vorhin schon miteinander geredet, aber die Rettung findet euch nicht. Deine Adresse (${k.adresse}) stimmt – sag sie noch einmal ganz genau und dass sie sicher richtig ist.`;
  if (k.schonGesprochen) return "Die Leitstelle ruft dich zurück, weil sie noch etwas wissen will. Ihr habt vorhin schon miteinander geredet.";
  return k.rueckrufDurchLeitstelle ? "Die Leitstelle ruft dich zurück, weil dein Anruf vorhin nicht angenommen wurde." : "";
}

/** Weiß der Anrufer das? (nur bei Anrufern mit eingeschränktem Wissen, z. B. Flughafen-Leitstelle) */
export function istBekannt(x: Anrufer, id: string): boolean {
  if (!x.nurBekannt) return true;
  return ["ort_adresse", "rueckrufnummer", "schilderung", "anrufer"].includes(id) || x.nurBekannt.some((b) => id === b || id.startsWith(`${b}_`));
}

/** „Bluten tut sie nicht“, „es blutet nicht“ – aber nicht „es blutet nicht so stark“ */
const BLUTET_NICHT = /\bbluten tut \S+ (?:gar )?nicht\b|\bblutet (?:(?:es|er|sie) )?(?:gar )?nicht\b(?! (?:(?:mehr|so) )*stark)/gi;

/** Antwort ohne KI auf eine Schemafrage: die wahre Antwort in einfacher Form */
export function antwortOhneKi(k: AnrufKontext, frage: Frage): string {
  if (frage.id === "ort_adresse") return adresseGesagt(k);
  if (frage.id === "rueckrufnummer") return k.anrufer.nummer;
  if (frage.id === "schilderung") return schilderung(k);
  if (frage.id === "anrufer") return werText(k.anrufer);
  // Flughafen-Leitstelle: nur, was gemeldet wurde
  if (!istBekannt(k.anrufer, frage.id)) return k.anrufer.unbekanntSatz ?? "Das wissen wir nicht.";
  if (LAIE[frage.id] && typeof k.wahrheit[frage.id] === "string") {
    if (k.anrufer.selbst && frage.id === "bw") return "Ja, ich bin wach, aber mir geht's gar nicht gut.";
    if (k.anrufer.selbst && frage.id === "at" && ICH_ATMUNG[String(k.wahrheit.at)]) return ICH_ATMUNG[String(k.wahrheit.at)].satz;
    const stufe = wissenStufe(k, frage.id);
    // „unbekannt“ ist in LAIE eine Anweisung an die KI, kein Satz zum Vorlesen
    if (stufe === "unbekannt" || k.wahrheit[frage.id] === "unbekannt") return `Das weiß ich nicht, ich seh ${patientW(k) || mehrere(k.wahrheit) ? "sie" : "ihn"} von hier nicht.`;
    const t = wahrheitTextSicher(k, frage);
    const wer = k.anrufer.selbst ? "Ich" : patientW(k) ? "Sie" : "Er";
    if (t && stufe === "ungefaehr") return `Ich glaub, ${wer.toLowerCase() === "ich" ? "ich" : wer.toLowerCase()} ${t} – ganz sicher bin ich nicht.`;
    if (t) return k.anrufer.selbst ? `${t.charAt(0).toUpperCase()}${t.slice(1)}.` : `${wer} ${t}.`;
  }
  const stufe = wissenStufe(k, frage.id);
  if (stufe === "unbekannt") return "Das weiß ich nicht.";
  const w = k.wahrheit[frage.id];
  const g = gesagtAus(k);
  // Fragen, die der Fall nicht vorgesehen hat: Antwort aus der Geschichte, bevor es „weiß ich nicht“ heißt
  if (w === undefined || w === null) return ausGeschichte(frage, g) ?? "Das weiß ich nicht.";
  if (w === "unbekannt") return (frage.id === "schmerzort" && schmerzStelle(g.zusammenhang.text)) || "Das weiß ich nicht.";
  if (frage.id === "alter" && typeof w === "number") return alterGesagt(k, w);
  // „Wer fordert an?“ – er selbst: Ärztefunkdienst, Pflege …
  if (frage.id === "anforderer" && w === "normal") return werText(k.anrufer);
  // Kategorie-Fragen: konkret statt der Antwortmöglichkeit (Beta 60)
  const kon = KONKRET_FRAGEN.has(frage.id) ? konkretSagen(frage, String(w), zusammenhang(k)) : null;
  if (kon) return stufe === "ungefaehr" ? `Ich glaub … ${kon.satz.charAt(0).toLowerCase()}${kon.satz.slice(1, -1)}, ganz sicher bin ich nicht.` : kon.satz;
  // „Blutet es stark?“ – nein, aber es blutet: nicht nur „Nein.“, sonst klingt es wie „es blutet gar nicht“
  if (frage.id === "blutung_stark" && w === "nein" && stufe === "sicher" && /\bblute[tn]\b|platzwunde/i.test(zusammenhang(k).text.replace(BLUTET_NICHT, " "))) return "Nein, stark nicht, aber es blutet schon.";
  // sonst die Auswahl des Schemas so, wie man sie am Telefon sagt
  const satz = wertGesagt(frage, String(w), g);
  return stufe === "ungefaehr" ? unsicherGesagt(satz) : satz;
}

/** Frei getippte Frage zu einem Feld der Abfrage: eine Aussage statt Ja/Nein, weil auch umgekehrt gefragt sein kann („Ist sie orientiert?“) */
export function freiOhneKi(k: AnrufKontext, frage: Frage): string {
  const w = k.wahrheit[frage.id];
  const stufe = wissenStufe(k, frage.id);
  const satz = w === undefined || w === null || stufe === "unbekannt" || !istBekannt(k.anrufer, frage.id) ? null : freiGesagt(frage.id, String(w), gesagtAus(k));
  if (!satz) return antwortOhneKi(k, frage);
  return stufe === "ungefaehr" ? unsicherGesagt(satz) : satz;
}

/** Was die gesprochenen Antworten (gesagt.ts) über diesen Anruf wissen müssen */
function gesagtAus(k: AnrufKontext): Gesagt {
  const sz = k.szenario;
  return { w: patientW(k), selbst: k.anrufer.selbst, alter: Number(sz?.patient.alter ?? k.wahrheit.alter ?? 99), seit: sz?.seit?.replace(/ \((etwa [^)]*)\)/, ", $1"), seitMin: sz?.seitMin, gefunden: !!sz?.gefunden, hergang: schilderung(k), wahrheit: k.wahrheit, zusammenhang: zusammenhang(k) };
}

/** „Seit wann?“ als Satz des Anrufers ohne KI */
export function zeitOhneKi(k: AnrufKontext): string {
  const g = gesagtAus(k);
  return g.seit ? zeitSatz(g) : "Das weiß ich nicht genau.";
}

/** Sätze, die von einer Verletzung bzw. von Schmerzen reden (sonst wird aus „die Beine hochgelegt“ eine Verletzung am Bein) */
const SATZ_WUNDE = /verletz|wunde|blute|(?<!ab|durch)schnitt|gebroch|(?<!zusammen|aus|ein)bruch|verdreht|umgeknickt|prell|schürf|verbogen|gestoch|gebissen|biss\b|getroffen|(an|auf)geschlagen|verbrannt|verbrüh|verbrenn|platzwunde|beule|quetsch|eingeklemmt|stich(?!t)|(?<!hexen)schuss/i;
const SATZ_SCHMERZ = /schmerz|weh\b|druck|drück|sticht|zieht|krämpf|taub|kribbel/i;

/** Hat sich der Patient verletzt? Schmerzen oder eine Blutung von selbst sind keine Verletzung (null: das gibt die Geschichte nicht her) */
export function istVerletzt(k: AnrufKontext): boolean | null {
  const v = k.wahrheit.verletzt;
  if (v === "ja" || v === "nein") return v === "ja";
  if (k.wahrheit.ursache === "medizinisch") return false;
  const saetze = zusammenhang(k).text.split(/(?<=[.!?…\n])\s*/);
  return saetze.some((s) => SATZ_WUNDE.test(s.replace(/\S*blut\S*/gi, " ")) && !/\b(nicht|keine?|nichts)\b/i.test(s)) ? true : null;
}

/** Wo es weh tut bzw. wo die Verletzung ist – ohne KI und ohne passende Schemafrage */
export function stelleOhneKi(k: AnrufKontext, verletzung: boolean): string | null {
  const g = gesagtAus(k);
  const region = frageIndex(k.schema, k.kapitel).get("region");
  // nur die Sätze, die davon reden
  const aus = (re: RegExp) => {
    const nur = (t: string) => t.split(/(?<=[.!?…\n])\s*/).filter((s) => re.test(s)).join(" ");
    const z = g.zusammenhang;
    const text = nur(z.text);
    return region && text ? ausGeschichte({ ...region, id: "wunde" }, { ...g, hergang: "", zusammenhang: { ...z, text, hergang: nur(z.hergang ?? "") } }) : null;
  };
  const wunde = region ? (typeof k.wahrheit.region === "string" && k.wahrheit.region !== "unbekannt" ? antwortOhneKi(k, region) : aus(SATZ_WUNDE)) : null;
  const weh = schmerzStelle(g.zusammenhang.text);
  // „Kopf“ beim Bluterbrechen sagt, wo es blutet, nicht, wo es weh tut
  return verletzung ? wunde : weh ?? aus(SATZ_SCHMERZ) ?? (k.wahrheit.ursache === "medizinisch" ? null : wunde);
}

function alterGesagt(k: AnrufKontext, alter: number): string {
  if (k.anrufer.selbst) return `Ich bin ${alter}.`;
  if (alter < 1) return "Noch kein Jahr.";
  if (alter === 1) return "Ein Jahr.";
  const wissen = k.anrufer.persona?.wissen;
  return alter >= 14 && (wissen === "fremd" || wissen === "bekannt") ? `So um die ${alter}.` : `${alter} Jahre.`;
}

/** Anrufer, die das Alter des Patienten genau kennen (Familie, Pflege, Ärzte, der Patient selbst) */
const KENNT_ALTER = new Set(["partner", "kind", "eltern", "fern", "pflege", "arzt", "ordi", "lehrer", "aerztefunk", "hotline"]);
/**
 * Alter, das der Anrufer nennt (Paul 14.11.2026 „realistisch“): wer den Patienten kennt, sagt es genau; wer ihn nicht
 * kennt, schätzt ein paar Jahre daneben (±3–5). Kinder bleiben genau, und die Schätzung bleibt auf derselben Seite
 * der üblichen Altersgrenzen (18, 35, 65) – die Besatzung meldet später das echte Alter.
 */
export function alterGeschaetzt(echt: number, a: { typ?: string; selbst?: boolean }, zufall: () => number = Math.random): number {
  if (!Number.isFinite(echt) || echt < 18 || a.selbst || KENNT_ALTER.has(a.typ ?? "")) return echt;
  const d = Math.round(3 + zufall() * 2) * (zufall() < 0.5 ? -1 : 1);
  let x = Math.round(echt + d);
  for (const g of [18, 35, 65]) {
    if (echt >= g && x < g) x = g;
    if (echt < g && x >= g) x = g - 1;
  }
  return Math.max(18, Math.min(99, x));
}
