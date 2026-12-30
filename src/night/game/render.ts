import { iceSphere } from "../gfx/icesphere";
import { floating } from "../gfx/numbers";
import { bump } from "../gfx/bump";
import { FoeView, WINDS } from "./foeview";
import { tread, voice } from "./ears";
import { MAP_W, T, TILE, isSolidTile } from "../world/map";
import { Getaway } from "./getaway";
import { drawFallen, wash, type Fall } from "../gfx/fallen";
import type { Renderer } from "../gfx/renderer";
import { pen, pixelsOf } from "../gfx/surface";
import { settings, rumble } from "../core/settings";
import { propSprite } from "../gfx/props";
import { Crowns } from "../gfx/crowns";
import type { Appearance } from "../gfx/avatar";
import { speciesAtlas, SP_FPS, SP_ONCE, SP_FRAMES, SP_FOOT, type SpAnim, type SpeciesId } from "../gfx/species";
import { HELD, POINTS, pitchOf, tipOf } from "../gfx/aimpose";
import { gazeOf } from "./gaze";
import { lookOf } from "../gfx/look";
import type { Look } from "../gfx/hero";
import { foeSprite, type FoeSprite } from "../gfx/enemies";
import { clockworkPose } from "../gfx/clockworkart";
import { BOSSES } from "./bossdefs";
import { KETTLE_MARK } from "./late";
import { iced } from "../gfx/ice";
import { bossRig, type BossRig } from "../gfx/bossrig";
import { FireRing } from "../gfx/firering";
import { AirArt, airOf, edgeTint, powerCut } from "../gfx/airart";
import { mechanicArt, mechanicLights } from "../gfx/mechanicart";
import { Omens } from "../gfx/omens";
import { gem, pickupSprite, shotSprite, droneSprite, shrineSprite, ufoSprite, handSprite } from "../gfx/fx";
import { glowOf, underMoon } from "../gfx/streetatlas";
import { EXFIL_CHANNEL, EXFIL_RADIUS, pickupLife } from "./run";
import { ULTIMATES } from "./ultimates";
import { pigeon, dropping, glitterBomb, slipper, discoBall, scooter, plug, rotated, splat, glitterPatch, hotSauce, pizzaSlice, iceCube, fridge, peasBag, ART, contract, hairspray, cardboardBox } from "../gfx/fun";
import { drawBeam } from "../gfx/beams";
import { Scars } from "../gfx/scars";
import { Breeze, type Walker } from "../gfx/breeze";
import { Front } from "../gfx/front";
import { Paces, Steam } from "../gfx/steam";
import { ramp, fxFrames, blastFx, ringFx, flashFx, drawSweep, cutFx, twinkle, puffFx, pixelRing, iceSheet, scorch } from "../gfx/fxbook";
import { ECHO, ECHO_UP, echoFx, finder, flareFx } from "../gfx/flare";
import { pixArc, pixBand, pixEllipse, pixLine, pixOval, pixPath, pixPoly, pixShock } from "../gfx/pixline";
import { duck, seed, turret, bladeWave, flame, blaze, puff, snowflake } from "../gfx/vfx";
import { Glints } from "../gfx/glints";
import { HourDial } from "../gfx/hourdial";
import { Veil } from "../gfx/veil";
import { Pix } from "../gfx/pixel";
import { buildingLights } from "../gfx/city";
import { laid } from "../gfx/mosaics";
import { BELOW, CLIMBS, PLAIN, Tone } from "../gfx/tone";
import { fang, slab, Warnings } from "../gfx/warnings";
import { Weather } from "../gfx/weather";
import { Moonlight, rgb01 } from "../gfx/moonlight";
import { Ambience } from "../gfx/ambience";
import { dressLights, dressObjects, fireObjects } from "../gfx/divedress";
import { CityDress, breath } from "../gfx/citydress";
import { mix } from "../gfx/pixel";
import { Hits, type Stance } from "../gfx/hits";
import { Panes, type Pane } from "../gfx/panes";
import { drawRival, rivalGround, rivalLights, rivalObjects, rivalWords } from "../gfx/rivalart";
import { abilityGround, abilityLights, abilityObjects, abilityOver, abilityPose, wings } from "../gfx/abilityart";
import { palGlow, palGround, palLights, palObjects } from "../gfx/palart";
import { missionGround, missionLights, missionObjects, missionTargets, missionWords } from "../gfx/missionart";
import { radioSigns } from "../gfx/objart";
import { deedGround, deedLights, deedObjects, deedPointer, deedWords } from "../gfx/deedart";
import { diveGlow, diveGround, diveLights, diveObjects, lift } from "../gfx/diveart";
import { barLights, drawBars } from "../gfx/barrierart";
import { newPose } from "./newfoes";
import { crossGlow, crossGround, crossLights, crossObjects, crossTargets } from "../gfx/bellart";
import { TOWER_NIGHT, towerFront, towerGlow, towerGround, towerLights, towerObjects, towerShine, towerView } from "../gfx/towerart";
import { markGlow, markGround, markLights, markObjects } from "../gfx/markart";
import { clawObjects, eliteMarks, streetGlow, streetGround, streetLights, streetObjects } from "../gfx/streetart";
import { ELEMENT_COLOR, ENEMIES } from "../data/content";
import type { GpuLight } from "../gfx/gpu";
import type { Prop } from "../world/map";
import { Hop, softness } from "../world/low";
import type { Run } from "./run";
import type { Ally, Enemy, Shot } from "./types";

// Colour stages for the breath, from the mouth outward: white-hot, bright, element, deep, dark, smoke; then the ink
// for the outline (Tollan-style painted flames: opaque, dark-edged, with a bright core).
const BREATH_PAL = [
  ["#ffffff", "#fff2a0", "#ffc23a", "#ff7a1a", "#d8301a", "#4a2a2a", "#5a140a"],
  ["#ffffff", "#e8fbff", "#9ae8ff", "#4ab0f0", "#2a5ab0", "#3a4a6a", "#14285a"],
  ["#ffffff", "#f0e0ff", "#c39bff", "#8a4aff", "#5a1ab0", "#2a1a4a", "#2a0e4a"],
  ["#ffffff", "#f0ffb0", "#b8ff6a", "#5ad83a", "#2a8a2a", "#2a3a2a", "#0e3a12"],
  ["#ffffff", "#ffe0f8", "#ff8ae8", "#ff4fd8", "#b02ae0", "#3a1a4a", "#3a0a4a"], // hellfire (evolved Smoker)
];
/** Skills that turn round whoever plays them, whatever the ground is like. */
const ROUND_HIM = new Set<string>(["coldshoulder", "drones", "snowglobe", "spraycan", "thunderdome"]);
// Crisp shaded pixel puffs (lit top-left, darker rim) so the fire reads as painted pixel art, not a blur.
const balls = new Map<string, HTMLCanvasElement>();
function pixBall(base: string, light: string, shade: string, rad: number) {
  const key = `${base}${light}${shade}${rad}`;
  let b = balls.get(key);
  if (b) return b;
  const n = rad * 2 + 2, p = new Pix(n, n);
  p.ball(n / 2, n / 2, rad, rad * 0.9, base, light, shade);
  b = p.canvas();
  balls.set(key, b);
  return b;
}
// A flame tongue pointing along +x: a round shaded head with a tapered tail behind it, outlined in the darker
// shade, so the breath is made of licking flames rather than round puffs.
function tongue(base: string, light: string, shade: string, rad: number, ink: string) {
  const key = `t${base}${light}${shade}${rad}${ink}`;
  let b = balls.get(key);
  if (b) return b;
  const w = rad * 5 + 3, h = rad * 2 + 3, cx = w - rad - 2, cy = h / 2, p = new Pix(w, h);
  p.poly([[1, cy], [cx, cy - rad * 0.7], [cx, cy + rad * 0.7]], shade);
  p.poly([[rad + 2, cy], [cx, cy - rad * 0.4], [cx, cy + rad * 0.4]], base);
  p.ball(cx, cy, rad, rad * 0.7, base, light, shade);
  if (rad >= 3) p.ball(cx + rad * 0.2, cy - rad * 0.15, rad * 0.45, rad * 0.4, light, "#ffffff", light);
  // A dark lick inside the tail and a dark outline give the painted look.
  if (rad >= 3) p.line(rad + 2, cy + 1, cx - rad * 0.5, cy + rad * 0.35, shade);
  p.outline(ink);
  b = p.canvas();
  balls.set(key, b);
  return b;
}
const blobs = new Map<string, HTMLCanvasElement>();
function softBlob(color: string, size: number) {
  let b: HTMLCanvasElement | undefined;
  // Three flat steps of light with hard edges, painted at the size it is shown at: no dots, and never blown up.
  const n = Math.max(4, Math.round(size / 4) * 4), key = `${color}${n}`; b = blobs.get(key); if (b) return b;
  b = document.createElement("canvas"); b.width = b.height = n; const g = pen(b), h = n / 2; g.fillStyle = color;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = Math.hypot(x + 0.5 - h, y + 0.5 - h) / h; if (d < 0.95) { g.globalAlpha = d < 0.38 ? 1 : d < 0.66 ? 0.5 : 0.2; g.fillRect(x, y, 1, 1); } }
  blobs.set(key, b);
  return b;
}
const AMBIENT = ["#626a98", "#58608e", "#5a6a8a", "#56708e", "#66658a"];
// A shot's halo: flat steps of its colour rather than a soft radial gradient.
const halos = new Map<string, HTMLCanvasElement>();
function pixHalo(color: string) {
  let b = halos.get(color);
  if (b) return b;
  b = document.createElement("canvas"); b.width = b.height = 24;
  const g = pen(b);
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) {
    const d = Math.hypot(x + 0.5 - 12, y + 0.5 - 12);
    if (d < 10.5) { g.fillStyle = color; g.globalAlpha = d < 5 ? 1 : d < 7.8 ? 0.5 : 0.2; g.fillRect(x, y, 1, 1); }
  }
  halos.set(color, b);
  return b;
}
type Drawable = { y: number; draw: () => void };
type LightSrc = { x: number; y: number; r: number; color: string; a?: number; own?: boolean; h?: number };

function hueHex(h: number) {
  const f = (n: number) => { const k = (n + h / 30) % 12, v = 0.65 - 0.35 * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, "0"); };
  return `#${f(0)}${f(8)}${f(4)}`;
}
// Class colours for dash afterimages.
const TRAIL: Record<string, string> = { cat: "#ffd25c", bear: "#ff5a5a", bunny: "#9ae8ff", devil: "#ff6a2a", frog: "#8cf05a", robot: "#5ad8ff", alien: "#5af0ff", dog: "#ffb04a", human: "#c39bff", dragon: "#5ad8a0", zombie: "#8cf05a", bull: "#ff4a3a" };
const tintCache = new Map<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
function tinted(img: HTMLCanvasElement, col: string) {
  let m = tintCache.get(img);
  if (!m) tintCache.set(img, (m = new Map()));
  let cv = m.get(col);
  if (!cv) {
    cv = document.createElement("canvas"); cv.width = img.width; cv.height = img.height;
    const c = pen(cv); c.drawImage(img, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height);
    m.set(col, cv);
  }
  return cv;
}
/** A figure with a dark rim two pixels wide, as one picture: faded in as a whole it never turns dark on the way. */
const rimCache = new WeakMap<HTMLCanvasElement, HTMLCanvasElement>();
function rimmed(img: HTMLCanvasElement) {
  let cv = rimCache.get(img); if (cv) return cv;
  cv = document.createElement("canvas"); cv.width = img.width + 4; cv.height = img.height + 4; const c = pen(cv), dark = tinted(img, "#07050d");
  for (const [x, y] of [[2, 0], [-2, 0], [0, 2], [0, -2], [1, 1], [-1, 1], [1, -1], [-1, -1]]) c.drawImage(dark, x + 2, y + 2);
  c.drawImage(img, 2, 2); rimCache.set(img, cv); return cv;
}
/** Only the line round a figure, one pixel wide and one pixel away from it, in one colour. Two pixels larger on every side. */
const edgeCache = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement>>();
function edged(img: HTMLCanvasElement, col: string) {
  let m = edgeCache.get(img); if (!m) edgeCache.set(img, (m = new Map())); let cv = m.get(col); if (cv) return cv;
  const W = img.width + 4, H = img.height + 4, src = pixelsOf(img), on = (x: number, y: number) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && src[(y - 2) * img.width + x - 2] >>> 24 > 127, p = new Pix(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) p.set(x, y, col);
  cv = p.canvas(); m.set(col, cv); return cv;
}
/** A shot of the other side, turned in 16 steps: a lighter picture, a red edge, a dark one outside it. */
const threats = new Map<string, HTMLCanvasElement>();
function threat(kind: string, angle: number) {
  const step = ((Math.round((angle / (Math.PI * 2)) * 16) % 16) + 16) % 16, key = `${kind}:${step}`; let cv = threats.get(key); if (cv) return cv;
  const img = rotated(kind === "wave" ? bladeWave() : shotSprite(kind), `foe-${kind}`, angle), w = img.width, src = pixelsOf(img), W = w + 4, H = img.height + 4, p = new Pix(W, H), on = (x: number, y: number) => x >= 2 && y >= 2 && x < W - 2 && y < H - 2 && src[(y - 2) * w + x - 2] >>> 24 > 127;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (on(x, y)) { const v = src[(y - 2) * w + x - 2], up = (q: number) => Math.round(q + (255 - q) * 0.35), r = v & 255, g = (v >> 8) & 255, b = (v >> 16) & 255; p.set(x, y, Math.max(r, g, b) < 60 ? "#5a1420" : `#${((up(r) << 16) | (up(g) << 8) | up(b)).toString(16).padStart(6, "0")}`); }
    else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) p.set(x, y, "#ff4058");
    else { let near = false; for (let j = -2; j <= 2 && !near; j++) for (let i = -2; i <= 2; i++) if (Math.abs(i) + Math.abs(j) <= 2 && on(x + i, y + j)) { near = true; break; } if (near) p.set(x, y, "#1c0612"); }
  }
  cv = p.canvas(); threats.set(key, cv); return cv;
}
// A ground shadow in hard pixels: a flat ellipse, darker in the middle.
const shadowCache = new Map<number, HTMLCanvasElement>();
function pixelShadow(rx: number) {
  let cv = shadowCache.get(rx);
  if (cv) return cv;
  const ry = Math.max(2, Math.round(rx * 0.38));
  cv = document.createElement("canvas"); cv.width = rx * 2 + 1; cv.height = ry * 2 + 1;
  const c = pen(cv);
  for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
    const e = (x / rx) ** 2 + (y / ry) ** 2;
    if (e > 1) continue;
    c.fillStyle = e < 0.45 ? "#0b0c16a0" : "#0b0c1666"; c.fillRect(x + rx, y + ry, 1, 1);
  }
  shadowCache.set(rx, cv);
  return cv;
}

/** Which picture of its move a dweller of the lower floors shows; -1 while it walks. */
function dwellerPose(e: Enemy) {
  if (e.kind === "kettle") return e.state === 1 ? (e.t > 0.7 ? 0 : 1 + (Math.floor(e.t * 16) & 1)) : e.state === 3 ? 3 : -1;
  if (e.kind === "guest") return e.state === 1 ? (e.t > 0.45 ? 0 : 1) : e.state === 2 ? 2 : e.state === 3 ? (e.t > 0.45 ? 2 : 3) : -1;
  if (e.kind === "conductor") return e.state === 1 ? (e.t > 0.9 ? 0 : 1 + (Math.floor(e.t * 8) & 1)) : e.state === 2 ? 3 : -1;
  const n = newPose(e); if (n >= 0) return n;
  return Math.max(-1, clockworkPose(e)); // the Tower's own
}
const POPS = 60; // above so many enemies on screen the short pop is enough
const FALLS = 3.6, FALL_COST: Record<string, number> = { fire: 0.09, toxic: 0.07, frost: 0.03, hit: 0.005 }; // and so many milliseconds of long falls at once (measured 25.12.): 40 may burn or 50 melt, whoever burns beyond that gets the short one, too
/** How far the picture stands off, `t` seconds after a blow in the direction (x, y): out, back, and out. Up to four pixels. */
export function kick(j: { t: number; x: number; y: number }, power: number): [number, number] {
  if (power <= 0) return [0, 0];
  const swing = Math.cos(j.t * 58) * 3.6 * power, n = Math.floor(j.t * 30), side = (((n * 7919) % 13) / 13 - 0.46) * 2.4 * power;
  return [j.x * swing - j.y * side, j.y * swing + j.x * side];
}
export class RunView {
  private jolt = { t: 9, x: 0, y: 1, was: 0 };
  private foes = new FoeView();
  private hits = new Hits(); private stance: Stance = { ax: 0, ay: 0, w: 0, reach: 0, high: 0, scale: 1, lift: 0, seen: true };
  lowFx = false; // set by the frame loop on slow devices
  private lastHurt = 0;
  private lastUlt = 0;
  private buckets = new Map<number, Prop[]>();
  private staticLights: LightSrc[] = [];
  private weather = new Weather("clear"); private moonlight = new Moonlight(); private scars = new Scars((x, y) => this.firm(x, y));
  private firm(x: number, y: number) { const t = this.run.map.tiles[Math.floor(y / TILE) * MAP_W + Math.floor(x / TILE)]; return t !== undefined && !isSolidTile(t); }
  private tone: Tone | null = null;
  private warnings = new Warnings();
  private amb = new Ambience();
  private steam: Steam | null = null; private paces = new Paces();
  private panes = new Panes(); private glass = (p: Pane) => this.hits.glass(p.x + p.w / 2, p.foot, p.foot - p.y - p.h / 2, p.w);
  private front = new Front(); private breeze = new Breeze(); private knock = (x: number, y: number) => this.breeze.knock(x, y); private crowd: Walker[] = []; private feet: Walker = { x: 0, y: 0 };
  private dress: CityDress | null = null; // The Depths have their own
  private quiet = 1; // 0 while a room of The Depths is being fought over
  private t = 0;
  private fire = new FireRing(); private air = new AirArt(); private omens = new Omens();
  private pAnim: SpAnim = "idle"; private pStart = 0; private stillT = 0; private lastCast = 0; private atkStart = -9;
  // Dragon breath as a real flamethrower (owner 26.10.: "fire like in Tollan"): a stream of glowing puffs that
  // leave the mouth white-hot and cool through yellow, orange and red into smoke. Cosmetic only.
  private crowns = new Crowns();
  private shine: [HTMLCanvasElement, number, number, number?, number?][] = []; // lit parts of props, structures and events, added over the night
  private flames: { x: number; y: number; vx: number; vy: number; t: number; max: number; R: number; big: number; pal: string[] }[] = [];
  private lean = { x: 0, y: 0 }; // how far the view leans towards a boss
  private eye: { x: number; y: number } | null = null; // the camera of the Tower, which leans instead of following
  showPlayer = true;
  // Cosmetic only: the player's avatar dressed in the class outfit. Null falls back to the class sprite.
  look: Appearance | null = null;
  private brokenIn = new WeakSet<object>(); // cells whose new floor is already painted
  /** The van and the lifts, and whoever leaves with them. */
  private ride: Getaway;
  constructor(private run: Run, private r: Renderer) { this.ride = new Getaway(run, r); this.enterMap(); this.foes.tells = (e) => { if (run.sound && r.onScreen(e.x, e.y, 0)) voice(run.sound, "wind", e); }; }
  /** Also called when the player drops to the next floor of The Depths. */
  enterMap() {
    const { run, r } = this;
    this.ride.clear(); this.buckets.clear(); this.flames = []; this.eye = null; this.lean = { x: 0, y: 0 };
    if (!run.map.dive && !run.map.tower && !run.map.baked) run.map.motifs ??= laid(run.map);
    r.setMap(run.map);
    for (const p of run.map.props) {
      const k = Math.floor(p.y / 256) * 1000 + Math.floor(p.x / 256);
      (this.buckets.get(k) ?? this.buckets.set(k, []).get(k)!).push(p);
    }
    this.staticLights = [...run.map.lights.map((l) => ({ ...l })), ...buildingLights(run.map)];
    this.weather = new Weather(run.sky); this.moonlight = new Moonlight(); this.scars = new Scars((x, y) => this.firm(x, y)); this.panes = new Panes(); this.tone = new Tone(run.sky, run.map.tower ? CLIMBS : run.map.dive ? BELOW : undefined);
    this.steam = run.map.dive || run.map.tower ? null : new Steam(run.map);
    this.dress = run.map.dive || run.map.tower ? null : new CityDress(run.map, [run.map.spawn, ...run.marks.list, ...run.objectives, ...run.street.claws]);
  }

