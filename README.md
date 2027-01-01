<p align="center">
  <img src="docs/bilder/icon.png" width="112" alt="LeitWerk-Symbol">
</p>

<h1 align="center">LeitWerk</h1>

<p align="center">
  <b>Leitstellensimulator für den Rettungsdienst in Niederösterreich</b><br>
  Notrufe annehmen, Einsätze anlegen, Fahrzeuge alarmieren, funken – allein oder mit Freunden.
</p>

<p align="center">
  <a href="https://github.com/PHolzreiter/leitwerk/releases/latest"><b>⬇ LeitWerk herunterladen</b></a>
  &nbsp;·&nbsp;
  <a href="#hilfe-ideen-und-fehler">Hilfe &amp; Ideen</a>
  &nbsp;·&nbsp;
  <a href="#unterstützen">Unterstützen</a>
</p>

<p align="center">
  <img src="docs/bilder/hauptmenue.jpg" width="900" alt="Hauptmenü von LeitWerk">
</p>

> **Nur eine Simulation.** LeitWerk hat nichts mit echten Einsätzen zu tun. Im echten Notfall immer **144** (Rettung) bzw. **112** wählen.

---

## Was ist LeitWerk?

Du sitzt am Platz einer Rettungsleitstelle in Niederösterreich:

- **Notrufe annehmen:** Anrufer melden sich am Telefon – auf Wunsch mit echter Stimme (KI). Du fragst ab, vergibst einen Einsatzcode und legst den Einsatz an.
- **Alarmieren und disponieren:** RTW, NEF, Notarzthubschrauber und Krankentransporte auf einer Karte von ganz Niederösterreich (2D und 3D).
- **Funken:** Statusmeldungen und Gespräche mit den Fahrzeugen, mit Sprechtaste wie am echten Funkgerät.
- **Gemeinsam spielen:** Mehrere Disponenten in einer Leitstelle – über einen Beitritts-Code oder direkt über Discord.
- **Selbst fliegen:** Als Pilot den Notarzthubschrauber in **Microsoft Flight Simulator 2024** oder **X-Plane 12** fliegen, mit Tablet- und Handy-Ansicht.
- **Dein eigenes Abfrageschema:** Eigene Codelisten und Namen lädst du selbst hoch (Einstellungen › Eigene Dateien). Beispieldateien zum Herunterladen sind dabei.

## So sieht LeitWerk aus

<p align="center">
  <img src="docs/bilder/arbeitsplatz.jpg" width="900" alt="Der Arbeitsplatz mit Einsatzliste, Einsatz, Karte, Fahrzeugen und Funk">
  <br><sub><b>Dein Arbeitsplatz</b> – alle Fenster frei anordnen, auf mehrere Bildschirme verteilen</sub>
</p>

### Notrufe annehmen und abfragen

<table>
  <tr>
    <td width="50%"><img src="docs/bilder/telefon-anrufe.jpg" alt="Klingelnde Notrufe"></td>
    <td width="50%"><img src="docs/bilder/telefon-abfrage.jpg" alt="Notrufabfrage im Gespräch"></td>
  </tr>
  <tr>
    <td><sub>Mehrere Notrufe gleichzeitig – mit Leertaste abheben</sub></td>
    <td><sub>Abfrage Schritt für Schritt, das Gespräch läuft mit</sub></td>
  </tr>
</table>

### Einsätze und Fahrzeuge

<p align="center">
  <img src="docs/bilder/einsatz.jpg" width="900" alt="Ein Einsatz mit freien Fahrzeugen in der Nähe">
  <br><sub><b>Einsatz anlegen</b> – Ort, Code, Partner wie Polizei oder Feuerwehr, die nächsten freien Fahrzeuge mit Fahrzeit</sub>
</p>

<p align="center">
  <img src="docs/bilder/einsatzliste.jpg" width="900" alt="Einsatzliste mit laufenden Notfällen">
  <br><sub><b>Einsatzliste</b> – alle Notfälle, Krankentransporte und Überstellungen auf einen Blick</sub>
