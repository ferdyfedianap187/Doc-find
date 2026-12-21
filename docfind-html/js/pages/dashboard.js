(() => {
  "use strict";
  const U = window.DocFindUI, A = window.DocFindAPI;
  const workflow = [
    ["Pilih dokumen", "Pilih folder atau tambahkan dokumen berformat PDF, DOC, DOCX, atau TXT."],
    ["Baca dokumen", "File API membaca TXT; server lokal mengekstrak PDF, DOCX dan DOC, dengan OCR untuk halaman scan."],
    ["Preprocessing teks", "Teks dinormalisasi melalui case folding, tokenizing, filtering, dan Algoritma Stemming Vega."],
    ["Masukkan query", "Tulis kata kunci atau kalimat bahasa Indonesia yang ingin dicari."],
    ["Lihat hasil", "Dokumen diurutkan berdasarkan skor kemiripan Generalized Vector Space Model (GVSM)."]
  ];

  function stat(label, value, icon, tone) {
    return `<div class="panel stat-card"><div class="stat-top"><span>${label}</span><span class="icon-tile tone-${tone}">${U.icon(icon)}</span></div><div class="stat-value">${value}</div></div>`;
  }

  function activity(icon, tone, title, desc) {
    return `<div class="system-item"><span class="icon-tile tone-${tone}">${U.icon(icon)}</span><div><h3>${title}</h3><p class="muted">${desc}</p></div></div>`;
  }

  window.DocFindPages.dashboard = async ctx => {
    const docs = await A.getDocuments();
    if (!ctx.isCurrent()) return;
    const processed = docs.filter(d => d.status === "processed").length;
    const pending = docs.filter(d => d.status === "pending").length;

    ctx.root.innerHTML = `<div class="stack stack-large">
      <section class="hero"><div><h2>Temukan dokumen yang relevan.</h2><p>Jelajahi bagaimana kata kunci diproses dengan <strong>Vega Stemmer</strong>, dibandingkan dengan dokumen, dan diperingkat menggunakan <strong>GVSM</strong>.</p>
      <div class="hero-actions"><a class="btn btn-white" href="#/pencarian">${U.icon("Search")} Mulai Pencarian ${U.icon("ArrowRight")}</a><a class="btn btn-outline-light" href="#/dokumen">${U.icon("FolderOpen")} Lihat Dokumen</a></div></div><div class="hero-illustration" aria-hidden="true">${U.icon("Search")}</div></section>
      <section><div class="section-label"><h2>Ringkasan Dokumen</h2><span class="small">Koleksi aktif</span></div><div class="stat-grid">
        ${stat("Total Dokumen", docs.length, "Files", "blue")}
        ${stat("Dokumen PDF", docs.filter(d => d.format === "PDF").length, "FileText", "red")}
        ${stat("Dokumen DOC/DOCX", docs.filter(d => ["DOC","DOCX"].includes(d.format)).length, "FileType", "indigo")}
        ${stat("Dokumen TXT", docs.filter(d => d.format === "TXT").length, "File", "slate")}
      </div></section>
      <div class="dashboard-grid">
        <section class="panel panel-pad"><h2>Cara Kerja DocFind</h2><p class="muted section-description">Alur temu balik dokumen dari awal hingga hasil pencarian GVSM.</p>${U.steps(workflow)}<a class="btn-link margin-link" href="#/panduan">Baca panduan lengkap ${U.icon("ArrowRight")}</a></section>
        <section class="panel panel-pad"><h2>Aktivitas Sistem</h2><div class="system-ready"><strong>${U.icon("CheckCircle2")} Mesin Temu Balik Aktif</strong><p>Ekstraksi berjalan lokal; stemming dan GVSM dihitung di browser.</p></div><div class="system-list">
          ${activity("Files", "blue", processed + " dokumen terproses", "Data preprocessing dan frekuensi kata dasar siap dicari.")}
          ${activity("Clock3", "amber", pending + " file menunggu", "File yang belum selesai diproses.")}
          ${activity("FlaskConical", "slate", "Vega Stemmer + GVSM", "JavaScript dengan indeks posting dan cache norma.")}
        </div></section>
      </div>
    </div>`;
  };
})();