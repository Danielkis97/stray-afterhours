// The three saves on the title: who sleeps in which bed. One is taken up at a time; the bell behind it hangs as full as the
// save says. Emptying a bed asks twice, and as long as the title is up it can be undone.
import { Pix } from "../gfx/pixel";
import { bustPix } from "../gfx/walker_bust";
import type { Look } from "../gfx/walker";
import { kept } from "../core/store";
import { clockText, peek, unwipe, wipe, type SlotInfo } from "../game/saves";

const INK = "#14101f", pics = new Map<string, string>(), gone = new Map<number, Map<string, string>>(), faces = new WeakMap<object, string>();
function pic(id: "bed" | "torn" | "bin" | "back" | "bell"): string {
  let u = pics.get(id); if (u) return u;
  const big = id === "bed" || id === "torn", p = big ? new Pix(48, 48) : new Pix(13, 13);
  if (id === "bed") {
    // a made bed seen from its foot, the blanket turned back, moonlight on it from the left
    p.rect(8, 11, 32, 14, "#4a3a6e"); p.rect(8, 11, 32, 2, "#7a64a4"); p.rect(8, 13, 2, 12, "#6a5694"); p.disc(8.5, 10, 2.4, "#c8a050"); p.disc(39.5, 10, 2.4, "#8a6a34"); p.set(8, 9, "#ffe08a");
    p.rect(12, 16, 24, 8, "#d8d0ee"); p.rect(12, 16, 24, 2, "#f4f0ff"); p.rect(33, 18, 3, 6, "#a89cc8"); p.hline(18, 20, 9, "#b8aed8"); p.hline(20, 21, 6, "#b8aed8");
    p.poly([[9, 23], [39, 23], [42, 38], [6, 38]], "#5a4a9a"); p.poly([[9, 23], [39, 23], [40, 28], [8, 28]], "#efe8ff"); p.poly([[33, 23], [39, 23], [40, 28], [34, 28]], "#b4a8d6"); p.hline(8, 28, 33, "#3c2f70");
    p.poly([[8, 29], [20, 29], [18, 38], [6, 38]], "#6e5cb2"); p.poly([[35, 29], [40, 29], [42, 38], [37, 38]], "#43367c"); for (const [x, y] of [[14, 33], [24, 32], [33, 34], [19, 36], [29, 36]]) p.rect(x, y, 2, 2, "#8f7ed0");
    p.rect(5, 38, 38, 3, "#6a4a2c"); p.hline(5, 38, 38, "#a87a48"); p.rect(6, 41, 3, 4, "#4a3220"); p.rect(39, 41, 3, 4, "#4a3220");
  } else if (id === "torn") {
    p.poly([[11, 8], [35, 8], [36, 40], [30, 37], [25, 41], [19, 37], [12, 40]], "#cfc2a4"); p.poly([[11, 8], [35, 8], [35, 11], [11, 11]], "#efe4c8"); p.poly([[24, 8], [27, 14], [23, 19], [28, 26], [25, 8]], "#14101f"); for (let i = 0; i < 5; i++) { p.hline(15, 15 + i * 4, 7, "#8a7a5c"); p.hline(29, 15 + i * 4, 4, "#8a7a5c"); }
  } else if (id === "bin") {
    p.rect(5, 1, 3, 1, "#e8dcff"); p.rect(2, 2, 9, 2, "#e8dcff"); p.rect(3, 4, 7, 8, "#b4a4dc"); for (const x of [4, 6, 8]) p.vline(x, 5, 6, "#4a3a74"); p.vline(9, 4, 8, "#8474b0");
  } else if (id === "back") {
    p.rect(4, 3, 5, 2, "#ffe08a"); p.rect(8, 4, 2, 5, "#ffe08a"); p.rect(4, 8, 5, 2, "#ffe08a"); p.poly([[1, 4], [4, 1], [4, 7]], "#ffe08a");
  } else {
    p.rect(5, 1, 3, 1, "#a8641e"); p.poly([[4, 2], [8, 2], [9, 6], [11, 10], [1, 10], [3, 6]], "#e8a030"); p.poly([[4, 2], [5, 2], [4, 8], [3, 10], [1, 10], [3, 6]], "#ffe08a"); p.poly([[8, 2], [9, 6], [11, 10], [8, 10]], "#a8641e"); p.rect(5, 11, 3, 1, "#c8882a");
  }
  if (big) p.outline(INK); pics.set(id, (u = p.url())); return u;
}
const face = (look: object) => { let u = faces.get(look); if (!u) faces.set(look, (u = bustPix(look as Look).url())); return u; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const says = (i: SlotInfo): [string, string, string] => i.state === "empty" ? ["Empty bed", "a new night", ""] : i.state === "torn" ? ["A torn page", "cannot be read", ""] : [i.state === "new" ? "No face yet" : i.name, `${i.home.length} of 13`, clockText(i.played)];

/** The row of beds. `kept.slot` is the one that is taken. */
export function slotRow(again = false): string {
  return `<div class="saves${again ? " still" : ""}" role="group" aria-label="Three saves">${[1, 2, 3].map((n) => {
    const i = peek(n), on = n === kept.slot, [name, home, time] = says(i), art = i.state === "torn" ? pic("torn") : i.look ? face(i.look) : pic("bed"), undo = i.state === "empty" && gone.has(n);
    const tool = undo ? `<button class="save-tool" data-undo="${n}" aria-label="Bring it back"><img class="px" src="${pic("back")}" alt=""/><span>Bring it back</span></button>` : on && i.state !== "empty" ? `<button class="save-tool" data-wipe="${n}" aria-label="Delete this save"><img class="px" src="${pic("bin")}" alt=""/></button>` : "";
    return `<div class="save${on ? " on" : ""}${i.state === "empty" ? " empty" : ""}"><button class="save-slot" data-slot="${n}" aria-pressed="${on}" aria-label="Save ${n}: ${esc(name)}, ${home}${i.state === "ok" ? " strokes home" : ""}${time ? `, ${time}` : ""}${i.night ? ", a night is still open" : ""}"><i><img class="px" src="${art}" alt=""/></i><b>${esc(name)}</b><em>${i.state === "ok" || i.state === "new" ? `<img class="px" src="${pic("bell")}" alt=""/>` : ""}${home}</em><span>${time || "&nbsp;"}</span></button>${tool}</div>`;
  }).join("")}</div>`;
}
/** `change` is called once another save, or none, lies in the chosen slot; `fresh` when there is nothing in it. */
export function bindSlots(root: ParentNode, change: (fresh: boolean) => void, refused: () => void) {
  root.querySelectorAll<HTMLElement>("[data-slot]").forEach((b) => (b.onclick = () => { const n = Number(b.dataset.slot); if (n === kept.slot) { document.getElementById("wake")?.focus(); return; } if (!kept.use(n)) refused(); else change(peek(n).state === "empty"); }));
  root.querySelectorAll<HTMLElement>("[data-undo]").forEach((b) => (b.onclick = () => { const n = Number(b.dataset.undo), was = gone.get(n)!; if (!kept.use(n)) { refused(); return; } unwipe(n, was); gone.delete(n); change(false); }));
  const bin = root.querySelector<HTMLElement>("[data-wipe]"), html = bin?.innerHTML ?? ""; if (!bin) return;
  // The second half of a double click does not count as the answer, and looking away takes the question back.
  bin.onclick = (e) => { if (bin.classList.contains("sure")) { if (e.detail < 2) { const n = Number(bin.dataset.wipe); gone.set(n, wipe(n)); change(true); } return; } bin.classList.add("sure"); bin.innerHTML = `<span>Delete for good?<b>Click again</b></span>`; };
  bin.onblur = () => { if (!bin.isConnected) return; bin.classList.remove("sure"); bin.innerHTML = html; };
}
