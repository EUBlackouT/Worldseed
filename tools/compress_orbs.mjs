/** Lossless-ish PNG resize/compress for orb assets. Run: node tools/compress_orbs.mjs */
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const dir = join(import.meta.dirname, "../src/assets");
const targets = readdirSync(dir).filter((f) => f.startsWith("orb_") && f.endsWith(".png"));

for (const file of targets) {
  const path = join(dir, file);
  const before = statSync(path).size;
  const img = sharp(path);
  const meta = await img.metadata();
  const maxDim = Math.max(meta.width ?? 0, meta.height ?? 0);
  let pipeline = img;
  if (maxDim > 512) {
    pipeline = pipeline.resize(512, 512, { fit: "inside", withoutEnlargement: true });
  }
  await pipeline.png({ compressionLevel: 9, palette: false }).toFile(path + ".tmp");
  const after = statSync(path + ".tmp").size;
  await sharp(path + ".tmp").toFile(path);
  const { unlinkSync } = await import("node:fs");
  unlinkSync(path + ".tmp");
  console.log(`${file}: ${(before / 1024).toFixed(0)}KB → ${(after / 1024).toFixed(0)}KB`);
}
