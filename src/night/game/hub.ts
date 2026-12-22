import { Collision } from "../world/collision";
import { generateHub, type Station } from "../world/hub";
import type { GpuLight } from "../gfx/gpu";
import type { CityMap, Prop } from "../world/map";
import type { Renderer } from "../gfx/renderer";
import { propSprite } from "../gfx/props";
import { Weather } from "../gfx/weather";
import { Ambience } from "../gfx/ambience";
import { avatarAtlas, AV_FOOT, AV_W, type Appearance, type View } from "../gfx/avatar";
import { speciesAtlas, SPECIES_IDS, SP_W, SP_H, SP_FOOT, type SpeciesId } from "../gfx/species";
import { CLASSES, type ClassId } from "../data/content";
import { ctxText } from "../gfx/font";
import { FlowField } from "../world/flow";
import { puff } from "../gfx/vfx";
import { boatSprite } from "../gfx/fx";
import { NAMED_NPCS, BARKS, TOWN_ROLES, TOWN_NAMES, type NamedNpc, type TownRole } from "../data/npcs";
import { randomAppearance } from "../gfx/avatar";
import { Rng } from "../core/rng";
import { QUARTERS, HUB_X0, HUB_Y0 } from "../world/hub";
import { TILE } from "../world/map";
import type { Presence } from "../net/presence";
import { drawPal } from "../gfx/palart";
import { PAL_FLIES } from "./pals";
import type { PalId } from "../data/pals";

// Townsfolk: NPC Strays that wander between walk points. They are scenery, never fake players.
type Npc = { look: Appearance; name: string; role: TownRole; line: number; x: number; y: number; tx: number; ty: number; wait: number; t: number; flip: boolean; moving: boolean; barkCd: number; say: { text: string; life: number } | null };
// Named characters stand at their station and talk when you come close.
type Named = { npc: NamedNpc; x: number; y: number; flip: boolean; t: number };
type Drop = { x: number; y: number; v: number };

