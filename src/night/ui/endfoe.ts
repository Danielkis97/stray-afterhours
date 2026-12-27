// The last page: whoever caught you stands on the other side of the slip, as large as you are, and looks at what is left of you.
import { foeSprite } from "../gfx/enemies";
import type { EnemyKind } from "../data/content";

type Pic = CanvasImageSource & { width: number; height: number };
const SHOW = 700, STEP = 150;

/** What of the pictures is really painted: the sprites keep room round them for their blows. */
function boundsOf(list: Pic[]) {
  const w = Math.max(...list.map((p) => p.width)), h = Math.max(...list.map((p) => p.height)), t = document.createElement("canvas"); t.width = w; t.height = h;
  const c = t.getContext("2d", { willReadFrequently: true })!; for (const p of list) c.drawImage(p, 0, 0); const d = c.getImageData(0, 0, w, h).data; let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 60) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { x: x0, y: y0, w: Math.max(1, x1 - x0 + 1), h: Math.max(1, y1 - y0 + 1) };
}

/** `who`: a kind of enemy, or the address of a picture (a rival). `calm`: they stand still and are there at once. */
export function endFoe(box: HTMLElement, who: { kind: EnemyKind } | { url: string }, phase: number, calm: boolean) {
  const cv = document.createElement("canvas"); cv.className = "end-foe"; cv.setAttribute("aria-hidden", "true"); cv.hidden = true; box.append(cv);
  const begin = (frames: Pic[]) => {
    const b = boundsOf(frames), c = cv.getContext("2d")!, from = performance.now(), G = b.h + 2; let at = ""; cv.width = b.w + 8; cv.height = G + 16;
    const draw = (t: number) => {
      if (!cv.isConnected) return; if (!calm) requestAnimationFrame(draw);
      const gone = calm ? SHOW * 3 : t - from, i = calm ? 0 : Math.floor(gone / STEP) % frames.length, dark = Math.max(0, Math.min(4, 4 - Math.floor((gone - SHOW) / 90))), ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 1;
      const side = (innerWidth - 580 * ui) / 2, own = Math.min(Math.floor((side - 8) / 72), Math.floor((innerHeight * 0.46) / 72)), k = Math.min(own, Math.floor((side - 12) / cv.width), Math.floor((innerHeight * 0.62) / b.h));
      const key = `${i} ${dark} ${k} ${innerWidth} ${innerHeight}`; if (key === at) return; at = key; cv.hidden = own < 2 || k < 1 || gone < SHOW; if (cv.hidden) return;
      Object.assign(cv.style, { width: `${cv.width * k}px`, height: `${cv.height * k}px`, left: `${Math.round(innerWidth - side / 2 - (cv.width * k) / 2)}px`, top: `${Math.round(innerHeight * 0.9 - G * k)}px` });
      const put = () => c.drawImage(frames[i], b.x, b.y, b.w, b.h, 0, 0, b.w, b.h), w = Math.round(b.w * 0.7), x0 = (cv.width - w) >> 1; c.clearRect(0, 0, cv.width, cv.height);
      c.save(); c.globalAlpha = 0.2; c.translate(4 + b.w, 2 * G - 2); c.scale(-1, -1); put(); c.restore(); // on the wet stones
      c.fillStyle = "#04030a"; c.globalAlpha = 0.35; c.fillRect(x0, G - 3, w, 4); c.fillRect(x0 + 3, G - 4, w - 6, 6); c.globalAlpha = 1;
      c.save(); c.translate(4 + b.w, 0); c.scale(-1, 1); put(); c.restore(); // towards the one on the ground
      if (dark) { c.globalCompositeOperation = "source-atop"; c.globalAlpha = dark / 4; c.fillStyle = "#07050f"; c.fillRect(0, 0, cv.width, G); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; }
    };
    requestAnimationFrame(draw); if (calm) { const again = () => { if (cv.isConnected) draw(0); else removeEventListener("resize", again); }; addEventListener("resize", again); }
  };
  if ("kind" in who) begin(foeSprite(who.kind, false, phase).frames); else { const img = new Image(); img.onload = () => begin([img]); img.src = who.url; }
}
