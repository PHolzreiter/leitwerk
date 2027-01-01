/**
 * Rufnamen am Funk (wie sich ein Fahrzeug meldet bzw. wie man es ruft):
 * - normal der Funkrufname („75/001“)
 * - nur ein RTW (bzw. KTW, NAW) an der Dienststelle: Fahrzeugart + Ort („RTW Langenlois“, auch wenn dort noch KTW stehen);
 *   die Nummer („60/001“) gilt immer genauso
 * - Hubschrauber: „C2“, „C33“; Ersatz-NEF des Hubschraubers: „NEF Luftrettung 2“
 * - NEF: „NEF Tulln“; Einsatzleiter: „BEL Krems“, „ÖBB Einsatzleiter Krems“; ACN: „ACN St. Pölten“
 * Gilt für jedes Fahrzeug, das in den Stammdaten angelegt wird.
 */

export interface FunkFz {
  id: string;
  funkrufname: string;
  kurzname?: string;
  stationName: string;
  rmTyp: string;
  kategorie: string;
  ersatzFuer?: string | null;
}

/** Ort aus dem Namen der Dienststelle („Rettungsdienst Ortsstelle Gföhl“ → „Gföhl“) */
export function ortAusDienststelle(name: string): string {
  const m = name.match(/(?:Bezirksstelle|Ortsstelle|Dienststelle|Notarztstützpunkt|Stützpunkt|Leitstelle|Krankentransport|Rettungswache|Wache)\s+(.+)$/i);
  // „Bezirksstelle Ortsstelle Pöggstall“: alle Bezeichnungen vor dem Ort weg
  if (m) return m[1].replace(/^(?:(?:Bezirksstelle|Ortsstelle|Dienststelle)\s+)+/i, "").trim();
  const w = name.trim().split(/\s+/);
  return w.slice(-1)[0] ?? name;
}

/** Hubschraubernummer aus dem Funkrufnamen („99/010“) bzw. dem Kurznamen („NAH 10“, auch mit eigenen Namen) */
function cNummer(fz: FunkFz | undefined): string | null {
  if (!fz) return null;
  const n0 = fz.funkrufname.match(/^99\/0*(\d+)$/);
  if (n0) return n0[1];
  const m = (fz.kurzname ?? "").match(/(\d+)\s*$/) ?? fz.stationName.match(/NAH\s*(\d+)\s*$/i);
  if (m) return m[1];
  const n = fz.funkrufname.match(/^99\/0*(\d+)$/);
  return n ? n[1] : null;
}

const ART: Record<string, string> = { SKTW: "KTW", "KTW-B": "KTW", SRTW: "RTW", "RTW-C": "RTW", SNAW: "NAW" };

