/**
 * Antworten des Anrufers ohne KI: die Auswahl im Schema („Liegt noch am Boden – unter 1 Stunde“, „2–5“) so gesagt,
 * wie man am Telefon redet. Die Beschriftungen selbst sind für den Calltaker gedacht und werden nie vorgelesen.
 */
import { antwortLabel, type Antworten, type Frage } from "./schema";
import { konkretSagen, stelleGenannt, type Zusammenhang } from "./koerperstelle";
import { faktSaetze, fuellen } from "./szenario";

/** Was die Sätze über den Fall wissen müssen */
export interface Gesagt {
  /** Patientin? */
  w: boolean;
  /** der Patient ruft selbst an */
  selbst: boolean;
  /** Alter des Patienten */
  alter: number;
  /** „seit gestern“, „vor etwa 10 Minuten“ und dasselbe in Minuten */
  seit?: string;
  seitMin?: number;
  /** der Patient ist so gefunden worden (Beginn unbekannt) */
  gefunden?: boolean;
  /** Hergang, wie ihn der Anrufer schildert */
  hergang: string;
  wahrheit: Antworten;
  /** Fallgeschichte für Körperstellen usw. */
  zusammenhang: Zusammenhang;
}

/** [über den Patienten, Patient selbst] – ein einzelner Satz gilt für beide. HERGANG: die Schilderung noch einmal */
type Satz = string | [string, string];
const HERGANG = "@hergang";

