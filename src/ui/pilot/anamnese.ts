/**
 * Anamnese für die Pilotenansicht (1.0.5-beta): was passiert ist, aus Sicht des Rettungsteams.
 *
 * Die Fallgeschichten sind für den Anrufer geschrieben („Mein Mann …“, „Du hast …“). szenario.ts bildet daraus
 * Sätze mit „Der Patient …“; Sätze, die den Anrufer ansprechen, fallen hier weg. Ruft der Patient selbst an oder
 * war der Anrufer beteiligt, bleibt davon nichts übrig – für diese Fälle steht der Text unten.
 */
import { fuellen, patientSatz, type Szenario } from "../../abfrage/szenario";

/** Fall bzw. Fall/Variante → Anamnese (Platzhalter wie in den Fällen) */
const EIGENE: Record<string, string> = {
  "parkbank/D": "{Er} wurde von einer Passantin auf einer Bank liegend gefunden und reagiert nur kurz auf Ansprache. Alkohol ist in der Nähe nicht zu sehen.",
  parkbank: "{Er} wurde von einer Passantin auf einer Bank liegend gefunden und reagiert nur kurz auf Ansprache. Neben {ihm} stehen leere Bierdosen, es riecht nach Alkohol.",
  "arbeitsunfall_hand/B": "{Er} ist bei der Arbeit mit der linken Hand in die Kreissäge gekommen, ein Finger ist ab. Es hat stark geblutet, Kollegen haben ein Tuch draufgedrückt.",
  arbeitsunfall_hand: "{Er} hat sich bei der Arbeit mit der Kreissäge in die linke Hand geschnitten. Es hat stark geblutet, Kollegen haben ein Tuch draufgedrückt.",
  scherzanruf: "Es gibt keinen Notfall, der Anruf war ein Scherz.",
  hosentasche: "Es gibt keinen Notfall, der Anruf kam aus Versehen aus der Hosentasche.",
  taxi_fahrgast: "{Er} ist als Fahrgast im Taxi plötzlich blass geworden und kurz weggesackt. Danach war {er} wieder ansprechbar, aber schwach und verschwitzt.",
  "ecall_auffahrunfall/A": "{Er} ist auf ein plötzlich bremsendes Auto aufgefahren. Nacken und Brustkorb tun seither weh.",
  "ecall_auffahrunfall/B": "{Er} saß im Auto, als es auf ein bremsendes Fahrzeug aufgefahren ist. Seither schmerzt der Unterarm stark.",
  "ecall_auffahrunfall/C": "{Er} saß im Auto, als es auf ein bremsendes Fahrzeug aufgefahren ist, und kann sich an den Aufprall nicht erinnern.",
  ecall_mehrere: "Zwei Autos sind auf der Kreuzung seitlich zusammengestoßen. {Er} war angeschnallt und hat seither Schmerzen im Brustkorb. Mehrere Insassen sind verletzt, alle sind wach.",
  ecall_stille: "{Er} ist mit dem Auto von der Fahrbahn abgekommen und frontal gegen einen Baum geprallt. {Er} war allein im Auto.",
  ecall_ueberschlag: "Das Auto ist in einer Kurve von der Straße abgekommen, hat sich überschlagen und liegt auf dem Dach im Feld.",
  ecall_eingeklemmt: "{Er} ist frontal mit einem Lastwagen zusammengestoßen. Die Beine sind im Fußraum eingeklemmt.",
  "ecall_kollision/A": "{Er} ist zwischen parkenden Autos auf die Straße gegangen und wurde von einem Auto erfasst. Das Bein schmerzt stark.",
  "ecall_kollision/B": "{Er} wurde mit dem Fahrrad von einem abbiegenden Auto übersehen und ist über die Motorhaube gerollt. An den Aufprall kann {er} sich nicht erinnern.",
  "ecall_kollision/C": "{Er} ist mit dem Motorrad beim Überholen frontal gegen ein Auto gestoßen. Becken und Beine schmerzen stark.",
  "ecall_kollision/D": "{Er} ist einem Radfahrer ausgewichen und mit dem Auto gegen einen Baum geprallt.",
  ecall_absturz: "{Er} ist in einer Kurve von der Straße abgekommen und mit dem Auto etwa zehn Meter die Böschung hinuntergestürzt.",
  "ecall_lenker_bewusstlos/A": "Das Auto ist gegen die Leitschiene geprallt. {Er} saß am Steuer und reagiert seither nicht.",
  "ecall_lenker_bewusstlos/B": "Kurz vor dem Unfall hat {er} gesagt, dass {ihm} schlecht ist. Dann ist das Auto gegen die Leitschiene geprallt. {Er} saß am Steuer, reagiert nicht und atmet nicht normal.",
  "ecall_lenker_bewusstlos/C": "Das Auto ist gegen die Leitschiene geprallt. Glassplitter haben {ihn} am Hals verletzt, es blutet stark.",
  ecall_sos_versehen: "Die SOS-Taste im Auto wurde aus Versehen gedrückt. Es gab keinen Unfall.",
  ecall_uhr_motorrad: "{Er} ist mit dem Motorrad in einer Kurve weggerutscht und über den Lenker in die Wiese geschleudert worden. Der Helm war auf.",
  ecall_uhr_fehlalarm: "Die Uhr hat nach einem harmlosen Sturz von selbst die Rettung gerufen. {Er} hat sich nicht verletzt.",
  "piste_sturz/A": "{Er} ist beim Schifahren gestürzt und hat sich das Knie verdreht. Auftreten geht nicht. Die Pistenrettung hat {ihn} zur Talstation gebracht.",
  piste_sturz: "{Er} ist beim Schifahren gestürzt. Die Pistenrettung hat {ihn} versorgt und zur Talstation gebracht.",
  "piste_oberschenkel/B": "{Er} ist beim Schifahren mit hoher Geschwindigkeit gestürzt und hat starke Schmerzen im Arm. Die Pistenrettung hat {ihn} zur Talstation gebracht.",
  piste_oberschenkel: "{Er} ist beim Schifahren mit hoher Geschwindigkeit gestürzt und hat starke Schmerzen im Oberschenkel. Die Pistenrettung hat das Bein geschient und {ihn} zur Talstation gebracht.",
  piste_kollision_na: "{Er} ist auf der Piste mit einem anderen Schifahrer zusammengestoßen und mit dem Kopf aufgeprallt. Einmal hat {er} erbrochen.",
  "rufhilfe_sturz/A": "{Er} lebt allein, ist gestürzt und kommt nicht mehr auf. Schmerzen hat {er} keine.",
  "rufhilfe_sturz/B": "{Er} lebt allein, ist auf die Hüfte gestürzt und kommt nicht mehr auf. Die Hüfte schmerzt stark.",
  "rufhilfe_sturz/C": "{Er} lebt allein, ist gestürzt und hat sich dabei den Kopf am Kasten angeschlagen. {Er} nimmt Blutverdünner.",
  rufhilfe_brust: "Seit einer halben Stunde hat {er} Druck in der Brust, der in den linken Arm zieht. Dazu Übelkeit und Schwitzen.",
  rufhilfe_atemnot: "Seit dem Aufwachen bekommt {er} immer schlechter Luft, im Liegen geht es gar nicht. Die Beine sind stark geschwollen.",
  "rufhilfe_schwach/A": "Seit gestern ist {er} schwindlig und schwach und hat kaum getrunken. Beim Aufstehen wird {ihm} schwarz vor den Augen.",
  "rufhilfe_schwach/B": "Seit gestern ist {er} schwindlig und schwach und hat kaum getrunken. Seit heute früh kommt Durchfall dazu.",
  rufhilfe_verwirrt: "{Er} ist seit heute durcheinander, {ihm} ist abwechselnd heiß und kalt. Beim Wasserlassen brennt es seit Tagen.",
  rufhilfe_versehen: "Der Knopf der Rufhilfe wurde aus Versehen gedrückt. Es ist nichts passiert.",
  "rufhilfe_still/A": "{Er} ist im Bad gestürzt und hat die Rufhilfe gedrückt. Ohne Hörgerät hat {er} die Rückfrage nicht gehört. Verletzt hat {er} sich nicht.",
  "rufhilfe_still/B": "{Er} lebt allein und wurde nach einem Alarm der Rufhilfe am Boden gefunden. Vermutlich liegt {er} dort schon seit Stunden.",
  "rufhilfe_still/C": "{Er} lebt allein und wurde nach einem Alarm der Rufhilfe am Boden gefunden. Seit wann {er} dort liegt, ist nicht bekannt.",
  "rufhilfe_still/D": "Der Alarm der Rufhilfe wurde aus Versehen ausgelöst. Es ist nichts passiert.",
  "fussgaenger_angefahren/A": "{Er} wurde am Schutzweg von einem Auto angefahren und ist auf die Straße gefallen. Bein und Hüfte tun weh.",
  "fussgaenger_angefahren/B": "{Er} wurde am Schutzweg von einem Auto angefahren und ist mit dem Kopf auf die Straße geprallt. Seither reagiert {er} nur verlangsamt und weiß nicht, wo {er} ist.",
  auffahr_stadt: "{Er} ist mit dem Auto an der Ampel gestanden, ein anderes Auto ist hinten aufgefahren, nicht sehr schnell. Der Nacken tut weh.",
  "hyperventilation/LE": "{Er} hat plötzlich schlecht Luft bekommen und atmet ganz schnell. Beim Einatmen sticht es in der Brust, eine Wade ist geschwollen und tut weh.",
  "brustschmerz/C_rosc": "{Er} hatte plötzlich starken Druck auf der Brust, war blass und verschwitzt. Dann ist {er} zusammengebrochen und hat nicht mehr normal geatmet. {Er} wurde sofort wiederbelebt und geschockt, das Herz schlägt jetzt wieder.",
  "kreislaufstillstand/rosc": "{Er} ist ohne Vorwarnung zusammengebrochen und hat nicht mehr normal geatmet. {Er} wurde sofort wiederbelebt, das Herz schlägt jetzt wieder.",
  "rea_sportplatz/rosc": "{Er} ist beim Sport ohne Vorwarnung zusammengebrochen. Helfer haben sofort mit der Herzdruckmassage begonnen, der Defi hat geschockt. Das Herz schlägt jetzt wieder.",
  "rea_sportplatz/rea": "{Er} ist beim Sport ohne Vorwarnung zusammengebrochen und reagiert nicht. Helfer haben sofort mit der Herzdruckmassage begonnen und einen Defi angeschlossen.",
  "bolus_gasthaus/A": "{Er} hat beim Essen ein großes Stück Fleisch verschluckt und konnte zuerst nur würgen und husten. Das Stück ist inzwischen herausgekommen.",
  tuer_versperrt_rufen: "{Er} ist in der Wohnung gestürzt und kam nicht mehr auf. Die Nachbarin hat {ihn} rufen gehört, die Feuerwehr hat die Tür geöffnet.",
};

