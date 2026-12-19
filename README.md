# Lastmark

**Catat jejak terakhirmu — biar nggak lupa lagi mulai dari mana.**

Lastmark adalah aplikasi pencatat *checkpoint* dan *timestamp* yang simpel, privat, dan bisa dipakai sepenuhnya offline. Cocok buat nyatet posisi terakhir baca buku, series, game, progres project, atau kapan terakhir kali sesuatu terjadi.

<p align="center">
  <img src="docs/preview-dark.jpg" alt="Lastmark dark mode" width="300">
</p>

## ⬇️ Download APK

**[📦 Download Lastmark.apk (Android 8.0+)](https://github.com/ilhamdar1/lastmark/raw/main/Lastmark.apk)**

> Install dari file manager → izinkan "Install unknown apps" kalau diminta.

## ✨ Fitur

- 📍 **Checkpoints** — simpan lokasi terakhir (halaman, episode, level, chapter, dll.) dengan cover & catatan.
- ⏱️ **Timestamps** — catat kapan terakhir suatu hal terjadi, lengkap dengan *occurrences*.
- 📊 **Statistik ringkas** — Active Entries, Checkpoints, Activities di halaman utama.
- 🕘 **History** — semua aktivitas tercatat dan bisa ditelusuri.
- 🌙 **Dark mode** — palet gelap yang nyaman di mata, ikut status bar & navigation bar Android.
- 📴 **100% offline** — data tersimpan lokal di perangkat (IndexedDB, otomatis migrasi dari `localStorage`), tanpa akun dan tanpa server. Backup & restore JSON ada di Pengaturan.
- 🌐 **Bahasa Indonesia & English** — default Bahasa Indonesia, bisa diganti di Pengaturan.
- 🚀 **Installable PWA + APK** — bisa dipasang lewat browser atau langsung pakai APK.

## 📱 Spesifikasi APK

| | |
|---|---|
| Versi | 1.0 |
| Ukuran | ± 4,3 MB |
| Minimal Android | 8.0 (API 26) |
| Package | `app.lastmark` |
| Izin | Tidak ada (simpan file via MediaStore) |

## 🛠️ Build dari source

Tidak butuh Gradle. APK di-build langsung dengan `aapt2`, `javac`, `d8`, `zipalign`, dan `apksigner` dari Android SDK build-tools.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File android/build.ps1
```

Butuh: Android SDK (`build-tools 36.0.0`, `platforms android-37.0`), JDK, Python 3, dan file keystore `android/lastmark.keystore`.

Web app-nya sendiri ada di folder [`app/`](app/) dan bisa langsung dibuka sebagai PWA (self-hosted, tanpa CDN).

## 📂 Struktur

```
app/        web app (PWA): HTML, CSS, JS, ikon, font
android/    wrapper WebView + skrip build APK
docs/       screenshot
Lastmark.apk
```

---

Dibuat untuk dipakai sendiri. Kalau berguna, silakan fork atau pakai.
