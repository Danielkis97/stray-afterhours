// The picture side of game/mechanics: what a keeper's own game looks like. One entry per keeper, called with the run and
// the screen. `ground` lies under everybody, `front` is drawn after the light like the marks of the moves, so whatever has
// to be read stays readable in the dark. Looks only, no rule reads anything in here.
import type { EnemyKind } from "../data/content";
import { BELT, CHEESE, CUPS, LANTERN, LEASH, LIDS, ROOM, SAFE, SHIELD, STARE } from "../game/mechanics";
import type { Run } from "../game/run";
import type { Enemy } from "../game/types";
import { Pix } from "./pixel";
import { pixArc, pixLine, pixOval, pixPath, pixPoly } from "./pixline";

type C = CanvasRenderingContext2D;
type At = (v: number) => number;
type Own = Record<string, number>;
type Paint = (c: C, run: Run, e: Enemy, o: Own, X: At, Y: At, t: number) => void;
export type MechanicArt = { /** on the ground, under everybody */ ground?: Paint; /** above the light */ front?: Paint };
const TAU = Math.PI * 2, DARK = "#0c0914";

// ---- Things, each painted once.
const kept = new Map<string, HTMLCanvasElement>();
const once = (key: string, w: number, h: number, paint: (p: Pix) => void) => { let c = kept.get(key); if (!c) { const p = new Pix(w, h); paint(p); p.outline(DARK, false); c = p.canvas(); kept.set(key, c); } return c; };
/** Feet in the middle of the lower edge. */
const put = (c: C, s: HTMLCanvasElement, x: number, y: number) => c.drawImage(s, Math.round(x - s.width / 2), Math.round(y - s.height));
const shade = (c: C, x: number, y: number, rx: number, ry: number, a = 0.45) => { c.globalAlpha = a; pixOval(c, x, y, rx, ry, DARK); c.globalAlpha = 1; };

