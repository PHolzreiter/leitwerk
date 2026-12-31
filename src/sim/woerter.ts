/** Kleine Sprachhilfen für Funk, Hotline und Masken: Einzahl/Mehrzahl und „ins/im“ vor Krankenhäusern */

/** „1 Minute“, „5 Minuten“ */
export function minutenWort(n: number | string): string {
  return `${n} ${Number(n) === 1 ? "Minute" : "Minuten"}`;
}

/** „1 Jahr“, „5 Jahre“ */
export function jahreWort(n: number | string | null | undefined): string {
  return `${n} ${Number(n) === 1 ? "Jahr" : "Jahre"}`;
}

type Haus = { name?: string; kurzname?: string; ort?: string };

/** „die Klinik …“ bzw. „das LK, Krankenhaus, Spital …“ – null: am Namen nicht zu erkennen („Donaustadt“, „Hanusch“) */
function hausArt(t: string): "die" | "das" | null {
  if (/^(Klinik|Privatklinik|PK|PVE)(?![\wäöüß])|klinik$/i.test(t)) return "die";
  // Abkürzungen (LK, UK, KH, AKH, TZ, BB …) stehen für Krankenhaus, Klinikum oder Zentrum
  if (/^[A-ZÄÖÜ]{2,4}(?![\wäöüßÄÖÜ])/.test(t) || /krankenhaus|klinikum|spital|zentrum|center/i.test(t)) return "das";
  return null;
}

/** Name am Funk samt Geschlecht: Kurzname; sagt er nicht, was es ist, der volle Name („Klinik Donaustadt“) */
function haus(h: Haus): { t: string; art: "die" | "das" | "ort" } {
  const kurz = h.kurzname || h.name || "";
  const artKurz = hausArt(kurz);
  if (artKurz) return { t: kurz, art: artKurz };
  // heißt nur wie der Ort (Oberwart, Kittsee): „nach Oberwart“
  if (kurz && kurz === h.ort) return { t: kurz, art: "ort" };
  const lang = (h.name ?? "").replace(/\s*[(–].*$/, "").trim();
  const artLang = hausArt(lang);
  if (artLang && lang.length <= 45) return { t: lang, art: artLang };
  return { t: `Klinik ${kurz}`, art: "die" };
}

/** „Orthopädisches Spital“ gebeugt: „ins Orthopädische Spital“, „im Orthopädischen Spital“ */
const gebeugt = (t: string, ende: "e" | "en") => t.replace(/^(\S+isch)es(?= )/, `$1${ende}`);

/** Wohin: „ins LK Horn“, „in die Klinik Donaustadt“, „nach Oberwart“ */
export function khWohin(h: Haus | null | undefined): string {
  if (!h) return "ins Krankenhaus";
  const { t, art } = haus(h);
  return art === "ort" ? `nach ${t}` : art === "die" ? `in die ${t}` : `ins ${gebeugt(t, "e")}`;
}

/** Wo: „im LK Horn“, „in der Klinik Donaustadt“, „in Oberwart“ */
export function khWo(h: Haus | null | undefined): string {
  if (!h) return "im Krankenhaus";
  const { t, art } = haus(h);
  return art === "ort" ? `in ${t}` : art === "die" ? `in der ${t}` : `im ${gebeugt(t, "en")}`;
}

/** Bis wohin: „zum LK Horn“, „zur Klinik Donaustadt“, „nach Oberwart“ */
export function khZum(h: Haus | null | undefined): string {
  if (!h) return "zum Krankenhaus";
  const { t, art } = haus(h);
  return art === "ort" ? `nach ${t}` : art === "die" ? `zur ${t}` : `zum ${gebeugt(t, "en")}`;
}

/** Bereiche, deren Name gebeugt wird oder nicht zu „auf der“ passt (Kürzel aus BEREICHE) */
const STATION_WO: Record<string, string> = {
  INT: "auf der Inneren Medizin",
  AUG: "auf der Augenabteilung",
  PAL: "auf der Palliativstation",
  VER: "im Verbrennungszentrum",
  ZNA: "in der Zentralen Notaufnahme",
  UNF: "in der Unfallambulanz",
  STR: "in der Strahlentherapie",
  CHE: "in der Onkologischen Tagesklinik",
  RAD: "in der Radiologie",
  NUK: "in der Nuklearmedizin",
  HKL: "im Herzkatheterlabor",
  THR: "in der Neurointervention",
  END: "in der Endoskopie",
  PHY: "in der Physikalischen Medizin",
  WUN: "in der Wundambulanz",
  SCH: "in der Schmerzambulanz",
};

/** Wo im Haus: „auf der Inneren Medizin“, „im Schockraum“, „in der Wundambulanz“ */
export function stationWo(bereich: string | undefined, name: string): string {
  if (bereich && STATION_WO[bereich]) return STATION_WO[bereich];
  // „Zentrale …“, „Chirurgische …“, „Innere …“: gebeugt; Zusätze in Klammern, nach „/“ und „–“ sagt am Telefon niemand
  const n = name
    .replace(/\s*\(.*\)/, "")
    .replace(/ – .*$/, "")
    // „Neurologische / Neurochirurgische Intensiv“, „Schrittmacher- / ICD-Ambulanz“: das Hauptwort steht erst hinten
    .replace(/^(\S+ische|\S+-) \/ .*?([^\s-]+)$/, (_m, a: string, wort: string) => (a.endsWith("-") ? a + wort : `${a} ${wort}`))
    .replace(/ \/ .*$/, "")
    .replace(/^(\S+(?:isch|al|iv)|Inner)e(?= )/, "$1en")
    .replace(/^(\S+isch)es(?= )/, "$1en");
  if (/(labor|raum|saal|zentrum|center|röntgen|ct|mrt|eeg|op)$/i.test(n)) return `im ${n}`;
  return `${/(ambulanz|aufnahme|klinik|kammer|versorgung)$/i.test(n) ? "in" : "auf"} der ${n}`;
}
