/**
 * Verbote am Telefon („Geben Sie ihm nichts zu trinken“), auch ohne Satzzeichen, wie sie aus der Spracherkennung kommen.
 *
 * Grundsatz: im Zweifel ist es kein Verbot, dann gilt der Satz als Anleitung. Ein Verbot zählt nur, wenn die Verneinung direkt
 * beim Tun steht; dazwischen dürfen nur Fürwörter und kurze Umstandswörter stehen. Für die Herzdruckmassage und jedes „Hören Sie
 * auf …“ gilt es noch strenger: davor und danach darf nur stehen, was am Sinn nichts ändert (NACHSATZ, STRENG_DAVOR).
 * Nur das verbotene Stück wird aus dem Satz genommen, alles andere bleibt für die Anleitungen stehen.
 */

/** Wörter als Suchmuster: jedes steht mit einem Leerzeichen davor („ nicht“ | „ auf keinen fall“) */
const wort = (w: string) => `(?: (?:${w})(?= ))`;

const STARK = "(?:auf|unter) (?:gar )?keinen (?:fall|umständen)|niemals|nie|keinesfalls";
const NICHT = `ja nicht|gar nicht|nicht|net|ned|${STARK}`;
const NICHTS = "nichts|nix";
/** steht zwischen „… Sie“ und „nicht“ */
const VOR = `${wort("ihm|ihr|ihn|sie|es|ihnen|sich|das|bitte|jetzt|ja|auch|aber|doch|noch|einfach|lieber|besser|vorerst|erstmal|momentan|derzeit|wirklich|halt|bloß|nur|dann|sofort|wieder|danach|gleich|überhaupt|(?:dem|der|den) (?:frau|mann|herrn|kind|kleinen|patienten|patientin|baby|mutter|vater|oma|opa|sohn|tochter)")}*`;
/** steht zwischen „nicht“ und dem Tun („nur“, „so“, „zu“, „erst“ nicht: „nicht so fest drücken“ ist kein Verbot) */
const NACH = `${wort("mehr|weiter|jetzt|noch|bitte|ja|gar|auch|wieder|länger|ihm|ihr|ihn|sie|es|ihnen|sich|einfach|irgendwie")}*`;
/** nach „nicht … drücken“ ohne „Sie“: mit „einfach“, „bitte“, „jetzt“ fängt schon das Nächste an („beatmen nicht, einfach drücken“) */
const NACH_INF = `${wort("mehr|weiter|noch|gar|auch|wieder|länger|ihm|ihr|ihn|sie|es|ihnen|sich|irgendwie")}*`;
const HILFSVERB = "darf|soll|sollte|muss|braucht|dürfen|sollen|sollten|müssen|brauchen|können|könnten";
/** Verb einer Aussage („atmet“, „ist“, „hat“): ein „nicht“ dahinter gehört dazu und verbietet nichts */
const AUSSAGE = "(?!(?:jetzt|nicht|nichts|erst|fest|mit|gut|sofort|weit|leicht|selbst|sonst|laut|dort|unbedingt|überhaupt|direkt|brust|seit|haut|hart|sanft|zeit|luft|[a-zäöüß-]*saft|bereit|patient|dicht|zuerst|zuletzt|konstant|verletzt|konzentriert|braucht|halt|moment|medikament|bett|gerät|arzt|notarzt|brot|obst|blut|gesicht)\\b)[a-zäöüß]{2,}t|kann|will|bin|sind|haben|habe|hab|weiß|wissen|kriegen|schaffen|atmen|reagieren|war|waren|(?:hatte|wurde|wollte|durfte|musste|konnte|brauchte|mochte)n?|nahm|gab|trank|aß|bekam|kam|ging|lag|blieb|ließ|atmete|reagierte|könnte|würde|hätte|wäre";
const HAUPTWORT = `(?:den|dem|die|der|das|ihre[nmr]?|seine[nmr]?|sein|ihr|diese[nmrs]?|vom|am|an der|an dem|einen?|etwas|was|irgendwas|irgendetwas) (?!(?:er|sie|es|ihm|ihr|ihn|wir|ich|man|der|die|das|den|dem|auf|in|zu|zum|nicht|nichts|bitte|jetzt|${AUSSAGE}|${HILFSVERB}) )[a-zäöüß-]+`;
const VOR_H = `(?:${VOR.slice(0, -1)}|${wort(HAUPTWORT)}){0,6}`;
const NACH_H = (nach: string) => `(?:${nach.slice(0, -1)}|${wort(HAUPTWORT)}){0,5}`;
/** danach ist der Gedanke zu Ende („drücken Sie nicht mehr | er atmet“) */
const ENDE = "(?= (?:(?:bitte |danke |mehr |weiter |jetzt |und |oder )*[|.!?,]|und (?:[^ ]+ )?[a-zäöüß]+(?:en|ern|eln|tun) sie ))";

const SATZWORT = "aber|sondern|jedoch|sonst|dann|danach|stattdessen|außer|und|oder|wenn|falls|solange|sobald|bis|bevor|ob|weil|damit|obwohl|dass|denn";
const VERB = `(?:${AUSSAGE}|${HILFSVERB})`;

