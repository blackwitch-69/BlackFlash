import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import zlib from 'node:zlib';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RES_DIR = path.resolve(__dirname, '..', 'mobile', 'android', 'app', 'src', 'main', 'res');

function createCanvas(size) {
  const pixels = Buffer.alloc(size * size * 4, 0);

  function setPixel(x, y, r, g, b, a = 255) {
    if (x < 0 || y < 0 || x >= size || y >= size) return;
    const idx = (y * size + x) * 4;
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

  return { size, pixels, setPixel, fillRoundedRect, strokeRoundedRect };
}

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

function renderBlackFlashIcon(size, { foregroundOnly = false, round = false } = {}) {
  const canvas = createCanvas(size);
  const s = foregroundOnly ? (size * 0.66) / 256 : size / 256;
  const off = foregroundOnly ? (size - 256 * s) / 2 : 0;

  if (!foregroundOnly) {
    if (round) {
      canvas.fillRoundedRect(6 * s, 6 * s, 244 * s, 244 * s, 122 * s, 14, 17, 23, 255);
      canvas.strokeRoundedRect(8 * s, 8 * s, 240 * s, 240 * s, 120 * s, Math.max(1, 3 * s), 255, 255, 255, 32);
    } else {
      canvas.fillRoundedRect(12 * s, 12 * s, 232 * s, 232 * s, 46 * s, 14, 17, 23, 255);
      canvas.strokeRoundedRect(14 * s, 14 * s, 228 * s, 228 * s, 45 * s, Math.max(1, 3 * s), 255, 255, 255, 32);
    }
  }

  const pinOffsets = [80, 104, 128, 152, 176];
  for (const p of pinOffsets) {
    canvas.fillRoundedRect(off + (p - 5) * s, off + 44 * s, 10 * s, 22 * s, 3 * s, 34, 211, 238, 235);
    canvas.fillRoundedRect(off + (p - 5) * s, off + 190 * s, 10 * s, 22 * s, 3 * s, 34, 211, 238, 235);
    canvas.fillRoundedRect(off + 44 * s, off + (p - 5) * s, 22 * s, 10 * s, 3 * s, 34, 211, 238, 235);
    canvas.fillRoundedRect(off + 190 * s, off + (p - 5) * s, 22 * s, 10 * s, 3 * s, 34, 211, 238, 235);
  }

  canvas.fillRoundedRect(off + 62 * s, off + 62 * s, 132 * s, 132 * s, 18 * s, 22, 27, 38, 255);
  canvas.strokeRoundedRect(off + 65 * s, off + 65 * s, 126 * s, 126 * s, 16 * s, Math.max(1.5, 6 * s), 236, 38, 95, 255);
  canvas.fillRoundedRect(off + 82 * s, off + 82 * s, 14 * s, 14 * s, 7 * s, 34, 211, 238, 255);

  const inBolt = (px, py) => {
    const ux = (px - off) / s;
    const uy = (py - off) / s;
    return (
      insideTriangle(ux, uy, 139, 86, 99, 135, 131, 135) ||
      insideTriangle(ux, uy, 117, 170, 157, 121, 125, 121)
    );
  };

  const bx0 = Math.max(0, Math.floor(off + 80 * s));
  const bx1 = Math.min(size, Math.ceil(off + 176 * s));
  for (let y = bx0; y < bx1; y++) {
    for (let x = bx0; x < bx1; x++) {
      let hits = 0;
      for (let sy = 0; sy < 4; sy++) {
        for (let sx = 0; sx < 4; sx++) {
          if (inBolt(x + (sx + 0.5) / 4, y + (sy + 0.5) / 4)) hits++;
        }
      }
      if (hits > 0) {
        canvas.setPixel(x, y, 255, 255, 255, Math.round((hits / 16) * 255));
      }
    }
  }

  return encodePng(canvas.pixels, size);
}

const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let j = 0; j < 8; j++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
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

function encodePng(pixels, size) {
  const rawRows = Buffer.alloc(size * (1 + size * 4));
  for (let y = 0; y < size; y++) {
    const rowStart = y * (1 + size * 4);
    rawRows[rowStart] = 0;
    pixels.copy(rawRows, rowStart + 1, y * size * 4, (y + 1) * size * 4);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(rawRows, { level: 9 });
  return Buffer.concat([signature, pngChunk('IHDR', ihdr), pngChunk('IDAT', idat), pngChunk('IEND', Buffer.alloc(0))]);
}

const MIPMAPS = [
  { dir: 'mipmap-mdpi', launcher: 48, foreground: 108 },
  { dir: 'mipmap-hdpi', launcher: 72, foreground: 162 },
  { dir: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
  { dir: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
  { dir: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
];

function main() {
  const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : RES_DIR;
  for (const m of MIPMAPS) {
    const dir = path.join(targetDir, m.dir);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), renderBlackFlashIcon(m.launcher));
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), renderBlackFlashIcon(m.launcher, { round: true }));
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), renderBlackFlashIcon(m.foreground, { foregroundOnly: true }));
  }

  const valuesDir = path.join(targetDir, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.writeFileSync(
    path.join(valuesDir, 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0E1117</color>\n</resources>\n`,
    'utf8',
  );
  console.log(`Generated BlackFlash Android launcher icons in ${targetDir}`);
}

main();
