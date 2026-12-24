// Tollwork, one picture per slot (ui/itemart hangs them up as the seventh of each row), and the little plate that shows
// which works tick in a piece.
import type { Slot } from "../data/content";
import { TOLLWORK, WORKS } from "../data/works";
import type { Item } from "../game/types";
import type { Color, Pix } from "../gfx/pixel";
import { worksUrl } from "../gfx/bellart";

type Tones = { c: Color; l: Color; d: Color; dd: Color };
const B = "#d89a34", BL = "#ffe49a", BD = "#8a4a1e", DK = "#241a30", ST = "#c4cce0";
export const TOLL_ART: Record<Slot, (p: Pix, t: Tones) => void> = {
  hat: (p, t) => { // a belfry with a brim: pillars, a small bell, a roof
    p.poly([[4, 25], [28, 25], [31, 29], [1, 29]], t.c); p.hline(4, 25, 24, t.l); p.hline(2, 29, 28, t.dd); p.rect(7, 13, 18, 12, DK); p.rect(7, 13, 3, 12, t.c); p.vline(7, 13, 12, t.l); p.rect(22, 13, 3, 12, t.d); p.rect(6, 23, 20, 3, B); p.hline(6, 23, 20, BL);
    p.poly([[4, 13], [28, 13], [19, 4], [13, 4]], t.c); p.poly([[4, 13], [12, 13], [15, 4], [13, 4]], t.l); p.poly([[22, 13], [28, 13], [19, 4], [17, 4]], t.d); p.hline(4, 13, 25, t.dd); p.rect(15, 1, 2, 4, B); p.set(15, 1, BL);
    p.poly([[14, 15], [18, 15], [20, 21], [12, 21]], B); p.vline(13, 18, 3, BL); p.vline(14, 15, 5, BL); p.hline(12, 21, 9, BD); p.rect(15, 22, 2, 1, ST);
  },
  shades: (p, t) => { // two moth eyes with feelers
    for (const s of [0, 16]) { p.disc(8 + s, 18, 7.6, t.dd); p.disc(8 + s, 17.6, 7, t.c); p.disc(8 + s, 18, 5.4, "#3a1c5a"); for (let y = 13; y < 24; y += 2) for (let x = 3 + s + ((y >> 1) & 1); x < 14 + s; x += 2) if ((x - 8 - s) ** 2 + (y - 18) ** 2 < 26) p.set(x, y, (x + y) % 3 ? "#b48aff" : "#ffd27a"); p.disc(6 + s, 15.5, 1.6, "#ffffff"); }
    p.rect(14, 16, 4, 3, t.l); p.line(12, 11, 8, 4, B); p.line(20, 11, 24, 4, B); for (const [x, y] of [[7, 3], [6, 5], [9, 3], [25, 3], [26, 5], [23, 3]]) p.set(x, y, BL); p.hline(3, 11, 9, t.l); p.hline(20, 11, 9, t.l);
  },
  jacket: (p, t) => { // a long coat, thirteen brass buttons
    p.poly([[11, 3], [21, 3], [27, 8], [30, 20], [26, 21], [25, 31], [7, 31], [6, 21], [2, 20], [5, 8]], t.c); p.poly([[11, 3], [5, 8], [2, 20], [5, 21], [9, 10]], t.l); p.poly([[21, 3], [27, 8], [30, 20], [27, 21], [23, 10]], t.d); p.poly([[17, 6], [25, 9], [25, 31], [17, 31]], t.d);
    p.poly([[11, 3], [16, 9], [21, 3], [23, 8], [16, 14], [9, 8]], t.dd); p.poly([[12, 3], [16, 7], [20, 3]], "#f4ead2"); p.vline(16, 13, 18, t.dd); for (let i = 0; i < 5; i++) { p.set(13, 14 + i * 3, BL); p.set(12, 14 + i * 3, B); p.set(20, 14 + i * 3, BL); p.set(19, 14 + i * 3, B); } for (const y of [20, 25]) { p.rect(8, y, 3, 2, t.dd); p.rect(22, y, 3, 2, t.dd); } p.rect(5, 18, 3, 2, B); p.rect(25, 18, 3, 2, B); p.hline(7, 30, 18, t.dd);
  },
  kicks: (p, t) => { // soft boots, felt under the sole
    for (const [x, y] of [[13, 0], [1, 3]] as const) { p.poly([[x + 3, y + 3], [x + 11, y + 3], [x + 11, y + 14], [x + 17, y + 18], [x + 17, y + 23], [x + 2, y + 23]], x ? (x === 13 ? t.d : t.c) : t.c); p.poly([[x + 3, y + 3], [x + 6, y + 3], [x + 6, y + 23], [x + 2, y + 23]], x === 13 ? t.c : t.l); p.rect(x + 2, y + 2, 10, 3, "#f4ead2"); p.hline(x + 2, y + 4, 10, "#c8b48e"); p.rect(x + 1, y + 23, 17, 3, "#8a7a9a"); p.hline(x + 1, y + 23, 17, "#c0b0d0"); p.hline(x + 6, y + 9, 6, B); p.hline(x + 6, y + 12, 6, B); p.set(x + 6, y + 9, BL); p.set(x + 6, y + 12, BL); }
  },
  charm: (p, t) => { // a die that shows more than six
    p.vline(16, 0, 5, B); p.rect(14, 3, 5, 3, B); p.hline(14, 3, 5, BL); p.poly([[16, 5], [28, 11], [16, 17], [4, 11]], t.l); p.poly([[4, 11], [16, 17], [16, 31], [4, 24]], t.c); p.poly([[28, 11], [16, 17], [16, 31], [28, 24]], t.d); p.line(4, 11, 16, 17, "#ffffff"); p.line(16, 17, 28, 11, "#ffffff"); p.vline(16, 17, 13, t.l);
    for (const [x, y] of [[13, 9], [17, 8], [20, 11], [15, 12]]) p.rect(x, y, 2, 1, DK); for (const [x, y] of [[6, 14], [12, 17], [9, 19], [6, 21], [12, 25]]) p.rect(x, y, 2, 2, "#fff6d0"); for (const [x, y] of [[19, 18], [24, 15], [19, 25], [24, 22]]) p.rect(x, y, 2, 2, "#fff6d0");
  },
  gadget: (p, t) => { // the bell of a tram on its bracket, with a pull
    p.rect(3, 4, 5, 22, t.c); p.vline(3, 4, 22, t.l); p.vline(7, 4, 22, t.dd); p.rect(3, 6, 16, 4, t.c); p.hline(3, 6, 16, t.l); p.hline(3, 9, 16, t.dd); p.disc(5, 6, 1, B); p.disc(5, 23, 1, B); p.poly([[14, 10], [22, 10], [28, 21], [30, 24], [6, 24], [8, 21]], B); p.poly([[14, 10], [16, 10], [12, 23], [7, 23], [9, 20]], BL); p.poly([[21, 10], [22, 10], [28, 21], [30, 24], [25, 24]], BD); p.hline(6, 24, 25, BD); p.hline(8, 20, 20, BD); p.disc(18, 27, 2.6, ST); p.vline(24, 25, 6, "#c8402e"); p.disc(24, 30, 1.6, "#ff7a5a");
  },
};
export const TOLL_KEY = (s: Slot) => TOLLWORK[s].defId.split(".")[1];
/** What the works in a piece do, for the item card. */
export const worksLine = (it: Item) => { const w = it.works && WORKS[it.works]; return w ? `<p class="it-works" style="--w:${w.color}"><img src="${worksUrl(w.id)}" alt=""/><b>${w.name}</b> ${w.does}</p>` : ""; };