/** Hier beginnt ohne Satzzeichen etwas Neues */
const GRENZEN: RegExp[] = [
  // „wenn er nicht mehr husten kann | klopfen Sie“
  new RegExp(`(?<= (?:wenn|falls|solange|sobald|weil|bis|bevor) (?:[^ |.!?,]+ ){1,9}(?:${AUSSAGE}|aufhört))(?= )`, "g"),
  new RegExp(`(?= (?:aber|sondern|jedoch|sonst|dann|danach|stattdessen|außer|wenn|falls|solange|sobald|bis|bevor|ob|weil|damit|obwohl|denn) )`, "g"),
  // „drücken Sie weiter | er atmet noch nicht“, „… | die Rettung ist noch nicht da“
  new RegExp(`(?<! (?:${SATZWORT}|brauchen|müssen))(?= (?:(?:er|sie|es|das|da) (?:${VERB})|ich [a-zäöüß]+|(?:wir|man) [a-zäöüß]+) )`, "g"),
  new RegExp(`(?<! (?:${SATZWORT}|auf|in|an|mit|zwischen|über|unter|von|bei|zu|neben))(?= (?:der|die|das) [a-zäöüß-]+ (?:${AUSSAGE}|darf|soll|muss) )`, "g"),
  // „einen Saft | der schadet nicht“, „den Spray | den er sonst nimmt“
  new RegExp(`(?<! (?:${SATZWORT}|auf|in|an|mit|zwischen|über|unter|von|bei|zu|neben))(?= (?:(?:der|die) (?:${AUSSAGE})|(?:der|die|das|den|dem) (?:er|sie|es|ihm|ihr|ihn|wir|ich|man)) )`, "g"),
  // „nichts zu trinken geben | legen Sie ihn auf die Seite“
  new RegExp(`(?<! (?:${STARK}|und|oder|warum|wieso|weshalb))(?= (?!(?:${HILFSVERB}) )[a-zäöüß]+(?:en|ern|eln|tun) sie (?!${VERB} ))`, "g"),
];

interface Regel {
  /** Tun in der Grundform („nicht … klopfen“) */
  inf?: string;
  /** „… Sie“-Form: [Verb, was nach „nicht“ kommen muss]; ohne zweites: Ziel oder Satzende */
  sie?: [string, string?][];
  /** wohin („auf den Rücken“) */
  ziel?: string;
  /** Verbot nur mit diesem Ziel bzw. dieser Sache im verbotenen Stück */
  braucht?: RegExp;
  /** „kein …“, „hören Sie auf mit …“, „lassen Sie … weg“ */
  sache?: string;
  /** Sache, die auch vor dem „nicht“ stehen kann („die Beine bitte nicht hochlagern“) */
  ding?: string;
  /** auch „nichts …“ */
  nichts?: boolean;
  /** Verneinung muss am Satzanfang, nach „bitte“ oder nach „Sie dürfen/müssen …“ stehen */
  streng?: boolean;
  /** weitere Wendungen */
  extra?: string[];
}

const BRUST = "auf (?:die |den |das |seine |seinen |ihre |ihren )?(?:brust|brustkorb|brustbein|brustmitte)";
const WUNDE = "(?:direkt )?(?:auf|in) (?:die|den|das|der|dem|seine[rm]?|ihre[rm]?) (?:wunde|schnittwunde|schnitt|verletzung|stelle)";
const MASSAGE = "herzdruckmassage|herzmassage|massage|reanimation|wiederbelebung";
const TRANK = "wasser|saft|[a-zäöüß]+saft|light-saft|cola|limo|limonade|tee|kaffee|zucker|traubenzucker|getränke?|alkohol|schnaps|bier|milch|essen|trinken|süßes";
const SPRAY = "spray|[a-zäöüß]+spray|hub|hübe|sprühstoß";
const ARZNEI = "[a-zäöüß]*tabletten?|medikamente?|medizin|aspirin|tropfen|schmerzmittel";

