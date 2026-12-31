/**
 * Großeinsatz (ab NF5): eigener Reiter mit Bereitstellungsraum, Lagemeldung, Patientenliste (je Patient buchen),
 * Voraviso an die Krankenhäuser und den Kräften am Berufungsort und im Bereitstellungsraum.
 * Inhalt aus dem Entwurf: src/ui/fenster/grosseinsatz. Dazu geht beim Start der Funk auf (Sprechgruppe Großeinsatz).
 */
import { sim } from "../../sim/engine";
import { el } from "../dom";
import { grosseinsatzFenster } from "../fenster/grosseinsatz";
import { panelOeffnen, panelZeigen, registriere, woOffen, type PanelKontext } from "../ws/arbeitsplatz";
import { IST_HAUPT } from "../ws/bus";
import { klingeltFuerMich, meinGespraech } from "./telefon";

export { grosseinsaetze } from "../fenster/grosseinsatz";

function grosseinsatz(ctx: PanelKontext) {
  const root = el("div", { class: "pl gs-ew-panel" });
  let titel = "";
  let badge: boolean | null = null;
  const f = grosseinsatzFenster(root, {
    titel: (t) => {
      if (t !== titel) ctx.setzeTitel((titel = t));
    },
    badge: (an) => {
      if (an !== badge) ctx.setzeBadge((badge = an) ? "!" : null, "warn");
    },
  });
  let wartet = false;
  const aus = sim.onChange(() => {
    if (wartet) return;
    wartet = true;
    setTimeout(() => {
      wartet = false;
      f.zeichnen();
    }, 500);
  });
  return {
    el: root,
    dispose: () => {
      aus();
      f.entfernen();
    },
  };
}

registriere({ komponente: "grosseinsatz", titel: "Großeinsatz", info: "Großschadensfall: Bereitstellungsraum, Lagemeldung, Patienten buchen, Voraviso", bereich: "rechts", erstellen: grosseinsatz });

// Ein Großeinsatz beginnt: Reiter Großeinsatz und Funk gehen auf (einmal je Einsatz). Mitten in einem Gespräch (oder solange ein
// Anruf wartet) kommt der Reiter nur dazu und zeigt „!“ – nach vorne kommt er danach, die Abfrage bleibt vorne.
const telefonGehtVor = (): boolean => !!meinGespraech() || klingeltFuerMich();
const geoeffnet = new Set<string>();
const nachher = new Set<string>();
sim.onChange(() => {
  if (!IST_HAUPT) return;
  for (const e of sim.state.einsaetze) {
    if (!e.gs || e.gs.aufgehoben || e.gsKind || e.zustand === "abgeschlossen" || geoeffnet.has(e.id)) continue;
    geoeffnet.add(e.id);
    nachher.add(e.id);
    if (telefonGehtVor() && !woOffen("grosseinsatz")) panelOeffnen("grosseinsatz", { inaktiv: true });
  }
  if (!nachher.size || telefonGehtVor()) return;
  const offen = [...nachher].some((id) => {
    const e = sim.einsatz(id);
    return !!e?.gs && !e.gs.aufgehoben && e.zustand !== "abgeschlossen";
  });
  nachher.clear();
  if (!offen) return;
  setTimeout(() => {
    // ein Funkgerät für alle Gruppen: die Großeinsatz-Gruppe kommt dort dazu
    panelZeigen("funk");
    panelZeigen("grosseinsatz");
  }, 50);
});
