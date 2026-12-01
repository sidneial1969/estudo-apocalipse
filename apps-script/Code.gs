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
 * E-MAIL DE RECUPERAÇÃO: depois de colar uma versão nova deste código, escolha a função
 * "autorizarEmail" no topo e clique em Executar uma vez, para autorizar o envio de e-mails.
 *
 * GABARITO: o arquivo Gabarito.gs (enviado à parte, NÃO fica no GitHub) tem a função importarGabarito(),
 * que grava as respostas na aba "Gabarito". As respostas podem ser corrigidas direto nessa aba.
 * Cada lição só aparece para os alunos depois de liberada no painel do administrador.
 */

// E-mail que aparece como "responder para" nas mensagens de código de acesso
const EMAIL_CONTATO = "sidneial@yahoo.com.br";
const SITE_URL = "https://sidneial1969.github.io/estudo-apocalipse/";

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
// Telefone em forma única para comparar: aceita com ou sem +55, com 0 na frente, com ou sem máscara.
function telCanon(s){
  const t = String(s||"").trim(); let d = soDigitos(t).replace(/^0+/,"");
  if(!t.startsWith("+") && (d.length===10 || d.length===11)) d = "55" + d;   // número do Brasil sem o +55
  return d;
}
function telIgual(a, b){
  const x = telCanon(a), y = telCanon(b);
  if(!x || !y) return false;
  if(x===y) return true;
  // Brasil: mesmo número com e sem o 9 extra do celular
  const sem9 = v => (v.length===13 && v.startsWith("55") && v[4]==="9") ? v.slice(0,4)+v.slice(5) : v;
  return x.startsWith("55") && y.startsWith("55") && sem9(x)===sem9(y);
}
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
    const acoes = {cadastrar, entrar, salvar, evento, admin, gabarito, liberar, recuperarPedir, recuperarConfirmar, excluirAluno};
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
    if(!telIgual(ex.telefone, d.telefone)) return {ok:false, emailExiste:true, erro:"Este e-mail já está cadastrado com outro telefone. Use “Não consigo entrar” para receber um código no seu e-mail."};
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
  const ex = linhas("Alunos").find(a=>a.email===email && telIgual(a.telefone, d.telefone));
  if(!ex) return {ok:false, erro:"Não encontramos cadastro com esse e-mail e telefone. Se não lembrar o telefone usado, toque em “Não consigo entrar” para receber um código no e-mail."};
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


// ---------- recuperação de acesso por e-mail ----------
function autorizarEmail(){ Logger.log("Envios de e-mail restantes hoje: " + MailApp.getRemainingDailyQuota()); }

function recuperarPedir(d){
  const email = String(d.email||"").trim().toLowerCase();
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return {ok:false, erro:"Informe um e-mail válido."};
  const cache = CacheService.getScriptCache();
  if(cache.get("rec_espera_"+email)) return {ok:false, erro:"Acabamos de enviar um código. Aguarde 1 minuto para pedir outro."};
  const nDia = Number(cache.get("rec_dia_"+email)||0);
  if(nDia >= 5) return {ok:false, erro:"Limite de pedidos de código atingido hoje. Tente amanhã ou fale com o responsável: " + EMAIL_CONTATO};
  const a = linhas("Alunos").find(x=>x.email===email);
  // resposta igual com ou sem cadastro, para não revelar quem está cadastrado
  const resposta = {ok:true, msg:"Se este e-mail estiver cadastrado, enviamos um código de 6 números. Confira também a caixa de spam."};
  if(!a) return resposta;
  if(MailApp.getRemainingDailyQuota() < 1) return {ok:false, erro:"O envio de e-mails atingiu o limite de hoje. Tente amanhã ou fale com o responsável: " + EMAIL_CONTATO};
  const codigo = String(Math.floor(100000 + Math.random()*900000));
  cache.put("rec_cod_"+email, JSON.stringify({codigo:codigo, tent:0}), 900);   // vale 15 minutos
  cache.put("rec_espera_"+email, "1", 60);
  cache.put("rec_dia_"+email, String(nDia+1), 21600);
  const nome = String(a.nome||"").split(" ")[0];
  MailApp.sendEmail({
    to: email, name: "Estudo do Apocalipse", replyTo: EMAIL_CONTATO,
    subject: "Seu código de acesso: " + codigo + " — Estudo do Apocalipse",
    body: "Olá, " + nome + "!\n\nSeu código para entrar no estudo \"Apocalipse: Revelações de Esperança\" é: " + codigo +
          "\n\nEle vale por 15 minutos. Se você não pediu este código, ignore esta mensagem.\n\n" + SITE_URL,
    htmlBody: '<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;color:#1f2333">' +
      '<div style="background:#0e1734;color:#f3d488;padding:18px 20px;border-radius:12px 12px 0 0;font-size:18px;letter-spacing:2px"><b>APOCALIPSE</b><br><span style="color:#fff;font-size:13px;letter-spacing:0">Revelações de Esperança</span></div>' +
      '<div style="border:1px solid #e5dcc6;border-top:0;padding:20px;border-radius:0 0 12px 12px">' +
      '<p>Olá, ' + nome + '!</p><p>Use este código para entrar no estudo:</p>' +
      '<p style="font-size:32px;font-weight:bold;letter-spacing:8px;color:#1f3268;text-align:center;margin:18px 0">' + codigo + '</p>' +
      '<p style="font-size:13px;color:#686b7c">O código vale por 15 minutos. Se você não pediu, é só ignorar esta mensagem.</p>' +
      '<p style="text-align:center;margin-top:20px"><a href="' + SITE_URL + '#/recuperar" style="background:#d4a23c;color:#0e1734;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Abrir o estudo</a></p></div></div>'
  });
  return resposta;
}

