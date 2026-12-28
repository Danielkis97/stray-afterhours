import type { EnemyKind } from "./content";

// What the street tells about the bosses, and the one thing worth knowing before the next try. Read in the bestiary once
// beaten; the trick also shows on the end screen of the night they won. Every trick is taken from the moves in
// game/bossdefs.ts and ai.ts: change a move, check its line here. Words only, a run never reads this file.
export const TALES: Partial<Record<EnemyKind, { tale: string; trick: string }>> = {
  ratking: { tale: "Won the crown in a dice game and has not taken it off since, not even to sleep.", trick: "He likes to hold the swing a moment longer. Dash when the wheel leaves his paw, not when he winds up." },
  dogcatcher: { tale: "The city stopped paying him years ago. He never came for the money.", trick: "The kennel drops around you, not on you. Stand still in the middle until it has landed." },
  fatcat: { tale: "Owns nine casinos, one for each life. He is on his last casino.", trick: "The golden gun and the limo both follow a marked line. Step sideways, never back." },
  gatorking: { tale: "Somebody flushed him down as a pet. He remembers the address.", trick: "In the air he still follows you for a moment. Wait for the landing mark, then step off it." },
  pigeonqueen: { tale: "Every statue in the city is hers. She has signed them all.", trick: "Her feathers can bend to either side. Do not commit early: wait for the curve, then slip through a gap." },
  silverback: { tale: "Thirty years riot squad. Has never once asked what the riot was about.", trick: "The gas stays on the ground for three seconds after it lands. Fight him on the clean side." },
  madamenine: { tale: "Eight funerals, all well attended. She sent flowers to each.", trick: "She steps out beside you and claws an X through your spot. Leave between the arms, never along them." },
  scrapjaw: { tale: "The junkyard needed a guard, so it built one out of everything that had been thrown away.", trick: "His buzzsaws come back the way they went. Stay out of their line until they have passed twice." },
  mothmother: { tale: "Ate the first street lamp in 1961. The city has been getting darker ever since.", trick: "When her eyes open, six beams strike, then six more in the gaps. Step into a beam that has just gone out." },
  landlord: { tale: "Holds the deed to every door in the city, and to a few that are not on any plan.", trick: "Foreclosure closes twice, a wide ring and then a tight one. The middle stays free both times." },
  broodmother: { tale: "She was here before the pipes. They were laid around her.", trick: "Break her nests quickly: those still standing burst when she calls again. Her breath only pulls from the front." },
  winder: { tale: "Winds the clock every night, a quarter turn more than it needs. She has been meaning to stop.", trick: "When the key turns backwards she goes back to where she was, and to how she was. Stand on that spot first and the spring jams." },
};
/** The same for the borders of a keeper's ring (game/airs). */
export const AIR_TALE: Record<string, string> = {
  fog: "Nobody leaves the fog. Walk into it, and you come out on the other side.",
  cable: "The cable round the ring is live, dash or no dash. Stay near the lamps: when one flares, the keeper stops too.",
  water: "The dashed line shows how far the tide comes. It always goes out again, so give it that much of the street.",
  cordon: "The tape throws you back and takes caps for it. With empty pockets it takes something else.",
};
/** The same for whatever the floor itself does to a Stray. */
export const FLOOR_TRICKS: Record<string, string> = {
  flames: "The fire burns through armor and dash alike. Fight in the middle and let the boss have the edge.",
  flood: "The channel is marked before the water comes. Step out of it, or dash right through the wave.",
  train: "The rails are marked before the last train comes. Get off them, or dash right through it.",
  vent: "A vent glows and hisses for a second before it blows. Be gone by then, and leave somebody else on the plate.",
  plug: "The pull is strongest in the middle. Walk out early, or dash: no whirl holds a dash.",
  longhand: "The long hand waits, then takes the next hour in one go. Stand behind it, or dash through.",
  tide: "High water leaves five stones dry, and arrows show them before it comes. No stone near? Dash, and dash again.",
  hand: "The hand goes round once in a stroke and shows where it is going. Walk with it near the middle, or dash through.",
  pendulum: "It always swings the same way. Cross behind it, never in front.",
  gears: "Two gears, one track, always across from each other. The middle of the dial is free.",
  footprints: "They walk exactly the way you walked. Leave yourself a way you will not need again.",
  hours: "Every hour lights up before it strikes. The next three are always one step further round.",
  watch: "The eye follows whoever is nearest to the middle. Spend one stroke walking circles in there, then work the locks.",
};
