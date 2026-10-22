import { Collision } from "../world/collision";
import { generateHub, type Station } from "../world/hub";
import type { CityMap, Prop } from "../world/map";
import type { Renderer } from "../gfx/renderer";
import { propSprite } from "../gfx/props";
import { avatarAtlas, AV_FOOT, AV_W, type Appearance, type View } from "../gfx/avatar";
import { ctxText } from "../gfx/font";

// The local, single-player Undercity. No other players are simulated.
export class Hub {
  readonly map: CityMap;
  readonly stations: Station[];
  private col: Collision;
  x: number; y: number;
  view: View = "front";
  flip = false;
  moving = false;
  t = 0;
  near: Station | null = null;
  arrival = 0;
  constructor(public look: Appearance) {
    const h = generateHub();
    this.map = h.map;
    this.stations = h.stations;
    this.col = new Collision(this.map);
    this.x = this.map.spawn.x;
    this.y = this.map.spawn.y;
  }
  // Put the player back at the portal after a run, with an arrival flash.
  arriveAtPortal() {
    const p = this.stations.find((s) => s.id === "portal")!;
    this.x = p.x; this.y = p.y + 30; this.view = "front"; this.arrival = 1;
  }
  step(dt: number, mx: number, my: number) {
    this.t += dt;
    this.arrival = Math.max(0, this.arrival - dt);
    const l = Math.hypot(mx, my);
    this.moving = l > 0.1;
    if (this.moving) {
      if (Math.abs(mx) > Math.abs(my) * 0.8) { this.view = "side"; this.flip = mx < 0; }
      else this.view = my < 0 ? "back" : "front";
      const sp = 95 * dt;
      const pos = { x: this.x, y: this.y };
      this.col.move(pos, (mx / Math.max(1, l)) * sp, (my / Math.max(1, l)) * sp, 6);
      this.x = pos.x; this.y = pos.y;
    }
    this.near = null;
    let best = 44;
    for (const s of this.stations) { const d = Math.hypot(s.x - this.x, s.y + 6 - this.y); if (d < best) { best = d; this.near = s; } }
  }
  draw(r: Renderer, dt: number) {
    r.follow(this.x, this.y - 12);
    r.ground();
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const list: { y: number; draw: () => void }[] = [];
    for (const p of this.map.props) {
      if (!r.onScreen(p.x, p.y, 80)) continue;
      const s = propSprite(p as Prop);
      list.push({ y: p.y, draw: () => c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)) });
    }
    const atlas = avatarAtlas(this.look)[this.view];
    const frames = this.moving ? atlas.run : atlas.idle;
    const img = frames[Math.floor(this.t * (this.moving ? 10 : 4)) % frames.length];
    list.push({ y: this.y, draw: () => {
      c.fillStyle = "#0b0c1688";
      c.beginPath(); c.ellipse(X(this.x), Y(this.y), 8, 3, 0, 0, Math.PI * 2); c.fill();
      c.save(); c.translate(X(this.x), Y(this.y) - AV_FOOT); if (this.flip) c.scale(-1, 1); c.drawImage(img, -AV_W / 2, 0); c.restore();
    } });
    list.sort((a, b) => a.y - b.y);
    for (const d of list) d.draw();
    // Station labels float above each prop; the nearest one pulses.
    for (const s of this.stations) {
      const near = this.near === s, w = s.label.length * 4;
      const y = Y(s.y) - (s.id === "portal" ? 66 : 44) + (near ? Math.round(Math.sin(this.t * 6)) : 0);
      ctxText(c, s.label.toUpperCase(), X(s.x) - w / 2 + 1, y + 1, "#16121f");
      ctxText(c, s.label.toUpperCase(), X(s.x) - w / 2, y, near ? "#ffd25c" : "#c8c0d8");
    }
    const lights = this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)).map((l) => ({ ...l, a: 0.95 }));
    const portal = this.stations.find((s) => s.id === "portal")!;
    lights.push({ x: portal.x, y: portal.y - 22, r: 90 + Math.sin(this.t * 3) * 10, color: "#c39bff", a: 1 });
    lights.push({ x: this.x, y: this.y - 12, r: 80, color: "#b8c4ff", a: 0.5 });
    r.lighting("#5a6290", lights);
    // Swirl inside the portal, drawn after lighting so it glows.
    c.globalCompositeOperation = "lighter";
    for (let i = 0; i < 3; i++) {
      c.globalAlpha = 0.35;
      c.strokeStyle = ["#c39bff", "#ff4fd8", "#5af0ff"][i];
      c.lineWidth = 2;
      c.beginPath();
      c.ellipse(X(portal.x), Y(portal.y) - 22, 10 - i * 2, 15 - i * 3, 0, this.t * (2 + i) , this.t * (2 + i) + 4);
      c.stroke();
    }
    if (this.arrival > 0) { c.globalAlpha = this.arrival; c.drawImage(r.glow("#c39bff", 60), X(this.x) - 60, Y(this.y) - 72); }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    r.vignette();
    r.present();
    void dt;
  }
}
