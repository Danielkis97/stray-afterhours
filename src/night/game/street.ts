// Street life (owner 21.11.: "sei kreativ für die Karte, dass während des Spiels mehr Interaktives und RNG kommt",
// "was richtig Cooles, was andere Roguelikes auch haben"). The city does things on its own, picked at random every
// half minute or so near you:
//  - a supply crate floats down on a parachute (one in five is a mimic that wants a fight first),
//  - a transformer sparks and zaps whatever comes close, a hydrant bursts and its water shoves the crowd back,
//  - a food truck stops for a few seconds of healing, an ATM glitches and sprays caps,
//  - a gas leak hisses and then blows up everything standing in it, the power fails and the dark slows everyone,
//  - a WANTED elite walks in with a price on its head and forty seconds before it is gone (Risk of Rain's bounties),
//  - a chalk ring appears: step in and survive a street fight for two chests (a horde challenge),
//  - a back-alley dealer offers a deal: power now for something it costs you (Isaac's devil deals).
// Lucky Claw machines stand around the map all night: pay caps, maybe win (a Shrine of Chance). Vending machines can
// be used once each. A boss fight that drags past two and a half minutes has the crowd turn on the boss, so a weak
// build is never stuck in the ring forever. All of it runs on its own seeded generator, so the main draw of the run
// (waves, loot) stays as it was and replays stay exact.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type Prop } from "../world/map";
import type { Run } from "./run";
import type { Affix, Enemy } from "./types";
import { ENEMIES, TOWER_ONLY, type EnemyKind } from "../data/content";
import { IDLE_DEALS } from "../data/oddnights";

export type StreetKind = "drop" | "surge" | "geyser" | "truck" | "atm" | "gas" | "blackout" | "bounty" | "fight" | "dealer" | "boom";
export type Happening = {
  id: number; kind: StreetKind; x: number; y: number; t: number; life: number; r: number; tick: number;
  landed?: boolean; zaps: { x: number; y: number; tx: number; ty: number; t: number }[];
  target?: Enemy; on?: boolean; out?: number; done?: boolean; deal?: number; mimic?: boolean; hold?: number;
};
export type Claw = { x: number; y: number; tries: number; ch: number; cd: number; wins: number; flash: number; last: "win" | "lose" | "" };
// The price rises with every try and with the night (caps pile up fast in long runs).
export const CLAW_COST = (c: Claw, wave: number) => Math.round((10 + c.tries * 8) * (1 + wave * 0.15));
export const FIGHT_SECONDS = 20;
/** How long somebody stands with the alley dealer before the hand is shaken, and how near. */
export const DEAL_HOLD = 0.7, DEAL_NEAR = 20;

const NAMES: Record<StreetKind, string> = {
  drop: "SUPPLY DROP INBOUND · GRAB THE CRATE",
  surge: "A TRANSFORMER SPARKS · LURE THEM IN",
  geyser: "A HYDRANT BURSTS · THE WATER SHOVES THEM BACK",
  truck: "TACO TRUCK STOPS · STAND CLOSE TO EAT",
  atm: "AN ATM GLITCHES · FREE CAPS",
  gas: "GAS LEAK · IT BLOWS IN 6 SECONDS",
  blackout: "BLACKOUT · THEY CAN'T SEE YOU EITHER",
  bounty: "WANTED · A BOUNTY IS IN TOWN · 40 SECONDS",
  fight: "STREET FIGHT · STEP IN THE RING AND HOLD IT",
  dealer: "A DEALER IN THE ALLEY · WALK UP TO TAKE THE DEAL",
  boom: "",
};
// Elite traits (Diablo / Risk of Rain elites): every elite rolls one, shown by its aura and name.
export const AFFIX: Record<Affix, { name: string; color: string }> = {
  swift: { name: "SWIFT", color: "#5af0ff" },
  volatile: { name: "VOLATILE", color: "#ff7a3a" },
  splitter: { name: "SPLITTER", color: "#c84aff" },
  mender: { name: "MENDER", color: "#7aff6a" },
};
// Back-alley deals: what you get and what it costs, as shrine blessings (Run.bless) so they last the whole run.
export const DEALS: { name: string; give: Partial<Run["bless"]>; take: Partial<Run["bless"]> }[] = [
  { name: "+20% DAMAGE · -15 MAX HP", give: { damage: 0.2 }, take: { hp: -15 } },
  { name: "+1 PROJECTILE · -10% SPEED", give: { multi: 1 }, take: { speed: -0.1 } },
  { name: "+12% FASTER SKILLS · -10 MAX HP", give: { haste: 0.12 }, take: { hp: -10 } },
  { name: "+25% AREA · -8% DAMAGE", give: { area: 0.25 }, take: { damage: -0.08 } },
  { name: "+0.25 LUCK · -2 ARMOR", give: { luck: 0.25 }, take: { armor: -2 } },
  { name: "+15% SPEED · -1 ARMOR", give: { speed: 0.15 }, take: { armor: -1 } },
];

