/**
 * Was will die Leitstelle mit diesem Funkspruch? – zuerst die Absicht, dann die Antwort (aus dem Spielzustand).
 *
 * Die Besatzung antwortet nur auf das, was sie wirklich verstanden hat:
 * - eine Frage → genau die Antwort darauf (kein Aufsagen der ganzen Lage)
 * - eine Information („das NEF ist alarmiert“) → „verstanden“ (und richtet sich danach)
 * - ein Auftrag (Storno, Lagemeldung, Einsatz) → ausführen und quittieren
 * - nicht verständlich → „bitte wiederholen“
 *
 * Reine Funktionen ohne Spielzustand – getestet in tools/tests (funkAbsichtTest).
 */

export type FrageThema = "status" | "eintreffen" | "werte" | "patient" | "verdacht" | "ziel" | "naMit" | "bedarf" | "grund" | "funkcheck" | "landeplatz" | "standort" | "frei" | "imKh" | "sonst";
export type InfoThema = "naKommt" | "kraefteKommen" | "partner" | "zusatz" | "ziel" | "warten" | "dritteStorno" | "keinNa" | "sonst";

export type Absicht =
  | { art: "ende" }
  | { art: "quittung" }
  | { art: "storno" }
  | { art: "lageAnfordern" }
  | { art: "einsatz" }
  /** Einsatz an ein anderes Fahrzeug, dieses bekommt gleich einen neuen (Paul 15.11.: „Storno für euch, für euch geht's weiter Richtung …“) */
  | { art: "abziehen" }
  /** freies Fahrzeug: am aktuellen Standort warten (höchstens 10 Minuten) */
  | { art: "halten" }
  /** Standort wechseln (Gebietsabdeckung): auf eine andere Dienststelle bzw. an einen Ort */
  | { art: "verlegen" }
  /** zurück zur eigenen Dienststelle */
  | { art: "heim" }
  | { art: "frage"; thema: FrageThema }
  | { art: "info"; thema: InfoThema; wer?: string }
  | { art: "unklar"; grund: string };

/** Fahrzeuge, die im Spruch als Dritte vorkommen können (nicht der Angesprochene) */
const DRITTE =
  /\b(nef|notarzt(?:wagen|einsatzfahrzeug)?|na\b|nah\b|naw\b|hubschrauber|christoph\w*(?:\s?horus)?|c\s?\d{1,2}\b|ith\b|rtw(?:-c)?\b|ktw\b|bel\b|einsatzleit\w*|feuerwehr|polizei|bergrettung|wasserrettung|bit\b|\d{2,3}\s?\/\s?\d{1,3}\b)/i;
/** Frage: ein Teilsatz beginnt mit einem Fragewort bzw. mit dem Zeitwort („habt ihr …“, „ist der …“) */
const FRAGEWORT = /(^|[,;.]\s*|\b(und|oder|frage|bitte)\s+)(wie|was|wo|wohin|woher|wann|welche[rsmn]?|wieviel\w*|wie ?viele|warum|wieso|gibt es|habt ihr|hast du|seid ihr|bist du|braucht ihr|brauchts|benötigt ihr|könnt ihr|kannst du|ist der|ist die|ist das|fährt der|fährt die|fahrt ihr|kommt der|kommt die|wird der|wird die|wird das|werdet ihr|soll der|sollen wir|könnt ihr|kann der|muss der|geht der|wer)\b/i;
const QUITTUNG = /^(hier leo,?\s*)?(verstanden|danke|passt|ok(ay)?|alles klar|gut|jawohl|roger|in ordnung|so verstanden|ist gut)\W*(kommen)?\W*$/i;
/** Wörter einer reinen Bestätigung („Ja, LEO verstanden“, „LEO hat verstanden, danke“, „verstanden, LEO Ende“) */
const QUITT_WORT = /\b(verstanden|danke|passt|ok(ay)?|alles klar|jawohl|roger|in ordnung|ist gut|gut|alles)\b/i;
const QUITT_FUELL = /\b(ja|jo|hier|leo|von|so|hat|haben|habe|wir|ich|auch|soweit|verstanden|danke|dir|euch|schön|sehr|passt|ok|okay|alles|klar|jawohl|roger|in|ordnung|ist|gut|ende|kommen|over|gerne)\b/gi;
/** reine Bestätigung der Leitstelle: nur Füllwörter und mindestens ein Bestätigungswort */
export function istQuittung(t: string): boolean {
  if (!QUITT_WORT.test(t) || /\?/.test(t)) return false;
  return !t.replace(QUITT_FUELL, "").replace(/[\W_]/g, "");
}

