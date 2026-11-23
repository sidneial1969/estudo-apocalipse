/**
 * Estudo Bíblico Online — "Apocalipse: Revelações de Esperança"
 * Backend em Google Apps Script ligado a uma Planilha Google.
 *
 * COMO INSTALAR (uma vez):
 * 1. Crie uma Planilha Google nova (ex.: "Estudo Apocalipse - Alunos").
 * 2. Menu Extensões > Apps Script. Apague o conteúdo e cole este arquivo inteiro.
 * 3. Troque a senha em SENHA_ADMIN_INICIAL abaixo e salve (ícone de disquete).
 * 4. No topo, escolha a função "configurar" e clique em Executar. Autorize o acesso.
 * 5. Implantar > Nova implantação > tipo "App da Web":
 *      Executar como: Eu  ·  Quem pode acessar: Qualquer pessoa
 *    Copie a URL gerada e cole em config.js (API_URL).
 * Para atualizar este código depois: Implantar > Gerenciar implantações > editar (lápis) > Versão: Nova versão
 * (confira sempre "Quem pode acessar: Qualquer pessoa").
 *
 * GABARITO: o arquivo Gabarito.gs (enviado à parte, NÃO fica no GitHub) tem a função importarGabarito(),
 * que grava as respostas na aba "Gabarito". As respostas podem ser corrigidas direto nessa aba.
 * Cada lição só aparece para os alunos depois de liberada no painel do administrador.
 */

const SENHA_ADMIN_INICIAL = "troque-esta-senha";

const ABAS = {
  Alunos:    ["id","data_cadastro","nome","email","telefone","cidade","uf","igreja","turma","aceite_lgpd","data_aceite","versao_termo","ultimo_acesso","licao_atual","licoes_concluidas"],
  Respostas: ["id_aluno","licao","dados","concluida","data_conclusao","atualizado_em"],
  Acessos:   ["data","id_aluno","licao","evento","dispositivo"],
  Gabarito:  ["codigo","licao","pergunta","tipo","resposta","observacoes"]
};

function configurar(){
  const ss = SpreadsheetApp.getActive();
  Object.keys(ABAS).forEach(nome=>{
    let sh = ss.getSheetByName(nome);
    if(!sh) sh = ss.insertSheet(nome);
    sh.getRange(1,1,1,ABAS[nome].length).setValues([ABAS[nome]]).setFontWeight("bold").setBackground("#ebe8f6");
    sh.setFrozenRows(1);
  });
  const s1 = ss.getSheetByName("Página1") || ss.getSheetByName("Sheet1");
  if(s1 && ss.getSheets().length>1) ss.deleteSheet(s1);
  // só define a senha na primeira vez (não sobrescreve a senha já configurada)
  const props = PropertiesService.getScriptProperties();
  if(!props.getProperty("SENHA_ADMIN")) props.setProperty("SENHA_ADMIN", SENHA_ADMIN_INICIAL);
}

// ---------- gabarito ----------
function liberadas(){
  try{ return JSON.parse(PropertiesService.getScriptProperties().getProperty("GABARITO_LIBERADAS") || "[]"); }catch(e){ return []; }
}
function itensGabarito(filtro){
  const sh = aba("Gabarito"); if(!sh) return {};
  const out = {};
  linhas("Gabarito").forEach(g=>{
    if(!g.codigo) return;
    if(filtro && filtro.indexOf(Number(g.licao)) < 0) return;
    out[g.codigo] = {licao:Number(g.licao), tipo:g.tipo, resposta:String(g.resposta), obs:String(g.observacoes||"")};
  });
  return out;
}