const SATZ: Record<string, Record<string, Satz>> = {
  umstand: {
    keine: "Nein, sonst nichts.",
    boden_1: ["{Er} liegt noch am Boden, aber noch keine Stunde.", "Ich lieg noch am Boden, aber noch keine Stunde."],
    boden_2: ["{Er} liegt schon ein, zwei Stunden am Boden.", "Ich lieg schon ein, zwei Stunden am Boden."],
    boden_3: ["{Er} liegt schon über zwei Stunden am Boden.", "Ich lieg schon über zwei Stunden am Boden."],
    wetter: ["{Er} liegt draußen im Freien.", "Ich lieg draußen im Freien."],
    erschwert: ["Man kommt nur schwer zu {ihm} hin.", "Man kommt nur schwer zu mir her."],
    oeffentlich: ["{Er} liegt da mitten auf einem öffentlichen Platz.", "Ich lieg da mitten auf einem öffentlichen Platz."],
  },
  tod: {
    nein: "Nein, kalt oder steif ist {er} nicht!",
    moeglich: "Ich weiß es nicht … ich glaub schon, aber sicher bin ich nicht.",
    offensichtlich: "Ja, {er} ist schon ganz kalt und steif.",
    erwartet: "{Er} war schwer krank, wir haben damit gerechnet.",
  },
  todeszeichen: {
    kalt_steif: "{Er} ist ganz kalt und steif.",
    verwesung: "Man riecht es schon … {er} liegt sicher schon länger da.",
    lange_tot: "{Er} ist sicher schon lange tot.",
    schwerste_verl: "Die Verletzungen sind so schlimm, das kann keiner überleben.",
    dgkp: "Das hat die Pflege festgestellt.",
    polizei: "Das hat die Polizei festgestellt.",
    andere: "Ich weiß nicht, wie ich das sagen soll … man sieht es einfach.",
  },
  erwartet_grund: { endstadium: "{Er} war schwer krank, im Endstadium.", verfuegung: "Es gibt eine Patientenverfügung: {Er} wollte keine Wiederbelebung.", dgkp: "Die Pflege hat gesagt, dass es so weit ist.", andere: "{Er} war schon lange schwer krank." },
  ursache_9: { erhaengen: "{Er} hat sich aufgehängt.", strangulation: "{Er} ist gewürgt worden.", ersticken: "{Er} hat sich verschluckt.", keine: "Nein, ich weiß nicht, warum." },
  beobachtet: { ja: "Ja, das hat jemand gesehen.", nein: ["Nein, wir haben {ihn} so gefunden.", "Nein, das hat niemand gesehen."] },
  drogen_12h: { medikamente: ["Nur {seine} normalen Medikamente, keine Drogen.", "Nur meine normalen Medikamente, keine Drogen."], drogen: ["Ja, {er} hat Drogen genommen.", "Ja, ich hab Drogen genommen."], keine: "Nein, weder noch." },
  drogen_welche: { kokain: "Kokain.", amphetamin: "Speed, glaub ich.", cannabis: "Gras.", opiate: "Heroin.", ecstasy: "Ecstasy.", andere: "Das weiß ich nicht genau." },
  medikation: { injektion: ["Ja, {er} hat sich schon die Notfallspritze gegeben.", "Ja, ich hab mir schon die Notfallspritze gegeben."], medikamente: ["Ja, {er} hat schon Tabletten dagegen genommen.", "Ja, ich hab schon Tabletten dagegen genommen."], nein: "Nein, noch nichts." },
  lungenerkrankung: { asthma: "Ja, Asthma.", copd: "Ja, COPD.", andere: "Ja, irgendwas mit der Lunge.", nein: "Nein, mit der Lunge ist nichts bekannt." },
  tierart: { gross: "Ein großes Tier.", exotisch: "Ein giftiges oder exotisches Tier.", hund_mehrere: "Hunde – die sind richtig wild hingegangen.", normal: HERGANG },
  deliktart: { koerperverletzung: ["{Er} ist geschlagen worden.", "Ich bin geschlagen worden."], sexualdelikt: "Es war ein sexueller Übergriff.", elektroschocker: ["Jemand hat {ihn} mit einem Elektroschocker erwischt.", "Jemand hat mich mit einem Elektroschocker erwischt."] },
  augen: { schwer: "Das Auge ist schlimm verletzt.", maessig: HERGANG, gering: ["{Er} hat etwas im Auge, es ist ganz rot.", "Ich hab etwas im Auge, es ist ganz rot."], medizinisch: ["Es war kein Unfall – {er} sieht auf einmal schlecht.", "Es war kein Unfall – ich seh auf einmal schlecht."] },
  puls: { normal: "Der Puls fühlt sich normal an.", langsam: "Der Puls ist ganz langsam.", schnell: "Das Herz rast, der Puls ist ganz schnell." },
  stelle: { keine: "Nein, aus nichts Besonderem.", koerperoeffnung: HERGANG, shunt: "Ja, aus dem Dialyse-Shunt am Arm.", krampfader: "Ja, aus einer Krampfader.", nach_geburt: "Ja, das kommt noch von der Geburt.", postpartal_frisch: "Ja, sie hat heute erst entbunden.", postpartal_spaet: "Ja, sie hat vor ein paar Tagen entbunden." },
  lage: {
    eingeklemmt: ["{Er} ist eingeklemmt und kommt allein nicht heraus.", "Ich bin eingeklemmt und komm allein nicht heraus."],
    frei: ["{Er} war eingeklemmt, ist jetzt aber frei.", "Ich war eingeklemmt, bin jetzt aber frei."],
    unter_fahrzeug: ["{Er} liegt unter dem Fahrzeug und kommt nicht heraus.", "Ich lieg unter dem Fahrzeug und komm nicht heraus."],
    kofferraum: ["{Er} ist im Kofferraum eingesperrt.", "Ich bin im Kofferraum eingesperrt."],
    eingeschlossen: ["{Er} ist eingesperrt, aber es ist {ihm} nichts passiert.", "Ich bin eingesperrt, aber es ist mir nichts passiert."],
    graben: "Da ist ein Graben eingestürzt.",
    gebaeude: "Da ist ein Gebäude eingestürzt.",
    gebaeude_wasser: "Da ist etwas eingestürzt und ins Wasser gefallen.",
    lawine: ["{Er} ist verschüttet worden.", "Ich bin verschüttet worden."],
    erdfall: "Da ist auf einmal der Boden eingebrochen.",
    raumenge: ["{Er} steckt da ganz eng drin, in einem Schacht oder Tank.", "Ich steck da ganz eng drin, in einem Schacht oder Tank."],
    gelaende: "Das ist mitten im Gelände, da kommt man kaum hin.",
    kein_suizid: ["Nein, dass {er} sich etwas antun will, hat {er} nicht gesagt.", "Nein, antun will ich mir nichts."],
    gedanken: ["{Er} hat gesagt, dass {er} nicht mehr leben mag.", "Ich mag einfach nicht mehr leben."],
    absicht: ["{Er} hat gesagt, dass {er} sich etwas antun will.", "Ich will mir etwas antun."],
    springen: ["{Er} droht zu springen!", "Ich spring da jetzt runter."],
    gesprungen: ["{Er} ist gesprungen!", "Ich bin gesprungen."],
    erhaengen: ["{Er} hat versucht, sich aufzuhängen!", "Ich hab versucht, mich aufzuhängen."],
  },
  ubg: { nein: "Nein.", normal: "Ja, wir brauchen eine Unterbringung.", dringend: "Ja, und das ist dringend." },
  anz_eingeklemmt: { "0": "Keiner mehr.", "1": "Eine Person.", n: "Mehrere." },
  anz_verletzt: { "0": "Keiner.", "1": "Eine Person.", n: "Mehrere." },
  anzahl: { "1": "Eine Person.", n: "Mehrere." },
  anzahl_wunden: { eine: "Nur eine.", mehrere: "Mehrere." },
  absicht: { absichtlich: ["Das war Absicht, glaub ich.", "Das war Absicht."], versehentlich: "Das war ein Versehen.", medikationsfehler: ["{Er} hat sich bei den Tabletten vertan.", "Ich hab mich bei den Tabletten vertan."], drogen: ["Das war beim Drogennehmen.", "Das war beim Drogennehmen."] },
  situation: {
    fruchtwasser: ["Die Fruchtblase ist geplatzt, aber Wehen hat sie noch keine.", "Die Fruchtblase ist geplatzt, aber Wehen hab ich noch keine."],
    wehen: ["Sie hat Wehen, pressen muss sie noch nicht.", "Ich hab Wehen, pressen muss ich noch nicht."],
    unmittelbar: ["Das Kind kommt gleich! Sie muss schon pressen!", "Das Kind kommt gleich! Ich muss schon pressen!"],
    kopf: "Man sieht schon den Kopf!",
    fehllage: "Man sieht schon was, aber das ist nicht der Kopf!",
    geboren: "Das Baby ist schon da!",
    blutung: ["Sie blutet auf einmal, wir haben Angst um das Kind.", "Ich blute auf einmal, ich hab Angst um das Kind."],
    bauchschmerz: ["Sie hat Bauchschmerzen, aber sie blutet nicht.", "Ich hab Bauchschmerzen, aber ich blute nicht."],
    totgeburt: "Das Baby lebt nicht mehr …",
    lebenszeichen: "Das Kind ist viel zu früh gekommen, aber es bewegt sich!",
  },
  hauptbeschwerde: {
    fieber: "Vor allem das Fieber.",
    az: ["{Er} ist insgesamt ganz schlecht beieinander.", "Ich bin insgesamt ganz schlecht beieinander."],
    schwaeche: ["{Er} ist so schwach.", "Ich bin so schwach."],
    erbrechen: ["{Er} muss immer wieder erbrechen.", "Ich muss immer wieder erbrechen."],
    uebelkeit: ["{Ihm} ist so übel.", "Mir ist so übel."],
    schwindel: ["{Ihm} ist so schwindlig.", "Mir ist so schwindlig."],
    schmerzen: "Vor allem die Schmerzen.",
    krank: ["{Er} fühlt sich einfach krank.", "Ich fühl mich einfach krank."],
    meningitis: ["{Er} hat Fieber und der Nacken ist ganz steif.", "Ich hab Fieber und der Nacken ist ganz steif."],
    wasserlassen: ["{Er} hat Probleme beim Wasserlassen.", "Ich hab Probleme beim Wasserlassen."],
    blutdruck: "Der Blutdruck passt nicht, sonst ist nichts.",
    transport: ["{Er} muss nur ins Krankenhaus.", "Ich muss nur ins Krankenhaus."],
    urin: ["{Er} kann kein Wasser lassen.", "Ich kann kein Wasser lassen."],
  },
  sonderdiagnose: { nein: "Nein, so etwas ist nicht bekannt." },
  sturz: { nein: "Nein, nicht aus der Höhe." },
  krampft: { ja: "Ja, {er} krampft noch!", mehrere: "{Er} hat schon mehrere Anfälle hintereinander gehabt!", nein: ["Nein, jetzt ist es vorbei.", "Nein, jetzt ist es vorbei."], aura: ["Noch nicht, aber {er} spürt, dass ein Anfall kommt.", "Noch nicht, aber ich spür, dass ein Anfall kommt."], fokal: ["Es zuckt nur ein Teil vom Körper.", "Es zuckt nur ein Teil vom Körper."] },
  atemweg: { frei: ["Ja, {er} kriegt wieder Luft.", "Ja, ich krieg wieder Luft."], teilweise: ["{Er} hustet und es pfeift, ein bisschen Luft kriegt {er} aber.", "Ich huste und es pfeift, ein bisschen Luft krieg ich aber."], komplett: "Nein, {er} kriegt gar keine Luft und keinen Ton heraus!" },
  woran: { suessigkeit: "An einem Zuckerl.", essen: "An einem Stück Essen.", fluessigkeit: "Beim Trinken.", objekt: "An einem kleinen Gegenstand." },
  mechanismus: { nein: "Nein, nichts davon.", fahrrad: "Ja, ein Radfahrer ist beteiligt.", motorrad: "Ja, ein Motorrad ist beteiligt.", fussgaenger: "Ja, ein Fußgänger ist angefahren worden.", geschleudert: "Ja, jemand ist herausgeschleudert worden.", ueberschlag: "Ja, das Auto hat sich überschlagen.", absturz: "Das Auto ist abgestürzt.", sinkend: "Das Auto ist im Wasser!", eingeklemmt: "Da ist jemand eingeklemmt!", gelaende: "Das war ein Quad, so ein Geländefahrzeug.", boot: "Das war mit einem Motorboot.", zug_fussg: "Ein Fußgänger ist vom Zug erfasst worden.", tod: "Ich glaub, da ist jemand tot." },
  grossunfall: { nein: "Nein, nichts davon.", bus: "Ja, ein Bus.", zug: "Ja, ein Zug.", strab: "Ja, eine Straßenbahn.", massen: "Ja, da sind ganz viele Autos ineinandergefahren.", flug: "Ja, da ist ein Flugzeug abgestürzt.", schiff: "Ja, ein Schiff.", bahntunnel: "Ja, ein Zug im Tunnel.", gebaeude: "Ein Auto ist in ein Haus gefahren." },
  verletzte: { ja: "Ja, da ist jemand verletzt.", nein_sicher: "Nein, verletzt ist sicher keiner.", nein_unsicher: "Ich glaub nicht, aber sicher bin ich nicht.", keine: "Nein, verletzt ist keiner.", leicht: "Ja, aber nur leicht.", eine: "Ja, eine Person.", mehrere_1: "Ja, zwei Personen.", mehrere_n: "Ja, mehrere, sicher mehr als zwei!" },
  wo: { land: ["{Er} ist schon aus dem Wasser heraußen.", "Ich bin schon aus dem Wasser heraußen."], im_wasser: ["{Er} ist noch im Wasser!", "Ich bin noch im Wasser!"], gestrandet: ["{Er} sitzt fest und kommt nicht weg.", "Ich sitz fest und komm nicht weg."], untergegangen: "{Er} ist gerade untergegangen!", vermisst: "Wir sehen {ihn} nicht mehr, {er} ist weg!" },
  ursache: {
    schwarm: "Ganz viele Stiche, ein ganzer Schwarm.",
    schlange: "Eine Schlange.",
    spinne: "Eine Spinne, glaub ich.",
    anderes: HERGANG,
    trauma: "Ja, das kommt von einer Verletzung.",
    medizinisch: "Von keiner Verletzung, das ist von selbst gekommen.",
    nein: "Nein, kein Unfall und kein Sturz.",
    alt: "Ja, aber das ist schon länger her.",
    frisch: "Ja, gerade eben.",
  },
  substanz: {
    co: "Kohlenmonoxid, glaub ich – der Melder hat angeschlagen.",
    gas: "Irgendein Gas, das riecht man richtig.",
    chemisch: "Irgendeine Chemikalie.",
    biologisch: HERGANG,
    radiologisch: HERGANG,
    nuklear: HERGANG,
    suizid_co: "Das sind Abgase – das war Absicht.",
    suizid_gift: "Irgendein giftiges Gas – das war Absicht.",
    opiate: "Heroin oder so ein starkes Schmerzmittel.",
    fentanyl: "Fentanyl.",
    carfentanil: "Carfentanil.",
    antidepressiva: "Tabletten gegen Depressionen.",
    kokain: "Kokain oder so etwas Aufputschendes.",
    saeure: "Etwas Ätzendes.",
    knopfzelle: "Eine Knopfzelle, so eine kleine runde Batterie.",
    andere: HERGANG,
  },
  art: { hilflos: HERGANG, dritte_hand: HERGANG, lebensbedrohung: HERGANG, notrufsystem: HERGANG, strom: "Strom.", blitz: "Ein Blitz.", schuss: ["{Er} ist angeschossen worden.", "Ich bin angeschossen worden."], stich: ["{Er} ist mit einem Messer oder etwas Spitzem verletzt worden.", "Ich bin mit einem Messer oder etwas Spitzem verletzt worden."], hitze: "Das kommt von der Hitze.", kaelte: "Das kommt von der Kälte." },
  grund: { transport: ["{Er} soll ins Krankenhaus, akut verschlechtert hat sich nichts.", "Ich soll ins Krankenhaus, akut schlechter ist es nicht."] },
  dringlichkeit: { ohne: "Es ist nicht eilig.", sofort: "Es sollte bitte gleich wer kommen.", geraete: ["Es ist dringend, {er} braucht Sauerstoff und Überwachung.", "Es ist dringend, ich brauch Sauerstoff."] },
  transportart: { gehend: ["{Er} kann selbst gehen.", "Ich kann selbst gehen."], sitzend: ["{Er} kann sitzen, aber nicht weit gehen.", "Ich kann sitzen, aber nicht weit gehen."], liegend: ["{Er} muss liegen, sitzen geht nicht.", "Ich muss liegen, sitzen geht nicht."], rollstuhl: ["{Er} sitzt im eigenen Rollstuhl.", "Ich sitz im eigenen Rollstuhl."] },
  ecn_anf: { ohne: "Einen Liegendtransport, das hat keine Eile.", sofort: "Einen Liegendtransport, bitte sofort.", geraete: "Sofort jemanden, mit Überwachung.", na: "Einen Notarzt." },
  schi_anf: { transport: "Einen Transport.", na: "Einen Notarzt." },
  mittel: { rtw: "Einen Rettungswagen.", na: "Einen Notarzt." },
  schmerzort: { oberhalb: "Oben im Bauch, über dem Nabel.", unterhalb: "Unten im Bauch, unter dem Nabel.", schulter: "Im Bauch, und es zieht bis in die Schulter.", hoden: "Unten in der Leiste, bei den Hoden." },
  anz_symptome: { eins: "Eigentlich nur eine Beschwerde.", mehrere: "Mehrere." },
  problem: { gering: "Nur leichte Beschwerden.", lebensbedrohlich: "Etwas Lebensbedrohliches, sagt die Streife." },
  alpin: { hilfe: HERGANG },
  hautfarbe: { ja: ["Ja, {er} ist ganz grau im Gesicht.", "Ja, ich bin ganz grau im Gesicht."], nein: "Nein, die Farbe ist normal." },
};

