import {
  ARCHETYPES, AV_FOOT, AV_W, COLOURS, DEFAULT_APPEARANCE, PRESETS, SKINS, SLOT_LABEL, layerOptions, randomAppearance,
  type AnySlot, type Appearance, type ColorKey, type View,
} from "../gfx/avatar";
import { figureNow, paintWalker, WANIMS, type WAnim } from "../gfx/walker";
import { skinOf } from "../gfx/walker_parts";
import { Pix } from "../gfx/pixel";
import { pen } from "../gfx/surface";
import { text, textWidth } from "../gfx/font";

type Paint = ColorKey | "skin";
const COLOR_LABEL: Record<Paint, string> = { fur: "Fur", skin: "Skin", top: "Top", pants: "Pants", shoes: "Shoes", accent: "Accent", hair: "Hair", eyes: "Eyes" };
const swatches = (k: Paint) => (k === "skin" ? SKINS : COLOURS[k]);
/** The wardrobe: what is on each rail, and which colours belong to it. */
const RAILS: { id: string; name: string; slots: AnySlot[]; colors: Paint[] }[] = [
  { id: "stray", name: "Body", slots: ["hair", "eyes", "brows", "mouth", "face", "build"], colors: ["fur", "skin", "hair", "eyes"] },
  { id: "outfit", name: "Outfit", slots: ["top", "pants", "shoes", "neck", "hands", "stance"], colors: ["top", "pants", "shoes", "accent"] },
  { id: "extras", name: "Extras", slots: ["headwear", "back", "held"], colors: ["accent", "top"] },
  { id: "ready", name: "Ready to go", slots: [], colors: [] },
];
/** Which part of the figure shows an option best: x, y, width, height in its picture, the view, and how much larger it is shown. */
const LENS: Record<AnySlot, [number, number, number, number, View, number]> = {
  hair: [22, 18, 40, 36, "front", 2], eyes: [29, 30, 26, 24, "front", 3], brows: [29, 28, 26, 24, "front", 3], mouth: [29, 32, 26, 24, "front", 3], face: [29, 30, 26, 24, "front", 3], headwear: [22, 13, 40, 36, "front", 2], neck: [22, 34, 40, 36, "front", 2],
  top: [22, 45, 40, 36, "front", 2], pants: [22, 50, 40, 36, "front", 2], shoes: [22, 52, 40, 36, "front", 2], hands: [22, 42, 40, 36, "front", 2], back: [22, 36, 40, 36, "back", 2], held: [22, 38, 40, 36, "front", 2], build: [2, 14, 80, 72, "front", 1], stance: [2, 14, 80, 72, "front", 1],
};
const KIND: [number, number, number, number] = [23, 16, 38, 33], FULL: [number, number, number, number] = [15, 11, 52, 74];
/** Beside fur and skin only the colour of what one is choosing right now. People and robots have no fur. */
const tints = (r: string, s: AnySlot, all: Paint[], kind: Appearance["archetype"]) => (r !== "stray" ? all : all.filter((c) => (c === "fur" && kind !== "smooth" && kind !== "robot") || c === "skin" || c === (s === "eyes" ? "eyes" : "hair")));
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const VIEWS: View[] = ["front", "side", "back"];

