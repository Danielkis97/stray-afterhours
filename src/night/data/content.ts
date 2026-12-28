import type { Species } from "../../model";
import { STRAY_DEFS, type StraySkillId } from "../strays";

export type Element = "fire" | "frost" | "volt" | "toxic" | "cash";
// Owner 29.10.: a fifth element, CASH (gold): money guns, gold chains, piggy banks. Cash kills sometimes shake loose a cap.
export const ELEMENTS: Element[] = ["fire", "frost", "volt", "toxic", "cash"];
export const ELEMENT_COLOR: Record<Element | "none", string> = { fire: "#ff7a3a", frost: "#7ad8ff", volt: "#c39bff", toxic: "#8cf05a", cash: "#ffd23a", none: "#f2e6c8" };
export const ELEMENT_NAME: Record<Element, string> = { fire: "FIRE", frost: "FROST", volt: "VOLT", toxic: "TOXIC", cash: "CASH" };

// ---------------------------------------------------------------- skills
export type SkillId =
  | "snapshot" | "molotov" | "fireworks" | "hottrail" | "shards" | "coldshoulder" | "snowglobe"
  | "livewire" | "neonbeam" | "drones" | "spraycan" | "sewerbomb" | "frisbee"
  | "katana" | "hellfire" | "bassdrop" | "duckarmy" | "seedgun"
  | "burningman" | "thunderdome" | "blizzard" | "biohazard"
  | "singularity" | "abduction" | "fists" | "horncharge" | "lantern" | "gravehands" | "breath" | "wingbeat" | "knives" | "smokebomb" | "fetch" | "bark" | "fanhammer" | "iaido" | "cementshoes" | "hellmouth" | "feedback" | "pielauncher"
  | "coinflip" | "bounty" | "quickdraw" | "sakura" | "windstep" | "crescent"
  | "tommygun" | "theoffer" | "icerink" | "brimstone" | "pitchfork" | "ringoffire" | "stagedive" | "encore" | "moshpit"
  | "balloons" | "honk" | "lasernose" | "orbital" | "warp" | "comet" | "groundpound" | "uppercut" | "warcry"
  | "bonespears" | "plague" | "corpseblast" | "fireball" | "tailswipe" | "roar" | "garrote" | "shuriken" | "mirror"
  | "bonetoss" | "zoomies" | "packhowl"
  | "laserpointer" | "hairball" | "tabletop" | "salmonslap" | "honeypot" | "hibernate" | "carrotcannon" | "duckmines" | "bubblebath"
  | "smokerings" | "fineprint" | "hairspray"
  | "tongue" | "flyswarm" | "disstrack" | "clowncar" | "jugglepins" | "squirtflower" | "cowdrop" | "mindcontrol" | "cropcircle"
  | "hydrant" | "wetshake" | "rubberchicken"
  | "bananapeel" | "cardboardbox" | "pickpocket" | "goldhoard" | "sneeze" | "dragoneggs" | "coffindance" | "armtoss" | "headbowl"
  | "chinashop" | "matador" | "proteinshake"
  // Owner 29.10.: 16 own skills per Stray; the newer ones live in src/night/strays, one file per Stray.
  | StraySkillId;
