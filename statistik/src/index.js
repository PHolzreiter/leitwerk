/**
 * LeitWerk Statistik-Dienst (öffentlich, anonym)
 *
 * LeitWerk schickt einmal pro Stunde die Summen des Tages: Spielzeit (Minuten), Anzahl disponierter Einsätze,
 * Version, Windows/Mac und eine zufällige Kennung, die jeden Monat neu gewürfelt wird.
 * Keine Namen, Orte, Inhalte – und der Dienst speichert keine IP-Adresse.
 *
 *   POST /api/meldung   {k, tag, v, kanal, os, min:{ges,dispo,pilot,flug}, n:{nf,kt,sek,anrufe,pEins,pUeb}, arten, sims}
 *                       → ersetzt die Zeile (Kennung, Tag) – mehrfaches Senden am selben Tag zählt nicht doppelt
 *   GET  /api/gesamt    → öffentliche Summen (für die Website, später): Stunden, Einsätze, Spieler im Monat
 *
 * Die Admin-Seite (Worker „tickets-admin“) liest die Auswertung über RPC (`auswertung`).
 */
import { DurableObject } from "cloudflare:workers";

export const GRENZEN = { minutenProTag: 1440, anzahlProTag: 2000, meldungenProKennungUndTag: 60, tageZurueck: 8, aufbewahrenTage: 400 };
const ARTEN = ["solo", "host", "gast", "pilot"];
const SIMS = ["msfs", "xplane"];
const OS = ["win", "mac", "linux", "?"];

const json = (d, status = 200, extra = {}) =>
  new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "access-control-allow-origin": "*", "access-control-allow-headers": "content-type", ...extra } });

export function tagText(t) {
  const d = new Date(t);
  return d.toISOString().slice(0, 10);
}

const ganz = (x, max) => {
  const n = Math.round(Number(x));
  return Number.isFinite(n) && n > 0 ? Math.min(n, max) : 0;
};

/** Meldung prüfen und bereinigen – gibt {fehler} oder die Zeile zurück */
export function pruefen(m, jetzt = Date.now()) {
  if (!m || typeof m !== "object") return { fehler: "Keine Daten" };
  if (typeof m.k !== "string" || !/^[0-9a-f]{24}$/.test(m.k)) return { fehler: "Kennung ungültig" };
  if (typeof m.tag !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(m.tag)) return { fehler: "Tag ungültig" };
  const t = Date.parse(m.tag + "T12:00:00Z");
  if (!Number.isFinite(t) || t > jetzt + 2 * 86_400_000 || t < jetzt - GRENZEN.tageZurueck * 86_400_000) return { fehler: "Tag außerhalb" };
  const min = m.min ?? {};
  const n = m.n ?? {};
  const M = GRENZEN.minutenProTag;
  const A = GRENZEN.anzahlProTag;
  const z = {
    k: m.k,
    tag: m.tag,
    v: String(m.v ?? "?").replace(/[^0-9A-Za-z.\-]/g, "").slice(0, 24) || "?",
    kanal: m.kanal === "voll" ? "voll" : "beta",
    os: OS.includes(m.os) ? m.os : "?",
    ges: ganz(min.ges, M),
    dispo: ganz(min.dispo, M),
    pilot: ganz(min.pilot, M),
    flug: ganz(min.flug, M),
    nf: ganz(n.nf, A),
    kt: ganz(n.kt, A),
    sek: ganz(n.sek, A),
    anrufe: ganz(n.anrufe, A),
    p_eins: ganz(n.pEins, A),
    p_ueb: ganz(n.pUeb, A),
    arten: (Array.isArray(m.arten) ? m.arten : []).filter((a) => ARTEN.includes(a)).join(","),
    sims: (Array.isArray(m.sims) ? m.sims : []).filter((a) => SIMS.includes(a)).join(","),
  };
  z.dispo = Math.min(z.dispo, z.ges);
  z.pilot = Math.min(z.pilot, z.ges);
  z.flug = Math.min(z.flug, z.pilot);
  return z;
}

