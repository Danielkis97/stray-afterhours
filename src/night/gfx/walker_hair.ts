// Hair. A style is a cap on the skull plus locks, each a tapering strand through a few points in head space (x to the side,
// y down, z to the face), so one drawing gives the front, the three-quarter view and the back, and every strand swings after
// the head: the further from the root, the further it flies.
import { PITCH, type V3 } from "./walker_rig";
import { type Ctx, clamp } from "./walker_parts";

type P = [number, number, number];
type Part = "top" | "fringe" | "side" | "back";
type Hair = { name: string; /** the skull shows through at the sides */ shaved?: boolean; cap?: number; /** hangs over the eyes: they do not show through */ veil?: boolean; paint: (h: Tool) => void };
type Tool = {
  c: Ctx; lock: (part: Part, pts: P[], r: number, tip?: number, mat?: number) => void;
  /** The same lock on both sides. */
  pair: (part: Part, pts: P[], r: number, tip?: number, mat?: number) => void;
  hatted: boolean;
};

/** The hair that lies on the skull. The hairline runs over the brow, down past the temples and to the nape. */
function cap(c: Ctx, o: { grow?: number; mat?: number; shaved?: boolean; tone?: number } = {}) {
  const { g, M, hp } = c, cy = Math.cos(c.yawHead), sy = Math.sin(c.yawHead), mat = o.mat ?? M.hair, k = c.B.head, gr = o.grow ?? 0, tone = o.tone ?? 0.2;
  g.begin(1);
  g.ball(hp(0, -1, -0.7), (7.1 + gr) * k, (6.6 + gr) * k, (6.6 + gr) * k, mat, c.p.tilt, (x, y, s) => {
    const X = x * cy - s.dz * sy, Z = x * sy + s.dz * cy, az = Math.abs(Math.atan2(X, Z)), line = az < 0.75 ? -0.42 : az < 1.45 ? -0.42 + ((az - 0.75) / 0.7) * 0.75 : az < 1.9 ? 0.33 : 0.86;
    if (y > line) return -1;
    // one band of light round the crown, on the side of the lamp
    const u = Math.atan2(X, Z), band = y > -0.74 + 0.06 * Math.sin(u * 5) && y < -0.5 + 0.1 * Math.sin(u * 5 + 1) && x < 0.3;
    s.tn = band ? tone : 0;
    if (o.shaved && az > 0.8 && y > -0.52) { s.tn = -0.16; return c.M.stub; }
    return 0;
  });
}

