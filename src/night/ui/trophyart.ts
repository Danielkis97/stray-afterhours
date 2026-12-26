// What stands on the trophy wall: every goal has a picture of its own. Most are things and figures the game already
// has; whatever is only a number stands there as a cup with the number on it.
import { Pix, darken, mix } from "../gfx/pixel";
import { pen, surface } from "../gfx/surface";
import { text, textWidth } from "../gfx/font";
import { foeSprite } from "../gfx/enemies";
import { atlasFrame } from "../gfx/streetatlas";
import { propSprite } from "../gfx/props";
import { keepUrl, medalUrl } from "../gfx/bellart";
import { carvedPlinth, sunMark, redSun, sunkBell, tollLamp } from "../gfx/taleart";
import { fishPortrait, floatSprite } from "../gfx/fishart";
import { findIcon } from "../gfx/findart";
import { icon, pixelSign, slotIcon } from "../gfx/icons";
import { palPicture } from "../gfx/palart";
import { rivalPicture } from "../gfx/rivalart";
import { deckPicture } from "../gfx/skateart";
import { stampSprite } from "../gfx/spotart";
import { speciesAtlas, SPECIES_IDS, type SpeciesId } from "../gfx/species";
import { vanSprite } from "../gfx/fx";
import { SKILLS, type EnemyKind } from "../data/content";
import { FINDS } from "../data/finds";
import { FISH } from "../data/fish";
import { PAL_IDS } from "../data/pals";
import { MARK_KINDS } from "../game/landmarks";
import type { ClassId } from "../data/content";
import type { Achievement } from "../data/achievements";
import { LAW_IDS } from "../data/oddnights";
import { oddUrl } from "../gfx/oddart";

type Metal = "bronze" | "silver" | "gold" | "moon" | "ember";
const METAL: Record<Metal, string> = { bronze: "#c07a3c", silver: "#a8b4cc", gold: "#ffc83a", moon: "#b894ff", ember: "#ff7a3a" };

/** A cup with a dial in its belly and the number on the dial. */
function cup(metal: Metal, label: string): string {
  const p = new Pix(36, 38), c = METAL[metal], l = mix(c, "#ffffff", 0.55), d = darken(c, 0.32), dd = darken(c, 0.58);
  // handles
  for (const s of [-1, 1]) { const x = 18 + s * 13; p.ellipse(x, 11, 5, 6, d); p.ellipse(x, 11, 3, 4, "#000001"); p.line(x + s * 4, 8, x + s * 4, 13, s < 0 ? l : dd); }
  // the bowl, the stem, the foot
  p.poly([[5, 3], [31, 3], [29, 16], [24, 23], [12, 23], [7, 16]], c); p.poly([[23, 4], [31, 4], [29, 16], [24, 23], [20, 23]], d); p.vline(8, 6, 9, l); p.vline(9, 5, 6, l); p.rect(4, 1, 28, 3, c); p.hline(4, 1, 28, l); p.hline(4, 3, 28, dd);
  p.rect(16, 23, 5, 5, d); p.vline(16, 23, 5, c); p.poly([[11, 31], [25, 31], [22, 27], [14, 27]], c); p.hline(14, 27, 8, l); p.rect(9, 31, 18, 5, "#3a2a4a"); p.hline(9, 31, 18, "#6a5484"); p.hline(9, 35, 18, "#1e1430");
  // the dial with its number
  const w = textWidth(label); if (w <= 13) { p.disc(18, 12, 8, dd); p.disc(18, 12, 7, "#fff4d6"); } else { p.rect(17 - (w >> 1) - 2, 7, w + 5, 11, dd); p.rect(17 - (w >> 1) - 1, 8, w + 3, 9, "#fff4d6"); }
  text(p, label, 18 - (w >> 1), 10, "#3a1c34");
  for (let i = 0; i < p.data.length; i++) if (p.data[i] === 0xff010000) p.data[i] = 0;
  p.outline("#14101f"); return p.url();
}
const short = (n: number) => (n >= 1000 ? `${n / 1000}K` : `${n}`);
/** The higher the number in its row, the better the metal. */
const row = (id: string, at: number[], metals: Metal[] = ["bronze", "silver", "gold", "moon"]) => { const n = Number(id.replace(/^.*-/, "")), i = at.indexOf(n); return cup(metals[Math.min(metals.length - 1, Math.floor((Math.max(0, i) / Math.max(1, at.length - 1)) * (metals.length - 1) + 0.5))], short(n)); };

