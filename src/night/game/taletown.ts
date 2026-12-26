// The story of the game in the town (data/tale): who has something to say now that another stroke hangs in the bell, and
// what is different in Lowbell since they said it. The person stands where they always stand, with a golden mark; the talk
// itself is the one of all stories (game/quests, ui/journal). Cosmetic only: nothing here touches a run.
import { hungOf, toldOf } from "../data/bell";
import { FOLK } from "../data/folk";
import { CHAPTERS, TOWN, VISITS, type Chapter } from "../data/tale";
import type { Say } from "../data/quests";
import { emptyWorld } from "../world/places";
import { TILE, type Prop } from "../world/map";
import { HUB_X0, HUB_Y0 } from "../world/hub";
import { bossRig, RIG_FOOT } from "../gfx/bossrig";
import { bigButton, chalkLine, flowerJar, paperStar, rentSign, teaTable, tollLamp } from "../gfx/taleart";
import type { GpuLight } from "../gfx/gpu";
import type { Renderer } from "../gfx/renderer";
import type { Collision } from "../world/collision";
import type { Hub, HubSystem } from "./hub";
import type { Profile } from "./loot";
import type { Usable } from "./spots";

export const TALE_COLOR = "#ffd25c";
/** The chapter somebody wants to tell now, one after the other. */
export function dueChapter(p: Profile, hung = hungOf(p)): Chapter | null {
  const c = CHAPTERS[toldOf(p)]; if (!c) return null;
  return (c.stroke ? hung.includes(c.stroke) : hung.filter((n) => n < 12).length >= c.need) ? c : null;
}
/** What is said, with the one line that depends on how far one has climbed. */
export const sayOf = (c: Chapter, hung: number[]): Say[] => c.late && hung.includes(13) ? c.say.map((s, i) => (i === c.late![0] ? c.late![1] : s)) : c.say;
/** It has been listened to. */
export function tellChapter(p: Profile): Chapter | null {
  const c = dueChapter(p); if (!c) return null; const n = toldOf(p) + 1; (p.bell ??= {}).told = n;
  const seen = (p.world ??= emptyWorld()).seen; for (let i = 1; i <= n; i++) if (!seen.includes(`f:tale${i}`)) seen.push(`f:tale${i}`); return c;
}
for (const d of FOLK) { d.lines.push(...(TOWN[d.id] ?? [])); d.round.push(...(VISITS[d.id] ?? [])); }

