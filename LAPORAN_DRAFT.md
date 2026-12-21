# Draf Makalah Tugas Besar — DocFind v2
**Judul:** Implementasi Stemming Vega Berbasis Aturan dan Generalized Vector Space Model pada Sistem Temu Balik Dokumen Bahasa Indonesia

Anggota kelompok: [isi nama/NIM maksimal empat]  
Mata kuliah: Temu Balik Informasi  
Dosen/institusi: [isi]  

## 1. Pendahuluan
Pertambahan dokumen digital menyulitkan pencarian informasi bila dilakukan hanya berdasarkan judul. DocFind bertujuan mengolah teks dokumen dan menemukan dokumen berdasarkan kesamaan representasi kata dasar dengan query. Sistem menerima file TXT, DOCX, DOC lama dan PDF; OCR digunakan untuk halaman PDF yang hampir tidak memiliki teks. Hasil menampilkan peringkat, kemiripan dan langkah perhitungan.

## 2. Landasan teori
Information retrieval adalah proses pencarian dokumen yang memenuhi kebutuhan informasi pengguna. Case folding menyeragamkan kapitalisasi; tokenizing memecah teks menjadi unit huruf; filtering membuang stopword; stemming mencoba menghasilkan bentuk dasar. Implementasi Vega di proyek ini berupa aturan penghilangan imbuhan yang disederhanakan, dengan daftar pengecualian, kamus akar dan recoding; kesesuaian dengan publikasi Vega resmi perlu diverifikasi kelompok terhadap referensi yang disetujui dosen.

GVSM menggeneralisasi representasi ruang vektor dengan hubungan antarterm. Pada implementasi ini basis M_j adalah basis dokumen, TF adalah frekuensi mentah, K_t[j] = TF(j,t)/sqrt(Σ TF(i,t)^2). D = Σ TF(d,t)K_t dan Q = Σ TF(q,t)K_t. Cosine = (D · Q)/(||D|| ||Q||). Bobot bukan TF-IDF. Seluruh term kosakata koleksi masuk ke perhitungan; term di luar kosakata diberi vektor nol.

## 3. Studi kasus dan perhitungan manual
Ilustrasi kecil (terpisah dari korpus 456):
- D1: "ajar teliti", D2: "ajar", D3: "teliti". Query: "ajar teliti".
- TF: D1=(1,1); D2=(1,0); D3=(0,1); Q=(1,1).
- Norma kolom masing-masing sqrt(2). K_ajar=(1,1,0)/sqrt(2); K_teliti=(1,0,1)/sqrt(2).
- Q=D1=(2,1,1)/sqrt(2); D2=K_ajar; D3=K_teliti.
- ||Q||=sqrt(3); ||D2||=||D3||=1. Q · D2=1.5. Skor D2=D3=1.5/sqrt(3)=86.60%; D1=100%.
- Jika ada term tambahan di D2, vektor dan normanya berubah, sekalipun term itu tidak berada di query.

Contoh nyata preprocessing: "Guru menggunakan teknologi dan teknologi untuk pembelajaran." Token: guru, menggunakan, teknologi, dan, teknologi, untuk, pembelajaran. Filtering: guru, menggunakan, teknologi, teknologi, pembelajaran. Stemming: guru, guna, teknologi, teknologi, ajar. Frekuensi: teknologi 2, guru 1, guna 1, ajar 1.

## 4. Dataset
450 file korpus berita dari proyek awal dibagi rata TXT/DOCX/PDF; enam teks contoh menambah koleksi awal menjadi 456. corpusData.js memuat teks awal secara otomatis. File fisik dapat diuji melalui fitur unggah. Snapshot 450 artikel tersedia dalam CSV. Sumber Kaggle original dan CSV mentah harus dilengkapi oleh kelompok; snapshot bukan dataset Kaggle penuh.