</p>

<p align="center">
  <img src="docs/bilder/fahrzeuge.jpg" width="900" alt="Liste der Fahrzeuge im Einsatz">
  <br><sub><b>Fahrzeuge</b> – Status, Fahrtziel und Ankunftszeit jedes Fahrzeugs</sub>
</p>

### Karte von ganz Niederösterreich

<table>
  <tr>
    <td width="50%"><img src="docs/bilder/karte.jpg" alt="Karte in 2D mit einem Rettungswagen auf Anfahrt"></td>
    <td width="50%"><img src="docs/bilder/karte-3d.jpg" alt="3D-Karte mit Gelände und Satellitenbild"></td>
  </tr>
  <tr>
    <td><sub>2D-Karte: Fahrzeuge fahren live mit, ein Klick zeigt Auftrag, Ziel und Besatzung</sub></td>
    <td><sub>3D mit Gelände und Satellitenbild</sub></td>
  </tr>
</table>

### Funk

<p align="center">
  <img src="docs/bilder/funk.jpg" width="700" alt="Das Funkgerät">
  <br><sub><b>Funkgerät</b> – Statusmeldungen und Sprechfunk mit den Fahrzeugen, mit Sprechtaste (PTT)</sub>
</p>

## Herunterladen und installieren

| | Was du brauchst |
|---|---|
| **Windows** | Windows 10 oder 11 (64 Bit) |
| **Mac** | Apple Silicon (M1 oder neuer) |
| **Empfohlen** | Headset mit Mikrofon, Internet für KI-Anrufer und Multiplayer |

