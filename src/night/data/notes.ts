// Notes from below: what the people of the five floors left behind, one in every walled-off cell of The Depths.
// Read in the Codex once found. Story only: a run never knows which notes a player has.
export type Note = { floor: number; from: string; text: string };
const N = (floor: number, from: string, ...text: string[]): Note[] => text.map((t) => ({ floor, from, text: t }));
export const NOTES: Note[] = [
  ...N(0, "Night log, M. Vale, engineer",
    "The cistern is forty feet deep and the plans say thirty. I have measured twice. Somebody kept digging after we left.",
    "The water drops a hand's width every night and nobody up there is drinking it. I put my ear to the floor. It sounded like swallowing.",
    "I asked them to weld the lower gate shut. They sent me a key instead."),
  ...N(1, "Ledger of the Third Tunnel",
    "In: one door, green. One door, blue. One door, still warm. Out: nothing. We do not do out.",
    "The big one in the second hall wants more room for her children. We gave her the east tunnel. She never asked for the west one. She just has it now.",
    "Rule one: no digging towards the humming. Rule two: if you hear your name in it, it is not your name."),
  ...N(2, "Shift notes, pressure room",
    "To whoever reads the gauges after me: the needle is painted on. The real one is behind it. Do not look at the real one.",
    "Pipe nine runs warm and leads nowhere. I followed it for an hour. It leads nowhere on purpose.",
    "The foreman says the steam is only steam. The foreman has not blinked since Tuesday."),
  ...N(3, "Guest book of the bath house",
    "Lovely warm water, friendly staff, would come again. Below it, in the same hand: I came again. I cannot find the door.",
    "We were eleven when we got in and twelve when we dried off. Nobody wants to be the one to count again.",
    "Last page. The sea came up through the drains tonight. It was very polite about it."),
  ...N(4, "Driver's card, car 404",
    "Left Night Plaza at 1:12 with nineteen passengers. Next stop 1:16. It is now 1:16 for the third time.",
    "The passengers have stopped asking. They look out of the windows as if there were something to see. There is. I would rather not write it down.",
    "The end of the line is a gate with a chain on it. Something on the other side knows the timetable. It knocks when we are late."),
];
export const NOTE_PLACES = ["The Cistern", "Rat Warrens", "Old Mains", "The Outfall", "Lost Line"];
/** The note a cell on this floor holds for someone who has read these: the floor's own first, then whatever is still missing. */
export function nextNote(read: readonly number[], floor: number): number {
  const open = NOTES.map((_, i) => i).filter((i) => !read.includes(i));
  return open.find((i) => NOTES[i].floor === floor % 5) ?? open[0] ?? -1;
}
