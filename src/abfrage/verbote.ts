/**
 * Verbote am Telefon („Geben Sie ihm nichts zu trinken“).
 *
 * Grundsatz: Es gibt nur eine geschlossene Liste. Die Nachricht wird an Satzzeichen und an „und“ vor einer neuen Aufforderung in
 * Stücke geteilt. Ein Stück ist nur dann ein Verbot, wenn es von Anfang bis Ende passt: Vorspann + Verbot + Nachspann. Bleibt ein
 * einziges unbekanntes Wort übrig, ist es kein Verbot und der Satz gilt als Anleitung. Deshalb gibt es hier keine Ausnahmen:
 * Lieber wird ein seltenes Verbot nicht verstanden, als dass der Anrufer mit der Herzdruckmassage aufhört.
 */

/** beliebig viele dieser Wörter, auch keines (in allen Mustern steht das Leerzeichen hinter dem Wort) */
const w = (x: string) => `(?:(?:${x}) )*`;

const LEUTE = "patienten|patientin|mann|frau|kind|baby|oma|opa|mutter|vater|mama|papa|sohn|tochter|buben|mädchen|kleinen";
const PERSON = `ihm|ihr|ihn|sie|es|ihnen|sich|(?:dem|der|den|die|das|ihrem|ihrer|ihren|ihre|ihr) (?:${LEUTE})`;
const FUELL = "bitte|jetzt|ab jetzt|ab sofort|sofort|ja|auch|vorerst|derweil|trotzdem|überhaupt";
const STARK = "auf (?:gar )?keinen fall|unter keinen umständen|niemals|keinesfalls";
const NICHT = `(?:gar )?(?:nicht|net|ned)|${STARK}`;
const NICHTS = "(?:gar )?(?:nichts|nix)";
/** „Sie dürfen (ihm) …“, „er soll …“, „lassen Sie ihn …“ */
const SOLL = `(?:(?:sie|er|es|wir|(?:der|die|das|ihre?) (?:${LEUTE.replace("patienten", "patient")})) (?:dürfen|sollen|sollten|müssen|brauchen|darf|soll|sollte|muss|braucht)|lassen sie)`;
/** „den Spray“, „die Beine“ */
const DER = "(?:(?:den|die|das|der|dem|seinen?|seine[mr]|ihren?|ihre[mr]) )?";

const VORSPANN = w("nein|halt|stopp?|achtung|bitte|okay|ok|gut|ja|also|aber|sondern|und|oder|auch|jetzt|sofort|danke");
const NACHSPANN = w("bitte|jetzt|sofort|mehr|danke|okay|ja");
/** „er atmet wieder“, „sie ist wieder wach“: daneben darf ohne Satzzeichen nur „Sie“ oder „bitte“ stehen („er atmet nicht drücken“ ist kein Verbot) */
const ZUSTAND = `(?:er|sie|es) (?:atmet(?: ja| jetzt| wieder| normal| selbst| selber)*|lebt(?: ja)?|(?:bewegt|wehrt) sich(?: ja| jetzt| wieder)*|ist(?: ja| jetzt| wieder)* (?:wach|ansprechbar|bei bewusstsein)|hat(?: ja| jetzt| wieder)*(?: einen)? puls) `;

interface Regel {
  sie?: string; // Verb der Aufforderung: „drücken Sie … nicht“
  teil?: string; // Teil am Ende: „setzen Sie ihn nicht | auf“
  inf?: string; // Grundform: „nicht drücken“, „Sie sollen nicht drücken“
  ziel?: string; // wohin bzw. was: „auf den Rücken“, „die Beine“; muss vorkommen, außer mit „frei“
  frei?: boolean;
  kein?: string; // Hauptwort für „kein(e) …“
  extra?: string[]; // weitere feste Wendungen
  ganz?: boolean; // zu früh aufhören ist gefährlich: die GANZE Nachricht muss aus bekannten Stücken bestehen
}