const cheese = () => once("cheese", 34, 27, (p) => {
  p.poly([[2, 14], [23, 4], [31, 11], [31, 23], [2, 23]], "#f0b02a"); p.poly([[2, 14], [23, 4], [31, 11]], "#ffe07a"); p.hline(3, 14, 28, "#fff0b0"); p.rect(2, 21, 30, 3, "#c8801a");
  p.ellipse(10, 18, 3, 2, "#a8641a"); p.ellipse(20, 19, 2, 2, "#a8641a"); p.ellipse(27, 16, 2, 2, "#a8641a"); p.ellipse(22, 9, 3, 1, "#e0a030");
});
const safe = () => once("safe", 48, 50, (p) => {
  p.rect(5, 4, 38, 40, "#5a6280"); p.rect(5, 4, 38, 4, "#a8b2d0"); p.rect(5, 4, 4, 40, "#7c86a8"); p.rect(37, 8, 6, 36, "#3e4560"); p.rect(8, 44, 7, 4, "#2c3148"); p.rect(33, 44, 7, 4, "#2c3148");
  p.rect(12, 12, 24, 27, "#474e6a"); p.hline(12, 12, 24, "#7c86a8"); p.disc(22, 25, 7, "#ffd25c"); p.disc(22, 25, 5, "#c88a1a"); p.disc(22, 25, 2, "#fff0a8"); p.rect(21, 19, 2, 4, "#fff0a8"); p.rect(31, 20, 3, 10, "#ffd25c"); p.rect(31, 20, 1, 10, "#fff0a8");
});
const lid = (up: number) => once(`lid${up}`, 46, 34, (p) => {
  const y = 23 - up; if (up) { p.ellipse(23, 24, 18, 7, "#07130f"); p.ellipse(23, 25, 14, 4, "#2a8a66"); }
  p.ellipse(23, y + 2, 19, 8, "#33384e"); p.ellipse(23, y, 19, 8, "#79829e"); p.ellipse(23, y, 16, 6, "#565e7a"); for (const x of [13, 19, 25, 31]) p.rect(x, y - 3, 3, 6, "#33384e"); p.hline(12, y - 6, 22, "#b4bcd4");
});
const eye = (open: number) => once(`eye${open}`, 66, 40, (p) => {
  const h = [1, 8, 15][open]; p.ellipse(33, 20, 29, h + 2, "#6a4a8a"); p.ellipse(33, 20, 27, h, open ? "#fff4e8" : "#8a68a8");
  if (open) { p.disc(33, 20, Math.min(h, 11), "#ff7ab8"); p.disc(33, 20, Math.min(h, 6), "#1a1024"); p.rect(28, 14, 4, 3, "#ffffff"); }
  for (const x of [8, 20, 33, 46, 58]) p.rect(x - 1, 18 - h - (x === 33 ? 4 : 2), 2, 4, "#6a4a8a");
});
const card = (face: number) => once(`card${face}`, 34, 46, (p) => {
  p.rect(3, 3, 28, 40, "#f4ecd8"); p.rect(5, 5, 24, 36, face ? "#fff8e4" : "#4a4488");
  if (face) p.poly([[17, 11], [20, 19], [28, 20], [22, 25], [24, 34], [17, 29], [10, 34], [12, 25], [6, 20], [14, 19]], "#ffb82a");
  else { p.poly([[17, 9], [26, 23], [17, 37], [8, 23]], "#a8a4e8"); p.poly([[17, 15], [22, 23], [17, 31], [12, 23]], "#4a4488"); p.disc(17, 23, 2, "#fff0a8"); }
  p.rect(3, 41, 28, 2, "#b8a888");
});
const flat = () => once("flat", 50, 28, (p) => { p.poly([[10, 3], [46, 3], [39, 24], [3, 24]], "#f4ecd8"); p.poly([[12, 5], [43, 5], [37, 21], [6, 21]], "#5a54a0"); p.poly([[26, 7], [35, 13], [23, 19], [14, 13]], "#c8c4ff"); p.poly([[26, 10], [30, 13], [24, 16], [19, 13]], "#5a54a0"); p.hline(4, 23, 35, "#b8a888"); });
const press = (down: number) => once(`press${down}`, 104, 84, (p) => {
  p.rect(8, 8, 10, 66, "#4a5068"); p.rect(86, 8, 10, 66, "#3a4056"); p.rect(8, 8, 3, 66, "#8a92ac"); p.rect(6, 4, 92, 12, "#d8902a"); p.rect(6, 4, 92, 3, "#ffd07a"); for (let x = 8; x < 94; x += 14) p.poly([[x, 16], [x + 7, 16], [x + 13, 7], [x + 6, 7]], "#2a2434");
  const y = 16 + down * 30; p.rect(46, 16, 12, y - 14, "#8a92ac"); p.rect(46, 16, 3, y - 14, "#d0d6e8"); p.rect(20, y, 64, 16, "#6a7490"); p.rect(20, y, 64, 3, "#b4bcd4"); p.rect(20, y + 13, 64, 3, "#3a4056"); p.rect(4, 74, 24, 6, "#33384e"); p.rect(76, 74, 24, 6, "#33384e");
});
const lantern = (lit: number) => once(`lantern${lit}`, 26, 38, (p) => {
  p.rect(9, 3, 8, 2, "#8a92ac"); p.rect(8, 4, 2, 6, "#8a92ac"); p.rect(16, 4, 2, 6, "#5a6076"); p.rect(6, 9, 14, 4, "#5a6076"); p.hline(6, 9, 14, "#a8b2d0"); p.rect(5, 13, 16, 17, lit ? "#ffcf5a" : "#3a4668"); p.rect(8, 16, 10, 12, lit ? "#fff6d0" : "#56658c");
  p.rect(5, 13, 2, 17, "#5a6076"); p.rect(19, 13, 2, 17, "#3a4056"); p.rect(12, 13, 2, 17, lit ? "#e09a2a" : "#3a4056"); p.rect(3, 30, 20, 5, "#5a6076"); p.hline(3, 30, 20, "#a8b2d0");
});
const key = () => once("key", 34, 18, (p) => { p.disc(9, 9, 6, "#ffd25c"); p.disc(9, 9, 3, "#7a4a1a"); p.rect(15, 7, 15, 4, "#ffd25c"); p.rect(15, 7, 15, 1, "#fff0a8"); p.rect(23, 11, 3, 4, "#ffd25c"); p.rect(28, 11, 2, 3, "#ffd25c"); });
/** A ring on the ground one should stand in: gold, dashed, turning. */
const stand = (c: C, x: number, y: number, r: number, t: number, color = "#ffd25c") => { pixArc(c, x, y, r, r * 0.6, 5, DARK, 0, TAU, [9, 6], t * 14); pixArc(c, x, y, r, r * 0.6, 3, color, 0, TAU, [9, 6], t * 14); };
/** A ring one should not be in. `k` runs to 1 when it strikes. */
const danger = (c: C, x: number, y: number, r: number, k: number, color = "#ff5a4a") => { c.globalAlpha = 0.2 + 0.2 * k; pixOval(c, x, y, r * k, r * k, color); c.globalAlpha = 1; pixArc(c, x, y, r, r, 4, DARK); pixArc(c, x, y, r, r, 2, color); };