const HAIR: Record<string, Hair> = {
  none: { name: "Natural crop", paint: ({ lock, pair }) => {
    lock("fringe", [[-1, -6.4, 3.6], [-2.6, -4.6, 6.2], [-4.4, -2, 6.4]], 1.7); lock("fringe", [[1, -6.6, 3.8], [1, -4.6, 6.4], [-0.4, -2, 7]], 1.6); lock("fringe", [[2.4, -6.2, 3.4], [4, -4.2, 5.8], [4.6, -1.6, 6]], 1.6);
    pair("side", [[5.6, -3.4, 1.6], [6.8, -0.6, 2], [6.6, 2, 2.4]], 1.4); pair("back", [[4, 0.6, -5], [5.6, 3, -5], [6.8, 4.4, -4.6]], 1.8); lock("back", [[0, 2, -6], [0.6, 5.2, -6]], 2.2, 0.6);
    lock("top", [[-1, -7, 0], [-2.4, -9.4, 0], [-4.6, -9.6, 0.6]], 1.5); lock("top", [[1.6, -7, -0.6], [2.4, -9.2, -1], [4.4, -9.4, -1]], 1.3);
  } },
  pomp: { name: "Pompadour", shaved: true, paint: ({ c, lock, pair }) => {
    const { g, M, hp } = c;
    // swept up from the brow in one tall roll that breaks backwards; the sides are combed flat
    const roll = (x: number, y: number, q: { tn: number }) => { const u = x / Math.sqrt(Math.max(0.08, 1 - y * y)), groove = Math.sin(u * 7.4 + y * 1.6); q.tn = y > 0.42 ? -0.2 : (y > -0.62 && y < -0.12 ? 0.18 : 0) + (groove > 0.72 ? -0.2 : 0); return 0; };
    g.begin(1.2); g.ball(hp(0, -8, -1.6), 5.8 * c.B.head, 3.8 * c.B.head, 4.4, M.hair, c.p.tilt, roll);
    g.begin(1.5); g.ball(hp(0.5, -10, 3.4), 6.7 * c.B.head, 4.1 * c.B.head, 4.2, M.hair, c.p.tilt - 0.09, roll);
    lock("fringe", [[4.2, -9.4, 6], [6.2, -6.4, 6.4], [4.6, -3.4, 7]], 0.9, 0.3); pair("side", [[5.8, -3, 1.4], [6.6, 0.4, 1.8]], 1, 0.4); lock("back", [[0, -5, -5.6], [0, 0.6, -7], [0.4, 4, -6.4]], 3, 1);
  } },
  mohawk: { name: "Mohawk", shaved: true, paint: ({ c, lock }) => {
    const w = c.p.wind * 0.5;
    for (const [z, y, tz, ty, r] of [[5.2, -5.4, 8.6, -8.6, 1.5], [3.4, -7, 5, -13, 1.9], [0.6, -7.6, 0.8, -15, 2], [-2.6, -7, -4, -14, 2], [-5, -5, -8.4, -10.6, 1.9], [-6.4, -2, -10.4, -5, 1.8], [-6.6, 1.2, -9.6, 1.4, 1.6]]) lock(y < -4 ? "top" : "back", [[0, y, z], [0.3, (y + ty) / 2, (z + tz) / 2], [0, ty, tz - w]], r, 0.35);
  } },
  bob: { name: "Bob", cap: 0.5, paint: ({ lock, pair }) => {
    for (const [x, tx, r] of [[-3.8, -4.4, 1.7], [-1.4, -1.6, 1.7], [1.2, 1.2, 1.7], [3.8, 4.2, 1.7]]) lock("fringe", [[x, -5.8, 4], [tx, -3.6, 6.8], [tx, -1.7, 7.1]], r, 1.3);
    pair("side", [[6, -4, 2.4], [7.6, 0.4, 3], [6.8, 5.4, 4]], 2, 1.1); pair("back", [[5, -2, -2.4], [7.6, 2, -2], [7, 6, -1.6]], 2.7, 1.8); pair("back", [[2, 0, -5.6], [2.8, 4, -6], [2.6, 6.8, -5]], 2.9, 1.9);
  } },
  spikes: { name: "Spikes", paint: ({ lock, pair }) => {
    for (const [x, z, tx, ty, tz, r] of [[-2.6, 1.4, -6.4, -13, 1.6, 2.1], [0.4, 1.6, 0.6, -15, 2, 2.2], [3, 1.2, 7, -12.4, 1.4, 2.1], [-1.4, -3, -3.6, -13.4, -6, 2.2], [2, -3.2, 5, -13, -6.6, 2.2]]) lock("top", [[x, -5.8, z], [(x + tx) / 2, (ty - 6) / 2 - 1, (z + tz) / 2], [tx, ty, tz]], r);
    pair("side", [[5.4, -4, 0], [9, -6.4, -0.6], [11, -6.8, -1]], 2); pair("back", [[5, -1, -3], [8.6, 0.4, -4], [10.6, 0, -4.6]], 2); pair("back", [[3.4, 1.4, -5], [5.6, 4.4, -6], [7.6, 5.4, -6.4]], 1.9); lock("back", [[0, 0, -6], [0.4, 4.6, -7.4], [0.8, 7, -7.8]], 2.1);
    lock("fringe", [[-0.6, -6, 4], [-2.4, -4.2, 6.6], [-4.6, -1, 6.4]], 1.7); lock("fringe", [[0.8, -6.2, 4], [1.2, -4, 7], [-0.2, -1.4, 7.4]], 1.5); lock("fringe", [[3, -5.8, 3.6], [4.8, -3.8, 6], [5.4, -0.4, 5.8]], 1.6); pair("side", [[6, -2.4, 2], [6.8, 1, 2.4], [6.4, 3.6, 3]], 1.3);
  } },
  long: { name: "Long and loose", cap: 0.3, paint: ({ lock, pair }) => {
    pair("back", [[4.4, -3, -3.4], [7, 3, -4], [7.4, 10, -4], [6.2, 17, -3.8]], 2.7, 0.9); pair("back", [[2, -2, -5.6], [3, 5, -6.4], [3.2, 13, -6], [2.4, 20, -5.6]], 3, 0.8); lock("back", [[0, -2, -6], [0.4, 8, -7], [-0.4, 21, -6]], 2.8, 0.7);
    pair("side", [[5.6, -4.4, 2.2], [7.4, 0, 3], [6.8, 6, 4], [6, 10.6, 4.4]], 1.7, 0.4);
    lock("fringe", [[0.4, -6.4, 4], [-2, -4.4, 6.8], [-4.6, -1.8, 6.4], [-5.6, 1.6, 5.2]], 1.6); lock("fringe", [[0.8, -6.4, 4], [3, -4.4, 6.6], [5, -1.6, 6.2], [5.8, 1.6, 5]], 1.6); lock("fringe", [[-0.2, -6.2, 4.4], [-0.8, -4, 7.2], [-1.6, -1.8, 7.4]], 1.1);
    lock("top", [[0.6, -7.4, 0.6], [1.6, -9.4, 1.4], [3.6, -9.2, 2]], 0.8);
  } },
  ponytail: { name: "High ponytail", paint: ({ c, lock, pair, hatted }) => {
    const { g, M, hp } = c, y = hatted ? -1 : -6.4, z = -5.4;
    for (const [dx, ty, tz, r] of [[1.4, 11, -10, 2.6], [-1.6, 14, -9, 2.4], [3.6, 7, -12, 2]]) lock("back", [[0, y, z], [dx * 0.6, y - 2, z - 4.4], [dx * 1.6, y + (ty - y) * 0.45, tz - 1.4], [dx * 1.9, ty, tz]], r, 0.5);
    g.begin(1.4); g.ball(hp(0, y, z - 1), 1.9, 1.7, 1.6, M.accm);
    lock("fringe", [[0.6, -6.4, 3.8], [-1.6, -4.4, 6.8], [-4.4, -1.6, 6.6]], 1.7); lock("fringe", [[1, -6.4, 3.8], [2.2, -4.2, 6.8], [1.6, -1.6, 7.4]], 1.4); lock("fringe", [[2.6, -6, 3.6], [5, -3.6, 5.8], [5.8, 0.6, 5]], 1.5);
    pair("side", [[6, -3, 2], [7, 1.6, 2.6], [6.4, 6.6, 3.4]], 1.3);
  } },
  twintails: { name: "Twin tails", paint: ({ c, lock, pair, hatted }) => {
    const { g, M, hp } = c, y = hatted ? 1.4 : -4.4;
    pair("back", [[6.4, y, -2.6], [10.4, y - 0.4, -3], [12, y + 7, -3], [10.4, y + 15, -2.6]], 2.5, 0.5); pair("back", [[6.4, y + 0.6, -2.8], [9.4, y + 2, -4], [9.6, y + 9, -4], [7.6, y + 13, -3.4]], 2.1, 0.5);
    for (const s of [-1, 1]) { g.begin(1.6); g.ball(hp(7 * s, y, -2.4), 1.7, 1.9, 1.6, M.accm); }
    for (const [x, tx, ty, r] of [[-3, -4.8, -1.4, 1.6], [-1, -2, -1.8, 1.5], [1, 0.8, -1.4, 1.5], [3, 4.8, -1.4, 1.6]]) lock("fringe", [[x * 0.5, -6.4, 3.8], [(x + tx) / 2, -4, 6.8], [tx, ty, 6.8]], r, 0.5);
    pair("side", [[6, -3, 2.2], [7, 1.4, 3], [6.2, 5.6, 3.8]], 1.2);
  } },
  braid: { name: "Side braid", cap: 0.2, paint: ({ c, lock, pair }) => {
    const { g, M } = c;
    lock("back", [[-3, 0, -5], [-1, 4, -5.4], [3.6, 5, -3]], 3, 2); lock("back", [[4, -2, -3], [6.6, 2, -2], [6, 5.6, 0]], 2.4, 1.8);
    const q: P[] = [[5.4, 5.6, 1.4], [5.2, 8.4, 4], [4.8, 11.4, 5.6], [4.4, 14.4, 6], [4, 17.2, 6]];
    for (let i = 0; i < 4; i++) { const m: P = [(q[i][0] + q[i + 1][0]) / 2, (q[i][1] + q[i + 1][1]) / 2, (q[i][2] + q[i + 1][2]) / 2]; lock("back", [q[i], m], 2.1 - i * 0.12, 1.9 - i * 0.12); lock("back", [m, q[i + 1]], 1.5, 1.2, i % 2 ? M.hair : M.hair); }
    lock("back", [q[4], [3.8, 18.6, 6]], 1.3, 1.2, M.accm); lock("back", [[3.8, 19, 6], [3.4, 22, 5.8]], 1.6, 0.4);
    lock("fringe", [[-0.4, -6.4, 4], [2.4, -4.4, 6.6], [5, -1, 6]], 1.7); lock("fringe", [[-1, -6.4, 4], [-2, -4.2, 6.8], [-4.6, -1.6, 6.4]], 1.6); lock("fringe", [[-3, -5.8, 3.4], [-5.8, -2.6, 5], [-6.2, 2.4, 4.4]], 1.4); pair("side", [[6, -3, 2], [7, 1, 2.4]], 1.4, 0.7); void g;
  } },
  undercut: { name: "Undercut", shaved: true, paint: ({ lock }) => {
    lock("top", [[-3.4, -5.6, 1], [0, -8.6, 2.4], [5.4, -8.4, 3], [8.4, -5.4, 3]], 2.3, 0.5); lock("top", [[-3.6, -5.8, -2], [0, -8.4, -2.4], [5, -7.6, -2.6], [7.8, -4.6, -2.6]], 2.4, 0.6);
    lock("fringe", [[-3, -6, 4], [1, -7, 6], [5, -4.4, 6.4], [7.4, -0.4, 5]], 2, 0.4); lock("fringe", [[-1, -6.2, 4.4], [2.8, -5, 7], [5.4, -1.4, 6.6]], 1.5, 0.4); lock("back", [[1, -5, -5], [2, -1.4, -6.8], [3, 1, -6.6]], 2.6, 1);
  } },
  afro: { name: "Afro", paint: ({ c, pair }) => {
    const { g, M, hp } = c, puff = (x: number, y: number, z: number, r: number) => { g.begin(1.1); g.ball(hp(x, y, z), r, r * 0.95, r, M.hair, 0, (a, b, s) => { s.tn = Math.sin(a * 7 + x * 3) * Math.sin(b * 7 + y) > 0.5 ? (b < 0 ? 0.16 : -0.14) : 0; return 0; }); };
    for (const [x, y, z, r] of [[0, -8.6, -1.6, 5.8], [-5.6, -6.4, -1.4, 4.7], [5.6, -6.4, -1.4, 4.7], [-7.8, -1.6, -1.8, 4], [7.8, -1.6, -1.8, 4], [-3, -9, 1.4, 4.2], [3.2, -9, 1.4, 4.2], [0, -7.6, 3.4, 3.8], [-4.4, -5.8, 3, 3], [4.4, -5.8, 3, 3], [0, 0, -5.4, 6], [-5, 1.6, -4, 4.2], [5, 1.6, -4, 4.2]]) puff(x, y, z, r); void pair;
  } },
  wolfcut: { name: "Wolf cut", cap: 0.3, paint: ({ lock, pair }) => {
    pair("side", [[5.4, -4.6, 1.4], [8, -1.6, 1.4], [8.8, 2.6, 1]], 2, 0.4); pair("back", [[4.6, -1, -3.4], [7.4, 4, -3.6], [9, 9, -3]], 2.3, 0.4); pair("back", [[2, 1, -5.6], [3.2, 7, -6], [5, 11.6, -5.4]], 2.4, 0.4); lock("back", [[0, 1, -6], [-0.6, 7, -6.8], [0.4, 12.4, -6.4]], 2.4, 0.4);
    lock("fringe", [[0, -6.4, 4], [-1.4, -4.2, 7], [-3, -1.2, 7]], 1.7); lock("fringe", [[0.6, -6.4, 4], [2, -4, 7], [2, -1.4, 7.4]], 1.4); lock("fringe", [[2.4, -6, 3.6], [4.8, -3.6, 6.2], [5.4, 0.4, 5.6]], 1.6); lock("fringe", [[-2.4, -6, 3.6], [-5, -3.4, 5.8], [-6, 1.2, 5]], 1.6);
    pair("side", [[6.2, -1, 2.6], [6.9, 3, 3], [6.2, 7, 3.6]], 1.4, 0.3); lock("top", [[-1, -7.2, 0], [-2.6, -9.6, -0.6], [-5, -9.4, -1]], 1.4); lock("top", [[1.4, -7.2, -1], [3, -9.6, -2], [5.4, -9, -3]], 1.5); lock("top", [[0.2, -7.4, 1], [0.8, -9.6, 2], [-0.6, -10.6, 2]], 1.1);
  } },
  bun: { name: "Messy bun", paint: ({ c, lock, pair, hatted }) => {
    const { g, M, hp } = c, at: P = hatted ? [0, 2, -8] : [0.4, -9.6, -3.4];
    g.begin(1.2); g.ball(hp(...at), 3.7, 3.4, 3.4, M.hair, 0.3, (x, y, s) => { s.tn = Math.sin(x * 5 + y * 6) > 0.6 ? -0.16 : y < -0.3 ? 0.14 : 0; return 0; });
    lock("back", [at, [at[0] + 3, at[1] - 2.4, at[2]], [at[0] + 5, at[1] - 1.6, at[2]]], 0.9, 0.3); lock("back", [at, [at[0] - 3.2, at[1] - 1, at[2]], [at[0] - 5, at[1] + 0.6, at[2]]], 0.9, 0.3); g.begin(1.5); g.limb(hp(at[0] - 5, at[1] + 2.4, at[2] + 1), hp(at[0] + 5, at[1] - 2.6, at[2] + 1), 0.55, 0.55, M.accm);
    lock("fringe", [[-1, -6.4, 4], [-3.4, -4, 6.4], [-5.8, 0.6, 5.4], [-5.6, 3.6, 5]], 1.5, 0.4); lock("fringe", [[1, -6.4, 4], [3.6, -4, 6.4], [5.8, 0.6, 5.4], [5.6, 4.4, 5]], 1.5, 0.4); lock("fringe", [[0.4, -6.4, 4.2], [0.6, -4.2, 7], [-0.8, -2, 7.4]], 1.1, 0.3); pair("side", [[6, -3, 1.4], [6.8, 2, 1.6], [6, 6.4, 2.4]], 0.9, 0.3); lock("back", [[-2, 3, -5.8], [-2.4, 6, -5.8]], 1, 0.3);
  } },
  hime: { name: "Hime cut", cap: 0.4, paint: ({ lock, pair }) => {
    pair("back", [[4.2, -3, -4], [6.6, 4, -4.4], [6.8, 12, -4.2], [6.4, 19, -4]], 2.8, 2.1); pair("back", [[1.6, -2, -6], [2.4, 6, -6.8], [2.4, 19.4, -6]], 2.9, 2.2);
    pair("side", [[6, -4, 2.6], [7.2, 0.4, 3.4], [6.9, 6.4, 4]], 1.8, 1.6); for (const x of [-4.2, -2.1, 0, 2.1, 4.2]) lock("fringe", [[x * 0.8, -6, 4], [x, -3.8, 6.8], [x, -2.1, 7]], 1.4, 1.2);
  } },
  dreads: { name: "Dreads", paint: ({ c, lock, pair }) => {
    const { M } = c; let i = 0;
    for (const [x, z, tx, ty, tz] of [[4.6, 0, 8.6, 8, 0.6], [4.8, -2.6, 9.4, 10.4, -3], [3, -4.8, 6.6, 12.4, -5.4], [1, -5.6, 2.4, 13.4, -7]] as number[][]) for (const s of [-1, 1]) { const q = (k: number): P => [s * (x + (tx - x) * k + Math.sin(k * 3) * 1.4), -5 + (ty + 5) * k, z + (tz - z) * k]; lock("back", [q(0), q(0.3), q(0.62), q(1)], 1.35, 1.1); if (i++ % 3 === 0) lock("back", [q(0.7), q(0.78)], 1.5, 1.5, M.gold); }
    lock("fringe", [[-2, -6.2, 4], [-4.6, -3.8, 5.8], [-6.4, 0.6, 5], [-6.4, 4.4, 4.6]], 1.25, 1); lock("fringe", [[2.6, -6.2, 4], [5, -3.6, 5.8], [6.6, 1, 4.8], [6.6, 5.6, 4.4]], 1.25, 1); lock("fringe", [[-0.6, -6.6, 4.4], [-2.4, -5, 6.6], [-4.8, -2.2, 6.4]], 1.2, 0.9); lock("fringe", [[1, -6.6, 4.4], [2.6, -5, 6.6], [4.4, -2.6, 6.4]], 1.2, 0.9); void pair;
  } },
  wavy: { name: "Shoulder waves", cap: 0.4, paint: ({ lock, pair }) => {
    pair("back", [[4.6, -2, -3], [8, 2.6, -3], [6.6, 6.6, -3], [8.4, 10.6, -2.4]], 2.5, 1); pair("back", [[2, 0, -5.6], [3.8, 5, -6], [2.4, 8.4, -6], [4, 12, -5.4]], 2.6, 1);
    pair("side", [[5.8, -4.4, 2], [8, -0.4, 2.6], [6.6, 3.6, 3.6], [8, 7.6, 3.6]], 1.8, 0.7); lock("fringe", [[-1.4, -6.4, 3.8], [1.6, -5.4, 6.6], [4.6, -3.4, 6.4], [6, 0.4, 5]], 1.9, 0.4); lock("fringe", [[-1.8, -6.2, 3.8], [-3.6, -4, 6.2], [-5.8, -0.6, 5.4]], 1.6, 0.4);
  } },
  slick: { name: "Slicked back", paint: ({ lock, pair }) => {
    for (const x of [-3.4, -1.1, 1.3, 3.6]) lock("top", [[x * 0.9, -6, 4], [x * 1.1, -9.2, 1], [x * 1.25, -7.6, -5], [x * 1.4, -1.6, -8.6]], 1.9, 0.8);
    pair("back", [[5, -5, 1.6], [6.9, -4, -2.6], [6.6, 0.4, -6.6], [7.6, 3, -8]], 1.8, 0.4); lock("back", [[0, -1, -7], [0.6, 3.4, -7.6], [0.8, 7, -9]], 2.3, 0.4); pair("back", [[3, -0.6, -6.4], [4, 3.4, -7], [5, 6.4, -8.4]], 2, 0.4);
    lock("fringe", [[1.6, -7, 4.6], [3.6, -6, 6.6], [4.2, -2.6, 6.6], [3.4, -0.6, 6.8]], 0.95, 0.3); lock("fringe", [[-1.4, -7, 4.6], [-2.6, -5.6, 6.4], [-2.4, -4, 6.8]], 0.8, 0.3); pair("side", [[5.8, -3, 1.6], [6.7, 0.6, 1.8]], 1, 0.4);
  } },
  emo: { name: "Over one eye", veil: true, cap: 0.2, paint: ({ lock, pair }) => {
    lock("fringe", [[-3.4, -6.4, 3.4], [-0.4, -5, 6.8], [3, -1.8, 7], [5, 3, 6]], 2.1, 0.5); lock("fringe", [[-3, -6.6, 3], [2.4, -5.4, 6], [5.6, -1.6, 5.4], [6.6, 4.4, 4.6]], 2, 0.4); lock("fringe", [[-3.4, -6.2, 3.8], [-1.6, -4.6, 6.8], [1.4, -1.6, 7.4], [2.6, 0.8, 7.2]], 1.5, 0.4); lock("fringe", [[-3.6, -6, 3.4], [-5.4, -3.6, 5.6], [-6.2, 0.6, 4.6]], 1.4, 0.4);
    pair("side", [[6, -3, 2], [7.2, 1.4, 2.4], [6.8, 6, 3]], 1.4, 0.4); pair("back", [[4.4, 0, -4], [6.2, 4, -4], [7.4, 7, -3.4]], 2, 0.5); lock("back", [[0, 1, -6], [0, 5.6, -6.4], [1, 8, -6]], 2.6, 0.7); lock("top", [[-2, -7, -1], [-0.4, -9.4, -2.6], [2, -9.4, -4.4]], 1.4);
  } },
  buzz: { name: "Buzz cut", shaved: true, cap: -0.55, paint: () => {} },
  topknot: { name: "Topknot", shaved: true, paint: ({ c, lock, hatted }) => {
    const { g, M, hp } = c; if (!hatted) { g.begin(1.2); g.ball(hp(0, -9, -2.4), 2.7, 2.3, 2.4, M.hair); g.begin(1.5); g.ball(hp(0, -7.2, -2.2), 1.7, 1, 1.6, M.accm); }
    lock("top", [[0, -9.6, -2.4], [1.4, -12, -3], [3.6, -12.4, -3.6]], 1.2, 0.3); lock("top", [[0, -9.4, -2.4], [-1.6, -11.6, -3], [-3, -11, -4]], 1.1, 0.3); lock("fringe", [[-2, -6.2, 4], [-4.8, -3.4, 5.8], [-5.8, 1.4, 5]], 1, 0.3); lock("fringe", [[2.4, -6.2, 4], [4.6, -4, 6], [5.6, -0.4, 5.4]], 1, 0.3);
  } },
  drills: { name: "Ringlets", cap: 0.3, paint: ({ c, lock, pair }) => {
    const { M } = c;
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const y = 1 + i * 2.9, r = 2.7 - i * 0.36; lock("back", [[s * (7.6 + 0.4 * i), y, 0.6], [s * (9 + 0.2 * i), y + 1.6, 0.4]], r, r * 0.86, i === 0 ? M.accm : M.hair); }
    pair("back", [[3, -1, -5], [4.4, 4, -5.4], [4, 7.4, -5]], 2.8, 1.4); for (const [x, tx, r] of [[-3, -5, 1.7], [-1, -1.8, 1.6], [1, 1.4, 1.6], [3, 5, 1.7]]) lock("fringe", [[x, -6.2, 4], [tx, -4, 6.8], [tx * 1.05, -1.5, 6.6]], r, 0.7); pair("side", [[6, -3.6, 2], [7.2, -0.4, 2]], 1.6, 1.2);
  } },
};
HAIR.crop = { ...HAIR.none, name: "Dyed crop" }; // the same cut, but in the colour of the hair instead of the fur
export const HAIR_OPTIONS = Object.entries(HAIR).map(([id, h]) => ({ id, name: h.name }));