/** Alle Wendungen, mit denen dieses Tun verboten wird */
function wendungen({ sie, teil, inf, ziel, frei, kein, extra = [] }: Regel): string[] {
  if (!sie) return extra;
  const vor = w(ziel ? `${FUELL}|${PERSON}|${ziel}` : `${FUELL}|${PERSON}`);
  const muss = ziel && !frei ? `(?=.*(?<= )(?:${ziel}) )` : "";
  const nicht = `(?:${NICHT}) (?:mehr )?${ziel ? `(?:(?:${ziel}) )?` : ""}`;
  const ende = teil ? `(?:${teil}) ` : "";
  const tun = `(?:zu )?(?:${inf}) (?:geben |lassen )?`;
  const out = [`${muss}(?:${sie}) sie ${vor}${nicht}${ende}`, `${muss}(?:${STARK}) (?:${sie}) sie ${vor}${ende}`, `${muss}(?:${SOLL} )?${vor}${nicht}${tun}`];
  if (kein) {
    const k = `kein(?:e[nrms]?)? (?:weitere[nrs]? )?(?:${kein}) (?:mehr )?(?:(?:und|oder|noch) (?:auch )?(?:kein(?:e[nrms]?)? )?(?:${kein}) )*(?:mehr )?`;
    // „Keine Medikamente“ allein sagt nur, was ist: es braucht „geben Sie“, „bitte“, „mehr“ oder das Tun dabei
    out.push(`(?:(?:${sie}) sie|${SOLL}|bitte) ${vor}${k}(?:${tun})?`, `${vor}${k}(?:(?<=mehr )|bitte |${tun})`);
  }
  return [...out, ...extra];
}

/** „Hören Sie auf zu …“, „Beenden Sie …“, „… können Sie beenden“ */
const aufhoeren = (tun: string, sache: string, ziel: string) => [
  `hören sie ${w(FUELL)}auf ${w(FUELL)}(?:(?:${ziel}) )?zu (?:${tun}) `,
  `(?:hören sie ${w(FUELL)}auf|aufhören) ${w(FUELL)}mit (?:dem |der )?(?:${sache}) `,
  `hören sie ${w(FUELL)}mit (?:dem |der )?(?:${sache}) ${w(FUELL)}auf `,
  `(?:sie können ${w(FUELL)})?aufhören (?:(?:${ziel}) )?zu (?:${tun}) `,
  `(?:sie können ${w(FUELL)})?mit (?:dem |der )?(?:${sache}) ${w(FUELL)}aufhören `,
  `(?:stoppen|beenden|pausieren|unterbrechen|unterlassen) sie ${w(FUELL)}(?:die |das )?(?:${sache}) `,
  `(?:die |das )?(?:${sache}) (?:können sie |dürfen sie )?${w(FUELL)}(?:beenden|stoppen|einstellen|pausieren) `,
];

const BRUST = "auf (?:die|den|das|seine|seinen|ihre|ihren) (?:brust|brustkorb|brustbein)";
const WUNDE = "(?:auf|in) (?:die|der) (?:wunde|verletzung)";
const RUECKEN = "auf (?:den|seinen|ihren) rücken";
const KLOPFZIEL = `${RUECKEN}|zwischen die schulterblätter`;
const SEITE = "auf die seite|in die (?:stabile )?seitenlage";
const MASSAGE = "herzdruckmassage|herzmassage|reanimation|wiederbelebung";
const SPRAY = "(?:nitro|asthma|notfall)?-?spray";
const ARZNEI = "medikamente?|medizin|tabletten?|schmerzmittel|schmerztabletten?|aspirin|tropfen";
const TRANK = "wasser|saft|cola|limo|limonade|tee|kaffee|milch|zucker|traubenzucker|alkohol|bier";
const ESSEN = "(?:etwas |was )?(?:zu |zum )?(?:trinken|essen)(?: (?:und|oder)(?: zu)? (?:trinken|essen|rauchen))*";

