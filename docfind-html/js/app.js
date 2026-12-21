/* Navigasi SPA menggunakan location.hash dan DOM, tanpa React Router. */
(() => {
  "use strict";
  const U=window.DocFindUI, P=window.DocFindPages;
  const root=U.$("#main-content"), sidebar=U.$("#sidebar"), overlay=U.$("#mobile-overlay"), menu=U.$("#open-menu");
  let navigationId=0;
  const routes={
    "/":["Dashboard","Ringkasan koleksi dan alur temu balik dokumen.",P.dashboard],
    "/dokumen":["Dokumen","Kelola daftar dokumen dan lihat contoh hasil preprocessing.",P.documents],
    "/pencarian":["Pencarian Dokumen","Temukan dokumen berdasarkan kata kunci dan kemiripan teks.",P.search],
    "/panduan":["Panduan","Pelajari cara menggunakan DocFind dan konsep dasarnya.",P.guide]
  };
  U.$$("[data-icon]").forEach(node=>{node.innerHTML=U.icon(node.dataset.icon);});
  function closeMenu(restoreFocus=false) {
    sidebar.classList.remove("open");overlay.hidden=true;menu.setAttribute("aria-expanded","false");
    if(restoreFocus)menu.focus();
  }
  function openMenu() {
    sidebar.classList.add("open");overlay.hidden=false;menu.setAttribute("aria-expanded","true");U.$("#close-menu").focus();
  }
  menu.addEventListener("click",openMenu);
  overlay.addEventListener("click",()=>closeMenu(true));
  U.$("#close-menu").addEventListener("click",()=>closeMenu(true));
  document.addEventListener("keydown",event=>{if(event.key==="Escape"&&sidebar.classList.contains("open"))closeMenu(true);});
  U.$$("[data-page-link]").forEach(link=>link.addEventListener("click",()=>closeMenu()));
  U.$(".skip-link").addEventListener("click",event=>{event.preventDefault();root.focus();});
  window.matchMedia("(min-width: 1024px)").addEventListener("change",()=>closeMenu());

  async function navigate() {
    const id=++navigationId;
    let path=location.hash.slice(1)||"/", param;
    let route=routes[path], navPath=path;
    if(/^\/dokumen\/[^/]+$/.test(path)){
      try { param=decodeURIComponent(path.split("/")[2]); }
      catch { param=""; }
      navPath="/dokumen";
      route=["Detail Dokumen","Informasi dokumen, preprocessing, stemming, dan frekuensi kata.",P.documentDetail];
    }
    if(!route){location.replace("#/");return;}
    closeMenu();
    for(const link of U.$$("[data-page-link]")){
      const active=link.dataset.route===navPath;
      link.classList.toggle("active",active);
      if(active)link.setAttribute("aria-current","page");else link.removeAttribute("aria-current");
    }
    const [title,desc,render]=route;
    U.$("#page-title").textContent=title;U.$("#page-description").textContent=desc;
    document.title=title+" · DocFind";
    root.innerHTML='<div class="panel loading" role="status">Memuat halaman...</div>';
    window.scrollTo(0,0);
    const ctx={root,isCurrent:()=>id===navigationId};
    try {await render(ctx,param);}
    catch(error){
      if(ctx.isCurrent()){
        root.innerHTML='<div class="panel error" role="alert">Halaman gagal dimuat. <button class="btn-link" id="retry-page">Coba lagi</button></div>';
        U.$("#retry-page").addEventListener("click",navigate);
      }
      console.error(error);
    }
  }
  window.addEventListener("hashchange",navigate);
  navigate();
})();
