/**
 * Verbote am Telefon („Geben Sie ihm nichts zu trinken“), auch ohne Satzzeichen, wie sie aus der Spracherkennung kommen.
 *
 * Grundsatz: im Zweifel ist es kein Verbot, dann gilt der Satz als Anleitung. Ein Verbot zählt nur, wenn die Verneinung direkt
 * beim Tun steht; dazwischen dürfen nur Fürwörter und kurze Umstandswörter stehen. Für die Herzdruckmassage gilt es noch strenger.
 * Nur das verbotene Stück wird aus dem Satz genommen, alles andere bleibt für die Anleitungen stehen.
 */

/** Wörter als Suchmuster: jedes steht mit einem Leerzeichen davor („ nicht“ | „ auf keinen fall“) */
const wort = (w: string) => `(?: (?:${w})(?= ))`;

const STARK = "(?:auf|unter) (?:gar )?keinen (?:fall|umständen)|niemals|nie|keinesfalls";
const NICHT = `ja nicht|gar nicht|nicht|net|ned|${STARK}`;
const NICHTS = "nichts|nix";
/** steht zwischen „… Sie“ und „nicht“ */
const VOR = `${wort("ihm|ihr|ihn|sie|es|ihnen|sich|das|bitte|jetzt|ja|auch|aber|doch|noch|einfach|lieber|besser|vorerst|erstmal|momentan|derzeit|wirklich|halt|bloß|nur|dann|sofort|wieder|danach|gleich|(?:dem|der|den) (?:frau|mann|herrn|kind|kleinen|patienten|patientin|baby|mutter|vater|oma|opa|sohn|tochter)")}*`;
/** steht zwischen „nicht“ und dem Tun („nur“, „so“, „zu“, „erst“ nicht: „nicht so fest drücken“ ist kein Verbot) */
const NACH = `${wort("mehr|weiter|jetzt|noch|bitte|ja|gar|auch|wieder|länger|ihm|ihr|ihn|sie|es|ihnen|sich|einfach|irgendwie")}*`;
const HAUPTWORT = "(?:den|dem|die|der|das|ihre[nmr]?|seine[nmr]?|sein|ihr|diese[nmrs]?|vom|am|an der|an dem|einen?|etwas|was|irgendwas|irgendetwas) (?!(?:sie|zu|zum|nicht|nichts|bitte|jetzt) )[a-zäöüß-]+";
const VOR_H = `(?:${VOR.slice(0, -1)}|${wort(HAUPTWORT)}){0,6}`;
const NACH_H = `(?:${NACH.slice(0, -1)}|${wort(HAUPTWORT)}){0,5}`;
/** danach ist der Gedanke zu Ende („drücken Sie nicht mehr | er atmet“) */
const ENDE = "(?= (?:bitte |mehr |weiter |jetzt |und |oder )*[|.!?,])";

const SATZWORT = "aber|sondern|jedoch|sonst|dann|danach|stattdessen|außer|und|oder|wenn|falls|solange|sobald|bis|bevor|ob|weil|damit|obwohl|dass|denn";
const HILFSVERB = "darf|soll|sollte|muss|braucht|dürfen|sollen|sollten|müssen|brauchen|können|könnten";
/** Verb einer Aussage („atmet“, „ist“, „hat“): ein „nicht“ dahinter gehört dazu und verbietet nichts */
const AUSSAGE = "(?!(?:jetzt|nicht|nichts|erst|fest|mit|gut|sofort|weit|leicht|selbst|sonst|laut|dort|unbedingt|überhaupt|direkt|brust|seit|haut|hart|sanft|zeit|luft|saft|bereit|patient|dicht|zuerst|zuletzt|konstant|verletzt|konzentriert|braucht)\\b)[a-zäöüß]{2,}t|kann|will|bin|sind|haben|habe|hab|weiß|wissen|kriegen|schaffen|atmen|reagieren";
const VERB = `(?:${AUSSAGE}|${HILFSVERB})`;

