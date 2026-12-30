// A painter in the background (gfx/crew hands out the work): the same painters as in the page, the same pixels, but no
// frame ever waits for them. It keeps its own copy of the map and of the street atlas. Work is done in short slices so
// that a word from the page ("not that one any more") is heard at once.
import { chunkJob } from "./city";
import { houseMoon } from "./foothold";
import { poolJob } from "./pools";
import { takeArt } from "./streetatlas";
import type { FromHand, Task, ToHand } from "./crew";
import type { CityMap } from "../world/map";

const port = self as unknown as { postMessage(m: FromHand, move?: Transferable[]): void; onmessage: ((e: MessageEvent<ToHand>) => void) | null };
type Step = IteratorResult<void, { m: FromHand; move: Transferable[] }>;
let map: CityMap | null = null, task: Task | null = null, job: { next(): Step } | null = null, rung = false;

const bitmap = (c: HTMLCanvasElement) => (c as unknown as OffscreenCanvas).transferToImageBitmap();
function* paint(m: CityMap, t: Task): Generator<void, { m: FromHand; move: Transferable[] }, void> {
  if (t.kind === "chunk") {
    const a = yield* chunkJob(m, t.cx, t.cy), base = bitmap(a.base), emit = a.emit && bitmap(a.emit);
    return { m: { t: "chunk", no: t.no, base, emit, rough: a.rough, panes: a.panes }, move: [base, ...(emit ? [emit] : []), a.rough.buffer, a.panes.buffer] };
  }
  const p = yield* poolJob(m, t.cx, t.cy), mask = p.mask && bitmap(p.mask as HTMLCanvasElement), foam = p.foam && bitmap(p.foam as HTMLCanvasElement);
  return { m: { t: "pool", no: t.no, pool: { mask, foam, far: p.far } }, move: [p.far.buffer, ...(mask ? [mask] : []), ...(foam ? [foam] : [])] };
}

// A bell of its own: between two slices the messages of the page get their turn.
const bell = new MessageChannel();
const ring = () => { if (job && !rung) { rung = true; bell.port2.postMessage(0); } };
bell.port1.onmessage = () => {
  rung = false; if (!job || !task) return; const until = performance.now() + 10;
  try {
    do { const s = job.next(); if (s.done) { job = task = null; port.postMessage(s.value.m, s.value.move); return; } } while (performance.now() < until);
  } catch (e) { const no = task!.no; job = task = null; port.postMessage({ t: "fail", no, why: String((e as Error)?.stack ?? e) }); }
  ring();
};
port.onmessage = ({ data: m }) => {
  if (m.t === "art") { if (m.art) takeArt(...m.art); }
  else if (m.t === "moon") { houseMoon(m.on); job = task = null; }
  else if (m.t === "map") { map = m.map; job = task = null; }
  else if (m.t === "tiles") { if (map) { map.tiles = m.tiles; map.district = m.district; map.under = m.under; } job = task = null; }
  else if (m.t === "drop") { if (task?.no === m.no) job = task = null; }
  else if (map) { task = m.task; job = paint(map, m.task); ring(); }
};
port.postMessage({ t: "hello" });
