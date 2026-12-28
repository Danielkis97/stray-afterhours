// The Toll Collector's barrier (game/newfoes): a box with a lamp, a fork at the far end, and between them a red and white
// arm that comes down, stands across the way and swings up again when somebody has paid or its time is over.
import { BAR, type Bar } from "../game/newfoes";
type Ctx = CanvasRenderingContext2D;
type List = (y: number, draw: () => void) => void;
type Num = (v: number) => number;
const INK = "#14101c", HIGH = 13, PARTS = 5, L = BAR.long;
/** How far the arm is up: 0 level, 1 upright. */
export const armUp = (b: Bar) => { const k = Math.max(1 - b.down, Math.min(1, b.paid / 0.22), 1 - Math.min(1, b.t / 0.35)); return k * k * (3 - 2 * k); };
const at = (b: Bar, d: number, up: number) => { const a = up * 1.35, g = d * Math.cos(a) - L / 2; return { gx: b.x + b.dx * g, gy: b.y + b.dy * g, z: HIGH + d * Math.sin(a) }; };

export function drawBars(list: List, c: Ctx, X: Num, Y: Num, bars: readonly Bar[], t: number, on: (x: number, y: number, m: number) => boolean) {
  for (const b of bars) {
    if (!on(b.x, b.y, L)) continue;
    const up = armUp(b), steep = Math.abs(b.dy) > Math.abs(b.dx), late = b.t < 1.6 && !b.paid, lit = b.paid ? "#7af08a" : Math.floor(t * (late ? 9 : 3)) & 1 ? "#ffd0c0" : "#ff4a3a";
    const ax = b.x - (b.dx * L) / 2, ay = b.y - (b.dy * L) / 2, fx = b.x + (b.dx * L) / 2, fy = b.y + (b.dy * L) / 2;
    // the line on the ground says exactly where it stands
    list(Math.min(ay, fy) - 40, () => { c.fillStyle = "#0b0c1688"; for (let d = 0; d < L; d++) c.fillRect(X(ax + b.dx * d) - (steep ? 1 : 0), Y(ay + b.dy * d) - (steep ? 0 : 1), steep ? 3 : 1, steep ? 1 : 2); });
    list(fy, () => { const x = X(fx), y = Y(fy); c.fillStyle = INK; c.fillRect(x - 2, y - HIGH - 1, 5, HIGH + 2); c.fillStyle = "#7c88a8"; c.fillRect(x - 1, y - HIGH + 3, 3, HIGH - 3); c.fillStyle = "#c4d0e6"; c.fillRect(x - 1, y - HIGH, 1, HIGH); c.fillRect(x + 1, y - HIGH, 1, 3); });
    for (let p = 0; p < PARTS; p++) {
      const d0 = Math.round((p / PARTS) * L), d1 = Math.round(((p + 1) / PARTS) * L), m = at(b, (d0 + d1) / 2, up);
      list(m.gy + 1, () => {
        for (let pass = 0; pass < 2; pass++) for (let d = d0; d < d1; d++) {
          const q = at(b, d, up), x = X(q.gx), y = Y(q.gy) - Math.round(q.z), flat = !steep && up < 0.5;
          if (!pass) { c.fillStyle = INK; if (flat) c.fillRect(x, y - 2, 1, 6); else c.fillRect(x - 2, y - 1, 6, 3); if (d === L - 1) c.fillRect(x - 1, y - 2, 3, 6); }
          else { const red = Math.floor(d / 10) % 2 === 0; c.fillStyle = red ? "#e8303a" : "#fff6ea"; if (flat) c.fillRect(x, y - 1, 1, 4); else c.fillRect(x - 1, y, 4, 1); c.fillStyle = red ? "#a01a30" : "#c4b8c8"; if (flat) c.fillRect(x, y + 2, 1, 1); else c.fillRect(x + 2, y, 1, 1); }
        }
        if (p !== 2) return;
        // no entry: a round sign hangs from the middle
        const q = at(b, L / 2, up), x = X(q.gx), y = Y(q.gy) - Math.round(q.z) + 1; const disc = (r: number, col: string) => { c.fillStyle = col; for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt((r + 0.4) ** 2 - j * j)); c.fillRect(x - w, y + j, w * 2 + 1, 1); } };
        disc(6, INK); disc(5, "#fff6ea"); disc(4, b.paid ? "#3aa85a" : "#e8303a"); c.fillStyle = "#fff6ea"; if (b.paid) c.fillRect(x, y - 2, 1, 5); else c.fillRect(x - 2, y - 1, 5, 2);
      });
    }
    list(ay + 2, () => {
      const x = X(ax), y = Y(ay); c.fillStyle = INK; c.fillRect(x - 5, y - 18, 11, 20); c.fillStyle = "#2f6a8c"; c.fillRect(x - 4, y - 17, 9, 18); c.fillStyle = "#4a94b8"; c.fillRect(x - 4, y - 17, 2, 18); c.fillStyle = "#1c3a58"; c.fillRect(x + 3, y - 17, 2, 18);
      c.fillStyle = "#ffce4a"; c.fillRect(x - 2, y - 8, 5, 1); c.fillStyle = INK; c.fillRect(x - 1, y - 5, 3, 1); // the slot for the caps
      c.fillRect(x - 3, y - 23, 7, 6); c.fillStyle = lit; c.fillRect(x - 2, y - 22, 5, 4); c.fillStyle = "#ffffff"; c.fillRect(x - 1, y - 21, 1, 1);
    });
  }
}
export function barLights(bars: readonly Bar[], push: (l: { x: number; y: number; r: number; color: string; a: number }) => void) { for (const b of bars) push({ x: b.x - (b.dx * L) / 2, y: b.y - (b.dy * L) / 2 - 18, r: 34, color: b.paid ? "#7af08a" : "#ff5a4a", a: 0.55 }); }
