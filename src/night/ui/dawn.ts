// Dawn: what happens when the last Tollkeeper of the city falls (owner 26.12.: the city can be won). The sun comes up
// over a roof, the night is added up, and there are two ways on: home as the one who won, or back into the dark, where the
// keepers return stronger. Whoever goes home sees everybody once more who was awake that night.
import { CLASSES, ENEMIES, type ClassId, type EnemyKind } from "../data/content";
import { TOLLS, strokeName } from "../data/lore";
import { NAMED_NPCS } from "../data/npcs";
import type { Cue } from "../core/audio";
import { foeFace } from "../gfx/enemies";
import { bellSprite, swingBell } from "../gfx/bellart";
import { mix } from "../gfx/pixel";
import type { Look } from "../gfx/hero";
import { SPECIES_IDS, SP_FOOT, SP_W, speciesAtlas, type SpeciesId } from "../gfx/species";
import { pen, surface } from "../gfx/surface";
import type { Run } from "../game/run";
import { Deep } from "./deep";
import { $1, esc } from "./host";
import { speck } from "./stage";
import { wordmark } from "./wordmark";

export type DawnHost = { overlay(html: string): void; sound(c: Cue): void; look: Look | undefined; name: string; calm: boolean; home(): void; stay(): void; done(): void };
type C = CanvasRenderingContext2D;

const TOP = ["#0b0a28", "#2a1c56", "#4c4a9a", "#5f94d4"], MID = ["#1c1244", "#8a3a72", "#f0855a", "#ffd598"], LOW = ["#34194e", "#dc5a68", "#ffb95c", "#fff2c8"];
const at = (r: string[], p: number) => { const q = Math.max(0, Math.min(2.999, p * 3)), i = Math.floor(q); return mix(r[i], r[i + 1], q - i); };
const rgb = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
const HAT = [
  ".....############......",
  "....#llllllllllml#.....",
  "....#dmmmmmmmmmdl#.....",
  ".....#mdddddddml#......",
  ".....#mdddddddml#......",
  ".....#mdddddddml#......",
  ".....#mdddddddml#......",
  ".....#mdddddddml#......",
  ".....#rrrrrrrrRR#......",
  ".....#rrrrrrrrRR#......",
  ".####dddddddddml####...",
  "#lldddddddddddddmlll#..",
  ".#mddddddddddddddml#...",
  "..#################....",
];
const DOT = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const box = (c: C, x: number, y: number, w: number, h: number, col: string) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const ball = (c: C, x: number, y: number, r: number, col: string) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); c.fillRect(Math.round(x - w), Math.round(y + j), w * 2 + 1, 1); } };

