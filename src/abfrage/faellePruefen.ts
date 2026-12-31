/**
 * Prüfprogramm für den Fallkatalog: Ist jeder Fall in sich stimmig und mit dem geladenen
 * Abfrageschema spielbar? (läuft in den Tests und in den Einstellungen → Daten)
 */
import { buchung } from "../data/klinik";
import { DRINGLICHKEIT_NAME, symptom } from "../data/zuweisung";
import { alleFaelle, grundAntworten, type AnleitungTyp, type FallVariante, type FallVorlage } from "./faelle";
import { abweichungenVon, BAUSTEINE } from "./anleitungen";
import { bestimmeCode, codeGesperrt, fragenImAblauf, type Antworten, type Schema } from "./schema";
import { altersPlausibel, sichtUnbekannt, vorlageFest } from "./szenario";
import { kapitelZuThema, merkmaleInSchema, themaLabel } from "./themen";

export interface FallBefund {
  fall: string;
  variante?: string;
  fehler: string;
  /** Schritt im Fall-Editor (1–5), in dem man es ändert */
  schritt?: number;
  /** Frage des Abfrageschemas, um die es geht */
  frage?: string;
  /** nur eine offene Frage – der Fall ist trotzdem spielbar */
  offen?: boolean;
}

const SICHTUNG_NAME: Record<FallVariante["sichtung"], string> = { gruen: "grün – leicht", gelb: "gelb – dringend", rot: "rot – kritisch" };
/** älteste Patienten im Spiel */
const ALTER_MAX = 110;

/** Zustände, die sich widersprechen */
function widerspruch(a: Antworten): string | null {
  if (a.bw === "ja" && (a.at === "keine" || a.at === "agonal")) return "wach, aber atmet nicht bzw. Schnappatmung";
  if (a.bw === "nein" && a.sprachschw === "nein" && a.at !== "unbekannt") return "bewusstlos, aber kann ganze Sätze sprechen";
  return null;
}

function varianteSoll(f: FallVorlage, v: FallVariante, out: FallBefund[]): void {
  const add = (fehler: string, schritt = 4) => out.push({ fall: f.id, variante: v.id, fehler, schritt });
  if (v.buchung && !buchung(v.buchung)) add(`Buchung „${v.buchung}“ gibt es nicht`);
  if (!v.buchung && !v.symptom && v.transport !== false) add("„Symptom (Zuweisung)“ fehlt – der RTW weiß nicht, wohin");
  // Sichtung und Dringlichkeit müssen zusammenpassen (grün 10, gelb 20, rot 30)
  if (v.dringlichkeit && ((v.sichtung === "rot" && v.dringlichkeit === 10) || (v.sichtung === "gruen" && v.dringlichkeit === 30))) add(`„Beim Eintreffen: ${SICHTUNG_NAME[v.sichtung]}“ passt nicht zu „Dringlichkeit: ${DRINGLICHKEIT_NAME[v.dringlichkeit]}“`);
  if (f.spezial && v.transport !== false) add("besonderer Anruf ohne Notfall, aber mit Transport");
  const fest = { ...(f.fest ?? {}), ...(v.fest ?? {}) } as Record<string, unknown>;
  const schw = fest.schwanger;
  if (f.geschlecht === "m" && (schw === "ja" || (Array.isArray(schw) && schw.includes("ja")))) add("Mann, aber schwanger", 3);
  const sy = symptom(v.symptom);
  if (v.symptom && !sy) add(`Symptom „${v.symptom}“ gibt es nicht`);
  if (sy && v.dringlichkeit && !sy.dringlichkeiten.includes(v.dringlichkeit)) add(`Dringlichkeit „${DRINGLICHKEIT_NAME[v.dringlichkeit]}“ gibt es bei „${sy.name}“ nicht`);
  for (const ev of v.verlauf ?? []) {
    if (ev.wechselZu && !f.varianten.some((x) => x.id === ev.wechselZu)) add(`Der Verlauf wechselt zum Ausgang „${ev.wechselZu}“, den es nicht gibt`);
    if (ev.nachMin[0] > ev.nachMin[1]) add("Im Verlauf ist die Zeit „von“ größer als „bis“");
  }
  if (!v.lage.trim()) add("Lagebild fehlt");
}