/** Anfang, wenn der erste Satz den Anrufer anspricht und darum wegfällt; die übrigen Sätze folgen */
const ANFANG: Record<string, string> = {
  insult: "Kurz vorher war noch alles normal.",
  psych_eingesperrt: "{Er} hat jemandem geschrieben, dass {er} nicht mehr will, und die Wohnungstür nicht mehr aufgemacht.",
  betrunken_bewusstlos: "{Er} wurde am Boden liegend gefunden und hat auf Ansprache nicht reagiert.",
  hotline_fieber: "{Er} hat seit zwei Tagen Fieber um 38,5, trinkt kaum und kommt allein nicht mehr aus dem Bett.",
  langlieger: "{Er} lebt allein und wurde heute früh am Boden gefunden. Vermutlich ist {er} die ganze Nacht dort gelegen.",
  wickeltisch_sturz: "{P} ist vom Wickeltisch auf den Fliesenboden gefallen, etwa einen Meter tief.",
  geruest_sturz: "{Er} ist bei der Arbeit vom Gerüst gefallen, aus gut vier Metern Höhe.",
  stapler_fuss: "Ein Stapler ist beim Zurückschieben über den rechten Fuß gefahren und darauf stehen geblieben.",
  festival_drogen: "{Er} hat auf einem Fest eine Tablette genommen. Welche, ist nicht bekannt.",
  kind_arm_ausgerenkt: "{P} wurde an der linken Hand hochgezogen, dabei hat es geknackst.",
  vu_eingeklemmt: "Ein Auto ist von der Straße abgekommen und frontal gegen einen Baum gefahren.",
};

