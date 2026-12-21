# DocFind v2 — Temu Balik Dokumen Indonesia

Versi revisi dari proyek DocFind (HTML, CSS, JavaScript vanilla). Antarmuka dan mesin IR tetap berjalan di browser. Server Python ringan pada 127.0.0.1 hanya melayani file statis dan ekstraksi dokumen DOCX, DOC dan PDF/OCR. Tidak memerlukan React, npm, framework web, database cloud atau API berbayar.

## Mulai (Windows, direkomendasikan)
1. Ekstrak seluruh ZIP; jangan hanya membuka index.html dari ZIP.
2. Pasang Python 3.10 atau lebih baru. Buka folder DocFind_v2 di VS Code/terminal.
3. Jalankan `install.bat` (atau `python -m pip install -r requirements.txt`). Ini membutuhkan internet sekali untuk dependensi Python.
4. Untuk DOC format Word lama, pasang LibreOffice. Untuk PDF scan, pasang Tesseract OCR dan data bahasa Indonesia (ind.traineddata) serta Inggris bila diinginkan. Pastikan alat dapat ditemukan di PATH atau folder pemasangan standar. Periksa dengan `soffice --version`, `tesseract --list-langs`. Jika perintah soffice tidak ada di PATH, aplikasi juga mencari folder LibreOffice standar Windows.
5. Jalankan `start.bat` atau `python server.py`.
6. Buka **http://127.0.0.1:8000** pada Chrome/Edge. Biarkan terminal server hidup. Jika port 8000 dipakai, jalankan `python server.py --port 8001` dan buka alamat sesuai output. Gunakan alamat/port yang sama agar IndexedDB tetap tersedia.
7. Buka Dokumen; indikator kemampuan menunjukkan kesiapan PDF, DOC, DOCX dan OCR. Panduan lengkap demonstrasi: PRAKTIK.md.

Linux/macOS: gunakan `python3 -m pip install -r requirements.txt`, `python3 server.py` atau `./start.sh`. Pasang LibreOffice, Tesseract dan paket bahasa ind melalui pengelola paket sistem. Bila tidak ingin memasang alat ekstraksi lanjutan, TXT dan 456 data bawaan tetap dapat dicari.

### Mengapa tidak hanya Live Server?
PDF.js dan Mammoth via CDN di versi lama telah diganti dengan ekstraksi lokal yang bisa digunakan tanpa CDN. DOC lama dan OCR memerlukan mesin yang tidak tersedia di JavaScript vanilla. Server tidak mengirimkan file ke internet. Server tidak menyimpan unggahan; browser menyimpan teks dan metadata di IndexedDB. Gunakan file yang Anda percayai; selalu perbarui alat ekstraksi.

## Struktur proyek
- server.py: HTTP server lokal, API /api/status dan /api/extract.
- docfind-html/: seluruh UI dan mesin retrieval. Buka melalui server.
- js/services/stemmer.js: Vega-style rule-based stemming, stopword, pengecualian, pemetaan, validasi kandidat.
- js/services/gvsm.js: indeks sparse, normalisasi, representasi penuh, cosine, ranking dan detail.
- js/services/api.js: ingest, koleksi, IndexedDB, hapus/pulihkan, integrasi mesin.
- js/pages/: dashboard, dokumen, detail, pencarian, panduan; ui.js untuk helper CSV.
- dataset_450_dokumen/: 150 TXT, 150 DOCX, 150 PDF bawaan dari proyek awal.
- corpus_snapshot_450.csv: salinan 450 artikel dari corpusData.js. BUKAN CSV mentah Kaggle.
- contoh_uji/: 5 file orisinal untuk menguji TXT, DOCX, PDF teks, PDF scan, DOC biner nyata.
- convert_kaggle.py: skrip asli konversi dataset. Membutuhkan final_merge_dataset.csv dengan kolom Judul dan Content. Tidak dijalankan ulang dalam revisi.
- LAPORAN_DRAFT.md: bahan makalah teknis, perlu dilengkapi anggota/sumber asli.
- PRAKTIK.md: langkah demonstrasi setiap perbaikan.
- HASIL_PENGUJIAN.md: hasil uji dan keterbatasan.