/** Rufnamen und „Hier LEO“ vom Anfang entfernen: „56/006 von LEO, …“, „Hier LEO, …“ */
export function ohneKopf(t: string): string {
  return t
    .replace(/^\s*(hier\s+leo|leo\s+hört)[,.:]?\s*/i, "")
    .replace(/^\s*[^,]{1,40}?\s+von\s+leo[,.:]?\s*/i, "")
    .replace(/^\s*(frage|an|für)\b[,:]?\s*/i, "")
    .replace(/[,.\s]*\b(kommen|over)\W*$/i, "")
    .trim();
}

/** Rufname am Anfang („rtw st. valentin“ = „rtw sankt valentin“) */
function namensMuster(name: string): RegExp {
  const m = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\b(?:sankt|st)\b(?:\\\.)?\s*/g, "(?:sankt|st\\.?)\\s*").replace(/\s+/g, "\\s*");
  return new RegExp(`^${m}(?![\\p{L}\\d])`, "u");
}

/**
 * Der angesprochene Rufname am Anfang ist die Anrede, nicht ein anderes Fahrzeug: „RTW Langenlois, Storno, rückt ein“ gilt dem
 * RTW Langenlois genauso wie „60/001, Storno, rückt ein“. Auch mit der Nummer davor.
 */
function ohneEigenenNamen(inhalt: string, namen: string[]): string {
  const lang = [...namen].sort((a, b) => b.length - a.length);
  let t = inhalt;
  for (let i = 0; i < 3; i++) {
    let laenge = 0;
    for (const n of lang) laenge ||= t.match(namensMuster(n))?.[0].length ?? 0;
    if (!laenge) break;
    const rest = t.slice(laenge).replace(/^[\s,.;:!?-]+/, "").replace(/^hier leo\b[\s,.;:!?-]*/, "");
    if (!rest) break;
    t = rest;
  }
  return t;
}

/** Sätze, die die Spracherkennung bei Stille oder Rauschen erfindet (aus Untertiteln gelernt) */
const HALLUZINATION = /untertitel|amara|zuschauen|abonnier|copyright|vielen dank für ihre aufmerksamkeit|bis zum nächsten mal|♪|\[musik\]|\*musik\*/i;

/** Wörter, die im Rettungsdienst-Funk vorkommen – fehlen sie ganz, ist der Spruch vermutlich falsch erkannt */
const FUNKWORT =
  /\b(leo|kommen|ende|verstanden|patient\w*|einsatz\w*|lage\w*|storno|notarzt\w*|nef|rtw|nah|krankenhaus|kh|klinik|schockraum|notaufnahme|transport\w*|status|eintreff\w*|minute\w*|unterwegs|alarmiert|alarm|vor ort|wache|frei|fahrt|fahrzeug\w*|feuerwehr|polizei|rendezvous|treffpunkt|ziel\w*|nachforder\w*|bitte|danke|ja|nein|wo|wie|was|wann|hubschrauber|christophorus|werte|standort|navi|dienststelle|gebietsabdeckung|heimatdienststelle|sättigung|blutdruck|puls|zustand|verdacht|wiederhol\w*|warten|wartet|rückt|ein|aus|ort|adresse|stock|stiege|tür|landeplatz|lande\w*|übernehm\w*|übergabe|sichtung|rot|gelb|grün|reanimation|kind|mann|frau|jahre|alt|wach|atmung|bewusst\w*|okay|ok|unterstützung|kräfte|hilfe|braucht|benötigt|ihr|euch|seid|fährt|code|schlüssel|uk|lk|bringt|nehmt|gebucht|reserviert|angemeldet|storniert|einrücken|anrufer\w*|türcode|hund|aufzug|lift|zufahrt|eingang|bergrettung)\b/i;

