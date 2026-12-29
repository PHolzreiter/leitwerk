/**
 * Admin-Seite als eine HTML-Datei: Aussehen (STIL), Aufbau (SEITE) und Ablauf (SKRIPT).
 * Farben und Schrift wie auf der Website. In den drei Texten keine schrägen Anführungszeichen (Backticks) verwenden.
 */

const STIL = String.raw`
@font-face{font-family:Inter;src:url(/fonts/Inter-Regular.woff) format("woff");font-weight:400;font-display:swap}
@font-face{font-family:Inter;src:url(/fonts/Inter-Medium.woff) format("woff");font-weight:500;font-display:swap}
@font-face{font-family:Inter;src:url(/fonts/Inter-SemiBold.woff) format("woff");font-weight:600;font-display:swap}
@font-face{font-family:InterDisplay;src:url(/fonts/InterDisplay-Bold.woff) format("woff");font-weight:700;font-display:swap}
:root{color-scheme:dark;--bg:#0b0f17;--flaeche:#15171d;--feld:#1b202b;--ink:#f5f7fa;--dim:#9ba2ae;--kante:rgba(255,255,255,.09);--kante2:rgba(255,255,255,.16);--blau:#3b8bff;--hell:#8fb8ff;--kopf:64px}
[hidden]{display:none!important}
*,*::before,*::after{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:400 15px/1.5 Inter,system-ui,-apple-system,sans-serif;-webkit-font-smoothing:antialiased}
h1,h2,h3,p{margin:0}h2{font:700 26px/1.2 InterDisplay,Inter,sans-serif;letter-spacing:-.02em;overflow-wrap:anywhere}h3{font-size:14px;font-weight:600;color:var(--dim)}
a{color:var(--hell)}.dim{color:var(--dim)}.klein{font-size:13px}
button,input,select,textarea{font:inherit;color:inherit}
svg{fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
:focus-visible{outline:2px solid var(--blau);outline-offset:2px}
.knopf{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:40px;padding:0 18px;border-radius:99px;border:1px solid var(--kante2);background:rgba(255,255,255,.06);font-weight:500;cursor:pointer;text-decoration:none;color:var(--ink);white-space:nowrap}
.knopf:hover{background:rgba(255,255,255,.11)}.knopf:active{transform:translateY(1px)}.knopf[disabled]{opacity:.5;cursor:default}
.knopf--haupt{border:0;color:#08101f;font-weight:600;background:linear-gradient(180deg,#74b0ff,#4a95ff 48%,#2f7cf2);box-shadow:inset 0 1px 0 rgba(255,255,255,.55),0 10px 26px -12px rgba(59,139,255,.8)}.knopf--haupt:hover{background:linear-gradient(180deg,#86bbff,#5a9fff 48%,#3b86f7)}
.knopf--rot{color:#ffb4b4;background:none;border-color:transparent}.knopf--rot:hover{background:rgba(255,90,90,.12)}
.rund{width:40px;padding:0;flex:none}.rund svg{width:18px;height:18px}
input:not([type=checkbox],[type=range],[type=radio]),select,textarea{width:100%;min-height:42px;padding:9px 13px;border-radius:8px;border:1px solid var(--kante2);background-color:var(--feld);outline:none}
textarea{resize:vertical;line-height:1.5}
select{appearance:none;padding-right:34px;cursor:pointer;background:var(--feld) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Cpath d='m2 4 4 4 4-4' fill='none' stroke='%239ba2ae' stroke-width='1.8'/%3E%3C/svg%3E") no-repeat right 12px center/12px}
input:not([type=checkbox],[type=range],[type=radio]):focus,select:focus,textarea:focus{border-color:var(--blau);box-shadow:0 0 0 3px rgba(59,139,255,.2)}
::placeholder{color:#7d8696;opacity:1}input[type=checkbox],input[type=range]{accent-color:var(--blau)}

.kopf{position:sticky;top:0;z-index:5;height:var(--kopf);display:flex;align-items:center;gap:28px;padding:0 24px;border-bottom:1px solid var(--kante);background:rgba(11,15,23,.85);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px)}
.kopf h1{font:700 19px/1 InterDisplay,Inter,sans-serif;letter-spacing:-.02em;white-space:nowrap}.kopf h1 span{color:var(--blau)}
.reiter{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:4px 0}
.tab{display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:0 16px;border:0;border-radius:99px;background:none;color:var(--dim);font-weight:500;white-space:nowrap;cursor:pointer}
.tab:hover{color:var(--ink)}.tab.an{background:rgba(255,255,255,.1);color:var(--ink)}.tab:focus-visible{outline-offset:-2px}
.zahl{min-width:20px;padding:0 6px;border-radius:99px;background:var(--blau);color:#08101f;font-size:12px;font-weight:600;line-height:20px;text-align:center}.zahl:empty{display:none}

.geteilt{display:grid;grid-template-columns:minmax(320px,400px) minmax(0,1fr);height:calc(100dvh - var(--kopf))}
.links{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--kante)}
.filter{display:grid;gap:10px;padding:16px;border-bottom:1px solid var(--kante)}
.gruppen{display:flex;gap:4px;padding:4px;border-radius:99px;background:rgba(255,255,255,.05)}
.gruppen button{flex:1 1 auto;min-height:34px;padding:0 9px;border:0;border-radius:99px;background:none;color:var(--dim);font-size:13px;font-weight:500;white-space:nowrap;cursor:pointer}
.gruppen button[aria-pressed=true]{background:rgba(255,255,255,.12);color:var(--ink)}.gruppen b{font-weight:500;opacity:.7;margin-left:3px}
.liste{overflow:auto;flex:1;padding:8px}
.zeile{display:grid;grid-template-columns:38px minmax(0,1fr);gap:2px 12px;width:100%;padding:12px;border:0;border-radius:12px;background:none;text-align:left;cursor:pointer}
.zeile:hover{background:rgba(255,255,255,.04)}.zeile.an{background:rgba(59,139,255,.14)}.zeile:focus-visible{outline-offset:-2px}
.zeichen{display:grid;place-items:center;width:38px;height:38px;border-radius:10px;color:var(--hell);background:rgba(59,139,255,.14)}.zeichen svg{width:20px;height:20px}
.zeile .zeichen{grid-row:span 2}.zeile b{font-weight:500;line-height:1.4;overflow-wrap:anywhere}
.unter{display:flex;flex-wrap:wrap;align-items:center;gap:3px 10px;font-size:13px;color:var(--dim)}
.st{--t:#9ba2ae;display:inline-flex;align-items:center;gap:6px;color:var(--t);font-weight:500}.st::before{content:"";width:7px;height:7px;border-radius:50%;background:currentColor}
.st-eingegangen{--t:#f5f7fa}.st-in_arbeit{--t:#6fa8ff}.st-rueckfrage{--t:#f7d98c}.st-eingebaut,.st-erledigt{--t:#8fd694}.st-abgelehnt{--t:#f0a0a0}
.leer{padding:32px 20px;color:var(--dim);text-align:center}

.rechts{overflow:auto;min-width:0}
.ticket{display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:24px;padding:28px;max-width:1240px}
.ticket>header{grid-column:1/-1;display:grid;gap:8px}.inhalt{display:grid;gap:16px;align-content:start;min-width:0}
.zurueck{display:none}
.karte{padding:20px;border-radius:14px;background:var(--flaeche);border:1px solid var(--kante);min-width:0}.karte>h3{margin-bottom:10px}
.karte p.text{white-space:pre-wrap;overflow-wrap:anywhere;font-size:16px;line-height:1.6}
dl{display:grid;gap:9px;margin:0}dl div{display:grid;grid-template-columns:170px minmax(0,1fr);gap:16px}dt{color:var(--dim)}dd{margin:0;overflow-wrap:anywhere;white-space:pre-wrap}
pre{margin:0;max-height:280px;overflow:auto;padding:12px;border-radius:8px;background:rgba(0,0,0,.3);font:13px/1.5 ui-monospace,Menlo,Consolas,monospace;white-space:pre-wrap;overflow-wrap:anywhere}
.bilder{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px}.bilder button{padding:0;border:1px solid var(--kante);border-radius:10px;overflow:hidden;background:#000;cursor:zoom-in;aspect-ratio:4/3}.bilder img{display:block;width:100%;height:100%;object-fit:cover}
.datei{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:10px 0;border-top:1px solid var(--kante)}.datei:first-of-type{border-top:0}.datei span:first-child{flex:1;min-width:140px;overflow-wrap:anywhere}.datei audio{width:100%}.bilder+.datei{margin-top:12px}
.antworten{align-self:start;position:sticky;top:28px;display:grid;gap:14px;background:linear-gradient(180deg,#171c27,#11151e)}
.antworten label,.antworten legend{font-size:14px;font-weight:500;display:block;margin-bottom:7px;padding:0}
fieldset{border:0;margin:0;padding:0;min-width:0}.staende{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.staende label{margin:0;position:relative}.staende input{position:absolute;opacity:0;inset:0;width:100%;height:100%;margin:0;cursor:pointer}
.staende .st{display:flex;min-height:40px;padding:0 12px;border-radius:8px;border:1px solid var(--kante2);font-size:14px}
.staende input:checked+.st{background:color-mix(in srgb,var(--t) 15%,transparent);border-color:var(--t)}.staende input:focus-visible+.st{outline:2px solid var(--blau);outline-offset:2px}
.knoepfe{display:flex;flex-wrap:wrap;gap:10px;align-items:center}.antworten .knopf--haupt{width:100%}

.breit{padding:28px;max-width:1120px;margin:0 auto}.breit>.dim{margin:8px 0 24px;max-width:70ch}
.punkt{display:grid;grid-template-columns:auto minmax(0,1fr) 170px auto;gap:12px 16px;padding:18px;margin-bottom:12px;border-radius:14px;background:var(--flaeche);border:1px solid var(--kante)}
.punkt.aus{opacity:.6}.punkt>*{min-width:0}.punkt .texte,.punkt .art{display:grid;gap:8px;align-content:start}
.schalter{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;color:var(--dim);width:58px;padding-top:9px;cursor:pointer}.schalter input{width:20px;height:20px;margin:0}
.punkt .ordnen{display:grid;grid-template-columns:40px 40px;gap:6px;align-content:start}
.leiste{position:sticky;bottom:0;display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:16px 0;background:linear-gradient(transparent,var(--bg) 25%)}

.kacheln{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:12px}.kacheln .karte{padding:18px 20px}.kacheln b{display:block;font:600 32px/1.2 Inter,sans-serif}
.zwei{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}
.diagramm{display:flex;align-items:flex-end;gap:2px;height:170px;border-bottom:1px solid var(--kante2);margin-top:14px}
.diagramm div{position:relative;flex:1;height:100%;display:flex;align-items:flex-end;justify-content:center;outline:none}
.diagramm i{display:block;width:100%;max-width:24px;border-radius:4px 4px 0 0;background:var(--blau)}.diagramm div:hover i,.diagramm div:focus i{background:var(--hell)}
.diagramm span{display:none;position:absolute;z-index:2;bottom:calc(100% + 6px);left:50%;transform:translateX(-50%);padding:6px 10px;border-radius:8px;background:#262c3a;border:1px solid var(--kante2);font-size:13px;white-space:nowrap;pointer-events:none}
.diagramm div:hover span,.diagramm div:focus span{display:block}.diagramm div:nth-child(-n+4) span{left:0;transform:none}.diagramm div:nth-last-child(-n+4) span{left:auto;right:0;transform:none}
.achse{display:flex;justify-content:space-between;margin-top:6px;font-size:12px;color:var(--dim)}
.balken{display:grid;grid-template-columns:minmax(80px,130px) 1fr auto;gap:12px;align-items:center;padding:6px 0}.balken>span{overflow-wrap:anywhere}.balken i{display:block;height:10px;min-width:2px;border-radius:0 4px 4px 0;background:var(--blau)}
.tabelle{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:9px 16px 9px 0;text-align:right;white-space:nowrap}th:first-child,td:first-child{text-align:left}th{color:var(--dim);font-weight:500;font-size:13px}td{border-top:1px solid var(--kante)}
summary{cursor:pointer;color:var(--hell);padding:4px 0}details .tabelle{margin-top:8px}

dialog{border:1px solid var(--kante2);border-radius:20px;padding:26px;max-width:min(440px,calc(100vw - 32px));background:#171c27;color:var(--ink);box-shadow:0 30px 80px -20px #000}dialog::backdrop{background:rgba(4,7,13,.7);backdrop-filter:blur(5px)}
dialog h2{font-size:22px}dialog p{margin:10px 0 22px;color:var(--dim)}dialog .knoepfe{justify-content:flex-end}
dialog.gross{max-width:none;padding:0;border:0;background:none;box-shadow:none}dialog.gross img{display:block;max-width:94vw;max-height:90dvh;border-radius:10px}dialog.gross button{position:fixed;top:16px;right:16px;background:#222836}
.hinweis{position:fixed;z-index:9;left:50%;bottom:28px;transform:translateX(-50%);max-width:calc(100vw - 32px);padding:12px 20px;border-radius:99px;background:#222a38;border:1px solid var(--kante2);box-shadow:0 16px 40px -10px #000;font-weight:500}.hinweis.schlecht{background:#46222a;border-color:#8b414c;border-radius:14px}

@media(max-width:1180px){.ticket{grid-template-columns:minmax(0,1fr)}.antworten{position:static}}
@media(max-width:800px){
:root{--kopf:104px}.gruppen button{padding:0 6px}.gruppen{gap:2px;overflow-x:auto}.links,.filter{min-width:0}.filter{grid-template-columns:minmax(0,1fr)}.kopf{flex-direction:column;align-items:stretch;justify-content:center;gap:4px;padding:0 0 0 16px}.kopf h1{padding-top:6px}.tab{padding:0 14px}
input:not([type=checkbox],[type=range],[type=radio]),select,textarea{font-size:16px}
.geteilt{display:block;height:auto}.links{border:0}.liste{overflow:visible}.rechts{overflow:visible}
.geteilt .rechts{display:none}.geteilt.offen .links{display:none}.geteilt.offen .rechts{display:block}
.zurueck{display:inline-flex;justify-self:start}.ticket{padding:16px 16px 96px;gap:16px}.sprung{position:fixed;right:16px;bottom:20px;z-index:4;display:inline-flex!important}
dl div{grid-template-columns:1fr;gap:0}.breit{padding:20px 16px}.zwei{grid-template-columns:1fr}
.punkt{grid-template-columns:auto minmax(0,1fr)}.punkt .art{grid-column:1/-1}.punkt .ordnen{grid-column:1/-1;display:flex}}
@media(min-width:801px){.sprung{display:none}}
@media(prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}
`;

