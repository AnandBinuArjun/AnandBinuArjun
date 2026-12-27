import { SaxesParser } from "saxes";
import { readFileSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
const files = readdirSync("profile/cards").filter((f) => f.endsWith(".svg"));
assert.equal(files.length, 138);
const readme = readFileSync("README.md", "utf8");
assert.equal(readme.match(/<img [^>]*alt="[^"]+"/g).length, 69);
for (const file of files) {
  const svg = readFileSync("profile/cards/" + file, "utf8");
  const parser = new SaxesParser({ xmlns: true });
  parser.on("opentag", (node) =>
    assert(
      ["svg", "rect", "title", "style", "text", "path", "g"].includes(
        node.name,
      ),
    ),
  );
  parser.write(svg).close();
  assert(!/NaN|undefined|:hover|@import/.test(svg));
  assert(
    svg.includes("prefers-reduced-motion:reduce") &&
      svg.includes("data:font/woff2;base64,"),
  );
  assert(readme.includes("profile/cards/" + file));
}
console.log(files.length, "valid self-contained cards");
import sharp from "sharp";
import { existsSync } from "node:fs";
for (const [, href] of readme.matchAll(/href="([^"]+)"/g)) {
  assert(/^https:\/\/|^mailto:|^profile\//.test(href));
  if (href.startsWith("profile/")) assert(existsSync(href));
}
assert(!/sample data/i.test(readme));
assert.equal(readme.match(/<details>/g).length, 9);
// Compare downsampled silhouettes of stable artwork, independent of font rasterisation.
const fixtures = JSON.parse(readFileSync("profile/visual-baseline.json"));
for (const [name, expected] of Object.entries(fixtures)) {
  const source = readFileSync("profile/cards/" + name + ".svg", "utf8")
    .replace(/<text .*?<\/text>/g, "")
    .replace(/<style>[\s\S]*?<\/style>/, "");
  const image = await sharp(Buffer.from(source))
    .resize(32, 12, { fit: "fill" })
    .greyscale()
    .raw()
    .toBuffer();
  const mean =
    [...image].reduce((s, n, i) => s + Math.abs(n - expected[i]), 0) /
    image.length;
  assert(mean < 6, "Artwork regression in " + name);
}
for (const file of ["month", "year"]) {
  const meta = await sharp("profile/exports/" + file + ".png").metadata();
  assert(meta.width === 1080 && meta.height === 1350);
}
console.log("Local links, artwork regression and Wrapped export checks passed");
