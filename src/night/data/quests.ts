// Stories of Lowbell: nine people of the town who want something, step by step, and what is different afterwards. Words and
// places only; game/quests.ts plays them, ui/journal.ts keeps the book, gfx/questart.ts draws what they leave behind.
// Everybody speaks the way they speak in data/folk.ts. Places are tiles of the town's map. A choice stays for good and is
// kept as a flag in the save ("q:boat-wall"), so that the people can still talk about it later (AFTER, at the end).
import type { FolkId, Line, Step as Round } from "./folk";

export type QuestId = "monday" | "lamp" | "boat" | "suitcase" | "page" | "soup" | "door" | "verse" | "lantern";
/** Who says it, and what. A bare string: whoever the talk is with. "" tells what one sees. */
export type Say = string | [FolkId | "", string];
export type Choice = { id: string; label: string; say: Say[] };
export type Talk = { who: FolkId; say: Say[]; choice?: Choice[]; ok?: string };
/** Something to be found out there. `riddle`: the journal gives only this, the map only a wide circle. `still`: seconds one
 *  has to stand still near it. `by`: it is wherever this person is. */
export type Find = { id: string; x: number; y: number; art: string; name: string; use: string; got: string; riddle?: string; still?: number; by?: FolkId };
type Base = {
  id: string;
  /** Journal and HUD: what to do next, in one sentence. */
  line: string;
  /** What the journal remembers of it afterwards. */
  done: string;
  /** Only on the way that was chosen earlier: the id of the choice. */
  only?: string;
};
export type Step = Base & (
  | { kind: "talk"; talk: Talk }
  | { kind: "ask"; asks: Talk[] }
  | { kind: "find"; finds: Find[]; need: number }
  | { kind: "night"; item: NightItem }
  | { kind: "rat" }
  | { kind: "below"; room: number }
  | { kind: "clock"; floor: number }
  | { kind: "follow"; from: [number, number]; to: [number, number]; stops: [number, number, string][] }
  | { kind: "lead"; from: [number, number]; to: [number, number]; arrive: string }
  | { kind: "work"; x: number; y: number; art: string; name: string; use: string[]; says: string[]; cue: "thud" | "splash" | "brew" | "click" | "boom" | "thump" | "sk_grind" | "whoosh" }
);
/** Something that lies up in the city for as long as somebody down here needs it. The bit travels with the night (game/missions). */
export type NightItem = { bit: number; art: string; name: string; district: number; got: string };
export type Quest = {
  id: QuestId; who: FolkId; title: string; color: string; offer: Say[]; yes: string; steps: Step[];
  /** The end in two sentences, for the journal; by choice where there was one. */
  end: string | Record<string, string>; caps: number; gift: string;
  /** Only offered once this place is open: a step of it leads there. */
  needs?: "depths" | "tower";
};

