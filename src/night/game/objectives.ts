import { TILE } from "../world/map";
import type { Run } from "./run";
import type { Objective } from "./types";
import { IDLE_GIFTS } from "../data/oddnights";
import { Deeds, tonightsWork } from "./deeds";

const BUFF_LABEL = { damage: "+25% enemy damage", hp: "+30% enemy health", speed: "+15% enemy speed" } as const;

// Place hideouts, shrines, pirate radios and mortar rigs across the city.
export function setupObjectives(run: Run): Objective[] {
  const out: Objective[] = [];
  const { map, rng } = run, tonight = tonightsWork(run); // up to rules 3 always the same numbers
  const sx = map.spawn.x, sy = map.spawn.y;
  const farEnough = (x: number, y: number, min: number) => Math.hypot(x - sx, y - sy) > min && !run.marks.near(x, y, 120) && out.every((o) => Math.hypot(o.x - x, o.y - y) > 260);
  const centre = (b: { x: number; y: number; w: number; h: number }) => ({ x: (b.x + b.w / 2) * TILE, y: (b.y + b.h / 2) * TILE });

  // Gang hideouts on parking lots and yards.
  const lots = rng.shuffle([...map.lots]);
  for (const lot of lots) {
    if (out.filter((o) => o.kind === "hideout").length >= tonight.hideout) break;
    const c = centre(lot);
    if (!farEnough(c.x, c.y, 700)) continue;
    const o: Objective = { kind: "hideout", x: c.x, y: c.y, done: false, label: "Gang Hideout", enemies: [], guardT: 0 };
    const stash = run.addEnemy("stash", c.x, c.y, { objective: o });
    o.enemies!.push(stash);
    const hw = (lot.w * TILE) / 2 - 22, hh = (lot.h * TILE) / 2 - 22;
    for (const [dx, dy] of [[-1, -1], [1, 1]]) o.enemies!.push(run.addEnemy("lookout", c.x + dx * hw, c.y + dy * hh, { objective: o }));
    out.push(o);
  }
  // Fallback: plazas if the city rolled few lots.
  for (const pl of rng.shuffle([...map.plazas])) {
    if (out.filter((o) => o.kind === "hideout").length >= tonight.hideout) break;
    const c = centre(pl);
    if (!farEnough(c.x, c.y, 600)) continue;
    const o: Objective = { kind: "hideout", x: c.x, y: c.y, done: false, label: "Gang Hideout", enemies: [], guardT: 0 };
    o.enemies!.push(run.addEnemy("stash", c.x, c.y, { objective: o }));
    o.enemies!.push(run.addEnemy("lookout", c.x - 40, c.y - 30, { objective: o }));
    o.enemies!.push(run.addEnemy("lookout", c.x + 40, c.y + 30, { objective: o }));
    out.push(o);
  }
  // Lucky Cat shrines on plazas and sidewalks.
  const plazaSpots = rng.shuffle(map.plazas.map(centre));
  for (const p of plazaSpots) {
    if (out.filter((o) => o.kind === "shrine").length >= 4) break;
    if (!farEnough(p.x, p.y - 40, 160)) continue;
    out.push({ kind: "shrine", x: p.x, y: p.y - 40, done: false, label: "Lucky Cat Shrine" });
  }
  const freeSpot = (min: number) => {
    for (let i = 0; i < 400; i++) {
      const x = rng.range(300, map.tiles.length ** 0.5 * TILE - 300), y = rng.range(300, map.tiles.length ** 0.5 * TILE - 300);
      if (run.col.circleBlocked(x, y, 18) || !farEnough(x, y, min)) continue;
      return { x, y };
    }
    return null;
  };
  while (out.filter((o) => o.kind === "shrine").length < tonight.shrine) {
    const p = freeSpot(300);
    if (!p) break;
    out.push({ kind: "shrine", x: p.x, y: p.y, done: false, label: "Lucky Cat Shrine" });
  }
  // Pirate radios buff every enemy until destroyed.
  for (const buff of tonight.radio < 3 ? rng.shuffle(["damage", "hp", "speed"] as const).slice(0, tonight.radio) : (["damage", "hp", "speed"] as const)) {
    const p = freeSpot(800);
    if (!p) continue;
    const o: Objective = { kind: "radio", x: p.x, y: p.y, done: false, label: `Pirate Radio (${BUFF_LABEL[buff]})`, buff, enemies: [] };
    o.enemies!.push(run.addEnemy("radio", p.x, p.y, { objective: o }));
    out.push(o);
  }
  // Mortar rigs.
  for (let i = 0; i < tonight.mortar; i++) {
    const p = freeSpot(600);
    if (!p) continue;
    const o: Objective = { kind: "mortar", x: p.x, y: p.y, done: false, label: "Mortar Rig", enemies: [] };
    o.enemies!.push(run.addEnemy("mortar", p.x, p.y, { objective: o }));
    out.push(o);
  }
  applyRadio(run, out);
  if (tonight.deeds) out.push(...(run.deeds = new Deeds(run, out, tonight.deeds)).list);
  return out;
}

