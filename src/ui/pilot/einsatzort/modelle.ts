/**
 * Welches MSFS-Modell zu welchem Fahrzeug gehört. Feste Liste mit den genauen Titeln der bekannten Pakete, beste zuerst.
 * Auf die Objektart im MSFS ist kein Verlass: Viele Autos sind dort als Flugzeug eingetragen und ein Hubschrauber als Bodenfahrzeug.
 */
import type { FzArt } from "./aufstellen";

/** Blaulicht: „gas“ = über den Gashebel-Wert (68ponyGT), „fest“ = je Zustand ein eigener Titel, „beacon“ = Warnlicht */
export type Licht = "gas" | "fest" | "beacon";
export type Modell = { titel: string; aus?: string; licht: Licht };

const DE_RTW: Modell[] = [
  { titel: "DE Ambulance 1 DRK White", licht: "gas" },
  { titel: "DE Ambulance 1 DRK Yellow", licht: "gas" },
];
const W30_RTW: Modell[] = [
  { titel: "30West Ambu Berlin lights", aus: "30West Ambu Berlin", licht: "fest" },
  { titel: "30West Ambu Johanniter lights", aus: "30West Ambu Johanniter", licht: "fest" },
];
/** MSFS Emergency: erst die neutrale Fassung, dann die deutsche */
const mx = (name: string): Modell[] => ["", " Germany"].map((x) => ({ titel: `MX ${name} Europe${x}`, licht: "beacon" }));
const MX_RTW = mx("Ambulance");
const HPG_RTW: Modell = { titel: "Airbus H145 Ambulance", licht: "gas" };
const NEF: Modell = { titel: "DE Emergency Doctor 1", licht: "gas" };
const MX_KDO = mx("Command Car");

export const MODELLE: Record<FzArt, Modell[]> = {
  rtw: [...DE_RTW, ...W30_RTW, ...MX_RTW, HPG_RTW],
  // kein Paket hat einen KTW: ein anderer Rettungswagen als beim RTW, damit man sie unterscheidet (der weiße, nicht der rote der Feuerwehr)
  ktw: [W30_RTW[1], W30_RTW[0], ...MX_RTW, DE_RTW[1], DE_RTW[0], HPG_RTW],
  nef: [NEF, ...MX_KDO],
  bel: [...MX_KDO, NEF],
  polizei: [
    { titel: "DE Police Car Station Wagon", licht: "gas" },
    { titel: "DE Police Car Sedan", licht: "gas" },
    { titel: "DE Police Van 1", licht: "gas" },
    ...mx("Police Car"),
  ],
  feuerwehr: [
    { titel: "DE Fire Truck 1", licht: "gas" },
    ...mx("Fire Engine"),
  ],
  // Bergrettung, Wasserrettung: Geländewagen gibt es nicht, der Kommandowagen kommt am nächsten
  berg: MX_KDO,
};

/** So viele Modelle vom Anfang der Liste wechseln sich ab, damit nicht jedes Auto gleich aussieht */
const WECHSEL: Partial<Record<FzArt, number>> = { polizei: 3 };

/** Unbekannte Pakete: nach klaren Wörtern, nie ein Luftfahrzeug, eine Person oder Zubehör */
const NIE = /heli|hubschr|\bh ?1\d\d\b|\bec ?1\d\d|\bbk ?117|\baw ?1\d\d|\buh.?\d|airbus|aircraft|plane|pilot|patient|crew|paramedic|sanit|officer|policeman|firefighter|fireman|flare|smoke|rauch|effekt|gurney|stretcher|trage|spine|wreck|crash|unfall|interior|station\b(?! wagon)/i;
const WORT: Record<FzArt, RegExp | null> = {
  rtw: /ambulance|\brtw\b|rettungswagen|krankenwagen/i,
  ktw: /\bktw\b|krankentransport|ambulance|\brtw\b|rettungswagen|krankenwagen/i,
  nef: /notarzt|\bnef\b|emergency doctor/i,
  bel: /notarzt|\bnef\b|emergency doctor|kommandowagen|\bkdow\b/i,
  polizei: /polizei|police (car|van|suv)|streifenwagen|police.*(audi|bmw|vw|mercedes)/i,
  feuerwehr: /feuerwehr|fire ?(truck|engine)|löschfahrzeug/i,
  berg: /bergrettung|mountain rescue/i,
};
/** Länder, deren Fahrzeuge hier nicht hinpassen */
const FREMD = /\b(us|uk|fr|nl|it|usa|french|italian|dutch)\b/i;

