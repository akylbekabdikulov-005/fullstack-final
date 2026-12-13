// Usage: node media.mjs optimize <inputDir> <outputDir> [--sizes 480,960,1920] [--quality 80]
//
// For every jpg/png/svg/webp in <inputDir> writes to <outputDir>:
//   name.webp            the largest size (<= 1920 px wide, or the --sizes maximum)
//   name-480.webp ...    one file per requested width (never upscaled)
// and prints the matching game.json image snippet (width/height/widths).
// The frontend builds <img srcset> from this naming convention (components/Img.tsx).
import { mkdir, readdir } from 'node:fs/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';

const [cmd, inDir, outDir, ...rest] = process.argv.slice(2);
if (cmd !== 'optimize' || !inDir || !outDir) {
  console.error('Usage: node media.mjs optimize <inputDir> <outputDir> [--sizes 480,960,1920] [--quality 80]');
  process.exit(2);
}
const opt = (name, fallback) => {
  const i = rest.indexOf(`--${name}`);
  return i >= 0 ? rest[i + 1] : fallback;
};
const sizes = opt('sizes', '480,960,1920').split(',').map(Number).sort((a, b) => a - b);
const quality = Number(opt('quality', '80'));
const max = sizes[sizes.length - 1];

await mkdir(outDir, { recursive: true });
for (const file of (await readdir(inDir)).sort()) {
  const ext = extname(file).toLowerCase();
  if (!['.jpg', '.jpeg', '.png', '.svg', '.webp'].includes(ext)) continue;
  const name = basename(file, extname(file));
  const input = join(inDir, file);

  // SVG is rasterised at the target width (density scales vector art).
  const base = () => sharp(input, ext === '.svg' ? { density: 192 } : {});
  const meta = await base().metadata();
  const ratio = meta.height / meta.width;
  const fullW = ext === '.svg' ? max : Math.min(meta.width, max);

  const widths = sizes.filter((w) => w <= fullW);
  await base().resize({ width: fullW }).webp({ quality }).toFile(join(outDir, `${name}.webp`));
  for (const w of widths) {
    await base().resize({ width: w }).webp({ quality }).toFile(join(outDir, `${name}-${w}.webp`));
  }
  const entry = { src: `<folder>/${name}.webp`, alt: '<describe the image>', width: fullW, height: Math.round(fullW * ratio), widths };
  console.log(`${file} ->`, JSON.stringify(entry));
}
