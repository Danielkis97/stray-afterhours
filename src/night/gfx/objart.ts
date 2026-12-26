// The small pictures of what the gangs have put up in the city: for the list beside the map, for the tips and for the arrow
// that leads to a radio. And what one sees of a radio that is on the air: rings off its speakers, and a sign at the edge.
import type { Run } from "../game/run";
import type { Objective } from "../game/types";
import type { Renderer } from "./renderer";
import { pen, surface } from "./surface";

export type ObKind = "hideout" | "radio" | "mortar" | "mark";
/** `far`: nobody has found it yet, only its shape is there. `near`: found. `done`: dealt with. */
export type ObState = "far" | "near" | "done";
const O = "#0b0a16", PAL: Record<string, string> = { o: O, s: "#8a94ac", S: "#d8e0f0", r: "#ff4a5a", p: "#ff4fd8", w: "#ffc0f0", b: "#8a6448", B: "#b98a5c", d: "#5a3e30", g: "#ffd25c", G: "#fff0b0", k: "#3a2410", t: "#5a7044", T: "#8ea86c", y: "#c8a040", a: "#a89a70", A: "#d8cca0" };
const ART: Record<ObKind, string[]> = {
  radio: ["p....r....p", "..p.oSo.p..", "p.p.oSo.p.p", "p.p.oSo.p.p", "..p.oso.p..", "p...oso...p", "...os.so...", "...osSso...", "..os...so..", "..osSSSso..", ".ooooooooo."],
  mortar: ["......ooo..", ".....oTTTo.", ".....oTTo..", "....otTo...", "...otTo....", "...otto.oo.", "..ooto.oyo.", ".oAAooAAoo.", "oAaaAAaaAAo", "oaaoaaoaaao", ".ooooooooo."],
  hideout: ["...........", ".ooooooooo.", "oBBBBBBBBBo", "obbbbbbbbbo", "oddoGGGoddo", "oBBogkgoBBo", "obbogggobbo", "obbbooobbbo", "oBBBBBBBBBo", "obddddddbbo", ".ooooooooo."],
  mark: ["...o...", "..oGo..", ".oGggo.", "oGgggyo", ".oggyo.", "..oyo..", "...o..."],
};
const TICK = ["......oo", ".....oGo", "oo..oGo.", "oGooGo..", ".oGGo...", "..oo...."];
const made = new Map<string, HTMLCanvasElement>();
/** One of them, 11 by 11, a landmark 7 by 7. `tint` colours a landmark. A radio nobody has found is still heard: its waves are there. */
export function obSprite(kind: ObKind, state: ObState, tint = ""): HTMLCanvasElement {
  const key = `${kind}${state}${tint}`; let s = made.get(key); if (s) return s;
  s = surface(ART[kind][0].length, ART[kind].length); const c = pen(s);
  ART[kind].forEach((l, y) => [...l].forEach((ch, x) => {
    const q = PAL[ch]; if (!q) return; const wave = kind === "radio" && ch === "p"; if (wave && state === "done") return;
    c.fillStyle = state === "far" && !wave ? (ch === "o" ? "#4d5274" : "#23263c") : state === "done" && kind !== "mark" ? (ch === "o" ? O : "#4a4e64") : tint && ch === "g" ? tint : q; c.fillRect(x, y, 1, 1);
  }));
  if (state === "done" && kind !== "mark") TICK.forEach((l, y) => [...l].forEach((ch, x) => { if (ch !== ".") { c.fillStyle = ch === "o" ? O : "#ffd25c"; c.fillRect(x + 3, y + 5, 1, 1); } }));
  made.set(key, s); return s;
}
const urls = new Map<string, string>();
export function obPic(kind: ObKind, state: ObState, tint = ""): string { const key = `${kind}${state}${tint}`; let u = urls.get(key); if (!u) urls.set(key, (u = obSprite(kind, state, tint).toDataURL())); return u; }

/** The radio on the air that is closest, and how far it is. */
export function nearestRadio(run: Run): { o: Objective; d: number } | null {
  let best: { o: Objective; d: number } | null = null; if (run.indoors) return null;
  for (const o of run.objectives) if (o.kind === "radio" && !o.done) { const d = Math.hypot(o.x - run.px, o.y - run.py); if (!best || d < best.d) best = { o, d }; }
  return best;
}
const MAST = 74, REACH = 34;
/** Rings off every mast in view, and at the edge of the picture an arrow with a small radio in it to the nearest one. Not while a boss is about. */
export function radioSigns(c: CanvasRenderingContext2D, r: Renderer, run: Run, t: number) {
  if (run.indoors) return;
  for (const o of run.objectives) {
    if (o.kind !== "radio" || o.done || !r.onScreen(o.x, o.y - 40, 70)) continue; const x = Math.round(o.x - r.ox), y = Math.round(o.y - r.oy) - MAST + 6;
    for (let i = 0; i < 3; i++) {
      const p = (t * 0.55 + i / 3) % 1, R = 7 + p * REACH, wide = 0.75; c.fillStyle = p < 0.35 ? "#ffc0f0" : p < 0.7 ? "#ff4fd8" : "#8a2a9a";
      for (const s of [-1, 1]) for (let a = -wide, n = Math.ceil(R * 1.6), k = 0; k <= n; k++, a += (wide * 2) / n) if (p < 0.7 || k % 2) c.fillRect(Math.round(x + s * Math.cos(a) * R), Math.round(y + Math.sin(a) * R), p < 0.5 ? 2 : 1, 1);
    }
  }
  const n = run.boss || run.arena ? null : nearestRadio(run); if (!n || r.onScreen(n.o.x, n.o.y - 30, 0)) return;
  // On a ring around the middle and not at the very edge: there lie the map, the bars and the tips.
  const cx = r.w / 2, cy = r.h / 2, a = Math.atan2(n.o.y - 30 - (r.oy + cy), n.o.x - (r.ox + cx)), x = Math.round(cx + Math.cos(a) * r.w * 0.385), y = Math.round(cy + Math.sin(a) * r.h * (a > 0 ? 0.27 : 0.33));
  c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#16121f"; c.beginPath(); c.moveTo(9, 0); c.lineTo(-5, -7); c.lineTo(-5, 7); c.closePath(); c.fill(); c.fillStyle = "#ff4fd8"; c.beginPath(); c.moveTo(7, 0); c.lineTo(-4, -5); c.lineTo(-4, 5); c.closePath(); c.fill(); c.restore();
  const bx = Math.round(x - Math.cos(a) * 16), by = Math.round(y - Math.sin(a) * 16), beat = Math.floor(t * 2.4) % 2;
  c.fillStyle = "#16121f"; c.fillRect(bx - 7, by - 8, 15, 16); c.fillRect(bx - 8, by - 7, 17, 14); c.fillStyle = beat ? "#ff4fd8" : "#8a2a9a"; c.fillRect(bx - 6, by - 8, 13, 1); c.fillRect(bx - 6, by + 7, 13, 1); c.fillRect(bx - 8, by - 6, 1, 12); c.fillRect(bx + 8, by - 6, 1, 12);
  c.drawImage(obSprite("radio", "near"), bx - 5, by - 5);
}
