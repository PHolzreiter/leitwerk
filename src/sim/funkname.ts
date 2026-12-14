/**
 * Rufnamen am Funk (wie sich ein Fahrzeug meldet bzw. wie man es ruft):
 * - normal der Funkrufname („75/001“)
 * - Dienststelle/Ortsstelle mit nur einem Fahrzeug: Fahrzeugart + Ort („RTW Spitz“, „KTW Gföhl“)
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
  if (m) return m[1].trim();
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
export function rufname(fz: FunkFz, alle: FunkFz[]): string {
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
  const amOrt = alle.filter((x) => x.stationName === fz.stationName);
  if (amOrt.length === 1) return `${ART[typ] ?? fz.kategorie ?? typ} ${ort}`;
  return fz.funkrufname;
}

/** Rufnamen aller Fahrzeuge (id → Rufname) */
export function rufnamen(alle: FunkFz[]): Map<string, string> {
  return new Map(alle.map((f) => [f.id, rufname(f, alle)]));
}

/** Fahrzeug zu einem gesprochenen/getippten Namen (Rufname oder Funkrufname, „C 2“ = „C2“) */
export function fahrzeugZuName<T extends FunkFz>(text: string, alle: T[]): T | undefined {
  const norm = (t: string) => t.toLowerCase().replace(/christophorus\s*/g, "c").replace(/[\s.\-]/g, "");
  const t = norm(text);
  const namen = rufnamen(alle);
  const kand = alle
    .flatMap((f) => [
      { f, n: norm(f.funkrufname) },
      { f, n: norm(namen.get(f.id) ?? "") },
    ])
    .filter((x) => x.n.length >= 2)
    .sort((a, b) => b.n.length - a.n.length);
  return (kand.find((x) => t === x.n) ?? kand.find((x) => t.includes(x.n)))?.f;
}

/** Rufname genau am Anfang des Spruchs (1–4 Wörter): „C9 von LEO“ ja, „Notarztmittel ist der C9“ nein */
export function fahrzeugAmAnfang<T extends FunkFz>(text: string, alle: T[]): T | undefined {
  const w = text.split(/[,.!?:]/)[0].trim().split(/\s+/).filter(Boolean);
  const norm = (t: string) => t.toLowerCase().replace(/christophorus\s*/g, "c").replace(/[\s.\-]/g, "");
  const namen = rufnamen(alle);
  for (let k = Math.min(4, w.length); k >= 1; k--) {
    const t = norm(w.slice(0, k).join(" "));
    const f = alle.find((x) => norm(x.funkrufname) === t || norm(namen.get(x.id) ?? "") === t);
    if (f) return f;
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

/** wie es klingt: Umlaute, Doppelbuchstaben, ph/v → f, ohne Leerzeichen („NEF Tulln“ → „neftuln“ ≈ „Neptul“) */
function klang(t: string): string {
  return t
    .toLowerCase()
    .replace(/christophorus\s*/g, "c")
    .replace(/ä/g, "e").replace(/ö/g, "o").replace(/ü/g, "u").replace(/ß/g, "s")
    .replace(/ph|v/g, "f")
    .replace(/[^a-z0-9]/g, "")
    .replace(/(.)\1+/g, "$1");
}

/**
 * Ungefähr gehörter Rufname beim Anrufen („Neptun von LEO“ → NEF Tulln, Ticket 29): nur Wort-Rufnamen, nur wenn genau
 * einer klar am ähnlichsten ist. bevorzugt = Fahrzeuge, die gerade zählen (Einsatz, Funk) – bei Gleichstand gewinnen sie.
 */
export function fahrzeugUngefaehr<T extends FunkFz>(text: string, alle: T[], bevorzugt: Set<string> = new Set()): T | undefined {
  const t = klang(text);
  if (t.length < 4 || /^\d/.test(t)) return undefined;
  const namen = rufnamen(alle);
  let best: { f: T; d: number; v: boolean } | null = null;
  let zweiter = 99;
  for (const f of alle) {
    const n = namen.get(f.id) ?? "";
    if (!/\p{L}{3,}/u.test(n.replace(/^(NEF|RTW|KTW|ACN|BEL|NAH)\b/i, ""))) continue;
    const k = klang(n);
    if (Math.abs(k.length - t.length) > 3) continue;
    const d = abstand(t, k);
    const v = bevorzugt.has(f.id);
    if (!best || d < best.d || (d === best.d && v && !best.v)) {
      if (best && best.d <= d) zweiter = Math.min(zweiter, best.d);
      else if (best) zweiter = best.d;
      best = { f, d, v };
    } else zweiter = Math.min(zweiter, d);
  }
  if (!best) return undefined;
  const grenze = Math.max(1, Math.floor(klang(namen.get(best.f.id) ?? "").length * 0.34));
  if (best.d > grenze) return undefined;
  if (zweiter <= best.d && !best.v) return undefined;
  return best.f;
}