const REGELN: [Schluessel, Regel][] = [
  ["nabelschnur", { inf: "durchschneiden|abschneiden|schneiden|ziehen|abklemmen|abbinden|durchtrennen", sie: [["schneiden|trennen|binden|klemmen", "durch|ab"], ["ziehen"]], ziel: "an der nabelschnur", ding: "nabelschnur", braucht: / nabelschnur/ }],
  ["ruecken", { inf: "klopfen|schlagen|hauen|draufklopfen", sie: [["klopfen|schlagen|hauen"]], ziel: "(?:auf|zwischen) (?:den|seinen|ihren|die) (?:rücken|schulterblätter)", sache: "klopfen|schlagen" }],
  ["rueckenlage", { inf: "legen|drehen|lagern|bringen|liegen|gelegt|gedreht", sie: [["legen|drehen|lagern|bringen"]], ziel: "(?:auf (?:den|dem|seinen|ihren)|am) rücken", braucht: / rücken/, extra: [`(?:${NICHT}) auf den rücken(?! (?:klopfen|schlagen|hauen))`] }],
  ["seitenlage", { inf: "legen|drehen|bringen|lagern|gelegt|gedreht|gebracht", sie: [["legen|drehen|bringen|lagern"]], ziel: "(?:auf die seite|in die (?:stabile )?seitenlage)", braucht: / seite/ }],
  ["aufsetzen", { inf: "aufsetzen|hinsetzen|aufrichten", sie: [["setzen|richten", "auf(?! (?:den|die|das|einen|eine))|hin|aufrecht"]], extra: [`(?:den )?oberkörper${VOR} (?:${NICHT})${NACH} (?:hochlagern|hoch lagern|aufrichten|hoch)`] }],
  ["beine_hoch", { inf: "hochlagern|hochlegen|hochheben|hoch lagern|hoch legen|anheben", sie: [["legen|lagern|heben|geben", "hoch"]], ding: "beine", braucht: / beine/ }],
  ["spray", { inf: "geben|nehmen|verwenden|benutzen|inhalieren|sprühen", sie: [["geben|nehmen|verwenden|benutzen"]], braucht: / (?:\S*spray|hub|hübe|inhalieren) /, sache: SPRAY, nichts: true }],
  ["medikamente", { inf: "geben|nehmen|einnehmen", sie: [["geben|nehmen"]], braucht: new RegExp(` (?:${ARZNEI}) `), sache: ARZNEI }],
  ["abbinden", { inf: "abbinden", sie: [["binden", "ab"]], nichts: true, sache: "abbinden" }],
  ["druck_wunde", { inf: "drücken|draufdrücken|greifen|fassen|pressen", sie: [["drücken|greifen|fassen|pressen"]], ziel: WUNDE, braucht: / (?:wunde|schnittwunde|schnitt|verletzung|stelle) /,
    extra: [`hören sie${VOR} auf(?: ,)?${VOR} ${WUNDE} zu (?:drücken|pressen)`, `hören sie${VOR} ${WUNDE}${VOR} auf(?: ,)? zu (?:drücken|pressen)`, `hören sie${VOR} (?:auf(?: ,)?${VOR} )?(?:mit dem|zum) (?:drücken|druck) ${WUNDE}(?: auf)?`] }],
  ["reanimation", { inf: "drücken|draufdrücken|weiterdrücken|pumpen|reanimieren|wiederbeleben", sie: [["drücken|pumpen|reanimieren"]], ziel: BRUST, sache: `${MASSAGE}|drücken|pumpen|reanimieren`, streng: true,
    extra: [
      `machen sie${VOR} (?:die|eine) (?:${MASSAGE})${VOR} (?:${NICHT})(?= )${NACH}${ENDE}`,
      `(?:beginnen|starten|fangen) sie${VOR} (?:${NICHT})(?= )${NACH} mit (?:der |dem )?(?:${MASSAGE}|drücken)(?= )`,
      `(?:die )?(?:${MASSAGE})${VOR} (?:${NICHT})(?= )${NACH} (?:machen|durchführen|beginnen|starten)`,
    ] }],
  ["auflage", { extra: [`(?:tun|geben|legen|schmieren|streuen) sie${VOR} (?:${NICHTS})${NACH} ${WUNDE}`] }],
  ["trinken", {
    inf: "trinken|essen|trinkt|isst|geben", sie: [["geben|trinken|essen"]], braucht: new RegExp(` (?:${TRANK}|trinkt|isst|nichts|nix) `), sache: TRANK, nichts: true,
    extra: [
      `(?:zu |zum )?(?:trinken|essen) (?:\\| )?(?:geben|lassen) sie${VOR} (?:${NICHTS}|${NICHT})`,
      `(?:geben|lassen) sie${VOR_H} (?:gar )?(?:${NICHTS})(?! (?:anderes|falsches|außer|als|weniger|auf|in|an|passieren|liegen))`,
      `(?:trinken|essen) (?:soll|darf|sollte) (?:er|sie|es)${VOR} (?:${NICHTS}|${NICHT})`,
      `weder [a-zäöüß]+ noch (?:${TRANK})`,
    ],
  }],
  ["bewegen", { inf: "bewegen|aufheben|hochheben|aufstehen", sie: [["bewegen"], ["heben", "auf|hoch"]] }],
  ["tuer", { inf: "zusperren|zumachen|absperren|abschließen|schließen", sie: [["sperren|machen|schließen", "zu|ab"], ["schließen"]], ding: "[a-zäöüß]*tür", braucht: / (?:\S*tür|zusperren|eingang) / }],
  ["geburt", { inf: "pressen|ziehen", sie: [["pressen"], ["ziehen"]], ziel: "(?:am|an dem) (?:baby|kind|kopf|köpfchen)", braucht: / (?:pressen|baby|kind|kopf|köpfchen) / }],
];

/** „nicht drücken aufhören“, „nicht so drücken, dass …“: da wird etwas anderes verneint */
const NICHT_DANACH = "(?! (?:aufhören|aufzuhören|nachlassen|unterbrechen|vergessen|stoppen|beenden|pausieren|anfangen))";

