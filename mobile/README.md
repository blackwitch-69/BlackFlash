# BlackFlash Offline (Android `.apk`)

Aplikasi Android offline berbasis Capacitor 7 yang membundel seluruh **3.402 chip NAND**, **11 controller Realtek**, **5 controller RayMX**, dan semua logo vendor langsung di dalam `.apk` (tanpa internet).

## Cara 1: Otomatis via GitHub Actions (Disarankan)

1. Push repositori ini ke GitHub (branch `main` atau `master`).
2. Buka menu **Actions** → pilih workflow **Build BlackFlash Offline (APK)**.
3. Ketuk hasil run terbaru.
4. Di halaman **Summary**, scroll ke paling bawah ke bagian **Artifacts** dan unduh **BlackFlash-Offline-Android-APK**.
5. Ekstrak file zip lalu pasang **`BlackFlash-Offline-1.0.0.apk`** di HP Android Anda.

## Cara 2: Build Lokal

Pastikan Node.js 20+, JDK 21, dan Android SDK (API 35) sudah terpasang, lalu jalankan dari folder utama proyek:

```bash
npm install --legacy-peer-deps
npm run build:apk
```

File hasil build tersedia di `mobile/release/BlackFlash-Offline-1.0.0.apk`.
