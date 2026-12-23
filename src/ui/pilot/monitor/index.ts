/** Patientenmonitor am PC: der gemeinsame Baustein (monitor.js) mit Typen, Geräuschen und Lautstärke des Programms */
import "./monitor.js";
import type { EkgKurven } from "../ekg/ekgKurven";
import type { PatientWerte } from "../patientWerte";

export interface MonitorDaten {
  /** Zustand (wechselt bei jeder Änderung) */
  id: string;
  /** Patient */
  pid: string;
  w: PatientWerte;
  wer: string;
  datum: string; ausw: boolean;
  uhr: string;
}
export interface Monitor {
  el: HTMLElement;
  toene: string[];
  pieps: number;
  setzen(d: MonitorDaten): void;
  ekg(k: EkgKurven): void;
  ekgId(): string;
  uhr(t: string): void;
  zu(): void;
  ende(): void;
}
interface Bauer {
  bauen(o: { ton?: { pumpe: string; drucker: string }; laut?: () => number; bilder?: number; druck?: number; eben?: HTMLElement }): Monitor;
}

export function monitorBauen(laut: () => number): Monitor {
  const b = (window as unknown as { LWMonitor: Bauer }).LWMonitor;
  return b.bauen({ ton: { pumpe: "/klang/monitor_pumpe.wav", drucker: "/klang/monitor_drucker.wav" }, laut });
}
