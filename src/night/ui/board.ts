// Static's contract board: three papers on cork, each with a picture of the job, how far tonight got and a stamp.
import { NAMED_NPCS } from "../data/npcs";
import { claimContract, contractState, dayKey, type Contract } from "../game/town";
import type { Profile } from "../game/loot";
import type { ClassId } from "../data/content";
import { foeFace } from "../gfx/enemies";
import { vanSprite } from "../gfx/fx";
import { speciesAtlas } from "../gfx/species";
import { mix } from "../gfx/pixel";
import { bulb, INK, metal, paper, pin, wood } from "./decor";
import { $$, $1, esc, type Host } from "./host";
import { burst, keep, raise, sew, speck, type Paint, type Room } from "./stage";

type Job = Contract & { done: boolean; claimed: boolean };
let line = "";
const PAID = ["Clean work. We never met.", "Paid in full. Don't spend it all on hats.", "The client says thanks. The client says nothing else."];
const pick = (l: string[]) => l[Math.floor(Math.random() * l.length)];

/** How far today's best run got with a job: [reached, needed, in words]. */
function standing(p: Profile, c: Job): [number, number, string] {
  const today = (p.history ?? []).filter((h) => new Date(h.at).toISOString().slice(0, 10) === dayKey()), most = (l: number[]) => Math.max(0, ...l), up = today.filter((h) => !h.depths && !h.tower);
  if (c.done) return [c.n, c.n, "Job done"];
  if (c.kind === "kills") { const n = Math.min(c.n, most(today.map((h) => h.kills))); return [n, c.n, n ? `Best today: ${n} of ${c.n}` : "Not started today"]; }
  if (c.kind === "wave" || c.kind === "species") { const n = Math.min(c.n, most(up.filter((h) => c.kind === "wave" || h.cls === c.sp).map((h) => h.wave))); return [n, c.n, n ? `Best today: wave ${n} of ${c.n}` : "Not started today"]; }
  return [0, 1, c.kind === "extract" ? "The van comes after every keeper" : "One comes every five waves or so"];
}

// A snapshot of the job, painted on the paper.
function shot(r: Room, kind: string, arg: string) {
  const w = r.w, h = r.h, g = h - 11, sky = ["#2a2660", "#3a3078", "#54408c", "#7a5296", "#a8648e"];
  r.rect(0, 0, w, h, INK); for (let i = 0; i < 5; i++) r.rect(1, 1 + Math.floor((i * (g - 1)) / 5), w - 2, Math.ceil((g - 1) / 5), sky[i]);
  for (let i = 0; i < 9; i++) r.rect(3 + Math.floor(speck(i, 4) * (w - 6)), 2 + Math.floor(speck(i, 8) * 12), 1, 1, "#d8d0ff");
  for (let x = 1, i = 0; x < w - 1; i++) { const bw = 8 + Math.floor(speck(i, 2) * 9), bh = 10 + Math.floor(speck(i, 6) * 17), b = Math.min(bw, w - 1 - x); r.rect(x, g - bh, b, bh, i & 1 ? "#241d4a" : "#2c2458"); for (let y = g - bh + 3; y < g - 3; y += 5) for (let q = x + 2; q < x + b - 2; q += 4) if (speck(q, y + i) > 0.55) r.rect(q, y, 2, 2, speck(q, y) > 0.5 ? "#ffcf6a" : "#8af0e0"); x += bw + 1; }
  r.tex("cobble", "#5a5080", 1, g, w - 2, h - g - 1, 0.5); r.rect(1, g, w - 2, 1, "#8a7ab0"); const m = w >> 1;
  const stand = (img: HTMLCanvasElement, x: number, up = 0) => { const d = r.c, y = h - 4 - img.height + up; r.shade(x - img.width * 0.3, h - 6, img.width * 0.6, 3, 0.45); d.save(); d.beginPath(); d.rect(1, 1, w - 2, h - 2); d.clip(); d.drawImage(img, Math.round(x - img.width / 2), y); d.restore(); };
  if (kind === "extract") { const v = vanSprite(0); r.shade(m - 24, h - 7, 48, 4, 0.5); r.sprite(v.img, m - v.ax, h - 6 - v.ay); }
  else if (kind === "species") stand(speciesAtlas(arg as ClassId).portrait, m, 3);
  else if (kind === "boss") { const f = foeFace("ratking"), d = f.getContext("2d")!.getImageData(0, 0, f.width, f.height).data; let t = 0; while (t < f.height && !d.subarray(t * f.width * 4, (t + 1) * f.width * 4).some((v) => v)) t++; stand(f, m, Math.max(0, f.height - t - h + 8)); }
  else if (kind === "kills") for (const [i, x] of [[0, 0.16], [1, 0.84], [2, 0.36], [3, 0.66], [4, 0.5]] as const) stand(foeFace((["rat", "bandit", "rat", "possum", "bruiser"] as const)[i]), w * x);
  else { r.rect(m - 9, 4, 18, 18, "#ffe9b0"); r.rect(m - 11, 7, 22, 12, "#ffe9b0"); r.rect(m - 7, 3, 14, 20, "#ffe9b0"); r.rect(m + 2, 8, 4, 3, "#e0b87a"); r.rect(m - 6, 14, 5, 4, "#e0b87a"); for (const x of [0.14, 0.3, 0.5, 0.7, 0.88]) stand(foeFace("rat"), w * x); }
}
sew("shot", (r, _seed, arg) => { const [kind, sp] = arg.split("."); shot(r, kind, sp); });
sew("job", (r, seed) => { paper(r, 0, 3, r.w, r.h - 3, seed, ["#efe4c8", "#f4ecd8", "#e8dcc0"][seed % 3]); pin(r, (r.w >> 1) - 3, 0, ["#e84a5a", "#4ac0ff", "#ffc23a"][seed % 3]); });
sew("bar", (r, _s, arg) => { const [a, b] = arg.split("/").map(Number), n = Math.round((r.w - 4) * Math.min(1, a / b)); r.rect(0, 0, r.w, r.h, INK); r.rect(1, 1, r.w - 2, r.h - 2, "#c4b48e"); if (n) { r.rect(2, 2, n, r.h - 4, a >= b ? "#2f8a4a" : "#c8782a"); r.rect(2, 2, n, 1, a >= b ? "#7ee08a" : "#ffc26a"); } for (let x = 2 + Math.round((r.w - 4) / 5); x < r.w - 4; x += Math.round((r.w - 4) / 5)) r.rect(x, 2, 1, r.h - 4, "#0c081666"); });

