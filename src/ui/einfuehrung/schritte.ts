/**
 * Einführung beim ersten Start (1.0.3-beta): ein großes Fenster, das zuerst durch die wichtigsten Einstellungen führt
 * und danach mit Bildern erklärt, wie das Spiel funktioniert.
 *
 * - Disponent: kommt beim ersten Klick auf „Spiel starten“ oder „Als Disponent beitreten“ (einmal für beide).
 * - Pilot: kommt beim ersten Klick auf „Als Pilot beitreten“.
 *
 * Seit 1.0.4-beta (Paul 22.12.2026) ist „Weiter“ gesperrt, bis ein Schritt fertig ist (zeilen.ts → fehlt); beenden kann
 * man die Einführung jederzeit.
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

export interface Karte {
  t: string;
  d: string;
}

/** Was in einem Schritt noch fehlt: trotzdem = Beschriftung zum Überspringen, nurTipp = Hinweis, „Weiter“ bleibt frei */
export interface Fehlt {
  t: string;
  trotzdem?: string;
  nurTipp?: boolean;
}

/** Sprung zu einem Schritt (setzt die Komponente, benutzt die Übersicht am Ende) */
export const einfSprung: { f: ((id: string) => void) | null } = { f: null };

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
  /** Erklärung zu den Nummern im Bild (1, 2, 3 …) */
  punkte?: Karte[];
  /** „Hier änderst du das später“ */
  wo?: string;
  /** Teil: einrichten oder erklären (für die Kopfzeile) */
  teil: "einrichten" | "spiel";
}

const EINR = (abschnitt: string, ohne?: string[]): Quelle => ({ g: "platz", p: "einrichten", abschnitt, ohne });
const WO_EINR = "Einstellungen › Mein Platz › Einrichten";

const EIGEN = (p: string): Quelle => ({ g: "platz", p });
const SPRECHEN_TEXT =
  "Wähle dein Gerät, spiel den Probeton ab und bestätige, dass du beides gehört hast. Danach lädst du die Spracherkennung und testest dein Mikrofon.";