/** The roof with whoever stands on it. `p` 0: still night, 1: morning. */
export class Morning {
  p = 0; to = 1; private sky = surface(1, 1); private skyAt = -1; private rim = new Map<HTMLCanvasElement, HTMLCanvasElement>(); private shade = surface(1, 1);
  /** Without `who` it is the picture alone, for a page that lies over it. */
  constructor(private cv: HTMLCanvasElement, private who: SpeciesId | null, private look: Look | undefined) {}
  draw(t: number, dt: number) {
    this.p += Math.max(-dt / 1.5, Math.min(dt / 9, this.to - this.p));
    const d = devicePixelRatio || 1, k = Math.max(Math.round(2 * d), Math.floor(Math.min((innerHeight * d) / 150, (innerWidth * d) / 200))), W = Math.max(120, Math.ceil((innerWidth * d) / k)), H = Math.max(100, Math.ceil((innerHeight * d) / k)); // k: whole screen pixels
    if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; this.cv.style.width = `${(W * k) / d}px`; this.cv.style.height = `${(H * k) / d}px`; this.skyAt = -1; }
    const c = pen(this.cv), p = this.p * this.p * (3 - 2 * this.p), tall = H > W, gx = Math.round(W * (tall ? 0.5 : 0.74)), roof = Math.round(H * (tall ? 0.4 : 0.8)), low = roof - 26; c.imageSmoothingEnabled = false;
    // The sky, three colours from top to bottom, laid like tiles so there are no soft bands. Painted again only when the light moved.
    const step = Math.round(p * 48); if (step !== this.skyAt) { this.skyAt = step; this.sky = surface(W, H); const im = pen(this.sky).createImageData(W, H), a = rgb(at(TOP, p)), m = rgb(at(MID, p)), l = rgb(at(LOW, p)), N = 13;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const v = Math.min(1, y / (low + 8)) * N, q = Math.min(N, Math.floor(v + DOT[(y & 3) * 4 + (x & 3)] / 16)) / N, [f, g, u] = q < 0.6 ? [a, m, q / 0.6] : [m, l, (q - 0.6) / 0.4], i = (y * W + x) * 4; for (let n = 0; n < 3; n++) im.data[i + n] = f[n] + (g[n] - f[n]) * u; im.data[i + 3] = 255; }
      pen(this.sky).putImageData(im, 0, 0); }
    c.drawImage(this.sky, 0, 0);
    for (let i = 0; i < 130 && p < 0.7; i++) { const y = speck(i, 7) * low; c.globalAlpha = Math.max(0, (0.35 + 0.65 * speck(i, 3)) * (1 - p / (0.35 + 0.35 * speck(i, 5)))) * (Math.sin(t * 2 + i) > 0.92 ? 0.4 : 1); box(c, speck(i, 1) * W, y, 1, 1, "#e8e4ff"); } c.globalAlpha = 1;
    // The sun, its rays in hard steps, and the light it lays on the clouds.
    const sx = gx + (tall ? 34 : 46), sy = low + 26 - p * (tall ? 58 : 66), R = 21;
    c.globalCompositeOperation = "lighter"; for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2 + t * 0.03, w = 0.07 + 0.03 * Math.sin(i * 2.4); c.globalAlpha = 0.11 * Math.min(1, p * 1.4); c.fillStyle = "#ffb060"; c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a - w) * 400, sy + Math.sin(a - w) * 400); c.lineTo(sx + Math.cos(a + w) * 400, sy + Math.sin(a + w) * 400); c.fill(); }
    for (const [r, a] of [[62, 0.1], [46, 0.12], [33, 0.18]]) { c.globalAlpha = a * Math.min(1, p * 1.6); ball(c, sx, sy, r, "#ff9a50"); } c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    ball(c, sx, sy, R, "#ff9a4a"); ball(c, sx, sy, R - 2, "#ffc65c"); ball(c, sx - 1, sy - 1, R - 6, "#ffe690"); ball(c, sx - 2, sy - 2, R - 11, "#fffbe0");
    for (let i = 0; i < 9; i++) { const y = low * (0.16 + 0.085 * i) + speck(i, 2) * 5, w = 34 + speck(i, 4) * 60, x = ((speck(i, 6) * (W + 160) + t * (1 + speck(i, 8) * 2)) % (W + 160)) - 80, near = Math.max(0, 1 - Math.abs(y - sy) / 90) * p, under = mix(at(MID, p), "#ffe9b0", near), over = mix(at(TOP, p), at(MID, p), 0.55);
      box(c, x + 9, y - 2, w - 24, 2, over); box(c, x + 3, y, w - 6, 2, over); box(c, x, y + 2, w, 1, mix(over, under, 0.6)); box(c, x + 7, y + 3, w - 18, 1, under); }
    // Two rows of houses; behind the windows the people wake up, one after the other.
    for (const [row, tallest, wide, far] of [[0, 46, 15, 0.62], [1, 32, 21, 0.3]] as const) { const base = low + 14 + row * 12, body = mix(row ? "#1c1034" : "#33204f", at(MID, p), far * (0.35 + 0.65 * p)), lit = mix(body, "#ffd890", 0.55 * p);
      for (let x = -6, i = 0; x < W + 6; i++) { const w = wide + Math.floor(speck(i, row + 11) * 11), h = 12 + Math.floor(speck(i, row + 21) * tallest), y = base - h; box(c, x, y, w, H - y, body); box(c, x, y, w, 1, lit); if (x < sx) box(c, x + w - 1, y, 1, h, lit); else box(c, x, y, 1, h, lit);
        if (speck(i, row + 31) > 0.7) { box(c, x + 4, y - 5, 5, 5, body); box(c, x + 3, y - 6, 7, 1, lit); }
        for (let wy = y + 4; wy < base - 2; wy += 6) for (let wx = x + 3; wx < x + w - 3; wx += 5) { const s = speck(wx + row * 999 + i * 7, wy); if (s < 0.5 && p > 0.3 + s) box(c, wx, wy, 2, 3, "#ffeaa8"); else if (s > 0.93 && p < 0.5) box(c, wx, wy, 2, 3, "#c88a50"); else box(c, wx, wy, 2, 3, mix(body, "#0c0820", 0.35)); }
        x += w + 1; } }
    // The clock everything began with: it shows an ordinary hour again.
    const cx = Math.round(W * (tall ? 0.2 : 0.545)), cy = low - 26, stone = mix("#2c1c44", at(MID, p), 0.22 * p + 0.08), warm = mix(stone, "#ffd890", 0.5 * p); box(c, cx - 13, cy - 6, 27, H, "#120a20"); box(c, cx - 12, cy - 5, 25, H, stone); box(c, cx + 11, cy - 5, 2, H, warm); box(c, cx - 15, cy + 17, 31, 3, "#120a20"); box(c, cx - 14, cy + 17, 29, 1, warm);
    for (let j = 0; j < 14; j++) box(c, cx - 14 + j, cy - 7 - j, 29 - j * 2, 1, j % 4 ? mix("#4a2438", at(MID, p), 0.2 * p) : "#1c0c1c"); box(c, cx, cy - 30, 1, 10, "#120a20"); box(c, cx + 1, cy - 29, 5, 3, mix("#8a2a3a", "#ff9a5a", p * 0.6));
    ball(c, cx, cy + 6, 10, "#120a20"); ball(c, cx, cy + 6, 9, mix("#c8a860", "#fff0c0", p)); ball(c, cx, cy + 6, 7, mix("#e8d090", "#fffbe8", p)); for (let i = 0; i < 12; i++) box(c, cx + Math.sin(i * Math.PI / 6) * 7.4, cy + 6 - Math.cos(i * Math.PI / 6) * 7.4, 1, 1, "#4a2a20");
    const turn = Math.min(1, this.p * 1.15), hour = (1 + turn * 5) * Math.PI / 6, min = turn * 5 * Math.PI * 2; for (const [a, l] of [[hour, 4], [min, 6]]) for (let i = 0; i <= l; i++) box(c, cx + Math.sin(a) * i, cy + 6 - Math.cos(a) * i, 1, 1, "#2a1418");
    const bell = bellSprite(9, { hung: [1, 2, 3, 4, 5, 6, 7, 8, 9, 11], gold: [] }), ring = this.to === 1 && this.p > 0.55 && this.p < 1 ? Math.sin(t * 5) : 0; box(c, cx - 9, cy + 26, 19, 17, "#120a20"); swingBell(c, bell.img, cx - (bell.w >> 1), cy + 27, ring, 4);
    for (let i = 0; i < 9; i++) { const u = (t * 0.045 + i * 0.013 + 0.02) % 1.2, x = u * (W + 60) - 30 - (i % 3) * 7, y = low * 0.42 + Math.sin(u * 9 + i) * 6 + (i % 4) * 5, up = Math.floor(t * 7 + i * 1.7) % 4; if (p < 0.45) continue; const col = mix("#2a1838", "#5a3a5a", p); box(c, x, y, 2, 1, col); if (up < 2) { box(c, x - 2, y - 1, 2, 1, col); box(c, x + 2, y - 1, 2, 1, col); } else { box(c, x - 2, y + (up & 1), 2, 1, col); box(c, x + 2, y + (up & 1), 2, 1, col); } }
    // The roof in front, wet from the night, with a rim of light on every tile that looks at the sun.
    const tile = mix("#180e2a", "#5a2c3a", 0.55 * p); box(c, 0, roof, W, H - roof, tile); for (let j = 0, y = roof + 3; y < H; j++, y += 7) for (let x = -((j & 1) * 6); x < W; x += 12) { box(c, x, y, 11, 6, mix(tile, "#0c0618", 0.18 + 0.2 * speck(x + j * 40, j))); box(c, x + 1, y + 5, 9, 1, mix(tile, "#0c0618", 0.6)); const g = Math.max(0, 1 - Math.abs(x - sx) / 130) * p; box(c, x + 1, y, 9, 1, mix(tile, "#ffc070", 0.12 + 0.6 * g)); }
    box(c, 0, roof - 3, W, 5, "#120a20"); box(c, 0, roof - 2, W, 3, mix("#3a2038", "#a8583e", p)); box(c, 0, roof - 2, W, 1, mix("#5a3a58", "#ffd890", p)); for (let x = 4; x < W; x += 13) box(c, x, roof - 2, 1, 3, "#1c0e22");
    const hx = gx + (tall ? 34 : 38); c.globalAlpha = 0.45; if (this.who) box(c, gx - 22 - 16 * p, roof - 1, 40, 2, "#0c0618"); box(c, hx - 14 - 6 * p, roof - 1, 22, 1, "#0c0618"); c.globalAlpha = 1;
    // What is left of the Landlord: his hat, and every key of the city.
    HAT.forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== ".") box(c, hx - 11 + i, roof - 3 - HAT.length + j, 1, 1, ch === "#" ? "#120a20" : ch === "r" ? "#b02a3c" : ch === "R" ? mix("#d8485a", "#ffb070", p * 0.5) : ch === "l" ? mix("#5a4870", "#ffd890", p * 0.85) : ch === "m" ? "#3e3050" : "#2a2038"); }));
    c.fillStyle = "#e8b04a"; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; c.fillRect(Math.round(hx + 17 + Math.cos(a) * 4), Math.round(roof - 7 + Math.sin(a) * 4), 1, 1); } for (const [x, y] of [[13, 0], [16, 2], [20, 1]]) { box(c, hx + x, roof - 4 + y, 2, 5, "#e8b04a"); box(c, hx + x, roof - 4 + y, 1, 5, "#fff0b0"); box(c, hx + x + 2, roof - 1 + y, 1, 1, "#e8b04a"); }
    // You, with the morning on one side.
    if (!this.who) return;
    const f = speciesAtlas(this.who, this.look).frames, pose = p > 0.5 && this.to === 1 ? f.victory : f.idle, img = pose[Math.floor(t * 8) % pose.length]; let edge = this.rim.get(img); if (!edge) { edge = surface(img.width, img.height); const q = pen(edge); q.drawImage(img, 0, 0); q.globalCompositeOperation = "source-in"; q.fillStyle = "#ffdc98"; q.fillRect(0, 0, img.width, img.height); this.rim.set(img, edge); }
    const x = gx - (SP_W >> 1), y = roof - 1 - SP_FOOT; c.globalAlpha = Math.min(1, p * 1.5); c.drawImage(edge, x + 1, y); c.drawImage(edge, x + 1, y - 1); c.globalAlpha = 1; c.drawImage(img, x, y);
    // Dark steps behind the words.
    if (this.shade.width !== W || this.shade.height !== H) { this.shade = surface(W, H); const q = pen(this.shade), im = q.createImageData(W, H), N = 10; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const u = tall ? (y / H - 0.42) / 0.1 : 1 - (x / W - 0.24) / 0.34, v = Math.floor(Math.max(0, Math.min(1, u)) * N + DOT[(y & 3) * 4 + (x & 3)] / 16) / N, i = (y * W + x) * 4; im.data[i] = 10; im.data[i + 1] = 6; im.data[i + 2] = 22; im.data[i + 3] = Math.min(1, v) * 208; } q.putImageData(im, 0, 0); }
    c.drawImage(this.shade, 0, 0);
  }
}

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
type Page = { over: (r: Run) => string; title: string; lines: string[]; count: string; go: [string, string]; stay: [string, string]; back: [string, string]; last: [string, string] };
const CITY: Page = { over: (r) => `WAVE ${r.wave + 1} · ${clock(r.time)} INTO THE NIGHT`, title: "Dawn.", count: "WAVES", go: ["Go home. You won.", "Everything you carry comes with you."], stay: ["Stay awake.", "The Tollkeepers come back stronger, and nothing is safe yet."], back: ["Fine.", "The sun looks at you for a moment and goes back to bed."], last: ["Good morning.", "Sleep well. The clock strikes thirteen again tonight."],
  lines: ["The Landlord is out of keys, and the sun comes up without asking him.", "Behind the windows people turn over. None of them will ever know what you did tonight.", "The hour is over, and you are still standing."] };