export const QUESTS: Quest[] = [
  // ------------------------------------------------------------------------------------------ Fennel and the dog
  { id: "monday", who: "fennel", title: "One Hand Wide", color: "#e8c8a0", caps: 80, gift: "Someone who lies where he belongs", yes: "I will look for him.",
    offer: [
      "You get around. I see it by the mud. Four kinds of mud, last night alone.",
      "Mine is called Monday. Three years ago I locked the gate for one night, because of the wind. He was on the other side of it.",
      "Since then I leave it open by a hand. He never came when called, so I do not call. But somebody could look.",
    ],
    steps: [
      { id: "signs", kind: "find", need: 3, line: "Look for three signs of Monday out in the regions.", done: "A folded towel, an empty bowl, a warm bed of leaves: somebody is out there, and he has manners.", finds: [
        { id: "towel", x: 136, y: 37, art: "towel", name: "A chewed towel", use: "Look at it", riddle: "He steals towels. Always the good ones.", got: "Bathhouse linen, number seven. Chewed along one side, folded along the other. Somebody was brought up well." },
        { id: "hole", x: 26, y: 211, art: "hole", name: "A hole", use: "Look into it", riddle: "He digs where the ground is soft and somebody has just planted something.", got: "Knee-deep. Next to it a second one, just in case. No bone in either. The digging was the point." },
        { id: "bowl", x: 125, y: 210, art: "bowl", name: "An empty bowl", use: "Look at it", riddle: "He has never once left food in a bowl. Not in anybody's.", got: "Captain Marmalade puts out soup for nobody in particular. Nobody in particular has licked the pattern off the bowl." },
        { id: "leaves", x: 28, y: 146, art: "leaves", name: "A bed of leaves", use: "Feel it", riddle: "He sleeps where somebody else has made a fire.", got: "Still warm. Round, like a dog. Whoever lay here had his nose towards the path, so as to see who comes." },
      ] },
      { id: "tell", kind: "talk", line: "Tell Fennel what you found.", done: "Fennel says he is not lost. He is out. Somebody pushes at her gate at night.", talk: { who: "fennel", say: [
        "Folded on one side. ... That is him. He folds before he chews.",
        "And warm, you say. Then he is not lost. He is out. That is something else. That is worse, and better.",
        "When I have gone home, somebody pushes at the gate. In the morning the bowls stand differently. I thought it was the wind. The wind does not lick bowls.",
        "Do not call him. Do not ride at him, he cannot bear wheels. Just be there, and go where he goes.",
      ] } },
      { id: "follow", kind: "follow", line: "Wait at the Shelter gate and follow Monday, on foot. He cannot bear wheels.", done: "He looked at the gap in the gate, measured it and did not go in. Then he led you all the way to the cemetery.", from: [133, 143.2], to: [222.5, 43.8], stops: [
        [133, 143.2, "He looks at the gap in the gate. One hand wide. He measures it with his nose. He does not go in."],
        [153, 128, "He checks every lamp on the way. Somebody has to."],
        [190, 90, "He waits for you. He has all night, and he would like you to know that."],
        [222.5, 43.8, "He lies down on the newest grave. Under the grass something stops being restless."],
      ] },
      { id: "digby", kind: "talk", line: "Digby seems to know the dog. Ask him, and decide what Fennel should hear.", done: "Digby calls him his colleague. Monday lies down on whoever cannot rest, and then it is quiet.", talk: { who: "digby", say: [
        "Ah. You have met my colleague.",
        "Came three years ago, with a lead and nobody at the other end of it. After three they get restless down there. He goes and lies on whoever it is. Then it is quiet. I read them the weather. He is better.",
        "Every night he goes to town, looks at a gate and comes back. I never asked. One does not, with staff.",
        "So there is somebody behind that gate. ... You know her, I know him. What do we tell her?",
      ], choice: [
        { id: "home", label: "Tell her to open the gate all the way.", say: ["Then I learn to read the weather with more feeling.", "Go on, boy. Home. That is an order. You never took those from me, either."] },
        { id: "stay", label: "Tell her that he has a job.", say: ["Nights, no pay, and a stone of his own. Tell her that visiting hours are always.", "And that the bench by the angel is dry. Mostly."] },
      ] } },
      { id: "end", kind: "talk", line: "Go and tell Fennel.", done: "Fennel knows.", only: "home", talk: { who: "fennel", say: [
        "All the way. ... It was never the hand, was it? He wanted it open because I opened it. Not because I had forgotten to shut it.",
        ["", "She pushes the gate. It takes her a while. It is not a heavy gate."],
        "TWICE. He has been through the washing twice already. I have to do all of it again. I have never been so cross in my life.",
        ["", "She is not cross."],
      ] } },
      { id: "end2", kind: "talk", line: "Go and tell Fennel.", done: "Fennel knows.", only: "stay", talk: { who: "fennel", say: [
        "A job. MONDAY? He could not stay awake through a bath.",
        "On the restless ones, you say. He always did that. When I could not sleep he lay on my feet until I could not feel them.",
        "Then he gets Thursday. The blanket. It is cold, on the job. And I will take it to him on Sunday. No. I will take it to him tonight.",
      ] } },
    ],
    end: { home: "The gate stands wide open. Monday sleeps in the red kennel and goes through the washing whenever it is clean.", stay: "Monday has a job, a stone and a blanket called Thursday. Fennel visits him, and leaves the gate open by a hand. Out of habit." } },

  // ------------------------------------------------------------------------------------------ Tallow and the moth
  { id: "lamp", who: "tallow", title: "The One That Blinks Back", color: "#ffb45a", caps: 60, gift: "Keepsake: a small moth", yes: "I will look into it.",
    offer: [
      "Forty lamps are on my round. There is a forty-first. It is not on the list. I light it anyway, because it blinks.",
      "Good evening, I say. And it blinks. Since Sunday it does not. I light it, I turn round, it is dark.",
      "Old row, right at the back. You have the younger knees. Look into it for me. I only ever look up.",
    ],
    steps: [
      { id: "look", kind: "find", need: 1, line: "Look into the forty-first lamp, at the back of the cemetery.", done: "In the lamp sat a very small moth with a very full belly.", finds: [
        { id: "lamp", x: 236, y: 34.6, art: "", name: "The forty-first lamp", use: "Look inside", got: "Where the flame should be sits a very small moth with a very full belly. She looks up. She opens her wings, and closes them. It looks exactly like blinking." },
      ] },
      { id: "moth", kind: "talk", line: "Tell Tallow who has been answering him.", done: "For years Tallow has said good evening to a moth. She always answered. She cannot help eating flames.", talk: { who: "tallow", say: [
        "A moth. ... So for all these years I have been saying good evening to a moth.",
        "And she answered. Every time. There are people who do not manage that.",
        "The Lamp Eater's youngest, I should think. Then she cannot help it. For her that is not a light in there. That is supper.",
        "We need a light that nobody can eat. Up top they have it in tubes. Cold, pink and much too loud. Bring me the end of one.",
      ] } },
      { id: "tube", kind: "night", line: "Up top: find the end of a neon tube on Neon Row.", done: "It hums, it is pink and it does not taste of anything.", item: { bit: 0, art: "tube", name: "The end of a neon tube", district: 1, got: "COLD LIGHT · TALLOW WAITS FOR THIS" } },
      { id: "choice", kind: "talk", line: "Take the cold light to Tallow.", done: "Tallow left it to you.", talk: { who: "tallow", say: [
        "It hums. Does it have to hum? ... My father would climb out of number six.",
        "Here is the thing. I can put it in. Then she stays, and the old row has one lamp that is pink.",
        "Or somebody takes her to a light so big that one small moth does not make a dent in it. There is only one of those. I tip my hat to it.",
      ], choice: [
        { id: "stay", label: "Put it in. One pink lamp.", say: ["One pink lamp. On MY round. ... You put it in. I will look somewhere else. Up, probably."] },
        { id: "sea", label: "I will take her to the lighthouse.", say: ["Carry the tube, then she comes along. Not too fast. She is small, and she stops at every lamp on the way.", "I would know nothing about that."] },
      ] } },
      { id: "fit", kind: "work", only: "stay", line: "Put the cold light into the forty-first lamp.", done: "The lamp burns pink. The moth moved over by itself.", x: 236, y: 34.6, art: "", name: "The forty-first lamp", use: ["Take off the glass", "Put in the tube", "Close it"], says: [
        "The glass comes off. The moth moves over a little.", "The tube goes in. It hums. The moth hums back.", "The lamp burns pink. She looks at it, she looks at you, and she opens her wings. And closes them."], cue: "click" },
      { id: "lead", kind: "lead", only: "sea", line: "Lead the moth to the lighthouse. She cannot keep up with a fast board.", done: "She flew up past two hundred and twelve steps and did not use one of them.", from: [236, 34.6], to: [172, 232.5], arrive: "She goes up past you, past the door, past two hundred and twelve steps, and does not use one of them. High up in the light something very small blinks." },
      { id: "end", kind: "talk", only: "stay", line: "Say good evening to Tallow.", done: "He says good evening, and it blinks.", talk: { who: "tallow", say: [
        "Pink. ... I said good evening. She blinked. I said it once more, to be sure.",
        "I have put her on the list. Forty-one. In ink.",
        "One of her sisters seems to think that you are a lamp. Do not take it personally. Or do. I would.",
      ] } },
      { id: "end2", kind: "talk", only: "sea", line: "Tell Tallow that she has arrived.", done: "He says good evening to the lighthouse now. It takes a while at that distance.", talk: { who: "tallow", say: [
        "I stood at the wall last night and looked down to the sea. The big light went round. In the middle of it was a gap, about the size of a button.",
        "I said good evening. It takes a while, at that distance. But she answered.",
        "Forty-one has an ordinary flame now. I do not talk to it yet. One does not rush that. ... You have one of her sisters on your collar, by the way.",
      ] } },
    ],
    end: { stay: "The forty-first lamp burns pink, and it is on the list now. Somebody small lives in it and answers.", sea: "The moth lives in the biggest light there is. Tallow says good evening down to the sea, and waits." } },

  // ------------------------------------------------------------------------------------------ Odessa and the boat
  { id: "boat", who: "odessa", title: "Forty Feet", color: "#e8a060", caps: 100, gift: "Skateboard: Forty Feet", yes: "Three dead boards. Fine.",
    offer: [
      "Forty feet, oak, seaworthy. The way out is twelve feet wide. I have had that conversation. I have had it with the wall.",
      "Nana Grind did the sums. Thirty-six wheels, and she rolls. That is nine boards. I have six, from people who grew up.",
      "So: three. Not good ones. Dead ones. The world is full of boards that somebody left out in the rain because it had stopped being fun. Bring them here. It is about to be fun.",
    ],
    steps: [
      { id: "boards", kind: "find", need: 3, line: "Find three dead skateboards out in the world.", done: "Three boards that nobody missed. All the wheels turn. One of them turns when it wants to.", finds: [
        { id: "tower", x: 245.4, y: 96.4, art: "board", name: "A dead board", use: "Take it along", riddle: "One lies in the Heights, where the water is kept. Somebody jumped off something.", got: "The name has worn off. Somebody jumped off the tower. The board waited." },
        { id: "wreck", x: 90.5, y: 216.4, art: "board", name: "A drowned board", use: "Take it along", riddle: "One was washed up on the beach, beside something larger that was washed up, too.", got: "Swollen, salty, and both axles turn. The sea has had its fun with it and has given it back." },
        { id: "stones", x: 53, y: 157.6, art: "board", name: "A mossy board", use: "Take it along", riddle: "One leans where the old stones stand in the woods.", got: "It leans there as if it were only resting. It has moss on its nose. The moss is coming along." },
        { id: "snow", x: 25, y: 48.8, art: "board", name: "A frozen board", use: "Pull it out", riddle: "One stuck in the snow, near a house that is made of it.", got: "Frozen in, standing up straight. Somebody only went home for a moment to fetch gloves." },
      ] },
      { id: "three", kind: "talk", line: "Take the three boards to Odessa.", done: "She moved. By a hand, but she moved. Then it was a matter of the wall.", talk: { who: "odessa", say: [
        "Nine. ... She moved. Did you see that? I breathed out, and she MOVED.",
        ["fuse", "The wall now? Is it the wall NOW?"],
        "The boy has worked it all out. One bang. Kiln does not know. Kiln must not know.",
        ["skiff", "Or you saw her in two. I would take the front half. The front is the half that goes somewhere."],
        "One whole boat and no wall. Or a wall and two halves. I cannot look at either of them. You say it.",
      ], choice: [
        { id: "wall", label: "Let Fuse have his bang.", say: [["fuse", "REALLY? ... I am completely calm. Stand over there. Further. Further."], "He has never been this quiet. I do not like it."] },
        { id: "saw", label: "Cut her in two.", say: ["Twenty feet go. Twenty feet get to stay.", "... Hand me the big saw. And do not talk to me for a moment."] },
      ] } },
      { id: "bang", kind: "work", only: "wall", line: "Help Fuse with the wall on the quay, south of the yard.", done: "There was a wall. There is a view.", x: 174, y: 147.4, art: "", name: "The wall", use: ["Hold the string", "Count for him", "Look away"], says: [
        "\"Hold this. Do not pull it. It is not THAT kind of string. It is a bit that kind of string.\"", "\"Three. Two. What comes after two? I always get excited at two.\"", "There was a wall. There is a view."], cue: "boom" },
      { id: "saw", kind: "work", only: "saw", line: "Take the other end of the big saw, in the yard.", done: "The last ring of oak took the longest. Nobody said a word.", x: 166.2, y: 138.4, art: "", name: "Forty feet of boat", use: ["Pull", "Pull", "Let go"], says: [
        "You pull, she pulls. The oak smells of rain from a hundred years ago.", "She is not crying. That is sawdust. It is always sawdust.", "It goes quiet. Two boats look at each other."], cue: "sk_grind" },
      { id: "launch", kind: "work", only: "wall", line: "Push the boat into the sea at Glimmer Beach, east of the jetty.", done: "Forty feet on nine skateboards, down the hill, through the gap. She did not stop until the sea said so.", x: 134.5, y: 215.4, art: "", name: "Forty feet of boat", use: ["Push", "Push", "Push once more"], says: [
        "Nothing. Then a wheel says something.", "She rolls. You have stopped pushing. She has not noticed.", "The sea moves over. It has not had visitors of this size for a while."], cue: "splash" },
      { id: "bow", kind: "work", only: "saw", line: "Let the front half into the canal, at Skiff's mooring.", done: "The front half floats. It looks surprised about it.", x: 107.6, y: 147.9, art: "", name: "The front half", use: ["Hold the rope", "Give some rope", "Let go"], says: [
        "It hangs over the water and thinks about it.", "One corner is wet. It likes it.", "It floats. It has no back, but nobody has told it."], cue: "splash" },
      { id: "name", kind: "talk", line: "She needs a name that does not wash off. Ask Skiff.", done: "Skiff has practised for this for nine years.", talk: { who: "skiff", say: [
        "A name? One that STAYS? ... I have painted a new one every night for nine years. Do you know what that is called? That is called practice.",
        "Not 'Hope'. They are always called 'Hope', and then they are always being towed.",
        ["", "She paints. She does not step back once to have a look at it. When it is dry, it is still there."],
      ] } },
      { id: "end", kind: "talk", only: "wall", line: "See Odessa on the beach.", done: "She floats.", talk: { who: "odessa", say: [
        "She floats. I had a speech ready in case she did not. It was a good speech.",
        "Kiln asked about the wall. Fuse said: which wall. That boy will go far. Not in one piece, but far.",
        "The cushions are in. When the old lady is ready, we cast off. Until then she lies there with her lamp on, and anybody may come and look at a boat that is on the water. I do.",
      ] } },
      { id: "end2", kind: "talk", only: "saw", line: "See Odessa in the yard.", done: "Half a boat does not need a sea.", talk: { who: "odessa", say: [
        "Half a boat does not need a sea. It turns out that it needs a stove.",
        "I live in her now. Where the other half was, there is a window. It is the biggest window in Lowbell. There is oak all round it.",
        "At night Skiff goes by on the canal with the front. She knocks on the wood. I knock back. We are still one boat. We just do not stand so close.",
      ] } },
    ],
    end: { wall: "The boat lies off Glimmer Beach with her lamp lit. In the yard there is a hole with a view, and nobody knows anything about it.", saw: "The front half is moored on the canal. The back half stands in the yard with a stove, a window and somebody in it." } },

  // ------------------------------------------------------------------------------------------ Marlowe and the suitcase
  { id: "suitcase", who: "marlowe", title: "Leaves Tomorrow", color: "#c8b0e0", caps: 90, gift: "A window, or a view", yes: "Give me the camera.",
    offer: [
      "I am leaving tomorrow. You may have heard. Before I go, I would quite like to know where to.",
      "This is a camera. It was going to be a very good trip. There are three pictures left on the film.",
      "I have written down what I want to see. Not the names of the places. If I knew the names, I would have gone.",
    ],
    steps: [
      { id: "film", kind: "find", need: 3, line: "Take the three pictures that Marlowe wrote down.", done: "Three pictures. None of them further away than an evening.", finds: [
        { id: "cold", x: 46.4, y: 60.2, art: "frame", name: "Somebody made of snow", use: "Take the picture", riddle: "Something that is kept cold on purpose.", got: "Click. He holds very still. He has had practice." },
        { id: "chess", x: 112.6, y: 121.9, by: "bram", art: "", name: "Table for two", use: "Take the picture", riddle: "Somebody who loses every night and is happy about it.", got: "Click. She says that he blinked. He says that he was thinking." },
        { id: "light", x: 170, y: 233.4, art: "frame", name: "The lighthouse", use: "Take the picture", riddle: "A light that nobody pays for.", got: "Click. The beam goes round once more, in case you were not ready." },
      ] },
      { id: "prints", kind: "talk", line: "Show Marlowe the pictures.", done: "He had always thought that away was further away. There is a dark window above the canal, he only mentions it.", talk: { who: "marlowe", say: [
        "That is a snowman. ... Somebody looks after him. One can see it by the hat.",
        "And that one I KNOW. That is the cafe. That is two hundred steps from here. I have been sitting with my back to it for nine years.",
        "I always thought that away was further away.",
        "There is a window over there, above the canal. Number thirteen. It has been dark for as long as I have sat here. I only mention it. Rook would know. He has a key for everything.",
      ] } },
      { id: "key", kind: "talk", line: "Ask Rook, the night watch, about number thirteen.", done: "Rook has carried the key for nineteen years. He wanted to know what to write in the book.", talk: { who: "rook", say: [
        "Number thirteen. Nobody wants thirteen. I have carried that key for nineteen years. It has worn a hole in my pocket, and not once a lock.",
        "I can give it out. But the book wants to know one thing: moving in, or passing through? I do not hand keys to people who are leaving tomorrow. It is not a rule. It just hurts.",
        "He is a friend of yours. So you tell me what to write.",
      ], choice: [
        { id: "stay", label: "Write: moving in.", say: ["Moving in. ... I have to start a new line for that. There has not been one since 1988.", "Here. Tell him that the window sticks."] },
        { id: "go", label: "Write: passing through.", say: ["Passing through. Then he does not need a key. Then he needs a shove.", "The way south is open. It has been open the whole time. Somebody ought to tell him."] },
      ] } },
      { id: "end", kind: "talk", only: "stay", line: "Bring Marlowe the key.", done: "He has moved in.", talk: { who: "marlowe", say: [
        "A key. ... It is warm.",
        "I will move in tomorrow. No. That is how it starts. I will move in now.",
        "Would you take the other end of the suitcase? It is mostly noodles. But it is nine years of them.",
        ["", "The window sticks. Then it does not."],
      ] } },
      { id: "end2", kind: "talk", only: "go", line: "Tell Marlowe that the way south is open.", done: "He has left. Not tomorrow. Tonight.", talk: { who: "marlowe", say: [
        "The way south. Open. ... The whole time?",
        "I had always planned to leave tomorrow. Nobody ever said tonight. Tonight is... it is right here.",
        "Keep the pictures. I know now what it looks like. I want to find out whether it is also like that when one is standing in it.",
        ["", "He gets up. The bench looks surprised."],
      ] } },
    ],
    end: { stay: "There is a light in number thirteen, and something is growing in a suitcase on the sill.", go: "He got as far as the sea. He says that it was in the way, and that he is having a look at it first." } },

  // ------------------------------------------------------------------------------------------ Poppet and page seven
  { id: "page", who: "poppet", title: "Page Seven", color: "#ffd0e0", caps: 60, gift: "Keepsake: a folded page, and a shelf at the Shelter", yes: "Four letters. Got it.",
    offer: [
      "Can you keep a secret? Not a small one. The big one. ... I cannot read.",
      "I know it by heart, up to page six. On page six she gets lost. And then page seven has been torn out, and everybody looks at me.",
      "The poet on the beach says: bring me four letters and I tell you what they say. But real ones, from outside. He says letters live everywhere, one only has to look. I am not allowed to go that far. You are big.",
    ],
    steps: [
      { id: "letters", kind: "find", need: 4, line: "Find four letters that live outside.", done: "P, O, E and T. One had a flag, one sang, one was broken and one had straw in it.", finds: [
        { id: "P", x: 48.6, y: 194.2, art: "chalk", name: "Something like a P", use: "Copy it", riddle: "One stands in the meadow with its flag up and waits for the post.", got: "P. It even has a letter in it. That is cheating, but it counts." },
        { id: "O", x: 50, y: 100.5, art: "chalk", name: "Something like an O", use: "Copy it", riddle: "One lies in the woods and sings when you step on it. All the way round.", got: "O. It is seven notes long." },
        { id: "E", x: 178.9, y: 116.4, art: "chalk", name: "Something like an E", use: "Copy it", riddle: "One leans in Workshop Row. It used to have two sides.", got: "E. With one side missing it is still a ladder. Only not for long." },
        { id: "T", x: 18.8, y: 222.8, art: "chalk", name: "Something like a T", use: "Copy it", riddle: "One stands in a field with its arms out, and has never scared anybody.", got: "T. There is straw coming out of both ends. Spelling is like that." },
      ] },
      { id: "quill", kind: "talk", line: "Take the letters to Quill, the poet on the beach.", done: "The letters say what she is. Quill had something in his eye. He said it was a comma.", talk: { who: "quill", say: [
        "P. O. E. T. ... Who put them in that order?",
        "She did? She cannot know what that... Excuse me. That was a comma. It flew into my eye.",
        "Tell her that they say what she is. Tell her that I will come by on Sundays, and that we begin with the word 'and'. Most good things do.",
        "But a page seven one cannot make up. I tried. It rhymed. There must be another copy up top, in the old park. They threw a whole school away there, books and all.",
      ] } },
      { id: "book", kind: "night", line: "Up top: find the picture book in the Old Park.", done: "It has all its pages. You did not look at page seven. You wanted to.", item: { bit: 1, art: "book", name: "A picture book with all its pages", district: 2, got: "THE BOOK · PAGE SEVEN IS IN IT" } },
      { id: "end", kind: "talk", line: "Give Poppet the book.", done: "She reads.", talk: { who: "poppet", say: [
        ["", "She holds it the right way up. It takes her a moment to find out why that looks so strange."],
        "And. Then. She. ... Sh. I can do it. She. Looks. Up.",
        "And there is. A light. In the. In the win-dow. And she is... FOUND.",
        ["fennel", "Nobody minds that the voices are gone, child. Read it again."],
        "There are MORE pages. There is a page EIGHT. Did you know that there is a page EIGHT?",
      ] } },
    ],
    end: "Poppet reads. Slowly, and the right way up. Next to her stands a shelf, and everybody at the Shelter has an opinion about what comes next." },

  // ------------------------------------------------------------------------------------------ Gravy and the soup
  { id: "soup", who: "gravy", title: "What Was In It", color: "#ffc080", caps: 70, gift: "Recipe: Sunday Soup", yes: "I will ask around.",
    offer: [
      "Noodles! ... No. Wait. Not noodles. Sit down for a moment. The pot can watch itself.",
      "My girl asked me what her mother's soup was like. On Sundays. I said: like this one. She tasted it and said: no, it is not. She is eight and a half, and she is never wrong.",
      "Saffron never wrote it down. She said: it is soup, not a letter. But three people always came back for seconds. The cocoa lady, the old one with the ticket, and the witch. If anybody remembers, it is them.",
    ],
    steps: [
      { id: "ask", kind: "ask", line: "Ask the three who always had seconds: Cardigan, Quince and Aunt Nettle.", done: "Frost mint, for coming in. Spring salt, for arguing. A shy leaf, stirred to the left.", asks: [
        { who: "cardigan", say: ["Saffron's soup? Frost mint. One leaf. She picked it off the hot pipe at the factory. It grows there out of spite.", "She said: it has to remember being cold. Then it tastes of coming in."] },
        { who: "quince", say: ["Salt. From the upper pool, off the rim. Too much of it. Plum says too little.", "We argued about it until the pot was empty. It was always exactly enough to argue about."] },
        { who: "nettle", say: ["A leaf of mine, stirred to the left. I told her that left brings rain. It is nonsense. She stirred to the left, it rained, and everybody stayed for another bowl.", "It grows by the water, and it is shy. Stand still in front of it. No. Properly still. Then it opens."] },
      ] },
      { id: "leaves", kind: "find", need: 3, line: "Fetch frost mint, spring salt and a shy leaf.", done: "One smells like a slammed door, one tastes like a discussion, and one needed a moment.", finds: [
        { id: "mint", x: 48.6, y: 29.4, art: "mint", name: "Frost mint", use: "Pick one leaf", riddle: "Mint: on the hot pipe of the ice factory, in the Cold Store.", got: "It grows out of a crack in the hottest pipe of the coldest place. It smells like a slammed door." },
        { id: "salt", x: 143, y: 52.6, art: "salt", name: "Spring salt", use: "Scrape some off", riddle: "Salt: on the rim of the upper pool, in Blossom Springs.", got: "White crust, warm stone. You lick your finger. Too much. No, too little. No." },
        { id: "leaf", x: 220.5, y: 205.6, art: "leaf", name: "A shy leaf", use: "Stand still", still: 3.5, riddle: "Leaf: by the water in the middle of Mirewood Marsh. Stand still, and it opens.", got: "You stand. It waits. You stand. It opens, as if it had been about to do that anyway." },
      ] },
      { id: "cook", kind: "work", line: "Cook with Gravy, at his stall in the market.", done: "Stirred to the left. It rained.", x: 94.4, y: 121.2, art: "pot", name: "The big pot", use: ["Mint. Stir to the left", "Salt. Stir to the left", "The leaf. Stir to the left", "Taste it"], says: [
        "To the left. The mint goes in, and the whole market turns its head.", "To the left. The salt. Too much. Good.", "To the left. The leaf. Somewhere far off, something rumbles.", "It rains a little harder. Nobody goes home."], cue: "brew" },
      { id: "end", kind: "talk", line: "Let Gravy and Olive taste it.", done: "Olive has decided.", talk: { who: "gravy", say: [
        ["", "Olive tastes it. She takes her glasses off. She tastes it again."],
        ["olive", "It is not the same."], "No?",
        ["olive", "No. You are in it now. Before, you only washed up."],
        ["olive", "Can we have both? Hers on Sundays?"],
        "I always cook one pot longer than I have to. You may have noticed. ... It was for this one.",
      ] } },
    ],
    end: "Sunday Soup is on the board at Gravy's stall, on every day that feels like one. It has too much salt in it. It is exactly right." },

  // ------------------------------------------------------------------------------------------ Barrow and the door
  { id: "door", who: "barrow", title: "A Whole Door", color: "#5ac8a0", needs: "depths", caps: 100, gift: "A door that leads somewhere", yes: "I have the shoes for it.",
    offer: [
      "Everything on this cart was thrown away by somebody who wants it back. Except for one thing. It does not fit on the cart.",
      "I found a door once. A whole door. It stands in the north of the meadow, by the old stone. Now and then I go and knock on it. For fun. One knocks on a door.",
      "On Thursday it knocked back. ... I have not been there since. You go. You have the shoes for it.",
    ],
    steps: [
      { id: "hear", kind: "find", need: 1, line: "Stand still at Barrow's door, by the old stone in the meadow, and listen.", done: "Three knocks. Not angry. More like somebody who is fairly sure that somebody is in.", finds: [
        { id: "door", x: 47.8, y: 157.9, art: "", name: "A whole door", use: "Stand still and listen", still: 4, riddle: "By the standing stone in the north of Moon Meadow.", got: "Three knocks. Not angry. More like somebody who is fairly sure that somebody is in." },
      ] },
      { id: "tell", kind: "talk", line: "Tell Barrow about the three knocks.", done: "Three knocks: that is what Barrow knocks. A door is only half a door. It wants its frame.", talk: { who: "barrow", say: [
        "Three. That is what I knock. ... So it is somebody who knows me, or somebody with manners. I do not know which is worse.",
        "Now listen. A door is only half a door. It wants its frame. And whatever the bell shook loose sinks down into the Depths. Frames, too.",
        "Go past the third room down there and look for a hole with nothing round it. No. The other way round.",
      ] } },
      { id: "frame", kind: "below", room: 3, line: "In the Depths: get past the third room and bring back the frame.", done: "Behind the third room a frame leaned on the wall with nothing in it. It was heavier than it looked." },
      { id: "where", kind: "talk", line: "Bring Barrow the frame.", done: "Door here, frame there. That is how doors work, he has read up on it.", talk: { who: "barrow", say: [
        "That is the one. Oak. Look, somebody measured a child on it. Five lines, and the last one is taller than me.",
        "So. Door here, frame there. One goes in here and comes out there. That is how doors work, I have read up on it.",
        "The town end goes on the plaza. The only question is where 'there' is.",
      ], choice: [
        { id: "sea", label: "By the sea.", say: ["The sea. Then there will be sand on the mat by tomorrow. Good. I like a mat with a story."] },
        { id: "snow", label: "In the snow.", say: ["The snow. Then shut it behind you. There are people living in town."] },
        { id: "hill", label: "Up on the hill.", say: ["On the hill, with all those wheels. Good. If anything rolls through, I will sell it."] },
      ] } },
      { id: "step", kind: "work", line: "Go through the door on the Night Plaza.", done: "One step, and it smelled of somewhere else.", x: 121.6, y: 128.6, art: "", name: "A whole door", use: ["Go through"], says: ["One step. It smells of somewhere else. Behind you the door is a door again."], cue: "whoosh" },
      { id: "knock", kind: "work", line: "You are on the other side. Be polite: knock.", done: "Three knocks. On the other side, very far away and last Thursday, somebody dropped a kettle.", x: -1, y: -1, art: "", name: "The other side", use: ["Knock", "Knock", "Knock"], says: ["One.", "Two.", "Three. On the other side, very far away and last Thursday, somebody drops a kettle."], cue: "thump" },
      { id: "end", kind: "talk", line: "Tell Barrow who it was.", done: "It was you.", talk: { who: "barrow", say: [
        "YOU? ... On Thursday you had not even been through it yet.",
        "So I was afraid of somebody with good manners. That happens to me more often than you would think.",
        "Keep using it. A door that nobody goes through turns back into a plank.",
      ] } },
    ],
    end: { sea: "One door stands on the plaza, the other on Glimmer Beach. It is one door.", snow: "One door stands on the plaza, the other in the snow of the Cold Store. It is one door.", hill: "One door stands on the plaza, the other up in Halfpipe Heights. It is one door." } },

  // ------------------------------------------------------------------------------------------ Mumbles and the song
  { id: "verse", who: "mumbles", title: "The Second Verse", color: "#a8e07a", needs: "tower", caps: 70, gift: "Keepsake: a few loose notes", yes: "I will listen for you.",
    offer: [
      "This one's for everyone who didn't make the van. ... It only has the one verse. Did you notice? Everybody claps too early.",
      "I know how the second one should sound. Like three things at once. But I can't leave my corner, or they give it to a juggler.",
      "Listen for me, would you? The frogs, at bar nine. The pipe that sings in the ice factory. And the old lady at the pond who says that she never hums.",
    ],
    steps: [
      { id: "sounds", kind: "find", need: 3, line: "Stand still and listen: Gulp's frogs, the singing pipe, and Plum.", done: "Bar nine, one long flat note, and four quiet ones that stop when he moves closer.", finds: [
        { id: "frogs", x: 0, y: 0, by: "gulp", art: "", name: "Bar nine", use: "Stand still and listen", still: 4, riddle: "The frogs: wherever Maestro Gulp conducts, in Mirewood Marsh.", got: "Bar nine. They rush it. It is better rushed." },
        { id: "pipe", x: 45, y: 28.6, art: "", name: "The singing pipe", use: "Stand still and listen", still: 4, riddle: "The pipe: at the ice factory, in the Cold Store.", got: "One long note, a little flat. It is not a good song, but it is always on time." },
        { id: "hum", x: 118.6, y: 43, art: "", name: "Somebody who never hums", use: "Stand still and listen", still: 4, riddle: "The old lady: on her bench by the pond, in Blossom Springs.", got: "Four notes. Then she stops, because he has moved a little closer." },
      ] },
      { id: "tune", kind: "talk", line: "Hum it to Mumbles.", done: "It is the van coming down the road, only it does not stop. Now he needs an end.", talk: { who: "mumbles", say: [
        "Croak, pipe, hum. ... That's it. That's the van coming down the road. Only it doesn't stop.",
        "Now the end. There's a clock under this town, they say, and it strikes thirteen. I need to know how long you hold the last one. Nobody who hears it ever counts.",
        "If you get up there: two floors. That should do.",
      ] } },
      { id: "clock", kind: "clock", floor: 2, line: "In the Tower: climb to the second floor and listen to how a stroke ends.", done: "It does not end. It gets so quiet that you cannot tell any more." },
      { id: "tank", kind: "talk", line: "The song is about somebody. Ask Tank, he was in that van.", done: "The driver was called Penny. She went back for somebody. She always went back for somebody.", talk: { who: "tank", say: [
        "A second verse. So. And you come to me.",
        "Thirty nights in that van. Everybody thinks it was full. It had one more seat.",
        "The driver was called Penny. She went back for somebody. She always went back for somebody. That is what his song is about, and he does not know it.",
      ], choice: [
        { id: "name", label: "He should sing her name.", say: ["Out loud. In front of people. ... She would have hated that.", "Yes. Do it."] },
        { id: "gap", label: "He should leave a gap there.", say: ["A gap. ... Good. Then everybody can put their own one in.", "There are enough of them."] },
      ] } },
      { id: "end", kind: "talk", only: "name", line: "Tell Mumbles her name.", done: "He sings it.", talk: { who: "mumbles", say: [
        "Penny. ... I had 'someone' there. It never fit. It had one beat too many.",
        ["", "He plays it. On the bench by the pond a man gets up who has not got up in four nights. He stands until it is over. Then he comes and sits down next to the music."],
        "I looked up. I never look up. Don't tell anyone.",
      ] } },
      { id: "end2", kind: "talk", only: "gap", line: "Tell Mumbles to leave a gap.", done: "He leaves it.", talk: { who: "mumbles", say: [
        "Leave it out? Four beats of nothing? ... Huh.",
        ["", "He plays it. In the gap it is quiet. Then somebody hums into it. Then somebody else, and something else."],
        "That was terrible. Everyone had a different one. It's the best thing I've ever heard.",
      ] } },
    ],
    end: { name: "The song has a second verse, and there is a name in it. Tank sits next to the music now. One chair beside him stays free.", gap: "The song has a second verse with a gap in it. People stop there on their way home and put their own name in. Somebody always leaves a light." } },

  // ------------------------------------------------------------------------------------------ Rook and the lantern
  { id: "lantern", who: "rook", title: "It Owes Me a Lantern", color: "#ffd25c", caps: 70, gift: "Keepsake: a little of its light", yes: "I will have a word with it.",
    offer: [
      "Rook, night watch. I have to report a theft. I have reported it to myself. I did not get anywhere.",
      "The Golden Rat. It ran straight through my gate and took the lantern out of my hand. I said: stop. It said: no. It is all in the book.",
      "This one here is borrowed from Tallow. It smells of graveyard. When I come round the corner, people stand up straight and think about their lives. I would like to have my own one back.",
    ],
    steps: [
      { id: "rat", kind: "rat", line: "Up top: catch the Golden Rat. Some nights it turns up, and then it runs.", done: "It let go of the lantern before it let go of anything else." },
      { id: "choice", kind: "talk", line: "Take Rook his lantern.", done: "The dent was his. Then he talked about a dark window over the market.", talk: { who: "rook", say: [
        "That is it. The dent is mine. ... It is smaller than I remember. I have been telling it bigger.",
        "Funny. I have walked without it for so long that I know the way. It was never about the way. One wants to be seen coming.",
        "There is a window over the market, on the corner. Dark. The one who haggles for the lamp lives there. Every night she goes up those stairs with one hand on the wall. I hear the hand.",
      ], choice: [
        { id: "rook", label: "It is yours, Rook.", say: ["It is. ... Then Tallow gets his back, and people may slouch again.", "Good. Good. Leave me alone with it for a moment."] },
        { id: "dot", label: "Then it should hang up there.", say: ["You take it to her. If I do it, it is official.", "And do not say that it is from me. Say that it was... in the way."] },
      ] } },
      { id: "dot", kind: "talk", only: "dot", line: "Take the lantern to Dot, in the market.", done: "Dot paid three caps for it. She has standards.", talk: { who: "dot", say: [
        "A lantern. How much? ... Nothing? NOTHING? Nobody gives a lantern away for nothing. What is wrong with it?",
        "A dent. There. Three caps, then, because of the dent. No. Do not argue. I have standards.",
        ["", "She carries it up the stairs. You can hear that she does not touch the wall."],
      ] } },
      { id: "end", kind: "talk", only: "rook", line: "Look in on Rook.", done: "Both gates, all quiet.", talk: { who: "rook", say: [
        "Half past three, both gates, all quiet. I wrote that down by my own light.",
        "The handwriting is awful. I had no idea.",
        "Some of it seems to have rubbed off on you. The light. Not the handwriting. Keep it.",
      ] } },
      { id: "end2", kind: "talk", only: "dot", line: "Look in on Rook.", done: "Light over market. In order.", talk: { who: "rook", say: [
        "There is a light over the market. I have noted it down. 'Light over market. In order.'",
        "... In nineteen years I have never once written 'in order'.",
        "Some of it seems to have rubbed off on you. Keep it. That is not official, either.",
      ] } },
    ],
    end: { rook: "Rook walks his round with his own lantern, dent forward. One can see him coming from the canal. That was the point.", dot: "There is a light in the window over the market. She still haggles for the lamp, every night. One needs something to look forward to." } },
];
export const QUEST = Object.fromEntries(QUESTS.map((q) => [q.id, q])) as Record<QuestId, Quest>;
export const isQuest = (v: unknown): v is QuestId => typeof v === "string" && Object.hasOwn(QUEST, v);
/** Everything that has to be fetched from a night, by its bit. */
export const NIGHT_ITEMS: (NightItem & { quest: QuestId; step: string })[] = QUESTS.flatMap((q) => q.steps.flatMap((s) => (s.kind === "night" ? [{ ...s.item, quest: q.id, step: s.id }] : [])));

