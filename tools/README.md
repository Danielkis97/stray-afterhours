# Tools

All scripts drive Chrome through Playwright. They need the debug hook `window.__night`, which exists only on the dev server (`npm run dev`, port 3140) and in the separate bench build:

```bash
npx vite build --config vite.play.config.ts --mode bench --outDir dist-bench
npx vite preview --config vite.play.config.ts --outDir dist-bench --port 3143
```

Point a script at the bench build with `NIGHT_URL=http://127.0.0.1:3143/night.html`. The bench build does not reload while code is edited, so long runs stay stable.

| Script | Purpose |
|---|---|
| `balance.cjs <seconds> <classes> [seed]` | Seeded balance runs with a kiting bot; one JSON line per class |
| `bench.cjs` | Frame-time benchmark at waves 10, 25 and 35, at normal and 4x throttled CPU |
| `play.cjs` | Quick bot playtest with screenshots; env `GOD`, `WAVE`, `SKILLS` for test setups |
| `shot.cjs` | Screenshot any URL, optionally after evaluating JS |
| `probe.cjs` | Start a run, wait, evaluate an expression |
| `profile.cjs` | Average sim step time at a wave |
| `protect.mjs` | Encrypt the private playtest bundle (see `docs` and the private deploy notes) |
| `serve-prefix.mjs` | Serve a folder under a URL prefix, optionally with a CSP header |
| `md2html.mjs` | Render the planning docs into the static review page |

Results that matter are saved under `tools/results/`.

Automated tests live in `tests/night.spec.ts` (`npx playwright test tests/night.spec.ts`): a smoke run, replay determinism for three classes, and the v2 to v3 save migration.
