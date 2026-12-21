import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInThisContext} from 'node:vm';
globalThis.window=globalThis;
for(const file of ['../js/data/dummyData.js','../js/data/corpusData.js','../js/services/stemmer.js','../js/services/gvsm.js','../js/services/api.js'])runInThisContext(readFileSync(new URL(file,import.meta.url),'utf8'),{filename:file});
const A=DocFindAPI,S=DocFindStemmer;
test('koleksi awal 456 dan status processed',async()=>{const docs=await A.getDocuments();assert.equal(docs.length,456);assert.ok(docs.every(d=>d.status==='processed'));assert.equal(docs.filter(d=>d.format==='PDF').length,152);});
test('case folding, tokenizing, filtering, frekuensi aktual',()=>{
 const p=S.preprocess('Guru menggunakan teknologi dan teknologi untuk pembelajaran.');
 assert.equal(p.tokens.length,7);assert.equal(p.filtered.length,5);assert.deepEqual(p.roots,['guru','guna','teknologi','teknologi','ajar']);assert.equal(p.frequency.find(x=>x.word==='teknologi').count,2);
});
test('regresi overstemming',()=>{for(const [word,root] of Object.entries({pendidikan:'didik',gibran:'gibran',jokowi:'jokowi',penelitian:'teliti',pembelajaran:'ajar',mengembangkan:'kembang',membaca:'baca'}))assert.equal(S.analyze(word).root,root);});
test('GVSM full vocabulary sesuai perhitungan independen 3 dokumen',async()=>{
 const roots=[['apel','apel','buku'],['apel','meja'],['buku','meja','meja']];
 const docs=roots.map((r,i)=>({id:'D'+i,name:'D'+i,preprocessing:S.preprocess(r.join(' '))}));
 const index=new DocFindGVSM.GVSM(docs),q=S.preprocess('apel buku');
 // Vektor indeks Kapel=[2,1,0]/sqrt5; Kbuku=[1,0,1]/sqrt2; Kmeja=[0,1,2]/sqrt5.
 const k1=[2/Math.sqrt(5),1/Math.sqrt(5),0],k2=[1/Math.sqrt(2),0,1/Math.sqrt(2)],k3=[0,1/Math.sqrt(5),2/Math.sqrt(5)];
 const qv=k1.map((x,i)=>x+k2[i]),dv=k1.map((x,i)=>2*x+k2[i]);
 const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
 const expected=dot(dv,qv)/Math.sqrt(dot(dv,dv)*dot(qv,qv));
 const result=await index.search(q);
 const detail=index.detail(q,'D0');
 assert.ok(Math.abs(result.results.find(r=>r.documentId==='D0').rawSimilarity-expected)<1e-12);
 assert.ok(Math.abs(detail.calculation.raw-expected)<1e-12);
 const d1=k1.map((x,i)=>x+k3[i]);const expected1=dot(d1,qv)/Math.sqrt(dot(d1,d1)*dot(qv,qv));
 assert.ok(Math.abs(result.results.find(r=>r.documentId==='D1').rawSimilarity-expected1)<1e-12);
});
test('ranking korpus, detail dan query satu term',async()=>{
 const r=await A.searchDocuments('pembelajaran dan penelitian');assert.equal(r.results.length,456);assert.ok(r.stats.vocabulary>r.stats.queryTerms);
 assert.ok(r.results.every((x,i)=>i===0||r.results[i-1].rawSimilarity>=x.rawSimilarity));
 const d=await A.getSimilarity(r.query,r.results[0].documentId);assert.equal(d.similarity,r.results[0].similarity);assert.equal(d.calculation.matrix.length,456);
 const one=await A.searchDocuments('teknologi');assert.ok(one.results[0].similarity<100);
 const empty=await A.searchDocuments('dan yang');assert.equal(empty.supported,false);
 const unknown=await A.searchDocuments('zzzzqwerty');assert.ok(unknown.results.every(x=>x.similarity===0));
});
test('upload TXT, format buruk dan hapus/pulihkan',async()=>{
 const file=new File(['guru membaca buku'],'contoh.txt',{type:'text/plain',lastModified:1});
 const r=await A.uploadDocuments([file,new File(['x'],'a.jpg')]);assert.equal(r.added.length,1);assert.equal(r.skipped.length,1);assert.equal((await A.getDocuments()).length,457);
 assert.equal((await A.uploadDocuments([file])).added.length,0);
 await A.deleteDocument(r.added[0].id);await A.deleteDocument('doc-001');assert.equal((await A.getDocuments()).length,455);
 await A.restoreDefaults();assert.equal((await A.getDocuments()).length,456);
});
test('navigasi tanpa Evaluasi dan toolbar Dokumen terpisah',()=>{
 const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
 const html=read('../index.html'), app=read('../js/app.js'), docs=read('../js/pages/documents.js'), css=read('../css/style.css');
 assert.doesNotMatch(html,/evaluation\.js|#\/evaluasi/);
 assert.doesNotMatch(app,/"\/evaluasi":/);
 assert.match(html,/data-route="\/dokumen"/);
 assert.match(html,/data-route="\/pencarian"/);
 assert.match(docs,/class="toolbar document-toolbar"/);
 assert.match(docs,/id="document-filter"/);
 assert.match(docs,/keyword\.oninput=format\.onchange=source\.onchange/);
 assert.match(css,/\.document-toolbar\s*\{[\s\S]*?display:\s*grid/);
 assert.match(css,/grid-template-columns:\s*minmax\(220px, 2fr\)/);
});