/**
 * Antworten auf frei getippte Fragen: „Kann er sprechen?“ fragt umgekehrt wie das Feld „nur einzelne Wörter?“. Statt Ja oder Nein
 * sagt der Anrufer deshalb, wie es ist – das stimmt für jede Art zu fragen.
 */
const FREI: Record<string, Record<string, Satz>> = {
  sprachschw: { ja: ["{Er} bringt vor lauter Schnaufen nur einzelne Wörter heraus.", "Ich bring vor lauter Schnaufen nur einzelne Wörter heraus."], nein: ["{Er} redet ganz normal.", "Ich kann ganz normal reden."] },
  fast_sprache: { ja: ["{Er} redet ganz verwaschen.", "Ich red ganz verwaschen."], nein: ["{Er} redet ganz normal.", "Ich kann ganz normal reden."] },
  verwirrt: { ja: ["{Er} ist ganz durcheinander und weiß nicht recht, wo {er} ist.", "Ich bin ganz durcheinander."], nein: ["{Er} ist klar im Kopf.", "Ich bin klar im Kopf."] },
  hautfarbe: { ja: ["{Er} ist ganz grau im Gesicht.", "Ich bin ganz grau im Gesicht."], nein: ["Grau oder blau ist {er} nicht.", "Grau oder blau bin ich nicht."] },
  kaltschweiss: { ja: ["{Er} ist ganz kalt und verschwitzt.", "Ich bin ganz kalt und verschwitzt."], nein: ["Kalt und verschwitzt ist {er} nicht.", "Kalt und verschwitzt bin ich nicht."] },
  laehmung: { ja: ["Eine Seite kann {er} nicht richtig bewegen.", "Eine Seite kann ich nicht richtig bewegen."], nein: ["{Er} kann alles ganz normal bewegen.", "Ich kann alles ganz normal bewegen."] },
  fast_arm: { ja: ["Ein Arm sinkt {ihm} immer wieder ab.", "Ein Arm sinkt mir immer wieder ab."], nein: ["{Er} kann beide Arme gleich gut heben.", "Ich kann beide Arme gleich gut heben."] },
  fast_gesicht: { ja: ["Ein Mundwinkel hängt {ihm} herunter.", "Ein Mundwinkel hängt mir herunter."], nein: "Das Gesicht schaut auf beiden Seiten gleich aus." },
  fehlstellung: { ja: "Da steht etwas ganz komisch ab.", nein: "Es steht nichts komisch ab." },
};
const BLUT_IRGENDWO = /blut(?!druck|hochdruck|zucker|verd|wert|gerinn|arm)|wunde|schürf|schnitt/i;

