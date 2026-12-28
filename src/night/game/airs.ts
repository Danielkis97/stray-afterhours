// The border and the air of a fight with a keeper (rules 4). The ring of fire was the only one there was; now it is one of
// five, and each has one small rule of its own. Whatever it is made of, nobody leaves it, and the picture always shows
// where it ends (gfx/airart). A ring without an air (the Depths, the Tower, every night before rules 4) is fire.
//   fire    the edge burns
//   fog     one sees what is near; who walks into the edge comes out on the other side
//   dark    a power cut: four street lamps have a last bit of light in them, for whoever stands by one long enough
//   flood   high water: the tide takes a piece of the ring and gives it back
//   cordon  the city closes the street: the tape throws everybody back, you and the keeper, and it has its price
import type { Enemy } from "./types";
import type { Run } from "./run";
import { nearFloor, RING_FLOOR, walkFloor } from "./ringspot";

export type AirKind = "fire" | "fog" | "dark" | "flood" | "cordon";
export const AIRS: AirKind[] = ["fire", "fog", "dark", "flood", "cordon"];
/** A lamp in a power cut: `hold` counts up while somebody stands by it, `rest` down until it can shine again, `flash` after it went off. */
export type AirLamp = { x: number; y: number; hold: number; rest: number; flash: number };
export type Air = {
  kind: AirKind; t: number; lamps: AirLamp[];
  /** fog: seconds until the edge lets somebody through again, and where the last one went in and came out */ swap: number; gone?: { x: number; y: number; tx: number; ty: number; at: number };
  /** flood: how far the tide may come in, and how far it is in now */ rise: number; in: number;
  /** cordon: the throw one is in */ fling?: { x: number; y: number; t: number };
};
/** What the name card, the wave panel and the death page say about each. */
export const AIR_TEXT: Record<AirKind, { name: string; card: string; hint: string; read: string; touch: string; color: string; src: string }> = {
  fire: { name: "Ring of Fire", card: "THE FIRE CLOSES IN", hint: "Smells of matches", read: "The edge burns, through armor and dash alike.", touch: "THE FLAMES BURN!", color: "#ff7a1a", src: "flames" },
  fog: { name: "Harbour Fog", card: "THE FOG ROLLS IN", hint: "Fog off the harbour", read: "Walk into the fog and you come out on the other side.", touch: "YOU WENT IN HERE. YOU CAME OUT THERE.", color: "#b8c8e0", src: "fog" },
  dark: { name: "Power Cut", card: "THE LIGHTS GO OUT", hint: "The lamps are flickering", read: "Stand by a lamp until it flares. No keeper likes that.", touch: "THE CABLE IS LIVE!", color: "#7ad8ff", src: "cable" },
  flood: { name: "High Water", card: "THE WATER RISES", hint: "The drains are gurgling", read: "The tide comes in and goes out again. Mind the wet line.", touch: "THE WATER PULLS!", color: "#4ac8d8", src: "water" },
  cordon: { name: "The Cordon", card: "THE STREET IS CLOSED", hint: "Somebody is putting up tape", read: "The tape throws you back, for a fee. It throws keepers back too.", touch: "FINE", color: "#ffd23a", src: "cordon" },
};

// ---- numbers of the rules
/** What the edge takes, as a share of the whole health. The fire's fifth is as old as the ring. */
export const EDGE: Record<AirKind, number> = { fire: 0.2, fog: 0, dark: 0.15, flood: 0.1, cordon: 0.06 };
export const FOG_AGAIN = 5, FOG_HORN = 15, FOG_CLEAR = 4;
export const LAMP_REACH = 30, LAMP_HOLD = 1.1, LAMP_REST = 16, LAMP_FLASH = 150, LAMP_DAZE = 1.8;
export const TIDE = 17, TIDE_MARK = 9, TIDE_IN = 10.6, TIDE_BACK = 14.6, TIDE_MAX = 64;
export const FINE = 5, FLING = 0.26, FLING_SPEED = 430, TANGLE = 1.5;

