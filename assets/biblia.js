/*
 * Referências bíblicas: abre o texto numa janela dentro do site.
 * Texto exibido: Almeida (domínio público) via bible-api.com.
 * Link adicional para ler na ARA (Bíblia Online).
 */
(function(){
  // nome em português -> [nome para bible-api.com, sigla da bibliaonline.com.br]
  const LIVROS = {
    "gênesis":["genesis","gn"],"êxodo":["exodus","ex"],"levítico":["leviticus","lv"],"números":["numbers","nm"],
    "deuteronômio":["deuteronomy","dt"],"josué":["joshua","js"],"juízes":["judges","jz"],"rute":["ruth","rt"],
    "1 samuel":["1 samuel","1sm"],"2 samuel":["2 samuel","2sm"],"1 reis":["1 kings","1rs"],"2 reis":["2 kings","2rs"],
    "1 crônicas":["1 chronicles","1cr"],"2 crônicas":["2 chronicles","2cr"],"esdras":["ezra","ed"],"neemias":["nehemiah","ne"],
    "ester":["esther","et"],"jó":["job","jó"],"salmos":["psalms","sl"],"salmo":["psalms","sl"],"provérbios":["proverbs","pv"],
    "eclesiastes":["ecclesiastes","ec"],"cantares":["song of solomon","ct"],"isaías":["isaiah","is"],"jeremias":["jeremiah","jr"],
    "lamentações":["lamentations","lm"],"ezequiel":["ezekiel","ez"],"daniel":["daniel","dn"],"oseias":["hosea","os"],
    "joel":["joel","jl"],"amós":["amos","am"],"obadias":["obadiah","ob"],"jonas":["jonah","jn"],"miqueias":["micah","mq"],
    "naum":["nahum","na"],"habacuque":["habakkuk","hc"],"sofonias":["zephaniah","sf"],"ageu":["haggai","ag"],
    "zacarias":["zechariah","zc"],"malaquias":["malachi","ml"],
    "mateus":["matthew","mt"],"marcos":["mark","mc"],"lucas":["luke","lc"],"joão":["john","jo"],"atos":["acts","at"],
    "romanos":["romans","rm"],"1 coríntios":["1 corinthians","1co"],"2 coríntios":["2 corinthians","2co"],
    "gálatas":["galatians","gl"],"efésios":["ephesians","ef"],"filipenses":["philippians","fp"],"colossenses":["colossians","cl"],
    "1 tessalonicenses":["1 thessalonians","1ts"],"2 tessalonicenses":["2 thessalonians","2ts"],"1 timóteo":["1 timothy","1tm"],
    "2 timóteo":["2 timothy","2tm"],"tito":["titus","tt"],"filemom":["philemon","fm"],"hebreus":["hebrews","hb"],
    "tiago":["james","tg"],"1 pedro":["1 peter","1pe"],"2 pedro":["2 peter","2pe"],"1 joão":["1 john","1jo"],
    "2 joão":["2 john","2jo"],"3 joão":["3 john","3jo"],"judas":["jude","jd"],"apocalipse":["revelation","ap"]
  };

  // "Apocalipse 12:10, 11" -> {livro, cap, versos:[10,11], ...}
  function analisar(ref){
    const m = ref.trim().match(/^(.+?)\s+(\d+)(?::([\d,\s\-–]+))?$/);
    if(!m) return null;
    const nome = m[1].toLowerCase();
    const info = LIVROS[nome];
    if(!info) return null;
    const cap = m[2];
    let versos = [];
    if(m[3]){
      m[3].split(",").forEach(p=>{
        p = p.trim(); if(!p) return;
        const r = p.split(/[-–]/).map(Number);
        if(r.length===2){ for(let v=r[0]; v<=r[1]; v++) versos.push(v); } else versos.push(r[0]);
      });
    }
    const ini = versos[0], fim = versos[versos.length-1];
    const trecho = versos.length ? (ini===fim ? `${cap}:${ini}` : `${cap}:${ini}-${fim}`) : cap;
    return {
      ref, cap, versos,
      api: `https://bible-api.com/${encodeURIComponent(info[0]+" "+trecho)}?translation=almeida`,
      ara: `https://www.bibliaonline.com.br/ara/${info[1]}/${cap}` + (ini ? `/${ini}` + (fim!==ini?`-${fim}`:"") : "")
    };
  }

  // Lê a referência em voz alta de forma natural: "Apocalipse 1:3" -> "Apocalipse, capítulo 1, versículo 3"
  function falada(ref){
    return ref.replace(/(\d+):([\d,\s\-–]+)/g, (_,c,v)=>{
      const vs = v.trim().replace(/\s*,\s*/g," e ").replace(/[-–]/g," a ");
      return `capítulo ${c}, ${/ e | a /.test(vs)?"versículos":"versículo"} ${vs}`;
    });
  }

  const cache = {};
  async function buscar(ref){
    const a = analisar(ref);
    if(!a) throw new Error("ref");
    if(cache[a.api]) return {a, dados:cache[a.api]};
    const ctrl = new AbortController();
    const t = setTimeout(()=>ctrl.abort(), 8000);
    try{
      const r = await fetch(a.api, {signal:ctrl.signal});
      if(!r.ok) throw new Error("http");
      const j = await r.json();
      cache[a.api] = j;
      return {a, dados:j};
    } finally { clearTimeout(t); }
  }

  window.Biblia = { analisar, buscar, falada };
})();