function applyRadio(run: Run, list: Objective[]) {
  run.radioBuff = { damage: 0, hp: 0, speed: 0 };
  for (const o of list) {
    if (o.kind !== "radio" || o.done) continue;
    if (o.buff === "damage") run.radioBuff.damage += 0.25;
    if (o.buff === "hp") run.radioBuff.hp += 0.3;
    if (o.buff === "speed") run.radioBuff.speed += 0.15;
  }
}

export function updateObjectives(run: Run, dt: number) {
  let changed = false; const still = !!run.deeds?.held(run); // rules 4: with a keeper about nobody else gets up
  for (const o of run.objectives) {
    if (o.done || o.deed) continue;
    if (o.kind === "hideout") {
      // Lookouts drop keys; the stash drops a chest. Guards pour out when you get close.
      for (const e of o.enemies!) {
        if (!e.dead || (e as { counted?: boolean }).counted) continue;
        (e as { counted?: boolean }).counted = true;
        if (e.kind === "lookout") run.drop("key", e.x, e.y, 1);
        if (e.kind === "stash") {
          run.drop("chest", e.x, e.y, 0);
          run.pickups[run.pickups.length - 1].rarity = "rare";
          run.drop("key", e.x + 10, e.y, 1);
          for (let i = 0; i < 12; i++) run.drop("caps", e.x, e.y, 3);
        }
      }
      if (o.enemies!.every((e) => e.dead)) {
        o.done = true; changed = true;
        run.score += 4000 * run.heat;
        run.onEvent("toast", "HIDEOUT CLEARED");
        continue;
      }
      const d = Math.hypot(run.px - o.x, run.py - o.y);
      if (still) continue;
      o.guardT! -= dt;
      if (d < 280 && o.guardT! <= 0 && !run.turnNow) { // rules 4: nobody gets between you and a keeper
        o.guardT = 7;
        const n = 3 + Math.floor(run.wave / 3);
        for (let i = 0; i < n; i++) run.addEnemy(run.rng.pick(["rat", "slinger", "hound"] as const), o.x + run.rng.range(-40, 40), o.y + run.rng.range(-30, 30), { shield: run.wave > 1 && run.rng.chance(0.3) ? run.rng.pick(run.affinity) : null });
      }
    } else if (o.kind === "radio" || o.kind === "mortar") {
      if (o.enemies!.every((e) => e.dead)) {
        o.done = true; changed = true;
        run.score += 2500 * run.heat;
        if (o.kind === "radio") {
          if (o.buff === "damage") run.perm.damage += 0.03;
          if (o.buff === "hp") run.perm.hp += 0.06;
          if (o.buff === "speed") run.perm.speed += 0.04;
          run.recompute();
          run.onEvent("toast", `RADIO SILENCED · ${o.buff === "damage" ? "+3% DAMAGE" : o.buff === "hp" ? run.law?.has("lives") ? "NEW ONES ARE WEAKER" : "+6% HEALTH" : "+4% SPEED"}`);
        } else run.onEvent("toast", "MORTAR RIG DESTROYED");
      }
    }
  }
  if (changed) applyRadio(run, run.objectives);
  run.deeds?.step(run, dt);
}

export type Blessing = { id: string; name: string; text: string; apply: (run: Run) => void };
export const BLESSINGS: Blessing[] = [
  { id: "dmg", name: "Golden Claws", text: "+15% damage", apply: (r) => (r.bless.damage += 0.15) },
  { id: "hp", name: "Nine More Lives", text: "+30 max health, full heal", apply: (r) => { r.bless.hp += 30; r.recompute(); r.hp = r.stats.maxHp; } },
  { id: "spd", name: "Zoomies", text: "+12% speed", apply: (r) => (r.bless.speed += 0.12) },
  { id: "area", name: "Big Aura", text: "+20% area", apply: (r) => (r.bless.area += 0.2) },
  { id: "armor", name: "Tough Fur", text: "+2 armor", apply: (r) => (r.bless.armor += 2) },
  { id: "luck", name: "Waving Paw", text: "+20% luck", apply: (r) => (r.bless.luck += 0.2) },
  { id: "multi", name: "Second Helping", text: "+1 projectile", apply: (r) => (r.bless.multi += 1) },
  { id: "haste", name: "Night Owl", text: "Skills recharge 12% faster", apply: (r) => (r.bless.haste += 0.12) },
  { id: "reroll", name: "Second Opinion", text: "+3 rerolls", apply: (r) => (r.rerolls += 3) },
];

export function nearShrine(run: Run) {
  return run.objectives.find((o) => o.kind === "shrine" && !o.used && Math.hypot(run.px - o.x, run.py - o.y) < 34) ?? null;
}
export function rollBlessings(run: Run) {
  run.log.events.push([run.tick, 3, 0]);
  return run.rng.shuffle(BLESSINGS.filter((b) => !run.law?.ids.some((l) => IDLE_GIFTS[l]?.includes(b.id)))).slice(0, 3);
}
export function useShrine(run: Run, o: Objective, b: Blessing, index = -1) {
  if (run.keys <= 0 || o.used) return false;
  run.log.events.push([run.tick, 4, index]);
  run.keys--;
  o.used = true;
  o.done = true;
  b.apply(run);
  run.blessings.push(b.name);
  run.recompute();
  run.score += 1500 * run.heat;
  run.sound?.play("chest");
  run.burst(o.x, o.y - 20, "#ffd25c", 30, 120, "coin");
  return true;
}
