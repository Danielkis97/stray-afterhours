// People up in the city who need a hand for a minute: who they are, what they say, how long they have. Eight kinds, played
// by game/missions, drawn by gfx/missionart, remembered in the journal (ui/journal). Nobody here dies: whoever is let down
// hides in a doorway, waits for the light and has an opinion about it.
export type MissionKind = "parcel" | "walk" | "thief" | "shutter" | "liar" | "wire" | "net" | "bet";
export type MissionDef = {
  kind: MissionKind; name: string; who: string; color: string;
  /** Over the head as long as nobody has said yes. */
  ask: string;
  /** What the key does, next to it. */
  use: string;
  /** What to do, in the strip at the top while it runs. */
  task: string;
  yes: string; won: string; lost: string; off: string;
  /** For the journal, once one has met them. */
  about: string;
};
export const MISSIONS: MissionDef[] = [
  { kind: "parcel", name: "Still Warm", who: "Spokes", color: "#ffb45a", use: "Take the parcel", task: "Bring the parcel to the red lamp",
    ask: "It is still warm. My wheel is not. Door with the red lamp?", yes: "Do not shake it. Do not ask, either.", won: "They tipped. In caps and in soup.", lost: "Cold. Now it is only a parcel.", off: "Later. It gets loud here in a moment.",
    about: "Delivers by night, by bicycle, by any means. The bicycle has one wheel. The other means are you." },
  { kind: "walk", name: "Not Lost", who: "Pea", color: "#8ad8ff", use: "Bring Pea home", task: "Walk Pea home. Not too fast",
    ask: "I am not lost. I am just not at home. Will you walk next to me?", yes: "If we hold hands I will not need to be brave.", won: "That is the door. I knew it all along. Here, I found this. It does not fit anywhere.", lost: "I will sit in this doorway until it is light. I know how to wait.", off: "Something big is coming. I know a doorway.",
    about: "Is not lost. Has never been lost. Would like that to be written down." },
  { kind: "thief", name: "Stop, Fiddle", who: "Otis Brill", color: "#ffd25c", use: "Go after him", task: "Catch him. He stumbles",
    ask: "He has my fiddle case! There is no fiddle in it. There is DINNER in it!", yes: "Grey hood, my case, no manners!", won: "Still in one piece. So is the pie. Have some of his.", lost: "Gone. I hope it is too salty.", off: "Forget the pie. RUN.",
    about: "Has carried an empty fiddle case for years. Well. Never entirely empty." },
  { kind: "shutter", name: "Half a Minute", who: "Mrs. Rosewater", color: "#ff8ac8", use: "Hold them off", task: "Keep them off the shutter",
    ask: "It jams every night at the same place. I need half a minute. Keep them off it.", yes: "I crank, you do that. Whatever that is.", won: "Shut. Take something from the shelf. Not the top shelf.", lost: "In they go. It is only stock. It is ALL stock.", off: "Oh no. Not him as well. We are closed.",
    about: "Sells everything one needs at three in the morning. Is open until somebody big comes." },
  { kind: "liar", name: "One of Them", who: "Mr. Loom", color: "#c39bff", use: "Hear them out", task: "One of them lies. Look at the ground, then ask the right one",
    ask: "One of these two has eaten my pie. Both say it was not them. I bake. I do not judge.", yes: "Look closely. I only ever look at dough.", won: "I KNEW it. I did not know it. Thank you.", lost: "She has never even liked pie. And now he has gone, with friends.", off: "Judge them another night. Go!",
    about: "Bakes at night, because then nobody asks when it will be ready. Somebody eats it at night, too." },
  { kind: "wire", name: "The Blue One", who: "Ohm", color: "#5af0ff", use: "Learn the order", task: "Step on the plates in the order they light up",
    ask: "Four plates, one order. The box shows it once. I had it on a note. The note is wet.", yes: "Watch. And do not step on the wrong one. I did. Twice.", won: "LIGHT! And look how surprised they are.", lost: "It is dark. We are used to dark. Dark is fine.", off: "Leave the box. Leave everything.",
    about: "Repairs the street by feeling. Has very straight hair for somebody in that trade. On one side." },
  { kind: "net", name: "Eight in a Net", who: "Mother Knott", color: "#a8e07a", use: "Try the net", task: "Lure them into the ring, step out, let go",
    ask: "I tie nets. Nobody ever tests them. Stand in the ring until it is full. Then step out of it.", yes: "Say when. And be out of it when you say it.", won: "It HOLDS. Eleven years I have been saying that.", lost: "Well. The net was all right.", off: "That one does not fit into my net.",
    about: "Ties nets with nothing in particular in mind. Now and then something in particular runs into one." },
  { kind: "bet", name: "Not a Scratch", who: "Lucky Lou", color: "#ff7a5a", use: "Take the bet", task: "Do not get hit",
    ask: "Twenty-five seconds without a scratch. You will not make it. I say that to everybody.", yes: "I have a very good feeling about this. For me.", won: "I never bet again. Same time tomorrow?", lost: "Ha! Keep your caps. I only wanted to be right for once.", off: "This does not count. Nobody counts THAT.",
    about: "Bets against everybody and pays up every time. It is the only thing one can rely on in this quarter." },
];
export const MISSION = Object.fromEntries(MISSIONS.map((m) => [m.kind, m])) as Record<MissionKind, MissionDef>;
export const MISSION_KINDS = MISSIONS.map((m) => m.kind);

/** The three cases of Mr. Loom. The one who says something the ground does not agree with is the one who lies. */
export type Case = { trace: "crumbs" | "wet" | "flour"; liar: string; other: string };
export const CASES: Case[] = [
  { trace: "crumbs", liar: "Pie? What pie? I do not even like crumbs.", other: "I only came because of the smell." },
  { trace: "wet", liar: "I have been standing here all night. Dry as a bone.", other: "I arrived a minute ago. On this side." },
  { trace: "flour", liar: "I never touched the counter. I never touch anything.", other: "I touched the counter. I was leaning on it." },
];
/** A parcel in four is not a parcel. It says so, if one listens. */
export const TICKING = { task: "It ticks. Throw it at somebody", use: "Throw it", say: "tick. tick. tick.", won: "He paid in advance. That should have told you something.", lost: "It was addressed to whoever carries it." };
export const FLEES = "FINE. Take it. It is mostly crust.";
/** The first door is never the right one. */
export const DOORS = { parcel: "A note on the door: we have moved. New lamp, still red.", walk: "This is not it. It is a very SIMILAR door." };
