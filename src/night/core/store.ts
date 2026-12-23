// Everything a player would miss goes through here. What the browser refuses to write stays in memory and is read back
// from there, so nothing is lost while the page lives, and the game can say so instead of pretending.
class Store {
  private held = new Map<string, string | null>();
  /** Another tab has the game now: this one only remembers, it writes nothing any more. */
  closed = false;
  onTrouble: (failing: boolean) => void = () => {};
  get failing() { return !this.closed && this.held.size > 0; }
  read(key: string): string | null {
    const h = this.held.get(key); if (h !== undefined) return h;
    try { return localStorage.getItem(key); } catch { return null; }
  }
  write(key: string, value: string) { return this.put(key, value); }
  remove(key: string) { return this.put(key, null); }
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
