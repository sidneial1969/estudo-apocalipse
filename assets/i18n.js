/*
 * Idioma do site (português / English).
 * O conteúdo do estudo em inglês vem de data/licoes.en.js e data/biblia.en.js.
 * Os textos das telas são traduzidos aqui: cada trecho em português tem seu equivalente em inglês.
 */
(function(){
  let lang = "pt";
  try{ lang = localStorage.getItem("apoc_lang") || (/^en\b/i.test(new URLSearchParams(location.search).get("lang")||"") ? "en" : "pt"); }catch(e){}
  if(/[?&]lang=en\b/.test(location.search)) lang = "en";
  if(/[?&]lang=pt\b/.test(location.search)) lang = "pt";
  if(lang!=="en") lang = "pt";
  try{ localStorage.setItem("apoc_lang", lang); }catch(e){}
  window.LANG = lang;
  document.documentElement.lang = lang==="en" ? "en" : "pt-BR";

  const D = {
    // ----- capa / geral -----
    "Apocalipse · Revelações de Esperança":"Revelation · Revelations of Hope",
    "Revelações de Esperança":"Revelations of Hope",
    "Apocalipse":"Revelation",
    "Estudo bíblico online · 21 lições":"Online Bible study · 21 lessons",
    "Descubra, no último livro da Bíblia, a esperança de que você precisa para viver. Estude no seu ritmo, ouça as lições e baixe suas respostas em PDF.":"Discover, in the last book of the Bible, the hope you need to live. Study at your own pace, listen to the lessons, and download your answers as a PDF.",
    "Começar agora":"Start now","Começar o estudo":"Start the study","Já tenho cadastro":"I already have an account",
    "Como funciona":"How it works","Leia":"Read","Cada lição com as passagens bíblicas a um toque.":"Each lesson with the Bible passages one tap away.",
    "Ouça":"Listen","A lição inteira ou cada parte em áudio, com pausa e velocidade.":"The whole lesson or each part in audio, with pause and speed.",
    "Responda":"Answer","Suas respostas ficam salvas automaticamente.":"Your answers are saved automatically.",
    "Baixe":"Download","A lição preenchida em PDF quando quiser.":"Your completed lesson as a PDF whenever you want.",
    "Letra maior":"Larger text","Aumente ou diminua o tamanho da letra no botão do topo.":"Make the text larger or smaller with the button at the top.",
    "Tema escuro":"Dark theme","Mais conforto para ler à noite.":"More comfortable reading at night.",
    "Usar tema escuro":"Use dark theme","Usar tema claro":"Use light theme","Mudar tema":"Change theme",
    "Fechar":"Close","Sair":"Sign out","Entrar":"Sign in","PDF":"PDF","📄 PDF":"📄 PDF",
    "Modo demonstração: os dados ficam salvos apenas neste navegador até a planilha ser conectada.":"Demo mode: data is saved only in this browser until the spreadsheet is connected.",
    "Diagramas dos Recursos adicionais: © Casa Publicadora Brasileira.":"Additional Resources diagrams: © Casa Publicadora Brasileira (Brazilian Publishing House).",
    "Textos bíblicos da janela de consulta: Bíblia Livre (Creative Commons BY 3.0 BR).":"Bible texts in the reading window: King James Version (public domain).",
    "Os editores":"The editors",
    // ----- tamanho da letra -----
    "Tamanho da letra":"Text size","Aumentar letra":"Larger text","Diminuir letra":"Smaller text","Voltar ao normal":"Back to normal","Voz da leitura":"Reading voice","🔊 Testar voz":"🔊 Test voice",
    // ----- instalar -----
    "Instale o estudo no seu celular":"Install the study on your phone",
    "Abre como um aplicativo, com ícone na tela inicial e funciona até sem internet.":"It opens like an app, with an icon on your home screen, and works even offline.",
    "Instalar no":"Install on","Instalar no iPhone / iPad":"Install on iPhone / iPad","Instalar no Android":"Install on Android","Instalar no iPhone":"Install on iPhone",
    "Abra este site no":"Open this site in","Toque nos":"Tap the","três pontinhos ⋮":"three dots ⋮",", no canto de cima.":", at the top corner.",
    "Escolha":"Choose","“Instalar app”":"“Install app”","ou":"or","“Adicionar à tela inicial”":"“Add to Home screen”",
    "Confirme em":"Confirm with","“Instalar”":"“Install”",". Pronto: o ícone":". Done: the icon","aparece na tela do celular.":"appears on your phone’s screen.",
    "No Samsung Internet: menu ☰ → “Adicionar página a” → “Tela inicial”.":"In Samsung Internet: menu ☰ → “Add page to” → “Home screen”.",
    "Você está num iPhone/iPad: use o botão “iPhone / iPad”.":"You are on an iPhone/iPad: use the “iPhone” button.",
    "Faça isto no próprio iPhone ou iPad, abrindo este site lá.":"Do this on the iPhone or iPad itself, opening this site there.",
    "Toque no botão":"Tap the button","Compartilhar":"Share","(na barra de baixo ou de cima).":"(in the bottom or top bar).",
    "Role a lista e toque em":"Scroll the list and tap","“Adicionar à Tela de Início”":"“Add to Home Screen”","Toque em":"Tap","“Adicionar”":"“Add”",
    "ícone compartilhar":"share icon",
    // ----- dicas -----
    "Como usar o estudo — passo a passo":"How to use the study — step by step",
    "❓ Como usar o estudo (áudio, letra maior, tema…)":"❓ How to use the study (audio, larger text, theme…)",
    "🎧 Ouvir:":"🎧 Listen:","no topo de cada lição,":"at the top of each lesson,","“▶ Ouvir lição inteira”":"“▶ Listen to the whole lesson”",
    "lê tudo em sequência. Em cada parte há um botão próprio:":"reads everything in sequence. Each part has its own button:",
    "(pergunta e alternativas) e":"(question and alternatives) and",
    "⏸ Pausar:":"⏸ Pause:","enquanto o áudio toca, aparece o botão dourado":"while the audio is playing, the golden button appears",
    ". Toque para parar e ler a Bíblia ou responder com calma; depois toque em":". Tap it to stop and read the Bible or answer calmly; then tap",
    "e o áudio segue de onde parou.":"and the audio continues where it stopped.","encerra a leitura.":"ends the reading.",
    "⏩ Velocidade:":"⏩ Speed:","ao lado de cada botão de ouvir há a caixa de velocidade (0,75× a 1,5×). Escolha mais devagar ou mais rápido; a escolha fica guardada.":"next to each listen button there is a speed box (0.75× to 1.5×). Choose slower or faster; your choice is saved.",
    "Salvo neste aparelho":"Saved on this device","✓ Respostas salvas":"✓ Answers saved","✅ Respostas sugeridas liberadas":"✅ Suggested answers released","Ocultar respostas sugeridas":"Hide suggested answers","Ver respostas sugeridas":"See suggested answers","💡 Resposta sugerida:":"💡 Suggested answer:","✓ Correta!":"✓ Correct!","✗ Resposta correta:":"✗ Correct answer:","← Voltar":"← Back","‹ Anterior":"‹ Previous","Diminuir":"Zoom out","Ampliar":"Zoom in","Página anterior":"Previous page","Próxima página":"Next page","✓ Confere com a resposta sugerida:":"✓ Matches the suggested answer:","💡 Compare com a resposta sugerida:":"💡 Compare with the suggested answer:","Palavras diferentes podem vir de outra versão da Bíblia. Toque na referência e use “Comparar com outras versões”.":"Different words may come from another Bible version. Tap the reference and use “Compare with other versions”.","Ver o santuário em 3D":"See the sanctuary in 3D","Ver os móveis do santuário em 3D":"See the sanctuary furniture in 3D","🧊 Santuário em 3D":"🧊 Sanctuary in 3D","Modelo interativo: gire, aproxime e toque nos móveis":"Interactive model: turn, zoom, and tap the furniture","Santuário em 3D":"Sanctuary in 3D","Nova Jerusalém em 3D":"New Jerusalem in 3D","A cidade santa: portas de pérola, rio e árvore da vida":"The holy city: gates of pearl, river, and tree of life","Ver a Nova Jerusalém em 3D":"See the New Jerusalem in 3D","Ver a árvore da vida em 3D":"See the tree of life in 3D","Lição":"Lesson","Daniel 8 e os 2.300 anos em 3D":"Daniel 8 and the 2,300 years in 3D","O carneiro, o bode, os chifres e a linha do tempo profética":"The ram, the goat, the horns, and the prophetic timeline","Ver o carneiro e o bode em 3D":"See the ram and the goat in 3D","Ver os 2.300 anos em 3D":"See the 2,300 years in 3D","Ver as 70 semanas em 3D":"See the 70 weeks in 3D","A lei de Deus e o selo em 3D":"God’s law and the seal in 3D","As tábuas, o quarto mandamento, o selo e os quatro ventos":"The tablets, the fourth commandment, the seal, and the four winds","Ver os quatro ventos em 3D":"See the four winds in 3D","Ver o selo de Deus em 3D":"See the seal of God in 3D","Ver as tábuas da lei em 3D":"See the tablets of the law in 3D","As sete igrejas em 3D":"The seven churches in 3D","Mapa em relevo com Patmos e a estrada das sete cidades":"Relief map with Patmos and the road of the seven cities","Ver o mapa das sete igrejas em 3D":"See the map of the seven churches in 3D","Ver Esmirna no mapa 3D":"See Smyrna on the 3D map","Ver Tiatira no mapa 3D":"See Thyatira on the 3D map","Ver Laodiceia no mapa 3D":"See Laodicea on the 3D map","Os sete selos em 3D":"The seven seals in 3D","O livro selado e as visões de cada selo, um por um":"The sealed book and the vision of each seal, one by one","Ver o livro dos sete selos em 3D":"See the book of the seven seals in 3D","Ver o 1º selo em 3D":"See the 1st seal in 3D","Ver o 2º selo em 3D":"See the 2nd seal in 3D","Ver o 3º selo em 3D":"See the 3rd seal in 3D","Ver o 4º selo em 3D":"See the 4th seal in 3D","Ver o 5º selo em 3D":"See the 5th seal in 3D","Ver o 6º selo em 3D":"See the 6th seal in 3D","Ver o 7º selo em 3D":"See the 7th seal in 3D","Escolher a letra para:":"Choose the letter for:","Deixar em branco":"Leave blank","🔠 Tamanho da letra:":"🔠 Text size:","🗣 Voz da leitura:":"🗣 Reading voice:","no mesmo botão, escolha a voz do aparelho que lê o texto e toque em “Testar voz”. No iPhone, vozes melhores (Premium/Aprimorada) podem ser baixadas em Ajustes › Acessibilidade › Conteúdo Falado › Vozes.":" in the same button, choose the device voice that reads the text and tap “Test voice”. On iPhone, better voices (Premium/Enhanced) can be downloaded in Settings › Accessibility › Spoken Content › Voices.","toque no botão":"tap the button","no topo da tela e use":"at the top of the screen and use",
    ". Vale para todas as telas e fica guardado no seu aparelho. “Voltar ao normal” desfaz.":". It applies to all screens and is saved on your device. “Back to normal” undoes it.",
    "🌙 Tema escuro:":"🌙 Dark theme:","toque na lua no topo para ler com fundo escuro; toque no sol para voltar ao claro.":"tap the moon at the top to read with a dark background; tap the sun to go back to light.",
    "📖 Bíblia:":"📖 Bible:","toque em uma referência (ex.:":"tap a reference (e.g.,",
    ") para ler o texto numa janela, sem sair do estudo. Lá também dá para comparar com outras versões.":") to read the text in a window without leaving the study. There you can also compare other versions.",
    "✍️ Responder:":"✍️ Answer:","as respostas são salvas sozinhas. Depois de responder, aparece o comentário da pergunta.":"answers are saved automatically. After you answer, the question’s commentary appears.",
    "📄 PDF:":"📄 PDF:","o botão":"the button","baixa a lição com as suas respostas.":"downloads the lesson with your answers.",
    "📲 Instalar:":"📲 Install:","use os botões":"use the buttons","para ter o estudo como aplicativo, com ícone na tela inicial.":"to have the study as an app, with an icon on your home screen.",
    "🔑 Voltar a entrar:":"🔑 Signing in again:","em outro aparelho, use “Já tenho cadastro” com e-mail e telefone. Se não lembrar o telefone, toque em “Não consigo entrar” e receba um código no e-mail.":"on another device, use “I already have an account” with your e-mail and phone. If you don’t remember the phone, tap “I can’t sign in” and receive a code by e-mail.",
    // ----- cadastro / entrar -----
    "Faça seu cadastro":"Create your account","Leva menos de 1 minuto. Assim suas respostas ficam guardadas e você pode continuar de qualquer aparelho.":"It takes less than a minute. This way your answers are saved and you can continue on any device.",
    "Nome completo":"Full name","E-mail":"E-mail","Telefone / WhatsApp":"Phone / WhatsApp","País do telefone":"Phone country","Código do país":"Country code",
    "Brasil: DDD + número. De outro país? Escolha o país ou digite o número começando com + e o código.":"Choose your country, or type the number starting with + and the country code.",
    "número com código de área":"number with area code",
    "País onde mora":"Country where you live","Nome do país":"Country name","Cidade":"City","UF":"State","Igreja ou instrutor":"Church or instructor","(opcional)":"(optional)",
    "Li e aceito o":"I have read and accept the","Termo de Consentimento (LGPD)":"Consent Form (Privacy / LGPD)","para o tratamento dos meus dados pessoais.":"for the processing of my personal data.",
    "Começar a Lição 1 →":"Start Lesson 1 →","Ainda não tenho cadastro":"I don’t have an account yet",
    "Use o mesmo e-mail e telefone do cadastro para recuperar suas respostas.":"Use the same e-mail and phone you registered with to recover your answers.",
    "🔑 Não consigo entrar / não lembro o telefone":"🔑 I can’t sign in / I don’t remember the phone",
    "Receber código no e-mail":"Get a code by e-mail","Bem-vindo de volta!":"Welcome back!",
    "Telefone do Brasil: informe o DDD + número (10 ou 11 dígitos).":"Brazilian phone: enter the area code + number (10 or 11 digits).",
    "DDD inválido. Confira os dois primeiros números.":"Invalid area code. Check the first two digits.",
    "Celular com 11 dígitos deve ter o 9 depois do DDD.":"An 11-digit cell phone must have a 9 after the area code.",
    "O código +55 é do Brasil: escolha Brasil na lista.":"The code +55 is Brazil: choose Brazil in the list.",
    "Confira o número: está curto ou longo demais.":"Check the number: it is too short or too long.",
    "Informe o código do país (ex.: 351 para Portugal).":"Enter the country code (e.g., 1 for the United States).",
    "Não encontramos cadastro com esse e-mail e telefone. Se não lembrar o telefone usado, toque em “Não consigo entrar” para receber um código no e-mail.":"We couldn’t find an account with that e-mail and phone. If you don’t remember the phone you used, tap “I can’t sign in” to receive a code by e-mail.",
    "Não encontramos cadastro com esse e-mail e telefone.":"We couldn’t find an account with that e-mail and phone.",
    "Este e-mail já está cadastrado com outro telefone. Use “Não consigo entrar” para receber um código no seu e-mail.":"This e-mail is already registered with another phone. Use “I can’t sign in” to receive a code by e-mail.",
    "Este e-mail já está cadastrado. Use “Já tenho cadastro” para entrar.":"This e-mail is already registered. Use “I already have an account” to sign in.",
    "Preencha nome, e-mail, telefone e cidade.":"Fill in name, e-mail, phone, and city.",
    "É necessário aceitar o termo de consentimento.":"You must accept the consent form.",
    "Não foi possível cadastrar.":"Registration was not possible.",
    "Sem conexão. Tente novamente.":"No connection. Please try again.",
    // ----- recuperar -----
    "Não consigo entrar":"I can’t sign in","Vamos mandar um":"We will send a","código de 6 números":"6-digit code",
    "para o e-mail do seu cadastro. Com ele você entra sem precisar do telefone.":"to the e-mail you registered with. With it you can sign in without the phone.",
    "E-mail do cadastro":"Registered e-mail","Enviar código para o e-mail":"Send code by e-mail","Enviar outro código":"Send another code","Enviando…":"Sending…",
    "Código recebido":"Code received","Não chegou? Enviar de novo":"Didn’t get it? Send again","Conferindo…":"Checking…",
    "Não tem mais acesso a esse e-mail? Escreva para":"No longer have access to that e-mail? Write to","← Voltar para Entrar":"← Back to Sign in",
    "Se este e-mail estiver cadastrado, enviamos um código de 6 números. Confira também a caixa de spam.":"If this e-mail is registered, we have sent a 6-digit code. Please also check your spam folder.",
    "Código vencido ou não pedido. Peça um novo código.":"Code expired or not requested. Ask for a new code.",
    "Código incorreto. Confira os 6 números do e-mail.":"Incorrect code. Check the 6 digits in the e-mail.",
    "Código errado muitas vezes. Peça um novo código.":"Wrong code too many times. Ask for a new code.",
    "Acabamos de enviar um código. Aguarde 1 minuto para pedir outro.":"We just sent a code. Wait 1 minute to ask for another.",
    "Informe um e-mail válido.":"Enter a valid e-mail.","Cadastro não encontrado.":"Account not found.",
    "A recuperação por e-mail ainda está sendo ativada. Tente mais tarde ou fale com o responsável.":"E-mail recovery is still being activated. Try again later or contact the person responsible.",
    // ----- termo -----
    "Termo de Consentimento para Tratamento de Dados Pessoais":"Consent Form for the Processing of Personal Data",
    "1. Quem guarda os seus dados":"1. Who keeps your data","2. Quais dados coletamos":"2. What data we collect","3. Para que usamos":"3. What we use it for",
    "4. Base legal":"4. Legal basis","5. Compartilhamento":"5. Sharing","6. Por quanto tempo":"6. For how long","7. Seus direitos":"7. Your rights","8. Declaração":"8. Declaration",
    "Nome, e-mail, telefone/WhatsApp (com o país), cidade, estado ou país, igreja ou instrutor (opcional), as respostas que você registrar nas lições, seu progresso no curso e registros de acesso (data, lição acessada e tipo de aparelho).":"Name, e-mail, phone/WhatsApp (with country), city, state or country, church or instructor (optional), the answers you record in the lessons, your progress in the course, and access records (date, lesson accessed, and type of device).",
    "(a) permitir que você faça o curso e recupere suas respostas em qualquer aparelho; (b) acompanhar seu progresso e oferecer apoio de um instrutor, se você desejar; (c) enviar avisos sobre o curso e convites para atividades relacionadas; (d) gerar relatórios estatísticos internos sobre o uso do curso.":"(a) to allow you to take the course and recover your answers on any device; (b) to follow your progress and offer an instructor’s support, if you wish; (c) to send notices about the course and invitations to related activities; (d) to generate internal statistical reports on the use of the course.",
    "Seu consentimento (art. 7º, I, da LGPD), que você pode retirar a qualquer momento. Por se tratar de um estudo de conteúdo religioso, suas respostas também são tratadas com base no seu consentimento específico e destacado (art. 11, I).":"Your consent (art. 7, I, of Brazil’s General Data Protection Law – LGPD), which you may withdraw at any time. Because this is a study with religious content, your answers are also processed based on your specific and highlighted consent (art. 11, I).",
    "Seus dados não são vendidos nem cedidos a terceiros. Podem ser acessados apenas pela equipe responsável pelo curso e pelo instrutor da sua igreja/turma. Os dados ficam armazenados em serviços do Google (Google Planilhas), que adotam medidas de segurança próprias.":"Your data is not sold or given to third parties. It can be accessed only by the team responsible for the course and by the instructor of your church/class. The data is stored in Google services (Google Sheets), which apply their own security measures.",
    "Enquanto você participar do curso ou até que solicite a exclusão.":"While you take part in the course or until you request deletion.",
    "Ao marcar a caixa de aceite, declaro que li e concordo com este termo e autorizo este site a guardar e utilizar meus dados pessoais para as finalidades descritas acima.":"By checking the acceptance box, I declare that I have read and agree with this form and authorize this site to keep and use my personal data for the purposes described above.",
    "Os dados são guardados pelo responsável por este site de estudo bíblico, que pode ser contatado pelo e-mail":"The data is kept by the person responsible for this Bible study site, who can be contacted by e-mail at",
    "Você pode, a qualquer momento, pedir acesso, correção, exclusão dos seus dados ou revogar este consentimento pelo e-mail":"You may, at any time, request access to, correction of, or deletion of your data, or revoke this consent, by e-mail at",
    "(no assunto, escreva:":"(in the subject line, write:",
    // ----- painel -----
    "📄 Baixar todas as minhas lições (PDF)":"📄 Download all my lessons (PDF)","Você ainda não respondeu nenhuma lição.":"You haven’t answered any lesson yet.",
    "Apresentação":"Introduction","Diagramas e recursos adicionais":"Diagrams and additional resources","Diagramas, tabelas e quadros do caderno":"Diagrams, tables, and charts from the booklet",
    "Concluída ✓":"Completed ✓","Em andamento":"In progress","Não iniciada":"Not started","Continuar":"Continue","Começar":"Start","Revisar":"Review",
    "Seu cadastro foi removido deste estudo. Para participar de novo, faça um novo cadastro.":"Your account has been removed from this study. To take part again, create a new account.",
    "App instalado! Procure o ícone “Apocalipse” na tela do celular.":"App installed! Look for the “Apocalipse” icon on your phone’s screen.",
    // ----- lição -----
    "← Lições":"← Lessons","▶ Ouvir lição inteira":"▶ Listen to the whole lesson","▶ Ouvir":"▶ Listen","Velocidade":"Speed","Velocidade da leitura":"Reading speed",
    "🔊 Ouvir introdução":"🔊 Listen to introduction","🔊 Ouvir pergunta":"🔊 Listen to question","🔊 Ouvir comentário":"🔊 Listen to commentary","🔊 Ouvir compromisso":"🔊 Listen to commitment","🔊 Ouvir":"🔊 Listen",
    "⏸ Pausar":"⏸ Pause","▶ Continuar":"▶ Continue","⏹ Parar":"⏹ Stop",
    "💬 Ver comentário":"💬 See commentary","Escreva sua resposta…":"Write your answer…","Pode marcar mais de uma alternativa.":"You may mark more than one alternative.",
    "Relacione as colunas.":"Match the columns.","Meu compromisso:":"My commitment:","Assumo este compromisso.":"I make this commitment.",
    "Assinatura:":"Signature:","Data:":"Date:","Digite seu nome":"Type your name","Salvando…":"Saving…","Salvo":"Saved","Salvo ✓":"Saved ✓",
    "Concluir lição":"Complete lesson","Concluir":"Complete","Continuar respondendo":"Keep answering","✓ Lição concluída":"✓ Lesson completed",
    "Deseja concluir a lição mesmo assim? Você pode voltar e completar depois.":"Do you want to complete the lesson anyway? You can come back and finish later.",
    "Parabéns por mais um passo no estudo do Apocalipse.":"Congratulations on one more step in the study of Revelation.",
    "Próxima lição →":"Next lesson →","Próxima lição":"Next lesson","Próxima ›":"Next ›","📄 Baixar lição em PDF":"📄 Download lesson as PDF","📄 Baixar em PDF":"📄 Download as PDF",
    "Diagramas do caderno que ajudam a aprofundar esta lição:":"Diagrams from the booklet that help you go deeper into this lesson:",
    "📚 Ver todos os diagramas e recursos adicionais →":"📚 See all diagrams and additional resources →","❖ Diagramas e recursos adicionais":"❖ Diagrams and additional resources",
    "Diagramas e quadros que acompanham o caderno de estudos. Toque em uma página para ampliar.":"Diagrams and charts that accompany the study booklet. Tap a page to enlarge it.",
    "↓ veja no final da lição":"↓ see at the end of the lesson","Ir para os diagramas no final da lição":"Go to the diagrams at the end of the lesson",
    "⏳ As respostas sugeridas desta lição ainda não foram liberadas. Volte mais tarde para conferir.":"⏳ The suggested answers for this lesson have not been released yet. Come back later to check.",
    "✅ As respostas sugeridas desta lição já estão disponíveis.":"✅ The suggested answers for this lesson are now available.",
    "Conclua a lição":"Complete the lesson","para conferir suas respostas.":"to check your answers.",
    "Resposta sugerida:":"Suggested answer:","Resposta sugerida":"Suggested answer","Correta":"Correct","Incorreta":"Incorrect","Verdadeiro":"True","Falso":"False",
    "Seu navegador não tem leitura em voz alta.":"Your browser does not support reading aloud.","Este aparelho não tem leitura em voz alta.":"This device does not support reading aloud.",
    "Não está ouvindo? No iPhone, desligue o modo silencioso (chave na lateral) e aumente o volume. A leitura dos versículos usa a voz do aparelho.":"Can’t hear it? On iPhone, turn off silent mode (side switch) and turn up the volume. Bible verses are read by the device’s voice.",
    "Gerando PDF…":"Generating PDF…","Não foi possível gerar o PDF agora. Tente novamente.":"The PDF could not be generated right now. Please try again.",
    // ----- bíblia -----
    "← Voltar ao estudo":"← Back to the study","Tradução: Bíblia Livre (licença Creative Commons BY 3.0 BR).":"Translation: King James Version (public domain).",
    "📖 Comparar com outras versões (ARA, NVI…) ↗":"📖 Compare with other versions (NKJV, NIV…) ↗","Abre a Bíblia Online em":"Opens Bible Gateway in","outra aba":"another tab",
    ". Para voltar ao estudo, é só fechar essa aba.":". To return to the study, just close that tab.","Texto não disponível para esta referência.":"Text not available for this reference.",
    // ----- nova versão -----
    "✨ Nova versão disponível":"✨ New version available","Atualizar":"Update","Atualizando…":"Updating…","Agora não":"Not now",
    // ----- países -----
    "Brasil":"Brazil","Estados Unidos":"United States","Canadá":"Canada","Bolívia":"Bolivia","Colômbia":"Colombia","Equador":"Ecuador","Guiana":"Guyana","Guiana Francesa":"French Guiana",
    "México":"Mexico","Paraguai":"Paraguay","Uruguai":"Uruguay","Cabo Verde":"Cape Verde","Moçambique":"Mozambique","São Tomé e Príncipe":"São Tomé and Príncipe",
    "Alemanha":"Germany","Bélgica":"Belgium","Espanha":"Spain","França":"France","Holanda (Países Baixos)":"Netherlands","Irlanda":"Ireland","Itália":"Italy",
    "Reino Unido":"United Kingdom","Suíça":"Switzerland","Austrália":"Australia","Emirados Árabes":"United Arab Emirates","Japão":"Japan","África do Sul":"South Africa","Outro país":"Other country"
  };
  const RULES = [
    [/^Olá, (.+)!$/, "Hello, $1!"],
    [/^Lição (\d+)$/, "Lesson $1"],[/^Lição (\d+) · (.+)$/, "Lesson $1 · $2"],[/^🎉 Lição (\d+) concluída!$/, "🎉 Lesson $1 completed!"],
    [/^Lições (\d+)$/, "Lessons $1"],
    [/^(\d+) de (\d+) lições concluídas$/, "$1 of $2 lessons completed"],[/^(\d+) de (\d+) lições$/, "$1 of $2 lessons"],[/^(\d+) de (\d+)$/, "$1 of $2"],
    [/^(\d+) lições concluídas$/, "$1 lessons completed"],[/^(\d+) lição concluída$/, "1 lesson completed"],
    [/^Faltam (\d+) perguntas$/, "$1 questions left"],[/^Falta (\d+) pergunta$/, "1 question left"],
    [/^Resposta da pergunta (\d+)$/, "Answer to question $1"],[/^Lacuna (\d+)$/, "Blank $1"],[/^Letra para: (.+)$/, "Letter for: $1"],
    [/^(\d+) páginas$/, "$1 pages"],[/^p\. (\d+)$/, "p. $1"],[/^· (.+)$/, "· $1"],
    [/^Pergunta (\d+)$/, "Question $1"],
    [/^Resultado: (\d+) de (\d+) questões objetivas corretas \((\d+)%\)\.?$/, "Result: $1 of $2 objective questions correct ($3%)."],
    [/^(\d+) de (\d+) objetivas corretas$/, "$1 of $2 objective answers correct"],
    [/^Você acertou (\d+) de (\d+)(.*)$/, "You got $1 of $2 right$3"],
    [/^Bem-vindo de volta! Seu telefone cadastrado é (.+)\.$/, "Welcome back! Your registered phone is $1."],
    [/^Desenvolvimento: (.+) · Versão (.+) · (.+)$/, (m,a,b,c)=>`Developed by ${a} · Version ${b} · ${mesEN(c)}`],
    [/^Lei nº 13\.709\/2018 — Lei Geral de Proteção de Dados \(LGPD\) · versão (.+)$/, "Brazil’s Law No. 13,709/2018 — General Data Protection Law (LGPD) · version $1"],
    [/^(Conteúdo extraído|Estudo baseado no) estudo bíblico .*$/, ()=>(window.CURSO&&CURSO.credito)||""],
    [/^Telefone de (.+): o número deve ter (.+) dígitos \(sem o código \+(\d+)\)\.$/, (m,p,d,c)=>`${T(p)} phone: the number must have ${d.replace(" a "," to ")} digits (without the code +${c}).`],
    [/^([\u{1F1E6}-\u{1F1FF}]{2}|🌐) (.+?)( \(\+\d+\))?$/u, (m,f,n,c)=>`${f} ${D[n]||n}${c||""}`]
  ];
  const MESES = {janeiro:"January",fevereiro:"February","março":"March",abril:"April",maio:"May",junho:"June",julho:"July",agosto:"August",setembro:"September",outubro:"October",novembro:"November",dezembro:"December"};
  function mesEN(s){ return String(s).replace(/(\w+) de (\d{4})/, (m,mes,a)=>`${MESES[mes.toLowerCase()]||mes} ${a}`); }

  function T(s){
    if(lang!=="en" || s==null) return s;
    const str = String(s), t = str.trim();
    if(!t) return str;
    let out = null;
    if(Object.prototype.hasOwnProperty.call(D, t)) out = D[t];
    else for(const [re, rep] of RULES){ if(re.test(t)){ out = t.replace(re, rep); break; } }
    if(out===null) return str;
    const ini = str.match(/^\s*/)[0], fim = str.match(/\s*$/)[0];
    return ini + out + fim;
  }
  window.T = T;
  window.I18N = {lang, T, D};

  if(lang!=="en") return;
  // tradução automática das telas: textos e atributos que aparecem na página
  const ATTRS = ["placeholder","title","aria-label"];
  const PULAR = "script,style,textarea,.versiculo,.intro,.enun,.resp,.coment,.compromisso,.opcao-txt";
  function traduzirNo(n){
    if(n.nodeType===3){
      const p = n.parentElement; if(!p || p.closest("script,style,textarea")) return;
      const v = n.nodeValue; if(!/[A-Za-zÀ-ÿ]/.test(v)) return;
      const t = T(v); if(t!==v) n.nodeValue = t;
      return;
    }
    if(n.nodeType!==1) return;
    ATTRS.forEach(a=>{ const v = n.getAttribute && n.getAttribute(a); if(v){ const t = T(v); if(t!==v) n.setAttribute(a, t); } });
    if(n.tagName==="SCRIPT" || n.tagName==="STYLE" || n.tagName==="TEXTAREA") return;
    const w = document.createTreeWalker(n, NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
    let x; while((x = w.nextNode())){
      if(x.nodeType===3) traduzirNo(x);
      else ATTRS.forEach(a=>{ const v = x.getAttribute(a); if(v){ const t = T(v); if(t!==v) x.setAttribute(a, t); } });
    }
  }
  const obs = new MutationObserver(ms=>{
    for(const m of ms){
      if(m.type==="characterData") traduzirNo(m.target);
      else if(m.type==="attributes") traduzirNo(m.target);
      else m.addedNodes.forEach(traduzirNo);
    }
  });
  function iniciar(){
    traduzirNo(document.body);
    obs.observe(document.body, {childList:true, subtree:true, characterData:true, attributes:true, attributeFilter:ATTRS});
    document.title = T(document.title);
  }
  if(document.body) iniciar(); else document.addEventListener("DOMContentLoaded", iniciar);
})();