/** Hier beginnt ohne Satzzeichen etwas Neues */
const GRENZEN: RegExp[] = [
  // „wenn er nicht mehr husten kann | klopfen Sie“
  new RegExp(`(?<= (?:wenn|falls|solange|sobald|weil) (?:[^ |.!?,]+ ){1,9}(?:${AUSSAGE}|aufhört))(?= )`, "g"),
  new RegExp(`(?= (?:aber|sondern|jedoch|sonst|dann|danach|stattdessen|außer|wenn|falls|solange|sobald|bis|bevor|ob|weil|damit|obwohl|denn) )`, "g"),
  // „drücken Sie weiter | er atmet noch nicht“, „… | die Rettung ist noch nicht da“
  new RegExp(`(?<! (?:${SATZWORT}))(?= (?:(?:er|sie|es|das|da) (?:${VERB})|ich [a-zäöüß]+|(?:wir|man) [a-zäöüß]+) )`, "g"),
  new RegExp(`(?<! (?:${SATZWORT}|auf|in|an|mit|zwischen|über|unter|von|bei|zu|neben))(?= (?:der|die|das) [a-zäöüß-]+ (?:${AUSSAGE}|darf|soll|muss) )`, "g"),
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
const WUNDE = "(?:direkt )?(?:auf|in) (?:die|den|das|seine|ihre) (?:wunde|schnittwunde|schnitt|verletzung|stelle)";
const MASSAGE = "herzdruckmassage|herzmassage|massage|reanimation|wiederbelebung";
const TRANK = "wasser|saft|[a-zäöüß]+saft|light-saft|cola|limo|limonade|tee|kaffee|zucker|traubenzucker|getränke?|alkohol|schnaps|bier|milch|essen|trinken|süßes";
const SPRAY = "spray|[a-zäöüß]+spray|hub|hübe|sprühstoß";
const ARZNEI = "[a-zäöüß]*tabletten?|medikamente?|medizin|aspirin|tropfen|schmerzmittel";

/** „nicht drücken mit den Fingern“: nur die Art ist gemeint */
const NICHT_SO = "(?! (?:mit|so|zu|nur|am|im|ohne|ist|auf (?!die seite|den rücken)|in (?!die (?:stabile )?seiten)))";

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
  ["druck_wunde", { inf: "drücken|draufdrücken|greifen|fassen|pressen", sie: [["drücken|greifen|fassen|pressen"]], ziel: WUNDE, braucht: / (?:wunde|schnittwunde|schnitt|verletzung|stelle) / }],
  ["reanimation", { inf: "drücken|draufdrücken|weiterdrücken|pumpen|reanimieren|wiederbeleben", sie: [["drücken|pumpen|reanimieren"]], ziel: BRUST, sache: `${MASSAGE}|drücken|pumpen|reanimieren`, streng: true,
    extra: [
      `machen sie${VOR} (?:die|eine) (?:${MASSAGE})${VOR} (?:${NICHT})(?= )${NACH}${ENDE}`,
      `(?:beginnen|starten|fangen) sie${VOR} (?:${NICHT})(?= )${NACH} mit (?:der |dem )?(?:${MASSAGE}|drücken)(?= )${NICHT_SO}`,
      `(?:die )?(?:${MASSAGE})${VOR} (?:${NICHT})(?= )${NACH} (?:machen|durchführen|beginnen|starten)`,
    ] }],
  ["auflage", { extra: [`(?:tun|geben|legen|schmieren|streuen) sie${VOR} (?:${NICHTS})${NACH} ${WUNDE}`] }],
  ["trinken", {
    inf: "trinken|essen|trinkt|isst|geben", sie: [["geben"]], braucht: new RegExp(` (?:${TRANK}|trinkt|isst|nichts|nix) `), sache: TRANK, nichts: true,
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

function muster(r: Regel): RegExp[] {
  const vor = r.streng ? VOR : VOR_H;
  const nach = r.streng ? NACH : NACH_H;
  const nein = r.nichts ? `(?:gar )?(?:${NICHTS})|${NICHT}` : NICHT;
  const so = r.streng ? NICHT_SO : "";
  // vorangestellt: „den Spray | nehmen Sie bitte nicht mehr“, „auf die Brust | drücken Sie nicht“
  const voran = r.ziel || r.sache ? `(?: (?:bitte )?(?:${r.ziel ?? "(?!)"}|(?:den |die |das |vom )?(?:${r.sache ?? "(?!)"})) \\|)?` : "";
  const out: string[] = [];
  for (const [verb, rest] of r.sie ?? []) {
    const ende = rest ? `${nach} (?:${rest})(?= )` : `(?:${r.ziel ? `${nach} ${r.ziel}(?= )${so}|` : ""}${NACH}${ENDE})`;
    // „drücken Sie bitte nicht (mehr) (auf die Brust)“
    out.push(`${voran} (?:${verb}) sie${vor} (?:${nein})(?= )${ende}`);
    // „auf keinen Fall drücken Sie …“
    out.push(`(?<=[|.!?,]) (?:bitte )?(?:${STARK}) (?:${verb}) sie${vor}(?:${rest ? ` (?:${rest})(?= )` : r.ziel ? ` ${r.ziel}(?= )${so}|${ENDE}` : ENDE})`);
    if (!r.streng) out.push(`(?<=[|.!?,]) (?:bitte )?(?:${STARK}) (?:${verb}) sie${VOR_H}(?:(?: etwas| was)?(?: zu| zum)? (?:trinken|essen))?(?= )`);
  }
  if (r.inf) {
    // „nicht (mehr) (auf den Rücken) klopfen“, „die Beine bitte nicht hochlagern“
    const ding = r.streng ? undefined : r.ding ?? r.sache;
    out.push(`${ding ? `(?:(?: den| die| das| der)? (?:${ding})${VOR}(?= (?:${NICHT}) ))?` : ""} (?:${nein})(?= )${nach}(?: ${r.ziel ?? "(?!)"})?(?:(?: etwas| was)?(?: zu| zum)?) (?:${r.inf})(?: geben| lassen| werden)?(?= )(?! sie (?!${VERB} ))${NICHT_DANACH}${so}(?: ${r.ziel ?? "(?!)"}(?= ))?`);
    // „drücken brauchen Sie jetzt nicht mehr“
    out.push(`(?<=[|.!?,])(?: bitte| und| ${r.ziel ?? "(?!)"})* (?:${r.inf}) (?:brauchen|müssen|sollen|dürfen) (?:sie|wir)${VOR} (?:${NICHT})(?= )${NACH}${ENDE}`);
  }
  if (r.sache) {
    const s = r.sache;
    const kette = `(?:(?: ,| und| oder| noch| auch| zu| zum| sonst| kein[a-z]*)+ (?:${s})(?= ))*`;
    // „keinen (zweiten) Hub mehr geben“, „kein Wasser, kein Saft“
    if (!r.streng) for (const [verb] of r.sie ?? []) out.push(` (?:${verb}) sie${VOR} (?:${nein})(?= )${NACH}(?: den| die| das| einen| eine| ein| etwas| was)*(?: (?!(?:sie|nur|so|zu) )[a-zäöüß]+)? (?:${s})(?= )${kette}`);
    out.push(` kein(?:e|en|er|em|es)?${r.streng ? "" : "(?: (?!(?:pausen|sorgen|schaden|schmerzen) )[a-zäöüß]+(?:en|es))?"} (?:${s})(?= )${kette}${r.streng ? `(?:${wort("mehr|bitte|jetzt|machen|durchführen|beginnen|starten|nötig|notwendig")})*${ENDE}` : ""}`);
    // „hören Sie auf mit …“, „hören Sie mit … auf“, „stoppen Sie …“, „lassen Sie … sein“, „… können Sie beenden“
    const ding = `(?: ,(?= (?:zu|mit|auf|zwischen) ))?(?: ${r.ziel ?? "(?!)"})?(?: ab)?(?: zu| zum| mit| mit dem| mit der| damit| beim| das| die)* (?:${s})(?= )`;
    out.push(` hören sie${VOR} auf${ding}`);
    if (r.ziel) out.push(` hören sie${VOR}(?: auf(?: ,)?${VOR})? ${r.ziel} zu (?:${s})(?= )`);
    out.push(` hören sie${VOR} (?:mit|mit dem|mit der) (?:${s})${VOR} auf${ENDE}`);
    out.push(` aufhören${ding}`, `(?: mit| mit dem| mit der) (?:${s})${VOR} aufhören(?= )`);
    out.push(` (?:stoppen|beenden) sie${VOR}(?: das| die| den| mit dem| mit der)? (?:${s})(?= )`);
    out.push(` lassen sie${VOR} (?:das|die|den) (?:${s})${VOR} (?:sein|weg|bleiben)(?= )`);
    out.push(`(?: das| die| den| mit dem| mit der)? (?:${s})(?: (?:können|dürfen|sollen|müssen) (?:sie|wir))?${VOR} (?:beenden|stoppen|einstellen|beendet|weglassen|(?:sein|bleiben) lassen|aufhören)(?= )`);
    if (r.streng) out.push(`(?<=[|.!?,])(?: bitte| das| die| eine)* (?:${s}) (?:(?:ist|wäre)${VOR} (?:${NICHT})(?= )${NACH} (?:nötig|notwendig|erforderlich)|brauchen (?:sie|wir)${VOR} (?:${NICHT})(?= )${NACH}${ENDE})`);
  }
  for (const e of r.extra ?? []) out.push(` ${e}(?= )`);
  return out.map((x) => new RegExp(x, "g"));
}
const MUSTER = REGELN.map(([typ, r]) => ({ typ, r, re: muster(r) }));

/** Davor steht etwas, zu dem die Verneinung gehört („er atmet nicht | drücken“), oder ein Nebensatz („wenn Sie nicht drücken“) */
const GEHOERT_DAVOR = new RegExp(` (?:${AUSSAGE})(?:${VOR.slice(0, -1)}|${wort(`${NICHT}|${HAUPTWORT}`)})* $`);
const NEBENSATZ_DAVOR = / (?:wer|wenn|falls|ob|weil|damit|bevor|bis|ohne|statt|anstatt)(?= )/;
/** Bitte („können Sie ihn nicht auf die Seite legen“) oder Aussage („Sie können nicht aufstehen“), außer mit „bitte nicht“ */
const BITTE_DAVOR = / (?:(?:können|könnten|möchten|würden) sie|(?:sie|wir) können)(?: [^ ]+)* $/;
/** „nicht aufhören zu drücken“, „erst aufhören …“ */
const VERNEINT_DAVOR = new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*|erst|ohne|bevor|statt|dass)(?: [^ ]+){0,4} $`);
/** „stoppen Sie die Herzdruckmassage nicht“ */
const VERNEINT_DANACH = new RegExp(`^${VOR} (?:${NICHT}) `);
/** hier darf ein strenges Verbot anfangen */
const STRENG_DAVOR = new RegExp(`^(?: (?:nein|stopp?|halt|okay|gut|ja|moment|achtung|also|und|oder|aber|sondern|dann|danach|jetzt|sie|er|wir|ihn|auch|nur|lieber|besser|einfach|bitte))* $| bitte${VOR} $|(?: (?:sie|er|wir) (?:${HILFSVERB})| (?:${HILFSVERB}|machen|beginnen|starten) (?:sie|er|wir))${VOR} $`);
/** „drücken Sie nicht“, „drücken brauchen Sie nicht“: hier ist klar, wozu das „nicht“ gehört */
const SIE_FORM = / (?:drücken|pumpen|reanimieren|machen|beginnen|starten|fangen|brauchen|müssen|sollen|dürfen) sie /;
const STOPP = / (?:hören|aufhören|stoppen|beenden|lassen|einstellen|beendet|weglassen|weg) /;
const BEDINGT = /^ (?:(?:und|aber|auch|nur|erst|dann|außer) )*(?:wenn|falls|sobald|solange) /;

/** „… aufhören, wenn die Rettung da ist“ heißt weitermachen */
const HILFE_DA = / (?:wir|ich|jemand|rettung|kollegen|sanitäter|notarzt|helfer|feuerwehr|hubschrauber|team|defi) /;

interface Zerlegt {
  /** der Satz ohne die verbotenen Stücke (davon bleibt ein Punkt) */
  rest: string;
  /** dasselbe ohne Nebensätze („Wenn er trinken will …“) */
  haupt: string;
  verboten: Schluessel[];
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
    for (const x of re) {
      t = t.replace(x, (m: string, ...a: unknown[]) => {
        const i = a.find((y) => typeof y === "number") as number;
        const stueck = `${m} `;
        if (r.braucht && !r.braucht.test(stueck)) return m;
        const davor = `${t.slice(0, i).split(/[|.!?,]/).pop() ?? ""} `;
        const danach = t.slice(i + m.length);
        const nein = new RegExp(` (?:${NICHT}|${NICHTS}|kein[a-z]*|weder) `).test(stueck);
        if (nein) {
          // „Warum drücken Sie nicht?“ ist weder Anleitung noch Verbot
          if (/ (?:warum|wieso|weshalb) /.test(davor)) return " ~";
          if (GEHOERT_DAVOR.test(davor) || NEBENSATZ_DAVOR.test(davor)) return m;
          if (BITTE_DAVOR.test(davor) && !/ (?:nichts|nix|kein[a-z]*|nicht mehr) /.test(stueck) && !/ bitte $/.test(davor)) return m;
          if (r.streng && !SIE_FORM.test(stueck) && !STRENG_DAVOR.test(davor)) return m;
        } else if (STOPP.test(stueck) && (VERNEINT_DAVOR.test(davor) || NEBENSATZ_DAVOR.test(davor) || VERNEINT_DANACH.test(danach))) return m;
        // „Drücken Sie nicht?“ ist eine Frage
        if (/^[^|.!,]*\?/.test(danach) && !/ bitte /.test(davor + stueck)) return m;
        // „Wenn er wieder atmet, hören Sie auf zu drücken“ gilt erst später
        const teile = (t.slice(0, i).split(/[.!?]/).pop() ?? "").split(/[|,]/).filter((y) => y.trim());
        const nebensatz = [teile[teile.length - (davor.trim() ? 2 : 1)] ?? "", danach.replace(/^[ |,]+/, " ").split(/[|.!?,]/)[0]].find((y) => BEDINGT.test(y));
        if (nebensatz && (r.streng || !nein)) return HILFE_DA.test(nebensatz) ? m : " ~";
        verboten.add(typ);
        return " .";
      });
    }
  }
  // „nichts zu essen | und zu trinken“, „keinen Saft | oder Cola“: das Verbot gilt weiter
  if (verboten.has("trinken")) t = t.replace(new RegExp(` \\.(?:(?:(?: ,| und| oder| noch| auch| zu| zum| was| etwas)* (?:trinken|essen|rauchen))+|(?: ,)? oder(?: auch| einen?| eine| etwas)* (?:${TRANK}))(?= )`, "g"), " .");
  // Hände weg von der Brust ist keine Anleitung zum Drücken
  t = t.replace(/ (?:die |ihre )?hände(?: jetzt| bitte| wieder| sofort)*(?: weg)? von (?:der|seiner|ihrer) brust(?= )/g, (m: string, i: number) => (VERNEINT_DAVOR.test(`${t.slice(0, i).split(/[|.!?,]/).pop() ?? ""} `) ? m : " ~"));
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
