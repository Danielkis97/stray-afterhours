// The nine things on the shelf at the top of the town: one small painted thing per page, 20 x 20 pixels.
import { Pix } from "../gfx/pixel";

const INK = "#14101f";
type Tile = "gate" | "locker" | "mirror" | "codex" | "journal" | "passport" | "orders" | "trophies" | "settings" | "home" | "help";
const PAINT: Record<Tile, (p: Pix) => void> = {
  // the gate up: an arch of stone with the hour turning in it
  gate: (p) => {
    p.poly([[2, 19], [2, 8], [6, 2], [13, 2], [17, 8], [17, 19]], "#8a7ca8"); p.line(2, 8, 6, 2, "#d8ccf0"); p.hline(6, 2, 7, "#d8ccf0"); p.vline(2, 8, 11, "#b8a8d8"); p.vline(17, 9, 10, "#54486e"); p.rect(4, 12, 1, 1, "#54486e"); p.rect(15, 13, 1, 1, "#3e3456"); p.hline(2, 15, 3, "#5e5278"); p.hline(15, 11, 3, "#4a3e62");
    p.poly([[5, 19], [5, 9], [8, 5], [11, 5], [14, 9], [14, 19]], "#4a1e8a"); p.disc(9.5, 12, 4.4, "#7a3ad8"); p.disc(9.5, 12, 3, "#b47cff"); p.disc(9.5, 12, 1.6, "#f0dcff"); p.line(6, 9, 9, 7, "#d8a8ff"); p.line(13, 14, 10, 17, "#d8a8ff"); p.set(7, 16, "#ffffff"); p.set(12, 8, "#ffffff"); p.hline(5, 18, 10, "#2a0e58");
  },
  locker: (p) => {
    p.rect(3, 1, 14, 17, "#4a78c0"); p.vline(3, 1, 17, "#a8d0ff"); p.hline(3, 1, 14, "#a8d0ff"); p.vline(16, 2, 16, "#24407a"); p.vline(10, 2, 16, "#24407a"); p.vline(11, 2, 16, "#7aa8e8");
    for (const y of [4, 6, 8]) { p.hline(5, y, 4, "#1e3668"); p.hline(12, y, 3, "#1e3668"); } p.rect(8, 11, 1, 3, "#ffd25c"); p.rect(12, 11, 1, 3, "#ffd25c"); p.rect(5, 13, 2, 2, "#ff5a8a"); p.hline(3, 17, 14, "#1a2c5c"); p.rect(4, 18, 2, 1, "#1a2c5c"); p.rect(14, 18, 2, 1, "#1a2c5c");
  },
  mirror: (p) => {
    p.ellipse(9.5, 8.5, 7.6, 8.4, "#c8882a"); p.ellipse(9, 8, 7, 7.8, "#ffd25c"); p.ellipse(9.5, 8.5, 5.6, 6.4, "#3a6a9a"); p.ellipse(9, 8, 5, 5.8, "#8ad8f4"); p.poly([[6, 10], [10, 3], [12, 4], [8, 12]], "#d8f8ff"); p.set(12, 9, "#ffffff"); p.line(11, 12, 13, 9, "#5aa8d0");
    p.rect(8, 16, 4, 2, "#a8641e"); p.rect(5, 18, 10, 2, "#ffd25c"); p.hline(5, 19, 10, "#a8641e"); p.disc(9.5, 0.8, 1.4, "#ff5a8a");
  },
  codex: (p) => {
    p.poly([[2, 3], [15, 1], [18, 3], [18, 16], [15, 18], [2, 18]], "#4a2a8a"); p.rect(2, 3, 13, 14, "#8a4ae0"); p.vline(2, 3, 14, "#c89cff"); p.hline(2, 3, 13, "#c89cff"); p.rect(4, 3, 1, 14, "#5a2ea8"); p.poly([[15, 3], [17, 2], [17, 15], [15, 17]], "#f4ecd8"); p.vline(16, 3, 12, "#c8b898"); p.hline(3, 17, 13, "#f4ecd8");
    p.poly([[9, 5], [11, 8], [14, 9], [11, 11], [10, 15], [8, 11], [6, 9], [8, 8]], "#ffd25c"); p.disc(9.5, 9.5, 1.2, "#fff6d0");
  },
  journal: (p) => {
    p.rect(3, 2, 12, 16, "#2e5a7a"); p.rect(4, 2, 11, 15, "#f4e8c8"); p.vline(3, 2, 16, "#1c3a54"); p.vline(4, 2, 15, "#fffaf0"); for (const y of [6, 8, 10, 12]) p.hline(6, y, y === 12 ? 4 : 7, "#a89468"); p.rect(6, 3, 5, 2, "#c84a3a"); for (const y of [3, 6, 9, 12, 15]) p.rect(2, y, 2, 1, "#c8d0e4");
    p.line(10, 17, 17, 8, "#ffb02e", 2); p.line(11, 17, 18, 8, "#c8741a"); p.rect(16, 6, 3, 2, "#ff7a9a"); p.rect(9, 17, 2, 2, "#3a2a24");
  },
  passport: (p) => {
    p.rect(3, 1, 13, 18, "#6a1e34"); p.rect(3, 1, 12, 17, "#a83250"); p.vline(3, 1, 17, "#f07a90"); p.hline(3, 1, 12, "#f07a90"); p.vline(5, 2, 15, "#7e2440"); p.vline(15, 3, 15, "#f4e8c8"); p.hline(5, 18, 11, "#f4e8c8");
    p.poly([[10, 4], [12, 6], [13, 10], [14, 12], [6, 12], [7, 10], [8, 6]], "#ffd25c"); p.vline(8, 6, 5, "#fff2b0"); p.rect(9, 13, 2, 1, "#c8882a"); p.hline(7, 15, 6, "#ffd25c");
  },
  orders: (p) => {
    p.poly([[3, 3], [15, 3], [15, 16], [3, 16]], "#f4e4bc"); p.rect(2, 1, 15, 3, "#d8bc84"); p.hline(2, 1, 15, "#fff6dc"); p.rect(1, 1, 1, 3, "#8a6a3a"); p.rect(17, 1, 1, 3, "#8a6a3a"); p.rect(2, 16, 15, 3, "#c8a86c"); p.hline(2, 18, 15, "#8a6a3a"); p.rect(1, 16, 1, 3, "#8a6a3a"); p.rect(17, 16, 1, 3, "#8a6a3a");
    p.disc(8.5, 9, 4, "#5a3ab8"); p.disc(10, 8, 3.2, "#f4e4bc"); p.set(12, 7, "#c84a3a"); p.set(12, 11, "#c84a3a"); p.set(5, 13, "#a89468"); p.hline(6, 14, 7, "#a89468");
  },
  trophies: (p) => {
    p.ellipse(3.5, 6.5, 3, 3.6, "#c8882a"); p.ellipse(15.5, 6.5, 3, 3.6, "#c8882a"); p.ellipse(3.5, 6.5, 1.4, 2, "#000001"); p.ellipse(15.5, 6.5, 1.4, 2, "#000001"); p.poly([[3, 2], [16, 2], [15, 9], [12, 13], [7, 13], [4, 9]], "#ffc83a"); p.poly([[11, 2], [16, 2], [15, 9], [12, 13], [10, 13]], "#d8902a"); p.hline(3, 1, 14, "#fff2a8"); p.vline(5, 4, 5, "#fff2a8");
    p.rect(8, 13, 3, 2, "#c8882a"); p.rect(6, 15, 8, 1, "#ffc83a"); p.rect(5, 16, 10, 3, "#4a3466"); p.hline(5, 16, 10, "#8a6ab0"); p.poly([[9, 4], [10, 6], [12, 6], [10, 8], [11, 10], [9, 9], [8, 10], [8, 8], [7, 6], [9, 6]], "#fff6d8");
  },
  // the way home: the bell of the town
  home: (p) => {
    p.rect(8, 0, 4, 3, "#c8882a"); p.rect(9, 1, 2, 1, "#14101f"); p.poly([[6, 4], [13, 4], [15, 9], [16, 14], [18, 16], [1, 16], [3, 14], [4, 9]], "#e8a030"); p.poly([[6, 4], [8, 4], [7, 14], [5, 16], [1, 16], [3, 14], [4, 9]], "#ffe08a"); p.poly([[12, 4], [13, 4], [15, 9], [16, 14], [18, 16], [13, 16], [13, 9]], "#a8641e"); p.hline(4, 11, 12, "#a8641e"); p.hline(1, 16, 18, "#8a4a1e"); p.disc(9.5, 17.5, 1.9, "#8e98b8"); p.set(9, 17, "#e6eeff"); p.set(6, 7, "#ffffff");
  },
  // a lantern for whoever does not know the way
  help: (p) => {
    p.line(6, 4, 9, 0, "#8a94b4"); p.line(13, 4, 10, 0, "#8a94b4"); p.rect(5, 4, 10, 2, "#6a7494"); p.hline(5, 4, 10, "#c8d2ee"); p.rect(4, 6, 12, 10, "#ffb838"); p.rect(6, 7, 8, 8, "#ffe48a"); p.rect(8, 9, 4, 5, "#fffbe0"); p.vline(4, 6, 10, "#4a5272"); p.vline(15, 6, 10, "#4a5272"); p.rect(3, 16, 14, 3, "#6a7494"); p.hline(3, 16, 14, "#c8d2ee"); p.hline(3, 18, 14, "#3a4060");
    for (const [x, y] of [[8, 8], [9, 7], [10, 7], [11, 8], [11, 9], [10, 10], [9, 11], [9, 13]]) p.set(x, y, "#a8401c");
  },
  settings: (p) => {
    for (const [x, y, w, h] of [[8, 0, 4, 20], [0, 8, 20, 4]]) p.rect(x, y, w, h, "#8a94b4"); p.line(3, 3, 16, 16, "#8a94b4", 4); p.line(16, 3, 3, 16, "#8a94b4", 4); p.disc(9.5, 9.5, 7, "#a8b2d0"); p.disc(9, 9, 6, "#d0d8ee"); p.disc(9.5, 9.5, 5.4, "#a8b2d0"); p.disc(9.5, 9.5, 3.4, "#4a5272"); p.disc(9.5, 9.5, 2.4, "#1c1e34"); p.hline(8, 0, 4, "#e8eeff"); p.vline(0, 8, 4, "#e8eeff"); p.hline(8, 19, 4, "#5a6484"); p.vline(19, 8, 4, "#5a6484");
  },
};
const kept = new Map<Tile, string>();
export function tileArt(id: Tile): string {
  let u = kept.get(id); if (u) return u;
  const p = new Pix(22, 22), q = new Pix(20, 20); PAINT[id](q); for (let i = 0; i < q.data.length; i++) if (q.data[i] === 0xff010000) q.data[i] = 0;
  p.draw(q, 1, 1); p.outline(INK); kept.set(id, (u = p.url())); return u;
}
