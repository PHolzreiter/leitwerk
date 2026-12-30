/**
 * Verbote am Telefon („Geben Sie ihm nichts zu trinken“): zerlegt einen Satz der Leitstelle in Teile und sagt,
 * welche davon etwas verbieten – auch ohne Satzzeichen, wie sie aus der Spracherkennung kommen.
 */

/** ja = Anleitung, nein = Verbot, bedingt = Nebensatz („wenn er nicht mehr husten kann“), der nichts verbietet */
export interface SatzTeil {
  text: string;
  art: "ja" | "nein" | "bedingt";
}

const NEIN = /\b(nicht|nichts|nix|net|ned|kein\w*|weder|niemals|nie|keinesfalls|vermeiden|verzichten|unterlassen)\b/;
/** „Hören Sie auf zu drücken“ (aber nicht: „Hören Sie auf mich“, „Hören Sie zu, auf die Seite legen“) */
const STOPP = /\bhör\w* sie (?:(?!zu\b)[^ ]+ ){0,5}?auf(?= zu\b| mit\b| damit\b| und\b| auf\b|[,;:.!]|$)|\baufhören\b|\bstoppen sie\b[^.?!]*(?:massage|reanim|drücken)|\blassen sie (das|den|die) [^.?!]*\b(sein|weg)\b/;

/** Verneint, aber kein Verbot: „hören Sie nicht auf“, „nehmen Sie das Tuch nicht weg“, „nicht zu fest“, „keine Angst“ */
const KEIN_VERBOT = [
  /\bhör\w* sie ([^ ]+ ){0,3}(nicht|net|ned|auf keinen fall|ja nicht)( mehr)? auf\b/g,
  /\b(?:nicht|nichts|net|ned|nie|niemals|keinesfalls|auf keinen fall)\b([^,;.?!]{0,40}?)(?:aufhör|nachlass|loslass|unterbrech|pausier|stopp|(?:weg|ab|runter|herunter)(?:nehm|geb|leg|zieh|tun)|auflegen|verrutsch|auskühl|abkühl|erfrier|einschlaf)\w*/g,
  /\b(nicht|net|ned)( wieder| mehr| gleich| erst| lange)? (los|nach|locker|weg|runter|herunter|rutschen|fallen|allein\w*|aufgeben|warten|zögern|vergessen|erschrecken|schlimm|schlecht|nur|(mehr|länger|weniger|öfter|weiter|fester|schneller) als)\b/g,
  /\b(nicht|net|ned) (ganz )?(zu|so|allzu)( \w+)? (fest|stark|schnell|langsam|tief|leicht|locker|viel\w*|weit|lang\w*|oft|zaghaft|vorsichtig|sanft|grob|heftig|hoch|flach|warm)\b/g,
  /\bkeine? (angst|sorge|sorgen|panik|scheu|pause|pausen|zeit|problem)\b/g,
  /\bnichts (falsch\w*|passieren|anderes|kaputt\w*|brechen)\b/g,
  /\bmacht nichts\b/g,
  /\b(nicht|net|ned)\b(?= (drunter|darunter|unters|unter (das|den)) )/g,
];

const BINDEWORT = "aber|sondern|jedoch|sonst|dann|danach|stattdessen|lieber|außer|und|oder|wenn|falls|solange|sobald|bis|ob|weil|damit|obwohl|dass|denn";
const BEDINGT = /^(?:und |aber |auch |nur |erst |dann )*(?:wenn|falls|solange|sobald|bis|ob|weil|damit|obwohl|denn)\b/;
/** Verben, nach denen ohne Satzzeichen oft gleich die nächste Anweisung kommt („nichts zu trinken geben auf die Seite legen“) */
const GRUNDFORM = "geben|schlagen|klopfen|schütteln|bewegen|drücken|nehmen|legen|hinlegen|setzen|aufsetzen|hinsetzen|aufheben|aufstehen|drehen|trinken|essen|abbinden|anfassen|festhalten|aufregen|pressen|reden|sprechen|rauchen|zusperren|werden|(?:ein|aus)?atmen";
/** Verb im Nebensatz, nach dem der Hauptsatz beginnt („solange er nicht wach ist | nichts zu trinken geben“) */
const NEBENSATZ_ENDE = /^((?:und |aber |auch |nur |erst |dann )*(?:wenn|falls|solange|sobald|weil)\b.*?\b(?:ist|sind|hat|atmet|wird|kann|will|reagiert|hustet|blutet|krampft|redet|antwortet|schluckt|kommt|steht|aufhört|reicht|hilft)) (?=\S+ )/;
const SIE_VERB = /\b(?:[a-zäöüß]+(?:en|ern|eln|tun) sie|(?:geben|legen|drücken|machen|lassen|nehmen|halten|setzen|klopfen|schlagen|drehen|schauen|holen|tun)s)\b/;
const VERB = new RegExp(`${SIE_VERB.source}|\\b(?:${GRUNDFORM}|halten|lassen|lagern|holen|machen|zudecken|umdrehen|husten|bleiben|herrichten|bereitlegen|tief ein)\\b`);
const VOR_NEIN = new RegExp(`^(.*(?:${GRUNDFORM}|halten|lassen|lagern|holen|zudecken|bleiben)) ((?:bitte )?(?:nicht|nichts|nix|net|ned|kein\\w*) .*(?:en|ern|eln))$`);
const ESSEN = /trink|\bess|saft|cola|limo|zucker|wasser|tee\b|kaffee|getränk|medikament|tablette|\bgeb/;

