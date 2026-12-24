// Pictures for the short jobs in the city (rules in game/missions, words in data/missions): eleven people with a look of
// their own, the parcel, two doors, a shutter that jams, four plates and an angry box, a net on a pole, and what lies on
// the ground around a pie that is gone. Whole pixels; whatever has to be read is drawn after the night has darkened the picture.
import { Pix } from "./pixel";
import { ctxText } from "./font";
import { art, once, questSign, smallArt, type Art } from "./questart";
import { figureAt, warmFigure, WK_FOOT, WK_X, type Look, type WAnim } from "./walker";
import { dress } from "./walker_folk";
import { bubble, wrap } from "./speech";
import { hash2 } from "../core/rng";
import { CASES, MISSION, type MissionKind } from "../data/missions";
import { NIGHT_ITEMS, QUEST } from "../data/quests";
import { BOOM_R, NET_R, type Mission, type Missions } from "../game/missions";
import type { Run } from "../game/run";
import type { View } from "./avatar";
import type { GpuLight } from "./gpu";

type Ctx = CanvasRenderingContext2D; type Num = (n: number) => number; type On = (x: number, y: number, m: number) => boolean; type Push = (y: number, draw: () => void) => void;
const INK = "#120e1c";
export const JOB_LOOKS = dress({
  parcel: ["dog", "#c8a070 #2a2430 #c98a62 #3a6ad8 #e8602a #2a2c3a #ece4d0 #ffb45a", "hair:wolfcut headwear:headband top:bomber pants:shorts shoes:runners back:satchel face:bandaid mouth:grin stance:ready build:athletic"],
  walk: ["longear", "#f0e0d0 #8a5a34 #f8dccc #3a6ad8 #58b8f0 #e8e4dc #e8443a #ffd25c", "hair:bob headwear:clip top:hoodie pants:shorts shoes:rubber eyes:big mouth:flat brows:raised build:small"],
  thief: ["raccoon", "#8a8290 #3a3448 #d8b498 #ffd84a #5a5a68 #2a2a34 #1a1a20 #8a8290", "hair:spikes headwear:bandana top:hoodie pants:joggers shoes:runners face:tache eyes:slit mouth:smirk stance:ready"],
  victim: ["smooth", "#e8c09a #d8d0d8 #e8c09a #3a3a4a #4a2a4a #2a2430 #101016 #ffd25c", "hair:slick top:tux pants:leather shoes:loafers neck:bow face:specs brows:worried mouth:open stoop:yes build:tall"],
  shutter: ["whiskered", "#e8d8d0 #c83a6a #f4c8a8 #2e8a4a #ff8ac8 #3a3a5a #6a3a34 #ffffff", "hair:bun top:sweater pants:flares shoes:loafers neck:shawl face:specs apron:yes brows:flat mouth:lips stance:hip build:stout"],
  liar: ["round", "#f0d8c0 #f0e8dc #f0c8a8 #8a5a34 #ece4f0 #c8c0d8 #6a4a3a #c39bff", "hair:none headwear:turban top:sweater shoes:loafers face:beard apron:yes eyes:sleepy brows:thick mouth:flat build:broad"],
  left: ["whiskered", "#e8a840 #5a3a2a #f2c09a #3ad070 #3a8a6a #3a3a44 #e8e4dc #ffd25c", "hair:pomp top:flannel pants:jeans shoes:sneakers mouth:smile brows:raised stance:pockets build:slim"],
  right: ["frog", "#7ac85a #3a5a3a #b8d89a #e8b84a #b83a4a #2e3446 #3a3a44 #f0c040", "hair:bob headwear:beret top:longcoat pants:flares shoes:boots mouth:lips brows:flat stance:easy build:slim"],
  wire: ["dragon", "#5a8ad8 #e8f4ff #c8a888 #5af0ff #e8c040 #3a4a6a #2a2420 #5af0ff", "hair:spikes headwear:goggles top:overalls pants:cargo shoes:rubber hands:gloves brows:worried mouth:open build:tall"],
  net: ["whiskered", "#a8a090 #e8e4dc #d8a888 #2e8a4a #5a7a4a #4a4438 #3a2a24 #c8b070", "hair:braid headwear:bucket top:cloak shoes:rubber face:scar eyes:sharp brows:thick mouth:flat stoop:yes build:stout"],
  bet: ["wolf", "#c87a4a #e8b040 #e8b490 #e8b84a #8a2a3a #2a2430 #ece4d0 #ffd25c", "hair:slick headwear:fedora top:tux pants:flares shoes:loafers neck:tie mouth:grin brows:cut stance:hip build:tall"],
} as unknown as Parameters<typeof dress>[0]) as unknown as Record<"parcel" | "walk" | "thief" | "victim" | "shutter" | "liar" | "left" | "right" | "wire" | "net" | "bet", Look>;
export const giverLook = (k: MissionKind): Look => JOB_LOOKS[k === "thief" ? "victim" : k];

