// What the water kept. Everything somebody lost in Lowbell comes down here sooner or later, and a few of those things
// are worth picking up: they stay for the dive, change how a fight goes, and some of them know each other.
// Data only; the rules are in game/finds, the pictures in gfx/findart.

export type FindId = "boot" | "eel" | "bell" | "umbrella" | "marsh" | "glasses" | "marbles" | "musicbox" | "wishes" | "mirror" | "ledger" | "globe" | "matches" | "letter" | "bucket" | "coat" | "anchor" | "cog" | "glove" | "verse" | "whistle"
  | "barnacles" | "diver" | "boat" | "goldfish" | "watch" | "cork" | "bottle" | "tooth" | "spool" | "chalk" | "shadow" | "pearl" | "crown" | "tongue" | "ferry";
/** `line` is what the finder says about it, `does` what it does. `deep` ones only surface under a boss hall. */
export type Find = { id: FindId; name: string; line: string; does: string; color: string; deep?: boolean };
const f = (id: FindId, name: string, color: string, line: string, does: string, deep?: boolean): Find => ({ id, name, color, line, does, deep });
export const FINDS: Find[] = [
  f("boot", "Single Wet Boot", "#5ab8e8", "There is never a pair.", "You leave puddles. They slow and sting whoever follows."),
  f("eel", "Eel in a Bottle", "#b8e85a", "It is not angry. It is a battery.", "Every second, a hit jumps on to three more."),
  f("bell", "Cracked Handbell", "#e8b85a", "Half a tone flat. They hate it.", "Every dash ends in a toll that stuns and shoves."),
  f("umbrella", "Umbrella, Two Ribs Left", "#e85a6a", "Keeps off one thing at a time.", "Stops one hit, then shakes itself dry over the room. Opens again after 14 seconds."),
  f("marsh", "Jar of Marsh Light", "#8af0b0", "Do not follow it home.", "Every fourth kill lets a light out. It finds somebody."),
  f("glasses", "Someone Else's Glasses", "#8ad8ff", "Everything is closer than it looks.", "Your shots bend toward them, and everything reaches 12% further."),
  f("marbles", "Bag of Marbles", "#c38aff", "Eleven. There used to be twelve.", "Shots bounce off walls and people. Every sixth hit drops a marble that does the same."),
  f("musicbox", "Music Box", "#ff9ac8", "Two bars, then it weeps.", "Every eighth hit is played loud: a second blow, and a note that looks for another ear."),
  f("wishes", "Handful of Wishes", "#ffd25c", "Somebody wished very hard for these back.", "Caps you pick up are thrown again, one with every hit. You keep the caps."),
  f("mirror", "Mirror Shard", "#d8e8ff", "Seven years, at most.", "Every sixth hit lands once more, from the other side."),
  f("ledger", "Toll Ledger", "#c89a6a", "Every debt is somebody's.", "Whatever a last blow had left over goes to the next in line. Up to three times."),
  f("globe", "Snow Globe", "#e8f8ff", "Lowbell, before.", "A dash shakes it. For three seconds it snows around you: they slow, and take 20% more."),
  f("matches", "Damp Matches", "#ff8a4a", "One in three.", "Every third hit sets them alight. Whoever dies burning goes up."),
  f("letter", "Undelivered Letter", "#ff8a9a", "Dear you, it begins, and then the ink ran.", "In every room the first one you beat falls for you instead, and fights for you."),
  f("bucket", "Bottomless Bucket", "#8ab8d8", "Holds everything, briefly.", "A cleared room heals 4%. Healing you have no room for is thrown at them."),
  f("coat", "Moth-Eaten Coat", "#c8b088", "The moths come with it.", "+2 armor. Hurt you and the moths come out."),
  f("anchor", "Anchor Charm", "#8a9ab8", "Stand still. It helps.", "Standing still, you hit 30% harder and they fly further."),
  f("cog", "Loose Cog", "#d8a04a", "It fits nothing. It turns anyway.", "Every kill winds you up: up to 24% faster skills. Getting hurt lets half of it go."),
  f("glove", "Odd Glove", "#a8d86a", "Left hand. Your other left.", "Every shot has a smaller twin that goes the other way. Every seventh hit slaps somebody behind you."),
  f("verse", "Message in a Bottle", "#7ad8c8", "It is for someone. Not for you. Keep reading.", "A new line in every room, and for that room it is true."),
  f("whistle", "Lifeguard's Whistle", "#ff6a5a", "No running at the edge.", "Whoever comes in stands still for a second, and is hit 15% harder while the whistle rings."),
  f("barnacles", "Barnacles", "#b8c8a8", "They have decided on you.", "A room without a scratch grows one: +1 armor, up to six. A hit knocks one off, and it bursts."),
  f("diver", "Wind-Up Diver", "#e8a84a", "Knee-deep in anything.", "Walks beside you, fetches what lies about and hits what does not."),
  f("boat", "Paper Boat", "#f0ece0", "Folded from a court summons.", "Goes round you. Takes six shots before it sinks, then somebody folds a new one."),
  f("goldfish", "Unclaimed Goldfish", "#ff9a3a", "It remembers you for three seconds.", "Swims beside you and spits at whoever you hit last."),
  f("watch", "Stopped Watch", "#b8c0d8", "Right twice a day. This is one of them.", "Hurt you and everybody else stops for a moment. Once in 14 seconds."),
  f("cork", "Cork Vest", "#d8a878", "You float. The others have not thought of that.", "Floods, tides, vents, drains and clock hands cannot hurt you. A hit that does pops them all away."),
  f("bottle", "Hot-Water Bottle", "#ff7a5a", "Somebody filled it recently.", "It heats up while you stand. Walk off and it lets go: a ring of steam."),
  f("tooth", "Baby Tooth", "#fff4e0", "From something that has more by now.", "Whoever you hit under a tenth of their health loses the argument."),
  f("spool", "Spool of Red Thread", "#e8404a", "Somebody found their way out with it. Once.", "Ties the two nearest together. What hurts one hurts the other a third as much."),
  f("chalk", "Stub of Chalk", "#e8e4f8", "Still draws a circle. Still means it.", "Every nine seconds a circle where you stand. Their shots stop at the line; inside it you hit 20% harder."),
  // Only the undertow has these.
  f("shadow", "Somebody's Shadow", "#8a6ad8", "It got here before you.", "Walks where you walked, a second later, and cuts whatever it crosses.", true),
  f("pearl", "Black Pearl", "#6a5a9a", "The water wants it back.", "+35% damage. Every hit you take takes a quarter more.", true),
  f("crown", "Drowned Crown", "#e8c04a", "Heavy. Damp. Yours.", "+1 projectile and 10% more reach. The big ones hesitate when they see it.", true),
  f("tongue", "The Bell's Tongue", "#d8904a", "Somewhere a bell has gone very quiet.", "Every thirteenth kill strikes the hour: the whole room hears it.", true),
  f("ferry", "Ferryman's Coin", "#a8c8b8", "Under the tongue. Do not swallow.", "Once on every floor you do not drown. The water keeps another of your finds instead.", true),
];
export const FIND = Object.fromEntries(FINDS.map((q) => [q.id, q])) as Record<FindId, Find>;

