import type { EnemyKind } from "../data/content";
import { cage, chase, charge, circle, cross, drain, fan, lane, leap, markCharge, rain, shoot, spiral, summon, wave, type BossDef, type Ctx } from "./bosses";
import { WINDER } from "./winder";

// The bosses of waves 10 to 50, each with its own attacks and variants (the Rat King of wave 5 lives in ai.ts).
// Phase two is its own fight (owner 17.11.: "like Elden Ring, not the same abilities"): moves marked p1 are dropped at
// half health, moves marked p2 only exist from then on. One signature move carries over, and it hits harder.
const pick = <T,>(c: Ctx, xs: T[]) => c.run.rng.pick(xs);

// Mother Murk's clutch. Nests she finds still standing burst instead: whoever leaves them alone pays for it.
function brood(c: Ctx, n: number) {
  const run = c.run, old = run.enemies.filter((e) => e.kind === "nest" && !e.dead);
  for (const e of old) { circle(c, "spit", 12, 95, 0.08, 1, { r: 5 }, { x: e.x, y: e.y - 8 }); e.dead = true; run.burst(e.x, e.y - 10, "#ffb04a", 14, 110, "spark"); }
  for (let i = old.length; i < n; i++) for (let tries = 0; tries < 8; tries++) {
    const a = run.rng.range(0, Math.PI * 2), d = run.rng.range(90, 150), x = c.e.x + Math.cos(a) * d, y = c.e.y + Math.sin(a) * d * 0.8;
    if (run.col.circleBlocked(x, y, 14) || !run.col.clearLine(c.e.x, c.e.y - 4, x, y - 4)) continue;
    const e = run.addEnemy("nest", x, y); e.max = e.hp *= 0.5 + run.wave * 0.11; e.cd = 1.8; break;
  }
}