// ---------------------------------------------------------------- things
const COLS = ["#5af0ff", "#ff6ac8", "#ffd25c", "#8cf05a"], DIM = ["#1e5a6a", "#6a2a58", "#6a5628", "#3a6a2c"];
/** A plate in the street with a sign of its own, so that nobody needs to know the colours apart. */
const plate = (i: number, lit: boolean): Art => art(`plate${i}${lit}`, 34, 22, (p) => {
  p.poly([[7, 3], [27, 3], [32, 17], [2, 17]], "#3a3a4e"); p.poly([[8, 5], [26, 5], [30, 15], [4, 15]], lit ? COLS[i] : DIM[i]); p.hline(8, 4, 18, "#7a7a94"); const c = lit ? "#ffffff" : COLS[i];
  if (i === 0) p.ellipse(17, 10, 4, 3, c); else if (i === 1) p.poly([[17, 6], [22, 13], [12, 13]], c); else if (i === 2) p.rect(13, 7, 8, 6, c); else { p.rect(16, 6, 3, 8, c); p.rect(13, 8, 9, 3, c); }
  p.rect(3, 17, 29, 2, "#23223a");
}, 17, 11);
const box = (lit: boolean): Art => art(`box${lit}`, 30, 44, (p) => {
  p.rect(5, 6, 20, 34, "#5a6a5e"); p.rect(5, 6, 20, 2, "#8a9a8a"); p.rect(23, 8, 2, 32, "#3a463e"); p.rect(8, 11, 14, 17, "#1c1a28"); p.poly([[24, 9], [29, 7], [29, 29], [24, 29]], "#6c7c6e");
  for (let i = 0; i < 4; i++) { p.line(10 + i * 3, 12, 9 + i * 4, 26, COLS[i]); p.set(10 + i * 3, 13, "#ffffff"); } p.rect(9, 31, 12, 6, lit ? "#ffe27a" : "#3a3a4e"); p.poly([[15, 31], [12, 34], [15, 34], [13, 37], [18, 33], [15, 33], [17, 31]], lit ? "#8a5a1a" : "#ffd25c"); p.rect(3, 40, 24, 3, "#3a3a4a");
}, 15, 42);
const doorway = (k: "parcel" | "walk", open: boolean): Art => art(`doorway${k}${open}`, 34, 50, (p) => {
  const red = k === "parcel"; p.rect(4, 8, 26, 40, "#3a2c3a"); p.rect(4, 8, 26, 2, "#6a5468"); if (open) { p.rect(7, 11, 20, 37, "#ffd890"); p.rect(7, 11, 20, 10, "#fff0c0"); p.rect(20, 11, 7, 37, "#c88a4a"); p.poly([[27, 11], [32, 14], [32, 49], [27, 48]], red ? "#7a2a34" : "#2a5a8a"); }
  else { p.rect(7, 11, 20, 37, red ? "#8a3440" : "#34709a"); p.rect(7, 11, 20, 1, red ? "#c05a60" : "#6aa8d0"); for (const y of [14, 30]) { p.rect(10, y, 6, 12, red ? "#6a2430" : "#285a80"); p.rect(18, y, 6, 12, red ? "#6a2430" : "#285a80"); } p.set(24, 28, "#ffd25c"); p.set(25, 28, "#ffd25c"); }
  p.rect(3, 47, 28, 2, "#7a7690"); if (!red) { p.rect(13, 3, 8, 6, "#f0e4cc"); p.rect(16, 4, 1, 4, "#2a2430"); p.set(15, 5, "#2a2430"); }
}, 17, 48);
const redLamp = (): Art => art("redlamp", 13, 16, (p) => { p.vline(6, 0, 4, "#4a4458"); p.rect(3, 3, 7, 2, "#5a5468"); p.rect(3, 5, 7, 8, "#ff4a4a"); p.rect(4, 6, 2, 5, "#ffb0a0"); p.rect(3, 13, 7, 1, "#5a5468"); }, 6, 14);
/** The front of a small shop. `k`: how far the shutter has come down. */
const shop = (k: number, dent: number): Art => once(`shop${k}${dent}`, () => {
  const p = new Pix(76, 56); p.rect(4, 8, 68, 46, "#4a3a52"); p.rect(4, 8, 68, 2, "#8a7490"); p.rect(8, 13, 60, 41, "#2a1c2c"); p.rect(8, 13, 60, 40, "#ffcf8a"); p.rect(8, 13, 60, 6, "#ffe8b8"); for (const y of [26, 38]) { p.rect(8, y, 60, 2, "#8a5a38"); for (let i = 0; i < 11; i++) { const h = 4 + Math.floor(hash2(i, y, 5) * 5), c = ["#e8443a", "#5ab0e8", "#8cc85a", "#ffd25c", "#c87ae0", "#f0e4cc"][Math.floor(hash2(i, y, 9) * 6)]; p.rect(10 + i * 5, y - h, 4, h, c); p.set(10 + i * 5, y - h, "#ffffff"); } } p.rect(8, 44, 60, 10, "#8a5e40"); p.rect(8, 44, 60, 2, "#c08a54");
  const h = Math.round(41 * (k / 20)); for (let y = 0; y < h; y++) { const c = (h - y) % 4 === 0 ? "#5a6078" : (h - y) % 4 === 1 ? "#b8c0d4" : "#8a92aa"; p.hline(8, 13 + y, 60, c); } if (h) p.rect(8, 13 + h - 2, 60, 2, "#e0b040"); for (let i = 0; i < dent * 3 && h > 8; i++) { const x = 12 + Math.floor(hash2(i, 3, 71) * 50), y = 15 + Math.floor(hash2(i, 7, 71) * (h - 8)); p.rect(x, y, 5, 3, "#5a6078"); p.set(x, y, "#3a4058"); p.hline(x + 1, y + 3, 4, "#d8e0f0"); }
  p.rect(2, 4, 72, 6, "#ff8ac8"); for (let x = 2; x < 74; x += 12) p.rect(x, 4, 6, 6, "#fff0f6"); p.hline(2, 3, 72, "#ffc8e4"); for (let x = 2; x < 74; x += 6) p.rect(x, 10, 5, 2, (x / 6) & 1 ? "#fff0f6" : "#e86ab0"); p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: 38, ay: 54 };
});
const pole = (): Art => art("netpole", 40, 92, (p) => { p.rect(5, 4, 4, 86, "#7a5a40"); p.vline(5, 4, 86, "#a87c54"); p.line(7, 8, 36, 4, "#7a5a40", 3); p.line(7, 22, 20, 8, "#5e4230", 2); p.rect(2, 86, 10, 5, "#5a5468"); p.vline(35, 6, 5, "#d8c8a0"); }, 7, 90);
const netUp = (): Art => art("netup", 38, 36, (p) => { for (let y = 0; y < 30; y++) { const w = 4 + Math.round(Math.sin((y / 30) * 2.7) * 13); for (let x = -w; x <= w; x++) if ((x + y) % 5 === 0 || (x - y + 100) % 5 === 0 || Math.abs(x) === w) p.set(19 + x, 3 + y, (x + y) % 5 ? "#a89468" : "#d8c8a0"); } p.rect(16, 0, 7, 4, "#c8a070"); for (let i = 0; i < 5; i++) p.disc(9 + i * 5, 32, 1.6, "#8a92aa"); }, 19, 2);
const netDown = (): Art => once("netdown", () => { const w = NET_R * 2 + 10, h = Math.round(NET_R * 1.32) + 10, p = new Pix(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = (x - w / 2) / NET_R, v = (y - h / 2) / (NET_R * 0.66), d = Math.hypot(u, v); if (d > 1) continue; if ((x + y) % 9 === 0 || (x - y + 900) % 9 === 0 || d > 0.965) p.set(x, y, d > 0.965 ? "#f0e0b0" : "#c8b484"); } for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.283; p.disc(w / 2 + Math.cos(a) * NET_R * 0.98, h / 2 + Math.sin(a) * NET_R * 0.65, 2, "#a8b0c4"); } p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: w >> 1, ay: h >> 1 }; });
const table = (): Art => art("pietable", 40, 26, (p) => { p.rect(4, 8, 32, 4, "#c08a54"); p.hline(4, 8, 32, "#e8b87a"); p.rect(6, 12, 3, 12, "#7a5038"); p.rect(31, 12, 3, 12, "#7a5038"); p.poly([[4, 10], [36, 10], [36, 16], [30, 13], [24, 17], [18, 13], [12, 17], [4, 13]], "#f0e8f4"); p.ellipse(20, 7, 10, 3, "#a8b0c4"); p.ellipse(20, 6, 8, 2, "#e8ecf8"); p.set(15, 6, "#c88a4a"); p.set(23, 5, "#c88a4a"); p.set(20, 6, "#a8642a"); }, 20, 24);

