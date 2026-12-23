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
  parkbank: "{Er} wurde von einer Passantin auf einer Bank liegend gefunden und reagiert nur kurz auf Ansprache. Alkohol ist in der Nähe nicht zu sehen.",
  arbeitsunfall_hand: "{Er} hat sich bei der Arbeit mit der Kreissäge in die Hand geschnitten. Es hat stark geblutet, Kollegen haben ein Tuch draufgedrückt.",
  scherzanruf: "Es gibt keinen Notfall, der Anruf war ein Scherz.",
  hosentasche: "Es gibt keinen Notfall, der Anruf kam aus Versehen aus der Hosentasche.",
  taxi_fahrgast: "{Er} ist als Fahrgast im Taxi plötzlich blass geworden und kurz weggesackt. Danach war {er} wieder ansprechbar, aber schwach und verschwitzt.",
  "ecall_auffahrunfall/A": "{Er} ist auf ein plötzlich bremsendes Auto aufgefahren. Nacken und Brustkorb tun seither weh.",
  "ecall_auffahrunfall/B": "{Er} saß im Auto, als es auf ein bremsendes Fahrzeug aufgefahren ist. Seither schmerzt der Unterarm stark.",
  "ecall_auffahrunfall/C": "{Er} saß im Auto, als es auf ein bremsendes Fahrzeug aufgefahren ist, und kann sich an den Aufprall nicht erinnern.",
  ecall_mehrere: "Zwei Autos sind auf der Kreuzung seitlich zusammengestoßen. Mehrere Insassen sind verletzt, alle sind wach.",
  ecall_ueberschlag: "Das Auto ist in einer Kurve von der Straße abgekommen, hat sich überschlagen und liegt auf dem Dach im Feld.",
  ecall_eingeklemmt: "{Er} ist frontal mit einem Lastwagen zusammengestoßen. Die Beine sind im Fußraum eingeklemmt.",
  "ecall_kollision/A": "{Er} ist zwischen parkenden Autos auf die Straße gegangen und wurde von einem Auto erfasst. Das Bein schmerzt stark.",
  "ecall_kollision/B": "{Er} wurde mit dem Fahrrad von einem abbiegenden Auto übersehen und ist über die Motorhaube gerollt.",
  "ecall_kollision/C": "{Er} ist mit dem Motorrad beim Überholen frontal gegen ein Auto gestoßen. Becken und Beine schmerzen stark.",
  "ecall_kollision/D": "{Er} ist einem Radfahrer ausgewichen und mit dem Auto gegen einen Baum geprallt.",
  ecall_absturz: "{Er} ist in einer Kurve von der Straße abgekommen und mit dem Auto etwa zehn Meter die Böschung hinuntergestürzt.",
  "ecall_lenker_bewusstlos/A": "Das Auto ist gegen die Leitschiene geprallt. {Er} saß am Steuer und reagiert seither nicht.",
  "ecall_lenker_bewusstlos/B": "Das Auto ist gegen die Leitschiene geprallt. {Er} saß am Steuer, reagiert nicht und atmet nicht normal.",
  "ecall_lenker_bewusstlos/C": "Das Auto ist gegen die Leitschiene geprallt. Glassplitter haben {ihn} am Hals verletzt, es blutet stark.",
  ecall_sos_versehen: "Die SOS-Taste im Auto wurde aus Versehen gedrückt. Es gab keinen Unfall.",
  ecall_uhr_motorrad: "{Er} ist mit dem Motorrad in einer Kurve weggerutscht und über den Lenker in die Wiese geschleudert worden. Der Helm war auf.",
  ecall_uhr_fehlalarm: "Die Uhr hat nach einem harmlosen Sturz von selbst die Rettung gerufen. {Er} hat sich nicht verletzt.",
  "piste_sturz/A": "{Er} ist beim Schifahren gestürzt und hat sich das Knie verdreht. Auftreten geht nicht. Die Pistenrettung hat {ihn} zur Talstation gebracht.",
  piste_sturz: "{Er} ist beim Schifahren gestürzt. Die Pistenrettung hat {ihn} versorgt und zur Talstation gebracht.",
  piste_oberschenkel: "{Er} ist beim Schifahren mit hoher Geschwindigkeit gestürzt und hat starke Schmerzen. Die Pistenrettung hat {ihn} zur Talstation gebracht.",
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
  tuer_versperrt_rufen: "{Er} ist in der Wohnung gestürzt und kam nicht mehr auf. Die Nachbarin hat {ihn} rufen gehört, die Feuerwehr hat die Tür geöffnet.",
};

