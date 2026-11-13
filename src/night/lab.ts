// Development sprite sheet: every animation frame at large scale.
import { ANIM_FRAMES, paintStray, type Anim } from "./gfx/strays";
import type { Species } from "../model";
import { foeSprite } from "./gfx/enemies";
import { bossRig } from "./gfx/bossrig";
import { PRESETS, VIEWS, paintAvatar, randomAppearance, type AvAnim } from "./gfx/avatar";
import { ENEMIES, type EnemyKind } from "./data/content";

const root = document.getElementById("lab")!;
const params = new URLSearchParams(location.search);
const scale = Number(params.get("scale") ?? 5);
const what = params.get("what") ?? "strays";

function show(c: HTMLCanvasElement, s = scale) {
  const big = document.createElement("canvas");
  big.width = c.width * s;
  big.height = c.height * s;
  const g = big.getContext("2d")!;
  g.imageSmoothingEnabled = false;
  g.drawImage(c, 0, 0, big.width, big.height);
  return big;
}

if (what === "avatars") {
  for (const pr of [...PRESETS, { name: "random", a: randomAppearance() }, { name: "random", a: randomAppearance() }]) {
    const row = document.createElement("div");
    row.className = "row";
    const label = document.createElement("span");
    label.textContent = pr.name;
    label.style.width = "90px";
    row.appendChild(label);
    for (const v of VIEWS) for (const an of ["idle", "run"] as AvAnim[]) for (let f = 0; f < (an === "run" ? 3 : 1); f++) row.appendChild(show(paintAvatar(pr.a, v, an, f * 2).canvas()));
    root.appendChild(row);
  }
}
if (what === "enemies") {
  const kinds = Object.keys(ENEMIES) as EnemyKind[];
  for (const k of kinds) {
    const row = document.createElement("div");
    row.className = "row";
    const s = foeSprite(k);
    for (const f of s.frames) row.appendChild(show(f));
    row.appendChild(show(s.tell));
    row.appendChild(show(s.flash));
    row.appendChild(show(foeSprite(k, true).frames[0]));
    root.appendChild(row);
  }
}
if (what === "strays") {
  const species: Species[] = ["cat", "bear", "bunny", "devil", "frog", "robot"];
  for (const sp of species) {
    const row = document.createElement("div");
    row.className = "row";
    for (const anim of Object.keys(ANIM_FRAMES) as Anim[])
      for (let f = 0; f < ANIM_FRAMES[anim]; f++) row.appendChild(show(paintStray(sp, anim, f).canvas()));
    root.appendChild(row);
  }
}
// Posed bosses (gfx/bossrig): every animation playing at its own speed, both phases. lab.html?what=boss&scale=3
if (what === "boss") {

  const kind = params.get("kind") ?? "dogcatcher", s = Number(params.get("scale") ?? 3);
  const cells: { rig: NonNullable<ReturnType<typeof bossRig>>; a: string; g: CanvasRenderingContext2D }[] = [];
  for (const v of [0, 1]) {
    const rig = bossRig(kind, v);
    if (!rig) break;
    const row = document.createElement("div");
    row.className = "row";
    for (const a of rig.anims) {
      if (v === 0 && (a === "shift" || a.endsWith("3") || a.endsWith("4"))) continue;
      const box = document.createElement("div"), cv = document.createElement("canvas");
      cv.width = 170 * s; cv.height = rig.h * s;
      const g = cv.getContext("2d")!;
      g.imageSmoothingEnabled = false;
      box.append(`${a}${v ? " (phase 2)" : ""}`, cv);
      row.appendChild(box);
      cells.push({ rig, a, g });
    }
    root.appendChild(row);
  }
  const t0 = performance.now();
  const tick = () => {
    const t = (performance.now() - t0) / 1000;
    for (const c of cells) {
      // windups and releases repeat every 1.6 s so the whole move can be watched
      const k = c.rig.at(c.a, c.a === "idle" || c.a === "walk" || c.a.startsWith("go") ? t : t % 1.6).k;
      c.g.fillStyle = "#3a3f58"; c.g.fillRect(0, 0, c.g.canvas.width, c.g.canvas.height);
      c.g.drawImage(c.rig.frame(c.a, k), 22, 0, 170, c.rig.h, 0, 0, 170 * s, c.rig.h * s);
    }
    requestAnimationFrame(tick);
  };
  tick();
}

// The playable Strays on the new skeleton: lab.html?what=hero&kind=cat&scale=4[&anim=run,attack]
if (what === "hero") {
  const { HEROES, HERO_FRAMES, HERO_FPS, heroPix, heroPose, heroRunAttack } = await import("./gfx/heroes");
  const { paintHero } = await import("./gfx/hero");
  const kinds = (params.get("kind") ?? Object.keys(HEROES).join(",")).split(","), s = Number(params.get("scale") ?? 4);
  const only = params.get("anim")?.split(",");
  type A = keyof typeof HERO_FRAMES;
  const live: { g: CanvasRenderingContext2D; f: HTMLCanvasElement[]; fps: number }[] = [];
  const cell = (cv: HTMLCanvasElement, label = "") => {
    const box = document.createElement("div"), o = document.createElement("canvas");
    o.width = 56 * s; o.height = 58 * s; o.style.background = "#3a3f58";
    const g = o.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(cv, 4, 4, 56, 58, 0, 0, 56 * s, 58 * s);
    box.append(label, o); return { box, g };
  };
  for (const kind of kinds) {
    for (const a of Object.keys(HERO_FRAMES) as A[]) {
      if (only && !only.includes(a)) continue;
      const row = document.createElement("div"); row.className = "row";
      const frames = Array.from({ length: HERO_FRAMES[a] }, (_, i) => heroPix(kind, a, i).canvas());
      const first = cell(frames[0], `${kind} ${a}`); row.appendChild(first.box); live.push({ g: first.g, f: frames, fps: HERO_FPS[a] });
      if (!params.has("live")) frames.forEach((f, i) => row.appendChild(cell(f, String(i)).box));
      root.appendChild(row);
    }
    if (!only || only.includes("runatk")) {
      const row = document.createElement("div"); row.className = "row";
      const f = Array.from({ length: 8 }, (_, i) => paintHero(HEROES[kind], heroRunAttack(HEROES[kind], i, i)).canvas());
      void heroPose;
      const first = cell(f[0], `${kind} run+attack`); row.appendChild(first.box); live.push({ g: first.g, f, fps: 13 });
      if (!params.has("live")) f.forEach((x, i) => row.appendChild(cell(x, String(i)).box));
      root.appendChild(row);
    }
  }
  const t0 = performance.now();
  setInterval(() => {
    const t = (performance.now() - t0) / 1000;
    for (const c of live) { const k = Math.floor(t * c.fps) % (c.f.length + (c.f.length > 8 ? 6 : 0)); c.g.fillStyle = "#3a3f58"; c.g.fillRect(0, 0, 56 * s, 58 * s); c.g.drawImage(c.f[Math.min(c.f.length - 1, k)], 4, 4, 56, 58, 0, 0, 56 * s, 58 * s); }
  }, 30);
}
