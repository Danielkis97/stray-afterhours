// What the people behind the counters have heard. Once after every run each of them says something about it; after that
// they go back to their own lines, one per visit, and never change it while somebody is still reading.
import { CLASSES, CLASS_IDS, ENEMIES, type ClassId } from "../data/content";
import type { NpcId } from "../data/npcs";
import { isUnlocked, type Profile } from "./loot";
import { nearest } from "./wake";

export type Gates = { depths: boolean; tower: boolean; need: number };
const foe = (k?: string) => (k === "rival" ? "One of your own kind" : ENEMIES[k as keyof typeof ENEMIES]?.name);
const plural = (n: number, one: string, many = one + "s") => `${n.toLocaleString("en")} ${n === 1 ? one : many}`;

/** The first thing a keeper has to say after the last run, or null when nothing worth a word has happened. */
export function heard(p: Profile, id: NpcId, g: Gates): string | null {
  const h = p.history?.[0], who = h && CLASSES[h.cls as ClassId]?.title, by = h?.how === "died" ? foe(h.by) : undefined, home = h?.how === "extracted" || h?.how === "won", mats = Object.values(p.materials ?? {}).reduce((a, b) => a + (b ?? 0), 0);
  if (!h) return FIRST[id];
  switch (id) {
    case "merchant":
      if (by) return `${by}, was it? I have something against that, sugar. I also have it for sale.`;
      if (p.caps >= 600) return `${plural(p.caps, "cap")}. I can hear you coming from the bridge, sugar.`;
      return h.how === "extracted" && !h.depths && !h.tower ? "You made the van. People who make the van have pockets. Come closer." : null;
    case "fixer":
      if (h.tower) return `Floor ${h.tower} of the Tower. I have no paper for that. I will print some.`;
      if (h.depths) return "You smell of the Depths. I pay extra for people who come back smelling like that. Not much extra.";
      return home ? `Wave ${h.wave} and home before the bell. Clean work. I dislike how much I like it.` : `Wave ${h.wave}. Written down, stamped, forgiven.`;
    case "barber": return who ? `I saw you up there as ${who}. Good shoulders. The hair, we can talk about.` : null;
    case "gatekeeper":
      if (h.tower) return `Floor ${h.tower}. Did you meet yourself? Don't tell me what you said.`;
      if (h.depths && home) return "Back out of the left gate, and on your own feet. That is two more than most.";
      if (!g.depths) return `${g.need} waves, I said. You have ${p.bestWave}. The bar is heavy and I am patient.`;
      return g.tower ? "Both gates are open. In all my years I never had to choose which one to look at." : "Left gate is up. The right one still wants a stroke of the bell.";
    case "curator": { const n = CLASS_IDS.filter((c) => isUnlocked(p, c)).length; const q = n < CLASS_IDS.length ? nearest(p, g) : null; if (q && q.share >= 0.6) return `${n} of twelve awake. ${CLASSES[q.who].title} twitched while I was dusting. I pretended not to see it.`;
      if (n < CLASS_IDS.length) return `${n} of twelve awake. The others twitch when you walk past. I pretend not to see it.`;
      if (who && by) return `The statue of ${who} has a new scratch. ${by}, by the look of it. I am leaving it in. It is history now.`;
      return who && home ? `${who} came home on their own two feet. I turned that plinth half a step into the light.` : "All twelve awake. I have nothing left to dust but myself."; }
    case "tinker": return mats >= 20 ? "I can smell the scrap on you from here. Put it on the table before it starts to sing by itself." : by ? `${by} left teeth marks in your gear. I can take them out. Or make them part of the pattern.` : null;
    case "banker": return p.unseen > 0 ? `${plural(p.unseen, "new thing")} in your locker. I counted twice. I always count twice.` : by ? "Your bag stayed up there. The locker is dry, the locks hold, and I am sorry. In that order." : null;
  }
}
const FIRST: Record<NpcId, string | null> = {
  merchant: "New face. Look all you want, sugar. Looking is the last free thing in Lowbell.", fixer: "Never seen your name on my board. Go up, come back, and I will spell it right.", barber: null,
  gatekeeper: "You haven't been up top yet. Start there. The violet arch, not these two.", curator: "You live down here. Up there a Waker goes out for you. The warm statue is tonight's. Touch another, if you like.", tinker: null, banker: "An empty locker is a promise. I keep promises behind steel.",
};
