import { bump } from "./gfx/bump";
import "./style.css";
import { pen } from "./gfx/surface";
import { wordmark } from "./ui/wordmark";
import { Renderer } from "./gfx/renderer";
import { paintMinimap } from "./gfx/city";
import { icon, iconCanvas, plainIcon, elementIcon, pixelSign, slotIcon, type Sign } from "./gfx/icons";
import { epicCard, cardBack, cardScene, cardSubject, cardAnim, foilTile, foilMask, type Rarity as CardRarity, type Scene } from "./gfx/cards";
import { speciesAtlas, headshot, SP_W, SP_FOOT, type SpeciesId } from "./gfx/species";
import { credRank, lookFor, lookOf } from "./gfx/look";
import { sweepsAhead } from "./gfx/fxbook";
import { foeFace, foeSprite } from "./gfx/enemies";
import { medalUrl } from "./gfx/bellart";
import { trophyPic } from "./ui/trophyart";
import { joltStage, mountStage } from "./ui/setstage";
import { tileArt } from "./ui/hubart";
import { drawPrep, prepGrain } from "./ui/prepart";
import { runSlip, slipHtml, type Slip } from "./ui/tollslip";
import { endFoe } from "./ui/endfoe";
import { mountTitle, type Title } from "./ui/title";
import { firstWord, wantsAWord } from "./ui/goal";
import { NightMapPage } from "./ui/nightmap";
import { arcanaTip, cityList, cityTips, fitTip, handTip, pageTip, radioStep, type AirHost, type PageTip } from "./ui/firsts";
import { openingPage, runOpening, skipHint, type Opening } from "./ui/opening";
import { bossRig, type Box } from "./gfx/bossrig";
import { CHANGE, ENTRANCE, Warm, bossSlices, type Scene as WarmScene } from "./gfx/warm";
import { atlasFrame, loadStreet, underMoon } from "./gfx/streetatlas";
import { mix } from "./gfx/pixel";
import { dashFor } from "./game/dashes";
import { DECK_OWN, DECK_STREET, KITS } from "./data/kits";
import { openCreator } from "./ui/creator";
import { type Host } from "./ui/host";
import { openShop as shopStation } from "./ui/shop";
import { openContracts as boardStation } from "./ui/board";
import { openWorkshop as workStation, type Tool } from "./ui/workshop";
import { openStash as lockerStation } from "./ui/locker";
import { showDawn } from "./ui/dawn";
import { endAir, fitScene } from "./ui/endair";
import { bellWatch, clearCards, crossCard, endBell, endings, openBell as bellStation, prepBell } from "./ui/bell";
import { gild, loose, markBell, packBits, type Mark, goldStrokes, homeStrokes } from "./data/bell";
import { WORKS_SRC } from "./data/works";
import { Hub, emoteIcon } from "./game/hub";
import { TALE_COLOR } from "./game/taletown";
import { CHAPTERS } from "./data/tale";
import { Input, gameKey } from "./core/input";
import { focusables, stepFocus, focusEl, refocus, scrollPage } from "./core/pad";
import { Sound } from "./core/audio";
import { CRED_LEVELS, CRED_MAX, TIERS, activeTalents, credLevel, credOf, pickTalent, type TalentId } from "./data/mastery";
import { chase, HOME_SECONDS } from "./game/getaway";
import { Run, SECTIONS, EXFIL_WINDOW, CONTENT_VERSION, HEAT_RULES, RULES, rulesOf } from "./game/run";
import { LATE_TRICKS, LATE_WAVE } from "./game/late";
import { BOSS_BANNER_DELAY_SECONDS, BOSS_BANNER_SECONDS, BOSS_CUT_SECONDS, BOSS_PHASE_CUT_SECONDS } from "./game/bosses";
import { RunView } from "./game/render";
import { Between } from "./game/between";
import { LIMITS, Pace } from "./core/pace";
import { DEPTHS_BOSSES, ROOMS_PER_FLOOR, type Dive } from "./game/dive";
import { diveCarried, diveEvent, diveHud, divePanel, diveTips, drawPlan, keptPage, noteKept, type DiveHost } from "./ui/dive";
import { GOAL_HINT, WORKS_NAME, towerKeeper, type Stair } from "./game/tower";
import { drawWatch, QUARTERS, towerLine, towerNotes } from "./ui/tower";
import type { Room } from "./world/depths";
import { ULTIMATES } from "./game/ultimates";
import { ARCANA, type ArcanaId } from "./data/arcana";
import type { Choice } from "./game/types";
import { cardArtReady } from "./gfx/cardart";
import { BOSSES } from "./game/bossdefs";
import type { Orders } from "./data/orders";
import { lawBits, LAWS, type LawId } from "./data/oddnights";
import { oddUrl } from "./gfx/oddart";
import { bookOrders, oddDone, openOrders as board, type OrdersTab } from "./ui/orders";
import type { StageId } from "./world/map";
import { recordContracts } from "./game/town";
import { NAMED_NPCS, type NpcId } from "./data/npcs";
import { MATERIALS, MAT_IDS, noMats, type Mats } from "./data/materials";
import { mats } from "./game/workshop";
import { pickupSprite, vanSprite } from "./gfx/fx";
import { type Station } from "./world/hub";
import { RegionBanner, WorldMap } from "./gfx/worldmap";
import { nearShrine, rollBlessings, useShrine, type Blessing } from "./game/objectives";
import { boonBar, boonPage, workEvent, workPage } from "./ui/deeds";
import { deedSign } from "./gfx/deedart";
import { recordBottom, recordDawn, payCred, classRecord, activeCharacter, saveCharacter, loadProfile, saveProfile, onStashTrim, rescue, STASH_MAX, STASH_WARN, type RunEntry, runsLeft, spendRun, equippedItems, formatStat, wornPower, isUnlocked, checkUnlocks, recordRun, type Profile, forgetRescue, ALL_AWAKE } from "./game/loot";
import { markWays, SLEEPERS, stirring, type Gates, type WayMark } from "./game/wake";
import { sleeperLine, sleeperPanel, statueHtml, STATUE_HINT, wakeReport, wokeNote } from "./ui/waking";
import { drawStir, stoneOf } from "./gfx/wakeart";
import { outwitted } from "./game/mechanics";
import { DWELLERS, ASCENSIONS, CLASSES, CLASS_IDS, SKILLS, PASSIVES, ELEMENT_COLOR, ELEMENT_NAME, RARITY_COLOR, SLOTS, STAT_LABEL, ENEMIES, FUSIONS, BOSS_CYCLE, DEPTHS_ONLY, TOWER_ONLY, waveDef, type EnemyKind, type Slot, type ClassId, type SkillId } from "./data/content";
import type { Item } from "./game/types";
import { Presence } from "./net/presence";
import { settings, saveSettings, recallSettings, applyUi, uiNow, easeLight, pickLight } from "./core/settings";
import { kept } from "./core/store";
import { ahead as keeperAhead, entranceLine, pairBar, ringTips, ownGame, ringWords, soon, twoOnStage } from "./ui/keepercard";
import { airColor } from "./gfx/airart";
import { GAGS } from "./gfx/gags";
import { nextTurn } from "./game/keeperfight";
import { comesText } from "./data/entrances";
import { AIR_TALE } from "./data/tales";
import { faultLines, safely } from "./core/faults";
import { KEY_ACTIONS, bindKey, keyFor, keyLabel, recallKeys, resetKeys } from "./core/keys";
import { packSave, playClock, unpackSave } from "./game/saves";
import { bindSlots, slotRow } from "./ui/slots";
import { PAD_ACTIONS, PAD_SETS, START, bindPad, buttonName, hit, holds, onPadChange, padFor, padSeen, padSeenSet, padSet, padWord, pickSet, recallPad, resetPad, type PadAct } from "./core/padkeys";
import { dressPad, padImg } from "./gfx/padart";
import { wings } from "./gfx/wings";
import { lettersOpen, lettersStep, openLetters } from "./ui/letters";
import { DECKS, DECK_IDS, claimDecks, deckOf, deckOpen, worldOf, type DeckId } from "./data/boards";
import { TRICKS } from "./game/skate";
import { boardIcon, deckPicture, hopIcon } from "./gfx/skateart";
import { DEPTHS_NAMES } from "./world/map";
import { TOWER_NAMES } from "./world/tower";
import { roomAhead } from "./gfx/towerart";
import { rehearse } from "./ui/rehearse";
import { NOTES, NOTE_PLACES, nextNote } from "./data/notes";
import { FLOOR_TRICKS, TALES } from "./data/tales";
import { strokeName, tollOf } from "./data/lore";
import { BOND_STEPS, PALS, PAL_IDS, bondLevel, palPick, palsOf, payBond, pickPal, type PalId } from "./data/pals";
import { CREW_MAX, LOCK_HITS } from "./game/pals";
import { palPicture, palReady } from "./gfx/palart";
import { RIVALS, payRivals } from "./data/rivals";
import { abilityButton, abilityChip, abilityHud, abilityPrep, abilityRefused, abilityTip } from "./ui/ability";
import { arcanaFull, arcanaSay, boostSay, fullHtml, gainHtml, hourGain, sayHtml, tellCards } from "./ui/cardtext";
import { gains, news as freshLine, passiveShort, skillShort } from "./data/shorts";
import { ABILITIES, GROW, LEARN } from "./data/abilities";
import { HOURS, hourAt } from "./data/smallhours";
import { settle, whoComes } from "./game/grudge";
import { RIVAL_COLOR, VERSUS_SECONDS } from "./game/rivals";
import { rivalPicture, rivalStand } from "./gfx/rivalart";
import { cutAhead, cutFigure, cutIn } from "./gfx/cutin";
import { heard } from "./game/keepers";
import { MARK_COLOR, MARK_KINDS, MARK_NAME, type MarkKind } from "./game/landmarks";
import { BELL_TALE, SIGHTS, sightPlace } from "./data/sights";
import type { Card as PlaceCard, Usable } from "./game/spots";
import { dropSprite, stampSprite, type Device } from "./gfx/spotart";
import { HANDS, TOYS } from "./data/placetexts";
import { CRITTER, CRITTERS, KEEPSAKES, ROD_AT, crittersOf, lent, met, pageFull, pageOf, type CritterId } from "./data/critters";
import { FISH, FISH_OF, FLOATS, WATERS, caught, fishCount, fishOf, floatOf, hasFish, wellKnown, type WaterId } from "./data/fish";
import { fishPortrait, floatSprite } from "./gfx/fishart";
import { lendHeld } from "./gfx/avatar";
import { critterPortrait } from "./gfx/critterart";
import { REGIONS, regionAt, type RegionId } from "./world/places";
import { propSprite } from "./gfx/props";
import { bustOf } from "./gfx/walker_bust";
import { figureNow } from "./gfx/walker";
import { ACHIEVEMENTS, checkAchievements, feats, recordFeats, type Achievement } from "./data/achievements";
import { GOALS, goalDone, lockedSkills, ownSkills } from "./data/codex";
import { MAP_H, MAP_W, TILE } from "./world/map";
import { missionTargets } from "./gfx/missionart";
import { nextSkillHtml } from "./ui/nextskill";
import { SHOPS, TILES, freshlyOpen, shutSign, tileOpen } from "./game/shutters";
import { jobLine, noteTick, openJournal, questLine, TalkView, tellNote, turnJournal, type JournalHost } from "./ui/journal";
import { mend, nightMask, questRun } from "./game/questbook";
import { QUEST } from "./data/quests";
import { MISSION, type MissionKind } from "./data/missions";
const sign = (which: Sign) => `<img class="px sign" src="${pixelSign(which)}" alt=""/>`;

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const TOUCH = matchMedia("(pointer: coarse)").matches;
// The key hints follow the player's bindings (core/keys).
const keyOf = (id: string) => keyLabel(keyFor(KEY_ACTIONS.find((a) => a.id === id)!));
const KEY_E = { toString: () => (TOUCH ? "TAP" : keyOf("use")) };
/** The walking keys as one word when they are letters (WASD), else side by side. */
function moveKeys() { const k = ["up", "left", "down", "right"].map(keyOf); return k.includes("unbound") ? "↑ ← ↓ →" : k.join(k.every((x) => x.length === 1 && x > "@" && x < "[") ? "" : " "); }
/** What a hand does to a thing on a page: click, tap or press, by what it held last. */
const pickWord = () => ({ key: "Click", touch: "Tap", pad: "Press" })[placeHost.device()];
const esc = (s: unknown) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

const SPECIES: ClassId[] = [...CLASS_IDS];
// Public assets resolve against the deploy base so the game also works under a sub-path.
const asset = (p: string) => import.meta.env.BASE_URL + p;
// Bosses that have a picture of their lair in public/brand/scene.
const SCENES = new Set(["ratking", "dogcatcher", "fatcat", "gatorking", "pigeonqueen", "silverback", "madamenine", "scrapjaw", "mothmother", "landlord", "broodmother", "winder"]);
// Character portraits are the in-game species sprites.
const portraits: Partial<Record<ClassId, string>> = {};
const portrait = (s: ClassId) => (portraits[s] ??= speciesAtlas(s as SpeciesId).portrait.toDataURL());

document.getElementById("app")!.innerHTML = `
<canvas id="world" aria-label="Thirteen Tolls game"></canvas>
<section id="lobby"><canvas id="prep-art" aria-hidden="true"></canvas>
  <header class="top">
    <div class="brand"><img class="px" src="${wordmark()}" alt="Thirteen Tolls"/><span>THE HOUR IS OURS</span></div>
    <nav>${([["back-hub", "home", "Lowbell"], ["open-char", "mirror", "Mirror"], ["open-stash", "locker", "Locker"], ["open-help", "help", "How to"], ["open-settings", "settings", "Settings"]] as const).map(([id, art, name]) => `<button class="btn hub-tile" id="${id}"><span>${name}</span><img src="${tileArt(art)}" alt=""/></button>`).join("")}</nav>
  </header>
  <div class="lobby-grid">
    <section class="hero">
      <span class="eyebrow" id="prep-tag">GETTING READY · THE CITY ABOVE</span>
      <h1 id="prep-title">UP <br><em>TOP</em></h1>
      <p id="prep-text">The clock strikes thirteen, the people sleep, and for one long hour the city belongs to whoever is awake. Waves never stop, every five waves or so a Tollkeeper comes, nobody knows which one, and the Golden Rat is out there somewhere.</p>
      <div id="heat-rules" class="hidden"></div>
      <div class="start-row"><button id="start" class="btn primary" disabled>Loading…</button></div>
      <button id="start-m" class="btn primary start-m" disabled>Start</button>
      <div class="heat" aria-label="Heat">HEAT <button data-heat="1" aria-pressed="true">1x</button><button data-heat="1.5">1.5x</button><button data-heat="2">2x</button><button data-heat="3">3x</button><span id="heat-note">Normal</span></div>
      <div id="daily" class="daily"></div>
    </section>
    <section class="stage"><canvas id="stage" width="${SP_W}" height="${SP_W}"></canvas><div class="plinth"></div></section>
    <section class="panel frame">
      <div class="eyebrow"><span>CHOOSE YOUR WAKER</span></div>
      <div class="picks" id="picks"></div>
      <div class="prep-name"><h3 id="class-title"></h3><div class="prep-style" id="class-style"></div></div>
      <div class="prep-tabs" id="prep-tabs" role="tablist"></div>
      <div class="prep-page"><div class="class-info" id="class-info"></div>
      <div class="gear-box"><div class="eyebrow"><span>EQUIPPED GEAR</span><span id="gear-power"></span></div>
      <div class="gear" id="gear"></div></div></div>
    </section>
  </div>
</section>
<section id="hud" class="hidden">
  <div class="hud-score frame">
    <div class="digits" id="score"></div>
    <div class="hud-row"><span class="cap">● <b id="caps">0</b><i class="w"> caps</i></span><span>${sign("key")} <b id="keys">0</b></span><span><b id="kills">0</b><i class="w"> kills</i></span><span title="Materials found this run">⚙ <b id="mats">0</b></span><span class="bag" id="bag-wrap" title="Items in your run bag: lost on death, banked at the extraction van">▣ <b id="bag">0</b></span></div>
    <div class="hud-player"><img id="hud-portrait" alt=""/><div><div class="hp-wrap"><span class="heart" id="hp-heart">♥</span><div class="bar hp" id="hp-bar"><i class="chip" id="hp-chip"></i><i id="hp"></i></div></div><div class="hud-row" style="margin-top:3px"><span><b id="hp-text">100</b> HP</span><span>LV <b id="lvl">1</b></span></div></div></div>
    <div class="hud-boons" id="boons"></div>
  </div>
  <div class="hud-wave frame"><div class="title" id="wave">WAVE 1 / 15</div><div class="sub"><span id="time">00:00</span><span id="wave-left"></span></div><div class="aff" id="aff"></div><div class="district" id="district"></div><div class="law hidden" id="law"></div><div class="ahead hidden" id="ahead"></div></div>
  <div class="boss-bar frame hidden" id="boss"><b id="boss-name"></b><em id="boss-title"></em><div class="bar"><i id="boss-hp"></i></div></div>
  <div class="hud-map frame"><canvas id="minimap" width="160" height="160" aria-label="Open the map"></canvas><kbd class="map-key" data-btn="V">${keyOf("map")}</kbd><div class="objectives" id="objectives"></div></div>
  <div class="hud-job hidden" id="job"></div>
  <div class="hud-crew" id="crew"></div>
  <div class="hud-skills" id="skills"></div>
  <div class="hud-buttons"><button class="frame hidden" id="btn-bell" title="Strike the bell now: this self stays where it stands"><span>BELL</span><kbd data-btn='X'>${keyOf("use")}</kbd><i class="cd" id="bell-cd"></i></button>${abilityButton}<button class="frame" id="btn-dash"><span>DASH</span><kbd data-btn='A'>${keyOf("dash")}</kbd><i class="cd" id="dash-cd"></i></button><button class="frame ult-btn" id="btn-ult"><span>ULT</span><kbd data-btn='Y'>${keyOf("ult")}</kbd><i class="cd" id="ult-cd"></i></button><button class="frame" id="btn-pause"><span>PAUSE</span><kbd data-btn='☰'>ESC</kbd></button></div>
  <div class="combo hidden" id="combo"><b id="combo-n">0</b><span>CHAIN</span><i id="combo-t"></i></div>
  <div class="note-card" id="note" aria-live="polite"><small></small><p></p><em></em></div>
  <div class="versus hidden" id="versus" aria-hidden="true"></div>
  <div class="place" id="place" aria-hidden="true"><small></small><b></b><i></i><em></em></div>
  <div class="bcut hidden" id="boss-cut"><i class="bc-scene"></i><i class="bc-shade"></i><i class="bc-slash two"></i><i class="bc-slash"></i><div class="bc-fig"><i></i><canvas id="boss-art" width="1" height="1"></canvas></div><div class="bc-txt"><small id="boss-cut-wave"></small><b id="boss-cut-name"></b><u></u><em id="boss-cut-title"></em><q id="boss-cut-line"></q><p id="boss-cut-new"></p></div><i class="bc-flash"></i><i class="bc-bar top"></i><i class="bc-bar bot"></i></div>
  <div class="ult-cut hidden" id="ult-cut"><i class="bar top"></i><i class="bar bot"></i><i class="flash"></i><canvas id="ult-band" width="1" height="1"></canvas><img id="ult-art" alt=""/><div class="txt"><small id="ult-who"></small><b id="ult-name"></b></div></div>
  <div class="boss-card hidden" id="boss-card"><small id="boss-card-wave">BOSS</small><b id="boss-card-name"></b><em id="boss-card-title"></em><span id="boss-card-blurb"></span></div>
  <div class="hud-xp frame" id="hud-xp"><i class="fill" id="xp"></i><b class="lv-badge" id="xp-lv">1</b><span id="xp-text">LVL 1 · EXP 0 / 10</span></div>
  <div class="interact-hint frame hidden" id="interact"></div>
  <div class="coach hidden" id="coach"></div>
  <div class="loot-feed" id="loot"></div>
  <div class="intel-feed" id="intel"></div>
  <div class="joystick" id="stick"><span id="knob"></span></div>
</section>
<section id="hubhud" class="hidden" aria-label="Lowbell">
  <div class="hub-id frame"><img class="px" src="${wordmark()}" alt="Thirteen Tolls"/><span><b id="hub-name"></b><small id="hub-net">THE THIRTEENTH HOUR</small></span></div>
  <div class="hub-actions">${([["portal", "gate", "Up top"], ["locker", "locker", "Locker"], ["mirror", "mirror", "Mirror"], ["codex", "codex", "Codex"], ["journal", "journal", "Journal"], ["passport", "passport", "Passport"], ["orders", "orders", "Orders"], ["trophies", "trophies", "Trophies"], ["settings", "settings", "Settings"]] as const).map(([id, art, name]) => `<button class="btn hub-tile${id === "portal" ? " primary" : ""}" id="hub-${id}"><span>${name}</span><img src="${tileArt(art)}" alt=""/></button>`).join("")}</div>
  <button class="hub-quest hidden" id="hub-quest"></button><button class="hub-quest hub-goal hidden" id="hub-goal"></button>
  <div class="quest-note" id="quest-note" role="status"></div>
  <div class="hub-read hidden" id="hub-read" aria-live="polite"></div>
  <div class="hub-prompt frame hidden" id="hub-prompt"></div>
  <div class="hub-social hidden" id="hub-social"><div class="hub-emotes" id="hub-emotes"></div><button class="btn" id="hub-chat-btn">Chat <kbd>Enter</kbd></button></div>
  <form class="hub-chat frame hidden" id="hub-chat"><input id="hub-chat-in" maxlength="80" autocomplete="off" placeholder="Say something to everyone here..."/></form>
  <div class="hub-map frame"><canvas id="hub-map" width="180" height="132"></canvas><b id="hub-quarter"></b></div>
  <div class="hub-ride"><button class="btn hidden" id="hub-pop" aria-label="Jump"><img src="${hopIcon()}" alt=""/><span>Jump</span></button><button class="btn" id="hub-board"><img src="${boardIcon()}" alt=""/><span>Skate</span><kbd data-btn='Y'>${keyOf("skate")}</kbd></button></div>
  <div class="hub-help">${hubHelp(false)}</div>
  <div class="joystick" id="hub-stick"><span id="hub-knob"></span></div>
</section>
<div class="overlay hidden" id="overlay"></div>
<div class="toasts" id="toasts" role="status"></div>
<div class="savenote hidden" id="savenote" role="alert"></div>`;

const renderer = new Renderer($<HTMLCanvasElement>("world")); underMoon(renderer.full);
const input = new Input($("world"));
const sound = new Sound();
let profile: Profile = loadProfile();
let classId: ClassId = "cat";
let heat = 1;
let run: Run | null = null;
let view: RunView | null = null;
let showcase: { run: Run; view: RunView; t: number } | null = null;
let minimapBase: HTMLCanvasElement | null = null;
let overlayMode: "" | "dawn" | "levelup" | "arcana" | "pause" | "shrine" | "end" | "stash" | "help" | "creator" | "settings" | "map" | "restore" | "trip" | "away" | "talk" | "journal" | "title" | "opening" | "nightmap" = "";
let stopCreator: (() => void) | null = null;
let blessings: Blessing[] = [];
const BLESS_ICON: Record<string, number> = { dmg: 20, hp: 23, spd: 24, area: 22, armor: 27, luck: 26, multi: 29, haste: 21, reroll: 31 };
// Scenes: the Undercity hub, expedition prep (the class/loadout screen) and the run itself.
let scene: "intro" | "hub" | "prep" | "run" = "intro";
let hub: Hub | null = null;
let freshUnlocks: ClassId[] = [], waysWas: WayMark = {}; // who woke up in this night, and how far everybody was before it
let freshSkills: SkillId[] = [];
// Skill codex (data/codex). Dev builds with ?all open everything, like the Strays themselves.
const skillsOpen = (_cls: ClassId) => (import.meta.env.DEV || import.meta.env.MODE === "bench") && new URLSearchParams(location.search).has("all");
const lockedFor = (cls: ClassId) => lockedSkills(cls, classRecord(profile, cls as SpeciesId), skillsOpen(cls));
const goalText = (g: { text: string; need: number; have: (r: ReturnType<typeof classRecord>) => number }, r: ReturnType<typeof classRecord>, cls: ClassId) => `${g.text} as ${CLASSES[cls].title} (${Math.min(g.have(r), g.need)}/${g.need})`;

// ---------------------------------------------------------------- lobby
/** Fills every small frame with a face at whole pixels: as many of them as fit, never stretched. */
function fitFaces(root: ParentNode = document) {
  for (const i of root.querySelectorAll<HTMLImageElement>("img[data-face]")) {
    const w = i.parentElement!.clientWidth; if (!w) continue; const k = Math.max(1, Math.round(w / 36)), n = Math.ceil(w / k), key = `${i.dataset.face}:${n}:${k}`; if (i.dataset.fit === key) continue;
    i.dataset.fit = key; i.src = headshot(i.dataset.face as SpeciesId, n).toDataURL(); i.style.width = i.style.height = `${n * k}px`;
  }
}
addEventListener("resize", () => fitFaces());
fitScene(); addEventListener("resize", () => fitScene());
function renderPicks() {
  $("picks").innerHTML = SPECIES.map((s) => {
    const locked = !isUnlocked(profile, s);
    return `<button data-sp="${s}" style="--c:${ULTIMATES[s].color}" class="${locked ? "locked" : ""}" aria-pressed="${s === classId}" aria-label="${CLASSES[s].title}${locked ? " (still asleep)" : ""}"><img class="px" data-face="${s}" alt=""/>${locked ? `<span class="lock">${sign("lock")}</span>` : ""}${classRecord(profile, s as SpeciesId).dawns ? `<i class="sunup${(classRecord(profile, s as SpeciesId).dawnHeat ?? 1) > 1 ? " hot" : ""}" title="Saw the sun come up${(classRecord(profile, s as SpeciesId).dawnHeat ?? 1) > 1 ? ` on ${classRecord(profile, s as SpeciesId).dawnHeat}x heat` : ""}"></i>` : ""}</button>`;
  }).join("");
  fitFaces($("picks"));
  document.querySelectorAll<HTMLButtonElement>("[data-sp]").forEach((b) => (b.onclick = () => { classId = b.dataset.sp as ClassId; renderPicks(); renderClass(); }));
}
/** What the panel tells about somebody, a page each, so that the whole choice stands on one screen. */
type PrepTab = "wake" | "who" | "skills" | "cred";
let prepTab: PrepTab = "who", prepFor = "";
function renderTabs() {
  const n = document.querySelectorAll("#class-info .chip").length, lv = credLevel(credOf(classRecord(profile, classId as SpeciesId)));
  const tabs: [PrepTab, string, string | number][] = isUnlocked(profile, classId) ? [["who", "About", ""], ["skills", "Skills", n], ["cred", "Street Cred", lv]] : [["wake", "Asleep", ""], ["who", "About", ""], ["skills", "Skills", n]];
  $("prep-tabs").innerHTML = tabs.map(([id, name, i]) => `<button role="tab" data-prep="${id}" aria-selected="${id === prepTab}">${name}${i ? ` <i>${i}</i>` : ""}</button>`).join("");
  document.querySelector<HTMLElement>(".panel")!.dataset.tab = prepTab;
  document.querySelectorAll<HTMLButtonElement>("[data-prep]").forEach((b) => (b.onclick = () => { prepTab = b.dataset.prep as PrepTab; renderTabs(); document.querySelector(".prep-page")!.scrollTop = 0; document.querySelector<HTMLElement>(`[data-prep="${prepTab}"]`)?.focus({ preventScroll: true }); }));
}
function renderClass() {
  const c = CLASSES[classId], sk = SKILLS[c.start], ult = ULTIMATES[classId];
  const locked = !isUnlocked(profile, classId);
  $("class-title").textContent = `${c.title.toUpperCase()}`;
  $("class-style").innerHTML = `<span>${esc(c.style.toUpperCase())}</span><span class="nums">${c.hp} HP · speed ${Math.round(c.speed * 100)}%</span>`;
  // Whoever sleeps shows first how to wake him; that page goes when he is up.
  if (locked ? prepFor !== classId && prepTab !== "skills" : prepTab === "wake") prepTab = locked ? "wake" : "who"; prepFor = classId;
  $("class-info").innerHTML = `<div class="on-wake">${locked ? sleeperPanel(profile, classId, gates()) : ""}</div><div class="on-who"><div class="start"><img src="${icon(sk.icon)}" alt=""/><span>Signature: <b>${sk.name}</b> · ${sk.element ? ELEMENT_NAME[sk.element] : "NEUTRAL"}<br><small>${esc(sk.describe(1))}</small></span></div>${abilityPrep(classId, keyOf("use"))}<div class="start"><i class="ult-dot" style="--c:${ult.color}"></i><span>Ultimate: <b>${esc(ult.name)}</b> · ascends into ${esc(ASCENSIONS[classId].name)}<br><small>${esc(ult.blurb)}</small></span></div><div class="traits"><div class="perk">+ ${esc(c.perk.replace(/^\+/, ""))}</div><div class="drawback">− ${esc(c.drawback.replace(/^-/, ""))}</div></div></div><div class="on-skills">${arsenal(classId)}</div><div class="on-cred">${credPanel(classId)}</div>`;
  renderTabs();
  wireArsenal();
  wireCred();
  renderGear();
  renderDaily();
}
// Street Cred (data/mastery): the Stray's level, and per opened slot the choice of two talents.
function credPanel(cls: ClassId) {
  const rec = classRecord(profile, cls as SpeciesId), cred = credOf(rec), lv = credLevel(cred), on = activeTalents(rec);
  const from = CRED_LEVELS[lv - 1], to = CRED_LEVELS[lv] ?? from, share = lv >= CRED_MAX ? 100 : Math.round(((cred - from) / (to - from)) * 100);
  return `<div class="cred${lv >= CRED_MAX ? " max" : ""}"><div class="cred-head"><b>STREET CRED ${lv}</b><span class="cred-bar"><i style="width:${share}%"></i></span><small>${lv >= CRED_MAX ? "LEGEND" : `${cred} / ${to}`}</small></div>
    <div class="cred-tiers">${TIERS.map((t) => { const open = lv >= t.level; return `<div class="cred-tier${open ? "" : " shut"}"><small>${open ? t.label : `Level ${t.level}`}</small>${t.picks.map((p) => `<button class="cred-pick${open && on.includes(p.id) ? " on" : ""}" data-talent="${p.id}" ${open ? "" : 'aria-disabled="true"'} data-tip="${esc(p.name)}|${open ? "TALENT" : `OPENS AT CRED ${t.level}`}|${esc(p.text)}"><img src="${icon(p.icon)}" alt="${esc(p.name)}"/></button>`).join("")}</div>`; }).join("")}</div>
    <div class="cred-text">${on.length ? on.map((id) => { const p = TIERS.flatMap((t) => t.picks).find((q) => q.id === id)!; return `<span><b>${esc(p.name)}</b> ${esc(p.text)}</span>`; }).join("") : `<span>Every run with this Waker pays cred, win or lose. Level 2 opens the first talent.</span>`}</div></div>`;
}
function wireCred() {
  const box = document.querySelector<HTMLElement>(".cred-text"), rest = box?.innerHTML ?? "";
  for (const b of Array.from(document.querySelectorAll<HTMLButtonElement>("[data-talent]"))) {
    b.onmouseenter = b.onfocus = () => { const [n, k, d] = (b.dataset.tip ?? "").split("|"); if (box) box.innerHTML = `<span><b>${n}</b> <small>${k}</small><br>${d}</span>`; };
    b.onmouseleave = b.onblur = () => { if (box) box.innerHTML = rest; };
    b.onclick = () => {
    const rec = { ...classRecord(profile, classId as SpeciesId) }, id = b.dataset.talent as TalentId;
    if (!pickTalent(rec, id)) return;
    profile.perClass = { ...profile.perClass, [classId]: rec };
    saveProfile(profile); sound.play("shield"); renderClass();
    document.querySelector<HTMLElement>(`[data-talent="${id}"]`)?.focus();
    };
  }
}
function credReport() {
  const c = freshCred;
  if (!c || !run) return "";
  const a = CRED_LEVELS[c.to - 1], b = CRED_LEVELS[c.to] ?? c.cred, was = c.from === c.to ? ((c.cred - c.gain - a) / Math.max(1, b - a)) * 100 : 0, now = c.to >= CRED_MAX ? 100 : ((c.cred - a) / Math.max(1, b - a)) * 100;
  return `<div class="cred end"><div class="cred-head"><b>STREET CRED ${c.to}</b><span class="cred-bar"><i style="--was:${was.toFixed(1)}%;width:${now.toFixed(1)}%"></i></span><small>+${c.gain}</small></div>
    ${c.to > c.from ? `<div class="cred-up">LEVEL UP${c.slots.length ? ` · NEW TALENT SLOT: ${c.slots.map((t) => `${t.picks[0].name} or ${t.picks[1].name}`).map(esc).join(", ")}` : ""}${c.caps ? ` · +${c.caps} caps` : ""}</div>` : ""}</div>`;
}
// The character's whole arsenal as framed icons (owner 28.10.: "nicer and more detailed"): its own skills, the
// street skills it can find, its passives; tap or hover one to read it in the box underneath.
const EL_COL = (el: string | null) => (el ? ELEMENT_COLOR[el as keyof typeof ELEMENT_COLOR] : "#c8c0b0");
function chip(kind: "skill" | "passive", id: string, extra = "", lock = "") {
  if (kind === "skill") {
    const d = SKILLS[id as keyof typeof SKILLS];
    const kindText = lock ? `LOCKED · ${lock}` : `${d.element ? ELEMENT_NAME[d.element] : "NEUTRAL"} · evolves into ${esc(d.evo.name)}`;
    return `<button class="chip${extra}${lock ? " locked" : ""}" style="--el:${EL_COL(d.element)}" data-skill="${id}" data-lock="${esc(lock)}" data-tip="${esc(d.name)}|${esc(kindText)}|${esc(d.describe(1))}"><img src="${icon(d.icon)}" alt="${esc(d.name)}"/>${lock ? "<i class=\"lock\"></i>" : ""}</button>`;
  }
  const d = PASSIVES[id as keyof typeof PASSIVES];
  return `<button class="chip passive${extra}" style="--el:${d.only ? "#ffd25c" : "#c8c0ff"}" data-tip="${esc(d.name)}|PASSIVE · up to level ${d.max}|${esc(d.describe(1))}"><img src="${icon(d.icon)}" alt="${esc(d.name)}"/></button>`;
}
function arsenal(cls: ClassId) {
  const rec = classRecord(profile, cls as SpeciesId), own = ownSkills(cls).filter((s) => !SKILLS[s.id].signature);
  const open = own.filter((s) => skillsOpen(cls) || goalDone(s.goal, rec)).length;
  const mine = (Object.keys(PASSIVES) as (keyof typeof PASSIVES)[]).filter((id) => PASSIVES[id].only === cls);
  const street = (Object.keys(SKILLS) as (keyof typeof SKILLS)[]).filter((id) => !SKILLS[id].only && !SKILLS[id].signature && !SKILLS[id].fusion);
  const row = (label: string, n: number, html: string) => `<div class="ars-row"><span class="ars-label">${label}<i>${n}</i></span><div class="ars-icons">${html}</div></div>`;
  return `<div class="arsenal">
    ${row("Own skills", own.length, own.map((s) => chip("skill", s.id, " own", skillsOpen(cls) || goalDone(s.goal, rec) ? "" : goalText(s.goal!, rec, cls))).join(""))}
    ${row("Street skills", street.length + 1, street.map((id) => chip("skill", id)).join("") + chip("skill", KITS[cls].fusion, " fusion"))}
    ${row("Passives", mine.length + KITS[cls].passives.length, mine.map((id) => chip("passive", id, " own")).join("") + KITS[cls].passives.map((id) => chip("passive", id)).join(""))}
    <div class="ars-tip" id="ars-tip"><b>${open} of ${own.length} own skills open</b><small>EVERY RUN DEALS ${DECK_OWN} OWN AND ${DECK_STREET} STREET SKILLS</small><span>Your fusion pair is always among them. The Codex tells how the rest open. ${pickWord()} an icon to read it.</span></div>
  </div>`;
}
// The prep panel and the codex each have their own tip box (both can be in the page at once).
function wireArsenal(tipId = "ars-tip", scope = ".arsenal") {
  const tip = document.getElementById(tipId);
  if (!tip) return;
  document.querySelectorAll<HTMLElement>(`${scope} .chip`).forEach((b) => {
    const show = () => { const [n, k, d] = (b.dataset.tip ?? "").split("|"); tip.innerHTML = `<b>${n}</b><small>${k}</small><span>${d}</span>`; document.querySelectorAll(`${scope} .chip.on`).forEach((x) => x.classList.remove("on")); b.classList.add("on"); };
    b.onmouseenter = show; b.onfocus = show; b.onclick = show;
  });
}
function renderGear() {
  const eq = equippedItems(profile);
  $("gear").innerHTML = SLOTS.map((s) => {
    const it = eq[s];
    return `<button class="${it ? "filled" : ""}" style="--rarity:${it ? RARITY_COLOR[it.rarity] : "#3a3e5c"}" data-slot="${s}" title="${it ? esc(it.name) : s}"><img src="${slotIcon(s, it ? RARITY_COLOR[it.rarity] : "#3a3e5c")}" alt=""/></button>`;
  }).join("");
  document.querySelectorAll<HTMLButtonElement>("[data-slot]").forEach((b) => (b.onclick = () => openStash(b.dataset.slot as Slot)));
  const power = Object.values(eq).reduce((n, i) => n + wornPower(i!), 0);
  $("gear-power").textContent = power ? `POWER ${Math.round(power)}` : "EMPTY";
}
function renderDaily() {
  renderPlace();
  const left = runsLeft(profile);
  $("daily").innerHTML = [left >= 99 ? "" : `${left} / 3 runs left today · resets 00:00 UTC`, profile.best ? `BEST ${profile.best.toLocaleString("en")} · WAVE ${profile.bestWave}` : "", `${profile.caps} caps`].filter(Boolean).join(" · ");
  const b = $<HTMLButtonElement>("start");
  const locked = !isUnlocked(profile, classId);
  b.disabled = left <= 0 || locked;
  b.classList.toggle("wk-shut", locked); b.textContent = locked ? "Still asleep" : left ? (place === "depths" ? "Go down →" : place === "tower" ? "Climb →" : "Start the night →") : "Back after midnight";
  syncStartM();
}
// Phones: the class grid sits below the start button, so a fixed bar starts the night with the Stray just picked.
function syncStartM() {
  const b = $<HTMLButtonElement>("start"), m = $<HTMLButtonElement>("start-m");
  m.disabled = b.disabled; m.classList.toggle("wk-shut", b.classList.contains("wk-shut"));
  m.textContent = b.disabled ? b.textContent ?? "" : `Start as ${CLASSES[classId].title} →`;
}
/** What this step of heat adds beside the numbers, in words. */
const heatRules = (h: number) => HEAT_RULES.filter(([step]) => h >= step).map(([, text]) => text);
document.querySelectorAll<HTMLButtonElement>("[data-heat]").forEach((b) => (b.onclick = () => {
  heat = Number(b.dataset.heat);
  document.querySelectorAll<HTMLButtonElement>("[data-heat]").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
  $("heat-note").textContent = heat === 1 ? "Normal" : "";
  $("heat-rules").innerHTML = `<b>HEAT ${heat}x</b><span>Enemies ×${heat} tougher, score ×${heat}</span>${heatRules(heat).map((r) => `<span>${esc(r)}</span>`).join("")}`; $("heat-rules").classList.toggle("hidden", heat === 1); $("prep-text").classList.toggle("hidden", heat !== 1); // it stands where the story stood, so the page stays as high as it was
}));

