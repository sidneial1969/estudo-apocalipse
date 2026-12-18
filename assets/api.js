/*
 * Comunicação com a planilha (Apps Script).
 * Sem API_URL configurada, usa um "banco de demonstração" no próprio navegador,
 * com as mesmas regras, para dar para testar tudo (inclusive o painel admin).
 */
(function(){
  const DEMO_KEY = "apoc_demo_db";

  function soDigitos(s){ return String(s||"").replace(/\D/g,""); }
  function telCanon(s){ const t=String(s||"").trim(); let d=soDigitos(t).replace(/^0+/,""); if(!t.startsWith("+")&&(d.length===10||d.length===11)) d="55"+d; return d; }
  function telIgual(a,b){ const x=telCanon(a), y=telCanon(b); if(!x||!y) return false; if(x===y) return true;
    const sem9=v=>(v.length===13&&v.startsWith("55")&&v[4]==="9")?v.slice(0,4)+v.slice(5):v; return x.startsWith("55")&&y.startsWith("55")&&sem9(x)===sem9(y); }
  const codigosDemo = {};
  function agora(){ return new Date().toISOString(); }
  function novoId(){ return "A" + Date.now().toString(36).toUpperCase() + Math.random().toString(36).slice(2,6).toUpperCase(); }

  // ---------- Demo (localStorage) ----------
  function dbLer(){ try{ return JSON.parse(localStorage.getItem(DEMO_KEY)) || {alunos:[],respostas:[],acessos:[]}; }catch(e){ return {alunos:[],respostas:[],acessos:[]}; } }
  function dbGravar(db){ try{ localStorage.setItem(DEMO_KEY, JSON.stringify(db)); }catch(e){} }
  function progressoDe(db, id){
    const p = {};
    db.respostas.filter(r=>r.id_aluno===id).forEach(r=>{ p[r.licao] = JSON.parse(r.dados); });
    return p;
  }

  const demo = {
    cadastrar(d){
      const db = dbLer();
      const email = String(d.email||"").trim().toLowerCase();
      const ex = db.alunos.find(a=>a.email===email);
      if(ex){
        if(!telIgual(ex.telefone, d.telefone)) return {ok:false, emailExiste:true, erro:"Este e-mail já está cadastrado com outro telefone. Use “Não consigo entrar” para receber um código no seu e-mail."};
        return {ok:true, existente:true, aluno:ex, progresso:progressoDe(db, ex.id)};
      }
      const a = {id:novoId(), data_cadastro:agora(), nome:d.nome, email, telefone:d.telefone, cidade:d.cidade, uf:d.uf,
        igreja:d.igreja||"", turma:d.turma||"", aceite_lgpd:"SIM", data_aceite:agora(), versao_termo:d.versao_termo,
        ultimo_acesso:agora(), licao_atual:0, licoes_concluidas:0};
      db.alunos.push(a); dbGravar(db);
      return {ok:true, aluno:a, progresso:{}};
    },
    entrar(d){
      const db = dbLer();
      const ex = db.alunos.find(a=>a.email===String(d.email||"").trim().toLowerCase() && telIgual(a.telefone, d.telefone));
      if(!ex) return {ok:false, erro:"Não encontramos cadastro com esse e-mail e telefone. Se não lembrar o telefone usado, toque em “Não consigo entrar” para receber um código no e-mail."};
      return {ok:true, aluno:ex, progresso:progressoDe(db, ex.id)};
    },
    salvar(d){
      const db = dbLer();
      let r = db.respostas.find(x=>x.id_aluno===d.id && String(x.licao)===String(d.licao));
      if(!r){ r = {id_aluno:d.id, licao:d.licao}; db.respostas.push(r); }
      r.dados = JSON.stringify(d.dados); r.concluida = d.dados.concluida ? "SIM" : ""; r.atualizado_em = agora();
      if(d.dados.concluida && !r.data_conclusao) r.data_conclusao = agora();
      const a = db.alunos.find(x=>x.id===d.id);
      if(a){
        a.ultimo_acesso = agora();
        a.licoes_concluidas = db.respostas.filter(x=>x.id_aluno===d.id && x.concluida==="SIM").length;
        a.licao_atual = Math.max(Number(a.licao_atual)||0, Number(d.licao));
      }
      dbGravar(db); return {ok:true};
    },
    evento(d){
      const db = dbLer();
      db.acessos.push({data:agora(), id_aluno:d.id, licao:d.licao||"", evento:d.evento, dispositivo:d.dispositivo||""});
      const a = db.alunos.find(x=>x.id===d.id);
      if(a){ a.ultimo_acesso = agora(); if(d.licao) a.licao_atual = Math.max(Number(a.licao_atual)||0, Number(d.licao)); }
      dbGravar(db); return {ok:true};
    },
    gabarito(){
      let g; try{ g = JSON.parse(localStorage.getItem("apoc_demo_gab")); }catch(e){}
      g = g || {itens:{}, liberadas:[]};
      const itens = {}; Object.entries(g.itens).forEach(([k,v])=>{ if(g.liberadas.includes(v.licao)) itens[k]=v; });
      return {ok:true, liberadas:g.liberadas, itens};
    },
    liberar(d){
      if(d.senha!=="demo") return {ok:false, erro:"Senha incorreta."};
      let g; try{ g = JSON.parse(localStorage.getItem("apoc_demo_gab")); }catch(e){}
      g = g || {itens:{}, liberadas:[]};
      g.liberadas = g.liberadas.filter(x=>x!==Number(d.licao)); if(d.liberar) g.liberadas.push(Number(d.licao)); g.liberadas.sort((a,b)=>a-b);
      try{ localStorage.setItem("apoc_demo_gab", JSON.stringify(g)); }catch(e){}
      return {ok:true, liberadas:g.liberadas};
    },
    recuperarPedir(d){
      const email = String(d.email||"").trim().toLowerCase();
      const a = dbLer().alunos.find(x=>x.email===email);
      const r = {ok:true, msg:"Se este e-mail estiver cadastrado, enviamos um código de 6 números. Confira também a caixa de spam."};
      if(a){ codigosDemo[email] = String(Math.floor(100000+Math.random()*900000)); r.demoCodigo = codigosDemo[email]; }
      return r;
    },
    recuperarConfirmar(d){
      const email = String(d.email||"").trim().toLowerCase();
      if(!codigosDemo[email]) return {ok:false, erro:"Código vencido ou não pedido. Peça um novo código."};
      if(String(d.codigo||"").replace(/\D/g,"")!==codigosDemo[email]) return {ok:false, erro:"Código incorreto. Confira os 6 números do e-mail."};
      delete codigosDemo[email];
      const db = dbLer(), a = db.alunos.find(x=>x.email===email);
      return a ? {ok:true, aluno:a, progresso:progressoDe(db, a.id)} : {ok:false, erro:"Cadastro não encontrado."};
    },
    excluirAluno(d){
      if(d.senha!=="demo") return {ok:false, erro:"Senha incorreta."};
      const db = dbLer(), a = db.alunos.find(x=>x.id===d.id);
      if(!a) return {ok:false, erro:"Aluno não encontrado (talvez já excluído)."};
      if(d.modo==="anonimizar") Object.assign(a,{nome:"Anônimo",email:"",telefone:"",igreja:"",turma:"",aceite_lgpd:"ANONIMIZADO",data_aceite:agora()});
      else { db.alunos=db.alunos.filter(x=>x.id!==d.id); db.respostas=db.respostas.filter(x=>x.id_aluno!==d.id); db.acessos=db.acessos.filter(x=>x.id_aluno!==d.id); }
      dbGravar(db); return {ok:true, modo:d.modo};
    },
    admin(d){
      if(d.senha!=="demo") return {ok:false, erro:"Senha incorreta. No modo demonstração a senha é: demo"};
      const db = dbLer();
      let g; try{ g = JSON.parse(localStorage.getItem("apoc_demo_gab")); }catch(e){}
      g = g || {itens:{}, liberadas:[]};
      return {ok:true, alunos:db.alunos, respostas:db.respostas.map(r=>({id_aluno:r.id_aluno,licao:r.licao,concluida:r.concluida,data_conclusao:r.data_conclusao,atualizado_em:r.atualizado_em,dados:r.dados})), acessos:db.acessos.slice(-5000), gabarito:g.itens, liberadas:g.liberadas};
    }
  };

  // ---------- Remoto (Apps Script) ----------
  async function remoto(acao, dados){
    const r = await fetch(window.CONFIG.API_URL, {
      method:"POST", keepalive: true,   // continua enviando mesmo se a pessoa fechar o app logo em seguida
      headers:{"Content-Type":"text/plain;charset=utf-8"}, // evita "preflight" CORS no Apps Script
      body: JSON.stringify({acao, ...dados})
    });
    return r.json();
  }

  window.API = {
    modoDemo: !window.CONFIG.API_URL,
    async chamar(acao, dados){
      if(!window.CONFIG.API_URL) return demo[acao](dados||{});
      try { return await remoto(acao, dados||{}); }
      catch(e){
        if(acao==="admin") return {ok:false, offline:true, erro:"Não foi possível conectar à planilha (Apps Script). Verifique a internet e se a implantação do Apps Script está com “Quem pode acessar: Qualquer pessoa”."};
        return {ok:false, erro:"Sem conexão. Suas respostas ficam salvas neste aparelho e serão enviadas depois.", offline:true};
      }
    }
  };
})();