/** Die Geschichte nennt schon eine andere Zeit („seit gestern Fieber“): davon ist die Uhrzeit */
const BEGINN: Record<string, string> = { fieberkrampf: "Krampfanfall" };

const ANREDE = /\b(du|dir|dich|dein\w*|euch|euer\w*|eure\w*|ich|mir|mich|wir|uns)\b/i;
/** „ihr“ als Anrede („da habt ihr“, „ihr wisst nicht“, „die ihr immer mitnehmt“) – nicht „ihr Gesicht“ */
const ANREDE_IHR = /\b[Ii]hr seid\b|\b(?:habt|seid|wart|wollt|wolltet|k[öo]nnt|sollt|schafft|wisst) (?:ihr|es ihr)\b|\b[Ii]hr (?:(?:immer|nicht|noch|schon|gerade|gleich|alle) )?(?!(?:ist|nicht|gut|jetzt|fast|sonst|dort|leicht)\b)[a-zäöüß]+t\b/;

const UNFALL = new Set(["sturz", "verkehrsunfall", "verletzung", "tierbiss", "gewalt", "stich_schuss", "eingeklemmt", "strom", "alpin", "auge"]);

/** Unter 14 heißt der Patient „der Bub“ oder „das Mädchen“, so passen „er“ und „sie“ im Text weiter */
function alsKind(t: string): string {
  return t
    .replace(/\b(D|d)er Patientin\b/g, "$1em Mädchen")
    .replace(/\b(D|d)ie Patientin\b/g, "$1as Mädchen")
    .replace(/\bPatienten\b/g, "Buben")
    .replace(/\bPatient\b/g, "Bub");
}

