import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const MOBILE_DIR = path.join(ROOT_DIR, 'mobile');
const WEB_DIR = path.join(MOBILE_DIR, 'web');
const ANDROID_DIR = path.join(MOBILE_DIR, 'android');
const RELEASE_DIR = path.join(MOBILE_DIR, 'release');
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
  console.log(`Katalog offline terverifikasi: ${count} chip NAND.`);
}

function main() {
  console.log('1/5 Membangun bundel statis BlackFlash...');
  run(NPM_CMD, ['run', 'build'], ROOT_DIR);
  validateCatalog();

  console.log('2/5 Menyalin bundel offline ke mobile/web...');
  fs.rmSync(WEB_DIR, { recursive: true, force: true });
  fs.cpSync(DIST_DIR, WEB_DIR, { recursive: true, force: true });

  console.log('3/5 Memasang dependensi Capacitor Android (jika belum ada)...');
  if (!fs.existsSync(path.join(MOBILE_DIR, 'node_modules', '@capacitor', 'android'))) {
    run(NPM_CMD, ['install', '--no-audit', '--no-fund'], MOBILE_DIR);
  }

  console.log('4/5 Menyiapkan proyek Android dan ikon BlackFlash...');
  if (!fs.existsSync(ANDROID_DIR)) {
    run(NPX_CMD, ['cap', 'add', 'android'], MOBILE_DIR);
  } else {
    run(NPX_CMD, ['cap', 'sync', 'android'], MOBILE_DIR);
  }
  run(process.execPath, [path.join(ROOT_DIR, 'scripts', 'build-android-icons.mjs')], ROOT_DIR);

  console.log('5/5 Mengompilasi file Android .apk offline...');
  const gradleCmd = IS_WIN ? 'gradlew.bat' : './gradlew';
  if (!IS_WIN) {
    fs.chmodSync(path.join(ANDROID_DIR, 'gradlew'), 0o755);
  }
  run(gradleCmd, ['assembleDebug', '--no-daemon'], ANDROID_DIR);

  const builtApk = path.join(ANDROID_DIR, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
  if (!fs.existsSync(builtApk)) {
    throw new Error('APK gagal dibuat: ' + builtApk);
  }
  fs.mkdirSync(RELEASE_DIR, { recursive: true });
  const outApk = path.join(RELEASE_DIR, 'BlackFlash-Offline-1.0.0.apk');
  fs.copyFileSync(builtApk, outApk);
  console.log(`\nSelesai! File .apk offline tersedia di:\n - ${outApk}`);
}

main();
