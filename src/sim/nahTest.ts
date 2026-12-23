/**
 * Test-Alarme für Piloten (1.0.5-beta, Paul 23.12.2026): nur Einsätze, zu denen wirklich ein Notarzthubschrauber fliegt,
 * mit einem Zusatztext, wie ihn die Leitstelle dazuschreibt.
 *
 * Der Text enthält nur, was der Anrufer sagen kann – keine Diagnose. Verteilung grob nach den Einsatzgründen der
 * Flugrettung: vor allem innere und neurologische Notfälle, dann Unfälle, Verkehr und Gelände/Wasser.
 */
import { fallPaare, type FallVariante, type FallVorlage } from "../abfrage/faelle";

/** i = innere/neurologisch, u = Unfall, v = Verkehr, g = Gelände und Wasser */
type Gruppe = "i" | "u" | "v" | "g";
const ANTEIL: Record<Gruppe, number> = { i: 55, u: 23, v: 14, g: 8 };

/** Fall/Variante → [Gruppe, Zusatztext, „seit“ dazuschreiben] */
const FAELLE: Record<string, [Gruppe, string, 1?]> = {
  "fk_kleinkind/B": ["i", "Kleinkind hat sich verschluckt, hustet und würgt, pfeifende Atmung"],
  "fk_kleinkind/C": ["i", "Kleinkind hat sich verschluckt, wird blau, bekommt keine Luft"],
  "brustschmerz/A": ["i", "drückender Brustschmerz, zieht in Arm und Kiefer, blass und kaltschweißig", 1],
  "brustschmerz/B": ["i", "drückender Brustschmerz, zieht in Arm und Kiefer, blass und kaltschweißig", 1],
  "brustschmerz/C": ["i", "drückender Brustschmerz, zieht in Arm und Kiefer, blass, wird schlechter", 1],
  "insult/A": ["i", "Sprache verwaschen, Mundwinkel hängt, ein Arm schwach", 1],
  "insult/B": ["i", "Sprache verwaschen, Mundwinkel hängt, ein Arm schwach", 1],
  "kreislaufstillstand/rea": ["i", "plötzlich zusammengebrochen, keine Atmung, Telefonreanimation läuft"],
  "kreislaufstillstand/rosc": ["i", "plötzlich zusammengebrochen, keine Atmung, Telefonreanimation läuft"],
  "rea_sportplatz/rea": ["i", "beim Sport zusammengebrochen, Reanimation durch Ersthelfer, Defi wird geholt"],
  "rea_sportplatz/rosc": ["i", "beim Sport zusammengebrochen, Reanimation durch Ersthelfer, Defi wird geholt"],
  "rast_lkw_brust/A": ["i", "LKW-Lenker mit Druck auf der Brust, zieht in den linken Arm, schwitzt stark", 1],
  "infarkt_frau/B": ["i", "Übelkeit, Druck im Oberbauch bis in den Rücken, kaltschweißig, schwindlig"],
  "ordi_infarkt/A": ["i", "Anforderung durch Hausarzt: ST-Hebungen im EKG, Zugang liegt, Medikamente gegeben, Arzt bleibt beim Patienten"],
  "herzrasen/B": ["i", "Herzrasen, jetzt Druck auf der Brust, blass und verschwitzt"],
  "langsamer_puls/B": ["i", "Puls unter 40, kurz weggekippt, grau im Gesicht"],
  "taxi_fahrgast/B": ["i", "Fahrgast im Taxi kollabiert, wieder ansprechbar, sehr schwach"],
  "therme_kollaps/R": ["i", "nach der Sauna zusammengesackt, bewusstlos"],
  "herzinsuffizienz/B": ["i", "massive Atemnot, sitzt aufrecht, brodelnde Atmung"],
  "copd/B": ["i", "bekannte COPD, massive Atemnot, Sprays wirken nicht, wird schläfrig"],
  "pseudokrupp/B": ["i", "Kind mit bellendem Husten, pfeift beim Einatmen, wird müde"],
  "lungenembolie/A": ["i", "plötzlich Atemnot, Stechen beim Einatmen, Knie-OP vor zwei Wochen"],
  "lungenembolie/B": ["i", "plötzlich schwere Atemnot, blaue Lippen, Knie-OP vor zwei Wochen"],
  "bolus_gasthaus/B": ["i", "beim Essen verschluckt, kann nicht mehr sprechen, läuft blau an"],
  "wespenstich/B": ["i", "nach Wespenstich Gesicht geschwollen, heiser, Atemnot, blass"],
  "nussallergie/B": ["i", "bekannte Nussallergie, Gesicht geschwollen, pfeifende Atmung, blass"],
  "kopfschmerz_ploetzlich/A": ["i", "schlagartig stärkste Kopfschmerzen, erbrochen", 1],
  "kopfschmerz_ploetzlich/B": ["i", "schlagartig stärkste Kopfschmerzen, erbrochen, wird schläfrig", 1],
  "aortendissektion/A": ["i", "schlagartig reißender Schmerz zwischen den Schulterblättern, grau, schweißgebadet"],
  "aortendissektion/B": ["i", "schlagartig reißender Schmerz zwischen den Schulterblättern, ein Bein schwach"],
  "bluterbrechen/B": ["i", "zweimal viel Blut erbrochen, kreidebleich, kaltschweißig"],
  "darmblutung/B": ["i", "schwarzer Stuhl seit gestern, jetzt frisches Blut, kaum ansprechbar"],
  "shunt_blutung/B": ["i", "Dialyse-Shunt am Unterarm blutet spritzend, blass, Wunde wird zugedrückt"],
  "urosepsis/B": ["i", "Fieber und Schüttelfrost, verwirrt, kaum weckbar, atmet schnell"],
  "meningitis/B": ["i", "hohes Fieber, starke Kopfschmerzen, Nacken steif, verwirrt und schläfrig"],
  "kind_fieber_ausschlag/A": ["i", "Kind mit hohem Fieber, dunkelrote Flecken an den Beinen, sehr schläfrig"],
  "tabletten/B": ["i", "Tabletten und Alkohol eingenommen, reagiert nicht mehr", 1],
  "festival_drogen/B": ["i", "unbekannte Tablette genommen, sehr heiß, hat gekrampft, reagiert kaum"],
  "kind_putzmittel/B": ["i", "Kind hat Putzmittel getrunken, speichelt stark, Mund gerötet"],
  "schwanger_blutung/B": ["i", "10. Schwangerschaftswoche, starke Blutung, blass und schwindlig"],
  "co_therme/B": ["i", "Person im Bad kollabiert, Gastherme läuft, mehrere mit Kopfweh – Eigenschutz!"],
  "kellergasse_gaergas/A": ["i", "Person im Weinkeller bewusstlos, Verdacht Gärgas – Eigenschutz!"],

  "reiten_sturz/B": ["u", "Sturz vom Pferd, war kurz bewusstlos, Helm getragen, starke Rückenschmerzen"],
  "forst_baum/A": ["u", "Forstunfall, Bein unter Baumstamm eingeklemmt, ansprechbar, starke Schmerzen"],
  "traktor_umsturz/A": ["u", "Traktor umgestürzt, Person am Becken eingeklemmt, ansprechbar"],
  "messerstich/A": ["u", "Messerstich in den Bauch, Täter geflüchtet"],
  "sturz_kopf_blutverduenner/B": ["u", "Sturz auf den Kopf, nimmt Blutverdünner, verwirrt, einmal erbrochen"],
  "sturz_leiter/C": ["u", "Sturz von Leiter aus 2–3 m, war kurz bewusstlos, Atemnot"],
  "wickeltisch_sturz/B": ["u", "Säugling vom Wickeltisch gefallen, zweimal erbrochen, sehr schläfrig"],
  "geruest_sturz/A": ["u", "Arbeitsunfall, Sturz vom Gerüst aus ca. 4 m, starke Schmerzen im Becken"],
  "geruest_sturz/B": ["u", "Arbeitsunfall, Sturz vom Gerüst aus ca. 4 m, reagiert kaum, röchelt"],
  "rodel_kind/B": ["u", "Kind mit Rodel gegen Baum, starke Bauchschmerzen, sehr blass"],
  "piste_kollision_na/A": ["u", "Pistenrettung fordert NAH: Kollision auf der Piste, Kopfverletzung, erbrochen"],
  "kuh_tritt/B": ["u", "Tritt von Kuh gegen Brust und Bauch, blass, Atemnot"],
  "kettensaege/B": ["u", "Schnitt mit Kettensäge am Oberschenkel, spritzende Blutung, Druck auf die Wunde läuft"],
  "grill_spiritus/B": ["u", "Stichflamme beim Grillen, Verbrennung an Gesicht, Hals und Brust, heiser"],
  "stromunfall_arbeit/B": ["u", "Stromunfall 230 V, Strom abgeschaltet, bewusstlos, atmet kaum, Telefonreanimation läuft"],

  "vu_eingeklemmt/A": ["v", "PKW gegen Baum, Lenker eingeklemmt, ansprechbar"],
  "vu_eingeklemmt/B": ["v", "PKW gegen Baum, Lenker eingeklemmt, ansprechbar"],
  "autobahn_auffahr/B": ["v", "Auffahrunfall am Stauende, hohe Geschwindigkeit, eine Person verwirrt"],
  "bahnuebergang_zug/A": ["v", "PKW am Bahnübergang vom Zug erfasst, Lenker eingeklemmt, Zug steht"],
  "motorrad_kurve/A": ["v", "Motorradsturz über die Leitschiene, ansprechbar, Bein stark verdreht"],
  "motorrad_kurve/B": ["v", "Motorradsturz über die Leitschiene, reagiert kaum, atmet schnell und flach"],
  "fussgaenger_angefahren/B": ["v", "Fußgänger am Schutzweg angefahren, Kopfverletzung, desorientiert"],
  "radfahrer_auto/B": ["v", "Radfahrer von PKW erfasst, starke Schmerzen in der Brust, Atemnot"],
  "ecall_ueberschlag/B": ["v", "eCall: PKW überschlagen, liegt auf dem Dach, Lenker am Kopf verletzt"],
  "ecall_eingeklemmt/A": ["v", "eCall: Frontalzusammenstoß mit LKW, Beine eingeklemmt, ansprechbar"],
  "ecall_eingeklemmt/B": ["v", "eCall: Frontalzusammenstoß mit LKW, Beine eingeklemmt, Atemnot"],
  "ecall_kollision/C": ["v", "eCall: Motorrad frontal gegen PKW, starke Schmerzen im Becken"],
  "ecall_absturz/B": ["v", "eCall: PKW ca. 10 m über Böschung gestürzt, Lenker verletzt"],
  "ecall_lenker_bewusstlos/A": ["v", "eCall: PKW gegen Leitschiene, Lenker reagiert nicht, atmet"],
  "ecall_lenker_bewusstlos/B": ["v", "eCall: PKW gegen Leitschiene, Lenker reagiert nicht, keine normale Atmung"],
  "ecall_lenker_bewusstlos/C": ["v", "eCall: PKW gegen Leitschiene, stark blutende Wunde am Hals"],
  "ecall_uhr_motorrad/B": ["v", "Notruf von Smartwatch: Motorradsturz in die Wiese, Atemnot"],

  "freibad_kopfsprung/B": ["g", "Kopfsprung ins seichte Wasser, wach, Gefühlsstörung in Beinen und Händen"],
  "see_untergegangen/A": ["g", "Person im See untergegangen, Suche läuft"],
  "gartenteich_kind/B": ["g", "Kleinkind im Teich, keine Atmung, Telefonreanimation läuft"],
  "hochstand_sturz/A": ["g", "Sturz vom Hochstand aus ca. 3 m, Rücken- und Beinschmerzen, liegt im Wald, Zufahrt schwierig"],
  "hohe_wand_sturz/B": ["g", "Absturz am Steig, war kurz bewusstlos, starke Hüftschmerzen, vermutlich Taubergung"],
  "klettersteig_sturz/A": ["g", "Sturz im Klettersteig, hängt im Set, Oberarm verletzt, vermutlich Taubergung"],
  "tauchunfall/B": ["g", "nach Tauchgang zu schnell aufgetaucht, kann Beine nicht bewegen, Atemnot"],
};

