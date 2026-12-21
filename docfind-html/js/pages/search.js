(()=>{
"use strict";
const U=DocFindUI,A=DocFindAPI;
const f=n=>Number(n).toFixed(6);
const table=(headers,rows)=>`<div class="inner-table"><table class="data-table">${U.rowHeaders(headers)}<tbody>${rows.map(r=>"<tr>"+r.map(v=>"<td>"+U.esc(v)+"</td>").join("")+"</tr>").join("")}</tbody></table></div>`;
window.DocFindPages.search=ctx=>{
 const root=ctx.root;let response=null,page=1,detail=null,seq=0,detailSeq=0;
 root.innerHTML=`<div class="stack"><form class="panel panel-pad" id="search-form"><label class="label" for="query">Kata kunci pencarian</label><div class="search-controls"><div class="input-icon">${U.icon("Search")}<input id="query" class="field" required maxlength="500" placeholder="Cari isi dokumen berbahasa Indonesia..."></div><div class="button-group"><button class="btn btn-primary" id="submit-search">Cari Dokumen</button><button type="button" id="clear-search" class="btn btn-secondary">Hapus</button></div></div><div class="demo-queries"><span class="small">Contoh:</span>${A.demoQueries.map(q=>`<button type="button" class="demo-query" data-query="${U.esc(q)}">${U.esc(q)}</button>`).join("")}</div></form>
 <section id="query-prep" class="panel panel-pad" hidden></section><section id="summary" class="panel panel-pad" hidden></section>
 <section class="panel table-panel"><div class="panel-head"><div><h2>Hasil Pencarian GVSM</h2><p id="result-count" class="muted">Masukkan query untuk memulai.</p></div><div class="button-group"><button id="export-search" class="btn btn-secondary" disabled>Ekspor CSV</button><button id="print-search" class="btn btn-secondary" disabled>Cetak / PDF</button></div></div>
 <div class="toolbar"><label class="small">Kategori <select class="field" id="relevance"><option value="all">Semua</option><option value="positive">Skor > 0</option><option>Sangat Relevan</option><option>Cukup Relevan</option><option>Kurang Relevan</option><option>Tidak Relevan</option></select></label><label class="small">Format <select class="field" id="search-format"><option value="all">Semua</option><option>PDF</option><option>DOC</option><option>DOCX</option><option>TXT</option></select></label></div><div id="results" aria-live="polite"></div><div class="table-footer pagination" id="page-count"></div></section><section id="detail" class="panel panel-pad" hidden></section></div>`;
 const $=s=>U.$(s,root),q=$("#query"),detailPanel=$("#detail");
 const categories=["Sangat Relevan","Cukup Relevan","Kurang Relevan","Tidak Relevan"];
 function list(){if(!response)return [];return response.results.filter(r=>($("#relevance").value==="all"||($("#relevance").value==="positive"?r.similarity>0:r.relevance===$("#relevance").value))&&($("#search-format").value==="all"||r.document.format===$("#search-format").value));}
 function close(){detailSeq++;detail=null;detailPanel.hidden=true;detailPanel.innerHTML="";}
 function reset(){
  seq++;response=null;page=1;close();$("#query-prep").hidden=$("#summary").hidden=true;$("#result-count").textContent="Masukkan query untuk memulai.";$("#results").innerHTML=U.empty("Belum ada pencarian","Ketik kata kunci atau pilih contoh.","Search");$("#page-count").innerHTML="";$("#export-search").disabled=$("#print-search").disabled=true;$("#submit-search").disabled=false;
 }
 function render(){
  if(!response)return;
  const all=list(),pages=Math.max(1,Math.ceil(all.length/50));page=Math.min(page,pages);
  const offset=(page-1)*50,slice=all.slice(offset,offset+50);
  $("#result-count").textContent=response.results.length+" dokumen diperingkat · "+all.length+" sesuai filter";
  $("#results").innerHTML=slice.length?`<div class="table-scroll"><table class="data-table">${U.rowHeaders(["Rank asli","Nama Dokumen","Term cocok langsung","Similarity","Kategori","Aksi"])}<tbody>${slice.map(r=>`<tr><td><span class="rank">${r.rank}</span></td><td>${U.docCell(r.document)}</td><td>${U.tokenList(r.matchedWords)}</td><td>${U.score(r.similarity)}</td><td>${U.relevance(r.relevance)}</td><td><button class="btn-link" data-id="${U.esc(r.documentId)}">Detail hitung</button></td></tr>`).join("")}</tbody></table></div>`:U.empty("Tidak ada hasil","Ubah filter atau gunakan query berbeda.","Search");
  $("#page-count").innerHTML=`<span>${all.length?offset+1:0}–${Math.min(offset+50,all.length)} dari ${all.length} · Halaman ${page}/${pages}</span><div class="button-group"><button class="btn btn-secondary" id="prev-page" ${page===1?"disabled":""}>Sebelumnya</button><button class="btn btn-secondary" id="next-page" ${page===pages?"disabled":""}>Berikutnya</button></div>`;
  $("#prev-page").onclick=()=>{page--;close();render();};$("#next-page").onclick=()=>{page++;close();render();};
  U.$$("[data-id]",root).forEach(b=>b.onclick=()=>showDetail(b.dataset.id));
 }
 function showSummary(){
  const p=response.preprocessing,s=response.stats;
  $("#query-prep").hidden=false;$("#query-prep").innerHTML=`<h2>Preprocessing query</h2><div class="two-columns"><div><h3>Case folding</h3><p>${U.esc(p.caseFolded)}</p></div><div><h3>Tokenizing</h3>${U.tokenList(p.tokens)}</div><div><h3>Filtering</h3>${U.tokenList(p.filtered)}</div><div><h3>Stemming</h3>${U.tokenList(p.roots)}</div></div><p class="small">Term di luar kosakata: ${U.esc(s.oov?.join(", ")||"tidak ada")}</p>`;
  $("#summary").hidden=false;$("#summary").innerHTML=`<h2>Distribusi skor</h2><p class="muted">${s.documents} dokumen · ${s.vocabulary} term unik korpus · ${s.queryTerms||0} term query. Skor dapat muncul dari hubungan distribusi antarterm meski tidak ada cocok langsung.</p><div class="distribution">${categories.map((c,i)=>{const n=response.results.filter(r=>r.relevance===c).length;return `<div class="bar-row"><span>${c}</span><div class="bar-track"><div class="bar-fill cat-${i}" style="width:${response.results.length?100*n/response.results.length:0}%"></div></div><strong>${n}</strong></div>`;}).join("")}</div><p class="small">Kategori skor: ≥75 sangat relevan; 45–&lt;75 cukup; &gt;0–&lt;45 kurang; 0 tidak relevan. Bukan label ground truth.</p>`;
 }
 async function run(){
  if(!q.value.trim())return;const token=++seq;response=null;page=1;close();$("#query-prep").hidden=$("#summary").hidden=true;$("#submit-search").disabled=true;$("#export-search").disabled=$("#print-search").disabled=true;$("#results").innerHTML='<p class="loading">Membangun indeks / menghitung GVSM…</p>';$("#page-count").innerHTML="";
  try{const r=await A.searchDocuments(q.value.trim());if(!ctx.isCurrent()||token!==seq)return;response=r;showSummary();render();$("#export-search").disabled=$("#print-search").disabled=!r.supported;}
  catch(e){if(ctx.isCurrent()&&token===seq)$("#results").innerHTML=U.note("Pencarian gagal: "+e.message);}
  finally{if(ctx.isCurrent()&&token===seq)$("#submit-search").disabled=false;}
 }
 async function showDetail(id){
  const token=++detailSeq;detailPanel.hidden=false;detailPanel.innerHTML="<p>Memuat perhitungan…</p>";
  try{const d=await A.getSimilarity(response.query,id);if(!ctx.isCurrent()||token!==detailSeq||!d)return;
   detail=d;const c=d.calculation;
   detailPanel.innerHTML=`<div class="flex-between"><div><h2>Detail Perhitungan GVSM</h2><p class="muted">${U.esc(d.document.name)}</p></div><button class="btn btn-secondary" id="close-detail">Tutup</button></div>
   <div class="metric-hero"><span>Cosine Similarity</span><strong>${d.similarity.toFixed(2)}%</strong>${U.relevance(d.relevance)}</div>
   <p>Query: <strong>${U.esc(d.query)}</strong> · Cocok langsung: ${U.esc(d.matchedWords.join(", ")||"tidak ada")}</p>
   <p class="small">Representasi penuh: Kₜ[j] = TF(j,t) / √Σ TF(i,t)². D = Σ TF(d,t)Kₜ; Q = Σ TF(q,t)Kₜ. Seluruh ${c.vocabulary} term korpus dipertimbangkan melalui indeks jarang; term yang bernilai nol pada kedua vektor tidak perlu dicetak.</p>
   <h3>1. TF dan norma indeks term (gabungan term query & dokumen)</h3>${table(["Term","TF Query","TF Dokumen","DF","Norma kolom TF"],c.terms.map(t=>[t.term,t.queryTF,t.docTF,t.df,f(t.norm)]))}
   <h3>2. Matriks TF term query dan komponen normalisasi K, untuk semua dokumen</h3>${table(["Basis dokumen",...c.matrixTerms.map(t=>"TF "+t),...c.matrixTerms.map(t=>"K "+t)],c.matrix.map(x=>[x.name,...x.tf,...x.k.map(f)]))}
   <h3>3. Vektor Q, D dan perkalian komponen (seluruh basis dokumen)</h3>${table(["Basis dokumen","Q[j]","D[j]","Q[j] × D[j]"],c.matrix.map(x=>[x.name,f(x.q),f(x.d),f(x.product)]))}
   <h3>4. Cosine Similarity</h3><div class="similarity-box"><p>Q · D = <strong>${f(c.dot)}</strong></p><p>||Q|| = ${f(c.normQ)} · ||D|| = ${f(c.normD)}</p><p>${c.normQ&&c.normD?`${f(c.dot)} / (${f(c.normQ)} × ${f(c.normD)}) = ${f(c.raw)}`:"Norma vektor nol → similarity 0"}</p><p><strong>Skor = ${d.similarity.toFixed(6)}%</strong></p></div>
   <div class="button-group"><button id="export-calc" class="btn btn-secondary">Ekspor perhitungan CSV</button><button id="export-index" class="btn btn-secondary">Ekspor seluruh indeks TF/K (sparse)</button><a class="btn btn-secondary" href="${U.toDoc(id)}">Lihat preprocessing dokumen</a><button id="print-calc" class="btn btn-primary">Cetak / PDF</button></div>`;
   $("#close-detail").onclick=close;
   $("#export-calc").onclick=()=>U.downloadCSV("gvsm-"+id+".csv",[["Query",d.query],["Dokumen",d.document.name],["Term","TF Query","TF Dokumen","DF","Norma"],...c.terms.map(t=>[t.term,t.queryTF,t.docTF,t.df,t.norm]),[],["Basis",...c.matrixTerms.map(t=>"TF "+t),...c.matrixTerms.map(t=>"K "+t),"Q","D","Q*D"],...c.matrix.map(x=>[x.name,...x.tf,...x.k,x.q,x.d,x.product]),[],["Dot",c.dot],["Norm Q",c.normQ],["Norm D",c.normD],["Cosine",c.raw],["Similarity %",d.similarity]]);
   $("#export-index").onclick=async()=>{const b=$("#export-index");b.disabled=true;try{U.downloadCSV("indeks-tf-k-seluruh-korpus.csv",[["Term","ID","Dokumen","TF","Norma kolom","K"],...await A.exportSparseIndex()]);}finally{b.disabled=false;}};
   $("#print-calc").onclick=()=>window.print();detailPanel.scrollIntoView({block:"start"});
  }catch(e){detailPanel.innerHTML=U.note(e.message);}
 }
 $("#search-form").onsubmit=e=>{e.preventDefault();run();};$("#clear-search").onclick=()=>{q.value="";reset();q.focus();};
 U.$$("[data-query]",root).forEach(b=>b.onclick=()=>{q.value=b.dataset.query;run();});
 $("#relevance").onchange=$("#search-format").onchange=()=>{page=1;close();render();};
 $("#export-search").onclick=()=>U.downloadCSV("hasil-pencarian.csv",[["Query",response.query],["Rank","ID Dokumen","Dokumen","Format","Term cocok","Similarity (%)","Kategori"],...list().map(r=>[r.rank,r.documentId,r.document.name,r.document.format,r.matchedWords.join(" "),r.similarity,r.relevance])]);
 $("#print-search").onclick=()=>window.print();reset();
};
})();