## Model temu balik
N = jumlah dokumen, V = seluruh kosakata hasil preprocessing. TF(d,t) = jumlah kemunculan term t pada dokumen d.
K_t[j] = TF(j,t)/sqrt(sum_j TF(j,t)^2). Untuk term di luar koleksi digunakan vektor nol.
D_i = sum(t ∈ V) TF(i,t) K_t; Q = sum(t ∈ V) TF(q,t) K_t.
cos = (Q dot D_i)/(||Q|| ||D_i||); nilai 0 jika salah satu norma nol.
Skor = 100*cos. Dokumen diurutkan dengan nilai mentah, kemudian jumlah term cocok langsung, kemudian ID.
Tidak menggunakan TF-IDF; bobot yang dipakai adalah TF mentah. Indeks posting sparse dan norma dokumen di-cache hingga koleksi berubah. Query menggunakan hubungan antarterm, sehingga skor bisa nonnol walau tidak ada cocok langsung. Tidak ada klaim skor = probabilitas relevansi.

## Ekspor
Pencarian: CSV seluruh hasil sesuai filter (termasuk ID), detail TF/norma/vektor/dot dan indeks TF/K sparse seluruh korpus; Cetak/PDF memakai dialog browser. Detail dokumen: CSV tahapan dan frekuensi.

## Batasan yang diketahui
- Stemming adalah implementasi Vega yang disederhanakan dan diperbaiki dengan aturan/kamus, bukan reproduksi algoritma publikasi resmi yang telah diverifikasi. Kamus kecil, jadi kata tidak dikenal dipertahankan; kesalahan masih mungkin.
- LibreOffice dan Tesseract adalah program eksternal; tidak disertakan sebagai installer. PyMuPDF dipasang sekali melalui requirements. Model bahasa Indonesia harus dipasang secara terpisah; fallback eng lebih kurang akurat.
- OCR otomatis untuk halaman yang hampir tidak punya teks (kurang dari 20 karakter non-spasi); scan campuran dengan lapisan teks belum selalu terdeteksi. Maksimum 30 MB/file, PDF 200 halaman, 40 percobaan halaman OCR dan teks 2 juta karakter. DOCX berisi konten utama, tanpa gambar/hasil OCR dalam Word.
- IndexedDB menyimpan koleksi pada browser dan origin yang sama; bersihkan data situs atau ganti alamat/komputer berarti koleksi tambahan tidak tersedia. File fisik asli bukan disimpan ulang. Pulihkan korpus mengembalikan data bawaan yang pernah dihapus saja.
- Indeks sparse dan cache memperbaiki penggunaan memori, tetapi pembangunan norma tetap dapat melambat pada koleksi sangat besar; belum stress-test ribuan dokumen.
- File final_merge_dataset.csv (216 MB, 80.472 artikel) disediakan terpisah oleh pengguna dan dapat disalin ke folder induk proyek. Korpus 450 artikel bawaan sudah cocok dengan 450 artikel valid pertama pada CSV tersebut; konversi ulang tidak diperlukan. Snapshot hanya mencakup 450 artikel korpus, bukan dataset Kaggle utuh; nama/URL dataset asli perlu dilengkapi kelompok.
- Aplikasi lokal bukan sistem multiuser; gunakan satu tab saat mengubah koleksi untuk menghindari konflik penyimpanan.
- Browser smoke test disediakan, tetapi tidak selesai di lingkungan pembuat karena binary Chromium tidak tersedia. Pengujian mesin JS dan ekstraksi Python lulus.

## Pengujian
Dari folder proyek:
`python -m unittest -v test_extraction.py`
`cd docfind-html && node --test tests/api.test.mjs` (Node 22+).
Browser opsional: install Playwright dan Chromium di folder docfind-html (`npm install --no-save playwright`, `npx playwright install chromium`), jalankan server.py di terminal lain, lalu `node tests/browser-smoke.cjs`. Browser test memakai browser profil sementara dan 5 contoh file; memerlukan LibreOffice, PyMuPDF dan Tesseract. Bila memakai server port berbeda, set DOCFIND_URL. CHROMIUM_PATH opsional.

## Catatan ketentuan tugas
Makalah disusun kelompok berdasarkan LAPORAN_DRAFT.md dan hasil praktik aktual. Verifikasi algoritma Vega terhadap sumber akademik yang disepakati dosen, jelaskan penyederhanaannya. Jangan menambahkan data atau hasil pengujian yang belum diperoleh.