/**
 * Absicht eines Funkspruchs der Leitstelle an ein Fahrzeug.
 * sicherheit = Sicherheit der Spracherkennung (0–1, getippt = 1); angesprochen = Rufnamen des Fahrzeugs (zum Erkennen von Dritten).
 */
export function absichtErkennen(text: string, opt: { sicherheit?: number; angesprochen?: string[] } = {}): Absicht {
  const roh = text.replace(/\s+/g, " ").trim();
  const t = roh.toLowerCase();
  if (!t) return { art: "unklar", grund: "leer" };
  if (/\bende\W*$/.test(t) && t.length < 40) return { art: "ende" };
  if (QUITTUNG.test(t) || istQuittung(t)) return { art: "quittung" };
  // „verstanden, warten ab“ / „verstanden, wartet“: Bestätigung einer Meldung der Besatzung, keine neue Information
  if (/^(ja,?\s*)?(hier\s+)?(leo,?\s*)?(hat\s+)?verstanden\b/.test(t) && !/\?/.test(t) && t.replace(/^.*?verstanden\W*/, "").replace(/\b(kommen|ende)\W*$/, "").trim().split(/\s+/).filter(Boolean).length <= 2 && !DRITTE.test(t) && !/storno|storniert/.test(t))
    return { art: "quittung" };
  const angesprochen = (opt.angesprochen ?? []).map((x) => x.toLowerCase()).filter(Boolean);
  const inhalt = ohneEigenenNamen(ohneKopf(roh).toLowerCase(), angesprochen);
  const sicher = opt.sicherheit ?? 1;
  // nur „Hier LEO, kommen“ (LEO meldet sich auf einen Anruf): das Fahrzeug spricht weiter
  if (!inhalt.replace(/\W/g, "")) return { art: "quittung" };
  // typische Erfindungen der Spracherkennung bei Rauschen oder Stille
  if (HALLUZINATION.test(inhalt)) return { art: "unklar", grund: "Rauschen erkannt" };
  // sehr unsichere Erkennung oder kein einziges Wort aus dem Funk: nicht raten
  if (sicher < 0.35) return { art: "unklar", grund: `Erkennung unsicher (${Math.round(sicher * 100)} %)` };
  if (!FUNKWORT.test(inhalt) && ohneKopf(roh).split(/\s+/).length <= 4) return { art: "unklar", grund: "kein Funkwort" };

  // Dritte im Spruch (anderes Fahrzeug als das angesprochene): z. B. „das NEF Tulln ist alarmiert“ oder „Storno für das NEF“
  const m = inhalt.match(DRITTE);
  const eigen = (teil: string, ab: string) => angesprochen.some((a) => teil.replace(/\s/g, "").includes(a.replace(/\s/g, "")) || (/^(rtw|ktw|naw|nef|acn)\s/.test(a) && namensMuster(a).test(ab)));
  const dritter = m && !eigen(m[0], inhalt.slice(m.index)) ? m[0] : undefined;
  const frage = /\?/.test(roh) || FRAGEWORT.test(inhalt);

  // Standort (Paul 15.11.2026): fragen, halten, verlegen, zurück – und Abziehen („Storno für euch, für euch geht's weiter …“)
  const GEHT = /\bgeht(?:'?s| es)\b/;
  if (/\bnavi\s?neu\s?(starten|start)|\bnavi neustart\w*|\banderen einsatz\b|\bneuen einsatz geschickt\b|\beuren einsatz übernimmt\b|\bübernimmt euren einsatz\b|\bwoanders hin\b|\bziehen? euch ab\b|\bwerdet abgezogen\b|\bseid abgezogen\b/.test(inhalt) || (GEHT.test(inhalt) && /\b(für euch|ihr)\b/.test(inhalt) && /\bgeht(?:'?s| es) (bitte )?(weiter|woanders)\b/.test(inhalt) && !/\b(krankenhaus|kh|klinik\w*|spital)\b/.test(inhalt)))
    return { art: "abziehen" };
  if (/\b(heimat ?dienststelle|heimatwache|eigenen? (dienststelle|wache)|zurück (zur|auf die|in die) (eigene |eure )?(dienststelle|wache)|wieder (zur|auf die|in die) (eigene |eure )?(dienststelle|wache))\b/.test(inhalt) && /\b(zurück\w*|wieder|wechseln|fahrt|fahren|einrücken|rückt)\b/.test(inhalt))
    return { art: "heim" };
  if (/\bstandort halten\b|\bstandort beibehalten\b|\bam (aktuellen|jetzigen|derzeitigen) standort (warten|bleiben|stehen|halten)\b|\b(bleibt|wartet|steht) (bitte )?(am|an eurem|auf eurem) (aktuellen |jetzigen )?standort\b/.test(inhalt)) return { art: "halten" };
  if (/\bverlag\w*\b|\bverleg\w*\b|\bgebietsabdeckung\b|\bstandort\b.{0,40}\b(wechseln|wechselt|nach|auf die|zur|zum)\b|\bin bereitschaft nach\b/.test(inhalt)) return { art: "verlegen" };
  if (/^standort\W*$/.test(inhalt) || /\bfrage,? standort\b|\bwo (ist|befindet sich) (gerade |denn |jetzt )?(euer|dein|ihr) (genauer |aktueller |jetziger |momentaner )?standort\b|\b(euer|eure) (genaue[rn]? |aktuelle[rn]? )?(standort|position)\b|\bwo (seid|befindet) (ihr|euch) (gerade|jetzt|momentan|genau)\b/.test(inhalt))
    return { art: "frage", thema: "standort" };

  // Storno: nur wenn es dem angesprochenen Fahrzeug gilt – „Storno für das NEF“ an den RTW ist eine Information
  const STORNO = /\b(storno|storniert|abbestellt|abbestell\w*|nicht mehr benötigt|nicht mehr erforderlich|abbrechen|brecht ab|einrücken|rückt ein|rücken ein)\b/;
  if (STORNO.test(inhalt)) {
    // Wem gilt der Storno? Steht vor dem Storno-Wort (im selben Satz) ein anderes Fahrzeug und dazwischen kein
    // „euch/ihr“, gilt er dem anderen („das NEF Krems ist, abbestellt, ihr fahrt weiter“). Gilt eines der Storno-Wörter
    // niemand anderem, ist es ein Storno für das angesprochene Fahrzeug.
    let fremd: string | undefined;
    let fuerUns = false;
    for (const satz of inhalt.split(/[.;!?]\s*/)) {
      const re = new RegExp(STORNO.source, "g");
      for (let m = re.exec(satz); m; m = re.exec(satz)) {
        const davor = satz.slice(0, m.index);
        const treffer = [...davor.matchAll(new RegExp(DRITTE.source, "gi"))].filter((d) => !eigen(d[0], satz.slice(d.index)));
        const letzter = treffer[treffer.length - 1];
        const zwischen = letzter ? davor.slice((letzter.index ?? 0) + letzter[0].length) : davor;
        if (letzter && !/\beuch\b|\beuren?\b|\bihr\b/.test(zwischen)) fremd ??= letzter[0];
        else fuerUns = true;
      }
    }
    if (!fuerUns && fremd) return { art: "info", thema: "dritteStorno", wer: fremd };
    if (!frage && fuerUns) return { art: "storno" };
  }
  if (/\blage\s?meldung\b|wie (ist|schaut|sieht) (eure|die|es mit der) lage|\blage\W*$|\blage\b.*\b(durchgeben|melden|bitte)\b|gebt? mir (eine|die) lage/.test(inhalt)) return { art: "lageAnfordern" };

  // Grund der Nachforderung (Ticket 27): „Was ist der Nachforderungsgrund?“, „Warum braucht ihr den Notarzt?“
  if (/nachforderungsgrund|\bgrund\b.{0,40}\b(nachforder\w*|anforder\w*|notarzt\w*|nef|rtw|alarmierung)|\b(warum|wieso|weshalb|wofür|wozu)\b.{0,40}\b(notarzt\w*|nef|rtw\w*|nachforder\w*|anforder\w*|braucht|benötigt)/.test(inhalt)) return { art: "frage", thema: "grund" };
  if (frage) {
    if (/sättigung|spo2|blutdruck|\brr\b|puls|herzfrequenz|blutzucker|\bbz\b|vitalwerte|vitalparameter|temperatur|fieber|\bgcs\b|atemfrequenz|\bwerte\b/.test(inhalt)) return { art: "frage", thema: "werte" };
    if (/(fährt|fahrt|kommt|geht).{0,25}(notarzt|nef|na\b).{0,15}mit|(notarzt|nef|na\b).{0,25}(mit|begleit)/.test(inhalt)) return { art: "frage", thema: "naMit" };
    if (/zielkrankenhaus|zielklinik|welche[sr]? (kh|krankenhaus|klinik)|wohin|wo fahrt ihr hin|ins welche/.test(inhalt)) return { art: "frage", thema: "ziel" };
    if (/verdacht|diagnose|was hat (er|sie|der patient|die patientin)/.test(inhalt)) return { art: "frage", thema: "verdacht" };
    if (/wann (seid|seit|werdet) ihr (wieder )?(frei|einsatzbereit|fertig)|wann (wieder )?einsatzbereit|wie lange (braucht ihr|dauert(?:'?s| es)) noch(?!.{0,30}\b(einsatzort|bo\b|vor ort|bei (ihm|ihr|dem patienten)|dort|da\b|ins?\b|zum\b|zur\b|nach\b|bis\b))/.test(inhalt)) return { art: "frage", thema: "frei" };
    if (/\bwann\b.{0,30}\bim (kh|krankenhaus|spital|klinikum|uk|lk)\b|eintreffen im (kh|krankenhaus|spital|klinikum)/.test(inhalt)) return { art: "frage", thema: "imKh" };
    if (/eintreff|wie lange|wann seid|wann seit|ankunft|fahrzeit|wie weit/.test(inhalt)) return { art: "frage", thema: "eintreffen" };
    if (/braucht ihr|benötigt ihr|nachforder|noch (was|etwas|kräfte|unterstützung)|weitere kräfte/.test(inhalt)) return { art: "frage", thema: "bedarf" };
    if (/status|wo seid|wo bist|position|seid ihr (schon )?(vor ort|da|frei)|was macht ihr/.test(inhalt)) return { art: "frage", thema: "status" };
    if (/patient|zustand|wie geht|reanim|wach|atmet|bewusst|verletzt|lage/.test(inhalt)) return { art: "frage", thema: "patient" };
    if (/funkcheck|wie hört ihr|wie hören sie|verständigung|hört ihr mich/.test(inhalt)) return { art: "frage", thema: "funkcheck" };
    if (/lande|landeplatz/.test(inhalt)) return { art: "frage", thema: "landeplatz" };
    return { art: "frage", thema: "sonst" };
  }
  if (/funkcheck|wie hört ihr|wie hören sie|verständigung/.test(inhalt)) return { art: "frage", thema: "funkcheck" };

  // Informationen
  // „kein Notarzt in Reichweite“: die Besatzung fährt nach kurzer Zeit ohne Notarzt
  if (/\bkein(en)?\s+(notarzt|na|nef|arzt|hubschrauber)\b.{0,30}\b(verfügbar|frei|in reichweite|erreichbar|vorhanden|da|mehr)\b|\b(notarzt|nef|na)\b.{0,20}\bnicht\s+(verfügbar|erreichbar|frei|möglich)\b|\bkeiner\s+(in reichweite|verfügbar|frei)\b|\b(nichts|keins|keines)\s+(frei|verfügbar|in reichweite)\b|\bkein(en)?\s+(rtw-?c|nef oder rtw-?c)\b|\bohne notarzt\b/.test(inhalt))
    return { art: "info", thema: "keinNa" };
  // „Notarztmittel ist der C9“, „Notarzt ist das NEF Tulln“ (Ticket 29): wer als Notarzt kommt
  if (dritter && /\bnotarzt\w*\s+(ist|wird|kommt)\b|\bna-?mittel\b/.test(inhalt)) return { art: "info", thema: "naKommt", wer: dritter };
  if (dritter && /\b(alarmiert|nachalarmiert|unterwegs|kommt|kommen zu euch|zu euch|geschickt|schicke|losgeschickt|eintreffzeit|eintreffen|ist auf dem weg|fliegt|startet)\b/.test(inhalt)) {
    const na = /\b(nef|notarzt|na\b|nah\b|naw\b|hubschrauber|christoph\w*|c\s?\d{1,2})\b/i.test(dritter);
    return { art: "info", thema: na ? "naKommt" : "kraefteKommen", wer: dritter };
  }
  if (/(feuerwehr|polizei|bergrettung|wasserrettung).*(vor ort|kommt|unterwegs|alarmiert|angefordert|verständigt)/.test(inhalt)) return { art: "info", thema: "partner" };
  if (/einsatz .*(code|adresse|einsatzort)|neuer einsatz|einsatzauftrag|übernehmt|übernehmen sie|folgeeinsatz|nächster einsatz|anschlusseinsatz/.test(inhalt)) return { art: "einsatz" };
  if (/\b(uk|lk|kh|krankenhaus|klinikum|klinik|spital)\b.{0,40}\b(gebucht|angemeldet|voranmeldet|vorangemeldet|reserviert)\b/.test(inhalt)) return { art: "info", thema: "ziel" };
  if (/zielkrankenhaus|zielklinik|(fahrt|fährt|kommt|geht|fliegt) ins|ins (uk|lk|kh|krankenhaus|klinikum|spital)|bringt (ihn|sie|den patienten)|nehmt|transport (ins|nach)/.test(inhalt)) return { art: "info", thema: "ziel" };
  if (/\b(wartet|warte|warten sie|bleibt (vor ort|dort)|bleiben sie)\b/.test(inhalt)) return { art: "info", thema: "warten" };
  if (/zusatzinfo|zur info|beachtet|achtung|hinweis|information|stock|stiege|türcode|\bcode\b|schlüssel|zufahrt|eingang|hund|aufzug|lift|\blaut (dem )?(anrufer\w*|angehörigen|polizei|feuerwehr|nachbar\w*)\b|folgeanruf|anrufer (meldet|sagt|hat)|\bpatient(in)? (ist )?jetzt\b|\bneue info/.test(inhalt)) return { art: "info", thema: "zusatz" };
  // kurze Bestätigungen mit Rufnamen („Hier LEO, alles klar“)
  if (QUITTUNG.test(inhalt)) return { art: "quittung" };
  // längerer, aber unbestimmter Satz mit Funkwörtern: als Information nehmen (wenig sicher erkannt: nachfragen)
  if (sicher < 0.55) return { art: "unklar", grund: `Erkennung unsicher (${Math.round(sicher * 100)} %)` };
  return { art: "info", thema: "sonst" };
}

// ------------------------------------------------------------------ Pilot → RTW (Ticket 34)

const FUELL = "(?:(?:denn|noch|nicht|mehr|überhaupt|jetzt|weiterhin|unbedingt|wirklich|hier|da|dort|vor ort|bei euch|von euch|am \\w+|als \\w+)\\s+)*";
const NOETIG = "(?:benötigt|gebraucht|notwendig|nötig|erforderlich)";
const ARZT = "(?:notarzt|na|nah|nef|hubschrauber|christophorus|c ?\\d+)";
/** Anfang eines Teilsatzes: „wegen Nebel müssen wir umdrehen“ ist keine Frage, „müssen wir umdrehen“ schon */
const ANFANG = "(?:^|[,;.:?]\\s*|\\b(?:frage|und|oder|ob|hier)\\s+|\\bc ?\\d+\\s+)";
const OB_NOETIG = [
  // „werden wir noch benötigt“, auch verhört: „wann ihr benötigt“
  `\\b(?:werden|werdet|sind|wären|ob|wann|wenn)\\s+(?:wir|ihr)\\s+${FUELL}${NOETIG}\\b`,
  `\\b(?:braucht|benötigt)\\s+(?:ihr\\s+)?${FUELL}(?:uns|(?:(?:den|einen|unseren)\\s+)?${ARZT})\\b`,
  `\\bihr\\s+uns\\s+${FUELL}(?:braucht|benötigt)\\b`,
  `\\b(?:wird|ist|ob)\\s+${FUELL}(?:(?:der|ein|das|unser)\\s+)?${FUELL}(?:${ARZT}|einsatz)\\s+.{0,20}\\b${NOETIG}\\b`,
  `${ANFANG}(?:sollen|können|dürfen|müssen) wir\\s+${FUELL}(?:weiter ?(?:zu)?(?:fliegen|fahren|anfliegen)|zufliegen|zufahren|umdrehen|abdrehen|abbrechen|einrücken|stornieren)\\b`,
  `${ANFANG}(?:sollen|müssen) wir\\s+(?:${FUELL}|weiter\\s+)kommen\\b`,
  `\\b(?:ist|wäre|wird)\\s+(?:das|es|ein)\\s+(?:ein\\s+)?storno\\b`,
  `\\bfrage\\b.{0,15}\\bstorno für uns\\b`,
].map((x) => new RegExp(x));

/**
 * Fragt der Pilot den RTW, ob er gebraucht wird? „Werden wir noch benötigt?“, „braucht ihr uns?“, „sollen wir weiter zufliegen?“.
 * Nicht gemeint: „was braucht ihr noch“, „wie lange braucht ihr“, „wegen Nebel müssen wir umdrehen“, „Storno für uns verstanden“.
 */
export function fragtObBenoetigt(roh: string): boolean {
  const t = roh.toLowerCase().trim();
  if (/\bstorno\b.*\bverstanden\b|\bverstanden\b.*\bstorno\b(?!.*\?)|\b(wetter|nebel|sicht|vereisung|sprit|treibstoff|technisch\w*|defekt|leider)\b/.test(t)) return false;
  return OB_NOETIG.some((x) => x.test(t));
}

/** Sagt der Pilot nur, wann er da ist („Eintreffzeit von uns 10 Minuten“)? Minuten, sonst null. Zahlen stehen als Ziffern. */
export function sagtEintreffzeit(roh: string): number | null {
  const t = roh.toLowerCase();
  // eine Frage oder Bitte im selben Spruch geht vor
  if (/\?|\bfrage\b|\bbitte\b|lagemeldung|landeplatz|landemöglich|einweis|absicher|verzöger|später/.test(t) || FRAGEWORT.test(t)) return null;
  const MIN = "(\\d{1,3}) ?(?:min\\b|minuten?\\b)";
  const m =
    t.match(new RegExp(`(?:eintreff\\w*|ankunft|landen|landung|anflug)\\b(?:(?!seit|minute)[^\\d]){0,30}${MIN}`)) ??
    t.match(new RegExp(`\\b(?:sind|wir|noch|in)\\b(?:(?!seit|start)[^\\d]){0,20}${MIN}.{0,12}\\b(?:bei euch|vor ort|da|dort|am einsatzort)\\b`)) ??
    t.match(new RegExp(`\\bwir brauchen (?:noch )?(?:ca\\.? |etwa |ungefähr |circa |rund )?${MIN}`));
  return m && !/\bseit\b/.test(m[0]) ? Number(m[1]) : null;
}
