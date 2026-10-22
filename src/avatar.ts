import * as T from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Species } from "./model";

const models = new Map<string, GLTF>();
export async function loadCharacters() {
  const decoder = new DRACOLoader().setDecoderPath("/draco/");
  const loader = new GLTFLoader().setDRACOLoader(decoder);
  await Promise.all(
    ["cat", "frog", "robot"].map(async (species) =>
      models.set(species, await loader.loadAsync(`/models/${species}.glb`)),
    ),
  );
  decoder.dispose();
}

/** Blender-authored skeleton and clips; geometry/materials are shared, skeletons are not. */
export class Avatar {
  readonly root: T.Object3D;
  private mixer: T.AnimationMixer;
  private actions = new Map<string, T.AnimationAction>();
  private base = "Idle";
  private lock = 0;
  constructor(species: Species) {
    const source = models.get(species) ?? models.get("cat")!;
    this.root = clone(source.scene);
    this.root.scale.setScalar(0.79);
    this.root.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
    this.mixer = new T.AnimationMixer(this.root);
    for (const original of source.animations) {
      const name = original.name.replace(/.*\|/, "");
      const clip = original.clone();
      if (name === "Fire" || name === "Hit") {
        clip.tracks = clip.tracks.filter((track) =>
          /Spine|Head|Arm|Hand/.test(track.name),
        );
        T.AnimationUtils.makeClipAdditive(clip);
      }
      const action = this.mixer.clipAction(clip);
      this.actions.set(name, action);
      if (!["Idle", "Run"].includes(name)) {
        action.setLoop(T.LoopOnce, 1);
        action.clampWhenFinished = false;
      }
    }
    this.actions.get("Idle")?.play();
  }
  update(dt: number, moving: boolean, running: boolean) {
    if (!running) return;
    this.lock = Math.max(0, this.lock - dt);
    const next = moving ? "Run" : "Idle";
    if (next !== this.base) {
      this.actions.get(this.base)?.fadeOut(0.15);
      this.actions.get(next)?.reset().fadeIn(0.15).play();
      this.base = next;
    }
    const baseAction = this.actions.get(this.base);
    if (baseAction) baseAction.setEffectiveWeight(this.lock > 0 ? 0.15 : 1);
    this.mixer.update(dt);
  }
  trigger(name: "Dash" | "Fire" | "Shockwave" | "Hit") {
    if ((name === "Fire" || name === "Hit") && this.lock > 0) return;
    const action = this.actions.get(name);
    if (!action) return;
    if (name === "Dash" || name === "Shockwave") {
      this.lock = name === "Dash" ? 0.25 : 0.65;
      action.timeScale = name === "Dash" ? 1.7 : 1.5;
    }
    action.reset().setEffectiveWeight(1).play();
  }
  dispose() {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.root);
    this.root.removeFromParent();
  }
  get clips() {
    return [...this.actions.keys()];
  }
}