/** Antwort auf eine frei getippte Frage zu einem Ja/Nein-Feld als Aussage (null: dafür gibt es keinen eigenen Satz) */
export function freiGesagt(id: string, wert: string, g: Gesagt): string | null {
  if (id === "blutung_stark" || (id === "blutung" && wert === "nein")) {
    if (wert === "ja") return "Es blutet stark!";
    if (wert !== "nein") return null;
    const text = g.zusammenhang.text.replace(/\bblutet \S* ?nicht\b|\bbluten tut \S+ (?:gar )?nicht\b/gi, " ");
    return BLUT.test(text) ? "Es blutet schon, aber nicht stark." : BLUT_IRGENDWO.test(text) ? "Stark blutet es nicht." : "Es blutet nirgends.";
  }
  const s = FREI[id]?.[wert];
  return s ? gross(fuellen(typeof s === "string" ? s : s[g.selbst ? 1 : 0], { w: g.w, bezug: "", ort: "", name: "" }, Math.random)) : null;
}

const gross = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const punkt = (t: string) => (/[.!?…]$/.test(t) ? t : `${t}.`);

/** Beschriftung ohne Klammern und Zusätze: „Gegenstand (Spielzeug, Münze …)“ → „Gegenstand.“ */
function labelGesagt(label: string): string {
  const t = label.replace(/\s*\([^)]*\)/g, "").split(/\s+[–→/]\s+|\s*:\s/)[0].trim();
  if (/^Ja\b/.test(t)) return "Ja.";
  if (/^(Nein|Keine)\b/.test(t)) return /^Keine\b/.test(t) ? "Nein, keine." : "Nein.";
  return punkt(t);
}

