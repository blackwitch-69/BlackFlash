import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const OUTPUT = path.resolve(__dirname, '..', 'electron', 'icon.png');

const SIZE = 256;
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return;
  const idx = (y * SIZE + x) * 4;
  if (a >= 255) {
    pixels[idx] = r;
    pixels[idx + 1] = g;
    pixels[idx + 2] = b;
    pixels[idx + 3] = 255;
    return;
  }
  const srcA = a / 255;
  const dstA = pixels[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  pixels[idx] = Math.round((r * srcA + pixels[idx] * dstA * (1 - srcA)) / outA);
  pixels[idx + 1] = Math.round((g * srcA + pixels[idx + 1] * dstA * (1 - srcA)) / outA);
  pixels[idx + 2] = Math.round((b * srcA + pixels[idx + 2] * dstA * (1 - srcA)) / outA);
  pixels[idx + 3] = Math.round(outA * 255);
}

function roundedRectSdf(px, py, cx, cy, hw, hh, radius) {
  const dx = Math.abs(px - cx) - (hw - radius);
  const dy = Math.abs(py - cy) - (hh - radius);
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
}

function fillRoundedRect(x0, y0, w, h, radius, r, g, b, a = 255) {
  const cx = x0 + w / 2;
  const cy = y0 + h / 2;
  const hw = w / 2;
  const hh = h / 2;
  for (let y = Math.floor(y0 - 2); y <= Math.ceil(y0 + h + 2); y++) {
    for (let x = Math.floor(x0 - 2); x <= Math.ceil(x0 + w + 2); x++) {
      const dist = roundedRectSdf(x + 0.5, y + 0.5, cx, cy, hw, hh, radius);
      if (dist <= -0.5) {
        setPixel(x, y, r, g, b, a);
      } else if (dist < 0.5) {
        setPixel(x, y, r, g, b, Math.round(a * (0.5 - dist)));
      }
    }
  }
}

function strokeRoundedRect(x0, y0, w, h, radius, thickness, r, g, b, a = 255) {
  const cx = x0 + w / 2;
  const cy = y0 + h / 2;
  const hw = w / 2;
  const hh = h / 2;
  const halfT = thickness / 2;
  for (let y = Math.floor(y0 - thickness - 2); y <= Math.ceil(y0 + h + thickness + 2); y++) {
    for (let x = Math.floor(x0 - thickness - 2); x <= Math.ceil(x0 + w + thickness + 2); x++) {
      const dist = Math.abs(roundedRectSdf(x + 0.5, y + 0.5, cx, cy, hw, hh, radius)) - halfT;
      if (dist <= -0.5) {
        setPixel(x, y, r, g, b, a);
      } else if (dist < 0.5) {
        setPixel(x, y, r, g, b, Math.round(a * (0.5 - dist)));
      }
    }
  }
}

// 1. Background rounded tile (#0E1117)
fillRoundedRect(12, 12, 232, 232, 46, 14, 17, 23, 255);
// Subtle inner border
strokeRoundedRect(14, 14, 228, 228, 45, 3, 255, 255, 255, 32);

// 2. NAND IC pins around chip body (cyan #22D3EE)
const pinOffsets = [80, 104, 128, 152, 176];
for (const p of pinOffsets) {
  // Top & Bottom pins
  fillRoundedRect(p - 5, 44, 10, 22, 3, 34, 211, 238, 235);
  fillRoundedRect(p - 5, 190, 10, 22, 3, 34, 211, 238, 235);
  // Left & Right pins
  fillRoundedRect(44, p - 5, 22, 10, 3, 34, 211, 238, 235);
  fillRoundedRect(190, p - 5, 22, 10, 3, 34, 211, 238, 235);
}

// 3. IC package body (#161B26 with crisp #EC265F border)
fillRoundedRect(62, 62, 132, 132, 18, 22, 27, 38, 255);
strokeRoundedRect(65, 65, 126, 126, 16, 6, 236, 38, 95, 255);

// 4. Pin-1 dot indicator (cyan)
fillRoundedRect(82, 82, 14, 14, 7, 34, 211, 238, 255);

// 5. Crisp geometric lightning / flash die glyph inside IC (#FFFFFF)
function edgeSign(px, py, ax, ay, bx, by) {
  return (px - bx) * (ay - by) - (ax - bx) * (py - by);
}

function insideTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = edgeSign(px, py, ax, ay, bx, by);
  const d2 = edgeSign(px, py, bx, by, cx, cy);
  const d3 = edgeSign(px, py, cx, cy, ax, ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function inFlashBolt(px, py) {
  const topBolt = insideTriangle(px, py, 139, 86, 99, 135, 131, 135);
  const botBolt = insideTriangle(px, py, 117, 170, 157, 121, 125, 121);
  return topBolt || botBolt;
}

// 4x4 supersampled anti-aliasing for crisp diagonal edges
for (let y = 80; y < 176; y++) {
  for (let x = 80; x < 176; x++) {
    let hits = 0;
    for (let sy = 0; sy < 4; sy++) {
      for (let sx = 0; sx < 4; sx++) {
        if (inFlashBolt(x + (sx + 0.5) / 4, y + (sy + 0.5) / 4)) {
          hits++;
        }
      }
    }
    if (hits > 0) {
      setPixel(x, y, 255, 255, 255, Math.round((hits / 16) * 255));
    }
  }
}

// PNG encoding helpers
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

const rawRows = Buffer.alloc(SIZE * (1 + SIZE * 4));
for (let y = 0; y < SIZE; y++) {
  const rowStart = y * (1 + SIZE * 4);
  rawRows[rowStart] = 0; // filter: None
  pixels.copy(rawRows, rowStart + 1, y * SIZE * 4, (y + 1) * SIZE * 4);
}

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const idat = zlib.deflateSync(rawRows, { level: 9 });
const png = Buffer.concat([
  signature,
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', idat),
  pngChunk('IEND', Buffer.alloc(0)),
]);

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, png);
console.log(`Generated ${OUTPUT} (${png.length} bytes, ${SIZE}x${SIZE})`);