export type SkillDef = {
  id: SkillId;
  name: string;
  element: Element | null;
  cooldown: number;
  damage: number;
  icon: number;
  describe: (level: number) => string;
  evo: { name: string; text: string };
  signature?: ClassId; // class base attack: always owned, never offered to others
  shieldPierce?: number; // share of damage that still hits mismatched shields
  fusion?: [SkillId, SkillId]; // fused from two level-5 skills; never offered as a new skill
  only?: ClassId[]; // species-exclusive: only these characters can find it
};
const lv = (n: number, base: number, step: number) => Math.round(base + step * (n - 1));
const BASE_SKILLS: Record<Exclude<SkillId, StraySkillId>, SkillDef> = {
  snapshot: { id: "snapshot", name: "Snapshot", element: "volt", cooldown: 0.5, damage: 16, icon: 0, signature: "cat",
    describe: (n) => `Fire ${1 + Math.floor(n / 2)} flash bolt${n >= 2 ? "s" : ""} at the nearest enemy for ${lv(n, 16, 5)} damage.${n >= 2 ? " Bolts pierce." : ""}`,
    evo: { name: "Paparazzi", text: "Every shot is a five-way flash burst that pierces everything and dazzles enemies." } },
  katana: { id: "katana", name: "Katana", element: null, cooldown: 0.85, damage: 24, icon: 13, signature: "bear", shieldPierce: 0.5,
    describe: (n) => `Slash a wide arc in front of you for ${lv(n, 24, 7)} damage.${n >= 3 ? " Double slash." : ""}${n >= 5 ? " Every third swing is a full spin." : ""} Cuts through half of any shield.`,
    evo: { name: "Thousand Cuts", text: "Three lightning slashes per swing, and every swing sends a blade wave through the crowd." } },
  hellfire: { id: "hellfire", name: "Hellfire", element: "fire", cooldown: 1.15, damage: 16, icon: 14, signature: "devil",
    describe: (n) => `Conjure ${1 + Math.floor(n / 2)} homing hellfire orb${n >= 2 ? "s" : ""} that explode for ${lv(n, 16, 5)} damage.`,
    evo: { name: "Brimstone", text: "Orbs split into three on impact and leave pools of burning brimstone." } },
  bassdrop: { id: "bassdrop", name: "Bass Drop", element: "toxic", cooldown: 1.6, damage: 12, icon: 15, signature: "frog",
    describe: (n) => `Pulse a sonic wave around you for ${lv(n, 12, 4)} damage and knockback.${n >= 3 ? " Double pulse." : ""}${n >= 5 ? " Poisons." : ""}`,
    evo: { name: "Mic Drop", text: "Every third pulse drops the bass: a huge shockwave that stuns everything it reaches." } },
  duckarmy: { id: "duckarmy", name: "Duck Army", element: "frost", cooldown: 1.5, damage: 20, icon: 16, signature: "bunny",
    describe: (n) => `Release ${1 + Math.floor((n + 1) / 2)} rubber ducks that waddle into enemies and burst into ice for ${lv(n, 20, 6)} damage.`,
    evo: { name: "Duck Tsunami", text: "A giant duck charges through the crowd, freezing everything it touches." } },
  seedgun: { id: "seedgun", name: "Seed Gun", element: null, cooldown: 0.13, damage: 4, icon: 17, signature: "robot",
    describe: (n) => `Rapid-fire watermelon seeds for ${lv(n, 4, 1.5)} damage each.${n >= 3 ? " Spread shot." : ""}${n >= 4 ? " Seeds pierce." : ""}`,
    evo: { name: "Melon Turrets", text: "Deploy melon turrets that fire their own seed streams." } },
  // Owner 28.10.: the last generic skills become kitchen junk too (same ids, so saves and fusions keep working).
  molotov: { id: "molotov", name: "Extra Hot Sauce", element: "fire", cooldown: 3.2, damage: 9, icon: 58,
    describe: (n) => `Lob ${1 + Math.floor(n / 3)} bottle${n >= 3 ? "s" : ""} of extra hot sauce. The puddles are so spicy they burn for ${lv(n, 9, 3)} damage per tick.`,
    evo: { name: "Ghost Pepper", text: "Puddles grow, merge and set everything inside ablaze. Nobody asked for this much heat." } },
  fireworks: { id: "fireworks", name: "Pizza Express", element: "fire", cooldown: 2.4, damage: 22, icon: 59,
    describe: (n) => `${1 + Math.floor(n / 2)} piping-hot pizza slice${n >= 2 ? "s" : ""} hunt${n >= 2 ? "" : "s"} enemies down and burst in molten cheese for ${lv(n, 22, 7)} area damage. Delivered in 30 seconds or less.`,
    evo: { name: "Family Size", text: "Every slice splits into a ring of sizzling pepperoni on impact." } },
  hottrail: { id: "hottrail", name: "Hot Flip-Flops", element: "fire", cooldown: 0.12, damage: 6, icon: 60,
    describe: (n) => `Flip-flops left in the sun too long: every step leaves fire for ${lv(n, 6, 2)} damage per tick. Lasts ${(1.4 + n * 0.25).toFixed(1)}s.`,
    evo: { name: "Hot Foot", text: "Dashing releases a fire wave, and walking on your own fire heals you." } },
  shards: { id: "shards", name: "Brain Freeze", element: "frost", cooldown: 1.3, damage: 11, icon: 61,
    describe: (n) => `Spray ${2 + n} slushie ice cubes at the nearest enemy for ${lv(n, 11, 3)} damage. Hits chill. Ow, my head.`,
    evo: { name: "Slushie Machine", text: "Ice cubes fly in every direction and shatter frozen enemies." } },
  coldshoulder: { id: "coldshoulder", name: "Open Fridge", element: "frost", cooldown: 1.0, damage: 7, icon: 62,
    describe: (n) => `You carry a fridge with the door open. Were you born in a barn? The cold slows nearby enemies by ${20 + n * 5}% and deals ${lv(n, 7, 3)} damage per second.`,
    evo: { name: "Deep Freezer", text: "Every few seconds the freezer kicks in and freezes everything around you solid." } },
  snowglobe: { id: "snowglobe", name: "Frozen Peas", element: "frost", cooldown: 0, damage: 10, icon: 63,
    describe: (n) => `${1 + Math.ceil(n / 2)} bags of frozen peas orbit you for ${lv(n, 10, 3)} damage and chill. Also good for bruises.`,
    evo: { name: "Freezer Burn", text: "Twice the bags on a wider orbit, and they leave frost on whatever they hit." } },
  livewire: { id: "livewire", name: "Charger Whip", element: "volt", cooldown: 1.8, damage: 14, icon: 7,
    describe: (n) => `Lash a phone charger at the nearest enemy; the shock jumps between ${2 + n} enemies for ${lv(n, 14, 4)} damage.`,
    evo: { name: "Fast Charge", text: "Every jump can fork into a second chain. 100% in seconds." } },
  neonbeam: { id: "neonbeam", name: "Disco Ball", element: "volt", cooldown: 3.4, damage: 8, icon: 8,
    describe: (n) => `A disco ball drops in and sweeps a laser for ${(0.8 + n * 0.15).toFixed(1)}s: ${lv(n, 8, 3)} damage per tick, and whoever it hits has to dance.`,
    evo: { name: "Saturday Night Fever", text: "Three lasers spin a star and the whole street dances when it starts." } },
  drones: { id: "drones", name: "E-Scooter Gang", element: "volt", cooldown: 0.9, damage: 9, icon: 9,
    describe: (n) => `${1 + Math.ceil(n / 2)} abandoned rental scooters circle you, ram what they touch and zap enemies nearby for ${lv(n, 9, 3)} damage.`,
    evo: { name: "Scooter Apocalypse", text: "Twice the scooters, chained together by arcing batteries." } },
  spraycan: { id: "spraycan", name: "Pigeon Air Force", element: "toxic", cooldown: 1.1, damage: 5, icon: 10,
    describe: (n) => `${1 + Math.floor(n / 2)} pigeon${n >= 2 ? "s fly" : " flies"} over the crowd and drop toxic splats for ${lv(n, 5, 1.4)} damage per tick. Poisons.`,
    evo: { name: "Operation Breadcrumb", text: "A whole flock circles you and bombs non-stop; poisoned enemies burst into clouds." } },
  sewerbomb: { id: "sewerbomb", name: "Glitter Bomb", element: "toxic", cooldown: 2.8, damage: 26, icon: 11,
    describe: (n) => `Lob ${1 + Math.floor(n / 3)} glitter bomb${n >= 3 ? "s" : ""} for ${lv(n, 26, 8)} damage. Glittered enemies take 25% more damage, and glitter never really goes away.`,
    evo: { name: "Glitter Forever", text: "Glitter bombs rain down around you constantly." } },
  frisbee: { id: "frisbee", name: "Grandma's Slipper", element: "toxic", cooldown: 2.0, damage: 15, icon: 12,
    describe: (n) => `Throw ${1 + Math.floor(n / 2)} returning house slipper${n >= 2 ? "s" : ""} for ${lv(n, 15, 4)} damage. Some hits land a stunning SLAP.`,
    evo: { name: "Grandma's Wrath", text: "Stinking slippers ricochet from enemy to enemy and never stop." } },
  // Alien (Graviton).
  singularity: { id: "singularity", name: "Singularity", element: "volt", cooldown: 1.9, damage: 9, icon: 40, signature: "alien",
    describe: (n) => `Hurl ${1 + Math.floor((n - 1) / 2)} gravity well${n >= 3 ? "s" : ""} that drag enemies together, then collapse for ${lv(n, 9, 3)} damage plus 20% per enemy caught. Bosses take 25% damage and resist the pull.`,
    evo: { name: "Twin Wells", text: "Wells come in pairs, pull harder and are joined by a crushing tether." } },
  abduction: { id: "abduction", name: "Abduction Beam", element: "volt", cooldown: 3.2, damage: 14, icon: 41, only: ["alien"],
    describe: (n) => `A saucer lifts the ${n >= 3 ? "two biggest enemies" : "biggest enemy"} nearby, probes it for ${lv(n, 14, 4)} damage and slams it into the crowd.`,
    evo: { name: "Mothership", text: "Three beams at once, and every slam drags the crowd into the crater." } },
  // Bull (Brawler).
  fists: { id: "fists", name: "Wrecking Fists", element: null, cooldown: 0.36, damage: 13, icon: 42, signature: "bull", shieldPierce: 0.6,
    describe: (n) => `Jab, jab, uppercut: a three-hit combo for ${lv(n, 13, 4)} damage; the uppercut throws enemies.${n >= 4 ? " Wider swings." : ""}`,
    evo: { name: "Unchained", text: "Every third hit slams the ground in a full shockwave." } },
  horncharge: { id: "horncharge", name: "Horn Charge", element: null, cooldown: 0, damage: 22, icon: 43, only: ["bull"], shieldPierce: 0.5,
    describe: (n) => `Your dash becomes a horn charge: ${lv(n, 22, 7)} damage and a big throw to everything in the way. Dash recharges ${n * 6}% faster.`,
    evo: { name: "Running of the Bulls", text: "Every charge ends in a stampede shockwave and leaves you raging." } },
  // Zombie (Grave Shift).
  lantern: { id: "lantern", name: "Soul Lantern", element: "toxic", cooldown: 1.15, damage: 11, icon: 44, signature: "zombie",
    describe: (n) => `Release ${1 + Math.floor(n / 2)} homing soul${n >= 2 ? "s" : ""} for ${lv(n, 11, 4)} damage. Enemies that die soon after may rise as your ghosts (up to ${4 + n}).`,
    evo: { name: "Ghost Legion", text: "Four more ghosts, and every ghost explodes when its time runs out." } },
  gravehands: { id: "gravehands", name: "Grave Hands", element: "toxic", cooldown: 3.4, damage: 8, icon: 45, only: ["zombie"],
    describe: (n) => `${1 + Math.floor(n / 2)} patch${n >= 2 ? "es" : ""} of hands burst from the street, holding enemies in place for ${lv(n, 8, 3)} damage per tick.`,
    evo: { name: "Mass Grave", text: "Bigger graves, two more of them, and anything that dies in them rises." } },
  // Dragon (Wyrm).
  breath: { id: "breath", name: "Dragon Breath", element: "fire", cooldown: 0.12, damage: 4, icon: 46, signature: "dragon",
    describe: (n) => `Breathe a cone at nearby enemies for ${lv(n, 4, 1.4)} damage per tick. The element turns every 2.5s: fire burns, frost slows, volt stuns, toxic poisons.`,
    evo: { name: "Prismatic Breath", text: "All four elements at once, a wider cone, and it always matches a shield." } },
  wingbeat: { id: "wingbeat", name: "Wing Gust", element: null, cooldown: 2.8, damage: 10, icon: 47, only: ["dragon"],
    describe: (n) => `A wing beat blasts enemies back for ${lv(n, 10, 4)} damage and swats enemy projectiles out of the air.`,
    evo: { name: "Tailwind", text: "Every gust also throws three cutting cyclones." } },
  // Human (Alley Shade).
  knives: { id: "knives", name: "Shadow Knives", element: null, cooldown: 0.7, damage: 12, icon: 48, signature: "human", shieldPierce: 0.4,
    describe: (n) => `Throw a fan of ${2 + Math.floor(n / 2)} piercing knives for ${lv(n, 12, 3)} damage. They mark enemies (+25% damage taken); every third volley a shadow clone cuts through every marked enemy.`,
    evo: { name: "Thousand Shadows", text: "Every volley sends the clone, and two more knives fly." } },
  smokebomb: { id: "smokebomb", name: "Smoke Bomb", element: null, cooldown: 0, damage: 4, icon: 49, only: ["human"],
    describe: (n) => `Your dash leaves smoke that blinds and slows enemies inside, and your next ${(1 + n * 0.25).toFixed(1)}s of hits are guaranteed crits.`,
    evo: { name: "Vanish", text: "You also vanish for a moment after every dash: nothing can touch you." } },
  // Dog (Good Boy).
  fetch: { id: "fetch", name: "Fetch!", element: null, cooldown: 1.1, damage: 14, icon: 50, signature: "dog",
    describe: (n) => `Throw a tennis ball that ricochets between ${2 + n} enemies for ${lv(n, 14, 4)} damage each, then comes back. Your hound bites harder with every level.`,
    evo: { name: "Fetch Frenzy", text: "Two balls at once, and every bounce pops in a small burst." } },
  bark: { id: "bark", name: "Big Bark", element: null, cooldown: 3, damage: 8, icon: 51, only: ["dog"],
    describe: (n) => `A bark that blasts enemies in front of you away and freezes them in fear for ${(0.6 + n * 0.1).toFixed(1)}s, for ${lv(n, 8, 3)} damage.`,
    evo: { name: "Howl", text: "A full-circle howl that also calls two pups to fight for a while." } },
  // Exclusive finds for the original six.
  fanhammer: { id: "fanhammer", name: "Fan the Hammer", element: "volt", cooldown: 3.5, damage: 10, icon: 52, only: ["cat"],
    describe: (n) => `Empty the revolver: ${6 + n} rapid volt shots at the nearest enemies for ${lv(n, 10, 3)} damage each.`,
    evo: { name: "Dead Eye", text: "Every shot ricochets on to three more targets." } },
  iaido: { id: "iaido", name: "Iaido", element: null, cooldown: 4.5, damage: 40, icon: 53, only: ["bear"], shieldPierce: 1,
    describe: (n) => `A breath of stillness, then one cut across the whole street for ${lv(n, 40, 12)} damage to everything on the line.`,
    evo: { name: "Twin Iaido", text: "Two cuts in an X, and both ignore shields completely." } },
  // Owner 26.10.: many more skills of each character's own. Alley Cat: the gunslinger's tricks.
  coinflip: { id: "coinflip", name: "Ricochet Coin", element: "volt", cooldown: 2.6, damage: 14, icon: 110, only: ["cat"],
    describe: (n) => `Flick a coin and shoot it: the bullet ricochets through ${2 + n} enemies for ${lv(n, 14, 4)} damage each.`,
    evo: { name: "Coin Storm", text: "Three coins at once, each with its own ricochet chain." } },
  bounty: { id: "bounty", name: "Wanted Poster", element: null, cooldown: 6, damage: 30, icon: 109, only: ["cat"], shieldPierce: 0.5,
    describe: (n) => `Mark the toughest enemy nearby. A second later the bounty shot hits it for ${lv(n, 30, 12)} damage; a kill pays ${1 + n} caps.`,
    evo: { name: "Dead or Alive", text: "Three wanted posters at once." } },
  quickdraw: { id: "quickdraw", name: "Quickdraw", element: "volt", cooldown: 7, damage: 26, icon: 126, only: ["cat"],
    describe: (n) => `Time stutters, then one bullet tears through every enemy in a line for ${lv(n, 26, 9)} damage.`,
    evo: { name: "High Noon", text: "Six piercing bullets in a fan." } },
  // Ronin: blade arts.
  sakura: { id: "sakura", name: "Blossom Dance", element: null, cooldown: 5, damage: 8, icon: 128, only: ["bear"],
    describe: (n) => `Spin for ${(1 + n * 0.1).toFixed(1)}s in a storm of petals: ${lv(n, 8, 3)} damage every tick to everything within reach.`,
    evo: { name: "Sakura Storm", text: "The storm is half again as wide and lasts twice as long." } },
  windstep: { id: "windstep", name: "Wind Step", element: null, cooldown: 6, damage: 30, icon: 107, only: ["bear"], shieldPierce: 0.5,
    describe: (n) => `Step through the nearest pack in a gust, cutting everything on the path for ${lv(n, 30, 11)} damage.`,
    evo: { name: "Gale Path", text: "The wind cuts the same path a second time." } },
  crescent: { id: "crescent", name: "Moon Crescent", element: "frost", cooldown: 3, damage: 18, icon: 134, only: ["bear"],
    describe: (n) => `Throw a crescent of frost that cuts through everything for ${lv(n, 18, 6)} damage and slows.`,
    evo: { name: "Full Moon", text: "Two crescents, front and back, and they freeze." } },
  // Owner 26.10.: three more own skills for each of the other ten Strays, all with levels and an evolution.
  // The Don: mob business.
  tommygun: { id: "tommygun", name: "Tommy Gun", element: null, cooldown: 4, damage: 7, icon: 127, only: ["bunny"],
    describe: (n) => `Sweep a drum magazine across the crowd: ${8 + n * 2} bullets for ${lv(n, 7, 2)} damage each.`,
    evo: { name: "Chicago Typewriter", text: "Two guns, sweeping both ways at once." } },
  theoffer: { id: "theoffer", name: "The Offer", element: "frost", cooldown: 5, damage: 40, icon: 54, only: ["bunny"], shieldPierce: 0.5,
    describe: (n) => `Freeze the toughest enemy nearby in a block of ice; it shatters a moment later for ${lv(n, 40, 13)} damage around it.`,
    evo: { name: "Can't Refuse", text: "Three blocks at once, and each shatter freezes its neighbours." } },
  icerink: { id: "icerink", name: "Ice Rink", element: "frost", cooldown: 8, damage: 6, icon: 135, only: ["bunny"],
    describe: (n) => `Freeze the street around you for ${(2.5 + n * 0.2).toFixed(1)}s: ${lv(n, 6, 2)} frost damage per tick, enemies slip and slow.`,
    evo: { name: "Frozen Lake", text: "A wider, longer patch that opens with a short freezing burst." } },
  // Smoker: hellfire.
  brimstone: { id: "brimstone", name: "Brimstone Rain", element: "fire", cooldown: 5, damage: 22, icon: 130, only: ["devil"],
    describe: (n) => `Call ${3 + Math.floor(n / 2)} burning stones down on the crowd for ${lv(n, 22, 7)} damage each.`,
    evo: { name: "Apocalypse", text: "Twice the stones, and each leaves a pool of lava." } },
  pitchfork: { id: "pitchfork", name: "Pitchfork", element: "fire", cooldown: 2.4, damage: 18, icon: 133, only: ["devil"],
    describe: (n) => `Hurl three burning prongs that pierce everything for ${lv(n, 18, 6)} damage.`,
    evo: { name: "Trident of Hell", text: "Five prongs, and each one bursts in flame at the end." } },
  ringoffire: { id: "ringoffire", name: "Ring of Fire", element: "fire", cooldown: 6, damage: 16, icon: 102, only: ["devil"],
    describe: (n) => `A wall of fire rolls out from you for ${lv(n, 16, 5)} damage and throws enemies back.`,
    evo: { name: "Inferno", text: "A second wall follows, and the ground stays on fire." } },
  // Mic Drop: the show.
  stagedive: { id: "stagedive", name: "Stage Dive", element: "toxic", cooldown: 6, damage: 34, icon: 132, only: ["frog"],
    describe: (n) => `Leap into the nearest crowd and land with a toxic slam for ${lv(n, 34, 11)} damage.`,
    evo: { name: "Crowd Surf", text: "Three aftershocks roll out from the landing." } },
  encore: { id: "encore", name: "Encore", element: "toxic", cooldown: 5, damage: 10, icon: 131, only: ["frog"],
    describe: (n) => `Three bass waves in a row for ${lv(n, 10, 3)} damage each; they stun for a beat.`,
    evo: { name: "Standing Ovation", text: "Five waves, wider, and they poison." } },
  moshpit: { id: "moshpit", name: "Mosh Pit", element: "toxic", cooldown: 7, damage: 9, icon: 105, only: ["frog"],
    describe: (n) => `Start a toxic mosh pit in the thick of the crowd: ${lv(n, 9, 3)} damage per tick for ${(3 + n * 0.3).toFixed(1)}s.`,
    evo: { name: "Wall of Death", text: "Two pits, bigger." } },
  // Clown Bot: the circus.
  balloons: { id: "balloons", name: "Balloon Bombs", element: "fire", cooldown: 4, damage: 26, icon: 100, only: ["robot"],
    describe: (n) => `Float ${2 + Math.floor(n / 2)} balloons over the crowd that pop in confetti blasts for ${lv(n, 26, 8)} damage.`,
    evo: { name: "Party's Over", text: "Three more balloons per volley." } },
  honk: { id: "honk", name: "Big Honk", element: null, cooldown: 3.5, damage: 12, icon: 124, only: ["robot"],
    describe: (n) => `A horn blast flings enemies in front of you away and stuns them for ${(0.5 + n * 0.08).toFixed(1)}s, ${lv(n, 12, 4)} damage.`,
    evo: { name: "Air Horn", text: "The honk goes all the way around." } },
  lasernose: { id: "lasernose", name: "Laser Nose", element: "volt", cooldown: 4, damage: 30, icon: 104, only: ["robot"], shieldPierce: 0.4,
    describe: (n) => `A red nose fires a laser through every enemy in a line for ${lv(n, 30, 10)} damage.`,
    evo: { name: "Light Show", text: "Three lasers in a fan." } },
  // Graviton: from orbit.
  orbital: { id: "orbital", name: "Orbital Strike", element: "volt", cooldown: 4.5, damage: 28, icon: 112, only: ["alien"],
    describe: (n) => `Mark ${2 + Math.floor(n / 2)} enemies; a beam from the mothership hits each for ${lv(n, 28, 9)} damage.`,
    evo: { name: "Full Barrage", text: "Twice the beams, and they stun." } },
  warp: { id: "warp", name: "Warp Pulse", element: "volt", cooldown: 5, damage: 14, icon: 111, only: ["alien"],
    describe: (n) => `Pull enemies in, then blast them away with a gravity pulse for ${lv(n, 14, 5)} damage. You are untouchable for a moment.`,
    evo: { name: "Fold Space", text: "The pulse fires twice and stuns." } },
  comet: { id: "comet", name: "Comet", element: "volt", cooldown: 8, damage: 70, icon: 101, only: ["alien"], shieldPierce: 0.6,
    describe: (n) => `After a second's warning, a comet crashes into the biggest enemy nearby for ${lv(n, 70, 22)} damage in a wide blast.`,
    evo: { name: "Meteor Shower", text: "Three comets." } },
  // Brawler: fists and fury.
  groundpound: { id: "groundpound", name: "Ground Pound", element: null, cooldown: 5, damage: 30, icon: 114, only: ["bull"], shieldPierce: 0.6,
    describe: (n) => `Smash the street for ${lv(n, 30, 10)} damage around you and stun everything nearby.`,
    evo: { name: "Earthquake", text: "Two aftershocks, each one wider." } },
  uppercut: { id: "uppercut", name: "Uppercut", element: null, cooldown: 3, damage: 45, icon: 113, only: ["bull"], shieldPierce: 0.6,
    describe: (n) => `Launch the nearest enemy into the air for ${lv(n, 45, 15)} damage.`,
    evo: { name: "Combo Breaker", text: "Chains on to two more enemies." } },
  warcry: { id: "warcry", name: "War Cry", element: "fire", cooldown: 8, damage: 10, icon: 103, only: ["bull"],
    describe: (n) => `Roar: rage jumps by ${30 + n * 4}% and nearby enemies are blown back for ${lv(n, 10, 3)} damage.`,
    evo: { name: "Berserk", text: "Rage fills completely." } },
  // Grave Shift: bone and rot.
  bonespears: { id: "bonespears", name: "Bone Spears", element: "toxic", cooldown: 3.5, damage: 20, icon: 116, only: ["zombie"],
    describe: (n) => `A line of ${5 + n} bone spears erupts toward the nearest enemy, ${lv(n, 20, 6)} damage each.`,
    evo: { name: "Ossuary", text: "Three lines in a fan." } },
  plague: { id: "plague", name: "Plague Cloud", element: "toxic", cooldown: 6, damage: 8, icon: 106, only: ["zombie"],
    describe: (n) => `A plague cloud settles on the crowd: ${lv(n, 8, 3)} poison damage per tick for ${(4 + n * 0.3).toFixed(1)}s.`,
    evo: { name: "Black Death", text: "Two clouds, bigger." } },
  corpseblast: { id: "corpseblast", name: "Corpse Blast", element: "toxic", cooldown: 4, damage: 30, icon: 115, only: ["zombie"],
    describe: (n) => `Up to ${2 + n} badly hurt enemies nearby burst, finishing them and hitting the crowd around for ${lv(n, 30, 9)} damage.`,
    evo: { name: "Chain Rot", text: "Wider bursts, and it reaches enemies at half health." } },
  // Wyrm: the old dragon.
  fireball: { id: "fireball", name: "Fireball", element: "fire", cooldown: 2.8, damage: 32, icon: 117, only: ["dragon"],
    describe: (n) => `Spit a fireball that explodes on impact for ${lv(n, 32, 10)} damage.`,
    evo: { name: "Great Fireball", text: "Three fireballs, and the blasts are larger." } },
  tailswipe: { id: "tailswipe", name: "Tail Swipe", element: null, cooldown: 3, damage: 24, icon: 119, only: ["dragon"], shieldPierce: 0.5,
    describe: (n) => `Spin and sweep everything around you away for ${lv(n, 24, 8)} damage.`,
    evo: { name: "Cyclone Tail", text: "Two full spins." } },
  roar: { id: "roar", name: "Dragon Roar", element: "fire", cooldown: 7, damage: 18, icon: 118, only: ["dragon"],
    describe: (n) => `A roar that stuns every enemy on screen for ${(0.6 + n * 0.1).toFixed(1)}s and scorches those close for ${lv(n, 18, 6)} damage.`,
    evo: { name: "Ancient Roar", text: "The roar also sets everything near you burning." } },
  // Alley Shade: the quiet kill.
  garrote: { id: "garrote", name: "Garrote", element: null, cooldown: 4, damage: 50, icon: 120, only: ["human"], shieldPierce: 1,
    describe: (n) => `Step behind the nearest enemy and strike for ${lv(n, 50, 16)} damage; anyone under 25% health dies outright.`,
    evo: { name: "Silent Night", text: "Strikes three enemies in a row." } },
  shuriken: { id: "shuriken", name: "Shuriken Storm", element: null, cooldown: 3.5, damage: 11, icon: 121, only: ["human"],
    describe: (n) => `Throw a ring of ${8 + n} piercing stars for ${lv(n, 11, 3)} damage each.`,
    evo: { name: "Thousand Stars", text: "A second ring follows, turned half a step." } },
  mirror: { id: "mirror", name: "Shadow Mirror", element: null, cooldown: 6, damage: 22, icon: 122, only: ["human"], shieldPierce: 0.8,
    describe: (n) => `Mark ${3 + n} enemies nearby; your shadow cuts through all of them for ${lv(n, 22, 7)} damage.`,
    evo: { name: "Hall of Mirrors", text: "The shadow cuts twice." } },
  // Good Boy: play time.
  bonetoss: { id: "bonetoss", name: "Bone Toss", element: null, cooldown: 2.5, damage: 16, icon: 123, only: ["dog"],
    describe: (n) => `Toss ${1 + Math.floor(n / 2)} big bone${n >= 2 ? "s" : ""} that burst on impact for ${lv(n, 16, 5)} damage.`,
    evo: { name: "Bone Yard", text: "Three more bones per toss." } },
  zoomies: { id: "zoomies", name: "Zoomies", element: null, cooldown: 6, damage: 26, icon: 108, only: ["dog"], shieldPierce: 0.5,
    describe: (n) => `Zoom through the nearest pack, bowling everything over for ${lv(n, 26, 8)} damage.`,
    evo: { name: "Turbo Zoomies", text: "Zooms back the same way." } },
  packhowl: { id: "packhowl", name: "Pack Howl", element: "frost", cooldown: 7, damage: 14, icon: 125, only: ["dog"],
    describe: (n) => `A howl that freezes enemies around you for ${(0.6 + n * 0.1).toFixed(1)}s and hits for ${lv(n, 14, 4)} damage.`,
    evo: { name: "Full Moon Howl", text: "Twice the range." } },
  cementshoes: { id: "cementshoes", name: "Cement Shoes", element: "frost", cooldown: 0, damage: 8, icon: 129, only: ["bunny"],
    describe: (n) => `Frost hits have a ${15 + n * 5}% chance to freeze. Frozen enemies shatter into ${3 + n} ice shards for ${lv(n, 8, 3)} damage when they die.`,
    evo: { name: "Sleep With The Fishes", text: "Shatters also freeze everything next to them." } },
  hellmouth: { id: "hellmouth", name: "Hellmouth", element: "fire", cooldown: 4.5, damage: 14, icon: 55, only: ["devil"],
    describe: (n) => `Open a pit of hellfire under a crowd; four pillars of flame erupt from it for ${lv(n, 14, 4)} damage.`,
    evo: { name: "Seventh Circle", text: "Three pits at once." } },
  feedback: { id: "feedback", name: "Feedback Loop", element: "toxic", cooldown: 6, damage: 10, icon: 56, only: ["frog"],
    describe: (n) => `Drop a speaker that pulses four toxic bass waves for ${lv(n, 10, 3)} damage and knockback.`,
    evo: { name: "Wall of Sound", text: "Two speakers, six pulses each." } },
  pielauncher: { id: "pielauncher", name: "Pie Launcher", element: null, cooldown: 2.6, damage: 16, icon: 57, only: ["robot"],
    describe: (n) => `Lob ${1 + Math.floor(n / 2)} cream pie${n >= 2 ? "s" : ""} for ${lv(n, 16, 5)} damage that blind enemies and leave a slippery puddle.`,
    evo: { name: "Food Fight", text: "Two more pies per volley, and puddles stick enemies in place." } },
  // Owner 28.10.: each Stray gets three more skills of its own, unique and silly, all with levels and an evolution.
  // Alley Cat: cat business.
  laserpointer: { id: "laserpointer", name: "Laser Pointer", element: "volt", cooldown: 4.5, damage: 6, icon: 64, only: ["cat"],
    describe: (n) => `A red dot darts over the street for ${(2 + n * 0.2).toFixed(1)}s. Enemies can't help chasing it, and it burns them for ${lv(n, 6, 2)} damage per tick.`,
    evo: { name: "Laser Show", text: "Three dots at once, and whatever piles up on a dot gets zapped harder." } },
  hairball: { id: "hairball", name: "Hairball", element: "toxic", cooldown: 2.2, damage: 22, icon: 65, only: ["cat"],
    describe: (n) => `Hack up a hairball that bounces through ${3 + n} enemies for ${lv(n, 22, 6.3)} damage. It poisons and slows. Gross.`,
    evo: { name: "Hairball Hurricane", text: "Three hairballs at once, and every bounce leaves a slimy puddle." } },
  tabletop: { id: "tabletop", name: "Off The Table", element: null, cooldown: 3.5, damage: 26, icon: 66, only: ["cat"], shieldPierce: 0.4,
    describe: (n) => `Something falls on ${1 + Math.floor(n / 2)} enem${n >= 2 ? "ies" : "y"}: a mug, a vase, a plant. ${lv(n, 26, 8)} damage and a short stun. You didn't do it.`,
    evo: { name: "Gravity Test", text: "A whole TV joins the falling junk: a huge crash that stuns everything around it." } },
  // Ronin: the bear's own ways.
  salmonslap: { id: "salmonslap", name: "Salmon Slap", element: "frost", cooldown: 2.4, damage: 34, icon: 67, only: ["bear"], shieldPierce: 0.5,
    describe: (n) => `Slap a wide arc with a fresh salmon for ${lv(n, 34, 10.8)} damage, huge knockback and a chill.`,
    evo: { name: "Salmon Run", text: "Every slap also sends a school of salmon leaping through the crowd." } },
  honeypot: { id: "honeypot", name: "Honey Pot", element: "toxic", cooldown: 4.5, damage: 6, icon: 68, only: ["bear"],
    describe: (n) => `Smash a honey pot on the crowd. The honey holds enemies almost still for ${(3 + n * 0.3).toFixed(1)}s while bees sting for ${lv(n, 6, 2)} damage per tick.`,
    evo: { name: "Killer Bees", text: "Two pots, bigger puddles and much angrier bees." } },
  hibernate: { id: "hibernate", name: "Hibernate", element: "frost", cooldown: 12, damage: 30, icon: 69, only: ["bear"],
    describe: (n) => `When enemies close in, take a power nap: ${(1 + n * 0.1).toFixed(1)}s untouchable and ${6 + n * 2} health back. Then a snore blasts them away for ${lv(n, 30, 10)} damage.`,
    evo: { name: "Winter Sleep", text: "The snore freezes everything it reaches, and the nap heals twice as much." } },
  // The Don: family business.
  carrotcannon: { id: "carrotcannon", name: "Carrot Cannon", element: null, cooldown: 1.6, damage: 24, icon: 70, only: ["bunny"], shieldPierce: 0.3,
    describe: (n) => `Fire a carrot that pierces ${2 + n} enemies for ${lv(n, 24, 6.7)} damage. Healthy and dangerous.`,
    evo: { name: "Carrot Gatling", text: "Every shot is a burst of six carrots." } },
  duckmines: { id: "duckmines", name: "Duck Mines", element: "frost", cooldown: 3, damage: 30, icon: 71, only: ["bunny"],
    describe: (n) => `Drop ${1 + Math.floor(n / 2)} rubber duck mine${n >= 2 ? "s" : ""}. When an enemy waddles close it squeaks and bursts in ice for ${lv(n, 30, 9)} damage and a freeze.`,
    evo: { name: "Duck Pond", text: "Every burst leaves two more ducks behind." } },
  bubblebath: { id: "bubblebath", name: "Bubble Bath", element: "frost", cooldown: 6, damage: 7, icon: 72, only: ["bunny"],
    describe: (n) => `A bathtub drops into the crowd for ${lv(n, 21, 7)} damage and foams over: enemies in the foam slow down and take ${lv(n, 7, 2)} frost damage per tick for ${(3 + n * 0.3).toFixed(1)}s.`,
    evo: { name: "Jacuzzi", text: "Two tubs, and the foam swirls enemies into the middle." } },
  // Smoker: bad habits.
  smokerings: { id: "smokerings", name: "Smoke Rings", element: "fire", cooldown: 2.6, damage: 16, icon: 73, only: ["devil"],
    describe: (n) => `Blow ${1 + Math.floor(n / 2)} smoke ring${n >= 2 ? "s" : ""} that drift out and grow: ${lv(n, 16, 5.3)} damage to everything they pass, and a cough that slows.`,
    evo: { name: "Chain Smoker", text: "A constant stream of rings, and each one bursts into flame when it fades." } },
  fineprint: { id: "fineprint", name: "Fine Print", element: "fire", cooldown: 5, damage: 40, icon: 74, only: ["devil"], shieldPierce: 0.5,
    describe: (n) => `Hand ${2 + Math.floor(n / 2)} enemies a contract. Two and a half seconds later the signature burns: ${lv(n, 40, 13)} damage in a fiery blast.`,
    evo: { name: "Terms and Conditions", text: "Every blast hands a fresh contract to the nearest enemy, twice over." } },
  hairspray: { id: "hairspray", name: "Hairspray Torch", element: "fire", cooldown: 4, damage: 9, icon: 75, only: ["devil"],
    describe: (n) => `Hairspray plus a lighter: a roaring flame jet for ${(0.8 + n * 0.1).toFixed(1)}s, ${lv(n, 9, 2.7)} damage per tick. Don't try this at home.`,
    evo: { name: "Aqua Net Inferno", text: "Longer, wider, and it leaves the street burning." } },
  // Mic Drop: frog things and bars.
  tongue: { id: "tongue", name: "Tongue Lash", element: "toxic", cooldown: 2.2, damage: 55, icon: 76, only: ["frog"],
    describe: (n) => `Lash out your tongue at an enemy for ${lv(n, 55, 18.3)} damage and yank it in. Small fry under ${10 + n * 2}% health get eaten whole and heal you.`,
    evo: { name: "Frog Prince", text: "The tongue whips on through three enemies in a row." } },
  flyswarm: { id: "flyswarm", name: "Fly Swarm", element: "toxic", cooldown: 0.6, damage: 7, icon: 77, only: ["frog"],
    describe: (n) => `Up to ${3 + n} flies buzz around you and dive at enemies for ${lv(n, 7, 2)} damage. They poison. You did not invite them.`,
    evo: { name: "Plague of Flies", text: "Twice the flies, and every bite bursts into a little toxic cloud." } },
  disstrack: { id: "disstrack", name: "Diss Track", element: null, cooldown: 3, damage: 16, icon: 78, only: ["frog"],
    describe: (n) => `Spit ${3 + Math.floor(n / 2)} bars at the crowd. The words pierce for ${lv(n, 16, 5)} damage and stun for a beat. Emotional damage.`,
    evo: { name: "Certified Banger", text: "Every word drops with a bass ring that knocks the crowd back." } },
  // Clown Bot: the circus is in town.
  clowncar: { id: "clowncar", name: "Clown Car", element: null, cooldown: 7, damage: 55, icon: 79, only: ["robot"], shieldPierce: 0.5,
    describe: (n) => `A tiny clown car speeds through the crowd, ${lv(n, 55, 17.8)} damage and a big bounce to everything it runs over. HONK HONK.`,
    evo: { name: "Clown Convoy", text: "Three cars, one after another, from both sides." } },
  jugglepins: { id: "jugglepins", name: "Juggling Pins", element: null, cooldown: 2.2, damage: 14, icon: 80, only: ["robot"],
    describe: (n) => `Juggle ${2 + Math.floor(n / 2)} pins out into the crowd and catch them again, ${lv(n, 14, 4)} damage on the way out and back.`,
    evo: { name: "Grand Finale", text: "Pins burst in confetti on every hit." } },
  squirtflower: { id: "squirtflower", name: "Squirting Flower", element: "frost", cooldown: 2.6, damage: 10, icon: 81, only: ["robot"],
    describe: (n) => `The flower on your lapel squirts a jet of water for ${(0.4 + n * 0.05).toFixed(2)}s: ${lv(n, 10, 3)} damage per tick, a hard push back and a chill.`,
    evo: { name: "Fire Hose", text: "A full second of water, twice as hard." } },
  // Graviton: close encounters.
  cowdrop: { id: "cowdrop", name: "Cow Drop", element: "volt", cooldown: 6, damage: 60, icon: 82, only: ["alien"], shieldPierce: 0.5,
    describe: (n) => `The saucer gives back a cow it borrowed. Right onto the biggest enemy nearby: ${lv(n, 60, 19)} damage in a wide crash. MOO.`,
    evo: { name: "Stampede", text: "Three cows at once." } },
  mindcontrol: { id: "mindcontrol", name: "Mind Control", element: "volt", cooldown: 9, damage: 12, icon: 83, only: ["alien"],
    describe: (n) => `Hypnotise the ${1 + Math.floor(n / 3) > 1 ? `${1 + Math.floor(n / 3)} toughest enemies` : "toughest enemy"} nearby. For ${(4 + n * 0.5).toFixed(1)}s ${1 + Math.floor(n / 3) > 1 ? "they fight" : "it fights"} for you, ${lv(n, 12, 4)} damage a hit.`,
    evo: { name: "Hive Mind", text: "Two more puppets, and their heads pop when the trance ends." } },
  cropcircle: { id: "cropcircle", name: "Crop Circle", element: "volt", cooldown: 5, damage: 9, icon: 84, only: ["alien"],
    describe: (n) => `Burn a crop circle under the crowd. It hums with ${lv(n, 9, 3)} volt damage per tick for ${(3 + n * 0.3).toFixed(1)}s.`,
    evo: { name: "Message From Space", text: "Three circles in a pattern, and they stun." } },
  // Good Boy: dog things.
  hydrant: { id: "hydrant", name: "Fire Hydrant", element: "frost", cooldown: 8, damage: 8, icon: 85, only: ["dog"],
    describe: (n) => `A fire hydrant bursts out of the street and sprays a spinning jet for ${(3 + n * 0.2).toFixed(1)}s: ${lv(n, 8, 2.5)} damage per tick and a hard push.`,
    evo: { name: "Water Park", text: "Two jets in opposite directions, and they reach further." } },
  wetshake: { id: "wetshake", name: "Wet Dog Shake", element: "frost", cooldown: 5, damage: 20, icon: 86, only: ["dog"],
    describe: (n) => `Shake yourself dry: ${10 + n * 2} droplets fly in every direction for ${lv(n, 20, 5.7)} damage and a chill. Everyone gets wet.`,
    evo: { name: "Spin Cycle", text: "Twice the droplets, and they freeze." } },
  rubberchicken: { id: "rubberchicken", name: "Rubber Chicken", element: null, cooldown: 6, damage: 45, icon: 87, only: ["dog"],
    describe: (n) => `Toss a squeaky rubber chicken. Every enemy nearby has to have it: it squeaks them in for ${(1.6 + n * 0.1).toFixed(1)}s, then pops for ${lv(n, 45, 13.8)} damage.`,
    evo: { name: "Toy Box", text: "Three chickens at once." } },
  // Alley Shade: dirty tricks.
  bananapeel: { id: "bananapeel", name: "Banana Peels", element: null, cooldown: 3.5, damage: 30, icon: 88, only: ["human"],
    describe: (n) => `Drop ${2 + Math.floor(n / 2)} banana peels in the crowd's way. Whoever steps on one slips: ${lv(n, 30, 10)} damage and a ${(0.8 + n * 0.1).toFixed(1)}s stun.`,
    evo: { name: "Slapstick", text: "Slipping enemies skid into their friends and knock them over too." } },
  cardboardbox: { id: "cardboardbox", name: "Cardboard Box", element: null, cooldown: 9, damage: 40, icon: 89, only: ["human"], shieldPierce: 1,
    describe: (n) => `When it gets hot, hide in a box for ${(1.4 + n * 0.1).toFixed(1)}s. Nothing can touch you. Then jump out: ${lv(n, 40, 14)} damage to everything close, and the hits are crits.`,
    evo: { name: "Tactical Espionage", text: "You leave the box behind as a decoy, and it blows up a moment later." } },
  pickpocket: { id: "pickpocket", name: "Pickpocket", element: null, cooldown: 4, damage: 40, icon: 90, only: ["human"], shieldPierce: 1,
    describe: (n) => `Brush past ${2 + Math.floor(n / 2)} enemies nearby: ${lv(n, 40, 13.3)} damage, their shields gone, and now and then a cap falls out. YOINK.`,
    evo: { name: "Grand Theft", text: "Twice the marks, and every one of them drops caps." } },
  // Wyrm: an old dragon's habits.
  goldhoard: { id: "goldhoard", name: "Gold Rain", element: null, cooldown: 4, damage: 18, icon: 91, only: ["dragon"],
    describe: (n) => `Shake ${6 + n} gold coins from your hoard over the crowd, ${lv(n, 18, 5.1)} damage where each one lands. Money hurts.`,
    evo: { name: "Dragon's Hoard", text: "A whole treasure chest crashes down after the coins." } },
  sneeze: { id: "sneeze", name: "Big Sneeze", element: "fire", cooldown: 5, damage: 70, icon: 92, only: ["dragon"],
    describe: (n) => `Ah... ah... ACHOO! A huge cone of whatever element came up, ${lv(n, 70, 22.8)} damage and a blast back.`,
    evo: { name: "Hay Fever", text: "Three sneezes in a row, each a different element." } },
  dragoneggs: { id: "dragoneggs", name: "Dragon Eggs", element: "fire", cooldown: 10, damage: 10, icon: 93, only: ["dragon"],
    describe: (n) => `Lay ${1 + Math.floor(n / 3)} egg${n >= 3 ? "s" : ""}. A moment later ${n >= 3 ? "they hatch into baby dragons" : "it hatches into a baby dragon"} that fight${n >= 3 ? "" : "s"} for ${(6 + n).toFixed(0)}s, ${lv(n, 10, 3)} fire damage a bite.`,
    evo: { name: "Clutch", text: "Two more eggs, and the babies burst into fire when they leave." } },
  // Grave Shift: the dead have rhythm.
  coffindance: { id: "coffindance", name: "Coffin Dance", element: "toxic", cooldown: 6, damage: 45, icon: 94, only: ["zombie"], shieldPierce: 0.4,
    describe: (n) => `Four pallbearers dance a coffin through the crowd, ${lv(n, 45, 15)} damage and a shove to everything in the way.`,
    evo: { name: "Astronomia", text: "Two coffins, and whatever they finish off rises as your ghost." } },
  armtoss: { id: "armtoss", name: "Arm Toss", element: null, cooldown: 2, damage: 18, icon: 95, only: ["zombie"],
    describe: (n) => `Throw your own arm. It spins out through the crowd and comes back, ${lv(n, 18, 5)} damage both ways. You'll want that back.`,
    evo: { name: "Disarming", text: "Both arms, and they grab: everything they hit is dragged along." } },
  headbowl: { id: "headbowl", name: "Head Bowling", element: "toxic", cooldown: 5, damage: 48, icon: 96, only: ["zombie"],
    describe: (n) => `Bowl your own head down the street. It rolls through everything for ${lv(n, 48, 15)} damage and sends enemies flying. STRIKE!`,
    evo: { name: "Perfect Game", text: "The head bounces back for a second roll." } },
  // Brawler: bull things.
  chinashop: { id: "chinashop", name: "China Shop", element: null, cooldown: 2.6, damage: 22, icon: 97, only: ["bull"],
    describe: (n) => `A bull in a china shop: fling ${3 + Math.floor(n / 2)} plates and teacups for ${lv(n, 22, 5.9)} damage. They shatter on impact.`,
    evo: { name: "Clearance Sale", text: "Every piece shatters into three shards that keep flying." } },
  matador: { id: "matador", name: "Matador Cape", element: "fire", cooldown: 5, damage: 32, icon: 98, only: ["bull"],
    describe: (n) => `Swirl a red cape all the way round: ${lv(n, 32, 10.2)} damage, and everything it catches is thrown past you, burning. OLÉ!`,
    evo: { name: "Corrida", text: "Two swirls, and the cape catches fire." } },
  proteinshake: { id: "proteinshake", name: "Protein Shake", element: null, cooldown: 10, damage: 20, icon: 99, only: ["bull"],
    describe: (n) => `Chug a protein shake when it gets rough: ${10 + n * 2} health back, ${15 + n * 3}% rage and a burp that blasts enemies back for ${lv(n, 20, 6)} damage.`,
    evo: { name: "Bulk Season", text: "Rage fills completely and the burp stuns." } },
  // Fusions: two maxed skills become one new weapon and free a skill slot.
  burningman: { id: "burningman", name: "Burning Man", element: "fire", cooldown: 0.3, damage: 6, icon: 3, fusion: ["molotov", "hottrail"],
    describe: () => "Hot sauce plus hot flip-flops: you burn. A searing aura, a lava trail behind you and a fire nova every few seconds.",
    evo: { name: "Burning Man", text: "Walk as a living bonfire. Searing aura, lava trail, fire nova." } },
  thunderdome: { id: "thunderdome", name: "Thunderdome", element: "volt", cooldown: 0.1, damage: 9, icon: 9, fusion: ["livewire", "drones"],
    describe: () => "Six drones circle you, fenced together by lightning. Crossing the fence shocks and stuns.",
    evo: { name: "Thunderdome", text: "A rotating cage of drones and lightning. Nothing gets through unshocked." } },
  blizzard: { id: "blizzard", name: "Blizzard", element: "frost", cooldown: 0.4, damage: 9, icon: 6, fusion: ["shards", "snowglobe"],
    describe: () => "Brain freeze meets frozen peas: four giant snowglobes orbit you, freeze what they touch and spray ice shards outward.",
    evo: { name: "Blizzard", text: "Giant orbiting snowglobes that freeze on contact and fire shard storms." } },
  biohazard: { id: "biohazard", name: "Biohazard", element: "toxic", cooldown: 0.16, damage: 7, icon: 11, fusion: ["spraycan", "sewerbomb"],
    describe: () => "A toxic spiral spins out around you while sewer bombs rain on the crowd.",
    evo: { name: "Biohazard", text: "A spinning toxic vortex and a constant rain of sewer bombs." } },
};
export const SKILLS = { ...BASE_SKILLS, ...STRAY_DEFS } as Record<SkillId, SkillDef>;
// Packs are written in parallel; a repeated id would silently replace a skill and a repeated name confuses players.
if (import.meta.env?.DEV) { // no env when a test reads this file without a browser
  const seen = new Set<string>();
  for (const id of Object.keys(STRAY_DEFS)) if (id in BASE_SKILLS) throw Error(`skill id ${id} is used twice`);
  for (const d of Object.values(SKILLS)) { if (seen.has(d.name) && !d.fusion) throw Error(`skill name ${d.name} is used twice`); seen.add(d.name); }
}
// Ascension: the endgame form of each class signature skill, from a boss relic. One per run.
export const ASCENSIONS: Record<ClassId, { name: string; text: string }> = {
  cat: { name: "Red Carpet", text: "Eight-way piercing flash volleys, and every fourth volley a blinding camera nova." },
  bear: { name: "Moonlight Blade", text: "Every swing is a screen-wide crescent; every second swing spins and throws blade waves." },
  devil: { name: "Armageddon", text: "Hellfire becomes a meteor storm that never stops falling." },
  frog: { name: "World Tour", text: "Every pulse is a stadium-sized quake that stuns and poisons the whole street." },
  bunny: { name: "Mother Duck", text: "Four giant ducks sweep out in a turning cross, freezing everything in their path." },
  robot: { name: "Melon Mech", text: "A three-way seed stream that never stops, plus melon bombs raining from above." },
  alien: { name: "Collapse", text: "Three wells open around you at once and end in a supernova." },
  dog: { name: "Alpha", text: "Three hounds run with you, and every ball bounce explodes." },
  human: { name: "Eclipse", text: "A shadow twin throws every volley back the other way, and the clone strikes every time." },
  dragon: { name: "Elder Wyrm", text: "Three prismatic breath cones at once, half again as long." },
  zombie: { name: "Lich King", text: "Souls split on impact, the ghost limit doubles and your ghosts never fade." },
  bull: { name: "Avatar of Rage", text: "Rage never cools, and every punch launches a shockwave down the street." },
};
export const FUSIONS = (Object.keys(SKILLS) as SkillId[]).filter((id) => SKILLS[id].fusion);