const ZAHLWORT: [RegExp, string][] = [
  [/\bzu dritt\b|\bdrei (von uns|leute|personen|verletzte|kinder|bursch\w+)/i, "Drei Leute."],
  [/\bzu viert\b|\bvier (von uns|leute|personen|verletzte|kinder|bursch\w+)/i, "Vier Leute."],
  [/\bzu fünft\b|\bfünf (von uns|leute|personen|verletzte|kinder|bursch\w+)/i, "Fünf Leute."],
  [/\bzu zweit\b|\bzwei (von uns|leute|personen|verletzte|kinder|bursch\w+)|\bbeide\b/i, "Zwei Leute."],
];
const VIELE: Record<string, string> = { "6-10": "Viele, so sechs bis zehn Leute.", "11-30": "Ganz viele, sicher mehr als zehn!", "30+": "Unglaublich viele, sicher mehr als dreißig!" };

function anzahlGesagt(wert: string, g: Gesagt): string | null {
  if (wert === "1") return g.selbst ? "Nur ich." : "Nur eine Person.";
  if (wert === "n" && g.wahrheit.verletzte === "mehrere_1") return "Zwei Leute.";
  if (wert === "n") return ZAHLWORT.find(([re]) => re.test(g.hergang))?.[1] ?? "Mehrere, ein paar Leute.";
  return VIELE[wert] ?? null;
}

