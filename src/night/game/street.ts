// Street life (owner 21.11.: "sei kreativ für die Karte, dass während des Spiels mehr Interaktives und RNG kommt").
// Every so often the city itself does something near you, picked at random: a supply crate floats down on a parachute,
// a transformer sparks and zaps whatever comes close, a hydrant bursts and its water shoves the crowd back, a food
// truck stops for a few seconds of healing, an ATM glitches and sprays caps, a gas leak hisses and then blows up
// everything standing in it, or the power fails and the dark slows everyone down. Vending machines on the sidewalks
// can be used once each for a random snack. Runs on its own seeded generator, so the main draw of the run (waves,
// loot) stays as it was and replays stay exact.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type Prop } from "../world/map";
import type { Run } from "./run";

export type StreetKind = "drop" | "surge" | "geyser" | "truck" | "atm" | "gas" | "blackout";
export type Happening = { id: number; kind: StreetKind; x: number; y: number; t: number; life: number; r: number; tick: number; landed?: boolean; zaps: { x: number; y: number; tx: number; ty: number; t: number }[] };

const NAMES: Record<StreetKind, string> = {
  drop: "SUPPLY DROP INBOUND · GRAB THE CRATE",
  surge: "A TRANSFORMER SPARKS · LURE THEM IN",
  geyser: "A HYDRANT BURSTS · THE WATER SHOVES THEM BACK",
  truck: "FOOD TRUCK STOPS · STAND CLOSE TO EAT",
  atm: "AN ATM GLITCHES · FREE CAPS",
  gas: "GAS LEAK · IT BLOWS IN 6 SECONDS",
  blackout: "BLACKOUT · THEY CAN'T SEE YOU EITHER",
};

export class StreetLife {
  readonly rng: Rng;
  list: Happening[] = [];
  blackout = 0;
  nextT: number;
  vendT = 0;
  private id = 1;
  private vends: Prop[];
  private hydrants: Prop[];
  private lamps: Prop[];
  private used = new Set<Prop>();
  constructor(run: Run) {
    this.rng = new Rng(((run.seed | 0) ^ 0x5f3759df) >>> 0);
    this.nextT = 38 + this.rng.range(0, 20);
    this.vends = run.map.props.filter((p) => p.kind === "vending");
    this.hydrants = run.map.props.filter((p) => p.kind === "hydrant");
    this.lamps = run.map.props.filter((p) => p.kind === "lamp");
  }

