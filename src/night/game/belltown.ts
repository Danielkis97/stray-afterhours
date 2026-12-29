// The belfry at the head of the Hall: the bell of Lowbell hangs there in as many pieces as have come home, the loose ones
// lie at its foot, and in front of it stands the thirteenth plinth, empty until somebody has earned it.
import { goldStrokes, homeStrokes, loose, toldOf } from "../data/bell";
import { TILE, type Prop } from "../world/map";
import { HUB_X0, HUB_Y0 } from "../world/hub";
import { belfry, bellSprite, clapper, plinthArt, strokeMedal, swingBell } from "../gfx/bellart";
import { pen, surface } from "../gfx/surface";
import { figureNow, WK_FOOT, WK_W } from "../gfx/walker";
import type { GpuLight } from "../gfx/gpu";
import type { Renderer } from "../gfx/renderer";
import type { Cue } from "../core/audio";
import type { Collision } from "../world/collision";
import type { Hub, HubSystem } from "./hub";
import type { Profile } from "./loot";
import type { Usable } from "./spots";

const R = 32, BEAM = 118;
export class BellTown implements HubSystem {
  readonly x = (HUB_X0 + 60) * TILE; readonly y = (HUB_Y0 + 5) * TILE;
  readonly plinth = { x: this.x, y: this.y + 58 };
  /** Set by the app: the save, the panel and the sound. */
  link: { profile(): Profile; open(): void; play(c: Cue): void } | null = null;
  private t = 0; private look = 0; private swing = 0; private speed = 0; private rings: number[] = [];
  private home: number[] = []; private gold: number[] = []; private left: number[] = [];
  constructor(private hub: Hub, col: Collision) {
    for (const [x, y, w, h] of [[this.x - 60, this.y, 34, 12], [this.x + 60, this.y, 34, 12], [this.plinth.x, this.plinth.y, 42, 14]]) col.stamp({ kind: "crate", variant: 0, x, y, w, h, r: 0 } as unknown as Prop, 1);
  }
  get hung() { return this.home.filter((n) => !this.left.includes(n)); }
  /** One stroke: the bell swings, and rings of light go out over the roofs. */
  toll() { this.struck++; this.speed += 5.2; this.rings.push(0); this.link?.play("gong"); }
  /** How often it has struck since the town was entered: with every stroke its light goes over the land (gfx/moonlight). */
  struck = 0;
  refresh() { const p = this.link?.profile(); if (!p) return; this.home = homeStrokes(p); this.gold = goldStrokes(p); this.left = loose(p); }
  step(dt: number) {
    this.t += dt; if ((this.look -= dt) <= 0) { this.look = 0.6; this.refresh(); }
    this.speed += (-this.swing * 14 - this.speed * 0.55) * dt; this.swing = Math.max(-1, Math.min(1, this.swing + this.speed * dt * 0.8)); if (Math.abs(this.swing) + Math.abs(this.speed) < 0.02) { this.swing = 0; this.speed = 0; }
    this.rings = this.rings.map((r) => r + dt).filter((r) => r < 2.2);
  }
  usables(add: (u: Usable) => void) {
    if (!this.link) return; const n = this.home.length, left = this.left.length, mine = this.home.includes(13);
    add({ id: "bell", x: this.x, y: this.y + 22, up: 54, reach: 40, name: "The Bell", use: left ? `Hang ${left === 1 ? "a stroke" : `${left} strokes`} back in` : n === 13 ? "Listen" : `${n} of 13 strokes are home`, hint: "Thirteen Tollkeepers took it apart, a stroke each. Whatever you bring back hangs here, and opens something.", act: () => { this.toll(); this.link!.open(); } });
    add({ id: "plinth13", x: this.plinth.x, y: this.plinth.y + 8, up: 9999, reach: 34, quiet: true, name: mine ? "The Thirteenth Keeper" : "The empty plinth", use: mine ? "looks familiar" : `${13 - n} ${n === 12 ? "stroke" : "strokes"} to go`, hint: mine && toldOf(this.link.profile()) >= 6 ? "HERE STANDS WHOEVER WAS AWAKE. The letters are a little crooked. Rascal did them himself." : mine ? "They finally knew what to carve. The ears are a little too big. They always are." : "It belongs to whoever brings all thirteen back. Nobody has carved a name yet.", act: () => {} });
  }
  private seen(r: Renderer) { return r.onScreen(this.x, this.y - 40, 190); }
  things(r: Renderer, add: (y: number, draw: () => void) => void) {
    if (!this.seen(r)) return; const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy), x = X(this.x), y = Y(this.y), h = this.hub;
    const under = h.y < this.y + 2 && h.y > this.y - 150 && Math.abs(h.x - this.x) < 92;
    add(this.y, () => {
      const f = belfry(), b = bellSprite(R, { hung: this.hung, gold: this.gold }), top = y - BEAM - 1, far = 9; if (under) c.globalAlpha = 0.5;
      c.drawImage(f.img, x - f.ax, y - f.ay); clapper(c, x + Math.round(this.swing * -far * 0.7), top + b.h + 1, 5); swingBell(c, b.img, x - (b.w >> 1), top, this.swing, far); c.globalAlpha = 1;
    });
    this.left.slice(0, 7).forEach((n, i) => { const lx = this.x + (i % 2 ? 1 : -1) * (18 + Math.floor(i / 2) * 9), ly = this.y + 10 + (i % 3) * 5; add(ly, () => { const bob = Math.round(Math.sin(this.t * 2 + i) * 1.5); c.fillStyle = "#00000055"; c.fillRect(X(lx) - 8, Y(ly) - 1, 16, 3); c.drawImage(strokeMedal(n, "home"), X(lx) - 15, Y(ly) - 32 + bob); }); });
    const p = this.plinth, named = this.home.includes(13); add(p.y, () => {
      const s = plinthArt(named); c.drawImage(s.img, X(p.x) - s.ax, Y(p.y) - s.ay);
      if (named) { const me = figureNow(h.look, "front", "idle", 0); c.drawImage(statue(me), X(p.x) - (WK_W >> 1), Y(p.y) - 20 - WK_FOOT); }
    });
  }
  lights(r: Renderer, add: (l: GpuLight) => void) {
    if (!this.seen(r)) return; const k = this.home.length / 13;
    add({ x: this.x, y: this.y - 84, r: 70 + k * 50 + Math.abs(this.swing) * 30, color: "#ffcf7a", a: 0.35 + k * 0.6 } as GpuLight); if (this.left.length) add({ x: this.x, y: this.y + 6, r: 60, color: "#ffd98a", a: 0.8 } as GpuLight);
    if (this.home.includes(13)) add({ x: this.plinth.x, y: this.plinth.y - 40, r: 56, color: "#fff0c8", a: 0.8 } as GpuLight);
  }
  glow(r: Renderer) {
    if (!this.seen(r) || !this.rings.length) return; const c = r.ctx, x = Math.round(this.x - r.ox), y = Math.round(this.y - 74 - r.oy);
    for (const q of this.rings) { const R = 30 + q * 110; c.globalAlpha = Math.max(0, 0.7 * (1 - q / 2.2)); c.fillStyle = "#ffe9a8"; const n = Math.round(R * 1.1); for (let i = 0; i < n; i++) { if (i % 3 === 0) continue; const a = (i / n) * Math.PI * 2; c.fillRect(Math.round(x + Math.cos(a) * R), Math.round(y + Math.sin(a) * R * 0.8), 2, 2); } } c.globalAlpha = 1;
  }
}
/** Somebody in stone: the same picture in seven greys with warm light from the lamps. */
const stones = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>(), GREY = [[24, 20, 38], [52, 46, 74], [86, 80, 112], [122, 116, 146], [160, 152, 176], [200, 190, 204], [240, 230, 226]];
function statue(img: HTMLCanvasElement) {
  let c = stones.get(img); if (c) return c; c = surface(img.width, img.height); const x = pen(c); x.drawImage(img, 0, 0); const d = x.getImageData(0, 0, c.width, c.height);
  for (let i = 0; i < d.data.length; i += 4) { if (!d.data[i + 3]) continue; const v = (d.data[i] * 0.35 + d.data[i + 1] * 0.45 + d.data[i + 2] * 0.2) / 255, g = GREY[Math.min(6, Math.floor(Math.pow(v, 0.8) * 7))]; d.data[i] = g[0]; d.data[i + 1] = g[1]; d.data[i + 2] = g[2]; }
  x.putImageData(d, 0, 0); stones.set(img, c); return c;
}