const REGELN: [Schluessel, Regel][] = [
  ["reanimation", { ganz: true, sie: "drücken|pumpen|reanimieren", inf: "drücken|pumpen|reanimieren", ziel: BRUST, frei: true, extra: [
    ...aufhoeren("drücken|pumpen|reanimieren", `drücken|${MASSAGE}`, BRUST),
    // „Bitte nicht weiter drücken“, „Drücken Sie nicht weiter“
    `(?:${SOLL} )?${w(FUELL)}(?:${NICHT}) (?:mehr )?weiter ?(?:drücken|pumpen|reanimieren) `, `(?:drücken|pumpen|reanimieren) sie ${w(FUELL)}(?:${NICHT}) (?:mehr )?weiter `,
    `(?:(?:machen|beginnen) sie|bitte) ${w(FUELL)}keine (?:${MASSAGE}) (?:mehr )?(?:machen )?`, `keine (?:${MASSAGE}) (?:mehr |machen )+`, `(?:er|sie) braucht keine (?:${MASSAGE}) (?:mehr )?`,
    `machen sie ${w(FUELL)}die (?:${MASSAGE}) ${w(FUELL)}(?:${NICHT}) (?:mehr )?`, `die (?:${MASSAGE}) ${w(FUELL)}(?:${NICHT}) (?:mehr )?machen `,
    `(?:(?:nehmen|geben|tun|lassen) sie )?${w(FUELL)}(?:die |ihre )?hände ${w(`${FUELL}|weg`)}von (?:der|seiner|ihrer) brust (?:weg |runter )?`,
  ] }],
  ["ruecken", { ganz: true, sie: "klopfen|schlagen|hauen", inf: "klopfen|schlagen|hauen", ziel: KLOPFZIEL, frei: true, extra: [...aufhoeren("klopfen|schlagen", "klopfen|schlagen", KLOPFZIEL), `(?:machen sie )?${w(FUELL)}keinen heimlich(?:[- ]?griff|[- ]?manöver) `] }],
  ["rueckenlage", { sie: "legen|drehen|lagern", inf: "legen|drehen|lagern", ziel: RUECKEN, extra: [`(?:${NICHT}) ${RUECKEN} `] }],
  ["seitenlage", { sie: "legen|drehen|bringen|lagern", inf: "legen|drehen|bringen|lagern", ziel: SEITE, extra: [`(?:${NICHT}) (?:${SEITE}) `] }],
  ["aufsetzen", { sie: "setzen|richten", teil: "auf|hin", inf: "aufsetzen|hinsetzen|aufrichten" }],
  ["beine_hoch", { sie: "legen|lagern|heben", teil: "hoch", inf: "hochlagern|hochlegen|hochheben|hoch lagern|hoch legen", ziel: "(?:die|seine|ihre) beine" }],
  ["spray", { sie: "geben|nehmen|verwenden", inf: "geben|nehmen|verwenden", ziel: `${DER}(?:${SPRAY})`, kein: `${SPRAY}|hub|hübe` }],
  ["medikamente", { sie: "geben|nehmen", inf: "geben|nehmen", ziel: `${DER}(?:${ARZNEI})`, kein: ARZNEI }],
  ["abbinden", { sie: "binden", teil: "ab", inf: "abbinden", ziel: "(?:den|die|das) (?:arm|unterarm|oberarm|hand|finger|bein|unterschenkel|oberschenkel|fuß|wunde)", frei: true, extra: [`binden sie ${w(FUELL)}${NICHTS} ab `, `${w(FUELL)}${NICHTS} abbinden `] }],
  ["druck_wunde", { sie: "drücken|greifen|fassen", inf: "drücken|greifen|fassen", ziel: WUNDE }],
  ["druck_wunde", { ganz: true, extra: [`(?:hören sie ${w(FUELL)}auf|aufhören) ${w(FUELL)}${WUNDE} zu drücken `, `(?:stoppen|beenden) sie ${w(FUELL)}(?:das drücken|den druck) ${WUNDE} `] }],
  ["trinken", { sie: "geben|lassen", teil: ESSEN, inf: ESSEN, kein: TRANK, extra: [
    `(?:geben|trinken|essen) sie ${w(`${FUELL}|${PERSON}`)}${NICHTS} (?:mehr )?`,
    `(?:(?:geben sie|${SOLL}) )?${w(`${FUELL}|${PERSON}`)}${NICHTS} (?:mehr )?${ESSEN} (?:geben |lassen )?`,
    `kein(?:en|e)? (?:wasser|saft|cola|limo|zucker) `,
    `(?:${SOLL} )?${w(`${FUELL}|${PERSON}`)}kein(?:en|e)? (?:${TRANK}) (?:mehr )?(?:(?:und|oder) (?:kein(?:en|e)? )?(?:${TRANK}) )*(?:geben|trinken) `,
  ] }],
  ["nabelschnur", { sie: "schneiden|trennen|binden|klemmen", teil: "durch|ab", inf: "durchschneiden|abschneiden|durchtrennen|abbinden|abklemmen", ziel: "die nabelschnur", extra: [`ziehen sie ${w(FUELL)}(?:${NICHT}) an der nabelschnur `, `(?:${NICHT}) an der nabelschnur ziehen `] }],
  ["geburt", { sie: "ziehen", inf: "ziehen", ziel: "am (?:baby|kind|kopf|köpfchen)", extra: [`pressen sie ${w(FUELL)}(?:${NICHT}) (?:mehr )?`, `(?:${SOLL} )?${w(FUELL)}(?:${NICHT}) (?:mehr )?pressen (?:lassen )?`] }],
  ["tuer", { sie: "sperren|machen|schließen", teil: "zu|ab", inf: "zusperren|absperren|zumachen|abschließen|schließen", ziel: "die (?:haus|wohnungs|eingangs)?tür" }],
  ["bewegen", { sie: "bewegen", inf: "bewegen|aufstehen|aufheben" }],
];

