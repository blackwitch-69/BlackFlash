# BlackFlash Offline (.exe)

Paket desktop Windows portabel (1 file `.exe`, berjalan 100% offline tanpa internet).
Semua data **3.402 chip NAND**, **11 controller Realtek**, **5 controller RayMX**, dan seluruh logo vendor ikut dibundel di dalam aplikasi.

## Cara 1: Otomatis via GitHub Actions (Disarankan)

1. Push repositori ini ke GitHub (branch `main` atau `master`).
2. Buka tab **Actions** → pilih workflow **Build BlackFlash Offline (.exe)**.
3. Klik hasil run terbaru (atau klik **Run workflow** untuk menjalankan manual).
4. Unduh artifact **BlackFlash-Offline-Windows-x64** dan ekstrak file `BlackFlash-Offline-1.0.0-x64.exe`.

## Cara 2: Build Lokal di Komputer Windows

Pastikan Node.js 20+ sudah terpasang, lalu jalankan dari folder utama proyek:

```bash
npm install --legacy-peer-deps
npm run build:exe
```

Hasil file portabel `.exe` akan muncul di folder `electron/release/BlackFlash-Offline-1.0.0-x64.exe`.
