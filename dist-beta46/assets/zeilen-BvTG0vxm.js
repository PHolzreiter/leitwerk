const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/mithelfen-BfshG0h_.js","assets/index-BJ9PJOGO.js","assets/index-CM7jFnLC.css"])))=>i.map(i=>d[i]);
import{Q as tt,U as Wt,V as it,X as Ii,m as Nn,Y as fn,x as _t,Z as Mt,$ as Cn,a0 as Wi,a1 as _i,a2 as bn,_ as Mi,a3 as xt,a4 as xi,a5 as Ae,e as A,o as Pt,a6 as hn,t as Ve,a7 as Rt,a8 as Pi,a9 as Ot,aa as Ri,ab as yn,ac as Oi,ad as Gi,ae as rt,g as wn,af as Hi,ag as at,ah as ye,ai as ji,aj as Zi,ak as V,al as Ue,am as Sn,an as zn,ao as Je,ap as de,aq as qe,ar as Ye,h as E,as as Vi,at as Ui,au as Ji,av as qi,aw as Yi,ax as st,ay as Xi,az as Fe,aA as Qi,aB as er,aC as nr,aD as tr,aE as ir,aF as pe,aG as rr,z as ar,aH as sr,aI as lt,aJ as ot,aK as lr,aL as ke,aM as or,aN as Xe,aO as An,aP as ut,aQ as ur,aR as dt,aS as ct,aT as dr,aU as Tn,aV as En,aW as vn,aX as cr,aY as hr,aZ as fr,a_ as Qe,a$ as gr,b0 as en,b1 as Ce,b2 as ht,b3 as mr,b4 as pr,b5 as kr,b6 as br,b7 as wr,b8 as Sr,b9 as zr,ba as Ar,bb as ft,bc as Tr,bd as Er,be as Ln,bf as vr,bg as Lr,bh as Dr,bi as Dn,bj as $r,bk as Br,bl as Kr,bm as Nr,bn as yr,bo as Fr,bp as Cr,bq as gt,br as Ir,bs as nn,bt as mt,bu as Wr,bv as pt,bw as tn,bx as _r,by as kt,bz as Mr,bA as $n,bB as bt,bC as xr,bD as rn,bE as Pr,bF as wt,bG as St,bH as Rr,bI as Or,bJ as Gr,bK as Hr,bL as an,bM as jr,bN as Zr,bO as zt,bP as sn,bQ as Vr,bR as Ur,bS as At,bT as Jr,bU as qr,bV as Yr,bW as Tt,bX as Xr,bY as Qr,bZ as ea,b_ as na,b$ as be,c0 as ta,c1 as Bn,c2 as ia,c3 as ra,c4 as aa,c5 as sa,c6 as la,c7 as oa,c8 as ua,c9 as Et,ca as da,cb as ca,cc as ha,cd as fa,ce as ga,cf as ma,cg as pa,ch as ka,ci as ba,cj as vt,ck as wa,cl as Lt,cm as Dt,cn as Sa,co as za,cp as Aa,cq as Ta,cr as Ea,cs as va,ct as La,cu as Da,cv as $a,cw as Ba,cx as Ka,cy as $t,cz as Bt,cA as ln,cB as Na,cC as ya,cD as Fa,cE as Ca,cF as Ia,v as Wa,cG as _a,cH as Ma}from"./index-BJ9PJOGO.js";const xa={ok:"#4CC38A",grau:"#9AA3B5",gelb:"#FFC72C",blau:"#3B8BFF",rot:"#E5484D"},Pa={freiWache:"frei auf der Wache",zumBO:"Anfahrt zum Einsatzort",amBO:"am Einsatzort",zumZO:"Transport zum Zielort",amZO:"am Zielort / Übergabe",freiFunk:"frei, unterwegs",dienstfahrt:"Dienstfahrt (alarmierbar)",bereitschaft:"Bereitschaft (alarmierbar)",alarmiert:"alarmiert, rückt aus",abgemeldet:"nicht im Dienst"},Kt={msfs:"efb",xplane:"xpplugin"},Nt=[{id:"h145",sim:"msfs",name:"HPG Airbus H145",was:"App im Cockpit-Tablet, Mission, Browser-Link und CARLS-Funkgerät mit Statustasten",passt:h=>h.paket==="hpg-airbus-h145",teile:()=>["h145app","h145mission","h145link",{id:"carls",titel:"Statustasten am CARLS-Funkgerät",zustand:bn()?"ok":"optional",text:"Ziffer am Funkgerät im Cockpit drücken sendet den Status. Dafür im Tablet die Mission „LeitWerk Leitstelle“ starten.",aktionen:[{t:bn()?"Ausschalten":"Einschalten",klick:()=>_i(!bn())}]}]},{id:"ec135",sim:"xplane",name:"Rotorsim EC135 V5",was:"linker Bildschirm (MFD), Klapp-Tablet und TETRA-Funkgerät mit Statustasten",passt:h=>!!xt.stand?.flugzeuge.some(d=>d.ordner===h.ordner),teile:h=>[`ec135:${h.ordner}`]}],R={helis:null,sucht:!1,laeuft:!1,fehler:""};async function Gt(){if(!(!Nn()||R.sucht)){R.sucht=!0,R.fehler="",fn();try{const[h]=await Promise.all([_t("hangar_suchen",{community:Mt().community??null}),Cn()]);R.helis=h}catch(h){R.fehler=String(h?.message??h),R.helis??=[]}finally{R.sucht=!1,fn()}}}const In=["fehlt","update","fehler"],yt={ok:["✓","eingebaut"],update:["↑","Update nötig"],fehlt:["+","fehlt"],optional:["○","möglich"],unnoetig:["–","nicht nötig"],neustart:["↻","wirkt nach Neustart"],fehler:["!","Fehler"],pruefe:["…","wird geprüft"]};function Ra(h){if(h.id==="efb")return{...h,titel:"App „LeitWerk“ im EFB-Tablet"};if(h.id==="h145app")return{...h,titel:"App „LeitWerk“ im Tablet der H145",...h.zustand==="optional"&&Mt().tabletApp===void 0?{zustand:"fehlt",text:"Eigenes Symbol auf dem Startbildschirm des Tablets. Ändert zwei Dateien der H145, eine Sicherung bleibt."}:{}};if(h.id.startsWith("ec135:")){const d=!!h.wahl?.an,L=h.aktionen.length?h.aktionen:[{t:d?"Entfernen":"Einbauen",klick:()=>h.wahl?.umschalten()}];return{...h,unter:!1,wahl:void 0,titel:"MFD, Klapp-Tablet und TETRA-Funkgerät",zustand:h.zustand==="unnoetig"?"optional":h.zustand,text:d?h.text:"Für diese Variante nicht vorausgewählt – du kannst sie trotzdem einbauen.",aktionen:L}}return h}function Wn(){return Wt().map(h=>{const d=new Map(h.eintraege.map(w=>[w.id,w])),L=w=>typeof w=="string"?d.get(w)?[Ra(d.get(w))]:[]:[w],S=(R.helis??[]).filter(w=>w.sim===h.id);if(h.id==="xplane")for(const w of xt.stand?.flugzeuge??[])S.some(I=>I.ordner===w.ordner)||S.push({sim:"xplane",ordner:w.ordner,paket:w.name,name:w.name,hersteller:"",version:""});const T=(w,I,U,J,_={})=>({id:w,titel:I,unter:U,teile:J,offen:J.filter(q=>In.includes(q.zustand)).length,..._}),z=(h.id==="msfs"?["community","simconnect","gtn"]:["xplane"]).flatMap(L).filter(w=>w.zustand!=="unnoetig"||w.id==="community"),k=h.da?[T(`${h.id}:grund`,"Grundlage",h.id==="msfs"?"Damit LeitWerk weiß, wo du fliegst":"Simulator gefunden",z),...S.map(w=>{const I=Nt.find(U=>U.sim===h.id&&U.passt(w));return T(w.ordner,w.name,[w.hersteller,w.version&&`Version ${w.version}`].filter(Boolean).join(" · "),[...L(Kt[h.id]),...I?I.teile(w).flatMap(L):[]],I?{}:{wunsch:!0,hinweis:"Für dieses Modell gibt es noch keine eigenen Cockpit-Teile. Alarm, Route und Patient siehst du im Tablet."})}),...S.length||!R.helis?[]:[T(`${h.id}:alle`,"Alle Hubschrauber","Kein Hubschrauber im Ordner erkannt",L(Kt[h.id]),{hinweis:h.id==="msfs"?"Hubschrauber aus dem Marketplace oder die mit dem Simulator kommen, kann LeitWerk nicht im Ordner sehen. Die App im EFB-Tablet ist für alle da.":"Das Tablet als Fenster gibt es in jedem Hubschrauber."})]]:[],$=h.id==="msfs"?it.ms:it.xp,N=h.id==="msfs"&&Ii.zustand==="verbunden";return{id:h.id,titel:h.titel,da:h.da,pfad:(h.id==="msfs"?d.get("community"):d.get("xplane"))?.text??"",verbunden:$.zustand==="verbunden",verbindung:$.zustand==="verbunden"?`verbunden${N?" · H145-Tablet verbunden":""}`:$.zustand==="wartet"?"wartet – starte den Simulator und lade einen Flug":$.zustand==="aus"?"noch nicht geprüft":$.text||"nicht verbunden",karten:k,mehr:Nt.filter(w=>w.sim===h.id&&!S.some(I=>w.passt(I))).map(w=>`${w.name}: ${w.was}`)}})}function Ie(){const h=Wn(),d=new Map(h.flatMap(S=>S.karten.flatMap(T=>T.teile)).map(S=>[S.id,S])),L=S=>[...d.values()].filter(T=>S(T.zustand)).length;return{bereit:!!R.helis&&tt().geprueft,sucht:R.sucht,laeuft:R.laeuft||tt().laeuft,simDa:h.some(S=>S.da),offen:L(S=>In.includes(S)),neustart:L(S=>S==="neustart"),helis:h.reduce((S,T)=>S+T.karten.filter(z=>!z.id.includes(":grund")&&!z.id.endsWith(":alle")).length,0),fehler:R.fehler}}async function Ht(h){if(R.laeuft)return"";R.laeuft=!0,fn();try{const L=new Set;for(const S of h){if(L.has(S.id)||!In.includes(S.zustand)||S.id==="simconnect")continue;L.add(S.id);const T=S.aktionen.find(z=>z.prim)??S.aktionen[0];T&&await T.klick()}await Cn()}finally{R.laeuft=!1,fn()}const d=Ie().offen;return d?`${d} ${d===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut"}const Oa=()=>Ht(Wn().flatMap(h=>h.karten.flatMap(d=>d.teile)));function Ga(h){const d=Ie(),L=()=>void Mi(()=>import("./mithelfen-BfshG0h_.js"),__vite__mapDeps([0,1,2])).then(z=>z.mithelfenOeffnen({reiter:"hubschrauber",oben:!0})),S=z=>()=>h(async()=>{await z(),await Cn()}),T=Wn();return{t:"hangar",label:"Mein Hangar",summe:d.bereit?d.laeuft?"Wird eingebaut …":d.simDa?d.offen?`${d.offen} ${d.offen===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut":"Kein Flugsimulator gefunden":"Hubschrauber werden gesucht …",summeCls:"hg-summe"+(d.bereit&&d.simDa&&!d.offen?" hg-gut":d.offen?" hg-offen":""),summeText:d.fehler||(d.bereit?d.simDa?`${d.helis} ${d.helis===1,"Hubschrauber"} erkannt${d.neustart?` · ${d.neustart}× wirkt nach dem nächsten Start des Simulators`:""}`:"Du kannst auch ohne Flugsimulator fliegen. Ist einer installiert, wähle bei MSFS den Community-Ordner bzw. starte X-Plane einmal und such dann neu.":"Das dauert einen Moment."),allesDa:d.bereit&&d.offen>0&&!d.laeuft,alles:()=>h(Oa),neu:()=>h(Gt),wunsch:L,sims:T.map(z=>({titel:z.titel,pfad:z.da?z.pfad:"nicht gefunden",cls:"hg-sim"+(z.da?"":" hg-weg"),da:z.da,ordnerDa:!z.da&&z.id==="msfs",ordner:S(()=>Wt()[0].eintraege[0].aktionen[0]?.klick()),verbindung:z.verbindung,verbCls:"hg-verb"+(z.verbunden?" hg-gut":""),pruefen:()=>h(()=>Wi()),karten:z.karten.map(k=>({titel:k.titel,unter:k.unter,cls:"hg-karte"+(k.id.endsWith(":grund")?" hg-grund":""),stand:k.offen?`${k.offen} offen`:"fertig",standCls:"hg-stand"+(k.offen?" hg-offen":" hg-gut"),alleDa:k.offen>1&&!d.laeuft,alle:()=>h(()=>Ht(k.teile)),hinweis:k.hinweis??"",wunschDa:!!k.wunsch,wunsch:L,teile:k.teile.map($=>({titel:$.titel,text:$.text,hinw:$.hinw??"",zeichen:yt[$.zustand][0],wort:$.id==="community"||$.id==="xplane"?"gefunden":yt[$.zustand][1],cls:`hg-teil hg-${$.zustand}`,knoepfe:d.laeuft?[]:$.aktionen.map(N=>({t:N.t,cls:"l-ghost sm"+(N.prim||$.zustand==="fehlt"?" hg-prim":""),klick:S(N.klick)}))}))})),mehrDa:z.da&&z.mehr.length>0,mehr:z.mehr.map(k=>({m:k}))}))}}const Ft=`{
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
`;function Ct(h={}){const d=h.satz??xi(),L={codes:structuredClone(d.codes??[])},S=Ae("ktsek"),T=h.name??(S?S.replace(/\.json$/i,""):null),z=A("div",{class:"kte"}),k=A("div",{class:"kte-kopf"}),$=A("input",{type:"text",name:"satzname",placeholder:"Name der Datei"});$.value=T??"Meine KT-SEK-Codes";const N=A("label",{class:"fld"});N.append(A("span",{class:"fld-label"},"Name der Datei"),$),k.appendChild(N);const w=A("div",{class:"kte-pruefung"}),I=A("div",{class:"mh-reiter"}),U=A("div",{class:"kte-inhalt"});z.append(k,w,I,U);let J="",_=null;const q=()=>{const f=Oi({codes:L.codes},Gi());w.innerHTML="";const y=A("div",{class:`kte-status ${f.fehler.length?"fehler":"ok"}`});if(y.textContent=f.fehler.length?`${f.fehler.length} Problem${f.fehler.length===1?"":"e"} – so nur als Entwurf speicherbar`:`Alles vollständig: jede mögliche Kombination hat genau einen Code (${L.codes.length} Codes)`,w.appendChild(y),f.fehler.length||f.hinweise.length){const C=A("ul",{class:"kte-liste"});let Y=0;f.fehler.forEach(O=>{const M=A("li",{class:"fehler"},O),ce=O.startsWith("Kein Code für")?f.fehlend[Y++]:void 0;if(ce){const B=A("button",{class:"btn small",type:"button"},"Code anlegen");B.addEventListener("click",()=>We(ce)),M.appendChild(B)}C.appendChild(M)});for(const O of f.hinweise)C.appendChild(A("li",{class:"hinweis"},O));w.appendChild(C)}return Ee?.setActionEnabled(2,f.fehler.length===0),f},We=(f={})=>{L.codes.unshift({code:"",name:"",kapitel:"",bed:{...f}}),_=0,J="",te()};function Te(){const f=A("div",{class:"kte-leiste"}),y=A("input",{type:"search",placeholder:"Codes durchsuchen …",class:"kte-suche"});y.value=J,y.addEventListener("input",()=>{J=y.value,O()});const C=A("button",{class:"btn small primary",type:"button"},"+ Neuer Code");C.addEventListener("click",()=>We()),f.append(y,C);const Y=A("div",{class:"kte-codes"});U.append(f,Y);const O=()=>{Y.innerHTML="";const B=J.trim().toLowerCase();L.codes.forEach((W,X)=>{B&&!`${W.code} ${W.name} ${rt(W.bed)}`.toLowerCase().includes(B)&&_!==X||Y.appendChild(X===_?ce(W):M(W,X))}),Y.childElementCount||Y.appendChild(A("p",{class:"muted"},"Keine Codes gefunden."))},M=(B,W)=>{const X=A("div",{class:"kte-zeile"});X.innerHTML=`<b class="kte-code">${wn(B.code||"(ohne Namen)")}</b><span class="kte-name">${wn(B.name)}</span><span class="muted small kte-bed">${wn(rt(B.bed))}</span>`;const ue=A("div",{class:"row-btns"}),ne=A("button",{class:"btn small",type:"button",title:"Bearbeiten"},"✎");ne.addEventListener("click",()=>{_=W,O()});const ae=A("button",{class:"btn small",type:"button",title:"Kopieren"},"⧉");ae.addEventListener("click",()=>{L.codes.splice(W+1,0,{...structuredClone(B),code:`${B.code}-Kopie`}),_=W+1,q(),O()});const ie=A("button",{class:"btn small danger-text",type:"button",title:"Löschen"},"✕");return ie.addEventListener("click",()=>{L.codes.splice(W,1),_=null,q(),O()}),ue.append(ne,ae,ie),X.appendChild(ue),X},ce=(B,W)=>{const X=A("div",{class:"kte-form"}),ue=A("div",{class:"form-grid"}),ne=(Q,re)=>{const me=A("label",{class:"fld"});me.append(A("span",{class:"fld-label"},Q),re),ue.appendChild(me)},ae=A("input",{type:"text",name:"code",placeholder:"z. B. KTR-90T3"});ae.value=B.code,ae.addEventListener("input",()=>{B.code=ae.value.trim(),q()});const ie=A("input",{type:"text",name:"name",placeholder:"Bezeichnung"});ie.value=B.name,ie.addEventListener("input",()=>B.name=ie.value);const he=A("input",{type:"text",name:"kapitel",placeholder:"Gruppe in der Auswahl (optional)"});he.value=B.kapitel??"",he.addEventListener("input",()=>B.kapitel=he.value),ne("Code *",ae),ne("Bezeichnung",ie),ne("Gruppe",he);for(const Q of Hi){const re=A("select",{name:`bed-${Q}`});re.appendChild(A("option",{value:""},Q==="fahrt"?"– bitte wählen –":"beliebig"));for(const[me,Me]of Object.entries(at[Q].werte))re.appendChild(A("option",{value:me},Me));re.value=B.bed[Q]??"",re.addEventListener("change",()=>{re.value?B.bed[Q]=re.value:delete B.bed[Q],q()}),ne(at[Q].label+(Q==="fahrt"?" *":""),re)}X.appendChild(ue);const ve=A("button",{class:"btn small primary",type:"button"},"Fertig");return ve.addEventListener("click",()=>{_=null,O()}),X.appendChild(ve),X};O()}function te(){I.innerHTML="",I.appendChild(A("p",{class:"muted small"},`${L.codes.length} Codes · die Fragen der KT-Hotline sind die eingebauten`)),U.innerHTML="",Te(),q()}const _e=async f=>{const y=hn($.value.trim()||"Meine KT-SEK-Codes");if(/^LeitWerk/i.test(y))return Ve("Bitte einen eigenen Namen wählen – die eingebauten Codes bleiben unverändert","error"),!1;const C=q();if(!f&&C.fehler.length)return!1;const Y=(await Rt("ktsek")).find(M=>M.name.toLowerCase()===y.toLowerCase());if(Y&&Y.name.toLowerCase()!==(T??"").toLowerCase()&&!await Pi("Datei ersetzen?",`Es gibt schon eine Datei „${Y.name}“.`,"Ersetzen"))return!1;const O=f?{entwurf:!0}:{};return await Ot(Ri.kt.codes,`${y}.json`,JSON.stringify({...O,codes:L.codes.filter(M=>M.code||M.name)})),f?Ve(`Entwurf „${y}“ gespeichert – ${C.fehler.length} Problem${C.fehler.length===1?"":"e"} offen`):await yn("ktsek",`${y}.json`).then(M=>Ve(M)).catch(M=>Ve(String(M.message??M),"error")),h.fertig?.(),!0},Ee=Pt({title:"KT/SEK-Codes bearbeiten",body:z,wide:!0,actions:[{label:"Abbrechen"},{label:"Als Entwurf speichern",onClick:()=>_e(!0)},{label:"Speichern & verwenden",kind:"primary",onClick:()=>_e(!1)}]});Ee.root.parentElement?.classList.add("kte-dlg"),te()}const{ok:D,grau:p,gelb:K,blau:oe,rot:on}=xa,P="nur im Programm",H="wird geprüft …",j={},Fn={},jt={},Kn={},un={},we={};let ge=null;function Za(h,d){if(Fn[h]=d,h.startsWith("ak_"))return void jt[h]?.(String(d??""));const L=h.match(/^kp_(.+)$/);L?ge?.regionSchalten(L[1],!!d):h.startsWith("tq_")&&ge?.bald()}const F=h=>h.toLocaleString("de-DE"),fe=(h,d=1)=>h.toFixed(d).replace(".",","),Se=(h,d)=>`${Math.min(100,Math.round(h/Math.max(1,d)*100))} %`,ze=h=>String(h?.message??h),It=h=>String(h??"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss"),dn=h=>new Promise(d=>setTimeout(d,h));async function cn(h){return Fa(await h.arrayBuffer())}function Va(h){const d={};let L=!1,S=0;const T=()=>{L||h()},z=()=>{S||L||(S=window.setTimeout(()=>{S=0,T()},200))},k=Nn(),$=async()=>{d.dateien=(await Xi().catch(()=>[])).filter(e=>e.art!=="alarm"),T()},N=async()=>{k&&(d.ki=await Fe().catch(()=>null),T())},w=async()=>{k&&(d.ram=await Qi().catch(()=>0),T())},I=async()=>{k&&(d.piper=await er().catch(()=>[]),T())},U=async()=>{k&&(d.whisper=(await nr().catch(()=>({modelle:[],ordner:""}))).modelle,T())},J=async()=>{try{await tr().catch(()=>{});const e=await ir("Namen");d.namen=e.filter(n=>/\.(csv|txt)$/i.test(n.datei)).sort((n,t)=>n.datei===pe?-1:t.datei===pe?1:n.datei.localeCompare(t.datei,"de"))}catch{d.namen=[]}T()},_=async()=>{const e=Object.keys(ft),n=await Promise.all(e.map(t=>Rt(t).catch(()=>[])));d.teile=Object.fromEntries(e.map((t,i)=>[t,n[i]])),T()},q=async()=>{if(k){d.local=await rr().catch(()=>null),d.geo=await ar().catch(()=>null),T();try{d.packs=await sr(),d.packsFehler=void 0}catch(e){d.packsFehler=ze(e),d.packs??=null}T()}},We=async()=>{d.version=await lt().catch(()=>"?"),d.update=ot(),d.basis=await lr().catch(e=>ze(e)),T()};let Te=0;const te=[],_e=()=>{te.push(E.onChange(()=>{Te++,z()})),te.push(Vi(()=>z())),te.push(Ui(()=>z())),te.push(Ji(()=>z())),te.push(qi(()=>z())),te.push(Yi(()=>{d.update=ot(),z()}));const e=()=>z();st.add(e),te.push(()=>st.delete(e))};ge={bald:z,regionSchalten(e,n){k&&Hr(e,n).then(()=>Ln()).catch(t=>console.warn("Region",t)).finally(()=>void q())}};const Ee=(e,n)=>async()=>{try{const t=await e();return typeof t=="string"?t:void 0}finally{try{await n?.()}catch{}T()}},f=(e,n,t={},i)=>({l:e,...t,act:Ee(n,i)}),y=(e,n,t,i)=>({l:e,datei:{accept:n,f:r=>Ee(()=>t(r[0]),i)()}});async function C(e,n,t){if(j[e])throw new Error("Läuft schon");j[e]=n,z();try{return await t(i=>{j[e]=i,ge?.bald()})}finally{delete j[e],ge?.bald()}}function Y(e){const n=E.settings.funkgruppe??"NÖ-03";return[...zr.map(t=>e.C(t.id+(t.id===n?" (deine)":""),"fgc_"+t.id,Ar[t.id],t.bezirke,["fgo_"+t.id,!0])),e.B("",[f("Standardfarben",()=>($n({funkFarben:{},funkGruppen:{}}),"Zurückgesetzt"),{cfm:"Alle Funkgruppen wieder einblenden und die Standardfarben verwenden?"})])]}function O(e){return[...E.settings.status.map((n,t)=>e.C(`${n.nummer} – ${n.name}`,"sf_st"+(t+1),Sr(n.key),Hn(n.key))),e.B("",[f("Farben der Leitstelle verwenden",()=>($n({statusFarben:{}}),"Zurückgesetzt"),{cfm:"Eigene Statusfarben verwerfen?"})])]}const M={notruf:"te_notruf",kt:"te_kt",anklopfen:"te_anklopfen",funk:"te_funk",funkDringend:"te_funkD",chat:"te_chat",warnung:"te_warn"};function ce(e){return Object.entries(Dn).map(([n,t])=>e.TON(t,M[n],$r[Br[n].slice(8)]?.name??""))}function B(e){const n=[],t=d.dateien;if(!t)n.push(e.I("Eigene Dateien",H,"",p));else if(!t.length)n.push(e.I("Eigene Dateien","noch keine","Unten hochladen – danach unter „Töne je Ereignis“ auswählbar",p));else{const s=kt().sounds;for(const o of t){const c=Object.keys(Dn).filter(l=>s[l]?.quelle===`datei:${o.id}`).map(l=>`„${Dn[l]}“`);n.push(e.IT(o.name,`${fe(o.sek)} s · ${Math.max(1,Math.round(o.bytes/1e3))} KB${c.length?` · für ${c.join(", ")}`:""}`,"","",{btns:[f("▶",()=>(an("chat",`datei:${o.id}`,70),"▶ läuft")),f("Löschen",async()=>{await Mr(o.id);const l={...kt().sounds};for(const[u,m]of Object.entries(l))m.quelle===`datei:${o.id}`&&delete l[u];return $n({sounds:l}),"Gelöscht"},{cfm:`„${o.name}“ löschen? Ereignisse, die ihn nutzen, bekommen wieder den Standardton.`},$)]}))}}const i=s=>async o=>{const c=await $a(o,s);return Bn("Töne",o.name,await o.arrayBuffer()),`„${c.name}“ gespeichert (${fe(c.sek)} s)`},r=".mp3,.wav,audio/mpeg,audio/wav";n.push(e.B("Hochladen",[y("Klingelton …",r,i("klingel"),$),y("Kurzer Ton …",r,i("kurz"),$)],`Klingelton bis ${bt.klingel.maxSek} s, kurzer Ton bis ${bt.kurz.maxSek} s · MP3, WAV`));const a=(t??[]).reduce((s,o)=>s+o.bytes,0);return n.push(e.I("Belegt",t?`${fe(a/1e6,2)} MB`:"…","",p)),n}const W=e=>!!d.ki?.modelle.some(n=>n===e||n.startsWith(e)),X=[{role:"system",content:"Du spielst eine echte Person, die beim Notruf 144 in Niederösterreich anruft: Dein Vater (78) ist im Garten von der Leiter gefallen und blutet am Kopf, er ist wach, aber ganz blass. Du bist aufgeregt. Sag nur, was du ins Telefon sprichst: kurz, umgangssprachlich österreichisch, keine Listen."},{role:"user",content:"Leitstelle: Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?"},{role:"assistant",content:"Gartengasse 4 in Gföhl, bitte schnell!"},{role:"user",content:"Leitstelle: Was ist denn passiert?"}];async function ue(){if(!k)throw new Error("Die lokale KI gibt es nur im Programm");const e=await Fe();if(d.ki=e,!e.installiert)throw new Error("Ollama ist nicht installiert");if(!e.laeuft)throw new Error("Ollama läuft nicht – erst starten");const n=ke().modell;if(!W(n))throw new Error(`Modell ${n} ist nicht geladen (Sprachmodelle → Laden)`);const t=performance.now();let i=0;return{antwort:await ya(X,()=>{i||(i=performance.now())}),s1:((i||performance.now())-t)/1e3,s2:(performance.now()-t)/1e3}}const ne=async()=>{if(!qe())throw new Error("Noch kein Schlüssel – unter „Einrichten“ einfügen");return`Gemini antwortet: ${await zt()}`};function ae(e){const n="Läuft auf deinem PC – ohne Internet, ohne Konto";if(!k)return e.B("Lokale KI (Ollama)",[],n,{chip:P,dot:p});if(j.ollama)return e.B("Lokale KI (Ollama)",[],n,{chip:j.ollama,dot:oe});const t=d.ki;return t===void 0?e.B("Lokale KI (Ollama)",[],n,{chip:H,dot:p}):t===null?e.B("Lokale KI (Ollama)",[f("Prüfen",()=>{},{},N)],n,{chip:"Status unbekannt",dot:K}):t.installiert?t.laeuft?e.B("Lokale KI (Ollama)",[f("Beenden",async()=>(await Nr(),"Beendet"),{},N)],n,{chip:"installiert · läuft",dot:D}):e.B("Lokale KI (Ollama)",[f("Starten",async()=>{await Kr();for(let i=0;i<10;i++){if((await Fe()).laeuft)return"Läuft";await dn(1e3)}throw new Error("Ollama startet nicht")},{},N)],n,{chip:`installiert${t.version?` (${t.version})`:""} · läuft nicht`,dot:K}):e.B("Lokale KI (Ollama)",[f("Installieren",()=>C("ollama","wird heruntergeladen …",async i=>{const r=await jr(a=>i(a.total?`${a.text||"lädt"} ${Se(a.done,a.total)}`:a.text||"läuft …"));for(let a=0;a<20&&(await dn(1500),!(await Fe()).laeuft);a++);return r||"Installiert"}),{},N)],n,{chip:"nicht installiert",dot:p})}const ie="https://aistudio.google.com/apikey";function he(e){return[e.B("1. Seite von Google öffnen",[f("Seite öffnen",async()=>{if(!k)return window.open(ie,"_blank","noopener"),"Im Browser geöffnet";await navigator.clipboard.writeText(ie).catch(()=>{});try{return await _t("link_oeffnen",{url:ie}),"Im Browser geöffnet"}catch{return"Adresse kopiert – im Browser einfügen: aistudio.google.com/apikey"}})],"Die Seite heißt Google AI Studio. Melde dich mit deinem Google-Konto an (z. B. dem von Gmail oder YouTube). Eine Kreditkarte brauchst du nicht"),e.B("2. Schlüssel erstellen und kopieren",[],"Klick auf „API-Schlüssel erstellen“ (Create API key), vergib einen Namen, z. B. LeitWerk, und kopiere den langen Text, der dann erscheint. Das ist dein Schlüssel. Zeig ihn niemandem"),e.F("3. Hier einfügen und prüfen","gkey","Schlüssel einfügen …",Ye()?"✓ geprüft – Gemini ist bereit":qe()?"Noch nicht geprüft – klick auf „Prüfen“":"Er bleibt nur auf diesem Rechner",{pw:!0,btns:[f("Prüfen",async()=>{if(Zr().schluessel.trim().length<20)throw new Error("Das sieht nicht nach einem Schlüssel aus – bitte ganz kopieren");return`Schlüssel gültig – ${await zt()}`})]}),e.B("Ausprobieren",[f("Testanruf mit Gemini",ne)])]}async function ve(e){const n=await Fe();if(d.ki=n,!n.laeuft)throw new Error("Ollama läuft nicht – erst unter „Telefon, Funk & KI“ starten");return await C(`ki:${e}`,"Download startet …",t=>Rr(e,i=>t(i.total?`wird geladen … ${Se(i.done,i.total)}`:i.text||"wird geladen …"))),`${e} geladen`}function Q(e,n=!1){const t=[];if(!k)return t.push(e.I("Dieser Rechner",P,"Die lokale KI gibt es nur im installierten Programm",p)),t;const i=d.ram??0,r=i?pt(i):null;t.push(e.I("Dieser Rechner",d.ram===void 0?H:i?`${i} GB Arbeitsspeicher${r?` · empfohlen: ${en[r]}`:""}`:"Arbeitsspeicher unbekannt","Größere Modelle sprechen natürlicher, brauchen aber mehr Speicher und antworten langsamer",oe));const a=d.ki;a&&!a.laeuft&&t.push(e.I("Ollama",a.installiert?"läuft nicht":"nicht installiert","Laden und Löschen geht nur, wenn Ollama läuft (Telefon, Funk & KI)",K));const s=ke().modell,o=(l,u,m,g)=>{const b=W(l),v=s===l,G=j[`ki:${l}`],ee=G??(v&&b?"aktiv":v?"gewählt · nicht geladen":b?"geladen":i&&g>i?"zu groß":""),x=G?oe:v&&b?D:v?K:b?p:ee?K:"",Z=[];if(a===void 0){t.push(e.IT(u,m,H,p));return}if(!G){if(b&&!v&&Z.push(f("Verwenden",()=>(tn({modell:l}),"Wird verwendet"),{},N)),!b){const le=i>0&&g>i;Z.push(f(le?"Trotzdem laden":"Laden",async()=>{const Ne=await ve(l);return n&&tn({modell:l,aktiv:!0}),Ne},le?{cfm:`${l} braucht etwa ${g} GB, dieser Rechner hat ${i} GB. Es kann sein, dass Ollama sehr langsam wird oder das Modell gar nicht lädt. Kaputt geht nichts – du kannst es wieder löschen. Trotzdem laden?`}:{},N)),!v&&!n&&Z.push(f("Verwenden",()=>(tn({modell:l}),"Gewählt – noch laden"),{},N))}b&&Z.push(f("Löschen",async()=>(await _r(l),"Gelöscht"),{cfm:`${l} löschen?${v?" Es ist gerade aktiv – danach antwortet die KI einfacher.":""} Du kannst es jederzeit wieder laden.`},N))}t.push(e.IT(u,m,ee,x,{btns:Z}))},c=n?Ce.filter(l=>(l.name.startsWith("gemma4")||l.name==="gemma3:4b")&&(l.stufe==="leicht"||!i||l.ram<=i)):Ce;for(const l of c)o(l.name,`${en[l.stufe]} · ${l.name}`,`${fe(l.gb)} GB · ab ${l.ram} GB Arbeitsspeicher · ${l.info}${l.stufe===r?" · empfohlen":""}`,l.ram);if(n)return t;for(const l of a?.modelle??[])Ce.some(u=>l===u.name||l.startsWith(u.name))||o(l,`Eigenes · ${l}`,"aus der Ollama-Bibliothek",0);return s&&!Ce.some(l=>l.name===s)&&!(a?.modelle??[]).some(l=>l===s||l.startsWith(s))&&o(s,`Eigenes · ${s}`,"aus der Ollama-Bibliothek",0),t.push(e.F("Anderes Modell","omod","z. B. llama3.1:8b","Name aus der Ollama-Bibliothek – wird geladen und verwendet",{btns:[f("Laden",async()=>{const l=String(Fn.omod??"").trim();if(!l)throw new Error("Bitte einen Modellnamen eingeben");return await ve(l),tn({modell:l}),`${l} geladen und verwendet`},{},N)]})),t}function re(e){if(!k)return[e.I("Stimmen (Piper)",P,"Piper-Stimmen gibt es nur im installierten Programm – im Browser liest der Computer vor",p)];const n=d.piper;return gr.map(t=>{const i=t.label.match(/^(.*?)\s*\((.*)\)$/),r=i?i[1]:t.label,a=i?i[2]:t.g==="w"?"Frau":"Mann",s=j[`piper:${t.name}`],o=!!n?.includes(t.name),c=[];return n&&!s&&(o?(c.push(f("▶",()=>(sn(t.g,t.name),"▶ Probe"))),c.push(f("Löschen",async()=>(await Vr(t.name),"Gelöscht"),{cfm:`Stimme „${r}“ löschen?`},I))):c.push(f("Laden",async()=>(await C(`piper:${t.name}`,"startet …",l=>Ur(t.name,(u,m,g)=>l(g?"wird entpackt …":m?`wird geladen … ${Se(u,m)}`:`${Math.round(u/1e6)} MB`))),V().stimmeArt!=="piper"&&rn({stimmeArt:"piper"}),`Stimme „${r}“ ist bereit`),{},I))),e.IT(r,`${a} · ${t.mb} MB`,s??(n===void 0?H:o?"geladen":""),s?oe:o?D:"",{btns:c})})}function me(e){if(!k)return[e.I("Erkennung (Whisper)",P,"Die Spracherkennung auf dem Rechner gibt es nur im installierten Programm",p)];const n=d.whisper,t=V().modell;return Qe.map(i=>{const r=i.label.split(/\s+–\s+/),a=r[0],s=r.slice(1).join(" – "),o=j[`wh:${i.name}`],c=!!n?.includes(i.name),l=c&&t===i.name,u=[];n&&!o&&(c&&!l&&u.push(f("Verwenden",()=>(rn({modell:i.name}),"Wird verwendet"))),c||u.push(f("Laden",async()=>(await C(`wh:${i.name}`,"startet …",g=>At(i.name,(b,v)=>g(v?`wird geladen … ${Se(b,v)}`:`${Math.round(b/1e6)} MB`))),rn({modell:i.name}),`„${a}“ ist bereit und wird verwendet`),{},U)),c&&u.push(f("Löschen",async()=>(await Jr(i.name),"Gelöscht"),{cfm:`Modell „${a}“ löschen?${l?" Es wird gerade verwendet.":""}`},U)));const m=i.mb>=1e3?`${fe(i.mb/1e3)} GB`:`${i.mb} MB`;return e.IT(a,`${m}${s?` · ${s}`:""}`,o??(n===void 0?H:l?"aktiv":c?"geladen":""),o?oe:l?D:c?p:"",{btns:u})})}const Me=e=>{const n=Math.round(Math.max(0,Math.min(1,e))*10);return`${"▮".repeat(n)}${"▯".repeat(10-n)}`};async function xe(e){const n=`pegel:${e}`;return C(n,"Jetzt sprechen …",async t=>{const i=await Bt(4,{welches:e,pegel:r=>t(`${Me(r)}  sprich jetzt …`)});if(!i.startsWith("⚠"))return e==="telefon"&&ln({mikro:V().mikro}),i;throw new Error(i.replace(/^⚠\s*/,""))})}const Pe=(e,n)=>{const t=j[`pegel:${n}`];return t?[e.I("Pegel",t,"Die Balken sollen beim Sprechen deutlich ausschlagen",oe)]:[]},_n=()=>(an("notruf",void 0,70),setTimeout(()=>sn("w"),1800),"▶ Klingeln, dann eine Stimme – hörst du beides?"),Zt=()=>{if(!V().funkVorlesen)throw new Error("„Funk vorlesen“ ist aus (Telefon, Funk & KI)");return Na("Test","Hier 75 1, Test, kommen.",1),"▶ Funkspruch – kommt er aus dem richtigen Gerät?"},Vt=(e=!1)=>new Promise((n,t)=>{const i=V(),r={};if(e){const u=Ba();for(const[m,g]of[["funk","Funk"],["funkRtw","Zweite"]]){u.taste[m]&&(r[u.taste[m]]=g);const b=u.joy[m];b&&(r[Ka(b.geraet,b.taste)]=g)}}else Object.assign(r,{[i.taste]:"Telefon",[i.funkTaste]:"Funk"});const a=()=>{window.removeEventListener("keydown",o,!0),window.removeEventListener("mousedown",c,!0),clearTimeout(l)},s=u=>r[u]?(a(),ln(e?{tastenPilot:!0}:{tasten:!0}),n(`✓ ${r[u]}-Sprechtaste (${$t(u)}) erkannt`),!0):!1,o=u=>{s(u.code)&&u.preventDefault()},c=u=>void s(`Mouse${u.button}`),l=window.setTimeout(()=>{a(),t(new Error(`Keine Sprechtaste gedrückt – ${Object.entries(r).map(([u,m])=>`${m}: ${$t(u)}`).join(", ")}`))},8e3);window.addEventListener("keydown",o,!0),window.addEventListener("mousedown",c,!0)});async function Ut(){return C("probeanruf","Es klingelt …",async e=>{if(an("notruf",void 0,70),await dn(2500),e("Der Anrufer spricht …"),sn("w"),await dn(5500),!V().eingabe)return ln({probe:!0}),"Gehört? Die Spracheingabe ist aus – im Spiel tippst du deine Fragen";e("Jetzt antworten: 4 Sekunden sprechen, z. B. „Wo genau ist der Notfallort?“");const n=await Bt(4,{welches:"telefon",pegel:t=>e(`${Me(t)}  sprich jetzt …`)});if(n.startsWith("⚠"))throw new Error(n.replace(/^⚠\s*/,""));return ln({probe:!0,mikro:V().mikro}),`${n} – so kommt es im Spiel an`})}const Le=(e,n="offen")=>e===null?{chip:"nicht nötig",dot:p}:e?{chip:"✓ erledigt",dot:D}:{chip:n,dot:K},Re=()=>de()==="gemini"?Ye():!ke().aktiv||!k?null:!!d.ki?.laeuft&&W(ke().modell),gn=()=>!V().eingabe||!k?null:!!d.whisper?.includes(V().modell),Mn=(e,n)=>e.B("Ausprobieren",[f("Jetzt eine Sprechtaste drücken",()=>Vt(n))],"Klicken, dann innerhalb von 8 Sekunden eine Sprechtaste drücken. Im Menü wird dabei nichts gesendet",Le(n?zn():Je(),"noch nicht probiert"));function Jt(e){const n=V(),t=gn(),i=n.eingabe?Sn():null,r=n.eingabe?Je():null,a=Re(),s=[Ue()&&t!==!1&&i!==!1,r,a],o=s.filter(u=>u!==!1).length,c=br(),l=[e.I("So weit bist du",`${o} von ${s.length} Schritten`,"Geh die Schritte von oben nach unten durch. Dauert etwa 5 Minuten. Alles lässt sich später ändern.",o===s.length?D:K),e.H("Schritt 1 · Hören und Sprechen"),e.L("Kopfhörer bzw. Lautsprecher","sdev",["Wie das System"],"Wie das System","Hier kommen die Anrufer, der Funk und die Töne heraus. Ein Headset ist am besten"),e.B("Probeton",[f("▶ Abspielen",_n),...c?[]:[f("Ich habe beides gehört",()=>(qr(),"✓ Gemerkt"))]],"Zuerst klingelt es, dann spricht eine Stimme. Nichts gehört? Oben ein anderes Gerät wählen und noch einmal",Le(Ue(),"noch nicht gehört")),e.T("Mit der Stimme sprechen","eingabe",!0,"Empfohlen: an. Du sprichst mit Anrufern und Fahrzeugen. Aus: Du tippst alles")];if(n.eingabe){const u=Qe.find(b=>/ausgewogen/i.test(b.label))??Qe[0],m=j[`wh:${u.name}`],g=k&&t===!1&&!m?[f(`Laden (${u.mb} MB)`,async()=>(await C(`wh:${u.name}`,"startet …",b=>At(u.name,(v,G)=>b(G?`wird geladen … ${Se(v,G)}`:`${Math.round(v/1e6)} MB`))),rn({modell:u.name}),"Spracherkennung ist bereit"),{},U)]:[];g.push({l:"Andere Größe …",sub:"whisper"}),l.push(e.B("Spracherkennung",g,"Damit LeitWerk versteht, was du sagst. Läuft nur auf deinem PC, ohne Internet",m?{chip:m,dot:oe}:t===null?{chip:P,dot:p}:Le(t,"noch nicht geladen"))),ht()==="getrennt"?l.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")):l.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System","Beim Headset: das Mikrofon des Headsets")),l.push(e.B("Mikrofon testen",[f("Testen – 4 Sekunden sprechen",()=>xe("telefon"))],"Klicken und z. B. sagen: „Notruf 144, wo genau ist der Notfallort?“ – danach steht da, was verstanden wurde",Le(i,"noch nicht getestet"))),l.push(...Pe(e,"telefon"))}return l.push(e.H("Schritt 2 · Sprechtasten")),n.eingabe?(l.push(e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer")),l.push(e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Solange du sie hältst, sendest du im Funk")),l.push(Mn(e,!1))):l.push(e.I("Sprechtasten","nicht nötig","Die Spracheingabe ist aus – du tippst deine Fragen und Funksprüche",p)),l.push(e.H("Schritt 3 · Wer spielt die Anrufer?")),l.push(xn(e)),l.push(e.B("Einrichten",[...de()==="gemini"?[{l:"Gemini-Schlüssel …",sub:"gemini"}]:[],{l:"Lokale KI …",sub:"modelle"}],de()==="gemini"?"Schlüssel holen und einfügen. Dazu am besten ein kleines lokales Modell als Rückfall":"Ein Sprachmodell laden – LeitWerk schlägt die passende Größe für deinen PC vor",Le(a,"noch nicht bereit"))),l.push(e.H("Zum Ausprobieren")),l.push(e.B("Probeanruf",[f("Starten",Ut)],n.eingabe?"Es klingelt, ein Anrufer spricht, dann antwortest du":"Es klingelt und ein Anrufer spricht",j.probeanruf?{chip:j.probeanruf,dot:oe}:wr()?{chip:"✓ gemacht",dot:D}:{chip:"freiwillig",dot:p})),l.push(e.B("Mehr einstellen",[{l:"Kopfhörer & Mikrofon",go:["platz","audio"]},{l:"Telefon, Funk & KI",go:["platz","gespraech"]}],"Lautstärken, Funk, Stimmen und alles Weitere")),l}const xn=e=>e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: klingt am natürlichsten, braucht Internet und einen kostenlosen Schlüssel. Lokal: läuft auf deinem PC, braucht einen kräftigen Rechner"),Oe=()=>!!d.ki?.laeuft&&W(ke().modell);function qt(e){const n=de()==="gemini",t=[xn(e)];return n&&t.push(e.H("Gemini einrichten – 3 Schritte, etwa 2 Minuten"),...he(e).slice(0,3)),t.push(e.H(n?"Lokale KI als Rückfall – bitte zumindest ein kleines Modell":"Lokale KI einrichten")),k&&t.push(e.I(n?"Warum auch lokal?":"Welches Modell?",Oe()?"✓ bereit":"empfohlen",n?"Fällt Gemini aus (kein Internet, Tageslimit erreicht), übernimmt die lokale KI. Ohne Modell kann es dann zu Problemen kommen: Anrufer antworten nur noch sehr einfach":"Nimm im Zweifel das mit „empfohlen“. Ohne Modell antworten die Anrufer nur sehr einfach",Oe()?D:K)),t.push(ae(e)),k&&d.ki?.laeuft&&t.push(...Q(e,!0)),t}function Yt(e){const n=(t,i,r)=>{const a=Ae(t);return e.B(i,[Un(t),Jn(t),{l:"Mehr …",sub:t}],r,a?{chip:pn(a),dot:D}:{chip:"eingebaut",dot:p})};return[n("notruf","Notruf (RD)","Deine Fragen und Einsatzcodes für Notrufe. Ohne Datei: das eingebaute LeitWerk-Codesystem"),n("ktsek","Krankentransport & Überstellung (KT/SEK)","Deine Codes für Krankentransporte und Überstellungen. Ohne Datei: die eingebauten Transportcodes"),e.B("Namen und Kennungen",[Yn(),qn(),{l:"Mehr …",sub:"namen"}],"Fahrzeugkennungen, Dienststellen, Organisationen und Hubschrauber so, wie sie bei dir heißen. Ohne Datei: neutrale Namen",E.namen.length?{chip:`${F(E.namen.length)} Namen aktiv`,dot:D}:{chip:"neutral",dot:p}),e.B("So geht’s am einfachsten",[],"Beispieldatei herunterladen, ausfüllen und wieder hochladen. In jeder Beispieldatei steht oben eine Anleitung, mit der dir auch eine KI die Datei ausfüllen kann")]}const Xt=e=>[e.R("Lautstärke aller Töne","tlaut",0,100,5,80,n=>`${n} %`),...ce(e),e.B("Eigene Töne",[{l:"Hochladen …",sub:"toene"}],"Eigene Klingeltöne und kurze Töne (MP3, WAV) hochladen und danach oben auswählen")],Qt=e=>V().eingabe?[Mn(e,!0)]:[e.I("Ausprobieren","nicht nötig","Die Spracheingabe ist aus – du schreibst deine Funksprüche",p)];function ei(e,n){const t=V();if(n==="hoeren")return Ue()?t.eingabe?gn()===!1?{t:Object.keys(j).some(i=>i.startsWith("wh:"))?"Die Spracherkennung wird noch geladen.":k&&!d.whisper?"Die Spracherkennung wird geprüft …":"Lade noch die Spracherkennung."}:Sn()?null:{t:"Teste noch dein Mikrofon."}:null:{t:"Spiel den Probeton ab und klick auf „Ich habe beides gehört“."};if(n==="tasten")return t.eingabe&&!(e==="pilot"?zn():Je())?{t:"Probier noch eine Sprechtaste aus."}:null;if(n==="ki")return de()==="gemini"?qe()?Ye()?k&&!Oe()?{t:"Tipp: Lade bitte zumindest ein kleines lokales Modell. Ohne Rückfall kann es zu Problemen kommen, wenn Gemini ausfällt.",nurTipp:!0}:null:{t:"Klick beim Schlüssel noch auf „Prüfen“."}:{t:"Füge noch deinen Gemini-Schlüssel ein – oder wähle „Lokal“."}:Re()===!1?{t:"Lade noch ein lokales Modell. Ohne antworten die Anrufer nur sehr einfach.",trotzdem:"Ohne lokale KI weiter"}:null;if(n==="hangar"){if(!k)return null;const i=Ie();return!i.bereit||i.sucht?{t:"Deine Hubschrauber werden gesucht …",trotzdem:"Ohne Suche weiter"}:i.laeuft?{t:"Wird gerade eingebaut …"}:i.offen?{t:`${i.offen} ${i.offen===1?"Teil fehlt":"Teile fehlen"} noch. Klick auf „Alles einrichten“.`,trotzdem:"Später machen"}:null}return null}function Pn(e,n){const t=V(),i=s=>[{l:"Ansehen",act:()=>void Gr.f?.(s)}],r=(s,o,c,l,u="fehlt noch")=>e.B(s,i(o),"",c===null?{chip:l,dot:p}:c?{chip:`✓ ${l}`,dot:D}:{chip:u,dot:K}),a=[r("Hören","hoeren",Ue(),"Probeton gehört"),r("Mikrofon und Spracherkennung","hoeren",t.eingabe?Sn()&&gn()!==!1:null,t.eingabe?"bereit":"aus – du schreibst"),r("Sprechtaste","tasten",t.eingabe?n==="pilot"?zn():Je():null,t.eingabe?"erkannt":"nicht nötig")];if(n==="dispo"){const s=de()==="gemini";a.push(r("Anrufer-KI","ki",Re(),Re()===null?P:s?"Gemini bereit":"lokale KI bereit")),s&&k&&a.push(r("Lokale KI als Rückfall","ki",Oe(),"bereit","empfohlen – noch kein Modell"));const o=[Ae("notruf")&&"Notruf",Ae("ktsek")&&"KT/SEK",E.namen.length>0&&"Namen"].filter(Boolean).join(", ");a.push(r("Eigene Dateien","dateien",o?!0:null,o||"keine – eingebaute Daten"))}else{const s=Ie();a.push(r("Hangar","hangar",!k||!s.simDa?null:s.offen===0,k?s.simDa?`alles eingebaut${s.neustart?" – Simulator neu starten":""}`:"kein Simulator":P,`${s.offen} offen`))}return a}let De={t:"",fehler:!1};function ni(e){if(!k)return[e.I("Mein Hangar",P,"Hubschrauber erkennen und Cockpit-Teile einbauen geht nur im installierten Programm",p)];const n=Ie();return!n.bereit&&!n.sucht&&!n.fehler&&queueMicrotask(()=>void Gt()),[{...Ga(i=>{De={t:"",fehler:!1},Promise.resolve().then(i).then(r=>De={t:typeof r=="string"&&r!=="Alles eingebaut"?r:"",fehler:!1}).catch(r=>De={t:ze(r),fehler:!0}).finally(T)}),t:"hangar",meldung:De.t,meldCls:De.fehler?"hg-meld hg-rot":"hg-meld"}]}function ti(e){const n=ht(),t=n==="getrennt",i=[e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten. Bei Lautsprechern nicht „Freisprechen“ verwenden – sonst hört sich der Anrufer selbst"),e.H("Hören")];return k||i.push(e.I("Geräte wählen",P,"Im Browser kommt alles aus dem Gerät, das am Computer eingestellt ist",p)),t?(i.push(e.L("Telefon: Anrufer","sdev",["Wie das System"],"Wie das System","Hier hörst du die Anrufer")),i.push(e.B("",[f("▶ Testen",()=>(sn("w"),"▶ Stimme"))])),i.push(e.L("Funk: Fahrzeuge","fdev",["Wie am Telefon"],"Wie am Telefon","Hier hörst du den Funk")),i.push(e.B("",[f("▶ Testen",Zt)])),i.push(e.L("Töne (Klingeln, Funk-Piep)","tdev",["Wie das System"],"Wie das System","Z. B. Klingeln über die Lautsprecher, damit du es auch ohne Headset hörst")),i.push(e.B("",[f("▶ Testen",()=>(an("notruf",void 0,70),"▶ Klingeln"))])),i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Im Headset: Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))):(i.push(e.L(n==="headset"?"Headset":"Lautsprecher","sdev",["Wie das System"],"Wie das System","Anrufer, Funk und Töne kommen alle hier heraus")),i.push(e.B("Probeton",[f("▶ Abspielen",_n)],"Zuerst klingelt es, dann spricht eine Stimme")),n==="headset"&&i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))),i.push(e.H("Sprechen")),t?(i.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")),i.push(e.B("",[f("Testen – 4 Sekunden sprechen",()=>xe("telefon"))])),i.push(...Pe(e,"telefon")),i.push(e.L("Mikrofon für den Funk","micFunk",["Wie am Telefon"],"Wie am Telefon")),i.push(e.B("",[f("Testen – 4 Sekunden sprechen",()=>xe("funk"))])),i.push(...Pe(e,"funk"))):(i.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System",n==="headset"?"Das Mikrofon des Headsets":"Am besten ein Mikrofon nahe am Mund")),i.push(e.B("Mikrofon testen",[f("Testen – 4 Sekunden sprechen",()=>xe("telefon"))],"Klicken und sprechen – danach steht da, was verstanden wurde")),i.push(...Pe(e,"telefon"))),i.push(e.H("Lautstärken")),i.push(e.R("Anrufer am Telefon","slaut",0,100,5,85,r=>`${r} %`)),i.push(e.R("Fahrzeuge im Funk","sfLautKi",0,150,5,100,r=>`${r} %`,"Fahrzeuge, die der Computer spricht")),i.push(e.R("Mitspieler im Funk","sfLaut",0,150,5,90,r=>`${r} %`,"Stimmen echter Spieler (Disponenten, Piloten)")),i.push(e.R("Andere Funkgruppen","fgLaut",0,100,5,60,r=>`${r} %`,"Gruppen, die du nur mithörst – dringende Rufe kommen immer voll")),i.push(e.L("Funk, während du telefonierst","fTel",["Normal","Leiser","Stumm"],"Leiser","Dringende Rufe bleiben hörbar")),i.push(e.R("Töne","tlaut",0,100,5,80,r=>`${r} %`,"Klingeln, Funk-Piep, Chat")),i.push(e.R("Deine Stimme im Funk","sfSende",0,200,5,100,r=>`${r} %`,"Wie laut dich die Mitspieler hören")),i.push(e.H("Tipps")),i.push(e.I("Bluetooth-Headset","","Viele Bluetooth-Headsets klingen schlecht, sobald das Mikrofon an ist. Ein Headset mit Kabel oder USB ist besser",p)),i.push(e.I("Nichts zu hören?","","Lautstärke am Computer prüfen und oben das richtige Gerät wählen. Neu angesteckte Geräte erscheinen nach dem Neustart von LeitWerk",p)),i}function ii(e){const n=V(),t=Ye(),i=qe(),r=ke().modell,a=Ce.find(m=>m.name===r),s=d.ram?pt(d.ram):null,o=`${a?`${en[a.stufe]}: `:""}${r}${d.ram?` · dein PC: ${d.ram} GB Arbeitsspeicher${s?`, passend: ${en[s]}`:""}`:""}`,c=k?d.ki===void 0?{chip:r,dot:p}:W(r)?{chip:"bereit",dot:D}:{chip:"noch nicht geladen",dot:K}:{chip:P,dot:p},l=d.piper?.length??0,u=Qe.find(m=>m.name===n.modell);return[e.H("Telefon"),e.T("Ich nehme Notrufe an","notrufe",!0,"Aus: Bei dir klingelt kein Notruf (z. B. wenn du nur den Funk machst)"),e.T("Ich nehme die KT-Hotline an","kthot",!0,"Bestellungen von Krankentransporten"),e.T("Ich nehme Überstellungen an","ueberst",!0,"Anrufe von Krankenhäusern, die einen Patienten verlegen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Aus: Du tippst deine Fragen"),e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer"),e.T("Erkannten Text gleich abschicken","autosend",!0,"Aus: Du kannst den Text vor dem Abschicken noch ändern"),e.T("Freisprechen (ohne Sprechtaste)","freispr",!1,"Der Anrufer hört dich, sobald du sprichst – nur mit Headset, sonst hört er sich selbst"),e.T("Anrufer vorlesen","vorl",!0,"Aus: Du liest nur mit, was der Anrufer sagt"),e.T("Telefonklang","klang",!0,"Der Anrufer klingt wie am Telefon – über Handy (manchmal mit Aussetzern) oder Festnetz. Nur mit Gemini"),e.S("Hintergrundgeräusche","hgr",["Aus","Dezent","Realistisch"],"Dezent","Was man beim Anrufer hört: Straße, Wohnung, Wind, Stöhnen, Husten, Hund … – passend zum Notfall. Nur mit Gemini"),e.T("Knopf „Gespräch exportieren“","gexp",!1,"Speichert ein Gespräch als Datei – zum Melden von Fehlern"),e.H("Funk"),e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Spricht in die Gruppe, die am Funkgerät gewählt ist"),e.K("Eigene Funktaste: normale Gruppe","kFunkN","–","Nur wenn du für jede Gruppe eine eigene Taste willst"),e.K("Eigene Funktaste: RD-NOE-09","kF09","–","Gruppe für Großeinsätze"),e.K("Eigene Funktaste: RD-NOE-10","kF10","–","Zweite Gruppe für Großeinsätze"),e.T("Funk vorlesen","fvorl",!0,"Aus: Du liest die Funksprüche nur mit"),e.T("Funk-Klang","fklang",!0,"Stimmen klingen blechern wie im echten Funk"),e.T("Echte Disponenten hören","echteD",!0,"Nur im Mehrspieler"),e.T("Echte Piloten hören","echteP",!0,"Nur im Mehrspieler"),e.T("Funkmeldungen manchmal unvollständig","unvoll",!0,"Wie im echten Leben: Manchmal fehlt etwas, dann fragst du nach"),e.T("Funk-Aufnahmen an Fehlerberichte anhängen","sfAufn",!1,"Die letzten 10 eigenen Funksprüche – hilft, die Spracherkennung zu verbessern"),e.H("KI – wer spricht Anrufer und Fahrzeuge?"),e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet. Lokal: läuft auf deinem PC. Fällt Gemini aus, springt die lokale KI ein"),e.B("Gemini",[{l:"Einrichten …",sub:"gemini"},f("Testen",ne)],"Kostenloser Schlüssel von Google – bleibt nur auf deinem PC",t?{chip:"bereit",dot:D}:i?{chip:"Schlüssel nicht geprüft",dot:K}:{chip:"nicht eingerichtet",dot:p}),e.T("Gemini versteht den Funk","gfunk",!1,"Test: kennt alle Fahrzeuge, schreibt Rufnamen richtig"),e.T("Fahrzeuge sprechen mit Gemini","gfzg",!1,"Jedes Fahrzeug mit eigener Stimme (immer an, wenn Gemini die Anrufer spielt)"),ae(e),e.B("Lokale KI: Sprachmodell",[{l:"Wählen …",sub:"modelle"}],o,c),e.T("Lokale KI verwenden","lokal",!0,"Aus: Die Anrufer antworten mit vorbereiteten Sätzen"),e.T("Lokale KI beim Beenden schließen","olbeend",!0),e.T("Schnelles Gespräch (Test)","schnell",!1,"Anrufer fängt früher zu sprechen an"),e.B("Ausprobieren",[f("Testanruf",async()=>de()==="gemini"&&i?ne():`Anrufer: „${(await ue()).antwort}“`),f("Wie schnell?",async()=>{if(de()==="gemini"&&i)return ne();const{s1:m,s2:g}=await ue();return`${g<=5?"Flüssig – passt gut":g<=10?"Brauchbar":g<=18?"Eher langsam – ein kleineres Modell wäre flüssiger":"Zu langsam – bitte ein kleineres Modell"}: erste Wörter nach ${fe(m)} s, fertig nach ${fe(g)} s`},{},N)],"Ein kurzes Probegespräch ohne Spiel (das erste dauert länger)"),e.H("Stimmen und Spracherkennung"),e.B("Stimmen",[{l:"Wählen …",sub:"piper"}],"Je mehr Stimmen, desto abwechslungsreicher klingen Anrufer und Fahrzeuge (Piper, läuft auf deinem PC)",k?d.piper===void 0?{chip:H,dot:p}:l?{chip:`${l} geladen`,dot:D}:{chip:"Computerstimme",dot:K}:{chip:P,dot:p}),e.R("Sprechtempo","tempo",70,140,5,100,m=>`${m} %`),e.B("Spracherkennung",[{l:"Wählen …",sub:"whisper"}],"Versteht, was du sagst (Whisper, läuft auf deinem PC)",k?d.whisper===void 0?{chip:H,dot:p}:d.whisper.includes(n.modell)?{chip:u?u.label.split(/\s+–\s+/)[0]:"bereit",dot:D}:{chip:"noch nicht geladen",dot:K}:{chip:P,dot:p}),e.B("Alles in Ruhe einrichten",[{l:"Zum Einrichten",go:["platz","einrichten"]}],"Schritt für Schritt mit Probeanruf")]}let $e=null;function ri(e){const n=mr(),t=(c,l)=>[c,l(n.heute),l(n.woche),l(n.gesamt)],i=c=>l=>Or(l[c]),r=c=>l=>String(l[c]),a=[e.H("Spielzeit"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("In LeitWerk (mit Menüs)",i("ges")),t("Disponiert",i("dispo")),t("Als Pilot",i("pilot")),t("davon geflogen",i("flug"))]),e.H("Selbst disponiert"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Notfälle",r("nf")),t("Krankentransporte (KT)",r("kt")),t("Überstellungen (SEK)",r("sek")),t("Anrufe angenommen",r("anrufe"))])],s=["transport",...xr].filter(c=>(n.gesamt.ende[c]??0)>0);s.length&&a.push(e.H("Wie deine Notfälle ausgingen"),e.TAB(["","Heute","Diese Woche","Gesamt"],s.map(c=>t(Yr[c],l=>String(l.ende[c]??0))))),(n.gesamt.pilot>0||n.gesamt.pEins+n.gesamt.pUeb>0)&&a.push(e.H("Als Pilot"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Einsätze geflogen",r("pEins")),t("Überstellungen geflogen",r("pUeb"))]));const o=n.monate.filter(c=>c.std>0);return o.length&&a.push(e.H("Stunden je Monat"),e.TAB(["Monat","Stunden"],o.map(c=>[new Date(`${c.monat}-01T12:00:00`).toLocaleDateString("de-AT",{month:"long",year:"numeric"}),c.std.toLocaleString("de-AT",{maximumFractionDigits:1})]))),a.push(e.I("Gezählt","nur auf diesem Rechner",`Seit dem Update auf 1.0.2-beta · ${n.gesamt.tage} Spieltag${n.gesamt.tage===1?"":"e"}. Nach 10 Minuten ohne Maus und Tastatur zählt die Zeit nicht weiter (als Pilot zählt sie, solange der Flugsimulator verbunden ist).`,p),e.H("Anonyme Statistik an LeitWerk"),e.T("Anonyme Spielstatistik senden","statistikSenden",!0,"Hilft zu sehen, wie viel gespielt wird. Nur Zahlen, Version und Windows/Mac – keine Namen, Orte, Gespräche oder Spielstände. Die Kennung ist zufällig und wechselt jeden Monat."),e.B("Was wird gesendet?",[f("Zeigen",async()=>{const c=Tt()??Xr(await lt().catch(()=>"?")),l=document.createElement("pre");return l.style.cssText="white-space: pre-wrap; font-size: 13px; margin: 0; max-height: 60vh; overflow: auto;",l.textContent=`${Tt()?"Zuletzt gesendet:":"So sieht die Nachricht für heute aus (noch nicht gesendet):"}

${JSON.stringify(c,null,2)}`,Pt({title:"Anonyme Spielstatistik",body:l,actions:[{label:"Schließen",kind:"primary"}]}),""})],"Genau diese Daten – einmal pro Stunde die Summen des Tages")),a}function ai(e){if(!$e||Date.now()-$e.um>5e3){const r=$e?.ok;pr().then(a=>{$e={ok:a,um:Date.now()},a!==r&&h()})}const n=kr(),t=$e?.ok,i=[e.H("Discord"),e.T("In Discord zeigen, dass ich LeitWerk spiele","discord",!0,"Freunde sehen „Spielt LeitWerk“ in deinem Profil und in der Mitgliederliste"),e.T("Details zeigen","discordDetails",!0,"Rolle, Funkgruppe, offene Einsätze und Spieltyp – nie Adressen, Namen oder Codes")];return n?t===void 0?i.push(e.I("Verbindung",H,"",p)):t?i.push(e.I("Verbindung","verbunden","Discord zeigt jetzt „Spielt LeitWerk“",D)):i.push(e.I("Verbindung","Discord läuft nicht",Nn()?"Discord (Programm, nicht im Browser) auf diesem Rechner starten – LeitWerk verbindet sich dann von selbst (spätestens nach 30 Sekunden)":"Nur im installierten Programm",K)):i.push(e.I("Verbindung","aus","Eingeschaltet erscheint es nach wenigen Sekunden",p)),i.push(e.I("Tipp","","Ganz ausschalten geht auch in Discord: Einstellungen › Aktivitätsprivatsphäre",p)),i}function si(e){return[e.T("Klingelton bei Anrufen","klingel",!0),e.T("Funk-Piep, wenn ein Fahrzeug ruft","fpiep",!0),e.R("Lautstärke der Töne","tlaut",0,100,5,80,n=>`${n} %`),e.H("Welcher Ton wann?"),...ce(e),e.H("Eigene Tondateien"),...B(e)]}function li(e){const n=[],t=hr();t.length||n.push(e.I("Gespeicherte Anordnungen","noch keine","Eigene Anordnungen speicherst du im Spiel unter „Anordnung“ – oder lädst sie unten aus einer Datei",p));for(const i of t)n.push(e.IT(i.name,i.fenster.length?`Hauptfenster + ${i.fenster.length} weitere${i.fenster.length>1?"":"s"} Fenster`:"Hauptfenster","","",{btns:[f("Übernehmen",async()=>Qr()?(await ea(i),"Übernommen"):(localStorage.setItem(na,JSON.stringify(i.haupt)),i.fenster.length?"Gilt beim nächsten Spielstart (ohne Nebenfenster)":"Gilt beim nächsten Spielstart")),f("Als Datei …",async()=>await be(`leitwerk-anordnung-${i.name}.json`,JSON.stringify(i,null,1),{name:"Anordnung",extensions:["json"]})?"Gespeichert":"Abgebrochen"),f("Löschen",()=>(fr(i.name),"Gelöscht"),{cfm:`„${i.name}“ löschen?`})]}));return n.push(e.B("Aus Datei",[y("Anordnung laden …",".json,application/json",async i=>{const r=await cn(i),a=ta(r);return Bn("Anordnungen",hn(i.name,"json"),r),`„${a.name}“ übernommen`})],"Zum Beispiel von einem Freund")),n}const mn=e=>e.name?.trim()||e.id;function oi(e){const n=En(!0).slice().sort((s,o)=>mn(s).localeCompare(mn(o),"de")),t=n.filter(s=>!vn(s.id)),i=s=>{const o=new Set(s.varianten.map(c=>Ir(c)));return o.size===1&&o.has("NA")?"ja":o.has("NA")?"teils":[...o].sort((c,l)=>nn(l)-nn(c))[0]==="RS"?"nein":`bis ${[...o].sort((c,l)=>nn(l)-nn(c))[0]}`},r=s=>`${vn(s.id)?mt(s.id)?"eingebaut, geändert":"eingebaut":"eigener"}${Wr(s.id)?"":" · aus"}`,a=n.map(s=>s.id);return[e.TAB(["Fall","Art","Notarzt","Herkunft"],n.map(s=>[mn(s),s.spezial?"besonderer Anruf":"Notfall",i(s),r(s)]),{suche:"Fälle durchsuchen …",neu:"Neuer Fall",anzahl:`${F(n.length)} Fälle · ${F(t.length)} eigene`,edit:!0,ding:"Fall",oeffnen:s=>cr(a[s]),neuZiel:"neuerFall",hint:"Stift öffnet den Fall-Editor (Telefonat, Abfrage, Ausgänge, Krankenhaus)"}),e.B("Prüfen",[f("Alle Fälle prüfen",()=>{const s=En(!0),o=ia(E.schema,s);if(!o.length)return`Alle ${F(s.length)} in Ordnung`;const c=new Set(o.map(u=>u.fall)),l=o[0];throw new Error(`${o.length} Problem${o.length===1?"":"e"} in ${c.size} Fäll${c.size===1?"":"en"} – z. B. ${l.fall}${l.variante?` (${l.variante})`:""}: ${l.fehler}`)})],"Telefonat, Verlauf, Krankenhaus stimmig?"),e.B("Import & Export",[y("Importieren …",".json,application/json",async s=>{const o=await cn(s),c=ra(o,!1);if(!c.neu&&!c.ersetzt)throw new Error(c.fehler[0]??"Keine Fälle in der Datei");return Bn("Fälle",hn(s.name,"json"),o),`${c.neu} neu, ${c.ersetzt} ersetzt${c.fehler.length?`, ${c.fehler.length} übersprungen (${c.fehler[0]})`:""}`}),f("Exportieren …",async()=>{const s=En(!0),o=s.filter(u=>!vn(u.id)||mt(u.id)),c=(o.length?o:s).map(u=>u.id);return await be(`leitwerk-faelle-${new Date().toISOString().slice(0,10)}.json`,aa(c),{name:"Fallpaket",extensions:["json"]})?`${c.length} ${o.length?"eigene/geänderte ":""}Fälle exportiert`:"Abgebrochen"})],"Fallpakete (JSON) – exportiert werden die eigenen und geänderten Fälle")]}function ui(){const e=E.settings.stufen.map(n=>({...n}));for(const n of yr())e.some(t=>t.stufe===n)||e.push(Fr(n)??Cr(n));return e}const di=Object.keys(ye).map(e=>ye[e]),ci=gt.map(e=>Tn[e]);function Rn(e){const n=structuredClone(E.settings);e(n),E.setSettings(n),Ca.call("neuPlanen").catch(()=>{})}function hi(e){const n=ui(),t=r=>[r.stufe,r.rettungsmittel||"– (Weitergabe)",r.nfsErforderlich?"ja":"nein",ye[r.notarzt]??r.notarzt,r.sondersignal?"ja":"nein",Tn[r.kategorie]??r.kategorie,`${r.transportProzent} %`],i=[e.T("Rendezvous RTW – NEF","rdv",!0,"NEF mehr als 15 min entfernt: RTW fährt los und trifft das NEF unterwegs"),e.N("Toleranz für besser passende Rettungsmittel","tol",5,"min"),e.H("Stufen-Zuordnung")];return we.alarmierung&&i.push(e.I("Nicht gespeichert",we.alarmierung,"",on)),i.push(e.TAB(["Stufe","Rettungsmittel","NFS","Notarzt","Signal","Kategorie","Transport"],n.map(t),{edit:!0,neu:"Neue Stufe",ding:"Stufe",typen:["text","text","tog",["sel",di],"tog",["sel",ci],"num"],hint:"„>“ trennt die Ränge, „/“ heißt gleichwertig. Ein schlechter passendes Rettungsmittel kommt nur, wenn das bessere mehr als die Toleranz länger braucht.",speichern:(r,a)=>Ge("alarmierung",()=>{const s=r>=0?n[r]:void 0,o=(a[0]??"").trim();if(!o)throw new Error("Bitte einen Namen für die Stufe eingeben");if(n.some(u=>u.stufe===o&&u!==s))throw new Error(`Die Stufe „${o}“ gibt es schon`);const c=(a[1]??"").trim(),l={stufe:o,rettungsmittel:/^–|weitergabe/i.test(c)||!c?"":c.toUpperCase().replace(/\s+/g,""),nfsErforderlich:a[2]==="ja",notarzt:Object.keys(ye).find(u=>ye[u]===a[3])??s?.notarzt??"nein",sondersignal:a[4]==="ja",kategorie:gt.find(u=>Tn[u]===a[5])??s?.kategorie??"dringend",transportProzent:Math.max(0,Math.min(100,Math.round(parseFloat(String(a[6]).replace(",","."))||0)))};Rn(u=>{const m=s?u.stufen.findIndex(g=>g.stufe===s.stufe):-1;m>=0?u.stufen[m]=l:u.stufen.push(l)})}),loeschen:r=>Ge("alarmierung",()=>{const a=n[r];if(!a)return;const s=sa().stufen.find(o=>o.stufe===a.stufe);Rn(o=>{s?o.stufen=o.stufen.map(c=>c.stufe===a.stufe?{...s}:c):o.stufen=o.stufen.filter(c=>c.stufe!==a.stufe)})})})),i}async function Ge(e,n){try{await n(),delete we[e]}catch(t){we[e]=ze(t),console.warn("Hauptmenü speichern",t)}T()}const fi={stations:"ds",vehicles:"fz",hospitals:"kh",pois:"poi",templates:"ev",codes:"code"},He=e=>`${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}`;async function je(e,n,t){const i=e.trim();if(n&&i===(t??"").trim())return{lat:n.lat,lon:n.lon};if(!i)throw new Error("Bitte die Lage angeben (Breite, Länge oder eine Adresse)");const r=i.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)??i.match(/^(-?\d+(?:,\d+)?)\s*[;\s]\s*(-?\d+(?:,\d+)?)$/);if(r){let s=Number(r[1].replace(",",".")),o=Number(r[2].replace(",","."));const c=u=>u>=44&&u<=52,l=u=>u>=7&&u<=21;if(!c(s)&&c(o)&&l(s)&&([s,o]=[o,s]),!c(s)||!l(o))throw new Error(`Koordinate ${i} liegt außerhalb des Kartengebiets`);return{lat:s,lon:o}}const a=(await Wa(i,1).catch(()=>[]))[0];if(!a)throw new Error(`„${i}“ nicht gefunden – bitte Koordinaten angeben (Breite, Länge)`);return{lat:a.lat,lon:a.lon}}const On=new Map;function gi(e,n,t){const i=It(Fn[`tq_${t}`]??"").trim(),r=On.get(e);if(r&&r.stand===Te&&r.q===i)return r.d;const a=E.list(e);let s=a,o;if(a.length<=2e3)o=a.map(n);else{const l=[];o=[];for(const u of a){const m=n(u);if(!(i&&!It(m.join(" ")).includes(i))&&(l.push(u),o.push(m),l.length>=200))break}s=l}const c={recs:s,rows:o,gesamt:a.length};return On.set(e,{stand:Te,q:i,d:c}),c}const mi=(e,n)=>e.recs.length<e.gesamt?`${F(e.gesamt)} ${n} · ${F(e.recs.length)} gezeigt – Suche zeigt mehr`:`${F(e.gesamt)} ${n}`;function pi(e,n){return e.B("Import & Export",[{l:"CSV importieren …",imp:!0},f("Exportieren …",async()=>{const t=la(n,E.list(n),E.list("stations"));return await be(`leitwerk_${oa[n]}.csv`,t)?`${ua[n]} exportiert`:"Abgebrochen"})],"CSV-Dateien · erst prüfen, dann ergänzen oder ersetzen · Vorlage und Beispiel liegen in Dokumente/LeitWerk")}function Be(e,n,t,i){const r=gi(t,i.zeile,n),a=[];return we[n]&&a.push(e.I("Nicht gespeichert",we[n],"",on)),a.push(e.TAB(i.cols,r.rows,{...i.x,edit:!0,anzahl:mi(r,i.wort),speichern:(s,o)=>Ge(n,async()=>{const c=s>=0?r.recs[s]:void 0,l=await i.bauen(c,o.map(u=>String(u??"")),s>=0?r.rows[s]:void 0);E.upsert(t,l)}),loeschen:s=>Ge(n,()=>{const o=r.recs[s];o&&E.remove(t,o.id)})})),a.push(pi(e,t)),a}const Ke=(e,n,t)=>({id:e?.id??E.newId(fi[n]),hinweis:t.trim(),herkunft:e?.herkunft==="import"?"import":"manuell",herkunftDetail:e?.herkunftDetail}),se=(e,n,t)=>!n||(e[t]??"")!==(n[t]??"");function ki(e){const n=E.list("stations"),t=new Map(n.map(a=>[a.id,a.name])),i=a=>`${a.typ}${a.aufbau==="gross"&&a.typ!=="RTW-C"?" (groß)":""}`,r=a=>a.ersatzFuer?`nur bei Flugverbot (Ersatz für ${a.ersatzFuer})`:Ia(a.dienstplan);return Be(e,"fahrzeuge","vehicles",{cols:["Funkrufname","Kurzname","Kategorie","Typ","Dienststelle","Dienstplan","Aktiv"],wort:"Fahrzeuge",zeile:a=>[a.funkrufname,a.kurzname,a.kategorie,i(a),t.get(a.dienststelleId)??"⚠ fehlt",r(a),a.aktiv?"ja":"nein",a.nachtflug?"ja":"nein",a.ersatzFuer??"",a.hinweis??""],x:{suche:"Fahrzeug suchen …",neu:"Neues Fahrzeug",ding:"Fahrzeug",typen:["text","text",["sel",[...Et]],"text","text","plan","tog"],extra:[["Nachtflug","tog","nein"],["Ersatz für","text",""],["Hinweis","text",""]]},bauen:(a,s,o)=>{const c=s[0].trim();if(!c)throw new Error("Bitte einen Funkrufnamen eingeben");const l=Et.includes(s[2])?s[2]:a?.kategorie??"RTW";let u=a?.dienststelleId??"";if(se(s,o,4)||!a){const x=s[4].trim().toLowerCase(),Z=n.filter(le=>le.name.trim().toLowerCase()===x);if(!Z.length)throw new Error(`Dienststelle „${s[4]}“ gibt es nicht`);if(Z.length>1&&!Z.some(le=>le.id===u))throw new Error(`Dienststelle „${s[4]}“ gibt es mehrmals – bitte im Spiel unter Daten zuordnen`);u=Z.some(le=>le.id===u)?u:Z[0].id}let m=s[3].replace(/\s*\(groß\)\s*$/,"").trim(),g=a?.aufbau;a&&!se(s,o,3)?m=a.kategorie===l?a.typ:l:se(s,o,3)&&(g=/\(groß\)\s*$/.test(s[3])?"gross":void 0),m||(m=l);let b=a?.dienstplan;if(!a||se(s,o,5)){const x=da(s[5]);if(x.fehler)throw new Error(x.fehler);b=x.plan}const v={...a??{},...Ke(a,"vehicles",s[9]??""),funkrufname:c,kurzname:s[1].trim(),kategorie:l,typ:m,dienststelleId:u,aktiv:s[6]==="ja",nachtflug:s[7]==="ja",dienstplan:b??[]};g?v.aufbau=g:delete v.aufbau;const G=(s[8]??"").trim();(G||a?.ersatzFuer!==void 0)&&(v.ersatzFuer=G);const ee=[v];if(v.typ.toUpperCase()==="RTW-C"){v.typ="RTW-C",v.aufbau="gross";for(const x of E.list("vehicles"))x.id!==v.id&&x.dienststelleId===v.dienststelleId&&x.typ.trim().toUpperCase()==="RTW-C"&&ee.push({...x,typ:"RTW",aufbau:"gross"})}return ee}})}function bi(e){const n=new Map;for(const i of E.list("vehicles"))n.set(i.dienststelleId,(n.get(i.dienststelleId)??0)+1);const t=[...new Set([...dr,...E.list("stations").map(i=>i.typ).filter(Boolean)])];return Be(e,"dienststellen","stations",{cols:["Name","Typ","Ort","Bezirk","Fahrzeuge"],wort:"Dienststellen",zeile:i=>[i.name,i.typ,i.ort,i.bezirk,String(n.get(i.id)??0),i.adresse??"",He(i),i.hinweis??""],x:{suche:"Dienststelle suchen …",neu:"Neue Dienststelle",ding:"Dienststelle",typen:["text",["sel",t],"text","text","fix"],extra:[["Adresse","text",""],["Lage","lage",""],["Hinweis","text",""]]},bauen:async(i,r,a)=>{const s=r[0].trim();if(!s)throw new Error("Bitte einen Namen eingeben");const o=await je(r[6]||(i?"":r[5]),i,a?.[6]);return[{...i??{},...Ke(i,"stations",r[7]??""),name:s,typ:r[1]||"Rettungsdienst",organisation:i?.organisation??"",ort:r[2].trim(),bezirk:r[3].trim(),adresse:(r[5]??"").trim(),lat:o.lat,lon:o.lon}]}})}const wi=new Map(ji.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Si=new Map(Zi.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Gn=(e,n,t)=>e.split(/\s*[;,]\s*/).map(i=>i.trim()).filter(Boolean).map(i=>{const r=n.get(i.toLowerCase());if(!r)throw new Error(`${t} „${i}“ gibt es nicht`);return r});function zi(e){return Be(e,"krankenhaeuser","hospitals",{cols:["Name","Kurzname","Ort"],wort:"Krankenhäuser",zeile:n=>[n.name,n.kurzname,n.ort,He(n),fa(n.zufahrt),ga(n.landeplatz),(n.einrichtungen??[]).map(t=>ma(t)?.name??t).join(", "),(n.akutAus??[]).map(t=>pa(t)?.name??t).join(", "),"",n.hinweis??""],x:{suche:"Krankenhaus suchen …",neu:"Neues Krankenhaus",ding:"Krankenhaus",typen:["text","text","text"],extra:[["Lage","lage",""],["Rettungszufahrt","text",""],["Hubschrauberlandeplatz","text",""],["Einrichtungen","einr",""],["Akut-Bereiche aus","text",""],["Aufnahme bei Notfällen","khlink",""],["Hinweis","text",""]],hint:"„Akut-Bereiche aus“ mit Komma getrennt · Öffnungszeiten der Akut-Bereiche unter KH-Aufnahme"},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Namen eingeben");const a=await je(t[3],n,i?.[3]),s={...n??{},...Ke(n,"hospitals",t[9]??""),name:r,kurzname:t[1].trim(),ort:t[2].trim(),lat:a.lat,lon:a.lon};if((!n||se(t,i,6))&&(s.einrichtungen=Gn(t[6],wi,"Einrichtung")),(!n||se(t,i,7))&&(s.akutAus=Gn(t[7],Si,"Akut-Abteilung")),!n||se(t,i,4)){const o=ca(t[4]);if(t[4].trim()&&!o)throw new Error("Zufahrt: bitte so angeben: einfahrt=48.41296,15.61544; p=48.41247,15.61458");s.zufahrt=o}if(!n||se(t,i,5)){const o=ha(t[5]);if(t[5].trim()&&!o)throw new Error("Landeplatz: bitte Koordinaten („48.41210,15.61480“) oder „kein“ angeben");s.landeplatz=o}return delete s.abteilungen,delete s.bereiche,[s]}})}function Ai(e){const n=t=>_a(t).map(Ma).join(", ");return Be(e,"pois","pois",{cols:["Name","Kategorien","Ort"],wort:"Orte",zeile:t=>[t.name,n(t),t.ort,He(t),t.hinweis??""],x:{suche:"Ort suchen …",neu:"Neuer Ort",ding:"Ort",typen:["text","text","text"],extra:[["Lage","lage",""],["Hinweis","text",""]],hint:"Kategorien mit Komma getrennt, z. B. „Pflegeheim, Schule“"},bauen:async(t,i,r)=>{const a=i[0].trim();if(!a)throw new Error("Bitte einen Namen eingeben");const s=await je(i[3],t,r?.[3]);let o=t?.typ??"";if(!t||se(i,r,1)){const l=[],u=[];for(const m of i[1].split(/\s*[;,]\s*/).map(g=>g.trim()).filter(Boolean)){const g=ka.find(b=>!b.liste&&(b.key===m.toLowerCase()||b.label.toLowerCase()===m.toLowerCase()));g?l.push(g.key):u.push(m)}o=ba(l,u.join(", "))}return[{...t??{},...Ke(t,"pois",i[4]??""),name:a,typ:o,ort:i[2].trim(),lat:s.lat,lon:s.lon}]}})}const Ti=["nach Stufe","ja","nein"];function Ei(e){return Be(e,"vorlagen","templates",{cols:["Code","Adresse","Meldung"],wort:"Vorlagen",zeile:n=>[n.code,n.adresse,n.meldung,He(n),n.patientAlter==null?"":String(n.patientAlter),n.transport==null?"nach Stufe":n.transport?"ja":"nein",n.hinweis??""],x:{suche:"Vorlage suchen …",neu:"Neue Vorlage",ding:"Vorlage",typen:["text","text","text"],extra:[["Lage","lage",""],["Patient Alter","text",""],["Transport",["sel",Ti],"nach Stufe"],["Hinweis","text",""]]},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Code eingeben");const a=await je(t[3]||(n&&!se(t,i,1)?"":t[1]),n,i?.[3]),s=t[4].trim();if(s&&!Number.isFinite(Number(s)))throw new Error(`Alter „${s}“ ist keine Zahl`);return[{...n??{},...Ke(n,"templates",t[6]??""),code:r,adresse:t[1].trim(),meldung:t[2].trim(),lat:a.lat,lon:a.lon,patientAlter:s===""?null:Number(s),transport:t[5]==="ja"?!0:t[5]==="nein"?!1:null}]}})}function vi(e){const n=dt(),t=Ae("notruf"),i=t?t.replace(/\.(json|csv|txt)$/i,""):null,r=E.schema?Object.keys(E.schema.kapitel).length:new Set(n.map(u=>u.gruppenname)).size,a=ct(),s=E.ktSatzRoh?E.ktSatzRoh.name||"Eigener Satz":null,o=i?`Eigene Datei: ${i}`:"LeitWerk-Codesystem (eingebaut)",c=s?`Eigene Datei: ${s}`:"LeitWerk-Transportcodes (eingebaut)",l=u=>u.gruppe?`${u.gruppe} - ${u.gruppenname}`:u.gruppenname;return[e.I("Notruf (RD)",o,`${F(n.length)} Codes in ${r} Kapiteln${E.schema?", mit Abfrage":""}`,n.length?D:K),e.I("Krankentransport & Überstellung (KT/SEK)",c,`${F(a.length)} Codes, mit KT-Abfrage`,a.length?D:K),e.B("Eigene Codes & Abfrage",[{l:"Notruf (RD)",go:["real","notruf"]},{l:"KT/SEK",go:["real","ktsek"]}],"Unter Eigene Dateien hochladen und umschalten – jeder Spieler selbst"),e.S("Codeliste","codeart",["Notruf (RD)","KT/SEK"],"Notruf (RD)"),e.TAB(["Code","Name","Kategorie","Kapitel"],n.map(u=>[u.code,u.beschreibung,u.stufe,l(u)]),{suche:"Code suchen …",anzahl:`${F(n.length)} Codes · ${i??"LeitWerk-Codesystem"}`,when:u=>u("codeart","Notruf (RD)")==="Notruf (RD)"}),e.TAB(["Code","Name","Kapitel","Art"],a.map(u=>[u.code,u.name,u.kapitel,u.gruppe]),{suche:"Code suchen …",anzahl:`${F(a.length)} Codes · ${s??"LeitWerk-Transportcodes"}`,when:u=>u("codeart","Notruf (RD)")==="KT/SEK"})]}const Li={alarmWache:"alarmiert auf der Wache",alarmFunk:"alarmiert über Funk"},Hn=e=>Pa[e]??Li[e]??e;function Di(e){return[e.H("Bedeutung · Nummer · Bezeichnung · Farbe · alarmierbar"),...E.settings.status.map((n,t)=>({t:"stat",label:Hn(n.key),key:"st"+(t+1),nr:n.nummer,nm:n.name,color:n.farbe,on:n.verfuegbar}))]}const pn=e=>e.replace(/\.(json|csv|txt)$/i,""),kn={notruf:"Eingebaut – LeitWerk-Codesystem",ktsek:"Eingebaut – LeitWerk-Transportcodes"},$i={notruf:"Eine JSON-Datei mit Kapiteln, Fragen, Regeln und Codes – Aufbau wie die Beispieldatei",ktsek:"Eine JSON-Datei mit allen KT/SEK-Codes und ihren Bedingungen – Aufbau wie die Beispieldatei"},Ze={notruf:{datei:"Beispiel Notruf.json",hint:"Kleines, vollständiges Beispiel (3 Kapitel) – zeigt den Aufbau. Oben in der Datei steht eine Anleitung für eine KI.",text:()=>Ft,ki:()=>{const e=JSON.parse(Ft).anleitung_fuer_ki??"";return Array.isArray(e)?e.join(`
`):e}},ktsek:{datei:"Beispiel KT-SEK.json",hint:"Die eingebauten KT/SEK-Codes als Beispiel – vollständig, weil jede Kombination genau einen Code braucht. Oben in der Datei steht eine Anleitung für eine KI.",text:Tr,ki:()=>Pr().join(`
`)}},Bi=(e,n,t)=>`${e}

## Beispieldatei (${t})

\`\`\`
${n}
\`\`\`

## Mein Auftrag
Region: 
Worauf achten: 
`,jn=(e,n,t)=>f("KI-Anleitung kopieren",async()=>(await navigator.clipboard.writeText(Bi(e(),n(),t)),"Kopiert – in eine KI einfügen, unten Region und Wünsche ergänzen"));function Zn(e,n,t,i,r,a){const s=`ak_${n}_${Kn[n]??0}`;jt[s]=l=>{l!==i&&(un[n]={t:"wird umgeschaltet …",dot:p},T(),r(l).then(u=>un[n]={t:u,dot:D}).catch(u=>un[n]={t:ze(u),dot:on}).finally(()=>{Kn[n]=(Kn[n]??0)+1,Promise.all([_(),J()]).finally(T)}))};const o=[e.L("Aktiv",s,t,i,a)],c=un[n];return c&&o.push(e.I("Rückmeldung",c.t,"",c.dot)),o}const Vn=(e,n)=>k?e.B("Ordner",[f("Ordner öffnen",()=>vt(n))],`Dokumente/LeitWerk/${n}`):e.B("Ordner",[],`Dokumente/LeitWerk/${n}`,{chip:P,dot:p}),Un=e=>y("Datei wählen …",".json,application/json",async n=>wa(e,n.name,await cn(n)),_),Jn=e=>f("Beispieldatei herunterladen …",async()=>await be(Ze[e].datei,Ze[e].text(),{name:"JSON-Datei",extensions:["json"]})?`Gespeichert: ${Ze[e].datei}`:"Abgebrochen"),qn=()=>f("Beispieldatei herunterladen …",async()=>await be(pe,Lt(Dt()))?`Gespeichert: ${pe}`:"Abgebrochen"),Yn=()=>y("Datei wählen …",".csv,.txt,text/csv,text/plain",async e=>{const n=await cn(e),t=wt(n);if(!t.length)throw new Error("Keine Ersetzungen gefunden (Zeilen „neutral;eigen“, rechts ausgefüllt)");const i=hn(e.name,"csv");return await Ot("Namen",i,n),E.setNamen(t,i),`${F(t.length)} Ersetzungen aktiv – „${i}“ in Dokumente/LeitWerk/Namen`},J);function Xn(e,n){const t=ft[n],i=d.teile?.[n],r=Ae(n),a=[],s=(i??[]).filter(g=>!g.entwurf),o=s.map(g=>g.name),c=r?pn(r):kn[n],l=[kn[n],...o];if(r&&!o.some(g=>g.toLowerCase()===c.toLowerCase())&&l.push(c),a.push(...Zn(e,n,l,c,async g=>{if(g===kn[n])return yn(n,null);const b=s.find(v=>v.name===g);if(!b)throw new Error(`„${g}“ ist nicht mehr im Ordner – bitte neu hochladen`);return yn(n,b.datei)},"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner")),n==="notruf"){const g=E.schemaRoh;a.push(e.I("Inhalt",g?`${F(Object.keys(g.kapitel).length)} Kapitel · ${F(Object.keys(g.codes??{}).length)} Codes`:`${F(dt().length)} Codes`,"Codes und Abfrage stecken in derselben Datei",D)),a.push(e.B("Zuordnung zu den LeitWerk-Merkmalen",[{l:"Zuordnung …",sub:"zuordnung"}],"Nur für eine eigene Datei: welche Frage welchem Merkmal entspricht – damit die Anrufer passend antworten"))}else a.push(e.I("Inhalt",`${F(ct().length)} Codes`,"Die Fragen der KT-Hotline sind immer die eingebauten",D)),a.push(e.B("KT-Code-Editor",[f("Editor öffnen",()=>(Ct({fertig:()=>void _()}),"Im Editor geöffnet"))],"Codes und Bedingungen im Spiel bearbeiten – speichert als neue Datei; dort auch Entwürfe fertigstellen"));const u=Ze[n];a.push(e.H("Eigene Datei hinzufügen")),a.push(e.B("Datei hochladen",[Un(n)],`${$i[n]} · wird in den Ordner kopiert und gleich verwendet`));const m=[Jn(n)];n==="notruf"&&m.push(f("Eingebautes System herunterladen …",async()=>await be("LeitWerk-Codesystem.json",Sa,{name:"JSON-Datei",extensions:["json"]})?"Gespeichert: LeitWerk-Codesystem.json":"Abgebrochen")),a.push(e.B("Beispieldatei",m,u.hint)),a.push(e.B("Mit einer KI erstellen",[jn(u.ki,u.text,"JSON")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch Region und Wünsche dazuschreiben")),a.push(Vn(e,t.ordner)),a.push(e.H(`Dateien im Ordner ${t.ordner}`)),i?i.length||a.push(e.I("Dateien","noch keine eigene Datei","Mit „Datei hochladen“ hinzufügen oder direkt in den Ordner legen",p)):a.push(e.I("Dateien",H,"",p));for(const g of i??[]){const b=r?.toLowerCase()===g.datei.toLowerCase(),v=[];n==="ktsek"&&v.push(f("Bearbeiten",async()=>{const G=za(await St(t.ordner,g.datei),g.datei);return Ct({satz:{codes:G},name:g.name,fertig:()=>void _()}),"Im Editor geöffnet"})),v.push(f("Löschen",()=>Er(n,g.datei),{cfm:`„${g.datei}“ wird aus Dokumente/LeitWerk/${t.ordner} gelöscht.`},_)),a.push(e.IT(g.name,`${g.entwurf?"ENTWURF – im KT-Code-Editor fertigstellen · ":""}${g.datei}`,b?"aktiv":g.entwurf?"Entwurf":"",b?D:g.entwurf?K:"",{btns:v}))}return a}function Ki(e){const n="Eingebaut – neutrale Namen",t=E.namen.length?E.namenDatei??"":null,i=d.namen??[],r=t===null?n:t||"eigene Namen",a=[n,...i.map(o=>o.datei)];t!==null&&!a.includes(r)&&a.push(r);const s=[...Zn(e,"namen",a,r,async o=>o===n?(E.setNamen(null),"Wieder neutrale Namen"):Qn(o),"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner"),e.I("Ersetzungen",t===null?"Rettungsdienst, Rettungswache, Krankentransport, Luftrettung, NAH 2 …":`${F(E.namen.length)} Ersetzungen aus „${t}“`,"Gilt für Dienststellen, Organisationen, Hubschrauber-Namen und Orte – auch für Krankentransport und Überstellungen",D),e.H("Eigene Datei hinzufügen")];s.push(e.B("Datei hochladen",[Yn()],"CSV „neutral;eigen“ – links der neutrale Name aus der Vorlage, rechts dein Name · wird in den Ordner kopiert und gleich verwendet")),s.push(e.B("Beispieldatei",[qn()],"Alle neutralen Namen: Organisationen, Hubschrauber, Stützpunkte für Krankentransport & Überstellung (KT/SEK), Dienststellen – rechts eintragen. Oben steht eine Anleitung für eine KI. Liegt auch im Ordner.")),s.push(e.B("Mit einer KI erstellen",[jn(()=>Aa().join(`
`),()=>Lt(Dt()),"CSV")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch die Region dazuschreiben")),s.push(Vn(e,"Namen")),s.push(e.B("Im Ordner geändert?",[f("Neu einlesen",()=>J().then(()=>t?Qn(t):"Eingelesen"))],"Nach dem Bearbeiten einer Datei im Ordner")),s.push(e.H("Dateien im Ordner Namen")),d.namen||s.push(e.I("Dateien",H,"",p));for(const o of i){const c=t!==null&&t.toLowerCase()===o.datei.toLowerCase(),l=o.datei===pe,u=l?[]:[f("Löschen",async()=>(await ur("Namen",o.datei),c&&E.setNamen(null),"Gelöscht"),{cfm:`„${o.datei}“ wird aus Dokumente/LeitWerk/Namen gelöscht.`},J)];s.push(e.IT(pn(o.datei),l?"Vorlage mit allen neutralen Namen – rechts eintragen, unter neuem Namen speichern":o.datei,c?"aktiv":"",c?D:"",{btns:u}))}return s}async function Qn(e){const n=wt(await St("Namen",e));if(!n.length)throw new Error(e===pe?"Die Vorlage ist noch leer – rechts die eigenen Namen eintragen":"Keine Ersetzungen in der Datei (rechte Spalte leer?)");return E.setNamen(n,e),`${F(n.length)} Ersetzungen aktiv`}function Ni(e){if(!k)return[e.I("Kartenpakete",P,"Kartenpakete gibt es nur im installierten Programm",p),e.I("Satellitenbild","online, ohne Paket","",p)];const n=[],t=d.local,i=d.geo,r=t?.installed??{};if(n.push(e.I("Grundpaket & Straßen Niederösterreich",t===void 0?H:r[An]&&r["bl-noe"]?"immer installiert":"fehlt – wird beim Start geladen","",t===void 0?p:r[An]&&r["bl-noe"]?D:K)),i===void 0)n.push(e.I("Straßennetz und Adressen",H,"",p));else if(!i)n.push(e.I("Straßennetz und Adressen","Status unbekannt","",K));else{const m=(i.regionen??[]).map(g=>g==="alt"?"älteres Gesamtnetz":ut[g]??g).join(", ");n.push(e.I("Straßennetz und Adressen",i.roads,[i.roads_nodes?`${F(i.roads_nodes)} Knoten`:"",i.address_count?`${F(i.address_count)} Adressen`:"",m?`Bundesländer: ${m}`:""].filter(Boolean).join(" · "),i.roads_nodes?D:K))}d.packsFehler&&n.push(e.I("Paketverzeichnis","nicht erreichbar",`${d.packsFehler} – Download derzeit nicht möglich`,K));const a=d.packs??[],s=[...new Set([...a.map(m=>m.id),...Object.keys(r)])].filter(m=>m!==An&&m!=="bl-noe"),o=i?.regionen_aus??[],c=m=>{const g=a.find(Ne=>Ne.id===m),b=r[m],v=j[`pack:${m}`],G=!!(g&&b&&g.version!==b.version),ee=m.startsWith("bl-")?m.slice(3):null,x=[];v||(g&&(!b||G)&&x.push(f(b?"Aktualisieren":"Laden",async()=>(await C(`pack:${m}`,"Wird geladen … 0 %",Ne=>Ta(m,nt=>Ne(`Wird geladen … ${Se(nt.done,nt.total)}`))),Ln(),`${g.name} installiert`),{},q)),b&&!(g?.pflicht??!1)&&x.push(f("Löschen",async()=>(await vr(m),Ln(),"Gelöscht"),{cfm:`${g?.name??m} löschen?${ee?` Ohne Paket gibt es keine Transporte nach ${ut[ee]??ee}.`:""} Du kannst es jederzeit wieder laden.`},q)));const Z={btns:x};b&&ee&&ee!=="noe"&&(Z.tog=["kp_"+ee,!o.includes(ee)]);const le=[g?.beschreibung,g?Lr(Dr(g)):""].filter(Boolean).join(" · ");return e.IT(g?.name??m,le,v??(G?"Update verfügbar":b?"installiert":""),v?oe:G?K:b?D:"",Z)},l=s.filter(m=>m.startsWith("bl-")),u=s.filter(m=>!m.startsWith("bl-"));return n.push(e.H("Straßen weiterer Bundesländer")),d.packs===void 0&&!l.length&&n.push(e.I("Paketverzeichnis",H,"",p)),n.push(...l.map(c)),n.push(e.H("Detailkarten und Gelände")),n.push(...u.map(c)),n.push(e.I("Satellitenbild","online, ohne Paket","",p)),t?.dir&&n.push(e.I("Speicherort",t.dir,"",p)),n}function yi(e){const n=d.update,t=[e.I("Version",d.version===void 0?H:k?n?`${d.version} · Update auf ${n.version} verfügbar`:`${d.version} · aktuell`:`${d.version} · Entwicklung im Browser`,"",k?n?K:D:p)];if(!k)t.push(e.B("Updates",[],"",{chip:P,dot:p}));else{const r=[f("Jetzt suchen",async()=>{const a=await Ea();return d.update=a,a?`Version ${a.version} verfügbar`:"Auf dem neuesten Stand"})];n&&r.push(f("Installieren",()=>(va(n),"Wird installiert – LeitWerk startet danach neu"),{cfm:"Jetzt aktualisieren? LeitWerk startet danach neu – deine Daten und Einstellungen bleiben."})),t.push(e.B("Updates",r,n?.notes?n.notes.split(`
`)[0]:void 0))}t.push(e.H("Eigene Dateien & Spielstände")),t.push(e.I("Ordner",d.basis??"…","Alles, was du selbst dazugibst, liegt dort – je Art ein Ordner",p)),t.push(e.B("Spielstände",[{l:"Ansehen",tab:"fort"},...k?[f("Ordner öffnen",()=>La())]:[]],"Gespeicherte Schichten"));for(const[r,a]of Object.entries(or))["Abfrageschema","Codelisten","Codelisten/RD","Abfrageschema/Krankentransport_Sekundärtransporte"].includes(r)||t.push(k?e.B(r.replace(/_/g," "),[f("Ordner öffnen",()=>vt(r))],a):e.B(r.replace(/_/g," "),[],a,{chip:P,dot:p}));const i=Xe.filter(r=>r.lizenz.startsWith("CC BY"));if(Xe.length){t.push(e.H("Geräusche am Telefon")),t.push(e.I("Herkunft",`${Xe.length} Aufnahmen von freesound.org`,`${Xe.length-i.length} frei (CC0), ${i.length} mit Namensnennung (CC BY)`,p));for(const r of i)t.push(e.I(r.titel||r.tag,`${r.urheber} · ${r.lizenz}`,r.quelle,p))}return t.push(e.H("Patientenmonitor")),t.push(e.I("Geräusche","Pumpe: ottoojala · Drucker: digital.arts.MA","freesound.org/s/876190 und freesound.org/s/729049 (CC0)",p)),t.push(e.I("EKG-Grundformen","PTB-XL+ · CC BY 4.0","Strodthoff u. a. 2023, physionet.org/content/ptb-xl-plus – Grundlage: PTB-XL, Wagner u. a. 2020. Verändert und neu berechnet",p)),t}const Fi={fgfarben:Y,statusfarben:O,einrichten:Jt,discord:ai,statistik:ri,audio:ti,gespraech:ii,toene:si,gemini:he,modelle:Q,piper:re,whisper:me,anordnungen:li,faelle:oi,alarmierung:hi,fahrzeuge:ki,dienststellen:bi,krankenhaeuser:zi,pois:Ai,vorlagen:Ei,codes:vi,status:Di,notruf:e=>Xn(e,"notruf"),ktsek:e=>Xn(e,"ktsek"),namen:Ki,hangar:ni,einfki:qt,einfdateien:Yt,einftoene:Xt,einftasten:Qt,einfstanddispo:e=>Pn(e,"dispo"),einfstandpilot:e=>Pn(e,"pilot"),karten:Ni,programm:yi},Ci=(e,n)=>{const t=Fi[e];if(t)try{return t(n)}catch(i){return console.error("Hauptmenü-Zeilen",e,i),[n.I("Fehler",ze(i),"Diese Seite konnte nicht aufgebaut werden",on)]}};let et=!1;return{zeilen:Ci,fehlt:ei,laden(){et||(et=!0,Da(),_e(),$(),N(),w(),I(),U(),_(),J(),q(),We())},beenden(){L=!0,S&&clearTimeout(S),te.splice(0).forEach(e=>e()),ge?.bald===z&&(ge=null)}}}export{Za as feldWert,Va as zeilenQuelle};
