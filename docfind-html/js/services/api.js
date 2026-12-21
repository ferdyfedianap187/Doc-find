(() => {
"use strict";
const preprocess=DocFindStemmer.preprocess;
const SUPPORTED_FORMATS=["PDF","DOC","DOCX","TXT"];
const demoQueries=["teknologi pembelajaran mahasiswa","membaca dan penelitian","pendidikan","lingkungan sekolah"];
const clone=structuredClone;
const initial=[...DocFindData.dummyDocuments.map(d=>({id:d.id,name:d.name,format:d.format,sizeBytes:d.sizeBytes,source:"demo",text:d.preprocessing.original,reader:"Teks contoh"})),...(window.DocFindCorpus||[]).map(d=>({...d,source:"corpus",reader:"Teks korpus terintegrasi"}))];
let local=[],hidden=[],documents=[],index=null,db=null,storageMessage="Memori sementara";
function hydrate(raw){
 const {text,...meta}=raw;
 const preprocessing=preprocess(text);
 return {...meta,wordCount:preprocessing.tokens.length,uniqueCount:preprocessing.frequency.length,rootCount:preprocessing.roots.length,status:"processed",preprocessing};
}
function rebuild(){documents=[...initial,...local].filter(d=>!hidden.includes(d.id)).map(hydrate);index=null;}
function summary(d){const {preprocessing,...rest}=d;return rest;}
function openDB(){
 return new Promise((resolve,reject)=>{
  if(!window.indexedDB)return reject(Error("IndexedDB tidak tersedia"));
  const req=indexedDB.open("DocFind-v2",1);
  req.onupgradeneeded=()=>req.result.createObjectStore("collection");
  req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
 });
}
async function loadState(){
 try{
  db=await openDB();
  const state=await new Promise((resolve,reject)=>{
   const req=db.transaction("collection").objectStore("collection").get("state");
   req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);
  });
  local=state?.local||[];hidden=state?.hidden||[];
  storageMessage="Penyimpanan IndexedDB aktif (per browser dan alamat)";
 }catch(e){storageMessage="Penyimpanan permanen tidak tersedia; perubahan hanya selama sesi.";}
 rebuild();
}
const ready=loadState();
async function save(){
 if(!db)return false;
 try{
  await new Promise((resolve,reject)=>{
   const tx=db.transaction("collection","readwrite");tx.objectStore("collection").put({local,hidden},"state");
   tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);
  });
  return true;
 }catch(e){storageMessage="Gagal menyimpan ke browser; perubahan hanya dipastikan selama sesi.";return false;}
}
async function getDocuments(){await ready;return clone(documents.map(summary));}
async function getDocument(id){await ready;const d=documents.find(d=>d.id===id);return d?clone(d):null;}
async function getPreprocessing(id){return (await getDocument(id))?.preprocessing??null;}
async function getStemming(id){return (await getPreprocessing(id))?.stemming??null;}
async function readFile(file,format){
 if(format==="TXT"){
  const bytes=await file.arrayBuffer();
  let text;
  try{text=new TextDecoder("utf-8",{fatal:true}).decode(bytes);}catch{text=new TextDecoder("windows-1252").decode(bytes);}
  if(/[\u0000-\u0008\u000e-\u001f]/.test(text))throw Error("TXT berisi data biner; pilih file teks biasa.");
  return {text,reader:"File API / TextDecoder"};
 }
 if(typeof location==="undefined"||location.protocol==="file:")throw Error("Jalankan server.py untuk membaca DOC, DOCX dan PDF/OCR.");
 let response;
 try{response=await fetch("/api/extract?format="+format,{method:"POST",body:file,headers:{"Content-Type":"application/octet-stream"}});}
 catch{throw Error("Server ekstraksi lokal tidak terhubung. Jalankan server.py.");}
 let result;try{result=await response.json();}catch{throw Error("Gunakan server.py DocFind, bukan Live Server biasa.");}
 if(!response.ok)throw Error(result.error||"Ekstraksi gagal.");
 return result;
}
async function uploadDocuments(files,onProgress=()=>{}){
 await ready;
 const added=[],skipped=[];
 for(let i=0;i<files.length;i++){
  const file=files[i],format=file.name.split(".").pop().toUpperCase(),name=file.name;
  onProgress(i+1,files.length,name);
  try{
   if(!file.name.includes(".")||!SUPPORTED_FORMATS.includes(format))throw Error("Format tidak didukung.");
   if(file.size>30*1024*1024)throw Error("Ukuran melebihi 30 MB.");
   if(!file.size)throw Error("File kosong.");
   const relativePath=file.webkitRelativePath||"";
   if(local.some(d=>d.name===name&&d.sizeBytes===file.size&&d.relativePath===relativePath&&d.lastModified===file.lastModified))throw Error("File sudah ada di koleksi lokal.");
   const result=await readFile(file,format);
   if(!result.text?.trim()||!preprocess(result.text).tokens.length)throw Error("Tidak ada teks yang dapat diindeks.");
   const raw={id:"local-"+((window.crypto?.randomUUID?.())||Date.now()+"-"+Math.random().toString(16).slice(2)),name,format,sizeBytes:file.size,relativePath,lastModified:file.lastModified,source:"local",text:result.text,reader:result.reader,warnings:result.warnings||[]};
   local.push(raw);added.push(summary(hydrate(raw)));
  }catch(e){skipped.push({name,reason:e.message||"Gagal membaca file."});}
 }
 if(added.length){rebuild();}
 const persisted=added.length?await save():!!db;
 return {added,skipped,persisted};
}
async function deleteDocument(id){await ready;
 if(!documents.some(d=>d.id===id))return false;
 if(local.some(d=>d.id===id))local=local.filter(d=>d.id!==id);else hidden.push(id);
 rebuild();return {persisted:await save()};
}
async function restoreDefaults(){await ready;hidden=[];rebuild();return {persisted:await save()};}
async function getStatus(){
 await ready;return {storage:storageMessage,local:local.length,hidden:hidden.length,stemmer:DocFindStemmer.stats};
}
async function getIndex(){await ready;if(!index)index=new DocFindGVSM.GVSM(documents);return index;}
async function searchDocuments(query){return (await getIndex()).search(preprocess(query));}
async function getSimilarity(query,id){return (await getIndex()).detail(preprocess(query),id);}
async function exportSparseIndex(){
 const idx=await getIndex(),rows=[];
 for(const [term,p] of idx.postings)for(const [i,tf] of p.items)rows.push([term,idx.docs[i].id,idx.docs[i].name,tf,p.norm,tf/p.norm]);
 return rows;
}
async function processDocument(id){await ready;return {documentId:id,status:documents.some(d=>d.id===id)?"processed":"not-found"};}
async function getCapabilities(){
 try{const r=await fetch("/api/status",{cache:"no-store"});return await r.json();}
 catch{return {server:false};}
}
window.DocFindAPI=Object.freeze({SUPPORTED_FORMATS,demoQueries,getDocuments,getDocument,getPreprocessing,getStemming,uploadDocuments,deleteDocument,restoreDefaults,getStatus,searchDocuments,getSimilarity,exportSparseIndex,processDocument,getCapabilities});
})();