const stueckMuster = (x: string) => new RegExp(`^ ${VORSPANN}${x}${NACHSPANN}$`);
const MUSTER = REGELN.map(([typ, r]) => ({ typ, ganz: r.ganz, re: stueckMuster(`(?:${ZUSTAND}(?=bitte |[a-zäöü]+en sie ))?${VORSPANN}(?:${wendungen(r).join("|")})${NACHSPANN}(?:${ZUSTAND})?`) }));
/** Stücke, die neben „Hören Sie auf zu drücken“ bzw. „Nicht klopfen“ stehen dürfen: „Nein“, „Er atmet wieder“ und eindeutige andere Aufforderungen */
const DANEBEN = [
  `(?:${ZUSTAND})?`,
  `(?:legen|drehen|bringen|lagern) sie ${w(`${FUELL}|${PERSON}`)}(?:${SEITE}) `,
  `(?:${SEITE}) (?:legen|drehen|bringen) `,
  `(?:beobachten|kontrollieren|überwachen) sie ${w(FUELL)}(?:die|seine|ihre) atmung `,
  `lassen sie ${w(PERSON)}(?:selbst |selber |kräftig )*husten `,
  "(?:solange )?(?:er|sie|es) (?:gut |noch |kräftig )*hustet (?:ja |noch )*",
].map(stueckMuster);
/** „Wenn er trinken will, …“ vor einem Verbot ist keine Anleitung */
const TRINKEN_WILL = /^ (?:auch )?(?:wenn|falls) (?:er|sie|es) (?:etwas |was )?(?:trinken|essen) (?:will|möchte|mag) $/;

/** Nachricht in Verbotenes und den Rest (für die Anleitungen) zerlegen; null, wenn nichts verboten ist */
export function verbotZerlegen(satz: string): { rest: string; verboten: Schluessel[] } | null {
  const t = ` ${satz.toLowerCase().replace(/[„“"‚‘]/g, "").replace(/\s+/g, " ").trim()}`
    // „gebens ihm“, „geben S’ ihm“ → „geben Sie ihm“
    .replace(/ (geben|legen|drücken|lassen|nehmen|setzen|klopfen|schlagen|drehen|hören|binden)(?:['’]?s| s['’]?)(?= )/g, " $1 sie")
    // „Hören Sie auf, auf die Wunde zu drücken“ ist ein Stück
    .replace(/( hören sie (?:[a-z]+ )?auf),(?= (?:auf|zu|mit) )/g, "$1")
    .replace(new RegExp(` und (?=${w(FUELL)}(?:[a-zäöüß]+(?:en|ern|eln|tun) sie|${NICHT}|${NICHTS}|${SEITE}) )`, "g"), ", ");
  const stuecke = (t.match(/[^.!?,;]+[.!?,;]*/g) ?? []).map((roh) => {
    const x = ` ${roh.replace(/[.!?,;]/g, "").trim()} `.replace(/^ +$/, " ");
    return { roh, x, m: roh.includes("?") ? undefined : MUSTER.find(({ re }) => re.test(x)) };
  });
  const allesBekannt = !t.includes("?") && stuecke.every(({ x, m }) => m || DANEBEN.some((re) => re.test(x)));
  const verboten = stuecke.filter(({ m }) => m && (!m.ganz || allesBekannt));
  if (!verboten.length) return null;
  const typen = [...new Set(verboten.map(({ m }) => m!.typ))];
  const rest = stuecke.filter((s) => !verboten.includes(s) && !(typen.includes("trinken") && TRINKEN_WILL.test(s.x)));
  return { rest: rest.map(({ roh }) => roh).join("").replace(/auf die andere seite/g, "auf die seite"), verboten: typen };
}

export type VerbotTyp = "trinken" | "spray" | "medikamente" | "druck_wunde" | "abbinden" | "reanimation" | "ruecken" | "rueckenlage" | "seitenlage" | "aufsetzen" | "beine_hoch" | "nabelschnur" | "sonst";

/** Verbote zur Tür und zur Geburt haben keinen eigenen Text, „nicht bewegen“ ist selbst eine Anleitung */
type Schluessel = Exclude<VerbotTyp, "sonst"> | "bewegen" | "tuer" | "geburt";

