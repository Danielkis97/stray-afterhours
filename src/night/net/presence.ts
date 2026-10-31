import { sanitizeAppearance, type Appearance } from "../gfx/avatar";

// Other real players in the Undercity (server/undercity.mjs). Positions arrive about ten times a second and are
// eased toward on every frame; chat lines and emotes show for a few seconds. Everything that came over the
// network is untrusted: looks are cleaned before drawing, text is only ever drawn on the canvas.
export type Other = {
  id: number; name: string; look: Appearance;
  x: number; y: number; tx: number; ty: number; flip: boolean; moving: boolean; t: number;
  say: { text: string; life: number } | null; emote: { e: string; life: number } | null;
};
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
  private last = { x: 0, y: 0, f: 1, m: 0 };
  private retry = 0;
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
      this.ws = null; this.others.clear(); this.count = 1;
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
        o.tx = Number(row[1]) || o.tx; o.ty = Number(row[2]) || o.ty; o.flip = row[3] === -1; o.moving = row[4] === 1;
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
    const p = v as { id?: unknown; name?: unknown; look?: unknown; x?: unknown; y?: unknown; f?: unknown; m?: unknown };
    const id = Number(p?.id);
    if (!id || id === this.me) return;
    const x = Number(p.x) || 0, y = Number(p.y) || 0;
    this.others.set(id, { id, name: String(p.name ?? "Stray").slice(0, 16), look: sanitizeAppearance(p.look), x, y, tx: x, ty: y, flip: p.f === -1, moving: p.m === 1, t: Math.random() * 5, say: null, emote: null });
  }

  // Each frame: ease everyone toward their latest position, age bubbles, and send our own position when it changed.
  update(dt: number, x: number, y: number, flip: boolean, moving: boolean) {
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
    const f = flip ? -1 : 1, m = moving ? 1 : 0, rx = Math.round(x), ry = Math.round(y);
    if (this.sendT > 0 || (rx === this.last.x && ry === this.last.y && f === this.last.f && m === this.last.m)) return;
    this.sendT = SEND_EVERY;
    this.last = { x: rx, y: ry, f, m };
    this.ws.send(JSON.stringify({ t: "move", x: rx, y: ry, f, m }));
  }
  chat(text: string) { if (this.state === "online") this.ws?.send(JSON.stringify({ t: "chat", text: text.slice(0, 80) })); }
  emote(e: string) { if (this.state === "online") this.ws?.send(JSON.stringify({ t: "emote", e })); }
}
