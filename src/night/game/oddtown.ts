// The board of the odd nights on the Night Plaza, behind the café on the way from the Hall to the gate: eight enamel signs, dark until their night has
// been mastered (data/oddnights). Walk up to it and it opens the page with the orders.
import { LAW_IDS, LAWS, type LawId } from "../data/oddnights";
import { TILE, type Prop } from "../world/map";
import { HUB_X0, HUB_Y0 } from "../world/hub";
import { mix } from "../gfx/pixel";
import { oddFrame, oddSign } from "../gfx/oddart";
import type { GpuLight } from "../gfx/gpu";
import type { Renderer } from "../gfx/renderer";
import type { Collision } from "../world/collision";
import type { Hub, HubSystem } from "./hub";
import type { Usable } from "./spots";

const W = 176, FOOT = 26;
export class OddTown implements HubSystem {
  readonly x = (HUB_X0 + 49.4) * TILE; readonly y = (HUB_Y0 + 28.6) * TILE;
  /** Set by the app: which nights are done, whether there is a night to take, and the page. */
  link: { done(): LawId[]; open(): void } | null = null;
  private t = 0; private look = 0; private lit = new Set<LawId>();
  constructor(private hub: Hub, col: Collision) { for (const s of [-1, 1]) col.stamp({ kind: "crate", variant: 0, x: this.x + s * (W / 2 - 10), y: this.y, w: 14, h: 8, r: 0 } as unknown as Prop, 1); }
  step(dt: number) { this.t += dt; if ((this.look -= dt) <= 0) { this.look = 0.8; this.lit = new Set(this.link?.done() ?? []); } }
  usables(add: (u: Usable) => void) {
    if (this.link) add({ id: "oddboard", x: this.x, y: this.y + 6, up: 106, reach: 50, name: "The Board", use: `Odd nights · ${this.lit.size} of ${LAW_IDS.length} signs burn`, hint: "Eight nights with a house rule of their own, one night for today and one for the week. Every goal you reach lights a sign here for good.", act: () => this.link!.open() });
  }
  private at(i: number): [number, number] { return [this.x - 63 + (i % 4) * 42, this.y - FOOT - 41 + Math.floor(i / 4) * 40]; }
  /** A tube that is not quite well: it goes out for a blink now and then. */
  private on(id: LawId, i: number) { return this.lit.has(id) && Math.sin(this.t * 1.3 + i * 5) > -0.985; }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    if (!r.onScreen(this.x, this.y - 50, 140)) return; const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), h = this.hub;
    add(this.y, () => { if (h.y < this.y && h.y > this.y - 122 && Math.abs(h.x - this.x) < W / 2 + 8) c.globalAlpha = 0.5; const f = oddFrame(); c.drawImage(f.img, X(this.x) - f.ax, Y(this.y) - f.ay); LAW_IDS.forEach((id, i) => { const s = oddSign(id, this.on(id, i)), [x, y] = this.at(i); c.drawImage(s.img, X(x) - s.ax, Y(y) - s.ay); }); c.globalAlpha = 1; });
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    if (!r.onScreen(this.x, this.y - 50, 170)) return; add({ x: this.x, y: this.y - 104, r: 92, color: "#ffdca0", a: 0.55 } as GpuLight);
    LAW_IDS.forEach((id, i) => { if (!this.on(id, i)) return; const [x, y] = this.at(i); add({ x, y: y - 18, r: 40, color: mix(LAWS[id].color, "#ffffff", 0.25), a: 0.7 } as GpuLight); });
  }
}
