import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const ELECTRON_DIR = path.join(ROOT_DIR, 'electron');
const WEB_DIR = path.join(ELECTRON_DIR, 'web');
const CATALOG_FILE = path.join(DIST_DIR, 'data', 'nand-catalog.json');
const IS_WIN = process.platform === 'win32';
const NPM_CMD = IS_WIN ? 'npm.cmd' : 'npm';
const NPX_CMD = IS_WIN ? 'npx.cmd' : 'npx';

function run(cmd, args, cwd = ROOT_DIR) {
  execFileSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: IS_WIN,
  });
}

function validateCatalog() {
  if (!fs.existsSync(CATALOG_FILE)) {
    throw new Error('dist/data/nand-catalog.json tidak ditemukan setelah build.');
  }
  const parsed = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8'));
  const count = Array.isArray(parsed.records) ? parsed.records.length : 0;
  if (count < 100) {
    throw new Error(`Katalog offline tidak lengkap (${count} record).`);
  }
  const rts = new Set();
  const rm = new Set();
  for (const rec of parsed.records) {
    for (const ctrl of rec.controllers || []) {
      if (ctrl.startsWith('RTS')) rts.add(ctrl);
      if (ctrl.startsWith('RM')) rm.add(ctrl);
    }
  }
  console.log(`Katalog offline terverifikasi: ${count} NAND, ${rts.size} Realtek, ${rm.size} RayMX.`);
}

function main() {
  console.log('1/4 Membangun bundel statis BlackFlash...');
  run(NPM_CMD, ['run', 'build'], ROOT_DIR);
  validateCatalog();

  console.log('2/4 Menyalin bundel offline ke electron/web...');
  fs.rmSync(WEB_DIR, { recursive: true, force: true });
  fs.cpSync(DIST_DIR, WEB_DIR, { recursive: true, force: true });

  console.log('3/4 Memasang dependensi Electron (jika belum ada)...');
  const electronBin = path.join(ELECTRON_DIR, 'node_modules', 'electron');
  if (!fs.existsSync(electronBin)) {
    run(NPM_CMD, ['install', '--no-audit', '--no-fund'], ELECTRON_DIR);
  }

  console.log('4/4 Memaketkan file Windows portable .exe...');
  run(NPX_CMD, ['electron-builder', '--win', 'portable', '--x64'], ELECTRON_DIR);

  const releaseDir = path.join(ELECTRON_DIR, 'release');
  if (fs.existsSync(releaseDir)) {
    const exes = fs.readdirSync(releaseDir).filter((f) => f.toLowerCase().endsWith('.exe'));
    console.log('\nSelesai! File .exe offline tersedia di:');
    for (const exe of exes) {
      console.log(` - ${path.join(releaseDir, exe)}`);
    }
  }
}

main();
