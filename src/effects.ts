import * as T from "three";

type Effect = {
  object: T.Object3D;
  life: number;
  duration: number;
  step: (t: number, dt: number) => void;
  dispose: () => void;
};
const ring = new T.RingGeometry(0.84, 1, 80);
const sphere = new T.SphereGeometry(1, 24, 16);
const ground = new T.Quaternion().setFromAxisAngle(
  new T.Vector3(1, 0, 0),
  -Math.PI / 2,
);
const ink = new Map<string, T.CanvasTexture>();
const glow = (color: number, opacity = 1) =>
  new T.MeshBasicMaterial({
    color: new T.Color(color).multiplyScalar(2.1),
    transparent: true,
    opacity,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    toneMapped: false,
  });

export class Effects {
  private active: Effect[] = [];
  constructor(private scene: T.Scene) {}
  private add(
    object: T.Object3D,
    duration: number,
    step: Effect["step"],
    dispose = () => {},
  ) {
    this.scene.add(object);
    this.active.push({ object, life: duration, duration, step, dispose });
  }
  ring(
    x: number,
    z: number,
    radius: number,
    color = 0x9cebf1,
    duration = 0.6,
    expand = true,
  ) {
    const material = glow(color),
      object = new T.Mesh(ring, material);
    object.quaternion.copy(ground);
    object.position.set(x, 0.08, z);
    this.add(
      object,
      duration,
      (t) => {
        object.scale.setScalar(radius * (expand ? 0.18 + t * 0.82 : 1));
        material.opacity = expand ? (1 - t) ** 1.4 : 0.22 + 0.65 * t;
      },
      () => material.dispose(),
    );
  }
  shockwave(x: number, z: number, radius: number, hostile = false) {
    const color = hostile ? 0xff705a : 0x9deef4;
    this.ring(x, z, radius, color, 0.5);
    this.ring(x, z, radius * 0.85, hostile ? 0xffb19c : 0xf3fff4, 0.7);
    const material = glow(color, 0.18),
      dome = new T.Mesh(sphere, material);
    dome.position.set(x, 0.1, z);
    this.add(
      dome,
      0.45,
      (t) => {
        dome.scale.set(radius * t, radius * t * 0.28, radius * t);
        material.opacity = 0.2 * (1 - t) ** 2;
      },
      () => material.dispose(),
    );
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4,
        geometry = new T.PlaneGeometry(0.1, 0.7),
        shardMaterial = glow(color, 0.7),
        shard = new T.Mesh(geometry, shardMaterial);
      shard.rotation.set(-Math.PI / 2, 0, angle);
      this.add(
        shard,
        0.38,
        (t) => {
          shard.position.set(
            x + Math.sin(angle) * radius * (0.2 + t * 0.8),
            0.15,
            z + Math.cos(angle) * radius * (0.2 + t * 0.8),
          );
          shardMaterial.opacity = (1 - t) * 0.7;
        },
        () => {
          geometry.dispose();
          shardMaterial.dispose();
        },
      );
    }
  }
  flash(x: number, z: number, direction: number) {
    const material = glow(0xffdc87),
      flash = new T.Mesh(sphere, material);
    flash.position.set(
      x + Math.sin(direction) * 0.8,
      1.25,
      z + Math.cos(direction) * 0.8,
    );
    this.add(
      flash,
      0.11,
      (t) => {
        flash.scale.setScalar(0.45 * (1 - t));
        material.opacity = 1 - t;
      },
      () => material.dispose(),
    );
  }
  warningLine(
    x: number,
    z: number,
    dx: number,
    dz: number,
    length: number,
    duration: number,
  ) {
    const geometry = new T.PlaneGeometry(1.15, length),
      material = glow(0xff755e, 0.2),
      plane = new T.Mesh(geometry, material);
    plane.rotation.set(-Math.PI / 2, 0, Math.atan2(dx, dz));
    plane.position.set(x + (dx * length) / 2, 0.05, z + (dz * length) / 2);
    this.add(
      plane,
      duration,
      (t) => {
        material.opacity = 0.12 + 0.18 * t;
      },
      () => {
        geometry.dispose();
        material.dispose();
      },
    );
  }
  damage(x: number, z: number, amount: number, heavy = false) {
    const text = String(Math.ceil(amount)),
      key = `${text}-${heavy}`;
    let texture = ink.get(key);
    if (!texture) {
      const canvas = document.createElement("canvas");
      canvas.width = 128;
      canvas.height = 64;
      const ctx = canvas.getContext("2d")!;
      ctx.font = `${heavy ? "900" : "600"} 40px DM`;
      ctx.textAlign = "center";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#142026";
      ctx.lineWidth = 6;
      ctx.strokeText(text, 64, 46);
      ctx.fillStyle = heavy ? "#ffce64" : "#fff5db";
      ctx.fillText(text, 64, 46);
      texture = new T.CanvasTexture(canvas);
      texture.colorSpace = T.SRGBColorSpace;
      if (ink.size > 160) {
        const first = ink.keys().next().value!;
        ink.get(first)?.dispose();
        ink.delete(first);
      }
      ink.set(key, texture);
    }
    const material = new T.SpriteMaterial({
        map: texture,
        transparent: true,
        depthTest: false,
        toneMapped: false,
      }),
      sprite = new T.Sprite(material);
    sprite.position.set(x + (Math.random() - 0.5) * 0.5, 2, z);
    sprite.scale.set(1.1, 0.55, 1);
    this.add(
      sprite,
      0.62,
      (t, dt) => {
        sprite.position.y += dt * 1.9;
        material.opacity = Math.min(1, (1 - t) * 3);
      },
      () => material.dispose(),
    );
  }
  lightning(from: T.Vector3, to: T.Vector3) {
    const points = [from.clone()];
    for (let i = 1; i < 7; i++)
      points.push(
        from
          .clone()
          .lerp(to, i / 7)
          .add(
            new T.Vector3(
              (Math.random() - 0.5) * 0.7,
              (Math.random() - 0.5) * 0.45,
              (Math.random() - 0.5) * 0.7,
            ),
          ),
      );
    points.push(to.clone());
    const geometry = new T.TubeGeometry(
        new T.CatmullRomCurve3(points),
        20,
        0.055,
        4,
        false,
      ),
      material = glow(0xd0b6ff),
      object = new T.Mesh(geometry, material);
    this.add(
      object,
      0.24,
      (t) => {
        material.opacity = 1 - t;
      },
      () => {
        geometry.dispose();
        material.dispose();
      },
    );
    this.ring(to.x, to.z, 1, 0xb396ff, 0.25);
  }
  update(dt: number) {
    for (let i = this.active.length - 1; i >= 0; i--) {
      const e = this.active[i];
      e.life -= dt;
      e.step(Math.min(1, 1 - e.life / e.duration), dt);
      if (e.life <= 0) {
        this.scene.remove(e.object);
        e.dispose();
        this.active.splice(i, 1);
      }
    }
  }
  clear() {
    for (const e of this.active) {
      this.scene.remove(e.object);
      e.dispose();
    }
    this.active = [];
  }
}
