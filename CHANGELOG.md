# Changelog

Format mengikuti Keep a Changelog; versi mengikuti header `@version` userscript.

## [1.1]

### Diperbaiki
- Tombol `SOAL ↓` / `HTML` tidak lagi menetap selamanya. Sebelumnya panel hanya disembunyikan ketika belum ada tangkapan sama sekali, sehingga setelah ujian selesai tombol tetap menutupi halaman lain (mis. KPI Presensi).
- Posisi panel dinaikkan ke `calc(84px + safe-area)` dan z-index diturunkan ke `2147483640` agar tidak menutupi menu bawah.
- `paint()` tidak lagi menulis `style.display` setiap 4 detik; hanya menulis saat status berubah.

### Catatan
- Naskah tetap tersimpan di perangkat setelah ujian; yang hilang hanyalah tombolnya. Untuk mengunduh lagi, buka halaman ujian (`Mulai ujian`) atau pakai data tersimpan.

## [1.0]

### Ditambahkan
- Capture naskah soal dari respons `POST /api/v1/exams/{id}/start`: nomor, id, tipe, level, teks, URL gambar, dan opsi.
- Penyimpanan per `sessionId` di `localStorage` dengan indeks 5 sesi terakhir.
- Unduhan otomatis sekali per sesi (JSON) dan tombol manual `SOAL ↓` (JSON) / `HTML` (siap cetak).
- Cadangan lewat `MutationObserver` pada daftar soal bila respons terlewat.

### Catatan
- Kunci jawaban tidak tersedia dari sisi siswa; respons `start` tidak memuat `answerKey`.
