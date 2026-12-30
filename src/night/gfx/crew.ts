// The painters in the background: two to four workers (gfx/groundworker) that paint the ground and the water of the town
// while the page only shows pictures. Who needs something says so every frame, the most urgent first; whatever is no
// longer asked for is dropped, even half painted. Where workers are not to be had (or one of them fails) `on` turns
// false and everything is painted in the page as before, a few milliseconds per frame.
import Hand from "./groundworker?worker&inline";
import { artPictures } from "./streetatlas";
import type { Pool } from "./pools";
import type { CityMap } from "../world/map";

export type Kind = "chunk" | "pool";
export type Task = { no: number; kind: Kind; key: number; cx: number; cy: number };
export type ToHand =
  | { t: "art"; art: [ImageBitmap, ImageBitmap, ImageBitmap] | null } | { t: "map"; map: CityMap }
  | { t: "tiles"; tiles: Uint8Array; district: Uint8Array; under?: Uint8Array } | { t: "drop"; no: number } | { t: "moon"; on: boolean } | { t: "paint"; task: Task };
export type FromHand =
  | { t: "hello" } | { t: "fail"; no: number; why: string }
  | { t: "chunk"; no: number; base: ImageBitmap; emit: ImageBitmap | null; rough: Uint32Array; panes: Int16Array } | { t: "pool"; no: number; pool: Pool };
/** Something to paint. `due`: 0 to 1 it is on the screen now, 1 + s it will be in s seconds, 10 and more: just in case. */
export type Wish = { key: number; cx: number; cy: number; due: number };
type Worked = { w: Worker; heard: boolean; ready: boolean; task: Task | null; due: number };

const off = () => new URLSearchParams(location.search).has("nocrew"); // paints in the page, to compare
/** How many: one core stays with the page, one with everything else. */
const count = () => { const n = navigator.hardwareConcurrency || 4; return n >= 12 ? 4 : n >= 6 ? 3 : 2; };

export class Crew {
  on = false;
  onChunk: ((key: number, base: ImageBitmap, emit: ImageBitmap | null, rough: Uint32Array, panes: Int16Array) => void) | null = null;
  onPool: ((key: number, pool: Pool) => void) | null = null;
  /** For tests and measuring: how much was painted, how much of it for nothing. */
  readonly tally = { chunks: 0, pools: 0, dropped: 0 };
  private hands: Worked[] = [];
  private wishes: Record<Kind, Wish[]> = { chunk: [], pool: [] };
  private lit = true; private map: CityMap | null = null; private no = 0; private equipped = false;

  constructor() {
    if (off() || typeof Worker === "undefined" || typeof OffscreenCanvas === "undefined" || typeof createImageBitmap === "undefined") return;
    try {
      if (!new OffscreenCanvas(1, 1).getContext("2d")) return;
      for (let i = count(); i > 0; i--) this.hire();
      this.on = true;
      setTimeout(() => { for (const h of [...this.hands]) if (!h.heard) this.lose(h, "no answer"); }, 12000); // forbidden, or never loaded
    } catch (e) { this.quit(String(e)); }
  }
  get size() { return this.hands.length; }
  private hire() {
    const h: Worked = { w: new Hand(), heard: false, ready: false, task: null, due: 0 }; this.hands.push(h);
    h.w.onmessage = (e: MessageEvent<FromHand>) => this.hear(h, e.data);
    h.w.onerror = (e) => { e.preventDefault?.(); this.lose(h, e.message || "could not start"); };
  }
  private lose(h: Worked, why: string) {
    const i = this.hands.indexOf(h); if (i < 0) return; this.hands.splice(i, 1); h.w.terminate();
    if (!this.hands.length) this.quit(why); else this.deal();
  }
  private quit(why: string) {
    if (this.on) console.warn("painting in the page, no workers:", why);
    this.on = false; for (const h of this.hands) h.w.terminate(); this.hands.length = 0;
  }
  private send(h: Worked, m: ToHand, move: Transferable[] = []) { h.w.postMessage(m, move); }

