// Encrypts the private playtest bundle so it can sit on a public static host.
// Usage: node tools/protect.mjs <distDir> <outDir> <password> <basePath>
// The page only ships a password form; the game code is AES-GCM encrypted
// with a key derived from the password (PBKDF2-SHA256) and decrypted in the browser.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, cpSync, rmSync } from "node:fs";
import { join } from "node:path";
import { webcrypto as crypto } from "node:crypto";

const [dist, out, password, basePath = "./"] = process.argv.slice(2);
if (!dist || !out || !password) throw Error("usage: protect.mjs <distDir> <outDir> <password>");
// Git Bash rewrites "/x/" into a Windows path; refuse it instead of shipping a broken page.
if (!/^(\.\/|\/)[^:]*$/.test(basePath)) throw Error(`basePath must be a URL path like /SECRETPATH/, got ${basePath} (in Git Bash set MSYS_NO_PATHCONV=1)`);
const assets = readdirSync(join(dist, "assets"));
const js = assets.find((f) => f.endsWith(".js"));
const css = assets.find((f) => f.endsWith(".css"));
const payload = JSON.stringify({ js: readFileSync(join(dist, "assets", js), "utf8"), css: css ? readFileSync(join(dist, "assets", css), "utf8") : "" });

const ITER = 250000;
const salt = crypto.getRandomValues(new Uint8Array(16));
const iv = crypto.getRandomValues(new Uint8Array(12));
const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveKey"]);
const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: ITER, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(payload)));

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
// Static media (fonts, portraits) are not secret; copy everything except the code.
cpSync(dist, out, { recursive: true, filter: (src) => !/\.(js|css|html)$/.test(src) || src.includes("draco") });
rmSync(join(out, "models"), { recursive: true, force: true });
rmSync(join(out, "draco"), { recursive: true, force: true });
for (const f of [js, css]) if (f) rmSync(join(out, "assets", f), { force: true });
writeFileSync(join(out, "payload.bin"), Buffer.concat([Buffer.from(salt), Buffer.from(iv), Buffer.from(cipher)]));

writeFileSync(join(out, "index.html"), `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<meta name="robots" content="noindex, nofollow"/><meta name="referrer" content="no-referrer"/><title>Private</title>
<style id="gate-style">html,body{margin:0;height:100%;background:#0d0e18;color:#ece4d0;font:15px system-ui,sans-serif}
#gate{height:100%;display:grid;place-items:center}form{display:grid;gap:10px;width:min(320px,86vw)}
input,button{font:inherit;padding:11px 12px;border-radius:6px;border:1px solid #3a3e5c;background:#161827;color:inherit}
button{background:#f0c060;color:#1a1208;border:0;font-weight:600;cursor:pointer}p{margin:0;min-height:1.2em;color:#ff8a7a;font-size:13px}</style></head>
<body><div id="gate"><form id="f"><input id="pw" type="password" placeholder="Password" autocomplete="current-password" autofocus required/><button>Enter</button><p id="msg"></p></form></div><div id="app"></div>
<script>
const ITER=${ITER};
async function open(pw){
  const buf=new Uint8Array(await (await fetch(${JSON.stringify(basePath + "payload.bin")},{cache:"no-store"})).arrayBuffer());
  const salt=buf.slice(0,16),iv=buf.slice(16,28),data=buf.slice(28);
  const base=await crypto.subtle.importKey("raw",new TextEncoder().encode(pw),"PBKDF2",false,["deriveKey"]);
  const key=await crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:ITER,hash:"SHA-256"},base,{name:"AES-GCM",length:256},false,["decrypt"]);
  const plain=await crypto.subtle.decrypt({name:"AES-GCM",iv},key,data);
  const {js,css}=JSON.parse(new TextDecoder().decode(plain));
  try{sessionStorage.setItem("pk",pw)}catch{}
  document.getElementById("gate").remove();document.getElementById("gate-style").remove(); // its colours for text and buttons are not the game's
  const style=document.createElement("style");style.textContent=css;document.head.appendChild(style);
  // Inline module script: works under a CSP that allows unsafe-inline but not blob: scripts.
  const script=document.createElement("script");script.type="module";script.textContent=js;document.body.appendChild(script);
}
const f=document.getElementById("f"),msg=document.getElementById("msg");
f.onsubmit=async(e)=>{e.preventDefault();msg.textContent="";f.querySelector("button").disabled=true;
  try{await open(document.getElementById("pw").value.trim())}catch{msg.textContent="Wrong password.";f.querySelector("button").disabled=false}};
let saved=null;try{saved=sessionStorage.getItem("pk")}catch{}
if(saved)open(saved).catch(()=>{try{sessionStorage.removeItem("pk")}catch{}});
</script></body></html>
`);
console.log("protected", out, "js", js, "css", css, "bytes", cipher.length);