// ---------------------------------------------------------------- passives
export type PassiveId = "power" | "haste" | "reach" | "nine" | "sneakers" | "magnet" | "luck" | "armor" | "regen" | "multi" | "duration" | "greed"
  | "thorns" | "overkill" | "momentum" | "frostbite" | "bounty" | "laststand" | "firststrike" | "sharpeye"
  | "highnoon" | "bushido" | "mademan" | "hellblood" | "bassboost" | "spareparts" | "deathmark" | "loyal" | "seeingred" | "undying" | "hoard" | "eventhorizon";
export type PassiveDef = { id: PassiveId; name: string; max: number; icon: number; describe: (n: number) => string; only?: ClassId };
export const PASSIVES: Record<PassiveId, PassiveDef> = {
  power: { id: "power", name: "Heavy Hitter", max: 5, icon: 20, describe: () => "+10% damage." },
  haste: { id: "haste", name: "Quick Hands", max: 5, icon: 21, describe: () => "Skills recharge 8% faster." },
  reach: { id: "reach", name: "Big Energy", max: 5, icon: 22, describe: () => "+10% area of effect." },
  nine: { id: "nine", name: "Nine Lives", max: 5, icon: 23, describe: () => "+20 max health and heal 20." },
  sneakers: { id: "sneakers", name: "Fresh Kicks", max: 5, icon: 24, describe: () => "+8% movement speed." },
  magnet: { id: "magnet", name: "Sticky Fingers", max: 5, icon: 25, describe: () => "+30% pickup range." },
  luck: { id: "luck", name: "Lucky Paw", max: 5, icon: 26, describe: () => "+10% luck: crits, drops and rarer chests." },
  armor: { id: "armor", name: "Thick Skin", max: 5, icon: 27, describe: () => "Take 1 less damage from every hit." },
  regen: { id: "regen", name: "Catnap", max: 5, icon: 28, describe: () => "Recover 0.4 health per second." },
  multi: { id: "multi", name: "Double Take", max: 3, icon: 29, describe: () => "+1 projectile for every skill that fires them." },
  duration: { id: "duration", name: "Slow Burn", max: 5, icon: 30, describe: () => "Effects last 12% longer." },
  greed: { id: "greed", name: "Pockets", max: 5, icon: 31, describe: () => "+12% XP." },
  thorns: { id: "thorns", name: "Spiked Collar", max: 5, icon: 32, describe: (n) => `Whatever hits you takes ${n * 15} damage back (grows with the wave).` },
  overkill: { id: "overkill", name: "Overkill", max: 5, icon: 33, describe: (n) => `${n * 25}% of the extra damage on a kill jumps to the nearest enemy.` },
  momentum: { id: "momentum", name: "Momentum", max: 5, icon: 34, describe: (n) => `+${n * 6}% damage while you keep moving.` },
  frostbite: { id: "frostbite", name: "Frostbite", max: 5, icon: 35, describe: (n) => `Every hit has a ${n * 3}% chance to freeze a regular enemy.` },
  bounty: { id: "bounty", name: "Bounty Hunter", max: 5, icon: 36, describe: (n) => `Elites drop chests ${n * 10}% more often; caps drop ${n * 30}% more often.` },
  laststand: { id: "laststand", name: "Last Stand", max: 5, icon: 37, describe: (n) => `Below 30% health you deal +${n * 8}% damage.` },
  firststrike: { id: "firststrike", name: "First Strike", max: 5, icon: 38, describe: (n) => `+${n * 12}% damage against enemies that are still unhurt.` },
  sharpeye: { id: "sharpeye", name: "Sharp Eye", max: 5, icon: 39, describe: (n) => `Critical hits deal +${n * 15}% more damage.` },
  // Owner 26.10.: every Stray has a passive of its very own that nobody else can find.
  highnoon: { id: "highnoon", name: "High Noon", max: 5, icon: 146, only: "cat", describe: (n) => `+${n * 4}% crit chance against enemies more than 120 px away.` },
  bushido: { id: "bushido", name: "Bushido", max: 5, icon: 140, only: "bear", describe: (n) => `Every kill within arm's reach heals ${(n * 0.25).toFixed(2)} health (kill and burn healing together: at most 2 per second).` },
  mademan: { id: "mademan", name: "Made Man", max: 5, icon: 144, only: "bunny", describe: (n) => `Frozen and slowed enemies take +${n * 4}% damage.` },
  hellblood: { id: "hellblood", name: "Hellblood", max: 5, icon: 142, only: "devil", describe: (n) => `Burning enemies take +${n * 4}% damage.` },
  bassboost: { id: "bassboost", name: "Bass Boost", max: 5, icon: 136, only: "frog", describe: (n) => `Every 4 s a bass pulse hits everything within ${60 + n * 8} px for ${n * 8} damage (grows with the wave).` },
  spareparts: { id: "spareparts", name: "Spare Parts", max: 5, icon: 139, only: "robot", describe: (n) => `Every level up repairs ${n * 3}% of your max health.` },
  deathmark: { id: "deathmark", name: "Death Mark", max: 5, icon: 147, only: "human", describe: (n) => `Marked enemies take +${n * 4}% more damage.` },
  loyal: { id: "loyal", name: "Loyal", max: 5, icon: 137, only: "dog", describe: (n) => `${n * 4}% chance to shrug off a hit completely.` },
  seeingred: { id: "seeingred", name: "Seeing Red", max: 5, icon: 145, only: "bull", describe: (n) => `Rage builds ${n * 12}% faster when you get hit.` },
  undying: { id: "undying", name: "Undying", max: 5, icon: 138, only: "zombie", describe: (n) => `Once per wave, a killing blow leaves you at ${n * 6}% health instead.` },
  hoard: { id: "hoard", name: "Hoard", max: 5, icon: 141, only: "dragon", describe: (n) => `+1% damage for every 40 caps you carry, up to +${n * 3}%.` },
  eventhorizon: { id: "eventhorizon", name: "Heavy Orbit", max: 5, icon: 143, only: "alien", describe: (n) => `Enemies within ${40 + n * 6} px of you move ${n * 5}% slower.` },
};

