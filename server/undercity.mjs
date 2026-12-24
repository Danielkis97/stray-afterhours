// The shared Undercity (owner 27.10.: "the Undercity is where ALL players are", the hub-town principle, our own
// implementation). Every player who walks into town joins an instance of up to CAP players; when one is full a
// new one opens. The server keeps who is where, relays movement at 10 Hz, and passes on chat and emotes.
//
// It trusts nothing the client sends: names and chat are cleaned and length-capped, chat and emotes are rate
// limited, emotes come from a fixed list, and a position that moves faster than anyone can walk is pulled back.
// Only a jump that says so (a door that leads somewhere else) may go anywhere, once every few seconds. No message, however
// broken, may end the server: it is the town of everybody else, too.
// Appearance is relayed as given; every client cleans it again before drawing (gfx/avatar sanitizeAppearance).
//
// Run: node server/undercity.mjs   (PORT, default 3141; ORIGINS, comma-separated allowed page origins)
import { WebSocketServer } from "ws";

const PORT = Number(process.env.PORT ?? 3141);
const ORIGINS = (process.env.ORIGINS ?? "http://127.0.0.1:3140,http://localhost:3140").split(",").map((s) => s.trim()).filter(Boolean);
const CAP = Number(process.env.CAP ?? 40);
const TICK = 100; // ms between state broadcasts
// The open world in world pixels: the whole map (256 x 256 tiles of 16 px) without its outer two tiles.
const BOUNDS = { x0: 2 * 16, y0: 2 * 16, x1: 254 * 16, y1: 254 * 16 };
const MAX_SPEED = 260; // px/s on foot; walking is ~105, plus network jitter
const JUMP_EVERY = 2500; // ms between two jumps
const PER_SECOND = 40; // messages a client may send; the game sends about twelve
const RIDE_SPEED = 470; // px/s for riders only; the skateboard does ~340 on ice (src/night/game/skate.ts), plus network jitter
// The skateboards (src/night/data/boards.ts, DECK_IDS): keep the two lists the same.
export const DECKS = ["alley", "milk", "koi", "noodle", "cheese", "paint", "petal", "nine", "trip", "toybox", "tag", "comet", "forty", "small", "way", "scales"];
export const EMOTES = ["wave", "heart", "laugh", "dance", "gg", "angry"];

let nextId = 1;
const instances = []; // [{ id, players: Map<id, Player> }]

function cleanName(v) {
  const s = (typeof v === "string" ? v : "").replace(/[^A-Za-z0-9 _.-]/g, "").trim().slice(0, 16);
  return s || "Waker";
}
function cleanChat(v) {
  // Control characters, zero-width marks and direction overrides are dropped (code points, so this file stays ASCII).
  const bad = (c) => c < 32 || (c >= 0x7f && c <= 0x9f) || (c >= 0x200b && c <= 0x200f) || (c >= 0x2028 && c <= 0x202e) || (c >= 0x2066 && c <= 0x2069);
  return [...(typeof v === "string" ? v : "")].filter((ch) => !bad(ch.codePointAt(0))).join("").replace(/\s+/g, " ").trim().slice(0, 80);
}
// A ride: [deck, eighth of a turn, pose, height]. Anything else counts as walking.
function cleanRide(v) {
  if (!Array.isArray(v) || v.length !== 4 || !DECKS.includes(v[0])) return null;
  const n = v.slice(1);
  return n.every((x) => Number.isInteger(x) && x >= 0) && n[0] < 8 && n[1] < 42 && n[2] <= 120 ? [v[0], n[0], n[1], n[2]] : null;
}
const num = (v, lo, hi) => (typeof v === "number" && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null);

function instanceFor() {
  let inst = instances.find((i) => i.players.size < CAP);
  if (!inst) { inst = { id: instances.length + 1, players: new Map() }; instances.push(inst); }
  return inst;
}
function send(p, msg) { if (p.ws.readyState === 1) p.ws.send(JSON.stringify(msg)); }
function broadcast(inst, msg, except) { const s = JSON.stringify(msg); for (const p of inst.players.values()) if (p !== except && p.ws.readyState === 1) p.ws.send(s); }
const pub = (p) => ({ id: p.id, name: p.name, look: p.look, x: Math.round(p.x), y: Math.round(p.y), f: p.f, m: p.m, ...(p.r ? { r: p.r } : {}) });

