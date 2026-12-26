// Renders the painted covers into library/assets/books/covers/. `npm run lib:covers`
// Run again whenever a cover, or a project's title or summary, changes.
import path from "node:path";
import { ROOT, browserOptions, ensureDir, makeBundle } from "../lib/env.mjs";

const { selectComposition, renderStill } = await import("@remotion/renderer");
// only these four have a painter; other books use the cover drawn in CSS
const IDS = ["mini-me", "spherex-blink", "minilocker", "next-inc-immersive"];
const out = ensureDir(path.join(ROOT, "library/assets/books/covers"));
const serveUrl = await makeBundle();
const opts = browserOptions();

for (const id of IDS) {
  for (const side of ["front", "back"]) {
    const inputProps = { id, side };
    const composition = await selectComposition({ serveUrl, id: "LibCover", inputProps, ...opts });
    const output = path.join(out, `${id}-${side}.webp`);
    await renderStill({ serveUrl, composition, inputProps, output, imageFormat: "webp", timeoutInMilliseconds: 240000, ...opts });
    console.log(`  ${id}-${side}.webp`);
  }
}
