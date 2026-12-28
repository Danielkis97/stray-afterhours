// The main goal in the town: how many of the thirteen strokes are home, whose is next and where. It stands under the name of
// the town as long as no story is pinned there. And the one sentence that tells a new face how this works.
import { goldStrokes, homeStrokes, keeperName, loose, nextStroke } from "../data/bell";
import { ALL_AWAKE } from "../core/edition";
import { dueChapter } from "../game/taletown";
import type { Profile } from "../game/loot";
import type { Note } from "../game/quests";
import { bellSprite } from "../gfx/bellart";
import { esc } from "./host";

/** What the line says: the count, and the next thing to do about it. */
export function goalOf(p: Profile): { count: string; next: string } {
  const home = homeStrokes(p), lying = loose(p), n = nextStroke(p), count = `${home.length} of 13 strokes home`;
  if (lying.length) return { count, next: `${lying.length === 1 ? "One lies" : `${lying.length} lie`} at the foot of the bell. Hang ${lying.length === 1 ? "it" : "them"} up.` };
  if (n) return { count, next: `Next: ${n.who}, ${n.where}` };
  const gold = goldStrokes(p), dull = home.find((q) => !gold.includes(q)); // counted, not taken from missing(): that one speaks of keepsakes first
  return { count: `The bell is whole · ${gold.length} of 13 gold`, next: !dull ? "Every stroke is gold. The hour is yours." : dull === 13 ? "Gold: beat yourself on a wound night" : `Gold: ${keeperName(dull)}, on a wound night` };
}
/** Somebody has the next chapter of the story to tell, and every stroke one has already hangs: then that comes first. */
export const wantsAWord = (p: Profile) => (loose(p).length ? null : dueChapter(p));
let shown = "";
/** Fills the line, or makes room for a pinned story. */
export function goalLine(p: Profile, pinned: boolean) {
  const el = document.getElementById("hub-goal"); if (!el) return; el.classList.toggle("hidden", pinned); if (pinned) return;
  const due = wantsAWord(p), g = due ? { count: goalOf(p).count, next: due.call } : goalOf(p), hung = homeStrokes(p).filter((n) => !loose(p).includes(n)), gold = goldStrokes(p), key = `${g.count}|${g.next}|${hung}|${gold}`; if (key === shown) return;
  const moved = !!shown; shown = key; el.innerHTML = `<img class="px" src="${bellSprite(11, { hung, gold }).img.toDataURL()}" alt=""/><span><small>${esc(g.count)}</small>${esc(g.next)}</span>`;
  if (moved) { el.classList.remove("new"); void el.offsetWidth; el.classList.add("new"); }
}
/** Said once in every new save, on the first steps through the town. */
export const firstWord: Note = { kind: "word", title: "Professor Molt", who: "curator", color: "#ffd25c", text: ALL_AWAKE ? "You live down here. Up top, one of my twelve Wakers goes out for you. Take the violet arch and bring the strokes home." : "You live down here. Up top, one of my Wakers goes out for you. Four are up, eight are still asleep. Take the violet arch and bring the strokes home." };
