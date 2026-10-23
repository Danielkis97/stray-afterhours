import { Collision } from "../world/collision";
import { generateHub, type Station } from "../world/hub";
import type { CityMap, Prop } from "../world/map";
import type { Renderer } from "../gfx/renderer";
import { propSprite } from "../gfx/props";
import { avatarAtlas, AV_FOOT, AV_W, type Appearance, type View } from "../gfx/avatar";
import { speciesAtlas, SPECIES_IDS, SP_W, SP_FOOT, type SpeciesId } from "../gfx/species";
import { CLASSES, type ClassId } from "../data/content";
import { ctxText } from "../gfx/font";

// Townsfolk: NPC Strays that wander between walk points. They are scenery, never fake players.
type Npc = { sp: SpeciesId; x: number; y: number; tx: number; ty: number; wait: number; t: number; flip: boolean; moving: boolean };

// The Undercity, single-player for now: your avatar, the stations and the townsfolk.
export class Hub {
  readonly map: CityMap;
  readonly stations: Station[];
  private col: Collision;
  private walk: { x: number; y: number }[];
  npcs: Npc[] = [];
  x: number; y: number;
  view: View = "front";
  flip = false;
  moving = false;
  t = 0;
  near: Station | null = null;
  arrival = 0;
  // Set by the app: which species can be played, and which one is selected.
  unlocked = new Set<string>();
  selected: string = "cat";
  constructor(public look: Appearance) {
    const h = generateHub();
    this.map = h.map;
    this.stations = h.stations;
    this.walk = h.walk;
    this.col = new Collision(this.map);
    this.x = this.map.spawn.x;
    this.y = this.map.spawn.y;
    for (let i = 0; i < 26; i++) {
      const p = this.walk[(i * 5) % this.walk.length];
      this.npcs.push({ sp: SPECIES_IDS[(i * 7) % SPECIES_IDS.length], x: p.x + (i % 3) * 10, y: p.y, tx: p.x, ty: p.y, wait: Math.random() * 3, t: Math.random() * 10, flip: false, moving: false });
    }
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
      const sp = 105 * dt;
      const pos = { x: this.x, y: this.y };
      this.col.move(pos, (mx / Math.max(1, l)) * sp, (my / Math.max(1, l)) * sp, 6);
      this.x = pos.x; this.y = pos.y;
    }
    this.near = null;
    let best = 40;
    for (const s of this.stations) { const d = Math.hypot(s.x - this.x, s.y + 6 - this.y); if (d < best) { best = d; this.near = s; } }
    for (const n of this.npcs) this.stepNpc(n, dt);
  }
  private stepNpc(n: Npc, dt: number) {
    n.t += dt;
    if (n.wait > 0) { n.wait -= dt; n.moving = false; return; }
    const dx = n.tx - n.x, dy = n.ty - n.y, d = Math.hypot(dx, dy);
    if (d < 4) {
      const p = this.walk[Math.floor(Math.random() * this.walk.length)];
      n.tx = p.x + (Math.random() - 0.5) * 40; n.ty = p.y + (Math.random() - 0.5) * 20; n.wait = 1 + Math.random() * 4;
      return;
    }
    n.moving = true;
    n.flip = dx < 0;
    const pos = { x: n.x, y: n.y };
    this.col.move(pos, (dx / d) * 38 * dt, (dy / d) * 38 * dt, 5);
    // Stuck against something: pick a new destination.
    if (Math.abs(pos.x - n.x) + Math.abs(pos.y - n.y) < 0.05) n.tx = n.x, n.ty = n.y;
    n.x = pos.x; n.y = pos.y;
  }
  draw(r: Renderer, dt: number) {
    r.follow(this.x, this.y - 12);
    r.ground();
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const list: { y: number; draw: () => void }[] = [];
    for (const p of this.map.props) {
      if (!r.onScreen(p.x, p.y, 90)) continue;
      const s = propSprite(p as Prop);
      list.push({ y: p.y, draw: () => c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)) });
    }
    // Statues: the species figure on its plinth; locked ones are dark silhouettes.
    for (const st of this.stations) {
      if (st.id !== "statue" || !r.onScreen(st.x, st.y, 60)) continue;
      const sp = st.species!, open = this.unlocked.has(sp), frames = speciesAtlas(sp).frames.idle;
      const img = open ? frames[Math.floor(this.t * 3 + SPECIES_IDS.indexOf(sp)) % frames.length] : silhouette(sp);
      list.push({ y: st.y + 1, draw: () => {
        c.drawImage(img, X(st.x - SP_W / 2), Y(st.y - 12 - SP_FOOT));
        if (this.selected === sp) { c.strokeStyle = "#ffd25c"; c.lineWidth = 1; c.strokeRect(X(st.x - 15) + 0.5, Y(st.y - 3) + 0.5, 30, 4); }
      } });
    }
    for (const n of this.npcs) {
      if (!r.onScreen(n.x, n.y, 40)) continue;
      const a = speciesAtlas(n.sp).frames, frames = n.moving ? a.run : a.idle;
      const img = frames[Math.floor(n.t * (n.moving ? 9 : 4)) % frames.length];
      list.push({ y: n.y, draw: () => {
        c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(n.x), Y(n.y), 7, 3, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(X(n.x), Y(n.y) - SP_FOOT); if (n.flip) c.scale(-1, 1); c.globalAlpha = 0.92; c.drawImage(img, -SP_W / 2, 0); c.restore(); c.globalAlpha = 1;
        // A small grey tag marks townsfolk as NPCs.
        c.fillStyle = "#8a8aa0"; c.fillRect(X(n.x) - 1, Y(n.y) - 40, 3, 3);
      } });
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
    // Labels: big stations always, statues only when you are close.
    for (const s of this.stations) {
      if (!r.onScreen(s.x, s.y, 80)) continue;
      const near = this.near === s;
      if (s.id === "statue" && !near) continue;
      const text = (s.id === "statue" ? CLASSES[s.species as ClassId]?.title ?? s.species! : s.label).toUpperCase() + (s.soon ? " - SOON" : "");
      const w = text.length * 4;
      const y = Y(s.y) - (s.id === "portal" ? 66 : s.id === "depths" || s.id === "arena" ? 70 : s.id === "statue" ? 54 : 46) + (near ? Math.round(Math.sin(this.t * 6)) : 0);
      ctxText(c, text, X(s.x) - w / 2 + 1, y + 1, "#16121f");
      ctxText(c, text, X(s.x) - w / 2, y, near ? "#ffd25c" : s.soon ? "#8a8aa0" : "#c8c0d8");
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
      c.ellipse(X(portal.x), Y(portal.y) - 22, 10 - i * 2, 15 - i * 3, 0, this.t * (2 + i), this.t * (2 + i) + 4);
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

// Dark silhouettes for statues of species not unlocked yet.
const sil = new Map<string, HTMLCanvasElement>();
function silhouette(sp: SpeciesId) {
  let s = sil.get(sp);
  if (s) return s;
  const src = speciesAtlas(sp).frames.idle[0];
  s = document.createElement("canvas");
  s.width = src.width; s.height = src.height;
  const x = s.getContext("2d")!;
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.fillStyle = "#2a2838";
  x.fillRect(0, 0, s.width, s.height);
  sil.set(sp, s);
  return s;
}
