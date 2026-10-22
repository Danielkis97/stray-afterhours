import {
  ARCHETYPES, AV_FRAMES, AV_H, AV_W, DEFAULT_APPEARANCE, PALETTES, PRESETS, SLOT_LABEL, SLOT_ORDER, layerOptions, avatarAtlas, randomAppearance,
  type Appearance, type AvAnim, type ColorKey, type SlotKey, type View,
} from "../gfx/avatar";

const COLOR_LABEL: Record<ColorKey, string> = { fur: "Fur / skin", top: "Top", pants: "Pants", shoes: "Shoes", accent: "Accent", hair: "Hair", eyes: "Eyes" };
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

// Character creator inside the shared overlay element. Calls onSave with the final look.
export function openCreator(root: HTMLElement, opts: { name: string; appearance?: Appearance; first: boolean; onSave: (name: string, a: Appearance) => void; onClose: () => void }) {
  let a: Appearance = structuredClone(opts.appearance ?? DEFAULT_APPEARANCE);
  let view: View = "front", anim: AvAnim = "idle", t = 0, raf = 0, last = performance.now();
  root.innerHTML = `<div class="creator">
    <div class="eyebrow">${opts.first ? "WELCOME TO THE UNDERCITY · CREATE YOUR STRAY" : "MIRROR · EDIT YOUR STRAY"}</div>
    <h2>${opts.first ? "Who are you tonight?" : "New look."}</h2>
    <div class="creator-grid">
      <section class="creator-preview frame">
        <canvas id="cr-canvas" width="${AV_W * 6}" height="${AV_H * 6}" aria-label="Character preview"></canvas>
        <div class="cr-row" role="group" aria-label="View"><button data-view="front">Front</button><button data-view="side">Side</button><button data-view="back">Back</button></div>
        <div class="cr-row" role="group" aria-label="Animation"><button data-anim="idle">Idle</button><button data-anim="run">Walk</button><button data-anim="cast">Act</button></div>
        <button class="btn teal" id="cr-random">🎲 Randomize</button>
        <div class="cr-presets"><span>Presets</span>${PRESETS.map((p, i) => `<button data-preset="${i}">${esc(p.name)}</button>`).join("")}</div>
      </section>
      <section class="creator-controls">
        <label class="cr-name">Name <input id="cr-name" maxlength="18" value="${esc(opts.name)}" autocomplete="off"/></label>
        <div class="cr-block"><b>Body</b><div class="cr-row" id="cr-arch"></div></div>
        <div class="cr-block"><b>Look</b><div id="cr-slots" class="cr-slots"></div></div>
        <div class="cr-block"><b>Colours</b><div id="cr-colors" class="cr-colors"></div></div>
      </section>
    </div>
    <div class="modal-actions"><button class="btn primary" id="cr-save">${opts.first ? "Enter the Undercity →" : "Save look"}</button>${opts.first ? "" : `<button class="btn" id="cr-cancel">Cancel</button>`}</div>
    <p class="fine">Your look is yours: any body, colours and outfit. In Night Shift your class adds its own silhouette, weapon and effects on top. Saved on this device only.</p>
  </div>`;
  const $ = <T extends HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const render = () => {
    $("cr-arch").innerHTML = ARCHETYPES.map((x) => `<button data-arch="${x.id}" aria-pressed="${a.archetype === x.id}">${x.name}</button>`).join("");
    $("cr-slots").innerHTML = SLOT_ORDER.map((s) => {
      const opts = layerOptions(s), cur = opts.find((o) => o.id === a.layers[s]) ?? opts[0];
      return `<div class="cr-slot"><span>${SLOT_LABEL[s]}</span><button data-step="${s}:-1" aria-label="Previous ${SLOT_LABEL[s]}">◀</button><em>${cur.name}</em><button data-step="${s}:1" aria-label="Next ${SLOT_LABEL[s]}">▶</button></div>`;
    }).join("");
    $("cr-colors").innerHTML = (Object.keys(PALETTES) as ColorKey[]).map((k) => `<div class="cr-color"><span>${COLOR_LABEL[k]}</span><div>${PALETTES[k].map((c) => `<button class="sw" data-color="${k}:${c}" style="--c:${c}" aria-label="${COLOR_LABEL[k]} ${c}" aria-pressed="${a.colors[k] === c}"></button>`).join("")}</div></div>`).join("");
    root.querySelectorAll<HTMLButtonElement>("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
    root.querySelectorAll<HTMLButtonElement>("[data-anim]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.anim === anim)));
  };
  root.onclick = (e) => {
    const b = (e.target as HTMLElement).closest("button");
    if (!b) return;
    if (b.dataset.view) view = b.dataset.view as View;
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
  const canvas = $<HTMLCanvasElement>("cr-canvas"), g = canvas.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  const frame = (now: number) => {
    t += Math.max(0, now - last) / 1000;
    last = now;
    const frames = avatarAtlas(a)[view][anim];
    const fps = anim === "run" ? 10 : anim === "cast" ? 6 : 4;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.fillStyle = "#0008";
    g.beginPath(); g.ellipse(canvas.width / 2, (AV_H - 3) * 6, 50, 12, 0, 0, Math.PI * 2); g.fill();
    g.drawImage(frames[Math.floor(t * fps) % AV_FRAMES[anim]], 0, 0, canvas.width, canvas.height);
    raf = requestAnimationFrame(frame);
  };
  const stop = () => cancelAnimationFrame(raf);
  render();
  raf = requestAnimationFrame(frame);
  return stop;
}
