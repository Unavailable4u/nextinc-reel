// Copies what the library needs into library/, at the same paths the website uses.
//   npm run lib:sync          website repo: SITE_REPO, default ../nextinc
// The copied data files, fonts and images are never edited here: change them in the website repo and run this again.
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { ROOT, fail } from "../lib/env.mjs";

const site = path.resolve(ROOT, process.env.SITE_REPO || "../nextinc");
const lib = path.join(ROOT, "library");
if (!fs.existsSync(path.join(site, "assets/data"))) fail(`Website repo not found at ${site}.`, "Clone it next to this repo, or set SITE_REPO=<path>.");

let count = 0;
const copy = (from, to) => {
  if (!fs.existsSync(from)) return console.warn(`  missing, skipped: ${from}`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  count++;
};

const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
for (const name of ["site", "projects", "films", "team"]) {
  const rel = `assets/data/${name}.js`;
  copy(path.join(site, rel), path.join(lib, rel));
  vm.runInContext(fs.readFileSync(path.join(site, rel), "utf8"), sandbox, { filename: rel });
}

// every "assets/..." path the data mentions
const media = new Set();
(function walk(v) {
  if (typeof v === "string") { if (v.startsWith("assets/")) media.add(v); }
  else if (v && typeof v === "object") Object.values(v).forEach(walk);
})(sandbox.NEXT);
for (const rel of media) copy(path.join(site, rel), path.join(lib, rel));

for (const f of fs.readdirSync(path.join(site, "assets/fonts"))) copy(path.join(site, "assets/fonts", f), path.join(lib, "assets/fonts", f));

// screenshots that live in this repo (public/screens), used by books.js
const SHOTS = {
  "mini-me": ["01-chat.png", "02-notebooks.png", "03-research.png", "04-plan-architecture.png", "05-plan-blueprint.png", "06-build.png"],
  "next-inc-immersive": ["01-hero.webp", "02-globe.webp", "03-intro.webp"],
};
for (const [slug, files] of Object.entries(SHOTS))
  for (const f of files) copy(path.join(ROOT, "public/screens", slug, f), path.join(lib, "assets/books/shots", slug, f));

console.log(`lib:sync  ${count} files copied from ${site}`);
