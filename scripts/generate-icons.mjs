// Generate Android app icons from screen.png.
// Legacy launcher icons keep the square artwork.
// Adaptive icon foregrounds are generated as transparent assets so the
// launcher background color can render edge-to-edge without a dark border.
import sharp from 'sharp';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { mkdirSync } from 'fs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, '..');
const SRC = join(ROOT, 'ChatGpt Image.png');
const RES = join(ROOT, 'android', 'app', 'src', 'main', 'res');
const FOREGROUND_RATIO = 66 / 108;
const BACKGROUND_FILL = '#1c362a';

// Android icon sizes per density
const DENSITIES = {
  mdpi:    { launcher: 48,  foreground: 108,  round: 48  },
  hdpi:    { launcher: 72,  foreground: 162,  round: 72  },
  xhdpi:   { launcher: 96,  foreground: 216,  round: 96  },
  xxhdpi:  { launcher: 144, foreground: 324,  round: 144 },
  xxxhdpi: { launcher: 192, foreground: 432,  round: 192 },
};

async function resize(input, size) {
  return input
    .clone()
    .resize(size, size, { fit: 'cover', position: 'center' })
    .png()
    .toBuffer();
}

async function generateRound(input, size) {
  const svgMask = Buffer.from(
    `<svg width="${size}" height="${size}">
      <circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="black"/>
    </svg>`
  );
  const mask = await sharp(svgMask).resize(size, size).png().toBuffer();

  const resized = await input
    .clone()
    .resize(size, size, { fit: 'cover', position: 'center' })
    .png()
    .toBuffer();

  return sharp(resized)
    .composite([{ input: mask, blend: 'dest-in' }])
    .png()
    .toBuffer();
}

function logoSource(input) {
  return input.clone();
}

async function sampleBackground(input) {
  const probeSize = 48;
  const { data, info } = await input
    .clone()
    .resize(probeSize, probeSize, { fit: 'fill' })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const points = [
    [2, 2],
    [probeSize - 3, 2],
    [2, probeSize - 3],
    [probeSize - 3, probeSize - 3],
    [probeSize / 2, 2],
    [probeSize / 2, probeSize - 3],
  ];

  const total = { r: 0, g: 0, b: 0 };
  for (const [x, y] of points) {
    const ix = (Math.round(y) * info.width + Math.round(x)) * info.channels;
    total.r += data[ix];
    total.g += data[ix + 1];
    total.b += data[ix + 2];
  }

  return {
    r: Math.round(total.r / points.length),
    g: Math.round(total.g / points.length),
    b: Math.round(total.b / points.length),
  };
}

function colorDistance(r, g, b, ref) {
  return Math.sqrt(
    (r - ref.r) ** 2 +
    (g - ref.g) ** 2 +
    (b - ref.b) ** 2
  );
}

async function createTransparentForeground(input) {
  const { data, info } = await input
    .clone()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const bg = await sampleBackground(input);
  const out = Buffer.from(data);
  const softStart = 18;
  const softEnd = 52;
  const alphaFloor = 20;

  let minX = info.width;
  let minY = info.height;
  let maxX = 0;
  let maxY = 0;

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const idx = (y * info.width + x) * info.channels;
      const r = out[idx];
      const g = out[idx + 1];
      const b = out[idx + 2];
      const a = out[idx + 3];
      const dist = colorDistance(r, g, b, bg);

      if (dist <= softStart) {
        out[idx + 3] = 0;
      } else if (dist < softEnd) {
        const factor = (dist - softStart) / (softEnd - softStart);
        out[idx + 3] = Math.round(a * factor);
      }

      if (out[idx + 3] > alphaFloor) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (minX > maxX || minY > maxY) {
    throw new Error('Failed to isolate adaptive foreground from source artwork.');
  }

  const padding = Math.round(Math.min(info.width, info.height) * 0.03);
  const left = Math.max(0, minX - padding);
  const top = Math.max(0, minY - padding);
  const width = Math.min(info.width - left, maxX - minX + 1 + padding * 2);
  const height = Math.min(info.height - top, maxY - minY + 1 + padding * 2);

  return sharp(out, {
    raw: {
      width: info.width,
      height: info.height,
      channels: info.channels,
    },
  })
    .extract({ left, top, width, height })
    .png()
    .toBuffer();
}

async function generateForeground(input, fgSize) {
  const iconSize = Math.round(fgSize * FOREGROUND_RATIO);
  const trimmed = await createTransparentForeground(input);
  const icon = await sharp(trimmed)
    .resize(iconSize, iconSize, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  const left = Math.round((fgSize - iconSize) / 2);
  const top = Math.round((fgSize - iconSize) / 2);

  return sharp({
    create: {
      width: fgSize,
      height: fgSize,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: icon, left, top }])
    .png()
    .toBuffer();
}

async function main() {
  console.log(`Reading source: ${SRC}`);
  const source = sharp(SRC);
  const meta = await source.metadata();
  console.log(`Source dimensions: ${meta.width}x${meta.height}, format: ${meta.format}`);
  console.log(`Adaptive icon background: ${BACKGROUND_FILL}`);
  const logo = logoSource(source);

  for (const [density, sizes] of Object.entries(DENSITIES)) {
    const dir = join(RES, `mipmap-${density}`);
    mkdirSync(dir, { recursive: true });

    // 1. ic_launcher.png
    const launcherBuf = await resize(logo, sizes.launcher);
    await sharp(launcherBuf).toFile(join(dir, 'ic_launcher.png'));
    console.log(`  ${density}: ic_launcher.png (${sizes.launcher}x${sizes.launcher})`);

    // 2. ic_launcher_round.png (circular)
    const roundBuf = await generateRound(logo, sizes.round);
    await sharp(roundBuf).toFile(join(dir, 'ic_launcher_round.png'));
    console.log(`  ${density}: ic_launcher_round.png (${sizes.round}x${sizes.round})`);

    // 3. ic_launcher_foreground.png (adaptive icon foreground)
    const fgBuf = await generateForeground(logo, sizes.foreground);
    await sharp(fgBuf).toFile(join(dir, 'ic_launcher_foreground.png'));
    console.log(`  ${density}: ic_launcher_foreground.png (${sizes.foreground}x${sizes.foreground})`);
  }

  console.log('\nAll icons generated successfully!');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
