// Everything a player would miss goes through here. What the browser refuses to write stays in memory and is read back
// from there, so nothing is lost while the page lives, and the game can say so instead of pretending.
const WHICH = "stray-night-slot"; // which of the three saves is played; missing means the first
class Store {
  private held = new Map<string, string | null>();
  /** Three saves lie side by side. The first keeps the names everything always had, the others hang their number behind each name. */
  slot = (() => { try { const n = Number(localStorage.getItem(WHICH)); return n === 2 || n === 3 ? n : 1; } catch { return 1; } })();
  name(key: string, slot = this.slot) { return slot === 1 ? key : `${key}.s${slot}`; }
  /** From now on another save is meant. False if the browser does not remember it; then nothing has changed. */
  use(slot: number) { if (this.closed || !this.raw(WHICH, slot === 1 ? null : String(slot))) return false; this.slot = slot; return true; }
  /** Another tab has the game now: this one only remembers, it writes nothing any more. */
  closed = false;
  onTrouble: (failing: boolean) => void = () => {};
  get failing() { return !this.closed && this.held.size > 0; }
  read(name: string, slot?: number): string | null {
    const key = this.name(name, slot), h = this.held.get(key); if (h !== undefined) return h;
    try { return localStorage.getItem(key); } catch { return null; }
  }
  write(key: string, value: string, slot?: number) { return this.put(this.name(key, slot), value); }
  remove(key: string, slot?: number) { return this.put(this.name(key, slot), null); }
  /** Tries again what could not be written; true when nothing is left over. */
  retry() {
    if (this.closed) return false;
    const was = this.held.size > 0;
    for (const [k, v] of [...this.held]) if (this.raw(k, v)) this.held.delete(k);
    if (was && !this.held.size) this.onTrouble(false);
    return !this.held.size;
  }
  /** Does this browser keep anything at all? */
  works() { try { const k = "stray-night-probe"; localStorage.setItem(k, "1"); const ok = localStorage.getItem(k) === "1"; localStorage.removeItem(k); return ok; } catch { return false; } }
  private raw(k: string, v: string | null) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); return true; } catch { return false; } }
  private put(k: string, v: string | null) {
    if (!this.closed && this.raw(k, v)) { this.held.delete(k); if (this.held.size) this.retry(); return true; }
    this.held.set(k, v);
    if (!this.closed) this.onTrouble(true);
    return false;
  }
}
export const kept = new Store();
