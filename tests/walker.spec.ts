import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import {
  ARCHETYPES, AV_FOOT, AV_H, AV_W, COLOURS, DEFAULT_APPEARANCE, EXTRA_ORDER, PALETTES, PRESETS, SKINS, SLOT_ORDER, VIEWS, layerOptions, randomAppearance, sanitizeAppearance,
  type AnySlot, type Appearance, type ColorKey,
} from "../src/night/gfx/avatar";
import type { Pix } from "../src/night/gfx/pixel";
import { buildOf, paintWalker, WANIMS, windOn, type WAnim } from "../src/night/gfx/walker";
import { BUILDS, bones, canon, LEG, strideFps, wpose } from "../src/night/gfx/walker_pose";
import { BUST, bustPix, lookOf } from "../src/night/gfx/walker_bust";
import { NAMED_NPCS } from "../src/night/data/npcs";
import { FOLK } from "../src/night/data/folk";
import { FOLK_FOOT, KID_HEAD, MOVES, folkPix, walkFps, type Move } from "../src/night/gfx/folkart";
import { FOLK_LOOKS } from "../src/night/gfx/walker_folk";

// The figures of the open world (gfx/walker): they are painted into plain memory, so most of this needs no browser.
const OLD: Appearance[] = JSON.parse(readFileSync(new URL("./walker.looks.json", import.meta.url), "utf8")); // looks as players saved them before the new figures
const SLOTS: AnySlot[] = [...SLOT_ORDER, ...EXTRA_ORDER], ANIMS = Object.keys(WANIMS) as WAnim[];
const hash = (p: Pix) => { let h = 2166136261; for (let i = 0; i < p.data.length; i++) h = Math.imul(h ^ p.data[i], 16777619); return h >>> 0; };
/** How many pixels are painted, how many of them are as good as white, and the box they fill. */
function look(p: Pix) {
  let n = 0, white = 0, x0 = p.w, x1 = -1, y0 = p.h, y1 = -1;
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) { const v = p.data[y * p.w + x]; if (v >>> 24 < 128) continue; n++; if ((v & 255) > 246 && ((v >>> 8) & 255) > 246 && ((v >>> 16) & 255) > 240) white++; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  return { n, white: white / Math.max(1, n), x0, x1, y0, y1 };
}
const wear = (a: Appearance, slot: AnySlot, id: string): Appearance => ({ ...a, layers: { ...a.layers, [slot]: id } });
// The hair has a colour of its own here: a dyed crop in the colour of the fur is the natural one, and is meant to be.
const PLAIN: Appearance = { ...DEFAULT_APPEARANCE, colors: { ...DEFAULT_APPEARANCE.colors, hair: "#ff4fd8" }, layers: { ...DEFAULT_APPEARANCE.layers, hair: "none", neck: "none", back: "none", held: "none", headwear: "none", face: "none", hands: "none", brows: "flat", mouth: "smile", top: "tee", pants: "jeans", shoes: "sneakers", build: "slim", stance: "easy" } };