/** Der Code, den eine ehrliche Abfrage ergibt: nur Antworten auf Fragen, die auch gestellt werden */
function erfragterCode(schema: Schema, kap: string, ant: Antworten): string | undefined {
  const b: Antworten = {};
  for (const k of ["alter", "geschlecht", "anzahl_patienten", "anforderer", "anrufer"]) if (ant[k] !== undefined) b[k] = ant[k];
  for (let i = 0; i < 80; i++) {
    const n = fragenImAblauf(schema, kap, b).find(({ frage }) => b[frage.id] === undefined && ant[frage.id] !== undefined);
    if (!n) break;
    b[n.frage.id] = ant[n.frage.id];
  }
  return bestimmeCode(schema, kap, b)?.code;
}

/** Abweichungen bei Anleitungen: nur bekannte */
function anleitungSoll(f: FallVorlage, out: FallBefund[]): void {
  for (const [typ, ids] of Object.entries(f.anleitung ?? {})) {
    const bekannt = new Set(abweichungenVon(typ as AnleitungTyp).map(([id]) => id));
    if (!BAUSTEINE[typ as AnleitungTyp]) {
      out.push({ fall: f.id, fehler: `Anleitung „${typ}“ gibt es nicht`, schritt: 2 });
      continue;
    }
    for (const x of ids ?? []) {
      const id = x.replace(/^\[[^\]]*\]\s*/, "");
      if (!bekannt.has(id)) out.push({ fall: f.id, fehler: `Abweichung „${id}“ gibt es bei „${typ}“ nicht`, schritt: 2 });
    }
  }
}

/** Ergibt sich immer ein gesperrter Code: Welche offenen Fragen führen, richtig beantwortet, zu einem erlaubten? */
function fragenGegenSperre(schema: Schema, kap: string, ant: Antworten): string[] {
  return fragenImAblauf(schema, kap, ant)
    .map(({ frage }) => frage)
    .filter((q) => ant[q.id] === undefined && q.optionen?.some((o) => {
      const c = bestimmeCode(schema, kap, { ...ant, [q.id]: o.wert })?.code;
      return !!c && !!schema.codes[c] && !codeGesperrt(schema, c);
    }))
    .map((q) => q.id);
}

/** Alle Fälle prüfen; mit Schema auch: Kapitel vorhanden, Code ergibt sich, jede Abfragefrage beantwortbar */
export function faellePruefen(schema: Schema | null, liste: FallVorlage[] = alleFaelle(true)): FallBefund[] {
  const out: FallBefund[] = [];
  const ids = new Set<string>();
  for (const f of liste) {
    if (ids.has(f.id)) out.push({ fall: f.id, fehler: "doppelte ID" });
    ids.add(f.id);
    out.push(...fallPruefen(f, schema));
  }
  return out;
}

