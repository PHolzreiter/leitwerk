/**
 * Einführung beim ersten Start (1.0.3-beta): ein großes Fenster, das zuerst durch die wichtigsten Einstellungen führt
 * und danach mit Bildern erklärt, wie das Spiel funktioniert.
 *
 * - Disponent: kommt beim ersten Klick auf „Spiel starten“ oder „Als Disponent beitreten“ (einmal für beide).
 * - Pilot: kommt beim ersten Klick auf „Als Pilot beitreten“.
 *
 * - Mit Freunden: beim ersten Klick auf „Multiplayer“, „Als Disponent beitreten“ oder „Als Pilot beitreten“. Fehlt dort auch die
 *   erste Einführung noch, kommen beide nacheinander. Wiederholen: Knopf in den drei Menüs oder Einstellungen › Bedienung.
 *
 * Seit 1.0.4-beta (Paul 22.12.2026) ist „Weiter“ gesperrt, bis ein Schritt fertig ist (zeilen.ts → fehlt); beenden kann
 * man die Einführung jederzeit.
 *
 * Einrichten-Schritte zeigen dieselben Zeilen wie die Einstellungen (Seite + Abschnitt), damit nichts doppelt gebaut
 * wird und alles, was man hier einstellt, auch dort steht. Bilder: public/einfuehrung/*.webp, erzeugt mit
 * tools/einfuehrung/bilder.py (Testbuild ohne eigene Dateien, neutrale Namen).
 */

