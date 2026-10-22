import * as T from "three";
import RAPIER from "@dimforge/rapier3d-compat";
import { Sound } from "./audio";
import { Avatar, loadCharacters } from "./avatar";
import { Effects } from "./effects";
import { enemyVisual, disposeEnemyVisual } from "./enemies";
import { concrete, dressRooftop } from "./rooftop";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import {
  STRAYS,
  UPGRADES,
  BOSS_INTERVAL,
  threatAt,
  initialStats,
  applyStatUpgrade,
  type Stray,
  type Phase,
  type Snapshot,
  type Upgrade,
  type UpgradeId,
  type Stats,
} from "./model";

type Enemy = {
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  mesh: T.Group;
  hp: number;
  maxHp: number;
  speed: number;
  radius: number;
  kind: number;
  shot: number;
  flash: number;
  spawn: number;
  windup: number;
  charging: number;
  aim: { x: number; z: number };
  orbitHit: number;
  elite: boolean;
  stun: number;
  knock: { x: number; z: number };
};
type Bullet = {
  mesh: T.Mesh;
  x: number;
  z: number;
  dx: number;
  dz: number;
  life: number;
  damage: number;
  pierce: number;
  hits: Set<number>;
  hostile: boolean;
};
type Pickup = {
  mesh: T.Mesh;
  x: number;
  z: number;
  age: number;
  heal?: boolean;
};
type Particle = {
  mesh: T.Mesh;
  velocity: T.Vector3;
  life: number;
  total: number;
};
const palette = {
  sky: 0x172230,
  roof: 0x3b4b52,
  edge: 0x536770,
  cream: 0xeee5cb,
  amber: 0xf1be60,
  coral: 0xec735c,
  cyan: 0x80d4d0,
  dark: 0x1c2734,
};
const mat = (color: number, extra: T.MeshStandardMaterialParameters = {}) =>
  new T.MeshStandardMaterial({
    color,
    roughness: 0.84,
    flatShading: true,
    ...extra,
  });
