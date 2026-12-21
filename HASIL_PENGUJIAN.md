# Catatan pengujian aktual
- Node unit tests: 7 lulus, 0 gagal (456 dokumen; preprocessing; regresi stemming; GVSM independen; ranking, detail, query single-term; upload/hapus; pemeriksaan navigasi dan kontrol pencarian dokumen).
- Python unittest: 6 lulus, 0 gagal (DOCX, PDF teks, PDF scan OCR, DOC biner, file rusak, HTTP dan penolakan origin asing).
- OCR yang teruji memakai Tesseract model eng karena ind tidak terpasang. Hasil contoh scan berhasil mengenali kata teknologi.
- Koleksi awal: 456 dokumen, 11.818 term unik pada build yang diuji. Query "pembelajaran dan penelitian": 67.186342% pada pembelajaran_digital.docx (peringkat 1). Query "teknologi": skor tertinggi 61.15347%. Skor tergantung isi koleksi.
- Browser smoke: belum selesai karena executable Chromium tidak ditemukan. tests/browser-smoke.cjs telah disertakan untuk menjalankan setelah instalasi Playwright browser. Penyimpanan IndexedDB, UI/UX desktop/mobile, cetak dan download ekspor belum terverifikasi pada browser nyata dalam lingkungan pembuat.
- Dataset: 450 file fisik dan 6 teks contoh dipertahankan. Snapshot CSV dibuat dari corpusData.js, bukan dataset Kaggle utuh.
