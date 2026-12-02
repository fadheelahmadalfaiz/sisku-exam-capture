# Changelog

Format mengikuti Keep a Changelog; versi mengikuti header `@version` userscript.

## [1.0]

### Ditambahkan
- Capture naskah soal dari respons `POST /api/v1/exams/{id}/start`: nomor, id, tipe, level, teks, URL gambar, dan opsi.
- Penyimpanan per `sessionId` di `localStorage` dengan indeks 5 sesi terakhir.
- Unduhan otomatis sekali per sesi (JSON) dan tombol manual `SOAL ↓` (JSON) / `HTML` (siap cetak).
- Cadangan lewat `MutationObserver` pada daftar soal bila respons terlewat.

### Catatan
- Kunci jawaban tidak tersedia dari sisi siswa; respons `start` tidak memuat `answerKey`.