const verneint = (t: string): boolean => NEIN.test(t) || STOPP.test(t);

/** Satz in Anleitung, Verbot und Nebensatz zerlegen (Text schon klein geschrieben) */
export function satzTeile(satz: string): SatzTeil[] {
  let t = satz.replace(/\s+/g, " ");
  // was verneint klingt, aber nichts verbietet, herausnehmen („hören Sie nicht auf zu drücken“ → „zu drücken“)
  KEIN_VERBOT.forEach((re, i) => (t = t.replace(re, i === 1 ? "$1" : "")));
  const out: SatzTeil[] = [];
  // an Satzzeichen und Bindewörtern trennen
  for (const satzteil of t.split(/(?<=[,;:.?!…–—])\s*|\s+-\s+/)) {
    let stuecke = satzteil.split(new RegExp(`\\s+(?=(?:${BINDEWORT})\\b|nur\\b(?! (?:nicht|nichts|net|ned|kein))|(?<!\\b(?:${BINDEWORT}) )(?:(?:er|sie|es) (?:soll|muss|darf|kann)|sie (?:können|müssen|dürfen|sollen|brauchen|schaffen|sind))\\b)`));
    stuecke = stuecke.flatMap((s) => { const m = NEBENSATZ_ENDE.exec(s); return m ? [m[1], s.slice(m[0].length)] : [s]; });
    // vor „… Sie“-Verben: „nichts zu trinken geben | legen Sie sie auf die Seite“
    stuecke = stuecke.flatMap((s) => {
      const teile: string[] = [];
      for (const x of s.split(new RegExp(`(?<!keinen fall |keinen umständen |keinesfalls |niemals |nie )(?=${SIE_VERB.source})`))) {
        const vor = teile[teile.length - 1];
        // vorangestelltes Hauptwort gehört zum Verb danach („den Spray | nehmen Sie nicht mehr“)
        if (vor !== undefined && !verneint(vor) && !VERB.test(vor.replace(/^((und|bitte|etwas|was) )*(zu[mr]? )?(trinken|essen)\s*$/, "")) && !BEDINGT.test(vor)) teile[teile.length - 1] += x;
        else teile.push(x);
      }
      return teile;
    });
    // nach der Grundform, wenn danach noch eine Anweisung kommt: „nicht bewegen | ruhig liegen lassen“
    stuecke = stuecke.flatMap((s) => {
      if (!NEIN.test(s) || BEDINGT.test(s)) return [s];
      const m = new RegExp(`^(.*?\\b(?:nicht|nichts|nix|net|ned|kein\\w*)\\b.*?\\b(?:${GRUNDFORM})(?: lassen)?) (?!(?:sie|lassen|geben|zu|wollen|müssen|dürfen|sollen|können|bitte|mehr|${GRUNDFORM})\\b)(.+)$`).exec(s);
      return m && VERB.test(m[2]) ? [m[1], m[2]] : [s];
    });
    // „keine Herzdruckmassage er atmet ja | bitte auf die Seite legen“
    stuecke = stuecke.flatMap((s) => { const m = /^(\S+ .*\S) (bitte (?:\S+ ){2,}\S+)$/.exec(s); return m && !BEDINGT.test(s) && NEIN.test(m[1]) && !NEIN.test(m[2]) && VERB.test(m[2]) ? [m[1], m[2]] : [s]; });
    // „den Oberkörper hochlagern | nichts zu trinken geben“, „geben Sie ihm Saft | kein Wasser“
    stuecke = stuecke.flatMap((s) => { const m = !BEDINGT.test(s) && (VOR_NEIN.exec(s) ?? /^(.*\b(?:saft|cola|limo|zucker|spray|hub|hübe|tuch)) (kein\w* .*)$/.exec(s)); return m ? [m[1], m[2]] : [s]; });
    // „auf die Seite nicht auf den Rücken“
    stuecke = stuecke.flatMap((s) => { const m = /^(.*\b(?:auf|in) (?:die|den|das) \S+) ((?:und )?(?:bitte )?(?:nicht|net|ned) (?:auf|in) (?:die|den|das)\b.*)$/.exec(s); return m ? [m[1], m[2]] : [s]; });
    for (const s of stuecke) {
      const text = s.trim();
      if (!text) continue;
      const vorher = out[out.length - 1];
      let art: SatzTeil["art"] = "ja";
      if (BEDINGT.test(text)) art = "bedingt";
      // „Könnten Sie ihn nicht auf die Seite legen?“ ist eine Bitte
      else if (/^\W*(?:\w+ )?(?:können|könnten) sie\b/.test(text) && /\b(nicht|net|ned)\b/.test(text) && !/bitte (nicht|net|ned)|nicht mehr|nichts|kein/.test(text)) art = "ja";
      else if (verneint(text)) art = "nein";
      // „nichts zu essen | und zu trinken“, „keinen Saft | oder Cola“: das Verbot gilt weiter
      else if (vorher?.art === "nein" && !SIE_VERB.test(text) && (/^oder\b/.test(text) || (ESSEN.test(vorher.text) && /^(?:und )?(?:auch )?(?:zu )?(?:trinken|essen|rauchen|saft|cola|limo|wasser|tee|kaffee|zucker|medikamente|tabletten)\b/.test(text)))) art = "nein";
      out.push({ text, art });
    }
  }
  return out;
}

