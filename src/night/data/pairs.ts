// Two keepers who come together (rules 4, game/keeperplan and game/pair). Words only, and who gets along with whom.
import type { EnemyKind } from "./content";

export type Pair = { id: string; who: [EnemyKind, EnemyKind]; name: string; line: string; /** said when the first one falls and the other goes on alone, by who is left */ alone: [string, string] };
export const PAIRS: Pair[] = [
  { id: "crowns", who: ["ratking", "pigeonqueen"], name: "Two Crowns", line: "A king, a duchess and one chair. They have been arguing since the stairs.", alone: ["The chair is his now. He would rather have her back.", "She takes his crown. It does not suit her. Nobody says so."] },
  { id: "overtime", who: ["dogcatcher", "silverback"], name: "Overtime", line: "Animal Control and Riot Squad. Nobody told them the shift is over.", alone: ["He signs out for two. Then he picks up the shield.", "He salutes. Then he picks up the net."] },
  { id: "lightsout", who: ["madamenine", "mothmother"], name: "Lights Out", line: "One eats the lamp. The other one waits in what is left.", alone: ["It is dark now. She likes it dark.", "Nobody left to share the light with. She has all of it."] },
  { id: "teeth", who: ["gatorking", "scrapjaw"], name: "All Teeth", line: "One chews. The other one is made of what he chewed.", alone: ["He swallows. Something in him goes on ticking.", "He finds room for one more jaw."] },
  { id: "board", who: ["fatcat", "ratking"], name: "The Board", line: "The Chairman and his biggest shareholder. The motion is you. Carried.", alone: ["All the shares are his. He looks tired and very rich.", "The Rat King is Chairman now. His first act is to scream."] },
  { id: "upstairs", who: ["pigeonqueen", "mothmother"], name: "Upstairs Neighbours", line: "You have heard them walk about for years. Now they come down.", alone: ["The whole roof is hers. She is louder than both of them were.", "She takes the feathers too. For the nest."] },
  { id: "rent", who: ["fatcat", "dogcatcher"], name: "Cat and Dogs", line: "He hired the only man in Lowbell who is paid by the cat.", alone: ["He does it himself now. He has not done anything himself for years.", "Nobody pays him any more. It turns out he does it for fun."] },
];
export const pairOf = (id?: string) => PAIRS.find((p) => p.id === id);
