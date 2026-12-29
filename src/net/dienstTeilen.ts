/**
 * Mehrspieler: Dienstgrad, Tage und die drei besten Abzeichen für die anderen in der Runde.
 * Nur mit verbundenem Discord-Konto und nur, solange „Dienstgrad anderen zeigen“ an ist. Geheime Erfolge sind nie dabei.
 */
import { kurzfassung } from "../konto/dienstgrade.js";
import { onKonto, konto } from "./kontoSpeicher";
import { kontoProfil } from "./kontoWerte";
import { mp } from "./mehrspieler";

export function dienstAktualisieren(): void {
  const p = konto()?.profil?.zeigen === false ? null : kontoProfil();
  mp.dienstSetzen(p && { kurz: kurzfassung(p), bild: p.bild ?? null });
}

export function dienstTeilenStarten(): void {
  onKonto(dienstAktualisieren);
  dienstAktualisieren();
}
