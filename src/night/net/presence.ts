import { sanitizeAppearance, type Appearance } from "../gfx/avatar";
import { isDeck, DECK_IDS, type DeckId } from "../data/boards";

// Other real players in the Undercity (server/undercity.mjs). Positions arrive about ten times a second and are
// eased toward on every frame; chat lines and emotes show for a few seconds. Everything that came over the
// network is untrusted: looks are cleaned before drawing, text is only ever drawn on the canvas.
export type Other = {
  id: number; name: string; look: Appearance;
  x: number; y: number; tx: number; ty: number; flip: boolean; moving: boolean; t: number;
  say: { text: string; life: number } | null; emote: { e: string; life: number } | null;
  /** On a skateboard: the deck, which way it points (eighths), the pose and the height (game/skate). */
  ride: Ride | null;
};
type Ride = { deck: DeckId; eighth: number; pose: number; z: number };
// [deck, eighth, pose, height] as it comes over the wire; anything odd counts as walking.
function readRide(v: unknown): Ride | null {
  if (!Array.isArray(v) || !isDeck(v[0])) return null;
  const n = (x: unknown, max: number) => (typeof x === "number" && x >= 0 && x <= max ? Math.floor(x) : 0);
  return { deck: v[0], eighth: n(v[1], 7), pose: n(v[2], 41), z: n(v[3], 120) };
}
export type NetState = "off" | "connecting" | "online" | "offline";

const SEND_EVERY = 0.1;

export class Presence {
  others = new Map<number, Other>();
  state: NetState = "off";
  inst = 0;
  count = 1;
  emotes: string[] = [];
  me = 0;
  private ws: WebSocket | null = null;
  private sendT = 0;
  private last = { x: 0, y: 0, f: 1, m: 0, r: 0 };
  private retry = 0;
  private leap = false;
  /** The next place is no walk but a jump (a door that leads somewhere else): the server is told, or it would pull us back. */
  jump() { this.leap = this.state === "online"; }
  // Set by the server when it rejects a move as too fast; the hub snaps back there.
  fix: { x: number; y: number } | null = null;

  constructor(private url: string, private hello: () => { name: string; look: Appearance; x: number; y: number }) {}

  // Leaving town for a Night Shift drops the connection on purpose (everyone sees you leave); no retries then.
  private paused = false;
  connect() {
    this.paused = false;
    if (!this.url || this.ws) return;
    this.state = "connecting";
    let ws: WebSocket;
    try { ws = new WebSocket(this.url); } catch { this.state = "offline"; return; }
    this.ws = ws;
    ws.onopen = () => { const h = this.hello(); ws.send(JSON.stringify({ t: "hello", name: h.name, look: h.look, x: Math.round(h.x), y: Math.round(h.y) })); };
    ws.onmessage = (ev) => { try { this.receive(JSON.parse(String(ev.data))); } catch { /* ignore malformed */ } };
    ws.onclose = () => {
      if (this.ws !== ws) return; // left on purpose, and perhaps already back with a new one
      this.ws = null; this.leap = false; this.others.clear(); this.count = 1;
      if (this.paused) { this.state = "off"; return; }
      this.state = "offline";
      // Try again a little later, backing off to half a minute.
      this.retry = Math.min(30, (this.retry || 2) * 2);
      setTimeout(() => { if (!this.paused) this.connect(); }, this.retry * 1000);
    };
  }
  pause() { this.paused = true; const ws = this.ws; this.ws = null; ws?.close(); this.others.clear(); this.state = "off"; }