// ---------------------------------------------------------------- classes
// One playable character per collection species, each with its own kit.
export type ClassId = "cat" | "bear" | "bunny" | "devil" | "frog" | "robot" | "alien" | "bull" | "zombie" | "dragon" | "human" | "dog";
export const CLASS_IDS: ClassId[] = ["cat", "bear", "bunny", "devil", "frog", "robot", "human", "dog", "bull", "zombie", "dragon", "alien"];
export type ClassDef = { id: ClassId; title: string; style: string; start: SkillId; perk: string; drawback: string; hp: number; speed: number; mods: Partial<Record<string, number>> };
// Names of 24 December. Before: Alley Cat, Smoker, Mic Drop, Clown Bot, Good Boy, Alley Shade, Brawler; comments elsewhere still use those.
export const CLASSES: Record<ClassId, ClassDef> = {
  cat: { id: "cat", title: "Hotshot", style: "Ranged · Gunslinger", start: "snapshot", hp: 95, speed: 1.12, perk: "+12% speed, +10% crit chance", drawback: "-5 max health", mods: { crit: 0.1 } },
  bear: { id: "bear", title: "Ronin", style: "Melee · Blademaster", start: "katana", hp: 140, speed: 0.92, perk: "+40 max health, 2 armor, heavier knockback", drawback: "-8% speed", mods: { armor: 2, knock: 0.5 } },
  bunny: { id: "bunny", title: "The Don", style: "Summoner · Duck Boss", start: "duckarmy", hp: 100, speed: 1.05, perk: "Dash recharges 35% faster, frost skills +1 projectile", drawback: "-8% damage", mods: { dashCd: -0.35, damage: -0.08 } },
  devil: { id: "devil", title: "Backdraft", style: "Mage · Hellfire", start: "hellfire", hp: 80, speed: 1, perk: "Burning enemies heal you (up to 2 HP/s), fire +15% damage", drawback: "-20 max health", mods: { burnHeal: 1, fire: 0.15 } },
  frog: { id: "frog", title: "Brother Bass", style: "Aura · Sound Monk", start: "bassdrop", hp: 110, speed: 0.95, perk: "+20% area, poison lasts 50% longer", drawback: "-5% speed", mods: { area: 0.2, poison: 0.5 } },
  robot: { id: "robot", title: "Rattlejack", style: "Engineer · Gatling", start: "seedgun", hp: 110, speed: 1, perk: "+20% XP, and after level 60 every fourth level counts double", drawback: "Cannot regenerate health", mods: { xp: 0.2, noRegen: 1 } },
  dog: { id: "dog", title: "Underdog", style: "Companion · Pack", start: "fetch", hp: 105, speed: 1.08, perk: "Best friend: a loyal hound fights beside you all night", drawback: "-10% damage", mods: { damage: -0.1 } },
  human: { id: "human", title: "Nightshade", style: "Assassin · Marks", start: "knives", hp: 80, speed: 1.12, perk: "Backstab: +15% crit chance, crits deal x2.5", drawback: "-20 max health", mods: { crit: 0.15 } },
  dragon: { id: "dragon", title: "Wyrm", style: "Breath · Elementalist", start: "breath", hp: 115, speed: 1, perk: "Hoard: +25% caps from pickups, +10% luck", drawback: "Short breath range early on", mods: { luck: 0.1 } },
  zombie: { id: "zombie", title: "Grave Shift", style: "Necromancer · Ghost Army", start: "lantern", hp: 110, speed: 0.9, perk: "Soul Harvest: every ghost that rises heals you 1", drawback: "-10% speed", mods: {} },
  bull: { id: "bull", title: "Bareknuckle", style: "Melee · Berserker", start: "fists", hp: 150, speed: 0.95, perk: "Rage: getting hit and low health build rage, up to +60% damage and lifesteal", drawback: "-5% speed, short reach", mods: { armor: 1 } },
  alien: { id: "alien", title: "Graviton", style: "Control · Gravity", start: "singularity", hp: 90, speed: 1, perk: "Zero-G: +40% pickup range, +10% area", drawback: "-10 max health", mods: { pickup: 0.4, area: 0.1 } },
};