function muster(r: Regel): { re: RegExp; inf: boolean }[] {
  const vor = r.streng ? VOR : VOR_H;
  const nach = r.streng ? NACH : NACH_H(NACH);
  let inf = "";
  const nein = r.nichts ? `(?:gar )?(?:${NICHTS})|${NICHT}` : NICHT;
  // vorangestellt: „den Spray | nehmen Sie bitte nicht mehr“, „auf die Brust | drücken Sie nicht“
  const voran = r.ziel || r.sache ? `(?: (?:bitte )?(?:${r.ziel ?? "(?!)"}|(?:den |die |das |vom )?(?:${r.sache ?? "(?!)"})) \\|)?` : "";
  const out: string[] = [];
  for (const [verb, rest] of r.sie ?? []) {
    const ende = rest ? `${nach} (?:${rest})(?= )` : `(?:${r.ziel ? `${nach} ${r.ziel}(?= )|` : ""}${NACH}${ENDE})`;
    // „drücken Sie bitte nicht (mehr) (auf die Brust)“
    out.push(`${voran} (?:${verb}) sie${vor} (?:${nein})(?= )${ende}`);
    // „auf keinen Fall drücken Sie …“
    out.push(`(?<=[|.!?,]) (?:bitte )?(?:${STARK}) (?:${verb}) sie${vor}(?:${rest ? ` (?:${rest})(?= )` : r.ziel ? ` ${r.ziel}(?= )|${ENDE}` : ENDE})`);
    if (!r.streng) out.push(`(?<=[|.!?,]) (?:bitte )?(?:${STARK}) (?:${verb}) sie${VOR_H}(?:(?: etwas| was)?(?: zu| zum)? (?:trinken|essen))?(?= )`);
  }
  if (r.inf) {
    // „nicht (mehr) (auf den Rücken) klopfen“, „die Beine bitte nicht hochlagern“
    const ding = r.streng ? undefined : r.ding ?? r.sache;
    inf = `${ding ? `(?:(?: den| die| das| der)? (?:${ding})${VOR}(?= (?:${NICHT}) ))?` : ""} (?:${nein})(?= )${r.streng ? NACH_INF : NACH_H(NACH_INF)}(?: ${r.ziel ?? "(?!)"})?(?:(?: etwas| was)?(?: zu| zum)?) (?:${r.inf})(?: geben| lassen| werden)?(?= )(?! sie (?!${VERB} ))${NICHT_DANACH}(?: ${r.ziel ?? "(?!)"}(?= ))?`;
    out.push(inf);
    // „drücken brauchen Sie jetzt nicht mehr“
    out.push(`(?<=[|.!?,])(?: bitte| und| ${r.ziel ?? "(?!)"})* (?:${r.inf}) (?:brauchen|müssen|sollen|dürfen) (?:sie|wir)${VOR} (?:${NICHT})(?= )${NACH}${ENDE}`);
  }
  if (r.sache) {
    const s = r.sache;
    const kette = `(?:(?: ,| und| oder| noch| auch| zu| zum| sonst| kein[a-z]*)+ (?:${s})(?= ))*`;
    // „keinen (zweiten) Hub mehr geben“, „kein Wasser, kein Saft“
    if (!r.streng) for (const [verb] of r.sie ?? []) out.push(` (?:${verb}) sie${VOR} (?:${nein})(?= )${NACH}(?: den| die| das| einen| eine| ein| etwas| was)*(?: (?!(?:sie|nur|so|zu) )[a-zäöüß]+)? (?:${s})(?= )${kette}`);
    // „kein Bier mehr trinken“: das Tun gehört dazu
    const tun = "(?:(?: mehr| jetzt| bitte| auch| zu| zum)* (?:trinken|essen|geben|nehmen|verwenden)(?= )(?! sie ))?";
    out.push(` kein(?:e|en|er|em|es)?${r.streng ? "" : "(?: (?!(?:pausen|sorgen|schaden|schmerzen) )[a-zäöüß]+(?:en|es))?"} (?:${s})(?= )${kette}${r.streng ? `(?:${wort("mehr|bitte|jetzt|machen|durchführen|beginnen|starten|nötig|notwendig")})*${ENDE}` : tun}`);
    // „hören Sie auf mit …“, „hören Sie mit … auf“, „stoppen Sie …“, „lassen Sie … sein“, „… können Sie beenden“
    const ding = `(?: ,(?= (?:zu|mit|auf|zwischen) ))?(?: ${r.ziel ?? "(?!)"})?(?: ab)?(?: zu| zum| mit| mit dem| mit der| damit| beim| das| die)* (?:${s})(?= )`;
    out.push(` hören sie${VOR} auf${ding}`);
    if (r.ziel) out.push(` hören sie${VOR}(?: auf(?: ,)?${VOR})? ${r.ziel} zu (?:${s})(?= )`);
    out.push(` hören sie${VOR} (?:mit|mit dem|mit der) (?:${s})${VOR} auf${ENDE}`);
    out.push(` aufhören${ding}`, `(?: mit| mit dem| mit der) (?:${s})${VOR} aufhören(?= )`);
    out.push(` (?:stoppen|beenden) sie${VOR}(?: das| die| den| mit dem| mit der)? (?:${s})(?= )`);
    out.push(` lassen sie${VOR} (?:das|die|den) (?:${s})${VOR} (?:sein|weg|bleiben)(?= )`);
    out.push(`(?: das| die| den| mit dem| mit der)? (?:${s})(?: (?:können|dürfen|sollen|müssen) (?:sie|wir))?${VOR} (?:beenden|stoppen|einstellen|beendet|weglassen|(?:sein|bleiben) lassen|aufhören)(?= )(?! (?:\\| )?wir )`);
    if (r.streng) out.push(`(?<=[|.!?,])(?: bitte| das| die| eine)* (?:${s}) (?:(?:ist|wäre)${VOR} (?:${NICHT})(?= )${NACH} (?:nötig|notwendig|erforderlich)|brauchen (?:sie|wir)${VOR} (?:${NICHT})(?= )${NACH}${ENDE})`);
  }
  for (const e of r.extra ?? []) out.push(` ${e}(?= )`);
  return out.map((x) => ({ re: new RegExp(x, "g"), inf: x === inf }));
}
const MUSTER = REGELN.map(([typ, r]) => ({ typ, r, re: muster(r) }));

