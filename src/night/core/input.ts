// Keyboard, mouse, touch-stick and gamepad input folded into one movement vector.
import { Pad } from "./pad";
import { translate } from "./keys";
// Real key presses go through the player's bindings; synthetic ones (pad, touch buttons, tests) already use the
// canonical keys.
export const gameKey = (e: KeyboardEvent) => (e.isTrusted ? translate(e.key.toLowerCase()) : e.key.toLowerCase());
export class Input {
  private keys = new Set<string>();
  stick = { x: 0, y: 0 };
  mouse = { x: 0, y: 0, active: 0 };
  pressed = new Set<string>();
  pad = new Pad();
  constructor(target: HTMLElement) {
    addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea")) return;
      const k = gameKey(e);
      if (!k) return;
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    });
    addEventListener("keyup", (e) => this.keys.delete(gameKey(e)));
    addEventListener("blur", () => this.keys.clear());
    target.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") return;
      this.mouse.x = e.clientX;
      this.mouse.y = e.clientY;
      this.mouse.active = 2;
    });
  }
  down(k: string) {
    return this.keys.has(k);
  }
  take(k: string) {
    const had = this.pressed.has(k);
    this.pressed.delete(k);
    return had;
  }
  move() {
    let x = 0, y = 0;
    if (this.down("a") || this.down("arrowleft")) x -= 1;
    if (this.down("d") || this.down("arrowright")) x += 1;
    if (this.down("w") || this.down("arrowup")) y -= 1;
    if (this.down("s") || this.down("arrowdown")) y += 1;
    x += this.stick.x + this.pad.vec.x;
    y += this.stick.y + this.pad.vec.y;
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  endFrame() {
    this.pressed.clear();
  }
}
