import { test, expect, type Page } from "@playwright/test";
import { encodeAbiParameters } from "viem";
import { applyStatUpgrade, initialStats, threatAt } from "../src/model";
const game = (page: Page, action: string, ...args: unknown[]) =>
  page.evaluate(
    ({ action, args }) => {
      const g = (window as any).__STRAY_GAME__;
      return action.startsWith("debug.")
        ? g.debug[action.slice(6)](...args)
        : g[action](...args);
    },
    { action, args },
  );
async function ready(page: Page) {
  await page.goto("/legacy.html");
  await expect(page.locator("#start")).toBeEnabled({ timeout: 30000 });
}
async function start(page: Page) {
  await ready(page);
  await page.locator("#start").click();
  await expect(page.locator("body")).toHaveAttribute("data-phase", "playing");
}

test("WASM arena loads, actual combat hits enemies, and keyboard moves the player", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await start(page);
  expect((await game(page, "debug.state")).physics).toContain("WebAssembly");
  expect(await game(page, "debug.physics")).toBeGreaterThan(10);
  const before = await game(page, "debug.position");
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(600);
  await page.keyboard.up("KeyD");
  const after = await game(page, "debug.position");
  expect(after.x - before.x).toBeGreaterThan(1);
  expect(after.z - before.z).toBeLessThan(-1);
  await expect
    .poll(async () => (await game(page, "debug.state")).kills, {
      timeout: 18000,
    })
    .toBeGreaterThan(0);
  expect(errors).toEqual([]);
  await page.screenshot({ path: "work/qa-combat-desktop.png" });
});

test("Rapier blocks the player at a vent and the rooftop boundary", async ({
  page,
}) => {
  await start(page);
  await game(page, "debug.teleport", 7, 7);
  await game(page, "setMove", 1, 1);
  await page.waitForTimeout(700);
  const vent = await game(page, "debug.position");
  expect(vent.x).toBeGreaterThan(8);
  expect(vent.x).toBeLessThan(8.5);
  await game(page, "setMove", 0, 0);
  await game(page, "debug.teleport", 24, 0);
  await game(page, "setMove", 1, 1);
  await page.waitForTimeout(700);
  expect((await game(page, "debug.position")).x).toBeLessThan(25.3);
  await game(page, "setMove", 0, 0);
});

test("dash, shockwave, upgrade choice and pause resume without losing keyboard controls", async ({
  page,
}) => {
  await start(page);
  await page.keyboard.press("Space");
  expect((await game(page, "debug.state")).dash).toBeGreaterThan(0);
  await page.locator("#nova").click();
  expect((await game(page, "debug.state")).nova).toBeGreaterThan(0);
  await game(page, "debug.grantXp");
  await expect(page.getByRole("dialog")).toHaveAttribute(
    "aria-label",
    "Choose an upgrade",
  );
  const time = (await game(page, "debug.state")).time;
  await page.waitForTimeout(400);
  expect((await game(page, "debug.state")).time).toBe(time);
  const choice = page.locator("[data-upgrade]").first(),
    id = await choice.getAttribute("data-upgrade");
  await choice.click();
  expect((await game(page, "debug.state")).upgrades[id!]).toBe(1);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  let before = await game(page, "debug.position");
  await page.keyboard.down("KeyA");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyA");
  expect((await game(page, "debug.position")).x).toBeLessThan(before.x - 0.5);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveAttribute(
    "aria-label",
    "Run paused",
  );
  const paused = (await game(page, "debug.state")).time;
  await page.waitForTimeout(300);
  expect((await game(page, "debug.state")).time).toBe(paused);
  await page.locator("#resume").click();
  before = await game(page, "debug.position");
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(300);
  await page.keyboard.up("KeyD");
  expect((await game(page, "debug.position")).x).toBeGreaterThan(
    before.x + 0.5,
  );
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await expect(page.locator("body")).toHaveAttribute("data-phase", "playing");
});

