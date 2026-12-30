// The last step before the colours of a figure are set (owner 23.12.: "as if everything were smeared, the details are not
// shaded enough"). It works on the steps of the ramps, not on colours, so it stays pixel art: stray single pixels go into the
// surface round them, and wherever one part stands in front of another there is a drawn line on the one behind and light on
// the one in front. The fighters (gfx/rig) and the figures of the open world (gfx/walker_rig) share it.
export type Sheet = { w: number; h: number; m: Uint8Array; part: Uint16Array; z: Float32Array; em: Uint32Array; step: Int8Array; top: (mat: number) => number };
/** near: how far a part of another stuff has to stand out to get a line; same: the same for one of the same stuff (strands, folds). */
export function crisp(s: Sheet, near: number, same: number, calm = false): Uint8Array {
  const { w, h, m, part, z, em, step } = s, line = new Uint8Array(w * h), was = step.slice(), nb = [-1, 1, -w, w];
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!m[i] || em[i]) continue; const v = was[i]; let alike = 0, n = 0, lo = 99, hi = -1;
    if (was[i - 1] === v && m[i - 1] === m[i] && part[i - 1] === part[i] && !em[i - 1]) continue; // one like it is enough
    for (const d of nb) { const q = i + d; if (m[q] !== m[i] || part[q] !== part[i] || em[q]) continue; n++; if (was[q] === v) alike++; if (was[q] < lo) lo = was[q]; if (was[q] > hi) hi = was[q]; }
    if (n >= 3 && !alike) step[i] = v > hi ? hi : v < lo ? lo : Math.round((lo + hi) / 2);
  }
  if (calm) quiet(s);
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, own = part[i]; if (!m[i] || (part[i - 1] === own && part[i + 1] === own && part[i - w] === own && part[i + w] === own)) continue; let behind = false, over = false, fold = false;
    for (const d of nb) { const q = i + d; if (!m[q] || part[q] === part[i]) continue; const dz = z[q] - z[i], own = m[q] === m[i], lim = own ? same : near; if (own && calm) { if (dz >= lim) fold = true; continue; } if (dz >= lim) behind = true; else if (-dz >= lim && (d === -1 || d === -w)) over = true; }
    if (behind) line[i] = 1; else if (fold) step[i] = Math.max(0, step[i] - 1); else if (over) step[i] = Math.min(s.top(m[i]), step[i] + 1);
  }
  // A sliver that would be nothing but line keeps its colour: a finger, a strap, a strand.
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!line[i]) continue; let own = 0;
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { const q = i + v * w + u; if (q !== i && m[q] && part[q] === part[i] && line[q] !== 1) own++; }
    if (!own) line[i] = 2;
  }
  return line;
}
/** Large quiet patches: a shade that covers no more than a pixel or two goes into the patches round it. Two rounds, so that a
 *  patch has a clean edge. Parts of the same stuff (the locks of a head of hair) count as one surface. */
function quiet(s: Sheet) {
  const { w, h, m, em, step } = s, n8 = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1], n = new Uint8Array(8), was = new Int8Array(step.length), stir = new Uint8Array(step.length);
  for (let round = 0; round < 2; round++) {
    was.set(step);
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x, own = m[i], here = was[i]; if (!own || em[i] || (round && !stir[i])) continue; // the second time only where the first one has changed something
      let kin = 0; for (let k = 0; k < 8 && kin < 3; k++) { const q = i + n8[k]; if (was[q] === here && m[q] === own && !em[q]) kin++; } if (kin > 2) continue; // nearly all of them stay as they are
      n.fill(0); let all = 0;
      for (const d of n8) { const q = i + d; if (m[q] !== m[i] || em[q]) continue; all++; n[was[q]]++; }
      if (all < 4 || n[was[i]] > 2) continue; let best = was[i]; for (let k = 0; k < 8; k++) if (n[k] > n[best]) best = k; if (best === here) continue; step[i] = best; if (!round) { stir[i] = 1; for (const d of n8) stir[i + d] = 1; }
    }
  }
}
/** The colour of a line: the deepest shade of the stuff it lies on, half way to ink. */
export const lineOf = (v: number): [number, number, number] => [((v & 255) + 0x14) >> 1, (((v >>> 8) & 255) + 0x0e) >> 1, (((v >>> 16) & 255) + 0x22) >> 1];
/** More room between light and shadow. */
export const harder = (t: number) => 0.5 + (t - 0.5) * 1.22;
/** Black cloth at night still has a moonlit side: the light steps of a very dark ramp move towards a cool blue, its shadows stay.
 *  Without that a dark coat is one flat patch and no line can be seen on it. */
export function nightCloth(ramp: number[]): number[] {
  const n = ramp.length, v = ramp[Math.min(n - 1, 3)], l = ((v & 255) * 0.3 + ((v >>> 8) & 255) * 0.59 + ((v >>> 16) & 255) * 0.11) / 255; if (n < 5 || l > 0.27) return ramp;
  const much = Math.min(1, (0.27 - l) / 0.12), cool = [0x9a, 0x9c, 0xd8], k = [0, 0, 0.1, 0.24, 0.4, 0.54];
  return ramp.map((c, i) => { const t = (k[Math.min(5, Math.round((i / (n - 1)) * 5))] ?? 0) * much, f = (s: number, w: number) => Math.round(((c >>> s) & 255) * (1 - t) + w * t); return ((c & 0xff000000) | (f(16, cool[2]) << 16) | (f(8, cool[1]) << 8) | f(0, cool[0])) >>> 0; });
}