function geschlechtGesagt(wert: string, g: Gesagt): string | null {
  if (wert !== "m" && wert !== "w") return null;
  const w = wert === "w";
  if (g.selbst) return g.alter < 14 ? (w ? "Ich bin ein Mädchen." : "Ich bin ein Bub.") : w ? "Ich bin eine Frau." : "Ich bin ein Mann.";
  return g.alter < 14 ? (w ? "Ein Mädchen." : "Ein Bub.") : g.alter < 18 ? (w ? "Ein junges Mädchen." : "Ein Bursch.") : w ? "Eine Frau." : "Ein Mann.";
}

/** Zeitfragen: die eine Zeitangabe des Falls statt „weniger als 4,5 Stunden“ (nur, wenn sie zur Antwort passt) */
function zeitGesagt(f: Frage, wert: string, g: Gesagt): string | null {
  if (!g.seit || g.seitMin === undefined) return null;
  if (f.id === "aelter6h" && (wert === "ja" || wert === "nein") && wert === "ja" === g.seitMin >= 360) return wert === "ja" ? `Ja, ${g.seit}.` : `Nein, ${/^gerade/.test(g.seit) ? "" : "erst "}${g.seit}.`;
  if (f.id === "seit" && (wert === "unter" || wert === "ueber") && wert === "ueber" === g.seitMin >= 270) return zeitSatz(g);
  return null;
}
/** „Seit wann?“ als ganzer Satz des Anrufers */
export function zeitSatz(g: Pick<Gesagt, "seit" | "gefunden" | "selbst" | "w">): string {
  if (g.gefunden && !g.selbst) return `Gefunden hab ich ${g.w ? "sie" : "ihn"} ${g.seit!.replace(/^seit /, "vor ")}. Wie lange ${g.w ? "sie" : "er"} davor schon so war, weiß ich nicht.`;
  return /^seit/.test(g.seit!) ? `Das geht so ${g.seit}.` : `Angefangen hat es ${g.seit}.`;
}