/** freunde: kleines Fenster „Mit Freunden spielen“ (1.0.5-beta), beim ersten Klick auf „Multiplayer“ oder „Beitreten“ */
export type EinfArt = "dispo" | "pilot" | "freunde";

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
  /** zum Überspringen: was dabei umgestellt wird (danach fehlt nichts mehr) */
  aktion?: () => void;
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
  /** Auswahl als große Karten: Einstellung (key) mit ihren Werten, l = wer entscheidet was */
  wahl?: { key: string; opts: { w: string; d: string; l: [string, string][] }[] };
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
      { t: "Einsatz wählen", d: "„disponieren“ heißt: Hier fehlen noch Fahrzeuge. Ein Klick öffnet den Einsatz. „BO“ ist der Berufungsort, also wo der Patient ist, „ZO“ der Zielort, meist das Krankenhaus." },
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
      { t: "Sprechen", d: "PTT oder deine Funk-Sprechtaste halten und sprechen, z. B. „77/898 von LEO, kommen“. LEO bist du, die Leitstelle. 77/898 ist das Fahrzeug, das du rufst." },
      { t: "Oder schreiben", d: "Stell das Funk-Fenster auf „Text“. Darunter siehst du dann auch alles, was gefunkt wurde." },
      { t: "Eintippen und senden", d: "Denselben Satz ins Feld tippen und Enter drücken. Das Fahrzeug antwortet genauso." },
    ],
  },
  {
    id: "transporte",
    kurz: "Transporte",
    teil: "spiel",
    titel: "Krankentransporte und Überstellungen",
    text: [
      "Nicht jeder Anruf ist ein Notruf. Oft klingelt zuerst jemand, der eine geplante Fahrt braucht, und in der Einsatzliste stehen von Anfang an schon Fahrten für heute. Diese haben Zeit: Notfälle gehen immer vor.",
    ],
    punkte: [
      { t: "RD", d: "Rettungsdienst: Notrufe und Notfälle." },
      { t: "KT", d: "Krankentransport: geplante Fahrten, zum Beispiel zur Dialyse oder nach Hause. Im Formular trägst du ein, wer wann von wo wohin muss." },
      { t: "SEK", d: "Überstellung von einem Krankenhaus in ein anderes." },
      { t: "ACN", d: "Akutpflege: Eine Pflegekraft hilft zu Hause, ganz ohne Rettungswagen." },
      { t: "Erst einmal nur Notrufe?", d: "Schalte KT, SEK und ACN beim Starten unter „Einsatzaufkommen“ aus. Im Spiel geht das jederzeit oben bei „Es kommen“." },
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
    text: ["LeitWerk sieht nach, was du hast, und zeigt je Zeile, was bereit ist und was fehlt. „Alles einrichten“ baut alles Fehlende ein. Schließ den Flugsimulator vorher."],
    quellen: [EIGEN("hangar")],
    wo: "Einstellungen › Mein Platz › Mein Hangar",
  },
  {
    id: "handy",
    kurz: "Handy",
    teil: "einrichten",
    titel: "Handy als Statusgerät",
    text: ["Wenn du willst, wird dein Handy zum Statusgerät: Status geben, Einsatz ansehen und Zielort buchen. Gesprochen wird am PC oder mit deiner Funktaste. Es muss im selben WLAN sein. Das ist freiwillig und geht auch später."],
    quellen: [{ g: "platz", p: "pilot", abschnitt: "Handy als Statusgerät" }],
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
  },
  {
    id: "alarm",
    kurz: "Alarm",
    teil: "spiel",
    titel: "Alarm und Status",
    text: [
      "Bei einem Alarm ertönt der Melder und du siehst Einsatzort, Stichwort und Route. Quittiere mit Status 9 und melde dann jeden Schritt: 2 zum Einsatz, 3 am Einsatzort, 4 zum Krankenhaus, 5 am Krankenhaus, 6 wieder frei und 1 zurück auf der Wache.",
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
    titel: "Dein Patient",
    text: [
      "Am Einsatzort siehst du auf einen Blick, was der Patient hat und wie dringend es ist: Rot ist lebensbedrohlich, Gelb dringend, Grün stabil. Darunter läuft der Monitor mit seinen Werten, daneben steht, was passiert ist und welche Vorerkrankungen es gibt.",
      "Ist ein Wert auffällig, wird sein Name am Monitor gelb. Du musst die Werte nicht selbst deuten können.",
      "LeitWerk ist ein Spiel. Fälle, Werte und EKGs können medizinisch ungenau sein.",
    ],
    bild: "pilot-patient.webp",
    bildText: "Patient mit Monitor in der Pilotenansicht",
  },
  {
    id: "buchen",
    kurz: "Zielort",
    teil: "spiel",
    titel: "Wie willst du den Zielort buchen?",
    text: ["Am Einsatzort legst du fest, wohin der Patient kommt. LeitWerk kann dir dafür einen Vorschlag machen."],
    wahl: {
      key: "pbuchen",
      opts: [
        {
          w: "Mit Vorschlag",
          d: "Gut, wenn du dich medizinisch nicht auskennst. Du siehst auch, warum LeitWerk das vorschlägt.",
          l: [
            ["Verdachtsdiagnose beim Patienten", "wird angezeigt"],
            ["Transport, Grund, Dringlichkeit", "LeitWerk"],
            ["Krankenhaus aus der Liste", "du"],
          ],
        },
        {
          w: "Selbst entscheiden",
          d: "Du schaust dir den Patienten an und triffst jede Entscheidung selbst.",
          l: [
            ["Verdachtsdiagnose beim Patienten", "wird nicht angezeigt"],
            ["Transport, Grund, Dringlichkeit", "du"],
            ["Krankenhaus aus der Liste", "du"],
          ],
        },
      ],
    },
    wo: "Einstellungen › Mein Platz › Pilot & Flugsimulator",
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

const FREUNDE: Schritt[] = [
  {
    id: "hosten",
    kurz: "Spiel öffnen",
    teil: "spiel",
    titel: "Einer öffnet das Spiel",
    text: ["Einer von euch ist der Host. Bei ihm läuft das Spiel, und seine Einstellungen gelten für alle. Insgesamt könnt ihr bis zu sechs sein."],
    punkte: [
      { t: "Lobby erstellen", d: "„Spiel starten“ öffnen, „Multiplayer“ wählen, Namen eintragen und auf „Lobby erstellen“ klicken." },
      { t: "Code weitergeben", d: "Du bekommst einen Code mit 6 Ziffern. Schick ihn deinen Freunden." },
      { t: "Oder über Discord", d: "Stell in der Lobby „Beitreten“ auf „Auch Discord“. Dann sehen deine Freunde in Discord den Knopf „Mitspielen“." },
    ],
  },
  {
    id: "beitreten",
    kurz: "Beitreten",
    teil: "spiel",
    titel: "Die anderen treten bei",
    text: ["Im Hauptmenü suchst du dir aus, was du spielen willst, und gibst den Code vom Host ein. Beitreten geht vor dem Start und auch, wenn das Spiel schon läuft."],
    punkte: [
      { t: "Als Disponent", d: "Du sitzt mit in der Leitstelle: Notrufe annehmen, Fahrzeuge schicken, funken." },
      { t: "Als Pilot", d: "Du fliegst einen Notarzthubschrauber und wirst von der Leitstelle alarmiert. Mit oder ohne Flugsimulator." },
    ],
  },
  {
    id: "zusammen",
    kurz: "Zusammen spielen",
    teil: "spiel",
    titel: "So teilt ihr euch die Arbeit auf",
    text: ["Alle sehen dieselben Einsätze und dieselben Fahrzeuge. Macht euch am besten vorher aus, wer was übernimmt."],
    punkte: [
      { t: "Zum Beispiel so", d: "Einer nimmt die Notrufe an, einer schickt die Fahrzeuge, einer kümmert sich um die Krankentransporte." },
      { t: "Funken", d: "Halte die Sprechtaste. Deine Mitspieler hören dich mit deiner echten Stimme. Es spricht immer nur einer." },
      { t: "Wer was darf", d: "Der Host legt in der Lobby mit Häkchen fest, wer Fahrzeuge schicken, das Tempo ändern oder Einstellungen ändern darf." },
    ],
  },
];

export function einfSchritte(art: EinfArt): Schritt[] {
  return art === "pilot" ? PILOT : art === "freunde" ? FREUNDE : DISPO;
}