const scene: Paint = (r, at, { tall }) => {
  const W = r.w, H = r.h, sign = at(".stn-sign")!, who = at(".stn-who")!, c = at(".contracts")!;
  r.tex("brick", "#5a4a86", 0, 0, W, H, 0.5); r.shade(0, 0, W, H, 0.12);
  const bx = c.x - (tall ? 3 : 8), by = c.y - (tall ? 3 : 8), bw = Math.min(W, c.x + c.w + (tall ? 3 : 8)) - bx, bh = c.h + (tall ? 6 : 16);
  r.shade(bx + 3, by + 4, bw, bh, 0.5); r.rect(bx - 1, by - 1, bw + 2, bh + 2, INK); r.rect(bx, by, bw, bh, "#8a5a38");
  const f = tall ? 4 : 6; r.beam(bx, by, bw, f, "#9a6640"); r.beam(bx, by + bh - f, bw, f, "#8a5838"); r.post(bx, by + f, f, bh - f * 2, "#94603c"); r.post(bx + bw - f, by + f, f, bh - f * 2, "#845434");
  const ix = bx + f, iy = by + f, iw = bw - f * 2, ih = bh - f * 2; r.rect(ix, iy, iw, ih, "#c08a54");
  for (let i = 0; i < (iw * ih) / 14; i++) { const x = ix + Math.floor(speck(i, 1) * (iw - 2)), y = iy + Math.floor(speck(i, 2) * (ih - 1)), q = speck(i, 3); r.rect(x, y, q > 0.7 ? 2 : 1, 1, q > 0.5 ? "#a87242" : q > 0.2 ? "#d8a268" : "#7a4e2e"); }
  r.shade(ix, iy, iw, 3, 0.4); r.shade(ix, iy, 2, ih, 0.3);
  if (!tall) {
    // Old scraps, photographs and the red thread that holds the case together.
    const jobs = $$(".contract").map((e) => at(e)!), pins = jobs.map((j) => [j.x + (j.w >> 1), j.y + 3]);
    for (let i = 0; i < 9; i++) { const x = ix + 6 + Math.floor(speck(i, 21) * (iw - 34)), y = iy + 5 + Math.floor(((i * 0.37) % 1) * (ih - 26)), q = speck(i, 23); if (q > 0.55) { r.shade(x + 1, y + 2, 17, 19, 0.35); r.rect(x, y, 17, 19, "#e8e2d4"); r.rect(x + 2, y + 2, 13, 11, ["#3a5a7a", "#6a3a5a", "#3a6a5a"][i % 3]); r.rect(x + 6, y + 5, 5, 8, "#1a1428"); r.rect(x + 7, y + 3, 3, 3, "#1a1428"); } else { const col = ["#ffe07a", "#9ae0c8", "#ffb0a0"][i % 3]; r.shade(x + 1, y + 2, 20, 14, 0.35); r.rect(x, y, 20, 14, col); for (let l = 0; l < 3; l++) r.rect(x + 3, y + 4 + l * 3, 13 - l * 3, 1, mix(col, "#2a1430", 0.55)); } r.rect(x + 8, y - 1, 3, 3, "#e84a5a"); }
    for (let i = 1; i < pins.length; i++) { const [ax, ay] = pins[i - 1], [cx, cy] = pins[i]; for (let x = ax; x <= cx; x++) { const t = (x - ax) / (cx - ax), y = Math.round(ay + (cy - ay) * t + Math.sin(t * Math.PI) * 5); r.rect(x, y, 1, 1, "#d8283a"); r.rect(x, y + 1, 1, 1, "#5a101c"); } }
    for (const j of jobs) r.shade(j.x + 3, j.y + 6, j.w, j.h - 3, 0.42);
    // Static's corner: a stack of crates to lean on, and the pavement.
    const top = who.y + who.h; r.tex("cobble", "#6a6284", 0, H - 14, W, 14, 0.5); r.shade(0, H - 14, W, 4, 0.5); wood(r, 0, top - 2, who.x + who.w + 1, 9, 5, "#a87048"); r.boards(3, top + 7, who.x + who.w - 5, H - top - 15, "#6a4a48", 13, true, 6); r.shade(3, top + 7, who.x + who.w - 5, 6, 0.45); r.post(3, top + 7, 5, H - top - 13, "#7a5648"); r.post(who.x + who.w - 7, top + 7, 5, H - top - 13, "#5e4038");
  }
  metal(r, sign.x, sign.y, sign.w, sign.h, "#3a5a5e"); if (!tall) for (const x of [sign.x + 10, sign.x + sign.w - 12]) r.rect(x, 0, 2, sign.y + 1, "#14101e");
  const lamps = tall ? [] : [who.x + 14, c.x + Math.round(c.w * 0.3), c.x + Math.round(c.w * 0.8)];
  r.light("#4c4488", tall ? [{ x: W * 0.5, y: sign.y + 40, r: 190, col: "#ffc890", a: 0.85 }, { x: W * 0.5, y: H * 0.7, r: 230, col: "#ffb87a", a: 0.7 }] : [{ x: 50, y: who.y + 34, r: 120, col: "#9affb0", a: 0.55 }, ...lamps.slice(1).map((x) => ({ x, y: c.y - 2, r: 185, ry: 190, col: "#ffca88", a: 0.95 })), { x: c.x + c.w * 0.55, y: H * 0.7, r: 230, ry: 130, col: "#ffb87a", a: 0.6 }, { x: 40, y: H - 40, r: 120, col: "#ffb070", a: 0.6 }]);
  for (const x of lamps.slice(1)) if (x < sign.x - 10 || x > sign.x + sign.w + 10) bulb(r, x, 0, c.y - 20, "#4a5a7a");
};

