# Stray Afterhours: read this first

Browser game (TypeScript, Vite, Canvas plus WebGL2 light). The game itself is **Thirteen Tolls** (called Night Shift until 23.12.; `night.html`, `src/night`).
Where the work stands, what is open and in which order: **`docs/UEBERGABE.md`**. Plan: `docs/QUALITY_PLAN.md`. Findings: `docs/audit/`.

## Rules of the owner

- Answer in German, short, in simple words. Decide alone, keep going, send pictures often.
- Improve what is there. Never remove or simplify a working mechanic, enemy, item, animation or save. No rebalancing of numbers on your own.
- Never say something was tested or seen when it was not.
- Ask before deleting anything you did not make.
- The repository is **public**: never commit the secret playtest link, a password, a mail address, a real name or a home path.
  Never commit `vite.private.config.ts` (local changes), `vite.play.config.ts`, `work/`, `.wrangler/`, `UEBERGABE.md` in the root,
  `src/night/gfx/avatarlit.ts`, `stray-society-reveal-teaser.mp4`.
- Never type passwords or keys. Downloads and changes of security settings need the owner's yes.
- No game pictures in public texts. Nothing copied from another game. Fishing is wanted since 24.12. (owner), at the harbour on the beach (`game/fishing.ts`). The right gate is The Tower, a new mode of our own (see docs/UEBERGABE.md).
- The graphics card stays below 80 %. Blender only on idle processor threads, three at most; pause it while the owner plays if tests are due.
- The preview of the game is always muted.
- Commit to `claude/playtest-fixes` only after a green test run. Unfinished work goes to a `wip/...` branch.

## Rules of the code

- `Run.step` is deterministic and runs are replayed: no `Math.random`, no clock, no drawing state in the simulation. A changed rule needs a rules number (G12 in the plan).
- City tiles, props and the order of the dice of a run must not change for looks. The open world may change freely.
- Drawing: whole pixels, crisp outlines, no blur. The frame budget is 8 ms at 1440x810.
- `npm run dev` serves port 3140. Tests: `npx playwright test` (muted). Type check: `npx tsc --noEmit`.
