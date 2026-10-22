// Keyboard, mouse and touch-stick input folded into one movement vector.
export class Input {
  private keys = new Set<string>();
  stick = { x: 0, y: 0 };
  mouse = { x: 0, y: 0, active: 0 };
  pressed = new Set<string>();
  constructor(target: HTMLElement) {
    addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement)?.closest?.("input,textarea")) return;
      const k = e.key.toLowerCase();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
    });
    addEventListener("keyup", (e) => this.keys.delete(e.key.toLowerCase()));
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
    x += this.stick.x;
    y += this.stick.y;
    const l = Math.hypot(x, y);
    return l > 1 ? { x: x / l, y: y / l } : { x, y };
  }
  endFrame() {
    this.pressed.clear();
  }
}
