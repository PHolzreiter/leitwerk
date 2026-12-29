/**
 * LeitWerk Ticket-Dienst – Admin-Seite (nur für Paul)
 *
 * Liegt hinter Cloudflare Access (Anmeldung mit GitHub). Die Seite prüft das Access-Token selbst
 * (Signatur, Audience, Ablauf) – ohne gültiges Token oder Passwort ist alles gesperrt.
 * Alternativ: Secret ADMIN_PASSWORT (Anmeldung mit Benutzer „admin“).
 *
 *   GET   /                      → Seite
 *   GET   /api/tickets?status=&art=
 *   GET   /api/tickets/:nr
 *   PATCH /api/tickets/:nr       {status?, version?, antwort?}
 *   DELETE /api/tickets/:nr
 *   GET   /api/tickets/:nr/anhang?name=
 *   GET   /api/fragen/anzahl     offene Fragen von der Website (Reiter „Fragen“)
 *   GET   /api/hilfe             (alle, auch abgeschaltete)
 *   PUT   /api/hilfe             [{id, titel, text, art, aktiv}]
 *   GET   /api/fortschritt       (alle, auch ausgeblendete)
 *   PUT   /api/fortschritt       [{id, titel, text, stand, prozent, aktiv}]
 *   GET   /api/statistik         anonyme Spielstatistik (Worker „statistik“, über RPC)
 */

import { SEITE } from "./seite.js";

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

function b64url(s) {
  s = s.replace(/-/g, "+").replace(/_/g, "/");
  while (s.length % 4) s += "=";
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}

let schluessel = { zeit: 0, keys: [] };
async function accessKeys(team) {
  if (Date.now() - schluessel.zeit < 3_600_000 && schluessel.keys.length) return schluessel.keys;
  const r = await fetch(`https://${team}/cdn-cgi/access/certs`);
  const j = await r.json();
  schluessel = { zeit: Date.now(), keys: j.keys ?? [] };
  return schluessel.keys;
}

/** Access-Token (JWT, RS256) prüfen */
export async function accessGueltig(token, team, aud) {
  if (!token || !team || !aud) return false;
  const teile = token.split(".");
  if (teile.length !== 3) return false;
  let kopf;
  let inhalt;
  try {
    kopf = JSON.parse(new TextDecoder().decode(b64url(teile[0])));
    inhalt = JSON.parse(new TextDecoder().decode(b64url(teile[1])));
  } catch {
    return false;
  }
  if (kopf.alg !== "RS256") return false;
  const auds = Array.isArray(inhalt.aud) ? inhalt.aud : [inhalt.aud];
  if (!auds.includes(aud)) return false;
  if (!inhalt.exp || inhalt.exp * 1000 < Date.now()) return false;
  if (inhalt.iss && inhalt.iss !== `https://${team}`) return false;
  const jwk = (await accessKeys(team)).find((k) => k.kid === kopf.kid);
  if (!jwk) return false;
  const key = await crypto.subtle.importKey("jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  return crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(teile[2]), new TextEncoder().encode(`${teile[0]}.${teile[1]}`));
}

async function gleich(a, b) {
  const h = async (x) => new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(x)));
  const [x, y] = await Promise.all([h(a), h(b)]);
  let d = 0;
  for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i];
  return d === 0;
}

async function berechtigt(request, env) {
  const token = request.headers.get("cf-access-jwt-assertion");
  if (token && (await accessGueltig(token, env.ACCESS_TEAM, env.ACCESS_AUD).catch(() => false))) return true;
  const pw = env.ADMIN_PASSWORT;
  const auth = request.headers.get("authorization") ?? "";
  if (pw && auth.startsWith("Basic ")) {
    const [u, p] = atob(auth.slice(6)).split(":");
    if (u === "admin" && (await gleich(p ?? "", pw))) return true;
  }
  return false;
}

const VORSPANN = "/tickets/admin";