// ---------------------------------------------------------------- enemies
export type EnemyKind = "rat" | "roach" | "pigeon" | "chihuahua" | "hound" | "skunk" | "slinger" | "seagull" | "plaguerat" | "bandit"
  | "hypeman" | "bruiser" | "crow" | "possum" | "drone" | "catcher" | "bulldog" | "shaman" | "sniper" | "officer" | "moth"
  | "gator" | "spotlight" | "k9" | "wisp" | "ghostcat" | "mimic" | "goldrat" | "skater" | "bomber" | "tagger" | "sludge" | "lamprey" | "kettle" | "guest" | "conductor" | "nest" | "rival"
  | "ratking" | "dogcatcher" | "fatcat" | "gatorking" | "pigeonqueen" | "silverback" | "madamenine" | "scrapjaw" | "mothmother" | "landlord" | "broodmother" | "lookout" | "mortar" | "radio" | "stash"
  | "windup" | "ticker" | "yesterhound" | "dancer" | "turnback" | "gnomon" | "secondhand" | "regulator" | "winder" // the Tower's own (game/clockwork, game/winder)
  | "tollman" | "cart" | "sheep"; // rules 4 (game/newfoes)
export type EnemyDef = {
  kind: EnemyKind; name: string; hp: number; speed: number; damage: number; radius: number; xp: number; mass: number;
  flying?: boolean; boss?: boolean; structure?: boolean; phasing?: boolean;
  from?: number; weight?: number; pack?: [number, number]; blurb?: string; title?: string; // bosses: epithet under the name
};
export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  rat: { kind: "rat", name: "Sewer Rat", hp: 10, speed: 46, damage: 6, radius: 6, xp: 1, mass: 1, from: 0, weight: 5, pack: [1, 3], blurb: "Comes in numbers." },
  roach: { kind: "roach", name: "Roach Swarm", hp: 5, speed: 72, damage: 3, radius: 4, xp: 1, mass: 0.4, from: 1, weight: 2.5, pack: [4, 8], blurb: "Tiny, fast, everywhere." },
  pigeon: { kind: "pigeon", name: "Pigeon", hp: 9, speed: 62, damage: 4, radius: 5, xp: 1, flying: true, mass: 0.6, from: 1, weight: 3, pack: [2, 4], blurb: "Flies over rooftops." },
  chihuahua: { kind: "chihuahua", name: "Ankle Biter", hp: 8, speed: 74, damage: 5, radius: 5, xp: 1, mass: 0.6, from: 5, weight: 2, pack: [2, 4], blurb: "Zig-zags, lunges, never stops yapping." },
  hound: { kind: "hound", name: "Alley Hound", hp: 24, speed: 50, damage: 9, radius: 8, xp: 3, mass: 2, from: 5, weight: 2, blurb: "Stops, aims, charges, then pants. Hit it while it rests." },
  skunk: { kind: "skunk", name: "Stink Bomb", hp: 22, speed: 58, damage: 24, radius: 7, xp: 2, mass: 1, from: 3, weight: 1.2, blurb: "Explodes when close." },
  slinger: { kind: "slinger", name: "Gutter Slinger", hp: 30, speed: 36, damage: 10, radius: 7, xp: 3, mass: 1.5, from: 3, weight: 1.5, blurb: "Lobs bottles at your feet." },
  seagull: { kind: "seagull", name: "Chip Thief", hp: 18, speed: 64, damage: 9, radius: 6, xp: 2, flying: true, mass: 0.8, from: 4, weight: 1.4, pack: [1, 3], blurb: "Circles, then dives in a straight line." },
  plaguerat: { kind: "plaguerat", name: "Plague Rat", hp: 26, speed: 40, damage: 8, radius: 7, xp: 2, mass: 1.2, from: 5, weight: 1.5, blurb: "Leaves toxic puddles behind." },
  bandit: { kind: "bandit", name: "Trash Bandit", hp: 40, speed: 74, damage: 4, radius: 7, xp: 3, mass: 1.2, from: 5, weight: 0.6, blurb: "Steals your XP. Catch it to get it back with interest." },
  // Owner 27.10.: more variety between the bosses, each with something to read and dodge.
  skater: { kind: "skater", name: "Skate Punk", hp: 50, speed: 50, damage: 12, radius: 7, xp: 4, mass: 2, from: 6, weight: 1, blurb: "Marks a lane, then shreds straight down it." },
  bomber: { kind: "bomber", name: "Bomber Pigeon", hp: 24, speed: 58, damage: 12, radius: 6, xp: 3, flying: true, mass: 0.6, from: 8, weight: 1.1, pack: [1, 2], blurb: "Drops bombs where you stand. Keep moving." },
  tagger: { kind: "tagger", name: "Graffiti Tagger", hp: 45, speed: 42, damage: 4, radius: 7, xp: 4, mass: 1.5, from: 12, weight: 0.9, blurb: "Keeps its distance and tags you with paint that slows you down." },
  hypeman: { kind: "hypeman", name: "Hype Man", hp: 60, speed: 32, damage: 6, radius: 8, xp: 6, mass: 2, from: 6, weight: 0.6, blurb: "Buffs everyone around the boombox." },
  bruiser: { kind: "bruiser", name: "Bin Bruiser", hp: 140, speed: 30, damage: 18, radius: 11, xp: 10, mass: 6, from: 6, weight: 0.8, blurb: "Enrages at half health." },
  crow: { kind: "crow", name: "Murder Crow", hp: 24, speed: 50, damage: 7, radius: 6, xp: 2, flying: true, mass: 0.8, from: 7, weight: 1.2, pack: [1, 3], blurb: "Keeps distance and throws feathers." },
  possum: { kind: "possum", name: "Faker Possum", hp: 46, speed: 40, damage: 9, radius: 8, xp: 3, mass: 1.5, from: 7, weight: 1, blurb: "Plays dead once. Do not trust it." },
  drone: { kind: "drone", name: "Control Drone", hp: 40, speed: 44, damage: 8, radius: 7, xp: 4, flying: true, mass: 1, from: 8, weight: 1, blurb: "Hovers and fires three-shot bursts." },
  catcher: { kind: "catcher", name: "Dog Catcher", hp: 90, speed: 34, damage: 12, radius: 9, xp: 8, mass: 4, from: 8, weight: 0.7, blurb: "Throws nets that root you." },
  bulldog: { kind: "bulldog", name: "Bulldog Bouncer", hp: 170, speed: 34, damage: 16, radius: 11, xp: 9, mass: 7, from: 9, weight: 0.7, blurb: "Slams the ground around itself." },
  shaman: { kind: "shaman", name: "Rat Shaman", hp: 70, speed: 38, damage: 6, radius: 8, xp: 8, mass: 2, from: 10, weight: 0.5, blurb: "Summons rats and blinks away." },
  sniper: { kind: "sniper", name: "Rooftop Sniper", hp: 50, speed: 30, damage: 26, radius: 7, xp: 7, mass: 1.5, from: 11, weight: 0.5, blurb: "A red line means move." },
  officer: { kind: "officer", name: "Taser Officer", hp: 120, speed: 38, damage: 10, radius: 9, xp: 9, mass: 4, from: 11, weight: 0.7, blurb: "Riot shield, taser darts." },
  moth: { kind: "moth", name: "Lamp Moth", hp: 6, speed: 84, damage: 3, radius: 4, xp: 1, flying: true, mass: 0.3, from: 12, weight: 2, pack: [5, 9], blurb: "Drawn to your light." },
  gator: { kind: "gator", name: "Sewer Gator", hp: 220, speed: 44, damage: 24, radius: 12, xp: 12, mass: 8, from: 13, weight: 0.4, blurb: "Swims under the street and bursts up beneath you." },
  spotlight: { kind: "spotlight", name: "Spotlight Drone", hp: 90, speed: 52, damage: 18, radius: 8, xp: 9, flying: true, mass: 1.5, from: 14, weight: 0.4, blurb: "Stay in its light and the sky falls." },
  k9: { kind: "k9", name: "K9 Unit", hp: 160, speed: 42, damage: 14, radius: 10, xp: 11, mass: 5, from: 15, weight: 0.5, blurb: "Robot dog with homing missiles." },
  wisp: { kind: "wisp", name: "Neon Wisp", hp: 40, speed: 48, damage: 8, radius: 7, xp: 3, flying: true, mass: 0.8, from: 16, weight: 1, blurb: "Splits in two when popped." },
  ghostcat: { kind: "ghostcat", name: "Ghost Cat", hp: 80, speed: 56, damage: 14, radius: 8, xp: 8, phasing: true, mass: 1.5, from: 17, weight: 0.6, blurb: "Walks through walls. Hard to see." },
  mimic: { kind: "mimic", name: "Bin Mimic", hp: 150, speed: 80, damage: 20, radius: 9, xp: 12, mass: 4, from: 18, weight: 0.3, blurb: "That trash can has teeth." },
  // Only in The Depths (DEEP_ONLY below).
  sludge: { kind: "sludge", name: "Sludge", hp: 55, speed: 30, damage: 9, radius: 9, xp: 4, mass: 3, from: 4, weight: 1.6, blurb: "Leaves slime behind and splits in two." },
  // One dweller for each of the lower floors; they come through DWELLERS below, never through a wave's pool.
  kettle: { kind: "kettle", name: "Kettle Crab", hp: 95, speed: 34, damage: 14, radius: 10, xp: 7, mass: 5, blurb: "Whistles, then boils over. Break it while it whistles and it takes its neighbours along." },
  guest: { kind: "guest", name: "Drowned Guest", hp: 80, speed: 32, damage: 12, radius: 9, xp: 7, mass: 3, blurb: "Throws a wet towel and pulls you in. A dash tears you loose." },
  conductor: { kind: "conductor", name: "The Conductor", hp: 105, speed: 42, damage: 15, radius: 9, xp: 9, mass: 3, blurb: "Keeps his distance and calls a car that is no longer there. It runs over everyone on the line." },
  lamprey: { kind: "lamprey", name: "Drain Lamprey", hp: 70, speed: 46, damage: 15, radius: 8, xp: 6, mass: 3, from: 6, weight: 1, blurb: "Marks a line, shoots down it all teeth, then lies there gasping. That is your moment." },
  nest: { kind: "nest", name: "Brood Nest", hp: 240, speed: 0, damage: 0, radius: 12, xp: 14, structure: true, mass: 999, blurb: "Keeps hatching vermin until you break it." },
  // Rules 4 (game/newfoes): each a thing to do something with, not only something to shoot.
  sheep: { kind: "sheep", name: "Counted Sheep", hp: 16, speed: 46, damage: 6, radius: 7, xp: 1, mass: 1.2, from: 2, weight: 1.3, pack: [4, 6], blurb: "They come in single file. Take the one in front, and the whole line stops to see who is next." },
  cart: { kind: "cart", name: "Runaway Cart", hp: 80, speed: 38, damage: 15, radius: 9, xp: 5, mass: 4, from: 7, weight: 0.8, blurb: "Marks its lane and rolls. Hit it hard while it does, and it goes back through its friends." },
  tollman: { kind: "tollman", name: "Toll Collector", hp: 75, speed: 34, damage: 8, radius: 8, xp: 6, mass: 2.5, from: 9, weight: 0.6, blurb: "Puts a barrier across your way. Dash over it for nothing, or walk through it and pay." },
  goldrat: { kind: "goldrat", name: "Golden Rat", hp: 220, speed: 74, damage: 0, radius: 7, xp: 30, mass: 2 },
  ratking: { kind: "ratking", name: "Big Cheese", title: "The Rat King", hp: 1000, speed: 34, damage: 22, radius: 30, xp: 120, boss: true, mass: 40 },
  dogcatcher: { kind: "dogcatcher", name: "The Dogcatcher", title: "Animal Control, still on the clock", hp: 2200, speed: 38, damage: 28, radius: 20, xp: 220, boss: true, mass: 40 },
  fatcat: { kind: "fatcat", name: "Chairman Fatcat", title: "Owner of the Night", hp: 4500, speed: 30, damage: 32, radius: 26, xp: 400, boss: true, mass: 60 },
  gatorking: { kind: "gatorking", name: "Gnasher", title: "The Sewer King", hp: 8000, speed: 40, damage: 36, radius: 26, xp: 600, boss: true, mass: 60 },
  // Owner 26.10.: a boss every five waves up to wave 50, each its own.
  pigeonqueen: { kind: "pigeonqueen", name: "Duchess Coo", title: "Queen of the Rooftops", hp: 11000, speed: 50, damage: 36, radius: 26, xp: 700, boss: true, flying: true, mass: 50 },
  silverback: { kind: "silverback", name: "Sergeant Silverback", title: "Riot Squad", hp: 14000, speed: 40, damage: 40, radius: 30, xp: 800, boss: true, mass: 80 },
  madamenine: { kind: "madamenine", name: "Madame Nine", title: "The Ghost Cat", hp: 17000, speed: 46, damage: 40, radius: 24, xp: 900, boss: true, mass: 50 },
  scrapjaw: { kind: "scrapjaw", name: "Scrapjaw", title: "Junkyard Titan", hp: 20000, speed: 32, damage: 44, radius: 32, xp: 1000, boss: true, mass: 100 },
  mothmother: { kind: "mothmother", name: "Mother Moth", title: "The Lamp Eater", hp: 23000, speed: 44, damage: 44, radius: 28, xp: 1100, boss: true, flying: true, mass: 60 },
  landlord: { kind: "landlord", name: "The Landlord", title: "Owner of the City", hp: 27000, speed: 36, damage: 50, radius: 30, xp: 1500, boss: true, mass: 120 },
  // Lives only in The Depths; its health there follows the place in the dive (dive.slotHp).
  broodmother: { kind: "broodmother", name: "Mother Murk", title: "The First Nest", hp: 15000, speed: 34, damage: 40, radius: 28, xp: 900, boss: true, mass: 110 },
  lookout: { kind: "lookout", name: "Lookout Tower", hp: 420, speed: 0, damage: 10, radius: 12, xp: 15, structure: true, mass: 999 },
  mortar: { kind: "mortar", name: "Mortar Rig", hp: 520, speed: 0, damage: 20, radius: 12, xp: 15, structure: true, mass: 999 },
  radio: { kind: "radio", name: "Pirate Radio", hp: 900, speed: 0, damage: 0, radius: 12, xp: 30, structure: true, mass: 999 },
  rival: { kind: "rival", name: "A rival Waker", hp: 1000, speed: 62, damage: 20, radius: 11, xp: 60, boss: true, mass: 20 }, // game/rivals
  stash: { kind: "stash", name: "Gang Stash", hp: 700, speed: 0, damage: 0, radius: 14, xp: 25, structure: true, mass: 999 },
  // Only in the Tower (game/clockwork says from which floor on). Without `from`, so no wave ever rolls one.
  windup: { kind: "windup", name: "Wind-Up Mouse", hp: 9, speed: 88, damage: 5, radius: 5, xp: 1, mass: 0.6, blurb: "Quick until its spring runs down. Then it lies there and takes double." },
  ticker: { kind: "ticker", name: "Tin Sentry", hp: 28, speed: 150, damage: 9, radius: 7, xp: 3, mass: 2, blurb: "Moves on the second and never in between. Every fourth one is the bayonet." },
  yesterhound: { kind: "yesterhound", name: "Yesterhound", hp: 34, speed: 78, damage: 9, radius: 8, xp: 4, mass: 2, blurb: "Hunts whoever you were. Somebody in its teeth counts for nothing." },
  dancer: { kind: "dancer", name: "Music-Box Dancer", hp: 26, speed: 104, damage: 10, radius: 6, xp: 3, mass: 1, blurb: "Dances only while you stand still." },
  turnback: { kind: "turnback", name: "Turnback", hp: 38, speed: 42, damage: 9, radius: 8, xp: 4, mass: 1.8, blurb: "Falls, then winds itself back. Step on it before it is done." },
  gnomon: { kind: "gnomon", name: "Gnomon", hp: 64, speed: 26, damage: 10, radius: 9, xp: 6, mass: 5, blurb: "Its long shadow points where the big hand points. It is cold in there." },
  secondhand: { kind: "secondhand", name: "Second-Hand Dealer", hp: 34, speed: 82, damage: 3, radius: 6, xp: 5, mass: 1.2, blurb: "Takes seconds out of your stroke. Catch it and you get them back." },
  regulator: { kind: "regulator", name: "The Regulator", hp: 20, speed: 15, damage: 12, radius: 10, xp: 14, mass: 20, blurb: "While it stands, the hours of the dial strike with every beat. Bring it down and it stays down." },
  winder: { kind: "winder", name: "Perpetua", title: "Winds it up every night", hp: 25000, speed: 34, damage: 44, radius: 28, xp: 1200, boss: true, mass: 90 },
};
/** Who lives only in the Tower: the clockwork, and the keeper of the twelfth stroke. */
export const TOWER_ONLY: EnemyKind[] = ["windup", "ticker", "yesterhound", "dancer", "turnback", "gnomon", "secondhand", "regulator", "winder"];
/** Bosses that live only in The Depths. */
export const DEPTHS_ONLY: EnemyKind[] = ["broodmother"];
export const BOSS_CYCLE: EnemyKind[] = ["ratking", "dogcatcher", "fatcat", "gatorking", "pigeonqueen", "silverback", "madamenine", "scrapjaw", "mothmother", "landlord"];