test("every kind wears every option of every slot, from the front, the side and the back", () => {
  test.setTimeout(240_000);
  for (const kind of ARCHETYPES) for (const slot of SLOTS) for (const o of layerOptions(slot)) for (const view of VIEWS) {
    const name = `${kind.id} ${slot}:${o.id} ${view}`, s = look(paintWalker(wear({ ...PLAIN, archetype: kind.id }, slot, o.id), view, "idle", 0));
    expect(s.n, name).toBeGreaterThan(600); expect(s.white, name).toBeLessThan(0.3);
    expect(s.y1, name).toBeGreaterThanOrEqual(AV_FOOT - 2); expect(s.y0, name).toBeGreaterThanOrEqual(0); // the soles stand where they belong
  }
});
test("no two options of a slot look the same, and every kind and colour changes the picture", () => {
  const seen = (l: Appearance[]) => new Set(l.map((a) => VIEWS.map((v) => hash(paintWalker(a, v, "idle", 0))).join())).size;
  for (const slot of SLOTS) { const l = layerOptions(slot).filter((o) => o.id !== "own"); expect(seen(l.map((o) => wear(PLAIN, slot, o.id))), slot).toBe(l.length); }
  expect(seen(ARCHETYPES.map((k) => ({ ...PLAIN, archetype: k.id })))).toBe(ARCHETYPES.length);
  const dressed = { ...PLAIN, layers: { ...PLAIN.layers, hair: "bob", neck: "scarf" } };
  for (const k of Object.keys(COLOURS) as ColorKey[]) expect(seen(COLOURS[k].map((c) => ({ ...dressed, colors: { ...dressed.colors, [k]: c } }))), k).toBe(new Set(COLOURS[k]).size);
  expect(seen(SKINS.map((skin) => ({ ...dressed, colors: { ...dressed.colors, skin } })))).toBe(SKINS.length);
});
test("three views, twelve movements: every one moves, and stays inside its picture", () => {
  for (const { a, name } of PRESETS) for (const view of VIEWS) for (const an of ANIMS) {
    const all: number[] = []; for (let i = 0; i < WANIMS[an].n; i++) { const p = paintWalker(a, view, an, i, an === "sit" ? 9 : undefined), s = look(p); all.push(hash(p)); expect([p.w, p.h]).toEqual([AV_W, AV_H]); expect(s.n, `${name} ${view} ${an} ${i}`).toBeGreaterThan(an === "soak" ? 120 : 600); }
    expect(new Set(all).size, `${name} ${view} ${an}`).toBeGreaterThanOrEqual(Math.ceil(new Set(Array.from({ length: WANIMS[an].n }, (_, i) => canon(an, i))).size * 0.6));
    for (let i = 0; i < all.length; i++) expect(all[i], `${name} ${view} ${an} ${i}`).toBe(all[canon(an, i)]); // pictures with the same number are the same picture
  }
});
test("looks saved before the new figures still load, unchanged, and are drawn", () => {
  expect(OLD.length).toBeGreaterThan(8);
  for (const a of OLD) {
    expect(sanitizeAppearance(JSON.parse(JSON.stringify(a)))).toEqual(a);
    for (const view of VIEWS) expect(look(paintWalker(a, view, "run", 3)).n).toBeGreaterThan(500); // running, a slim one fills fewer than standing
  }
  // Nonsense from the wire becomes the default, and never an unknown word for the painter.
  expect(sanitizeAppearance({ archetype: "yeti", colors: { fur: "red; }" }, layers: { hair: "../x", neck: 7 } })).toEqual({ archetype: DEFAULT_APPEARANCE.archetype, colors: expect.objectContaining({ fur: DEFAULT_APPEARANCE.colors.fur }), layers: expect.objectContaining({ hair: DEFAULT_APPEARANCE.layers.hair }) });
});
test("dice and presets give looks that are on the lists, and that the town server passes on", async () => {
  const path = "../server/undercity.mjs", lib = "ws", { start } = await import(path), { WebSocket } = await import(lib);
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rolled = Array.from({ length: 300 }, () => randomAppearance(rand)); expect(new Set(rolled.map((a) => JSON.stringify(a))).size).toBeGreaterThan(290);
  for (const a of [...rolled, ...PRESETS.map((p) => p.a)]) expect(sanitizeAppearance(JSON.parse(JSON.stringify(a)))).toEqual(a);
  // The longest words of every slot at once still fit through.
  const most = { ...PLAIN, archetype: "whiskered" as const, layers: Object.fromEntries(SLOTS.map((s) => [s, layerOptions(s).reduce((m, o) => (o.id.length > m.length ? o.id : m), "")])) as Appearance["layers"] };
  const wss = start(3152); type Msg = { t: string; players?: { look: unknown }[] };
  try {
    const join = async (l: Appearance) => { const ws = new WebSocket("ws://127.0.0.1:3152"), got: Msg[] = []; ws.on("message", (m: unknown) => got.push(JSON.parse(String(m)))); await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ t: "hello", name: "a", x: 2000, y: 2000, look: l })); await expect.poll(() => got.length).toBeGreaterThan(0); return { ws, got }; };
    const a = await join(most), b = await join(PRESETS[3].a), c = await join(OLD[0]);
    expect(c.got.find((m) => m.t === "welcome")!.players!.map((p) => sanitizeAppearance(p.look))).toEqual([most, PRESETS[3].a]);
    for (const q of [a, b, c]) q.ws.close();
  } finally { wss.close(); }
});
test("the people of the town: a look of their own, every kind of work, children smaller than grown-ups", () => {
  const top = (id: string) => { const d = FOLK.find((q) => q.id === id)!, bare = { ...FOLK_LOOKS[d.id], layers: { ...FOLK_LOOKS[d.id].layers, headwear: "none", hair: "none" }, archetype: "smooth" }; return FOLK_FOOT - look(paintWalker(bare as Appearance, "front", "idle", 0)).y0; };
  expect(new Set(FOLK.map((d) => hash(folkPix(d, "stand", 0, "front", "none")))).size).toBe(FOLK.length);
  const old = FOLK.filter((d) => !d.small).map((d) => top(d.id)), kids = FOLK.filter((d) => d.small).map((d) => top(d.id));
  expect(Math.max(...kids)).toBeLessThanOrEqual(KID_HEAD + 1); expect(Math.min(...old)).toBeGreaterThan(Math.max(...kids) + 4);
  for (const d of FOLK) for (const s of d.round) for (const [m, h] of [[s.act, s.hold ?? "none"], ["walk", s.carry ?? "none"]] as [Move, "none"][]) for (const f of [0, Math.floor(MOVES[m][0] / 2)]) {
    const q = look(folkPix(d, m, f, s.back ? "back" : "side", h, m === "sit" ? 9 : 0)); expect(q.n, `${d.id} ${m} ${h}`).toBeGreaterThan(400); expect(q.white, `${d.id} ${m} ${h}`).toBeLessThan(0.3);
  }
});
test("nobody slides: a foot on the ground stays where it is, at the speed everybody gets along with", () => {
  /** How far a standing foot moves over the ground from one picture to the next, seen from the side. */
  const drift = (an: "walk" | "run", leg: number, v: number, fps: number) => {
    const B = Object.values(BUILDS).find((b) => b.leg === leg)!, at = (i: number) => bones(wpose(an, i), B, "side"); let most = 0, stood = 0;
    for (let i = 0; i < WANIMS[an].n; i++) { const a = at(i), b = at(i + 1); for (const f of ["FA", "FB"] as const) if (a[f][1] > -2.3 && b[f][1] > -2.3) { stood++; most = Math.max(most, Math.abs(b[f][0] - a[f][0] + v / fps)); } }
    expect(stood, an).toBeGreaterThan(1); return most;
  };
  for (const B of Object.values(BUILDS)) expect(drift("run", B.leg, 105, WANIMS.run.fps * (LEG / B.leg)), `run ${B.leg}`).toBeLessThan(0.8);
  expect(strideFps("run", 105)).toBeCloseTo(WANIMS.run.fps, 0);
  for (const d of FOLK) { const leg = buildOf(FOLK_LOOKS[d.id]).leg, v = d.speed ?? 34; expect([strideFps("walk", v, leg), strideFps("run", v, leg)]).toContain(walkFps(d)); expect(walkFps(d), d.id).toBeLessThan(30); }
});
test("wind takes hold of whoever stands still, from the same side for everybody, and only between two breaths", () => {
  const a = {}; expect(windOn(a, 0.05, false, 0)).toBe(0); expect(windOn(a, 0.9, false, 0.4)).toBe(0); expect(windOn(a, 0.9, false, 3)).toBe(-2); expect(windOn(a, 0.9, true, 3.1)).toBe(2); expect(windOn(a, 0.4, false, 6)).toBe(-1); expect(windOn(a, 0.1, false, 9)).toBe(0);
});
test("busts: a face of their own for the keepers, the townsfolk and every option a player has", () => {
  const ids = [...Object.keys(NAMED_NPCS), ...FOLK.map((d) => d.id)], all = ids.map((id) => bustPix(lookOf(id)!));
  for (const [i, p] of all.entries()) { const s = look(p); expect([p.w, p.h]).toEqual([BUST, BUST]); expect(s.n, ids[i]).toBeGreaterThan(560); expect(s.y1, ids[i]).toBe(BUST - 1); }
  expect(new Set(all.map(hash)).size).toBe(ids.length); for (const n of Object.values(NAMED_NPCS)) expect(lookOf(n.station), n.station).toBeTruthy(); expect(lookOf("shelter")).toBeTruthy();
  for (const slot of ["face", "eyes", "brows", "mouth", "hair", "headwear"] as AnySlot[]) { const l = layerOptions(slot); expect(new Set(l.map((o) => hash(bustPix(wear(PLAIN, slot, o.id))))).size, slot).toBe(l.length); }
  expect(new Set((["calm", "blink", "talk"] as const).map((m) => hash(bustPix(PLAIN, m)))).size).toBe(3);
});