/** Rufname eines Fahrzeugs; alle = alle Fahrzeuge (um „nur ein Fahrzeug an der Dienststelle“ zu erkennen) */
export function rufname(fz: FunkFz, alle: FunkFz[], zaehler?: Map<string, number>): string {
  const ort = ortAusDienststelle(fz.stationName);
  const typ = fz.rmTyp.toUpperCase();
  if (typ === "NAH" || typ === "ITH" || /hubschrauber/i.test(fz.kategorie)) {
    const c = cNummer(fz);
    return c ? `C${c}` : fz.funkrufname;
  }
  if (fz.ersatzFuer) {
    const nah = alle.find((x) => x.funkrufname === fz.ersatzFuer || x.kurzname === fz.ersatzFuer);
    const c = cNummer(nah) ?? (fz.ersatzFuer.match(/(\d+)$/)?.[1]?.replace(/^0+/, "") ?? null);
    return c ? `NEF Luftrettung ${c}` : fz.funkrufname;
  }
  if (typ === "BEL") return fz.kurzname?.trim() || `BEL ${ort}`;
  if (/^EL ÖBB/i.test(fz.rmTyp) || /^EL ÖBB/i.test(fz.funkrufname)) return `ÖBB Einsatzleiter ${ortAusDienststelle(fz.stationName)}`.trim();
  if (typ === "ACN") {
    // zwei ACN am selben Ort (Stockerau): Funkrufname, damit es eindeutig bleibt
    const gleich = alle.filter((x) => x.rmTyp.toUpperCase() === "ACN" && ortAusDienststelle(x.stationName) === ort);
    return gleich.length <= 1 ? `ACN ${ort}` : fz.funkrufname.replace(/\s*ACN$/i, "");
  }
  if (fz.kategorie === "NEF" || typ === "NEF") {
    // mehrere NEF an einem Ort: Funkrufname, damit es eindeutig bleibt
    const gleich = alle.filter((x) => (x.kategorie === "NEF" || x.rmTyp === "NEF") && !x.ersatzFuer && ortAusDienststelle(x.stationName) === ort);
    return gleich.length <= 1 ? `NEF ${ort}` : fz.funkrufname;
  }
  // eigener Rufname in den Stammdaten („RTW Flughafen“, „NAW Flughafen“)
  if (fz.kurzname && /^(RTW|NAW|KTW|NEF)\s+\S/i.test(fz.kurzname.trim())) return fz.kurzname.trim();
  const art = artVon(fz);
  // nur eines dieser Art im ganzen Ort: eindeutig (zwei Dienststellen mit demselben Ort: lieber die Nummer)
  const gleich = (zaehler ?? artenZaehlen(alle)).get(`${art} ${ort}`) ?? 0;
  if (gleich === 1 && (NACH_ART.has(art) || alle.filter((x) => x.stationName === fz.stationName).length === 1)) return `${art} ${ort}`;
  return fz.funkrufname;
}

/** Fahrzeugart, wie man sie am Funk sagt (RTW-C → RTW, KTW-B → KTW) */
function artVon(fz: FunkFz): string {
  const typ = fz.rmTyp.toUpperCase();
  return ART[typ] ?? (fz.kategorie || typ);
}

/** diese Arten ruft man mit Art + Ort, auch wenn an der Dienststelle noch andere Fahrzeuge stehen (Paul 01.01.2027) */
const NACH_ART = new Set(["RTW", "KTW", "NAW"]);

