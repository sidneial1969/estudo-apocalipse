/*
 * Certificados — módulo do painel do administrador.
 * Prévia ao vivo (HTML) e PDF (pdfmake) feitos a partir do MESMO layout,
 * para o PDF sair igual ao que aparece na tela.
 * Fontes livres (SIL OFL): Poppins e Great Vibes (assets/fontes).
 */
(function(){
  const W = 842, H = 595;                       // A4 deitado, em pontos
  const PRETO = "#141414", MARINHO = "#1f3461", MARINHO2 = "#2b4677", OURO = "#a8802c", CINZA = "#3d3d3d", CINZA2 = "#5c5c5c", CREME = "#fcf9ec";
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
    qtdAssinaturas: 1,
    imagemTopo: true
  };
  // imagem da volta de Jesus na faixa azul de cima (recortada no formato da faixa)
  const MARCA = {src:"assets/certificado/marca-topo.png", x:150, y:0, w:692, h:240};
  let marcaDataUrl = null;
  async function marcaComoDataUrl(){
    if(marcaDataUrl) return marcaDataUrl;
    const blob = await (await fetch(MARCA.src)).blob();
    marcaDataUrl = await new Promise(ok=>{ const r = new FileReader(); r.onload = ()=>ok(r.result); r.readAsDataURL(blob); });
    return marcaDataUrl;
  }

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
      @font-face{font-family:"CertPoppins";src:url(assets/fontes/Poppins-Regular.ttf);font-weight:400}
      @font-face{font-family:"CertPoppins";src:url(assets/fontes/Poppins-SemiBold.ttf);font-weight:600}
      @font-face{font-family:"CertPoppins";src:url(assets/fontes/Poppins-Italic.ttf);font-style:italic}
      @font-face{font-family:"CertPoppinsLight";src:url(assets/fontes/Poppins-Light.ttf)}
      @font-face{font-family:"CertVibes";src:url(assets/fontes/GreatVibes-Regular.ttf)}`;
    document.head.appendChild(css);
    fontesProntas = Promise.all([
      document.fonts.load('40px "CertVibes"'), document.fonts.load('600 40px "CertPoppins"'),
      document.fonts.load('400 20px "CertPoppins"'), document.fonts.load('italic 20px "CertPoppins"'), document.fonts.load('20px "CertPoppinsLight"')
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
    const max = 54, limite = 560;
    if(!nome) return max;
    const w = largura(nome, max);
    return Math.max(22, Math.min(max, Math.floor(max * limite / w)));
  }

  // ---------- layout (fonte única para prévia e PDF) ----------
  const CX = 440;            // centro do texto (um pouco à direita, por causa do selo)
  function layout(m, nome, dataIso){
    const tn = tamanhoNome(nome);
    const L = (t, cx, y, w, f, tam, cor, extra) => Object.assign({t, x:cx - w/2, y, w, f, tam, cor}, extra||{});
    const itens = [
      L(m.titulo.toUpperCase(), CX, 108, 600, "CertPoppins", 52, PRETO, {peso:600, esp:1}),
      L(m.subtitulo.toUpperCase(), CX, 168, 600, "CertPoppins", 20, PRETO, {esp:1}),
      L(m.abertura, CX, 203, 600, "CertPoppinsLight", 15, CINZA),
      L(nome || "Nome do aluno", CX, 300 - tn*1.22, 640, "CertVibes", tn, nome ? PRETO : "#bdb7a0", {nome:true}),
      L(m.corpo, CX, 316, 520, "CertPoppins", 11.5, CINZA, {lh:1.35}),
    ];
    if(m.mostrarVersiculo && m.versiculo) itens.push(L(m.versiculo, CX, 366, 470, "CertPoppins", 9, CINZA2, {it:true, lh:1.3}));
    const data = dataExtenso(dataIso);
    if(m.local){
      itens.push(L(m.local, CX - 150, 408, 240, "CertPoppins", 11.5, CINZA, {it:true}));
      itens.push(L(data, CX + 150, 408, 240, "CertPoppins", 11.5, CINZA, {it:true}));
    } else itens.push(L(data, CX, 408, 300, "CertPoppins", 11.5, CINZA, {it:true}));
    const n = Number(m.qtdAssinaturas)||0;
    const cxs = n===1 ? [CX] : n===2 ? [CX - 150, CX + 150] : [];
    const assin = [];
    cxs.forEach((cx,i)=>{
      const a = m.assinaturas[i] || {};
      assin.push({x: cx - 95, w: 190, img: a.img});
      if(a.nome) itens.push(L(a.nome, cx, 472, 230, "CertPoppins", 10.5, PRETO, {peso:600}));
      if(a.cargo) itens.push(L(a.cargo, cx, a.nome ? 487 : 472, 230, "CertPoppins", 9.5, CINZA));
    });
    return {itens, assin};
  }

  // ---------- desenho de fundo (SVG) ----------
  function decoracao(lay){
    // curvas das faixas (onda de cima e onda de baixo)
    const ondaCima  = "M150 0 C 250 40 380 70 520 86 C 660 102 760 150 842 240";
    const ondaBaixo = "M0 420 C 80 488 190 528 350 550 C 520 572 700 580 842 586";
    const ouro = id => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#9c7526"/><stop offset="0.22" stop-color="#f6e7a8"/><stop offset="0.45" stop-color="#c49a3e"/>
        <stop offset="0.68" stop-color="#fff2c2"/><stop offset="1" stop-color="#a8802c"/></linearGradient>`;
    // treliça geométrica discreta sobre o azul
    let trelica = "";
    for(let x=-600; x<900; x+=46){ trelica += `<line x1="${x}" y1="0" x2="${x+595}" y2="595"/><line x1="${x+595}" y1="0" x2="${x}" y2="595"/>`; }
    // selo dourado (pequeno), canto inferior esquerdo
    const sx = 92, sy = 478, R = 33;
    let estrela = "";
    for(let i=0;i<48;i++){ const a = i*Math.PI/24, r = i%2 ? R : R+4.5; estrela += `${i?"L":"M"}${(sx+r*Math.cos(a)).toFixed(2)} ${(sy+r*Math.sin(a)).toFixed(2)} `; }
    let pontos = "";
    for(let i=0;i<40;i++){ const a = i*Math.PI/20; pontos += `<circle cx="${(sx+(R-5)*Math.cos(a)).toFixed(2)}" cy="${(sy+(R-5)*Math.sin(a)).toFixed(2)}" r="0.9" fill="#8a6a22"/>`; }
    const fita = (x1, dir) => `<path d="M${x1} ${sy+18} L${x1+dir*16} ${sy+70} L${x1+dir*7} ${sy+62} L${x1-dir*3} ${sy+74} L${x1-dir*12} ${sy+22}Z" fill="url(#ouroV)"/>`;
    const linhasAss = lay.assin.map(a=>`<line x1="${a.x}" y1="466" x2="${a.x+a.w}" y2="466" stroke="${MARINHO}" stroke-width="1.6"/>`).join("");
    const cx = CX;
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
      <defs>${ouro("ouroH")}
        <linearGradient id="ouroV" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e3a0"/><stop offset="0.5" stop-color="#c79c3f"/><stop offset="1" stop-color="#8f6a20"/></linearGradient>
        <radialGradient id="ouroR" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#fff1bd"/><stop offset="0.55" stop-color="#d7ae52"/><stop offset="1" stop-color="#9c7526"/></radialGradient>
        <clipPath id="clipCima"><path d="${ondaCima} L842 0 Z"/></clipPath>
        <clipPath id="clipBaixo"><path d="${ondaBaixo} L842 595 L0 595 Z"/></clipPath>
      </defs>
      <rect x="0" y="0" width="${W}" height="${H}" fill="${CREME}"/>
      <path d="${ondaCima} L842 0 Z" fill="${MARINHO}"/>
      <path d="${ondaBaixo} L842 595 L0 595 Z" fill="${MARINHO}"/>
      <g clip-path="url(#clipCima)" stroke="${MARINHO2}" stroke-width="1.2" fill="none">${trelica}</g>
      <g clip-path="url(#clipBaixo)" stroke="${MARINHO2}" stroke-width="1.2" fill="none">${trelica}</g>
      <path d="${ondaCima}" fill="none" stroke="url(#ouroH)" stroke-width="13"/>
      <path d="${ondaBaixo}" fill="none" stroke="url(#ouroH)" stroke-width="13"/>
      <path d="M182 16 C 280 52 400 78 530 94 C 660 110 750 150 830 228" fill="none" stroke="#e9d48d" stroke-width="1.2" opacity="0.8"/>
      <path d="M0 438 C 80 504 190 542 350 563 C 520 583 700 590 842 595" fill="none" stroke="#e9d48d" stroke-width="1.2" opacity="0.8"/>
      <line x1="${cx-270}" y1="302" x2="${cx+270}" y2="302" stroke="#c9a24a" stroke-width="0.8"/>
      <path d="M${cx-16} 302 C ${cx-8} 296 ${cx-4} 308 ${cx} 302 C ${cx+4} 296 ${cx+8} 308 ${cx+16} 302" fill="none" stroke="#c9a24a" stroke-width="1"/>
      <circle cx="${cx}" cy="302" r="2" fill="#c9a24a"/>
      ${linhasAss}
      ${fita(sx-8, -1)}${fita(sx+8, 1)}
      <path d="${estrela}Z" fill="url(#ouroV)"/>
      <circle cx="${sx}" cy="${sy}" r="${R-2}" fill="url(#ouroR)" stroke="#9c7526" stroke-width="0.8"/>
      ${pontos}
      <circle cx="${sx}" cy="${sy}" r="${R-9}" fill="url(#ouroR)" stroke="#b8913a" stroke-width="0.6"/>
    </svg>`;
  }

  // ---------- prévia ----------
  function previa(alvo, m, nome, dataIso){
    const lay = layout(m, nome, dataIso);
    const txt = lay.itens.map(i=>`<div style="position:absolute;left:${i.x}px;top:${i.y}px;width:${i.w}px;text-align:center;
      font-family:${i.f};font-size:${i.tam}px;font-weight:${i.peso||400};${i.it?"font-style:italic;":""}color:${i.cor};
      letter-spacing:${i.esp||0}px;line-height:${i.lh ? `calc(${i.lh} * 1.5em)` : "normal"};white-space:${i.nome?"nowrap":"normal"}">${esc(i.t)}</div>`).join("");
    const imgs = lay.assin.filter(a=>a.img).map(a=>`<img src="${a.img}" style="position:absolute;left:${a.x+15}px;top:424px;width:${a.w-30}px;height:40px;object-fit:contain">`).join("");
    const marca = m.imagemTopo ? `<img src="${MARCA.src}" alt="" style="position:absolute;left:${MARCA.x}px;top:${MARCA.y}px;width:${MARCA.w}px;height:${MARCA.h}px">` : "";
    alvo.innerHTML = `<div class="cert-folha" style="width:${W}px;height:${H}px">${decoracao(lay)}${marca}${imgs}${txt}</div>`;
    const folha = alvo.firstChild, escala = alvo.clientWidth / W;
    folha.style.transform = `scale(${escala})`; alvo.style.height = (H*escala) + "px";
  }

  // ---------- PDF ----------
  async function prepararPdfMake(){
    const carrega = src => new Promise((ok,erro)=>{ const s=document.createElement("script"); s.src=src; s.onload=ok; s.onerror=erro; document.head.appendChild(s); });
    if(!window.pdfMake) await carrega("assets/vendor/pdfmake.min.js");
    if(!window.pdfMake.vfs || !window.pdfMake.vfs["Roboto-Regular.ttf"]) await carrega("assets/vendor/vfs_fonts.js");
    const vfs = window.pdfMake.vfs;
    const arquivos = ["Poppins-Regular.ttf","Poppins-SemiBold.ttf","Poppins-Italic.ttf","Poppins-Light.ttf","GreatVibes-Regular.ttf"];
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
      CertPoppins:{normal:"Poppins-Regular.ttf", bold:"Poppins-SemiBold.ttf", italics:"Poppins-Italic.ttf", bolditalics:"Poppins-Italic.ttf"},
      CertPoppinsLight:{normal:"Poppins-Light.ttf", bold:"Poppins-Light.ttf", italics:"Poppins-Light.ttf", bolditalics:"Poppins-Light.ttf"},
      CertVibes:{normal:"GreatVibes-Regular.ttf", bold:"GreatVibes-Regular.ttf", italics:"GreatVibes-Regular.ttf", bolditalics:"GreatVibes-Regular.ttf"}
    });
  }
  function paginaPdf(m, nome, dataIso, primeira, marca){
    const lay = layout(m, nome, dataIso);
    const conteudo = [{svg: decoracao(lay), width: W, height: H, absolutePosition:{x:0, y:0}}];
    if(marca) conteudo.push({image: marca, width: MARCA.w, height: MARCA.h, absolutePosition:{x:MARCA.x, y:MARCA.y}});
    lay.assin.filter(a=>a.img).forEach(a=>conteudo.push({image:a.img, fit:[a.w-30, 40], absolutePosition:{x:a.x+15, y:424}}));
    lay.itens.forEach(i=>{
      const nomeItem = i.nome && !nome;
      if(nomeItem) return;
      conteudo.push({table:{widths:[i.w], body:[[{text:i.t, font:i.f, fontSize:i.tam, bold:(i.peso||0)>=600, italics:!!i.it,
        color:i.cor, characterSpacing:i.esp||0, alignment:"center", lineHeight:i.lh||1, noWrap:!!i.nome}]]},
        layout:{hLineWidth:()=>0, vLineWidth:()=>0, paddingLeft:()=>0, paddingRight:()=>0, paddingTop:()=>0, paddingBottom:()=>0},
        absolutePosition:{x:i.x, y:i.y}});
    });
    return [{stack: conteudo, pageBreak: primeira ? undefined : "before"}];
  }
  async function gerarPdf(m, nomes, dataIso, arquivo){
    await carregarFontesTela();
    await prepararPdfMake();
    const marca = m.imagemTopo ? await marcaComoDataUrl() : null;
    const content = [];
    nomes.forEach((n,i)=>content.push(...paginaPdf(m, n, dataIso, i===0, marca)));
    window.pdfMake.createPdf({pageSize:"A4", pageOrientation:"landscape", pageMargins:[0,0,0,0], content,
      info:{title:"Certificado — Apocalipse: Revelações de Esperança"}}).download(arquivo);
  }

  window.Certificado = {carregarModelo, salvarModelo, previa, gerarPdf, carregarFontesTela, PADRAO, dataExtenso};
})();
