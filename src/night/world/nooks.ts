// What a floor of The Depths has besides its fights: rooms built around one odd idea, other ways to set the pillars, and
// side rooms with a door in the wall (or, for one of them, no door at all). Laid over the finished floor with dice of
// their own, so the rooms, doors, rewards and walled-off cells of a seed stay what they were.
import { Rng } from "../core/rng";
import { T, TILE, type Light, type Prop } from "./map";
import type { Nook, NookDoor, NookKind, Room, RoomKind, Secret } from "./depths";

type Pen = { at: (x: number, y: number) => T; set: (x: number, y: number, t: T) => void; fill: (x: number, y: number, w: number, h: number, t: T) => void };
const px = (t: number) => t * TILE;

/** The middle of a room as bare floor again: no pillars, no channel. Its cut corners stay. */
function clean(r: Room, pen: Pen) {
  const tiled = pen.at(r.x + 3, r.y + (r.h >> 1)) === T.Chamber || pen.at(r.x + r.w - 4, r.y + (r.h >> 1)) === T.Chamber || pen.at(r.x + 5, r.y + 3) === T.Chamber;
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
    const t = pen.at(x, y), inner = x >= r.x + 2 && x < r.x + r.w - 2 && y >= r.y + 2 && y < r.y + r.h - 2;
    if (t === T.Sewage || t === T.Grate || (t === T.Rock && x >= r.x + 4 && x < r.x + r.w - 4 && y >= r.y + 3 && y < r.y + r.h - 3)) pen.set(x, y, tiled && inner ? T.Chamber : T.Tunnel);
  }
  r.channel = undefined; r.valves = [];
}

export function oddRooms(seed: number, floor: number, rooms: Room[], pen: Pen) {
  const dice = new Rng((Math.imul(seed ^ 0x0dd700, floor * 2 + 7) ^ 0x3b1d) >>> 0);
  // Two or three plain ambushes of a floor become something else. A second and third overflow may, too.
  const plain = rooms.filter((r) => r.kind === "fight"), wet = rooms.filter((r) => r.kind === "flood").slice(2);
  const odd = dice.shuffle(["clock", "tide", "bells", "steps", "lodger", "lodger"] as RoomKind[]), had = new Set<RoomKind>(), want = 3;
  for (const r of dice.shuffle([...plain, ...wet])) {
    if (had.size >= want) break;
    if (!dice.chance(0.82)) continue;
    const kind = odd.find((k) => !had.has(k) && (k !== "lodger" || r.row > 1));
    if (!kind) break;
    had.add(kind); clean(r, pen); r.kind = kind;
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, q = r.w / 4 + 0.5, v = r.h / 4 + 0.6;
    if (kind === "tide") r.spots = [[cx, cy], [cx - q, cy - v], [cx + q, cy - v], [cx - q, cy + v], [cx + q, cy + v]].map(([x, y]) => ({ x: px(x), y: px(y) }));
    if (kind === "bells") r.spots = [[cx, cy - v], [cx - q, cy + v * 0.7], [cx + q, cy + v * 0.7]].map(([x, y]) => ({ x: px(x), y: px(y) }));
    if (kind === "steps") r.spots = Array.from({ length: 5 }, (_, i) => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; return { x: px(cx + Math.cos(a) * 6.4), y: px(cy + Math.sin(a) * 4.6) }; });
    if (kind === "clock") r.spots = [{ x: px(cx), y: px(cy) }];
    if (kind === "lodger") for (const [x, y] of [[r.x + 6, r.y + 5], [r.x + r.w - 8, r.y + 5], [r.x + 6, r.y + r.h - 8], [r.x + r.w - 8, r.y + r.h - 8]]) pen.fill(x, y, 2, 3, T.Rock);
  }
  // Half of the plain rooms that are left get one of three other sets of pillars. The middle of a room always stays free.
  for (const r of rooms) {
    if (r.kind !== "fight" || r.channel || !dice.chance(0.5)) continue;
    const form = dice.int(3), cx = r.x + r.w / 2, top = r.y + 4, low = r.y + r.h - 7;
    clean(r, pen);
    if (form === 0) for (const x of [cx - 10, cx - 4, cx + 3, cx + 9]) for (const y of [top, low]) pen.fill(x, y, 1, 3, T.Rock); // two rows of columns
    if (form === 1) for (const [x, y] of [[cx - 10, top + 1], [cx + 4, top + 1], [cx - 10, low + 1], [cx + 4, low + 1]]) pen.fill(x, y, 6, 2, T.Rock); // low walls, a way between
    if (form === 2) for (const [x, y, dx, dy] of [[r.x + 6, top, 1, 1], [r.x + r.w - 7, top, -1, 1], [r.x + 6, low + 2, 1, -1], [r.x + r.w - 7, low + 2, -1, -1]]) { pen.fill(Math.min(x, x + dx * 2), y, 3, 1, T.Rock); pen.fill(x, Math.min(y, y + dy * 2), 1, 3, T.Rock); } // four corners turned inwards
  }
}

