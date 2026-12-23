// The last things that went wrong, for the report a player can copy. Addresses are cut down to file names.
const seen: string[] = [];
const words = (e: unknown) => (e instanceof Error ? e.stack && e.stack.includes(e.message) ? e.stack : `${e.name}: ${e.message}\n${e.stack ?? ""}` : String(e));
export const tidy = (t: string) => t.replace(/\b(?:https?|blob|file):\/\/[^\s)'"]*?([^\s/)'"?]*)(\?[^\s:)'"]*)?(?=[:\s)'"]|$)/g, "$1");
function note(e: unknown) { const t = tidy(words(e)).split("\n").slice(0, 7).join("\n"); if (seen[seen.length - 1] === t) return; seen.push(t); if (seen.length > 5) seen.shift(); }
if (typeof addEventListener === "function") {
  addEventListener("error", (e) => { if (e.error || e.message) note(e.error ?? e.message); });
  addEventListener("unhandledrejection", (e) => note(e.reason));
}
export const faultLines = () => (seen.length ? seen.join("\n---\n") : "Nothing noted.");
/** Runs one thing that must not take the rest down with it; what it throws still reaches the console and the report. */
export function safely(f: () => void) { try { f(); } catch (e) { reportError(e); } }