/** Steckt überhaupt eine Verneinung im Satz? (sonst bleibt alles beim einfachen Suchen) */
export function hatVerneinung(satz: string): boolean {
  return verneint(satz);
}

export type VerbotTyp = "trinken" | "spray" | "medikamente" | "druck_wunde" | "abbinden" | "reanimation" | "ruecken" | "rueckenlage" | "seitenlage" | "aufsetzen" | "beine_hoch" | "nabelschnur" | "sonst";

interface Verbot {
  /** so gehört es zu den Anleitungen (kommt dieselbe Anleitung im selben Satz vor, zählt die Anleitung) */
  gegen?: string;
  re: RegExp;
  /** für die KI: das sollst du lassen */
  kern: string;
  /** so sagt es der Anrufer [über den Patienten, Selbstanrufer] */
  sagt: [string, string];
  /** Antworten, die das Gegenteil behaupten */
  gegenteil?: RegExp;
}

export const VERBOTE: Record<VerbotTyp, Verbot> = {
  trinken: { gegen: "zucker", re: /trink|\bess(en|t)?\b|saft|cola|limo|zucker|wasser|getränk|kaffee|\btee\b|^(?!.*(spray|\bhub\b|medikament|tablette)).*(\bgeben\b.*\b(nichts|nix)\b|\b(nichts|nix) geben\b)/, kern: "{ihm} etwas zu trinken oder zu essen geben", sagt: ["Okay, ich geb {ihm} nichts zu trinken und nichts zu essen.", "Okay, ich trink nichts und ess nichts."], gegenteil: /\bich (geb|gebe|hol|hole)\b.*(trink|saft|cola|limo|zucker|wasser|süß)|\b(er|sie) trinkt\b|\bich (trink|trinke)\b/ },
  spray: { gegen: "spray", re: /spray|\bhub\b|hübe|inhal/, kern: "den Spray verwenden", sagt: ["Okay, {er} nimmt keinen Spray mehr.", "Okay, ich nehm keinen Spray mehr."], gegenteil: /\b(nimmt|geb|gebe|nehm|nehme)\b.*(spray|hub|hübe)/ },
  medikamente: { re: /tablette|medikament|medizin|aspirin|tropfen/, kern: "Medikamente geben bzw. nehmen", sagt: ["Okay, ich geb {ihm} keine Medikamente.", "Okay, ich nehm nichts ein."] },
  abbinden: { gegen: "druck_blutung", re: /abbind|\bbinden\b/, kern: "etwas abbinden", sagt: ["Okay, ich bind nichts ab.", "Okay, ich bind nichts ab."] },
  druck_wunde: { gegen: "druck_blutung", re: /(drück|druck|press|greif|halt).*(wunde|schnitt|verletzung|stelle)|(wunde|schnitt|verletzung|stelle).*(drück|druck|press|greif)/, kern: "auf die Wunde drücken oder hingreifen", sagt: ["Okay, ich drück nicht auf die Wunde.", "Okay, ich drück nicht auf die Wunde."], gegenteil: /\bich (drück|drücke|press)\b.*\bwunde/ },
  reanimation: { gegen: "reanimation", re: /drück|herzdruck|reanim|wiederbeleb|pump|brustkorb|brustbein/, kern: "auf die Brust drücken", sagt: ["Okay, ich drück nicht auf die Brust.", "Okay, das mach ich nicht."], gegenteil: /\bich (drück|drücke|pump)\b|\beins, zwei, drei\b/ },
  ruecken: { gegen: "fremdkoerper", re: /klopf|schlag|schulterbl|heimlich|oberbauch/, kern: "{ihm} auf den Rücken klopfen oder schlagen", sagt: ["Okay, ich klopf {ihm} nicht auf den Rücken.", "Okay, das mach ich nicht."], gegenteil: /\bich (klopf|klopfe|schlag|schlage)\b/ },
  rueckenlage: { re: /(leg|dreh|lieg).*\brücken|\brücken.*(leg|dreh|lieg)|^\W*(und )?(bitte )?nicht auf den rücken\W*$/, kern: "{ihn} auf den Rücken legen", sagt: ["Okay, ich leg {ihn} nicht auf den Rücken.", "Okay, ich leg mich nicht auf den Rücken."] },
  seitenlage: { gegen: "seitenlage", re: /seitenlage|auf die seite/, kern: "{ihn} auf die Seite drehen", sagt: ["Okay, ich dreh {ihn} nicht auf die Seite.", "Okay, ich dreh mich nicht auf die Seite."] },
  aufsetzen: { gegen: "oberkoerper_hoch", re: /aufsetz|hinsetz|\bsetzen\b.*\b(auf|hin)\b|aufrecht|oberkörper/, kern: "{ihn} aufsetzen", sagt: ["Okay, ich setz {ihn} nicht auf.", "Okay, ich setz mich nicht auf."] },
  beine_hoch: { gegen: "beine_hoch", re: /beine|hochlager/, kern: "die Beine hochlagern", sagt: ["Okay, die Beine leg ich nicht hoch.", "Okay, die Beine leg ich nicht hoch."] },
  nabelschnur: { gegen: "geburt", re: /nabelschnur/, kern: "die Nabelschnur durchschneiden oder daran ziehen", sagt: ["Okay, die Nabelschnur lass ich, wie sie ist.", "Okay, die Nabelschnur lass ich, wie sie ist."] },
  sonst: { re: /$^/, kern: "das, was die Leitstelle gerade verboten hat", sagt: ["Okay, das mach ich nicht.", "Okay, das mach ich nicht."] },
};