// The Depths: a mode of its own behind the left gate in town, open once a Stray has reached wave 10 in the city.
let place: StageId = "city";
const DEPTHS_AT = 10;
const depthsOpen = () => profile.bestWave >= DEPTHS_AT || !!import.meta.env.DEV && new URLSearchParams(location.search).has("depths");
/** The Tower behind the right gate: open for whoever brought one stroke of the bell back, from wherever. */
const towerOpen = () => profile.bosses.length > 0 || !!import.meta.env.DEV && new URLSearchParams(location.search).has("tower");
const gates = (): Gates => ({ depths: depthsOpen(), tower: towerOpen() });
const placeOpen = (p: StageId) => (p === "depths" ? depthsOpen() : p === "tower" ? towerOpen() : true);
// The prep screen belongs to whichever door the player came through.
function renderPlace() {
  const down = place === "depths", up = place === "tower", best = feats(profile).depths ?? 0, top = feats(profile).tower ?? 0;
  $("prep-tag").textContent = down ? "GETTING READY · THE DEPTHS" : up ? "GETTING READY · THE CLOCK TOWER" : "GETTING READY · THE CITY ABOVE";
  $("prep-title").innerHTML = down ? "THE <br><em>DEPTHS</em>" : up ? "THE <br><em>TOWER</em>" : "UP <br><em>TOP</em>";
  $("prep-text").textContent = down
    ? `Room by room, floor by floor. Clear a room, take what its door promised, pick the next one. A boss guards every way down, and only the lift behind it brings your loot home.${best ? ` Deepest so far: room ${best}.` : ""}`
    : up ? `Every room lasts one stroke: thirteen seconds. Then time runs back, and whoever you just were fights beside you. Hold, wind, ring and strike together with yourself, floor by floor, up to the keeper nobody talks about.${top ? ` Highest so far: floor ${top}.` : ""}`
    : "The clock strikes thirteen, the people sleep, and for one long hour the city belongs to whoever is awake. Waves never stop, every five waves or so a Tollkeeper comes, nobody knows which one, and the Golden Rat is out there somewhere.";
  $("lobby").classList.toggle("deep", down); $("lobby").classList.toggle("tower", up); prepBell(host, place);
}

let stageT = 0, grain = 0;
function drawStage(dt: number) {
  stageT += dt;
  const c = $<HTMLCanvasElement>("stage").getContext("2d")!;
  c.imageSmoothingEnabled = false;
  c.clearRect(0, 0, SP_W, SP_W);
  // Prep shows the species character you will play, not the avatar.
  const f = speciesAtlas(classId as SpeciesId, lookFor(classId, credRank(credLevel(credOf(classRecord(profile, classId as SpeciesId)))))).frames.idle;
  const up = isUnlocked(profile, classId); c.filter = "none";
  c.drawImage(up ? f[Math.floor(stageT * 7) % f.length] : stoneOf(classId as SpeciesId), 0, SP_W - 4 - SP_FOOT); // the whole frame: ears, hats and wings; the feet stand four pixels above its lower edge
  if (!up) drawStir(c, classId as SpeciesId, 0, SP_W - 4 - SP_FOOT, stirring(profile, classId));
  // The picture behind it stands on the same pixels: the figure's feet are the line its ground is drawn on.
  const k = prepGrain(innerWidth, innerHeight), ui = uiNow(), wide = innerWidth / ui, mid = wide > 700 && wide <= 1100 && innerHeight / ui > 480; if (k !== grain) $("lobby").style.setProperty("--grain", `${(grain = k)}px`);
  if (mid !== $("lobby").classList.contains("mid")) { $("lobby").classList.toggle("mid", mid); fitFaces($("picks")); } // other rows, other frames
  const r = c.canvas.getBoundingClientRect(); drawPrep($<HTMLCanvasElement>("prep-art"), place, k, innerWidth, innerHeight, r.left + r.width / 2, r.bottom - 4 * k, dt);
}

function startShowcase() {
  const r = new Run("cat", {}, 4242);
  r.enemies.length = 0;
  showcase = { run: r, view: new RunView(r, renderer), t: 0 };
  showcase.view.showPlayer = false;
}

// ---------------------------------------------------------------- run lifecycle
let ordersRun: Orders | null = null; // set while a Night Orders run is being played
let newSign: LawId | null = null; // an odd goal reached in this night, booked at once; the sign is announced when one is home
function startRun(orders: Orders | null = null) {
  if (run) return;
  if (!isUnlocked(profile, classId)) { renderClass(); return; }
  if (!spendRun(profile)) { renderDaily(); return; }
  saveProfile(profile);
  sound.unlock();
  clearSuspend();
  const seed = orders ? orders.seed : (Date.now() ^ (Math.random() * 1e9)) >>> 0;
  // Night Orders: the same for everyone, so no gear and 1x heat.
  const where: StageId = orders || !placeOpen(place) ? "city" : place;
  const night = orders ? new Run(classId, {}, seed, 1, lockedFor(classId), orders.arcana) : new Run(classId, equippedItems(profile), seed, heat, lockedFor(classId), [], where, activeTalents(classRecord(profile, classId as SpeciesId)), palPick(profile));
  if (orders?.law) night.decree(lawBits([orders.law])); else if (!orders) night.pack(packBits(profile, where)); // a house rule, or keepsakes and a wound night (game/crossings), before the first step
  if (!orders && where === "city") { const back = whoComes(profile, classId as ClassId); if (back) night.remember(back); } // whoever beat them last time is not done yet (game/grudge)
  attachRun(night, orders);
  if (!orders && where === "city") run!.missions.begin(run!, nightMask(profile)); // people by the road, and what the town needs from up there
  if (where === "depths") placeCard(night.dive!.floor, DEPTHS_NAMES[night.dive!.floor]); else if (where === "tower") quarterCard(night.tower!.floor); else toast(orders?.law ? LAWS[orders.law].start : orders ? "NIGHT ORDERS · SAME CITY FOR EVERYONE" : "SURVIVE THE NIGHT", true);
  if (night.map.plan) introduce("#ffcf8a", orders ? "THE CITY OF THIS NIGHT" : "THE CITY TONIGHT", night.map.plan.name, night.map.plan.line); // another one every night
  if (orders?.odd) toast(`YOUR GOAL · ${LAWS[orders.law!].goal.toUpperCase()}`);
  if (night.hot(1.5)) for (const r of heatRules(night.heat)) toast(`${night.heat}x · ${r.toUpperCase()}`);
}
// The fight is heard where it is seen: wind-ups of bosses and elites, blasts and the van come from their side of the screen.
// What the player does or feels stays in the middle.
let boomX: number | null = null;
const MINE = new Set<string>(["hit", "kill", "hurt", "shield", "break", "gem", "coin", "key", "dash", "level", "end", "chest", "click", "tick"]);
sound.where = (cue) => {
  const r = run; if (!r || scene !== "run" || MINE.has(cue)) return 0;
  if (cue.startsWith("c:") && sound.at === null) return 0; // the large moments fill the room
  let x: number | null = sound.at ?? (cue === "boom" ? boomX : cue === "honk" ? r.exfil?.x ?? null : null);
  if (x === null && cue !== "boom") {
    if (r.boss && r.src === r.boss.kind) x = r.boss.x; else if (r.second && r.src === r.second.kind) x = r.second.x;
    else if (r.src in ENEMIES) {
      const t = r.telegraphs[r.telegraphs.length - 1], own = t && !t.t ? t.own : undefined; // its mark was put down a moment ago
      x = (own !== undefined ? r.enemies.find((e) => e.id === own) : r.enemies.find((e) => e.kind === r.src && e.state !== 0 && (e.t <= 0 || e.t === 1.5)))?.x ?? null;
    }
  }
  return x === null ? 0 : (x - renderer.camX) / (renderer.w / 2) - 1;
};
// Puts a new or restored Run on screen.
function attachRun(r: Run, orders: Orders | null) {
  ordersRun = orders;
  classId = r.classId; if (!orders) place = r.stage; // "Go again" goes back to where this night was, also after a restore
  scene = "run";
  net?.pause();
  $("hubhud").classList.add("hidden");
  run = r;
  clearStage();
  lastSuspend = r.time;
  run.sound = sound;
  const boom = r.explodeFx; r.explodeFx = function (x, ...rest) { boomX = x; boom.call(r, x, ...rest); boomX = null; };
  run.onEvent = (kind, text, data) => safely(() => onEvent(kind, text, data)); // a slip in a card or a message must not cut a step of the simulation in half
  view = new RunView(run, renderer);
  view.baseRank = credRank(credLevel(credOf(classRecord(profile, run.classId as SpeciesId))));
  view.look = activeCharacter(profile)?.appearance ?? null;
  showcase = null;
  minimapBase = paintMinimap(run.map);
  $("lobby").classList.add("hidden");
  $("hud").classList.remove("hidden");
  $<HTMLImageElement>("hud-portrait").src = headshot(classId as SpeciesId, 21).toDataURL();
  closeOverlay();
  $("btn-dash").querySelector("span")!.textContent = dashFor(classId).name.toUpperCase();
  renderSkills();
  warmCards();
  // The first look at a new city takes a moment to paint: the street fades up instead of jerking into place.
  const w = $("world"); w.classList.remove("arrive", "falling"); void w.offsetWidth; w.classList.add("arrive");
}

// ---------------------------------------------------------------- save & quit
// Steam plan: a run can be left and continued later. The simulation is deterministic, so the save is only what
// the run started from plus its input log; continuing replays the log to the same moment. Saved every 30 seconds
// of play, on Save & quit, and when the page goes away. A finished or abandoned run removes the save.
const SUSPEND = "stray-night-suspend";
type Suspend = { v: 1; content: string; classId: ClassId; gear: Run["startGear"]; seed: number; heat: number; locked: SkillId[]; orders: Orders | null; stage?: StageId; talents?: TalentId[]; pal?: PalId | null;
  inputs: string; events: [number, number, number][]; savedAt: number; wave: number; time: number;
  floor?: number; // the Tower counts floors, its waves are only how hard they are
  rules?: number; bag?: Bag }; // the rules it began under (game/run RULES), and what was in the bag at the last save
/** What a night carries. If the night itself cannot be opened any more, this still comes home. */
type Bag = { found: Item[]; caps: number; mats: Mats };
let lastSuspend = 0;
let freshBond: ReturnType<typeof payBond> = [];
let freshCred: ReturnType<typeof payCred> | null = null;
function packInputs(a: number[]) {
  const b = new Uint8Array(Int8Array.from(a).buffer); let out = "";
  for (let i = 0; i < b.length; i += 0x8000) out += String.fromCharCode(...b.subarray(i, i + 0x8000));
  return btoa(out);
}
function unpackInputs(t: string) { const s = atob(t), b = new Int8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = (s.charCodeAt(i) << 24) >> 24; return Array.from(b); }
/** False if there was nothing to save or the browser did not take it; core/store then keeps it for as long as the tab lives. */
function saveSuspend(): boolean {
  if (!run || !["play", "paused", "levelup", "arcana"].includes(run.phase) || run.abandoned) return false;
  lastSuspend = run.time;
  const st: Suspend = { v: 1, content: rulesOf(run.stage), classId: run.classId, gear: run.startGear, seed: run.seed, heat: run.heat, locked: [...run.locked], orders: ordersRun, stage: run.stage, talents: [...run.talents], pal: run.pals.start,
    inputs: packInputs(run.log.inputs), events: run.log.events, savedAt: Date.now(), wave: run.wave + 1, floor: run.tower ? run.tower.floor + 1 : undefined, time: run.time,
    rules: run.log.rules, bag: { found: run.found, caps: Math.round(run.caps), mats: run.mats } };
  return kept.write(SUSPEND, JSON.stringify(st));
}
function loadSuspend(): Suspend | null { try { const s = JSON.parse(kept.read(SUSPEND) ?? "null"); return s?.v === 1 && s.classId in CLASSES && typeof s.inputs === "string" && Array.isArray(s.events) ? s : null; } catch { return null; } }
function clearSuspend() { kept.remove(SUSPEND); }
/** A night that cannot be opened any more is paid out as if the van had come: once, because the night is gone first. */
function payBag(st: Suspend): Bag | null {
  clearSuspend(); const b = st.bag; if (!b) return null;
  profile = loadProfile(); const bank = mats(profile), got: Bag = { found: (Array.isArray(b.found) ? b.found : []).filter((i) => i?.id && !profile.stash.some((q) => q.id === i.id)), caps: Math.max(0, Math.round(Number(b.caps) || 0)), mats: noMats() };
  for (const it of got.found) { it.state = "stash"; profile.stash.push(it); }
  for (const m of MAT_IDS) { got.mats[m] = Math.max(0, Math.round(Number(b.mats?.[m]) || 0)); bank[m] += got.mats[m]; }
  profile.caps += got.caps; profile.unseen += got.found.length; saveProfile(profile);
  const n = got.found.length; got.found = got.found.filter((i) => profile.stash.includes(i)); // a full locker keeps only the best: say what really came home
  if (got.found.length < n) { profile.unseen = Math.max(0, profile.unseen - (n - got.found.length)); saveProfile(profile); }
  return got;
}
const bagHtml = (b: Bag) => `<div class="mat-row">${matChips(b.mats)}<span>${b.caps} caps banked</span></div><div class="found">${b.found.map(itemHtml).join("")}</div>`;
function saveAndQuit() {
  const b = $("save-quit");
  if (!saveSuspend() && b.dataset.sure !== "1") {
    b.dataset.sure = "1"; b.textContent = "Go to town anyway";
    b.parentElement!.insertAdjacentHTML("afterend", `<p class="fine warn" id="save-why">This browser did not take the save: its storage is full or blocked. Play on and try again later, or go to town now. The night then waits in this tab only, until you close it.</p>`);
    return;
  }
  const only = kept.failing;
  quitToTown();
  toast(only ? "NIGHT KEPT IN THIS TAB ONLY" : "NIGHT SAVED · CONTINUE IT FROM THE TOWN", true);
}
/** Leaves the night as it is; what was saved of it stays saved. */
function quitToTown() {
  $("world").classList.remove("dying");
  renderer.setWide(false);
  run = null; view = null; ordersRun = null; halted = false; restoring++;
  $("hud").classList.add("hidden");
  closeOverlay();
  enterHub(true);
}
/** A loss asks twice. The second half of a double click does not count as the answer. */
function askTwice(b: HTMLElement, ask: string, act: () => void) {
  b.onclick = (e) => { if (b.dataset.sure === "1") { if (e.detail < 2) act(); return; } b.dataset.sure = "1"; b.classList.add("sure"); b.textContent = ask; };
}
/** Where an open night stands, in the count its own display uses. */
const standsAt = (st: Suspend) => (st.stage === "depths" ? `room ${st.wave}` : st.stage === "tower" ? (st.floor ? `floor ${st.floor}` : "your floor") : `wave ${st.wave}`);
function offerResume() {
  const st = loadSuspend();
  if (!st || run || overlayMode) return;
  const fresh = st.content === rulesOf(st.stage) && (st.rules ?? 0) <= RULES, bag = fresh || !st.bag ? null : payBag(st); // a night without a list of its loot stays until its end has been read
  overlay(`<div class="open-night"><div class="eyebrow">A NIGHT IS STILL OPEN</div><h2>${esc(CLASSES[st.classId].title)}<b> · </b><span>${st.stage === "depths" ? "The Depths, " : st.stage === "tower" ? "The Tower, " : ""}${standsAt(st)}</span></h2>
    <p class="lede">${clock(st.time)} into the night${st.orders ? ` · ${st.orders.odd ? "Odd night: " : st.orders.day ? "Tonight's Order " : "Night Orders "}${esc(st.orders.week)}` : ""}. ${fresh ? "Pick it up where you left it." : bag ? "The city changed since, so this night cannot go on. Your bag made it home." : "The game was updated since, so this night can no longer be restored. Its loot is lost; your records stay."}</p>${bag ? bagHtml(bag) : ""}
    <div class="modal-actions">${fresh ? `<button class="btn primary" id="resume-run">Continue the night ▶</button>` : ""}<button class="btn" id="drop-run">${fresh ? "Abandon it" : "OK"}</button></div></div>`, "help");
  if (fresh) $("resume-run").onclick = () => resumeRun(st);
  const drop = () => { clearSuspend(); closeOverlay(); };
  if (fresh) askTwice($("drop-run"), `${pickWord()} again: lose its loot`, drop); else $("drop-run").onclick = drop;
}
let restoring = 0; // counts up with every restore; the one before it, or one that was called off, stops at its next slice
function resumeRun(st: Suspend) {
  const me = ++restoring;
  overlay(`<div style="max-width:480px"><div class="eyebrow">RESTORING THE NIGHT</div><h2>Back to ${standsAt(st)}…</h2><div class="tro-bar"><i id="resume-bar" style="width:0%"></i></div><div class="modal-actions"><button class="btn" id="resume-stop">Not now</button></div></div>`, "restore");
  $("resume-stop").onclick = stopRestore;
  const failed = (e: unknown) => { if (me !== restoring) return; restoring++; run = null; view = null; reportError(e); restoreFailed(st); };
  const start = () => {
    let blessingsR: Blessing[] = [];
    return Run.replaySteps(st.classId, st.gear, st.seed, st.heat, { inputs: unpackInputs(st.inputs), events: st.events, rules: st.rules }, {
      openShrine: (r) => { blessingsR = rollBlessings(r); },
      pickShrine: (r, i) => { const o = nearShrine(r); if (o && blessingsR[i]) useShrine(r, o, blessingsR[i], i); },
    }, st.locked, st.orders?.arcana ?? [], st.stage ?? "city", st.talents ?? [], st.pal ?? null);
  };
  let it: ReturnType<typeof start> | null = null;
  const slice = () => {
    if (me !== restoring) return;
    try {
      const t0 = performance.now(); it ??= start();
      let n = it.next();
      while (!n.done && performance.now() - t0 < 40) n = it.next();
      if (!n.done) { const bar = document.getElementById("resume-bar"); if (bar) bar.style.width = `${Math.round(n.value * 100)}%`; setTimeout(slice, 0); return; }
      const r = n.value;
      if (isOver(r)) throw new Error(`The replay ended ${r.phase} at ${clock(r.time)}, the night was saved at ${clock(st.time)}.`);
      closeOverlay();
      attachRun(r, st.orders);
      if (r.phase === "levelup") openLevelUp();
      else if (r.phase === "arcana") openArcana();
      else { r.phase = "play"; openPause(); }
    } catch (e) { failed(e); }
  };
  setTimeout(slice, 30);
}
function stopRestore() { restoring++; if (scene === "run") quitToTown(); else closeOverlay(); }
function restoreFailed(st: Suspend) {
  overlay(`<div style="max-width:560px"><div class="eyebrow">A TORN PAGE</div><h2>This night will not open.</h2><p class="lede">Something in its record does not add up. It stays saved: try once more, leave it for later, or ${st.bag ? "let the night go and take the bag home" : "let it go"}. Your locker, caps and records are fine.</p>
    <div class="modal-actions"><button class="btn primary" id="resume-run">Try again</button><button class="btn" id="resume-stop">Back to town</button><button class="btn" id="drop-run">${st.bag ? "Take the bag home" : "Abandon it"}</button>${COPY_REPORT}</div></div>`, "restore");
  $("resume-run").onclick = () => resumeRun(st); $("resume-stop").onclick = stopRestore; bindReport();
  askTwice($("drop-run"), `${pickWord()} again: ${st.bag ? "end this night" : "lose its loot"}`, () => { const b = payBag(st); stopRestore(); if (b) toast(`BAG BROUGHT HOME · ${b.found.length} ITEMS · ${b.caps} CAPS`, true); });
}

// ---------------------------------------------------------------- when something goes wrong
// A picture that throws is skipped and the next one comes anyway. Three in a short time, or a step of the simulation cut
// off half way, stop the game: the night is saved up to the last whole step and rebuilt from there.
let halted = false, faultN = 0, stepping = false, tripAt = -1e9;
const COPY_REPORT = `<button class="btn" id="copy-report">Copy report</button>`;
function report() {
  const st = loadSuspend();
  return [`Thirteen Tolls ${CONTENT_VERSION} · ${scene}${st ? ` · ${st.classId} ${st.stage ?? "city"} seed ${st.seed} wave ${st.wave} at ${clock(st.time)}` : ""}`, `${navigator.userAgent} · ${innerWidth}x${innerHeight} at ${devicePixelRatio}`, faultLines()].join("\n");
}
function bindReport() {
  $("copy-report").onclick = async () => {
    const b = $("copy-report");
    try { await navigator.clipboard.writeText(report()); b.textContent = "Copied"; } catch { saveText("thirteen-tolls-report.txt", report(), "text/plain"); b.textContent = "Saved as a file"; }
  };
}
function stumble(e: unknown) {
  reportError(e);
  const torn = stepping; stepping = false;
  if (torn && run) { const t = run.tick, log = run.log; log.inputs.length = Math.min(log.inputs.length, (t - 1) * 3); log.events = log.events.filter((ev) => ev[0] < t); }
  safely(() => renderer.resize()); // whatever was left half drawn: canvases back to a clean state
  if (torn || ++faultN >= 3) trip();
}
function trip() {
  if (halted) return;
  halted = true; faultN = 0; acc = 0; dashQueued = false;
  const again = performance.now() - tripAt < 60_000, over = !!run && isOver(run); tripAt = performance.now();
  let saved = false;
  if (over) safely(() => { bookRun(run!); }); else if (run) safely(() => { saved = saveSuspend(); });
  safely(() => closeOverlay());
  const night = !!run && !over, stage = night ? saved ? "Your night is saved." : "This browser did not take the save, so keep this tab open: the night is still in it." : over ? "The night was over and is in your books." : "Your save is not touched by it.";
  overlay(`<div style="max-width:600px"><div class="eyebrow">THE LIGHTS FLICKERED</div><h2>Something tripped.</h2><p class="lede">${stage}${night ? again ? " It tripped twice now: the town may be the safer way, the night will wait." : " Pick it up where it stopped, or go back to town and continue later." : ""}</p>
    <div class="modal-actions">${night ? `<button class="btn primary" id="trip-on">Continue the night ▶</button><button class="btn" id="trip-town">Back to town</button>` : over ? `<button class="btn primary" id="trip-on">See the report</button>` : `<button class="btn primary" id="trip-on">Try again</button><button class="btn" id="trip-load">Load the page fresh</button>`}${COPY_REPORT}</div></div>`, "trip");
  $("trip-on").onclick = () => {
    halted = false; last = performance.now();
    if (over) { closeOverlay(); openEnd(); return; }
    const st = night ? loadSuspend() : null; closeOverlay();
    if (st) { run = null; view = null; resumeRun(st); }
  };
  document.getElementById("trip-town")?.addEventListener("click", quitToTown);
  document.getElementById("trip-load")?.addEventListener("click", () => location.reload());
  bindReport();
}

