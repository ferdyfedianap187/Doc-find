(()=>{
"use strict";
const U=DocFindUI,E=DocFindEvaluation,p=x=>(x*100).toFixed(2)+"%";
window.DocFindPages.evaluation=async ctx=>{
 const root=ctx.root;
 root.innerHTML=`<div class="stack"><section class="panel panel-pad"><h2>Evaluasi terkendali (benchmark mini)</h2><p class="muted">Koleksi independen: enam teks orisinal, tiga query dan label relevansi eksplisit. Mesin GVSM yang sama digunakan. Ini bukan pengukuran akurasi keseluruhan 456 berita.</p>
 <div class="button-group"><label>Top-k <select id="eval-k" class="field"><option>1</option><option selected>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label><button class="btn btn-primary" id="run-eval">Jalankan evaluasi</button><button class="btn btn-secondary" id="export-eval" disabled>Ekspor CSV</button></div></section>
 <section class="panel panel-pad"><h2>Dokumen pengujian</h2><div class="inner-table"><table class="data-table">${U.rowHeaders(["ID","Judul","Teks"])}<tbody>${E.cases.map(d=>`<tr><td>${d.id}</td><td>${U.esc(d.name)}</td><td>${U.esc(d.text)}</td></tr>`).join("")}</tbody></table></div></section>
 <section id="eval-result" class="stack" aria-live="polite"></section>
 <section class="panel panel-pad"><h2>Evaluasi koleksi aktif (ground truth mandiri)</h2><p class="muted">Unduh daftar ID dokumen, baca/labeli dokumen relevan secara independen, lalu masukkan seluruh ID relevan. Recall dan AP hanya sah bila label lengkap untuk query ini.</p><div class="button-group"><button id="export-ids" class="btn btn-secondary">Daftar ID + teks CSV</button><button id="export-custom" class="btn btn-secondary" disabled>Ekspor evaluasi mandiri</button></div><form id="custom-form" class="stack"><label class="label">Query<input id="custom-query" class="field" required maxlength="500" placeholder="Contoh: transportasi umum"></label><label class="label">ID relevan lengkap<input id="custom-ids" class="field" required placeholder="doc-001, corpus-002, ..."></label><label class="label">Top-k<input id="custom-k" type="number" min="1" value="10" class="field" required></label><label><input id="judged-all" type="checkbox" required> Saya telah menilai seluruh koleksi aktif untuk query ini, bukan berdasarkan skor sistem.</label><button id="calculate-custom" class="btn btn-primary">Hitung dan tambahkan query</button></form><div id="custom-results" aria-live="polite"></div></section><section class="panel panel-pad"><h2>Makna metrik</h2><ul class="metric-list"><li>Precision@k = jumlah relevan di top-k / jumlah hasil top-k.</li><li>Recall@k = jumlah relevan di top-k / seluruh relevan yang diketahui.</li><li>F1@k = 2 × precision × recall / (precision + recall).</li><li>AP = rata-rata precision pada setiap posisi relevan, dibagi jumlah relevan.</li><li>MAP = rata-rata AP seluruh query.</li></ul><p class="small">Untuk evaluasi korpus berita, buat ground truth independen untuk setiap query; jangan memakai skor mesin sebagai label relevansi.</p></section></div>`;
 const $=s=>U.$(s,root);let last=null;const custom=[];
 $("#export-ids").onclick=async()=>{
  const b=$("#export-ids");b.disabled=true;
  try{const docs=await DocFindAPI.getDocuments(),full=await Promise.all(docs.map(d=>DocFindAPI.getDocument(d.id)));if(ctx.isCurrent())U.downloadCSV("lembar-ground-truth.csv",[["ID","Nama","Teks","Relevan (0/1)"],...full.map(d=>[d.id,d.name,d.preprocessing.original,""])]);}
  finally{b.disabled=false;}
 };
 $("#custom-form").onsubmit=async e=>{
  e.preventDefault();
  const b=$("#calculate-custom"),out=$("#custom-results");b.disabled=true;
  try{
   const docs=await DocFindAPI.getDocuments(),valid=new Set(docs.map(d=>d.id)), ids=[...new Set($("#custom-ids").value.trim().split(/[,;\s]+/).filter(Boolean))];
   if(!ids.length||ids.some(id=>!valid.has(id)))throw Error("Masukkan minimal satu ID relevan yang valid dari koleksi aktif.");
   const query=$("#custom-query").value.trim(),k=Math.min(docs.length,Number($("#custom-k").value));
   if(!Number.isInteger(k)||k<1)throw Error("Top-k harus bilangan bulat positif.");
   const signature=docs.map(d=>d.id).sort().join("|");if(custom.length&&custom[0].signature!==signature)throw Error("Koleksi berubah. Buka ulang Evaluasi untuk memulai set penilaian baru.");
   const result=await DocFindAPI.searchDocuments(query);
   if(!result.supported)throw Error("Query tidak valid untuk pencarian.");
   const metrics=E.metrics(result.results.map(r=>r.documentId),ids,k);
   const existing=custom.findIndex(r=>r.query===query);const row={signature,query,ids,metrics,top:result.results.slice(0,k).map(x=>x.documentId)};
   if(existing>=0)custom[existing]=row;else custom.push(row);
   out.innerHTML=`<div class="metric-hero"><span>MAP penilaian mandiri</span><strong>${p(custom.reduce((n,r)=>n+r.metrics.ap,0)/custom.length)}</strong></div><div class="inner-table"><table class="data-table">${U.rowHeaders(["Query","K","Precision","Recall","F1","AP"])}<tbody>${custom.map(r=>`<tr><td>${U.esc(r.query)}</td><td>${r.metrics.k}</td><td>${p(r.metrics.precision)}</td><td>${p(r.metrics.recall)}</td><td>${p(r.metrics.f1)}</td><td>${p(r.metrics.ap)}</td></tr>`).join("")}</tbody></table></div>`;
   $("#export-custom").disabled=false;
  }catch(err){out.innerHTML=U.note(err.message);}finally{b.disabled=false;}
 };
 $("#export-custom").onclick=()=>U.downloadCSV("evaluasi-mandiri.csv",[["Query","K","ID relevan","Top-k","Precision","Recall","F1","AP"],...custom.map(r=>[r.query,r.metrics.k,r.ids.join(" "),r.top.join(" "),r.metrics.precision,r.metrics.recall,r.metrics.f1,r.metrics.ap]),["MAP","","","","","","",custom.reduce((n,r)=>n+r.metrics.ap,0)/custom.length]]);
 async function run(){
  $("#run-eval").disabled=true;const k=Number($("#eval-k").value);
  try{last=await E.benchmark(k);if(!ctx.isCurrent())return;
   $("#eval-result").innerHTML=`<section class="panel panel-pad"><h2>Hasil evaluasi</h2><div class="metric-hero"><span>MAP (seluruh ranking)</span><strong>${p(last.map)}</strong></div><div class="inner-table"><table class="data-table">${U.rowHeaders(["Query","Relevan (label)","Top-"+k,"Precision","Recall","F1","AP"])}<tbody>${last.results.map(r=>`<tr><td>${U.esc(r.query)}</td><td>${r.relevant.join(", ")}</td><td>${r.ranking.slice(0,k).map(x=>x.documentId).join(", ")}</td><td>${p(r.metrics.precision)}</td><td>${p(r.metrics.recall)}</td><td>${p(r.metrics.f1)}</td><td>${p(r.metrics.ap)}</td></tr>`).join("")}</tbody></table></div></section>`+last.results.map(r=>`<section class="panel panel-pad"><h3>${U.esc(r.query)}</h3><p class="small">${U.esc(r.reason)}</p><div class="inner-table"><table class="data-table">${U.rowHeaders(["Rank","Dokumen","Skor","Ground truth"])}<tbody>${r.ranking.map(x=>`<tr><td>${x.rank}</td><td>${x.documentId} · ${U.esc(x.document.name)}</td><td>${x.similarity.toFixed(2)}%</td><td>${r.relevant.includes(x.documentId)?"Relevan":"Tidak relevan"}</td></tr>`).join("")}</tbody></table></div></section>`).join("");
   $("#export-eval").disabled=false;
  }finally{if(ctx.isCurrent())$("#run-eval").disabled=false;}
 }
 $("#run-eval").onclick=run;$("#eval-k").onchange=run;
 $("#export-eval").onclick=()=>{if(last)U.downloadCSV("evaluasi-docfind.csv",[["Query","K","Label relevan","Ranking","Precision","Recall","F1","AP"],...last.results.map(r=>[r.query,r.metrics.k,r.relevant.join(" "),r.ranking.map(x=>x.documentId).join(" "),r.metrics.precision,r.metrics.recall,r.metrics.f1,r.metrics.ap]),["MAP","","","","","","",last.map]]);};
 await run();
};
})();
