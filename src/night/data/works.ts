// Works: something small that ticks, breathes or glows, set into a piece of gear by Kiln. One kind from each world: clockwork
// from the Tower, tidework from the Depths, neonwork from up top. Whoever wears all three hears the Thirteenth Hour.
// Tollwork: six pieces nobody sells. Every one of them needs all three worlds, and a stroke of the bell for its drawing.
import type { MatId } from "./materials";
import type { Slot } from "./content";

export type WorksId = "clock" | "tide" | "neon";
export const WORKS_IDS: WorksId[] = ["clock", "tide", "neon"];
export type WorksDef = { id: WorksId; name: string; mat: MatId; color: string; does: string; more: string; src: string };
export const WORKS: Record<WorksId, WorksDef> = {
  clock: { id: "clock", name: "Clockwork", mat: "cog", color: "#ffcf6a", does: "Every 13 seconds it strikes everything around you.", more: "Wider and harder with every piece", src: "clockwork" },
  tide: { id: "tide", name: "Tidework", mat: "pearl", color: "#8ff0c8", does: "A hit you take washes the crowd off you.", more: "Ready again sooner with every piece", src: "tidework" },
  neon: { id: "neon", name: "Neonwork", mat: "neon", color: "#ff6ae0", does: "A dash leaves a tube of light behind, and it bursts.", more: "Bigger and more often with every piece", src: "neonwork" },
};
/** All three kinds worn at once. */
export const HOUR = { name: "The Thirteenth Hour", color: "#fff0b8", does: "Wear all three works: the strike grows, stops the crowd for a breath and calls everything on the ground to you." };
/** Damage meter: what the works are called there. */
export const WORKS_SRC: Record<string, string> = { clockwork: "Clockwork", tidework: "Tidework", neonwork: "Neonwork" };

export type Tollwork = { slot: Slot; name: string; defId: string; stroke: number; line: string };
export const TOLLWORK: Record<Slot, Tollwork> = {
  hat: { slot: "hat", name: "Belfry Hat", defId: "hat.belfry-hat", stroke: 5, line: "Room for one bell and two pigeons." },
  shades: { slot: "shades", name: "Moth Lenses", defId: "shades.moth-lenses", stroke: 8, line: "Everything shines a little. That is the trouble." },
  jacket: { slot: "jacket", name: "Toll Coat", defId: "jacket.toll-coat", stroke: 3, line: "Thirteen pockets. He only ever filled them." },
  kicks: { slot: "kicks", name: "Quiet Boots", defId: "kicks.quiet-boots", stroke: 2, line: "Evidence. Never missed." },
  charm: { slot: "charm", name: "Loaded Thirteen", defId: "charm.loaded-thirteen", stroke: 1, line: "A die with one more side than it admits." },
  gadget: { slot: "gadget", name: "Tram Bell", defId: "gadget.tram-bell", stroke: 7, line: "Swallowed once. Rinsed twice." },
};
export const isTollwork = (defId: string) => Object.values(TOLLWORK).some((t) => t.defId === defId);