// ---------------------------------------------------------------- waves
// Endless: every wave unlocks new enemies, raises density and every fifth wave brings a boss.
export type WaveDef = { pool: [EnemyKind, number][]; rate: number; cap: number; boss?: EnemyKind; bossTier: number; elite: number; fresh: EnemyKind[]; event?: NightEvent };
// Late nights: no new street types arrive after wave 19, so from wave 21 every other regular wave bends the spawn
// mix with a night event. Picked from the wave number alone, so replays and the bench agree.
export type NightEvent = { id: "swarm" | "elite" | "airraid" | "heavy" | "haunt"; name: string; blurb: string };
export const NIGHT_EVENTS: NightEvent[] = [
  { id: "swarm", name: "Swarm Night", blurb: "Everything small and fast comes at once" },
  { id: "heavy", name: "Heavy Hitters", blurb: "The big ones walk the streets tonight" },
  { id: "airraid", name: "Air Raid", blurb: "The sky fills with wings" },
  { id: "elite", name: "Hard Cases", blurb: "Fewer of them, all of them elite" },
  { id: "haunt", name: "The Haunting", blurb: "The dead walk with the night" },
];
const HAUNTED: EnemyKind[] = ["wisp", "ghostcat", "moth", "possum", "crow"];
export const WAVE_SECONDS = 60;
// The Depths (owner 21.12.): birds and drones stay up in the open air; the sewer crowd turns up more often.
// The wave curve (rate, cap, elites, bosses) is the city's own.
const SKY_ONLY = new Set<string>(["pigeon", "seagull", "bomber", "crow", "drone", "spotlight", "skater", "cart"]);
const DEEP_ONLY = new Set<string>(["sludge", "lamprey"]);
/** Who lives on which floor of The Depths (floor % 5), on top of the usual crowd. */
export const DWELLERS: (EnemyKind | null)[] = [null, null, "kettle", "guest", "conductor"];
const SEWER_KIN = new Set<string>(["rat", "roach", "plaguerat", "gator", "moth", "wisp", "ghostcat", "possum", "mimic"]);
/** The Tower: no water, no bins and no road up there; whatever flies or haunts turns up more often. */
const NOT_UP = new Set<string>(["gator", "mimic", "bandit", "skater", "sludge", "lamprey", "cart"]), TOWER_KIN = new Set<string>(["pigeon", "crow", "moth", "drone", "spotlight", "wisp", "ghostcat", "bomber"]);
/** Who came later: nights under older rules never meet them, so their dice fall as they did. */
export const LATER: Partial<Record<EnemyKind, number>> = { tollman: 4, cart: 4, sheep: 4 };
/** `free`: whether no keeper comes on this wave; without it, as the row of five says (rules 4 has a row of its own, game/keeperplan). */
export function waveDef(w: number, stage: "city" | "depths" | "tower" = "city", free?: boolean, rules = 3): WaveDef {
  const pool: [EnemyKind, number][] = [];
  const fresh: EnemyKind[] = [];
  for (const def of Object.values(ENEMIES)) {
    if (def.from === undefined || def.from > w || (LATER[def.kind] ?? 0) > rules) continue;
    if (stage === "tower" ? NOT_UP.has(def.kind) : stage === "depths" ? SKY_ONLY.has(def.kind) : DEEP_ONLY.has(def.kind)) continue;
    const age = w - def.from;
    if (age === 0) fresh.push(def.kind);
    // New arrivals are featured, early fodder slowly thins out.
    let weight = def.weight ?? 1;
    if (age < 2) weight *= 1.8;
    if ((def.kind === "rat" || def.kind === "pigeon") && w > 6) weight *= Math.max(0.35, 1 - (w - 6) * 0.06);
    if (stage === "depths" ? SEWER_KIN.has(def.kind) : stage === "tower" && TOWER_KIN.has(def.kind)) weight *= 1.6;
    pool.push([def.kind, weight]);
  }
  const bossIndex = (w + 1) % 5 === 0 ? (w + 1) / 5 - 1 : -1;
  let rate = (1.2 + w * 0.5 + Math.max(0, w - 15) * 0.2) * (1 + Math.max(0, w - 10) * 0.08);
  let elite = Math.min(0.15, w * 0.006);
  const event = w >= 20 && (free ?? bossIndex < 0) && w % 2 === 0 ? NIGHT_EVENTS[(w / 2 - 10) % NIGHT_EVENTS.length] : undefined;
  if (event) {
    const boost = (pick: (d: EnemyDef) => boolean, k: number) => { for (const e of pool) if (pick(ENEMIES[e[0]])) e[1] *= k; };
    if (event.id === "swarm") { boost((d) => d.hp <= 26, 4); rate *= 1.5; elite *= 0.5; }
    else if (event.id === "heavy") { boost((d) => d.hp >= 120, 4); rate *= 0.8; }
    else if (event.id === "airraid") boost((d) => !!d.flying, 5);
    else if (event.id === "elite") { rate *= 0.55; elite = 0.5; }
    else boost((d) => HAUNTED.includes(d.kind), 4);
  }
  return {
    pool,
    rate,
    cap: Math.min(440, 40 + w * 24),
    boss: bossIndex >= 0 ? BOSS_CYCLE[bossIndex % BOSS_CYCLE.length] : undefined,
    bossTier: bossIndex >= 0 ? Math.floor(bossIndex / BOSS_CYCLE.length) : 0,
    elite,
    fresh,
    event,
  };
}