1. Auf der Seite [**Neueste Version**](https://github.com/PHolzreiter/leitwerk/releases/latest) unten bei „Assets“ die passende Datei laden:
   - Windows: `LeitWerk_…_x64-setup.exe`
   - Mac: `LeitWerk_…_aarch64.dmg`
2. **Windows:** Setup starten. Kommt „Der Computer wurde durch Windows geschützt“: **Weitere Informationen → Trotzdem ausführen**.
3. **Mac:** `.dmg` öffnen und LeitWerk in **Programme** ziehen. Beim ersten Start blockiert macOS das Programm (es ist nicht bei Apple registriert):
   **Systemeinstellungen → Datenschutz & Sicherheit** → ganz unten bei LeitWerk **Dennoch öffnen**.

Updates kommen danach von selbst: LeitWerk meldet im Hauptmenü, wenn eine neue Version da ist.

### Vollversion oder Beta?

| | **LeitWerk** (Vollversion) | **LeitWerk Beta** |
|---|---|---|
| Für wen | Alle, die einfach spielen wollen | Wer Neues zuerst ausprobieren will |
| Updates | Nur fertige Versionen (1.0, 1.1, …) | Jede neue Version – Testversionen (1.0.1-beta, …) **und** Vollversionen |
| Daten | Eigene Einstellungen und Spielstände | Eigene Einstellungen und Spielstände |

Beide Programme können nebeneinander installiert sein, aber **nicht gleichzeitig laufen**. Die Beta liegt im Release [Beta-Kanal](https://github.com/PHolzreiter/leitwerk/releases/tag/beta-kanal). Alle Versionen vor 1.0 waren Testversionen und sind deshalb als „Pre-release“ gekennzeichnet.

## Erste Schritte

1. **Einstellungen › Mein Platz › Einrichten:** Kopfhörer, Mikrofon und Sprechtaste einrichten – der Assistent führt Schritt für Schritt durch (mit Probeanruf).
2. **Anrufer mit echter Stimme (optional):** Einen kostenlosen Schlüssel bei Google AI Studio holen und unter Einstellungen eintragen – die Anleitung steht direkt im Programm. Ohne Schlüssel sprechen die Anrufer mit eingebauten Stimmen.
3. **Eigene Dateien (optional):** Unter Einstellungen › Eigene Dateien je eine Datei für Notruf (RD), KT/SEK und Namen hochladen. Beispieldateien mit Erklärung kannst du dort herunterladen.
4. **Spiel starten:** Solo oder Multiplayer – oder mit einem Code einer bestehenden Leitstelle beitreten.

## Hilfe, Ideen und Fehler

Unten im Hauptmenü kannst du unter **Mithelfen** Fehler melden und Ideen schicken – ohne Anmeldung; unter „Meine Tickets“ siehst du, was daraus wird. **In Arbeit** zeigt, was gerade entsteht, und ein Klick auf **NEU** öffnet den Update-Verlauf (alle Änderungen auch in [`CHANGELOG.md`](CHANGELOG.md)).

## Unterstützen

LeitWerk ist ein Freizeitprojekt. Wer mag, kann die Entwicklung unterstützen:

- **Patreon:** *Link folgt*
- **Ko-fi:** *Link folgt*

---

## Rechtliches

### Haftung und Zweck
- LeitWerk ist ein **Spiel und eine Simulation**. Es ist kein Ausbildungs- oder Einsatzmittel und ersetzt keine Schulung. Abläufe, Codes und Zeiten sind vereinfacht und können von der Wirklichkeit abweichen.
- Die Nutzung erfolgt auf eigene Verantwortung, ohne Gewähr für Richtigkeit oder Verfügbarkeit.
- LeitWerk steht in **keiner Verbindung** zu Rettungsorganisationen, Leitstellen, Behörden oder anderen Einrichtungen. Es enthält keine echten Organisationsnamen, Logos oder Codelisten – solche Daten lädt jeder Spieler nur für sich selbst hoch und ist selbst dafür verantwortlich, sie verwenden zu dürfen.
- Alle Einsätze, Personen und Gespräche im Spiel sind erfunden. Ähnlichkeiten mit echten Fällen sind zufällig.

### Urheberrecht
© 2026 PHolzreiter. LeitWerk ist derzeit ein privates, kostenloses Projekt. Der Quelltext ist öffentlich einsehbar, steht aber **unter keiner Open-Source-Lizenz** – alle Rechte vorbehalten. Weitergabe veränderter Fassungen und kommerzielle Nutzung nur mit Zustimmung.

### Datenschutz – was den Rechner verlässt
LeitWerk funktioniert ohne Benutzerkonto. Das Programm sendet eine anonyme Spielstatistik, die du in den Einstellungen abschalten kannst. Verbindest du freiwillig dein Discord-Konto, speichern wir dazu deine Tickets und je Tag deine Spielzeit und wie viele Einsätze, Anrufe und Flüge du hattest, auch besondere wie Einsätze bei Nacht. Von Discord holen wir etwa einmal am Tag dein Profilbild, deinen Beitritt zu unserem Server, deine Rollen dort und die Zahl deiner Nachrichten, nie ihren Inhalt. Daraus entstehen Dienstgrad, Abzeichen und Erfolge. Andere sehen dein Profilbild, deinen Dienstgrad, wie lange du dabei bist und deine drei besten Abzeichen in der Mehrspieler-Lobby, dazu den Dienstgrad als Rolle auf unserem Discord-Server und beim Spielen in deinem Discord-Profil. Im Kanal „auszeichnungen“ auf unserem Server meldet unser Bot neue Dienstgrade, Abzeichen und Erfolge mit deinem Namen. Das schaltest du unter „Mein Konto“ aus. Dort löschst du auf leitwerk.org auch alle Werte. Je nach genutzter Funktion werden Daten an diese Dienste geschickt:

| Funktion | Wohin | Was |
|---|---|---|
| KI-Anrufer mit Gemini (optional) | Google (Gemini API) | Sprache und Text des Gesprächs, mit **deinem eigenen Schlüssel**. Es gelten die Bedingungen von Google; im kostenlosen Zugang darf Google die Gespräche zur Verbesserung verwenden. |
| Multiplayer | Relay-Server von LeitWerk (Cloudflare) | Spielzustand und Chat der gemeinsamen Leitstelle |
| Mithelfen (Fehler/Ideen) | Ticket-Dienst von LeitWerk (Cloudflare) | Nur was du selbst abschickst (Text, auf Wunsch Protokoll, Aufnahmen, Bilder) |
| Anonyme Spielstatistik (abschaltbar) | Statistik-Dienst von LeitWerk (Cloudflare) | Summen des Tages (Spielzeit, Einsätze), Version, Windows/Mac und eine zufällige Kennung, die jeden Monat wechselt |
| Discord-Konto verbinden (optional) | leitwerk.org (Cloudflare) | Deine Tickets, Spielzeit und Zahl der Einsätze, Anrufe und Flüge je Tag, gespeichert zu deinem Discord-Konto |
| Discord-Anzeige (optional) | Discord-Programm auf deinem Rechner | „Spielt LeitWerk“ und Beitritts-Link |
| Updates, Downloads | GitHub, Hugging Face | Abruf der Programm-, Karten-, Stimmen- und Sprachmodell-Dateien |
| Satellitenbild (optional) | basemap.at, EOX | Abruf der Kartenbilder |

Die **Spracherkennung läuft lokal** auf deinem Rechner; die lokale Anrufer-KI (optional über Ollama) ebenso.

### Marken
Microsoft Flight Simulator, X-Plane, Discord, Google Gemini und andere genannte Namen sind Marken ihrer jeweiligen Inhaber. LeitWerk ist mit ihnen nicht verbunden und wird nicht von ihnen unterstützt. Zusatz-Flugzeuge für die Simulatoren (z. B. H145, EC135) sind Produkte Dritter und nicht in LeitWerk enthalten; LeitWerk liefert keine Dateien von Microsoft (z. B. SimConnect) mit.

### Daten und Inhalte von Dritten
- **Kartendaten:** © [OpenStreetMap](https://www.openstreetmap.org/copyright)-Mitwirkende, [ODbL](https://opendatacommons.org/licenses/odbl/); aufbereitet mit [Protomaps](https://protomaps.com).
- **Höhendaten:** Mapzen / [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) ([Quellenangaben](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)).
- **Satellitenbild Österreich:** [basemap.at](https://basemap.at) (CC BY 4.0).
- **Satellitenbild außerhalb Österreichs:** [Sentinel-2 cloudless – s2maps.eu](https://s2maps.eu) von EOX IT Services GmbH (enthält veränderte Copernicus-Sentinel-Daten 2020), CC BY-NC-SA 4.0 – nur nicht-kommerziell.
- **Telefon-Geräusche:** 62 Aufnahmen von [freesound.org](https://freesound.org) – 61 unter CC0, eine unter CC BY 4.0: „pain: ouch“ von AmeAngelofSin ([Quelle](https://freesound.org/s/234039/)). Die Liste steht auch im Programm (Einstellungen › Programm › Geräusche am Telefon).
- **Stimmen:** [Piper](https://github.com/rhasspy/piper)-Stimmen (thorsten, thorsten_emotional, kerstin, ramona, eva_k, karlsson, pavoque) – jede Stimme unter der Lizenz ihrer [Modellkarte](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE); **pavoque** steht unter CC BY-NC-SA 4.0 (nur nicht-kommerziell). [Supertonic 3](https://huggingface.co/supertone-oss-archive/supertonic-3) von Supertone Inc. unter BigScience OpenRAIL-M (u. a. kein Nachahmen echter Personen ohne Zustimmung).
- **Spracherkennung:** [whisper.cpp](https://github.com/ggerganov/whisper.cpp) mit Whisper-Modellen von OpenAI (MIT); NVIDIA Parakeet TDT 0.6B v3 über [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Modell: CC BY 4.0 laut NVIDIA).
- **Schriften:** [Inter](https://rsms.me/inter/) und Noto Sans (SIL Open Font License 1.1).

### Verwendete Software (Auszug)
[Tauri](https://tauri.app) (MIT/Apache-2.0), [MapLibre GL JS](https://maplibre.org) (BSD-3), [PMTiles](https://github.com/protomaps/PMTiles) (BSD-3), [dockview](https://dockview.dev) (MIT), [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), [sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) (Apache-2.0), [ONNX Runtime](https://onnxruntime.ai) (MIT), [cpal](https://github.com/RustAudio/cpal) (Apache-2.0), [Dear ImGui](https://github.com/ocornut/imgui) (MIT, X-Plane-Plugin), [flybywireless-simconnect](https://github.com/wegylexy/SimConnect) (MIT, Verbindung zum MSFS), [sysinfo](https://github.com/GuillaumeGomez/sysinfo) (MIT), X-Plane SDK (Sandy Barbour, Ben Supnik), MSFS-EFB-Vorlage von Rafael Coelho (MIT). Die vollständigen Lizenztexte liegen bei den jeweiligen Paketen bzw. in diesem Repo.

---

<details>
<summary><b>Für Entwickler: Aufbau, Bauen, Testen</b></summary>

### Aufbau

| Ordner | Inhalt |
| --- | --- |
| `src/` | Oberfläche (TypeScript, Vite, MapLibre): `sim/` Simulation, `abfrage/` Notrufabfrage und KI-Anrufer, `ui/` Fenster, Hauptmenü, Pilot, `net/` Multiplayer, Tickets |
| `src-tauri/` | Programmhülle (Rust, Tauri 2): Updater, Kartenpakete, Spracherkennung, Stimmen, MSFS/X-Plane, Discord |
| `relay/`, `ticketdienst/` | Cloudflare Worker für Multiplayer und Tickets |
| `data/` | Standarddaten, Vorlagen und Beispiele |
| `tools/` | Werkzeuge (Kartendaten, Stimmen, EFB-App, X-Plane-Plugin) und Tests (`tools/tests/`) |
| `scripts/` | Kartenpakete bauen, Schriften laden |
| `.github/workflows/` | Bauen und Veröffentlichen (`build.yml`), Prüfen (`check.yml`) |

### Bauen

Voraussetzungen: Node 22, Rust (stable), cmake, Python 3 (Pillow, Playwright für die Tests).

```bash
npm install
bash scripts/fetch-fonts.sh /tmp/lw-fonts && cp -R /tmp/lw-fonts/* public/
npx tauri dev                                              # Entwicklungsmodus
npx tauri build --config src-tauri/tauri.beta.conf.json    # LeitWerk Beta bauen
```

### Testen

```bash
node_modules/.bin/tsc --noEmit -p .                        # Typcheck
LW_PRIVAT=<Ordner mit Abfrageschema> tools/tests/bau.sh    # Testbuild
LW_PRIVAT=… LW_ARBEIT=… tools/tests/geaendert.sh           # nur, was zu den geänderten Dateien passt
LW_ARBEIT=<Arbeitsordner> tools/tests/alle.sh              # ganze Testreihe (endet mit ALLESFERTIG)
(cd src-tauri && cargo test --lib)                         # Rust-Tests
```

Echte Codelisten und Abfrageschemata sind **nicht** im Repo; für die Tests braucht man ein eigenes Schema.

### Zweige und Versionen

- Gearbeitet wird an der Beta (`beta46` → `beta`). Ein Push auf `beta` baut **LeitWerk Beta** und legt sie in den Beta-Kanal.
- `main` bekommt nur Vollversionen: ein Push mit neuer Version in `tauri.conf.json` baut **LeitWerk** und veröffentlicht sie als „Latest“.
- Versionen: Betas `1.0.1-beta`, `1.0.2-beta`, …; Vollversionen `1.0.0`, `1.1.0`, … Alles vor 1.0 gilt als Beta.
- Änderungen stehen in `CHANGELOG.md` und `src/data/updates.json` (Update-Verlauf im Programm).

</details>