// The Undercity: your avatar, the stations, the townsfolk and, when the town server is reachable, the other real
// players in your instance (net/presence).
export class Hub {
  readonly map: CityMap;
  readonly stations: Station[];
  private col: Collision;
  private walk: { x: number; y: number }[];
  npcs: Npc[] = [];
  named: Named[] = [];
  private flow: FlowField | null = null;
  // Fast travel destination picked on the minimap; any manual input cancels it.
  travel: { x: number; y: number } | null = null;
  private rain: Drop[] = [];
  // Props are not in the tile field, so travel sidesteps when it bumps into one.
  private sidestep = 0;
  private sideSign = 1;
  x: number; y: number;
  view: View = "front";
  flip = false;
  moving = false;
  t = 0;
  private weather = new Weather("rain");
  private amb = new Ambience();
  near: Station | null = null;
  arrival = 0;
  // Set by the app: which species can be played, and which one is selected.
  unlocked = new Set<string>();
  // Shown on the plaza records screen; set by the app.
  records = { wave: 0, score: 0, kills: 0, runs: 0 };
  /** The freed ones that live around the Shelter; set by the app. */
  private yard: { id: PalId; x: number; y: number; tx: number; ty: number; wait: number; t: number; face: number; moving: boolean }[] = [];
  setYard(ids: PalId[]) {
    const s = this.stations.find((q) => q.id === "shelter")!;
    this.yard = ids.map((id, i) => this.yard.find((q) => q.id === id) ?? { id, x: s.x - 60 + i * 17, y: s.y + 16 + (i % 3) * 9, tx: s.x - 60 + i * 17, ty: s.y + 16 + (i % 3) * 9, wait: 1 + i, t: i, face: i % 2 ? 1 : -1, moving: false });
  }
  private stepYard(dt: number) {
    const s = this.stations.find((q) => q.id === "shelter")!;
    for (const p of this.yard) {
      p.t += dt; const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); p.moving = d > 2;
      if (p.moving) { const v = Math.min(d, 34 * dt); p.x += (dx / d) * v; p.y += (dy / d) * v; p.face = dx > 0 ? 1 : -1; continue; }
      if ((p.wait -= dt) > 0) continue;
      p.wait = 1.5 + Math.random() * 5; p.tx = s.x + (Math.random() - 0.5) * 170; p.ty = s.y + 14 + Math.random() * 42;
    }
  }
  private fireworks: { x: number; y: number; vy: number; t: number; boom: number; hue: number }[] = [];
  private fwT = 6;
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
      // Every townsfolk gets its own look from the avatar system, a name and a job.
      const rng = new Rng(9001 + i * 131);
      this.npcs.push({ look: randomAppearance(() => rng.next()), name: TOWN_NAMES[i % TOWN_NAMES.length], role: TOWN_ROLES[i % TOWN_ROLES.length], line: 0, x: p.x + (i % 3) * 10, y: p.y, tx: p.x, ty: p.y, wait: Math.random() * 3, t: Math.random() * 10, flip: false, moving: false, barkCd: Math.random() * 6, say: null });
    }
    // Stationary jobs get fixed spots: the busker by the fountain, the cook at a stall.
    const T = (tx: number, ty: number) => ({ x: (HUB_X0 + tx) * TILE + 8, y: (HUB_Y0 + ty) * TILE + 16 });
    const spots: Record<string, { x: number; y: number }[]> = { Busker: [T(66, 47), T(24, 33)], "Noodle Cook": [T(28, 38), T(12, 48)] };
    for (const n of this.npcs) { const list = spots[n.role.role]; const s = list?.shift(); if (s) { n.x = s.x; n.y = s.y; } }
    for (const n of Object.values(NAMED_NPCS)) {
      const st = n.station === "statue" ? { x: (HUB_X0 + 51) * TILE, y: (HUB_Y0 + 17) * TILE } : this.stations.find((s) => s.id === n.station)!;
      const side = n.station === "depths" ? -66 : n.station === "statue" ? 0 : -24;
      this.named.push({ npc: n, x: st.x + side, y: st.y + (n.station === "statue" ? 0 : 4), flip: side < 0 ? false : true, t: Math.random() * 10 });
    }
    for (let i = 0; i < 140; i++) this.rain.push({ x: Math.random() * 640, y: Math.random() * 360, v: 220 + Math.random() * 120 });
  }
  // Put the player back at the portal after a run, with an arrival flash.
  arriveAtPortal() {
    const p = this.stations.find((s) => s.id === "portal")!;
    this.x = p.x; this.y = p.y + 30; this.view = "front"; this.arrival = 1;
  }
  travelTo(x: number, y: number) {
    this.flow ??= new FlowField(this.map, 140);
    this.flow.update(x, y);
    this.travel = { x, y };
  }
  step(dt: number, mx: number, my: number) {
    this.t += dt; this.stepYard(dt);
    this.arrival = Math.max(0, this.arrival - dt);
    if (Math.hypot(mx, my) > 0.1) this.travel = null;
    else if (this.travel && this.flow) {
      // Follow the distance field toward the picked spot.
      const d = Math.hypot(this.travel.x - this.x, this.travel.y - this.y);
      const dir = d > 18 ? this.flow.dir(this.x, this.y) : null;
      if (!dir) this.travel = null;
      else if (this.sidestep > 0) { this.sidestep -= dt; mx = dir.x * 0.3 - dir.y * this.sideSign; my = dir.y * 0.3 + dir.x * this.sideSign; }
      else { mx = dir.x; my = dir.y; }
    }
    const l = Math.hypot(mx, my);
    this.moving = l > 0.1;
    if (this.moving) {
      if (Math.abs(mx) > Math.abs(my) * 0.8) { this.view = "side"; this.flip = mx < 0; }
      else this.view = my < 0 ? "back" : "front";
      const sp = 105 * dt;
      const pos = { x: this.x, y: this.y };
      this.col.move(pos, (mx / Math.max(1, l)) * sp, (my / Math.max(1, l)) * sp, 6);
      if (this.travel && this.sidestep <= 0 && Math.hypot(pos.x - this.x, pos.y - this.y) < sp * 0.2) { this.sidestep = 0.35; this.sideSign = -this.sideSign; }
      this.x = pos.x; this.y = pos.y;
    }
    this.near = null;
    let best = 40;
    for (const s of this.stations) { const d = Math.hypot(s.x - this.x, s.y + 6 - this.y); if (d < best) { best = d; this.near = s; } }
    // Townsfolk you can talk to when no station is closer.
    this.nearNpc = null;
    if (!this.near) { let nb = 28; for (const n of this.npcs) { const d = Math.hypot(n.x - this.x, n.y - this.y); if (d < nb) { nb = d; this.nearNpc = n; } } }
    for (const n of this.npcs) {
      this.stepNpc(n, dt);
      // Townsfolk bark when you walk past.
      n.barkCd -= dt;
      if (n.say) { n.say.life -= dt; if (n.say.life <= 0) n.say = null; }
      if (n.barkCd <= 0 && Math.hypot(n.x - this.x, n.y - this.y) < 40) { n.say = { text: Math.random() < 0.5 ? n.role.lines[Math.floor(Math.random() * n.role.lines.length)] : BARKS[Math.floor(Math.random() * BARKS.length)], life: 3 }; n.barkCd = 16 + Math.random() * 10; }
    }
    for (const n of this.named) n.t += dt;
    if (this.mySay && (this.mySay.life -= dt) <= 0) this.mySay = null;
    if (this.myEmote && (this.myEmote.life -= dt) <= 0) this.myEmote = null;
    if (this.net) {
      if (this.net.fix) { this.x = this.net.fix.x; this.y = this.net.fix.y; this.net.fix = null; }
      this.net.update(dt, this.x, this.y, this.flip, this.moving);
    }
  }
  nearNpc: Npc | null = null;
  // Shared town (owner 27.10.): other real players, plus your own chat line and emote as everyone sees them.
  net: Presence | null = null;
  mySay: { text: string; life: number } | null = null;
  myEmote: { e: string; life: number } | null = null;
  // Talk to the nearest townsfolk: they work through their lines in order.
  talk() {
    const n = this.nearNpc;
    if (!n) return;
    n.say = { text: n.role.lines[n.line % n.role.lines.length], life: 4.5 };
    n.line++;
    n.wait = Math.max(n.wait, 4);
    n.flip = this.x < n.x;
    n.barkCd = 20;
  }
  // Which quarter you are standing in, for the minimap label.
  quarter() {
    const tx = this.x / TILE - HUB_X0, ty = this.y / TILE - HUB_Y0;
    return QUARTERS.find((q) => tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h) ?? null;
  }
  // Big moments: the selected Stray as a hologram over the Hall, the plaza records screen and fireworks.
  private setPieces(r: Renderer, dt: number) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const hx = (HUB_X0 + 60) * TILE, hy = (HUB_Y0 + 17) * TILE;
    if (r.onScreen(hx, hy, 160)) {
      const sp = this.selected as SpeciesId, idle = speciesAtlas(sp).frames.idle, img = idle[Math.floor(this.t * 6) % idle.length];
      c.globalCompositeOperation = "lighter";
      // Projector beam from the floor.
      c.globalAlpha = 0.18; c.fillStyle = "#5af0ff";
      c.beginPath(); c.moveTo(X(hx) - 6, Y(hy + 40)); c.lineTo(X(hx) - 54, Y(hy - 20)); c.lineTo(X(hx) + 54, Y(hy - 20)); c.lineTo(X(hx) + 6, Y(hy + 40)); c.closePath(); c.fill();
      const flick = Math.random() < 0.04 ? 0.25 : 0.7;
      c.globalAlpha = flick; c.drawImage(img, X(hx) - SP_W * 1.5, Y(hy) + 11 - SP_FOOT * 3, SP_W * 3, SP_H * 3);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = 0.35; c.fillStyle = "#05060c";
      for (let y = 24; y < SP_H * 3; y += 3) c.fillRect(X(hx) - 54, Y(hy) + 11 - SP_FOOT * 3 + y + Math.floor(this.t * 20) % 3, 108, 1);
      c.globalAlpha = 1;
      const name = (CLASSES[sp as ClassId]?.title ?? sp).toUpperCase();
      ctxText(c, name, X(hx) - name.length * 4 + 1, Y(hy) + 27, "#16121f", 2); ctxText(c, name, X(hx) - name.length * 4, Y(hy) + 26, "#5af0ff", 2);
    }
    // Records screen on the plaza's west side.
    const sx = (HUB_X0 + 49) * TILE, sy = (HUB_Y0 + 38) * TILE;
    if (r.onScreen(sx, sy, 120)) {
      const w = 96, h = 44, x0 = X(sx) - w / 2, y0 = Y(sy) - h;
      c.fillStyle = "#16121f"; c.fillRect(x0 - 3, y0 - 3, w + 6, h + 6); c.fillStyle = "#0a1020"; c.fillRect(x0, y0, w, h);
      c.fillStyle = "#3a3e5c"; c.fillRect(X(sx) - 2, Y(sy) + 3, 4, 14);
      const blink = Math.floor(this.t * 2) % 2 ? "#ffd25c" : "#ff9a4a";
      ctxText(c, "NIGHT SHIFT RECORDS", x0 + 10, y0 + 4, blink);
      ctxText(c, `BEST WAVE  ${this.records.wave}`, x0 + 6, y0 + 14, "#5af0ff");
      ctxText(c, `BEST SCORE ${this.records.score}`, x0 + 6, y0 + 22, "#5af0ff");
      ctxText(c, `KILLS      ${this.records.kills}`, x0 + 6, y0 + 30, "#5af0ff");
      ctxText(c, `RUNS       ${this.records.runs}`, x0 + 6, y0 + 38, "#c8c0d8");
    }
    // Fireworks over the plaza every so often.
    this.fwT -= dt;
    if (this.fwT <= 0) {
      this.fwT = 14 + Math.random() * 10;
      for (let i = 0; i < 4; i++) this.fireworks.push({ x: (HUB_X0 + 46 + i * 9) * TILE, y: (HUB_Y0 + 60) * TILE, vy: -260 - Math.random() * 60, t: -i * 0.35, boom: 0, hue: Math.random() * 360 });
    }
    c.globalCompositeOperation = "lighter";
    for (const f of this.fireworks) {
      f.t += dt;
      if (f.t < 0) continue;
      if (!f.boom) { f.y += f.vy * dt; f.vy += 160 * dt; if (f.vy > -40) f.boom = 0.001; c.globalAlpha = 1; c.fillStyle = "#fff0c0"; c.fillRect(X(f.x), Y(f.y), 2, 3); continue; }
      f.boom += dt;
      const k = f.boom / 1.4;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * Math.PI * 2, d = 6 + k * 70, px2 = f.x + Math.cos(a) * d, py2 = f.y + Math.sin(a) * d + k * k * 30;
        c.globalAlpha = Math.max(0, 1 - k); c.fillStyle = `hsl(${(f.hue + (i % 3) * 40) % 360} 100% 65%)`;
        c.fillRect(X(px2), Y(py2), 2, 2);
      }
    }
    this.fireworks = this.fireworks.filter((f) => f.boom < 1.4);
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
  }
  // Rain everywhere, heavier over the canal; steam from street vents; ripples on the water.
  private ambient(r: Renderer, dt: number) {
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const canal = this.quarter()?.name === "THE CANAL";
    c.strokeStyle = "#9ab8e8"; c.lineWidth = 1;
    for (let i = 0; i < this.rain.length; i++) {
      const d = this.rain[i];
      d.y += d.v * dt; d.x -= d.v * 0.25 * dt;
      if (d.y > r.h) { d.y = -6; d.x = Math.random() * (r.w + 80); }
      if (!canal && i % 2) continue;
      c.globalAlpha = 0.25;
      c.beginPath(); c.moveTo(Math.round(d.x), Math.round(d.y)); c.lineTo(Math.round(d.x - 2), Math.round(d.y + 6)); c.stroke();
    }
    // Ripples on the canal water.
    const wy = (HUB_Y0 + 66) * TILE;
    if (r.onScreen(this.x, wy, 200)) for (let i = 0; i < 10; i++) {
      const ph = (this.t * 0.7 + i * 0.37) % 1, x = (HUB_X0 + ((i * 37 + Math.floor(this.t * 0.7 + i * 0.37) * 13) % 120)) * TILE, y = wy + (i % 4) * 20;
      c.globalAlpha = 0.5 * (1 - ph); c.strokeStyle = "#bff0ff";
      c.beginPath(); c.ellipse(X(x), Y(y), 2 + ph * 8, 1 + ph * 3, 0, 0, Math.PI * 2); c.stroke();
    }
    // Steam vents in the market and on Workshop Row.
    for (const [vx, vy] of [[36, 46], [96, 56], [70, 34]]) {
      const wx = (HUB_X0 + vx) * TILE, wy2 = (HUB_Y0 + vy) * TILE;
      if (!r.onScreen(wx, wy2, 60)) continue;
      c.fillStyle = "#16121f"; c.globalAlpha = 0.8; c.fillRect(X(wx) - 5, Y(wy2) - 1, 10, 3);
      for (let k = 0; k < 4; k++) {
        const ph = (this.t * 0.6 + k * 0.25) % 1;
        c.globalAlpha = 0.35 * (1 - ph);
        c.drawImage(puff("#c8c8d8", k + Math.floor(this.t * 2)), X(wx) - 7 + Math.round(Math.sin(this.t + k) * 4), Y(wy2) - 12 - Math.round(ph * 36));
      }
    }
    c.globalAlpha = 1;
  }
  private stepNpc(n: Npc, dt: number) {
    n.t += dt;
    if (n.role.stay) { n.moving = false; return; }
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
    const sp = n.role.speed ?? 38;
    this.col.move(pos, (dx / d) * sp * dt, (dy / d) * sp * dt, 5);
    // Stuck against something: pick a new destination.
    if (Math.abs(pos.x - n.x) + Math.abs(pos.y - n.y) < 0.05) n.tx = n.x, n.ty = n.y;
    n.x = pos.x; n.y = pos.y;
  }
  draw(r: Renderer, dt: number) {
    r.follow(this.x, this.y - 12);
    r.ground();
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const list: { y: number; draw: () => void }[] = [];
    const glow: [HTMLCanvasElement, number, number][] = [];
    for (const p of this.map.props) {
      if (!r.onScreen(p.x, p.y, 90)) continue;
      const s = propSprite(p as Prop);
      if (s.emit) glow.push([s.emit, X(p.x - s.ax), Y(p.y - s.ay)]);
      list.push({ y: p.y, draw: () => c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)) });
    }
    // Sealed gates: a moving energy veil in the opening, chains and padlock on top.
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 60, 120)) continue;
      const red = st.id === "arena", open = !st.soon, chains = propSprite({ kind: "gate", x: 0, y: 0, r: 0, variant: red ? 11 : 10 } as Prop);
      list.push({ y: st.y + 0.5, draw: () => {
        const ox = X(st.x - 26), oy = Y(st.y - 80);
        for (let i = 0; i < 52; i += 2) {
          const wave = Math.sin(this.t * 3 + i * 0.35) * 0.5 + 0.5, h = 72;
          c.fillStyle = red ? (wave > 0.6 ? "#ff5a3a" : "#7a1a1a") : open ? (wave > 0.6 ? "#7aff9a" : "#0e2a1c") : (wave > 0.6 ? "#8a4aff" : "#2a1a5a");
          c.globalAlpha = 0.35 + wave * 0.45;
          const top = Math.round((Math.sin(this.t * 2 + i * 0.6) * 0.5 + 0.5) * 18);
          c.fillRect(ox + i, oy + top, 2, h - top);
        }
        c.globalAlpha = 1;
        if (!open) c.drawImage(chains.img, X(st.x - chains.ax), Y(st.y - 82)); // an opened gate has dropped its chains
      } });
    }
    // Statues: the species figure on its plinth; locked ones are dark silhouettes.
    for (const st of this.stations) {
      if (st.id !== "statue" || !r.onScreen(st.x, st.y, 60)) continue;
      const sp = st.species!, open = this.unlocked.has(sp), frames = speciesAtlas(sp).frames.idle;
      const img = open ? frames[Math.floor(this.t * 6 + SPECIES_IDS.indexOf(sp)) % frames.length] : silhouette(sp);
      list.push({ y: st.y + 1, draw: () => {
        c.drawImage(img, X(st.x - SP_W / 2), Y(st.y - 12 - SP_FOOT));
        if (this.selected === sp) { c.strokeStyle = "#ffd25c"; c.lineWidth = 1; c.strokeRect(X(st.x - 15) + 0.5, Y(st.y - 3) + 0.5, 30, 4); }
      } });
    }
    for (const n of this.npcs) {
      if (!r.onScreen(n.x, n.y, 40)) continue;
      const a = avatarAtlas(n.look)[n.moving ? "side" : "front"], frames = n.moving ? a.run : a.idle;
      const img = frames[Math.floor(n.t * (n.moving ? 9 : 4)) % frames.length];
      list.push({ y: n.y, draw: () => {
        c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(n.x), Y(n.y), 7, 3, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(X(n.x), Y(n.y) - AV_FOOT); if (n.flip && n.moving) c.scale(-1, 1); c.drawImage(img, -AV_W / 2, 0); c.restore();
        // A small grey tag marks townsfolk as NPCs; up close it shows their name and job.
        if (this.nearNpc === n) { const tag = `${n.name.toUpperCase()} - ${n.role.role.toUpperCase()}`; ctxText(c, tag, X(n.x) - tag.length * 2 + 1, Y(n.y) - 45, "#16121f"); ctxText(c, tag, X(n.x) - tag.length * 2, Y(n.y) - 46, "#c8c0d8"); }
        else { c.fillStyle = "#8a8aa0"; c.fillRect(X(n.x) - 1, Y(n.y) - 42, 3, 3); }
        // The busker plays: notes drift up.
        if (n.role.music) for (let k = 0; k < 3; k++) { const ph = (this.t * 0.6 + k / 3) % 1; c.globalAlpha = 1 - ph; ctxText(c, k % 2 ? "#" : "*", X(n.x) + 6 + Math.round(Math.sin(this.t * 3 + k) * 4), Y(n.y) - 40 - Math.round(ph * 24), ["#ffd25c", "#5af0ff", "#ff4fd8"][k]); c.globalAlpha = 1; }
      } });
    }
    for (const p of this.yard) if (r.onScreen(p.x, p.y, 40)) list.push({ y: p.y, draw: () => {
      c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(p.x), Y(p.y), 9, 3.5, 0, 0, Math.PI * 2); c.fill();
      const fly = PAL_FLIES[p.id]; drawPal(c, X(p.x), Y(p.y), p.id, p.moving || fly ? Math.floor(p.t * (fly ? 10 : 8)) % 6 : 0, p.face, fly ? 14 + Math.sin(p.t * 3) * 2 : 0);
    } });
    for (const n of this.named) {
      if (!r.onScreen(n.x, n.y, 40)) continue;
      const frames = speciesAtlas(n.npc.species).frames.idle, img = frames[Math.floor(n.t * 7) % frames.length];
      list.push({ y: n.y, draw: () => {
        c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(n.x), Y(n.y), 7, 3, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(X(n.x), Y(n.y) - SP_FOOT); if (n.flip) c.scale(-1, 1); c.drawImage(img, -SP_W / 2, 0); c.restore();
      } });
    }
    // A lantern boat drifts along the canal.
    const boatX = (HUB_X0 - 4) * TILE + ((this.t * 22) % ((128) * TILE)), boatY = (HUB_Y0 + 68) * TILE;
    if (r.onScreen(boatX, boatY, 60)) {
      const b = boatSprite();
      list.push({ y: boatY - 40, draw: () => {
        // The boat passes under the three bridges (hub columns 18, 57, 96, six tiles wide): clip those spans away.
        c.save();
        c.beginPath();
        let from = X(boatX - 40);
        for (const bx of [18, 57, 96]) {
          const s = X((HUB_X0 + bx) * TILE), e = X((HUB_X0 + bx + 6) * TILE);
          if (s > from) c.rect(from, 0, s - from, c.canvas.height);
          from = Math.max(from, e);
        }
        c.rect(from, 0, Math.max(0, X(boatX + 40) - from), c.canvas.height);
        c.clip();
        c.drawImage(b.img, X(boatX - b.ax), Y(boatY + 4 - b.ay + Math.round(Math.sin(this.t * 2) * 1)));
        c.restore();
      } });
    }
    // Other players: their own avatars, a white name tag (townsfolk get a grey dot), a bounce while they dance.
    for (const o of this.net?.others.values() ?? []) {
      if (!r.onScreen(o.x, o.y, 40)) continue;
      const a = avatarAtlas(o.look)[o.moving ? "side" : "front"], fr = o.moving ? a.run : a.idle;
      const img = fr[Math.floor(o.t * (o.moving ? 10 : 4)) % fr.length], hop = o.emote?.e === "dance" ? Math.round(Math.abs(Math.sin(o.t * 10)) * 3) : 0;
      list.push({ y: o.y, draw: () => {
        c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(o.x), Y(o.y), 8, 3, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(X(o.x), Y(o.y) - AV_FOOT - hop); if (o.flip && o.moving) c.scale(-1, 1); c.drawImage(img, -AV_W / 2, 0); c.restore();
      } });
    }
    const atlas = avatarAtlas(this.look)[this.view];
    const frames = this.moving ? atlas.run : atlas.idle;
    const img = frames[Math.floor(this.t * (this.moving ? 10 : 4)) % frames.length];
    list.push({ y: this.y, draw: () => {
      c.fillStyle = "#0b0c1688";
      c.beginPath(); c.ellipse(X(this.x), Y(this.y), 8, 3, 0, 0, Math.PI * 2); c.fill();
      const hop = this.myEmote?.e === "dance" ? Math.round(Math.abs(Math.sin(this.t * 10)) * 3) : 0;
      c.save(); c.translate(X(this.x), Y(this.y) - AV_FOOT - hop); if (this.flip) c.scale(-1, 1); c.drawImage(img, -AV_W / 2, 0); c.restore();
    } });
    list.sort((a, b) => a.y - b.y);
    r.under();
    for (const d of list) d.draw();
    r.occluders.length = r.shocks.length = 0; r.low = false; r.lift = 1.35;
    if (r.full) {
      for (const o of [this, ...(this.net?.others.values() ?? []), ...this.named.map((n) => n.npc && this.stations.find((s) => s.id === n.npc.station)).filter((s) => !!s)]) r.occluders.push({ x: o.x, y: o.y - 1, r: 7 });
      for (const p of this.map.props) if (p.r > 0 && r.onScreen(p.x, p.y, 40)) r.occluders.push({ x: p.x, y: p.y - 3, r: p.kind === "lamp" ? 4 : Math.min(16, p.r) });
    }
    // Labels: big stations always, statues only when you are close.
    for (const s of this.stations) {
      if (!r.onScreen(s.x, s.y, 80)) continue;
      const near = this.near === s;
      if (s.id === "statue" && !near) continue;
      // Stations run by a named NPC show that NPC's name tag instead.
      if (this.named.some((n) => n.npc.station === s.id)) continue;
      const text = (s.id === "statue" ? CLASSES[s.species as ClassId]?.title ?? s.species! : s.label).toUpperCase() + (s.soon ? " - SOON" : "");
      const w = text.length * 4;
      const y = Y(s.y) - (s.id === "portal" ? 76 : s.id === "depths" || s.id === "arena" ? 136 : s.id === "statue" ? 54 : s.id === "shelter" ? 78 : 46) + (near ? Math.round(Math.sin(this.t * 6)) : 0);
      ctxText(c, text, X(s.x) - w / 2 + 1, y + 1, "#16121f");
      ctxText(c, text, X(s.x) - w / 2, y, near ? "#ffd25c" : s.soon ? "#8a8aa0" : "#c8c0d8");
    }
    const lights: GpuLight[] = this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)).map((l) => ({ ...l, a: 0.95 }));
    const portal = this.stations.find((s) => s.id === "portal")!;
    lights.push({ x: portal.x, y: portal.y - 22, r: 90 + Math.sin(this.t * 3) * 10, color: "#c39bff", a: 1 });
    lights.push({ x: this.x, y: this.y - 12, r: 80, color: "#b8c4ff", a: 0.5, own: true });
    if (r.onScreen(boatX, boatY, 80)) lights.push({ x: boatX + 5, y: boatY - 10, r: 60, color: "#ff9a4a", a: 0.9 });
    for (const st of this.stations) if ((st.id === "depths" || st.id === "arena") && r.onScreen(st.x, st.y - 60, 200)) lights.push({ x: st.x, y: st.y - 60, r: 170 + Math.sin(this.t * 2.5) * 20, color: st.id === "arena" ? "#ff6a3a" : "#a07aff", a: 1 });
    lights.push({ x: (HUB_X0 + 49) * TILE, y: (HUB_Y0 + 38) * TILE - 20, r: 84, color: "#8ae8ff", a: 0.9, own: true }); // the records screen shines by itself
    r.lighting(clockAmbient(), lights);
    r.emissive();
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.75;
    for (const [img, gx, gy] of glow) c.drawImage(img, gx, gy);
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    // The plaza is always wet from a soft rain: every lamp throws its streak on the stones.
    this.weather.reflections(c, r, this.map, this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)), this.t);
    this.amb.glow(c, r, this.map, this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)), this.t);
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
    this.ambient(r, dt);
    this.setPieces(r, dt);
    // Sealed gates glow: shimmer over the veil, embers rising, cracks in the ground.
    c.globalCompositeOperation = "lighter";
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 60, 120)) continue;
      const col = st.id === "arena" ? "#ff6a3a" : st.soon ? "#a07aff" : "#6aff9a", pulse = 0.6 + Math.sin(this.t * 2.5) * 0.25;
      c.globalAlpha = 0.5 * pulse; c.drawImage(r.glow(col, 48), X(st.x) - 64, Y(st.y - 48) - 64, 128, 128);
      // A pillar of light from the keystone into the sky.
      const top = Y(st.y - 112);
      for (let k = 0; k < 6; k++) { c.globalAlpha = (0.12 + 0.05 * k) * pulse; c.fillStyle = k > 3 ? "#ffffff" : col; c.fillRect(X(st.x) - 6 + k, top - 220, 12 - k * 2, 220); }
      // Runes orbiting the arch.
      for (let i = 0; i < 8; i++) {
        const a = this.t * 0.6 + (i / 8) * Math.PI * 2, rx = X(st.x + Math.cos(a) * 62), ry = Y(st.y - 70 + Math.sin(a) * 40);
        c.globalAlpha = 0.55 + 0.4 * Math.sin(this.t * 3 + i); c.fillStyle = col;
        c.fillRect(rx - 1, ry - 3, 3, 1); c.fillRect(rx, ry - 3, 1, 6); c.fillRect(rx - 2, ry + 1, 2, 1); c.fillRect(rx + 1, ry - 1, 2, 1);
      }
      for (let i = 0; i < 18; i++) {
        const ph = (this.t * 0.35 + i * 0.137) % 1, ex = st.x - 40 + ((i * 29) % 80) + Math.sin(this.t + i) * 4;
        c.globalAlpha = (1 - ph) * 0.9; c.fillStyle = i % 3 ? col : "#ffffff";
        c.fillRect(X(ex), Y(st.y - 6 - ph * 120), 1 + (i % 2), 1 + (i % 2));
      }
      c.globalAlpha = 0.6 * pulse; c.strokeStyle = col; c.lineWidth = 1;
      for (let k = -1; k <= 1; k += 2) { c.beginPath(); c.moveTo(X(st.x + k * 10), Y(st.y + 2)); c.lineTo(X(st.x + k * 30), Y(st.y + 10)); c.lineTo(X(st.x + k * 44), Y(st.y + 9)); c.stroke(); }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    // Names and speech, drawn last so they stay readable.
    for (const n of this.named) {
      if (!r.onScreen(n.x, n.y, 60)) continue;
      const tag = `${n.npc.name.toUpperCase()} - ${n.npc.title.toUpperCase()}`, w = tag.length * 4, ty = Y(n.y) - 46;
      ctxText(c, tag, X(n.x) - w / 2 + 1, ty + 1, "#16121f");
      ctxText(c, tag, X(n.x) - w / 2, ty, "#ffd25c");
      if (Math.hypot(n.x - this.x, n.y - this.y) < 70) bubble(c, X(n.x), ty - 4, n.npc.lines[Math.floor(n.t / 5) % n.npc.lines.length]);
    }
    for (const n of this.npcs) if (n.say && r.onScreen(n.x, n.y, 40)) bubble(c, X(n.x), Y(n.y) - 44, n.say.text, Math.min(1, n.say.life * 2));
    for (const o of this.net?.others.values() ?? []) {
      if (!r.onScreen(o.x, o.y, 60)) continue;
      const tag = o.name.toUpperCase(), w = tag.length * 4;
      ctxText(c, tag, X(o.x) - w / 2 + 1, Y(o.y) - 45, "#16121f"); ctxText(c, tag, X(o.x) - w / 2, Y(o.y) - 46, "#ffffff");
      if (o.emote) emote(c, X(o.x), Y(o.y) - 56, o.emote.e, o.emote.life, this.t);
      if (o.say) bubble(c, X(o.x), Y(o.y) - (o.emote ? 66 : 50), o.say.text, Math.min(1, o.say.life * 2));
    }
    if (this.myEmote) emote(c, X(this.x), Y(this.y) - 50, this.myEmote.e, this.myEmote.life, this.t);
    if (this.mySay) bubble(c, X(this.x), Y(this.y) - (this.myEmote ? 60 : 44), this.mySay.text, Math.min(1, this.mySay.life * 2));
    this.weather.overlay(c, r, this.map, dt, this.t, false);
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
// The Undercity's light follows the real clock: deep blue at night, purple at dusk and dawn.
function clockAmbient() {
  const h = new Date().getHours();
  return h >= 21 || h < 5 ? "#4a5288" : h < 8 || h >= 18 ? "#6a5a8e" : "#6e78a0";
}
// Emotes over a player's head, pixel-drawn: a waving hand, a beating heart, HAHA, music notes, GG, an anger mark.
function emote(c: CanvasRenderingContext2D, x: number, y: number, e: string, life: number, t: number) {
  c.globalAlpha = Math.min(1, life * 3);
  const px = (dx: number, dy: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(x + dx, y + dy, w, h); };
  const word = (s: string, col: string) => { const w = s.length * 4; ctxText(c, s, x - w / 2 + 1, y - 2, "#16121f"); ctxText(c, s, x - w / 2, y - 3, col); };
  if (e === "heart") { const k = Math.sin(t * 8) > 0 ? 1 : 0; px(-4 - k, -4, 3 + k, 3, "#ff4f7a"); px(1, -4, 3 + k, 3, "#ff4f7a"); px(-4 - k, -2, 8 + k * 2, 2, "#ff4f7a"); px(-3, 0, 6, 2, "#ff4f7a"); px(-1, 2, 2, 1, "#ff4f7a"); px(-3, -3, 1, 1, "#ffd0dc"); }
  else if (e === "wave") { const k = Math.round(Math.sin(t * 12) * 2); px(-2 + k, -5, 5, 6, "#f0d8b0"); for (let i = 0; i < 4; i++) px(-2 + k + i, -8, 1, 3, "#f0d8b0"); px(3 + k, -3, 2, 1, "#f0d8b0"); }
  else if (e === "laugh") word("HAHA", "#ffd25c");
  else if (e === "gg") word("GG", "#8cf05a");
  else if (e === "dance") { for (let i = 0; i < 2; i++) { const ph = (t * 0.8 + i * 0.5) % 1; c.globalAlpha = Math.min(1, life * 3) * (1 - ph); ctxText(c, "#", x - 6 + i * 8, y - Math.round(ph * 10), i ? "#5af0ff" : "#ff4fd8"); } }
  else if (e === "angry") { px(-4, -5, 2, 3, "#ff3a3a"); px(2, -5, 2, 3, "#ff3a3a"); px(-4, 0, 2, 3, "#ff3a3a"); px(2, 0, 2, 3, "#ff3a3a"); }
  c.globalAlpha = 1;
}
// A speech bubble with word-wrapped pixel text and a little tail.
function bubble(c: CanvasRenderingContext2D, x: number, y: number, text: string, alpha = 1) {
  const words = text.toUpperCase().split(" "), lines: string[] = [];
  let cur = "";
  for (const w of words) { if ((cur + " " + w).trim().length > 30) { lines.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
  if (cur) lines.push(cur);
  const w = Math.max(...lines.map((l) => l.length)) * 4 + 8, h = lines.length * 7 + 6, bx = Math.round(x - w / 2), by = Math.round(y - h - 4);
  c.globalAlpha = alpha;
  c.fillStyle = "#16121f"; c.fillRect(bx - 1, by - 1, w + 2, h + 2);
  c.fillStyle = "#f2ecdc"; c.fillRect(bx, by, w, h);
  c.fillStyle = "#f2ecdc"; c.fillRect(Math.round(x) - 2, by + h, 4, 2); c.fillRect(Math.round(x) - 1, by + h + 2, 2, 2);
  lines.forEach((l, i) => ctxText(c, l, bx + 4, by + 4 + i * 7, "#16121f"));
  c.globalAlpha = 1;
}
// The emote as a small pixel picture for the emote bar buttons.
const emoteIcons = new Map<string, string>();
export function emoteIcon(e: string): string {
  let url = emoteIcons.get(e);
  if (url) return url;
  const cv = document.createElement("canvas");
  cv.width = 20; cv.height = 16;
  const c = cv.getContext("2d")!;
  emote(c, 10, 10, e, 9, 0.2);
  url = cv.toDataURL();
  emoteIcons.set(e, url);
  return url;
}