/** 0 low, 1 high; the wet line is drawn from TIDE_MARK on. */
export const tide = (t: number) => { const q = t % TIDE, k = q < TIDE_IN ? 0 : q < TIDE_IN + 1.8 ? (q - TIDE_IN) / 1.8 : q < TIDE_BACK ? 1 : Math.max(0, 1 - (q - TIDE_BACK) / 1.8); return k * k * (3 - 2 * k); };
/** Whether the water comes in within the next `secs`: it pushes whoever stands in its way. */
export const tideComes = (air: Air | undefined, secs: number) => !!air?.rise && air.t % TIDE > TIDE_IN - secs && air.t % TIDE < TIDE_IN + 1.8;
/** The horn blows, and for a moment one sees the whole ring. */
export const fogClear = (t: number) => { const q = t % FOG_HORN - (FOG_HORN - FOG_CLEAR); return q < 0 ? 0 : Math.min(1, q / 0.8, (FOG_CLEAR - q) / 0.8); };

export function openAir(run: Run, kind: AirKind) {
  const a = run.arena!, air: Air = { kind, t: 0, lamps: [], swap: 0, rise: 0, in: 0 }; a.air = air;
  if (kind === "dark") for (let i = 0; i < 4; i++) { const w = Math.PI / 4 + (i * Math.PI) / 2, p = nearFloor(run.col, a.x + Math.cos(w) * a.r * 0.56, a.y + Math.sin(w) * a.r * 0.56, a, 44); if (p && !air.lamps.some((l) => Math.hypot(l.x - p.x, l.y - p.y) < 90)) air.lamps.push({ ...p, hold: 0, rest: 0, flash: 0 }); }
  // The tide only takes what the ring can spare.
  if (kind === "flood") for (let k = TIDE_MAX; k >= 16 && !air.rise; k -= 16) if (walkFloor(run.col, a.x, a.y, a.r - k) >= RING_FLOOR) air.rise = k;
}

/** How much of the ring its air takes away at the moment. */
export const airIn = (air?: Air) => air?.in ?? 0;

/** Whom a flash or the tape stops: not in the air, not while it changes, not twice at once. */
export function daze(run: Run, e: Enemy, secs: number) {
  const b = e.boss; if (!b || e.state === 9 || (b.inv ?? 0) > 0 || (b.z ?? 0) > 4 || b.dazed && run.time < b.dazed) return false;
  run.telegraphs = run.telegraphs.filter((t) => t.own !== e.id);
  b.mk = 0; b.held = false; b.air = undefined; b.z = 0; b.dazed = run.time + secs + 6; e.tell = false;
  if (e.kind === "ratking") { e.state = 0; e.cd = Math.max(e.cd, secs); } else { e.state = 2; e.t = secs; }
  b.stars = run.time + secs;
  run.particles.push({ x: e.x, y: e.y - e.r * 2 - 26, vx: 0, vy: -8, life: 1.2, max: 1.2, color: "#fff0a8", size: 1, kind: "text", text: "DAZED", big: true });
  return true;
}
const keepers = (run: Run) => [run.boss, run.second].filter((e): e is Enemy => !!e && !e.dead);

