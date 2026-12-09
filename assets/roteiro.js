/*
 * Roteiro de leitura em áudio: divide cada lição em trechos com um código fixo.
 * Usado pelo site (botão "Ouvir") e pelo programa que gera os MP3 com as vozes gravadas.
 * Código de cada trecho = nome do arquivo em audio/<codigo>.mp3
 */
(function(raiz){
  const EN = ()=> typeof window!=="undefined" && window.LANG==="en";
  function falada(ref){
    if(EN()) return String(ref||"").replace(/(\d+):([\d,\s\-–]+)/g, (_,c,v)=>{
      const vs = v.trim().replace(/\s*,\s*/g," and ").replace(/[-–]/g," to ");
      return `chapter ${c}, ${/ and | to /.test(vs)?"verses":"verse"} ${vs}`;
    });
    return String(ref||"").replace(/(\d+):([\d,\s\-–]+)/g, (_,c,v)=>{
      const vs = v.trim().replace(/\s*,\s*/g," e ").replace(/[-–]/g," a ");
      return `capítulo ${c}, ${/ e | a /.test(vs)?"versículos":"versículo"} ${vs}`;
    });
  }
  const dd = n => String(n).padStart(2,"0");
  const limpa = t => String(t).replace(/\s+/g," ").trim();

  // papel: "intro", "pergunta", "itens", "comentario", "compromisso", "apresentacao"
  function licao(C, n){
    const L = C.licoes[n], P = "L"+dd(n), out = [];
    out.push({id:`${P}-intro`, papel:"intro", licao:n, alvo:"#intro", texto:limpa(`${EN()?"Lesson":"Lição"} ${n}. ${L.titulo}. ` + L.intro.join(" "))});
    L.perguntas.forEach(q=>{
      const Q = `${P}-P${dd(q.n)}`;
      out.push({id:`${Q}-a`, papel:"pergunta", licao:n, q:q.n, alvo:`#p${q.n} .enun`, texto:limpa(`${EN()?"Question":"Pergunta"} ${q.n}. ${q.pergunta} ${falada(q.ref)}. ${q.instrucao||""}`)});
      const falas = q.partes.map(pt=>{
        if(pt.tipo==="lacunas") return pt.texto.replace(/___/g," … ");
        if(pt.tipo==="opcoes") return (EN()?"Alternatives: ":"Alternativas: ") + pt.opcoes.join(" ");
        if(pt.tipo==="vf") return (pt.instrucao||"") + " " + pt.itens.join(" ");
        if(pt.tipo==="relacionar") return pt.esquerda.join(". ") + ". " + pt.direita.join(" ");
        if(pt.tipo==="texto") return pt.texto;
        return "";
      }).filter(Boolean);
      if(falas.length) out.push({id:`${Q}-b`, papel:"itens", licao:n, q:q.n, alvo:`#p${q.n} .resp`, texto:limpa(falas.join(" "))});
      out.push({id:`${Q}-c`, papel:"comentario", licao:n, q:q.n, alvo:`#c${q.n}`, revelar:true, texto:limpa((EN()?"Commentary. ":"Comentário. ") + q.comentario.join(" "))});
    });
    if(L.compromisso) out.push({id:`${P}-comp`, papel:"compromisso", licao:n, alvo:"#comp", texto:limpa((EN()?"My commitment: ":"Meu compromisso: ") + L.compromisso.texto)});
    return out;
  }
  function apresentacao(C){
    const a = C.apresentacao;
    return a.paragrafos.concat([a.assinatura]).map((p,i)=>({id:`AP-${dd(i+1)}`, papel:"apresentacao", licao:0, alvo:`#ap p:nth-of-type(${i+1})`, texto:limpa(p)}));
  }
  function tudo(C){
    let r = apresentacao(C);
    for(let n=1; n<=C.totalLicoes; n++) r = r.concat(licao(C, n));
    return r;
  }
  const R = {licao, apresentacao, tudo, falada};
  if(typeof module!=="undefined") module.exports = R; else raiz.Roteiro = R;
})(typeof window!=="undefined" ? window : globalThis);
