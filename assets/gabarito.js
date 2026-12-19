/*
 * Gabarito: interpreta as respostas da aba "Gabarito" e corrige as respostas do aluno.
 * Usado pelo site do aluno e pelo painel do administrador.
 */
(function(){
  const TIPOS = ["opcoes","vf","lacunas","relacionar","linhas"];
  const L = "abcdefghijklmnop";

  // código da parte (igual ao da planilha): L01-P03 ou L07-P09-2 quando a pergunta tem várias partes
  function codigo(n, q, i){
    const ps = q.partes.map((p,k)=>[k,p]).filter(([,p])=>TIPOS.includes(p.tipo));
    const pos = ps.findIndex(([k])=>k===i);
    if(pos<0) return null;
    return `L${String(n).padStart(2,"0")}-P${String(q.n).padStart(2,"0")}` + (ps.length>1 ? `-${pos+1}` : "");
  }
  const sep = v => String(v||"").split(/[;\n]/).map(x=>x.trim()).filter(Boolean);
  const norm = s => String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[^\w\s]/g," ").replace(/\s+/g," ").trim();

  // semelhança entre a resposta do aluno e a esperada (para lacunas)
  const ART = /^(o|a|os|as|um|uma|uns|umas|the|an?|de|do|da|dos|das)\s+/;
  const limpa = s => { let x = norm(s).replace(/-/g," "); for(let k=0;k<2;k++) x = x.replace(ART,""); return x.trim(); };
  function dist(a,b){
    if(Math.abs(a.length-b.length)>2) return 9;
    const d = Array.from({length:a.length+1},(_,i)=>[i]);
    for(let j=1;j<=b.length;j++) d[0][j]=j;
    for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++)
      d[i][j] = Math.min(d[i-1][j]+1, d[i][j-1]+1, d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));
    return d[a.length][b.length];
  }
  function parecido(resp, esperado){
    const r = limpa(resp), e = limpa(esperado);
    if(!r || !e) return false;
    if(r===e) return true;
    const sing = w => w.replace(/(oes|aes|ais|eis|es|s)$/,"");
    if(sing(r)===sing(e)) return true;
    // a resposta contém a palavra esperada (ex.: "fingindo ser anjo de luz") ou vice-versa, com pelo menos 4 letras
    if(e.length>=4 && (" "+r+" ").includes(" "+e+" ")) return true;
    if(r.length>=4 && (" "+e+" ").includes(" "+r+" ")) return true;
    const lim = e.length>=8 ? 2 : e.length>=4 ? 1 : 0;
    return lim>0 && dist(r,e)<=lim;
  }

  // texto da planilha -> valor no mesmo formato das respostas do aluno
  function interpretar(parte, texto){
    const t = parte.tipo;
    if(t==="opcoes") return String(texto).toLowerCase().split(/[\s,;]+/).map(x=>x.replace(")","")).filter(x=>/^[a-p]$/.test(x)).map(x=>L.indexOf(x));
    if(t==="vf") return sep(texto).map(x=>x[0].toUpperCase());
    if(t==="lacunas") return sep(texto);
    if(t==="relacionar") return sep(texto).map(x=>x.toLowerCase().replace(")",""));
    return String(texto||"");
  }

  // texto legível da resposta correta
  function legivel(parte, val){
    const t = parte.tipo;
    if(t==="opcoes") return val.map(i=>`${L[i]}) ${parte.opcoes[i]||""}`).join("  •  ");
    if(t==="vf") { const tr = window.T || (x=>x); return val.map((v,i)=>`${i+1}. ${tr(v==="V"?"Verdadeiro":"Falso")}`).join("  •  "); }
    if(t==="lacunas") return val.join("  •  ");
    if(t==="relacionar") return val.map((v,i)=>{ const e = (parte.esquerda||[]).find(x=>x.trim().toLowerCase().startsWith(v+")")); return `${parte.direita[i]||""} → ${e||v}`; }).join("  •  ");
    return val;
  }

  // corrige uma parte. ok: true/false (objetivas) ou null (escrever). detalhe: acertos por item
  function corrigir(parte, resp, certo){
    const t = parte.tipo;
    if(t==="linhas") return {ok:null};
    if(t==="opcoes"){
      const a = (resp||[]).slice().sort().join(","), b = certo.slice().sort().join(",");
      return {ok: a===b && a!=="", detalhe: parte.opcoes.map((_,i)=>({marcada:(resp||[]).includes(i), correta:certo.includes(i)}))};
    }
    if(t==="vf"){
      const det = certo.map((c,i)=>(resp||{})[i]===c);
      return {ok: det.every(Boolean), detalhe: det};
    }
    if(t==="lacunas"){
      // correção tolerante: aceita versões diferentes da Bíblia (alternativas "x / y"), sem acento, sem artigo,
      // singular/plural e pequenos erros de digitação. Não entra na nota: o que não bate vira "compare".
      const det = certo.map((c,i)=>{
        const r = (resp||[])[i];
        return String(r||"").trim()!=="" && c.split(/\s*\/\s*/).some(o=>parecido(r, o));
      });
      return {ok:null, lacuna:true, todas: det.every(Boolean), detalhe: det};
    }
    if(t==="relacionar"){
      const det = certo.map((c,i)=>(resp||{})[i]===c);
      return {ok: det.every(Boolean), detalhe: det};
    }
    return {ok:null};
  }

  // corrige uma lição inteira. itens = {codigo: {tipo, resposta}} ; respostas = {"<n>_<i>": valor}
  function corrigirLicao(n, licao, respostas, itens){
    let objetivas = 0, acertos = 0; const porParte = {};
    licao.perguntas.forEach(q=>q.partes.forEach((p,i)=>{
      const cod = codigo(n, q, i); if(!cod || !itens[cod]) return;
      const certo = interpretar(p, itens[cod].resposta);
      let r = (respostas||{})[`${q.n}_${i}`];
      if(r===undefined && i===0) r = (respostas||{})[q.n];   // formato antigo
      const c = corrigir(p, r, certo);
      porParte[`${q.n}_${i}`] = Object.assign({codigo:cod, certo, texto: legivel(p, certo), obs: itens[cod].obs||""}, c);
      if(c.ok!==null){ objetivas++; if(c.ok) acertos++; }
    }));
    return {objetivas, acertos, pct: objetivas ? Math.round(acertos/objetivas*100) : null, porParte};
  }

  window.Gabarito = {codigo, interpretar, legivel, corrigir, corrigirLicao};
})();
