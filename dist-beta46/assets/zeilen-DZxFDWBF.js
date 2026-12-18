import{Q as Xt,U as kn,e as p,o as ot,V as Xe,t as Re,X as ut,Y as Qt,Z as dt,$ as er,a0 as bn,a1 as nr,a2 as tr,a3 as Fn,g as tn,a4 as rr,a5 as Cn,a6 as ve,a7 as ir,a8 as sr,h as b,a9 as ar,aa as lr,ab as or,ac as ur,ad as In,ae as dr,af as Le,ag as cr,ah as hr,ai as gr,aj as mr,ak as fr,al as fe,am as pr,z as kr,an as br,ao as Wn,ap as _n,aq as wr,ar as Sr,as as Oe,at as rn,au as xn,av as zr,aw as Rn,ax as On,ay as Ar,az as sn,aA as an,aB as ln,aC as Er,aD as Tr,aE as vr,aF as J,aG as Pe,aH as Lr,aI as Me,aJ as $e,aK as Ge,aL as on,aM as un,aN as Pn,aO as $r,aP as Br,aQ as Nr,m as Mn,aR as Kr,aS as Dr,aT as yr,aU as Fr,aV as Be,aW as Cr,aX as Ir,aY as Wr,aZ as Gn,a_ as _r,a$ as xr,b0 as dn,b1 as Rr,b2 as Or,b3 as Pr,b4 as Mr,b5 as Gr,b6 as Hr,b7 as Hn,b8 as jr,b9 as He,ba as jn,bb as Jr,bc as Jn,bd as cn,be as Zr,bf as hn,bg as Ur,bh as Vr,bi as Zn,bj as qr,bk as gn,bl as Un,bm as Yr,bn as Xr,bo as je,bp as Qr,bq as Vn,br as qn,bs as ei,bt as ni,bu as ti,bv as Je,bw as ri,bx as ii,by as Yn,bz as Ze,bA as si,bB as ai,bC as Xn,bD as li,bE as Ne,bF as Qn,bG as oi,bH as ui,bI as di,bJ as ci,bK as pe,bL as hi,bM as mn,bN as gi,bO as mi,bP as fi,bQ as pi,bR as ki,bS as bi,bT as wi,bU as et,bV as Si,bW as zi,bX as Ai,bY as Ei,bZ as Ti,b_ as vi,b$ as Li,c0 as $i,c1 as Bi,c2 as nt,c3 as Ni,c4 as Ki,c5 as Di,c6 as tt,c7 as rt,c8 as yi,c9 as Fi,ca as Ci,cb as Ii,cc as Wi,cd as _i,ce as it,cf as fn,cg as xi,ch as Ri,ci as Oi,cj as Pi,ck as Mi,v as Gi,cl as Hi,cm as ji}from"./index-D9FSmeiT.js";const Ji={ok:"#4CC38A",grau:"#9AA3B5",gelb:"#FFC72C",blau:"#3B8BFF",rot:"#E5484D"},Zi={freiWache:"frei auf der Wache",zumBO:"Anfahrt zum Einsatzort",amBO:"am Einsatzort",zumZO:"Transport zum Zielort",amZO:"am Zielort / Übergabe",freiFunk:"frei, unterwegs",dienstfahrt:"Dienstfahrt (alarmierbar)",bereitschaft:"Bereitschaft (alarmierbar)",alarmiert:"alarmiert, rückt aus",abgemeldet:"nicht im Dienst"},st=`{
 "format": "leitwerk-codesystem",
 "version": 1,
 "name": "Beispiel-Codesystem (LeitWerk)",
 "beschreibung": "Kleines, frei erfundenes Beispiel: drei Kapitel. Zeigt den Aufbau einer Codesystem-Datei (Codes und Abfrage in einer Datei).",
 "anleitung_fuer_ki": [
  "# Anleitung für eine KI: ein neues LeitWerk-Codesystem erstellen",
  "",
  "**Auftrag des Spielers** (steht unter dieser Anleitung bzw. in seiner Nachricht): für welche Region das Codesystem sein soll und worauf du achten sollst. Fehlt das, frag zuerst danach.",
  "",
  "Du bekommst diese Datei ohne weiteren Zusammenhang. Sie ist ein **kleines, vollständiges Beispiel** für ein Codesystem des Leitstellen-Spiels „LeitWerk“ (Rettungsdienst-Leitstelle, Niederösterreich). Deine Aufgabe: zusammen mit einer Person (dem „Ersteller“) ein **neues, vollständiges Codesystem** im selben Format erstellen und am Ende als **eine gültige JSON-Datei** ausgeben.",
  "",
  "## 1. Worum es geht",
  "",
  "- In LeitWerk nimmt der Spieler Notrufe an. Er wählt die **Hauptbeschwerde** (= ein **Kapitel**), stellt die **Fragen** dieses Kapitels, und aus den Antworten ergibt sich **automatisch ein Einsatzcode**.",
  "- Jeder Code hat eine **Kategorie** (= Einsatzstufe, z. B. „Notfall mit Notarzt“). Die Einsatzstufe bestimmt, welche Fahrzeuge das Spiel vorschlägt, ob mit Blaulicht gefahren wird und ob ein Notarzt mitkommt.",
  "- Das Spiel erzeugt auch selbst Notfälle: Es zieht zufällige, aber zueinander passende Antworten und lässt eine KI den Anrufer spielen. Deshalb müssen Fragen und Antworten **eindeutig** und **für Laien beantwortbar** sein.",
  "- Codes und Abfrage stehen in **einer** Datei. Keine zweite Codeliste nötig.",
  "",
  "## 2. Ablauf mit dem Ersteller – stelle diese Fragen, bevor du schreibst",
  "",
  "Frage nacheinander (nicht alles auf einmal), fasse die Antworten kurz zusammen und lass sie bestätigen:",
  "",
  "1. **Zweck und Name:** Wie soll das Codesystem heißen? Für welches Gebiet/Land? Wird es veröffentlicht? (Wenn ja: alles muss **eigenständig formuliert** sein – keine Texte, Nummern oder Codes aus geschützten Systemen wie AMPDS/MPDS, ProQA o. Ä. übernehmen.)",
  "2. **Kapitel:** Welche Hauptbeschwerden soll es geben? Schlage eine Liste vor (z. B. Atemnot, Brustschmerz, Bewusstlosigkeit, Kreislaufstillstand, Sturz, Verkehrsunfall, Blutung, Schlaganfall, Krampfanfall, Vergiftung, Allergie, Verbrennung, Schwangerschaft/Geburt, Psychiatrie, Kranke Person unklar, Unterzuckerung, Hitze/Kälte, Ertrinken, Stromunfall, Tierbiss, Gewalt, Anforderung durch Arzt/Pflege, Anforderung durch Polizei, Anforderung anderer Leitstelle, Alpinunfall) und frag, was weg oder dazu soll.",
  "3. **Codeaufbau:** Wie sieht ein Code aus? Vorschlag wie in diesem Beispiel: \`KK-Sx-NN\` (Kapitel zweistellig, Dringlichkeitsstufe, laufende Nummer), Zusatz mit Schrägstrich (z. B. \`/L\` = liegt lange am Boden). Wie viele Dringlichkeitsstufen, und welche ist die höchste?",
  "4. **Einsatzstufen (Kategorien):** Welche Einsatzstufen gibt es, und was gehört jeweils dazu: Rettungsmittel-Reihenfolge (z. B. \`RTW>KTW\`), Notarzt (\`nein\`, \`nef\` = Notarzteinsatzfahrzeug, \`schnellster\` = NEF oder Hubschrauber), Sondersignal ja/nein, Notfallsanitäter nötig ja/nein, Dringlichkeit (\`stabil\`, \`dringend\`, \`kritisch\`), wie oft transportiert wird (Prozent)?",
  "5. **Zusätze:** Sollen Polizei, Feuerwehr oder mehrere Patienten den Code verändern (eigene Zusatzcodes)? Soll der Calltaker manuell aufwerten dürfen?",
  "6. **Je Kapitel:** Welche Fragen sind entscheidend, und welche Antworten führen zu welcher Stufe? Arbeite **Kapitel für Kapitel**: schlage Fragen und Regeln vor, lass sie bestätigen, dann das nächste Kapitel.",
  "7. **Abschluss:** Gibt es Sonderfälle (Kinder, Schwangere, Kreislaufstillstand, Unbekanntes Alter)? Wie soll „weiß nicht“ gewertet werden? (Empfehlung: im Zweifel dringlicher.)",
  "",
  "Danach erzeugst du die Datei. Ist sie lang, gib sie in Teilen aus (erst \`globale_fragen\`, dann je ein paar Kapitel, am Ende \`codes\`) und sag dem Ersteller, wie er die Teile zusammensetzt – oder gib sie in einem Stück, wenn möglich.",
  "",
  "## 3. Aufbau der Datei",
  "",
  "\`\`\`",
  "{",
  "  \\"format\\": \\"leitwerk-codesystem\\",",
  "  \\"version\\": 1,",
  "  \\"name\\": \\"…\\",",
  "  \\"beschreibung\\": \\"…\\",",
  "  \\"anleitung_fuer_ki\\": [ … ],          // optional, diese Anleitung",
  "  \\"stufen\\": { \\"muster\\": \\"…\\", \\"reihenfolge\\": [ … ] },",
  "  \\"einsatzstufen\\": [ … ],",
  "  \\"globale_fragen\\": { … },",
  "  \\"kapitel\\": { \\"<Kapitel-ID>\\": { … }, … },",
  "  \\"codes\\": { \\"<Code>\\": { \\"name\\": \\"…\\", \\"kategorie\\": \\"…\\", \\"kapitel\\": \\"…\\" }, … }",
  "}",
  "\`\`\`",
  "",
  "### 3.1 stufen",
  "- \`muster\`: regulärer Ausdruck (JavaScript), dessen **erste Klammer** die Dringlichkeitsstufe aus einem Code liest. Beispiel \`^\\\\d{2}-S(\\\\d)\` liest aus \`02-S4-01\` die \`4\`.",
  "- \`reihenfolge\`: alle Stufen **von niedrig nach hoch**. Wird für das manuelle Aufwerten gebraucht (nur nach oben).",
  "",
  "### 3.2 einsatzstufen",
  "Liste der Kategorien, die in \`codes[…].kategorie\` vorkommen. Felder: \`stufe\` (Name, genau wie in den Codes), \`rettungsmittel\` (Reihenfolge mit \`>\`, gleichwertig mit \`/\`, leer = kein Fahrzeug), \`nfs_erforderlich\`, \`notarzt\` (\`nein\`/\`nef\`/\`schnellster\`), \`sondersignal\`, \`kategorie\` (\`stabil\`/\`dringend\`/\`kritisch\`), \`transport_prozent\`. Fahrzeugtypen im Spiel: \`RTW-C\` (RTW mit Notfallsanitäter-Kompetenz), \`RTW\`, \`KTW\`, \`NEF\`, \`NAH\` (Hubschrauber).",
  "",
  "### 3.3 globale_fragen",
  "Vier Phasen, jede eine Liste von Fragen:",
  "- \`phase_1_einsatzort\`: \`ort_adresse\`, \`ort_zusatz\` (Typ \`text\`)",
  "- \`phase_2_rueckruf\`: \`rueckrufnummer\` (Typ \`text\`)",
  "- \`phase_3_was_ist_passiert\`: \`schilderung\` (\`text\`), \`anrufer\` (\`single\`), \`kapitel\` (Typ \`kapitelwahl\`)",
  "- \`phase_4_primaerabfrage\`: \`anzahl_patienten\`, \`alter\` (Typ \`zahl\`), \`geschlecht\`, \`bw\` (Bewusstsein), \`at\` (Atmung)",
  "",
  "**Diese IDs und Antwortwerte nicht ändern** – das Spiel braucht sie, um Anrufer und Patienten zu erzeugen:",
  "- \`anrufer\`: \`1\` (Patient selbst), \`2\` (jemand beim Patienten), \`3\` (jemand nicht beim Patienten), \`einrichtung\` (Arzt/Pflege), \`polizei\`, \`ls\` (andere Leitstelle), \`system\` (automatische Meldung)",
  "- \`anzahl_patienten\`: \`1\`, \`n\`, \`unbekannt\`",
  "- \`geschlecht\`: \`m\`, \`w\`, \`unbekannt\`",
  "- \`bw\`: \`ja\` (wach, normal), \`getruebt\` (wach, aber verwirrt/schläfrig), \`nein\` (bewusstlos), \`unbekannt\`",
  "- \`at\`: \`normal\`, \`abnorm\` (erschwert, Atemnot), \`agonal\` (Schnappatmung), \`keine\`, \`unbekannt\`",
  "Die Fragetexte und Beschriftungen darfst (und sollst) du eigenständig formulieren.",
  "",
  "### 3.4 Frage",
  "\`{\\"id\\": \\"…\\", \\"text\\": \\"…\\", \\"typ\\": \\"single\\" | \\"zahl\\" | \\"text\\" | \\"kapitelwahl\\", \\"optionen\\": [{\\"wert\\": \\"…\\", \\"label\\": \\"…\\"}], \\"hinweis\\": \\"…\\", \\"anzeigen_wenn\\": <Bedingung>}\`",
  "- \`id\`: kurz, klein, ohne Leerzeichen. Alle Antworten landen in **einem** gemeinsamen Wörterbuch – gleiche IDs in verschiedenen Kapiteln bedeuten dieselbe Antwort.",
  "- \`single\` braucht \`optionen\`; biete fast immer auch \`unbekannt\` an.",
  "- \`zahl\`: Zahleneingabe plus „unbekannt“.",
  "- \`anzeigen_wenn\`: Frage nur stellen, wenn die Bedingung stimmt.",
  "",
  "### 3.5 Bedingung",
  "- \`{\\"q\\": \\"bw\\", \\"in\\": [\\"nein\\", \\"getruebt\\"]}\` – Antwort ist einer der Werte (nicht gestellt → falsch)",
  "- \`{\\"q\\": \\"alter\\", \\"gte\\": 65}\`, \`{\\"q\\": \\"alter\\", \\"lt\\": 6}\` – Zahlenvergleich. **Unbekannte Zahl gilt als erfüllt** (sichere Seite), außer \`\\"unbekannt_ist\\": false\`.",
  "- \`{\\"q\\": \\"alter\\", \\"ist_unbekannt\\": true}\`",
  "- \`{\\"all\\": [ … ]}\` (UND), \`{\\"any\\": [ … ]}\` (ODER), \`{\\"not\\": … }\` (NICHT)",
  "",
  "### 3.6 Kapitel",
  "\`\`\`",
  "\\"02\\": {",
  "  \\"kapitel\\": \\"02\\",                  // gleich wie der Schlüssel",
  "  \\"titel\\": \\"Sturz\\",",
  "  \\"stichworte\\": [\\"gestürzt\\", …],    // hilft beim Finden",
  "  \\"primaerabfrage\\": true,           // Phase 4 stellen (fast immer true)",
  "  \\"kreislaufstillstand\\": {\\"code\\": \\"…\\"} | {\\"wechsel_zu_kapitel\\": \\"…\\"} | {\\"weiter_mit_fragen\\": true} | null,",
  "  \\"fragen\\": [ … ],",
  "  \\"regeln\\": [ … ],",
  "  \\"suffix\\": {\\"regeln\\": [{\\"wenn\\": <Bedingung>, \\"suffix\\": \\"L\\"}], \\"standard\\": \\"\\"},",
  "  \\"aufwertung\\": {\\"4\\": \\"02-S4-00\\"},  // optional: Stufe → Code",
  "  \\"polizei_kennung\\": {\\"*\\": \\"…\\"},    // optional: Code, wenn „Polizei“ markiert ist (Schlüssel: Code, Stufe oder *)",
  "  \\"zusatzkennungen\\": {\\"<Code>\\": [\\"<Sondercode>\\"]},  // optional",
  "  \\"aufloesung\\": { … },              // optional, siehe unten",
  "  \\"hinweis\\": \\"…\\"                    // optional",
  "}",
  "\`\`\`",
  "- \`kreislaufstillstand\` greift, wenn \`bw\` = \`nein\` und \`at\` = \`keine\` (bzw. Schnappatmung).",
  "- **Regeln** werden von oben nach unten geprüft, die **erste passende** gilt. Jede Regel hat optional \`wenn\` und **genau eines** von:",
  "  - \`\\"code\\": \\"02-S3-01\\"\`",
  "  - \`\\"wechsel_zu_kapitel\\": \\"05\\"\` (+ optional \`\\"vorbelegung\\": {\\"frage\\": \\"wert\\"}\`) – in ein anderes Kapitel wechseln",
  "  - \`\\"code_nach_antwort\\": {\\"frage\\": \\"x\\", \\"zuordnung\\": {\\"antwort\\": \\"CODE\\"}}\` – Code direkt aus einer Antwort",
  "- **Die letzte Regel hat kein \`wenn\`.** So endet jeder Weg sicher auf einem Code.",
  "- Ordne die Regeln **von dringlich nach weniger dringlich**.",
  "",
  "### 3.7 Suffix und Auflösung",
  "- Nach der Regel wird ein Suffix bestimmt (erste passende \`suffix.regeln\`, sonst \`suffix.standard\`).",
  "- Ohne \`aufloesung\` ist der fertige Code \`Code + Suffix\`, **wenn es diesen Code in \`codes\` gibt**, sonst der Code ohne Suffix. Das ist die einfache Variante – nimm sie.",
  "- Mit \`aufloesung\` (\`{\\"<Code>\\": {\\"_\\": \\"<Code>\\", \\"L\\": \\"<Code/L>\\"}}\`) legst du jede Kombination selbst fest; \`_\` = ohne Suffix.",
  "",
  "### 3.8 Themen und Merkmale (damit die Fallgeschichten des Spiels passen)",
  "LeitWerk erzeugt Notrufe aus fertigen Fallgeschichten („Opa ist in der Nacht im Bad gestürzt …“). Damit sie zu deinem Codesystem passen:",
  "- Jedes Kapitel bekommt ein **„thema“** – eines von: bauch, allergie, tierbiss, gewalt, ruecken, atemnot, brand, gefahrstoff, stillstand, brustschmerz, ersticken, krampf, zucker, wasser, strom, auge, sturz, kopfschmerz, herz, hitze_kaelte, blutung, eingeklemmt, vergiftung, schwangerschaft, psych, krank, stich_schuss, schlaganfall, verkehrsunfall, verletzung, bewusstlos, unklar, anforderung_arzt, ecall, infekt, anforderung_polizei, anforderung_ls, alpin. Ein Thema ohne Kapitel bekommt keine Fallgeschichten; ein Kapitel ohne Thema wird nur zufällig abgefragt.",
  "- Die Geschichten setzen **Merkmale** mit festen IDs und Werten (z. B. \`hoehe\` = \`boden\` / \`treppe\` / \`gross\` / \`extrem\`, \`blutung_stark\` = \`ja\`/\`nein\`, \`umstand\` = \`boden_2\` für „liegt 1–2 Stunden am Boden“). Am einfachsten: deine Fragen verwenden genau diese IDs und Werte. Das eingebaute LeitWerk-Codesystem enthält alle (in LeitWerk: Einstellungen → Eigene Dateien → Notruf (RD) → „Eingebautes System herunterladen“) – bitte den Ersteller, es dir zu geben, und übernimm IDs und Werte von dort (die Texte formulierst du selbst).",
  "- Weicht eine Frage ab, ordne sie zu: an der Frage \`\\"merkmal\\": \\"<ID>\\"\`, an einer Antwort \`\\"merkmal_wert\\": \\"<Wert>\\"\` (siehe Fragen „spricht“, „farbe“, „hoehe“ und „blutung“ unten). Fehlt die Zuordnung, versucht LeitWerk sie beim Laden selbst über Fragetext und Antworten (auch umgedrehte Fragen wie „bewusstlos?“) und rät ein fehlendes „thema“ aus dem Kapiteltitel – der Spieler kann das unter „Zuordnung …“ prüfen. Eine ausdrückliche Zuordnung ist trotzdem am sichersten.",
  "- Diese Antworten wertet das Spiel selbst aus und sollten deshalb gleich heißen: \`grund\` (Anforderung Arzt), \`tod\`, \`verletzte\`, \`eingeklemmt\`, \`gefahrgut\`, \`andere_gefahren\`, \`aggressiv\`, \`gewalt\`, \`wo\` (Wasser), \`problem\` (Polizei), \`mittel\` (andere Leitstelle), \`sprachkontakt\` (automatische Meldung).",
  "",
  "### 3.9 codes",
  "Jeder Code, der herauskommen kann, braucht einen Eintrag: \`name\` (kurz und eindeutig), \`kategorie\` (genau ein \`einsatzstufen[].stufe\`), \`kapitel\` („02 - Sturz“).",
  "",
  "## 4. Regeln für gute Abfragen",
  "",
  "- Kurze, klare Fragen, wie man sie am Telefon stellt. Eine Sache pro Frage.",
  "- Zuerst Lebensgefahr klären, dann Details.",
  "- Antworten so wählen, dass ein Laie sie geben kann („Ist die Haut blass und kaltschweißig?“ statt Fachbegriffe).",
  "- Jede Antwort, die die Dringlichkeit ändert, muss in einer Regel vorkommen; Fragen ohne Wirkung weglassen.",
  "- Kinder, Schwangere und sehr alte Menschen beachten (Altersgrenzen über \`alter\`).",
  "- Bei Unsicherheit: dringlicher.",
  "",
  "## 5. Prüfen, bevor du die Datei ausgibst",
  "",
  "1. Gültiges JSON (doppelte Anführungszeichen, keine Kommentare, keine Komma-Fehler).",
  "2. Jeder Code in \`regeln\`, \`kreislaufstillstand\`, \`aufwertung\`, \`polizei_kennung\`, \`zusatzkennungen\` steht in \`codes\` (oder ist in \`aufloesung\` aufgelöst).",
  "3. Jede \`kategorie\` in \`codes\` steht in \`einsatzstufen\`.",
  "3a. Jedes Kapitel hat ein \`thema\`, und kein Thema kommt doppelt vor.",
  "4. Jedes Kapitel: letzte Regel ohne \`wenn\`; \`wechsel_zu_kapitel\` zeigt auf ein vorhandenes Kapitel.",
  "5. Jede Bedingung fragt nur IDs, die es gibt.",
  "6. Gehe pro Kapitel mindestens drei Fälle durch (leicht, mittel, lebensbedrohlich) und schreib dem Ersteller kurz auf, welcher Code jeweils herauskommt.",
  "",
  "LeitWerk prüft die Datei beim Hochladen (Einstellungen → Eigene Dateien → Notruf (RD) → „Datei hochladen“) und zeigt Fehler an. Codes und Abfrage werden immer zusammen als diese eine Datei hochgeladen – eine getrennte Codeliste gibt es nicht.",
  "",
  "## 6. Dieses Beispiel",
  "",
  "Unten folgen drei Beispielkapitel (01 Atemnot, 02 Sturz, 03 Brustschmerz) mit Codes im Aufbau \`KK-Sx-NN\`: Stufe S0 (Beratung) bis S5 (Kreislaufstillstand). Die Inhalte sind frei erfunden und nur zur Veranschaulichung – nicht medizinisch geprüft."
 ],
 "stufen": {
  "muster": "^\\\\d{2}-S(\\\\d)",
  "reihenfolge": [
   "0",
   "1",
   "2",
   "3",
   "4",
   "5"
  ]
 },
 "einsatzstufen": [
  {
   "stufe": "S5 Reanimation",
   "rettungsmittel": "RTW-C>RTW>KTW",
   "nfs_erforderlich": false,
   "notarzt": "schnellster",
   "sondersignal": true,
   "kategorie": "kritisch",
   "transport_prozent": 70
  },
  {
   "stufe": "S4 Notarzt",
   "rettungsmittel": "RTW-C>RTW>KTW",
   "nfs_erforderlich": false,
   "notarzt": "nef",
   "sondersignal": true,
   "kategorie": "kritisch",
   "transport_prozent": 85
  },
  {
   "stufe": "S3 Notfall",
   "rettungsmittel": "RTW-C>RTW>KTW",
   "nfs_erforderlich": true,
   "notarzt": "nein",
   "sondersignal": true,
   "kategorie": "dringend",
   "transport_prozent": 80
  },
  {
   "stufe": "S2 Dringend",
   "rettungsmittel": "RTW>KTW>RTW-C",
   "nfs_erforderlich": false,
   "notarzt": "nein",
   "sondersignal": false,
   "kategorie": "dringend",
   "transport_prozent": 70
  },
  {
   "stufe": "S1 Nicht dringend",
   "rettungsmittel": "KTW>RTW",
   "nfs_erforderlich": false,
   "notarzt": "nein",
   "sondersignal": false,
   "kategorie": "stabil",
   "transport_prozent": 50
  },
  {
   "stufe": "S0 Beratung",
   "rettungsmittel": "",
   "nfs_erforderlich": false,
   "notarzt": "nein",
   "sondersignal": false,
   "kategorie": "stabil",
   "transport_prozent": 0
  }
 ],
 "globale_fragen": {
  "phase_1_einsatzort": [
   {
    "id": "ort_adresse",
    "text": "Wo ist der Notfall? (Ort, Straße, Hausnummer)",
    "typ": "text"
   },
   {
    "id": "ort_zusatz",
    "text": "Genauere Angaben zum Ort (Stiege, Stock, Zufahrt, Merkmale)",
    "typ": "text"
   }
  ],
  "phase_2_rueckruf": [
   {
    "id": "rueckrufnummer",
    "text": "Unter welcher Nummer erreichen wir Sie?",
    "typ": "text"
   }
  ],
  "phase_3_was_ist_passiert": [
   {
    "id": "schilderung",
    "text": "Was ist passiert? (Schilderung in Stichworten)",
    "typ": "text"
   },
   {
    "id": "anrufer",
    "text": "Wer ruft an?",
    "typ": "single",
    "optionen": [
     {
      "wert": "1",
      "label": "Betroffene Person selbst"
     },
     {
      "wert": "2",
      "label": "Jemand bei der Person"
     },
     {
      "wert": "3",
      "label": "Jemand, der nicht bei der Person ist"
     },
     {
      "wert": "einrichtung",
      "label": "Arzt / Pflege / Einrichtung"
     },
     {
      "wert": "polizei",
      "label": "Polizei"
     },
     {
      "wert": "ls",
      "label": "Andere Leitstelle"
     },
     {
      "wert": "system",
      "label": "Automatische Meldung"
     }
    ]
   },
   {
    "id": "kapitel",
    "text": "Hauptbeschwerde wählen",
    "typ": "kapitelwahl"
   }
  ],
  "phase_4_primaerabfrage": [
   {
    "id": "anzahl_patienten",
    "text": "Wie viele Personen brauchen Hilfe?",
    "typ": "single",
    "optionen": [
     {
      "wert": "1",
      "label": "Eine"
     },
     {
      "wert": "n",
      "label": "Mehrere"
     },
     {
      "wert": "unbekannt",
      "label": "Weiß nicht"
     }
    ]
   },
   {
    "id": "alter",
    "text": "Wie alt ist die Person ungefähr?",
    "typ": "zahl",
    "hinweis": "Schätzung reicht."
   },
   {
    "id": "geschlecht",
    "text": "Ist die Person ein Mann oder eine Frau?",
    "typ": "single",
    "optionen": [
     {
      "wert": "m",
      "label": "Mann"
     },
     {
      "wert": "w",
      "label": "Frau"
     },
     {
      "wert": "unbekannt",
      "label": "Weiß nicht / divers"
     }
    ]
   },
   {
    "id": "bw",
    "text": "Ist die Person wach und reagiert sie normal?",
    "typ": "single",
    "optionen": [
     {
      "wert": "ja",
      "label": "Ja, wach und normal"
     },
     {
      "wert": "getruebt",
      "label": "Wach, aber verwirrt oder sehr schläfrig"
     },
     {
      "wert": "nein",
      "label": "Nein, reagiert nicht"
     },
     {
      "wert": "unbekannt",
      "label": "Weiß nicht"
     }
    ]
   },
   {
    "id": "at",
    "text": "Atmet die Person? Wie?",
    "typ": "single",
    "optionen": [
     {
      "wert": "normal",
      "label": "Ja, normal"
     },
     {
      "wert": "abnorm",
      "label": "Ja, aber schwer / mit Atemnot"
     },
     {
      "wert": "agonal",
      "label": "Nur vereinzelte Schnapper"
     },
     {
      "wert": "keine",
      "label": "Nein, atmet nicht"
     },
     {
      "wert": "unbekannt",
      "label": "Weiß nicht"
     }
    ]
   }
  ]
 },
 "kapitel": {
  "01": {
   "kapitel": "01",
   "thema": "atemnot",
   "titel": "Atemnot",
   "stichworte": [
    "Atemnot",
    "kriegt keine Luft",
    "Asthma",
    "schnauft schwer"
   ],
   "primaerabfrage": true,
   "kreislaufstillstand": {
    "code": "01-S5-01"
   },
   "fragen": [
    {
     "id": "spricht",
     "merkmal": "sprachschw",
     "text": "Kann die Person in ganzen Sätzen sprechen?",
     "typ": "single",
     "optionen": [
      {
       "wert": "saetze",
       "label": "Ja, ganze Sätze",
       "merkmal_wert": "nein"
      },
      {
       "wert": "teile",
       "label": "Nur Satzteile / einzelne Wörter",
       "merkmal_wert": "ja"
      },
      {
       "wert": "gar_nicht",
       "label": "Kann gar nicht sprechen"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "farbe",
     "merkmal": "hautfarbe",
     "text": "Sind Lippen oder Gesicht bläulich oder grau?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    }
   ],
   "regeln": [
    {
     "wenn": {
      "q": "bw",
      "in": [
       "nein",
       "getruebt"
      ]
     },
     "code": "01-S4-01"
    },
    {
     "wenn": {
      "any": [
       {
        "q": "spricht",
        "in": [
         "gar_nicht"
        ]
       },
       {
        "q": "farbe",
        "in": [
         "ja"
        ]
       }
      ]
     },
     "code": "01-S4-02"
    },
    {
     "wenn": {
      "q": "alter",
      "lt": 6,
      "unbekannt_ist": false
     },
     "code": "01-S3-02"
    },
    {
     "wenn": {
      "q": "spricht",
      "in": [
       "teile",
       "unbekannt"
      ]
     },
     "code": "01-S3-01"
    },
    {
     "code": "01-S2-01"
    }
   ],
   "suffix": {
    "regeln": [],
    "standard": ""
   }
  },
  "02": {
   "kapitel": "02",
   "thema": "sturz",
   "titel": "Sturz",
   "stichworte": [
    "gestürzt",
    "hingefallen",
    "Leiter",
    "Treppe",
    "liegt am Boden"
   ],
   "primaerabfrage": true,
   "kreislaufstillstand": {
    "code": "02-S5-01"
   },
   "fragen": [
    {
     "id": "hoehe",
     "text": "Aus welcher Höhe ist die Person gefallen?",
     "typ": "single",
     "optionen": [
      {
       "wert": "eben",
       "label": "Auf ebener Erde / aus dem Stand",
       "merkmal_wert": "boden"
      },
      {
       "wert": "niedrig",
       "label": "Bis etwa 3 Meter (Stufen, Sessel, kleine Leiter)",
       "merkmal_wert": "treppe"
      },
      {
       "wert": "hoch",
       "label": "Mehr als 3 Meter",
       "merkmal_wert": "gross"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "blutung",
     "merkmal": "blutung_stark",
     "text": "Blutet es stark, oder ist der Kopf verletzt?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "huefte",
     "text": "Kann die Person ein Bein nicht bewegen, oder ist ein Bein verdreht/verkürzt?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "schmerz",
     "text": "Hat die Person Schmerzen?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "liegezeit",
     "text": "Wie lange liegt die Person schon am Boden?",
     "typ": "single",
     "optionen": [
      {
       "wert": "kurz",
       "label": "Weniger als 1 Stunde"
      },
      {
       "wert": "lang",
       "label": "1 Stunde oder länger"
      },
      {
       "wert": "steht",
       "label": "Liegt nicht mehr"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    }
   ],
   "regeln": [
    {
     "wenn": {
      "q": "bw",
      "in": [
       "nein",
       "getruebt"
      ]
     },
     "code": "02-S4-01"
    },
    {
     "wenn": {
      "q": "hoehe",
      "in": [
       "hoch"
      ]
     },
     "code": "02-S4-02"
    },
    {
     "wenn": {
      "q": "blutung",
      "in": [
       "ja"
      ]
     },
     "code": "02-S3-01"
    },
    {
     "wenn": {
      "q": "huefte",
      "in": [
       "ja"
      ]
     },
     "code": "02-S3-02"
    },
    {
     "wenn": {
      "q": "schmerz",
      "in": [
       "ja",
       "unbekannt"
      ]
     },
     "code": "02-S2-01"
    },
    {
     "code": "02-S1-01"
    }
   ],
   "suffix": {
    "regeln": [
     {
      "wenn": {
       "q": "liegezeit",
       "in": [
        "lang"
       ]
      },
      "suffix": "/L"
     }
    ],
    "standard": ""
   },
   "aufwertung": {
    "4": "02-S4-00"
   },
   "polizei_kennung": {
    "02-S3-01": "02-S3-01/P"
   }
  },
  "03": {
   "kapitel": "03",
   "thema": "brustschmerz",
   "titel": "Brustschmerz",
   "stichworte": [
    "Brustschmerz",
    "Druck auf der Brust",
    "Herz",
    "Engegefühl"
   ],
   "primaerabfrage": true,
   "kreislaufstillstand": {
    "code": "03-S5-01"
   },
   "fragen": [
    {
     "id": "kaltschweiss",
     "text": "Ist die Person blass und kaltschweißig?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "atemnot_bs",
     "text": "Hat die Person zusätzlich Atemnot?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ]
    },
    {
     "id": "husten_bs",
     "text": "Wird der Schmerz nur beim Husten oder tiefen Einatmen stärker, und ist die Person unter 35?",
     "typ": "single",
     "optionen": [
      {
       "wert": "ja",
       "label": "Ja"
      },
      {
       "wert": "nein",
       "label": "Nein"
      },
      {
       "wert": "unbekannt",
       "label": "Weiß nicht"
      }
     ],
     "anzeigen_wenn": {
      "q": "alter",
      "lt": 35,
      "unbekannt_ist": false
     }
    }
   ],
   "regeln": [
    {
     "wenn": {
      "q": "bw",
      "in": [
       "nein",
       "getruebt"
      ]
     },
     "code": "03-S4-01"
    },
    {
     "wenn": {
      "any": [
       {
        "q": "kaltschweiss",
        "in": [
         "ja"
        ]
       },
       {
        "q": "atemnot_bs",
        "in": [
         "ja"
        ]
       },
       {
        "q": "at",
        "in": [
         "abnorm",
         "agonal"
        ]
       }
      ]
     },
     "code": "03-S4-02"
    },
    {
     "wenn": {
      "q": "alter",
      "gte": 35
     },
     "code": "03-S3-01"
    },
    {
     "wenn": {
      "q": "husten_bs",
      "in": [
       "ja"
      ]
     },
     "code": "03-S0-01"
    },
    {
     "code": "03-S2-01"
    }
   ],
   "suffix": {
    "regeln": [],
    "standard": ""
   }
  }
 },
 "codes": {
  "01-S5-01": {
   "name": "Atemnot – Atemstillstand / Kreislaufstillstand",
   "kategorie": "S5 Reanimation",
   "kapitel": "01 - Atemnot"
  },
  "01-S4-01": {
   "name": "Atemnot – bewusstseinsgetrübt",
   "kategorie": "S4 Notarzt",
   "kapitel": "01 - Atemnot"
  },
  "01-S4-02": {
   "name": "Atemnot – kann nicht sprechen, blau/grau",
   "kategorie": "S4 Notarzt",
   "kapitel": "01 - Atemnot"
  },
  "01-S3-01": {
   "name": "Atemnot – deutlich, spricht in Satzteilen",
   "kategorie": "S3 Notfall",
   "kapitel": "01 - Atemnot"
  },
  "01-S3-02": {
   "name": "Atemnot – Kind unter 6 Jahren",
   "kategorie": "S3 Notfall",
   "kapitel": "01 - Atemnot"
  },
  "01-S2-01": {
   "name": "Atemnot – leicht, spricht normal",
   "kategorie": "S2 Dringend",
   "kapitel": "01 - Atemnot"
  },
  "02-S5-01": {
   "name": "Sturz – Kreislaufstillstand",
   "kategorie": "S5 Reanimation",
   "kapitel": "02 - Sturz"
  },
  "02-S4-01": {
   "name": "Sturz – bewusstlos oder bewusstseinsgetrübt",
   "kategorie": "S4 Notarzt",
   "kapitel": "02 - Sturz"
  },
  "02-S4-02": {
   "name": "Sturz – aus großer Höhe (über 3 m)",
   "kategorie": "S4 Notarzt",
   "kapitel": "02 - Sturz"
  },
  "02-S3-01": {
   "name": "Sturz – starke Blutung oder Kopfverletzung",
   "kategorie": "S3 Notfall",
   "kapitel": "02 - Sturz"
  },
  "02-S3-02": {
   "name": "Sturz – vermutlicher Knochenbruch Hüfte/Oberschenkel",
   "kategorie": "S3 Notfall",
   "kapitel": "02 - Sturz"
  },
  "02-S2-01": {
   "name": "Sturz – Schmerzen, sonst stabil",
   "kategorie": "S2 Dringend",
   "kapitel": "02 - Sturz"
  },
  "02-S2-01/L": {
   "name": "Sturz – Schmerzen, liegt über 1 Stunde am Boden",
   "kategorie": "S2 Dringend",
   "kapitel": "02 - Sturz"
  },
  "02-S1-01": {
   "name": "Sturz – nicht verletzt, braucht Hilfe beim Aufstehen",
   "kategorie": "S1 Nicht dringend",
   "kapitel": "02 - Sturz"
  },
  "02-S1-01/L": {
   "name": "Sturz – nicht verletzt, liegt über 1 Stunde am Boden",
   "kategorie": "S2 Dringend",
   "kapitel": "02 - Sturz"
  },
  "02-S4-00": {
   "name": "Sturz – manuell aufgewertet (Notarzt)",
   "kategorie": "S4 Notarzt",
   "kapitel": "02 - Sturz"
  },
  "02-S3-01/P": {
   "name": "Sturz – starke Blutung, Polizei verständigt",
   "kategorie": "S3 Notfall",
   "kapitel": "02 - Sturz"
  },
  "03-S5-01": {
   "name": "Brustschmerz – Kreislaufstillstand",
   "kategorie": "S5 Reanimation",
   "kapitel": "03 - Brustschmerz"
  },
  "03-S4-01": {
   "name": "Brustschmerz – bewusstseinsgetrübt",
   "kategorie": "S4 Notarzt",
   "kapitel": "03 - Brustschmerz"
  },
  "03-S4-02": {
   "name": "Brustschmerz – blass, kaltschweißig oder Atemnot",
   "kategorie": "S4 Notarzt",
   "kapitel": "03 - Brustschmerz"
  },
  "03-S3-01": {
   "name": "Brustschmerz – ab 35 Jahren",
   "kategorie": "S3 Notfall",
   "kapitel": "03 - Brustschmerz"
  },
  "03-S2-01": {
   "name": "Brustschmerz – unter 35 Jahren, sonst unauffällig",
   "kategorie": "S2 Dringend",
   "kapitel": "03 - Brustschmerz"
  },
  "03-S0-01": {
   "name": "Brustschmerz – atemabhängig nach Husten, telefonische Beratung",
   "kategorie": "S0 Beratung",
   "kapitel": "03 - Brustschmerz"
  }
 }
}
`;function at(z={}){const m=z.satz??Xt(),F={codes:structuredClone(m.codes??[])},ne=kn("ktsek"),N=z.name??(ne?ne.replace(/\.json$/i,""):null),G=p("div",{class:"kte"}),w=p("div",{class:"kte-kopf"}),te=p("input",{type:"text",name:"satzname",placeholder:"Name der Datei"});te.value=N??"Meine KT-SEK-Codes";const W=p("label",{class:"fld"});W.append(p("span",{class:"fld-label"},"Name der Datei"),te),w.appendChild(W);const de=p("div",{class:"kte-pruefung"}),ae=p("div",{class:"mh-reiter"}),re=p("div",{class:"kte-inhalt"});G.append(w,de,ae,re);let V="",_=null;const Z=()=>{const d=nr({codes:F.codes},tr());de.innerHTML="";const v=p("div",{class:`kte-status ${d.fehler.length?"fehler":"ok"}`});if(v.textContent=d.fehler.length?`${d.fehler.length} Problem${d.fehler.length===1?"":"e"} – so nur als Entwurf speicherbar`:`Alles vollständig: jede mögliche Kombination hat genau einen Code (${F.codes.length} Codes)`,de.appendChild(v),d.fehler.length||d.hinweise.length){const L=p("ul",{class:"kte-liste"});let R=0;d.fehler.forEach(C=>{const D=p("li",{class:"fehler"},C),ce=C.startsWith("Kein Code für")?d.fehlend[R++]:void 0;if(ce){const A=p("button",{class:"btn small",type:"button"},"Code anlegen");A.addEventListener("click",()=>De(ce)),D.appendChild(A)}L.appendChild(D)});for(const C of d.hinweise)L.appendChild(p("li",{class:"hinweis"},C));de.appendChild(L)}return Se?.setActionEnabled(2,d.fehler.length===0),d},De=(d={})=>{F.codes.unshift({code:"",name:"",kapitel:"",bed:{...d}}),_=0,V="",q()};function we(){const d=p("div",{class:"kte-leiste"}),v=p("input",{type:"search",placeholder:"Codes durchsuchen …",class:"kte-suche"});v.value=V,v.addEventListener("input",()=>{V=v.value,C()});const L=p("button",{class:"btn small primary",type:"button"},"+ Neuer Code");L.addEventListener("click",()=>De()),d.append(v,L);const R=p("div",{class:"kte-codes"});re.append(d,R);const C=()=>{R.innerHTML="";const A=V.trim().toLowerCase();F.codes.forEach((y,O)=>{A&&!`${y.code} ${y.name} ${Fn(y.bed)}`.toLowerCase().includes(A)&&_!==O||R.appendChild(O===_?ce(y):D(y,O))}),R.childElementCount||R.appendChild(p("p",{class:"muted"},"Keine Codes gefunden."))},D=(A,y)=>{const O=p("div",{class:"kte-zeile"});O.innerHTML=`<b class="kte-code">${tn(A.code||"(ohne Namen)")}</b><span class="kte-name">${tn(A.name)}</span><span class="muted small kte-bed">${tn(Fn(A.bed))}</span>`;const ie=p("div",{class:"row-btns"}),H=p("button",{class:"btn small",type:"button",title:"Bearbeiten"},"✎");H.addEventListener("click",()=>{_=y,C()});const Q=p("button",{class:"btn small",type:"button",title:"Kopieren"},"⧉");Q.addEventListener("click",()=>{F.codes.splice(y+1,0,{...structuredClone(A),code:`${A.code}-Kopie`}),_=y+1,Z(),C()});const Y=p("button",{class:"btn small danger-text",type:"button",title:"Löschen"},"✕");return Y.addEventListener("click",()=>{F.codes.splice(y,1),_=null,Z(),C()}),ie.append(H,Q,Y),O.appendChild(ie),O},ce=(A,y)=>{const O=p("div",{class:"kte-form"}),ie=p("div",{class:"form-grid"}),H=(j,U)=>{const ge=p("label",{class:"fld"});ge.append(p("span",{class:"fld-label"},j),U),ie.appendChild(ge)},Q=p("input",{type:"text",name:"code",placeholder:"z. B. KTR-90T3"});Q.value=A.code,Q.addEventListener("input",()=>{A.code=Q.value.trim(),Z()});const Y=p("input",{type:"text",name:"name",placeholder:"Bezeichnung"});Y.value=A.name,Y.addEventListener("input",()=>A.name=Y.value);const he=p("input",{type:"text",name:"kapitel",placeholder:"Gruppe in der Auswahl (optional)"});he.value=A.kapitel??"",he.addEventListener("input",()=>A.kapitel=he.value),H("Code *",Q),H("Bezeichnung",Y),H("Gruppe",he);for(const j of rr){const U=p("select",{name:`bed-${j}`});U.appendChild(p("option",{value:""},j==="fahrt"?"– bitte wählen –":"beliebig"));for(const[ge,Fe]of Object.entries(Cn[j].werte))U.appendChild(p("option",{value:ge},Fe));U.value=A.bed[j]??"",U.addEventListener("change",()=>{U.value?A.bed[j]=U.value:delete A.bed[j],Z()}),H(Cn[j].label+(j==="fahrt"?" *":""),U)}O.appendChild(ie);const ze=p("button",{class:"btn small primary",type:"button"},"Fertig");return ze.addEventListener("click",()=>{_=null,C()}),O.appendChild(ze),O};C()}function q(){ae.innerHTML="",ae.appendChild(p("p",{class:"muted small"},`${F.codes.length} Codes · die Fragen der KT-Hotline sind die eingebauten`)),re.innerHTML="",we(),Z()}const ye=async d=>{const v=Xe(te.value.trim()||"Meine KT-SEK-Codes");if(/^LeitWerk/i.test(v))return Re("Bitte einen eigenen Namen wählen – die eingebauten Codes bleiben unverändert","error"),!1;const L=Z();if(!d&&L.fehler.length)return!1;const R=(await ut("ktsek")).find(D=>D.name.toLowerCase()===v.toLowerCase());if(R&&R.name.toLowerCase()!==(N??"").toLowerCase()&&!await Qt("Datei ersetzen?",`Es gibt schon eine Datei „${R.name}“.`,"Ersetzen"))return!1;const C=d?{entwurf:!0}:{};return await dt(er.kt.codes,`${v}.json`,JSON.stringify({...C,codes:F.codes.filter(D=>D.code||D.name)})),d?Re(`Entwurf „${v}“ gespeichert – ${L.fehler.length} Problem${L.fehler.length===1?"":"e"} offen`):await bn("ktsek",`${v}.json`).then(D=>Re(D)).catch(D=>Re(String(D.message??D),"error")),z.fertig?.(),!0},Se=ot({title:"KT/SEK-Codes bearbeiten",body:G,wide:!0,actions:[{label:"Abbrechen"},{label:"Als Entwurf speichern",onClick:()=>ye(!0)},{label:"Speichern & verwenden",kind:"primary",onClick:()=>ye(!1)}]});Se.root.parentElement?.classList.add("kte-dlg"),q()}const{ok:E,grau:f,gelb:T,blau:ee,rot:Ue}=Ji,M="nur im Programm",I="wird geprüft …",x={},wn={},ct={},pn={},Ve={},ke={};let ue=null;function qi(z,m){if(wn[z]=m,z.startsWith("ak_"))return void ct[z]?.(String(m??""));const F=z.match(/^kp_(.+)$/);F?ue?.regionSchalten(F[1],!!m):z.startsWith("tq_")&&ue?.bald()}const B=z=>z.toLocaleString("de-DE"),oe=(z,m=1)=>z.toFixed(m).replace(".",","),be=(z,m)=>`${Math.min(100,Math.round(z/Math.max(1,m)*100))} %`,Ke=z=>String(z?.message??z),lt=z=>String(z??"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss"),qe=z=>new Promise(m=>setTimeout(m,z));async function Ye(z){return Oi(await z.arrayBuffer())}function Yi(z){const m={};let F=!1,ne=0;const N=()=>{F||z()},G=()=>{ne||F||(ne=window.setTimeout(()=>{ne=0,N()},200))},w=Mn(),te=async()=>{m.dateien=(await dr().catch(()=>[])).filter(e=>e.art!=="alarm"),N()},W=async()=>{w&&(m.ki=await Le().catch(()=>null),N())},de=async()=>{w&&(m.ram=await cr().catch(()=>0),N())},ae=async()=>{w&&(m.piper=await hr().catch(()=>[]),N())},re=async()=>{w&&(m.whisper=(await gr().catch(()=>({modelle:[],ordner:""}))).modelle,N())},V=async()=>{try{await mr().catch(()=>{});const e=await fr("Namen");m.namen=e.filter(n=>/\.(csv|txt)$/i.test(n.datei)).sort((n,t)=>n.datei===fe?-1:t.datei===fe?1:n.datei.localeCompare(t.datei,"de"))}catch{m.namen=[]}N()},_=async()=>{const e=Object.keys(Gn),n=await Promise.all(e.map(t=>ut(t).catch(()=>[])));m.teile=Object.fromEntries(e.map((t,r)=>[t,n[r]])),N()},Z=async()=>{if(w){m.local=await pr().catch(()=>null),m.geo=await kr().catch(()=>null),N();try{m.packs=await br(),m.packsFehler=void 0}catch(e){m.packsFehler=Ke(e),m.packs??=null}N()}},De=async()=>{m.version=await Wn().catch(()=>"?"),m.update=_n(),m.basis=await wr().catch(e=>Ke(e)),N()};let we=0;const q=[],ye=()=>{q.push(b.onChange(()=>{we++,G()})),q.push(ar(()=>G())),q.push(lr(()=>G())),q.push(or(()=>G())),q.push(ur(()=>{m.update=_n(),G()}));const e=()=>G();In.add(e),q.push(()=>In.delete(e))};ue={bald:G,regionSchalten(e,n){w&&ti(e,n).then(()=>dn()).catch(t=>console.warn("Region",t)).finally(()=>void Z())}};const Se=(e,n)=>async()=>{try{const t=await e();return typeof t=="string"?t:void 0}finally{try{await n?.()}catch{}N()}},d=(e,n,t={},r)=>({l:e,...t,act:Se(n,r)}),v=(e,n,t,r)=>({l:e,datei:{accept:n,f:a=>Se(()=>t(a[0]),r)()}});async function L(e,n,t){if(x[e])throw new Error("Läuft schon");x[e]=n,G();try{return await t(r=>{x[e]=r,ue?.bald()})}finally{delete x[e],ue?.bald()}}function R(e){const n=b.settings.funkgruppe??"NÖ-03";return[...Ir.map(t=>e.C(t.id+(t.id===n?" (deine)":""),"fgc_"+t.id,Wr[t.id],t.bezirke,["fgo_"+t.id,!0])),e.B("",[d("Standardfarben",()=>(gn({funkFarben:{},funkGruppen:{}}),"Zurückgesetzt"),{cfm:"Alle Funkgruppen wieder einblenden und die Standardfarben verwenden?"})])]}function C(e){return[...b.settings.status.map((n,t)=>e.C(`${n.nummer} – ${n.name}`,"sf_st"+(t+1),Cr(n.key),Tn(n.key))),e.B("",[d("Farben der Leitstelle verwenden",()=>(gn({statusFarben:{}}),"Zurückgesetzt"),{cfm:"Eigene Statusfarben verwerfen?"})])]}const D={notruf:"te_notruf",kt:"te_kt",anklopfen:"te_anklopfen",funk:"te_funk",funkDringend:"te_funkD",chat:"te_chat",warnung:"te_warn"};function ce(e){return Object.entries(hn).map(([n,t])=>e.TON(t,D[n],Ur[Vr[n].slice(8)]?.name??""))}function A(e){const n=[],t=m.dateien;if(!t)n.push(e.I("Eigene Dateien",I,"",f));else if(!t.length)n.push(e.I("Eigene Dateien","noch keine","Unten hochladen – danach unter „Töne je Ereignis“ auswählbar",f));else{const l=Zn().sounds;for(const s of t){const o=Object.keys(hn).filter(c=>l[c]?.quelle===`datei:${s.id}`).map(c=>`„${hn[c]}“`);n.push(e.IT(s.name,`${oe(s.sek)} s · ${Math.max(1,Math.round(s.bytes/1e3))} KB${o.length?` · für ${o.join(", ")}`:""}`,"","",{btns:[d("▶",()=>(Je("chat",`datei:${s.id}`,70),"▶ läuft")),d("Löschen",async()=>{await qr(s.id);const c={...Zn().sounds};for(const[u,h]of Object.entries(c))h.quelle===`datei:${s.id}`&&delete c[u];return gn({sounds:c}),"Gelöscht"},{cfm:`„${s.name}“ löschen? Ereignisse, die ihn nutzen, bekommen wieder den Standardton.`},te)]}))}}const r=l=>async s=>{const o=await _i(s,l);return mn("Töne",s.name,await s.arrayBuffer()),`„${o.name}“ gespeichert (${oe(o.sek)} s)`},a=".mp3,.wav,audio/mpeg,audio/wav";n.push(e.B("Hochladen",[v("Klingelton …",a,r("klingel"),te),v("Kurzer Ton …",a,r("kurz"),te)],`Klingelton bis ${Un.klingel.maxSek} s, kurzer Ton bis ${Un.kurz.maxSek} s · MP3, WAV`));const i=(t??[]).reduce((l,s)=>l+s.bytes,0);return n.push(e.I("Belegt",t?`${oe(i/1e6,2)} MB`:"…","",f)),n}const y=e=>!!m.ki?.modelle.some(n=>n===e||n.startsWith(e)),O=[{role:"system",content:"Du spielst eine echte Person, die beim Notruf 144 in Niederösterreich anruft: Dein Vater (78) ist im Garten von der Leiter gefallen und blutet am Kopf, er ist wach, aber ganz blass. Du bist aufgeregt. Sag nur, was du ins Telefon sprichst: kurz, umgangssprachlich österreichisch, keine Listen."},{role:"user",content:"Leitstelle: Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?"},{role:"assistant",content:"Gartengasse 4 in Gföhl, bitte schnell!"},{role:"user",content:"Leitstelle: Was ist denn passiert?"}];async function ie(){if(!w)throw new Error("Die lokale KI gibt es nur im Programm");const e=await Le();if(m.ki=e,!e.installiert)throw new Error("Ollama ist nicht installiert");if(!e.laeuft)throw new Error("Ollama läuft nicht – erst starten");const n=$e().modell;if(!y(n))throw new Error(`Modell ${n} ist nicht geladen (Sprachmodelle → Laden)`);const t=performance.now();let r=0;return{antwort:await Ri(O,()=>{r||(r=performance.now())}),s1:((r||performance.now())-t)/1e3,s2:(performance.now()-t)/1e3}}const H=async()=>{if(!un())throw new Error("Noch kein Schlüssel – unter „Einrichten“ einfügen");return`Gemini antwortet: ${await Yn()}`};function Q(e){const n="Läuft auf deinem PC – ohne Internet, ohne Konto";if(!w)return e.B("Lokale KI (Ollama)",[],n,{chip:M,dot:f});if(x.ollama)return e.B("Lokale KI (Ollama)",[],n,{chip:x.ollama,dot:ee});const t=m.ki;return t===void 0?e.B("Lokale KI (Ollama)",[],n,{chip:I,dot:f}):t===null?e.B("Lokale KI (Ollama)",[d("Prüfen",()=>{},{},W)],n,{chip:"Status unbekannt",dot:T}):t.installiert?t.laeuft?e.B("Lokale KI (Ollama)",[d("Beenden",async()=>(await Xr(),"Beendet"),{},W)],n,{chip:"installiert · läuft",dot:E}):e.B("Lokale KI (Ollama)",[d("Starten",async()=>{await Yr();for(let r=0;r<10;r++){if((await Le()).laeuft)return"Läuft";await qe(1e3)}throw new Error("Ollama startet nicht")},{},W)],n,{chip:`installiert${t.version?` (${t.version})`:""} · läuft nicht`,dot:T}):e.B("Lokale KI (Ollama)",[d("Installieren",()=>L("ollama","wird heruntergeladen …",async r=>{const a=await ri(i=>r(i.total?`${i.text||"lädt"} ${be(i.done,i.total)}`:i.text||"läuft …"));for(let i=0;i<20&&(await qe(1500),!(await Le()).laeuft);i++);return a||"Installiert"}),{},W)],n,{chip:"nicht installiert",dot:f})}const Y="https://aistudio.google.com/apikey";function he(e){return[e.B("1. Schlüssel holen",[d("Seite von Google öffnen",async()=>{if(!w)return window.open(Y,"_blank","noopener"),"Im Browser geöffnet";try{return await navigator.clipboard.writeText(Y),"Adresse kopiert – im Browser einfügen: aistudio.google.com/apikey"}catch{return"Im Browser öffnen: aistudio.google.com/apikey"}})],"Mit deinem Google-Konto anmelden, „API-Schlüssel erstellen“, kopieren"),e.F("2. Schlüssel einfügen","gkey","Schlüssel einfügen …",on()?"✓ geprüft – Gemini ist bereit":un()?"Noch nicht geprüft":"",{pw:!0,btns:[d("Prüfen",async()=>{if(ii().schluessel.trim().length<20)throw new Error("Das sieht nicht nach einem Schlüssel aus – bitte ganz kopieren");return`Schlüssel gültig – ${await Yn()}`})]}),e.B("3. Ausprobieren",[d("Testanruf mit Gemini",H)])]}async function ze(e){const n=await Le();if(m.ki=n,!n.laeuft)throw new Error("Ollama läuft nicht – erst unter „Telefon, Funk & KI“ starten");return await L(`ki:${e}`,"Download startet …",t=>ei(e,r=>t(r.total?`wird geladen … ${be(r.done,r.total)}`:r.text||"wird geladen …"))),`${e} geladen`}function j(e){const n=[];if(!w)return n.push(e.I("Dieser Rechner",M,"Die lokale KI gibt es nur im installierten Programm",f)),n;const t=m.ram??0,r=t?Jn(t):null;n.push(e.I("Dieser Rechner",m.ram===void 0?I:t?`${t} GB Arbeitsspeicher${r?` · empfohlen: ${Me[r]}`:""}`:"Arbeitsspeicher unbekannt","Größere Modelle sprechen natürlicher, brauchen aber mehr Speicher und antworten langsamer",ee));const a=m.ki;a&&!a.laeuft&&n.push(e.I("Ollama",a.installiert?"läuft nicht":"nicht installiert","Laden und Löschen geht nur, wenn Ollama läuft (Telefon, Funk & KI)",T));const i=$e().modell,l=(s,o,c,u)=>{const h=y(s),g=i===s,k=x[`ki:${s}`],S=k??(g&&h?"aktiv":g?"gewählt · nicht geladen":h?"geladen":t&&u>t?"zu groß":""),P=k?ee:g&&h?E:g?T:h?f:S?T:"",$=[];if(a===void 0){n.push(e.IT(o,c,I,f));return}if(!k){if(h&&!g&&$.push(d("Verwenden",()=>(cn({modell:s}),"Wird verwendet"),{},W)),!h){const K=t>0&&u>t;$.push(d(K?"Trotzdem laden":"Laden",()=>ze(s),K?{cfm:`${s} braucht etwa ${u} GB, dieser Rechner hat ${t} GB. Es kann sein, dass Ollama sehr langsam wird oder das Modell gar nicht lädt. Kaputt geht nichts – du kannst es wieder löschen. Trotzdem laden?`}:{},W)),g||$.push(d("Verwenden",()=>(cn({modell:s}),"Gewählt – noch laden"),{},W))}h&&$.push(d("Löschen",async()=>(await Zr(s),"Gelöscht"),{cfm:`${s} löschen?${g?" Es ist gerade aktiv – danach antwortet die KI einfacher.":""} Du kannst es jederzeit wieder laden.`},W))}n.push(e.IT(o,c,S,P,{btns:$}))};for(const s of Ge)l(s.name,`${Me[s.stufe]} · ${s.name}`,`${oe(s.gb)} GB · ab ${s.ram} GB Arbeitsspeicher · ${s.info}${s.stufe===r?" · empfohlen":""}`,s.ram);for(const s of a?.modelle??[])Ge.some(o=>s===o.name||s.startsWith(o.name))||l(s,`Eigenes · ${s}`,"aus der Ollama-Bibliothek",0);return i&&!Ge.some(s=>s.name===i)&&!(a?.modelle??[]).some(s=>s===i||s.startsWith(i))&&l(i,`Eigenes · ${i}`,"aus der Ollama-Bibliothek",0),n.push(e.F("Anderes Modell","omod","z. B. llama3.1:8b","Name aus der Ollama-Bibliothek – wird geladen und verwendet",{btns:[d("Laden",async()=>{const s=String(wn.omod??"").trim();if(!s)throw new Error("Bitte einen Modellnamen eingeben");return await ze(s),cn({modell:s}),`${s} geladen und verwendet`},{},W)]})),n}function U(e){if(!w)return[e.I("Stimmen (Piper)",M,"Piper-Stimmen gibt es nur im installierten Programm – im Browser liest der Computer vor",f)];const n=m.piper;return Lr.map(t=>{const r=t.label.match(/^(.*?)\s*\((.*)\)$/),a=r?r[1]:t.label,i=r?r[2]:t.g==="w"?"Frau":"Mann",l=x[`piper:${t.name}`],s=!!n?.includes(t.name),o=[];return n&&!l&&(s?(o.push(d("▶",()=>(Ze(t.g,t.name),"▶ Probe"))),o.push(d("Löschen",async()=>(await si(t.name),"Gelöscht"),{cfm:`Stimme „${a}“ löschen?`},ae))):o.push(d("Laden",async()=>(await L(`piper:${t.name}`,"startet …",c=>ai(t.name,(u,h,g)=>c(g?"wird entpackt …":h?`wird geladen … ${be(u,h)}`:`${Math.round(u/1e6)} MB`))),J().stimmeArt!=="piper"&&je({stimmeArt:"piper"}),`Stimme „${a}“ ist bereit`),{},ae))),e.IT(a,`${i} · ${t.mb} MB`,l??(n===void 0?I:s?"geladen":""),l?ee:s?E:"",{btns:o})})}function ge(e){if(!w)return[e.I("Erkennung (Whisper)",M,"Die Spracherkennung auf dem Rechner gibt es nur im installierten Programm",f)];const n=m.whisper,t=J().modell;return Pe.map(r=>{const a=r.label.split(/\s+–\s+/),i=a[0],l=a.slice(1).join(" – "),s=x[`wh:${r.name}`],o=!!n?.includes(r.name),c=o&&t===r.name,u=[];n&&!s&&(o&&!c&&u.push(d("Verwenden",()=>(je({modell:r.name}),"Wird verwendet"))),o||u.push(d("Laden",async()=>(await L(`wh:${r.name}`,"startet …",g=>Xn(r.name,(k,S)=>g(S?`wird geladen … ${be(k,S)}`:`${Math.round(k/1e6)} MB`))),je({modell:r.name}),`„${i}“ ist bereit und wird verwendet`),{},re)),o&&u.push(d("Löschen",async()=>(await li(r.name),"Gelöscht"),{cfm:`Modell „${i}“ löschen?${c?" Es wird gerade verwendet.":""}`},re)));const h=r.mb>=1e3?`${oe(r.mb/1e3)} GB`:`${r.mb} MB`;return e.IT(i,`${h}${l?` · ${l}`:""}`,s??(n===void 0?I:c?"aktiv":o?"geladen":""),s?ee:c?E:o?f:"",{btns:u})})}const Fe=e=>{const n=Math.round(Math.max(0,Math.min(1,e))*10);return`${"▮".repeat(n)}${"▯".repeat(10-n)}`};async function Ce(e){const n=`pegel:${e}`;return L(n,"Jetzt sprechen …",async t=>{const r=await it(4,{welches:e,pegel:a=>t(`${Fe(a)}  sprich jetzt …`)});if(!r.startsWith("⚠"))return e==="telefon"&&Ne({mikro:J().mikro}),r;throw new Error(r.replace(/^⚠\s*/,""))})}const Ie=(e,n)=>{const t=x[`pegel:${n}`];return t?[e.I("Pegel",t,"Die Balken sollen beim Sprechen deutlich ausschlagen",ee)]:[]},Sn=()=>(Je("notruf",void 0,70),setTimeout(()=>Ze("w"),1800),"▶ Klingeln, dann eine Stimme – hörst du beides?"),ht=()=>{if(!J().funkVorlesen)throw new Error("„Funk vorlesen“ ist aus (Telefon, Funk & KI)");return xi("Test","Hier 75 1, Test, kommen.",1),"▶ Funkspruch – kommt er aus dem richtigen Gerät?"},gt=()=>new Promise((e,n)=>{const t=J(),r={[t.taste]:"Telefon",[t.funkTaste]:"Funk"},a=()=>{window.removeEventListener("keydown",l,!0),window.removeEventListener("mousedown",s,!0),clearTimeout(o)},i=c=>r[c]?(a(),Ne({tasten:!0}),e(`✓ ${r[c]}-Sprechtaste (${fn(c)}) erkannt`),!0):!1,l=c=>{i(c.code)&&c.preventDefault()},s=c=>void i(`Mouse${c.button}`),o=window.setTimeout(()=>{a(),n(new Error(`Keine Sprechtaste gedrückt – Telefon: ${fn(t.taste)}, Funk: ${fn(t.funkTaste)}`))},8e3);window.addEventListener("keydown",l,!0),window.addEventListener("mousedown",s,!0)});async function mt(){return L("probeanruf","Es klingelt …",async e=>{if(Je("notruf",void 0,70),await qe(2500),e("Der Anrufer spricht …"),Ze("w"),await qe(5500),!J().eingabe)return Ne({probe:!0}),"Gehört? Die Spracheingabe ist aus – im Spiel tippst du deine Fragen";e("Jetzt antworten: 4 Sekunden sprechen, z. B. „Wo genau ist der Notfallort?“");const n=await it(4,{welches:"telefon",pegel:t=>e(`${Fe(t)}  sprich jetzt …`)});if(n.startsWith("⚠"))throw new Error(n.replace(/^⚠\s*/,""));return Ne({probe:!0,mikro:J().mikro}),`${n} – so kommt es im Spiel an`})}const me=(e,n="offen")=>e===null?{chip:"nicht nötig",dot:f}:e?{chip:"✓ erledigt",dot:E}:{chip:n,dot:T},ft=()=>Be()==="gemini"?on():!$e().aktiv||!w?null:!!m.ki?.laeuft&&y($e().modell),pt=()=>!J().eingabe||!w?null:!!m.whisper?.includes(J().modell);function kt(e){const n=J(),t=Kr(),r=pt(),a=n.eingabe?Dr():null,i=n.eingabe?yr():null,l=ft(),s=Fr(),o=[t,r,a,i,l,s],c=o.filter(h=>h!==!1).length,u=[e.I("So weit bist du",`${c} von ${o.length} Schritten`,"Geh die Schritte von oben nach unten durch. Dauert etwa 5 Minuten. Alles lässt sich später ändern.",c===o.length?E:T),e.H("Schritt 1 · Hören"),e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten: Du hörst die Anrufer gut, und sie hören sich nicht selbst"),e.L("Kopfhörer bzw. Lautsprecher","sdev",["Wie das System"],"Wie das System","Hier kommen die Anrufer, der Funk und die Töne heraus"),e.B("Probeton",[d("▶ Abspielen",Sn),d("Ich habe beides gehört",()=>(Ne({hoeren:J().geraetStimmen}),"✓ Gemerkt"))],"Zuerst klingelt es, dann spricht eine Stimme. Nichts gehört? Oben ein anderes Gerät wählen und noch einmal",me(t,"noch nicht gehört")),e.H("Schritt 2 · Sprechen statt tippen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Du sprichst mit Anrufern und Fahrzeugen. Aus: Du tippst alles")];if(n.eingabe){const h=Pe.find(S=>/ausgewogen/i.test(S.label))??Pe[0],g=x[`wh:${h.name}`],k=w&&r===!1&&!g?[d(`Laden (${h.mb} MB)`,async()=>(await L(`wh:${h.name}`,"startet …",S=>Xn(h.name,(P,$)=>S($?`wird geladen … ${be(P,$)}`:`${Math.round(P/1e6)} MB`))),je({modell:h.name}),"Spracherkennung ist bereit"),{},re)]:[];k.push({l:"Andere Größe …",sub:"whisper"}),u.push(e.B("Spracherkennung",k,"Damit LeitWerk versteht, was du sagst. Läuft nur auf deinem PC, ohne Internet",g?{chip:g,dot:ee}:r===null?{chip:M,dot:f}:me(r,"noch nicht geladen"))),u.push(e.H("Schritt 3 · Mikrofon")),Pn()==="getrennt"?u.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")):u.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System","Beim Headset: das Mikrofon des Headsets")),u.push(e.B("Mikrofon testen",[d("Testen – 4 Sekunden sprechen",()=>Ce("telefon"))],"Klicken und z. B. sagen: „Notruf 144, wo genau ist der Notfallort?“ – danach steht da, was verstanden wurde",me(a,"noch nicht getestet"))),u.push(...Ie(e,"telefon")),u.push(e.H("Schritt 4 · Sprechtasten")),u.push(e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer")),u.push(e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Solange du sie hältst, sendest du im Funk")),u.push(e.B("Ausprobieren",[d("Jetzt eine Sprechtaste drücken",gt)],"Klicken, dann innerhalb von 8 Sekunden eine der beiden Tasten drücken",me(i,"noch nicht probiert")))}else u.push(e.I("Mikrofon und Sprechtasten","nicht nötig","Die Spracheingabe ist aus – du tippst deine Fragen und Funksprüche",f));return u.push(e.H("Schritt 5 · Wer spielt die Anrufer?")),u.push(e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet und einen kostenlosen Schlüssel. Lokal: läuft auf deinem PC, braucht einen kräftigen Rechner")),u.push(e.B("Einrichten",Be()==="gemini"?[{l:"Gemini-Schlüssel …",sub:"gemini"}]:[{l:"Lokale KI …",sub:"modelle"}],Be()==="gemini"?"Schlüssel holen und einfügen – Schritt für Schritt erklärt":"Ein Sprachmodell laden – LeitWerk schlägt die passende Größe für deinen PC vor",me(l,"noch nicht bereit"))),u.push(e.H("Schritt 6 · Probeanruf")),u.push(e.B("Probeanruf",[d("Starten",mt)],n.eingabe?"Es klingelt, ein Anrufer spricht, dann antwortest du – so wie im Spiel":"Es klingelt und ein Anrufer spricht – so wie im Spiel",x.probeanruf?{chip:x.probeanruf,dot:ee}:me(s,"noch nicht gemacht"))),u.push(e.B("Mehr einstellen",[{l:"Kopfhörer & Mikrofon",go:["platz","audio"]},{l:"Telefon, Funk & KI",go:["platz","gespraech"]}],"Lautstärken, Funk, Stimmen und alles Weitere")),u}function bt(e){const n=Pn(),t=n==="getrennt",r=[e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten. Bei Lautsprechern nicht „Freisprechen“ verwenden – sonst hört sich der Anrufer selbst"),e.H("Hören")];return w||r.push(e.I("Geräte wählen",M,"Im Browser kommt alles aus dem Gerät, das am Computer eingestellt ist",f)),t?(r.push(e.L("Telefon: Anrufer","sdev",["Wie das System"],"Wie das System","Hier hörst du die Anrufer")),r.push(e.B("",[d("▶ Testen",()=>(Ze("w"),"▶ Stimme"))])),r.push(e.L("Funk: Fahrzeuge","fdev",["Wie am Telefon"],"Wie am Telefon","Hier hörst du den Funk")),r.push(e.B("",[d("▶ Testen",ht)])),r.push(e.L("Töne (Klingeln, Funk-Piep)","tdev",["Wie das System"],"Wie das System","Z. B. Klingeln über die Lautsprecher, damit du es auch ohne Headset hörst")),r.push(e.B("",[d("▶ Testen",()=>(Je("notruf",void 0,70),"▶ Klingeln"))])),r.push(e.T("Telefon links, Funk rechts","stereo",!1,"Im Headset: Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))):(r.push(e.L(n==="headset"?"Headset":"Lautsprecher","sdev",["Wie das System"],"Wie das System","Anrufer, Funk und Töne kommen alle hier heraus")),r.push(e.B("Probeton",[d("▶ Abspielen",Sn)],"Zuerst klingelt es, dann spricht eine Stimme")),n==="headset"&&r.push(e.T("Telefon links, Funk rechts","stereo",!1,"Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))),r.push(e.H("Sprechen")),t?(r.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")),r.push(e.B("",[d("Testen – 4 Sekunden sprechen",()=>Ce("telefon"))])),r.push(...Ie(e,"telefon")),r.push(e.L("Mikrofon für den Funk","micFunk",["Wie am Telefon"],"Wie am Telefon")),r.push(e.B("",[d("Testen – 4 Sekunden sprechen",()=>Ce("funk"))])),r.push(...Ie(e,"funk"))):(r.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System",n==="headset"?"Das Mikrofon des Headsets":"Am besten ein Mikrofon nahe am Mund")),r.push(e.B("Mikrofon testen",[d("Testen – 4 Sekunden sprechen",()=>Ce("telefon"))],"Klicken und sprechen – danach steht da, was verstanden wurde")),r.push(...Ie(e,"telefon"))),r.push(e.H("Lautstärken")),r.push(e.R("Anrufer am Telefon","slaut",0,100,5,85,a=>`${a} %`)),r.push(e.R("Fahrzeuge im Funk","sfLautKi",0,150,5,100,a=>`${a} %`,"Fahrzeuge, die der Computer spricht")),r.push(e.R("Mitspieler im Funk","sfLaut",0,150,5,90,a=>`${a} %`,"Stimmen echter Spieler (Disponenten, Piloten)")),r.push(e.R("Andere Funkgruppen","fgLaut",0,100,5,60,a=>`${a} %`,"Gruppen, die du nur mithörst – dringende Rufe kommen immer voll")),r.push(e.L("Funk, während du telefonierst","fTel",["Normal","Leiser","Stumm"],"Leiser","Dringende Rufe bleiben hörbar")),r.push(e.R("Töne","tlaut",0,100,5,80,a=>`${a} %`,"Klingeln, Funk-Piep, Chat")),r.push(e.R("Deine Stimme im Funk","sfSende",0,200,5,100,a=>`${a} %`,"Wie laut dich die Mitspieler hören")),r.push(e.H("Tipps")),r.push(e.I("Bluetooth-Headset","","Viele Bluetooth-Headsets klingen schlecht, sobald das Mikrofon an ist. Ein Headset mit Kabel oder USB ist besser",f)),r.push(e.I("Nichts zu hören?","","Lautstärke am Computer prüfen und oben das richtige Gerät wählen. Neu angesteckte Geräte erscheinen nach dem Neustart von LeitWerk",f)),r}function wt(e){const n=J(),t=on(),r=un(),a=$e().modell,i=Ge.find(h=>h.name===a),l=m.ram?Jn(m.ram):null,s=`${i?`${Me[i.stufe]}: `:""}${a}${m.ram?` · dein PC: ${m.ram} GB Arbeitsspeicher${l?`, passend: ${Me[l]}`:""}`:""}`,o=w?m.ki===void 0?{chip:a,dot:f}:y(a)?{chip:"bereit",dot:E}:{chip:"noch nicht geladen",dot:T}:{chip:M,dot:f},c=m.piper?.length??0,u=Pe.find(h=>h.name===n.modell);return[e.H("Telefon"),e.T("Ich nehme Notrufe an","notrufe",!0,"Aus: Bei dir klingelt kein Notruf (z. B. wenn du nur den Funk machst)"),e.T("Ich nehme die KT-Hotline an","kthot",!0,"Bestellungen von Krankentransporten"),e.T("Ich nehme Überstellungen an","ueberst",!0,"Anrufe von Krankenhäusern, die einen Patienten verlegen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Aus: Du tippst deine Fragen"),e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer"),e.T("Erkannten Text gleich abschicken","autosend",!0,"Aus: Du kannst den Text vor dem Abschicken noch ändern"),e.T("Freisprechen (ohne Sprechtaste)","freispr",!1,"Der Anrufer hört dich, sobald du sprichst – nur mit Headset, sonst hört er sich selbst"),e.T("Anrufer vorlesen","vorl",!0,"Aus: Du liest nur mit, was der Anrufer sagt"),e.T("Telefonklang","klang",!0,"Der Anrufer klingt wie am Telefon – über Handy (manchmal mit Aussetzern) oder Festnetz. Nur mit Gemini"),e.S("Hintergrundgeräusche","hgr",["Aus","Dezent","Realistisch"],"Dezent","Was man beim Anrufer hört: Straße, Wohnung, Wind, Stöhnen, Husten, Hund … – passend zum Notfall. Nur mit Gemini"),e.T("Knopf „Gespräch exportieren“","gexp",!1,"Speichert ein Gespräch als Datei – zum Melden von Fehlern"),e.H("Funk"),e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Spricht in die Gruppe, die am Funkgerät gewählt ist"),e.K("Eigene Funktaste: normale Gruppe","kFunkN","–","Nur wenn du für jede Gruppe eine eigene Taste willst"),e.K("Eigene Funktaste: RD-NOE-09","kF09","–","Gruppe für Großeinsätze"),e.K("Eigene Funktaste: RD-NOE-10","kF10","–","Zweite Gruppe für Großeinsätze"),e.T("Funk vorlesen","fvorl",!0,"Aus: Du liest die Funksprüche nur mit"),e.T("Funk-Klang","fklang",!0,"Stimmen klingen blechern wie im echten Funk"),e.T("Echte Disponenten hören","echteD",!0,"Nur im Mehrspieler"),e.T("Echte Piloten hören","echteP",!0,"Nur im Mehrspieler"),e.T("Funkmeldungen manchmal unvollständig","unvoll",!0,"Wie im echten Leben: Manchmal fehlt etwas, dann fragst du nach"),e.T("Funk-Aufnahmen an Fehlerberichte anhängen","sfAufn",!1,"Die letzten 10 eigenen Funksprüche – hilft, die Spracherkennung zu verbessern"),e.H("KI – wer spricht Anrufer und Fahrzeuge?"),e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet. Lokal: läuft auf deinem PC. Fällt Gemini aus, springt die lokale KI ein"),e.B("Gemini",[{l:"Einrichten …",sub:"gemini"},d("Testen",H)],"Kostenloser Schlüssel von Google – bleibt nur auf deinem PC",t?{chip:"bereit",dot:E}:r?{chip:"Schlüssel nicht geprüft",dot:T}:{chip:"nicht eingerichtet",dot:f}),e.T("Gemini versteht den Funk","gfunk",!1,"Test: kennt alle Fahrzeuge, schreibt Rufnamen richtig"),e.T("Fahrzeuge sprechen mit Gemini","gfzg",!1,"Jedes Fahrzeug mit eigener Stimme (immer an, wenn Gemini die Anrufer spielt)"),Q(e),e.B("Lokale KI: Sprachmodell",[{l:"Wählen …",sub:"modelle"}],s,o),e.T("Lokale KI verwenden","lokal",!0,"Aus: Die Anrufer antworten mit vorbereiteten Sätzen"),e.T("Lokale KI beim Beenden schließen","olbeend",!0),e.T("Schnelles Gespräch (Test)","schnell",!1,"Anrufer fängt früher zu sprechen an"),e.B("Ausprobieren",[d("Testanruf",async()=>Be()==="gemini"&&r?H():`Anrufer: „${(await ie()).antwort}“`),d("Wie schnell?",async()=>{if(Be()==="gemini"&&r)return H();const{s1:h,s2:g}=await ie();return`${g<=5?"Flüssig – passt gut":g<=10?"Brauchbar":g<=18?"Eher langsam – ein kleineres Modell wäre flüssiger":"Zu langsam – bitte ein kleineres Modell"}: erste Wörter nach ${oe(h)} s, fertig nach ${oe(g)} s`},{},W)],"Ein kurzes Probegespräch ohne Spiel (das erste dauert länger)"),e.H("Stimmen und Spracherkennung"),e.B("Stimmen",[{l:"Wählen …",sub:"piper"}],"Je mehr Stimmen, desto abwechslungsreicher klingen Anrufer und Fahrzeuge (Piper, läuft auf deinem PC)",w?m.piper===void 0?{chip:I,dot:f}:c?{chip:`${c} geladen`,dot:E}:{chip:"Computerstimme",dot:T}:{chip:M,dot:f}),e.R("Sprechtempo","tempo",70,140,5,100,h=>`${h} %`),e.B("Spracherkennung",[{l:"Wählen …",sub:"whisper"}],"Versteht, was du sagst (Whisper, läuft auf deinem PC)",w?m.whisper===void 0?{chip:I,dot:f}:m.whisper.includes(n.modell)?{chip:u?u.label.split(/\s+–\s+/)[0]:"bereit",dot:E}:{chip:"noch nicht geladen",dot:T}:{chip:M,dot:f}),e.B("Alles in Ruhe einrichten",[{l:"Zum Einrichten",go:["platz","einrichten"]}],"Schritt für Schritt mit Probeanruf")]}let Ae=null;function St(e){const n=$r(),t=(s,o)=>[s,o(n.heute),o(n.woche),o(n.gesamt)],r=s=>o=>ni(o[s]),a=s=>o=>String(o[s]),i=[e.H("Spielzeit"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("In LeitWerk (mit Menüs)",r("ges")),t("Disponiert",r("dispo")),t("Als Pilot",r("pilot")),t("davon geflogen",r("flug"))]),e.H("Selbst disponiert"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Notfälle",a("nf")),t("Krankentransporte (KT)",a("kt")),t("Überstellungen (SEK)",a("sek")),t("Anrufe angenommen",a("anrufe"))])];(n.gesamt.pilot>0||n.gesamt.pEins+n.gesamt.pUeb>0)&&i.push(e.H("Als Pilot"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Einsätze geflogen",a("pEins")),t("Überstellungen geflogen",a("pUeb"))]));const l=n.monate.filter(s=>s.std>0);return l.length&&i.push(e.H("Stunden je Monat"),e.TAB(["Monat","Stunden"],l.map(s=>[new Date(`${s.monat}-01T12:00:00`).toLocaleDateString("de-AT",{month:"long",year:"numeric"}),s.std.toLocaleString("de-AT",{maximumFractionDigits:1})]))),i.push(e.I("Gezählt","nur auf diesem Rechner",`Seit dem Update auf 1.0.2-beta · ${n.gesamt.tage} Spieltag${n.gesamt.tage===1?"":"e"}. Nach 10 Minuten ohne Maus und Tastatur zählt die Zeit nicht weiter (als Pilot zählt sie, solange der Flugsimulator verbunden ist).`,f),e.H("Anonyme Statistik an LeitWerk"),e.T("Anonyme Spielstatistik senden","statistikSenden",!0,"Hilft zu sehen, wie viel gespielt wird. Nur Zahlen, Version und Windows/Mac – keine Namen, Orte, Gespräche oder Spielstände. Die Kennung ist zufällig und wechselt jeden Monat."),e.B("Was wird gesendet?",[d("Zeigen",async()=>{const s=Qn()??oi(await Wn().catch(()=>"?")),o=document.createElement("pre");return o.style.cssText="white-space: pre-wrap; font-size: 13px; margin: 0; max-height: 60vh; overflow: auto;",o.textContent=`${Qn()?"Zuletzt gesendet:":"So sieht die Nachricht für heute aus (noch nicht gesendet):"}

${JSON.stringify(s,null,2)}`,ot({title:"Anonyme Spielstatistik",body:o,actions:[{label:"Schließen",kind:"primary"}]}),""})],"Genau diese Daten – einmal pro Stunde die Summen des Tages")),i}function zt(e){if(!Ae||Date.now()-Ae.um>5e3){const a=Ae?.ok;Br().then(i=>{Ae={ok:i,um:Date.now()},i!==a&&z()})}const n=Nr(),t=Ae?.ok,r=[e.H("Discord"),e.T("In Discord zeigen, dass ich LeitWerk spiele","discord",!0,"Freunde sehen „Spielt LeitWerk“ in deinem Profil und in der Mitgliederliste"),e.T("Details zeigen","discordDetails",!0,"Rolle, Funkgruppe, offene Einsätze und Spieltyp – nie Adressen, Namen oder Codes")];return n?t===void 0?r.push(e.I("Verbindung",I,"",f)):t?r.push(e.I("Verbindung","verbunden","Discord zeigt jetzt „Spielt LeitWerk“",E)):r.push(e.I("Verbindung","Discord läuft nicht",Mn()?"Discord (Programm, nicht im Browser) auf diesem Rechner starten – LeitWerk verbindet sich dann von selbst (spätestens nach 30 Sekunden)":"Nur im installierten Programm",T)):r.push(e.I("Verbindung","aus","Eingeschaltet erscheint es nach wenigen Sekunden",f)),r.push(e.I("Tipp","","Ganz ausschalten geht auch in Discord: Einstellungen › Aktivitätsprivatsphäre",f)),r}function At(e){return[e.T("Klingelton bei Anrufen","klingel",!0),e.T("Funk-Piep, wenn ein Fahrzeug ruft","fpiep",!0),e.R("Lautstärke der Töne","tlaut",0,100,5,80,n=>`${n} %`),e.H("Welcher Ton wann?"),...ce(e),e.H("Eigene Tondateien"),...A(e)]}function Et(e){const n=[],t=Tr();t.length||n.push(e.I("Gespeicherte Anordnungen","noch keine","Eigene Anordnungen speicherst du im Spiel unter „Anordnung“ – oder lädst sie unten aus einer Datei",f));for(const r of t)n.push(e.IT(r.name,r.fenster.length?`Hauptfenster + ${r.fenster.length} weitere${r.fenster.length>1?"":"s"} Fenster`:"Hauptfenster","","",{btns:[d("Übernehmen",async()=>ui()?(await di(r),"Übernommen"):(localStorage.setItem(ci,JSON.stringify(r.haupt)),r.fenster.length?"Gilt beim nächsten Spielstart (ohne Nebenfenster)":"Gilt beim nächsten Spielstart")),d("Als Datei …",async()=>await pe(`leitwerk-anordnung-${r.name}.json`,JSON.stringify(r,null,1),{name:"Anordnung",extensions:["json"]})?"Gespeichert":"Abgebrochen"),d("Löschen",()=>(vr(r.name),"Gelöscht"),{cfm:`„${r.name}“ löschen?`})]}));return n.push(e.B("Aus Datei",[v("Anordnung laden …",".json,application/json",async r=>{const a=await Ye(r),i=hi(a);return mn("Anordnungen",Xe(r.name,"json"),a),`„${i.name}“ übernommen`})],"Zum Beispiel von einem Freund")),n}const Qe=e=>e.name?.trim()||e.id;function Tt(e){const n=an(!0).slice().sort((l,s)=>Qe(l).localeCompare(Qe(s),"de")),t=n.filter(l=>!ln(l.id)),r=l=>{const s=new Set(l.varianten.map(o=>jr(o)));return s.size===1&&s.has("NA")?"ja":s.has("NA")?"teils":[...s].sort((o,c)=>He(c)-He(o))[0]==="RS"?"nein":`bis ${[...s].sort((o,c)=>He(c)-He(o))[0]}`},a=l=>`${ln(l.id)?jn(l.id)?"eingebaut, geändert":"eingebaut":"eigener"}${Jr(l.id)?"":" · aus"}`,i=n.map(l=>l.id);return[e.TAB(["Fall","Art","Notarzt","Herkunft"],n.map(l=>[Qe(l),l.spezial?"besonderer Anruf":"Notfall",r(l),a(l)]),{suche:"Fälle durchsuchen …",neu:"Neuer Fall",anzahl:`${B(n.length)} Fälle · ${B(t.length)} eigene`,edit:!0,ding:"Fall",oeffnen:l=>Er(i[l]),neuZiel:"neuerFall",hint:"Stift öffnet den Fall-Editor (Telefonat, Abfrage, Ausgänge, Krankenhaus)"}),e.B("Prüfen",[d("Alle Fälle prüfen",()=>{const l=an(!0),s=gi(b.schema,l);if(!s.length)return`Alle ${B(l.length)} in Ordnung`;const o=new Set(s.map(u=>u.fall)),c=s[0];throw new Error(`${s.length} Problem${s.length===1?"":"e"} in ${o.size} Fäll${o.size===1?"":"en"} – z. B. ${c.fall}${c.variante?` (${c.variante})`:""}: ${c.fehler}`)})],"Telefonat, Verlauf, Krankenhaus stimmig?"),e.B("Import & Export",[v("Importieren …",".json,application/json",async l=>{const s=await Ye(l),o=mi(s,!1);if(!o.neu&&!o.ersetzt)throw new Error(o.fehler[0]??"Keine Fälle in der Datei");return mn("Fälle",Xe(l.name,"json"),s),`${o.neu} neu, ${o.ersetzt} ersetzt${o.fehler.length?`, ${o.fehler.length} übersprungen (${o.fehler[0]})`:""}`}),d("Exportieren …",async()=>{const l=an(!0),s=l.filter(u=>!ln(u.id)||jn(u.id)),o=(s.length?s:l).map(u=>u.id);return await pe(`leitwerk-faelle-${new Date().toISOString().slice(0,10)}.json`,fi(o),{name:"Fallpaket",extensions:["json"]})?`${o.length} ${s.length?"eigene/geänderte ":""}Fälle exportiert`:"Abgebrochen"})],"Fallpakete (JSON) – exportiert werden die eigenen und geänderten Fälle")]}function vt(){const e=b.settings.stufen.map(n=>({...n}));for(const n of Mr())e.some(t=>t.stufe===n)||e.push(Gr(n)??Hr(n));return e}const Lt=Object.keys(ve).map(e=>ve[e]),$t=Hn.map(e=>sn[e]);function zn(e){const n=structuredClone(b.settings);e(n),b.setSettings(n),Pi.call("neuPlanen").catch(()=>{})}function Bt(e){const n=vt(),t=a=>[a.stufe,a.rettungsmittel||"– (Weitergabe)",a.nfsErforderlich?"ja":"nein",ve[a.notarzt]??a.notarzt,a.sondersignal?"ja":"nein",sn[a.kategorie]??a.kategorie,`${a.transportProzent} %`],r=[e.T("Rendezvous RTW – NEF","rdv",!0,"NEF mehr als 15 min entfernt: RTW fährt los und trifft das NEF unterwegs"),e.N("Toleranz für besser passende Rettungsmittel","tol",5,"min"),e.H("Stufen-Zuordnung")];return ke.alarmierung&&r.push(e.I("Nicht gespeichert",ke.alarmierung,"",Ue)),r.push(e.TAB(["Stufe","Rettungsmittel","NFS","Notarzt","Signal","Kategorie","Transport"],n.map(t),{edit:!0,neu:"Neue Stufe",ding:"Stufe",typen:["text","text","tog",["sel",Lt],"tog",["sel",$t],"num"],hint:"„>“ trennt die Ränge, „/“ heißt gleichwertig. Ein schlechter passendes Rettungsmittel kommt nur, wenn das bessere mehr als die Toleranz länger braucht.",speichern:(a,i)=>We("alarmierung",()=>{const l=a>=0?n[a]:void 0,s=(i[0]??"").trim();if(!s)throw new Error("Bitte einen Namen für die Stufe eingeben");if(n.some(u=>u.stufe===s&&u!==l))throw new Error(`Die Stufe „${s}“ gibt es schon`);const o=(i[1]??"").trim(),c={stufe:s,rettungsmittel:/^–|weitergabe/i.test(o)||!o?"":o.toUpperCase().replace(/\s+/g,""),nfsErforderlich:i[2]==="ja",notarzt:Object.keys(ve).find(u=>ve[u]===i[3])??l?.notarzt??"nein",sondersignal:i[4]==="ja",kategorie:Hn.find(u=>sn[u]===i[5])??l?.kategorie??"dringend",transportProzent:Math.max(0,Math.min(100,Math.round(parseFloat(String(i[6]).replace(",","."))||0)))};zn(u=>{const h=l?u.stufen.findIndex(g=>g.stufe===l.stufe):-1;h>=0?u.stufen[h]=c:u.stufen.push(c)})}),loeschen:a=>We("alarmierung",()=>{const i=n[a];if(!i)return;const l=pi().stufen.find(s=>s.stufe===i.stufe);zn(s=>{l?s.stufen=s.stufen.map(o=>o.stufe===i.stufe?{...l}:o):s.stufen=s.stufen.filter(o=>o.stufe!==i.stufe)})})})),r}async function We(e,n){try{await n(),delete ke[e]}catch(t){ke[e]=Ke(t),console.warn("Hauptmenü speichern",t)}N()}const Nt={stations:"ds",vehicles:"fz",hospitals:"kh",pois:"poi",templates:"ev",codes:"code"},_e=e=>`${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}`;async function xe(e,n,t){const r=e.trim();if(n&&r===(t??"").trim())return{lat:n.lat,lon:n.lon};if(!r)throw new Error("Bitte die Lage angeben (Breite, Länge oder eine Adresse)");const a=r.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)??r.match(/^(-?\d+(?:,\d+)?)\s*[;\s]\s*(-?\d+(?:,\d+)?)$/);if(a){let l=Number(a[1].replace(",",".")),s=Number(a[2].replace(",","."));const o=u=>u>=44&&u<=52,c=u=>u>=7&&u<=21;if(!o(l)&&o(s)&&c(l)&&([l,s]=[s,l]),!o(l)||!c(s))throw new Error(`Koordinate ${r} liegt außerhalb des Kartengebiets`);return{lat:l,lon:s}}const i=(await Gi(r,1).catch(()=>[]))[0];if(!i)throw new Error(`„${r}“ nicht gefunden – bitte Koordinaten angeben (Breite, Länge)`);return{lat:i.lat,lon:i.lon}}const An=new Map;function Kt(e,n,t){const r=lt(wn[`tq_${t}`]??"").trim(),a=An.get(e);if(a&&a.stand===we&&a.q===r)return a.d;const i=b.list(e);let l=i,s;if(i.length<=2e3)s=i.map(n);else{const c=[];s=[];for(const u of i){const h=n(u);if(!(r&&!lt(h.join(" ")).includes(r))&&(c.push(u),s.push(h),c.length>=200))break}l=c}const o={recs:l,rows:s,gesamt:i.length};return An.set(e,{stand:we,q:r,d:o}),o}const Dt=(e,n)=>e.recs.length<e.gesamt?`${B(e.gesamt)} ${n} · ${B(e.recs.length)} gezeigt – Suche zeigt mehr`:`${B(e.gesamt)} ${n}`;function yt(e,n){return e.B("Import & Export",[{l:"CSV importieren …",imp:!0},d("Exportieren …",async()=>{const t=ki(n,b.list(n),b.list("stations"));return await pe(`leitwerk_${bi[n]}.csv`,t)?`${wi[n]} exportiert`:"Abgebrochen"})],"CSV-Dateien · erst prüfen, dann ergänzen oder ersetzen · Vorlage und Beispiel liegen in Dokumente/LeitWerk")}function Ee(e,n,t,r){const a=Kt(t,r.zeile,n),i=[];return ke[n]&&i.push(e.I("Nicht gespeichert",ke[n],"",Ue)),i.push(e.TAB(r.cols,a.rows,{...r.x,edit:!0,anzahl:Dt(a,r.wort),speichern:(l,s)=>We(n,async()=>{const o=l>=0?a.recs[l]:void 0,c=await r.bauen(o,s.map(u=>String(u??"")),l>=0?a.rows[l]:void 0);b.upsert(t,c)}),loeschen:l=>We(n,()=>{const s=a.recs[l];s&&b.remove(t,s.id)})})),i.push(yt(e,t)),i}const Te=(e,n,t)=>({id:e?.id??b.newId(Nt[n]),hinweis:t.trim(),herkunft:e?.herkunft==="import"?"import":"manuell",herkunftDetail:e?.herkunftDetail}),X=(e,n,t)=>!n||(e[t]??"")!==(n[t]??"");function Ft(e){const n=b.list("stations"),t=new Map(n.map(i=>[i.id,i.name])),r=i=>`${i.typ}${i.aufbau==="gross"&&i.typ!=="RTW-C"?" (groß)":""}`,a=i=>i.ersatzFuer?`nur bei Flugverbot (Ersatz für ${i.ersatzFuer})`:Mi(i.dienstplan);return Ee(e,"fahrzeuge","vehicles",{cols:["Funkrufname","Kurzname","Kategorie","Typ","Dienststelle","Dienstplan","Aktiv"],wort:"Fahrzeuge",zeile:i=>[i.funkrufname,i.kurzname,i.kategorie,r(i),t.get(i.dienststelleId)??"⚠ fehlt",a(i),i.aktiv?"ja":"nein",i.nachtflug?"ja":"nein",i.ersatzFuer??"",i.hinweis??""],x:{suche:"Fahrzeug suchen …",neu:"Neues Fahrzeug",ding:"Fahrzeug",typen:["text","text",["sel",[...et]],"text","text","plan","tog"],extra:[["Nachtflug","tog","nein"],["Ersatz für","text",""],["Hinweis","text",""]]},bauen:(i,l,s)=>{const o=l[0].trim();if(!o)throw new Error("Bitte einen Funkrufnamen eingeben");const c=et.includes(l[2])?l[2]:i?.kategorie??"RTW";let u=i?.dienststelleId??"";if(X(l,s,4)||!i){const K=l[4].trim().toLowerCase(),se=n.filter(le=>le.name.trim().toLowerCase()===K);if(!se.length)throw new Error(`Dienststelle „${l[4]}“ gibt es nicht`);if(se.length>1&&!se.some(le=>le.id===u))throw new Error(`Dienststelle „${l[4]}“ gibt es mehrmals – bitte im Spiel unter Daten zuordnen`);u=se.some(le=>le.id===u)?u:se[0].id}let h=l[3].replace(/\s*\(groß\)\s*$/,"").trim(),g=i?.aufbau;i&&!X(l,s,3)?h=i.kategorie===c?i.typ:c:X(l,s,3)&&(g=/\(groß\)\s*$/.test(l[3])?"gross":void 0),h||(h=c);let k=i?.dienstplan;if(!i||X(l,s,5)){const K=Si(l[5]);if(K.fehler)throw new Error(K.fehler);k=K.plan}const S={...i??{},...Te(i,"vehicles",l[9]??""),funkrufname:o,kurzname:l[1].trim(),kategorie:c,typ:h,dienststelleId:u,aktiv:l[6]==="ja",nachtflug:l[7]==="ja",dienstplan:k??[]};g?S.aufbau=g:delete S.aufbau;const P=(l[8]??"").trim();(P||i?.ersatzFuer!==void 0)&&(S.ersatzFuer=P);const $=[S];if(S.typ.toUpperCase()==="RTW-C"){S.typ="RTW-C",S.aufbau="gross";for(const K of b.list("vehicles"))K.id!==S.id&&K.dienststelleId===S.dienststelleId&&K.typ.trim().toUpperCase()==="RTW-C"&&$.push({...K,typ:"RTW",aufbau:"gross"})}return $}})}function Ct(e){const n=new Map;for(const r of b.list("vehicles"))n.set(r.dienststelleId,(n.get(r.dienststelleId)??0)+1);const t=[...new Set([...Ar,...b.list("stations").map(r=>r.typ).filter(Boolean)])];return Ee(e,"dienststellen","stations",{cols:["Name","Typ","Ort","Bezirk","Fahrzeuge"],wort:"Dienststellen",zeile:r=>[r.name,r.typ,r.ort,r.bezirk,String(n.get(r.id)??0),r.adresse??"",_e(r),r.hinweis??""],x:{suche:"Dienststelle suchen …",neu:"Neue Dienststelle",ding:"Dienststelle",typen:["text",["sel",t],"text","text","fix"],extra:[["Adresse","text",""],["Lage","lage",""],["Hinweis","text",""]]},bauen:async(r,a,i)=>{const l=a[0].trim();if(!l)throw new Error("Bitte einen Namen eingeben");const s=await xe(a[6]||(r?"":a[5]),r,i?.[6]);return[{...r??{},...Te(r,"stations",a[7]??""),name:l,typ:a[1]||"Rettungsdienst",organisation:r?.organisation??"",ort:a[2].trim(),bezirk:a[3].trim(),adresse:(a[5]??"").trim(),lat:s.lat,lon:s.lon}]}})}const It=new Map(ir.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Wt=new Map(sr.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),En=(e,n,t)=>e.split(/\s*[;,]\s*/).map(r=>r.trim()).filter(Boolean).map(r=>{const a=n.get(r.toLowerCase());if(!a)throw new Error(`${t} „${r}“ gibt es nicht`);return a});function _t(e){return Ee(e,"krankenhaeuser","hospitals",{cols:["Name","Kurzname","Ort"],wort:"Krankenhäuser",zeile:n=>[n.name,n.kurzname,n.ort,_e(n),Ei(n.zufahrt),Ti(n.landeplatz),(n.einrichtungen??[]).map(t=>vi(t)?.name??t).join(", "),(n.akutAus??[]).map(t=>Li(t)?.name??t).join(", "),"",n.hinweis??""],x:{suche:"Krankenhaus suchen …",neu:"Neues Krankenhaus",ding:"Krankenhaus",typen:["text","text","text"],extra:[["Lage","lage",""],["Rettungszufahrt","text",""],["Hubschrauberlandeplatz","text",""],["Einrichtungen","einr",""],["Akut-Bereiche aus","text",""],["Aufnahme bei Notfällen","khlink",""],["Hinweis","text",""]],hint:"„Akut-Bereiche aus“ mit Komma getrennt · Öffnungszeiten der Akut-Bereiche unter KH-Aufnahme"},bauen:async(n,t,r)=>{const a=t[0].trim();if(!a)throw new Error("Bitte einen Namen eingeben");const i=await xe(t[3],n,r?.[3]),l={...n??{},...Te(n,"hospitals",t[9]??""),name:a,kurzname:t[1].trim(),ort:t[2].trim(),lat:i.lat,lon:i.lon};if((!n||X(t,r,6))&&(l.einrichtungen=En(t[6],It,"Einrichtung")),(!n||X(t,r,7))&&(l.akutAus=En(t[7],Wt,"Akut-Abteilung")),!n||X(t,r,4)){const s=zi(t[4]);if(t[4].trim()&&!s)throw new Error("Zufahrt: bitte so angeben: einfahrt=48.41296,15.61544; p=48.41247,15.61458");l.zufahrt=s}if(!n||X(t,r,5)){const s=Ai(t[5]);if(t[5].trim()&&!s)throw new Error("Landeplatz: bitte Koordinaten („48.41210,15.61480“) oder „kein“ angeben");l.landeplatz=s}return delete l.abteilungen,delete l.bereiche,[l]}})}function xt(e){const n=t=>Hi(t).map(ji).join(", ");return Ee(e,"pois","pois",{cols:["Name","Kategorien","Ort"],wort:"Orte",zeile:t=>[t.name,n(t),t.ort,_e(t),t.hinweis??""],x:{suche:"Ort suchen …",neu:"Neuer Ort",ding:"Ort",typen:["text","text","text"],extra:[["Lage","lage",""],["Hinweis","text",""]],hint:"Kategorien mit Komma getrennt, z. B. „Pflegeheim, Schule“"},bauen:async(t,r,a)=>{const i=r[0].trim();if(!i)throw new Error("Bitte einen Namen eingeben");const l=await xe(r[3],t,a?.[3]);let s=t?.typ??"";if(!t||X(r,a,1)){const c=[],u=[];for(const h of r[1].split(/\s*[;,]\s*/).map(g=>g.trim()).filter(Boolean)){const g=$i.find(k=>!k.liste&&(k.key===h.toLowerCase()||k.label.toLowerCase()===h.toLowerCase()));g?c.push(g.key):u.push(h)}s=Bi(c,u.join(", "))}return[{...t??{},...Te(t,"pois",r[4]??""),name:i,typ:s,ort:r[2].trim(),lat:l.lat,lon:l.lon}]}})}const Rt=["nach Stufe","ja","nein"];function Ot(e){return Ee(e,"vorlagen","templates",{cols:["Code","Adresse","Meldung"],wort:"Vorlagen",zeile:n=>[n.code,n.adresse,n.meldung,_e(n),n.patientAlter==null?"":String(n.patientAlter),n.transport==null?"nach Stufe":n.transport?"ja":"nein",n.hinweis??""],x:{suche:"Vorlage suchen …",neu:"Neue Vorlage",ding:"Vorlage",typen:["text","text","text"],extra:[["Lage","lage",""],["Patient Alter","text",""],["Transport",["sel",Rt],"nach Stufe"],["Hinweis","text",""]]},bauen:async(n,t,r)=>{const a=t[0].trim();if(!a)throw new Error("Bitte einen Code eingeben");const i=await xe(t[3]||(n&&!X(t,r,1)?"":t[1]),n,r?.[3]),l=t[4].trim();if(l&&!Number.isFinite(Number(l)))throw new Error(`Alter „${l}“ ist keine Zahl`);return[{...n??{},...Te(n,"templates",t[6]??""),code:a,adresse:t[1].trim(),meldung:t[2].trim(),lat:i.lat,lon:i.lon,patientAlter:l===""?null:Number(l),transport:t[5]==="ja"?!0:t[5]==="nein"?!1:null}]}})}function Pt(e){const n=Rn(),t=kn("notruf"),r=t?t.replace(/\.(json|csv|txt)$/i,""):null,a=b.schema?Object.keys(b.schema.kapitel).length:new Set(n.map(u=>u.gruppenname)).size,i=On(),l=b.ktSatzRoh?b.ktSatzRoh.name||"Eigener Satz":null,s=r?`Eigene Datei: ${r}`:"LeitWerk-Codesystem (eingebaut)",o=l?`Eigene Datei: ${l}`:"LeitWerk-Transportcodes (eingebaut)",c=u=>u.gruppe?`${u.gruppe} - ${u.gruppenname}`:u.gruppenname;return[e.I("Notruf (RD)",s,`${B(n.length)} Codes in ${a} Kapiteln${b.schema?", mit Abfrage":""}`,n.length?E:T),e.I("Krankentransport & Überstellung (KT/SEK)",o,`${B(i.length)} Codes, mit KT-Abfrage`,i.length?E:T),e.B("Eigene Codes & Abfrage",[{l:"Notruf (RD)",go:["real","notruf"]},{l:"KT/SEK",go:["real","ktsek"]}],"Unter Eigene Dateien hochladen und umschalten – jeder Spieler selbst"),e.S("Codeliste","codeart",["Notruf (RD)","KT/SEK"],"Notruf (RD)"),e.TAB(["Code","Name","Kategorie","Kapitel"],n.map(u=>[u.code,u.beschreibung,u.stufe,c(u)]),{suche:"Code suchen …",anzahl:`${B(n.length)} Codes · ${r??"LeitWerk-Codesystem"}`,when:u=>u("codeart","Notruf (RD)")==="Notruf (RD)"}),e.TAB(["Code","Name","Kapitel","Art"],i.map(u=>[u.code,u.name,u.kapitel,u.gruppe]),{suche:"Code suchen …",anzahl:`${B(i.length)} Codes · ${l??"LeitWerk-Transportcodes"}`,when:u=>u("codeart","Notruf (RD)")==="KT/SEK"})]}const Mt={alarmWache:"alarmiert auf der Wache",alarmFunk:"alarmiert über Funk"},Tn=e=>Zi[e]??Mt[e]??e;function Gt(e){return[e.H("Bedeutung · Nummer · Bezeichnung · Farbe · alarmierbar"),...b.settings.status.map((n,t)=>({t:"stat",label:Tn(n.key),key:"st"+(t+1),nr:n.nummer,nm:n.name,color:n.farbe,on:n.verfuegbar}))]}const vn=e=>e.replace(/\.(json|csv|txt)$/i,""),en={notruf:"Eingebaut – LeitWerk-Codesystem",ktsek:"Eingebaut – LeitWerk-Transportcodes"},Ht={notruf:"Eine JSON-Datei mit Kapiteln, Fragen, Regeln und Codes – Aufbau wie die Beispieldatei",ktsek:"Eine JSON-Datei mit allen KT/SEK-Codes und ihren Bedingungen – Aufbau wie die Beispieldatei"},jt={notruf:{datei:"Beispiel Notruf.json",hint:"Kleines, vollständiges Beispiel (3 Kapitel) – zeigt den Aufbau. Oben in der Datei steht eine Anleitung für eine KI.",text:()=>st,ki:()=>{const e=JSON.parse(st).anleitung_fuer_ki??"";return Array.isArray(e)?e.join(`
`):e}},ktsek:{datei:"Beispiel KT-SEK.json",hint:"Die eingebauten KT/SEK-Codes als Beispiel – vollständig, weil jede Kombination genau einen Code braucht. Oben in der Datei steht eine Anleitung für eine KI.",text:_r,ki:()=>Qr().join(`
`)}},Jt=(e,n,t)=>`${e}

## Beispieldatei (${t})

\`\`\`
${n}
\`\`\`

## Mein Auftrag
Region: 
Worauf achten: 
`,Ln=(e,n,t)=>d("KI-Anleitung kopieren",async()=>(await navigator.clipboard.writeText(Jt(e(),n(),t)),"Kopiert – in eine KI einfügen, unten Region und Wünsche ergänzen"));function $n(e,n,t,r,a,i){const l=`ak_${n}_${pn[n]??0}`;ct[l]=c=>{c!==r&&(Ve[n]={t:"wird umgeschaltet …",dot:f},N(),a(c).then(u=>Ve[n]={t:u,dot:E}).catch(u=>Ve[n]={t:Ke(u),dot:Ue}).finally(()=>{pn[n]=(pn[n]??0)+1,Promise.all([_(),V()]).finally(N)}))};const s=[e.L("Aktiv",l,t,r,i)],o=Ve[n];return o&&s.push(e.I("Rückmeldung",o.t,"",o.dot)),s}const Bn=(e,n)=>w?e.B("Ordner",[d("Ordner öffnen",()=>nt(n))],`Dokumente/LeitWerk/${n}`):e.B("Ordner",[],`Dokumente/LeitWerk/${n}`,{chip:M,dot:f});function Nn(e,n){const t=Gn[n],r=m.teile?.[n],a=kn(n),i=[],l=(r??[]).filter(g=>!g.entwurf),s=l.map(g=>g.name),o=a?vn(a):en[n],c=[en[n],...s];if(a&&!s.some(g=>g.toLowerCase()===o.toLowerCase())&&c.push(o),i.push(...$n(e,n,c,o,async g=>{if(g===en[n])return bn(n,null);const k=l.find(S=>S.name===g);if(!k)throw new Error(`„${g}“ ist nicht mehr im Ordner – bitte neu hochladen`);return bn(n,k.datei)},"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner")),n==="notruf"){const g=b.schemaRoh;i.push(e.I("Inhalt",g?`${B(Object.keys(g.kapitel).length)} Kapitel · ${B(Object.keys(g.codes??{}).length)} Codes`:`${B(Rn().length)} Codes`,"Codes und Abfrage stecken in derselben Datei",E)),i.push(e.B("Zuordnung zu den LeitWerk-Merkmalen",[{l:"Zuordnung …",sub:"zuordnung"}],"Nur für eine eigene Datei: welche Frage welchem Merkmal entspricht – damit die Anrufer passend antworten"))}else i.push(e.I("Inhalt",`${B(On().length)} Codes`,"Die Fragen der KT-Hotline sind immer die eingebauten",E)),i.push(e.B("KT-Code-Editor",[d("Editor öffnen",()=>(at({fertig:()=>void _()}),"Im Editor geöffnet"))],"Codes und Bedingungen im Spiel bearbeiten – speichert als neue Datei; dort auch Entwürfe fertigstellen"));const u=jt[n];i.push(e.H("Eigene Datei hinzufügen")),i.push(e.B("Datei hochladen",[v("Datei wählen …",".json,application/json",async g=>Ni(n,g.name,await Ye(g)),_)],`${Ht[n]} · wird in den Ordner kopiert und gleich verwendet`));const h=[d("Beispieldatei herunterladen …",async()=>await pe(u.datei,u.text(),{name:"JSON-Datei",extensions:["json"]})?`Gespeichert: ${u.datei}`:"Abgebrochen")];n==="notruf"&&h.push(d("Eingebautes System herunterladen …",async()=>await pe("LeitWerk-Codesystem.json",Ki,{name:"JSON-Datei",extensions:["json"]})?"Gespeichert: LeitWerk-Codesystem.json":"Abgebrochen")),i.push(e.B("Beispieldatei",h,u.hint)),i.push(e.B("Mit einer KI erstellen",[Ln(u.ki,u.text,"JSON")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch Region und Wünsche dazuschreiben")),i.push(Bn(e,t.ordner)),i.push(e.H(`Dateien im Ordner ${t.ordner}`)),r?r.length||i.push(e.I("Dateien","noch keine eigene Datei","Mit „Datei hochladen“ hinzufügen oder direkt in den Ordner legen",f)):i.push(e.I("Dateien",I,"",f));for(const g of r??[]){const k=a?.toLowerCase()===g.datei.toLowerCase(),S=[];n==="ktsek"&&S.push(d("Bearbeiten",async()=>{const P=Di(await qn(t.ordner,g.datei),g.datei);return at({satz:{codes:P},name:g.name,fertig:()=>void _()}),"Im Editor geöffnet"})),S.push(d("Löschen",()=>xr(n,g.datei),{cfm:`„${g.datei}“ wird aus Dokumente/LeitWerk/${t.ordner} gelöscht.`},_)),i.push(e.IT(g.name,`${g.entwurf?"ENTWURF – im KT-Code-Editor fertigstellen · ":""}${g.datei}`,k?"aktiv":g.entwurf?"Entwurf":"",k?E:g.entwurf?T:"",{btns:S}))}return i}function Zt(e){const n="Eingebaut – neutrale Namen",t=b.namen.length?b.namenDatei??"":null,r=m.namen??[],a=t===null?n:t||"eigene Namen",i=[n,...r.map(o=>o.datei)];t!==null&&!i.includes(a)&&i.push(a);const l=[...$n(e,"namen",i,a,async o=>o===n?(b.setNamen(null),"Wieder neutrale Namen"):Kn(o),"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner"),e.I("Ersetzungen",t===null?"Rettungsdienst, Rettungswache, Krankentransport, Luftrettung, NAH 2 …":`${B(b.namen.length)} Ersetzungen aus „${t}“`,"Gilt für Dienststellen, Organisationen, Hubschrauber-Namen und Orte – auch für Krankentransport und Überstellungen",E),e.H("Eigene Datei hinzufügen")],s=v("Datei wählen …",".csv,.txt,text/csv,text/plain",async o=>{const c=await Ye(o),u=Vn(c);if(!u.length)throw new Error("Keine Ersetzungen gefunden (Zeilen „neutral;eigen“, rechts ausgefüllt)");const h=Xe(o.name,"csv");return await dt("Namen",h,c),b.setNamen(u,h),`${B(u.length)} Ersetzungen aktiv – „${h}“ in Dokumente/LeitWerk/Namen`},V);l.push(e.B("Datei hochladen",[s],"CSV „neutral;eigen“ – links der neutrale Name aus der Vorlage, rechts dein Name · wird in den Ordner kopiert und gleich verwendet")),l.push(e.B("Beispieldatei",[d("Beispieldatei herunterladen …",async()=>await pe(fe,tt(rt()))?`Gespeichert: ${fe}`:"Abgebrochen")],"Alle neutralen Namen: Organisationen, Hubschrauber, Stützpunkte für Krankentransport & Überstellung (KT/SEK), Dienststellen – rechts eintragen. Oben steht eine Anleitung für eine KI. Liegt auch im Ordner.")),l.push(e.B("Mit einer KI erstellen",[Ln(()=>yi().join(`
`),()=>tt(rt()),"CSV")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch die Region dazuschreiben")),l.push(Bn(e,"Namen")),l.push(e.B("Im Ordner geändert?",[d("Neu einlesen",()=>V().then(()=>t?Kn(t):"Eingelesen"))],"Nach dem Bearbeiten einer Datei im Ordner")),l.push(e.H("Dateien im Ordner Namen")),m.namen||l.push(e.I("Dateien",I,"",f));for(const o of r){const c=t!==null&&t.toLowerCase()===o.datei.toLowerCase(),u=o.datei===fe,h=u?[]:[d("Löschen",async()=>(await zr("Namen",o.datei),c&&b.setNamen(null),"Gelöscht"),{cfm:`„${o.datei}“ wird aus Dokumente/LeitWerk/Namen gelöscht.`},V)];l.push(e.IT(vn(o.datei),u?"Vorlage mit allen neutralen Namen – rechts eintragen, unter neuem Namen speichern":o.datei,c?"aktiv":"",c?E:"",{btns:h}))}return l}async function Kn(e){const n=Vn(await qn("Namen",e));if(!n.length)throw new Error(e===fe?"Die Vorlage ist noch leer – rechts die eigenen Namen eintragen":"Keine Ersetzungen in der Datei (rechte Spalte leer?)");return b.setNamen(n,e),`${B(n.length)} Ersetzungen aktiv`}function Ut(e){if(!w)return[e.I("Kartenpakete",M,"Kartenpakete gibt es nur im installierten Programm",f),e.I("Satellitenbild","online, ohne Paket","",f)];const n=[],t=m.local,r=m.geo,a=t?.installed??{};if(n.push(e.I("Grundpaket & Straßen Niederösterreich",t===void 0?I:a[rn]&&a["bl-noe"]?"immer installiert":"fehlt – wird beim Start geladen","",t===void 0?f:a[rn]&&a["bl-noe"]?E:T)),r===void 0)n.push(e.I("Straßennetz und Adressen",I,"",f));else if(!r)n.push(e.I("Straßennetz und Adressen","Status unbekannt","",T));else{const h=(r.regionen??[]).map(g=>g==="alt"?"älteres Gesamtnetz":xn[g]??g).join(", ");n.push(e.I("Straßennetz und Adressen",r.roads,[r.roads_nodes?`${B(r.roads_nodes)} Knoten`:"",r.address_count?`${B(r.address_count)} Adressen`:"",h?`Bundesländer: ${h}`:""].filter(Boolean).join(" · "),r.roads_nodes?E:T))}m.packsFehler&&n.push(e.I("Paketverzeichnis","nicht erreichbar",`${m.packsFehler} – Download derzeit nicht möglich`,T));const i=m.packs??[],l=[...new Set([...i.map(h=>h.id),...Object.keys(a)])].filter(h=>h!==rn&&h!=="bl-noe"),s=r?.regionen_aus??[],o=h=>{const g=i.find(nn=>nn.id===h),k=a[h],S=x[`pack:${h}`],P=!!(g&&k&&g.version!==k.version),$=h.startsWith("bl-")?h.slice(3):null,K=[];S||(g&&(!k||P)&&K.push(d(k?"Aktualisieren":"Laden",async()=>(await L(`pack:${h}`,"Wird geladen … 0 %",nn=>Fi(h,yn=>nn(`Wird geladen … ${be(yn.done,yn.total)}`))),dn(),`${g.name} installiert`),{},Z)),k&&!(g?.pflicht??!1)&&K.push(d("Löschen",async()=>(await Rr(h),dn(),"Gelöscht"),{cfm:`${g?.name??h} löschen?${$?` Ohne Paket gibt es keine Transporte nach ${xn[$]??$}.`:""} Du kannst es jederzeit wieder laden.`},Z)));const se={btns:K};k&&$&&$!=="noe"&&(se.tog=["kp_"+$,!s.includes($)]);const le=[g?.beschreibung,g?Or(Pr(g)):""].filter(Boolean).join(" · ");return e.IT(g?.name??h,le,S??(P?"Update verfügbar":k?"installiert":""),S?ee:P?T:k?E:"",se)},c=l.filter(h=>h.startsWith("bl-")),u=l.filter(h=>!h.startsWith("bl-"));return n.push(e.H("Straßen weiterer Bundesländer")),m.packs===void 0&&!c.length&&n.push(e.I("Paketverzeichnis",I,"",f)),n.push(...c.map(o)),n.push(e.H("Detailkarten und Gelände")),n.push(...u.map(o)),n.push(e.I("Satellitenbild","online, ohne Paket","",f)),t?.dir&&n.push(e.I("Speicherort",t.dir,"",f)),n}function Vt(e){const n=m.update,t=[e.I("Version",m.version===void 0?I:w?n?`${m.version} · Update auf ${n.version} verfügbar`:`${m.version} · aktuell`:`${m.version} · Entwicklung im Browser`,"",w?n?T:E:f)];if(!w)t.push(e.B("Updates",[],"",{chip:M,dot:f}));else{const a=[d("Jetzt suchen",async()=>{const i=await Ci();return m.update=i,i?`Version ${i.version} verfügbar`:"Auf dem neuesten Stand"})];n&&a.push(d("Installieren",()=>(Ii(n),"Wird installiert – LeitWerk startet danach neu"),{cfm:"Jetzt aktualisieren? LeitWerk startet danach neu – deine Daten und Einstellungen bleiben."})),t.push(e.B("Updates",a,n?.notes?n.notes.split(`
`)[0]:void 0))}t.push(e.H("Eigene Dateien & Spielstände")),t.push(e.I("Ordner",m.basis??"…","Alles, was du selbst dazugibst, liegt dort – je Art ein Ordner",f)),t.push(e.B("Spielstände",[{l:"Ansehen",tab:"fort"},...w?[d("Ordner öffnen",()=>Wi())]:[]],"Gespeicherte Schichten"));for(const[a,i]of Object.entries(Sr))["Abfrageschema","Codelisten","Codelisten/RD","Abfrageschema/Krankentransport_Sekundärtransporte"].includes(a)||t.push(w?e.B(a.replace(/_/g," "),[d("Ordner öffnen",()=>nt(a))],i):e.B(a.replace(/_/g," "),[],i,{chip:M,dot:f}));const r=Oe.filter(a=>a.lizenz.startsWith("CC BY"));if(Oe.length){t.push(e.H("Geräusche am Telefon")),t.push(e.I("Herkunft",`${Oe.length} Aufnahmen von freesound.org`,`${Oe.length-r.length} frei (CC0), ${r.length} mit Namensnennung (CC BY)`,f));for(const a of r)t.push(e.I(a.titel||a.tag,`${a.urheber} · ${a.lizenz}`,a.quelle,f))}return t}const qt={fgfarben:R,statusfarben:C,einrichten:kt,discord:zt,statistik:St,audio:bt,gespraech:wt,toene:At,gemini:he,modelle:j,piper:U,whisper:ge,anordnungen:Et,faelle:Tt,alarmierung:Bt,fahrzeuge:Ft,dienststellen:Ct,krankenhaeuser:_t,pois:xt,vorlagen:Ot,codes:Pt,status:Gt,notruf:e=>Nn(e,"notruf"),ktsek:e=>Nn(e,"ktsek"),namen:Zt,karten:Ut,programm:Vt},Yt=(e,n)=>{const t=qt[e];if(t)try{return t(n)}catch(r){return console.error("Hauptmenü-Zeilen",e,r),[n.I("Fehler",Ke(r),"Diese Seite konnte nicht aufgebaut werden",Ue)]}};let Dn=!1;return{zeilen:Yt,laden(){Dn||(Dn=!0,ye(),te(),W(),de(),ae(),re(),_(),V(),Z(),De())},beenden(){F=!0,ne&&clearTimeout(ne),q.splice(0).forEach(e=>e()),ue?.bald===G&&(ue=null)}}}export{qi as feldWert,Yi as zeilenQuelle};
