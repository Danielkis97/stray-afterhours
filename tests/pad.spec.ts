import { expect, test, type Page } from "@playwright/test";
import { PAD_ACTIONS, bindPad, kindOf, padFor, padSeen, padWord, resetPad } from "../src/night/core/padkeys";

// The whole game in one hand: which buttons do what (core/padkeys), whose buttons are drawn (gfx/padart), a name written with the
// stick (ui/letters), and one evening without a key or a mouse.
test.setTimeout(240_000);
const N = "window.__night";

test("a new button never leaves two things on one or an action without any", () => {
  const sound = () => { const bad: string[] = []; for (const a of PAD_ACTIONS) { const l = padFor(a.id); if (a.id !== "pause" && !l.length) bad.push(`${a.id} has none`); for (const b of PAD_ACTIONS) if (a !== b && a.at.some((w) => b.at.includes(w)) && l.some((n) => padFor(b.id).includes(n))) bad.push(`${a.id} and ${b.id}`); } expect(bad).toEqual([]); };
  resetPad(); sound(); expect(padFor("dash")).toEqual([0, 5, 7]); expect(padFor("ability")).toEqual([4]);
  bindPad("ult", 4); expect(padFor("ult")).toEqual([4, 6]); expect(padFor("ability")).toEqual([3]); sound(); // the shoulder leaves the ability, which takes what became free
  resetPad(); bindPad("use", 3); expect(padFor("use")).toEqual([3]); expect(padFor("ult")).toEqual([6]); expect(padFor("board")).toEqual([2]); expect(padFor("reroll")).toEqual([3]); sound(); // the board takes what became free, the menu does not mind
  resetPad(); bindPad("pick", 1); expect(padFor("pick")).toEqual([1]); expect(padFor("back")).toEqual([0]); sound(); // they change places
  expect(bindPad("dash", 9)).toBe(false); expect(bindPad("dash", 12)).toBe(false); // Start and the cross stay what they are
  let n = 7; const dice = () => (n = (n * 1103515245 + 12345) % 2147483648) / 2147483648; for (let i = 0; i < 400; i++) { bindPad(PAD_ACTIONS[Math.floor(dice() * PAD_ACTIONS.length)].id, Math.floor(dice() * 12)); sound(); }
  resetPad();
});
test("a pad is known by its name, and A lies where that house prints it", () => {
  for (const [id, kind] of [["Xbox 360 Controller (XInput STANDARD GAMEPAD)", "xbox"], ["DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)", "playstation"], ["054c-09cc-Wireless Controller", "playstation"], ["Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)", "nintendo"], ["Joy-Con L+R (STANDARD GAMEPAD Vendor: 057e Product: 200e)", "nintendo"], ["Steam Deck Controller (Vendor: 28de Product: 1205)", "xbox"], ["", "xbox"]]) expect(kindOf(id), id).toBe(kind);
  padSeen("Pro Controller (Vendor: 057e)"); expect([padWord("pick"), padWord("back"), padWord("dash"), padWord("ult")]).toEqual(["A", "B", "B", "X"]);
  padSeen("DualSense Wireless Controller (Vendor: 054c)"); expect([padWord("pick"), padWord("use"), padWord("ult"), padWord("map")]).toEqual(["CROSS", "SQUARE", "TRIANGLE", "CREATE"]); padSeen("");
});

/** A pad and nothing else. `to` walks there with the cross, `press` is one push. */
async function pad(page: Page) {
  await page.addInitScript(() => {
    const p = { id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as any).__pad = p; Object.defineProperty(navigator, "getGamepads", { value: () => [(window as any).__pad], configurable: true });
  });
  const frames = (n: number) => page.evaluate((n) => new Promise<void>((ok) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : ok()); go(); }), n);
  const press = async (i: number) => { for (const on of [true, false]) { await page.evaluate(([i, on]) => { (window as any).__pad.buttons[i as number] = { pressed: on, touched: on, value: on ? 1 : 0 }; }, [i, on]); await frames(3); } };
  const to = async (sel: string) => {
    await expect(page.locator(sel).first()).toBeVisible({ timeout: 60_000 }); const tried = new Map<string, Set<number>>(); // like a hand that does not try the same way twice from one place
    for (let i = 0; i < 90; i++) {
      const s = await page.evaluate((sel) => { const t = document.querySelector<HTMLElement>(sel)!, c = document.activeElement as HTMLElement, a = c.getBoundingClientRect(), b = t.getBoundingClientRect(), all = [...document.querySelectorAll("*")]; return { there: c === t, dx: b.x + b.width / 2 - a.x - a.width / 2, dy: b.y + b.height / 2 - a.y - a.height / 2, at: String(all.indexOf(c)) }; }, sel);
      if (s.there) return; let was = tried.get(s.at); if (!was || was.size > 3) tried.set(s.at, (was = new Set()));
      const up = s.dy < 0 ? 12 : 13, side = s.dx < 0 ? 14 : 15, tall = Math.abs(s.dy) > Math.abs(s.dx), way = [tall ? up : side, tall ? side : up, 25 - up, 29 - side].find((n) => !was.has(n))!; was.add(way); await press(way);
    }
    throw new Error(`the stick does not reach ${sel}`);
  };
  return { press, to, frames };
}
const A = 0, B = 1, Y = 3, RB = 5, VIEW = 8, START = 9, RS = 11;
const phase = (page: Page, w: string) => page.waitForFunction(`${N}.run?.phase === "${w}"`, null, { timeout: 60_000 });