/** Einen Fall prüfen (auch im Editor, live) */
export function fallPruefen(f: FallVorlage, schema: Schema | null): FallBefund[] {
  const out: FallBefund[] = [];
  anleitungSoll(f, out);
  const verkehrt = f.alter[0] > f.alter[1];
  if (f.alter.some((x) => !Number.isFinite(x) || x < 0 || x > ALTER_MAX)) out.push({ fall: f.id, fehler: `Alter muss zwischen 0 und ${ALTER_MAX} Jahren liegen`, schritt: 1 });
  else if (verkehrt) out.push({ fall: f.id, fehler: `Alter: „von“ (${f.alter[0]}) ist größer als „bis“ (${f.alter[1]})`, schritt: 1 });
  if (f.seitMin && f.seitMin[0] > f.seitMin[1]) out.push({ fall: f.id, fehler: `Seit wann: „von“ (${f.seitMin[0]}) ist größer als „bis“ (${f.seitMin[1]})`, schritt: 2 });
  {
    const summe = f.varianten.reduce((s, v) => s + v.p, 0);
    if (Math.abs(summe - 1) > 0.001) out.push({ fall: f.id, fehler: `Wahrscheinlichkeiten ergeben ${Math.round(summe * 100)} % statt 100 %`, schritt: 4 });
    for (const v of f.varianten) {
      varianteSoll(f, v, out);
      if (!schema || v.p === 0) continue;
      const kap = kapitelZuThema(f.thema, schema);
      if (!kap) {
        out.push({ fall: f.id, fehler: `Das Abfrageschema hat kein Kapitel zum Thema „${themaLabel(f.thema)}“`, schritt: 1 });
        break;
      }
      // mehrere Ziehungen, weil feste Antworten Listen sein können
      let gesperrt: { code: string; ant: Antworten } | null = null;
      let spielbar = false;
      for (let i = 0; i < 6; i++) {
        const a: Antworten = { ...vorlageFest(f, Math.random), ...(v.fest ?? {}) };
        altersPlausibel({ alter: f.alter, fest: { ...(f.fest ?? {}), ...(v.fest ?? {}) }, anrufer: f.anrufer }, a, Math.random);
        grundAntworten(f, v, a);
        sichtUnbekannt(schema, kap, f.ohneSicht, a);
        const w = widerspruch(a);
        if (w) out.push({ fall: f.id, variante: v.id, fehler: `Widerspruch: ${w}`, schritt: 3 });
        const ant = merkmaleInSchema(schema, a);
        const erg = bestimmeCode(schema, kap, ant);
        if (!erg || !schema.codes[erg.code]) {
          out.push({ fall: f.id, variante: v.id, fehler: "Aus den Antworten ergibt sich kein Code – es fehlen Antworten", schritt: 3 });
          break;
        }
        if (codeGesperrt(schema, erg.code)) gesperrt ??= { code: erg.code, ant };
        else spielbar = true;
        if (erfragterCode(schema, kap, ant) !== erg.code) out.push({ fall: f.id, variante: v.id, fehler: `Der hinterlegte Code (${schema.codes[erg.code].name}) hängt an Antworten, nach denen im Gespräch nicht gefragt wird`, schritt: 3 });
        for (const { frage } of fragenImAblauf(schema, kap, ant)) {
          if (frage.typ === "text" || frage.typ === "kapitelwahl") continue;
          // Arbeitsunfall ergibt sich aus dem Ort (an der Arbeit, auf der Baustelle)
          if (frage.id === "arbeitsunfall") continue;
          if (["alter", "geschlecht", "anzahl_patienten", "bw", "at"].includes(frage.id) && ant[frage.id] !== undefined) continue;
          if (ant[frage.id] === undefined) {
            const msg = `Frage „${frage.text}“ hat keine Antwort`;
            if (!out.some((x) => x.fall === f.id && x.variante === v.id && x.fehler === msg)) out.push({ fall: f.id, variante: v.id, fehler: msg, schritt: 3, frage: frage.id, offen: true });
          }
        }
      }
      // solche Codes überspringt das Spiel – der Fall käme nie
      if (gesperrt && !spielbar) {
        const offen = fragenGegenSperre(schema, kap, gesperrt.ant);
        const texte = fragenImAblauf(schema, kap, gesperrt.ant).filter(({ frage }) => offen.includes(frage.id)).map(({ frage }) => `„${frage.text}“`);
        out.push({
          fall: f.id,
          variante: v.id,
          fehler: `Aus den Antworten ergibt sich der Code ${gesperrt.code}, der im Spiel nicht vorkommt – ${texte.length ? `lege die Antwort auf ${texte.slice(0, 2).join(" oder ")} fest` : "ändere eine Antwort oder das Thema"}`,
          schritt: 3,
          frage: offen[0],
        });
      }
    }
  }
  return out.filter((b, i) => out.findIndex((x) => x.variante === b.variante && x.fehler === b.fehler) === i);
}

// ------------------------------------------------------------------ Texte auf Widersprüche prüfen

/** Bedingung „[variante=B,ort=wohnung]“ → { variante: ["B"], ort: [...] } (mit „!“ = nicht) */
function bedingungen(t: string): { key: string; nicht: boolean; werte: string[] }[] {
  const m = t.match(/^\[([^\]]*)\]/);
  if (!m) return [];
  return m[1].split(",").map((teil) => {
    const [id, w = ""] = teil.split("=").map((x) => x.trim());
    return { key: id.replace(/!$/, ""), nicht: id.endsWith("!"), werte: w.split("|").map((x) => x.trim()) };
  });
}

/** gilt der Text (auch) in diesem Ausgang? */
function giltIn(t: string, varId: string): boolean {
  return bedingungen(t).every((b) => b.key !== "variante" || (b.werte.includes(varId) !== b.nicht));
}

const ohneKlammer = (t: string) => t.replace(/^\[[^\]]*\]\s*/, "").toLowerCase();

