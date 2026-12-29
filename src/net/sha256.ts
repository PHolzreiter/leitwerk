/** SHA-256 eines Textes als Hex. Eigene Fassung, weil crypto.subtle nicht in jedem Programmfenster verfügbar ist. */
const primzahlen = (n: number): number[] => {
  const p: number[] = [];
  for (let x = 2; p.length < n; x++) if (p.every((q) => x % q)) p.push(x);
  return p;
};
const bruch = (x: number): number => ((x - Math.floor(x)) * 2 ** 32) | 0;
const K = primzahlen(64).map((p) => bruch(Math.cbrt(p)));
const START = primzahlen(8).map((p) => bruch(Math.sqrt(p)));
const rot = (x: number, n: number): number => (x >>> n) | (x << (32 - n));

export function sha256Hex(text: string): string {
  const roh = new TextEncoder().encode(text);
  const daten = new Uint8Array(((roh.length + 72) >> 6) << 6);
  daten.set(roh);
  daten[roh.length] = 0x80;
  const sicht = new DataView(daten.buffer);
  sicht.setUint32(daten.length - 8, Math.floor(roh.length / 2 ** 29));
  sicht.setUint32(daten.length - 4, roh.length << 3);
  const h = [...START];
  const w = new Int32Array(64);
  for (let o = 0; o < daten.length; o += 64) {
    for (let i = 0; i < 64; i++) {
      if (i < 16) w[i] = sicht.getInt32(o + i * 4);
      else {
        const a = w[i - 15];
        const b = w[i - 2];
        w[i] = w[i - 16] + w[i - 7] + (rot(a, 7) ^ rot(a, 18) ^ (a >>> 3)) + (rot(b, 17) ^ rot(b, 19) ^ (b >>> 10));
      }
    }
    let [a, b, c, d, e, f, g, x] = h;
    for (let i = 0; i < 64; i++) {
      const t1 = (x + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
      [x, g, f, e, d, c, b, a] = [g, f, e, (d + t1) | 0, c, b, a, (t1 + t2) | 0];
    }
    [a, b, c, d, e, f, g, x].forEach((v, i) => (h[i] = (h[i] + v) | 0));
  }
  return h.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}