  // ---------------------------------------------------------------- painted effects (owner's Tollan reference, 26.10.)
  // A comet: a dark-edged fire head with a white-hot core and a tail of licking flame tongues behind it.
  private comet(x: number, y: number, vx: number, vy: number, rad: number, t: number, pal = 0) {
    const c = this.r.ctx, ox = this.r.ox, oy = this.r.oy, P = BREATH_PAL[pal] ?? BREATH_PAL[0];
    const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, ang = Math.atan2(vy, vx);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.25;
    { const b = softBlob(P[2], rad * 8); c.drawImage(b, Math.round(x - ox) - (b.width >> 1), Math.round(y - oy) - (b.height >> 1)); }
    c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    for (let i = 4; i >= 1; i--) {
      const k = i / 5, rr = Math.max(1, Math.round(rad * (1 - k * 0.6))), wob = Math.sin(t * 28 + i * 1.7) * rad * 0.35;
      const tx = x - ux * rad * i * 1.3 - uy * wob, ty = y - uy * rad * i * 1.3 + ux * wob;
      const img = tongue(P[Math.min(4, 1 + i)], P[i], P[Math.min(5, 2 + i)], rr, P[6]);
      c.save(); c.translate(Math.round(tx - ox), Math.round(ty - oy)); c.rotate(ang + wob * 0.05); c.drawImage(img, -img.width + rr + 2, -img.height / 2); c.restore();
    }
    const head = pixBall(P[1], P[0], P[3], Math.max(2, Math.round(rad)));
    c.drawImage(head, Math.round(x - ox - head.width / 2), Math.round(y - oy - head.height / 2));
  }
  // A ring of fire: flame tongues standing around the wave front, licking along it as it spins.
  private fireRing(x: number, y: number, rad: number, a: number, big: boolean) {
    const c = this.r.ctx, ox = this.r.ox, oy = this.r.oy, P = BREATH_PAL[0];
    const n = Math.max(14, Math.min(90, Math.round(rad * 0.8))), spin = this.t * 2.2;
    // Burning band under the tongues: a baked pixel ring (gfx/fxbook), no anti-aliased strokes.
    const band = pixelRing("#ff7a1a", rad + (big ? 6 : 4), big ? 10 : 7);
    c.globalAlpha = Math.min(1, a * 1.2) * this.veil.now;
    c.drawImage(band, Math.round(x - ox - band.width / 2), Math.round(y - oy - band.height / 2));
    c.globalCompositeOperation = "source-over"; c.globalAlpha = Math.min(1, a * 1.6) * this.veil.now;
    const stage = a > 0.35 ? 0 : 1;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + spin, fx = x + Math.cos(th) * rad, fy = y + Math.sin(th) * rad * 0.72;
      const rr = Math.max(3, Math.round((big ? 9 : 7) * (0.6 + ((i * 37) % 10) / 15) * (0.7 + a * 0.5)));
      const img = tongue(P[stage + 2], P[stage + 1], P[stage + 3], rr, P[6]);
      // Standing flames that lean with the spin, so the wall of fire whirls as it rolls out.
      c.save(); c.translate(Math.round(fx - ox), Math.round(fy - oy)); c.rotate(-Math.PI / 2 + Math.cos(th) * 0.5 + Math.sin(this.t * 14 + i) * 0.2);
      c.drawImage(img, -img.width + rr + 2, -img.height / 2); c.restore();
    }
    c.globalAlpha = 1;
  }
  // A sphere of ice splinters and wind streaks turning around a centre; denser with every level.
  private iceSphere(x: number, y: number, rad: number, level: number) { iceSphere(this.r.ctx, x - this.r.ox, y - this.r.oy, rad, level, this.t); }
  // A bass wave: thick front, two fading echoes behind it, and music notes riding the front.
  private bassRing(x: number, y: number, rad: number, a: number, w: number, color: string, big: boolean) {
    const c = this.r.ctx, ox = this.r.ox, oy = this.r.oy;
    // Front and two echoes as baked pixel rings (gfx/fxbook).
    const ring = (rr: number, lw: number, al: number) => { const img = pixelRing(color, rr, lw); c.globalAlpha = al * this.veil.now; c.drawImage(img, Math.round(x - ox - img.width / 2), Math.round(y - oy - img.height / 2)); };
    ring(rad, w * (0.6 + a), Math.min(1, a * 1.5));
    ring(rad * 0.84, w * 0.5, a * 0.5);
    ring(rad * 0.68, w * 0.3, a * 0.3);
    c.globalCompositeOperation = "source-over";
    const n = big ? 10 : 6;
    for (let i = 0; i < n; i++) {
      const th = (i / n) * Math.PI * 2 + this.t * 0.8, nx = Math.round(x - ox + Math.cos(th) * rad), ny = Math.round(y - oy + Math.sin(th) * rad * 0.72 - 4 - Math.sin(this.t * 10 + i) * 2);
      c.globalAlpha = Math.min(1, a * 2) * this.veil.now;
      c.fillStyle = "#1a2a12"; c.fillRect(nx - 3, ny - 1, 5, 4); c.fillRect(nx + 1, ny - 8, 2, 8);
      c.fillStyle = i % 2 ? "#e8ff9a" : color; c.fillRect(nx - 2, ny, 3, 2); c.fillRect(nx + 1, ny - 7, 1, 7); c.fillRect(nx + 2, ny - 7, 2, 2);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "screen";
  }
  // Character junk shots (gfx/fun ART): lobbed things arc, dropped things fall straight, spinners spin, the rest point
  // where they fly. A few have no sprite: the laser pointer's dot and smoke rings are drawn here.
  // ---- Projectile juice (owner 13.11.: "like the professional roguelikes"). Everything a Stray throws pops into
  // being, sheds sparks as it flies and goes out with a burst and a ring. All of it lives in the view: the run
  // never sees it, so replays stay exact.
  private jk = new Map<Shot, { x: number; y: number; col: string; f: number; e: number; big: number }>();
  private bits: { x: number; y: number; vx: number; vy: number; g: number; life: number; max: number; col: string; size: number; ring?: number }[] = [];
  private jf = 0; private jt = 0;
  private burst(x: number, y: number, col: string, n: number, speed: number, ring = 0) {
    if (this.bits.length > 500) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.7, v = speed * (0.45 + Math.random() * 0.75), life = 0.22 + Math.random() * 0.22;
      this.bits.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - speed * 0.25, g: speed * 2.2, life, max: life, col: i % 3 === 0 ? "#ffffff" : col, size: i % 4 === 0 ? 2 : 1 });
    }
    if (ring) this.bits.push({ x, y, vx: 0, vy: 0, g: 0, life: 0.24, max: 0.24, col, size: 1, ring });
  }
  private juice() {
    const { r } = this, c = r.ctx, dt = Math.max(0, Math.min(0.05, this.t - this.jt));
    this.jt = this.t;
    // Whatever was flying last frame and is gone now has hit something or landed.
    for (const [s, st] of this.jk) {
      if (st.f === this.jf) continue;
      this.jk.delete(s);
      if (!this.lowFx && r.onScreen(st.x, st.y, 0)) this.burst(st.x, st.y, st.col, 7 + st.big * 4, 46 + st.big * 26, 7 + st.big * 6);
    }
    this.jf++;
    if (!this.bits.length) return;
    c.globalCompositeOperation = "lighter";
    for (const b of this.bits) {
      b.life -= dt; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += b.g * dt; b.vx *= 1 - 3 * dt;
      const k = Math.max(0, b.life / b.max), X = Math.round(b.x - r.ox), Y = Math.round(b.y - r.oy);
      if (b.ring) { const img = pixelRing(b.col, Math.max(2, b.ring * (1.25 - k)), k > 0.5 ? 2 : 1); c.globalAlpha = k; c.drawImage(img, X - (img.width >> 1), Y - (img.height >> 1)); continue; }
      c.globalAlpha = Math.min(1, k * 1.6); c.fillStyle = b.col;
      c.fillRect(X, Y, b.size, b.size);
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    this.bits = this.bits.filter((b) => b.life > 0);
  }
  private drawJunk(s: Shot) {
    const c = this.r.ctx, ox = this.r.ox, oy = this.r.oy, X = (x: number) => Math.round(x - ox), Y = (y: number) => Math.round(y - oy);
    if (s.art === "dot") {
      const p = 0.7 + Math.sin(s.t * 30) * 0.3;
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.5 * p; c.drawImage(this.r.glow("#ff2a3a", 10), X(s.x) - 10, Y(s.y) - 10);
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      c.fillStyle = "#ff3a4a"; c.fillRect(X(s.x) - 2, Y(s.y) - 1, 4, 2); c.fillRect(X(s.x) - 1, Y(s.y) - 2, 2, 4); c.fillStyle = "#ffe0e0"; c.fillRect(X(s.x), Y(s.y), 1, 1);
      return;
    }
    if (s.art === "smokering") {
      const k = Math.min(1, s.t / 0.3), fade = Math.min(1, s.life * 2);
      const img = pixelRing(s.evo ? "#ff8a4a" : "#c8c8d4", Math.max(4, Math.round(s.r)), 3, 0.55);
      c.globalAlpha = 0.85 * k * fade; c.drawImage(img, X(s.x) - Math.round(img.width / 2), Y(s.y) - Math.round(img.height / 2));
      const inner = pixelRing("#8a8a9a", Math.max(3, Math.round(s.r * 0.75)), 1, 0.55);
      c.globalAlpha = 0.5 * k * fade; c.drawImage(inner, X(s.x) - Math.round(inner.width / 2), Y(s.y - 1) - Math.round(inner.height / 2));
      c.globalAlpha = 1;
      return;
    }
    if (s.art?.startsWith("word:")) {
      // Diss Track: the bar itself flies, chunky yellow letters with an ink outline.
      const w = s.art.slice(5), x = X(s.x), y = Y(s.y);
      c.font = "bold 9px monospace"; c.textAlign = "center"; c.textBaseline = "middle";
      c.fillStyle = "#16121f"; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.fillText(w, x + dx, y + dy);
      c.fillStyle = s.t % 0.2 < 0.1 ? "#ffd25c" : "#fff6a0"; c.fillText(w, x, y);
      c.textAlign = "left"; c.textBaseline = "alphabetic";
      return;
    }
    if (s.art === "shardbit") { c.fillStyle = "#f6f6fa"; c.fillRect(X(s.x) - 1, Y(s.y) - 1, 3, 2); c.fillStyle = "#3a6ad0"; c.fillRect(X(s.x) + 1, Y(s.y), 1, 1); return; }
    if (s.art === "chest" || s.art === "box") {
      const img = s.art === "chest" ? pickupSprite("chest") : cardboardBox(false), sc = s.scale ?? 1;
      c.fillStyle = "#0006"; c.fillRect(X(s.x) - 8, Y(s.drop ? s.ty ?? s.y : s.y + 6), 16, 2);
      c.drawImage(img, X(s.x) - Math.round((img.width * sc) / 2), Y(s.y) - Math.round((img.height * sc) / 2), Math.round(img.width * sc), Math.round(img.height * sc));
      return;
    }
    if (s.art === "drop") {
      c.fillStyle = "#16121f"; c.fillRect(X(s.x) - 3, Y(s.y) - 3, 6, 7);
      c.fillStyle = "#3a8ad8"; c.fillRect(X(s.x) - 2, Y(s.y) - 1, 4, 4); c.fillStyle = "#7ad8ff"; c.fillRect(X(s.x) - 2, Y(s.y) - 2, 3, 4); c.fillRect(X(s.x) - 1, Y(s.y) - 3, 2, 1); c.fillStyle = "#e8faff"; c.fillRect(X(s.x) - 1, Y(s.y) - 1, 1, 2);
      return;
    }
    if (s.art === "duckmine") {
      // A rubber duck sitting on the street with a blinking red light: armed.
      const img = duck(0, false);
      c.fillStyle = "#0006"; c.fillRect(X(s.x) - 5, Y(s.y + 5), 10, 2);
      c.save(); c.translate(X(s.x), Y(s.y)); if (s.vx < 0) c.scale(-1, 1); c.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2)); c.restore();
      if (Math.floor(s.t * 3) % 2 === 0) { c.fillStyle = "#ff3a3a"; c.fillRect(X(s.x), Y(s.y) - Math.round(img.height / 2) - 2, 2, 2); }
      return;
    }
    const make = ART[s.art ?? ""];
    if (!make) return;
    let img = make(Math.floor(s.t * 10));
    const k = s.flight ? Math.min(1, s.t / s.flight) : 0, arc = s.flight && !s.drop ? Math.sin(k * Math.PI) * 36 : 0;
    const ground = s.drop ? s.ty ?? s.y : s.y + 6;
    c.fillStyle = "#0006"; const sw = Math.round(img.width * 0.35 * (s.drop ? 0.4 + k * 0.6 : 1)); c.fillRect(X(s.x) - sw, Y(ground), sw * 2, 2);
    // It pops into being: small, a touch too big, then its own size.
    const born = Math.min(1, s.t / 0.14), sc = (s.scale ?? 1) * (0.55 + 0.45 * born + 0.28 * Math.sin(born * Math.PI));
    // Review 13.11.: the Strays' own projectiles flew without any light of their own. An elemental one now carries a
    // halo in its element's colour, and anything fast drags two fading afterimages behind it.
    const elc = s.el ? ELEMENT_COLOR[s.el] : null, sp = Math.hypot(s.vx, s.vy);
    if (!this.lowFx && elc) {
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.42 + 0.1 * Math.sin(s.t * 14);
      c.drawImage(pixHalo(elc), X(s.x) - 12, Y(s.y - arc) - 12);
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    }
    if (!this.lowFx) {
      const col = elc ?? "#fff2c8", big = Math.min(2, Math.max(0, (img.width - 12) / 14));
      let st = this.jk.get(s);
      if (!st) { this.jk.set(s, (st = { x: s.x, y: s.y - arc, col, f: this.jf, e: 0, big })); if (s.t < 0.2) this.burst(s.x, s.y - arc, col, 5, 34); }
      st.x = s.x; st.y = s.y - arc; st.f = this.jf;
      // sparks shed along the way
      if ((sp > 60 || s.flight) && this.t - st.e > 0.045 && this.bits.length < 420) {
        st.e = this.t;
        const life = 0.26 + Math.random() * 0.14;
        this.bits.push({ x: s.x + (Math.random() - 0.5) * 4, y: s.y - arc + (Math.random() - 0.5) * 4, vx: -s.vx * 0.12 + (Math.random() - 0.5) * 14, vy: -s.vy * 0.12 - 6, g: elc ? -20 : 40, life, max: life, col: Math.random() < 0.3 ? "#ffffff" : col, size: Math.random() < 0.25 ? 2 : 1 });
      }
    }
    if (s.spin === 0) {
      c.save(); c.translate(X(s.x), Y(s.y - arc)); if (s.vx < 0) c.scale(-1, 1);
      c.drawImage(img, Math.round((-img.width / 2) * sc), Math.round((-img.height / 2) * sc), Math.round(img.width * sc), Math.round(img.height * sc)); c.restore();
      return;
    }
    const ang = s.spin !== undefined ? s.spin * s.t : Math.atan2(s.vy, s.vx);
    img = rotated(img, `j${s.art}${Math.floor(s.t * 10) & 1}`, ang);
    const w = Math.round(img.width * sc), h = Math.round(img.height * sc);
    if (!this.lowFx && !s.flight && !s.drop && sp > 90) {
      for (const k of [2, 1]) { c.globalAlpha = 0.34 / k; c.drawImage(img, X(s.x - s.vx * 0.028 * k) - (w >> 1), Y(s.y - s.vy * 0.028 * k) - (h >> 1), w, h); }
      c.globalAlpha = 1;
    }
    c.drawImage(img, X(s.x) - (w >> 1), Y(s.y - arc) - (h >> 1), w, h);
  }

  // A snow globe: a crisp shaded glass ball with snow inside and a white glint.
  private globe(x: number, y: number, rad: number) {
    const c = this.r.ctx, img = pixBall("#9ae8ff", "#e8faff", "#2a5ab0", rad);
    c.globalAlpha = 1; c.drawImage(img, Math.round(x - this.r.ox - img.width / 2), Math.round(y - this.r.oy - img.height / 2));
    const glint = pixBall("#ffffff", "#ffffff", "#bfe8ff", Math.max(1, Math.round(rad * 0.3)));
    c.drawImage(glint, Math.round(x - this.r.ox - rad * 0.45 - glint.width / 2), Math.round(y - this.r.oy - rad * 0.45 - glint.height / 2));
    c.fillStyle = "#ffffff";
    for (let i = 0; i < 3; i++) { const a = this.t * 2 + i * 2.1; c.fillRect(Math.round(x - this.r.ox + Math.cos(a) * rad * 0.5), Math.round(y - this.r.oy + Math.sin(a * 1.3) * rad * 0.4), 1, 1); }
  }
  // A glossy puddle: dark rim, deep and bright water, white glints and a ripple; it wobbles a little.
  private puddle(x: number, y: number, rad: number, fade: number, t: number) {
    const c = this.r.ctx, X = x - this.r.ox, Y = y - this.r.oy;
    // A baked pixel ice sheet (gfx/fxbook) with cracks and gloss, a glint that travels across it, and a ripple ring.
    const img = iceSheet(rad);
    c.globalAlpha = Math.min(1, fade * 1.1);
    c.drawImage(img, Math.round(X - img.width / 2), Math.round(Y - img.height / 2));
    const g = (t * 0.6) % 1, gx = Math.round(X - rad * 0.6 + g * rad * 1.2), gy = Math.round(Y - rad * 0.25 + g * rad * 0.2);
    c.globalAlpha = fade * Math.sin(g * Math.PI); c.fillStyle = "#ffffff"; c.fillRect(gx, gy, 2, 1); c.fillRect(gx + 1, gy - 1, 1, 3);
    const rip = (t * 0.8) % 1, ring = pixelRing("#e8faff", Math.max(4, rad * 0.8 * rip), 1);
    c.globalAlpha = fade * (1 - rip) * 0.7;
    c.drawImage(ring, Math.round(X - ring.width / 2), Math.round(Y - ring.height / 2));
    c.globalAlpha = 1;
  }
  // A laser: wide soft halo, a flickering coloured body, a white-hot core and glowing ends.
  private drawBreath(sk: { level: number; evo: boolean; data: number[] }, dt: number, former = false) {
    const { run, r } = this, c = r.ctx, ox0 = r.ox, oy0 = r.oy, X = (x: number) => x - ox0, Y = (y: number) => y - oy0;
    if (this.showPlayer && run.time - (sk.data[1] ?? -9) < 0.16 && this.flames.length < 500) {
      const cones = sk.level >= 7 ? [-0.75, 0, 0.75] : [0];
      const prism = sk.evo || sk.level >= 7, el = Math.floor(run.time / 2.5) % 4;
      const ang = sk.data[0], R = sk.data[2], arc = sk.data[3];
      // It leaves by the mouth, wherever the head is, and reaches exactly what the cone reaches.
      const cx = run.px + Math.cos(ang) * 8, cy = run.py - 16 + Math.sin(ang) * 4 - this.rise, tip = tipOf("dragon", pitchOf(ang)), wide = run.classId === "dragon";
      const ox = wide ? run.px + tip[0] * (gazeOf(run)?.side ?? (Math.cos(ang) < 0 ? -1 : 1)) : cx, oy = wide ? run.py + tip[1] - this.rise : cy;
      // Every level breathes denser and fatter fire.
      const n = Math.max(2, Math.min(20, Math.round(dt * (260 + sk.level * 40)))), big = 0.8 + sk.level * 0.08 + (sk.evo ? 0.3 : 0);
      for (const off of cones) for (let i = 0; i < n; i++) {
        const b = ang + off + (Math.random() - 0.5) * arc * 0.9, tx = cx + Math.cos(b) * R - ox, ty = cy + Math.sin(b) * R - oy, sp = 5 + Math.random() * 1.4; // the air brakes it: this much to get as far as it hurts
        const old = Math.random() * Math.min(dt, 0.05); // spread over the time since the last picture, or a slow one shows clumps
        this.flames.push({ x: ox + tx * sp * old, y: oy + ty * sp * old, vx: tx * sp, vy: ty * sp, t: old, max: 0.36 + Math.random() * 0.18, R, big, pal: BREATH_PAL[prism ? (Math.random() < 0.85 ? 0 : 1 + Math.floor(Math.random() * 3)) : el] });
      }
      // White-hot mouth flash.
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = 0.5; { const b = softBlob("#fff2a0", 12); c.drawImage(b, X(ox) - (b.width >> 1), Y(oy) - (b.height >> 1)); }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    }
    if (former || !this.flames.length) return; // one list of flames for all of them: only the living one ages and paints it
    const drag = Math.pow(0.9, dt * 60);
    // Three layers: smoke under everything, crisp shaded pixel flames, then a white-hot core and a soft bloom
    // added on top so dense fire burns white like in Tollan.
    for (const pass of [0, 1, 2]) {
      c.globalCompositeOperation = pass === 2 ? "lighter" : "source-over";
      for (const f of this.flames) {
        const k = f.t / f.max, stage = Math.min(5, Math.floor(Math.pow(k, 1.5) * 6));
        const size = (1.5 + Math.sin(Math.min(1, k * 1.4) * Math.PI * 0.5) * 4.2 * f.big) * (0.8 + Math.random() * 0.4);
        if (pass === 0) {
          if (stage < 5) continue;
          c.globalAlpha = 0.25 * (1 - k);
          const img = pixBall(f.pal[5], f.pal[4], f.pal[5], Math.max(2, Math.round(size * 0.8)));
          c.drawImage(img, Math.round(X(f.x) - img.width / 2), Math.round(Y(f.y) - img.height / 2));
        } else if (pass === 1) {
          if (stage > 4) continue;
          c.globalAlpha = k < 0.35 ? 1 : Math.max(0, 1 - (k - 0.35) * 1.5); // thin at the far end: whoever burns there has to stay visible
          const rad = Math.max(1, Math.round(size)), img = tongue(f.pal[Math.min(4, stage + 2)], f.pal[stage + 1], f.pal[Math.min(5, stage + 3)], rad, f.pal[6]);
          // Point along the flight, with a little lick: the tail sways as the flame rises.
          c.save(); c.translate(Math.round(X(f.x)), Math.round(Y(f.y))); c.rotate(Math.atan2(f.vy, f.vx) + Math.sin(f.t * 30 + f.x) * 0.25);
          c.drawImage(img, -img.width + rad + 1, -img.height / 2); c.restore();
        } else {
          if (stage > 1 || (f.x * 7 + f.y) % 4 > 1) continue;
          c.globalAlpha = 0.12;
          { const b = softBlob(f.pal[2], size * 4); c.drawImage(b, X(f.x) - (b.width >> 1), Y(f.y) - (b.height >> 1)); }
        }
      }
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    for (const f of this.flames) { f.t += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= drag; f.vy = f.vy * drag - 30 * dt; }
    this.flames = this.flames.filter((f) => f.t < f.max);
  }

  draw(dt: number) {
    const { run, r } = this;
    this.t += dt; if (this.ride.step(dt)) this.showPlayer = false;
    // A blow pushes the picture the way it pushed the player and swings out; everything else knocks from below. At its own
    // pace, not once per picture: on a fast screen it was a hum. The player's setting scales the picture only.
    const pals = this.ride.crew(run.pals), sh = run.shake * settings.shake, jolt = this.jolt;
    if (run.shake > jolt.was + 0.12) { const b = run.blow; jolt.t = 0; if (run.time - b.at < 0.06) { jolt.x = b.x; jolt.y = b.y; } else { jolt.x = 0; jolt.y = 1; } }
    jolt.was = run.shake; jolt.t += dt; const [kx, ky] = kick(jolt, sh); r.shakeX = kx; r.shakeY = ky;
    if (run.hurtT > this.lastHurt + 0.05) rumble(0.5, 0.3, 120);
    if (run.ultFlash > this.lastUlt + 0.3) rumble(1, 0.8, 380);
    this.lastHurt = run.hurtT; this.lastUlt = run.ultFlash;
    if (run.tower) {
      const v = towerView(run.tower, r.w, r.h, run.px, run.py, run.arena), k = this.eye ? Math.min(1, dt * 7) : 1; this.eye ??= v;
      this.eye.x += (v.x - this.eye.x) * k; this.eye.y += (v.y - this.eye.y) * k; r.follow(this.eye.x, this.eye.y);
    } else {
      // In a boss fight the view leans a quarter of the way towards him, slowly, so his head comes out from under the bar.
      const one = run.boss && !run.boss.dead ? run.boss : null, two = run.second, b = one && two ? { x: (one.x + two.x) / 2, y: (one.y + two.y) / 2 } : one, k = Math.min(1, dt * 1.8), on = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
      this.lean.x += ((b ? on((b.x - run.px) * 0.25, -60, 60) : 0) - this.lean.x) * k; this.lean.y += ((b ? on((b.y - 60 - run.py) * 0.3, -52, 26) : 0) - this.lean.y) * k;
      r.follow(run.px + Math.round(this.lean.x) + (r.w & 1) / 2, run.py - 12 + Math.round(this.lean.y) + (r.h & 1) / 2); // the half: in a picture an odd number of pixels wide the player would tremble by one
    }
    r.warm(run.px, run.py, 1);
    underMoon(r.full && !run.map.dive && !run.map.tower); r.ground();
    const c = r.ctx, ox = r.ox, oy = r.oy;
    const X = (x: number) => Math.round(x - ox), Y = (y: number) => Math.round(y - oy);

    if (run.tower) towerGround(c, X, Y, run.tower, run, this.t, r.w, r.h, () => r.plain());
    // Ground layer: scorch marks left by blasts (gfx/fxbook), then zones, telegraphs, shadows.
    this.crowd.length = 0; this.crowd.push({ x: run.px, y: run.py }); if (!this.lowFx) for (const e of run.enemies) if (!e.dead && r.onScreen(e.x, e.y, 0)) this.crowd.push(e);
    for (const g of run.rings) if (g.max > 60) { const n = Math.min(120, g.max * 0.6); this.breeze.push(g, g.x, g.y, n); if (r.full) this.panes.push(g, g.x, g.y, n, r.windows); } // the shockwave of a keeper
    this.steam?.ground(c, X, Y, (x, y, m) => r.onScreen(x, y, m)); this.crowd[0] = this.feet; this.feet.x = run.px; this.feet.y = run.py; this.paces.step(dt, this.crowd, run.boss);
    this.breeze.step(dt, run.sky, r.full ? this.moonlight.air.toll : null, this.crowd);
    if (r.full) { this.panes.bell(this.moonlight.air.toll, r.ox - 16, r.oy - 16, r.ox + r.w, r.oy + r.h, r.windows); this.panes.step(dt, this.glass); this.panes.draw(c, X, Y, (x, y, m) => r.onScreen(x, y, m), settings.calmFlash, (x, y, w, h) => r.dark.push([x, y, w, h])); } // a big blast puts windows out
    this.scars.draw(c, X, Y, (x, y, m) => r.onScreen(x, y, m), dt, this.lowFx ? null : r.full ? (img, x, y, a) => r.embers.push([img, x, y, a]) : (img, x, y, a) => { c.globalAlpha = a; c.drawImage(img, x, y); }); // cracks glow under the feet, never over whoever stands on them
    for (const p of run.particles) {
      if (p.kind === "ring" && p.size > 50) { this.breeze.push(p, p.x, p.y, p.size); if (r.full) this.panes.push(p, p.x, p.y, p.size, r.windows); }
      if (p.kind !== "fx" || (p.text !== "scorch" && p.text !== "splat")) continue; if (p.text === "scorch" && !run.tower && this.scars.mark(p, p.x, p.y, p.size, p.el, this.firm(p.x, p.y))) continue; // the larger ones stay in the street (gfx/scars)
      if (!r.onScreen(p.x, p.y, p.size + 10)) continue;
      const img = p.text === "splat" ? splat(p.size) : scorch(p.size, (p.el as "fire" | "toxic" | "dust" | "frost") ?? "fire");
      c.globalAlpha = Math.min(0.85, (p.life / p.max) * 1.6);
      c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
    }
    c.globalAlpha = 1; if (!run.tower) r.plain();
    if (run.dive) {
      for (const s of run.dive.secrets) if (s.open && !this.brokenIn.has(s)) { this.brokenIn.add(s); r.refresh(Math.min(s.x, s.gx) - 1, s.y - 1, 9, s.h + 2); }
      for (const s of run.dive.nooks.sides) if (s.way && !this.brokenIn.has(s)) { this.brokenIn.add(s); const x = Math.min(s.x, s.way.way.x), x1 = Math.max(s.x + s.w, s.way.way.x + s.way.way.w); r.refresh(x - 1, s.y - 1, x1 - x + 2, s.h + 2); }
      diveGround(c, X, Y, run.dive, run, this.t);
    }
    streetGround(c, X, Y, run.street.list, this.t);
    rivalGround(c, X, Y, run.rivals, this.t, (x, y, m) => r.onScreen(x, y, m));
    missionGround(c, X, Y, run.missions, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.deeds) deedGround(c, X, Y, run.deeds, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    palGround(c, X, Y, pals, this.t, (x, y, m) => r.onScreen(x, y, m));
    markGround(c, X, Y, run.marks, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.cross) crossGround(c, X, Y, run.cross, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (this.showPlayer) abilityGround(c, X, Y, run, this.t);
    eliteMarks(c, X, Y, run.street.elites, this.t, false);
    this.dress?.ground(c, X, Y, this.t, r.w, r.h);
    if (!run.tower) this.amb.world(c, r, run.map, dt, this.t, this.lowFx);
    // Disco Ball active: a flashing dance floor under the player.
    const disco = run.skills.find((q) => q.id === "neonbeam" && q.data[0] > 0);
    if (disco) {
      const cols = ["#ff5ab8", "#5ad8ff", "#ffe08a", "#8cf05a", "#c39bff"], T = 8, n = disco.evo ? 6 : 4, beat = Math.floor(this.t * 6);
      for (let gy = -n; gy < n; gy++) for (let gx = -n; gx < n; gx++) {
        if (Math.hypot(gx + 0.5, (gy + 0.5) * 1.6) > n) continue;
        c.globalAlpha = 0.35; c.fillStyle = cols[Math.abs(gx * 7 + gy * 3 + beat) % cols.length];
        c.fillRect(X(run.px + gx * T) + 1, Y(run.py + gy * T * 0.6) + 1, T - 2, Math.round(T * 0.6) - 1);
      }
      c.globalAlpha = 1;
    }
    for (const z of run.zones) {
      if (!r.onScreen(z.x, z.y, z.r)) continue;
      const fade = Math.min(1, (z.life - z.t) * 2, z.t * 6);
      if (z.bare) continue;
      const col = z.kind === "fire" || z.kind === "lava" ? (z.evo ? "#ff4fd8" : "#ff6a2a") : z.kind === "frost" ? "#7ad8ff" : z.kind === "cage" ? "#ffd25c" : "#6ad83a";
      if (z.kind === "glitter") {
        // Glitter on the street (gfx/fun): a sheen of flakes, a few of them catching the light at any moment.
        const img = glitterPatch(z.r);
        c.globalAlpha = 0.9 * fade; c.drawImage(img, X(z.x - img.width / 2), Y(z.y - img.height / 2));
        c.globalAlpha = fade;
        for (let i = 0; i < 5; i++) { const ph = (this.t * 3 + i * 1.7) % 3; if (ph > 1) continue; const gx = X(z.x + Math.sin(i * 12.9) * z.r * 0.7), gy = Y(z.y + Math.cos(i * 7.3) * z.r * 0.4); c.fillStyle = "#ffffff"; c.fillRect(gx, gy - 1, 1, 3); c.fillRect(gx - 1, gy, 3, 1); }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "honey") {
        // Honey: an amber puddle with a glossy streak, and bees buzzing in loops over it.
        c.globalAlpha = 0.8 * fade; c.fillStyle = "#c8801a"; ellipse(c, X(z.x), Y(z.y), z.r, z.r * 0.55);
        c.fillStyle = "#ffb43a"; ellipse(c, X(z.x - z.r * 0.1), Y(z.y - 1), z.r * 0.75, z.r * 0.38);
        c.globalAlpha = 0.9 * fade; c.fillStyle = "#ffe8a0"; c.fillRect(X(z.x - z.r * 0.4), Y(z.y - z.r * 0.2), Math.max(2, Math.round(z.r * 0.4)), 1);
        const bees = 3 + (z.evo ? 4 : 0) + Math.floor((z.lv ?? 1) / 2);
        c.globalAlpha = fade;
        for (let i = 0; i < bees; i++) { const a = this.t * (4 + (i % 3)) + i * 2.1, bx = X(z.x + Math.cos(a) * z.r * 0.7), by = Y(z.y - 10 + Math.sin(a * 1.7) * 6); c.fillStyle = "#16121f"; c.fillRect(bx, by, 3, 2); c.fillStyle = "#ffd25c"; c.fillRect(bx + 1, by, 1, 2); c.fillStyle = "#e8f6ff"; c.fillRect(bx, by - 1 - (Math.floor(this.t * 20 + i) & 1), 2, 1); }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "crop") {
        // A crop circle: flattened rings in the grass, glowing lines that hum brighter on each tick.
        const hum = 0.6 + Math.sin(this.t * 10) * 0.2;
        c.globalAlpha = 0.5 * fade; c.fillStyle = "#3a5a1a"; ellipse(c, X(z.x), Y(z.y), z.r, z.r * 0.55);
        for (const [k, w] of [[1, 2], [0.62, 2], [0.3, 1]] as const) {
          const img = pixelRing(z.evo ? "#5af0ff" : "#e8e070", Math.max(4, Math.round(z.r * k)), w, 0.55);
          c.globalAlpha = hum * fade; c.drawImage(img, X(z.x) - Math.round(img.width / 2), Y(z.y) - Math.round(img.height / 2));
        }
        c.fillStyle = "#e8e070";
        for (let i = 0; i < 3; i++) { const a = i * 2.094 + this.t * 0.3, cx = X(z.x + Math.cos(a) * z.r * 0.8), cy = Y(z.y + Math.sin(a) * z.r * 0.44); c.globalAlpha = hum * fade; c.fillRect(cx - 2, cy - 1, 4, 2); }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "foam") {
        // Bubble bath foam: overlapping white bubbles that pop and refill.
        c.globalAlpha = 0.45 * fade; c.fillStyle = "#bfe8ff"; ellipse(c, X(z.x), Y(z.y), z.r, z.r * 0.55);
        const n = Math.max(6, Math.min(16, Math.round(z.r / 4)));
        for (let i = 0; i < n; i++) {
          const ph = (this.t * 0.9 + i * 0.37) % 1, a = i * 2.39 + (z.evo ? this.t * 2 : 0), d = z.r * (0.2 + ((i * 0.618) % 1) * 0.7);
          const bx = X(z.x + Math.cos(a) * d), by = Y(z.y + Math.sin(a) * d * 0.55), br = 2 + (i % 3) + ph * 2;
          c.globalAlpha = (ph > 0.85 ? 0.3 : 0.9) * fade; c.fillStyle = "#ffffff"; ellipse(c, bx, by - br, br, br);
          c.fillStyle = "#bfe8ff"; c.fillRect(bx - 1, by - br - 1, 1, 1);
        }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "cream") {
        // Slippery pie cream: a pale puddle with a few cherries.
        c.globalAlpha = 0.75 * fade; c.fillStyle = "#f6ece4"; ellipse(c, X(z.x), Y(z.y), z.r, z.r * 0.55);
        c.globalAlpha = 0.6 * fade; c.fillStyle = "#ffd0e0"; ellipse(c, X(z.x - z.r * 0.2), Y(z.y), z.r * 0.5, z.r * 0.25);
        c.globalAlpha = fade; c.fillStyle = "#e84a5a"; c.fillRect(X(z.x + z.r * 0.3), Y(z.y - 2), 2, 2); c.fillRect(X(z.x - z.r * 0.4), Y(z.y + 1), 2, 2);
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "smoke") {
        // Rolling grey smoke puffs.
        const n = Math.max(4, Math.min(10, Math.round(z.r / 6)));
        for (let i = 0; i < n; i++) {
          const a = this.t * 0.8 + i * 2.4, d = z.r * (0.25 + (i % 3) * 0.25);
          c.globalAlpha = 0.6 * fade;
          c.drawImage(puff(i % 2 ? "#5a5a6a" : "#8a8a9a", i + Math.floor(this.t * 2)), X(z.x + Math.cos(a) * d - 7), Y(z.y + Math.sin(a) * d * 0.6 - 10), 14 * (1 + (i % 2)), 12 * (1 + (i % 2)));
        }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "hands") {
        // Grave hands claw up out of a dark patch of earth.
        const cx = X(z.x), cy = Y(z.y), rise = Math.min(1, z.t * 5), seed = Math.floor(z.x * 7 + z.y * 13);
        c.globalAlpha = 0.7 * fade; c.fillStyle = "#1e1a14"; ellipse(c, cx, cy, z.r, z.r * 0.6);
        c.globalAlpha = 0.5 * fade; c.fillStyle = z.evo ? "#3a6a2a" : "#3a3020"; ellipse(c, cx, cy, z.r * 0.7, z.r * 0.4);
        c.globalAlpha = fade;
        const n = Math.min(9, 3 + Math.floor(z.r / 10));
        for (let i = 0; i < n; i++) {
          const a = (seed + i * 2.4) % (Math.PI * 2), d = ((seed * (i + 2)) % 13) / 13 * z.r * 0.7;
          const img = handSprite(Math.floor(this.t * 6 + i)), hh = Math.round(img.height * rise);
          c.drawImage(img, 0, 0, img.width, hh, cx + Math.round(Math.cos(a) * d) - 4, cy + Math.round(Math.sin(a) * d * 0.6) - hh, img.width, hh);
        }
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "well") {
        // Gravity well: a dark core, spiral arms that tighten as it nears collapse, a dashed rim.
        const k = z.t / z.life, rr = z.r * (1 - k * 0.5), cx = X(z.x), cy = Y(z.y);
        c.globalAlpha = 0.35 * fade; c.drawImage(r.glow(z.nova ? "#e8d8ff" : "#8a4aff", 32), cx - rr * 1.2, cy - rr * 0.9, rr * 2.4, rr * 1.8);
        c.globalAlpha = 0.85 * fade; c.fillStyle = "#0a0614"; ellipse(c, cx, cy, Math.max(4, rr * 0.3), Math.max(3, rr * 0.22));
        c.lineWidth = 2;
        for (let i = 0; i < 4; i++) {
          const a = this.t * (4 + k * 8) + (i * Math.PI) / 2;
          c.globalAlpha = (0.5 + 0.12 * i) * fade; const col = i % 2 ? "#c8a0ff" : "#5af0ff";
          pixArc(c, cx, cy, rr * (0.45 + i * 0.13), rr * (0.32 + i * 0.09), 2, col, a, a + 1.1); pixArc(c, cx, cy, rr * (0.45 + i * 0.13), rr * (0.32 + i * 0.09), 1, col, a - 0.7, a);
        }
        // Accretion disc: specks of street and starlight spiralling in, faster as they near the core.
        for (let i = 0; i < 26; i++) {
          const ph = (i * 0.618 + this.t * (0.6 + (i % 5) * 0.12)) % 1, d = rr * (1.1 - ph * 0.9), a = i * 2.39996 + this.t * (2 + (1 - ph) * 5);
          c.globalAlpha = fade * (0.4 + ph * 0.6); c.fillStyle = i % 4 === 0 ? "#ffffff" : i % 2 ? "#c8a0ff" : "#5af0ff";
          c.fillRect(Math.round(cx + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.72), ph > 0.7 ? 2 : 1, 1);
        }
        c.globalAlpha = 0.6 * fade; pixArc(c, cx, cy, z.r, z.r * 0.72, 1, "#8a4aff", 0, Math.PI * 2, [3, 4], this.t * 14);
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "fire" || z.kind === "lava") {
        // Fire sits on a soft scorched glow instead of a hard disc. Skipped trail segments draw nothing.
        if (z.lv !== undefined && z.r < 16 && Math.floor(z.x * 7 + z.y * 13) % 2) continue;
        c.globalAlpha = (z.r < 16 ? 0.3 : 0.5) * fade;
        c.drawImage(r.glow(col, 32), X(z.x - z.r * 1.1), Y(z.y - z.r * 0.8), z.r * 2.2, z.r * 1.6);
        c.globalAlpha = 1;
        continue;
      }
      if (z.kind === "frost") continue; // the ice sheet is painted in the next pass
      c.globalAlpha = 0.28 * fade;
      c.fillStyle = col;
      ellipse(c, X(z.x), Y(z.y), z.r, z.r * 0.7);
      c.globalAlpha = 0.5 * fade;
      ellipse(c, X(z.x), Y(z.y), z.r * 0.6, z.r * 0.42);
      c.globalAlpha = 1;
    }
    // Animated flames and puffs, drawn as a second pass so they sit above all floor tint.
    for (const z of run.zones) {
      if (!r.onScreen(z.x, z.y, z.r + 16)) continue;
      const fade = Math.min(1, (z.life - z.t) * 2.5, z.t * 8);
      const seedBase = Math.floor(z.x * 7 + z.y * 13);
      if (z.kind === "fire" || z.kind === "lava") {
        // Native-size pixel flames only (no fractional scaling). Level growth comes from a bigger
        // zone and more flames; strong zones get one tall blaze in the middle. Small trail
        // segments overlap heavily, so only every other one draws a flame.
        const kind = z.evo ? "hell" : "fire", lv = z.lv ?? 1;
        if (z.lv !== undefined && z.r < 16 && seedBase % 2) continue;
        const n = Math.max(1, Math.min(12, Math.round((z.r * z.r) / 90)));
        const spots: { x: number; y: number; d: number; i: number }[] = [];
        for (let i = 0; i < n; i++) {
          const a = (seedBase + i * 2.39996) % (Math.PI * 2), d = i === 0 ? 0 : Math.sqrt(((seedBase * (i + 3)) % 97) / 97) * z.r * 0.75;
          spots.push({ x: z.x + Math.cos(a) * d, y: z.y + Math.sin(a) * d * 0.7, d: d / z.r, i });
        }
        spots.sort((p, q) => p.y - q.y);
        for (const s of spots) {
          const tall = s.i === 0 && (lv >= 4 || z.evo) && z.r >= 16;
          const img = tall ? blaze(Math.floor(this.t * 14 + s.i), kind) : flame(Math.floor(this.t * 12 + s.i * 1.7), kind);
          c.globalAlpha = fade * (1 - s.d * 0.45);
          c.drawImage(img, X(s.x - img.width / 2), Y(s.y - img.height + 1));
        }
        // Embers drift up out of the fire.
        for (let i = 0; i < Math.min(4, 1 + Math.floor(z.r / 14)); i++) {
          const ph = (this.t * 0.9 + i * 0.37 + (seedBase % 13) * 0.07) % 1;
          c.globalAlpha = fade * (1 - ph);
          c.fillStyle = z.evo ? (i % 2 ? "#ff4fd8" : "#ffd0f4") : i % 2 ? "#ffb03a" : "#fff0a0";
          c.fillRect(X(z.x + Math.sin(seedBase + i * 2.1 + ph * 3) * z.r * 0.6), Y(z.y - 6 - ph * 34), 1, 1 + (i % 2));
        }
      } else if (z.bare) {
        // Drawn as a decal elsewhere (pigeon splats).
      } else if (z.kind === "cloud" || z.kind === "acid") {
        const n = Math.max(2, Math.min(8, Math.round(z.r / 5)));
        c.globalAlpha = 0.55 * fade;
        for (let i = 0; i < n; i++) {
          const a = this.t * 1.5 + i * 2.1, d = z.r * 0.45;
          const img = puff(z.kind === "acid" ? "#6ad83a" : "#a8ff6a", i + Math.floor(this.t * 3));
          c.drawImage(img, X(z.x + Math.cos(a) * d - 7), Y(z.y + Math.sin(a) * d * 0.6 - 9 - (z.t * 6) % 4));
        }
      } else if (z.kind === "frost") {
        this.puddle(z.x, z.y, z.r, fade, z.t);
        c.globalAlpha = fade;
        for (let i = 0; i < 4; i++) { const img = snowflake(); c.drawImage(img, X(z.x + Math.cos(this.t * 2 + i * 1.6) * z.r * 0.6 - 3), Y(z.y + Math.sin(this.t * 2 + i * 1.6) * z.r * 0.4 - 3)); }
      }
      c.globalAlpha = 1;
    }
    // Extraction zone with channel progress.
    this.ride.ground(c, X, Y);
    if (run.exfil && run.phase !== "extracted") {
      const x = run.exfil, k = x.channel / EXFIL_CHANNEL;
      c.globalAlpha = 0.18 + Math.sin(this.t * 4) * 0.06;
      c.fillStyle = "#5af0a0";
      ellipse(c, X(x.x), Y(x.y), EXFIL_RADIUS, EXFIL_RADIUS / 1.3);
      c.globalAlpha = 0.9;
      pixArc(c, X(x.x), Y(x.y), EXFIL_RADIUS, EXFIL_RADIUS / 1.3, 1, "#5af0a0", 0, Math.PI * 2, [3, 3], -this.t * 8);
      if (k > 0) pixArc(c, X(x.x), Y(x.y), EXFIL_RADIUS + 3, EXFIL_RADIUS / 1.3 + 3, 3, "#ffffff", -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2);
      c.globalAlpha = 1;
    }
    for (const t of run.telegraphs) {
      const k = t.t / t.max;
      if (t.look) { // teeth and rooms (game/late): their edges say it all, the ground only takes the colour
        if (t.line && t.look === "wheel") { const q = Math.atan2(t.line.dy, t.line.dx); c.fillStyle = t.color; for (let i = 0; i < 4; i++) for (const [far, al] of [[t.line.len, 0.13], [22 + (t.line.len - 22) * k, 0.2]]) { c.globalAlpha = al; const p: [number, number][] = [[X(t.x), Y(t.y)]]; for (let j = 0; j <= 12; j++) { const v = q + i * Math.PI / 2 + (j / 12 - 0.5) * Math.PI / 4; p.push([X(t.x) + Math.cos(v) * far, Y(t.y) + Math.sin(v) * far]); } pixPoly(c, p); } c.globalAlpha = 1; }
        else if (t.line && t.look !== "tooth") { c.fillStyle = t.look === "free" ? "#ffd25c" : t.color; c.globalAlpha = t.look === "free" ? 0.1 : 0.1 + 0.16 * k; c.fillRect(X(t.x), Y(t.y) - Math.round(t.line.w / 2), Math.round(t.line.len), Math.round(t.line.w)); c.globalAlpha = 1; }
        continue;
      }
      c.globalAlpha = 0.25 + 0.35 * k;
      c.strokeStyle = t.color;
      c.fillStyle = t.color;
      if (t.line) {
        const { dx, dy, len, w } = t.line, h = w / 2, x0 = X(t.x), y0 = Y(t.y), fill = (a: number) => pixPoly(c, [[x0 - dy * h, y0 + dx * h], [x0 + dx * a - dy * h, y0 + dy * a + dx * h], [x0 + dx * a + dy * h, y0 + dy * a - dx * h], [x0 + dy * h, y0 - dx * h]]);
        const s = slab(t); c.globalAlpha = 0.24; c.drawImage(s.img, x0 + s.x, y0 + s.y); c.globalAlpha = 0.42; fill(len * k);
      } else {
        c.globalAlpha = 0.18;
        ellipse(c, X(t.x), Y(t.y), t.r, t.r * 0.7);
        c.globalAlpha = 0.45;
        ellipse(c, X(t.x), Y(t.y), t.r * k, t.r * 0.7 * k);
      }
      c.globalAlpha = 1;
    }

    this.omens.draw(c, run, X, Y, dt);
    // Boss arena: scorched ground under a simulated pixel fire wall (gfx/firering.ts).
    if (run.arena && !run.arena.hall) {
      const a = run.arena, rr = run.arenaRadius(), cx = X(a.x), cy = Y(a.y);
      if (!this.air.ground(c, run, X, Y, r.w, r.h, this.t)) { c.globalAlpha = 0.6; pixBand(c, cx, cy, rr + 8, rr + 8, 16, "#1a0806"); }
      mechanicArt("ground", c, run, X, Y, this.t);
      c.globalAlpha = 1;
      // The Kettle (game/late): the line the fire will stop at, there from the first moment and until it opens again.
      if (a.kettle) {
        const to = a.r - a.kettle.by, late = a.kettle.t < KETTLE_MARK && Math.floor(this.t * 8) % 2 === 0;
        pixArc(c, cx, cy, to, to, 5, "#0c0914", 0, Math.PI * 2, [10, 7], -this.t * 14);
        pixArc(c, cx, cy, to, to, 3, late ? "#ffffff" : "#6ab0ff", 0, Math.PI * 2, [10, 7], -this.t * 14);
        if (a.kettle.t < 2.9) for (let i = 0; i < 16; i++) { const q = (i / 16) * Math.PI * 2, d = to + 12 + ((1 - (this.t * 1.4) % 1) * Math.max(0, rr - to - 24)), gx = Math.cos(q), gy = Math.sin(q); c.fillStyle = "#6ab0ff"; for (let k = -3; k <= 3; k++) c.fillRect(Math.round(cx + gx * (d + Math.abs(k) * 1.5) - gy * k * 2), Math.round(cy + gy * (d + Math.abs(k) * 1.5) + gx * k * 2), 2, 2); }
      }
    }

    // Y-sorted world.
    const list: Drawable[] = [], power = powerCut(run) ? 0 : 1;
    const lightsLate: LightSrc[] = [];
    if (this.showPlayer) this.hopStep(dt);
    const propGlow = this.shine; propGlow.length = 0; this.front.begin(); this.crowns.begin(this.t);
    const shine = (img: HTMLCanvasElement, x: number, y: number, a = 1, foot?: number) => propGlow.push([img, x, y, a, foot]); // foot: where it stands, so that whoever is before it hides it
    const bx0 = Math.floor((ox - 64) / 256), bx1 = Math.floor((ox + r.w + 64) / 256), by0 = Math.floor((oy - 64) / 256), by1 = Math.floor((oy + r.h + 96) / 256);
    for (let by = by0; by <= by1; by++)
      for (let bx = bx0; bx <= bx1; bx++) {
        for (const p of this.buckets.get(by * 1000 + bx) ?? []) {
          if (p.hp === 0) { this.scars.broke(p); continue; }
          if (!r.onScreen(p.x, p.y, p.kind.startsWith("m_") ? 140 : 70)) continue;
          const s = this.breeze.bend(p.kind, p.x, p.y, propSprite(p), p.variant ?? 0);
          if (s.emit) propGlow.push([s.emit, X(p.x - s.ax), Y(p.y - s.ay), p.light && r.full ? this.moonlight.burns(p.x, p.y + p.light.y, p.light.y < -11) : 1, Y(p.y)]);
          const v = this.crowns.of(p, s.img.width, s.ay, run.px, p === this.perchOn ? p.y : run.py);
          list.push({ y: p.y, draw: v === 1 ? () => c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)) : () => { c.globalAlpha = v; c.drawImage(s.img, X(p.x - s.ax), Y(p.y - s.ay)); c.globalAlpha = 1; } });
        }
      }
    if (this.dress) this.dress.breeze = this.breeze;
    this.dress?.objects((y, draw) => list.push({ y, draw }), shine, c, X, Y, this.t, run.px, run.py, r.w, r.h, power);
    streetObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.street.list, this.t, shine);
    if (run.arena) this.air.objects((y, draw) => list.push({ y, draw }), c, run, X, Y, this.t, (x, y, m) => r.onScreen(x, y, m));
    rivalObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.rivals, this.t, (x, y, m) => r.onScreen(x, y, m));
    missionObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.missions, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.deeds) deedObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.deeds, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    palObjects((y, draw) => list.push({ y, draw }), c, X, Y, pals, this.t, (x, y, m) => r.onScreen(x, y, m), shine);
    markObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.marks, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.newfoes.bars.length) drawBars((y, draw) => list.push({ y, draw }), c, X, Y, run.newfoes.bars, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.cross) crossObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.cross, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.dive) {
      diveObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.dive, run, this.t, (x, y, m) => r.onScreen(x, y, m));
      fireObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.dive.fires, this.t, (x, y, m) => r.onScreen(x, y, m));
      dressObjects((y, draw) => list.push({ y, draw }), shine, c, X, Y, run.map, this.t, (x, y, m) => r.onScreen(x, y, m));
    }
    if (run.tower) towerObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.tower, run, this.t, (x, y, m) => r.onScreen(x, y, m), { atlas: speciesAtlas(run.classId as SpeciesId, this.waking ?? undefined), foot: SP_FOOT, fps: SP_FPS, tint: tinted });
    clawObjects((y, draw) => list.push({ y, draw }), c, X, Y, run.street.claws, run.px, run.py, run.caps, this.t, run.wave, shine);
    for (const k of run.street.claws) if (r.onScreen(k.x, k.y, 40)) lightsLate.push({ x: k.x, y: k.y - 30, r: 46, color: "#ff8ac8", a: 0.65 });
    for (const o of run.objectives)
      if (o.kind === "shrine" && r.onScreen(o.x, o.y, 40)) {
        const s = shrineSprite(!!o.used, Math.floor(this.t * 2));
        list.push({ y: o.y, draw: () => c.drawImage(s.img, X(o.x - s.ax), Y(o.y - s.ay)) }); const g = glowOf(s.img); if (g) shine(g, X(o.x - s.ax), Y(o.y - s.ay), 1, Y(o.y));
      }
    this.glints.step(run.pickups, dt);
    for (const p of run.pickups) {
      if (!r.onScreen(p.x, p.y, 20)) continue;
      // Blinks faster and faster in its last 3 seconds before it vanishes.
      const left = pickupLife(p.kind) - p.age;
      if (!p.pulled && left < 3 && p.kind !== "key" && p.kind !== "relic" && Math.floor(p.age * (left < 1 ? 16 : 8)) % 2) continue;
      const bob = Math.round(Math.sin(p.age * 5 + p.x) * 1.5);
      const s = p.kind === "xp" ? gem(p.v) : pickupSprite(p.kind === "mat" ? `mat:${p.mat ?? "scrap"}` : p.kind);
      list.push({ y: p.y - 6, draw: () => { c.fillStyle = "#0008"; c.fillRect(X(p.x - 3), Y(p.y + 2), 6, 1); c.drawImage(s, X(p.x - s.width / 2), Y(p.y - s.height + bob)); } });
    }
    for (const e of run.enemies) {
      if (!r.onScreen(e.x, e.y, 90)) continue; const climb = run.rules >= 6 ? this.climbed(e, dt) : 0;
      list.push({ y: e.def.flying ? e.y + 40 : this.run.ability.held.includes(e) ? Math.max(e.y, this.run.py + 0.6) : climb ? Math.max(e.y, (this.onTop(e.x, e.y)?.y ?? 0) + 0.5) : e.y, draw: () => this.drawEnemy(e, climb) }); // whoever is held up is in front
    }
    this.ride.objects((y, draw) => list.push({ y, draw }), c, X, Y, this.t, shine, () => speciesAtlas(run.classId as SpeciesId, this.waking ?? undefined));
    if (this.showPlayer) { list.push({ y: this.perchOn ? Math.max(run.py, this.perchOn.y + 0.5) : run.py, draw: () => this.drawPlayer(dt) }); abilityObjects((y, draw) => list.push({ y, draw }), c, X, Y, run, this.t, () => ({ atlas: speciesAtlas(run.classId as SpeciesId, this.waking ?? undefined), tint: tinted }), shine); }
    if (this.showPlayer && run.skill("burningman")) this.burningMan(list);
    for (const a of run.allies) if (r.onScreen(a.x, a.y, 40)) list.push({ y: a.y, draw: () => this.drawGhost(a) });
    if (this.showPlayer && run.rage > 0.6) for (let i = 0; i < 5; i++) {
      // Rage flames lick up around the brawler's feet.
      const a = this.t * 3 + (i / 5) * Math.PI * 2, fx = run.px + Math.cos(a) * 11, fy = run.py + Math.sin(a) * 4, img = flame(Math.floor(this.t * 12 + i * 2), "fire");
      list.push({ y: fy, draw: () => { c.globalAlpha = run.rage; c.drawImage(img, X(fx - 5), Y(fy - 15)); c.globalAlpha = 1; } });
    }
    this.hits.begin(run, r, dt, this.lowFx, settings.calmFlash);
    if (r.full) for (const p of run.particles) if (p.kind === "corpse" && p.big) list.push({ y: p.y, draw: () => this.lastBlow(p) });
    list.sort((a, b) => a.y - b.y);
    r.under();
    for (const d of list) d.draw();
    this.breeze.draw(c, X, Y); this.hits.end(run);
    if (r.full) this.standing();
    if (this.showPlayer) abilityOver(c, X, Y, run, this.t);
    this.dress?.over(c, shine, X, Y, this.t, run.px, run.py, r.w, r.h, power);

    // Projectiles and orbiters above the world.
    this.juice(); this.hits.draw(c, false, dt);
    for (const s of run.shots) {
      if (!r.onScreen(s.x, s.y, 80)) continue;
      if (s.kind === "junk") { this.drawJunk(s); continue; }
      // Street-junk skills (gfx/fun): pigeons with their shadow on the street, falling splats, glitter grenades,
      // and grandma's slipper spinning through the crowd (green and stinking when evolved).
      if (s.kind === "pigeon") {
        const img = pigeon(Math.floor(s.t * 14));
        c.fillStyle = "#0005"; c.fillRect(X(s.x) - 5, Y(s.ty ?? s.y + 58) - 1, 10, 2);
        c.save(); c.translate(X(s.x), Y(s.y)); if (s.vx < 0) c.scale(-1, 1); c.drawImage(img, -12, -10); c.restore();
        continue;
      }
      if (s.kind === "poop" || s.kind === "glitter") {
        const k = Math.min(1, s.t / (s.flight ?? 1)), arc = s.kind === "glitter" ? Math.sin(k * Math.PI) * 36 : 0;
        const img = s.kind === "poop" ? dropping() : glitterBomb(Math.floor(s.t * 12));
        c.fillStyle = "#0006"; c.fillRect(X(s.x) - 2, Y(s.kind === "poop" ? s.ty ?? s.y : s.y + 4), 5, 2);
        if (s.kind === "glitter") { const g = rotated(img, "glitter" + (Math.floor(s.t * 12) & 1), s.t * 9); c.drawImage(g, X(s.x) - g.width / 2, Y(s.y - arc) - g.height / 2); }
        else c.drawImage(img, X(s.x) - 2, Y(s.y) - 3);
        if (s.kind === "glitter" && Math.random() < 0.5 && run.particles.length < 850) run.particles.push({ x: s.x, y: s.y - arc, vx: (Math.random() - 0.5) * 20, vy: 10, life: 0.4, max: 0.4, color: ["#ff5ab8", "#ffe08a", "#5ad8ff"][Math.floor(Math.random() * 3)], size: 1, kind: "glow" });
        continue;
      }
      if (s.kind === "frisbee" && !s.hostile) {
        const img = rotated(slipper(!!s.evo), s.evo ? "slipS" : "slip", s.t * 13);
        const grow = 1.4 + (s.bounce ? Math.min(6, s.bounce) * 0.08 : 0);
        c.fillStyle = "#0006"; c.fillRect(X(s.x) - 5, Y(s.y + 8), 10, 2);
        c.drawImage(img, X(s.x) - (img.width * grow) / 2, Y(s.y) - (img.height * grow) / 2, img.width * grow, img.height * grow);
        if (s.evo && Math.random() < 0.6 && run.particles.length < 850) run.particles.push({ x: s.x + (Math.random() - 0.5) * 8, y: s.y - 4, vx: (Math.random() - 0.5) * 10, vy: -24, life: 0.6, max: 0.6, color: "#a8d85a", size: 1, kind: "glow" });
        continue;
      }
      // Kitchen raid (owner 28.10.): hot sauce bottles tumbling in an arc, pizza slices flying tip first with a cheesy
      // fire trail, slushie ice cubes.
      if (s.kind === "bottle" && !s.hostile && s.flight !== undefined) {
        const k = Math.min(1, s.t / s.flight), arc = Math.sin(k * Math.PI) * 36, g = rotated(hotSauce(), "sauce", s.t * 11);
        c.fillStyle = "#0006"; c.fillRect(X(s.x) - 3, Y(s.y + 4), 6, 2);
        c.drawImage(g, X(s.x) - g.width / 2, Y(s.y - arc) - g.height / 2);
        continue;
      }
      if (s.kind === "rocket") {
        const g = rotated(pizzaSlice(), "pizza", Math.atan2(s.vy, s.vx));
        if (run.particles.length < 850) run.particles.push({ x: s.x - s.vx * 0.03, y: s.y - s.vy * 0.03, vx: (Math.random() - 0.5) * 16, vy: -14, life: 0.45, max: 0.45, color: Math.random() < 0.5 ? "#ffd25c" : "#ff7a3a", size: 1 + Math.floor(Math.random() * 2), kind: "ember" });
        c.fillStyle = "#0005"; c.fillRect(X(s.x) - 4, Y(s.y + 10), 8, 2);
        c.drawImage(g, X(s.x) - g.width / 2, Y(s.y) - g.height / 2);
        continue;
      }
      if (s.kind === "shard" && !s.hostile) {
        const g = rotated(iceCube(), "cube", s.t * 9 + s.x * 0.01);
        c.drawImage(g, X(s.x) - g.width / 2, Y(s.y) - g.height / 2);
        if (Math.random() < 0.25 && run.particles.length < 850) run.particles.push({ x: s.x, y: s.y, vx: 0, vy: 6, life: 0.3, max: 0.3, color: "#e8faff", size: 1, kind: "glow" });
        continue;
      }
      if (s.kind === "dog") {
        const f = foeSprite("hound", false), img = f.frames[Math.floor(s.t * 12) % f.frames.length];
        c.save(); c.translate(X(s.x), Y(s.y + 8)); if (s.vx < 0) c.scale(-1, 1);
        c.globalAlpha = 0.85; c.drawImage(img, -f.ax, -f.ay, f.w, f.h);
        c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.3; c.drawImage(f.flash, -f.ax, -f.ay, f.w, f.h);
        c.restore(); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        continue;
      }
      if (s.kind === "duck" || s.kind === "bigduck") {
        // The Don's ducks: bigger with every level, a frost patch underfoot from level 4, an icy wake when evolved.
        const img = duck(Math.floor(s.t * 10), s.kind === "bigduck"), k = s.kind === "bigduck" ? 1 : 1 + (s.lv ?? 1) * 0.07;
        if ((s.lv ?? 0) >= 4 || s.evo || s.kind === "bigduck") { c.globalAlpha = 0.5; c.fillStyle = "#9ae8ff"; ellipse(c, X(s.x), Y(s.y + 6 * k), img.width * 0.45 * k, 3 * k); c.globalAlpha = 1; }
        if (s.evo && Math.floor(s.t * 20) % 3 === 0) { c.fillStyle = "#e8faff"; c.fillRect(X(s.x - s.vx * 0.12), Y(s.y + 5), 2, 1); c.fillRect(X(s.x - s.vx * 0.2) + 2, Y(s.y + 6), 1, 1); }
        c.fillStyle = "#0008";
        ellipse(c, X(s.x), Y(s.y + (s.kind === "bigduck" ? 14 : 5 * k)), img.width * 0.35 * k, 2);
        c.save(); c.translate(X(s.x), Y(s.y)); if (s.vx < 0) c.scale(-1, 1); c.drawImage(img, (-img.width / 2) * k, (-img.height / 2) * k, img.width * k, img.height * k); c.restore();
        continue;
      }
      if (s.kind === "seed" && !s.hostile) {
        // Clown Bot seeds: a melon streak, pink flesh and a dark seed head; longer and hotter with every level.
        const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp, len = 5 + (s.lv ?? 1) * 1.6;
        pixLine(c, X(s.x - ux * len), Y(s.y - uy * len), X(s.x), Y(s.y), 3, "#2a8a3a", true);
        pixLine(c, X(s.x - ux * len * 0.7), Y(s.y - uy * len * 0.7), X(s.x), Y(s.y), 1, (s.lv ?? 1) >= 6 ? "#fff0a0" : "#ff7a9a");
        c.fillStyle = "#16121f"; c.fillRect(X(s.x) - 1, Y(s.y) - 1, 3, 2);
        continue;
      }
      if (s.kind === "ball" && !s.hostile) {
        // Fetch: a fuzzy tennis ball with a green-yellow streak behind it, longer with every level.
        const sp = Math.hypot(s.vx, s.vy) || 1, ux = s.vx / sp, uy = s.vy / sp, len = 6 + (s.lv ?? 1) * 2;
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.5; pixLine(c, X(s.x - ux * len), Y(s.y - uy * len), X(s.x), Y(s.y), 5, "#d8f040", true);
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        const b = pixBall("#d8f040", "#f8ffb0", "#7a9a1a", s.evo ? 5 : 4);
        c.drawImage(b, Math.round(X(s.x) - b.width / 2), Math.round(Y(s.y) - b.height / 2));
        pixArc(c, X(s.x), Y(s.y), s.evo ? 3 : 2, s.evo ? 3 : 2, 1, "#ffffff", s.t * 12, s.t * 12 + 2.2);
        continue;
      }
      if (s.kind === "bolt" && s.el === "volt" && !s.hostile) { this.comet(s.x, s.y, s.vx, s.vy, Math.min(6, 2 + (s.bounce ?? 1) * 0.5 + (s.evo ? 1 : 0)), s.t, 2); continue; }
      if (s.kind === "soul") { this.comet(s.x, s.y, s.vx || 0.01, s.vy, 3 + (s.evo ? 1.5 : 0), s.t, 3); continue; }
      if (s.kind === "orb") { this.comet(s.x, s.y, s.vx, s.vy, 3.5 + (s.bounce ?? 1) * 0.5 + (s.evo ? 1.5 : 0), s.t, s.evo ? 4 : 0); continue; }
      if ((s.kind === "seed" || s.kind === "wave") && !s.hostile) {
        const img = s.kind === "seed" ? seed() : bladeWave();
        c.save(); c.translate(X(s.x), Y(s.y));
        c.rotate(Math.atan2(s.vy, s.vx));
        c.drawImage(img, -img.width / 2, -img.height / 2);
        c.restore();
        continue;
      }
      if (s.flare && s.el === "fire" && s.kind === "bolt") { this.comet(s.x, s.y, s.vx, s.vy, s.r, s.t); continue; }
      if (s.flare) {
        // Glowing skill shots (fireballs, bones, prongs): an additive halo under the sprite.
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.35; c.fillStyle = s.flare;
        pixOval(c, X(s.x), Y(s.y), s.r * 2.2, s.r * 2.2, s.flare);
        c.globalAlpha = 0.6; c.fillStyle = "#ffffff";
        pixOval(c, X(s.x), Y(s.y), s.r * 0.8, s.r * 0.8, "#ffffff");
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
      if (s.kind === "knife" && !s.hostile) {
        c.globalCompositeOperation = "lighter";
        c.globalAlpha = 0.45; pixLine(c, X(s.x - s.vx * 0.06), Y(s.y - s.vy * 0.06), X(s.x), Y(s.y), 4, "#8a2ad8", true);
        c.globalAlpha = 0.8; pixLine(c, X(s.x - s.vx * 0.06), Y(s.y - s.vy * 0.06), X(s.x), Y(s.y), 1, "#e8d8ff");
        c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      }
      const img = shotSprite(s.kind);
      if (s.flight !== undefined) {
        const k = Math.min(1, s.t / s.flight), arc = Math.sin(k * Math.PI) * (s.hostile ? 50 : 36);
        c.fillStyle = "#0006";
        c.fillRect(X(s.x - 2), Y(s.y + 4), 5, 2);
        if (s.hostile) { this.danger.push(threat(s.kind, s.t * 10), X(s.x), Y(s.y - arc)); continue; }
        c.save();
        c.translate(X(s.x), Y(s.y - arc));
        c.rotate(s.t * 10);
        c.drawImage(img, -img.width / 2, -img.height / 2);
        c.restore();
        continue;
      }
      // What flies at the player is drawn after the light, with the red edge that means danger everywhere.
      if (s.hostile) { this.danger.push(threat(s.kind, s.kind === "frisbee" || s.kind === "coin" || s.kind === "wheel" ? s.t * 14 : Math.atan2(s.vy, s.vx)), X(s.x), Y(s.y)); continue; }
      c.save();
      c.translate(X(s.x), Y(s.y));
      if (s.kind === "frisbee" || s.kind === "coin" || s.kind === "wheel") c.rotate(s.t * 14);
      else c.rotate(Math.atan2(s.vy, s.vx));
      // Player projectiles grow with skill level.
      const grow = !s.hostile && s.bounce ? 1 + Math.min(6, s.bounce) * 0.12 : 1;
      c.drawImage(img, (-img.width / 2) * grow, (-img.height / 2) * grow, img.width * grow, img.height * grow);
      c.restore();
    }
    this.orbits(dt, false);
    // The former selves of the Tower carry their own: drawn from where they stand.
    if (run.tower && this.showPlayer) for (const q of run.tower.selves) {
      const k = { px: run.px, py: run.py, face: run.face, moving: run.moving, dashT: run.dashT, skills: run.skills };
      run.px = q.x; run.py = q.y; run.face = q.face; run.moving = q.moving; run.dashT = 0; run.skills = q.skills;
      this.orbits(dt, true); Object.assign(run, k);
    }

    // Lighting: static city lights plus dynamic glows from the action.
    const lights: LightSrc[] = [];
    for (const l of this.staticLights) {
      if (!r.onScreen(l.x, l.y, l.r)) continue;
      const fl = (l as { flicker?: number }).flicker;
      lights.push(fl !== undefined ? { ...l, a: breath(fl, this.t) } : l);
    }
    const lord = run.enemies.find((e) => e.boss && e.kind !== "rival" && !e.dead), beat = lord ? this.bossBeat(lord) : null;
    if (r.full) { this.moonlight.keeper(lord?.id ?? null, lord?.kind); this.moonlight.pull(lord?.x ?? 0, lord?.y ?? 0, beat ? (beat.shift ? 1 : beat.wind) : 0, beat?.rel ?? 0); this.moonlight.lamps(lights, this.knock); } // a stroke of the bell: they swing and flare as its light passes
    // Blackout (game/street): the city's lights die down to a stutter.
    const dark = powerCut(run);
    if (dark) for (let i = 0; i < lights.length; i++) lights[i] = { ...lights[i], a: Math.sin(this.t * 31 + i * 7) > 0.97 ? 0.6 : 0.08 };
    // A dark room of the dive: its lamps are out, the player carries a lantern.
    const gloom = run.dive?.gloom ?? 0;
    if (gloom > 0.02) {
      const q = run.dive!.cur;
      for (let i = 0; i < lights.length; i++) { const l = lights[i]; if (l.x > (q.x - 1) * 16 && l.x < (q.x + q.w + 1) * 16 && l.y > (q.y - 2) * 16 && l.y < (q.y + q.h + 1) * 16) lights[i] = { ...l, a: (l.a ?? 1) * (1 - gloom * (Math.sin(this.t * 27 + i * 5) > 0.985 ? 0.5 : 0.97)) }; }
      lights.push({ x: run.px, y: run.py - 14, r: 118 + Math.sin(this.t * 9) * 3, color: "#ffd8a0", a: 0.85 * gloom, own: true });
    }
    const cityLights = lights.slice(); this.dress?.lights(lights, this.t, (x, y, m) => r.onScreen(x, y, m), power);
    if (run.dive) { diveLights(lights, run.dive, run, this.t); dressLights(lights, run.map, this.t, (x, y, m) => r.onScreen(x, y, m)); }
    if (run.tower) towerLights(lights, run.tower, run, this.t);
    streetLights(lights, run.street.list, this.t);
    palLights(lights, pals, this.t); rivalLights(lights, run.rivals); if (this.showPlayer) abilityLights(lights, run, this.t);
    markLights(lights, run.marks, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.cross) crossLights(lights, run.cross, this.t, (x, y, m) => r.onScreen(x, y, m));
    missionLights(lights, run.missions, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.deeds) deedLights(lights, run.deeds, this.t, (x, y, m) => r.onScreen(x, y, m));
    lights.push(...lightsLate);
    lights.push({ x: run.px, y: run.py - 12, h: 12, r: 120, color: "#b8c4ff", a: 0.55, own: true });
    const edge = bump.lamp(run.col); if (edge) lights.push(edge);
    barLights(run.newfoes.bars, (l) => lights.push(l));
    // An awakened Stray lights the street in the colour of its build.
    const wk = this.waking;
    if (this.showPlayer && wk?.rank) lights.push({ x: run.px, y: run.py - 20, r: 44 + wk.rank * 26 + Math.sin(this.t * 3) * 4, color: wk.cols[1], a: 0.16 + wk.rank * 0.16, own: true });
    // Every boss lights its surroundings in its own colour, brighter while it winds up (review 11.11.).
    // A posed boss carries its own painted light, so it stands in a neutral warm one (its colours stay true) and only
    // the street round its feet takes the boss colour.
    for (const e of run.enemies) if (e.boss && e.kind !== "rival" && e.spawn <= 0) {
      const col = e.boss.phase > 0 && !e.tell ? "#ff5a3a" : this.bossCol(e);
      if (bossRig(e.kind)) { lights.push({ x: e.x, y: e.y - 46, h: 46, r: 120, color: "#fff4e0", a: 0.9, own: true }); lights.push({ x: e.x, y: e.y + 6, r: e.tell ? 120 : 90, color: col, a: e.tell ? 0.5 : 0.3, own: true }); }
      else lights.push({ x: e.x, y: e.y - 40, h: 40, r: e.tell ? 150 : 110, color: col, a: e.tell ? 0.95 : 0.6, own: true });
    }
    if (!this.lowFx) this.scars.lights((l) => lights.push(l), (x, y, m) => r.onScreen(x, y, m));
    if (run.arena) mechanicLights(run, (l) => lights.push(l));
    // In the Depths his hall is the ring: the bulbs on its back wall burn in his colour (rules 6).
    if (run.arena?.hall) { const h = run.arena.hall, b = run.boss, col = b ? this.bossCol(b) : "#ffb46a", hot = b?.tell ? 1 : 0; for (const off of [-12.5, -4, 4, 12.5]) lights.push({ x: run.arena.x + off * TILE, y: h.y0 - TILE - 4, r: 120 + hot * 40, color: col, a: 0.8 + 0.12 * Math.sin(this.t * 5 + off) }); }
    else if (run.arena && !this.air.lights(lights, run, this.t)) {
      const a = run.arena, rr = run.arenaRadius();
      for (let i = 0; i < 28; i++) { const ang = (i / 28) * Math.PI * 2; lights.push({ x: a.x + Math.cos(ang) * rr, y: a.y + Math.sin(ang) * rr - 8, r: 70, color: "#ff7a2a", a: 0.75 + Math.sin(this.t * 9 + i) * 0.2 }); }
    }
    for (const z of run.zones) if (z.kind === "well" && lights.length < 240) lights.push({ x: z.x, y: z.y, r: z.r * 1.2, color: "#8a4aff", a: 0.8 });
    for (let i = 0; i < Math.min(12, run.allies.length); i++) lights.push({ x: run.allies[i].x, y: run.allies[i].y - 8, r: 34, color: "#8cf05a", a: 0.6, own: true });
    if (this.showPlayer && run.rage > 0.2) lights.push({ x: run.px, y: run.py - 14, r: 50 + run.rage * 70, color: "#ff3a3a", a: run.rage, own: true });
    if (this.showPlayer && run.skill("abduction")) lights.push({ x: run.px, y: run.py - 50, r: 60, color: "#5af0ff", a: 0.7, own: true });
    if (this.showPlayer && run.skill("burningman")) lights.push({ x: run.px, y: run.py - 16, r: 150 + Math.sin(this.t * 9) * 12, color: "#ff4fd8", a: 1, own: true });
    this.ride.lights(lights);
    if (run.exfil && run.phase !== "extracted") lights.push({ x: run.exfil.x, y: run.exfil.y - 20, r: 90, color: "#5af0a0", a: 0.9 });
    for (const z of run.zones) if ((z.kind === "fire" || z.kind === "lava") && lights.length < 220) lights.push({ x: z.x, y: z.y, r: z.r * 2.4, color: "#ff8a3a", a: 0.6 });
    for (const s of run.shots) if (lights.length < 260 && (s.kind !== "junk" || s.el) && s.kind !== "pigeon" && s.kind !== "poop" && s.kind !== "frisbee" && r.onScreen(s.x, s.y, 30)) lights.push({ x: s.x, y: s.y, r: s.kind === "rocket" ? 40 : 22, color: s.hostile ? "#ff6a6a" : s.el ? ELEMENT_COLOR[s.el] : "#fff6c0", a: 0.7 });
    const dim = this.veil.now * this.veil.now; // dozens of own blasts at once would light the street up to white
    // A big flash lights the ground, but never so much that whoever stands in it is burnt away to white.
    for (const p of run.particles) if ((p.kind === "flash" || p.kind === "ring") && lights.length < 300) { const big = p.kind === "flash" && p.size > 64; lights.push({ x: p.x, y: p.y, r: Math.max(30, p.size * (big ? 2 : 2.5)), color: p.color, a: dim * (p.life / p.max) * (big ? 0.45 : 1) }); }
    for (const g of run.rings) lights.push({ x: g.x, y: g.y, r: g.r + 30, color: g.color, a: 0.5 * (1 - g.r / g.max) * (g.hostile ? 1 : dim) });
    for (const p of run.particles) if (p.kind === "boom" && lights.length < 340) lights.push({ x: p.x, y: p.y, r: p.size * 2.6, color: p.color, a: (p.life / p.max) * dim });
    for (const s of run.shots) if (s.kind === "orb") lights.push({ x: s.x, y: s.y, r: 44, color: "#ff7a3a", a: 0.9 });
    // The breath lights up the street around it.
    for (let i = 0; i < this.flames.length; i += 24) { const f = this.flames[i]; lights.push({ x: f.x, y: f.y, r: 40 + f.R * 0.3, color: f.pal[2], a: 0.7 }); }
    for (const b of run.beams) if (lights.length < 320 && b.style !== "water" && b.style !== "tongue") for (const pt of b.pts) lights.push({ x: pt.x, y: pt.y, r: 36, color: b.color[0] === "#" ? b.color : ramp(b.color)[3], a: 0.7 });
    for (const e of run.enemies) if (e.kind === "spotlight") lights.push({ x: e.x + e.dx, y: e.y + e.dy, r: 46, color: e.tell ? "#ff8a7a" : "#fff6c8", a: 0.9 });
    for (const e of run.enemies) if (e.kind === "wisp") lights.push({ x: e.x, y: e.y - 18, r: 30, color: "#c39bff", a: 0.7, own: true });
    for (const e of run.enemies) if (e.kind === "goldrat" || e.kind === "radio") lights.push({ x: e.x, y: e.y - 20, r: 60, color: e.kind === "goldrat" ? "#ffd25c" : "#ff4fd8", a: 0.8, own: true });
    // Lights Out darkens the world itself, so the clones' strikes still glow on top.
    if (this.lowFx && lights.length > 70) lights.length = 70;
    const night = this.tone?.step(dt, run.district) ?? (run.tower ? TOWER_NIGHT : AMBIENT)[run.district] ?? "#5a6290"; r.grade = this.tone?.grade ?? PLAIN;
    const lightsOut = run.classId === "human" && run.ultT > 0, here = r.full ? this.moonlight.cast(night) : night, amb = lightsOut ? "#120c1e" : dark ? "#2a2c48" : gloom > 0.02 ? mix(here, "#0c0e22", gloom * 0.94) : here;
    if (r.full) { const a = this.moonlight.air, st = this.steam; st?.step(this.t, ox, oy, r.w, r.h, run.sky === "rain", (x, y) => this.moonlight.front(x, y)); a.vents = st?.vents; a.count = st?.count ?? 0; a.paces = this.paces.list; }
    r.quiet = 1; r.blows = this.hits; r.lighting(amb, lights, r.full ? this.moonlight.step(dt, { sky: run.sky, hour: run.wave, amb: rgb01(amb), district: run.map.dive || run.map.tower ? 0 : run.district, x: run.px, y: run.py, calm: settings.calmFlash, shut: !!run.map.dive || !!run.map.tower || lightsOut, deep: run.map.dive ? (run.district % 5) + 1 : 0 }) : undefined, !lightsOut); r.blows = null;
    const hot = !!run.arena && airOf(run) === "fire"; let behind = false; if (hot) this.fire.update(dt);
    if (!(run.classId === "human" && run.ultT > 0)) {
      if (run.tower) r.shine = towerShine(run.tower, X, Y);
      if (hot && r.full) { const a = run.arena!, x = X(a.x), y = Y(a.y), rr = run.arenaRadius(); this.fire.draw(r.behind(x, y, rr), x, y, rr, r.w, r.h, 1); behind = true; } // a keeper at the far edge stands in front of the flames
      r.emissive(dark ? 0.1 : 0.7 * (1 - gloom * 0.7));
      // Lamp glass, vending fronts, tail lights: the props' own glow on top of the night as well.
      // "lighten", not "lighter": a lit window next to a fire keeps its colour instead of burning out to white (22.12.).
      c.globalCompositeOperation = "lighten"; c.globalAlpha = 0.85;
      if (this.showPlayer && this.pImg) this.front.stand(this.pImg, this.pX - this.pImg.width / 2, this.pY, Y(run.py), this.pDir < 0); // whoever stands before a lamp hides its glass
      for (const [img, gx, gy, a, foot] of propGlow) { c.globalAlpha = 0.85 * (a ?? 1); c.drawImage(foot === undefined ? img : this.front.seen(img, gx, gy, foot), gx, gy); }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
      if (!run.tower && (!r.full || r.low)) this.weather.reflections(c, r, run.map, cityLights, this.t);
    }
    if (this.showPlayer) bump.draw(c, X, Y, run.col, { x: run.px, y: run.py }); // what he runs into
    streetGlow(c, X, Y, run.street.list, this.t);
    markGlow(c, X, Y, run.marks, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.cross) crossGlow(c, X, Y, run.cross, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (run.dive) diveGlow(c, X, Y, run.dive, run, this.t, (x, y, m) => r.onScreen(x, y, m), (img, x, y, foot) => this.front.seen(img, x, y, foot));
    if (run.tower) towerGlow(c, X, Y, run.tower, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    eliteMarks(c, X, Y, run.street.elites, this.t, true, run.px, run.py, run.enemies.length > 60 ? this.spoken : undefined);
    if (!dark && !run.tower) this.amb.glow(c, r, run.map, cityLights, this.t); if (run.dive) { this.quiet += ((run.dive.state === "fight" ? 0 : 1) - this.quiet) * Math.min(1, dt * 1.5); if (!this.lowFx) this.amb.deep(c, r, run.map, this.t, run.dive.floor, this.quiet, run.px, run.py); }

    this.air.veil(c, run, X, Y, r.w, r.h, this.t, (e) => this.bossBeat(e).wind);
    this.hits.draw(c, true, dt);
    this.warnings.draw(c, r.w, r.h, run.telegraphs, X, Y, (t) => !t.src || t.own !== undefined || t.src in ENEMIES, this.t, settings.calmFlash, this.showPlayer && this.pImg ? { img: this.pImg, x: this.pX, y: this.pY, dir: this.pDir } : null);
    // Arena fire after lighting so the night never dims it, then additive heat along the ring.
    if (run.arena) mechanicArt("front", c, run, X, Y, this.t);
    if (run.arena && !run.arena.hall && !this.air.front(c, run, X, Y, r.w, r.h, this.t)) {
      const a = run.arena, rr = run.arenaRadius(), cx = X(a.x), cy = Y(a.y), n = Math.round(rr / 7);
      this.fire.draw(c, cx, cy, rr, r.w, r.h, behind ? 2 : 0);
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < n; i++) {
        const ang = (i / n) * Math.PI * 2, gx = cx + Math.cos(ang) * rr, gy = cy + Math.sin(ang) * rr;
        if (gx < -40 || gy < -40 || gx > r.w + 40 || gy > r.h + 40) continue;
        c.globalAlpha = 0.28 + Math.sin(this.t * 7 + i * 1.3) * 0.08;
        c.drawImage(r.glow("#ff6a1a", 32), gx - 22, gy - 34, 44, 44);
      }
      c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
    }
    // Explosions are drawn after lighting so they always read at full brightness.
    // Hand-painted flipbooks (gfx/fxbook): baked at the exact size and drawn 1:1, never scaled, so they stay as crisp
    // as the sprites. Explosions come out 1.5x the hit radius (owner 27.10.: Tollan's still look a notch more unfair).
    this.veil.measure(run.particles, run.rings, r.w, r.h, (x, y, pad) => r.onScreen(x, y, pad), dt);
    for (const p of run.particles) {
      if ((p.kind !== "boom" && p.kind !== "fx") || p.text === "scorch" || p.text === "splat" || !r.onScreen(p.x, p.y, p.size * 1.6 + 20)) continue;
      const frames = p.kind === "boom" ? blastFx(p.el === "none" || !p.el ? "none" : p.el, p.size * 1.5) : fxFrames(p.text ?? "spark", p.el ?? "none", p.size, p.angle ?? 0);
      // A big blast drives a ring of dust along the ground, under the fireball.
      if (p.kind === "boom" && p.size >= 24) {
        const dust = fxFrames("dust", "none", p.size * 1.7), d = dust[Math.min(dust.length - 1, Math.floor((1 - p.life / p.max) * dust.length))];
        c.globalAlpha = 0.8 * this.veil.now * this.veil.now; c.drawImage(d, X(p.x - d.width / 2), Y(p.y - d.height / 2 + p.size * 0.25)); c.globalAlpha = 1;
      }
      const img = frames[Math.min(frames.length - 1, Math.floor((1 - p.life / p.max) * frames.length))];
      c.globalAlpha = this.veil.of(1 - p.life / p.max); c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
    }
    c.globalAlpha = 1;
    // Emissive layer after lighting: beams, particles, glows. "screen", not "screen": light over light grows brighter and keeps
    // its colour, twenty shots in a row are a red stream and not a white cloud. Fronts are drawn, not shone: they stay lines.
    c.globalCompositeOperation = "screen";
    for (const g of run.rings) {
      const a = Math.max(0, 1 - g.r / g.max);
      if (g.el === "toxic" && g.smash && !g.hostile) { this.bassRing(g.x, g.y, g.r, a, g.width, g.color, g.big ?? false); continue; }
      if (g.el === "fire" && !g.hostile) { c.globalCompositeOperation = "source-over"; this.fireRing(g.x, g.y, g.r, a, g.big ?? false); c.globalCompositeOperation = "screen"; continue; }
      if (g.big) { c.globalAlpha = a * 0.22; pixBand(c, X(g.x), Y(g.y), g.r, g.r * 0.72, g.width * 3.5, g.color); }
      c.globalCompositeOperation = "source-over"; pixShock(c, X(g.x), Y(g.y), g.r, g.r * 0.72, Math.max(2, g.width * (0.5 + a) * 0.8), Math.min(1, a * 1.4) * (g.hostile ? 1 : this.veil.now), g.color, g.max); c.globalCompositeOperation = "screen";
    }
    // Ultimate drops: meteors streak in from the upper right, the giant duck falls straight down.
    for (const t of run.telegraphs) {
      if (!t.drop) continue;
      const k = Math.min(1, t.t / t.max);
      if (t.drop === "meteor") {
        const hx = t.x + (1 - k) * 160, hy = t.y - (1 - k) * 260;
        c.globalAlpha = 0.9;
        pixLine(c, X(hx + 40), Y(hy - 65), X(hx), Y(hy), 7, "#ff6a2a", true); pixLine(c, X(hx + 20), Y(hy - 32), X(hx), Y(hy), 3, "#ffe08a", true);
        c.drawImage(r.glow("#ff8a3a", 14), X(hx - 14), Y(hy - 14));
      } else {
        const img = duck(Math.floor(this.t * 10), true), s = 2.6 * (0.5 + k * 0.5);
        const w = img.width * s, h = img.height * s, y = t.y - (1 - k * k) * 320;
        c.globalAlpha = 1;
        c.globalCompositeOperation = "source-over";
        c.drawImage(img, X(t.x - w / 2), Y(y - h), w, h);
        c.globalCompositeOperation = "screen";
        c.globalAlpha = 0.4 * k;
        c.drawImage(r.glow("#7ad8ff", 40), X(t.x - 40), Y(y - h / 2 - 40));
      }
      c.globalAlpha = 1;
    }
    // Weapon sweeps and cut marks: baked pixel crescents and strokes (gfx/fxbook) instead of anti-aliased arcs.
    c.globalCompositeOperation = "source-over";
    for (const p of run.particles) {
      if (p.kind === "fang") { const k = 1 - p.life / p.max, a = p.angle ?? 0, s = fang(Math.cos(a), Math.sin(a), p.arc ?? 30, p.size, p.color, 9), back = k < 0.45 ? 0 : (k - 0.45) * 40; c.globalAlpha = k > 0.8 ? 0.5 : 1; c.drawImage(s, X(p.x - Math.cos(a) * back) - (s.width >> 1), Y(p.y - Math.sin(a) * back) - (s.height >> 1)); c.globalAlpha = 1; continue; } // a tooth of the Big Bite
      if (p.kind !== "slash" && p.kind !== "cut") continue;
      if (!r.onScreen(p.x, p.y, p.size + 30)) continue;
      c.globalAlpha = this.veil.swing(1 - p.life / p.max);
      if (p.kind === "slash") { drawSweep(c, X(p.x), Y(p.y), p.color, p.size * 0.95, p.angle ?? 0, p.arc ?? 1.2, 1 - p.life / p.max); continue; }
      const fr = cutFx(p.color, p.size, p.angle ?? 0), img = fr[Math.min(fr.length - 1, Math.floor((1 - p.life / p.max) * fr.length))];
      c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
    }
    c.globalCompositeOperation = "source-over";
    // Death pops: the body jumps, flashes white, squashes flat and fades.
    let room = FALLS; for (const p of run.particles) if (p.kind === "corpse" && this.longFall.get(p)) room -= FALL_COST[p.el ?? "hit"] ?? 1;
    for (const p of run.particles) {
      if (p.kind !== "corpse" || !r.onScreen(p.x, p.y, 60) || (r.full && this.hits.holds(p))) continue;
      const f = foeSprite(p.text as Enemy["kind"], !!p.big), k = 1 - p.life / p.max;
      if (p.text === "ratking" || BOSSES[p.text as Enemy["kind"]]) { this.bossFall(p, f, k); continue; }
      let long = this.longFall.get(p); // decided once, when it falls: nobody changes in the middle of it
      if (long === undefined) { const cost = FALL_COST[p.el ?? "hit"] ?? 1; long = run.enemies.length <= POPS && !this.lowFx && room >= cost; if (long) room -= cost; this.longFall.set(p, long); }
      if (long) {
        const img = f.frames[0], how = (p.el ?? "hit") as Fall;
        drawFallen(c, X(p.x), Y(p.y), { img, pale: tinted(img, "#fff6ea"), dark: wash(img, "#17100f", 0.84), tint: how === "frost" ? iced(img, f.ax, f.ay, ENEMIES[p.text as Enemy["kind"]].flying ? 0 : (f.wide ?? f.w * 0.6) * 0.85) : how === "toxic" ? wash(img, "#4aa03a", 0.62) : how === "fire" ? wash(img, "#ffa83a", 0.9) : img, ax: f.ax, ay: f.ay, w: f.w, h: f.h, top: f.top ?? f.ay, wide: f.wide ?? f.w }, k, p.size, how, Math.cos(p.angle ?? 0), Math.sin(p.angle ?? 0), p.arc ?? 0.3);
        continue;
      }
      const sy = k < 0.25 ? 1 + k * 1.2 : Math.max(0.05, 1.3 - (k - 0.25) * 1.7), sx = k < 0.25 ? 1 - k * 0.4 : 0.9 + (k - 0.25) * 0.8;
      const lift = k < 0.25 ? -k * 24 : -6 * (1 - k);
      c.save(); c.translate(X(p.x), Y(p.y + lift)); c.scale((p.size < 0 ? -1 : 1) * sx, sy);
      c.globalAlpha = Math.min(1, (1 - k) * 2);
      c.drawImage(k < 0.3 ? f.flash : f.frames[0], -f.ax, -f.ay, f.w, f.h);
      c.restore();
    }
    c.globalAlpha = 1;
    for (const p of run.particles) {
      if (p.kind !== "star" || !r.onScreen(p.x, p.y, 40)) continue;
      const life = p.life / p.max, k = 1 - life, R = p.size * (0.7 + Math.min(1, k * 5) * 0.5);
      const star = (rad: number, inner: number, col: string) => { const q: [number, number][] = []; for (let i = 0; i < 16; i++) { const a = p.angle! + (i / 16) * Math.PI * 2, d = i % 2 ? rad * inner : rad * (i % 4 ? 0.8 : 1); q.push([X(p.x) + Math.cos(a) * d, Y(p.y) + Math.sin(a) * d * 0.85]); } pixPoly(c, q, col); };
      c.globalAlpha = Math.min(1, life * 2.5);
      star(R + 2, 0.5, "#1a1418");
      star(R, 0.48, p.color);
      star(R * 0.5, 0.5, "#ffffff");
    }
    c.globalAlpha = 1; c.globalCompositeOperation = "screen";
    for (const b of run.beams) {
      const a = Math.max(0, b.life / b.max);
      if (b.cable && b.pts.length === 2) {
        // Charger Whip: the cable snaps out in a sagging curve that ripples, with the plug at the end (gfx/fun).
        const [p0, p1] = b.pts, len = Math.hypot(p1.x - p0.x, p1.y - p0.y) || 1, nx = -(p1.y - p0.y) / len, ny = (p1.x - p0.x) / len;
        const steps = Math.max(8, Math.round(len / 2)), reach = Math.min(1, (1 - a) * 4);
        c.globalCompositeOperation = "source-over"; c.globalAlpha = Math.min(1, a * 2);
        for (let k = 0; k <= steps * reach; k++) {
          const t = k / steps, wave = Math.sin(t * Math.PI) * (10 * a) * Math.sin(t * 9 - this.t * 40);
          const qx = X(p0.x + (p1.x - p0.x) * t + nx * wave), qy = Y(p0.y + (p1.y - p0.y) * t + ny * wave);
          if (b.style === "tongue") { c.fillStyle = "#14111f"; c.fillRect(qx - 2, qy - 2, 5, 5); c.fillStyle = "#c83a6a"; c.fillRect(qx - 1, qy - 1, 3, 3); c.fillStyle = "#ff8ab4"; c.fillRect(qx - 1, qy - 1, 2, 1); }
          else { c.fillStyle = "#14111f"; c.fillRect(qx - 1, qy - 1, 4, 4); c.fillStyle = "#a8acc0"; c.fillRect(qx, qy + 1, 2, 1); c.fillStyle = "#ffffff"; c.fillRect(qx, qy, 2, 1); }
        }
        // The tongue ends in a fat sticky tip.
        if (b.style === "tongue" && reach >= 1) { c.fillStyle = "#14111f"; c.fillRect(X(p1.x) - 4, Y(p1.y) - 4, 9, 8); c.fillStyle = "#e84a7a"; c.fillRect(X(p1.x) - 3, Y(p1.y) - 3, 7, 6); c.fillStyle = "#ffb0cc"; c.fillRect(X(p1.x) - 2, Y(p1.y) - 3, 3, 2); }
        if (reach >= 1 && b.style !== "tongue") { const pl = plug(); c.drawImage(pl, X(p1.x) - 4, Y(p1.y) - 2); }
        c.globalCompositeOperation = "screen";
        continue;
      }
      // Jagged beams are re-zigzagged every frame so lightning crackles.
      const pts: { x: number; y: number }[] = [];
      if (b.jag) {
        for (let i = 0; i + 1 < b.pts.length; i++) {
          const p0 = b.pts[i], p1 = b.pts[i + 1], len = Math.hypot(p1.x - p0.x, p1.y - p0.y), n = Math.max(2, Math.round(len / 9));
          const nx = -(p1.y - p0.y) / (len || 1), ny = (p1.x - p0.x) / (len || 1);
          for (let k = 0; k < n; k++) { const t = k / n, off = k === 0 ? 0 : (Math.random() - 0.5) * b.jag * 2; pts.push({ x: p0.x + (p1.x - p0.x) * t + nx * off, y: p0.y + (p1.y - p0.y) * t + ny * off }); }
        }
        pts.push(b.pts[b.pts.length - 1]);
      } else pts.push(...b.pts);
      // Rainbow beams cycle the hue; kept as hex because the laser glow appends an alpha suffix to the colour.
      const color = b.rainbow ? hueHex((this.t * 360 + b.width * 40) % 360) : b.color;
      if (!b.jag && (b.width >= 2 || b.style) && pts.length === 2) {
        // Painted pixel beams (gfx/beams): a laser strip or a water jet, with a muzzle flash and a hit splash at the end.
        const [p0, p1] = pts, water = b.style === "water", pal = water ? "frost" : color, w = water ? b.width * 3 + 2 : Math.round(b.width * 1.4) + 1;
        c.globalCompositeOperation = "source-over";
        drawBeam(c, water ? "water" : "laser", pal, w, X(p0.x), Y(p0.y), X(p1.x), Y(p1.y), this.t + b.width, Math.min(1, a * 3));
        const capF = (book: string, rr: number) => { const fr = fxFrames(book, pal, rr); return fr[Math.floor(this.t * 24) % fr.length]; };
        const end = capF(water ? "splash" : "spark", Math.max(8, w * 1.6)), start = capF("flash", Math.max(6, w));
        c.globalAlpha = Math.min(1, a * 3);
        c.drawImage(end, X(p1.x) - Math.round(end.width / 2), Y(p1.y) - Math.round(end.height / 2) - (water ? 4 : 0));
        if (!water) c.drawImage(start, X(p0.x) - Math.round(start.width / 2), Y(p0.y) - Math.round(start.height / 2));
        c.globalAlpha = 1; c.globalCompositeOperation = "screen";
        continue;
      }
      // Lightning and the remaining thin beams: a dark pixel outline, the colour, a white-hot core, and sparks at the bends.
      const sp = pts.map((p) => ({ x: X(p.x), y: Y(p.y) }));
      c.globalCompositeOperation = "source-over"; c.globalAlpha = a * 0.8;
      pixPath(c, sp, b.width + 4, "#14111f");
      c.globalCompositeOperation = "screen"; c.globalAlpha = a * 0.3;
      pixPath(c, sp, b.width * 3 + 4, color);
      c.globalAlpha = a;
      pixPath(c, sp, b.width + 2, color);
      pixPath(c, sp, Math.max(1, b.width * 0.45), "#ffffff");
      if (b.jag) for (let i = 1; i + 1 < sp.length; i += 2) { c.fillStyle = "#ffffff"; c.fillRect(Math.round(sp[i].x) - 1, Math.round(sp[i].y) - 1, 2, 2); }
    }
    c.globalAlpha = 1;
    // One halo to a place: shots that fly side by side share theirs, so a volley is a band of its colour.
    if (!this.lowFx) { const lit = this.halos; lit.length = 0; for (const s of run.shots) if (!s.flight && s.kind !== "junk" && s.kind !== "pigeon" && s.kind !== "frisbee" && r.onScreen(s.x, s.y, 20)) { const x = Math.round(X(s.x)), y = Math.round(Y(s.y)), n = lit.length; let i = 0; while (i < n && (Math.abs(lit[i] - s.x) >= 9.6 || Math.abs(lit[i + 1] - s.y) >= 9.6)) i += 2; if (i < n) continue; lit.push(s.x, s.y); c.globalAlpha = s.hostile ? 0.3 : 0.4; c.drawImage(pixHalo(s.hostile ? "#ff5a5a" : s.el ? ELEMENT_COLOR[s.el] : "#fff6c0"), x - 12, y - 12); } }
    c.globalAlpha = 1;
    let skip = 0;
    for (const p of run.particles) {
      if (p.kind === "text" || p.kind === "smoke" || p.kind === "shard" || p.kind === "coin" || p.kind === "slash" || p.kind === "boom" || p.kind === "fx" || p.kind === "cut" || p.kind === "fang" || p.kind === "star" || p.kind === "corpse") continue;
      if (this.lowFx && (p.kind === "spark" || p.kind === "ember" || p.kind === "glow") && (skip++ & 1)) continue;
      if ((p.kind === "spark" || p.kind === "ember" || p.kind === "glow") && this.veil.skip(p)) continue;
      if (!r.onScreen(p.x, p.y, 40)) continue;
      const a = Math.max(0, p.life / p.max);
      if (p.kind === "ring" && p.size * 1.2 <= 140 && p.color[0] === "#" && p.color.length === 7) {
        // Pixel shockwave with a bright leading edge (gfx/fxbook) instead of an anti-aliased stroke.
        const fr = ringFx(p.color, p.size * 1.2), img = fr[Math.min(fr.length - 1, Math.floor((1 - a) * fr.length))];
        c.globalAlpha = Math.min(1, a * 1.8) * this.veil.now;
        c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
      } else if (p.kind === "flash" && p.color[0] === "#" && p.color.length === 7) {
        // Anything larger than a spark is light through a lens (gfx/flare); the small ones are a stepped star of a few pixels.
        const fr = p.size >= 18 ? flareFx(p.color, p.size) : flashFx(p.color, p.size), img = fr[Math.min(fr.length - 1, Math.floor((1 - a) * fr.length))];
        c.globalAlpha = this.veil.now;
        c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
      } else if (p.kind === "ring") {
        const rad = p.size * (1.2 - a * 0.6);
        c.globalCompositeOperation = "source-over"; pixShock(c, X(p.x), Y(p.y), rad, rad * 0.7, 2 + Math.min(3, p.size / 130), a, p.color, p.size); c.globalCompositeOperation = "screen";
      } else if (p.kind === "flash") {
        c.globalAlpha = a;
        c.drawImage(r.glow(p.color, Math.max(4, Math.round(p.size))), X(p.x - p.size), Y(p.y - p.size));
      } else if (p.kind === "glow") {
        // A crisp pixel glint (gfx/fxbook) instead of a soft blob; it shrinks through its 4 frames as it fades.
        const fr = twinkle(p.color[0] === "#" && p.color.length === 7 ? p.color : "#ffffff"), img = fr[Math.min(3, Math.floor((1 - a) * 4))];
        c.globalAlpha = Math.min(1, a * 1.5);
        c.drawImage(img, X(p.x) - 3, Y(p.y) - 3);
      } else {
        c.globalAlpha = a;
        c.fillStyle = p.color;
        c.fillRect(X(p.x), Y(p.y), p.size, p.size);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (const p of run.particles) {
      if (p.kind !== "smoke" && p.kind !== "shard" && p.kind !== "coin") continue;
      const a = Math.max(0, p.life / p.max);
      if (p.kind === "smoke") {
        // Painted puff (gfx/fxbook) in the smoke's own colour, cel-shaded and eaten away as it fades.
        const fr = puffFx(p.color[0] === "#" && p.color.length === 7 ? p.color : "#5a5468", p.size * 0.8), img = fr[Math.min(fr.length - 1, Math.floor((1 - a) * fr.length))];
        c.globalAlpha = 0.85;
        c.drawImage(img, X(p.x - img.width / 2), Y(p.y - img.height / 2));
        continue;
      }
      c.globalAlpha = a;
      c.fillStyle = p.color;
      c.fillRect(X(p.x), Y(p.y), p.kind === "coin" ? 2 : p.size, p.kind === "coin" ? 2 : p.size);
    }
    c.globalAlpha = 1;

    // What flies at the player: over the light and every effect.
    for (let i = 0; i < this.danger.length; i += 3) { const img = this.danger[i] as HTMLCanvasElement; c.drawImage(img, Math.round(this.danger[i + 1] as number) - (img.width >> 1), Math.round(this.danger[i + 2] as number) - (img.height >> 1)); }
    this.danger.length = 0;

    // HP bars, shields and floating numbers: always readable on top.
    const crowded = run.enemies.length > 60, spoken = this.speakers(crowded);
    for (const e of run.enemies) {
      if (e.def.boss || !r.onScreen(e.x, e.y, 40) || e.spawn > 0 || (e.kind === "mimic" && e.state === 0) || (e.kind === "gator" && e.state === 1)) continue;
      if (e.kind === "ghostcat" && Math.hypot(e.x - run.px, e.y - run.py) > 110) continue;
      const s = foeSprite(e.kind, e.elite);
      const top = Y(e.y - (s.top ?? s.ay) - (e.def.flying ? 14 : 0)) + 4;
      const recent = run.time - e.numT < 2.2;
      // Review 11.11.: in a crowd every rat carried a bar and the bars hid the fight. Above 60 enemies only elites,
      // structures and shields keep theirs; a shield still shows which element breaks it.
      const plain = !e.elite && !e.def.structure;
      if (crowded && plain && !e.shield) continue;
      if (crowded && !e.def.structure && !spoken.has(e.id)) continue;
      // Colour-blind safety (Steam plan 5): every element shield also shows its own shape, above the lighting.
      if (e.shield && settings.marks) elementMark(c, e.shield.el, Math.round(X(e.x)), Math.round(top - 10), ELEMENT_COLOR[e.shield.el]);
      if ((e.hp < e.max && recent) || (e.shield && (recent || e.shield.hp < e.shield.max)) || e.def.structure || (e.elite && e.hp < e.max)) {
        const w = e.def.structure ? 28 : Math.max(12, Math.min(26, e.r * 2.2));
        if (!(crowded && plain)) {
          c.fillStyle = "#16121f";
          c.fillRect(X(e.x) - w / 2 - 1, top - 1, w + 2, 4);
          c.fillStyle = "#4a1a24";
          c.fillRect(X(e.x) - w / 2, top, w, 2);
          c.fillStyle = e.elite ? "#ffb84a" : e.def.structure ? "#ff8a5a" : "#e84a5a";
          c.fillRect(X(e.x) - w / 2, top, Math.max(0, Math.round(w * (e.hp / e.max))), 2);
        }
        if (e.shield) {
          c.fillStyle = ELEMENT_COLOR[e.shield.el];
          c.fillRect(X(e.x) - w / 2, top - 3, Math.max(0, Math.round(w * (e.shield.hp / e.shield.max))), 2);
        }
      }
    }
    this.playerOnTop(dt); this.pickedUp();
    if (this.showPlayer) rivalWords(c, X, Y, run.rivals, run, this.t);
    if (this.showPlayer) missionWords(c, X, Y, run.missions, run, this.t, r.w, run.px, run.py);
    if (this.showPlayer && run.deeds) deedWords(c, X, Y, run.deeds, run, this.t, (x, y, m) => r.onScreen(x, y, m));
    if (this.showPlayer) palGlow(c, X, Y, pals, run, this.t, r.w, r.h);
    // Review 11.11.: in a crowd the numbers piled into one unreadable block over the fight. Each number now claims
    // its box: crits and callouts first, then the freshest plain hits; a plain number that would cover another is
    // left out, a crit moves up a line instead. Drawing only, the simulation is untouched.
    const texts = this.texts; texts.length = 0;
    if (settings.numbers !== "off") for (const p of run.particles) if (p.kind === "text" && (p.big || settings.numbers === "all") && r.onScreen(p.x, p.y, 30)) texts.push(p);
    texts.sort((p, q) => (q.big ? 1 : 0) - (p.big ? 1 : 0) || q.life / q.max - p.life / p.max);
    const boxes = this.textBoxes; let nb = 0, told = 0;
    // The own Stray's box is taken from the start: numbers step up over its head instead of covering it.
    if (this.showPlayer && this.pImg) { boxes[nb++] = this.pX - 11; boxes[nb++] = Y(run.py) - Math.round(this.rise) - 32; boxes[nb++] = this.pX + 11; boxes[nb++] = Y(run.py) + 8; }
    const most = crowded ? 12 : 40;
    for (const p of texts) {
      if (told >= most && /^\d/.test(p.text!)) continue; // callouts always speak
      const a = Math.min(1, (p.life / p.max) * 2.5), age = p.max - p.life;
      // Crits pop in at triple size and settle to double.
      const s = p.big ? (age < 0.07 ? 3 : 2) : 1;
      const w = p.text!.length * 4 * s, h = 6 * s;
      const x0 = X(p.x) - w / 2; let y0 = Y(p.y), free = false;
      for (let tries = p.big ? 5 : 1; tries > 0 && !free; tries--) {
        free = true;
        for (let i = 0; i < nb; i += 4) if (x0 < boxes[i + 2] && x0 + w > boxes[i] && y0 < boxes[i + 3] && y0 + h > boxes[i + 1]) { free = false; break; }
        if (!free) y0 -= h + 1;
      }
      if (!free) continue;
      told++;
      boxes[nb++] = x0 - 1; boxes[nb++] = y0 - 1; boxes[nb++] = x0 + w + 1; boxes[nb++] = y0 + h + 1;
      c.globalAlpha = a;
      floating(c, p.text!, x0, y0, p.color, s);
    }
    c.globalAlpha = 1;
    // Player health bar under the feet, Tollan style.
    const hpw = this.showPlayer ? 24 : 0, foot = Y(run.py) - Math.round(this.hop.floor);
    c.fillStyle = "#16121f";
    if (hpw) c.fillRect(X(run.px) - hpw / 2 - 1, foot + 3, hpw + 2, 4);
    c.fillStyle = "#4a1a24";
    c.fillRect(X(run.px) - hpw / 2, foot + 4, hpw, 2);
    c.fillStyle = run.hp / run.stats.maxHp < 0.3 ? "#ff5a4a" : "#7ee08a";
    c.fillRect(X(run.px) - hpw / 2, foot + 4, Math.round(hpw * (run.hp / run.stats.maxHp)), 2);
    if (run.classId === "bull" && hpw) {
      c.fillStyle = "#16121f"; c.fillRect(X(run.px) - hpw / 2 - 1, foot + 7, hpw + 2, 3);
      c.fillStyle = run.rage >= 1 ? (Math.floor(this.t * 10) % 2 ? "#ffffff" : "#ff3a3a") : "#ff3a3a";
      c.fillRect(X(run.px) - hpw / 2, foot + 8, Math.round(hpw * run.rage), 1);
    }
    // Off-screen pointers to the boss, gold rat and shrines when holding a key.
    this.pointers();
    if (r.full) this.moonlight.sparks(c, r.ox, r.oy, r.w, r.h, dt, this.lowFx);
    this.weather.overlay(c, r, run.map, dt, this.t, this.lowFx);
    r.vignette();
    // Low health: the screen edge pulses red with a heartbeat rhythm (lub-dub), stronger the closer to death.
    const hpk = run.hp / run.stats.maxHp;
    if (hpk < 0.3 && run.phase === "play") {
      const beat = this.t % 0.85, pulse = Math.max(Math.exp(-beat * 9), 0.7 * Math.exp(-Math.abs(beat - 0.2) * 12));
      const k = (1 - hpk / 0.3) * 0.55 + 0.2;
      const g = c.createRadialGradient(r.w / 2, r.h / 2, r.h * 0.3, r.w / 2, r.h / 2, r.h * 0.85);
      g.addColorStop(0, "rgba(160,0,20,0)");
      g.addColorStop(1, `rgba(170,0,24,${(k * (0.55 + 0.45 * pulse)).toFixed(3)})`);
      c.fillStyle = g; c.fillRect(0, 0, r.w, r.h);
    }
    // Fire ring nearby: the screen edge facing it glows, so the ring reads even when it sits off-screen
    // (phones in portrait see far less width than the ring spans).
    if (run.arena && !run.arena.hall && run.phase === "play") {
      const a = run.arena, rr = run.arenaRadius(), dx = run.px - a.x, dy = run.py - a.y, dist = Math.hypot(dx, dy) || 1;
      const gap = rr - dist;
      if (gap < 150 && dist > 1) {
        const ux = dx / dist, uy = dy / dist, cx = r.w / 2, cy = r.h / 2;
        // Where a ray from the screen centre toward the rim leaves the screen.
        const tx = ux ? (ux > 0 ? r.w - cx : -cx) / ux : Infinity, ty = uy ? (uy > 0 ? r.h - cy : -cy) / uy : Infinity, t = Math.min(tx, ty);
        const ex = cx + ux * t, ey = cy + uy * t, depth = 70;
        const g = c.createLinearGradient(ex, ey, ex - ux * depth, ey - uy * depth);
        const al = Math.min(0.75, (1 - Math.max(0, gap) / 150) * 0.75) * (0.8 + 0.2 * Math.sin(this.t * 10));
        const [tint, k] = edgeTint(run); g.addColorStop(0, `rgba(${tint},${(al * k).toFixed(3)})`);
        g.addColorStop(1, `rgba(${tint},0)`);
        c.fillStyle = g; c.fillRect(0, 0, r.w, r.h);
      }
    }
    if (run.hurtT > 0) {
      c.fillStyle = `rgba(255,40,40,${run.hurtT * (settings.calmFlash ? 0.15 : 0.5)})`;
      c.fillRect(0, 0, r.w, r.h);
    }
    if (run.tower) towerFront(c, r.w, r.h, X, Y, run.tower, this.t, settings.calmFlash);
    this.cinematics();
    run.ultFlash = Math.max(0, run.ultFlash - dt * 2.2);
    r.present();
  }

  // Ultimate flash and letterbox bars, death slow-motion tint.
  private cinematics() {
    const { run, r } = this;
    const c = r.ctx;
    const ult = ULTIMATES[run.classId];
    if (run.ultFlash > 0) {
      c.globalAlpha = Math.min(1, run.ultFlash) * (settings.calmFlash ? 0.18 : 0.75);
      c.fillStyle = run.classId === "cat" ? "#ffffff" : ult.color;
      c.fillRect(0, 0, r.w, r.h);
      c.globalAlpha = 1;
    }
    const bar = run.ultT > 0 ? Math.min(1, run.ultT * 4, (ult.duration - run.ultT) * 6) : 0;
    this.bars += (bar - this.bars) * 0.25;
    if (this.bars > 0.02) {
      const h = Math.round(this.bars * 18);
      c.fillStyle = "#05050a";
      c.fillRect(0, 0, r.w, h);
      c.fillRect(0, r.h - h, r.w, h);
      c.fillStyle = ult.color;
      c.fillRect(0, h, r.w, 1);
      c.fillRect(0, r.h - h - 1, r.w, 1);
    }
    if (run.phase === "dead") {
      this.deathT += 1 / 60;
      const k = Math.min(1, this.deathT * 1.5);
      c.globalCompositeOperation = "saturation";
      c.globalAlpha = k;
      c.fillStyle = "#808080";
      c.fillRect(0, 0, r.w, r.h);
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = k * 0.35;
      c.fillStyle = "#3a0010";
      c.fillRect(0, 0, r.w, r.h);
      c.globalAlpha = 1;
      // The city loses its colours, whoever fell keeps theirs, and the light closes round them.
      if (this.pImg) { c.save(); c.translate(this.pX, this.pY); if (this.pDir < 0) c.scale(-1, 1); c.drawImage(this.pImg, -this.pImg.width / 2, 0); c.restore(); }
      const q = Math.min(1, this.deathT / 1.15), cx = Math.round(run.px - r.ox), cy = Math.round(run.py - r.oy) - 10, R = Math.round(46 + (1 - q) ** 2 * r.w * 0.62); c.fillStyle = "#08040c";
      for (const [more, a] of [[0, 0.45], [12, 0.5], [26, 1]]) { c.globalAlpha = a; const rr = R + more; for (let y = 0; y < r.h; y += 2) { const d = (y + 1 - cy) / 0.8, w = Math.abs(d) < rr ? Math.round(Math.sqrt(rr * rr - d * d) / 2) * 2 : 0; if (!w) c.fillRect(0, y, r.w, 2); else { if (cx - w > 0) c.fillRect(0, y, cx - w, 2); if (cx + w < r.w) c.fillRect(cx + w, y, r.w - cx - w, 2); } } }
      c.globalAlpha = 1;
    }
  }
  private bars = 0;
  private deathT = 0;

  // Burning Man: an inner ring of tall blazes, a counter-rotating outer ring and pillars behind,
  // all depth-sorted with the player so front flames cover the body.
  private burningMan(list: { y: number; draw: () => void }[]) {
    const { run, r } = this;
    const c = r.ctx, X = (v: number) => Math.round(v - r.ox), Y = (v: number) => Math.round(v - r.oy);
    const put = (x: number, y: number, img: HTMLCanvasElement, k: number, alpha = 1) =>
      list.push({ y, draw: () => { c.globalAlpha = alpha; c.drawImage(img, X(x - (img.width * k) / 2), Y(y - img.height * k + 2), img.width * k, img.height * k); c.globalAlpha = 1; } });
    // Hot ground glow under the aura.
    list.push({ y: run.py - 40, draw: () => { c.globalAlpha = 0.6; c.drawImage(r.glow("#ff4fd8", 32), X(run.px - 60), Y(run.py - 26), 120, 52); c.globalAlpha = 1; } });
    // Integer scales only, so the pixel art stays crisp; the pulse is a bob, not a resize.
    for (let i = 0; i < 3; i++) put(run.px + (i - 1) * 16, run.py - 6 - Math.round(Math.abs(Math.sin(this.t * 6 + i)) * 4), blaze(Math.floor(this.t * 14 + i * 2), "hell"), 2, 0.85);
    for (let i = 0; i < 10; i++) {
      const a = this.t * 2.6 + (i / 10) * Math.PI * 2;
      // Behind and beside the body the fire stands tall; in front it only licks round the feet, so the hero wears it like a crown.
      const front = Math.sin(a) > 0.1 && Math.abs(Math.cos(a)) < 0.75;
      put(run.px + Math.cos(a) * 24, run.py + Math.sin(a) * 10 - Math.round(Math.abs(Math.sin(this.t * 9 + i)) * (front ? 1 : 3)), front ? flame(Math.floor(this.t * 13 + i * 1.3), "hell") : blaze(Math.floor(this.t * 14 + i * 1.3), "hell"), 1);
    }
    for (let i = 0; i < 16; i++) {
      const a = -this.t * 1.8 + (i / 16) * Math.PI * 2;
      put(run.px + Math.cos(a) * 46, run.py + Math.sin(a) * 19, flame(Math.floor(this.t * 12 + i * 1.7), i % 4 ? "hell" : "fire"), 1);
    }
  }

  // Grave Shift ghosts: the enemy they used to be, see-through and glowing green, fading at the end.
  private drawGhost(a: Ally) {
    const { r } = this;
    const c = r.ctx, s = foeSprite(a.kind, false), hi = s.top ?? s.ay;
    const x = Math.round(a.x - r.ox), y = Math.round(a.y - r.oy - 2 - Math.abs(Math.sin(a.t * 4)) * 2);
    const fade = Math.min(1, a.life / 1.2, a.t * 4);
    c.save(); c.translate(x, y); if (a.face < 0) c.scale(-1, 1);
    const fr = Math.floor(a.t * 8) % s.frames.length;
    if (a.art) {
      // Baby dragons from Dragon Eggs: their own sprite, flapping, a little flame now and then.
      const img = ART[a.art]?.(Math.floor(a.t * 8));
      c.restore();
      if (img) { c.globalAlpha = fade; c.save(); c.translate(x, y - 10); if (a.face < 0) c.scale(-1, 1); c.drawImage(img, -Math.round(img.width / 2), -Math.round(img.height / 2)); c.restore(); c.globalAlpha = 1; }
      return;
    }
    if (a.charm) {
      // Mind Control puppets: the enemy itself, tinted violet, a hypno spiral turning over its head.
      c.globalAlpha = fade; c.drawImage(s.frames[fr], -s.ax, -s.ay, s.w, s.h);
      c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.35 * fade; c.drawImage(r.glow("#c39bff", 14), -14, -hi / 2 - 14);
      c.restore(); c.globalAlpha = fade; c.globalCompositeOperation = "source-over";
      pixPath(c, Array.from({ length: 14 }, (_, i) => { const ang = i * 0.7 + a.t * 8, d = i * 0.35; return { x: x + Math.cos(ang) * d, y: y - hi - 6 + Math.sin(ang) * d * 0.6 }; }), 1, "#c39bff"); c.globalAlpha = 1;
      return;
    }
    if (a.pet) {
      // Good Boy hounds: solid, with a gold collar so they read as friendly.
      c.globalAlpha = fade; c.drawImage(s.frames[fr], -s.ax, -s.ay, s.w, s.h);
      c.fillStyle = "#ffd25c"; c.fillRect(2, -hi + 6, 4, 2);
      c.restore(); c.globalAlpha = 1;
      c.fillStyle = "#ffd25c"; c.fillRect(x - 1, y - hi - 6, 3, 3);
      return;
    }
    c.globalAlpha = 0.7 * fade; c.drawImage(ghostFrame(a.kind, fr, s.frames[fr]), -s.ax, -s.ay, s.w, s.h);
    c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.25 * fade; c.drawImage(r.glow("#8cf05a", 14), -14, -hi / 2 - 14);
    c.restore();
    c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
  }

  // What stands on the ground this frame, for the shadows it throws, and the shockwaves that bend the picture.
  private standing() {
    const { run, r } = this, o = r.occluders, SOLID = new Set(["lamp", "tree", "crate", "barrel", "trash", "hydrant", "bollard", "dumpster", "vending", "planter", "cone", "bench", "phone_booth", "statue"]);
    o.length = 0; r.shocks.length = 0; r.low = this.lowFx; r.lift = 1;
    if (this.showPlayer) o.push({ x: run.px, y: run.py - 1, r: 8, h: 58, w: 24 });
    for (const e of run.enemies) if (!e.dead && e.spawn <= 0 && !(e.kind === "gator" && e.state === 1) && r.onScreen(e.x, e.y, 40)) o.push({ x: e.x, y: e.y - 1, r: Math.min(26, e.def.flying ? e.r * 0.8 : e.r + 1), h: e.boss ? 150 : e.def.flying ? 0 : Math.max(26, Math.min(78, e.r * 4.6)), w: e.boss ? 72 : e.r * 1.8 + 8 });
    this.hits.stands(run, o);
    for (const a of run.allies) if (r.onScreen(a.x, a.y, 30)) o.push({ x: a.x, y: a.y - 1, r: 5, h: 30, w: 12 });
    for (let by = Math.floor((r.oy - 40) / 256); by <= Math.floor((r.oy + r.h + 40) / 256); by++) for (let bx = Math.floor((r.ox - 40) / 256); bx <= Math.floor((r.ox + r.w + 40) / 256); bx++)
      for (const p of this.buckets.get(by * 1000 + bx) ?? []) if (p.hp !== 0 && r.onScreen(p.x, p.y, 90)) { const s = propSprite(p), solid = SOLID.has(p.kind); if (solid || s.ay > 12) o.push({ x: p.x, y: p.y - (solid ? 3 : 1), r: p.kind === "lamp" ? 4 : p.kind === "tree" ? 6 : solid ? Math.max(6, Math.min(16, p.r || (p.w ?? 16) / 2)) : 0, h: s.ay, w: Math.max(s.ax, s.img.width - s.ax) }); }
    if (run.dive) for (const g of run.dive.gates) { const y = (g.y + 1) * 16 - 3; for (const x of [g.x * 16 - 4, (g.x + g.w) * 16 + 4]) if (r.onScreen(x, y, 30)) o.push({ x, y, r: 7 }); }
    if (settings.calmFlash) return;
    for (const p of run.particles) if (p.kind === "ring" && p.size > 95 && r.shocks.length < 6) { const k = 1 - p.life / p.max; r.shocks.push({ x: p.x - r.ox, y: p.y - r.oy, r: p.size * (0.15 + k), k: (1 - k) * Math.min(1, p.size / 220) }); }
    for (const g of run.rings) if (g.max > 90 && r.shocks.length < 8) r.shocks.push({ x: g.x - r.ox, y: g.y - r.oy, r: g.r, k: 0.45 * (1 - g.r / g.max) });
  }
  private pointers() {
    const { run, r } = this;
    const c = r.ctx;
    const targets: { x: number; y: number; color: string }[] = [];
    if (run.tower) for (const s of run.tower.stairs) targets.push({ x: s.x, y: s.y, color: "#ffcf6a" });
    if (run.exfil && !run.indoors) targets.push({ x: run.exfil.x, y: run.exfil.y, color: "#5af0a0" });
    if (run.cross) targets.push(...crossTargets(run.cross, run));
    if (run.dive) {
      const d = run.dive;
      if (d.state !== "fight" && !d.shaft) for (const g of d.gates) if (g.exit && g.open && g.from === d.cur.id) targets.push({ x: (g.x + g.w / 2) * 16, y: g.y * 16, color: "#ffd25c" });
      if (d.shaft) targets.push({ x: d.shaft.x, y: d.shaft.y, color: "#8affc8" });
      if (d.state === "fight" && run.enemies.length <= 6) for (const e of run.enemies) targets.push({ x: e.x, y: e.y, color: "#ff8a5a" }); // the last ones never hide
    }
    for (const p of run.pickups) if (p.kind === "relic") targets.push({ x: p.x, y: p.y, color: "#ffd25c" });
    targets.push(...missionTargets(run.missions));
    for (const h of run.street.list) if (h.kind === "bounty" && h.target && !h.target.dead) targets.push({ x: h.target.x, y: h.target.y, color: "#ff6a3a" }); else if (h.kind === "fight" || h.kind === "drop" || h.kind === "dealer") targets.push({ x: h.x, y: h.y, color: h.kind === "fight" ? "#e8e4dc" : h.kind === "dealer" ? "#c84aff" : "#ff8a5a" });
    for (const e of run.enemies) if (e.def.boss || e.kind === "goldrat") targets.push({ x: e.x, y: e.y, color: e.kind === "goldrat" ? "#ffd25c" : "#ff4a5a" });
    if (run.keys > 0) for (const o of run.objectives) if (o.kind === "shrine" && !o.used) targets.push({ x: o.x, y: o.y, color: "#ffd25c" });
    radioSigns(c, r, run, this.t); deedPointer(c, r, run, this.t);
    for (const t of targets) {
      if (r.onScreen(t.x, t.y, -10)) continue;
      const cx = r.w / 2, cy = r.h / 2, dx = t.x - (r.ox + cx), dy = t.y - (r.oy + cy);
      const k = Math.min((cx - 14) / Math.abs(dx || 1), (cy - 14) / Math.abs(dy || 1));
      const x = cx + dx * k, y = cy + dy * k, a = Math.atan2(dy, dx);
      const mx = Math.round(x), my = Math.round(y), ca = Math.cos(a), sa = Math.sin(a), tip = (l: number, b: number, h: number, col: string) => pixPoly(c, [[mx + l * ca, my + l * sa], [mx + b * ca + h * sa, my + b * sa - h * ca], [mx + b * ca - h * sa, my + b * sa + h * ca]], col);
      tip(8, -5, 6, "#16121f"); tip(6, -4, 4, t.color);
    }
  }

  // Dash afterimages: the frame the player had, as a silhouette in the class colour, fading out behind them.
  private trail: { x: number; y: number; img: HTMLCanvasElement; dir: number; t: number }[] = [];
  private texts: Run["particles"] = [];
  // Who may carry a sign and a bar. In a crowd every shield and elite had its own and twenty of them lay on top of each
  // other: now one speaks for its spot. Whoever spoke in the last frame keeps the word, so nothing flickers.
  private spoken = new Set<number>();
  private spots: number[] = [];
  private speakers(crowded: boolean) {
    const was = this.spoken; if (!crowded) { was.clear(); return was; }
    const now = new Set<number>(), at = this.spots; at.length = 0;
    const take = (e: Enemy, gap: number) => {
      const y = e.y - e.r * 1.6; for (let i = 0; i < at.length; i += 2) if (Math.abs(at[i] - e.x) < gap && Math.abs(at[i + 1] - y) < gap * 0.72) return;
      at.push(e.x, y); now.add(e.id);
    };
    const want = (e: Enemy) => !e.dead && !e.def.boss && !e.def.structure && (e.shield || e.elite) && Math.abs(e.x - this.run.px) < 520 && Math.abs(e.y - this.run.py) < 320;
    for (const e of this.run.enemies) if (was.has(e.id) && want(e)) take(e, 15);
    for (const e of this.run.enemies) if (!was.has(e.id) && e.elite && want(e)) take(e, 22);
    for (const e of this.run.enemies) if (!was.has(e.id) && !e.elite && want(e)) take(e, 22);
    return (this.spoken = now);
  }
  private textBoxes: number[] = [];
  // The player's last drawn frame, for the see-through silhouette when the crowd stands in front.
  /** How high over the street the player is drawn: lifted by somebody, or hopping over a car (world/low). */
  private hop = new Hop(); private hopAt = { x: 0, y: 0 }; private get rise() { return this.run.lift * 80 + this.hop.z; }
  /** What one stands on here, if it is something one hops on to. */
  private onTop(x: number, y: number) { const p = this.run.rules >= 6 ? this.run.col.under(x, y) : undefined, h = p ? softness(p) - 1 : 0; return h > 0 ? { h, y: p!.y, p: p! } : null; }
  /** The thing he stands on, or is hopping on to or off from: he is drawn in front of it, and it does not turn to glass. */
  private perchOn: Prop | null = null;
  /** The way the player is drawn over things: jumps off a moment before the edge, lands on the roof of the car or behind it. */
  private hopStep(dt: number) {
    const { run, hopAt: q } = this, far = Math.hypot(run.px - q.x, run.py - q.y) > 40 || !dt, vx = far ? 0 : (run.px - q.x) / dt, vy = far ? 0 : (run.py - q.y) / dt; q.x = run.px; q.y = run.py;
    if (run.rules < 6) return; const here = this.onTop(run.px, run.py), there = this.onTop(run.px + vx * 0.09, run.py + vy * 0.09), on = here?.h ?? 0, next = there?.h ?? 0;
    if (far) this.hop.reset();
    const down = this.hop.step(dt, on, next); this.perchOn = here?.p ?? (this.hop.up ? there?.p ?? this.perchOn : null);
    if (down && run.particles.length < 820) for (const s of [-1, 1]) run.particles.push({ x: run.px + s * 5, y: run.py - on, vx: s * 16, vy: -6, life: 0.3, max: 0.3, color: "#b8b0a8", size: 2, kind: "fx", text: "puff", el: "#b8b0a8" });
  }
  /** The crowd that comes up after him. */
  private climb = new WeakMap<Enemy, Hop>();
  private climbed(e: Enemy, dt: number) { const near = Math.abs(e.x - this.run.px) < 90 && Math.abs(e.y - this.run.py) < 70, h = this.climb.get(e); if (!h && !near) return 0; const on = e.def.flying || e.def.boss ? 0 : this.onTop(e.x, e.y)?.h ?? 0; if (!h && !on) return 0; const q = h ?? new Hop(); if (!h) this.climb.set(e, q); q.step(dt, on, 0); if (!on && q.z <= 0) this.climb.delete(e); return q.z; }
  private pImg: HTMLCanvasElement | null = null; private pX = 0; private pY = 0; private pDir = 1;
  private trailT = 0;
  private wasDash = false;
  private snap: { x: number; y: number; img: HTMLCanvasElement; dir: number; t: number } | null = null;
  private stepK = -1;
  /** How awakened the Stray looks (gfx/look), what Street Cred gives it from the start, and the last rank shown. */
  waking: Look | undefined;
  baseRank = 0;
  private lastRank = -1;
  // A new rank: light breaks out of the Stray. Two rings, a flash and embers in the colour of the build.
  private awaken(look: Look) {
    const { run } = this, [c0, c1, c2] = look.cols, P = run.particles;
    run.onEvent("toast", look.rank >= 3 ? "FULLY AWAKENED!" : look.rank === 2 ? "YOUR POWER BURNS" : "SOMETHING STIRS");
    P.push({ x: run.px, y: run.py - 6, vx: 0, vy: 0, life: 0.7, max: 0.7, color: c1, size: 90 + look.rank * 45, kind: "ring" });
    P.push({ x: run.px, y: run.py - 18, vx: 0, vy: 0, life: 0.5, max: 0.5, color: c1, size: Math.min(64, 40 + look.rank * 8), kind: "flash" });
    for (let i = 0; i < 14 + look.rank * 12; i++) { const a = Math.random() * Math.PI * 2, v = 30 + Math.random() * 110; P.push({ x: run.px + Math.cos(a) * 6, y: run.py - 16 + Math.sin(a) * 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 50, life: 0.5 + Math.random() * 0.5, max: 1, color: [c0, c1, c2][i % 3], size: 2 + (i % 3 === 0 ? 1 : 0), kind: "spark" }); }
  }
  /** What a skill keeps turning round whoever plays it: scooters, bags of peas, the fridge, the flame of the breath. */
  private orbits(dt: number, former: boolean) {
    const { run, r } = this, c = r.ctx, ox = r.ox, oy = r.oy, X = (x: number) => Math.round(x - ox), Y = (y: number) => Math.round(y - oy);
    for (const sk of run.skills) {
      if (!this.showPlayer && ROUND_HIM.has(sk.id)) continue; // whoever is on the way home took it along
      if (sk.id === "neonbeam" && sk.data[0] > 0 && this.showPlayer) {
        // The disco ball hangs over the player while the lasers sweep, turning (gfx/fun).
        const img = discoBall(Math.floor(this.t * 10));
        c.drawImage(img, X(run.px) - Math.round(img.width / 2), Y(run.py - 40) - img.height + 10 + Math.round(Math.sin(this.t * 4)));
      }
      if (sk.id === "spraycan" && sk.evo) for (let i = 0; i < 6; i++) {
        // Operation Breadcrumb: the flock circling overhead.
        const a = this.t * 1.6 + (i / 6) * Math.PI * 2, bx = run.px + Math.cos(a) * 60, by = run.py - 70 + Math.sin(a) * 18;
        const img = pigeon(Math.floor(this.t * 14) + i);
        c.save(); c.translate(X(bx), Y(by)); if (-Math.sin(a) < 0) c.scale(-1, 1); c.drawImage(img, -12, -10); c.restore();
      }
      if (sk.id === "snowglobe") for (let i = 0; i < sk.data.length; i += 2) {
        // Frozen Peas: bags tumbling round the orbit with a cold puff now and then.
        const bx = sk.data[i], by = sk.data[i + 1], g = rotated(peasBag(), "peas", this.t * 5 + i);
        c.fillStyle = "#0005"; c.fillRect(X(bx) - 4, Y(by + 14), 8, 2);
        c.drawImage(g, X(bx) - g.width / 2, Y(by) - g.height / 2);
        if (Math.random() < 0.08 && run.particles.length < 850) run.particles.push({ x: bx, y: by + 4, vx: 0, vy: 8, life: 0.5, max: 0.5, color: "#e8faff", size: 1, kind: "glow" });
      }
      if (sk.id === "hottrail" && this.showPlayer && (run.moving || run.dashT > 0)) {
        // Hot Flip-Flops: little flames lick up from the player's feet while walking.
        for (let i = 0; i < 2; i++) { const img = flame(Math.floor(this.t * 14 + i * 3), "fire"); c.globalAlpha = 0.85; c.drawImage(img, X(run.px - 6 + i * 7), Y(run.py - 10)); }
        c.globalAlpha = 1;
      }
      if (sk.id === "seedgun") for (let i = 1; i < sk.data.length; i += 4) { const img = turret(Math.floor(this.t * 8)); c.drawImage(img, X(sk.data[i] - 10), Y(sk.data[i + 1] - 20)); }
      if (sk.level >= 7 && this.showPlayer && !former) {
        // Ascended: a slow golden halo under the player.
        c.globalAlpha = 0.55 + Math.sin(this.t * 4) * 0.15;
        pixArc(c, X(run.px), Y(run.py), 22, 9, 2, "#ffd25c", this.t * 2, this.t * 2 + Math.PI * 1.6);
        pixArc(c, X(run.px), Y(run.py), 26, 11, 1, "#fff6c0", -this.t * 3, -this.t * 3 + Math.PI);
        c.globalAlpha = 1;
      }
      if (sk.id === "abduction" && this.showPlayer) {
        const ux = run.px - 4, uy = run.py - 62 + Math.round(Math.sin(this.t * 3) * 2);
        if (sk.t < 1.05) for (const id of sk.data) {
          const e = run.enemies.find((q) => q.id === id);
          if (!e) continue;
          const lift = Math.min(1, sk.t * 3) * 10;
          c.globalAlpha = 0.3; c.fillStyle = "#5af0ff";
          pixPoly(c, [[X(ux + 9), Y(uy + 10)], [X(ux + 17), Y(uy + 10)], [X(e.x + 12), Y(e.y + 2)], [X(e.x - 12), Y(e.y + 2)]]);
          c.globalAlpha = 0.8; pixLine(c, X(ux + 13), Y(uy + 10), X(e.x), Y(e.y - lift), 1, "#c8ffff");
          c.globalAlpha = 1;
        }
        { const u = ufoSprite(Math.floor(this.t * 6)); c.drawImage(u.img, X(ux + 13 - u.ax), Y(uy + 8 - u.ay)); }
      }
      if (sk.id === "breath") this.drawBreath(sk, dt, former);
      // Fine Print: a signed contract floats over every enemy that has one, smouldering faster as it runs out.
      if (sk.id === "fineprint") for (let i = 0; i + 1 < sk.data.length; i += 2) {
        const e = run.enemies.find((q) => q.id === sk.data[i]);
        if (!e || e.dead || !r.onScreen(e.x, e.y, 30)) continue;
        const left = 2.5 - (run.time - sk.data[i + 1]), img = contract(), bob = Math.round(Math.sin(this.t * 6 + i) * 1.5);
        c.drawImage(img, X(e.x) - 6, Y(e.y - e.r * 2 - 18) + bob);
        if (left < 1 && Math.floor(this.t * (left < 0.5 ? 16 : 8)) % 2 === 0) { c.fillStyle = "#ff7a1a"; c.fillRect(X(e.x) - 3, Y(e.y - e.r * 2 - 20) + bob, 6, 2); }
      }
      // Cardboard Box: the player is a box now, peeking out now and then.
      if (sk.id === "cardboardbox" && sk.data[0] > 0 && this.showPlayer) {
        const img = cardboardBox(Math.floor(this.t * 2) % 3 === 0, true), k = img.width < 25 ? 1.4 : 1, w = Math.round(img.width * k), h = Math.round(img.height * k);
        c.drawImage(img, X(run.px) - Math.round(w / 2), Y(run.py) - h, w, h);
      }
      // Hairspray Torch: the can and lighter held out toward the flame.
      if (sk.id === "hairspray" && sk.data[0] > 0 && this.showPlayer) {
        const a = sk.data[2] ?? 0, img = hairspray();
        c.drawImage(img, X(run.px + Math.cos(a) * 12) - 8, Y(run.py - 20 + Math.sin(a) * 6) - 9);
      }
      if (sk.id === "feedback") for (let i = 0; i + 2 < sk.data.length; i += 3) {
        const age = run.time - sk.data[i + 2];
        if (age > (sk.evo ? 3 : 2.1)) continue;
        // A speaker cabinet that thumps with each pulse.
        const sx = X(sk.data[i]), sy = Y(sk.data[i + 1]), thump = (age % 0.5) < 0.1 ? 1 : 0;
        c.fillStyle = "#16121f"; c.fillRect(sx - 7 - thump, sy - 20 - thump, 14 + thump * 2, 20 + thump);
        c.fillStyle = "#2a2a34"; c.fillRect(sx - 6, sy - 19, 12, 18);
        c.fillStyle = "#5a5a66"; c.fillRect(sx - 4, sy - 11, 8, 8); c.fillRect(sx - 2, sy - 17, 4, 4);
        c.fillStyle = "#8cf05a"; c.fillRect(sx - 2, sy - 9, 4, 4);
      }
      if (sk.id === "blizzard") for (let i = 0; i < sk.data.length; i += 2) { this.iceSphere(sk.data[i], sk.data[i + 1], 20, 4); this.globe(sk.data[i], sk.data[i + 1], 10); }
      if (sk.id === "thunderdome") for (let i = 0; i < sk.data.length; i += 2) { const img = droneSprite(Math.floor(this.t * 12 + i)); c.drawImage(img, X(sk.data[i] - 7), Y(sk.data[i + 1] - 5)); }
      // E-Scooter Gang: scooters riding their ring, facing the way they roll, headlight on, a spark at the back wheel.
      if (sk.id === "drones") for (let i = 0; i < sk.data.length; i += 2) {
        const sx = sk.data[i], sy = sk.data[i + 1], dir = Math.sin(Math.atan2((sy - run.py) / 18, (sx - run.px) / 38)) > 0 ? -1 : 1;
        const img = scooter(Math.floor(this.t * 14));
        c.fillStyle = "#0006"; c.fillRect(X(sx) - 8, Y(sy) + 1, 16, 2);
        c.save(); c.translate(X(sx), Y(sy)); if (dir < 0) c.scale(-1, 1); c.drawImage(img, -Math.round(img.width / 2), 1 - img.height); c.restore();
        if (Math.random() < 0.3 && run.particles.length < 850) run.particles.push({ x: sx - dir * 8, y: sy - 1, vx: -dir * 30, vy: -10, life: 0.25, max: 0.25, color: "#c39bff", size: 1, kind: "spark" });
      }
      if (sk.id === "coldshoulder" && sk.data[0]) {
        const rad = sk.data[0];
        // Open Fridge: the fridge floats behind the player, door open, cold light pouring out.
        if (this.showPlayer) { const fimg = fridge(Math.floor(this.t * 3)), fx = run.px - run.face * 22; c.save(); c.translate(X(fx), Y(run.py - 30 + Math.round(Math.sin(this.t * 2.5)))); if (run.face < 0) c.scale(-1, 1); c.drawImage(fimg, -11, 24 - fimg.height); c.restore(); }
        c.globalAlpha = 0.14 + Math.sin(this.t * 4) * 0.04 + (sk.evo ? 0.08 : 0);
        c.fillStyle = sk.evo ? "#bff0ff" : "#7ad8ff";
        ellipse(c, X(run.px), Y(run.py - 2), rad, rad * 0.7);
        c.globalAlpha = 0.75;
        { const rim = pixelRing("#bff0ff", rad, 2, 0.7); c.drawImage(rim, X(run.px) - Math.round(rim.width / 2), Y(run.py - 2) - Math.round(rim.height / 2)); }
        this.iceSphere(run.px, run.py - 14, rad, sk.level + (sk.evo ? 3 : 0));
        // Orbiting snowflakes, more per level.
        c.globalAlpha = 0.9;
        const n = 3 + sk.level * 2 + (sk.evo ? 6 : 0);
        for (let i = 0; i < n; i++) { const a = this.t * (1.2 + (i % 3) * 0.3) + (i / n) * Math.PI * 2, d = rad * (0.55 + (i % 4) * 0.13); c.drawImage(snowflake(), X(run.px + Math.cos(a) * d - 3), Y(run.py - 2 + Math.sin(a) * d * 0.7 - 3)); }
        c.globalAlpha = 1;
      }
    }
  }
  /** Whose attack poses are painted ahead, in the time a picture has left over (main). */
  poses: { aimAhead(): boolean } | null = null; private ranT = 0; private runDir = 0; private turnAt = -9; private stopAt = -9;
  private longFall = new WeakMap<object, boolean>(); // which bodies on the ground fall the long way
  private ultAt = -9; private ultWas = 0; private hurtAt = -9; private hurtWas = 0; private shove = 0;
  private dial = new HourDial(); private veil = new Veil();
  private drawPlayer(dt: number) {
    const { run, r } = this;
    const c = r.ctx;
    // In Night Shift you play the species character itself; the avatar belongs to the world outside.
    const look = (this.waking = lookOf(run, this.baseRank, this.waking)), atlas = speciesAtlas(run.classId as SpeciesId, look);
    const tint = look.rank ? look.cols[1] : TRAIL[run.classId] ?? "#ffffff";
    if (look.rank > this.lastRank && this.lastRank >= 0) this.awaken(look);
    this.lastRank = look.rank;
    // The picture keeps its own clock for the two moments that matter: when the ultimate goes off, and when it hurts.
    if (run.ultT > this.ultWas + 0.3 && this.t - this.ultAt > 0.9) this.ultAt = this.t; // only a start sets that clock; the flash belongs to impacts and relics, too
    if (run.hurtT > this.hurtWas + 0.05) { this.hurtAt = this.t; let near = 90, from: Enemy | null = null; for (const e of run.enemies) { const d = Math.hypot(e.x - run.px, e.y - run.py); if (d < near) { near = d; from = e; } } this.shove = from ? Math.sign(run.px - from.x) || 1 : -run.face; }
    this.ultWas = run.ultT; this.hurtWas = run.hurtT;
    // Pick the animation, then play it from its own start: one-shots run once and hold, the rest loop.
    let anim: SpAnim = "idle";
    if (run.phase === "dead") anim = "die";
    else if (run.phase === "victory" || run.phase === "extracted") anim = "victory";
    else if (run.dashT > 0) anim = "dash";
    else if (this.t - this.ultAt < (run.moving ? 0.5 : SP_FRAMES.ult / SP_FPS.ult)) anim = "ult"; // the whole of it, landing included; whoever runs on lands running
    else if (this.t - this.hurtAt < (run.moving ? 0.16 : SP_FRAMES.hurt / SP_FPS.hurt)) anim = "hurt";
    // A cast starts the swing, and the swing plays to its end even when the cast itself was shorter. A new cast
    // only restarts it once the last one is mostly through, or rapid fire would hold it on its first frames.
    const swing = SP_FRAMES.attack / SP_FPS.attack, fresh = run.castT > this.lastCast + 0.05 && this.t - this.atkStart > swing * 0.6;
    if (fresh) this.atkStart = this.t;
    const swinging = this.t - this.atkStart < swing;
    if (anim !== "idle") { /* dead, won, dashing, ultimate or hurt */ }
    else if (swinging && !run.moving) anim = "attack";
    else if (run.moving) anim = "run";
    // Weight: out of a run the body needs four pictures to stand, and one to turn round. Whoever does anything else at once skips them.
    const heads = Math.sign(run.moving && Math.abs(run.aimX) > 0.15 ? run.aimX : 0);
    if (anim === "run") { this.ranT += dt; if (heads && heads !== this.runDir) { if (this.runDir && this.ranT > 0.2) this.turnAt = this.t; this.runDir = heads; } if (this.t - this.turnAt < 0.075 && !swinging) anim = "stop"; }
    else { if (anim === "idle" && this.ranT > 0.25) this.stopAt = this.t; this.ranT = 0; this.runDir = 0; if (anim === "idle" && this.t - this.stopAt < SP_FRAMES.stop / SP_FPS.stop) anim = "stop"; }
    this.stillT = anim === "idle" ? this.stillT + dt : 0;
    if (anim === "idle" && this.stillT > 5) { anim = "idle2"; if (this.stillT > 5.75) this.stillT = 0; }
    // A fresh cast restarts the attack swing.
    if (anim !== this.pAnim || (anim === "attack" && fresh)) { this.pAnim = anim; this.pStart = anim === "attack" ? this.atkStart : this.t; }
    this.lastCast = run.castT; this.poses = POINTS[run.classId] ? atlas : null;
    const frames = atlas.frames[anim], k = Math.max(0, Math.floor((this.t - this.pStart) * SP_FPS[anim]));
    const ache = this.t - this.hurtAt;
    let img = ache < 0.05 && run.phase === "play" ? atlas.flash : frames[SP_ONCE[anim] ? Math.min(frames.length - 1, k) : k % frames.length];
    const pose = run.phase === "play" ? abilityPose(run, this.t) : null;
    if (pose?.anim && img !== atlas.flash) { const f = atlas.frames[pose.anim], q = Math.floor((pose.at ?? 0) * SP_FPS[pose.anim]); img = f[pose.loop ? q % f.length : Math.min(f.length - 1, q)]; if (pose.anim !== "attack") this.pAnim = "idle"; }
    // On the run the legs keep their stride while arms and weapon play the attack. Whoever shoots at something behind him
    // looks at it and walks backwards; a gun points up and down as well, and so does the Wyrm's neck (gfx/aimpose).
    const gaze = run.phase === "play" && run.dashT <= 0 ? gazeOf(run) : null, walks = run.moving && Math.abs(run.aimX) > 0.15 ? run.aimX : 0;
    const back = !!gaze && walks * gaze.side < 0, step = anim === "run" && back ? SP_FRAMES.run - 1 - (k % SP_FRAMES.run) : k, still = img === atlas.flash || !!pose?.anim;
    if (!still && (anim === "run" || anim === "attack")) {
      const atk = Math.floor((this.t - this.atkStart) * SP_FPS.attack), held = HELD[run.classId], busy = gaze?.own && POINTS[run.classId] && run.time - gaze.t < 0.24;
      if (busy && held) img = atlas.aimed(anim === "run" ? step : -1, held[Math.floor(this.t * SP_FPS.attack) % held.length], pitchOf(gaze.a));
      else if (gaze?.own && swinging && POINTS[run.classId]) img = atlas.aimed(anim === "run" ? step : -1, atk, pitchOf(gaze.a));
      else if (anim === "run") img = swinging ? atlas.runAttack(step, atk) : frames[step % frames.length];
    }
    const x = Math.round(run.px - r.ox) + (ache < 0.22 && run.dashT <= 0 ? Math.round(this.shove * 4 * (1 - ache / 0.22)) : 0), ground = Math.round(run.py - r.oy), y0 = ground - Math.round(this.hop.floor), y = ground - Math.round(this.rise); // y0: the street under him, or the roof he stands on
    // A hard pixel shadow (smaller while lifted), not a soft ellipse.
    const sh = pixelShadow(run.lift > 0.3 || this.hop.up ? 5 : 8);
    c.drawImage(sh, x - Math.floor(sh.width / 2), y0 - Math.floor(sh.height / 2));
    // Review 11.11.: the own Stray was lost in the crowd. A ring in the class colour marks where it stands.
    if (run.phase === "play") { c.globalAlpha = 0.55 + 0.25 * Math.sin(this.t * 5); pixEllipse(c, x, y0, 12, 5, 1, tint); c.globalAlpha = 1; }
    if (run.phase !== "dead") this.dial.draw(c, x, y0, run.level, tint, this.t);
    const dir0 = run.dashT > 0 && Math.abs(run.dashX) > 0.15 ? run.dashX : run.moving && Math.abs(run.aimX) > 0.15 ? run.aimX : run.face;
    this.trailT -= dt;
    // What a dash leaves behind: the figure in the shades of its colour, every step of the way, falling to pieces (gfx/flare).
    // The Flash Step leaves a photograph: white for a blink, then held in the corners of a viewfinder.
    if (run.dashT > 0 && !this.wasDash && run.classId === "cat") { this.snap = { x: run.px, y: run.py - this.rise, img, dir: dir0, t: 0 }; this.trailT = 0.05; }
    this.wasDash = run.dashT > 0;
    if (run.dashT > 0 && this.trailT <= 0) { this.trailT = 0.055; this.trail.push({ x: run.px, y: run.py - this.rise, img, dir: dir0, t: 0 }); }
    const echo = (g: { x: number; y: number; img: HTMLCanvasElement; dir: number; t: number }, life: number, pal: string, held = 0) => {
      const q = echoFx(g.img, pal), pic = q[Math.max(0, Math.min(ECHO - 1, Math.floor(((g.t - held) / (life - held)) * ECHO)))];
      c.save(); c.translate(Math.round(g.x - r.ox), Math.round(g.y - r.oy) - SP_FOOT); if (g.dir < 0) c.scale(-1, 1);
      if (held && g.t < 0.05) c.drawImage(tinted(g.img, "#ffffff"), -g.img.width / 2, 0); else c.drawImage(pic, -pic.width / 2, -ECHO_UP); c.restore();
    };
    for (const g of this.trail) { g.t += dt; c.globalAlpha = 0.7 - g.t; echo(g, 0.32, run.classId === "cat" ? "#ffffff" : tint); }
    c.globalAlpha = 1;
    this.trail = this.trail.filter((g) => g.t < 0.32);
    if (this.snap) { const g = this.snap; g.t += dt; if (g.t >= 0.62) this.snap = null; else { echo(g, 0.62, "#ffffff", 0.26); finder(c, Math.round(g.x - r.ox) - 19, Math.round(g.y - r.oy) - 46, 38, 50, g.t / 0.62); } }
    // Footfalls kick up a little dust.
    if (anim === "run" && k !== this.stepK && k % 3 === 0 && run.particles.length < 820) run.particles.push({ x: run.px - dir0 * 5, y: run.py - 1, vx: -dir0 * 10, vy: -8, life: 0.35, max: 0.35, color: "#b8b0a8", size: 2, kind: "fx", text: "puff", el: "#b8b0a8" });
    if (anim === "run" && k !== this.stepK && k % 4 === 1 && run.phase === "play") tread(run, run.map.tiles[Math.floor(run.py / TILE) * MAP_W + Math.floor(run.px / TILE)]);
    this.stepK = k;
    if (run.root > 0) for (let i = -8; i <= 8; i += 4) pixLine(c, x + i, y - 26, x - i, y, 1, "#c8b070");
    c.save();
    c.translate(x, y - SP_FOOT);
    // Skills turn run.face toward their target; while running or dashing the body faces the way it moves,
    // otherwise a shot behind the player flips the run cycle into a moonwalk.
    // So since 28.12. it turns to what it shoots at and the run is played backwards (gaze, above).
    const dir = run.dashT > 0 && Math.abs(run.dashX) > 0.15 ? run.dashX : gaze ? gaze.side : run.moving && Math.abs(run.aimX) > 0.15 ? run.aimX : run.face;
    if (dir < 0) { c.scale(-1, 1); }
    if (run.dashT > 0) c.globalAlpha = 0.75;
    if (pose?.wings) { c.restore(); wings(c, x, y, dir < 0 ? -1 : 1, this.t, run.ability); c.save(); c.translate(x, y - SP_FOOT); if (dir < 0) c.scale(-1, 1); }
    if (pose?.alpha) { c.globalAlpha = pose.alpha; c.drawImage(tinted(img, pose.tint ?? "#ffffff"), -img.width / 2, 0); }
    c.drawImage(img, -img.width / 2, 0); // the death frames are wider than the rest
    c.restore();
    c.globalAlpha = 1;
    this.pImg = pose?.alpha ? null : img; this.pX = x; this.pY = y - SP_FOOT; this.pDir = dir < 0 ? -1 : 1;
  }
  // The own Stray is never lost: with enemies in front of it, or in the middle of blasts, it is drawn once more on top
  // of everything, cut free of the crowd by one broad dark edge. Eased in and out so it does not flicker (22.12.). The pale
  // line it had until 26.12. made a sticker of it: no figure of a finished game wears two outlines.
  private seen = 0;
  private glints = new Glints();
  private pickedUp() {
    const { run, r, glints: g } = this, c = r.ctx, img = this.pImg; if (!this.showPlayer || run.phase === "dead") return;
    if (img && g.rim.k > 0) { c.save(); c.translate(this.pX, this.pY); if (this.pDir < 0) c.scale(-1, 1); c.globalAlpha = g.rim.k * 0.85; c.drawImage(edged(img, g.rim.col), -img.width / 2 - 2, -2); c.restore(); }
    g.draw(c, Math.round(run.px - r.ox), Math.round(run.py - r.oy));
  }
  private playerOnTop(dt: number) {
    const { run, r } = this, img = this.pImg;
    if (!img || !this.showPlayer || run.phase === "dead") { this.seen = 0; return; }
    let n = run.skill("burningman") ? 2 : 0; // its own fire hides it as well as any crowd
    if (n < 2) for (const e of run.enemies) { if (e.def.structure || e.spawn > 0) continue; const dx = Math.abs(e.x - run.px), dy = e.y - run.py, w = 14 + e.r; if (dy > -3 && dy < 30 + e.r && dx < w && ++n >= 2) break; }
    if (n < 2) for (const p of run.particles) if ((p.kind === "boom" || p.kind === "fx") && p.size >= 14 && p.text !== "dust" && Math.hypot(p.x - run.px, p.y - (run.py - 16)) < p.size + 8 && ++n >= 2) break;
    this.seen = Math.max(0, Math.min(1, this.seen + (n >= 2 ? dt * 7 : -dt * 3)));
    if (this.seen <= 0) return;
    const c = r.ctx;
    c.save(); c.globalCompositeOperation = "source-over"; c.translate(this.pX, this.pY); if (this.pDir < 0) c.scale(-1, 1);
    c.globalAlpha = this.seen; c.drawImage(rimmed(img), -img.width / 2 - 2, -2); c.restore(); c.globalAlpha = 1;
    if (run.classId === "bull") for (const e of run.ability.held) this.drawEnemy(e); // and whoever he holds over his horns stays in his hands
  }

  // ---- Boss presentation (review 11.11., owner: the bosses should look alive and their attacks should read).
  // Drawing only: everything here derives from the boss's state and the clock, nothing feeds back into the simulation.
  private bossView = new Map<number, { tell: boolean; t0: number; rel: number; st: number; ts: number; prev: number; ghosts: { x: number; y: number; t: number; face: number }[]; gt: number }>();
  private bv(e: Enemy) {
    let v = this.bossView.get(e.id);
    if (!v) { if (this.bossView.size > 8) this.bossView.clear(); this.bossView.set(e.id, (v = { tell: false, t0: 0, rel: -9, st: e.state, ts: this.run.time, prev: 0, ghosts: [], gt: 0 })); }
    const now = this.run.time;
    if (e.tell && !v.tell) v.t0 = now;
    if (!e.tell && v.tell) v.rel = now;
    if (e.state !== v.st) { v.prev = v.st; v.st = e.state; v.ts = now; }
    v.tell = e.tell;
    return v;
  }
  // The last blow: for as long as the night holds its breath he stands as he was struck, lit from that side (gfx/hits).
  private lastBlow(p: Run["particles"][number]) {
    const { r } = this, x = Math.round(p.x - r.ox), y = Math.round(p.y - r.oy), s = this.hits.last(p, x, y); if (!s) return;
    r.ctx.save(); r.ctx.translate(x, y - s.lift); r.ctx.scale(s.face < 0 ? -s.scale : s.scale, s.scale); r.ctx.drawImage(s.img, -s.ax, -s.ay); this.hits.body(s.img, x, y - s.lift, s.face < 0 ? -s.scale : s.scale, s.scale, -s.ax, -s.ay, s.img.width, s.img.height); r.ctx.restore();
  }
  // A boss does not pop like a rat: it shudders under the blasts, white only for a blink with each, then comes apart
  // from the crown down, row by row, in sparks of its own colour.
  private bossFall(p: Run["particles"][number], f: { img?: HTMLCanvasElement; flash: HTMLCanvasElement; frames: HTMLCanvasElement[]; ax: number; ay: number; w: number; h: number }, k: number) {
    const r = this.r, c = r.ctx, beat = (k * 1.3) % 0.28, img = beat < 0.045 && k < 0.7 ? f.flash : f.frames[0], q = Math.max(0, (k - 0.62) / 0.38);
    const shake = k < 0.75 ? Math.round(Math.sin(k * 160) * (1 + k * 3)) : 0, dir = p.size < 0 ? -1 : 1, sy = img.height / f.h;
    c.save(); c.translate(Math.round(p.x - r.ox) + shake, Math.round(p.y - r.oy)); c.scale(dir, 1);
    if (!q) c.drawImage(img, -f.ax, -f.ay, f.w, f.h);
    else for (let y = 0; y < f.h; y += 2) {
      const d = y / f.h - q * 1.15; if (d < 0) continue;
      const loose = Math.max(0, 1 - d / 0.16); c.globalAlpha = 1 - loose * 0.7;
      c.drawImage(img, 0, y * sy, img.width, 2 * sy, -f.ax + Math.round(Math.sin(y * 1.7 + k * 40) * loose * 9), -f.ay + y - Math.round(loose * 5), f.w, 2);
    }
    c.restore();
    if (q > 0 && q < 0.87) { // the edge that is eating it
      const col = BOSSES[p.text as Enemy["kind"]]?.color ?? "#ffd25c", y = p.y - r.oy - f.ay + f.h * q * 1.15;
      c.globalCompositeOperation = "lighter";
      for (let i = 0; i < 90; i++) { const s = (i * 0.618) % 1, up = (k * 5 + i * 0.37) % 1; c.globalAlpha = (1 - up) * 0.95; c.fillStyle = i % 3 ? col : "#ffffff"; const z = i % 4 ? 2 : 3; c.fillRect(Math.round(p.x - r.ox + (s - 0.5) * f.w * 0.62 + Math.sin(i + up * 5) * 6), Math.round(y - up * 46), z, z); }
      c.globalCompositeOperation = "source-over";
    }
    c.globalAlpha = 1;
  }
  private danger: (HTMLCanvasElement | number)[] = []; // picture, x, y of everything that flies at the player
  private halos: number[] = []; // places on the screen that already have their halo in this frame
  private bossCol(e: Enemy) { return BOSSES[e.kind]?.color ?? "#ffd25c"; }
  // 0..1 through the windup, and 1..0 in the quarter second after the attack leaves.
  private bossBeat(e: Enemy) {
    const v = this.bv(e), now = this.run.time;
    return { v, wind: e.tell ? Math.min(1, (now - v.t0) / 0.7) : 0, rel: Math.max(0, 1 - (now - v.rel) / 0.24), shift: e.state === 9 };
  }
  // A posed boss (gfx/bossrig): the animation its state calls for. Windup, release and the rush of the move it
  // picked, the phase change, otherwise its walk. Runs on the simulation clock, so it stands still when the game does.
  private bossFrame(e: Enemy, rig: BossRig) {
    const v = this.bv(e), now = this.run.time, mv = e.boss!.v ?? 0, dt = now - v.ts;
    let a = "idle", t = now;
    // A phase-two move without its own drawing yet borrows the pose of the move it is closest to.
    const L = e.boss!.late, am = L && mv >= L.base ? L.tricks[mv - L.base]?.pose ?? 0 : rig.has("wind" + mv) ? mv : ({ dogcatcher: 0, fatcat: 1, gatorking: 3, pigeonqueen: 2 } as Record<string, number>)[e.kind] ?? mv;
    if (e.state === 9 && rig.has("shift")) { a = "shift"; t = dt; }
    else if (rig.scheme === "states") {
      // The Rat King's own state machine: 1 throw, 2 slams, 3 belly flop; each lets go straight back into state 0.
      const after = ["", "relA", "relB", "land", "", "relB", "relB"][v.prev] ?? ""; // 5 and 6: his tricks of the second round (game/late)
      if (e.state === 1) { a = "windA"; t = dt; }
      else if (e.state === 2 || e.state > 4) { a = "windB"; t = dt; }
      else if (e.state === 3) { a = (e.boss!.z ?? 0) > 0 ? "air" : "crouch"; t = dt; }
      else if (e.state === 0 && after && !rig.at(after, dt).done) { a = after; t = dt; }
      else if (e.state === 0 && e.freeze <= 0 && e.stun <= 0) a = "walk";
      else if (e.freeze > 0) t = 0;
    }
    else if (e.state === 1 && rig.has("wind" + am)) { a = "wind" + am; t = dt; }
    else if (e.state === 3 && rig.has("go" + am)) { a = "go" + am; t = dt; }
    else if (e.state === 2 && rig.has("rel" + am) && !rig.at("rel" + am, dt).done) { a = "rel" + am; t = dt; }
    else if (e.state === 0 && e.freeze <= 0 && e.stun <= 0) a = "walk";
    else if (e.freeze > 0) t = 0;
    const k = rig.at(a, t).k;
    return { img: rig.frame(a, k), get flash() { return rig.flash(a, k); } }; // the pale copy only while it is shown
  }
  // One shared canvas for tinting the big posed frames (a cached copy per frame and colour would be far too many).
  private tintCv: HTMLCanvasElement | null = null;
  private tintOnce(img: HTMLCanvasElement, col: string) {
    const cv = this.tintCv ?? (this.tintCv = document.createElement("canvas"));
    if (cv.width !== img.width || cv.height !== img.height) { cv.width = img.width; cv.height = img.height; }
    const c = cv.getContext("2d")!;
    c.globalCompositeOperation = "copy"; c.drawImage(img, 0, 0); c.globalCompositeOperation = "source-in"; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height);
    return cv;
  }
  // The body in horizontal strips: it breathes and sways, squashes down and shivers while it winds up, snaps tall
  // when the attack leaves and leans into a charge. In the sprite's own space (feet at 0,0, facing +x).
  private bossBody(e: Enemy, s: FoeSprite, img: HTMLCanvasElement) {
    const c = this.r.ctx, T = this.t, { wind, rel, shift } = this.bossBeat(e);
    const walking = e.state === 0 && e.freeze <= 0 && e.stun <= 0;
    const sy = (1 + Math.sin(T * 2.2 + e.id) * 0.014 + (walking ? Math.abs(Math.sin(e.anim * Math.PI * 0.5)) * 0.02 : 0)) * (1 - wind * 0.08 + rel * 0.1) * (shift ? 1 + Math.sin(T * 18) * 0.03 : 1);
    const sx = 1 + wind * 0.06 - rel * 0.05;
    const lean = e.state === 3 ? 0.18 : -wind * 0.06 + rel * 0.1;
    const shiver = wind > 0.35 || shift ? Math.round(Math.sin(T * 70) * (shift ? 1 : wind) * 1.3) : 0;
    const STRIP = 4, w = Math.round(s.w * sx);
    for (let row = 0; row < s.h; row += STRIP) {
      const up = s.ay - row, lift = Math.max(0, up);
      const dx = -s.ax * sx + lift * lean + Math.sin(T * 1.7 + row * 0.045 + e.id) * lift * 0.012 + shiver;
      c.drawImage(img, 0, row, s.w, Math.min(STRIP, s.h - row), Math.round(dx), Math.round(-up * sy), w, Math.ceil(STRIP * sy) + 1);
    }
  }
  // Behind the body: the outline burns in the boss's colour, in two or three hard steps from dark to bright, every few rows
  // licking out a little further than the last. Thin while it winds up and in phase two, tall during the phase change.
  private bossAura(e: Enemy, s: FoeSprite) {
    const c = this.r.ctx, T = this.t, { wind, shift } = this.bossBeat(e);
    const p2 = e.boss!.phase > 0, posed = s.w > 160, power = shift ? 1 : Math.min(1, (p2 ? 0.34 : 0) + (posed ? 0 : wind * 0.5));
    if (power < 0.05) return;
    const tint = shift ? this.bossCol(e) : wind > 0 && !posed ? this.bossCol(e) : BOSSES[e.boss!.wears ?? "rat"]?.color ?? "#ff3a2a", flash = s.flash, ROW = 4;
    const steps = shift ? [[18, mix(tint, "#140a22", 0.6)], [13, tint], [8, mix(tint, "#fff6e0", 0.55)]] as const : [[13, mix(tint, "#140a22", 0.5)], [9, mix(tint, "#140a22", 0.12)]] as const;
    for (let l = this.lowFx ? steps.length - 1 : 0; l < steps.length; l++) {
      const [far, col] = steps[l], sil = posed ? this.tintOnce(flash, col) : tinted(flash, col), g = far * (shift ? 1 : 0.5 + power * 0.5);
      for (let row = 0; row < s.h; row += ROW) {
        // Tongues that climb: each widens downward and breaks off, the two sides out of step, none of them as long as the next.
        const high = Math.max(0, Math.min(1, (s.ay - row) / s.ay)), h = Math.min(ROW, s.h - row), y = row - s.ay - Math.round(g * high * 0.8);
        for (let side = -1; side < 2; side += 2) {
          const u = row / 26 + T * 2.1 + side * 0.27 + l * 0.13, n = Math.floor(u), k = u - n, long = 0.45 + 0.55 * Math.abs(Math.sin(n * 2.3 + side));
          c.drawImage(sil, 0, row, s.w, h, -s.ax + side * Math.max(1, Math.round(g * (0.3 + 0.95 * k * k * long) * (0.7 + 0.3 * high))), y, s.w, h + 1);
        }
      }
    }
  }
  // Afterimages while it charges or leaps.
  private bossGhosts(e: Enemy, s: FoeSprite, img: HTMLCanvasElement, lift: number) {
    const { r, run } = this, c = r.ctx, v = this.bv(e), now = run.time;
    if ((e.state === 3 || e.boss!.phase > 0) && now - v.gt > (e.state === 3 ? 0.035 : 0.11)) { v.gt = now; v.ghosts.push({ x: e.x, y: e.y - lift, t: now, face: e.face }); if (v.ghosts.length > 9) v.ghosts.shift(); }
    if (!v.ghosts.length) return;
    const ghost = s.w > 160 ? this.tintOnce(img, this.bossCol(e)) : tinted(img, this.bossCol(e));
    for (const g of v.ghosts) {
      const a = 0.5 - (now - g.t) * 1.7;
      if (a <= 0) continue;
      c.save(); c.translate(Math.round(g.x - r.ox), Math.round(g.y - r.oy)); if (g.face < 0) c.scale(-1, 1);
      c.globalAlpha = a; c.drawImage(ghost, -s.ax, -s.ay, s.w, s.h); c.restore();
    }
    c.globalAlpha = 1;
    if (now - v.ghosts[v.ghosts.length - 1].t > 0.4) v.ghosts.length = 0;
  }
  // In front: energy drawn in from all round while it winds up, a burst ring and sparks the moment the attack
  // leaves, embers in phase two.
  private bossFx(e: Enemy, s: FoeSprite, x: number, y: number) {
    const { r, run } = this, c = r.ctx, T = this.t, { wind, rel, shift } = this.bossBeat(e), col = this.bossCol(e), cy = y - s.ay * 0.5;
    if (wind > 0 || shift) {
      const k = shift ? 1 : wind;
      c.globalCompositeOperation = "lighter";
      // Light runs in from the lamps round about: closed strokes along a bent path, white at the tip, longer the closer they get.
      const N = this.lowFx ? 7 : 13; for (let i = 0; i < N; i++) {
        const ph = (T * 1.5 + i / N) % 1, a = i * 2.399 + T * 0.4, rad = (1 - ph * ph) * s.w * 0.8 + 6, len = 4 + Math.round(ph * 12);
        c.globalAlpha = Math.min(1, ph * 2.2) * (0.35 + 0.65 * k); let ox = 1e9, oy = 0;
        for (let j = len; j >= 0; j--) {
          const q = rad + j, b = a + q * 0.006, px = Math.round(x + Math.cos(b) * q), py = Math.round(cy + Math.sin(b) * q * 0.7); if (px === ox && py === oy) continue; ox = px; oy = py;
          c.fillStyle = j < 2 ? "#ffffff" : col; c.fillRect(px, py, j < 3 && ph > 0.5 ? 2 : 1, 1);
        }
      }
      const g = r.glow(col, 28), gs = 28 * (0.6 + k * 0.8);
      c.globalAlpha = (bossRig(e.kind) ? 0.12 : 0.35) * k; c.drawImage(g, Math.round(x - gs), Math.round(cy - gs), Math.round(gs * 2), Math.round(gs * 2)); this.hits.over(g, Math.round(x - gs), Math.round(cy - gs), Math.round(gs * 2), Math.round(gs * 2), c.globalAlpha);
      c.globalCompositeOperation = "source-over"; c.globalAlpha = 1;
    }
    if (rel > 0 || shift) {
      const k = shift ? (T * 2.2) % 1 : 1 - rel, rad = 10 + k * s.w * (shift ? 1.3 : 0.9);
      c.globalAlpha = (1 - k) * 0.9;
      pixEllipse(c, x, y, rad, rad * 0.45, k < 0.4 ? 3 : 2, col);
      pixEllipse(c, x, y, rad * 0.8, rad * 0.36, 1, "#ffffff");
      for (let i = 0; i < 12; i++) { const a = i * 0.5236 + e.id, d = rad * (0.5 + ((i * 7) % 5) * 0.1); c.fillStyle = i % 2 ? col : "#ffffff"; c.fillRect(Math.round(x + Math.cos(a) * d), Math.round(cy + Math.sin(a) * d * 0.6), 2, 2); }
      c.globalAlpha = 1;
    }
    if (e.boss!.phase > 0 && run.phase === "play" && run.particles.length < 700 && Math.random() < 0.35)
      run.particles.push({ x: e.x + (Math.random() - 0.5) * s.w * 0.7, y: e.y - Math.random() * s.ay * 0.9, vx: (Math.random() - 0.5) * 14, vy: -26 - Math.random() * 22, life: 0.7, max: 0.7, color: Math.random() < 0.5 ? col : "#ff5a3a", size: Math.random() < 0.3 ? 2 : 1, kind: "ember" });
  }

  // What marks each boss in phase two, one thing per boss and never the same twice (owner 17.11.): a siren for the
  // Dogcatcher, money from the ceiling for Fatcat, ripples for the Sewer King, feathers in orbit for the Duchess,
  // taser sparks for Silverback, nine spirit lights for Madame Nine, welding sparks for Scrapjaw, a lamp halo for
  // Mother Moth, falling notices for the Landlord, sewer gas for the Rat King. All of it lives in the view.
  /** A keeper from wave 20 on stands on a dial of thirteen marks (game/late): they light up one by one while a trick of
   *  its own winds up, and in the last stand all of them burn and turn. */
  private lateDial(e: Enemy, x: number, y: number) {
    const c = this.r.ctx, L = e.boss!.late!, col = this.bossCol(e), R = e.r * 2.6 + 8, { wind } = this.bossBeat(e);
    const own = e.boss!.v !== undefined && (BOSSES[e.kind] ? e.state === 1 && e.boss!.v >= L.base : e.state > 4 && e.state !== 9), lit = L.stand ? 13 : own ? Math.ceil(wind * 13) : 0, turn = L.stand ? this.t * 0.9 : 0;
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 - Math.PI / 2 + turn, px = Math.round(x + Math.cos(a) * R), py = Math.round(y + Math.sin(a) * R * 0.42), on = i < lit;
      c.fillStyle = "#0c0914"; c.fillRect(px - 2, py - 2, 5, 4);
      c.fillStyle = on ? (L.stand && Math.floor(this.t * 6 + i) % 13 === 0 ? "#ffffff" : col) : mix(col, "#14111f", 0.6); c.fillRect(px - 1, py - 1, 3, 2);
      if (on) { c.fillStyle = "#ffffff"; c.fillRect(px, py - 1, 1, 1); }
    }
  }
  private phaseTwoFx(e: Enemy, x: number, y: number) {
    const c = this.r.ctx, t = this.t, col = this.bossCol(e), R = e.r, rnd = Math.random;
    const ring = (rx: number, ry: number, w: number, color: string, a: number) => { c.globalAlpha = a; pixEllipse(c, x, y, Math.round(rx), Math.round(ry), w, color); c.globalAlpha = 1; };
    const bit = (bx: number, by: number, vx: number, vy: number, g: number, life: number, color: string, size = 1, rg?: number) => { if (this.bits.length < 440) this.bits.push({ x: bx, y: by, vx, vy, g, life, max: life, col: color, size, ring: rg }); };
    const pulse = 0.5 + 0.25 * Math.sin(t * 5);
    switch (e.kind) {
      case "dogcatcher": {
        const red = Math.floor(t * 5) % 2 === 0;
        ring(R * 2, R * 0.8, 2, red ? "#ff3a4a" : "#3a8aff", 0.75); ring(R * 2.7, R * 1.05, 1, red ? "#3a8aff" : "#ff3a4a", 0.35);
        if (rnd() < 0.3) bit(e.x + (rnd() - 0.5) * R * 2.4, e.y - 30 - rnd() * 30, 0, -20, 0, 0.3, red ? "#ff3a4a" : "#3a8aff", 2);
        break;
      }
      case "fatcat":
        ring(R * 1.9, R * 0.75, 2, "#ffd25c", pulse);
        if (rnd() < 0.5) bit(e.x + (rnd() - 0.5) * R * 4, e.y - 70 - rnd() * 30, (rnd() - 0.5) * 10, 40 + rnd() * 30, 30, 0.9, rnd() < 0.3 ? "#8cf05a" : "#ffd25c", 2);
        break;
      case "gatorking":
        if (rnd() < 0.05) bit(e.x, e.y, 0, 0, 0, 0.9, "#6ad8a0", 1, R * 2.6);
        if (rnd() < 0.4) bit(e.x + (rnd() - 0.5) * R * 3, e.y - 14 - rnd() * 14, 0, 20, 160, 0.4, "#8cf05a");
        break;
      case "pigeonqueen":
        ring(R * 1.9, R * 0.75, 1, col, pulse * 0.7);
        for (let i = 0; i < 7; i++) { const a = t * 2.2 + i * 0.9, h = 18 + (i % 3) * 16; c.fillStyle = i % 2 ? "#ffffff" : "#ffd0e4"; c.fillRect(Math.round(x + Math.cos(a) * (R * 1.7 + (i % 2) * 6)), Math.round(y - h + Math.sin(a) * 5), 3, 1); }
        break;
      case "silverback":
        ring(R * 1.9, R * 0.75, 2, "#3a8aff", pulse);
        for (let i = 0; i < 2; i++) if (rnd() < 0.6) bit(e.x + (rnd() - 0.5) * R * 2.6, e.y - rnd() * 50, (rnd() - 0.5) * 160, (rnd() - 0.5) * 160, 0, 0.1, rnd() < 0.5 ? "#ffffff" : "#8ad0ff", rnd() < 0.3 ? 2 : 1);
        break;
      case "madamenine":
        for (let i = 0; i < 9; i++) {
          const a = t * 1.4 + (i / 9) * Math.PI * 2, px = Math.round(x + Math.cos(a) * R * 2.3), py = Math.round(y - 26 + Math.sin(a) * R * 0.8 + Math.sin(t * 3 + i) * 2);
          c.fillStyle = "#5af0ff"; c.fillRect(px - 1, py - 1, 3, 3); c.fillStyle = "#ffffff"; c.fillRect(px, py, 1, 1);
        }
        break;
      case "scrapjaw":
        ring(R * 1.9, R * 0.75, 2, "#ff8a3a", pulse);
        for (let i = 0; i < 2; i++) if (rnd() < 0.7) bit(e.x + (rnd() - 0.5) * R * 2, e.y - 20 - rnd() * 30, (rnd() - 0.5) * 120, -60 - rnd() * 60, 320, 0.45, rnd() < 0.4 ? "#ffffff" : "#ffb04a");
        break;
      case "mothmother": {
        const g = this.r.glow("#ffe08a", 32), w = Math.round(R * 6 * (1 + 0.15 * Math.sin(t * 3)));
        c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.35; c.drawImage(g, x - (w >> 1), y - 40 - (w >> 1), w, w); c.globalAlpha = 1; c.globalCompositeOperation = "source-over";
        if (rnd() < 0.5) bit(e.x + (rnd() - 0.5) * R * 4, e.y - rnd() * 60, (rnd() - 0.5) * 20, (rnd() - 0.5) * 14, 0, 1, "#fff0c8");
        break;
      }
      case "broodmother":
        ring(R * 2.1, R * 0.85, 2, "#7af0c8", pulse);
        if (rnd() < 0.35) bit(e.x + (rnd() - 0.5) * R * 4, e.y - 20 - rnd() * 40, (rnd() - 0.5) * 8, -14 - rnd() * 14, -4, 1.1, rnd() < 0.4 ? "#ffd27a" : "#8cf05a", 2);
        break;
      case "landlord":
        ring(R * 1.9, R * 0.75, 2, "#ff4a6a", pulse); ring(R * 2.8, R * 1.1, 1, "#ff4a6a", 0.3);
        if (rnd() < 0.35) bit(e.x + (rnd() - 0.5) * R * 5, e.y - 80 - rnd() * 20, (rnd() - 0.5) * 24, 26 + rnd() * 14, 0, 1.4, "#f4f0e8", 2);
        break;
      case "ratking":
        ring(R * 1.9, R * 0.75, 2, "#8cf05a", pulse);
        if (rnd() < 0.4) bit(e.x + (rnd() - 0.5) * R * 2.6, e.y - rnd() * 20, (rnd() - 0.5) * 8, -16 - rnd() * 14, -6, 1, rnd() < 0.3 ? "#e0ffc0" : "#8cf05a", 2);
        break;
      default:
        ring(R * 1.9, R * 0.75, 2, col, pulse);
        if (rnd() < 0.55) bit(e.x + (rnd() - 0.5) * R * 2.8, e.y - rnd() * 12, (rnd() - 0.5) * 14, -30 - rnd() * 44, -30, 0.7, col);
    }
  }
  private drawEnemy(e: Enemy, climb = 0) {
    if (e.boss?.own?.hid) return; // under the street (game/mechanics)
    const { r } = this;
    const c = r.ctx;
    if (e.kind === "rival") { drawRival(c, (v) => Math.round(v - r.ox), (v) => Math.round(v - r.oy), e, this.run.rivals, this.t); return; }
    const s = foeSprite(e.kind, e.elite, e.boss?.phase ?? 0);
    const x = Math.round(e.x - r.ox), y = Math.round(e.y - r.oy);
    const up = Math.round(this.run.ability.high(e)), lift = (e.def.flying ? 14 + Math.round(Math.sin(e.life * 6) * 2) : 0) + Math.round(e.boss?.z ?? 0) + Math.round(climb) + up; // up: in somebody's hands, or thrown (game/abilities)
    if (e.spawn > 0 && !up) {
      c.globalAlpha = 0.6;
      c.fillStyle = "#16121f";
      ellipse(c, x, y, e.r * (1 - e.spawn / 0.35) + 2, (e.r * (1 - e.spawn / 0.35) + 2) * 0.5);
      c.globalAlpha = 1;
      return;
    }
    // Submerged gators only show a wake.
    if (e.kind === "gator" && e.state === 1) {
      c.globalAlpha = 0.5;
      c.fillStyle = "#3a6a5a";
      ellipse(c, x, y, 12, 4);
      c.fillStyle = "#9ad8c0";
      c.fillRect(x - 10 + Math.round(Math.sin(this.t * 8) * 2), y - 1, 6, 1);
      c.fillRect(x + 4, y + 1, 5, 1);
      c.globalAlpha = 1;
      return;
    }
    if (e.kind === "spotlight") {
      c.globalAlpha = 0.18 + (e.tell ? 0.15 : 0);
      c.fillStyle = e.tell ? "#ff8a7a" : "#fff6c8";
      ellipse(c, Math.round(e.x + e.dx - r.ox), Math.round(e.y + e.dy - r.oy), 26, 18);
      c.globalAlpha = 1;
    }
    const under = footShade(Math.max(5, e.r)); c.drawImage(under, x - (under.width >> 1), y - (under.height >> 1));
    const disguised = e.kind === "mimic" && e.state === 0;
    const moving = !e.def.structure && e.freeze <= 0 && e.stun <= 0 && !disguised && !(e.kind === "possum" && e.state === 9);
    const now = this.run.time + this.ride.after, small = !e.boss && !e.def.structure; if (small) this.foes.look(e, now, this.run.px, this.run.py, this.run.tower?.state === "rewind");
    const rests = small && !e.def.flying && this.foes.rests(e), pace = small && !e.def.flying ? this.foes.step(e) : e.anim;
    const frame = moving ? (rests ? 0 : Math.floor(pace) % s.frames.length) : e.def.structure ? Math.floor(e.life * 2) % s.frames.length : 0;
    // A rigged enemy plays its own move through the wind-up instead of holding one frame.
    const own = s.atk && s.atk.length > 3 ? dwellerPose(e) : -1, pose = own >= 0 ? own : s.atk && s.atk.length > 3 && small && moving ? this.foes.pose(e, now, s.atk.length) : -1;
    let img = pose >= 0 ? s.atk![pose] : e.tell && !(small && WINDS[e.kind]) ? (s.atk ? s.atk[Math.min(s.atk.length - 1, Math.floor((this.t * 9 + e.id * 0.37) % (s.atk.length + 2)))] : s.tell) : s.frames[frame];
    const bounce = moving && !e.def.flying ? (pose >= 0 ? 0 : rests ? (Math.sin(this.t * (e.kind === "hound" ? 13 : 3) + e.id) > 0.4 ? 1 : 0) : Math.floor(pace) & 1) : 0;
    // Phase two: a pulsing red aura behind the boss.
    // Posed bosses bring their own frame for every moment; the others get the strip treatment below.
    const rig = e.boss ? bossRig(e.kind, e.boss.phase) : null, rf = rig ? this.bossFrame(e, rig) : null;
    const bs: FoeSprite = rig && rf ? { frames: [rf.img], tell: rf.img, get flash() { return rf.flash; }, w: rig.w, h: rig.h, ax: rig.ax, ay: rig.ay } : s;
    if (rf) img = rf.img;
    // Phase two has to look like a different fight (owner 17.11.: "not just a change of colour"): the boss stands an
    // eighth taller, drags afterimages even at a walk, and carries a mark of its own (phaseTwoFx).
    const p2 = !!e.boss && e.boss.phase > 0;
    if (p2 && !this.lowFx) this.phaseTwoFx(e, x, y);
    if (e.boss?.wears && !this.lowFx) this.phaseTwoFx({ ...e, kind: e.boss.wears }, x, y); // he wears what is left of the other one
    if (e.boss?.late) this.lateDial(e, x, y);
    if (e.boss) this.bossGhosts(e, bs, img, lift);
    const at = this.stance; at.ax = bs.ax; at.ay = bs.ay; at.w = bs.w; at.reach = e.boss || pose >= 0 || e.tell ? Math.max(bs.ax, bs.w - bs.ax) : (s.wide ?? s.w * 0.6) / 2 + 4; at.high = e.boss ? 110 : s.top ?? s.ay; at.scale = p2 ? 1.125 : 1; at.lift = lift; at.seen = !disguised && r.onScreen(e.x, e.y, 20);
    const side = this.hits.foe(e, img, at, x, y); if (e.boss && e.state !== 9) this.hits.wind(e, x, y, at, this.bossBeat(e).wind, this.bossCol(e), this.t); // 9: he comes in or changes, no blow follows
    // Struck: two pixels back and one down for a moment, away from the blow. A strong one gives only one.
    const hit = small && e.flash > -0.04 && !disguised ? (e.flash > 0 ? 2 : 1) - (e.elite ? 1 : 0) : 0, hx = hit * (side || (e.x < this.run.px ? -1 : 1));
    c.save();
    c.translate(x + hx, y - lift - (e.boss ? 0 : bounce) + (hit > 1 ? 1 : 0));
    if (e.face < 0 && !e.def.structure) c.scale(-1, 1);
    if (p2) c.scale(1.125, 1.125);
    if (e.boss) this.bossAura(e, bs);
    if (e.kind === "possum" && e.state === 9) { c.translate(0, -(s.top ?? s.ay) / 2); c.rotate(Math.PI); c.translate(0, (s.top ?? s.ay) / 2 - 4); }
    if (e.kind === "ghostcat") { const d = Math.hypot(e.x - this.run.px, e.y - this.run.py); c.globalAlpha = d > 110 ? 0.18 : 0.75; }
    if (e.freeze > 0) img = iced(img, bs.ax, bs.ay, e.def.flying ? 0 : (s.wide ?? s.w * 0.6) * 0.85);
    if (rf && e.kind !== "ghostcat") { const k = p2 ? 1.125 : 1; this.front.stand(img, e.face < 0 ? x + (bs.ax - img.width) * k : x - bs.ax * k, y - lift - bs.ay * k, y, e.face < 0, k); } // a giant before a lamp hides it as well
    if (rf) c.drawImage(img, -bs.ax, -bs.ay); else if (e.boss) this.bossBody(e, s, img); else c.drawImage(img, -s.ax, -s.ay, s.w, s.h);
    if (this.hits.own) this.hits.body(img, x + hx, y - lift - (e.boss ? 0 : bounce) + (hit > 1 ? 1 : 0), e.face < 0 && !e.def.structure ? -at.scale : at.scale, at.scale, -bs.ax, -bs.ay, bs.w, bs.h);
    if (e.flash > 0 && (!r.full || e.kind === "ghostcat")) { // with the light on the graphics card he is lit from the side of the blow instead (gfx/hits); one who can be seen through is not
      // Brief white flash on top; bosses only tint so they stay readable.
      c.globalAlpha = e.def.boss ? 0.35 : e.flash > 0.05 ? 0.9 : 0.5;
      if (rf) c.drawImage(bs.flash, -bs.ax, -bs.ay); else if (e.boss) this.bossBody(e, s, s.flash); else c.drawImage(img === s.frames[0] || img.width !== s.w ? s.flash : tinted(img, "#fff6ea"), -s.ax, -s.ay, s.w, s.h);
    }
    c.restore();
    c.globalAlpha = 1;
    if (e.def.structure) { const g = glowOf(img); if (g) this.shine.push([g, x - s.ax, y - s.ay]); }
    if (e.boss) this.bossFx(e, s, x, y - lift);
    void img;
    const hi = s.top ?? s.ay, wd = s.wide ?? s.w;
    if (e.stun > 0) for (let i = 0; i < 3; i++) { const a = this.t * 6 + i * 2.1; c.fillStyle = "#ffd25c"; c.fillRect(Math.round(x + Math.cos(a) * 7), Math.round(y - hi + 4 + Math.sin(a) * 2 - lift), 2, 2); }
    if (e.shield) {
      const col = ELEMENT_COLOR[e.shield.el];
      const loud = this.run.enemies.length <= 60 || this.spoken.has(e.id); // in a heap the bubbles added up to a fog
      // One clean line in its colour round the figure itself, outside the ink; it breathes a little.
      const b = edged(img, mix(col, "#ffffff", 0.2)); c.save(); c.translate(x + hx, y - lift - (e.boss ? 0 : bounce) + (hit > 1 ? 1 : 0)); if (e.face < 0 && !e.def.structure) c.scale(-1, 1); if (p2) c.scale(1.125, 1.125);
      c.globalAlpha = (loud ? 0.85 : 0.5) + Math.sin(this.t * 5 + e.id) * 0.12; c.drawImage(b, -bs.ax - 2, -bs.ay - 2); c.restore(); c.globalAlpha = 1;
    }
    if (e.buff > 0 && Math.floor(this.t * 8) % 2) { c.fillStyle = "#ff4fd8"; c.fillRect(x - 1, y - hi - lift - 2, 2, 2); }
    if (e.kind === "hypeman") {
      c.globalAlpha = 0.12 + Math.sin(this.t * 6) * 0.05;
      pixArc(c, x, y, 90, 63, 1, "#ff4fd8");
      c.globalAlpha = 1;
    }
  }
}