/** Gegensatzpaare: kommt beides im selben Ausgang vor, widerspricht sich der Fall */
const GEGENSATZ: [RegExp, RegExp, string][] = [
  [/\b(blass|bleich|grau im gesicht|ganz grau|weiß im gesicht|kreidebleich)/, /\b(rot im gesicht|hochrot|rosig|normale farbe)/, "blass und zugleich rot/normal im Gesicht"],
  [/\b(schwitzt|verschwitzt|nass geschwitzt|klatschnass|kaltschwei)/, /\b(schwitzt nicht|trocken(e)? haut)/, "schwitzt und schwitzt nicht"],
  [/\b(spritzt|blutet (ganz )?stark|blutet wie verrückt|alles voller blut)/, /\b(blutet (nur )?(ein bisschen|leicht|kaum)|spritzt nicht|kaum blut)/, "starke und schwache Blutung"],
  [/\b(bewusstlos|reagiert (gar )?nicht|rührt sich nicht|nicht wach zu kriegen|krieg (ihn|sie) nicht wach)/, /\b(redet|erzählt|sagt,|antwortet|jammert|klagt)/, "reagiert nicht, redet aber"],
  [/\b(atmet nicht|keine atmung)/, /\b(atmet (ganz )?normal|atmet ruhig)/, "atmet nicht und atmet normal"],
  [/\b(in der kurve)/, /\b(gerade(n)? strecke)/, "Kurve und gerade Strecke"],
];

const ZEIT = /\b(seit (ungefähr |etwa |circa |ca\. )?(einer|zwei|drei|\d+|zehn|zwanzig|dreißig|einer halben|einer viertel) ?(minute|minuten|stunde|stunden|viertelstunde)|vor (ungefähr |etwa )?(einer|zwei|drei|\d+|zehn|zwanzig|einer halben) ?(minute|minuten|stunde|stunden)|um \d{1,2}(:\d\d)? uhr)/;
const REDEN = /\b(sagt|redet|erzählt|antwortet|jammert|klagt|fragt|schreit|ruft)\b/;
const SICHT = /\b(blass|bleich|blau|grau im gesicht|schwitzt|atmet|röchelt|lippen)\b/;
const BEKANNTE_KEYS = new Set(["variante", "ort", "selbst", "wissen", "anrufer", "anrufer_typ"]);

/** „Mein Mann“, „Meine Mutter“: So redet nur ein bestimmter Anrufer; für alle anderen passt {P} */
const FESTE_PERSON: [RegExp, string[], string?][] = [
  [/\bmein(?:en|em)? (?:ehe)?mann\b/, ["partner"], "m"],
  [/\bmeine[rn]? (?:ehe)?frau\b/, ["partner"], "w"],
  [/\bmein(?:en|em)? (?:sohn|bub)\b/, ["eltern"], "m"],
  [/\bmeine[r]? tochter\b/, ["eltern"], "w"],
  [/\bmein(?:em)? (?:kind|baby)\b/, ["eltern"]],
  [/\bmein(?:en|em)? (?:vater|papa|opa)\b/, ["kind", "fern"], "m"],
  [/\bmeine[r]? (?:mutter|mama|oma)\b/, ["kind", "fern"], "w"],
  [/\bmein(?:en|em)? \S*(?:kollege|nachbar|freund)n?\b/, ["kollege", "nachbar", "begleiter"], "m"],
  [/\bmeine[r]? \S*(?:kollegin|nachbarin|freundin)\b/, ["kollege", "nachbar", "begleiter"], "w"],
];
/** So redet nur der Patient selbst */
const ICH_SATZ = /\bich (?:hab|habe|bin) (?:mich|mir)\b|\bmir (?:tut|ist (?:so )?(?:schlecht|schwindlig|übel))|\bich (?:krieg|bekomm)e? (?:so )?(?:schlecht|keine) luft|\bmein(?:e|en)? (?:genick|kopf|bauch|finger|fuß|arm|bein|hand)\b/;

/** Kann der Satz von einem Anrufer kommen, zu dem er nicht passt? */
function satzPasstNicht(f: FallVorlage, satz: string): string | null {
  const bed = bedingungen(satz);
  const text = ohneKlammer(satz);
  const typen = f.anrufer.filter((t) => t !== "selbst" && bed.every((b) => (b.key === "anrufer_typ" ? b.werte.includes(t) !== b.nicht : true)));
  for (const [re, erlaubt, g] of FESTE_PERSON) {
    const m = re.exec(text);
    if (!m) continue;
    const falsch = typen.some((t) => !erlaubt.includes(t));
    const geschlecht = g && f.geschlecht !== g && !bed.some((b) => b.key === "geschlecht" && !b.nicht && b.werte.join() === g);
    if (falsch || geschlecht) return `„${m[0]}“ passt nicht zu jedem Anrufer dieses Falls`;
  }
  const ich = ICH_SATZ.exec(text);
  if (ich && typen.length) return `„${ich[0]}“ sagt nur der Patient selbst`;
  return null;
}

