/** Bevor das laufende Spiel endet (Hauptmenü, Beenden, Update): sichern, und nachfragen, wenn das nicht geht. */
import { mp } from "../net/mehrspieler";
import { jetztSichern } from "../net/spielstand";
import { confirmDialog } from "./dialog";

/** false = nicht weitermachen. folge: „Beendest du LeitWerk jetzt“ – was dann weg ist, wird ergänzt */
export async function sichernOderFragen(folge: string, trotzdem: string): Promise<boolean> {
  try {
    await jetztSichern();
    return true;
  } catch (e) {
    console.warn("Sichern", e);
    // Mitspieler: Das Spiel liegt beim Host
    if (mp.status.rolle === "client") return true;
    const grund = String((e as Error)?.message ?? e).replace(/^Error:\s*/, "");
    return confirmDialog("Sichern hat nicht geklappt", `${grund} ${folge}, ist alles seit dem letzten Speichern weg.`, trotzdem, true);
  }
}