/** Two things that know each other. Nobody says so until you carry both. */
export type Pair = { id: string; of: [FindId, FindId]; name: string; does: string };
export const PAIRS: Pair[] = [
  { id: "livewater", of: ["boot", "eel"], name: "Live Water", does: "The eel likes your puddles. Every time it lets go, everyone standing in one is hit." },
  { id: "fogbank", of: ["globe", "matches"], name: "Fog Bank", does: "Set fire to someone in the snow and they go up in steam, at once, with everyone beside them." },
  { id: "pinball", of: ["wishes", "marbles"], name: "Pinball", does: "Thrown wishes bounce four times, and hit harder every time." },
  { id: "carillon", of: ["musicbox", "bell"], name: "Carillon", does: "Every loud note rings the handbell too." },
  { id: "indoors", of: ["umbrella", "coat"], name: "Opened Indoors", does: "The umbrella was full of moths. It opens again five seconds sooner." },
  { id: "navy", of: ["boat", "diver"], name: "The Navy", does: "The diver has gone aboard. The boat rams, sails wider and does not sink." },
  { id: "overwound", of: ["watch", "cog"], name: "Overwound", does: "While they stand still your skills run at double speed, and the cog keeps what it has." },
  { id: "fourhands", of: ["mirror", "glove"], name: "Four Hands", does: "Your reflection wears the other glove: it hits two of them." },
  { id: "twopairs", of: ["shadow", "boot"], name: "Two Pairs", does: "So that is who has the other boot. Your shadow leaves puddles as well." },
  { id: "kisstell", of: ["whistle", "letter"], name: "Holiday Romance", does: "Three of them fall for you in every room, not one." },
  { id: "slowboil", of: ["anchor", "bottle"], name: "Slow Boil", does: "You need not walk off. Standing still, the bottle lets go by itself, every second and a half." },
  { id: "wrongbowl", of: ["goldfish", "eel"], name: "The Wrong Bowl", does: "Somebody put them in one bowl. The goldfish now spits lightning." },
  { id: "tidepool", of: ["bucket", "barnacles"], name: "Tide Pool", does: "Three more barnacles have room, and every one you have adds to what the bucket throws." },
  { id: "joint", of: ["spool", "ledger"], name: "Joint Account", does: "The thread takes five, and debts are paid by everyone on it." },
  { id: "nightread", of: ["marsh", "glasses"], name: "Night Reading", does: "Every second kill lets a light out, and it sees twice as well." },
];