/** Anfang, wenn der erste Satz den Anrufer anspricht und darum wegfällt; die übrigen Sätze folgen */
const ANFANG: Record<string, string> = {
  insult: "Kurz vorher war noch alles normal.",
  psych_eingesperrt: "{Er} hat jemandem geschrieben, dass {er} nicht mehr will, und die Wohnungstür nicht mehr aufgemacht.",
  betrunken_bewusstlos: "{Er} wurde am Boden liegend gefunden und hat auf Ansprache nicht reagiert.",
  hotline_fieber: "{Er} hat seit zwei Tagen Fieber um 38,5, trinkt kaum und kommt allein nicht mehr aus dem Bett.",
  langlieger: "{Er} lebt allein und wurde heute früh am Boden gefunden. Vermutlich ist {er} die ganze Nacht dort gelegen.",
  wickeltisch_sturz: "Das Baby ist vom Wickeltisch auf den Fliesenboden gefallen.",
  geruest_sturz: "{Er} ist bei der Arbeit vom Gerüst gefallen, aus gut vier Metern Höhe.",
  stapler_fuss: "Ein Stapler ist beim Zurückschieben über den Fuß gefahren und darauf stehen geblieben.",
  festival_drogen: "{Er} hat auf einem Fest eine Tablette genommen. Welche, ist nicht bekannt.",
  kind_putzmittel: "Das Kind hat aus einer Flasche mit Putzmittel getrunken. Wie viel, ist nicht bekannt.",
  kind_arm_ausgerenkt: "Das Kind wurde an der Hand hochgezogen, dabei hat es geknackst.",
  vu_eingeklemmt: "Ein Auto ist von der Straße abgekommen und frontal gegen einen Baum gefahren.",
};

const ANREDE = /\b(du|dir|dich|dein\w*|euch|euer\w*|eure\w*|ich|mir|mich|wir|uns)\b/i;
/** „ihr“ als Anrede („da habt ihr“, „ihr wisst nicht“, „die ihr immer mitnehmt“) – nicht „ihr Gesicht“ */
const ANREDE_IHR = /\b(?:habt|seid|wart|wollt|wolltet|k[öo]nnt|sollt|schafft|wisst) (?:ihr|es ihr)\b|\b[Ii]hr (?:(?:immer|nicht|noch|schon|gerade|gleich|alle) )?(?!(?:nicht|gut|jetzt|fast|sonst|dort|leicht)\b)[a-zäöüß]+t\b/;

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
    if (anfang) s.unshift(fuellen(anfang, { w, bezug: "", ort: "", name: "" }, () => 0));
    text = s.map((t) => t.charAt(0).toUpperCase() + t.slice(1)).join(" ");
  }
  if (!text) text = meldung;
  // ab wann, als Uhrzeit (nicht bei Geschichten, die es selbst sagen)
  if (text && anruf && sz.seitMin < 360 && !/\bseit (?!dem Aufprall)|\bheute\b|gestern|Stunde|Tagen/i.test(text) && !/kein(?:en)? Notfall|Versehen/i.test(text)) {
    const um = new Date(Math.round((anruf - sz.seitMin * 60_000) / 300_000) * 300_000);
    text += ` Beginn gegen ${um.toLocaleTimeString("de-AT", { hour: "2-digit", minute: "2-digit" })} Uhr.`;
  }
  return text;
}
