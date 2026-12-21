import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const dir = mkdtempSync(join(tmpdir(), "media-seed-"));
const manifest = join(dir, "manifest.json");
writeFileSync(
  manifest,
  JSON.stringify({
    properties: [
      {
        slug: "sunrise",
        thumbnail_r2_key: "properties/sunrise/photos/01.webp",
        video_poster_r2_key: "properties/sunrise/poster.webp",
        photos: [{ r2_key: "properties/sunrise/photos/01.webp", sort_order: 1, alt: "Front" }],
      },
    ],
  }),
);

const sql = execFileSync("node", ["scripts/generate-media-seed.mjs", manifest], { encoding: "utf8" });
for (const needle of [
  "INSERT OR IGNORE INTO property_photos",
  "thumbnail_r2_key",
  "video_poster_r2_key",
  "properties/sunrise/photos/01.webp",
]) {
  if (!sql.includes(needle)) {
    throw new Error(`Generated SQL missing: ${needle}`);
  }
}
console.log("generate-media-seed: ok");
