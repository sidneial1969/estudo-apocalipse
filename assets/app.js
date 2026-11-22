(function(){
  const C = window.CURSO, CFG = window.CONFIG;
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
  const app = $("#app");
  const ESTADO_KEY = "apoc_estado";

  function esc(s){ return String(s??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function hoje(){ return new Date().toLocaleDateString("pt-BR"); }
  function toast(msg, ms=2600){
    const t = document.createElement("div"); t.className="toast"; t.textContent=msg;
    document.body.appendChild(t); setTimeout(()=>t.remove(), ms);
  }
  function dispositivo(){ return /Mobi|Android|iPhone/i.test(navigator.userAgent) ? "celular" : "computador"; }

  // ---------------- Estado ----------------
  let E = carregar();
  function carregar(){ try{ return JSON.parse(localStorage.getItem(ESTADO_KEY)) || {aluno:null, progresso:{}, pendentes:[]}; }catch(e){ return {aluno:null, progresso:{}, pendentes:[]}; } }
  function gravar(){ try{ localStorage.setItem(ESTADO_KEY, JSON.stringify(E)); }catch(e){} }
  function prog(n){ if(!E.progresso[n]) E.progresso[n] = {respostas:{}, concluida:false}; return E.progresso[n]; }

  const params = new URLSearchParams(location.search);
  if(params.get("turma")) { E.turma = params.get("turma"); gravar(); }

  let timerSalvar = null;
  function salvarDepois(n){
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
      const r = await API.chamar("salvar", {id:E.aluno.id, licao:n, dados:E.progresso[n]});
      if(r && r.ok) E.pendentes = E.pendentes.filter(x=>x!==n);
    }
    gravar();
    const s = $("#status-salvo"); if(s) s.textContent = E.pendentes.length ? "Salvo neste aparelho" : "✓ Respostas salvas";
  }
  function evento(ev, licao){ if(E.aluno) API.chamar("evento", {id:E.aluno.id, evento:ev, licao:licao||"", dispositivo:dispositivo()}); }

  // ---------------- Topo / rodapé ----------------
  function topo(){
    $("#topo-usuario").textContent = E.aluno ? E.aluno.nome.split(" ")[0] : "";
    $("#btn-sair").classList.toggle("oculto", !E.aluno);
  }
  const CREDITO = () => `<p class="credito">${esc(C.credito)} <a href="${C.creditoUrl}" target="_blank" rel="noopener">${C.creditoUrl.replace("https://","")}</a>.<br>Texto bíblico da janela de consulta: Almeida (domínio público).</p>`;

  // ---------------- Rotas ----------------
  function rota(){
    Leitor.parar();
    const h = location.hash.replace(/^#\/?/,"");
    const [pag, arg] = h.split("/");
    topo();
    window.scrollTo(0,0);
    if(pag==="cadastro") return telaCadastro();
    if(pag==="entrar") return telaEntrar();
    if(!E.aluno) return telaInicio();
    if(pag==="apresentacao") return telaApresentacao();
    if(pag==="licao" && C.licoes[arg]) return telaLicao(Number(arg));
    return telaPainel();
  }
  window.addEventListener("hashchange", rota);

  // ---------------- Início ----------------
  const RAIOS = `<svg class="raios" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">${Array.from({length:24},(_,i)=>{const a=i*15*Math.PI/180;return `<line x1="200" y1="60" x2="${200+400*Math.cos(a)}" y2="${60+400*Math.sin(a)}" stroke="#fff" stroke-width="${i%2?1:3}"/>`}).join("")}</svg>`;

  function telaInicio(){
    app.innerHTML = `
      <section class="capa">${RAIOS}
        <div class="sub">Estudo bíblico online</div>
        <h1>Apocalipse<br>Revelações de Esperança</h1>
        <p>21 lições para descobrir, no último livro da Bíblia, a esperança de que você precisa para viver. Estude no seu ritmo, ouça as lições e baixe suas respostas em PDF.</p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:22px;position:relative">
          <a class="btn btn-cl" href="#/cadastro">Começar agora</a>
          <a class="btn btn-sec" href="#/entrar" style="background:rgba(255,255,255,.15);color:#fff">Já tenho cadastro</a>
        </div>
      </section>
      <div class="container">
        <div class="cartao">
          <h2>Como funciona</h2>
          <p>📖 <b>Leia</b> cada lição e abra as passagens bíblicas com um toque.<br>
             🎧 <b>Ouça</b> o conteúdo e os comentários em áudio.<br>
             ✍️ <b>Responda</b> as perguntas — suas respostas ficam salvas.<br>
             📄 <b>Baixe</b> a lição preenchida em PDF quando quiser.</p>
        </div>
        ${CREDITO()}
      </div>`;
  }

  // ---------------- Termo LGPD ----------------
  function termoHTML(){
    return `<div class="termo">
      <h3>Termo de Consentimento para Tratamento de Dados Pessoais</h3>
      <p class="dica">Lei nº 13.709/2018 — Lei Geral de Proteção de Dados (LGPD) · versão ${esc(CFG.VERSAO_TERMO)}</p>
      <h4>1. Quem guarda os seus dados</h4>
      <p>Os dados são guardados pelo responsável por este site de estudo bíblico${CFG.RESPONSAVEL_NOME?` (${esc(CFG.RESPONSAVEL_NOME)})`:""}, que pode ser contatado pelo e-mail ${emailContato()}.</p>
      <h4>2. Quais dados coletamos</h4>
      <p>Nome, e-mail, telefone/WhatsApp, cidade e estado, igreja ou instrutor (opcional), as respostas que você registrar nas lições, seu progresso no curso e registros de acesso (data, lição acessada e tipo de aparelho).</p>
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
  function modal(html){
    const f = document.createElement("div"); f.className="modal-fundo";
    f.innerHTML = `<div class="modal" role="dialog"><button class="fecha" aria-label="Fechar">✕</button>${html}</div>`;
    f.addEventListener("click", e=>{ if(e.target===f || e.target.classList.contains("fecha")) f.remove(); });
    document.body.appendChild(f);
    return f;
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
        <div class="campo"><label>Telefone / WhatsApp</label><input name="telefone" type="tel" required placeholder="(65) 99999-9999" autocomplete="tel"></div>
        <div class="linha2">
          <div class="campo"><label>Cidade</label><input name="cidade" required autocomplete="address-level2"></div>
          <div class="campo"><label>UF</label><select name="uf" required><option value=""></option>${UFS.map(u=>`<option ${u==="MT"?"selected":""}>${u}</option>`).join("")}</select></div>
        </div>
        <div class="campo"><label>Igreja ou instrutor <span class="dica">(opcional)</span></label><input name="igreja"></div>
        <label class="aceite"><input type="checkbox" name="aceite" required>
          <span>Li e aceito o <a href="#" id="ver-termo">Termo de Consentimento (LGPD)</a> para o tratamento dos meus dados pessoais.</span></label>
        <div class="erro" id="erro"></div>
        <button class="btn btn-pri" style="width:100%;margin-top:10px">Começar o estudo</button>
      </form>
      <p style="text-align:center;margin-top:16px"><a href="#/entrar">Já tenho cadastro</a></p>
    </div>${CREDITO()}</div>`;
    $("#ver-termo").onclick = e=>{ e.preventDefault(); modal(termoHTML()); };
    $("#f").onsubmit = async e=>{
      e.preventDefault();
      const d = Object.fromEntries(new FormData(e.target));
      if(d.telefone.replace(/\D/g,"").length < 10) { $("#erro").textContent="Informe o telefone com DDD."; return; }
      d.versao_termo = CFG.VERSAO_TERMO; d.turma = E.turma || "";
      const b = e.target.querySelector("button"); b.disabled = true; b.textContent = "Aguarde…";
      const r = await API.chamar("cadastrar", d);
      b.disabled = false; b.textContent = "Começar o estudo";
      if(!r.ok){ $("#erro").textContent = r.erro || "Não foi possível cadastrar."; return; }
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
        <div class="campo"><label>Telefone / WhatsApp</label><input name="telefone" type="tel" required></div>
        <div class="erro" id="erro"></div>
        <button class="btn btn-pri" style="width:100%">Entrar</button>
      </form>
      <p style="text-align:center;margin-top:16px"><a href="#/cadastro">Ainda não tenho cadastro</a></p>
    </div></div>`;
    $("#f").onsubmit = async e=>{
      e.preventDefault();
      const r = await API.chamar("entrar", Object.fromEntries(new FormData(e.target)));
      if(!r.ok){ $("#erro").textContent = r.erro; return; }
      entrarCom(r); toast("Bem-vindo de volta!");
    };
  }
  function entrarCom(r){
    E.aluno = r.aluno;
    // junta o que já está neste aparelho com o que veio da planilha (mantém o mais completo)
    Object.entries(r.progresso||{}).forEach(([n,p])=>{
      const loc = E.progresso[n];
      if(!loc || (p.concluida && !loc.concluida) || Object.keys(p.respostas||{}).length > Object.keys(loc.respostas||{}).length) E.progresso[n] = p;
    });
    gravar(); evento("entrou");
    location.hash = "#/painel";
  }

  // ---------------- Painel ----------------
  function telaPainel(){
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
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px">
        <button class="btn btn-sec" id="pdf-todas">📄 Baixar todas as minhas lições (PDF)</button>
        ${CFG.WHATSAPP_INSTRUTOR?`<a class="btn btn-wa" target="_blank" rel="noopener" href="https://wa.me/${CFG.WHATSAPP_INSTRUTOR}?text=${encodeURIComponent("Olá! Estou fazendo o estudo Apocalipse: Revelações de Esperança e gostaria de conversar com um instrutor.")}">💬 Falar com um instrutor</a>`:""}
      </div>
      ${CREDITO()}
    </div>`;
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
        <button class="btn btn-pri btn-peq" id="ouvir-tudo">▶ Ouvir</button>
      </div></div>
      <div class="container"><div class="texto-serif" id="ap">${a.paragrafos.map(p=>`<p>${esc(p)}</p>`).join("")}<p class="assin">${esc(a.assinatura)}</p></div>
      <p style="text-align:center"><a class="btn btn-pri" href="#/licao/1">Começar a Lição 1 →</a></p>${CREDITO()}</div>`;
    $("#ouvir-tudo").onclick = ()=> Leitor.alternar($$("#ap p").map(el=>({el, texto:el.textContent})), $("#ouvir-tudo"));
  }

  // ---------------- Lição ----------------
  function cabecalho(num, titulo){
    // ilustração original (vetorial): luz se abrindo sobre um livro
    return `<header class="cab-licao">
      <svg viewBox="0 0 800 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs><radialGradient id="luz" cx="70%" cy="35%" r="60%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
        <rect width="800" height="220" fill="url(#luz)"/>
        ${Array.from({length:14},(_,i)=>`<path d="M560 90 L${560+700*Math.cos((i*13-90)*Math.PI/180)} ${90+700*Math.sin((i*13-90)*Math.PI/180)} L${560+700*Math.cos((i*13-86)*Math.PI/180)} ${90+700*Math.sin((i*13-86)*Math.PI/180)}Z" fill="#fff" opacity=".06"/>`).join("")}
        <g transform="translate(470 120)" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2.5">
          <path d="M0 40 Q45 22 90 40 Q135 22 180 40 L180 0 Q135 -18 90 0 Q45 -18 0 0Z"/><path d="M90 0 V40"/>
        </g>
      </svg>
      <div class="faixa"><div class="losango-g"><span>${num}</span></div><h1>${esc(titulo)}</h1></div>
    </header>`;
  }

  function respondida(q, r){
    if(r==null) return false;
    if(q.tipo==="linhas") return String(r).trim().length>0;
    if(q.tipo==="lacunas") return Array.isArray(r) && r.some(x=>String(x||"").trim());
    if(q.tipo==="opcoes") return Array.isArray(r) && r.length>0;
    if(q.tipo==="vf") return r && Object.keys(r).length>0;
    return false;
  }

  function htmlResposta(q, r){
    const id = `q${q.n}`;
    if(q.tipo==="linhas")
      return `<textarea data-q="${q.n}" rows="${Math.max(q.linhas,1)}" aria-label="Resposta da pergunta ${q.n}" placeholder="Escreva sua resposta…">${esc(r||"")}</textarea>`;
    if(q.tipo==="lacunas"){
      const partes = q.texto.split("___"); r = r||[];
      return `<div class="lacunas">${partes.map((p,i)=> esc(p) + (i<partes.length-1 ? `<input class="lacuna" data-q="${q.n}" data-i="${i}" value="${esc(r[i]||"")}" aria-label="Lacuna ${i+1}">` : "")).join("")}</div>`;
    }
    if(q.tipo==="opcoes"){
      r = r||[];
      return q.opcoes.map((o,i)=>`<label class="opcao"><input type="checkbox" data-q="${q.n}" data-i="${i}" ${r.includes(i)?"checked":""}><span>${esc(o)}</span></label>`).join("");
    }
    if(q.tipo==="vf"){
      r = r||{};
      return `<p class="vf-inst">${esc(q.instrucao)}</p>` + q.itens.map((it,i)=>`<div class="vf"><span class="bt">
        <button type="button" data-q="${q.n}" data-i="${i}" data-v="V" class="${r[i]==="V"?"on":""}" aria-label="Verdadeiro">V</button>
        <button type="button" data-q="${q.n}" data-i="${i}" data-v="F" class="${r[i]==="F"?"on":""}" aria-label="Falso">F</button></span><span>${esc(it)}</span></div>`).join("");
    }
    return "";
  }

  const ICONE_LIVRO = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/></svg>`;

  function telaLicao(n){
    const L = C.licoes[n], P = prog(n);
    const sempre = CFG.MOSTRAR_COMENTARIO==="sempre";
    app.innerHTML = `${cabecalho(n, L.titulo)}
      <div class="ferramentas"><div class="in">
        <a class="btn btn-sec btn-peq" href="#/painel">← Lições</a>
        <span class="esp"><span class="salvo" id="status-salvo"></span></span>
        <select id="vel" aria-label="Velocidade da leitura"><option value="0.85">0.85×</option><option value="1" selected>1×</option><option value="1.15">1.15×</option><option value="1.3">1.3×</option></select>
        <button class="btn btn-pri btn-peq" id="ouvir-tudo">▶ Ouvir lição</button>
        <button class="btn btn-sec btn-peq" id="btn-pdf">📄 PDF</button>
      </div></div>
      <main class="container">
        <section class="intro" id="intro">${L.intro.map(p=>`<p>${esc(p)}</p>`).join("")}</section>
        <div class="acoes-p"><button class="btn btn-sec btn-peq" data-ouvir="intro">🔊 Ouvir introdução</button></div>
        ${L.perguntas.map(q=>{
          const r = P.respostas[q.n], ok = respondida(q, r);
          return `<article class="pergunta ${ok?"respondida":""}" id="p${q.n}">
            <div class="enun"><span class="n">${q.n}</span><span class="q">${esc(q.pergunta)} <button class="ref" data-ref="${esc(q.ref)}">${ICONE_LIVRO}${esc(q.ref)}</button></span></div>
            <div class="resp">${htmlResposta(q, r)}</div>
            <div class="coment ${sempre||ok?"":"oculto"}" id="c${q.n}">${q.comentario.map(p=>`<p>${esc(p)}</p>`).join("")}</div>
            <div class="acoes-p">
              <button class="btn btn-sec btn-peq" data-ouvir="${q.n}">🔊 Ouvir</button>
              ${sempre?"":`<button class="btn btn-sec btn-peq ${ok?"oculto":""}" data-vercom="${q.n}">💬 Ver comentário</button>`}
            </div>
          </article>`;
        }).join("")}
        ${L.compromisso?`<section class="compromisso" id="comp">
          <h3>Meu compromisso:</h3><p>${esc(L.compromisso)}</p>
          <label class="opcao" style="padding-left:0"><input type="checkbox" id="comp-ok" ${P.compromisso&&P.compromisso.aceito?"checked":""}><span>Assumo este compromisso.</span></label>
          <div class="ass"><span>Assinatura:</span><input type="text" id="comp-ass" placeholder="Digite seu nome" value="${esc(P.compromisso&&P.compromisso.assinatura||"")}"></div>
          <div class="ass"><span>Data:</span><b id="comp-data">${esc(P.compromisso&&P.compromisso.data||"___/___/_____")}</b></div>
          <div class="acoes-p"><button class="btn btn-sec btn-peq" data-ouvir="comp">🔊 Ouvir</button></div>
        </section>`:""}
        <div class="rodape-licao">
          <button class="btn btn-sec" id="btn-pdf2">📄 Baixar lição em PDF</button>
          <button class="btn btn-pri" id="concluir">${P.concluida?"✓ Lição concluída":"Concluir lição"}</button>
        </div>
        ${C.licoes[n+1]?`<p style="text-align:right;margin-top:12px"><a href="#/licao/${n+1}">Próxima lição: ${esc(C.licoes[n+1].titulo)} →</a></p>`:""}
        ${CREDITO()}
      </main>`;
    evento("abriu_licao", n);
    $("#status-salvo").textContent = E.pendentes.includes(n) ? "Salvo neste aparelho" : (Object.keys(P.respostas).length ? "✓ Respostas salvas" : "");

    const pergunta = k => L.perguntas.find(q=>q.n===Number(k));
    function marcar(k){
      const q = pergunta(k), ok = respondida(q, P.respostas[k]);
      $("#p"+k).classList.toggle("respondida", ok);
      if(ok){ $("#c"+k).classList.remove("oculto"); const b=$(`[data-vercom="${k}"]`); if(b) b.classList.add("oculto"); }
    }

    // respostas
    const main = $("main", app);
    main.addEventListener("input", e=>{
      const t = e.target, k = t.dataset.q; if(!k) return;
      const q = pergunta(k);
      if(q.tipo==="linhas"){ P.respostas[k] = t.value; autoAltura(t); }
      if(q.tipo==="lacunas"){ const a = P.respostas[k]||[]; a[Number(t.dataset.i)] = t.value; P.respostas[k]=a; t.style.width = Math.max(9, t.value.length*0.62+2)+"em"; }
      if(q.tipo==="opcoes"){ P.respostas[k] = $$(`input[data-q="${k}"]:checked`).map(x=>Number(x.dataset.i)); marcar(k); }
      salvarDepois(n);
    });
    main.addEventListener("change", e=>{ const k=e.target.dataset.q; if(k) marcar(k); });
    $$(".vf button").forEach(b=>b.onclick = ()=>{
      const k=b.dataset.q, i=b.dataset.i, r=P.respostas[k]||{};
      r[i] = r[i]===b.dataset.v ? undefined : b.dataset.v; if(!r[i]) delete r[i];
      P.respostas[k]=r;
      $$(`.vf button[data-q="${k}"][data-i="${i}"]`).forEach(x=>x.classList.toggle("on", x.dataset.v===r[i]));
      marcar(k); salvarDepois(n);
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
        salvarDepois(n);
      };
      $("#comp-ok").onchange = atualizaComp; $("#comp-ass").oninput = atualizaComp;
    }

    // referências bíblicas
    $$(".ref").forEach(b=>b.onclick=()=>abrirReferencia(b.dataset.ref));

    // áudio
    const blocos = {
      intro: ()=>[{el:$("#intro"), texto:`Lição ${n}. ${L.titulo}. ` + L.intro.join(" ")}],
      comp: ()=>[{el:$("#comp"), texto:"Meu compromisso: " + L.compromisso}]
    };
    function blocoPergunta(q){
      const lista = [{el:$(`#p${q.n} .enun`), texto:`Pergunta ${q.n}. ${q.pergunta} ${Biblia.falada(q.ref)}.`}];
      if(q.tipo==="lacunas") lista.push({el:$(`#p${q.n} .resp`), texto:q.texto.replace(/___/g," … ")});
      if(q.tipo==="opcoes") lista.push({el:$(`#p${q.n} .resp`), texto:"Alternativas: " + q.opcoes.join(" ")});
      if(q.tipo==="vf") lista.push({el:$(`#p${q.n} .resp`), texto:q.instrucao + " " + q.itens.join(" ")});
      lista.push({el:$("#c"+q.n), texto:"Comentário. " + q.comentario.join(" "), revelar:true});
      return lista;
    }
    $$("[data-ouvir]").forEach(b=>b.onclick=()=>{
      const k=b.dataset.ouvir;
      Leitor.alternar(blocos[k] ? blocos[k]() : blocoPergunta(pergunta(k)), b);
      evento("audio", n);
    });
    $("#ouvir-tudo").onclick = ()=>{
      let fila = blocos.intro(); L.perguntas.forEach(q=>fila=fila.concat(blocoPergunta(q)));
      if(L.compromisso) fila = fila.concat(blocos.comp());
      Leitor.alternar(fila, $("#ouvir-tudo")); evento("audio", n);
    };
    $("#vel").onchange = e=>Leitor.velocidade = Number(e.target.value);
    $("#vel").value = String(Leitor.velocidade);

    // PDF / concluir
    $("#btn-pdf").onclick = $("#btn-pdf2").onclick = ()=>gerarPDF([n]);
    $("#concluir").onclick = ()=>{
      const faltam = L.perguntas.filter(q=>!respondida(q, P.respostas[q.n])).length;
      const fim = ()=>{
        P.concluida = true; P.dataConclusao = new Date().toISOString();
        salvarDepois(n); evento("concluiu_licao", n);
        $("#concluir").textContent = "✓ Lição concluída";
        const m = modal(`<h3>🎉 Lição ${n} concluída!</h3><p>Parabéns por mais um passo no estudo do Apocalipse.</p>
          <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px">
            <button class="btn btn-sec" id="m-pdf">📄 Baixar em PDF</button>
            ${C.licoes[n+1]?`<a class="btn btn-pri" href="#/licao/${n+1}">Próxima lição →</a>`:`<a class="btn btn-pri" href="#/painel">Voltar às lições</a>`}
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

  // ---------------- Janela da Bíblia ----------------
  async function abrirReferencia(ref){
    const a = Biblia.analisar(ref);
    const m = modal(`<h3>${esc(ref)}</h3><p class="dica">Tradução: Almeida (domínio público)</p><div class="versiculo" id="vers">Carregando…</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
        <button class="btn btn-sec btn-peq" id="ouvir-v">🔊 Ouvir</button>
        ${a?`<a class="btn btn-sec btn-peq" target="_blank" rel="noopener" href="${a.ara}">Ler na Bíblia Online (ARA) ↗</a>`:""}
      </div>`);
    try{
      const {dados} = await Biblia.buscar(ref);
      const v = $("#vers", m);
      v.innerHTML = (dados.verses||[]).map(x=>`<sup>${x.verse}</sup>${esc(x.text.trim())}`).join(" ");
      $("#ouvir-v", m).onclick = e=>Leitor.alternar([{el:v, texto:ref+". "+v.textContent.replace(/\d+/g," ")}], e.target);
      m.addEventListener("click", ()=>{ if(!document.body.contains(m)) Leitor.parar(); });
    } catch(e){
      $("#vers", m).innerHTML = `<p>Não foi possível carregar o texto agora. Toque em <b>“Ler na Bíblia Online”</b> para abrir a passagem.</p>`;
      $("#ouvir-v", m).classList.add("oculto");
    }
  }

  // ---------------- Leitura em áudio ----------------
  const Leitor = {
    velocidade: 1, fila:[], i:0, botao:null, ativo:false,
    voz(){
      const vs = speechSynthesis.getVoices().filter(v=>/pt[-_]BR/i.test(v.lang));
      return vs.find(v=>/Google|Francisca|Luciana|Natural|Online/i.test(v.name)) || vs[0] || speechSynthesis.getVoices().find(v=>/^pt/i.test(v.lang));
    },
    alternar(fila, botao){
      if(!("speechSynthesis" in window)) return toast("Seu navegador não tem leitura em voz alta.");
      const mesmo = this.ativo && this.botao===botao;
      this.parar();
      if(mesmo) return;
      this.fila = fila; this.i = 0; this.botao = botao; this.ativo = true;
      botao.dataset.txt = botao.textContent; botao.textContent = "⏹ Parar";
      this.proximo();
    },
    proximo(){
      if(!this.ativo) return;
      $$(".ouvindo").forEach(x=>x.classList.remove("ouvindo"));
      const b = this.fila[this.i++];
      if(!b) return this.parar();
      if(b.revelar && b.el) { b.el.classList.remove("oculto"); const vb = $(`[data-vercom="${b.el.id.slice(1)}"]`); if(vb) vb.classList.add("oculto"); }
      if(b.el){ b.el.classList.add("ouvindo"); b.el.scrollIntoView({behavior:"smooth", block:"center"}); }
      // divide em frases (o Chrome corta falas muito longas)
      const partes = b.texto.match(/[^.!?…]+[.!?…]*["”»]?\s*/g) || [b.texto];
      let j = 0;
      const fala = ()=>{
        if(!this.ativo) return;
        if(j>=partes.length) return this.proximo();
        const u = new SpeechSynthesisUtterance(partes[j++].replace(/[“”"]/g,""));
        u.lang = "pt-BR"; u.rate = this.velocidade; const v = this.voz(); if(v) u.voice = v;
        u.onend = fala; u.onerror = fala;
        speechSynthesis.speak(u);
      };
      fala();
    },
    parar(){
      this.ativo = false;
      try{ speechSynthesis.cancel(); }catch(e){}
      $$(".ouvindo").forEach(x=>x.classList.remove("ouvindo"));
      if(this.botao && this.botao.dataset.txt) this.botao.textContent = this.botao.dataset.txt;
      this.botao = null;
    }
  };
  if("speechSynthesis" in window) speechSynthesis.onvoiceschanged = ()=>{};

  // ---------------- PDF ----------------
  function htmlPDF(n){
    const L = C.licoes[n], P = E.progresso[n] || {respostas:{}};
    const R = P.respostas || {};
    const corpo = L.perguntas.map(q=>{
      const r = R[q.n]; let resp = "";
      if(q.tipo==="linhas"){
        const txt = String(r||"").trim();
        resp = txt ? `<div class="r">${esc(txt).replace(/\n/g,"<br>")}</div>` : Array.from({length:q.linhas},()=>`<div class="r"></div>`).join("");
      }
      if(q.tipo==="lacunas"){ const p=q.texto.split("___"), a=r||[]; resp = `<p>${p.map((x,i)=>esc(x)+(i<p.length-1?`<span class="lac">${esc(a[i]||" ".repeat(18))}</span>`:"")).join("")}</p>`; }
      if(q.tipo==="opcoes"){ const a=r||[]; resp = q.opcoes.map((o,i)=>`<div><span class="cx">${a.includes(i)?"✓":""}</span>${esc(o)}</div>`).join(""); }
      if(q.tipo==="vf"){ const a=r||{}; resp = `<div>${esc(q.instrucao)}</div>` + q.itens.map((o,i)=>`<div><span class="cx">${a[i]||""}</span>${esc(o)}</div>`).join(""); }
      return `<div class="pq"><div class="t"><b>${q.n}</b>${esc(q.pergunta)} <i>${esc(q.ref)}</i></div>${resp}<div class="cm">${q.comentario.map(esc).join("<br>")}</div></div>`;
    }).join("");
    const c = P.compromisso || {};
    return `<div class="pdf" style="${n!==undefined?"":""}">
      <div class="pdf-cab"><div class="l"><span>${n}</span></div><h1>${esc(L.titulo)}</h1></div>
      <div class="aluno">Aluno(a): <b>${esc(E.aluno.nome)}</b> · ${esc(E.aluno.cidade||"")}${E.aluno.uf?"/"+esc(E.aluno.uf):""} · Gerado em ${hoje()}${P.concluida?" · Lição concluída":""}</div>
      ${L.intro.map(p=>`<p class="intro-p">${esc(p)}</p>`).join("")}
      ${corpo}
      ${L.compromisso?`<div class="comp"><h3>Meu compromisso:</h3><p>${esc(L.compromisso)}</p>
        <div>Assinatura: <span class="lac">${esc(c.aceito?c.assinatura:" ".repeat(40))}</span></div>
        <div style="margin-top:6px">Data: <span class="lac">${esc(c.data||" ".repeat(14))}</span></div></div>`:""}
      <div class="rod">${esc(C.credito)} ${C.creditoUrl.replace("https://","")}</div>
    </div>`;
  }
  function carregarScript(src){
    return new Promise((ok,erro)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=erro; document.head.appendChild(s); });
  }
  async function gerarPDF(ns){
    const area = $("#area-pdf");
    area.innerHTML = `<div id="pdf-doc" style="width:740px;background:#fff">${ns.map((n,i)=>`<div style="${i?"page-break-before:always":""}">${htmlPDF(n)}</div>`).join("")}</div>`;
    const nome = ns.length===1 ? `Licao-${String(ns[0]).padStart(2,"0")}-${C.licoes[ns[0]].titulo}` : "Apocalipse-Revelacoes-de-Esperanca";
    const arquivo = (nome + "-" + E.aluno.nome.split(" ")[0]).normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w-]+/g,"-") + ".pdf";
    toast("Gerando PDF…");
    ns.forEach(n=>evento("pdf", n));
    try{
      if(!window.html2pdf) await carregarScript("assets/vendor/html2pdf.bundle.min.js");
      await html2pdf().set({
        margin:[10,8,12,8], filename:arquivo,
        image:{type:"jpeg", quality:0.95},
        html2canvas:{scale:2, useCORS:true, scrollX:0, scrollY:0},
        jsPDF:{unit:"mm", format:"a4", orientation:"portrait"},
        pagebreak:{mode:["css","avoid-all"]}
      }).from($("#pdf-doc")).save();
    } catch(e){
      console.error(e);
      // plano B: janela de impressão do navegador ("Salvar como PDF")
      window.print();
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
  if(API.modoDemo) $("#aviso-demo").classList.remove("oculto");
  if(E.aluno && E.pendentes.length) enviarPendentes();
  rota();
})();
