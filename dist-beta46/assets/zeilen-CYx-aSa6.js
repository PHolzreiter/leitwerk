const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["assets/index-_CH7vH37.js","assets/index-DN48HCwS.css"])))=>i.map(i=>d[i]);
import{h as rt,j as Pt,k as at,m as xi,n as yn,p as fn,i as xt,v as Rt,q as In,r as Ri,s as Oi,t as bn,_ as Gi,u as Ot,w as Hi,x as Ae,e as A,y as Gt,z as hn,A as Ze,B as Ht,D as ji,E as jt,O as Vi,G as Fn,H as Zi,J as Ui,K as st,L as wn,M as Ji,N as lt,P as ye,Q as qi,U as Yi,V as Z,W as Ue,X as Sn,Y as zn,Z as Je,$ as ce,a0 as qe,a1 as Ye,a2 as E,a3 as Xi,a4 as Qi,a5 as er,a6 as nr,a7 as tr,a8 as ir,a9 as rr,aa as ot,ab as ar,ac as Fe,ad as sr,ae as lr,af as or,ag as ur,ah as dr,ai as ke,aj as cr,g as hr,ak as fr,al as ut,am as dt,an as gr,ao as be,ap as mr,aq as Xe,ar as An,as as ct,at as pr,au as ht,av as ft,aw as kr,ax as Tn,ay as En,az as vn,aA as br,aB as wr,aC as Sr,aD as Qe,aE as zr,aF as en,aG as Ce,aH as gt,aI as mt,aJ as Ar,aK as Tr,aL as Er,aM as vr,aN as Dr,aO as Lr,aP as Kr,aQ as pt,aR as Br,aS as $r,aT as Dn,aU as Nr,aV as yr,aW as Fr,aX as Ln,aY as Cr,aZ as Ir,a_ as Wr,a$ as _r,b0 as Mr,b1 as Pr,b2 as xr,b3 as kt,b4 as Rr,b5 as nn,b6 as bt,b7 as Or,b8 as wt,b9 as tn,ba as Gr,bb as St,bc as Hr,bd as Kn,be as zt,bf as jr,bg as Vr,bh as Zr,bi as rn,bj as Ur,bk as At,bl as Tt,bm as Jr,bn as qr,bo as Yr,bp as Bn,bq as Xr,br as Qr,bs as an,bt as ea,bu as na,bv as Et,bw as sn,bx as ta,by as ia,bz as vt,bA as ra,bB as aa,bC as sa,bD as Dt,bE as la,bF as Lt,bG as oa,bH as ua,bI as da,bJ as ca,bK as we,bL as ha,bM as $n,bN as fa,bO as ga,bP as ma,bQ as pa,bR as ka,bS as ba,bT as wa,bU as Kt,bV as Sa,bW as za,bX as Aa,bY as Ta,bZ as Ea,b_ as va,b$ as Da,c0 as La,c1 as Ka,c2 as Bt,c3 as Ba,c4 as $t,c5 as $a,c6 as Na,c7 as ya,c8 as Fa,c9 as Ca,ca as Ia,cb as Wa,cc as _a,cd as Ma,ce as Pa,cf as xa,cg as Nt,ch as yt,ci as ln,cj as Ra,ck as Oa,cl as Ga,cm as Ha,cn as ja,co as Va,cp as Za,cq as Ua,cr as Ja}from"./index-_CH7vH37.js";const qa={ok:"#4CC38A",grau:"#9AA3B5",gelb:"#FFC72C",blau:"#3B8BFF",rot:"#E5484D"},Ya={freiWache:"frei auf der Wache",zumBO:"Anfahrt zum Einsatzort",amBO:"am Einsatzort",zumZO:"Transport zum Zielort",amZO:"am Zielort / Übergabe",freiFunk:"frei, unterwegs",dienstfahrt:"Dienstfahrt (alarmierbar)",bereitschaft:"Bereitschaft (alarmierbar)",alarmiert:"alarmiert, rückt aus",abgemeldet:"nicht im Dienst"},Ft={msfs:"efb",xplane:"xpplugin"},Ct=[{id:"h145",sim:"msfs",name:"HPG Airbus H145",was:"App im Cockpit-Tablet, Mission, Browser-Link und CARLS-Funkgerät mit Statustasten",passt:h=>h.paket==="hpg-airbus-h145",teile:()=>["h145app","h145mission","h145link",{id:"carls",titel:"Statustasten am CARLS-Funkgerät",zustand:bn()?"ok":"optional",text:"Ziffer am Funkgerät im Cockpit drücken sendet den Status. Dafür im Tablet die Mission „LeitWerk Leitstelle“ starten.",aktionen:[{t:bn()?"Ausschalten":"Einschalten",klick:()=>Oi(!bn())}]}]},{id:"ec135",sim:"xplane",name:"Rotorsim EC135 V5",was:"linker Bildschirm (MFD), Klapp-Tablet und TETRA-Funkgerät mit Statustasten",passt:h=>!!Ot.stand?.flugzeuge.some(d=>d.ordner===h.ordner),teile:h=>[`ec135:${h.ordner}`]}],R={helis:null,sucht:!1,laeuft:!1,fehler:""};async function Vt(){if(!(!yn()||R.sucht)){R.sucht=!0,R.fehler="",fn();try{const[h]=await Promise.all([xt("hangar_suchen",{community:Rt().community??null}),In()]);R.helis=h}catch(h){R.fehler=String(h?.message??h),R.helis??=[]}finally{R.sucht=!1,fn()}}}const Wn=["fehlt","update","fehler"],It={ok:["✓","eingebaut"],update:["↑","Update nötig"],fehlt:["+","fehlt"],optional:["○","möglich"],unnoetig:["–","nicht nötig"],neustart:["↻","wirkt nach Neustart"],fehler:["!","Fehler"],pruefe:["…","wird geprüft"]};function Xa(h){if(h.id==="efb")return{...h,titel:"App „LeitWerk“ im EFB-Tablet"};if(h.id==="h145app")return{...h,titel:"App „LeitWerk“ im Tablet der H145",...h.zustand==="optional"&&Rt().tabletApp===void 0?{zustand:"fehlt",text:"Eigenes Symbol auf dem Startbildschirm des Tablets. Ändert zwei Dateien der H145, eine Sicherung bleibt."}:{}};if(h.id.startsWith("ec135:")){const d=!!h.wahl?.an,D=h.aktionen.length?h.aktionen:[{t:d?"Entfernen":"Einbauen",klick:()=>h.wahl?.umschalten()}];return{...h,unter:!1,wahl:void 0,titel:"MFD, Klapp-Tablet und TETRA-Funkgerät",zustand:h.zustand==="unnoetig"?"optional":h.zustand,text:d?h.text:"Für diese Variante nicht vorausgewählt – du kannst sie trotzdem einbauen.",aktionen:D}}return h}function _n(){return Pt().map(h=>{const d=new Map(h.eintraege.map(S=>[S.id,S])),D=S=>typeof S=="string"?d.get(S)?[Xa(d.get(S))]:[]:[S],z=(R.helis??[]).filter(S=>S.sim===h.id);if(h.id==="xplane")for(const S of Ot.stand?.flugzeuge??[])z.some(I=>I.ordner===S.ordner)||z.push({sim:"xplane",ordner:S.ordner,paket:S.name,name:S.name,hersteller:"",version:""});const T=(S,I,U,J,_={})=>({id:S,titel:I,unter:U,teile:J,offen:J.filter(q=>Wn.includes(q.zustand)).length,..._}),b=(h.id==="msfs"?["community","simconnect","gtn"]:["xplane"]).flatMap(D).filter(S=>S.zustand!=="unnoetig"||S.id==="community"),k=h.da?[T(`${h.id}:grund`,"Grundlage",h.id==="msfs"?"Damit LeitWerk weiß, wo du fliegst":"Simulator gefunden",b),...z.map(S=>{const I=Ct.find(U=>U.sim===h.id&&U.passt(S));return T(S.ordner,S.name,[S.hersteller,S.version&&`Version ${S.version}`].filter(Boolean).join(" · "),[...D(Ft[h.id]),...I?I.teile(S).flatMap(D):[]],I?{}:{wunsch:!0,hinweis:"Für dieses Modell gibt es noch keine eigenen Cockpit-Teile. Alarm, Route und Patient siehst du im Tablet."})}),...z.length||!R.helis?[]:[T(`${h.id}:alle`,"Alle Hubschrauber","Kein Hubschrauber im Ordner erkannt",D(Ft[h.id]),{hinweis:h.id==="msfs"?"Hubschrauber aus dem Marketplace oder die mit dem Simulator kommen, kann LeitWerk nicht im Ordner sehen. Die App im EFB-Tablet ist für alle da.":"Das Tablet als Fenster gibt es in jedem Hubschrauber."})]]:[],K=h.id==="msfs"?at.ms:at.xp,N=h.id==="msfs"&&xi.zustand==="verbunden";return{id:h.id,titel:h.titel,da:h.da,pfad:(h.id==="msfs"?d.get("community"):d.get("xplane"))?.text??"",verbunden:K.zustand==="verbunden",verbindung:K.zustand==="verbunden"?`verbunden${N?" · H145-Tablet verbunden":""}`:K.zustand==="wartet"?"wartet – starte den Simulator und lade einen Flug":K.zustand==="aus"?"noch nicht geprüft":K.text||"nicht verbunden",karten:k,mehr:Ct.filter(S=>S.sim===h.id&&!z.some(I=>S.passt(I))).map(S=>`${S.name}: ${S.was}`)}})}function Ie(){const h=_n(),d=new Map(h.flatMap(z=>z.karten.flatMap(T=>T.teile)).map(z=>[z.id,z])),D=z=>[...d.values()].filter(T=>z(T.zustand)).length;return{bereit:!!R.helis&&rt().geprueft,sucht:R.sucht,laeuft:R.laeuft||rt().laeuft,simDa:h.some(z=>z.da),offen:D(z=>Wn.includes(z)),neustart:D(z=>z==="neustart"),helis:h.reduce((z,T)=>z+T.karten.filter(b=>!b.id.includes(":grund")&&!b.id.endsWith(":alle")).length,0),fehler:R.fehler}}async function Zt(h){if(R.laeuft)return"";R.laeuft=!0,fn();try{const D=new Set;for(const z of h){if(D.has(z.id)||!Wn.includes(z.zustand)||z.id==="simconnect")continue;D.add(z.id);const T=z.aktionen.find(b=>b.prim)??z.aktionen[0];T&&await T.klick()}await In()}finally{R.laeuft=!1,fn()}const d=Ie().offen;return d?`${d} ${d===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut"}const Qa=()=>Zt(_n().flatMap(h=>h.karten.flatMap(d=>d.teile)));function es(h){const d=Ie(),D=()=>void Gi(()=>import("./index-_CH7vH37.js").then(b=>b.cs),__vite__mapDeps([0,1])).then(b=>b.mithelfenOeffnen({reiter:"hubschrauber",oben:!0})),z=b=>()=>h(async()=>{await b(),await In()}),T=_n();return{t:"hangar",label:"Mein Hangar",summe:d.bereit?d.laeuft?"Wird eingebaut …":d.simDa?d.offen?`${d.offen} ${d.offen===1?"Teil fehlt":"Teile fehlen"} noch`:"Alles eingebaut":"Kein Flugsimulator gefunden":"Hubschrauber werden gesucht …",summeCls:"hg-summe"+(d.bereit&&d.simDa&&!d.offen?" hg-gut":d.offen?" hg-offen":""),summeText:d.fehler||(d.bereit?d.simDa?`${d.helis} ${d.helis===1,"Hubschrauber"} erkannt${d.neustart?` · ${d.neustart}× wirkt nach dem nächsten Start des Simulators`:""}`:"Du kannst auch ohne Flugsimulator fliegen. Ist einer installiert, wähle bei MSFS den Community-Ordner bzw. starte X-Plane einmal und such dann neu.":"Das dauert einen Moment."),allesDa:d.bereit&&d.offen>0&&!d.laeuft,alles:()=>h(Qa),neu:()=>h(Vt),wunsch:D,sims:T.map(b=>({titel:b.titel,pfad:b.da?b.pfad:"nicht gefunden",cls:"hg-sim"+(b.da?"":" hg-weg"),da:b.da,ordnerDa:!b.da&&b.id==="msfs",ordner:z(()=>Pt()[0].eintraege[0].aktionen[0]?.klick()),verbindung:b.verbindung,verbCls:"hg-verb"+(b.verbunden?" hg-gut":""),pruefen:()=>h(()=>Ri()),karten:b.karten.map(k=>({titel:k.titel,unter:k.unter,cls:"hg-karte"+(k.id.endsWith(":grund")?" hg-grund":""),stand:k.offen?`${k.offen} offen`:"fertig",standCls:"hg-stand"+(k.offen?" hg-offen":" hg-gut"),alleDa:k.offen>1&&!d.laeuft,alle:()=>h(()=>Zt(k.teile)),hinweis:k.hinweis??"",wunschDa:!!k.wunsch,wunsch:D,teile:k.teile.map(K=>({titel:K.titel,text:K.text,hinw:K.hinw??"",zeichen:It[K.zustand][0],wort:K.id==="community"||K.id==="xplane"?"gefunden":It[K.zustand][1],cls:`hg-teil hg-${K.zustand}`,knoepfe:d.laeuft?[]:K.aktionen.map(N=>({t:N.t,cls:"l-ghost sm"+(N.prim||K.zustand==="fehlt"?" hg-prim":""),klick:z(N.klick)}))}))})),mehrDa:b.da&&b.mehr.length>0,mehr:b.mehr.map(k=>({m:k}))}))}}const Wt=`{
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
`;function _t(h={}){const d=h.satz??Hi(),D={codes:structuredClone(d.codes??[])},z=Ae("ktsek"),T=h.name??(z?z.replace(/\.json$/i,""):null),b=A("div",{class:"kte"}),k=A("div",{class:"kte-kopf"}),K=A("input",{type:"text",name:"satzname",placeholder:"Name der Datei"});K.value=T??"Meine KT-SEK-Codes";const N=A("label",{class:"fld"});N.append(A("span",{class:"fld-label"},"Name der Datei"),K),k.appendChild(N);const S=A("div",{class:"kte-pruefung"}),I=A("div",{class:"mh-reiter"}),U=A("div",{class:"kte-inhalt"});b.append(k,S,I,U);let J="",_=null;const q=()=>{const f=Zi({codes:D.codes},Ui());S.innerHTML="";const y=A("div",{class:`kte-status ${f.fehler.length?"fehler":"ok"}`});if(y.textContent=f.fehler.length?`${f.fehler.length} Problem${f.fehler.length===1?"":"e"} – so nur als Entwurf speicherbar`:`Alles vollständig: jede mögliche Kombination hat genau einen Code (${D.codes.length} Codes)`,S.appendChild(y),f.fehler.length||f.hinweise.length){const C=A("ul",{class:"kte-liste"});let X=0;f.fehler.forEach(O=>{const M=A("li",{class:"fehler"},O),he=O.startsWith("Kein Code für")?f.fehlend[X++]:void 0;if(he){const $=A("button",{class:"btn small",type:"button"},"Code anlegen");$.addEventListener("click",()=>We(he)),M.appendChild($)}C.appendChild(M)});for(const O of f.hinweise)C.appendChild(A("li",{class:"hinweis"},O));S.appendChild(C)}return Ee?.setActionEnabled(2,f.fehler.length===0),f},We=(f={})=>{D.codes.unshift({code:"",name:"",kapitel:"",bed:{...f}}),_=0,J="",Y()};function Te(){const f=A("div",{class:"kte-leiste"}),y=A("input",{type:"search",placeholder:"Codes durchsuchen …",class:"kte-suche"});y.value=J,y.addEventListener("input",()=>{J=y.value,O()});const C=A("button",{class:"btn small primary",type:"button"},"+ Neuer Code");C.addEventListener("click",()=>We()),f.append(y,C);const X=A("div",{class:"kte-codes"});U.append(f,X);const O=()=>{X.innerHTML="";const $=J.trim().toLowerCase();D.codes.forEach((W,Q)=>{$&&!`${W.code} ${W.name} ${st(W.bed)}`.toLowerCase().includes($)&&_!==Q||X.appendChild(Q===_?he(W):M(W,Q))}),X.childElementCount||X.appendChild(A("p",{class:"muted"},"Keine Codes gefunden."))},M=($,W)=>{const Q=A("div",{class:"kte-zeile"});Q.innerHTML=`<b class="kte-code">${wn($.code||"(ohne Namen)")}</b><span class="kte-name">${wn($.name)}</span><span class="muted small kte-bed">${wn(st($.bed))}</span>`;const de=A("div",{class:"row-btns"}),te=A("button",{class:"btn small",type:"button",title:"Bearbeiten"},"✎");te.addEventListener("click",()=>{_=W,O()});const ae=A("button",{class:"btn small",type:"button",title:"Kopieren"},"⧉");ae.addEventListener("click",()=>{D.codes.splice(W+1,0,{...structuredClone($),code:`${$.code}-Kopie`}),_=W+1,q(),O()});const ie=A("button",{class:"btn small danger-text",type:"button",title:"Löschen"},"✕");return ie.addEventListener("click",()=>{D.codes.splice(W,1),_=null,q(),O()}),de.append(te,ae,ie),Q.appendChild(de),Q},he=($,W)=>{const Q=A("div",{class:"kte-form"}),de=A("div",{class:"form-grid"}),te=(ee,re)=>{const pe=A("label",{class:"fld"});pe.append(A("span",{class:"fld-label"},ee),re),de.appendChild(pe)},ae=A("input",{type:"text",name:"code",placeholder:"z. B. KTR-90T3"});ae.value=$.code,ae.addEventListener("input",()=>{$.code=ae.value.trim(),q()});const ie=A("input",{type:"text",name:"name",placeholder:"Bezeichnung"});ie.value=$.name,ie.addEventListener("input",()=>$.name=ie.value);const fe=A("input",{type:"text",name:"kapitel",placeholder:"Gruppe in der Auswahl (optional)"});fe.value=$.kapitel??"",fe.addEventListener("input",()=>$.kapitel=fe.value),te("Code *",ae),te("Bezeichnung",ie),te("Gruppe",fe);for(const ee of Ji){const re=A("select",{name:`bed-${ee}`});re.appendChild(A("option",{value:""},ee==="fahrt"?"– bitte wählen –":"beliebig"));for(const[pe,Me]of Object.entries(lt[ee].werte))re.appendChild(A("option",{value:pe},Me));re.value=$.bed[ee]??"",re.addEventListener("change",()=>{re.value?$.bed[ee]=re.value:delete $.bed[ee],q()}),te(lt[ee].label+(ee==="fahrt"?" *":""),re)}Q.appendChild(de);const ve=A("button",{class:"btn small primary",type:"button"},"Fertig");return ve.addEventListener("click",()=>{_=null,O()}),Q.appendChild(ve),Q};O()}function Y(){I.innerHTML="",I.appendChild(A("p",{class:"muted small"},`${D.codes.length} Codes · die Fragen der KT-Hotline sind die eingebauten`)),U.innerHTML="",Te(),q()}const _e=async f=>{const y=hn(K.value.trim()||"Meine KT-SEK-Codes");if(/^LeitWerk/i.test(y))return Ze("Bitte einen eigenen Namen wählen – die eingebauten Codes bleiben unverändert","error"),!1;const C=q();if(!f&&C.fehler.length)return!1;const X=(await Ht("ktsek")).find(M=>M.name.toLowerCase()===y.toLowerCase());if(X&&X.name.toLowerCase()!==(T??"").toLowerCase()&&!await ji("Datei ersetzen?",`Es gibt schon eine Datei „${X.name}“.`,"Ersetzen"))return!1;const O=f?{entwurf:!0}:{};return await jt(Vi.kt.codes,`${y}.json`,JSON.stringify({...O,codes:D.codes.filter(M=>M.code||M.name)})),f?Ze(`Entwurf „${y}“ gespeichert – ${C.fehler.length} Problem${C.fehler.length===1?"":"e"} offen`):await Fn("ktsek",`${y}.json`).then(M=>Ze(M)).catch(M=>Ze(String(M.message??M),"error")),h.fertig?.(),!0},Ee=Gt({title:"KT/SEK-Codes bearbeiten",body:b,wide:!0,actions:[{label:"Abbrechen"},{label:"Als Entwurf speichern",onClick:()=>_e(!0)},{label:"Speichern & verwenden",kind:"primary",onClick:()=>_e(!1)}]});Ee.root.parentElement?.classList.add("kte-dlg"),Y()}const{ok:L,grau:p,gelb:B,blau:ue,rot:on}=qa,x="nur im Programm",H="wird geprüft …",j={},Cn={},Ut={},Nn={},un={},oe={};let me=null;function is(h,d){if(Cn[h]=d,h.startsWith("ak_"))return void Ut[h]?.(String(d??""));const D=h.match(/^kp_(.+)$/);D?me?.regionSchalten(D[1],!!d):h.startsWith("tq_")&&me?.bald()}const F=h=>h.toLocaleString("de-DE"),ge=(h,d=1)=>h.toFixed(d).replace(".",","),Se=(h,d)=>`${Math.min(100,Math.round(h/Math.max(1,d)*100))} %`,ze=h=>String(h?.message??h),Mt=h=>String(h??"").toLowerCase().replace(/ä/g,"a").replace(/ö/g,"o").replace(/ü/g,"u").replace(/ß/g,"ss"),dn=h=>new Promise(d=>setTimeout(d,h));async function cn(h){return Ga(await h.arrayBuffer())}function rs(h){const d={};let D=!1,z=0;const T=()=>{D||h()},b=()=>{z||D||(z=window.setTimeout(()=>{z=0,T()},200))},k=yn(),K=async()=>{d.dateien=(await ar().catch(()=>[])).filter(e=>e.art!=="alarm"),T()},N=async()=>{k&&(d.ki=await Fe().catch(()=>null),T())},S=async()=>{k&&(d.ram=await sr().catch(()=>0),T())},I=async()=>{k&&(d.piper=await lr().catch(()=>[]),T())},U=async()=>{k&&(d.whisper=(await or().catch(()=>({modelle:[],ordner:""}))).modelle,T())},J=async()=>{try{await ur().catch(()=>{});const e=await dr("Namen");d.namen=e.filter(n=>/\.(csv|txt)$/i.test(n.datei)).sort((n,t)=>n.datei===ke?-1:t.datei===ke?1:n.datei.localeCompare(t.datei,"de"))}catch{d.namen=[]}T()},_=async()=>{const e=Object.keys(pt),n=await Promise.all(e.map(t=>Ht(t).catch(()=>[])));d.teile=Object.fromEntries(e.map((t,i)=>[t,n[i]])),T()},q=async()=>{if(k){d.local=await cr().catch(()=>null),d.geo=await hr().catch(()=>null),T();try{d.packs=await fr(),d.packsFehler=void 0}catch(e){d.packsFehler=ze(e),d.packs??=null}T()}},We=async()=>{d.version=await ut().catch(()=>"?"),d.update=dt(),d.basis=await gr().catch(e=>ze(e)),T()};let Te=0;const Y=[],_e=()=>{Y.push(E.onChange(()=>{Te++,b()})),Y.push(Xi(()=>b())),Y.push(Qi(()=>b())),Y.push(er(()=>b())),Y.push(nr(()=>b())),Y.push(tr(()=>b())),Y.push(ir(()=>b())),Y.push(rr(()=>{d.update=dt(),b()}));const e=()=>b();ot.add(e),Y.push(()=>ot.delete(e))};me={bald:b,regionSchalten(e,n){k&&Qr(e,n).then(()=>Dn()).catch(t=>console.warn("Region",t)).finally(()=>void q())}};const Ee=(e,n)=>async()=>{try{const t=await e();return typeof t=="string"?t:void 0}finally{try{await n?.()}catch{}T()}},f=(e,n,t={},i)=>({l:e,...t,act:Ee(n,i)}),y=(e,n,t,i)=>({l:e,datei:{accept:n,f:r=>Ee(()=>t(r[0]),i)()}});async function C(e,n,t){if(j[e])throw new Error("Läuft schon");j[e]=n,b();try{return await t(i=>{j[e]=i,me?.bald()})}finally{delete j[e],me?.bald()}}function X(e){const n=E.settings.funkgruppe??"NÖ-03";return[...Lr.map(t=>e.C(t.id+(t.id===n?" (deine)":""),"fgc_"+t.id,Kr[t.id],t.bezirke,["fgo_"+t.id,!0])),e.B("",[f("Standardfarben",()=>(Kn({funkFarben:{},funkGruppen:{}}),"Zurückgesetzt"),{cfm:"Alle Funkgruppen wieder einblenden und die Standardfarben verwenden?"})])]}function O(e){return[...E.settings.status.map((n,t)=>e.C(`${n.nummer} – ${n.name}`,"sf_st"+(t+1),Dr(n.key),Vn(n.key))),e.B("",[f("Farben der Leitstelle verwenden",()=>(Kn({statusFarben:{}}),"Zurückgesetzt"),{cfm:"Eigene Statusfarben verwerfen?"})])]}const M={notruf:"te_notruf",kt:"te_kt",anklopfen:"te_anklopfen",funk:"te_funk",funkDringend:"te_funkD",chat:"te_chat",warnung:"te_warn"};function he(e){return Object.entries(Ln).map(([n,t])=>e.TON(t,M[n],Cr[Ir[n].slice(8)]?.name??""))}function $(e){const n=[],t=d.dateien;if(!t)n.push(e.I("Eigene Dateien",H,"",p));else if(!t.length)n.push(e.I("Eigene Dateien","noch keine","Unten hochladen – danach unter „Töne je Ereignis“ auswählbar",p));else{const s=St().sounds;for(const l of t){const c=Object.keys(Ln).filter(o=>s[o]?.quelle===`datei:${l.id}`).map(o=>`„${Ln[o]}“`);n.push(e.IT(l.name,`${ge(l.sek)} s · ${Math.max(1,Math.round(l.bytes/1e3))} KB${c.length?` · für ${c.join(", ")}`:""}`,"","",{btns:[f("▶",()=>(an("chat",`datei:${l.id}`,70),"▶ läuft")),f("Löschen",async()=>{await Hr(l.id);const o={...St().sounds};for(const[u,g]of Object.entries(o))g.quelle===`datei:${l.id}`&&delete o[u];return Kn({sounds:o}),"Gelöscht"},{cfm:`„${l.name}“ löschen? Ereignisse, die ihn nutzen, bekommen wieder den Standardton.`},K)]}))}}const i=s=>async l=>{const c=await Ma(l,s);return $n("Töne",l.name,await l.arrayBuffer()),`„${c.name}“ gespeichert (${ge(c.sek)} s)`},r=".mp3,.wav,audio/mpeg,audio/wav";n.push(e.B("Hochladen",[y("Klingelton …",r,i("klingel"),K),y("Kurzer Ton …",r,i("kurz"),K)],`Klingelton bis ${zt.klingel.maxSek} s, kurzer Ton bis ${zt.kurz.maxSek} s · MP3, WAV`));const a=(t??[]).reduce((s,l)=>s+l.bytes,0);return n.push(e.I("Belegt",t?`${ge(a/1e6,2)} MB`:"…","",p)),n}const W=e=>!!d.ki?.modelle.some(n=>n===e||n.startsWith(e)),Q=[{role:"system",content:"Du spielst eine echte Person, die beim Notruf 144 in Niederösterreich anruft: Dein Vater (78) ist im Garten von der Leiter gefallen und blutet am Kopf, er ist wach, aber ganz blass. Du bist aufgeregt. Sag nur, was du ins Telefon sprichst: kurz, umgangssprachlich österreichisch, keine Listen."},{role:"user",content:"Leitstelle: Notruf 144, Rettungsdienst. Wo genau ist der Notfallort?"},{role:"assistant",content:"Gartengasse 4 in Gföhl, bitte schnell!"},{role:"user",content:"Leitstelle: Was ist denn passiert?"}];async function de(){if(!k)throw new Error("Die lokale KI gibt es nur im Programm");const e=await Fe();if(d.ki=e,!e.installiert)throw new Error("Ollama ist nicht installiert");if(!e.laeuft)throw new Error("Ollama läuft nicht – erst starten");const n=be().modell;if(!W(n))throw new Error(`Modell ${n} ist nicht geladen (Sprachmodelle → Laden)`);const t=performance.now();let i=0;return{antwort:await Oa(Q,()=>{i||(i=performance.now())}),s1:((i||performance.now())-t)/1e3,s2:(performance.now()-t)/1e3}}const te=async()=>{if(!qe())throw new Error("Noch kein Schlüssel – unter „Einrichten“ einfügen");return`Gemini antwortet: ${await Et()}`};function ae(e){const n="Läuft auf deinem PC – ohne Internet, ohne Konto";if(!k)return e.B("Lokale KI (Ollama)",[],n,{chip:x,dot:p});if(j.ollama)return e.B("Lokale KI (Ollama)",[],n,{chip:j.ollama,dot:ue});const t=d.ki;return t===void 0?e.B("Lokale KI (Ollama)",[],n,{chip:H,dot:p}):t===null?e.B("Lokale KI (Ollama)",[f("Prüfen",()=>{},{},N)],n,{chip:"Status unbekannt",dot:B}):t.installiert?t.laeuft?e.B("Lokale KI (Ollama)",[f("Beenden",async()=>(await _r(),"Beendet"),{},N)],n,{chip:"installiert · läuft",dot:L}):e.B("Lokale KI (Ollama)",[f("Starten",async()=>{await Wr();for(let i=0;i<10;i++){if((await Fe()).laeuft)return"Läuft";await dn(1e3)}throw new Error("Ollama startet nicht")},{},N)],n,{chip:`installiert${t.version?` (${t.version})`:""} · läuft nicht`,dot:B}):e.B("Lokale KI (Ollama)",[f("Installieren",()=>C("ollama","wird heruntergeladen …",async i=>{const r=await ea(a=>i(a.total?`${a.text||"lädt"} ${Se(a.done,a.total)}`:a.text||"läuft …"));for(let a=0;a<20&&(await dn(1500),!(await Fe()).laeuft);a++);return r||"Installiert"}),{},N)],n,{chip:"nicht installiert",dot:p})}const ie="https://aistudio.google.com/apikey";function fe(e){return[e.B("1. Seite von Google öffnen",[f("Seite öffnen",async()=>{if(!k)return window.open(ie,"_blank","noopener"),"Im Browser geöffnet";await navigator.clipboard.writeText(ie).catch(()=>{});try{return await xt("link_oeffnen",{url:ie}),"Im Browser geöffnet"}catch{return"Adresse kopiert – im Browser einfügen: aistudio.google.com/apikey"}})],"Die Seite heißt Google AI Studio. Melde dich mit deinem Google-Konto an (z. B. dem von Gmail oder YouTube). Eine Kreditkarte brauchst du nicht"),e.B("2. Schlüssel erstellen und kopieren",[],"Klick auf „API-Schlüssel erstellen“ (Create API key), vergib einen Namen, z. B. LeitWerk, und kopiere den langen Text, der dann erscheint. Das ist dein Schlüssel. Zeig ihn niemandem"),e.F("3. Hier einfügen und prüfen","gkey","Schlüssel einfügen …",Ye()?"✓ geprüft – Gemini ist bereit":qe()?"Noch nicht geprüft – klick auf „Prüfen“":"Er bleibt nur auf diesem Rechner",{pw:!0,btns:[f("Prüfen",async()=>{if(na().schluessel.trim().length<20)throw new Error("Das sieht nicht nach einem Schlüssel aus – bitte ganz kopieren");return`Schlüssel gültig – ${await Et()}`})]}),e.B("Ausprobieren",[f("Testanruf mit Gemini",te)])]}async function ve(e){const n=await Fe();if(d.ki=n,!n.laeuft)throw new Error("Ollama läuft nicht – erst unter „Telefon, Funk & KI“ starten");return await C(`ki:${e}`,"Download startet …",t=>Jr(e,i=>t(i.total?`wird geladen … ${Se(i.done,i.total)}`:i.text||"wird geladen …"))),`${e} geladen`}function ee(e,n=!1){const t=[];if(!k)return t.push(e.I("Dieser Rechner",x,"Die lokale KI gibt es nur im installierten Programm",p)),t;const i=d.ram??0,r=i?wt(i):null;t.push(e.I("Dieser Rechner",d.ram===void 0?H:i?`${i} GB Arbeitsspeicher${r?` · empfohlen: ${en[r]}`:""}`:"Arbeitsspeicher unbekannt","Größere Modelle sprechen natürlicher, brauchen aber mehr Speicher und antworten langsamer",ue));const a=d.ki;a&&!a.laeuft&&t.push(e.I("Ollama",a.installiert?"läuft nicht":"nicht installiert","Laden und Löschen geht nur, wenn Ollama läuft (Telefon, Funk & KI)",B));const s=be().modell,l=(o,u,g,m)=>{const w=W(o),v=s===o,G=j[`ki:${o}`],ne=G??(v&&w?"aktiv":v?"gewählt · nicht geladen":w?"geladen":i&&m>i?"zu groß":""),P=G?ue:v&&w?L:v?B:w?p:ne?B:"",V=[];if(a===void 0){t.push(e.IT(u,g,H,p));return}if(!G){if(w&&!v&&V.push(f("Verwenden",()=>(tn({modell:o}),"Wird verwendet"),{},N)),!w){const le=i>0&&m>i;V.push(f(le?"Trotzdem laden":"Laden",async()=>{const Ne=await ve(o);return n&&tn({modell:o,aktiv:!0}),Ne},le?{cfm:`${o} braucht etwa ${m} GB, dieser Rechner hat ${i} GB. Es kann sein, dass Ollama sehr langsam wird oder das Modell gar nicht lädt. Kaputt geht nichts – du kannst es wieder löschen. Trotzdem laden?`}:{},N)),!v&&!n&&V.push(f("Verwenden",()=>(tn({modell:o}),"Gewählt – noch laden"),{},N))}w&&V.push(f("Löschen",async()=>(await Gr(o),"Gelöscht"),{cfm:`${o} löschen?${v?" Es ist gerade aktiv – danach antwortet die KI einfacher.":""} Du kannst es jederzeit wieder laden.`},N))}t.push(e.IT(u,g,ne,P,{btns:V}))},c=n?Ce.filter(o=>(o.name.startsWith("gemma4")||o.name==="gemma3:4b")&&(o.stufe==="leicht"||!i||o.ram<=i)):Ce;for(const o of c)l(o.name,`${en[o.stufe]} · ${o.name}`,`${ge(o.gb)} GB · ab ${o.ram} GB Arbeitsspeicher · ${o.info}${o.stufe===r?" · empfohlen":""}`,o.ram);if(n)return t;for(const o of a?.modelle??[])Ce.some(u=>o===u.name||o.startsWith(u.name))||l(o,`Eigenes · ${o}`,"aus der Ollama-Bibliothek",0);return s&&!Ce.some(o=>o.name===s)&&!(a?.modelle??[]).some(o=>o===s||o.startsWith(s))&&l(s,`Eigenes · ${s}`,"aus der Ollama-Bibliothek",0),t.push(e.F("Anderes Modell","omod","z. B. llama3.1:8b","Name aus der Ollama-Bibliothek – wird geladen und verwendet",{btns:[f("Laden",async()=>{const o=String(Cn.omod??"").trim();if(!o)throw new Error("Bitte einen Modellnamen eingeben");return await ve(o),tn({modell:o}),`${o} geladen und verwendet`},{},N)]})),t}function re(e){if(!k)return[e.I("Stimmen (Piper)",x,"Piper-Stimmen gibt es nur im installierten Programm – im Browser liest der Computer vor",p)];const n=d.piper;return zr.map(t=>{const i=t.label.match(/^(.*?)\s*\((.*)\)$/),r=i?i[1]:t.label,a=i?i[2]:t.g==="w"?"Frau":"Mann",s=j[`piper:${t.name}`],l=!!n?.includes(t.name),c=[];return n&&!s&&(l?(c.push(f("▶",()=>(sn(t.g,t.name),"▶ Probe"))),c.push(f("Löschen",async()=>(await ta(t.name),"Gelöscht"),{cfm:`Stimme „${r}“ löschen?`},I))):c.push(f("Laden",async()=>(await C(`piper:${t.name}`,"startet …",o=>ia(t.name,(u,g,m)=>o(m?"wird entpackt …":g?`wird geladen … ${Se(u,g)}`:`${Math.round(u/1e6)} MB`))),Z().stimmeArt!=="piper"&&rn({stimmeArt:"piper"}),`Stimme „${r}“ ist bereit`),{},I))),e.IT(r,`${a} · ${t.mb} MB`,s??(n===void 0?H:l?"geladen":""),s?ue:l?L:"",{btns:c})})}function pe(e){if(!k)return[e.I("Erkennung (Whisper)",x,"Die Spracherkennung auf dem Rechner gibt es nur im installierten Programm",p)];const n=d.whisper,t=Z().modell;return Qe.map(i=>{const r=i.label.split(/\s+–\s+/),a=r[0],s=r.slice(1).join(" – "),l=j[`wh:${i.name}`],c=!!n?.includes(i.name),o=c&&t===i.name,u=[];n&&!l&&(c&&!o&&u.push(f("Verwenden",()=>(rn({modell:i.name}),"Wird verwendet"))),c||u.push(f("Laden",async()=>(await C(`wh:${i.name}`,"startet …",m=>vt(i.name,(w,v)=>m(v?`wird geladen … ${Se(w,v)}`:`${Math.round(w/1e6)} MB`))),rn({modell:i.name}),`„${a}“ ist bereit und wird verwendet`),{},U)),c&&u.push(f("Löschen",async()=>(await ra(i.name),"Gelöscht"),{cfm:`Modell „${a}“ löschen?${o?" Es wird gerade verwendet.":""}`},U)));const g=i.mb>=1e3?`${ge(i.mb/1e3)} GB`:`${i.mb} MB`;return e.IT(a,`${g}${s?` · ${s}`:""}`,l??(n===void 0?H:o?"aktiv":c?"geladen":""),l?ue:o?L:c?p:"",{btns:u})})}const Me=e=>{const n=Math.round(Math.max(0,Math.min(1,e))*10);return`${"▮".repeat(n)}${"▯".repeat(10-n)}`};async function Pe(e){const n=`pegel:${e}`;return C(n,"Jetzt sprechen …",async t=>{const i=await yt(4,{welches:e,pegel:r=>t(`${Me(r)}  sprich jetzt …`)});if(!i.startsWith("⚠"))return e==="telefon"&&ln({mikro:Z().mikro}),i;throw new Error(i.replace(/^⚠\s*/,""))})}const xe=(e,n)=>{const t=j[`pegel:${n}`];return t?[e.I("Pegel",t,"Die Balken sollen beim Sprechen deutlich ausschlagen",ue)]:[]},Mn=()=>(an("notruf",void 0,70),setTimeout(()=>sn("w"),1800),"▶ Klingeln, dann eine Stimme – hörst du beides?"),Jt=()=>{if(!Z().funkVorlesen)throw new Error("„Funk vorlesen“ ist aus (Telefon, Funk & KI)");return Ra("Test","Hier 75 1, Test, kommen.",1),"▶ Funkspruch – kommt er aus dem richtigen Gerät?"},qt=(e=!1)=>new Promise((n,t)=>{const i=Z(),r={};if(e){const u=Pa();for(const[g,m]of[["funk","Funk"],["funkRtw","Zweite"]]){u.taste[g]&&(r[u.taste[g]]=m);const w=u.joy[g];w&&(r[xa(w.geraet,w.taste)]=m)}}else Object.assign(r,{[i.taste]:"Telefon",[i.funkTaste]:"Funk"});const a=()=>{window.removeEventListener("keydown",l,!0),window.removeEventListener("mousedown",c,!0),clearTimeout(o)},s=u=>r[u]?(a(),ln(e?{tastenPilot:!0}:{tasten:!0}),n(`✓ ${r[u]}-Sprechtaste (${Nt(u)}) erkannt`),!0):!1,l=u=>{s(u.code)&&u.preventDefault()},c=u=>void s(`Mouse${u.button}`),o=window.setTimeout(()=>{a(),t(new Error(`Keine Sprechtaste gedrückt – ${Object.entries(r).map(([u,g])=>`${g}: ${Nt(u)}`).join(", ")}`))},8e3);window.addEventListener("keydown",l,!0),window.addEventListener("mousedown",c,!0)});async function Yt(){return C("probeanruf","Es klingelt …",async e=>{if(an("notruf",void 0,70),await dn(2500),e("Der Anrufer spricht …"),sn("w"),await dn(5500),!Z().eingabe)return ln({probe:!0}),"Gehört? Die Spracheingabe ist aus – im Spiel tippst du deine Fragen";e("Jetzt antworten: 4 Sekunden sprechen, z. B. „Wo genau ist der Notfallort?“");const n=await yt(4,{welches:"telefon",pegel:t=>e(`${Me(t)}  sprich jetzt …`)});if(n.startsWith("⚠"))throw new Error(n.replace(/^⚠\s*/,""));return ln({probe:!0,mikro:Z().mikro}),`${n} – so kommt es im Spiel an`})}const De=(e,n="offen")=>e===null?{chip:"nicht nötig",dot:p}:e?{chip:"✓ erledigt",dot:L}:{chip:n,dot:B},Re=()=>ce()==="gemini"?Ye():!be().aktiv||!k?null:!!d.ki?.laeuft&&W(be().modell),gn=()=>!Z().eingabe||!k?null:!!d.whisper?.includes(Z().modell),Pn=(e,n)=>e.B("Ausprobieren",[f("Jetzt eine Sprechtaste drücken",()=>qt(n))],"Klicken, dann innerhalb von 8 Sekunden eine Sprechtaste drücken. Im Menü wird dabei nichts gesendet",De(n?zn():Je(),"noch nicht probiert"));function Xt(e){const n=Z(),t=gn(),i=n.eingabe?Sn():null,r=n.eingabe?Je():null,a=Re(),s=[Ue()&&t!==!1&&i!==!1,r,a],l=s.filter(u=>u!==!1).length,c=Er(),o=[e.I("So weit bist du",`${l} von ${s.length} Schritten`,"Geh die Schritte von oben nach unten durch. Dauert etwa 5 Minuten. Alles lässt sich später ändern.",l===s.length?L:B),e.H("Schritt 1 · Hören und Sprechen"),e.L("Kopfhörer bzw. Lautsprecher","sdev",["Wie das System"],"Wie das System","Hier kommen die Anrufer, der Funk und die Töne heraus. Ein Headset ist am besten"),e.B("Probeton",[f("▶ Abspielen",Mn),...c?[]:[f("Ich habe beides gehört",()=>(aa(),"✓ Gemerkt"))]],"Zuerst klingelt es, dann spricht eine Stimme. Nichts gehört? Oben ein anderes Gerät wählen und noch einmal",De(Ue(),"noch nicht gehört")),e.T("Mit der Stimme sprechen","eingabe",!0,"Empfohlen: an. Du sprichst mit Anrufern und Fahrzeugen. Aus: Du tippst alles")];if(n.eingabe){const u=Qe.find(w=>/ausgewogen/i.test(w.label))??Qe[0],g=j[`wh:${u.name}`],m=k&&t===!1&&!g?[f(`Laden (${u.mb} MB)`,async()=>(await C(`wh:${u.name}`,"startet …",w=>vt(u.name,(v,G)=>w(G?`wird geladen … ${Se(v,G)}`:`${Math.round(v/1e6)} MB`))),rn({modell:u.name}),"Spracherkennung ist bereit"),{},U)]:[];m.push({l:"Andere Größe …",sub:"whisper"}),o.push(e.B("Spracherkennung",m,"Damit LeitWerk versteht, was du sagst. Läuft nur auf deinem PC, ohne Internet",g?{chip:g,dot:ue}:t===null?{chip:x,dot:p}:De(t,"noch nicht geladen"))),gt()==="getrennt"?o.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")):o.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System","Beim Headset: das Mikrofon des Headsets")),o.push(e.B("Mikrofon testen",[f("Testen – 4 Sekunden sprechen",()=>Pe("telefon"))],"Klicken und z. B. sagen: „Notruf 144, wo genau ist der Notfallort?“ – danach steht da, was verstanden wurde",De(i,"noch nicht getestet"))),o.push(...xe(e,"telefon"))}return o.push(e.H("Schritt 2 · Sprechtasten")),n.eingabe?(o.push(e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer")),o.push(e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Solange du sie hältst, sendest du im Funk")),o.push(Pn(e,!1))):o.push(e.I("Sprechtasten","nicht nötig","Die Spracheingabe ist aus – du tippst deine Fragen und Funksprüche",p)),o.push(e.H("Schritt 3 · Wer spielt die Anrufer?")),o.push(xn(e)),o.push(e.B("Einrichten",[...ce()==="gemini"?[{l:"Gemini-Schlüssel …",sub:"gemini"}]:[],{l:"Lokale KI …",sub:"modelle"}],ce()==="gemini"?"Schlüssel holen und einfügen. Dazu am besten ein kleines lokales Modell als Rückfall":"Ein Sprachmodell laden – LeitWerk schlägt die passende Größe für deinen PC vor",De(a,"noch nicht bereit"))),o.push(e.H("Zum Ausprobieren")),o.push(e.B("Probeanruf",[f("Starten",Yt)],n.eingabe?"Es klingelt, ein Anrufer spricht, dann antwortest du":"Es klingelt und ein Anrufer spricht",j.probeanruf?{chip:j.probeanruf,dot:ue}:vr()?{chip:"✓ gemacht",dot:L}:{chip:"freiwillig",dot:p})),o.push(e.B("Mehr einstellen",[{l:"Kopfhörer & Mikrofon",go:["platz","audio"]},{l:"Telefon, Funk & KI",go:["platz","gespraech"]}],"Lautstärken, Funk, Stimmen und alles Weitere")),o}const xn=e=>e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: klingt am natürlichsten, braucht Internet und einen kostenlosen Schlüssel. Lokal: läuft auf deinem PC, braucht einen kräftigen Rechner"),Oe=()=>!!d.ki?.laeuft&&W(be().modell);function Qt(e){const n=ce()==="gemini",t=[xn(e)];return n&&t.push(e.H("Gemini einrichten – 3 Schritte, etwa 2 Minuten"),...fe(e).slice(0,3)),t.push(e.H(n?"Lokale KI als Rückfall – bitte zumindest ein kleines Modell":"Lokale KI einrichten")),k&&t.push(e.I(n?"Warum auch lokal?":"Welches Modell?",Oe()?"✓ bereit":"empfohlen",n?"Fällt Gemini aus (kein Internet, Tageslimit erreicht), übernimmt die lokale KI. Ohne Modell kann es dann zu Problemen kommen: Anrufer antworten nur noch sehr einfach":"Nimm im Zweifel das mit „empfohlen“. Ohne Modell antworten die Anrufer nur sehr einfach",Oe()?L:B)),t.push(ae(e)),k&&d.ki?.laeuft&&t.push(...ee(e,!0)),t}function ei(e){const n=(t,i,r)=>{const a=Ae(t);return e.B(i,[qn(t),Yn(t),{l:"Mehr …",sub:t}],r,a?{chip:pn(a),dot:L}:{chip:"eingebaut",dot:p})};return[n("notruf","Notruf (RD)","Deine Fragen und Einsatzcodes für Notrufe. Ohne Datei: das eingebaute LeitWerk-Codesystem"),n("ktsek","Krankentransport & Überstellung (KT/SEK)","Deine Codes für Krankentransporte und Überstellungen. Ohne Datei: die eingebauten Transportcodes"),e.B("Namen und Kennungen",[Qn(),Xn(),{l:"Mehr …",sub:"namen"}],"Fahrzeugkennungen, Dienststellen, Organisationen und Hubschrauber so, wie sie bei dir heißen. Ohne Datei: neutrale Namen",E.namen.length?{chip:`${F(E.namen.length)} Namen aktiv`,dot:L}:{chip:"neutral",dot:p}),e.B("So geht’s am einfachsten",[],"Beispieldatei herunterladen, ausfüllen und wieder hochladen. In jeder Beispieldatei steht oben eine Anleitung, mit der dir auch eine KI die Datei ausfüllen kann")]}const ni=e=>[e.R("Lautstärke aller Töne","tlaut",0,100,5,80,n=>`${n} %`),...he(e),e.B("Eigene Töne",[{l:"Hochladen …",sub:"toene"}],"Eigene Klingeltöne und kurze Töne (MP3, WAV) hochladen und danach oben auswählen")],ti=e=>Z().eingabe?[Pn(e,!0)]:[e.I("Ausprobieren","nicht nötig","Die Spracheingabe ist aus – du schreibst deine Funksprüche",p)];function ii(e,n){const t=Z();if(n==="hoeren")return Ue()?t.eingabe?gn()===!1?{t:Object.keys(j).some(i=>i.startsWith("wh:"))?"Die Spracherkennung wird noch geladen.":k&&!d.whisper?"Die Spracherkennung wird geprüft …":"Lade noch die Spracherkennung."}:Sn()?null:{t:"Teste noch dein Mikrofon."}:null:{t:"Spiel den Probeton ab und klick auf „Ich habe beides gehört“."};if(n==="tasten")return t.eingabe&&!(e==="pilot"?zn():Je())?{t:"Probier noch eine Sprechtaste aus."}:null;if(n==="ki")return ce()==="gemini"?qe()?Ye()?k&&!Oe()?{t:"Tipp: Lade bitte zumindest ein kleines lokales Modell. Ohne Rückfall kann es zu Problemen kommen, wenn Gemini ausfällt.",nurTipp:!0}:null:{t:"Klick beim Schlüssel noch auf „Prüfen“."}:{t:"Füge noch deinen Gemini-Schlüssel ein – oder wähle „Lokal“."}:Re()===!1?{t:"Lade noch ein lokales Modell. Ohne antworten die Anrufer nur sehr einfach.",trotzdem:"Ohne lokale KI weiter"}:null;if(n==="hangar"){if(!k)return null;const i=Ie();return!i.bereit||i.sucht?{t:"Deine Hubschrauber werden gesucht …",trotzdem:"Ohne Suche weiter"}:i.laeuft?{t:"Wird gerade eingebaut …"}:i.offen?{t:`${i.offen} ${i.offen===1?"Teil fehlt":"Teile fehlen"} noch. Klick auf „Alles einrichten“.`,trotzdem:"Später machen"}:null}return null}function Rn(e,n){const t=Z(),i=s=>[{l:"Ansehen",act:()=>void Yr.f?.(s)}],r=(s,l,c,o,u="fehlt noch")=>e.B(s,i(l),"",c===null?{chip:o,dot:p}:c?{chip:`✓ ${o}`,dot:L}:{chip:u,dot:B}),a=[r("Hören","hoeren",Ue(),"Probeton gehört"),r("Mikrofon und Spracherkennung","hoeren",t.eingabe?Sn()&&gn()!==!1:null,t.eingabe?"bereit":"aus – du schreibst"),r("Sprechtaste","tasten",t.eingabe?n==="pilot"?zn():Je():null,t.eingabe?"erkannt":"nicht nötig")];if(n==="dispo"){const s=ce()==="gemini";a.push(r("Anrufer-KI","ki",Re(),Re()===null?x:s?"Gemini bereit":"lokale KI bereit")),s&&k&&a.push(r("Lokale KI als Rückfall","ki",Oe(),"bereit","empfohlen – noch kein Modell"));const l=[Ae("notruf")&&"Notruf",Ae("ktsek")&&"KT/SEK",E.namen.length>0&&"Namen"].filter(Boolean).join(", ");a.push(r("Eigene Dateien","dateien",l?!0:null,l||"keine – eingebaute Daten"))}else{const s=Ie();a.push(r("Hangar","hangar",!k||!s.simDa?null:s.offen===0,k?s.simDa?`alles eingebaut${s.neustart?" – Simulator neu starten":""}`:"kein Simulator":x,`${s.offen} offen`))}return a}let Le={t:"",fehler:!1};function ri(e){if(!k)return[e.I("Mein Hangar",x,"Hubschrauber erkennen und Cockpit-Teile einbauen geht nur im installierten Programm",p)];const n=Ie();return!n.bereit&&!n.sucht&&!n.fehler&&queueMicrotask(()=>void Vt()),[{...es(i=>{Le={t:"",fehler:!1},Promise.resolve().then(i).then(r=>Le={t:typeof r=="string"&&r!=="Alles eingebaut"?r:"",fehler:!1}).catch(r=>Le={t:ze(r),fehler:!0}).finally(T)}),t:"hangar",meldung:Le.t,meldCls:Le.fehler?"hg-meld hg-rot":"hg-meld"}]}function ai(e){const n=gt(),t=n==="getrennt",i=[e.S("Wie hörst und sprichst du?","auArt",["Headset (Kopfhörer mit Mikrofon)","Lautsprecher und Mikrofon","Telefon und Funk auf getrennten Geräten"],"Headset (Kopfhörer mit Mikrofon)","Ein Headset ist am besten. Bei Lautsprechern nicht „Freisprechen“ verwenden – sonst hört sich der Anrufer selbst"),e.H("Hören")];return k||i.push(e.I("Geräte wählen",x,"Im Browser kommt alles aus dem Gerät, das am Computer eingestellt ist",p)),t?(i.push(e.L("Telefon: Anrufer","sdev",["Wie das System"],"Wie das System","Hier hörst du die Anrufer")),i.push(e.B("",[f("▶ Testen",()=>(sn("w"),"▶ Stimme"))])),i.push(e.L("Funk: Fahrzeuge","fdev",["Wie am Telefon"],"Wie am Telefon","Hier hörst du den Funk")),i.push(e.B("",[f("▶ Testen",Jt)])),i.push(e.L("Töne (Klingeln, Funk-Piep)","tdev",["Wie das System"],"Wie das System","Z. B. Klingeln über die Lautsprecher, damit du es auch ohne Headset hörst")),i.push(e.B("",[f("▶ Testen",()=>(an("notruf",void 0,70),"▶ Klingeln"))])),i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Im Headset: Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))):(i.push(e.L(n==="headset"?"Headset":"Lautsprecher","sdev",["Wie das System"],"Wie das System","Anrufer, Funk und Töne kommen alle hier heraus")),i.push(e.B("Probeton",[f("▶ Abspielen",Mn)],"Zuerst klingelt es, dann spricht eine Stimme")),n==="headset"&&i.push(e.T("Telefon links, Funk rechts","stereo",!1,"Anrufer nur im linken Ohr, Funk nur im rechten – wie in einer echten Leitstelle. Töne bleiben auf beiden Seiten"))),i.push(e.H("Sprechen")),t?(i.push(e.L("Mikrofon fürs Telefon","mic",["Wie das System"],"Wie das System")),i.push(e.B("",[f("Testen – 4 Sekunden sprechen",()=>Pe("telefon"))])),i.push(...xe(e,"telefon")),i.push(e.L("Mikrofon für den Funk","micFunk",["Wie am Telefon"],"Wie am Telefon")),i.push(e.B("",[f("Testen – 4 Sekunden sprechen",()=>Pe("funk"))])),i.push(...xe(e,"funk"))):(i.push(e.L("Mikrofon","mic",["Wie das System"],"Wie das System",n==="headset"?"Das Mikrofon des Headsets":"Am besten ein Mikrofon nahe am Mund")),i.push(e.B("Mikrofon testen",[f("Testen – 4 Sekunden sprechen",()=>Pe("telefon"))],"Klicken und sprechen – danach steht da, was verstanden wurde")),i.push(...xe(e,"telefon"))),i.push(e.H("Lautstärken")),i.push(e.R("Anrufer am Telefon","slaut",0,100,5,85,r=>`${r} %`)),i.push(e.R("Fahrzeuge im Funk","sfLautKi",0,150,5,100,r=>`${r} %`,"Fahrzeuge, die der Computer spricht")),i.push(e.R("Mitspieler im Funk","sfLaut",0,150,5,90,r=>`${r} %`,"Stimmen echter Spieler (Disponenten, Piloten)")),i.push(e.R("Andere Funkgruppen","fgLaut",0,100,5,60,r=>`${r} %`,"Gruppen, die du nur mithörst – dringende Rufe kommen immer voll")),i.push(e.L("Funk, während du telefonierst","fTel",["Normal","Leiser","Stumm"],"Leiser","Dringende Rufe bleiben hörbar")),i.push(e.R("Töne","tlaut",0,100,5,80,r=>`${r} %`,"Klingeln, Funk-Piep, Chat")),i.push(e.R("Deine Stimme im Funk","sfSende",0,200,5,100,r=>`${r} %`,"Wie laut dich die Mitspieler hören")),i.push(e.H("Tipps")),i.push(e.I("Bluetooth-Headset","","Viele Bluetooth-Headsets klingen schlecht, sobald das Mikrofon an ist. Ein Headset mit Kabel oder USB ist besser",p)),i.push(e.I("Nichts zu hören?","","Lautstärke am Computer prüfen und oben das richtige Gerät wählen. Neu angesteckte Geräte erscheinen nach dem Neustart von LeitWerk",p)),i}function si(e){const n=Z(),t=Ye(),i=qe(),r=be().modell,a=Ce.find(g=>g.name===r),s=d.ram?wt(d.ram):null,l=`${a?`${en[a.stufe]}: `:""}${r}${d.ram?` · dein PC: ${d.ram} GB Arbeitsspeicher${s?`, passend: ${en[s]}`:""}`:""}`,c=k?d.ki===void 0?{chip:r,dot:p}:W(r)?{chip:"bereit",dot:L}:{chip:"noch nicht geladen",dot:B}:{chip:x,dot:p},o=d.piper?.length??0,u=Qe.find(g=>g.name===n.modell);return[e.H("Telefon"),e.T("Ich nehme Notrufe an","notrufe",!0,"Aus: Bei dir klingelt kein Notruf (z. B. wenn du nur den Funk machst)"),e.T("Ich nehme die KT-Hotline an","kthot",!0,"Bestellungen von Krankentransporten"),e.T("Ich nehme Überstellungen an","ueberst",!0,"Anrufe von Krankenhäusern, die einen Patienten verlegen"),e.T("Mit der Stimme sprechen","eingabe",!0,"Aus: Du tippst deine Fragen"),e.K("Sprechtaste fürs Telefon (gedrückt halten)","kSprech","F9","Solange du sie hältst, hört dich der Anrufer"),e.T("Erkannten Text gleich abschicken","autosend",!0,"Aus: Du kannst den Text vor dem Abschicken noch ändern"),e.T("Freisprechen (ohne Sprechtaste)","freispr",!1,"Der Anrufer hört dich, sobald du sprichst – nur mit Headset, sonst hört er sich selbst"),e.T("Anrufer vorlesen","vorl",!0,"Aus: Du liest nur mit, was der Anrufer sagt"),e.T("Telefonklang","klang",!0,"Der Anrufer klingt wie am Telefon – über Handy (manchmal mit Aussetzern) oder Festnetz. Nur mit Gemini"),e.S("Hintergrundgeräusche","hgr",["Aus","Dezent","Realistisch"],"Dezent","Was man beim Anrufer hört: Straße, Wohnung, Wind, Stöhnen, Husten, Hund … – passend zum Notfall. Nur mit Gemini"),e.T("Knopf „Gespräch exportieren“","gexp",!1,"Speichert ein Gespräch als Datei – zum Melden von Fehlern"),e.H("Funk"),e.K("Sprechtaste für den Funk (gedrückt halten)","kFunk","F10","Spricht in die Gruppe, die am Funkgerät gewählt ist"),e.K("Eigene Funktaste: normale Gruppe","kFunkN","–","Nur wenn du für jede Gruppe eine eigene Taste willst"),e.K("Eigene Funktaste: RD-NOE-09","kF09","–","Gruppe für Großeinsätze"),e.K("Eigene Funktaste: RD-NOE-10","kF10","–","Zweite Gruppe für Großeinsätze"),e.T("Funk vorlesen","fvorl",!0,"Aus: Du liest die Funksprüche nur mit"),e.T("Funk-Klang","fklang",!0,"Stimmen klingen blechern wie im echten Funk"),e.T("Echte Disponenten hören","echteD",!0,"Nur im Mehrspieler"),e.T("Echte Piloten hören","echteP",!0,"Nur im Mehrspieler"),e.T("Funkmeldungen manchmal unvollständig","unvoll",!0,"Wie im echten Leben: Manchmal fehlt etwas, dann fragst du nach"),e.T("Funk-Aufnahmen an Fehlerberichte anhängen","sfAufn",!1,"Die letzten 10 eigenen Funksprüche – hilft, die Spracherkennung zu verbessern"),e.H("KI – wer spricht Anrufer und Fahrzeuge?"),e.S("Anrufer-KI","kimodus",["Gemini (Cloud)","Lokal (Ollama)"],"Lokal (Ollama)","Gemini: am natürlichsten, braucht Internet. Lokal: läuft auf deinem PC. Fällt Gemini aus, springt die lokale KI ein"),e.B("Gemini",[{l:"Einrichten …",sub:"gemini"},f("Testen",te)],"Kostenloser Schlüssel von Google – bleibt nur auf deinem PC",t?{chip:"bereit",dot:L}:i?{chip:"Schlüssel nicht geprüft",dot:B}:{chip:"nicht eingerichtet",dot:p}),e.T("Gemini versteht den Funk","gfunk",!1,"Test: kennt alle Fahrzeuge, schreibt Rufnamen richtig"),e.T("Fahrzeuge sprechen mit Gemini","gfzg",!1,"Jedes Fahrzeug mit eigener Stimme (immer an, wenn Gemini die Anrufer spielt)"),ae(e),e.B("Lokale KI: Sprachmodell",[{l:"Wählen …",sub:"modelle"}],l,c),e.T("Lokale KI verwenden","lokal",!0,"Aus: Die Anrufer antworten mit vorbereiteten Sätzen"),e.T("Lokale KI beim Beenden schließen","olbeend",!0),e.T("Schnelles Gespräch (Test)","schnell",!1,"Anrufer fängt früher zu sprechen an"),e.B("Ausprobieren",[f("Testanruf",async()=>ce()==="gemini"&&i?te():`Anrufer: „${(await de()).antwort}“`),f("Wie schnell?",async()=>{if(ce()==="gemini"&&i)return te();const{s1:g,s2:m}=await de();return`${m<=5?"Flüssig – passt gut":m<=10?"Brauchbar":m<=18?"Eher langsam – ein kleineres Modell wäre flüssiger":"Zu langsam – bitte ein kleineres Modell"}: erste Wörter nach ${ge(g)} s, fertig nach ${ge(m)} s`},{},N)],"Ein kurzes Probegespräch ohne Spiel (das erste dauert länger)"),e.H("Stimmen und Spracherkennung"),e.B("Stimmen",[{l:"Wählen …",sub:"piper"}],"Je mehr Stimmen, desto abwechslungsreicher klingen Anrufer und Fahrzeuge (Piper, läuft auf deinem PC)",k?d.piper===void 0?{chip:H,dot:p}:o?{chip:`${o} geladen`,dot:L}:{chip:"Computerstimme",dot:B}:{chip:x,dot:p}),e.R("Sprechtempo","tempo",70,140,5,100,g=>`${g} %`),e.B("Spracherkennung",[{l:"Wählen …",sub:"whisper"}],"Versteht, was du sagst (Whisper, läuft auf deinem PC)",k?d.whisper===void 0?{chip:H,dot:p}:d.whisper.includes(n.modell)?{chip:u?u.label.split(/\s+–\s+/)[0]:"bereit",dot:L}:{chip:"noch nicht geladen",dot:B}:{chip:x,dot:p}),e.B("Alles in Ruhe einrichten",[{l:"Zum Einrichten",go:["platz","einrichten"]}],"Schritt für Schritt mit Probeanruf")]}let Ke=null;function li(e){const n=jr(),t=(c,o)=>[c,o(n.heute),o(n.woche),o(n.gesamt)],i=c=>o=>Xr(o[c]),r=c=>o=>String(o[c]),a=[e.H("Spielzeit"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("In LeitWerk (mit Menüs)",i("ges")),t("Disponiert",i("dispo")),t("Als Pilot",i("pilot")),t("davon geflogen",i("flug"))]),e.H("Selbst disponiert"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Notfälle",r("nf")),t("Krankentransporte (KT)",r("kt")),t("Überstellungen (SEK)",r("sek")),t("Anrufe angenommen",r("anrufe"))])],s=["transport",...Vr].filter(c=>(n.gesamt.ende[c]??0)>0);s.length&&a.push(e.H("Wie deine Notfälle ausgingen"),e.TAB(["","Heute","Diese Woche","Gesamt"],s.map(c=>t(sa[c],o=>String(o.ende[c]??0))))),(n.gesamt.pilot>0||n.gesamt.pEins+n.gesamt.pUeb>0)&&a.push(e.H("Als Pilot"),e.TAB(["","Heute","Diese Woche","Gesamt"],[t("Einsätze geflogen",r("pEins")),t("Überstellungen geflogen",r("pUeb"))]));const l=n.monate.filter(c=>c.std>0);return l.length&&a.push(e.H("Stunden je Monat"),e.TAB(["Monat","Stunden"],l.map(c=>[new Date(`${c.monat}-01T12:00:00`).toLocaleDateString("de-AT",{month:"long",year:"numeric"}),c.std.toLocaleString("de-AT",{maximumFractionDigits:1})]))),a.push(e.I("Gezählt","auf diesem Rechner",`Die Werte gehen auch in dein Discord-Konto. Gezählt wird seit dem Update auf 1.0.2-beta · ${n.gesamt.tage} Spieltag${n.gesamt.tage===1?"":"e"}. Nach 10 Minuten ohne Maus und Tastatur zählt die Zeit nicht weiter (als Pilot zählt sie, solange der Flugsimulator verbunden ist).`,p)),a}function oi(e){const n=mt()?li(e):[e.H("Deine Werte"),...On(e),e.I("Gezählt","nur auf diesem Rechner","LeitWerk zählt schon mit. Sobald du dich anmeldest, siehst du hier deine Werte, auch die bisherigen",p)];return n.push(e.H("Anonyme Statistik an LeitWerk"),e.T("Anonyme Spielstatistik senden","statistikSenden",!0,"Hilft zu sehen, wie viel gespielt wird. Nur Zahlen, Version und Windows/Mac – keine Namen, Orte, Gespräche oder Spielstände. Die Kennung ist zufällig und wechselt jeden Monat."),e.B("Was wird gesendet?",[f("Zeigen",async()=>{const t=Dt()??la(await ut().catch(()=>"?")),i=document.createElement("pre");return i.style.cssText="white-space: pre-wrap; font-size: 13px; margin: 0; max-height: 60vh; overflow: auto;",i.textContent=`${Dt()?"Zuletzt gesendet:":"So sieht die Nachricht für heute aus (noch nicht gesendet):"}

${JSON.stringify(t,null,2)}`,Gt({title:"Anonyme Spielstatistik",body:i,actions:[{label:"Schließen",kind:"primary"}]}),""})],"Genau diese Daten – einmal pro Stunde die Summen des Tages")),n}function On(e){if(mt())return[e.B("Discord-Konto",[f("Mein Konto",()=>Lt())],"Tickets und Spielwerte gehen automatisch in dein Konto",{chip:Zr(),dot:L})];const n=!!qr();return[e.B("Discord-Konto",[f(n?"Code zeigen":"Mit Discord anmelden",()=>Lt())],"Stand und Antworten zu deinen Tickets sehen, Dienstgrade, Abzeichen und Erfolge sammeln. Freiwillig",{chip:n?"wartet auf den Browser":"nicht verbunden",dot:n?B:p})]}function ui(e){if(!Ke||Date.now()-Ke.um>5e3){const r=Ke?.ok;Ar().then(a=>{Ke={ok:a,um:Date.now()},a!==r&&h()})}const n=Tr(),t=Ke?.ok,i=[e.H("Discord-Konto"),...On(e),e.B("Discord-Server",[f("Beitreten",()=>oa(Ja))],"Fragen stellen, Mitspieler finden und Neuigkeiten lesen"),e.H("Anzeige in Discord"),e.T("In Discord zeigen, dass ich LeitWerk spiele","discord",!0,"Freunde sehen „Spielt LeitWerk“ in deinem Profil und in der Mitgliederliste"),e.T("Details zeigen","discordDetails",!0,"Dienstgrad, Rolle, Funkgruppe, offene Einsätze und Spieltyp – nie Adressen, Namen oder Codes")];return n?t===void 0?i.push(e.I("Verbindung",H,"",p)):t?i.push(e.I("Verbindung","verbunden","Discord zeigt jetzt „Spielt LeitWerk“",L)):i.push(e.I("Verbindung","Discord läuft nicht",yn()?"Discord (Programm, nicht im Browser) auf diesem Rechner starten – LeitWerk verbindet sich dann von selbst (spätestens nach 30 Sekunden)":"Nur im installierten Programm",B)):i.push(e.I("Verbindung","aus","Eingeschaltet erscheint es nach wenigen Sekunden",p)),i.push(e.I("Tipp","","Ganz ausschalten geht auch in Discord: Einstellungen › Aktivitätsprivatsphäre",p)),i}function di(e){return[e.T("Klingelton bei Anrufen","klingel",!0),e.T("Funk-Piep, wenn ein Fahrzeug ruft","fpiep",!0),e.T("Ton bei Abzeichen und Erfolgen","erfolgTon",!0),e.R("Lautstärke der Töne","tlaut",0,100,5,80,n=>`${n} %`),e.H("Welcher Ton wann?"),...he(e),e.H("Eigene Tondateien"),...$(e)]}function ci(e){const n=[],t=wr();t.length||n.push(e.I("Gespeicherte Anordnungen","noch keine","Eigene Anordnungen speicherst du im Spiel unter „Anordnung“ – oder lädst sie unten aus einer Datei",p));for(const i of t)n.push(e.IT(i.name,i.fenster.length?`Hauptfenster + ${i.fenster.length} weitere${i.fenster.length>1?"":"s"} Fenster`:"Hauptfenster","","",{btns:[f("Übernehmen",async()=>ua()?(await da(i),"Übernommen"):(localStorage.setItem(ca,JSON.stringify(i.haupt)),i.fenster.length?"Gilt beim nächsten Spielstart (ohne Nebenfenster)":"Gilt beim nächsten Spielstart")),f("Als Datei …",async()=>await we(`leitwerk-anordnung-${i.name}.json`,JSON.stringify(i,null,1),{name:"Anordnung",extensions:["json"]})?"Gespeichert":"Abgebrochen"),f("Löschen",()=>(Sr(i.name),"Gelöscht"),{cfm:`„${i.name}“ löschen?`})]}));return n.push(e.B("Aus Datei",[y("Anordnung laden …",".json,application/json",async i=>{const r=await cn(i),a=ha(r);return $n("Anordnungen",hn(i.name,"json"),r),`„${a.name}“ übernommen`})],"Zum Beispiel von einem Freund")),n}const mn=e=>e.name?.trim()||e.id;function hi(e){const n=En(!0).slice().sort((s,l)=>mn(s).localeCompare(mn(l),"de")),t=n.filter(s=>!vn(s.id)),i=s=>{const l=new Set(s.varianten.map(c=>Rr(c)));return l.size===1&&l.has("NA")?"ja":l.has("NA")?"teils":[...l].sort((c,o)=>nn(o)-nn(c))[0]==="RS"?"nein":`bis ${[...l].sort((c,o)=>nn(o)-nn(c))[0]}`},r=s=>`${vn(s.id)?bt(s.id)?"eingebaut, geändert":"eingebaut":"eigener"}${Or(s.id)?"":" · aus"}`,a=n.map(s=>s.id);return[e.TAB(["Fall","Art","Notarzt","Herkunft"],n.map(s=>[mn(s),s.spezial?"besonderer Anruf":"Notfall",i(s),r(s)]),{suche:"Fälle durchsuchen …",neu:"Neuer Fall",anzahl:`${F(n.length)} Fälle · ${F(t.length)} eigene`,edit:!0,ding:"Fall",oeffnen:s=>br(a[s]),neuZiel:"neuerFall",hint:"Stift öffnet den Fall-Editor (Telefonat, Abfrage, Ausgänge, Krankenhaus)"}),e.B("Prüfen",[f("Alle Fälle prüfen",()=>{const s=En(!0),l=fa(E.schema,s);if(!l.length)return`Alle ${F(s.length)} in Ordnung`;const c=new Set(l.map(u=>u.fall)),o=l[0];throw new Error(`${l.length} Problem${l.length===1?"":"e"} in ${c.size} Fäll${c.size===1?"":"en"} – z. B. ${o.fall}${o.variante?` (${o.variante})`:""}: ${o.fehler}`)})],"Telefonat, Verlauf, Krankenhaus stimmig?"),e.B("Import & Export",[y("Importieren …",".json,application/json",async s=>{const l=await cn(s),c=ga(l,!1);if(!c.neu&&!c.ersetzt)throw new Error(c.fehler[0]??"Keine Fälle in der Datei");return $n("Fälle",hn(s.name,"json"),l),`${c.neu} neu, ${c.ersetzt} ersetzt${c.fehler.length?`, ${c.fehler.length} übersprungen (${c.fehler[0]})`:""}`}),f("Exportieren …",async()=>{const s=En(!0),l=s.filter(u=>!vn(u.id)||bt(u.id)),c=(l.length?l:s).map(u=>u.id);return await we(`leitwerk-faelle-${new Date().toISOString().slice(0,10)}.json`,ma(c),{name:"Fallpaket",extensions:["json"]})?`${c.length} ${l.length?"eigene/geänderte ":""}Fälle exportiert`:"Abgebrochen"})],"Fallpakete (JSON) – exportiert werden die eigenen und geänderten Fälle")]}function fi(){const e=E.settings.stufen.map(n=>({...n}));for(const n of Mr())e.some(t=>t.stufe===n)||e.push(Pr(n)??xr(n));return e}const gi=Object.keys(ye).map(e=>ye[e]),mi=kt.map(e=>Tn[e]);function Gn(e){const n=structuredClone(E.settings);e(n),E.setSettings(n),Ha.call("neuPlanen").catch(()=>{})}function pi(e){const n=fi(),t=r=>[r.stufe,r.rettungsmittel||"– (Weitergabe)",r.nfsErforderlich?"ja":"nein",ye[r.notarzt]??r.notarzt,r.sondersignal?"ja":"nein",Tn[r.kategorie]??r.kategorie,`${r.transportProzent} %`],i=[e.T("Rendezvous RTW – NEF","rdv",!0,"NEF mehr als 15 min entfernt: RTW fährt los und trifft das NEF unterwegs"),e.N("Toleranz für besser passende Rettungsmittel","tol",5,"min"),e.H("Stufen-Zuordnung")];return oe.alarmierung&&i.push(e.I("Nicht gespeichert",oe.alarmierung,"",on)),i.push(e.TAB(["Stufe","Rettungsmittel","NFS","Notarzt","Signal","Kategorie","Transport"],n.map(t),{edit:!0,neu:"Neue Stufe",ding:"Stufe",typen:["text","text","tog",["sel",gi],"tog",["sel",mi],"num"],hint:"„>“ trennt die Ränge, „/“ heißt gleichwertig. Ein schlechter passendes Rettungsmittel kommt nur, wenn das bessere mehr als die Toleranz länger braucht.",kennung:r=>n[r]?.stufe,zeileVon:r=>n.findIndex(a=>a.stufe===r),fehler:()=>oe.alarmierung,fehlerWeg:()=>void delete oe.alarmierung,speichern:(r,a)=>Ge("alarmierung",()=>{const s=r>=0?n[r]:void 0,l=(a[0]??"").trim();if(!l)throw new Error("Bitte einen Namen für die Stufe eingeben");if(n.some(u=>u.stufe===l&&u!==s))throw new Error(`Die Stufe „${l}“ gibt es schon`);const c=(a[1]??"").trim(),o={stufe:l,rettungsmittel:/^–|weitergabe/i.test(c)||!c?"":c.toUpperCase().replace(/\s+/g,""),nfsErforderlich:a[2]==="ja",notarzt:Object.keys(ye).find(u=>ye[u]===a[3])??s?.notarzt??"nein",sondersignal:a[4]==="ja",kategorie:kt.find(u=>Tn[u]===a[5])??s?.kategorie??"dringend",transportProzent:Math.max(0,Math.min(100,Math.round(parseFloat(String(a[6]).replace(",","."))||0)))};Gn(u=>{const g=s?u.stufen.findIndex(m=>m.stufe===s.stufe):-1;g>=0?u.stufen[g]=o:u.stufen.push(o)})}),loeschen:r=>Ge("alarmierung",()=>{const a=n[r];if(!a)return;const s=pa().stufen.find(l=>l.stufe===a.stufe);Gn(l=>{s?l.stufen=l.stufen.map(c=>c.stufe===a.stufe?{...s}:c):l.stufen=l.stufen.filter(c=>c.stufe!==a.stufe)})})})),i}async function Ge(e,n){let t=!0;try{await n(),delete oe[e]}catch(i){t=!1,oe[e]=ze(i),console.warn("Hauptmenü speichern",i)}return T(),t}const ki={stations:"ds",vehicles:"fz",hospitals:"kh",pois:"poi",templates:"ev",codes:"code"},He=e=>`${e.lat.toFixed(5)}, ${e.lon.toFixed(5)}`;async function je(e,n,t){const i=e.trim();if(n&&i===(t??"").trim())return{lat:n.lat,lon:n.lon};if(!i)throw new Error("Bitte die Lage angeben (Breite, Länge oder eine Adresse)");const r=i.match(/^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/)??i.match(/^(-?\d+(?:,\d+)?)\s*[;\s]\s*(-?\d+(?:,\d+)?)$/);if(r){let s=Number(r[1].replace(",",".")),l=Number(r[2].replace(",","."));const c=u=>u>=44&&u<=52,o=u=>u>=7&&u<=21;if(!c(s)&&c(l)&&o(s)&&([s,l]=[l,s]),!c(s)||!o(l))throw new Error(`Koordinate ${i} liegt außerhalb des Kartengebiets`);return{lat:s,lon:l}}const a=(await Va(i,1).catch(()=>[]))[0];if(!a)throw new Error(`„${i}“ nicht gefunden – bitte Koordinaten angeben (Breite, Länge)`);return{lat:a.lat,lon:a.lon}}const Hn=new Map;function bi(e,n){const t=new Map(Bn()[e].map((r,a)=>[r.id,a]));if(!n.some(r=>r.herkunft!=="standard"&&t.has(r.id)))return n;const i=r=>t.get(r.id)??t.size;return n.slice().sort((r,a)=>i(r)-i(a))}function wi(e,n,t){const i=Mt(Cn[`tq_${t}`]??"").trim(),r=Hn.get(e);if(r&&r.stand===Te&&r.q===i)return r.d;const a=bi(e,E.list(e));let s=a,l;if(a.length<=2e3)l=a.map(n);else{const o=[];l=[];for(const u of a){const g=n(u);if(!(i&&!Mt(g.join(" ")).includes(i))&&(o.push(u),l.push(g),o.length>=200))break}s=o}const c={recs:s,rows:l,gesamt:a.length};return Hn.set(e,{stand:Te,q:i,d:c}),c}const Si=(e,n)=>e.recs.length<e.gesamt?`${F(e.gesamt)} ${n} · ${F(e.recs.length)} gezeigt – Suche zeigt mehr`:`${F(e.gesamt)} ${n}`;function zi(e,n){return e.B("Import & Export",[{l:"CSV importieren …",imp:!0},f("Exportieren …",async()=>{const t=ka(n,E.list(n),E.list("stations"));return await we(`leitwerk_${ba[n]}.csv`,t)?`${wa[n]} exportiert`:"Abgebrochen"})],"CSV-Dateien · erst prüfen, dann ergänzen oder ersetzen · Vorlage und Beispiel liegen in Dokumente/LeitWerk")}function Be(e,n,t,i){const r=wi(t,i.zeile,n),a=[];return oe[n]&&a.push(e.I("Nicht gespeichert",oe[n],"",on)),a.push(e.TAB(i.cols,r.rows,{...i.x,edit:!0,anzahl:Si(r,i.wort),kennung:s=>r.recs[s]?.id,zeileVon:s=>r.recs.findIndex(l=>l.id===s),fehler:()=>oe[n],fehlerWeg:()=>void delete oe[n],speichern:async(s,l)=>{let c="";return await Ge(n,async()=>{const u=s>=0?r.recs[s]:void 0,g=await i.bauen(u,l.map(m=>String(m??"")),s>=0?r.rows[s]:void 0);E.upsert(t,g),c=g[0]?.id??""})&&c},loeschen:s=>Ge(n,()=>{const l=r.recs[s];l&&E.remove(t,l.id)})})),a.push(zi(e,t)),a}const $e=(e,n,t)=>({id:e?.id??E.newId(ki[n]),hinweis:t.trim(),herkunft:e?.herkunft==="import"?"import":"manuell",herkunftDetail:e?.herkunftDetail}),se=(e,n,t)=>!n||(e[t]??"")!==(n[t]??"");function Ai(e){const n=E.list("stations"),t=new Map(n.map(a=>[a.id,a.name])),i=a=>`${a.typ}${a.aufbau==="gross"&&a.typ!=="RTW-C"?" (groß)":""}`,r=a=>a.ersatzFuer?`nur bei Flugverbot (Ersatz für ${a.ersatzFuer})`:ja(a.dienstplan);return Be(e,"fahrzeuge","vehicles",{cols:["Funkrufname","Kurzname","Kategorie","Typ","Dienststelle","Dienstplan","Aktiv"],wort:"Fahrzeuge",zeile:a=>[a.funkrufname,a.kurzname,a.kategorie,i(a),t.get(a.dienststelleId)??"⚠ fehlt",r(a),a.aktiv?"ja":"nein",a.nachtflug?"ja":"nein",a.ersatzFuer??"",a.hinweis??""],x:{suche:"Fahrzeug suchen …",neu:"Neues Fahrzeug",ding:"Fahrzeug",typen:["text","text",["sel",[...Kt]],"text","text","plan","tog"],extra:[["Nachtflug","tog","nein"],["Ersatz für","text",""],["Hinweis","text",""]]},bauen:(a,s,l)=>{const c=s[0].trim();if(!c)throw new Error("Bitte einen Funkrufnamen eingeben");const o=Kt.includes(s[2])?s[2]:a?.kategorie??"RTW";let u=a?.dienststelleId??"";if(se(s,l,4)||!a){const P=s[4].trim().toLowerCase(),V=n.filter(le=>le.name.trim().toLowerCase()===P);if(!V.length)throw new Error(`Dienststelle „${s[4]}“ gibt es nicht`);if(V.length>1&&!V.some(le=>le.id===u))throw new Error(`Dienststelle „${s[4]}“ gibt es mehrmals – bitte im Spiel unter Daten zuordnen`);u=V.some(le=>le.id===u)?u:V[0].id}let g=s[3].replace(/\s*\(groß\)\s*$/,"").trim(),m=a?.aufbau;a&&!se(s,l,3)?g=a.kategorie===o?a.typ:o:se(s,l,3)&&(m=/\(groß\)\s*$/.test(s[3])?"gross":void 0),g||(g=o);let w=a?.dienstplan;if(!a||se(s,l,5)){const P=Sa(s[5]);if(P.fehler)throw new Error(P.fehler);w=P.plan}const v={...a??{},...$e(a,"vehicles",s[9]??""),funkrufname:c,kurzname:s[1].trim(),kategorie:o,typ:g,dienststelleId:u,aktiv:s[6]==="ja",nachtflug:s[7]==="ja",dienstplan:w??[]};m?v.aufbau=m:delete v.aufbau;const G=(s[8]??"").trim();(G||a?.ersatzFuer!==void 0)&&(v.ersatzFuer=G);const ne=[v];if(v.typ.toUpperCase()==="RTW-C"){v.typ="RTW-C",v.aufbau="gross";for(const P of E.list("vehicles"))P.id!==v.id&&P.dienststelleId===v.dienststelleId&&P.typ.trim().toUpperCase()==="RTW-C"&&ne.push({...P,typ:"RTW",aufbau:"gross"})}return ne}})}function Ti(e){const n=new Map;for(const i of E.list("vehicles"))n.set(i.dienststelleId,(n.get(i.dienststelleId)??0)+1);const t=[...new Set([...kr,...E.list("stations").map(i=>i.typ).filter(Boolean)])];return Be(e,"dienststellen","stations",{cols:["Name","Typ","Ort","Bezirk","Fahrzeuge"],wort:"Dienststellen",zeile:i=>[i.name,i.typ,i.ort,i.bezirk,String(n.get(i.id)??0),i.adresse??"",He(i),i.hinweis??""],x:{suche:"Dienststelle suchen …",neu:"Neue Dienststelle",ding:"Dienststelle",typen:["text",["sel",t],"text","text","fix"],extra:[["Adresse","text",""],["Lage","lage",""],["Hinweis","text",""]]},bauen:async(i,r,a)=>{const s=r[0].trim();if(!s)throw new Error("Bitte einen Namen eingeben");const l=await je(r[6]||(i?"":r[5]),i,a?.[6]);return[{...i??{},...$e(i,"stations",r[7]??""),name:s,typ:r[1]||"Rettungsdienst",organisation:i?.organisation??"",ort:r[2].trim(),bezirk:r[3].trim(),adresse:(r[5]??"").trim(),lat:l.lat,lon:l.lon}]}})}const Ei=new Map(qi.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),vi=new Map(Yi.flatMap(e=>[[e.name.toLowerCase(),e.id],[e.id.toLowerCase(),e.id]])),jn=(e,n,t)=>e.split(/\s*[;,]\s*/).map(i=>i.trim()).filter(Boolean).map(i=>{const r=n.get(i.toLowerCase());if(!r)throw new Error(`${t} „${i}“ gibt es nicht`);return r});function Di(e){return Be(e,"krankenhaeuser","hospitals",{cols:["Name","Kurzname","Ort"],wort:"Krankenhäuser",zeile:n=>[n.name,n.kurzname,n.ort,He(n),Ta(n.zufahrt),Ea(n.landeplatz),(n.einrichtungen??[]).map(t=>va(t)?.name??t).join(", "),(n.akutAus??[]).map(t=>Da(t)?.name??t).join(", "),"",n.hinweis??""],x:{suche:"Krankenhaus suchen …",neu:"Neues Krankenhaus",ding:"Krankenhaus",typen:["text","text","text"],extra:[["Lage","lage",""],["Rettungszufahrt","text",""],["Hubschrauberlandeplatz","text",""],["Einrichtungen","einr",""],["Akut-Bereiche aus","text",""],["Aufnahme bei Notfällen","khlink",""],["Hinweis","text",""]],hint:"„Akut-Bereiche aus“ mit Komma getrennt · Öffnungszeiten der Akut-Bereiche unter KH-Aufnahme"},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Namen eingeben");const a=await je(t[3],n,i?.[3]),s={...n??{},...$e(n,"hospitals",t[9]??""),name:r,kurzname:t[1].trim(),ort:t[2].trim(),lat:a.lat,lon:a.lon};if((!n||se(t,i,6))&&(s.einrichtungen=jn(t[6],Ei,"Einrichtung")),(!n||se(t,i,7))&&(s.akutAus=jn(t[7],vi,"Akut-Abteilung")),!n||se(t,i,4)){const l=za(t[4]);if(t[4].trim()&&!l)throw new Error("Zufahrt: bitte so angeben: einfahrt=48.41296,15.61544; p=48.41247,15.61458");s.zufahrt=l}if(!n||se(t,i,5)){const l=Aa(t[5]);if(t[5].trim()&&!l)throw new Error("Landeplatz: bitte Koordinaten („48.41210,15.61480“) oder „kein“ angeben");s.landeplatz=l}return delete s.abteilungen,delete s.bereiche,[s]}})}function Li(e){const n=t=>Za(t).map(Ua).join(", ");return Be(e,"pois","pois",{cols:["Name","Kategorien","Ort"],wort:"Orte",zeile:t=>[t.name,n(t),t.ort,He(t),t.hinweis??""],x:{suche:"Ort suchen …",neu:"Neuer Ort",ding:"Ort",typen:["text","text","text"],extra:[["Lage","lage",""],["Hinweis","text",""]],hint:"Kategorien mit Komma getrennt, z. B. „Pflegeheim, Schule“"},bauen:async(t,i,r)=>{const a=i[0].trim();if(!a)throw new Error("Bitte einen Namen eingeben");const s=await je(i[3],t,r?.[3]);let l=t?.typ??"";if(!t||se(i,r,1)){const o=[],u=[];for(const g of i[1].split(/\s*[;,]\s*/).map(m=>m.trim()).filter(Boolean)){const m=La.find(w=>!w.liste&&(w.key===g.toLowerCase()||w.label.toLowerCase()===g.toLowerCase()));m?o.push(m.key):u.push(g)}l=Ka(o,u.join(", "))}return[{...t??{},...$e(t,"pois",i[4]??""),name:a,typ:l,ort:i[2].trim(),lat:s.lat,lon:s.lon}]}})}const Ki=["nach Stufe","ja","nein"];function Bi(e){return Be(e,"vorlagen","templates",{cols:["Code","Adresse","Meldung"],wort:"Vorlagen",zeile:n=>[n.code,n.adresse,n.meldung,He(n),n.patientAlter==null?"":String(n.patientAlter),n.transport==null?"nach Stufe":n.transport?"ja":"nein",n.hinweis??""],x:{suche:"Vorlage suchen …",neu:"Neue Vorlage",ding:"Vorlage",typen:["text","text","text"],extra:[["Lage","lage",""],["Patient Alter","text",""],["Transport",["sel",Ki],"nach Stufe"],["Hinweis","text",""]]},bauen:async(n,t,i)=>{const r=t[0].trim();if(!r)throw new Error("Bitte einen Code eingeben");const a=await je(t[3]||(n&&!se(t,i,1)?"":t[1]),n,i?.[3]),s=t[4].trim();if(s&&!Number.isFinite(Number(s)))throw new Error(`Alter „${s}“ ist keine Zahl`);return[{...n??{},...$e(n,"templates",t[6]??""),code:r,adresse:t[1].trim(),meldung:t[2].trim(),lat:a.lat,lon:a.lon,patientAlter:s===""?null:Number(s),transport:t[5]==="ja"?!0:t[5]==="nein"?!1:null}]}})}function $i(e){const n=ht(),t=Ae("notruf"),i=t?t.replace(/\.(json|csv|txt)$/i,""):null,r=E.schema?Object.keys(E.schema.kapitel).length:new Set(n.map(u=>u.gruppenname)).size,a=ft(),s=E.ktSatzRoh?E.ktSatzRoh.name||"Eigener Satz":null,l=i?`Eigene Datei: ${i}`:"LeitWerk-Codesystem (eingebaut)",c=s?`Eigene Datei: ${s}`:"LeitWerk-Transportcodes (eingebaut)",o=u=>u.gruppe?`${u.gruppe} - ${u.gruppenname}`:u.gruppenname;return[e.I("Notruf (RD)",l,`${F(n.length)} Codes in ${r} Kapiteln${E.schema?", mit Abfrage":""}`,n.length?L:B),e.I("Krankentransport & Überstellung (KT/SEK)",c,`${F(a.length)} Codes, mit KT-Abfrage`,a.length?L:B),e.B("Eigene Codes & Abfrage",[{l:"Notruf (RD)",go:["real","notruf"]},{l:"KT/SEK",go:["real","ktsek"]}],"Unter Eigene Dateien hochladen und umschalten – jeder Spieler selbst"),e.S("Codeliste","codeart",["Notruf (RD)","KT/SEK"],"Notruf (RD)"),e.TAB(["Code","Name","Kategorie","Kapitel"],n.map(u=>[u.code,u.beschreibung,u.stufe,o(u)]),{suche:"Code suchen …",anzahl:`${F(n.length)} Codes · ${i??"LeitWerk-Codesystem"}`,when:u=>u("codeart","Notruf (RD)")==="Notruf (RD)"}),e.TAB(["Code","Name","Kapitel","Art"],a.map(u=>[u.code,u.name,u.kapitel,u.gruppe]),{suche:"Code suchen …",anzahl:`${F(a.length)} Codes · ${s??"LeitWerk-Transportcodes"}`,when:u=>u("codeart","Notruf (RD)")==="KT/SEK"})]}const Ni={alarmWache:"alarmiert auf der Wache",alarmFunk:"alarmiert über Funk"},Vn=e=>Ya[e]??Ni[e]??e;function yi(e){return[e.H("Bedeutung · Nummer · Bezeichnung · Farbe · alarmierbar"),...E.settings.status.map((n,t)=>({t:"stat",label:Vn(n.key),key:"st"+(t+1),nr:n.nummer,nm:n.name,color:n.farbe,on:n.verfuegbar}))]}const pn=e=>e.replace(/\.(json|csv|txt)$/i,""),kn={notruf:"Eingebaut – LeitWerk-Codesystem",ktsek:"Eingebaut – LeitWerk-Transportcodes"},Fi={notruf:"Eine JSON-Datei mit Kapiteln, Fragen, Regeln und Codes – Aufbau wie die Beispieldatei",ktsek:"Eine JSON-Datei mit allen KT/SEK-Codes und ihren Bedingungen – Aufbau wie die Beispieldatei"},Ve={notruf:{datei:"Beispiel Notruf.json",hint:"Kleines, vollständiges Beispiel (3 Kapitel) – zeigt den Aufbau. Oben in der Datei steht eine Anleitung für eine KI.",text:()=>Wt,ki:()=>{const e=JSON.parse(Wt).anleitung_fuer_ki??"";return Array.isArray(e)?e.join(`
`):e}},ktsek:{datei:"Beispiel KT-SEK.json",hint:"Die eingebauten KT/SEK-Codes als Beispiel – vollständig, weil jede Kombination genau einen Code braucht. Oben in der Datei steht eine Anleitung für eine KI.",text:Br,ki:()=>Ur().join(`
`)}},Ci=(e,n,t)=>`${e}

## Beispieldatei (${t})

\`\`\`
${n}
\`\`\`

## Mein Auftrag
Region: 
Worauf achten: 
`,Zn=(e,n,t)=>f("KI-Anleitung kopieren",async()=>(await navigator.clipboard.writeText(Ci(e(),n(),t)),"Kopiert – in eine KI einfügen, unten Region und Wünsche ergänzen"));function Un(e,n,t,i,r,a){const s=`ak_${n}_${Nn[n]??0}`;Ut[s]=o=>{o!==i&&(un[n]={t:"wird umgeschaltet …",dot:p},T(),r(o).then(u=>un[n]={t:u,dot:L}).catch(u=>un[n]={t:ze(u),dot:on}).finally(()=>{Nn[n]=(Nn[n]??0)+1,Promise.all([_(),J()]).finally(T)}))};const l=[e.L("Aktiv",s,t,i,a)],c=un[n];return c&&l.push(e.I("Rückmeldung",c.t,"",c.dot)),l}const Jn=(e,n)=>k?e.B("Ordner",[f("Ordner öffnen",()=>Bt(n))],`Dokumente/LeitWerk/${n}`):e.B("Ordner",[],`Dokumente/LeitWerk/${n}`,{chip:x,dot:p}),qn=e=>y("Datei wählen …",".json,application/json",async n=>Ba(e,n.name,await cn(n)),_),Yn=e=>f("Beispieldatei herunterladen …",async()=>await we(Ve[e].datei,Ve[e].text(),{name:"JSON-Datei",extensions:["json"]})?`Gespeichert: ${Ve[e].datei}`:"Abgebrochen"),Xn=()=>f("Beispieldatei herunterladen …",async()=>await we(ke,$t(Bn()))?`Gespeichert: ${ke}`:"Abgebrochen"),Qn=()=>y("Datei wählen …",".csv,.txt,text/csv,text/plain",async e=>{const n=await cn(e),t=At(n);if(!t.length)throw new Error("Keine Ersetzungen gefunden (Zeilen „neutral;eigen“, rechts ausgefüllt)");const i=hn(e.name,"csv");return await jt("Namen",i,n),E.setNamen(t,i),`${F(t.length)} Ersetzungen aktiv – „${i}“ in Dokumente/LeitWerk/Namen`},J);function et(e,n){const t=pt[n],i=d.teile?.[n],r=Ae(n),a=[],s=(i??[]).filter(m=>!m.entwurf),l=s.map(m=>m.name),c=r?pn(r):kn[n],o=[kn[n],...l];if(r&&!l.some(m=>m.toLowerCase()===c.toLowerCase())&&o.push(c),a.push(...Un(e,n,o,c,async m=>{if(m===kn[n])return Fn(n,null);const w=s.find(v=>v.name===m);if(!w)throw new Error(`„${m}“ ist nicht mehr im Ordner – bitte neu hochladen`);return Fn(n,w.datei)},"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner")),n==="notruf"){const m=E.schemaRoh;a.push(e.I("Inhalt",m?`${F(Object.keys(m.kapitel).length)} Kapitel · ${F(Object.keys(m.codes??{}).length)} Codes`:`${F(ht().length)} Codes`,"Codes und Abfrage stecken in derselben Datei",L)),a.push(e.B("Zuordnung zu den LeitWerk-Merkmalen",[{l:"Zuordnung …",sub:"zuordnung"}],"Nur für eine eigene Datei: welche Frage welchem Merkmal entspricht – damit die Anrufer passend antworten"))}else a.push(e.I("Inhalt",`${F(ft().length)} Codes`,"Die Fragen der KT-Hotline sind immer die eingebauten",L)),a.push(e.B("KT-Code-Editor",[f("Editor öffnen",()=>(_t({fertig:()=>void _()}),"Im Editor geöffnet"))],"Codes und Bedingungen im Spiel bearbeiten – speichert als neue Datei; dort auch Entwürfe fertigstellen"));const u=Ve[n];a.push(e.H("Eigene Datei hinzufügen")),a.push(e.B("Datei hochladen",[qn(n)],`${Fi[n]} · wird in den Ordner kopiert und gleich verwendet`));const g=[Yn(n)];n==="notruf"&&g.push(f("Eingebautes System herunterladen …",async()=>await we("LeitWerk-Codesystem.json",$a,{name:"JSON-Datei",extensions:["json"]})?"Gespeichert: LeitWerk-Codesystem.json":"Abgebrochen")),a.push(e.B("Beispieldatei",g,u.hint)),a.push(e.B("Mit einer KI erstellen",[Zn(u.ki,u.text,"JSON")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch Region und Wünsche dazuschreiben")),a.push(Jn(e,t.ordner)),a.push(e.H(`Dateien im Ordner ${t.ordner}`)),i?i.length||a.push(e.I("Dateien","noch keine eigene Datei","Mit „Datei hochladen“ hinzufügen oder direkt in den Ordner legen",p)):a.push(e.I("Dateien",H,"",p));for(const m of i??[]){const w=r?.toLowerCase()===m.datei.toLowerCase(),v=[];n==="ktsek"&&v.push(f("Bearbeiten",async()=>{const G=Na(await Tt(t.ordner,m.datei),m.datei);return _t({satz:{codes:G},name:m.name,fertig:()=>void _()}),"Im Editor geöffnet"})),v.push(f("Löschen",()=>$r(n,m.datei),{cfm:`„${m.datei}“ wird aus Dokumente/LeitWerk/${t.ordner} gelöscht.`},_)),a.push(e.IT(m.name,`${m.entwurf?"ENTWURF – im KT-Code-Editor fertigstellen · ":""}${m.datei}`,w?"aktiv":m.entwurf?"Entwurf":"",w?L:m.entwurf?B:"",{btns:v}))}return a}function Ii(e){const n="Eingebaut – neutrale Namen",t=E.namen.length?E.namenDatei??"":null,i=d.namen??[],r=t===null?n:t||"eigene Namen",a=[n,...i.map(l=>l.datei)];t!==null&&!a.includes(r)&&a.push(r);const s=[...Un(e,"namen",a,r,async l=>l===n?(E.setNamen(null),"Wieder neutrale Namen"):nt(l),"Gilt sofort · nur auf diesem Rechner · Liste = Dateien im Ordner"),e.I("Ersetzungen",t===null?"Rettungsdienst, Rettungswache, Krankentransport, Luftrettung, NAH 2 …":`${F(E.namen.length)} Ersetzungen aus „${t}“`,"Gilt für Dienststellen, Organisationen, Hubschrauber-Namen und Orte – auch für Krankentransport und Überstellungen",L),e.H("Eigene Datei hinzufügen")];s.push(e.B("Datei hochladen",[Qn()],"CSV „neutral;eigen“ – links der neutrale Name aus der Vorlage, rechts dein Name · wird in den Ordner kopiert und gleich verwendet")),s.push(e.B("Beispieldatei",[Xn()],"Alle neutralen Namen: Organisationen, Hubschrauber, Stützpunkte für Krankentransport & Überstellung (KT/SEK), Dienststellen – rechts eintragen. Oben steht eine Anleitung für eine KI. Liegt auch im Ordner.")),s.push(e.B("Mit einer KI erstellen",[Zn(()=>ya().join(`
`),()=>$t(Bn()),"CSV")],"Kopiert die Anleitung samt Beispieldatei – in eine KI einfügen und nur noch die Region dazuschreiben")),s.push(Jn(e,"Namen")),s.push(e.B("Im Ordner geändert?",[f("Neu einlesen",()=>J().then(()=>t?nt(t):"Eingelesen"))],"Nach dem Bearbeiten einer Datei im Ordner")),s.push(e.H("Dateien im Ordner Namen")),d.namen||s.push(e.I("Dateien",H,"",p));for(const l of i){const c=t!==null&&t.toLowerCase()===l.datei.toLowerCase(),o=l.datei===ke,u=o?[]:[f("Löschen",async()=>(await pr("Namen",l.datei),c&&E.setNamen(null),"Gelöscht"),{cfm:`„${l.datei}“ wird aus Dokumente/LeitWerk/Namen gelöscht.`},J)];s.push(e.IT(pn(l.datei),o?"Vorlage mit allen neutralen Namen – rechts eintragen, unter neuem Namen speichern":l.datei,c?"aktiv":"",c?L:"",{btns:u}))}return s}async function nt(e){const n=At(await Tt("Namen",e));if(!n.length)throw new Error(e===ke?"Die Vorlage ist noch leer – rechts die eigenen Namen eintragen":"Keine Ersetzungen in der Datei (rechte Spalte leer?)");return E.setNamen(n,e),`${F(n.length)} Ersetzungen aktiv`}function Wi(e){if(!k)return[e.I("Kartenpakete",x,"Kartenpakete gibt es nur im installierten Programm",p),e.I("Satellitenbild","online, ohne Paket","",p)];const n=[],t=d.local,i=d.geo,r=t?.installed??{};if(n.push(e.I("Grundpaket & Straßen Niederösterreich",t===void 0?H:r[An]&&r["bl-noe"]?"immer installiert":"fehlt – wird beim Start geladen","",t===void 0?p:r[An]&&r["bl-noe"]?L:B)),i===void 0)n.push(e.I("Straßennetz und Adressen",H,"",p));else if(!i)n.push(e.I("Straßennetz und Adressen","Status unbekannt","",B));else{const g=(i.regionen??[]).map(m=>m==="alt"?"älteres Gesamtnetz":ct[m]??m).join(", ");n.push(e.I("Straßennetz und Adressen",i.roads,[i.roads_nodes?`${F(i.roads_nodes)} Knoten`:"",i.address_count?`${F(i.address_count)} Adressen`:"",g?`Bundesländer: ${g}`:""].filter(Boolean).join(" · "),i.roads_nodes?L:B))}d.packsFehler&&n.push(e.I("Paketverzeichnis","nicht erreichbar",`${d.packsFehler} – Download derzeit nicht möglich`,B));const a=d.packs??[],s=[...new Set([...a.map(g=>g.id),...Object.keys(r)])].filter(g=>g!==An&&g!=="bl-noe"),l=i?.regionen_aus??[],c=g=>{const m=a.find(Ne=>Ne.id===g),w=r[g],v=j[`pack:${g}`],G=!!(m&&w&&m.version!==w.version),ne=g.startsWith("bl-")?g.slice(3):null,P=[];v||(m&&(!w||G)&&P.push(f(w?"Aktualisieren":"Laden",async()=>(await C(`pack:${g}`,"Wird geladen … 0 %",Ne=>Fa(g,it=>Ne(`Wird geladen … ${Se(it.done,it.total)}`))),Dn(),`${m.name} installiert`),{},q)),w&&!(m?.pflicht??!1)&&P.push(f("Löschen",async()=>(await Nr(g),Dn(),"Gelöscht"),{cfm:`${m?.name??g} löschen?${ne?` Ohne Paket gibt es keine Transporte nach ${ct[ne]??ne}.`:""} Du kannst es jederzeit wieder laden.`},q)));const V={btns:P};w&&ne&&ne!=="noe"&&(V.tog=["kp_"+ne,!l.includes(ne)]);const le=[m?.beschreibung,m?yr(Fr(m)):""].filter(Boolean).join(" · ");return e.IT(m?.name??g,le,v??(G?"Update verfügbar":w?"installiert":""),v?ue:G?B:w?L:"",V)},o=s.filter(g=>g.startsWith("bl-")),u=s.filter(g=>!g.startsWith("bl-"));return n.push(e.H("Straßen weiterer Bundesländer")),d.packs===void 0&&!o.length&&n.push(e.I("Paketverzeichnis",H,"",p)),n.push(...o.map(c)),n.push(e.H("Detailkarten und Gelände")),n.push(...u.map(c)),n.push(e.I("Satellitenbild","online, ohne Paket","",p)),t?.dir&&n.push(e.I("Speicherort",t.dir,"",p)),n}function _i(e){const n=d.update,t=[e.I("Version",d.version===void 0?H:k?n?`${d.version} · Update auf ${n.version} verfügbar`:`${d.version} · aktuell`:`${d.version} · Entwicklung im Browser`,"",k?n?B:L:p)];if(!k)t.push(e.B("Updates",[],"",{chip:x,dot:p}));else{const r=[f("Jetzt suchen",async()=>{const a=await Ca();return d.update=a,a?`Version ${a.version} verfügbar`:"Auf dem neuesten Stand"})];n&&r.push(f("Installieren",()=>(Ia(n),"Wird installiert – LeitWerk startet danach neu"),{cfm:"Jetzt aktualisieren? LeitWerk startet danach neu – deine Daten und Einstellungen bleiben."})),t.push(e.B("Updates",r,n?.notes?n.notes.split(`
`)[0]:void 0))}t.push(e.H("Eigene Dateien & Spielstände")),t.push(e.I("Ordner",d.basis??"…","Alles, was du selbst dazugibst, liegt dort – je Art ein Ordner",p)),t.push(e.B("Spielstände",[{l:"Ansehen",tab:"fort"},...k?[f("Ordner öffnen",()=>Wa())]:[]],"Gespeicherte Schichten"));for(const[r,a]of Object.entries(mr))["Abfrageschema","Codelisten","Codelisten/RD","Abfrageschema/Krankentransport_Sekundärtransporte"].includes(r)||t.push(k?e.B(r.replace(/_/g," "),[f("Ordner öffnen",()=>Bt(r))],a):e.B(r.replace(/_/g," "),[],a,{chip:x,dot:p}));const i=Xe.filter(r=>r.lizenz.startsWith("CC BY"));if(Xe.length){t.push(e.H("Geräusche am Telefon")),t.push(e.I("Herkunft",`${Xe.length} Aufnahmen von freesound.org`,`${Xe.length-i.length} frei (CC0), ${i.length} mit Namensnennung (CC BY)`,p));for(const r of i)t.push(e.I(r.titel||r.tag,`${r.urheber} · ${r.lizenz}`,r.quelle,p))}return t.push(e.H("Patientenmonitor")),t.push(e.I("Geräusche","Pumpe: ottoojala · Drucker: digital.arts.MA","freesound.org/s/876190 und freesound.org/s/729049 (CC0)",p)),t.push(e.I("EKG-Grundformen","PTB-XL+ · CC BY 4.0","Strodthoff u. a. 2023, physionet.org/content/ptb-xl-plus – Grundlage: PTB-XL, Wagner u. a. 2020. Verändert und neu berechnet",p)),t}const Mi={fgfarben:X,statusfarben:O,einrichten:Xt,discord:ui,statistik:oi,audio:ai,gespraech:si,toene:di,gemini:fe,modelle:ee,piper:re,whisper:pe,anordnungen:ci,faelle:hi,alarmierung:pi,fahrzeuge:Ai,dienststellen:Ti,krankenhaeuser:Di,pois:Li,vorlagen:Bi,codes:$i,status:yi,notruf:e=>et(e,"notruf"),ktsek:e=>et(e,"ktsek"),namen:Ii,hangar:ri,einfki:Qt,einfdateien:ei,einftoene:ni,einftasten:ti,einfstanddispo:e=>Rn(e,"dispo"),einfstandpilot:e=>Rn(e,"pilot"),karten:Wi,programm:_i},Pi=(e,n)=>{const t=Mi[e];if(t)try{return t(n)}catch(i){return console.error("Hauptmenü-Zeilen",e,i),[n.I("Fehler",ze(i),"Diese Seite konnte nicht aufgebaut werden",on)]}};let tt=!1;return{zeilen:Pi,fehlt:ii,laden(){tt||(tt=!0,_a(),_e(),K(),N(),S(),I(),U(),_(),J(),q(),We())},beenden(){D=!0,z&&clearTimeout(z),Y.splice(0).forEach(e=>e()),me?.bald===b&&(me=null)}}}export{is as feldWert,rs as zeilenQuelle};