// The stage (owner 21.11.: "der Bildschirm ist kack"): the Stray stands in a spotlight in a rainy back alley, a
// neon AWAKE sign buzzing on the brick wall behind, its reflection shivering in the puddle at its feet. Painted at
// a low resolution and scaled up with hard pixels, like the game.
const SW = 104, SH = 116, FEET = 94;
// The part of the stage on show: cropped close so the Stray reads big.
const CX = 4, CY = 24, CW = 96, CH = 88;
let wall: HTMLCanvasElement | null = null;
function paintWall() {
  if (wall) return wall;
  const p = new Pix(SW, SH);
  const hsh = (x: number, y: number) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    if (y < 82) { // brick wall
      const row = Math.floor(y / 4), off = (row & 1) * 4, bx = (x + off) % 8, by = y % 4, bh = hsh(Math.floor((x + off) / 8), row);
      const mortar = by === 3 || bx === 7, k = mortar ? 0.55 : 0.75 + bh * 0.35 + (bx === 0 && by === 0 ? 0.15 : 0);
      const base = mortar ? [34, 28, 44] : [70 + bh * 18, 40 + bh * 8, 54 + bh * 10];
      p.data[y * SW + x] = (255 << 24 | Math.round(base[2] * k) << 16 | Math.round(base[1] * k) << 8 | Math.round(base[0] * k)) >>> 0;
    } else { // wet asphalt, a kerb along the wall
      const n = hsh(x, y), k = y < 85 ? (y === 82 ? 1.5 : 0.55) : 0.8 + n * 0.25;
      p.data[y * SW + x] = (255 << 24 | Math.round(46 * k) << 16 | Math.round(34 * k) << 8 | Math.round(30 * k)) >>> 0;
    }
  }
  // A drainpipe, a closed door and a torn poster.
  for (let y = 0; y < 82; y++) { p.set(8, y, "#5a5e6a"); p.set(9, y, "#3a3e4a"); p.set(10, y, "#1e2030"); if (y % 14 === 6) { p.set(7, y, "#2a2d38"); p.set(11, y, "#2a2d38"); } }
  p.rect(74, 44, 18, 38, "#1a1622"); p.rect(75, 45, 16, 37, "#2e2638"); for (let y = 48; y < 80; y += 6) p.rect(77, y, 12, 1, "#3a3048"); p.set(88, 64, "#d8c27a");
  p.rect(16, 46, 13, 17, "#c8b898"); p.rect(17, 47, 11, 7, "#c84a4a"); p.rect(18, 56, 9, 1, "#3a3a3a"); p.rect(18, 58, 6, 1, "#3a3a3a"); p.set(28, 62, "#2a2230"); p.set(16, 62, "#2a2230");
  // The neon sign's tubes, dark: lit per frame.
  p.rect(28, 26, 48, 15, "#120e1a"); p.rect(29, 27, 46, 13, "#1c1626");
  return (wall = p.canvas());
}
let sign: HTMLCanvasElement | null = null;
function neonSign() {
  if (sign) return sign;
  const w = textWidth("AWAKE", 2) + 4, p = new Pix(w, 14);
  text(p, "AWAKE", 2, 2, "#ff7ae0", 2);
  return (sign = p.canvas());
}
type Drop = { x: number; y: number; v: number };
function drawStage(g: CanvasRenderingContext2D, img: HTMLCanvasElement, t: number, drops: Drop[], dt: number) {
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.fillStyle = "#0d0a14"; g.fillRect(0, 0, SW, SH); // covered every time: light must never pile up
  g.drawImage(paintWall(), 0, 0);
  // Neon sign: buzzing, with a stutter every few seconds.
  const flick = Math.sin(t * 2.1) > 0.97 || (Math.sin(t * 13) > 0.6 && Math.sin(t * 0.7) > 0.9) ? 0.25 : 1;
  g.globalCompositeOperation = "lighter";
  const glow = g.createRadialGradient(52, 33, 2, 52, 33, 46); glow.addColorStop(0, `rgba(255,80,210,${0.55 * flick})`); glow.addColorStop(1, "rgba(255,80,210,0)");
  g.fillStyle = glow; g.fillRect(0, 0, SW, 81);
  g.globalAlpha = flick; g.drawImage(neonSign(), 52 - neonSign().width / 2, 27); g.globalAlpha = 1;
  // The spotlight from above: a cone of warm light and the pool it makes on the ground.
  const cone = g.createLinearGradient(0, 0, 0, FEET + 6); cone.addColorStop(0, "rgba(255,230,170,0.05)"); cone.addColorStop(1, "rgba(255,230,170,0.26)");
  g.fillStyle = cone; g.beginPath(); g.moveTo(44, 0); g.lineTo(60, 0); g.lineTo(80, FEET + 6); g.lineTo(24, FEET + 6); g.closePath(); g.fill();
  const pool = g.createRadialGradient(52, FEET, 2, 52, FEET, 34); pool.addColorStop(0, "rgba(255,230,170,0.45)"); pool.addColorStop(1, "rgba(255,230,170,0)");
  g.fillStyle = pool; g.beginPath(); g.ellipse(52, FEET + 1, 34, 9, 0, 0, Math.PI * 2); g.fill();
  g.globalCompositeOperation = "source-over";
  // The puddle and the Stray's reflection in it, broken into shivering rows.
  g.save(); g.beginPath(); g.ellipse(52, FEET + 9, 30, 7, 0, 0, Math.PI * 2); g.clip();
  g.fillStyle = "#14121e"; g.fillRect(0, FEET, SW, 20);
  g.globalAlpha = 0.38;
  for (let j = 0; j < 18; j++) { const sx = Math.round(Math.sin(t * 3 + j * 0.9) * (j > 4 ? 1 : 0)); g.drawImage(img, 0, AV_FOOT - 1 - j * 2, AV_W, 2, 52 - AV_W / 2 + sx, FEET + j, AV_W, 1); }
  g.globalAlpha = 0.5; g.fillStyle = "#ff7ae0"; g.fillRect(48 + Math.round(Math.sin(t * 2) * 2), FEET + 13, 8, 1);
  g.restore();
  // The Stray, with a soft contact shadow.
  g.globalAlpha = 0.55; g.fillStyle = "#05060c"; g.beginPath(); g.ellipse(52, FEET - 1, 12, 3, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  g.drawImage(img, 52 - AV_W / 2, FEET - AV_FOOT);
  // Rain, and dust turning in the spotlight.
  while (drops.length < 34) drops.push({ x: Math.random() * SW, y: Math.random() * SH, v: 70 + Math.random() * 50 });
  g.fillStyle = "#b8c8ff";
  for (const d of drops) {
    d.y += d.v * dt; d.x -= d.v * 0.2 * dt;
    if (d.y > SH) { d.y -= SH; d.x = Math.random() * SW; }
    if (d.x < 0) d.x += SW;
    g.globalAlpha = 0.35; g.fillRect(Math.round(d.x), Math.round(d.y), 1, 3);
  }
  g.fillStyle = "#fff0c8";
  for (let i = 0; i < 9; i++) { const q = (t * 0.06 + i / 9) % 1, x = 40 + Math.sin(i * 7.3 + t * 0.4) * 12 + q * 8; g.globalAlpha = 0.6 * Math.sin(q * Math.PI); g.fillRect(Math.round(x), Math.round(10 + q * 75), 1, 1); }
  // Vignette.
  g.globalAlpha = 1;
  const v = g.createRadialGradient(52, 60, 30, 52, 60, 80); v.addColorStop(0, "rgba(5,6,12,0)"); v.addColorStop(1, "rgba(5,6,12,0.75)");
  g.fillStyle = v; g.fillRect(0, 0, SW, SH);
}

// Character creator inside the shared overlay element. Calls onSave with the final look.
export function openCreator(root: HTMLElement, opts: { name: string; appearance?: Appearance; first: boolean; onSave: (name: string, a: Appearance) => void; onClose: () => void }) {
  let a: Appearance = structuredClone(opts.appearance ?? DEFAULT_APPEARANCE);
  let view: View = "front", anim: WAnim = "idle", since = 0, t = 0, raf = 0, last = performance.now(), rail = RAILS[0], slot: AnySlot = "hair", bare = false; // bare: the hat is off while the hair is being done
  const before = structuredClone(a), hatless = (): Appearance => (bare && a.layers.headwear !== "none" ? { ...a, layers: { ...a.layers, headwear: "none" } } : a); let seen = a;
  const drops: Drop[] = [];
  const thumb = (i: number, cls = "") => `<canvas width="1" height="1" data-pic="${i}"${cls ? ` class="${cls}"` : ""}></canvas>`;
  root.innerHTML = `<div class="creator">
    <header class="cr-head">
      <div><div class="eyebrow">${opts.first ? "WELCOME TO LOWBELL · WHO JUST WOKE UP?" : "MIRROR · CHANGE YOUR LOOK"}</div>
      <h2>${opts.first ? "Who are you tonight?" : "New look."}</h2></div>
      <label class="cr-name"><span>STREET NAME</span><input id="cr-name" data-letters maxlength="18" value="${esc(opts.name)}" autocomplete="off" placeholder="Type a name…"/></label>
    </header>
    <div class="creator-grid">
      <section class="creator-preview frame">
        <div class="cr-stage"><canvas id="cr-canvas" width="${CW}" height="${CH}" aria-label="Character preview"></canvas>
          <button class="cr-rot" data-rot="-1" aria-label="Turn left">◀</button><button class="cr-rot" data-rot="1" aria-label="Turn right">▶</button></div>
        <div class="cr-seg" role="group" aria-label="View"><button data-view="front">Front</button><button data-view="side">Side</button><button data-view="back">Back</button></div>
        <div class="cr-seg" role="group" aria-label="Animation"><button data-anim="idle">Idle</button><button data-anim="walk">Walk</button><button data-anim="run">Run</button><button data-anim="cast">Act</button><button data-anim="wave">Wave</button><button data-anim="dance">Dance</button></div>
        <div class="cr-both"><button class="btn teal cr-random" id="cr-random">🎲 Randomize</button><button class="btn" id="cr-undo">Start over</button></div>
        <p class="cr-hat" id="cr-hat" hidden>Hat off while you do your hair.</p>
      </section>
      <section class="creator-controls frame">
        <div class="cr-tabs" role="tablist">${RAILS.map((r) => `<button role="tab" data-rail="${r.id}">${r.name}</button>`).join("")}</div>
        <div class="cr-presets" id="cr-presets" hidden>${PRESETS.map((p, i) => `<button data-preset="${i}" title="${esc(p.name)}">${thumb(i, "cr-pre")}<i>${esc(p.name)}</i></button>`).join("")}</div>
        <div class="cr-arch" id="cr-arch">${ARCHETYPES.map((x, i) => `<button data-arch="${x.id}">${thumb(i, "cr-kind")}<i>${x.name}</i></button>`).join("")}</div>
        <div id="cr-slots" class="cr-slots"></div>
        <div id="cr-opts" class="cr-opts"></div>
        <div id="cr-colors" class="cr-colors"></div>
      </section>
    </div>
    <div class="modal-actions"><button class="btn primary cr-go" id="cr-save">${opts.first ? "Step into Lowbell →" : "Save look"}</button>${opts.first ? "" : `<button class="btn" id="cr-cancel">Cancel</button>`}</div>
    <p class="fine">This is you, down here in Lowbell: any kind, colours and outfit. Up in the city one of the twelve Wakers goes out for you.</p>
  </div>`;
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  // Little pictures of what one can pick, always on the Stray as it looks right now. They are painted a few per frame.
  let queue: (() => void)[] = [], listed = "";
  const shoot = (c: HTMLCanvasElement, look: Appearance, [x, y, w, h]: readonly number[], v: View, scale: number) => () => {
    const src = paintWalker(look, v, "idle", 0).canvas(); c.width = w; c.height = h; c.style.width = `${w * scale}px`; c.style.height = `${h * scale}px`; pen(c).drawImage(src, -x, -y);
  };
  const pics = (sel: string) => [...root.querySelectorAll<HTMLCanvasElement>(sel)];
  let ready = false; // the ready-made ones are painted when somebody opens their rail
  /** A dyed crop in the colour of the fur would be the natural one again: it starts with a colour one can see. */
  const dyed = () => { if (a.colors.hair === a.colors.fur) a.colors.hair = a.colors.fur === "#ff4fd8" ? "#4a8af0" : "#ff4fd8"; };
  const worn = (s: AnySlot) => { const l = layerOptions(s), i = Math.max(0, l.findIndex((o) => o.id === a.layers[s])); return { l, i, cur: l[i] }; };
  const wear = (s: AnySlot, id: string): Appearance => ({ ...a, layers: { ...a.layers, [s]: id, ...(["eyes", "brows", "mouth", "hair"].includes(s) ? { face: "none", headwear: "none" } : s === "neck" ? { held: "none" } : s === "top" ? { held: "none", neck: "none", back: "none", stance: "easy" } : s === "back" ? { neck: "none", hair: "none" } : s === "hands" ? { held: "none", stance: "easy" } : {}) } });
  const render = () => {
    a = structuredClone(a); seen = hatless(); // a new object for each look: the finished pictures are kept per object
    $("cr-hat").hidden = seen === a; ($("cr-undo") as HTMLButtonElement).disabled = JSON.stringify([a.archetype, a.colors, a.layers]) === JSON.stringify([before.archetype, before.colors, before.layers]);
    const shown = rail.id === "stray"; $("cr-arch").hidden = !shown; $("cr-presets").hidden = rail.id !== "ready";
    root.querySelectorAll<HTMLButtonElement>("[data-arch]").forEach((b) => b.setAttribute("aria-pressed", String(a.archetype === b.dataset.arch)));
    root.querySelectorAll<HTMLButtonElement>("[data-rail]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.rail === rail.id)));
    $("cr-slots").innerHTML = rail.slots.map((s) => {
      const { l, i, cur } = worn(s);
      return `<div class="cr-slot${s === slot ? " on" : ""}"><button data-step="${s}:-1" aria-label="Previous ${SLOT_LABEL[s]}">◀</button><button class="cr-pick" data-pick="${s}"><span>${SLOT_LABEL[s]}<small>${i + 1}/${l.length}</small></span><em>${cur.name}</em></button><button data-step="${s}:1" aria-label="Next ${SLOT_LABEL[s]}">▶</button>${cur.id !== "none" && s !== "hair" && s !== "brows" && l.some((o) => o.id === "none") ? `<button class="cr-off" data-off="${s}" aria-label="Take off: ${SLOT_LABEL[s]}" title="Take it off">✕</button>` : ""}</div>`;
    }).join("");
    const { l } = worn(slot), box = $("cr-opts"); box.hidden = !rail.slots.length;
    if (listed !== slot) { listed = slot; box.innerHTML = l.map((o, i) => `<button data-opt="${slot}:${o.id}" title="${esc(o.name)}" aria-label="${SLOT_LABEL[slot]}: ${esc(o.name)}">${thumb(i, "cr-opt")}</button>`).join(""); box.scrollTop = 0; }
    root.querySelectorAll<HTMLButtonElement>("[data-opt]").forEach((b) => { const on = b.dataset.opt === `${slot}:${worn(slot).cur.id}`; b.setAttribute("aria-pressed", String(on)); if (on && (b.offsetTop < box.scrollTop || b.offsetTop + b.offsetHeight > box.scrollTop + box.clientHeight)) box.scrollTop = b.offsetTop - 8; });
    $("cr-colors").innerHTML = tints(rail.id, slot, rail.colors, a.archetype).map((k) => { const now = k === "skin" ? skinOf(a) : k === "hair" && a.layers.hair === "none" ? a.colors.fur : a.colors[k], list = swatches(k); return `<div class="cr-color"><span>${COLOR_LABEL[k]}</span><div>${(list.includes(now) ? list : [now, ...list]).map((c) => `<button class="sw" data-color="${k}:${c}" style="--c:${c}" aria-label="${COLOR_LABEL[k]} ${c}" aria-pressed="${now === c}"></button>`).join("")}</div></div>`; }).join("");
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    root.querySelectorAll<HTMLButtonElement>("[data-anim]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.anim === anim)));
    const [x, y, w, h, v, k] = LENS[slot];
    if (rail.id === "ready") { queue = ready ? [] : pics(".cr-pre").map((c, i) => shoot(c, PRESETS[i].a, FULL, "front", 2)); ready = true; return; }
    queue = [...pics(".cr-opt").map((c, i) => shoot(c, wear(slot, l[i].id), [x, y, w, h], v, k)), ...(shown ? pics(".cr-kind").map((c, i) => shoot(c, { ...a, archetype: ARCHETYPES[i].id, layers: { ...a.layers, headwear: "none", held: "none", neck: "none", hair: "none" } }, KIND, "front", 2)) : [])];
  };
  const play = (n: WAnim) => { anim = n; since = t; };
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    const about = b.dataset.pick ?? (b.dataset.opt ?? b.dataset.step ?? "").split(":")[0]; if (about || b.dataset.rail || b.dataset.off) bare = about === "hair"; else if (b.dataset.color) bare = b.dataset.color.startsWith("hair:");
    if (b.dataset.view) view = b.dataset.view as View;
    else if (b.dataset.rot) view = VIEWS[(VIEWS.indexOf(view) + Number(b.dataset.rot) + VIEWS.length) % VIEWS.length];
    else if (b.dataset.anim) play(b.dataset.anim as WAnim);
    else if (b.dataset.rail) { rail = RAILS.find((r) => r.id === b.dataset.rail)!; slot = rail.slots[0] ?? slot; }
    else if (b.dataset.arch) a.archetype = b.dataset.arch as Appearance["archetype"];
    else if (b.dataset.pick) slot = b.dataset.pick as AnySlot;
    else if (b.dataset.opt) { const [s, id] = b.dataset.opt.split(":"); a.layers[s as AnySlot] = id; if (id === "crop") dyed(); }
    else if (b.dataset.step) {
      const [s, dir] = b.dataset.step.split(":") as [AnySlot, string], { l, i } = worn(s);
      a.layers[s] = l[(i + Number(dir) + l.length) % l.length].id; slot = s; if (s === "hair" && a.layers.hair === "crop") dyed();
    } else if (b.dataset.off) { slot = b.dataset.off as AnySlot; a.layers[slot] = "none"; }
    else if (b.dataset.color) { const [k, c] = b.dataset.color.split(":"); a.colors[k as Paint] = c; if (k === "hair" && a.layers.hair === "none") a.layers.hair = "crop"; } // the natural crop is as brown as the fur: whoever picks a colour wants to see it
    else if (b.dataset.preset) a = structuredClone(PRESETS[Number(b.dataset.preset)].a);
    else if (b.id === "cr-random") { a = randomAppearance(); bare = false; }
    else if (b.id === "cr-undo") { a = structuredClone(before); bare = false; }
    else if (b.id === "cr-save") { stop(); opts.onSave($<HTMLInputElement>("cr-name").value, a); return; }
    else if (b.id === "cr-cancel") { stop(); opts.onClose(); return; }
    else return;
    if (slot === "back" && (b.dataset.pick || b.dataset.opt || b.dataset.step || b.dataset.rail)) view = "back"; else if (view === "back" && (b.dataset.pick || b.dataset.rail)) view = "front";
    render();
  };
  const canvas = $<HTMLCanvasElement>("cr-canvas"), out = canvas.getContext("2d")!;
  const stage = document.createElement("canvas"); stage.width = SW; stage.height = SH;
  const g = stage.getContext("2d")!;
  const frame = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    t += dt;
    last = now;
    const u = t - since, w = WANIMS[anim], rests = anim === "idle" && u % 9 > 7.7, play = rests ? "gesture" : anim; // now and then a hand through the hair
    drawStage(g, figureNow(seen, view, play, Math.floor((rests ? (u % 9) - 7.7 : u) * (rests ? WANIMS.gesture.fps : w.fps))), t, drops, dt);
    out.imageSmoothingEnabled = false;
    out.drawImage(stage, CX, CY, CW, CH, 0, 0, CW, CH);
    for (const t0 = performance.now(); queue.length && performance.now() - t0 < 5; ) queue.shift()!();
    raf = requestAnimationFrame(frame);
  };
  const stop = () => cancelAnimationFrame(raf);
  render();
  raf = requestAnimationFrame(frame);
  return stop;
}