/** Die Antwort `wert` als gesprochener Satz (null: es gibt nichts Besseres als die Beschriftung) */
export function wertGesagt(f: Frage, wert: string, g: Gesagt): string {
  const label = antwortLabel(f, wert);
  const eigen = f.id === "anzahl_patienten" ? anzahlGesagt(wert, g) : f.id === "geschlecht" ? geschlechtGesagt(wert, g) : zeitGesagt(f, wert, g);
  if (eigen) return eigen;
  if (f.id === "ssw" && /^\d+$/.test(wert)) return `In der ${wert}. Woche.`;
  const s = SATZ[f.id]?.[wert];
  if (s) {
    const t = typeof s === "string" ? s : s[g.selbst ? 1 : 0];
    // „Er …“ passt nicht, wenn der Patient selbst redet
    if (t === HERGANG) return g.hergang;
    if (!g.selbst || !/\{(er|ihn|ihm|sein\w*)\}/i.test(t)) return gross(fuellen(t.replace(/\{Ihm\}/g, g.w ? "Ihr" : "Ihm"), { w: g.w, bezug: "", ort: "", name: "" }, Math.random));
  }
  if (/^(Ja|Nein)$/.test(label)) return `${label}.`;
  // Alltagssatz aus den Fakten – nur, wenn er sich auch laut sagen lässt (die Sätze sind für die KI geschrieben)
  const fakt = f.optionen?.some((o) => o.wert === "ja") ? undefined : faktSaetze({ [f.id]: wert }, g.w)[0];
  if (fakt && !/fallakte|\bdu\b|\bdir\b|\bihr\b (sollt|wisst)|bzw\./i.test(fakt) && !(g.selbst && /\b(er|sie|ihn|ihm|ihr)\b/i.test(fakt))) return punkt(gross(fakt));
  // „Was ist passiert?“ ohne eigenen Satz: den Hergang erzählen statt die Kategorie zu nennen
  if (KATEGORIE.has(f.id) && g.hergang) return g.hergang;
  return labelGesagt(label);
}
const KATEGORIE = new Set(["art", "alpin", "lage", "substanz", "hauptbeschwerde", "augen", "tierart"]);

const THEMA_VERLETZUNG = /geschnitten|schnitt|verletz|wunde|gestürzt|gefallen|hingefallen|gestoßen|geprügelt|schlägerei|gestochen|gebissen|unfall|säge|messer|scherbe|gequetscht|angefahren/i;
const BLUT_STARK = /hört (gar |einfach )?nicht (mehr )?auf|nicht zu stoppen|blutet (\S+ )?(ganz |sehr |total |richtig |so )?(stark|arg|wie wild)|spritzt|durchgeblutet|alles voll(er)? blut|viel blut|läuft (nur so|runter|heraus)|blutet (und blutet|immer wieder)/i;
const BLUT = /\bblut(et|en|ung|ig|)\b|platzwunde/i;

/** Nur ungefähr gewusst: „Ich glaub … er liegt noch am Boden, ganz sicher bin ich nicht.“ */
export function unsicherGesagt(satz: string): string {
  const t = satz.replace(/[.!…]+$/, "").replace(/^(Ja|Nein|Er|Sie|Ich|Es|Das|Die|Der|Da|Ein|Eine|Einen|Nur|Mehrere|Am|An|Im|In|Vor|Von|Beim|Oben|Unten|Sicher|Gefunden|Angefangen|Man|Vom|Stark|Grau|Kalt)\b/, (m) => m.toLowerCase());
  return `Ich glaub … ${t}, ganz sicher bin ich nicht.`;
}