/** Only what is painted, without the empty room around it: so everything stands on its plinth, and as large as it goes. */
function trim(img: HTMLCanvasElement): string {
  const w = img.width, h = img.height, d = pen(img).getImageData(0, 0, w, h).data; let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (d[(y * w + x) * 4 + 3] > 90) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < x0) return img.toDataURL();
  const c = surface(x1 - x0 + 1, y1 - y0 + 1); pen(c).drawImage(img, -x0, -y0); return c.toDataURL();
}
const foe = (k: EnemyKind) => { const s = foeSprite(k); return trim(s.face ?? s.frames[0]); };
const prop = (kind: string, variant = 0) => trim(propSprite({ kind, variant, x: 0, y: 0, r: 0 } as unknown as Parameters<typeof propSprite>[0]).img);
const street = (name: string) => { const f = atlasFrame(name); return f ? trim(f.img) : pixelSign("star"); };
const waker = (i: number) => trim(speciesAtlas(SPECIES_IDS[i % SPECIES_IDS.length] as SpeciesId).portrait);
const fish = (i: number) => trim(fishPortrait(FISH[i % FISH.length].id));
const skill = (id: keyof typeof SKILLS) => icon(SKILLS[id].icon);

const PIC: Record<string, () => string> = {
  "first-night": () => keepUrl("watch"), "extract-1": () => trim(vanSprite(0).img), "extract-25": () => trim(vanSprite(1).img), "runs-100": () => keepUrl("seconds"),
  "marks-all": () => street(`m_${MARK_KINDS[4]}`), dance: () => keepUrl("ball"), "pal-1": () => palPicture(PAL_IDS[0]), "pal-8": () => palPicture(PAL_IDS[1]), "pal-bond": () => palPicture(PAL_IDS[2]),
  "rival-1": () => rivalPicture(SPECIES_IDS[1] as ClassId), "rival-hands": () => rivalPicture(SPECIES_IDS[4] as ClassId), "rival-all": () => rivalPicture(SPECIES_IDS[7] as ClassId), bell: () => street(`m_${MARK_KINDS[0]}`),
  bestiary: () => foe("bruiser"), goldrat: () => foe("goldrat"), "goldrat-10": () => foe("goldrat"), "boss-1": () => keepUrl("tooth"), "boss-all": () => cup("moon", "11"),
  "kills-run-1500": () => cup("ember", "1.5K"), "evo-1": () => skill("snapshot"), "evo-2": () => skill("burningman"),
  "strays-4": () => waker(3), "strays-8": () => waker(7), "strays-12": () => waker(11), versatile: () => waker(5), "master-of-all": () => waker(0),
  "depths-1": () => pixelSign("swirl"), "nest-broodmother": () => foe("nest"), "pact-1": () => pixelSign("card"), "cells-1": () => keepUrl("cellkey"), "cells-25": () => keepUrl("cellkey"), "notes-1": () => prop("w_bottle"), "notes-all": () => prop("w_mailbox"),
  "tower-1": () => pixelSign("gong"), "tower-early": () => keepUrl("watch"), "tower-bells": () => keepUrl("clapper"), "tower-26": () => cup("moon", "3"),
  "clock-kin": () => foe("windup"), "clock-regulator": () => foe("regulator"), "clock-dealer": () => foe("secondhand"), "clock-winder": () => foe("winder"), "clock-jam": () => keepUrl("crowkey"), "clock-minute": () => keepUrl("seconds"),
  "heat-1.5": () => cup("bronze", "1.5"), "heat-2": () => cup("silver", "2"), "heat-3": () => cup("ember", "3"),
  "full-gear": () => slotIcon("jacket", "#4aa8ff"), legendary: () => slotIcon("charm", "#ffa53a"), "legendary-10": () => slotIcon("hat", "#ffa53a"), "contract-1": () => prop("w_notice"), "contract-30": () => prop("w_signpost"), "caps-10000": () => keepUrl("token"),
  "world-stamps": () => stampSprite("plaza").toDataURL(), "world-toys": () => prop("w_toy", 2), "world-lanterns": () => prop("w_stonelantern"), "world-graves": () => prop("w_tomb"), "world-boat": () => prop("w_rowboat"), "world-letters": () => prop("w_mailbox"),
  "world-stories": () => pixelSign("crow"), "world-sky": () => prop("w_telescope"), "world-choir": () => prop("w_windchime"), "world-line": () => deckPicture("alley"),
  "fish-1": () => floatSprite("cork").toDataURL(), "fish-13": () => fish(4), "fish-25": () => fish(9), "fish-still": () => fish(13), "fish-great": () => fish(18), "fish-long": () => fish(21), "fish-100": () => prop("w_bucket"),
  "dawn-1": () => trim(sunMark(false).img), "dawn-12": () => trim(sunMark(true).img), "dawn-hot": () => trim(redSun().img), "bottom-1": () => trim(sunkBell().img), "tale-1": () => trim(tollLamp(true).img), "tale-6": () => trim(carvedPlinth().img),
  "bell-1": () => medalUrl(1, "home"), "bell-7": () => medalUrl(7, "home"), "bell-13": () => medalUrl(13, "home"), "bell-gold": () => medalUrl(13, "gold"), "bell-keeps": () => keepUrl("hook"), "bell-hour": () => keepUrl("tide"),
  "kept-1": () => findIcon(FINDS[0].id).toDataURL(), "kept-18": () => findIcon(FINDS[7].id).toDataURL(), "kept-all": () => findIcon(FINDS[20].id).toDataURL(), "pairs-1": () => findIcon(FINDS[12].id).toDataURL(), "pairs-all": () => findIcon(FINDS[30].id).toDataURL(),
  "story-1": () => prop("w_campfire"), "story-5": () => prop("w_guitar"), "story-all": () => prop("w_catangel"), "small-5": () => prop("w_basket"), "small-all": () => prop("w_backpack"), "road-1": () => prop("w_boombox"), "road-25": () => prop("w_sled"), "road-kinds": () => prop("w_tent"),
};
for (const id of LAW_IDS) PIC[`odd-${id}`] = () => oddUrl(id, true);
Object.assign(PIC, { "odd-all": () => cup("ember", "8"), "tonight-1": () => oddUrl("fast", false), "tonight-13": () => cup("moon", "13") });
const seen = new Map<string, string>();
/** The picture of one trophy. Never throws: a wall with a gap is worse than one with a cup too many. */
export function trophyPic(a: Achievement): string {
  let u = seen.get(a.id); if (u) return u;
  try {
    u = PIC[a.id]?.() ?? (a.id.startsWith("boss-") ? foe(a.id.slice(5) as EnemyKind) : a.id.startsWith("wave-") ? row(a.id, [5, 10, 15, 20, 25, 30, 40]) : a.id.startsWith("kills-") ? row(a.id, [1000, 10000, 50000, 250000])
      : a.id.startsWith("level-") ? row(a.id, [20, 40], ["silver", "gold"]) : a.id.startsWith("depths-") ? row(a.id, [10, 25], ["silver", "gold"]) : a.id.startsWith("tower-") ? row(a.id, [4, 8, 13]) : cup("gold", ""));
  } catch { u = pixelSign("trophy"); }
  seen.set(a.id, u); return u;
}
/** For the test: which goals have neither a picture nor a row of their own. */
export const bare = (all: Achievement[]) => all.filter((a) => !PIC[a.id] && !/^(boss|wave|kills|level|depths|tower)-/.test(a.id)).map((a) => a.id);
