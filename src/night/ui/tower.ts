// The Tower on the display: what a room still wants in a few words, and the pocket watch in the corner that stands where
// the city has its map. It shows the stroke running, how many are used up, and everybody on the dial.
import { GOAL_HINT, GOAL_NAME, MOVEMENTS, STROKES, type Tower } from "../game/tower";
import type { Run } from "../game/run";
import { ROMAN, selfColor } from "../gfx/towerart";

/** How a quarter introduces itself: its colour, its line, and the line when one comes back in a later climb. */
export const QUARTERS: [color: string, line: string, again: string][] = [
  ["#ffcf6a", "Somebody winds it up every night. Nobody has ever met them.", "Still warm. You only just left."],
  ["#7af0d0", "Thirteen bells hang up here. Twelve of them have been rung.", "The ropes remember your hands."],
  ["#ffe8b0", "From inside, every clock runs backwards.", "Four faces. One of them looks like you."],
  ["#c39bff", "At the top there is a chair, and somebody just got up from it.", "It kept the seat warm."],
];
/** Where the room stands, for the panel at the top. */
export function towerLine(tw: Tower): string {
  if (tw.state === "clear") return "choose a stair";
  if (tw.state === "landing") return tw.goal === "minute" ? "nobody is counting" : "the landing";
  if (tw.state === "rewind") return "time runs back";
  const of = (n: number, all: number, what: string) => `${n} / ${all} ${what}`;
  if (tw.goal === "weights") return of(tw.plates.filter((p) => p.on).length, tw.plates.length, "held");
  if (tw.goal === "winding") return of(tw.wheels.filter((w) => w.p >= 1).length, tw.wheels.length, "wound");
  if (tw.goal === "relay") return of(tw.bells.filter((b) => b.rung).length, tw.bells.length, "rung");
  if (tw.goal === "twins") return tw.breath >= 0 ? `${Math.max(0, 3 - tw.breath).toFixed(1)}s left` : `${tw.pairs} linked`;
  if (tw.goal === "swarm") return `${tw.left} left`;
  if (tw.scales) return tw.scales.even > 0 ? "even" : `${tw.scales.load(0)} : ${tw.scales.load(1)}`;
  if (tw.flame) return of(tw.flame.lamps.filter((l) => l.lit).length, tw.flame.lamps.length, "lit");
  if (tw.watch) return of(tw.watch.locks.filter((l) => l.p >= 1).length, tw.watch.locks.length, "open");
  return tw.goal === "boss" ? "the keeper" : "yourself";
}
/** Under the watch: what to do, and the movements built in so far. */
export function towerNotes(tw: Tower): string {
  const own = MOVEMENTS.filter((m) => tw.has(m.id)), calm = tw.state === "clear" || tw.state === "landing";
  return `<p class="tw-goal"><b>${tw.goal === "minute" ? GOAL_NAME.minute : tw.state === "landing" ? "THE LANDING" : calm ? "UP THE STAIRS" : GOAL_NAME[tw.goal]}</b>${tw.goal === "minute" ? GOAL_HINT.minute : tw.state === "landing" ? "One movement is yours. The lift takes everything home; the stairs go on." : calm ? "Every sign shows the next room, what it pays and what runs across it." : GOAL_HINT[tw.goal]}</p>${own.map((m) => `<p class="tw-move" style="--c:${m.color}" title="${m.text}">${m.name}</p>`).join("")}`;
}
const TAU = Math.PI * 2;
export function drawWatch(c: CanvasRenderingContext2D, tw: Tower, run: Run, t: number) {
  const d = tw.dial, col = QUARTERS[tw.quarter][0], live = tw.state === "stroke" || tw.state === "keeper", back = tw.state === "rewind", k = back ? (tw.t / tw.length) * (1 - Math.min(1, tw.back / 0.95)) : live ? tw.t / tw.length : 1, R = 62, O = 80;
  c.imageSmoothingEnabled = false; c.fillStyle = "#07060f"; c.fillRect(0, 0, 160, 160);
  c.fillStyle = "#141022"; c.beginPath(); c.arc(O, O, R, 0, TAU); c.fill();
  // The part of the stroke that is gone, as a slice.
  if (live || back) { c.fillStyle = back ? "#6aa8ff44" : tw.length - tw.t < 3 ? "#ff5a3a55" : `${col}2e`; c.beginPath(); c.moveTo(O, O); c.arc(O, O, R - 2, -Math.PI / 2, -Math.PI / 2 + (tw.backwards ? -k : k) * TAU, tw.backwards); c.closePath(); c.fill(); }
  c.strokeStyle = col; c.lineWidth = 2; c.beginPath(); c.arc(O, O, R, 0, TAU); c.stroke();
  // Thirteen strokes round the case: used, running, still to come.
  for (let i = 0; i < STROKES; i++) { const a = -Math.PI / 2 + (i / STROKES) * TAU, x = O + Math.cos(a) * 71, y = O + Math.sin(a) * 71, now = i + 1 === tw.stroke, gone = i + 1 < tw.stroke; c.fillStyle = tw.state === "clear" || tw.state === "landing" ? "#3a3450" : now ? "#ffffff" : gone ? selfColor(i + 1) : "#3a3450"; const s = now ? 7 : 5; c.fillRect(Math.round(x - s / 2), Math.round(y - s / 2), s, s); }
  const X = (x: number) => O + ((x - d.cx) / d.rx) * (R - 5), Y = (y: number) => O + ((y - d.cy) / d.ry) * (R - 5), dot = (x: number, y: number, r: number, color: string) => { c.fillStyle = "#07060f"; c.beginPath(); c.arc(X(x), Y(y), r + 1, 0, TAU); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(X(x), Y(y), r, 0, TAU); c.fill(); };
  if (tw.stolen > 0 && live) { c.fillStyle = "#8af4ff55"; c.beginPath(); c.moveTo(O, O); c.arc(O, O, R - 2, -Math.PI / 2 - (tw.stolen / 13) * TAU, -Math.PI / 2); c.closePath(); c.fill(); }
  if (live || back) { const a = tw.turning ? tw.turning.a : -Math.PI / 2 + (tw.backwards ? -k : k) * TAU; c.strokeStyle = tw.works === "hand" ? "#ff8a4a" : "#8a86a4"; c.lineWidth = 2; c.beginPath(); c.moveTo(O, O); c.lineTo(O + Math.cos(a) * (R - 5), O + Math.sin(a) * (R - 5)); c.stroke(); }
  for (const p of d.posts) { c.fillStyle = "#4a4460"; c.fillRect(X(p.x) - 3, Y(p.y - 16) - 3, 7, 7); }
  for (const e of run.enemies) if (!e.dead) dot(e.x, e.y, e.boss ? 4.5 : e.twin ? 3.5 : 1.6, e.twin ? "#ff7ad0" : e.boss ? "#ff3a5a" : "#ff7a5a");
  for (const p of tw.plates) { dot(p.x, p.y, 5, p.on ? "#8affa0" : "#ff9a4a"); if (!p.on && Math.floor(t * 3) & 1) dot(p.x, p.y, 2, "#07060f"); }
  for (const w of tw.wheels) { dot(w.x, w.y, 5.5, "#2c3a50"); c.fillStyle = w.p >= 1 ? "#8affa0" : "#8ae0ff"; c.beginPath(); c.moveTo(X(w.x), Y(w.y)); c.arc(X(w.x), Y(w.y), 5, -Math.PI / 2, -Math.PI / 2 + w.p * TAU); c.closePath(); c.fill(); }
  const next = tw.bells.findIndex((b) => !b.rung); tw.bells.forEach((b, i) => { dot(b.x, b.y, i === next ? 5.5 : 3.5, b.rung ? "#6a5a3a" : i === next ? "#ffe08a" : "#a8843a"); });
  if (tw.scales) tw.scales.pans.forEach((p, i) => { dot(p.x, p.y, 7, tw.scales!.even > 0 ? "#8affa0" : "#c08a34"); c.fillStyle = "#07060f"; c.font = "bold 11px monospace"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(String(tw.scales!.load(i)), X(p.x), Y(p.y) + 1); });
  if (tw.flame) { const f = tw.flame; for (const l of f.lamps) dot(l.x, l.y, 5, l.lit ? "#ffd27a" : "#5a6478"); dot(f.x, f.y, Math.floor(t * 6) & 1 ? 6 : 5, "#ff8a2a"); }
  if (tw.watch) { const w = tw.watch; c.fillStyle = "#d8f04044"; c.beginPath(); c.moveTo(O, O); c.arc(O, O, R - 3, w.a - 0.36, w.a + 0.36); c.closePath(); c.fill(); for (const l of w.locks) { dot(l.x, l.y, 5.5, "#4a4a30"); c.fillStyle = l.p >= 1 ? "#8affa0" : "#d8f040"; c.beginPath(); c.moveTo(X(l.x), Y(l.y)); c.arc(X(l.x), Y(l.y), 5, -Math.PI / 2, -Math.PI / 2 + l.p * TAU); c.closePath(); c.fill(); } dot(d.cx, d.cy, 4, "#d8f040"); }
  if (tw.recall) dot(tw.recall.x, tw.recall.y, Math.floor(t * 8) & 1 ? 6 : 4, tw.recall.stopped ? "#8affa0" : "#8ae0ff");
  for (const s of tw.stairs) dot(s.x, s.y, 5, "#ffcf6a"); for (const p of tw.pedestals) dot(p.x, p.y, 4, p.m.color); if (run.exfil) dot(run.exfil.x, run.exfil.y, 5, "#5af0a0");
  for (const s of tw.shades) dot(s.x, s.y, 3, "#ff3a5a");
  for (const s of tw.selves) dot(s.x, s.y, 3.2, s.turned > 0 ? "#ff3a5a" : s.held > 0 ? "#5a6478" : selfColor(s.n));
  dot(run.px, run.py, 3.6, "#ffffff");
  c.fillStyle = col; c.font = "bold 13px monospace"; c.textAlign = "center"; c.textBaseline = "middle"; const word = tw.state === "clear" || tw.state === "landing" ? "✓" : ROMAN[Math.min(STROKES, tw.stroke)]; c.fillText(word, 14, 12); c.textAlign = "right"; if (live) c.fillText(String(Math.max(0, Math.ceil(tw.length - tw.t))), 156, 12); c.textAlign = "start"; c.textBaseline = "alphabetic";
}