/** Was verbietet die Leitstelle in diesem Satz? (anleitung = was sie im selben Satz anleitet) */
export function verboteAus(satz: string, anleitung: string[], verboteneTypen: string[]): VerbotTyp[] {
  const t = satz.toLowerCase();
  if (!verneint(t)) return [];
  const teile = satzTeile(t);
  const out = new Set<VerbotTyp>();
  teile.forEach((x, i) => {
    if (x.art !== "nein") return;
    // „Wenn er wieder atmet, hören Sie auf zu drücken“ gilt erst später
    if (STOPP.test(x.text) && (teile[i - 1]?.art === "bedingt" || teile[i + 1]?.art === "bedingt")) return;
    for (const [typ, v] of Object.entries(VERBOTE) as [VerbotTyp, Verbot][]) {
      if (typ === "reanimation" && (out.has("druck_wunde") || out.has("abbinden"))) continue;
      if (v.re.test(x.text)) out.add(typ);
    }
  });
  // verbotene Anleitung ohne eigenen Text (Tür, Absichern …)
  if (!out.size && verboteneTypen.some((x) => ["tuer", "absichern", "geburt", "oberkoerper_hoch"].includes(x) && !anleitung.includes(x))) out.add("sonst");
  // „lassen Sie ihn kräftig husten, klopfen Sie nicht“: Husten ist die Anleitung, das Klopfen bleibt verboten
  return [...out].filter((x) => x === "ruecken" || !VERBOTE[x].gegen || !anleitung.includes(VERBOTE[x].gegen!));
}