const SKRIPT = String.raw`
const B=location.pathname.startsWith("/tickets/admin")?"/tickets/admin":"";
const $=(s,w=document)=>w.querySelector(s),$$=(s,w=document)=>[...w.querySelectorAll(s)];
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const zeit=t=>new Date(t).toLocaleString("de-AT",{dateStyle:"medium",timeStyle:"short"});
const kurz=t=>{const d=new Date(t),h=new Date();return d.toDateString()===h.toDateString()?"heute, "+d.toLocaleTimeString("de-AT",{timeStyle:"short"}):d.toLocaleDateString("de-AT",{day:"numeric",month:"short",...(d.getFullYear()===h.getFullYear()?{}:{year:"numeric"})})};

const STAND={eingegangen:"Eingegangen",in_arbeit:"In Arbeit",rueckfrage:"Rückfrage",eingebaut:"Eingebaut",erledigt:"Erledigt",abgelehnt:"Abgelehnt"};
const FERTIG=["eingebaut","erledigt","abgelehnt"];
const Z=p=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+p+'</svg>';
const ART={
fehler:["Fehler",'<path d="M12 8.5v4.5M12 16.6v.1"/><path d="M10.4 4.2 2.9 17.3A1.8 1.8 0 0 0 4.5 20h15a1.8 1.8 0 0 0 1.6-2.7L13.6 4.2a1.8 1.8 0 0 0-3.2 0Z"/>'],
idee:["Wunsch",'<path d="M9 18h6M10 21h4"/><path d="M8.6 15.2A6.5 6.5 0 1 1 15.4 15.2c-.6.4-.9 1-.9 1.6V18h-5v-1.2c0-.6-.3-1.2-.9-1.6Z"/>'],
fahrzeug:["Fahrzeug",'<path d="M14 17H9M5 17H3.5A1.5 1.5 0 0 1 2 15.5V7.5A1.5 1.5 0 0 1 3.5 6H14v11M14 9.5h4l3.5 4V17H19"/><circle cx="7" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/>'],
dienststelle:["Dienststelle",'<path d="M4 21V8l8-5 8 5v13M9 21v-7h6v7M9 10h6"/>'],
krankenhaus:["Krankenhaus",'<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>'],
poi:["Ort",'<path d="M12 21.5s7-6.2 7-11.5a7 7 0 1 0-14 0c0 5.3 7 11.5 7 11.5Z"/><circle cx="12" cy="10" r="2.5"/>'],
hubschrauber:["Hubschrauber",'<path d="M4 4.5h14M11 4.5V8M3 11.5l4 1M3 9.5v4"/><path d="M7 12.5C7 10 8.8 8 11.5 8H14c4 0 7 3 7 6.5 0 1-.8 1.5-1.7 1.5H11c-2.2 0-4-1.5-4-3.5Z"/><path d="M10 16v3M17 16v3M7.5 19.5h12"/>'],
vorschlag:["Vorschlag",'<path d="M20.5 11.5a8 8 0 0 1-8.5 8 9.5 9.5 0 0 1-3.7-.8L3.5 20l1.4-4.2a7.7 7.7 0 0 1-1.4-4.3 8 8 0 0 1 8.5-8 8 8 0 0 1 8.5 8Z"/>'],
hilfe:["Hilfe",'<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>'],
frage:["Frage",'<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.5a2.4 2.4 0 1 1 3.5 2.3c-.8.4-1.2.9-1.2 1.7M12 16.3v.1"/>']};
const art=a=>ART[a]||[a,ART.vorschlag[1]];
const standHtml=(s,w)=>'<span class="st st-'+esc(s)+'">'+esc(w??STAND[s]??s)+'</span>';

// ---- Verbindung und Rückmeldungen ----
let hinweisUhr;
function hinweis(t,schlecht){const h=$("#hinweis");h.textContent=t;h.classList.toggle("schlecht",!!schlecht);h.hidden=false;clearTimeout(hinweisUhr);hinweisUhr=setTimeout(()=>h.hidden=true,schlecht?7000:2600);}
async function api(pfad,methode,daten){
let r,j;try{r=await fetch(B+"/api"+pfad,methode?{method:methode,headers:{"content-type":"application/json"},body:daten===undefined?undefined:JSON.stringify(daten)}:undefined);j=await r.json();}
catch{throw new Error("Keine Verbindung oder die Anmeldung ist abgelaufen. Lade die Seite neu.");}
if(!r.ok||j?.fehler)throw new Error(j?.fehler||"Fehler "+r.status);return j;}
const mitHinweis=f=>async(...a)=>{try{return await f(...a);}catch(e){hinweis(e.message,true);}};
function nachfragen(titel,text,ja){return new Promise(fertig=>{const d=$("#frageFenster");$("h2",d).textContent=titel;$("p",d).textContent=text;$("[value=ja]",d).textContent=ja;d.returnValue="";d.onclose=()=>fertig(d.returnValue==="ja");d.showModal();});}
function dateiSpeichern(name,inhalt){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+inhalt],{type:"text/csv"}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);}

// ---- Tickets ----
let alle=[],gruppe="offen",aktiv=null,ungespeichert=false,sichtbar=[];
const GRUPPEN={offen:["Offen",t=>t.status==="eingegangen"||t.status==="in_arbeit"],rueckfrage:["Rückfrage",t=>t.status==="rueckfrage"],fertig:["Erledigt",t=>FERTIG.includes(t.status)],alle:["Alle",()=>true]};
const zeileHtml=(t,an,text)=>'<button class="zeile'+(an?' an':'')+'" data-nr="'+t.nr+'"'+(an?' aria-current="true"':'')+'><span class="zeichen" title="'+esc(art(t.art)[0])+'">'+Z(art(t.art)[1])+'</span><b>'+esc(t.titel)+'</b><span class="unter">'+standHtml(t.status,text)+'<span>#'+t.nr+'</span><span>'+kurz(t.erstellt)+'</span>'+(t.funkgruppe?'<span>'+esc(t.funkgruppe)+'</span>':'')+(t.anhaenge?'<span>'+t.anhaenge+(t.anhaenge===1?' Anhang':' Anhänge')+'</span>':'')+'</span></button>';
async function laden(){alle=(await api("/tickets")).filter(t=>t.art!=="frage");listeZeigen();}
function listeZeigen(){
const wort=$("#suche").value.trim().toLowerCase(),a=$("#fArt").value;
const passt=alle.filter(t=>(!a||t.art===a)&&(!wort||("#"+t.nr+" "+t.titel+" "+(t.kontakt||"")+" "+(t.funkgruppe||"")+" "+(t.version||"")).toLowerCase().includes(wort)));
$("#gruppen").innerHTML=Object.entries(GRUPPEN).map(([k,[w,f]])=>'<button aria-pressed="'+(k===gruppe)+'" data-g="'+k+'">'+w+'<b>'+passt.filter(f).length+'</b></button>').join("");
sichtbar=passt.filter(GRUPPEN[gruppe][1]);
$("#liste").innerHTML=sichtbar.map(t=>zeileHtml(t,t.nr===aktiv,t.status==="eingebaut"&&t.version?"Eingebaut in "+t.version:undefined)).join("")||'<p class="leer">'+(wort||a?"Kein Ticket passt zu deiner Suche.":gruppe==="offen"?"Alles erledigt, keine offenen Tickets.":"Hier ist nichts.")+'</p>';
$("#tZahl").textContent=alle.filter(t=>t.status==="eingegangen").length||"";}

const WORT={was:"Was ist los",name:"Name",art:"Art",typ:"Typ",organisation:"Organisation",adresse:"Adresse",kategorie:"Kategorie",dienststelle:"Dienststelle",dienststelleId:"Kennung der Dienststelle",fahrzeugId:"Kennung des Fahrzeugs",krankenhausId:"Kennung des Krankenhauses",bisher:"Bisher",funkrufname:"Funkrufname",dienstplan:"Dienstzeiten",angaben:"Angaben",simulator:"Simulator",hersteller:"Hersteller",modell:"Modell",variante:"Variante",version:"Version",bezug:"Erhältlich bei",link:"Link",preis:"Preis",paket:"Paket",einbauen:"Einbauen",vorhanden:"Vorhanden",gps:"GPS",testen:"Kann testen",ausOrdner:"Aus dem Ordner",quelle:"Geschrieben auf",nutzer:"Discord-ID",szenerie:"Szenerie",zu:"Antwort auf Ticket",system:"System",szene:"Bereich"};
const WERT={quelle:{website:"leitwerk.org",discord:"Discord"},was:{fehlt:"Fehlt",falsch:"Angaben stimmen nicht",weg:"Gibt es nicht mehr"}};
function wertHtml(k,v){
if(v===true)return"Ja";if(v===false)return"Nein";const s=String(v);
if(k==="zu")return'<a href="#tickets/'+Number(v)+'">#'+esc(s)+'</a>';
if(/^https?:\/\/[^\s"<>]+$/i.test(s))return'<a href="'+esc(s)+'" target="_blank" rel="noopener noreferrer">'+esc(s)+'</a>';
return esc(WERT[k]?.[s]??s);}
function angaben(d,vor=""){let r=[];
for(const [k,v] of Object.entries(d||{})){if(v===null||v===undefined||v==="")continue;const w=vor+(WORT[k]??k);
if(k==="lat"&&typeof v==="number"&&typeof d.lon==="number"){r.push(["Lage",'<a href="https://www.openstreetmap.org/?mlat='+v+'&mlon='+d.lon+'#map=17/'+v+'/'+d.lon+'" target="_blank" rel="noopener noreferrer">'+v.toFixed(5)+", "+d.lon.toFixed(5)+'</a>']);continue;}
if(k==="lon"&&typeof d.lat==="number")continue;
if(Array.isArray(v))r.push([w,v.map(x=>typeof x==="object"?esc(JSON.stringify(x)):wertHtml("",x)).join("<br>")]);
else if(typeof v==="object")r.push(...angaben(v,k==="angaben"?"":w+": "));
else r.push([w,wertHtml(k,v)]);}
return r;}

const groesse=n=>n<1024*1024?Math.max(1,Math.round(n/1024))+" KB":(n/1048576).toLocaleString("de-AT",{maximumFractionDigits:1})+" MB";
function anhaengeHtml(t){if(!t.anhaenge.length)return"";
const u=a=>B+"/api/tickets/"+t.nr+"/anhang?name="+encodeURIComponent(a.name),bild=a=>/\.(png|jpe?g|webp)$/i.test(a.name),ton=a=>/\.wav$/i.test(a.name);
const bilder=t.anhaenge.filter(bild),rest=t.anhaenge.filter(a=>!bild(a));
return'<section class="karte"><h3>Anhänge</h3>'+(bilder.length?'<div class="bilder">'+bilder.map(a=>'<button data-bild="'+esc(u(a))+'&ansehen=1" aria-label="'+esc(a.name)+' groß ansehen"><img src="'+esc(u(a))+'&ansehen=1" alt="" loading="lazy"></button>').join("")+'</div>':"")+
rest.map(a=>'<div class="datei"><span>'+esc(a.name)+' <span class="dim klein">'+groesse(a.groesse)+'</span></span>'+(ton(a)?"":'<a target="_blank" href="'+esc(u(a))+'&ansehen=1">Ansehen</a>')+'<a href="'+esc(u(a))+'">Herunterladen</a>'+(ton(a)?'<audio controls preload="none" src="'+esc(u(a))+'&ansehen=1"></audio>':"")+'</div>').join("")+'</section>';}

async function zeigen(nr){
const t=await api("/tickets/"+nr);if(aktiv!==nr)return;
const d=angaben(t.daten);if(t.hilfe_id)d.push(["Zu Hilfe-Punkt",esc(t.hilfe_id)]);
$("#detail").innerHTML='<article class="ticket"><header><a class="knopf zurueck" href="#tickets">Zur Liste</a><h2>'+esc(t.titel)+'</h2><p class="unter">'+standHtml(t.status)+'<span>#'+t.nr+'</span><span>'+esc(art(t.art)[0])+'</span><span>'+zeit(t.erstellt)+'</span>'+(t.app_version?'<span>LeitWerk '+esc(t.app_version)+'</span>':'')+(t.funkgruppe?'<span>'+esc(t.funkgruppe)+'</span>':'')+(t.kontakt?'<span>'+esc(t.kontakt)+'</span>':'')+'</p></header>'+
'<div class="inhalt">'+(t.text?'<section class="karte"><h3>Beschreibung</h3><p class="text">'+esc(t.text)+'</p></section>':'')+anhaengeHtml(t)+
(d.length?'<section class="karte"><h3>Angaben</h3><dl>'+d.map(([k,v])=>'<div><dt>'+esc(k)+'</dt><dd>'+v+'</dd></div>').join("")+'</dl></section>':'')+
(t.import_csv?'<section class="karte"><h3>Importdaten für LeitWerk</h3><pre>'+esc(t.import_csv)+'</pre><p style="margin-top:12px"><button class="knopf" id="csv1">Als CSV herunterladen</button></p></section>':'')+'</div>'+
'<form class="karte antworten" id="antworten"><fieldset><legend>Stand</legend><div class="staende">'+Object.entries(STAND).map(([k,v])=>'<label><input type="radio" name="status" value="'+k+'"'+(k===t.status?' checked':'')+'><span class="st st-'+k+'">'+v+'</span></label>').join("")+'</div></fieldset>'+
'<div id="vFeld"><label for="dVersion">Eingebaut in Version</label><input id="dVersion" maxlength="30" placeholder="1.0.5" value="'+esc(t.version)+'"></div>'+
'<div><label for="dAntwort">Antwort</label><textarea id="dAntwort" rows="6" maxlength="2000" placeholder="Sieht der Absender unter „Meine Tickets“">'+esc(t.antwort)+'</textarea></div>'+
'<button class="knopf knopf--haupt">Speichern</button><button type="button" class="knopf knopf--rot" id="dLoeschen">Ticket löschen</button></form><button class="knopf knopf--haupt sprung" id="sprung">Antworten</button></article>';
ungespeichert=false;$("#detail").scrollTop=0;
const f=$("#antworten"),version=()=>{$("#vFeld").hidden=f.elements.status.value!=="eingebaut"&&!$("#dVersion").value;};version();
f.oninput=()=>{ungespeichert=true;};f.onchange=version;
f.onsubmit=mitHinweis(async e=>{e.preventDefault();const k=e.submitter;k.disabled=true;
try{await api("/tickets/"+nr,"PATCH",{status:f.elements.status.value,version:$("#dVersion").value,antwort:$("#dAntwort").value});ungespeichert=false;hinweis("Ticket #"+nr+" gespeichert");$(".unter .st").outerHTML=standHtml(f.elements.status.value);await laden();}finally{k.disabled=false;}});
if($("#csv1"))$("#csv1").onclick=()=>dateiSpeichern("ticket-"+nr+".csv",t.import_csv);
$("#sprung").onclick=()=>{f.scrollIntoView({behavior:"smooth"});$("#dAntwort").focus({preventScroll:true});};
new IntersectionObserver(([x])=>{if($("#sprung"))$("#sprung").hidden=x.isIntersecting;}).observe(f);
$("#dLoeschen").onclick=mitHinweis(async()=>{if(!(await nachfragen("Ticket #"+nr+" löschen?","Ticket, Anhänge und Antwort werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.","Löschen")))return;await api("/tickets/"+nr,"DELETE");ungespeichert=false;location.hash="tickets";await laden();hinweis("Ticket #"+nr+" gelöscht");});}

$("#detail").addEventListener("click",e=>{const b=e.target.closest("[data-bild]");if(!b)return;$("#bildFenster img").src=b.dataset.bild;$("#bildFenster").showModal();});
$("#bildFenster").onclick=()=>$("#bildFenster").close();
$("#liste").onclick=e=>{const z=e.target.closest(".zeile");if(z)location.hash="tickets/"+z.dataset.nr;};
$("#gruppen").onclick=e=>{const b=e.target.closest("[data-g]");if(b){gruppe=b.dataset.g;listeZeigen();$('[data-g="'+gruppe+'"]').focus();}};
$("#suche").oninput=listeZeigen;$("#fArt").onchange=listeZeigen;
$("#fArt").innerHTML='<option value="">Alle Arten</option>'+Object.entries(ART).filter(([k])=>k!=="frage").map(([k,[w]])=>'<option value="'+k+'">'+w+'</option>').join("");
$("#csvAlle").onclick=mitHinweis(async()=>{const teile={};for(const t of sichtbar){const x=await api("/tickets/"+t.nr);if(!x.import_csv)continue;const [kopf,...rest]=x.import_csv.split("\n");(teile[kopf]??=[]).push(...rest.filter(Boolean));}
const k=Object.keys(teile);if(!k.length)return hinweis("In dieser Liste gibt es keine Importdaten.");k.forEach((kopf,i)=>dateiSpeichern("tickets-import-"+(i+1)+".csv",[kopf,...teile[kopf]].join("\n")));hinweis(k.length===1?"1 Datei heruntergeladen":k.length+" Dateien heruntergeladen");});

// ---- Fragen von der Website ----
let fragen=[],fAktiv=null;
const frageStand=t=>t.status==="erledigt"?"Beantwortet":t.status==="abgelehnt"?"Abgelehnt":"Offen";
async function fZahl(){try{$("#fZahl").textContent=(await api("/fragen/anzahl")).offen||"";}catch{}}
async function fragenLaden(){fragen=await api("/tickets?art=frage");fragenListe();fZahl();}
function fragenListe(){const l=$("#fAlle").checked?fragen:fragen.filter(t=>!FERTIG.includes(t.status));
$("#fListe").innerHTML=l.map(t=>zeileHtml(t,t.nr===fAktiv,frageStand(t))).join("")||'<p class="leer">Keine offenen Fragen.</p>';}
async function frageZeigen(nr){const t=await api("/tickets/"+nr);if(fAktiv!==nr)return;
$("#fDetail").innerHTML='<article class="ticket"><header><a class="knopf zurueck" href="#fragen">Zur Liste</a><h2>Frage #'+t.nr+'</h2><p class="unter">'+standHtml(t.status,frageStand(t))+'<span>'+zeit(t.erstellt)+'</span></p></header>'+
'<div class="inhalt"><section class="karte"><h3>Frage</h3><p class="text">'+esc(t.text)+'</p></section><section class="karte"><h3>Antwort an</h3><p style="overflow-wrap:anywhere">'+(t.kontakt?esc(t.kontakt):'<span class="dim">Die E-Mail-Adresse wurde bereits gelöscht.</span>')+'</p></section></div>'+
'<div class="karte antworten"><div><label for="fAntwort">Deine Antwort</label><textarea id="fAntwort" rows="9" maxlength="2000">'+esc(t.antwort)+'</textarea></div>'+
'<button class="knopf knopf--haupt" id="fMail"'+(t.kontakt?'':' disabled')+'>Im Mail-Programm antworten</button><button class="knopf" id="fFertig">Als beantwortet markieren</button><p class="dim klein">Die Mail öffnet sich fertig ausgefüllt. Markiere die Frage nach dem Senden als beantwortet, 30 Tage später wird die Adresse gelöscht.</p>'+
'<div class="knoepfe"><button class="knopf knopf--rot" id="fAbl">Ablehnen</button><button class="knopf knopf--rot" id="fLoeschen">Löschen</button></div></div></article>';
ungespeichert=false;$("#fAntwort").oninput=()=>{ungespeichert=true;};
const speichern=async status=>{await api("/tickets/"+nr,"PATCH",{...(status?{status}:{}),antwort:$("#fAntwort").value});ungespeichert=false;};
$("#fMail").onclick=mitHinweis(async()=>{await speichern();const zitat=String(t.text||"").split("\n").map(z=>"> "+z).join("\n");
const body=$("#fAntwort").value+"\n\n—\nDeine Frage vom "+new Date(t.erstellt).toLocaleDateString("de-AT")+":\n"+zitat;
location.href="mailto:"+encodeURIComponent(t.kontakt)+"?subject="+encodeURIComponent("Deine Frage zu LeitWerk (#"+t.nr+")")+"&body="+encodeURIComponent(body);});
const setzen=(s,w)=>mitHinweis(async()=>{await speichern(s);hinweis(w);await fragenLaden();await frageZeigen(nr);});
$("#fFertig").onclick=setzen("erledigt","Als beantwortet markiert");$("#fAbl").onclick=setzen("abgelehnt","Frage abgelehnt");
$("#fLoeschen").onclick=mitHinweis(async()=>{if(!(await nachfragen("Frage #"+nr+" löschen?","Die Frage und die E-Mail-Adresse werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.","Löschen")))return;await api("/tickets/"+nr,"DELETE");ungespeichert=false;location.hash="fragen";await fragenLaden();hinweis("Frage #"+nr+" gelöscht");});}
$("#fListe").onclick=e=>{const z=e.target.closest(".zeile");if(z)location.hash="fragen/"+z.dataset.nr;};
$("#fAlle").onchange=fragenListe;

// ---- Listen, die alle in LeitWerk sehen: Hilfe und Fortschritt ----
const wahl=(liste,wert)=>liste.map(([k,w])=>'<option value="'+k+'"'+(k===wert?' selected':'')+'>'+w+'</option>').join("");
function punkteListe({wurzel,pfad,neu,mitte}){
let l=[];const W=$(wurzel),box=$(".punkte",W),stand=$(".geaendert",W);
const geaendert=j=>{ungespeichert=j;stand.textContent=j?"Noch nicht gespeichert":"";};
const malen=()=>{box.innerHTML=l.map((p,i)=>'<div class="punkt'+(p.aktiv?'':' aus')+'" data-i="'+i+'"><label class="schalter"><input type="checkbox" data-f="aktiv"'+(p.aktiv?' checked':'')+'>Sichtbar</label><div class="texte"><input data-f="titel" aria-label="Titel" placeholder="Titel" maxlength="200" value="'+esc(p.titel)+'"><textarea data-f="text" aria-label="Text" placeholder="Beschreibung" rows="3" maxlength="2000">'+esc(p.text)+'</textarea></div><div class="art">'+mitte(p)+'</div><div class="ordnen"><button class="knopf rund" data-hoch aria-label="Nach oben"'+(i?'':' disabled')+'>'+Z('<path d="M12 19V5M6 11l6-6 6 6"/>')+'</button><button class="knopf rund" data-runter aria-label="Nach unten"'+(i<l.length-1?'':' disabled')+'>'+Z('<path d="M12 5v14M6 13l6 6 6-6"/>')+'</button><button class="knopf knopf--rot rund" data-weg aria-label="Entfernen">'+Z('<path d="M6 6l12 12M18 6 6 18"/>')+'</button></div></div>').join("")||'<p class="leer">Noch kein Punkt.</p>';};
box.oninput=e=>{const z=e.target.closest(".punkt"),f=e.target.dataset.f;if(!z||!f)return;const p=l[Number(z.dataset.i)];p[f]=f==="aktiv"?e.target.checked:f==="prozent"?Number(e.target.value):e.target.value;
if(f==="prozent")$(".pz",z).textContent=p.prozent+" % fertig";if(f==="aktiv")z.classList.toggle("aus",!p.aktiv);geaendert(true);};
box.onclick=e=>{const b=e.target.closest("button");if(!b)return;const i=Number(b.closest(".punkt").dataset.i);
if("weg" in b.dataset)l.splice(i,1);else{const n=i+("hoch" in b.dataset?-1:1);l.splice(n,0,l.splice(i,1)[0]);}malen();geaendert(true);};
$(".neu",W).onclick=()=>{l.push(neu());malen();geaendert(true);$(".punkt:last-child input[data-f=titel]",box).focus();};
$(".speichern",W).onclick=mitHinweis(async()=>{if(l.some(p=>!p.titel.trim()))throw new Error("Ein Punkt hat keinen Titel. Ergänze ihn oder entferne den Punkt.");l=(await api(pfad,"PUT",l)).punkte??l;malen();geaendert(false);hinweis("Gespeichert, gilt ab sofort für alle");});
return async()=>{l=await api(pfad);malen();geaendert(false);};}
const HILFE_ARTEN=["fahrzeug","dienststelle","poi","krankenhaus","vorschlag"].map(a=>[a,ART[a][0]]);
const hilfeLaden=punkteListe({wurzel:"#hilfe",pfad:"/hilfe",neu:()=>({id:"p"+Date.now(),titel:"",text:"",art:"fahrzeug",aktiv:true}),mitte:p=>'<select data-f="art" aria-label="Art">'+wahl(HILFE_ARTEN,p.art)+'</select>'});
const fortschrittLaden=punkteListe({wurzel:"#fortschritt",pfad:"/fortschritt",neu:()=>({id:"f"+Date.now(),titel:"",text:"",stand:"geplant",prozent:0,aktiv:true}),mitte:p=>'<select data-f="stand" aria-label="Stand">'+wahl([["arbeit","In Arbeit"],["geplant","Geplant"],["fertig","Fertig"]],p.stand)+'</select><input type="range" min="0" max="100" step="5" data-f="prozent" aria-label="Fortschritt in Prozent" value="'+(p.prozent||0)+'"><span class="pz dim klein">'+(p.prozent||0)+' % fertig</span>'});

// ---- Statistik ----
const zahl=n=>Number(n||0).toLocaleString("de-AT"),std=m=>(Math.round((m||0)/6)/10).toLocaleString("de-AT");
const tabelle=(kopf,zeilen)=>'<div class="tabelle"><table><tr>'+kopf.map(k=>'<th>'+k+'</th>').join("")+'</tr>'+zeilen.map(z=>'<tr>'+z.map(x=>'<td>'+esc(x)+'</td>').join("")+'</tr>').join("")+'</table></div>';
const tagWort=t=>{const d=new Date(t+"T12:00:00");return isNaN(d)?t:d.toLocaleDateString("de-AT",{day:"numeric",month:"short"});};
function tageDiagramm(titel,tage,wert,wort){const m=Math.max(...tage.map(wert),0);
return'<section class="karte"><h3>'+titel+'</h3>'+(m?'<div class="diagramm">'+tage.map(t=>{const w=tagWort(t.tag)+": "+wort(wert(t));return'<div tabindex="0" aria-label="'+esc(w)+'"><i style="height:'+(wert(t)/m*100)+'%"></i><span>'+esc(w)+'</span></div>';}).join("")+'</div><div class="achse"><span>'+esc(tagWort(tage[0].tag))+'</span><span>höchster Tag: '+wort(m)+'</span><span>'+esc(tagWort(tage.at(-1).tag))+'</span></div>':'<p class="leer">Noch keine Daten.</p>')+'</section>';}
function balken(titel,liste){const m=Math.max(...liste.map(x=>x[1]),1);return'<section class="karte"><h3>'+titel+'</h3>'+(liste.map(([w,n])=>'<div class="balken"><span>'+esc(w)+'</span><i style="width:'+(n/m*100)+'%"></i><span>'+zahl(n)+'</span></div>').join("")||'<p class="leer">Noch keine Daten.</p>')+'</section>';}
// Tage ohne Spiel fehlen in den Daten: mit 0 ergänzen, damit die Zeitachse stimmt
function alleTage(l){const m=new Map(l.map(t=>[t.tag,t])),r=[];if(!l.length||!/^\d{4}-\d\d-\d\d$/.test(l[0].tag))return l;const s=[...m.keys()].sort();for(let d=new Date(s[0]+"T12:00:00Z"),i=0;i<62;i++){const k=d.toISOString().slice(0,10);r.push(m.get(k)||{tag:k,spieler:0,ges:0});if(k>=s.at(-1))break;d.setUTCDate(d.getUTCDate()+1);}return r;}
async function statistikLaden(){const a=await api("/statistik"),l=a.letzte30,tage=alleTage(a.tage);
$("#stInhalt").innerHTML='<div class="kacheln">'+[["Spieler",l.spieler],["davon als Pilot",l.pilot],["Gastgeber",l.host],["Gäste",l.gast],["allein",l.solo]].map(([w,n])=>'<div class="karte"><b>'+zahl(n)+'</b><span class="dim">'+w+'</span></div>').join("")+'</div>'+
'<div class="zwei">'+tageDiagramm("Spieler je Tag",tage,t=>t.spieler||0,n=>zahl(n)+" Spieler")+tageDiagramm("Gespielte Stunden je Tag",tage,t=>t.ges||0,n=>std(n)+" Stunden")+'</div>'+
'<div class="zwei">'+balken("Spieler je Version",a.versionen.map(v=>[v.wert,v.spieler]))+balken("Spieler je System",a.systeme.map(v=>[{win:"Windows",mac:"Mac",linux:"Linux"}[v.wert]||v.wert,v.spieler]))+'</div>'+
'<section class="karte" style="margin-bottom:12px"><h3>Je Monat</h3>'+tabelle(["Monat","Spieler","Stunden","disponiert","Pilot","geflogen","Notfälle","KT","SEK","Anrufe","Pilot-Einsätze"],a.monate.map(m=>[m.monat,zahl(m.spieler),std(m.ges),std(m.dispo),std(m.pilot),std(m.flug),zahl(m.nf),zahl(m.kt),zahl(m.sek),zahl(m.anrufe),zahl((m.p_eins||0)+(m.p_ueb||0))]))+'</section>'+
'<section class="karte"><details><summary>Alle Zahlen der letzten 30 Tage</summary>'+tabelle(["Tag","Spieler","Stunden","disponiert","Pilot","Notfälle","KT","SEK"],a.tage.map(t=>[tagWort(t.tag),zahl(t.spieler),std(t.ges),std(t.dispo),std(t.pilot),zahl(t.nf),zahl(t.kt),zahl(t.sek)]))+
tabelle(["Version","Spieler","Stunden"],a.versionen.map(v=>[v.wert,zahl(v.spieler),std(v.ges)]))+tabelle(["System","Spieler","Stunden"],a.systeme.map(v=>[{win:"Windows",mac:"Mac",linux:"Linux"}[v.wert]||v.wert,zahl(v.spieler),std(v.ges)]))+tabelle(["Kanal","Spieler"],a.kanaele.map(v=>[v.wert==="voll"?"Vollversion":"Beta",zahl(v.spieler)]))+'</details></section><p class="dim klein" style="margin-top:16px">'+esc(a.hinweis)+'</p>';}

// ---- Wege: Die Adresse merkt sich Reiter und Ticket (#tickets/12), damit „Zurück“ funktioniert ----
const TEILE={tickets:laden,fragen:fragenLaden,hilfe:hilfeLaden,fortschritt:fortschrittLaden,statistik:statistikLaden};
let hier=null,letzte="";
const wechseln=mitHinweis(async()=>{
if(location.hash===letzte&&hier)return;
if(ungespeichert){const ziel=location.hash;history.replaceState(null,"",letzte||"#tickets");
if(!(await nachfragen("Änderungen verwerfen?","Du hast etwas geändert und noch nicht gespeichert.","Verwerfen")))return;
ungespeichert=false;history.replaceState(null,"",ziel);}
letzte=location.hash;
const [roh,nr]=location.hash.slice(1).split("/"),teil=Object.hasOwn(TEILE,roh)?roh:"tickets",n=/^\d+$/.test(nr||"")?Number(nr):null;
$$(".tab").forEach(b=>{const an=b.dataset.tab===teil;b.classList.toggle("an",an);an?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current");});
Object.keys(TEILE).forEach(k=>$("#"+k).hidden=k!==teil);
const neuHier=hier!==teil;hier=teil;if(neuHier)scrollTo(0,0);
if(teil==="tickets"){aktiv=n;$("#tickets").classList.toggle("offen",!!n);if(!n)$("#detail").innerHTML='<p class="leer">Wähle links ein Ticket aus.</p>';}
if(teil==="fragen"){fAktiv=n;$("#fragen").classList.toggle("offen",!!n);if(!n)$("#fDetail").innerHTML='<p class="leer">Wähle links eine Frage aus. Sie kommen vom Formular „Frag uns“ auf der Website.</p>';}
if(n&&innerWidth<=800)scrollTo(0,0);
await Promise.all([neuHier?TEILE[teil]():teil==="tickets"?listeZeigen():teil==="fragen"?fragenListe():null,n&&teil==="tickets"?zeigen(n):n&&teil==="fragen"?frageZeigen(n):null]);});
$$(".tab").forEach(b=>b.onclick=()=>{location.hash=b.dataset.tab;});
addEventListener("hashchange",wechseln);addEventListener("beforeunload",e=>{if(ungespeichert)e.preventDefault();});
wechseln().then(()=>{if(hier!=="tickets")laden().catch(()=>{});});fZahl();setInterval(fZahl,120000);
`;

