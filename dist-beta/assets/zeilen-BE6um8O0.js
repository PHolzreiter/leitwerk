const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-DLNEOvUQ.js","assets/index-COhvmc5k.css"])))=>i.map(i=>d[i]);
import{h as ht,j as qt,k as ft,m as Xi,n as _n,p as gn,i as Yt,v as Xt,q as On,r as Qi,s as er,t as zn,_ as nr,u as Qt,w as tr,x as Le,e as E,y as ei,z as gt,A as fn,B as Ke,D as ni,E as ti,O as ir,G as Rn,H as rr,J as ar,K as mt,L as An,M as sr,N as pt,P as Ie,Q as lr,U as or,V as J,W as qe,X as En,Y as Tn,Z as Ye,$ as ke,a0 as Xe,a1 as Qe,a2 as b,a3 as ur,a4 as dr,a5 as cr,a6 as hr,a7 as fr,a8 as gr,a9 as mr,aa as kt,ab as pr,ac as We,ad as kr,ae as br,af as wr,ag as Sr,ah as zr,ai as Ee,aj as Ar,g as Er,ak as Tr,al as bt,am as wt,an as vr,ao as Me,ap as Te,aq as Dr,ar as en,as as vn,at as St,au as $r,av as Dn,aw as zt,ax as Lr,ay as $n,az as Ln,aA as Kn,aB as Kr,aC as Br,aD as Nr,aE as nn,aF as yr,aG as tn,aH as _e,aI as At,aJ as Et,aK as Fr,aL as Cr,aM as Ir,aN as Wr,aO as Mr,aP as _r,aQ as Rr,aR as Tt,aS as Pr,aT as Or,aU as Bn,aV as xr,aW as Gr,aX as Hr,aY as Nn,aZ as jr,a_ as Vr,a$ as Zr,b0 as Ur,b1 as vt,b2 as Dt,b3 as Jr,b4 as qr,b5 as Yr,b6 as $t,b7 as yn,b8 as Xr,b9 as rn,ba as Lt,bb as Qr,bc as Kt,bd as an,be as ea,bf as Bt,bg as na,bh as Fn,bi as Nt,bj as ta,bk as ia,bl as ra,bm as aa,bn as yt,bo as Ft,bp as Cn,bq as sa,br as la,bs as oa,bt as In,bu as ua,bv as da,bw as sn,bx as ca,by as ha,bz as Ct,bA as ln,bB as fa,bC as ga,bD as It,bE as ma,bF as pa,bG as ka,bH as Wt,bI as ba,bJ as Mt,bK as wa,bL as Sa,bM as za,bN as Aa,bO as Ea,bP as ve,bQ as Ta,bR as Wn,bS as va,bT as Da,bU as $a,bV as La,bW as Ka,bX as Ba,bY as _t,bZ as Na,b_ as ya,b$ as Fa,c0 as Ca,c1 as Ia,c2 as Wa,c3 as Ma,c4 as _a,c5 as Ra,c6 as Pa,c7 as Rt,c8 as Pt,c9 as Oa,ca as Ot,cb as xa,cc as Ga,cd as Ha,ce as ja,cf as Va,cg as Za,ch as Ua,ci as Ja,cj as qa,ck as Ya,cl as Xa,cm as xt,cn as Gt,co as on,cp as Qa,cq as es,cr as ns,cs as ts,ct as is,cu as rs,cv as as,cw as ss,cx as ls,cy as os,cz as us}from"./index-DLNEOvUQ.js";const ds={ok:"#4CC38A",grau:"#9AA3B5",gelb:"#FFC72C",blau:"#3B8BFF",rot:"#E5484D"},cs={freiWache:"frei auf der Wache",zumBO:"Anfahrt zum Einsatzort",amBO:"am Einsatzort",zumZO:"Transport zum Zielort",amZO:"am Zielort / Übergabe",freiFunk:"frei, unterwegs",dienstfahrt:"Dienstfahrt (alarmierbar)",bereitschaft:"Bereitschaft (alarmierbar)",alarmiert:"alarmiert, rückt aus",abgemeldet:"nicht im Dienst"},Ht={msfs:"efb",xplane:"xpplugin"},jt=[{id:"h145",sim:"msfs",name:"HPG Airbus H145",was:"App im Cockpit-Tablet, Mission, Browser-Link und CARLS-Funkgerät mit Statustasten",passt:h=>h.paket==="hpg-airbus-h145",teile:()=>["h145app","h145mission","h145link",{id:"carls",titel:"Statustasten am CARLS-Funkgerät",zustand:zn()?"ok":"optional",text:"Ziffer am Funkgerät im Cockpit drücken sendet den Status. Dafür im Tablet die Mission „LeitWerk Leitstelle“ starten.",aktionen:[{t:zn()?"Ausschalten":"Einschalten",klick:()=>er(!zn())}]}]},{id:"ec135",sim:"xplane",name:"Rotorsim EC135 V5",was:"linker Bildschirm (MFD), Klapp-Tablet und TETRA-Funkgerät mit Statustasten",passt:h=>!!Qt.stand?.flugzeuge.some(d=>d.ordner===h.ordner),teile:h=>[`ec135:${h.ordner}`]}],O={helis:null,sucht:!1,laeuft:!1,fehler:""};async function ii(){if(!(!_n()||O.sucht)){O.sucht=!0,O.fehler="",gn();try{const[h]=await Promise.all([Yt("hangar_suchen",{community:Xt().community??null}),On()]);O.helis=h}catch(h){O.fehler=String(h?.message??h),O.helis??=[]}finally{O.sucht=!1,gn()}}}const xn=["fehlt","update","fehler"],Vt={ok:["✓","eingebaut"],update:["↑","Update nötig"],fehlt:["+","fehlt"],optional:["○","möglich"],unnoetig:["–","nicht nötig"],neustart:["↻","wirkt nach Neustart"],fehler:["!","Fehler"],pruefe:["…","wird geprüft"]};function hs(h){if(h.id==="efb")return{...h,titel:"App „LeitWerk“ im EFB-Tablet"};if(h.id==="h145app")return{...h,titel:"App „LeitWerk“ im Tablet der H145",...h.zustand==="optional"&&Xt().tabletApp===void 0?{zustand:"fehlt",text:"Eigenes Symbol auf dem Startbildschirm des Tablets. Ändert zwei Dateien der H145, eine Sicherung bleibt."}:{}};if(h.id.startsWith("ec135:")){const d=!!h.wahl?.an,v=h.aktionen.length?h.aktionen:[{t:d?"Entfernen":"Einbauen",klick:()=>h.wahl?.umschalten()}];return{...h,unter:!1,wahl:void 0,titel:"MFD, Klapp-Tablet und TETRA-Funkgerät",zustand:h.zustand==="unnoetig"?"optional":h.zustand,text:d?h.text:"Für diese Variante nicht vorausgewählt – du kannst sie trotzdem einbauen.",aktionen:v}}return h}function Gn(){return qt().map(h=>{const d=new Map(h.eintraege.map(z=>[z.id,z])),v=z=>typeof z=="string"?d.get(z)?[hs(d.get(z))]:[]:[z],A=(O.helis??[]).filter(z=>z.sim===h.id);if(h.id==="xplane")for(const z of Qt.stand?.flugzeuge??[])A.some(_=>_.ordner===z.ordner)||A.push({sim:"xplane",ordner:z.ordner,paket:z.name,name:z.name,hersteller:"",version:""});const T=(z,_,q,Q,ne={})=>({id:z,titel:_,unter:q,teile:Q,offen:Q.filter(me=>xn.includes(me.zustand)).length,...ne}),S=(h.id==="msfs"?["community","simconnect","gtn"]:["xplane"]).flatMap(v).filter(z=>z.zustand!=="unnoetig"||z.id==="community"),k=h.da?[T(`${h.id}:grund`,"Grundlage",h.id==="msfs"?"Damit LeitWerk weiß, wo du fliegst":"Simulator gefunden",S),...A.map(z=>{const _=jt.find(q=>q.sim===h.id&&q.passt(z));return T(z.ordner,z.name,[z.hersteller,z.version&&`Version ${z.version}`].filter(Boolean).join(" · "),[...v(Ht[h.id]),..._?_.teile(z).flatMap(v):[]],_?{}:{wunsch:!0,hinweis:"Für dieses Modell gibt es noch keine eigenen Cockpit-Teile. Alarm, Route und Patient siehst du im Tablet."})}),...A.length||!O.helis?[]:[T(`${h.id}:alle`,"Alle Hubschrauber","Kein Hubschrauber im Ordner erkannt",v(Ht[h.id]),{hinweis:h.id==="msfs"?"Hubschrauber aus dem Marketplace oder die mit dem Simulator kommen, kann LeitWerk nicht im Ordner sehen. Die App im EFB-Tablet ist für alle da.":"Das Tablet als Fenster gibt es in jedem Hubschrauber."})]]:[],$=h.id==="msfs"?ft.ms:ft.xp,I=h.id==="msfs"&&Xi.zustand==="verbunden";return{id:h.id,titel:h.titel,da:h.da,pfad:(h.id==="msfs"?d.get("community"):d.get("xplane"))?.text??"",verbunden:$.zustand==="verbunden",verbindung:$.zustand==="verbunden"?`verbunden${I?" · H145-Tablet verbunden":""}`:$.zustand==="wartet"?"wartet – starte den Simulator und lade einen Flug":$.zustand==="aus"?"noch nicht geprüft":$.text||"nicht verbunden",karten:k,mehr:jt.filter(z=>z.sim===h.id&&!A.some(_=>z.passt(_))).map(z=>`${z.name}: ${z.was}`)}})}function Re(){const h=Gn(),d=new Map(h.flatMap(A=>A.karten.flatMap(T=>T.teile)).map(A=>[A.id,A])),v=A=>[...d.values()].filter(T=>A(T.zustand)).length;return{bereit:!!O.helis&&ht().geprueft,sucht:O.sucht,laeuft:O.laeuft||ht().laeuft,simDa:h.some(A=>A.da),offen:v(A=>xn.includes(A)),neustart:v(A=>A==="neustart"),helis:h.reduce((A,T)=>A+T.karten.filter(S=>!S.id.includes(":grund")&&!S.id.endsWith(":alle")).length,0),fehler:O.fehler}}async function ri(h){if(O.laeuft)return"";O.laeuft=!0,gn();try{const v=new Set;for(const A of h){if(v.has(A.id)||!xn.includes(A.zustand)||A.id==="simconnect")continue;v.add(A.id);const T=A.aktionen.find(S=>S.prim)??A.aktionen[0];T&&await T.klick()}await On()}finally{O.laeuft=!1,gn()}const d=Re().offen;return d?`${d} ${d===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut"}const fs=()=>ri(Gn().flatMap(h=>h.karten.flatMap(d=>d.teile)));function gs(h){const d=Re(),v=()=>void nr(()=>import("./index-DLNEOvUQ.js").then(S=>S.cA),__vite__mapDeps([0,1])).then(S=>S.mithelfenOeffnen({reiter:"hubschrauber",oben:!0})),A=S=>()=>h(async()=>{await S(),await On()}),T=Gn();return{t:"hangar",label:"Mein Hangar",summe:d.bereit?d.laeuft?"Wird eingebaut …":d.simDa?d.offen?`${d.offen} ${d.offen===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut":"Kein Flugsimulator gefunden":"Hubschrauber werden gesucht …",summeCls:"hg-summe"+(d.bereit&&d.simDa&&!d.offen?" hg-gut":d.offen?" hg-offen":""),summeText:d.fehler||(d.bereit?d.simDa?`${d.helis} ${d.helis===1,"Hubschrauber"} erkannt${d.neustart?` · ${d.neustart}× wirkt nach dem nächsten Start des Simulators`:""}`:"Du kannst auch ohne Flugsimulator fliegen. Ist einer installiert, wähle bei MSFS den Community-Ordner bzw. starte X-Plane einmal und such dann neu.":"Das dauert einen Moment."),allesDa:d.bereit&&d.offen>0&&!d.laeuft,alles:()=>h(fs),neu:()=>h(ii),wunsch:v,sims:T.map(S=>({titel:S.titel,pfad:S.da?S.pfad:"nicht gefunden",cls:"hg-sim"+(S.da?"":" hg-weg"),da:S.da,ordnerDa:!S.da&&S.id==="msfs",ordner:A(()=>qt()[0].eintraege[0].aktionen[0]?.klick()),verbindung:S.verbindung,verbCls:"hg-verb"+(S.verbunden?" hg-gut":""),pruefen:()=>h(()=>Qi()),karten:S.karten.map(k=>({titel:k.titel,unter:k.unter,cls:"hg-karte"+(k.id.endsWith(":grund")?" hg-grund":""),stand:k.offen?`${k.offen} offen`:"fertig",standCls:"hg-stand"+(k.offen?" hg-offen":" hg-gut"),alleDa:k.offen>1&&!d.laeuft,alle:()=>h(()=>ri(k.teile)),hinweis:k.hinweis??"",wunschDa:!!k.wunsch,wunsch:v,teile:k.teile.map($=>({titel:$.titel,text:$.text,hinw:$.hinw??"",zeichen:Vt[$.zustand][0],wort:$.id==="community"||$.id==="xplane"?"gefunden":Vt[$.zustand][1],cls:`hg-teil hg-${$.zustand}`,knoepfe:d.laeuft?[]:$.aktionen.map(I=>({t:I.t,cls:"l-ghost sm"+(I.prim||$.zustand==="fehlt"?" hg-prim":""),klick:A(I.klick)}))}))})),mehrDa:S.da&&S.mehr.length>0,mehr:S.mehr.map(k=>({m:k}))}))}}const Zt=`{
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
`;function Ut(h={}){const d=h.satz??tr(),v={codes:structuredClone(d.codes??[])},A=Le("ktsek"),T=h.name??(A?A.replace(/\.json$/i,""):null),S=E("div",{class:"kte"}),k=E("div",{class:"kte-kopf"}),$=E("input",{type:"text",name:"satzname",placeholder:"Name der Datei"});$.value=T??"Meine KT-SEK-Codes";const I=E("label",{class:"fld"});I.append(E("span",{class:"fld-label"},"Name der Datei"),$),k.appendChild(I);const z=E("div",{class:"kte-pruefung"}),_=E("p",{class:"muted small"}),q=E("div",{class:"mh-reiter"}),Q=E("div",{class:"kte-inhalt"});S.append(k,z,q,Q);const ne=()=>JSON.stringify([$.value,v.codes]),me=ne();let Se="",te=null;const M=()=>{const y=rr({codes:v.codes},ar());z.innerHTML="",_.textContent=`${v.codes.length} Codes · die Fragen der KT-Hotline sind die eingebauten`;const x=E("div",{class:`kte-status ${y.fehler.length?"fehler":"ok"}`});if(x.textContent=y.fehler.length?`${y.fehler.length} Problem${y.fehler.length===1?"":"e"} – so nur als Entwurf speicherbar`:`Alles vollständig: jede mögliche Kombination hat genau einen Code (${v.codes.length} Codes)`,z.appendChild(x),y.fehler.length||y.hinweise.length){const ee=E("ul",{class:"kte-liste"});let V=0;y.fehler.forEach(G=>{const W=E("li",{class:"fehler"},G),ze=G.startsWith("Kein Code für")?y.fehlend[V++]:void 0;if(ze){const B=E("button",{class:"btn small",type:"button"},"Code anlegen");B.addEventListener("click",()=>Pe(ze)),W.appendChild(B)}ee.appendChild(W)});for(const G of y.hinweise)ee.appendChild(E("li",{class:"hinweis"},G));z.appendChild(ee)}return ie?.setActionEnabled(2,y.fehler.length===0),y},Pe=(y={})=>{v.codes.unshift({code:"",name:"",kapitel:"",bed:{...y}}),te=0,Se="",m()};function Oe(){const y=E("div",{class:"kte-leiste"}),x=E("input",{type:"search",placeholder:"Codes durchsuchen …",class:"kte-suche"});x.value=Se,x.addEventListener("input",()=>{Se=x.value,G()});const ee=E("button",{class:"btn small primary",type:"button"},"+ Neuer Code");ee.addEventListener("click",()=>Pe()),y.append(x,ee);const V=E("div",{class:"kte-codes"});Q.append(y,V);const G=()=>{V.innerHTML="";const B=Se.trim().toLowerCase();v.codes.forEach((R,Z)=>{B&&!`${R.code} ${R.name} ${mt(R.bed)}`.toLowerCase().includes(B)&&te!==Z||V.appendChild(Z===te?ze(R):W(R,Z))}),V.childElementCount||V.appendChild(E("p",{class:"muted"},"Keine Codes gefunden."))},W=(B,R)=>{const Z=E("div",{class:"kte-zeile"});Z.innerHTML=`<b class="kte-code">${An(B.code||"(ohne Namen)")}</b><span class="kte-name">${An(B.name)}</span><span class="muted small kte-bed">${An(mt(B.bed))}</span>`;const he=E("div",{class:"row-btns"}),se=E("button",{class:"btn small",type:"button",title:"Bearbeiten"},"✎");se.addEventListener("click",()=>{te=R,G()});const le=E("button",{class:"btn small",type:"button",title:"Kopieren"},"⧉");le.addEventListener("click",()=>{v.codes.splice(R+1,0,{...structuredClone(B),code:`${B.code}-Kopie`}),te=R+1,M(),G()});const oe=E("button",{class:"btn small danger-text",type:"button",title:"Löschen"},"✕");return oe.addEventListener("click",()=>{v.codes.splice(R,1),te=null,M(),G()}),he.append(se,le,oe),Z.appendChild(he),Z},ze=(B,R)=>{const Z=E("div",{class:"kte-form"}),he=E("div",{class:"form-grid"}),se=(Y,U)=>{const fe=E("label",{class:"fld"});fe.append(E("span",{class:"fld-label"},Y),U),he.appendChild(fe)},le=E("input",{type:"text",name:"code",placeholder:"z. B. KTR-90T3"});le.value=B.code,le.addEventListener("input",()=>{B.code=le.value.trim(),M()});const oe=E("input",{type:"text",name:"name",placeholder:"Bezeichnung"});oe.value=B.name,oe.addEventListener("input",()=>B.name=oe.value);const Ae=E("input",{type:"text",name:"kapitel",placeholder:"Gruppe in der Auswahl (optional)"});Ae.value=B.kapitel??"",Ae.addEventListener("input",()=>B.kapitel=Ae.value),se("Code *",le),se("Bezeichnung",oe),se("Gruppe",Ae);for(const Y of sr){const U=E("select",{name:`bed-${Y}`});U.appendChild(E("option",{value:""},Y==="fahrt"?"– bitte wählen –":"beliebig"));for(const[fe,Ge]of Object.entries(pt[Y].werte))U.appendChild(E("option",{value:fe},Ge));U.value=B.bed[Y]??"",U.addEventListener("change",()=>{U.value?B.bed[Y]=U.value:delete B.bed[Y],M()}),se(pt[Y].label+(Y==="fahrt"?" *":""),U)}Z.appendChild(he);const xe=E("button",{class:"btn small primary",type:"button"},"Fertig");return xe.addEventListener("click",()=>{te=null,G()}),Z.appendChild(xe),Z};G()}function m(){q.innerHTML="",q.appendChild(_),Q.innerHTML="",Oe(),M()}const ce=async y=>{const x=fn($.value.trim()||"Meine KT-SEK-Codes");if(/^LeitWerk/i.test(x))return Ke("Bitte einen eigenen Namen wählen – die eingebauten Codes bleiben unverändert","error"),!1;const ee=M();if(!y&&ee.fehler.length)return!1;const V=(await ni("ktsek")).find(W=>W.name.toLowerCase()===x.toLowerCase());if(V&&V.name.toLowerCase()!==(T??"").toLowerCase()&&!await gt("Datei ersetzen?",`Es gibt schon eine Datei „${V.name}“.`,"Ersetzen"))return!1;const G=y?{entwurf:!0}:{};return await ti(ir.kt.codes,`${x}.json`,JSON.stringify({...G,codes:v.codes.filter(W=>W.code||W.name)})),y?Ke(`Entwurf „${x}“ gespeichert – ${ee.fehler.length} Problem${ee.fehler.length===1?"":"e"} offen`):await Rn("ktsek",`${x}.json`).then(W=>Ke(W)).catch(W=>Ke(String(W.message??W),"error")),h.fertig?.(),!0},ie=ei({title:"KT/SEK-Codes bearbeiten",body:S,wide:!0,escKnopf:0,actions:[{label:"Abbrechen",onClick:()=>ne()===me||gt("Änderungen verwerfen?","Die KT/SEK-Codes haben ungespeicherte Änderungen.","Verwerfen",!0)},{label:"Als Entwurf speichern",onClick:()=>ce(!0)},{label:"Speichern & verwenden",kind:"primary",onClick:()=>ce(!1)}]});ie.root.parentElement?.classList.add("kte-dlg"),m()}const{ok:D,grau:p,gelb:N,blau:ge,rot:un}=ds,P="nur im Programm",H="wird geprüft …",j={},Pn={},ai={},Mn={},dn={},de={};let we=null;function ks(h,d){if(Pn[h]=d,h.startsWith("ak_"))return void ai[h]?.(String(d??""));const v=h.match(/^kp_(.+)$/);v?we?.regionSchalten(v[1],!!d):h.startsWith("tq_")&&we?.bald()}const K=h=>h.toLocaleString("de-DE"),be=(h,d=1)=>h.toFixed(d).replace(".",","),De=(h,d)=>`${Math.min(100,Math.round(h/Math.max(1,d)*100))} %`,$e=h=>String(h?.message??h),Jt=h=>String(h??"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss"),cn=h=>new Promise(d=>setTimeout(d,h));async function hn(h){return ns(await h.arrayBuffer())}function bs(h){const d={};let v=!1,A=0;const T=()=>{v||h()},S=()=>{A||v||(A=window.setTimeout(()=>{A=0,T()},200))},k=_n(),$=async()=>{d.dateien=(await pr().catch(()=>[])).filter(e=>e.art!=="alarm"),T()},I=async()=>{k&&(d.ki=await We().catch(()=>null),T())},z=async()=>{k&&(d.ram=await kr().catch(()=>0),T())},_=async()=>{k&&(d.piper=await br().catch(()=>[]),T())},q=async()=>{k&&(d.whisper=(await wr().catch(()=>({modelle:[],ordner:""}))).modelle,T())},Q=async()=>{try{await Sr().catch(()=>{});const e=await zr("Namen");d.namen=e.filter(n=>/\.(csv|txt)$/i.test(n.datei)).sort((n,t)=>n.datei===Ee?-1:t.datei===Ee?1:n.datei.localeCompare(t.datei,"de"))}catch{d.namen=[]}T()},ne=async()=>{const e=Object.keys(Tt),n=await Promise.all(e.map(t=>ni(t).catch(()=>[])));d.teile=Object.fromEntries(e.map((t,i)=>[t,n[i]])),T()},me=async()=>{if(k){d.local=await Ar().catch(()=>null),d.geo=await Er().catch(()=>null),T();try{d.packs=await Tr(),d.packsFehler=void 0}catch(e){d.packsFehler=$e(e),d.packs??=null}T()}},Se=async()=>{d.version=await bt().catch(()=>"?"),d.update=wt(),d.basis=await vr().catch(e=>$e(e)),T()};let te=0;const M=[],Pe=()=>{M.push(b.onChange(()=>{te++,S()})),M.push(ur(()=>S())),M.push(dr(()=>S())),M.push(cr(()=>S())),M.push(hr(()=>S())),M.push(fr(()=>S())),M.push(gr(()=>S())),M.push(mr(()=>{d.update=wt(),S()}));const e=()=>S();kt.add(e),M.push(()=>kt.delete(e))};we={bald:S,regionSchalten(e,n){k&&da(e,n).then(()=>Bn()).catch(t=>console.warn("Region",t)).finally(()=>void me())}};const Oe=(e,n)=>async()=>{try{const t=await e();return typeof t=="string"?t:void 0}finally{try{await n?.()}catch{}T()}},m=(e,n,t={},i)=>({l:e,...t,act:Oe(n,i)}),ce=(e,n,t,i)=>({l:e,datei:{accept:n,f:r=>Oe(async()=>{try{return await t(r[0])}catch(a){throw vt(a)}},i)()}});async function ie(e,n,t){if(j[e])throw new Error("Läuft schon");j[e]=n,S();try{return await t(i=>{j[e]=i,we?.bald()})}finally{delete j[e],we?.bald()}}function y(e){const n=b.settings.funkgruppe??"NÖ-03";return[..._r.map(t=>e.C(t.id+(t.id===n?" (deine)":""),"fgc_"+t.id,Rr[t.id],t.bezirke,["fgo_"+t.id,!0])),e.B("",[m("Standardfarben",()=>(Fn({funkFarben:{},funkGruppen:{}}),"Zurückgesetzt"),{cfm:"Alle Funkgruppen wieder einblenden und die Standardfarben verwenden?"})])]}function x(e){return[...b.settings.status.map((n,t)=>e.C(`${n.nummer} – ${n.name}`,"sf_st"+(t+1),Mr(n.key),Qn(n.key))),e.B("",[m("Farben der Leitstelle verwenden",()=>(Fn({statusFarben:{}}),"Zurückgesetzt"),{cfm:"Eigene Statusfarben verwerfen?"})])]}const ee={notruf:"te_notruf",kt:"te_kt",anklopfen:"te_anklopfen",funk:"te_funk",funkDringend:"te_funkD",chat:"te_chat",warnung:"te_warn"};function V(e){return Object.entries(Nn).map(([n,t])=>e.TON(t,ee[n],jr[Vr[n].slice(8)]?.name??""))}function G(e){const n=[],t=d.dateien;if(!t)n.push(e.I("Eigene Dateien",H,"",p));else if(!t.length)n.push(e.I("Eigene Dateien","noch keine","Unten hochladen – danach oben unter „Welcher Ton wann?“ auswählbar",p));else{const s=Bt().sounds;for(const l of t){const u=Object.keys(Nn).filter(o=>s[o]?.quelle===`datei:${l.id}`).map(o=>`„${Nn[o]}“`);n.push(e.IT(l.name,`${be(l.sek)} s · ${Math.max(1,Math.round(l.bytes/1e3))} KB${u.length?` · für ${u.join(", ")}`:""}`,"","",{btns:[m("▶",()=>(sn("chat",`datei:${l.id}`,70),"▶ läuft")),m("Löschen",async()=>{await na(l.id);const o={...Bt().sounds};for(const[c,f]of Object.entries(o))f.quelle===`datei:${l.id}`&&delete o[c];return Fn({sounds:o}),"Gelöscht"},{cfm:`„${l.name}“ löschen? Ereignisse, die ihn nutzen, bekommen wieder den Standardton.`},$)]}))}}const i=s=>async l=>{const u=await qa(l,s);return Wn("Töne",l.name,await l.arrayBuffer()),`„${u.name}“ gespeichert (${be(u.sek)} s)`},r=".mp3,.wav,audio/mpeg,audio/wav";n.push(e.B("Hochladen",[ce("Klingelton …",r,i("klingel"),$),ce("Kurzer Ton …",r,i("kurz"),$)],`Klingelton bis ${Nt.klingel.maxSek} s, kurzer Ton bis ${Nt.kurz.maxSek} s · MP3, WAV`));const a=(t??[]).reduce((s,l)=>s+l.bytes,0);return n.push(e.I("Belegt",t?`${be(a/1e6,2)} MB`:"…","",p)),n}const W=e=>!!d.ki?.modelle.some(n=>n===e||n.startsWith(e)),ze=[{role:"system",content:"Du spielst eine echte Person, die beim Notruf 144 in Niederösterreich anruft: Dein Vater (78) ist im Garten von der Leiter gefallen und blutet am Kopf, er ist wach, aber ganz blass. Du bist aufgeregt. Sag nur, was du ins Telefon sprichst: kurz, umgangssprachlich österreichisch, keine Listen."},{role:"user",content:"Leitstelle: Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?"},{role:"assistant",content:"Gartengasse 4 in Gföhl, bitte schnell!"},{role:"user",content:"Leitstelle: Was ist denn passiert?"}];async function B(){if(!k)throw new Error("Die lokale KI gibt es nur im Programm");const e=await We();if(d.ki=e,!e.installiert)throw new Error("Ollama ist nicht installiert");if(!e.laeuft)throw new Error("Ollama läuft nicht – erst starten");const n=Te().modell;if(!W(n))throw new Error(`Modell ${n} ist nicht geladen. Laden kannst du es unter „Lokale KI: Modell“`);const t=performance.now();let i=0;return{antwort:await es(ze,()=>{i||(i=performance.now())}),s1:((i||performance.now())-t)/1e3,s2:(performance.now()-t)/1e3}}const R=async()=>{if(!Xe())throw new Error("Noch kein Schlüssel – unter „Einrichten“ einfügen");return`Gemini antwortet: ${await Ct()}`};function Z(e){const n="Läuft auf deinem PC – ohne Internet, ohne Konto";if(!k)return e.B("Lokale KI (Ollama)",[],n,{chip:P,dot:p});if(j.ollama)return e.B("Lokale KI (Ollama)",[],n,{chip:j.ollama,dot:ge});const t=d.ki;return t===void 0?e.B("Lokale KI (Ollama)",[],n,{chip:H,dot:p}):t===null?e.B("Lokale KI (Ollama)",[m("Prüfen",()=>{},{},I)],n,{chip:"Status unbekannt",dot:N}):t.installiert?t.laeuft?e.B("Lokale KI (Ollama)",[m("Beenden",async()=>(await Ur(),"Beendet"),{},I)],n,{chip:"installiert · läuft",dot:D}):e.B("Lokale KI (Ollama)",[m("Starten",async()=>{await Zr();for(let i=0;i<10;i++){if((await We()).laeuft)return"Läuft";await cn(1e3)}throw new Error("Ollama startet nicht")},{},I)],n,{chip:`installiert${t.version?` (${t.version})`:""} · läuft nicht`,dot:N}):e.B("Lokale KI (Ollama)",[m("Installieren",()=>ie("ollama","wird heruntergeladen …",async i=>{const r=await ca(a=>i(a.total?`${a.text||"lädt"} ${De(a.done,a.total)}`:a.text||"läuft …"));for(let a=0;a<20&&(await cn(1500),!(await We()).laeuft);a++);return r||"Installiert"}),{},I)],n,{chip:"nicht installiert",dot:p})}const he="https://aistudio.google.com/apikey";function se(e){return[e.B("1. Seite von Google öffnen",[m("Seite öffnen",async()=>{if(!k)return window.open(he,"_blank","noopener"),"Im Browser geöffnet";await navigator.clipboard.writeText(he).catch(()=>{});try{return await Yt("link_oeffnen",{url:he}),"Im Browser geöffnet"}catch{return"Adresse kopiert – im Browser einfügen: aistudio.google.com/apikey"}})],"Die Seite heißt Google AI Studio. Melde dich mit deinem Google-Konto an (z. B. dem von Gmail oder YouTube). Eine Kreditkarte brauchst du nicht"),e.B("2. Schlüssel erstellen und kopieren",[],"Klick auf „API-Schlüssel erstellen“ (Create API key), vergib einen Namen, z. B. LeitWerk, und kopiere den langen Text, der dann erscheint. Das ist dein Schlüssel. Zeig ihn niemandem"),e.F("3. Hier einfügen und prüfen","gkey","Schlüssel einfügen …",Qe()?"✓ geprüft – Gemini ist bereit":Xe()?"Noch nicht geprüft – klick auf „Prüfen“":"Er bleibt nur auf diesem Rechner",{pw:!0,btns:[m("Prüfen",async()=>{if(ha().schluessel.trim().length<20)throw new Error("Das sieht nicht nach einem Schlüssel aus – bitte ganz kopieren");return`Schlüssel gültig – ${await Ct()}`})]}),e.B("Ausprobieren",[m("Testanruf mit Gemini",R)])]}async function le(e){const n=await We();if(d.ki=n,!n.laeuft)throw new Error("Ollama läuft nicht – erst unter „Telefon, Funk & KI“ starten");return await ie(`ki:${e}`,"Download startet …",t=>sa(e,i=>t(i.total?`wird geladen … ${De(i.done,i.total)}`:i.text||"wird geladen …"))),`${e} geladen`}function oe(e,n=!1){const t=[];if(!k)return t.push(e.I("Dieser Rechner",P,"Die lokale KI gibt es nur im installierten Programm",p)),t;const i=d.ram??0,r=i?Kt(i):null;t.push(e.I("Dieser Rechner",d.ram===void 0?H:i?`${i} GB Arbeitsspeicher${r?` · empfohlen: ${tn[r]}`:""}`:"Arbeitsspeicher unbekannt","Größere Modelle sprechen natürlicher, brauchen aber mehr Speicher und antworten langsamer",ge));const a=d.ki;a&&!a.laeuft&&t.push(e.I("Ollama",a.installiert?"läuft nicht":"nicht installiert","Laden und Löschen geht nur, wenn Ollama läuft (Telefon, Funk & KI)",N));const s=Te().modell,l=(o,c,f,g)=>{const w=W(o),L=s===o,F=j[`ki:${o}`],X=F??(L&&w?"aktiv":L?"gewählt · nicht geladen":w?"geladen":i&&g>i?"zu groß":""),pe=F?ge:L&&w?D:L?N:w?p:X?N:"",C=[];if(a===void 0){t.push(e.IT(c,f,H,p));return}if(!F){if(w&&!L&&C.push(m("Verwenden",()=>(an({modell:o}),"Wird verwendet"),{},I)),!w){const ue=i>0&&g>i;C.push(m(ue?"Trotzdem laden":"Laden",async()=>{const ae=await le(o);return n&&an({modell:o,aktiv:!0}),ae},ue?{cfm:`${o} braucht etwa ${g} GB, dieser Rechner hat ${i} GB. Es kann sein, dass Ollama sehr langsam wird oder das Modell gar nicht lädt. Kaputt geht nichts – du kannst es wieder löschen. Trotzdem laden?`}:{},I)),!L&&!n&&C.push(m("Verwenden",()=>(an({modell:o}),"Gewählt – noch laden"),{},I))}w&&C.push(m("Löschen",async()=>(await ea(o),"Gelöscht"),{cfm:`${o} löschen?${L?" Es ist gerade aktiv – danach antwortet die KI einfacher.":""} Du kannst es jederzeit wieder laden.`},I))}t.push(e.IT(c,f,X,pe,{btns:C}))},u=n?_e.filter(o=>(o.name.startsWith("gemma4")||o.name==="gemma3:4b")&&(o.stufe==="leicht"||!i||o.ram<=i)):_e;for(const o of u)l(o.name,`${tn[o.stufe]} · ${o.name}`,`${be(o.gb)} GB · ab ${o.ram} GB Arbeitsspeicher · ${o.info}${o.stufe===r?" · empfohlen":""}`,o.ram);if(n)return t;for(const o of a?.modelle??[])_e.some(c=>o===c.name||o.startsWith(c.name))||l(o,`Eigenes · ${o}`,"aus der Ollama-Bibliothek",0);return s&&!_e.some(o=>o.name===s)&&!(a?.modelle??[]).some(o=>o===s||o.startsWith(s))&&l(s,`Eigenes · ${s}`,"aus der Ollama-Bibliothek",0),t.push(e.F("Anderes Modell","omod","z. B. llama3.1:8b","Name aus der Ollama-Bibliothek – wird geladen und verwendet",{btns:[m("Laden",async()=>{const o=String(Pn.omod??"").trim();if(!o)throw new Error("Bitte einen Modellnamen eingeben");return await le(o),an({modell:o}),`${o} geladen und verwendet`},{},I)]})),t}function Ae(e){if(!k)return[e.I("Stimmen (Piper)",P,"Piper-Stimmen gibt es nur im installierten Programm – im Browser liest der Computer vor",p)];const n=d.piper;return yr.map(t=>{const i=t.label.match(/^(.*?)\s*\((.*)\)$/),r=i?i[1]:t.label,a=i?i[2]:t.g==="w"?"Frau":"Mann",s=j[`piper:${t.name}`],l=!!n?.includes(t.name),u=[];return n&&!s&&(l?(u.push(m("▶",()=>(ln(t.g,t.name),"▶ Probe"))),u.push(m("Löschen",async()=>(await fa(t.name),"Gelöscht"),{cfm:`Stimme „${r}“ löschen?`},_))):u.push(m("Laden",async()=>(await ie(`piper:${t.name}`,"startet …",o=>ga(t.name,(c,f,g)=>o(g?"wird entpackt …":f?`wird geladen … ${De(c,f)}`:`${Math.round(c/1e6)} MB`))),J().stimmeArt!=="piper"&&Me({stimmeArt:"piper"}),`Stimme „${r}“ ist bereit`),{},_))),e.IT(r,`${a} · ${t.mb} MB`,s??(n===void 0?H:l?"geladen":""),s?ge:l?D:"",{btns:u})})}function xe(e){if(!k)return[e.I("Erkennung (Whisper)",P,"Die Spracherkennung auf dem Rechner gibt es nur im installierten Programm",p)];const n=d.whisper,t=J().modell;return nn.map(i=>{const r=i.label.split(/\s+–\s+/),a=r[0],s=r.slice(1).join(" – "),l=j[`wh:${i.name}`],u=!!n?.includes(i.name),o=u&&t===i.name,c=[];n&&!l&&(u&&!o&&c.push(m("Verwenden",()=>(Me({modell:i.name}),"Wird verwendet"))),u||c.push(m("Laden",async()=>(await ie(`wh:${i.name}`,"startet …",g=>It(i.name,(w,L)=>g(L?`wird geladen … ${De(w,L)}`:`${Math.round(w/1e6)} MB`))),Me({modell:i.name}),`„${a}“ ist bereit und wird verwendet`),{},q)),u&&c.push(m("Löschen",async()=>(await ma(i.name),"Gelöscht"),{cfm:`Modell „${a}“ löschen?${o?" Es wird gerade verwendet.":""}`},q)));const f=i.mb>=1e3?`${be(i.mb/1e3)} GB`:`${i.mb} MB`;return e.IT(a,`${f}${s?` · ${s}`:""}`,l??(n===void 0?H:o?"aktiv":u?"geladen":""),l?ge:o?D:u?p:"",{btns:c})})}const Y=e=>{const n=Math.round(Math.max(0,Math.min(1,e))*10);return`${"▮".repeat(n)}${"▯".repeat(10-n)}`};async function U(e){const n=`pegel:${e}`;return ie(n,"Jetzt sprechen …",async t=>{const i=await Gt(4,{welches:e,pegel:r=>t(`${Y(r)}  sprich jetzt …`)}).catch(r=>{throw r instanceof DOMException?new Error(r.name==="NotAllowedError"?"LeitWerk darf das Mikrofon nicht verwenden. Erlaube es in den Einstellungen deines Rechners":"Kein Mikrofon gefunden. Steck eines an oder wähle oben ein anderes"):r});if(!i.startsWith("⚠"))return e==="telefon"&&on({mikro:J().mikro}),i;throw new Error(i.replace(/^⚠\s*/,""))})}const fe=(e,n)=>{const t=j[`pegel:${n}`];return t?[e.I("Pegel",t,"Die Balken sollen beim Sprechen deutlich ausschlagen",ge)]:[]},Ge=()=>(sn("notruf",void 0,70),setTimeout(()=>ln("w"),1800),"▶ Klingeln, dann eine Stimme – hörst du beides?"),si=()=>{if(!J().funkVorlesen)throw new Error("„Funk vorlesen“ ist aus (Telefon, Funk & KI)");return Qa("Test","Hier 75 1, Test, kommen.",1),"▶ Funkspruch – kommt er aus dem richtigen Gerät?"},li=(e=!1)=>new Promise((n,t)=>{const i=J(),r={};if(e){const c=Ya();for(const[f,g]of[["funk","Funk"],["funkRtw","Zweite"]]){c.taste[f]&&(r[c.taste[f]]=g);const w=c.joy[f];w&&(r[Xa(w.geraet,w.taste)]=g)}}else Object.assign(r,{[i.taste]:"Telefon",[i.funkTaste]:"Funk"});const a=()=>{window.removeEventListener("keydown",l,!0),window.removeEventListener("mousedown",u,!0),clearTimeout(o)},s=c=>r[c]?(a(),on(e?{tastenPilot:!0}:{tasten:!0}),n(`✓ ${r[c]}-Sprechtaste (${xt(c)}) erkannt`),!0):!1,l=c=>{s(c.code)&&c.preventDefault()},u=c=>void s(`Mouse${c.button}`),o=window.setTimeout(()=>{a(),t(new Error(`Keine Sprechtaste gedrückt – ${Object.entries(r).map(([c,f])=>`${f}: ${xt(c)}`).join(", ")}`))},8e3);window.addEventListener("keydown",l,!0),window.addEventListener("mousedown",u,!0)});async function oi(){return ie("probeanruf","Es klingelt …",async e=>{if(sn("notruf",void 0,70),await cn(2500),e("Der Anrufer spricht …"),ln("w"),await cn(5500),!J().eingabe)return on({probe:!0}),"Gehört? Die Spracheingabe ist aus – im Spiel tippst du deine Fragen";e("Jetzt antworten: 4 Sekunden sprechen, z. B. „Wo genau ist der Notfallort?“");const n=await Gt(4,{welches:"telefon",pegel:t=>e(`${Y(t)}  sprich jetzt …`)});if(n.startsWith("⚠"))throw new Error(n.replace(/^⚠\s*/,""));return on({probe:!0,mikro:J().mikro}),`${n} – so kommt es im Spiel an`})}const Be=(e,n="offen")=>e===null?{chip:"nicht nötig",dot:p}:e?{chip:"✓ erledigt",dot:D}:{chip:n,dot:N},He=()=>ke()==="gemini"?Qe():!Te().aktiv||!k?null:!!d.ki?.laeuft&&W(Te().modell),mn=()=>!J().eingabe||!k?null:!!d.whisper?.includes(J().modell),Hn=(e,n)=>e.B("Ausprobieren",[m("Jetzt eine Sprechtaste drücken",()=>li(n))],"Klicken, dann innerhalb von 8 Sekunden eine Sprechtaste drücken. Im Menü wird dabei nichts gesendet",Be(n?Tn():Ye(),"noch nicht probiert"));function ui(e){const n=J(),t=mn(),i=n.eingabe?En():null,r=n.eingabe?Ye():null,a=He(),s=[qe()&&t!==!1&&i!==!1,r,a],l=s.filter(c=>c!==!1).length,u=Ir(),o=[e.I("So weit bist du",`${l} von ${s.length} Schritten`,"Geh die Schritte von oben nach unten durch. Dauert etwa 5 Minuten. Alles lässt sich später ändern.",l===s.length?D:N),e.H("Schritt 1 · Hören und Sprechen"),e.L("Kopfhörer bzw. Lautsprecher","sdev",["Wie das System"],"Wie das System","Hier kommen die Anrufer, der Funk und die Töne heraus. Ein Headset ist am besten"),e.B("Probeton",[m("▶ Abspielen",Ge),...u?[]:[m("Ich habe beides gehört",()=>(pa(),"Gemerkt"))]],"Zuerst klingelt es, dann spricht eine Stimme. Nichts gehört? Oben ein anderes Gerät wählen und noch einmal",Be(qe(),"noch nicht gehört")),e.T("Mit der Stimme sprechen","eingabe",!0,"Empfohlen: an. Du sprichst mit Anrufern und Fahrzeugen. Aus: Du tippst alles")];if(n.eingabe){const c=nn.find(w=>/ausgewogen/i.test(w.label))??nn[0],f=j[`wh:${c.name}`],g=k&&t===!1&&!f?[m(`Laden (${c.mb} MB)`,async()=>(await ie(`wh:${c.name}`,"startet …",w=>It(c.name,(L,F)=>w(F?`wird geladen … ${De(L,F)}`:`${Math.round(L/1e6)} MB`))),Me({modell:c.name}),"Spracherkennung ist bereit"),{},q)]:[];g.push({l:"Andere Größe …",sub:"whisper"}),o.push(e.B("Spracherkennung",g,"Damit LeitWerk versteht, was du sagst. Läuft nur auf deinem PC, ohne Internet",f?{chip:f,dot:ge}:t===null?{chip:P,dot:p}:Be(t,"noch nicht geladen"))),At()==="getrennt"?o.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")):o.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System","Beim Headset: das Mikrofon des Headsets")),o.push(e.B("Mikrofon testen",[m("Testen – 4 Sekunden sprechen",()=>U("telefon"))],"Klicken und z. B. sagen: „Notruf 144, wo genau ist der Notfallort?“ – danach steht da, was verstanden wurde",Be(i,"noch nicht getestet"))),o.push(...fe(e,"telefon"))}return o.push(e.H("Schritt 2 · Sprechtasten")),n.eingabe?(o.push(e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer")),o.push(e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Solange du sie hältst, sendest du im Funk")),o.push(Hn(e,!1))):o.push(e.I("Sprechtasten","nicht nötig","Die Spracheingabe ist aus – du tippst deine Fragen und Funksprüche",p)),o.push(e.H("Schritt 3 · Wer spielt die Anrufer?")),o.push(jn(e)),o.push(e.B("Einrichten",[...ke()==="gemini"?[{l:"Gemini-Schlüssel …",sub:"gemini"}]:[],{l:"Lokale KI …",sub:"modelle"}],ke()==="gemini"?"Schlüssel holen und einfügen. Dazu am besten ein kleines lokales Modell als Rückfall":"Ein KI-Modell laden – LeitWerk schlägt die passende Größe für deinen PC vor",Be(a,"noch nicht bereit"))),o.push(e.H("Zum Ausprobieren")),o.push(e.B("Probeanruf",[m("Starten",oi)],n.eingabe?"Es klingelt, ein Anrufer spricht, dann antwortest du":"Es klingelt und ein Anrufer spricht",j.probeanruf?{chip:j.probeanruf,dot:ge}:Wr()?{chip:"✓ gemacht",dot:D}:{chip:"freiwillig",dot:p})),o.push(e.B("Mehr einstellen",[{l:"Kopfhörer & Mikrofon",go:["platz","audio"]},{l:"Telefon, Funk & KI",go:["platz","gespraech"]}],"Lautstärken, Funk, Stimmen und alles Weitere")),o}const jn=e=>e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: klingt am natürlichsten, braucht Internet und einen kostenlosen Schlüssel. Lokal: läuft auf deinem PC, braucht einen kräftigen Rechner"),je=()=>!!d.ki?.laeuft&&W(Te().modell);function di(e){const n=ke()==="gemini",t=[jn(e)];return n&&t.push(e.H("Gemini einrichten – 3 Schritte, etwa 2 Minuten"),...se(e).slice(0,3),e.B("Gut zu wissen",[],"Der Schlüssel bleibt auf deinem PC. Deine Gespräche mit den Anrufern gehen an Google. Im Gratis-Zugang darf Google sie zum Verbessern verwenden")),t.push(e.H(n?"Lokale KI als Rückfall – bitte zumindest ein kleines Modell":"Lokale KI einrichten")),k&&t.push(e.I(n?"Warum auch lokal?":"Welches Modell?",je()?"✓ bereit":"empfohlen",n?"Fällt Gemini aus (kein Internet, Tageslimit erreicht), übernimmt die lokale KI. Ohne Modell kann es dann zu Problemen kommen: Anrufer antworten nur noch sehr einfach":"Nimm im Zweifel das mit „empfohlen“. Ohne Modell antworten die Anrufer nur sehr einfach",je()?D:N)),t.push(Z(e)),k&&d.ki?.laeuft&&t.push(...oe(e,!0)),t}function ci(e){const n=(t,i,r)=>{const a=Le(t);return e.B(i,[it(t),rt(t),{l:"Mehr …",sub:t}],r,a?{chip:wn(a),dot:D}:{chip:"eingebaut",dot:p})};return[n("notruf","Notruf (RD)","Deine Fragen und Einsatzcodes für Notrufe. Ohne Datei: das eingebaute LeitWerk-Codesystem"),n("ktsek","Krankentransport & Überstellung (KT/SEK)","Deine Codes für Krankentransporte und Überstellungen. Ohne Datei: die eingebauten Transportcodes"),e.B("Namen und Kennungen",[lt(),at(),{l:"Mehr …",sub:"namen"}],"Fahrzeugkennungen, Dienststellen, Organisationen und Hubschrauber so, wie sie bei dir heißen. Ohne Datei: neutrale Namen",b.namen.length?{chip:`${K(b.namen.length)} Namen aktiv`,dot:D}:{chip:"neutral",dot:p}),e.B("So geht’s am einfachsten",[],"Beispieldatei herunterladen, ausfüllen und wieder hochladen. In jeder Beispieldatei steht oben eine Anleitung, mit der dir auch eine KI die Datei ausfüllen kann")]}const hi=e=>[e.R("Lautstärke aller Töne","tlaut",0,100,5,80,n=>`${n} %`),...V(e),e.B("Eigene Töne",[{l:"Hochladen …",sub:"toene"}],"Eigene Klingeltöne und kurze Töne (MP3, WAV) hochladen und danach oben auswählen")],fi=e=>J().eingabe?[Hn(e,!0)]:[e.I("Ausprobieren","nicht nötig","Die Spracheingabe ist aus – du schreibst deine Funksprüche",p)];function gi(e,n){const t=J();if(n==="hoeren"){const i={trotzdem:"Ohne Mikrofon weiter",aktion:()=>Me({eingabe:!1})};return qe()?t.eingabe?mn()===!1?Object.keys(j).some(r=>r.startsWith("wh:"))?{t:"Die Spracherkennung wird noch geladen."}:k&&!d.whisper?{t:"Die Spracherkennung wird geprüft …"}:{t:"Lade noch die Spracherkennung. Du kannst auch alles tippen.",...i}:En()?null:{t:"Teste noch dein Mikrofon. Hast du keines, kannst du auch alles tippen.",...i}:null:{t:"Spiel den Probeton ab und klick auf „Ich habe beides gehört“."}}if(n==="tasten")return t.eingabe&&!(e==="pilot"?Tn():Ye())?{t:"Probier noch eine Sprechtaste aus."}:null;if(n==="ki")return ke()==="gemini"?Xe()?Qe()?k&&!je()?{t:"Tipp: Lade bitte zumindest ein kleines lokales Modell. Ohne Rückfall kann es zu Problemen kommen, wenn Gemini ausfällt.",nurTipp:!0}:null:{t:"Klick beim Schlüssel noch auf „Prüfen“."}:{t:"Füge noch deinen Gemini-Schlüssel ein – oder wähle „Lokal“."}:He()===!1?{t:"Lade noch ein lokales Modell. Ohne antworten die Anrufer nur sehr einfach.",trotzdem:"Ohne lokale KI weiter"}:null;if(n==="hangar"){if(!k)return null;const i=Re();return!i.bereit||i.sucht?{t:"Deine Hubschrauber werden gesucht …",trotzdem:"Ohne Suche weiter"}:i.laeuft?{t:"Wird gerade eingebaut …"}:i.offen?{t:`${i.offen} ${i.offen===1?"Teil fehlt":"Teile fehlen"} noch. Klick auf „Alles einrichten“.`,trotzdem:"Später machen"}:null}return null}const Vn=e=>e.T("Anonyme Spielstatistik senden","statistikSenden",!0,"Hilft zu sehen, wie viel gespielt wird. Einmal pro Stunde, nur Zahlen, Version und Windows/Mac – keine Namen, Orte, Gespräche oder Spielstände. Die Kennung ist zufällig und wechselt jeden Monat.");function Zn(e,n){const t=J(),i=s=>[{l:"Ansehen",act:()=>void oa.f?.(s)}],r=(s,l,u,o,c="fehlt noch")=>e.B(s,i(l),"",u===null?{chip:o,dot:p}:u?{chip:`✓ ${o}`,dot:D}:{chip:c,dot:N}),a=[r("Hören","hoeren",qe(),"Probeton gehört"),r("Mikrofon und Spracherkennung","hoeren",t.eingabe?En()&&mn()!==!1:null,t.eingabe?"bereit":"aus – du schreibst"),r("Sprechtaste","tasten",t.eingabe?n==="pilot"?Tn():Ye():null,t.eingabe?"erkannt":"nicht nötig")];if(n==="dispo"){const s=ke()==="gemini";a.push(r("Anrufer-KI","ki",He(),He()===null?P:s?"Gemini bereit":"lokale KI bereit")),s&&k&&a.push(r("Lokale KI als Rückfall","ki",je(),"bereit","empfohlen – noch kein Modell"));const l=[Le("notruf")&&"Notruf",Le("ktsek")&&"KT/SEK",b.namen.length>0&&"Namen"].filter(Boolean).join(", ");a.push(r("Eigene Dateien","dateien",l?!0:null,l||"keine – eingebaute Daten"))}else{const s=Re();a.push(r("Hangar","hangar",!k||!s.simDa?null:s.offen===0,k?s.simDa?`alles eingebaut${s.neustart?" – Simulator neu starten":""}`:"kein Simulator":P,`${s.offen} offen`))}return[Vn(e),...a]}let Ne={t:"",fehler:!1};function mi(e){if(!k)return[e.I("Mein Hangar",P,"Hubschrauber erkennen und Cockpit-Teile einbauen geht nur im installierten Programm",p)];const n=Re();return!n.bereit&&!n.sucht&&!n.fehler&&queueMicrotask(()=>void ii()),[{...gs(i=>{Ne={t:"",fehler:!1},Promise.resolve().then(i).then(r=>Ne={t:typeof r=="string"&&r!=="Alles eingebaut"?r:"",fehler:!1}).catch(r=>Ne={t:$e(r),fehler:!0}).finally(T)}),t:"hangar",meldung:Ne.t,meldCls:Ne.fehler?"hg-meld hg-rot":"hg-meld"}]}function pi(e){const n=At(),t=n==="getrennt",i=[e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten. Bei Lautsprechern nicht „Freisprechen“ verwenden – sonst hört sich der Anrufer selbst"),e.H("Hören")];return k||i.push(e.I("Geräte wählen",P,"Im Browser kommt alles aus dem Gerät, das am Computer eingestellt ist",p)),t?(i.push(e.L("Telefon: Anrufer","sdev",["Wie das System"],"Wie das System","Hier hörst du die Anrufer")),i.push(e.B("",[m("▶ Testen",()=>(ln("w"),"▶ Stimme"))])),i.push(e.L("Funk: Fahrzeuge","fdev",["Wie am Telefon"],"Wie am Telefon","Hier hörst du den Funk")),i.push(e.B("",[m("▶ Testen",si)])),i.push(e.L("Töne (Klingeln, Funk-Piep)","tdev",["Wie das System"],"Wie das System","Z. B. Klingeln über die Lautsprecher, damit du es auch ohne Headset hörst")),i.push(e.B("",[m("▶ Testen",()=>(sn("notruf",void 0,70),"▶ Klingeln"))])),i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Im Headset: Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))):(i.push(e.L(n==="headset"?"Headset":"Lautsprecher","sdev",["Wie das System"],"Wie das System","Anrufer, Funk und Töne kommen alle hier heraus")),i.push(e.B("Probeton",[m("▶ Abspielen",Ge)],"Zuerst klingelt es, dann spricht eine Stimme")),n==="headset"&&i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))),i.push(e.H("Sprechen")),t?(i.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")),i.push(e.B("",[m("Testen – 4 Sekunden sprechen",()=>U("telefon"))])),i.push(...fe(e,"telefon")),i.push(e.L("Mikrofon für den Funk","micFunk",["Wie am Telefon"],"Wie am Telefon")),i.push(e.B("",[m("Testen – 4 Sekunden sprechen",()=>U("funk"))])),i.push(...fe(e,"funk"))):(i.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System",n==="headset"?"Das Mikrofon des Headsets":"Am besten ein Mikrofon nahe am Mund")),i.push(e.B("Mikrofon testen",[m("Testen – 4 Sekunden sprechen",()=>U("telefon"))],"Klicken und sprechen – danach steht da, was verstanden wurde")),i.push(...fe(e,"telefon"))),i.push(e.H("Lautstärken")),i.push(e.R("Anrufer am Telefon","slaut",0,100,5,85,r=>`${r} %`)),i.push(e.R("Fahrzeuge im Funk","sfLautKi",0,150,5,100,r=>`${r} %`,"Fahrzeuge, die der Computer spricht")),i.push(e.R("Mitspieler im Funk","sfLaut",0,150,5,90,r=>`${r} %`,"Stimmen echter Spieler (Disponenten, Piloten)")),i.push(e.R("Andere Funkgruppen","fgLaut",0,100,5,60,r=>`${r} %`,"Gruppen, die du nur mithörst – dringende Rufe kommen immer voll")),i.push(e.L("Funk, während du telefonierst","fTel",["Normal","Leiser","Stumm"],"Leiser","Dringende Rufe bleiben hörbar")),i.push(e.R("Töne","tlaut",0,100,5,80,r=>`${r} %`,"Klingeln, Funk-Piep, Chat")),i.push(e.R("Deine Stimme im Funk","sfSende",0,200,5,100,r=>`${r} %`,"Wie laut dich die Mitspieler hören")),i.push(e.H("Tipps")),i.push(e.I("Bluetooth-Headset","","Viele Bluetooth-Headsets klingen schlecht, sobald das Mikrofon an ist. Ein Headset mit Kabel oder USB ist besser",p)),i.push(e.I("Nichts zu hören?","","Lautstärke am Computer prüfen und oben das richtige Gerät wählen. Neu angesteckte Geräte erscheinen nach dem Neustart von LeitWerk",p)),i}function ki(e){const n=J(),t=Qe(),i=Xe(),r=Te().modell,a=_e.find(f=>f.name===r),s=d.ram?Kt(d.ram):null,l=`${a?`${tn[a.stufe]}: `:""}${r}${d.ram?` · dein PC: ${d.ram} GB Arbeitsspeicher${s?`, passend: ${tn[s]}`:""}`:""}`,u=k?d.ki===void 0?{chip:r,dot:p}:W(r)?{chip:"bereit",dot:D}:{chip:"noch nicht geladen",dot:N}:{chip:P,dot:p},o=d.piper?.length??0,c=nn.find(f=>f.name===n.modell);return[e.H("Telefon"),e.T("Ich nehme Notrufe an","notrufe",!0,"Aus: Bei dir klingelt kein Notruf (z. B. wenn du nur den Funk machst)"),e.T("Ich nehme die KT-Hotline an","kthot",!0,"Bestellungen von Krankentransporten"),e.T("Ich nehme Überstellungen an","ueberst",!0,"Anrufe von Krankenhäusern, die einen Patienten verlegen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Aus: Du tippst deine Fragen"),e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer"),e.T("Erkannten Text gleich abschicken","autosend",!0,"Aus: Du kannst den Text vor dem Abschicken noch ändern"),e.T("Freisprechen (ohne Sprechtaste)","freispr",!1,"Der Anrufer hört dich, sobald du sprichst – nur mit Headset, sonst hört er sich selbst"),e.T("Anrufer vorlesen","vorl",!0,"Aus: Du liest nur mit, was der Anrufer sagt"),e.T("Telefonklang","klang",!0,"Der Anrufer klingt wie am Telefon – über Handy (manchmal mit Aussetzern) oder Festnetz. Nur mit Gemini"),e.S("Hintergrundgeräusche","hgr",["Aus","Dezent","Realistisch"],"Dezent","Was man beim Anrufer hört: Straße, Wohnung, Wind, Stöhnen, Husten, Hund … – passend zum Notfall. Nur mit Gemini"),e.T("Knopf „Gespräch exportieren“","gexp",!1,"Speichert ein Gespräch als Datei – zum Melden von Fehlern"),e.H("Funk"),e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Spricht in die Gruppe, die am Funkgerät gewählt ist"),e.K("Eigene Funktaste: normale Gruppe","kFunkN","–","Nur wenn du für jede Gruppe eine eigene Taste willst"),e.K("Eigene Funktaste: RD-NOE-09","kF09","–","Gruppe für Großeinsätze"),e.K("Eigene Funktaste: RD-NOE-10","kF10","–","Zweite Gruppe für Großeinsätze"),e.T("Funk vorlesen","fvorl",!0,"Aus: Du liest die Funksprüche nur mit"),e.T("Funk-Klang","fklang",!0,"Stimmen klingen blechern wie im echten Funk"),e.T("Echte Disponenten hören","echteD",!0,"Nur im Multiplayer"),e.T("Echte Piloten hören","echteP",!0,"Nur im Multiplayer"),e.T("Funkmeldungen manchmal unvollständig","unvoll",!0,"Wie im echten Leben: Manchmal fehlt etwas, dann fragst du nach"),e.T("Funk-Aufnahmen an Fehlerberichte anhängen","sfAufn",!1,"Die letzten 10 eigenen Funksprüche – hilft, die Spracherkennung zu verbessern"),e.H("KI – wer spricht Anrufer und Fahrzeuge?"),e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet. Lokal: läuft auf deinem PC. Fällt Gemini aus, springt die lokale KI ein"),e.B("Gemini",[{l:"Einrichten …",sub:"gemini"},m("Testen",R)],"Kostenloser Schlüssel von Google – er bleibt nur auf deinem PC. Die Gespräche gehen an Google",t?{chip:"bereit",dot:D}:i?{chip:"Schlüssel nicht geprüft",dot:N}:{chip:"nicht eingerichtet",dot:p}),e.T("Gemini versteht den Funk","gfunk",!1,"Test: kennt alle Fahrzeuge, schreibt Rufnamen richtig"),e.T("Fahrzeuge sprechen mit Gemini","gfzg",!1,"Jedes Fahrzeug mit eigener Stimme (immer an, wenn Gemini die Anrufer spielt)"),Z(e),e.B("Lokale KI: Modell",[{l:"Wählen …",sub:"modelle"}],l,u),e.T("Lokale KI verwenden","lokal",!0,"Aus: Die Anrufer antworten mit vorbereiteten Sätzen"),e.T("Lokale KI beim Beenden schließen","olbeend",!0),e.T("Schnelles Gespräch (Test)","schnell",!1,"Anrufer fängt früher zu sprechen an"),e.B("Ausprobieren",[m("Testanruf",async()=>ke()==="gemini"&&i?R():`Anrufer: „${(await B()).antwort}“`),m("Wie schnell?",async()=>{if(ke()==="gemini"&&i)return R();const{s1:f,s2:g}=await B();return`${g<=5?"Flüssig – passt gut":g<=10?"Brauchbar":g<=18?"Eher langsam – ein kleineres Modell wäre flüssiger":"Zu langsam – bitte ein kleineres Modell"}: erste Wörter nach ${be(f)} s, fertig nach ${be(g)} s`},{},I)],"Ein kurzes Probegespräch ohne Spiel (das erste dauert länger)"),e.H("Stimmen und Spracherkennung"),e.B("Stimmen",[{l:"Wählen …",sub:"piper"}],"Je mehr Stimmen, desto abwechslungsreicher klingen Anrufer und Fahrzeuge (Piper, läuft auf deinem PC)",k?d.piper===void 0?{chip:H,dot:p}:o?{chip:`${o} geladen`,dot:D}:{chip:"Computerstimme",dot:N}:{chip:P,dot:p}),e.R("Sprechtempo","tempo",70,140,5,100,f=>`${f} %`),e.B("Spracherkennung",[{l:"Wählen …",sub:"whisper"}],"Versteht, was du sagst (Whisper, läuft auf deinem PC)",k?d.whisper===void 0?{chip:H,dot:p}:d.whisper.includes(n.modell)?{chip:c?c.label.split(/\s+–\s+/)[0]:"bereit",dot:D}:{chip:"noch nicht geladen",dot:N}:{chip:P,dot:p}),e.B("Alles in Ruhe einrichten",[{l:"Zum Einrichten",go:["platz","einrichten"]}],"Schritt für Schritt mit Probeanruf")]}let ye=null;function bi(e){const n=ta(),t=(u,o)=>[u,o(n.heute),o(n.woche),o(n.gesamt)],i=u=>o=>ua(o[u]),r=u=>o=>String(o[u]),a=[e.H("Spielzeit"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("In LeitWerk (mit Menüs)",i("ges")),t("Disponiert",i("dispo")),t("Als Pilot",i("pilot")),t("davon geflogen",i("flug"))]),e.H("Selbst disponiert"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Notfälle",r("nf")),t("Krankentransporte (KT)",r("kt")),t("Überstellungen (SEK)",r("sek")),t("Anrufe angenommen",r("anrufe"))])],s=["transport",...ia].filter(u=>(n.gesamt.ende[u]??0)>0);s.length&&a.push(e.H("Wie deine Notfälle ausgingen"),e.TAB(["","Heute","Diese Woche","Gesamt"],s.map(u=>t(ka[u],o=>String(o.ende[u]??0))))),(n.gesamt.pilot>0||n.gesamt.pEins+n.gesamt.pUeb>0)&&a.push(e.H("Als Pilot"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Einsätze geflogen",r("pEins")),t("Überstellungen geflogen",r("pUeb"))]));const l=n.monate.filter(u=>u.std>0);return l.length&&a.push(e.H("Stunden je Monat"),e.TAB(["Monat","Stunden"],l.map(u=>[new Date(`${u.monat}-01T12:00:00`).toLocaleDateString("de-AT",{month:"long",year:"numeric"}),u.std.toLocaleString("de-AT",{maximumFractionDigits:1})]))),a.push(e.I("Gezählt","auf diesem Rechner",`Die Werte gehen auch in dein Discord-Konto. Gezählt wird seit dem Update auf 1.0.2-beta · ${n.gesamt.tage} Spieltag${n.gesamt.tage===1?"":"e"}. Nach 10 Minuten ohne Maus und Tastatur zählt die Zeit nicht weiter (als Pilot zählt sie, solange der Flugsimulator verbunden ist).`,p)),a}function wi(e){const n=Et()?bi(e):[e.H("Deine Werte"),...Un(e),e.I("Gezählt","nur auf diesem Rechner","LeitWerk zählt schon mit. Sobald du dich anmeldest, siehst du hier deine Werte, auch die bisherigen",p)];return n.push(e.H("Anonyme Statistik an LeitWerk"),Vn(e),e.B("Was wird gesendet?",[m("Zeigen",async()=>{const t=Wt()??ba(await bt().catch(()=>"?")),i=document.createElement("pre");return i.style.cssText="white-space: pre-wrap; font-size: 13px; margin: 0; max-height: 60vh; overflow: auto;",i.textContent=`${Wt()?"Zuletzt gesendet:":"So sieht die Nachricht für heute aus (noch nicht gesendet):"}

${JSON.stringify(t,null,2)}`,ei({title:"Anonyme Spielstatistik",body:i,actions:[{label:"Schließen",kind:"primary"}]}),""})],"Genau diese Daten – einmal pro Stunde die Summen des Tages")),n}function Un(e){if(Et())return[e.B("Discord-Konto",[m("Mein Konto",()=>Mt())],"Tickets und Spielwerte gehen automatisch in dein Konto",{chip:ra(),dot:D})];const n=!!la();return[e.B("Discord-Konto",[m(n?"Code zeigen":"Mit Discord anmelden",()=>Mt())],"Stand und Antworten zu deinen Tickets sehen, Dienstgrade, Abzeichen und Erfolge sammeln. Freiwillig",{chip:n?"wartet auf den Browser":"nicht verbunden",dot:n?N:p})]}function Si(e){if(!ye||Date.now()-ye.um>5e3){const r=ye?.ok;Fr().then(a=>{ye={ok:a,um:Date.now()},a!==r&&h()})}const n=Cr(),t=ye?.ok,i=[e.H("Discord-Konto"),...Un(e),e.B("Discord-Server",[m("Beitreten",()=>wa(us))],"Fragen stellen, Mitspieler finden und Neuigkeiten lesen"),e.H("Anzeige in Discord"),e.T("In Discord zeigen, dass ich LeitWerk spiele","discord",!0,"Freunde sehen „Spielt LeitWerk“ in deinem Profil und in der Mitgliederliste"),e.T("Details zeigen","discordDetails",!0,"Dienstgrad, Rolle, Funkgruppe, offene Einsätze und Spieltyp – nie Adressen, Namen oder Codes")];return n?t===void 0?i.push(e.I("Verbindung",H,"",p)):t?i.push(e.I("Verbindung","verbunden","Discord zeigt jetzt „Spielt LeitWerk“",D)):i.push(e.I("Verbindung","Discord läuft nicht",_n()?"Discord (Programm, nicht im Browser) auf diesem Rechner starten – LeitWerk verbindet sich dann von selbst (spätestens nach 30 Sekunden)":"Nur im installierten Programm",N)):i.push(e.I("Verbindung","aus","Eingeschaltet erscheint es nach wenigen Sekunden",p)),i.push(e.I("Tipp","","Ganz ausschalten geht auch in Discord: Einstellungen › Aktivitätsprivatsphäre",p)),i}function zi(e){return[e.T("Klingelton bei Anrufen","klingel",!0),e.T("Funk-Piep, wenn ein Fahrzeug ruft","fpiep",!0),e.T("Ton bei Abzeichen und Erfolgen","erfolgTon",!0),e.R("Lautstärke der Töne","tlaut",0,100,5,80,n=>`${n} %`),e.H("Welcher Ton wann?"),...V(e),e.H("Eigene Tondateien"),...G(e)]}function Ai(e){const n=[],t=Br();t.length||n.push(e.I("Gespeicherte Anordnungen","noch keine","Eigene Anordnungen speicherst du im Spiel unter „Anordnung“ – oder lädst sie unten aus einer Datei",p));for(const i of t)n.push(e.IT(i.name,i.fenster.length?`Hauptfenster + ${i.fenster.length} weitere${i.fenster.length>1?"":"s"} Fenster`:"Hauptfenster","","",{btns:[m("Übernehmen",async()=>{if(Sa())return await za(i),"Übernommen";if(!Aa(i.haupt))throw new Error("Diese Anordnung ist beschädigt. Lösche sie und lade sie neu.");return localStorage.setItem(Ea,JSON.stringify(i.haupt)),i.fenster.length?"Gilt beim nächsten Spielstart (ohne Nebenfenster)":"Gilt beim nächsten Spielstart"}),m("Als Datei …",async()=>await ve(`leitwerk-anordnung-${i.name}.json`,JSON.stringify(i,null,1),{name:"Anordnung",extensions:["json"]})?"Gespeichert":"Abgebrochen"),m("Löschen",()=>(Nr(i.name),"Gelöscht"),{cfm:`„${i.name}“ löschen?`})]}));return n.push(e.B("Aus Datei",[ce("Anordnung laden …",".json,application/json",async i=>{const r=await hn(i),a=Ta(r);return Wn("Anordnungen",fn(i.name,"json"),r),`„${a.name}“ übernommen`})],"Zum Beispiel von einem Freund")),n}const pn=e=>e.name?.trim()||e.id;function Ei(e){const n=Ln(!0).slice().sort((s,l)=>pn(s).localeCompare(pn(l),"de")),t=n.filter(s=>!Kn(s.id)),i=s=>{const l=new Set(s.varianten.map(u=>Xr(u)));return l.size===1&&l.has("NA")?"ja":l.has("NA")?"teils":[...l].sort((u,o)=>rn(o)-rn(u))[0]==="RS"?"nein":`bis ${[...l].sort((u,o)=>rn(o)-rn(u))[0]}`},r=s=>`${Kn(s.id)?Lt(s.id)?"eingebaut, geändert":"eingebaut":"eigener"}${Qr(s.id)?"":" · aus"}`,a=n.map(s=>s.id);return[e.TAB(["Fall","Art","Notarzt","Herkunft"],n.map(s=>[pn(s),s.spezial?"besonderer Anruf":"Notfall",i(s),r(s)]),{suche:"Fälle durchsuchen …",neu:"Neuer Fall",anzahl:`${K(n.length)} Fälle · ${K(t.length)} eigene`,edit:!0,ding:"Fall",oeffnen:s=>Kr(a[s]),neuZiel:"neuerFall",hint:"Stift öffnet den Fall-Editor (Telefonat, Abfrage, Ausgänge, Krankenhaus)"}),e.B("Prüfen",[m("Alle Fälle prüfen",()=>{const s=Ln(!0),l=va(b.schema,s);if(!l.length)return`Alle ${K(s.length)} in Ordnung`;const u=new Set(l.map(c=>c.fall)),o=l[0];throw new Error(`${l.length} Problem${l.length===1?"":"e"} in ${u.size} Fäll${u.size===1?"":"en"} – z. B. ${o.fall}${o.variante?` (${o.variante})`:""}: ${o.fehler}`)})],"Telefonat, Verlauf, Krankenhaus stimmig?"),e.B("Import & Export",[ce("Importieren …",".json,application/json",async s=>{const l=await hn(s),u=Da(l,!1);if(!u.neu&&!u.ersetzt)throw new Error(u.fehler[0]??"Keine Fälle in der Datei");return Wn("Fälle",fn(s.name,"json"),l),`${u.neu} neu, ${u.ersetzt} ersetzt${u.fehler.length?`, ${u.fehler.length} übersprungen (${u.fehler[0]})`:""}${u.gespeichert?"":$a}`}),m("Exportieren …",async()=>{const s=Ln(!0),l=s.filter(c=>!Kn(c.id)||Lt(c.id)),u=(l.length?l:s).map(c=>c.id);return await ve(`leitwerk-faelle-${new Date().toISOString().slice(0,10)}.json`,La(u),{name:"Fallpaket",extensions:["json"]})?`${u.length} ${l.length?"eigene/geänderte ":""}Fälle exportiert`:"Abgebrochen"})],"Fallpakete (JSON) – exportiert werden die eigenen und geänderten Fälle")]}function Ti(){const e=b.settings.stufen.map(n=>({...n}));for(const n of Jr())e.some(t=>t.stufe===n)||e.push(qr(n)??Yr(n));return e}const vi=Object.keys(Ie).map(e=>Ie[e]),Di=$t.map(e=>$n[e]);function kn(e){const n=structuredClone(b.settings);e(n),b.setSettings(n),Dt.call("neuPlanen").catch(()=>{})}const Jn=e=>e.toUpperCase().replace(/\s+/g,""),$i=()=>new Set([...is.map(e=>e.typ),...ts,...b.list("vehicles").flatMap(e=>[e.typ,e.kategorie]),...yn().stufen.flatMap(e=>rs(e).flat())].map(Jn)),bn=e=>yn().stufen.find(n=>n.stufe===e);function Li(e){const n=Ti(),t=r=>[r.stufe,r.rettungsmittel||"– (Weitergabe)",r.nfsErforderlich?"ja":"nein",Ie[r.notarzt]??r.notarzt,r.sondersignal?"ja":"nein",$n[r.kategorie]??r.kategorie,`${r.transportProzent} %`],i=[e.T("Rendezvous RTW – NEF","rdv",!0,"NEF mehr als 15 min entfernt: RTW fährt los und trifft das NEF unterwegs"),e.N("Toleranz für besser passende Rettungsmittel","tol",5,"min"),e.H("Stufen-Zuordnung")];return de.alarmierung&&i.push(e.I("Nicht gespeichert",de.alarmierung,"",un)),i.push(e.TAB(["Stufe","Rettungsmittel","NFS","Notarzt","Signal","Kategorie","Transport"],n.map(t),{edit:!0,neu:"Neue Stufe",ding:"Stufe",typen:["text","text","tog",["sel",vi],"tog",["sel",Di],"num"],hint:"„>“ trennt die Ränge, „/“ heißt gleichwertig. Ein schlechter passendes Rettungsmittel kommt nur, wenn das bessere mehr als die Toleranz länger braucht.",kennung:r=>n[r]?.stufe,zeileVon:r=>n.findIndex(a=>a.stufe===r),fehler:()=>de.alarmierung,fehlerWeg:()=>void delete de.alarmierung,loeschKnopf:r=>{const a=n[r]?.stufe;return bn(a)?{l:"Auf Standard",cfm:`Stufe „${a}“ auf Standard zurücksetzen? Das gilt sofort für alle im Spiel.`}:{}},standard:()=>kn(r=>{const a=yn();r.rendezvous=a.rendezvous,r.toleranzMin=a.toleranzMin,r.stufen=r.stufen.map(s=>bn(s.stufe)??s)}),speichern:(r,a)=>Ve("alarmierung",()=>{const s=r>=0?n[r]:void 0,l=(a[0]??"").trim();if(!l)throw new Error("Bitte einen Namen für die Stufe eingeben");if(n.some(f=>f.stufe===l&&f!==s))throw new Error(`Die Stufe „${l}“ gibt es schon`);const u=(a[1]??"").trim(),o=/^–|weitergabe/i.test(u)?[]:u.split(/[>/]/).map(f=>f.trim()).filter(f=>f&&!$i().has(Jn(f)));if(o.length)throw new Error(`Fahrzeugtyp „${o.join("“, „")}“ unbekannt – es gibt z. B. RTW, RTW-C, KTW, NEF und NAH`);const c={stufe:l,rettungsmittel:/^–|weitergabe/i.test(u)||!u?"":u.toUpperCase().replace(/\s+/g,""),nfsErforderlich:a[2]==="ja",notarzt:Object.keys(Ie).find(f=>Ie[f]===a[3])??s?.notarzt??"nein",sondersignal:a[4]==="ja",kategorie:$t.find(f=>$n[f]===a[5])??s?.kategorie??"dringend",transportProzent:Math.max(0,Math.min(100,Math.round(parseFloat(String(a[6]).replace(",","."))||0)))};kn(f=>{const g=s?f.stufen.findIndex(w=>w.stufe===s.stufe):-1;g>=0?f.stufen[g]=c:f.stufen.push(c)})}),loeschen:r=>Ve("alarmierung",()=>{const a=n[r];if(!a)return;const s=bn(a.stufe);kn(l=>{s?l.stufen=l.stufen.map(u=>u.stufe===a.stufe?{...s}:u):l.stufen=l.stufen.filter(u=>u.stufe!==a.stufe)})})})),i}async function Ve(e,n){let t=!0;try{await n(),delete de[e]}catch(i){t=!1,de[e]=$e(i),console.warn("Hauptmenü speichern",i)}return T(),t}const Ki={stations:"ds",vehicles:"fz",hospitals:"kh",pois:"poi",templates:"ev",codes:"code"},Ze=e=>`${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}`;async function Ue(e,n,t){const i=e.trim();if(n&&i===(t??"").trim())return{lat:n.lat,lon:n.lon};if(!i)throw new Error("Bitte die Lage angeben (Breite, Länge oder eine Adresse)");const r=i.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)??i.match(/^(-?\d+(?:,\d+)?)\s*[;\s]\s*(-?\d+(?:,\d+)?)$/);if(r){let s=Number(r[1].replace(",",".")),l=Number(r[2].replace(",","."));const u=c=>c>=44&&c<=52,o=c=>c>=7&&c<=21;if(!u(s)&&u(l)&&o(s)&&([s,l]=[l,s]),!u(s)||!o(l))throw new Error(`Koordinate ${i} liegt außerhalb des Kartengebiets`);return{lat:s,lon:l}}const a=(await ss(i,1).catch(()=>[]))[0];if(!a)throw new Error(`„${i}“ nicht gefunden – bitte Koordinaten angeben (Breite, Länge)`);return{lat:a.lat,lon:a.lon}}const qn=new Map;function Bi(e,n){const t=new Map(In()[e].map((r,a)=>[r.id,a]));if(!n.some(r=>r.herkunft!=="standard"&&t.has(r.id)))return n;const i=r=>t.get(r.id)??t.size;return n.slice().sort((r,a)=>i(r)-i(a))}function Yn(e,n,t){const i=Jt(Pn[`tq_${t}`]??"").trim(),r=qn.get(e);if(r&&r.stand===te&&r.q===i)return r.d;const a=Bi(e,b.list(e));let s=a,l;if(a.length<=2e3)l=a.map(n);else{const o=[];l=[];for(const c of a){const f=n(c);if(!(i&&!Jt(f.join(" ")).includes(i))&&(o.push(c),l.push(f),o.length>=200))break}s=o}const u={recs:s,rows:l,gesamt:a.length};return qn.set(e,{stand:te,q:i,d:u}),u}const Ni=(e,n)=>e.recs.length<e.gesamt?`${K(e.gesamt)} ${n} · ${K(e.recs.length)} gezeigt – Suche zeigt mehr`:`${K(e.gesamt)} ${n}`;function yi(e,n){return e.B("Import & Export",[{l:"CSV importieren …",imp:!0},m("Exportieren …",async()=>{const t=Ka(n,b.list(n),b.list("stations"));return await ve(`leitwerk_${Ba[n]}.csv`,t)?`${Cn[n]} exportiert`:"Abgebrochen"})],"CSV-Dateien · erst prüfen, dann ergänzen oder ersetzen · Vorlage und Beispiel liegen in Dokumente/LeitWerk")}function Fe(e,n,t,i){const r=Yn(t,i.zeile,n),a=[];return de[n]&&a.push(e.I("Nicht gespeichert",de[n],"",un)),a.push(e.TAB(i.cols,r.rows,{...i.x,edit:!0,anzahl:Ni(r,i.wort),kennung:s=>r.recs[s]?.id,zeileVon:s=>r.recs.findIndex(l=>l.id===s),fehler:()=>de[n],fehlerWeg:()=>void delete de[n],speichern:async(s,l)=>{let u="";return await Ve(n,async()=>{const c=s>=0?r.recs[s]:void 0,f=await i.bauen(c,l.map(g=>String(g??"")),s>=0?r.rows[s]:void 0);b.upsert(t,f),u=f[0]?.id??""})&&u},loeschHinweis:s=>r.recs[s]?Dt.loeschHinweis(t,r.recs[s].id):"",loeschen:s=>Ve(n,()=>{const l=r.recs[s];l&&b.remove(t,l.id)})})),a.push(yi(e,t)),a.push(...Fi(e,t)),a}function Fi(e,n){const t=b.geloescht(n).length,i=b.geaendert(n).length;if(!t&&!i)return[];const r=[],a=(s,l,u)=>()=>{const{ids:o,vergeben:c}=b.zurueckholbar(n,s);if(l(),!c.length)return u;const f=c.slice(0,3).join(", ")+(c.length>3?` und ${K(c.length-3)} weitere`:"");return`${o.size?`${u}, außer`:"⚠ Nicht möglich:"} ${f}. Den Funkrufnamen trägt schon ein anderes Fahrzeug: zuerst dieses umbenennen oder löschen`};return t&&r.push(m(`Gelöschte wieder anzeigen (${K(t)})`,a("geloescht",()=>b.restoreHidden(n),"Wieder da"),{cfm:`Gelöschte mitgelieferte ${Cn[n]} zurückholen (${K(t)})?${n==="stations"?" Ihre Fahrzeuge kommen mit zurück.":""}`})),i&&r.push(m(`Eigene Änderungen verwerfen (${K(i)})`,a("geaendert",()=>b.aenderungenVerwerfen(n),"Wieder wie mitgeliefert"),{cfm:`Geänderte mitgelieferte ${Cn[n]} auf Standard zurücksetzen (${K(i)})?${n==="hospitals"?" Das gilt auch für die KH-Aufnahme dieser Häuser.":""} Was du selbst angelegt hast, bleibt.`})),[e.B("Mitgelieferte Daten",r,"Holt zurück, was mit LeitWerk mitkommt")]}const Ce=(e,n,t)=>({id:e?.id??b.newId(Ki[n]),hinweis:t.trim(),herkunft:e?.herkunft==="import"?"import":"manuell",herkunftDetail:e?.herkunftDetail}),re=(e,n,t)=>!n||(e[t]??"")!==(n[t]??"");function Ci(e){const n=b.list("stations"),t=new Map(n.map(a=>[a.id,a.name])),i=a=>`${a.typ}${a.aufbau==="gross"&&a.typ!=="RTW-C"?" (groß)":""}`,r=a=>a.ersatzFuer?`nur bei Flugverbot (Ersatz für ${a.ersatzFuer})`:as(a.dienstplan);return Fe(e,"fahrzeuge","vehicles",{cols:["Funkrufname","Kurzname","Kategorie","Typ","Dienststelle","Dienstplan","Aktiv"],wort:"Fahrzeuge",zeile:a=>[a.funkrufname,a.kurzname,a.kategorie,i(a),t.get(a.dienststelleId)??"⚠ fehlt",r(a),a.aktiv?"ja":"nein",a.nachtflug?"ja":"nein",a.ersatzFuer??"",a.hinweis??""],x:{suche:"Fahrzeug suchen …",neu:"Neues Fahrzeug",ding:"Fahrzeug",typen:["text","text",["sel",[..._t]],"text","text","plan","tog"],vorgabe:["","","","","","","ja"],extra:[["Nachtflug","tog","nein"],["Ersatz für","text",""],["Hinweis","text",""]]},bauen:(a,s,l)=>{const u=s[0].trim();if(!u)throw new Error("Bitte einen Funkrufnamen eingeben");const o=!a||re(s,l,0)?b.list("vehicles").find(C=>C.id!==a?.id&&C.funkrufname.trim().toLowerCase()===u.toLowerCase()):void 0;if(o)throw new Error(`Funkrufname „${u}“ gibt es schon (${[o.kurzname,t.get(o.dienststelleId)].filter(Boolean).join(", ")||o.typ})`);const c=_t.includes(s[2])?s[2]:a?.kategorie??"RTW";let f=a?.dienststelleId??"";if(re(s,l,4)||!a){const C=s[4].trim().toLowerCase(),ue=n.filter(ae=>ae.name.trim().toLowerCase()===C);if(!ue.length)throw new Error(`Dienststelle „${s[4]}“ gibt es nicht`);if(ue.length>1&&!ue.some(ae=>ae.id===f))throw new Error(`Dienststelle „${s[4]}“ gibt es mehrmals – bitte im Spiel unter Daten zuordnen`);f=ue.some(ae=>ae.id===f)?f:ue[0].id}let g=s[3].replace(/\s*\(groß\)\s*$/,"").trim(),w=a?.aufbau;a&&!re(s,l,3)?g=a.kategorie===c?a.typ:c:re(s,l,3)&&(w=/\(groß\)\s*$/.test(s[3])?"gross":void 0),g||(g=c);let L=a?.dienstplan;if(!a||re(s,l,5)){const C=Na(s[5]);if(C.fehler)throw new Error(C.fehler);L=C.plan}const F={...a??{},...Ce(a,"vehicles",s[9]??""),funkrufname:u,kurzname:s[1].trim(),kategorie:c,typ:g,dienststelleId:f,aktiv:s[6]==="ja",nachtflug:s[7]==="ja",dienstplan:L??[]};w?F.aufbau=w:delete F.aufbau;const X=(s[8]??"").trim();(X||a?.ersatzFuer!==void 0)&&(F.ersatzFuer=X);const pe=[F];if(F.typ.toUpperCase()==="RTW-C"){F.typ="RTW-C",F.aufbau="gross";for(const C of b.list("vehicles"))C.id!==F.id&&C.dienststelleId===F.dienststelleId&&C.typ.trim().toUpperCase()==="RTW-C"&&pe.push({...C,typ:"RTW",aufbau:"gross"})}return pe}})}function Ii(e){const n=new Map;for(const i of b.list("vehicles"))n.set(i.dienststelleId,(n.get(i.dienststelleId)??0)+1);const t=[...new Set([...Lr,...b.list("stations").map(i=>i.typ).filter(Boolean)])];return Fe(e,"dienststellen","stations",{cols:["Name","Typ","Ort","Bezirk","Fahrzeuge"],wort:"Dienststellen",zeile:i=>[i.name,i.typ,i.ort,i.bezirk,String(n.get(i.id)??0),i.adresse??"",Ze(i),i.hinweis??""],x:{suche:"Dienststelle suchen …",neu:"Neue Dienststelle",ding:"Dienststelle",loeschKnopf:i=>{const r=Yn("stations",()=>[],"dienststellen").recs[i],a=r&&n.get(r.id)||0;return a?{cfm:`Dienststelle „${r.name}“ löschen? ${a===1?"Auch das eine Fahrzeug":`Auch die ${K(a)} Fahrzeuge`} dieser Dienststelle ${a===1?"wird":"werden"} gelöscht. Das gilt sofort für alle im Spiel.`}:{}},typen:["text",["sel",t],"text","text","fix"],extra:[["Adresse","text",""],["Lage","lage",""],["Hinweis","text",""]]},bauen:async(i,r,a)=>{const s=r[0].trim();if(!s)throw new Error("Bitte einen Namen eingeben");const l=await Ue(r[6]||(i?"":r[5]),i,a?.[6]);return[{...i??{},...Ce(i,"stations",r[7]??""),name:s,typ:r[1]||"Rettungsdienst",organisation:i?.organisation??"",ort:r[2].trim(),bezirk:r[3].trim(),adresse:(r[5]??"").trim(),lat:l.lat,lon:l.lon}]}})}const Wi=new Map(lr.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Mi=new Map(or.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),Xn=(e,n,t)=>e.split(/\s*[;,]\s*/).map(i=>i.trim()).filter(Boolean).map(i=>{const r=n.get(i.toLowerCase());if(!r)throw new Error(`${t} „${i}“ gibt es nicht`);return r});function _i(e){return Fe(e,"krankenhaeuser","hospitals",{cols:["Name","Kurzname","Ort"],wort:"Krankenhäuser",zeile:n=>[n.name,n.kurzname,n.ort,Ze(n),Ca(n.zufahrt),Ia(n.landeplatz),(n.einrichtungen??[]).map(t=>Wa(t)?.name??t).join(", "),(n.akutAus??[]).map(t=>Ma(t)?.name??t).join(", "),"",n.hinweis??""],x:{suche:"Krankenhaus suchen …",neu:"Neues Krankenhaus",ding:"Krankenhaus",typen:["text","text","text"],extra:[["Lage","lage",""],["Rettungszufahrt","text",""],["Hubschrauberlandeplatz","text",""],["Einrichtungen","einr",""],["Akut-Bereiche aus","text",""],["Aufnahme bei Notfällen","khlink",""],["Hinweis","text",""]],hint:"„Akut-Bereiche aus“ mit Komma getrennt · Öffnungszeiten der Akut-Bereiche unter KH-Aufnahme"},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Namen eingeben");const a=await Ue(t[3],n,i?.[3]),s={...n??{},...Ce(n,"hospitals",t[9]??""),name:r,kurzname:t[1].trim(),ort:t[2].trim(),lat:a.lat,lon:a.lon};if((!n||re(t,i,6))&&(s.einrichtungen=Xn(t[6],Wi,"Einrichtung")),(!n||re(t,i,7))&&(s.akutAus=Xn(t[7],Mi,"Akut-Abteilung")),!n||re(t,i,4)){const l=ya(t[4]);if(t[4].trim()&&!l)throw new Error("Zufahrt: bitte so angeben: einfahrt=48.41296,15.61544; p=48.41247,15.61458");s.zufahrt=l}if(!n||re(t,i,5)){const l=Fa(t[5]);if(t[5].trim()&&!l)throw new Error("Landeplatz: bitte Koordinaten („48.41210,15.61480“) oder „kein“ angeben");s.landeplatz=l}return delete s.abteilungen,delete s.bereiche,[s]}})}function Ri(e){const n=t=>ls(t).map(os).join(", ");return Fe(e,"pois","pois",{cols:["Name","Kategorien","Ort"],wort:"Orte",zeile:t=>[t.name,n(t),t.ort,Ze(t),t.hinweis??""],x:{suche:"Ort suchen …",neu:"Neuer Ort",ding:"Ort",typen:["text","text","text"],extra:[["Lage","lage",""],["Hinweis","text",""]],hint:"Kategorien mit Komma getrennt, z. B. „Pflegeheim, Schule“"},bauen:async(t,i,r)=>{const a=i[0].trim();if(!a)throw new Error("Bitte einen Namen eingeben");const s=await Ue(i[3],t,r?.[3]);let l=t?.typ??"";if(!t||re(i,r,1)){const o=[],c=[];for(const f of i[1].split(/\s*[;,]\s*/).map(g=>g.trim()).filter(Boolean)){const g=_a.find(w=>!w.liste&&(w.key===f.toLowerCase()||w.label.toLowerCase()===f.toLowerCase()));g?o.push(g.key):c.push(f)}l=Ra(o,c.join(", "))}return[{...t??{},...Ce(t,"pois",i[4]??""),name:a,typ:l,ort:i[2].trim(),lat:s.lat,lon:s.lon}]}})}const Pi=["nach Stufe","ja","nein"];function Oi(e){return Fe(e,"vorlagen","templates",{cols:["Code","Adresse","Meldung"],wort:"Vorlagen",zeile:n=>[n.code,n.adresse,n.meldung,Ze(n),n.patientAlter==null?"":String(n.patientAlter),n.transport==null?"nach Stufe":n.transport?"ja":"nein",n.hinweis??""],x:{suche:"Vorlage suchen …",neu:"Neue Vorlage",ding:"Vorlage",typen:["text","text","text"],extra:[["Lage","lage",""],["Patient Alter","text",""],["Transport",["sel",Pi],"nach Stufe"],["Hinweis","text",""]]},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Code eingeben");const a=!!Dn().length&&!Pa(r),s=await Ue(t[3]||(n&&!re(t,i,1)?"":t[1]),n,i?.[3]),l=t[4].trim();if(l&&!Number.isFinite(Number(l)))throw new Error(`Alter „${l}“ ist keine Zahl`);const u={...n??{},...Ce(n,"templates",t[6]??""),code:r,adresse:t[1].trim(),meldung:t[2].trim(),lat:s.lat,lon:s.lon,patientAlter:l===""?null:Number(l),transport:t[5]==="ja"?!0:t[5]==="nein"?!1:null};return a?Ke(`Gespeichert, aber den Code „${r}“ gibt es in der geladenen Codeliste nicht – so kommt die Vorlage im Spiel nicht vor`,"error"):b.schema&&u.patientAlter!==null&&!Rt(b.schema,r,Math.random,{alter:u.patientAlter})&&Rt(b.schema,r)&&Ke(`Gespeichert, aber der Code „${r}“ passt nicht zum Alter ${u.patientAlter} – der Patient bekommt im Spiel ein anderes Alter`,"error"),[u]}})}function xi(e){const n=Dn(),t=Le("notruf"),i=t?t.replace(/\.(json|csv|txt)$/i,""):null,r=b.schema?Object.keys(b.schema.kapitel).length:new Set(n.map(c=>c.gruppenname)).size,a=zt(),s=b.ktSatzRoh?b.ktSatzRoh.name||"Eigener Satz":null,l=i?`Eigene Datei: ${i}`:"LeitWerk-Codesystem (eingebaut)",u=s?`Eigene Datei: ${s}`:"LeitWerk-Transportcodes (eingebaut)",o=c=>c.gruppe?`${c.gruppe} - ${c.gruppenname}`:c.gruppenname;return[e.I("Notruf (RD)",l,`${K(n.length)} Codes in ${r} Kapiteln${b.schema?", mit Abfrage":""}`,n.length?D:N),e.I("Krankentransport & Überstellung (KT/SEK)",u,`${K(a.length)} Codes, mit KT-Abfrage`,a.length?D:N),e.B("Eigene Codes & Abfrage",[{l:"Notruf (RD)",go:["real","notruf"]},{l:"KT/SEK",go:["real","ktsek"]}],"Unter Eigene Dateien hochladen und umschalten – jeder Spieler selbst"),e.S("Codeliste","codeart",["Notruf (RD)","KT/SEK"],"Notruf (RD)"),e.TAB(["Code","Name","Kategorie","Kapitel"],n.map(c=>[c.code,c.beschreibung,c.stufe,o(c)]),{suche:"Code suchen …",anzahl:`${K(n.length)} Codes · ${i??"LeitWerk-Codesystem"}`,when:c=>c("codeart","Notruf (RD)")==="Notruf (RD)"}),e.TAB(["Code","Name","Kapitel","Art"],a.map(c=>[c.code,c.name,c.kapitel,c.gruppe]),{suche:"Code suchen …",anzahl:`${K(a.length)} Codes · ${s??"LeitWerk-Transportcodes"}`,when:c=>c("codeart","Notruf (RD)")==="KT/SEK"})]}const Gi={alarmWache:"alarmiert auf der Wache",alarmFunk:"alarmiert über Funk"},Qn=e=>cs[e]??Gi[e]??e;function Hi(e){return[e.H("Bedeutung · Nummer · Bezeichnung · Farbe · alarmierbar"),...b.settings.status.map((n,t)=>({t:"stat",label:Qn(n.key),key:"st"+(t+1),nr:n.nummer,nm:n.name,color:n.farbe,on:n.verfuegbar}))]}const wn=e=>e.replace(/\.(json|csv|txt)$/i,""),Sn={notruf:"Eingebaut – LeitWerk-Codesystem",ktsek:"Eingebaut – LeitWerk-Transportcodes"},ji={notruf:"Eine JSON-Datei mit Kapiteln, Fragen, Regeln und Codes – Aufbau wie die Beispieldatei",ktsek:"Eine JSON-Datei mit allen KT/SEK-Codes und ihren Bedingungen – Aufbau wie die Beispieldatei"},Je={notruf:{datei:"Beispiel Notruf.json",hint:"Kleines, vollständiges Beispiel (3 Kapitel) – zeigt den Aufbau. Oben in der Datei steht eine Anleitung für eine KI.",text:()=>Zt,ki:()=>{const e=JSON.parse(Zt).anleitung_fuer_ki??"";return Array.isArray(e)?e.join(`
`):e}},ktsek:{datei:"Beispiel KT-SEK.json",hint:"Die eingebauten KT/SEK-Codes als Beispiel – vollständig, weil jede Kombination genau einen Code braucht. Oben in der Datei steht eine Anleitung für eine KI.",text:Pr,ki:()=>aa().join(`
`)}},Vi=(e,n,t)=>`${e}

## Beispieldatei (${t})

\`\`\`
${n}
\`\`\`

## Mein Auftrag
Region: 
Worauf achten: 
`,et=(e,n,t)=>m("KI-Anleitung kopieren",async()=>(await navigator.clipboard.writeText(Vi(e(),n(),t)),"Kopiert – in eine KI einfügen, unten Region und Wünsche ergänzen"));function nt(e,n,t,i,r,a){const s=`ak_${n}_${Mn[n]??0}`;ai[s]=o=>{o!==i&&(dn[n]={t:"wird umgeschaltet …",dot:p},T(),r(o).then(c=>dn[n]={t:c,dot:D}).catch(c=>dn[n]={t:$e(vt(c)),dot:un}).finally(()=>{Mn[n]=(Mn[n]??0)+1,Promise.all([ne(),Q()]).finally(T)}))};const l=[e.L("Aktiv",s,t,i,a)],u=dn[n];return u&&l.push(e.I("Rückmeldung",u.t,"",u.dot)),l}const tt=(e,n)=>k?e.B("Ordner",[m("Ordner öffnen",()=>Pt(n))],`Dokumente/LeitWerk/${n}`):e.B("Ordner",[],`Dokumente/LeitWerk/${n}`,{chip:P,dot:p}),it=e=>ce("Datei wählen …",".json,application/json",async n=>Oa(e,n.name,await hn(n)),ne),rt=e=>m("Beispieldatei herunterladen …",async()=>await ve(Je[e].datei,Je[e].text(),{name:"JSON-Datei",extensions:["json"]})?`Gespeichert: ${Je[e].datei}`:"Abgebrochen"),at=()=>m("Beispieldatei herunterladen …",async()=>await ve(Ee,Ot(In()))?`Gespeichert: ${Ee}`:"Abgebrochen"),st=e=>{const n=b.namenTreffer(e);return n?`${K(e.length)} Ersetzungen aktiv, ${K(n)} davon kommen im Spiel vor`:"⚠ Übernommen, aber keiner der Namen links kommt im Spiel vor. Links muss der neutrale Name genau so stehen wie in der Beispieldatei"},lt=()=>ce("Datei wählen …",".csv,.txt,text/csv,text/plain",async e=>{const n=await hn(e),t=yt(n);if(!t.length)throw new Error("Keine Ersetzungen gefunden (Zeilen „neutral;eigen“, rechts ausgefüllt)");const i=fn(e.name,"csv");return await ti("Namen",i,n),b.setNamen(t,i),`${st(t)} – „${i}“ in Dokumente/LeitWerk/Namen`},Q);function ot(e,n){const t=Tt[n],i=d.teile?.[n],r=Le(n),a=[],s=(i??[]).filter(g=>!g.entwurf),l=s.map(g=>g.name),u=r?wn(r):Sn[n],o=[Sn[n],...l];if(r&&!l.some(g=>g.toLowerCase()===u.toLowerCase())&&o.push(u),a.push(...nt(e,n,o,u,async g=>{if(g===Sn[n])return Rn(n,null);const w=s.find(L=>L.name===g);if(!w)throw new Error(`„${g}“ ist nicht mehr im Ordner – bitte neu hochladen`);return Rn(n,w.datei)},"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner")),n==="notruf"){const g=b.schemaRoh;a.push(e.I("Inhalt",g?`${K(Object.keys(g.kapitel).length)} Kapitel · ${K(Object.keys(g.codes??{}).length)} Codes`:`${K(Dn().length)} Codes`,"Codes und Abfrage stecken in derselben Datei",D)),a.push(e.B("Zuordnung zu den LeitWerk-Merkmalen",[{l:"Zuordnung …",sub:"zuordnung"}],"Nur für eine eigene Datei: welche Frage welchem Merkmal entspricht – damit die Anrufer passend antworten"))}else a.push(e.I("Inhalt",`${K(zt().length)} Codes`,"Die Fragen der KT-Hotline sind immer die eingebauten",D)),a.push(e.B("KT-Code-Editor",[m("Editor öffnen",()=>(Ut({fertig:()=>void ne()}),"Im Editor geöffnet"))],"Codes und Bedingungen im Spiel bearbeiten – speichert als neue Datei; dort auch Entwürfe fertigstellen"));const c=Je[n];a.push(e.H("Eigene Datei hinzufügen")),a.push(e.B("Datei hochladen",[it(n)],`${ji[n]} · wird in den Ordner kopiert und gleich verwendet`));const f=[rt(n)];n==="notruf"&&f.push(m("Eingebautes System herunterladen …",async()=>await ve("LeitWerk-Codesystem.json",xa,{name:"JSON-Datei",extensions:["json"]})?"Gespeichert: LeitWerk-Codesystem.json":"Abgebrochen")),a.push(e.B("Beispieldatei",f,c.hint)),a.push(e.B("Mit einer KI erstellen",[et(c.ki,c.text,"JSON")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch Region und Wünsche dazuschreiben")),a.push(tt(e,t.ordner)),a.push(e.H(`Dateien im Ordner ${t.ordner}`)),i?i.length||a.push(e.I("Dateien","noch keine eigene Datei","Mit „Datei hochladen“ hinzufügen oder direkt in den Ordner legen",p)):a.push(e.I("Dateien",H,"",p));for(const g of i??[]){const w=r?.toLowerCase()===g.datei.toLowerCase(),L=[];n==="ktsek"&&L.push(m("Bearbeiten",async()=>{const F=Ga(await Ft(t.ordner,g.datei),g.datei);return Ut({satz:{codes:F},name:g.name,fertig:()=>void ne()}),"Im Editor geöffnet"})),L.push(m("Löschen",()=>Or(n,g.datei),{cfm:`„${g.datei}“ wird aus Dokumente/LeitWerk/${t.ordner} gelöscht.`},ne)),a.push(e.IT(g.name,`${g.entwurf?"ENTWURF – im KT-Code-Editor fertigstellen · ":""}${g.datei}`,w?"aktiv":g.entwurf?"Entwurf":"",w?D:g.entwurf?N:"",{btns:L}))}return a}function Zi(e){const n="Eingebaut – neutrale Namen",t=b.namen.length?b.namenDatei??"":null,i=d.namen??[],r=t===null?n:t||"eigene Namen",a=[n,...i.map(l=>l.datei)];t!==null&&!a.includes(r)&&a.push(r);const s=[...nt(e,"namen",a,r,async l=>l===n?(b.setNamen(null),"Wieder neutrale Namen"):ut(l),"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner"),e.I("Ersetzungen",t===null?"Rettungsdienst, Rettungswache, Krankentransport, Luftrettung, NAH 2 …":`${K(b.namen.length)} Ersetzungen aus „${t}“`,"Gilt für Dienststellen, Organisationen, Hubschrauber-Namen und Orte – auch für Krankentransport und Überstellungen",D),e.H("Eigene Datei hinzufügen")];s.push(e.B("Datei hochladen",[lt()],"CSV „neutral;eigen“ – links der neutrale Name aus der Vorlage, rechts dein Name · wird in den Ordner kopiert und gleich verwendet")),s.push(e.B("Beispieldatei",[at()],"Alle neutralen Namen: Organisationen, Hubschrauber, Stützpunkte für Krankentransport & Überstellung (KT/SEK), Dienststellen – rechts eintragen. Oben steht eine Anleitung für eine KI. Liegt auch im Ordner.")),s.push(e.B("Mit einer KI erstellen",[et(()=>Ha().join(`
`),()=>Ot(In()),"CSV")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch die Region dazuschreiben")),s.push(tt(e,"Namen")),s.push(e.B("Im Ordner geändert?",[m("Neu einlesen",()=>Q().then(()=>t?ut(t):"Eingelesen"))],"Nach dem Bearbeiten einer Datei im Ordner")),s.push(e.H("Dateien im Ordner Namen")),d.namen||s.push(e.I("Dateien",H,"",p));for(const l of i){const u=t!==null&&t.toLowerCase()===l.datei.toLowerCase(),o=l.datei===Ee,c=o?[]:[m("Löschen",async()=>(await $r("Namen",l.datei),u&&b.setNamen(null),"Gelöscht"),{cfm:`„${l.datei}“ wird aus Dokumente/LeitWerk/Namen gelöscht.`},Q)];s.push(e.IT(wn(l.datei),o?"Vorlage mit allen neutralen Namen – rechts eintragen, unter neuem Namen speichern":l.datei,u?"aktiv":"",u?D:"",{btns:c}))}return s}async function ut(e){const n=yt(await Ft("Namen",e));if(!n.length)throw new Error(e===Ee?"Die Vorlage ist noch leer – rechts die eigenen Namen eintragen":"Keine Ersetzungen in der Datei (rechte Spalte leer?)");return b.setNamen(n,e),st(n)}function Ui(e){if(!k)return[e.I("Kartenpakete",P,"Kartenpakete gibt es nur im installierten Programm",p),e.I("Satellitenbild","online, ohne Paket","",p)];const n=[],t=d.local,i=d.geo,r=t?.installed??{};if(n.push(e.I("Grundpaket & Straßen Niederösterreich",t===void 0?H:r[vn]&&r["bl-noe"]?"immer installiert":"fehlt – wird beim Start geladen","",t===void 0?p:r[vn]&&r["bl-noe"]?D:N)),i===void 0)n.push(e.I("Straßennetz und Adressen",H,"",p));else if(!i)n.push(e.I("Straßennetz und Adressen","Status unbekannt","",N));else{const f=(i.regionen??[]).map(g=>g==="alt"?"älteres Gesamtnetz":St[g]??g).join(", ");n.push(e.I("Straßennetz und Adressen",i.roads,[i.roads_nodes?`${K(i.roads_nodes)} Knoten`:"",i.address_count?`${K(i.address_count)} Adressen`:"",f?`Bundesländer: ${f}`:""].filter(Boolean).join(" · "),i.roads_nodes?D:N))}d.packsFehler&&n.push(e.I("Paketverzeichnis","nicht erreichbar",`${d.packsFehler} – Download derzeit nicht möglich`,N));const a=d.packs??[],s=[...new Set([...a.map(f=>f.id),...Object.keys(r)])].filter(f=>f!==vn&&f!=="bl-noe"),l=i?.regionen_aus??[],u=f=>{const g=a.find(ae=>ae.id===f),w=r[f],L=j[`pack:${f}`],F=!!(g&&w&&g.version!==w.version),X=f.startsWith("bl-")?f.slice(3):null,pe=[];L||(g&&(!w||F)&&pe.push(m(w?"Aktualisieren":"Laden",async()=>(await ie(`pack:${f}`,"Wird geladen … 0 %",ae=>ja(f,ct=>ae(`Wird geladen … ${De(ct.done,ct.total)}`))),Bn(),`${g.name} installiert`),{},me)),w&&!(g?.pflicht??!1)&&pe.push(m("Löschen",async()=>(await xr(f),Bn(),"Gelöscht"),{cfm:`${g?.name??f} löschen?${X?` Ohne Paket gibt es keine Transporte nach ${St[X]??X}.`:""} Du kannst es jederzeit wieder laden.`},me)));const C={btns:pe};w&&X&&X!=="noe"&&(C.tog=["kp_"+X,!l.includes(X)]);const ue=[g?.beschreibung,g?Gr(Hr(g)):""].filter(Boolean).join(" · ");return e.IT(g?.name??f,ue,L??(F?"Update verfügbar":w?"installiert":""),L?ge:F?N:w?D:"",C)},o=s.filter(f=>f.startsWith("bl-")),c=s.filter(f=>!f.startsWith("bl-"));return n.push(e.H("Straßen weiterer Bundesländer")),d.packs===void 0&&!o.length&&n.push(e.I("Paketverzeichnis",H,"",p)),n.push(...o.map(u)),n.push(e.H("Detailkarten und Gelände")),n.push(...c.map(u)),n.push(e.I("Satellitenbild","online, ohne Paket","",p)),t?.dir&&n.push(e.I("Speicherort",t.dir,"",p)),n}function Ji(e){const n=d.update,t=[e.I("Version",d.version===void 0?H:k?n?`${d.version} · Update auf ${n.version} verfügbar`:`${d.version} · aktuell`:`${d.version} · Entwicklung im Browser`,"",k?n?N:D:p)];if(!k)t.push(e.B("Updates",[],"",{chip:P,dot:p}));else{const r=[m("Jetzt suchen",async()=>{const a=await Va();return d.update=a,a?`Version ${a.version} verfügbar`:"Auf dem neuesten Stand"})];n&&r.push(m("Installieren",()=>(Za(n),"Wird installiert – LeitWerk startet danach neu"),{cfm:"Jetzt aktualisieren? LeitWerk startet danach neu – deine Daten und Einstellungen bleiben."})),t.push(e.B("Updates",r,n?.notes?n.notes.split(`
`)[0]:void 0))}t.push(e.H("Eigene Dateien & Spielstände")),t.push(e.I("Ordner",d.basis??"…","Alles, was du selbst dazugibst, liegt dort – je Art ein Ordner",p)),t.push(e.B("Spielstände",[{l:"Ansehen",tab:"fort"},...k?[m("Ordner öffnen",()=>Ua())]:[]],"Gespeicherte Schichten"));for(const[r,a]of Object.entries(Dr))["Abfrageschema","Codelisten","Codelisten/RD","Abfrageschema/Krankentransport_Sekundärtransporte"].includes(r)||t.push(k?e.B(r.replace(/_/g," "),[m("Ordner öffnen",()=>Pt(r))],a):e.B(r.replace(/_/g," "),[],a,{chip:P,dot:p}));const i=en.filter(r=>r.lizenz.startsWith("CC BY"));if(en.length){t.push(e.H("Geräusche am Telefon")),t.push(e.I("Herkunft",`${en.length} Aufnahmen von freesound.org`,`${en.length-i.length} frei (CC0), ${i.length} mit Namensnennung (CC BY)`,p));for(const r of i)t.push(e.I(r.titel||r.tag,`${r.urheber} · ${r.lizenz}`,r.quelle,p))}return t.push(e.H("Patientenmonitor")),t.push(e.I("Geräusche","Pumpe: ottoojala · Drucker: digital.arts.MA","freesound.org/s/876190 und freesound.org/s/729049 (CC0)",p)),t.push(e.I("EKG-Grundformen","PTB-XL+ · CC BY 4.0","Strodthoff u. a. 2023, physionet.org/content/ptb-xl-plus – Grundlage: PTB-XL, Wagner u. a. 2020. Verändert und neu berechnet",p)),t}const qi={fgfarben:y,statusfarben:x,einrichten:ui,discord:Si,statistik:wi,audio:pi,gespraech:ki,toene:zi,gemini:se,modelle:oe,piper:Ae,whisper:xe,anordnungen:Ai,faelle:Ei,alarmierung:Li,fahrzeuge:Ci,dienststellen:Ii,krankenhaeuser:_i,pois:Ri,vorlagen:Oi,codes:xi,status:Hi,notruf:e=>ot(e,"notruf"),ktsek:e=>ot(e,"ktsek"),namen:Zi,hangar:mi,einfki:di,einfdateien:ci,einftoene:hi,einftasten:fi,einfstanddispo:e=>Zn(e,"dispo"),einfstandpilot:e=>Zn(e,"pilot"),karten:Ui,programm:Ji},Yi=(e,n)=>{const t=qi[e];if(t)try{return t(n)}catch(i){return console.error("Hauptmenü-Zeilen",e,i),[n.I("Fehler",$e(i),"Diese Seite konnte nicht aufgebaut werden",un)]}};let dt=!1;return{zeilen:Yi,fehlt:gi,laden(){dt||(dt=!0,Ja(),Pe(),$(),I(),z(),_(),q(),ne(),Q(),me(),Se())},beenden(){v=!0,A&&clearTimeout(A),M.splice(0).forEach(e=>e()),we?.bald===S&&(we=null)}}}export{ks as feldWert,bs as zeilenQuelle};