export function openContracts(h: Host, say?: string) {
  const p = h.load(), list: Job[] = contractState(p), n = NAMED_NPCS.fixer, first = !$1(".stn-board"); if (say || !line || first) line = say ?? pick(n.lines);
  h.overlay(`<div class="stn stn-board"><header class="stn-sign" data-set><h2>Contract Board</h2><small>Three jobs a day · new ones at midnight UTC</small></header>
    <div class="stn-who small" data-who="fixer" data-set></div><div class="stn-say" data-dress="paper:7"><b>${esc(n.name)}</b><q>${esc(line)}</q></div>
    <div class="contracts" data-set data-scroll="jobs">${list.map((c, i) => { const [a, b, words] = standing(p, c), open = c.done && !c.claimed;
      return `<article class="contract on-paper${c.claimed ? " claimed" : c.done ? " done" : ""}" data-dress="job:${i}" data-set><i class="shot" data-dress="shot:0:${c.kind}.${c.sp ?? ""}"></i><h3>${esc(c.text)}</h3>
        <div class="c-far"><i class="c-bar" data-dress="bar:0:${a}/${b}"></i><small>${words}</small></div><p class="c-pay"><i class="cap-ico"></i><b>${c.reward}</b> caps</p>
        <button class="btn${open ? " primary" : ""}" data-claim="${i}" ${open ? "" : "disabled"}>${c.claimed ? "Claimed" : open ? `Claim ${c.reward} caps` : "Still open"}</button>${c.done ? `<span class="stamp${c.claimed ? " paid" : ""}" aria-hidden="true">${c.claimed ? "PAID" : "DONE"}</span>` : ""}</article>`; }).join("")}</div>
    <footer class="stn-foot"><p class="purse" data-dress="metal"><i class="cap-ico"></i><b>${p.caps}</b> caps</p><p class="fine">A job counts when your run ends, home or not. Only the van job wants you home.</p><button class="btn" id="contracts-close">Leave</button></footer></div>`, "stash");
  raise("board", scene); if (first) h.sound("page");
  for (const b of $$<HTMLButtonElement>("[data-claim]")) b.onclick = () => {
    const got = h.claim(Number(b.dataset.claim), (i) => claimContract(h.profile(), i)); if (!got) return;
    h.sound("stamp"); setTimeout(() => h.sound("coin"), 160); h.toast(`+${got} CAPS`, true); burst(b, "coin", 26); keep(() => openContracts(h, pick(PAID))); $$(".stamp.paid")[$$(".contract.claimed").findIndex((e) => e.querySelector(`[data-claim="${b.dataset.claim}"]`))]?.classList.add("fresh");
  };
  $1("#contracts-close")!.onclick = h.close;
}