/** Where the far end of Barrow's door stands. */
export const DOOR_TOWN: [number, number] = [121.6, 127.6];
export const DOOR_FAR: Record<string, [number, number]> = { sea: [138.2, 212.6], snow: [52, 37], hill: [240.4, 100.4] };
export const DOOR_NAME: Record<string, string> = { sea: "Glimmer Beach", snow: "The Cold Store", hill: "Halfpipe Heights" };

/** What Skiff paints on the bow. */
export const BOAT_NAMES: Record<string, string> = { wall: "TWELVE FEET WIDE", saw: "TO BE CONT." };

// ---------------------------------------------------------------- small things on the way
/** Thirteen small things nobody asks for: they are found by looking. `lost`: something that belongs to somebody (the text
 *  says to whom, if one has been listening). The others are done on the spot (game/quests.ts). */
export type ErrandId = "jar" | "pencil" | "pan" | "king" | "bike" | "umbrella" | "snail" | "ember" | "cup" | "kite" | "sign" | "cairn" | "well";
export type Errand = {
  id: ErrandId; title: string; x: number; y: number; art: string; name: string; use: string; hint: string;
  /** What one reads when one has it, and when it is done. */
  got: string; end: string; to?: FolkId; thanks?: Say[]; caps: number;
};
export const ERRANDS: Errand[] = [
  { id: "jar", title: "A Jar", x: 95.6, y: 216.4, art: "jar", name: "A jar in the sand", use: "Pick it up", hint: "Empty, clean, and open at the top. It is missing something.", got: "An empty jar, washed up. No lid. Somewhere somebody has a lid and no jar.", to: "mortimer", caps: 15,
    thanks: ["That is... Do not move. Give me a moment. I have to sit down.", ["", "He takes a lid from the very back. He does not look at it. He turns it. It says: click."], "Forty-one years. ... Would you leave us alone for a minute?"], end: "It fits. The jar stands on Mortimer's stall, with its lid on. It is not for sale." },
  { id: "pencil", title: "A Pencil", x: 174.6, y: 233.4, art: "pencil", name: "The stub of a pencil", use: "Pick it up", hint: "Very short, very old, and bitten at the end.", got: "A stub, bitten at the end. Scratched into the side: Q., class 4. She must have meant to give it back.", to: "quince", caps: 15,
    thanks: ["That is my pencil. ... Sixty years. She has sharpened it.", "Plum, look. No, you did not lend it to her. I did. No. ... Fine. We both did."], end: "Quince writes with it now. It lasts for about one more word. He is saving it." },
  { id: "pan", title: "The Good Saucepan", x: 239.6, y: 226.4, art: "pan", name: "A good saucepan", use: "Take it out of the reeds", hint: "Copper, heavy, without a scratch. Nobody throws something like that away.", got: "Copper, heavy, hardly used. On the handle: property of the BOTH of us. Somebody left somebody, and took this along.", to: "skiff", caps: 20,
    thanks: ["The good saucepan. ... So she did not even take it with her. She took it as far as the marsh.", "Do you know what that means? No, neither do I. Stay for dinner. I can finally cook something."], end: "Tonight the boat is called 'Good Saucepan'. Skiff thinks that it might be allowed to stay." },
  { id: "king", title: "The White King", x: 130.6, y: 136.2, art: "king", name: "Something at the bottom", use: "Fish it out", hint: "In the fountain, between the coins. It is not a coin.", got: "A white king, a little wet. Somebody has thrown him in and made a wish.", to: "bram", caps: 15,
    thanks: ["Ah. There he is. ... I threw him in. I wished that I would win once.", "Then I had no king and lost in one move. Do not tell her. She thought that it was a strategy."], end: "Bram plays with a full set again. He lost. He was very content." },
  { id: "bike", title: "Still Locked", x: 31, y: 199.6, art: "key", name: "A small key", use: "Pick it up", hint: "It lies in the grass by the trough. Too small for a door.", got: "A bicycle key on a ribbon. The ribbon says: DO NOT LOSE THIS ONE, TOO.", to: "gasket", caps: 25,
    thanks: ["A key. For a bicycle. ... No. That one? In the ice?", "I have looked at it every night. Sixty years. Still locked. Somebody was very careful. Stand back, I will open a valve. One turn. NOBODY saw this."], end: "The bicycle stands in front of the factory, thawed, and it rings when the wind blows. Nobody has claimed it. Everybody has polished it." },
  { id: "umbrella", title: "An Umbrella", x: 135.8, y: 124.8, art: "umbrella", name: "A forgotten umbrella", use: "Take it", hint: "It only stands here when it rains. People forget it when it stops.", got: "A red umbrella. It only gets forgotten when the rain stops, and it only gets missed when the rain starts. Somebody nearby is sitting in the wet and says that he does not mind.", to: "tank", caps: 15,
    thanks: ["I am not cold.", "I am not wet, either. This is just how I look.", ["", "He takes it. He holds it so that the other half of the bench stays dry, too."]], end: "When it rains, there is a red umbrella over the bench by the pond. The other half of the bench is still free." },
  { id: "snail", title: "Right of Way", x: 43, y: 200.6, art: "snail", name: "A snail on the way", use: "Stay with it", hint: "It is crossing the farm track. It will take a while. Boards come past here.", got: "You stand in the way, so that nobody else does. It does not hurry. It nods, or it is looking for something.", end: "Across. From now on the snail lives on the other side of the track. It says that the view is quite different.", caps: 20 },
  { id: "ember", title: "Carry the Fire", x: 106, y: 209.4, art: "wood", name: "A cold bonfire", use: "It needs fire", hint: "Good dry wood on the beach, and nobody with a match. There is a fire burning at the reed cutter's, over in the marsh.", got: "A piece of ember on a shovel. It lasts for half a minute, less if you stand about. The bonfire is on Glimmer Beach, west of here.", end: "The bonfire burns. The crabs came first. Then the captain, with bowls.", caps: 30 },
  { id: "cup", title: "Still Warm", x: 56.6, y: 41.4, art: "cup", name: "A cup to go", use: "Take it to the Heights", hint: "Cardigan has put a cup aside for Nana Grind. By the time it gets up to the Heights, it is always cold.", got: "For Nana Grind, before it gets cold: thirty seconds. On foot it does not work out. Falling does not help, either.", end: "It arrived warm. Nana Grind says that this has not happened since 1974.", caps: 30 },
  { id: "kite", title: "Out of Reach", x: 218.6, y: 139.4, art: "kite", name: "A kite on a wire", use: "Jump for it with the board", hint: "Too high for arms. Ride and jump right under it.", got: "", end: "It hangs in the wind over the Heights again. Nobody holds the string. It stays anyway.", caps: 25 },
  { id: "sign", title: "Wrong Way Round", x: 60.6, y: 128.6, art: "sign", name: "A crooked signpost", use: "Turn it", hint: "It says LOWBELL, and it points at the sky. Three people have got lost because of it. Two of them liked it there.", got: "It creaks. Now it points somewhere else.", end: "It points at the town. Somebody in the woods is a little disappointed.", caps: 15 },
  { id: "cairn", title: "Six Stones", x: 246, y: 92.6, art: "stones", name: "A pile of stones", use: "Put one on top", hint: "Somebody has begun a tower up here. Put each stone down when it hangs over the middle.", got: "It wobbles. It thinks about it. It stays.", end: "Six stones, one on top of the other, at the highest place there is. Hush says that he heard the last one.", caps: 25 },
  { id: "well", title: "A Long Way Down", x: 174.9, y: 95.4, art: "", name: "The old well", use: "Drop a cap in", hint: "An old well behind the Hall. It is so deep that one never hears anything arrive.", got: "", end: "The well has made its peace with you. It keeps the caps. It says that it is saving up.", caps: 0 },
];
export const ERRAND = Object.fromEntries(ERRANDS.map((e) => [e.id, e])) as Record<ErrandId, Errand>;
export const WELL_SAYS = ["You drop a cap. You count. You stop counting.", "You drop a cap. After a very long time, from very far down: \"Ow.\"", "You drop a cap. From below: \"Would you STOP that.\" Something flies up and lands in your hand. It is a bag. All your caps are in it, and a few of somebody else's."];