const BOTTOM: Page = { over: (r) => `ROOM ${r.wave + 1} · ${clock(r.time)} BELOW THE CITY`, title: "The bottom.", count: "ROOMS", go: ["Go up. You found it.", "Everything you carry comes with you."], stay: ["Dive on.", "The way goes round. The keepers come back stronger, and nothing is safe yet."], back: ["As you like.", "The water takes you by the collar. It knows the way."], last: ["Mind the step.", "It is a long way up. Somebody left a light on for you."],
  lines: ["Under the last grate there is no floor any more, only water that has never moved.", "Here lies the first bell, and everything it ever shook loose: minutes, keys, half a song.", "It is very quiet, and it is not sad."] };
const pageOf = (r: Run) => (r.stage === "depths" ? BOTTOM : CITY);

export function showDawn(run: Run, h: DawnHost) {
  const w = pageOf(run), sums = [[w.count, run.wave + 1], ["TAKEN DOWN", run.kills], ["TOLLKEEPERS", run.bossKills], ["SCORE", Math.round(run.score)]] as const;
  h.overlay(`<div class="dawn"><canvas aria-hidden="true"></canvas><div class="dawn-words"><small>${w.over(run)}</small><h2>${w.title}</h2>${w.lines.map((l, i) => `<p style="--i:${i}">${esc(l)}</p>`).join("")}
    <div class="dawn-sum">${sums.map(([n]) => `<span><small>${n}</small><b>0</b></span>`).join("")}</div>
    <div class="dawn-act"><button class="btn primary" id="dawn-home"><b>${w.go[0]}</b><span>${w.go[1]}</span></button><button class="btn" id="dawn-stay"><b>${w.stay[0]}</b><span>${w.stay[1]}</span></button></div></div></div>`);
  const page = $1(".dawn")!, art = new (w === BOTTOM ? Deep : Morning)(page.querySelector("canvas")!, run.classId as SpeciesId, h.look), t0 = performance.now(), nums = [...page.querySelectorAll<HTMLElement>(".dawn-sum b")]; let was = t0, beat = 0, chosen = false;
  if (h.calm) art.p = 1;
  const frame = (now: number) => {
    if (!page.isConnected) return; requestAnimationFrame(frame); if (now - was < 45) return; const t = (now - t0) / 1000; art.draw(t, Math.min(0.1, (now - was) / 1000)); was = now;
    const k = h.calm ? 1 : Math.max(0, Math.min(1, (t - 3.4) / 1.6)); nums.forEach((b, i) => { const v = Math.round((sums[i][1] as number) * (1 - (1 - k) ** 3)).toLocaleString("en"); if (b.textContent !== v) b.textContent = v; });
    if (!chosen && beat < 8 && t > 0.8 + beat * 1.05) h.sound(`note:${[0, 2, 4, 2, 4, 5, 6, 4][beat++]}` as Cue);
  };
  requestAnimationFrame(frame);
  $1("#dawn-home")!.onclick = () => { if (chosen) return; chosen = true; h.home(); h.sound("chest"); roll(page, run, h); };
  $1("#dawn-stay")!.onclick = () => { if (chosen) return; chosen = true; art.to = 0; h.sound("page"); page.classList.add("back"); page.querySelector(".dawn-words")!.innerHTML = `<h2>${w.back[0]}</h2><p>${w.back[1]}</p>`; setTimeout(h.stay, h.calm ? 700 : 1900); };
}