/** Davor steht etwas, zu dem die Verneinung gehört („er atmet nicht | drücken“), oder ein Nebensatz („wenn Sie nicht drücken“) */
const GEHOERT_DAVOR = new RegExp(` (?:${AUSSAGE})(?:${VOR.slice(0, -1)}|${wort(`${NICHT}|${HAUPTWORT}`)})* $`);
const NEBENSATZ_DAVOR = / (?:wer|wenn|falls|sobald|solange|während|nachdem|wann|ob|weil|damit|bevor|bis|ohne|statt|anstatt)(?= )/;
/** Bitte („können Sie ihn nicht auf die Seite legen“) oder Aussage („Sie können nicht aufstehen“), außer mit „bitte nicht“ */
const BITTE_DAVOR = / (?:(?:können|könnten|möchten|würden) sie|(?:sie|wir) können)(?: [^ ]+)* $/;
/** „nicht (wegen dem Knacken) aufhören zu drücken“, „erst aufhören …“: jede Verneinung im selben Stück zählt */
const VERNEINT_DAVOR = new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*|niemand|erst|nur|ohne|bevor|statt|dass|höchstens)(?= )`);
/** nach dem Verbot ist der Gedanke zu Ende, nur solche Wörter dürfen noch kommen („… nicht“, „… erst“, „… kurz“, „… links“ also nicht) */
const NACHSATZ = new RegExp(`^(?: (?:bitte|jetzt|sofort|gleich|nun|mal|mehr|einfach|ja|doch|danke|okay|an|weg|runter|herunter|${BRUST}|${WUNDE})(?= ))*(?= [|.!?,~]| und (?:(?:dann|bitte|jetzt) )*(?:[a-zäöüß]+(?:en|ern|eln|tun) sie|auf die seite|in die (?:stabile )?seitenlage) )`);
/** hinter dem Komma kommt die Einschränkung: „…, aber erst wenn wir da sind“, „…, nur kurz“ */
const FUELL = "[ |,]+(?:(?:und|aber|also|bitte|jetzt|auch|ja|wirklich|dann) )*";
const NUR_ART = "nur(?! (?:[^ ]+ ){0,3}(?:beobachten|schauen|warten|zudecken|liegen|seite|seitenlage) )|ohne|außer|bevor|ehe|höchstens|maximal|kurz";
const EINSCHRAENKUNG = new RegExp(`^${FUELL}(?:${NUR_ART}|bis (?:sie|er)) `);
const AUFHOEREN_SPAETER = new RegExp(`^${FUELL}(?:${NUR_ART}|erst(?! ?(?:ein)?mal)|frühestens|bis|sobald|solange|keinen? (?:sekunde|minute|moment)|(?:nicht|nie) (?:jetzt|gleich|sofort|früher|eher|vorher|bevor|zu|vor|länger|aufhören)) `);
/** „hören Sie auf zu drücken … und machen Sie gleich weiter“ ist nur eine Pause */
const DANN_WEITER = /(?:drücken|machen|pumpen) sie (?:[^ |.!?,]+ ){0,3}(?:weiter|wieder) | (?:dann|sofort|gleich) (?:(?:wieder|sofort|gleich) )*(?:weiter|weitermachen|weiterdrücken|drücken) /;
/** „nicht auf den Rücken leicht, …“, „nicht drücken als …“: nur die Art ist gemeint */
const ART_DANACH = /^ (?:mit|so(?! lange)|zu|ohne|wie|leicht|sanft|zaghaft|fest|links|rechts|seitlich|oben|unten|ganz (?:oben|unten|leicht|sanft)) /;
const ALS_DANACH = /^[^|.!?,]* als (?!(?:nächstes|erstes) )/;
/** „sondern …“ mit einem klar anderen Tun („sondern legen Sie ihn auf die Seite“) */
const ANDERES_TUN = / (?:[a-zäöüß]+(?:en|ern|eln) sie|(?:auf|in) (?:die|den|der|dem) (?:stabile )?(?:seite|seitenlage|rücken)|husten|beobachten|schauen|warten|zudecken|flach|hinlegen|hinsetzen|aufsetzen|aufrecht|liegen) /;
/** „Er hat also keine Medikamente genommen“, „Sie kann leider nicht aufstehen“: eine Feststellung */
const WER = "(?:er|sie|es|ich|wir|man|der|die|das|(?:der|die|das|ihr|ihre|sein|seine) [a-zäöüß-]+)";
const BEIWORT = wort("also|heute|gerade|bisher|leider|eh|schon|immer|meistens|normalerweise|eigentlich|anscheinend|offenbar|zurzeit|sonst|selber|selbst|allein|alleine|daheim|zuhause|ohnehin|sicher|wohl|seit gestern");
const FESTSTELLUNG = new RegExp(`^(?: (?:okay|ok|gut|ja|also|dann|aha|und|aber))*(?: ${WER} (?:(?:${AUSSAGE})(?:${VOR.slice(0, -1)}|${BEIWORT}|${wort(`${NICHT}|${HAUPTWORT}`)})*|(?:kann|will|möchte|mag|(?:hatte|wurde|wollte|durfte|musste|konnte|brauchte)n?|bekam|nahm|war)(?: [^ ]+)*)| (?:${AUSSAGE}) (?:er|sie|es)(?:${VOR.slice(0, -1)}|${BEIWORT})*| (?:sie|wir) (?!(?:${HILFSVERB}) )[a-zäöüß]+en(?:${VOR.slice(0, -1)}|${BEIWORT})*) $`);
/** „Keine Medikamente.“ allein sagt nur, was ist; ein Verbot braucht „bitte“ oder ein Tun dabei */
const AUFTRAG = / (?:bitte|geben|nehmen|lassen|trinken|essen|verwenden|benutzen|machen|darf|soll|sollte|[a-zäöüß]+(?:en|ern|eln|tun) sie|sie (?:dürfen|sollen|müssen)) /;
/**
 * Das darf vor „nicht … drücken“ (ohne „Sie“ dazwischen) stehen: Füllwörter, Personen und Sachen, „Sie dürfen“, „jetzt müssen Sie“, „lassen Sie ihn“.
 * Steht dort etwas anderes, gehört das „nicht“ dazu („beatmen müssen Sie nicht | weiter drücken“, „warten Sie nicht | auf die Seite legen“).
 */
const FUELLWORT = "nein|stopp?|okay|ok|gut|moment|achtung|also|und|oder|sondern|danke|hier|heute|vorher|inzwischen|derweil|weiterhin|trotzdem|deshalb|deswegen|unbedingt|vorsichtshalber|ab jetzt|ab sofort|beim [a-zäöüß]+|bis dahin|auf die (?:brust|wunde|seite)|auf den rücken";
const FUELLE = `(?:${VOR.slice(0, -1)}|${wort(FUELLWORT)})`;
const MIT_SACHE = `(?:${FUELLE}|${wort(`${HAUPTWORT}|(?:auf|in) (?:den|die|das|der|dem) (?!(?:brust|wunde|seite|rücken) )[a-zäöüß]+|(?:${NICHTS})(?: mehr)?(?: zu| zum)? (?:essen|trinken)`)})*`;
const PERSON = "(?:sie|er|es|wir|man|(?:der|die|das|ihre?|seine?) [a-zäöüß-]+)";
const ZUM_TUN = new RegExp([
  `^(?:.* (?:und|aber|sondern))?${MIT_SACHE} $`,
  `^(?:.* (?:und|aber|sondern))?(?! das (?:${HILFSVERB}))${FUELLE}*(?: ${PERSON} (?:${HILFSVERB})| (?:${HILFSVERB}) ${PERSON}| (?:lassen|tun) sie)${MIT_SACHE} $`,
  ` dass ${PERSON}${MIT_SACHE} $`,
  // „er atmet wieder bitte nicht drücken“
  ` (?:${AUSSAGE})(?: (?![^ ]+(?:en|ern|eln) )[^ ]+)* bitte${FUELLE}* $`,
].join("|"));
/** „die Beine dürfen Sie nicht hochlagern“: das Tun steht gleich nach „nicht“ */
const SACHE_VORN = new RegExp(`^${wort(HAUPTWORT)} (?:${HILFSVERB}) ${PERSON}${VOR} (?:${NICHT})(?: mehr)? [^ ]+ $`);
/** eindeutig, egal was davor steht: „nichts mehr“, „nichts zu trinken“, „nichts essen“ */
const EINDEUTIG = new RegExp(`(?: bitte (?:${NICHT}) mehr| (?:${NICHTS}) (?:mehr|zu|zum|trinken|essen)) `);
/** „darf er nichts trinken“, „sollte er keine Tabletten nehmen“ am Satzanfang: eine Frage ohne Fragezeichen */
const FRAGE_DAVOR = new RegExp(`^(?: (?:okay|ok|aha|und|hm|bitte))* (?:${HILFSVERB}) ${PERSON} `);
/** hier darf ein strenges Verbot anfangen */
const STRENG_DAVOR = new RegExp(`^(?: (?:nein|stopp?|halt|okay|gut|ja|moment|achtung|also|und|oder|aber|sondern|dann|danach|jetzt|sie|er|wir|ihn|auch|nur|lieber|besser|einfach|bitte))* $| bitte${VOR} $|(?: (?:sie|er|wir) (?:${HILFSVERB})| (?:${HILFSVERB}|machen|beginnen|starten) (?:sie|er|wir))${VOR} $`);
/** „drücken Sie nicht“, „drücken brauchen Sie nicht“: hier ist klar, wozu das „nicht“ gehört */
const SIE_FORM = / (?:drücken|pumpen|reanimieren|machen|beginnen|starten|fangen|brauchen|müssen|sollen|dürfen) sie | und (?:[^ ]+ )?(?:hören|stoppen|beenden|lassen) sie /;
/** „mit den Fingern | drücken Sie nicht“: ohne Verb davor gehört das Stück noch zum selben Satz */
const EIGENER_SATZ = new RegExp(` (?:${AUSSAGE}|[a-zäöüß]+(?:en|ern|eln|tun) sie)(?= )|^(?: (?:nein|stopp?|halt|okay|gut|ja|moment|achtung|also|und|aber|dann|jetzt|nur|lieber|besser|einfach|bitte|${BRUST}|das|die ${MASSAGE.replace(/\|/g, "|die ")}))* $`);
const BEDINGT = /^ (?:(?:und|aber|auch|nur|erst|dann|außer) )*(?:wenn|falls|sobald|solange|während|sofern) /;

/** „… aufhören, wenn die Rettung da ist“ heißt weitermachen */
const HILFE_DA = / (?:wir|ich|jemand|rettung|rettungswagen|kollegen|mannschaft|leute|sanitäter(?:in)?|(?:not)?arzt|(?:not)?ärztin|helfer|feuerwehr|hubschrauber|team|defi|übernimmt|übernehmen|abgelöst|ablöst|ablösen) /;

interface Zerlegt {
  /** der Satz ohne die verbotenen Stücke (davon bleibt ein Punkt) */
  rest: string;
  /** dasselbe ohne Nebensätze („Wenn er trinken will …“) */
  haupt: string;
  verboten: Schluessel[];
}

/** Herzdruckmassage: rundherum darf nichts stehen, was etwas anderes bedeuten könnte */
function strengErlaubt(vorher: string, davor: string, stueck: string, danach: string): boolean {
  if (!NACHSATZ.test(danach) || EINSCHRAENKUNG.test(danach.replace(NACHSATZ, ""))) return false;
  const satz = (vorher.split(/[.!?]/).pop() ?? "").split(",");
  const vorigesStueck = (satz[satz.length - 1].split("|").slice(0, -1).filter((x) => x.trim()).pop() ?? "").trim();
  if (!davor.trim() && vorigesStueck && !EIGENER_SATZ.test(` ${vorigesStueck} `)) return false;
  if (/^ (?:bitte )?aufhören /.test(stueck) && !davor.trim() && VERNEINT_DAVOR.test(satz.join(" "))) return false;
  return SIE_FORM.test(davor.slice(-5, -1) + stueck) || STRENG_DAVOR.test(davor);
}

/** „nicht auf die Brust links, sondern in der Mitte“, „nicht weiter drücken als …“: verboten ist nur die Art, nicht das Tun */
function nurDieArt(r: Regel, danach: string): boolean {
  if (ALS_DANACH.test(danach) || (r.ziel && ART_DANACH.test(danach))) return true;
  const m = /^([^.!?]*?) sondern( [^.!?]*)/.exec(danach);
  if (!m || new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*) `).test(m[1])) return false;
  // dasselbe Tun, dasselbe Ziel oder dieselbe Sache noch einmal
  const eigenes = [r.inf, r.ziel, r.sache, r.ding, ...(r.sie ?? []).filter(([, rest]) => !rest).map(([v]) => v)].filter(Boolean).join("|");
  return new RegExp(` (?:${eigenes}) `).test(`${m[2]} `) || (!!r.ziel && !ANDERES_TUN.test(`${m[2]} `));
}

