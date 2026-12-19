// Gera 3d/daniel-8-textos.js com trechos LITERAIS dos comentários da Lição 18 (PT e EN), cortados por frases-marco.
global.window = {}; require("../data/licoes.js"); require("../data/licoes.en.js");
const fs = require("fs");
const com = (C, n) => C.licoes[18].perguntas.find(q=>q.n===n).comentario.join(" ");
function corte(txt, ini, fim){
  const a = ini ? txt.indexOf(ini) : 0; if(a<0) throw new Error("marco não achado: "+ini);
  const b = fim ? txt.indexOf(fim, a+1) : txt.length; if(b<0) throw new Error("marco não achado: "+fim);
  return txt.slice(a, b).trim();
}
const M = {
  pt:{ q4:["Tragicamente"], q7:[["Nesse relato","De acordo com a profecia"],["De acordo com a profecia","Na metade da 70ª semana"],["Na metade da 70ª semana","No ano 34 d.C."],["No ano 34 d.C.","Assim, os 1.810"],["Assim, os 1.810",null]], q8:"Uma vez que o templo" },
  en:{ q4:["Tragically"], q7:[["In this account","According to the prophecy"],["According to the prophecy","In the middle of the 70th week"],["In the middle of the 70th week","In A.D. 34"],["In A.D. 34","Thus, the remaining"],["Thus, the remaining",null]], q8:"Since the temple" }
};
const NOMES = {
  pt:{carneiro:"O carneiro de dois chifres", bode:"O bode", chifre:"O chifre notável", quatro:"Os quatro chifres", pequeno:"O chifre pequeno", d2300:"As 2.300 tardes e manhãs", a457:"457 a.C. – o decreto", a27:"27 d.C. – o Ungido", a31:"31 d.C. – a cruz", a34:"34 d.C. – fim das 70 semanas", a1844:"1844 – o juízo"},
  en:{carneiro:"The ram with two horns", bode:"The goat", chifre:"The notable horn", quatro:"The four horns", pequeno:"The little horn", d2300:"The 2,300 evenings and mornings", a457:"457 B.C. – the decree", a27:"A.D. 27 – the Anointed One", a31:"A.D. 31 – the cross", a34:"A.D. 34 – end of the 70 weeks", a1844:"1844 – the judgment"}
};
const out = {};
for(const [lang, C] of [["pt", window.CURSO], ["en", window.CURSO_EN]]){
  const m = M[lang], q4 = com(C,4), q7 = com(C,7), q8 = com(C,8);
  const k7 = ["a457","a27","a31","a34","a1844"];
  out[lang] = {
    carneiro:[NOMES[lang].carneiro, com(C,2)],
    bode:[NOMES[lang].bode, com(C,3)],
    chifre:[NOMES[lang].chifre, corte(q4, null, m.q4[0])],
    quatro:[NOMES[lang].quatro, corte(q4, m.q4[0], null)],
    pequeno:[NOMES[lang].pequeno, com(C,5)],
    d2300:[NOMES[lang].d2300, com(C,6)],
  };
  m.q7.forEach(([a,b],i)=>{ out[lang][k7[i]] = [NOMES[lang][k7[i]], corte(q7, a, b)]; });
  out[lang].a1844.push(corte(q8, m.q8, null));
}

// Itens tirados LITERALMENTE dos diagramas das páginas 105 e 106 do caderno (mesmas palavras, PT e EN)
const DIAG = {
  pt:{
    s70:["Setenta semanas (Dn 9:24-27)", "“Setenta semanas estão determinadas sobre o teu povo [...]” (Dn 9:24-27). 7 semanas ou 49 anos · 62 semanas ou 434 anos · Uma semana ou 7 anos."],
    a408:["408 a.C. – Restauração de Jerusalém", "408 a.C.: Restauração de Jerusalém. 7 semanas ou 49 anos (de 457 a.C. a 408 a.C.)."],
    d1810:["1.810 anos", "1.810 anos até a purificação do santuário (de 34 d.C. a 1844 d.C.)."],
    a508:["508 d.C. – Conversão de Clóvis", "508 d.C.: Conversão de Clóvis. França católica romana. Daqui partem os 1.290 dias (Dn 12:11) e os 1.335 dias (Dn 12:12)."],
    a538:["538 d.C. – Supremacia política do papa", "538 d.C.: Supremacia política do papa (decreto de Justiniano e expulsão dos ostrogodos, o último dos três chifres arrancados). Daqui partem os 1.260 dias (Dn 7:25; 12:7; Ap 12:6; 12:14; 13:15)."],
    a1798:["1798 d.C. – Prisão do papa", "1798 d.C.: Prisão do papa Pio VI pelo general francês Berthier. Aqui terminam os 1.260 dias (Dn 7:25; 12:7; Ap 12:6; 12:14; 13:15) e os 1.290 dias (Dn 12:11)."],
    d1260:["1.260 dias", "1.260 dias (Dn 7:25; 12:7; Ap 12:6; 12:14; 13:15): de 538 d.C. a 1798 d.C."],
    d1290:["1.290 dias", "1.290 dias (Dn 12:11): de 508 d.C. a 1798 d.C."],
    d1335:["1.335 dias", "1.335 dias (Dn 12:12): de 508 d.C. a 1844 d.C."]
  },
  en:{
    s70:["Seventy weeks (Dan. 9:24-27)", "“Seventy weeks are determined upon thy people [...]” (Dan. 9:24-27). 7 weeks or 49 years · 62 weeks or 434 years · One week or 7 years."],
    a408:["408 B.C. – Restoration of Jerusalem", "408 B.C.: Restoration of Jerusalem. 7 weeks or 49 years (from 457 B.C. to 408 B.C.)."],
    d1810:["1,810 years", "1,810 years until the cleansing of the sanctuary (from A.D. 34 to A.D. 1844)."],
    a508:["A.D. 508 – Conversion of Clovis", "A.D. 508: Conversion of Clovis. Roman Catholic France. From here begin the 1,290 days (Dan. 12:11) and the 1,335 days (Dan. 12:12)."],
    a538:["A.D. 538 – Political supremacy of the pope", "A.D. 538: Political supremacy of the pope (decree of Justinian and expulsion of the Ostrogoths, the last of the three horns plucked up). From here begin the 1,260 days (Dan. 7:25; 12:7; Rev. 12:6; 12:14; 13:15)."],
    a1798:["A.D. 1798 – Imprisonment of the pope", "A.D. 1798: Imprisonment of Pope Pius VI by the French general Berthier. Here end the 1,260 days (Dan. 7:25; 12:7; Rev. 12:6; 12:14; 13:15) and the 1,290 days (Dan. 12:11)."],
    d1260:["1,260 days", "1,260 days (Dan. 7:25; 12:7; Rev. 12:6; 12:14; 13:15): from A.D. 538 to A.D. 1798."],
    d1290:["1,290 days", "1,290 days (Dan. 12:11): from A.D. 508 to A.D. 1798."],
    d1335:["1,335 days", "1,335 days (Dan. 12:12): from A.D. 508 to A.D. 1844."]
  }
};
for(const l in DIAG) Object.assign(out[l], DIAG[l]);
fs.writeFileSync(__dirname + "/../3d/daniel-8-textos.js", "/* Trechos literais dos comentários da Lição 18 (gerado por ferramentas/textos_daniel8.js) */\nwindow.TEXTOS_D8 = " + JSON.stringify(out, null, 1) + ";\n");
for(const l in out) for(const k in out[l]) console.log(l, k, out[l][k].slice(1).join(" || ").slice(0,110));
