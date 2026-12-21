# Praktik demonstrasi DocFind v2
Lakukan setelah menjalankan server.py (baca README). Gunakan browser/port yang sama.

1. Dashboard: pastikan koleksi awal 456 dokumen (152 PDF, 152 TXT, 151 DOCX, 1 DOC contoh). Jumlah berubah sesudah upload.
2. Dokumen > Tambah Dokumen > pilih contoh_uji/01_preprocessing.txt. Status Terproses; filter sumber File lokal.
3. Klik Detail. Periksa kata menggunakan → guna, pembelajaran → ajar, membaca → baca, dan stopword dan/untuk. Klik Ekspor preprocessing CSV, Ekspor frekuensi CSV, Cetak/PDF → Save as PDF. CSV bisa dibuka di Excel (gunakan data-from-text/CSV jika separator belum otomatis).
4. Dokumen > Pilih Folder > contoh_uji. Lima jenis file tersedia: TXT, DOCX, PDF teks, PDF scan, DOC biner. Jika TXT sudah ditambahkan, duplikat dilewati; untuk DOC/OCR pastikan indikator siap. Dokumen scan tidak memiliki teks sebelum OCR. Buka detail 04_scan.pdf, lihat reader PyMuPDF + Tesseract OCR. Buka 05_word_lama.doc, lihat reader LibreOffice.
5. Refresh (Ctrl+R). Cari file tambahannya. Klik Hapus pada salah satu file dan setujui konfirmasi; refresh lagi. File tetap terhapus. Jika menghapus korpus bawaan, Pulihkan korpus akan memulihkannya.
6. Masukkan query "Pendidikan Gibran Jokowi". Tahap stemming query menunjukkan didik, gibran, jokowi. Kasus ini memperlihatkan perbaikan overstemming.
7. Cari "pembelajaran dan penelitian". Lihat statistik jumlah term kosakata dan distribusi skor. Skor berubah jika koleksi ditambah/dihapus. Pada koleksi asli dokumen teratas pembelajaran_digital.docx memperoleh sekitar 67.19%. Ini hasil GVSM baru, bukan nilai tetap.
8. Cari query satu kata "teknologi". Pada koleksi awal nilai tertinggi sekitar 61.15%, bukan semua dokumen yang memuat kata mendapat 100%. Skor tetap dapat tinggi bila vektor benar-benar searah.
9. Halaman Pencarian > pilih filter Skor > 0 atau Sangat Relevan, format PDF/DOCX. Lihat rank asli tetap. Ekspor CSV mengunduh seluruh hasil terfilter.
10. Klik Detail hitung pada satu hasil. Lihat TF query/dokumen, DF, norma kolom, matriks TF dan K term query, komponen vektor Q/D semua basis, dot product, norma dan cosine. Ekspor perhitungan; Ekspor seluruh indeks TF/K (sparse) memberi semua term nonnol; sel lain bernilai nol. Cetak/PDF melalui browser.
11. Dokumen > ketik sebagian nama file atau direktori pada kolom pencarian; daftar langsung tersaring. Padukan dengan filter format dan sumber.
12. Panduan: periksa kesiapan ekstraksi dan batasan. Jika OCR tidak bekerja, lihat tesseract --list-langs; jika DOC tidak terbaca, pasang LibreOffice. Jangan memakai Live Server biasa untuk DOCX/DOC/PDF.
