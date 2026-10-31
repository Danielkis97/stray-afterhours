import { lv, sprite, type Pack } from "./api";
import type { Pix } from "../gfx/pixel";
import type { Run } from "../game/run";
import type { Enemy, OwnedSkill, Shot } from "../game/types";

// Street skills, part 2 (owner 31.10.: "more street skills", two per element, open to every Stray). More city junk:
// a balcony grill and microwave popcorn (fire), an ice cube tray and a frozen turkey (frost), jumper cables and fairy
// lights (volt), a trash panda raid and a manhole geyser (toxic), an endless receipt and an arcade coin pusher (cash).
// Every shape is new for the street pool: turret, delayed cluster, mines, bowling, tether, trailing tail, roaming
// summon, eruption chain, unrolling line and pushing wall.

const GOLD = "#ffd23a";
const TAU = Math.PI * 2;

// Sprite with a 1 px margin so the ink outline never gets clipped at the canvas edge.
function px(key: string, w: number, h: number, paint: (p: Pix) => void) {
  return sprite(key, w + 2, h + 2, (p) => { p.ox = 1; p.oy = 1; paint(p); });
}

// ---------------------------------------------------------------- sprites
// A little kettle grill on three legs: sausages on the grate, flames licking up between them (2 frames).
function grill(frame: number) {
  const f = frame & 1;
  return px(`street2-grill:${f}`, 16, 17, (p) => {
    p.poly([[3, 7], [5, 1 + f], [7, 7]], "#ff8a2a"); p.poly([[8, 7], [10, 2 - f], [12, 7]], "#ff8a2a"); p.poly([[11, 7], [13, 3 + f], [15, 7]], "#ff6a2a");
    p.set(5, 4 + f, "#ffd25c"); p.set(10, 4 - f, "#ffd25c"); p.set(13, 5, "#ffe08a");
    p.rect(2, 5, 5, 2, "#c8502a"); p.hline(2, 5, 5, "#f0906a"); p.set(4, 6, "#5a1a0a");
    p.rect(9, 6, 5, 2, "#c8502a"); p.hline(9, 6, 5, "#f0906a"); p.set(11, 7, "#5a1a0a");
    p.hline(0, 8, 16, "#c8ccd8");
    p.rect(1, 9, 14, 3, "#2a2a34"); p.hline(1, 9, 14, "#4a4a5a"); p.set(2, 10, "#8a8a9a");
    p.rect(2, 12, 12, 1, "#22222a"); p.rect(4, 13, 8, 1, "#1a1a22");
    p.line(4, 14, 2, 16, "#6a6a7a"); p.line(11, 14, 13, 16, "#6a6a7a"); p.vline(8, 14, 3, "#6a6a7a");
  });
}
// A grilled sausage with char marks.
function sausage() {
  return px("street2-sausage", 9, 4, (p) => {
    p.rect(1, 0, 7, 4, "#c8502a"); p.hline(1, 0, 7, "#f0906a"); p.hline(1, 3, 7, "#8a2a1a");
    p.set(0, 1, "#a83a1a"); p.set(0, 2, "#a83a1a"); p.set(8, 1, "#a83a1a"); p.set(8, 2, "#a83a1a");
    p.set(3, 1, "#4a1408"); p.set(4, 2, "#4a1408"); p.set(6, 1, "#4a1408");
  });
}
// A microwave popcorn bag, puffed up, red and white with a yellow POP label.
function popBag() {
  return px("street2-popbag", 12, 14, (p) => {
    p.poly([[1, 3], [11, 3], [12, 13], [0, 13]], "#f6f0e0"); p.poly([[2, 0], [10, 0], [11, 4], [1, 4]], "#ffffff");
    for (let x = 1; x < 12; x += 3) p.rect(x, 5, 2, 8, "#d8302a");
    p.rect(3, 7, 6, 3, "#ffd25c"); p.hline(4, 8, 4, "#c8302a");
    p.set(3, 1, "#fff3b0"); p.set(7, 1, "#fff3b0"); p.set(9, 2, "#fff3b0");
  });
}
// A popcorn kernel heating up: yellow, then glowing orange (2 frames, it trembles).
function kernel(frame: number) {
  const f = frame & 1;
  return px(`street2-kernel:${f}`, 4, 5, (p) => {
    p.ball(2, 2 + f * 0.5, 1.8, 2.2, f ? "#ff8a2a" : "#ffd25c", "#fff3b0", f ? "#c8401a" : "#c8901a");
    p.set(1, 4, "#f6f0e0");
  });
}
// A popped piece of popcorn: white puffs with a yellow heart.
function popped() {
  return px("street2-popped", 7, 6, (p) => {
    p.disc(2, 3, 2, "#f6f0e0"); p.disc(5, 2, 2, "#ffffff"); p.disc(4, 4, 1.6, "#f0e8d0");
    p.set(4, 3, "#ffd25c"); p.set(1, 2, "#ffffff"); p.set(5, 1, "#ffffff");
  });
}
// A giant striped popcorn bucket heaped with popcorn (evolved Microwave Popcorn).
function bucket(frame: number) {
  const f = frame & 1;
  return px(`street2-bucket:${f}`, 18, 20, (p) => {
    p.poly([[1, 7], [17, 7], [15, 20], [3, 20]], "#f6f0e0");
    for (let i = 0; i < 4; i++) p.poly([[2 + i * 4, 7], [4 + i * 4, 7], [4.5 + i * 3.5, 20], [3 + i * 3.5, 20]], "#d8302a");
    p.hline(1, 7, 17, "#ffffff");
    for (let i = 0; i < 6; i++) p.disc(3 + i * 2.5, 5 - (i % 2) - (f && i % 3 === 1 ? 1 : 0), 2, i % 2 ? "#ffffff" : "#f0e8d0");
    p.disc(8, 2 - f, 2, "#ffffff"); p.disc(11, 3, 1.6, "#f6f0e0");
    p.set(6, 4, "#ffd25c"); p.set(12, 3, "#ffd25c"); p.set(9, 1 - f, "#ffd25c");
  });
}
// A clear ice cube with a glint that blinks (2 frames).
function cube(frame: number) {
  const f = frame & 1;
  return px(`street2-cube:${f}`, 8, 8, (p) => {
    p.rect(0, 2, 6, 6, "#7ac8f0"); p.poly([[0, 2], [2, 0], [8, 0], [6, 2]], "#d8f6ff"); p.poly([[6, 2], [8, 0], [8, 6], [6, 8]], "#4a9ad0");
    p.vline(0, 2, 6, "#bfe8ff"); p.set(1, 3, "#ffffff"); p.set(2, 4, "#e8faff");
    if (f) { p.set(4, 1, "#ffffff"); p.set(3, 5, "#ffffff"); }
  });
}
// A blue plastic ice cube tray with six cubes in it (icon).
function tray() {
  return px("street2-tray", 18, 10, (p) => {
    p.poly([[0, 2], [18, 2], [16, 10], [2, 10]], "#3a7ad8"); p.hline(0, 2, 18, "#8ab8ff");
    for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { p.rect(2 + i * 5, 3 + j * 3, 4, 3, "#bfe8ff"); p.set(2 + i * 5, 3 + j * 3, "#ffffff"); }
    p.rect(7, 0, 4, 2, "#d8f6ff"); p.set(7, 0, "#ffffff");
  });
}
// A rock-hard supermarket turkey, frosted over, with a price sticker (2 frames: the frost glints).
function turkey(frame: number) {
  const f = frame & 1;
  return px(`street2-turkey:${f}`, 18, 15, (p) => {
    // Two drumsticks sticking up with white bone knobs, the classic roast shape, then the plump body over them.
    p.line(5, 7, 3, 3, "#d8b488", 3); p.line(13, 7, 15, 3, "#d8b488", 3);
    p.rect(2, 1, 2, 2, "#f6f6fa"); p.set(1, 0, "#ffffff"); p.set(4, 0, "#ffffff");
    p.rect(15, 1, 2, 2, "#f6f6fa"); p.set(14, 0, "#ffffff"); p.set(17, 0, "#ffffff");
    p.ball(9, 9, 8, 5.5, "#e8c89a", "#fff0d8", "#b8946a");
    p.hline(5, 5, 7, "#ffffff"); p.set(4, 6, "#e8faff"); p.set(2, 9, "#bfe8ff"); p.set(15, 11, "#bfe8ff"); p.set(13, 7, "#bfe8ff"); p.set(8, 14, "#bfe8ff");
    p.rect(10, 9, 4, 3, "#ffd25c"); p.hline(11, 10, 2, "#d8302a");
    p.set(f ? 6 : 12, 6, "#ffffff"); p.set(f ? 4 : 15, f ? 11 : 9, "#ffffff");
  });
}
// A car battery: black box, red and black posts, a lightning sticker and a charge light that blinks (2 frames).
function battery(frame: number) {
  const f = frame & 1;
  return px(`street2-battery:${f}`, 14, 11, (p) => {
    p.rect(0, 3, 14, 8, "#2a2a36"); p.hline(0, 3, 14, "#4a4a5e"); p.vline(13, 3, 8, "#1a1a24");
    p.rect(2, 1, 3, 2, "#d8302a"); p.set(2, 1, "#ff7a6a"); p.rect(9, 1, 3, 2, "#5a5a6e"); p.set(9, 1, "#8a8aa0");
    p.poly([[9, 4], [7, 7], [9, 7], [8, 10], [11, 6], [9, 6], [10, 4]], "#ffd25c");
    p.set(12, 9, f ? "#5aff6a" : "#1a6a2a");
    p.hline(2, 6, 3, "#ff7a6a"); p.vline(3, 5, 3, "#ff7a6a");
  });
}
// A crocodile clamp, red or black, jaws open toward the right.
function clamp(red: boolean) {
  const c = red ? "#e8302a" : "#3a3a4a", l = red ? "#ff8a7a" : "#6a6a80";
  return px(`street2-clamp:${red ? 1 : 0}`, 9, 7, (p) => {
    p.poly([[0, 1], [6, 0], [9, 1], [6, 3], [0, 3]], c); p.poly([[0, 4], [6, 4], [9, 6], [6, 7], [0, 6]], c);
    p.hline(1, 1, 4, l); p.hline(1, 4, 4, l);
    p.set(7, 2, "#d8dce8"); p.set(8, 2, "#d8dce8"); p.set(7, 4, "#d8dce8"); p.set(8, 5, "#d8dce8");
  });
}
// One link of jumper cable (drawn over and over along the cable).
function wire(red: boolean) {
  return px(`street2-wire:${red ? 1 : 0}`, 2, 2, (p) => { p.rect(0, 0, 2, 2, red ? "#d8302a" : "#3a3a4a"); p.set(0, 0, red ? "#ff8a7a" : "#7a7a90"); });
}
// A fairy light bulb on its green socket; it twinkles on and off (2 frames lit/dim), four colours.
const BULB: [string, string, string][] = [["#ff4a4a", "#ffb0a0", "#7a1a1a"], ["#5aff6a", "#c8ffc0", "#1a6a2a"], ["#ffe060", "#fff6c0", "#7a6a1a"], ["#5ab8ff", "#c8ecff", "#1a4a7a"]];
function bulb(col: number, frame: number) {
  const lit = ((frame >> 1) & 1) === 0, [hi, glint, dim] = BULB[col];
  return px(`street2-bulb:${col}:${lit ? 1 : 0}`, 5, 8, (p) => {
    p.rect(1, 0, 3, 2, "#2a6a3a"); p.set(1, 0, "#5aa86a");
    p.ball(2, 4.5, 2.4, 3.2, lit ? hi : dim, lit ? glint : hi, lit ? hi : dim);
    if (lit) { p.set(2, 4, "#ffffff"); p.set(1, 3, glint); }
  });
}
// A bit of the green fairy light cord between two bulbs.
function cord() {
  return px("street2-cord", 2, 1, (p) => { p.hline(0, 0, 2, "#2a6a3a"); });
}
// A sagging string of four bulbs (icon).
function lightString() {
  return px("street2-lights", 20, 12, (p) => {
    for (let x = 0; x < 20; x++) p.set(x, Math.round(2 + Math.sin((x / 19) * Math.PI) * 4), "#2a6a3a");
    [2, 7, 12, 17].forEach((x, i) => {
      const y = Math.round(2 + Math.sin((x / 19) * Math.PI) * 4) + 1, [hi, glint] = BULB[i];
      p.rect(x - 1, y, 3, 1, "#2a6a3a"); p.ball(x, y + 3, 1.8, 2.4, hi, glint, hi); p.set(x, y + 2, "#ffffff");
    });
  });
}
// A raccoon scampering right: grey coat, black bandit mask, white face, ringed tail (2 run frames).
function raccoon(frame: number) {
  const f = frame & 1;
  return px(`street2-raccoon:${f}`, 17, 11, (p) => {
    // A bushy tail, one piece, with dark rings; it flicks up and down with the run.
    p.ball(3.5, 4 - f, 3.8, 2, "#a8a8b8", "#d8d8e4", "#7a7a8a");
    for (const x of [1, 3, 5]) p.vline(x, 3 - f, 3, "#2a2a34");
    p.set(0, 4 - f, "#2a2a34");
    p.ball(9, 6, 4.5, 3.2, "#8a8a9a", "#b8b8c8", "#5a5a6a");
    p.ball(13, 4, 3, 2.6, "#c8c8d4", "#ffffff", "#8a8a9a");
    p.hline(11, 4, 5, "#1a1a22"); p.set(13, 4, "#ffffff"); p.set(15, 4, "#ffffff"); p.set(14, 3, "#e8e8f0");
    p.set(16, 5, "#16121f"); p.set(11, 1, "#5a5a6a"); p.set(14, 1, "#5a5a6a"); p.set(11, 2, "#8a8a9a"); p.set(14, 2, "#8a8a9a");
    if (f) { p.vline(7, 9, 2, "#3a3a44"); p.vline(11, 8, 2, "#3a3a44"); } else { p.vline(6, 8, 2, "#3a3a44"); p.vline(12, 9, 2, "#3a3a44"); }
  });
}
// A grey wheelie bin, lid flipped open (the raccoons come out of it).
function bin() {
  return px("street2-bin", 12, 16, (p) => {
    p.poly([[1, 4], [11, 4], [10, 15], [2, 15]], "#5a6a5a"); p.vline(1, 4, 11, "#7a8a7a"); p.vline(10, 4, 11, "#3a4a3a");
    p.poly([[0, 3], [12, 3], [10, 0], [2, 0]], "#4a5a4a"); p.hline(2, 0, 8, "#7a8a7a");
    p.hline(3, 7, 6, "#3a4a3a"); p.hline(3, 10, 6, "#3a4a3a");
    p.disc(3, 15, 1.5, "#1a1a22"); p.disc(9, 15, 1.5, "#1a1a22");
    p.set(5, 2, "#ffe060"); p.set(8, 1, "#8cf05a");
  });
}
// Rubbish the raccoons throw: a banana peel, a fish skeleton, a dented can.
function peel() {
  return px("street2-peel", 9, 7, (p) => {
    p.poly([[4, 0], [5, 0], [5, 3], [8, 6], [6, 6], [4.5, 4], [3, 6], [1, 6], [4, 3]], "#ffe060");
    p.vline(4, 1, 3, "#c8a82a"); p.set(4, 0, "#5a4a1a"); p.set(1, 6, "#8a6a1a"); p.set(7, 6, "#8a6a1a");
  });
}
function fishbone() {
  return px("street2-fishbone", 10, 6, (p) => {
    p.hline(2, 3, 6, "#e8e8f0");
    for (const x of [3, 5, 7]) { p.set(x, 2, "#e8e8f0"); p.set(x, 4, "#e8e8f0"); p.set(x - 1, 1, "#c8c8d4"); p.set(x - 1, 5, "#c8c8d4"); }
    p.ball(8.5, 3, 1.6, 2, "#d8d8e0", "#ffffff", "#a8a8b8"); p.set(9, 2, "#16121f");
    p.poly([[0, 1], [2, 3], [0, 5]], "#c8c8d4");
  });
}
function can() {
  return px("street2-can", 6, 8, (p) => {
    p.rect(0, 1, 6, 7, "#5aa83a"); p.hline(0, 1, 6, "#a8a8b8"); p.hline(0, 7, 6, "#8a8a9a");
    p.vline(0, 2, 5, "#8cf05a"); p.set(3, 3, "#e8ff9a"); p.set(2, 5, "#2a6a2a"); p.set(4, 4, "#2a6a2a");
    p.set(1, 0, "#a8a8b8"); p.set(4, 0, "#a8a8b8");
  });
}
// A cast-iron manhole cover seen at an angle, a grid cast into it.
function cover() {
  return px("street2-cover", 14, 10, (p) => {
    p.ellipse(7, 5, 7, 4.5, "#6a6e7e"); p.ellipse(7, 5, 5.5, 3.2, "#8a8ea0");
    for (let x = 3; x <= 11; x += 2) p.vline(x, 3, 5, "#5a5e6e");
    p.hline(2, 5, 11, "#5a5e6e"); p.set(4, 2, "#c8ccd8"); p.set(5, 2, "#c8ccd8");
  });
}
// A column of sewer goo blasting out of the ground (3 frames).
function geyser(frame: number) {
  const f = ((frame % 3) + 3) % 3;
  return px(`street2-geyser:${f}`, 14, 28, (p) => {
    p.poly([[4, 4], [10, 4], [12, 28], [2, 28]], "#5aa83a");
    p.poly([[5, 4], [8, 4], [8, 28], [5, 28]], "#8cf05a");
    p.vline(6, 6 + f * 3, 12, "#e8ff9a");
    p.disc(7, 4, 4, "#8cf05a"); p.disc(4 + f, 2, 2, "#5aa83a"); p.disc(10 - f, 1, 2, "#8cf05a");
    p.set(3, 10 + f * 4, "#e8ff9a"); p.set(11, 16 - f * 3, "#2a6a2a"); p.set(8, 20 + f, "#2a6a2a");
    p.ellipse(7, 26, 6.5, 2, "#3a8a2a");
  });
}
// A strip of receipt paper with printed lines; many of them make the whole receipt.
function paper() {
  return px("street2-paper", 10, 5, (p) => {
    p.rect(0, 0, 10, 5, "#f6f0e0"); p.hline(0, 0, 10, "#ffffff");
    p.hline(1, 2, 4, "#8a8aa0"); p.hline(7, 2, 2, "#8a8aa0"); p.hline(1, 3, 2, "#b8b8c8"); p.set(8, 3, "#b8b8c8");
  });
}
// A receipt roll with the long tail hanging out (icon).
function receiptRoll() {
  return px("street2-roll", 16, 18, (p) => {
    p.poly([[9, 6], [14, 6], [12, 18], [5, 18], [7, 12]], "#f6f0e0");
    for (let y = 8; y < 17; y += 2) p.hline(8, y, 4, "#8a8aa0");
    p.set(6, 17, "#ffffff");
    p.ball(6, 5, 5.5, 4.5, "#f6f0e0", "#ffffff", "#c8c0b0"); p.disc(6, 5, 1.6, "#8a8aa0"); p.set(6, 5, "#3a3a4a");
    p.hline(11, 15, 2, "#d8302a");
  });
}
// A stack of gold coins (2 frames: the shine moves).
function stack(frame: number) {
  const f = frame & 1;
  return px(`street2-stack:${f}`, 8, 12, (p) => {
    for (let i = 0; i < 5; i++) { const y = 10 - i * 2; p.ellipse(4, y, 4, 1.6, i % 2 ? "#e8b82a" : GOLD); p.hline(1, y + 1, 6, "#b8801a"); }
    p.ellipse(4, 2, 4, 1.6, "#fff3b0"); p.set(4, 2, "#b8801a");
    p.set(f ? 1 : 6, f ? 6 : 8, "#ffffff");
  });
}

