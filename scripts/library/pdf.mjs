// Prints every book to library/assets/books/pdf/<slug>.pdf. `npm run lib:pdf`
// Needs once:  npm install --save-dev playwright   and   npx playwright install chromium
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { chromium } from "playwright";
import { serve, LIB } from "./serve.mjs";

const sandbox = {};
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(LIB, "assets/data/projects.js"), "utf8"), sandbox);

const out = path.join(LIB, "assets/books/pdf");
fs.mkdirSync(out, { recursive: true });
const { server, url } = await serve(0);
const browser = await chromium.launch({ executablePath: process.env.PDF_BROWSER || undefined });
try {
  const page = await browser.newPage();
  for (const { slug } of sandbox.NEXT.projects) {
    await page.goto(`${url}/print.html?p=${slug}`);
    await page.waitForFunction(() => window.__ready === true);
    const file = path.join(out, `${slug}.pdf`);
    await page.pdf({ path: file, preferCSSPageSize: true, printBackground: true });
    console.log(`  ${slug}.pdf  ${Math.round(fs.statSync(file).size / 1024)} KB`);
  }
} finally {
  await browser.close();
  server.close();
}