export const MECHANIC_ART: Partial<Record<EnemyKind, MechanicArt>> = {
  ratking: { front(c, _run, _e, o, X, Y, t) {
    const x = X(o.x), y = Y(o.y), k = Math.min(1, o.t / 0.7), h = Math.round((1 - k * k) * 170); shade(c, x, y, 15 * k, 5 * k); if (o.eat) { const s = cheese(), w = Math.round(s.width * Math.max(0.1, 1 - o.eat / CHEESE.eat)); c.drawImage(s, 0, 0, w, s.height, Math.round(x - s.width / 2), Math.round(y - s.height + 3), w, s.height); return; }
    if (k >= 1) stand(c, x, y, CHEESE.reach + 2, t); put(c, cheese(), x, y + 3 - h - (k >= 1 ? Math.round(Math.abs(Math.sin(t * 5)) * 3) : 0));
  } },
  dogcatcher: { front(c, run, e, o, X, Y, t) {
    const hx = X(e.x) + e.face * 14, hy = Y(e.y) - 30;
    if (!o.tied) { const x = X(o.x), y = Y(o.y), k = Math.min(1, o.t / LEASH.warn); danger(c, x, y, LEASH.r, k, "#5af0ff"); const lx = hx + (x - hx) * k, ly = hy + (y - hy) * k - Math.sin(k * Math.PI) * 60; pixLine(c, hx, hy, lx, ly, 4, DARK); pixLine(c, hx, hy, lx, ly, 2, "#e8a860"); pixArc(c, lx, ly, 13, 7, 4, DARK); pixArc(c, lx, ly, 13, 7, 2, "#ffd8a0"); return; }
    // Slack it hangs, tight it trembles and reddens.
    const px = X(run.px), py = Y(run.py) - 16, k = Math.min(1, (o.pull ?? 0) / LEASH.pull), d = Math.hypot(px - hx, py - hy), sag = Math.max(0, (LEASH.long + 30 - d) * 0.45) * (1 - k), sh = k > 0 ? Math.sin(t * 60) * 2 * k : 0, pts: { x: number; y: number }[] = [];
    for (let i = 0; i <= 14; i++) { const q = i / 14; pts.push({ x: Math.round(hx + (px - hx) * q), y: Math.round(hy + (py - hy) * q + Math.sin(q * Math.PI) * sag + Math.sin(q * 9) * sh) }); }
    pixPath(c, pts, 5, DARK); pixPath(c, pts, 3, k > 0.66 ? "#ff5a4a" : k > 0.33 ? "#ffb04a" : "#e8a860"); pixArc(c, px, py + 4, 9, 4, 4, DARK); pixArc(c, px, py + 4, 9, 4, 2, "#ff5a6a");
    // How far it still is: a bar over the head, full means snap.
    const bx = px - 17, by = py - 42; c.fillStyle = DARK; c.fillRect(bx - 1, by - 1, 36, 7); c.fillStyle = "#2c3148"; c.fillRect(bx, by, 34, 5); c.fillStyle = "#ffd25c"; c.fillRect(bx, by, Math.round(34 * k), 5);
  } },
  fatcat: { ground(c, _run, _e, o, X, Y) { if (o.down) shade(c, X(o.x), Y(o.y), 24, 9, 0.5); }, front(c, _run, _e, o, X, Y, t) {
    const x = X(o.x), y = Y(o.y), at = SAFE.follow + SAFE.lock;
    if (o.t < at) {
      const locked = o.t > SAFE.follow, k = locked ? (o.t - SAFE.follow) / SAFE.lock : 0, h = Math.round(150 - k * k * k * 150), sway = locked ? 0 : Math.round(Math.sin(t * 5) * 4);
      if (locked) danger(c, x, y, SAFE.r, k); else { shade(c, x, y, 26, 11, 0.5); pixArc(c, x, y, SAFE.r, SAFE.r, 4, DARK, 0, TAU, [8, 7], t * 10); pixArc(c, x, y, SAFE.r, SAFE.r, 2, "#ffd25c", 0, TAU, [8, 7], t * 10); }
      if (!locked || k < 0.25) { pixLine(c, x + sway, y - h - 48, x, y - h - 260, 3, DARK); pixLine(c, x + sway, y - h - 48, x, y - h - 260, 1, "#a8b2d0"); }
      put(c, safe(), x + sway, y - h + 4);
    } else { const gone = o.t - at - SAFE.lies + 0.5; if (gone > 0) c.globalAlpha = Math.max(0, 1 - gone * 2); put(c, safe(), x, y + 5); c.globalAlpha = 1; }
  } },
  gatorking: { front(c, _run, _e, o, X, Y, t) {
    for (let i = 0; i < 3; i++) {
      const x = X(o[`x${i}`]), y = Y(o[`y${i}`]), his = i === o.lid && o.t > LIDS.quiet, k = Math.min(1, (o.t - LIDS.quiet) / (LIDS.time - LIDS.quiet)), up = his ? Math.round(Math.abs(Math.sin(t * (14 + k * 16))) * (3 + k * 5)) : 0;
      if (his) { pixArc(c, x, y, LIDS.r, LIDS.r * 0.6, 4, DARK); pixArc(c, x, y, LIDS.r, LIDS.r * 0.6, 2, "#ff5a4a", -Math.PI / 2, -Math.PI / 2 + TAU * k); stand(c, x, y, LIDS.stand + 4, t, "#8cffc0"); }
      put(c, lid(up), x + (his && up > 4 ? 1 : 0), y + 11);
      if (his) for (let q = 0; q < 3; q++) { const s = (t * 1.3 + q / 3) % 1; c.globalAlpha = 0.7 * (1 - s); pixOval(c, x - 10 + q * 10, y - 10 - s * 22, 3 + s * 4, 2 + s * 3, "#a8ffd8"); c.globalAlpha = 1; }
    }
  } },
  pigeonqueen: { front(c, run, _e, o, X, Y, t) {
    const x = X(run.px), y = Y(run.py), looks = o.t >= STARE.warn, k = looks ? (o.t - STARE.warn) / STARE.look : o.t / STARE.warn;
    put(c, eye(looks ? 2 : k > 0.55 ? 1 : 0), x, y - 46 + Math.round(Math.sin(t * 3)));
    // While she looks, a ring runs out round the feet: that long one is a statue.
    pixArc(c, x, y, 22, 13, 5, DARK); pixArc(c, x, y, 22, 13, 3, looks ? "#ff7ab8" : "#8a68a8", -Math.PI / 2, -Math.PI / 2 + TAU * (looks ? 1 - k : k));
  } },
  // He carries the shield himself: what is drawn is how far it reaches, and where he has nothing.
  silverback: { ground(c, _run, e, o, X, Y) { const x = X(e.x), y = Y(e.y), r = e.r + 20, h = 0.75, w = o.ang + Math.PI; pixArc(c, x, y, r, r, 6, DARK, w - h, w + h, [8, 5]); pixArc(c, x, y, r, r, 4, "#ffd25c", w - h, w + h, [8, 5]); }, front(c, _run, e, o, X, Y) {
    const x = X(e.x), y = Y(e.y), hit = (o.hit ?? 0) > 0, r = e.r + 22 + (hit ? 2 : 0), h = SHIELD.half * Math.min(1, o.t * 4), a = o.ang - h, b = o.ang + h;
    pixArc(c, x, y, r, r, 11, DARK, a, b); pixArc(c, x, y, r, r, 9, hit ? "#d8f0ff" : "#5a90c8", a, b); pixArc(c, x, y, r + 3, r + 3, 2, hit ? "#ffffff" : "#c8e8ff", a, b);
    for (let i = 0; i <= 4; i++) { const w = a + (b - a) * (i / 4), cx = Math.cos(w), cy = Math.sin(w); pixLine(c, x + cx * (r - 5), y + cy * (r - 5), x + cx * (r + 4), y + cy * (r + 4), 2, "#20304a"); }
  } },
  // While they move they stand up; to choose from they lie flat, so that one sees oneself standing on one.
  madamenine: { ground(c, _run, e, o, X, Y) { if (o.t >= CUPS.show + (CUPS.swaps + (e.boss!.phase > 0 ? 1 : 0)) * CUPS.swap) for (let i = 0; i < 3; i++) put(c, flat(), X(o[`x${i}`]), Y(o[`y${i}`]) + 14); }, front(c, _run, e, o, X, Y, t) {
    const until = CUPS.show + (CUPS.swaps + (e.boss!.phase > 0 ? 1 : 0)) * CUPS.swap, pick = o.t >= until, k = o.a >= 0 ? Math.min(1, ((o.t - CUPS.show) % CUPS.swap) / CUPS.swap) : 1, q = k * k * (3 - 2 * k);
    const list = [0, 1, 2].map((i) => { let x = o[`x${i}`], y = o[`y${i}`]; // the card that ends at i comes from the other place
      if (o.a >= 0 && (i === o.a || i === o.b)) { const j = i === o.a ? o.b : o.a, s = i === o.a ? 1 : -1; x = o[`x${j}`] + (x - o[`x${j}`]) * q; y = o[`y${j}`] + (y - o[`y${j}`]) * q + Math.sin(q * Math.PI) * 26 * s; } return { i, x: X(x), y: Y(y) }; });
    for (const q2 of list.sort((a, b) => a.y - b.y)) { if (pick) { stand(c, q2.x, q2.y, CUPS.reach, t, "#c8c4ff"); continue; } shade(c, q2.x, q2.y, 16, 6); put(c, card(o.t < CUPS.show - 0.25 && q2.i === o.star ? 1 : 0), q2.x, q2.y - 6 - Math.round(Math.sin(t * 4 + q2.i) * 2)); }
    if (pick) { const m = list.find((v) => v.i === 1)!, w = Math.round(60 * Math.max(0, 1 - (o.t - until) / CUPS.pick)); c.fillStyle = DARK; c.fillRect(m.x - 31, m.y - 84, 62, 7); c.fillStyle = "#a8a4e8"; c.fillRect(m.x - 30, m.y - 83, w, 5); }
  } },
  scrapjaw: {
    ground(c, _run, _e, o, X, Y) {
      const W = BELT.wide / 2, L = o.half, x = X(o.x), y = Y(o.y), at = (a: number, s: number): [number, number] => [x + o.dx * a - o.dy * s, y + o.dy * a + o.dx * s], on = o.t >= BELT.warn, k = Math.min(1, o.t / BELT.warn), e = -L + 2 * L * k;
      c.globalAlpha = on ? 0.92 : 0.55; pixPoly(c, [at(-L, -W), at(e, -W), at(e, W), at(-L, W)], "#23242f"); c.globalAlpha = 1;
      const run = on ? ((o.t - BELT.warn) * BELT.speed) % 36 : 0; for (let a = -L + run; a < e - 14; a += 36) { pixPoly(c, [at(a, -W + 8), at(a + 7, -W + 8), at(a + 19, 0), at(a + 7, W - 8), at(a, W - 8), at(a + 12, 0)], "#d8902a"); }
      for (const s of [-W, W]) { const [ax, ay] = at(-L, s), [bx, by] = at(e, s); pixLine(c, ax, ay, bx, by, 5, DARK); pixLine(c, ax, ay, bx, by, 3, "#8a92ac"); }
    },
    front(c, _run, _e, o, X, Y) {
      const x = X(o.x + o.dx * o.half), y = Y(o.y + o.dy * o.half), left = o.beat - o.t, k = Math.max(0, Math.min(1, 1 - left / BELT.every)); if (o.t < BELT.warn * 0.6) return;
      danger(c, x, y, BELT.press, k); const fell = BELT.every - left; put(c, press(left < 0.12 || (fell < 0.3 && o.t > BELT.warn + 1) ? 1 : 0), x, y + 14);
    },
  },
  mothmother: { front(c, _run, _e, o, X, Y, t) {
    const x = X(o.x), y = Y(o.y); shade(c, x, y, 13, 5);
    if (o.lit) { const r = 58 + Math.round(Math.sin(t * 7) * 3), k = 1 - o.t / LANTERN.lit; c.globalAlpha = 0.16; pixOval(c, x, y - 10, r, r * 0.7, "#ffd87a"); pixOval(c, x, y - 10, r * 0.6, r * 0.42, "#fff0b8"); c.globalAlpha = 1; pixArc(c, x, y, 30, 18, 4, DARK); pixArc(c, x, y, 30, 18, 2, "#ffe08a", -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0, k)); }
    else stand(c, x, y, LANTERN.reach + 2, t); put(c, lantern(o.lit ? 1 : 0), x, y + 4 - (o.lit ? 0 : Math.round(Math.abs(Math.sin(t * 4)) * 3)));
  } },
  landlord: {
    ground(c, run, _e, o, X, Y) {
      const a = run.arena!, R = run.arenaRadius(), sx = o.room & 1 ? 1 : -1, sy = o.room & 2 ? 1 : -1, x = X(a.x), y = Y(a.y), shut = o.t >= ROOM.warn, k = Math.min(1, o.t / ROOM.warn), pts: [number, number][] = [[x, y]];
      for (let i = 0; i <= 16; i++) { const w = (i / 16) * (Math.PI / 2); pts.push([x + Math.cos(w) * R * sx, y + Math.sin(w) * R * sy]); }
      c.globalAlpha = shut ? 0.34 : 0.12 + 0.16 * k; pixPoly(c, pts, "#a01c34"); c.globalAlpha = 1;
      for (const [ex, ey] of [[R * sx, 0], [0, R * sy]]) { const f = shut ? 1 : k; pixLine(c, x, y, x + ex * f, y + ey * f, 7, DARK); pixLine(c, x, y, x + ex * f, y + ey * f, shut ? 5 : 3, "#ff4a6a"); if (shut) pixLine(c, x, y - 1, x + ex, y + ey - 1, 1, "#ffb0bc"); }
    },
    front(c, _run, _e, o, X, Y, t) { const x = X(o.x), y = Y(o.y); shade(c, x, y, 14, 5); stand(c, x, y, ROOM.key + 2, t); put(c, key(), x, y - 4 - Math.round(Math.abs(Math.sin(t * 4)) * 4)); },
  },
};
/** A soft light for whatever shines by itself. */
export function mechanicLights(run: Run, push: (l: { x: number; y: number; r: number; color: string; a: number }) => void) {
  for (const e of [run.boss, run.second]) { const o = e?.boss?.own; if (!e || e.dead || !o?.on) continue; if (e.kind === "mothmother") push({ x: o.x, y: o.y - 14, r: o.lit ? 170 : 60, color: "#ffd87a", a: o.lit ? 0.9 : 0.5 }); else if (e.kind === "ratking" || e.kind === "landlord") push({ x: o.x, y: o.y - 6, r: 56, color: "#ffd25c", a: 0.45 }); }
}
/** Called by the picture twice a frame, for every keeper who stands in the ring. */
export function mechanicArt(when: keyof MechanicArt, c: C, run: Run, X: At, Y: At, t: number) {
  for (const e of [run.boss, run.second]) { const o = e?.boss?.own; if (e && !e.dead && o?.on) { const a = c.globalAlpha; MECHANIC_ART[e.kind]?.[when]?.(c, run, e, o, X, Y, t); c.globalAlpha = a; } }
}