export function start(port = PORT) {
  const wss = new WebSocketServer({
    port, maxPayload: 4096,
    verifyClient: ({ origin }) => !origin || ORIGINS.includes("*") || ORIGINS.includes(origin),
  });
  wss.on("connection", (ws) => {
    let p = null, left = PER_SECOND * 2, filled = Date.now();
    ws.isAlive = true;
    ws.on("error", () => {}); // a frame too long or malformed: the library closes this one connection, nothing else happens
    ws.on("pong", () => { ws.isAlive = true; });
    ws.on("message", (raw) => {
      let m;
      try { m = JSON.parse(String(raw)); } catch { return; }
      if (!m || typeof m !== "object") return;
      const now = Date.now();
      left = Math.min(PER_SECOND * 2, left + ((now - filled) / 1000) * PER_SECOND); filled = now;
      if (left < 1) return;
      left--;
      if (!p) {
        if (m.t !== "hello") return;
        const inst = instanceFor();
        const x = num(m.x, BOUNDS.x0, BOUNDS.x1) ?? (BOUNDS.x0 + BOUNDS.x1) / 2, y = num(m.y, BOUNDS.y0, BOUNDS.y1) ?? (BOUNDS.y0 + BOUNDS.y1) / 2;
        // Appearance: an object of short strings only, kept small; clients validate the values themselves.
        const look = m.look && typeof m.look === "object" && JSON.stringify(m.look).length < 800 ? m.look : null;
        p = { id: nextId++, ws, inst, name: cleanName(m.name), look, x, y, f: 1, m: 0, r: null, at: now, jumpAt: 0, chatAt: 0, emoteAt: 0, dirty: true };
        inst.players.set(p.id, p);
        send(p, { t: "welcome", id: p.id, inst: inst.id, emotes: EMOTES, players: [...inst.players.values()].filter((o) => o !== p).map(pub) });
        broadcast(inst, { t: "join", p: pub(p) }, p);
        return;
      }
      if (m.t === "move") {
        const x = num(m.x, BOUNDS.x0, BOUNDS.x1), y = num(m.y, BOUNDS.y0, BOUNDS.y1);
        if (x === null || y === null) return;
        const dt = Math.max(0.05, (now - p.at) / 1000), d = Math.hypot(x - p.x, y - p.y), r = cleanRide(m.r);
        p.at = now;
        const jump = m.j === 1 && now - p.jumpAt >= JUMP_EVERY;
        if (jump) p.jumpAt = now;
        else if (d > (r || p.r ? RIDE_SPEED : MAX_SPEED) * dt + 24) { send(p, { t: "fix", x: Math.round(p.x), y: Math.round(p.y) }); return; }
        p.x = x; p.y = y; p.f = m.f === -1 ? -1 : 1; p.m = m.m ? 1 : 0; p.r = r; p.dirty = true;
      } else if (m.t === "chat") {
        if (now - p.chatAt < 1200) return;
        const text = cleanChat(m.text);
        if (!text) return;
        p.chatAt = now;
        broadcast(p.inst, { t: "chat", id: p.id, text });
      } else if (m.t === "emote") {
        if (now - p.emoteAt < 800 || !EMOTES.includes(m.e)) return;
        p.emoteAt = now;
        broadcast(p.inst, { t: "emote", id: p.id, e: m.e });
      }
    });
    ws.on("close", () => {
      if (!p) return;
      p.inst.players.delete(p.id);
      broadcast(p.inst, { t: "leave", id: p.id });
    });
  });
  // Positions of everyone who moved, per instance, as compact rows [id, x, y, face, moving] and, on a skateboard, [deck, eighth, pose, height].
  const tick = setInterval(() => {
    for (const inst of instances) {
      const rows = [];
      for (const p of inst.players.values()) if (p.dirty) { rows.push(p.r ? [p.id, Math.round(p.x), Math.round(p.y), p.f, p.m, p.r] : [p.id, Math.round(p.x), Math.round(p.y), p.f, p.m]); p.dirty = false; }
      if (rows.length) broadcast(inst, { t: "state", ps: rows, n: inst.players.size });
    }
  }, TICK);
  // Drop connections that stopped answering.
  const beat = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.isAlive) { ws.terminate(); continue; } ws.isAlive = false; ws.ping(); }
  }, 15000);
  wss.on("close", () => { clearInterval(tick); clearInterval(beat); });
  return wss;
}

if (process.argv[1]?.endsWith("undercity.mjs")) {
  start();
  console.log(`undercity listening on ${PORT}, origins ${ORIGINS.join(" ")}, ${CAP} per instance`);
}
