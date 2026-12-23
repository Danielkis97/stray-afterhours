// The five landmarks as postcards for the Codex: what the city says about each, once a Stray has woken it.
import type { MarkKind } from "../game/landmarks";
import { DISTRICT_NAMES } from "../world/map";

export const SIGHTS: Record<MarkKind, { district: number; tale: string; how: string; sky: [string, string] }> = {
  gong: { district: 0, tale: "Rung once a night to tell the stalls to close. The stalls never closed, so nobody rings it any more.", how: "Dash into it.", sky: ["#3a1c3a", "#c8643a"] },
  deck: { district: 1, tale: "The club above it burned down twice. The floor was still playing when the firemen came, both times.", how: "Step on the lit tile. Eight in a row.", sky: ["#1a1050", "#c83aa0"] },
  oak: { district: 2, tale: "It was here before the park and will be here after it. The crows keep a list of who fed them.", how: "Stand under it for a moment.", sky: ["#1c1a40", "#6a5aa8"] },
  sluice: { district: 3, tale: "The city sealed it after the summer the road became a river. Somebody oils the wheel every Sunday.", how: "Stand at the wheel until it turns.", sky: ["#0c2038", "#2a8a9a"] },
  crane: { district: 4, tale: "Its driver went home in 1998 and left the key in. It has been working the night shift alone since.", how: "Stand at the lever. It picks the target.", sky: ["#2a1a2c", "#c8702a"] },
};
export const sightPlace = (k: MarkKind) => { const s = DISTRICT_NAMES[SIGHTS[k].district].toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()); return s; };
export const BELL_TALE = "They say these five were once the hammers of a bell that strikes thirteen. Nobody has found the tower.";