const PERPETUA = ["I am only resting. I have been only resting for a hundred years, but never sitting down.", "You take milk. You always take milk. ... You would not remember that.", "Listen to it. A quarter turn too much, every night. That is where the extra minutes are from.", "The city? It winds itself now and then. Things do, if one lets them."];
const BEAM = 118;
export class TaleTown implements HubSystem {
  due: Chapter | null = null; told = 0; hung: number[] = [];
  /** Set by the app: the save, and the slip of paper that says that somebody wants a word. */
  link: { profile(): Profile; call(c: Chapter): void } | null = null;
  private t = 0; private look = 0; private called = -1; private word = 0; private bx: number; private by: number;
  readonly snail = { x: (HUB_X0 + 50.6) * TILE, y: (HUB_Y0 + 9.6) * TILE };
  constructor(private hub: Hub, private col: Collision) { this.bx = hub.bell.x; this.by = hub.bell.y; }
  private stamped = false;
  refresh() {
    const p = this.link?.profile(); if (!p) return; this.told = toldOf(p); this.hung = hungOf(p); this.due = dueChapter(p, this.hung);
    if (this.told >= 5 && !this.stamped) { this.stamped = true; this.col.stamp({ kind: "crate", variant: 0, x: this.snail.x, y: this.snail.y, w: 74, h: 12, r: 0 } as unknown as Prop, 1); this.col.stamp({ kind: "crate", variant: 0, x: this.snail.x + 62, y: this.snail.y + 8, w: 30, h: 8, r: 0 } as unknown as Prop, 1); }
    if (this.due && this.called !== this.told) { this.called = this.told; this.link!.call(this.due); }
  }
  step(dt: number) { this.t += dt; if ((this.look -= dt) <= 0) { this.look = 0.6; this.refresh(); } }
  usables(add: (u: Usable) => void) {
    if (this.told >= 5) add({ id: "perpetua", x: this.snail.x + 10, y: this.snail.y + 14, up: 9999, reach: 46, quiet: true, name: "Perpetua", use: "is only resting", hint: PERPETUA[this.word], act: () => {} });
  }
  /** Where the lamps hang: thirteen on a line between the two lamp posts in front of the bell. */
  private lamp(i: number): [number, number] { const k = (i + 0.5) / 13, x = this.bx - 100 + k * 200, sway = Math.sin(this.t * 0.9 + i * 0.7) * 0.8; return [Math.round(x + sway), (HUB_Y0 + 11) * TILE - 62 + Math.round((1 - (2 * k - 1) ** 2) * 13)]; }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    const n = this.told; if (!n) return; const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), h = this.hub, bx = this.bx, by = this.by;
    if (r.onScreen(bx, by - 40, 260)) {
      const line = (HUB_Y0 + 11) * TILE; add(line, () => { c.fillStyle = "#1a1220"; let px = X(bx - 104), py = Y(line - 62); for (let i = 0; i <= 104; i++) { const k = i / 104, x = X(bx - 104 + k * 208), y = Y(line - 62 + Math.round((1 - (2 * k - 1) ** 2) * 13)); c.fillRect(Math.min(px, x), Math.min(py, y), Math.abs(x - px) + 1, Math.abs(y - py) + 1); px = x; py = y; } for (let i = 0; i < 13; i++) { const [x, y] = this.lamp(i), s = tollLamp(this.hung.includes(i + 1)); c.drawImage(s.img, X(x) - s.ax, Y(y) - s.ay); } });
      const under = h.y < by + 2 && h.y > by - 150 && Math.abs(h.x - bx) < 92, pale = () => { c.globalAlpha = under ? 0.5 : 1; };
      if (n >= 2) add(by + 0.4, () => { pale(); for (let i = 0; i < 13; i++) { const x = bx - 66 + i * 11, y = by - BEAM - 6 + Math.round(Math.abs(Math.sin((i / 4) * Math.PI)) * 5), s = i % 2 ? bigButton(i >> 1) : paperStar(i >> 1), sw = Math.round(Math.sin(this.t * 1.1 + i)); c.fillStyle = "#e8d8b8"; if (i < 12) c.fillRect(X(x), Y(y) - 1, 11, 1); c.drawImage(s.img, X(x) - s.ax + sw, Y(y) - s.ay); } c.globalAlpha = 1; });
      if (n >= 3) add(by + 0.5, () => { pale(); const s = chalkLine(); c.drawImage(s.img, X(bx - 60) - s.ax, Y(by - 41) - s.ay); c.globalAlpha = 1; });
      if (n >= 4) add(by + 0.5, () => { pale(); const s = rentSign(); c.save(); c.translate(X(bx + 61), Y(by - 52)); c.drawImage(s.img, -s.ax, -s.ay); c.restore(); c.globalAlpha = 1; });
      if (n >= 6) [[-34, 63], [-24, 67], [25, 66], [35, 62], [-44, 60]].forEach(([dx, dy], i) => add(by + dy, () => { const s = flowerJar(i); c.drawImage(s.img, X(bx + dx) - s.ax, Y(by + dy) - s.ay); }));
    }
    const q = this.snail; if (n >= 5 && r.onScreen(q.x, q.y - 50, 130)) {
      add(q.y, () => { const g = bossRig("winder", 0)!.frame("idle", Math.floor(this.t * 3) % 8); c.save(); if (h.y < q.y && h.y > q.y - 120 && Math.abs(h.x - q.x) < 60) c.globalAlpha = 0.5; c.translate(X(q.x), Y(q.y)); c.drawImage(g, -RIG_FOOT.x, -RIG_FOOT.y); c.restore(); });
      add(q.y + 8, () => { const s = teaTable(); c.drawImage(s.img, X(q.x + 62) - s.ax, Y(q.y + 8) - s.ay); for (let i = 0; i < 6; i++) { const u = (this.t * 0.4 + i / 6) % 1; c.globalAlpha = 0.5 * (1 - u); c.fillStyle = "#f4ecff"; c.fillRect(X(q.x + 72 + Math.sin(u * 7 + i) * 2), Y(q.y - 22 - u * 16), 1, 2); } c.globalAlpha = 1; });
    }
    if (n >= 5 && Math.hypot(h.x - q.x, h.y - q.y) > 260) this.word = Math.floor(this.t / 9) % PERPETUA.length; // another word on every visit
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    if (!this.told) return; if (r.onScreen(this.bx, this.by + 40, 260)) for (let i = 0; i < 13; i++) if (this.hung.includes(i + 1)) { const [x, y] = this.lamp(i); add({ x, y: y + 9, r: 34, color: "#ffc860", a: 0.62 + Math.sin(this.t * 7 + i * 2) * 0.05 } as GpuLight); }
    if (this.told >= 5 && r.onScreen(this.snail.x, this.snail.y, 130)) add({ x: this.snail.x + 30, y: this.snail.y - 40, r: 92, color: "#ffd8a0", a: 0.75 } as GpuLight);
  }
}