export const veiled = (id: string) => !!HAIR[id]?.veil;
/** All hair of a look. Under a hat only what comes out from below it is left. */
export function hair(c: Ctx) {
  const st = HAIR[c.L.hair] ?? HAIR.none, { g, M, hp, w, p } = c, hatted = c.hat.flat, K = c.B.head;
  const lock: Tool["lock"] = (part, pts, r, tip = 0.35, mat) => {
    if (hatted && part === "top" || c.hat.hood && part !== "fringe" && !(part === "side" && r < 1.5)) return;
    let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]);
    const n = pts.length - 1, k = clamp(len / 9, 0.3, 2.6) * (part === "fringe" ? 0.45 : part === "side" ? 0.7 : 1);
    const q = pts.map((v, i): V3 => {
      const f = Math.pow(i / n, 1.35), y = hatted && part === "fringe" && i === 0 ? Math.max(v[1], -4.6) : v[1], u = hp(v[0], y, v[2]), wave = Math.sin(p.t * 0.785 + i * 1.3 + v[0]) * 0.28 * f * (0.4 + Math.abs(p.wind));
      const o: V3 = [u[0] + (w[0] * k * 1.5 + wave) * f, u[1] + (w[1] * k * 1.5) * f * (v[1] > -6 ? 1 : 0.2), u[2] + w[2] * k * 1.5 * f];
      if (o[1] > -3) o[1] = -3; return o;
    });
    g.begin(part === "fringe" ? 1.4 : part === "side" ? 1.2 : part === "top" ? 0.9 : 0.4);
    for (let i = 0; i < n; i++) {
      const a = (r + (tip - r) * (i / n)) * K, b = (r + (tip - r) * ((i + 1) / n)) * K;
      g.limb(q[i], q[i + 1], a, b, mat ?? M.hair);
    }
  };
  const pair: Tool["pair"] = (part, pts, r, tip, mat) => { lock(part, pts, r, tip, mat); lock(part, pts.map(([x, y, z]): P => [-x, y, z]), r, tip, mat); };
  // All locks together are one round head of hair with one light side and one shaded side; a single lock only shows at its edges.
  g.mass = { x: c.H[0], y: c.H[1] + c.H[2] * PITCH - 1, r: 9.6 * K, k: 0.6 };
  if (!c.hat.hood && !(hatted && c.L.hair === "buzz")) cap(c, { grow: st.cap, shaved: st.shaved });
  st.paint({ c, lock, pair, hatted }); g.mass = null;
}
