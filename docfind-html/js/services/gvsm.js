/* GVSM dengan semua term korpus.
 * K_t[d] = TF(d,t)/sqrt(sum_i TF(i,t)^2).
 * D_i = sum_t TF(i,t) K_t; Q = sum_t TF(q,t) K_t.
 * Semua term dokumen digunakan, bukan hanya term query.
 * Indeks posting jarang dan norma dokumen di-cache. Matriks N x N tidak disimpan.
 */
(() => {
"use strict";
const dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const norm=v=>Math.sqrt(dot(v,v));
const frequency=p=>new Map(p.frequency.map(x=>[x.word,x.count]));
const relevance=p=>p>=75?"Sangat Relevan":p>=45?"Cukup Relevan":p>0?"Kurang Relevan":"Tidak Relevan";
class GVSM {
 constructor(docs){
  this.docs=docs;
  this.maps=docs.map(d=>frequency(d.preprocessing));
  this.postings=new Map();this.norms=null;
  for(let i=0;i<docs.length;i++) for(const [term,count] of this.maps[i]){
   if(!this.postings.has(term))this.postings.set(term,{normSq:0,items:[]});
   const p=this.postings.get(term);p.normSq+=count*count;p.items.push([i,count]);
  }
  for(const p of this.postings.values())p.norm=Math.sqrt(p.normSq);
 }
 vector(counts){
  const v=new Float64Array(this.docs.length);
  for(const [term,tf] of counts){const p=this.postings.get(term);if(!p)continue;
   for(const [i,count] of p.items)v[i]+=tf*count/p.norm;
  }return v;
 }
 async prepare(){
  if(this.norms)return;
  if(!this.preparing)this.preparing=(async()=>{
   const result=new Float64Array(this.docs.length);
   for(let i=0;i<this.docs.length;i++){
    result[i]=norm(this.vector(this.maps[i]));
    if(i%40===39)await new Promise(r=>setTimeout(r,0));
   }
   this.norms=result;
  })();
  await this.preparing;
 }
 async search(prep){
  if(!prep.roots.length||!this.docs.length)return {supported:false,results:[],query:prep.original,preprocessing:prep,stats:{documents:this.docs.length,vocabulary:this.postings.size}};
  await this.prepare();
  const qCounts=frequency(prep),qVec=this.vector(qCounts),qNorm=norm(qVec);
  // dot(D_i,Q) dapat dihitung dari posting term tanpa merekonstruksi semua D_i.
  const correlation=new Map();
  for(const [term,p] of this.postings){
   let sum=0;
   for(const [i,count] of p.items)sum+=count/p.norm*qVec[i];
   correlation.set(term,sum);
  }
  const results=this.docs.map((doc,i)=>{
   const tf=this.maps[i];let numerator=0;
   for(const [t,n] of tf)numerator+=n*correlation.get(t);
   const raw=qNorm&&this.norms[i]?Math.max(0,Math.min(1,numerator/(qNorm*this.norms[i]))):0;
   const similarity=Number((raw*100).toFixed(6));
   const matchedWords=[...qCounts.keys()].filter(t=>tf.has(t));
   const {preprocessing,...summary}=doc;
   return {documentId:doc.id,document:summary,matchedWords,similarity,rawSimilarity:raw,relevance:relevance(similarity)};
  }).sort((a,b)=>b.rawSimilarity-a.rawSimilarity||b.matchedWords.length-a.matchedWords.length||a.documentId.localeCompare(b.documentId));
  results.forEach((r,i)=>r.rank=i+1);
  return {supported:true,query:prep.original,preprocessing:prep,results,stats:{documents:this.docs.length,vocabulary:this.postings.size,queryTerms:qCounts.size,oov:[...qCounts.keys()].filter(t=>!this.postings.has(t)),queryNorm:qNorm}};
 }
 detail(prep,id){
  const i=this.docs.findIndex(d=>d.id===id);if(i<0)return null;
  const qtf=frequency(prep),dtf=this.maps[i];
  const q=this.vector(qtf),d=this.vector(dtf);
  const a=norm(q),b=norm(d),product=dot(q,d),raw=a&&b?Math.min(1,Math.max(0,product/(a*b))):0;
  const terms=[...new Set([...qtf.keys(),...dtf.keys()])].sort().map(term=>({term,queryTF:qtf.get(term)||0,docTF:dtf.get(term)||0,df:this.postings.get(term)?.items.length||0,norm:this.postings.get(term)?.norm||0}));
  const matrixTerms=[...qtf.keys()];
  const matrix=this.docs.map((doc,j)=>({id:doc.id,name:doc.name,tf:matrixTerms.map(t=>this.maps[j].get(t)||0),k:matrixTerms.map(t=>{const p=this.postings.get(t);return p?(this.maps[j].get(t)||0)/p.norm:0}),q:q[j],d:d[j],product:q[j]*d[j]}));
  return {document:this.docs[i],query:prep.original,queryPreprocessing:prep,matchedWords:[...qtf.keys()].filter(t=>dtf.has(t)),similarity:Number((raw*100).toFixed(6)),relevance:relevance(Number((raw*100).toFixed(6))),calculation:{terms,matrixTerms,matrix,normQ:a,normD:b,dot:product,raw,vocabulary:this.postings.size}};
 }
}
window.DocFindGVSM=Object.freeze({GVSM,relevance});
})();