test("the creator shows the new figure: options, kinds and dice change the preview, and the light leaves its colours alone", async ({ page }) => {
  test.setTimeout(240_000); const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html", { timeout: 150_000 }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 60_000 });
  /** The figure on the stage: a mark of its colours (the light flickers, so not of every pixel), and how much of it is burnt out. */
  const stage = () => page.evaluate(() => { const c = [...document.querySelectorAll<HTMLCanvasElement>(".creator canvas")].sort((a, b) => b.clientWidth - a.clientWidth)[0], d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height, hues = new Array(27).fill(0); let burnt = 0, n = 0; for (let y = Math.floor(H * 0.2); y < H * 0.8; y++) for (let x = Math.floor(W * 0.36); x < W * 0.64; x++) { const i = (y * W + x) * 4; n++; if (d[i] > 247 && d[i + 1] > 247 && d[i + 2] > 240) burnt++; hues[Math.floor(d[i] / 86) * 9 + Math.floor(d[i + 1] / 86) * 3 + Math.floor(d[i + 2] / 86)]++; } return { hues: hues.map((v) => v / n), burnt: burnt / n, w: c.clientWidth }; });
  const apart = (a: number[], b: number[]) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0);
  await page.waitForTimeout(700); const first = await stage(); expect(first.w).toBeGreaterThan(250); expect(first.burnt).toBeLessThan(0.12);
  await page.click('[data-arch="frog"]'); await page.waitForTimeout(400); const frog = await stage(); expect(apart(first.hues, frog.hues)).toBeGreaterThan(0.02);
  await page.locator('[data-rail="outfit"]').click(); expect(await page.locator("[data-opt]").count()).toBeGreaterThan(9); await page.locator("[data-opt]").nth(4).click(); await page.waitForTimeout(400); expect(apart(frog.hues, (await stage()).hues)).toBeGreaterThan(0.02);
  await page.locator('[data-rail="ready"]').click(); await page.locator("[data-preset]").nth(6).click(); await page.waitForTimeout(400); const fox = await stage(); expect(fox.burnt).toBeLessThan(0.2);
  await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
  const saved = await page.evaluate(() => { const p = JSON.parse(localStorage.getItem("stray-night-profile-v3")!); return p.characters.find((c: { id: string }) => c.id === p.activeCharacter).appearance; }); expect(saved).toEqual(PRESETS[6].a); expect(errors).toEqual([]);
});

test("nobody loses the tips of their ears, horns or hat in a portrait", async () => {
  const { bustPix, lookOf, BUST } = await import("../src/night/gfx/walker_bust"), { FOLK_LOOKS, NPC_LOOKS } = await import("../src/night/gfx/walker_folk"), ids = [...Object.keys(NPC_LOOKS), ...Object.keys(FOLK_LOOKS)], ink = (d: Uint32Array) => d.some((v) => v >>> 24 > 0);
  expect(ids.length).toBeGreaterThan(50); const cut: string[] = [];
  for (const id of ids) for (const mien of ["calm", "blink", "talk"] as const) { const d = bustPix(lookOf(id)!, mien).data; if (ink(d.subarray(0, BUST)) || !ink(d.subarray(BUST, BUST * 16))) cut.push(`${id} ${mien}`); }
  expect(cut).toEqual([]);
});