test("one evening with a pad only: a name, the town, its pages, a button of one's own, the night, and back home", async ({ page }) => {
  const errors: string[] = [], p = await pad(page), over = page.locator("#overlay"); page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => { if (!localStorage.getItem("stray-night-sound")) localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); });
  await page.goto("/night.html?all&title&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#wake")).toBeFocused({ timeout: 90_000 });
  // The title: over to the second bed and back to the first, then up.
  await p.to("[data-slot='2']"); await p.press(A); await expect(page.locator("[data-slot='2']")).toHaveAttribute("aria-pressed", "true"); await p.to("[data-slot='1']"); await p.press(A); await expect(page.locator("#wake")).toBeFocused(); await p.press(A);
  // A name, letter by letter.
  await expect(page.locator("#cr-name")).toBeVisible({ timeout: 90_000 }); await p.to("#cr-name"); await p.press(A); await expect(page.locator("#letters")).toBeVisible();
  for (let i = 0; i < 20 && await page.locator("#cr-name").inputValue(); i++) await p.press(B);
  for (const l of ["M", "O", "1"]) { await p.to(`[data-l="${l}"]`); await p.press(A); } await expect(page.locator("#lt-text")).toHaveText("Mo1"); await p.press(B); await p.press(START);
  await expect(page.locator("#letters")).toHaveCount(0); await expect(page.locator("#cr-name")).toHaveValue("Mo"); await p.to("#cr-save"); await p.press(A);
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 }); await expect(page.locator("#hub-name")).toHaveText("Mo"); await expect(over).toBeHidden(); await p.frames(30);
  // The pages of the town that have a button, and those one walks to.
  await p.press(RB); await expect(over).toBeVisible(); await p.press(RB); await p.press(B); await expect(over).toBeHidden(); await p.press(VIEW); await expect(over).toHaveClass(/map/); await p.press(VIEW); await expect(over).toBeHidden();
  for (const id of ["locker", "codex", "trophies", "orders", "passport"]) { await p.press(START); await p.to(`#hub-${id}`); await p.press(A); await expect(over, id).toBeVisible(); await p.press(B); await expect(over, id).toBeHidden(); }
  // The ultimate moves onto the right stick; Start leaves a question unanswered.
  await p.press(START); await p.to("#hub-settings"); await p.press(A); await p.to("[data-padbind='ult']"); const ult = page.locator("[data-padbind='ult']"); await p.press(A); await expect(ult).toContainText("Press"); await p.press(START); await expect(ult).toHaveAttribute("aria-label", /: Y, LT$/); await expect(ult).toBeFocused();
  await p.press(A); await p.press(RS); await expect(ult).toHaveAttribute("aria-label", /: RIGHT STICK, LT$/); await p.press(B); await expect(over).toBeHidden();
  // Up into the night.
  await p.press(START); await p.to("#hub-portal"); await p.press(A); await expect(page.locator("#lobby")).toBeVisible(); await p.to("#start"); await p.press(A); await phase(page, "play"); await page.waitForFunction(`${N}.run.time > 0.4`);
  await page.evaluate(`void (setInterval(() => { const r = ${N}.run; if (r?.phase === "play") { r.hp = r.stats.maxHp; r.iframes = 1; } }, 50), ${N}.run.ult = 1, ${N}.run.onEvent("ultready", ""))`); await expect(page.locator("#toasts")).toContainText("PRESS RIGHT STICK");
  await p.press(Y); expect(await page.evaluate(`${N}.run.ult`)).toBe(1); await p.press(RS); await page.waitForFunction(`${N}.run.ult < 1`);
  // Another pad in the hand: its own buttons at once, in words and pictures.
  const look = () => page.evaluate(() => getComputedStyle(document.querySelector("#btn-dash kbd")!, "::after").backgroundImage), xbox = await look(); expect(xbox).toContain("data:image"); await page.evaluate(() => { (window as any).__pad = { ...(window as any).__pad, id: "DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)" }; }); await p.press(RB); expect(await look()).not.toBe(xbox);
  await p.press(START); await phase(page, "paused"); await p.press(B); await phase(page, "play"); await p.press(START); await p.to("#save-quit"); await p.press(A); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 }); await expect(over).toBeHidden();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-pad")!).ult)).toEqual([11, 6]); expect(errors).toEqual([]);
});
