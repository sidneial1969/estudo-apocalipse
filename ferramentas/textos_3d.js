// Gera 3d/<cena>-textos.js com trechos LITERAIS dos comentários de uma lição (PT e EN).
// Uso: node ferramentas/textos_3d.js <config.json>
// config: {licao, saida, variavel, itens:{chave:{nome:{pt,en}, partes:[{q, ini:{pt,en}|null, fim:{pt,en}|null}]}}}
global.window = {}; require("../data/licoes.js"); require("../data/licoes.en.js");
const fs = require("fs"), cfg = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const com = (C, n) => C.licoes[cfg.licao].perguntas.find(q=>q.n===n).comentario.join(" ");
function corte(txt, ini, fim){
  const a = ini ? txt.indexOf(ini) : 0; if(a<0) throw new Error("marco não achado: "+ini);
  const b = fim ? txt.indexOf(fim, a+1) : txt.length; if(b<0) throw new Error("marco não achado: "+fim);
  return txt.slice(a, b).trim();
}
const out = {};
for(const [lang, C] of [["pt", window.CURSO], ["en", window.CURSO_EN]]){
  out[lang] = {};
  for(const [k, it] of Object.entries(cfg.itens)){
    out[lang][k] = [it.nome[lang], ...it.partes.map(p=> p.txt ? p.txt[lang] : corte(com(C, p.q), p.ini && p.ini[lang], p.fim && p.fim[lang]))];
  }
}
fs.writeFileSync(cfg.saida, `/* Trechos literais dos comentários da Lição ${cfg.licao} (gerado por ferramentas/textos_3d.js) */\nwindow.${cfg.variavel} = ` + JSON.stringify(out, null, 1) + ";\n");
for(const l in out) for(const k in out[l]) console.log(l, k, "|", out[l][k].slice(1).map(x=>x.slice(0,60)).join(" || "));