// ---------------------------------------------------------------- saves that do not reach the disk, and other tabs
function saveText(name: string, text: string, type = "application/json") {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const exportSave = () => { safely(() => { if (run && !isOver(run)) saveSuspend(); }); playClock.flush(); saveText(`thirteen-tolls-save-${new Date().toISOString().slice(0, 10)}.json`, packSave()); };
let rescueRead = false;
/** The note at the bottom edge: what is wrong with the save, and what helps. It waits until no fight is on. */
function saveNote() {
  const el = $("savenote"), torn = rescue && !rescueRead ? rescue : null;
  if (torn) {
    el.innerHTML = `<div><b>YOUR SAVE COULD NOT BE READ</b><span>${torn.from === "backup" ? "Its last daily copy took its place." : "There was no copy, so this is a fresh start."} The torn one is kept.</span></div><button class="btn" id="note-get">Download the torn save</button><button class="btn" id="note-ok">OK</button>`;
    $("note-get").onclick = () => saveText("thirteen-tolls-torn-save.txt", torn.text, "text/plain");
    $("note-ok").onclick = () => { rescueRead = true; saveProfile(profile); saveNote(); };
  } else if (kept.failing) {
    el.innerHTML = `<div><b>THIS BROWSER DOES NOT KEEP YOUR SAVE</b><span>Its storage is full or blocked. All you do lives in this tab until you close it.</span></div><button class="btn primary" id="note-get">Export save</button><button class="btn" id="note-ok">Try again</button>`;
    $("note-get").onclick = exportSave;
    $("note-ok").onclick = () => { if (kept.retry()) toast("SAVED", true); else $("note-ok").textContent = "Still not"; };
  } else el.innerHTML = "";
}
function noteStep() { $("savenote").classList.toggle("hidden", !$("savenote").firstChild || (scene === "run" && !overlayMode) || ["levelup", "arcana", "shrine", "dawn", "away"].includes(overlayMode)); }
kept.onTrouble = () => saveNote();
onStashTrim((gone) => toast(`LOCKER FULL · ${gone.length} WEAK ITEM${gone.length > 1 ? "S" : ""} GIVEN AWAY`, true));
addEventListener("beforeunload", (e) => { if (kept.failing) e.preventDefault(); });
// One tab plays, the one opened last. Two would write over each other: the town of one saves its own idea of the locker
// over what the other has just brought home.
let tabs: BroadcastChannel | null = null;
const sayHello = () => { try { tabs?.postMessage("hello"); } catch { /* closed */ } };
function watchTabs() {
  if (!kept.works()) return;
  try { tabs = new BroadcastChannel("stray-night-tabs"); } catch { return; }
  tabs.onmessage = () => stepAside();
  const d = document as Document & { prerendering?: boolean };
  if (d.prerendering) d.addEventListener("prerenderingchange", sayHello, { once: true }); else sayHello();
  addEventListener("pageshow", (e) => { if (e.persisted && !kept.closed) sayHello(); });
}
function stepAside() {
  if (kept.closed) return;
  safely(() => { if (run && isOver(run)) bookRun(run); else saveSuspend(); });
  kept.closed = true; halted = true; restoring++; net?.pause(); sound.rest(true);
  safely(() => closeOverlay()); saveNote();
  overlay(`<div style="max-width:560px"><div class="eyebrow">OPEN IN ANOTHER TAB</div><h2>The night moved next door.</h2><p class="lede">You opened the game a second time, so this tab stands still and saves nothing more. Everything up to now is safe.</p><div class="modal-actions"><button class="btn primary" id="play-here">Play here</button></div></div>`, "away");
  $("play-here").onclick = () => location.reload();
}

// Ends the expedition. Only an extraction secures the run bag; death or abandoning loses it.
// Progress (best wave, bosses, kills, unlocks) and score pay always count.
// It is booked in the very frame the night is over, not when the report comes up: closing the page in between neither
// loses the result nor brings the night back. `news` waits for the report.
type Booked = { run: Run; secured: boolean; pay: number; carried: number; news: (() => void)[] };
let booked: Booked | null = null;
const isOver = (r: Run) => r.phase === "dead" || r.phase === "victory" || r.phase === "extracted";
let bellWas: Mark | null = null; // the bell before this night
const bellTime = () => { let on = false; safely(() => { on = endings(host); }); return on; };
let bellTold = false; // whoever loads a save with strokes lying about is told once where they are
function bookRun(run: Run): Booked {
  const news: Booked["news"] = [];
  if (booked?.run === run) return booked;
  profile = loadProfile(); bellWas = markBell(profile); waysWas = markWays(profile);
  const won = run.phase === "victory", secured = won || run.phase === "extracted"; // home with the sun is home with everything
  const pay = Math.round(run.score / 500), carried = Math.round(run.caps);
  // Records, contracts and unlocks that count waves belong to the city; The Depths keep their own best.
  const deep = run.indoors, cityWave = deep ? 0 : run.wave + 1;
  booked = { run, secured, pay, carried, news };
  // Loot and caps first. Everything after them stands on its own, so a fault in one of the extras costs only that one.
  if (secured) {
    for (const it of run.found) { it.state = "stash"; profile.stash.push(it); }
    for (const s of SLOTS) { const it = run.gear[s]; if (it && run.found.includes(it)) profile.equipped[s] = it.id; }
    profile.caps += carried;
    profile.unseen += run.found.length;
    const bank = mats(profile);
    for (const m of MAT_IDS) bank[m] += run.mats[m];
  }
  const earned = pay;
  profile.caps += earned;
  profile.runs++;
  if (won) profile.wins++;
  if (!deep) profile.best = Math.max(profile.best, Math.round(run.score));
  profile.bestWave = Math.max(profile.bestWave, cityWave);
  profile.kills += run.kills;
  const keepers = run.law?.has("staff") ? new Set<string>() : run.bossKinds; // at their meeting they carry no strokes
  for (const k of keepers) if (!profile.bosses.includes(k)) profile.bosses.push(k);
  freshCred = null; freshSkills = []; freshUnlocks = []; freshBond = []; freshFeats = [];
  safely(() => { const done = recordContracts(profile, { wave: cityWave, kills: run.kills, extracted: secured, classId: run.classId, bosses: run.bossKills });
    if (done.length) news.push(() => setTimeout(() => toast(`CONTRACT${done.length > 1 ? "S" : ""} DONE · CLAIM AT THE BOARD`, true), 300)); });
  let before: SkillId[] = []; safely(() => { before = lockedFor(run.classId); });
  // Cred first: the record it starts from must not hold this run yet.
  // Two keepsakes begin a climb further up: what they skip is no night's work yet.
  const head = run.cross?.has("token") ? 5 : run.cross?.has("crowkey") ? 4 : 0;
  safely(() => { freshCred = run.wave > head || run.kills ? payCred(profile, run.classId as SpeciesId, run.wave + 1, run.kills, run.bossKills) : null; });
  safely(() => { recordRun(profile, run.classId as SpeciesId, cityWave, deep ? 0 : Math.round(run.score), keepers, run.kills, run.evos, !run.abandoned); freshSkills = before.filter((id) => !lockedFor(run.classId).includes(id)); });
  if (won) safely(() => run.stage === "depths" ? recordBottom(profile, run.classId as SpeciesId) : recordDawn(profile, run.classId as SpeciesId, run.heat));
  safely(() => { freshBond = !run.pals.crew.length || (run.wave < head + 2 && !run.pals.freed.length) ? [] : payBond(profile, run.pals.crew.map((p) => p.id)); });
  safely(() => payRivals(profile, run.rivals.met));
  if (!ordersRun && run.stage === "city") safely(() => { const n = settle(profile, run, !won && !secured && !run.abandoned), who = profile.nemesis && CLASSES[profile.nemesis.id as ClassId]?.title; if (n === "new" && who) news.push(() => setTimeout(() => toast(`${who.toUpperCase()} WILL REMEMBER YOU · EXPECT COMPANY`, true), 900)); });
  safely(() => recordFeats(profile, { stage: run.stage, killsBy: run.killsBy, level: run.level, evos: run.evos, kills: run.kills, heat: run.heat, wave: run.wave + 1, goldRats: run.goldRats, cells: run.dive?.found, marks: run.marks.list.filter((m) => m.woken).map((m) => m.kind), bell: run.marks.rang, dances: run.marks.dances, pacts: run.dive?.pacts, floor: run.tower?.best, climbs: run.tower?.climbs, struck: run.tower?.struck, early: run.tower?.early, minutes: run.tower?.found, jammed: run.tower?.jammed, work: run.deeds?.list.filter((o) => o.done).length, outwit: outwitted(run), extracted: secured,
    legendaries: secured ? run.found.filter((it) => it.rarity === "legendary").length : 0, fullGear: SLOTS.every((s) => !!run.gear[s]) }));
  safely(() => { if (run.cross?.wound) gild(profile, run.bossKinds, run.tower?.best ?? 0, run.tower?.climbs ?? 0); });
  safely(() => { for (const t of questRun(profile, run)) tellNote({ kind: "step", title: QUEST[t.quest].title, text: t.next?.line ?? t.done.done, color: QUEST[t.quest].color, who: QUEST[t.quest].who }); });
  safely(() => { freshUnlocks = checkUnlocks(profile); }); // after everything that may wake somebody
  if (ordersRun) {
    const o = ordersRun, r = bookOrders(profile, o, { score: run.score, wave: run.wave + 1, reached: run.law?.n ?? run.wave + 1, met: !!run.law?.met });
    if (r.first || (o.odd && newSign === o.law)) { newSign = null; news.push(() => setTimeout(() => toast(`A NEW SIGN BURNS IN LOWBELL · ${LAWS[o.law!].name.toUpperCase()}`, true), 600)); } else if (r.best) news.push(() => setTimeout(() => toast(o.odd ? "YOUR BEST ODD NIGHT" : o.day ? "YOUR BEST TONIGHT" : "NEW NIGHT ORDERS BEST", true), 600));
  }
  const how = won ? "won" : secured ? "extracted" : run.abandoned ? "abandoned" : "died";
  profile.history = [{ at: Date.now(), cls: run.classId, wave: run.wave + 1, score: Math.round(run.score), kills: run.kills, time: Math.round(run.time), how, ...(how === "died" && run.lastHit ? { by: run.lastHit } : {}), ...(ordersRun ? { orders: true } : {}), ...(ordersRun?.law ? { law: ordersRun.law } : {}), ...(run.stage === "depths" ? { depths: true } : {}), ...(run.tower ? { tower: run.tower.floor + 1 } : {}) } as RunEntry, ...(profile.history ?? [])].slice(0, 20);
  safely(() => { freshFeats = checkAchievements(profile); }); news.push(() => announceFeats(freshFeats, 900));
  // The saved night goes last, once its result is on the books.
  saveProfile(profile);
  clearSuspend();
  return booked;
}
function leaveRun() {
  $("world").classList.remove("dying");
  renderer.setWide(false);
  run = null;
  view = null;
  booked = null;
  $("hud").classList.add("hidden"); clearCards();
  closeOverlay();
  renderClass();
  renderDaily();
  enterHub(true);
}
function enterHub(arrive = false) {
  const ch = activeCharacter(profile);
  if (!ch) { scene = "intro"; startShowcase(); $("lobby").classList.remove("hidden"); fitFaces($("picks")); return; }
  if (!hub) { hub = new Hub(ch.appearance); const told = new Map<string, number>(); hub.news = (id) => { const at = profile.history?.[0]?.at ?? 0; if (told.get(id) === at) return null; told.set(id, at); return heard(profile, id, { depths: depthsOpen(), tower: towerOpen(), need: DEPTHS_AT }); }; }
  hub.look = ch.appearance;
  syncHub(); rouse(); newDecks();
  mapUp();
  renderer.setMap(hub.map);
  if (arrive) { hub.arriveAtPortal(); toast("BACK IN LOWBELL"); }
  showcase = null;
  scene = "hub";
  $("lobby").classList.add("hidden");
  $("hubhud").classList.remove("hidden");
  $("hub-name").textContent = ch.name;
  joinTown();
  renderLockerBadge();
  // A stroke that came home: the last two and the whole bell have their own moment, the others lie at its foot.
  if (arrive) bellHint(1100, true); else if (!bellTold) bellHint(2600); bellTold = true;
  if (!profile.runs && !profile.first?.molt) { const f = (profile.first ??= {}); f.molt = f.steps = true; saveProfile(profile); syncHub(); tellNote(firstWord); }
  const open = freshlyOpen(profile); if (open) { saveProfile(profile); tellNote({ kind: "word", over: "NEW IN LOWBELL", color: "#ffd25c", ...open }); }
}
const bellHint = (ms: number, arrive = false) => setTimeout(() => { if (scene === "hub" && !overlayMode && !(arrive && bellTime()) && loose(profile).length) toast("SOMETHING LIES AT THE FOOT OF THE BELL · HEAD OF THE HALL", true); }, ms);
// Expedition prep: the class and loadout screen, opened from the portal.
function enterPrep() {
  if (!hub) return;
  if (loadSuspend()) { offerResume(); return; } // an open night comes first
  scene = "prep"; hub.skate.stow(true);
  $("hubhud").classList.add("hidden");
  $("lobby").classList.remove("hidden"); fitFaces($("picks"));
  renderPicks();
  renderClass();
  renderPlace();
}
function useStation(s: Station) {
  if (s.shut) { toast(`CLOSED · ${s.shut.replace(/\.$/, "").toUpperCase()}`); return; }
  hub?.skate.stow(s.id !== "statue"); // no boards indoors
  if (s.id === "portal") { place = "city"; enterPrep(); }
  else if (s.id === "depths" && depthsOpen()) { place = "depths"; enterPrep(); }
  else if (s.id === "arena" && towerOpen()) { place = "tower"; enterPrep(); }
  else if (s.id === "locker") openStash();
  else if (s.id === "mirror") openCharacter(false);
  else if (s.id === "merchant") openShop();
  else if (s.id === "board") openContracts();
  else if (s.id === "shelter") openShelter();
  else if (s.id === "statue") pickStatue(s.species as ClassId);
  else if (s.id === "workshop") openWorkshop("upgrade");
  else toast(`${s.label.toUpperCase()} OPENS SOON`);
}
// Statues in the Hall of Strays pick the character you play.
function pickStatue(sp: ClassId) {
  if (!isUnlocked(profile, sp)) { toast(`${CLASSES[sp].title.toUpperCase()} IS STILL ASLEEP`); sound.play("thunk"); return; }
  classId = sp;
  syncHub();
  renderPicks(); renderClass();
  toast(`YOU ARE NOW ${CLASSES[sp].title.toUpperCase()}`, true);
}
/** Who stands in the Hall with open eyes, and how far the others are. */
function syncStatues() { if (!hub) return; hub.unlocked = new Set(CLASS_IDS.filter((c) => isUnlocked(profile, c))); hub.stir = ALL_AWAKE ? {} : Object.fromEntries(SLEEPERS.map((s) => [s, stirring(profile, s)])); }
/** Somebody was earned down here, by a fish or a story, or long ago in an old save: the Hall says so. */
function rouse() {
  if (ALL_AWAKE) return;
  const up = checkUnlocks(profile); if (up.length) { saveProfile(profile); tellNote(wokeNote(up)); sound.play("found"); } syncStatues();
}
function syncHub() {
  if (!hub) return;
  hub.skate.deck = deckOf(profile); hub.skate.sound = sound; hub.skate.onLine = lineDone;
  hub.spotter.host = placeHost;
  hub.bell.link = { profile: () => profile, open: () => bellStation(host), play: (c) => sound.play(c) }; hub.bell.refresh(); hub.odd.link = { done: () => oddDone(profile), open: () => { sound.play("page"); openOrders("odd"); } }; hub.tale.link = { profile: () => profile, call: (c) => tellNote({ kind: "new", over: c === CHAPTERS[0] ? undefined : "A NEW CHAPTER", title: "Thirteen Tolls", text: c.call, color: TALE_COLOR, who: c.who }) };
  hub.folk.link = { profile: () => profile, save: () => saveProfile(profile), tale: (title, text) => readCard({ kind: "story", title, lines: [{ text }], foot: "Noted on your world map" }), quest: (p) => hub!.quests.talk(p) };
  hub.quests.link = { profile: () => profile, save: () => { announceFeats(checkAchievements(profile), 2400); saveProfile(profile); rouse(); }, open: placeOpen, talk: (s) => { hub!.travel = null; hub!.skate.stow(true); talkView.show(s); }, tell: tellNote, changed: () => questLine(profile, bookHost) }; mend(profile); hub.quests.refresh(); questLine(profile, bookHost);
  syncStatues();
  hub.selected = classId;
  hub.setYard(PAL_IDS.filter((id) => palsOf(profile).bond[id]));
  hub.records = { wave: profile.bestWave, score: profile.best, kills: profile.kills, runs: profile.runs };
  // A new save sees the shops and the books open one after the other (game/shutters).
  for (const s of hub.stations) if (s.id in SHOPS) s.shut = skillsOpen(classId) ? undefined : shutSign(profile, s.id);
  for (const id of Object.keys(TILES)) $(`hub-${id}`).classList.toggle("hidden", !skillsOpen(classId) && !tileOpen(profile, id));
  // The left gate leads down into The Depths once a Stray has lasted to wave 10.
  const g = hub.stations.find((s) => s.id === "depths");
  if (g) {
    const open = depthsOpen();
    g.soon = !open; g.label = open ? "The Depths" : "Sealed Gate";
    g.prompt = open ? "Go down into the sewers" : `Sealed. Last to wave ${DEPTHS_AT} up in the city and Rivets lets you through.`;
  }
  // The right gate opens for whoever has brought one stroke of the bell back.
  const a = hub.stations.find((s) => s.id === "arena");
  if (a) {
    const open = towerOpen();
    a.soon = !open; a.label = open ? "The Tower" : "Chained Gate"; a.hint = open ? "Thirteen seconds to a room, and whoever you just were climbs with you. A Tollkeeper waits on every landing." : "Behind the chains something ticks. Beat any Tollkeeper, and the stroke you bring back opens it.";
    a.prompt = open ? "Climb the clock tower" : "Chained. Bring back one stroke of the bell: beat any Tollkeeper.";
  }
}
// The stations of the town are painted places (ui/stage); this is what they need from here.
const host: Host = {
  load: () => (profile = loadProfile()), profile: () => profile, save: () => { saveProfile(profile); questLine(profile, bookHost); }, overlay: (html, mode) => overlay(html, mode), close: () => closeOverlay(),
  claim: (i, pay) => { const got = pay(i); if (got) { const f = feats(profile); f.contracts = (f.contracts ?? 0) + 1; announceFeats(checkAchievements(profile), 400); saveProfile(profile); } return got; },
  sound: (c) => sound.play(c), toast: (t, big) => toast(t, big), badge: () => renderLockerBadge(), gear: () => { if (!$("lobby").classList.contains("hidden")) renderGear(); },
  me: () => { const a = activeCharacter(profile)?.appearance, f = a ? figureNow(a, "front", "idle", 0) : speciesAtlas(classId as SpeciesId).portrait, c = document.createElement("canvas"); c.width = f.width; c.height = f.height; pen(c).drawImage(f, 0, 0); return c; },
  night: () => { if ($("lobby").classList.contains("hidden")) { place = "city"; enterPrep(); } },
};
const openShop = () => shopStation(host);
const openContracts = () => boardStation(host);
// ---------------------------------------------------------------- workshop
const matIcon = (m: string) => pickupSprite(`mat:${m}`).toDataURL();
function matChips(m: Partial<Mats>, have?: Mats) {
  return MAT_IDS.filter((id) => (m[id] ?? 0) > 0).map((id) => `<span class="mat ${have && have[id] < (m[id] ?? 0) ? "short" : ""}" title="${MATERIALS[id].name}"><img class="px" src="${matIcon(id)}" alt=""/>${m[id]}</span>`).join("");
}
const openWorkshop = (tab: Tool) => workStation(host, tab);
// The drawn map (gfx/worldmap): a small one that moves along in the corner, the whole world on M or a tap on the small one.
let worldMap: WorldMap | null = null, banner: RegionBanner | null = null;
function mapUp() {
  if (!hub || worldMap) return; const h = hub, seen = () => worldOf(profile).seen, mark = (flag: string) => { if (!seen().includes(flag)) { seen().push(flag); saveProfile(profile); } };
  meetAnimals(h); worldMap = new WorldMap(h, { seen, mark, stamps: () => worldOf(profile).stamps, ride: (x, y) => { h.travel = null; h.travelTo(x, y); return !!h.travel; }, close: closeOverlay, sound: (c) => sound.play(c) });
  const map = worldMap, reads = (r: Renderer, y0: number, y1: number) => h.spotter.reads(r, y0, y1);
  h.systems.unshift((banner = new RegionBanner(h, seen, mark, () => sound.play("c:region"), reads, () => !!overlayMode || h.folk.people.some((p) => p.page >= 0), openThing))); h.systems.push({ step: () => map.walk() }); // first, so that every sign and every word is drawn over it
}
// The book of everybody who is awake (data/critters) and what the people of a region lend to whoever filled its page.
const toysOf = (r: RegionId) => hub?.spots.filter((s) => s.kind === "toy" && s.region === r).map((s) => s.n ?? 0) ?? [];
/** One thing that is still open on the page of a region, for the line under its name. */
function openThing(r: RegionId) { const q = pageOf(r, worldOf(profile), toysOf(r)).find(([, n, m]) => n < m); return q ? `${q[0]}: ${q[1]} of ${q[2]}` : null; }
function lendThings() {
  if (!hub) return; const w = worldOf(profile); for (const r of Object.keys(KEEPSAKES) as RegionId[]) if (!w.notes?.includes(`gift:${r}`) && pageFull(r, w, toysOf(r))) { (w.notes ??= []).push(`gift:${r}`); saveProfile(profile); toast(`${KEEPSAKES[r].say}. It waits in the Mirror`, true); sound.play("found"); }
  lendHeld(lent(w));
}
function meetAnimals(h: Hub) {
  h.life.known = (id) => met(worldOf(profile), id); let t = 1.5;
  h.life.met = (id) => { const w = worldOf(profile); if (met(w, id)) return; (w.critters ??= []).push(id); saveProfile(profile); sound.play("star"); toast(`In your passport: ${CRITTER[id].name} · ${w.critters.length} of ${CRITTERS.length}`); };
  h.systems.push({ step: (dt) => { if ((t -= dt) < 0) { t = 2; lendThings(); } } });
}
function openMap() {
  if (!hub || scene !== "hub" || overlayMode || !worldMap) return;
  overlay("", "map"); $("overlay").classList.add("map"); worldMap.show($("overlay"));
}
$("hub-map").onclick = openMap;
// The map of a night (ui/nightmap): the night stands still while one looks at it.
const nightMap = new NightMapPage({ close: () => resume(), sound: (c) => sound.play(c), keys: { get map() { return keyOf("map"); }, close: "Esc" } });
function openNightMap() { if (!run || run.phase !== "play" || overlayMode || scene !== "run" || run.bossIntro > 0) return; run.phase = "paused"; overlay(nightMap.html(run), "nightmap"); $("overlay").classList.add("map"); nightMap.show($("overlay"), run); }
$("minimap").onclick = openNightMap;
let hubMapT = 0;
function drawHubMap(now: number) {
  if (!hub || !worldMap || now - hubMapT < 66) return;
  const cv = $<HTMLCanvasElement>("hub-map"), slim = innerWidth <= 640, w = slim ? Math.max(80, Math.min(140, innerWidth - 250)) : 180, h = slim ? 46 : 132; if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  worldMap.mini(cv.getContext("2d")!, cv.width, cv.height, Math.min(0.2, (now - hubMapT) / 1000)); hubMapT = now;
  const g = banner!.region, el = $("hub-quarter"); if (el.textContent !== g.name) { el.textContent = g.name; el.style.color = g.color; }
}

function onEvent(kind: string, text: string, data?: unknown) {
  if (kind === "toast") toast(text);
  if (kind === "wave") { toast(text, true); renderAffinity(); if (!run?.boss) sound.play("c:wave"); } // a keeper brings his own bell
  if (kind === "boss") bossCard(text);
  if (kind === "phase2") phaseCut(text, data as string);
  if (kind === "laststand") toast("LAST STAND · TWO MOVES IN A ROW", true);
  if (kind === "ult") ultCard(text, data as ClassId);
  if (kind === "evo" && run) { const d = SKILLS[data as keyof typeof SKILLS], fused = !!run.skill(d.id)?.fused; ultCard(text, run.classId, fused ? "FUSION" : `${d.name.toUpperCase()} · EVOLUTION`, fused ? "#ff4fd8" : "#ffd25c", icon(d.icon)); }
  if (kind === "ascend") { ultCard(text, data as ClassId, "ASCENSION", ASCENDS); toast(ASCENSIONS[data as ClassId].text); renderSkills(); }
  if (kind === "ultready") { toast(`ULTIMATE READY · ${pressHint("ult", "Y", "ULT")}`, true); }
  if (kind === "ultup") { toast(text, true); }
  if (kind === "combo") toast(`${text} · ${data} CHAIN`, true);
  if (kind === "lawmet") { const L = LAWS[text as LawId]; if (ordersRun?.odd) { const e = ((profile.odd ??= {})[L.id] ??= { score: 0, best: 0, tries: 0 }); if (!e.done) { e.done = Date.now(); newSign = L.id; saveProfile(profile); } sound.play("star"); introduce(L.color, "GOAL REACHED · IT COUNTS, WHATEVER HAPPENS NOW", L.name, L.done); } }
  if (kind === "cityyours") { toast("THE CITY IS YOURS", true); setTimeout(() => toast("ENDLESS NIGHT · THE BOSSES RETURN STRONGER", true), 1400); }
  if (kind === "nightevent") toast(`TONIGHT: ${text.toUpperCase()} · ${String(data).toUpperCase()}`, true);
  if (kind === "newfoe") foeCard(data as keyof typeof ENEMIES);
  if (kind === "levelup") openLevelUp();
  if (kind === "arcana") openArcana();
  if (kind === "crossing") crossCard(text);
  if (kind === "job") { const D = MISSION[text as MissionKind]; if (data === "offer") toast(`${D.who.toUpperCase()} NEEDS A HAND`); else if (data === "won") toast(`${D.name.toUpperCase()} · DONE`, true); }
  if (kind === "questitem") { toast(`${text.toUpperCase()} · IT GOES DOWN TO LOWBELL WITH YOU`, true); }
  if (kind === "deed") workEvent(text, data as Parameters<typeof workEvent>[1], diveHost);
  if (kind === "mark") { toast(`${text} WAKES · ${data} OF 5`.toUpperCase(), true); }
  if (kind === "rival") versus(text as ClassId, !!data && data !== "again", data === "again");
  if (kind === "learned" && run) { introduce(ABILITIES[data as ClassId].color, `LEVEL ${LEARN} · YOUR ABILITY · ${pressHint(keyOf("use") === abilityKey(run) ? "use" : "ability", "LB", "ITS BUTTON")}`, text, ABILITIES[data as ClassId].short); warmCards(); }
  if (kind === "grown") { const d = ABILITIES[data as ClassId], g = d.grows.flat().find((q) => q.id === text)!; introduce(d.color, `${d.name.toUpperCase()} GROWS`, g.name, g.short); }
  if (kind === "rivalup") ultCard("Awakened", text as ClassId, "RIVAL", RIVAL_COLOR[text as ClassId], cutFigure(...rivalFace(text as ClassId)));
  if (kind === "rivaldown") introduce(RIVAL_COLOR[text as ClassId], "DUEL WON · WALK TO YOUR CHOICE", CLASSES[text as ClassId].title, `"${RIVALS[text as ClassId].beaten}"`);
  if (kind === "rivalhand") { introduce(RIVAL_COLOR[text as ClassId], "THEY WILL TURN UP AT THE NEXT BOSS", "Handshake", `"${RIVALS[text as ClassId].hand}"`); crewKey = "-"; }
  if (kind === "rivalbag") introduce("#ffcf4a", data === "over" ? "THEY HAVE HAD ENOUGH OF YOU" : "THEY WILL BE BACK FOR IT", "The bag is yours", `"${RIVALS[text as ClassId].bag}"`);
  if (kind === "rivalhelp") { toast(`${CLASSES[text as ClassId].title.toUpperCase()} IS HERE TO HELP`, true); crewKey = "-"; }
  if (kind === "pound") { toast("LOCKED UP NEARBY · FOLLOW THE PAW", true); sound.play("bark"); }
  if (kind === "pal") { const d = PALS[text as PalId]; introduce(d.color, `${d.kind.toUpperCase()} · FREE`, `${d.name} tags along`, d.hello); sound.play(PAL_VOICE[text as PalId]); if ($("coach").dataset.tip === "pound") coachT = Math.min(coachT, 0.01); }
  if (kind === "palrank") { const d = PALS[text as PalId], n = Number(data); toast(`${d.name.toUpperCase()} TRUSTS YOU MORE · ${d.ranks[n - 2].toUpperCase()}`, true); sound.play("level"); }
  if (kind === "palrise") introduce(PALS.gran.color, "GRAN PLAYS DEAD WITH YOU", "Nobody was dead", "\"See? Works every time.\"");
  if (kind === "bell" && !run?.tower) introduce("#a8c0ff", "ALL FIVE ARE AWAKE", text, "Nobody built it. Everybody stops to listen.");
  if (kind === "district") { toast(`DISCOVERED: ${text}`, true); sound.play("c:quarter"); }
  if (kind === "item") lootCard(data as { item: Item; equipped: boolean; jackpot: boolean });
  if (kind === "extracted") { coachT = 0; $("coach").classList.add("hidden"); } // no advice about a van that has just left
  // Death drains the colour out of the night before the report comes up.
  if (kind === "dead") $("world").classList.add("dying");
  if (kind === "victory" && run?.dawn === "home") return; // the morning goes on first (openDawn), and ends on the last page
  if (kind === "dead" || kind === "victory" || kind === "extracted") { const r = run; setTimeout(() => { if (run === r && !halted) openEnd(); }, kind === "extracted" ? HOME_SECONDS * 1000 : kind === "dead" ? 1700 : 900); }
  if (kind === "room") { const r = data as Room; $("place").classList.remove("play"); toast(text, true); const hint = r.kind === "flood" && run?.dive?.rails ? "IT STILL RUNS · STEP ON A VALVE TO CALL IT YOURSELF" : ROOM_HINT[r.kind]; if (hint) toast(hint); renderAffinity(); }
  if (kind === "note") foundNote(data as number);
  if (kind === "roomclear") toast(text, true);
  if (kind === "floor") {
    view?.enterMap();
    const w = $("world"); w.classList.remove("falling"); void w.offsetWidth; w.classList.add("falling");
    placeCard(data as number, text);
    setTimeout(() => { if (run?.dive) toast("TAKE THE LIFT UP WITH EVERYTHING, OR GO DEEPER"); }, 3600);
  }
  if (run?.tower) towerEvent(kind, text, data);
  if (run?.dive) { diveEvent(run, kind, text, data, diveHost); if ((kind === "find" || kind === "pair") && noteKept(feats(profile), kind, data)) saveProfile(profile); }
  if (kind === "exfil") { toast(`EXTRACTION VAN ARRIVED · ${EXFIL_WINDOW}s · SECURE YOUR LOOT`, true); }
}

const diveHost: DiveHost = { toast: (t, big) => toast(t, big), introduce, key: () => (TOUCH ? "TAP" : keyOf("use")), press: () => pressHint("use", "X", "ITS BUTTON"), use: () => { if (run?.phase === "play") openShrine(); } };
function towerEvent(kind: string, text: string, data: unknown) {
  if (!run?.tower) return; const tw = run.tower;
  if (kind === "tower" && (data as Stair).goal === "minute") { view?.enterMap(); renderAffinity(); introduce("#fff0a8", "BETWEEN TWELVE AND ONE", "The Minute That Is Missing", "Everybody you were is already at the table."); return; }
  if (kind === "tower") { const s = data as Stair; view?.enterMap(); renderAffinity(); $("place").classList.remove("play"); if (s.goal !== "mirror") { toast(text, true); toast(GOAL_HINT[s.goal].toUpperCase()); } if (s.works !== "none") toast(`${WORKS_NAME[s.works]} · ${s.works === "counter" ? "WHOEVER YOU WERE STARTS AT THE END" : "KEEP OUT OF THEIR WAY"}`); }
  if (kind === "towerfloor" && data) quarterCard(tw.floor);
  if (kind === "bell" && text) toast(text === "mirror" ? "YOUR OWN FOOTPRINTS ARE AFTER YOU" : "THE BELL · ONE MORE OF YOU JOINS IN");
  if (kind === "bell" && !text && tw.floor === 0 && (data as number) === 1) toast("WHO YOU WERE WALKS THE SAME WAY AGAIN", true);
  if (kind === "towerclear") toast(text, true);
  if (kind === "landing") { toast(text, true); setTimeout(() => { if (run?.tower?.state === "landing") toast("TAKE THE LIFT DOWN WITH EVERYTHING, OR CLIMB ON"); }, 2600); }
  if (kind === "mirror") versus(text as ClassId, true);
}
function quarterCard(floor: number) {
  const q = Math.min(3, Math.floor((floor % 13) / 4)), [color, line, again] = QUARTERS[q];
  introduce(color, `THE TOWER · FLOOR ${floor + 1}`, TOWER_NAMES[q], floor < 13 ? line : again);
}
// The name of a floor of The Depths, the way a place introduces itself: large, brief, and out of the way of the fight.
const PLACES: [color: string, line: string, again: string][] = [
  ["#8af4ff", "Built to hold the rain. It holds other things now.", "The same rain, further down."],
  ["#ffd08a", "Every door that ever went missing upstairs ended up here.", "They have been digging since you left."],
  ["#8ac8ff", "The pressure never dropped. Nobody asked why.", "Warmer than it should be."],
  ["#8affd8", "A bath house once. The sea came in and stayed.", "The water remembers you."],
  ["#ffd88a", "The last train left in 1931. It has not arrived yet.", "Mind the gap. It is wider here."],
];
let placeTimer = 0, noteTimer = 0;
/** A walled-off cell holds a page of somebody's story. It is kept for good the moment it is found, and stays readable in the Codex. */
function foundNote(floor: number) {
  const f = feats(profile), read = (f.notes ??= []), i = nextNote(read, floor); if (i < 0) return;
  read.push(i); saveProfile(profile);
  const el = $("note"), n = NOTES[i]; el.querySelector("small")!.textContent = n.from; el.querySelector("p")!.textContent = n.text; el.querySelector("em")!.textContent = `Note ${read.length} of ${NOTES.length} · kept in the Codex`;
  el.classList.remove("play"); void el.offsetWidth; el.classList.add("play"); clearTimeout(noteTimer); noteTimer = window.setTimeout(() => el.classList.remove("play"), 11000);
}
function placeCard(floor: number, name: string) {
  if (!$("boss-cut").classList.contains("hidden") && $("boss-cut").classList.contains("play")) return; // never across a boss's entrance
  const [color, line, again] = PLACES[floor % PLACES.length];
  introduce(color, `THE DEPTHS · FLOOR ${floor + 1}`, name, floor < PLACES.length ? line : again);
}
// A duel starts with the two of them face to face: halves slam in from both sides, the word in the middle, then the street.
let versusTimer = 0;
function versus(id: ClassId, angry: boolean, again = false) {
  if (!run) return;
  const el = $("versus"), me = run.classId, up = (view?.waking?.rank ?? 0) >= 3;
  el.style.setProperty("--a", RIVAL_COLOR[me]); el.style.setProperty("--b", RIVAL_COLOR[id]);
  el.innerHTML = `<div class="half a"><img src="${rivalPicture(me, "strike", up)}" alt=""/><b>${esc(CLASSES[me].title)}</b></div><div class="half b"><img src="${rivalPicture(id, "strike", angry)}" alt=""/><b>${esc(CLASSES[id].title)}</b></div><strong>VS</strong>${again ? `<u>${esc(CLASSES[id].title)} remembers you</u>` : ""}<p>"${esc(again ? RIVALS[id].again : run.tower ? "You went on. I stayed at the top and counted your steps." : angry ? RIVALS[id].grudge : RIVALS[id].hello)}"</p>`;
  $("place").classList.remove("play");
  el.classList.remove("hidden", "play"); void el.offsetWidth; el.classList.add("play");
  clearTimeout(versusTimer); const fast = run.law?.pace(1) ?? 1; el.style.setProperty("--len", `${(2.45 / fast).toFixed(3)}s`); versusTimer = window.setTimeout(() => el.classList.add("hidden"), (VERSUS_SECONDS * 1000 + 150) / fast);
}
function introduce(color: string, over: string, name: string, line: string) {
  const el = $("place"); el.style.setProperty("--c", color);
  el.querySelector("small")!.textContent = over; el.querySelector("b")!.textContent = name; el.querySelector("em")!.textContent = line;
  el.classList.remove("play"); void el.offsetWidth; el.classList.add("play"); clearTimeout(placeTimer); placeTimer = window.setTimeout(() => el.classList.remove("play"), 4200);
}

// ---------------------------------------------------------------- HUD
// Big slanted name cards for ultimates and boss entrances.
let cardTimer = 0;
let bossBannerStartsAt = Number.POSITIVE_INFINITY, bossBannerEndsAt = Number.POSITIVE_INFINITY;
let bossCutEndsAt = Number.POSITIVE_INFINITY, bossCutHushed = false;
// Ultimates fire with a fighting-game cut-in (owner 26.10.: "epic, a great feel"): cinema bars, a slanted band that opens
// like a blade cut (gfx/cutin) with the Waker's face large in it, and the name of the move beside it, word by word.
let cutRaf = 0;
const CUT_MS = 1700;
/** The face of the Waker as awakened as it is right now, large, on a band of this colour. */
const faceOf = (cls: ClassId): [string, () => HTMLCanvasElement] => { const look = view?.waking, rank = Math.min(2, look?.rank ?? 0); return [`${cls}:${rank}:${look?.el ?? ""}`, () => speciesAtlas(cls as SpeciesId, look && { ...look, rank }).frames.idle[0]]; };
const cutFace = (cls: ClassId, color: string) => cutFigure(...faceOf(cls), color);
const ASCENDS = "#ffd25c"; // the band of an ascension
/** The bar is half full, or the golden relic lies there: the face for the banner is painted now, a little each frame, so that nothing stops when the moment comes. */
const faceAhead = (r: Run, ms: number) => (!r.rivals.foe || cutAhead(...rivalFace(r.rivals.foe.id), ms)) && (r.ult < 0.5 || cutAhead(...faceOf(r.classId), ULTIMATES[r.classId].color, ms)) && (!r.pickups.some((p) => p.kind === "relic") || cutAhead(...faceOf(r.classId), ASCENDS, ms));
/** A rival awakens in the middle of a duel: theirs is painted from the first bow on. */
const rivalFace = (id: ClassId): [string, () => HTMLCanvasElement, string] => [`rival:${id}`, () => rivalStand(id), RIVAL_COLOR[id]];
// Evolutions and fusions reuse the band in gold with the skill's icon instead of the Waker.
function ultCard(name: string, cls: ClassId, label = "ULTIMATE", color = ULTIMATES[cls].color, art?: string | ReturnType<typeof cutFigure>) {
  const el = $("ult-cut"), cv = $<HTMLCanvasElement>("ult-band"), title = $("ult-name"), icon = typeof art === "string" ? art : "";
  el.classList.toggle("evo", !!icon);
  el.style.setProperty("--ult", color);
  $("ult-who").textContent = `${CLASSES[cls].title.toUpperCase()} · ${label}`;
  title.innerHTML = name.split(" ").map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(" ");
  const cut = cutIn(cv, innerWidth, innerHeight, CUT_MS, color, icon ? null : typeof art === "object" ? art : cutFace(cls, color));
  if (icon) ($("ult-art") as HTMLImageElement).src = icon;
  el.style.setProperty("--x", `${Math.round(cut.x)}px`); el.style.setProperty("--y", `${Math.round(cut.y)}px`); el.style.setProperty("--high", `${cut.high}px`); el.style.setProperty("--fit", "1");
  el.classList.remove("hidden", "play"); void el.offsetWidth;
  // Long names are set smaller until they stand on the band.
  el.style.setProperty("--fit", String(Math.min(1, cut.wide / Math.max(1, title.offsetWidth)))); el.classList.add("play");
  cancelAnimationFrame(cutRaf); const t0 = performance.now(), step = () => { const t = performance.now() - t0; cut.draw(t); if (t < CUT_MS) cutRaf = requestAnimationFrame(step); }; step();
  clearTimeout(cardTimer);
  cardTimer = window.setTimeout(() => el.classList.add("hidden"), CUT_MS);
}
/** Plays a card from the beginning. One that was hidden starts by itself; only one that is showing has to be laid out once
 *  without its animations, and that is a layout of the whole page on the spot. */
function replay(el: HTMLElement, ...as: string[]) { const on = !el.classList.contains("hidden"); el.classList.remove("hidden", "play", "p2"); if (on) void el.offsetWidth; el.classList.add("play", ...as); }
function bossCard(name: string) {
  const el = $("boss-card");
  const two = run?.duo?.pair, def = two ? ENEMIES[two.who[0]] : Object.values(ENEMIES).find((d) => name.startsWith(d.name)), ring = ringWords(run);
  $("boss-card-wave").textContent = run ? (run.tower ? `TOLLKEEPER · FLOOR ${run.tower.floor + 1}` : run.dive ? `BOSS · FLOOR ${run.dive.floor + 1}` : `BOSS · WAVE ${run.wave + 1}`) : "BOSS";
  $("boss-card-name").textContent = "NO WAY OUT";
  $("boss-card-title").textContent = ring.card;
  $("boss-card-blurb").textContent = ring.read; $("boss-card").classList.toggle("air", !!ring.read); $("boss-card").style.setProperty("--c", run ? airColor(run) : "#ff7a1a");
  bossBannerStartsAt = (run?.time ?? 0) + BOSS_CUT_SECONDS + BOSS_BANNER_DELAY_SECONDS;
  bossBannerEndsAt = bossBannerStartsAt + BOSS_BANNER_SECONDS;
  bossCutEndsAt = (run?.time ?? 0) + BOSS_CUT_SECONDS; bossCutHushed = true;
  el.classList.add("hidden"); el.classList.remove("play", "paused");
  // The entrance: the lair, the boss as a silhouette that a flash gives its colours, its name beside it (owner
  // 22.12.: the red band looked cheap).
  $("place").classList.remove("play");
  const cut = $("boss-cut");
  $("boss-cut-wave").textContent = $("boss-card-wave").textContent;
  bossName(name, def?.kind);
  $("boss-cut-title").textContent = two ? "Two at once" : def?.title ?? "";
  $("boss-cut-line").textContent = two ? two.line : entranceLine(def?.kind);
  // From wave 20 on it says what is new and how to get out of it (game/late).
  const late = run?.boss?.boss?.late; $("boss-cut").classList.toggle("two", (late?.tricks.length ?? 0) > 1); const game = ownGame(run); $("boss-cut-new").innerHTML = (game ? `<span class="own"><b>${esc(game.name.toUpperCase())}</b>${esc(game.read)}</span>` : "") + (late?.tricks ?? []).map((t, i) => `<span><b>${i && late!.lent ? `BORROWED FROM ${esc(late!.lent.toUpperCase())}` : "NEW"} · ${esc(t.name.toUpperCase())}</b>${esc(t.read)}</span>`).join("");
  cut.classList.remove("p2"); cut.classList.toggle("pair", !!two); if (def) playArt(def.kind, 0, ENTRANCE, BOSS_CUT_SECONDS * 1000, two ? undefined : GAGS[def.kind], two?.who);
  // Its own lair fills the screen (the fight stands still until the entrance is over).
  cut.style.setProperty("--scene", def && SCENES.has(def.kind) ? `url("${asset(`brand/scene/${def.kind}.webp`)}")` : "none");
  // The side feeds stay out of the name card too (owner 11.11.: an enemy card sat across the boss's name).
  for (const id of ["toasts", "intel", "loot"]) $(id).classList.add("hush");
  replay(cut);
}
// The boss in the cut-in moves (owner 17.11.: "a short cinematic, 3-5 seconds"): its posed figure plays the given
// animations one after the other across the cut-in, on a canvas of its own. Its poses are painted long before
// (bossAhead); what is missing is painted when it is shown.
let artRaf = 0;
/** The boss at whole pixels, as large as its half of the screen takes, measured by how it stands. Swings reach out past
 *  that; the box is even around the standing figure and its feet, so it does not jump between poses. */
function fitArt(stand: Box, reach: Box, side = 0): Box {
  const img = $("boss-art"), p2 = $("boss-cut").classList.contains("p2"), tall = innerHeight > innerWidth;
  const k = Math.max(1, Math.min(Math.floor((innerHeight * (tall ? (p2 ? 0.2 : 0.4) : p2 ? 0.42 : 0.66)) / stand.h), Math.floor((innerWidth * (tall ? 0.86 : p2 ? 0.34 : 0.56)) / stand.w)));
  const cx = stand.x + stand.w / 2, hw = Math.ceil(Math.max(cx - reach.x, reach.x + reach.w - cx, side)), feet = stand.y + stand.h, low = Math.max(0, reach.y + reach.h - feet, side ? 6 : 0);
  img.style.width = `${hw * 2 * k}px`; img.style.height = `${(feet - reach.y + low) * k}px`; img.style.margin = `0 ${Math.round((stand.w / 2 - hw) * k)}px ${-low * k}px`;
  return { x: Math.round(cx - hw), y: reach.y, w: hw * 2, h: feet - reach.y + low };
}
// The name, a line for each word, in the boss's colour.
function bossName(name: string, kind?: string) {
  $("boss-cut-name").innerHTML = name.toUpperCase().split(" ").map((w, i) => `<span style="--i:${i}">${esc(w)}</span>`).join(" ");
  $("boss-cut").style.setProperty("--ult", (kind && BOSSES[kind as keyof typeof BOSSES]?.color) || "#ffd25c");
}
function playArt(kind: string, v: number, anims: string[], ms: number, gag?: (c: CanvasRenderingContext2D, t: number, x: number, y: number) => void, two?: [EnemyKind, EnemyKind]) {
  const rig = bossRig(kind, v), cv = $<HTMLCanvasElement>("boss-art");
  cancelAnimationFrame(artRaf); const pair = two && twoOnStage(cv, two, anims, ms);
  if (pair) { const t0 = performance.now(), step = () => { const t = performance.now() - t0; if (t > ms) return; pair(t); artRaf = requestAnimationFrame(step); }; artRaf = requestAnimationFrame(step); return; }
  const list = rig ? anims.filter((a) => rig.has(a)) : [], reach = list.length ? rig!.reach(list, ms) : null, stand = rig?.reach(["idle"], 0) ?? reach;
  if (!rig || !reach || !stand) { cv.width = cv.height = 1; return; }
  // Every pose is cut to the same box, so the boss sits in the middle of its half and does not jump between them.
  const box = fitArt(stand, reach, gag ? 96 : 0), per = ms / list.length, t0 = performance.now(), c = cv.getContext("2d")!; let shown = "";
  cv.width = box.w; cv.height = box.h;
  const step = () => {
    const t = performance.now() - t0;
    if (t > ms) return;
    const i = Math.min(list.length - 1, Math.floor(t / per)), a = list[i], { k } = rig.at(a, (t - i * per) / 1000);
    const beat = gag ? Math.floor(t / 40) : 0; if (shown !== `${a}:${k}:${beat}`) { shown = `${a}:${k}:${beat}`; c.clearRect(0, 0, box.w, box.h); c.drawImage(rig.frame(a, k), -box.x, -box.y); gag?.(c, t / 1000, box.w >> 1, stand.y + stand.h - box.y); }
    artRaf = requestAnimationFrame(step);
  };
  artRaf = requestAnimationFrame(step); // not in the picture that brings him: that one has enough to do, and the card still has no opacity in it
}
// The next boss is known long before it comes: its poses, its still pictures and the picture of its lair are made ready a
// few milliseconds per frame, both phases (gfx/warm). Looks only, the run does not notice.
let ahead: { kind: EnemyKind; it: Generator<void, void, void> | null; lair: HTMLImageElement } | null = null, aheadWave = -1, aheadN = 0, aheadKind: EnemyKind | undefined;
function bossAhead(r: Run, ms: number) {
  const soonest = r.boss ? null : nextTurn(r), i = soonest?.wave ?? r.wave + 5 - ((r.wave + 1) % 5), mate = r.second?.kind ?? soonest?.pair?.who[1];
  if (!ahead || i !== aheadWave || r.boss) { aheadWave = i; aheadKind = r.boss?.kind ?? (r.tower ? towerKeeper(r.tower.climb, r.tower.quarter) : r.dive ? DEPTHS_BOSSES[((i + 1) / 5 - 1) % DEPTHS_BOSSES.length] : soonest?.kind ?? waveDef(i, r.stage, undefined, r.rules).boss); }
  if (!aheadKind) return;
  if (ahead?.kind !== aheadKind) { const lair = new Image(); if (SCENES.has(aheadKind)) lair.src = asset(`brand/scene/${aheadKind}.webp`); ahead = { kind: aheadKind, it: mate ? (function* (a: EnemyKind, b: EnemyKind) { yield* bossSlices(a, b); yield* bossSlices(b, a); })(aheadKind, mate) : bossSlices(aheadKind), lair }; }
  for (const t0 = performance.now(); ahead.it && performance.now() - t0 < ms;) if (ahead.it.next().done) ahead.it = null;
}
// Phase two gets its own cut-in: the screen shakes, the band comes in black and burning in the boss's colour, and the
// boss transforms in it (its phase-change animation), with the line of the moment under its name.
function phaseCut(line: string, kind: string) {
  bossBannerStartsAt = bossBannerEndsAt = Number.POSITIVE_INFINITY;
  bossCutEndsAt = (run?.time ?? 0) + BOSS_PHASE_CUT_SECONDS; bossCutHushed = true;
  $("boss-card").classList.add("hidden"); $("boss-card").classList.remove("play", "paused");
  const def = ENEMIES[kind as keyof typeof ENEMIES], cut = $("boss-cut");
  $("boss-cut-wave").textContent = run?.duo?.fell ? "ONE LEFT · PHASE 2" : "PHASE 2"; $("boss-cut-new").textContent = $("boss-cut-line").textContent = ""; cut.classList.remove("pair");
  bossName(def?.name ?? "", kind);
  $("boss-cut-title").textContent = line;
  const was = cut.classList.contains("hidden"); cut.classList.remove("hidden", "play"); cut.classList.add("p2");
  playArt(kind, 1, CHANGE, BOSS_PHASE_CUT_SECONDS * 1000);
  cut.style.setProperty("--scene", "none");
  for (const id of ["toasts", "intel", "loot"]) $(id).classList.add("hush");
  cut.classList.toggle("hidden", was); replay(cut, "p2");
}
// ---------------------------------------------------------------- first-time tips
// Steam plan 4: the first time a system shows up in a run, a short line explains it, once per profile.
const TIPS_KEY = "stray-night-tips";
const readTips = () => { try { const l = JSON.parse(localStorage.getItem(kept.name(TIPS_KEY)) ?? "[]"); return (Array.isArray(l) ? l : []) as string[]; } catch { return []; } };
const seenTips = new Set<string>(readTips());
const saveTips = () => { try { localStorage.setItem(kept.name(TIPS_KEY), JSON.stringify([...seenTips])); } catch { /* private mode */ } };
let coachT = 0, bossSeen = 0; // bossSeen: 1 while a boss's first attack is on its way, 2 once it is over
/** What does it on the device in the player's hands: the bound key, the pad's button, or the button on the screen. */
function btn(act: string, pad: string, screen: string) { const k = keyOf(act); return input.pad.active ? `<kbd data-btn='${pad}'>${pad}</kbd>` : `<kbd>${device === "touch" || k === "unbound" ? esc(screen) : k}</kbd>`; }
/** The same in plain words, for the big messages. */
function pressHint(act: string, pad: string, screen: string) { const k = keyOf(act); return input.pad.active ? `PRESS ${padWord(act as PadAct) ?? pad}` : device === "touch" ? `TAP ${screen}` : k === "unbound" ? `CLICK ${screen}` : `PRESS ${k}`; }
function tip(id: string, html: string) {
  if (!settings.tips || seenTips.has(id) || coachT > 0) return;
  seenTips.add(id); saveTips();
  const el = $("coach"); el.dataset.tip = id; el.innerHTML = `<b>TIP</b><span>${html}</span>`; el.classList.remove("hidden"); coachT = 9;
}
/** A tip above the cards stays for as long as this hand is open, also when it is dealt again. */
let pageTipAt = "";
const aboveCards = (t: PageTip | null, hand: string) => { if (!t) return ""; const at = `${hand}:${t.id}`; if (pageTipAt !== at) { if (!settings.tips || seenTips.has(t.id)) return ""; seenTips.add(t.id); saveTips(); pageTipAt = at; } return pageTip(t); };
addEventListener("resize", () => requestAnimationFrame(fitTip));
const airHost: AirHost = { say: (text, life, make) => say("intel", text, life, make, true), radio: (near, side, voice) => sound.radio(near, side, voice), cue: () => sound.play("warble") };
const MARK_TIP: Record<MarkKind, string> = {
  gong: "The <b>Big Gong</b>. Dash into it: its sound knocks everyone around you off their feet.",
  deck: "The <b>dance floor</b> still has power. Step on the lit tile, then the next. Eight in a row bring the house down.",
  oak: "The <b>Crow Oak</b>. Stand under it for a moment and the crows fight for you.",
  sluice: "The <b>old sluice</b>. Stand at the wheel until it turns, and the canal clears the road.",
  crane: "The <b>night crane</b> still has power. Stand at the lever and it drops a container on the thickest crowd nearby.",
};
function coachStep(r: Run, dt: number) {
  if (coachT > 0 && !mayNotSpeak("intel")) { coachT -= dt; if (coachT <= 0) $("coach").classList.add("hidden"); }
  if (coachT > 0) stepBack($("coach"), [[r.px, r.py, 12, 40]]);
  if (r.phase !== "play" || overlayMode || r.bossIntro > 0) return;
  if (!r.boss || r.boss.dead) bossSeen = 0; else if (!bossSeen && r.boss.state === 1) bossSeen = 1; else if (bossSeen === 1 && r.boss.state === 0) bossSeen = 2;
  if (r.time > 1.5) tip("move", `Move with ${input.pad.active || device === "touch" ? "the stick" : `<kbd>${moveKeys()}</kbd>`}. Your skills fire on their own. ${btn("dash", "A", dashFor(r.classId).name.toUpperCase())} dashes you through enemies.`);
  if (r.time > 3 && r.enemies.some((e) => e.shield && !e.def.boss)) tip("shield", "Some enemies carry an element shield. Hit them with the <b>matching element</b> and it shatters; other elements barely scratch it.");
  cityTips(r, tip);
  if (r.keys > 0) tip("key", `You found a <b>shrine key</b>. Find a Lucky Cat shrine and use it with ${btn("use", "X", "A TAP")} for a blessing.`);
  if (r.tower) {
    const w = r.tower, bell = btn("use", "X", "THE BELL BUTTON");
    if (w.floor === 0 && w.stroke === 1 && w.t > 5) tip("tw-stroke", "The big hand goes round in <b>13 seconds</b>. Then time runs back, and whoever you just were does it all again, beside you. Stand on one plate now.");
    if (w.floor === 0 && w.stroke > 1 && w.t > 1.5) tip("tw-self", "There you are. Your <b>former self</b> walks to its plate again and fights on the way. Take the other one.");
    if (w.state === "stroke" && w.stroke > 0 && w.plates.some((p) => p.on && Math.hypot(p.x - r.px, p.y - r.py) < 20)) tip("tw-bell", `Done here? ${bell} strikes the bell early. This self stays where it stands.`);
    if (w.state === "clear") tip("tw-stairs", "The signs over the stairs: the next <b>room</b>, what it <b>pays</b>, and what <b>runs across the dial</b> up there. Stand on one to climb.");
    if (w.works !== "none" && w.works !== "counter" && w.state === "stroke" && w.t > 1) tip("tw-works", "The works hurt <b>everyone</b> they touch, enemies too. Lead them across, and dash through yourself.");
    if (w.state === "landing") tip("tw-landing", "Take one <b>movement</b>: clockwork that lasts for the whole climb. The lift takes you and your loot home.");
  } else if (r.dive) {
    if (r.dive.state === "calm" && r.time > 6) tip("doors", "Every door shows what waits behind it. <b>Left</b>: what you get. <b>Right</b>: what makes the room dangerous. The doors you do not take stay shut.");
    if (r.dive.state === "clear" && r.dive.secrets.some((s) => !s.open && s.room === r.dive!.cur.id)) tip("crack", "There is a draught in here. Look for a <b>cracked wall</b> at the side and dash into it.");
    if (r.dive.state === "fight" && r.dive.toys.length && r.dive.roomT > 1.5) {
      const kind = r.dive.toys[0].kind;
      tip(kind, kind === "burrow" ? "Step into a <b>burrow</b> and you come out of the other one, right through what stands there. Nobody follows."
        : kind === "vent" ? "The <b>vents</b> hiss before they blow. Steam scalds everyone on the plate, so lure them there and step off."
        : "When the <b>plughole</b> opens it drags everyone on foot into one heap. Stay out of the middle, or dash.");
    }
    if (r.dive.state === "fight" && r.dive.cur.channel) tip(r.dive.rails ? "rails" : "valve", r.dive.rails ? "Step on a <b>red valve</b> to call the last train. It takes enemies with it, and you too, unless you dash." : "Step on a <b>red valve</b> to flood the channel. The water sweeps enemies away. It hurts you too, unless you dash.");
    diveTips(r, tip, btn("use", "X", "ITS BUTTON"));
    if (r.exfil) tip("lift", "The <b>lift</b> brings you and your loot home. Or spend your caps here and take a door down.");
  } else if (r.exfil) tip("van", "The <b>van</b> is here. Stand in its green zone for 3 seconds to bank your loot, or stay out and push for more.");
  if (r.pals.wagon && !r.pals.wagon.open && r.pals.wagon.seen) tip("pound", `Somebody is locked up in there. <b>Dash into the lock</b> ${LOCK_HITS} times. Whoever comes out tags along for the night, up to ${CREW_MAX} at once.`);
  if (!r.indoors) for (const m of r.marks.list) if (m.rest <= 0 && r.time > 8 && Math.hypot(m.x - r.px, m.y - r.py) < 130) tip(`mark-${m.kind}`, MARK_TIP[m.kind]);
  if (r.rivals.foe) tip("rival", "A <b>rival</b> wants a duel. Red lines and circles show the next attack. Win, and you choose how it ends.");
  if (r.rivals.down) tip("rivaldown", "Your choice, just walk there: <b>shake hands</b> and they help at the next boss, or <b>take the bag</b> and they come back for it, twice at most.");
  ringTips(r, tip);
  if (bossSeen === 2) tip("boss", "A <b>boss</b>. Red circles and lines show where its next attack lands. Keep moving. At half health it changes its moves.");
  if (r.enemies.some((e) => e.kind === "goldrat")) tip("goldrat", "A <b>Golden Rat</b>! Catch it before it escapes for a jackpot chest.");
  if (r.ability.ready && r.enemies.length > 2) tip("ability", `<b>${esc(r.ability.def.name)}</b>: ${esc(r.ability.def.short)} ${btn(keyOf("use") === abilityKey(r) ? "use" : "ability", "LB", "ITS BUTTON")} does it, as often as it is ready.`);
  if (r.ult >= 1 && r.ultT <= 0) tip("ult", `Your <b>ultimate</b> is charged. ${btn("ult", "Y", "ULT")} unleashes it.`);
}

// ---------------------------------------------------------------- Night Orders: the week, tonight, the odd nights (ui/orders)
function openOrders(at?: OrdersTab) {
  board({
    profile: () => profile, who: () => classId, title: (id) => CLASSES[id].title, free: () => isUnlocked(profile, classId), overlay: (html) => overlay(html, "help"), close: closeOverlay, start: (o) => { if (loadSuspend()) { offerResume(); return; } startRun(o); }, sound: (c) => sound.play(c),
    faces: () => `<div class="ord-who">${SPECIES.map((q) => { const free = isUnlocked(profile, q); return `<button data-who="${q}" style="--c:${ULTIMATES[q].color}" class="${free ? "" : "locked"}" aria-pressed="${q === classId}" aria-label="${CLASSES[q].title}${free ? "" : " (still asleep)"}" title="${CLASSES[q].title}${free ? "" : " · still asleep"}"><img class="px" data-face="${q}" alt=""/>${free ? "" : sign("lock")}</button>`; }).join("")}</div>`,
    cards: (ids) => ids.map((id, i) => epicCardHtml({ ...arcanaCard(ARCANA[id], i), attr: `data-order="${i}" tabindex="-1" aria-label="${esc(ARCANA[id].name)}: ${esc(ARCANA[id].gain)} ${esc(ARCANA[id].cost)}"` })).join(""),
    ready: (again) => {
      tiltCards(); fitFaces();
      document.querySelectorAll<HTMLButtonElement>("[data-who]").forEach((b) => (b.onclick = () => {
        const q = b.dataset.who as ClassId; if (!isUnlocked(profile, q)) { toast(`${CLASSES[q].title.toUpperCase()} IS STILL ASLEEP`); sound.play("thunk"); return; }
        if (q !== classId) { classId = q; syncHub(); renderPicks(); renderClass(); } sound.play("click"); again(); document.querySelector<HTMLElement>(`[data-who="${q}"]`)?.focus();
      }));
    },
  }, at);
}

// ---------------------------------------------------------------- achievements
let freshFeats: Achievement[] = [];
/** A trophy that has just been won: its picture lights up on the plinth, with its name and what it was for. */
function troCard(a: Achievement) {
  const el = document.createElement("div"); el.className = "tro-new"; el.setAttribute("role", "status");
  el.innerHTML = `<div class="tro got"><div class="tro-pic"><img src="${trophyPic(a)}" alt=""/></div><div><small>TROPHY</small><b>${esc(a.name)}</b><small>${esc(a.text)}</small></div></div>`; return el;
}
function announceFeats(list: Achievement[], delay: number) {
  list.forEach((a, i) => setTimeout(() => { say("toasts", `ACHIEVEMENT · ${a.name.toUpperCase()}`, 4200, () => troCard(a), true); sound.play("c:trophy"); }, delay + i * 1400));
}
function lifetimeStats() {
  const f = feats(profile);
  const fav = CLASS_IDS.map((c) => [c, classRecord(profile, c as SpeciesId).runs ?? 0] as const).sort((a, b) => b[1] - a[1])[0];
  const cell = (k: string, v: string | number) => `<div><small>${k}</small><b>${typeof v === "number" ? v.toLocaleString("en") : esc(v)}</b></div>`;
  return `<div class="report tro-stats">${cell("RUNS", profile.runs)}${cell("KILLS", profile.kills)}${cell("BEST WAVE", profile.bestWave)}${cell("BEST SCORE", profile.best)}${cell("GOT OUT", f.extracted ?? 0)}${cell("BOSSES", profile.bosses.length)}${cell("GOLDEN RATS", f.goldRats ?? 0)}${cell("FAVOURITE", fav && fav[1] ? CLASSES[fav[0]].title : "-")}</div>`;
}
function runHistory() {
  const h = profile.history ?? [];
  if (!h.length) return "";
  const by = (k?: string) => { if (!k) return ""; const d = ENEMIES[k as keyof typeof ENEMIES]; return d ? d.name : SRC_NAME[k] ?? k; };
  const how = (e: RunEntry) => e.how === "won" ? `<b class="ok">${e.depths ? "Found the bottom" : "Saw the sun"}</b>` : e.how === "extracted" ? `<b class="ok">Got out</b>` : e.how === "abandoned" ? "Left" : `Caught${e.by ? ` by ${esc(by(e.by))}` : ""}`;
  return `<h3>Last nights</h3><table class="tro-hist"><tr><th>When</th><th>Waker</th><th>Wave</th><th>Time</th><th>Kills</th><th>Score</th><th>End</th></tr>${h.map((e) => `<tr><td>${new Date(e.at).toLocaleDateString()}${e.law ? ` · ${LAWS[e.law as LawId]?.name ?? "Orders"}` : e.orders ? " · Orders" : e.depths ? " · Depths" : e.tower ? " · Tower" : ""}</td><td>${esc(CLASSES[e.cls as ClassId]?.title ?? e.cls)}</td><td>${e.depths ? `room ${e.wave}` : e.tower ? `floor ${e.tower}` : e.wave}</td><td>${clock(e.time)}</td><td>${e.kills.toLocaleString("en")}</td><td>${e.score.toLocaleString("en")}</td><td>${how(e)}</td></tr>`).join("")}</table>`;
}
function openTrophies() {
  const due = checkAchievements(profile); if (due.length) { saveProfile(profile); announceFeats(due.slice(0, 3), 300); } // reached before the goal was on the wall
  const f = feats(profile), have = ACHIEVEMENTS.filter((a) => f.got[a.id]).length;
  const groups = [...new Set(ACHIEVEMENTS.map((a) => a.group))];
  overlay(`<div class="trophies"><div class="eyebrow">ACHIEVEMENTS · ${have} / ${ACHIEVEMENTS.length}</div><h2>Trophy wall</h2>
    <div class="tro-bar"><i style="width:${Math.round((have / ACHIEVEMENTS.length) * 100)}%"></i></div>
    ${lifetimeStats()}${runHistory()}
    ${groups.map((g) => `<h3>${esc(g)}</h3><div class="tro-grid">${ACHIEVEMENTS.filter((a) => a.group === g).map((a) => {
      const got = !!f.got[a.id], n = Math.min(a.need, a.have(profile, f));
      return `<div class="tro${got ? " got" : ""}" data-pad tabindex="0"><div class="tro-pic"><img data-tro="${a.id}" alt=""/></div><div><b>${esc(a.name)}</b><small>${esc(a.text)}</small>${got ? `<em>${new Date(f.got[a.id]).toLocaleDateString()}</em>` : a.need > 1 ? `<span class="tro-p"><i style="width:${Math.round((n / a.need) * 100)}%"></i></span><em>${n.toLocaleString("en")} / ${a.need.toLocaleString("en")}</em>` : ""}</div></div>`;
    }).join("")}</div>`).join("")}
    <div class="modal-actions"><button class="btn primary" id="close">Close</button></div></div>`, "help");
  // The pictures come a few at a time, from the top: the page is there at once.
  const wait = Array.from(document.querySelectorAll<HTMLImageElement>("[data-tro]")), by = new Map(ACHIEVEMENTS.map((a) => [a.id, a]));
  const hang = () => { const t0 = performance.now(); while (wait.length && performance.now() - t0 < 7) { const i = wait.shift()!; i.src = trophyPic(by.get(i.dataset.tro!)!); } if (wait[0]?.isConnected) requestAnimationFrame(hang); }; hang();
  $("close").onclick = closeOverlay;
}

// Messages, foe cards and loot cards wait while somebody stands in front of them (cards on the table, a boss walking in,
// an ultimate's band) and only start to count once they can be read. What got too old meanwhile is not said any more.
type Word = { feed: "toasts" | "intel" | "loot"; text: string; big: boolean; life: number; at: number; make: () => HTMLElement };
const FEED_ROOM = { toasts: 2, intel: 2, loot: 3 }, FEEDS = Object.keys(FEED_ROOM) as Word["feed"][], STALE = 9;
const words: Word[] = [], spoken = new Map<Element, { w: Word; t: number }>();
const wordClock = () => (run ? run.time : performance.now() / 1000); // stands still while cards are up
const isUp = (id: string) => !$(id).classList.contains("hidden");
function mayNotSpeak(feed: Word["feed"]) {
  if (["levelup", "arcana", "shrine", "dawn"].includes(overlayMode)) return true;
  return !!run && (isUp("boss-cut") || (feed === "toasts" && (isUp("ult-cut") || isUp("versus"))));
}
function say(feed: Word["feed"], text: string, life: number, make: () => HTMLElement, big = false) {
  const w = { feed, text, big, life, at: wordClock(), make }, same = (q: Word) => q.feed === feed && q.text === text;
  if (words.some(same) || Array.from($(feed).children).some((c) => { const s = spoken.get(c); return s && same(s.w); })) return;
  if (!mayNotSpeak(feed) && !words.some((q) => q.feed === feed)) { speak(w); return; }
  words.push(w);
  const mine = words.filter((q) => q.feed === feed);
  if (mine.length > 4) words.splice(words.indexOf(mine.find((q) => !q.big) ?? mine[0]), 1);
}
function speak(w: Word) {
  const box = $(w.feed), el = w.make();
  box.appendChild(el); spoken.set(el, { w, t: performance.now() });
  setTimeout(() => el.remove(), w.life);
  while (box.children.length > FEED_ROOM[w.feed]) box.firstElementChild!.remove();
  for (const e of spoken.keys()) if (!e.isConnected) spoken.delete(e);
}
/** Every picture: who may speak now, and where the messages stand. */
function feedStep() {
  const fight = !!run && scene === "run", now = wordClock();
  for (const feed of FEEDS) {
    const box = $(feed), hush = mayNotSpeak(feed); box.classList.toggle("hush", hush);
    if (hush) for (const el of Array.from(box.children)) { const s = spoken.get(el); if (s && performance.now() - s.t < s.w.life * 0.4) { words.unshift(s.w); el.remove(); } } // cut off in mid-sentence: say it again
    while (!hush && words.length && box.children.length < FEED_ROOM[feed]) { const i = words.findIndex((q) => q.feed === feed); if (i < 0) break; const [w] = words.splice(i, 1); if (Math.abs(now - w.at) < STALE) speak(w); }
  }
  $("coach").classList.toggle("hush", mayNotSpeak("intel"));
  const at = $("toasts").classList; at.toggle("boss", fight && isUp("boss")); at.toggle("plate", !fight || !!overlayMode); at.toggle("menu", !!overlayMode);
}
/** A new night, or back in town: nothing of the last fight is left standing or waiting. */
function clearStage() {
  words.length = 0; bossSeen = 0; coachT = 0; $("coach").classList.add("hidden");
  bossBannerStartsAt = bossBannerEndsAt = bossCutEndsAt = Number.POSITIVE_INFINITY; bossCutHushed = false; cancelAnimationFrame(artRaf); clearTimeout(cardTimer); clearTimeout(versusTimer);
  for (const id of ["boss-cut", "boss-card", "ult-cut", "versus", "boss"]) { $(id).classList.add("hidden"); $(id).classList.remove("play", "p2", "paused", "under"); }
  for (const id of ["place", "note"]) $(id).classList.remove("play");
  for (const id of FEEDS) { $(id).classList.remove("hush"); if (id !== "toasts") $(id).innerHTML = ""; }
}
function toast(text: string, big = false, mark?: Sign) {
  // In a boss fight only the big lines stand at the top, where the boss is; the small ones go to the left edge.
  const side = !big && scene === "run" && !!run?.boss && !run.boss.dead;
  say(side ? "intel" : "toasts", text, side ? 3500 : 2600, () => {
    const el = document.createElement("div");
    el.className = side ? "intel-card frame word" : `toast${big ? " big" : ""}`;
    if (side) el.innerHTML = `<b>${esc(text)}</b>`; else el.textContent = text;
    if (mark) el.insertAdjacentHTML("afterbegin", sign(mark));
    return el;
  }, big);
}
// New street types arrive as a small card on the left edge (owner 27.10.: big yellow lines over the fight were noise).
function foeCard(kind: keyof typeof ENEMIES) {
  const d = ENEMIES[kind];
  if (!d) return;
  say("intel", d.name, 3500, () => {
    const el = document.createElement("div");
    el.className = "intel-card frame";
    el.innerHTML = `<img src="${foeFace(kind).toDataURL()}" alt=""/><div><small>NEW TONIGHT</small><b>${esc(d.name)}</b>${d.blurb ? `<span>${esc(d.blurb)}</span>` : ""}</div>`;
    return el;
  }, true);
}
function lootCard(d: { item: Item; equipped: boolean; jackpot: boolean }) {
  say("loot", d.item.id, 4000, () => {
  const el = document.createElement("div");
  el.className = "loot-card frame";
  el.style.setProperty("--rarity", RARITY_COLOR[d.item.rarity]);
  el.innerHTML = `<img src="${slotIcon(d.item.slot, RARITY_COLOR[d.item.rarity])}" alt=""/><div><b>${esc(d.item.name)}</b>${d.item.rarity.toUpperCase()} · LV ${d.item.level}${d.equipped ? " · EQUIPPED" : ""}<br>${d.item.stats.map((s) => `${STAT_LABEL[s.stat]} ${formatStat(s.stat, s.value)}`).join(" · ")}</div>`;
  return el;
  }, true);
  if (d.jackpot) toast("JACKPOT!", true);
}
function renderAffinity() {
  if (!run) return;
  $("aff").innerHTML = run.affinity.map((e) => `<img src="${elementIcon(e)}" title="${ELEMENT_NAME[e]} shields" alt="${ELEMENT_NAME[e]}"/>`).join("");
}
let skillKey = "";
function renderSkills() {
  if (!run) return;
  const key = run.skills.map((s) => `${s.id}${s.level}${s.evo}`).join() + [...run.passives].join() + run.arcana.join();
  if (key === skillKey) return;
  skillKey = key;
  $("skills").innerHTML = run.skills.map((s) => `<div data-id="${s.id}" class="slot${s.evo ? " evo" : s.level >= 5 ? " ready" : ""}" style="--el:${EL_COL(SKILLS[s.id].element)}" title="${SKILLS[s.id].name}${s.evo ? ` · evolved: ${SKILLS[s.id].evo.name}` : s.level >= 5 ? " · ready to evolve" : ` · evolves at level 5`}"><img src="${icon(SKILLS[s.id].icon)}" alt=""/><span class="pips">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= s.level ? "on" : ""}"></i>`).join("")}</span>${s.level >= 7 ? "<b class=\"asc\">ASC</b>" : s.fused ? "<b class=\"fuse\">FUSE</b>" : s.evo ? "<b>EVO</b>" : ""}</div>`).join("") + `<span class="evo-count" title="Evolutions used this run">EVO ${run.evos}${run.law?.has("hand") ? "" : "/2"}</span><span class="sep"></span>` +
    [...run.passives].map(([id, n]) => `<div class="slot passive${PASSIVES[id].only ? " own" : ""}" title="${PASSIVES[id].name} · level ${n}: ${PASSIVES[id].describe(n)}"><img src="${icon(PASSIVES[id].icon)}" alt=""/><b>${n}</b></div>`).join("") +
    (run.arcana.length ? `<span class="sep"></span>` + run.arcana.map((id) => `<div class="slot arcana" style="--accent:${ARCANA[id].color}" title="${ARCANA[id].name}: ${ARCANA[id].gain} ${ARCANA[id].cost}"><img src="${icon(ARCANA[id].icon)}" alt=""/><b>${ARCANA[id].numeral}</b></div>`).join("") : "");
  // Two skills that can become one are tied together with a pink thread; it is thick once both are ready.
  const r = run, box = $("skills"), at = (id: SkillId) => box.querySelector<HTMLElement>(`[data-id="${id}"]`);
  for (const f of FUSIONS) {
    const [a, b] = SKILLS[f].fusion!, A = at(a), B = at(b); if (!A || !B || r.skill(f)) continue;
    const x0 = A.offsetLeft + A.offsetWidth / 2, x1 = B.offsetLeft + B.offsetWidth / 2, t = document.createElement("i"); if (A.offsetTop !== B.offsetTop) { A.classList.add("tied"); B.classList.add("tied"); continue; }
    t.className = `thread${r.skill(a)!.level >= 5 && r.skill(b)!.level >= 5 ? " ready" : ""}`; t.title = `Both at level 5 fuse into ${SKILLS[f].name}`; t.style.cssText = `left:${Math.min(x0, x1)}px;width:${Math.abs(x1 - x0)}px;top:${A.offsetTop + A.offsetHeight + 1}px`; box.append(t);
  }
}
let lastHud = 0;
let hudHp = 0, hudLv = 0, hudXp = 0;
let lastBeat = 0;
/** Where a bar lies on the page. To ask makes the page lay itself out on the spot, so that is done twice a second (it
 *  hardly ever moves), not in every picture, and for a bar that has just come (with a whole entrance round it) one picture later. */
const lies = new WeakMap<HTMLElement, { at: number; seen: number; b: DOMRect }>(), NOWHERE = new DOMRect(-1e6, -1e6, 0, 0);
function lieOf(el: HTMLElement) { const now = performance.now(), q = lies.get(el); if (!q || now - q.seen > 1000) { const b = q?.b ?? NOWHERE; lies.set(el, { at: -1e9, seen: now, b }); return b; } q.seen = now; if (now - q.at > 500) { q.at = now; q.b = el.getBoundingClientRect(); } return q.b; }
/** A bar somebody stands under fades back so that they can be seen, and comes again once they are well clear of it. Figures: feet x, y, half width, height. */
function stepBack(el: HTMLElement, who: [number, number, number, number][]) {
  const b = lieOf(el), k = (innerWidth - renderer.side * 2) / renderer.display.width * renderer.scale, was = el.classList.contains("under"), m = was ? 10 : -2;
  el.classList.toggle("under", who.some(([x, y, w, h]) => { const X = (x - renderer.ox) * k + renderer.side, Y = (y - renderer.oy) * k; return X + w * k > b.left - m && X - w * k < b.right + m && Y > b.top - m && Y - h * k < b.bottom + m; }));
}
function updateHud(now: number) {
  if (!run) return;
  bellWatch(run, profile);
  const banner = $("boss-card"), showBanner = run.time >= bossBannerStartsAt && run.time < bossBannerEndsAt;
  if (showBanner && banner.classList.contains("hidden")) replay(banner);
  else if (!showBanner) { banner.classList.add("hidden"); banner.classList.remove("play"); }
  const cut = $("boss-cut");
  if (run.time >= bossCutEndsAt) {
    cut.classList.add("hidden"); cut.classList.remove("play", "p2"); bossCutEndsAt = Number.POSITIVE_INFINITY;
    if (bossCutHushed) { for (const id of ["toasts", "intel", "loot"]) $(id).classList.remove("hush"); bossCutHushed = false; }
  }
  banner.classList.toggle("paused", run.phase === "paused");
  cut.classList.toggle("paused", run.phase === "paused");
  if (run.phase === "play" && run.hp / run.stats.maxHp < 0.3 && now - lastBeat > 850) { lastBeat = now; sound.play("heart"); }
  if (now - lastHud < 80) return;
  lastHud = now;
  const s = String(Math.round(run.score)).padStart(8, "0");
  const firstLit = s.search(/[1-9]/);
  $("score").innerHTML = [...s].map((d, i) => `<span class="${firstLit >= 0 && i >= firstLit ? "lit" : ""}">${d}</span>`).join("");
  $("caps").textContent = String(run.caps);
  $("keys").textContent = String(run.keys);
  $("kills").textContent = String(run.kills);
  $("mats").textContent = String(MAT_IDS.reduce((n, m) => n + run!.mats[m], 0));
  $("bag").textContent = String(run.found.length);
  $("bag-wrap").classList.toggle("risk", run.found.length > 0);
  $("hp-text").textContent = String(Math.ceil(run.hp));
  const hpK = Math.max(0, run.hp / run.stats.maxHp);
  $("hp").style.transform = `scaleX(${hpK})`; $("hp-bar").classList.toggle("lives", !!run.law?.has("lives"));
  // The red chip lags behind the bar (a delayed CSS transition), so every hit shows how much it took.
  $("hp-chip").style.transform = `scaleX(${hpK})`;
  if (run.hp < hudHp - 0.5) { const bar = $("hp-bar"); bar.classList.remove("hit"); void bar.offsetWidth; bar.classList.add("hit"); }
  hudHp = run.hp;
  if (run.level > hudLv && hudLv > 0) { const xp = $("hud-xp"); xp.classList.remove("lvlup"); void xp.offsetWidth; xp.classList.add("lvlup"); }
  $("hud-xp").classList.toggle("fed", run.xp > hudXp); hudXp = run.xp; hudLv = run.level;
  $("xp-lv").textContent = String(run.level);
  $("hp-bar").classList.toggle("low", run.hp / run.stats.maxHp < 0.3);
  $("lvl").textContent = String(run.level);
  $("wave").textContent = `WAVE ${run.wave + 1}`;
  $("time").textContent = clock(run.time);
  $("wave-left").textContent = run.exfil ? `VAN LEAVES IN ${Math.max(0, Math.ceil(run.exfil.left))}s` : soon(run) ? `boss in ${Math.max(0, Math.ceil(60 - run.waveT))}s` : `next in ${Math.max(0, Math.ceil(60 - run.waveT))}s`;
  const L = run.law, odd = L ? LAWS[L.main] : null; $("law").classList.toggle("hidden", !odd); // the house rule and its goal
  if (L && odd) { $("law").style.setProperty("--c", odd.color); $("law").classList.toggle("ok", L.met); $("law").textContent = `${odd.name.toUpperCase()} · ${ordersRun?.odd ? (L.met ? "DONE" : `${Math.min(L.n, L.of)} / ${L.of}`) : "TONIGHT"}`; if (L.holds() && run.waveT >= 60) $("wave-left").textContent = "beat the keeper"; else if (L.has("staff") && !run.exfil) $("wave-left").textContent = `next keeper in ${Math.max(0, Math.ceil(60 - run.waveT))}s`; }
  keeperAhead(run, { met: (k) => profile.bosses.includes(k) || run!.bossKinds.has(k), say: (text, life, make) => say("intel", text, life, make, true), cue: () => sound.play("c:air:radio") });
  if (run.dive) {
    const d = run.dive;
    $("wave").textContent = `FLOOR ${d.floor + 1}`;
    $("wave-left").textContent = d.state === "fight" ? (d.cur.kind === "boss" ? "boss hall" : `${d.left} left`) : d.shaft ? "the way down is open" : "choose a door";
  }
  if (run.tower) { $("wave").textContent = `FLOOR ${run.tower.floor + 1}`; $("wave-left").textContent = towerLine(run.tower); }
  if (run.phase === "extracted") $("wave-left").textContent = "ON THE WAY HOME";
  const bellB = $("btn-bell"); bellB.classList.toggle("hidden", !run.tower);
  if (run.tower) { const tw = run.tower, ready = tw.state === "stroke" && tw.t >= 0.8; bellB.classList.toggle("ready", ready); $("bell-cd").style.transform = `scaleY(${tw.state === "stroke" ? (ready ? 0 : 1 - tw.t / 0.8) : 1})`; }
  diveHud(run, diveHost);
  $("district").textContent = run.dive ? `${run.districtName()} · ${run.dive.cur.kind === "camp" ? "CAMP" : `ROOM ${run.dive.cur.row} / ${ROOMS_PER_FLOOR}`}` : run.districtName();
  const need = run.needed();
  $("xp").style.transform = `scaleX(${Math.min(1, run.xp / need)})`;
  $("xp-text").textContent = run.level >= run.cap ? `LVL ${run.level} · MAX · BONUS ${Math.round(run.overflow)}` : `LVL ${run.level} · EXP ${Math.floor(run.xp)} / ${need}`;
  abilityHud(run, abilityKey(run));
  $("dash-cd").style.transform = `scaleY(${Math.max(0, run.dashCd / run.stats.dashCd)})`;
  $("ult-cd").style.transform = `scaleY(${run.ultT > 0 ? Math.min(1, run.ultT / ULTIMATES[run.classId].duration) : 1 - run.ult})`;
  const ultTag = run.ultLevel > 1 ? `ULT ${["", "II", "III", "IV", "MAX"][run.ultLevel - 1]}` : "ULT";
  const ultSpan = $("btn-ult").firstElementChild as HTMLElement;
  if (ultSpan.textContent !== ultTag) ultSpan.textContent = ultTag;
  $("btn-ult").classList.toggle("ready", run.ult >= 1 && run.ultT <= 0);
  $("btn-ult").title = `${ULTIMATES[run.classId].name}: ${ULTIMATES[run.classId].blurb}`;
  $("combo").classList.toggle("hidden", run.combo < 10);
  $("combo-n").textContent = String(run.combo);
  $("combo-t").style.transform = `scaleX(${Math.max(0, run.comboT / 2.5)})`;
  const foe = run.rivals.foe, boss = run.boss && !run.boss.dead ? run.boss : foe ? foe.e : null;
  $("boss").classList.toggle("hidden", !boss || run.bossIntro > 0);
  if (boss) stepBack($("boss"), [[run.px, run.py, 12, 40], [boss.x, boss.y, boss.r * 1.4 + 8, boss.r * 4 + 16], ...(run.second ? [[run.second.x, run.second.y, run.second.r * 1.4 + 8, run.second.r * 4 + 16] as [number, number, number, number]] : [])]);
  if (boss) { $("boss-name").textContent = (foe && boss === foe.e ? CLASSES[foe.id].title : `${boss.def.name}${boss.tier && boss.boss?.late ? ` ${"I".repeat(boss.tier + 1)}` : ""}`).toUpperCase(); $("boss").classList.toggle("late", !!boss.boss?.late); $("boss").classList.toggle("stand", !!boss.boss?.late?.stand); $("boss-title").textContent = foe && boss === foe.e ? (run.tower ? "The one who never left the top floor" : foe.angry ? "Rival, with a grudge" : "Rival") : boss.def.title ?? ""; $("boss-hp").style.transform = `scaleX(${Math.max(0, boss.hp / boss.max)})`; }
  pairBar(run); // two at the door: a bar for each
  $("objectives").classList.toggle("hidden", !!run.dive); $("objectives").classList.toggle("tw", !!run.tower);
  const notes = run.tower ? towerNotes(run.tower) : "";
  // One picture per objective (owner 23.11.: "0/3 · 3?" read as noise): ticked when dealt with, in colour once it has been
  // seen, only a shape while it is still hidden somewhere in the city (ui/firsts).
  if (run.tower) { if (notes !== notesShown) $("objectives").innerHTML = notesShown = notes; } else { const list = cityList(run); if (list !== notesShown) $("objectives").innerHTML = notesShown = list; }
  $("objectives").title = run.tower ? "" : "Dark: not found yet. In colour: found. Ticked: dealt with.";
  renderSkills(); renderCrew(); boonBar(run);
  const shrine = nearShrine(run);
  const hint = $("interact");
  const job = run.missions.can(run); jobLine(run);
  hint.classList.toggle("hidden", !shrine && !job);
  if (job) hint.innerHTML = `<kbd data-btn='X'>${KEY_E}</kbd> ${job.use}`; else
  if (shrine) hint.innerHTML = run.keys > 0 ? `<kbd data-btn='X'>${KEY_E}</kbd> Offer a key to the Lucky Cat` : `The Lucky Cat wants a key. Lookout towers drop them.`;
  drawMinimap();
}
let notesShown = "";
function drawMinimap() {
  if (!run || !minimapBase) return;
  const c = $<HTMLCanvasElement>("minimap").getContext("2d")!;
  if (run.tower) { drawWatch(c, run.tower, run, performance.now() / 1000); return; }
  if (run.dive) { drawPlan(c, run.dive, performance.now() / 1000); return; }
  // A radar around the player, zoomed in so streets read; the fog is a dark hatch, not a grid of question marks.
  const ZOOM = 2.4, worldW = MAP_W * TILE, view = worldW / ZOOM, s = 160 / view;
  const vx = Math.max(0, Math.min(worldW - view, run.px - view / 2)), vy = Math.max(0, Math.min(MAP_H * TILE - view, run.py - view / 2));
  const mx = (x: number) => (x - vx) * s, my = (y: number) => (y - vy) * s;
  c.imageSmoothingEnabled = false;
  c.fillStyle = "#05060c"; c.fillRect(0, 0, 160, 160);
  c.drawImage(minimapBase, vx / TILE, vy / TILE, view / TILE, view / TILE, 0, 0, 160, 160);
  c.fillStyle = "#05060c40"; c.fillRect(0, 0, 160, 160);
  const secW = worldW / SECTIONS;
  for (let i = 0; i < SECTIONS * SECTIONS; i++) {
    if (run.revealed[i]) continue;
    const x = mx((i % SECTIONS) * secW), y = my(Math.floor(i / SECTIONS) * secW), w = secW * s;
    if (x > 160 || y > 160 || x + w < 0 || y + w < 0) continue;
    c.fillStyle = "#0a0b16"; c.fillRect(x, y, w + 1, w + 1);
    c.strokeStyle = "#191c2e"; c.lineWidth = 1; c.beginPath();
    for (let d = -w; d < w; d += 6) { c.moveTo(x + Math.max(0, d), y + Math.max(0, -d)); c.lineTo(x + Math.min(w, d + w), y + Math.min(w, w - d)); }
    c.stroke();
  }
  const t = performance.now() / 1000;
  const dot = (x: number, y: number, color: string, r = 2.5) => { const X = mx(x), Y = my(y); if (X < -4 || Y < -4 || X > 164 || Y > 164) return; c.fillStyle = "#000"; c.beginPath(); c.arc(X, Y, r + 1, 0, Math.PI * 2); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(X, Y, r, 0, Math.PI * 2); c.fill(); };
  const pulse = (x: number, y: number, color: string) => { const k = (t * 1.2) % 1; c.globalAlpha = 1 - k; c.strokeStyle = color; c.lineWidth = 1.5; c.beginPath(); c.arc(mx(x), my(y), 3 + k * 10, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1; };
  if (run.arena && !run.arena.hall) { c.strokeStyle = airColor(run); c.lineWidth = 1.5; c.setLineDash([3, 2]); c.beginPath(); c.ellipse(mx(run.arena.x), my(run.arena.y), run.arenaRadius() * s, run.arenaRadius() * s * 0.72, 0, 0, Math.PI * 2); c.stroke(); c.setLineDash([]); }
  for (const q of missionTargets(run.missions)) { if (q.big) pulse(q.x, q.y, q.color); dot(q.x, q.y, q.color, q.big ? 3 : 2.5); } // somebody by the road
  for (const o of run.objectives) {
    if (o.done && o.kind !== "shrine") continue;
    if (o.deed) { const X = Math.round(mx(o.x)), Y = Math.round(my(o.y)); if (X > -6 && Y > -6 && X < 166 && Y < 166) c.drawImage(deedSign(o.deed.id, run.isRevealed(o.x, o.y) || o.deed.met ? "near" : "far"), X - 5, Y - 5); continue; } // the night's work is known from the start, like its picture in the list
    if (!run.isRevealed(o.x, o.y)) continue;
    dot(o.x, o.y, o.kind === "hideout" ? "#ff7a3a" : o.kind === "shrine" ? (o.used ? "#5a5a6a" : "#ffd25c") : o.kind === "radio" ? "#ff4fd8" : "#c8b070", o.kind === "hideout" ? 3.5 : 2.5);
  }
  for (const p of run.pickups) if ((p.kind === "chest" || p.kind === "jackpot" || p.kind === "key") && run.isRevealed(p.x, p.y)) dot(p.x, p.y, "#7ad8ff", 2);
  for (const p of run.pickups) if (p.kind === "relic") { dot(p.x, p.y, "#ffd25c", 3); pulse(p.x, p.y, "#ffd25c"); }
  // Street life (game/street): Lucky Claw machines once seen, and the happenings going on right now.
  for (const k of run.street.claws) if (k.tries < 5 && run.isRevealed(k.x, k.y)) dot(k.x, k.y, "#ff8ac8", 2);
  // Landmarks: a diamond in their colour once seen, hollow while they rest.
  for (const m of run.marks.list) {
    if (!run.isRevealed(m.x, m.y)) continue;
    const X = Math.round(mx(m.x)), Y = Math.round(my(m.y)); if (X < -4 || Y < -4 || X > 164 || Y > 164) continue;
    for (const [r, col] of [[5, "#000"], [4, MARK_COLOR[m.kind]], ...(m.rest > 0 ? [[2, "#000"]] : [])] as [number, string][]) { c.fillStyle = col; c.beginPath(); c.moveTo(X, Y - r); c.lineTo(X + r, Y); c.lineTo(X, Y + r); c.lineTo(X - r, Y); c.closePath(); c.fill(); }
    if (!m.woken && m.rest <= 0) pulse(m.x, m.y, MARK_COLOR[m.kind]);
  }
  const pw = run.pals.wagon; if (pw && !pw.open) { dot(pw.x, pw.y, "#ffcf4a", 3.5); pulse(pw.x, pw.y, "#ffcf4a"); }
  for (const h of run.street.list) {
    const col = h.kind === "bounty" ? "#ff6a3a" : h.kind === "fight" ? "#e8e4dc" : h.kind === "dealer" ? "#c84aff" : h.kind === "drop" ? "#ff8a5a" : h.kind === "truck" ? "#ffcf80" : "";
    if (col) { dot(h.x, h.y, col, 3); pulse(h.x, h.y, col); }
  }
  if (run.exfil) { dot(run.exfil.x, run.exfil.y, "#5af0a0", 4); pulse(run.exfil.x, run.exfil.y, "#5af0a0"); }
  for (const e of run.enemies) if (e.def.boss || e.kind === "goldrat") { dot(e.x, e.y, e.kind === "goldrat" ? "#ffd25c" : "#ff3a3a", 4); if (e.def.boss) pulse(e.x, e.y, "#ff3a3a"); }
  // The player: a white arrow in the facing direction with a soft pulse.
  const PX = mx(run.px), PY = my(run.py), a = Math.atan2(run.moving ? run.aimY : 0, run.moving ? run.aimX : run.face);
  pulse(run.px, run.py, "#ffffff");
  c.save(); c.translate(PX, PY); c.rotate(a);
  c.fillStyle = "#000"; c.beginPath(); c.moveTo(7, 0); c.lineTo(-5, -5); c.lineTo(-2, 0); c.lineTo(-5, 5); c.closePath(); c.fill();
  c.fillStyle = "#ffffff"; c.beginPath(); c.moveTo(5.5, 0); c.lineTo(-3.5, -3.5); c.lineTo(-1, 0); c.lineTo(-3.5, 3.5); c.closePath(); c.fill();
  c.restore();
}

const ROOM_HINT: Partial<Record<Room["kind"], string>> = {
  flood: "THE CHANNEL FLOODS · STEP ON A VALVE TO FLOOD IT YOURSELF", nest: "BREAK THE NESTS OR IT NEVER ENDS", elite: "FEW OF THEM, ALL OF THEM HARD", vault: "THAT CHEST IS ALL YOURS",
  altar: "IT GIVES. IT TAKES. ONE BARGAIN, OR WALK ON", dark: "FOUR COLD BRAZIERS · STAND BY THEM TO LIGHT THEM",
  clock: "THE LONG HAND STOPS FOR NOBODY", tide: "HIGH WATER EVERY FEW SECONDS · KNOW YOUR STONES", bells: "THREE BELLS · RING THEM IN PASSING", steps: "THE PUDDLE REMEMBERS THE WAY ACROSS",
};

// ---------------------------------------------------------------- overlays
// Cards and the report come up in the middle of a fight: whoever is still hammering dash must not take one by accident.
// For this long nothing on them answers to A, a tap or a click. The number keys do.
const GUARD_MS = 450, GUARDED = ["levelup", "arcana", "shrine", "dawn", "end"];
let guardUntil = 0, guardTimer = 0;
function overlay(html: string, mode: typeof overlayMode) {
  const box = $("overlay"), again = overlayMode === mode && !box.classList.contains("hidden");
  overlayMode = mode;
  box.innerHTML = html;
  box.classList.remove("hidden");
  if (!again && GUARDED.includes(mode)) { guardUntil = performance.now() + GUARD_MS; box.classList.add("guard"); clearTimeout(guardTimer); guardTimer = window.setTimeout(() => box.classList.remove("guard"), GUARD_MS); }
  // A row whose button is out of reach can still be walked to: that is how one reads what is missing.
  for (const b of box.querySelectorAll<HTMLButtonElement>("button:disabled")) { const row = b.parentElement!; if (row !== box && !row.closest("[data-pad]") && !row.querySelector("button:not(:disabled)")) { row.dataset.pad = ""; row.tabIndex = -1; } }
  if (input.pad.active) requestAnimationFrame(() => { if (box.contains(document.activeElement)) return; const l = focusables(box); if (again) refocus(l); else if (l[0]) focusEl(l[0]); });
}
/** What a row with a dead button lacks, read off its price. */
function tellMissing(row: HTMLElement) {
  const b = row.querySelector<HTMLButtonElement>("button:disabled"); if (!b) return;
  const short = Array.from(row.querySelectorAll<HTMLElement>(".mat.short")).map((m) => (m.title || "Caps").toUpperCase());
  toast(short.length ? `NOT ENOUGH ${short.join(", ")}` : (b.title || b.textContent || "Not yet").trim().toUpperCase()); sound.play("thunk");
}
function closeOverlay() {
  const was = overlayMode; $("overlay").classList.remove("scene", "map", "guard"); worldMap?.hide(); nightMap.hide(); talkView.stop();
  stopCreator?.();
  stopCreator = null;
  overlayMode = "";
  $("overlay").classList.add("hidden");
  $("overlay").innerHTML = "";
  if (titled && was && was !== "title") openTitle(was); // settings and help were only a step aside
}
// The title: the first thing one sees. "Wake up" strikes the bell, the eye closes, and the town is there.
let titled = false, title: Title | null = null;
function openTitle(from = "") {
  titled = true;
  overlay(`<div class="title-page${from ? " still" : ""}"><canvas id="title-art" aria-hidden="true"></canvas><div class="title-menu"><img class="px" src="${wordmark()}" alt="Thirteen Tolls"/><p>The clock strikes thirteen. The city sleeps. <b>You do not.</b></p>
    ${slotRow()}<button class="btn primary" id="wake">Wake up ▶</button><button class="btn" id="title-how">How the night works</button><button class="btn" id="title-set">Settings</button>
    <small>${esc(whoWakes())}</small></div><i class="title-ver">${CONTENT_VERSION.replace("ns-", "v")}</i></div>`, "title");
  title = mountTitle($<HTMLCanvasElement>("title-art"), () => ({ hung: homeStrokes(profile), gold: goldStrokes(profile) }), !!from);
  bindSlots($("overlay"), changeSave, noSaves);
  $("wake").onclick = wake; $("title-how").onclick = () => openHelp(); $("title-set").onclick = () => openSettings(); $(from === "settings" ? "title-set" : from === "help" ? "title-how" : "wake").focus({ preventScroll: true });
}
// Another of the three saves was taken up, or the chosen one emptied. Its settings, keys and loudness count at once; the town
// behind the title still belongs to the one before, so the page is loaded anew behind the closed eye.
let strange = false;
function changeSave(fresh: boolean) {
  strange = true; forgetRescue(); rescueRead = false; recallSettings(fresh); recallKeys(fresh); recallPad(fresh); pickSet(); sound.recall(fresh); seenTips.clear(); for (const t of readTips()) seenTips.add(t);
  playClock.load(); profile = loadProfile(); refreshHudKeys(); saveNote();
  const row = document.querySelector(".saves"), line = document.querySelector(".title-menu > small"); if (!row || !line) { openTitle(); return; }
  row.outerHTML = slotRow(true); line.textContent = whoWakes(); bindSlots($("overlay"), changeSave, noSaves); ($("overlay").querySelector<HTMLElement>(`[data-undo="${kept.slot}"]`) ?? $("wake")).focus({ preventScroll: true });
}
const noSaves = () => toast("THIS BROWSER KEEPS NO SAVES", true), whoWakes = () => { const ch = activeCharacter(profile); return ch ? `${ch.name} · ${homeStrokes(profile).length} of 13 strokes home${kept.read(SUSPEND) ? " · a night is still open" : ""}` : "A new night"; };
/** Loads the page anew. Nothing of this one is written any more: what is on the disk is what counts. `door`: what waits after it. */
function turnPage(door: "title" | "woken" | "" = "") { try { if (door) sessionStorage.setItem(DOOR, door); } catch { /* then the title comes up as always */ } kept.closed = true; location.reload(); }
const DOOR = "stray-night-door";
function wake() {
  const page = document.querySelector(".title-page"); if (!titled || overlayMode !== "title" || !page || page.classList.contains("gone")) return; page.classList.add("gone"); sound.play("gong");
  title!.strike(() => {
    if (strange && !kept.failing) { turnPage("woken"); return; }
    titled = false; title = null; closeOverlay(); if (strange) { hub = null; renderPicks(); renderClass(); renderDaily(); enterHub(); } welcome(); // a browser that keeps nothing: on in this tab
  });
}
/** What waits behind the title: a face for whoever is new, or the night that is still open. */
function welcome() { if (firstTime()) { playOpening(() => openCharacter(true)); } else if (!activeCharacter(profile)) openCharacter(true); else { bellHint(2600); offerResume(); } }
/** The opening plays by itself once, for a save in which nothing has happened yet. Tests walk past it like past the title; `?opening` shows it to them. */
const firstTime = () => !profile.first?.opening && !activeCharacter(profile) && !profile.runs && (!(import.meta.env.DEV || import.meta.env.MODE === "bench") || new URLSearchParams(location.search).has("opening"));
let opening: Opening | null = null;
function playOpening(then: () => void) {
  if (!profile.first?.opening) { (profile.first ??= {}).opening = true; saveProfile(profile); } // whoever has watched it from the settings has seen it
  overlay(openingPage(skipHint(placeHost.device())), "opening"); $("savenote").classList.add("hidden"); // it comes back with the first picture after the opening
  opening = runOpening({ sound: (c) => sound.play(c), hush: () => { sound.stopMusic(); sound.ambience(null, ""); }, pad: () => input.pad.pressed.size > 0, device: () => placeHost.device() }, () => { opening = null; closeOverlay(); then(); });
}
// Hearthstone-style pick card (gfx/cards): painted frame on top of an animated art window, name on the ribbon,
// the level in the corner crystal, rules on the text plate. It deals in face down and flips; legendaries burn.
type EpicCard = { attr: string; accent: string; rarity: CardRarity; ic: number; scene: Scene; title: string; tag: string; gem: string; body: string; delay: number; full?: string };
// The painted pieces of a card, one by one. Each is kept once painted; painting all of them in the frame a level-up
// opens cost up to 85 ms, so warmCards goes through them beforehand in small bites.
const subjectOf = (o: EpicCard) => cardSubject(plainIcon(o.ic), `i${o.ic}`, o.accent, o.scene, o.rarity);
const cardPieces = (o: EpicCard): [string, () => void][] => [
  [`f:${o.accent}:${o.rarity}`, () => { epicCard(o.accent, o.rarity); }],
  [`s:${o.scene}:${o.rarity}`, () => { cardScene(o.scene, o.rarity); }],
  [`a:${o.scene}`, () => { cardAnim(o.scene); }],
  [`i:${o.ic}:${o.accent}:${o.scene}:${o.rarity}`, () => { subjectOf(o); }],
];
const warmed = new Set<string>();
let warmQueue: [string, () => void][] = [], warmTimer = 0;
const queueCards = (cards: EpicCard[]) => { for (const o of cards) for (const q of cardPieces(o)) if (!warmed.has(q[0]) && !warmQueue.some((w) => w[0] === q[0])) warmQueue.push(q); };
function warmStep() {
  warmTimer = 0;
  if (!run) { warmQueue = []; return; }
  const q = cardArtReady() ? warmQueue.shift() : undefined;
  if (q) { warmed.add(q[0]); q[1](); }
  if (warmQueue.length) warmTimer = window.setTimeout(warmStep, 70);
}
/** Paints what the next level-up, and the next arcana, could show. */
function warmCards() {
  if (!run) return;
  const r = run;
  if (!warmed.has("base")) warmQueue.push(["base", () => { cardBack(); foilTile(); }]);
  queueCards(r.choicePool().sort((a, b) => b[1] - a[1]).map(([c], i) => choiceCard(r, c, i)));
  queueCards((["damage", "hp", "speed", "area", "haste"] as const).map((stat, i) => choiceCard(r, { type: "boost", stat }, i)));
  queueCards(Object.values(ARCANA).map((a) => arcanaCard(a, 0)));
  if (!warmTimer && warmQueue.length) warmTimer = window.setTimeout(warmStep, 600); // let the street come up first
}
function epicCardHtml(o: EpicCard) {
  const sparks = o.rarity === "legendary" || o.rarity === "epic" ? Array.from({ length: o.rarity === "legendary" ? 10 : 5 }, (_, k) => `<i class="ec-spark" style="--x:${(k * 37) % 100}%;--d:${(k * 0.37) % 2.2}s"></i>`).join("") : "";
  // The art window is a little stage in layers that slide against each other as the card tilts: the place, the rays, what
  // drifts through the air, and in front of it one thing alone, with a light that runs over it.
  const L = cardScene(o.scene, o.rarity), it = subjectOf(o), layer = (src: string, dp: number, cls = "ec-l") => `<img class="${cls}" style="--dp:${dp}" src="${src}" alt=""/>`;
  const art = layer(L.sky, -1) + layer(it.back, 0) + `<i class="ec-l ec-anim" style="--dp:1;background-image:url(${cardAnim(o.scene)})"></i>` + `<i class="ec-l ec-item" style="--dp:2"><img src="${it.item}" alt=""/><i class="ec-gloss" style="--mask:url(${it.mask})"></i></i>`;
  const foil = o.rarity === "legendary" || o.rarity === "epic" ? `<i class="ec-foil" style="--foil:url(${foilTile()});--mask:url(${foilMask(o.accent, o.rarity)})"></i>` : "";
  // Motes drifting up through the art window, square pixels in the card's colour.
  const motes = Array.from({ length: 6 }, (_, k) => `<i class="ec-mote" style="--x:${8 + ((k * 29) % 84)}%;--d:${(k * 0.53) % 2.6}s"></i>`).join("");
  return `<button class="ecard r-${o.rarity}" ${o.attr} style="--accent:${o.accent};--delay:${o.delay}ms">
    <div class="ec-inner">
      <div class="ec-face ec-front">
        <div class="ec-art">${art}${motes}<img class="ec-vig" src="${L.vig}" alt=""/></div>
        <img class="ec-frame" src="${epicCard(o.accent, o.rarity)}" alt=""/>
        <span class="ec-gem">${o.gem}</span>
        <span class="ec-tag">${o.tag}</span>
        <b class="ec-name">${o.title}</b>
        <div class="ec-text">${o.body}</div>${o.full ?? ""}
        <i class="ec-shine"></i>${foil}${sparks}
      </div>
      <div class="ec-face ec-back"><img src="${cardBack()}" alt=""/></div>
    </div>
  </button>`;
}
// Cards lean toward the pointer.
function tiltCards() {
  document.querySelectorAll<HTMLElement>(".ecard").forEach((el) => {
    el.onpointermove = (e) => {
      const r = el.getBoundingClientRect(), tx = (e.clientX - r.left) / r.width - 0.5, ty = (e.clientY - r.top) / r.height - 0.5;
      el.style.setProperty("--rx", `${ty * -14}deg`); el.style.setProperty("--ry", `${tx * 16}deg`);
      el.style.setProperty("--tx", String(tx * 2)); el.style.setProperty("--ty", String(ty * 2));
    };
    el.onpointerleave = () => { for (const k of ["--rx", "--ry", "--tx", "--ty"]) el.style.removeProperty(k); };
  });
  tellCards();
}
// What a level-up offer looks like as a card. Kept apart from drawing it, so the cards can be painted ahead.
/** The other half of a fusion, if this skill has one and the night can still give it. */
function fusionOf(r: Run, id: SkillId) {
  const f = FUSIONS.find((q) => SKILLS[q].fusion!.includes(id) && !r.skill(q)); if (!f) return null;
  const mate = SKILLS[f].fusion!.find((q) => q !== id)!, has = r.skill(mate); return has || r.deck.has(mate) ? { into: SKILLS[f].name, mate: SKILLS[mate].name, icon: SKILLS[mate].icon, level: has?.level ?? 0, evo: !!has?.evo } : null;
}
function choiceCard(r: Run, c: Choice, i: number): EpicCard {
  const pips = (lv: number, max = 5, evo = false) => `<div class="pips">${Array.from({ length: max }, (_, k) => `<i class="${k < lv - 1 ? "on" : k === lv - 1 ? "new" : ""}"></i>`).join("")}${evo ? `<i class="evo new"></i>` : ""}</div>`;
  const tierRarity = { steel: "common", element: "rare", gold: "legendary" } as const;
  const card = (i: number, o: { accent: string; tier: "steel" | "element" | "gold"; ic: number; scene?: Scene; title: string; ribbon: string; ribbonClass: string; el?: string; say: string; full?: string; note?: string; pipsHtml?: string; gem?: string; rarity?: CardRarity }): EpicCard =>
    ({ attr: `data-choice="${i}"`, accent: o.accent, rarity: o.rarity ?? tierRarity[o.tier], ic: o.ic, scene: o.scene ?? "none", title: o.title, tag: o.ribbon, gem: o.gem ?? "+", delay: i * 110,
      full: o.full, body: `${o.el ?? ""}${o.say}${o.note ? `<span class="evo-note">${o.note}</span>` : ""}${o.pipsHtml ?? ""}` });
  if (c.type === "skill") {
    const d = SKILLS[c.id], el = d.element, accent = el ? ELEMENT_COLOR[el] : "#f2e6c8";
    const fuse = c.fuse ? null : fusionOf(r, c.id);
    const elHtml = `<div class="el">${el ? `<img src="${elementIcon(el)}" alt=""/>${ELEMENT_NAME[el]}${r.affinity.includes(el) ? `<b> · BREAKS SHIELDS NOW</b>` : ""}` : "NEUTRAL"}</div>`;
    if (c.fuse) { const [a, b] = d.fusion!; return card(i, { accent: "#ff4fd8", tier: "gold", ic: d.icon, scene: "gold", title: d.name, ribbon: "FUSION", ribbonClass: "gold fusion", el: elHtml, say: sayHtml(skillShort(c.id, true)), full: fullHtml(d.evo.text), note: `${SKILLS[a].name} + ${SKILLS[b].name} become one · frees a skill slot`, gem: "∞" }); }
    if (c.evo) return card(i, { accent: "#ffd25c", tier: "gold", ic: d.icon, scene: "gold", title: d.evo.name, ribbon: "EVOLUTION", ribbonClass: "gold", el: elHtml, say: sayHtml(skillShort(c.id, true)), full: fullHtml(d.evo.text), note: `Evolves ${d.name} · uses evolution ${r.evos + 1} of 2${fuse?.level ? `</span><span class="evo-note fuse">Keep the slot: it can fuse with ${esc(fuse.mate)} instead` : ""}`, pipsHtml: pips(5, 5, true), gem: "★" });
    const note = c.level === 5 ? `<i class="long">Next: evolves</i><i class="brief">Evolves</i> into ${d.evo.name}${r.evos >= 2 ? " (no evolutions left)" : ""}` : `Evolves at level 5 into ${d.evo.name}`, mate = fuse ? `</span><span class="evo-note fuse${fuse.level ? " have" : ""}"><img src="${icon(fuse.icon)}" alt=""/>Fuses with ${esc(fuse.mate)}${fuse.level ? `, you have it` : ""}` : "";
    // The character's own finds say so: nobody else can roll them.
    const own = !!d.only?.includes(r.classId), mine = `${CLASSES[r.classId].title.toUpperCase()} ONLY`;
    return card(i, { accent, tier: c.level === 1 ? (own ? "gold" : "steel") : "element", rarity: own && c.level === 1 ? "epic" : undefined, ic: d.icon, scene: el === "cash" ? "gold" : el ?? "none", title: d.name, ribbon: c.level === 1 ? (own ? mine : "NEW SKILL") : `LEVEL ${c.level}`, ribbonClass: c.level === 1 ? (own ? "gold" : "new") : "", el: elHtml, say: sayHtml(skillShort(c.id), gains(c.id, d.describe, c.level), freshLine(d.describe, c.level)), full: fullHtml(d.describe(c.level), `<b>${esc(d.evo.name)}</b> ${esc(d.evo.text)}${fuse ? ` <b>${esc(fuse.into)}</b> with ${esc(fuse.mate)}, ${fuse.level ? `yours is level ${Math.min(5, fuse.level)}` : "which is in tonight's hand"}.` : ""}`), note: note + mate, pipsHtml: pips(c.level), gem: String(c.level) });
  }
  if (c.type === "passive") {
    const d = PASSIVES[c.id];
    const own = d.only === r.classId;
    return card(i, { accent: own ? "#ffd25c" : "#c8c0ff", tier: c.level === 1 ? (own ? "gold" : "steel") : "element", rarity: own && c.level === 1 ? "epic" : undefined, ic: d.icon, title: d.name, ribbon: c.level === 1 ? (own ? `${CLASSES[r.classId].title.toUpperCase()} ONLY` : "NEW PASSIVE") : `LEVEL ${c.level}`, ribbonClass: c.level === 1 ? (own ? "gold" : "new") : "", say: sayHtml(passiveShort(c.id), gains(c.id, d.describe, c.level, d.max)), full: fullHtml(d.describe(c.level)), pipsHtml: pips(c.level, d.max), gem: String(c.level) });
  }
  if (c.type === "boost") {
    const B = { damage: ["Sharper", 20, "+4% damage."], hp: ["Thicker Fur", 23, "+6 max health."], speed: ["Quick Paws", 21, "+2.5% movement speed."], area: ["Wider Reach", 7, "+4% area."], haste: ["Second Breath", 25, "Skills recharge 2.5% faster."] }[c.stat] as [string, number, string];
    return card(i, { accent: "#ffd25c", tier: "steel", ic: B[1], title: B[0], ribbon: "BOOST", ribbonClass: "", say: boostSay(c.stat, r.boost(c.stat)) });
  }
  if (c.type === "hour") { const d = HOURS[c.id], had = r.hours.get(c.id) ?? 0; return card(i, { accent: d.color, tier: "element", ic: d.icon, scene: "none", title: d.name, ribbon: "SMALL HOURS", ribbonClass: "", say: sayHtml(d.short, hourGain(c.id, had)), full: fullHtml(d.text(hourAt(c.id, had + 1)), "It can be taken as often as you like. Each time adds a little less."), note: had ? `You have ${had}` : "Can be taken again and again", gem: String(had + 1) }); }
  if (c.type === "grow") { const d = r.ability.def, g = d.grows.flat().find((q) => q.id === c.id)!; return card(i, { accent: d.color, tier: "gold", rarity: "epic", ic: g.icon, scene: "volt", title: g.name, ribbon: d.name.toUpperCase(), ribbonClass: "gold", say: sayHtml(g.short), full: fullHtml(g.text), note: "For the rest of the night", gem: ["II", "III"][r.ability.grown.length] ?? "III" }); }
  return card(i, { accent: "#7ee08a", tier: "steel", ic: c.type === "heal" ? 23 : 31, title: c.type === "heal" ? "Snack Break" : "Pocket Change", ribbon: "BONUS", ribbonClass: "", say: c.type === "heal" ? sayHtml("Something warm, right now.", [{ from: "", to: "+50", what: "HEALTH" }]) : sayHtml("Found it in your own coat.", [{ from: "", to: "+25", what: "CAPS" }]) });
}
function openLevelUp() {
  if (!run) return;
  const r = run, cards = r.choices.map((c, i) => epicCardHtml(choiceCard(r, c, i))).join("");
  const grow = r.choices[0]?.type === "grow", hours = r.choices.some((c) => c.type === "hour"); // the ability grows: two ways, nothing to deal again
  overlay(`<div class="levelup${grow ? " grow" : ""}"><div class="eyebrow">LEVEL ${run.level} · ${grow ? `${esc(r.ability.def.name.toUpperCase())} GROWS · ONE OF TWO WAYS` : hours ? "THE SMALL HOURS · CHOOSE ONE" : `CHOOSE ONE · EVOLUTIONS ${run.evos}/2`}</div><h2 class="lvtitle">${grow ? "WHICH WAY" : "LEVEL UP"}</h2>${grow ? "" : aboveCards(handTip(r, !profile.runs), `${r.level}.${r.pendingLevels}`)}<div class="cards">${cards}</div>${TOUCH ? `<div class="swipe-hint">◂ SWIPE · TAP TO PICK ▸</div>` : ""}<div class="modal-actions"><button class="btn teal${grow ? " hidden" : ""}" id="reroll" ${run.rerolls && !grow ? "" : "disabled"}>Reroll (${run.rerolls} left)${TOUCH ? "" : ` <kbd data-btn='Y'>${keyOf("reroll")}</kbd>`}</button></div></div>`, "levelup");
  document.querySelectorAll<HTMLButtonElement>("[data-choice]").forEach((b) => (b.onclick = () => pick(Number(b.dataset.choice))));
  tiltCards(); fitTip();
  $("reroll").onclick = () => { if (run?.reroll()) openLevelUp(); };
}
const arcanaCard = (a: (typeof ARCANA)[ArcanaId], i: number): EpicCard => ({ attr: `data-arcana="${i}"`, accent: a.color, rarity: "epic", ic: a.icon, scene: "volt", title: a.name, tag: `ARCANA ${a.numeral}`, gem: a.numeral, delay: i * 130,
      body: arcanaSay(a.id), full: arcanaFull(a.id) });
// Arcana: tarot-like rule cards with a gain and a price.
function openArcana() {
  if (!run) return;
  const cards = run.arcanaChoices.map((id, i) => epicCardHtml(arcanaCard(ARCANA[id], i))).join("");
  overlay(`<div class="levelup arcana-pick"><div class="eyebrow">${run.indoors ? `FLOOR ${(run.dive ?? run.tower)!.floor + 1}` : `WAVE ${run.wave + 1}`} · A RULE FOR THE REST OF THE NIGHT · ${run.arcana.length} HELD</div><h2 class="lvtitle">ARCANA</h2>${aboveCards(arcanaTip(run), `a${run.arcana.length}`)}<div class="cards">${cards}</div>${TOUCH ? `<div class="swipe-hint">◂ SWIPE · TAP TO PICK ▸</div>` : ""}<div class="modal-actions"><button class="btn teal" id="arcreroll" ${run.arcanaReroll ? "" : "disabled"}>Reroll (${run.arcanaReroll} left)${TOUCH ? "" : ` <kbd data-btn='Y'>${keyOf("reroll")}</kbd>`}</button></div></div>`, "arcana");
  $("arcreroll").onclick = () => { if (run?.rerollArcana()) openArcana(); };
  document.querySelectorAll<HTMLButtonElement>("[data-arcana]").forEach((b) => (b.onclick = () => pickArcana(Number(b.dataset.arcana))));
  tiltCards(); fitTip();
}
function pickArcana(i: number) {
  if (!run || run.phase !== "arcana" || !run.arcanaChoices[i]) return;
  closeOverlay(); pageTipAt = "";
  run.chooseArcana(i);
  renderSkills();
}
function pick(i: number) {
  if (!run || run.phase !== "levelup" || !run.choices[i]) return;
  closeOverlay(); pageTipAt = "";
  run.choose(i);
  renderSkills();
  warmCards();
}
/** A figure that stands and breathes on a page for as long as the page is there. */
function breathe(cv: HTMLCanvasElement, f: HTMLCanvasElement[]) {
  const c = cv.getContext("2d")!; let at = -1;
  const step = (t: number) => { if (!cv.isConnected) return; requestAnimationFrame(step); const n = Math.floor(t / 140) % f.length; if (n === at) return; at = n; c.clearRect(0, 0, cv.width, cv.height); c.drawImage(f[n], 0, 78 - SP_FOOT); };
  requestAnimationFrame(step);
}
/**
 * The end of a night: whoever was out there stands in the picture beside the numbers. Home with the goods: they cheer at
 * dawn. Caught: they go down and lie in the rain. Walked away: they stand there wet. Whole pixels, as large as the room
 * beside the column allows; in a narrow window there is none, and the page is as it was.
 */
function endFigure(r: Run, how: "won" | "fell" | "left") {
  const cv = document.querySelector<HTMLCanvasElement>(".end-hero"); if (!cv) return;
  const f = speciesAtlas(r.classId as SpeciesId, lookOf(r, credRank(credLevel(credOf(classRecord(profile, r.classId as SpeciesId)))))).frames, c = cv.getContext("2d")!, G = SP_FOOT + 1;
  const poses = how === "fell" ? f.die.slice(0, 7) : how === "won" ? [...f.victory, ...f.victory, ...f.idle, ...f.idle] : f.idle, from = performance.now() + (how === "fell" ? 500 : 0); let at = "";
  const step = (t: number) => {
    if (!cv.isConnected) return;
    requestAnimationFrame(step);
    const n = Math.max(0, Math.floor((t - from) / 120)), i = how === "fell" ? Math.min(n, poses.length - 1) : n % poses.length, ui = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--ui")) || 1;
    const side = (innerWidth - 580 * ui) / 2, k = Math.min(Math.floor((side - 8) / 72), Math.floor((innerHeight * 0.46) / 72)), key = `${i} ${k} ${innerWidth} ${innerHeight}`;
    if (key === at) return;
    at = key; cv.hidden = k < 2; if (cv.hidden) return;
    Object.assign(cv.style, { width: `${SP_W * k}px`, height: `${cv.height * k}px`, left: `${Math.round(side / 2 - (SP_W * k) / 2)}px`, top: `${Math.round(innerHeight * 0.9 - G * k)}px` });
    c.clearRect(0, 0, cv.width, cv.height);
    // The ground takes them: a stepped shadow under the feet, and on the wet stones their own picture upside down.
    if (how !== "won") { c.save(); c.globalAlpha = 0.2; c.translate(0, 2 * G); c.scale(1, -1); c.drawImage(poses[i], 0, 0); c.restore(); }
    c.fillStyle = "#04030a"; for (const [w, h, o] of [[52, 5, 0.3], [42, 3, 0.4]]) { c.globalAlpha = o; c.fillRect((SP_W - w) >> 1, G - 1 - (h >> 1), w, h); c.fillRect(((SP_W - w) >> 1) + 3, G - 2 - (h >> 1), w - 6, h + 2); }
    c.globalAlpha = 1; c.drawImage(poses[i], 0, 0);
  };
  requestAnimationFrame(step);
}
/** The house rule of the night: its sign, what it says and how far one is. `over`: on the last page, what came of it. */
function lawPanel(r: Run, over = false) {
  const l = r.law; if (!l) return ""; const L = LAWS[l.main], odd = !!ordersRun?.odd, lit = l.met || !!profile.odd?.[l.main]?.done, n = Math.min(l.n, l.of), unit = { wave: "waves", keeper: "keepers", rat: "rats", rival: "duels" }[L.unit] ?? "";
  return `<div class="law-panel${odd && lit ? " ok" : ""}" style="--c:${L.color}"><img class="px" src="${oddUrl(l.main, !odd || lit)}" alt=""/><div><small>${odd ? (over ? (lit ? "ITS SIGN BURNS IN LOWBELL" : "THE SIGN STAYS DARK FOR NOW") : "ODD NIGHT") : "TONIGHT'S ORDER"}</small><b>${L.name}</b><span>${over ? (odd && l.met ? L.done : odd ? L.goal : L.rule) : L.rule}</span></div>${odd ? `<em>${n}<i>/ ${l.of} ${unit}</i></em>` : ""}</div>`;
}
function openPause() {
  if (!run || run.phase !== "play") return;
  run.phase = "paused";
  const gear = SLOTS.map((s) => run!.gear[s]).filter(Boolean) as Item[];
  const life = Math.max(0, Math.min(1, run.hp / run.stats.maxHp));
  overlay(`<div class="pause-page"><aside><div class="eyebrow">PAUSED · ${clock(run.time)}</div><h2>Catch a breather.</h2>
    <div class="pz-stand" style="--ac:${ELEMENT_COLOR[SKILLS[CLASSES[run.classId].start].element ?? "none"]}"><canvas width="${SP_W}" height="80" aria-hidden="true"></canvas><b>${esc(CLASSES[run.classId].title)}</b><i class="pz-life${life < 0.3 ? " low" : ""}"><i style="width:${Math.round(life * 100)}%"></i></i><small>${Math.ceil(run.hp)} / ${Math.round(run.stats.maxHp)} HEALTH</small></div>
    <div class="modal-actions pz-menu"><button class="btn primary" id="resume">Resume</button><button class="btn" id="settings">Settings</button><button class="btn" id="save-quit">Save &amp; quit</button><button class="btn" id="quit">Abandon run (unsecured loot is lost)</button></div></aside>
    <div class="pz-main"><div class="report"><div><small>SCORE</small><b>${Math.round(run.score).toLocaleString("en")}</b></div><div><small>LEVEL</small><b>${run.level}</b></div><div><small>KILLS</small><b>${run.kills}</b></div><div><small>${run.tower ? "FLOOR" : run.dive ? "ROOM" : "WAVE"}</small><b>${run.tower ? run.tower.floor + 1 : run.wave + 1}</b></div></div>
    ${lawPanel(run)}${boonPage(run)}${buildPanel(run)}${divePanel(run)}
    <div class="found">${gear.map(itemHtml).join("") || `<p class="fine">No gear equipped. Chests, elites and hideouts drop it.</p>`}</div>
    <div class="pz-sound"><button class="btn" id="sound">Sound ${sound.enabled ? "on" : "off"}</button><button class="btn" id="music">Music ${sound.music ? "on" : "off"}</button><div class="vols">${slide("vol-sfx", "EFFECTS", sound.sfxVol, 0.05)}${slide("vol-music", "MUSIC", sound.musicVol, 0.05)}</div></div>
    <p class="fine">Elements: shields only fall fast to their own element. Fire burns, frost slows and freezes, volt chains, toxic poisons.</p></div></div>`, "pause");
  breathe(document.querySelector<HTMLCanvasElement>(".pz-stand canvas")!, speciesAtlas(run.classId as SpeciesId, lookOf(run, credRank(credLevel(credOf(classRecord(profile, run.classId as SpeciesId)))))).frames.idle);
  $("resume").onclick = resume;
  $("sound").onclick = () => { sound.toggle(); run!.phase = "play"; openPause(); };
  $("music").onclick = () => { sound.music = !sound.music; run!.phase = "play"; openPause(); };
  $("settings").onclick = () => openSettings(() => { run!.phase = "play"; openPause(); });
  $("save-quit").onclick = saveAndQuit;
  $<HTMLInputElement>("vol-sfx").oninput = (ev) => { sound.sfxVol = moved(ev); sound.play("hit"); };
  $<HTMLInputElement>("vol-music").oninput = (ev) => { sound.musicVol = moved(ev); };
  askTwice($("quit"), `${pickWord()} again: lose its loot`, () => { if (!run) return; run.abandoned = true; run.phase = "dead"; openEnd(); });
}
function resume() {
  if (!run || run.phase !== "paused") return;
  run.phase = "play";
  closeOverlay();
}
/** What E is there for right now: false if there is nothing to use, then the key belongs to the ability. */
function openShrine(): boolean {
  if (!run || run.phase !== "play" || run.bossIntro > 0) return true;
  if (run.tower) { run.strikeBell(); return true; }
  if (run.dive) { if (!run.dive.finds.gadget) return false; run.useGadget(); return true; }
  if (run.missions.press(run)) return true;
  const o = nearShrine(run);
  if (!o || run.keys <= 0) return false;
  run.phase = "paused";
  blessings = rollBlessings(run);
  const cards = blessings.map((b, i) => epicCardHtml({ attr: `data-bless="${i}"`, accent: "#ffd25c", rarity: "legendary", ic: BLESS_ICON[b.id] ?? 26, scene: "gold", title: b.name, tag: "BLESSING", gem: String(i + 1), delay: i * 110, body: `<p class="short">${esc(b.text)}</p>` })).join("");
  overlay(`<div class="levelup"><div class="eyebrow">LUCKY CAT SHRINE · ${run.keys} KEY${run.keys === 1 ? "" : "S"}</div><h2 class="lvtitle">THE CAT WAVES BACK</h2><div class="cards">${cards}</div>${TOUCH ? `<div class="swipe-hint">◂ SWIPE · TAP TO PICK ▸</div>` : ""}<div class="modal-actions"><button class="btn" id="leave-shrine">Not now</button></div></div>`, "shrine");
  tiltCards();
  document.querySelectorAll<HTMLButtonElement>("[data-bless]").forEach((b) => (b.onclick = () => chooseBlessing(Number(b.dataset.bless))));
  $("leave-shrine").onclick = leaveShrine; return true;
}
function useAbility() { if (run?.ability.known && !run.useAbility()) abilityRefused(); }
/** E, or its own key where E strikes the bell or holds a gadget. */
const abilityKey = (r: Run) => { const e = keyOf("use"), own = keyOf("ability"); return (r.tower || r.dive?.finds.gadget || e === "unbound") && own !== "unbound" ? own : e; };
function leaveShrine() { if (run) run.phase = "play"; closeOverlay(); }
function chooseBlessing(i: number) {
  if (!run || !blessings[i]) return;
  const o = nearShrine(run);
  if (o && blessings[i]) { useShrine(run, o, blessings[i], i); toast(`${blessings[i].name.toUpperCase()}`); }
  run.phase = "play";
  closeOverlay();
}
// ---------------------------------------------------------------- the Lost Ones (data/pals)
const PAL_VOICE: Record<PalId, Parameters<typeof sound.play>[0]> = { biscuit: "bark", duchess: "meow", pip: "coo", thimble: "squeak", shelly: "croak", gran: "scratch", fingers: "rattle", echo: "squeak" };
const hearts = (nights: number) => `<span class="hearts">${BOND_STEPS.map((n) => `<i class="${nights >= n ? "on" : ""}"></i>`).join("")}</span>`;
function bondReport() {
  if (!freshBond.length) return "";
  return `<div class="bond">${freshBond.map((b) => { const d = PALS[b.id]; return `<div style="--c:${d.color}"><img src="${palPicture(b.id)}" alt=""/><span><b>${esc(d.name)}</b>${hearts(b.nights)}<small>${b.isNew ? "Lives in the Shelter now." : b.up ? (bondLevel(b.nights) === 2 ? "Trusts you. Can come along from the start." : "Would follow you anywhere.") : `${b.nights} nights together`}</small></span></div>`; }).join("")}</div>`;
}
function openShelter() {
  profile = loadProfile();
  const s = palsOf(profile), met = PAL_IDS.filter((id) => s.bond[id]), pick = palPick(profile);
  overlay(`<div class="shelter"><div class="eyebrow">THE SHELTER · ${met.length} / ${PAL_IDS.length} HOME</div><h2>${met.length ? "Nobody here is lost anymore." : "The beds are made."}</h2>
    <p class="lede">${met.length ? "Every night together builds trust. From the second heart on, one of them may come along from the start." : "Animal Control parks its wagons in the city from wave 2 on. Follow the paw, dash into the lock three times and bring somebody home."}</p>
    <div class="shelter-list">${[...met, ...PAL_IDS.filter((id) => !s.bond[id])].map((id) => { const d = PALS[id], n = s.bond[id] ?? 0, l = bondLevel(n), next = BOND_STEPS.find((q) => q > n);
      return n ? `<article style="--c:${d.color}" class="${pick === id ? "on" : ""}" data-pad tabindex="0"><div class="pic"><img src="${palPicture(id)}" alt=""/>${hearts(n)}</div><b>${esc(d.name)}</b><small>${esc(d.kind)} · ${n} night${n === 1 ? "" : "s"}</small><p class="does">${esc(d.does)}</p><button class="btn${pick === id ? " primary" : ""}" data-pal="${id}" ${l < 2 ? "disabled" : ""}>${pick === id ? "Comes along tonight" : l < 2 ? "Needs two hearts" : "Take along"}</button>${d.tale.slice(0, l).map((t) => `<p>${esc(t)}</p>`).join("")}${next ? `<p class="next">${next - n} more night${next - n === 1 ? "" : "s"} for the next heart</p>` : ""}</article>`
        : `<article class="unmet"><div class="pic"><img src="${palPicture(id, false)}" alt=""/></div><b>???</b><small>Still in a wagon somewhere</small></article>`; }).join("")}</div>
    <div class="modal-actions"><button class="btn primary" id="close">Leave</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  document.querySelectorAll<HTMLButtonElement>("[data-pal]").forEach((b) => (b.onclick = () => { const id = b.dataset.pal as PalId; pickPal(profile, pick === id ? null : id); saveProfile(profile); sound.play("shield"); openShelter(); document.querySelector<HTMLElement>(`[data-pal="${id}"]`)?.focus(); }));
}
// ---------------------------------------------------------------- the skateboard (game/skate, data/boards)
function hubHelp(rides: boolean, pipe = false) {
  if (pipe) return TOUCH ? "Lean along to pump · Jump in the air for a trick · down to ride out" : `<kbd data-btn='L'>${moveKeys()}</kbd> lean along to pump, down to ride out · <kbd data-btn='A'>${keyOf("dash")}</kbd> trick in the air`;
  if (TOUCH) return rides ? "Stick to steer · Jump, then Jump again for a trick" : "Stick to walk · whatever has a paw drop over it can be tapped";
  return rides ? `<kbd data-btn='L'>${moveKeys()}</kbd> steer · <kbd data-btn='A'>${keyOf("dash")}</kbd> jump, twice for a trick · <kbd data-btn='Y'>${keyOf("skate")}</kbd> put away`
    : `<kbd data-btn='L'>${moveKeys()}</kbd> walk · <kbd data-btn='X' data-act="use">${keyOf("use")}</kbd> use what glows · <kbd data-btn='Y'>${keyOf("skate")}</kbd> skateboard · <kbd data-btn='V'>${keyOf("map")}</kbd> map · <kbd data-btn='RB'>${keyOf("journal")}</kbd> journal`;
}
let rideShown = "";
/** The buttons and the help line follow the board: out or away. */
function rideUi() {
  const on = !!hub?.skate.on, pipe = !!hub?.skate.pipe, key = `${on}${pipe}${moveKeys()}${keyOf("map")}${keyOf("journal")}${keyOf("skate")}${keyOf("dash")}${keyOf("use")}`; if (key === rideShown) return; rideShown = key;
  document.body.classList.toggle("riding", on); $("hub-pop").classList.toggle("hidden", !TOUCH || !on); if (!on) popHeld = false;
  $("hub-board").classList.toggle("on", on); $("hub-board").querySelector("span")!.textContent = on ? "Put away" : "Skate"; $("hub-board").querySelector("kbd")!.textContent = keyOf("skate");
  document.querySelector(".hub-help")!.innerHTML = hubHelp(on, pipe);
}
let popHeld = false; // a finger on the jump button
function toggleBoard() {
  if (!hub || scene !== "hub" || overlayMode) return;
  (document.activeElement as HTMLElement | null)?.blur?.(); // Space jumps now, it presses no button
  hub.skate.toggle();
}
/** Decks earned since the last look go into the save and are called out over the Stray's head. */
function newDecks() {
  if (!claimDecks(profile).length) return;
  profile = loadProfile(); const fresh = claimDecks(profile); if (!fresh.length) return;
  saveProfile(profile); sound.play("chest"); hub?.skate.tell(fresh.length > 1 ? `${fresh.length} NEW BOARDS` : `NEW BOARD - ${DECKS[fresh[0]].name.toUpperCase()}`);
}
/** A line of tricks was landed. True when it is the best one so far. */
function lineDone(points: number): boolean {
  const best = profile.world?.best ?? 0; if (points <= best) return false;
  profile = loadProfile(); worldOf(profile).best = points; saveProfile(profile); setTimeout(newDecks, 1400);
  return points >= 300;
}
/** The board rack: every deck, how to get it, and what the tricks are called. */
export function openBoards() {
  profile = loadProfile(); if (claimDecks(profile).length) saveProfile(profile);
  hub?.skate.stow(true);
  const on = deckOf(profile), got = DECK_IDS.filter((id) => deckOpen(profile, id)), best = profile.world?.best ?? 0;
  overlay(`<div class="boards"><div class="eyebrow">THE BOARD RACK · ${got.length} / ${DECK_IDS.length} YOURS</div><h2>Pick your deck.</h2>
    <p class="lede">They all ride the same. The picture, the wheels and the light they leave behind are yours to choose.</p>
    <div class="boards-list">${DECK_IDS.map((id) => { const d = DECKS[id], open = deckOpen(profile, id), have = Math.min(d.need, d.have(profile));
      return `<article style="--c:${d.trail[1]};--w:${d.wheel}" class="${id === on ? "on" : open ? "" : "locked"}"><div class="pic"><img src="${deckPicture(id)}" alt=""/><i></i></div><b>${esc(d.name)}</b><small>${esc(open ? d.line : d.how)}</small>${open ? `<button class="btn${id === on ? " primary" : ""}" data-deck="${id}">${id === on ? "Under your feet" : "Ride this one"}</button>` : `<div class="far"><i style="width:${Math.round((have / d.need) * 100)}%"></i><span>${have} / ${d.need}</span></div>`}</article>`; }).join("")}</div>
    <div class="boards-tricks"><p><b>Best line ${best.toLocaleString("en-US")}</b>Land tricks one after another without stopping. Every different one multiplies the whole line.</p>${Object.values(TRICKS).filter((t) => t.pts > 20).map((t) => `<span><b>${t.name}</b><em>${t.pts}</em><small>${esc(TOUCH ? t.how.replace("Space", "Jump") : t.how)}</small></span>`).join("")}</div>
    <div class="modal-actions"><button class="btn primary" id="close">Done</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  document.querySelectorAll<HTMLButtonElement>("[data-deck]").forEach((b) => (b.onclick = () => {
    const id = b.dataset.deck as DeckId, top = document.querySelector(".boards-list")!.scrollTop; worldOf(profile).board = id; saveProfile(profile); if (hub) hub.skate.deck = id;
    sound.play("sk_land"); openBoards(); document.querySelector(".boards-list")!.scrollTop = top; document.querySelector<HTMLElement>(`[data-deck="${id}"]`)?.focus({ preventScroll: true });
  }));
}
// ---------------------------------------------------------------- what one can use out there (game/spots)
let device: Device = TOUCH ? "touch" : "key"; // what was used last decides how the signs look
addEventListener("pointerdown", (e) => { if (e.isTrusted) input.pad.active = false; if (e.pointerType === "touch") device = "touch"; else if (e.pointerType === "mouse" && device === "touch") device = "key"; }, true);
addEventListener("keydown", (e) => { if (e.isTrusted) { device = "key"; input.pad.active = false; } }, true);
// With a rod in the hand the whole picture is the button: a beat waits for nobody who has to look for one.
addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && hub?.fishing.busy && scene === "hub" && !overlayMode && e.target === $("world")) { e.preventDefault(); useNear(); } });
// The browser lets a page be heard only after a click or a key: without this the open world stayed silent until the first run.
for (const ev of ["pointerup", "keydown"]) addEventListener(ev, (e) => { if (e.isTrusted && sound.enabled) sound.unlock(); }, true);
const placeHost = {
  world: () => worldOf(profile), play: (c: Parameters<typeof sound.play>[0]) => sound.play(c), boards: openBoards, passport: openPassport, read: readCard, fish: () => openFish(),
  device: (): Device => (input.pad.active ? "pad" : device), key: () => keyOf("use"), who: () => activeCharacter(profile)?.name ?? "",
  changed: () => { const fresh = checkAchievements(profile); saveProfile(profile); announceFeats(fresh, 1600); rouse(); },
};
/** E, X, or a tap: use whatever is in reach. */
function useNear() {
  if (scene !== "hub" || overlayMode || !hub) return;
  if (hub.nearSpot) hub.spotter.press(hub.nearSpot); else if (hub.near) useStation(hub.near); else if (hub.nearNpc) hub.talk();
}
let promptShown = "", promptFor = "", firstUntil = 0;
/** The line at the bottom: what the key does here, and one plain sentence about the thing. Big the first time, small ever after. */
function hubPrompt(now: number) {
  const pr = $("hub-prompt"), h = hub!, u: Usable | null = h.nearSpot ?? (h.near || h.nearNpc ? null : h.spotter.about), s = h.near, sp = s?.species as ClassId, key = `<kbd data-btn='X'>${device === "touch" ? "TAP" : keyOf("use")}</kbd>`;
  document.body.classList.toggle("calm", scene === "hub" && h.spotter.calm);
  let what = "", id = "", hint = "";
  if (u) { id = u.kind ?? u.id; hint = u.hint; what = u.quiet && !u.id.startsWith("rest") && u.id !== "lens" && u.id !== "rod" ? `<b>${esc(u.name)}</b> · ${esc(u.use)}` : `${key} <b>${esc(u.name)}</b> · ${esc(u.use)}`; }
  else if (s?.id === "statue" && !isUnlocked(profile, sp)) { id = "sleeper"; hint = STATUE_HINT; what = statueHtml(profile, sp, gates()); }
  else if (s?.id === "statue") { id = "statue"; hint = "Twelve Wakers, twelve ways to fight. Pick yours here."; what = `${key} Play as <b>${esc(CLASSES[sp].title)}</b> · ${esc(CLASSES[sp].style)}${classId === sp ? " · selected" : ""}`; }
  else if (s?.shut) { id = `shut:${s.id}`; hint = ""; what = `<b>Closed.</b> ${s.shut}`; } // without a hint: what the shop is for is told when it opens
  else if (s) { id = s.id; hint = s.hint ?? ""; what = `${key} ${s.prompt}`; }
  else if (h.nearNpc) { id = "folk"; hint = "Everybody out here has something to say, and not the same thing twice."; what = `${key} Talk to <b>${esc(h.nearNpc.name)}</b> · ${esc(h.nearNpc.role.role)}`; }
  pr.classList.toggle("hidden", !what || scene !== "hub");
  if (id !== promptFor) {
    promptFor = id; firstUntil = 0; const w = worldOf(profile), flag = `hint:${id}`;
    if (id && hint && scene === "hub" && !overlayMode && !w.seen.includes(flag)) { w.seen.push(flag); saveProfile(profile); firstUntil = now + 9000; sound.play("hint"); }
  }
  const reading = !$("hub-read").classList.contains("hidden"), first = now < firstUntil && !reading, known = id === "folk" && !first;
  const html = !what ? "" : `${first ? `<img class="px" src="${dropPic()}" alt=""/>` : ""}<span>${what}</span>${hint && !reading && !known ? `<small>${esc(hint)}</small>` : ""}`;
  if (html !== promptShown) { promptShown = html; if (html) pr.innerHTML = html; pr.classList.toggle("first", first); }
}
let dropUrl = ""; const dropPic = () => (dropUrl ||= dropSprite(true).toDataURL());
/** Something to read, on whatever it is written on. */
function readCard(c: PlaceCard | null) {
  const el = $("hub-read"); el.classList.toggle("hidden", !c); if (!c) return;
  el.className = `hub-read ${c.kind}`; void el.offsetWidth; el.classList.add("in");
  el.innerHTML = `${c.pic ? `<img class="px" src="${c.pic.toDataURL()}" width="${c.pic.width * 4}" height="${c.pic.height * 4}" alt=""/>` : ""}<div><b>${esc(c.title)}</b>${c.lines.map((l) => `<p>${esc(l.text)}${l.from ? `<em>${esc(l.from)}</em>` : ""}</p>`).join("")}${c.foot ? `<small>${esc(c.foot)}</small>` : ""}</div>`;
}
// The stories of the town (game/quests): the talk at the foot of the picture and the book.
const bookHost: JournalHost = { profile: () => profile, save: () => saveProfile(profile), overlay: (html, mode) => overlay(html, mode), close: () => closeOverlay(), sound: (c) => sound.play(c), key: keyOf, touch: () => device === "touch", map: () => openMap(), changed: () => questLine(profile, bookHost) };
const talkView = new TalkView(bookHost);
function openBook() { if (scene === "hub" && !overlayMode) { sound.play("page"); openJournal(bookHost); } }
$("hub-journal").onclick = openBook;
$("hub-goal").onclick = () => { if (scene === "hub" && !overlayMode) { sound.play("page"); if (wantsAWord(profile)) openJournal(bookHost); else bellStation(host); } };
/** Who Else Is Awake: everybody one has kept company, and the shadows of the others with a word about their habits. */
function openAwake(at?: CritterId, back?: RegionId) {
  const w = worldOf(profile), id = at ?? CRITTERS.find((q) => !met(w, q.id))?.id ?? "cat", q = CRITTER[id], has = met(w, id), n = CRITTERS.filter((x) => met(w, x.id)).length;
  const pic = (x: CritterId, k: number) => { const c = critterPortrait(x, met(w, x)); return `<img class="px" src="${c.toDataURL()}" width="${c.width * k}" height="${c.height * k}" alt=""/>`; };
  overlay(`<div class="passport"><div class="eyebrow">WHO ELSE IS AWAKE · ${n} / ${CRITTERS.length} MET</div>
    <div class="pp-book"><section class="pp-zoo">${CRITTERS.map((x) => `<button data-beast="${x.id}" class="${met(w, x.id) ? "met" : ""}${x.id === id ? " on" : ""}" title="${met(w, x.id) ? esc(x.name) : "Not met yet"}" aria-label="${met(w, x.id) ? esc(x.name) : `Somebody of ${esc(REGIONS[x.region].name)}, not met yet`}">${pic(x.id, 2)}</button>`).join("")}</section>
    <section class="pp-page pp-beast" style="--c:${mix(REGIONS[q.region].color, "#241c30", 0.5)}"><h2>${has ? esc(q.name) : "Not met yet"}</h2><p class="pp-line">${esc(REGIONS[q.region].name)}</p><div class="pp-shot${has ? " on" : ""}">${pic(id, 6)}</div>
      <p class="pp-hand${has ? "" : " none"}">${esc(has ? q.note : q.hint)}</p><small>${has ? esc(q.hint) : "Stay calm beside it for two seconds and it goes into the book."}</small></section></div>
    <div class="modal-actions"><button class="btn" id="pp-back">Back to the passport</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay; $("pp-back").onclick = () => { sound.play("page"); openPassport(back ?? q.region); };
  document.querySelectorAll<HTMLButtonElement>("[data-beast]").forEach((b) => (b.onclick = () => { sound.play("page"); openAwake(b.dataset.beast as CritterId, back); document.querySelector<HTMLElement>(`[data-beast="${b.dataset.beast}"]`)?.focus({ preventScroll: true }); }));
}
/** What the Water Kept: five waters, five of each, and the float that swims for you. */
function openFish(at?: string, back?: RegionId) {
  const w = worldOf(profile), id = at ?? FISH.find((q) => !hasFish(w, q.id))?.id ?? FISH[0].id, q = FISH_OF[id], has = hasFish(w, id), n = fishCount(w), log = caught(w)[id], now = floatOf(w), secret = q.shade === "toll" && !wellKnown(w, q.water);
  const pic = (x: string, k: number) => { const c = fishPortrait(x, hasFish(w, x)); return `<img class="px" src="${c.toDataURL()}" width="${c.width * k}" height="${c.height * k}" alt=""/>`; };
  overlay(`<div class="passport"><div class="eyebrow">WHAT THE WATER KEPT · ${n} / ${FISH.length}</div>
    <div class="pp-book"><section class="pp-zoo pp-fish">${(Object.keys(WATERS) as WaterId[]).map((r) => `<h3>${esc(WATERS[r].name)}</h3>${fishOf(r).map((x) => `<button data-fish="${x.id}" class="${hasFish(w, x.id) ? "met" : ""}${x.id === id ? " on" : ""}" title="${hasFish(w, x.id) ? esc(x.name) : "Still in the water"}" aria-label="${hasFish(w, x.id) ? esc(x.name) : `Something in ${esc(WATERS[r].name)}, not caught yet`}">${pic(x.id, 1)}</button>`).join("")}`).join("")}</section>
    <section class="pp-page pp-beast" style="--c:#2a4a6e"><h2>${has ? esc(q.name) : "Still in the water"}</h2><p class="pp-line">${esc(WATERS[q.water].name)}</p><div class="pp-shot sea${has ? " on" : ""}">${pic(id, 4)}</div>
      <p class="pp-hand${has ? "" : " none"}">${esc(has ? q.line : q.hint)}</p><small>${has ? `Caught ${log[0]} time${log[0] === 1 ? "" : "s"}${q.shade === "still" ? "" : `, the largest ${log[1]} cm`}. ${esc(q.hint)}` : esc(secret ? `${fishOf(q.water).filter((x) => x.shade !== "toll" && !hasFish(w, x.id)).length} to go before it hears of you.` : WATERS[q.water].line)}</small>
      <div class="pp-floats">${FLOATS.map((x) => { const c = floatSprite(x.id), open = n >= x.need; return `<button data-float="${x.id}" class="${x.id === now ? "on" : ""}" ${open ? "" : "disabled"} title="${esc(open ? `${x.name}. ${x.line}` : `At ${x.need} different ones`)}" aria-label="${esc(open ? x.name : `A float for ${x.need} different ones`)}"><img class="px" src="${c.toDataURL()}" width="${c.width * 3}" height="${c.height * 3}" alt=""/><i>${open ? "" : x.need}</i></button>`; }).join("")}</div><small>${n >= ROD_AT ? "The rod is yours to carry. It waits in the Mirror." : `At ${ROD_AT} different ones the rod is yours to carry.`}</small></section></div>
    <div class="modal-actions"><button class="btn" id="pp-back">Back to the passport</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay; $("pp-back").onclick = () => { sound.play("page"); openPassport(back ?? "beach"); };
  document.querySelectorAll<HTMLButtonElement>("[data-fish]").forEach((b) => (b.onclick = () => { sound.play("page"); openFish(b.dataset.fish, back); document.querySelector<HTMLElement>(`[data-fish="${b.dataset.fish}"]`)?.focus({ preventScroll: true }); }));
  document.querySelectorAll<HTMLButtonElement>("[data-float]").forEach((b) => (b.onclick = () => { w.float = b.dataset.float; saveProfile(profile); sound.play("cork"); openFish(id, back); document.querySelector<HTMLElement>(`[data-float="${b.dataset.float}"]`)?.focus({ preventScroll: true }); }));
}
/** The passport: who you are on the left, one page per region on the right. */
function openPassport(at?: RegionId, fresh = false) {
  const w = worldOf(profile), ids = Object.keys(REGIONS) as RegionId[], id = at ?? (hub ? regionAt(hub.map, hub.x, hub.y).id : "plaza"), R = REGIONS[id], has = w.stamps.includes(id), hand = HANDS[id], me = activeCharacter(profile);
  const pic = (r: RegionId, on: boolean) => (on ? stampSprite(r) : stampSprite(r, "#cfbf9c", false)).toDataURL(), toy = (n: number) => propSprite({ kind: "w_toy", variant: n, x: 0, y: 0, r: 0 } as Parameters<typeof propSprite>[0]).img;
  const facts = pageOf(id, w, toysOf(id)), live = crittersOf(id), gift = w.notes?.includes(`gift:${id}`), i = ids.indexOf(id), face = me ? bustOf(me.appearance).toDataURL() : "";
  overlay(`<div class="passport"><div class="eyebrow">WAKER PASSPORT · ${w.stamps.length} / ${ids.length} STAMPS</div>
    <div class="pp-book${fresh ? " fresh" : ""}"><section class="pp-id"><small>THE HOLDER BELONGS TO NOBODY</small><div class="pp-me"><img class="px" src="${face}" alt=""/></div><dl><dt>Name</dt><dd>${esc(me?.name ?? "Nobody")}</dd><dt>Runs as</dt><dd>${esc(CLASSES[classId].title)}</dd><dt>Address</dt><dd>${w.stamps.length === ids.length ? "Everywhere" : "None"}</dd></dl>
      <div class="pp-toys" title="Lost toys found">${TOYS.map((t, n) => { const own = w.toys.includes(String(n)), g = toy(n); return `<i class="${own ? "on" : ""}">${own ? `<img class="px" src="${g.toDataURL()}" width="${g.width * 2}" height="${g.height * 2}" title="${esc(t.name)}" alt="${esc(t.name)}"/>` : ""}</i>`; }).join("")}</div><button class="pp-awake" id="pp-awake">Who else is awake <b>${CRITTERS.filter((q) => met(w, q.id)).length} / ${CRITTERS.length}</b> ▶</button><button class="pp-awake" id="pp-water">What the water kept <b>${fishCount(w)} / ${FISH.length}</b> ▶</button></section>
    <section class="pp-page" style="--c:${mix(R.color, "#241c30", 0.5)}"><button class="pp-turn back" data-page="${ids[(i + ids.length - 1) % ids.length]}" aria-label="Page before">◀</button><button class="pp-turn" data-page="${ids[(i + 1) % ids.length]}" aria-label="Next page">▶</button>
      <h2>${esc(R.name)}</h2><p class="pp-line">${esc(R.line)}</p><div class="pp-stamp${has ? " on" : ""}"><img class="px" src="${pic(id, has)}" width="192" height="192" alt=""/></div>
      ${has ? `<p class="pp-hand">${esc(hand.text)}<em>${esc(hand.by)}</em></p>` : `<p class="pp-hand none">Still empty. The stamp hangs on a post somewhere in ${esc(R.name)}.</p>`}
      <ul>${facts.map(([t, n, m]) => `<li class="${n >= m ? "all" : ""}"><span>${esc(t)}</span><b>${n >= m ? "done" : `${n} of ${m}`}</b></li>`).join("")}</ul>${live.length ? `<div class="pp-live">${live.map((x) => { const c = critterPortrait(x.id, met(w, x.id)); return `<button data-beast="${x.id}" title="${met(w, x.id) ? esc(x.name) : "Somebody is awake here"}" aria-label="${met(w, x.id) ? esc(x.name) : "Somebody not met yet"}"><img class="px" src="${c.toDataURL()}" width="${c.width * 2}" height="${c.height * 2}" alt=""/></button>`; }).join("")}</div>` : ""}<p class="pp-gift">${gift ? `${esc(KEEPSAKES[id].say)}. It waits in the Mirror.` : "Fill this page and somebody lends you something to carry."}</p></section></div>
    <div class="pp-tabs">${ids.map((r) => `<button data-page="${r}" class="${r === id ? "on" : ""}" title="${esc(REGIONS[r].name)}" aria-label="${esc(REGIONS[r].name)}"><img class="px" src="${pic(r, w.stamps.includes(r))}" width="64" height="64" alt=""/></button>`).join("")}</div>
    <div class="modal-actions"><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  document.querySelectorAll<HTMLButtonElement>("[data-page]").forEach((b) => (b.onclick = () => { const turn = b.classList.contains("pp-turn") ? (b.classList.contains("back") ? ".pp-turn.back" : ".pp-turn:not(.back)") : `.pp-tabs [data-page="${b.dataset.page}"]`; sound.play("page"); openPassport(b.dataset.page as RegionId); document.querySelector<HTMLElement>(turn)?.focus({ preventScroll: true }); }));
  $("pp-water").onclick = () => { sound.play("page"); openFish(undefined, id); };
  $("pp-awake").onclick = () => { sound.play("page"); openAwake(undefined, id); }; document.querySelectorAll<HTMLButtonElement>(".pp-live [data-beast]").forEach((b) => (b.onclick = () => { sound.play("page"); openAwake(b.dataset.beast as CritterId, id); }));
  if (fresh) { sound.play("page"); setTimeout(() => sound.play("stamp"), 420); }
}
// The crew in the HUD: who is with you, how much they trust you and when they act again.
let crewKey = "";
function renderCrew() {
  if (!run) return;
  const crew = run.pals.crew, key = crew.map((p) => `${p.id}${p.rank}`).join() + (run.rivals.owes ?? "");
  const owes = run.rivals.owes;
  if (key !== crewKey) { crewKey = key; $("crew").innerHTML = crew.map((p) => `<div style="--c:${PALS[p.id].color}" title="${esc(PALS[p.id].name)}: ${esc(PALS[p.id].does)}"><img src="${palPicture(p.id)}" alt=""/><i></i><b>${"★".repeat(p.rank)}</b></div>`).join("") + (owes ? `<div class="owes" style="--c:${RIVAL_COLOR[owes]}" title="${esc(CLASSES[owes].title)} turns up at the next boss"><img src="${rivalPicture(owes)}" alt=""/></div>` : ""); }
  crew.forEach((p, i) => { const el = $("crew").children[i] as HTMLElement | undefined; if (!el) return; const k = palReady(p); (el.children[1] as HTMLElement).style.transform = `scaleX(${k.toFixed(2)})`; el.classList.toggle("ready", k >= 1 || p.act >= 0); });
}
/** The last keeper is down and the sun comes up. The night stands still until there is an answer; it is on the books before the names roll. */
function openDawn(r: Run) {
  r.phase = "paused"; sound.play("toll");
  showDawn(r, { overlay: (html) => overlay(html, "dawn"), sound: (c) => sound.play(c), look: lookOf(r, credRank(credLevel(credOf(classRecord(profile, r.classId as SpeciesId))))), name: activeCharacter(profile)?.name ?? "", calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
    home: () => { r.phase = "play"; r.chooseDawn(true); bookRun(r); }, stay: () => { if (run !== r || halted) return; closeOverlay(); r.phase = "play"; r.chooseDawn(false); }, done: () => { if (run === r && !halted) openEnd(); } });
}
function openEnd() {
  if (!run || overlayMode === "end") return;
  const r = run;
  const { secured, pay, carried, news } = bookRun(r);
  for (const say of news.splice(0)) say();
  const died = r.phase === "dead" && !r.abandoned, won = r.phase === "victory";
  // The end screen sits over a mood picture: the roof at dusk when the loot got out, the morning when the city is won, and
  // where it ended when not: a wet empty alley, the room of the keeper of that part of the Depths, the room behind the clock.
  const lair = r.tower ? "winder" : r.dive ? DEPTHS_BOSSES[Math.floor(r.wave / 5) % DEPTHS_BOSSES.length] : "lose", back = secured ? "win" : lair;
  const slip: Slip = { how: won ? "dawn" : secured ? "home" : died ? "fell" : "left", no: profile.runs, who: CLASSES[r.classId].title,
    over: won ? `${r.dive ? "THE BOTTOM · NOTHING LIES DEEPER" : "DAWN · THE CITY IS YOURS"}${r.heat > 1 ? ` · ${r.heat}x HEAT` : ""}` : secured ? "EXTRACTED · LOOT SECURED" : died ? "THE NIGHT CAUGHT UP · UNSECURED LOOT LOST" : "RUN ABANDONED · UNSECURED LOOT LOST",
    title: won ? r.dive ? "All the way down." : "Good morning." : secured ? "Back with the goods." : died ? "Not your last life." : "Walked away.",
    rows: [["SCORE", Math.round(r.score).toLocaleString("en")], ["SURVIVED", clock(r.time)], [r.tower ? "FLOOR" : r.dive ? "ROOM" : "WAVE", String(r.tower ? r.tower.floor + 1 : r.wave + 1)], ["KILLS", r.kills.toLocaleString("en")], ["LEVEL", String(r.level)], ["BOSSES", String(r.bossKills)], ["CAPS", String(secured ? pay + carried : pay)], [`ITEMS ${secured ? "SECURED" : "LOST"}`, String(r.found.length)]],
    small: `${secured ? `Secured items are in your locker. ${carried} carried caps banked.` : `${r.found.length} item${r.found.length === 1 ? "" : "s"} and ${carried} carried caps were lost. ${r.indoors ? "The lift behind every boss brings them home." : "Extraction vans arrive after every Tollkeeper."}`} Score pay (${pay} caps), best wave, bosses and unlocks always count.` };
  $("overlay").style.setProperty("--scene", won ? "none" : `url("${asset(`brand/scene/${back}.webp`)}")`);
  $("overlay").classList.add("scene");
  overlay(`<canvas class="end-hero" width="${SP_W}" height="${SP_FOOT + 16}" aria-hidden="true" hidden></canvas><div class="end-screen" style="max-width:760px">${slipHtml(slip)}
    ${freshUnlocks.length ? wakeReport(profile, freshUnlocks, gates(), waysWas) : ""}${skillsOpen(r.classId) && !freshSkills.length ? "" : nextSkillHtml(r.classId, classRecord(profile, r.classId as SpeciesId), freshSkills, icon)}
    ${ALL_AWAKE || freshUnlocks.length ? "" : wakeReport(profile, [], gates(), waysWas)}
    ${lawPanel(r, true)}${endBell(bellWas, profile)}${credReport()}${bondReport()}${died ? caughtBy(r) : ""}${boonPage(r)}${damageMeter(r)}${diveCarried(r)}
    ${freshFeats.length ? `<div class="feat-row">${freshFeats.map((f) => `<span class="feat-chip" title="${esc(f.text)}"><img src="${trophyPic(f)}" alt=""/>${esc(f.name)}</span>`).join("")}</div>` : ""}
    ${MAT_IDS.some((m) => r.mats[m]) ? `<div class="mat-row ${secured ? "" : "lost"}">${matChips(r.mats)}<span>${secured ? "materials secured" : "materials lost"}</span></div>` : ""}
    <div class="found ${secured ? "" : "lost"}">${r.found.map(itemHtml).join("")}</div>
    <div class="modal-actions"><button class="btn primary" id="home">Return to Lowbell</button><button class="btn" id="again">${runsLeft(profile) ? "Go again" : "Daily runs used"}</button></div>
    ${nearlyFull() ? `<p class="fine warn">Your locker holds ${profile.stash.length} of ${STASH_MAX} things. Salvage what you never wear at the workshop, or the weakest are given away.</p>` : ""}</div>`, "end");
  endAir($("overlay"), won ? r.dive ? "deep" : "dawn" : back === "win" ? "leaves" : back === "lose" ? "rain" : "dust", matchMedia("(prefers-reduced-motion: reduce)").matches);
  endFigure(r, secured ? "won" : died ? "fell" : "left");
  if (died && r.lastHit) { const k = r.lastHit, foe = k === "rival" ? r.rivals.foe : null, calm = matchMedia("(prefers-reduced-motion: reduce)").matches; if (foe) endFoe($("overlay"), { url: rivalPicture(foe.id, "strike", foe.angry) }, 0, calm); else if (k in ENEMIES && k !== "rival") endFoe($("overlay"), { kind: k as keyof typeof ENEMIES }, 0, calm); }
  runSlip($("overlay"), slip, homeStrokes(profile), goldStrokes(profile), matchMedia("(prefers-reduced-motion: reduce)").matches, (c) => sound.play(c));
  $("again").onclick = () => { const o = ordersRun; leaveRun(); startRun(o); };
  ($("again") as HTMLButtonElement).disabled = !runsLeft(profile);
  $("home").onclick = leaveRun;
}
// End screen: who caught you, and a Vampire-Survivors-style damage table of what carried the run.
const SRC_NAME: Record<string, string> = { boon: "Tonight's boons", burn: "Burning", poison: "Poison", pet: "Good Boys", thorns: "Spiked Collar", bomb: "Bomb pickup", other: "Arcana & extras", flames: "The fire ring", flood: "Flood water", train: "The last train", burrow: "Rat burrow", vent: "Steam vent", plug: "The plughole", kettle: "Burst kettles", car: "The ghost car", brazier: "Braziers", gong: "The Big Gong", deck: "The Last Dance", crows: "The Crow Oak", sluice: "The Old Sluice", crane: "The Night Crane", pals: "The Lost Ones", friend: "A rival who owed you", finds: "What the water kept", gadget: "The thing in your hand", tide: "High water", longhand: "The long hand", bells: "The three bells", ...WORKS_SRC, hand: "The Big Hand", pendulum: "The Pendulum", gears: "The Gears", fog: "The fog", cable: "The live cable", water: "The undertow", cordon: "The cordon", footprints: "Your own footprints", hours: "The Striking Hours", watch: "The Night Watch", bellblast: "The Striking Train", small: "The small hours", ability: "Their ability" };
function caughtBy(r: Run) {
  const k = r.lastHit;
  if (!k) return "";
  const def = ENEMIES[k as keyof typeof ENEMIES], foe = k === "rival" ? r.rivals.foe : null;
  // One of your own kind has a face and a name, and says what it does before it does it.
  if (foe) return `<div class="caught wise"><img class="px" src="${rivalPicture(foe.id, "strike", foe.angry)}" alt=""/><div><small>CAUGHT BY</small><b>${r.tower ? "Yourself" : esc(CLASSES[foe.id].title)}</b><em>${r.tower ? "the one who never left the top floor" : foe.angry ? "a rival, and still angry" : "a rival"}</em><p>Every move of theirs is marked on the ground first. Step out of the mark, then hit back while they catch their breath.${!r.tower && profile.nemesis?.id === foe.id ? ` <i>Will be back, ${profile.nemesis.left > 1 ? "two nights at most" : "one more night"}.</i>` : ""}</p></div></div>`;
  const name = def ? def.name : SRC_NAME[k] ?? k;
  const art = def ? `<img class="px" src="${foeFace(def.kind).toDataURL()}" alt=""/>` : "";
  // It had something new tonight. Rules 4: that hangs on its place in the row, not on the wave, so ask the keeper itself.
  const late = r.rules >= 4 ? [r.boss, r.second].find((e) => e?.kind === k)?.boss?.late?.tricks[0] : def?.boss && r.wave >= LATE_WAVE && r.stage === "city" && r.rules >= 2 ? LATE_TRICKS[def.kind] : undefined;
  const trick = late ? `${late.name}: ${late.read}` : def ? TALES[def.kind]?.trick : FLOOR_TRICKS[k] ?? AIR_TALE[k];
  return `<div class="caught${trick ? " wise" : ""}">${art}<div><small>CAUGHT BY</small><b>${esc(name)}</b>${def?.boss && def.title ? `<em>${esc(def.title)}</em>` : ""}${trick ? `<p>${esc(trick)}</p>` : ""}</div></div>`;
}
// Pause: the build so far, one card per skill (level pips, element, evolution state, its share of the damage) and
// one line per passive.
function buildPanel(r: Run) {
  const total = Object.values(r.dmgBy).reduce((a, b) => a + b, 0) || 1;
  const sk = r.skills.map((s) => {
    const d = SKILLS[s.id], share = Math.round(((r.dmgBy[s.id] ?? 0) / total) * 100);
    const state = s.level >= 7 ? "ASCENDED" : s.evo ? `EVOLVED · ${esc(d.evo.name)}` : s.level >= 5 ? "READY TO EVOLVE" : `EVOLVES AT 5 · ${esc(d.evo.name)}`;
    return `<div class="bp-skill${s.evo ? " evo" : ""}" style="--el:${EL_COL(d.element)}"><img src="${icon(d.icon)}" alt=""/><div><b>${esc(s.evo ? d.evo.name : d.name)}</b><small>${d.element ? ELEMENT_NAME[d.element] : "NEUTRAL"} · ${state}</small><span class="pips">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= s.level ? "on" : ""}"></i>`).join("")}</span></div><em>${share}%</em></div>`;
  }).join("");
  const pv = [...r.passives].map(([id, n]) => { const d = PASSIVES[id]; return `<div class="bp-passive${d.only ? " own" : ""}"><img src="${icon(d.icon)}" alt=""/><b>${esc(d.name)}</b><small>${n}/${d.max}</small><span>${esc(d.describe(n))}</span></div>`; }).join("");
  const ab = r.ability.known ? [`<div class="bp-passive own"><img src="${icon(r.ability.def.icon)}" alt=""/><b>${esc(r.ability.def.name)}</b><small>${r.ability.grown.length}/${GROW.length}</small><span>${esc(r.ability.def.short)}</span></div>`, ...r.ability.def.grows.flat().filter((g) => r.ability.has(g.id)).map((g) => `<div class="bp-passive own"><img src="${icon(g.icon)}" alt=""/><b>${esc(g.name)}</b><small>+</small><span>${esc(g.short)}</span></div>`)].join("") : "";
  const late = [...r.hours].map(([id, n]) => `<div class="bp-passive"><img src="${icon(HOURS[id].icon)}" alt=""/><b>${esc(HOURS[id].name)}</b><small>x${n}</small><span>${esc(HOURS[id].text(hourAt(id, n)))}</span></div>`).join("");
  return `<div class="build"><div class="bp-head"><span>YOUR BUILD</span><span>EVOLUTIONS ${r.evos}${r.law?.has("hand") ? "" : "/2"}</span></div><div class="bp-skills">${sk}</div>${ab ? `<div class="bp-passives">${ab}</div>` : ""}${pv ? `<div class="bp-passives">${pv}</div>` : ""}${late ? `<div class="bp-passives">${late}</div>` : ""}${r.hot(1.5) ? `<div class="bp-talents"><small>HEAT ${r.heat}x</small>${heatRules(r.heat).map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}${r.talents.length ? `<div class="bp-talents"><small>TALENTS</small>${TIERS.flatMap((t) => t.picks).filter((p) => r.talents.includes(p.id)).map((p) => `<span title="${esc(p.text)}"><img src="${icon(p.icon)}" alt=""/>${esc(p.name)}</span>`).join("")}</div>` : ""}</div>`;
}
const SRC_SIGN: Record<string, Sign> = { boon: "gong", pet: "paw", thorns: "spike", bomb: "bomb", flood: "swirl", plug: "swirl", train: "wagon", car: "wagon", vent: "steam", kettle: "steam", gong: "gong", deck: "note", crows: "crow", sluice: "swirl", crane: "crane", pals: "paw", friend: "paw", tide: "swirl", bells: "gong", hand: "gong", finds: "star", gadget: "star", small: "star" };
function damageMeter(r: Run) {
  const rows = Object.entries(r.dmgBy).filter(([, v]) => v >= 1).sort((a, b) => b[1] - a[1]).slice(0, 7);
  if (!rows.length) return "";
  const top = rows[0][1], total = Object.values(r.dmgBy).reduce((a, b) => a + b, 0);
  const label = (k: string) => {
    const sk = SKILLS[k as keyof typeof SKILLS];
    if (sk) return { name: sk.name, img: icon(sk.icon) };
    if (k === "ult") return { name: ULTIMATES[r.classId].name, img: pixelSign("star") };
    if (k === "dash") return { name: dashFor(r.classId).name, img: pixelSign("dash") };
    if (k === "ability") return { name: ABILITIES[r.classId].name, img: icon(ABILITIES[r.classId].icon) };
    return { name: SRC_NAME[k] ?? "Arcana & extras", img: k === "burn" ? elementIcon("fire") : k === "poison" ? elementIcon("toxic") : pixelSign(SRC_SIGN[k] ?? "card") };
  };
  const big = (v: number) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e4 ? `${Math.round(v / 1e3)}K` : String(Math.round(v));
  return `<div class="dmeter"><div class="dm-head"><span>DAMAGE</span><span>${big(total)} TOTAL</span></div>${rows.map(([k, v]) => {
    const l = label(k);
    return `<div class="dm-row${k === "ult" ? " ult" : ""}"><span class="dm-ico">${l.img ? `<img src="${l.img}" alt=""/>` : ""}</span><span class="dm-name">${esc(l.name)}</span><span class="dm-bar"><i style="width:${Math.max(2, (v / top) * 100).toFixed(1)}%"></i></span><b>${big(v)}</b><small>${Math.round((v / total) * 100)}%</small></div>`;
  }).join("")}</div>`;
}
function itemHtml(i: Item) {
  return `<div class="item" style="--rarity:${RARITY_COLOR[i.rarity]}"><img src="${slotIcon(i.slot, RARITY_COLOR[i.rarity])}" alt=""/><div><b>${esc(i.name)}${i.upgrade ? ` <span class="upg">+${i.upgrade}</span>` : ""}</b>${i.rarity.toUpperCase()} · LV ${i.level}${i.element ? ` · ${ELEMENT_NAME[i.element]}` : ""}<div class="stats">${i.stats.map((s) => `${STAT_LABEL[s.stat]} ${formatStat(s.stat, s.value)}`).join("<br>")}</div></div></div>`;
}
const openStash = (filter?: Slot) => lockerStation(host, filter || undefined);
function openCharacter(first = false) {
  const ch = activeCharacter(profile);
  lendHeld(lent(worldOf(profile))); overlay("", "creator");
  stopCreator = openCreator($("overlay"), {
    name: ch?.name ?? "", appearance: ch?.appearance, first,
    onSave: (name, a) => { profile = loadProfile(); const saved = saveCharacter(profile, name, a, ch?.id); saveProfile(profile); closeOverlay(); renderClass(); toast(first ? `WELCOME, ${saved.name.toUpperCase()}` : "LOOK SAVED"); if (scene === "intro" || scene === "hub") enterHub(); },
    onClose: closeOverlay,
  });
}
// The skill codex: every Stray's 15 own skills, what is open, and what the next one asks for.
function openCodex(focus: ClassId = classId) {
  const rows = CLASS_IDS.map((cls) => {
    const rec = classRecord(profile, cls as SpeciesId), own = ownSkills(cls).filter((s) => !SKILLS[s.id].signature);
    const isOpen = (s: (typeof own)[number]) => skillsOpen(cls) || goalDone(s.goal, rec);
    const next = own.find((s) => !isOpen(s));
    return `<div class="codex-row${cls === focus ? " focus" : ""}${isUnlocked(profile, cls) ? "" : " asleep"}" data-cls="${cls}"><div class="codex-who"><i class="face" style="--c:${ULTIMATES[cls].color}"><img data-face="${cls}" alt=""/></i><b>${esc(CLASSES[cls].title)}</b><small>${own.filter(isOpen).length}/${own.length}</small></div>
      <div class="ars-icons">${abilityChip(cls)}${own.map((s) => chip("skill", s.id, " own", isOpen(s) ? "" : `${s.goal!.text} (${Math.min(s.goal!.have(rec), s.goal!.need)}/${s.goal!.need})`)).join("")}</div>
      <div class="codex-next">${!isUnlocked(profile, cls) ? sleeperLine(profile, cls, gates()) : next ? `NEXT · ${esc(next.goal!.text.toUpperCase())} · ${Math.min(next.goal!.have(rec), next.goal!.need)}/${next.goal!.need}` : "ALL UNLOCKED"}</div></div>`;
  }).join("");
  overlay(`<div class="codex"><div class="eyebrow">SKILL CODEX · ${GOALS.length} SKILLS TO EARN PER WAKER</div><h2>Every Waker, every skill.</h2>
    <div class="codex-list">${rows}</div>
    <div class="codex-side"><div class="codex-card" aria-hidden="true"></div><div class="ars-tip" id="codex-tip"><b>${pickWord()} a skill to read it.</b><small>Locked skills show the goal that opens them.</small><span>Goals count only runs with that Waker.</span></div></div>
    <div class="modal-actions"><button class="btn" id="to-bestiary">Bestiary ▶</button><button class="btn" id="to-notes">Notes ▶</button><button class="btn" id="to-sights">Landmarks ▶</button><button class="btn" id="to-work">Tonight's work ▶</button><button class="btn" id="to-rivals">Rivals ▶</button><button class="btn" id="to-kept">Lost property ▶</button><button class="btn" id="to-bell">The Bell ▶</button><button class="btn" id="to-opening">The Opening ▶</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  $("to-kept").onclick = () => { overlay(keptPage(feats(profile)), "help"); $("close").onclick = closeOverlay; $("to-codex").onclick = () => openCodex(); };
  $("to-bestiary").onclick = () => openBestiary();
  $("to-notes").onclick = () => openNotes(); $("to-opening").onclick = () => playOpening(() => openCodex());
  $("to-sights").onclick = () => openSights();
  $("to-rivals").onclick = () => openRivals();
  $("to-work").onclick = () => { overlay(workPage(), "help"); $("close").onclick = closeOverlay; $("to-codex").onclick = () => openCodex(); };
  $("to-bell").onclick = () => bellStation(host, "how");
  wireArsenal("codex-tip", ".codex"); wireCodex(focus);
}
/** The skill one looks at lies there as the card the night would deal, with everything it turns into underneath. */
function wireCodex(focus: ClassId) {
  fitFaces(document.querySelector(".codex")!);
  const box = document.querySelector<HTMLElement>(".codex-card")!, tip = $("codex-tip"); let timer = 0, now = "";
  const lay = (cls: ClassId, id: SkillId, lock: string) => {
    const key = `${cls}:${id}`; if (key === now || !box.isConnected || box.offsetParent === null) return; now = key;
    const d = SKILLS[id], el = d.element;
    box.innerHTML = epicCardHtml({ attr: `tabindex="-1"`, accent: el ? ELEMENT_COLOR[el] : "#f2e6c8", rarity: lock ? "common" : d.signature ? "legendary" : "epic", ic: d.icon, scene: el === "cash" ? "gold" : el ?? "none", title: d.name, tag: lock ? "LOCKED" : d.signature ? "SIGNATURE" : CLASSES[cls].title.toUpperCase(), gem: lock ? "?" : "1", delay: 0,
      body: `<p class="${d.describe(1).length > 170 ? "long" : d.describe(1).length > 120 ? "mid" : d.describe(1).length < 46 ? "short" : ""}">${esc(d.describe(1))}</p>` }); tiltCards();
  };
  const read = (b: HTMLElement) => {
    const id = b.dataset.skill as SkillId, cls = b.closest<HTMLElement>("[data-cls]")!.dataset.cls as ClassId, d = SKILLS[id], lock = b.dataset.lock ?? "";
    tip.innerHTML = `<b>${esc(d.name)}</b><small>${lock ? `LOCKED · ${esc(lock)}` : d.element ? ELEMENT_NAME[d.element] : "NEUTRAL"}</small><span><i>Level 5</i> ${esc(d.describe(5))}</span><span><i>${esc(d.evo.name)}</i> ${esc(d.evo.text)}</span>`;
    // Painting a card for the first time takes a moment: only for a skill somebody stays on.
    clearTimeout(timer); timer = window.setTimeout(() => lay(cls, id, lock), 70);
  };
  for (const b of document.querySelectorAll<HTMLElement>(".codex .chip[data-skill]")) for (const ev of ["mouseenter", "focus", "click"]) b.addEventListener(ev, () => read(b));
  for (const b of document.querySelectorAll<HTMLElement>(".codex .chip[data-abil]")) for (const ev of ["mouseenter", "focus", "click"]) b.addEventListener(ev, () => {
    const id = b.dataset.abil as ClassId, d = ABILITIES[id]; tip.innerHTML = abilityTip(id); clearTimeout(timer);
    timer = window.setTimeout(() => { if (now === `a:${id}` || !box.isConnected || box.offsetParent === null) return; now = `a:${id}`; box.innerHTML = epicCardHtml({ attr: `tabindex="-1"`, accent: d.color, rarity: "epic", ic: d.icon, scene: "volt", title: d.name, tag: "ABILITY", gem: keyOf("use").slice(0, 1), delay: 0, body: `<p>${esc(d.short)}</p>` }); tiltCards(); }, 70);
  });
  lay(focus, CLASSES[focus].start, "");
}
// ---------------------------------------------------------------- notes from below
function openNotes() {
  const read = feats(profile).notes ?? [];
  overlay(`<div class="notes"><div class="eyebrow">NOTES FROM BELOW · ${read.length} / ${NOTES.length} FOUND</div><h2>Somebody was here.</h2>
    <div class="notes-list">${NOTE_PLACES.map((place, f) => { const own = NOTES.map((n, i) => ({ n, i })).filter((q) => q.n.floor === f), any = own.some((q) => read.includes(q.i));
      return `<section style="--c:${PLACES[f][0]}"><h3>${any ? place : "???"}</h3>${any ? `<small>${esc(own[0].n.from)}</small>` : ""}<div>${own.map((q) => read.includes(q.i) ? `<p class="page" data-pad tabindex="0">${esc(q.n.text)}</p>` : `<p class="page gone" data-pad tabindex="0">Still behind a wall, floor ${f + 1}.</p>`).join("")}</div></section>`; }).join("")}</div>
    <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  $("to-codex").onclick = () => openCodex();
}
// ---------------------------------------------------------------- landmarks, as postcards
const cards = new Map<string, string>();
/** The landmark in front of its district's sky; not woken yet, only its outline. */
function sightCard(k: MarkKind, seen: boolean) {
  const key = `${k}${seen}`, hit = cards.get(key), f = atlasFrame(`m_${k}`);
  if (hit || !f) return hit ?? "";
  const w = 176, h = 156, c = document.createElement("canvas"); c.width = w; c.height = h;
  const x = pen(c), [top, low] = seen ? SIGHTS[k].sky : ["#23284a", "#4a5488"];
  // Sky in bands, a skyline, the pavement.
  for (let i = 0; i < 12; i++) { x.fillStyle = mix(top, low, i / 11); x.fillRect(0, i * 10, w, 10); }
  if (seen) { x.fillStyle = "#fff6d8"; x.beginPath(); x.arc(144, 26, 11, 0, 7); x.fill(); x.fillStyle = mix(top, low, 0.2); x.beginPath(); x.arc(139, 23, 10, 0, 7); x.fill(); }
  for (let i = 0, at = 0; at < w; i++) { const bw = 12 + ((i * 37) % 15), bh = 26 + ((i * 53) % 44); x.fillStyle = mix(top, "#05050a", 0.55); x.fillRect(at, 120 - bh, bw, bh); if (seen) { x.fillStyle = low; for (let wy = 124 - bh; wy < 114; wy += 7) for (let wx = at + 2; wx < at + bw - 3; wx += 5) if ((wx * 7 + wy * 13) % 5 < 2) x.fillRect(wx, wy, 2, 3); } at += bw; }
  x.fillStyle = mix(top, "#05050a", 0.72); x.fillRect(0, 118, w, h - 118); x.fillStyle = mix(top, low, 0.35); x.fillRect(0, 118, w, 1);
  // The dance floor lies flat, so it is shown at an angle between its speakers.
  const s = document.createElement("canvas"); s.width = f.img.width; s.height = f.img.height; const g = pen(s);
  if (k === "deck") {
    for (let y = 0; y < 52; y++) { const q = 0.62 + (y / 52) * 0.38, dw = Math.round(f.img.width * q); g.drawImage(f.img, 0, y * 2, f.img.width, 2, (f.img.width - dw) >> 1, 52 + y, dw, 1); }
    for (const v of [0, 1]) { const b = atlasFrame("m_speaker", v); if (b) g.drawImage(b.img, (v ? 88 : 14) - b.ax, 58 - b.ay); }
  } else g.drawImage(f.img, 0, 0);
  if (!seen) { g.globalCompositeOperation = "source-in"; g.fillStyle = "#04040a"; g.fillRect(0, 0, s.width, s.height); }
  x.drawImage(s, Math.round(w / 2 - f.ax), k === "deck" ? 46 : 144 - f.ay);
  const url = c.toDataURL(); cards.set(key, url); return url;
}
function openSights() {
  const f = feats(profile), got = f.marks ?? [];
  overlay(`<div class="sights"><div class="eyebrow">LANDMARKS · ${got.length} / ${MARK_KINDS.length} WOKEN</div><h2>Greetings from the night.</h2>
    <div class="sights-list">${MARK_KINDS.map((k) => { const s = SIGHTS[k], seen = got.includes(k);
      return `<article class="${seen ? "" : "unmet"}" style="--c:${MARK_COLOR[k]}" data-pad tabindex="0"><img src="${sightCard(k, seen)}" alt=""/><small>${esc(sightPlace(k))}</small><b>${seen ? esc(MARK_NAME[k]) : "???"}</b>${seen ? `<p>${esc(s.tale)}</p><p class="how">${esc(s.how)}</p>` : `<p>Something there is still asleep.</p>`}</article>`; }).join("")}</div>
    <p class="sights-bell${f.bells ? " rung" : ""}">${f.bells ? `The Thirteenth Bell has struck ${f.bells === 1 ? "once" : `${f.bells} times`}. All five were awake to hear it.` : esc(BELL_TALE)}</p>
    <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  $("to-codex").onclick = () => openCodex();
}
// ---------------------------------------------------------------- the other Strays, as rivals
function openRivals() {
  const s = profile.rivals ?? {}, met = CLASS_IDS.filter((id) => s[id]?.won);
  overlay(`<div class="rivals"><div class="eyebrow">RIVALS · ${met.length} / ${CLASS_IDS.length} BEATEN</div><h2>Everybody out there thinks it is their street.</h2>
    <p class="lede">From wave 7 on another Waker may ask you for a duel. Beat them, then walk to your choice: shake hands and they help at the next boss, or take the bag and they come back angrier.</p>
    <div class="rivals-list">${CLASS_IDS.map((id) => { const r = s[id]; return `<article class="${r?.won ? "" : "unmet"}" style="--c:${RIVAL_COLOR[id]}" data-pad tabindex="0"><div class="pic"><img src="${rivalPicture(id, r?.won ? "strike" : "dark")}" alt=""/></div><b>${r?.won ? esc(CLASSES[id].title) : "???"}</b>${r?.won ? `<small>Beaten ${r.won}x · ${r.hands ? `${r.hands} handshake${r.hands > 1 ? "s" : ""}` : "no handshake yet"}</small><p>"${esc(r.hands ? RIVALS[id].hand : RIVALS[id].beaten)}"</p>` : `<small>Not met in a duel</small>`}</article>`; }).join("")}</div>
    <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  $("to-codex").onclick = () => openCodex();
}
// ---------------------------------------------------------------- bestiary
// Every enemy the night has: met ones with their picture, kill count and story, unmet ones as a silhouette with the
// wave they turn up from. The pull of the empty slots keeps people curious.
const foeImgs = new Map<string, { lit: string; dark: string }>();
function foeImg(kind: EnemyKind) {
  let hit = foeImgs.get(kind);
  if (hit) return hit;
  const s = foeSprite(kind), f = s.face ?? s.frames[0];
  const lit = f.toDataURL();
  const cv = document.createElement("canvas"); cv.width = f.width; cv.height = f.height;
  const x = pen(cv); x.drawImage(f, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = "#05060b"; x.fillRect(0, 0, cv.width, cv.height);
  hit = { lit, dark: cv.toDataURL() }; foeImgs.set(kind, hit);
  return hit;
}
function openBestiary() {
  const kills = feats(profile).bestiary ?? {};
  const all = Object.values(ENEMIES).filter((e) => e.kind !== "rival"); // they have their own page
  const groups: [string, typeof all][] = [
    ["Street", all.filter((e) => !e.boss && !e.structure && !TOWER_ONLY.includes(e.kind))],
    ["Clockwork", all.filter((e) => !e.boss && TOWER_ONLY.includes(e.kind))],
    ["Tollkeepers", [...BOSS_CYCLE, ...DEPTHS_ONLY, ...TOWER_ONLY.filter((k) => ENEMIES[k].boss)].map((k) => ENEMIES[k])],
    ["Strongholds", all.filter((e) => e.structure)],
  ];
  const met = all.filter((e) => (kills[e.kind] ?? 0) > 0 || (e.boss && profile.bosses.includes(e.kind))).length;
  const card = (e: (typeof all)[number]) => {
    const n = kills[e.kind] ?? 0, seen = n > 0 || (e.boss && profile.bosses.includes(e.kind));
    const when = e.boss && DEPTHS_ONLY.includes(e.kind) ? "Waits in The Depths" : e.kind === "winder" ? "Waits on the twelfth floor of The Tower" : TOWER_ONLY.includes(e.kind) ? "Lives in The Tower" : e.boss ? comesText(e.kind) : DWELLERS.includes(e.kind) ? `Lives in ${NOTE_PLACES[DWELLERS.indexOf(e.kind)]}` : e.kind === "goldrat" ? "A rare visitor. Catch it." : e.from ? `From wave ${e.from + 1}` : "From the first night";
    const img = foeImg(e.kind);
    return `<div class="foe${seen ? "" : " unmet"}${e.boss ? " boss" : e.structure || e.kind === "regulator" ? " big" : ""}" data-pad tabindex="0"><div class="foe-pic"><img src="${seen ? img.lit : img.dark}" alt=""/></div>
      <b>${seen ? esc(e.name) : "???"}</b>${e.boss && seen && e.title ? `<small class="foe-title">${esc(e.title)}</small>` : ""}
      <small>${!seen ? when : e.boss ? (n > 1 ? `Defeated ${n} times` : "Defeated") : `${n.toLocaleString("en")} taken down`}</small>${seen && e.blurb ? `<p>${esc(e.blurb)}</p>` : ""}${seen && TALES[e.kind] ? `<p>${esc(TALES[e.kind]!.tale)}</p>${tollOf(e.kind) ? `<p>Keeps the ${strokeName(tollOf(e.kind)!.n)}. ${esc(tollOf(e.kind)!.took)}</p>` : ""}<p class="foe-trick">${esc(TALES[e.kind]!.trick)}</p>` : ""}${seen && LATE_TRICKS[e.kind] ? `<p class="foe-trick late"><b>From the fourth keeper of a night on: ${esc(LATE_TRICKS[e.kind]!.name)}.</b> ${esc(LATE_TRICKS[e.kind]!.read)}</p>` : ""}</div>`;
  };
  overlay(`<div class="bestiary" style="max-width:900px"><div class="eyebrow">BESTIARY · ${met} / ${all.length} MET</div><h2>Know the night.</h2>
    ${groups.map(([g, list]) => `<h3>${g}</h3><div class="foe-grid${g === "Tollkeepers" ? " bosses" : g === "Clockwork" ? " works" : ""}">${list.map(card).join("")}</div>`).join("")}
    <div class="modal-actions"><button class="btn" id="to-codex">◀ Skill codex</button><button class="btn primary" id="close">Close</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
  $("to-codex").onclick = () => openCodex();
}

// ---------------------------------------------------------------- settings (how it looks and feels, never the simulation)
let settingsBack = () => closeOverlay();
function refreshHudKeys() {
  const m = document.querySelector(".map-key"); if (m) m.textContent = keyOf("map");
  const d = document.querySelector("#btn-dash kbd"), u = document.querySelector("#btn-ult kbd"), h = document.querySelector(".hub-help kbd[data-act='use']");
  if (d) d.textContent = keyOf("dash"); if (u) u.textContent = keyOf("ult"); if (h) h.textContent = keyOf("use");
}
let keyCapture = ""; // the action waiting for its new key in the settings
let importArmed = false; // importing replaces all progress, so it takes a second click
/** A slider: its name, the bar, its number, always in the same three columns. */
const slide = (id: string, name: string, v: number, step: number) => `<label><span>${name}</span><input type="range" id="${id}" min="0" max="1" step="${step}" value="${v}" style="--v:${v * 100}%"/><output>${Math.round(v * 100)}%</output></label>`;
const moved = (ev: Event) => { const i = ev.target as HTMLInputElement; i.style.setProperty("--v", `${+i.value * 100}%`); i.nextElementSibling!.textContent = `${Math.round(+i.value * 100)}%`; return +i.value; };
function openSettings(back?: () => void) {
  settingsBack = back ?? (() => closeOverlay());
  const opt = (id: string, label: string, on: boolean) => `<button class="btn${on ? " primary" : ""}" data-set="${id}" aria-pressed="${on}">${label}</button>`;
  const row = (name: string, says: string, inner: string) => `<div class="set-row"><div><b>${name}</b><small>${says}</small></div>${inner}</div>`, opts = (...o: string[]) => `<div class="set-opts">${o.join("")}</div>`;
  const group = (pic: Parameters<typeof sign>[0], name: string, inner: string) => `<section><h3>${sign(pic)} ${name}</h3>${inner}</section>`;
  overlay(`<div class="settings"><aside><div class="eyebrow">SETTINGS</div><h2>Make it yours.</h2><div class="set-stage" id="set-stage"></div><p class="fine">This is how your night will look. Everything counts at once.</p>
    <div class="modal-actions"><button class="btn primary" id="set-done">Done</button></div></aside><div class="set-groups">
    ${group("speaker", "Sound", row("Loudness", "Steps, hits and bells. Music on its own.", `<div class="vols">${slide("set-sfx", "EFFECTS", sound.sfxVol, 0.05)}${slide("set-music", "MUSIC", sound.musicVol, 0.05)}</div>`)
      + row("In the background", "When you look at another window.", opts(opt("far-off", "Quiet", !settings.farSound), opt("far-on", "Keep playing", settings.farSound))))}
    ${group("eye", "Picture", row("Light", "Simple is easier on an older computer.", opts(opt("light-full", "Full: shadows, glow", settings.light === "full"), opt("light-simple", "Simple", settings.light === "simple")))
      + row("Screen shake", "How hard the city takes a blow.", `<div class="vols">${slide("set-shake", "SHAKE", settings.shake, 0.1)}</div>`)
      + row("Screen flashes", "Soft is kinder to eyes that mind bright light.", opts(opt("flash-full", "Full", !settings.calmFlash), opt("flash-calm", "Soft", settings.calmFlash)))
      + row("Damage numbers", "What a hit writes into the air.", opts(opt("num-all", "All hits", settings.numbers === "all"), opt("num-crits", "Crits only", settings.numbers === "crits"), opt("num-off", "Off", settings.numbers === "off")))
      + row("Own effects", "In a crowd your blasts step back, so that you see what comes.", opts(opt("fx-auto", "Step back", settings.fx === "auto"), opt("fx-full", "Always full", settings.fx === "full"), opt("fx-less", "Always light", settings.fx === "less")))
      + row("Shield marks", "A shape for every element, not only its colour.", opts(opt("marks-on", "Shapes + colour", settings.marks), opt("marks-off", "Colour only", !settings.marks)))
      + row("Interface size", "Menus, bars and words. A large screen draws them larger by itself.", opts(...[0.9, 1, 1.15, 1.3].map((v) => opt(`ui-${v}`, `${Math.round(v * 100)}%`, settings.ui === v))))
      + row("Frame limit", "Fewer pictures keep a computer cool. The night runs just as fast.", opts(...LIMITS.map((v) => opt(`fps-${v}`, v ? `${v}` : "None", settings.fps === v))))
      + row("Display", "The whole screen, or a window.", opts(`<button class="btn" data-set="fullscreen">${document.fullscreenElement ? "Leave full screen" : "Full screen"}</button>`)))}
    ${group("pad", "Keys and pad", `<div class="set-keys">${KEY_ACTIONS.map((a) => bindRow(a.label, `<button class="btn${keyFor(a) ? "" : " warn"}" data-bind="${a.id}">${keyCapture === a.id ? "Press a key…" : keyLabel(keyFor(a))}</button>`, a.id)).join("")}${PAD_ACTIONS.filter((a) => a.label).map((a) => bindRow(a.label!, `<button class="btn" disabled>${a.id === "pick" ? "ENTER" : "ESC"}</button>`, a.id)).join("")}${bindRow("Pause / back", `<button class="btn" disabled>ESC</button>`, "start")}<div class="bind-reset"><button class="btn" data-set="keys-reset">Reset keys</button><button class="btn" data-set="pad-reset">Reset pad</button></div></div>`
      + row("Pad buttons", "What is printed on yours.", opts(opt("pads-auto", `By itself (${PAD_MAKE[padSeenSet()]})`, settings.pads === "auto"), ...PAD_SETS.map((s) => opt(`pads-${s}`, `${[3, 2, 1, 0].map((n) => padImg(s, n)).join("")} ${PAD_MAKE[s]}`, settings.pads === s))))
      + row("Tips", "A line of help when something is new.", opts(opt("tips-on", "On", settings.tips), opt("tips-off", "Off", !settings.tips), `<button class="btn" data-set="tips-reset">Show all again</button>`)) + row("The opening", "How the thirteen strokes were lost. Under a minute.", opts(`<button class="btn" data-set="opening">Watch it again</button>`))
      + row("Pad rumble", "A push in the hand with every heavy hit.", opts(opt("rumble-on", "On", settings.rumble), opt("rumble-off", "Off", !settings.rumble)))
      + `<p class="fine">A pad works everywhere: the stick walks through the streets and through every page. ${padImg(padSet(), START)} always pauses and leads back.</p>`)}
    ${group("tape", "Your save", row("Save data", "One file with everything: locker, open night, settings and keys.", `<div class="set-opts"><button class="btn" data-set="export">Export save</button><button class="btn" data-set="import">${importArmed ? `${pickWord()} again: replace my progress` : "Import save"}</button><input type="file" id="set-file" accept=".json,application/json" hidden/></div>`)
      + (titled ? "" : row("Three saves", "The title keeps three beds, one for each of you.", opts(`<button class="btn" data-set="title">Back to the title</button>`))))}
    </div></div>`, "settings");
  mountStage($("set-stage"));
  const again = () => { saveSettings(); openSettings(settingsBack); const b = document.querySelector<HTMLElement>(`[data-set="${last}"]`) ?? $("set-done"); b.focus(); };
  let last = "";
  $<HTMLInputElement>("set-sfx").oninput = (ev) => { sound.sfxVol = moved(ev); sound.play("hit"); };
  $<HTMLInputElement>("set-music").oninput = (ev) => { sound.musicVol = moved(ev); };
  $<HTMLInputElement>("set-shake").oninput = (ev) => { settings.shake = moved(ev); saveSettings(); joltStage(); };
  document.querySelectorAll<HTMLButtonElement>("[data-set]").forEach((b) => (b.onclick = () => {
    const k = b.dataset.set!; last = k; padCapture = "";
    if (k.startsWith("num-")) settings.numbers = k.slice(4) as typeof settings.numbers;
    else if (k.startsWith("fx-")) settings.fx = k.slice(3) as typeof settings.fx;
    else if (k === "flash-full" || k === "flash-calm") settings.calmFlash = k === "flash-calm";
    else if (k === "rumble-on" || k === "rumble-off") settings.rumble = k === "rumble-on";
    else if (k === "tips-on" || k === "tips-off") settings.tips = k === "tips-on";
    else if (k === "light-full" || k === "light-simple") pickLight(k === "light-full" ? "full" : "simple");
    else if (k === "marks-on" || k === "marks-off") settings.marks = k === "marks-on";
    else if (k.startsWith("ui-")) { settings.ui = +k.slice(3); applyUi(); }
    else if (k.startsWith("fps-")) settings.fps = +k.slice(4);
    else if (k.startsWith("pads-")) { settings.pads = k.slice(5) as typeof settings.pads; pickSet(); }
    else if (k === "pad-reset") resetPad();
    else if (k === "keys-reset") { resetKeys(); refreshHudKeys(); }
    else if (k === "tips-reset") { seenTips.clear(); saveTips(); settings.tips = true; toast("TIPS WILL SHOW AGAIN", true); }
    else if (k === "opening") { const back = settingsBack; playOpening(() => openSettings(back)); return; }
    else if (k === "export") { exportSave(); return; }
    else if (k === "title") { if (kept.failing || (run && !isOver(run) && !saveSuspend())) { noSaves(); return; } playClock.flush(); turnPage("title"); return; }
    else if (k === "far-on" || k === "far-off") settings.farSound = k === "far-on";
    else if (k === "import") { if (!importArmed) { importArmed = true; again(); return; } importArmed = false; $<HTMLInputElement>("set-file").click(); return; }
    else if (k === "fullscreen") { const done = () => again(); (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).then(() => { holdEscape(); done(); }, done); return; }
    again();
  }));
  $<HTMLInputElement>("set-file").onchange = async (ev) => {
    const f = (ev.target as HTMLInputElement).files?.[0]; if (!f) return;
    const got = unpackSave(await f.text());
    if (got.error !== null) toast(got.error.toUpperCase(), true);
    else {
      run = null; got.write(); profile = loadProfile(); // the night on the screen is over: it must not write over the one that just came in
      // A browser that keeps nothing would forget it with the reload: then it is used as it is, in this tab.
      if (kept.failing) { recallSettings(false); recallKeys(false); recallPad(false); pickSet(); sound.recall(false); playClock.load(); view = null; $("hud").classList.add("hidden"); settingsBack(); renderPicks(); renderClass(); renderDaily(); enterHub(); toast("SAVE IMPORTED FOR THIS TAB ONLY · THE BROWSER DID NOT TAKE IT", true); }
      else { toast("SAVE IMPORTED", true); turnPage(titled ? "title" : ""); }
    }
  };
  document.querySelectorAll<HTMLButtonElement>("[data-bind]").forEach((b) => (b.onclick = () => {
    keyCapture = b.dataset.bind!; last = ""; openSettings(settingsBack);
    const btn = document.querySelector<HTMLElement>(`[data-bind="${keyCapture}"]`); btn?.focus();
    const grab = (ev: KeyboardEvent) => {
      ev.preventDefault(); ev.stopImmediatePropagation();
      removeEventListener("keydown", grab, true);
      const act = KEY_ACTIONS.find((a) => a.id === keyCapture);
      const key = ev.key.toLowerCase();
      if (act && key !== "escape" && key !== "enter" && key !== "tab") { bindKey(act, key); refreshHudKeys(); }
      const id = keyCapture; keyCapture = "";
      openSettings(settingsBack); document.querySelector<HTMLElement>(`[data-bind="${id}"]`)?.focus();
    };
    addEventListener("keydown", grab, true);
  }));
  document.querySelectorAll<HTMLButtonElement>("[data-padbind]").forEach((b) => (b.onclick = () => {
    padCapture = b.dataset.padbind as PadAct; openSettings(settingsBack); document.querySelector<HTMLElement>(`[data-padbind="${padCapture}"]`)?.focus();
    const no = (ev: KeyboardEvent) => { removeEventListener("keydown", no, true); if (!padCapture) return; ev.preventDefault(); ev.stopImmediatePropagation(); padCaptured(-1); }; addEventListener("keydown", no, true);
  }));
  $("set-done").onclick = () => { importArmed = false; padCapture = ""; settingsBack(); };
}
const PAD_MAKE = { xbox: "Xbox, Deck", playstation: "PlayStation", nintendo: "Nintendo" };
let padCapture: PadAct | "" = ""; // the action whose new button is being waited for
/** One action: its name, its key, its buttons on the pad. */
function bindRow(label: string, key: string, id: string) {
  const a = PAD_ACTIONS.find((q) => q.key === id || q.id === id), set = padSet();
  return `<div class="bind"><span>${label}</span>${key}${a ? `<button class="btn" data-padbind="${a.id}" aria-label="${label}, on the pad: ${padFor(a.id).map((n) => buttonName(n)).join(", ")}">${padCapture === a.id ? "Press…" : padFor(a.id).map((n) => padImg(set, n)).join("")}</button>` : `<button class="btn" disabled>${padImg(set, id === "start" ? START : "stick")}</button>`}</div>`;
}
/** The next button of the pad belongs to that action; Start, or any key, leaves it as it was. */
function padCaptured(n: number) { const id = padCapture as PadAct; if (n >= 0 && !bindPad(id, n)) return; padCapture = ""; if (overlayMode !== "settings") return; openSettings(settingsBack); document.querySelector<HTMLElement>(`[data-padbind="${id}"]`)?.focus(); }

/** What there is to know, one picture and one line each: the night first, then the two gates, the bell and the town. */
function openHelp() {
  const foe = (k: EnemyKind) => `<img src="${foeImg(k).lit}" alt=""/>`, ic = (...n: number[]) => n.map((q) => `<img src="${icon(q)}" alt=""/>`).join(""), [fa, fb] = SKILLS.burningman.fusion!;
  const use = TOUCH ? "the use button" : `<kbd data-btn='X'>${keyOf("use")}</kbd>`;
  const row = (c: string, title: string, pics: string, text: string) => `<article class="frame" style="--c:${c}"><div class="pic">${pics}</div><div><h3>${title}</h3><p>${text}</p></div></article>`;
  overlay(`<div class="howto"><div class="eyebrow">HOW THE NIGHT WORKS</div><h2>Stay sharp.</h2><div class="howto-list">
      ${row("#8af4ff", "Move &amp; dash", sign("dash"), `${TOUCH ? "The stick moves you, the dash button takes you through danger." : `<kbd>${moveKeys()}</kbd> or arrows to move, <kbd data-btn='A'>${keyOf("dash")}</kbd> to dash through danger.`} Skills fire on their own. ${TOUCH ? "The button with the picture" : `<kbd data-btn='LB'>${keyOf("use") === "unbound" ? keyOf("ability") : keyOf("use")}</kbd>`} is your ability, from level 3.`)}
      ${row("#ff8a3a", "Elements", (["fire", "frost", "volt", "toxic"] as const).map((e) => `<img src="${elementIcon(e)}" alt=""/>`).join(""), "Every wave rolls shield elements. Shielded enemies barely notice other elements; the matching one shatters them.")}
      ${row("#ffd25c", "Build", ic(SKILLS.snapshot.icon), "Up to 6 skills and 6 passives. Skills max at level 5; level 6 is an evolution. Only two evolutions per run.")}
      ${row("#ff4fd8", "Fusion", ic(SKILLS[fa].icon, SKILLS[fb].icon), "A pink thread ties two skills that belong together. Both at level 5, they can become one, and a slot is free again.")}
      ${row("#c8c0ff", "The map", sign("key"), `Another city every night. ${TOUCH ? "Touch the small map" : `<kbd data-btn='V'>${keyOf("map")}</kbd>`} to see all of it. Tonight's work pays until morning. Lookout towers drop keys for Lucky Cat shrines, hideout stashes hold chests, and a pirate radio makes every enemy tougher until you smash its mast.`)}
      ${row("#ff5a4a", "Tollkeepers", foe("ratking"), "A boss every five waves or so, ten of them up to wave 50, in another order every night. The Landlord is always the last. At half health they get angry and change their moves. Red circles and lines are attacks. Move.")}
      ${row("#7fd98a", "Extraction van", `<img src="${vanSprite(0).img.toDataURL()}" alt=""/>`, "After every Tollkeeper a van pulls up for 45 seconds. Stand in its green zone for 3 seconds to bank your loot. Die before that and the run bag is gone.")}
      ${row("#ffc83a", "Golden Rat", foe("goldrat"), "Sometimes a Golden Rat runs through the city. Catch it before it escapes for a jackpot chest.")}
      ${row("#8af4ff", "The Depths", sign("swirl"), "The left gate, open once you lasted to wave 10 up top. Room by room, floor by floor. What lies in the side rooms changes the whole dive.")}
      ${row("#ffcf6a", "The Tower", sign("gong"), "The right gate, open once a Tollkeeper has fallen. Every room lasts thirteen seconds. Then time runs back, and who you just were fights beside you.")}
      ${row("#ffe08a", "The Bell", `<img src="${medalUrl(1, "home")}" alt=""/>`, "Thirteen strokes are missing, spread over all three worlds. Every one you bring home opens something for good.")}
      ${row("#8fd8a8", "Lowbell", `<img src="${fishPortrait(FISH[0].id).toDataURL()}" alt=""/>`, `Your town: ${use} to talk, sit, shop and open doors. Ride the board, help the neighbours, fish at Rope's End down by the beach.`)}
    </div><div class="modal-actions"><button class="btn primary" id="close">Got it</button></div></div>`, "help");
  $("close").onclick = closeOverlay;
}

$("start").onclick = () => startRun();
$("start-m").onclick = () => startRun();
// One start button at a time: the bar only comes up once the big button has scrolled away.
new IntersectionObserver(([e]) => $("start-m").classList.toggle("near", e.isIntersecting)).observe($("start"));
$("open-stash").onclick = () => openStash();
$("open-char").onclick = () => openCharacter(false);
$("back-hub").onclick = () => enterHub();
$("hub-portal").onclick = () => { place = "city"; enterPrep(); }; // "Up top" means the city, whatever gate was opened last
$("hub-locker").onclick = () => openStash();
const nearlyFull = () => profile.stash.length >= STASH_WARN;
function renderLockerBadge() {
  const b = $("hub-locker"); b.querySelector("em")?.remove(); if (profile.unseen || nearlyFull()) b.insertAdjacentHTML("beforeend", `<em>${nearlyFull() ? `${profile.stash.length}/${STASH_MAX}` : `${profile.unseen} new`}</em>`);
  b.classList.toggle("full", nearlyFull()); b.title = nearlyFull() ? "Nearly full. Salvage what you never wear, or the weakest things are given away." : "";
}
$("hub-mirror").onclick = () => openCharacter(false);
$("hub-codex").onclick = () => openCodex();
$("hub-passport").onclick = () => openPassport();
$("hub-settings").onclick = () => openSettings();
$("hub-trophies").onclick = () => openTrophies();
$("hub-orders").onclick = () => openOrders();
$("hub-board").onclick = toggleBoard;
$("hub-pop").onpointerdown = (e) => { e.preventDefault(); popHeld = true; input.pressed.add(" "); };
for (const ev of ["pointerup", "pointercancel", "pointerleave"]) $("hub-pop").addEventListener(ev, () => { popHeld = false; });
$("hub-pop").oncontextmenu = (e) => e.preventDefault();
$("open-settings").onclick = () => openSettings();
$("open-help").onclick = openHelp;
$("btn-pause").onclick = () => (run?.phase === "paused" ? resume() : openPause());
$("btn-dash").onclick = () => input.pressed.add(" ");
$("btn-ult").onclick = () => { run?.triggerUltimate(); };
$("btn-abil").onclick = () => { if (run?.phase === "play") useAbility(); };

// Touch sticks: one in the run HUD, one in the Undercity (phones had no way to walk there).
function bindStick(stick: HTMLElement, knob: HTMLElement) {
  let pointer: number | null = null;
  const move = (e: PointerEvent) => {
    const r = stick.getBoundingClientRect(), x = e.clientX - r.x - r.width / 2, y = e.clientY - r.y - r.height / 2, d = Math.max(r.width * 0.32, Math.hypot(x, y));
    input.stick.x = x / d; input.stick.y = y / d;
    knob.style.transform = `translate(${(x / d) * 30}px,${(y / d) * 30}px)`;
  };
  const release = () => { pointer = null; input.stick.x = input.stick.y = 0; knob.style.transform = ""; };
  stick.onpointerdown = (e) => { pointer = e.pointerId; stick.setPointerCapture(pointer); move(e); };
  stick.onpointermove = (e) => { if (e.pointerId === pointer) move(e); };
  stick.onpointerup = release;
  stick.onpointercancel = release;
}
bindStick($("stick"), $("knob"));
bindStick($("hub-stick"), $("hub-knob"));
// Tapping the station prompt does what E does.
$("btn-bell").onclick = () => { if (run?.phase === "play") openShrine(); };
$("interact").onclick = () => { if (run?.phase === "play") openShrine(); };
$("hub-prompt").onclick = useNear;
// A paw drop in the picture can be tapped: near ones are used, far ones walked to.
$("world").addEventListener("click", (e) => {
  if (scene !== "hub" || overlayMode || !hub || hub.fishing.busy) return; const k = renderer.display.width / innerWidth / renderer.scale, u = hub.spotter.tap(renderer, e.clientX * k, e.clientY * k); // the picture counts in device pixels, the finger does not
  if (u === "here") useNear(); else if (u) hub.travelTo(u.x, u.y + 8);
});

/** Escape and B: one step back, from everywhere. Only cards that must be chosen stay. */
function goBack() {
  if (overlayMode === "pause" || overlayMode === "nightmap") resume();
  else if (overlayMode === "settings") { importArmed = false; settingsBack(); }
  else if (overlayMode === "shrine") leaveShrine();
  else if (overlayMode === "restore") stopRestore();
  else if (overlayMode === "end") { if (performance.now() > guardUntil) leaveRun(); }
  else if (overlayMode === "creator") { if (activeCharacter(profile)) closeOverlay(); }
  else if (overlayMode === "talk") talkView.back();
  else if (["stash", "help", "journal"].includes(overlayMode)) closeOverlay();
  else if (overlayMode) return;
  else if (run) { if (run.phase === "play") openPause(); else if (run.phase === "paused") { run.phase = "play"; openPause(); } }
  else if (scene === "prep") enterHub();
}
addEventListener("keydown", (e) => {
  if (halted || keyCapture) return;
  const field = (e.target as HTMLElement)?.closest?.<HTMLInputElement>("input,textarea");
  if (field) { if (e.key !== "Escape") return; if (field.type !== "range") { field.blur(); return; } }
  const k = gameKey(e);
  if (k === "enter" && scene === "hub" && !overlayMode && net?.state === "online") { e.preventDefault(); openChat(); return; }
  // The space bar is held back for the dash (core/input), so on the title it presses the button by hand.
  if (overlayMode === "title") { const b = document.activeElement?.closest<HTMLElement>("button"); if (!e.repeat && (k === " " || (k === "enter" && !b))) b ? b.click() : wake(); return; }
  if (overlayMode === "arcana") { if (["1", "2", "3"].includes(k)) pickArcana(Number(k) - 1); if (k === "r" && run?.rerollArcana()) openArcana(); return; }
  if (overlayMode === "levelup") { if (["1", "2", "3", "4"].includes(k)) pick(Number(k) - 1); if (k === "r" && run?.reroll()) openLevelUp(); return; }
  if (overlayMode === "shrine" && ["1", "2", "3"].includes(k)) { chooseBlessing(Number(k) - 1); return; }
  if (overlayMode === "dawn") { if (["1", "2"].includes(k) && !e.repeat && performance.now() > guardUntil) document.getElementById(k === "1" ? "dawn-home" : "dawn-stay")?.click(); return; } // no book and no map over the sunrise
  if (overlayMode === "map") { e.preventDefault(); if (["escape", "m", "b"].includes(k)) { if (!e.repeat) closeOverlay(); } else worldMap?.key(k); return; }
  if (overlayMode === "talk") { e.preventDefault(); if (!e.repeat) talkView.key(k); return; }
  if (overlayMode === "journal") { if (k === "j" && !e.repeat) closeOverlay(); if (["arrowleft", "arrowright", "a", "d"].includes(k)) turnJournal(bookHost, k === "a" || k === "arrowleft" ? -1 : 1); }
  else if (k === "j" && !e.repeat) openBook();
  if (k === "m" && !e.repeat) { if (overlayMode === "nightmap") resume(); else if (run) openNightMap(); else openMap(); }
  if (k === "escape" && !e.repeat) goBack();
  if (k === "e" && !e.repeat && run?.phase === "play" && !openShrine()) useAbility();
  if (k === "f" && !e.repeat && run?.phase === "play") useAbility();
  if (k === "q" && run?.phase === "play") run.triggerUltimate();
  if (k === "b" && !e.repeat) toggleBoard();
  if (k === "e" && !e.repeat) useNear();
});
addEventListener("keyup", (e) => worldMap?.keyUp(gameKey(e)));
// The bar of a keeper hangs right under the panel of the wave, however many lines that has tonight (style.css, --wave).
new ResizeObserver(() => { const h = document.querySelector<HTMLElement>(".hud-wave")!.offsetHeight; if (h) document.documentElement.style.setProperty("--wave", `${h}px`); }).observe(document.querySelector(".hud-wave")!);
addEventListener("blur", () => { if (run?.phase === "play") openPause(); });
// In full screen the browser takes Escape for itself: ask for it, so that it pauses and only holding it leaves full screen.
// Where that is not granted, leaving full screen pauses.
function holdEscape() { const kb = (navigator as Navigator & { keyboard?: { lock?: (k: string[]) => Promise<void> } }).keyboard; if (document.fullscreenElement) kb?.lock?.(["Escape"]).catch(() => {}); }
document.addEventListener("fullscreenchange", () => { if (!document.fullscreenElement && run?.phase === "play" && !overlayMode) openPause(); });
// Menus answer: a soft tick on what you point at, a click on what you press.
const BTN = "button:not(:disabled), a[href], select, input[type=range]";
document.addEventListener("pointerover", (e) => { const b = (e.target as Element).closest?.(BTN); if (b && !b.contains(e.relatedTarget as Node | null)) sound.play("tick"); });
document.addEventListener("focusin", () => { if (input.pad.active) sound.play("tick"); });
document.addEventListener("click", (e) => { if ((e.target as Element).closest?.(BTN)) sound.play("click"); }, true);
addEventListener("pagehide", () => { saveSuspend(); playClock.flush(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) { saveSuspend(); playClock.flush(); } if (!kept.closed) sound.rest(document.hidden && !settings.farSound); });
// A pad that drops out mid-run (battery, cable) pauses the game, as consoles do.
addEventListener("gamepaddisconnected", () => { if (run?.phase === "play") { openPause(); toast("CONTROLLER DISCONNECTED", true); } });

// Dev check: replays the current run from its recorded inputs and compares the outcome.
function replayCheck() {
  if (!run) return null;
  const live = run.result("in_progress");
  let shrineChoices: Blessing[] = [];
  const rep = Run.replay(run.classId, run.startGear, run.seed, run.heat, live.log, {
    openShrine: (r) => { shrineChoices = rollBlessings(r); },
    pickShrine: (r, i) => { const o = nearShrine(r); if (o && shrineChoices[i]) useShrine(r, o, shrineChoices[i], i); },
  }, run.locked, run.orders, run.stage, run.talents, run.pals.start).result("in_progress");
  const keys = ["wave", "kills", "score", "level", "ticks"] as const;
  return { live: Object.fromEntries(keys.map((k) => [k, live[k]])), replay: Object.fromEntries(keys.map((k) => [k, rep[k]])), match: keys.every((k) => live[k] === rep[k]) && Math.abs(live.time - rep.time) < 1e-6 };
}

// ---------------------------------------------------------------- shared Undercity (server/undercity.mjs)
// The town server's address comes from the build (VITE_UNDERCITY_URL). Dev builds use a local server and accept
// ?undercity=ws://... for tests. Without an address the town stays local, as before.
const TOWN_URL = (import.meta.env.VITE_UNDERCITY_URL as string | undefined) ?? (import.meta.env.DEV ? new URLSearchParams(location.search).get("undercity") ?? "ws://127.0.0.1:3141" : "");
let net: Presence | null = null;
const KNOWN_EMOTES = ["wave", "heart", "laugh", "dance", "gg", "angry"];
function joinTown() {
  if (!hub || !TOWN_URL) return;
  if (!net) {
    const h = hub;
    net = new Presence(TOWN_URL, () => ({ name: activeCharacter(profile)?.name ?? "Waker", look: h.look, x: h.x, y: h.y }));
    net.onOwnChat = (text) => { if (hub) hub.mySay = { text, life: 6 }; };
    net.onOwnEmote = (e) => { if (hub) hub.myEmote = { e, life: 2.5 }; };
    hub.net = net;
  }
  net.connect();
}
let netShown = "";
function renderNet() {
  if (!net) return;
  const text = net.state === "online" ? `ONLINE · TOWN ${net.inst} · ${net.count} HERE` : net.state === "connecting" ? "CONNECTING..." : net.state === "offline" ? "NO CONNECTION · ALONE IN TOWN" : "THE THIRTEENTH HOUR";
  const key = text + net.emotes.join();
  if (key === netShown) return;
  netShown = key;
  $("hub-net").textContent = text;
  $("hub-social").classList.toggle("hidden", net.state !== "online");
  // Only emotes this build knows how to draw get a button.
  $("hub-emotes").innerHTML = net.emotes.filter((e) => KNOWN_EMOTES.includes(e)).map((e) => `<button class="emote" data-e="${e}" title="${e}"><img src="${emoteIcon(e)}" alt="${e}"/></button>`).join("");
  document.querySelectorAll<HTMLButtonElement>("#hub-emotes .emote").forEach((b) => { b.onclick = () => net?.emote(b.dataset.e ?? ""); });
}
function openChat() {
  const f = $("hub-chat"), inp = $("hub-chat-in") as HTMLInputElement;
  f.classList.remove("hidden");
  inp.value = "";
  inp.focus();
}
function closeChat() { $("hub-chat").classList.add("hidden"); ($("hub-chat-in") as HTMLInputElement).blur(); }
$("hub-chat").addEventListener("submit", (e) => { e.preventDefault(); const t = ($("hub-chat-in") as HTMLInputElement).value.trim(); if (t) net?.chat(t); closeChat(); });
$("hub-chat-in").addEventListener("keydown", (e) => { if ((e as KeyboardEvent).key === "Escape") closeChat(); });
$("hub-chat-in").addEventListener("blur", () => setTimeout(closeChat, 0));
$("hub-chat-btn").onclick = () => { if (input.pad.active) openLetters($("hub-chat-in") as HTMLInputElement, () => ($("hub-chat") as HTMLFormElement).requestSubmit()); else openChat(); };

// ---------------------------------------------------------------- loop
const STEP = 1 / 60;
let last = performance.now(), acc = 0, dashQueued = false;
// Auto quality: sustained slow frames quickly trim effects/lights; restore only after stable 60-ish fps.
// The 60 Hz simulation remains unchanged; 60 fps is a target, not a guarantee on every device.
// ---------------------------------------------------------------- gamepad
// Menus: the stick or d-pad moves between buttons, A presses, B goes back, Y rerolls. In a run: A or a bumper
// dashes, X uses a shrine, Y fires the ultimate, Menu pauses. In town: A or X talks or uses, View reaches the
// town's own buttons. The keys it stands in for run through the same keyboard handler.
function padStep(dt: number) {
  const p = input.pad;
  p.poll(dt);
  document.body.classList.toggle("pad", p.active);
  if (lettersOpen()) { lettersStep(p); return; }
  if (padCapture) { const n = [...p.pressed][0]; p.pressed.clear(); p.nav = ""; p.vec.x = p.vec.y = 0; if (n !== undefined) padCaptured(n === START ? -1 : n); return; }
  if (overlayMode === "map" && worldMap) { // the stick is a hand on the map
    worldMap.stick(p.vec.x, p.vec.y, dt); if (hit(p, "pick")) worldMap.key("enter"); if (hit(p, "next")) worldMap.padZoom(1); if (hit(p, "prev")) worldMap.padZoom(-1);
    if (hit(p, "back") || hit(p, "map") || p.take(START)) closeOverlay(); p.vec.x = p.vec.y = 0; return;
  }
  if (p.scroll) { const page = isUp("overlay") ? $("overlay") : scene === "prep" || scene === "intro" ? $("lobby") : null; if (page) scrollPage(page, p.scroll * dt * 1100); }
  if (!p.pressed.size && !p.nav) return;
  if (p.pressed.size && sound.enabled && !sound.line) sound.unlock(); // whoever has only a pad never clicks and never types
  const key = (k: string) => dispatchEvent(new KeyboardEvent("keydown", { key: k }));
  const ovl = !$("overlay").classList.contains("hidden");
  const playing = !!run && run.phase === "play" && !overlayMode && scene === "run";
  const walking = scene === "hub" && !overlayMode && $("hub-chat").classList.contains("hidden");
  const cur = document.activeElement as HTMLElement | null;
  const menu = ovl || scene === "intro" || scene === "prep" || (!playing && !walking) || (walking && !!cur && cur !== document.body && focusables().includes(cur));
  if (menu) {
    p.vec.x = p.vec.y = 0; // the stick picks buttons now, it does not walk
    const list = focusables(ovl ? $("overlay") : document);
    const slider = cur instanceof HTMLInputElement && cur.type === "range" ? cur : null;
    if (slider && (p.nav === "left" || p.nav === "right")) { slider.value = String(+slider.value + (p.nav === "right" ? 1 : -1) * (+slider.step || 0.05)); slider.dispatchEvent(new Event("input")); slider.dispatchEvent(new Event("change")); }
    else if (p.nav) stepFocus(list, p.nav);
    if (ovl && performance.now() < guardUntil) hit(p, "pick");
    if (hit(p, "pick")) { if (cur instanceof HTMLInputElement && "letters" in cur.dataset) openLetters(cur); else if (cur && list.includes(cur)) { cur.click(); if (ovl && "pad" in cur.dataset) tellMissing(cur); } else refocus(list); }
    if (hit(p, "back")) { if (walking) cur?.blur(); else key("escape"); }
    if (p.take(START)) key("escape");
    if (hit(p, "reroll")) key("r");
    if (overlayMode === "nightmap" && hit(p, "map")) { resume(); return; }
    if (overlayMode === "journal") { if (hit(p, "next")) turnJournal(bookHost, 1); if (hit(p, "prev")) turnJournal(bookHost, -1); }
    return;
  }
  if (playing) {
    if (hit(p, "dash")) input.pressed.add(" ");
    if (hit(p, "use")) key("e");
    if (hit(p, "ult")) key("q");
    if (hit(p, "ability")) key("f");
    if (hit(p, "map")) { key("m"); return; }
    if (p.take(START) || hit(p, "pause")) key("escape");
    return;
  }
  if (walking) {
    if (hit(p, "board")) key("b");
    if (hub?.skate.on && hit(p, "pick")) input.pressed.add(" "); // on the board A jumps, X still uses things
    if (hit(p, "pick") || hit(p, "use")) key("e");
    if (hit(p, "map")) { openMap(); return; }
    if (hit(p, "journal")) { openBook(); return; }
    if (p.take(START)) { const l = focusables(); if (l[0]) focusEl(l[0]); }
  }
}

let deckT = 0; // when the save was last searched for newly earned decks
const tempo = new Pace(), between = new Between();
/** Measured in the town and in the night alike, and kept on the way from one to the other: the work behind a picture, never
 *  how far apart they come (core/pace). First fewer effects, then, if that is not enough, the simple light for this session.
 *  Back up only in a quiet moment, and later each time it did not last. */
function pace(dt: number) {
  const late = renderer.late();
  if (!warm.done) return; // the frames of the warm-up say nothing about this machine
  if (tempo.judge(dt, !run || (!(run.boss && !run.boss.dead) && run.enemies.length < 60), settings.fps, late) && easeLight()) toast("SIMPLE LIGHT FOR NOW · THIS KEEPS IT SMOOTH · SETTINGS > LIGHT");
  if (view) view.lowFx = tempo.low; if (hub) hub.lowFx = tempo.low;
}
// The first picture of a new place waits until its ground is painted (Renderer.waiting). Nothing moves meanwhile: no step
// of the run, no input is used up, and the curtain in front of it stays closed. Whoever starts a night before the warm-up
// (gfx/warm) is through waits a moment longer, but never long.
let heldFor: Run | null = null, heldUntil = 0;
function groundwork() {
  if (run && view) renderer.follow(run.px, run.py - 12); else if (hub && (scene === "hub" || scene === "prep")) { hub.skate.aim(renderer); hub.spotter.aim(renderer); } else if (showcase) renderer.follow(showcase.run.px, showcase.run.py - 12); else return false;
  if (run && run !== heldFor) { heldFor = run; heldUntil = performance.now() + 1500; }
  if (!renderer.waiting() && !(run && run.time === 0 && !warm.done && performance.now() < heldUntil)) return false;
  for (const a of $("world").getAnimations()) a.currentTime = 0;
  return true;
}
function frame(now: number) {
  requestAnimationFrame(frame); // first, so that nothing below can stop the pictures
  if (!tempo.due(now, settings.fps)) return;
  tempo.begin();
  if (halted) { last = now; safely(() => padStep(0)); input.endFrame(); return; }
  const good = Math.max(0, Math.min(100, now - last)) * 0.006; // forgotten by the clock, not by the picture: on a fast screen a fault that kept coming back was forgiven in between
  try { picture(now); faultN = Math.max(0, faultN - good); } catch (e) { stumble(e); }
  tempo.end();
}
function picture(now: number) {
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); // the time of a picture may lie a little before the click that set `last`
  last = now;
  if (groundwork()) { if (run && (!run.tower || roomAhead(run.tower, 8))) bossAhead(run, 8); warm.step(); return; }
  warm.step(!overlayMode);
  padStep(dt);
  if (overlayMode === "opening" || (title && overlayMode === "title" && title.warm() > 40)) { feedStep(); return; } // the town has been drawn once, now it waits behind the picture
  if (run ? run.phase !== "paused" : scene === "hub" && !titled) playClock.tick(dt);
  if (run && view) {
    // A choice without cards on the table would stand still for good: deal them again.
    if (!overlayMode) { if (run.phase === "levelup") openLevelUp(); else if (run.phase === "arcana") openArcana(); else if (run.dawn === "open" && ["play", "paused"].includes(run.phase)) openDawn(run); }
    coachStep(run, dt); radioStep(run, airHost);
    if (run.phase === "play" && run.time - lastSuspend > 30) saveSuspend();
    pace(dt);
    const particleCap = tempo.low ? 700 : 1300;
    if (run.particleCap !== particleCap) run.setParticleCap(particleCap);
    acc += dt;
    // On screens above 60 Hz many frames run no simulation step; a dash press is held until the next step
    // instead of being cleared with the frame. Shift dashes too (some keyboards drop Space with two arrows held).
    if (input.take(" ") || input.take("shift")) dashQueued = true;
    while (acc >= STEP) {
      const m = input.move();
      acc -= STEP; stepping = true; between.mark(run); const wx = run.px, wy = run.py;
      run.step(STEP, m.x, m.y, dashQueued);
      bump.feel(run.col, run.px, run.py, m.x, m.y, Math.hypot(run.px - wx, run.py - wy), run.stats.speed * STEP, STEP);
      stepping = dashQueued = false;
    }
    if (isOver(run) && booked?.run !== run) bookRun(run);
    if (run.phase === "dead") run.afterlife(dt); else if (run.phase === "extracted") { run.afterlife(dt * 3); chase(run, dt); } // booked above
    renderer.setNight(true); renderer.setWide(!!run.arena);
    between.show(run, acc / STEP, () => view!.draw(dt));
    updateHud(now);
    if (overlayMode === "nightmap") nightMap.draw(run, dt); else if (run.phase === "play" && run.time > 3) nightMap.warm(run, 1);
    rehearse(run, run.phase === "levelup" || run.phase === "arcana", renderer.w, renderer.h);
    // For what comes later there is only what this picture has left over; every third one goes to the poses of the attacks.
    const room = run.phase === "dead" ? 0 : tempo.room(2, settings.fps);
    if (room > 0 && !(++aheadN % 3 === 0 && view!.poses?.aimAhead()) && faceAhead(run, room)) { if (!run.tower || roomAhead(run.tower, room)) { bossAhead(run, room); if (!ahead?.it) sweepsAhead(room); } }
    sound.bossMode = !!run.boss && run.phase !== "dead";
    if (run.boss) sound.bossTheme = run.boss.kind;
    // The song steps back while the fight stands still, and thins out when health runs low.
    const ph = run.phase;
    sound.mood = ph === "paused" || ph === "levelup" || ph === "arcana" ? 0.22 : ph === "dead" ? 0 : run.hp < run.stats.maxHp * 0.25 ? 0.4 : run.dive && run.dive.state !== "fight" ? 0.5 : run.tower ? (run.tower.state === "rewind" ? 0.12 : run.tower.state === "clear" || run.tower.state === "landing" ? 0.5 : 1) : 1;
    sound.ambience(run.stage, run.sky);
    sound.tickMusic();
  } else if (hub && (scene === "hub" || scene === "prep")) {
    renderer.setNight(false);
    if (scene === "hub") pace(dt);
    sound.ambience("town", "rain"); sound.stopMusic(); // the run's song ends when you leave the night
    if ((hub.quiet = scene === "hub" && overlayMode === "talk")) hub.step(dt, 0, 0); // whoever is talked to breathes, and the rain falls on
    if (scene === "hub" && !overlayMode) {
      const m = input.move(), sk = hub.skate; if (input.take(" ")) sk.pop(); sk.held = popHeld || input.down(" ") || (input.pad.active && holds(input.pad, "pick"));
      hub.step(dt, m.x, m.y);
      if (now - deckT > 3000) { deckT = now; newDecks(); }
    }
    rideUi();
    if (overlayMode === "map") worldMap!.draw(dt); // it covers the whole picture
    else { hub.draw(renderer, dt); worldMap?.warm(2.5); drawHubMap(now); }
    renderNet();
    hubPrompt(now);
    if (scene === "hub") noteTick(now, !overlayMode && hub.arrival <= 0 && $("hub-read").classList.contains("hidden"), bookHost);
    if (scene === "prep") drawStage(dt);
  } else if (showcase) {
    showcase.t += dt;
    const sr = showcase.run;
    sr.px = sr.map.spawn.x + Math.sin(showcase.t * 0.05) * 600;
    sr.py = sr.map.spawn.y + Math.cos(showcase.t * 0.04) * 300;
    sr.animT += dt;
    showcase.view.draw(dt);
    drawStage(dt);
  }
  noteStep(); feedStep();
  input.endFrame();
}

// The programs of the graphics card, made while there is nothing to see yet (gfx/warm): every kind of drawing once, then
// the HUD and the large cards as they will come, at an opacity that reaches no screen.
let streetReady = false;
function warmScenes(): WarmScene[] | null {
  if (!streetReady || !cardArtReady()) return null;
  const copy = (id: string, cls: string, style = "", fill: Record<string, string> = {}) => { const el = $(id).cloneNode(true) as HTMLElement; el.className = cls; el.style.cssText += style; for (const k in fill) { const q = el.querySelector(k); if (q) q.innerHTML = fill[k]; } return el; };
  const hud = copy("hud", "", "", { "#toasts": `<div class="toast big">SURVIVE THE NIGHT</div><div class="toast">${sign("key")} KEY</div>`, "#boss-name": "BIG CHEESE", "#coach": "<b>TIP</b> Go on", "#combo-n": "24",
    "#loot": `<div class="loot-card frame" style="--rarity:#b47cf0"><img src="${slotIcon("hat", "#b47cf0")}" alt=""/><div><b>Hat</b>EPIC · LV 3</div></div>`, "#intel": `<div class="intel-card frame"><img src="${icon(20)}" alt=""/><div><small>NEW TONIGHT</small><b>Rat</b><span>Bites</span></div></div>`,
    "#skills": `<div class="slot evo" style="--el:#ff8a3a"><img src="${icon(20)}" alt=""/><span class="pips"><i class="on"></i><i></i></span></div><div class="slot ready" style="--el:#5af0ff"><img src="${icon(7)}" alt=""/></div><div class="slot arcana" style="--accent:#ff4fd8"><img src="${icon(23)}" alt=""/><b>IV</b></div>` });
  for (const id of ["boss-cut", "ult-cut", "boss-card", "versus", "place"]) hud.querySelector(`#${id}`)!.remove();
  for (const e of hud.querySelectorAll(".hidden")) e.classList.remove("hidden");
  const art = portrait(classId), lit = "--ult:#ffd25c;", lair = `--scene:url("${asset("brand/scene/ratking.webp")}");`, words = { "#boss-cut-wave": "BOSS · WAVE 5", "#boss-cut-name": `<span style="--i:0">BIG</span> <span style="--i:1">CHEESE</span>`, "#boss-cut-title": "THE RAT KING" };
  const cut = (cls: string) => { const el = copy("boss-cut", cls, lit + lair, words), c = el.querySelector("canvas")!; c.width = 128; c.height = 118; c.style.cssText = "width:512px;height:472px"; return el.outerHTML; };
  const band = (cls: string) => { const el = copy("ult-cut", cls, lit, { "#ult-who": "CAT · ULTIMATE", "#ult-name": "NINE LIVES" }); el.querySelector("img")!.src = art; return el.outerHTML; };
  const card = epicCardHtml(arcanaCard(Object.values(ARCANA)[0], 0));
  return [
    { html: hud.outerHTML, at: [0.5, 1] },
    { html: cut("bcut play"), at: [0.03, 0.12, 0.175, 0.185, 0.21, 0.26, 0.5, 0.95] },
    { html: copy("boss-card", "boss-card play", "", { "#boss-card-name": "NO WAY OUT", "#boss-card-title": "THE FIRE CLOSES IN" }).outerHTML, at: [0.1, 0.5, 0.95] },
    { html: band("ult-cut play"), at: [0.05, 0.2, 0.5, 0.9] },
    { html: `<div class="overlay"><div class="levelup"><div class="eyebrow">LEVEL 2</div><h2 class="lvtitle">LEVEL UP</h2><div class="cards">${card}${card.replace("r-epic", "r-legendary")}${card.replace("r-epic", "r-rare")}</div><button class="btn teal">Reroll</button></div></div>`, at: [0.04, 0.12, 0.25, 0.45, 0.7, 1] },
    { html: cut("bcut play p2"), at: [0.1, 0.185, 0.3, 0.6] },
    { html: band("ult-cut evo play"), at: [0.1, 0.3, 0.6] },
    { html: copy("place", "place play", "--c:#8af4ff", { small: "THE DEPTHS · FLOOR 1", b: "The Drain", em: "Built to hold the rain." }).outerHTML + `<div class="versus play" style="--a:#ff8a3a;--b:#5af0ff"><div class="half a"><img src="${art}" alt=""/><b>Cat</b></div><div class="half b"><img src="${art}" alt=""/><b>Dog</b></div><strong>VS</strong></div>`, at: [0.1, 0.4, 0.8] },
  ];
}
const warm = new Warm(warmScenes);

async function boot() {
  applyUi(); addEventListener("resize", applyUi); renderer.onSize = () => wings(renderer.side, innerHeight, renderer.scale / Math.min(2, devicePixelRatio || 1), $("world")); input.pad.onPad = padSeen; pickSet(); onPadChange(() => dressPad(padSet()));
  watchTabs();
  let early = true; const first = () => { if (!early) return; warm.step(); requestAnimationFrame(first); }; first();
  try { await document.fonts.ready; } catch { /* fonts are optional */ }
  await loadStreet(); streetReady = true; early = false;
  profile = loadProfile(); playClock.load(); saveNote(); // another tab may just have put its night away
  renderPicks();
  renderClass();
  renderDaily();
  enterHub();
  requestAnimationFrame(frame);
  document.getElementById("curtain")?.remove();
  // Tests and bots walk straight into the town; `?title` shows them the picture as well.
  let door = ""; try { door = sessionStorage.getItem(DOOR) ?? ""; sessionStorage.removeItem(DOOR); } catch { /* no such thing here */ }
  if (door === "woken") { if (sound.enabled) sound.unlock(); welcome(); } // the click on "Wake up" came before the page was loaded anew
  else if (door === "title" || !(import.meta.env.DEV || import.meta.env.MODE === "bench") || new URLSearchParams(location.search).has("title")) openTitle();
  else if (!activeCharacter(profile)) openCharacter(true);
  else offerResume();
  // Debug hook for tests and bots: dev server and the separate "bench" build only, never the playtest.
  if (import.meta.env.DEV || import.meta.env.MODE === "bench") (window as unknown as { __night: unknown }).__night = { get run() { return run; }, get view() { return view; }, get hub() { return hub; }, startRun, dive: () => { place = "depths"; startRun(); }, climb: () => { place = "tower"; startRun(); }, ENEMIES, input, replayCheck, openStash, openShop, openContracts, openWorkshop, openHelp, openCharacter, openBoards, playOpening, get opening() { return opening; }, get worldMap() { return worldMap; }, warm, tempo, between, get ahead() { return ahead; } };
}
boot().catch((e) => { document.getElementById("curtain")?.remove(); reportError(e); trip(); requestAnimationFrame(frame); });
