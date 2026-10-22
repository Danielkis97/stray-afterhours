// Tiny static server that mounts a folder under a URL prefix, for testing sub-path builds.
// Usage: node tools/serve-prefix.mjs <dir> <prefix> <port>
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize } from "node:path";

const [dir, prefix, port] = process.argv.slice(2);
const types = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".bin": "application/octet-stream", ".png": "image/png" };
createServer(async (req, res) => {
  let p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (!p.startsWith(prefix)) { res.writeHead(404); return res.end("not found"); }
  p = normalize(p.slice(prefix.length)).replace(/^([/\\])+/, "");
  let file = join(dir, p);
  try { if ((await stat(file)).isDirectory()) file = join(file, "index.html"); } catch { /* falls through */ }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": types[extname(file)] ?? "application/octet-stream", ...(process.env.CSP ? { "content-security-policy": process.env.CSP } : {}) });
    res.end(body);
  } catch { res.writeHead(404); res.end("not found"); }
}).listen(+port, "127.0.0.1", () => console.log(`serving ${dir} at http://127.0.0.1:${port}${prefix}`));