  private receive(m: { t: string; [k: string]: unknown }) {
    if (m.t === "welcome") {
      this.state = "online"; this.retry = 0;
      this.me = Number(m.id); this.inst = Number(m.inst); this.emotes = Array.isArray(m.emotes) ? (m.emotes as string[]).slice(0, 12) : [];
      this.others.clear();
      for (const p of (m.players as unknown[]) ?? []) this.add(p);
      this.count = this.others.size + 1;
    } else if (m.t === "join") { this.add(m.p); this.count = this.others.size + 1; }
    else if (m.t === "leave") { this.others.delete(Number(m.id)); this.count = this.others.size + 1; }
    else if (m.t === "state") {
      for (const row of (m.ps as unknown[]) ?? []) {
        if (!Array.isArray(row)) continue;
        const o = this.others.get(Number(row[0]));
        if (!o) continue;
        o.tx = Number(row[1]) || o.tx; o.ty = Number(row[2]) || o.ty; o.flip = row[3] === -1; o.moving = row[4] === 1; o.ride = readRide(row[5]);
      }
      if (typeof m.n === "number") this.count = m.n;
    } else if (m.t === "chat") {
      const o = this.others.get(Number(m.id));
      if (o) o.say = { text: String(m.text ?? "").slice(0, 80), life: 6 };
      else if (Number(m.id) === this.me) this.onOwnChat?.(String(m.text ?? "").slice(0, 80));
    } else if (m.t === "emote") {
      const o = this.others.get(Number(m.id));
      if (o) o.emote = { e: String(m.e), life: 2.5 };
      else if (Number(m.id) === this.me) this.onOwnEmote?.(String(m.e));
    } else if (m.t === "fix") { this.fix = { x: Number(m.x), y: Number(m.y) }; }
  }
  // Your own chat and emotes come back from the server (so you only see what everyone else sees).
  onOwnChat?: (text: string) => void;
  onOwnEmote?: (e: string) => void;

  private add(v: unknown) {
    const p = v as { id?: unknown; name?: unknown; look?: unknown; x?: unknown; y?: unknown; f?: unknown; m?: unknown; r?: unknown };
    const id = Number(p?.id);
    if (!id || id === this.me) return;
    const x = Number(p.x) || 0, y = Number(p.y) || 0;
    this.others.set(id, { id, name: String(p.name ?? "Waker").slice(0, 16), look: sanitizeAppearance(p.look), x, y, tx: x, ty: y, flip: p.f === -1, moving: p.m === 1, t: Math.random() * 5, say: null, emote: null, ride: readRide(p.r) });
  }

  // Each frame: ease everyone toward their latest position, age bubbles, and send our own position when it changed.
  update(dt: number, x: number, y: number, flip: boolean, moving: boolean, ride: Ride | null = null) {
    for (const o of this.others.values()) {
      const k = Math.min(1, dt * 10), d = Math.hypot(o.tx - o.x, o.ty - o.y);
      if (d > 200) { o.x = o.tx; o.y = o.ty; } else { o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; }
      if (Math.abs(o.tx - o.x) > 0.5) o.flip = o.tx < o.x;
      o.t += dt;
      if (o.say && (o.say.life -= dt) <= 0) o.say = null;
      if (o.emote && (o.emote.life -= dt) <= 0) o.emote = null;
    }
    if (this.state !== "online" || !this.ws) return;
    this.sendT -= dt;
    const f = flip ? -1 : 1, m = moving ? 1 : 0, rx = Math.round(x), ry = Math.round(y), L = this.last;
    const r = ride ? 1 + ride.eighth + 8 * (ride.pose + 42 * (ride.z + 121 * DECK_IDS.indexOf(ride.deck))) : 0; // one number for "has anything changed"
    if (this.sendT > 0 || (rx === L.x && ry === L.y && f === L.f && m === L.m && r === L.r)) return;
    this.sendT = SEND_EVERY;
    L.x = rx; L.y = ry; L.f = f; L.m = m; L.r = r;
    const j = this.leap ? { j: 1 } : {}; this.leap = false;
    this.ws.send(JSON.stringify(ride ? { t: "move", x: rx, y: ry, f, m, ...j, r: [ride.deck, ride.eighth, ride.pose, Math.min(120, Math.max(0, ride.z))] } : { t: "move", x: rx, y: ry, f, m, ...j }));
  }
  chat(text: string) { if (this.state === "online") this.ws?.send(JSON.stringify({ t: "chat", text: text.slice(0, 80) })); }
  emote(e: string) { if (this.state === "online") this.ws?.send(JSON.stringify({ t: "emote", e })); }
}