/** Wie der Anrufer den Patienten nannte → „der Patient“ (für Spielstände vor 1.0.5) */
const BEZUG =
  /\b(?:mein(?:e)? (?:Frau|Mann|Tochter|Sohn|Mutter|Vater|Kollege|Kollegin|Freund|Freundin|Nachbar|Nachbarin)|ein(?:e)? (?:Patientin|Patient|Bewohnerin|Bewohner|Schülerin|Schüler|Spielerin|Spieler|Mädchen|Bub|ältere Frau|älterer Herr|Frau|Mann))\b/i;

export function anamneseText(sz: Szenario | undefined, variante: string | undefined, meldung: string, anruf?: number): string {
  if (!sz) return meldung;
  const w = sz.patient.geschlecht === "w";
  const eigen = EIGENE[`${sz.vorlage}/${variante ?? ""}`] ?? EIGENE[sz.vorlage];
  let text: string;
  if (eigen) text = fuellen(eigen, { w, bezug: w ? "die Patientin" : "der Patient", ort: "", name: "" }, () => 0);
  else {
    const roh = sz.anamnese ?? (sz.geschehen ?? []).map((t) => patientSatz(t.replace(BEZUG, w ? "die Patientin" : "der Patient"), w));
    const s = roh.map((t) => t.trim()).filter((t) => t && !ANREDE.test(t) && !ANREDE_IHR.test(t));
    const anfang = ANFANG[sz.vorlage];
    if (anfang) s.unshift(fuellen(anfang, { w, bezug: w ? "die Patientin" : "der Patient", ort: "", name: "" }, () => 0));
    text = s.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(" ");
  }
  if (!text) text = meldung;
  if (sz.patient.alter < 14) text = alsKind(text);
  // ab wann, als Uhrzeit (nicht bei Geschichten, die es selbst sagen)
  if (text && anruf && sz.seitMin < 360 && (sz.vorlage in BEGINN || !/\bseit (?!dem (?:Aufprall|Sturz)|der Kindheit)|\bheute\b|gestern|Stunde|Tagen|in der Nacht|den ganzen Tag/i.test(text)) && !/kein(?:en)? Notfall|Versehen/i.test(text)) {
    const um = new Date(Math.round((anruf - sz.seitMin * 60_000) / 300_000) * 300_000);
    const was = BEGINN[sz.vorlage] ?? (/^\S+ wurde [^.]*gefunden/.test(text) ? "Gefunden" : UNFALL.has(sz.thema) ? "Passiert" : "Beginn");
    text += ` ${was} gegen ${um.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })} Uhr.`;
  }
  return text;
}
