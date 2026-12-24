// Head and shoulders of somebody, for everything that shows a face beside words: the people behind the counters, the board,
// the Shelter, papers. Painted by the same painter as the figures in the street, but larger and with a face of its own
// (gfx/walker_bigface), so it is the same person, only nearer.
import { FOLK_LOOKS, NPC_LOOKS } from "./walker_folk";
import { buildOf, paintBones, stanceOf, WANIMS, type Look } from "./walker";
import { bones, wpose, type WPose } from "./walker_pose";
import { PITCH } from "./walker_rig";
import { Pix } from "./pixel";

export const BUST = 48;
const ZOOM = 1.3, X = 23, HIGH = 78, MID = 51, HAIR = MID - 13, TIP = 4;
/** Services of the town and who stands there: the names of the stations work as well as the names of the people. */
const AT: Record<string, string> = { board: "fixer", mirror: "barber", depths: "gatekeeper", arena: "gatekeeper", statue: "curator", workshop: "tinker", locker: "banker", stash: "banker", shelter: "fennel" };
export const lookOf = (id: string): Look | undefined => { const k = AT[id] ?? id; return (NPC_LOOKS as Record<string, Look>)[k] ?? (FOLK_LOOKS as Record<string, Look>)[k]; };

export type Mien = "calm" | "blink" | "talk";
export function bustPix(a: Look, mien: Mien = "calm", i = 0): Pix {
  const B = buildOf(a), p: WPose = { ...wpose("idle", i % WANIMS.idle.n, stanceOf(a) === "crossed" ? "crossed" : "easy"), turn: -0.42, hyaw: 0.12, glance: 0, hy: -1.5, hz: -0.4, swx: -0.5, wind: 0.4, blink: mien === "blink" ? 1 : 0, mo: mien === "talk" ? 1 : 0 };
  if (a.layers.stoop) { p.lean = (p.lean ?? 0) + 0.1; }
  const bn = bones(p, B, "side"), all = paintBones({ ...a, layers: { ...a.layers, held: "none" } }, bn, BUST + 2, HIGH, X + 1 - bn.H[0] * ZOOM, MID - (bn.H[1] + bn.H[2] * PITCH) * ZOOM, 0, undefined, ZOOM);
  // High hats and long ears push the head down a little. What still does not fit is made shorter between its tip and the
  // hair, by whole rows, so that nobody loses the ends of their ears.
  let top = 0; while (top < HIGH - 1 && !all.data.subarray(top * all.w, (top + 1) * all.w).some((v) => v >>> 24 > 200)) top++;
  const y0 = Math.max(MID - 33, Math.min(MID - 25, top - 1)), over = Math.max(0, y0 - top + 1), tip = top + TIP, long = HAIR - tip, out = new Pix(BUST, BUST);
  const row = (y: number) => { const q = y + y0; if (!over || q >= HAIR) return q; const k = y - 1; return k < TIP ? top + k : tip + Math.round(((k - TIP) * long) / (long - over)); };
  for (let y = 0; y < BUST; y++) { const q = row(y); if (q >= 0 && q < HIGH) for (let x = 0; x < BUST; x++) out.data[y * BUST + x] = all.data[q * all.w + x + 1]; }
  return out;
}
const kept = new WeakMap<Look, Map<string, HTMLCanvasElement>>();
const picture = (a: Look, mien: Mien) => { let m = kept.get(a); if (!m) kept.set(a, (m = new Map())); let c = m.get(mien); if (!c) m.set(mien, (c = bustPix(a, mien).canvas())); return c; };

/** A canvas of its own, BUST x BUST pixels, clear behind the figure. It blinks now and then for as long as it is on the page. */
export function bustOf(a: Look): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = c.height = BUST; c.className = "px"; const x = c.getContext("2d")!;
  const show = (m: Mien) => { x.clearRect(0, 0, BUST, BUST); x.drawImage(picture(a, m), 0, 0); };
  show("calm");
  const live = () => { if (!c.isConnected) return; show("blink"); setTimeout(() => show("calm"), 130); setTimeout(live, 2600 + Math.random() * 3800); };
  setTimeout(live, 1500 + Math.random() * 2000); return c;
}
/** The bust of somebody of the town: an id of data/npcs or data/folk, or the station they stand at ("board", "shelter" ...). */
export function bust(id: string): HTMLCanvasElement { return bustOf(lookOf(id) ?? NPC_LOOKS.merchant); }