// ---------------------------------------------------------------- helpers
// A shower of gold coins from a point (cosmetic).
function coins(run: Run, x: number, y: number, n: number) {
  for (let i = 0; i < n && run.particles.length < 820; i++) {
    const a = Math.random() * TAU, v = 40 + Math.random() * 70;
    run.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 50, life: 0.7, max: 0.7, color: GOLD, size: 2, kind: "coin", grav: 220 });
  }
}
const pushable = (e: Enemy) => !e.def.boss && !e.def.structure;
// Ice cubes waiting on the street, per owned skill, with a fuse when a neighbour went off (Ice Machine).
const trays = new WeakMap<OwnedSkill, { s: Shot; fuse: number }[]>();
// Fairy lights per owned skill: the path you walked, and the bulbs and cord bits laid along it.
const lights = new WeakMap<OwnedSkill, { trail: { x: number; y: number }[]; bulbs: Shot[]; cords: Shot[] }>();

export const street2 = {
  skills: {
    // ------------------------------------------------------------ fire
    bbqgrill: { name: "Balcony Grill", element: "fire", cooldown: 7, damage: 8, icon: 280, sound: "street2-sizzle",
      describe: (n: number) => `Set up a little charcoal grill for ${(5 + n * 0.5).toFixed(1)}s. Every half second it flips ${1 + Math.floor(n / 3)} hot sausage${n >= 3 ? "s" : ""} at enemies around it for ${lv(n, 8, 2.6)} damage, and it burns anyone who leans on it.`,
      evo: { name: "Propane Panic", text: "When the barbecue is over, the gas bottle blows up in a huge fireball and leaves the street burning." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), gx = run.px + t.x * 28, gy = run.py + t.y * 20 + 4;
        const life = (5 + s.level * 0.5) * st.duration, n = 1 + Math.floor(s.level / 3) + st.multi, reach = 130 * st.area, m = new Map<number, number>();
        k.toss(run, "street2-grill", gx, gy, c.dmg, "fire", 0.35, () => {
          k.impact(run, gx, gy, 8, "blunt", false, "#ffb060");
          let flip = 0.3, done = false;
          k.junk(run, "street2-grill", gx, gy - 4, 0, 0, c.dmg, "fire", { inert: true, ghost: true, life, spin: 0, tick: (g, dt) => {
            if (Math.random() < dt * 10 && run.particles.length < 800) run.particles.push({ x: gx + (Math.random() - 0.5) * 8, y: gy - 16, vx: (Math.random() - 0.5) * 8, vy: -22, life: 0.9, max: 0.9, color: "#8a8a9a", size: 2, kind: "smoke" });
            // Too close to the grill: hot.
            run.eachEnemyNear(gx, gy, 34, (e) => {
              if (Math.hypot(e.x - gx, e.y - gy) > 12 + e.r || run.time - (m.get(e.id) ?? -9) < 0.5) return;
              m.set(e.id, run.time);
              run.dealDamage(e, g.damage * 0.6, "fire", { burn: g.damage * 0.3, knock: 90, kx: Math.sign(e.x - gx) || 1, ky: 0 });
            });
            flip -= dt;
            if (flip <= 0 && g.life > 0) {
              flip = 0.5 * st.haste;
              for (let i = 0; i < n; i++) {
                const e = run.randomNear(gx, gy, reach);
                if (!e) break;
                const tx = e.x + run.rng.range(-6, 6), ty = e.y + run.rng.range(-4, 4);
                k.junk(run, "street2-sausage", gx, gy - 10, 0, 0, g.damage, "fire", { sx: gx, sy: gy - 10, tx, ty, flight: 0.4, life: 1.4, spin: 9,
                  land: (b) => { k.blast(run, tx, ty, 14 * st.area, b.damage, "fire", {}, 60); k.impact(run, tx, ty - 3, 6, "fire"); } });
              }
              if (Math.random() < 0.15) k.quip(run, gx, gy - 26, "TSSS", "#ffb060", 1);
            }
            if (c.evo && g.life <= 0 && !done) {
              // Propane Panic: the gas bottle goes.
              done = true;
              const R = 60 * st.area;
              k.blast(run, gx, gy, R, g.damage * 4, "fire", {}, 230);
              k.impact(run, gx, gy - 6, 28, "fire", true);
              run.zones.push({ kind: "fire", x: gx, y: gy, r: R * 0.65, dps: g.damage * 0.8, el: "fire", t: 0, life: 3 * st.duration, tick: 0, hostile: false, lv: s.level });
              k.quip(run, gx, gy - 40, "KABOOM!", "#ff8a2a", 1);
              run.shake = Math.min(1, run.shake + 0.4);
            }
          } });
        }, { spin: 0 });
      } },
    popcorn: { name: "Microwave Popcorn", element: "fire", cooldown: 3.2, damage: 10, icon: 281, sound: "street2-pop",
      describe: (n: number) => `Throw a bag of microwave popcorn into the crowd. ${5 + n} hot kernels scatter, heat up and go off one by one for ${lv(n, 10, 3)} damage and a burn, then the popcorn hops away and pops once more.`,
      evo: { name: "Movie Night", text: "A giant popcorn bucket crashes into the crowd and keeps spewing hot kernels for three seconds." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.3; return; }
        // One kernel: sits and trembles, pops, and the popcorn hops off and pops again for half.
        const sit = (x: number, y: number, dmg: number) => {
          k.junk(run, "street2-kernel", x, y, 0, 0, dmg, "fire", { inert: true, ghost: true, life: 0.3 + run.rng.range(0, 1), spin: 0, tick: (kn) => {
            if (kn.life > 0) return;
            k.blast(run, x, y, 14 * st.area, kn.damage, "fire", { burn: kn.damage * 0.25 }, 50);
            k.impact(run, x, y - 3, 5, "fire");
            run.burst(x, y - 3, "#fff6d0", 4, 70, "shard");
            k.quip(run, x, y - 14, "POP", "#fff3b0", 0.2);
            const a = run.rng.range(0, TAU), d = run.rng.range(16, 30), tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.7;
            k.junk(run, "street2-popped", x, y - 3, 0, 0, kn.damage * 0.5, "fire", { sx: x, sy: y - 3, tx, ty, flight: 0.3, life: 1.3, spin: 10,
              land: (b) => { k.blast(run, tx, ty, 12 * st.area, b.damage, "fire", {}, 40); run.burst(tx, ty - 3, "#fff6d0", 5, 60, "shard"); } });
          } });
        };
        const scatter = (x: number, y: number, dmg: number, spread: number) => {
          const a = run.rng.range(0, TAU), d = run.rng.range(6, spread) * st.area, tx = x + Math.cos(a) * d, ty = y + Math.sin(a) * d * 0.7;
          k.junk(run, "street2-kernel", x, y - 6, 0, 0, dmg, "fire", { sx: x, sy: y - 6, tx, ty, flight: 0.22, life: 1, spin: 0, land: () => sit(tx, ty, dmg) });
        };
        if (c.evo) {
          s.cd = c.def.cooldown * 1.6 * st.haste;
          const x = t0.x, y = t0.y;
          run.telegraphs.push({ x, y, r: 28 * st.area, t: 0, max: 0.55, color: "#ff8a2a" });
          k.dropOn(run, "street2-bucket", x, y, c.dmg * 2, "fire", 0.55, (b) => {
            k.blast(run, x, y, 28 * st.area, b.damage, "fire", { stun: 0.3 }, 140);
            k.impact(run, x, y - 6, 16, "blunt", true, "#fff3b0");
            k.quip(run, x, y - 36, "MOVIE NIGHT!", "#ffd25c", 1);
            let spew = 0;
            k.junk(run, "street2-bucket", x, y - 10, 1, 0, 0, null, { inert: true, ghost: true, life: 3 * st.duration, spin: 0, tick: (_, dt) => {
              spew -= dt;
              if (spew > 0) return;
              spew = 0.09;
              scatter(x, y, c.dmg, 60);
            } });
          }, { spin: 0 });
          return;
        }
        s.cd = c.def.cooldown * st.haste;
        k.toss(run, "street2-popbag", t0.x, t0.y, c.dmg, "fire", 0.5, (b) => {
          const x = b.tx!, y = b.ty!, n = 5 + s.level + st.multi * 2;
          k.impact(run, x, y - 4, 10, "blunt", false, "#fff3b0");
          for (let i = 0; i < n; i++) scatter(x, y, b.damage, 38);
        }, { spin: 7 });
      } },
    // ------------------------------------------------------------ frost
    icetray: { name: "Ice Cube Tray", element: "frost", cooldown: 2.4, damage: 16, icon: 282, sound: "street2-clink",
      describe: (n: number) => `Twist the tray: ${2 + Math.floor(n / 2)} ice cubes skid out onto the street and wait. The first enemy to step on one sets it off: ${lv(n, 16, 5)} damage that freezes everything close for ${(0.5 + n * 0.08).toFixed(1)}s.`,
      evo: { name: "Ice Machine", text: "Cubes clatter out behind you as you walk, and every burst sets off the cubes around it." },
      act: (k, c) => {
        const { run, s, st } = c;
        const list = trays.get(s) ?? (trays.set(s, []).get(s)!);
        for (let i = list.length - 1; i >= 0; i--) if (list[i].s.life <= 0) list.splice(i, 1);
        const burst = (cb: { s: Shot; fuse: number }) => {
          if (cb.s.life <= 0) return;
          cb.s.life = -1;
          const x = cb.s.x, y = cb.s.y;
          k.blast(run, x, y, 24 * st.area, cb.s.damage, "frost", { freeze: 0.5 + s.level * 0.08 }, 60);
          k.impact(run, x, y - 3, 10, "ice");
          if (c.evo) for (const o of list) if (o.s.life > 0 && o.fuse < 0 && Math.hypot(o.s.x - x, o.s.y - y) < 48 * st.area) o.fuse = 0.1;
        };
        const place = (x0: number, y0: number, tx: number, ty: number) => {
          k.junk(run, "street2-cube", x0, y0, 0, 0, c.dmg, "frost", { sx: x0, sy: y0, tx, ty, flight: 0.25, life: 1, spin: 6, land: () => {
            const cb = { s: null as unknown as Shot, fuse: -1 };
            cb.s = k.junk(run, "street2-cube", tx, ty, 0, 0, c.dmg, "frost", { inert: true, ghost: true, life: 9 * st.duration, spin: 0, tick: (me, dt) => {
              if (me.life <= 0) { if (me.life > -1) run.burst(me.x, me.y, "#bfe8ff", 3, 30, "puff"); return; }
              if (cb.fuse >= 0) { cb.fuse -= dt; if (cb.fuse < 0) burst(cb); return; }
              if (me.t < 0.25) return;
              let trip = false;
              run.eachEnemyNear(me.x, me.y, 30, (e) => { if (!trip && Math.hypot(e.x - me.x, e.y - me.y) < 8 + e.r) trip = true; });
              if (trip) burst(cb);
            } });
            list.push(cb);
            // Too many on the street: the oldest melts.
            if (list.length > 16) { const old = list.shift()!; old.s.life = Math.min(old.s.life, 0.01); }
          } });
        };
        if (c.evo && run.moving) {
          s.data[0] = (s.data[0] ?? 0) - c.dt;
          if (s.data[0] <= 0) { s.data[0] = 0.45 * st.haste; place(run.px, run.py - 6, run.px - run.aimX * 14 + run.rng.range(-4, 4), run.py - run.aimY * 10 + run.rng.range(-3, 3)); }
        }
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 220);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const t = k.toward(run, t0), base = Math.atan2(t.y, t.x), n = 2 + Math.floor(s.level / 2) + st.multi;
        for (let i = 0; i < n; i++) {
          const a = base + run.rng.range(-1, 1), d = run.rng.range(30, 70) * st.area;
          place(run.px, run.py - 10, run.px + Math.cos(a) * d, run.py + Math.sin(a) * d * 0.75);
        }
        k.quip(run, run.px, run.py - 34, "*crack*", "#bfe8ff", 0.25);
      } },
    frozenturkey: { name: "Frozen Turkey", element: "frost", cooldown: 3.4, damage: 24, icon: 283, sound: "street2-bowl",
      describe: (n: number) => `Bowl a rock-hard frozen turkey down the street. It slides through everything for ${lv(n, 24, 7)} damage, knocks enemies aside like pins and chills them, then shatters in a frosty burst.`,
      evo: { name: "Turkey Bowling", text: "Three turkeys at once, and every enemy they knock over skids into others and freezes them." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 210);
        if (!t0) { s.cd = 0.25; return; }
        s.cd = c.def.cooldown * st.haste;
        const n = (c.evo ? 3 : 1) + st.multi, t = k.toward(run, t0), base = Math.atan2(t.y, t.x);
        const pins = new Map<number, { e: Enemy; until: number }>(), struck = new Set<number>();
        let hits = 0;
        for (let i = 0; i < n; i++) {
          const a = base + (i - (n - 1) / 2) * 0.3, sp = 280;
          let side = 1, done = false;
          k.junk(run, "street2-turkey", run.px, run.py - 4, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg, "frost", { r: 8, pierce: 999, ghost: true, life: (1 + s.level * 0.05) * st.duration, spin: 0,
            tick: (b, dt) => {
              b.vx *= 1 - dt * 0.9; b.vy *= 1 - dt * 0.9;
              if (Math.random() < dt * 25 && run.particles.length < 800) run.particles.push({ x: b.x + (Math.random() - 0.5) * 10, y: b.y + 6, vx: -b.vx * 0.1, vy: -6, life: 0.4, max: 0.4, color: Math.random() < 0.5 ? "#ffffff" : "#bfe8ff", size: 1, kind: "spark" });
              if (b.life > 0 || done) return;
              done = true;
              k.blast(run, b.x, b.y, 30 * st.area, b.damage * 0.8, "frost", { freeze: 0.5 }, 120);
              k.impact(run, b.x, b.y - 4, 14, "ice", true);
            },
            onHit: (e, b) => {
              const d = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / d, uy = b.vy / d;
              side = -side;
              run.dealDamage(e, b.damage, "frost", { knock: 240, kx: -uy * side * 0.9 + ux * 0.4, ky: ux * side * 0.9 + uy * 0.4, slow: 0.5, slowT: 1.6 });
              k.impact(run, e.x, e.y - e.r, 6, "ice");
              struck.add(e.id);
              if (c.evo) pins.set(e.id, { e, until: run.time + 0.5 });
              if (++hits === 5) k.quip(run, e.x, e.y - 30, "STRIKE!", "#bfe8ff", 1);
            } });
        }
        if (c.evo) k.junk(run, "", run.px, run.py, 0, 0, c.dmg * 0.6, "frost", { inert: true, ghost: true, life: 2 * st.duration, tick: (h) => {
          // Turkey Bowling: knocked enemies skid into others.
          for (const [id, p] of pins) {
            if (p.e.dead || run.time > p.until) { pins.delete(id); continue; }
            run.eachEnemyNear(p.e.x, p.e.y, p.e.r + 24, (o) => {
              if (o === p.e || struck.has(o.id) || Math.hypot(o.x - p.e.x, o.y - p.e.y) > p.e.r + o.r + 2) return;
              struck.add(o.id);
              const dx = o.x - p.e.x, dy = o.y - p.e.y, dd = Math.hypot(dx, dy) || 1;
              run.dealDamage(o, h.damage, "frost", { freeze: 0.8, knock: 170, kx: dx / dd, ky: dy / dd });
              k.impact(run, o.x, o.y - o.r, 6, "ice");
              pins.set(o.id, { e: o, until: run.time + 0.35 });
            });
          }
        } });
        k.quip(run, run.px, run.py - 34, "BOWL!", "#bfe8ff", 0.3);
      } },
    // ------------------------------------------------------------ volt
    jumpercables: { name: "Jumper Cables", element: "volt", cooldown: 3.2, damage: 7, icon: 284, sound: "street2-clamp",
      describe: (n: number) => `Clamp a car battery between two enemies. For ${(2 + n * 0.25).toFixed(1)}s the current hauls them together, zaps both for ${lv(n, 7, 2.2)} five times a second and fries anyone who crosses the line.`,
      evo: { name: "Jump Start", text: "The battery overcharges: when the time is up it blows in a shock ring that stuns the whole crowd." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const a0 = k.crowd(run, c.px, c.py, 200);
        // The other clamp goes on someone a little further off, so the cable spans the crowd and has something to haul.
        let b0: Enemy | null = null;
        if (a0) for (let i = 0; i < 6 && !b0; i++) { const e = run.randomNear(a0.x, a0.y, 140 * st.area); if (e && e !== a0 && Math.hypot(e.x - a0.x, e.y - a0.y) > 45) b0 = e; }
        if (a0 && !b0) b0 = run.nearest(a0.x, a0.y, 140 * st.area, new Set([a0.id]), false);
        if (!a0 || !b0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (2 + s.level * 0.25) * st.duration, SEG = 14;
        let A = a0, B = b0, zap = 0, done = false;
        const parts: Shot[] = [];
        const mk = (art: string) => { const p = k.junk(run, art, run.px, run.py, 0, 0, 0, null, { inert: true, ghost: true, life, spin: 0 }); parts.push(p); return p; };
        // Cables first so the battery and clamps draw over them.
        const red = Array.from({ length: SEG }, () => mk("street2-wire:1")), blk = Array.from({ length: SEG }, () => mk("street2-wire:0"));
        const ca = mk("street2-clamp:1"), cb = mk("street2-clamp:0");
        k.junk(run, "street2-battery", (A.x + B.x) / 2, (A.y + B.y) / 2, 0, 0, c.dmg, "volt", { inert: true, ghost: true, life, spin: 0, tick: (bt, dt) => {
          const reclamp = (dead: Enemy, keep: Enemy) => run.nearest(bt.x, bt.y, 140 * st.area, new Set([keep.id, dead.id]), false);
          if (A.dead) { const nA = reclamp(A, B); if (nA) A = nA; }
          if (B.dead) { const nB = reclamp(B, A); if (nB) B = nB; }
          if (A.dead || B.dead) { bt.life = Math.min(bt.life, 0); for (const p of parts) p.life = 0; }
          if (bt.life <= 0) {
            if (c.evo && !done) {
              done = true;
              run.ring(bt.x, bt.y - 6, 95 * st.area, 320, bt.damage * 3, "volt", "#e8d8ff", { knock: 200, stun: 0.9, width: 7 });
              k.impact(run, bt.x, bt.y - 6, 18, "volt", true);
              k.quip(run, bt.x, bt.y - 34, "OVERCHARGE!", "#e8d8ff", 1);
            }
            return;
          }
          const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2 + 10;
          bt.x += (mx - bt.x) * Math.min(1, dt * 6); bt.y += (my - bt.y) * Math.min(1, dt * 6);
          // The current hauls the two together.
          const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1;
          if (d > A.r + B.r + 4) {
            if (pushable(A)) run.col.move(A, (dx / d) * 70 * dt, (dy / d) * 70 * dt, A.r * 0.6);
            if (pushable(B)) run.col.move(B, (-dx / d) * 70 * dt, (-dy / d) * 70 * dt, B.r * 0.6);
          }
          // Sagging cables from the battery posts to the clamps.
          const lay = (segs: Shot[], x0: number, y0: number, x1: number, y1: number) => {
            const len = Math.hypot(x1 - x0, y1 - y0);
            segs.forEach((p, i) => { const q = (i + 1) / (segs.length + 1); p.x = x0 + (x1 - x0) * q; p.y = y0 + (y1 - y0) * q + Math.sin(q * Math.PI) * Math.min(14, len * 0.2); });
          };
          const ax = A.x - 4, ay = A.y - A.r, bx = B.x - 4, by = B.y - B.r;
          lay(red, bt.x - 3, bt.y - 6, ax, ay); lay(blk, bt.x + 3, bt.y - 6, bx, by);
          ca.x = ax; ca.y = ay; cb.x = bx; cb.y = by; ca.vx = cb.vx = 1;
          zap -= dt;
          if (zap > 0) return;
          zap = 0.2;
          run.beams.push({ pts: [{ x: ax, y: ay }, { x: bx, y: by }], life: 0.16, max: 0.16, color: "#c39bff", width: 2, jag: 5 });
          for (const e of [A, B]) { run.dealDamage(e, bt.damage, "volt", { stun: 0.12, quiet: false }); if (Math.random() < 0.5) k.impact(run, e.x, e.y - e.r, 5, "volt"); }
          const L = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L;
          run.eachEnemyNear((ax + bx) / 2, (ay + by) / 2, L / 2 + 20, (o) => {
            if (o === A || o === B) return;
            const rx = o.x - ax, ry = o.y - o.r - ay, along = rx * ux + ry * uy;
            if (along < 0 || along > L || Math.abs(rx * uy - ry * ux) > o.r + 5) return;
            run.dealDamage(o, bt.damage * 0.7, "volt", { stun: 0.25 });
          });
        } });
        k.quip(run, (A.x + B.x) / 2, (A.y + B.y) / 2 - 30, "CLAMP!", "#ff8a7a", 0.6);
      } },
    fairylights: { name: "Fairy Lights", element: "volt", cooldown: 2.4, damage: 8, icon: 285, sound: "street2-twinkle",
      describe: (n: number) => `Drag a string of ${6 + n} fairy lights behind you like a tail. Every bulb that brushes an enemy zaps it for ${lv(n, 8, 2.4)}, and every 2.4s the whole string flashes and shocks everyone near a bulb.`,
      evo: { name: "Festive Overload", text: "Twice the bulbs, and every flash arcs lightning down the whole string, stunning everyone it crosses." },
      act: (k, c) => {
        const { run, s, st } = c;
        const n = (6 + s.level + st.multi * 2) * (c.evo ? 2 : 1), gap = 9 * st.area;
        let g = lights.get(s);
        if (!g || g.bulbs.length !== n || g.bulbs[0].life <= 0) {
          for (const p of g ? [...g.bulbs, ...g.cords] : []) p.life = 0;
          const mk = (art: string, t: number) => k.junk(run, art, run.px, run.py, 0, 0, 0, null, { inert: true, ghost: true, life: 1, spin: 0, t });
          g = { trail: [{ x: run.px, y: run.py }], cords: Array.from({ length: n }, () => mk("street2-cord", 0)), bulbs: Array.from({ length: n }, (_, i) => mk(`street2-bulb:${i % 4}`, i * 0.13)) };
          lights.set(s, g);
        }
        const { trail, bulbs, cords } = g;
        // The string follows the path you walked, so moving whips it around.
        if (Math.hypot(run.px - trail[0].x, run.py - trail[0].y) >= 3) trail.unshift({ x: run.px, y: run.py });
        const maxPts = Math.ceil((n + 2) * gap / 3) + 4;
        if (trail.length > maxPts) trail.length = maxPts;
        const at = (dist: number) => {
          let left = dist;
          for (let i = 0; i + 1 < trail.length; i++) {
            const a = trail[i], b = trail[i + 1], l = Math.hypot(b.x - a.x, b.y - a.y);
            if (left <= l) return { x: a.x + (b.x - a.x) * (left / (l || 1)), y: a.y + (b.y - a.y) * (left / (l || 1)) };
            left -= l;
          }
          return trail[trail.length - 1];
        };
        bulbs.forEach((b, i) => {
          const q = at((i + 1) * gap), w = at((i + 0.5) * gap);
          b.x = q.x; b.y = q.y - 4; b.life = 1;
          cords[i].x = w.x; cords[i].y = w.y - 7; cords[i].life = 1;
        });
        // Brushing a bulb stings.
        const m = k.memo(s);
        for (const b of bulbs) run.eachEnemyNear(b.x, b.y, 24, (e) => {
          if (Math.hypot(e.x - b.x, e.y - e.r - b.y) > e.r + 4 || run.time - (m.get(e.id) ?? -9) < 0.45) return;
          m.set(e.id, run.time);
          run.dealDamage(e, c.dmg, "volt", { stun: 0.08, knock: 30, kx: Math.sign(e.x - b.x) || 1, ky: 0 });
          if (run.particles.length < 800) run.particles.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 60, vy: -30, life: 0.2, max: 0.2, color: "#e8d8ff", size: 1, kind: "spark" });
        });
        if (m.size > 600) m.clear();
        // The flash: every bulb lights up at once and shocks whoever is close.
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 180)) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const hit = new Set<number>(), R = 18 * st.area;
        for (const b of bulbs) {
          b.t = 0;
          if (run.particles.length < 820) run.particles.push({ x: b.x, y: b.y + 1, vx: 0, vy: 0, life: 0.3, max: 0.3, color: "#fff6c0", size: 4, kind: "glow" });
          run.eachEnemyNear(b.x, b.y, R + 20, (e) => {
            if (hit.has(e.id) || Math.hypot(e.x - b.x, e.y - e.r - b.y) > R + e.r) return;
            hit.add(e.id);
            run.dealDamage(e, c.dmg * 1.4, "volt", { stun: 0.3 });
          });
        }
        if (c.evo) {
          // Festive Overload: lightning runs down the string and fries whatever it crosses.
          run.beams.push({ pts: bulbs.map((b) => ({ x: b.x, y: b.y + 2 })), life: 0.25, max: 0.25, color: "#e8d8ff", width: 2, jag: 3 });
          for (let i = 0; i + 1 < bulbs.length; i++) {
            const a = bulbs[i], b = bulbs[i + 1], L = Math.hypot(b.x - a.x, b.y - a.y);
            if (L < 1) continue;
            const ux = (b.x - a.x) / L, uy = (b.y - a.y) / L;
            run.eachEnemyNear((a.x + b.x) / 2, (a.y + b.y) / 2, L / 2 + 20, (e) => {
              if (hit.has(e.id)) return;
              const rx = e.x - a.x, ry = e.y - e.r - a.y, along = rx * ux + ry * uy;
              if (along < 0 || along > L || Math.abs(rx * uy - ry * ux) > e.r + 4) return;
              hit.add(e.id);
              run.dealDamage(e, c.dmg * 1.2, "volt", { stun: 0.6 });
              k.impact(run, e.x, e.y - e.r, 5, "volt");
            });
          }
        }
        if (hit.size) k.quip(run, run.px, run.py - 34, c.evo ? "FESTIVE!" : "*blink*", "#fff6c0", 0.4);
      } },
    // ------------------------------------------------------------ toxic
    trashpanda: { name: "Trash Panda", element: "toxic", cooldown: 8, damage: 9, icon: 286, sound: "street2-chitter",
      describe: (n: number) => `${1 + Math.floor(n / 3)} raccoon${n >= 3 ? "s climb" : " climbs"} out of a wheelie bin and raid${n >= 3 ? "" : "s"} the crowd for ${(6 + n * 0.5).toFixed(1)}s: bites for ${lv(n, 9, 2.6)}, and rotten rubbish flung at whoever is near, poisoning them.`,
      evo: { name: "Night Raid", text: "Every fourth piece of rubbish thrown, another raccoon crawls out of it to join the raid, up to six at once." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        if (!run.nearest(c.px, c.py, 220)) { s.cd = 0.4; return; }
        s.cd = c.def.cooldown * st.haste;
        const life = (6 + s.level * 0.5) * st.duration, n = 1 + Math.floor(s.level / 3) + st.multi;
        const bx = run.px + run.face * 18, by = run.py + 2;
        let crew = 0, thrown = 0;
        const spawn = (x: number, y: number, left: number) => {
          const a = { id: run.nextId++, kind: "rat" as const, x, y, r: 6, life: left, max: left, cd: 0.3, dmg: c.dmg, boom: false, target: null, retarget: 0, face: run.face, t: 0, art: "street2-raccoon", el: "toxic" as const, src: "trashpanda" };
          run.allies.push(a);
          crew++;
          let fling = 0.5 + run.rng.range(0, 0.4);
          k.junk(run, "", x, y, 0, 0, c.dmg * 0.8, "toxic", { inert: true, ghost: true, life: left, tick: (h, dt) => {
            if (a.life <= 0) { h.life = 0; return; }
            fling -= dt;
            if (fling > 0) return;
            fling = 0.9 * st.haste;
            const e = run.randomNear(a.x, a.y, 120);
            if (!e) return;
            const tx = e.x, ty = e.y, ox = a.x, oy = a.y - 8;
            k.junk(run, run.rng.pick(["street2-peel", "street2-fishbone", "street2-can"]), ox, oy, 0, 0, h.damage, "toxic", { sx: ox, sy: oy, tx, ty, flight: 0.4, life: 1.4, spin: 10,
              land: (b) => {
                k.blast(run, tx, ty, 16 * st.area, b.damage, "toxic", {}, 50);
                k.impact(run, tx, ty - 3, 6, "toxic");
                // Night Raid: some of the rubbish was a raccoon all along.
                if (c.evo && ++thrown % 4 === 0 && crew < 6 && a.life > 1) { spawn(tx, ty, a.life); k.quip(run, tx, ty - 22, "+1", "#c8c8d4", 1); }
              } });
            if (Math.random() < 0.15) k.quip(run, a.x, a.y - 22, "chrr!", "#c8c8d4", 1);
          } });
        };
        k.junk(run, "street2-bin", bx, by - 8, 0, 0, 0, null, { inert: true, ghost: true, life: 1, spin: 0 });
        k.impact(run, bx, by - 2, 8, "blunt", false, "#8a9a8a");
        for (let i = 0; i < n; i++) spawn(bx + run.rng.range(-6, 6), by + run.rng.range(-4, 6), life);
        k.quip(run, bx, by - 30, c.evo ? "RAID!" : "*rustle*", "#c8c8d4", 0.6);
      } },
    sewergeyser: { name: "Manhole Geyser", element: "toxic", cooldown: 3.4, damage: 20, icon: 287, sound: "street2-clang",
      describe: (n: number) => `The sewer backs up under the crowd: a geyser of goo blasts out for ${lv(n, 20, 6)} damage and poison, and the manhole cover flies off and clangs down on another enemy, stunning it.`,
      evo: { name: "Sewer Network", text: "Every geyser blows the next manhole a little further on: a chain of eruptions racing through the crowd." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 210);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const R = 26 * st.area;
        const erupt = (x: number, y: number, dmg: number, delay: number, left: number, dir: number) => {
          run.telegraphs.push({ x, y, r: R, t: 0, max: delay, color: "#8cf05a" });
          let done = false;
          k.junk(run, "", x, y, 0, 0, dmg, "toxic", { inert: true, ghost: true, life: delay, tick: (h) => {
            if (h.life > 0 || done) return;
            done = true;
            k.blast(run, x, y, R, h.damage, "toxic", {}, 140);
            k.impact(run, x, y - 6, 14, "toxic", true);
            k.junk(run, "street2-geyser", x, y - 15, 0, 0, 0, null, { inert: true, ghost: true, life: 0.6, spin: 0 });
            run.zones.push({ kind: "acid", x, y, r: 18 * st.area, dps: h.damage * 0.3, el: "toxic", t: 0, life: 2 * st.duration, tick: 0, hostile: false, lv: s.level });
            // The cover comes down somewhere else.
            const e = run.randomNear(x, y, 120);
            const tx = e ? e.x : x + run.rng.range(-40, 40), ty = e ? e.y : y + run.rng.range(-30, 30);
            k.junk(run, "street2-cover", x, y - 12, 0, 0, h.damage * 0.8, "toxic", { sx: x, sy: y - 12, tx, ty, flight: 0.55, life: 1.6, spin: 14,
              land: (b) => { k.blast(run, tx, ty, 14 * st.area, b.damage, "toxic", { stun: 0.7 }, 60); k.impact(run, tx, ty - 3, 8, "blunt", false, "#a8acc0"); k.quip(run, tx, ty - 24, "CLANG", "#c8ccd8", 0.6); } });
            if (left <= 0) return;
            // Sewer Network: the next manhole along, preferably under another enemy.
            const step = 56 * st.area;
            let nx = x + Math.cos(dir) * step, ny = y + Math.sin(dir) * step * 0.8;
            const nxt = run.randomNear(nx, ny, 40);
            if (nxt && Math.hypot(nxt.x - x, nxt.y - y) > 30) { nx = nxt.x; ny = nxt.y; }
            erupt(nx, ny, h.damage * 0.9, 0.22, left - 1, Math.atan2(ny - y, nx - x) + run.rng.range(-0.4, 0.4));
          } });
        };
        const t = k.toward(run, t0);
        erupt(t0.x, t0.y, c.dmg, 0.45, c.evo ? 3 + Math.floor(s.level / 3) + st.multi : 0, Math.atan2(t.y, t.x));
        if (!c.evo) for (let i = 0; i < st.multi; i++) { const e = run.randomNear(c.px, c.py, 210); if (e) erupt(e.x, e.y, c.dmg, 0.45 + (i + 1) * 0.15, 0, 0); }
        k.quip(run, t0.x, t0.y - 30, "*gurgle*", "#8cf05a", 0.5);
      } },
    // ------------------------------------------------------------ cash
    longreceipt: { name: "Endless Receipt", element: "cash", cooldown: 2.6, damage: 13, icon: 288, sound: "street2-print",
      describe: (n: number) => `Buy one pack of gum, get a receipt longer than the street. It unrolls straight through the crowd for ${lv(n, 13, 4)} damage (paper cuts!) and rolls back up for a second helping.`,
      evo: { name: "Itemised Bill", text: "Four receipts unroll at once and turn around you like a cross, so nobody escapes the bill." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = run.nearest(c.px, c.py, 180);
        if (!t0) { s.cd = 0.2; return; }
        s.cd = c.def.cooldown * st.haste;
        const L = (110 + s.level * 12) * st.area, out = 0.35, hold = 0.25, back = 0.3, dur = out + hold + back;
        const SEG = Math.ceil(L / 9), t = k.toward(run, t0), ang = Math.atan2(t.y, t.x);
        const n = (c.evo ? 4 : 1) + st.multi;
        for (let i = 0; i < n; i++) {
          const a0 = c.evo ? ang + (i / n) * TAU : ang + (i - (n - 1) / 2) * 0.5;
          const segs = Array.from({ length: SEG }, () => k.junk(run, "street2-paper", run.px, run.py, 1, 0, 0, null, { inert: true, ghost: true, life: dur }));
          const hitOut = new Set<number>(), hitBack = new Set<number>();
          k.junk(run, "", run.px, run.py, 0, 0, c.dmg, "cash", { inert: true, ghost: true, life: dur, tick: (h) => {
            const tt = h.t, a = c.evo ? a0 + tt * 1.6 : a0, ux = Math.cos(a), uy = Math.sin(a);
            const len = tt < out ? L * (tt / out) : tt < out + hold ? L : L * Math.max(0, 1 - (tt - out - hold) / back);
            const ox = run.px + run.face * 4, oy = run.py - 12;
            segs.forEach((p, j) => { const d = len * (j + 0.5) / SEG; p.x = ox + ux * d; p.y = oy + uy * d; p.vx = ux * 0.01; p.vy = uy * 0.01; });
            const returning = tt >= out + hold, seen = returning ? hitBack : hitOut;
            run.eachEnemyNear(ox + ux * len / 2, oy + uy * len / 2, len / 2 + 30, (e) => {
              if (seen.has(e.id)) return;
              const ex = e.x - ox, ey = e.y - e.r - oy, along = ex * ux + ey * uy;
              if (along < -6 || along > len || Math.abs(ex * uy - ey * ux) > 5 + e.r) return;
              seen.add(e.id);
              run.dealDamage(e, h.damage * (returning ? 0.7 : 1), "cash", { knock: 40, kx: returning ? -ux : ux, ky: returning ? -uy : uy });
              k.impact(run, e.x, e.y - e.r, 5, "blade", false, "#f6f0e0");
            });
          } });
        }
        k.quip(run, run.px, run.py - 34, c.evo ? "ITEMISED!" : "receipt?", "#f6f0e0", 0.3);
      } },
    coinpusher: { name: "Coin Pusher", element: "cash", cooldown: 4, damage: 9, icon: 289, sound: "street2-shove",
      describe: (n: number) => `A shelf of gold coin stacks slides out from you like the arcade machine, shoving every enemy in front of it back for ${(1.1 + n * 0.1).toFixed(1)}s and clipping them for ${lv(n, 9, 2.8)}. Then the coins spill over the edge.`,
      evo: { name: "Tipping Point", text: "Two shelves slam in from both sides of the crowd and crush everything caught between them." },
      act: (k, c) => {
        const { run, s, st } = c;
        if (s.cd > 0) return;
        const t0 = k.crowd(run, c.px, c.py, 200);
        if (!t0) { s.cd = 0.3; return; }
        s.cd = c.def.cooldown * st.haste;
        const W = (22 + s.level * 1.5) * st.area;
        // One shelf: stacks in a row across (ux, uy), sliding forward, shoving what is in front.
        const pusher = (ox: number, oy: number, ux: number, uy: number, speed: number, life: number, end: (x: number, y: number) => void) => {
          const nS = Math.max(4, Math.round((W * 2) / 9)), m = new Map<number, number>();
          const stacks = Array.from({ length: nS }, () => k.junk(run, "street2-stack", ox, oy, ux, 0, 0, null, { inert: true, ghost: true, life, spin: 0 }));
          let done = false;
          k.junk(run, "", ox, oy, 0, 0, c.dmg, "cash", { inert: true, ghost: true, life, tick: (h, dt) => {
            const d = speed * h.t, cx = ox + ux * d, cy = oy + uy * d;
            stacks.forEach((p, i) => { const o = -W + (2 * W * (i + 0.5)) / nS; p.x = cx - uy * o; p.y = cy + ux * o * 0.8; });
            if (h.life <= 0) { if (!done) { done = true; end(cx, cy); } return; }
            run.eachEnemyNear(cx, cy, W + 30, (e) => {
              const ex = e.x - cx, ey = e.y - cy, along = ex * ux + ey * uy, side = -ex * uy + ey * ux;
              if (Math.abs(side) > W + e.r || along < -6 || along > 10 + e.r) return;
              if (pushable(e)) run.col.move(e, ux * speed * dt * 1.15, uy * speed * dt * 1.15, e.r * 0.6);
              if (run.time - (m.get(e.id) ?? -9) < 0.3) return;
              m.set(e.id, run.time);
              run.dealDamage(e, h.damage, "cash", { knock: 30, kx: ux, ky: uy });
            });
            if (Math.random() < dt * 12) coins(run, cx + (Math.random() - 0.5) * W, cy - 8, 1);
          } });
        };
        if (c.evo) {
          // Tipping Point: two shelves from both sides, meeting in the middle of the crowd.
          const x = t0.x, y = t0.y, off = 90 * st.area, life = 0.75;
          run.telegraphs.push({ x, y, r: W, t: 0, max: life, color: GOLD });
          pusher(x - off, y, 1, 0, off / life, life, () => {});
          pusher(x + off, y, -1, 0, off / life, life, () => {
            k.blast(run, x, y, W, c.dmg * 4, "cash", { stun: 0.8, shieldPierce: 0.5 }, 60);
            k.impact(run, x, y - 6, 20, "blunt", true, GOLD);
            coins(run, x, y - 6, 16);
            k.quip(run, x, y - 36, "CRUNCH!", GOLD, 1);
          });
          return;
        }
        const t = k.toward(run, t0), life = (1.1 + s.level * 0.1) * st.duration, speed = 95;
        pusher(run.px + t.x * 14, run.py + t.y * 10, t.x, t.y, speed, life, (x, y) => {
          // The coins tip over the edge.
          const n = 5 + s.level + st.multi, base = Math.atan2(t.y, t.x);
          for (let i = 0; i < n; i++) {
            const a = base + (i - (n - 1) / 2) * (1.4 / n), sp = 190 + run.rng.range(0, 40);
            k.junk(run, "gcoin", x, y - 6, Math.cos(a) * sp, Math.sin(a) * sp, c.dmg * 0.8, "cash", { r: 4, pierce: 1, life: 0.6, spin: 0,
              onHit: (e, b) => { run.dealDamage(e, b.damage, "cash", { knock: 50, kx: Math.sign(b.vx), ky: Math.sign(b.vy) * 0.5 }); k.impact(run, e.x, e.y - e.r, 5, "blunt", false, GOLD); } });
          }
          coins(run, x, y - 6, 8);
          k.quip(run, x, y - 26, "PAYOUT", GOLD, 0.5);
        });
      } },
  },
  art: {
    "street2-grill": grill, "street2-sausage": () => sausage(), "street2-popbag": () => popBag(), "street2-kernel": kernel, "street2-popped": () => popped(), "street2-bucket": bucket,
    "street2-cube": cube, "street2-turkey": turkey, "street2-battery": battery, "street2-clamp:1": () => clamp(true), "street2-clamp:0": () => clamp(false),
    "street2-wire:1": () => wire(true), "street2-wire:0": () => wire(false), "street2-cover": () => cover(), "street2-geyser": geyser,
    "street2-bulb:0": (f) => bulb(0, f), "street2-bulb:1": (f) => bulb(1, f), "street2-bulb:2": (f) => bulb(2, f), "street2-bulb:3": (f) => bulb(3, f), "street2-cord": () => cord(),
    "street2-raccoon": raccoon, "street2-bin": () => bin(), "street2-peel": () => peel(), "street2-fishbone": () => fishbone(), "street2-can": () => can(),
    "street2-paper": () => paper(), "street2-stack": stack,
  },
  icons: {
    280: () => [grill(0), 3, 2],
    281: () => [popBag(), 5, 4],
    282: () => [tray(), 2, 6],
    283: () => [turkey(0), 2, 3],
    284: () => [battery(1), 4, 5],
    285: () => [lightString(), 1, 5],
    286: () => [raccoon(0), 2, 5],
    287: () => [cover(), 4, 6],
    288: () => [receiptRoll(), 3, 2],
    289: () => [stack(0), 7, 4],
  },
  sounds: {
    "street2-sizzle": (a, r) => { a.hiss(0.45, 0.05, 7000); for (let i = 0; i < 4; i++) a.hiss(0.015, 0.06, 3000 * r, 0.05 + i * 0.09); },
    "street2-pop": (a, r) => { [0, 0.07, 0.11, 0.2].forEach((d, i) => a.tone((900 + i * 150) * r, 300, 0.03, 0.04, "square", d)); },
    "street2-clink": (a, r) => { a.tone(2600 * r, 2500, 0.08, 0.03, "triangle"); a.tone(3200 * r, 3100, 0.07, 0.02, "triangle", 0.06); a.tone(2200 * r, 2150, 0.06, 0.02, "triangle", 0.11); },
    "street2-bowl": (a, r) => { a.tone(90 * r, 60, 0.45, 0.06, "sawtooth"); a.hiss(0.4, 0.03, 600); },
    "street2-clamp": (a, r) => { a.tone(1500 * r, 900, 0.04, 0.04, "square"); a.tone(1300 * r, 800, 0.04, 0.04, "square", 0.08); for (let i = 0; i < 5; i++) a.tone(60, 62, 0.04, 0.03, "sawtooth", 0.12 + i * 0.05); },
    "street2-twinkle": (a, r) => { [0, 0.06, 0.12, 0.18].forEach((d, i) => a.tone((1600 + i * 400) * r, 1700 + i * 400, 0.06, 0.02, "sine", d)); a.hiss(0.06, 0.05, 6000, 0.2); },
    "street2-chitter": (a, r) => { for (let i = 0; i < 5; i++) a.tone((1900 + (i % 2) * 500) * r, 1500, 0.03, 0.025, "square", i * 0.045); a.hiss(0.12, 0.03, 2200, 0.25); },
    "street2-clang": (a, r) => { a.tone(880 * r, 860, 0.35, 0.04, "triangle"); a.tone(1320 * r, 1300, 0.3, 0.03, "triangle"); a.hiss(0.2, 0.04, 1200, 0.02); },
    "street2-print": (a, r) => { for (let i = 0; i < 8; i++) a.tone(1800 * r, 1700, 0.015, 0.03, "square", i * 0.03); a.hiss(0.25, 0.02, 3000); },
    "street2-shove": (a, r) => { a.tone(120 * r, 80, 0.3, 0.05, "sawtooth"); [0.05, 0.12, 0.2].forEach((d, i) => a.tone((2200 + i * 250) * r, 2000, 0.04, 0.02, "triangle", d)); },
  },
} satisfies Pack;