type Site = { row: number; col: number; hosts: { r: Room; side: 1 | -1 }[] };
/** Where along the side wall of a room three tiles are free for a doorway. */
function doorway(r: Room, side: 1 | -1, y: number, h: number, secrets: Secret[], pen: Pen): number | null {
  const wall = side > 0 ? r.x + r.w - 1 : r.x, cy = y + (h >> 1) - 1;
  for (const gy of [cy, cy + 1, cy - 1, cy + 2, cy - 2, cy + 3, cy - 3, cy + 4, cy - 4]) {
    if (gy < y || gy + 3 > y + h || gy < r.y + 4 || gy + 3 > r.y + r.h - 4) continue;
    let ok = true;
    for (let j = gy - 1; j < gy + 4 && ok; j++) for (const k of [wall, wall - side, wall - side * 2]) { const t = pen.at(k, j); if (t !== T.Tunnel && t !== T.Chamber) ok = false; }
    if (!ok || r.valves.some((v) => Math.abs(v.x / TILE - wall) < 4 && Math.abs(v.y / TILE - gy - 1.5) < 3)) continue;
    if (secrets.some((s) => s.room === r.id && s.side === side && gy < s.y + s.h + 3 && gy + 3 > s.y - 3)) continue;
    return gy;
  }
  return null;
}

