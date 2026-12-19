/* Mensagem "Carregando… aguarde" que aparece na hora, antes de baixar o motor 3D */
(function(){
  var en = /[?&]lang=en/.test(location.search); try{ if(!en) en = localStorage.getItem("apoc_lang")==="en"; }catch(e){}
  var st = document.createElement("style");
  st.textContent = "html,body{margin:0;background:#0f1530}.carregando{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:#0f1530;color:#f3d488;font:16px system-ui,-apple-system,Segoe UI,Roboto,sans-serif;transition:opacity .5s}.carregando .roda{width:44px;height:44px;border-radius:50%;border:4px solid rgba(243,212,136,.25);border-top-color:#f3d488;animation:gira 1s linear infinite}@keyframes gira{to{transform:rotate(360deg)}}";
  document.head.appendChild(st);
  document.write('<div class="carregando" id="carregando"><div class="roda"></div><div>' + (en ? "Loading… please wait" : "Carregando… aguarde") + '</div></div>');
})();
