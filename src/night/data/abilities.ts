import type { ClassId } from "./content";

// What every Waker can do on a key of its own (rules 4). Words and numbers; what happens is in game/abilities.ts, how it
// looks in gfx/abilityart.ts. Learned early in the night, and grown twice: each time one of two ways, and each way changes
// how it works, never only how hard it hits.
export type Grow = { id: string; name: string; icon: number; /** one line for the card, up to 60 letters */ short: string; text: string };
export type AbilityDef = {
  name: string; color: string; icon: number;
  /** seconds until it can be used again, counted from its end; quick skills shorten it */ cd: number;
  /** seconds it lasts */ last: number;
  short: string; text: string;
  /** what a second press does while it runs */ again?: string;
  grows: [[Grow, Grow], [Grow, Grow]];
};
/** The level it is learned at, and the two at which it grows. */
export const LEARN = 3, GROW: [number, number] = [12, 24];

export const ABILITIES: Record<ClassId, AbilityDef> = {
  cat: {
    name: "Freeze Frame", color: "#9ae8ff", icon: 500, cd: 16, last: 2.2,
    short: "Take a picture. Everything in it stands still.",
    text: "Takes a picture of the street ahead of you. Whoever is in it, and every shot flying through it, stands still until it is developed. The flash at the end hurts everybody in the frame. Bosses only slow down.",
    grows: [[
      { id: "selfie", name: "Selfie Stick", icon: 0, short: "The picture is taken around you and walks along.", text: "The frame stands around you instead of ahead of you, and it goes where you go." },
      { id: "wide", name: "Wide Angle", icon: 146, short: "A much wider picture that takes longer to develop.", text: "The frame is half as wide again and stands for 1.2 seconds longer." },
    ], [
      { id: "cutout", name: "Cut Out", icon: 121, short: "Shots caught in the picture come out as yours.", text: "When the picture is developed, every shot in it turns round and goes for whoever is nearest." },
      { id: "double", name: "Double Exposure", icon: 122, short: "Press again: a second picture while the first one hangs.", text: "While the first picture hangs, a second press takes another one. They hang side by side." },
    ]],
  },
  bear: {
    name: "Not One Step", color: "#fff2c8", icon: 501, cd: 13, last: 1.2,
    short: "Stand your ground. Blows and shots bounce back.",
    text: "Plants his feet and raises the blade. For a moment nothing gets through: a blow throws whoever struck it, a shot turns round and flies back. Dashing breaks the stance.",
    grows: [[
      { id: "slowfeet", name: "Slow Feet", icon: 107, short: "You may walk, slowly, while you stand your ground.", text: "The stance no longer nails you to the spot: you walk at half speed." },
      { id: "answer", name: "The Answer", icon: 53, short: "Whoever strikes you gets you: you step to him and cut.", text: "The first one who strikes you in a stance finds you beside him, blade first." },
    ], [
      { id: "waste", name: "Nothing Wasted", icon: 21, short: "Everything you turn away brings it back sooner.", text: "Each blow or shot turned away takes a second off the wait, up to six." },
      { id: "longbreath", name: "Long Breath", icon: 30, short: "The stance holds longer and every blow sends out a wave.", text: "The stance holds twice as long, and each thing turned away sends a blade wave down the street." },
    ]],
  },
  bunny: {
    name: "Duck Line", color: "#7ad8ff", icon: 502, cd: 15, last: 5,
    short: "A row of ducks. Nobody walks or shoots through it.",
    text: "Seven ducks line up ahead of you, shoulder to shoulder. Nobody on foot gets through and shots break on them. You may. Bosses step over it.",
    grows: [[
      { id: "circle", name: "Family Circle", icon: 16, short: "The ducks close a ring around you.", text: "The line closes into a ring around you, and whoever stood inside is shown the door." },
      { id: "march", name: "Forward, March", icon: 71, short: "The line walks on and pushes everybody ahead of it.", text: "The ducks walk the way you were heading and shove the crowd along." },
    ], [
      { id: "lastquack", name: "Last Quack", icon: 61, short: "When the time is up they go off, one after the other.", text: "At the end the ducks go off one after the other, and what they catch is frozen." },
      { id: "toll", name: "Doorman", icon: 340, short: "Whoever touches the line is frozen for a moment.", text: "The first time somebody leans on the line, a duck looks at him. He is frozen for a second and a half." },
    ]],
  },
  devil: {
    name: "Fire Exit", color: "#ff8a3a", icon: 503, cd: 16, last: 8,
    short: "Two burning doors. In at one, out at the other.",
    text: "The first press puts up a burning door where you stand, the second press puts up the other one. As long as they burn you walk in at one and come out at the other, and whoever stands there gets burned.",
    again: "puts up the second door",
    grows: [[
      { id: "revolving", name: "Revolving Door", icon: 55, short: "Foes who come too close are thrown out of the other one.", text: "Whoever walks up to a door is pulled in and thrown out of the other one, burning. Not the bosses." },
      { id: "traffic", name: "Through Traffic", icon: 117, short: "Shots that fly into a door come out as yours.", text: "Shots that fly into one door leave through the other, and they have changed sides." },
    ], [
      { id: "always", name: "Always Open", icon: 102, short: "The doors burn twice as long.", text: "The doors stay for sixteen seconds instead of eight." },
      { id: "slam", name: "Slam", icon: 130, short: "The door you leave behind you blows up in their faces.", text: "Each time you walk through, the door behind you slams: a blast for whoever was following." },
    ]],
  },
  frog: {
    name: "Top Step", color: "#a8ff6a", icon: 504, cd: 15, last: 3.6,
    short: "Climb a stack of speakers. Nobody down there reaches you.",
    text: "Climbs a stack of speakers. Nobody on the ground reaches you up there, shots end in the boxes and every beat pushes the crowd back. A dash or a second press jumps down. Bosses are tall enough.",
    again: "jumps down",
    grows: [[
      { id: "wheels", name: "On Wheels", icon: 9, short: "The stack rolls: steer it through the street.", text: "The stack stands on wheels. Steer it at two thirds of your speed; whoever is in the way is run over." },
      { id: "encore", name: "Leave It On", icon: 131, short: "The stack stays, plays on and draws the crowd.", text: "When you jump down the stack plays on for five seconds, and the crowd goes to the music instead of you." },
    ], [
      { id: "stagedive", name: "Crowd Surf", icon: 132, short: "You jump off much further, and the landing stuns.", text: "Jumping down carries you a long way over the crowd. Where you land everybody sits down for a second." },
      { id: "louder", name: "One Louder", icon: 332, short: "Twice as many beats, and each one poisons.", text: "The stack beats twice as often and every beat poisons whoever hears it." },
    ]],
  },
  robot: {
    name: "Understudy", color: "#ffd25c", icon: 505, cd: 13, last: 9,
    short: "A wind-up double shoots along. Press again to trade places.",
    text: "Winds up a tin double of himself that stands where he stood and shoots at whatever is nearest to it. Press again and the two trade places: the spring throws back whoever was about to get you.",
    again: "trades places",
    grows: [[
      { id: "trio", name: "Two Understudies", icon: 57, short: "Two doubles, left and right. You trade with the nearer one.", text: "Two doubles instead of one, one on each side. A press trades places with the one you are heading for." },
      { id: "ham", name: "Scene Stealer", icon: 79, short: "The crowd goes for the double instead of you.", text: "The double laughs so loudly that everybody near it goes for it. It is made of tin. It does not mind." },
    ], [
      { id: "crank", name: "Full Crank", icon: 17, short: "Trading places sets both of you firing all round.", text: "Each time you trade places, both of you let go a full ring of seeds." },
      { id: "wire", name: "Trip Wire", icon: 403, short: "A string of firecrackers hangs between you and it.", text: "Between you and the double hangs a string of firecrackers. It goes off under everybody who crosses it." },
    ]],
  },
  dog: {
    name: "Hold!", color: "#ffd25c", icon: 506, cd: 13, last: 3.2,
    short: "Your hound grabs the biggest one and does not let go.",
    text: "Sends your hound at the biggest one in sight. It holds on, and whoever is held neither walks nor strikes. A boss drags it along and gets slow.",
    grows: [[
      { id: "drag", name: "Bring It Here", icon: 50, short: "The hound drags the one it holds to your feet.", text: "The hound does not only hold on, it brings whatever it holds to your feet." },
      { id: "litter", name: "Whole Litter", icon: 125, short: "Two friends come along and hold two more.", text: "Two more hounds come running and hold the next two." },
    ], [
      { id: "throat", name: "Soft Spot", icon: 123, short: "Whoever is held takes a quarter more from everything.", text: "Whoever is held is marked: everything you do to them hurts a quarter more." },
      { id: "rest", name: "And the Rest", icon: 25, short: "It fetches everything that lies around, too.", text: "On its way the hound picks up everything lying within a long stone's throw and brings it along." },
    ]],
  },
  human: {
    name: "Nobody There", color: "#b06aff", icon: 507, cd: 15, last: 2.8,
    short: "Gone. The crowd looks for you where you were.",
    text: "Gone. The crowd goes to where it saw you last, and nobody you brush past notices. Shots already on their way can still find you. The first second after you are back, every hit is a critical one.",
    grows: [[
      { id: "scarecrow", name: "Somebody There", icon: 122, short: "Your shadow stays behind and bursts under the crowd.", text: "A shadow stands where you were. When the time is up it bursts and everybody around it is stunned." },
      { id: "brush", name: "Light Fingers", icon: 90, short: "Whoever you brush past is marked and slowed.", text: "Walk through them: each one you touch is marked for your knives and has weak knees." },
    ], [
      { id: "staygone", name: "Stay Gone", icon: 147, short: "Every kill while you are gone keeps you gone longer.", text: "Each kill while nobody sees you adds half a second, up to three." },
      { id: "curtain", name: "Curtain Call", icon: 120, short: "Press again: step out of the dark behind five of them.", text: "A second press ends it early: your shadow cuts up to five around you, the marked ones first." },
    ]],
  },
  dragon: {
    name: "On the Wing", color: "#ff9a4a", icon: 508, cd: 14, last: 3,
    short: "Fly. Over the crowd, over walls, over houses.",
    text: "Takes off. You fly over the crowd, over fences and over whole houses, faster than you walk, and breathe fire from above. Only shots and things with wings reach you. You come down on the next free spot.",
    grows: [[
      { id: "shadow", name: "Hot Shadow", icon: 60, short: "The street burns where you flew over it.", text: "Whatever your shadow passes over burns for a while." },
      { id: "thermals", name: "Thermals", icon: 118, short: "Burning foes below you keep you up longer.", text: "Heat rises. Each burning foe under your wings keeps you up a little longer, three seconds at most." },
    ], [
      { id: "bigwings", name: "Big Wings", icon: 47, short: "Your wings blow shots back where they came from.", text: "In the air no shot gets close: the wind of your wings turns it round." },
      { id: "dive", name: "Dive", icon: 101, short: "Press again: come down at once, and hard.", text: "A second press folds the wings. You come down like a stone that is on fire." },
    ]],
  },
  zombie: {
    name: "Clock Out", color: "#8cf05a", icon: 509, cd: 15, last: 3.6,
    short: "Leave your body standing. Walk on as a ghost.",
    text: "Leaves his body standing and walks on as a ghost, faster and through everybody. Nothing hurts the ghost, and the crowd stays with the body, which has felt worse. Time up: the body follows. Press again: you are back in it.",
    again: "goes back to the body",
    grows: [[
      { id: "coldhands", name: "Cold Hands", icon: 45, short: "Whoever you walk through is chilled and slowed.", text: "The ghost leaves everybody it walks through with a chill that hurts and slows." },
      { id: "company", name: "Good Company", icon: 44, short: "Three ghosts rise where the body stood.", text: "When it is over, three of tonight's dead get up where the body stood." },
    ], [
      { id: "overtime", name: "Overtime", icon: 380, short: "You stay out for two more seconds.", text: "Ghosts do not watch the clock: two seconds more." },
      { id: "deadweight", name: "Dead Weight", icon: 115, short: "The body goes off when you are done with it.", text: "The body left behind bursts when it is over, whichever way you end it." },
    ]],
  },
  bull: {
    name: "Heave-Ho", color: "#ff5a4a", icon: 510, cd: 11, last: 4,
    short: "Pick somebody up. Press again to throw him.",
    text: "Picks up whoever is nearest and lifts him over his head. Press again to throw him the way you are heading: he takes everybody in the way with him. Not the bosses, they have asked not to.",
    again: "throws him",
    grows: [[
      { id: "shield", name: "Umbrella", icon: 27, short: "The one you carry catches the shots.", text: "As long as you carry somebody, he takes the shots that were meant for you." },
      { id: "both", name: "Both Hands", icon: 99, short: "You carry two and throw them side by side.", text: "One for each hand. They fly side by side." },
    ], [
      { id: "bowling", name: "Strike", icon: 96, short: "The thrown one rolls on and bowls the street over.", text: "The thrown one does not stop where he lands: he rolls on twice as far, and whoever he hits stays down." },
      { id: "follow", name: "Right Behind You", icon: 114, short: "You jump after him and land where he lands.", text: "You jump after your throw and land where it does, with both feet." },
    ]],
  },
  alien: {
    name: "Little Moons", color: "#b48aff", icon: 511, cd: 16, last: 4.5,
    short: "Shots become moons around you. Press again to throw them.",
    text: "Bends the street around him: shots that come close are caught and circle him as moons, and two stones come along for a start. The moons hit whoever is near. Press again, or wait, and they fly off at whoever is nearest.",
    again: "throws the moons",
    grows: [[
      { id: "heavy", name: "Heavier Things", icon: 40, short: "Small foes are caught in the orbit, too.", text: "Up to three small foes who come near lose the ground and circle along. They are thrown with the rest." },
      { id: "fullsky", name: "Full Sky", icon: 366, short: "Five stones come along instead of two, further out.", text: "Five stones to start with, and a wider orbit that catches more." },
    ], [
      { id: "patient", name: "No Hurry", icon: 143, short: "The moons stay until you throw them.", text: "The moons stay with you until you press again, twelve seconds at most." },
      { id: "tide", name: "Tide", icon: 112, short: "Where a moon lands it pulls the crowd together.", text: "Every moon opens a small well where it strikes and pulls whoever is near into one heap." },
    ]],
  },
};
