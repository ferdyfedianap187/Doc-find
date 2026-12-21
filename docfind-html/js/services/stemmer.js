/* Stemming Vega berbasis aturan, dengan validasi kamus lokal terbatas.
   Tidak mengklaim sebagai replikasi referensi Vega resmi. */
(() => {
"use strict";
const STOPWORDS = new Set(("yang dan di ke dari pada dalam untuk dengan adalah itu ini akan oleh juga atau sebagai dapat bisa telah sudah belum tidak bukan sangat lebih lagi bagi karena agar guna serta secara kami kita saya mereka nya pun hal saat maka sebuah suatu tersebut antara sekitar setiap seluruh ada yakni yaitu saja hanya namun tetapi bahwa ia dia kamu anda apabila jika ketika kemudian lalu masih secara para").split(" "));
const EXCEPTIONS = new Set(("gibran jokowi prabowo indonesia jakarta bandung bekasi bogor depok semarang surabaya yogyakarta papua sumatra kalimantan sulawesi bali banten medan aceh nusantara jepang tiongkok malaysia singapura filipina australia amerika eropa dunia teknologi informasi aplikasi sistem komputer internet server database analisis algoritma metode model vektor query dokumen politik ekonomi demokrasi industri energi literasi strategi komunikasi inovasi evaluasi validasi klasifikasi optimasi simulasi implementasi arsitektur transaksi telepon kategori materi studi integrasi security media digital data polisi presiden menteri gubernur republik mahasiswa masyarakat sekolah universitas penelitian pendidikan pembelajaran").split(" "));
const MAP = Object.freeze({
  pendidikan:"didik",mendidik:"didik",pendidik:"didik",pembelajaran:"ajar",belajar:"ajar",
  pelajar:"ajar",mengajar:"ajar",pengajaran:"ajar",diajar:"ajar",penelitian:"teliti",
  meneliti:"teliti",peneliti:"teliti",pengembangan:"kembang",mengembangkan:"kembang",pengembang:"kembang",
  berkembang:"kembang",pemrograman:"program",memprogram:"program",pemrosesan:"proses",memproses:"proses",
  penyelesaian:"selesai",menyelesaikan:"selesai",perpustakaan:"pustaka",peminjaman:"pinjam",memiliki:"milik",
  penulis:"tulis",menulis:"tulis",penulisan:"tulis",mendengarkan:"dengar",didengar:"dengar",
  membaca:"baca",pembaca:"baca",pembacaan:"baca",mengirim:"kirim",pengiriman:"kirim",
  menyusun:"susun",penyusunan:"susun",memakai:"pakai",pemakaian:"pakai",memanfaatkan:"manfaat",
  memahami:"paham",kemampuan:"mampu",menggunakan:"guna",penggunaan:"guna",pekerjaan:"kerja",
  pekerja:"kerja",bekerja:"kerja",kegiatan:"giat",kebijakan:"bijak",pemerintah:"perintah",
  pemerintahan:"perintah",pembangunan:"bangun",membangun:"bangun",kesehatan:"sehat",kebersihan:"bersih",
  membersihkan:"bersih",memperkuat:"kuat",menghargai:"harga",keragaman:"ragam",persatuan:"satu",
  pemilihan:"pilih",memilih:"pilih",pencarian:"cari",mencari:"cari",pengolahan:"olah",
  mengolah:"olah",perhitungan:"hitung",menghitung:"hitung",berbahasa:"bahasa",kebudayaan:"budaya",
  berbudaya:"budaya",perubahan:"ubah",mengubah:"ubah",pengenalan:"kenal",mengenalkan:"kenal",
  pengambilan:"ambil",mengambil:"ambil",penerapan:"terap",menerapkan:"terap",mendapatkan:"dapat",
  meningkatkan:"tingkat",peningkatan:"tingkat",pelaksanaan:"laksana",melaksanakan:"laksana",penyampaian:"sampai",
  menyampaikan:"sampai",kesulitan:"sulit",kenyamanan:"nyaman",perbedaan:"beda",berbeda:"beda",
  keterampilan:"terampil",keterlibatan:"libat",melibatkan:"libat",pengumpulan:"kumpul",mengumpulkan:"kumpul",
  pembentukan:"bentuk",membentuk:"bentuk",pembukaan:"buka",membuka:"buka",penutupan:"tutup",
  menutup:"tutup",pengujian:"uji",menguji:"uji",pemahaman:"paham",penghapusan:"hapus",
  menghapus:"hapus",peringkat:"tingkat",perangkingan:"ranking",kesamaan:"sama",kemiripan:"mirip",
  relevansi:"relevansi",berlari:"lari",berjalan:"jalan",permainan:"main",bermain:"main",
  memilah:"pilah",pemilahan:"pilah",pemetaan:"peta",memetakan:"peta",menanam:"tanam",
  penanaman:"tanam",pepohonan:"pohon",tumbuhan:"tumbuh",pertumbuhan:"tumbuh",pencemaran:"cemar",
  mencemari:"cemar",perlindungan:"lindung",melindungi:"lindung",penanganan:"tangan",menangani:"tangan",
  penyediaan:"sedia",menyediakan:"sedia",penyimpanan:"simpan",menyimpan:"simpan",memindahkan:"pindah",
  pemindahan:"pindah",pendaftaran:"daftar",mendaftar:"daftar",penggalian:"gali",menggali:"gali",
  penyebaran:"sebar",menyebarkan:"sebar",pelayanan:"layan",melayani:"layan",penyelamatan:"selamat",
  menyelamatkan:"selamat",perjalanan:"jalan",transportasi:"transportasi",penyedia:"sedia",memeriksa:"periksa",
  pemeriksaan:"periksa",memperbaiki:"baik",perbaikan:"baik",mengurangi:"kurang",pengurangan:"kurang",
  menambah:"tambah",penambahan:"tambah",menjaga:"jaga",penjagaan:"jaga"
});
const ROOTS = new Set(("ajar baca tulis didik teliti kembang program proses selesai pustaka pinjam milik dengar kirim susun pakai manfaat paham mampu guna kerja giat bijak perintah bangun sehat bersih kuat harga ragam satu pilih cari olah hitung bahasa budaya ubah kenal ambil terap dapat tingkat laksana sampai sulit nyaman beda terampil libat kumpul bentuk buka tutup uji hapus ranking sama mirip lari jalan main pilah peta tanam pohon tumbuh cemar lindung tangan sedia simpan pindah daftar gali sebar layan selamat periksa baik kurang tambah jaga anak guru siswa buku cerita kata makna kalimat paragraf teks rumah kota desa negara bangsa rakyat warga air api tanah hutan laut sungai gunung hujan banjir gempa lingkungan sekolah taman pasar kantor kertas meja kursi pintu jendela makanan minum makan masak nasi roti buah sayur ikan hewan tanaman lebah burung kucing anjing besar kecil tinggi rendah panjang pendek cepat lambat kuat lemah ramai sepi senang takut gembira sedih pintar cerdas aktif pasif mudah susah benar salah baru lama atas bawah depan belakang awal akhir hati kepala wajah mata kaki badan tubuh suara gambar warna hitam putih merah biru hijau kuning jumlah nilai hasil laporan metode model sistem mesin informasi masyarakat berita hukum adil aman damai rapat acara peristiwa nama orang waktu hari bulan tahun minggu pagi siang malam jam detik menit angka uang biaya usaha dagang jual beli sewa listrik energi cahaya panas dingin udara angin sakit obat dokter pasien rumah sakit rawat sembuh bantu tolong tanggap bencana tangkap tahan lapor kasus duga bukti hasil aman ancam pilih suara pemilu partai calon dukung menang kalah pimpin presiden menteri gubernur anggota dewan sidang aturan atur undang usul izin wajib hak tugas tanggung jawab kerja pegawai upah layak gaji warga daerah pusat nasional lokal jalan lintas angkut lalu mobil motor kereta pesawat kapal stasiun terminal pelabuhan tiket tujuan jarak arah macet parkir roda sopir pelat alas sepatu gerak dorong tarik pegas gaya beban benda berat ringan bentuk ukuran lebar luas volume ruang alat mesin komponen energi kabel arus rangkaian layar kamera sensor ukur data model metode teori konsep fungsi bagian jenis contoh masalah solusi proyek rencana riset kaji bahas latih baca cerita ajar buku media ilmu pengetahuan sains matematika geografi sejarah biologi kimia fisika sosial seni rupa musik tari lukis batik wayang budaya adat tradisi agama toleransi hormat gotong royong rukun damai kerja sama kelompok tim warga masyarakat mahasiswa kampus dosen kuliah kelas praktik ujian nilai skor soal jawab cakap kemampuan nalar pikir kritis kreatif inovasi strategi teknik alat cara langkah tahap urut susun rancang reka cipta hasil produk mutu mutu evaluasi refleksi uji valid catat dokumentasi lihat tampil buka tutup tekan sentuh klik pilih masuk keluar mulai selesai daftar akses simpan cari temukan temu balik dokumen term token frekuensi vektor kemiripan relevan akurat presisi tarik ambil isi penuh kosong ulang cek periksa baca cetak tulis sunting edit ubah hapus tambah kurang kali bagi jumlah hitung banding timbang ukur lingkung kembang datang pergi tinggal pulang terbang duduk berdiri tidur bangun mandi cuci sapu bersih potong gunting cetak lipat lem tempel tempuh lintas terima beri bawa kirim pesan tunggu layani bayar beli jual sebar jaga lindung cegah rawat obati selamat lindung rusak bakar padam tanam panen pupuk siram gali tambang kemas olah makan minum rasa nikmat sehat gizi kuat ringan berat tinggi pendek jauh dekat rapat renggang tetap berubah naik turun luas sempit tajam tumpul jernih kotor kering basah keras lunak datar miring bulat lonjong segitiga persegi kotak garis titik sisi sudut pola ukuran susun ikat rangkai sambung putus nyala padam isi contoh lapor bahas baca baca").split(" "));
for(const r of Object.values(MAP)) ROOTS.add(r);
const cache=new Map();
// Kandidat awalan dan pemulihan huruf luluh, divalidasi dengan ROOTS.
function prefixes(w) {
 const list=[];
 const rules=[
 [/^(memper|diper)/,[""]], [/^(meng|peng)/,["","k"]], [/^(meny|peny)/,["s",""]],
 [/^(men|pen)/,["","t"]], [/^(mem|pem)/,["","p"]], [/^(ber|bel|ter|per|pel)/,[""]],
 [/^(me|pe|be|te|di|ke|se)/,[""]]
 ];
 for(const [regex,restores] of rules) if(regex.test(w)) for(const r of restores) list.push(r+w.replace(regex,""));
 return list;
}
function candidates(w){
 const first=w.replace(/(kah|lah|tah|pun)$/,"");
 const second=first.replace(/(ku|mu|nya)$/,"");
 const base=[w,first,second];
 const found=[];
 for(const b of [...new Set(base)]) {
  found.push(b);
  const suffix=b.replace(/(kan|an|i)$/,""); found.push(suffix);
  for(const v of [b,suffix]) {
   for(const p of prefixes(v)) {found.push(p,p.replace(/(kan|an|i)$/,"")); for(const p2 of prefixes(p)) found.push(p2,p2.replace(/(kan|an|i)$/,""));}
  }
 }
 return [...new Set(found)].filter(v=>v.length>=3);
}
function analyze(word){
 const w=String(word).toLowerCase();
 if(cache.has(w))return cache.get(w);
 let result={word:w,root:w,rule:"Dipertahankan (belum ada kandidat dasar tervalidasi)"};
 if(Object.hasOwn(MAP,w))result={word:w,root:MAP[w],rule:"Pemetaan/pemulihan kata"};
 else if(EXCEPTIONS.has(w)||ROOTS.has(w)||w.length<=3)result={word:w,root:w,rule:"Bentuk dasar / pengecualian"};
 else {
   const root=candidates(w).find(v=>v!==w&&ROOTS.has(v));
   if(root)result={word:w,root,rule:"Penghilangan imbuhan + validasi kamus"};
 }
 if(cache.size>=50000)cache.clear();
 cache.set(w,result);return result;
}
function preprocess(text){
 const original=String(text??"");
 const caseFolded=original.normalize("NFC").toLocaleLowerCase("id-ID");
 const tokens=caseFolded.match(/\p{L}+/gu)||[];
 const filtered=tokens.filter(t=>t.length>1&&!STOPWORDS.has(t));
 const stemming=filtered.map(analyze);
 const roots=stemming.map(s=>s.root);
 const counts=new Map();
 for(const root of roots)counts.set(root,(counts.get(root)||0)+1);
 const frequency=[...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).map(([word,count])=>({word,count}));
 return {original,caseFolded,tokens,filtered,stemming,roots,frequency};
}
window.DocFindStemmer=Object.freeze({analyze,preprocess,stats:{dictionary:ROOTS.size,exceptions:EXCEPTIONS.size,recoding:Object.keys(MAP).length,stopwords:STOPWORDS.size}});
})();
