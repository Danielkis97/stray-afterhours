// The story of the game, told in the town: six chapters, each told by somebody who lives there once enough strokes of the
// bell are home (docs/LORE.md). Words only. How many have been told is kept in the save (Profile.bell.told); which strokes
// are home follows from the keepers a player has beaten, as everywhere (data/bell). gfx/taleart paints what changes in
// Lowbell with every chapter, game/taletown puts it there, ui/journal has the page.
import type { EnemyKind } from "./content";
import type { FolkId, Line, Step } from "./folk";
import type { Say } from "./quests";

export type Chapter = {
  /** So many of the first eleven strokes have to hang in the bell, or this very one. */
  need: number; stroke?: number;
  title: string; who: FolkId;
  /** Journal and the line under the name of the town, as long as nobody has listened yet. */
  call: string;
  say: Say[];
  /** Said in place of one of the lines (by its index) when the thirteenth stroke is home already. */
  late?: [number, Say];
  /** What the journal remembers. */
  done: string;
  /** What is different in Lowbell since then. */
  change: string;
  /** Where it goes on. */
  next: string;
};
export const CHAPTERS: Chapter[] = [
  { need: 1, title: "One", who: "rascal", call: "Rascal has dropped his duster. Go and see him in the Hall.",
    say: [
      "Did you hear that? I dropped my duster. I have not dropped it in twenty years.",
      "That was a stroke. A real one. Half the town stopped chewing.",
      "There used to be thirteen of them, every night, and nobody had to pay for being awake. It was simply late.",
      "Then the Tollkeepers came. They were very polite. They asked if they could hold one for us, only for a moment.",
      ["", "He looks up at the empty beam, and then at the plinth in front of it."],
      "Thirteen strokes, twelve statues, one plinth with nobody on it. I dust it twice. Do not ask me why, my paw just goes there.",
      "Hang it up properly. And listen on your way out: something down in the Depths has answered.",
    ],
    done: "One stroke is home, and the whole town heard it. Rascal says there used to be thirteen, every night, for free.",
    change: "A string of lamps hangs between the posts at the head of the Hall. One of them burns.",
    next: "Something under the town has answered. Old Rivets opens the left gate for whoever lasts ten waves up top." },
  { need: 4, title: "Four", who: "button", call: "Button is at the fountain, holding up four fingers.",
    say: [
      "Four! I count everything that goes plop, and now I count everything that goes bong.",
      "Do you want to know a secret? It is about a wish. I am not supposed to tell wishes. But it is always the same one, so it does not count.",
      "Somebody throws in a cap. Every night, very late, when I am asleep. In the morning it is one more. I do count in the morning.",
      "It is always the same kind of cap. Bent, with a tooth mark. Do you have one? ... Everybody has one, I know.",
      ["", "She holds four fingers up, then looks for a fifth."],
      "I asked the water what they wish for. It said: that it goes on.",
      "I am hanging up something for the bell! Stars, and buttons in between. I have a lot of buttons.",
    ],
    done: "Four strokes. Somebody throws a bent cap into the fountain every night, and always wishes for the same thing: that it goes on.",
    change: "Button has strung paper stars and buttons across the front of the belfry.",
    next: "The Tower keeps time for all of them, and its gate stands open. Climb it and see who winds the clock." },
  { need: 7, title: "Seven", who: "rook", call: "Rook, the night watch, has his notebook out. He walks along the canal.",
    say: [
      "Night Watch. Stand there a moment, please. In the light. ... Thank you.",
      "I write down whoever goes by. Nineteen years, one line each. It is mostly cats.",
      "But there is one that I have every single night. At the last stroke somebody comes out of the Hall and climbs. Where to, I do not know. There is nothing above the Hall.",
      ["", "He turns a page, and then another one. The same line, every time."],
      "'About so tall. In a hurry. Mud up to the knees. Said good evening and did not wait for an answer.'",
      "Would you turn round? Slowly. ... And say good evening?",
      ["", "You say good evening. He holds the pencil over the page for a long time, and then he closes the book."],
      "No. Nothing. Good night. Get some sleep, will you? You look as if you never did.",
    ],
    done: "Seven strokes. Rook has written down the same visitor every night for nineteen years. He asked you to turn round.",
    change: "On a pillar of the belfry somebody has drawn a line in chalk, just as high as you are.",
    next: "The Landlord keeps the books on all the others. He sits up top, at the very end of the night." },
  { need: 11, title: "Eleven", who: "quill", call: "Quill, the poet on the beach, wants to show you a page.",
    say: [
      "They found the Landlord's ledger, and somebody left it near me. I read things that are near me.",
      "Eleven keepers, and ten of them paid him rent for a stroke that was not theirs. The eleventh is himself. He was very thorough. He underlined.",
      "Then there is a twelfth line: 'P. winds it. Does not pay. Offers tea.' And a thirteenth, and that one is not in his hand.",
      ["", "He turns the book round. 'Kept by me. So that nobody can sell it. Paid in full, every night.' No name."],
      "I know handwriting. It is all I know. Would you write something for me? Anything. 'Good evening', for example.",
      ["", "You write it. He lays the two pages next to each other, and takes his glasses off, and puts them back on."],
      "The same teacher, perhaps. It happens. It is a small town.",
      "Go up the Tower, right to the top. And if somebody opens to you... be kind to them. I would like to know how it ends.",
    ],
    done: "Eleven strokes. In the Landlord's ledger somebody has written: 'Kept by me, so that nobody can sell it.' Quill knows handwriting. He was very polite about it.",
    change: "The Landlord's sign is nailed to the belfry, upside down. Somebody has painted over it: NO RENT.",
    next: "The last two strokes are in the Tower, right at the top." },
  { need: 12, stroke: 12, title: "Twelve", who: "rascal", call: "There is a visitor at the bell, and Rascal has made tea.",
    say: [
      "Psst. There is a lady at the bell. She came in on her own foot. It took her four hours, and she apologised for being early.",
      ["", "Perpetua sits on a folding chair under the beam, a cup in her hand, and looks up at the strokes."],
      ["", "'I only wind it,' she says. 'Every night a quarter turn too much, so that there would be some left over for you. You never noticed. You always sign without reading.'"],
      "She says 'you'. I said: who, that one there? And she looked at me as if I had asked who the moon is.",
      ["", "'There is one more,' she says. 'It is up there and it is waiting, and it is very tired. It has your coat on.'"],
      "I have dusted this plinth for twenty years. I think I would like to sit down now.",
    ],
    late: [4, ["", "'And you have been above my chair by now,' she says. 'So you know who has the last one. Let him say it. He has been practising.'"]],
    done: "Perpetua has come down to the bell, on her own foot. She winds the clock, but somebody signs for the key. She says 'you'.",
    change: "Perpetua sits at the foot of the bell with her tea. She says she is only resting.",
    next: "The last stroke waits above her chair, on floor 13 of the Tower." },
  { need: 13, stroke: 13, title: "Thirteen", who: "rascal", call: "Everybody is at the bell. Rascal has a chisel.",
    say: [
      "So. It was you. Every night up the stairs, every night the last stroke in your coat, so that nobody could sell it. And every morning you forgot.",
      "Rook had it in his book. Button had it in the water. Quill had it in ink. We all had a piece, and nobody wanted to say it first.",
      ["", "He has carved something into the thirteenth plinth. The letters are a little crooked. He did it himself."],
      ["", "HERE STANDS WHOEVER WAS AWAKE."],
      "You do not have to climb any more. It rings by itself now. Thirteen, every night, for everybody.",
      "The keepers were here too, by the way. They want their old jobs back. I said, ask at the bell. They will bring gold this time.",
      "And now stand still. I have to do your ears.",
    ],
    done: "Thirteen strokes. It was you, every night. Rascal has carved it into the plinth: HERE STANDS WHOEVER WAS AWAKE.",
    change: "Every lamp burns, there are flowers at the thirteenth plinth, and the town comes by to look.",
    next: "The keepers want their old jobs back. Wind a night up at the bell: they bring gold." },
];

