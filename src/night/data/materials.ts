// Crafting materials. Found during runs as pickups; only an extraction secures them (like items).
export type MatId = "scrap" | "wire" | "neon" | "core" | "pearl" | "cog";
export const MAT_IDS: MatId[] = ["scrap", "wire", "neon", "core", "pearl", "cog"];
export type MatDef = { id: MatId; name: string; color: string; blurb: string };
export const MATERIALS: Record<MatId, MatDef> = {
  scrap: { id: "scrap", name: "Scrap", color: "#a8acb8", blurb: "Bent metal from crates, bins and regular enemies." },
  wire: { id: "wire", name: "Copper Wire", color: "#e8904a", blurb: "Pulled from elite enemies." },
  neon: { id: "neon", name: "Neon Tube", color: "#ff4fd8", blurb: "From elites after wave 6, and from bosses." },
  core: { id: "core", name: "Boss Core", color: "#8a4aff", blurb: "One per boss. Needed for the best upgrades." },
  pearl: { id: "pearl", name: "Sewer Pearl", color: "#8ff0c8", blurb: "Only in The Depths, from elites and bosses down there. Reforges gear, and makes tidework." },
  cog: { id: "cog", name: "Brass Cog", color: "#ffcf6a", blurb: "Only in the Tower, from its keepers and behind some of its stairs. Kiln builds clockwork from them." },
};
export type Mats = Record<MatId, number>;
export const noMats = (): Mats => ({ scrap: 0, wire: 0, neon: 0, core: 0, pearl: 0, cog: 0 });