export const BOSSES: Partial<Record<EnemyKind, BossDef>> = {
  winder: WINDER, // the Tower's own (game/winder)
  // Wave 10. The Dogcatcher: nets that hold you, a catch-pole lunge and a kennel that closes in.
  dogcatcher: { color: "#5af0ff", phase2: "THE DOGCATCHER CALLS FOR BACKUP", voice: ["howl", "whoosh"], moves: [
    { name: "Net Volley", p1: true, at: "far", windup: 0.8, go: (c) => {
      fan(c, "net", c.p2 ? 5 : 3, 0.8, 170, 0, { r: 7 });
      if (c.run.rng.chance(0.5)) chase(c, 2, 0.55, 26, 0.7, 0.14, c.col); // a net, then the follow-up
      return 0.6;
    } },
    { name: "Catch Pole", at: "mid", windup: 0.75, tele: markCharge(230, 30), go: (c) => { charge(c, 0.22, 230, 430); return 0.5; } },
    { name: "Kennel", p1: true, at: "near", windup: 0.6, go: (c) => {
      cage(c, 70, 8, 22, 1.1, 0.16, c.col);
      if (c.p2 || c.run.rng.chance(0.4)) c.run.later(0.5, () => cage(c, 42, 6, 18, 0.9, 0.14, "#ffd25c"));
      return 0.8;
    } },
    { name: "Siren Sweep", at: "any", windup: 0.7, p2: true, go: (c) => {
      const dir = c.run.rng.chance(0.5) ? 1 : -1;
      for (let i = 0; i < 5; i++) lane(c, c.ang + dir * (i / 4 - 0.5) * 1.6, 300, 22, 0.6 + i * 0.16, 0.16, i % 2 ? "#ff3a4a" : "#3a8aff");
      return 1;
    } },
    { name: "Tranquilliser Spiral", at: "far", windup: 0.7, p2: true, go: (c) => { spiral(c, "dart", 3, 1.6, 0.12, 110, 0.07, pick(c, [0.35, -0.35])); return 1.2; } },
    { name: "Manhunt", at: "near", windup: 0.6, p2: true, go: (c) => { chase(c, 4, 0.35, 26, 0.6, 0.14, "#ff3a4a"); c.run.later(0.5, () => { if (!c.e.dead) fan(c, "net", 3, 0.6, 190, 0, { r: 7 }); }); return 0.9; } },
  ], shift: (c) => summon(c, ["hound"], 2) },

  // Wave 15. Chairman Fatcat: coins, a golden gun, money from the sky; in phase two a tommy gun and the limo.
  fatcat: { color: "#ffd25c", phase2: "CHAIRMAN FATCAT GOES ALL IN", voice: ["jingle", "thud"], moves: [
    { name: "Coin Spiral", p1: true, at: "far", windup: 0.7, go: (c) => { spiral(c, "coin", c.p2 ? 5 : 3, 1.8, 0.1, 95, 0.07, pick(c, [0.3, -0.3])); return 1.3; } },
    { name: "Make It Rain", p1: true, at: "mid", windup: 0.6, go: (c) => {
      if (c.run.rng.chance(0.5)) rain(c, c.p2 ? 11 : 8, 110, 24, 0.14, c.col);
      else cross(c, c.run.px, c.run.py, 4, 5, 30, 20, 0.14, c.col, pick(c, [0, Math.PI / 4]));
      return 0.8;
    } },
    { name: "Golden Gun", at: "far", windup: 0.8, go: (c) => {
      for (const off of c.run.rng.chance(0.5) ? [0] : [-0.35, 0, 0.35]) lane(c, c.ang + off, 340, 26, 0.75, 0.22, c.col);
      return 0.8;
    } },
    { name: "Tommy Sweep", at: "mid", windup: 0.7, p2: true, go: (c) => {
      const dir = c.run.rng.chance(0.5) ? 1 : -1;
      for (let i = 0; i < 14; i++) c.run.later(i * 0.07, () => shoot(c, "bullet", c.ang + dir * (i / 13 - 0.5) * 1.4, 230, 0.07, { r: 4 }));
      return 1.1;
    } },
    { name: "Limo Charge", at: "any", windup: 0.8, p2: true, tele: markCharge(300, 40), go: (c) => { charge(c, 0.25, 300, 460); return 0.5; } },
    { name: "Hostile Bid", at: "near", windup: 0.65, p2: true, go: (c) => { cage(c, 66, 9, 20, 1, 0.15, c.col); circle(c, "coin", 16, 110, 0.08, 0.8); return 0.9; } },
  ], shift: (c) => summon(c, ["bandit"], 2) },

  // Wave 20. Gnasher, the Sewer King: leaps out of the water, tail sweeps, spit rings; floods and a death roll.
  gatorking: { color: "#6ad8a0", phase2: "THE SEWER KING FLOODS THE STREETS", voice: ["roar", "splat"], moves: [
    { name: "Ambush", at: "far", windup: 0.6, go: (c) => { leap(c, 0.22, c.p2 ? 2 : 1); return 0.6; } },
    { name: "Tail Sweep", p1: true, at: "near", windup: 0.7, go: (c) => {
      const n = c.run.rng.chance(0.5) ? 5 : 3;
      for (let i = 0; i < n; i++) lane(c, c.ang + (i / (n - 1) - 0.5) * 1.8, 200, 24, 0.75 + (n === 3 ? i * 0.2 : 0), 0.15, c.col);
      return 0.8;
    } },
    { name: "Spit Rings", p1: true, at: "mid", windup: 0.6, go: (c) => {
      circle(c, "spit", 18, 90, 0.08, 0.8, { r: 5 });
      c.run.later(0.5, () => { if (!c.e.dead) circle(c, "spit", 18, 90, 0.08, 0.8, { r: 5 }); });
      return 1;
    } },
    { name: "Flood", at: "any", windup: 0.7, p2: true, go: (c) => { cross(c, c.e.x, c.e.y, pick(c, [4, 6]), 7, 32, 24, 0.14, c.col, c.run.rng.range(0, 1)); return 1.1; } },
    { name: "Death Roll", at: "mid", windup: 0.8, p2: true, tele: markCharge(280, 44), go: (c) => { charge(c, 0.28, 280, 500); return 0.6; } },
    { name: "Riptide", at: "near", windup: 0.6, p2: true, go: (c) => {
      const r = c.run.rng.range(0, 1), x = c.run.px, y = c.run.py;
      cross(c, x, y, 4, 5, 30, 22, 0.14, c.col, r);
      c.run.later(0.45, () => { if (!c.e.dead) cross(c, x, y, 4, 5, 30, 22, 0.14, "#b8f0d8", r + 0.125); });
      return 1;
    } },
  ], shift: (c) => wave(c, 0.1, "#6ad8a0") }, // a duel

  // Wave 25. Duchess Coo: feather storms that curve, a dive from the sky, a rain of droppings; tornadoes later.
  pigeonqueen: { color: "#c8b0ff", phase2: "DUCHESS COO RUFFLES HER FEATHERS", voice: ["coo", "whoosh"], moves: [
    { name: "Feather Storm", p1: true, at: "far", windup: 0.7, go: (c) => {
      const turn = pick(c, [1.2, -1.2, 0]);
      fan(c, "feather", c.p2 ? 9 : 7, 1.3, 170, 0.08, turn ? { wmode: "curve", turn, r: 5 } : { r: 5 });
      return 0.8;
    } },
    { name: "Dive", at: "mid", windup: 0.6, go: (c) => { leap(c, 0.22, c.p2 ? 2 : 1); return 0.5; } },
    { name: "Droppings", p1: true, at: "near", windup: 0.5, go: (c) => { rain(c, c.p2 ? 12 : 9, 90, 18, 0.12, "#f0ecf4"); return 0.7; } },
    { name: "Tornado", at: "any", windup: 0.7, p2: true, go: (c) => { spiral(c, "feather", 3, 1.6, 0.1, 120, 0.07, 0.32, { r: 5 }); spiral(c, "feather", 3, 1.6, 0.1, 120, 0.07, -0.32, { r: 5 }); return 1.2; } },
    { name: "Royal Gust", at: "far", windup: 0.7, p2: true, go: (c) => { circle(c, "feather", 22, 130, 0.08, 0.9, { r: 5 }); wave(c, 0.1, "#c8b0ff"); return 0.8; } },
    { name: "Flock Strike", at: "near", windup: 0.55, p2: true, go: (c) => { chase(c, 5, 0.3, 24, 0.6, 0.14, c.col); return 0.9; } },
  ], shift: (c) => summon(c, ["pigeon"], 3) },

  // Wave 30. Sergeant Silverback: shield bash, tear gas, a baton that quakes the street; rubber bullets and a taser.
  silverback: { color: "#3a8aff", phase2: "SILVERBACK DROPS THE SHIELD", voice: ["hum", "thud"], moves: [
    { name: "Shield Bash", p1: true, at: "mid", windup: 0.75, tele: markCharge(250, 40), go: (c) => { charge(c, 0.24, 250, 440); return 0.5; } },
    { name: "Tear Gas", p1: true, at: "far", windup: 0.7, go: (c) => {
      for (let i = 0; i < (c.p2 ? 5 : 3); i++) {
        const x = c.run.px + c.run.rng.range(-70, 70), y = c.run.py + c.run.rng.range(-50, 50);
        c.run.telegraphs.push({ x, y, r: 30, t: 0, max: 0.9 + i * 0.15, color: "#8cf05a", onDone: () => {
          c.run.explode(x, y, 22, c.hit(0.1), null, true);
          c.run.zones.push({ kind: "acid", x, y, r: 30, dps: c.hit(0.05), el: "toxic", t: 0, life: 3, tick: 0, hostile: true });
        } });
      }
      return 0.8;
    } },
    { name: "Baton Quake", at: "near", windup: 0.65, go: (c) => { wave(c, 0.14, c.col); cross(c, c.e.x, c.e.y, 4, 5, 30, 22, 0.14, c.col, pick(c, [0, Math.PI / 4])); return 0.9; } },
    { name: "Rubber Bullets", at: "mid", windup: 0.6, p2: true, go: (c) => { for (let k = 0; k < 3; k++) c.run.later(k * 0.3, () => { if (!c.e.dead) fan(c, "bullet", 7, 0.9, 210, 0.07, { r: 4 }); }); return 1.1; } },
    { name: "Taser Line", at: "far", windup: 0.8, p2: true, go: (c) => { for (const off of [-0.25, 0, 0.25]) lane(c, c.ang + off, 320, 20, 0.7, 0.18, "#5af0ff"); return 0.8; } },
    { name: "Double Baton", at: "mid", windup: 0.6, p2: true, go: (c) => {
      const a = c.ang;
      for (const off of [-0.5, 0.5]) lane(c, a + off, 260, 26, 0.6, 0.16, c.col);
      c.run.later(0.45, () => { if (!c.e.dead) lane(c, a, 300, 30, 0.5, 0.18, "#ffd25c"); });
      return 0.9;
    } },
  ], shift: (c) => summon(c, ["officer"], 2) },

  // Wave 35. Madame Nine: blinks beside you, spectral claws, soul waves; nine lives from three sides later.
  madamenine: { color: "#a8a4e8", phase2: "MADAME NINE SHOWS HER TRUE FACE", voice: ["warble", "blade"], moves: [
    { name: "Blink Claws", at: "any", windup: 0.5, go: (c) => {
      // Vanish and reappear beside the player, then claw an X through where they stand.
      const a = c.run.rng.range(0, Math.PI * 2);
      c.run.burst(c.e.x, c.e.y - 20, "#a8a4e8", 14, 90, "spark");
      c.e.x = c.run.px + Math.cos(a) * 90; c.e.y = c.run.py + Math.sin(a) * 65;
      c.run.burst(c.e.x, c.e.y - 20, "#e0dcff", 14, 90, "spark");
      for (const d of [Math.PI / 4, -Math.PI / 4]) lane(c, d, 140, 20, 0.7, 0.16, c.col, { x: c.run.px - Math.cos(d) * 70, y: c.run.py - Math.sin(d) * 70 });
      return 0.7;
    } },
    { name: "Soul Waves", p1: true, at: "far", windup: 0.7, go: (c) => { fan(c, "wave", c.p2 ? 5 : 3, 0.9, 150, 0.12, { r: 10, wmode: pick(c, ["straight", "curve"]), turn: pick(c, [0.9, -0.9]) }); return 0.8; } },
    { name: "Phantom Ring", p1: true, at: "near", windup: 0.6, go: (c) => { cage(c, 64, 9, 20, 1, 0.15, c.col); return 0.8; } },
    { name: "Nine Lives", at: "any", windup: 0.8, p2: true, go: (c) => {
      for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + c.run.rng.range(0, 1), from = { x: c.run.px + Math.cos(a) * 130, y: c.run.py + Math.sin(a) * 95 }; c.run.burst(from.x, from.y - 10, "#5af0ff", 10, 60, "spark"); c.run.later(0.5, () => circle(c, "wave", 10, 110, 0.1, 0.9, { r: 8 }, from)); }
      return 1.1;
    } },
    { name: "Curse", at: "mid", windup: 0.7, p2: true, go: (c) => { cross(c, c.run.px, c.run.py, pick(c, [4, 8]), 5, 26, 18, 0.15, "#5af0ff", c.run.rng.range(0, 1)); return 0.9; } },
    { name: "Seance", at: "far", windup: 0.7, p2: true, go: (c) => { rain(c, 9, 100, 20, 0.13, "#5af0ff"); cage(c, 90, 10, 18, 1.2, 0.14, c.col); return 1; } },
  ], shift: (c) => cage(c, 60, 8, 18, 1, 0.14, "#5af0ff") }, // a duel

  // Wave 40. Scrapjaw: missile barrage, buzzsaws that come back, a piston stomp; a laser sweep and rocket stomps.
  scrapjaw: { color: "#ff8a3a", phase2: "SCRAPJAW OVERHEATS", voice: ["rattle", "thud"], moves: [
    { name: "Missile Barrage", at: "far", windup: 0.7, go: (c) => { rain(c, c.p2 ? 14 : 10, 120, 22, 0.13, c.col); return 0.9; } },
    { name: "Buzzsaws", p1: true, at: "mid", windup: 0.65, go: (c) => { fan(c, "wheel", c.p2 ? 4 : 3, 0.9, 250, 0.16, { r: 12, life: 2.6, wmode: "boomerang" }); return 0.9; } },
    { name: "Piston Stomp", p1: true, at: "near", windup: 0.6, go: (c) => { wave(c, 0.14, c.col); chase(c, 3, 0.4, 28, 0.65, 0.14, c.col); return 0.9; } },
    { name: "Laser Sweep", at: "any", windup: 0.8, p2: true, go: (c) => {
      const dir = c.run.rng.chance(0.5) ? 1 : -1;
      for (let i = 0; i < 7; i++) lane(c, c.ang + dir * (i / 6 - 0.5) * 2.2, 320, 20, 0.6 + i * 0.12, 0.17, "#ff3a3a");
      return 1.2;
    } },
    { name: "Rocket Stomp", at: "mid", windup: 0.6, p2: true, go: (c) => { leap(c, 0.24, 2); return 0.5; } },
    { name: "Meltdown", at: "near", windup: 0.7, p2: true, go: (c) => {
      wave(c, 0.16, "#ffd25c"); circle(c, "bolt", 20, 120, 0.08, 0.7, { r: 5 });
      c.run.later(0.5, () => { if (!c.e.dead) circle(c, "bolt", 20, 120, 0.08, 0.7, { r: 5 }); });
      return 1.1;
    } },
  ], shift: (c) => rain(c, 8, 110, 22, 0.12, "#ff8a3a") }, // a duel

  // Wave 45. Mother Moth: dust rings, lamp lances that cross where you stand, a wing gust; moonfall and a swarm.
  mothmother: { color: "#ffe08a", phase2: "MOTHER MOTH'S WINGS OPEN THEIR EYES", voice: ["buzz", "whoosh"], moves: [
    { name: "Dust Rings", p1: true, at: "mid", windup: 0.6, go: (c) => {
      circle(c, "snow", 20, 95, 0.08, 0.8, { r: 5 });
      c.run.later(0.55, () => { if (!c.e.dead) circle(c, "snow", 20, 95, 0.08, 0.8, { r: 5 }); });
      return 1;
    } },
    { name: "Lamp Lances", at: "far", windup: 0.7, go: (c) => {
      for (let i = 0; i < (c.p2 ? 4 : 3); i++) { const a = c.run.rng.range(0, Math.PI * 2), from = { x: c.run.px - Math.cos(a) * 160, y: c.run.py - Math.sin(a) * 120 }; lane(c, a, 320, 22, 0.8 + i * 0.12, 0.17, c.col, from); }
      return 0.9;
    } },
    { name: "Wing Gust", p1: true, at: "near", windup: 0.6, go: (c) => { wave(c, 0.14, c.col); fan(c, "feather", 9, 2.4, 160, 0.07, { r: 5 }); return 0.8; } },
    { name: "Moonfall", at: "any", windup: 0.8, p2: true, go: (c) => { rain(c, 6, 110, 34, 0.18, "#fff0c8"); return 1; } },
    { name: "Swarm", at: "far", windup: 0.7, p2: true, go: (c) => { spiral(c, "snow", 4, 1.6, 0.1, 110, 0.07, pick(c, [0.3, -0.3]), { r: 5 }); return 1.2; } },
    { name: "Eyes Open", at: "mid", windup: 0.7, p2: true, go: (c) => {
      const r = c.run.rng.range(0, 1);
      for (let i = 0; i < 6; i++) lane(c, r + (i / 6) * Math.PI * 2, 280, 18, 0.7, 0.16, "#fff0c8");
      c.run.later(0.5, () => { if (!c.e.dead) for (let i = 0; i < 6; i++) lane(c, r + ((i + 0.5) / 6) * Math.PI * 2, 280, 18, 0.6, 0.16, c.col); });
      return 1.1;
    } },
  ], shift: (c) => summon(c, ["moth"], 4) },

  // Wave 50. The Landlord: eviction notices, rent due, a wrecking ball; demolition and foreclosure. The last boss
  // draws on every trick the others had.
  landlord: { color: "#ff4a6a", phase2: "THE LANDLORD RAISES THE RENT", voice: ["dun", "thud"], moves: [
    { name: "Eviction Notice", at: "far", windup: 0.75, go: (c) => { for (const off of [-0.4, 0, 0.4]) lane(c, c.ang + off, 340, 24, 0.75, 0.2, c.col); return 0.8; } },
    { name: "Rent Due", p1: true, at: "mid", windup: 0.7, go: (c) => { spiral(c, "coin", 4, 1.4, 0.1, 100, 0.07, pick(c, [0.3, -0.3])); rain(c, 6, 100, 22, 0.12, "#ffd25c"); return 1.2; } },
    { name: "Wrecking Ball", p1: true, at: "near", windup: 0.7, go: (c) => { fan(c, "wheel", 1, 0, 260, 0.22, { r: 16, life: 2.6, wmode: "boomerang" }); wave(c, 0.12, c.col); return 0.9; } },
    { name: "Demolition", at: "any", windup: 0.8, p2: true, go: (c) => { cross(c, c.e.x, c.e.y, 6, 8, 30, 24, 0.16, c.col, c.run.rng.range(0, 1)); return 1.2; } },
    { name: "Foreclosure", at: "mid", windup: 0.7, p2: true, go: (c) => { cage(c, 72, 10, 22, 1.1, 0.16, c.col); c.run.later(0.5, () => { if (!c.e.dead) cage(c, 44, 7, 18, 0.9, 0.14, "#ffd25c"); }); return 1; } },
    { name: "Hostile Takeover", at: "far", windup: 0.7, p2: true, tele: markCharge(320, 46), go: (c) => { charge(c, 0.3, 320, 480); return 0.6; } },
  ], shift: (c) => { wave(c, 0.12, "#ff4a6a"); cross(c, c.e.x, c.e.y, 4, 6, 30, 22, 0.14, "#ff4a6a"); } }, // the final duel

  // The Depths only. Mother Murk: eggs from above, bile in waves, a lunge of the whole neck; then nests, a floor that
  // opens in rows, and the breath that drags you in.
  broodmother: { color: "#7af0c8", phase2: "MOTHER MURK'S CLUTCH SPLITS OPEN", voice: ["glug", "splat"], moves: [
    { name: "Egg Rain", at: "any", windup: 0.7, go: (c) => {
      const run = c.run, n = c.p2 ? 9 : 7;
      for (let i = 0; i < n; i++) {
        const x = run.px + (i ? run.rng.range(-115, 115) : 0), y = run.py + (i ? run.rng.range(-80, 80) : 0), dmg = c.hit(0.14);
        run.telegraphs.push({ x, y, r: 24, t: 0, max: 0.8 + i * 0.09, color: "#ffb04a", onDone: () => {
          run.explode(x, y, 24, dmg, null, true);
          if (c.e.dead) return;
          if (c.p2 && i % 3 === 1) circle(c, "spit", 6, 80, 0.06, 0, { r: 4, life: 1.6 }, { x, y: y - 4 });
          if (i % 4 === 2 && run.enemies.length < 40 && !run.col.circleBlocked(x, y, 5)) for (let j = 0; j < 2; j++) run.addEnemy("roach", x + j * 6 - 3, y);
        } });
      }
      return 1;
    } },
    { name: "Bile", p1: true, at: "far", windup: 0.65, go: (c) => {
      fan(c, "spit", 7, 1.1, 150, 0.08, { r: 6 });
      c.run.later(0.4, () => { if (!c.e.dead) fan({ ...c, ang: Math.atan2(c.run.py - c.e.y, c.run.px - c.e.x) }, "spit", 6, 0.95, 175, 0.08, { r: 6 }); });
      return 0.9;
    } },
    { name: "Lunge", at: "mid", windup: 0.75, tele: markCharge(230, 42), go: (c) => { charge(c, 0.24, 230, 470); return 0.6; } },
    { name: "Brood Call", at: "any", windup: 0.7, p2: true, go: (c) => { brood(c, 2); wave(c, 0.1, c.col); return 1; } },
    { name: "Drain Flood", at: "far", windup: 0.7, p2: true, go: (c) => {
      // Two halves of the floor, one after the other: stand where the first one struck.
      const a = pick(c, [0, Math.PI / 2]), px = c.run.px, py = c.run.py, off = c.run.rng.range(-10, 10);
      for (let half = 0; half < 2; half++) for (let i = -3; i <= 3; i++) {
        if ((i + 4) % 2 !== half) continue;
        const o = i * 40 + off, from = { x: px - Math.cos(a) * 170 - Math.sin(a) * o, y: py - Math.sin(a) * 170 + Math.cos(a) * o };
        lane(c, a, 340, 34, 0.85 + half * 0.75, 0.16, half ? "#b8f0d8" : c.col, from);
      }
      return 1.5;
    } },
    { name: "The Drain", at: "mid", windup: 0.8, p2: true, go: (c) => { drain(c, 0.32, 1.5); return 0.6; } },
  ], shift: (c) => { brood(c, 2); rain(c, 6, 110, 24, 0.12, "#ffb04a"); } },
};