/** passt die Versorgungsstufe zu einem Hubschrauber? (ALS orange/rot, alpine Codes) */
export function nahStufe(stufe: string, code: string): boolean {
  return /^ALS (?:orange|rot)/.test(stufe) || /^ALP-/.test(code);
}

/** Zusatztext zum Fall; seit = Minuten seit Beginn */
export function nahZusatz(fall: string, variante: string | undefined, seit?: number): string {
  const x = FAELLE[`${fall}/${variante ?? ""}`];
  if (!x) return "";
  if (!x[2] || !seit || seit >= 360) return x[1];
  return `${x[1]}, seit ca. ${seit < 60 ? `${Math.max(5, Math.round(seit / 5) * 5)} min` : `${String(Math.round(seit / 30) / 2).replace(".", ",")} h`}`;
}

/** einen Fall für den Hubschrauber ziehen (Jahreszeit und Tageszeit passen; moeglich = gibt es den Ort im Gebiet?), erst die Gruppe, dann der Fall */
export function nahFallZiehen(ctx: Parameters<typeof fallPaare>[0], ohne: ReadonlySet<string>, moeglich: (f: FallVorlage, v: FallVariante) => boolean, rnd: () => number): { f: FallVorlage; v: FallVariante } | null {
  const da = fallPaare(ctx, "normal").filter((p) => FAELLE[`${p.f.id}/${p.v.id}`] && moeglich(p.f, p.v));
  const frisch = da.filter((p) => !ohne.has(p.f.id));
  const paare = frisch.length ? frisch : da;
  const gruppe = (p: (typeof paare)[number]) => FAELLE[`${p.f.id}/${p.v.id}`][0];
  const ziehen = <T,>(l: T[], g: (x: T) => number): T | undefined => {
    let r = rnd() * l.reduce((s, x) => s + g(x), 0);
    for (const x of l) if ((r -= g(x)) <= 0) return x;
    return l[l.length - 1];
  };
  const g = ziehen((Object.keys(ANTEIL) as Gruppe[]).filter((k) => paare.some((p) => gruppe(p) === k)), (k) => ANTEIL[k]);
  // Wurzel: häufige Fälle bleiben häufiger, aber es wiederholt sich nicht ständig dasselbe
  return ziehen(paare.filter((p) => gruppe(p) === g), (p) => Math.sqrt(p.w)) ?? null;
}