// ---------------------------------------------------------------- gear
export type Slot = "hat" | "shades" | "jacket" | "kicks" | "charm" | "gadget";
export const SLOTS: Slot[] = ["hat", "shades", "jacket", "kicks", "charm", "gadget"];
export type Rarity = "common" | "uncommon" | "rare" | "epic" | "legendary";
export const RARITIES: Rarity[] = ["common", "uncommon", "rare", "epic", "legendary"];
export const RARITY_COLOR: Record<Rarity, string> = { common: "#c8c4b8", uncommon: "#7ee08a", rare: "#6ab4ff", epic: "#c38cff", legendary: "#ffb84a" };
export type Stat = "damage" | "haste" | "area" | "maxhp" | "speed" | "pickup" | "luck" | "armor" | "regen" | "crit" | "xp" | "elemental";
export const STAT_LABEL: Record<Stat, string> = { damage: "Damage", haste: "Cooldown", area: "Area", maxhp: "Max health", speed: "Speed", pickup: "Pickup", luck: "Luck", armor: "Armor", regen: "Regen", crit: "Crit", xp: "XP", elemental: "Element damage" };
export const SLOT_STATS: Record<Slot, Stat[]> = {
  hat: ["maxhp", "armor", "xp", "luck"],
  shades: ["crit", "damage", "luck", "elemental"],
  jacket: ["maxhp", "armor", "regen", "area"],
  kicks: ["speed", "pickup", "haste", "regen"],
  charm: ["luck", "xp", "elemental", "crit"],
  gadget: ["haste", "area", "damage", "elemental"],
};
export const SLOT_NAMES: Record<Slot, string[]> = {
  hat: ["Snapback", "Beanie", "Bucket Hat", "Trucker Cap", "Bandana", "Crown"],
  shades: ["Aviators", "Round Specs", "Visor", "Night Goggles", "Cat Eyes", "Monocle"],
  jacket: ["Hoodie", "Bomber", "Tux Jacket", "Raincoat", "Varsity", "Puffer"],
  kicks: ["High-tops", "Slides", "Runners", "Boots", "Skate Shoes", "Platforms"],
  charm: ["Lucky Coin", "Rubber Duck", "Fish Bone", "Dice", "Bell Collar", "Four Leaf"],
  gadget: ["Walkman", "Polaroid", "Pager", "Lighter", "Spray Nozzle", "Pocket Radio"],
};
