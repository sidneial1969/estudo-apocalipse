(function(){
  const C = window.CURSO;
  const $ = (s,el=document)=>el.querySelector(s), $$=(s,el=document)=>Array.from(el.querySelectorAll(s));
  const app = $("#app");
  const DIA = 864e5;
  // "Lição atual" e "Concluídas" calculadas pelas respostas gravadas (não por lições só abertas para olhar):
  // lição atual = a lição não concluída com respostas mais recentes; se não houver, a próxima depois das concluídas.
  function recalcularProgresso(D){
    const por = {};
    (D.respostas||[]).forEach(r=>{ (por[r.id_aluno] = por[r.id_aluno] || []).push(r); });
    (D.alunos||[]).forEach(a=>{
      const rs = por[a.id] || [];
      const concl = new Set(rs.filter(r=>r.concluida==="SIM").map(r=>Number(r.licao)));
      let atual = 0, quando = "";
      rs.forEach(r=>{
        const n = Number(r.licao); if(concl.has(n)) return;
        let tem = false; try{ const d = JSON.parse(r.dados||"{}"); tem = Object.keys(d.respostas||{}).length>0; }catch(_){}
        if(tem && String(r.atualizado_em||"") >= quando){ quando = String(r.atualizado_em||""); atual = n; }
      });
      if(!atual && concl.size){ for(let n=1; n<=C.totalLicoes; n++){ if(!concl.has(n)){ atual = n; break; } } }
      a.licoes_concluidas = concl.size;
      a.licao_atual = atual || "";
    });
  }
  const VERSAO_ADM = ((document.currentScript && document.currentScript.src.match(/[?&]v=(\d+)/)) || [])[1] || "";
  let D = null, senha = sessionStorage.getItem("apoc_admin") || "";
  const F = {periodo:"30", cidade:"", turma:"", busca:"", ordem:"ultimo_acesso", desc:true};

  function esc(s){ return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }
  function dt(s){ const d = new Date(s); return isNaN(d) ? null : d; }
  function fmt(s){ const d=dt(s); return d ? d.toLocaleDateString("pt-BR") : "—"; }
  function dias(s){ const d=dt(s); return d ? Math.floor((Date.now()-d)/DIA) : 9999; }
  function cidadeDe(a){ return a.cidade ? `${a.cidade}${a.uf?"/"+a.uf:""}` : "Não informada"; }

  if(API.modoDemo) $("#aviso-demo").classList.remove("oculto");
  const bt = $("#btn-tema");
  const tema = t=>{ document.documentElement.dataset.tema=t; bt.textContent = t==="escuro"?"☀️":"🌙"; };
  tema(document.documentElement.dataset.tema||"claro");
  bt.onclick = ()=>{ const t = document.documentElement.dataset.tema==="escuro"?"claro":"escuro"; try{localStorage.setItem("apoc_tema",t);}catch(e){} tema(t); };

  // dica (tooltip) compartilhada
  const dica = $("#dica");
  document.addEventListener("mousemove", e=>{
    const t = e.target.closest("[data-dica]");
    if(!t){ dica.style.display="none"; return; }
    dica.textContent = t.dataset.dica; dica.style.display="block";
    dica.style.left = Math.min(e.clientX+12, innerWidth-dica.offsetWidth-8)+"px"; dica.style.top=(e.clientY-36)+"px";
  });

  function telaLogin(msg){
    app.innerHTML = `<div class="cartao" style="max-width:420px;margin:40px auto">
      <h2>Acesso restrito</h2><form id="f"><div class="campo"><label>Senha do administrador</label><input type="password" name="s" required autofocus></div>
      <div class="erro">${esc(msg||"")}</div><button class="btn btn-pri" style="width:100%">Entrar</button></form></div>`;
    $("#f").onsubmit = e=>{ e.preventDefault(); senha = e.target.s.value; carregar(); };
  }

  async function carregar(){
    app.innerHTML = `<p style="text-align:center;margin-top:60px">Carregando dados…</p>`;
    const r = await API.chamar("admin", {senha});
    if(!r.ok){ sessionStorage.removeItem("apoc_admin"); return telaLogin(r.erro); }
    sessionStorage.setItem("apoc_admin", senha);
    D = r;
    // respostas do estudo em inglês ficam nas lições 101–121: marca o idioma e usa o número normal da lição
    (D.respostas||[]).forEach(x=>{ if(Number(x.licao)>100){ x.idioma = "en"; x.licao = Number(x.licao)-100; } });
    recalcularProgresso(D); $("#btn-atualizar").classList.remove("oculto"); $("#btn-sair").classList.remove("oculto"); $("#btn-cert").classList.remove("oculto");
    render();
  }
  $("#btn-atualizar").onclick = carregar;
  $("#btn-sair").onclick = ()=>{ sessionStorage.removeItem("apoc_admin"); senha=""; D=null; $("#btn-atualizar").classList.add("oculto"); $("#btn-sair").classList.add("oculto"); $("#btn-cert").classList.add("oculto"); telaLogin(); };
  $("#btn-cert").onclick = ()=>telaCertificados();

  function filtrados(){
    return D.alunos.filter(a=>
      (!F.cidade || cidadeDe(a)===F.cidade) &&
      (!F.turma || (a.turma||a.igreja||"—")===F.turma) &&
      (!F.busca || (a.nome+" "+a.email+" "+a.telefone).toLowerCase().includes(F.busca.toLowerCase())));
  }

  function render(){
    const todos = D.alunos;
    const cidades = [...new Set(todos.map(cidadeDe))].sort();
    const turmas = [...new Set(todos.map(a=>a.turma||a.igreja||"—"))].sort();
    const A = filtrados(), ids = new Set(A.map(a=>a.id));
    const per = Number(F.periodo);
    const R = D.respostas.filter(r=>ids.has(r.id_aluno));
    const X = D.acessos.filter(x=>ids.has(x.id_aluno) && dias(x.data) < per);

    const ativos7 = A.filter(a=>dias(a.ultimo_acesso)<7).length;
    const ativosP = new Set(X.map(x=>x.id_aluno)).size;
    const novos = A.filter(a=>dias(a.data_cadastro)<per).length;
    const formados = A.filter(a=>Number(a.licoes_concluidas)>=C.totalLicoes).length;
    const concl = R.filter(r=>r.concluida==="SIM").length;
    const media = A.length ? (A.reduce((s,a)=>s+Number(a.licoes_concluidas||0),0)/A.length).toFixed(1) : "0";

    // funil por lição
    const funil = C.sumario.map((t,i)=>{
      const n=i+1;
      const ini = new Set(R.filter(r=>Number(r.licao)===n).map(r=>r.id_aluno).concat(D.acessos.filter(x=>ids.has(x.id_aluno)&&Number(x.licao)===n).map(x=>x.id_aluno))).size;
      const fim = new Set(R.filter(r=>Number(r.licao)===n && r.concluida==="SIM").map(r=>r.id_aluno)).size;
      return {n,t,ini,fim};
    });
    const maxF = Math.max(1, ...funil.map(f=>f.ini));

    // inscrições por dia
    const nd = Math.min(per, 90), cont = Array(nd).fill(0);
    A.forEach(a=>{ const k = dias(a.data_cadastro); if(k<nd) cont[nd-1-k]++; });
    const maxC = Math.max(1, ...cont);

    // por cidade
    const porCid = {};
    A.forEach(a=>{ const c=cidadeDe(a); const o=porCid[c]||(porCid[c]={c,n:0,at:0,lic:0}); o.n++; if(dias(a.ultimo_acesso)<7) o.at++; o.lic+=Number(a.licoes_concluidas||0); });
    const cid = Object.values(porCid).sort((a,b)=>b.n-a.n);

    // por turma / igreja
    const porT = {};
    A.forEach(a=>{ const t=a.turma||a.igreja||"—"; const o=porT[t]||(porT[t]={t,n:0,f:0}); o.n++; if(Number(a.licoes_concluidas)>=C.totalLicoes) o.f++; });
    const tur = Object.values(porT).sort((a,b)=>b.n-a.n);

    // dispositivos e eventos
    const disp = {}; X.forEach(x=>{ if(x.evento==="abriu_licao") disp[x.dispositivo||"?"]=(disp[x.dispositivo||"?"]||0)+1; });
    const ev = {audio:0, pdf:0}; X.forEach(x=>{ if(ev[x.evento]!==undefined) ev[x.evento]++; });

    // precisam de atenção
    const parados = A.filter(a=>dias(a.ultimo_acesso)>=7 && Number(a.licoes_concluidas)<C.totalLicoes).sort((a,b)=>dias(a.ultimo_acesso)-dias(b.ultimo_acesso));

    // tabela
    // ---- desempenho pelo gabarito ----
    const itens = D.gabarito || {}, lib = D.liberadas || [];
    const porLicao = {}, porAluno = {}, erros = {};
    R.forEach(r=>{
      if(r.concluida!=="SIM") return;
      if(r.idioma==="en") return;   // a análise de acertos usa as respostas em português
      const n = Number(r.licao), L = C.licoes[n]; if(!L) return;
      let dados = {}; try{ dados = typeof r.dados==="string" ? JSON.parse(r.dados) : (r.dados||{}); }catch(e){}
      const res = Gabarito.corrigirLicao(n, L, dados.respostas||{}, itens);
      if(!res.objetivas) return;
      const pl = porLicao[n] || (porLicao[n] = {soma:0, qtd:0}); pl.soma += res.pct; pl.qtd++;
      const pa = porAluno[r.id_aluno] || (porAluno[r.id_aluno] = {soma:0, qtd:0}); pa.soma += res.pct; pa.qtd++;
      Object.values(res.porParte).forEach(c=>{ if(c.ok===null) return; const e = erros[c.codigo] || (erros[c.codigo] = {codigo:c.codigo, n, tot:0, err:0}); e.tot++; if(!c.ok) e.err++; });
    });
    const mediaPct = o => o && o.qtd ? Math.round(o.soma/o.qtd) : null;
    const maisErradas = Object.values(erros).filter(e=>e.err>0).sort((a,b)=>b.err/b.tot - a.err/a.tot || b.err-a.err).slice(0,10);
    const qtdGab = n => Object.values(itens).filter(x=>Number(x.licao)===n).length;
    const descreve = cod => { const m = cod.match(/L(\d+)-P(\d+)/); const n=+m[1], q = C.licoes[n].perguntas.find(x=>x.n===+m[2]); return {n, q}; };

    const lista = A.slice().sort((a,b)=>{
      let x=a[F.ordem], y=b[F.ordem];
      if(["licao_atual","licoes_concluidas"].includes(F.ordem)){ x=Number(x)||0; y=Number(y)||0; }
      return (x>y?1:x<y?-1:0) * (F.desc?-1:1);
    });

    app.innerHTML = `
      <div class="filtros" style="margin-top:16px">
        <b style="font-size:.9rem">Filtros:</b>
        <select id="f-per"><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option><option value="90">Últimos 90 dias</option><option value="3650">Todo o período</option></select>
        <select id="f-cid"><option value="">Todas as cidades</option>${cidades.map(c=>`<option ${c===F.cidade?"selected":""}>${esc(c)}</option>`).join("")}</select>
        <select id="f-tur"><option value="">Todas as igrejas/turmas</option>${turmas.map(c=>`<option ${c===F.turma?"selected":""}>${esc(c)}</option>`).join("")}</select>
        <input id="f-busca" placeholder="Buscar nome, e-mail, telefone" value="${esc(F.busca)}" style="flex:1;min-width:180px">
      </div>

      <div class="kpis">
        <div class="kpi"><div class="v">${A.length}</div><div class="l">Inscritos</div></div>
        <div class="kpi"><div class="v">${novos}</div><div class="l">Novos no período</div></div>
        <div class="kpi"><div class="v">${ativos7}</div><div class="l">Ativos nos últimos 7 dias</div></div>
        <div class="kpi"><div class="v">${ativosP}</div><div class="l">Estudaram no período</div></div>
        <div class="kpi"><div class="v">${concl}</div><div class="l">Lições concluídas (total)</div></div>
        <div class="kpi"><div class="v">${media}</div><div class="l">Média de lições por aluno</div></div>
        <div class="kpi"><div class="v">${formados}</div><div class="l">Concluíram o curso</div></div>
        <div class="kpi"><div class="v">${parados.length}</div><div class="l">Parados há 7+ dias</div></div>
      </div>

      <div class="grade">
        <div class="cartao">
          <h3>Onde estão no curso</h3><p class="dica">Alunos que abriram e que concluíram cada lição</p>
          <div class="legenda"><span><i style="background:var(--lavanda)"></i>Abriram</span><span><i style="background:var(--roxo)"></i>Concluíram</span></div>
          ${funil.map(f=>`<div class="hb" data-dica="Lição ${f.n} · ${f.t}: ${f.ini} abriram, ${f.fim} concluíram">
            <span class="num" style="text-align:left">${f.n}</span>
            <div class="trilho"><div class="ini" style="width:${f.ini/maxF*100}%"></div><div class="fim" style="width:${f.fim/maxF*100}%"></div></div>
            <span class="num">${f.fim} / ${f.ini}</span></div>`).join("")}
        </div>
        <div style="display:grid;gap:16px;align-content:start">
          <div class="cartao">
            <h3>Novas inscrições por dia</h3><p class="dica">Últimos ${nd} dias</p>
            <div class="cols">${cont.map((c,i)=>{ const d=new Date(Date.now()-(nd-1-i)*DIA); return `<div style="height:${c/maxC*100}%" data-dica="${d.toLocaleDateString("pt-BR")}: ${c} inscrição(ões)"></div>`; }).join("")}</div>
            <div class="eixo"><span>${new Date(Date.now()-(nd-1)*DIA).toLocaleDateString("pt-BR")}</span><span>hoje</span></div>
          </div>
          <div class="cartao">
            <h3>Uso no período</h3>
            <p style="margin:6px 0">📱 Celular: <b>${disp.celular||0}</b> · 💻 Computador: <b>${disp.computador||0}</b> aberturas de lição</p>
            <p style="margin:6px 0">🎧 Áudio usado <b>${ev.audio}</b> vezes · 📄 PDFs baixados: <b>${ev.pdf}</b></p>
          </div>
        </div>
      </div>

      <div class="grade" style="margin-top:16px">
        <div class="cartao"><h3>Por cidade</h3><p class="dica">Onde os alunos estão estudando</p>
          <div class="tab-wrap" style="max-height:300px"><table><tr><th>Cidade</th><th>Alunos</th><th>Ativos 7d</th><th>Média de lições</th></tr>
          ${cid.map(o=>`<tr><td>${esc(o.c)}</td><td>${o.n}</td><td>${o.at}</td><td>${(o.lic/o.n).toFixed(1)}</td></tr>`).join("")||`<tr><td colspan=4>Sem dados</td></tr>`}</table></div></div>
        <div class="cartao"><h3>Por igreja / turma</h3><p class="dica">Pelo link com ?turma= ou pelo campo do cadastro</p>
          <div class="tab-wrap" style="max-height:300px"><table><tr><th>Igreja / turma</th><th>Alunos</th><th>Concluíram o curso</th></tr>
          ${tur.map(o=>`<tr><td>${esc(o.t)}</td><td>${o.n}</td><td>${o.f}</td></tr>`).join("")||`<tr><td colspan=3>Sem dados</td></tr>`}</table></div></div>
      </div>

      <div class="cartao" style="margin-top:16px" id="sec-gabarito">
        <h3>Gabarito por lição</h3>
        <p class="dica">Confira as respostas e libere lição por lição. Os alunos só veem as respostas sugeridas depois que a lição é liberada <b>e</b> eles a concluem.${D.gabarito===undefined ? `<span class="aviso-gab"><b>O Apps Script ainda está na versão antiga.</b> Cole o novo Code.gs e faça Implantar → Gerenciar implantações → lápis → Versão: <b>Nova versão</b> → Implantar.</span>` : Object.keys(itens).length ? "" : " <b>Nenhum gabarito encontrado na planilha</b> — rode a função importarGabarito() no Apps Script."}</p>
        <div class="tab-wrap" style="max-height:none"><table><tr><th>Lição</th><th>Respostas</th><th>Concluíram</th><th>Média de acertos</th><th>Situação</th><th></th></tr>
        ${C.sumario.map((t,i)=>{ const n=i+1, ok=lib.includes(n), q=qtdGab(n), m=mediaPct(porLicao[n]);
          return `<tr><td><b>${n}</b> · ${esc(t)}</td><td>${q}</td><td>${porLicao[n]?porLicao[n].qtd:0}</td><td>${m!==null?m+"%":"—"}</td>
            <td>${ok?`<span class="pill ativo">Liberado</span>`:`<span class="pill morno">Não liberado</span>`}</td>
            <td style="white-space:nowrap"><button class="btn btn-sec btn-peq" data-conferir="${n}" ${q?"":"disabled"}>Conferir</button>
              <button class="btn ${ok?"btn-sec":"btn-pri"} btn-peq" data-liberar="${n}" data-acao="${ok?0:1}" ${q?"":"disabled"}>${ok?"Recolher":"Liberar gabarito"}</button></td></tr>`; }).join("")}
        </table></div>
      </div>

      <div class="cartao" style="margin-top:16px"><h3>Perguntas com mais erros</h3><p class="dica">Entre os alunos que concluíram a lição (questões objetivas)</p>
        <div class="tab-wrap" style="max-height:340px"><table><tr><th>Lição</th><th>Pergunta</th><th>Erraram</th></tr>
        ${maisErradas.map(e=>{ const {n,q}=descreve(e.codigo); return `<tr><td>${n}</td><td>${q.n}. ${esc(q.pergunta)}</td><td>${e.err} de ${e.tot} (${Math.round(e.err/e.tot*100)}%)</td></tr>`; }).join("") || `<tr><td colspan=3>Ainda sem dados suficientes</td></tr>`}
        </table></div>
      </div>

      <div class="cartao" style="margin-top:16px"><h3>Precisam de um contato</h3><p class="dica">Sem acessar há 7 dias ou mais e ainda não terminaram o curso</p>
        <div class="tab-wrap" style="max-height:320px"><table><tr><th>Nome</th><th>WhatsApp</th><th>Cidade</th><th>Lição atual</th><th>Último acesso</th></tr>
        ${parados.map(a=>`<tr><td>${esc(a.nome)}</td><td>${wa(a)}</td><td>${esc(cidadeDe(a))}</td><td>${a.licao_atual||"—"}</td><td>${fmt(a.ultimo_acesso)} (${dias(a.ultimo_acesso)} dias)</td></tr>`).join("")||`<tr><td colspan=5>Ninguém parado 🎉</td></tr>`}</table></div></div>

      <div class="cartao" style="margin-top:16px">
        <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><h3 style="flex:1">Todos os alunos (${lista.length})</h3><button class="btn btn-sec btn-peq" id="csv">⬇ Exportar planilha (CSV)</button></div>
        <div class="tab-wrap"><table><tr>
          ${[["nome","Nome"],["email","E-mail"],["telefone","WhatsApp"],["cidade","Cidade"],["turma","Igreja/turma"],["data_cadastro","Cadastro"],["licao_atual","Lição atual"],["licoes_concluidas","Concluídas"],["ultimo_acesso","Último acesso"]]
            .map(([k,t])=>`<th data-ord="${k}">${t}${F.ordem===k?(F.desc?" ▾":" ▴"):""}</th>`).join("")}<th>Acertos</th><th>Situação</th><th>LGPD</th></tr>
          ${lista.map(a=>{ const d=dias(a.ultimo_acesso); const st = d<7?`<span class="pill ativo">Ativo</span>`:d<15?`<span class="pill morno">Esfriando</span>`:`<span class="pill parado">Parado</span>`;
            return `<tr><td>${esc(a.nome)}</td><td>${esc(a.email)}</td><td>${wa(a)}</td><td>${esc(cidadeDe(a))}</td><td>${esc(a.turma||a.igreja||"—")}</td><td>${fmt(a.data_cadastro)}</td><td>${a.licao_atual||"—"}</td><td>${a.licoes_concluidas||0}/${C.totalLicoes}</td><td>${fmt(a.ultimo_acesso)}</td><td>${mediaPct(porAluno[a.id])!==null ? mediaPct(porAluno[a.id])+"%" : "—"}</td><td>${a.aceite_lgpd==="ANONIMIZADO"?`<span class="pill">Anonimizado</span>`:Number(a.licoes_concluidas)>=C.totalLicoes?`<span class="pill ativo">Concluiu</span>`:st}</td><td><button class="btn-lgpd" data-remover="${esc(a.id)}" title="Excluir ou anonimizar">🗑</button></td></tr>`;}).join("")||`<tr><td colspan=12>Nenhum aluno</td></tr>`}
        </table></div>
      </div>
      <p class="credito">A planilha do Google tem todos os dados completos (abas Alunos, Respostas e Acessos).</p>${window.CONFIG && CONFIG.DESENVOLVEDOR ? `<p class="assinatura-site">Desenvolvimento: ${esc(CONFIG.DESENVOLVEDOR)} · Versão ${esc(CONFIG.VERSAO_SITE||"1.0")}${VERSAO_ADM?"."+VERSAO_ADM.slice(2,8)+(VERSAO_ADM.length>=12?"."+VERSAO_ADM.slice(8,12):""):""}${VERSAO_ADM?" · atualizada em "+new Date(+VERSAO_ADM.slice(0,4),+VERSAO_ADM.slice(4,6)-1,+VERSAO_ADM.slice(6,8)).toLocaleDateString("pt-BR",{day:"numeric",month:"long",year:"numeric"})+(VERSAO_ADM.length>=12?" às "+VERSAO_ADM.slice(8,10)+"h"+VERSAO_ADM.slice(10,12):""):""}</p>` : ""}`;

    $("#f-per").value = F.periodo;
    $("#f-per").onchange = e=>{ F.periodo=e.target.value; render(); };
    $("#f-cid").onchange = e=>{ F.cidade=e.target.value; render(); };
    $("#f-tur").onchange = e=>{ F.turma=e.target.value; render(); };
    let tb; $("#f-busca").oninput = e=>{ clearTimeout(tb); tb=setTimeout(()=>{ F.busca=e.target.value; render(); const i=$("#f-busca"); i.focus(); i.setSelectionRange(i.value.length,i.value.length); }, 300); };
    $$("[data-ord]").forEach(th=>th.onclick=()=>{ F.desc = F.ordem===th.dataset.ord ? !F.desc : true; F.ordem=th.dataset.ord; render(); });
    $("#csv").onclick = ()=>csv(lista);
    $$("[data-liberar]").forEach(b=>b.onclick = async ()=>{
      const n = Number(b.dataset.liberar), lib = b.dataset.acao==="1";
      b.disabled = true; b.textContent = "Aguarde…";
      const r = await API.chamar("liberar", {senha, licao:n, liberar:lib});
      if(r && r.ok){ D.liberadas = r.liberadas; render(); setTimeout(()=>{ const s=$("#sec-gabarito"); if(s) s.scrollIntoView({block:"start"}); }, 50); }
      else { alertaBox(r && r.erro || "Não foi possível alterar."); render(); }
    });
    $$("[data-conferir]").forEach(b=>b.onclick = ()=>conferir(Number(b.dataset.conferir)));
    $$("[data-remover]").forEach(b=>b.onclick = ()=>removerAluno(b.dataset.remover));
  }

  // ---------- LGPD: excluir ou anonimizar um aluno ----------
  function removerAluno(id){
    const a = (D.alunos||[]).find(x=>x.id===id); if(!a) return;
    const anon = a.aceite_lgpd==="ANONIMIZADO";
    const nResp = (D.respostas||[]).filter(r=>r.id_aluno===id).length;
    const f = document.createElement("div"); f.className = "modal-fundo";
    f.innerHTML = `<div class="modal"><button class="fecha">✕</button>
      <h3>Remover dados de ${esc(a.nome)}</h3>
      <p class="dica">${esc(a.email||"sem e-mail")} · ${esc(a.telefone||"sem telefone")} · ${esc(cidadeDe(a))} · ${nResp} lição(ões) com respostas</p>
      ${anon?"":`<div class="op-lgpd">
        <b>Anonimizar</b>
        <p>Apaga nome, e-mail, telefone e igreja. Ficam só a cidade e o progresso, sem identificar a pessoa, para as estatísticas do curso. A pessoa <b>não consegue mais entrar</b> e <b>não recebe certificado</b>.</p>
        <button class="btn btn-sec" data-modo="anonimizar">Anonimizar</button></div>`}
      <div class="op-lgpd op-perigo">
        <b>Excluir tudo</b>
        <p>Apaga o cadastro, todas as respostas e os registros de acesso. Some também das estatísticas. <b>Não dá para desfazer.</b></p>
        <label class="conf-lgpd"><input type="checkbox" id="conf-exc"> Confirmo que quero excluir definitivamente</label>
        <button class="btn btn-perigo" data-modo="excluir" disabled>Excluir definitivamente</button></div>
      <div class="erro" id="erro-lgpd"></div></div>`;
    f.onclick = e=>{ if(e.target===f || e.target.classList.contains("fecha")) f.remove(); };
    document.body.appendChild(f);
    const be = f.querySelector('[data-modo="excluir"]');
    f.querySelector("#conf-exc").onchange = e=>{ be.disabled = !e.target.checked; };
    f.querySelectorAll("[data-modo]").forEach(b=>b.onclick = async ()=>{
      const modo = b.dataset.modo;
      f.querySelectorAll("button[data-modo]").forEach(x=>x.disabled=true); b.textContent = "Aguarde…";
      const r = await API.chamar("excluirAluno", {senha, id, modo});
      if(r && r.ok){
        if(modo==="excluir"){
          D.alunos = D.alunos.filter(x=>x.id!==id); D.respostas = (D.respostas||[]).filter(x=>x.id_aluno!==id); D.acessos = (D.acessos||[]).filter(x=>x.id_aluno!==id);
        } else Object.assign(a, {nome:"Anônimo", email:"", telefone:"", igreja:"", turma:"", aceite_lgpd:"ANONIMIZADO"});
        f.remove(); render();
        alertaBox(modo==="excluir" ? "Aluno excluído com todos os dados." : "Dados pessoais apagados. O aluno agora aparece como “Anônimo”.");
      } else {
        f.querySelector("#erro-lgpd").textContent = /inválida/i.test(r&&r.erro||"") ? "O Apps Script ainda está na versão antiga. Atualize o Code.gs e publique uma nova versão." : (r && r.erro || "Não foi possível concluir.");
        b.textContent = modo==="excluir" ? "Excluir definitivamente" : "Anonimizar";
        f.querySelectorAll("button[data-modo]").forEach(x=>x.disabled = x.dataset.modo==="excluir" && !f.querySelector("#conf-exc").checked);
      }
    });
  }

  function alertaBox(msg){
    const f = document.createElement("div"); f.className = "modal-fundo";
    f.innerHTML = `<div class="modal"><button class="fecha">✕</button><p>${esc(msg)}</p></div>`;
    f.onclick = e=>{ if(e.target===f || e.target.classList.contains("fecha")) f.remove(); };
    document.body.appendChild(f);
  }
  function conferir(n){
    const L = C.licoes[n], itens = D.gabarito || {}, lib = (D.liberadas||[]).includes(n);
    const linhas = L.perguntas.map(q=>q.partes.map((p,i)=>{
      const cod = Gabarito.codigo(n, q, i); if(!cod || !itens[cod]) return "";
      const val = Gabarito.interpretar(p, itens[cod].resposta);
      return `<div class="conf-item"><div class="conf-q"><b>${q.n}.</b> ${esc(q.pergunta)} <i>${esc(q.ref)}</i> <span class="conf-cod">${cod}</span></div>
        <div class="conf-r">${esc(Gabarito.legivel(p, val))}</div>${itens[cod].obs?`<div class="dica">${esc(itens[cod].obs)}</div>`:""}</div>`;
    }).join("")).join("");
    const f = document.createElement("div"); f.className = "modal-fundo";
    f.innerHTML = `<div class="modal" style="max-width:760px"><button class="fecha">✕</button>
      <h3>Lição ${n} · ${esc(L.titulo)}</h3>
      <p class="dica">Para corrigir uma resposta, edite a aba <b>Gabarito</b> da planilha (coluna “resposta”, pelo código) e depois clique em ↻ Atualizar aqui no painel.</p>
      ${linhas}
      <div style="display:flex;gap:10px;margin-top:16px;flex-wrap:wrap">
        <button class="btn ${lib?"btn-sec":"btn-pri"}" id="m-lib">${lib?"Recolher gabarito":"Liberar gabarito desta lição"}</button>
        <button class="btn btn-sec" id="m-fechar">Fechar</button></div></div>`;
    f.onclick = e=>{ if(e.target===f || e.target.classList.contains("fecha") || e.target.id==="m-fechar") f.remove(); };
    document.body.appendChild(f);
    $("#m-lib", f).onclick = async ()=>{
      const r = await API.chamar("liberar", {senha, licao:n, liberar:!lib});
      f.remove();
      if(r && r.ok){ D.liberadas = r.liberadas; render(); setTimeout(()=>{ const s=$("#sec-gabarito"); if(s) s.scrollIntoView({block:"start"}); }, 50); }
      else alertaBox(r && r.erro || "Não foi possível alterar.");
    };
  }
  function wa(a){
    const t = String(a.telefone||"").trim();
    let n = t.replace(/\D/g,""); if(!n) return "—";
    if(!t.startsWith("+") && n.length<=11) n = "55"+n;
    const msg = encodeURIComponent(`Olá, ${String(a.nome).split(" ")[0]}! Tudo bem? Vi que você começou o estudo “Apocalipse: Revelações de Esperança”. Posso ajudar em alguma coisa?`);
    return `<a class="wa" target="_blank" rel="noopener" href="https://wa.me/${n}?text=${msg}">${esc(a.telefone)}</a>`;
  }
  function csv(lista){
    const cols = ["nome","email","telefone","cidade","uf","igreja","turma","data_cadastro","licao_atual","licoes_concluidas","ultimo_acesso","aceite_lgpd","data_aceite"];
    const linhas = [cols.join(";")].concat(lista.map(a=>cols.map(c=>`"${String(a[c]??"").replace(/"/g,'""')}"`).join(";")));
    const b = new Blob(["﻿"+linhas.join("\n")], {type:"text/csv;charset=utf-8"});
    const l = document.createElement("a"); l.href = URL.createObjectURL(b); l.download = `alunos-apocalipse-${new Date().toISOString().slice(0,10)}.csv`; l.click();
  }

  // ---------------- Certificados ----------------
  function telaCertificados(){
    const M = Certificado.carregarModelo();
    const agoraL = new Date(), hojeIso = `${agoraL.getFullYear()}-${String(agoraL.getMonth()+1).padStart(2,"0")}-${String(agoraL.getDate()).padStart(2,"0")}`; // data local (não UTC)
    const alunos = (D && D.alunos || []).filter(a=>a.aceite_lgpd!=="ANONIMIZADO").slice().sort((a,b)=>String(a.nome).localeCompare(String(b.nome)));
    const formados = alunos.filter(a=>Number(a.licoes_concluidas)>=C.totalLicoes);
    app.innerHTML = `
      <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:16px">
        <button class="btn btn-sec btn-peq" id="c-voltar">← Voltar ao painel</button>
        <h2 style="margin:0;color:var(--roxo-esc);flex:1">Certificados</h2>
      </div>
      <div class="cert-grade">
        <div class="cartao cert-form">
          <div class="campo"><label>Nome no certificado</label>
            <input id="c-nome" class="cert-nome" list="c-alunos" placeholder="Digite ou escolha um aluno" autocomplete="off">
            <datalist id="c-alunos">${alunos.map(a=>`<option value="${esc(a.nome)}">`).join("")}</datalist></div>
          <div class="linha2" style="grid-template-columns:1fr 1fr">
            <div class="campo"><label>Data</label><input type="date" id="c-data" value="${hojeIso}"></div>
            <div class="campo"><label>Local</label><input id="c-local" value="${esc(M.local)}"></div>
          </div>
          <label class="aceite" style="margin-bottom:10px"><input type="checkbox" id="c-imagem" ${M.imagemTopo?"checked":""}><span>Imagem da volta de Jesus na faixa azul de cima</span></label>
          <div class="campo"><label>Assinaturas</label>
            <select id="c-qtd"><option value="0">Sem assinatura</option><option value="1">1 assinatura</option><option value="2">2 assinaturas</option></select></div>
          <div id="c-ass"></div>
          <details><summary>Personalizar textos</summary>
            <div class="campo"><label>Título</label><input id="c-titulo" value="${esc(M.titulo)}"></div>
            <div class="campo"><label>Subtítulo</label><input id="c-subtitulo" value="${esc(M.subtitulo)}"></div>
            <div class="campo"><label>Abertura</label><input id="c-abertura" value="${esc(M.abertura)}"></div>
            <div class="campo"><label>Texto principal</label><textarea id="c-corpo">${esc(M.corpo)}</textarea></div>
            <label class="aceite" style="background:none;padding:0 0 6px"><input type="checkbox" id="c-mostrav" ${M.mostrarVersiculo?"checked":""}><span>Mostrar versículo</span></label>
            <div class="campo"><textarea id="c-vers">${esc(M.versiculo)}</textarea></div>
            <button class="btn btn-sec btn-peq" id="c-restaurar" type="button">Restaurar textos sugeridos</button>
          </details>
          <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
            <button class="btn btn-pri" id="c-pdf">📄 Baixar PDF</button>
            <button class="btn btn-sec" id="c-lote">👥 Vários alunos</button>
          </div>
          <div id="c-lote-area" class="oculto">
            <p class="dica" style="margin:12px 0 0">Marque os alunos. Gera um único PDF, uma página por aluno.${formados.length?` Já marcamos os ${formados.length} que concluíram as 21 lições.`:""}</p>
            <div class="cert-lista">${alunos.map(a=>`<label><input type="checkbox" value="${esc(a.nome)}" ${Number(a.licoes_concluidas)>=C.totalLicoes?"checked":""}> ${esc(a.nome)} <span class="dica">· ${a.licoes_concluidas||0}/${C.totalLicoes} lições</span></label>`).join("") || `<span class="dica">Nenhum aluno cadastrado.</span>`}</div>
            <button class="btn btn-pri btn-peq" id="c-lote-pdf">📄 Gerar PDF dos marcados</button>
          </div>
        </div>
        <div class="cert-prev-col"><div class="cert-prev" id="c-prev"></div>
          <p class="dica" style="text-align:center;margin-top:8px">Prévia — o PDF sai igual, em A4 deitado.</p></div>
      </div>`;
    $("#c-qtd").value = String(M.qtdAssinaturas);
    const ler = ()=>{
      M.titulo = $("#c-titulo").value; M.subtitulo = $("#c-subtitulo").value; M.abertura = $("#c-abertura").value;
      M.corpo = $("#c-corpo").value; M.versiculo = $("#c-vers").value; M.mostrarVersiculo = $("#c-mostrav").checked;
      M.local = $("#c-local").value; M.qtdAssinaturas = Number($("#c-qtd").value); M.imagemTopo = $("#c-imagem").checked;
      $$("[data-ass]").forEach(inp=>{ M.assinaturas[+inp.dataset.ass][inp.dataset.campo] = inp.value; });
    };
    const desenhar = ()=>{ ler(); Certificado.salvarModelo(M); Certificado.previa($("#c-prev"), M, $("#c-nome").value.trim(), $("#c-data").value); };
    const montarAss = ()=>{
      const n = Number($("#c-qtd").value);
      $("#c-ass").innerHTML = [0,1].slice(0,n).map(i=>{ const a = M.assinaturas[i];
        return `<div class="cert-ass"><b style="font-size:.85rem">Assinatura ${n>1?i+1:""}</b>
          <div class="campo"><label>Nome</label><input data-ass="${i}" data-campo="nome" value="${esc(a.nome)}" placeholder="(opcional)"></div>
          <div class="campo"><label>Cargo / função</label><input data-ass="${i}" data-campo="cargo" value="${esc(a.cargo)}" placeholder="(opcional)"></div>
          <label style="font-size:.85rem;font-weight:600">Imagem da assinatura <span class="dica">(opcional — foto ou PNG)</span></label>
          ${a.img?`<img src="${a.img}" alt="assinatura"><button type="button" class="btn btn-sec btn-peq" data-rem="${i}">Remover imagem</button>`:`<input type="file" accept="image/*" data-img="${i}">`}
        </div>`; }).join("");
      $$("[data-ass]").forEach(inp=>inp.oninput = desenhar);
      $$("[data-img]").forEach(inp=>inp.onchange = ()=>{
        const f = inp.files[0]; if(!f) return;
        const rd = new FileReader();
        rd.onload = ()=>{ reduzirImagem(rd.result).then(url=>{ M.assinaturas[+inp.dataset.img].img = url; montarAss(); desenhar(); }); };
        rd.readAsDataURL(f);
      });
      $$("[data-rem]").forEach(b=>b.onclick = ()=>{ M.assinaturas[+b.dataset.rem].img = ""; montarAss(); desenhar(); });
    };
    montarAss();
    ["c-nome","c-data","c-local","c-titulo","c-subtitulo","c-abertura","c-corpo","c-vers"].forEach(id=>$("#"+id).oninput = desenhar);
    $("#c-mostrav").onchange = desenhar;
    $("#c-imagem").onchange = desenhar;
    $("#c-qtd").onchange = ()=>{ ler(); montarAss(); desenhar(); };
    $("#c-restaurar").onclick = ()=>{ const P = Certificado.PADRAO; ["titulo","subtitulo","abertura","corpo","versiculo"].forEach(k=>M[k]=P[k]); M.mostrarVersiculo = true; Certificado.salvarModelo(M); telaCertificados(); };
    $("#c-voltar").onclick = ()=>render();
    $("#c-lote").onclick = ()=>$("#c-lote-area").classList.toggle("oculto");
    const arquivo = n => ("Certificado-" + n).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^\w-]+/g,"-") + ".pdf";
    $("#c-pdf").onclick = async ()=>{
      const nome = $("#c-nome").value.trim(); if(!nome){ alertaBox("Digite o nome que vai no certificado."); return; }
      const b = $("#c-pdf"); b.disabled = true; b.textContent = "Gerando…";
      try{ ler(); await Certificado.gerarPdf(M, [nome], $("#c-data").value, arquivo(nome)); }
      catch(e){ console.error(e); alertaBox("Não foi possível gerar o PDF."); }
      b.disabled = false; b.textContent = "📄 Baixar PDF";
    };
    $("#c-lote-pdf").onclick = async ()=>{
      const nomes = $$(".cert-lista input:checked").map(x=>x.value); if(!nomes.length){ alertaBox("Marque pelo menos um aluno."); return; }
      const b = $("#c-lote-pdf"); b.disabled = true; b.textContent = "Gerando…";
      try{ ler(); await Certificado.gerarPdf(M, nomes, $("#c-data").value, arquivo(nomes.length + "-alunos")); }
      catch(e){ console.error(e); alertaBox("Não foi possível gerar o PDF."); }
      b.disabled = false; b.textContent = "📄 Gerar PDF dos marcados";
    };
    Certificado.carregarFontesTela().then(desenhar);
    desenhar();
    window.onresize = ()=>{ if($("#c-prev")) desenhar(); };
  }
  // reduz a imagem da assinatura (para caber no armazenamento do navegador e deixar o PDF leve)
  function reduzirImagem(url){
    return new Promise(ok=>{ const im = new Image(); im.onload = ()=>{
      const esc_ = Math.min(1, 600/im.width), c = document.createElement("canvas");
      c.width = Math.round(im.width*esc_); c.height = Math.round(im.height*esc_);
      c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); ok(c.toDataURL("image/png"));
    }; im.onerror = ()=>ok(url); im.src = url; });
  }

  senha ? carregar() : telaLogin();
})();
