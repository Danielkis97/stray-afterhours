// What the keepers say when they come (the name card), and what the radio says the wave before. Words only. Which line it
// is gets drawn by the picture, never by the night, and never the same one twice in a row (ui/keepercard).
import type { EnemyKind } from "./content";

export type Entrance = { say: string[]; /** on the radio, a wave before he comes */ radio: string[] };
export const ENTRANCES: Partial<Record<EnemyKind, Entrance>> = {
  ratking: { say: ["I was told there would be cheese. There is only you.", "I won this city at dice. The dice were mine.", "Kneel. Or sit. The floor is wet anyway.", "You look like somebody who shares. Share."],
    radio: ["Every cheese in the harbour has left tonight. On foot.", "Somebody with a crown is asking for the way. We said left."] },
  dogcatcher: { say: ["Name. Species. Reason for being awake.", "I have a form for this. I have a net for those without one.", "My shift ended years ago. Nobody came to tell me.", "Sit. Stay. It never works, but one has to say it."],
    radio: ["A green van is asking dogs for their papers.", "If somebody whistles for you tonight, you are not that dog."] },
  fatcat: { say: ["I do not fight. I have people for that. They quit.", "Everything has a price. You are on sale.", "Time is money. I charge for both.", "My lawyer says I must not say this: boo."],
    radio: ["If you find a gold coin on the street tonight, put it back.", "A very long car has been turning round for ten minutes."] },
  gatorking: { say: ["You flushed. I remember the shoes.", "I brushed. All eighty. For you.", "Do you have a bathtub? Do you still need it?", "It was warm down there. Somebody pays for that."],
    radio: ["The drains are humming. All of them. The same song.", "Do not feed the puddle on the corner. It is looking."] },
  pigeonqueen: { say: ["One does not feed us bread. One feeds us respect. And bread.", "That statue is mine. You will do nicely as well.", "I was invited. By me.", "Look up. No, do not. Too late."],
    radio: ["Keep your hats on. She is out, and she has eaten.", "The statues are nervous tonight."] },
  silverback: { say: ["Disperse! Both of you! ... All right, you.", "This street is peaceful. I will make sure of it.", "I did not bring a loudspeaker. I never do.", "You are a crowd of one. That is one too many."],
    radio: ["Would the riot please come back? The riot squad is here.", "Heavy boots on the main road. One pair. Very heavy."] },
  madamenine: { say: ["Eight funerals, dear. I have time for one more.", "I died in this street once. Lovely evening.", "Boo. I know. But it is a tradition.", "Do come closer. I am hardly here."],
    radio: ["Nine candles are burning on the wall. Nobody lit them.", "If a lady walks through you tonight, say good evening."] },
  scrapjaw: { say: ["WOOF. Error. WOOF.", "Warranty: over. Owner: over. Dog: ready.", "Please keep your hands inside the crusher.", "Somebody threw away a toaster. The toaster remembers."],
    radio: ["Lock up your bicycles. Something needs parts.", "The junkyard has got up and gone for a walk."] },
  mothmother: { say: ["Is that a lamp? Is THAT a lamp? Are you a lamp?", "I only wanted the one. That was a thousand lamps ago.", "You glow a little. Do not take it personally.", "Leave it on, dear. I will be done in a moment."],
    radio: ["The lamps are going out, one by one. Somebody is chewing.", "Keep your curtains shut. She only wants to look. She says."] },
  landlord: { say: ["My street. My night. Your rent.", "I have the keys to every door. You have a cat flap.", "There were complaints about the noise. You are the noise.", "Sign here. And here. And then lie down."],
    radio: ["To all tenants: he is coming round in person. Do not be at home.", "Every letterbox in Lowbell has just closed itself."] },
  broodmother: { say: ["Quiet. They are asleep. All four hundred.", "You are thin. Come here. I will not say why.", "Wipe your feet. This is a nursery."], radio: [] },
  winder: { say: ["You are late. You always are.", "Stand still. I lost count once. That was a bad year.", "One more turn. Then I have time for you."], radio: [] },
};
/** For two at once: nobody says a name before both are here. */
export const RADIO_TWO = ["Two shadows on the main road. They are arguing about who goes first.", "Tonight they come in pairs. Like shoes. Worse.", "One of them would have been enough. Nobody asked us."];
/** How a card and the list of the bestiary say when somebody comes. */
export const comesText = (k: EnemyKind) => (k === "landlord" ? "The last one up top, on wave 50" : "Comes up top every night, never at the same time");
