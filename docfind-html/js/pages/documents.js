(()=>{
"use strict";
const U=DocFindUI,A=DocFindAPI;
window.DocFindPages.documents=async ctx=>{
 let docs=await A.getDocuments(),state=await A.getStatus(),caps=await A.getCapabilities(),page=1;
 if(!ctx.isCurrent())return;
 const root=ctx.root;
 root.innerHTML=`<div class="stack">
 <section class="panel panel-pad"><div class="flex-between"><div><h2>Koleksi dokumen</h2><p class="muted">Baca file, jalankan preprocessing, dan simpan teks hasil ekstraksi.</p></div><span id="storage-status" class="chip">${U.esc(state.storage)}</span></div>
 <div class="capabilities"><span class="chip">TXT · siap</span><span class="chip">DOCX · ${caps.docx?"siap":"perlu server.py"}</span><span class="chip">PDF · ${caps.pdf?"siap":"perlu PyMuPDF/server"}</span><span class="chip">DOC · ${caps.doc?"siap":"perlu LibreOffice"}</span><span class="chip">OCR · ${caps.ocrLanguages?.includes("ind")?"Indonesia siap":caps.ocrLanguages?.includes("eng")?"English (fallback)":"perlu Tesseract + model bahasa"}</span></div>
 <p class="small">Dokumen tersimpan di browser ini pada alamat yang sama. File asli tidak disimpan; hanya teks dan metadata. Maks. 30 MB/file.</p></section>
 <section class="panel table-panel"><div class="panel-head"><div><h2>Daftar Dokumen</h2><p id="collection-count" class="muted"></p></div><div class="button-group">
 <input type="file" id="folder-input" multiple webkitdirectory hidden aria-label="Pilih folder"><input type="file" id="file-input" multiple accept=".pdf,.doc,.docx,.txt" hidden aria-label="Tambah file">
 <button class="btn btn-secondary" id="pick-folder">${U.icon("FolderOpen")} Pilih Folder</button><button class="btn btn-primary" id="pick-files">${U.icon("Upload")} Tambah Dokumen</button></div></div>
 <div id="upload-message" aria-live="polite"></div>
 <div class="toolbar document-toolbar"><div class="input-icon">${U.icon("Search")}<input class="field" id="document-filter" placeholder="Cari nama atau direktori..." aria-label="Cari nama atau direktori" type="search"></div>
 <select class="field" id="format-filter" aria-label="Filter format"><option value="all">Semua format</option><option>PDF</option><option>DOC</option><option>DOCX</option><option>TXT</option></select>
 <select class="field" id="source-filter" aria-label="Sumber"><option value="all">Semua sumber</option><option value="local">File lokal</option><option value="corpus">Korpus</option><option value="demo">Contoh</option></select>
 <button class="btn btn-secondary" id="restore">Pulihkan korpus</button></div>
 <div id="document-table"></div><div class="table-footer pagination" id="table-count"></div></section></div>`;
 const $=s=>U.$(s,root),message=$("#upload-message"),keyword=$("#document-filter"),format=$("#format-filter"),source=$("#source-filter"),pickFiles=$("#pick-files"),pickFolder=$("#pick-folder");
 let busy=false;
 function controls(flag){busy=flag;[pickFiles,pickFolder,$("#restore")].forEach(b=>b.disabled=busy);}
 function render(){
  const list=docs.filter(d=>(d.name+" "+(d.relativePath||"")).toLowerCase().includes(keyword.value.trim().toLowerCase())&&(format.value==="all"||format.value===d.format)&&(source.value==="all"||source.value===d.source));
  const pages=Math.max(1,Math.ceil(list.length/50));page=Math.min(page,pages);
  const start=(page-1)*50,shown=list.slice(start,start+50);
  $("#collection-count").textContent=docs.length+" dokumen • "+state.local+" file tambahan";
  $("#storage-status").textContent=state.storage;
  $("#document-table").innerHTML=list.length?`<div class="table-scroll"><table class="data-table">${U.rowHeaders(["No.","Nama Dokumen","Format","Ukuran","Kata","Kata dasar unik","Status","Aksi"])}<tbody>${shown.map((d,i)=>`<tr><td>${start+i+1}</td><td>${U.docCell(d)}</td><td>${d.format}</td><td>${U.formatFileSize(d.sizeBytes)}</td><td>${d.wordCount}</td><td>${d.uniqueCount}</td><td>${U.statusBadge(d.status)}</td><td><div class="button-group"><a href="${U.toDoc(d.id)}" class="btn-link">Detail</a><button class="btn-link danger-text" data-delete="${U.esc(d.id)}" ${busy?"disabled":""}>Hapus</button></div></td></tr>`).join("")}</tbody></table></div>`:U.empty("Tidak ada dokumen","Ubah filter atau tambahkan file.");
  $("#table-count").innerHTML=`<span>${list.length?start+1:0}–${Math.min(start+50,list.length)} dari ${list.length} · Halaman ${page}/${pages}</span><div class="button-group"><button class="btn btn-secondary" id="prev" ${page===1?"disabled":""}>Sebelumnya</button><button class="btn btn-secondary" id="next" ${page===pages?"disabled":""}>Berikutnya</button></div>`;
  $("#prev").onclick=()=>{page--;render()};$("#next").onclick=()=>{page++;render()};
  U.$$("[data-delete]",root).forEach(b=>b.onclick=async()=>{
   if(busy)return;const d=docs.find(d=>d.id===b.dataset.delete);
   if(!confirm("Hapus "+d.name+" dari koleksi pencarian?"))return;
   controls(true);try{const r=await A.deleteDocument(d.id);docs=await A.getDocuments();state=await A.getStatus();if(ctx.isCurrent())message.innerHTML=U.note(r.persisted?"Dokumen dihapus dan perubahan disimpan.":"Dihapus pada sesi ini; penyimpanan tidak tersedia.");}finally{if(ctx.isCurrent()){controls(false);render();}}
  });
 }
 async function addFiles(e){
  const files=[...e.target.files];e.target.value="";if(!files.length||busy)return;controls(true);render();
  try{
   const r=await A.uploadDocuments(files,(i,n,name)=>{if(ctx.isCurrent())message.innerHTML=U.note("Memproses "+i+"/"+n+": "+name);});
   docs=await A.getDocuments();state=await A.getStatus();if(!ctx.isCurrent())return;
   message.innerHTML=`<div class="message"><div><strong>${r.added.length} ditambahkan, ${r.skipped.length} dilewati.</strong><p>${r.persisted?"Perubahan disimpan.":"Tidak ada konfirmasi penyimpanan permanen."}</p><ul>${r.skipped.map(x=>`<li>${U.esc(x.name)}: ${U.esc(x.reason)}</li>`).join("")}</ul></div></div>`;
   page=1;if(r.added.length){source.value="local";keyword.value="";format.value="all";}
  }catch(err){message.innerHTML=U.note(err.message);}finally{if(ctx.isCurrent()){controls(false);render();}}
 }
 $("#restore").onclick=async()=>{if(busy||!confirm("Pulihkan dokumen bawaan yang pernah dihapus? File tambahan tetap dipertahankan."))return;const r=await A.restoreDefaults();docs=await A.getDocuments();state=await A.getStatus();message.innerHTML=U.note(r.persisted?"Korpus bawaan dipulihkan.":"Korpus dipulihkan selama sesi ini.");render();};
 pickFiles.onclick=()=>$("#file-input").click();pickFolder.onclick=()=>$("#folder-input").click();
 $("#file-input").onchange=addFiles;$("#folder-input").onchange=addFiles;
 keyword.oninput=format.onchange=source.onchange=()=>{page=1;render();};
 render();
};
})();