test("defeat resets the run; killing multiple Wardens continues endlessly and records the score on death", async ({
  page,
}) => {
  await start(page);
  await game(page, "debug.defeat");
  await expect(page.getByRole("dialog")).toHaveAttribute(
    "aria-label",
    "Run over",
  );
  await page.locator("#run-again").click();
  const reset = await game(page, "debug.state");
  expect(reset.hp).toBe(100);
  expect(reset.level).toBe(1);
  expect(reset.kills).toBe(0);
  expect(reset.upgrades).toEqual({});
  for (let i = 1; i <= 2; i++) {
    await game(page, "debug.boss");
    expect((await game(page, "debug.state")).bossHp).toBeGreaterThan(900);
    await game(page, "debug.win");
    expect((await game(page, "debug.state")).wardens).toBe(i);
    for (
      let j = 0;
      j < 8 && (await game(page, "debug.state")).phase === "upgrade";
      j++
    )
      await page.locator("[data-upgrade]").first().click();
    await expect(page.locator("body")).toHaveAttribute("data-phase", "playing");
    expect((await game(page, "debug.state")).nextWarden).toBeGreaterThan(40);
  }
  const score = (await game(page, "debug.state")).score;
  expect(score).toBeGreaterThan(5000);
  await game(page, "debug.defeat");
  await expect(page.getByRole("dialog")).toHaveAttribute(
    "aria-label",
    "Run over",
  );
  await page.reload();
  await expect(page.locator("#best-label")).toContainText(
    score.toLocaleString("en-US"),
  );
});

test("upgrade arithmetic matches its descriptions and respects weapon caps", () => {
  const s = initialStats("cat");
  applyStatUpgrade(s, "damage");
  expect(s.damage).toBeCloseTo(32.5);
  const shotsPerSecond = 1 / s.fireDelay;
  applyStatUpgrade(s, "rate");
  expect(1 / s.fireDelay).toBeCloseTo(shotsPerSecond * 1.2);
  applyStatUpgrade(s, "health");
  expect(s.maxHp).toBe(125);
  for (let i = 0; i < 30; i++) {
    applyStatUpgrade(s, "multishot");
    applyStatUpgrade(s, "rate");
    applyStatUpgrade(s, "magnet");
    applyStatUpgrade(s, "pierce");
  }
  expect(s.projectiles).toBe(7);
  expect(s.pierce).toBe(5);
  expect(s.fireDelay).toBe(0.11);
  expect(s.magnet).toBe(12);
});

