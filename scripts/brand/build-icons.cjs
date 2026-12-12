// Regenerates the logo files from scripts/brand/marks.cjs.
// Usage: node scripts/brand/build-icons.cjs A   (A, B or C)
const fs = require("fs");
const path = require("path");
const { chromium } = require("playwright");
const marks = require("./marks.cjs");
const k = (process.argv[2] || "A").toUpperCase();
const svg = marks[k];
if (!svg) throw new Error("Unknown concept " + k);
const root = path.join(__dirname, "..", "..");
fs.writeFileSync(path.join(root, "src/app/icon.svg"), svg);
fs.writeFileSync(path.join(root, "public/brand/logo-mark.svg"), svg);
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [file, size] of [["src/app/apple-icon.png", 180], ["public/brand/logo-mark-192.png", 192], ["public/brand/logo-mark-512.png", 512], ["public/brand/logo-mark-96.png", 96]]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(root, file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await browser.close();
  console.log("Wrote icons for concept", k);
})();