/**
 * Weiche Prüfung der Texte (Hinweise für den Fall-Editor): Widersprüche innerhalb eines Ausgangs,
 * Zeitangaben außerhalb von „seit wann“, Reden trotz Bewusstlosigkeit, Befunde trotz „sieht ihn nicht“,
 * Ausgänge, die sich im Gespräch nicht unterscheiden.
 */
export function fallHinweise(f: FallVorlage): FallBefund[] {
  const out: FallBefund[] = [];
  const add = (fehler: string, variante?: string, schritt = 2) => {
    if (!out.some((x) => x.fehler === fehler && x.variante === variante)) out.push({ fall: f.id, variante, fehler, schritt });
  };
  const fakten = [...(f.geschehen ?? []), ...(f.details ?? [])].filter((t) => t.trim());
  const alleTexte = [...fakten, ...f.hergang, ...(f.hergangIch ?? []), ...f.stelle, ...(f.verlauf ?? [])];
  const ids = new Set(f.varianten.map((v) => v.id));
  for (const t of alleTexte) {
    for (const b of bedingungen(t)) {
      if (!BEKANNTE_KEYS.has(b.key) && !/^[a-z_0-9]+$/.test(b.key)) add(`unbekannte Bedingung „[${b.key}…]“ in „${t.slice(0, 50)}…“`);
      if (b.key === "variante") for (const w of b.werte) if (!ids.has(w)) add(`Bedingung nennt den Ausgang „${w}“, den es nicht gibt`);
    }
  }
  // Erster Satz passt zu jedem Anrufer?
  for (const s of f.spezial ? [] : f.hergang) {
    const x = satzPasstNicht(f, s);
    if (x) add(`Erster Satz „${ohneKlammer(s).slice(0, 50)}…“: ${x} – mit {P} passt er immer, oder eine Bedingung wie [anrufer_typ=partner] davor`);
  }
  if (f.anrufer.includes("selbst") && !f.hergangIch?.length && f.hergang.some((s) => /\{(?:er|ihn|ihm|sein\w*)\}/i.test(s))) add("Der Patient kann selbst anrufen, aber es fehlt ein Satz in der Ich-Form");
  // Anrufer passen zum Alter?
  const [amin, amax] = f.alter;
  if (f.anrufer.includes("eltern") && amin >= 45) add("Eltern als Anrufer, aber der Patient ist mindestens 45");
  if (f.anrufer.includes("kind") && amax < 30) add("Sohn/Tochter als Anrufer, aber der Patient ist höchstens 30");
  if (f.anrufer.includes("lehrer") && amin >= 20) add("Lehrer/in als Anrufer, aber der Patient ist erwachsen");
  if (f.orte.some((o) => o === "schule") && f.tageszeit === "nacht") add("Schule, aber nur nachts", undefined, 1);
  // Wissensstufen: nur Antworten, die der Fall auch kennt
  const bekannt = new Set([...Object.keys(f.fest ?? {}), ...f.varianten.flatMap((v) => Object.keys(v.fest ?? {})), ...Object.keys(f.extra ?? {}), "seit", "alter", "geschlecht"]);
  for (const x of [...(f.wissen?.ungefaehr ?? []), ...(f.wissen?.unbekannt ?? [])]) {
    const id = ohneKlammer(x);
    if (!bekannt.has(id) && !/^(diabetiker|epilepsie|herz_vg|herzleiden|blutverduenner|vg_schlaganfall|vg_tia|psych_vorerkrankung|aneurysma|bluter|lungenerkrankung|drogen_12h|drogen_welche|kokain|aelter6h)$/.test(id)) add(`Wissensstufe für „${id}“, aber der Fall hat dazu keine Antwort`, undefined, 3);
  }
  for (const t of fakten) if (ZEIT.test(ohneKlammer(t))) add(`Zeitangabe im Text „${ohneKlammer(t).slice(0, 60)}…“ – die Zeit kommt aus „seit wann“ (Minuten); sonst widerspricht sie sich`);
  for (const s of f.stelle) if (/\b(stock|stiege|tür \d|hausnummer)\b/i.test(ohneKlammer(s))) add(`Stelle „${ohneKlammer(s)}“ nennt Stockwerk/Tür – das erzeugt das Programm, sonst widerspricht es sich`, undefined, 1);
  const doppelt = fakten.map(ohneKlammer).filter((t, i, l) => l.indexOf(t) !== i);
  for (const d of new Set(doppelt)) add(`doppelter Text „${d.slice(0, 50)}…“`);
  // je Ausgang: was gilt gemeinsam?
  const aktiv = f.varianten.filter((v) => v.p > 0);
  for (const v of aktiv) {
    const texte = [...fakten, ...f.hergang].filter((t) => giltIn(t, v.id)).map(ohneKlammer);
    for (const [a, b, was] of GEGENSATZ) {
      const ta = texte.find((t) => a.test(t));
      const tb = texte.find((t) => b.test(t) && !a.test(t));
      if (ta && tb) add(`Widerspruch (${was}): „${ta.slice(0, 45)}…“ ↔ „${tb.slice(0, 45)}…“`, aktiv.length > 1 ? v.id : undefined);
    }
    const bw = (v.fest?.bw ?? f.fest?.bw) as string | string[] | undefined;
    if (bw === "nein") {
      const t = texte.find((x) => REDEN.test(x) && !/\b(niemand|keiner|nicht mehr|nichts)\b/.test(x) && !/\b(du |ich )/.test(x));
      if (t) add(`bewusstlos, aber im Text redet {er}: „${t.slice(0, 50)}…“`, aktiv.length > 1 ? v.id : undefined);
    }
    // „es blutet so stark!“ und später auf die Frage „Nein.“
    const fest = { ...(f.fest ?? {}), ...(v.fest ?? {}) } as Record<string, unknown>;
    const starkBlut = fest.blutung_stark === "nein" && texte.find((x) => /blutet (?:so |ganz |sehr )?stark|stark blutet|hört nicht auf zu bluten|alles (?:ist )?voller blut/.test(x));
    if (starkBlut) add(`Text sagt starke Blutung, die Antwort auf „Blutet es stark?“ ist aber nein: „${starkBlut.slice(0, 50)}…“`, aktiv.length > 1 ? v.id : undefined);
    const schlechtLuft = fest.at === "normal" && texte.find((x) => /(?:krieg|bekomm)\S* (?:ganz |so )?(?:schlecht|keine|kaum) luft/.test(x));
    if (schlechtLuft) add(`Text sagt Atemnot, die Atmung ist aber als normal hinterlegt: „${schlechtLuft.slice(0, 50)}…“`, aktiv.length > 1 ? v.id : undefined);
  }
  if (f.ohneSicht) {
    const t = fakten.map(ohneKlammer).find((x) => SICHT.test(x) && !/\b(hörst|hört|am telefon|gesagt)\b/.test(x));
    if (t) add(`„sieht ihn nicht“, aber der Text beschreibt, wie er aussieht: „${t.slice(0, 50)}…“`);
  }
  if (aktiv.length > 1) {
    const unterscheidbar = (v: FallVariante) => !!v.fest || !!v.verlauf?.some((e) => e.text) || alleTexte.some((t) => bedingungen(t).some((b) => b.key === "variante" && b.werte.includes(v.id)));
    const gleich = aktiv.filter((v) => !unterscheidbar(v));
    if (gleich.length > 1) add(`Ausgänge ${gleich.map((v) => v.id).join(", ")} klingen am Telefon gleich – wenn das so gewollt ist (Unterschied erst vor Ort), passt es; sonst Texte mit [variante=…] oder eigene feste Antworten ergänzen`, undefined, 3);
  }
  // gilt ein Hinweis für jeden Ausgang, steht er nur einmal da (ohne Ausgang)
  const zusammen: FallBefund[] = [];
  for (const b of out) {
    if (b.variante && aktiv.length > 1 && aktiv.every((v) => out.some((x) => x.variante === v.id && x.fehler === b.fehler))) {
      if (!zusammen.some((x) => !x.variante && x.fehler === b.fehler)) zusammen.push({ fall: b.fall, fehler: b.fehler, schritt: b.schritt });
    } else zusammen.push(b);
  }
  return zusammen;
}
