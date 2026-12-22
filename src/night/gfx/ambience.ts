// Small life in the night city (owner 21.11.: "so high quality wie es geht"): moths circling every street lamp,
// fireflies over the park lawns, sheets of newspaper tumbling across the street in the wind, steam breathing out of
// storm drains. Drawing only, from the clock and the map, so nothing here touches the simulation.
import { hash2 } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import type { Renderer } from "./renderer";

type Light = { x: number; y: number; r: number; color: string };
type Sheet = { x: number; y: number; vx: number; vy: number; t: number; spin: number };

export class Ambience {
  private sheets: Sheet[] = [];
  private nextSheet = 2;

  // After the night: things that carry their own light (moths catch the lamp light, fireflies glow).
  glow(c: CanvasRenderingContext2D, r: Renderer, map: CityMap, lights: Light[], t: number) {
    const ox = r.ox, oy = r.oy;
    c.globalCompositeOperation = "lighter";
    // Moths: two or three pale dots fluttering in a lopsided orbit round each lamp head.
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      if (l.r < 50 || l.r > 90) continue;
      const n = 2 + (Math.floor(hash2(Math.round(l.x), Math.round(l.y), 5) * 3) % 2);
      for (let k = 0; k < n; k++) {
        const ph = hash2(Math.round(l.x), k, 7) * 6.28, sp = 2.2 + k * 0.7;
        const x = l.x + Math.cos(t * sp + ph) * (5 + k * 2) + Math.sin(t * 7.3 + ph) * 1.5, y = l.y - 2 + Math.sin(t * sp * 1.3 + ph) * (3 + k) + Math.cos(t * 9.1 + ph);
        c.globalAlpha = 0.85; c.fillStyle = "#fff4d8"; c.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1);
        if (Math.sin(t * 30 + ph * 5) > 0) { c.globalAlpha = 0.35; c.fillRect(Math.round(x - ox) - 1, Math.round(y - oy), 3, 1); }
      }
    }
    // Fireflies over grass: a slow blink, drifting on their own little paths.
    const tx0 = Math.max(0, Math.floor(ox / TILE)), ty0 = Math.max(0, Math.floor(oy / TILE)), tx1 = Math.min(MAP_W - 1, Math.floor((ox + r.w) / TILE)), ty1 = Math.min(MAP_H - 1, Math.floor((oy + r.h) / TILE));
    for (let ty = ty0; ty <= ty1; ty += 2) for (let tx = tx0; tx <= tx1; tx += 2) {
      if (map.tiles[idx(tx, ty)] !== T.Grass) continue;
      const hh = hash2(tx, ty, 11);
      if (hh > 0.35) continue;
      const ph = hh * 40, blink = Math.sin(t * 1.6 + ph);
      if (blink < 0.2) continue;
      const x = tx * TILE + 8 + Math.sin(t * 0.5 + ph) * 12, y = ty * TILE + 4 + Math.cos(t * 0.37 + ph * 1.3) * 8 - 6;
      c.globalAlpha = (blink - 0.2) * 0.9; c.fillStyle = "#c8ff6a"; c.fillRect(Math.round(x - ox), Math.round(y - oy), 1, 1);
      c.globalAlpha = (blink - 0.2) * 0.25; c.fillRect(Math.round(x - ox) - 1, Math.round(y - oy) - 1, 3, 3);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  /** The air of The Depths, another one on every floor. quiet is 1 while nothing fights: some things only show then. */
  deep(c: CanvasRenderingContext2D, r: Renderer, map: CityMap, t: number, floor: number, quiet: number, px: number, py: number) {
    const ox = r.ox, oy = r.oy, f = floor % 5, at = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Rock : map.tiles[idx(x, y)]);
    const tx0 = Math.max(1, Math.floor(ox / TILE)), ty0 = Math.max(1, Math.floor(oy / TILE)), tx1 = Math.min(MAP_W - 2, Math.floor((ox + r.w) / TILE)), ty1 = Math.min(MAP_H - 2, Math.floor((oy + r.h) / TILE));
    const dot = (x: number, y: number, w: number, h: number) => c.fillRect(Math.round(x - ox), Math.round(y - oy), w, h);
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const q = at(tx, ty), dry = q === T.Tunnel || q === T.Chamber, hh = hash2(tx, ty, 23), x = tx * TILE, y = ty * TILE;
      if (dry && (f === 0 || f === 3) && hh < 0.035) { // a drop falls from the vault and rings on the floor
        const k = (t * (0.35 + hh * 6) + hh * 97) % 1.6, bx = x + 8, by = y + 8;
        if (k < 0.18) { c.globalAlpha = 0.8; c.fillStyle = f ? "#a8ffe8" : "#cfe4ff"; dot(bx, by - (0.18 - k) * 420, 1, 4); }
        else if (k < 0.75) { const u = (k - 0.18) / 0.57, R = 2 + u * 9; c.globalAlpha = (1 - u) * 0.65; c.fillStyle = f ? "#8affdc" : "#bcd4f4"; for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; dot(bx + Math.cos(a) * R, by + Math.sin(a) * R * 0.6, 1, 1); } }
      }
      if (dry && f === 1 && hh < 0.07) { // dust and straw hanging in the lamp light
        const a = hh * 900, X = x + 8 + Math.sin(t * 0.4 + a) * 14, Y = y + Math.cos(t * 0.31 + a * 1.7) * 10; c.globalAlpha = 0.25 + 0.3 * Math.sin(t * 1.1 + a); if (c.globalAlpha > 0.05) { c.fillStyle = "#e8d08a"; dot(X, Y, 1, 1); }
      }
      if (q === T.Rock && f === 1 && hh < 0.1 && (at(tx + 1, ty) !== T.Rock || at(tx - 1, ty) !== T.Rock || at(tx, ty - 1) !== T.Rock)) { // the owners of the warrens look on
        const a = (t * 0.23 + hh * 61) % 1; if (a > 0.55) continue;
        const near = Math.hypot(x + 8 - px, y + 8 - py) < 60, blink = (t * 1.7 + hh * 300) % 4 < 0.14; if (near || blink) continue;
        c.globalAlpha = Math.min(1, a * 12, (0.55 - a) * 12); c.fillStyle = hh > 0.05 ? "#ffd84a" : "#ff6a4a"; dot(x + 5, y + 7, 2, 1); dot(x + 9, y + 7, 2, 1);
      }
      if (q === T.Rock && f === 2 && hh < 0.16 && at(tx, ty + 1) !== T.Rock) { // the copper main leaks steam at its joints
        const k = (t * 0.22 + hh * 41) % 1; if (k > 0.42) continue;
        const pow = Math.sin((k / 0.42) * Math.PI), dir = hh > 0.08 ? 1 : -1;
        for (let i = 0; i < 9; i++) { const u = (t * 1.9 + i / 9) % 1, s = 2 + Math.round(u * 8); c.globalAlpha = (1 - u) * 0.42 * pow; c.fillStyle = i % 3 ? "#cfe0f0" : "#ffffff"; dot(x + 8 + dir * u * 26 - s / 2 + Math.sin(i * 3 + t * 6) * 2, y + 8 + u * 20 - s / 2, s, s); }
      }
      if (q === T.Sewage && f !== 4 && f !== 2 && hh < 0.12) { // bubbles come up and burst
        const k = (t * 0.5 + hh * 73) % 1, X = x + 3 + hh * 80; if (k < 0.3) { c.globalAlpha = 0.7; c.fillStyle = f === 3 ? "#a8ffe0" : f === 1 ? "#d8b878" : "#a8b070"; const R = k < 0.22 ? 2 : 3; dot(X, y + 8 - R, R, R); }
      }
      if (dry && f === 4 && quiet > 0.02 && hh < 0.011 && at(tx, ty - 1) !== T.Rock) { // passengers who missed the last train, gone when one walks up to them
        const X = x + 8, Y = y + 12, d = Math.hypot(X - px, Y - py), a = quiet * Math.min(1, Math.max(0, (d - 34) / 50)) * (0.34 + 0.08 * Math.sin(t * 1.3 + hh * 900)); if (a < 0.02) continue;
        const b = Math.round(Math.sin(t * 1.1 + hh * 500)), hat = hh > 0.005; c.fillStyle = "#8affd8"; c.globalAlpha = a;
        dot(X - 4, Y - 18 + b, 8, 12); dot(X - 3, Y - 6 + b, 2, 4); dot(X + 1, Y - 6 + b, 2, 4); dot(X - 3, Y - 25 + b, 6, 6); if (hat) { dot(X - 5, Y - 26 + b, 10, 1); dot(X - 3, Y - 29 + b, 6, 3); } dot(X + 4, Y - 9 + b, 4, 5);
        c.globalAlpha = a * 0.6; dot(X - 5, Y - 17 + b, 1, 9); dot(X + 4, Y - 17 + b, 1, 7); c.fillStyle = "#ffffff"; c.globalAlpha = Math.min(1, a * 2.2); dot(X - 2, Y - 23 + b, 1, 1); dot(X + 1, Y - 23 + b, 1, 1);
      }
    }
    c.globalAlpha = 1;
  }

  // In the world, before the night: newspaper sheets in the wind and steam from the drains.
  world(c: CanvasRenderingContext2D, r: Renderer, map: CityMap, dt: number, t: number, lowFx: boolean) {
    const ox = r.ox, oy = r.oy;
    if (!lowFx && !map.dive) {
      this.nextSheet -= dt;
      if (this.nextSheet <= 0 && this.sheets.length < 3) {
        this.nextSheet = 4 + Math.random() * 6;
        const dir = Math.random() < 0.5 ? 1 : -1;
        this.sheets.push({ x: ox + (dir > 0 ? -10 : r.w + 10), y: oy + 20 + Math.random() * (r.h - 40), vx: dir * (40 + Math.random() * 30), vy: (Math.random() - 0.5) * 10, t: 0, spin: Math.random() * 6 });
      }
      for (const s of this.sheets) {
        s.t += dt; s.x += s.vx * dt; s.y += s.vy * dt + Math.sin(s.t * 3 + s.spin) * 8 * dt;
        const hop = Math.abs(Math.sin(s.t * 4 + s.spin)) * 5, fl = Math.floor(s.t * 8 + s.spin) % 3, X = Math.round(s.x - ox), Y = Math.round(s.y - oy);
        c.fillStyle = "#05060c55"; c.fillRect(X - 2, Y, 5, 1);
        c.fillStyle = fl === 1 ? "#b8b4a8" : "#e0dcd0"; c.fillRect(X - (fl === 2 ? 1 : 2), Y - 2 - Math.round(hop), fl === 2 ? 2 : 4, fl === 0 ? 3 : 2);
        c.fillStyle = "#8a8680"; c.fillRect(X - 1, Y - 1 - Math.round(hop), 2, 1);
      }
      this.sheets = this.sheets.filter((s) => s.t < 14 && s.x > ox - 40 && s.x < ox + r.w + 40);
    }
    // Steam from the storm drains along the kerbs (the same drains the ground painter puts in the road).
    const tx0 = Math.max(1, Math.floor(ox / TILE)), ty0 = Math.max(1, Math.floor(oy / TILE)), tx1 = Math.min(MAP_W - 1, Math.floor((ox + r.w) / TILE)), ty1 = Math.min(MAP_H - 1, Math.floor((oy + r.h) / TILE));
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
      const tt = map.tiles[idx(tx, ty)], up = map.tiles[idx(tx, ty - 1)];
      if ((tt !== T.Road && tt !== T.Parking) || (up !== T.Sidewalk && up !== T.Plaza && up !== T.Quay) || hash2(tx, ty, (map.seed | 0) + 3) >= 0.08) continue;
      if (hash2(tx, ty, 13) > 0.5) continue; // only some drains breathe
      const bx = tx * TILE + 8, by = ty * TILE + 3;
      for (let i = 0; i < 4; i++) {
        const q = (t * 0.45 + i / 4 + hash2(tx, ty, 17)) % 1, s = 2 + Math.round(q * 6);
        c.globalAlpha = 0.16 * Math.sin(q * Math.PI); c.fillStyle = "#c8d0e0";
        c.fillRect(Math.round(bx + Math.sin(q * 5 + i) * 3 - ox - s / 2), Math.round(by - q * 22 - oy - s / 2), s, s);
      }
    }
    c.globalAlpha = 1;
  }
}