export default {
  async fetch(request, env) {
    if (!(await berechtigt(request, env))) {
      const eingerichtet = !!(env.ACCESS_TEAM && env.ACCESS_AUD) || !!env.ADMIN_PASSWORT;
      if (!eingerichtet) return new Response("Die Admin-Seite ist noch nicht eingerichtet (Cloudflare Access oder ADMIN_PASSWORT fehlt).", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
      return new Response("Kein Zugang", { status: 401, headers: { "content-type": "text/plain; charset=utf-8", ...(env.ADMIN_PASSWORT ? { "www-authenticate": 'Basic realm="LeitWerk Tickets"' } : {}) } });
    }
    const url = new URL(request.url);
    // Auch erreichbar unter leitwerk.org/tickets/admin (Route in wrangler.toml): Vorspann abschneiden
    if (url.pathname === VORSPANN) return Response.redirect(`${url.origin}${VORSPANN}/${url.search}`, 301);
    if (url.pathname.startsWith(`${VORSPANN}/`)) url.pathname = url.pathname.slice(VORSPANN.length);
    else if (url.pathname.startsWith(VORSPANN)) return json({ fehler: "Nicht gefunden" }, 404);
    const store = env.TICKETS.get(env.TICKETS.idFromName("haupt"));
    const m = url.pathname.match(/^\/api\/tickets\/(\d+)(\/anhang)?$/);
    if (url.pathname === "/" && request.method === "GET") return new Response(SEITE, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } });
    if (url.pathname === "/api/tickets" && request.method === "GET") return json(await store.liste({ status: url.searchParams.get("status") || undefined, art: url.searchParams.get("art") || undefined }));
    if (m && m[2] && request.method === "GET") {
      const name = url.searchParams.get("name") ?? "";
      const inhalt = await store.anhang(Number(m[1]), name);
      if (inhalt === null) return json({ fehler: "nicht gefunden" }, 404);
      const datei = name.replace(/"/g, "");
      const art = url.searchParams.has("ansehen") ? "inline" : "attachment";
      // Bilder und Aufnahmen liegen als Base64 – als echte Datei ausliefern (Vorschau im Ticket)
      const endung = (name.match(/\.([a-z0-9]+)$/i)?.[1] ?? "").toLowerCase();
      const mime = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", wav: "audio/wav" }[endung];
      if (mime) {
        const bin = Uint8Array.from(atob(inhalt), (c) => c.charCodeAt(0));
        return new Response(bin, { headers: { "content-type": mime, "content-disposition": `${art}; filename="${datei}"`, "x-content-type-options": "nosniff", "cache-control": "private, max-age=3600" } });
      }
      return new Response(inhalt, { headers: { "content-type": "text/plain; charset=utf-8", "content-disposition": `${art}; filename="${datei}"`, "x-content-type-options": "nosniff" } });
    }
    if (m && request.method === "GET") {
      const t = await store.ticket(Number(m[1]));
      return t ? json(t) : json({ fehler: "nicht gefunden" }, 404);
    }
    if (m && request.method === "PATCH") return json(await store.setze(Number(m[1]), await request.json()));
    if (m && request.method === "DELETE") return json(await store.loesche(Number(m[1])));
    if (url.pathname === "/api/fragen/anzahl" && request.method === "GET") return json({ offen: await store.offeneFragen() });
    if (url.pathname === "/api/hilfe" && request.method === "GET") return json(await store.hilfe(true));
    if (url.pathname === "/api/hilfe" && request.method === "PUT") return json(await store.hilfeSpeichern(await request.json()));
    if (url.pathname === "/api/fortschritt" && request.method === "GET") return json(await store.fortschritt(true));
    if (url.pathname === "/api/statistik" && request.method === "GET") {
      if (!env.STATISTIK) return json({ fehler: "Statistik-Dienst nicht verbunden" }, 503);
      return json(await env.STATISTIK.get(env.STATISTIK.idFromName("haupt")).auswertung());
    }
    if (url.pathname === "/api/fortschritt" && request.method === "PUT") return json(await store.fortschrittSpeichern(await request.json()));
    return json({ fehler: "Nicht gefunden" }, 404);
  },
};