// ---------- utilitários ----------
function aba(n){ return SpreadsheetApp.getActive().getSheetByName(n); }
function agora(){ return new Date().toISOString(); }
function soDigitos(s){ return String(s||"").replace(/\D/g,""); }
function limpar(s, max){ return String(s==null?"":s).replace(/^[=+\-@]/,"'$&").slice(0, max||300); } // evita fórmulas injetadas
function saida(obj){ return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

function linhas(nome){
  const sh = aba(nome), v = sh.getDataRange().getValues(), cab = v.shift();
  return v.map((r,i)=>{ const o={_linha:i+2}; cab.forEach((c,j)=>o[c]=r[j]); return o; });
}
function gravarLinha(nome, obj, linha){
  const sh = aba(nome), cab = ABAS[nome];
  const valores = [cab.map(c=>obj[c]===undefined?"":obj[c])];
  if(linha) sh.getRange(linha,1,1,cab.length).setValues(valores);
  else sh.appendRow(valores[0]);
}
function progressoDe(id){
  const p = {};
  linhas("Respostas").filter(r=>r.id_aluno===id).forEach(r=>{ try{ p[r.licao] = JSON.parse(r.dados); }catch(e){} });
  return p;
}
function semLinha(o){ const c = Object.assign({}, o); delete c._linha; return c; }

// ---------- entrada ----------
function doGet(){ return saida({ok:true, msg:"API do Estudo Apocalipse funcionando."}); }

function doPost(e){
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try{
    const d = JSON.parse(e.postData.contents);
    const acoes = {cadastrar, entrar, salvar, evento, admin, gabarito, liberar};
    if(!acoes[d.acao]) return saida({ok:false, erro:"Ação inválida"});
    return saida(acoes[d.acao](d));
  } catch(err){
    return saida({ok:false, erro:"Erro no servidor: " + err});
  } finally { lock.releaseLock(); }
}

// ---------- ações ----------
function cadastrar(d){
  const email = String(d.email||"").trim().toLowerCase();
  if(!email || !d.nome || soDigitos(d.telefone).length<10) return {ok:false, erro:"Preencha nome, e-mail e telefone com DDD."};
  const ex = linhas("Alunos").find(a=>a.email===email);
  if(ex){
    if(soDigitos(ex.telefone)!==soDigitos(d.telefone)) return {ok:false, erro:"Este e-mail já está cadastrado. Use “Já tenho cadastro” para entrar."};
    return {ok:true, existente:true, aluno:semLinha(ex), progresso:progressoDe(ex.id)};
  }
  const a = {
    id: "A" + Utilities.getUuid().slice(0,8).toUpperCase(), data_cadastro: agora(),
    nome: limpar(d.nome,120), email: limpar(email,120), telefone: limpar(d.telefone,30),
    cidade: limpar(d.cidade,80), uf: limpar(d.uf,2), igreja: limpar(d.igreja,120), turma: limpar(d.turma,60),
    aceite_lgpd: "SIM", data_aceite: agora(), versao_termo: limpar(d.versao_termo,10),
    ultimo_acesso: agora(), licao_atual: 0, licoes_concluidas: 0
  };
  gravarLinha("Alunos", a);
  return {ok:true, aluno:a, progresso:{}};
}

function entrar(d){
  const email = String(d.email||"").trim().toLowerCase();
  const ex = linhas("Alunos").find(a=>a.email===email && soDigitos(a.telefone)===soDigitos(d.telefone));
  if(!ex) return {ok:false, erro:"Não encontramos cadastro com esse e-mail e telefone."};
  return {ok:true, aluno:semLinha(ex), progresso:progressoDe(ex.id)};
}

function salvar(d){
  const alunos = linhas("Alunos"), a = alunos.find(x=>x.id===d.id);
  if(!a) return {ok:false, erro:"Aluno não encontrado"};
  const resp = linhas("Respostas");
  let r = resp.find(x=>x.id_aluno===d.id && String(x.licao)===String(d.licao));
  const dados = JSON.stringify(d.dados||{}).slice(0, 45000);
  const concl = d.dados && d.dados.concluida;
  const novo = {id_aluno:d.id, licao:Number(d.licao), dados:dados, concluida: concl?"SIM":"",
                data_conclusao: (r && r.data_conclusao) || (concl? agora() : ""), atualizado_em: agora()};
  gravarLinha("Respostas", novo, r ? r._linha : null);
  const concluidas = resp.filter(x=>x.id_aluno===d.id && x.concluida==="SIM" && String(x.licao)!==String(d.licao)).length + (concl?1:0);
  a.ultimo_acesso = agora();
  a.licoes_concluidas = concluidas;
  a.licao_atual = Math.max(Number(a.licao_atual)||0, Number(d.licao));
  gravarLinha("Alunos", a, a._linha);
  return {ok:true};
}

function evento(d){
  gravarLinha("Acessos", {data:agora(), id_aluno:limpar(d.id,20), licao:limpar(d.licao,3), evento:limpar(d.evento,30), dispositivo:limpar(d.dispositivo,20)});
  const a = linhas("Alunos").find(x=>x.id===d.id);
  if(a){
    a.ultimo_acesso = agora();
    if(d.licao) a.licao_atual = Math.max(Number(a.licao_atual)||0, Number(d.licao));
    gravarLinha("Alunos", a, a._linha);
  }
  return {ok:true};
}

function senhaOk(d){
  const senha = PropertiesService.getScriptProperties().getProperty("SENHA_ADMIN");
  return !!senha && d.senha === senha;
}

function admin(d){
  if(!senhaOk(d)) return {ok:false, erro:"Senha incorreta."};
  const acessos = linhas("Acessos");
  return {
    ok:true,
    alunos: linhas("Alunos").map(semLinha),
    respostas: linhas("Respostas").map(r=>({id_aluno:r.id_aluno, licao:r.licao, concluida:r.concluida, data_conclusao:r.data_conclusao, atualizado_em:r.atualizado_em, dados:r.dados})),
    acessos: acessos.slice(-5000).map(semLinha),
    gabarito: itensGabarito(null),
    liberadas: liberadas()
  };
}

// público: devolve só as lições cujo gabarito já foi liberado
function gabarito(d){
  const lib = liberadas();
  return {ok:true, liberadas: lib, itens: itensGabarito(lib)};
}

// admin: libera ou recolhe o gabarito de uma lição
function liberar(d){
  if(!senhaOk(d)) return {ok:false, erro:"Senha incorreta."};
  const n = Number(d.licao); if(!(n>=1 && n<=21)) return {ok:false, erro:"Lição inválida."};
  let lib = liberadas().filter(x=>x!==n);
  if(d.liberar) lib.push(n);
  lib.sort((a,b)=>a-b);
  PropertiesService.getScriptProperties().setProperty("GABARITO_LIBERADAS", JSON.stringify(lib));
  return {ok:true, liberadas: lib};
}