// ---------------------------------------------------------------- the shelf at the Shelter
/** Poppet's shelf: what she reads out, one book a visit. */
export const SHELF: { title: string; text: string }[] = [
  { title: "Page seven", text: "And then she looks up. And there is a light in the window. It has been there the whole time. She was only looking at her feet." },
  { title: "Page eight", text: "\"You are late,\" says the light. \"I was lost,\" says the small one. \"Same thing,\" says the light. \"There is soup.\"" },
  { title: "The Dog Who Did Not Come", text: "They called him and he did not come. So they stopped calling. So he came. The end. (Fennel had to go and hang something up.)" },
  { title: "The Boat Who Was Too Big", text: "Once there was a boat. She was too big for the yard, so they made the world a bit bigger. It was the only way. The end." },
  { title: "A Book Without Pictures", text: "Poppet says that the pictures are there. One has to do them oneself. She has done a very good dragon on page two." },
];

/** What Marlowe writes back when he has gone: stuck to his old bench. */
export const POSTCARDS: string[] = [
  "Dear bench. I have arrived. It is wet on one side and sandy on the other. I am standing in the middle. M.",
  "Dear bench. A crab has moved into the suitcase. We share. He takes the noodles. M.",
  "Dear bench. There is a second sea behind the first one, somebody told me. I am leaving tomorrow. M.",
  "Dear bench. I did not leave. But it was a completely different kind of not leaving. M.",
];