export class StatistikStore extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS tage (
      k TEXT NOT NULL, tag TEXT NOT NULL, v TEXT, kanal TEXT, os TEXT,
      ges INTEGER, dispo INTEGER, pilot INTEGER, flug INTEGER,
      nf INTEGER, kt INTEGER, sek INTEGER, anrufe INTEGER, p_eins INTEGER, p_ueb INTEGER,
      arten TEXT, sims TEXT, meldungen INTEGER NOT NULL DEFAULT 1, geaendert INTEGER NOT NULL,
      PRIMARY KEY (k, tag))`);
    this.cache = null;
  }

  melden(m, jetzt = Date.now()) {
    const z = pruefen(m, jetzt);
    if (z.fehler) return z;
    const alt = this.sql.exec(`SELECT meldungen FROM tage WHERE k = ? AND tag = ?`, z.k, z.tag).toArray()[0];
    if (alt && alt.meldungen >= GRENZEN.meldungenProKennungUndTag) return { fehler: "Zu viele Meldungen" };
    this.sql.exec(
      `INSERT INTO tage (k, tag, v, kanal, os, ges, dispo, pilot, flug, nf, kt, sek, anrufe, p_eins, p_ueb, arten, sims, meldungen, geaendert)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)
       ON CONFLICT (k, tag) DO UPDATE SET v = excluded.v, kanal = excluded.kanal, os = excluded.os,
         ges = MAX(tage.ges, excluded.ges), dispo = MAX(tage.dispo, excluded.dispo), pilot = MAX(tage.pilot, excluded.pilot), flug = MAX(tage.flug, excluded.flug),
         nf = MAX(tage.nf, excluded.nf), kt = MAX(tage.kt, excluded.kt), sek = MAX(tage.sek, excluded.sek), anrufe = MAX(tage.anrufe, excluded.anrufe),
         p_eins = MAX(tage.p_eins, excluded.p_eins), p_ueb = MAX(tage.p_ueb, excluded.p_ueb),
         arten = excluded.arten, sims = excluded.sims, meldungen = tage.meldungen + 1, geaendert = excluded.geaendert`,
      z.k, z.tag, z.v, z.kanal, z.os, z.ges, z.dispo, z.pilot, z.flug, z.nf, z.kt, z.sek, z.anrufe, z.p_eins, z.p_ueb, z.arten, z.sims, jetzt,
    );
    // alte Tage löschen (selten)
    if (Math.random() < 0.02) this.sql.exec(`DELETE FROM tage WHERE tag < ?`, tagText(jetzt - GRENZEN.aufbewahrenTage * 86_400_000));
    this.cache = null;
    return { ok: true };
  }

  /** öffentliche Summen (zwischengespeichert, höchstens 1×/Stunde neu) */
  gesamt(jetzt = Date.now()) {
    if (this.cache && jetzt - this.cache.um < 3_600_000) return this.cache.d;
    const s = this.sql.exec(`SELECT SUM(ges) ges, SUM(dispo) dispo, SUM(flug) flug, SUM(nf) nf, SUM(kt) kt, SUM(sek) sek, SUM(p_eins) p_eins, SUM(p_ueb) p_ueb FROM tage`).toArray()[0] ?? {};
    const monat = tagText(jetzt).slice(0, 7);
    const spieler = this.sql.exec(`SELECT COUNT(DISTINCT k) n FROM tage WHERE substr(tag, 1, 7) = ?`, monat).toArray()[0]?.n ?? 0;
    const h = (x) => Math.round((x ?? 0) / 60);
    const d = {
      stundenGesamt: h(s.ges),
      stundenDisponiert: h(s.dispo),
      stundenGeflogen: h(s.flug),
      notfaelle: s.nf ?? 0,
      krankentransporte: s.kt ?? 0,
      ueberstellungen: s.sek ?? 0,
      pilotEinsaetze: (s.p_eins ?? 0) + (s.p_ueb ?? 0),
      spielerDiesenMonat: spieler,
      stand: new Date(jetzt).toISOString(),
    };
    this.cache = { um: jetzt, d };
    return d;
  }

  /** Auswertung für die Admin-Seite */
  auswertung(jetzt = Date.now()) {
    const vor = (tage) => tagText(jetzt - tage * 86_400_000);
    const monate = this.sql
      .exec(
        `SELECT substr(tag, 1, 7) monat, COUNT(DISTINCT k) spieler, SUM(ges) ges, SUM(dispo) dispo, SUM(pilot) pilot, SUM(flug) flug,
          SUM(nf) nf, SUM(kt) kt, SUM(sek) sek, SUM(anrufe) anrufe, SUM(p_eins) p_eins, SUM(p_ueb) p_ueb
         FROM tage GROUP BY monat ORDER BY monat DESC LIMIT 24`,
      )
      .toArray();
    const tage = this.sql
      .exec(`SELECT tag, COUNT(*) spieler, SUM(ges) ges, SUM(dispo) dispo, SUM(pilot) pilot, SUM(nf) nf, SUM(kt) kt, SUM(sek) sek FROM tage WHERE tag >= ? GROUP BY tag ORDER BY tag DESC`, vor(30))
      .toArray();
    const ab = vor(30);
    const gruppe = (spalte) => this.sql.exec(`SELECT ${spalte} wert, COUNT(DISTINCT k) spieler, SUM(ges) ges FROM tage WHERE tag >= ? GROUP BY ${spalte} ORDER BY spieler DESC`, ab).toArray();
    const anteil = (muster) => this.sql.exec(`SELECT COUNT(DISTINCT k) n FROM tage WHERE tag >= ? AND (',' || arten || ',') LIKE ?`, ab, `%,${muster},%`).toArray()[0]?.n ?? 0;
    const alle30 = this.sql.exec(`SELECT COUNT(DISTINCT k) n FROM tage WHERE tag >= ?`, ab).toArray()[0]?.n ?? 0;
    return {
      monate,
      tage,
      versionen: gruppe("v"),
      systeme: gruppe("os"),
      kanaele: gruppe("kanal"),
      letzte30: { spieler: alle30, pilot: anteil("pilot"), host: anteil("host"), gast: anteil("gast"), solo: anteil("solo") },
      hinweis: "Spieler = verschiedene Kennungen. Die Kennung wechselt jeden Monat – über Monatsgrenzen zählt ein Spieler doppelt.",
    };
  }
}

/** grobe Bremse gegen Fluten (nur im Speicher dieses Workers, keine IP wird gespeichert) */
const bremse = new Map();
function gebremst(ip, jetzt = Date.now()) {
  if (!ip) return false;
  const l = (bremse.get(ip) ?? []).filter((t) => jetzt - t < 60_000);
  l.push(jetzt);
  bremse.set(ip, l);
  if (bremse.size > 5000) bremse.clear();
  return l.length > 30;
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return json({}, 204, { "access-control-allow-methods": "GET, POST, OPTIONS" });
    const store = env.STATISTIK.get(env.STATISTIK.idFromName("haupt"));
    if (url.pathname === "/") return new Response("LeitWerk Statistik-Dienst", { headers: { "content-type": "text/plain; charset=utf-8" } });
    if (url.pathname === "/api/meldung" && request.method === "POST") {
      if (gebremst(request.headers.get("cf-connecting-ip"))) return json({ fehler: "Zu viele Anfragen" }, 429);
      const text = await request.text();
      if (text.length > 4000) return json({ fehler: "Zu groß" }, 413);
      let m;
      try {
        m = JSON.parse(text);
      } catch {
        return json({ fehler: "Kein JSON" }, 400);
      }
      const r = await store.melden(m);
      return json(r, r.fehler ? (r.fehler === "Zu viele Meldungen" ? 429 : 400) : 200);
    }
    if (url.pathname === "/api/gesamt" && request.method === "GET") return json(await store.gesamt(), 200, { "cache-control": "public, max-age=3600" });
    return json({ fehler: "Nicht gefunden" }, 404);
  },
};