// Pixel marks, one shape per element: flame, snowflake, bolt, drop, coin, in the same fine pixels as the figures under
// them (+ light, # colour, - shade), with one dark line round them.
const MARKS: Record<string, string[]> = {
  fire: ["....#....", "...##....", "...###...", ".#.####..", ".##+###..", "-##++###.", "-#+++++#.", "--#+++##.", ".--###-..", "...---..."],
  frost: ["....#....", ".#..#..#.", "..#.#.#..", "...#+#...", "###+++###", "...#+#...", "..#.#.#..", ".#..#..#.", "....#...."],
  volt: [".....##..", "....##...", "...+#....", "..+####..", ".++###-..", "....#-...", "...#-....", "..#-.....", "..-......"],
  toxic: ["....#....", "....#....", "...+##...", "..++###..", ".++####-.", ".+#####-.", ".+####--.", "..###--..", "...---..."],
  cash: ["..++++#..", ".+####-#.", "+##-+##-#", "+##-+##-#", "+##-+##-#", "+##-+##-#", "+##-+##-#", ".#####--.", "..----..."],
};
const signs = new Map<string, HTMLCanvasElement>();
export function elementMark(c: CanvasRenderingContext2D, el: string, cx: number, cy: number, col: string) {
  const rows = MARKS[el]; if (!rows) return;
  const key = el + col; let s = signs.get(key);
  if (!s) {
    const p = new Pix(11, rows.length + 2), tone: Record<string, string> = { "#": col, "+": mix(col, "#ffffff", 0.6), "-": mix(col, "#1a1028", 0.45) };
    rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (tone[r[i]]) p.set(i + 1, j + 1, tone[r[i]]); }); p.outline("#0b0812", false); signs.set(key, (s = p.canvas()));
  }
  c.drawImage(s, Math.round(cx) - 5, Math.round(cy) - (s.height >> 1));
}
/** The shadow under somebody's feet, one picture per size. */
const shades: HTMLCanvasElement[] = [];
function footShade(r: number) {
  const R = Math.round(r); let cv = shades[R]; if (cv) return cv; const h = Math.max(2, Math.round(r * 0.4)); cv = document.createElement("canvas"); cv.width = R * 2 + 3; cv.height = h * 2 + 3;
  pixOval(pen(cv), R + 1, h + 1, R, h, "#0b0c1688"); return (shades[R] = cv);
}
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  pixOval(c, x, y, Math.max(0.5, rx), Math.max(0.5, ry), c.fillStyle as string); // hard pixels: a smooth edge beside drawn ones reads as another game
}
// Green-tinted copies of enemy frames for Grave Shift ghosts, built once per kind and frame.
const ghostCache = new Map<string, HTMLCanvasElement>();
function ghostFrame(kind: string, frame: number, src: HTMLCanvasElement) {
  const key = `${kind}:${frame}`;
  let g = ghostCache.get(key);
  if (g) return g;
  g = document.createElement("canvas");
  g.width = src.width; g.height = src.height;
  const x = pen(g);
  x.drawImage(src, 0, 0);
  x.globalCompositeOperation = "source-atop";
  x.globalAlpha = 0.55;
  x.fillStyle = "#5ad83a";
  x.fillRect(0, 0, g.width, g.height);
  ghostCache.set(key, g);
  return g;
}
