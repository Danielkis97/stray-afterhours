// The places behind the pick cards, built and rendered in Blender (art/cards): one per element, 100x86 game pixels.
// Until the strip is decoded, and for scenes that are not in it, the painted skies of gfx/cards stand in.
import stripUrl from "./cardart/scenes.png?inline";
import names from "./cardart/scenes.json";

const LIST = names as string[];
let strip: HTMLImageElement | null = null;
export async function loadCardArt() { if (!LIST.length) return; const i = new Image(); i.src = stripUrl; await i.decode(); strip = i; }
export const cardArtReady = () => !LIST.length || !!strip;
export function backdrop(scene: string): HTMLCanvasElement | null {
  const i = LIST.indexOf(scene);
  if (!strip || i < 0) return null;
  const c = document.createElement("canvas"); c.width = 100; c.height = 86;
  c.getContext("2d", { willReadFrequently: true })!.drawImage(strip, -i * 100, 0);
  return c;
}