export function sideRooms(seed: number, floor: number, rooms: Room[], secrets: Secret[], pen: Pen, lights: Light[], glow: string): Nook[] {
  const dice = new Rng((Math.imul(seed ^ 0x51de, floor * 2 + 5) ^ 0x7a11) >>> 0), nooks: Nook[] = [];
  const between: Site[] = [], outer: Site[] = [];
  for (let row = 1; row <= 4; row++) {
    const line = rooms.filter((r) => r.row === row).sort((a, b) => a.col - b.col);
    for (let i = 0; i + 1 < line.length; i++) between.push({ row, col: (line[i].col + line[i + 1].col) / 2, hosts: [{ r: line[i], side: 1 }, { r: line[i + 1], side: -1 }] });
    if (line[0].col > 0) { outer.push({ row, col: line[0].col - 1, hosts: [{ r: line[0], side: -1 }] }); const last = line[line.length - 1]; outer.push({ row, col: last.col + 1, hosts: [{ r: last, side: 1 }] }); }
  }
  const taken = new Set<Site>();
  const build = (kind: NookKind, list: Site[]) => {
    for (const s of list) {
      if (taken.has(s)) continue;
      // Two rooms far apart get one each, at the same price: nobody walks a minute for a pedestal, and only one of them can be reached.
      const [l, r] = s.hosts, far = r && r.r.x - l.r.x - l.r.w > 44;
      if (far ? [place(kind, { ...s, col: s.col - 0.4, hosts: [l] }), place(kind, { ...s, col: s.col + 0.4, hosts: [r] })].some(Boolean) : place(kind, s)) { taken.add(s); return true; }
    }
    return false;
  };
  const place = (kind: NookKind, s: Site): boolean => {
    const [a, b] = s.hosts, wide = kind === "shop" ? 20 : kind === "lockers" ? 18 : 14, h = kind === "hollow" ? 9 : 12;
    let x: number, w: number;
    if (b) { const x0 = a.r.x + a.r.w, gap = b.r.x - x0; w = Math.min(wide, (gap - 4) & ~1); x = x0 + ((gap - w) >> 1); }
    else { w = Number.isInteger(s.col) ? Math.min(wide, 14) : wide; x = a.side > 0 ? a.r.x + a.r.w + 3 : a.r.x - 3 - w; }
    const y = 8 + s.row * 40 + 20 - (h >> 1);
    if (w < 9 || x < 4) return false;
    let free = true;
    for (let j = y - 3; j < y + h + 3 && free; j++) for (let k = x - 1; k < x + w + 1 && free; k++) if (pen.at(k, j) !== T.Rock) free = false;
    if (!free || secrets.some((q) => q.x < x + w + 2 && q.x + q.w > x - 2 && q.y < y + h + 3 && q.y + q.h > y - 3)) return false;
    const doors: NookDoor[] = [];
    for (const t of s.hosts) {
      const gy = doorway(t.r, t.side, y, h, secrets, pen); if (gy === null) continue;
      const gx = t.side > 0 ? t.r.x + t.r.w : t.r.x - 1, way = t.side > 0 ? { x: gx, y: gy, w: x - gx, h: 3 } : { x: x + w, y: gy, w: gx + 1 - (x + w), h: 3 };
      if (secrets.some((q) => q.x < way.x + way.w && q.x + q.w > way.x && q.y - 2 < gy + 3 && q.y + q.h + 2 > gy)) continue;
      doors.push({ room: t.r.id, side: t.side, gx, gy, way });
    }
    if (!doors.length) return false;
    // One without a door stays solid rock until somebody goes through the wall (Nooks.burst).
    if (kind !== "hollow") {
      for (const d of doors) pen.fill(d.way.x, d.way.y, d.way.w, d.way.h, T.Tunnel);
      pen.fill(x, y, w, h, T.Tunnel); pen.fill(x + 1, y + 1, w - 2, h - 2, T.Chamber);
      for (const [i, j] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) if (!doors.some((d) => j >= d.gy && j < d.gy + 3)) pen.set(i, j, T.Rock);
      for (const k of w > 15 ? [-5, 5] : [0]) lights.push({ x: Math.round(px(x + w / 2 + k)), y: px(y) - 6, r: 104, color: glow });
      for (const d of doors) if (d.way.w > 9) lights.push({ x: Math.round(px(d.way.x + d.way.w / 2)), y: px(d.way.y) - 5, r: 74, color: glow, flicker: dice.next() });
    }
    nooks.push({ id: nooks.length, kind, row: s.row, col: s.col, x, y, w, h, doors });
    return true;
  };
  const at = (row: number, col?: number) => between.filter((s) => s.row === row && (col === undefined || s.col === col)), inner = () => dice.shuffle([...at(2), ...at(3)]);
  // The first floor shows its find right after the first fight, whichever door was taken; further down one has to plan for it.
  build("find", floor === 0 || dice.chance(0.3) ? [...at(1), ...inner()] : [...inner(), ...at(1)]);
  build("shop", [...at(4), ...outer.filter((s) => s.row === 4), ...inner()]);
  build("hollow", inner());
  for (const kind of dice.shuffle(["lockers", "toll", "pump"] as NookKind[]).slice(0, 2)) build(kind, dice.shuffle([...inner(), ...outer, ...at(1)]));
  return nooks;
}

/** Junk that would stand in a side door or on something an odd room needs. */
export function inTheWay(p: Prop, nooks: Nook[], rooms: Room[]) {
  const x = p.x / TILE, y = p.y / TILE;
  if (nooks.some((n) => n.doors.some((d) => Math.abs(x - d.gx - 0.5) < 5 && y > d.gy - 1 && y < d.gy + 4.5))) return true;
  return rooms.some((r) => r.spots?.some((s) => Math.hypot(s.x - p.x, s.y - p.y) < 34));
}