// ---------------------------------------------------------------- drawing
/** Somebody of the job on the street, with a shadow under the feet. */
function person(c: Ctx, X: Num, Y: Num, look: Look, x: number, y: number, view: View, anim: WAnim, t: number, face: number, a = 1) {
  const img = figureAt(look, view, anim, t); c.globalAlpha = 0.35 * a; c.fillStyle = "#0a0814"; c.fillRect(X(x) - 9, Y(y) - 1, 18, 3); c.fillRect(X(x) - 7, Y(y) - 2, 14, 5); c.globalAlpha = a;
  if (img) { if (view === "side" && face < 0) { c.save(); c.translate(X(x), Y(y) - WK_FOOT); c.scale(-1, 1); c.drawImage(img, -WK_X, 0); c.restore(); } else c.drawImage(img, X(x) - WK_X, Y(y) - WK_FOOT); } c.globalAlpha = 1;
}
const fadeOf = (m: Mission) => (m.state === "offer" ? Math.min(1, m.t * 3) : m.state === "on" ? 1 : Math.max(0, Math.min(1, (4.6 - m.t) * 1.6)));
const put = (c: Ctx, X: Num, Y: Num, a: Art | null, x: number, y: number) => { if (a) c.drawImage(a.img, X(x) - a.ax, Y(y) - a.ay); };
export function missionGround(c: Ctx, X: Num, Y: Num, q: Missions, run: Run, t: number, on: On) {
  const m = q.cur; if (!m) return; const a = fadeOf(m), col = MISSION[m.kind].color;
  if (m.state === "offer" && on(m.x, m.y, 60)) { const k = (t * 0.7) % 1; c.fillStyle = col; for (let i = 0; i < 20; i++) { const g = (i / 20) * 6.283; c.globalAlpha = (1 - k) * 0.8 * a; c.fillRect(X(m.x + Math.cos(g) * (12 + k * 26)) - 1, Y(m.y + Math.sin(g) * (12 + k * 26) * 0.55) - 1, 2, 1); } c.globalAlpha = 1; }
  if (m.kind === "net" && m.state !== "offer" && on(m.tx, m.ty, NET_R + 10)) {
    c.fillStyle = m.count >= m.hp ? "#ffffff" : col; for (let i = 0; i < 48; i++) { const g = (i / 48) * 6.283 + t * 0.2; if (i % 4 === 3) continue; c.globalAlpha = a * 0.9; c.fillRect(X(m.tx + Math.cos(g) * NET_R) - 1, Y(m.ty + Math.sin(g) * NET_R * 0.66) - 1, 3, 2); }
    c.globalAlpha = 0.12 * a; c.beginPath(); c.ellipse(X(m.tx), Y(m.ty), NET_R, NET_R * 0.66, 0, 0, 6.283); c.fill(); c.globalAlpha = 1;
  }
  if (m.kind === "wire" && m.state !== "offer") for (let i = 0; i < 4; i++) { const p = m.plates[i]; if (!p) continue; c.globalAlpha = a; for (let k = 1; k < 9; k++) { c.fillStyle = DIM[i]; c.fillRect(X(m.x + (p.x - m.x) * (k / 9)), Y(m.y + (p.y - m.y) * (k / 9) + Math.sin(k * 0.8) * 2), 2, 1); } put(c, X, Y, plate(i, p.lit > 0.25), p.x, p.y); c.globalAlpha = 1; }
  if (m.kind === "liar" && m.state !== "offer" && on(m.x, m.y, 90)) { // what the ground has to say about it
    const s = m.guilty === 1 ? -1 : 1, kind = CASES[m.n].trace, ax = kind === "wet" ? m.x + s * 104 : m.x, ay = kind === "wet" ? m.y + 34 : m.y + 16, bx = m.x + s * 46, by = m.y + 8; c.globalAlpha = a;
    if (kind === "wet") { c.fillStyle = "#4a7ab0"; c.beginPath(); c.ellipse(X(ax), Y(ay), 20, 9, 0, 0, 6.283); c.fill(); c.fillStyle = "#a8d8f8"; c.fillRect(X(ax) - 9, Y(ay) - 4, 10, 1); c.fillRect(X(ax) + 3, Y(ay) + 2, 7, 1); }
    for (let i = 1; i < 11; i++) { const k = i / 11, x = ax + (bx - ax) * k, y = ay + (by - ay) * k + Math.sin(k * 3.1) * 7; if (kind === "crumbs") for (let j = 0; j < 4; j++) { c.fillStyle = ["#ffdc9a", "#e0a050", "#b87030"][(i + j) % 3]; c.fillRect(X(x + (hash2(i, j, 3) - 0.5) * 12), Y(y + (hash2(i, j, 8) - 0.5) * 7), 2, 2); } else { const l = i % 2 ? 1 : -1; c.fillStyle = kind === "wet" ? "#8ac8f0" : "#fff8f0"; c.fillRect(X(x) - 2, Y(y + l * 3), 5, 2); c.fillRect(X(x) + (s > 0 ? 3 : -3), Y(y + l * 3), 2, 1); } } c.globalAlpha = 1;
  }
  if (m.kind === "parcel" && m.fall > 0) { c.strokeStyle = "#ff7a3a"; c.globalAlpha = 0.8; c.beginPath(); c.ellipse(X(m.tx), Y(m.ty), BOOM_R, BOOM_R * 0.62, 0, 0, 6.283); c.stroke(); c.globalAlpha = 1; }
}
let warmed: Mission | null = null, warmN = 0;
export function missionObjects(list: Push, c: Ctx, X: Num, Y: Num, q: Missions, run: Run, t: number, on: On) {
  for (const it of q.items) if (on(it.x, it.y, 40)) list(it.y, () => { const a = smallArt(NIGHT_ITEMS.find((n) => n.bit === it.bit)!.art); c.fillStyle = "#0a081488"; c.fillRect(X(it.x) - 7, Y(it.y), 14, 2); if (a) put(c, X, Y, a, it.x, it.y - 6 - Math.round(Math.sin(t * 2.4) * 2)); });
  const m = q.cur; if (!m) return; const a = fadeOf(m), L = giverLook(m.kind), me = run.px > m.x ? 1 : -1, close = Math.hypot(run.px - m.x, run.py - m.y) < 120, talking = m.say?.at === "giver" && m.say.t < 1.2;
  if (warmed !== m) { warmed = m; warmN = 0; } if (warmN < 4 && warmFigure(L, warmN + 1)) warmN++;
  const calm: WAnim = m.state === "won" ? "cheer" : m.state === "lost" ? "idle" : talking ? "gesture" : m.state === "offer" && !close ? "wave" : "idle", v: View = close && m.state === "offer" ? "side" : "front", at = talking ? m.say!.t : t;
  if (m.kind === "shutter" && on(m.x - 34, m.y, 60)) { const k = m.state === "won" ? 20 : m.state === "on" ? Math.round((1 - m.left / m.full) * 17) : m.state === "lost" ? 9 : 5, x = m.x - 34; list(m.y - 9, () => { c.globalAlpha = a; put(c, X, Y, shop(k, Math.floor((100 - m.hp) / 26)), x + (m.hearts > 0 ? Math.round(Math.sin(t * 60)) : 0), m.y - 7); c.globalAlpha = 1; }); }
  if (on(m.x, m.y, 90) && (m.kind !== "walk" || m.state === "offer")) list(m.y, () => person(c, X, Y, L, m.x, m.y, m.kind === "shutter" && m.state === "on" ? "back" : v, m.kind === "shutter" && m.state === "on" ? "gesture" : calm, m.kind === "shutter" && m.state === "on" ? t % 1.25 : at, me, a));
  if (m.kind === "liar" && on(m.x, m.y, 90)) { list(m.y + 14, () => { c.globalAlpha = a; put(c, X, Y, table(), m.x, m.y + 14); c.globalAlpha = 1; }); for (const s of [1, 2] as const) { const x = m.x + (s === 1 ? -46 : 46), g = s === m.guilty, gone = g && m.state === "lost" ? Math.max(0, 1 - m.t * 1.4) : a; list(m.y + 6, () => person(c, X, Y, JOB_LOOKS[s === 1 ? "left" : "right"], x, m.y + 6, "side", m.say?.at === (s === 1 ? "left" : "right") && m.say.t < 1.2 ? "gesture" : m.state === "lost" && !g ? "hurt" : "idle", m.say?.at === (s === 1 ? "left" : "right") ? m.say.t : t + s, s === 1 ? 1 : -1, gone)); } }
  if (m.kind === "wire" && on(m.x, m.y, 60)) list(m.y - 12, () => { c.globalAlpha = a; put(c, X, Y, box(m.state === "won" || m.show < 0 && Math.sin(t * 50) > 0), m.x - 26, m.y - 10); c.globalAlpha = 1; });
  if (m.kind === "net" && m.state !== "offer" && on(m.tx, m.ty, 110)) { const px = m.tx - 30, py = m.ty - 26; list(py, () => { c.globalAlpha = a; put(c, X, Y, pole(), px, py); c.globalAlpha = 1; }); const lying = m.armed > 0 || m.state === "won"; list(m.ty + (lying ? NET_R * 0.66 : 1), () => { c.globalAlpha = a; if (lying) put(c, X, Y, netDown(), m.tx, m.ty); else { const k = m.fall > 0 ? 1 - m.fall / 0.42 : 0; if (k > 0.45) { const n = netDown(), w = Math.round(n.img.width * (0.4 + k * 0.6)), h = Math.round(n.img.height * (0.4 + k * 0.6)); c.drawImage(n.img, X(m.tx) - (w >> 1), Y(m.ty - 80 * (1 - k)) - (h >> 1), w, h); } else put(c, X, Y, netUp(), m.tx, m.ty - 112 + 80 * k); } c.globalAlpha = 1; }); }
  if ((m.kind === "parcel" || m.kind === "walk") && m.state !== "offer" && on(m.tx, m.ty, 70)) { const k = m.kind; list(m.ty, () => { c.globalAlpha = a; put(c, X, Y, doorway(k, m.state === "won"), m.tx, m.ty); if (k === "parcel") put(c, X, Y, redLamp(), m.tx + 24, m.ty - 34); c.globalAlpha = 1; }); }
  const w = m.walk; if (w && on(w.x, w.y, 50)) { const L2 = m.kind === "walk" ? JOB_LOOKS.walk : JOB_LOOKS.thief, home = m.kind === "walk" && m.state === "won" ? Math.max(0, 1 - Math.max(0, m.t - 1.4)) : a; if (m.kind !== "walk" || m.state !== "offer") list(w.y, () => { if (w.hurt > 1.6 && Math.floor(t * 16) % 2) return; person(c, X, Y, L2, w.x, w.y, "side", w.trip > 0 || w.hurt > 1.9 ? "hurt" : w.down ? "idle" : w.moving ? (m.kind === "walk" ? "walk" : "run") : m.state === "won" ? "wave" : "idle", t, w.face, home); if (m.kind === "thief" && !w.down) put(c, X, Y, fiddle(), w.x - w.face * 9, w.y - 17); }); if (m.kind === "thief" && w.down) list(m.ty + 6, () => { c.globalAlpha = a; put(c, X, Y, fiddle(), m.tx + 18, m.ty + 6); c.globalAlpha = 1; }); }
}
const fiddle = (): Art => art("fiddlecase", 26, 15, (p) => { p.ellipse(8, 7, 6, 5, "#3a2a24"); p.ellipse(15, 7, 5, 4, "#3a2a24"); p.rect(15, 5, 9, 5, "#3a2a24"); p.ellipse(8, 5, 4, 2, "#6a4a3a"); p.hline(14, 5, 9, "#6a4a3a"); p.rect(10, 1, 5, 2, "#8a6a4a"); p.set(8, 9, "#ffd25c"); p.set(18, 9, "#ffd25c"); }, 13, 13);
export function missionLights(l: GpuLight[], q: Missions, run: Run, t: number, on: On) {
  for (const it of q.items) if (on(it.x, it.y, 80)) l.push({ x: it.x, y: it.y - 10, r: 74 + Math.sin(t * 3) * 6, color: "#ffe0a0", a: 0.9 });
  const m = q.cur; if (!m) return; const a = fadeOf(m), col = MISSION[m.kind].color; if (on(m.x, m.y, 90)) l.push({ x: m.x, y: m.y - 24, r: m.kind === "liar" ? 128 : 84, color: m.kind === "liar" ? "#ffe0b0" : "#ffd8a8", a: 0.9 * a });
  if (m.state === "offer") return; if ((m.kind === "parcel" || m.kind === "walk") && on(m.tx, m.ty, 120)) l.push({ x: m.tx + (m.kind === "parcel" ? 24 : 0), y: m.ty - 24, r: 104 + Math.sin(t * 4) * 5, color: m.kind === "parcel" ? "#ff4a4a" : "#ffd890", a: a });
  if (m.kind === "shutter") l.push({ x: m.x - 34, y: m.y - 24, r: 96 * (m.state === "won" ? 0.5 : 1), color: "#ffc878", a: a }); if (m.kind === "net" && on(m.tx, m.ty, 90)) l.push({ x: m.tx, y: m.ty - 6, r: 92, color: col, a: 0.6 * a });
  if (m.kind === "wire") m.plates.forEach((p, i) => { if (p.lit > 0.25) l.push({ x: p.x, y: p.y, r: 70, color: COLS[i], a: 1 }); }); const w = m.walk; if (w && on(w.x, w.y, 60)) l.push({ x: w.x, y: w.y - 18, r: 66, color: m.kind === "walk" ? "#a8d8ff" : "#ffd25c", a: 0.75 * a });
}
/** Signs and words over it all: what is said, who wants something, how much time there is. */
export function missionWords(c: Ctx, X: Num, Y: Num, q: Missions, run: Run, t: number, W: number, px: number, py: number) {
  const m = q.cur; if (!m) return; const big = innerWidth / W < 1.5 ? 2 : 1, w = m.walk, col = MISSION[m.kind].color;
  if (m.state === "offer" && !m.say) { const s = questSign("!", col), y = Y(m.y) - 78 - Math.abs(Math.round(Math.sin(t * 3) * 3)); c.drawImage(s, X(m.x) - ((s.width * big) >> 1), y - s.height * (big - 1), s.width * big, s.height * big); }
  if (m.kind === "parcel" && m.state === "on" && m.fall <= 0) { const a = smallArt("parcel"), hot = m.armed > 0, y = Y(py) - 62 - (hot ? Math.round(Math.abs(Math.sin(t * 18)) * 3) : 0); if (a) c.drawImage(a.img, X(px) - a.ax, y - a.ay); if (hot && Math.sin(t * (10 + (9 - m.armed) * 4)) > 0) { c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.6; c.fillStyle = "#ff4a2a"; c.fillRect(X(px) - 8, y - 12, 16, 11); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; } }
  if (m.kind === "parcel" && m.fall > 0) { const k = 1 - m.fall / 0.5, a = smallArt("parcel"); if (a) c.drawImage(a.img, X(m.sx + (m.tx - m.sx) * k) - a.ax, Y(m.sy - 40 + (m.ty - m.sy + 40) * k - Math.sin(k * 3.14) * 46) - a.ay); }
  if (m.kind === "walk" && m.state === "on" && w) for (let i = 0; i < 3; i++) { c.fillStyle = INK; c.fillRect(X(w.x) - 11 + i * 8, Y(w.y) - 58, 7, 6); c.fillStyle = i < m.hearts ? "#ff5a7a" : "#4a4460"; c.fillRect(X(w.x) - 10 + i * 8, Y(w.y) - 57, 2, 2); c.fillRect(X(w.x) - 7 + i * 8, Y(w.y) - 57, 2, 2); c.fillRect(X(w.x) - 10 + i * 8, Y(w.y) - 56, 5, 2); c.fillRect(X(w.x) - 9 + i * 8, Y(w.y) - 54, 3, 1); }
  if (m.kind === "shutter" && m.state === "on") { const x = X(m.x - 34) - 30, y = Y(m.y) - 66; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 62, 6); c.fillStyle = "#3a3450"; c.fillRect(x, y, 60, 4); c.fillStyle = m.hp < 35 && Math.sin(t * 14) > 0 ? "#ffffff" : m.hp < 35 ? "#ff5a5a" : col; c.fillRect(x, y, Math.round(0.6 * m.hp), 4); }
  if (m.kind === "net" && m.state === "on") { const s = `${m.count}/${m.hp}`, x = X(m.tx) - s.length * 4, y = Y(m.ty) - NET_R * 0.66 - 14; for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 2]]) ctxText(c, s, x + i, y + j, INK, 2); ctxText(c, s, x, y, m.count >= m.hp ? "#ffffff" : col, 2); }
  if (m.kind === "wire" && m.state === "on" && m.show >= 4) for (let i = 0; i < 4; i++) { const x = X(m.x - 26) - 11 + i * 6, y = Y(m.y) - 60; c.fillStyle = INK; c.fillRect(x - 1, y - 1, 6, 6); c.fillStyle = i < m.count ? "#5af0ff" : "#4a4460"; c.fillRect(x, y, 4, 4); }
  if (m.kind === "bet" && m.state === "on") for (let i = 0; i < 25; i++) { const g = (i / 25) * 6.283 - 1.571, on = i / 25 < m.left / m.full; c.fillStyle = on ? col : "#3a3450"; c.globalAlpha = on ? 0.95 : 0.5; c.fillRect(X(px + Math.cos(g) * 25) - 1, Y(py - 1 + Math.sin(g) * 13) - 1, 2, 2); c.globalAlpha = 1; }
  if (m.say) { const p = m.say.at === "me" ? [px, py - 66] : m.say.at === "walk" && w ? [w.x, w.y - 58] : m.say.at === "left" ? [m.x - 46, m.y - 58] : m.say.at === "right" ? [m.x + 46, m.y - 58] : [m.x, m.y - 66]; const x = X(p[0]), k = innerWidth / W, h = wrap(m.say.text, big === 2 ? 26 : 32).length * 7 * big + 10 + big * 2; let y = Y(p[1]); if (Math.abs(x - W / 2) < 190 / k + 40) y = Math.max(y, Math.min(y + (m.state === "on" ? 58 : 34), Math.round((innerHeight <= 520 ? 68 : m.state === "on" ? 176 : 118) / k) + h)); /* out from under the plate with the wave */ if (x > -20 && y > 0 && x < W + 20) bubble(c, x, y, m.say.text, { alpha: Math.min(1, m.say.t * 6, (m.state === "offer" ? 7 : 4.4) * 6 - m.say.t * 6), shown: Math.floor(m.say.t * 52) + 1, scale: big as 1 | 2, w: W }); }
}
/** For the arrows at the edge and the small map: whatever of it can be walked to. */
export function missionTargets(q: Missions): { x: number; y: number; color: string; big?: boolean }[] {
  const out: { x: number; y: number; color: string; big?: boolean }[] = q.items.map((it) => ({ x: it.x, y: it.y, color: QUEST[NIGHT_ITEMS.find((n) => n.bit === it.bit)!.quest].color })); const m = q.cur; if (!m) return out; const col = MISSION[m.kind].color;
  if (m.state === "offer") out.push({ x: m.x, y: m.y, color: col, big: true }); else if (m.state === "on") out.push(m.kind === "thief" && m.walk ? { x: m.walk.x, y: m.walk.y, color: col, big: true } : m.kind === "parcel" || m.kind === "walk" || m.kind === "net" ? { x: m.tx, y: m.ty, color: col, big: true } : { x: m.x, y: m.y, color: col, big: true }); if (m.kind === "walk" && m.state === "on" && m.walk) out.push({ x: m.walk.x, y: m.walk.y, color: "#8ad8ff" }); return out;
}