// ---------------------------------------------------------------- what the people say, and where they go, once it is over
/** Goes in front of what they say in data/folk.ts. The conditions are the flags of the save. */
export const AFTER: Partial<Record<FolkId, { lines?: Line[]; round?: Round[]; /** They leave their old round once this is true. */ instead?: string }>> = {
  fennel: { lines: [
    ["q:monday-home", "I called him yesterday. He did not come. Then he came. I had only just started folding."],
    ["q:monday-home", "He has eaten Thursday. The blanket. We are down to six days a week now."],
    ["q:monday-stay", "I was with him on Sunday. He was working. He looked up, and then he went on working. I was so proud."],
    ["q:page", "She reads the right way up now. The ones without tails still sit on the wrong side. Out of loyalty."],
  ], round: [{ at: "graves/prop:w_catangel+24,14", act: "stand", carry: "towels", t: [40, 50], when: "q:monday-stay" }] },
  digby: { lines: [
    ["q:monday-home", "I read them the weather myself again. They say that the dog was better. They are right."],
    ["q:monday-stay", "A lady came with a blanket for the staff. In forty years nobody has ever brought me a blanket. I did not say anything. I coughed."],
  ] },
  poppet: { lines: [
    ["q:page", "I read a word today that I did not know. I read it ANYWAY. It was 'nevertheless'."],
    ["q:monday-home", "Monday only likes the page with the sausage. There is no page with a sausage. I read it to him."],
  ] },
  tallow: { lines: [
    ["q:lamp-stay", "Forty-one says good evening first now. I am getting to be the slow one."],
    ["q:lamp-sea", "She is up in the big light. I am told that you can see her in fog. So now I like fog."],
    ["q:lantern-rook", "Rook has brought my lantern back. He had cleaned it. I had only just got the smell right."],
    ["q:lantern-dot", "Rook has kept mine. He asked whether he may. In writing."],
  ] },
  odessa: { lines: [
    ["q:boat-wall", "She does not leak. I go and look every hour, and she does not leak. It is a bit insulting."],
    ["q:boat-saw", "Twenty feet, a stove, and a door that used to be a rudder. I sleep like something that has arrived."],
  ], round: [
    { at: "tile:134,213", act: "gaze", back: true, t: [40, 55], when: "q:boat-wall" }, { at: "tile:131,214", act: "paint", hold: "brush", back: true, t: [24, 32], when: "q:boat-wall" },
  ], instead: "q:boat-wall" },
  fuse: { lines: [
    ["q:boat-wall", "WHICH wall? ... See? I am really good at it."],
    ["q:boat-saw", "They SAWED it. I had the string and everything. ... It is fine. The string keeps."],
  ] },
  skiff: { lines: [
    ["q:boat-wall", "'Twelve Feet Wide'. It has not washed off. I go and look, every night. It has still not washed off. I hardly know what to do with my evenings."],
    ["q:boat-saw", "Mine is the half that goes first. I row, and behind me there is just... canal. It is wonderful. It is a bit draughty."],
  ] },
  marlowe: { lines: [
    ["q:suitcase-stay", "I am leaving tomorrow. To buy curtains. I will be back by eight."],
    ["q:suitcase-stay", "From up there one can see the bench. It looks as if it is waiting for somebody. I went down and sat on it for a bit."],
    ["q:suitcase-go+q:boat-wall", "That boat out there. She has offered to take me along. I said: tomorrow. And then I heard myself."],
    ["q:suitcase-go", "I got as far as the sea. It was in the way. I am having a look at it first."],
    ["q:suitcase-go", "So this is what it is like when one is standing in it. It is louder. And one's feet get wet. I had not packed for that."],
  ], round: [
    { at: "tile:124,226", act: "gaze", back: true, carry: "case", t: [70, 90], when: "q:suitcase-go" }, { at: "tile:112,211", act: "sit", carry: "case", t: [50, 70], when: "q:suitcase-go" },
  ], instead: "q:suitcase-go" },
  rook: { lines: [
    ["q:lantern-rook", "Somebody waved at me from the canal yesterday. They had seen me coming. ... I waved back. It is in the book."],
    ["q:lantern-dot", "The light over the market goes out at ten past four. I wait for it, and then I go home. That is not in the book."],
    ["q:suitcase-stay", "Thirteen is taken. I have a hole in my pocket now and nothing to put through it."],
  ] },
  dot: { lines: [
    ["q:lantern-dot", "Three caps! For a lantern! With hardly any dent! I have not slept so well in years."],
    ["q:lantern-dot", "Now I do not need the lamp any more. ... Nine. My last word. Do not tell him."],
  ], round: [{ at: "tile:131,137", act: "stand", t: [22, 28], when: "q:verse-gap" }] },
  quill: { lines: [["q:page", "She asked me what 'longing' means. I said: page seven. She said: ah. She is better than I am."]], round: [{ at: "plaza/station:shelter+16,30", act: "write", hold: "book", t: [40, 50], when: "q:page" }] },
  olive: { lines: [["q:soup", "Hers has too much salt in it, and his does not have enough. Together they are my parents."]] },
  gravy: { lines: [["q:soup", "Sunday Soup! Best in Lowbell. The other one is also the best in Lowbell. Do not make me choose."]] },
  cardigan: { lines: [["q:soup", "It tastes of coming in. ... I had to sit down on the steps for a while. It was the onions. There are no onions in it."]] },
  quince: { lines: [["q:soup", "The soup is back. Too much salt. Plum says too little. We are very happy."]] },
  barrow: { lines: [
    ["q:door", "I knock before I go through. Three times. You never know who is standing there on Thursday."],
    ["q:door", "Somebody has put a mat in front of it. I did not. It says: YOU AGAIN."],
  ] },
  tank: { lines: [
    ["q:verse-name", "He sings it every night. I have heard worse. I have not heard better."],
    ["q:verse-name", "That chair is taken."],
    ["q:verse-gap", "In the gap I do not hum. I count to four. That was how she honked."],
  ], round: [{ at: "tile:131,135", act: "sit", t: [200, 240], when: "q:verse-name", face: 1 }], instead: "q:verse-name" },
  mumbles: { lines: [
    ["q:verse-name", "Second verse is hers. I play it a bit slower when he's here. He's always here."],
    ["q:verse-gap", "Somebody left a light for the gap. I don't know who. I don't know who for. I play round it."],
  ] },
  kettle: { round: [{ at: "tile:137,136", act: "stand", t: [22, 28], when: "q:verse-gap" }] },
  drizzle: { lines: [
    ["q:wall", "The cloud is finished. I needed a bigger wall. There is one down in Workshop Row, and it is full of you."],
    ["q:one", "I have started something down in Workshop Row. Not a cloud. Go past it some time. Do not say anything. Just go past it."],
  ] },
  mortimer: { lines: [["e:jar", "It has been closed since that evening. I do not know what is in it. I like that."]] },
  plum: { lines: [["e:pencil", "He has written my name with it. One word, and then it was finished. He could have written something useful, the fool."]] },
  gasket: { lines: [["e:bike", "It rings when the wind blows. I have not reported it. I say good evening to it. That is all."]] },
  bram: { lines: [["e:king", "He is still a bit damp, my king. He puts up a much better fight."]] },
  nana: { lines: [["e:cup", "Warm cocoa, on MY hill. Dear, you have ruined the cold one for me."]] },
  hush: { lines: [["e:cairn", "Six stones. I heard the sixth. It said: there."], ["e:sign", "Somebody has turned the sign round. Now nobody gets lost here any more. It has got very quiet. Even for me."]] },
  marmalade: { lines: [["e:ember", "The fire has been burning since that night. I do not know who puts the wood on. I think it is the crabs."]] },
};

// ---------------------------------------------------------------- the long wall
/** What Drizzle paints for each finished story: a word under the picture. The tenth is painted last. */
export const WALL_WORD: Record<QuestId | "you", string> = { monday: "MONDAY", lamp: "GOOD EVENING", boat: "40 FT", suitcase: "NO. 13", page: "PAGE 7", soup: "SUNDAY", door: "KNOCK", verse: "4 BEATS", lantern: "IN ORDER", you: "THE ONE WHO ASKED" };

/** Keepsakes: something small that keeps one company in town. Worn from the journal. */
export type KeepId = "moth" | "crane" | "notes" | "glow" | "steam";
export const KEEPS: Record<KeepId, { name: string; line: string; from: QuestId }> = {
  moth: { name: "A small moth", line: "She thinks that you are a lamp. Do not correct her.", from: "lamp" },
  crane: { name: "A folded page", line: "Page six. She does not need it any more.", from: "page" },
  notes: { name: "A few loose notes", line: "They were left over. They fit almost anywhere.", from: "verse" },
  glow: { name: "A little lantern light", line: "It rubbed off. It does not wash out.", from: "lantern" },
  steam: { name: "The smell of Sunday", line: "People turn round after you, and then they are hungry.", from: "soup" },
};
