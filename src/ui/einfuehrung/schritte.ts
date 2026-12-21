/**
 * Einführung beim ersten Start (1.0.3-beta): ein großes Fenster, das zuerst durch die wichtigsten Einstellungen führt
 * und danach mit Bildern erklärt, wie das Spiel funktioniert.
 *
 * - Disponent: kommt beim ersten Klick auf „Spiel starten“ oder „Als Disponent beitreten“ (einmal für beide).
 * - Pilot: kommt beim ersten Klick auf „Als Pilot beitreten“.
 *
 * Einrichten-Schritte zeigen dieselben Zeilen wie die Einstellungen (Seite + Abschnitt), damit nichts doppelt gebaut
 * wird und alles, was man hier einstellt, auch dort steht. Bilder: public/einfuehrung/*.webp, erzeugt mit
 * tools/einfuehrung/bilder.py (Testbuild ohne eigene Dateien, neutrale Namen).
 */

export type EinfArt = "dispo" | "pilot";

/** Zeilen aus einer Einstellungsseite: Gruppe, Seite, optional nur ein Abschnitt (Überschrift) und Zeilen ohne */
export interface Quelle {
  g: string;
  p: string;
  abschnitt?: string;
  ohne?: string[];
  /** nur, wenn die Anrufer-KI so eingestellt ist */
  ki?: "gemini" | "lokal";
}

export interface Schritt {
  id: string;
  /** kurzer Name für die Schrittleiste */
  kurz: string;
  titel: string;
  text: string[];
  /** Bild (Dateiname in public/einfuehrung) */
  bild?: string;
  bildText?: string;
  quellen?: Quelle[];
  /** „Hier änderst du das später“ */
  wo?: string;
  /** Teil: einrichten oder erklären (für die Kopfzeile) */
  teil: "einrichten" | "spiel";
}

const EINR = (abschnitt: string, ohne?: string[]): Quelle => ({ g: "platz", p: "einrichten", abschnitt, ohne });
const WO_EINR = "Einstellungen › Mein Platz › Einrichten";