interface Verbot {
  gegen?: string; // so gehört es zu den Anleitungen (kommt dieselbe Anleitung im selben Satz vor, zählt die Anleitung)
  kern: string; // für die KI: das sollst du lassen
  sagt: [string, string]; // so sagt es der Anrufer [über den Patienten, Selbstanrufer]
  gegenteil?: RegExp; // Antworten, die das Gegenteil behaupten
}

export const VERBOTE: Record<VerbotTyp, Verbot> = {
  trinken: { gegen: "zucker", kern: "{ihm} etwas zu trinken oder zu essen geben", sagt: ["Okay, ich geb {ihm} nichts zu trinken und nichts zu essen.", "Okay, ich trink nichts und ess nichts."], gegenteil: /\bich (geb|gebe|hol|hole)\b.*(trink|saft|cola|limo|zucker|wasser|süß)|\b(er|sie) trinkt\b|\bich (trink|trinke)\b/ },
  spray: { gegen: "spray", kern: "den Spray verwenden", sagt: ["Okay, {er} nimmt keinen Spray mehr.", "Okay, ich nehm keinen Spray mehr."], gegenteil: /\b(nimmt|geb|gebe|nehm|nehme)\b.*(spray|hub|hübe)/ },
  medikamente: { kern: "Medikamente geben bzw. nehmen", sagt: ["Okay, ich geb {ihm} keine Medikamente.", "Okay, ich nehm nichts ein."] },
  abbinden: { gegen: "druck_blutung", kern: "etwas abbinden", sagt: ["Okay, ich bind nichts ab.", "Okay, ich bind nichts ab."] },
  druck_wunde: { gegen: "druck_blutung", kern: "auf die Wunde drücken oder hingreifen", sagt: ["Okay, ich drück nicht auf die Wunde.", "Okay, ich drück nicht auf die Wunde."], gegenteil: /\bich (drück|drücke|press)\b.*\bwunde/ },
  reanimation: { gegen: "reanimation", kern: "auf die Brust drücken", sagt: ["Okay, ich drück nicht auf die Brust.", "Okay, das mach ich nicht."], gegenteil: /\bich (drück|drücke|pump)\b|\beins, zwei, drei\b/ },
  ruecken: { gegen: "fremdkoerper", kern: "{ihm} auf den Rücken klopfen oder schlagen", sagt: ["Okay, ich klopf {ihm} nicht auf den Rücken.", "Okay, das mach ich nicht."], gegenteil: /\bich (klopf|klopfe|schlag|schlage)\b/ },
  rueckenlage: { kern: "{ihn} auf den Rücken legen", sagt: ["Okay, ich leg {ihn} nicht auf den Rücken.", "Okay, ich leg mich nicht auf den Rücken."] },
  seitenlage: { gegen: "seitenlage", kern: "{ihn} auf die Seite drehen", sagt: ["Okay, ich dreh {ihn} nicht auf die Seite.", "Okay, ich dreh mich nicht auf die Seite."] },
  aufsetzen: { gegen: "oberkoerper_hoch", kern: "{ihn} aufsetzen", sagt: ["Okay, ich setz {ihn} nicht auf.", "Okay, ich setz mich nicht auf."] },
  beine_hoch: { gegen: "beine_hoch", kern: "die Beine hochlagern", sagt: ["Okay, die Beine leg ich nicht hoch.", "Okay, die Beine leg ich nicht hoch."] },
  nabelschnur: { gegen: "geburt", kern: "die Nabelschnur durchschneiden oder daran ziehen", sagt: ["Okay, die Nabelschnur lass ich, wie sie ist.", "Okay, die Nabelschnur lass ich, wie sie ist."] },
  sonst: { kern: "das, was die Leitstelle gerade verboten hat", sagt: ["Okay, das mach ich nicht.", "Okay, das mach ich nicht."] },
};

/** Was verbietet die Leitstelle in diesem Satz? (anleitung = was sie im selben Satz anleitet) */
export function verboteAus(satz: string, anleitung: string[]): VerbotTyp[] {
  const out = new Set<VerbotTyp>();
  for (const x of verbotZerlegen(satz)?.verboten ?? []) {
    if (x === "bewegen") continue;
    if (x === "tuer" || x === "geburt") {
      if (!anleitung.includes(x)) out.add("sonst");
      // „lassen Sie ihn kräftig husten, klopfen Sie nicht“: Husten ist die Anleitung, das Klopfen bleibt verboten
    } else if (x === "ruecken" || !VERBOTE[x].gegen || !anleitung.includes(VERBOTE[x].gegen!)) out.add(x);
  }
  return [...out];
}
