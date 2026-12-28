// Somebody walks against a house and does not see why he stands still: the edge that holds him lights up, along exactly
// the thing he pushes against, and goes out again when he turns away. Drawing only: nothing here moves or decides anything.
import { CELL, type Collision } from "../world/collision";

/** How many cells to each side the light reaches, and how far in front of the feet one looks for what is in the way. */
const REACH = 6, W = REACH * 2 + 1, AHEAD = [6, 9, 12];
const NEXT = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;

export class Bump {
  /** 0 out, 1 fully lit. */
  on = 0;
  private col: Collision | null = null; private cx = 0; private cy = 0;
  private cells = new Uint8Array(W * W);
  /** After every step: where he stands, where he wanted to go, how far he came and how far he would have come. */
  feel(col: Collision, x: number, y: number, mx: number, my: number, came: number, would: number, dt: number) {
    const l = Math.hypot(mx, my); let hit = false;
    if (l > 0.3 && came < would * 0.4) for (const a of AHEAD) { const px = x + (mx / l) * a, py = y + (my / l) * a * 0.7; if (!col.blocked(px, py)) continue; hit = true; const cx = Math.floor(px / CELL), cy = Math.floor(py / CELL); if (cx !== this.cx || cy !== this.cy || col !== this.col || this.on === 0) { this.cx = cx; this.cy = cy; this.col = col; this.trace(); } break; }
    this.on = hit ? Math.min(1, this.on + dt * 7) : Math.max(0, this.on - dt * 2.2);
  }
  /** Which cells near the one he runs into belong to the same thing. */
  private trace() {
    const { col, cells } = this; cells.fill(0); if (!col) return; const todo = [REACH * W + REACH]; cells[todo[0]] = 1;
    while (todo.length) { const i = todo.pop()!, x = i % W, y = (i / W) | 0; for (const [dx, dy] of NEXT) { const u = x + dx, v = y + dy; if (u < 0 || v < 0 || u >= W || v >= W || cells[v * W + u] || !this.shut(u, v)) continue; cells[v * W + u] = 1; todo.push(v * W + u); } }
  }
  /** A little of its light falls on the ground around it. */
  lamp(col: Collision) { return this.on > 0.1 && col === this.col ? { x: (this.cx + 0.5) * CELL, y: (this.cy + 0.5) * CELL, r: 54, color: "#ffd9a0", a: 0.6 * this.on, own: true } : null; }
  private shut(u: number, v: number) { return this.col!.blocked((this.cx - REACH + u + 0.5) * CELL, (this.cy - REACH + v + 0.5) * CELL); }
  /** Drawn over the night, so that it shines; `who` stands in front of an edge that runs behind him. */
  draw(c: CanvasRenderingContext2D, X: (x: number) => number, Y: (y: number) => number, col: Collision, who: { x: number; y: number }) {
    if (this.on <= 0 || col !== this.col) return; const k = Math.ceil(this.on * 4) / 4;
    for (let v = 0; v < W; v++) for (let u = 0; u < W; u++) {
      if (!this.cells[v * W + u]) continue; const far = Math.hypot(u - REACH, v - REACH), a = far < 2.6 ? 1 : far < 4.2 ? 0.62 : far < 5.8 ? 0.3 : 0; if (!a) continue;
      const x = X((this.cx - REACH + u) * CELL), y = Y((this.cy - REACH + v) * CELL);
      for (const [dx, dy] of NEXT) { if (this.shut(u + dx, v + dy)) continue;
        const ly = (this.cy - REACH + v + (dy > 0 ? 1 : 0)) * CELL, lx = (this.cx - REACH + u + 0.5) * CELL; if (ly < who.y - 1 && ly > who.y - 46 && Math.abs(lx - who.x) < 17) continue;
        const line = (off: number, col: string, al: number) => { c.globalAlpha = al * a * k; c.fillStyle = col; if (dx) c.fillRect(dx > 0 ? x + CELL - 1 + off : x - off, y, 1, CELL); else c.fillRect(x, dy > 0 ? y + CELL - 1 + off : y - off, CELL, 1); };
        line(-1, "#a8642a", 0.8); line(0, "#ffe9b0", 1); line(1, "#ffc45a", 1); line(2, "#a8642a", 0.6);
      }
    }
    c.globalAlpha = 1;
  }
}
/** The one of the night that is being played; the open world has its own (game/hub). */
export const bump = new Bump();