/** Fragen nach dem Geschehen: Weiß der Fall dazu nichts Eigenes, erzählt der Anrufer noch einmal, was los ist */
const ERZAEHLFRAGE = new Set(["art", "ursache", "substanz", "situation", "grund", "hauptbeschwerde", "lage", "deliktart", "problem", "alpin", "tierart", "augen", "mechanismus", "schmerzort", "region", "wunde", "rh_was"]);

/**
 * Fragen eines Kapitels, das der Fall nicht vorgesehen hat (z. B. „Wie stark blutet es?“ bei einer Schnittwunde): die Antwort
 * ergibt sich aus der Geschichte und den anderen Angaben. null: dazu lässt sich wirklich nichts sagen.
 */
export function ausGeschichte(f: Frage, g: Gesagt): string | null {
  const text = g.zusammenhang.text;
  const w = g.wahrheit;
  const hat = (wert: string) => !!f.optionen?.some((o) => o.wert === wert);
  const blutet = BLUT.test(text.replace(/\bblutet \S* ?nicht\b/gi, " "));
  const stark = w.blutung_stark === "ja" || ["gefaehrlich", "stark"].includes(String(w.staerke ?? "")) || (w.blutung_stark === undefined && BLUT_STARK.test(text));
  const sag = (wert: string) => (konkretSagen(f, wert, g.zusammenhang)?.satz ?? wertGesagt(f, wert, g));
  switch (f.id) {
    case "staerke":
      if (blutet || w.blutung_stark === "ja") return sag(stark ? "stark" : "schwach");
      break;
    case "blutung":
      return sag(stark ? "stark" : blutet ? "schwach" : "nein");
    case "blutung_stark":
      if (blutet) return stark ? "Ja, es blutet stark." : "Nein, stark nicht, aber es blutet schon.";
      break;
    case "stelle":
      if (hat("keine") && THEMA_VERLETZUNG.test(text)) return sag("keine");
      break;
    case "ursache":
      if (hat("trauma") && blutet) return THEMA_VERLETZUNG.test(text) ? g.hergang : sag("medizinisch");
      break;
    case "schmerzort": {
      if (/oberbauch|magengegend|oben im bauch|über dem nabel/i.test(text)) return sag("oberhalb");
      if (/unterbauch|blinddarm|unten im bauch|unter dem nabel/i.test(text)) return sag("unterhalb");
      const wo = schmerzStelle(text);
      if (wo) return wo;
      break;
    }
    case "region":
    case "wunde": {
      const wo = stelleGenannt(f, g.zusammenhang) ?? schmerzStelle(text);
      if (wo) return wo;
      break;
    }
  }
  return ERZAEHLFRAGE.has(f.id) && g.hergang ? g.hergang : null;
}

/** Wo tut es weh? – aus Sätzen wie „Schmerzen in der Brust“, „Bauchschmerzen“, „Druck im Oberbauch“ */
export function schmerzStelle(text: string): string | null {
  const m = text.match(/(?:schmerz\w*|weh|sticht|druck|drückt|krämpfe|brennt)[^.!?,]{0,25}?\b((?:in der|im|am|an der|in den) (?:\S+ )?(?:Brust|Bauch|Oberbauch|Unterbauch|Rücken|Kreuz|Kopf|Nacken|Hals|Schulter|Arm|Bein|Knie|Fuß|Hand|Hüfte|Leiste|Flanke|Nieren|Auge|Ohr|Zahn|Brustkorb))\b/i);
  if (m) return punkt(gross(m[1]));
  const z: [RegExp, string][] = [
    [/oberbauch/i, "Oben im Bauch."],
    [/unterbauch|blinddarm/i, "Unten im Bauch."],
    [/bauch(schmerz|weh|krämpf)|der bauch tut/i, "Im Bauch."],
    [/brustschmerz|brust tut/i, "In der Brust."],
    [/rückenschmerz|hexenschuss|kreuzweh/i, "Im Rücken, im Kreuz."],
    [/nackenschmerz|nackenweh/i, "Im Nacken."],
    [/kopfschmerz|kopfweh|kopf tut/i, "Im Kopf."],
    [/halsschmerz|halsweh/i, "Im Hals."],
    [/zahnschmerz|zahnweh/i, "Beim Zahn."],
    [/ohrenschmerz|ohrenweh/i, "Im Ohr."],
  ];
  return z.find(([re]) => re.test(text))?.[1] ?? null;
}
