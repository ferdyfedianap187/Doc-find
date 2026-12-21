(()=>{
"use strict";
const U=DocFindUI,A=DocFindAPI;
const stage=(n,title,desc,body)=>`<section class="panel"><div class="preprocess-head"><span class="stage-number">${n}</span><div><h2>${title}</h2><p class="muted">${desc}</p></div></div><div class="preprocess-body">${body}</div></section>`;
function table(headers,rows){return `<div class="inner-table"><table class="data-table">${U.rowHeaders(headers)}<tbody>${rows.map(r=>'<tr>'+r.map(v=>'<td>'+U.esc(v)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`;}
window.DocFindPages.documentDetail=async(ctx,id)=>{
 const doc=await A.getDocument(id);if(!ctx.isCurrent())return;
 if(!doc){ctx.root.innerHTML=U.empty("Dokumen tidak ditemukan","Kembali ke daftar.","FileSearch",'<a href="#/dokumen">Dokumen</a>');return;}
 const p=doc.preprocessing;
 ctx.root.innerHTML=`<div class="stack"><div class="flex-between"><a class="btn-link" href="#/dokumen">${U.icon("ArrowLeft")} Kembali ke dokumen</a><div class="button-group"><button id="export-prep" class="btn btn-secondary">Ekspor preprocessing CSV</button><button id="export-frequency" class="btn btn-secondary">Ekspor frekuensi CSV</button><button id="print-doc" class="btn btn-primary">Cetak / PDF</button></div></div>
 <section class="panel panel-pad"><h2>${U.esc(doc.name)}</h2><p class="muted">${U.esc(doc.reader)} · ${doc.format} · ${U.formatFileSize(doc.sizeBytes)}</p><div class="stat-grid">
 <div><strong>${p.tokens.length}</strong><p class="small">Token awal</p></div><div><strong>${p.filtered.length}</strong><p class="small">Token setelah filtering</p></div><div><strong>${p.frequency.length}</strong><p class="small">Kata dasar unik</p></div><div><strong>${p.roots.length}</strong><p class="small">Total kemunculan akar</p></div></div>
 ${(doc.warnings||[]).map(U.note).join("")}${doc.source==="demo"?U.note("Dokumen contoh: isi teks tersedia di data bawaan; ukuran metadata ilustratif."):doc.source==="corpus"?U.note("Teks korpus dimuat dari corpusData.js; gunakan Tambah Dokumen untuk menguji pembacaan file fisik."):""}</section>
 ${stage(1,"Case Folding","Huruf kapital diseragamkan.",`<div class="two-columns"><div><h3>Asli</h3><pre class="text-sample long-text">${U.esc(p.original)}</pre></div><div><h3>Sesudah</h3><pre class="text-sample long-text">${U.esc(p.caseFolded)}</pre></div></div>`)}
 ${stage(2,"Tokenizing","Token huruf Unicode, tanda baca dan angka diabaikan.",`<div class="long-text">${U.tokenList(p.tokens)}</div><p>${p.tokens.length} token.</p>`)}
 ${stage(3,"Filtering","Stopword dan token satu karakter dihapus.",`<div class="long-text">${U.tokenList(p.filtered)}</div><p>${p.tokens.length-p.filtered.length} token dihapus; ${p.filtered.length} tersisa.</p>`)}
 ${stage(4,"Stemming Vega berbasis aturan","Kandidat kata dasar divalidasi pada kamus lokal; kata tak dikenal dipertahankan.",table(["No.","Kata awal","Kata dasar","Aturan"],p.stemming.map((s,i)=>[i+1,s.word,s.root,s.rule])))}
 ${stage(5,"Frekuensi Kata Dasar","Menghitung jumlah kemunculan setiap akar.",table(["Kata dasar","Frekuensi"],p.frequency.map(x=>[x.word,x.count])))}
 </div>`;
 U.$("#export-prep",ctx.root).onclick=()=>U.downloadCSV("preprocessing-"+id+".csv",[["Dokumen","Tahap","No","Kata","Kata dasar","Aturan"],[doc.name,"Teks asli",1,p.original,"",""],[doc.name,"Case folding",1,p.caseFolded,"",""],...p.tokens.map((t,i)=>[doc.name,"Tokenizing",i+1,t,"",""]),...p.filtered.map((t,i)=>[doc.name,"Filtering",i+1,t,"",""]),...p.stemming.map((s,i)=>[doc.name,"Stemming",i+1,s.word,s.root,s.rule])]);
 U.$("#export-frequency",ctx.root).onclick=()=>U.downloadCSV("frekuensi-"+id+".csv",[["Kata dasar","Jumlah"],...p.frequency.map(x=>[x.word,x.count])]);
 U.$("#print-doc",ctx.root).onclick=()=>window.print();
};
})();
