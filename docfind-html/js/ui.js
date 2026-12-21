/* Helper DOM dan bagian tampilan yang digunakan bersama. */
(() => {
  "use strict";
  const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[ch]);
  const icon = name => window.DocFindIcons[name] || "";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const formatFileSize = bytes => {
    if (bytes === null || bytes === undefined) return "—";
    if (bytes < 1024) return bytes + " B";
    const units = ["KB","MB","GB"];
    let value = bytes / 1024, i = 0;
    while (value >= 1024 && i < units.length - 1) { value /= 1024; i++; }
    return value.toLocaleString("id-ID",{maximumFractionDigits:1}) + " " + units[i];
  };
  const fileIcon = format => {
    const [name,tone] = format === "PDF" ? ["FileText","red"] : ["DOC","DOCX"].includes(format) ? ["FileType","blue"] : ["File","slate"];
    return `<span class="icon-tile tone-${tone}" aria-hidden="true">${icon(name)}</span>`;
  };
  const statusBadge = status => {
    const ready = status === "processed";
    return `<span class="status ${ready ? "status-ready" : "status-pending"}">${icon(ready ? "CheckCircle2" : "Clock3")}${ready ? "Terproses" : "Belum diproses"}</span>`;
  };
  const note = text => `<div class="note">${icon("Info")}<div>${esc(text)}</div></div>`;
  const tokenList = tokens => `<div class="tokens">${tokens?.length ? tokens.map(word=>`<span class="chip token">${esc(word)}</span>`).join("") : '<span class="muted">Tidak ada token.</span>'}</div>`;
  const empty = (title, desc, ico="FolderOpen", action="") => `<div class="empty"><span class="empty-icon">${icon(ico)}</span><h3>${esc(title)}</h3><p>${esc(desc)}</p>${action}</div>`;
  const steps = items => `<ol class="steps">${items.map(([title,desc],i)=>`<li><div class="step-track"><span class="step-number">${i+1}</span>${i<items.length-1?'<span class="step-line"></span>':''}</div><div class="step-body"><h3>${esc(title)}</h3><p class="muted">${esc(desc)}</p></div></li>`).join("")}</ol>`;
  const toDoc = id => "#/dokumen/" + encodeURIComponent(id);
  const rowHeaders = labels => `<thead><tr>${labels.map(label=>`<th scope="col">${esc(label)}</th>`).join("")}</tr></thead>`;
  const docCell = (doc,navigable=true) => `<div class="document-cell">${fileIcon(doc.format)}<div>${navigable?`<a class="document-name" href="${toDoc(doc.id)}">${esc(doc.name)}</a>`:`<div class="document-name">${esc(doc.name)}</div>`}<div class="doc-meta">${doc.source === "demo" ? (navigable?"Dokumen contoh":esc(doc.format)+" · Contoh") : doc.source === "corpus" ? "Korpus berita" : "File lokal"}</div>${doc.relativePath?`<div class="doc-meta">${esc(doc.relativePath)}</div>`:""}</div></div>`;
  const scrollHint = '<p class="scroll-hint">Geser tabel ke samping untuk melihat semua kolom.</p>';
  const relevance = level => `<span class="status ${level === "Sangat Relevan" ? "relevance-high" : level === "Cukup Relevan" ? "relevance-medium" : "relevance-low"}">${esc(level)}</span>`;
  const score = value => {
    const n = Math.max(0,Math.min(100,Number(value)||0));
    const level = n >= 75 ? "high" : n >= 45 ? "medium" : "low";
    return `<div class="score"><div class="score-track" role="progressbar" aria-label="Skor kemiripan" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${n}"><div class="score-fill score-${level}" style="width:${n}%"></div></div><strong>${n.toFixed(2)}%</strong></div>`;
  };
  function csv(rows){
    // Lindungi spreadsheet dari formula injection.
    const cell=v=>{let s=String(v??"");if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
    return '\uFEFF'+rows.map(r=>r.map(cell).join(",")).join("\r\n");
  }
  function downloadCSV(name,rows){
    const u=URL.createObjectURL(new Blob([csv(rows)],{type:"text/csv;charset=utf-8"}));
    const a=document.createElement("a");a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);
  }
  window.DocFindUI = Object.freeze({csv,downloadCSV,esc,icon,$,$$,formatFileSize,fileIcon,statusBadge,note,tokenList,empty,steps,toDoc,rowHeaders,docCell,scrollHint,relevance,score});
  window.DocFindPages = {};
})();
