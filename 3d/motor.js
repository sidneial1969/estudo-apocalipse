// Motor comum das cenas 3D do estudo: interface (título, botões de vistas e itens, cartão com o texto do estudo),
// janela da Bíblia nas referências, toque nos objetos, câmera e laço de desenho. Cada cena só monta os objetos.
import * as THREE from "../assets/vendor/three/three.module.min.js";
import { OrbitControls } from "../assets/vendor/three/OrbitControls.js";
import { RoomEnvironment } from "../assets/vendor/three/RoomEnvironment.js";
import { RoundedBoxGeometry } from "../assets/vendor/three/RoundedBoxGeometry.js";
export { THREE };

export const EN = /[?&]lang=en/.test(location.search) || (()=>{ try{ return localStorage.getItem("apoc_lang")==="en"; }catch(_){ return false; } })();

// [sigla PT, nome PT, sigla bibliaonline, sigla EN, nome EN] — índice = livro (0 = Gênesis)
const LIVROS = [["Gn","Gênesis","gn","Gen.","Genesis"],["Êx","Êxodo","ex","Exod.","Exodus"],["Lv","Levítico","lv","Lev.","Leviticus"],["Nm","Números","nm","Num.","Numbers"],["Dt","Deuteronômio","dt","Deut.","Deuteronomy"],["Js","Josué","js","Josh.","Joshua"],["Jz","Juízes","jz","Judg.","Judges"],["Rt","Rute","rt","Ruth","Ruth"],["1Sm","1 Samuel","1sm","1 Sam.","1 Samuel"],["2Sm","2 Samuel","2sm","2 Sam.","2 Samuel"],["1Rs","1 Reis","1rs","1 Kings","1 Kings"],["2Rs","2 Reis","2rs","2 Kings","2 Kings"],["1Cr","1 Crônicas","1cr","1 Chron.","1 Chronicles"],["2Cr","2 Crônicas","2cr","2 Chron.","2 Chronicles"],["Ed","Esdras","ed","Ezra","Ezra"],["Ne","Neemias","ne","Neh.","Nehemiah"],["Et","Ester","et","Esther","Esther"],["Jó","Jó","jo","Job","Job"],["Sl","Salmos","sl","Ps.","Psalms"],["Pv","Provérbios","pv","Prov.","Proverbs"],["Ec","Eclesiastes","ec","Eccl.","Ecclesiastes"],["Ct","Cantares","ct","Song","Song of Solomon"],["Is","Isaías","is","Isa.","Isaiah"],["Jr","Jeremias","jr","Jer.","Jeremiah"],["Lm","Lamentações","lm","Lam.","Lamentations"],["Ez","Ezequiel","ez","Ezek.","Ezekiel"],["Dn","Daniel","dn","Dan.","Daniel"],["Os","Oseias","os","Hos.","Hosea"],["Jl","Joel","jl","Joel","Joel"],["Am","Amós","am","Amos","Amos"],["Ob","Obadias","ob","Obad.","Obadiah"],["Jn","Jonas","jn","Jonah","Jonah"],["Mq","Miqueias","mq","Mic.","Micah"],["Na","Naum","na","Nah.","Nahum"],["Hc","Habacuque","hc","Hab.","Habakkuk"],["Sf","Sofonias","sf","Zeph.","Zephaniah"],["Ag","Ageu","ag","Hag.","Haggai"],["Zc","Zacarias","zc","Zech.","Zechariah"],["Ml","Malaquias","ml","Mal.","Malachi"],["Mt","Mateus","mt","Matt.","Matthew"],["Mc","Marcos","mc","Mark","Mark"],["Lc","Lucas","lc","Luke","Luke"],["Jo","João","jo","John","John"],["At","Atos","at","Acts","Acts"],["Rm","Romanos","rm","Rom.","Romans"],["1Co","1 Coríntios","1co","1 Cor.","1 Corinthians"],["2Co","2 Coríntios","2co","2 Cor.","2 Corinthians"],["Gl","Gálatas","gl","Gal.","Galatians"],["Ef","Efésios","ef","Eph.","Ephesians"],["Fp","Filipenses","fp","Phil.","Philippians"],["Cl","Colossenses","cl","Col.","Colossians"],["1Ts","1 Tessalonicenses","1ts","1 Thess.","1 Thessalonians"],["2Ts","2 Tessalonicenses","2ts","2 Thess.","2 Thessalonians"],["1Tm","1 Timóteo","1tm","1 Tim.","1 Timothy"],["2Tm","2 Timóteo","2tm","2 Tim.","2 Timothy"],["Tt","Tito","tt","Titus","Titus"],["Fm","Filemom","fm","Philem.","Philemon"],["Hb","Hebreus","hb","Heb.","Hebrews"],["Tg","Tiago","tg","James","James"],["1Pe","1 Pedro","1pe","1 Pet.","1 Peter"],["2Pe","2 Pedro","2pe","2 Pet.","2 Peter"],["1Jo","1 João","1jo","1 John","1 John"],["2Jo","2 João","2jo","2 John","2 John"],["3Jo","3 João","3jo","3 John","3 John"],["Jd","Judas","jd","Jude","Jude"],["Ap","Apocalipse","ap","Rev.","Revelation"]];
const LIV = {}; LIVROS.forEach((l,i)=>{ LIV[EN ? l[3] : l[0]] = {i, nome: EN ? l[4] : l[1], sigla: l[2]}; });
const LIV_RE = Object.keys(LIV).sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")).join("|");
const esc = t => String(t).replace(/[&<>"]/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const listaVersos = v => { const o=[]; v.split(",").forEach(p=>{ p=p.trim(); if(/-/.test(p)){ const [a,b]=p.split("-").map(Number); for(let i=a;i<=b;i++) o.push(i); } else if(p) o.push(Number(p)); }); return o; };
function comReferencias(txt){
  return esc(txt).replace(/\(([^()]*\d+:\d+[^()]*)\)/g, (todo, grupo)=>{
    let livro = null;
    return "(" + grupo.split(";").map(parte=>{
      const m = parte.trim().match(new RegExp("^(?:(" + LIV_RE + ")\\s*)?(\\d+):([\\d,\\s\\-]+)$"));
      if(!m) return parte;
      if(m[1]) livro = m[1];
      if(!livro || !LIV[livro]) return parte;
      return `${parte.match(/^\s*/)[0]}<a class="ref" data-l="${esc(livro)}" data-c="${m[2]}" data-v="${m[3].trim()}">${parte.trim()}</a>`;
    }).join(";") + ")";
  });
}

const CSS = `
:root{--ouro:#d4a23c;--ouro-cl:#f3d488;--card:rgba(15,21,48,.92);--texto:#f4efe2}
html,body{margin:0;height:100%;background:#0f1530;color:var(--texto);font-family:"Fira Sans",system-ui,-apple-system,Segoe UI,Roboto,sans-serif;overflow:hidden;touch-action:none;-webkit-user-select:none;user-select:none}
#cena{position:fixed;inset:0;display:block;width:100%;height:100%}
.topo{position:fixed;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top) + 10px) 12px 8px;display:flex;gap:8px;align-items:center;background:linear-gradient(rgba(15,21,48,.9),rgba(15,21,48,0));pointer-events:none;z-index:3}
.topo h1{font-size:17px;margin:0;flex:1;letter-spacing:.04em;color:var(--ouro-cl);text-shadow:0 1px 6px #000}
.topo button{pointer-events:auto}
button{font:inherit;font-size:14px;border:1px solid rgba(243,212,136,.5);background:rgba(15,21,48,.85);color:var(--texto);border-radius:999px;padding:8px 13px;cursor:pointer}
button.on{background:var(--ouro);color:#1b1b1b;border-color:var(--ouro)}
.barra{position:fixed;left:0;right:0;display:flex;gap:6px;overflow-x:auto;padding:0 10px 2px;scrollbar-width:none;z-index:3}
.barra::-webkit-scrollbar{display:none}.barra button{white-space:nowrap;flex:0 0 auto}
.vistas{bottom:calc(env(safe-area-inset-bottom) + 10px)}
.itens{bottom:calc(env(safe-area-inset-bottom) + 56px)}.itens button{font-size:13px;padding:6px 11px;background:rgba(15,21,48,.75)}
.nota{position:fixed;left:12px;max-width:calc(100% - 24px);top:calc(env(safe-area-inset-top) + 50px);font-size:11px;pointer-events:none;background:rgba(15,21,48,.55);padding:3px 9px;border-radius:8px;z-index:3}
.dica{position:fixed;top:calc(env(safe-area-inset-top) + 78px);left:50%;transform:translateX(-50%);font-size:13px;background:rgba(0,0,0,.45);padding:6px 12px;border-radius:999px;white-space:nowrap;transition:opacity .6s;pointer-events:none;z-index:3}
.card{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 104px);max-width:560px;margin:0 auto;max-height:46vh;overflow:auto;background:var(--card);border:1px solid rgba(243,212,136,.45);border-radius:16px;padding:14px 16px 12px;box-shadow:0 8px 30px rgba(0,0,0,.5);touch-action:pan-y;-webkit-user-select:text;user-select:text;transform:translateY(20px);opacity:0;pointer-events:none;transition:.25s;z-index:4}
.card.aberto{transform:none;opacity:1;pointer-events:auto}
.card h2{margin:0 0 6px;font-size:18px;color:var(--ouro-cl);padding-right:34px}
.card .onde{font-size:12px;text-transform:uppercase;letter-spacing:.12em;opacity:.75;margin-bottom:6px}
.card p{margin:0 0 8px;font-size:15.5px;line-height:1.5}.card p:last-child{margin:0}
.card p a.ref{color:var(--ouro-cl);text-decoration:underline dotted;text-underline-offset:3px;cursor:pointer}
.card .x{position:absolute;right:10px;top:10px;padding:4px 10px}
.rotulo{position:fixed;transform:translate(-50%,-130%);font-size:12px;background:rgba(15,21,48,.8);border:1px solid rgba(243,212,136,.4);padding:2px 8px;border-radius:999px;white-space:nowrap;pointer-events:none;transition:opacity .2s;z-index:2}
.carregando{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;gap:14px;align-items:center;justify-content:center;background:#0f1530;color:var(--ouro-cl);font-size:16px;transition:opacity .5s}
.carregando .roda{width:44px;height:44px;border-radius:50%;border:4px solid rgba(243,212,136,.25);border-top-color:var(--ouro-cl);animation:gira 1s linear infinite}
@keyframes gira{to{transform:rotate(360deg)}}
.biblia[hidden]{display:none!important}
.biblia{position:fixed;inset:0;z-index:20;background:rgba(0,0,0,.55);display:flex;align-items:flex-end;justify-content:center;touch-action:none}
.biblia .caixa{position:relative;background:#f8f3e6;color:#2a2418;width:100%;max-width:560px;max-height:78vh;overflow:auto;border-radius:18px 18px 0 0;padding:16px 18px calc(env(safe-area-inset-bottom) + 16px);touch-action:pan-y;-webkit-user-select:text;user-select:text;font-family:Georgia,"Times New Roman",serif}
.biblia h3{margin:0 40px 4px 0;font-family:"Fira Sans",system-ui,sans-serif;font-size:18px;color:#2b2a5a}
.biblia p{margin:0 0 6px;font-size:17px;line-height:1.55}.biblia sup{font-size:11px;color:#9a7b2c;margin-right:3px}
.biblia .trad{font-family:"Fira Sans",system-ui,sans-serif;font-size:12px;color:#7a6a45;margin-top:8px}
.biblia .outras{margin-top:14px;padding:12px 14px;border-radius:12px;border:2px solid #d4a23c;background:rgba(212,162,60,.12);font-family:"Fira Sans",system-ui,sans-serif}
.biblia .outras b{display:block;margin-bottom:4px;color:#2b2a5a}.biblia .outras p{font-family:"Fira Sans",system-ui,sans-serif;font-size:14px;line-height:1.45;margin:0 0 10px}
.biblia .outras a{display:inline-block;background:#2b2a5a;color:#fff;text-decoration:none;border-radius:999px;padding:8px 14px;font-size:14px}
.biblia .fx{position:absolute;right:14px;top:12px;background:#2b2a5a;color:#fff;border:0}`;

export function iniciar(cfg){
  const T = EN ? cfg.textos.en : cfg.textos.pt;
  document.documentElement.lang = EN ? "en" : "pt-BR";
  document.title = T.titulo;
  const st = document.createElement("style"); st.textContent = CSS + (cfg.css||""); document.head.appendChild(st);
  document.body.insertAdjacentHTML("beforeend", `
    ${document.getElementById("carregando") ? "" : `<div class="carregando" id="carregando"><div class="roda"></div><div>${EN ? "Loading… please wait" : "Carregando… aguarde"}</div></div>`}
    <canvas id="cena"></canvas>
    <div class="topo"><h1>✦ ${esc(T.titulo)}</h1>${cfg.botaoExtra ? `<button id="b-extra"></button>` : ""}<button id="b-fechar" aria-label="Fechar">✕</button></div>
    <div class="nota">${esc(T.nota)}</div><div class="dica" id="dica">${esc(T.dica)}</div>
    <div id="rotulos"></div><div class="barra itens" id="itens"></div><div class="barra vistas" id="vistas"></div>
    <div class="card" id="card"><button class="x" id="card-x">✕</button><div class="onde" id="card-onde"></div><h2 id="card-tit"></h2><div id="card-txt"></div></div>
    <div class="biblia" id="biblia" hidden><div class="caixa"><button class="fx" id="biblia-x">✕</button><div id="biblia-corpo"></div></div></div>`);
  const $ = id => document.getElementById(id);

  // renderizador, cena, câmera
  const canvas = $("cena");
  const renderer = new THREE.WebGLRenderer({canvas, antialias:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = cfg.exposicao || 1.05;
  const scene = new THREE.Scene();
  // reflexos suaves para o ouro, a pérola e o cristal
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  if(cfg.intensidadeAmbiente != null) scene.environmentIntensity = cfg.intensidadeAmbiente;
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 3000);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  Object.assign(controls, {maxPolarAngle: Math.PI*0.49, minDistance: 3, maxDistance: 400}, cfg.controles||{});

  const M = (c, o={}) => new THREE.MeshStandardMaterial(Object.assign({color:c, roughness:.7, metalness:0}, o));
  const grupos = {};
  const grupo = nome => { const g = new THREE.Group(); g.userData.item = nome; grupos[nome] = g; scene.add(g); return g; };
  // caixas com cantos levemente arredondados (menos "quadrado"); r = raio do canto
  const caixa = (w,h,d,mat,x=0,y=0,z=0,r) => { r = r ?? Math.min(w,h,d)*.12; const m = new THREE.Mesh(r>0.001 ? new RoundedBoxGeometry(w,h,d,3,r) : new THREE.BoxGeometry(w,h,d), mat); m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; return m; };
  const ctx = {THREE, scene, camera, renderer, controls, M, grupo, grupos, caixa, EN, T};
  const api = cfg.montar(ctx) || {};

  // câmera / vistas
  let anim = null;
  const ajusta = (pos, alvo, perto) => {
    const p = new THREE.Vector3(...pos), a = new THREE.Vector3(...alvo);
    if(perto || camera.aspect >= 1) return p;
    return p.sub(a).multiplyScalar(Math.min(1.55, 1/camera.aspect*0.7)).add(a);
  };
  function voar(pos, alvo, perto, ms=1100){
    const p0 = camera.position.clone(), a0 = controls.target.clone(), p1 = ajusta(pos, alvo, perto), a1 = new THREE.Vector3(...alvo), t0 = performance.now();
    anim = t=>{ let k = Math.min(1,(t-t0)/ms); k = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2; camera.position.lerpVectors(p0,p1,k); controls.target.lerpVectors(a0,a1,k); if(k>=1) anim=null; };
  }
  ctx.voar = voar;
  Object.entries(cfg.vistas).forEach(([k,v])=>{
    const b = document.createElement("button"); b.textContent = T.vistas[k];
    b.onclick = ()=>{ if(v.antes) v.antes(); fecharCard(); voar(v.pos, v.alvo, v.perto); };
    $("vistas").appendChild(b);
  });
  cfg.ordem.forEach(k=>{ const b = document.createElement("button"); b.textContent = T.itens[k][0]; b.onclick = ()=>mostrar(k, true); $("itens").appendChild(b); });

  // cartão
  const card = $("card");
  function mostrar(k, enquadrar){
    const [tit, ...pars] = T.itens[k];
    $("card-tit").textContent = tit;
    $("card-txt").innerHTML = pars.map(p=>`<p>${comReferencias(p)}</p>`).join("");
    $("card-onde").textContent = (cfg.onde && T.onde && T.onde[cfg.onde[k]]) || "";
    card.classList.add("aberto"); card.scrollTop = 0;
    destacar(k);
    if(api.aoMostrar) api.aoMostrar(k);
    if(enquadrar){
      const f = (cfg.focos||{})[k] || {};
      const g = grupos[k]; if(!g) return;
      const c = new THREE.Box3().setFromObject(g).getCenter(new THREE.Vector3());
      if(f.alvo) c.set(...f.alvo);
      const dir = new THREE.Vector3(...(f.dir || [1,.65,.8])).normalize();
      const pos = c.clone().add(dir.multiplyScalar(f.dist || 14));
      const desce = innerHeight > innerWidth ? (f.desce ?? 2.5) : 0;   // objeto acima do cartão
      voar(pos.toArray(), [c.x, c.y - desce, c.z], f.perto);
    }
  }
  function fecharCard(){ card.classList.remove("aberto"); destacar(null); }
  ctx.mostrar = mostrar; ctx.fecharCard = fecharCard;
  $("card-x").onclick = fecharCard;
  let destacado = null;
  function destacar(k){
    if(destacado) destacado.traverse(o=>{ if(o.isMesh && o.userData.emi0!==undefined){ o.material.emissive.setHex(o.userData.emi0); o.material.emissiveIntensity = o.userData.emiI0; } });
    destacado = k && !(cfg.semDestaque||[]).includes(k) ? grupos[k] : null;
    if(destacado) destacado.traverse(o=>{ if(o.isMesh && o.material && o.material.emissive){ if(o.userData.emi0===undefined){ o.material = o.material.clone(); o.userData.emi0 = o.material.emissive.getHex(); o.userData.emiI0 = o.material.emissiveIntensity; } o.material.emissive.setHex(0x8a6a10); o.material.emissiveIntensity = .5; } });
  }

  // Bíblia nas referências
  $("card-txt").addEventListener("click", e=>{
    const a = e.target.closest("a.ref"); if(!a) return; e.preventDefault();
    const L = LIV[a.dataset.l], c = a.dataset.c, v = a.dataset.v, vs = listaVersos(v);
    const linhas = vs.map(n=>{ const t = (window.B3D && B3D[EN?"en":"pt"][`${L.i}|${c}|${n}`]) || ""; return t ? `<sup>${n}</sup>${esc(t)} ` : ""; }).join("");
    const ini = vs[0], fim = vs[vs.length-1], faixa = ini===fim ? ini : ini+"-"+fim;
    const link = EN ? `https://www.biblegateway.com/passage/?search=${encodeURIComponent(L.nome+" "+c+":"+faixa)}&version=KJV;NKJV;NIV` : `https://www.bibliaonline.com.br/ara/${L.sigla}/${c}/${faixa}`;
    $("biblia-corpo").innerHTML = `<h3>${esc(L.nome)} ${c}:${esc(v)}</h3><p>${linhas || "—"}</p>
      <div class="trad">${EN ? "Translation: King James Version (public domain)." : "Tradução: Bíblia Livre (licença Creative Commons BY 3.0 BR)."}</div>
      <div class="outras"><b>${EN ? "📖 Get to know other versions" : "📖 Conheça outras versões"}</b>
        <p>${EN ? "Each translation brings out a nuance of the original text. Reading the same passage in other versions can shed new light on what God wants to teach us here." : "Cada tradução realça um detalhe do texto original. Ler a mesma passagem em outras versões pode lançar nova luz sobre o que Deus quer nos ensinar aqui."}</p>
        <a href="${link}" target="_blank" rel="noopener">${EN ? "Read in KJV, NKJV, NIV ↗" : "Ler na ARA e em outras versões ↗"}</a></div>`;
    $("biblia").hidden = false;
  });
  $("biblia-x").onclick = ()=>{ $("biblia").hidden = true; };
  $("biblia").addEventListener("click", e=>{ if(e.target.id==="biblia") e.currentTarget.hidden = true; });

  // toque nos objetos
  const ray = new THREE.Raycaster(), pt = new THREE.Vector2(); let ini = null;
  const visivel = o => { while(o){ if(!o.visible) return false; o = o.parent; } return true; };
  canvas.addEventListener("pointerdown", e=>{ ini = [e.clientX, e.clientY, performance.now()]; });
  canvas.addEventListener("pointerup", e=>{
    if(!ini) return; const [x,y,t] = ini; ini = null;
    if(Math.hypot(e.clientX-x, e.clientY-y) > 8 || performance.now()-t > 500) return;
    const r = canvas.getBoundingClientRect(); pt.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1);
    ray.setFromCamera(pt, camera);
    const alvos = []; scene.traverse(o=>{ if(o.isMesh && o.visible) alvos.push(o); });
    for(const h of ray.intersectObjects(alvos, false)){
      let o = h.object, k = null; while(o){ if(o.userData && o.userData.item){ k = o.userData.item; break; } o = o.parent; }
      if(!k || !visivel(h.object) || !T.itens[k]) continue;
      mostrar(k, false); return;
    }
    fecharCard();
  });

  // rótulos flutuantes na visão de longe
  const rotulos = {}; (cfg.rotulos||[]).forEach(([k, altura])=>{ const d = document.createElement("div"); d.className = "rotulo"; d.textContent = T.itens[k][0]; $("rotulos").appendChild(d); rotulos[k] = {d, altura}; });
  const v3 = new THREE.Vector3();
  function atualizarRotulos(){
    const longe = camera.position.distanceTo(controls.target) > (cfg.distRotulos||35) && !card.classList.contains("aberto");
    for(const k in rotulos){
      const {d, altura} = rotulos[k]; new THREE.Box3().setFromObject(grupos[k]).getCenter(v3); if(altura!=null) v3.y = altura;
      v3.project(camera);
      if(!longe || v3.z>1){ d.style.opacity = 0; continue; }
      d.style.opacity = 1; d.style.left = ((v3.x+1)/2*innerWidth)+"px"; d.style.top = ((1-v3.y)/2*innerHeight)+"px";
    }
  }

  // botões do topo
  setTimeout(()=>{ $("dica").style.opacity = 0; }, 6000);
  $("b-fechar").onclick = ()=>{ if(window.parent && window.parent !== window) window.parent.postMessage({tipo:"fechar-3d"}, "*"); else history.length > 1 ? history.back() : (location.href = "../index.html"); };
  if(cfg.botaoExtra){ const b = $("b-extra"); const at = ()=>{ const on = cfg.botaoExtra.estado(); b.textContent = on ? T.extraOn : T.extraOff; b.classList.toggle("on", on); }; b.onclick = ()=>{ cfg.botaoExtra.alternar(); at(); }; ctx.atualizarExtra = at; at(); }

  // laço
  function tamanho(){ const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w/h; camera.fov = w<h ? 62 : 45; camera.updateProjectionMatrix(); }
  addEventListener("resize", tamanho); tamanho();
  const v0 = cfg.vistas[cfg.inicial || Object.keys(cfg.vistas)[0]];
  camera.position.copy(ajusta(v0.pos, v0.alvo, v0.perto)); controls.target.set(...v0.alvo);
  const relogio = new THREE.Clock();
  let quadros = 0;
  function quadro(t){
    if(++quadros === 3){ const c = $("carregando"); c.style.opacity = 0; setTimeout(()=>c.remove(), 500); }
    const dt = relogio.getDelta(), s = relogio.elapsedTime;
    if(anim) anim(t);
    controls.update();
    if(api.animar) api.animar(dt, s, camera);
    renderer.render(scene, camera);
    atualizarRotulos();
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  // abrir já num item (?foco=arvore)
  const foco = (location.search.match(/[?&]foco=([\w-]+)/)||[])[1];
  if(foco && T.itens[foco]) setTimeout(()=>mostrar(foco, true), 700);
  return ctx;
}