/** What a keeper says when the stroke is gone. Read at the bell, once it is home. */
export const LAST: Partial<Record<EnemyKind, string>> = {
  ratking: "Fine. Take it. It never told me the right time for cheese anyway.",
  dogcatcher: "You will have to sign for that. ... You will not sign for that.",
  fatcat: "I will buy it back. Name a price. Any price. Hello?",
  gatorking: "It was mine! It fell down MY drain! ... It was a bit loud, to be honest.",
  pigeonqueen: "Careful with it. It hums when one sleeps in it. One gets used to that.",
  silverback: "So somebody did come for it. Good. May I sit down now?",
  scrapjaw: "Woof. (The ringing stops. He looks relieved.)",
  mothmother: "Will it still shine, where you hang it? Then leave a window open for me.",
  madamenine: "Eight times I asked nicely, dear. You did not even ask. I like that.",
  broodmother: "It sank so slowly. All my children learned to count with it. To ten.",
  landlord: "You are in breach. All of you. ... Who is going to collect now?",
};

/** What people say once a chapter has been told ("tale3" is true from the third on), added to their own lines. */
export const TOWN: Partial<Record<FolkId, Line[]>> = {
  rascal: [["tale1", "One lamp out of thirteen. I have already worked out how to get up there and dust it."], ["tale3", "Rook asked me how tall the plinth is. Then he asked how tall you are. I said: funny."], ["tale6", "Twenty-six ears now. Yours are the difficult ones."]],
  mumbles: [["tale1", "I tuned to that stroke. All these years I was a quarter tone too low, and nobody said a word."], ["tale6", "Thirteen notes. I finally have the end of that song."]],
  olive: [["tale2", "Button took all the stars from my window for the bell. It is all right. They were for something, it turns out."]],
  button: [["tale3", "There was no cap in the water this morning. I counted twice. Is somebody ill?"], ["tale6", "It was YOUR cap! With the tooth mark! You wished that it goes on, and it DOES."]],
  rook: [["tale3", "I have stopped looking for him. A night watch may look the other way once in nineteen years."], ["tale6", "I crossed out 'unknown'. I wrote your name. It fits exactly. As if I had left room for it."]],
  lulu: [["tale4", "They found a ledger! Eleven names! And a line without one, and I know who it is, and I am NOT telling you."]],
  sable: [["tale4", "Lulu says she knows who number thirteen is. She says that about everything. But this time she whispered."]],
  kettle: [["tale4", "I carried the Landlord's sign down here. It is lighter than it looks. Most of him was."]],
  gravy: [["tale5", "The lady at the bell had three bowls. She says time passes differently when somebody else cooks."]],
  poppet: [["tale5", "I read page six to the snail. She was still there at page sixty. That has never happened before."]],
  tank: [["tale6", "...Good watch."]],
  nacho: [["tale6", "I tried the plinth again. It is taken. ... It suits you better. Do NOT tell anyone I said that."]],
  quill: [["tale6", "I wrote the ending down. It has one word too many, and I am keeping it."]],
  dizzy: [["tale1", "I heard the stroke all the way up at the gate. I thought it was my head."]],
};
/** Once everything is told, some of them walk up to the bell in the course of the night and look at it for a while. */
const look = (at: string, act: Step["act"] = "gaze"): Step[] => [{ at, act, t: [16, 24], when: "tale6", back: act === "gaze" }];
export const VISITS: Partial<Record<FolkId, Step[]>> = { button: look("tile:126,96"), rook: look("tile:131,97"), olive: look("tile:124,97"), kettle: look("tile:133,98"), lulu: look("tile:129,98") };
