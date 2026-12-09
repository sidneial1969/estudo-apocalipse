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
      const det = certo.map((c,i)=>{
        const r = norm((resp||[])[i]);
        const opcoes = c.split(/\s*\/\s*/).map(norm);    // permite alternativas "palavra / sinônimo"
        return r!=="" && opcoes.some(o=>o===r);
      });
      return {ok: det.every(Boolean), detalhe: det};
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
