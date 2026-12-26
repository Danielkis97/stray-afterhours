# Where everything comes from

State of 26 December 2026. For a release every line needs an answer. **Open** means: only the owner knows, or has to decide.

## Pictures

| What | Made with | Source in the project | Rights |
|---|---|---|---|
| Fighters, townspeople, effects, pages, cards, trophies, signs | painted by the code of the game | `src/night/gfx`, `src/night/ui` | own work |
| Tollkeepers and enemies from Blender | own models, rendered and packed by own scripts | `art/figures` | own work |
| Houses, trees and things of town and land | own models, rendered and packed by own scripts | `art/street` | own work |
| `public/brand/scene/broodmother.webp`, `winder.webp` | own scripts | `art/scene` | own work |
| `public/brand/scene/*` from 14 November (eleven lairs, `win`, `lose`) | **open** | none in the project | **open**: where do they come from, and may they be sold? Since 26 December they are shown in the pixel raster of the game |
| Art behind the cards | own models, rendered and packed by own scripts | `art/cards` | own work |
| `public/strays`, `public/models`, `logo-paper.svg`, `night-menu.webp`, `society-wordmark.webp` | the first prototype | none | not used by the game; to be left out of a store build |

## Sound

| What | Made with | Rights |
|---|---|---|
| All effects | synthesised by the code of the game (`src/night/core`) | own work |
| `public/music/night.mp3` | given by the owner | **open**: who made it, and may it be sold and streamed? |

## Fonts

Barlow Condensed, DM Sans and IBM Plex Mono, all under the SIL Open Font License 1.1. The licence and the names of the makers
are in `public/fonts/OFL.txt` and go out with the game.

## Libraries

| What | Licence | Where |
|---|---|---|
| three, @dimforge/rapier3d-compat, viem | see their packages | first prototype only, not in the game |
| ws | MIT | the server only |

`src/night` itself uses no library.

## What a store asks

- **Pictures made with an image generator**: none is known. If the pictures of 14 November come from one, the survey of the store has to say so.
- **Help from an AI**: code, texts and drawing scripts were written together with Claude (the commits say so). The survey asks for that as well.
- **Age**: comic fighting without blood; there is a cigar, dice and casino jokes, and a card that is paid for with health.
- **Other people**: the first version for a store should ship without the shared town. It has no mute, no report and no filter for names yet.
- **Names in the credits**: open.
