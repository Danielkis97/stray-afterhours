// The small hours: what a level still brings when everything else is learned (rules 4). Levels have no end any more, so
// each of these can be taken again and again. None of them is a bigger number on a skill: each changes how something goes,
// and each time it is taken it adds a little less, so that a long night stays the night it was. Effects: game/smallhours.
export type HourId = "twice" | "fuse" | "brake" | "skin" | "sugar" | "chain" | "early" | "loud" | "snack" | "cold" | "arm" | "thirteen";
export type HourDef = {
  name: string; icon: number; color: string;
  /** where it leads to, and how many it takes to get half way there */ top: number; half: number;
  /** one line, up to 60 letters */ short: string;
  /** the number of the card, as it is read */ show: (k: number) => string;
  text: (k: number) => string;
};
const pct = (k: number) => `${Math.round(k * 100)}%`, sec = (k: number) => `${k.toFixed(1)}s`;
export const HOURS: Record<HourId, HourDef> = {
  twice: { name: "One More Time", icon: 29, color: "#c39bff", top: 0.3, half: 5, show: pct, short: "Now and then a skill goes off twice.", text: (k) => `Every skill has a ${pct(k)} chance to be ready again at once.` },
  fuse: { name: "Short Fuse", icon: 150, color: "#ffb04a", top: 0.3, half: 5, show: pct, short: "Some of the fallen go off among their own.", text: (k) => `${pct(k)} of those you beat blow up and hurt whoever stands next to them.` },
  brake: { name: "Skid Marks", icon: 9, color: "#ffd25c", top: 2.4, half: 3, show: sec, short: "A dash leaves everybody beside it with weak knees.", text: (k) => `Whoever you dash past is shoved aside and slowed for ${sec(k)}.` },
  skin: { name: "Second Skin", icon: 27, color: "#7ee08a", top: 0.7, half: 4, show: (k) => `+${k.toFixed(2)}s`, short: "After a hit nothing else gets you for a moment longer.", text: (k) => `After a hit you are safe for ${k.toFixed(2)} seconds longer.` },
  sugar: { name: "Sugar Rush", icon: 402, color: "#ff8ac8", top: 0.24, half: 4, show: (k) => `+${pct(k)}`, short: "Every gem you pick up makes you faster for a moment.", text: (k) => `Picking up a gem makes you ${pct(k)} faster for a second and a half.` },
  chain: { name: "Chain Letter", icon: 106, color: "#8cf05a", top: 0.8, half: 3, show: pct, short: "Fire and poison jump on when somebody falls.", text: (k) => `Whoever falls burning or poisoned passes it on to the next two, with a chance of ${pct(k)}.` },
  early: { name: "Early Bird", icon: 21, color: "#9ae8ff", top: 0.4, half: 6, show: (k) => `-${pct(k)}`, short: "Your ability is back sooner.", text: (k) => `Your ability is ready again ${pct(k)} sooner.` },
  loud: { name: "Loud Finish", icon: 132, color: "#ff8a5a", top: 0.5, half: 6, show: (k) => `+${pct(k)}`, short: "Your ultimate charges faster.", text: (k) => `Your ultimate charges ${pct(k)} faster.` },
  snack: { name: "Night Snack", icon: 407, color: "#ff7a8a", top: 12, half: 4, show: (k) => `+${k.toFixed(1)}`, short: "Every fiftieth fallen one leaves you something to eat.", text: (k) => `Every fiftieth one you beat gives you back ${k.toFixed(1)} health.` },
  cold: { name: "Cold Welcome", icon: 35, color: "#7ad8ff", top: 0.5, half: 4, show: pct, short: "Whoever has just come out of the dark is slow at first.", text: (k) => `Newcomers walk ${pct(k)} slower for their first three seconds.` },
  arm: { name: "Long Arm", icon: 25, color: "#ffe08a", top: 0.8, half: 5, show: (k) => `+${pct(k)}`, short: "Everything on the ground comes to you from further off.", text: (k) => `Gems and everything else come to you from ${pct(k)} further away.` },
  thirteen: { name: "The Thirteenth", icon: 156, color: "#fff0b0", top: 150, half: 4, show: (k) => String(Math.round(k)), short: "Every thirteenth one you beat rings the bell.", text: (k) => `Every thirteenth one you beat rings the bell: a ring for ${Math.round(k)} damage that throws the crowd back.` },
};
export const HOUR_IDS = Object.keys(HOURS) as HourId[];
/** What `n` of them are worth: half of the top after `half`, and never quite all of it. */
export const hourAt = (id: HourId, n: number) => (n > 0 ? (HOURS[id].top * n) / (n + HOURS[id].half) : 0);
