// The street props modelled and rendered in Blender (art/street), brought down to game pixels by art/street/pack.py.
// Both pictures are inlined into the bundle: the private playtest must not leave game art lying around as files.
// Until they are decoded, and for everything that is not in the atlas, the painted sprites (gfx/streetprops) stand in.
import atlasUrl from "./street/atlas.png?inline";
import glowUrl from "./street/glow.png?inline";
import groundUrl from "./street/ground.png?inline";
import boxes from "./street/atlas.json";
import type { Prop } from "../world/map";
import type { LitSprite } from "./streetprops";

type Box = [x: number, y: number, w: number, h: number, ax: number, ay: number, glows: number];
const BOX = boxes as unknown as Record<string, Box>;
const COUNT: Record<string, number> = {};
for (const k in BOX) { const kind = k.split(":")[0]; COUNT[kind] = (COUNT[kind] ?? 0) + 1; }

let art: HTMLImageElement | null = null, glow: HTMLImageElement | null = null;
// Stone by stone ground (art/street/ground.py): light and shade of one seamless tile, -1 to 1, read by the city painter.
export const TILE_PX = 120;
export const GROUND: { gravel: Float32Array | null; cobble: Float32Array | null } = { gravel: null, cobble: null };
function readGround(img: HTMLImageElement) {
  const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
  const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(img, 0, 0);
  (["gravel", "cobble"] as const).forEach((n, i) => {
    const d = x.getImageData(i * TILE_PX, 0, TILE_PX, TILE_PX).data, out = new Float32Array(TILE_PX * TILE_PX);
    for (let k = 0; k < out.length; k++) out[k] = (d[k * 4] - 128) / 127;
    GROUND[n] = out;
  });
}
export async function loadStreet() {
  const load = async (src: string) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  try { const [a, g, gr] = await Promise.all([load(atlasUrl), load(glowUrl), load(groundUrl)]); art = a; glow = g; readGround(gr); }
  catch (e) { console.warn("street atlas not loaded, using painted props", e); }
}

function cut(img: HTMLImageElement, b: Box) {
  const c = document.createElement("canvas"); c.width = b[2]; c.height = b[3];
  c.getContext("2d")!.drawImage(img, b[0], b[1], b[2], b[3], 0, 0, b[2], b[3]);
  return c;
}

export function atlasProp(p: Prop): LitSprite | null {
  if (!art || !glow) return null;
  const v = p.variant;
  const kind = p.kind === "car" && v >= 100 ? "carup" : p.kind, n = COUNT[kind];
  if (!n) return null;
  const pick = p.kind === "lamp" ? (v % 3 === 1 ? 1 : 0) : (v >= 100 ? v - 100 : v) % n;
  const b = BOX[`${kind}:${pick}`];
  if (!b) return null;
  const img = cut(art, b), emit = b[6] ? cut(glow, b) : undefined;
  // Lamps are rendered with white light; the district's colour goes on here.
  if (p.kind === "lamp" && emit) {
    const e = emit.getContext("2d")!;
    e.globalCompositeOperation = "source-atop"; e.globalAlpha = 0.85; e.fillStyle = p.light?.color ?? "#ffd690"; e.fillRect(0, 0, b[2], b[3]);
    img.getContext("2d")!.drawImage(emit, 0, 0);
    e.globalAlpha = 0.45; e.fillStyle = "#000000"; e.fillRect(0, 0, b[2], b[3]); // added on top of the lit sprite: at full strength it would burn out to white
  }
  return { img, ax: b[4], ay: b[5], emit };
}