/** Once a tick while the fight runs. */
export function airStep(run: Run, dt: number) {
  const a = run.arena, air = a?.air; if (!a || !air) return;
  const was = air.t; air.t += dt; air.swap = Math.max(0, air.swap - dt);
  if (air.kind === "fog" && was % FOG_HORN < FOG_HORN - FOG_CLEAR && air.t % FOG_HORN >= FOG_HORN - FOG_CLEAR) run.sound?.play("c:air:horn");
  if (air.kind === "flood" && air.rise) {
    air.in = air.rise * tide(air.t);
    if (was % TIDE < TIDE_MARK && air.t % TIDE >= TIDE_MARK) run.sound?.play("c:air:tide");
  }
  for (const l of air.lamps) {
    l.rest = Math.max(0, l.rest - dt); l.flash = Math.max(0, l.flash - dt);
    const by = !l.rest && Math.hypot(run.px - l.x, (run.py - l.y) * 1.3) < LAMP_REACH, held = l.hold;
    l.hold = by ? l.hold + dt : Math.max(0, l.hold - dt * 2);
    if (by && !held) run.sound?.play("c:air:hum");
    if (l.hold < LAMP_HOLD) continue;
    l.hold = 0; l.rest = LAMP_REST; l.flash = 0.6; run.sound?.play("c:air:flare"); run.shake = Math.max(run.shake, 0.4);
    run.particles.push({ x: l.x, y: l.y - 6, vx: 0, vy: 0, life: 0.45, max: 0.45, color: "#fff4d0", size: LAMP_FLASH, kind: "ring" });
    for (const e of keepers(run)) if (Math.hypot(e.x - l.x, e.y - l.y) < LAMP_FLASH + e.r) daze(run, e, LAMP_DAZE);
    for (const e of run.enemies) if (!e.dead && !e.def.boss && !e.def.structure && Math.hypot(e.x - l.x, e.y - l.y) < LAMP_FLASH) e.stun = Math.max(e.stun, LAMP_DAZE);
  }
  if (air.fling) {
    const f = air.fling, p = { x: run.px, y: run.py }; f.t -= dt; run.walk(p, f.x * FLING_SPEED * dt, f.y * FLING_SPEED * dt, 5); run.px = p.x; run.py = p.y; run.root = Math.max(run.root, 0.02);
    if (f.t <= 0) air.fling = undefined;
  }
}

/** The player is at the edge: `ux`, `uy` point outwards. They have been put back already. */
export function airTouch(run: Run, ux: number, uy: number) {
  const a = run.arena!, air = a.air!, T = AIR_TEXT[air.kind], hurt = (k: number, rest: number) => {
    if (run.iframes > 0 || !k) return false;
    run.src = T.src; run.hurtPlayer(run.stats.maxHp * k, { x: run.px + ux * 20, y: run.py + uy * 20 }, true); run.iframes = Math.max(run.iframes, rest); run.src = ""; run.onEvent("toast", T.touch); return true;
  };
  if (air.kind === "fog") {
    if (air.swap > 0 || air.t < 0.2) return;
    const to = nearFloor(run.col, a.x - ux * (run.arenaRadius() - 40), a.y - uy * (run.arenaRadius() - 40), a, 34); if (!to) return;
    air.gone = { x: run.px, y: run.py, tx: to.x, ty: to.y, at: run.time }; air.swap = FOG_AGAIN;
    run.px = to.x; run.py = to.y; run.dashT = 0; run.iframes = Math.max(run.iframes, 0.35); run.sound?.play("c:air:swap"); run.onEvent("toast", T.touch); return;
  }
  if (air.kind === "cordon") {
    if (air.fling) return;
    air.fling = { x: -ux, y: -uy, t: FLING }; run.dashT = 0; run.sound?.play("c:air:twang");
    // The city takes caps. Who has none pays with something else.
    if (run.iframes > 0) return;
    if (run.caps >= FINE) { run.caps -= FINE; run.iframes = 0.5; run.onEvent("toast", `${T.touch}: ${FINE} CAPS`); run.particles.push({ x: run.px, y: run.py - 30, vx: 0, vy: -26, life: 0.9, max: 0.9, color: T.color, size: 1, kind: "text", text: `-${FINE} CAPS`, big: true }); }
    else { run.src = T.src; run.hurtPlayer(run.stats.maxHp * EDGE.cordon, { x: run.px + ux * 20, y: run.py + uy * 20 }, true); run.iframes = Math.max(run.iframes, 0.5); run.src = ""; run.onEvent("toast", "NO CAPS? THEN THE OTHER WAY."); }
    return;
  }
  if (hurt(EDGE[air.kind], 1) && air.kind === "dark") run.root = Math.max(run.root, 0.35);
}

/** A keeper runs into the edge: the tape holds him for a moment. */
export function airHolds(run: Run, e: Enemy) {
  if (run.arena?.air?.kind === "cordon" && e.state === 3 && e.boss?.mk === 2 && daze(run, e, TANGLE)) run.sound?.play("c:air:twang");
}