  /** A new map. Its copy goes to everyone; work on the old one stops. */
  setMap(map: CityMap) {
    this.map = map; this.wishes.chunk = []; this.wishes.pool = []; if (!this.on) return;
    for (const h of this.hands) h.task = null;
    if (!this.equipped) { this.equipped = true; for (const h of this.hands) void this.equip(h); return; }
    try { for (const h of this.hands) if (h.ready) this.send(h, { t: "map", map }); } catch (e) { this.quit(String(e)); }
  }
  /** Everyone gets a copy of the decoded pictures first, then the map as it is by then. */
  private async equip(h: Worked) {
    try {
      const a = artPictures(), art = a && (await Promise.all(a.map((i) => createImageBitmap(i))) as [ImageBitmap, ImageBitmap, ImageBitmap]);
      this.send(h, { t: "art", art }, art ?? []); this.send(h, { t: "moon", on: this.lit }); if (this.map) this.send(h, { t: "map", map: this.map }); h.ready = true; this.deal();
    } catch (e) { this.lose(h, String(e)); }
  }
  /** Whether the houses' long shadows are left to the moon (gfx/foothold). What is being painted begins anew. */
  moon(on: boolean) { this.lit = on; for (const h of this.hands) { h.task = null; if (h.ready) this.send(h, { t: "moon", on }); } }
  /** Some tiles of the map are different now. */
  change() {
    const m = this.map; if (!this.on || !m) return;
    for (const h of this.hands) { h.task = null; if (h.ready) this.send(h, { t: "tiles", tiles: m.tiles, district: m.district, under: m.under }); }
  }
  /** What is still missing of one kind, the most urgent first. Whatever is being painted and not on the list is dropped. */
  want(kind: Kind, list: Wish[]) {
    this.wishes[kind] = list; if (!this.on) return;
    for (const h of this.hands) if (h.task?.kind === kind) { const w = list.find((q) => q.key === h.task!.key); if (w) h.due = w.due; else this.drop(h); }
    if (list.length) this.deal();
  }
  private drop(h: Worked) { this.send(h, { t: "drop", no: h.task!.no }); h.task = null; this.tally.dropped++; }
  private next(): { kind: Kind; w: Wish } | null {
    let best: { kind: Kind; w: Wish } | null = null;
    for (const kind of ["chunk", "pool"] as const) for (const w of this.wishes[kind]) { if (best && w.due >= best.w.due) break; if (!this.hands.some((h) => h.task?.kind === kind && h.task.key === w.key)) { best = { kind, w }; break; } }
    return best;
  }
  private deal() {
    for (;;) {
      const n = this.next(); if (!n) return;
      let h = this.hands.find((q) => q.ready && q.heard && !q.task);
      if (!h && n.w.due < 1) { // a hole on the screen: somebody who works ahead puts it down
        for (const q of this.hands) if (q.task && q.due >= 2 && (!h || q.due > h.due)) h = q;
        if (h) this.drop(h);
      }
      if (!h) return;
      h.task = { no: ++this.no, kind: n.kind, key: n.w.key, cx: n.w.cx, cy: n.w.cy }; h.due = n.w.due; this.send(h, { t: "paint", task: h.task });
    }
  }
  private hear(h: Worked, m: FromHand) {
    if (m.t === "hello") { h.heard = true; this.deal(); return; }
    const t = h.task; if (!t || t.no !== m.no) { if (m.t === "chunk") { m.base.close(); m.emit?.close(); } return; } // finished just as it was dropped
    if (m.t === "fail") { this.quit(m.why); return; }
    h.task = null; const list = this.wishes[t.kind], i = list.findIndex((w) => w.key === t.key); if (i >= 0) list.splice(i, 1);
    if (m.t === "chunk") { this.tally.chunks++; this.onChunk?.(t.key, m.base, m.emit, m.rough, m.panes); } else { this.tally.pools++; this.onPool?.(t.key, m.pool); }
    this.deal();
  }
}