/** Everybody who was awake that night, in the order you met them. */
function roll(page: HTMLElement, run: Run, h: DawnHost) {
  const face = (src: string, name: string, text: string, big = false) => `<figure class="${big ? "big" : ""}"><img class="px" src="${src}" alt=""/><figcaption><b>${esc(name)}</b><span>${esc(text)}</span></figcaption></figure>`, own = (s: ClassId) => speciesAtlas(s as SpeciesId).portrait.toDataURL();
  const part = (title: string, html: string, cls = "") => (html ? `<section class="${cls}"><h3>${title}</h3>${html}</section>` : ""), foe = (k: EnemyKind) => foeFace(k).toDataURL();
  const kept = ([...run.bossKinds] as EnemyKind[]).filter((k) => TOLLS.some((t) => t.keeper === k)).map((k) => { const toll = TOLLS.find((q) => q.keeper === k); return face(foe(k), ENEMIES[k].name, toll ? `kept the ${strokeName(toll.n)}` : ENEMIES[k].title ?? ""); }).join("");
  const street = Object.entries(run.killsBy).filter(([k]) => { const d = ENEMIES[k as EnemyKind]; return d && !d.boss && !d.structure; }).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => face(foe(k as EnemyKind), ENEMIES[k as EnemyKind].name, `${n.toLocaleString("en")} times`)).join("");
  page.classList.add("roll"); page.querySelector(".dawn-words")!.outerHTML = `<div class="dawn-roll"><div class="dawn-strip"><img class="dawn-mark px" src="${wordmark()}" alt="Thirteen Tolls"/>
    ${part("IT WAS YOUR NIGHT", face(own(run.classId), CLASSES[run.classId].title, h.name && h.name !== "Waker" ? `sent out by ${h.name}` : CLASSES[run.classId].style, true), "you")}
    ${part("THEY STOOD IN THE WAY", kept)}${part("THEY RAN INTO YOU", street, "small")}
    ${part("THEY WOULD HAVE GONE TOO", SPECIES_IDS.filter((s) => s !== run.classId).map((s) => face(own(s as ClassId), CLASSES[s as ClassId].title, CLASSES[s as ClassId].style)).join(""), "small")}
    ${part("THEY LEFT A LIGHT ON", Object.values(NAMED_NPCS).map((n) => `<p><b>${esc(n.name)}</b><span>${esc(n.title)}</span></p>`).join(""), "names")}
    <section class="last"><h2>${pageOf(run).last[0]}</h2><p>${pageOf(run).last[1]}</p></section></div></div><button class="btn" id="dawn-skip">Skip</button>`;
  const view = $1(".dawn-roll")!, strip = $1(".dawn-strip")!; let y = 0, was = performance.now(), over = false, fast = false;
  const end = () => { if (over) return; over = true; removeEventListener("keydown", key, true); removeEventListener("keyup", up, true); h.done(); };
  // Held down, everything runs faster; Escape and the button end it.
  const key = (e: KeyboardEvent) => { if (e.key.toLowerCase() === "escape" && !e.repeat) { e.stopPropagation(); end(); } if (e.key === " " || e.key === "ArrowDown") { fast = true; e.preventDefault(); } }, up = () => { fast = false; }; addEventListener("keydown", key, true); addEventListener("keyup", up, true); page.onpointerdown = (e) => { fast = !(e.target as HTMLElement).closest("button"); }; page.onpointerup = page.onpointercancel = up;
  $1("#dawn-skip")!.onclick = end; $1("#dawn-skip")!.focus({ preventScroll: true });
  if (h.calm) { view.classList.add("still"); $1("#dawn-skip")!.textContent = "Go on"; return; }
  const frame = (now: number) => { if (!page.isConnected) { end(); return; } const far = strip.offsetHeight - view.clientHeight * 0.5 - 60, dt = Math.min(0.1, (now - was) / 1000); was = now; y += dt * (fast ? 5 : 1) * Math.max(34, view.clientHeight * 0.075); strip.style.transform = `translateY(${Math.round(view.clientHeight * 0.72 - y)}px)`; if (y > far + view.clientHeight * 0.72 + view.clientHeight * 0.3) { end(); return; } requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
}
