import{k as Wr,h as $e,e as w,j as xt,m as at,n as cn,t as pe,p as Pt,q as Rt,O as _r,r as Wn,s as Gr,u as Mr,v as lt,w as bn,K as xr,x as ot,N as Ce,E as Pr,A as Rr,y as H,z as Ve,B as wn,D as Sn,G as Ue,H as fe,J as qe,L as Ye,M as zn,P as p,Q as Or,U as Hr,V as jr,W as Zr,X as Jr,Y as Vr,Z as Ur,_ as ut,$ as qr,a0 as Ie,a1 as Yr,a2 as Xr,a3 as Qr,a4 as ei,a5 as ni,a6 as Ee,a7 as ti,g as ri,a8 as ii,a9 as dt,aa as ct,ab as si,ac as ht,ad as We,ae as Te,af as ai,ag as Xe,ah as An,ai as ft,aj as li,ak as oi,al as ui,am as En,an as gt,ao as di,ap as Tn,aq as vn,ar as Kn,as as ci,at as hi,au as fi,av as Qe,aw as gi,ax as en,ay as _e,az as mt,aA as pt,aB as mi,aC as pi,aD as ki,aE as bi,aF as wi,aG as Si,aH as zi,aI as kt,aJ as Ai,aK as Ei,aL as Dn,aM as Ti,aN as vi,aO as Ki,aP as $n,aQ as Di,aR as $i,aS as Li,aT as Bi,aU as bt,aV as wt,aW as Ni,aX as yi,aY as Fi,aZ as St,a_ as Ln,a$ as Ci,b0 as nn,b1 as zt,b2 as Ii,b3 as At,b4 as tn,b5 as Wi,b6 as Et,b7 as _i,b8 as Bn,b9 as Tt,ba as Gi,bb as Mi,bc as xi,bd as Pi,be as vt,bf as Kt,bg as Nn,bh as Ri,bi as Oi,bj as Hi,bk as yn,bl as ji,bm as Zi,bn as rn,bo as Ji,i as Vi,bp as Ui,bq as Dt,br as sn,bs as qi,bt as Yi,bu as $t,bv as Xi,bw as Qi,bx as es,by as Lt,bz as ns,bA as Bt,bB as ts,bC as rs,bD as is,bE as ss,bF as as,bG as ve,bH as ls,bI as Fn,bJ as os,bK as us,bL as ds,bM as cs,bN as hs,bO as fs,bP as Nt,bQ as gs,bR as ms,bS as ps,bT as ks,bU as bs,bV as ws,bW as Ss,bX as zs,bY as As,bZ as Es,b_ as yt,b$ as Ft,c0 as Ts,c1 as Ct,c2 as vs,c3 as Ks,c4 as Ds,c5 as $s,c6 as Ls,c7 as Bs,c8 as Ns,c9 as ys,ca as Fs,cb as Cs,cc as Cn,cd as It,ce as Wt,cf as an,cg as Is,ch as Ws,ci as _s,cj as Gs,ck as Ms,cl as xs,cm as Ps,cn as Rs,co as Os,cp as Hs,cq as js}from"./index-CrG1zwjC.js";const Zs={ok:"#4CC38A",grau:"#9AA3B5",gelb:"#FFC72C",blau:"#3B8BFF",rot:"#E5484D"},Js={freiWache:"frei auf der Wache",zumBO:"Anfahrt zum Einsatzort",amBO:"am Einsatzort",zumZO:"Transport zum Zielort",amZO:"am Zielort / Übergabe",freiFunk:"frei, unterwegs",dienstfahrt:"Dienstfahrt (alarmierbar)",bereitschaft:"Bereitschaft (alarmierbar)",alarmiert:"alarmiert, rückt aus",abgemeldet:"nicht im Dienst"},_t=`{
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
`;function Gt(z={}){const f=z.satz??Wr(),y={codes:structuredClone(f.codes??[])},de=$e("ktsek"),B=z.name??(de?de.replace(/\.json$/i,""):null),I=w("div",{class:"kte"}),b=w("div",{class:"kte-kopf"}),re=w("input",{type:"text",name:"satzname",placeholder:"Name der Datei"});re.value=B??"Meine KT-SEK-Codes";const x=w("label",{class:"fld"});x.append(w("span",{class:"fld-label"},"Name der Datei"),re),b.appendChild(x);const ke=w("div",{class:"kte-pruefung"}),be=w("p",{class:"muted small"}),ce=w("div",{class:"mh-reiter"}),ie=w("div",{class:"kte-inhalt"});I.append(b,ke,ce,ie);const se=()=>JSON.stringify([re.value,y.codes]),we=se();let Se="",V=null;const N=()=>{const K=Gr({codes:y.codes},Mr());ke.innerHTML="",be.textContent=`${y.codes.length} Codes · die Fragen der KT-Hotline sind die eingebauten`;const W=w("div",{class:`kte-status ${K.fehler.length?"fehler":"ok"}`});if(W.textContent=K.fehler.length?`${K.fehler.length} Problem${K.fehler.length===1?"":"e"} – so nur als Entwurf speicherbar`:`Alles vollständig: jede mögliche Kombination hat genau einen Code (${y.codes.length} Codes)`,ke.appendChild(W),K.fehler.length||K.hinweise.length){const J=w("ul",{class:"kte-liste"});let P=0;K.fehler.forEach(_=>{const L=w("li",{class:"fehler"},_),ze=_.startsWith("Kein Code für")?K.fehlend[P++]:void 0;if(ze){const T=w("button",{class:"btn small",type:"button"},"Code anlegen");T.addEventListener("click",()=>Ge(ze)),L.appendChild(T)}J.appendChild(L)});for(const _ of K.hinweise)J.appendChild(w("li",{class:"hinweis"},_));ke.appendChild(J)}return U?.setActionEnabled(2,K.fehler.length===0),K},Ge=(K={})=>{y.codes.unshift({code:"",name:"",kapitel:"",bed:{...K}}),V=0,Se="",g()};function Me(){const K=w("div",{class:"kte-leiste"}),W=w("input",{type:"search",placeholder:"Codes durchsuchen …",class:"kte-suche"});W.value=Se,W.addEventListener("input",()=>{Se=W.value,_()});const J=w("button",{class:"btn small primary",type:"button"},"+ Neuer Code");J.addEventListener("click",()=>Ge()),K.append(W,J);const P=w("div",{class:"kte-codes"});ie.append(K,P);const _=()=>{P.innerHTML="";const T=Se.trim().toLowerCase();y.codes.forEach((F,R)=>{T&&!`${F.code} ${F.name} ${lt(F.bed)}`.toLowerCase().includes(T)&&V!==R||P.appendChild(R===V?ze(F):L(F,R))}),P.childElementCount||P.appendChild(w("p",{class:"muted"},"Keine Codes gefunden."))},L=(T,F)=>{const R=w("div",{class:"kte-zeile"});R.innerHTML=`<b class="kte-code">${bn(T.code||"(ohne Namen)")}</b><span class="kte-name">${bn(T.name)}</span><span class="muted small kte-bed">${bn(lt(T.bed))}</span>`;const le=w("div",{class:"row-btns"}),X=w("button",{class:"btn small",type:"button",title:"Bearbeiten"},"✎");X.addEventListener("click",()=>{V=F,_()});const Q=w("button",{class:"btn small",type:"button",title:"Kopieren"},"⧉");Q.addEventListener("click",()=>{y.codes.splice(F+1,0,{...structuredClone(T),code:`${T.code}-Kopie`}),V=F+1,N(),_()});const ee=w("button",{class:"btn small danger-text",type:"button",title:"Löschen"},"✕");return ee.addEventListener("click",()=>{y.codes.splice(F,1),V=null,N(),_()}),le.append(X,Q,ee),R.appendChild(le),R},ze=(T,F)=>{const R=w("div",{class:"kte-form"}),le=w("div",{class:"form-grid"}),X=(j,O)=>{const oe=w("label",{class:"fld"});oe.append(w("span",{class:"fld-label"},j),O),le.appendChild(oe)},Q=w("input",{type:"text",name:"code",placeholder:"z. B. KTR-90T3"});Q.value=T.code,Q.addEventListener("input",()=>{T.code=Q.value.trim(),N()});const ee=w("input",{type:"text",name:"name",placeholder:"Bezeichnung"});ee.value=T.name,ee.addEventListener("input",()=>T.name=ee.value);const Ae=w("input",{type:"text",name:"kapitel",placeholder:"Gruppe in der Auswahl (optional)"});Ae.value=T.kapitel??"",Ae.addEventListener("input",()=>T.kapitel=Ae.value),X("Code *",Q),X("Bezeichnung",ee),X("Gruppe",Ae);for(const j of xr){const O=w("select",{name:`bed-${j}`});O.appendChild(w("option",{value:""},j==="fahrt"?"– bitte wählen –":"beliebig"));for(const[oe,Pe]of Object.entries(ot[j].werte))O.appendChild(w("option",{value:oe},Pe));O.value=T.bed[j]??"",O.addEventListener("change",()=>{O.value?T.bed[j]=O.value:delete T.bed[j],N()}),X(ot[j].label+(j==="fahrt"?" *":""),O)}R.appendChild(le);const xe=w("button",{class:"btn small primary",type:"button"},"Fertig");return xe.addEventListener("click",()=>{V=null,_()}),R.appendChild(xe),R};_()}function g(){ce.innerHTML="",ce.appendChild(be),ie.innerHTML="",Me(),N()}const ae=async K=>{const W=cn(re.value.trim()||"Meine KT-SEK-Codes");if(/^LeitWerk/i.test(W))return pe("Bitte einen eigenen Namen wählen – die eingebauten Codes bleiben unverändert","error"),!1;const J=N();if(!K&&J.fehler.length)return!1;const P=(await Pt("ktsek")).find(L=>L.name.toLowerCase()===W.toLowerCase());if(P&&P.name.toLowerCase()!==(B??"").toLowerCase()&&!await at("Datei ersetzen?",`Es gibt schon eine Datei „${P.name}“.`,"Ersetzen"))return!1;const _=K?{entwurf:!0}:{};return await Rt(_r.kt.codes,`${W}.json`,JSON.stringify({..._,codes:y.codes.filter(L=>L.code||L.name)})),K?pe(`Entwurf „${W}“ gespeichert – ${J.fehler.length} Problem${J.fehler.length===1?"":"e"} offen`):await Wn("ktsek",`${W}.json`).then(L=>pe(L)).catch(L=>pe(String(L.message??L),"error")),z.fertig?.(),!0},U=xt({title:"KT/SEK-Codes bearbeiten",body:I,wide:!0,escKnopf:0,actions:[{label:"Abbrechen",onClick:()=>se()===we||at("Änderungen verwerfen?","Die KT/SEK-Codes haben ungespeicherte Änderungen.","Verwerfen",!0)},{label:"Als Entwurf speichern",onClick:()=>ae(!0)},{label:"Speichern & verwenden",kind:"primary",onClick:()=>ae(!1)}]});U.root.parentElement?.classList.add("kte-dlg"),g()}const{ok:S,grau:m,gelb:v,blau:ue,rot:ln}=Zs,C="nur im Programm",G="wird geprüft …",M={},_n={},Ot={},In={},on={},te={};let me=null;function qs(z,f){if(_n[z]=f,z.startsWith("ak_"))return void Ot[z]?.(String(f??""));const y=z.match(/^kp_(.+)$/);y?me?.regionSchalten(y[1],!!f):z.startsWith("tq_")&&me?.bald()}const E=z=>z.toLocaleString("de-DE"),ge=(z,f=1)=>z.toFixed(f).replace(".",","),Ke=(z,f)=>`${Math.min(100,Math.round(z/Math.max(1,f)*100))} %`,De=z=>String(z?.message??z),Mt=z=>String(z??"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss"),un=z=>new Promise(f=>setTimeout(f,z));async function dn(z){return _s(await z.arrayBuffer())}function Ys(z){const f={};let y=!1,de=0;const B=()=>{y||z()},I=()=>{de||y||(de=window.setTimeout(()=>{de=0,B()},200))},b=ht(),re=async()=>{f.dateien=(await qr().catch(()=>[])).filter(e=>e.art!=="alarm"),B()},x=async()=>{b&&(f.ki=await Ie().catch(()=>null),B())},ke=async()=>{b&&(f.ram=await Yr().catch(()=>0),B())},be=async()=>{b&&(f.piper=await Xr().catch(()=>[]),B())},ce=async()=>{b&&(f.whisper=(await Qr().catch(()=>({modelle:[],ordner:""}))).modelle,B())},ie=async()=>{try{await ei().catch(()=>{});const e=await ni("Namen");f.namen=e.filter(n=>/\.(csv|txt)$/i.test(n.datei)).sort((n,t)=>n.datei===Ee?-1:t.datei===Ee?1:n.datei.localeCompare(t.datei,"de"))}catch{f.namen=[]}B()},se=async()=>{const e=Object.keys(kt),n=await Promise.all(e.map(t=>Pt(t).catch(()=>[])));f.teile=Object.fromEntries(e.map((t,r)=>[t,n[r]])),B()},we=async()=>{if(b){f.local=await ti().catch(()=>null),f.geo=await ri().catch(()=>null),B();try{f.packs=await ii(),f.packsFehler=void 0}catch(e){f.packsFehler=De(e),f.packs??=null}B()}},Se=async()=>{f.version=await dt().catch(()=>"?"),f.update=ct(),f.basis=await si().catch(e=>De(e)),B()};let V=0;const N=[],Ge=()=>{N.push(p.onChange(()=>{V++,I()})),N.push(Or(()=>I())),N.push(Hr(()=>I())),N.push(jr(()=>I())),N.push(Zr(()=>I())),N.push(Jr(()=>I())),N.push(Vr(()=>I())),N.push(Ur(()=>{f.update=ct(),I()}));const e=()=>I();ut.add(e),N.push(()=>ut.delete(e))};me={bald:I,regionSchalten(e,n){b&&Zi(e,n).then(()=>Dn()).catch(t=>console.warn("Region",t)).finally(()=>void we())}};const Me=(e,n)=>async()=>{try{const t=await e();return typeof t=="string"?t:void 0}finally{try{await n?.()}catch{}B()}},g=(e,n,t={},r)=>({l:e,...t,act:Me(n,r)}),ae=(e,n,t,r)=>({l:e,datei:{accept:n,f:i=>Me(async()=>{try{return await t(i[0])}catch(s){throw bt(s)}},r)()}});async function U(e,n,t){if(M[e])throw new Error("Läuft schon");M[e]=n,I();try{return await t(r=>{M[e]=r,me?.bald()})}finally{delete M[e],me?.bald()}}function K(e){const n=p.settings.funkgruppe??"NÖ-03";return[...Si.map(t=>e.C(t.id+(t.id===n?" (deine)":""),"fgc_"+t.id,zi[t.id],t.bezirke,["fgo_"+t.id,!0])),e.B("",[g("Standardfarben",()=>(Bn({funkFarben:{},funkGruppen:{}}),"Zurückgesetzt"),{cfm:"Alle Funkgruppen wieder einblenden und die Standardfarben verwenden?"})])]}function W(e){return[...p.settings.status.map((n,t)=>e.C(`${n.nummer} – ${n.name}`,"sf_st"+(t+1),wi(n.key),Jn(n.key))),e.B("",[g("Farben der Leitstelle verwenden",()=>(Bn({statusFarben:{}}),"Zurückgesetzt"),{cfm:"Eigene Statusfarben verwerfen?"})])]}const J={notruf:"te_notruf",kt:"te_kt",anklopfen:"te_anklopfen",funk:"te_funk",funkDringend:"te_funkD",chat:"te_chat",warnung:"te_warn"};function P(e){return Object.entries($n).map(([n,t])=>e.TON(t,J[n],Di[$i[n].slice(8)]?.name??""))}function _(e){const n=[],t=f.dateien;if(!t)n.push(e.I("Eigene Dateien",G,"",m));else if(!t.length)n.push(e.I("Eigene Dateien","noch keine","Unten hochladen – danach oben unter „Welcher Ton wann?“ auswählbar",m));else{const a=Et().sounds;for(const l of t){const u=Object.keys($n).filter(o=>a[o]?.quelle===`datei:${l.id}`).map(o=>`„${$n[o]}“`);n.push(e.IT(l.name,`${ge(l.sek)} s · ${Math.max(1,Math.round(l.bytes/1e3))} KB${u.length?` · für ${u.join(", ")}`:""}`,"","",{btns:[g("▶",async()=>(await rn("chat",`datei:${l.id}`,70),"▶ läuft")),g("Löschen",async()=>{await _i(l.id);const o={...Et().sounds};for(const[d,c]of Object.entries(o))c.quelle===`datei:${l.id}`&&delete o[d];return Bn({sounds:o}),"Gelöscht"},{cfm:`„${l.name}“ löschen? Ereignisse, die ihn nutzen, bekommen wieder den Standardton.`},re)]}))}}const r=a=>async l=>{const u=await Fs(l,a);return Fn("Töne",l.name,await l.arrayBuffer()),`„${u.name}“ gespeichert (${ge(u.sek)} s)`},i=".mp3,.wav,audio/mpeg,audio/wav";n.push(e.B("Hochladen",[ae("Klingelton …",i,r("klingel"),re),ae("Kurzer Ton …",i,r("kurz"),re)],`Klingelton bis ${Tt.klingel.maxSek} s, kurzer Ton bis ${Tt.kurz.maxSek} s · MP3, WAV`));const s=(t??[]).reduce((a,l)=>a+l.bytes,0);return n.push(e.I("Belegt",t?`${ge(s/1e6,2)} MB`:"…","",m)),n}const L=e=>!!f.ki?.modelle.some(n=>n===e||n.startsWith(e)),ze=[{role:"system",content:"Du spielst eine echte Person, die beim Notruf 144 in Niederösterreich anruft: Dein Vater (78) ist im Garten von der Leiter gefallen und blutet am Kopf, er ist wach, aber ganz blass. Du bist aufgeregt. Sag nur, was du ins Telefon sprichst: kurz, umgangssprachlich österreichisch, keine Listen."},{role:"user",content:"Leitstelle: Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?"},{role:"assistant",content:"Gartengasse 4 in Gföhl, bitte schnell!"},{role:"user",content:"Leitstelle: Was ist denn passiert?"}];async function T(){if(!b)throw new Error("Die lokale KI gibt es nur im Programm");const e=await Ie();if(f.ki=e,!e.installiert)throw new Error("Ollama ist nicht installiert");if(!e.laeuft)throw new Error("Ollama läuft nicht – erst starten");const n=Te().modell;if(!L(n))throw new Error(`Modell ${n} ist nicht geladen. Laden kannst du es unter „Lokale KI: Modell“`);const t=performance.now();let r=0;return{antwort:await Ws(ze,()=>{r||(r=performance.now())}),s1:((r||performance.now())-t)/1e3,s2:(performance.now()-t)/1e3}}const F=async()=>{if(!qe())throw new Error("Noch kein Schlüssel – unter „Einrichten“ einfügen");return`Gemini antwortet: ${await Dt()}`};function R(e){const n="Läuft auf deinem PC – ohne Internet, ohne Konto";if(!b)return e.B("Lokale KI (Ollama)",[],n,{chip:C,dot:m});if(M.ollama)return e.B("Lokale KI (Ollama)",[],n,{chip:M.ollama,dot:ue});const t=f.ki;return t===void 0?e.B("Lokale KI (Ollama)",[],n,{chip:G,dot:m}):t===null?e.B("Lokale KI (Ollama)",[g("Prüfen",()=>{},{},x)],n,{chip:"Status unbekannt",dot:v}):t.installiert?t.laeuft?e.B("Lokale KI (Ollama)",[g("Beenden",async()=>(await Bi(),"Beendet"),{},x)],n,{chip:"installiert · läuft",dot:S}):e.B("Lokale KI (Ollama)",[g("Starten",async()=>{await Li();for(let r=0;r<10;r++){if((await Ie()).laeuft)return"Läuft";await un(1e3)}throw new Error("Ollama startet nicht")},{},x)],n,{chip:`installiert${t.version?` (${t.version})`:""} · läuft nicht`,dot:v}):e.B("Lokale KI (Ollama)",[g("Installieren",()=>U("ollama","wird heruntergeladen …",async r=>{const i=await Ji(s=>r(s.total?`${s.text||"lädt"} ${Ke(s.done,s.total)}`:s.text||"läuft …"));for(let s=0;s<20&&(await un(1500),!(await Ie()).laeuft);s++);return i||"Installiert"}),{},x)],n,{chip:"nicht installiert",dot:m})}const le="https://aistudio.google.com/apikey";function X(e){return[e.B("1. Seite von Google öffnen",[g("Seite öffnen",async()=>{if(!b)return window.open(le,"_blank","noopener"),"Im Browser geöffnet";await navigator.clipboard.writeText(le).catch(()=>{});try{return await Vi("link_oeffnen",{url:le}),"Im Browser geöffnet"}catch{return"Adresse kopiert – im Browser einfügen: aistudio.google.com/apikey"}})],"Die Seite heißt Google AI Studio. Melde dich mit deinem Google-Konto an (z. B. dem von Gmail oder YouTube). Eine Kreditkarte brauchst du nicht"),e.B("2. Schlüssel erstellen und kopieren",[],"Klick auf „API-Schlüssel erstellen“ (Create API key), vergib einen Namen, z. B. LeitWerk, und kopiere den langen Text, der dann erscheint. Das ist dein Schlüssel. Zeig ihn niemandem"),e.F("3. Hier einfügen und prüfen","gkey","Schlüssel einfügen …",Ye()?"✓ geprüft – Gemini ist bereit":qe()?"Noch nicht geprüft – klick auf „Prüfen“":"Er bleibt nur auf diesem Rechner",{pw:!0,btns:[g("Prüfen",async()=>{if(Ui().schluessel.trim().length<20)throw new Error("Das sieht nicht nach einem Schlüssel aus – bitte ganz kopieren");return`Schlüssel gültig – ${await Dt()}`})]}),e.B("Ausprobieren",[g("Testanruf mit Gemini",F)])]}async function Q(e){const n=await Ie();if(f.ki=n,!n.laeuft)throw new Error("Ollama läuft nicht – erst unter „Telefon, Funk & KI“ starten");return await U(`ki:${e}`,"Download startet …",t=>Ri(e,r=>t(r.total?`wird geladen … ${Ke(r.done,r.total)}`:r.text||"wird geladen …"))),`${e} geladen`}function ee(e,n=!1){const t=[];if(!b)return t.push(e.I("Dieser Rechner",C,"Die lokale KI gibt es nur im installierten Programm",m)),t;const r=f.ram??0,i=r?At(r):null;t.push(e.I("Dieser Rechner",f.ram===void 0?G:r?`${r} GB Arbeitsspeicher${i?` · empfohlen: ${en[i]}`:""}`:"Arbeitsspeicher unbekannt","Größere Modelle sprechen natürlicher, brauchen aber mehr Speicher und antworten langsamer",ue));const s=f.ki;s&&!s.laeuft&&t.push(e.I("Ollama",s.installiert?"läuft nicht":"nicht installiert","Laden und Löschen geht nur, wenn Ollama läuft (Telefon, Funk & KI)",v));const a=Te().modell,l=(o,d,c,h)=>{const k=L(o),A=a===o,D=M[`ki:${o}`],Z=D??(A&&k?"aktiv":A?"gewählt · nicht geladen":k?"geladen":r&&h>r?"zu groß":""),he=D?ue:A&&k?S:A?v:k?m:Z?v:"",$=[];if(s===void 0){t.push(e.IT(d,c,G,m));return}if(!D){if(k&&!A&&$.push(g("Verwenden",()=>(tn({modell:o}),"Wird verwendet"),{},x)),!k){const ne=r>0&&h>r;$.push(g(ne?"Trotzdem laden":"Laden",async()=>{const Y=await Q(o);return n&&tn({modell:o,aktiv:!0}),Y},ne?{cfm:`${o} braucht etwa ${h} GB, dieser Rechner hat ${r} GB. Es kann sein, dass Ollama sehr langsam wird oder das Modell gar nicht lädt. Kaputt geht nichts – du kannst es wieder löschen. Trotzdem laden?`}:{},x)),!A&&!n&&$.push(g("Verwenden",()=>(tn({modell:o}),"Gewählt – noch laden"),{},x))}k&&$.push(g("Löschen",async()=>(await Wi(o),"Gelöscht"),{cfm:`${o} löschen?${A?" Es ist gerade aktiv – danach antwortet die KI einfacher.":""} Du kannst es jederzeit wieder laden.`},x))}t.push(e.IT(d,c,Z,he,{btns:$}))},u=n?_e.filter(o=>(o.name.startsWith("gemma4")||o.name==="gemma3:4b")&&(o.stufe==="leicht"||!r||o.ram<=r)):_e;for(const o of u)l(o.name,`${en[o.stufe]} · ${o.name}`,`${ge(o.gb)} GB · ab ${o.ram} GB Arbeitsspeicher · ${o.info}${o.stufe===i?" · empfohlen":""}`,o.ram);if(n)return t;for(const o of s?.modelle??[])_e.some(d=>o===d.name||o.startsWith(d.name))||l(o,`Eigenes · ${o}`,"aus der Ollama-Bibliothek",0);return a&&!_e.some(o=>o.name===a)&&!(s?.modelle??[]).some(o=>o===a||o.startsWith(a))&&l(a,`Eigenes · ${a}`,"aus der Ollama-Bibliothek",0),t.push(e.F("Anderes Modell","omod","z. B. llama3.1:8b","Name aus der Ollama-Bibliothek – wird geladen und verwendet",{btns:[g("Laden",async()=>{const o=String(_n.omod??"").trim();if(!o)throw new Error("Bitte einen Modellnamen eingeben");return await Q(o),tn({modell:o}),`${o} geladen und verwendet`},{},x)]})),t}function Ae(e){if(!b)return[e.I("Stimmen (Piper)",C,"Piper-Stimmen gibt es nur im installierten Programm – im Browser liest der Computer vor",m)];const n=f.piper;return gi.map(t=>{const r=t.label.match(/^(.*?)\s*\((.*)\)$/),i=r?r[1]:t.label,s=r?r[2]:t.g==="w"?"Frau":"Mann",a=M[`piper:${t.name}`],l=!!n?.includes(t.name),u=[];return n&&!a&&(l?(u.push(g("▶",()=>(sn(t.g,t.name),"▶ Probe"))),u.push(g("Löschen",async()=>(await qi(t.name),"Gelöscht"),{cfm:`Stimme „${i}“ löschen?`},be))):u.push(g("Laden",async()=>(await U(`piper:${t.name}`,"startet …",o=>Yi(t.name,(d,c,h)=>o(h?"wird entpackt …":c?`wird geladen … ${Ke(d,c)}`:`${Math.round(d/1e6)} MB`))),H().stimmeArt!=="piper"&&We({stimmeArt:"piper"}),`Stimme „${i}“ ist bereit`),{},be))),e.IT(i,`${s} · ${t.mb} MB`,a??(n===void 0?G:l?"geladen":""),a?ue:l?S:"",{btns:u})})}function xe(e){if(!b)return[e.I("Erkennung (Whisper)",C,"Die Spracherkennung auf dem Rechner gibt es nur im installierten Programm",m)];const n=f.whisper,t=H().modell;return Qe.map(r=>{const i=r.label.split(/\s+–\s+/),s=i[0],a=i.slice(1).join(" – "),l=M[`wh:${r.name}`],u=!!n?.includes(r.name),o=u&&t===r.name,d=[];n&&!l&&(u&&!o&&d.push(g("Verwenden",()=>(We({modell:r.name}),"Wird verwendet"))),u||d.push(g("Laden",async()=>(await U(`wh:${r.name}`,"startet …",h=>$t(r.name,(k,A)=>h(A?`wird geladen … ${Ke(k,A)}`:`${Math.round(k/1e6)} MB`))),We({modell:r.name}),`„${s}“ ist bereit und wird verwendet`),{},ce)),u&&d.push(g("Löschen",async()=>(await Xi(r.name),"Gelöscht"),{cfm:`Modell „${s}“ löschen?${o?" Es wird gerade verwendet.":""}`},ce)));const c=r.mb>=1e3?`${ge(r.mb/1e3)} GB`:`${r.mb} MB`;return e.IT(s,`${c}${a?` · ${a}`:""}`,l??(n===void 0?G:o?"aktiv":u?"geladen":""),l?ue:o?S:u?m:"",{btns:d})})}const j=e=>{const n=Math.round(Math.max(0,Math.min(1,e))*10);return`${"▮".repeat(n)}${"▯".repeat(10-n)}`};async function O(e){const n=`pegel:${e}`;return U(n,"Jetzt sprechen …",async t=>{const r=await Wt(4,{welches:e,pegel:i=>t(`${j(i)}  sprich jetzt …`)}).catch(i=>{throw i instanceof DOMException?new Error(i.name==="NotAllowedError"?"LeitWerk darf das Mikrofon nicht verwenden. Erlaube es in den Einstellungen deines Rechners":"Kein Mikrofon gefunden. Steck eines an oder wähle oben ein anderes"):i});if(!r.startsWith("⚠"))return e==="telefon"&&an({mikro:H().mikro}),r;throw new Error(r.replace(/^⚠\s*/,""))})}const oe=(e,n)=>{const t=M[`pegel:${n}`];return t?[e.I("Pegel",t,"Die Balken sollen beim Sprechen deutlich ausschlagen",ue)]:[]},Pe=async()=>(setTimeout(()=>sn("w"),1800),await rn("notruf",void 0,70),"▶ Klingeln, dann eine Stimme – hörst du beides?"),Ht=()=>{if(!H().funkVorlesen)throw new Error("„Funk vorlesen“ ist aus (Telefon, Funk & KI)");return Is("Test","Hier 75 1, Test, kommen.",1),"▶ Funkspruch – kommt er aus dem richtigen Gerät?"},jt=(e=!1)=>new Promise((n,t)=>{const r=H(),i={};if(e){const d=Cs();for(const[c,h]of[["funk","Funk"],["funkRtw","Zweite"]])for(const k of Cn(d.taste[c]))i[k]=h}else{for(const d of Cn(r.taste))i[d]="Telefon";for(const d of Cn(r.funkTaste))i[d]="Funk"}if(!Object.keys(i).length)return t(new Error("Es ist noch keine Sprechtaste belegt"));const s=()=>{window.removeEventListener("keydown",l,!0),window.removeEventListener("mousedown",u,!0),clearTimeout(o)},a=d=>i[d]?(s(),an(e?{tastenPilot:!0}:{tasten:!0}),n(`✓ ${i[d]}-Sprechtaste (${It(d)}) erkannt`),!0):!1,l=d=>{a(d.code)&&d.preventDefault()},u=d=>void a(`Mouse${d.button}`),o=window.setTimeout(()=>{s(),t(new Error(`Keine Sprechtaste gedrückt – ${Object.entries(i).map(([d,c])=>`${c}: ${It(d)}`).join(", ")}`))},8e3);window.addEventListener("keydown",l,!0),window.addEventListener("mousedown",u,!0)});async function Zt(){return U("probeanruf","Es klingelt …",async e=>{if(rn("notruf",void 0,70).catch(t=>pe(t.message,"error")),await un(2500),e("Der Anrufer spricht …"),sn("w"),await un(5500),!H().eingabe)return an({probe:!0}),"Gehört? Die Spracheingabe ist aus – im Spiel tippst du deine Fragen";e("Jetzt antworten: 4 Sekunden sprechen, z. B. „Wo genau ist der Notfallort?“");const n=await Wt(4,{welches:"telefon",pegel:t=>e(`${j(t)}  sprich jetzt …`)});if(n.startsWith("⚠"))throw new Error(n.replace(/^⚠\s*/,""));return an({probe:!0,mikro:H().mikro}),`${n} – so kommt es im Spiel an`})}const Le=(e,n="offen")=>e===null?{chip:"nicht nötig",dot:m}:e?{chip:"✓ erledigt",dot:S}:{chip:n,dot:v},Re=()=>fe()==="gemini"?Ye():!Te().aktiv||!b?null:!!f.ki?.laeuft&&L(Te().modell),hn=()=>!H().eingabe||!b?null:!!f.whisper?.includes(H().modell),Gn=(e,n)=>e.B("Ausprobieren",[g("Jetzt eine Sprechtaste drücken",()=>jt(n))],"Klicken, dann innerhalb von 8 Sekunden eine Sprechtaste drücken. Im Menü wird dabei nichts gesendet",Le(n?Sn():Ue(),"noch nicht probiert"));function Jt(e){const n=H(),t=hn(),r=n.eingabe?wn():null,i=n.eingabe?Ue():null,s=Re(),a=[Ve()&&t!==!1&&r!==!1,i,s],l=a.filter(d=>d!==!1).length,u=ki(),o=[e.I("So weit bist du",`${l} von ${a.length} Schritten`,"Geh die Schritte von oben nach unten durch. Dauert etwa 5 Minuten. Alles lässt sich später ändern.",l===a.length?S:v),e.H("Schritt 1 · Hören und Sprechen"),e.L("Kopfhörer bzw. Lautsprecher","sdev",["Wie das System"],"Wie das System","Hier kommen die Anrufer, der Funk und die Töne heraus. Ein Headset ist am besten"),e.B("Probeton",[g("▶ Abspielen",Pe),...u?[]:[g("Ich habe beides gehört",()=>(Qi(),"Gemerkt"))]],"Zuerst klingelt es, dann spricht eine Stimme. Nichts gehört? Oben ein anderes Gerät wählen und noch einmal",Le(Ve(),"noch nicht gehört")),e.T("Mit der Stimme sprechen","eingabe",!0,"Empfohlen: an. Du sprichst mit Anrufern und Fahrzeugen. Aus: Du tippst alles")];if(n.eingabe){const d=Qe.find(k=>/ausgewogen/i.test(k.label))??Qe[0],c=M[`wh:${d.name}`],h=b&&t===!1&&!c?[g(`Laden (${d.mb} MB)`,async()=>(await U(`wh:${d.name}`,"startet …",k=>$t(d.name,(A,D)=>k(D?`wird geladen … ${Ke(A,D)}`:`${Math.round(A/1e6)} MB`))),We({modell:d.name}),"Spracherkennung ist bereit"),{},ce)]:[];h.push({l:"Andere Größe …",sub:"whisper"}),o.push(e.B("Spracherkennung",h,"Damit LeitWerk versteht, was du sagst. Läuft nur auf deinem PC, ohne Internet",c?{chip:c,dot:ue}:t===null?{chip:C,dot:m}:Le(t,"noch nicht geladen"))),mt()==="getrennt"?o.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")):o.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System","Beim Headset: das Mikrofon des Headsets")),o.push(e.B("Mikrofon testen",[g("Testen – 4 Sekunden sprechen",()=>O("telefon"))],"Klicken und z. B. sagen: „Notruf 144, wo genau ist der Notfallort?“ – danach steht da, was verstanden wurde",Le(r,"noch nicht getestet"))),o.push(...oe(e,"telefon"))}return o.push(e.H("Schritt 2 · Sprechtasten")),n.eingabe?(o.push(e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer. Je Gerät eine Taste: Tastatur, Joystick")),o.push(e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Solange du sie hältst, sendest du im Funk. Je Gerät eine Taste: Tastatur, Joystick")),o.push(Gn(e,!1))):o.push(e.I("Sprechtasten","nicht nötig","Die Spracheingabe ist aus – du tippst deine Fragen und Funksprüche",m)),o.push(e.H("Schritt 3 · Wer spielt die Anrufer?")),o.push(Mn(e)),o.push(e.B("Einrichten",[...fe()==="gemini"?[{l:"Gemini-Schlüssel …",sub:"gemini"}]:[],{l:"Lokale KI …",sub:"modelle"}],fe()==="gemini"?"Schlüssel holen und einfügen. Dazu am besten ein kleines lokales Modell als Rückfall":"Ein KI-Modell laden – LeitWerk schlägt die passende Größe für deinen PC vor",Le(s,"noch nicht bereit"))),o.push(e.H("Zum Ausprobieren")),o.push(e.B("Probeanruf",[g("Starten",Zt)],n.eingabe?"Es klingelt, ein Anrufer spricht, dann antwortest du":"Es klingelt und ein Anrufer spricht",M.probeanruf?{chip:M.probeanruf,dot:ue}:bi()?{chip:"✓ gemacht",dot:S}:{chip:"freiwillig",dot:m})),o.push(e.B("Mehr einstellen",[{l:"Kopfhörer & Mikrofon",go:["platz","audio"]},{l:"Telefon, Funk & KI",go:["platz","gespraech"]}],"Lautstärken, Funk, Stimmen und alles Weitere")),o}const Mn=e=>e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: klingt am natürlichsten, braucht Internet und einen kostenlosen Schlüssel. Lokal: läuft auf deinem PC, braucht einen kräftigen Rechner"),Oe=()=>!!f.ki?.laeuft&&L(Te().modell);function Vt(e){const n=fe()==="gemini",t=[Mn(e)];return n&&t.push(e.H("Gemini einrichten – 3 Schritte, etwa 2 Minuten"),...X(e).slice(0,3),e.B("Gut zu wissen",[],"Der Schlüssel bleibt auf deinem PC. Deine Gespräche mit den Anrufern gehen an Google. Im Gratis-Zugang darf Google sie zum Verbessern verwenden")),t.push(e.H(n?"Lokale KI als Rückfall – bitte zumindest ein kleines Modell":"Lokale KI einrichten")),b&&t.push(e.I(n?"Warum auch lokal?":"Welches Modell?",Oe()?"✓ bereit":"empfohlen",n?"Fällt Gemini aus (kein Internet, Tageslimit erreicht), übernimmt die lokale KI. Ohne Modell kann es dann zu Problemen kommen: Anrufer antworten nur noch sehr einfach":"Nimm im Zweifel das mit „empfohlen“. Ohne Modell antworten die Anrufer nur sehr einfach",Oe()?S:v)),t.push(R(e)),b&&f.ki?.laeuft&&t.push(...ee(e,!0)),t}function Ut(e){const n=(t,r,i)=>{const s=$e(t);return e.B(r,[Yn(t),Xn(t),{l:"Mehr …",sub:t}],i,s?{chip:pn(s),dot:S}:{chip:"eingebaut",dot:m})};return[n("notruf","Notruf (RD)","Deine Fragen und Einsatzcodes für Notrufe. Ohne Datei: das eingebaute LeitWerk-Codesystem"),n("ktsek","Krankentransport & Überstellung (KT/SEK)","Deine Codes für Krankentransporte und Überstellungen. Ohne Datei: die eingebauten Transportcodes"),e.B("Namen und Kennungen",[nt(),Qn(),{l:"Mehr …",sub:"namen"}],"Fahrzeugkennungen, Dienststellen, Organisationen und Hubschrauber so, wie sie bei dir heißen. Ohne Datei: neutrale Namen",p.namen.length?{chip:`${E(p.namen.length)} Namen aktiv`,dot:S}:{chip:"neutral",dot:m}),e.B("So geht’s am einfachsten",[],"Beispieldatei herunterladen, ausfüllen und wieder hochladen. In jeder Beispieldatei steht oben eine Anleitung, mit der dir auch eine KI die Datei ausfüllen kann")]}const qt=e=>[e.R("Lautstärke aller Töne","tlaut",0,100,5,80,n=>`${n} %`),...P(e),e.B("Eigene Töne",[{l:"Hochladen …",sub:"toene"}],"Eigene Klingeltöne und kurze Töne (MP3, WAV) hochladen und danach oben auswählen")],Yt=e=>H().eingabe?[Gn(e,!0)]:[e.I("Ausprobieren","nicht nötig","Die Spracheingabe ist aus – du schreibst deine Funksprüche",m)];function Xt(e,n){const t=H();if(n==="hoeren"){const r={trotzdem:"Ohne Mikrofon weiter",aktion:()=>We({eingabe:!1})};return Ve()?t.eingabe?hn()===!1?Object.keys(M).some(i=>i.startsWith("wh:"))?{t:"Die Spracherkennung wird noch geladen."}:b&&!f.whisper?{t:"Die Spracherkennung wird geprüft …"}:{t:"Lade noch die Spracherkennung. Du kannst auch alles tippen.",...r}:wn()?null:{t:"Teste noch dein Mikrofon. Hast du keines, kannst du auch alles tippen.",...r}:null:{t:"Spiel den Probeton ab und klick auf „Ich habe beides gehört“."}}if(n==="tasten")return t.eingabe&&!(e==="pilot"?Sn():Ue())?{t:"Probier noch eine Sprechtaste aus."}:null;if(n==="ki")return fe()==="gemini"?qe()?Ye()?b&&!Oe()?{t:"Tipp: Lade bitte zumindest ein kleines lokales Modell. Ohne Rückfall kann es zu Problemen kommen, wenn Gemini ausfällt.",nurTipp:!0}:null:{t:"Klick beim Schlüssel noch auf „Prüfen“."}:{t:"Füge noch deinen Gemini-Schlüssel ein – oder wähle „Lokal“."}:Re()===!1?{t:"Lade noch ein lokales Modell. Ohne antworten die Anrufer nur sehr einfach.",trotzdem:"Ohne lokale KI weiter"}:null;if(n==="hangar"){if(!b)return null;const r=zn();return!r.bereit||r.sucht?{t:"Deine Hubschrauber werden gesucht …",trotzdem:"Ohne Suche weiter"}:r.laeuft?{t:"Wird gerade eingebaut …"}:r.offen?{t:`${r.offen} ${r.offen===1?"Teil fehlt":"Teile fehlen"} noch. Klick auf „Alles einrichten“.`,trotzdem:"Später machen"}:null}return null}const xn=e=>e.T("Anonyme Spielstatistik senden","statistikSenden",!0,"Hilft zu sehen, wie viel gespielt wird. Einmal pro Stunde, nur Zahlen, Version und Windows/Mac – keine Namen, Orte, Gespräche oder Spielstände. Die Kennung ist zufällig und wechselt jeden Monat.");function Pn(e,n){const t=H(),r=a=>[{l:"Ansehen",act:()=>void Hi.f?.(a)}],i=(a,l,u,o,d="fehlt noch")=>e.B(a,r(l),"",u===null?{chip:o,dot:m}:u?{chip:`✓ ${o}`,dot:S}:{chip:d,dot:v}),s=[i("Hören","hoeren",Ve(),"Probeton gehört"),i("Mikrofon und Spracherkennung","hoeren",t.eingabe?wn()&&hn()!==!1:null,t.eingabe?"bereit":"aus – du schreibst"),i("Sprechtaste","tasten",t.eingabe?n==="pilot"?Sn():Ue():null,t.eingabe?"erkannt":"nicht nötig")];if(n==="dispo"){const a=fe()==="gemini";s.push(i("Anrufer-KI","ki",Re(),Re()===null?C:a?"Gemini bereit":"lokale KI bereit")),a&&b&&s.push(i("Lokale KI als Rückfall","ki",Oe(),"bereit","empfohlen – noch kein Modell"));const l=[$e("notruf")&&"Notruf",$e("ktsek")&&"KT/SEK",p.namen.length>0&&"Namen"].filter(Boolean).join(", ");s.push(i("Eigene Dateien","dateien",l?!0:null,l||"keine – eingebaute Daten"))}else{const a=zn();s.push(i("Hangar","hangar",!b||!a.simDa?null:a.offen===0,b?a.simDa?`alles eingebaut${a.neustart?" – Simulator neu starten":""}`:"kein Simulator":C,`${a.offen} offen`))}return[xn(e),...s]}let Be={t:"",fehler:!1};function Qt(e){if(!b)return[e.I("Mein Hangar",C,"Hubschrauber erkennen und Cockpit-Teile einbauen geht nur im installierten Programm",m)];const n=zn();return!n.bereit&&!n.sucht&&!n.fehler&&queueMicrotask(()=>void li()),[{...oi(r=>{Be={t:"",fehler:!1},Promise.resolve().then(r).then(i=>Be={t:typeof i=="string"?i:"",fehler:typeof i=="string"&&!!i}).catch(i=>Be={t:De(i),fehler:!0}).finally(B)}),t:"hangar",meldung:Be.t,meldCls:Be.fehler?"hg-meld hg-rot":"hg-meld"}]}function er(e){const n=mt(),t=n==="getrennt",r=[e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten. Bei Lautsprechern nicht „Freisprechen“ verwenden – sonst hört sich der Anrufer selbst"),e.H("Hören")];return b||r.push(e.I("Geräte wählen",C,"Im Browser kommt alles aus dem Gerät, das am Computer eingestellt ist",m)),t?(r.push(e.L("Telefon: Anrufer","sdev",["Wie das System"],"Wie das System","Hier hörst du die Anrufer")),r.push(e.B("",[g("▶ Testen",()=>(sn("w"),"▶ Stimme"))])),r.push(e.L("Funk: Fahrzeuge","fdev",["Wie am Telefon"],"Wie am Telefon","Hier hörst du den Funk")),r.push(e.B("",[g("▶ Testen",Ht)])),r.push(e.L("Töne (Klingeln, Funk-Piep)","tdev",["Wie das System"],"Wie das System","Z. B. Klingeln über die Lautsprecher, damit du es auch ohne Headset hörst")),r.push(e.B("",[g("▶ Testen",async()=>(await rn("notruf",void 0,70),"▶ Klingeln"))])),r.push(e.T("Telefon links, Funk rechts","stereo",!1,"Im Headset: Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))):(r.push(e.L(n==="headset"?"Headset":"Lautsprecher","sdev",["Wie das System"],"Wie das System","Anrufer, Funk und Töne kommen alle hier heraus")),r.push(e.B("Probeton",[g("▶ Abspielen",Pe)],"Zuerst klingelt es, dann spricht eine Stimme")),n==="headset"&&r.push(e.T("Telefon links, Funk rechts","stereo",!1,"Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))),r.push(e.H("Sprechen")),t?(r.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")),r.push(e.B("",[g("Testen – 4 Sekunden sprechen",()=>O("telefon"))])),r.push(...oe(e,"telefon")),r.push(e.L("Mikrofon für den Funk","micFunk",["Wie am Telefon"],"Wie am Telefon")),r.push(e.B("",[g("Testen – 4 Sekunden sprechen",()=>O("funk"))])),r.push(...oe(e,"funk"))):(r.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System",n==="headset"?"Das Mikrofon des Headsets":"Am besten ein Mikrofon nahe am Mund")),r.push(e.B("Mikrofon testen",[g("Testen – 4 Sekunden sprechen",()=>O("telefon"))],"Klicken und sprechen – danach steht da, was verstanden wurde")),r.push(...oe(e,"telefon"))),r.push(e.H("Lautstärken")),r.push(e.R("Anrufer am Telefon","slaut",0,100,5,85,i=>`${i} %`)),r.push(e.R("Fahrzeuge im Funk","sfLautKi",0,150,5,100,i=>`${i} %`,"Fahrzeuge, die der Computer spricht")),r.push(e.R("Mitspieler im Funk","sfLaut",0,150,5,90,i=>`${i} %`,"Stimmen echter Spieler (Disponenten, Piloten)")),r.push(e.R("Andere Funkgruppen","fgLaut",0,100,5,60,i=>`${i} %`,"Gruppen, die du nur mithörst – dringende Rufe kommen immer voll")),r.push(e.L("Funk, während du telefonierst","fTel",["Normal","Leiser","Stumm"],"Leiser","Dringende Rufe bleiben hörbar")),r.push(e.R("Töne","tlaut",0,100,5,80,i=>`${i} %`,"Klingeln, Funk-Piep, Chat")),r.push(e.R("Deine Stimme im Funk","sfSende",0,200,5,100,i=>`${i} %`,"Wie laut dich die Mitspieler hören")),r.push(e.H("Tipps")),r.push(e.I("Bluetooth-Headset","","Viele Bluetooth-Headsets klingen schlecht, sobald das Mikrofon an ist. Ein Headset mit Kabel oder USB ist besser",m)),r.push(e.I("Nichts zu hören?","","Lautstärke am Computer prüfen und oben das richtige Gerät wählen. Neu angesteckte Geräte erscheinen nach dem Neustart von LeitWerk",m)),r}function nr(e){const n=H(),t=Ye(),r=qe(),i=Te().modell,s=_e.find(c=>c.name===i),a=f.ram?At(f.ram):null,l=`${s?`${en[s.stufe]}: `:""}${i}${f.ram?` · dein PC: ${f.ram} GB Arbeitsspeicher${a?`, passend: ${en[a]}`:""}`:""}`,u=b?f.ki===void 0?{chip:i,dot:m}:L(i)?{chip:"bereit",dot:S}:{chip:"noch nicht geladen",dot:v}:{chip:C,dot:m},o=f.piper?.length??0,d=Qe.find(c=>c.name===n.modell);return[e.H("Telefon"),e.T("Ich nehme Notrufe an","notrufe",!0,"Aus: Bei dir klingelt kein Notruf (z. B. wenn du nur den Funk machst)"),e.T("Ich nehme die KT-Hotline an","kthot",!0,"Bestellungen von Krankentransporten"),e.T("Ich nehme Überstellungen an","ueberst",!0,"Anrufe von Krankenhäusern, die einen Patienten verlegen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Aus: Du tippst deine Fragen"),e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer. Je Gerät eine Taste: Tastatur, Joystick"),e.T("Erkannten Text gleich abschicken","autosend",!0,"Aus: Du kannst den Text vor dem Abschicken noch ändern"),e.T("Freisprechen (ohne Sprechtaste)","freispr",!1,"Der Anrufer hört dich, sobald du sprichst – nur mit Headset, sonst hört er sich selbst"),e.T("Anrufer vorlesen","vorl",!0,"Aus: Du liest nur mit, was der Anrufer sagt"),e.T("Telefonklang","klang",!0,"Der Anrufer klingt wie am Telefon – über Handy (manchmal mit Aussetzern) oder Festnetz. Nur mit Gemini"),e.S("Hintergrundgeräusche","hgr",["Aus","Dezent","Realistisch"],"Dezent","Was man beim Anrufer hört: Straße, Wohnung, Wind, Stimmengewirr, Hund, Hupe … – passend zum Notfall. Nur mit Gemini"),e.T("Knopf „Gespräch exportieren“","gexp",!1,"Speichert ein Gespräch als Datei – zum Melden von Fehlern"),e.H("Funk"),e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Spricht in die Gruppe, die am Funkgerät gewählt ist. Je Gerät eine Taste: Tastatur, Joystick"),e.K("Eigene Funktaste: normale Gruppe","kFunkN","–","Nur wenn du für jede Gruppe eine eigene Taste willst"),e.K("Eigene Funktaste: RD-NOE-09","kF09","–","Gruppe für Großeinsätze"),e.K("Eigene Funktaste: RD-NOE-10","kF10","–","Zweite Gruppe für Großeinsätze"),e.T("Funk vorlesen","fvorl",!0,"Aus: Du liest die Funksprüche nur mit"),e.T("Funk-Klang","fklang",!0,"Stimmen klingen blechern wie im echten Funk"),e.T("Echte Disponenten hören","echteD",!0,"Nur im Multiplayer"),e.T("Echte Piloten hören","echteP",!0,"Nur im Multiplayer"),e.T("Funkmeldungen manchmal unvollständig","unvoll",!0,"Wie im echten Leben: Manchmal fehlt etwas, dann fragst du nach"),e.T("Funk-Aufnahmen an Fehlerberichte anhängen","sfAufn",!1,"Die letzten 10 eigenen Funksprüche – hilft, die Spracherkennung zu verbessern"),e.H("KI – wer spricht Anrufer und Fahrzeuge?"),e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet. Lokal: läuft auf deinem PC. Fällt Gemini aus, springt die lokale KI ein"),e.B("Gemini",[{l:"Einrichten …",sub:"gemini"},g("Testen",F)],"Kostenloser Schlüssel von Google – er bleibt nur auf deinem PC. Die Gespräche gehen an Google",t?{chip:"bereit",dot:S}:r?{chip:"Schlüssel nicht geprüft",dot:v}:{chip:"nicht eingerichtet",dot:m}),e.T("Gemini versteht den Funk","gfunk",!1,"Test: kennt alle Fahrzeuge, schreibt Rufnamen richtig"),e.T("Fahrzeuge sprechen mit Gemini","gfzg",!1,"Jedes Fahrzeug mit eigener Stimme (immer an, wenn Gemini die Anrufer spielt)"),R(e),e.B("Lokale KI: Modell",[{l:"Wählen …",sub:"modelle"}],l,u),e.T("Lokale KI verwenden","lokal",!0,"Aus: Die Anrufer antworten mit vorbereiteten Sätzen"),e.T("Lokale KI beim Beenden schließen","olbeend",!0),e.T("Schnelles Gespräch (Test)","schnell",!1,"Anrufer fängt früher zu sprechen an"),e.B("Ausprobieren",[g("Testanruf",async()=>fe()==="gemini"&&r?F():`Anrufer: „${(await T()).antwort}“`),g("Wie schnell?",async()=>{if(fe()==="gemini"&&r)return F();const{s1:c,s2:h}=await T();return`${h<=5?"Flüssig – passt gut":h<=10?"Brauchbar":h<=18?"Eher langsam – ein kleineres Modell wäre flüssiger":"Zu langsam – bitte ein kleineres Modell"}: erste Wörter nach ${ge(c)} s, fertig nach ${ge(h)} s`},{},x)],"Ein kurzes Probegespräch ohne Spiel (das erste dauert länger)"),e.H("Stimmen und Spracherkennung"),e.B("Stimmen",[{l:"Wählen …",sub:"piper"}],"Je mehr Stimmen, desto abwechslungsreicher klingen Anrufer und Fahrzeuge (Piper, läuft auf deinem PC)",b?f.piper===void 0?{chip:G,dot:m}:o?{chip:`${o} geladen`,dot:S}:{chip:"Computerstimme",dot:v}:{chip:C,dot:m}),e.R("Sprechtempo","tempo",70,140,5,100,c=>`${c} %`),e.B("Spracherkennung",[{l:"Wählen …",sub:"whisper"}],"Versteht, was du sagst (Whisper, läuft auf deinem PC)",b?f.whisper===void 0?{chip:G,dot:m}:f.whisper.includes(n.modell)?{chip:d?d.label.split(/\s+–\s+/)[0]:"bereit",dot:S}:{chip:"noch nicht geladen",dot:v}:{chip:C,dot:m}),e.B("Alles in Ruhe einrichten",[{l:"Zum Einrichten",go:["platz","einrichten"]}],"Schritt für Schritt mit Probeanruf")]}let Ne=null;function tr(e){const n=Gi(),t=(u,o)=>[u,o(n.heute),o(n.woche),o(n.gesamt)],r=u=>o=>ji(o[u]),i=u=>o=>String(o[u]),s=[e.H("Spielzeit"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("In LeitWerk (mit Menüs)",r("ges")),t("Disponiert",r("dispo")),t("Als Pilot",r("pilot")),t("davon geflogen",r("flug"))]),e.H("Selbst disponiert"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Notfälle",i("nf")),t("Krankentransporte (KT)",i("kt")),t("Überstellungen (SEK)",i("sek")),t("Anrufe angenommen",i("anrufe"))])],a=["transport",...Mi].filter(u=>(n.gesamt.ende[u]??0)>0);a.length&&s.push(e.H("Wie deine Notfälle ausgingen"),e.TAB(["","Heute","Diese Woche","Gesamt"],a.map(u=>t(es[u],o=>String(o.ende[u]??0))))),(n.gesamt.pilot>0||n.gesamt.pEins+n.gesamt.pUeb>0)&&s.push(e.H("Als Pilot"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Einsätze geflogen",i("pEins")),t("Überstellungen geflogen",i("pUeb"))]));const l=n.monate.filter(u=>u.std>0);return l.length&&s.push(e.H("Stunden je Monat"),e.TAB(["Monat","Stunden"],l.map(u=>[new Date(`${u.monat}-01T12:00:00`).toLocaleDateString("de-AT",{month:"long",year:"numeric"}),u.std.toLocaleString("de-AT",{maximumFractionDigits:1})]))),s.push(e.I("Gezählt","auf diesem Rechner",`Die Werte gehen auch in dein Discord-Konto. Gezählt wird seit dem Update auf 1.0.2-beta · ${n.gesamt.tage} Spieltag${n.gesamt.tage===1?"":"e"}. Nach 10 Minuten ohne Maus und Tastatur zählt die Zeit nicht weiter (als Pilot zählt sie, solange der Flugsimulator verbunden ist).`,m)),s}function rr(e){const n=pt()?tr(e):[e.H("Deine Werte"),...Rn(e),e.I("Gezählt","nur auf diesem Rechner","LeitWerk zählt schon mit. Sobald du dich anmeldest, siehst du hier deine Werte, auch die bisherigen",m)];return n.push(e.H("Anonyme Statistik an LeitWerk"),xn(e),e.B("Was wird gesendet?",[g("Zeigen",async()=>{const t=Lt()??ns(await dt().catch(()=>"?")),r=document.createElement("pre");return r.style.cssText="white-space: pre-wrap; font-size: 13px; margin: 0; max-height: 60vh; overflow: auto;",r.textContent=`${Lt()?"Zuletzt gesendet:":"So sieht die Nachricht für heute aus (noch nicht gesendet):"}

${JSON.stringify(t,null,2)}`,xt({title:"Anonyme Spielstatistik",body:r,actions:[{label:"Schließen",kind:"primary"}]}),""})],"Genau diese Daten – einmal pro Stunde die Summen des Tages")),n}function Rn(e){if(pt())return[e.B("Discord-Konto",[g("Mein Konto",()=>Bt())],"Tickets und Spielwerte gehen automatisch in dein Konto",{chip:xi(),dot:S})];const n=!!Oi();return[e.B("Discord-Konto",[g(n?"Code zeigen":"Mit Discord anmelden",()=>Bt())],"Stand und Antworten zu deinen Tickets sehen, Dienstgrade, Abzeichen und Erfolge sammeln. Freiwillig",{chip:n?"wartet auf den Browser":"nicht verbunden",dot:n?v:m})]}function ir(e){if(!Ne||Date.now()-Ne.um>5e3){const i=Ne?.ok;mi().then(s=>{Ne={ok:s,um:Date.now()},s!==i&&z()})}const n=pi(),t=Ne?.ok,r=[e.H("Discord-Konto"),...Rn(e),e.B("Discord-Server",[g("Beitreten",()=>ts(js))],"Fragen stellen, Mitspieler finden und Neuigkeiten lesen"),e.H("Anzeige in Discord"),e.T("In Discord zeigen, dass ich LeitWerk spiele","discord",!0,"Freunde sehen „Spielt LeitWerk“ in deinem Profil und in der Mitgliederliste"),e.T("Details zeigen","discordDetails",!0,"Dienstgrad, Rolle, Funkgruppe, offene Einsätze und Spieltyp – nie Adressen, Namen oder Codes")];return n?t===void 0?r.push(e.I("Verbindung",G,"",m)):t?r.push(e.I("Verbindung","verbunden","Discord zeigt jetzt „Spielt LeitWerk“",S)):r.push(e.I("Verbindung","Discord läuft nicht",ht()?"Discord (Programm, nicht im Browser) auf diesem Rechner starten – LeitWerk verbindet sich dann von selbst (spätestens nach 30 Sekunden)":"Nur im installierten Programm",v)):r.push(e.I("Verbindung","aus","Eingeschaltet erscheint es nach wenigen Sekunden",m)),r.push(e.I("Tipp","","Ganz ausschalten geht auch in Discord: Einstellungen › Aktivitätsprivatsphäre",m)),r}function sr(e){return[e.T("Klingelton bei Anrufen","klingel",!0),e.T("Funk-Piep, wenn ein Fahrzeug ruft","fpiep",!0),e.T("Ton bei Abzeichen und Erfolgen","erfolgTon",!0),e.R("Lautstärke der Töne","tlaut",0,100,5,80,n=>`${n} %`),e.H("Welcher Ton wann?"),...P(e),e.H("Eigene Tondateien"),..._(e)]}function ar(e){const n=[],t=hi();t.length||n.push(e.I("Gespeicherte Anordnungen","noch keine","Eigene Anordnungen speicherst du im Spiel unter „Anordnung“ – oder lädst sie unten aus einer Datei",m));for(const r of t)n.push(e.IT(r.name,r.fenster.length?`Hauptfenster + ${r.fenster.length} weitere${r.fenster.length>1?"":"s"} Fenster`:"Hauptfenster","","",{btns:[g("Übernehmen",async()=>{if(rs())return await is(r),"Übernommen";if(!ss(r.haupt))throw new Error("Diese Anordnung ist beschädigt. Lösche sie und lade sie neu.");return localStorage.setItem(as,JSON.stringify(r.haupt)),r.fenster.length?"Gilt beim nächsten Spielstart (ohne Nebenfenster)":"Gilt beim nächsten Spielstart"}),g("Als Datei …",async()=>await ve(`leitwerk-anordnung-${r.name}.json`,JSON.stringify(r,null,1),{name:"Anordnung",extensions:["json"]})?"Gespeichert":"Abgebrochen"),g("Löschen",()=>(fi(r.name),"Gelöscht"),{cfm:`„${r.name}“ löschen?`})]}));return n.push(e.B("Aus Datei",[ae("Anordnung laden …",".json,application/json",async r=>{const i=await dn(r),s=ls(i);return Fn("Anordnungen",cn(r.name,"json"),i),`„${s.name}“ übernommen`})],"Zum Beispiel von einem Freund")),n}const fn=e=>e.name?.trim()||e.id;function lr(e){const n=vn(!0).slice().sort((a,l)=>fn(a).localeCompare(fn(l),"de")),t=n.filter(a=>!Kn(a.id)),r=a=>{const l=new Set(a.varianten.map(u=>Ci(u)));return l.size===1&&l.has("NA")?"ja":l.has("NA")?"teils":[...l].sort((u,o)=>nn(o)-nn(u))[0]==="RS"?"nein":`bis ${[...l].sort((u,o)=>nn(o)-nn(u))[0]}`},i=a=>`${Kn(a.id)?zt(a.id)?"eingebaut, geändert":"eingebaut":"eigener"}${Ii(a.id)?"":" · aus"}`,s=n.map(a=>a.id);return[e.TAB(["Fall","Art","Notarzt","Herkunft"],n.map(a=>[fn(a),a.spezial?"besonderer Anruf":"Notfall",r(a),i(a)]),{suche:"Fälle durchsuchen …",neu:"Neuer Fall",anzahl:`${E(n.length)} Fälle · ${E(t.length)} eigene`,edit:!0,ding:"Fall",oeffnen:a=>ci(s[a]),neuZiel:"neuerFall",hint:"Stift öffnet den Fall-Editor (Telefonat, Abfrage, Ausgänge, Krankenhaus)"}),e.B("Prüfen",[g("Alle Fälle prüfen",()=>{const a=vn(!0),l=os(p.schema,a);if(!l.length)return`Alle ${E(a.length)} in Ordnung`;const u=new Set(l.map(d=>d.fall)),o=l[0];throw new Error(`${l.length} Problem${l.length===1?"":"e"} in ${u.size} Fäll${u.size===1?"":"en"} – z. B. ${o.fall}${o.variante?` (${o.variante})`:""}: ${o.fehler}`)})],"Telefonat, Verlauf, Krankenhaus stimmig?"),e.B("Import & Export",[ae("Importieren …",".json,application/json",async a=>{const l=await dn(a),u=us(l,!1);if(!u.neu&&!u.ersetzt)throw new Error(u.fehler[0]??"Keine Fälle in der Datei");return Fn("Fälle",cn(a.name,"json"),l),`${u.neu} neu, ${u.ersetzt} ersetzt${u.fehler.length?`, ${u.fehler.length} übersprungen (${u.fehler[0]})`:""}${u.gespeichert?"":ds}`}),g("Exportieren …",async()=>{const a=vn(!0),l=a.filter(d=>!Kn(d.id)||zt(d.id)),u=(l.length?l:a).map(d=>d.id);return await ve(`leitwerk-faelle-${new Date().toISOString().slice(0,10)}.json`,cs(u),{name:"Fallpaket",extensions:["json"]})?`${u.length} ${l.length?"eigene/geänderte ":""}Fälle exportiert`:"Abgebrochen"})],"Fallpakete (JSON) – exportiert werden die eigenen und geänderten Fälle")]}function or(){const e=p.settings.stufen.map(n=>({...n}));for(const n of Ni())e.some(t=>t.stufe===n)||e.push(yi(n)??Fi(n));return e}const ur=Object.keys(Ce).map(e=>Ce[e]),dr=St.map(e=>Tn[e]);function gn(e){const n=structuredClone(p.settings);e(n),p.setSettings(n),wt.call("neuPlanen").catch(()=>{})}const On=e=>e.toUpperCase().replace(/\s+/g,""),cr=()=>new Set([...Ms.map(e=>e.typ),...Gs,...p.list("vehicles").flatMap(e=>[e.typ,e.kategorie]),...Ln().stufen.flatMap(e=>xs(e).flat())].map(On)),mn=e=>Ln().stufen.find(n=>n.stufe===e);function hr(e){const n=or(),t=i=>[i.stufe,i.rettungsmittel||"– (Weitergabe)",i.nfsErforderlich?"ja":"nein",Ce[i.notarzt]??i.notarzt,i.sondersignal?"ja":"nein",Tn[i.kategorie]??i.kategorie,`${i.transportProzent} %`],r=[e.T("Rendezvous RTW – NEF","rdv",!0,"NEF mehr als 15 min entfernt: RTW fährt los und trifft das NEF unterwegs"),e.N("Toleranz für besser passende Rettungsmittel","tol",5,"min"),e.H("Stufen-Zuordnung")];return te.alarmierung&&r.push(e.I("Nicht gespeichert",te.alarmierung,"",ln)),r.push(e.TAB(["Stufe","Rettungsmittel","NFS","Notarzt","Signal","Kategorie","Transport"],n.map(t),{edit:!0,neu:"Neue Stufe",ding:"Stufe",typen:["text","text","tog",["sel",ur],"tog",["sel",dr],"num"],hint:"„>“ trennt die Ränge, „/“ heißt gleichwertig. Ein schlechter passendes Rettungsmittel kommt nur, wenn das bessere mehr als die Toleranz länger braucht.",kennung:i=>n[i]?.stufe,zeileVon:i=>n.findIndex(s=>s.stufe===i),fehler:()=>te.alarmierung,fehlerWeg:()=>void delete te.alarmierung,loeschKnopf:i=>{const s=n[i]?.stufe;return mn(s)?{l:"Auf Standard",cfm:`Stufe „${s}“ auf Standard zurücksetzen? Das gilt sofort für alle im Spiel.`}:{}},standard:()=>gn(i=>{const s=Ln();i.rendezvous=s.rendezvous,i.toleranzMin=s.toleranzMin,i.stufen=i.stufen.map(a=>mn(a.stufe)??a)}),speichern:(i,s)=>He("alarmierung",()=>{const a=i>=0?n[i]:void 0,l=(s[0]??"").trim();if(!l)throw new Error("Bitte einen Namen für die Stufe eingeben");if(n.some(c=>c.stufe===l&&c!==a))throw new Error(`Die Stufe „${l}“ gibt es schon`);const u=(s[1]??"").trim(),o=/^–|weitergabe/i.test(u)?[]:u.split(/[>/]/).map(c=>c.trim()).filter(c=>c&&!cr().has(On(c)));if(o.length)throw new Error(`Fahrzeugtyp „${o.join("“, „")}“ unbekannt – es gibt z. B. RTW, RTW-C, KTW, NEF und NAH`);const d={stufe:l,rettungsmittel:/^–|weitergabe/i.test(u)||!u?"":u.toUpperCase().replace(/\s+/g,""),nfsErforderlich:s[2]==="ja",notarzt:Object.keys(Ce).find(c=>Ce[c]===s[3])??a?.notarzt??"nein",sondersignal:s[4]==="ja",kategorie:St.find(c=>Tn[c]===s[5])??a?.kategorie??"dringend",transportProzent:Math.max(0,Math.min(100,Math.round(parseFloat(String(s[6]).replace(",","."))||0)))};gn(c=>{const h=a?c.stufen.findIndex(k=>k.stufe===a.stufe):-1;h>=0?c.stufen[h]=d:c.stufen.push(d)})}),loeschen:i=>He("alarmierung",()=>{const s=n[i];if(!s)return;const a=mn(s.stufe);gn(l=>{a?l.stufen=l.stufen.map(u=>u.stufe===s.stufe?{...a}:u):l.stufen=l.stufen.filter(u=>u.stufe!==s.stufe)})})})),r}async function He(e,n){let t=!0;try{await n(),delete te[e]}catch(r){t=!1,te[e]=De(r),console.warn("Hauptmenü speichern",r)}return B(),t}const fr={stations:"ds",vehicles:"fz",hospitals:"kh",pois:"poi",templates:"ev",codes:"code"},je=e=>`${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}`;async function Ze(e,n,t){const r=e.trim();if(n&&r===(t??"").trim())return{lat:n.lat,lon:n.lon};if(!r)throw new Error("Bitte die Lage angeben (Breite, Länge oder eine Adresse)");const i=r.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)??r.match(/^(-?\d+(?:,\d+)?)\s*[;\s]\s*(-?\d+(?:,\d+)?)$/);if(i){let a=Number(i[1].replace(",",".")),l=Number(i[2].replace(",","."));const u=d=>d>=44&&d<=52,o=d=>d>=7&&d<=21;if(!u(a)&&u(l)&&o(a)&&([a,l]=[l,a]),!u(a)||!o(l))throw new Error(`Koordinate ${r} liegt außerhalb des Kartengebiets`);return{lat:a,lon:l}}const s=(await Rs(r,1).catch(()=>[]))[0];if(!s)throw new Error(`„${r}“ nicht gefunden – bitte Koordinaten angeben (Breite, Länge)`);return{lat:s.lat,lon:s.lon}}const Hn=new Map;function gr(e,n){const t=new Map(yn()[e].map((i,s)=>[i.id,s]));if(!n.some(i=>i.herkunft!=="standard"&&t.has(i.id)))return n;const r=i=>t.get(i.id)??t.size;return n.slice().sort((i,s)=>r(i)-r(s))}function jn(e,n,t){const r=Mt(_n[`tq_${t}`]??"").trim(),i=Hn.get(e);if(i&&i.stand===V&&i.q===r)return i.d;const s=gr(e,p.list(e));let a=s,l;if(s.length<=2e3)l=s.map(n);else{const o=[];l=[];for(const d of s){const c=n(d);if(!(r&&!Mt(c.join(" ")).includes(r))&&(o.push(d),l.push(c),o.length>=200))break}a=o}const u={recs:a,rows:l,gesamt:s.length};return Hn.set(e,{stand:V,q:r,d:u}),u}const mr=(e,n)=>e.recs.length<e.gesamt?`${E(e.gesamt)} ${n} · ${E(e.recs.length)} gezeigt – Suche zeigt mehr`:`${E(e.gesamt)} ${n}`;function pr(e,n){return e.B("Import & Export",[{l:"CSV importieren …",imp:!0},g("Exportieren …",async()=>{const t=hs(n,p.list(n),p.list("stations"));return await ve(`leitwerk_${fs[n]}.csv`,t)?`${Nn[n]} exportiert`:"Abgebrochen"})],"CSV-Dateien · erst prüfen, dann ergänzen oder ersetzen · Vorlage und Beispiel liegen in Dokumente/LeitWerk")}function ye(e,n,t,r){const i=jn(t,r.zeile,n),s=[];return te[n]&&s.push(e.I("Nicht gespeichert",te[n],"",ln)),s.push(e.TAB(r.cols,i.rows,{...r.x,edit:!0,anzahl:mr(i,r.wort),kennung:a=>i.recs[a]?.id,zeileVon:a=>i.recs.findIndex(l=>l.id===a),fehler:()=>te[n],fehlerWeg:()=>void delete te[n],speichern:async(a,l)=>{let u="";return await He(n,async()=>{const d=a>=0?i.recs[a]:void 0,c=await r.bauen(d,l.map(h=>String(h??"")),a>=0?i.rows[a]:void 0);p.upsert(t,c),u=c[0]?.id??""})&&u},loeschHinweis:a=>i.recs[a]?wt.loeschHinweis(t,i.recs[a].id):"",loeschen:a=>He(n,()=>{const l=i.recs[a];l&&p.remove(t,l.id)})})),s.push(pr(e,t)),s.push(...kr(e,t)),s}function kr(e,n){const t=p.geloescht(n).length,r=p.geaendert(n).length;if(!t&&!r)return[];const i=[],s=(a,l,u)=>()=>{const{ids:o,vergeben:d}=p.zurueckholbar(n,a);if(l(),!d.length)return u;const c=d.slice(0,3).join(", ")+(d.length>3?` und ${E(d.length-3)} weitere`:"");return`${o.size?`${u}, außer`:"⚠ Nicht möglich:"} ${c}. Den Funkrufnamen trägt schon ein anderes Fahrzeug: zuerst dieses umbenennen oder löschen`};return t&&i.push(g(`Gelöschte wieder anzeigen (${E(t)})`,s("geloescht",()=>p.restoreHidden(n),"Wieder da"),{cfm:`Gelöschte mitgelieferte ${Nn[n]} zurückholen (${E(t)})?${n==="stations"?" Ihre Fahrzeuge kommen mit zurück.":""}`})),r&&i.push(g(`Eigene Änderungen verwerfen (${E(r)})`,s("geaendert",()=>p.aenderungenVerwerfen(n),"Wieder wie mitgeliefert"),{cfm:`Geänderte mitgelieferte ${Nn[n]} auf Standard zurücksetzen (${E(r)})?${n==="hospitals"?" Das gilt auch für die KH-Aufnahme dieser Häuser.":""} Was du selbst angelegt hast, bleibt.`})),[e.B("Mitgelieferte Daten",i,"Holt zurück, was mit LeitWerk mitkommt")]}const Fe=(e,n,t)=>({id:e?.id??p.newId(fr[n]),hinweis:t.trim(),herkunft:e?.herkunft==="import"?"import":"manuell",herkunftDetail:e?.herkunftDetail}),q=(e,n,t)=>!n||(e[t]??"")!==(n[t]??"");function br(e){const n=p.list("stations"),t=new Map(n.map(s=>[s.id,s.name])),r=s=>`${s.typ}${s.aufbau==="gross"&&s.typ!=="RTW-C"?" (groß)":""}`,i=s=>s.ersatzFuer?`nur bei Flugverbot (Ersatz für ${s.ersatzFuer})`:Ps(s.dienstplan);return ye(e,"fahrzeuge","vehicles",{cols:["Funkrufname","Kurzname","Kategorie","Typ","Dienststelle","Dienstplan","Aktiv"],wort:"Fahrzeuge",zeile:s=>[s.funkrufname,s.kurzname,s.kategorie,r(s),t.get(s.dienststelleId)??"⚠ fehlt",i(s),s.aktiv?"ja":"nein",s.nachtflug?"ja":"nein",s.ersatzFuer??"",s.hinweis??""],x:{suche:"Fahrzeug suchen …",neu:"Neues Fahrzeug",ding:"Fahrzeug",typen:["text","text",["sel",[...Nt]],"text","text","plan","tog"],vorgabe:["","","","","","","ja"],extra:[["Nachtflug","tog","nein"],["Ersatz für","text",""],["Hinweis","text",""]]},bauen:(s,a,l)=>{const u=a[0].trim();if(!u)throw new Error("Bitte einen Funkrufnamen eingeben");const o=!s||q(a,l,0)?p.list("vehicles").find($=>$.id!==s?.id&&$.funkrufname.trim().toLowerCase()===u.toLowerCase()):void 0;if(o)throw new Error(`Funkrufname „${u}“ gibt es schon (${[o.kurzname,t.get(o.dienststelleId)].filter(Boolean).join(", ")||o.typ})`);const d=Nt.includes(a[2])?a[2]:s?.kategorie??"RTW";let c=s?.dienststelleId??"";if(q(a,l,4)||!s){const $=a[4].trim().toLowerCase(),ne=n.filter(Y=>Y.name.trim().toLowerCase()===$);if(!ne.length)throw new Error(`Dienststelle „${a[4]}“ gibt es nicht`);if(ne.length>1&&!ne.some(Y=>Y.id===c))throw new Error(`Dienststelle „${a[4]}“ gibt es mehrmals – bitte im Spiel unter Daten zuordnen`);c=ne.some(Y=>Y.id===c)?c:ne[0].id}let h=a[3].replace(/\s*\(groß\)\s*$/,"").trim(),k=s?.aufbau;s&&!q(a,l,3)?h=s.kategorie===d?s.typ:d:q(a,l,3)&&(k=/\(groß\)\s*$/.test(a[3])?"gross":void 0),h||(h=d);let A=s?.dienstplan;if(!s||q(a,l,5)){const $=gs(a[5]);if($.fehler)throw new Error($.fehler);A=$.plan}const D={...s??{},...Fe(s,"vehicles",a[9]??""),funkrufname:u,kurzname:a[1].trim(),kategorie:d,typ:h,dienststelleId:c,aktiv:a[6]==="ja",nachtflug:a[7]==="ja",dienstplan:A??[]};k?D.aufbau=k:delete D.aufbau;const Z=(a[8]??"").trim();(Z||s?.ersatzFuer!==void 0)&&(D.ersatzFuer=Z);const he=[D];if(D.typ.toUpperCase()==="RTW-C"){D.typ="RTW-C",D.aufbau="gross";for(const $ of p.list("vehicles"))$.id!==D.id&&$.dienststelleId===D.dienststelleId&&$.typ.trim().toUpperCase()==="RTW-C"&&he.push({...$,typ:"RTW",aufbau:"gross"})}return he}})}function wr(e){const n=new Map;for(const r of p.list("vehicles"))n.set(r.dienststelleId,(n.get(r.dienststelleId)??0)+1);const t=[...new Set([...di,...p.list("stations").map(r=>r.typ).filter(Boolean)])];return ye(e,"dienststellen","stations",{cols:["Name","Typ","Ort","Bezirk","Fahrzeuge"],wort:"Dienststellen",zeile:r=>[r.name,r.typ,r.ort,r.bezirk,String(n.get(r.id)??0),r.adresse??"",je(r),r.hinweis??""],x:{suche:"Dienststelle suchen …",neu:"Neue Dienststelle",ding:"Dienststelle",loeschKnopf:r=>{const i=jn("stations",()=>[],"dienststellen").recs[r],s=i&&n.get(i.id)||0;return s?{cfm:`Dienststelle „${i.name}“ löschen? ${s===1?"Auch das eine Fahrzeug":`Auch die ${E(s)} Fahrzeuge`} dieser Dienststelle ${s===1?"wird":"werden"} gelöscht. Das gilt sofort für alle im Spiel.`}:{}},typen:["text",["sel",t],"text","text","fix"],extra:[["Adresse","text",""],["Lage","lage",""],["Hinweis","text",""]]},bauen:async(r,i,s)=>{const a=i[0].trim();if(!a)throw new Error("Bitte einen Namen eingeben");const l=await Ze(i[6]||(r?"":i[5]),r,s?.[6]);return[{...r??{},...Fe(r,"stations",i[7]??""),name:a,typ:i[1]||"Rettungsdienst",organisation:r?.organisation??"",ort:i[2].trim(),bezirk:i[3].trim(),adresse:(i[5]??"").trim(),lat:l.lat,lon:l.lon}]}})}const Sr=new Map(Pr.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),zr=new Map(Rr.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Zn=(e,n,t)=>e.split(/\s*[;,]\s*/).map(r=>r.trim()).filter(Boolean).map(r=>{const i=n.get(r.toLowerCase());if(!i)throw new Error(`${t} „${r}“ gibt es nicht`);return i});function Ar(e){return ye(e,"krankenhaeuser","hospitals",{cols:["Name","Kurzname","Ort"],wort:"Krankenhäuser",zeile:n=>[n.name,n.kurzname,n.ort,je(n),ks(n.zufahrt),bs(n.landeplatz),(n.einrichtungen??[]).map(t=>ws(t)?.name??t).join(", "),(n.akutAus??[]).map(t=>Ss(t)?.name??t).join(", "),"",n.hinweis??""],x:{suche:"Krankenhaus suchen …",neu:"Neues Krankenhaus",ding:"Krankenhaus",typen:["text","text","text"],extra:[["Lage","lage",""],["Rettungszufahrt","text",""],["Hubschrauberlandeplatz","text",""],["Einrichtungen","einr",""],["Akut-Bereiche aus","text",""],["Aufnahme bei Notfällen","khlink",""],["Hinweis","text",""]],hint:"„Akut-Bereiche aus“ mit Komma getrennt · Öffnungszeiten der Akut-Bereiche unter KH-Aufnahme"},bauen:async(n,t,r)=>{const i=t[0].trim();if(!i)throw new Error("Bitte einen Namen eingeben");const s=await Ze(t[3],n,r?.[3]),a={...n??{},...Fe(n,"hospitals",t[9]??""),name:i,kurzname:t[1].trim(),ort:t[2].trim(),lat:s.lat,lon:s.lon};if((!n||q(t,r,6))&&(a.einrichtungen=Zn(t[6],Sr,"Einrichtung")),(!n||q(t,r,7))&&(a.akutAus=Zn(t[7],zr,"Akut-Abteilung")),!n||q(t,r,4)){const l=ms(t[4]);if(t[4].trim()&&!l)throw new Error("Zufahrt: bitte so angeben: einfahrt=48.41296,15.61544; p=48.41247,15.61458");a.zufahrt=l}if(!n||q(t,r,5)){const l=ps(t[5]);if(t[5].trim()&&!l)throw new Error("Landeplatz: bitte Koordinaten („48.41210,15.61480“) oder „kein“ angeben");a.landeplatz=l}return delete a.abteilungen,delete a.bereiche,[a]}})}function Er(e){const n=t=>Os(t).map(Hs).join(", ");return ye(e,"pois","pois",{cols:["Name","Kategorien","Ort"],wort:"Orte",zeile:t=>[t.name,n(t),t.ort,je(t),t.hinweis??""],x:{suche:"Ort suchen …",neu:"Neuer Ort",ding:"Ort",typen:["text","text","text"],extra:[["Lage","lage",""],["Hinweis","text",""]],hint:"Kategorien mit Komma getrennt, z. B. „Pflegeheim, Schule“"},bauen:async(t,r,i)=>{const s=r[0].trim();if(!s)throw new Error("Bitte einen Namen eingeben");const a=await Ze(r[3],t,i?.[3]);let l=t?.typ??"";if(!t||q(r,i,1)){const o=[],d=[];for(const c of r[1].split(/\s*[;,]\s*/).map(h=>h.trim()).filter(Boolean)){const h=zs.find(k=>!k.liste&&(k.key===c.toLowerCase()||k.label.toLowerCase()===c.toLowerCase()));h?o.push(h.key):d.push(c)}l=As(o,d.join(", "))}return[{...t??{},...Fe(t,"pois",r[4]??""),name:s,typ:l,ort:r[2].trim(),lat:a.lat,lon:a.lon}]}})}const Tr=["nach Stufe","ja","nein"];function vr(e){return ye(e,"vorlagen","templates",{cols:["Code","Adresse","Meldung"],wort:"Vorlagen",zeile:n=>[n.code,n.adresse,n.meldung,je(n),n.patientAlter==null?"":String(n.patientAlter),n.transport==null?"nach Stufe":n.transport?"ja":"nein",n.hinweis??""],x:{suche:"Vorlage suchen …",neu:"Neue Vorlage",ding:"Vorlage",typen:["text","text","text"],extra:[["Lage","lage",""],["Patient Alter","text",""],["Transport",["sel",Tr],"nach Stufe"],["Hinweis","text",""]]},bauen:async(n,t,r)=>{const i=t[0].trim();if(!i)throw new Error("Bitte einen Code eingeben");const s=!!En().length&&!Es(i),a=await Ze(t[3]||(n&&!q(t,r,1)?"":t[1]),n,r?.[3]),l=t[4].trim();if(l&&!Number.isFinite(Number(l)))throw new Error(`Alter „${l}“ ist keine Zahl`);const u={...n??{},...Fe(n,"templates",t[6]??""),code:i,adresse:t[1].trim(),meldung:t[2].trim(),lat:a.lat,lon:a.lon,patientAlter:l===""?null:Number(l),transport:t[5]==="ja"?!0:t[5]==="nein"?!1:null};return s?pe(`Gespeichert, aber den Code „${i}“ gibt es in der geladenen Codeliste nicht – so kommt die Vorlage im Spiel nicht vor`,"error"):p.schema&&u.patientAlter!==null&&!yt(p.schema,i,Math.random,{alter:u.patientAlter})&&yt(p.schema,i)&&pe(`Gespeichert, aber der Code „${i}“ passt nicht zum Alter ${u.patientAlter} – der Patient bekommt im Spiel ein anderes Alter`,"error"),[u]}})}function Kr(e){const n=En(),t=$e("notruf"),r=t?t.replace(/\.(json|csv|txt)$/i,""):null,i=p.schema?Object.keys(p.schema.kapitel).length:new Set(n.map(d=>d.gruppenname)).size,s=gt(),a=p.ktSatzRoh?p.ktSatzRoh.name||"Eigener Satz":null,l=r?`Eigene Datei: ${r}`:"LeitWerk-Codesystem (eingebaut)",u=a?`Eigene Datei: ${a}`:"LeitWerk-Transportcodes (eingebaut)",o=d=>d.gruppe?`${d.gruppe} - ${d.gruppenname}`:d.gruppenname;return[e.I("Notruf (RD)",l,`${E(n.length)} Codes in ${i} Kapiteln${p.schema?", mit Abfrage":""}`,n.length?S:v),e.I("Krankentransport & Überstellung (KT/SEK)",u,`${E(s.length)} Codes, mit KT-Abfrage`,s.length?S:v),e.B("Eigene Codes & Abfrage",[{l:"Notruf (RD)",go:["real","notruf"]},{l:"KT/SEK",go:["real","ktsek"]}],"Unter Eigene Dateien hochladen und umschalten – jeder Spieler selbst"),e.S("Codeliste","codeart",["Notruf (RD)","KT/SEK"],"Notruf (RD)"),e.TAB(["Code","Name","Kategorie","Kapitel"],n.map(d=>[d.code,d.beschreibung,d.stufe,o(d)]),{suche:"Code suchen …",anzahl:`${E(n.length)} Codes · ${r??"LeitWerk-Codesystem"}`,when:d=>d("codeart","Notruf (RD)")==="Notruf (RD)"}),e.TAB(["Code","Name","Kapitel","Art"],s.map(d=>[d.code,d.name,d.kapitel,d.gruppe]),{suche:"Code suchen …",anzahl:`${E(s.length)} Codes · ${a??"LeitWerk-Transportcodes"}`,when:d=>d("codeart","Notruf (RD)")==="KT/SEK"})]}const Dr={alarmWache:"alarmiert auf der Wache",alarmFunk:"alarmiert über Funk"},Jn=e=>Js[e]??Dr[e]??e;function $r(e){return[e.H("Bedeutung · Nummer · Bezeichnung · Farbe · alarmierbar"),...p.settings.status.map((n,t)=>({t:"stat",label:Jn(n.key),key:"st"+(t+1),nr:n.nummer,nm:n.name,color:n.farbe,on:n.verfuegbar}))]}const pn=e=>e.replace(/\.(json|csv|txt)$/i,""),kn={notruf:"Eingebaut – LeitWerk-Codesystem",ktsek:"Eingebaut – LeitWerk-Transportcodes"},Lr={notruf:"Eine JSON-Datei mit Kapiteln, Fragen, Regeln und Codes – Aufbau wie die Beispieldatei",ktsek:"Eine JSON-Datei mit allen KT/SEK-Codes und ihren Bedingungen – Aufbau wie die Beispieldatei"},Je={notruf:{datei:"Beispiel Notruf.json",hint:"Kleines, vollständiges Beispiel (3 Kapitel) – zeigt den Aufbau. Oben in der Datei steht eine Anleitung für eine KI.",text:()=>_t,ki:()=>{const e=JSON.parse(_t).anleitung_fuer_ki??"";return Array.isArray(e)?e.join(`
`):e}},ktsek:{datei:"Beispiel KT-SEK.json",hint:"Die eingebauten KT/SEK-Codes als Beispiel – vollständig, weil jede Kombination genau einen Code braucht. Oben in der Datei steht eine Anleitung für eine KI.",text:Ai,ki:()=>Pi().join(`
`)}},Br=(e,n,t)=>`${e}

## Beispieldatei (${t})

\`\`\`
${n}
\`\`\`

## Mein Auftrag
Region: 
Worauf achten: 
`,Vn=(e,n,t)=>g("KI-Anleitung kopieren",async()=>(await navigator.clipboard.writeText(Br(e(),n(),t)),"Kopiert – in eine KI einfügen, unten Region und Wünsche ergänzen"));function Un(e,n,t,r,i,s){const a=`ak_${n}_${In[n]??0}`;Ot[a]=o=>{o!==r&&(on[n]={t:"wird umgeschaltet …",dot:m},B(),i(o).then(d=>on[n]={t:d,dot:S}).catch(d=>on[n]={t:De(bt(d)),dot:ln}).finally(()=>{In[n]=(In[n]??0)+1,Promise.all([se(),ie()]).finally(B)}))};const l=[e.L("Aktiv",a,t,r,s)],u=on[n];return u&&l.push(e.I("Rückmeldung",u.t,"",u.dot)),l}const qn=(e,n)=>b?e.B("Ordner",[g("Ordner öffnen",()=>Ft(n))],`Dokumente/LeitWerk/${n}`):e.B("Ordner",[],`Dokumente/LeitWerk/${n}`,{chip:C,dot:m}),Yn=e=>ae("Datei wählen …",".json,application/json",async n=>Ts(e,n.name,await dn(n)),se),Xn=e=>g("Beispieldatei herunterladen …",async()=>await ve(Je[e].datei,Je[e].text(),{name:"JSON-Datei",extensions:["json"]})?`Gespeichert: ${Je[e].datei}`:"Abgebrochen"),Qn=()=>g("Beispieldatei herunterladen …",async()=>await ve(Ee,Ct(yn()))?`Gespeichert: ${Ee}`:"Abgebrochen"),et=e=>{const n=p.namenTreffer(e);return n?`${E(e.length)} Ersetzungen aktiv, ${E(n)} davon kommen im Spiel vor`:"⚠ Übernommen, aber keiner der Namen links kommt im Spiel vor. Links muss der neutrale Name genau so stehen wie in der Beispieldatei"},nt=()=>ae("Datei wählen …",".csv,.txt,text/csv,text/plain",async e=>{const n=await dn(e),t=vt(n);if(!t.length)throw new Error("Keine Ersetzungen gefunden (Zeilen „neutral;eigen“, rechts ausgefüllt)");const r=cn(e.name,"csv");return await Rt("Namen",r,n),p.setNamen(t,r),`${et(t)} – „${r}“ in Dokumente/LeitWerk/Namen`},ie);function tt(e,n){const t=kt[n],r=f.teile?.[n],i=$e(n),s=[],a=(r??[]).filter(h=>!h.entwurf),l=a.map(h=>h.name),u=i?pn(i):kn[n],o=[kn[n],...l];if(i&&!l.some(h=>h.toLowerCase()===u.toLowerCase())&&o.push(u),s.push(...Un(e,n,o,u,async h=>{if(h===kn[n])return Wn(n,null);const k=a.find(A=>A.name===h);if(!k)throw new Error(`„${h}“ ist nicht mehr im Ordner – bitte neu hochladen`);return Wn(n,k.datei)},"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner")),n==="notruf"){const h=p.schemaRoh;s.push(e.I("Inhalt",h?`${E(Object.keys(h.kapitel).length)} Kapitel · ${E(Object.keys(h.codes??{}).length)} Codes`:`${E(En().length)} Codes`,"Codes und Abfrage stecken in derselben Datei",S)),s.push(e.B("Zuordnung zu den LeitWerk-Merkmalen",[{l:"Zuordnung …",sub:"zuordnung"}],"Nur für eine eigene Datei: welche Frage welchem Merkmal entspricht – damit die Anrufer passend antworten"))}else s.push(e.I("Inhalt",`${E(gt().length)} Codes`,"Die Fragen der KT-Hotline sind immer die eingebauten",S)),s.push(e.B("KT-Code-Editor",[g("Editor öffnen",()=>(Gt({fertig:()=>void se()}),"Im Editor geöffnet"))],"Codes und Bedingungen im Spiel bearbeiten – speichert als neue Datei; dort auch Entwürfe fertigstellen"));const d=Je[n];s.push(e.H("Eigene Datei hinzufügen")),s.push(e.B("Datei hochladen",[Yn(n)],`${Lr[n]} · wird in den Ordner kopiert und gleich verwendet`));const c=[Xn(n)];n==="notruf"&&c.push(g("Eingebautes System herunterladen …",async()=>await ve("LeitWerk-Codesystem.json",vs,{name:"JSON-Datei",extensions:["json"]})?"Gespeichert: LeitWerk-Codesystem.json":"Abgebrochen")),s.push(e.B("Beispieldatei",c,d.hint)),s.push(e.B("Mit einer KI erstellen",[Vn(d.ki,d.text,"JSON")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch Region und Wünsche dazuschreiben")),s.push(qn(e,t.ordner)),s.push(e.H(`Dateien im Ordner ${t.ordner}`)),r?r.length||s.push(e.I("Dateien","noch keine eigene Datei","Mit „Datei hochladen“ hinzufügen oder direkt in den Ordner legen",m)):s.push(e.I("Dateien",G,"",m));for(const h of r??[]){const k=i?.toLowerCase()===h.datei.toLowerCase(),A=[];n==="ktsek"&&A.push(g("Bearbeiten",async()=>{const D=Ks(await Kt(t.ordner,h.datei),h.datei);return Gt({satz:{codes:D},name:h.name,fertig:()=>void se()}),"Im Editor geöffnet"})),A.push(g("Löschen",()=>Ei(n,h.datei),{cfm:`„${h.datei}“ wird aus Dokumente/LeitWerk/${t.ordner} gelöscht.`},se)),s.push(e.IT(h.name,`${h.entwurf?"ENTWURF – im KT-Code-Editor fertigstellen · ":""}${h.datei}`,k?"aktiv":h.entwurf?"Entwurf":"",k?S:h.entwurf?v:"",{btns:A}))}return s}function Nr(e){const n="Eingebaut – neutrale Namen",t=p.namen.length?p.namenDatei??"":null,r=f.namen??[],i=t===null?n:t||"eigene Namen",s=[n,...r.map(l=>l.datei)];t!==null&&!s.includes(i)&&s.push(i);const a=[...Un(e,"namen",s,i,async l=>l===n?(p.setNamen(null),"Wieder neutrale Namen"):rt(l),"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner"),e.I("Ersetzungen",t===null?"Rettungsdienst, Rettungswache, Krankentransport, Luftrettung, NAH 2 …":`${E(p.namen.length)} Ersetzungen aus „${t}“`,"Gilt für Dienststellen, Organisationen, Hubschrauber-Namen und Orte – auch für Krankentransport und Überstellungen",S),e.H("Eigene Datei hinzufügen")];a.push(e.B("Datei hochladen",[nt()],"CSV „neutral;eigen“ – links der neutrale Name aus der Vorlage, rechts dein Name · wird in den Ordner kopiert und gleich verwendet")),a.push(e.B("Beispieldatei",[Qn()],"Alle neutralen Namen: Organisationen, Hubschrauber, Stützpunkte für Krankentransport & Überstellung (KT/SEK), Dienststellen – rechts eintragen. Oben steht eine Anleitung für eine KI. Liegt auch im Ordner.")),a.push(e.B("Mit einer KI erstellen",[Vn(()=>Ds().join(`
`),()=>Ct(yn()),"CSV")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch die Region dazuschreiben")),a.push(qn(e,"Namen")),a.push(e.B("Im Ordner geändert?",[g("Neu einlesen",()=>ie().then(()=>t?rt(t):"Eingelesen"))],"Nach dem Bearbeiten einer Datei im Ordner")),a.push(e.H("Dateien im Ordner Namen")),f.namen||a.push(e.I("Dateien",G,"",m));for(const l of r){const u=t!==null&&t.toLowerCase()===l.datei.toLowerCase(),o=l.datei===Ee,d=o?[]:[g("Löschen",async()=>(await ui("Namen",l.datei),u&&p.setNamen(null),"Gelöscht"),{cfm:`„${l.datei}“ wird aus Dokumente/LeitWerk/Namen gelöscht.`},ie)];a.push(e.IT(pn(l.datei),o?"Vorlage mit allen neutralen Namen – rechts eintragen, unter neuem Namen speichern":l.datei,u?"aktiv":"",u?S:"",{btns:d}))}return a}async function rt(e){const n=vt(await Kt("Namen",e));if(!n.length)throw new Error(e===Ee?"Die Vorlage ist noch leer – rechts die eigenen Namen eintragen":"Keine Ersetzungen in der Datei (rechte Spalte leer?)");return p.setNamen(n,e),et(n)}function yr(e){if(!b)return[e.I("Kartenpakete",C,"Kartenpakete gibt es nur im installierten Programm",m),e.I("Satellitenbild","online, ohne Paket","",m)];const n=[],t=f.local,r=f.geo,i=t?.installed??{};if(n.push(e.I("Grundpaket & Straßen Niederösterreich",t===void 0?G:i[An]&&i["bl-noe"]?"immer installiert":"fehlt – wird beim Start geladen","",t===void 0?m:i[An]&&i["bl-noe"]?S:v)),r===void 0)n.push(e.I("Straßennetz und Adressen",G,"",m));else if(!r)n.push(e.I("Straßennetz und Adressen","Status unbekannt","",v));else{const c=(r.regionen??[]).map(h=>h==="alt"?"älteres Gesamtnetz":ft[h]??h).join(", ");n.push(e.I("Straßennetz und Adressen",r.roads,[r.roads_nodes?`${E(r.roads_nodes)} Knoten`:"",r.address_count?`${E(r.address_count)} Adressen`:"",c?`Bundesländer: ${c}`:""].filter(Boolean).join(" · "),r.roads_nodes?S:v))}f.packsFehler&&n.push(e.I("Paketverzeichnis","nicht erreichbar",`${f.packsFehler} – Download derzeit nicht möglich`,v));const s=f.packs??[],a=[...new Set([...s.map(c=>c.id),...Object.keys(i)])].filter(c=>c!==An&&c!=="bl-noe"),l=r?.regionen_aus??[],u=c=>{const h=s.find(Y=>Y.id===c),k=i[c],A=M[`pack:${c}`],D=!!(h&&k&&h.version!==k.version),Z=c.startsWith("bl-")?c.slice(3):null,he=[];A||(h&&(!k||D)&&he.push(g(k?"Aktualisieren":"Laden",async()=>(await U(`pack:${c}`,"Wird geladen … 0 %",Y=>$s(c,st=>Y(`Wird geladen … ${Ke(st.done,st.total)}`))),Dn(),`${h.name} installiert`),{},we)),k&&!(h?.pflicht??!1)&&he.push(g("Löschen",async()=>(await Ti(c),Dn(),"Gelöscht"),{cfm:`${h?.name??c} löschen?${Z?` Ohne Paket gibt es keine Transporte nach ${ft[Z]??Z}.`:""} Du kannst es jederzeit wieder laden.`},we)));const $={btns:he};k&&Z&&Z!=="noe"&&($.tog=["kp_"+Z,!l.includes(Z)]);const ne=[h?.beschreibung,h?vi(Ki(h)):""].filter(Boolean).join(" · ");return e.IT(h?.name??c,ne,A??(D?"Update verfügbar":k?"installiert":""),A?ue:D?v:k?S:"",$)},o=a.filter(c=>c.startsWith("bl-")),d=a.filter(c=>!c.startsWith("bl-"));return n.push(e.H("Straßen weiterer Bundesländer")),f.packs===void 0&&!o.length&&n.push(e.I("Paketverzeichnis",G,"",m)),n.push(...o.map(u)),n.push(e.H("Detailkarten und Gelände")),n.push(...d.map(u)),n.push(e.I("Satellitenbild","online, ohne Paket","",m)),t?.dir&&n.push(e.I("Speicherort",t.dir,"",m)),n}function Fr(e){const n=f.update,t=[e.I("Version",f.version===void 0?G:b?n?`${f.version} · Update auf ${n.version} verfügbar`:`${f.version} · aktuell`:`${f.version} · Entwicklung im Browser`,"",b?n?v:S:m)];if(!b)t.push(e.B("Updates",[],"",{chip:C,dot:m}));else{const i=[g("Jetzt suchen",async()=>{const s=await Ls();return f.update=s,s?`Version ${s.version} verfügbar`:"Auf dem neuesten Stand"})];n&&i.push(g("Installieren",()=>(Bs(n),"Wird installiert – LeitWerk startet danach neu"),{cfm:"Jetzt aktualisieren? LeitWerk startet danach neu – deine Daten und Einstellungen bleiben."})),t.push(e.B("Updates",i,n?.notes?n.notes.split(`
`)[0]:void 0))}t.push(e.H("Eigene Dateien & Spielstände")),t.push(e.I("Ordner",f.basis??"…","Alles, was du selbst dazugibst, liegt dort – je Art ein Ordner",m)),t.push(e.B("Spielstände",[{l:"Ansehen",tab:"fort"},...b?[g("Ordner öffnen",()=>Ns())]:[]],"Gespeicherte Schichten"));for(const[i,s]of Object.entries(ai))["Abfrageschema","Codelisten","Codelisten/RD","Abfrageschema/Krankentransport_Sekundärtransporte"].includes(i)||t.push(b?e.B(i.replace(/_/g," "),[g("Ordner öffnen",()=>Ft(i))],s):e.B(i.replace(/_/g," "),[],s,{chip:C,dot:m}));const r=Xe.filter(i=>i.lizenz.startsWith("CC BY"));if(Xe.length){t.push(e.H("Geräusche am Telefon")),t.push(e.I("Herkunft",`${Xe.length} Aufnahmen von freesound.org`,`${Xe.length-r.length} frei (CC0), ${r.length} mit Namensnennung (CC BY)`,m));for(const i of r)t.push(e.I(i.titel||i.tag,`${i.urheber} · ${i.lizenz}`,i.quelle,m))}return t.push(e.H("Patientenmonitor")),t.push(e.I("Geräusche","Pumpe: ottoojala · Drucker: digital.arts.MA","freesound.org/s/876190 und freesound.org/s/729049 (CC0)",m)),t.push(e.I("EKG-Grundformen","PTB-XL+ · CC BY 4.0","Strodthoff u. a. 2023, physionet.org/content/ptb-xl-plus – Grundlage: PTB-XL, Wagner u. a. 2020. Verändert und neu berechnet",m)),t}const Cr={fgfarben:K,statusfarben:W,einrichten:Jt,discord:ir,statistik:rr,audio:er,gespraech:nr,toene:sr,gemini:X,modelle:ee,piper:Ae,whisper:xe,anordnungen:ar,faelle:lr,alarmierung:hr,fahrzeuge:br,dienststellen:wr,krankenhaeuser:Ar,pois:Er,vorlagen:vr,codes:Kr,status:$r,notruf:e=>tt(e,"notruf"),ktsek:e=>tt(e,"ktsek"),namen:Nr,hangar:Qt,einfki:Vt,einfdateien:Ut,einftoene:qt,einftasten:Yt,einfstanddispo:e=>Pn(e,"dispo"),einfstandpilot:e=>Pn(e,"pilot"),karten:yr,programm:Fr},Ir=(e,n)=>{const t=Cr[e];if(t)try{return t(n)}catch(r){return console.error("Hauptmenü-Zeilen",e,r),[n.I("Fehler",De(r),"Diese Seite konnte nicht aufgebaut werden",ln)]}};let it=!1;return{zeilen:Ir,fehlt:Xt,laden(){it||(it=!0,ys(),Ge(),re(),x(),ke(),be(),ce(),se(),ie(),we(),Se())},beenden(){y=!0,de&&clearTimeout(de),N.splice(0).forEach(e=>e()),me?.bald===I&&(me=null)}}}export{qs as feldWert,Ys as zeilenQuelle};
