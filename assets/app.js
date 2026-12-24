(function(){
  const VERSAO_APP = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\d+)/)) || [])[1] || "";
  const C = window.CURSO, CFG = window.CONFIG;
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
  const app = $("#app");
  const ESTADO_KEY = "apoc_estado";
  const EM_INGLES = window.LANG==="en", OFS = EM_INGLES ? 100 : 0;

  function esc(s){ return String(s??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function hoje(){ return new Date().toLocaleDateString(window.LANG==="en"?"en-US":"pt-BR"); }
  function toast(msg, ms=2600){
    const t = document.createElement("div"); t.className="toast"; t.textContent=msg;
    document.body.appendChild(t); setTimeout(()=>t.remove(), ms);
  }
  function dispositivo(){ return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "celular" : "computador"; }

  // ---------------- Estado ----------------
  let E = carregar();
  // Cada idioma tem as suas próprias respostas: em inglês o progresso fica em "progressoEN" no aparelho
  // e, na planilha, nas lições 101 a 121 (lição + 100). Assim o português não aparece no estudo em inglês.
  function carregar(){
    let raw; try{ raw = JSON.parse(localStorage.getItem(ESTADO_KEY)); }catch(e){}
    raw = raw || {aluno:null, progresso:{}, pendentes:[]};
    if(!EM_INGLES) return raw;
    const e = Object.assign({}, raw);
    e._ptProg = raw.progresso || {}; e._ptPend = raw.pendentes || [];
    e.progresso = raw.progressoEN || {}; e.pendentes = raw.pendentesEN || [];
    delete e.progressoEN; delete e.pendentesEN;
    return e;
  }
  function gravar(){
    try{
      let out = E;
      if(EM_INGLES){
        out = Object.assign({}, E, {progresso: E._ptProg || {}, pendentes: E._ptPend || [], progressoEN: E.progresso, pendentesEN: E.pendentes});
        delete out._ptProg; delete out._ptPend;
      }
      localStorage.setItem(ESTADO_KEY, JSON.stringify(out));
    }catch(e){}
  }
  // da planilha (todas as lições do aluno) só o que é deste idioma, já com o número normal da lição
  function progDoIdioma(remoto){
    const o = {};
    Object.entries(remoto||{}).forEach(([k,v])=>{ const n = Number(k); if(EM_INGLES ? (n>100) : (n<=100)) o[n-OFS] = v; });
    return o;
  }

  // Lacunas que eram duas e viraram uma só (a resposta é uma expressão só, ex.: "anjo de luz").
  // [lição, pergunta, posição da primeira das duas lacunas antigas]
  const LACUNAS_UNIDAS = [[4,8,0],[6,8,1],[14,3,2],[16,1,2],[16,4,1]];
  // respostas em português para essas perguntas (valem mesmo que a planilha ainda tenha as antigas)
  // palavras da Bíblia Livre (a versão da janela do app) aceitas além das da ARA, por lacuna [código, posição, alternativa]
  const GAB_PT_ALT = [
    ["L01-P03",3,"Espírito"],["L04-P08",1,"trabalhadores"],["L05-P10",1,"velhas"],["L09-P08",3,"ficar a salvo"],
    ["L11-P09",3,"preparou"],["L12-P01",2,"castiçais"],["L12-P03",4,"viram"],["L12-P04",0,"evangelizar"],
    ["L14-P03",3,"filho macho"],["L15-P04",1,"obra"],["L16-P01",2,"templo"],["L16-P04",0,"blasfêmia"],
    ["L16-P09",2,"ira"],["L18-P08",2,"cima"],["L18-P08",3,"embaixo"],["L20-P03",1,"testa"],
    ["L20-P03",4,"prostituições"],["L20-P03",0,"prostituta"],["L20-P04",7,"tem o reinado / reina"]
  ];
  const GAB_PT_AJUSTE = {
    "L04-P08":"anjo de luz; ministros; justiça; fim; obras",
    "L06-P08":"aparecimento; Satanás; prodígios",
    "L14-P03":"luz; devorar; nascesse / ela nascesse; filho varão; Deus",
    "L16-P01":"opõe; Deus; santuário; próprio",
    "L16-P04":"blasfêmias; difamar; tabernáculo / santuário"
  };
  (function migrarLacunas(){
    if(!E || E.migLacunas1) return;
    try{
      LACUNAS_UNIDAS.forEach(([n,qn,pos])=>{
        const P = E.progresso && E.progresso[n]; if(!P || !P.respostas) return;
        const q = (C.licoes[n]||{}).perguntas && C.licoes[n].perguntas.find(x=>x.n===qn); if(!q) return;
        q.partes.forEach((pt,i)=>{
          if(pt.tipo!=="lacunas") return;
          const k = `${qn}_${i}`, v = P.respostas[k];
          const novas = (pt.texto.match(/___/g)||[]).length;
          if(Array.isArray(v) && v.length===novas+1){
            const junta = [v[pos], v[pos+1]].map(x=>String(x||"").trim()).filter(Boolean).join(" ");
            v.splice(pos, 2, junta);
          }
        });
      });
    }catch(_){}
    E.migLacunas1 = true; gravar();
  })();
  function prog(n){ if(!E.progresso[n]) E.progresso[n] = {respostas:{}, concluida:false}; return E.progresso[n]; }
  // migra respostas do formato antigo ("1") para o novo ("1_0")
  Object.values(E.progresso||{}).forEach(p=>{ const r=p.respostas||{}; Object.keys(r).forEach(k=>{ if(!k.includes("_")){ r[k+"_0"]=r[k]; delete r[k]; } }); });

  const params = new URLSearchParams(location.search);
  if(params.get("turma")) { E.turma = params.get("turma"); gravar(); }

  let timerSalvar = null;
  function salvarDepois(n, ref){
    // se a tela tem um objeto diferente do que está no estado, junta as respostas dela no estado (nada se perde)
    if(ref){
      const cur = E.progresso[n];
      if(!cur) E.progresso[n] = ref;
      else if(cur !== ref){
        cur.respostas = Object.assign(cur.respostas||{}, ref.respostas||{});
        Object.keys(ref).forEach(k=>{ if(k!=="respostas" && ref[k]!=null) cur[k] = (k==="concluida") ? (cur.concluida || ref.concluida) : ref[k]; });
      }
    }
    if(E.progresso[n]) E.progresso[n].atualizado = Date.now();
    gravar();
    if(!E.pendentes.includes(n)) E.pendentes.push(n);
    clearTimeout(timerSalvar);
    timerSalvar = setTimeout(enviarPendentes, 1200);
    const s = $("#status-salvo"); if(s) s.textContent = "Salvando…";
  }
  async function enviarPendentes(){
    if(!E.aluno) return;
    const lista = E.pendentes.slice();
    for(const n of lista){
      const r = await API.chamar("salvar", {id:E.aluno.id, licao:n+OFS, dados:E.progresso[n]});
      if(r && r.ok) E.pendentes = E.pendentes.filter(x=>x!==n);
      else if(r && r.erro==="Aluno não encontrado"){   // cadastro excluído pelo responsável (LGPD)
        E = {aluno:null, progresso:{}, pendentes:[]}; gravar();
        toast("Seu cadastro foi removido deste estudo. Para participar de novo, faça um novo cadastro.", 6000);
        location.hash = "#/"; rota(); return;
      }
    }
    gravar();
    const s = $("#status-salvo"); if(s) s.textContent = E.pendentes.length ? T("Salvo neste aparelho") : T("✓ Respostas salvas");
  }
  // ---------------- Gabarito (respostas sugeridas, liberadas por lição) ----------------
  let carregandoGab = null;
  async function carregarGabarito(forcar){
    if(!forcar && E.gab && E.gab.lang===window.LANG && Date.now() - (E.gab.quando||0) < 120000) return E.gab;
    if(carregandoGab) return carregandoGab;
    carregandoGab = API.chamar("gabarito", {}).then(r=>{
      if(r && r.ok){
        const itens = r.itens||{};
        // em inglês, as palavras das lacunas vêm do texto da KJV
        if(window.LANG!=="en"){
          Object.keys(GAB_PT_AJUSTE).forEach(c=>{ if(itens[c]) itens[c] = Object.assign({}, itens[c], {resposta: GAB_PT_AJUSTE[c]}); });
          GAB_PT_ALT.forEach(([c,pos,alt])=>{
            if(!itens[c]) return;
            const v = String(itens[c].resposta||"").split(";").map(x=>x.trim());
            if(pos < v.length && !v[pos].toLowerCase().includes(alt.toLowerCase())){ v[pos] += " / " + alt; itens[c] = Object.assign({}, itens[c], {resposta: v.join("; ")}); }
          });
        }
        if(window.LANG==="en" && window.GABARITO_EN) Object.keys(itens).forEach(c=>{ if(window.GABARITO_EN[c]) itens[c] = Object.assign({}, itens[c], {resposta: window.GABARITO_EN[c]}); });
        E.gab = {liberadas:r.liberadas||[], itens, quando:Date.now(), lang:window.LANG}; gravar();
      }
      carregandoGab = null; return E.gab;
    }).catch(()=>{ carregandoGab = null; return E.gab; });
    return carregandoGab;
  }
  const gabLiberado = n => !!(E.gab && (E.gab.liberadas||[]).includes(Number(n)));

  function evento(ev, licao){ if(E.aluno) API.chamar("evento", {id:E.aluno.id, evento:ev, licao:licao||"", dispositivo:dispositivo()}); }

  // ---------------- Topo / rodapé ----------------
  function topo(){
    $("#topo-usuario").textContent = E.aluno ? E.aluno.nome.split(" ")[0] : "";
    $("#btn-sair").classList.toggle("oculto", !E.aluno);
  }
  // versão e data saem do número da publicação (?v=AAAAMMDDhhmm), então ficam sempre atualizadas
  const ASSINATURA = () => {
    if(!CFG.DESENVOLVEDOR) return "";
    const en = window.LANG==="en", m = String(VERSAO_APP).match(/^(\d{4})(\d{2})(\d{2})(\d{2})?(\d{2})?/);
    let data = CFG.DATA_VERSAO || "";
    if(m){
      const d = new Date(+m[1], +m[2]-1, +m[3]);
      data = (en ? "updated " : "atualizada em ") + d.toLocaleDateString(en ? "en-US" : "pt-BR", {day:"numeric", month:"long", year:"numeric"})
        + (m[4] ? (en ? ` at ${m[4]}:${m[5]}` : ` às ${m[4]}h${m[5]}`) : "");
    }
    const ver = esc(CFG.VERSAO_SITE || "1.0") + (VERSAO_APP ? `.${VERSAO_APP.slice(2,8)}${VERSAO_APP.length>=12 ? "."+VERSAO_APP.slice(8,12) : ""}` : "");
    return `<p class="assinatura-site" translate="no">${en ? "Developed by" : "Desenvolvimento:"} ${esc(CFG.DESENVOLVEDOR)} · ${en ? "Version" : "Versão"} ${ver}${data ? ` · ${esc(data)}` : ""}</p>`;
  };
  const CREDITO = () => `<p class="credito">${esc(C.credito)} <a href="${C.creditoUrl}" target="_blank" rel="noopener">${C.creditoUrl.replace("https://","")}</a>.<br>Diagramas dos Recursos adicionais: © Casa Publicadora Brasileira.<br>Textos bíblicos da janela de consulta: Bíblia Livre (Creative Commons BY 3.0 BR).${window.LANG==="en" ? `<br><span class="nota-ia"><b>Translation note:</b> This English edition was translated from the original Portuguese with the help of artificial intelligence. The translation is faithful to the original text: nothing was added, removed, changed, or improved.</span>` : ""}</p>` + ASSINATURA();

  // ---------------- Rotas ----------------
  function rota(){
    Leitor.parar();
    const h = location.hash.replace(/^#\/?/,"");
    const [pag, arg] = h.split("/");
    topo();
    window.scrollTo(0,0);
    if(pag==="cadastro") return telaCadastro();
    if(pag==="entrar") return telaEntrar();
    if(pag==="recuperar") return telaRecuperar();
    if(!E.aluno) return telaInicio();
    if(pag==="apresentacao") return telaApresentacao();
    if(pag==="recursos") return telaRecursos();
    if(pag==="licao" && C.licoes[arg]) return telaLicao(Number(arg));
    return telaPainel();
  }
  window.addEventListener("hashchange", rota);

  // ---------------- Início ----------------
  const RAIOS = `<svg class="raios" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return `<line x1="200" y1="60" x2="${200+400*Math.cos(a)}" y2="${60+400*Math.sin(a)}" stroke="#fff" stroke-width="${i%2?1:3}"/>`}).join("")}</svg>`;

  function telaInicio(){
    app.innerHTML = `
      <section class="capa capa-nova">
        <div class="capa-conteudo">
          <div class="sub">Estudo bíblico online · 21 lições</div>
          <h1><span class="capa-t1">Apocalipse</span><span class="capa-t2">Revelações de Esperança</span></h1>
          <div class="capa-orn" aria-hidden="true"><i></i><b>✦</b><i></i></div>
          <p>Descubra, no último livro da Bíblia, a esperança de que você precisa para viver. Estude no seu ritmo, ouça as lições e baixe suas respostas em PDF.</p>
          <div class="capa-botoes">
            <a class="btn btn-dourado btn-grande" href="#/cadastro">Começar agora</a>
            <a class="btn btn-vidro btn-grande" href="#/entrar">Já tenho cadastro</a>
          </div>
          <button type="button" class="link-idioma" data-trocar-idioma>${window.LANG==="en" ? "🇧🇷 Estudo em português" : "🇺🇸 Study in English"}</button>
        </div>
      </section>
      ${blocoInstalar()}
      <section class="como-funciona">
        <h2>Como funciona</h2>
        <div class="cf-grade">
          <div class="cf-item"><span class="cf-ic">📖</span><b>Leia</b><p>Cada lição com as passagens bíblicas a um toque.</p></div>
          <div class="cf-item"><span class="cf-ic">🎧</span><b>Ouça</b><p>A lição inteira ou cada parte em áudio, com pausa e velocidade.</p></div>
          <div class="cf-item"><span class="cf-ic">✍️</span><b>Responda</b><p>Suas respostas ficam salvas automaticamente.</p></div>
          <div class="cf-item"><span class="cf-ic">📄</span><b>Baixe</b><p>A lição preenchida em PDF quando quiser.</p></div>
          <div class="cf-item"><span class="cf-ic cf-aa">A<small>A</small></span><b>Letra maior</b><p>Aumente ou diminua o tamanho da letra no botão do topo.</p></div>
          <div class="cf-item"><span class="cf-ic">🌙</span><b>Tema escuro</b><p>Mais conforto para ler à noite.</p></div>
        </div>
        ${dicasHTML()}
      </section>
      <div class="container">${CREDITO()}</div>`;
  }


  // ---------------- Dicas de uso (tutorial) ----------------
  function dicasHTML(){
    return `<details class="dicas" open>
      <summary>Como usar o estudo — passo a passo</summary>
      <ol class="dicas-lista">
        <li><b>🎧 Ouvir:</b> no topo de cada lição, <b>“▶ Ouvir lição inteira”</b> lê tudo em sequência. Em cada parte há um botão próprio: <b>🔊 Ouvir introdução</b>, <b>🔊 Ouvir pergunta</b> (pergunta e alternativas) e <b>🔊 Ouvir comentário</b>.</li>
        <li><b>⏸ Pausar:</b> enquanto o áudio toca, aparece o botão dourado <b>⏸ Pausar</b>. Toque para parar e ler a Bíblia ou responder com calma; depois toque em <b>▶ Continuar</b> e o áudio segue de onde parou. <b>⏹ Parar</b> encerra a leitura.</li>
        <li><b>⏩ Velocidade:</b> ao lado de cada botão de ouvir há a caixa de velocidade (0,75× a 1,5×). Escolha mais devagar ou mais rápido; a escolha fica guardada.</li>
        <li><b>🔠 Tamanho da letra:</b> toque no botão <span class="dica-aa">A<small>A</small></span> no topo da tela e use <b>A−</b> e <b>A+</b>. Vale para todas as telas e fica guardado no seu aparelho. “Voltar ao normal” desfaz.</li>
        <li><b>🗣 Voz da leitura:</b> no mesmo botão, escolha a voz do aparelho que lê o texto e toque em “Testar voz”. No iPhone, vozes melhores (Premium/Aprimorada) podem ser baixadas em Ajustes › Acessibilidade › Conteúdo Falado › Vozes.</li>
        <li><b>🌙 Tema escuro:</b> toque na lua no topo para ler com fundo escuro; toque no sol para voltar ao claro.</li>
        <li><b>📖 Bíblia:</b> toque em uma referência (ex.: <i>Apocalipse 1:3</i>) para ler o texto numa janela, sem sair do estudo. Lá também dá para comparar com outras versões.</li>
        <li><b>✍️ Responder:</b> as respostas são salvas sozinhas. Depois de responder, aparece o comentário da pergunta.</li>
        <li><b>📄 PDF:</b> o botão <b>PDF</b> baixa a lição com as suas respostas.</li>
        <li><b>📲 Instalar:</b> use os botões <b>Instalar no iPhone</b> ou <b>Instalar no Android</b> para ter o estudo como aplicativo, com ícone na tela inicial.</li>
        <li><b>🔑 Voltar a entrar:</b> em outro aparelho, use “Já tenho cadastro” com e-mail e telefone. Se não lembrar o telefone, toque em “Não consigo entrar” e receba um código no e-mail.</li>
      </ol>
    </details>`;
  }

  // ---------------- Instalar no celular (PWA) ----------------
  const IC_IPHONE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="1.8" width="12" height="20.4" rx="3" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="10" y="3.6" width="4" height="1.3" rx=".65" fill="currentColor"/><circle cx="12" cy="19.2" r="1" fill="currentColor"/></svg>`;
  const IC_ANDROID = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5.5" y="1.8" width="13" height="20.4" rx="2.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M5.5 5.2h13M5.5 18.6h13" stroke="currentColor" stroke-width="1.4"/><path d="M10.5 20.4h3" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/><path d="M12 8.2v6.2m-2.6-2.4L12 14.6l2.6-2.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  let pedidoInstalar = null;
  window.addEventListener("beforeinstallprompt", e=>{ e.preventDefault(); pedidoInstalar = e; });
  window.addEventListener("appinstalled", ()=>{ pedidoInstalar=null; document.querySelectorAll(".instalar").forEach(x=>x.remove()); toast("App instalado! Procure o ícone “Apocalipse” na tela do celular."); });
  function jaInstalado(){ return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; }
  function blocoInstalar(compacto){
    if(jaInstalado()) return "";
    return `<section class="instalar ${compacto?"instalar-compacto":""}">
      <div class="inst-txt"><img src="assets/icones/icone-192.png" alt="" class="inst-icone"><div><b>Instale o estudo no seu celular</b><span>Abre como um aplicativo, com ícone na tela inicial e funciona até sem internet.</span></div></div>
      <div class="inst-botoes">
        <button class="btn-loja" data-inst="ios">${IC_IPHONE}<span><small>Instalar no</small>iPhone</span></button>
        <button class="btn-loja" data-inst="android">${IC_ANDROID}<span><small>Instalar no</small>Android</span></button>
      </div>
    </section>`;
  }
  document.addEventListener("click", async e=>{
    const b = e.target.closest("[data-inst]"); if(!b) return;
    const ua = navigator.userAgent;
    const ehIOS = /iPhone|iPad|iPod/.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
    if(b.dataset.inst==="android"){
      if(pedidoInstalar){ pedidoInstalar.prompt(); try{ await pedidoInstalar.userChoice; }catch(_){} pedidoInstalar=null; return; }
      modal(`<h3>Instalar no Android</h3>
        ${ehIOS?`<p class="dica">Você está num iPhone/iPad: use o botão “iPhone / iPad”.</p>`:""}
        <ol class="passos-inst">
          <li>Abra este site no <b>Google Chrome</b>.</li>
          <li>Toque nos <b>três pontinhos ⋮</b>, no canto de cima.</li>
          <li>Escolha <b>“Instalar app”</b> ou <b>“Adicionar à tela inicial”</b>.</li>
          <li>Confirme em <b>“Instalar”</b>. Pronto: o ícone <b>Apocalipse</b> aparece na tela do celular.</li>
        </ol>
        <p class="dica">No Samsung Internet: menu ☰ → “Adicionar página a” → “Tela inicial”.</p>`);
    } else {
      modal(`<h3>Instalar no iPhone / iPad</h3>
        ${!ehIOS?`<p class="dica">Faça isto no próprio iPhone ou iPad, abrindo este site lá.</p>`:""}
        <ol class="passos-inst">
          <li>Abra este site no <b>Safari</b>.</li>
          <li>Toque no botão <b>Compartilhar</b> <span class="ic-compart" aria-label="ícone compartilhar"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 3v12M8 7l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M7 10H5.5v10.5h13V10H17" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span> (na barra de baixo ou de cima).</li>
          <li>Role a lista e toque em <b>“Adicionar à Tela de Início”</b>.</li>
          <li>Toque em <b>“Adicionar”</b>. Pronto: o ícone <b>Apocalipse</b> aparece na tela do celular.</li>
        </ol>`);
    }
  });
  if("serviceWorker" in navigator && location.protocol!=="file:"){
    window.addEventListener("load", ()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
  }

  // ---------------- Recuperar acesso (código por e-mail) ----------------
  let emailRecuperar = "";
  document.addEventListener("click", e=>{ const a = e.target.closest(".ir-recuperar"); if(a) emailRecuperar = a.dataset.email || ""; });
  function telaRecuperar(){
    app.innerHTML = `<div class="container"><div class="cartao">
      <h2>Não consigo entrar</h2>
      <p class="dica">Vamos mandar um <b>código de 6 números</b> para o e-mail do seu cadastro. Com ele você entra sem precisar do telefone.</p>
      <form id="f1">
        <div class="campo"><label>E-mail do cadastro</label><input name="email" type="email" required autocomplete="email" value="${esc(emailRecuperar)}"></div>
        <div class="erro" id="erro1"></div>
        <button class="btn btn-pri" style="width:100%">Enviar código para o e-mail</button>
      </form>
      <form id="f2" class="oculto">
        <p class="ok-msg" id="msg2"></p>
        <div class="campo"><label>Código recebido</label><input name="codigo" class="campo-codigo" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="••••••" required></div>
        <div class="erro" id="erro2"></div>
        <button class="btn btn-dourado" style="width:100%">Entrar</button>
        <p style="text-align:center;margin-top:12px"><a href="#" id="reenviar">Não chegou? Enviar de novo</a></p>
      </form>
      <p class="dica" style="margin-top:16px">Não tem mais acesso a esse e-mail? Escreva para ${emailContato()}.</p>
      <p style="text-align:center;margin-top:12px"><a href="#/entrar">← Voltar para Entrar</a></p>
    </div>${CREDITO()}</div>`;
    const f1=$("#f1"), f2=$("#f2");
    const pedir = async ()=>{
      const b=f1.querySelector("button"); b.disabled=true; b.textContent="Enviando…"; $("#erro1").textContent="";
      const r = await API.chamar("recuperarPedir", {email:f1.email.value});
      b.disabled=false; b.textContent="Enviar código para o e-mail";
      if(!r.ok){ $("#erro1").textContent = /inválida/i.test(r.erro||"") ? "A recuperação por e-mail ainda está sendo ativada. Tente mais tarde ou fale com o responsável." : r.erro; return false; }
      emailRecuperar = f1.email.value;
      $("#msg2").innerHTML = `${esc(r.msg)}<br><b>${esc(f1.email.value)}</b>${r.demoCodigo?`<br><small>(modo demonstração: o código é ${r.demoCodigo})</small>`:""}`;
      f2.classList.remove("oculto"); f1.querySelector("button").textContent="Enviar outro código";
      f2.codigo.value=""; f2.codigo.focus(); return true;
    };
    f1.onsubmit = e=>{ e.preventDefault(); pedir(); };
    $("#reenviar").onclick = e=>{ e.preventDefault(); pedir(); };
    f2.codigo.addEventListener("input", ()=>{ f2.codigo.value = f2.codigo.value.replace(/\D/g,"").slice(0,6); });
    f2.onsubmit = async e=>{
      e.preventDefault();
      const b=f2.querySelector("button"); b.disabled=true; b.textContent="Conferindo…";
      const r = await API.chamar("recuperarConfirmar", {email:f1.email.value, codigo:f2.codigo.value});
      b.disabled=false; b.textContent="Entrar";
      if(!r.ok){ $("#erro2").textContent = r.erro; return; }
      entrarCom(r); toast(`Bem-vindo de volta! Seu telefone cadastrado é ${r.aluno.telefone || "—"}.`, 5000);
    };
  }

  // ---------------- Termo LGPD ----------------
  function termoHTML(){
    return `<div class="termo">
      <h3>Termo de Consentimento para Tratamento de Dados Pessoais</h3>
      <p class="dica">Lei nº 13.709/2018 — Lei Geral de Proteção de Dados (LGPD) · versão ${esc(CFG.VERSAO_TERMO)}</p>
      <h4>1. Quem guarda os seus dados</h4>
      <p>Os dados são guardados pelo responsável por este site de estudo bíblico${CFG.RESPONSAVEL_NOME?` (${esc(CFG.RESPONSAVEL_NOME)})`:""}, que pode ser contatado pelo e-mail ${emailContato()}.</p>
      <h4>2. Quais dados coletamos</h4>
      <p>Nome, e-mail, telefone/WhatsApp (com o país), cidade, estado ou país, igreja ou instrutor (opcional), as respostas que você registrar nas lições, seu progresso no curso e registros de acesso (data, lição acessada e tipo de aparelho).</p>
      <h4>3. Para que usamos</h4>
      <p>(a) permitir que você faça o curso e recupere suas respostas em qualquer aparelho; (b) acompanhar seu progresso e oferecer apoio de um instrutor, se você desejar; (c) enviar avisos sobre o curso e convites para atividades relacionadas; (d) gerar relatórios estatísticos internos sobre o uso do curso.</p>
      <h4>4. Base legal</h4>
      <p>Seu consentimento (art. 7º, I, da LGPD), que você pode retirar a qualquer momento. Por se tratar de um estudo de conteúdo religioso, suas respostas também são tratadas com base no seu consentimento específico e destacado (art. 11, I).</p>
      <h4>5. Compartilhamento</h4>
      <p>Seus dados não são vendidos nem cedidos a terceiros. Podem ser acessados apenas pela equipe responsável pelo curso e pelo instrutor da sua igreja/turma. Os dados ficam armazenados em serviços do Google (Google Planilhas), que adotam medidas de segurança próprias.</p>
      <h4>6. Por quanto tempo</h4>
      <p>Enquanto você participar do curso ou até que solicite a exclusão.</p>
      <h4>7. Seus direitos</h4>
      <p>Você pode, a qualquer momento, pedir acesso, correção, exclusão dos seus dados ou revogar este consentimento pelo e-mail ${emailContato()}.</p>
      <h4>8. Declaração</h4>
      <p>Ao marcar a caixa de aceite, declaro que li e concordo com este termo e autorizo este site a guardar e utilizar meus dados pessoais para as finalidades descritas acima.</p>
    </div>`;
  }
  function emailContato(){
    const assunto = CFG.CONTATO_ASSUNTO || "Estudo do Apocalipse";
    return `<a href="mailto:${esc(CFG.CONTATO_EMAIL)}?subject=${encodeURIComponent(assunto)}">${esc(CFG.CONTATO_EMAIL)}</a> (no assunto, escreva: <b>${esc(assunto)}</b>)`;
  }
  // Trava a rolagem da página de trás enquanto houver janela aberta (passagem bíblica, diagrama, etc.)
  (function travaFundo(){
    let y = 0, travado = false;
    const aberto = ()=> !!document.querySelector(".modal-fundo, .visor");
    const ajustar = ()=>{
      const a = aberto();
      if(a && !travado){
        y = window.scrollY || 0; travado = true;
        document.body.style.top = `-${y}px`;
        document.documentElement.classList.add("travado");
      } else if(!a && travado){
        travado = false;
        document.documentElement.classList.remove("travado");
        document.body.style.top = "";
        window.scrollTo(0, y);
      }
    };
    new MutationObserver(ajustar).observe(document.body, {childList:true});
  })();

  function modal(html){
    const f = document.createElement("div"); f.className="modal-fundo";
    f.innerHTML = `<div class="modal" role="dialog"><button class="fecha" aria-label="Fechar">✕</button>${html}</div>`;
    f.addEventListener("click", e=>{ if(e.target===f || e.target.classList.contains("fecha")) f.remove(); });
    document.body.appendChild(f);
    return f;
  }

  // ---------------- Telefone com país ----------------
  // [código ISO, nome, DDI, mínimo e máximo de dígitos do número nacional]
  const PAISES = [
    ["BR","Brasil","55",10,11],["PT","Portugal","351",9,9],["US","Estados Unidos","1",10,10],["CA","Canadá","1",10,10],
    ["AR","Argentina","54",10,11],["BO","Bolívia","591",8,8],["CL","Chile","56",9,9],["CO","Colômbia","57",10,10],
    ["EC","Equador","593",9,9],["GY","Guiana","592",7,7],["GF","Guiana Francesa","594",9,9],["MX","México","52",10,10],
    ["PY","Paraguai","595",9,9],["PE","Peru","51",9,9],["SR","Suriname","597",7,7],["UY","Uruguai","598",8,8],
    ["VE","Venezuela","58",10,10],["AO","Angola","244",9,9],["CV","Cabo Verde","238",7,7],["GW","Guiné-Bissau","245",7,9],
    ["MZ","Moçambique","258",9,9],["ST","São Tomé e Príncipe","239",7,7],["TL","Timor-Leste","670",7,8],
    ["DE","Alemanha","49",10,11],["BE","Bélgica","32",8,9],["ES","Espanha","34",9,9],["FR","França","33",9,9],
    ["NL","Holanda (Países Baixos)","31",9,9],["IE","Irlanda","353",9,9],["IT","Itália","39",9,11],
    ["GB","Reino Unido","44",10,10],["CH","Suíça","41",9,9],["AU","Austrália","61",9,9],["AE","Emirados Árabes","971",8,9],
    ["IL","Israel","972",8,9],["JP","Japão","81",10,10],["ZA","África do Sul","27",9,9],["OUTRO","Outro país","",4,14]
  ];
  const PAIS_PADRAO = window.LANG==="en" ? "US" : "BR";
  const bandeira = c => c.length===2 ? String.fromCodePoint(...[...c].map(x=>127397+x.charCodeAt(0))) : "🌐";
  const paisDe = c => PAISES.find(p=>p[0]===c) || PAISES[0];
  const opcoesPais = (sel, comDDI) => PAISES.map(([c,n,ddi])=>`<option value="${c}" ${c===sel?"selected":""}>${bandeira(c)} ${n}${comDDI&&ddi?` (+${ddi})`:""}</option>`).join("");
  function campoTelefone(){
    return `<div class="campo"><label>Telefone / WhatsApp</label>
      <div class="tel-pais">
        <span class="tel-sel"><span class="tel-band" aria-hidden="true">${bandeira(PAIS_PADRAO)}<i>▾</i></span><select name="tel_pais" aria-label="País do telefone">${opcoesPais(PAIS_PADRAO,true)}</select></span>
        <span class="tel-ddi">+<input name="tel_ddi" value="${paisDe(PAIS_PADRAO)[2]}" inputmode="numeric" maxlength="4" aria-label="Código do país" readonly></span>
        <input name="telefone" type="tel" required placeholder="(65) 99999-9999" autocomplete="tel-national" inputmode="tel">
      </div>
      <small class="dica tel-ajuda">Brasil: DDD + número. De outro país? Escolha o país ou digite o número começando com + e o código.</small>
    </div>`;
  }
  function formatarBR(d){
    if(d.length<=2) return d;
    if(d.length<=6) return `(${d.slice(0,2)}) ${d.slice(2)}`;
    if(d.length<=10) return `(${d.slice(0,2)}) ${d.slice(2,6)}-${d.slice(6)}`;
    return `(${d.slice(0,2)}) ${d.slice(2,7)}-${d.slice(7,11)}`;
  }
  // liga o seletor de país, o código e a máscara do número; aoMudar(paisISO) avisa a troca
  function ligarTelefone(f, aoMudar){
    const sel=f.tel_pais, ddi=f.tel_ddi, tel=f.telefone;
    const aplicar = ()=>{
      const p = paisDe(sel.value);
      const bd = f.querySelector(".tel-band"); if(bd) bd.innerHTML = `${bandeira(p[0])}<i>▾</i>`;
      ddi.readOnly = p[0]!=="OUTRO"; if(p[0]!=="OUTRO") ddi.value = p[2]; else if(!ddi.value || ddi.readOnly) ddi.value="";
      tel.placeholder = p[0]==="BR" ? "(65) 99999-9999" : "número com código de área";
      if(p[0]==="OUTRO" && !ddi.value) ddi.focus();
      if(aoMudar) aoMudar(p[0]);
    };
    sel.onchange = ()=>{ aplicar(); tel.dispatchEvent(new Event("input")); };
    tel.addEventListener("input", ()=>{
      let v = tel.value.trim();
      if(v==="+" || v==="0" || v==="00") return;   // começando a digitar o código do país
      // número digitado com +código (ou 00código): descobre o país sozinho
      if(/^(\+|00)\d/.test(v)){
        const dig = v.replace(/^00/,"").replace(/\D/g,"");
        const cand = PAISES.filter(p=>p[2] && dig.startsWith(p[2])).sort((a,b)=>b[2].length-a[2].length);
        if(cand.length && dig.length>cand[0][2].length){
          // +1 serve para EUA e Canadá: mantém o que já estiver escolhido entre os dois
          const esc1 = cand.find(p=>p[0]===sel.value && p[2]===cand[0][2]) || cand[0];
          sel.value = esc1[0]; aplicar(); v = dig.slice(esc1[2].length);
        } else return;
      }
      if(sel.value==="BR"){
        let d = v.replace(/\D/g,"");
        if(d.length>11 && d.startsWith("55")) d = d.slice(2);
        if(d.startsWith("0")) d = d.replace(/^0+/,"");
        tel.value = formatarBR(d.slice(0,11));
      } else if(v!==tel.value) tel.value = v;
    });
    ddi.addEventListener("input", ()=>{ ddi.value = ddi.value.replace(/\D/g,""); });
    aplicar();
  }
  // valida e devolve o telefone no formato guardado (Brasil sem +55, como sempre foi; exterior com +código)
  function lerTelefone(f){
    const p = paisDe(f.tel_pais.value), d = f.telefone.value.replace(/\D/g,"");
    if(p[0]==="BR"){
      if(d.length<10 || d.length>11) return {erro:"Telefone do Brasil: informe o DDD + número (10 ou 11 dígitos)."};
      if(!/^[1-9][1-9]/.test(d)) return {erro:"DDD inválido. Confira os dois primeiros números."};
      if(d.length===11 && d[2]!=="9") return {erro:"Celular com 11 dígitos deve ter o 9 depois do DDD."};
      return {valor: formatarBR(d)};
    }
    const ddi = (p[0]==="OUTRO" ? f.tel_ddi.value : p[2]).replace(/\D/g,"");
    if(!ddi || ddi.length>4) return {erro:"Informe o código do país (ex.: 351 para Portugal)."};
    if(ddi==="55") return {erro:"O código +55 é do Brasil: escolha Brasil na lista."};
    if(d.length<p[3] || d.length>p[4]) return {erro:`Telefone de ${p[1]}: o número deve ter ${p[3]===p[4]?p[3]:p[3]+" a "+p[4]} dígitos (sem o código +${ddi}).`};
    if((ddi+d).length<10 || (ddi+d).length>15) return {erro:"Confira o número: está curto ou longo demais."};
    return {valor:`+${ddi} ${d}`};
  }

  // ---------------- Cadastro / entrar ----------------
  const UFS = "AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" ");
  function telaCadastro(){
    app.innerHTML = `<div class="container"><div class="cartao">
      <h2>Faça seu cadastro</h2>
      <p class="dica">Leva menos de 1 minuto. Assim suas respostas ficam guardadas e você pode continuar de qualquer aparelho.</p>
      <form id="f">
        <div class="campo"><label>Nome completo</label><input name="nome" required autocomplete="name"></div>
        <div class="campo"><label>E-mail</label><input name="email" type="email" required autocomplete="email"></div>
        ${campoTelefone()}
        <div class="campo"><label>País onde mora</label><select name="pais">${opcoesPais(PAIS_PADRAO,false)}</select></div>
        <div class="linha2" id="linha-local">
          <div class="campo"><label>Cidade</label><input name="cidade" required autocomplete="address-level2"></div>
          <div class="campo" id="campo-uf"><label>UF</label><select name="uf" required><option value=""></option>${UFS.map(u=>`<option ${u==="MT"?"selected":""}>${u}</option>`).join("")}</select></div>
        </div>
        <div class="campo oculto" id="campo-outro-pais"><label>Nome do país</label><input name="pais_nome"></div>
        <div class="campo"><label>Igreja ou instrutor <span class="dica">(opcional)</span></label><input name="igreja"></div>
        <label class="aceite"><input type="checkbox" name="aceite" required>
          <span>Li e aceito o <a href="#" id="ver-termo">Termo de Consentimento (LGPD)</a> para o tratamento dos meus dados pessoais.</span></label>
        <div class="erro" id="erro"></div>
        <button class="btn btn-pri" style="width:100%;margin-top:10px">Começar o estudo</button>
      </form>
      <p style="text-align:center;margin-top:16px"><a href="#/entrar">Já tenho cadastro</a></p>
    </div>${CREDITO()}</div>`;
    $("#ver-termo").onclick = e=>{ e.preventDefault(); modal(termoHTML()); };
    const f = $("#f"); let paisMexido = false;
    const ajustarLocal = ()=>{
      const br = f.pais.value==="BR", outro = f.pais.value==="OUTRO";
      $("#campo-uf").classList.toggle("oculto", !br); f.uf.required = br;
      $("#linha-local").classList.toggle("linha2", br);
      $("#campo-outro-pais").classList.toggle("oculto", !outro); f.pais_nome.required = outro;
    };
    f.pais.onchange = ()=>{ paisMexido = true; ajustarLocal(); };
    ligarTelefone(f, c=>{ if(!paisMexido){ f.pais.value = c; ajustarLocal(); } });
    f.onsubmit = async e=>{
      e.preventDefault();
      const tel = lerTelefone(f);
      if(tel.erro){ $("#erro").textContent = tel.erro; f.telefone.focus(); return; }
      const d = Object.fromEntries(new FormData(e.target));
      d.telefone = tel.valor;
      if(d.pais!=="BR"){
        const nomePais = d.pais==="OUTRO" ? String(d.pais_nome||"").trim() : paisDe(d.pais)[1];
        d.cidade = `${String(d.cidade||"").trim()} (${nomePais})`; d.uf = "";
      }
      delete d.tel_pais; delete d.tel_ddi; delete d.pais; delete d.pais_nome;
      d.versao_termo = CFG.VERSAO_TERMO; d.turma = E.turma || "";
      const b = e.target.querySelector("button"); b.disabled = true; b.textContent = "Aguarde…";
      const r = await API.chamar("cadastrar", d);
      b.disabled = false; b.textContent = "Começar o estudo";
      if(!r.ok){
        $("#erro").innerHTML = esc(r.erro || "Não foi possível cadastrar.") + (r.emailExiste||/já está cadastrado/.test(r.erro||"") ? ` <a href="#/recuperar" data-email="${esc(d.email)}" class="ir-recuperar">Receber código no e-mail</a>` : "");
        return;
      }
      entrarCom(r);
      if(r.existente) toast("Bem-vindo de volta!");
    };
  }
  function telaEntrar(){
    app.innerHTML = `<div class="container"><div class="cartao">
      <h2>Entrar</h2>
      <p class="dica">Use o mesmo e-mail e telefone do cadastro para recuperar suas respostas.</p>
      <form id="f">
        <div class="campo"><label>E-mail</label><input name="email" type="email" required></div>
        ${campoTelefone()}
        <div class="erro" id="erro"></div>
        <button class="btn btn-pri" style="width:100%">Entrar</button>
      </form>
      <p style="text-align:center;margin-top:16px"><a href="#/recuperar" class="link-recuperar">🔑 Não consigo entrar / não lembro o telefone</a></p>
      <p style="text-align:center;margin-top:8px"><a href="#/cadastro">Ainda não tenho cadastro</a></p>
    </div></div>`;
    ligarTelefone($("#f"));
    $("#f").onsubmit = async e=>{
      e.preventDefault();
      const tel = lerTelefone(e.target);
      if(tel.erro){ $("#erro").textContent = tel.erro; return; }
      const email = e.target.email.value;
      let r = await API.chamar("entrar", {email, telefone:tel.valor});
      if(!r.ok && !r.offline && e.target.tel_pais.value==="BR"){   // cadastros antigos gravados com +55
        const r2 = await API.chamar("entrar", {email, telefone:"+55 "+tel.valor}); if(r2.ok) r = r2;
      }
      if(!r.ok){ $("#erro").innerHTML = `${esc(r.erro)}${r.offline?"":` <a href="#/recuperar" data-email="${esc(email)}" class="ir-recuperar">Receber código no e-mail</a>`}`; return; }
      entrarCom(r); toast("Bem-vindo de volta!");
    };
  }
  function entrarCom(r){
    E.aluno = r.aluno;
    juntarProgresso(progDoIdioma(r.progresso));
    gravar(); evento("entrou"); if(E.pendentes.length) enviarPendentes();
    location.hash = "#/painel";
  }

  // ---------------- Sincronização entre aparelhos ----------------
  // Junta o progresso deste aparelho com o da planilha: nenhuma resposta se perde; quando a mesma resposta
  // existe nos dois, vale a mais recente. Se o resultado tiver algo que a planilha não tem, envia de volta.
  function juntarProgresso(remoto){
    let mudou = false;
    Object.entries(remoto||{}).forEach(([n,p])=>{
      if(!p || typeof p!=="object") return;
      n = Number(n);
      const loc = E.progresso[n];
      if(!loc){ E.progresso[n] = p; mudou = true; return; }
      const tl = Number(loc.atualizado)||0, tr = Number(p.atualizado)||0;
      const antes = JSON.stringify(loc);
      // junta DENTRO do mesmo objeto (a tela da lição aberta guarda referência a ele; trocar o objeto perdia respostas)
      if(!loc.respostas) loc.respostas = {};
      Object.entries(p.respostas||{}).forEach(([k,v])=>{ if(!(k in loc.respostas) || tr > tl) loc.respostas[k] = v; });
      if(p.concluida) loc.concluida = true;
      // demais dados da lição (compromisso assinado, data de conclusão…): o que faltar aqui vem da planilha; se a planilha for mais nova, ela vale
      Object.keys(p).forEach(k=>{
        if(k==="respostas" || k==="concluida" || k==="atualizado") return;
        const vazio = v => v==null || v==="" || (typeof v==="object" && !Object.values(v).some(x=>x));
        if(vazio(loc[k]) || (tr > tl && !vazio(p[k]))) loc[k] = p[k];
      });
      if(tr > tl) loc.atualizado = tr;
      const junto = loc;
      if(JSON.stringify(loc)!==antes) mudou = true;
      // a planilha está desatualizada em relação ao que juntamos? manda de novo
      if(JSON.stringify(junto.respostas)!==JSON.stringify(p.respostas||{}) || !!junto.concluida!==!!p.concluida || JSON.stringify(junto.compromisso||null)!==JSON.stringify(p.compromisso||null)){
        if(!E.pendentes.includes(n)) E.pendentes.push(n);
      }
    });
    // lições que só este aparelho tem também vão para a planilha
    Object.keys(E.progresso).forEach(k=>{ const n=Number(k); if(!(remoto||{})[n] && !(remoto||{})[k] && Object.keys(E.progresso[n].respostas||{}).length && !E.pendentes.includes(n)) E.pendentes.push(n); });
    return mudou;
  }
  let ultimaSinc = 0, sincronizando = false;
  async function sincronizar(forcar){
    if(!E.aluno) return;
    if(sincronizando || (!forcar && Date.now()-ultimaSinc < 20000)) return;
    sincronizando = true; ultimaSinc = Date.now();
    try{
      if(E.pendentes.length) await enviarPendentes();
      const r = await API.chamar("entrar", {email:E.aluno.email, telefone:E.aluno.telefone});
      if(r && r.ok){
        const mudou = juntarProgresso(progDoIdioma(r.progresso));
        gravar();
        if(E.pendentes.length) enviarPendentes();
        const h = location.hash||"", ativo = document.activeElement;
        const digitando = ativo && /INPUT|TEXTAREA|SELECT/.test(ativo.tagName);
        if(mudou && (/^#\/painel/.test(h) || (/^#\/licao\//.test(h) && !digitando))){ const y = scrollY; rota(); scrollTo(0, y); }
      }
    }catch(_){}
    sincronizando = false;
  }

  // ---------------- Modelos 3D (abrem em tela cheia por cima do estudo) ----------------
  const MODELOS_3D = {
    9: [{q:1, id:"sete-selos", rotulo:"Ver o livro dos sete selos em 3D"}, {q:2, id:"sete-selos", foco:"s1", rotulo:"Ver o 1º selo em 3D"}, {q:3, id:"sete-selos", foco:"s2", rotulo:"Ver o 2º selo em 3D"}, {q:4, id:"sete-selos", foco:"s3", rotulo:"Ver o 3º selo em 3D"}, {q:5, id:"sete-selos", foco:"s4", rotulo:"Ver o 4º selo em 3D"}, {q:6, id:"sete-selos", foco:"s5", rotulo:"Ver o 5º selo em 3D"}, {q:7, id:"sete-selos", foco:"s6", rotulo:"Ver o 6º selo em 3D"}, {q:10, id:"sete-selos", foco:"s7", rotulo:"Ver o 7º selo em 3D"}],
    3: [{q:1, id:"sete-igrejas", rotulo:"Ver o mapa das sete igrejas em 3D"}, {q:3, id:"sete-igrejas", foco:"esmirna", rotulo:"Ver Esmirna no mapa 3D"}, {q:4, id:"sete-igrejas", foco:"tiatira", rotulo:"Ver Tiatira no mapa 3D"}, {q:5, id:"sete-igrejas", foco:"laodiceia", rotulo:"Ver Laodiceia no mapa 3D"}],
    10: [{q:1, id:"tabuas-da-lei", foco:"ventos", rotulo:"Ver os quatro ventos em 3D"}, {q:3, id:"tabuas-da-lei", foco:"selo", rotulo:"Ver o selo de Deus em 3D"}, {q:4, id:"tabuas-da-lei", foco:"quarto", rotulo:"Ver as tábuas da lei em 3D"}],
    13: [{q:2, id:"santuario", rotulo:"Ver o santuário em 3D"}, {q:4, id:"santuario", rotulo:"Ver os móveis do santuário em 3D"}],
    18: [{q:2, id:"daniel-8", foco:"carneiro", rotulo:"Ver o carneiro e o bode em 3D"}, {q:6, id:"daniel-8", foco:"d2300", rotulo:"Ver os 2.300 anos em 3D"}, {q:7, id:"daniel-8", foco:"a457", rotulo:"Ver as 70 semanas em 3D"}],
    21: [{q:1, id:"nova-jerusalem", rotulo:"Ver a Nova Jerusalém em 3D"}, {q:9, id:"nova-jerusalem", foco:"arvore", rotulo:"Ver a árvore da vida em 3D"}]
  };
  // cenas 3D na lista de lições: [id, título, descrição, lição]
  const CENAS_3D = [
    ["sete-selos", "Os sete selos em 3D", "O livro selado e as visões de cada selo, um por um", 9],
    ["sete-igrejas", "As sete igrejas em 3D", "Mapa em relevo com Patmos e a estrada das sete cidades", 3],
    ["tabuas-da-lei", "A lei de Deus e o selo em 3D", "As tábuas, o quarto mandamento, o selo e os quatro ventos", 10],
    ["santuario", "Santuário em 3D", "Modelo interativo: gire, aproxime e toque nos móveis", 13],
    ["daniel-8", "Daniel 8 e os 2.300 anos em 3D", "O carneiro, o bode, os chifres e a linha do tempo profética", 18],
    ["nova-jerusalem", "Nova Jerusalém em 3D", "A cidade santa: portas de pérola, rio e árvore da vida", 21]
  ];
  function abrir3D(id, foco){
    const fundo = document.createElement("div");
    fundo.className = "modal-fundo tela-3d";
    fundo.innerHTML = `<iframe src="3d/${id}.html?lang=${window.LANG==="en"?"en":"pt"}${foco?"&foco="+foco:""}&v=${VERSAO_APP}" title="3D" allow="fullscreen"></iframe>`;
    document.body.appendChild(fundo);
    let fechado = false;
    const fechar = ()=>{ if(fechado) return; fechado = true; fundo.remove(); removeEventListener("message", msg); removeEventListener("popstate", pop); };
    const msg = e=>{ if(e.data && e.data.tipo==="fechar-3d"){ fechar(); try{ history.back(); }catch(_){} } };
    const pop = ()=>fechar();
    addEventListener("message", msg);
    try{ history.pushState({janela3d:1}, ""); }catch(_){}
    addEventListener("popstate", pop);
  }
  document.addEventListener("click", e=>{ const b = e.target.closest("[data-abrir3d]"); if(b){ e.preventDefault(); abrir3D(b.dataset.abrir3d, b.dataset.foco); } });

  // ---------------- Painel ----------------
  function telaPainel(){
    setTimeout(()=>sincronizar(), 50);
    const feitas = Object.values(E.progresso).filter(p=>p.concluida).length;
    const pct = Math.round(feitas/C.totalLicoes*100);
    app.innerHTML = `<div class="container">
      <h2 style="margin:4px 0 2px">Olá, ${esc(E.aluno.nome.split(" ")[0])}!</h2>
      <div class="progresso-geral"><div class="barra"><div style="width:${pct}%"></div></div><b>${feitas}/${C.totalLicoes}</b></div>
      <div class="lista-licoes">
        <a class="item-licao" href="#/apresentacao"><span class="num">✦</span><span class="tit">Apresentação</span></a>
        ${C.sumario.map((t,i)=>{
          const n=i+1, p=E.progresso[n], disp=!!C.licoes[n];
          const st = !disp ? "Em breve" : p&&p.concluida ? "Concluída ✓" : p&&Object.keys(p.respostas||{}).length ? "Em andamento" : "";
          return `<a class="item-licao ${p&&p.concluida?"feita":""} ${disp?"":"bloq"}" href="#/licao/${n}"><span class="num">${n}</span><span class="tit">${esc(t)}</span><span class="st">${st}</span></a>`;
        }).join("")}
      </div>
      <a class="item-licao item-recursos" href="#/recursos" style="margin-top:10px"><span class="num">❖</span><span class="tit">Diagramas e recursos adicionais<small>Diagramas, tabelas e quadros do caderno</small></span><span class="st">9 páginas</span></a>
      ${CENAS_3D.map(([id,tit,desc,n])=>`<a class="item-licao item-recursos" href="#" data-abrir3d="${id}" style="margin-top:10px"><span class="num">🧊</span><span class="tit">${T(tit)}<small>${T(desc)} · ${T("Lição")} ${n}</small></span><span class="st">3D</span></a>`).join("")}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px">
        <button class="btn btn-sec" id="pdf-todas">📄 Baixar todas as minhas lições (PDF)</button>
        ${CFG.WHATSAPP_INSTRUTOR?`<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${CFG.WHATSAPP_INSTRUTOR}?text=${encodeURIComponent("Olá! Estou fazendo o estudo Apocalipse: Revelações de Esperança e gostaria de conversar com um instrutor.")}">💬 Falar com um instrutor</a>`:""}
      </div>
      ${blocoInstalar(true)}
      <p style="text-align:center;margin-top:18px"><button class="btn btn-sec" id="ver-dicas">❓ Como usar o estudo (áudio, letra maior, tema…)</button></p>
      ${CREDITO()}
    </div>`;
    $("#ver-dicas").onclick = ()=>{ const m = modal(dicasHTML()); const d = m.querySelector("details"); if(d) d.open = true; };
    $("#pdf-todas").onclick = ()=>{
      const ns = Object.keys(C.licoes).map(Number).filter(n=>E.progresso[n]);
      if(!ns.length) return toast("Você ainda não respondeu nenhuma lição.");
      gerarPDF(ns);
    };
  }

  function telaApresentacao(){
    const a = C.apresentacao;
    app.innerHTML = `${cabecalho("✦", a.titulo)}
      <div class="ferramentas"><div class="in">
        <a class="btn btn-sec btn-peq" href="#/painel">← Lições</a><span class="esp"></span>
        ${selVel()}
        <button class="btn btn-pri btn-peq" id="ouvir-tudo">▶ Ouvir</button>
      </div></div>
      <div class="container"><div class="texto-serif" id="ap">${a.paragrafos.map(p=>`<p>${esc(p)}</p>`).join("")}<p class="assin">${esc(a.assinatura)}</p>${window.LANG==="en"
        ? `<div class="nota-dev"><b>Note from the app developer</b><p>In this online edition, the Bible texts that open when you tap a reference come from the <b>King James Version (KJV)</b>. For a better understanding, it is worth comparing each passage with other versions: in every Bible window there is a button “Compare with other versions (KJV, NKJV, NIV)”.</p></div>`
        : `<div class="nota-dev"><b>Nota do desenvolvedor do aplicativo</b><p>Nesta edição online, os textos bíblicos que abrem ao tocar numa referência são da <b>Bíblia Livre</b>, uma tradução de uso livre. As perguntas e as respostas sugeridas do estudo, porém, seguem a <b>Almeida Revista e Atualizada (ARA)</b>. Para melhor compreensão, e para completar as lacunas com mais precisão, compare sempre a passagem com a ARA: ao tocar na referência bíblica de cada pergunta, a janela que se abre traz o botão “📖 Ler esta passagem na ARA”.</p></div>`}</div>
      <p style="text-align:center"><a class="btn btn-pri" href="#/licao/1">Começar a Lição 1 →</a></p>${CREDITO()}</div>`;
    ligarVelocidade();
    $("#ouvir-tudo").onclick = ()=> Leitor.alternar(Roteiro.apresentacao(C).map(t=>({id:t.id, el:$(t.alvo), texto:t.texto})), $("#ouvir-tudo"));
  }

  // ---------------- Recursos adicionais ----------------
  const RDIR = window.LANG==="en" ? "recursos/en/" : "recursos/";
  function telaRecursos(){
    app.innerHTML = `${cabecalho("❖", "Diagramas e recursos adicionais")}
      <div class="ferramentas"><div class="in"><a class="btn btn-sec btn-peq" href="#/painel">← Lições</a><span class="esp"></span></div></div>
      <div class="container">
        <p class="dica">Diagramas e quadros que acompanham o caderno de estudos. Toque em uma página para ampliar.</p>
        <div class="grade-recursos">${C.recursos.map((r,i)=>`
          <button class="rec-card" data-rec="${i}">
            <img src="${RDIR}mini-${r.pagina}.jpg" alt="${esc(r.titulo)}" loading="lazy">
            <span class="rec-tit">${esc(r.titulo)}</span><span class="rec-pag">p. ${r.pagina}</span>
          </button>`).join("")}</div>
        ${CREDITO()}
      </div>`;
    $$(".rec-card").forEach(b=>b.onclick=()=>abrirRecurso(Number(b.dataset.rec)));
    evento("recursos");
  }
  function abrirRecurso(i){
    let idx = i, zoom = 1;
    const f = document.createElement("div"); f.className = "visor";
    f.innerHTML = `<div class="visor-topo">
        <button class="btn btn-dourado btn-peq" data-a="fechar">← Voltar</button>
        <span class="visor-tit"></span>
        <span class="visor-zoom"><button data-a="menos" aria-label="Diminuir">−</button><button data-a="mais" aria-label="Ampliar">+</button></span>
      </div>
      <div class="visor-area"><img alt=""></div>
      <div class="visor-nav"><button data-a="ant" aria-label="Página anterior">‹ Anterior</button><span class="visor-pag"></span><button data-a="prox" aria-label="Próxima página">Próxima ›</button></div>`;
    document.body.appendChild(f); document.body.style.overflow = "hidden";
    const img = $("img", f), area = $(".visor-area", f);
    const mostra = ()=>{
      const r = C.recursos[idx]; zoom = 1;
      img.src = `${RDIR}pagina-${r.pagina}.jpg`; img.alt = r.titulo; img.style.width = "100%";
      $(".visor-tit", f).textContent = r.titulo; $(".visor-pag", f).textContent = `p. ${r.pagina} · ${idx+1} ${window.LANG==="en"?"of":"de"} ${C.recursos.length}`;
      $('[data-a="ant"]', f).disabled = idx===0; $('[data-a="prox"]', f).disabled = idx===C.recursos.length-1;
      area.scrollTo(0,0);
    };
    const aplicaZoom = z=>{ zoom = Math.min(4, Math.max(1, z)); img.style.width = (zoom*100)+"%"; };
    try{ history.pushState({janela:1}, ""); }catch(e){}
    let fechado = false;
    const fechar = (viaVoltar)=>{ if(fechado) return; fechado = true; f.remove(); document.body.style.overflow = ""; window.removeEventListener("popstate", aoVoltar); if(!viaVoltar && history.state && history.state.janela) history.back(); };
    const aoVoltar = ()=>fechar(true);
    window.addEventListener("popstate", aoVoltar);
    f.addEventListener("click", e=>{
      const a = e.target.closest("[data-a]"); if(!a) return;
      ({fechar:()=>fechar(false), mais:()=>aplicaZoom(zoom+0.5), menos:()=>aplicaZoom(zoom-0.5),
        ant:()=>{ if(idx>0){ idx--; mostra(); } }, prox:()=>{ if(idx<C.recursos.length-1){ idx++; mostra(); } }})[a.dataset.a]();
    });
    img.addEventListener("dblclick", ()=>aplicaZoom(zoom>1 ? 1 : 2.5));
    mostra();
  }
  // Recursos ligados a uma lição: os citados no texto + os sugeridos em CURSO.recursosPorLicao
  function recursosDaLicao(n, L){
    const txt = JSON.stringify(L);
    const citados = [...txt.matchAll(/\bp\. (1[01]\d)(?: e (1[01]\d))?/g)].flatMap(m=>[m[1], m[2]]).filter(Boolean).map(Number);
    const pags = [...new Set([...citados, ...(((C.recursosPorLicao||{})[n])||[])])];
    return pags.map(pg=>(C.recursos||[]).findIndex(r=>r.pagina===pg)).filter(i=>i>=0);
  }
  function blocoRecursos(n, L){
    if(!(C.recursos||[]).length) return "";
    const idx = recursosDaLicao(n, L);
    return `<section class="bloco-recursos">
      <h3>❖ Diagramas e recursos adicionais</h3>
      ${idx.length ? `<p class="dica">Diagramas do caderno que ajudam a aprofundar esta lição:</p>
      <div class="rec-links">${idx.map(i=>{ const r=C.recursos[i]; return `<button type="button" class="rec-link" data-recurso="${i}"><img src="${RDIR}mini-${r.pagina}.jpg" alt="" loading="lazy"><span><b>${esc(r.titulo)}</b><small>p. ${r.pagina}</small></span></button>`; }).join("")}</div>` : ""}
      <a class="btn btn-pri btn-recursos" href="#/recursos">📚 Ver todos os diagramas e recursos adicionais →</a>
    </section>`;
  }
  // "(ver diagrama …, p. 108)" -> abre a página do recurso
  function comPaginas(html){
    return html.replace(/\bp\. (1[01]\d)\b/g, (m, pg)=>{
      const i = (C.recursos||[]).findIndex(r=>r.pagina===Number(pg));
      return i<0 ? m : `<button type="button" class="cit cit-rec" data-recurso="${i}">${m}</button><button type="button" class="ir-recursos" title="Ir para os diagramas no final da lição">↓ veja no final da lição</button>`;
    }).replace(/\bpp\. (1[01]\d)\b/g, (m, pg)=>{
      const i = (C.recursos||[]).findIndex(r=>r.pagina===Number(pg));
      return i<0 ? m : `<button type="button" class="cit cit-rec" data-recurso="${i}">${m}</button><button type="button" class="ir-recursos" title="Ir para os diagramas no final da lição">↓ veja no final da lição</button>`;
    }).replace(/ (?:e|and) (1[01]\d)\)/g, (m, pg)=>{
      const i = (C.recursos||[]).findIndex(r=>r.pagina===Number(pg));
      return i<0 ? m : `${m.slice(0, m.indexOf(pg))}<button type="button" class="cit cit-rec" data-recurso="${i}">${pg}</button>)`;
    });
  }
  document.addEventListener("click", e=>{
    const ir = e.target.closest(".ir-recursos");
    if(ir){ e.preventDefault(); const bl = $(".bloco-recursos"); if(bl){ bl.scrollIntoView({behavior:"smooth", block:"center"}); bl.classList.add("destaque"); setTimeout(()=>bl.classList.remove("destaque"), 1800); } return; }
    const b = e.target.closest("[data-recurso]");
    if(b){ e.preventDefault(); e.stopPropagation(); abrirRecurso(Number(b.dataset.recurso)); }
  }, true);

  // ---------------- Lição ----------------
  function cabecalho(num, titulo){
    return `<header class="cab-licao">
      <div class="faixa"><div class="losango-g"><span>${num}</span></div><h1>${esc(titulo)}</h1></div>
    </header>`;
  }


  // Cada pergunta tem "partes"; a resposta de cada parte fica em respostas["<n>_<i>"]
  const chave = (q,i) => `${q.n}_${i}`;
  function parteRespondida(pt, r){
    if(r==null) return false;
    if(pt.tipo==="linhas") return String(r).trim().length>0;
    if(pt.tipo==="lacunas") return Array.isArray(r) && r.some(x=>String(x||"").trim());
    if(pt.tipo==="opcoes") return Array.isArray(r) && r.length>0;
    if(pt.tipo==="vf" || pt.tipo==="relacionar") return r && Object.keys(r).length>0;
    return false;
  }
  function respondida(q, R){ return q.partes.some((pt,i)=>parteRespondida(pt, (R||{})[chave(q,i)])); }

  function htmlParte(q, pt, i, r){
    const d = `data-q="${q.n}" data-p="${i}"`;
    if(pt.tipo==="linhas")
      return `<textarea ${d} rows="${Math.max(pt.linhas,1)}" aria-label="Resposta da pergunta ${q.n}" placeholder="Escreva sua resposta…">${esc(r||"")}</textarea>`;
    if(pt.tipo==="lacunas"){
      const pedacos = pt.texto.split("___"); r = r||[];
      return `<div class="lacunas">${pedacos.map((x,j)=> esc(x) + (j<pedacos.length-1 ? `<input class="lacuna" ${d} data-i="${j}" value="${esc(r[j]||"")}" aria-label="Lacuna ${j+1}">` : "")).join("")}</div>`;
    }
    if(pt.tipo==="opcoes"){
      r = r||[];
      const multi = variasRespostas(q);
      const tipo = multi ? `type="checkbox"` : `type="radio" name="q${q.n}_${i}"`;
      return (multi ? `<p class="dica-multi">Pode marcar mais de uma alternativa.</p>` : "") +
        `<div class="opcoes" style="--cols:${pt.colunas||1}">` + pt.opcoes.map((o,j)=>`<label class="opcao"><input ${tipo} ${d} data-i="${j}" ${r.includes(j)?"checked":""}><span>${esc(o)}</span></label>`).join("") + `</div>`;
    }
    if(pt.tipo==="vf"){
      r = r||{};
      return (pt.instrucao?`<p class="vf-inst">${esc(pt.instrucao)}</p>`:"") + pt.itens.map((it,j)=>`<div class="vf"><span class="bt">
        <button type="button" ${d} data-i="${j}" data-v="V" class="${r[j]==="V"?"on":""}" aria-label="${T("Verdadeiro")}">${window.LANG==="en"?"T":"V"}</button>
        <button type="button" ${d} data-i="${j}" data-v="F" class="${r[j]==="F"?"on":""}" aria-label="Falso">F</button></span><span>${esc(it)}</span></div>`).join("");
    }
    if(pt.tipo==="relacionar"){
      r = r||{};
      const letras = pt.esquerda.map(x=>(x.match(/^([a-h])\)/)||[])[1]).filter(Boolean);
      return `<div class="relacionar"><div class="rel-esq">${pt.esquerda.map(x=>`<div>${esc(x)}</div>`).join("")}</div>
        <div class="rel-dir">${pt.direita.map((it,j)=>`<div class="rel-item"><select ${d} data-i="${j}" hidden tabindex="-1"><option value=""></option>${letras.map(l=>`<option ${r[j]===l?"selected":""}>${l}</option>`).join("")}</select><button type="button" class="rel-btn" aria-haspopup="listbox" aria-label="${esc(T("Escolher a letra para:"))} ${esc(it)}">${r[j]||"&nbsp;"}</button><span>${esc(it)}</span></div>`).join("")}</div></div>`;
    }
    if(pt.tipo==="texto") return `<p class="texto-parte">${esc(pt.texto)}</p>`;
    return "";
  }
  // Só permite marcar várias quando a pergunta pede ("Marque/Assinale as alternativas corretas", "duas características"…)
  function variasRespostas(q){
    if(/a alternativa correta|the correct alternative\b(?!s)/i.test(q.instrucao||"")) return false;
    return /alternativas corretas|marque as|assinale as|correct alternatives/i.test(q.instrucao||"") || /\bquais são (as )?(duas|três|quatro)\b|\bwhat are (the )?(two|three|four)\b/i.test(q.pergunta);
  }
  function htmlResposta(q, R){ return q.partes.map((pt,i)=>htmlParte(q, pt, i, (R||{})[chave(q,i)])).join(""); }
  function enunciado(q){ return esc(q.pergunta) + ` <button class="ref" data-ref="${esc(q.ref)}">${ICONE_LIVRO}${esc(q.ref)}</button>` + (q.instrucao?` <b class="instr">${esc(q.instrucao)}</b>`:""); }

  const ICONE_LIVRO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>`;

  function telaLicao(n){
    const L = C.licoes[n], P = prog(n);
    const sempre = CFG.MOSTRAR_COMENTARIO==="sempre";
    app.innerHTML = `${cabecalho(n, L.titulo)}
      <div class="ferramentas"><div class="in">
        <a class="btn btn-sec btn-peq" href="#/painel">← Lições</a>
        <span class="esp"><span class="salvo" id="status-salvo"></span></span>
        ${selVel(true)}
        <button class="btn btn-pri btn-peq" id="ouvir-tudo">▶ Ouvir lição inteira</button>
        <button class="btn btn-sec btn-peq" id="btn-pdf">📄 PDF</button>
      </div></div>
      <main class="container">
        <div class="acoes-topo"><button class="btn btn-sec btn-peq" data-ouvir="intro">🔊 Ouvir introdução</button>
          ${selVel()}</div>
        <section class="intro" id="intro">${L.intro.map(p=>`<p>${comPaginas(comCitacoes(esc(p)))}</p>`).join("")}</section>
        ${L.perguntas.map(q=>{
          const ok = respondida(q, P.respostas);
          return `<article class="pergunta ${ok?"respondida":""}" id="p${q.n}">
            <div class="acoes-topo"><button class="btn btn-sec btn-peq" data-ouvir="${q.n}">🔊 Ouvir pergunta</button>${selVel()}</div>
            <div class="enun"><span class="n">${q.n}</span><span class="q">${enunciado(q)}</span></div>
            <div class="resp">${htmlResposta(q, P.respostas)}</div>
            <div class="coment ${sempre||ok?"":"oculto"}" id="c${q.n}"><div class="acoes-com"><button class="btn btn-sec btn-peq" data-ouvir="c${q.n}">🔊 Ouvir comentário</button>${selVel()}</div>${q.comentario.map(p=>`<p>${comPaginas(comCitacoes(esc(p)))}</p>`).join("")}</div>
            <div class="acoes-p">
              ${sempre?"":`<button class="btn btn-sec btn-peq ${ok?"oculto":""}" data-vercom="${q.n}">💬 Ver comentário</button>`}
              ${(MODELOS_3D[n]||[]).filter(m=>m.q===q.n).map(m=>`<button class="btn btn-3d btn-peq" data-abrir3d="${m.id}" data-foco="${m.foco||""}">🧊 ${T(m.rotulo)}</button>`).join("")}
            </div>
          </article>`;
        }).join("")}
        ${L.compromisso?`<section class="compromisso" id="comp">
          <div class="acoes-topo"><button class="btn btn-sec btn-peq" data-ouvir="comp">🔊 Ouvir compromisso</button>${selVel()}</div>
          <h3>Meu compromisso:</h3><p>${comCitacoes(esc(L.compromisso.texto))}</p>
          <label class="opcao" style="padding-left:0"><input type="checkbox" id="comp-ok" ${P.compromisso&&P.compromisso.aceito?"checked":""}><span>Assumo este compromisso.</span></label>
          <div class="ass"><span>Assinatura:</span><input type="text" id="comp-ass" placeholder="Digite seu nome" value="${esc(P.compromisso&&P.compromisso.assinatura||"")}"></div>
          <div class="ass"><span>Data:</span><b id="comp-data">${esc(P.compromisso&&P.compromisso.data||"___/___/_____")}</b></div>
        </section>`:""}
        <div id="caixa-gabarito"></div>
        <div class="rodape-licao">
          <button class="btn btn-sec" id="btn-pdf2">📄 Baixar lição em PDF</button>
          <button class="btn btn-pri" id="concluir">${P.concluida?"✓ Lição concluída":"Concluir lição"}</button>
        </div>
        ${blocoRecursos(n, L)}
        ${C.licoes[n+1]
          ? `<a class="proxima" href="#/licao/${n+1}"><span class="pl-rot">Próxima lição</span><span class="pl-tit"><b>${n+1}</b> · ${esc(C.licoes[n+1].titulo)}</span><span class="pl-seta" aria-hidden="true">→</span></a>`
          : `<a class="proxima" href="#/painel"><span class="pl-rot">Você chegou à última lição</span><span class="pl-tit">Voltar às lições</span><span class="pl-seta" aria-hidden="true">→</span></a>`}
        ${CREDITO()}
      </main>`;
    evento("abriu_licao", n);
    let mostrandoGab = false;
    function caixaGabarito(){
      const cx = $("#caixa-gabarito"); if(!cx) return;
      const lib = gabLiberado(n), concl = P.concluida;
      if(!lib && !concl){ cx.innerHTML = ""; return; }
      if(!lib){ cx.innerHTML = `<div class="gab-aviso">⏳ As respostas sugeridas desta lição ainda não foram liberadas. Volte mais tarde para conferir.</div>`; return; }
      if(!concl){ cx.innerHTML = `<div class="gab-aviso">✅ As respostas sugeridas desta lição já estão disponíveis. <b>Conclua a lição</b> para conferir suas respostas.</div>`; return; }
      const res = Gabarito.corrigirLicao(n, L, P.respostas, E.gab.itens);
      cx.innerHTML = `<div class="gab-caixa">
        <div><b>${T("✅ Respostas sugeridas liberadas")}</b>${res.objetivas ? `<br><span class="gab-placar">${window.LANG==="en" ? `In the “objective questions” (multiple choice, true or false, and matching), you got <b>${res.acertos} of ${res.objetivas}</b> right.` : `Nas “questões objetivas” (alternativas, verdadeiro ou falso e relacionar), você acertou <b>${res.acertos} de ${res.objetivas}</b>.`}</span>` : ""}</div>
        <button class="btn ${mostrandoGab?"btn-sec":"btn-pri"}" id="btn-gab">${T(mostrandoGab?"Ocultar respostas sugeridas":"Ver respostas sugeridas")}</button></div>`;
      $("#btn-gab").onclick = ()=>{ mostrandoGab = !mostrandoGab; aplicarCorrecao(); caixaGabarito(); if(mostrandoGab){ evento("viu_gabarito", n); $("#p"+L.perguntas[0].n).scrollIntoView({behavior:"smooth", block:"start"}); } };
    }
    function aplicarCorrecao(){
      $$(".correcao").forEach(x=>x.remove());
      $$(".certa,.errada,.faltou").forEach(x=>x.classList.remove("certa","errada","faltou"));
      if(!mostrandoGab) return;
      const res = Gabarito.corrigirLicao(n, L, P.respostas, E.gab.itens);
      L.perguntas.forEach(q=>q.partes.forEach((pt,i)=>{
        const c = res.porParte[`${q.n}_${i}`]; if(!c) return;
        const art = $("#p"+q.n);
        if(pt.tipo==="opcoes") c.detalhe.forEach((d,j)=>{ const lb = $$(`input[data-q="${q.n}"][data-p="${i}"]`, art)[j].closest(".opcao"); if(d.correta) lb.classList.add(d.marcada?"certa":"faltou"); else if(d.marcada) lb.classList.add("errada"); });
        if(pt.tipo==="lacunas") $$(`.lacuna[data-p="${i}"]`, art).forEach((inp,j)=>{ if(c.detalhe[j]) inp.classList.add("certa"); });
        if(pt.tipo==="vf") c.detalhe.forEach((ok,j)=>{ const bt = $(`.vf button[data-p="${i}"][data-i="${j}"]`, art); if(bt) bt.closest(".vf").classList.add(ok?"certa":"errada"); });
        if(pt.tipo==="relacionar") $$(`select[data-p="${i}"]`, art).forEach((sel,j)=>sel.closest(".rel-item").classList.add(c.detalhe[j]?"certa":"errada"));
        const div = document.createElement("div");
        div.className = "correcao " + (c.lacuna ? (c.todas ? "ok" : "sugerida") : c.ok===null ? "sugerida" : c.ok ? "ok" : "nao");
        div.innerHTML = c.lacuna
          ? (c.todas ? `<b>${T("✓ Confere com a resposta sugerida:")}</b> ${esc(c.texto)}`
                     : `<b>${T("💡 Compare com a resposta sugerida:")}</b> ${esc(c.texto)}<div class="gab-obs">${T("Palavras diferentes podem vir de outra versão da Bíblia. Toque na referência e use “Comparar com outras versões”.")}</div>`)
          : c.ok===null
          ? `<b>${T("💡 Resposta sugerida:")}</b> ${esc(c.texto)}`
          : c.ok ? `<b>${T("✓ Correta!")}</b>` : `<b>${T("✗ Resposta correta:")}</b> ${esc(c.texto)}`;
        if(c.obs && window.LANG!=="en") div.innerHTML += `<div class="gab-obs">${esc(c.obs)}</div>`;
        const alvo = $(".resp", art); alvo.appendChild(div);
      }));
    }
    caixaGabarito();
    carregarGabarito(true).then(()=>{ if(location.hash===`#/licao/${n}`) caixaGabarito(); });
    $("#status-salvo").textContent = E.pendentes.includes(n) ? T("Salvo neste aparelho") : (Object.keys(P.respostas).length ? T("✓ Respostas salvas") : "");

    const pergunta = k => L.perguntas.find(q=>q.n===Number(k));
    function marcar(k){
      const q = pergunta(k), ok = respondida(q, P.respostas);
      $("#p"+k).classList.toggle("respondida", ok);
      if(ok){ $("#c"+k).classList.remove("oculto"); const b=$(`[data-vercom="${k}"]`); if(b) b.classList.add("oculto"); }
    }

    // respostas
    const main = $("main", app);
    main.addEventListener("input", e=>{
      const t = e.target, k = t.dataset.q; if(!k || t.dataset.p==null) return;
      const q = pergunta(k), i = Number(t.dataset.p), pt = q.partes[i], ch = chave(q,i);
      if(pt.tipo==="linhas"){ P.respostas[ch] = t.value; autoAltura(t); }
      if(pt.tipo==="lacunas"){ const a = P.respostas[ch]||[]; a[Number(t.dataset.i)] = t.value; P.respostas[ch]=a; t.style.width = Math.max(9, t.value.length*0.62+2)+"em"; }
      if(pt.tipo==="opcoes"){ P.respostas[ch] = $$(`input[data-q="${k}"][data-p="${i}"]:checked`).map(x=>Number(x.dataset.i)); marcar(k); }
      if(pt.tipo==="relacionar"){ const r = P.respostas[ch]||{}; if(t.value) r[t.dataset.i]=t.value; else delete r[t.dataset.i]; P.respostas[ch]=r; marcar(k); }
      salvarDepois(n, P);
    });
    main.addEventListener("change", e=>{ const k=e.target.dataset.q; if(k){ marcar(k); if(mostrandoGab){ aplicarCorrecao(); caixaGabarito(); } } });
    $$(".vf button").forEach(b=>b.onclick = ()=>{
      const k=b.dataset.q, q=pergunta(k), ch=chave(q, Number(b.dataset.p)), i=b.dataset.i, r=P.respostas[ch]||{};
      r[i] = r[i]===b.dataset.v ? undefined : b.dataset.v; if(!r[i]) delete r[i];
      P.respostas[ch]=r;
      $$(`.vf button[data-q="${k}"][data-p="${b.dataset.p}"][data-i="${i}"]`).forEach(x=>x.classList.toggle("on", x.dataset.v===r[i]));
      marcar(k); salvarDepois(n, P);
    });
    $$("textarea").forEach(autoAltura);
    $$(".lacuna").forEach(t=>{ if(t.value) t.style.width = Math.max(9, t.value.length*0.62+2)+"em"; });
    $$("[data-vercom]").forEach(b=>b.onclick=()=>{ $("#c"+b.dataset.vercom).classList.remove("oculto"); b.classList.add("oculto"); });

    // compromisso
    if(L.compromisso){
      const atualizaComp = ()=>{
        const ok = $("#comp-ok").checked;
        P.compromisso = {aceito:ok, assinatura:$("#comp-ass").value, data: ok ? (P.compromisso&&P.compromisso.data || hoje()) : ""};
        if(ok && !$("#comp-ass").value){ $("#comp-ass").value = E.aluno.nome; P.compromisso.assinatura = E.aluno.nome; }
        $("#comp-data").textContent = P.compromisso.data || "___/___/_____";
        salvarDepois(n, P);
      };
      $("#comp-ok").onchange = atualizaComp; $("#comp-ass").oninput = atualizaComp;
    }

    // referências bíblicas

    // áudio
    // trechos do roteiro (assets/roteiro.js) ligados aos elementos da tela
    const fila = lista => lista.map(t=>({id:t.id, el:$(t.alvo), texto:t.texto, revelar:t.revelar}));
    const R = Roteiro.licao(C, n);
    $$("[data-ouvir]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.ouvir;
      const sel = k==="intro" ? R.filter(t=>t.papel==="intro")
                : k==="comp" ? R.filter(t=>t.papel==="compromisso")
                : k[0]==="c" ? R.filter(t=>t.papel==="comentario" && String(t.q)===k.slice(1))
                : R.filter(t=>String(t.q)===String(k) && t.papel!=="comentario");
      Leitor.alternar(fila(sel), b);
      evento("audio", n);
    });
    $("#ouvir-tudo").onclick = ()=>{ Leitor.alternar(fila(R), $("#ouvir-tudo")); evento("audio", n); };
    ligarVelocidade();

    // PDF / concluir
    $("#btn-pdf").onclick = $("#btn-pdf2").onclick = ()=>gerarPDF([n]);
    $("#concluir").onclick = ()=>{
      const faltam = L.perguntas.filter(q=>!respondida(q, P.respostas)).length;
      const fim = ()=>{
        P.concluida = true; P.dataConclusao = new Date().toISOString();
        salvarDepois(n, P); evento("concluiu_licao", n);
        $("#concluir").textContent = "✓ Lição concluída";
        caixaGabarito();
        const m = modal(`<h3>🎉 Lição ${n} concluída!</h3><p>Parabéns por mais um passo no estudo do Apocalipse.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
            <button class="btn btn-sec" id="m-pdf">📄 Baixar em PDF</button>
            ${C.licoes[n+1]?`<a class="btn btn-dourado" href="#/licao/${n+1}">Próxima lição →</a>`:`<a class="btn btn-pri" href="#/painel">Voltar às lições</a>`}
          </div>`);
        $("#m-pdf", m).onclick = ()=>gerarPDF([n]);
        $$("a", m).forEach(a=>a.addEventListener("click", ()=>m.remove()));
      };
      if(faltam){
        const m = modal(`<h3>Faltam ${faltam} pergunta${faltam>1?"s":""}</h3><p>Deseja concluir a lição mesmo assim? Você pode voltar e completar depois.</p>
          <div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-sec" id="m-nao">Continuar respondendo</button><button class="btn btn-pri" id="m-sim">Concluir</button></div>`);
        $("#m-nao", m).onclick = ()=>m.remove();
        $("#m-sim", m).onclick = ()=>{ m.remove(); fim(); };
      } else fim();
    };
  }
  function autoAltura(t){ t.style.height="auto"; t.style.height = Math.max(t.scrollHeight, 42)+"px"; }

  // ---------------- Janela da Bíblia (texto já incluído no site) ----------------
  // Mesmo padrão usado para montar data/biblia.js: acha citações como "Ap 7:15; 11:19" nos textos
  const LIV_RE = "(?:[1-3]\\s?)?[A-ZÁÉÍÓÚÊÂÔ][a-záéíóúêâôãõç]{0,13}";
  let CIT_RE = new RegExp("(?<![\\wÀ-ÿ])(" + LIV_RE + "\\s\\d+:\\s?\\d+[\\d,\\s\\-–]*(?:(?:a|to)\\s\\d+(?![\\d:]))?(?:[–-]\\d+:\\d+)?(?:;\\s*(?:" + LIV_RE + "\\s)?\\d+:\\d+[\\d,\\s\\-–]*(?:(?:a|to)\\s\\d+(?![\\d:]))?(?:[–-]\\d+:\\d+)?)*)", "g");
  if(window.LANG==="en" && window.BIBLIA && window.BIBLIA.livros){
    const LV = "(?:" + window.BIBLIA.livros.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|") + ")";
    CIT_RE = new RegExp("(?<![\\w])(" + LV + "\\s\\d+:\\s?\\d+[\\d,\\s\\-–]*(?:(?:a|to)\\s\\d+(?![\\d:]))?(?:[–-]\\d+:\\d+)?(?:;\\s*(?:" + LV + "\\s)?\\d+:\\d+[\\d,\\s\\-–]*(?:(?:a|to)\\s\\d+(?![\\d:]))?(?:[–-]\\d+:\\d+)?)*)", "g");
  }
  function refsBiblia(){ return (window.BIBLIA && window.BIBLIA.refs) || {}; }
  // transforma citações em botões que abrem a janela (o texto continua idêntico)
  // citações de capítulo inteiro, sem versículo ("Levítico 26", "Ap 8–11", "capítulo 8 de Daniel"): só as que estão em data/biblia.js
  let CAP_RE = null;
  function capRE(){
    if(CAP_RE !== null) return CAP_RE;
    const ks = Object.keys(refsBiblia()).filter(k=>!k.includes(":")).sort((a,b)=>b.length-a.length).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,"\\$&"));
    return CAP_RE = ks.length ? new RegExp("(?<![\\wÀ-ÿ])(" + ks.join("|") + ")(?![\\wÀ-ÿ]|[:–-]?\\d)", "g") : false;
  }
  function comCitacoes(html){
    const R = refsBiblia();
    html = html.replace(CIT_RE, (m)=>{
      const chave = m.trim().replace(/[.,;\s]+$/, "");
      if(!R[chave]) return m;
      const resto = m.slice(m.indexOf(chave) + chave.length);
      return `<button type="button" class="cit" data-ref="${esc(chave)}">${chave}</button>${resto}`;
    });
    const re = capRE(); if(!re) return html;
    let dentro = 0;
    return html.split(/(<[^>]+>)/).map(parte=>{
      if(parte.startsWith("<")){ if(/^<button/.test(parte)) dentro++; else if(/^<\/button/.test(parte)) dentro--; return parte; }
      return dentro ? parte : parte.replace(re, m=>`<button type="button" class="cit" data-ref="${esc(m)}">${m}</button>`);
    }).join("");
  }
  function abrirReferencia(ref){
    const lista = refsBiblia()[ref];
    let corpo, fala = "";
    if(lista && lista.length){
      let atual = "", partes = [];
      lista.forEach(([cap, v, t])=>{
        if(cap !== atual){ partes.push(`${atual?"</p>":""}<p class="cap">${esc(cap)}</p><p>`); atual = cap; fala += ` ${cap}. `; }
        partes.push(`<sup>${v}</sup>${esc(t)} `); fala += t + " ";
      });
      corpo = partes.join("") + "</p>";
    } else {
      corpo = `<p>Texto não disponível para esta referência.</p>`;
    }
    // link para a Bíblia Online (primeiro trecho da referência), para comparar versões
    let linkOutras = "";
    if(lista && lista.length){
      const [cap0] = lista[0], doCap = lista.filter(x=>x[0]===cap0);
      const r0 = `${cap0}:${doCap[0][1]}` + (doCap.length>1 ? `-${doCap[doCap.length-1][1]}` : "");
      const a0 = window.Biblia && Biblia.analisar(r0);
      if(window.LANG==="en") linkOutras = "https://www.biblegateway.com/passage/?search=" + encodeURIComponent(r0) + "&version=KJV;NKJV;NIV";
      else if(a0) linkOutras = a0.ara;
    }
    const en = window.LANG==="en";
    const dicaVersao = !linkOutras ? "" : en
      ? `<div class="comparar-destaque"><b>💡 Tip for answering</b>
          <p>Reading the same passage in other versions helps you understand it better and give a fuller answer.</p>
          <a class="btn btn-pri btn-peq" href="${linkOutras}" target="_blank" rel="noopener">📖 Compare with other versions (KJV, NKJV, NIV) ↗</a>
          <small>Opens in another tab. To return to the study, just close that tab.</small></div>`
      : `<div class="comparar-destaque"><b>💡 Dica para responder</b>
          <p>As respostas deste estudo seguem a <b>Almeida Revista e Atualizada (ARA)</b>. O texto acima é da <b>Bíblia Livre</b>, que às vezes usa outras palavras. Para completar as lacunas com mais precisão, leia também na ARA:</p>
          <a class="btn btn-pri btn-peq" href="${linkOutras}" target="_blank" rel="noopener">📖 Ler esta passagem na ARA ↗</a>
          <small>Abre a Bíblia Online em outra aba (lá também há NVI e outras versões). Para voltar ao estudo, é só fechar essa aba.</small></div>`;
    const m = modal(`<h3>${esc(ref)}</h3><div class="versiculo" id="vers">${corpo}</div>
      <p class="dica" style="margin-top:10px">${en ? "Translation: King James Version (public domain)." : "Tradução: Bíblia Livre (licença Creative Commons BY 3.0 BR)."}</p>
      ${dicaVersao}
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:14px">
        ${lista?`<button class="btn btn-sec btn-peq" id="ouvir-v">🔊 Ouvir</button>`:""}
        <button class="btn btn-sec btn-peq" id="voltar-v">← Voltar ao estudo</button>
      </div>`);
    m.classList.add("janela-biblia");
    // o botão "voltar" do celular fecha a janela em vez de sair da lição
    try{ history.pushState({janela:1}, ""); }catch(e){}
    let fechada = false;
    const fechar = (viaVoltar)=>{
      if(fechada) return; fechada = true;
      Leitor.parar(); try{ speechSynthesis.cancel(); }catch(e){} bibliaFalando = null; m.remove(); window.removeEventListener("popstate", aoVoltar);
      if(!viaVoltar && history.state && history.state.janela) history.back();
    };
    const aoVoltar = ()=>fechar(true);
    window.addEventListener("popstate", aoVoltar);
    $("#voltar-v", m).onclick = ()=>fechar(false);
    m.addEventListener("click", e=>{ if(e.target===m || e.target.classList.contains("fecha")){ e.stopPropagation(); fechar(false); } }, true);
    if(lista) $("#ouvir-v", m).onclick = e=>falarBiblia((window.LANG==="en" ? ref.replace(/(\d+):/g,"chapter $1, verse ") : ref.replace(/(\d+):/g,"capítulo $1, versículo ")) + ". " + fala, e.target, $("#vers", m));
  }
  // qualquer botão de referência ou citação abre a janela
  document.addEventListener("click", e=>{
    const b = e.target.closest(".ref, .cit");
    if(b && b.dataset.ref){ e.preventDefault(); abrirReferencia(b.dataset.ref); }
  });

  // ---------------- Leitura em áudio ----------------
  // Áudios gravados (vozes clonadas): audio/lista.json diz quais trechos já têm MP3
  const Gravados = {ids:new Set(), v:""};
  if(window.LANG!=="en") fetch("audio/lista.json", {cache:"no-cache"}).then(r=>r.ok?r.json():null).then(j=>{ if(j){ Gravados.ids = new Set(j.ids||[]); Gravados.v = j.versao||""; } }).catch(()=>{});
  const Leitor = {
    velocidade: (()=>{ try{ return Number(localStorage.getItem("apoc_vel"))||1; }catch(_){ return 1; } })(), fila:[], i:0, botao:null, ativo:false, _som:null,
    get som(){ if(!this._som) this._som = new Audio(); return this._som; },
    // escolhe a voz do aparelho no idioma certo: a que o aluno escolheu, senão a de melhor qualidade
    vozes(){
      if(!("speechSynthesis" in window)) return [];
      const todas = speechSynthesis.getVoices();
      const en = window.LANG==="en";
      const doIdioma = todas.filter(v=> en ? /^en([-_]|$)/i.test(v.lang) : /^pt([-_]|$)/i.test(v.lang));
      const nota = v=>{
        let n = 0;
        if(en ? /^en[-_]US/i.test(v.lang) : /^pt[-_]BR/i.test(v.lang)) n += 40;
        else if(en && /^en[-_](GB|AU|CA|IE)/i.test(v.lang)) n += 20;
        if(/premium|enhanced|aprimorad|neural|natural|online/i.test(v.name)) n += 30;
        if(en && /Ava|Zoe|Allison|Samantha|Evan|Nathan|Tom|Susan|Aria|Jenny|Guy|Google US English/i.test(v.name)) n += 15;
        if(!en && /Luciana|Francisca|Felipe|Google portugu/i.test(v.name)) n += 15;
        if(/Google/i.test(v.name)) n += 5;
        if(/Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Wobble|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Zarvox|Junior|Ralph|Fred|Kathy|Grandma|Grandpa|Eddy|Flo|Reed|Rocko|Sandy|Shelley/i.test(v.name)) n -= 60;
        return n;
      };
      return doIdioma.sort((a,b)=>nota(b)-nota(a));
    },
    voz(){
      const vs = this.vozes(); if(!vs.length) return null;
      let pref = ""; try{ pref = localStorage.getItem("apoc_voz_"+window.LANG)||""; }catch(_){}
      return vs.find(v=>v.voiceURI===pref || v.name===pref) || vs[0];
    },
    // no Android/Chrome a lista de vozes chega depois; espera um pouco para não cair na voz padrão (português)
    prontas(){
      if(!("speechSynthesis" in window) || speechSynthesis.getVoices().length) return Promise.resolve();
      return new Promise(ok=>{
        const t = setTimeout(ok, 1500);
        speechSynthesis.addEventListener("voiceschanged", function f(){ if(speechSynthesis.getVoices().length){ clearTimeout(t); speechSynthesis.removeEventListener("voiceschanged", f); ok(); } });
      });
    },
    alternar(fila, botao){
      if(!("speechSynthesis" in window) && !fila.some(b=>Gravados.ids.has(b.id))) return toast("Seu navegador não tem leitura em voz alta.");
      const mesmo = this.ativo && this.botao===botao;
      this.parar();
      if(mesmo) return;
      this.fila = fila; this.i = 0; this.botao = botao; this.ativo = true; this.pausado = false;
      botao.dataset.txt = botao.textContent; botao.textContent = "⏹ Parar";
      // botão de pausa logo depois do botão de ouvir
      const bp = document.createElement("button");
      bp.className = "btn btn-pausa btn-peq"; bp.type = "button"; bp.textContent = "⏸ Pausar";
      bp.onclick = ()=>this.pausar(); botao.after(bp); this.bPausa = bp;
      this.proximo();
    },
    pausar(){
      if(!this.ativo) return;
      this.pausado = !this.pausado;
      if(this.pausado){
        try{ if(this._som && !this._som.paused) this._som.pause(); }catch(e){}
        try{ speechSynthesis.pause(); }catch(e){}
      } else {
        if(this._som && this._som.currentTime>0 && !this._som.ended){ const p=this._som.play(); if(p&&p.catch) p.catch(()=>{}); }
        try{ speechSynthesis.resume(); }catch(e){}
      }
      if(this.bPausa){ this.bPausa.textContent = this.pausado ? "▶ Continuar" : "⏸ Pausar"; this.bPausa.classList.toggle("pausado", this.pausado); }
      $$(".ouvindo").forEach(x=>x.classList.toggle("pausado", this.pausado));
    },
    proximo(){
      if(!this.ativo) return;
      $$(".ouvindo").forEach(x=>x.classList.remove("ouvindo"));
      const b = this.fila[this.i++];
      if(!b) return this.parar();
      if(b.revelar && b.el) { b.el.classList.remove("oculto"); const vb = $(`[data-vercom="${b.el.id.slice(1)}"]`); if(vb) vb.classList.add("oculto"); }
      if(b.el){ b.el.classList.add("ouvindo"); b.el.scrollIntoView({behavior:"smooth", block:"center"}); }
      if(b.id && Gravados.ids.has(b.id)){
        const som = this.som, este = this.i;
        som.onended = ()=>{ if(this.ativo && this.i===este) this.proximo(); };
        som.onerror = ()=>{ if(this.ativo && this.i===este){ Gravados.ids.delete(b.id); this.i--; this.proximo(); } };
        som.src = `audio/${b.id}.mp3?v=${Gravados.v}`; som.playbackRate = this.velocidade;
        const p = som.play(); if(p && p.catch) p.catch(()=>{ if(this.ativo && this.i===este){ Gravados.ids.delete(b.id); this.i--; this.proximo(); } });
        return;
      }
      if(!("speechSynthesis" in window)) return this.proximo();
      if(!speechSynthesis.getVoices().length && !this._esperou){ this._esperou = true; this.i--; return this.prontas().then(()=>this.proximo()); }
      // libera o tocador de MP3 antes de usar a voz do aparelho (no iPhone os dois disputam o som)
      this.soltarSom();
      // destrava o leitor do aparelho (no iPhone ele pode ficar "pausado" ou preso de uma leitura anterior)
      try{ if(speechSynthesis.paused) speechSynthesis.resume(); }catch(e){}
      // se em 3 segundos não começar a falar, avisa (iPhone no silencioso deixa essa voz muda)
      let comecou = false; const este = this.i;
      clearTimeout(this._vigia);
      this._vigia = setTimeout(()=>{ if(this.ativo && this.i===este && !comecou && !this.pausado){
        toast("Não está ouvindo? No iPhone, desligue o modo silencioso (chave na lateral) e aumente o volume. A leitura dos versículos usa a voz do aparelho.", 7000);
      }}, 3000);
      // divide em frases (o Chrome corta falas muito longas)
      const partes = b.texto.match(/[^.!?…]+[.!?…]*["”»]?\s*/g) || [b.texto];
      let j = 0;
      const fala = ()=>{
        if(!this.ativo) return;
        if(j>=partes.length) return this.proximo();
        const u = new SpeechSynthesisUtterance(partes[j++].replace(/[“”"]/g,""));
        u.lang = window.LANG==="en"?"en-US":"pt-BR"; u.rate = this.velocidade; const v = this.voz(); if(v) u.voice = v;
        u.onstart = ()=>{ comecou = true; };
        u.onend = fala; u.onerror = fala;
        speechSynthesis.speak(u);
        try{ if(speechSynthesis.paused) speechSynthesis.resume(); }catch(e){}
      };
      fala();
    },
    soltarSom(){
      const a = this._som; if(!a) return;
      this._som = null;
      try{ a.onended = a.onerror = null; a.pause(); a.removeAttribute("src"); a.load(); }catch(e){}
    },
    parar(){
      this.ativo = false; this.pausado = false; clearTimeout(this._vigia);
      try{ if("speechSynthesis" in window && speechSynthesis.paused) speechSynthesis.resume(); }catch(e){}
      if(this.bPausa){ this.bPausa.remove(); this.bPausa = null; }
      this.soltarSom();
      try{ if(speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); }catch(e){}
      $$(".ouvindo").forEach(x=>x.classList.remove("ouvindo","pausado"));
      if(this.botao && this.botao.dataset.txt) this.botao.textContent = this.botao.dataset.txt;
      this.botao = null;
    }
  };
  window.Leitor = Leitor;
  // Leitura dos versículos com a voz do aparelho — o mesmo jeito simples que funcionava no iPhone antes
  let bibliaFalando = null;
  function falarBiblia(texto, botao, el){
    if(!("speechSynthesis" in window)) return toast("Este aparelho não tem leitura em voz alta.");
    const parar = ()=>{
      try{ speechSynthesis.cancel(); }catch(e){}
      if(bibliaFalando){ bibliaFalando.botao.textContent = "🔊 Ouvir"; bibliaFalando.el && bibliaFalando.el.classList.remove("ouvindo"); }
      bibliaFalando = null;
    };
    if(bibliaFalando){ const mesmo = bibliaFalando.botao===botao; parar(); if(mesmo) return; }
    Leitor.parar();                       // para o áudio da lição, se estiver tocando
    bibliaFalando = {botao, el}; botao.textContent = "⏹ Parar"; if(el) el.classList.add("ouvindo");
    const partes = texto.match(/[^.!?…;]+[.!?…;]*["”»]?\s*/g) || [texto];
    let j = 0;
    const fala = ()=>{
      if(!bibliaFalando || bibliaFalando.botao!==botao) return;
      if(j>=partes.length) return parar();
      const u = new SpeechSynthesisUtterance(partes[j++].replace(/[“”"]/g,""));
      u.lang = window.LANG==="en"?"en-US":"pt-BR"; u.rate = Leitor.velocidade; const v = Leitor.voz(); if(v) u.voice = v;
      u.onend = fala; u.onerror = fala;
      speechSynthesis.speak(u);
    };
    if(speechSynthesis.getVoices().length) fala(); else Leitor.prontas().then(fala);
  }
  window.falarBiblia = falarBiblia;
  // caixa de velocidade (todas da tela andam juntas)
  function selVel(semRotulo){
    const sel = `<select class="sel-vel" aria-label="Velocidade da leitura" title="Velocidade da leitura"><option value="0.75">0.75×</option><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option><option value="1.5">1.5×</option></select>`;
    return semRotulo ? sel.replace('class="sel-vel"','id="vel" class="sel-vel"') : `<label class="vel-rotulo"><span>Velocidade</span> ${sel}</label>`;
  }
  // caixas de velocidade da tela andam juntas e a escolha fica guardada no aparelho
  function ligarVelocidade(){
    $$(".sel-vel").forEach(sel=>{
      sel.value = String(Leitor.velocidade);
      sel.onchange = e=>{
        Leitor.velocidade = Number(e.target.value); if(Leitor._som) Leitor._som.playbackRate = Leitor.velocidade;
        try{ localStorage.setItem("apoc_vel", e.target.value); }catch(_){}
        $$(".sel-vel").forEach(o=>{ o.value = e.target.value; });
      };
    });
  }
  if("speechSynthesis" in window) speechSynthesis.onvoiceschanged = ()=>{};

  // ---------------- PDF (pdfmake: texto real, sem "foto" da tela) ----------------
  const ROXO = "#463a8c", ROXO_ESC = "#2e2563", LAV = "#ebe8f6", CINZA = "#4a4858";
  function caixa(txt){ return {table:{widths:[9], body:[[{text:txt||" ", fontSize:8, bold:true, alignment:"center", margin:[0,-1,0,-1], color:ROXO_ESC}]]}, layout:{hLineWidth:()=>0.8, vLineWidth:()=>0.8, paddingLeft:()=>0, paddingRight:()=>0, paddingTop:()=>0, paddingBottom:()=>0}}; }
  function itemCaixa(marca, texto){ return {columns:[{width:14, stack:[caixa(marca)]}, {width:"*", text:texto}], columnGap:4, margin:[0,2,0,2]}; }
  function linhaVazia(){ return {canvas:[{type:"line", x1:0, y1:14, x2:515, y2:14, lineWidth:0.5, lineColor:"#888"}], margin:[0,0,0,2]}; }
  function docLicao(n, primeira){
    const L = C.licoes[n], P = E.progresso[n] || {respostas:{}}, R = P.respostas || {};
    const out = [];
    out.push({table:{widths:["auto","*"], body:[[
      {text:String(n), color:"#fff", bold:true, fontSize:18, margin:[10,6,10,6]},
      {text:L.titulo.toUpperCase(), color:"#fff", bold:true, fontSize:17, characterSpacing:1.5, margin:[0,8,0,6]}]]},
      layout:{fillColor:()=>ROXO, hLineWidth:()=>0, vLineWidth:()=>0}, pageBreak: primeira ? undefined : "before"});
    out.push({text:[{text:(window.LANG==="en"?"Student: ":"Aluno(a): ")},{text:E.aluno.nome, bold:true},` · ${E.aluno.cidade||""}${E.aluno.uf?"/"+E.aluno.uf:""} · ${window.LANG==="en"?"Generated on":"Gerado em"} ${hoje()}${P.concluida?(window.LANG==="en"?" · Lesson completed":" · Lição concluída"):""}`], fontSize:8, color:"#666", margin:[0,6,0,8]});
    L.intro.forEach(p=>out.push({text:p, bold:true, color:CINZA, margin:[0,0,0,6], alignment:"justify"}));
    const corr = (P.concluida && gabLiberado(n)) ? Gabarito.corrigirLicao(n, L, R, E.gab.itens) : null;
    if(corr && corr.objetivas) out.push({text:T(`Resultado: ${corr.acertos} de ${corr.objetivas} questões objetivas corretas (${corr.pct}%).`), bold:true, color:"#1d6b43", margin:[0,0,0,6]});
    L.perguntas.forEach(q=>{
      const bloco = [{text:[{text:q.n+"  ", bold:true, color:ROXO, fontSize:13},{text:q.pergunta+" ", bold:true},{text:q.ref, italics:true, color:ROXO},(q.instrucao?{text:" "+q.instrucao, bold:true}:"")], margin:[0,10,0,4]}];
      q.partes.forEach((pt,i)=>{
        const r = R[chave(q,i)];
        if(pt.tipo==="linhas"){
          const t = String(r||"").trim();
          if(t) bloco.push({text:t, italics:true, color:ROXO_ESC, margin:[4,2,0,4]});
          else for(let k=0;k<pt.linhas;k++) bloco.push(linhaVazia());
        }
        if(pt.tipo==="lacunas"){
          const ped = pt.texto.split("___"), a = r||[];
          const t = []; ped.forEach((x,j)=>{ t.push(x); if(j<ped.length-1) t.push(String(a[j]||"").trim() ? {text:" "+a[j].trim()+" ", italics:true, color:ROXO_ESC, decoration:"underline"} : "______________"); });
          bloco.push({text:t, margin:[0,2,0,4], lineHeight:1.3});
        }
        if(pt.tipo==="opcoes"){
          const a = r||[], itens = pt.opcoes.map((o,j)=>itemCaixa(a.includes(j)?"X":"", o));
          if((pt.colunas||1) > 1){
            const cols = pt.colunas, linhas = [];
            for(let k=0;k<itens.length;k+=cols) linhas.push({columns: Array.from({length:cols},(_,c)=>itens[k+c] ? Object.assign({width:"*"}, itens[k+c]) : {width:"*", text:""}), columnGap:10});
            bloco.push(...linhas);
          } else bloco.push(...itens);
        }
        if(pt.tipo==="vf"){
          const a = r||{};
          if(pt.instrucao) bloco.push({text:pt.instrucao, margin:[0,0,0,2]});
          pt.itens.forEach((o,j)=>bloco.push(itemCaixa(window.LANG==="en" && a[j]==="V" ? "T" : (a[j]||""), o)));
        }
        if(pt.tipo==="relacionar"){
          const a = r||{};
          bloco.push({columns:[{width:"32%", stack:pt.esquerda.map(x=>({text:x, margin:[0,2,0,2]}))},
                               {width:"*", stack:pt.direita.map((o,j)=>itemCaixa(a[j]||"", o))}], columnGap:10});
        }
        if(pt.tipo==="texto") bloco.push({text:pt.texto, margin:[0,2,0,2]});
        const c = corr && corr.porParte[`${q.n}_${i}`];
        if(c){
          const cor = c.ok===null ? "#7a5a00" : c.ok ? "#1d6b43" : "#a3261b";
          const rot = c.ok===null ? T("Resposta sugerida:")+" " : c.ok ? T("Correta") : (window.LANG==="en"?"Incorrect. Correct answer: ":"Incorreta. Resposta correta: ");
          bloco.push({table:{widths:["*"], body:[[{text:[{text:rot, bold:true}, c.ok===true ? "" : c.texto], color:cor, fontSize:9, margin:[6,3,6,3]}]]},
            layout:{fillColor:()=> c.ok===null ? "#fff6dd" : c.ok ? "#e6f4ec" : "#fdecea", hLineWidth:()=>0, vLineWidth:()=>0}, margin:[0,3,0,3]});
        }
      });
      q.comentario.forEach(c=>bloco.push({text:c, margin:[0,4,0,0], alignment:"justify"}));
      out.push({stack:bloco, unbreakable: false});
    });
    if(L.compromisso){
      const c = P.compromisso || {};
      out.push({table:{widths:["*"], body:[[{stack:[
        {text:T("Meu compromisso:"), bold:true, fontSize:13, color:ROXO, margin:[0,0,0,4]},
        {text:L.compromisso.texto, bold:true, margin:[0,0,0,8]},
        {text:[T("Assinatura:")+" ", c.aceito && c.assinatura ? {text:c.assinatura, italics:true, decoration:"underline"} : "______________________________________________"]},
        {text:[T("Data:")+" ", c.data ? {text:c.data, italics:true, decoration:"underline"} : "____/____/______"], margin:[0,4,0,0]}
      ], margin:[10,8,10,10]}]]}, layout:{fillColor:()=>LAV, hLineWidth:()=>0, vLineWidth:()=>0}, margin:[0,14,0,0], unbreakable:true});
    }
    return out;
  }
  function carregarScript(src){
    return new Promise((ok,erro)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=erro; document.head.appendChild(s); });
  }
  async function gerarPDF(ns){
    const nome = ns.length===1 ? `${window.LANG==="en"?"Lesson":"Licao"}-${String(ns[0]).padStart(2,"0")}-${C.licoes[ns[0]].titulo}` : (window.LANG==="en"?"Revelation-Revelations-of-Hope":"Apocalipse-Revelacoes-de-Esperanca");
    const arquivo = (nome + "-" + E.aluno.nome.split(" ")[0]).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w-]+/g,"-") + ".pdf";
    toast(T("Gerando PDF…"));
    ns.forEach(n=>evento("pdf", n));
    try{
      if(!window.pdfMake) await carregarScript("assets/vendor/pdfmake.min.js");
      if(!window.pdfMake.vfs || !Object.keys(window.pdfMake.vfs).length) await carregarScript("assets/vendor/vfs_fonts.js");
      const conteudo = []; ns.forEach((n,i)=>conteudo.push(...docLicao(n, i===0)));
      const doc = {
        pageSize:"A4", pageMargins:[40,40,40,50], content:conteudo,
        defaultStyle:{fontSize:10, lineHeight:1.2, color:"#222"},
        footer:(pag,tot)=>({columns:[{text:`${C.credito} ${C.creditoUrl.replace("https://","")}${window.LANG==="en" ? " Translated from the Portuguese with the help of artificial intelligence, faithfully and without any changes or improvements." : ""}`, fontSize:7, color:"#888"},{text:`${pag}/${tot}`, width:30, alignment:"right", fontSize:7, color:"#888"}], margin:[40,15,40,0]}),
        info:{title: nome.replace(/-/g," "), author: E.aluno.nome}
      };
      pdfMake.createPdf(doc).download(arquivo);
    } catch(e){
      console.error(e);
      toast("Não foi possível gerar o PDF agora. Tente novamente.");
    }
  }

  // ---------------- Início ----------------
  $("#btn-sair").onclick = ()=>{
    if(!E.aluno) return;
    const m = modal(`<h3>Sair deste aparelho?</h3><p>Suas respostas continuam guardadas. Para voltar, use “Já tenho cadastro” com seu e-mail e telefone.</p>
      <div style="display:flex;gap:10px;margin-top:14px"><button class="btn btn-sec" id="m-nao">Cancelar</button><button class="btn btn-pri" id="m-sim">Sair</button></div>`);
    $("#m-nao",m).onclick=()=>m.remove();
    $("#m-sim",m).onclick=()=>{ enviarPendentes(); E = {aluno:null, progresso:{}, pendentes:[]}; gravar(); m.remove(); location.hash="#/"; rota(); };
  };
  // tema claro / escuro (fica salvo neste aparelho)
  function aplicarTema(t){
    document.documentElement.dataset.tema = t;
    const b = $("#btn-tema"); if(b){ b.textContent = t==="escuro" ? "☀️" : "🌙"; b.title = t==="escuro" ? "Usar tema claro" : "Usar tema escuro"; b.setAttribute("aria-label", b.title); }
    const m = document.querySelector('meta[name="theme-color"]'); if(m) m.content = "#0b1430";
  }
  aplicarTema(document.documentElement.dataset.tema || "claro");
  $("#btn-tema").onclick = ()=>{
    const t = document.documentElement.dataset.tema==="escuro" ? "claro" : "escuro";
    try{ localStorage.setItem("apoc_tema", t); }catch(e){}
    aplicarTema(t);
  };
  // tamanho da letra (vale para todas as telas e fica salvo neste aparelho)
  const NIVEIS_FONTE = [85, 100, 115, 130, 145, 160, 180];
  let fonteAtual = (()=>{ try{ return Number(localStorage.getItem("apoc_fonte"))||100; }catch(_){ return 100; } })();
  function aplicarFonte(v){
    fonteAtual = v; document.documentElement.style.fontSize = v===100 ? "" : v+"%";
    try{ v===100 ? localStorage.removeItem("apoc_fonte") : localStorage.setItem("apoc_fonte", String(v)); }catch(_){}
    $("#fonte-valor").textContent = v+"%";
    $("#fonte-menos").disabled = v<=NIVEIS_FONTE[0]; $("#fonte-mais").disabled = v>=NIVEIS_FONTE[NIVEIS_FONTE.length-1];
  }
  const passoFonte = d=>{ const i = NIVEIS_FONTE.indexOf(fonteAtual); const j = i<0 ? NIVEIS_FONTE.indexOf(100) : Math.min(NIVEIS_FONTE.length-1, Math.max(0, i+d)); aplicarFonte(NIVEIS_FONTE[j]); };
  aplicarFonte(fonteAtual);
  // idioma (português / inglês)
  function trocarIdioma(){
    try{ localStorage.setItem("apoc_lang", window.LANG==="en" ? "pt" : "en"); }catch(_){}
    if(/[?&]lang=/.test(location.search)) location.href = location.pathname + location.hash;
    else location.reload();
  }
  $("#btn-idioma").textContent = window.LANG==="en" ? "PT" : "EN";
  $("#btn-idioma").title = window.LANG==="en" ? "Ver em português" : "View in English";
  $("#btn-idioma").onclick = trocarIdioma;
  document.addEventListener("click", e=>{ if(e.target.closest("[data-trocar-idioma]")) trocarIdioma(); });
  $("#btn-fonte").onclick = e=>{ e.stopPropagation(); const pf=$("#painel-fonte"); pf.classList.toggle("oculto"); $("#btn-fonte").setAttribute("aria-expanded", String(!pf.classList.contains("oculto"))); };
  $("#fonte-menos").onclick = ()=>passoFonte(-1);
  $("#fonte-mais").onclick = ()=>passoFonte(1);
  $("#fonte-padrao").onclick = ()=>aplicarFonte(100);
  // escolha da voz da leitura (voz do aparelho)
  function montarVozes(){
    const sel = $("#sel-voz"); if(!sel) return;
    const vs = Leitor.vozes(); const atual = Leitor.voz();
    $("#pf-voz").classList.toggle("oculto", !vs.length);
    sel.innerHTML = vs.map(v=>`<option value="${esc(v.voiceURI||v.name)}"${atual&&v===atual?" selected":""}>${esc(v.name)} (${esc(v.lang)})</option>`).join("");
  }
  if("speechSynthesis" in window){
    montarVozes(); speechSynthesis.addEventListener("voiceschanged", montarVozes);
    $("#sel-voz").onchange = e=>{ try{ localStorage.setItem("apoc_voz_"+window.LANG, e.target.value); }catch(_){} };
    $("#testar-voz").onclick = ()=>{
      try{ speechSynthesis.cancel(); }catch(_){}
      const u = new SpeechSynthesisUtterance(window.LANG==="en" ? "Blessed is he that readeth, and they that hear the words of this prophecy." : "Bem-aventurados aqueles que leem e aqueles que ouvem as palavras da profecia.");
      u.lang = window.LANG==="en"?"en-US":"pt-BR"; u.rate = Leitor.velocidade; const v = Leitor.voz(); if(v) u.voice = v;
      speechSynthesis.speak(u);
    };
  }
  document.addEventListener("click", e=>{ const pf=$("#painel-fonte"); if(!pf.classList.contains("oculto") && !e.target.closest("#painel-fonte,#btn-fonte")) { pf.classList.add("oculto"); $("#btn-fonte").setAttribute("aria-expanded","false"); } });
  // aviso de nova versão: confere ao abrir, ao voltar para o app e a cada 10 minutos
  async function verificarAtualizacao(){
    if(!VERSAO_APP || location.protocol==="file:") return;
    try{
      const r = await fetch("versao.json?t=" + Date.now(), {cache:"no-store"});
      if(!r.ok) return;
      const j = await r.json();
      if(j.v && j.v !== VERSAO_APP && !$("#aviso-versao")){
        const d = document.createElement("div"); d.id = "aviso-versao"; d.className = "aviso-versao"; d.setAttribute("role","status");
        d.innerHTML = `<span>✨ Nova versão disponível</span><button id="btn-atualizar">Atualizar</button><button class="fecha-versao" aria-label="Agora não">✕</button>`;
        document.body.appendChild(d);
        $("#btn-atualizar").onclick = atualizarApp;
        d.querySelector(".fecha-versao").onclick = ()=>d.remove();
      }
    }catch(_){}
  }
  async function atualizarApp(){
    const b = $("#btn-atualizar"); if(b){ b.disabled = true; b.textContent = "Atualizando…"; }
    try{ enviarPendentes(); }catch(_){}
    try{
      if("serviceWorker" in navigator){
        const reg = await navigator.serviceWorker.getRegistration();
        if(reg){ await reg.update(); if(reg.waiting) reg.waiting.postMessage("atualizar"); }
      }
      if(window.caches){ for(const k of await caches.keys()) await caches.delete(k); }
    }catch(_){}
    setTimeout(()=>location.reload(), 300);
  }
  setTimeout(verificarAtualizacao, 2500);
  setInterval(verificarAtualizacao, 10*60*1000);
  document.addEventListener("visibilitychange", ()=>{
    if(document.visibilityState==="visible"){ verificarAtualizacao(); sincronizar(); }
    else { if(E.aluno && E.pendentes.length){ clearTimeout(timerSalvar); enviarPendentes(); } }   // saiu do app: envia já
  });
  window.addEventListener("pagehide", ()=>{ if(E.aluno && E.pendentes.length) enviarPendentes(); });
  if(API.modoDemo) $("#aviso-demo").classList.remove("oculto");
  if(E.aluno && E.pendentes.length) enviarPendentes();
  if(E.aluno) carregarGabarito();
  if(E.aluno) setTimeout(()=>sincronizar(true), 800);
  rota();
// ---------- escolha da letra em "relacionar colunas" (lista grande, igual em todo celular) ----------
  document.addEventListener("click", e=>{
    const b = e.target.closest(".rel-btn"); if(!b) return;
    const sel = b.parentElement.querySelector("select"), rel = b.closest(".relacionar");
    const esq = [...rel.querySelectorAll(".rel-esq div")].map(d=>d.textContent);
    const fundo = document.createElement("div"); fundo.className = "rel-escolha-fundo modal-fundo";
    const caixa = document.createElement("div"); caixa.className = "rel-escolha"; caixa.setAttribute("role","listbox");
    const frase = b.nextElementSibling ? b.nextElementSibling.textContent : "";
    caixa.innerHTML = `<p class="rel-escolha-frase">${esc(frase)}</p>` + esq.map(t=>{ const l = (t.match(/^([a-h])\)/)||[])[1]; return l ? `<button type="button" role="option" data-l="${l}" class="${sel.value===l?"atual":""}"><b>${l}</b><span>${esc(t.replace(/^[a-h]\)\s*/,""))}</span></button>` : ""; }).join("")
      + `<button type="button" data-l="" class="limpar">${esc(T("Deixar em branco"))}</button>`;
    caixa.style.fontSize = getComputedStyle(b.nextElementSibling || b).fontSize; fundo.appendChild(caixa); document.body.appendChild(fundo);
    const fechar = ()=>{ fundo.remove(); b.focus(); };
    fundo.addEventListener("click", ev=>{
      const o = ev.target.closest("button[data-l]");
      if(o){ sel.value = o.dataset.l; b.innerHTML = o.dataset.l || "&nbsp;"; sel.dispatchEvent(new Event("input",{bubbles:true})); sel.dispatchEvent(new Event("change",{bubbles:true})); fechar(); }
      else if(ev.target===fundo) fechar();
    });
    const k = ev=>{ if(ev.key==="Escape"){ fechar(); document.removeEventListener("keydown", k); } }; document.addEventListener("keydown", k);
  });
})();
