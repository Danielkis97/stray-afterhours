// Minimal Markdown to HTML for the planning docs (headings, lists, tables, code, emphasis, links).
// Usage: node tools/md2html.mjs <template.html> <out.html> <doc1.md> [doc2.md ...]
import { readFileSync, writeFileSync } from "node:fs";

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slug = (s) => s.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const TAGS = [
  [/\[Fact \+ Proposal\]/g, '<span class="tag fact">Fact</span> <span class="tag prop">Proposal</span>'],
  [/\[Proposal, owner recommendation adopted\]/g, '<span class="tag prop">Proposal</span> <span class="tag fact">owner recommendation</span>'],
  [/\[Fact\]/g, '<span class="tag fact">Fact</span>'],
  [/\[Proposal\]/g, '<span class="tag prop">Proposal</span>'],
  [/\[Cambria, public\]/g, '<span class="tag cam">Cambria, public</span>'],
  [/\[(Unverified[^\]]*)\]/g, '<span class="tag unv">$1</span>'],
];
function inline(s) {
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, "$1<em>$2</em>")
    .replace(/\[([^\]]+)\]\((https?:[^)]+)\)/g, '<a href="$2">$1</a>');
  for (const [re, rep] of TAGS) s = s.replace(re, rep);
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => `<code>${esc(codes[+i])}</code>`);
}
function convert(md, toc, prefix) {
  const lines = md.replace(/\r/g, "").split("\n");
  let out = "", i = 0;
  const list = [];
  const closeLists = (depth) => { while (list.length > depth) out += `</${list.pop()}>`; };
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      closeLists(0);
      let code = "";
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) code += lines[i++] + "\n";
      out += `<pre><code>${esc(code)}</code></pre>`;
      i++;
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      closeLists(0);
      const lvl = h[1].length, text = inline(h[2]), id = prefix + slug(h[2]);
      if (lvl === 2) toc.push({ id, text: h[2].replace(/\[[^\]]+\]/g, "").trim() });
      out += `<h${lvl} id="${id}">${text}</h${lvl}>`;
      i++;
      continue;
    }
    if (/^\|/.test(line)) {
      closeLists(0);
      const rows = [];
      while (i < lines.length && /^\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      out += '<div class="tablewrap"><table><thead><tr>' + cells(rows[0]).map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>";
      for (const r of rows.slice(2)) out += "<tr>" + cells(r).map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>";
      out += "</tbody></table></div>";
      continue;
    }
    const li = line.match(/^(\s*)([-*]|\d+\.)\s+(.*)$/);
    if (li) {
      const depth = Math.floor(li[1].length / 2) + 1, type = /\d/.test(li[2]) ? "ol" : "ul";
      if (list.length < depth) { out += `<${type}>`; list.push(type); }
      else { closeLists(depth); if (list[depth - 1] !== type) { closeLists(depth - 1); out += `<${type}>`; list.push(type); } }
      out += `<li>${inline(li[3])}</li>`;
      i++;
      continue;
    }
    if (/^---+$/.test(line.trim())) { closeLists(0); out += "<hr>"; i++; continue; }
    if (!line.trim()) { closeLists(0); i++; continue; }
    closeLists(0);
    let para = line;
    i++;
    while (i < lines.length && lines[i].trim() && !/^(#|\||```|\s*([-*]|\d+\.)\s|---)/.test(lines[i])) para += " " + lines[i++];
    out += `<p>${inline(para)}</p>`;
  }
  closeLists(0);
  return out;
}

const [tpl, outFile, ...docs] = process.argv.slice(2);
const toc = [];
let body = "";
docs.forEach((d, n) => {
  let md = readFileSync(d, "utf8");
  md = md.replace(/^# [^\n]*\n/, "");
  if (n > 0) body += `<div class="divider"><span>Earlier document</span></div>`;
  body += convert(md, toc, n ? `v1-` : "");
});
const tocHtml = toc.map((t) => `<a href="#${t.id}">${esc(t.text)}</a>`).join("");
writeFileSync(outFile, readFileSync(tpl, "utf8").replace("__TOC__", tocHtml).replace("__BODY__", body));
console.log("wrote", outFile, body.length, "chars,", toc.length, "sections");
