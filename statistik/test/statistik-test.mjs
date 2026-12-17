// Test des Statistik-Dienstes ohne Cloudflare: Durable Object mit node:sqlite nachgebaut.
// Aufruf: node --experimental-sqlite statistik/test/statistik-test.mjs
import { register } from "node:module";
import { DatabaseSync } from "node:sqlite";

register(
  "data:text/javascript," +
    encodeURIComponent(`export async function resolve(s, c, n) { if (s === "cloudflare:workers") return { url: "data:text/javascript,export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }", shortCircuit: true }; return n(s, c); }`),
);

const { default: dienst, StatistikStore, GRENZEN, tagText } = await import("../src/index.js");

let fehler = 0;
const check = (ok, text) => {
  console.log(`${ok ? "OK    " : "FEHLER"} ${text}`);
  if (!ok) fehler++;
};

function fakeSql() {
  const db = new DatabaseSync(":memory:");
  return {
    exec(q, ...b) {
      const st = db.prepare(q);
      const lesen = /^\s*(SELECT|WITH)/i.test(q) || /RETURNING/i.test(q);
      const rows = lesen ? st.all(...b) : (st.run(...b), []);
      return { toArray: () => rows, one: () => rows[0] };
    },
  };
}
const store = new StatistikStore({ storage: { sql: fakeSql() } }, {});
const env = { STATISTIK: { idFromName: () => "haupt", get: () => store } };
const anfrage = (pfad, body, ip = "1.2.3.4") =>
  new Request(`https://statistik.test${pfad}`, { method: body ? "POST" : "GET", headers: { "content-type": "application/json", "cf-connecting-ip": ip }, body: body ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined });

const heute = tagText(Date.now());
const m = (k, extra = {}) => ({ k, tag: heute, v: "1.0.2-beta", kanal: "beta", os: "win", min: { ges: 120, dispo: 90, pilot: 20, flug: 10 }, n: { nf: 5, kt: 2, sek: 1, anrufe: 6, pEins: 1, pUeb: 0 }, arten: ["solo", "pilot"], sims: ["msfs"], ...extra });
const K1 = "a".repeat(24);
const K2 = "b".repeat(24);

let r = await dienst.fetch(anfrage("/api/meldung", m(K1)), env);
check(r.status === 200 && r.headers.get("access-control-allow-origin") === "*", `Meldung angenommen (${r.status})`);
// gleicher Tag noch einmal mit mehr Minuten → ersetzt, zählt nicht doppelt
r = await dienst.fetch(anfrage("/api/meldung", m(K1, { min: { ges: 180, dispo: 100, pilot: 20, flug: 10 } })), env);
await dienst.fetch(anfrage("/api/meldung", m(K2, { os: "mac", arten: ["host"], sims: [] })), env);
const zeilen = store.sql.exec(`SELECT * FROM tage ORDER BY k`).toArray();
check(zeilen.length === 2 && zeilen[0].ges === 180 && zeilen[0].meldungen === 2, `eine Zeile je Kennung und Tag (${zeilen.length}, ges ${zeilen[0]?.ges})`);
check(!Object.keys(zeilen[0]).some((s) => /ip|name|ort/i.test(s)), "keine IP/Namen/Orte in der Tabelle");

const abgelehnt = async (b, was) => {
  const x = await dienst.fetch(anfrage("/api/meldung", b, "5.5.5.5"), env);
  check(x.status >= 400, `abgelehnt: ${was} (${x.status})`);
};
await abgelehnt(m("xyz"), "Kennung falsch");
await abgelehnt(m(K1, { tag: "2020-01-01" }), "Tag zu alt");
await abgelehnt(m(K1, { tag: "morgen" }), "Tag kein Datum");
await abgelehnt("{kaputt", "kein JSON");
await abgelehnt("x".repeat(5000), "zu groß");

// Werte gekappt
await dienst.fetch(anfrage("/api/meldung", m("c".repeat(24), { min: { ges: 99999, dispo: 99999, pilot: -5, flug: 3 }, n: { nf: 1e9 }, arten: ["boese", "pilot"], os: "amiga" }), "6.6.6.6"), env);
const c = store.sql.exec(`SELECT * FROM tage WHERE k = ?`, "c".repeat(24)).toArray()[0];
check(c.ges === GRENZEN.minutenProTag && c.dispo === c.ges && c.pilot === 0 && c.flug === 0 && c.nf === GRENZEN.anzahlProTag && c.arten === "pilot" && c.os === "?", "Werte gekappt und bereinigt");

// Grenze je Kennung und Tag
const K3 = "d".repeat(24);
for (let i = 0; i < GRENZEN.meldungenProKennungUndTag; i++) store.melden(m(K3));
check(!!store.melden(m(K3)).fehler, "höchstens 60 Meldungen je Kennung und Tag");

// Bremse je Adresse (nur im Speicher)
let gebremst = false;
for (let i = 0; i < 40; i++) if ((await dienst.fetch(anfrage("/api/meldung", m("kaputt"), "7.7.7.7"), env)).status === 429) gebremst = true;
check(gebremst, "Bremse bei vielen Anfragen von einer Adresse");

// öffentliche Summen
r = await dienst.fetch(anfrage("/api/gesamt"), env);
const g = await r.json();
check(r.status === 200 && g.spielerDiesenMonat === 4 && g.notfaelle > 0 && g.stundenGesamt > 0, `gesamt: ${g.spielerDiesenMonat} Spieler, ${g.stundenGesamt} h, ${g.notfaelle} Notfälle`);

// Auswertung (Admin)
const a = store.auswertung();
check(a.monate.length === 1 && a.monate[0].spieler === 4 && a.letzte30.pilot >= 1 && a.letzte30.solo >= 1 && a.systeme.some((s) => s.wert === "mac"), `Auswertung: ${a.monate[0]?.spieler} Spieler, Pilot ${a.letzte30.pilot}, Solo ${a.letzte30.solo}`);

console.log(fehler ? `\n${fehler} FEHLER` : "\nalles grün");
process.exit(fehler ? 1 : 0);
