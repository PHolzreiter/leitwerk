/** Fahrzeug aus dem Einsatz nehmen und Einsatz schließen – mit Rückfrage, wenn dabei ein Patient auf der Strecke bliebe. */
import { sim, type Einsatz, type SimFahrzeug } from "../sim/engine";
import { wahlDialog } from "./dialog";

const imGespraech = (e: Einsatz) => e.anruf?.status === "aktiv" || e.anruf?.status === "gehalten";
const dabei = (e: Einsatz) => e.fahrzeuge.map((id) => sim.state.fahrzeuge[id]).filter((x): x is SimFahrzeug => !!x && x.einsatzId === e.id);

/** Bleibt der Einsatz ohne dieses Fahrzeug leer, obwohl der Patient noch nicht versorgt ist? */
function patientWartet(e: Einsatz, fz: SimFahrzeug): boolean {
  if ((e.gs && !e.gs.aufgehoben) || e.gsKind || e.todFestgestellt || fz.status === "amZO") return false;
  if (e.patientWeg && e.patientWeg !== fz.id) return false;
  // im Gespräch bleibt der Einsatz ohnehin offen
  if (imGespraech(e)) return false;
  const anBord = sim.patientAnBord(fz);
  // wer nur diesen Transport begleitet, wird mit ihm frei
  return !dabei(e).some((x) => x.id !== fz.id && !(anBord && x.begleitet && x.status === "zumZO" && !sim.patientAnBord(x)));
}

/** Storno (noch unterwegs) bzw. Freigeben. false = der Spieler hat abgebrochen */
export async function fahrzeugFreigeben(fzId: string): Promise<boolean> {
  const fz = sim.state.fahrzeuge[fzId];
  const e = fz?.einsatzId ? sim.einsatz(fz.einsatzId) : undefined;
  if (!fz || !e) return false;
  const anBord = sim.patientAnBord(fz);
  let offen = false;
  if (patientWartet(e, fz)) {
    const w = await wahlDialog(
      anBord ? "Patient ist an Bord" : "Letztes Fahrzeug im Einsatz",
      `${anBord ? `${fz.funkrufname} hat den Patienten an Bord. ` : ""}Ohne ${fz.funkrufname} ist kein Fahrzeug mehr im Einsatz. Braucht der Patient noch Hilfe, lass den Einsatz offen und schick ein anderes Fahrzeug.`,
      [
        { id: "zu", label: "Einsatz abschließen", kind: "danger" },
        { id: "offen", label: "Einsatz offen lassen", kind: "primary" },
      ],
    );
    if (!w) return false;
    offen = w === "offen";
  } else if (anBord) {
    // Großeinsatz läuft noch: die Einsatzleitung schickt ein anderes Fahrzeug
    const gs = e.gsKind ? sim.einsatz(e.gsKind.parent)?.gs : null;
    const folge = gs && !gs.aufgehoben && gs.phase !== "ende" ? "muss ihn ein anderes Fahrzeug abholen" : "kommt er nicht im Krankenhaus an";
    const w = await wahlDialog("Patient ist an Bord", `${fz.funkrufname} hat den Patienten an Bord. Gibst du das Fahrzeug frei, ${folge}.`, [{ id: "ja", label: "Trotzdem freigeben", kind: "danger" }]);
    if (!w) return false;
  }
  // während der Rückfrage weitergelaufen: gilt nur noch, wenn es derselbe Einsatz ist
  const jetzt = sim.state.fahrzeuge[fzId];
  if (jetzt?.einsatzId !== e.id) return false;
  const unterwegs = jetzt.phase === "ausruecken" || jetzt.phase === "anfahrt" || jetzt.phase === "routing" || jetzt.phase === "suche";
  await sim.call(unterwegs ? "storno" : "entlasse", fzId, offen);
  return true;
}

/** Rückfrage vor „Einsatz schließen“: nur, wenn ein Patient an Bord ist, jemand vor Ort ist oder noch telefoniert wird */
export async function schliessenFragen(e: Einsatz): Promise<boolean> {
  const fzs = dabei(e);
  const an = fzs.filter((x) => sim.patientAnBord(x)).map((x) => x.funkrufname);
  const da = fzs.filter((x) => x.status === "amBO").map((x) => x.funkrufname);
  const gruende = [
    an.length ? `${an.join(", ")} ${an.length > 1 ? "haben" : "hat"} einen Patienten an Bord.` : "",
    da.length ? `${da.join(", ")} ${da.length > 1 ? "sind" : "ist"} noch vor Ort.` : "",
    imGespraech(e) ? "Das Gespräch mit dem Anrufer läuft noch." : "",
  ].filter(Boolean);
  if (!gruende.length) return true;
  const folge = [fzs.length ? "rücken alle Fahrzeuge ein" : "", imGespraech(e) ? "ist das Gespräch zu Ende" : ""].filter(Boolean).join(" und ");
  return !!(await wahlDialog("Einsatz schließen?", `${gruende.join(" ")} Schließt du den Einsatz, ${folge}.`, [{ id: "ja", label: "Ja, schließen", kind: "danger" }]));
}
