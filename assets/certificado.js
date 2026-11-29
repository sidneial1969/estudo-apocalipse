/*
 * Certificados — módulo do painel do administrador.
 * Prévia ao vivo (HTML) e PDF (pdfmake) feitos a partir do MESMO layout,
 * para o PDF sair igual ao que aparece na tela.
 * Fontes livres (SIL OFL): Cormorant Garamond e Great Vibes (assets/fontes).
 */
(function(){
  const W = 842, H = 595;                       // A4 deitado, em pontos
  const ROXO = "#2e2563", ROXO2 = "#463a8c", OURO = "#b08a1e", OURO_CL = "#c9a227", CINZA = "#4a4858", CINZA2 = "#6b6880";
  const CHAVE = "apoc_cert_modelo";
  const MESES = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];

  const PADRAO = {
    titulo: "Certificado",
    subtitulo: "de conclusão",
    abertura: "Certificamos que",
    corpo: "concluiu o estudo bíblico “Apocalipse: Revelações de Esperança”, composto de 21 lições, dedicando-se ao estudo das profecias e da esperança revelada em Jesus Cristo.",
    mostrarVersiculo: true,
    versiculo: "“Bem-aventurado é aquele que lê, e também os que ouvem as palavras desta profecia, e guardam as coisas nela escritas.” Apocalipse 1:3",
    local: "Cuiabá – MT",
    assinaturas: [{nome:"Sidnei de Almeida", cargo:"Coordenação do estudo", img:""}, {nome:"", cargo:"Instrutor(a) bíblico(a)", img:""}],
    qtdAssinaturas: 1
  };

  function carregarModelo(){
    let m = {}; try{ m = JSON.parse(localStorage.getItem(CHAVE)) || {}; }catch(e){}
    const r = Object.assign({}, PADRAO, m);
    r.assinaturas = [0,1].map(i=>Object.assign({}, PADRAO.assinaturas[i], (m.assinaturas||[])[i]||{}));
    return r;
  }
  function salvarModelo(m){ try{ localStorage.setItem(CHAVE, JSON.stringify(m)); }catch(e){} }
  function dataExtenso(iso){
    const d = iso ? new Date(iso + "T12:00:00") : new Date();
    return `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`;
  }
  const esc = s => String(s??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  // ---------- fontes ----------
  let fontesProntas = null;
  function carregarFontesTela(){
    if(fontesProntas) return fontesProntas;
    const css = document.createElement("style");
    css.textContent = `
      @font-face{font-family:"CertCormorant";src:url(assets/fontes/Cormorant-Medium.ttf);font-weight:400 600}
      @font-face{font-family:"CertCormorant";src:url(assets/fontes/Cormorant-Bold.ttf);font-weight:700}
      @font-face{font-family:"CertCormorant";src:url(assets/fontes/Cormorant-Italic.ttf);font-style:italic}
      @font-face{font-family:"CertVibes";src:url(assets/fontes/GreatVibes-Regular.ttf)}`;
    document.head.appendChild(css);
    fontesProntas = Promise.all([
      document.fonts.load('40px "CertVibes"'), document.fonts.load('700 40px "CertCormorant"'),
      document.fonts.load('500 20px "CertCormorant"'), document.fonts.load('italic 20px "CertCormorant"')
    ]).catch(()=>{});
    return fontesProntas;
  }
  let ctxMedida = null;
  function largura(texto, tam){
    ctxMedida = ctxMedida || document.createElement("canvas").getContext("2d");
    ctxMedida.font = `${tam}px "CertVibes"`;
    return ctxMedida.measureText(texto).width;
  }
  function tamanhoNome(nome){
    const max = 52, limite = 600;
    if(!nome) return max;
    const w = largura(nome, max);
    return Math.max(22, Math.min(max, Math.floor(max * limite / w)));
  }

  // ---------- layout (fonte única para prévia e PDF) ----------
  function layout(m, nome, dataIso){
    const tn = tamanhoNome(nome);
    const itens = [
      {t: m.titulo.toUpperCase(), x:0, y:84, w:W, f:"CertCormorant", peso:700, tam:46, cor:ROXO, esp:9},
      {t: m.subtitulo.toUpperCase(), x:0, y:140, w:W, f:"CertCormorant", peso:700, tam:15, cor:OURO, esp:6},
      {t: m.abertura, x:0, y:182, w:W, f:"CertCormorant", it:true, tam:19, cor:CINZA},
      {t: nome || "Nome do aluno", x:0, y:288 - tn*1.22, w:W, f:"CertVibes", tam:tn, cor: nome ? ROXO : "#b9b5cc", nome:true},
      {t: m.corpo, x:146, y:312, w:550, f:"CertCormorant", peso:500, tam:16, cor:CINZA},
    ];
    if(m.mostrarVersiculo && m.versiculo) itens.push({t: m.versiculo, x:186, y:388, w:470, f:"CertCormorant", it:true, tam:12.5, cor:CINZA2});
    const n = Number(m.qtdAssinaturas)||0;
    const yData = n ? 440 : 462;
    itens.push({t: `${m.local ? m.local + ", " : ""}${dataExtenso(dataIso)}.`, x:0, y:yData, w:W, f:"CertCormorant", peso:500, tam:14, cor:CINZA});
    const assin = [];
    const xs = n===1 ? [321] : n===2 ? [156, 486] : [];
    xs.forEach((x,i)=>{
      const a = m.assinaturas[i] || {};
      assin.push({x, w:200, img:a.img});
      if(a.nome) itens.push({t:a.nome, x, y:512, w:200, f:"CertCormorant", peso:700, tam:13, cor:ROXO});
      if(a.cargo) itens.push({t:a.cargo, x, y: a.nome ? 528 : 512, w:200, f:"CertCormorant", it:true, tam:11.5, cor:CINZA2});
    });
    return {itens, assin};
  }

  // ---------- desenho de fundo (SVG) ----------
  function decoracao(lay){
    const losango = (cx, cy, r, extra) => `<path d="M${cx} ${cy-r} L${cx+r} ${cy} L${cx} ${cy+r} L${cx-r} ${cy}Z" ${extra}/>`;
    const cantos = [[34,34],[W-34,34],[34,H-34],[W-34,H-34]].map(([x,y])=>losango(x,y,6,`fill="${OURO_CL}"`)).join("");
    const linhasAss = lay.assin.map(a=>`<line x1="${a.x+10}" y1="506" x2="${a.x+a.w-10}" y2="506" stroke="${CINZA2}" stroke-width="0.7"/>`).join("");
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
      <rect x="40" y="40" width="${W-80}" height="${H-80}" fill="#f7f5fc"/>
      ${losango(W/2, H/2+20, 210, `fill="none" stroke="#f0edf9" stroke-width="16"`)}
      <rect x="16" y="16" width="${W-32}" height="${H-32}" fill="none" stroke="${ROXO}" stroke-width="5"/>
      <rect x="27" y="27" width="${W-54}" height="${H-54}" fill="none" stroke="${OURO_CL}" stroke-width="1.4"/>
      <rect x="33" y="33" width="${W-66}" height="${H-66}" fill="none" stroke="${OURO_CL}" stroke-width="0.6"/>
      ${cantos}
      ${losango(W/2, 60, 15, `fill="none" stroke="${ROXO2}" stroke-width="2"`)}
      ${losango(W/2, 60, 6, `fill="${OURO_CL}"`)}
      <line x1="${W/2-140}" y1="60" x2="${W/2-26}" y2="60" stroke="${OURO_CL}" stroke-width="0.8"/>
      <line x1="${W/2+26}" y1="60" x2="${W/2+140}" y2="60" stroke="${OURO_CL}" stroke-width="0.8"/>
      <line x1="${W/2-230}" y1="300" x2="${W/2+230}" y2="300" stroke="${OURO_CL}" stroke-width="0.9"/>
      ${losango(W/2, 300, 3.5, `fill="${OURO_CL}"`)}
      ${linhasAss}
    </svg>`;
  }

  // ---------- prévia ----------
  function previa(alvo, m, nome, dataIso){
    const lay = layout(m, nome, dataIso);
    const txt = lay.itens.map(i=>`<div style="position:absolute;left:${i.x}px;top:${i.y}px;width:${i.w}px;text-align:center;
      font-family:${i.f};font-size:${i.tam}px;font-weight:${i.peso||400};${i.it?"font-style:italic;":""}color:${i.cor};
      letter-spacing:${i.esp||0}px;line-height:normal;white-space:${i.nome?"nowrap":"normal"}">${esc(i.t)}</div>`).join("");
    const imgs = lay.assin.filter(a=>a.img).map(a=>`<img src="${a.img}" style="position:absolute;left:${a.x+20}px;top:462px;width:${a.w-40}px;height:42px;object-fit:contain">`).join("");
    alvo.innerHTML = `<div class="cert-folha" style="width:${W}px;height:${H}px">${decoracao(lay)}${imgs}${txt}</div>`;
    const folha = alvo.firstChild, escala = alvo.clientWidth / W;
    folha.style.transform = `scale(${escala})`; alvo.style.height = (H*escala) + "px";
  }

  // ---------- PDF ----------
  async function prepararPdfMake(){
    const carrega = src => new Promise((ok,erro)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=erro; document.head.appendChild(s); });
    if(!window.pdfMake) await carrega("assets/vendor/pdfmake.min.js");
    if(!window.pdfMake.vfs || !window.pdfMake.vfs["Roboto-Regular.ttf"]) await carrega("assets/vendor/vfs_fonts.js");
    const vfs = window.pdfMake.vfs;
    const arquivos = ["Cormorant-Medium.ttf","Cormorant-Bold.ttf","Cormorant-Italic.ttf","GreatVibes-Regular.ttf"];
    for(const a of arquivos){
      if(vfs[a]) continue;
      const buf = await (await fetch("assets/fontes/" + a)).arrayBuffer();
      let bin = ""; const b = new Uint8Array(buf);
      for(let i=0;i<b.length;i+=0x8000) bin += String.fromCharCode.apply(null, b.subarray(i, i+0x8000));
      vfs[a] = btoa(bin);
    }
    window.pdfMake.fonts = Object.assign({}, window.pdfMake.fonts || {
      Roboto:{normal:"Roboto-Regular.ttf", bold:"Roboto-Medium.ttf", italics:"Roboto-Italic.ttf", bolditalics:"Roboto-MediumItalic.ttf"}
    }, {
      CertCormorant:{normal:"Cormorant-Medium.ttf", bold:"Cormorant-Bold.ttf", italics:"Cormorant-Italic.ttf", bolditalics:"Cormorant-Italic.ttf"},
      CertVibes:{normal:"GreatVibes-Regular.ttf", bold:"GreatVibes-Regular.ttf", italics:"GreatVibes-Regular.ttf", bolditalics:"GreatVibes-Regular.ttf"}
    });
  }
  function paginaPdf(m, nome, dataIso, primeira){
    const lay = layout(m, nome, dataIso);
    const conteudo = [{svg: decoracao(lay), width: W, height: H, absolutePosition:{x:0, y:0}}];
    lay.assin.filter(a=>a.img).forEach(a=>conteudo.push({image:a.img, fit:[a.w-40, 42], absolutePosition:{x:a.x+20, y:462}, alignment:"center"}));
    lay.itens.forEach(i=>{
      const nomeItem = i.nome && !nome;
      if(nomeItem) return;
      conteudo.push({table:{widths:[i.w], body:[[{text:i.t, font:i.f, fontSize:i.tam, bold:(i.peso||0)>=700, italics:!!i.it,
        color:i.cor, characterSpacing:i.esp||0, alignment:"center", lineHeight:1, noWrap:!!i.nome}]]},
        layout:{hLineWidth:()=>0, vLineWidth:()=>0, paddingLeft:()=>0, paddingRight:()=>0, paddingTop:()=>0, paddingBottom:()=>0},
        absolutePosition:{x:i.x, y:i.y}});
    });
    return [{stack: conteudo, pageBreak: primeira ? undefined : "before"}];
  }
  async function gerarPdf(m, nomes, dataIso, arquivo){
    await carregarFontesTela();
    await prepararPdfMake();
    const content = [];
    nomes.forEach((n,i)=>content.push(...paginaPdf(m, n, dataIso, i===0)));
    window.pdfMake.createPdf({pageSize:"A4", pageOrientation:"landscape", pageMargins:[0,0,0,0], content,
      info:{title:"Certificado — Apocalipse: Revelações de Esperança"}}).download(arquivo);
  }

  window.Certificado = {carregarModelo, salvarModelo, previa, gerarPdf, carregarFontesTela, PADRAO, dataExtenso};
})();