for (const width of [320, 390, 768])
  test(`mobile layout and movement work at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await ready(page);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.locator("#start").click();
    const controls = await page
      .locator(".player-status,.wave-status,.pause-button")
      .evaluateAll((els) =>
        els.map((e) => {
          const r = e.getBoundingClientRect();
          return { x: r.x, y: r.y, r: r.right, b: r.bottom };
        }),
      );
    for (let i = 0; i < controls.length; i++)
      for (let j = i + 1; j < controls.length; j++) {
        const a = controls[i],
          b = controls[j];
        expect(
          a.r <= b.x || b.r <= a.x || a.b <= b.y || b.b <= a.y,
        ).toBeTruthy();
      }
    if (width < 750) {
      const stick = page.locator("#joystick"),
        box = await stick.boundingBox();
      const before = await game(page, "debug.position");
      await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await page.mouse.down();
      await page.mouse.move(box!.x + box!.width - 2, box!.y + box!.height / 2);
      await page.waitForTimeout(400);
      await page.mouse.up();
      expect((await game(page, "debug.position")).x).toBeGreaterThan(
        before.x + 0.5,
      );
    }
    await game(page, "debug.grantXp");
    await expect(page.locator(".upgrade-choice")).toHaveCount(3);
    expect(
      await page
        .locator("#modal")
        .evaluate((e) => e.scrollWidth <= e.clientWidth + 1),
    ).toBeTruthy();
    await page.screenshot({ path: `work/qa-upgrade-${width}.png` });
  });

const ADDRESS = "0x1234567890123456789012345678901234567890";
async function mockWallet(
  page: Page,
  mode: "owned" | "empty" | "wrong-chain" | "reject",
) {
  const nftUri =
    "data:application/json," +
    encodeURIComponent(
      JSON.stringify({
        name: "Stray #2",
        image: "https://assets.test/stray.webp",
        attributes: [{ trait_type: "Species", value: "Frog" }],
      }),
    );
  const encodedUri = encodeAbiParameters([{ type: "string" }], [nftUri]);
  await page.addInitScript(
    ({ mode, address, encodedUri }) => {
      (window as any).__walletCalls = [];
      const listeners: Record<string, Function> = {};
      (window as any).__walletEvents = listeners;
      (window as any).ethereum = {
        on: (event: string, fn: Function) => (listeners[event] = fn),
        request: async ({ method, params }: any) => {
          (window as any).__walletCalls.push(method);
          if (method === "eth_requestAccounts") {
            if (mode === "reject")
              throw Object.assign(new Error("Rejected"), { code: 4001 });
            listeners.accountsChanged?.([address]);
            return [address];
          }
          if (method === "eth_chainId")
            return mode === "wrong-chain" ? "0x1" : "0x1237";
          if (method === "eth_call") {
            const data = params[0].data as string;
            if (data.startsWith("0x70a08231"))
              return "0x" + (mode === "empty" ? "0" : "1").padStart(64, "0");
            if (data.startsWith("0x6352211e"))
              return (
                "0x" +
                (BigInt("0x" + data.slice(10)) === 2n
                  ? address.slice(2)
                  : "0".repeat(40)
                ).padStart(64, "0")
              );
            if (data.startsWith("0xc87b56dd")) return encodedUri;
          }
          throw Error("Unexpected method: " + method);
        },
      };
    },
    { mode, address: ADDRESS, encodedUri },
  );
  await page.route("https://assets.test/stray.webp", (route) =>
    route.fulfill({ path: "public/strays/frog.webp" }),
  );
}

test("wallet reads ownership and metadata, selects owned NFT, invalidates on account change", async ({
  page,
}) => {
  await mockWallet(page, "owned");
  await ready(page);
  await page.locator("#wallet-button").click();
  await page.locator("#connect-action").click();
  await expect(page.locator(".owned-stray")).toHaveCount(1);
  await page.getByRole("button", { name: "Stray #2", exact: true }).click();
  await expect(page.locator("#skin-source")).toHaveText("YOUR NFT");
  await expect(page.locator("#skin-name")).toHaveText("Stray #2");
  await expect(page.locator("#skin-species")).toContainText("FROG");
  await page.locator("#start").click();
  expect((await game(page, "debug.state")).maxHp).toBe(125);
  const methods = await page.evaluate(() => (window as any).__walletCalls);
  expect(
    methods.every((m: string) =>
      ["eth_requestAccounts", "eth_chainId", "eth_call"].includes(m),
    ),
  ).toBeTruthy();
  await page.evaluate(() =>
    (window as any).__walletEvents.accountsChanged([
      "0x0000000000000000000000000000000000000001",
    ]),
  );
  await expect(page.locator("body")).toHaveAttribute("data-phase", "lobby");
  await expect(page.locator("#skin-source")).toHaveText("TEST STRAY");
  await expect(page.locator("#wallet-button")).toContainText("Connect wallet");
});

for (const mode of ["empty", "wrong-chain", "reject"] as const)
  test(`wallet handles ${mode} without blocking test runs`, async ({
    page,
  }) => {
    await mockWallet(page, mode);
    await ready(page);
    await page.locator("#wallet-button").click();
    await page.locator("#connect-action").click();
    await expect(page.locator("#wallet-message")).toContainText(
      mode === "empty"
        ? "No Stray NFTs"
        : mode === "wrong-chain"
          ? "Switch your wallet"
          : "Connection cancelled",
    );
    await page.locator("#wallet-demo").click();
    await page.locator("#start").click();
    await expect(page.locator("body")).toHaveAttribute("data-phase", "playing");
  });

test("closing a pending NFT lookup never interrupts a test run later", async ({
  page,
}) => {
  await mockWallet(page, "empty");
  await page.addInitScript(() => {
    const p = (window as any).ethereum,
      original = p.request;
    p.request = async (args: any) => {
      if (args.method === "eth_call")
        await new Promise((r) => setTimeout(r, 900));
      return original(args);
    };
  });
  await ready(page);
  await page.locator("#wallet-button").click();
  await page.locator("#connect-action").click();
  await expect(page.locator("#connect-action")).toBeDisabled();
  await page.locator("#wallet-demo").click();
  await page.locator("#start").click();
  await page.waitForTimeout(1200);
  await expect(page.getByRole("dialog")).not.toBeVisible();
  await expect(page.locator("body")).toHaveAttribute("data-phase", "playing");
});

test("Blender models have six actual animation clips and the skeleton animates", async ({
  page,
}) => {
  await ready(page);
  expect(await game(page, "debug.clips")).toEqual(
    expect.arrayContaining(["Idle", "Run", "Dash", "Fire", "Shockwave", "Hit"]),
  );
  await page.locator("#start").click();
  const bones = () =>
    page.evaluate(() => {
      const g = (window as any).__STRAY_GAME__,
        out: number[] = [];
      g.avatar.root.traverse((o: any) => {
        if (o.isBone && o.name === "LegL") out.push(...o.quaternion.toArray());
      });
      return out;
    });
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(180);
  const first = await bones();
  await page.waitForTimeout(180);
  const second = await bones();
  await page.keyboard.up("KeyD");
  expect(first.length).toBe(4);
  expect(second).not.toEqual(first);
});

test("endless threat increases beyond six waves with bounded spawn pacing", () => {
  const first = threatAt(0),
    later = threatAt(600),
    late = threatAt(1200);
  expect(later.wave).toBe(21);
  expect(late.wave).toBe(41);
  expect(later.health).toBeGreaterThan(first.health);
  expect(late.health).toBeGreaterThan(later.health);
  expect(late.pack).toBeLessThanOrEqual(4);
  expect(late.spawnDelay).toBeGreaterThanOrEqual(0.32);
});

test("orbital drones and chain lightning actually damage enemies, and regeneration heals", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(() => {
    const g = (window as any).__STRAY_GAME__;
    g.stats.orbit = 4;
    g.stats.arc = 3;
    g.stats.regen = 2;
    g.hp = 60;
  });
  const before = (await game(page, "debug.state")).kills;
  await expect
    .poll(async () => (await game(page, "debug.state")).kills, {
      timeout: 18000,
    })
    .toBeGreaterThan(before + 2);
  expect(
    await page.evaluate(() => (window as any).__STRAY_GAME__.orbiters.length),
  ).toBe(5);
  expect((await game(page, "debug.state")).hp).toBeGreaterThan(60);
  await page.screenshot({ path: "work/v2-build-combat.png" });
});

test("shockwave knocks surviving enemies back through the physics world", async ({
  page,
}) => {
  await start(page);
  await page.evaluate(() => {
    const g = (window as any).__STRAY_GAME__;
    g.spawnEnemy(2);
    const e = g.enemies.at(-1);
    e.spawn = 0;
    e.collider.setEnabled(true);
    e.hp = 1000;
    e.body.setTranslation({ x: 3, y: 0.8, z: 0 }, true);
    g.stats.damage = 0;
  });
  await page.keyboard.press("KeyQ");
  await page.waitForTimeout(320);
  expect(
    await page.evaluate(() =>
      (window as any).__STRAY_GAME__.enemies.some((e: any) => e.stun > 0),
    ),
  ).toBeTruthy();
  const pos = await page.evaluate(
    () => (window as any).__STRAY_GAME__.enemies.at(-1).body.translation().x,
  );
  await page.waitForTimeout(120);
  expect(
    await page.evaluate(
      () => (window as any).__STRAY_GAME__.enemies.at(-1).body.translation().x,
    ),
  ).toBeGreaterThan(pos);
});
