// The Lost Ones: street animals that Animal Control locked up. Free one and it tags along for the night; every night
// together builds a bond, and a stray that trusts you may be taken along from the start. Rules: game/pals.
export type PalId = "biscuit" | "duchess" | "pip" | "thimble" | "shelly" | "gran" | "fingers" | "echo";
export type PalDef = {
  id: PalId; name: string; kind: string; color: string;
  does: string; // one line: what it does by itself
  ranks: [string, string]; // what the second and the third rank add
  hello: string; // said when the cage opens
  tale: [string, string, string]; // one page for each step of trust
};
export const PALS: Record<PalId, PalDef> = {
  biscuit: { id: "biscuit", name: "Biscuit", kind: "Retired bulldog", color: "#ffb45a", does: "Bowls straight through the crowd at the strongest enemy near you.",
    ranks: ["Charges more often and hits harder.", "Everything he runs over stays down longer."], hello: "He has been waiting for this door for three winters.",
    tale: ["He guarded a bakery for nine years. When it closed, nobody told him. He kept guarding it.", "The Dogcatcher needed four men and a ham. Biscuit still talks about the ham.", "He sleeps across the Shelter's door now. It never closes. He guards it anyway."] },
  duchess: { id: "duchess", name: "Duchess", kind: "Persian, allegedly", color: "#ffc8e0", does: "Hisses when it gets crowded: everything around you backs off and slows down.",
    ranks: ["Hisses further.", "Hisses more often, and it stings."], hello: "She was not caught. She was resting in there.",
    tale: ["Her papers say Persia. Her accent says the laundromat on Neon Row.", "The tiara is real. The jeweller has asked about it twice.", "At four in the morning, when nobody looks, she washes the ears of the smallest ones."] },
  pip: { id: "pip", name: "Pip", kind: "Postbird", color: "#8fd0ff", does: "Flies the round and brings you every gem and coin lying near you.",
    ranks: ["The round gets longer.", "Now and then a parcel arrives. It ticks."], hello: "He has eleven letters for you. None of them are yours.",
    tale: ["He was fired for reading the letters. He was rehired for answering them.", "One letter in his bag has no address, only a drawing of a house. He tries a new door every night.", "Last week a door opened. He will not say who it was. The bag is lighter."] },
  thimble: { id: "thimble", name: "Thimble", kind: "Hedgehog", color: "#e8b878", does: "Rolls up and bounces from enemy to enemy.",
    ranks: ["Two more bounces.", "Two more again, and he rolls faster."], hello: "He bit the lock from the inside. He was nearly through.",
    tale: ["The helmet is his grandmother's thimble. She was a seamstress, or possibly a pirate.", "He counts his bounces out loud. He can count to nine.", "He asked you what comes after nine. You both stayed up late that night."] },
  shelly: { id: "shelly", name: "Shelly", kind: "Tortoise, 112", color: "#7affc8", does: "Holds her shell in front of you and takes a whole hit. Then she needs a while.",
    ranks: ["Ready again sooner.", "What the shell stops is thrown back at them."], hello: "She walked into the cage. She thought it was a bus.",
    tale: ["She found the traffic cone on a Tuesday in 1987. The hole it stood next to is still there.", "She remembers the city when it was one street and a well. She says the well was nicer.", "She says she will remember you too. She has room for it."] },
  gran: { id: "gran", name: "Gran", kind: "Opossum, eleven grandchildren", color: "#ff8ab8", does: "Brings you soup when you look thin. Once a night, when you fall, she plays dead with you and you both get up.",
    ranks: ["The soup comes more often.", "You get up with far more strength."], hello: "\"You are thin,\" she says, before the door is open.",
    tale: ["Eleven grandchildren, and they all hold on. The scarf hides the bald spots.", "She has died, by her own count, four hundred and six times. She recommends it.", "She started knitting something in your size. She will not say what it is."] },
  fingers: { id: "fingers", name: "Fingers", kind: "Raccoon, self-employed", color: "#5af0d0", does: "Digs in the rubbish while you fight: caps, gems and sometimes something better.",
    ranks: ["Every fifth find is a key.", "Every fifth find is a chest."], hello: "He hands you your own wallet back. \"Trust,\" he says.",
    tale: ["He does not steal. He relocates.", "The beanie belonged to a night watchman who pretended to be asleep. Every winter Fingers leaves him a fish.", "He put something into the Shelter's cash box today. He asked you not to make a thing of it."] },
  echo: { id: "echo", name: "Echo", kind: "Bat, sound engineer", color: "#c39bff", does: "Screams: enemies around you freeze for a moment and shots drop out of the air.",
    ranks: ["Screams further.", "Screams more often."], hello: "She says something. You feel it in your teeth.",
    tale: ["She wears the headphones against the noise. The noise is mostly her.", "She has recorded every night since the Bell rang thirteen. She plays them backwards. She will not say why.", "She gave you one of the tapes. It is an hour of the Shelter sleeping."] },
};
export const PAL_IDS = Object.keys(PALS) as PalId[];

// ---------------------------------------------------------------- the bond
/** One night together is one step. A page of the tale opens at each of these; from the second on it comes along from the start. */
export const BOND_STEPS = [1, 3, 6] as const;
export const bondLevel = (nights: number) => BOND_STEPS.filter((s) => nights >= s).length;
export type PalSave = { bond: Partial<Record<PalId, number>>; pick?: PalId | null };
type HasPals = { pals?: PalSave };
export const palsOf = (p: HasPals): PalSave => (p.pals ??= { bond: {} });
/** Who sets out with you tonight, if anybody. */
export function palPick(p: HasPals): PalId | null { const s = palsOf(p), id = s.pick; return id && PALS[id] && bondLevel(s.bond[id] ?? 0) >= 2 ? id : null; }
export function pickPal(p: HasPals, id: PalId | null) { const s = palsOf(p); if (id && bondLevel(s.bond[id] ?? 0) < 2) return false; s.pick = id; return true; }
/** After the night: everybody who was there trusts you a little more. */
export function payBond(p: HasPals, crew: PalId[]) {
  const s = palsOf(p);
  return crew.map((id) => { const was = s.bond[id] ?? 0; s.bond[id] = was + 1; return { id, nights: was + 1, isNew: was === 0, up: bondLevel(was + 1) > bondLevel(was) }; });
}