const DISPO: Schritt[] = [
  {
    id: "willkommen",
    kurz: "Willkommen",
    teil: "einrichten",
    titel: "Willkommen in der Leitstelle",
    text: [
      "Als Disponent nimmst du Notrufe an, fragst ab, was passiert ist, schickst die passenden Fahrzeuge und sprichst mit ihnen über Funk.",
      "Zuerst stellen wir in ein paar Schritten ein, dass du die Anrufer hörst und sie dich verstehen. Danach zeigen wir dir kurz, wo du was findest.",
      "Jeden Schritt kannst du überspringen und alles später ändern. „Einführung beenden“ schließt dieses Fenster.",
    ],
    bild: "dispo-ueberblick.webp",
    bildText: "So sieht die Leitstelle aus",
  },
  {
    id: "hoeren",
    kurz: "Hören",
    teil: "einrichten",
    titel: "Hören",
    text: ["Wähle, womit du hörst, und spiel den Probeton ab. Zuerst klingelt es, dann spricht eine Stimme."],
    quellen: [EINR("Schritt 1 · Hören")],
    wo: WO_EINR,
  },
  {
    id: "sprechen",
    kurz: "Sprechen",
    teil: "einrichten",
    titel: "Sprechen statt tippen",
    text: ["Am schönsten ist es mit der Stimme: Du sprichst mit Anrufern und Fahrzeugen wie in einer echten Leitstelle. Die Spracherkennung läuft auf deinem Rechner, ohne Internet."],
    quellen: [EINR("Schritt 2 · Sprechen statt tippen")],
    wo: WO_EINR,
  },
  {
    id: "mikrofon",
    kurz: "Mikrofon",
    teil: "einrichten",
    titel: "Mikrofon",
    text: ["Wähle dein Mikrofon und teste es. Danach steht da, was LeitWerk verstanden hat."],
    quellen: [EINR("Schritt 3 · Mikrofon")],
    wo: WO_EINR,
  },
  {
    id: "tasten",
    kurz: "Tasten",
    teil: "einrichten",
    titel: "Sprechtasten",
    text: ["Solange du die Sprechtaste hältst, hört dich der Anrufer bzw. sendest du im Funk – wie bei einem echten Funkgerät. Klick auf eine Taste, um sie zu ändern."],
    quellen: [EINR("Schritt 4 · Sprechtasten")],
    wo: WO_EINR,
  },
  {
    id: "ki",
    kurz: "Anrufer",
    teil: "einrichten",
    titel: "Wer spielt die Anrufer?",
    text: [
      "Die Anrufer spricht eine KI. Mit Gemini klingen sie am natürlichsten – dafür brauchst du einen kostenlosen Schlüssel von Google (dauert etwa 2 Minuten).",
      "Ohne Schlüssel geht es mit der lokalen KI auf deinem Rechner. Du kannst das jederzeit wechseln.",
    ],
    quellen: [
      // Gemini: Schlüssel gleich hier einfügen; lokal: „Lokale KI …“ öffnet die Modelle im Fenster
      { ...EINR("Schritt 5 · Wer spielt die Anrufer?", ["Einrichten"]), ki: "gemini" },
      { g: "platz", p: "gemini", ki: "gemini" },
      { ...EINR("Schritt 5 · Wer spielt die Anrufer?"), ki: "lokal" },
    ],
    wo: "Einstellungen › Mein Platz › Telefon, Funk & KI",
  },
  {
    id: "probe",
    kurz: "Probeanruf",
    teil: "einrichten",
    titel: "Probeanruf",
    text: ["Zum Schluss ein Probeanruf: Es klingelt, ein Anrufer spricht, und du antwortest – genau wie im Spiel."],
    quellen: [EINR("Schritt 6 · Probeanruf", ["Mehr einstellen"])],
    wo: WO_EINR,
  },
  {
    id: "fenster",
    kurz: "Fenster",
    teil: "spiel",
    titel: "Deine Fenster",
    text: [
      "Die Leitstelle besteht aus Fenstern: Telefon, Abfrage, Einsatzliste, Karte, Fahrzeuge und Funk.",
      "Fenster ziehst du am Reiter an eine andere Stelle, als weiteren Reiter oder auf einen zweiten Bildschirm. Geschlossene Fenster holst du oben über „Fenster“ zurück, fertige Anordnungen gibt es unter „Anordnung“.",
    ],
    bild: "dispo-fenster.webp",
    bildText: "Oben: Fenster und Anordnung",
  },
  {
    id: "notruf",
    kurz: "Notruf",
    teil: "spiel",
    titel: "Notruf annehmen und abfragen",
    text: [
      "Klingelt es, nimmst du den Anruf im Telefon an (oder mit F1). Halte die Sprechtaste und frag: „Notruf, wo genau ist der Notfallort?“",
      "Die Abfrage führt dich Frage für Frage durch das Gespräch. Am Ende steht ein Einsatzcode – er sagt, wie dringend es ist und wer fahren soll.",
    ],
    bild: "dispo-abfrage.webp",
    bildText: "Abfrage: Frage für Frage zum Einsatzcode",
  },
  {
    id: "alarm",
    kurz: "Alarmieren",
    teil: "spiel",
    titel: "Fahrzeuge alarmieren",
    text: [
      "In der Einsatzmaske schlägt LeitWerk passende Fahrzeuge vor. Wähle sie aus und alarmiere sie – auf der Karte siehst du, wie sie losfahren.",
      "In der Einsatzliste stehen alle offenen Einsätze. Ein Klick öffnet die Einsatzmaske wieder.",
    ],
    bild: "dispo-einsatz.webp",
    bildText: "Einsatzmaske mit Fahrzeugvorschlag",
  },
  {
    id: "funk",
    kurz: "Funk",
    teil: "spiel",
    titel: "Funk",
    text: [
      "Die Fahrzeuge melden ihren Status und rufen dich, wenn sie etwas brauchen – zum Beispiel einen Notarzt oder ein Krankenhaus.",
      "Halte die Funk-Sprechtaste und sprich wie im echten Funk: „RTW Krems von Leitstelle, kommen“. Im Funk-Fenster steht alles noch einmal zum Nachlesen.",
    ],
    bild: "dispo-funk.webp",
    bildText: "Funk-Fenster",
  },
  {
    id: "wo",
    kurz: "Umstellen",
    teil: "spiel",
    titel: "Wo stelle ich was um?",
    text: [
      "Alle Einstellungen findest du im Hauptmenü unter „Einstellungen“ und im Spiel über das Menü oben links. Oben gibt es eine Suche – tipp einfach ein Wort wie „Klingelton“ oder „Sprechtaste“.",
      "Diese Einführung kannst du dort jederzeit wieder ansehen: Einstellungen › Mein Platz › Bedienung › Einführung.",
      "Viel Spaß in der Leitstelle!",
    ],
    bild: "dispo-einstellungen.webp",
    bildText: "Einstellungen mit Suche",
  },
];

