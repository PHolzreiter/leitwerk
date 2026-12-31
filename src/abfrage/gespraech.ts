/**
 * Notrufgespräch: Fragen der Leitstelle an den Anrufer schicken und seine Antwort holen –
 * mit KI (Ollama) oder, wenn keine KI läuft, mit einfachen Antworten aus der „Wahrheit“.
 * Läuft auf dem Rechner des Gesprächsführers; Ergebnisse gehen über sim.call an alle.
 */
import { leitungFuer } from "./leitung";
import { store } from "../data/store";
import { sim, type Einsatz } from "../sim/engine";
import { adresseGesagt, antwortOhneKi, freiOhneKi, istVerletzt, anruferAlter, patientW, stelleOhneKi, zeitOhneKi, EMOTIONEN, panikStufe, stimmBild, stimmKlang, erinnerung, werText, ersterSatzOhneKi, istBekannt, sprachFilter, systemPrompt, zusammenfassungPruefen, type AnrufKontext } from "./anrufer";
import { kiBereit, kiPrefs, kiStatus, type KiNachricht } from "./ki";
import { hochdeutsch, kiAntwortNeu, nachrichtArt, ohneVorspann } from "./runde";
import { liveAktiv, liveFrage, liveSperren, liveSprechen, livePrefs, sitzungDa, sitzungFuer, type LiveErgebnis, type SitzungOpt } from "./liveKi";
import { inTauri } from "../platform";
import { type Frage } from "./schema";
import { anruferSagt, satzSprecher, systemAnsage } from "../ui/sprache";
import { ohnePatientWort } from "./sprechfrage";
import { ist } from "./themen";
import { buchstabiert, fragtSchreibweise, namensTeil } from "./buchstabieren";
import { antwortKern, antwortPruefen, anweisungKern, anweisungPruefen, frageZu, ichSagt, kernAntwort, kernFuerFrage, schemaFrageZu, themaFrage, themenErkennen, themenZuFeld, type AnweisungKern, type Kern, type Thema } from "./verstehen";
import { ABLOESE, aktiveAbweichungen, BAUSTEINE, fuellePerson, helferDa, LAUTSPRECHER } from "./anleitungen";

/** Welche Schemafragen in diesem Notruf schon gestellt wurden (die Formulierung wechselt) */
const gefragt = new Map<string, Set<string>>();
function schonGefragtId(e: Einsatz, f: Frage | undefined): boolean {
  return !!f && !!gefragt.get(e.id)?.has(f.id);
}

/** für Vergleiche: klein, ohne Satzzeichen */
function normFrage(t: string): string {
  return t.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-zäöüß0-9 ]/g, " ").replace(/\s+/g, " ").trim();
}

/** Wurde diese Frage schon gestellt (und beantwortet)? */
export function schonGefragt(gespraech: { von: string; text: string }[], frage: string): boolean {
  const n = normFrage(frage);
  if (!n) return false;
  // die gerade gestellte Frage steht evtl. schon als letzte Nachricht im Verlauf
  const bis = gespraech.length && gespraech[gespraech.length - 1].von === "leitstelle" && normFrage(gespraech[gespraech.length - 1].text) === n ? gespraech.length - 1 : gespraech.length;
  for (let i = 0; i < bis; i++) {
    const m = gespraech[i];
    const alt = m.von === "leitstelle" ? normFrage(m.text) : "";
    // nur Satzzeichen („???“) war keine Frage
    if (alt && (alt.startsWith(n) || n.startsWith(alt)) && gespraech.slice(i + 1, bis).some((x) => x.von === "anrufer")) return true;
  }
  return false;
}

/** Feste Antwort auf eine wiederholte Frage („Wie gesagt: …“) – Namen und Hauptwörter bleiben groß */
export function wieGesagt(a: string): string {
  // „Das weiß ich nicht genau.“ ist keine Antwort, auf die man verweisen könnte
  if (/^[^.!?]*\b(weiß ich [^.!?]*nicht|ich weiß [^.!?]*nicht|keine Ahnung|wie bitte)/i.test(a)) return a;
  const klein = /^(Er|Es|Ich|Wir|Das|Der|Die|Den|Dem|Ja|Nein|Mein|Meine|Ein|Eine|Kein|Keine|Da|Hier|Um|So|Bei|Im|In|Ins|Nach|Zu|Zum|Zur|Auf|Am|An|Seit|Vor|Nur|Nicht|Ganz)(?=[\s,])/.test(a);
  return `Wie gesagt: ${klein ? a.charAt(0).toLowerCase() + a.slice(1) : a}`;
}

export const ERÖFFNUNG = "Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?";

/** Hat der Anrufer schon vor dem jetzigen Rückruf etwas gesagt? */
function vorherGesprochen(e: Einsatz): boolean {
  const g = e.anruf?.gespraech ?? [];
  const jetzt = g.map((m) => m.von === "system" && /^Rückruf durch/.test(m.text)).lastIndexOf(true);
  return g.slice(0, Math.max(0, jetzt)).some((m) => m.von === "anrufer");
}

export function kontext(e: Einsatz): AnrufKontext | null {
  const w = e.wahr.abfrage;
  const schema = store.schema;
  if (!w || !schema || !e.anruf) return null;
  return {
    schema,
    anrufer: w.anrufer,
    kapitel: w.kapitel,
    // Fallgeschichte: weitere Antworten (auch zu Fragen anderer Kapitel); die des Schemas haben Vorrang
    wahrheit: { ...(w.szenario?.zusatz ?? {}), ...w.antworten, ...(w.roh ?? {}) },
    lage: w.lage,
    adresse: e.meldung.adresse,
    patientAlter: e.wahr.patientAlter,
    versuche: e.anruf.versuche,
    rueckrufDurchLeitstelle: e.anruf.rueckruf,
    schonGesprochen: e.anruf.rueckruf && vorherGesprochen(e),
    adresseGeprueft: e.adressePruefen && e.anruf.rueckruf && vorherGesprochen(e) && !w.ortUnbekannt ? (e.meldung.adresseFalsch ? "falsch" : "richtig") : undefined,
    ortUnbekannt: !!w.ortUnbekannt,
    szenario: w.szenario,
    verlauf: w.verlauf,
    massnahmen: w.massnahmen,
    anleitungGesagt: w.anleitungGesagt,
  };
}

/** Läuft gerade eine Antwort? (pro Einsatz nur eine gleichzeitig) */
const laufend = new Set<string>();
export function antwortetGerade(id: string): boolean {
  return laufend.has(id);
}

/** Fragt die Leitstelle nach dem Einsatzort? („Wo tut es weh?“ und „Wo liegt er?“ sind etwas anderes) */
function fragtNachOrt(t: string): boolean {
  if (WO_WEH.test(t)) return false;
  return /notfallort|einsatzort|adresse|hausnummer|\bwohin\b|\bwo\b[^.?!]*\b(sind sie|seid ihr|befinden sie|sind wir|ist das|ist es|ist der notfall|ist der unfall|genau ist|passiert|geschehen|müssen wir hin|hin(kommen|fahren)?|wohnen|wohnt)\b|welche[rmns]? (ort|gemeinde|straße|stadt|ortschaft)|^(und )?wo( genau)?[?.! ]*$/i.test(t);
}
/** „Wo tut es weh?“, „Wo ist er verletzt?“, „Welche Stelle blutet?“ */
const WO_WEH = /(\bwo(ran)?\b|\bwelche[rmns]? (stelle|seite|körper\w*|arm|bein|hand|fuß))[^.?!]*(\bweh|schmerz|verletz|blute|blutung|wunde|gebroch|gestochen|gebissen|getroffen|geschnitten)/i;
/** „Hallo?“, „Hören Sie mich?“, „Sind Sie noch dran?“ */
const HALLO = /^(hallo|hören sie( mich)?|können sie mich (hören|verstehen)|verstehen sie mich|sind sie noch (da|dran|am telefon))\b[^a-zäöü]*(hören sie mich|sind sie noch (da|dran))?[?.! ]*$/i;
/** Einzelne Vorerkrankung in der Frage → Feld der Abfrage */
const KRANKHEIT: [RegExp, string][] = [
  [/zuckerkrank|diabet|\bzucker\b/i, "diabetiker"],
  [/epilep/i, "epilepsie"],
  [/infarkt/i, "herz_vg"],
  [/\bherz/i, "herzleiden"],
  [/asthma|copd|\blunge/i, "lungenerkrankung"],
  [/schlaganfall/i, "vg_schlaganfall"],
  [/blutverdünn|marcoumar/i, "blutverduenner"],
];

