import { test, expect } from "@playwright/test";

// The server of the shared town on its own, no browser: nothing a client sends may end it, a walk has a top speed, and only a jump
// that says so (the door of a story that leads somewhere else) goes further.
const PORT = 3155;
type Msg = { t: string; [k: string]: unknown };
type Client = { got: Msg[]; send: (m: unknown) => void; raw: (s: string) => void; tear: () => void; shut: () => void; open: () => boolean; next: (t: string, from?: number) => Promise<Msg> };

test("broken messages end nobody's town, and only a jump that says so goes further than a walk", async () => {
  process.env.ORIGINS ??= "http://127.0.0.1:3140";
  const path = "../server/undercity.mjs?broken", lib = "ws";
  const { start } = (await import(/* @vite-ignore */ path)) as { start: (port: number) => { close: () => void } };
  const { WebSocket } = (await import(/* @vite-ignore */ lib)) as { WebSocket: new (url: string) => { on: (e: string, f: (d: unknown) => void) => void; send: (s: string) => void; terminate: () => void; readyState: number; _socket: { write: (b: Uint8Array) => void } } };
  const wss = start(PORT), all: Client[] = [];
  const join = async (hello: unknown): Promise<Client> => {
    const ws = new WebSocket(`ws://127.0.0.1:${PORT}`), got: Msg[] = [];
    ws.on("error", () => {}); ws.on("message", (d) => got.push(JSON.parse(String(d))));
    await new Promise((r) => ws.on("open", r));
    const c: Client = { got, send: (m) => ws.send(JSON.stringify(m)), raw: (s) => ws.send(s), tear: () => ws._socket.write(new Uint8Array([0xff, 0xff, 0xff, 0xff, 0xff, 0xff])), shut: () => ws.terminate(), open: () => ws.readyState === 1, next: async (t, from = 0) => { await expect.poll(() => got.slice(from).some((m) => m.t === t), { timeout: 4000 }).toBe(true); return got.slice(from).find((m) => m.t === t)!; } };
    all.push(c); if (hello) c.send(hello); return c;
  };
  try {
    const good = await join({ t: "hello", name: "Good", look: null, x: 1945, y: 2060 }); await good.next("welcome");
    // Names and words that are no text, a list instead of a message, half a message, and far too much of one.
    const odd = await join({ t: "hello", name: { toString: 1 }, look: [1], x: "a", y: null }); expect((await odd.next("welcome")).t).toBe("welcome"); expect(((await good.next("join")).p as { name: string }).name).toBe("Waker");
    for (const m of [{ t: "chat", text: { toString: 1 } }, { t: "chat", text: [{}] }, { t: "emote", e: { valueOf: 1 } }, { t: "move", x: {}, y: [] }, { t: "move", x: 1, y: 1, r: [{}, {}, {}, {}] }, { t: { toString: 1 } }, [], 7, null]) odd.send(m);
    odd.raw("{"); odd.raw("x".repeat(5000)); await expect.poll(() => odd.open(), { timeout: 4000 }).toBe(false); await good.next("leave");
    const torn = await join(null); torn.tear(); await expect.poll(() => torn.open(), { timeout: 4000 }).toBe(false);
    // The town goes on for the other one.
    let at = good.got.length; good.send({ t: "chat", text: "still here" }); expect((await good.next("chat", at)).text).toBe("still here");
    // A step is fine, a leap is pulled back, a jump that says so stands, and the next one has to wait.
    const seen = await join({ t: "hello", name: "Seen", look: null, x: 1900, y: 2060 }); await seen.next("welcome");
    at = seen.got.length; good.send({ t: "move", x: 1950, y: 2060, f: 1, m: 1 }); await seen.next("state", at);
    at = good.got.length; good.send({ t: "move", x: 2211, y: 3424, f: 1, m: 0 }); const back = await good.next("fix", at); expect([back.x, back.y]).toEqual([1950, 2060]);
    at = seen.got.length; const was = good.got.length; good.send({ t: "move", x: 2211, y: 3424, f: 1, m: 0, j: 1 }); const st = await seen.next("state", at); expect((st.ps as number[][])[0].slice(1, 3)).toEqual([2211, 3424]); expect(good.got.slice(was).some((m) => m.t === "fix")).toBe(false);
    at = good.got.length; good.send({ t: "move", x: 832, y: 614, f: 1, m: 0, j: 1 }); await good.next("fix", at);
    // Somebody who floods the server is not heard more often than anybody else.
    at = good.got.length; for (let i = 0; i < 400; i++) seen.send({ t: "move", x: 3000 + i, y: 100, f: 1, m: 0 }); await seen.next("fix"); await new Promise((r) => setTimeout(r, 300)); expect(seen.got.filter((m) => m.t === "fix").length).toBeLessThan(110); expect(good.open()).toBe(true);
  } finally { for (const c of all) c.shut(); wss.close(); }
});
