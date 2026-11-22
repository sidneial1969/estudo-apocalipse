"""Monta data/biblia.js só com os versículos citados no curso (Bíblia Livre, CC BY 3.0 BR)."""
import json, re, sys
B = json.load(open('/tmp/bdb/formats/json/PorBLivre.json'))['books']
NOMES = ["Gênesis","Êxodo","Levítico","Números","Deuteronômio","Josué","Juízes","Rute","1 Samuel","2 Samuel","1 Reis","2 Reis","1 Crônicas","2 Crônicas","Esdras","Neemias","Ester","Jó","Salmos","Provérbios","Eclesiastes","Cantares","Isaías","Jeremias","Lamentações","Ezequiel","Daniel","Oseias","Joel","Amós","Obadias","Jonas","Miqueias","Naum","Habacuque","Sofonias","Ageu","Zacarias","Malaquias","Mateus","Marcos","Lucas","João","Atos","Romanos","1 Coríntios","2 Coríntios","Gálatas","Efésios","Filipenses","Colossenses","1 Tessalonicenses","2 Tessalonicenses","1 Timóteo","2 Timóteo","Tito","Filemom","Hebreus","Tiago","1 Pedro","2 Pedro","1 João","2 João","3 João","Judas","Apocalipse"]
ABREV = ["Gn","Êx","Lv","Nm","Dt","Js","Jz","Rt","1Sm","2Sm","1Rs","2Rs","1Cr","2Cr","Ed","Ne","Et","Jó","Sl","Pv","Ec","Ct","Is","Jr","Lm","Ez","Dn","Os","Jl","Am","Ob","Jn","Mq","Na","Hc","Sf","Ag","Zc","Ml","Mt","Mc","Lc","Jo","At","Rm","1Co","2Co","Gl","Ef","Fp","Cl","1Ts","2Ts","1Tm","2Tm","Tt","Fm","Hb","Tg","1Pe","2Pe","1Jo","2Jo","3Jo","Jd","Ap"]
LIVRO = {}
for i,(n,a) in enumerate(zip(NOMES,ABREV)):
    LIVRO[n.lower()] = i; LIVRO[a.lower()] = i; LIVRO[a.lower().replace(" ","")] = i
    LIVRO[n.lower().replace(" ","")] = i
LIVRO["salmo"] = 18; LIVRO["ex"] = 1

def versos(livro, c1, v1, c2, v2):
    out = []
    caps = B[livro]["chapters"]
    for c in range(c1, c2 + 1):
        ch = next((x for x in caps if x["chapter"] == c), None)
        if not ch: continue
        for v in ch["verses"]:
            a = v1 if c == c1 else 1; z = v2 if c == c2 else 999
            if a <= v["verse"] <= z: out.append([NOMES[livro] + " " + str(c), v["verse"], v["text"]])
    return out

def analisa(ref, livro_atual=None):
    """'Apocalipse 12:10, 11' | 'Ap 7:15; 11:19' | 'Êxodo 7:14–12:51' -> (titulo, [[c:v, texto]...])"""
    res = []; livro = livro_atual; titulo = []
    for seg in re.split(r"\s*;\s*", ref.strip().strip(".,")):
        m = re.match(r"^((?:[1-3]\s?)?[A-Za-zÀ-ÿ]+\.?)?\s*(\d+)(?::([\d,\s\-–]+))?(?:[–-](\d+):(\d+))?$", seg.strip())
        if not m: return None
        if m.group(1):
            k = m.group(1).lower().rstrip(".")
            if k not in LIVRO: return None
            livro = LIVRO[k]
        if livro is None: return None
        cap = int(m.group(2))
        if m.group(4):  # intervalo entre capítulos  8:1–9:21
            v1 = int(re.match(r"\d+", m.group(3)).group())
            res += versos(livro, cap, v1, int(m.group(4)), int(m.group(5)))
        elif m.group(3):
            for parte in m.group(3).split(","):
                parte = parte.strip()
                if not parte: continue
                r = [int(x) for x in re.split(r"[-–]", parte) if x.strip()]
                res += versos(livro, cap, r[0], cap, r[-1])
        else:
            res += versos(livro, cap, 1, cap, 999)
        titulo.append(NOMES[livro])
    # remove duplicados mantendo ordem
    vistos = set(); fin = []
    for x in res:
        if x[0] + str(len(fin)) in vistos: continue
        fin.append(x)
    return fin

# padrões (iguais aos usados no app para achar citações nos comentários)
LIV_RE = r"(?:[1-3]\s?)?[A-ZÁÉÍÓÚÊÂÔ][a-záéíóúêâôãõç]{0,13}"
CIT_RE = re.compile(r"(?<![\w])(" + LIV_RE + r"\s\d+:\d+[\d,\s\-–]*(?:[–-]\d+:\d+)?(?:;\s*(?:" + LIV_RE + r"\s)?\d+:\d+[\d,\s\-–]*(?:[–-]\d+:\d+)?)*)")

sys.path.insert(0, '/home/claude/repo-estudo/data')
src = open('/home/claude/repo-estudo/data/licoes.js').read()
js = src[src.index('{'):src.rindex('}') + 1]
import subprocess
dados = json.loads(subprocess.run(["node", "-e", "global.window={};require('/home/claude/repo-estudo/data/licoes.js');console.log(JSON.stringify(window.CURSO))"], capture_output=True, text=True).stdout)

mapa = {}; falhas = []; livros_usados = {}
def registra(ref):
    chave = ref.strip().rstrip(".,; ")
    if chave in mapa: return True
    lista = analisa(chave)
    if not lista: falhas.append(chave); return False
    mapa[chave] = lista; return True

for n, L in dados["licoes"].items():
    textos = []
    for q in L["perguntas"]:
        registra(q["ref"])
        textos += q["comentario"] + [q["pergunta"]] + [p.get("texto","") for p in q["partes"]]
    textos += L["intro"] + ([L["compromisso"]["texto"]] if L["compromisso"] else [])
    for t in textos:
        for m in CIT_RE.finditer(t):
            registra(m.group(1))
for p in dados["apresentacao"]["paragrafos"]:
    for m in CIT_RE.finditer(p): registra(m.group(1))

tot = sum(len(v) for v in mapa.values())
print("referências:", len(mapa), "versículos:", tot)
print("não reconhecidas:", sorted(set(falhas)))
grandes = sorted(((len(v),k) for k,v in mapa.items()), reverse=True)[:5]; print("maiores:", grandes)
open('/home/claude/repo-estudo/data/biblia.js', 'w').write(
    "/* Textos bíblicos usados no curso — Bíblia Livre (BLIVRE), licença Creative Commons Atribuição 3.0 Brasil.\n"
    "   Gerado automaticamente: contém apenas os versículos citados nas lições. */\n"
    "window.BIBLIA = " + json.dumps({"versao": "Bíblia Livre", "licenca": "CC BY 3.0 BR", "refs": mapa}, ensure_ascii=False) + ";\n")
print("tamanho:", len(open('/home/claude/repo-estudo/data/biblia.js').read().encode()) // 1024, "KB")