const box = new T.BoxGeometry(1, 1, 1);
const ball = new T.IcosahedronGeometry(1, 1);
const scrap = new T.OctahedronGeometry(0.22);
const v3 = new T.Vector3();
function mesh(
  geometry: T.BufferGeometry,
  material: T.Material,
  x = 0,
  y = 0,
  z = 0,
  sx = 1,
  sy = sx,
  sz = sx,
) {
  const m = new T.Mesh(geometry, material);
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export class Game {
  readonly sound = new Sound();
  readonly scene = new T.Scene();
  readonly camera = new T.OrthographicCamera(-30, 30, 20, -20, 0.1, 240);
  readonly renderer: T.WebGLRenderer;
  private composer: EffectComposer;
  private targetFacing = 0.5;
  private world!: RAPIER.World;
  private playerBody!: RAPIER.RigidBody;
  private playerCollider!: RAPIER.Collider;
  private player = new T.Group();
  private avatar!: Avatar;
  private effects = new Effects(this.scene);
  private orbiters: T.Group[] = [];

  private floorProps = new T.Group();
  private fans: T.Object3D[] = [];
  private enemies: Enemy[] = [];
  private bullets: Bullet[] = [];
  private pickups: Pickup[] = [];
  private particles: Particle[] = [];
  private obstacleData: { x: number; z: number; w: number; d: number }[] = [];
  private keys = new Set<string>();
  private move = { x: 0, y: 0 };
  private lastDirection = { x: 0, z: 1 };
  private phase: Phase = "lobby";
  private stray: Stray = STRAYS[0];
  private stats: Stats = initialStats("cat");
  private hp = 100;
  private time = 0;
  private kills = 0;
  private level = 1;
  private xp = 0;
  private needed = 12;
  private shotTimer = 0;
  private spawnTimer = 1;
  private dashTimer = 0;
  private novaTimer = 0;
  private dashing = 0;
  private immunity = 0;
  private hitShake = 0;
  private wardens = 0;
  private nextBoss = BOSS_INTERVAL;
  private arcTimer = 0;
  private novaCast = 0;
  private dashTrail = 0;
  private upgradeCounts: Partial<Record<UpgradeId, number>> = {};
  private choices: Upgrade[] = [];
  private accumulator = 0;
  private lastTime = 0;
  private renderTime = 0;
  private publishTime = 0;
  private frameId = 0;
  private cameraTarget = new T.Vector3();
  private targetPosition = new T.Vector3();
  private lobbyFocus = { x: 0, y: 0 };
  private measureLobbyFocus = () => {
    const bounds = document
      .getElementById("mobile-showcase")
      ?.getBoundingClientRect();
    if (bounds)
      this.lobbyFocus = {
        x: bounds.x + bounds.width / 2,
        y: bounds.y + bounds.height / 2,
      };
  };
  private glow = mat(palette.amber, {
    emissive: palette.amber,
    emissiveIntensity: 1.7,
  });
  private redGlow = mat(0xf59287, {
    emissive: 0xf55c76,
    emissiveIntensity: 1.5,
  });
  private healMaterial = mat(0x9edfae, {
    emissive: 0x9edfae,
    emissiveIntensity: 1,
  });
  private lootMaterial = mat(palette.cyan, {
    emissive: palette.cyan,
    emissiveIntensity: 0.7,
  });
  private particleMaterial = mat(palette.amber, {
    emissive: palette.amber,
    emissiveIntensity: 0.6,
  });

  onUpdate: (snapshot: Snapshot) => void;
  onPhase: (phase: Phase) => void = () => {};
  onEvent: (message: string) => void = () => {};

  static async create(
    canvas: HTMLCanvasElement,
    onUpdate: (s: Snapshot) => void,
  ) {
    await Promise.all([RAPIER.init(), loadCharacters()]);
    const game = new Game(canvas, onUpdate);
    game.resetWorld();
    game.createCharacter();
    game.startLoop();
    return game;
  }
  private constructor(
    private canvas: HTMLCanvasElement,
    onUpdate: (s: Snapshot) => void,
  ) {
    this.onUpdate = onUpdate;
    this.renderer = new T.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = T.PCFShadowMap;
    this.renderer.outputColorSpace = T.SRGBColorSpace;
    this.renderer.toneMapping = T.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.scene.background = new T.Color(palette.sky);
    this.scene.fog = new T.FogExp2(palette.sky, 0.009);
    this.scene.add(new T.HemisphereLight(0xa5bfd7, 0x29352c, 1.05));
    const moon = new T.DirectionalLight(0xf6ead6, 3.2);
    moon.position.set(-18, 36, 14);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    Object.assign(moon.shadow.camera, {
      left: -34,
      right: 34,
      top: 30,
      bottom: -30,
      near: 1,
      far: 100,
    });
    moon.shadow.bias = -0.001;
    this.scene.add(moon, new T.AmbientLight(0x9eb2d3, 0.07));
    const warm = new T.PointLight(0xf8b070, 170, 35, 2);
    warm.position.set(-16, 5, -14);
    this.scene.add(warm);
    const rim = new T.DirectionalLight(0x74b5cd, 1.3);
    rim.position.set(-20, 12, -17);
    this.scene.add(rim);
    this.buildRooftop();
    dressRooftop(this.scene, this.obstacleData);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(
      new UnrealBloomPass(
        new T.Vector2(innerWidth, innerHeight),
        0.28,
        0.45,
        1.35,
      ),
    );
    this.composer.addPass(new OutputPass());
    this.camera.position.set(25, 31, 32);
    this.camera.lookAt(0, 0, 0);
    this.resize();
    addEventListener("resize", () => this.resize());
    document
      .getElementById("lobby")
      ?.addEventListener("scroll", this.measureLobbyFocus, { passive: true });
    const intro = document.querySelector(".intro");
    if (intro) new ResizeObserver(this.measureLobbyFocus).observe(intro);
    addEventListener("keydown", (event) => {
      if (
        (event.target as HTMLElement)?.closest(
          'input,textarea,select,[contenteditable="true"]',
        ) ||
        document.querySelector("dialog[open]")
      )
        return;
      if (
        this.phase === "playing" &&
        ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(
          event.code,
        )
      )
        event.preventDefault();
      if (!event.repeat && event.code === "Escape") {
        event.preventDefault();
        this.pause();
      }
      if (
        !event.repeat &&
        (event.code === "Space" || event.code === "ShiftLeft")
      )
        this.dash();
      if (!event.repeat && event.code === "KeyQ") this.nova();
      this.keys.add(event.code);
    });
    addEventListener("keyup", (event) => this.keys.delete(event.code));
    addEventListener("blur", () => {
      this.keys.clear();
      this.move = { x: 0, y: 0 };
      if (this.phase === "playing") this.pause();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden && this.phase === "playing") this.pause();
    });
    canvas.addEventListener("contextmenu", (event) => event.preventDefault());
    canvas.addEventListener("pointerdown", (event) => {
      if (event.button === 2) this.dash();
    });
  }
  private resize() {
    const w = innerWidth,
      h = innerHeight,
      aspect = w / h,
      span = w < 650 ? 38 : 35;
    this.renderer.setSize(w, h);
    this.composer?.setSize(w, h);
    this.camera.left = (-span * aspect) / 2;
    this.camera.right = (span * aspect) / 2;
    this.camera.top = span / 2;
    this.camera.bottom = -span / 2;
    this.camera.updateProjectionMatrix();
    this.measureLobbyFocus();
  }
  private buildRooftop() {
    this.scene.add(mesh(box, concrete(), 0, -0.65, 0, 52, 1.3, 42));
    this.scene.add(mesh(box, mat(0x242f3a), 0, -3.2, 0, 52.5, 4, 42.5));
    const curb = mat(palette.edge),
      rail = mat(0x18232c),
      stripe = mat(palette.amber);
    for (const z of [-20.8, 20.8]) {
      this.scene.add(mesh(box, curb, 0, 0.12, z, 52, 0.3, 0.4));
      this.scene.add(mesh(box, rail, 0, 0.65, z, 52, 0.14, 0.12));
    }
    for (const x of [-25.8, 25.8]) {
      this.scene.add(mesh(box, curb, x, 0.12, 0, 0.4, 0.3, 42));
      this.scene.add(mesh(box, rail, x, 0.65, 0, 0.12, 0.14, 42));
    }
    for (let x = -24; x <= 24; x += 4)
      for (const z of [-20.8, 20.8])
        this.scene.add(mesh(box, rail, x, 0.4, z, 0.1, 0.8, 0.1));
    const gridPoints: number[] = [];
    for (let x = -24; x <= 24; x += 4)
      gridPoints.push(x, 0.012, -20, x, 0.012, 20);
    for (let z = -20; z <= 20; z += 4)
      gridPoints.push(-26, 0.012, z, 26, 0.012, z);
    this.scene.add(
      new T.LineSegments(
        new T.BufferGeometry().setAttribute(
          "position",
          new T.Float32BufferAttribute(gridPoints, 3),
        ),
        new T.LineBasicMaterial({
          color: 0x7c898b,
          transparent: true,
          opacity: 0.16,
        }),
      ),
    );
    const ring = new T.Mesh(
      new T.RingGeometry(6.5, 6.58, 64),
      mat(0xbeb99e, { transparent: true, opacity: 0.4, side: T.DoubleSide }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.026;
    this.scene.add(ring);
    const stencil = document.createElement("canvas");
    stencil.width = 1024;
    stencil.height = 512;
    const ctx = stencil.getContext("2d")!;
    ctx.fillStyle = "#c6c4b1";
    ctx.textAlign = "center";
    ctx.font = "900 205px Barlow";
    ctx.font = "26px Plex";
    ctx.fillText("AFTERHOURS // ROOFTOP 06", 512, 320);
    const decal = new T.Mesh(
      new T.PlaneGeometry(12, 6),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(stencil),
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    );
    decal.rotation.x = -Math.PI / 2;
    decal.position.set(0, 0.035, 0);
    this.scene.add(decal);
    this.obstacleData = [
      { x: -12, z: -7, w: 4, d: 2.5 },
      { x: 11, z: 7, w: 4, d: 2.5 },
      { x: 14, z: -11, w: 3, d: 3 },
      { x: -14, z: 11, w: 3, d: 3 },
      { x: -3, z: -15, w: 6, d: 2 },
      { x: 4, z: 15, w: 5, d: 2 },
    ];
    for (const o of this.obstacleData) {
      this.floorProps.add(
        mesh(box, mat(0x768487), o.x, 0.65, o.z, o.w, 1.3, o.d),
      );
      this.floorProps.add(
        mesh(box, mat(0x465962), o.x, 1.35, o.z, o.w + 0.16, 0.15, o.d + 0.16),
      );
      for (let i = 0; i < 4; i++)
        this.floorProps.add(
          mesh(
            box,
            mat(0x263b43),
            o.x - o.w * 0.3 + i * o.w * 0.2,
            0.7,
            o.z + o.d / 2 + 0.01,
            0.12,
            0.75,
            0.04,
          ),
        );
      const rotor = new T.Group();
      rotor.position.set(o.x, 1.48, o.z);
      rotor.add(mesh(new T.CylinderGeometry(0.7, 0.7, 0.08, 16), rail));
      rotor.add(
        mesh(box, mat(0xa2aaa5), 0, 0.1, 0, 1.1, 0.04, 0.15),
        mesh(box, mat(0xa2aaa5), 0, 0.1, 0, 0.15, 0.04, 1.1),
      );
      this.floorProps.add(rotor);
      this.fans.push(rotor);
    }
    for (const x of [-23.4, 23.4])
      for (let z = -17; z <= 17; z += 2) {
        const hazard = mesh(box, stripe, x, 0.025, z, 1.1, 0.02, 0.28);
        hazard.rotation.y = -0.7;
        this.scene.add(hazard);
      }
    this.scene.add(this.floorProps);
    // A little city, built as a diorama rather than a flat image backdrop.
    const windowTransforms: T.Matrix4[] = [];
    const random = (n: number) => {
      const a = Math.sin(n * 12.9898) * 43758.5453;
      return a - Math.floor(a);
    };
    for (let i = 0; i < 52; i++) {
      const angle = i * 2.4,
        distance = 39 + random(i + 3) * 36,
        x = Math.cos(angle) * distance,
        z = Math.sin(angle) * distance;
      const h = 7 + random(i + 7) * 22,
        w = 4 + random(i + 17) * 6,
        d = 4 + random(i + 29) * 5;
      this.scene.add(
        mesh(box, mat(i % 3 ? 0x223442 : 0x30414d), x, h / 2 - 19, z, w, h, d),
      );
      for (let y = 0; y < h - 1; y += 2.2)
        for (let col = 0; col < 3; col++)
          if (random(i * 101 + y + col) > 0.48)
            windowTransforms.push(
              new T.Matrix4().compose(
                new T.Vector3(
                  x - w * 0.3 + col * w * 0.3,
                  y - 18,
                  z + d / 2 + 0.02,
                ),
                new T.Quaternion(),
                new T.Vector3(0.7, 0.75, 0.035),
              ),
            );
    }
    const windows = new T.InstancedMesh(
      box,
      new T.MeshBasicMaterial({ color: 0xd8bc83 }),
      windowTransforms.length,
    );
    windowTransforms.forEach((matrix, i) => windows.setMatrixAt(i, matrix));
    this.scene.add(windows);
    const sign = document.createElement("canvas");
    sign.width = 1024;
    sign.height = 512;
    const s = sign.getContext("2d")!;
    s.fillStyle = "#e0d7bf";
    s.fillRect(0, 0, 1024, 512);
    s.fillStyle = "#223440";
    s.font = "900 230px Barlow";
    s.textAlign = "center";
    s.fillText("STAY STRAY.", 512, 300);
    s.font = "25px Plex";
    s.fillText("NO CURFEW. NO SECOND CHANCES.", 512, 380);
    const board = mesh(box, mat(0x15232d), -15, 5.5, -20, 12.2, 5.8, 0.4);
    this.scene.add(board);
    const poster = new T.Mesh(
      new T.PlaneGeometry(11.7, 5.4),
      new T.MeshBasicMaterial({ map: new T.CanvasTexture(sign) }),
    );
    poster.position.set(-15, 5.5, -19.77);
    this.scene.add(poster);
    for (const x of [-20, -10])
      this.scene.add(mesh(box, rail, x, 2, -20, 0.2, 4, 0.2));
  }
  private resetWorld() {
    if (this.world) this.world.free();
    this.world = new RAPIER.World({ x: 0, y: 0, z: 0 });
    this.world.timestep = 1 / 60;
    const fixedBox = (x: number, z: number, w: number, d: number) => {
      const b = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.fixed().setTranslation(x, 1, z),
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, 3, d / 2).setCollisionGroups(
          0x0001ffff,
        ),
        b,
      );
    };
    fixedBox(-26, 0, 0.5, 43);
    fixedBox(26, 0, 0.5, 43);
    fixedBox(0, -21, 53, 0.5);
    fixedBox(0, 21, 53, 0.5);
    this.obstacleData.forEach((o) => fixedBox(o.x, o.z, o.w, o.d));
    this.playerBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, 0.8, 0)
        .lockRotations()
        .enabledTranslations(true, false, true)
        .setLinearDamping(2)
        .setCcdEnabled(true),
    );
    this.playerCollider = this.world.createCollider(
      RAPIER.ColliderDesc.ball(0.58)
        .setCollisionGroups(0x00020005)
        .setFriction(0)
        .setRestitution(0),
      this.playerBody,
    );
  }
  private createCharacter() {
    this.avatar?.dispose();
    this.scene.remove(this.player);
    this.player = new T.Group();
    this.avatar = new Avatar(this.stray.species);
    this.player.add(this.avatar.root);
    this.scene.add(this.player);
  }
  select(stray: Stray) {
    this.stray = stray;
    this.stats = initialStats(stray.species);
    this.hp = this.stats.maxHp;
    this.createCharacter();
    this.publish();
  }
  start() {
    for (const item of [
      ...this.enemies,
      ...this.bullets,
      ...this.pickups,
      ...this.particles,
    ])
      this.scene.remove(item.mesh);
    this.enemies.forEach((e) => disposeEnemyVisual(e.mesh));
    this.enemies = [];
    this.bullets = [];
    this.pickups = [];
    this.particles = [];
    this.resetWorld();
    this.stats = initialStats(this.stray.species);
    this.hp = this.stats.maxHp;
    this.time = 0;
    this.kills = 0;
    this.level = 1;
    this.xp = 0;
    this.needed = 12;
    this.shotTimer = 0;
    this.spawnTimer = 1;
    this.dashTimer = 0;
    this.novaTimer = 0;
    this.dashing = 0;
    this.immunity = 0;
    this.wardens = 0;
    this.nextBoss = BOSS_INTERVAL;
    this.arcTimer = 0;
    this.novaCast = 0;
    this.effects.clear();
    this.orbiters.forEach((o) => {
      disposeEnemyVisual(o);
      this.scene.remove(o);
    });
    this.orbiters = [];
    this.upgradeCounts = {};
    this.choices = [];
    this.keys.clear();
    this.move = { x: 0, y: 0 };
    this.player.visible = true;
    this.playerBody.setTranslation({ x: 0, y: 0.8, z: 0 }, true);
    this.sound.unlock();
    this.setPhase("playing");
    for (let i = 0; i < 4; i++) this.spawnEnemy();
  }
  lobby() {
    for (const item of [
      ...this.enemies,
      ...this.bullets,
      ...this.pickups,
      ...this.particles,
    ])
      this.scene.remove(item.mesh);
    this.enemies.forEach((e) => disposeEnemyVisual(e.mesh));
    this.enemies = [];
    this.bullets = [];
    this.pickups = [];
    this.particles = [];
    this.orbiters.forEach((o) => {
      disposeEnemyVisual(o);
      this.scene.remove(o);
    });
    this.orbiters = [];
    this.effects.clear();
    this.resetWorld();
    this.stats = initialStats(this.stray.species);
    this.hp = this.stats.maxHp;
    this.immunity = 0;
    this.dashing = 0;
    this.novaCast = 0;
    this.setPhase("lobby");
    this.keys.clear();
    this.move = { x: 0, y: 0 };
    this.playerBody.setTranslation({ x: 0, y: 0.8, z: 0 }, true);
  }
  pause() {
    if (this.phase === "playing") this.setPhase("paused");
    else if (this.phase === "paused") this.setPhase("playing");
    this.keys.clear();
    this.move = { x: 0, y: 0 };
  }
  setMove(x: number, y: number) {
    this.move = { x, y };
  }
  private setPhase(phase: Phase) {
    this.phase = phase;
    this.publish();
    this.onPhase(phase);
  }
  dash() {
    if (this.phase !== "playing" || this.dashTimer > 0) return;
    this.avatar.trigger("Dash");
    this.dashing = 0.22;
    this.immunity = 0.28;
    this.dashTimer = this.stats.dashDelay;
    this.sound.play("dash");
    this.burst(this.player.position, 14, palette.cyan);
  }
  nova() {
    if (this.phase !== "playing" || this.novaTimer > 0) return;
    this.novaTimer = 8;
    this.novaCast = 0.28;
    this.avatar.trigger("Shockwave");
    const p = this.playerBody.translation();
    this.effects.ring(p.x, p.z, 2, 0x9cebf1, 0.28);
  }
  private releaseNova() {
    this.sound.play("nova");
    this.hitShake = 0.15;
    const radius = Math.min(10, 5 * Math.sqrt(this.stats.nova)),
      p = this.playerBody.translation();
    this.effects.shockwave(p.x, p.z, radius);
    for (const enemy of [...this.enemies]) {
      const e = enemy.body.translation(),
        distance = Math.hypot(e.x - p.x, e.z - p.z);
      if (distance < radius) {
        this.hurtEnemy(enemy, 55 * this.stats.nova);
        if (this.enemies.includes(enemy)) {
          enemy.stun = enemy.kind === 3 ? 0.15 : 0.4;
          const d = Math.max(0.1, distance);
          enemy.knock = {
            x: ((e.x - p.x) / d) * 12,
            z: ((e.z - p.z) / d) * 12,
          };
          enemy.charging = 0;
        }
      }
    }
    for (let i = 0; i < 50; i++) {
      const a = (i / 50) * Math.PI * 2;
      this.spark(
        new T.Vector3(p.x, 0.2, p.z),
        new T.Vector3(Math.cos(a) * 15, 0.2, Math.sin(a) * 15),
        0.36,
        this.lootMaterial,
        0.14,
      );
    }
  }
  private spawnEnemy(kind?: number) {
    const p = this.playerBody.translation();
    let x = 0,
      z = 0;
    for (let tries = 0; tries < 32; tries++) {
      const a = Math.random() * Math.PI * 2,
        distance = 13 + Math.random() * 6;
      x = T.MathUtils.clamp(p.x + Math.cos(a) * distance, -23.5, 23.5);
      z = T.MathUtils.clamp(p.z + Math.sin(a) * distance, -18.5, 18.5);
      if (
        Math.hypot(x - p.x, z - p.z) > 9 &&
        !this.obstacleData.some(
          (o) =>
            Math.abs(o.x - x) < o.w / 2 + 2 && Math.abs(o.z - z) < o.d / 2 + 2,
        )
      )
        break;
    }
    const threat = threatAt(this.time),
      roll = Math.random();
    kind ??= threat.wave > 1 && roll < 0.25 ? 2 : roll < 0.5 ? 1 : 0;
    const boss = kind === 3,
      elite = !boss && threat.wave >= 4 && Math.random() < 0.12;
    const radius =
        (boss ? 1.65 : kind === 2 ? 0.78 : 0.58) * (elite ? 1.24 : 1),
      hp =
        (boss ? 900 * (1 + this.wardens * 0.35) : kind === 2 ? 105 : 42) *
        threat.health *
        (elite ? 2.4 : 1);
    const body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(x, 0.8, z)
        .lockRotations()
        .enabledTranslations(true, false, true)
        .setLinearDamping(2),
    );
    const collider = this.world.createCollider(
      RAPIER.ColliderDesc.ball(radius)
        .setCollisionGroups(0x00040007)
        .setFriction(0),
      body,
    );
    collider.setEnabled(false);
    const visual = enemyVisual(kind);
    visual.scale.setScalar(0.04);
    this.scene.add(visual);
    this.effects.ring(
      x,
      z,
      boss ? 3 : 1.3,
      elite ? 0xcda3ff : 0xff9c75,
      0.8,
      false,
    );
    this.enemies.push({
      body,
      collider,
      mesh: visual,
      hp,
      maxHp: hp,
      radius,
      speed:
        (boss ? 2.2 : kind === 1 ? 3.5 : kind === 2 ? 2.0 : 3.1) * threat.speed,
      kind,
      shot: boss ? 2.5 : 2.2,
      flash: 0,
      spawn: 0.7,
      windup: 0,
      charging: 0,
      aim: { x: 0, z: 1 },
      orbitHit: 0,
      elite,
      stun: 0,
      knock: { x: 0, z: 0 },
    });
  }
  private fire(target: Enemy) {
    const p = this.playerBody.translation(),
      e = target.body.translation(),
      angle = Math.atan2(e.x - p.x, e.z - p.z);
    this.targetFacing = angle;
    this.avatar.trigger("Fire");
    this.effects.flash(p.x, p.z, angle);
    for (let i = 0; i < this.stats.projectiles; i++) {
      const a = angle + (i - (this.stats.projectiles - 1) / 2) * 0.18;
      this.addBullet(p.x, p.z, Math.sin(a), Math.cos(a), false);
    }
    this.sound.play("shot");
  }
  private addBullet(
    x: number,
    z: number,
    dx: number,
    dz: number,
    hostile: boolean,
  ) {
    const b = mesh(
      hostile ? ball : box,
      hostile ? this.redGlow : this.glow,
      x + dx * 0.85,
      0.85,
      z + dz * 0.85,
      hostile ? 0.2 : 0.12,
      hostile ? 0.2 : 0.12,
      hostile ? 0.2 : 0.65,
    );
    b.rotation.y = Math.atan2(dx, dz);
    b.castShadow = false;
    this.scene.add(b);
    this.bullets.push({
      mesh: b,
      x: b.position.x,
      z: b.position.z,
      dx,
      dz,
      life: 2.5,
      damage: hostile ? 12 : this.stats.damage,
      pierce: this.stats.pierce,
      hits: new Set(),
      hostile,
    });
  }
  private hurtEnemy(enemy: Enemy, damage: number) {
    if (!this.enemies.includes(enemy) || enemy.spawn > 0) return;
    enemy.hp -= damage;
    enemy.flash = 0.12;
    const impact = enemy.body.translation();
    this.effects.damage(
      impact.x,
      impact.z,
      damage,
      damage >= this.stats.damage * 1.6,
    );
    if (enemy.hp > 0) return;
    const p = enemy.body.translation();
    this.burst(
      new T.Vector3(p.x, 0.8, p.z),
      enemy.kind === 3 ? 40 : 8,
      enemy.kind === 3 ? palette.coral : palette.amber,
    );
    const loot = mesh(scrap, this.lootMaterial, p.x, 0.4, p.z);
    loot.castShadow = false;
    this.scene.add(loot);
    this.pickups.push({ mesh: loot, x: p.x, z: p.z, age: 0 });
    if (Math.random() < 0.09 || enemy.elite) {
      const heal = mesh(scrap, this.healMaterial, p.x + 0.5, 0.4, p.z);
      heal.scale.setScalar(1.6);
      this.scene.add(heal);
      this.pickups.push({
        mesh: heal,
        x: p.x + 0.5,
        z: p.z,
        age: 0,
        heal: true,
      });
    }
    this.world.removeRigidBody(enemy.body);
    disposeEnemyVisual(enemy.mesh);
    this.scene.remove(enemy.mesh);
    this.enemies.splice(this.enemies.indexOf(enemy), 1);
    this.kills++;
    this.sound.play("hit");
    if (enemy.kind === 3) {
      this.wardens++;
      this.nextBoss = Math.max(this.nextBoss, this.time + 45);
      this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.maxHp * 0.3);
      this.immunity = 2;
      this.effects.shockwave(p.x, p.z, 9);
      this.onEvent(
        "WARDEN DOWN · +2,000 points · 30% health restored. The night continues.",
      );
      this.addXp(40);
    } else if (enemy.elite) this.addXp(6);
  }
  private hurtPlayer(damage: number) {
    if (this.immunity > 0 || this.phase !== "playing") return;
    this.hp = Math.max(0, this.hp - damage);
    this.immunity = 0.7;
    this.hitShake = 0.24;
    this.sound.play("hit");
    this.avatar.trigger("Hit");
    this.burst(this.player.position, 7, palette.coral);
    if (this.hp <= 0) this.finish("defeat");
  }
  private spark(
    position: T.Vector3,
    velocity: T.Vector3,
    life: number,
    material: T.Material,
    size: number,
  ) {
    if (this.particles.length > 180) return;
    const m = mesh(ball, material, position.x, position.y, position.z, size);
    m.castShadow = false;
    this.scene.add(m);
    this.particles.push({ mesh: m, velocity, life, total: life });
  }
  private burst(p: T.Vector3, count: number, color: number) {
    const material =
      color === palette.cyan ? this.lootMaterial : this.particleMaterial;
    for (let i = 0; i < count; i++)
      this.spark(
        p,
        new T.Vector3(
          (Math.random() - 0.5) * 9,
          Math.random() * 7,
          (Math.random() - 0.5) * 9,
        ),
        0.35 + Math.random() * 0.3,
        material,
        0.08 + Math.random() * 0.1,
      );
  }
  private addXp(amount: number) {
    this.xp += amount;
    if (this.xp >= this.needed && this.phase === "playing") {
      this.xp -= this.needed;
      this.level++;
      this.needed = 10 + this.level * 5;
      const available = UPGRADES.filter(
        (u) =>
          !(
            (u.id === "orbit" && this.stats.orbit >= 4) ||
            (u.id === "arc" && this.stats.arc >= 5) ||
            (u.id === "regen" && this.stats.regen >= 3) ||
            (u.id === "damage" && (this.upgradeCounts.damage ?? 0) >= 7) ||
            (u.id === "multishot" && this.stats.projectiles >= 7) ||
            (u.id === "pierce" && this.stats.pierce >= 5) ||
            (u.id === "rate" && this.stats.fireDelay <= 0.11) ||
            (u.id === "magnet" && this.stats.magnet >= 12) ||
            (u.id === "speed" &&
              this.stats.speed >= 15 &&
              this.stats.dashDelay <= 0.6)
          ),
      );
      for (let i = available.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [available[i], available[j]] = [available[j], available[i]];
      }
      this.choices = available.slice(0, 3);
      this.sound.play("upgrade");
      this.setPhase("upgrade");
    }
  }
  getChoices() {
    return this.choices;
  }
  chooseUpgrade(id: UpgradeId) {
    if (this.phase !== "upgrade" || !this.choices.some((u) => u.id === id))
      return;
    applyStatUpgrade(this.stats, id);
    this.upgradeCounts[id] = (this.upgradeCounts[id] ?? 0) + 1;
    if (id === "health") this.hp = Math.min(this.stats.maxHp, this.hp + 40);
    this.immunity = 0.75;
    this.keys.clear();
    this.setPhase("playing");
    if (this.xp >= this.needed) this.addXp(0);
  }
  private finish(phase: "defeat") {
    this.sound.play("end");
    this.setPhase(phase);
  }
  private step(dt: number) {
    if (this.phase !== "playing") return;
    this.time += dt;
    this.shotTimer -= dt;
    this.spawnTimer -= dt;
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.novaTimer = Math.max(0, this.novaTimer - dt);
    this.dashing = Math.max(0, this.dashing - dt);
    this.immunity = Math.max(0, this.immunity - dt);
    this.hitShake = Math.max(0, this.hitShake - dt);
    const threat = threatAt(this.time);
    this.hp = Math.min(this.stats.maxHp, this.hp + this.stats.regen * dt);
    if (this.novaCast > 0) {
      this.novaCast -= dt;
      if (this.novaCast <= 0) this.releaseNova();
    }
    if (this.spawnTimer <= 0 && this.enemies.length < 85) {
      for (let i = 0; i < Math.min(threat.pack, 85 - this.enemies.length); i++)
        this.spawnEnemy();
      this.spawnTimer = threat.spawnDelay;
    }
    if (this.time >= this.nextBoss && !this.enemies.some((e) => e.kind === 3)) {
      this.nextBoss = this.time + BOSS_INTERVAL;
      this.spawnEnemy(3);
      this.onEvent("THE WARDEN HAS ARRIVED · Watch for the red warning rings.");
    }
    let x =
      this.move.x +
      Number(this.keys.has("KeyD") || this.keys.has("ArrowRight")) -
      Number(this.keys.has("KeyA") || this.keys.has("ArrowLeft"));
    let z =
      this.move.y +
      Number(this.keys.has("KeyS") || this.keys.has("ArrowDown")) -
      Number(this.keys.has("KeyW") || this.keys.has("ArrowUp"));
    const magnitude = Math.hypot(x, z);
    if (magnitude > 1) {
      x /= magnitude;
      z /= magnitude;
    }
    // Screen-relative movement follows the isometric camera, not the roof's axes.
    const dx = (x + z) * 0.7071,
      dz = (z - x) * 0.7071;
    if (magnitude > 0.1) this.lastDirection = { x: dx, z: dz };
    this.playerCollider.setCollisionGroups(
      this.dashing > 0 ? 0x00020001 : 0x00020005,
    );
    if (this.dashing > 0) {
      this.dashTrail -= dt;
      if (this.dashTrail <= 0) {
        this.dashTrail = 0.045;
        const p = this.playerBody.translation();
        this.effects.ring(p.x, p.z, 0.85, 0x9cebf1, 0.22);
      }
    }
    this.playerBody.setLinvel(
      {
        x:
          this.dashing > 0
            ? this.lastDirection.x * 25
            : dx * this.stats.speed * (this.novaCast > 0 ? 0.55 : 1),
        y: 0,
        z:
          this.dashing > 0
            ? this.lastDirection.z * 25
            : dz * this.stats.speed * (this.novaCast > 0 ? 0.55 : 1),
      },
      true,
    );
    if (magnitude > 0.1 && this.shotTimer > 0.12)
      this.targetFacing = Math.atan2(dx, dz);
    const p = this.playerBody.translation();
    for (const e of this.enemies) {
      if (e.spawn > 0) {
        e.spawn -= dt;
        e.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        if (e.spawn <= 0) e.collider.setEnabled(true);
        continue;
      }
      e.orbitHit = Math.max(0, e.orbitHit - dt);
      if (e.stun > 0) {
        e.stun -= dt;
        e.body.setLinvel(
          {
            x: e.knock.x * Math.min(1, e.stun * 3),
            y: 0,
            z: e.knock.z * Math.min(1, e.stun * 3),
          },
          true,
        );
        continue;
      }
      const ep = e.body.translation();
      let vx = p.x - ep.x,
        vz = p.z - ep.z,
        d = Math.hypot(vx, vz);
      vx /= d || 1;
      vz /= d || 1;
      const facing = Math.atan2(p.x - ep.x, p.z - ep.z);
      if (e.windup > 0) {
        e.windup -= dt;
        e.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
        if (e.windup <= 0) {
          if (e.kind === 1) e.charging = 0.56;
          else if (e.kind === 2) {
            this.addBullet(ep.x, ep.z, e.aim.x, e.aim.z, true);
            this.effects.flash(ep.x, ep.z, Math.atan2(e.aim.x, e.aim.z));
          } else if (e.kind === 3) {
            this.effects.shockwave(ep.x, ep.z, 5, true);
            if (d < 5.4) this.hurtPlayer(24);
            for (let i = 0; i < 10; i++)
              this.addBullet(
                ep.x,
                ep.z,
                Math.sin((i * Math.PI) / 5 + this.time * 0.2),
                Math.cos((i * Math.PI) / 5 + this.time * 0.2),
                true,
              );
          }
        }
        continue;
      }
      if (e.charging > 0) {
        e.charging -= dt;
        vx = e.aim.x * 4;
        vz = e.aim.z * 4;
      } else {
        if (e.kind === 2) {
          const retreat = d < 6 ? -1 : d < 9 ? 0 : 1;
          const tx = vx,
            tz = vz;
          vx = tx * retreat - tz * 0.45;
          vz = tz * retreat + tx * 0.45;
        }
        for (const o of this.obstacleData) {
          const ox = ep.x - o.x,
            oz = ep.z - o.z;
          if (Math.abs(ox) < o.w / 2 + 1.7 && Math.abs(oz) < o.d / 2 + 1.7) {
            const f = 1.5 / (Math.hypot(ox, oz) || 1);
            vx += ox * f;
            vz += oz * f;
          }
        }
        const norm = Math.hypot(vx, vz) || 1;
        vx /= norm;
        vz /= norm;
      }
      e.body.setLinvel({ x: vx * e.speed, y: 0, z: vz * e.speed }, true);
      e.mesh.rotation.y =
        e.charging > 0 ? Math.atan2(e.aim.x, e.aim.z) : facing;
      if (d < e.radius + 0.72)
        this.hurtPlayer(
          e.kind === 3 ? 24 : e.charging > 0 ? 16 : e.elite ? 14 : 8,
        );
      e.shot -= dt;
      if (
        e.shot <= 0 &&
        e.kind > 0 &&
        d < (e.kind === 3 ? 8 : e.kind === 2 ? 13 : 10)
      ) {
        e.shot = e.kind === 3 ? 4.2 : e.kind === 2 ? 3.0 : 3.6;
        e.windup = e.kind === 3 ? 0.95 : 0.62;
        e.aim = { x: (p.x - ep.x) / (d || 1), z: (p.z - ep.z) / (d || 1) };
        if (e.kind === 3)
          this.effects.ring(ep.x, ep.z, 5, 0xff694f, 0.95, false);
        else
          this.effects.warningLine(
            ep.x,
            ep.z,
            e.aim.x,
            e.aim.z,
            e.kind === 1 ? 10 : 12,
            e.windup,
          );
      }
    }
    this.updateBuildWeapons(dt, p);
    this.world.step();
    if (this.shotTimer <= 0 && this.novaCast <= 0) {
      const target = this.enemies.reduce<Enemy | null>((best, e) => {
        if (e.spawn > 0) return best;
        const ep = e.body.translation(),
          bp = best?.body.translation();
        return !bp ||
          Math.hypot(ep.x - p.x, ep.z - p.z) <
            Math.hypot(bp.x - p.x, bp.z - p.z)
          ? e
          : best;
      }, null);
      if (
        target &&
        Math.hypot(
          target.body.translation().x - p.x,
          target.body.translation().z - p.z,
        ) < 10
      ) {
        this.fire(target);
        this.shotTimer = this.stats.fireDelay;
      }
    }
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i],
        distance = dt * (b.hostile ? 9 : 33);
      b.life -= dt;
      if (b.hostile) {
        const ray = new RAPIER.Ray(
          { x: b.x, y: 0.8, z: b.z },
          { x: b.dx, y: 0, z: b.dz },
        );
        if (
          this.world.castRay(
            ray,
            distance,
            true,
            undefined,
            undefined,
            undefined,
            undefined,
            (c) => c.parent()?.isFixed() === true,
          )
        )
          b.life = 0;
        b.x += b.dx * distance;
        b.z += b.dz * distance;
        if (Math.hypot(b.x - p.x, b.z - p.z) < 0.8) {
          this.hurtPlayer(b.damage);
          b.life = 0;
        }
      } else {
        const ray = new RAPIER.Ray(
          { x: b.x, y: 0.8, z: b.z },
          { x: b.dx, y: 0, z: b.dz },
        );
        const hit = this.world.castRay(
          ray,
          distance + 0.15,
          true,
          undefined,
          undefined,
          this.playerCollider,
          this.playerBody,
          (collider) => !b.hits.has(collider.handle),
        );
        if (hit) {
          const enemy = this.enemies.find(
            (e) => e.collider.handle === hit.collider.handle,
          );
          if (enemy) {
            b.hits.add(enemy.collider.handle);
            this.hurtEnemy(enemy, b.damage);
            if (b.pierce-- <= 0) b.life = 0;
          } else b.life = 0;
        }
        b.x += b.dx * distance;
        b.z += b.dz * distance;
      }
      b.mesh.position.set(b.x, 0.85, b.z);
      if (b.life <= 0 || Math.abs(b.x) > 27 || Math.abs(b.z) > 22) {
        this.scene.remove(b.mesh);
        this.bullets.splice(i, 1);
      }
    }
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const l = this.pickups[i],
        d = Math.hypot(l.x - p.x, l.z - p.z);
      l.age += dt;
      if (d < this.stats.magnet) {
        l.x += (p.x - l.x) * Math.min(1, dt * 11);
        l.z += (p.z - l.z) * Math.min(1, dt * 11);
      }
      l.mesh.position.set(l.x, 0.4 + Math.sin(l.age * 3) * 0.13, l.z);
      l.mesh.rotation.y += dt * 2;
      if (d < 0.8) {
        this.scene.remove(l.mesh);
        this.pickups.splice(i, 1);
        this.sound.play("pickup");
        if (l.heal) {
          this.hp = Math.min(this.stats.maxHp, this.hp + 18);
          this.effects.ring(p.x, p.z, 1.5, 0xa3f3ba, 0.4);
        } else this.addXp(3);
      } else if (this.pickups.length > 350 && l.age > 60) {
        this.scene.remove(l.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }
  private updateBuildWeapons(dt: number, p: { x: number; z: number }) {
    const count = this.stats.orbit > 0 ? this.stats.orbit + 1 : 0;
    while (this.orbiters.length < count) {
      const drone = enemyVisual(1);
      drone.scale.setScalar(0.35);
      this.scene.add(drone);
      this.orbiters.push(drone);
    }
    for (let i = 0; i < this.orbiters.length; i++) {
      const angle = this.time * 2.3 + (i * Math.PI * 2) / count,
        radius = 2.4 + this.stats.orbit * 0.22,
        drone = this.orbiters[i];
      drone.position.set(
        p.x + Math.sin(angle) * radius,
        0.6,
        p.z + Math.cos(angle) * radius,
      );
      drone.rotation.y = angle + Math.PI / 2;
      for (const enemy of [...this.enemies]) {
        if (enemy.spawn > 0 || enemy.orbitHit > 0) continue;
        const ep = enemy.body.translation();
        if (
          Math.hypot(ep.x - drone.position.x, ep.z - drone.position.z) <
          enemy.radius + 0.6
        ) {
          enemy.orbitHit = 0.4;
          this.hurtEnemy(enemy, 22 + this.stats.orbit * 9);
          this.effects.ring(ep.x, ep.z, 0.65, 0xffd582, 0.18);
        }
      }
    }
    this.arcTimer -= dt;
    if (this.stats.arc > 0 && this.arcTimer <= 0) {
      const targets = this.enemies.filter((e) => e.spawn <= 0),
        visited = new Set<Enemy>();
      let from = new T.Vector3(p.x, 1.3, p.z),
        fired = false;
      for (let i = 0; i < this.stats.arc + 2; i++) {
        let target: Enemy | undefined,
          nearest = i === 0 ? 11 : 6;
        for (const e of targets) {
          if (visited.has(e) || !this.enemies.includes(e)) continue;
          const pos = e.body.translation(),
            distance = Math.hypot(pos.x - from.x, pos.z - from.z);
          if (distance < nearest) {
            target = e;
            nearest = distance;
          }
        }
        if (!target) break;
        visited.add(target);
        const pos = target.body.translation(),
          to = new T.Vector3(pos.x, 1, pos.z);
        this.effects.lightning(from, to);
        this.hurtEnemy(target, 30 + this.stats.arc * 18);
        from = to;
        fired = true;
      }
      this.arcTimer = fired ? 3 : 0.2;
      if (fired) this.sound.play("nova");
    }
  }
  private startLoop() {
    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
      this.lastTime = now;
      this.renderTime += dt;
      if (this.phase === "playing") {
        this.accumulator += dt;
        while (this.accumulator >= 1 / 60) {
          this.step(1 / 60);
          this.accumulator -= 1 / 60;
        }
      } else this.accumulator = 0;
      const p = this.playerBody.translation(),
        isLobby = this.phase === "lobby";
      this.player.position.set(p.x, 0, p.z);
      const velocity = this.playerBody.linvel();
      this.avatar.update(
        dt,
        Math.hypot(velocity.x, velocity.z) > 0.5,
        isLobby || this.phase === "playing",
      );
      if (isLobby || this.phase === "playing") this.effects.update(dt);
      this.player.scale.lerp(
        v3.setScalar(
          isLobby
            ? innerWidth <= 540
              ? 2.8
              : innerWidth < 650
                ? 1.6
                : 2.75
            : 1,
        ),
        Math.min(1, dt * 5),
      );
      if (isLobby)
        this.targetFacing = 0.5 + Math.sin(this.renderTime * 0.2) * 0.12;
      const turn = this.targetFacing - this.player.rotation.y;
      this.player.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 14);
      this.player.visible =
        this.immunity <= 0 ||
        this.dashing > 0 ||
        Math.floor(this.renderTime * 18) % 2 === 0;

      for (const e of this.enemies) {
        const ep = e.body.translation();
        e.mesh.position.set(
          ep.x,
          Math.sin(this.renderTime * 4 + e.collider.handle) * 0.12,
          ep.z,
        );
        e.flash = Math.max(0, e.flash - dt);
        const body = e.mesh.userData.body as T.Mesh<
          T.BufferGeometry,
          T.MeshStandardMaterial
        >;
        body.material.emissiveIntensity =
          e.flash * 8 +
          (e.windup > 0 ? 0.18 + Math.sin(this.renderTime * 25) * 0.1 : 0);
        e.mesh.rotation.x = e.charging > 0 ? 0.14 : 0;
        e.mesh.scale.lerp(
          v3.setScalar(e.spawn > 0 ? 0.04 : e.elite ? 1.24 : 1),
          dt * 12,
        );
        const halo = e.mesh.userData.halo as T.Mesh | undefined;
        if (halo) halo.rotation.z += dt;
        e.mesh.rotation.z = Math.sin(this.renderTime * 3 + e.kind) * 0.025;
      }
      for (const fan of this.fans) fan.rotation.y += dt * 1.4;
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const particle = this.particles[i];
        particle.life -= dt;
        particle.velocity.y -= dt * 14;
        particle.mesh.position.addScaledVector(particle.velocity, dt);
        particle.mesh.scale.multiplyScalar(0.96);
        if (particle.life <= 0) {
          this.scene.remove(particle.mesh);
          this.particles.splice(i, 1);
        }
      }
      const phoneShowcase = isLobby && innerWidth <= 540;
      if (phoneShowcase) {
        this.camera.setViewOffset(
          innerWidth,
          innerHeight,
          innerWidth / 2 - this.lobbyFocus.x,
          innerHeight / 2 - this.lobbyFocus.y,
          innerWidth,
          innerHeight,
        );
      } else if (this.camera.view?.enabled) this.camera.clearViewOffset();
      this.cameraTarget.lerp(
        this.targetPosition.set(
          isLobby && !phoneShowcase ? -2 : p.x,
          phoneShowcase ? 2.9 : 0,
          isLobby && !phoneShowcase ? -1 : p.z,
        ),
        Math.min(1, dt * 5),
      );
      const zoom = isLobby
        ? phoneShowcase
          ? 1.4
          : innerWidth < 650
            ? 1.05
            : 1.4
        : 1.18;
      this.camera.zoom = T.MathUtils.lerp(this.camera.zoom, zoom, dt * 4);
      this.camera.updateProjectionMatrix();
      this.camera.position.copy(this.cameraTarget).add(v3.set(25, 31, 32));
      this.camera.lookAt(this.cameraTarget);
      if (this.hitShake > 0)
        this.camera.position.x += (Math.random() - 0.5) * this.hitShake * 2;
      this.composer.render();
      this.publishTime += dt;
      if (this.publishTime > 0.1) {
        this.publish();
        this.publishTime = 0;
      }
      this.frameId = requestAnimationFrame(frame);
    };
    this.frameId = requestAnimationFrame(frame);
  }
  snapshot(): Snapshot {
    const boss = this.enemies.find((e) => e.kind === 3);
    return {
      phase: this.phase,
      hp: this.hp,
      maxHp: this.stats.maxHp,
      time: this.time,
      kills: this.kills,
      score: Math.floor(
        this.time * 10 + this.kills * 100 + this.wardens * 2000,
      ),
      level: this.level,
      xp: this.xp,
      needed: this.needed,
      wave: threatAt(this.time).wave,
      dash: this.dashTimer / this.stats.dashDelay,
      nova: this.novaTimer / 8,
      upgrades: this.upgradeCounts,
      enemies: this.enemies.length,
      bossHp: boss?.hp ?? null,
      bossMaxHp: boss?.maxHp ?? 1,
      wardens: this.wardens,
      nextWarden: Math.max(0, this.nextBoss - this.time),
      physics: `Rapier ${RAPIER.version()} / WebAssembly`,
    };
  }
  private publish() {
    this.onUpdate(this.snapshot());
  }
  debug = {
    state: () => this.snapshot(),
    stats: () => ({ ...this.stats }),
    position: () => ({ ...this.playerBody.translation() }),
    teleport: (x: number, z: number) =>
      this.playerBody.setTranslation({ x, y: 0.8, z }, true),
    grantXp: () => this.addXp(this.needed),
    defeat: () => {
      this.immunity = 0;
      this.hurtPlayer(9999);
    },
    boss: () => {
      this.time = 121;
      this.spawnEnemy(3);
      this.nextBoss = this.time + BOSS_INTERVAL;
    },
    win: () => {
      const boss = this.enemies.find((e) => e.kind === 3);
      if (boss) {
        boss.spawn = 0;
        boss.collider.setEnabled(true);
        this.hurtEnemy(boss, boss.maxHp * 2);
      }
    },
    clips: () => this.avatar.clips,
    physics: () => this.world.bodies.len(),
  };
}
