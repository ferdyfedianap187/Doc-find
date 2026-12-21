(()=>{
"use strict";
const U=DocFindUI,A=DocFindAPI;
window.DocFindPages.guide=async ctx=>{
 const cap=await A.getCapabilities(),s=await A.getStatus();if(!ctx.isCurrent())return;
 ctx.root.innerHTML=`<div class="stack"><section class="panel panel-pad"><h2>Mulai menggunakan DocFind v2</h2><p class="muted">Jalankan server.py dari folder proyek (Windows: start.bat). Buka http://127.0.0.1:8000. Ekstraksi dilakukan lokal, tanpa CDN atau unggah ke internet.</p><div class="capabilities"><span class="chip">Server: ${cap.server?"aktif":"tidak aktif"}</span><span class="chip">DOC: ${cap.doc?"siap":"perlu LibreOffice"}</span><span class="chip">PDF: ${cap.pdf?"siap":"perlu PyMuPDF"}</span><span class="chip">OCR: ${U.esc(cap.ocrLanguages?.join(", ")||"belum siap")}</span></div><p>${U.esc(s.storage)}</p><p class="small">Lihat README.md untuk panduan instalasi dan PRAKTIK.md untuk demonstrasi.</p></section>
 <section class="panel panel-pad"><h2>Langkah penggunaan</h2>${U.steps([
 ["Tambahkan file atau folder","Pilih TXT, DOCX, DOC, PDF. Hasil ekstraksi ditampilkan di detail. Jika alat belum ada, pesan menjelaskan instalasi."],
 ["Buka detail dokumen","Lihat teks asli, case folding, tokenizing, filtering, stemming beserta aturan, frekuensi dan total unik. Ekspor CSV atau cetak PDF."],
 ["Cari kata kunci","Masukkan query; sistem memproses query dan seluruh kosakata korpus. Hasil diurutkan berdasarkan cosine."],
 ["Detail perhitungan","Pilih Detail hitung: TF, norma kolom, matriks query, vektor Q/D, dot, norma, dan nilai cosine dapat diperiksa dan diekspor."],
 ["Filter dan ekspor","Pilih kategori dan format; peringkat asli tetap. CSV mencakup seluruh hasil sesuai filter, bukan hanya halaman saat ini."],
 ["Kelola koleksi","Hapus file dari daftar; Pulihkan korpus memulihkan data bawaan yang dihapus. Tambahan disimpan sebagai teks di IndexedDB."]
 ])}</section>
 <section class="panel panel-pad"><h2>Model dan batasan</h2><p>Stemming Vega berbasis aturan yang dikembangkan, bukan klaim implementasi referensi resmi. Kamus lokal: ${s.stemmer.dictionary} akar, ${s.stemmer.exceptions} pengecualian dan ${s.stemmer.recoding} pemetaan. Kata yang tidak tervalidasi dipertahankan; beberapa imbuhan dapat tidak terpotong.</p><p>GVSM menggunakan term-frequency columns ternormalisasi pada seluruh dokumen dan cosine similarity. Korelasi antarterm dapat memberi skor meski term query tidak cocok langsung. Skor bukan probabilitas relevansi.</p><p>OCR bergantung kualitas scan dan bahasa yang dipasang. PDF campuran bisa memerlukan OCR manual bila teks gambar dominan. Maksimal 30 MB/file, 200 halaman PDF, 40 halaman OCR. Koleksi besar tetap memerlukan waktu pembangunan indeks.</p><p>Data browser bertahan ketika refresh pada alamat dan browser yang sama; menghapus data situs dapat menghapus koleksi lokal.</p></section></div>`;
};
})();
