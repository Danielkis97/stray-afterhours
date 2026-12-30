import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: ["pixel.spec.ts", "form.spec.ts", "hits.spec.ts", "night.spec.ts", "world.spec.ts", "skate.spec.ts", "folk.spec.ts", "life.spec.ts", "engine.spec.ts", "walker.spec.ts", "input.spec.ts", "safety.spec.ts", "tower.spec.ts", "moves.spec.ts", "town.spec.ts", "fishing.spec.ts", "books.spec.ts", "kanal.spec.ts", "welten.spec.ts", "quests.spec.ts", "uhrwerk.spec.ts", "rules.spec.ts", "late.spec.ts", "dawn.spec.ts", "tale.spec.ts", "odd.spec.ts", "undercity.spec.ts", "pace.spec.ts", "saves.spec.ts", "pad.spec.ts", "sizes.spec.ts", "anfang.spec.ts", "sound.spec.ts", "getaway.spec.ts", "keepers.spec.ts", "mechanics.spec.ts", "together.spec.ts", "slip.spec.ts", "shutters.spec.ts", "townwalk.spec.ts", "crowd.spec.ts", "feedback.spec.ts", "newfoes.spec.ts", "abilities.spec.ts", "plans.spec.ts", "deeds.spec.ts", "glide.spec.ts", "nightmap.spec.ts", "waking.spec.ts", "tempo.spec.ts", "low.spec.ts", "breeze.spec.ts", "front.spec.ts", "moonlight.spec.ts", "panes.spec.ts", "prints.spec.ts", "scars.spec.ts", "steam.spec.ts"],
  timeout: 90_000,
  workers: 1,
  fullyParallel: false,
  use: {
    baseURL: "http://127.0.0.1:3140",
    channel: "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  reporter: [["list"], ["json", { outputFile: "work/test-report.json" }]],
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:3140",
    reuseExistingServer: !process.env.CI,
  },
});