/** wie viele Fahrzeuge je Art und Ort */
function artenZaehlen(alle: FunkFz[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const f of alle) {
    const k = `${artVon(f)} ${ortAusDienststelle(f.stationName)}`;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

/** Rufnamen aller Fahrzeuge (id → Rufname) */
export function rufnamen(alle: FunkFz[]): Map<string, string> {
  const zaehler = artenZaehlen(alle);
  return new Map(alle.map((f) => [f.id, rufname(f, alle, zaehler)]));
}

/** Fahrzeug zu einem gesprochenen/getippten Namen (Rufname oder Funkrufname, „C 2“ = „C2“) */
export function fahrzeugZuName<T extends FunkFz>(text: string, alle: T[]): T | undefined {
  const norm = (t: string) => t.toLowerCase().replace(/christophorus\s*/g, "c").replace(/\bsankt\b/g, "st").replace(/[\s.\-]/g, "");
  const t = norm(text);
  const namen = rufnamen(alle);
  const kand = alle
    .flatMap((f) => [
      { f, n: norm(f.funkrufname) },
      { f, n: norm(namen.get(f.id) ?? "") },
    ])
    .filter((x) => x.n.length >= 2)
    .sort((a, b) => b.n.length - a.n.length);
  const genau = kand.find((x) => t === x.n)?.f;
  if (genau) return genau;
  // Art und Ort („RTW Leopoldsdorf im Marchfelde“, „RTW Gars“): nicht beim kürzeren „RTW Leopoldsdorf“ landen
  const o = ortSuchen(text, alle);
  if (o) return o.fz.length === 1 ? o.fz[0] : undefined;
  return kand.find((x) => t.includes(x.n))?.f;
}

/** „RTW St. Veit an der Gölsen, Storno“: der Teil vor dem ersten Satzzeichen (der Punkt in „St.“ zählt nicht) */
function vorSatzzeichen(text: string): string {
  return text.replace(/\b(st|sankt)\.\s*/gi, "$1 ").split(/[,.!?:;]/)[0].trim();
}

/** wie man ein Fahrzeug auch kurz ruft („RTW Gars“ für RTW Gars am Kamp) */
export function kurzeRufnamen(fz: FunkFz): string[] {
  const ort = ortAusDienststelle(fz.stationName);
  return /^(RTW|KTW|NAW|NEF|ACN)$/.test(artVon(fz)) && !fz.ersatzFuer ? [ort, ...ortKurz(ort), ...ortHinten(ort)].map((o) => `${artVon(fz)} ${o}`) : [];
}

/**
 * Satz ÜBER ein Fahrzeug statt Ruf an es: „RTW Zwettl kommt zu euch“, „RTW Langenlois ist storniert“.
 * Im laufenden Gespräch gilt er dem bisherigen Partner.
 */
export function redetUeber(text: string): boolean {
  const k = vorSatzzeichen(text);
  return /\s(kommt|fährt|fliegt|übernimmt|ist|wird|wurde)\s(.*\s)?(euch|euren|storniert|alarmiert|nachalarmiert|unterwegs)\b/i.test(k) && !/\b(leo|ihr|wer|wie|was|wann|wo|warum)\b/i.test(k);
}

/** Rufname genau am Anfang des Spruchs (1–4 Wörter): „C9 von LEO“ ja, „Notarztmittel ist der C9“ nein */
export function fahrzeugAmAnfang<T extends FunkFz>(text: string, alle: T[]): T | undefined {
  const w = vorSatzzeichen(text).split(/\s+/).filter(Boolean);
  const norm = (t: string) => t.toLowerCase().replace(/christophorus\s*/g, "c").replace(/\bsankt\b/g, "st").replace(/[\s.\-]/g, "");
  const namen = rufnamen(alle);
  const v = ortVerzeichnis(alle);
  for (let k = Math.min(7, w.length); k >= 1; k--) {
    const t = norm(w.slice(0, k).join(" "));
    const f = alle.find((x) => norm(x.funkrufname) === t || norm(namen.get(x.id) ?? "") === t);
    if (f) return f;
    // kurz gesagt („RTW Gars“ für Gars am Kamp), wenn es nur eines gibt
    const o = ortSuchen(w.slice(0, k).join(" "), alle, v);
    if (o?.fz.length === 1) return o.fz[0];
  }
  return undefined;
}

/** Abstand zweier Wörter (Einfügen, Löschen, Ersetzen je 1) */
function abstand(a: string, b: string): number {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let vor = d[0];
    d[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const t = d[j];
      d[j] = Math.min(d[j] + 1, d[j - 1] + 1, vor + (a[i - 1] === b[j - 1] ? 0 : 1));
      vor = t;
    }
  }
  return d[b.length];
}

/** Buchstaben, mit denen man eine Fahrzeugart spricht („RTW“ = „Er-te-we“) */
const ART_LAUT: Record<string, string> = { rtw: "erteweh", ktw: "kateweh", naw: "enaweh", acn: "azeen", bel: "bel", nef: "nef" };
const ART_VORNE = /^\s*(rtw|ktw|naw|acn|bel|nef)\b[\s,.:-]*/i;

/**
 * Wie es gesprochen klingt („RTW Gföhl“ → „ertefekfyl“): verwechselbare Laute gleich (v/w/ph = f, d = t, g/c/q = k, ö = ü),
 * ohne stummes h, Doppelbuchstaben und Leerzeichen. So liegt „Ertivik fühl“ nah an „RTW Gföhl“, obwohl es ganz anders aussieht.
 */
function aussprache(t: string): string {
  return t
    .toLowerCase()
    .replace(/\bsankt\b/g, "st")
    .replace(ART_VORNE, (_m, a: string) => `${ART_LAUT[a.toLowerCase()]} `)
    .replace(/christophorus\s*/g, "c")
    .replace(/ä/g, "e").replace(/ö|ü/g, "y").replace(/ß/g, "s")
    .replace(/ph|v|w/g, "f")
    .replace(/sch/g, "s")
    .replace(/ck|ch|[gcqk]/g, "k")
    .replace(/d/g, "t").replace(/b/g, "p").replace(/z/g, "s")
    .replace(/[^a-z0-9]/g, "")
    .replace(/h/g, "")
    .replace(/(.)\1+/g, "$1");
}

/** allein kein Ortsname („Bad“, „Deutsch“) */
const KEIN_ORT = new Set(["deutsch", "wiener", "gross", "groß", "ober", "unter", "maria", "markt", "klein"]);
/** Ort zum Vergleichen: „Leopoldsdorf im Marchfelde“ = „Leopoldsdorf/Marchfelde“, „Waidhofen an der Ybbs“ = „Waidhofen/Ybbs“ */
const ortGlatt = (x: string) => x.toLowerCase().replace(/\bsankt\b/g, "st").replace(/marchfelde\b/g, "marchfeld").replace(/\s(?:an der|an dem|in der|am|im|bei)\s/g, " ").replace(/[^\p{L}\d]/gu, "");

/** wie man einen Ort auch kurz sagt: „Gars am Kamp“ → „Gars“, „Purkersdorf-Gablitz“ → „Purkersdorf“ */
function ortKurz(ort: string): string[] {
  const out: string[] = [];
  for (const m of ort.matchAll(/[\s/-]+/g)) {
    const k = ort.slice(0, m.index).trim();
    if (ortGlatt(k).length >= 4 && !KEIN_ORT.has(ortGlatt(k)) && !/(^|\s)(an|am|im|bei|der|dem|den|st\.?|sankt)$/i.test(k)) out.push(k);
  }
  return out;
}

/** hintere Namen eines Doppelnamens: „Frankenfels - Schwarzenbach“ → „Schwarzenbach“ */
function ortHinten(ort: string): string[] {
  const teile = ort.split(/\s+\/\s+|\s*-\s*/);
  return teile.length > 1 && !KEIN_ORT.has(ortGlatt(teile[0])) ? teile.slice(1).filter((t) => ortGlatt(t).length >= 4) : [];
}

interface OrtFz<T> {
  /** „RTW Krems“ */
  name: string;
  ort: string;
  art: string;
  fz: T[];
}

/** je Fahrzeugart und Ort (auch kurz gesagt) die Fahrzeuge dort; der volle Ortsname geht vor */
function ortVerzeichnis<T extends FunkFz>(alle: T[]): Map<string, OrtFz<T>> {
  const voll = new Map<string, OrtFz<T>>();
  const kurz = new Map<string, OrtFz<T>>();
  const hinten = new Map<string, OrtFz<T>>();
  const dazu = (m: Map<string, OrtFz<T>>, art: string, ort: string, f: T) => {
    const k = `${art} ${ortGlatt(ort)}`;
    const e = m.get(k) ?? { name: `${art} ${ort}`, ort, art, fz: [] };
    e.fz.push(f);
    m.set(k, e);
  };
  for (const f of alle) {
    const art = artVon(f);
    if (f.ersatzFuer || !/^(RTW|KTW|NAW|NEF|ACN)$/.test(art)) continue;
    const ort = ortAusDienststelle(f.stationName);
    dazu(voll, art, ort, f);
    for (const k of ortKurz(ort)) dazu(kurz, art, k, f);
    for (const k of ortHinten(ort)) dazu(hinten, art, k, f);
  }
  return new Map([...hinten, ...kurz, ...voll]);
}

/**
 * „RTW Krems“, „RTW Gars“: die Fahrzeuge dieser Art an dem Ort. fz leer = den Ort gibt es, aber ohne diese Art;
 * null = kein Ort mit Fahrzeugen (oder keine Fahrzeugart davor).
 */
function ortSuchen<T extends FunkFz>(text: string, alle: T[], v = ortVerzeichnis(alle)): OrtFz<T> | null {
  const m = text.trim().match(/^(RTW|KTW|NAW|NEF|ACN)\b[\s,.:-]*(.+)$/i);
  if (!m) return null;
  const art = m[1].toUpperCase();
  const ort = ortGlatt(m[2]);
  const da = v.get(`${art} ${ort}`);
  if (da) return da;
  // den Ort gibt es, dort steht aber nichts von dieser Art
  for (const o of new Set(alle.map((f) => ortAusDienststelle(f.stationName)))) {
    const x = [o, ...ortKurz(o), ...ortHinten(o)].find((k) => ortGlatt(k) === ort);
    if (x) return { name: `${art} ${x}`, ort: x, art, fz: [] };
  }
  return null;
}

/** ähnlich klingende Rufnamen, der beste zuerst; d = Abstand (Fahrzeuge, die gerade zählen, mit Vorsprung); fz mehrere = Ort mit mehreren dieser Art */
function aehnliche<T extends FunkFz>(text: string, alle: T[], bevorzugt: Set<string>): { fz: T[]; name: string; d: number; wert: number }[] {
  const t = aussprache(text);
  if (t.length < 4 || /^\d/.test(t)) return [];
  const art = text.match(ART_VORNE)?.[1]?.toUpperCase();
  const namen = rufnamen(alle);
  const kand: { fz: T[]; name: string }[] = [...alle.map((f) => ({ fz: [f], name: namen.get(f.id) ?? "" })), ...ortVerzeichnis(alle).values()];
  const beste = new Map<string, { fz: T[]; name: string; d: number; wert: number }>();
  for (const { fz, name } of kand) {
    if (!/\p{L}{3,}/u.test(name.replace(/^(NEF|RTW|KTW|NAW|ACN|BEL|NAH)\b/i, ""))) continue;
    // Fahrzeugart klar verstanden: nur diese Art („RTW Zwettl“ wird nie zum KTW Zwettl)
    if (art && name.match(ART_VORNE)?.[1]?.toUpperCase() !== art) continue;
    const k = aussprache(name);
    if (Math.abs(k.length - t.length) > 4) continue;
    const d = abstand(t, k);
    if (d > Math.max(1, Math.round(k.length * 0.25))) continue;
    // Art klar verstanden: dann muss auch der Ort allein passen („RTW Wien“ ist nicht RTW Kilb)
    if (art) {
      const ort = aussprache(name.replace(ART_VORNE, ""));
      if (abstand(aussprache(text.replace(ART_VORNE, "")), ort) > Math.max(1, Math.round(ort.length * 0.3))) continue;
    }
    const e = { fz, name, d, wert: d - (fz.some((f) => bevorzugt.has(f.id)) ? VORSPRUNG : 0) };
    const schl = fz.map((f) => f.id).join();
    const bisher = beste.get(schl);
    if (!bisher || e.d < bisher.d) beste.set(schl, e);
  }
  const out = [...beste.values()].sort((a, b) => a.wert - b.wert || a.d - b.d);
  // der ganze Ort und eines seiner Fahrzeuge sind kein Widerspruch: „RTW Kirchberg am Wagram“ ist auch in „RTW Kirchberg“ enthalten
  return out.filter((x, i) => !out.slice(0, i).some((y) => y.fz.length === 1 && x.fz.includes(y.fz[0])));
}
/** so viel näher zählt ein Fahrzeug, das gerade im Einsatz oder am Funk ist */
const VORSPRUNG = 1.5;
/** so viel besser als der Nächste muss der Beste sein, sonst wird nachgefragt */
const KLAR = 1.5;

/**
 * Ungefähr gehörter Rufname beim Anrufen („Neptun von LEO“ → NEF Tulln, Ticket 29; „Ertivik fühl“ → RTW Gföhl, Ticket 42):
 * nur Wort-Rufnamen, nur wenn einer klar am ähnlichsten klingt. bevorzugt = Fahrzeuge, die gerade zählen (Einsatz, Funk).
 */
export function fahrzeugUngefaehr<T extends FunkFz>(text: string, alle: T[], bevorzugt: Set<string> = new Set(), orte: string[] = []): T | undefined {
  // Ort klar verstanden, aber ohne (eindeutiges) Fahrzeug dieser Art: nicht auf den nächstähnlichen Ort ausweichen
  const o = ortSuchen(text, alle);
  if (o) return o.fz.length === 1 ? o.fz[0] : undefined;
  // ein anderer bekannter Ort, richtig verstanden („RTW Mauerbach“, dort steht keiner): nicht raten
  const gesagt = ART_VORNE.test(text) ? ortGlatt(text.replace(ART_VORNE, "")) : "";
  if (gesagt.length >= 4 && orte.some((x) => ortGlatt(x) === gesagt)) return undefined;
  const r = aehnliche(text, alle, bevorzugt);
  if (!r.length && !ART_VORNE.test(text)) {
    // nur die Fahrzeugart falsch gehört („LTV Gföhl“), der Ort stimmt: das eine Fahrzeug von dort, das gerade zählt
    const ort = aussprache(text.trim().split(/\s+/).slice(1).join(" "));
    const dort = ort.length >= 4 ? alle.filter((f) => bevorzugt.has(f.id) && aussprache(ortAusDienststelle(f.stationName)) === ort) : [];
    return dort.length === 1 ? dort[0] : undefined;
  }
  if (!r.length) return undefined;
  const nah = r.slice(1).filter((x) => x.wert - r[0].wert < KLAR);
  // Ort klar, nur die Fahrzeugart undeutlich („Atteve Langenlois“): das eine Fahrzeug von dort, das gerade zählt
  const zaehlt = (x: { fz: T[] }) => x.fz.some((f) => bevorzugt.has(f.id));
  const ortVon = (x: { fz: T[] }) => ortAusDienststelle(x.fz[0].stationName);
  const nurArt = zaehlt(r[0]) && nah.every((x) => !zaehlt(x) && ortVon(x) === ortVon(r[0]));
  if (nah.length && !nurArt) return undefined;
  return r[0].fz.length === 1 ? r[0].fz[0] : undefined;
}

/** Ruf an niemanden: was gemeint sein könnte, als Satz für den Spieler */
export function rufnameUnklar<T extends FunkFz>(text: string, alle: T[], bevorzugt: Set<string> = new Set()): string {
  const r = aehnliche(text, alle, bevorzugt);
  const o = ortSuchen(text, alle) ?? (r[0]?.fz.length > 1 && !(r[1] && r[1].wert - r[0].wert < KLAR) ? { ...r[0], ort: r[0].name.replace(ART_VORNE, ""), art: r[0].name.split(" ")[0] } : null);
  if (o && o.fz.length > 1) {
    const zeigen = [...o.fz].sort((a, b) => Number(bevorzugt.has(b.id)) - Number(bevorzugt.has(a.id))).slice(0, 3).map((f) => f.funkrufname);
    return `In ${o.ort} gibt es mehrere ${o.art}. Ruf mit der Nummer, z. B. ${zeigen.join(" oder ")}`;
  }
  if (o && !o.fz.length) return `In ${o.ort} gibt es ${o.art === "NEF" ? "kein" : "keinen"} ${o.art}. Bitte nochmal rufen (oder tippen)`;
  const num = text.match(/^(\d{2,3})\/(\d{1,3})$/);
  const moeglich = num
    ? alle.filter((f) => bevorzugt.has(f.id) && nummerAehnlich(f.funkrufname, num[1], Number(num[2]))).map((f) => f.funkrufname)
    : r.map((x) => x.name);
  const zwei = [...new Set(moeglich)].slice(0, 2);
  return `Rufname „${text}“ nicht erkannt. ${zwei.length ? `Meinst du ${zwei.join(" oder ")}? ` : ""}Bitte nochmal rufen (oder tippen)`;
}

/** gleiche Endnummer und vorne genau eine andere Ziffer („61/001“ ≈ „60/001“) */
export function nummerAehnlich(name: string, a: string, b: number): boolean {
  const m = name.match(/^(\d{2,3})\/(\d{1,3})$/);
  return !!m && Number(m[2]) === b && m[1].length === a.length && [...m[1]].filter((z, i) => z !== a[i]).length === 1;
}
