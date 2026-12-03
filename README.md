# SISKU Exam Capture

Userscript (Violentmonkey / Tampermonkey) untuk **menyimpan dan mengunduh naskah soal** ujian di `https://sisku.up.railway.app/`.

Terpisah dari [`ghost-exam`](https://github.com/fadheelahmadalfaiz/ghost-exam) dan tidak saling bergantung. Ghost menahan status "keluar layar"; repo ini hanya menyalin naskah soal. Boleh pasang salah satu atau keduanya.

## Kenapa perlu

Situs tidak menyediakan cara membaca ulang naskah. Soal hanya dikirim sekali di respons `POST /api/v1/exams/{id}/start`, lalu saat attempt dikumpulkan, draft lokal dihapus dan `start` berikutnya tidak mengembalikan soal lagi. Sekali refresh setelah menekan "Kumpulkan", naskah hilang permanen.

## Pasang

1. Pasang Violentmonkey atau Tampermonkey.
2. Buka [sisku-exam-capture.user.js](https://github.com/fadheelahmadalfaiz/sisku-exam-capture/releases/latest/download/sisku-exam-capture.user.js).
3. Buka SISKU, login, mulai ujian seperti biasa.

Pembaruan berikutnya otomatis lewat `@updateURL`.

## Perilaku

- Hook `fetch` pada `POST /exams/{id}/start`. Respons yang berisi `questions[]` disalin dan disimpan ke `localStorage` (`sisku-captured-<sessionId>`, indeks 5 sesi terakhir).
- Unduhan otomatis sekali per sesi (JSON + HTML berpasangan), 600 ms setelah tersimpan.
- Unduh ulang manual lewat `Ctrl+Shift+D` (toast singkat muncul), tanpa tombol di layar.
- Satu unduhan selalu berisi dua berkas: JSON untuk pemrosesan, HTML untuk dicetak. Nama berkas sama, hanya ekstensi berbeda.
- Tombol **SOAL ↓** (JSON) dan **HTML** (versi siap cetak) hanya muncul selama halaman ujian terbuka, diposisikan di atas menu bawah, dan hilang saat ujian ditutup.
- Tombol tetap mengunduh data terakhir walau halaman baru dimuat ulang selama attempt masih dibuka.
- Cadangan lewat `MutationObserver` pada `#exam-question-list` bila respons terlewat (attempt lanjutan).

## Batas

1. Kunci jawaban tidak ikut; respons siswa tidak memuat `answerKey`.
2. Gambar disimpan sebagai URL; membuka HTML setelah logout bisa gagal (401) untuk gambar di `/api/...`.
3. Jawaban sendiri tidak disimpan, hanya teks soal dan opsinya.
4. Kalau `start` gagal (token salah, sesi ditutup), tidak ada yang tertangkap.
5. Browser dapat memblokir unduhan beruntun; izinkan "Automatic downloads" untuk domain ini.
6. Jalankan script sebelum ujian dimulai agar hook terpasang di awal.
7. Setelah ujian ditutup, tidak ada yang perlu diklik; naskah tetap tersimpan di perangkat dan bisa diunduh ulang dengan `Ctrl+Shift+D` selama masih tersimpan.

## Rilis

Rilis = tag Git `v*`. `release.yml` memvalidasi tag terhadap `@version`, menarik catatan dari `CHANGELOG.md`, lalu menerbitkan Release dengan `.user.js` terlampir. Tag untuk versi lama setelah versi baru diterbitkan harus di-set `make_latest` ke versi tertinggi.
