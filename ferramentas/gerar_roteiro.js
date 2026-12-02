// node ferramentas/gerar_roteiro.js  -> audio/roteiro.json (lista de trechos para gerar os MP3)
const fs = require("fs"), vm = require("vm"), path = require("path");
const raiz = path.join(__dirname, "..");
const ctx = {window:{}}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(raiz,"data/licoes.js"),"utf8"), ctx);
const R = require(path.join(raiz,"assets/roteiro.js"));
const lista = R.tudo(ctx.window.CURSO).map(({id,papel,licao,q,texto})=>({id,papel,licao,q,texto}));
fs.writeFileSync(path.join(raiz,"audio/roteiro.json"), JSON.stringify(lista));
console.log(lista.length, "trechos,", lista.reduce((s,x)=>s+x.texto.length,0), "caracteres");
const l1 = lista.filter(x=>x.licao===1); console.log("Lição 1:", l1.length, "trechos,", l1.reduce((s,x)=>s+x.texto.length,0), "caracteres");