export class StreetLife {
  readonly rng: Rng;
  list: Happening[] = [];
  claws: Claw[] = [];
  blackout = 0;
  nextT: number;
  vendT = 0;
  bossT = 0;
  crowd = false;
  private id = 1;
  private vends: Prop[];
  private hydrants: Prop[];
  private lamps: Prop[];
  private used = new Set<Prop>();
  private hunts: { e: Enemy; chest: number; caps: number; text: string }[] = [];
  elites: Enemy[] = [];
  private hot: Rng;
  constructor(run: Run) {
    this.rng = new Rng(((run.seed | 0) ^ 0x5f3759df) >>> 0);
    this.hot = new Rng(((run.seed | 0) ^ 0x2545f491) >>> 0);
    this.nextT = 34 + this.rng.range(0, 16);
    this.vends = run.map.props.filter((p) => p.kind === "vending");
    this.hydrants = run.map.props.filter((p) => p.kind === "hydrant");
    this.lamps = run.map.props.filter((p) => p.kind === "lamp");
    // Lucky Claw machines next to street lamps, spread out over the city.
    for (const l of this.rng.shuffle(this.lamps.slice())) {
      if (this.claws.length >= 7) break;
      const x = l.x + (this.rng.chance(0.5) ? 16 : -16), y = l.y + 2;
      if (!this.walkable(run, x, y) || !this.walkable(run, x, y - 10) || Math.hypot(x - run.px, y - run.py) < 160) continue;
      if (this.claws.some((c) => Math.hypot(c.x - x, c.y - y) < 520)) continue;
      if (run.marks.near(x, y, 80)) continue;
      if (run.map.props.some((p) => p !== l && Math.abs(p.x - x) < 16 && Math.abs(p.y - y) < 12)) continue;
      this.claws.push({ x, y, tries: 0, ch: 0, cd: 0, wins: 0, flash: 0, last: "" });
    }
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
      if (this.walkable(run, x, y) && this.walkable(run, x + 12, y) && this.walkable(run, x - 12, y) && !run.col.circleBlocked(x, y, 8)) return { x, y };
    }
    return null;
  }
  private near(list: Prop[], run: Run, range: number) {
    let best: Prop | null = null, bd = range;
    for (const p of list) { const d = Math.hypot(p.x - run.px, p.y - run.py); if (d < bd && d > 50) { bd = d; best = p; } }
    return best;
  }
  // Damage that keeps pace with the night: worth about two hits of fodder at any wave, whatever the build.
  private power(run: Run, k: number) { return (k * run.waveScale()) / Math.max(0.5, run.stats.damage); }
  private poolKind(run: Run, tough = false): EnemyKind {
    const list = run.waveDef.pool.filter(([k]) => { const d = ENEMIES[k]; return !d.structure && !d.boss && (!tough || d.hp >= 20); });
    return list.length ? this.rng.weighted(list) : "rat";
  }
  private hunt(e: Enemy, chest: number, caps: number, text: string) { this.hunts.push({ e, chest, caps, text }); }

  start(run: Run, kind: StreetKind): boolean {
    if ((kind === "blackout" && run.law?.has("dark")) || (kind === "truck" && run.law?.has("lives"))) return false; // it is dark already; nothing heals
    let at: { x: number; y: number } | null = null, life = 10, r = 40;
    if (kind === "surge") { const l = this.near(this.lamps, run, 260); if (!l) return false; at = { x: l.x, y: l.y }; life = 10; r = 96; }
    else if (kind === "geyser") { const h = this.near(this.hydrants, run, 320); if (!h) return false; at = { x: h.x, y: h.y }; life = 9; r = 50; }
    else if (kind === "blackout") { if (run.wave < 2) return false; at = { x: run.px, y: run.py }; life = 12; r = 0; }
    else if (kind === "bounty") { if (run.wave < 1) return false; at = this.spot(run, 200, 260); life = 40; r = 0; }
    else if (kind === "fight") { if (run.wave < 2) return false; at = this.spot(run, 120, 200); life = 25; r = 64; }
    else if (kind === "dealer") { at = this.spot(run, 100, 180); life = 22; r = 14; }
    else {
      at = this.spot(run, kind === "gas" ? 90 : kind === "truck" ? 80 : 110, kind === "gas" ? 170 : kind === "truck" ? 160 : 220);
      life = kind === "drop" ? 34 : kind === "truck" ? 18 : kind === "atm" ? 30 : 6.5;
      r = kind === "gas" ? 72 : kind === "truck" ? 58 : 20;
    }
    if (!at) return false;
    const h: Happening = { id: this.id++, kind, x: at.x, y: at.y, t: 0, life, r, tick: 0, zaps: [] };
    if (kind === "blackout") this.blackout = life;
    if (kind === "atm") { const n = 8 + this.rng.int(7); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; run.drop("caps", at.x + Math.cos(a) * 10, at.y + Math.sin(a) * 6, 1 + this.rng.int(3)); } }
    if (kind === "drop") h.mimic = run.wave >= 2 && this.rng.chance(0.2);
    if (kind === "dealer") { const ok = DEALS.map((_, i) => i).filter((i) => !run.law?.ids.some((l) => IDLE_DEALS[l]?.includes(i))); h.deal = ok[this.rng.int(ok.length)]; }
    if (kind === "bounty") {
      const e = run.addEnemy(this.poolKind(run, true), at.x, at.y, { elite: true });
      e.hp *= 1.5; e.max *= 1.5; h.target = e;
      this.hunt(e, 1, 12 + this.rng.int(12), "BOUNTY CLAIMED");
    }
    this.list.push(h);
    run.onEvent("toast", kind === "dealer" ? `${NAMES.dealer} · ${DEALS[h.deal!].name}` : NAMES[kind]);
    run.sound?.play(kind === "gas" || kind === "blackout" || kind === "bounty" ? "honk" : "hit");
    return true;
  }

  private told = false;
  step(run: Run, dt: number) {
    if (!this.told && run.time > 2.5) { this.told = true; const sky = run.sky; run.onEvent("toast", run.tower ? "THIN AIR UP HERE · +10% XP" : run.dive ? "MIST IN THE TUNNELS · +5% CRIT" : sky === "rain" ? "RAIN TONIGHT · VOLT HITS 25% HARDER" : sky === "mist" ? "MIST TONIGHT · +5% CRIT, THEY CAN'T SEE YOU COMING" : "CLEAR SKY TONIGHT · +10% XP"); }
    if (this.blackout > 0) this.blackout -= dt;
    // The next happening: never while a boss holds you in its ring.
    if (!run.indoors && run.time >= this.nextT) {
      this.nextT = run.time + 28 + this.rng.range(0, 24);
      if (!run.arena && this.list.filter((h) => h.kind !== "atm").length < 3) {
        const order = this.rng.shuffle<StreetKind>(["drop", "drop", "drop", "surge", "surge", "geyser", "geyser", "truck", "truck", "atm", "atm", "gas", "gas", "blackout", "bounty", "bounty", "fight", "fight", "dealer", "dealer"]);
        for (const k of order) if (!this.list.some((h) => h.kind === k && (k === "fight" || k === "bounty" || k === "dealer" || k === "blackout")) && this.start(run, k)) break;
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
            if (h.mimic) { // the crate bites back: kill what climbs out to get the loot
              const e = run.addEnemy("mimic", h.x, h.y, { elite: true });
              this.hunt(e, 1, 10, "THE MIMIC DROPS ITS LOOT");
              if (run.wave >= 6) for (let i = 0; i < 2; i++) run.addEnemy("mimic", h.x + (i ? 24 : -24), h.y + 6);
              run.burst(h.x, h.y - 6, "#c84a6a", 18, 110, "shard");
              run.shake = Math.max(run.shake, 0.5);
              run.onEvent("toast", "IT WAS A MIMIC!");
              break;
            }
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
              run.dealDamage(e, this.power(run, 26), "volt", { stun: 0.35, quiet: true });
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
              run.dealDamage(e, this.power(run, 3), "frost", { knock: 160, kx: (e.x - h.x) / d, ky: (e.y - h.y) / d, slow: 0.45, slowT: 1.2, quiet: true });
            });
          }
          break;
        }
        case "truck": {
          h.on = Math.hypot(run.px - h.x, run.py - h.y) < h.r;
          if (h.on && !h.done) {
            h.done = true;
            run.onEvent("toast", run.hp < run.stats.maxHp ? "TACO TRUCK · STAY CLOSE TO HEAL" : "TACO TRUCK · YOU'RE ALREADY FULL");
          }
          if (h.tick <= 0) { h.tick = 0.5; if (h.on && run.hp < run.stats.maxHp) run.heal(run.stats.maxHp * 0.02); }
          break;
        }
        case "gas": {
          if (h.t >= 6 && h.tick > -100) {
            h.tick = -1000;
            run.explode(h.x, h.y, h.r, this.power(run, 60), "fire", false);
            if (Math.hypot(run.px - h.x, run.py - h.y) < h.r) run.hurtPlayer(10, { x: h.x, y: h.y });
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
        case "bounty": {
          const e = h.target;
          if (!e || e.dead) { h.life = 0; break; }
          h.x = e.x; h.y = e.y;
          if (h.t >= h.life - 0.05) { // gone: it slips away down an alley
            e.dead = true;
            this.hunts = this.hunts.filter((q) => q.e !== e);
            run.burst(e.x, e.y - 8, "#5a5a6a", 14, 60, "spark");
            run.onEvent("toast", "THE BOUNTY GOT AWAY");
          }
          break;
        }
        case "fight": {
          const inside = Math.hypot(run.px - h.x, (run.py - h.y) * 1.25) < h.r;
          if (!h.on) {
            if (inside) { h.on = true; h.t = 0; h.life = FIGHT_SECONDS + 0.5; h.out = 0; run.onEvent("toast", `STREET FIGHT! HOLD THE RING FOR ${FIGHT_SECONDS} SECONDS`); run.sound?.play("honk"); }
            break;
          }
          h.out = inside ? 0 : (h.out ?? 0) + dt;
          if ((h.out ?? 0) > 2) { h.life = 0; run.onEvent("toast", "YOU LEFT THE RING · FIGHT LOST"); break; }
          if (h.tick <= 0) { // challengers from every side, more as the clock runs
            h.tick = 0.9;
            // Never past the wave's own crowd limit by much: late waves are already full.
            const room = Math.max(0, run.waveDef.cap + 40 - run.enemies.length);
            const n = Math.min(room, 2 + Math.floor(h.t / 6) + Math.floor(run.wave / 6)), kind = this.poolKind(run);
            for (let i = 0; i < n; i++) { const a = this.rng.range(0, Math.PI * 2), d = h.r + 70 + this.rng.range(0, 40); const x = h.x + Math.cos(a) * d, y = h.y + Math.sin(a) * d * 0.8; if (!run.col.circleBlocked(x, y, 6)) run.addEnemy(kind, x, y, { elite: this.rng.chance(0.04) }); }
          }
          if (h.t >= FIGHT_SECONDS && !h.done) {
            h.done = true; h.life = h.t + 0.4;
            run.drop("chest", h.x - 10, h.y, 0); run.drop("chest", h.x + 10, h.y, 0);
            for (let i = 0; i < 8; i++) run.drop("xp", h.x + (i - 4) * 5, h.y + 8, 4 + run.wave);
            run.burst(h.x, h.y - 10, "#ffd25c", 30, 140, "spark");
            run.onEvent("toast", "STREET FIGHT WON · TWO CHESTS");
          }
          break;
        }
        case "boom": { // a volatile elite's last word: a ring that flashes, then a blast that hurts you too
          if (h.t >= 0.85 && h.tick > -100) { h.tick = -1000; run.explodeFx(h.x, h.y, h.r, "fire", true); if (Math.hypot(run.px - h.x, run.py - h.y) < h.r + 6) run.hurtPlayer(12, { x: h.x, y: h.y }); run.shake = Math.max(run.shake, 0.4); }
          break;
        }
        case "dealer": {
          const by = Math.hypot(run.px - h.x, run.py - h.y);
          if (run.rules >= 1) h.hold = !h.done && by < DEAL_NEAR ? (h.hold ?? 0) + dt : Math.max(0, (h.hold ?? 0) - dt * 3);
          if (!h.done && (run.rules >= 1 ? h.hold! >= DEAL_HOLD : by < 16)) {
            h.done = true; h.life = h.t + 1.2;
            const d = DEALS[h.deal ?? 0];
            for (const [k, v] of Object.entries({ ...d.give })) run.bless[k as keyof Run["bless"]] += v as number;
            for (const [k, v] of Object.entries({ ...d.take })) run.bless[k as keyof Run["bless"]] += v as number;
            run.recompute();
            run.burst(h.x, h.y - 12, "#c84aff", 20, 90, "spark");
            run.onEvent("toast", `DEAL TAKEN · ${d.name}`);
          }
          break;
        }
      }
    }
    this.list = this.list.filter((h) => h.t < h.life);
    this.affixes(run, dt);
    // Marked enemies (bounties, mimics) pay out when they fall.
    for (const q of this.hunts) if (q.e.dead && q.e.hp <= 0) {
      for (let i = 0; i < q.chest; i++) run.drop("chest", q.e.x + i * 10, q.e.y, 0);
      for (let i = 0; i < 3; i++) run.drop("caps", q.e.x + (i - 1) * 7, q.e.y + 6, Math.ceil(q.caps / 3));
      run.onEvent("toast", q.text);
    }
    this.hunts = this.hunts.filter((q) => !q.e.dead);
    // Lucky Claw: stand at a machine for a second, it takes your caps and maybe hands you something good.
    for (const c of this.claws) {
      c.flash = Math.max(0, c.flash - dt);
      if (c.cd > 0) { c.cd -= dt; continue; }
      const here = Math.abs(run.px - c.x) < 14 && run.py - c.y < 14 && c.y - run.py < 6;
      if (!here || c.tries >= 5 || run.caps < CLAW_COST(c, run.wave)) { c.ch = 0; continue; }
      c.ch += dt;
      if (c.ch < 1) continue;
      run.caps -= CLAW_COST(c, run.wave); c.tries++; c.ch = 0; c.cd = 1.4; c.flash = 1;
      const win = this.rng.chance(0.42 + run.stats.luck * 0.15);
      c.last = win ? "win" : "lose";
      if (!win) { run.onEvent("toast", this.rng.pick(["SO CLOSE...", "THE CLAW SLIPPED", "ALMOST HAD IT", "RIGGED!"])); continue; }
      c.wins++;
      const roll = this.rng.next(), fx = c.x, fy = c.y + 10;
      if (roll < 0.4) { run.drop("chest", fx, fy, 0); run.onEvent("toast", "LUCKY CLAW: A CHEST!"); }
      else if (roll < 0.58) { run.bless.damage += 0.04; run.recompute(); run.onEvent("toast", "LUCKY CLAW: PLUSH TROPHY · +4% DAMAGE"); }
      else if (roll < 0.74) { run.drop("heal", fx, fy, 40); run.drop("magnet", fx + 8, fy, 0); run.onEvent("toast", "LUCKY CLAW: SNACK PACK"); }
      else if (roll < 0.9) { for (let i = 0; i < 6; i++) run.drop("caps", fx + (i - 3) * 4, fy, 6); run.onEvent("toast", "LUCKY CLAW: CAPS JACKPOT"); }
      else { run.bless.luck += 0.1; run.recompute(); run.onEvent("toast", "LUCKY CLAW: GOLDEN PAW · +LUCK"); }
      run.burst(c.x, c.y - 20, "#ffd25c", 14, 80, "spark");
    }
    // A boss fight that drags on: from 150 s the crowd turns on the boss and wears it down.
    if (run.boss && run.arena) {
      this.bossT += dt;
      if (this.bossT > 150) {
        if (!this.crowd) { this.crowd = true; run.onEvent("toast", "THE CROWD TURNS ON THE BOSS"); }
        if ((this.bossT % 3) < dt) { const b = run.boss; run.dealDamage(b, (b.max * 0.015) / Math.max(0.5, run.stats.damage), null, { noCrit: true, quiet: true }); run.burst(b.x, b.y - 30, "#c8a070", 4, 60, "shard"); }
      }
    } else { this.bossT = 0; this.crowd = false; }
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
  // Elites roll a trait when they arrive and act on it while they live and when they fall.
  private affixes(run: Run, dt: number) {
    for (const e of run.enemies) {
      if (!e.elite || e.affix || e.def.boss || e.def.structure || e.dead || e.kind === "regulator") continue;
      e.affix = run.wave < 1 ? "swift" : this.rng.pick<Affix>(TOWER_ONLY.includes(e.kind) ? ["swift", "volatile"] : ["swift", "volatile", "splitter", "mender"]); // clockwork neither splits nor mends
      this.elites.push(e);
      // Heat (rules 2): from 2x on a second trait, from 1.5x on a friend of the same kind, half as tough and without the loot. Dice of their own.
      if (run.hot(2) && run.wave > 0) e.affix2 = this.hot.pick<Affix>((TOWER_ONLY.includes(e.kind) ? ["swift", "volatile"] as Affix[] : ["swift", "volatile", "splitter", "mender"] as Affix[]).filter((a) => a !== e.affix));
      if (run.hot(1.5) && !e.friend && !e.twin && !e.objective) {
        const a = this.hot.range(0, Math.PI * 2), x = e.x + Math.cos(a) * 20, y = e.y + Math.sin(a) * 16, ok = e.def.flying || !run.col.circleBlocked(x, y, 7);
        const f = run.addEnemy(e.kind, ok ? x : e.x, ok ? y : e.y, { elite: true }); f.friend = true; f.hp = f.max *= 0.5;
      }
    }
    for (const e of this.elites) {
      const has = (a: Affix) => e.affix === a || e.affix2 === a;
      if (!e.dead) {
        if (has("swift")) e.buff = Math.max(e.buff, 0.2);
        if (has("mender")) {
          e.t2 = (e.t2 ?? 0) - dt;
          if (e.t2 <= 0) { e.t2 = 2.2; run.eachEnemyNear(e.x, e.y, 80, (o) => { if (o !== e && !o.dead && !o.def.boss && Math.hypot(o.x - e.x, o.y - e.y) < 80) o.hp = Math.min(o.max, o.hp + o.max * 0.08); }); run.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.5, max: 0.5, color: "#7aff6a", size: 30, kind: "ring" }); }
        }
        continue;
      }
      if (e.hp > 0) continue; // escaped (a bounty), not killed
      if (has("volatile")) { this.list.push({ id: this.id++, kind: "boom", x: e.x, y: e.y, t: 0, life: 1, r: 46, tick: 0, zaps: [] }); }
      if (has("splitter")) for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; run.addEnemy(e.kind, e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12, {}); }
    }
    this.elites = this.elites.filter((e) => !e.dead);
  }
  isUsed(p: Prop) { return this.used.has(p); }
}