## 5. Library dan arsitektur
HTML, CSS, JavaScript tanpa framework untuk UI, DOM, File API, TextDecoder, IndexedDB dan mesin IR. Python stdlib (http.server, zipfile, ElementTree, tempfile) dipakai sebagai server ekstraksi lokal; DOCX dibaca melalui XML; Word DOC lewat LibreOffice; PDF melalui PyMuPDF; OCR lewat Tesseract. Python-docx dan FPDF digunakan skrip konversi dataset. 
Alur: input file/folder → ekstraksi → preprocessing → indeks posting seluruh kosakata → query → preprocessing query → transformasi GVSM → cosine → ranking → detail dan ekspor.

## 6. Listing code dan fungsi utama
- stemmer.js: analyze(word) memeriksa recoding dan pengecualian, membuat kandidat imbuhan, memvalidasi kandidat dengan kamus; preprocess(text) membentuk tokens, filtered, stemming, roots dan frequency.
- gvsm.js: constructor membangun daftar posting {dokumen,TF} dan norma tiap term. vector(counts) membuat D atau Q melalui penjumlahan TF × K. prepare() menghitung dan menyimpan norma D untuk reuse. search() menghitung dot product melalui korelasi term dengan Q, membagi dengan norma kemudian mengurutkan. detail() menghitung ulang vektor terpilih dan seluruh komponen dot product agar perhitungan dapat diverifikasi.
- api.js: readFile() memakai File API untuk TXT dan HTTP lokal untuk format lain; uploadDocuments() memvalidasi, ekstraksi, memproses, menyimpan; getDocuments/getDocument menyediakan daftar/detail; deleteDocument/restoreDefaults mengelola koleksi dan membatalkan cache; getIndex() membangun indeks setelah perubahan; exportSparseIndex() mengembalikan TF/K nonnol.
- server.py: docx_text(), doc_text(), pdf_text(), extract() dan Handler menangani ekstraksi, OCR, validasi file, status alat, serta permintaan localhost.
- pages: dashboard, dokumen, documentDetail, search, guide berfungsi sebagai tampilan dan penghubung event ke API.

## 7. Hasil pengujian
Pengujian JavaScript: 7/7 berhasil, termasuk pemeriksaan navigasi dan kontrol pencarian daftar dokumen, perhitungan matematis independen pada tiga dokumen, ranking 456 dokumen, query satu term dan stemming kasus khusus. Python: 6/6 berhasil di lingkungan pembuat termasuk DOC biner, DOCX, PDF, OCR fallback eng serta HTTP lokal. 
[Tambahkan screenshot praktik kelompok, versi alat, hasil praktik pencarian koleksi aktual dan perhitungan dari detail GVSM.]
Browser otomatis belum dapat dijalankan karena Chromium di lingkungan pembuat tidak lengkap; skrip pengujian disertakan.

## 8. Kelebihan dan keterbatasan
Kelebihan: mendukung format sesuai tugas melalui alat lokal, preprocessing aktual, perhitungan transparan, seluruh kosakata untuk GVSM, pengelolaan koleksi browser, CSV, dan kategori relevansi.
Keterbatasan: aturan stemming dengan kamus terbatas; alat eksternal untuk DOC/OCR; OCR tergantung kualitas dan bahasa, IndexedDB per browser dan origin, skalabilitas belum diukur untuk ribuan dokumen, kualitas relevansi seluruh korpus belum diukur menggunakan penilaian independen.

## 9. Kesimpulan
DocFind v2 menyediakan alur temu balik dokumen dari ekstraksi hingga ranking, serta membantu pengguna meninjau perhitungan. Pengembangan lanjutan dapat memperluas kamus, memvalidasi algoritma dengan referensi, dan menilai relevansi dokumen pada koleksi yang benar-benar dianotasi.

## Daftar pustaka
[Lengkapi referensi asli Kaggle, artikel algoritma Vega yang disepakati, referensi GVSM, dokumentasi PyMuPDF/LibreOffice/Tesseract serta literatur IR. Tidak ada rujukan yang direka.]
