import type { EnemyKind } from "./content";

// The story everything hangs on (docs/LORE.md). The old city clock has thirteen strokes. At the last one people sleep,
// and for one hour the animals stand up, talk and own the street: the Wakers. Then the hour was carved up. Thirteen
// Tollkeepers each keep one stroke of the bell, and whoever wants to be awake pays them for it. Beat a keeper and the
// stroke rings again. Words only: a run never reads this file.
export type Toll = { n: number; keeper: EnemyKind | null; took: string };
export const TOLLS: Toll[] = [
  { n: 1, keeper: "ratking", took: "Won it at dice. Uses it to time the cheese." },
  { n: 2, keeper: "dogcatcher", took: "Took it in evidence and never filled in the form." },
  { n: 3, keeper: "fatcat", took: "Bought it, sold it to himself, and kept both halves." },
  { n: 4, keeper: "gatorking", took: "It fell down a drain. He says that makes it his." },
  { n: 5, keeper: "pigeonqueen", took: "Built her nest in it. It hums when she sleeps." },
  { n: 6, keeper: "silverback", took: "Was told to guard it. Nobody ever told him to stop." },
  { n: 7, keeper: "scrapjaw", took: "Swallowed it with a tram. You can hear it when he runs." },
  { n: 8, keeper: "mothmother", took: "It shone. That was enough." },
  { n: 9, keeper: "madamenine", took: "Asked for it nicely at eight funerals. The ninth would be hers." },
  { n: 10, keeper: "broodmother", took: "She did not take it. It sank, and she was already there." },
  { n: 11, keeper: "landlord", took: "Charges the other keepers rent for theirs." },
  { n: 12, keeper: "winder", took: "Behind the chained gate somebody winds it up every night." },
  { n: 13, keeper: null, took: "Nobody has ever said who keeps the last one. They only look at the empty plinth." },
];
const ORDINAL = ["", "first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth", "ninth", "tenth", "eleventh", "twelfth", "thirteenth"];
export const strokeName = (n: number) => `${ORDINAL[n]} stroke`;
export const tollOf = (k: EnemyKind) => TOLLS.find((t) => t.keeper === k) ?? null;
/** The strokes a player has brought back: one for every keeper beaten at least once. */
export const strokesOf = (bosses: readonly string[]) => TOLLS.filter((t) => t.keeper && bosses.includes(t.keeper)).map((t) => t.n);