const PILOT: Schritt[] = [
  {
    id: "willkommen",
    kurz: "Willkommen",
    teil: "einrichten",
    titel: "Willkommen im Cockpit",
    text: [
      "Als Pilot fliegst du den Notarzthubschrauber selbst – im Flugsimulator (MSFS oder X-Plane) oder nur mit LeitWerk. Die Leitstelle alarmiert dich, du fliegst zum Einsatz und bringst den Patienten ins Krankenhaus.",
      "Zuerst richten wir in ein paar Schritten Ton, Tasten und den Flugsimulator ein. Danach zeigen wir dir kurz, wie ein Einsatz abläuft.",
      "Jeden Schritt kannst du überspringen und alles später ändern.",
    ],
    bild: "pilot-ueberblick.webp",
    bildText: "Die Pilotenansicht",
  },
  {
    id: "hoeren",
    kurz: "Hören",
    teil: "einrichten",
    titel: "Hören",
    text: ["Wähle, womit du hörst, und spiel den Probeton ab. Über diesen Weg hörst du den Funk der Leitstelle und der anderen Fahrzeuge."],
    quellen: [EINR("Schritt 1 · Hören")],
    wo: WO_EINR,
  },
  {
    id: "sprechen",
    kurz: "Sprechen",
    teil: "einrichten",
    titel: "Sprechen und Mikrofon",
    text: ["Mit der Stimme funkst du die Leitstelle und den RTW an. Lade die Spracherkennung und teste dein Mikrofon."],
    quellen: [EINR("Schritt 2 · Sprechen statt tippen"), EINR("Schritt 3 · Mikrofon")],
    wo: WO_EINR,
  },
  {
    id: "tasten",
    kurz: "Tasten",
    teil: "einrichten",
    titel: "Sprechtaste und Statustasten",
    text: ["Leg die Sprechtaste und die Statustasten fest – gern auf den Joystick. Klick auf eine Taste und drück dann die gewünschte Taste bzw. den Knopf am Joystick."],
    quellen: [{ g: "platz", p: "pilot", abschnitt: "Tasten und Joystick" }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "sim",
    kurz: "Simulator",
    teil: "einrichten",
    titel: "Flugsimulator",
    text: ["Damit LeitWerk weiß, wo du fliegst, und das Tablet im Cockpit Alarm, Route und Patient zeigt, richtest du hier einmal den Flugsimulator ein. Ohne Flugsimulator kannst du diesen Schritt überspringen."],
    quellen: [{ g: "platz", p: "pilot", abschnitt: "Flugsimulator" }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "handy",
    kurz: "Handy",
    teil: "einrichten",
    titel: "Handy als Statusgerät",
    text: ["Wenn du willst, wird dein Handy zum Statusgerät: Status drücken und funken direkt vom Handy. Es muss im selben WLAN sein. Das kannst du auch später machen."],
    quellen: [{ g: "platz", p: "pilot", abschnitt: "Handy als Statusgerät" }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "alarm",
    kurz: "Alarm",
    teil: "spiel",
    titel: "Alarm und Status",
    text: [
      "Bei einem Alarm ertönt der Melder und du siehst Einsatzort, Stichwort und Route. Quittiere mit Status 9 und melde dann jeden Schritt: 2 zum Einsatz, 3 am Einsatzort, 4 zum Krankenhaus, 5 am Krankenhaus, 1 bzw. 6 wieder frei.",
      "Den Status drückst du in der Pilotenansicht, mit den Tasten, am Handy oder am Tablet im Cockpit.",
    ],
    bild: "pilot-alarm.webp",
    bildText: "Alarm in der Pilotenansicht",
  },
  {
    id: "funk",
    kurz: "Funk",
    teil: "spiel",
    titel: "Funk mit Leitstelle und RTW",
    text: [
      "Halte die Sprechtaste und sprich wie im echten Funk. Die Leitstelle meldet dir Änderungen, der RTW sagt dir, wo er ist, und ihr könnt euch einen Treffpunkt ausmachen.",
      "Alles, was gefunkt wurde, steht in der Pilotenansicht noch einmal zum Nachlesen.",
    ],
    bild: "pilot-funk.webp",
    bildText: "Funk in der Pilotenansicht",
  },
  {
    id: "patient",
    kurz: "Patient",
    teil: "spiel",
    titel: "Patient: „Dein Team berichtet“",
    text: [
      "Nach der Landung berichtet dein Team, wie es dem Patienten geht – zuerst der Eindruck, dann Messwerte, Verdacht und Plan. So weißt du, wie eilig es ist und welches Krankenhaus passt.",
      "Danach entscheidest du: Transport mit dem Hubschrauber, Patient an den RTW übergeben oder kein Transport.",
    ],
    bild: "pilot-patient.webp",
    bildText: "Teambericht zum Patienten",
  },
  {
    id: "wo",
    kurz: "Umstellen",
    teil: "spiel",
    titel: "Wo stelle ich was um?",
    text: [
      "Alles für Piloten findest du unter Einstellungen › Mein Platz › Pilot & Flugsimulator. Oben in den Einstellungen gibt es eine Suche.",
      "Diese Einführung kannst du dort jederzeit wieder ansehen: Einstellungen › Mein Platz › Bedienung › Einführung.",
      "Guten Flug!",
    ],
    bild: "dispo-einstellungen.webp",
    bildText: "Einstellungen mit Suche",
  },
];

export function einfSchritte(art: EinfArt): Schritt[] {
  return art === "pilot" ? PILOT : DISPO;
}