/** Satz in Verbotenes und den Rest zerlegen; null, wenn nichts verboten ist */
export function verbotZerlegen(satz: string): Zerlegt | null {
  let t = ` ${satz.toLowerCase().replace(/[„“"‚‘]/g, "").replace(/[…–—;:]|\s-\s/g, ",").replace(/([,.!?]+)/g, " $1 ").replace(/\s+/g, " ").trim()} . `;
  // „geben S’ ihm“, „gebens ihm“ → „geben Sie ihm“
  t = t.replace(/ ([a-zäöüß]+(?:en|ern|eln)|tun) s['’´`]?(?= )/g, " $1 sie").replace(/ (geben|legen|drücken|machen|lassen|nehmen|halten|setzen|klopfen|schlagen|drehen|hören|binden|stoppen)s['’]?(?= )/g, " $1 sie");
  if (!MUSTER_GROB.test(t)) return null;
  // zuerst alle Grenzen suchen, dann setzen
  const stellen = new Set<number>();
  for (const re of GRENZEN) for (const m of t.matchAll(re)) stellen.add(m.index);
  for (const i of [...stellen].sort((a, b) => b - a)) t = `${t.slice(0, i)} |${t.slice(i)}`;
  t = ` |${t}`;
  const verboten = new Set<Schluessel>();
  for (const { typ, r, re } of MUSTER) {
    for (const { re: x, inf } of re) {
      let vorn = "";
      t = t.replace(x, (m: string, ...a: unknown[]) => {
        const i = a.find((y) => typeof y === "number") as number;
        const stueck = `${m} `;
        const davor = `${t.slice(0, i).split(/[|.!?,]/).pop() ?? ""} `;
        const sacheVorn = inf && !r.streng && SACHE_VORN.test(davor.slice(0, -1) + stueck);
        if (r.braucht && !r.braucht.test(sacheVorn ? davor + stueck : stueck)) return m;
        const danach = t.slice(i + m.length);
        const nein = new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*|weder) `).test(stueck);
        if (nein) {
          // „wurde ihm nichts zu trinken gegeben“: das ist schon vorbei
          if (/^ (?:ge[a-zäöüß]+(?:en|t)|bekommen|verabreicht|worden) /.test(danach)) return m;
          // „Warum drücken Sie nicht?“ ist weder Anleitung noch Verbot
          if (/ (?:warum|wieso|weshalb) /.test(davor)) return " ~";
          const klar = EINDEUTIG.test(`${davor.slice(-7, -1)}${stueck}`);
          if (inf && !klar && !sacheVorn && !ZUM_TUN.test(davor)) return m;
          if ((!klar && GEHOERT_DAVOR.test(davor)) || FRAGE_DAVOR.test((t.slice(0, i).split(/[.!?]/).pop() ?? "").replace(/^ \|/, "") + stueck) || NEBENSATZ_DAVOR.test(davor)) return m;
          if (!/ bitte $/.test(davor) && FESTSTELLUNG.test(davor)) return m;
          if (BITTE_DAVOR.test(davor) && !/ (?:nichts|nix|kein[a-z]*|nicht mehr) /.test(stueck) && !/ bitte $/.test(davor)) return m;
          if (!r.streng && /^ kein/.test(m) && !AUFTRAG.test(`${t.slice(0, i).split(/[.!?]/).pop()}${m}${danach.split(/[.!?]/)[0]}`)) return m;
        } else if (VERNEINT_DAVOR.test(davor + stueck) || NEBENSATZ_DAVOR.test(davor) || !NACHSATZ.test(danach) || AUFHOEREN_SPAETER.test(danach.replace(NACHSATZ, "")) || DANN_WEITER.test(danach)) return m;
        if (r.streng && !strengErlaubt(t.slice(0, i), davor, stueck, danach)) return m;
        if (nurDieArt(r, danach)) return m;
        // „Drücken Sie nicht?“ ist eine Frage
        if (/^[^|.!,]*\?/.test(danach) && !/ bitte /.test(davor + stueck)) return m;
        // „Wenn er wieder atmet, hören Sie auf zu drücken“ gilt erst später
        const teile = (t.slice(0, i).split(/[.!?]/).pop() ?? "").split(/[|,]/).filter((y) => y.trim());
        const nebensatz = [teile[teile.length - (davor.trim() ? 2 : 1)] ?? "", danach.replace(/^[ |,]+/, " ").split(/[|.!?,]/)[0]].find((y) => BEDINGT.test(y));
        if (nebensatz && (r.streng || !nein)) return HILFE_DA.test(nebensatz) ? m : " ~";
        verboten.add(typ);
        if (sacheVorn) vorn = davor.slice(0, -1);
        return " .";
      });
      // „die Nabelschnur dürfen Sie | nicht abschneiden“: der Anfang gehört zum Verbot
      if (vorn) t = t.replace(`${vorn} .`, " .");
    }
  }
  // „nichts zu essen | und zu trinken“, „keinen Saft | oder Cola“: das Verbot gilt weiter
  if (verboten.has("trinken")) t = t.replace(new RegExp(` \\.(?:(?:(?: ,| und| oder| noch| auch| zu| zum| was| etwas)* (?:trinken|essen|rauchen))+|(?: ,)? oder(?: auch| einen?| eine| etwas)* (?:${TRANK}))(?= )`, "g"), " .");
  // Hände weg von der Brust ist keine Anleitung zum Drücken
  t = t.replace(/ (?:die |ihre )?hände(?: jetzt| bitte| wieder| sofort)*(?: weg| runter| herunter)? von (?:der|seiner|ihrer) brust(?= )/g, (m: string, i: number) => (VERNEINT_DAVOR.test(`${t.slice(0, i).split(/[|.!?,]/).pop() ?? ""} `) || (!verboten.has("reanimation") && (!NACHSATZ.test(t.slice(i + m.length)) || AUFHOEREN_SPAETER.test(t.slice(i + m.length).replace(NACHSATZ, "")))) ? m : " ~"));
  if (!/ ~/.test(t) && !verboten.size) return null;
  const haupt = t.replace(/(?<=[|.!?,~]) (?:(?:und|aber|auch|nur|erst|dann) )*(?:wenn|falls|solange|sobald|weil) [^|.!?,~]*/g, " ");
  const glatt = (x: string) => x.replace(/~/g, ".").replace(/ \|/g, "").replace(/ (?=[,.!?])/g, "").trim();
  return { rest: glatt(t), haupt: glatt(haupt), verboten: [...verboten] };
}
/** spart die Arbeit bei Sätzen, in denen gar nichts verboten sein kann */
const MUSTER_GROB = new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*|weder|aufhören|auf|stoppen|beenden|beendet|einstellen|weglassen|lassen|hände) `);

export type VerbotTyp = "trinken" | "spray" | "medikamente" | "druck_wunde" | "abbinden" | "reanimation" | "ruecken" | "rueckenlage" | "seitenlage" | "aufsetzen" | "beine_hoch" | "nabelschnur" | "sonst";

/** Verbote zur Tür, zur Geburt und zum Belegen der Wunde haben keinen eigenen Text, „nicht bewegen“ ist selbst eine Anleitung */
type Schluessel = Exclude<VerbotTyp, "sonst"> | "bewegen" | "tuer" | "geburt" | "auflage";

interface Verbot {
  /** so gehört es zu den Anleitungen (kommt dieselbe Anleitung im selben Satz vor, zählt die Anleitung) */
  gegen?: string;
  /** für die KI: das sollst du lassen */
  kern: string;
  /** so sagt es der Anrufer [über den Patienten, Selbstanrufer] */
  sagt: [string, string];
  /** Antworten, die das Gegenteil behaupten */
  gegenteil?: RegExp;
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
    if (x === "tuer" || x === "geburt" || x === "auflage") {
      if (!anleitung.includes(x === "auflage" ? "druck_blutung" : x)) out.add("sonst");
      // „lassen Sie ihn kräftig husten, klopfen Sie nicht“: Husten ist die Anleitung, das Klopfen bleibt verboten
    } else if (x === "ruecken" || !VERBOTE[x].gegen || !anleitung.includes(VERBOTE[x].gegen!)) out.add(x);
  }
  return [...out];
}