export const SEITE = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>LeitWerk Tickets</title><link rel="icon" href="/favicon.svg"><style>${STIL}</style></head><body>
<header class="kopf"><h1>LeitWerk <span>Tickets</span></h1><nav class="reiter" aria-label="Bereiche">
<button class="tab" data-tab="tickets">Tickets<span class="zahl" id="tZahl" title="Neu eingegangen"></span></button>
<button class="tab" data-tab="fragen">Fragen<span class="zahl" id="fZahl" title="Offen"></span></button>
<button class="tab" data-tab="hilfe">Hilfe gebraucht</button><button class="tab" data-tab="fortschritt">Fortschritt</button><button class="tab" data-tab="statistik">Statistik</button></nav></header>
<main>
<section id="tickets" class="geteilt" hidden><div class="links"><div class="filter"><input id="suche" type="search" placeholder="Suchen nach Titel, Nummer oder Name" aria-label="Tickets durchsuchen"><div class="gruppen" id="gruppen"></div><select id="fArt" aria-label="Art"></select></div>
<div class="liste" id="liste"><p class="leer">Lädt …</p></div><div class="filter" style="border-top:1px solid var(--kante);border-bottom:0"><button class="knopf" id="csvAlle">Importdaten der Liste herunterladen</button></div></div><div class="rechts" id="detail"></div></section>
<section id="fragen" class="geteilt" hidden><div class="links"><div class="filter"><label><input type="checkbox" id="fAlle"> Auch beantwortete zeigen</label></div><div class="liste" id="fListe"><p class="leer">Lädt …</p></div></div><div class="rechts" id="fDetail"></div></section>
<section id="hilfe" class="breit" hidden><h2>„Deine Hilfe wird gebraucht“</h2><p class="dim">Diese Punkte sehen alle auf der Startseite von LeitWerk.</p><div class="punkte"></div><div class="leiste"><button class="knopf knopf--haupt speichern">Speichern</button><button class="knopf neu">Punkt hinzufügen</button><span class="geaendert dim"></span></div></section>
<section id="fortschritt" class="breit" hidden><h2>Entwicklungsfortschritt</h2><p class="dim">Diese Liste sehen alle in LeitWerk. Änderungen gelten nach dem Speichern sofort.</p><div class="punkte"></div><div class="leiste"><button class="knopf knopf--haupt speichern">Speichern</button><button class="knopf neu">Punkt hinzufügen</button><span class="geaendert dim"></span></div></section>
<section id="statistik" class="breit" hidden><h2>Statistik der letzten 30 Tage</h2><p class="dim">Anonym aus LeitWerk, jeder kann es dort abschalten.</p><div id="stInhalt"><p class="leer">Lädt …</p></div></section>
</main>
<dialog id="frageFenster" aria-labelledby="ffTitel"><h2 id="ffTitel"></h2><p></p><form method="dialog" class="knoepfe"><button class="knopf" value="nein" autofocus>Abbrechen</button><button class="knopf knopf--rot" value="ja"></button></form></dialog>
<dialog id="bildFenster" class="gross" aria-label="Bild"><img alt="Anhang in voller Größe"><button class="knopf">Schließen</button></dialog>
<div id="hinweis" class="hinweis" role="status" hidden></div>
<script>${SKRIPT}</script></body></html>`;
