// How the people of the open world look: one hand-made outfit for everybody in data/folk.ts, in the same slots and with the
// same painter as the players' own figures (gfx/walker). Old people stoop a little, children are built small, and whoever
// works wears an apron. What they do is in data/folk.ts, how they move while they do it in gfx/folkart.ts.
import type { FolkId } from "../data/folk";
import type { NpcId } from "../data/npcs";
import type { Appearance, Archetype } from "./avatar";
import type { Look } from "./walker_parts";

type Row = [kind: Archetype, colors: string, layers: string];
// fur hair skin eyes, then top trousers shoes accent
const ROWS: Record<FolkId, Row> = {
  // ---- The Cold Store
  gasket: ["round", "#7a5a48 #b8b8c8 #d8976a #e8a030 #5a5f78 #d8742a #3a3a44 #f0c040", "hair:buzz headwear:ushanka top:overalls shoes:rubber face:tache brows:thick mouth:flat hands:gloves build:stout"],
  cardigan: ["longear", "#e8d8c0 #8a5a34 #f4c8a8 #8a3a2a #b83a4a #4a3a4a #6a4430 #f0c878", "hair:braid top:sweater pants:flares shoes:boots neck:scarf eyes:happy apron:yes build:stout"],
  halvard: ["wolf", "#b8c4d8 #e4e8f4 #e8c8b8 #58b8f0 #2a3a7a #24284a #e8e4dc #c8d8f0", "hair:slick top:tux pants:leather shoes:loafers neck:longscarf eyes:sleepy brows:flat stance:hip build:tall"],
  // ---- Blossom Springs
  pumice: ["longear", "#f0e4dc #e88aa8 #f6d4c4 #8a3a2a #e88aa8 #e8e0d4 #6a4430 #ffffff", "hair:bob headwear:turban top:kimono pants:hakama shoes:geta brows:flat mouth:flat build:slim"],
  plum: ["whiskered", "#c8a8d8 #e8e4dc #f6d4c4 #8a5ae0 #8a3a7a #3a2a4a #6a4430 #ffd0e0", "hair:bun top:dress pants:leather shoes:loafers neck:shawl face:specs eyes:happy brows:none stoop:yes build:old"],
  quince: ["round", "#a8a8b0 #e8e4dc #e8b490 #3ad070 #4a7a4a #4a4438 #4a3a30 #d8c060", "hair:none headwear:flatcap top:sweater shoes:loafers face:beard brows:thick mouth:flat stoop:yes build:old"],
  // ---- Nine Lives Cemetery
  digby: ["round", "#8a6a4a #6a6a72 #d8976a #e8b84a #4a6450 #3c3a30 #2a2a2a #c8b070", "hair:none headwear:flatcap top:longcoat pants:cargo shoes:rubber face:tache eyes:sleepy brows:thick build:broad"],
  wendell: ["smooth", "#e8c09a #8a5a34 #e8c09a #3a6ad8 #6a86b8 #3a3a4a #3a2a24 #e0a050", "hair:bob top:sweater shoes:loafers neck:tie face:specs brows:worried build:slim"],
  tallow: ["longear", "#c8b8a0 #3a2420 #e8b490 #ffb45a #34304a #24222e #1a1a20 #ffb45a", "hair:long headwear:topper top:longcoat pants:leather shoes:boots neck:longscarf eyes:sleepy build:tall"],
  // ---- Whispering woods
  hush: ["longear", "#9a8a78 #e4dccc #e8b490 #8ac8a0 #3a6a54 #4a4034 #5a3a24 #c8e08a", "hair:long top:cloak shoes:boots face:beard eyes:sleepy brows:thick stoop:yes build:old"],
  acorn: ["dog", "#c88a4a #8a4a24 #f2c09a #2e8a4a #b8402a #5a5a3a #5a3a24 #7ac85a", "hair:spikes headwear:sprout top:flannel pants:cargo shoes:boots mouth:grin face:freckles build:small"],
  // ---- The Heights
  nana: ["whiskered", "#d8d0d8 #f0ece4 #f4c8a8 #3a6ad8 #e84a7a #3a3a6a #ece4d0 #5af0ff", "hair:braid headwear:helmet top:varsity pants:track shoes:hightops face:specs eyes:happy mouth:grin hands:fingerless stance:hip build:old"],
  scuff: ["whiskered", "#e8a840 #c83a3a #f2c09a #3ad070 #3a6ad0 #2e3446 #e8443a #ff7a3a", "hair:spikes headwear:headband top:tee pants:shorts shoes:sneakers face:bandaid mouth:grin brows:angry build:small stance:ready"],
  drizzle: ["whiskered", "#e8c890 #6a4ac8 #f6d4c4 #c39bff #7a7aa0 #2e2e40 #ece4d0 #c39bff", "hair:wavy headwear:beret top:overalls pants:ripped shoes:hightops neck:scarf back:satchel eyes:sleepy face:freckles"],
  // ---- Moon Meadows
  barley: ["smooth", "#c89a6a #e8b850 #c89a6a #2e8a4a #e8e4dc #3a5a9a #6a4430 #d84a3a", "hair:none headwear:strawhat top:overalls shoes:boots eyes:sleepy mouth:straw face:tache build:tall"],
  rusk: ["smooth", "#c89a6a #e8b850 #c89a6a #2e8a4a #a83a30 #8a8a98 #6a4430 #e8e4dc", "hair:buzz headwear:bandana top:flannel shoes:boots brows:angry mouth:flat face:beard apron:leather stance:crossed build:stout"],
  // ---- the beach
  marmalade: ["whiskered", "#e88a3a #e88a3a #d8976a #3a6ad0 #e8e4dc #2d3a6a #ece4d0 #4a8af0", "hair:none headwear:captain top:tank pants:shorts shoes:slides neck:bandana face:beard eyes:happy mouth:grin stance:hip build:stout"],
  urchin: ["whiskered", "#f0b060 #8a4a2a #c98a62 #3ad8c0 #5ac8c8 #e8c040 #e8a878 #ff7a5a", "hair:ponytail headwear:bandana top:tank pants:shorts shoes:slides mouth:grin face:nose build:small stance:hip"],
  quill: ["owl", "#8ab0a8 #e8e4dc #e8b490 #e8b84a #7a4a7a #2a2a3a #4a3a30 #f0d8a0", "hair:wavy top:tux pants:leather shoes:loafers neck:scarf face:monocle brows:worried mouth:pout build:slim"],
  // ---- the marsh
  nettle: ["imp", "#4a7a3a #3a6a3a #a8d8a0 #c8ff6a #5a2a7a #3a2a3a #2a2420 #c8ff6a", "hair:wavy headwear:witch top:dress pants:leather shoes:combat eyes:slit brows:raised mouth:smirk stance:hip build:tall"],
  wader: ["round", "#a88a6a #5a3a24 #c98a62 #e8a030 #e8c040 #6a7a3a #3a5a4a #e86a3a", "hair:bun top:overalls shoes:rubber neck:bandana brows:flat build:athletic hands:gloves"],
  gulp: ["frog", "#5a9a7a #f0ece4 #a8d8a0 #e8b84a #2c2a40 #24222e #101016 #e0403a", "hair:long top:tux pants:leather shoes:loafers brows:angry mouth:wide eyes:sleepy build:stout"],
  tansy: ["whiskered", "#8a8a98 #e4e0ec #e8b490 #ffd88a #5a4a7a #3a3444 #2a2430 #ffd88a", "hair:bun top:cloak shoes:boots neck:shawl face:scar eyes:sleepy mouth:flat stoop:yes build:old"],
  barrow: ["raccoon", "#9a8290 #5a4a5a #e8b490 #5ac8a0 #a85a2a #4a4a54 #3a2a24 #5ac8a0", "hair:wolfcut headwear:flatcap top:flannel pants:cargo shoes:boots neck:scarf eyes:happy mouth:grin build:broad"],
  // ---- Night Plaza
  olive: ["whiskered", "#8a8a98 #3a3448 #f2c09a #3ad070 #3aa05a #4a3a8a #e8443a #ffd25c", "hair:twintails top:sweater pants:skirt shoes:hightops face:specs mouth:smirk build:small"],
  bram: ["round", "#6a5a50 #b8b8c8 #c98a62 #e8a030 #8a5230 #3a3a4a #2a2420 #e0c890", "hair:none headwear:flatcap top:longcoat shoes:boots neck:scarf face:beard eyes:sleepy brows:thick stoop:yes build:old"],
  posy: ["longear", "#c8a080 #7a2a3a #f4c8a8 #8a3a2a #d84a6a #2a2430 #3a2430 #ffd0a0", "hair:ponytail top:sweater pants:flares shoes:loafers neck:bow eyes:happy apron:yes stance:hip build:slim"],
  basil: ["smooth", "#f0c8a0 #d8702a #f0c8a0 #2e8a4a #5a3ab0 #2a2430 #ece4d0 #ff7a5a", "hair:pomp top:tux pants:leather shoes:hightops brows:raised mouth:grin stance:hip build:tall"],
  button: ["round", "#c89a6a #6a4a2a #f2c09a #5af0d0 #e84a5a #3a5a9a #ece4d0 #5af0ff", "hair:bob headwear:clip top:overalls shoes:slides eyes:star mouth:open build:small"],
  mumbles: ["frog", "#acd04a #6a4a2a #d8976a #e8a030 #c8602a #3a5a8a #ece4d0 #f0c040", "hair:wavy headwear:bucket top:flannel pants:ripped shoes:hightops eyes:sleepy mouth:straw build:slim"],
  tank: ["bull", "#6a4a3a #3a2420 #c98a62 #f04858 #8a3a3a #3a3a34 #2a2420 #d8c8a0", "hair:mohawk top:leather pants:cargo shoes:combat brows:thick mouth:flat face:scar stance:crossed build:broad"],
  nacho: ["whiskered", "#d86a8a #f08ab0 #f4c8a8 #e8b84a #e8c040 #3a5a9a #e8443a #5af0ff", "hair:spikes headwear:goggles top:tee pants:shorts shoes:runners mouth:fang brows:angry build:small stance:ready"],
  dizzy: ["whiskered", "#78d2ad #2a9a80 #f2c09a #3ad070 #3a8a5a #c8b48a #ece4d0 #ff7a3a", "hair:wolfcut headwear:headband top:bomber pants:cargo shoes:hightops neck:bandana back:backpack mouth:grin stance:ready"],
  poppet: ["longear", "#f0e8e0 #f08ab0 #f8dccc #8a5ae0 #a87ae8 #e8e0d4 #e8a878 #ffd0e0", "hair:drills headwear:flowers top:dress pants:leather shoes:loafers build:small"],
  fennel: ["dog", "#a87a5a #5a3a2a #e8b490 #2e8a4a #4a7a9a #3a3a4a #ece4d0 #e8d8b0", "hair:emo top:hoodie shoes:sneakers eyes:tired brows:worried apron:yes"],
  // ---- the market
  gravy: ["round", "#f0d8b0 #8a5a3a #f2c09a #e8a030 #3a4a8a #2e3446 #6a4430 #e84a5a", "hair:buzz headwear:bandana top:kimono pants:joggers shoes:geta face:tache eyes:happy mouth:grin apron:yes build:stout"],
  mortimer: ["smooth", "#e0b890 #a8a4b4 #e0b890 #2e8a4a #5a7a4a #4a4438 #3a2a24 #e0b050", "hair:afro top:longcoat pants:cargo shoes:boots neck:scarf face:specs brows:worried mouth:flat build:tall"],
  dot: ["whiskered", "#e8d0b8 #b8b0b8 #f4c8a8 #8a3a2a #d8583a #3a3a6a #5a3a30 #ffd88a", "hair:bob top:dress pants:leather shoes:boots neck:shawl brows:angry mouth:pout stoop:yes build:old"],
  lulu: ["longear", "#ebe8f2 #d83a4a #f8dccc #e03a9a #d83a9a #4a3a7a #2a2430 #ff4fd8", "hair:bob top:leather pants:skirt shoes:boots face:aviators mouth:lips stance:hip build:slim"],
  sable: ["wolf", "#3a3a48 #1c1a28 #d8a078 #c39bff #e8e4dc #2a2838 #101016 #c39bff", "hair:hime top:tux pants:leather shoes:loafers face:specs eyes:sleepy mouth:flat brows:flat stance:crossed build:tall"],
  kettle: ["round", "#5a8ad8 #3a4a9a #d8976a #e8b84a #c86a2a #5a4a3a #3a3a44 #f0c850", "hair:mohawk top:wraps pants:cargo shoes:boots brows:thick mouth:grin hands:fingerless build:broad"],
  // ---- the workshop
  fuse: ["whiskered", "#e8e4dc #e8443a #f4c8a8 #8cf05a #ee8a2a #3a3a4a #2a2420 #8cf05a", "hair:spikes headwear:goggles top:tee pants:cargo shoes:combat brows:none mouth:grin face:freckles hands:gloves build:small apron:leather"],
  odessa: ["smooth", "#8a5a40 #1a1a24 #8a5a40 #e8a030 #d8c090 #4a6a8a #4a3a2a #e86a3a", "hair:dreads headwear:bandana top:overalls shoes:boots brows:flat stance:hip build:athletic"],
  // ---- the canal
  skiff: ["whiskered", "#d8b8a0 #8a4a30 #f2c09a #3a6ad8 #4a7ac8 #e8e4dc #e8c040 #ff9a6a", "hair:bun top:sweater pants:shorts shoes:rubber neck:bandana eyes:happy stance:hip"],
  marlowe: ["longear", "#8a6a9a #3a2420 #e8b490 #c39bff #a07a4a #3a3a4a #2a2420 #e0c890", "hair:slick headwear:fedora top:longcoat shoes:loafers neck:tie eyes:sleepy stance:pockets build:tall"],
  rook: ["owl", "#5f6678 #3a4a8a #d8976a #e8b84a #2d3f7a #24263a #101016 #ffd25c", "hair:undercut headwear:cap top:bomber pants:cargo shoes:combat brows:thick mouth:flat build:broad"],
  // ---- the hall
  rascal: ["raccoon", "#c87a5a #8a5a3a #f2c09a #e8a030 #6a3a9a #2e3446 #ece4d0 #f0c040", "hair:wolfcut top:hoodie shoes:sneakers neck:bandana mouth:smirk"],
};
const BASE: Record<string, string> = { eyes: "big", brows: "flat", mouth: "smile", hair: "none", headwear: "none", face: "none", top: "hoodie", pants: "jeans", shoes: "sneakers", back: "none", held: "none", neck: "none", hands: "none", build: "slim", stance: "own" };
/** Those who run the services: they are at their counter every night, so they are dressed to be known from afar. */
const KEEPERS: Record<NpcId, Row> = {
  merchant: ["longear", "#f0e4d8 #b8324a #c98a62 #3ad070 #e8b040 #4a2a4a #6a3a34 #3ad8c0", "hair:bun headwear:none top:kimono pants:hakama shoes:geta neck:shawl eyes:big brows:raised mouth:lips apron:yes stance:hip build:stout"],
  fixer: ["robot", "#5a6480 #3ad8c0 #a8b4c8 #5af0a0 #3a3450 #24222e #1a1a20 #8cf05a", "hair:none headwear:fedora top:longcoat pants:leather shoes:loafers neck:scarf face:visor brows:none mouth:flat hands:gloves stance:pockets build:tall"],
  barber: ["smooth", "#b0744e #ff4fa0 #b0744e #58b8f0 #f0ece4 #2a2430 #101016 #8a5ae0", "hair:hime top:tux pants:leather shoes:loafers neck:bow eyes:sharp brows:raised mouth:lips stance:hip build:athletic"],
  gatekeeper: ["bull", "#5a4a4a #b8b8c8 #a8684a #e8a030 #5a5f78 #3a3438 #2a2420 #e8783a", "hair:mohawk top:leather pants:armor shoes:combat neck:collar face:beard eyes:tired brows:cut mouth:flat hands:gloves stance:crossed build:broad"],
  curator: ["frog", "#6ab070 #f0ece4 #b8d89a #e8b84a #6a2a4a #2a2438 #3a2a24 #f0c860", "hair:slick top:tux pants:leather shoes:loafers neck:tie face:monocle brows:thick mouth:wide stance:easy build:tall"],
  tinker: ["dragon", "#d8582a #f0a030 #c98a62 #ffd84a #3a3a4a #4a3a34 #2a2420 #5af0ff", "hair:spikes headwear:goggles top:tank pants:cargo shoes:boots eyes:slit brows:angry mouth:fang hands:gloves apron:leather stance:hip build:athletic"],
  banker: ["smooth", "#8ad0b8 #e8e4f4 #8ad0b8 #1a1a24 #3a2a6a #24203a #101016 #f0c860", "hair:slick top:tux pants:leather shoes:loafers neck:bow eyes:dark brows:none mouth:flat hands:gloves stance:crossed build:slim"],
};
export const dress = (rows: Record<string, Row>) => Object.fromEntries(Object.entries(rows).map(([id, [archetype, cols, layers]]) => {
  const [fur, hair, skin, eyes, top, pants, shoes, accent] = cols.split(" "), l = { ...BASE }; for (const x of layers.split(" ")) { const [k, v] = x.split(":"); l[k] = v; }
  return [id, { archetype, colors: { fur, hair, skin, eyes, top, pants, shoes, accent }, layers: l }];
}));
export const FOLK_LOOKS = dress(ROWS) as unknown as Record<FolkId, Look>;
export const NPC_LOOKS = dress(KEEPERS) as unknown as Record<NpcId, Appearance>;
