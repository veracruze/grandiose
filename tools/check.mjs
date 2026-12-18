// Consistency check for code and docs. Run from the repository root: node tools/check.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";

// ...
process.chdir(fileURLToPath(new URL("..", import.meta.url)));
const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { encoding: "utf8" })
  .split("\n").filter(Boolean).filter((f) => existsSync(f));
const all = new Set(files);
const read = (f) => readFileSync(f, "utf8");
const errors = [];
const fail = (file, msg) => errors.push(`${file}: ${msg}`);

// 1. Every @import and relative url() resolves, with the exact letter case
for (const f of files.filter((f) => f.startsWith("chrome/") && f.endsWith(".css"))) {
  const css = read(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for (const [, url] of css.matchAll(/url\(\s*["']?([^"')]+)/g)) {
    if (/^(data:|chrome:|resource:|file:|about:|https?:|#)/.test(url)) continue;
    // Fonts are downloaded by the installer, so they are not in the repository
    if (url.endsWith(".ttf")) continue;
    if (!all.has(posix.join(posix.dirname(f), url))) fail(f, `missing file: ${url}`);
  }
}

// 2. Script names match the files, in both directions
const scripts = files.filter((f) => f.startsWith("chrome/JS/")).map((f) => posix.basename(f));
const docs = files.filter((f) => f.endsWith(".md") && !/CHANGELOG/.test(f));
const known = new Set(files.map((f) => posix.basename(f).toLowerCase()));
for (const f of [...docs, "chrome/userChrome.css"]) {
  for (const [name] of read(f).matchAll(/\b[A-Za-z_]+\.uc\.js\b/g)) {
    if (!known.has(name.toLowerCase())) fail(f, `names a script that does not exist: ${name}`);
  }
}
const header = read("chrome/userChrome.css");
for (const s of scripts) if (!header.includes(s)) fail("chrome/userChrome.css", `header does not list ${s}`);

// 3. Every uc.* preference named in the docs exists in the code
const code = files.filter((f) => /\.(js|mjs|css|ps1)$/.test(f) && !f.startsWith("tools/")).map(read).join("\n");
for (const f of docs) {
  for (const [, pref] of read(f).matchAll(/`((?:extensions\.)?uc\.[A-Za-z0-9.\-]+[A-Za-z0-9])`/g)) {
    if (/\.(js|css|mjs)$/.test(pref)) continue;
    // uc.railHold.* names are built from a prefix and a key
    const built = pref.startsWith("uc.railHold.") && code.includes(pref.split(".").pop());
    if (!code.includes(pref) && !built) fail(f, `preference not found in code: ${pref}`);
  }
}

// 4. Relative links and their #anchors resolve
const slug = (h) => h.trim().toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, "").replace(/ /g, "-");
const anchors = (f) => new Set([...read(f).matchAll(/^#{1,6} (.+)$/gm)].map((m) => slug(m[1])));
for (const f of files.filter((f) => f.endsWith(".md"))) {
  for (const [, link] of read(f).replace(/```[\s\S]*?```/g, "").matchAll(/\]\(([^)\s]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(link)) continue;
    const [path, hash] = link.split("#");
    const target = path ? posix.join(posix.dirname(f), path) : f;
    if (!all.has(target)) fail(f, `broken link: ${link}`);
    else if (hash && target.endsWith(".md") && !anchors(target).has(hash)) fail(f, `broken anchor: ${link}`);
  }
}

// 5. Every script flag that selfCheck.uc.js tests is set by some other script
const sc = files.includes("chrome/JS/selfCheck.uc.js") ? read("chrome/JS/selfCheck.uc.js") : "";
const others = files.filter((f) => f.startsWith("chrome/JS/") && !f.endsWith("selfCheck.uc.js")).map(read).join("\n");
for (const [, flag] of sc.matchAll(/"(__uc[A-Za-z]+)"/g)) {
  if (!others.includes(flag)) fail("chrome/JS/selfCheck.uc.js", `tests a flag no script sets: ${flag}`);
}

// 6. Every CSS module in chrome/css is imported by userChrome.css
for (const f of files.filter((f) => /^chrome\/css\/.+\.css$/.test(f))) {
  const rel = f.slice("chrome/".length);
  if (!header.includes(`@import url("${rel}")`)) fail("chrome/userChrome.css", `does not import ${rel}`);
}

console.log(errors.length ? errors.join("\n") : "All checks passed.");
process.exit(errors.length ? 1 : 0);
