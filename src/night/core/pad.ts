// Gamepad: the left stick and the d-pad move, the face buttons act, and every menu works without a mouse.
// Standard mapping (Xbox names): A 0, B 1, X 2, Y 3, LB 4, RB 5, LT 6, RT 7, View 8, Menu 9, L3 10, R3 11, d-pad 12-15.
export const PAD = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, VIEW: 8, MENU: 9, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 } as const;
const DEAD = 0.22;

export class Pad {
  /** Movement from the left stick (with a round dead zone) or the d-pad. */
  vec = { x: 0, y: 0 };
  /** Buttons that went down this frame. */
  pressed = new Set<number>();
  /** A menu step from the stick or d-pad: fires on the push, then repeats while held. */
  nav: "" | "up" | "down" | "left" | "right" = "";
  /** The last input came from a pad (to show pad glyphs instead of keys). */
  active = false;
  /** The right stick up and down: it turns the pages of a long list. */
  scroll = 0;
  private held: boolean[] = [];
  /** Which pad speaks, and who wants to know when it is another one. */
  private index = -1;
  private id = "";
  onPad: (id: string) => void = () => {};
  private navDir = "";
  private navT = 0;

  poll(dt: number) {
    this.pressed.clear();
    this.nav = "";
    const pads = typeof navigator !== "undefined" && navigator.getGamepads ? navigator.getGamepads() : [];
    // The pad that was used last goes on until another one is touched.
    const live = Array.from(pads).filter((p): p is Gamepad => !!p && p.connected), busy = (p: Gamepad) => p.buttons.some((b) => b?.pressed) || Math.hypot(p.axes[0] ?? 0, p.axes[1] ?? 0) > 0.5;
    let gp: Gamepad | null = live.find((p) => p.index === this.index) ?? live[0] ?? null;
    if (gp && live.length > 1 && !busy(gp)) gp = live.find(busy) ?? gp;
    if (gp && (gp.index !== this.index || gp.id !== this.id)) { this.index = gp.index; this.id = gp.id; this.held = []; this.onPad(gp.id ?? ""); }
    if (!gp) { this.vec.x = this.vec.y = this.scroll = 0; this.held = []; return; }
    const s = gp.axes[3] ?? 0; this.scroll = Math.abs(s) < DEAD ? 0 : (s - Math.sign(s) * DEAD) / (1 - DEAD); if (this.scroll) this.active = true;
    const b = (i: number) => !!gp!.buttons[i]?.pressed;
    for (let i = 0; i < gp.buttons.length; i++) {
      const now = b(i);
      if (now && !this.held[i]) { this.pressed.add(i); this.active = true; }
      this.held[i] = now;
    }
    let x = gp.axes[0] ?? 0, y = gp.axes[1] ?? 0;
    const l = Math.hypot(x, y);
    if (l < DEAD) { x = 0; y = 0; } else { const k = Math.min(1, (l - DEAD) / (1 - DEAD)) / l; x *= k; y *= k; this.active = true; }
    if (b(PAD.LEFT)) x = -1; if (b(PAD.RIGHT)) x = 1; if (b(PAD.UP)) y = -1; if (b(PAD.DOWN)) y = 1;
    const m = Math.hypot(x, y);
    this.vec.x = m > 1 ? x / m : x; this.vec.y = m > 1 ? y / m : y;
    // menu steps: a firm push in one direction
    const dir = Math.max(Math.abs(x), Math.abs(y)) < 0.6 ? "" : Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "down" : "up";
    if (dir !== this.navDir) { this.navDir = dir; this.navT = 0.38; if (dir) this.nav = dir as Pad["nav"]; }
    else if (dir) { this.navT -= dt; if (this.navT <= 0) { this.navT = 0.12; this.nav = dir as Pad["nav"]; } }
  }
  down(i: number) { return !!this.held[i]; }
  take(i: number) { const had = this.pressed.has(i); this.pressed.delete(i); return had; }
}

/** The buttons a pad can reach right now: inside the open overlay if there is one (scrolled away ones too), else everything visible. */
export function focusables(root: ParentNode = document): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>("button:not([disabled]), a[href], input[type=range], input[data-letters], [data-pad]")).filter((el) => {
    if (el.closest(".hidden")) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && (root !== document || (r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth)) && getComputedStyle(el).visibility !== "hidden";
  });
}
const middle = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; };
let spot = { x: 0, y: 0 }; // where the focus was last: a list written anew goes on from there
/** The thing had the focus and is gone: the one nearest to its place takes over. */
export function refocus(list: HTMLElement[]) {
  let best: HTMLElement | null = null, bestD = Infinity;
  for (const el of list) { const m = middle(el), d = (m.x - spot.x) ** 2 + (m.y - spot.y) ** 2; if (d < bestD) { bestD = d; best = el; } }
  if (best) focusEl(best);
}
/** Turns the page the focus is on; without one, the longest list on the screen. */
export function scrollPage(root: HTMLElement, by: number) {
  const long = (e: HTMLElement) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY);
  let el = root.contains(document.activeElement) ? (document.activeElement as HTMLElement) : null;
  while (el && !long(el)) el = el === root ? null : el.parentElement;
  el ??= [root, ...Array.from(root.querySelectorAll<HTMLElement>("*"))].filter(long).sort((a, b) => b.scrollHeight - b.clientHeight - (a.scrollHeight - a.clientHeight))[0] ?? null;
  if (el) el.scrollTop += by;
}

/** Move focus to the nearest reachable button in a direction (spatial navigation). */
export function stepFocus(list: HTMLElement[], dir: "up" | "down" | "left" | "right") {
  if (!list.length) return;
  const cur = document.activeElement as HTMLElement | null;
  if (!cur || !list.includes(cur)) { refocus(list); return; }
  const a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let best: HTMLElement | null = null, bestS = Infinity;
  for (const el of list) {
    if (el === cur) continue;
    const r = el.getBoundingClientRect(), dx = r.left + r.width / 2 - ax, dy = r.top + r.height / 2 - ay;
    const along = dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy, side = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
    if (along <= 2) continue;
    const s = along + side * 2.2;
    if (s < bestS) { bestS = s; best = el; }
  }
  if (best) focusEl(best);
}

export function focusEl(el: HTMLElement) {
  el.focus({ preventScroll: false, focusVisible: true } as FocusOptions);
  el.scrollIntoView({ block: "nearest", inline: "nearest" });
  spot = middle(el);
}
