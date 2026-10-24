import { Collision } from "../world/collision";
import { generateHub, type Station } from "../world/hub";
import type { CityMap, Prop } from "../world/map";
import type { Renderer } from "../gfx/renderer";
import { propSprite } from "../gfx/props";
import { avatarAtlas, AV_FOOT, AV_W, type Appearance, type View } from "../gfx/avatar";
import { speciesAtlas, SPECIES_IDS, SP_W, SP_FOOT, type SpeciesId } from "../gfx/species";
import { CLASSES, type ClassId } from "../data/content";
import { ctxText } from "../gfx/font";
import { FlowField } from "../world/flow";
import { puff } from "../gfx/vfx";
import { NAMED_NPCS, BARKS, type NamedNpc } from "../data/npcs";
import { QUARTERS, HUB_X0, HUB_Y0 } from "../world/hub";
import { TILE } from "../world/map";

// Townsfolk: NPC Strays that wander between walk points. They are scenery, never fake players.
type Npc = { sp: SpeciesId; x: number; y: number; tx: number; ty: number; wait: number; t: number; flip: boolean; moving: boolean; barkCd: number; say: { text: string; life: number } | null };
// Named characters stand at their station and talk when you come close.
type Named = { npc: NamedNpc; x: number; y: number; flip: boolean; t: number };
type Drop = { x: number; y: number; v: number };

// The Undercity, single-player for now: your avatar, the stations and the townsfolk.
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
      this.npcs.push({ sp: SPECIES_IDS[(i * 7) % SPECIES_IDS.length], x: p.x + (i % 3) * 10, y: p.y, tx: p.x, ty: p.y, wait: Math.random() * 3, t: Math.random() * 10, flip: false, moving: false, barkCd: Math.random() * 6, say: null });
    }
    for (const n of Object.values(NAMED_NPCS)) {
      const st = n.station === "statue" ? { x: (HUB_X0 + 60) * TILE, y: (HUB_Y0 + 17) * TILE } : this.stations.find((s) => s.id === n.station)!;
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
    this.t += dt;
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
    for (const n of this.npcs) {
      this.stepNpc(n, dt);
      // Townsfolk bark when you walk past.
      n.barkCd -= dt;
      if (n.say) { n.say.life -= dt; if (n.say.life <= 0) n.say = null; }
      if (n.barkCd <= 0 && Math.hypot(n.x - this.x, n.y - this.y) < 40) { n.say = { text: BARKS[Math.floor(Math.random() * BARKS.length)], life: 2.6 }; n.barkCd = 14 + Math.random() * 10; }
    }
    for (const n of this.named) n.t += dt;
  }
  // Which quarter you are standing in, for the minimap label.
  quarter() {
    const tx = this.x / TILE - HUB_X0, ty = this.y / TILE - HUB_Y0;
    return QUARTERS.find((q) => tx >= q.x && tx < q.x + q.w && ty >= q.y && ty < q.y + q.h) ?? null;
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
    // Sealed gates: a moving energy veil in the opening, chains and padlock on top.
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 60, 120)) continue;
      const red = st.id === "arena", chains = propSprite({ kind: "gate", x: 0, y: 0, r: 0, variant: red ? 11 : 10 } as Prop);
      list.push({ y: st.y + 0.5, draw: () => {
        const ox = X(st.x - 26), oy = Y(st.y - 80);
        for (let i = 0; i < 52; i += 2) {
          const wave = Math.sin(this.t * 3 + i * 0.35) * 0.5 + 0.5, h = 72;
          c.fillStyle = red ? (wave > 0.6 ? "#ff5a3a" : "#7a1a1a") : (wave > 0.6 ? "#8a4aff" : "#2a1a5a");
          c.globalAlpha = 0.35 + wave * 0.45;
          const top = Math.round((Math.sin(this.t * 2 + i * 0.6) * 0.5 + 0.5) * 18);
          c.fillRect(ox + i, oy + top, 2, h - top);
        }
        c.globalAlpha = 1;
        c.drawImage(chains.img, X(st.x - chains.ax), Y(st.y - 82));
      } });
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
    for (const n of this.named) {
      if (!r.onScreen(n.x, n.y, 40)) continue;
      const frames = speciesAtlas(n.npc.species).frames.idle, img = frames[Math.floor(n.t * 4) % frames.length];
      list.push({ y: n.y, draw: () => {
        c.fillStyle = "#0b0c1688"; c.beginPath(); c.ellipse(X(n.x), Y(n.y), 7, 3, 0, 0, Math.PI * 2); c.fill();
        c.save(); c.translate(X(n.x), Y(n.y) - SP_FOOT); if (n.flip) c.scale(-1, 1); c.drawImage(img, -SP_W / 2, 0); c.restore();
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
      // Stations run by a named NPC show that NPC's name tag instead.
      if (this.named.some((n) => n.npc.station === s.id)) continue;
      const text = (s.id === "statue" ? CLASSES[s.species as ClassId]?.title ?? s.species! : s.label).toUpperCase() + (s.soon ? " - SOON" : "");
      const w = text.length * 4;
      const y = Y(s.y) - (s.id === "portal" ? 66 : s.id === "depths" || s.id === "arena" ? 136 : s.id === "statue" ? 54 : 46) + (near ? Math.round(Math.sin(this.t * 6)) : 0);
      ctxText(c, text, X(s.x) - w / 2 + 1, y + 1, "#16121f");
      ctxText(c, text, X(s.x) - w / 2, y, near ? "#ffd25c" : s.soon ? "#8a8aa0" : "#c8c0d8");
    }
    const lights = this.map.lights.filter((l) => r.onScreen(l.x, l.y, l.r)).map((l) => ({ ...l, a: 0.95 }));
    const portal = this.stations.find((s) => s.id === "portal")!;
    lights.push({ x: portal.x, y: portal.y - 22, r: 90 + Math.sin(this.t * 3) * 10, color: "#c39bff", a: 1 });
    lights.push({ x: this.x, y: this.y - 12, r: 80, color: "#b8c4ff", a: 0.5 });
    for (const st of this.stations) if ((st.id === "depths" || st.id === "arena") && r.onScreen(st.x, st.y - 60, 200)) lights.push({ x: st.x, y: st.y - 60, r: 170 + Math.sin(this.t * 2.5) * 20, color: st.id === "arena" ? "#ff6a3a" : "#a07aff", a: 1 });
    r.lighting(clockAmbient(), lights);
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
    // Sealed gates glow: shimmer over the veil, embers rising, cracks in the ground.
    c.globalCompositeOperation = "lighter";
    for (const st of this.stations) {
      if ((st.id !== "depths" && st.id !== "arena") || !r.onScreen(st.x, st.y - 60, 120)) continue;
      const col = st.id === "arena" ? "#ff6a3a" : "#a07aff", pulse = 0.6 + Math.sin(this.t * 2.5) * 0.25;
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