function recuperarConfirmar(d){
  const email = String(d.email||"").trim().toLowerCase();
  const cache = CacheService.getScriptCache(), chave = "rec_cod_"+email;
  let reg; try{ reg = JSON.parse(cache.get(chave)||"null"); }catch(e){}
  if(!reg) return {ok:false, erro:"Código vencido ou não pedido. Peça um novo código."};
  if(String(d.codigo||"").replace(/\D/g,"") !== reg.codigo){
    reg.tent++;
    if(reg.tent >= 5){ cache.remove(chave); return {ok:false, erro:"Código errado muitas vezes. Peça um novo código."}; }
    cache.put(chave, JSON.stringify(reg), 900);
    return {ok:false, erro:"Código incorreto. Confira os 6 números do e-mail."};
  }
  cache.remove(chave);
  const a = linhas("Alunos").find(x=>x.email===email);
  if(!a) return {ok:false, erro:"Cadastro não encontrado."};
  a.ultimo_acesso = agora(); gravarLinha("Alunos", a, a._linha);
  return {ok:true, aluno:semLinha(a), progresso:progressoDe(a.id)};
}

// ---------- admin: excluir ou anonimizar um aluno (LGPD) ----------
function excluirAluno(d){
  if(!senhaOk(d)) return {ok:false, erro:"Senha incorreta."};
  const id = String(d.id||""); if(!id) return {ok:false, erro:"Aluno não informado."};
  const a = linhas("Alunos").find(x=>x.id===id);
  if(!a) return {ok:false, erro:"Aluno não encontrado (talvez já excluído)."};
  if(d.modo === "anonimizar"){
    // apaga tudo o que identifica a pessoa; ficam só cidade/UF e o progresso, para as estatísticas
    Object.assign(a, {nome:"Anônimo", email:"", telefone:"", igreja:"", turma:"",
                      aceite_lgpd:"ANONIMIZADO", data_aceite:agora()});
    gravarLinha("Alunos", a, a._linha);
    return {ok:true, modo:"anonimizar"};
  }
  // excluir tudo: cadastro, respostas e registros de acesso
  ["Respostas","Acessos"].forEach(nome=>{
    const sh = aba(nome); const v = sh.getDataRange().getValues();
    const col = v[0].indexOf("id_aluno");
    const fica = v.filter((r,i)=>i===0 || r[col]!==id);
    if(fica.length === v.length) return;
    sh.getRange(1,1,v.length,v[0].length).clearContent();
    sh.getRange(1,1,fica.length,v[0].length).setValues(fica);
  });
  aba("Alunos").deleteRow(a._linha);
  return {ok:true, modo:"excluir"};
}