/** Something to do with one hand: used with the key for it, wound up again by clearing rooms. */
export type GadgetId = "pump" | "flare" | "door" | "crab" | "conductor" | "yesterday" | "form" | "net";
export type Gadget = { id: GadgetId; name: string; line: string; does: string; color: string; rooms: number };
const g = (id: GadgetId, name: string, rooms: number, color: string, line: string, does: string): Gadget => ({ id, name, rooms, color, line, does });
export const GADGETS: Gadget[] = [
  g("pump", "Hand Pump", 2, "#4ab8e8", "Forty strokes to the bucket. Or one, if you mean it.", "A wall of water in every direction. It hurts, throws them back and leaves puddles."),
  g("flare", "Distress Flare", 3, "#ff6a4a", "Nobody came last time. This time you aim.", "Seven burning stars come down where most of them stand."),
  g("door", "Folding Door", 1, "#c89a5a", "Opens on the other side of the room. Always has.", "Step through to the far side. It slams behind you, on whoever followed."),
  g("crab", "Wind-Up Crab", 2, "#ff8a5a", "Walks sideways. Regrets nothing.", "Everybody chases it for five seconds. Then the spring goes."),
  g("conductor", "Conductor's Whistle", 4, "#8ac8ff", "One long, two short. Stand clear of the doors.", "A train comes through the room, along the line you are looking down."),
  g("yesterday", "Jar of Yesterday", 3, "#7af0c8", "The water remembers. Drink.", "Gives back what they took from you in the last eight seconds, and half as much again to them."),
  g("form", "Form 27-B, in Triplicate", 3, "#e8d8a8", "For things you would rather had been other things.", "Things on offer in front of you are exchanged. In a fight, the four weakest become caps."),
  g("net", "Luggage Net", 2, "#a8d87a", "Holds one trunk, two hat boxes or a crowd.", "Pulls everyone nearby into one heap and holds them there for three seconds."),
];
export const GADGET = Object.fromEntries(GADGETS.map((q) => [q.id, q])) as Record<GadgetId, Gadget>;

/** Tins without labels. Which band means what is dealt anew for every dive; once you have eaten one you know that band. */
export type TinId = "peaches" | "courage" | "sardines" | "soup" | "peppers" | "pudding" | "expired" | "polish";
export type Tin = { id: TinId; name: string; does: string; good: boolean };
export const TINS: Tin[] = [
  { id: "peaches", name: "Peaches", does: "A third of your health", good: true },
  { id: "courage", name: "Condensed Courage", does: "+8% damage for this dive", good: true },
  { id: "sardines", name: "Slippery Sardines", does: "+6% speed for this dive", good: true },
  { id: "soup", name: "Alphabet Soup", does: "A reroll, and your gadget is ready", good: true },
  { id: "peppers", name: "Ghost Peppers", does: "Your hits burn for the next room", good: true },
  { id: "polish", name: "Brass Polish", does: "+12 max health", good: true },
  { id: "pudding", name: "Blackout Pudding", does: "An eighth of your health goes dark", good: false },
  { id: "expired", name: "Very Expired", does: "You are sick. There were caps in it, though", good: false },
];
export const TIN = Object.fromEntries(TINS.map((q) => [q.id, q])) as Record<TinId, Tin>;
export const BANDS: [string, string][] = [["RED", "#e8505a"], ["BLUE", "#5a8ae8"], ["GREEN", "#6ac85a"], ["YELLOW", "#ffd25c"], ["VIOLET", "#a86ae8"], ["WHITE", "#f0ece4"], ["BLACK", "#4a4658"], ["ORANGE", "#ff9a4a"]];

/** The lines of the message in the bottle. Each holds for one room. */
export type Verse = { line: string; does: string };
export const VERSES: Verse[] = [
  { line: "...hit them as if they owed you rent...", does: "+20% damage" }, { line: "...run, they never look up...", does: "+18% speed" }, { line: "...it was a wide night, wider than we thought...", does: "+20% reach" },
  { line: "...we talked fast, there was so little time...", does: "+14% faster skills" }, { line: "...I wore your coat the whole way...", does: "+4 armor" }, { line: "...lucky, lucky, lucky...", does: "+18% critical hits" },
];
