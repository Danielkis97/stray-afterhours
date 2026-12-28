import type { ClassId } from "./content";

// The other Strays are out tonight as well, and they think the street is theirs. What each of them says; how they fight
// is in game/rivals.ts. Words only.
export type RivalWords = { hello: string; grudge: string; beaten: string; hand: string; bag: string; /** he beat the player some night ago (game/grudge) */ again: string };
export const RIVALS: Record<ClassId, RivalWords> = {
  cat: { hello: "This block is mine. So is the next one.", grudge: "You took my bag. I want it back, with interest.", beaten: "Fine. You can have the block.", hand: "Call it a loan.", bag: "That was my lunch.", again: "Last time I walked over you. This time I look down." },
  bear: { hello: "One strike. Then we bow.", grudge: "I have sharpened it since.", beaten: "A clean cut. I felt nothing.", hand: "My blade is yours, once.", bag: "A thief's victory.", again: "You fell well. Show me again." },
  bunny: { hello: "Nobody works this street without paying the Don.", grudge: "You robbed me. Do you know how rare that is?", beaten: "The ducks vote to surrender.", hand: "You are family now. For one evening.", bag: "I will remember this. So will the ducks.", again: "The Don never forgets a customer." },
  devil: { hello: "Got a light? Never mind.", grudge: "I kept a little fire warm for you.", beaten: "Burned out. Happens.", hand: "I owe you one match.", bag: "Choke on it.", again: "You are still smoking from last time." },
  frog: { hello: "Sound check. One, two, you.", grudge: "This is the remix.", beaten: "The crowd goes mild.", hand: "I will bring the bass.", bag: "No encore for you.", again: "You liked the first verse. Here is the second." },
  robot: { hello: "PLEASE LAUGH. THIS IS NOT A REQUEST.", grudge: "MEMORY UPDATED. YOU ARE THE PUNCHLINE.", beaten: "HA. HA. CRITICAL ERROR.", hand: "FRIENDSHIP INSTALLED. TRIAL VERSION.", bag: "THEFT IS NOT FUNNY. CHECKING. SLIGHTLY FUNNY.", again: "SAME JOKE. SAME PUNCHLINE. YOU." },
  dog: { hello: "Drop it. Whatever it is, drop it.", grudge: "I buried your name in the yard.", beaten: "Rolling over. This once.", hand: "Who is a good boy? Both of us.", bag: "That had my ball in it.", again: "I know this smell. It loses." },
  human: { hello: "You did not hear me. Nobody does.", grudge: "You looked behind you. Too late.", beaten: "Saw that one late.", hand: "I will be there. You will not see it.", bag: "Keep it. I know where you sleep.", again: "You did not see it last time either." },
  dragon: { hello: "Small flame. Let me show you a big one.", grudge: "I count every coin. One bag is missing.", beaten: "Put out. Embarrassing.", hand: "I lend you my breath. Not my gold.", bag: "I never forget a bag.", again: "One victory on my pile. I want the pair." },
  zombie: { hello: "I clocked out years ago. Still here.", grudge: "Overtime. Because of you.", beaten: "Back to bed, then.", hand: "I will get up for you. Once.", bag: "Taking from the dead. Classy.", again: "You again. I kept your place warm. Cold, I mean." },
  bull: { hello: "Phone down. Hands up.", grudge: "Round two. No gloves.", beaten: "Good hands. Good hands.", hand: "I stand in your corner tonight.", bag: "Fight me, do not rob me.", again: "Same corner, same count to ten." },
  alien: { hello: "Your gravity is very local.", grudge: "I have adjusted the constant.", beaten: "Down is where I fell. Interesting.", hand: "I will pull for you.", bag: "The bag is heavier than you think.", again: "You fall at a very familiar speed." },
};
/** Kept in the profile: how often each was beaten, and how often it ended with a handshake. */
export type RivalSave = Partial<Record<ClassId, { won: number; hands: number }>>;
export function payRivals(p: { rivals?: RivalSave }, met: { id: ClassId; hand: boolean }[]) {
  const s = (p.rivals ??= {});
  for (const m of met) { const r = (s[m.id] ??= { won: 0, hands: 0 }); r.won++; if (m.hand) r.hands++; }
}