  private walkable(run: Run, x: number, y: number) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    if (tx < 2 || ty < 2 || tx >= MAP_W - 2 || ty >= MAP_H - 2) return false;
    const t = run.map.tiles[idx(tx, ty)];
    return t !== T.Building && t !== T.Water && t !== T.Void;
  }
  private spot(run: Run, min: number, max: number) {
    for (let k = 0; k < 24; k++) {
      const a = this.rng.range(0, Math.PI * 2), d = this.rng.range(min, max), x = run.px + Math.cos(a) * d, y = run.py + Math.sin(a) * d;
      if (this.walkable(run, x, y) && this.walkable(run, x + 12, y) && this.walkable(run, x - 12, y)) return { x, y };
    }
    return null;
  }
  private near(list: Prop[], run: Run, range: number) {
    let best: Prop | null = null, bd = range;
    for (const p of list) { const d = Math.hypot(p.x - run.px, p.y - run.py); if (d < bd && d > 50) { bd = d; best = p; } }
    return best;
  }

  start(run: Run, kind: StreetKind): boolean {
    let at: { x: number; y: number } | null = null, life = 10, r = 40;
    if (kind === "surge") { const l = this.near(this.lamps, run, 260); if (!l) return false; at = { x: l.x, y: l.y }; life = 10; r = 96; }
    else if (kind === "geyser") { const h = this.near(this.hydrants, run, 320); if (!h) return false; at = { x: h.x, y: h.y }; life = 9; r = 50; }
    else if (kind === "blackout") { if (run.wave < 2) return false; at = { x: run.px, y: run.py }; life = 12; r = 0; }
    else {
      at = this.spot(run, kind === "gas" ? 90 : 110, kind === "gas" ? 170 : 220);
      if (!at) return false;
      life = kind === "drop" ? 34 : kind === "truck" ? 14 : kind === "atm" ? 30 : 6.5;
      r = kind === "gas" ? 72 : kind === "truck" ? 44 : 20;
    }
    this.list.push({ id: this.id++, kind, x: at.x, y: at.y, t: 0, life, r, tick: 0, zaps: [] });
    if (kind === "blackout") this.blackout = life;
    if (kind === "atm") { const n = 8 + this.rng.int(7); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; run.drop("caps", at.x + Math.cos(a) * 10, at.y + Math.sin(a) * 6, 1 + this.rng.int(3)); } }
    run.onEvent("toast", NAMES[kind]);
    run.sound?.play(kind === "gas" || kind === "blackout" ? "honk" : "hit");
    return true;
  }

  step(run: Run, dt: number) {
    if (this.blackout > 0) this.blackout -= dt;
    // The next happening: never while a boss holds you in its ring.
    if (run.time >= this.nextT) {
      this.nextT = run.time + 30 + this.rng.range(0, 26);
      if (!run.arena && this.list.length < 3) {
        const order = this.rng.shuffle<StreetKind>(["drop", "drop", "drop", "surge", "surge", "geyser", "geyser", "truck", "truck", "atm", "atm", "gas", "gas", "blackout"]);
        for (const k of order) if (this.start(run, k)) break;
      }
    }
    for (const h of this.list) {
      h.t += dt; h.tick -= dt;
      for (const z of h.zaps) z.t += dt;
      h.zaps = h.zaps.filter((z) => z.t < 0.18);
      switch (h.kind) {
        case "drop": {
          if (!h.landed && h.t >= 4) { h.landed = true; run.burst(h.x, h.y - 4, "#c8a070", 12, 70, "shard"); run.shake = Math.max(run.shake, 0.25); }
          if (h.landed && Math.hypot(run.px - h.x, run.py - h.y) < 20) {
            h.life = 0;
            run.drop("chest", h.x, h.y - 4, 0);
            for (let i = 0; i < 3; i++) run.drop("caps", h.x + (i - 1) * 8, h.y, 1 + this.rng.int(3));
            if (this.rng.chance(0.5)) run.drop(this.rng.chance(0.5) ? "magnet" : "bomb", h.x, h.y + 6, 0);
            run.burst(h.x, h.y - 6, "#ffd27a", 16, 90, "spark");
            run.onEvent("toast", "CRATE CRACKED");
          }
          break;
        }
        case "surge": {
          if (h.tick <= 0) {
            h.tick = 0.45;
            let hits = 0;
            run.eachEnemyNear(h.x, h.y - 30, h.r, (e) => {
              if (hits >= 3 || e.def.structure || Math.hypot(e.x - h.x, e.y - h.y + 30) > h.r) return;
              hits++;
              run.dealDamage(e, 12 + run.wave * 3, "volt", { stun: 0.35, quiet: true });
              h.zaps.push({ x: h.x + 7, y: h.y - 42, tx: e.x, ty: e.y - 8, t: 0 });
            });
          }
          break;
        }
        case "geyser": {
          if (h.tick <= 0) {
            h.tick = 0.25;
            run.eachEnemyNear(h.x, h.y, h.r, (e) => {
              const d = Math.hypot(e.x - h.x, e.y - h.y) || 1;
              if (d > h.r || e.def.structure) return;
              run.dealDamage(e, 3, "frost", { knock: 160, kx: (e.x - h.x) / d, ky: (e.y - h.y) / d, slow: 0.45, slowT: 1.2, quiet: true });
            });
          }
          break;
        }
        case "truck": {
          if (h.tick <= 0) { h.tick = 0.5; if (Math.hypot(run.px - h.x, run.py - h.y) < h.r) run.heal(3); }
          break;
        }
        case "gas": {
          if (h.t >= 6 && h.tick > -100) {
            h.tick = -1000;
            run.explode(h.x, h.y, h.r, 40 + run.wave * 9, "fire", false);
            if (Math.hypot(run.px - h.x, run.py - h.y) < h.r) run.hurtPlayer(8 + run.wave, { x: h.x, y: h.y });
            run.shake = Math.max(run.shake, 0.8);
            h.life = Math.min(h.life, h.t + 0.4);
          }
          break;
        }
        case "blackout": {
          h.x = run.px; h.y = run.py;
          if (h.tick <= 0) { h.tick = 0.5; run.eachEnemyNear(run.px, run.py, 320, (e) => { if (e.def.boss || e.def.structure) return; e.slow = Math.max(e.slow, 0.3); e.slowT = Math.max(e.slowT, 0.6); }); }
          break;
        }
      }
    }
    this.list = this.list.filter((h) => h.t < h.life);
    // Vending machines: walk up to one and it drops a snack, once per machine.
    if (this.vendT > 0) this.vendT -= dt;
    else for (const v of this.vends) {
      if (this.used.has(v) || Math.abs(run.px - v.x) > 18 || run.py - v.y > 16 || v.y - run.py > 4) continue;
      this.used.add(v); this.vendT = 1;
      const roll = this.rng.next(), fx = v.x, fy = v.y + 8;
      if (roll < 0.35) { run.drop("heal", fx, fy, 25); run.onEvent("toast", "VENDING MACHINE: ENERGY DRINK"); }
      else if (roll < 0.55) { run.drop("magnet", fx, fy, 0); run.onEvent("toast", "VENDING MACHINE: MAGNET"); }
      else if (roll < 0.72) { run.drop("bomb", fx, fy, 0); run.onEvent("toast", "VENDING MACHINE: FIRECRACKER"); }
      else if (roll < 0.92) { for (let i = 0; i < 4; i++) run.drop("caps", fx + i * 3, fy, 2); run.onEvent("toast", "VENDING MACHINE: CHANGE"); }
      else { run.onEvent("toast", "VENDING MACHINE: JAMMED"); }
      run.burst(v.x, v.y - 16, "#9fe3ff", 8, 50, "spark");
      break;
    }
  }
  isUsed(p: Prop) { return this.used.has(p); }
}
