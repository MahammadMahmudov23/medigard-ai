#!/usr/bin/env node
// Generates PNG icons for the MediGuard PWA without external dependencies
import { deflateSync } from 'zlib';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT = join(__dirname, '../public/icons');
mkdirSync(OUT, { recursive: true });

// CRC32
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  crcTable[n] = c;
}
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function pngChunk(type, data) {
  const t = Buffer.from(type);
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const crcBuf = Buffer.alloc(4); crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crcBuf]);
}

function makePNG(size, drawFn) {
  const sig = Buffer.from([137,80,78,71,13,10,26,10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; // RGBA

  const raw = [];
  for (let y = 0; y < size; y++) {
    raw.push(0); // filter: None
    for (let x = 0; x < size; x++) {
      const [r, g, b, a] = drawFn(x, y, size);
      raw.push(r, g, b, a);
    }
  }
  const idat = deflateSync(Buffer.from(raw));
  return Buffer.concat([sig, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

// Draw a rounded-square icon with gradient + pill symbol
function drawIcon(x, y, s) {
  const r = s / 2, pad = s * 0.08, cr = s * 0.22;
  const dx = Math.max(Math.abs(x - r) - (r - pad - cr), 0);
  const dy = Math.max(Math.abs(y - r) - (r - pad - cr), 0);
  const dist = Math.sqrt(dx * dx + dy * dy);

  if (dist > cr + 1) return [0, 0, 0, 0]; // outside rounded square

  // Anti-alias edge
  const alpha = dist > cr - 1 ? Math.round((cr + 1 - dist) * 255) : 255;

  // Gradient: top-left = #7C6AF7 (purple), bottom-right = #4FC3F7 (blue)
  const t = (x + y) / (s * 2);
  const bg = [
    Math.round(0x7c + t * (0x4f - 0x7c)),
    Math.round(0x6a + t * (0xc3 - 0x6a)),
    Math.round(0xf7 + t * (0xf7 - 0xf7)),
  ];

  // Draw pill/bolt shape in white (simplified as a white circle in center)
  const cx = x - r, cy = y - r;
  const innerR = s * 0.28;
  const inInner = Math.sqrt(cx * cx + cy * cy) < innerR;

  if (inInner) {
    // White pill capsule
    return [255, 255, 255, alpha];
  }

  return [bg[0], bg[1], bg[2], alpha];
}

// Draw badge (solid circle, white on brand color)
function drawBadge(x, y, s) {
  const r = s / 2;
  const dx = x - r, dy = y - r;
  const dist = Math.sqrt(dx * dx + dy * dy);
  if (dist > r) return [0, 0, 0, 0];
  const alpha = dist > r - 1 ? Math.round((r - dist) * 255) : 255;
  return [0x4f, 0xc3, 0xf7, alpha]; // #4FC3F7
}

const sizes = [72, 96, 128, 192, 384, 512];
for (const s of sizes) {
  writeFileSync(join(OUT, `icon-${s}.png`), makePNG(s, drawIcon));
  console.log(`✓ icon-${s}.png`);
}

// Apple touch icon (180x180, no transparency — iOS requires solid bg)
function drawApple(x, y, s) {
  const [r, g, b, a] = drawIcon(x, y, s);
  if (a < 128) return [0x0a, 0x0e, 0x1a, 255]; // dark bg fill
  return [r, g, b, 255];
}
writeFileSync(join(OUT, 'apple-touch-icon.png'), makePNG(180, drawApple));
console.log('✓ apple-touch-icon.png');

// Badge (72x72)
writeFileSync(join(OUT, 'badge-72.png'), makePNG(72, drawBadge));
console.log('✓ badge-72.png');

// Maskable (512 with padding — safe zone = 40%)
function drawMaskable(x, y, s) {
  const pad = s * 0.1; // 10% padding for safe zone
  const inner = s - pad * 2;
  const ix = (x - pad) * (s / inner);
  const iy = (y - pad) * (s / inner);
  if (ix < 0 || iy < 0 || ix >= s || iy >= s) return [0x0a, 0x0e, 0x1a, 255];
  const [r, g, b] = drawIcon(Math.round(ix), Math.round(iy), s);
  return [r, g, b, 255]; // solid bg for maskable
}
writeFileSync(join(OUT, 'icon-maskable-512.png'), makePNG(512, drawMaskable));
console.log('✓ icon-maskable-512.png');

console.log('\nAll icons generated in public/icons/');
