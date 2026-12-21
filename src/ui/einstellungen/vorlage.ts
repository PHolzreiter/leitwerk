/**
 * Vorlage der Einstellungsseiten (gemeinsam für Hauptmenü und Spielmenü):
 * seiten.html (Reiter, Suche, Seitenliste, Zeilen) mit den eigenen Bausteinen aus zusatz.html.
 */
import seiten from "./seiten.html?raw";
import zusatz from "./zusatz.html?raw";
import css from "./seiten.css?raw";

export const seitenVorlage = seiten.replace("<!--ZUSATZZEILEN-->", zusatz);
export const seitenCss = css;

/**
 * Nur der Zeilenblock einer Seite (für die Einführung, 1.0.3): dieselbe Darstellung wie in den Einstellungen,
 * aber mit eigenen Schlüsseln (ezRows/ezRowsCls), damit beide gleichzeitig im Menü stehen können.
 */
function zeilenBlock(): string {
  const start = seitenVorlage.indexOf('<div class="{{rowsCls}}">');
  const ende = seitenVorlage.indexOf('<sc-if value="{{page.kannStd}}"');
  if (start < 0 || ende < start) return "";
  return seitenVorlage.slice(start, ende).trim().replace("{{rowsCls}}", "{{ezRowsCls}}").replace('list="{{rows}}"', 'list="{{ezRows}}"');
}

/** Platzhalter <!--EINSTELLUNGSSEITEN--> (und <!--EINFUEHRUNGSZEILEN-->) in einer Vorlage ersetzen */
export function mitSeiten(vorlage: string): string {
  return vorlage.replace("<!--EINSTELLUNGSSEITEN-->", seitenVorlage).replace("<!--EINFUEHRUNGSZEILEN-->", zeilenBlock());
}