/** Modelle, die sich bei dieser Fahrzeugart abwechseln und gerade verfügbar sind */
function wechselnde(art: FzArt, da: Map<string, string>): Modell[] {
  return MODELLE[art].slice(0, WECHSEL[art] ?? 0).flatMap((m) => {
    const t = da.get(m.titel.toLowerCase());
    return t ? [{ ...m, titel: t }] : [];
  });
}
const vorhanden = (titel: string[], ohne: Set<string>): Map<string, string> => new Map(titel.filter((t) => !ohne.has(t)).map((t) => [t.toLowerCase(), t]));

/** Alle Titel, die für diese Art in Frage kommen (meist einer, bei der Polizei mehrere) */
export function titelFuer(art: FzArt, titel: string[], ohne: Set<string> = new Set()): string[] {
  const w = wechselnde(art, vorhanden(titel, ohne));
  const m = w.length ? null : modellFuer(art, titel, ohne);
  return m ? [m.titel] : w.map((x) => x.titel);
}

/** `fuer`: welches Fahrzeug und welche Modelle schon dort sind. Dann wechseln sich die Modelle ab, ohne gilt das erste. */
export function modellFuer(art: FzArt, titel: string[], ohne: Set<string> = new Set(), fuer?: { id: string; dort: string[] }): Modell | null {
  const da = vorhanden(titel, ohne);
  const w = fuer ? wechselnde(art, da) : [];
  if (w.length > 1) {
    // das seltenste zuerst; bei Gleichstand entscheidet die Kennung, damit dasselbe Auto gleich bleibt
    const start = [...fuer!.id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7) % w.length;
    const zahl = (m: Modell): number => fuer!.dort.filter((t) => t === m.titel).length;
    return w.map((_, i) => w[(start + i) % w.length]).reduce((a, b) => (zahl(b) < zahl(a) ? b : a));
  }
  for (const m of MODELLE[art]) {
    const t = da.get(m.titel.toLowerCase());
    if (t) return { ...m, titel: t, aus: m.aus && (da.get(m.aus.toLowerCase()) ?? undefined) };
  }
  const wort = WORT[art];
  if (!wort) return null;
  const punkte = (t: string): number => (/emergency lights|blaulicht|lights? on|einsatz|lights$/i.test(t) ? 3 : 0) - (/park|static|off\b|aus\b/i.test(t) ? 2 : 0) - (FREMD.test(t) ? 4 : 0);
  const k = [...da.values()].filter((t) => wort.test(t) && !NIE.test(t) && (art !== "rtw" || !/notarzt|doctor/i.test(t))).sort((a, b) => punkte(b) - punkte(a) || a.localeCompare(b))[0];
  return k ? { titel: k, licht: "beacon" } : null;
}

export function trageModell(titel: string[], ohne: Set<string> = new Set()): string | null {
  return titel.filter((t) => !ohne.has(t) && /gurney|stretcher|\btrage\b|spine.?board/i.test(t) && !/heli/i.test(t)).sort((a, b) => a.localeCompare(b))[0] ?? null;
}

export const ART_NAME: Record<FzArt, string> = { rtw: "RTW", ktw: "KTW", nef: "NEF", bel: "Einsatzleiter", polizei: "Polizei", feuerwehr: "Feuerwehr", berg: "Bergrettung" };
