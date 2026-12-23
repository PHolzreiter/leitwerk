/** EKG-Engine (12 Kanäle, 500 Hz, mV); gleicher seed = gleicher Patient */
export declare const LEADS: string[];
export declare function generateECG(
  fall: string,
  seed: number,
  opt?: { dur?: number; variant?: string; clean?: boolean; hf?: number },
): {
  fs: number;
  leads: Record<string, Float32Array>;
  qrs: { t: number; kind: string }[];
  meta: { hr?: number; pr?: number; qrs?: number; qt?: number; qtc?: number; axQRS?: number; device: string[] };
};
