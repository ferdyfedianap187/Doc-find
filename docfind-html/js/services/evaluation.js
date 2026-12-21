/* Benchmark kecil dengan dokumen dan label relevansi eksplisit, bukan hasil acak. */
(()=>{
"use strict";
const cases=[
 {id:"E1",name:"Pendidikan digital",text:"Guru menggunakan teknologi digital untuk pembelajaran siswa."},
 {id:"E2",name:"Literasi sekolah",text:"Siswa membaca buku cerita di sekolah untuk belajar."},
 {id:"E3",name:"Penelitian pendidikan",text:"Penelitian pendidikan membahas pembelajaran dan kemampuan membaca siswa."},
 {id:"E4",name:"Pengelolaan lingkungan",text:"Warga menjaga lingkungan dan membersihkan sungai dari sampah."},
 {id:"E5",name:"Transportasi kota",text:"Kereta dan bus mengangkut warga ke kota."},
 {id:"E6",name:"Teknologi transportasi",text:"Teknologi digital membantu transportasi kereta di kota."}
];
const queries=[
 {query:"teknologi pembelajaran",relevant:["E1","E3"],reason:"Dokumen tentang teknologi pembelajaran atau penelitian pembelajaran; teknologi transportasi bukan topik."},
 {query:"membaca siswa",relevant:["E2","E3"],reason:"Literasi membaca siswa."},
 {query:"transportasi kota",relevant:["E5","E6"],reason:"Transportasi perkotaan."}
];
function metrics(ranked,relevant,k){
 const set=new Set(relevant),top=ranked.slice(0,k);let hits=0,sum=0,total=0;
 ranked.forEach((id,i)=>{if(set.has(id)){total++;sum+=total/(i+1);}});
 top.forEach(id=>{if(set.has(id))hits++;});
 const precision=top.length?hits/top.length:0,recall=set.size?hits/set.size:0;
 return {hits,k:top.length,precision,recall,f1:precision+recall?2*precision*recall/(precision+recall):0,ap:set.size?sum/set.size:0};
}
async function benchmark(k){
 const docs=cases.map(d=>({...d,format:"TXT",preprocessing:DocFindStemmer.preprocess(d.text)}));
 const index=new DocFindGVSM.GVSM(docs),results=[];
 for(const q of queries){
  const r=await index.search(DocFindStemmer.preprocess(q.query)),ranked=r.results.map(x=>x.documentId);
  results.push({...q,ranking:r.results,metrics:metrics(ranked,q.relevant,k)});
 }
 return {results,map:results.reduce((s,r)=>s+r.metrics.ap,0)/results.length};
}
window.DocFindEvaluation={cases,queries,metrics,benchmark};
})();
