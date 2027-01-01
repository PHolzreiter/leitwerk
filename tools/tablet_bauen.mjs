// Baut src-tauri/src/efb.html (Tablet im Hubschrauber) aus src/ui/pilot/tablet/.
//   node tools/tablet_bauen.mjs            schreiben
//   node tools/tablet_bauen.mjs --pruefen  nur prüfen, ob die gebaute Datei zu den Quellen passt (Fehlercode 1, wenn nicht)
// Der Browser im Simulator (Coherent GT) ist alt. Deshalb: JavaScript → ES5, CSS-Variablen fest eingesetzt, „abstand“ → Ränder,
// inset → left/right/top/bottom, dazu -webkit-. Was der alte Browser nicht kann, bricht den Bau ab.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import ts from "typescript";

const wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const quelle = path.join(wurzel, "src/ui/pilot/tablet");
const ziel = path.join(wurzel, "src-tauri/src/efb.html");
const lies = (f) => fs.readFileSync(path.join(quelle, f), "utf8");
const WEBKIT = /^(flex|flex-.*|order|justify-content|align-(items|self|content)|transform|transform-origin|transition|animation)$/;

function css(name) {
  const w = postcss.parse(lies("kern.css") + "\n" + lies(name + ".css")), v = {};
  w.walkRules(":root", (r) => { r.walkDecls(/^--/, (d) => { v[d.prop] = d.value; }); r.remove(); });
  w.walkComments((c) => { c.remove(); });
  w.walkDecls((d) => {
    d.value = d.value.replace(/var\((--[\w-]+)\)/g, (_, k) => { if (!(k in v)) throw new Error(`${name}.css: ${k} fehlt in :root`); return v[k]; });
    if (d.prop === "transition") d.value = d.value.trim();
  });
  w.walkDecls("inset", (d) => { d.replaceWith(...["left", "right", "top", "bottom"].map((prop) => ({ prop, value: d.value }))); });
  w.walkDecls("abstand", (d) => {
    const r = d.parent, neu = postcss.rule({ selectors: r.selectors.map((s) => s + ">*+*") });
    neu.append({ prop: "margin-left", value: d.value }); r.after(neu); d.remove(); if (!r.nodes.length) r.remove();
  });
  w.walkAtRules("keyframes", (a) => { a.before(a.clone({ name: "-webkit-keyframes" })); });
  w.walkDecls((d) => {
    if (d.prop === "display" && d.value === "flex") d.before({ prop: "display", value: "-webkit-flex", important: d.important });
    else if (WEBKIT.test(d.prop)) d.before({ prop: "-webkit-" + d.prop, value: d.value.replace(/\btransform\b/g, "-webkit-transform"), important: d.important });
  });
  const aus = w.toString().replace(/\s*\n\s*/g, "\n").trim();
  for (const verboten of [/var\(/, /calc\(/, /:has\(/, /:is\(/, /:where\(/, /[;{]\s*((?:row-|column-)?gap|inset|place-[a-z]+|aspect-ratio|abstand)\s*:/, /display\s*:\s*(inline-grid|grid|contents)/, /(fit|min|max)-content/, /-webkit-line-clamp/, /(min|max|clamp)\(/]) {
    const m = aus.match(verboten); if (m) throw new Error(`${name}: ${m[0]} kann der Browser im Simulator nicht`);
  }
  // eine Taste selbst kann im alten Browser kein flex: weder über „button“ noch über eine ihrer Klassen
  const tasten = {}; for (const f of ["kern.js", name + ".js"]) for (const t of lies(f).matchAll(/<button [^>]*?class="([^"$]*)/g)) for (const k of t[1].split(/\s+/)) if (k.length > 1) tasten[k] = 1;
  w.walkRules((r) => {
    if (r.selectors.some((s) => { const l = s.split(/[\s>+]+/).pop() || ""; return !/:(before|after)/.test(l) && (/^button/.test(l) || (!/^[a-z]/.test(l) && (l.match(/\.[\w-]+/g) || []).some((k) => tasten[k.slice(1)]))); }) && r.some((d) => d.prop === "display" && /flex/.test(d.value))) throw new Error(`${name}: ${r.selector} ist flex`);
  });
  return aus;
}

function js() {
  const q = ["kern.js", "standard.js", "avionik.js"].map(lies).join("\n") + "\nK.los();\n";
  const r = ts.transpileModule(q, { reportDiagnostics: true, compilerOptions: { target: ts.ScriptTarget.ES5, module: ts.ModuleKind.ESNext, removeComments: true, newLine: ts.NewLineKind.LineFeed, ignoreDeprecations: "5.0" } });
  const f = (r.diagnostics || []).filter((d) => d.category === ts.DiagnosticCategory.Error);
  if (f.length) throw new Error(ts.flattenDiagnosticMessageText(f[0].messageText, "\n"));
  const aus = r.outputText.replace(/<\/(script)/gi, "<\\/$1");
  const m = aus.match(/=>|\blet |\bconst |`|\b(fetch|Promise|Symbol|Map|Set|URLSearchParams)\s*\(|\.(append|prepend|replaceWith|closest|includes|padStart|padEnd|replaceAll|findIndex|find|flat|flatMap|remove)\(|Object\.(values|entries)|Number\.is|Array\.from|\bPromise\b|PointerEvent|pointer(down|up|move)|querySelectorAll\([^)]*\)\.forEach/);
  if (m) throw new Error(`JavaScript: „${m[0]}“ kann der Browser im Simulator nicht`);
  return aus.trim();
}

const teile = { "/*CSS-STANDARD*/": css("standard"), "/*CSS-AVIONIK*/": css("avionik"), "/*JS*/": js() };
let html = lies("seite.html");
for (const k in teile) html = html.replace(k, () => teile[k]);
if (process.argv.includes("--pruefen")) {
  if (fs.readFileSync(ziel, "utf8") !== html) { console.log("FEHLER: efb.html passt nicht zu src/ui/pilot/tablet/, bitte node tools/tablet_bauen.mjs"); process.exit(1); }
  console.log("efb.html ist aktuell");
} else { fs.writeFileSync(ziel, html); console.log(`efb.html gebaut, ${Math.round(html.length / 1024)} KB`); }
