// A keeper comes (rules 4): who, where, what he finds and what he leaves. The hooks in game/run stay one line each; the
// ring itself is game/ringspot, its weather game/airs, the order of the night game/keeperplan, two at once game/pair.
import { ENEMIES, type EnemyKind } from "../data/content";
import { BOSSES } from "./bossdefs";
import { airStep, airTouch, openAir } from "./airs";
import type { Turn } from "./keeperplan";
import { LATE_TRICKS } from "./late";
import { MECHANICS } from "./mechanics";
import { duoOf, duoStep, other } from "./pair";
import { makeRoom, nearFloor, ringSpot } from "./ringspot";
import type { Run } from "./run";
import type { Enemy } from "./types";

/** Who is due on this wave. While one still stands in his ring the next one waits his turn, and comes with the first wave after it. */
export function dueTurn(run: Run, i: number): Turn | null {
  const law = run.law, staff = law?.keeper(i), t = staff ? { ...run.plan.turn(i - 1), wave: i, pair: undefined } : law?.has("staff") ? null : run.plan.at(i);
  if (t) run.owed.push(t);
  return run.boss ? null : run.owed.shift() ?? null;
}

/** Who comes next, for whoever wants to warn somebody: the wave panel, the radio, the traces in the street, the music. */
export function nextTurn(run: Run): Turn | null {
  if (run.rules < 4 || run.stage !== "city") return null;
  if (run.owed.length) return { ...run.owed[0], wave: run.wave + 1 };
  return run.law?.has("staff") ? { ...run.plan.turn(run.wave), wave: run.wave + 1, pair: undefined } : run.plan.next(run.wave + 1);
}

/** The ring of tonight's fight: found, cleared, and the player set down in it. */
export function openRing(run: Run) {
  const s = ringSpot(run.col, run.px, run.py); run.arena = { x: s.x, y: s.y, r: s.r, t: 0 }; run.px = s.px; run.py = s.py;
  makeRoom(run.col, run.walls, run.map.props, run.arena);
  return s;
}
/** The street empties. Whoever runs drops what he carried: with nobody coming after him, that is all the crowd of this fight pays. */
export function scatter(run: Run) {
  const a = run.arena!;
  for (const o of run.enemies) {
    if (o.dead || o.def.structure || o.def.boss) continue; const d = Math.hypot(o.x - a.x, o.y - a.y);
    o.dead = true; if (d < a.r + 140) { run.burst(o.x, o.y - 6, "#8a7a68", 4, 60, "smoke"); if (o.def.xp > 0) run.drop("xp", o.x, o.y, Math.max(1, Math.round(o.def.xp * (o.elite && !o.friend ? 2 : 1)))); }
  }
  // Nothing of theirs goes on without them, and nothing of the street reaches in.
  run.shots = run.shots.filter((s) => !s.hostile); run.telegraphs = []; run.zones = run.zones.filter((z) => !z.hostile); run.rings = run.rings.filter((r) => !r.hostile);
  run.street.list = run.street.list.filter((h) => Math.hypot(h.x - a.x, h.y - a.y) > a.r + 60 || h.kind === "atm" || h.kind === "dealer");
}
/** Where he sets foot: 140 from the player, on ground he fits on. */
export function footing(run: Run, side = 0): { x: number; y: number } {
  const a = run.arena!, from = Math.atan2(a.y - run.py, a.x - run.px) + run.rng.range(-0.6, 0.6) + side;
  for (const [far, body] of [[140, 14], [140, 9], [100, 9]]) for (let i = 0; i < 16; i++) { const w = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.36, x = run.px + Math.cos(w) * far, y = run.py + Math.sin(w) * far; if (Math.hypot(x - a.x, y - a.y) < a.r - 40 && !run.col.circleBlocked(x, y, body)) return { x, y }; }
  return nearFloor(run.col, a.x, a.y, a, 40) ?? { x: a.x, y: a.y };
}
/** Ends the way in: weather, and what a keeper has of his own. */
export function ready(run: Run, t: Turn) {
  openAir(run, t.air); run.turnNow = t;
  // He stands in his ring from the first moment, so that one sees where he is before it begins.
  for (const e of [run.boss, run.second]) if (e?.boss) { e.boss.place = t.n; e.spawn = 0; }
}
/** The first tick after the name card. */
export function begin(run: Run) { run.sound?.play(`c:air:${run.arena?.air?.kind ?? "fire"}`); for (const e of [run.boss, run.second]) if (e && !e.dead) MECHANICS[e.kind]?.begin?.(run, e); }

/** The crew of a keeper for this place in the row: who does not walk the streets yet does not come along either. */
export function crewOf(run: Run, kinds: EnemyKind[]) {
  const ok = kinds.filter((k) => (ENEMIES[k].from ?? 0) <= run.wave); if (ok.length) return ok;
  return ENEMIES[kinds[0]].flying ? (["pigeon"] as EnemyKind[]) : run.wave >= 5 ? (["hound", "rat"] as EnemyKind[]) : (["rat"] as EnemyKind[]);
}

/** Once a tick while a keeper stands. */
export function fightStep(run: Run, dt: number) { airStep(run, dt); duoStep(run, dt); }
export const edge = airTouch;

/** One of two has fallen: the other one takes over, with the trick and the colour of the first. */
export function handOver(run: Run, e: Enemy) {
  const d = duoOf(run, e), left = d && other(run, e); if (!d || !left?.boss) return false;
  d.fell = e.kind; d.turn = left.id; d.busy = false;
  const got = LATE_TRICKS[e.kind], b = left.boss, L = b.late;
  if (got) {
    const own = L?.tricks[0] ?? LATE_TRICKS[left.kind], mine = L ? L.moves.slice(0, L.base) : BOSSES[left.kind]?.moves ?? [], tricks = own && own !== got ? [own, got] : [got];
    b.late = { moves: [...mine, ...tricks], base: mine.length, tricks, lent: ENEMIES[e.kind].name, mixed: L?.mixed ?? false, n: tricks.length > 1 ? 2 : 0, stand: L?.stand ?? false, pair: false };
  }
  b.wears = e.kind;
  return true;
}
/** What the first of two leaves: his stroke, a bang, and the floor to the other one. */
export function firstFalls(run: Run, e: Enemy) {
  run.bossKills++; run.twos++; run.bossKinds.add(e.kind); MECHANICS[e.kind]?.fall?.(run, e);
  run.telegraphs = run.telegraphs.filter((t) => t.own !== e.id); run.score += 5000 * run.heat; run.shake = 1; run.hitStop = 0.2;
  if (e === run.boss) run.boss = run.second; run.second = null;
  const x = e.x, y = e.y, r = e.r; run.particles.push({ x, y, vx: 0, vy: 0, life: 1.3, max: 1.3, color: "#ffffff", size: e.face, kind: "corpse", text: e.kind, big: true });
  for (let i = 0; i < 4; i++) run.later(0.12 + i * 0.16, () => run.explodeFx(x + (Math.random() - 0.5) * r * 2, y - r * 0.6 + (Math.random() - 0.5) * r * 1.4, 18 + Math.random() * 14, i % 2 ? "fire" : null));
  run.onEvent("toast", `${e.def.name.toUpperCase()} IS DOWN. ONE LEFT.`);
}
/** The ring opens. */
export function over(run: Run, e: Enemy) { MECHANICS[e.kind]?.fall?.(run, e); run.turnNow = null; run.duo = null; run.second = null; }