/** Eine einzelne getippte Frage ohne KI beantworten (null: nicht verstanden) */
function freieAntwort(k: AnrufKontext, t: string): string | null {
  const x = k.anrufer;
  const f = t.toLowerCase();
  const sz = k.szenario;
  const wahr = (id: string) => k.wahrheit[id] !== undefined && k.wahrheit[id] !== null;
  const ihm = patientW(k) ? "ihr" : "ihm";
  const satz = (s: string) => `${s.charAt(0).toUpperCase()}${s.slice(1)}${/[.!?…]$/.test(s) ? "" : "."}`;
  const klein = (s: string) => `${s.charAt(0).toLowerCase()}${s.slice(1)}`;
  const erzaehl = () => antwortOhneKi(k, { id: "schilderung", typ: "text", text: t } as Frage);
  /** „Hat er sich verletzt?“ – steht es nicht fest, erzählt der Anrufer, was passiert ist */
  const verletzt = () => {
    const ja = istVerletzt(k);
    if (ja === null) return erzaehl();
    if (!ja) return x.selbst ? "Nein, verletzt bin ich nicht." : `Nein, verletzt ist ${patientW(k) ? "sie" : "er"} nicht.`;
    const wo = stelleOhneKi(k, true);
    return wo ? `Ja, ${klein(wo)}` : `Ja. ${erzaehl()}`;
  };
  if (/wer (spricht|ruft|ist (da|dran|am telefon)|sind sie)|mit wem (spreche|rede)|wie heißen sie|(ihr|ihren) name/.test(f)) return werText(x);
  // Schlüsselsafe der Rufhilfe
  if (/schlüssel|\bsafe\b/.test(f) && (wahr("rh_safe_ort") || wahr("rh_safe_nr"))) {
    const id = /nummer|code|zahl/.test(f) && wahr("rh_safe_nr") ? "rh_safe_nr" : wahr("rh_safe_ort") ? "rh_safe_ort" : "rh_safe_nr";
    return satz(String(k.wahrheit[id]));
  }
  if (/schlüssel|\bsafe\b/.test(f)) return "Von einem Schlüssel weiß ich nichts.";
  if (WO_WEH.test(f)) {
    const verletzung = /verletz|wunde|blut|gebroch|gestochen|gebissen|getroffen|geschnitten/.test(f);
    // Nasenbluten hat eine Stelle, ist aber keine Verletzung
    const wo = /verletz|gebroch/.test(f) && istVerletzt(k) === false ? null : stelleOhneKi(k, verletzung);
    if (wo) return wo;
    if (!verletzung || istVerletzt(k) !== false) return erzaehl();
    return x.selbst ? "Eine Verletzung hab ich nicht." : "Eine Verletzung seh ich nicht.";
  }
  if (/\bwo\b[^.?!]*\b(liegt|sitzt|steht|befindet|ist)\b[^.?!]*\b(er|sie|der patient|die patientin|die person|der verletzte|die verletzte)\b/.test(f) && !/\bsind sie\b|\bist (das|es)\b/.test(f) && sz?.stelle && !k.adresseGeprueft) return satz(sz.stelle);
  // Stock, Tür, Zufahrt: vor „Nummer“ und „Adresse“ („Welche Türnummer?“)
  if (/\b(stock|stockwerk|etage|stiege|top|lift|aufzug|zufahrt|eingang|haustür|tür|türnummer|wohnung(snummer)?)\b/.test(f) && !/aufmachen|aufsperren|öffnen/.test(f)) {
    if (sz?.umgebung.length) return satz(ichSagt(sz.umgebung.join(", ")));
    return sz && !["wohnung", "haus", "pflegeheim", "arzt"].includes(sz.ortArt) ? `Das gibt es hier nicht, wir sind ${sz.stelle}.` : "Das weiß ich nicht genau.";
  }
  if (fragtNachOrt(f)) return antwortOhneKi(k, { id: "ort_adresse", typ: "text", text: t } as Frage);
  if (/telefonnummer|handynummer|rückruf|nummer|erreichbar|erreichen/.test(f)) return x.nummer;
  if (/sind sie[^.?!]*\b(bei(m)?|neben|direkt|vor ort)\b|sehen sie (ihn|sie|den|die)\b/.test(f)) {
    if (x.selbst) return "Es geht um mich selbst.";
    return sz?.ohneSicht || x.typ === "fern" || String(k.wahrheit.anrufer ?? "") === "3" ? `Nein, ich bin nicht bei ${ihm}.` : `Ja, ich bin bei ${ihm}.`;
  }
  if (/brauchen sie[^.?!]*(hilfe|rettung|notarzt)|können wir (ihnen )?helfen|wie (kann|können) (ich|wir) (ihnen )?helfen/.test(f)) {
    const keiner = ["keine", "nein_sicher"].includes(String(k.wahrheit.verletzte ?? ""));
    return keiner ? "Nein, es ist keiner verletzt." : `Ja, bitte! ${erzaehl()}`;
  }
  if (/sind sie (selbst |selber |auch )*verletzt/.test(f)) {
    if (!x.selbst) return "Nein, mir fehlt nichts.";
    return verletzt();
  }
  const krank = KRANKHEIT.find(([re, id]) => re.test(f) && wahr(id));
  if (krank) return antwortOhneKi(k, frageZu(k, krank[1]));
  // Themen (Atmung, Bewusstsein, Zeit, Vorerkrankungen …) wie beim Gespräch mit KI
  const themen = themenErkennen(t);
  const saetze: string[] = [];
  for (const thema of themen.slice(0, 2)) {
    const sf = themaFrage(k, thema);
    if (thema === "zeit") saetze.push(zeitOhneKi(k));
    else if (sz?.ohneSicht) saetze.push(kernAntwort(k, [thema], antwortKern(k, [thema])));
    else if (thema === "verletzung") saetze.push(/gebroch|\bbruch|fehlstell|verformt|verrenkt|steht .* ab/.test(f) ? (wahr("fehlstellung") ? freiOhneKi(k, frageZu(k, "fehlstellung")) : "Das weiß ich nicht genau.") : verletzt());
    else if (thema === "sprechen" && (k.wahrheit.bw === "nein" || (k.wahrheit.bw === "getruebt" && !wahr("sprachschw")))) saetze.push(antwortOhneKi(k, frageZu(k, "bw")));
    // verwaschene Sprache (Schlaganfall, Alkohol) hat nichts mit der Luft zu tun
    else if (thema === "sprechen" && k.wahrheit.fast_sprache === "ja") saetze.push(freiOhneKi(k, frageZu(k, "fast_sprache")));
    else if (thema === "sprechen" && /verwasch|undeutlich|lallt|redet (so |ganz )?komisch/i.test(erzaehl())) saetze.push(erzaehl());
    else if (sf) saetze.push(freiOhneKi(k, sf));
    else saetze.push(kernAntwort(k, [thema], antwortKern(k, [thema])));
  }
  if (saetze.length) return [...new Set(saetze)].join(" ");
  if (/passiert|geschehen|was ist\b|was los|was gibt|was fehlt|was hat (er|sie)\b|was haben sie|worum geht|wie geht('s| es)/.test(f)) return erzaehl();
  // sonst die passendste Frage der Abfrage (gemeinsame Wörter)
  const beste = schemaFrageZu(k, t);
  if (beste) return freiOhneKi(k, beste);
  if (/schmerz|\bweh\b/.test(f)) {
    // „Wie stark …?“, „Strahlt der Schmerz aus?“: Die Stelle ist darauf keine Antwort
    if (/\bwie\b|stark|schlimm|strahl|skala|\bzieh/.test(f)) return null;
    const wo = stelleOhneKi(k, false);
    if (/^(und )?(was|welche)\b/.test(f)) return wo ?? erzaehl();
    const tutWeh = /schmerz|\bweh\b|sticht|brennt|krämpf|drückt/i.test([sz?.hergang, ...(sz?.geschehen ?? []), ...(sz?.details ?? [])].join(" "));
    return !tutWeh && !istVerletzt(k) ? "Das weiß ich nicht genau." : wo ? `Ja, ${klein(wo)}` : tutWeh ? "Ja." : "Das weiß ich nicht genau.";
  }
  if (/name/.test(f)) return x.name;
  return null;
}

function einfacheAntwort(k: AnrufKontext, frage: string, schemaFrage?: Frage): string {
  if (schemaFrage) return antwortOhneKi(k, schemaFrage);
  const text = hochdeutsch(frage);
  if (HALLO.test(text)) return "Ja, ich hör Sie.";
  const art = nachrichtArt(text);
  if (art === "mitteilung") return "Okay, danke.";
  if (art === "anweisung") return k.anrufer.nurBekannt ? "Verstanden, ich gebe das an die Crew weiter." : "Okay, mach ich.";
  if (art === "abschluss") return "Danke, auf Wiederhören.";
  // mehrere Fragen auf einmal: jede beantworten (höchstens drei)
  const teile = (text.match(/[^.?!]+[.?!]*/g) ?? [text]).map((t) => t.trim()).filter((t) => /[a-zäöüß]/i.test(t));
  const antworten: string[] = [];
  let hallo = false;
  for (const teil of teile) {
    if (HALLO.test(teil)) {
      hallo = true;
      continue;
    }
    if (teile.length > 1 && !["frage", "zusammenfassung"].includes(nachrichtArt(teil))) continue;
    const a = freieAntwort(k, teil.replace(/^hallo[,\s]+/i, ""));
    if (a && !antworten.includes(a) && antworten.length < 3) antworten.push(a);
  }
  if (antworten.length) return antworten.map((a, i) => (i < antworten.length - 1 && !/[.!?…]$/.test(a) ? `${a}.` : a)).join(" ");
  return hallo ? "Ja, ich hör Sie." : "Das weiß ich nicht genau.";
}

const zufallAus = (a: string[]): string => a[Math.floor(Math.random() * a.length)];

/**
 * Vorwärmen: Solange ein Notruf klingelt, lässt die KI schon die erste Antwort (auf „Wo genau ist der
 * Notfallort?“) schreiben. Dabei lädt Ollama das Modell und liest die lange Anweisung – beim Annehmen
 * ist die erste Antwort dann (fast) sofort da. Immer nur ein Anruf gleichzeitig.
 */
const vorab = new Map<string, Promise<{ text: string; quelle: "ki" | "fest" } | null>>();
let vorabLaeuft = false;
const vorabSchluessel = (e: Einsatz) => `${e.id}:${e.anruf?.versuche ?? 0}:${e.anruf?.rueckruf ? 1 : 0}`;

/** Während eines Testlaufs ruht das Vorwärmen (die KI ist mit dem Testlauf beschäftigt) */
export const testlaufStatus = { aktiv: false };

export function vorwaermen(): void {
  // Cloud-Anrufer an: die lokale KI muss nichts vorbereiten (sonst rechnet sie umsonst und bremst den Rechner)
  if (vorabLaeuft || testlaufStatus.aktiv || !kiBereit() || liveAktiv()) return;
  // alte Einträge (Anruf längst angenommen oder vorbei) wegräumen
  for (const key of vorab.keys()) {
    const e = sim.einsatz(key.split(":")[0]);
    if (!e?.anruf || !["klingelt", "aktiv"].includes(e.anruf.status)) vorab.delete(key);
  }
  const e = sim.state.einsaetze.find((x) => x.anruf?.status === "klingelt" && !!x.wahr.abfrage && !x.anruf.gespraech.some((m) => m.von === "anrufer") && !vorab.has(vorabSchluessel(x)));
  if (!e) return;
  const k = kontext(e);
  if (!k) return;
  vorabLaeuft = true;
  const quelle = { wert: "ki" as "ki" | "fest" };
  const p = anruferAntwort(e, k, ERÖFFNUNG, undefined, undefined, quelle)
    .then((text) => (text ? { text, quelle: quelle.wert } : null))
    .catch(() => null)
    .finally(() => {
      vorabLaeuft = false;
      setTimeout(vorwaermen, 0);
    });
  vorab.set(vorabSchluessel(e), p);
}

/** Schon vorbereitete erste Antwort holen (wartet, falls sie gerade noch geschrieben wird) */
async function vorabAntwort(e: Einsatz, text: string, schemaFrage?: Frage): Promise<{ text: string; quelle: "ki" | "fest" } | null> {
  if (text !== ERÖFFNUNG || schemaFrage || (e.anruf?.gespraech ?? []).some((m) => m.von === "anrufer")) return null;
  const key = vorabSchluessel(e);
  const p = vorab.get(key);
  if (!p) return null;
  vorab.delete(key);
  return p;
}

/**
 * Leitstelle fragt (frei oder per 🗨 aus dem Schema); der Anrufer antwortet.
 * onToken zeigt die KI-Antwort live an (nur beim Gesprächsführer).
 */
export async function fragen(e: Einsatz, text: string, schemaFrage?: Frage, onToken?: (t: string) => void): Promise<void> {
  const k = kontext(e);
  if (!k || laufend.has(e.id)) return;
  laufend.add(e.id);
  try {
    if (text) await sim.call("anrufNachricht", e.id, "leitstelle", text);
    const wiederholt = schonGefragtId(e, schemaFrage);
    if (schemaFrage) {
      if (!gefragt.has(e.id)) gefragt.set(e.id, new Set());
      gefragt.get(e.id)!.add(schemaFrage.id);
    }
    const quelle = { wert: "ki" as "ki" | "fest" };
    // automatische Unfallmeldung: zuerst die Ansage des Systems (Computerstimme), erst danach redet ein Mensch
    // (Rufhilfe ebenso: zuerst das Band mit Name, Alter, Adresse und Schlüsselsafe)
    if ((k.anrufer.art === "ecall" || k.anrufer.art === "rufhilfe") && k.anrufer.meldung && !e.anruf?.gespraech.some((m) => m.von === "anrufer")) {
      kiQuelleSetzen(e.id, "fest");
      await new Promise((r) => setTimeout(r, 700));
      onToken?.(k.anrufer.meldung);
      if (e.anruf?.status === "aktiv") systemAnsage(k.anrufer.meldung, e.id);
      await sim.call("anrufNachricht", e.id, "anrufer", k.anrufer.meldung, "fest");
      return;
    }
    // Cloud-Anrufer (Gemini Live): antwortet direkt mit eigener Stimme
    if (liveAktiv() && liveGeeignet(k)) {
      try {
        const r = await liveAntwort(e, k, text, schemaFrage, onToken, wiederholt);
        kiQuelleSetzen(e.id, "gemini");
        if (r.text) await sim.call("anrufNachricht", e.id, "anrufer", r.text, "ki");
        if (r.text) liveNachpruefen(e, k, text, r.text, schemaFrage);
        return;
      } catch (err) {
        // Cloud geht nicht: diese Antwort kommt von der lokalen KI
        console.warn("Gemini Live", err);
        liveFehlerMelden(e.id, String((err as Error).message ?? err));
      }
    } else kiQuelleSetzen(e.id, kiBereit() ? "lokal" : "fest");
    // fertige Sätze schon vorlesen, während die KI noch schreibt
    const sprecher = satzSprecher((satz) => e.anruf?.status === "aktiv" && anruferSagt(satz, { ...k.anrufer, emotion: EMOTIONEN[e.wahr.abfrage?.stimmung?.stufe ?? panikStufe(k.anrufer.emotion)] ?? k.anrufer.emotion }, e.id));
    const start = Date.now();
    const fertig = await vorabAntwort(e, text, schemaFrage);
    if (fertig) {
      // vorbereitet – aber der Anrufer hört erst zu: so lange, wie man den Satz zum Sprechen braucht, plus kurz Luft holen
      const sprechzeit = text.length * 65 + 600 + Math.random() * 800;
      const rest = sprechzeit - (Date.now() - start);
      if (rest > 0) await new Promise((r) => setTimeout(r, rest));
      quelle.wert = fertig.quelle;
      onToken?.(fertig.text);
      sprecher.token(fertig.text);
    }
    const antwort =
      fertig?.text ??
      (await anruferAntwort(e, k, text, schemaFrage, (t) => {
        onToken?.(t);
        sprecher.token(t);
      }, quelle, wiederholt));
    if (antwort) {
      await sim.call("anrufNachricht", e.id, "anrufer", antwort, quelle.wert);
      sprecher.ende(antwort);
    }
    // Scherzanruf: nach der Belehrung (oder wenn es zu lange dauert) legt der Anrufer auf
    if (k.szenario?.spezial === "scherz" && e.anruf?.status === "aktiv") {
      const fragenBisher = e.anruf.gespraech.filter((m) => m.von === "leitstelle").length;
      if (BELEHRUNG.test(text) || fragenBisher >= 8) await sim.call("anruferLegtAuf", e.id);
    }
  } finally {
    laufend.delete(e.id);
  }
}

/** Erster Satz des Anrufers nach dem Abheben */
export async function eroeffnen(e: Einsatz, onToken?: (t: string) => void): Promise<void> {
  await fragen(e, ERÖFFNUNG, undefined, onToken);
}

/** Frei gestellte Frage, die einer Grundfrage entspricht (Eröffnung, „Was ist passiert?“) */
function freieSchemaFrage(frage: string): Frage | undefined {
  if (frage === ERÖFFNUNG) return { id: "ort_adresse", typ: "text", text: frage } as Frage;
  // letzter Satz, ohne „okay, danke“ davor
  const teile = frage.toLowerCase().split(/[.!?]+\s*/).map((t) => ohneVorspann(t)).filter(Boolean);
  const t = (teile[teile.length - 1] ?? "").replace(/,/g, " ").replace(/\s+/g, " ").trim();
  if (/^(und )?(was ist (denn |da |eigentlich |genau )*(passiert|los|geschehen)|was genau ist (passiert|los)|was (ist )?(hat|haben) (sich )?(denn )?(passiert|ereignet)|worum geht('?s| es)|(erzählen|sagen|schildern|beschreiben) sie (mir )?(mal |bitte |kurz |doch )*(was|worum))/.test(t))
    return { id: "schilderung", typ: "text", text: frage } as Frage;
  if (/^(was|wie) (ist|lautet) (denn )?(ihre|die) (genaue )?(addresse|adresse)|^(wo|wohin) (genau )?(sind sie|ist (das|der notfallort|es|der einsatzort|die einsatzstelle))|^(ihre|die) (genaue )?adresse|^(können|könnten) sie mir (bitte )?sagen,? wo|^wo (genau )?(befinden sie sich|ist das passiert)|^(in )?welche[mn]? (ort|gemeinde|straße|stadt)/.test(t))
    return { id: "ort_adresse", typ: "text", text: frage } as Frage;
  return undefined;
}

/** Wie viele Sätze der Anrufer auf einmal sagt: auf den Einstieg und „Was ist passiert?“ nur wenig, je nach Art */
function hoechstSaetze(k: AnrufKontext, sf: Frage | undefined, erste: boolean): number {
  const stil = k.anrufer.persona?.stil ?? "normal";
  if (sf?.id === "ort_adresse" && erste) {
    // Adresse: ein Satz; mit „Bitte schnell!“ oder „Hallo, bin ich richtig?“ davor zwei
    const e = k.anrufer.persona?.einstieg;
    return e === "dringend" || e === "umschreibung" || e === "vorstellung" || k.versuche > 1 || k.rueckrufDurchLeitstelle ? 2 : 1;
  }
  if (sf?.id === "ort_adresse") return 2;
  if (sf?.id === "schilderung") return k.anrufer.persona?.wissen === "profi" ? 2 : stil === "gespraechig" ? 3 : stil === "knapp" ? 1 : 2;
  return stil === "gespraechig" ? 4 : 3;
}

/**
 * Atemnot: wer selbst kaum Luft kriegt, redet in Fetzen – kurze Wortgruppen mit „…“ dazwischen,
 * insgesamt nur wenige Wörter.
 */
export function inAtemnot(text: string): string {
  // Adresse: die muss vollständig ankommen – nur mit Pausen
  if (/\d{4}/.test(text) && /\d/.test(text.split(",")[0] ?? "")) return text.replace(/,\s*/g, " … ").replace(/[.!]$/, " …");
  // schon in Fetzen gesprochen: so lassen (nur kürzen)
  if ((text.match(/…/g) ?? []).length >= 2) {
    const w = text.replace(/[„“"]/g, "").split(/\s+/).filter(Boolean);
    const t = w.slice(0, 12).join(" ");
    return /…\s*$/.test(t) ? t : `${t.replace(/[.!?]$/, "")} …`;
  }
  // nur der Anfang: der erste Satz (ist er sehr kurz, auch der zweite), höchstens neun Wörter
  const saetze = text.replace(/[„“"]/g, "").replace(/\s*…\s*/g, " ").match(/[^.!?]+[.!?]*/g) ?? [text];
  let teil = saetze[0] ?? "";
  if (teil.split(/\s+/).filter(Boolean).length < 5 && saetze[1]) teil += ` ${saetze[1]}`;
  const woerter = teil.replace(/[.!?,;:–-]+/g, " ").split(/\s+/).filter(Boolean).slice(0, 10);
  const gruppen: string[] = [];
  let i = 0;
  while (i < woerter.length) {
    const n = 2 + Math.floor(Math.random() * 2);
    gruppen.push(woerter.slice(i, i + n).join(" "));
    i += n;
  }
  return gruppen.length ? `${gruppen.join(" … ")} …` : "… (schweres Atmen) …";
}

function atemnotSelbst(k: AnrufKontext): boolean {
  return k.anrufer.selbst && (k.wahrheit.sprachschw === "ja" || (k.wahrheit.at === "abnorm" && ist(k.kapitel, "atemnot")));
}

/**
 * Die Anweisung an die KI bleibt während eines Anrufs gleich (solange sich die Lage nicht ändert):
 * gleiche Beispiele und Eigenheiten in jeder Runde – und Ollama kann den schon gelesenen Anfang
 * wiederverwenden, statt die lange Anweisung jedes Mal neu zu lesen (spart Sekunden pro Antwort).
 */
const prompts = new Map<string, { schluessel: string; text: string }>();
function systemFuer(e: Einsatz, k: AnrufKontext): string {
  const schluessel = `${k.versuche}|${k.rueckrufDurchLeitstelle}|${k.schonGesprochen}|${k.adresseGeprueft}|${k.adresse}|${JSON.stringify(k.wahrheit)}|${(k.verlauf ?? []).length}|${(k.massnahmen ?? []).length}`;
  const p = prompts.get(e.id);
  if (p && p.schluessel === schluessel) return p.text;
  const text = systemPrompt(k);
  prompts.set(e.id, { schluessel, text });
  return text;
}

/** Nachrichten für die KI: Anweisung, bisheriges Gespräch und der Hinweis zur aktuellen Frage */
export function kiVerlauf(e: Einsatz, k: AnrufKontext, frage: string, schemaFrage: Frage | undefined, wiederholtId = false, kern?: string[], stimmung?: string): KiNachricht[] {
  const ersteAntwort = !(e.anruf?.gespraech ?? []).some((m) => m.von === "anrufer");
  const verlauf: KiNachricht[] = [{ role: "system", content: systemFuer(e, k) }];
  for (const m of e.anruf?.gespraech ?? []) {
    if (m.von === "leitstelle") verlauf.push({ role: "user", content: `Leitstelle: ${m.text}` });
    else if (m.von === "anrufer") verlauf.push({ role: "assistant", content: m.text });
  }
  // Die gerade gestellte Frage ist evtl. noch nicht im synchronisierten Verlauf
  const letzte = verlauf[verlauf.length - 1];
  if (frage && !(letzte.role === "user" && letzte.content === `Leitstelle: ${frage}`)) {
    verlauf.push({ role: "user", content: `Leitstelle: ${frage}` });
  }
  // Kurzer Hinweis an die letzte Frage hängen (wird nicht im Verlauf gespeichert)
  const zuletzt = verlauf[verlauf.length - 1];
  if (zuletzt.role === "user") {
    const sf = schemaFrage ?? freieSchemaFrage(frage);
    const g = e.anruf?.gespraech ?? [];
    const letzteAntwort = [...g].reverse().find((m) => m.von === "anrufer")?.text;
    verlauf[verlauf.length - 1] = {
      role: "user",
      content: `${zuletzt.content}\n${erinnerung(k, sf, { wiederholt: wiederholtId || schonGefragt(g, frage), letzteAntwort, art: sf ? "frage" : nachrichtArt(frage), text: frage, erste: ersteAntwort, nr: g.filter((m) => m.von === "anrufer").length, kern, stimmung })}`,
    };
  }
  return verlauf;
}

export async function anruferAntwort(
  e: Einsatz,
  k: AnrufKontext,
  frage: string,
  schemaFrage: Frage | undefined,
  onToken?: (t: string) => void,
  quelle: { wert: "ki" | "fest"; nachgebessert?: string } = { wert: "ki" },
  wiederholtId = false,
): Promise<string> {
  quelle.wert = "fest";
  // Andere Leitstelle und eCall: die erste Meldung kommt fix vom Programm
  const x = k.anrufer;
  const ersteAntwort = !(e.anruf?.gespraech ?? []).some((m) => m.von === "anrufer");
  const pause = () => new Promise((r) => setTimeout(r, 700));
  if (ersteAntwort && frage === ERÖFFNUNG && (x.art === "ecall" || x.art === "rufhilfe" || x.art === "leitstelle")) {
    await pause();
    return ersterSatzOhneKi(k);
  }
  // automatische Unfallmeldung: meldet sich niemand, bleibt es still („…“ = gewollt, kein technisches Problem)
  if ((x.art === "ecall" || x.art === "rufhilfe") && !x.sprachkontakt) {
    await pause();
    return "…";
  }
  // Flughafen-Leitstelle (nicht beim Patienten): Abfragefragen fix – Gemeldetes aus der Wahrheit, sonst „nicht gemeldet“
  if (x.nurBekannt && !(ersteAntwort && frage === ERÖFFNUNG)) {
    const sf = schemaFrage ?? freieSchemaFrage(frage);
    if (sf && !["ort_adresse", "schilderung", "anrufer", "rueckrufnummer"].includes(sf.id)) {
      await pause();
      return istBekannt(x, sf.id) ? einfacheAntwort(k, frage, sf) : (x.unbekanntSatz ?? "Das wissen wir nicht.");
    }
  }
  // Besondere Anrufe ohne Notfall
  const sp = k.szenario?.spezial;
  if (sp === "hosentasche") {
    await pause();
    return zufallAus(["(nur Rascheln, niemand antwortet)", "(Rascheln … im Hintergrund undeutliche Stimmen)", "(Stoff reibt am Mikrofon, dumpfe Schritte – sonst nichts)", "(gedämpfte Musik, Rascheln)"]);
  }
  if (sp === "scherz") {
    const n = (e.anruf?.gespraech ?? []).filter((m) => m.von === "leitstelle").length;
    if (BELEHRUNG.test(frage)) {
      await pause();
      return zufallAus(["Äh … 'tschuldigung …", "Okay, okay … sorry.", "(Kichern bricht ab) … äh … tschuldigung."]);
    }
    if (n >= 8) {
      await pause();
      return "(lautes Lachen im Hintergrund) … Tschüss!";
    }
    if (!kiBereit()) {
      await pause();
      return scherzOhneKi(Math.max(0, n - 1));
    }
  }
  // Wer selbst anruft und jetzt bewusstlos ist, kann nicht mehr antworten
  if (x.selbst && (k.wahrheit.bw === "nein" || k.wahrheit.at === "keine" || k.wahrheit.at === "agonal")) {
    await pause();
    return "(keine Antwort – man hört nur noch Geräusche)";
  }
  // … und wer selbst anruft und jetzt eingetrübt ist, bringt nur noch Laute heraus
  if (x.selbst && k.wahrheit.bw === "getruebt" && (k.verlauf ?? []).length) {
    await pause();
    return zufallAus(["(nur noch Stöhnen, keine verständliche Antwort)", "Mmh … ich … (dann nur noch schweres Atmen)", "(man hört nur noch Keuchen)"]);
  }
  // „Wie schreibt sich das?“ – buchstabieren (fest vom Programm)
  if (!schemaFrage && fragtSchreibweise(frage) && (x.art ?? "privat") !== "ecall") {
    await pause();
    const patientGemeint = /patient|\b(sein|ihr)(en)? (nach|vor)?name des|von (ihm|ihr)|der (mann|frau|bub|kind)/i.test(frage) || (!/\b(ihr(en)?|ihr) (nach|vor)?name\b|wie heißen sie/i.test(frage) && (k.verlauf ?? []).length === 0 && /\b(er|sie) heißt|heißt (er|sie)/i.test([...(e.anruf?.gespraech ?? [])].reverse().find((m) => m.von === "anrufer")?.text ?? ""));
    if (patientGemeint && !x.selbst) {
      const kennt = k.szenario && !(x.persona?.wissen === "fremd" && k.wahrheit.bw !== "ja");
      return kennt ? buchstabiert(namensTeil(frage, k.szenario!.patient.name)) : "Den Namen weiß ich nicht, tut mir leid.";
    }
    return buchstabiert(namensTeil(frage, x.name));
  }
  // Ollama evtl. erst nach dem Programmstart gestartet: Status neu holen
  if (!kiBereit() && inTauri() && kiPrefs().aktiv) await kiStatus().catch(() => null);
  if (!kiBereit()) {
    // Ohne KI: kurze Pause wie beim Sprechen, dann die passende Antwort
    await new Promise((r) => setTimeout(r, 600));
    const erste = (e.anruf?.gespraech ?? []).filter((m) => m.von === "anrufer").length === 0;
    if (erste && frage === ERÖFFNUNG) return ersterSatzOhneKi(k);
    // Anleitung: Baustein (Abweichungen, Herzdruckmassage mit Mitzählen)
    if (!schemaFrage && nachrichtArt(frage) === "anweisung" && !x.nurBekannt) {
      const an = anweisungKern(k, frage);
      if (an.typen.length || an.verbote.length) {
        anweisungMerken(e, an);
        const reaStart = an.massnahmen.some((m) => /Herzdruckmassage/.test(m));
        const rz = reaStart || reanimationLaeuft(e, k) ? reaZusatz(e, k, frage, reaStart) : null;
        const teile = [...an.fest, ...(rz?.fest ?? [])];
        const rea = reaStart || reanimationLaeuft(e, k);
        let t = teile.join(" ") || (rea ? "" : "Okay, mach ich.");
        if (rea && !zaehltMit(t)) t = t ? `${t.replace(/[.!…\s]+$/, "")} … ${zaehlFolge(reaStart)}` : zaehlFolge(reaStart);
        return t.charAt(0).toUpperCase() + t.slice(1);
      }
    }
    if (!schemaFrage && ["mitteilung", "anweisung"].includes(nachrichtArt(frage)) && reanimationLaeuft(e, k)) {
      const rz = reaZusatz(e, k, frage, false);
      const t = `${rz.fest.length ? `${rz.fest.join(" ").replace(/[.!…\s]+$/, "")} … ` : ""}${zaehlFolge()}`;
      return t.charAt(0).toUpperCase() + t.slice(1);
    }
    const a = einfacheAntwort(k, frage, schemaFrage);
    return schonGefragt(e.anruf?.gespraech ?? [], frage) ? wieGesagt(a) : a;
  }
  // Gesprächsablauf „neu“: Frage verstehen, Antwortkern bestimmen (das Programm denkt, die KI redet)
  const neu = kiPrefs().ablauf !== "klassisch";
  const art = schemaFrage ? "frage" : nachrichtArt(frage);
  let themen: Thema[] = [];
  let kern: Kern | null = null;
  let pruefFrage: Frage | undefined;
  let hinweisFrage = schemaFrage;
  if (neu && art === "frage" && !(ersteAntwort && frage === ERÖFFNUNG)) {
    const grund = schemaFrage ?? freieSchemaFrage(frage);
    if (grund && ["ort_adresse", "schilderung", "anrufer", "rueckrufnummer"].includes(grund.id)) {
      // Grundfragen: wie bisher
    } else if (schemaFrage) {
      pruefFrage = schemaFrage;
      themen = themenZuFeld(schemaFrage.id);
      kern = kernFuerFrage(k, schemaFrage);
    } else {
      themen = themenErkennen(frage);
      if (themen.length) kern = antwortKern(k, themen);
      else {
        // kein bekanntes Thema: passendste Frage der Abfrage (auch bei selbst erstellten Fällen)
        pruefFrage = schemaFrageZu(k, frage);
        if (pruefFrage) {
          hinweisFrage = pruefFrage;
          kern = kernFuerFrage(k, pruefFrage);
        }
      }
    }
  }
  // Anweisungen: geht das überhaupt, und was gilt danach?
  let anweisung: AnweisungKern | null = null;
  if (neu && art === "anweisung") {
    anweisung = anweisungKern(k, frage);
    if (!anweisung.typen.length && !anweisung.verbote.length) anweisung = null;
  }
  const stimmung = neu ? stimmungHinweis(e, k, art, frage, anweisung) : undefined;
  const pruefbar = (!!kern && (kern.saetze.length > 0 || Object.keys(kern.felder).length > 0)) || !!anweisung?.nichtMachbar.length || !!anweisung?.verbote.length;
  let kernText = anweisung ? anweisung.saetze : !hinweisFrage && kern?.saetze.length ? kern.saetze : undefined;
  // Herzdruckmassage läuft: bei allem außer Fragen wird weiter gedrückt und laut gezählt
  const reaStart = !!anweisung?.massnahmen.some((m) => /Herzdruckmassage/.test(m));
  const reaLaeuft = neu && (reaStart || (reanimationLaeuft(e, k) && !anweisung?.verbote.includes("reanimation") && (art === "anweisung" || art === "mitteilung")));
  let reaFest: string[] = [];
  if (reaLaeuft) {
    const rz = reaZusatz(e, k, frage, reaStart);
    reaFest = rz.fest;
    kernText = [...(kernText ?? []), ...rz.kern, "Du drückst weiter auf die Brust und zählst dabei laut weiter („… eins, zwei, drei, vier …“) – du hörst nicht auf."];
  }
  const verlauf = kiVerlauf(e, k, frage, hinweisFrage, wiederholtId, kernText, stimmung);
  try {
    const g = e.anruf?.gespraech ?? [];
    const frueher = g.filter((m) => m.von === "anrufer").map((m) => m.text);
    // „der Patient“ sagt kein Anrufer – auch wenn die Leitstelle so fragt
    const w = k.szenario ? k.szenario.patient.geschlecht === "w" : k.wahrheit.geschlecht === "w";
    const laie = (x.art ?? "privat") === "privat" && !x.selbst;
    const glatt = (t: string) => sprachFilter(laie ? ohnePatientWort(t, w) : t, x.sprache);
    const sf = schemaFrage ?? freieSchemaFrage(frage);
    const atemnot = atemnotSelbst(k);
    const maxSaetze = atemnot ? 2 : themen.length ? Math.min(3, hoechstSaetze(k, sf, ersteAntwort)) : hoechstSaetze(k, sf, ersteAntwort);
    const nachbearbeiten = (t: string): string => {
      let f = fuellwortDosis(ohneRollentausch(ohneFrageEcho(atemnot ? inAtemnot(t) : glatt(t), frage)), frueher, x.persona?.woerter ?? []);
      // Adresse nochmal aufgesagt, obwohl nicht danach gefragt (kommt nach der ersten Antwort vor)
      if (k.adresse && !/adresse|notfallort|\bwo\b|straße|hausnummer|ort\b/i.test(frage)) {
        const strasse = k.adresse.split(",")[0].trim().toLowerCase();
        const teile = f.split(/(?<=[.!?…])\s+/);
        if (teile.length > 1 && strasse.length > 4 && teile[0].toLowerCase().includes(strasse)) f = teile.slice(1).join(" ");
      }
      return feinschliff(f, frage, art, k, g);
    };
    // Prüfen und bei einem Widerspruch einmal neu erzeugen – mit klarer Korrektur
    const allePruefen = (a: string) => [...(kern ? antwortPruefen(k, themen, kern, a, pruefFrage, frage) : []), ...(anweisung ? anweisungPruefen(anweisung, a) : [])];
    // nur eine Gegenfrage statt einer Antwort („Wie lange braucht die Rettung noch?“) → einmal neu
    const nurGegenfrage = (a: string) => art === "frage" && !!a.trim() && a.split(/(?<=[.!?…])\s+/).every((x) => /\?\s*$/.test(x)) && !/was heißt|wie bitte|was meinen sie|wie meinen sie|bitte\?|was\?|wie\?/i.test(a);
    // Einstieg „Hallo? Bin ich bei der Rettung?“ ist gewollt eine Gegenfrage
    const halloGewollt = ersteAntwort && x.persona?.einstieg === "hallo";
    const gross = (a: string) => (/^[a-zäöü]/.test(a) ? a.charAt(0).toUpperCase() + a.slice(1) : a);
    // Test „Schnelles Gespräch“: jeder Satz wird geprüft, sobald er fertig ist, und dann gleich gesprochen.
    // Geprüft wird immer der ganze bisherige Text – der erste Widerspruch hält alles Weitere an.
    const schnell = kiPrefs().schnell && pruefbar && !atemnot && !reaLaeuft && !(!sf && nachrichtArt(frage) === "zusammenfassung");
    const t0 = Date.now();
    let roh = "";
    let frei = "";
    let halt = false;
    let tErst = 0;
    const freigeben = (stueck: string) => {
      roh += stueck;
      if (halt) return;
      const p = gross(nachbearbeiten(roh).trim());
      if (!p || !p.startsWith(frei) || allePruefen(p).length) {
        // schon Gesagtes passt nicht mehr bzw. Widerspruch: nichts mehr freigeben
        if (frei || allePruefen(p).length) halt = true;
        return;
      }
      if (nurGegenfrage(p) && !halloGewollt) return;
      const neuTeil = p.slice(frei.length).trim();
      if (!neuTeil) return;
      frei = p;
      if (!tErst) tErst = Date.now() - t0;
      // Leerzeichen am Ende: der Vorleser spricht einen Satz erst, wenn danach etwas kommt
      onToken?.(`${neuTeil} `);
    };
    // Prüfbare Antworten erst nach der Prüfung zeigen bzw. vorlesen (eine falsche soll man nie hören)
    const t = await kiAntwortNeu(verlauf, frueher, (y) => {
      if (schnell) return freigeben(y);
      if (pruefbar) return;
      if (!tErst) tErst = Date.now() - t0;
      onToken?.(atemnot ? "" : glatt(y));
    }, { pruefen: !(wiederholtId || schonGefragt(g, frage)), maxSaetze });
    quelle.wert = "ki";
    let fertig = nachbearbeiten(t);
    if (schnell && frei) {
      // schon gesprochen: dabei bleiben, nur noch geprüft Passendes anhängen
      const ganz = gross(fertig.trim());
      fertig = !halt && ganz.startsWith(frei) && !allePruefen(ganz).length ? ganz : frei;
      const rest = fertig.slice(frei.length).trim();
      if (rest) onToken?.(rest);
      zeitMerken({ frage, ersterSatz: tErst, fertig: Date.now() - t0, modus: "schnell" });
      if (anweisung) anweisungMerken(e, anweisung);
      return fertig;
    }
    // nur die Frage zurückgegeben (kommt beim kleinen Modell vor) → einfache Antwort aus den Fakten
    if (!fertig.trim()) fertig = einfacheAntwort(k, frage, schemaFrage);
    if (nurGegenfrage(fertig) && !halloGewollt) {
      const nochmal = verlauf.map((m) => ({ ...m }));
      nochmal[nochmal.length - 1].content += `\n[Korrektur nur für dich: Du hast mit einer Gegenfrage geantwortet. Beantworte zuerst die Frage der Leitstelle – wenn du es nicht weißt, sag das.]`;
      let zweite = "";
      try {
        zweite = nachbearbeiten(await kiAntwortNeu(nochmal, frueher, () => undefined, { pruefen: false, maxSaetze }));
      } catch {
        zweite = "";
      }
      const nachOrt = fragtNachOrt(frage) && !!k.adresse;
      fertig = zweite.trim() && !nurGegenfrage(zweite) ? zweite : nachOrt ? adresseGesagt(k).replace(/([^.!?])$/, "$1.") : kern?.saetze.length ? kernAntwort(k, themen, kern, pruefFrage) : "Das weiß ich nicht genau.";
      quelle.nachgebessert = "Gegenfrage statt Antwort";
    }
    if (pruefbar) {
      const probleme = allePruefen(fertig);
      if (probleme.length) {
        const nochmal = verlauf.map((m) => ({ ...m }));
        const letzte = nochmal[nochmal.length - 1];
        const richtig = anweisung ? anweisung.saetze : kern?.saetze ?? [];
        letzte.content += `\n[Korrektur nur für dich: Deine Antwort „${fertig}“ war falsch – ${probleme.join("; ")}.${richtig.length ? ` Richtig ist: ${richtig.join(" ")}` : ""} Antworte neu, kurz, in deinen eigenen Worten.]`;
        let zweite = "";
        try {
          zweite = nachbearbeiten(await kiAntwortNeu(nochmal, frueher, () => undefined, { pruefen: false, maxSaetze }));
        } catch {
          zweite = "";
        }
        if (zweite.trim() && !allePruefen(zweite).length) {
          fertig = zweite;
          quelle.nachgebessert = `neu erzeugt (${probleme.join("; ")})`;
        } else if (anweisung?.fest.length) {
          fertig = [...anweisung.fest, ...reaFest].join(" ");
          quelle.wert = "fest";
          quelle.nachgebessert = `feste Antwort (${probleme.join("; ")})`;
        } else if (kern && (kern.saetze.length || pruefFrage)) {
          fertig = kernAntwort(k, themen, kern, pruefFrage);
          quelle.wert = "fest";
          quelle.nachgebessert = `feste Antwort (${probleme.join("; ")})`;
        }
        if (atemnot && quelle.wert === "fest") fertig = inAtemnot(fertig);
      }
    }
    // falsche Zusammenfassung abgenickt? Dann widerspricht der Anrufer (das kleine Modell sagt sonst fast immer „Ja, genau“)
    if (!sf && nachrichtArt(frage) === "zusammenfassung") {
      const pr = zusammenfassungPruefen(k, frage);
      if (pr && pr.falsch.length && /^\W*(ja|genau|richtig|stimmt|jo|mhm)\b/i.test(fertig) && !/\b(nein|na|nicht|net)\b/i.test(fertig.split(/[.!?]/)[0]))
        fertig = atemnot ? "Nein … nein …" : `${zufallAus(x.sprache === "dialekt" ? ["Na, na", "Nein, nein", "Na, des stimmt net"] : ["Nein, nein", "Nein, das stimmt so nicht", "Nein, Moment"])} – ${pr.richtig || pr.falsch.join(", ")}.`;
    }
    if (reaLaeuft && !zaehltMit(fertig)) {
      const rest = fertig.replace(/\s*(okay,? )?(ich )?bleib\w* (ich )?dran\.?/i, "").replace(/[.!…\s]+$/, "").trim();
      const z = zaehlFolge(reaStart && !reanimationLaeuft(e, k));
      fertig = rest ? `${rest} … ${z}` : z.charAt(0).toUpperCase() + z.slice(1);
    }
    // nach dem Weglassen von schon Gesagtem kann der Rest klein anfangen
    if (/^[a-zäöü]/.test(fertig)) fertig = fertig.charAt(0).toUpperCase() + fertig.slice(1);
    if (pruefbar) onToken?.(fertig);
    zeitMerken({ frage, ersterSatz: pruefbar ? Date.now() - t0 : tErst || Date.now() - t0, fertig: Date.now() - t0, modus: schnell ? "schnell (Rückfall)" : "normal" });
    // ausgeführte Anweisungen merken (gelten im weiteren Gespräch)
    if (anweisung) anweisungMerken(e, anweisung);
    return fertig;
  } catch (err) {
    console.warn("KI-Antwort", err);
    return einfacheAntwort(k, frage, schemaFrage);
  }
}

/**
 * Letzter Schliff an jeder Antwort (gilt für alle Fälle):
 * Ich-Form beim Selbstanrufer, kein „Nein, weiß ich nicht“, keine erfundene Ankunftszeit,
 * keine wiederholte Durchsage, und auf „Wer spricht?“ kommt der Name.
 */
export function feinschliff(antwort: string, frage: string, art: string, k: AnrufKontext, gespraech: { von: string; text: string }[] = []): string {
  let t = antwort.trim();
  if (!t || t.startsWith("(")) return t;
  // Selbstanrufer: „Sie hat … Asthma …“ → „Ich hab … Asthma …“
  if (k.anrufer.selbst) {
    const ICH: Record<string, string> = { hat: "hab", ist: "bin", nimmt: "nehm", kann: "kann", atmet: "atme", kriegt: "krieg", braucht: "brauch", muss: "muss", hatte: "hatte", war: "war", fühlt: "fühl", spürt: "spür" };
    t = t.replace(/^(\W*)(Er|Sie) (hat|ist|nimmt|kann|atmet|kriegt|braucht|muss|hatte|war|fühlt|spürt)\b/, (_m, v: string, _p: string, verb: string) => `${v}Ich ${ICH[verb] ?? verb}`);
  }
  // „Nein, ich weiß nicht …“ – das Nein gehört da nicht hin
  t = t.replace(/^(nein|ja|na|jo),\s+(?=(ich weiß|das weiß|weiß ich|keine ahnung|das kann ich nicht sagen))/i, "");
  // Ankunftszeiten weiß nur die Leitstelle
  if (!/minute|gleich|bald|dauert/i.test(frage)) {
    const teile = t.split(/(?<=[.!?…])\s+/).filter((x) => !/^(die |der )?(rettung|rettungsdienst|notarzt|kollegen|sanitäter|sie)\b[^.?!]*\b(ist|sind|kommt|kommen|wird|werden)\b[^.?!]*\b(\d+|zehn|fünf|zwanzig|fünfzehn|paar) minuten\b/i.test(x.trim()));
    t = teile.length ? teile.join(" ") : "Okay.";
  }
  // Durchsage nicht nachplappern („Okay, der Rettungsdienst ist unterwegs.“)
  if (art === "mitteilung") {
    const w = (x: string) => x.toLowerCase().replace(/[^a-zäöüß ]/g, " ").split(/\s+/).filter((y) => y.length > 3);
    const fw = new Set(w(frage));
    const teile = t.split(/(?<=[.!?…])\s+/);
    const rest = teile.filter((x) => {
      const ww = w(x);
      return ww.length < 2 || ww.filter((y) => fw.has(y)).length / ww.length < 0.6;
    });
    if (rest.length < teile.length) t = rest.join(" ").replace(/^(okay|gut|ja),?\s*$/i, "") || "Okay, danke.";
  }
  // „Wer spricht?“ – der Name gehört dazu
  if (/wer (spricht|ruft)|wie heißen sie|ihr(en)? name|mit wem (spreche|rede)/i.test(frage) && k.anrufer.name && k.anrufer.art !== "ecall") {
    const teile = k.anrufer.name.split(/\s+/).filter((x) => x.length > 2);
    if (teile.length && !teile.some((x) => t.toLowerCase().includes(x.toLowerCase()))) {
      const atemlos = /…/.test(t) && (t.match(/…/g) ?? []).length >= 2;
      const rest = `${t.charAt(0).toLowerCase()}${t.slice(1)}`;
      t = atemlos ? `${k.anrufer.name.replace(/\s+/, " … ")} … ${rest}` : `${k.anrufer.name} – ${rest}`;
    }
  }
  void gespraech;
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/** Ausgeführte Anweisung merken: Maßnahmen (gelten weiter) und verbrauchte Abweichungen */
function anweisungMerken(e: Einsatz, an: AnweisungKern): void {
  const wa = e.wahr.abfrage;
  if (!wa) return;
  // „Hören Sie auf zu drücken“: das Drücken ist vorbei
  if (an.verbote.includes("reanimation")) wa.massnahmen = (wa.massnahmen ?? []).filter((m) => !/Herzdruckmassage/.test(m));
  if (an.verbote.includes("druck_wunde")) wa.massnahmen = (wa.massnahmen ?? []).filter((m) => !/fest auf die Wunde/.test(m));
  for (const m of an.massnahmen) if (!(wa.massnahmen ??= []).includes(m)) wa.massnahmen.push(m);
  (wa.anleitungGesagt ??= []).push(...an.benutzt);
}

/**
 * Herzdruckmassage am Telefon: was dazukommt, während gedrückt wird – einmal eine Laien-Rückfrage,
 * Schnappatmung, Lautsprecher, Erschöpfung nach einer Weile, Ablöse (wenn jemand da ist).
 * kern = für die KI, fest = so sagt es der Anrufer ohne KI.
 */
function reaZusatz(e: Einsatz, k: AnrufKontext, frage: string, start: boolean): { kern: string[]; fest: string[] } {
  const wa = e.wahr.abfrage;
  const kern: string[] = [];
  const fest: string[] = [];
  if (!wa) return { kern, fest };
  const r = (wa.rea ??= { runden: 0, gesagt: [] });
  r.runden++;
  const w = k.szenario ? k.szenario.patient.geschlecht === "w" : k.wahrheit.geschlecht === "w";
  const f = (t: string) => fuellePerson(t, w);
  const einmal = (id: string) => (r.gesagt.includes(id) ? false : (r.gesagt.push(id), true));
  const abw = new Set(aktiveAbweichungen("reanimation", k.szenario?.anleitung, {}).map(([id]) => id));
  const alt = abw.has("alt") || (k.anrufer.typ === "partner" && (k.patientAlter ?? 0) >= 75);
  // Lautsprecher (oder Festnetz: Hörer hinlegen)
  if (LAUTSPRECHER.test(frage) && einmal("lautsprecher")) {
    if (abw.has("festnetz")) {
      kern.push("Lautsprecher hast du keinen (Festnetz) – du legst den Hörer neben dich und redest laut.");
      fest.push("Ich hab kein Handy, ich leg den Hörer neben mich – ich hör Sie eh!");
    } else {
      kern.push("Du stellst das Handy auf Lautsprecher und legst es neben dich auf den Boden.");
      fest.push("Okay, Lautsprecher ist an, das Handy liegt neben mir.");
    }
  }
  // Ablöse
  if (ABLOESE.test(frage)) {
    if (helferDa(k) && einmal("abloese")) {
      kern.push(`Jemand, der da ist (${(k.anrufer.persona?.dabei ?? "").replace(/\.$/, "")}), übernimmt jetzt das Drücken – du sagst kurz, wer, und es wird weiter gezählt.`);
      fest.push("Okay, wir wechseln – jetzt drückt der andere …");
    } else if (!helferDa(k)) {
      kern.push("Es ist niemand da, der dich ablösen kann – du sagst das und drückst weiter.");
      fest.push("Ich bin allein, da ist niemand … ich mach weiter.");
    }
  }
  // einmal eine typische Rückfrage gleich am Anfang (nicht immer)
  if (start && Math.random() < 0.35 && einmal("rueckfrage")) {
    const q = BAUSTEINE.reanimation.rueckfrage ?? [];
    const t = f(q[Math.floor(Math.random() * q.length)] ?? "");
    if (t) {
      kern.push(`Du fragst dabei kurz: „${t}“`);
      fest.push(t);
    }
  }
  // Schnappatmung: macht Laien unsicher
  const schnappt = wa.antwortenAnfang?.at === "agonal" || k.wahrheit.at === "agonal";
  if (schnappt && r.runden >= 2 && einmal("schnapp")) {
    kern.push(f("{Er} macht zwischendurch so komische, schnappende Atemzüge – du fragst erschrocken, ob du trotzdem weiterdrücken sollst."));
    fest.push(f("{Er} schnappt manchmal so nach Luft – soll ich trotzdem weiterdrücken?"));
  }
  // Erschöpfung nach einer Weile (wer alt ist, früher)
  if (r.runden >= (alt ? 3 : 6) && einmal("muede")) {
    kern.push(helferDa(k) ? "Deine Arme werden schwer – du sagst, dass du bald nicht mehr kannst, und drückst weiter (abwechseln könnte jemand, der da ist)." : "Deine Arme werden schwer – du sagst, dass du bald nicht mehr kannst, drückst aber weiter.");
    fest.push(alt ? "Ich kann bald nicht mehr … ich bin selber nicht mehr so jung …" : "Ich kann bald nicht mehr … meine Arme …");
  }
  return { kern, fest };
}

/** Belehrung beim Scherzanruf („Der Notruf ist für echte Notfälle“, „das ist strafbar“) */
const BELEHRUNG = /(missbrauch|strafbar|anzeige|blockier|nicht lustig|kein spaß|kein scherz|echte notfälle|leben (retten|kosten)|ich leg (jetzt )?auf|wird verfolgt|nummer (ist )?gespeichert|ihre eltern)/i;

/** Scherzanruf ohne KI: absurde Meldung, Kichern, Widersprüche */
function scherzOhneKi(n: number): string {
  const s = [
    "Hallo, äh … (Kichern im Hintergrund) … mein Freund hat den Kopf in einem Kübel stecken, der kommt nicht mehr raus!",
    "Äh … in der … Hauptstraße? (Prusten) Nein, warte … Schulgasse!",
    "(jemand flüstert im Hintergrund: „Sag, dass er blau ist!“) … Er ist ganz blau! Also … der Kübel.",
    "Ja, voll schlimm … (Lachen) … der atmet, glaub ich …",
    "Wie alt? … Hundert! (lautes Gelächter im Hintergrund)",
    "Äh … weiß nicht … (Kichern)",
    "(Getuschel) … ja … nein … vielleicht?",
  ];
  return s[Math.min(n, s.length - 1)] ?? s[s.length - 1];
}

/** Läuft gerade eine Herzdruckmassage (angeleitet und der Patient ist noch nicht wieder da)? */
export function reanimationLaeuft(e: Einsatz, k: AnrufKontext): boolean {
  return (e.wahr.abfrage?.massnahmen ?? []).some((m) => /Herzdruckmassage/.test(m)) && k.wahrheit.bw !== "ja" && k.wahrheit.at !== "normal" && !k.anrufer.selbst;
}

const ZAHLEN = ["eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf", "zwölf", "dreizehn", "vierzehn", "fünfzehn", "sechzehn", "siebzehn", "achtzehn", "neunzehn", "zwanzig", "einundzwanzig", "zweiundzwanzig", "dreiundzwanzig", "vierundzwanzig", "fünfundzwanzig", "sechsundzwanzig", "siebenundzwanzig", "achtundzwanzig", "neunundzwanzig", "dreißig"];
/** Zählt die Antwort mit (mindestens drei Zahlen)? */
export function zaehltMit(t: string): boolean {
  const n = t.toLowerCase().match(new RegExp(`\\b(${ZAHLEN.join("|")}|\\d{1,2})\\b`, "g"));
  return (n?.length ?? 0) >= 3;
}
/** „… sieben, acht, neun, zehn …“ – ein Stück vom Mitzählen */
export function zaehlFolge(vonAnfang = false): string {
  const start = vonAnfang ? 0 : Math.floor(Math.random() * 24);
  return `${ZAHLEN.slice(start, start + 5).join(", ")} …`;
}

const STIMMUNGEN = EMOTIONEN;
const STIMMUNG_TEXT = [
  "Du bist jetzt ruhiger und sachlich.",
  "Du bist jetzt besorgt, aber gefasst.",
  "Du bist jetzt aufgeregt und redest schneller.",
  "Du bist jetzt panisch: kurze, abgehackte Sätze.",
  "Du bist jetzt in großer Panik: du schreist fast, wiederholst dich und antwortest nur in Bruchstücken.",
  "Du bist jetzt völlig außer dir: du schreist und weinst und verstehst die Fragen kaum.",
];
/** Leitstelle beruhigt bestimmt („Hören Sie mir zu!“) */
const BERUHIGEN = /h(ö|oe)r(en)? sie mir (gut |jetzt )?zu|ganz ruhig|beruhigen sie sich|bleiben sie ruhig|atmen sie (einmal |tief )?durch|ich helfe ihnen|wir schaffen das|ich bin (bei ihnen|da)|hilfe ist (schon )?unterwegs/i;

/**
 * Stimmung im Gespräch: „Die Rettung ist unterwegs“, klare Anweisungen und bestimmtes Beruhigen helfen,
 * eine Verschlechterung oder langes Warten ohne Zusage machen unruhiger. Gibt einen Hinweis zurück, wenn sie anders ist als am Anfang.
 */
export function stimmungHinweis(e: Einsatz, k: AnrufKontext, art: string, frage: string, anweisung: AnweisungKern | null): string | undefined {
  const w = e.wahr.abfrage;
  if (!w || (k.anrufer.art ?? "privat") !== "privat") return undefined;
  const max = STIMMUNGEN.length - 1;
  const start = panikStufe(k.anrufer.emotion);
  const s = (w.stimmung ??= { stufe: start, verlauf: 0, beruhigt: false });
  const n = (k.verlauf ?? []).length;
  if (n > s.verlauf) {
    // Veränderung im Gespräch: bei einer Verschlechterung deutlich unruhiger, bei einer Besserung ruhiger
    const neu = (k.verlauf ?? []).slice(s.verlauf).join(" ").toLowerCase();
    s.stufe = /besser|wieder|atmet wieder|draußen|ausgespuckt|schreit|wach/.test(neu) ? Math.max(0, s.stufe - 1) : Math.min(max, s.stufe + (s.stufe >= 2 ? 2 : 1));
    s.verlauf = n;
  }
  const anruferN = (e.anruf?.gespraech ?? []).filter((m) => m.von === "anrufer").length;
  // Beta 83: hektische Leitstelle regt wieder auf – höchstens eine Stufe über dem Anfang, mit Pause dazwischen
  const hektik = !BERUHIGEN.test(frage) && leitstelleHektisch(e, frage);
  let hektischJetzt = false;
  if (hektik && s.stufe < Math.min(max, start + 1) && (s.hektischBei === undefined || anruferN - s.hektischBei >= 3)) {
    s.stufe += 1;
    s.hektischBei = anruferN;
    s.hektischZahl = (s.hektischZahl ?? 0) + 1;
    hektischJetzt = true;
  } else if (BERUHIGEN.test(frage) && s.stufe >= 3) s.stufe -= s.stufe >= 4 ? 2 : 1;
  else if (art === "mitteilung" && /rettung|unterwegs|kommt|schick|alarmiert|auf dem weg/i.test(frage)) {
    s.stufe = Math.max(0, s.stufe - 1);
    s.beruhigt = true;
  } else if (anweisung && !anweisung.nichtMachbar.length) s.stufe = Math.max(start >= 3 ? 1 : 0, s.stufe - 1);
  // lange keine Zusage, dass Hilfe kommt: einmal unruhiger
  else if (!s.beruhigt && anruferN === 9 && s.stufe < max && start >= 1) s.stufe += 1;
  // Sicherheitsnetz: niemand bleibt ewig außer sich – nach 5 Antworten in großer Panik fasst er sich etwas (der Einsatz scheitert nie daran)
  if (s.stufe >= 4) {
    if (s.hochSeit === undefined) s.hochSeit = anruferN;
    else if (anruferN - s.hochSeit >= 5) {
      s.stufe -= 1;
      s.hochSeit = anruferN;
    }
  } else s.hochSeit = undefined;
  if (s.stufe === start) return undefined;
  return hektischJetzt ? `${STIMMUNG_TEXT[s.stufe]} Die Leitstelle klingt hektisch – das macht dich wieder nervöser.` : STIMMUNG_TEXT[s.stufe];
}

/** Beta 83: drängende Worte der Leitstelle („Antworten Sie endlich!“) */
const HEKTISCH = /(antworten sie( mir)?( jetzt| endlich| schon)|sagen sie( es| mir| mir das)? (jetzt|endlich|schon)|wie oft (noch|denn)|ich hab(e)? (sie|ihnen )?(doch |schon |grad |gerade )?(gefragt|gesagt)|reißen sie sich|reissen sie sich|beeilen sie sich|machen sie (schon|endlich|jetzt)|jetzt mach(en sie)?( schon)?!|schneller!|los jetzt|kommen sie zum punkt)/i;

/**
 * Beta 83: Klingt die Leitstelle hektisch? Drängende Worte, viele Fragen kurz hintereinander (4 in 15 s)
 * oder der Anrufer wurde zweimal hintereinander unterbrochen.
 */
export function leitstelleHektisch(e: Einsatz, frage: string): boolean {
  if (HEKTISCH.test(frage)) return true;
  const g = e.anruf?.gespraech ?? [];
  const jetzt = Date.now();
  const kurz = g.filter((m) => m.von === "leitstelle" && typeof m.echt === "number" && jetzt - m.echt <= 15000);
  const dabei = kurz.some((m) => m.text === frage);
  if (kurz.length + (dabei ? 0 : 1) >= 4) return true;
  const antworten = g.filter((m) => m.von === "anrufer").slice(-2);
  return antworten.length === 2 && antworten.every((m) => /\s…$/.test(m.text));
}

/**
 * Füllwörter sparsam: Steht eines schon in einer der letzten beiden Antworten, in einer ganz kurzen Antwort
 * (Alter, Geschlecht …) oder mehrmals in dieser, fliegt es raus. Bedeutungstragende („jo“, „na“, „bitte“) bleiben.
 */
export function fuellwortDosis(antwort: string, frueher: string[], woerter: string[]): string {
  const weg = woerter.filter((w) => !["jo", "na", "ja ja", "okay", "bitte", "ja genau"].includes(w.toLowerCase()));
  if (!weg.length) return antwort;
  const muster = (w: string, g = "") => new RegExp(`(?<![\\wäöüß])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\wäöüß])`, `i${g}`);
  const kommt = (t: string) => weg.some((w) => muster(w).test(t));
  if (!kommt(antwort)) return antwort;
  const kurz = antwort.split(/\s+/).length <= 5;
  const zuletzt = frueher.slice(-2).some(kommt);
  const oft = weg.reduce((n, w) => n + (antwort.match(muster(w, "g"))?.length ?? 0), 0) > 1;
  if (!kurz && !zuletzt && !oft) return antwort;
  let t = antwort;
  for (const w of weg) t = t.replace(new RegExp(`[,\\s]*${muster(w).source}[,]?`, "gi"), "");
  t = t.replace(/\s+([.!?…,])/g, "$1").replace(/^[\s,.…-]+/, "").replace(/\s{2,}/g, " ").trim();
  if (!t) return antwort;
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Rückfragen, die nur die Leitstelle stellen würde („Wie geht's ihm jetzt?“, „Haben Sie Fragen dazu?“),
 * hängt das kleine Modell manchmal an – die fallen weg. Echte Anrufer-Fragen („Wie lange dauert es?“) bleiben.
 */
export function ohneRollentausch(antwort: string): string {
  const falsch = /^(kann ich (noch )?(etwas|was) für sie tun|haben sie (noch )?fragen( dazu)?|wie sagt man( das)?|wie geht.s (ihm|ihr|dem|der)\b[^?]*|was ist los|was macht ihr sonst|was ist passiert|wie geht.s weiter mit (ihm|ihr)|ist das richtig so|verstehen sie mich)\?$/i;
  const teile = antwort.split(/(?<=[.!?…])\s+/);
  while (teile.length > 1 && falsch.test(teile[teile.length - 1].trim())) teile.pop();
  return teile.join(" ");
}

/** „Wie atmet sie? Sie kriegt …“ → „Sie kriegt …“: das Modell wiederholt manchmal die Frage am Anfang */
export function ohneFrageEcho(antwort: string, frage: string): string {
  const norm = (t: string) => t.toLowerCase().replace(/[^a-zäöüß0-9 ]/g, " ").replace(/\s+/g, " ").trim();
  const nf = norm(frage.split("?")[0]);
  if (nf.length < 6) return antwort;
  const m = antwort.match(/^\s*([^?]{4,}\?)\s*(?:[–—→:-]\s*)?/);
  if (!m || norm(m[1]) !== nf) return antwort;
  const rest = antwort.slice(m[0].length).trim();
  return rest ? rest.charAt(0).toUpperCase() + rest.slice(1) : "";
}

/**
 * Probe-Gespräch (Fall-Editor): stellt dem Anrufer eines Probe-Einsatzes ein paar Fragen, ohne das Spiel zu
 * verändern. onSatz bekommt jede Nachricht (Leitstelle und Anrufer).
 */
export async function probeGespraech(e: Einsatz, fragenListe: { text: string; frage?: Frage }[], onSatz: (von: "leitstelle" | "anrufer", text: string) => void): Promise<void> {
  const k = kontext(e);
  if (!k || !e.anruf) return;
  for (const f of fragenListe) {
    e.anruf.gespraech.push({ zeit: 0, echt: Date.now(), von: "leitstelle", text: f.text });
    onSatz("leitstelle", f.text);
    const a = await anruferAntwort(e, k, f.text, f.frage);
    e.anruf.gespraech.push({ zeit: 0, echt: Date.now(), von: "anrufer", text: a });
    onSatz("anrufer", a);
  }
}

/** Zeitmessung der Anrufer-Antworten (für den Test „Schnelles Gespräch“) */
export interface AntwortZeit {
  frage: string;
  /** ms bis der erste Satz gezeigt/gesprochen wird */
  ersterSatz: number;
  /** ms bis die Antwort fertig ist */
  fertig: number;
  modus: string;
  /** von der Cloud gemeldete Tokens */
  tokens?: number;
}
export const antwortZeiten: AntwortZeit[] = [];
function zeitMerken(z: AntwortZeit): void {
  antwortZeiten.push(z);
  if (antwortZeiten.length > 100) antwortZeiten.shift();
  console.info(`[Antwortzeit]${z.tokens ? ` ${z.tokens} Tokens` : ""} ${z.modus}: erster Satz ${z.ersterSatz} ms, fertig ${z.fertig} ms – „${z.frage.slice(0, 40)}“`);
}

/** Wer hat zuletzt geantwortet? (für das kleine Symbol im Anruffenster) */
export interface KiQuelle {
  art: "gemini" | "lokal" | "fest";
  /** Gemini sollte, ist aber ausgefallen */
  ersatz?: string;
}
const kiQuellen = new Map<string, KiQuelle>();
export const kiQuelleHoerer = new Set<(id: string) => void>();
export function kiQuelleVon(id: string): KiQuelle | undefined {
  return kiQuellen.get(id);
}
function kiQuelleSetzen(id: string, art: KiQuelle["art"], ersatz?: string): void {
  kiQuellen.set(id, { art, ersatz });
  for (const f of kiQuelleHoerer) f(id);
}
/** Gemini ausgefallen: kein Popup, nur das Symbol am Rand zeigt „lokal“ mit dem Grund */
function liveFehlerMelden(id: string, t: string): void {
  kiQuelleSetzen(id, kiBereit() ? "lokal" : "fest", t);
}

/**
 * Frage als Text an den Cloud-Anrufer (Knopf, Tippen, Testlauf). Mit dem Hinweis wie bei der lokalen KI
 * (was zur Frage gehört, bei Anweisungen das Ergebnis). Die Antwort wird gleich gesprochen.
 */
export async function liveAntwort(e: Einsatz, k: AnrufKontext, text: string, schemaFrage?: Frage, onToken?: (t: string) => void, wiederholt = false): Promise<LiveErgebnis> {
  const art = schemaFrage ? "frage" : nachrichtArt(text);
  let an = art === "anweisung" ? anweisungKern(k, text) : null;
  if (!an?.typen.length && !an?.verbote.length) an = null;
  const stimmung = stimmungHinweis(e, k, art, text, an);
  const verlauf = kiVerlauf(e, k, text, schemaFrage, wiederholt, an?.saetze, stimmung ? `${stimmung} Lass es auch deine Stimme hören.` : undefined);
  const letzte = verlauf[verlauf.length - 1].content;
  const r = await liveFrage(liveOpt(e, k), letzte, onToken, text);
  zeitMerken({ frage: text, ersterSatz: r.ersterTon, fertig: r.fertig, modus: "Gemini Live", tokens: r.tokens });
  return r;
}

/** Einsätze mit Cloud-Verbindung (auch Probefälle im Testlauf, die nicht im Spiel stehen) */
const liveEinsaetze = new Map<string, Einsatz>();
const einsatzVon = (id: string): Einsatz | undefined => sim.state.einsaetze.find((y) => y.id === id) ?? liveEinsaetze.get(id);

/** Einstellungen für die Verbindung eines Notrufs zum Cloud-Anrufer */
function liveOpt(e: Einsatz, k: AnrufKontext, vorab = false): SitzungOpt {
  const id = e.id;
  liveEinsaetze.set(id, e);
  liveLageBeobachten();
  return {
    id,
    bezug: `${e.anruf?.seit ?? ""}|${k.anrufer.name}|${k.anrufer.nummer ?? ""}`,
    system: `${systemFuer(e, k)}\n${stimmBild(k.anrufer, id, k.patientAlter ?? undefined)}\n${stimmKlang(k.anrufer)}`,
    geschlecht: k.anrufer.geschlecht,
    alter: anruferAlter(k.anrufer, id, k.patientAlter),
    leitung: leitungFuer(e),
    verlauf: e.anruf?.gespraech ?? [],
    aktiv: () => {
      const x = einsatzVon(id);
      const ja = !!x?.anruf && (x.anruf.status === "aktiv" || (vorab && x.anruf.status === "klingelt"));
      if (!ja && x?.anruf?.status !== "klingelt") liveEinsaetze.delete(id);
      return !!x?.anruf && (x.anruf.status === "aktiv" || (vorab && x.anruf.status === "klingelt"));
    },
    frei: livePrefs().freisprechen,
    ereignis: (r) => void liveEreignis(id, r),
  };
}

/** Antwort, die nicht auf eine Frage per Knopf/Taste kam (Freisprechen oder von sich aus) */
async function liveEreignis(id: string, r: LiveErgebnis): Promise<void> {
  const e = einsatzVon(id);
  if (!e?.anruf || e.anruf.status !== "aktiv") return;
  const imSpiel = sim.state.einsaetze.includes(e);
  // Probefall (Testlauf): direkt ins Gespräch schreiben
  const schreiben = async (von: "leitstelle" | "anrufer", t: string) =>
    imSpiel ? sim.call("anrufNachricht", e.id, von, t, von === "anrufer" ? "ki" : undefined) : void e.anruf!.gespraech.push({ zeit: sim.state.zeit, echt: Date.now(), von, text: t, ...(von === "anrufer" ? { quelle: "ki" as const } : {}) });
  if (r.frage) await schreiben("leitstelle", r.frage);
  if (r.text) await schreiben("anrufer", r.spontan ? `${r.text}` : r.text);
  zeitMerken({ frage: r.frage || "(von sich aus)", ersterSatz: r.ersterTon, fertig: r.fertig, modus: r.spontan ? "Gemini Live (von sich aus)" : "Gemini Live (Freisprechen)", tokens: r.tokens });
  const k = kontext(e);
  if (k && r.frage && r.text && !r.unterbrochen) liveNachpruefen(e, k, r.frage, r.text, undefined, true);
}

/**
 * Nachträglich prüfen, ob die Cloud-Antwort zur Fallakte passt (gesprochen ist sie schon).
 * Passt sie nicht, bekommt der Anrufer leise eine Korrektur und verbessert sich selbst („Nein, Moment …“).
 * Anweisungen werden wie bei der lokalen KI gemerkt.
 */
export function liveNachpruefen(e: Einsatz, k: AnrufKontext, frage: string, antwort: string, schemaFrage?: Frage, gesprochen = false): string[] {
  try {
    const art = schemaFrage ? "frage" : nachrichtArt(frage);
    // gesprochen (Sprechtaste/Freisprechen): Stimmung erst jetzt nachziehen – gilt ab der nächsten Antwort
    if (gesprochen) {
      const vorher = e.wahr.abfrage?.stimmung?.stufe;
      const st = stimmungHinweis(e, k, art, frage, art === "anweisung" ? anweisungKern(k, frage) : null);
      if (st && e.wahr.abfrage?.stimmung?.stufe !== vorher) sitzungDa(e.id)?.hinweis(`[Nur für dich, nicht vorlesen: ${st} Lass es auch deine Stimme hören.]`, false);
    }
    const probleme: string[] = [];
    let richtig: string[] = [];
    if (art === "frage") {
      const grund = schemaFrage ?? freieSchemaFrage(frage);
      if (!(grund && ["ort_adresse", "schilderung", "anrufer", "rueckrufnummer"].includes(grund.id))) {
        let themen: Thema[] = [];
        let kern: Kern | null = null;
        let pruefFrage: Frage | undefined;
        if (schemaFrage) {
          pruefFrage = schemaFrage;
          themen = themenZuFeld(schemaFrage.id);
          kern = kernFuerFrage(k, schemaFrage);
        } else {
          themen = themenErkennen(frage);
          if (themen.length) kern = antwortKern(k, themen);
          else {
            pruefFrage = schemaFrageZu(k, frage);
            if (pruefFrage) kern = kernFuerFrage(k, pruefFrage);
          }
        }
        if (kern) {
          probleme.push(...antwortPruefen(k, themen, kern, antwort, pruefFrage, frage));
          richtig = kern.saetze;
        }
      }
    } else if (art === "anweisung") {
      const an = anweisungKern(k, frage);
      if (an.typen.length || an.verbote.length) {
        anweisungMerken(e, an);
        probleme.push(...anweisungPruefen(an, antwort));
        richtig = an.saetze;
      }
    }
    if (!probleme.length) return [];
    console.info("[Gemini Live] Korrektur", probleme);
    sitzungDa(e.id)?.hinweis(
      `[Korrektur nur für dich, nicht vorlesen: Deine letzte Antwort „${antwort}“ passt nicht zu dem, was wirklich ist – ${probleme.join("; ")}.${richtig.length ? ` Richtig ist: ${richtig.join(" ")}` : ""} Verbessere dich JETZT sofort von selbst, kurz und natürlich, wie ein Mensch, der sich gerade versprochen hat (z. B. „Nein, Moment – …“).]`,
      true,
    );
    return probleme;
  } catch (err) {
    console.warn("Gemini-Prüfung", err);
    return [];
  }
}

/** Lage ändert sich im laufenden Anruf: der Cloud-Anrufer meldet sich von selbst */
const lageStand = new Map<string, { verlauf: number; massnahmen: number }>();
let lageBeobachtet = false;
function liveLageBeobachten(): void {
  if (lageBeobachtet) return;
  lageBeobachtet = true;
  sim.onChange(() => {
    for (const e of new Set([...sim.state.einsaetze, ...liveEinsaetze.values()])) {
      if (e.anruf?.status !== "aktiv") continue;
      const s = sitzungDa(e.id);
      if (!s) continue;
      const k = kontext(e);
      if (!k) continue;
      const jetzt = { verlauf: (k.verlauf ?? []).length, massnahmen: (k.massnahmen ?? []).length };
      const vorher = lageStand.get(e.id);
      lageStand.set(e.id, jetzt);
      if (!vorher) continue;
      if (jetzt.verlauf > vorher.verlauf) {
        const neu = (k.verlauf ?? []).slice(vorher.verlauf).join(" / ");
        s.hinweis(`[Nur für dich, nicht vorlesen: GERADE GEÄNDERT – ${neu}. Das ist jetzt so, und es erschreckt bzw. beschäftigt dich. Sag es der Leitstelle JETZT sofort von dir aus – kurz, in deinen Worten, so wie du es gerade siehst.]`, true);
      } else if (jetzt.massnahmen > vorher.massnahmen) {
        s.hinweis(`[Nur für dich, nicht vorlesen: Was du jetzt auf Anweisung machst und weiter machst: ${(k.massnahmen ?? []).join(" ")}]`, false);
      }
    }
  });
}

/** Solo: schon beim Klingeln verbinden, damit die erste Antwort nicht auf den Aufbau wartet */
export function liveVorwaermen(e: Einsatz): void {
  if (!liveAktiv() || sitzungDa(e.id)) return;
  const k = kontext(e);
  if (!k) return;
  if (!liveGeeignet(k)) return;
  sitzungFuer(liveOpt(e, k, true));
}

/** Freisprechen: Verbindung für diesen Anruf; die Stücke vom Mikrofon gehen laufend dorthin */
export function liveFreisprechen(e: Einsatz): ((b64: string) => void) | null {
  const k = kontext(e);
  if (!k || !liveAktiv() || !livePrefs().freisprechen || e.anruf?.status !== "aktiv") return null;
  if (!liveGeeignet(k) || ansageOffen(e, k)) return null;
  const s = sitzungFuer(liveOpt(e, k));
  return (b64) => s.stueck(b64);
}

/**
 * Sprechtaste im Notruf mit Cloud-Anrufer: die Stimme der Leitstelle geht direkt an Gemini (kein Umweg über die
 * Erkennung am Rechner). Was gesagt wurde, kommt als Mitschrift zurück und steht danach im Gespräch.
 * null = wie bisher über die eigene Spracherkennung.
 */
export function liveSprechStrom(e: Einsatz, onToken?: (t: string) => void, danach?: () => void): { stueck(b64: string): void; ende(): Promise<void>; abbrechen(): void } | null {
  const k = kontext(e);
  if (!k || !liveAktiv() || laufend.has(e.id) || e.anruf?.status !== "aktiv" || livePrefs().freisprechen) return null;
  if (!liveGeeignet(k) || ansageOffen(e, k)) return null;
  const s = liveSprechen(liveOpt(e, k), onToken);
  if (!s) return null;
  laufend.add(e.id);
  let zu = false;
  const fertig = () => {
    if (zu) return;
    zu = true;
    laufend.delete(e.id);
    danach?.();
  };
  return {
    stueck: (b64) => s.stueck(b64),
    abbrechen: fertig,
    ende: async () => {
      try {
        const r = await s.ende();
        const frage = r.frage || (r.text ? "(unverständlich)" : "");
        if (frage) await sim.call("anrufNachricht", e.id, "leitstelle", frage);
        if (r.text) await sim.call("anrufNachricht", e.id, "anrufer", r.text, "ki");
        zeitMerken({ frage: frage || "(gesprochen)", ersterSatz: r.ersterTon, fertig: r.fertig, modus: "Gemini Live (Sprache)", tokens: r.tokens });
        if (!r.text && !r.frage) void import("../ui/dom").then((m) => m.toast("Nichts verstanden – bitte nochmal.", "error"));
        if (r.frage && r.text) liveNachpruefen(e, k, r.frage, r.text, undefined, true);
      } catch (err) {
        console.warn("Gemini Live (Sprache)", err);
        liveSperren();
        void import("../ui/dom").then((m) => m.toast(`${String((err as Error).message ?? err)} – bitte die Frage nochmal stellen (jetzt mit der Erkennung am Rechner)`, "error"));
      } finally {
        fertig();
      }
    },
  };
}

/** Passt der Anruf für den Cloud-Anrufer? (eCall, andere Leitstellen, Hosentaschenanrufe & Co. bleiben beim Programm) */
/** automatische Unfallmeldung, deren Ansage noch nicht lief (die kommt immer fest, nie von der Cloud) */
function ansageOffen(e: Einsatz, k: AnrufKontext): boolean {
  return (k.anrufer.art === "ecall" || k.anrufer.art === "rufhilfe") && !e.anruf?.gespraech.some((m) => m.von === "anrufer");
}

export function liveGeeignet(k: AnrufKontext): boolean {
  const art = k.anrufer.art ?? "privat";
  // automatische Unfallmeldung: nach der Ansage redet ein Mensch – aber nur, wenn sich jemand meldet
  return ((art !== "ecall" && art !== "rufhilfe") || !!k.anrufer.sprachkontakt) && art !== "leitstelle" && !k.anrufer.nurBekannt && k.szenario?.spezial !== "hosentasche";
}
