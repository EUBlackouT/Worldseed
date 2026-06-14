/**
 * Build Electron / Windows taskbar icons from build/app-icon.svg.
 * Run: npm run icons
 */
import sharp from "sharp";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const svgPath = path.join(root, "build", "app-icon.svg");
const outDir = path.join(root, "build");

if (!fs.existsSync(svgPath)) {
  console.error("Missing build/app-icon.svg");
  process.exit(1);
}

const svg = fs.readFileSync(svgPath);
const sizes = [16, 24, 32, 48, 64, 128, 256];

fs.mkdirSync(outDir, { recursive: true });

for (const size of sizes) {
  const out = path.join(outDir, `icon-${size}.png`);
  await sharp(svg).resize(size, size).png().toFile(out);
  console.log("wrote", path.relative(root, out));
}

await sharp(svg).resize(512, 512).png().toFile(path.join(outDir, "icon.png"));
console.log("wrote build/icon.png");

// Multi-size PNG set for electron-builder / Windows .ico synthesis.
await sharp(svg).resize(256, 256).png().toFile(path.join(outDir, "icon-256.png"));

// electron-builder accepts a 256+ PNG at build/icon.ico path on Windows and
// converts it; we also emit a proper .ico when to-ico is available.
try {
  const toIco = (await import("to-ico")).default;
  const pngs = await Promise.all(
    [16, 32, 48, 64, 128, 256].map(async (size) => {
      return sharp(svg).resize(size, size).png().toBuffer();
    }),
  );
  fs.writeFileSync(path.join(outDir, "icon.ico"), await toIco(pngs));
  console.log("wrote build/icon.ico");
} catch {
  // Fallback: copy 256 PNG — Electron accepts PNG on Windows for dev runs.
  fs.copyFileSync(path.join(outDir, "icon-256.png"), path.join(outDir, "icon.ico"));
  console.log("wrote build/icon.ico (PNG fallback — run npm i -D to-ico for true .ico)");
}
