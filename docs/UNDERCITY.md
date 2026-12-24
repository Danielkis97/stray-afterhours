# The Undercity (world between runs)

The Undercity is the persistent town players walk through between expeditions. It replaces the single-room lobby from M2. Reference point for scope (not for content or assets): a browser hub town that links every mode, like Cambria's hub. Nothing is copied from it.

## Slice 1 (done)
- One 120 x 88 tile town (`world/hub.ts`) in five quarters:
  - **Hall of Strays**: twelve statues. Walk up to one to play as that species; locked ones are dark silhouettes and show their unlock goal.
  - **Night Plaza**: the Night Shift portal and a fountain.
  - **Lantern Market**: the merchant (five date-seeded items a day) and the bank (your locker).
  - **Workshop Row**: contract board (three daily contracts), barber mirror (avatar editor), workshop (soon).
  - **The Canal**: sealed gates to future modes.
- 26 wandering townsfolk, tagged as NPCs. They are scenery, never presented as players.
- A quarter minimap with stations.
- All town services are local and untrusted until M8 (server-side economy).

## Slice 2 (next)
- Named NPCs with short dialogue and a face portrait: the Merchant, the Fixer (contracts), the Barber, the Gatekeeper (modes), a Hall curator who tells each species' story.
- Townsfolk barks: short speech bubbles when you walk past.
- Ambient life: rain over the canal, steam vents, neon flicker, stray cats on ledges, a day/night tint tied to the real clock.
- Fast travel: the minimap is clickable to walk to a quarter.
- Mobile controls in town (touch stick plus an interact button).

## Slice 3 and later
- Workshop crafting (M6 materials and upgrades).
- Side activities must be our own ideas. Nothing that copies another game's modes. (Fishing was ruled out on 2026-10-23; since 2026-12-24 the owner wants it, at the harbour on the beach.)
- The Depths: a second expedition mode behind its gate.
- Rooftop Arena: PvP or score duels.
- Shared presence (built 31.10., runs locally, needs hosting): see below.
- Guild halls and a player trading post (M8, after legal review of anything with value).

## Shared Undercity (31.10.)
Everyone who walks into town joins a shared instance of up to 40 players; a full one opens the next. You see the others walk around with their own avatar and a white name tag (townsfolk keep the grey dot), can chat (Enter) and use six emotes. Leaving for a Night Shift takes you out of town for everyone else; coming back rejoins.

- Server: `server/undercity.mjs` (Node, `ws`), `npm run undercity`. Env: `PORT` (3141), `ORIGINS` (allowed page origins, comma-separated), `CAP` (players per instance).
- Client: `src/night/net/presence.ts`; the hub draws the others. The address comes from `VITE_UNDERCITY_URL` at build time; dev builds use `ws://127.0.0.1:3141` or `?undercity=ws://...`. Without an address (the private playtest today) the town stays local.
- The server trusts nothing: names and chat are cleaned and capped, chat and emotes are rate limited, emotes come from a fixed list, too-fast moves are pulled back; clients clean every look before drawing it.
- Not yet: hosting (Vercel cannot hold WebSockets; a small Node host such as Fly.io, Railway or a VPS), accounts (names are free text today), chat moderation and reporting, and server-side economy (M8).
