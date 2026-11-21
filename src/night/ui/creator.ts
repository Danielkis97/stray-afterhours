import {
  ARCHETYPES, AV_FRAMES, AV_H, AV_W, DEFAULT_APPEARANCE, PALETTES, PRESETS, SLOT_LABEL, SLOT_ORDER, layerOptions, avatarAtlas, randomAppearance,
  type Appearance, type AvAnim, type ColorKey, type SlotKey, type View,
} from "../gfx/avatar";
import { Pix } from "../gfx/pixel";
import { text, textWidth } from "../gfx/font";

const COLOR_LABEL: Record<ColorKey, string> = { fur: "Fur / skin", top: "Top", pants: "Pants", shoes: "Shoes", accent: "Accent", hair: "Hair", eyes: "Eyes" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const VIEWS: View[] = ["front", "side", "back"];

// The stage (owner 21.11.: "der Bildschirm ist kack"): the Stray stands in a spotlight in a rainy back alley, a
// neon STRAY sign buzzing on the brick wall behind, its reflection shivering in the puddle at its feet. Painted at
// a low resolution and scaled up with hard pixels, like the game.
const SW = 104, SH = 116, FEET = 94;
// The part of the stage on show: cropped close so the Stray reads big.
const CX = 10, CY = 14, CW = 84, CH = 94;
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
  p.rect(28, 15, 48, 15, "#120e1a"); p.rect(29, 16, 46, 13, "#1c1626");
  return (wall = p.canvas());
}
let sign: HTMLCanvasElement | null = null;
function neonSign() {
  if (sign) return sign;
  const w = textWidth("STRAY", 2) + 4, p = new Pix(w, 14);
  text(p, "STRAY", 2, 2, "#ff7ae0", 2);
  return (sign = p.canvas());
}
type Drop = { x: number; y: number; v: number };
function drawStage(g: CanvasRenderingContext2D, img: HTMLCanvasElement, t: number, drops: Drop[], dt: number) {
  g.imageSmoothingEnabled = false;
  g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
  g.drawImage(paintWall(), 0, 0);
  // Neon sign: buzzing, with a stutter every few seconds.
  const flick = Math.sin(t * 2.1) > 0.97 || (Math.sin(t * 13) > 0.6 && Math.sin(t * 0.7) > 0.9) ? 0.25 : 1;
  g.globalCompositeOperation = "lighter";
  const glow = g.createRadialGradient(52, 22, 2, 52, 22, 46); glow.addColorStop(0, `rgba(255,80,210,${0.55 * flick})`); glow.addColorStop(1, "rgba(255,80,210,0)");
  g.fillStyle = glow; g.fillRect(0, 0, SW, 70);
  g.globalAlpha = flick; g.drawImage(neonSign(), 52 - neonSign().width / 2, 16); g.globalAlpha = 1;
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
  for (let j = 0; j < 18; j++) { const sx = Math.round(Math.sin(t * 3 + j * 0.9) * (j > 4 ? 1 : 0)); g.drawImage(img, 0, AV_H - 1 - j * 2, AV_W, 2, 52 - AV_W / 2 + sx, FEET + j, AV_W, 1); }
  g.globalAlpha = 0.5; g.fillStyle = "#ff7ae0"; g.fillRect(48 + Math.round(Math.sin(t * 2) * 2), FEET + 13, 8, 1);
  g.restore();
  // The Stray, with a soft contact shadow.
  g.globalAlpha = 0.55; g.fillStyle = "#05060c"; g.beginPath(); g.ellipse(52, FEET - 1, 12, 3, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
  g.drawImage(img, 52 - AV_W / 2, FEET - AV_H + 3);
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
  let view: View = "front", anim: AvAnim = "idle", t = 0, raf = 0, last = performance.now();
  const drops: Drop[] = [];
  root.innerHTML = `<div class="creator">
    <header class="cr-head">
      <div class="eyebrow">${opts.first ? "WELCOME TO THE UNDERCITY · CREATE YOUR STRAY" : "MIRROR · EDIT YOUR STRAY"}</div>
      <h2>${opts.first ? "Who are you tonight?" : "New look."}</h2>
    </header>
    <div class="creator-grid">
      <section class="creator-preview frame">
        <canvas id="cr-canvas" width="${CW}" height="${CH}" aria-label="Character preview"></canvas>
        <div class="cr-turn">
          <button class="cr-rot" data-rot="-1" aria-label="Turn left">◀</button>
          <div class="cr-seg" role="group" aria-label="View"><button data-view="front">Front</button><button data-view="side">Side</button><button data-view="back">Back</button></div>
          <button class="cr-rot" data-rot="1" aria-label="Turn right">▶</button>
        </div>
        <div class="cr-seg" role="group" aria-label="Animation"><button data-anim="idle">Idle</button><button data-anim="run">Walk</button><button data-anim="cast">Act</button></div>
        <button class="btn teal cr-random" id="cr-random">🎲 Randomize</button>
        <div class="cr-presets"><span>PRESETS</span><div>${PRESETS.map((p, i) => `<button data-preset="${i}" title="${esc(p.name)}"><canvas width="${AV_W}" height="${AV_H}" data-thumb="${i}"></canvas><i>${esc(p.name)}</i></button>`).join("")}</div></div>
      </section>
      <section class="creator-controls frame">
        <label class="cr-name"><span>STREET NAME</span><input id="cr-name" maxlength="18" value="${esc(opts.name)}" autocomplete="off" placeholder="Type a name…"/></label>
        <div class="cr-block"><b>BODY</b><div class="cr-arch" id="cr-arch"></div></div>
        <div class="cr-block"><b>OUTFIT</b><div id="cr-slots" class="cr-slots"></div></div>
        <div class="cr-block"><b>COLOURS</b><div id="cr-colors" class="cr-colors"></div></div>
      </section>
    </div>
    <div class="modal-actions"><button class="btn primary cr-go" id="cr-save">${opts.first ? "Enter the Undercity →" : "Save look"}</button>${opts.first ? "" : `<button class="btn" id="cr-cancel">Cancel</button>`}</div>
    <p class="fine">Your look is yours: any body, colours and outfit. In Night Shift your class adds its own silhouette, weapon and effects on top. Saved on this device only.</p>
  </div>`;
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  // Preset buttons carry a little portrait of the look they apply.
  root.querySelectorAll<HTMLCanvasElement>("canvas[data-thumb]").forEach((c) => { const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(avatarAtlas(PRESETS[Number(c.dataset.thumb)].a).front.idle[0], 0, 0); });
  const render = () => {
    $("cr-arch").innerHTML = ARCHETYPES.map((x) => `<button data-arch="${x.id}" aria-pressed="${a.archetype === x.id}">${x.name}</button>`).join("");
    $("cr-slots").innerHTML = SLOT_ORDER.map((s) => {
      const opts = layerOptions(s), i = Math.max(0, opts.findIndex((o) => o.id === a.layers[s])), cur = opts[i];
      return `<div class="cr-slot"><span>${SLOT_LABEL[s]}</span><button data-step="${s}:-1" aria-label="Previous ${SLOT_LABEL[s]}">◀</button><em>${cur.name}<small>${i + 1}/${opts.length}</small></em><button data-step="${s}:1" aria-label="Next ${SLOT_LABEL[s]}">▶</button></div>`;
    }).join("");
    $("cr-colors").innerHTML = (Object.keys(PALETTES) as ColorKey[]).map((k) => `<div class="cr-color"><span>${COLOR_LABEL[k]}</span><div>${PALETTES[k].map((c) => `<button class="sw" data-color="${k}:${c}" style="--c:${c}" aria-label="${COLOR_LABEL[k]} ${c}" aria-pressed="${a.colors[k] === c}"></button>`).join("")}</div></div>`).join("");
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    root.querySelectorAll<HTMLButtonElement>("[data-anim]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.anim === anim)));
  };
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    if (b.dataset.view) view = b.dataset.view as View;
    else if (b.dataset.rot) view = VIEWS[(VIEWS.indexOf(view) + Number(b.dataset.rot) + VIEWS.length) % VIEWS.length];
    else if (b.dataset.anim) anim = b.dataset.anim as AvAnim;
    else if (b.dataset.arch) a.archetype = b.dataset.arch as Appearance["archetype"];
    else if (b.dataset.step) {
      const [slot, dir] = b.dataset.step.split(":") as [SlotKey, string];
      const list = layerOptions(slot), i = list.findIndex((o) => o.id === a.layers[slot]);
      a.layers[slot] = list[(i + Number(dir) + list.length) % list.length].id;
    } else if (b.dataset.color) { const [k, c] = b.dataset.color.split(":"); a.colors[k as ColorKey] = c; }
    else if (b.dataset.preset) a = structuredClone(PRESETS[Number(b.dataset.preset)].a);
    else if (b.id === "cr-random") a = randomAppearance();
    else if (b.id === "cr-save") { stop(); opts.onSave($<HTMLInputElement>("cr-name").value, a); return; }
    else if (b.id === "cr-cancel") { stop(); opts.onClose(); return; }
    else return;
    render();
  };
  const canvas = $<HTMLCanvasElement>("cr-canvas"), out = canvas.getContext("2d")!;
  const stage = document.createElement("canvas"); stage.width = SW; stage.height = SH;
  const g = stage.getContext("2d")!;
  const frame = (now: number) => {
    const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
    t += dt;
    last = now;
    const frames = avatarAtlas(a)[view][anim];
    const fps = anim === "run" ? 10 : anim === "cast" ? 6 : 4;
    drawStage(g, frames[Math.floor(t * fps) % AV_FRAMES[anim]], t, drops, dt);
    out.imageSmoothingEnabled = false;
    out.drawImage(stage, CX, CY, CW, CH, 0, 0, CW, CH);
    raf = requestAnimationFrame(frame);
  };
  const stop = () => cancelAnimationFrame(raf);
  render();
  raf = requestAnimationFrame(frame);
  return stop;
}
