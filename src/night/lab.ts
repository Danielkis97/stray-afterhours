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