const DISPO: Schritt[] = [
  {
    id: "willkommen",
    kurz: "Willkommen",
    teil: "einrichten",
    titel: "Willkommen in der Leitstelle",
    text: [
      "Als Disponent nimmst du Notrufe an, fragst ab, was passiert ist, schickst die passenden Fahrzeuge und sprichst mit ihnen über Funk.",
      "Zuerst richten wir alles ein, was du dafür brauchst. „Weiter“ geht es immer dann, wenn ein Schritt fertig ist. Danach zeigen wir dir kurz, wie das Spiel funktioniert.",
      "Mit „Einführung beenden“ kannst du jederzeit aufhören und später weitermachen.",
    ],
    bild: "dispo-ueberblick.webp",
    bildText: "So sieht die Leitstelle aus",
  },
  { id: "hoeren", kurz: "Sprechen", teil: "einrichten", titel: "Hören und Sprechen", text: [SPRECHEN_TEXT], quellen: [EINR("Schritt 1 · Hören und Sprechen")], wo: WO_EINR },
  {
    id: "toene",
    kurz: "Töne",
    teil: "einrichten",
    titel: "Klingeln und Alarmtöne",
    text: ["So erkennst du am Ton, was los ist. Hör dir die Töne mit ▶ an und wähle, was dir gefällt. Der Regler daneben stellt die Lautstärke ein. Du kannst auch alles so lassen."],
    quellen: [EIGEN("einftoene")],
    wo: "Einstellungen › Mein Platz › Töne",
  },
  {
    id: "tasten",
    kurz: "Tasten",
    teil: "einrichten",
    titel: "Sprechtasten",
    text: ["Solange du die Sprechtaste hältst, hört dich der Anrufer bzw. sendest du im Funk – wie bei einem echten Funkgerät. Klick auf eine Taste, um sie zu ändern, und probier sie dann aus."],
    quellen: [EINR("Schritt 2 · Sprechtasten")],
    wo: WO_EINR,
  },
  {
    id: "ki",
    kurz: "Anrufer",
    teil: "einrichten",
    titel: "Wer spielt die Anrufer?",
    text: [
      "Die Anrufer spricht eine KI. Du hast zwei Möglichkeiten: Gemini läuft bei Google und klingt am natürlichsten. Die lokale KI läuft auf deinem eigenen Rechner, ohne Internet.",
    ],
    quellen: [EIGEN("einfki")],
    wo: "Einstellungen › Mein Platz › Telefon, Funk & KI",
  },
  {
    id: "dateien",
    kurz: "Dateien",
    teil: "einrichten",
    titel: "Eigene Dateien",
    text: ["LeitWerk bringt alles mit, was du zum Spielen brauchst. Wenn du eigene Fahrzeugkennungen, Namen oder Einsatzcodes verwenden willst, lädst du sie hier hoch. Du kannst das auch später machen."],
    quellen: [EIGEN("einfdateien")],
    wo: "Einstellungen › Eigene Dateien",
  },
  {
    id: "fenster",
    kurz: "Fenster",
    teil: "spiel",
    titel: "Deine Fenster",
    text: [
      "Die Leitstelle besteht aus Fenstern: Einsatzliste, Abfrage, Karte, Fahrzeuge und Funk.",
      "Fenster ziehst du am Reiter an eine andere Stelle, als weiteren Reiter oder auf einen zweiten Bildschirm. Geschlossene Fenster holst du oben über „Fenster“ zurück, fertige Anordnungen gibt es unter „Anordnung“.",
    ],
    bild: "dispo-fenster.webp",
    bildText: "Oben: Fenster und Anordnung",
  },
  {
    id: "notruf",
    kurz: "Notruf",
    teil: "spiel",
    titel: "Einen Notruf annehmen",
    text: [],
    bild: "dispo-notruf.webp",
    bildText: "Das Fenster „Abfrage“: links klingelt es, rechts läuft das Gespräch",
    punkte: [
      { t: "Abheben", d: "Es klingelt: Klick im Fenster „Abfrage“ auf „Abheben“ oder drück F1." },
      { t: "Fragen", d: "LeitWerk zeigt dir die nächste Frage. Sprechtaste halten, Frage stellen und die Antwort eintragen." },
      { t: "Oder schreiben", d: "Frage hier eintippen und Enter drücken – oder auf „Frage stellen“ klicken. Der Anrufer antwortet genauso." },
      { t: "Einsatzcode", d: "Entsteht aus den Antworten. Er sagt, wie dringend es ist und wer fahren soll." },
    ],
  },
  {
    id: "alarm",
    kurz: "Alarmieren",
    teil: "spiel",
    titel: "Fahrzeuge alarmieren",
    text: [],
    bild: "dispo-alarm.webp",
    bildText: "Links: Einsatz und Fahrzeuge wählen. Rechts: die Fahrzeuge sind unterwegs",
    punkte: [
      { t: "Einsatz wählen", d: "„disponieren“ heißt: Hier fehlen noch Fahrzeuge. Ein Klick öffnet den Einsatz." },
      { t: "Fahrzeuge wählen", d: "Passende sind schon ausgewählt, die nächsten stehen oben. Ein Klick wählt eines dazu oder ab." },
      { t: "Alarmieren", d: "Ein Klick, und alle gewählten Fahrzeuge bekommen den Alarm." },
      { t: "Auf der Karte", d: "Hier siehst du, wo deine Fahrzeuge gerade sind und wie sie zum Einsatz fahren." },
    ],
  },
  {
    id: "funk",
    kurz: "Funk",
    teil: "spiel",
    titel: "Mit den Fahrzeugen funken",
    text: ["Die Fahrzeuge melden ihren Status und rufen dich, wenn sie etwas brauchen – zum Beispiel einen Notarzt oder ein Krankenhaus."],
    bild: "dispo-funk.webp",
    bildText: "Funk-Fenster",
    punkte: [
      { t: "Sprechen", d: "PTT oder deine Funk-Sprechtaste halten und sprechen, z. B. „77/898 von LEO, kommen“." },
      { t: "Oder schreiben", d: "Stell das Funk-Fenster auf „Text“. Darunter siehst du dann auch alles, was gefunkt wurde." },
      { t: "Eintippen und senden", d: "Denselben Satz ins Feld tippen und Enter drücken. Das Fahrzeug antwortet genauso." },
    ],
  },
  {
    id: "wo",
    kurz: "Fertig",
    teil: "spiel",
    titel: "Fertig – das hast du eingerichtet",
    text: [
      "Hier siehst du, was bereit ist und was noch fehlt. Umstellen kannst du alles im Hauptmenü unter „Einstellungen“ oder im Spiel über das Menü oben links. Dort gibt es auch eine Suche.",
      "Die Einführung findest du wieder unter Einstellungen › Mein Platz › Bedienung.",
    ],
    quellen: [EIGEN("einfstanddispo")],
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
      "Zuerst richten wir Ton, Tasten und deine Hubschrauber ein. „Weiter“ geht es immer dann, wenn ein Schritt fertig ist. Danach zeigen wir dir kurz, wie ein Einsatz abläuft.",
      "Mit „Einführung beenden“ kannst du jederzeit aufhören und später weitermachen.",
    ],
    bild: "pilot-ueberblick.webp",
    bildText: "Die Pilotenansicht",
  },
  { id: "hoeren", kurz: "Sprechen", teil: "einrichten", titel: "Hören und Sprechen", text: [SPRECHEN_TEXT + " So funkst du mit der Leitstelle und dem RTW."], quellen: [EINR("Schritt 1 · Hören und Sprechen")], wo: WO_EINR },
  {
    id: "toene",
    kurz: "Alarmton",
    teil: "einrichten",
    titel: "Dein Alarmton",
    text: ["Mit diesem Ton ruft dich die Leitstelle zum Einsatz. Hör dir die Töne mit ▶ an und wähle deinen. Der Regler daneben stellt die Lautstärke ein. Du kannst auch einen eigenen Ton hochladen."],
    quellen: [{ g: "platz", p: "pilot", abschnitt: "Alarmtöne" }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "tasten",
    kurz: "Tasten",
    teil: "einrichten",
    titel: "Sprechtaste und Statustasten",
    text: ["Leg die Sprechtaste und die Statustasten fest – gern auf den Joystick. Klick auf eine Taste und drück dann die gewünschte Taste bzw. den Knopf am Joystick. Probier die Sprechtaste danach aus."],
    quellen: [EIGEN("einftasten"), { g: "platz", p: "pilot", abschnitt: "Tasten und Joystick", ohne: ["App „LeitWerk“ im Tablet der H145", "Status-Tasten am Funkgerät der H145"] }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "hangar",
    kurz: "Hangar",
    teil: "einrichten",
    titel: "Mein Hangar",
    text: ["LeitWerk sucht deine Hubschrauber und zeigt zu jedem, was es dafür gibt: das Tablet im Cockpit, Funkgerät oder Bildschirm. „Alles einrichten“ baut alles ein, was noch fehlt. Schließ den Flugsimulator vorher."],
    quellen: [EIGEN("hangar")],
    wo: "Einstellungen › Mein Platz › Mein Hangar",
  },
  {
    id: "handy",
    kurz: "Handy",
    teil: "einrichten",
    titel: "Handy als Statusgerät",
    text: ["Wenn du willst, wird dein Handy zum Statusgerät: Status drücken und funken direkt vom Handy. Es muss im selben WLAN sein. Das ist freiwillig und geht auch später."],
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
    text: ["Die Leitstelle meldet dir Änderungen, der RTW sagt dir, wo er ist, und ihr könnt euch einen Treffpunkt ausmachen. Alles, was gefunkt wurde, steht zum Nachlesen da."],
    bild: "pilot-funk.webp",
    bildText: "Funkgerät in der Pilotenansicht unter „Status“",
    punkte: [
      { t: "Sprechen", d: "PTT oder deine Sprechtaste halten und sprechen wie im echten Funk." },
      { t: "Oder schreiben", d: "Das Funkgerät auf „Text“ stellen, den Funkspruch eintippen und Enter drücken. Die Antwort kommt genauso." },
    ],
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
    kurz: "Fertig",
    teil: "spiel",
    titel: "Fertig – das hast du eingerichtet",
    text: [
      "Hier siehst du, was bereit ist und was noch fehlt. Umstellen kannst du alles unter Einstellungen › Mein Platz. Deine Hubschrauber findest du dort unter „Mein Hangar“.",
      "Die Einführung findest du wieder unter Einstellungen › Mein Platz › Bedienung.",
    ],
    quellen: [EIGEN("einfstandpilot")],
  },
];

export function einfSchritte(art: EinfArt): Schritt[] {
  return art === "pilot" ? PILOT : DISPO;
}
