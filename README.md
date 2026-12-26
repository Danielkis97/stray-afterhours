# Thirteen Tolls

The clock strikes thirteen and the city falls asleep. You did not.

Thirteen Tolls is an action roguelite about the animals who own the hour that is on no clock. It runs in the browser, in
pixels that are painted by code and in Blender, with its own light. The town between the nights is called Lowbell, the
fighters are called Wakers, and the bell of the town lies in thirteen pieces with thirteen Tollkeepers.

The game is in development and not released.

## What is in it

- **The city**: waves, twelve Tollkeepers, elements, evolutions and fusions, arcana, extraction vans, and a morning for whoever lasts.
- **The Depths**: a way down in rooms, with finds one carries home.
- **The Tower**: thirteen seconds to a room, and whoever you just were climbs with you.
- **Lowbell**: people with stories, a harbour with a fishing rod, a skateboard, a journal, and the bell that connects all of it.
- **Odd nights**: eight nights with a house rule of their own, one night a day and one a week that are the same for everybody.

## Run it

Node 22.12 or newer, and a browser with WebGL2.

```
npm ci
npm run dev
```

Then open <http://127.0.0.1:3140/>. `npm run build` checks the types and writes `dist/`.

| | |
|---|---|
| Move | WASD, arrows, stick or finger |
| Dash | Space |
| Ultimate | Q |
| Use | E |
| Journal, map | J, M |
| Pause | Escape |

Everything can be played with a gamepad, and every key can be changed in the settings.

## Where things are

| | |
|---|---|
| `src/night` | the game: `game` (rules of a night, town), `data` (words and numbers), `gfx` (painting), `ui` (pages), `world` (maps), `core` (sound, input, saving) |
| `art` | models and scripts for the pictures that come from Blender |
| `server` | the small server for meeting others in town |
| `tests` | Playwright tests; `tests/bare.ts` plays whole nights without a browser |
| `docs` | the plan, the story, the world, where each thing comes from (`RIGHTS.md`) |

A night is deterministic: the inputs are recorded, and playing them again ends in the same state. Rules that change get a new
rules number, so that an open night goes on as it began. `CLAUDE.md` has the rules of the code.

`legacy.html`, `lab.html`, `src/pixel` and `docs/archive` belong to the first prototype and are not part of the game.

## Tests

```
npx tsc --noEmit
npx playwright test
```

## Licence

No licence is granted: the code and the pictures may be looked at, not reused. Fonts and libraries keep their own licences, see `docs/RIGHTS.md`.
