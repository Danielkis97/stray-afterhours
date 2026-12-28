import type { ClassId } from "../data/content";
import type { Run } from "./run";

// Who beat you does not forget it either (rules 4): he is the first duel of the next nights, and says so. It ends when he
// is beaten, or after two nights in which he came for you. Kept in the profile, handed into a night by Run.remember.
export type Grudge = { id: ClassId; left: number };
export const NIGHTS = 2;
type Book = { nemesis?: Grudge };
/** Who comes back tonight: nobody holds a grudge against himself. */
export function whoComes(p: Book, classId: ClassId): ClassId | null { return p.nemesis && p.nemesis.left > 0 && p.nemesis.id !== classId ? p.nemesis.id : null; }
/** After a night. Returns what there is to say about it. */
export function settle(p: Book, run: Run, died: boolean): "new" | "again" | "beaten" | "over" | null {
  if (run.rules < 4 || run.indoors) return null;
  const by = died && run.lastHit === "rival" ? run.rivals.foe?.id : undefined, old = p.nemesis, came = !!old && run.rivals.remembered === old.id && run.rivals.fought.includes(old.id);
  if (old && came) {
    if (run.rivals.met.some((m) => m.id === old.id)) { delete p.nemesis; if (!by) return "beaten"; }
    else if (--old.left <= 0) { delete p.nemesis; if (!by || by === old.id) return "over"; }
    else if (!by || by === old.id) return "again";
  }
  if (!by) return null;
  p.nemesis = { id: by, left: NIGHTS }; return "new";
}
