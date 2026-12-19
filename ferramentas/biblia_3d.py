"""Gera 3d/<cena>-biblia.js com os versículos citados nos cartões de uma cena 3D (Bíblia Livre + KJV).
Uso: python3 ferramentas/biblia_3d.py 3d/nova-jerusalem.html  (fontes: PorBLivre.json e en_kjv.json)"""
import re, json, sys, os
sys.path.insert(0, os.path.dirname(__file__))
from livros_biblia import LIVROS
BL = json.load(open(os.environ.get("BL_JSON","/tmp/bdb/formats/json/PorBLivre.json")))["books"]
KJ = json.load(open(os.environ.get("KJV_JSON","/home/claude/kjv/en_kjv.json"), encoding="utf-8-sig"))
PT = {l[0]:i for i,l in enumerate(LIVROS)}; EN = {l[3]:i for i,l in enumerate(LIVROS)}
def versos(v):
    o=[]
    for p in v.split(","):
        p=p.strip()
        if "-" in p: a,b=p.split("-"); o+=range(int(a),int(b)+1)
        elif p: o.append(int(p))
    return o
def gerar(arq):
    s=open(arq,encoding="utf-8").read(); dados={"pt":{},"en":{}}
    for lang,M in (("pt",PT),("en",EN)):
        rx="|".join(sorted(map(re.escape,M),key=len,reverse=True))
        for grp in re.findall(r"\(([^()]*\d+:\d+[^()]*)\)", s):
            livro=None
            for part in grp.split(";"):
                m=re.match(r"^\s*(?:(%s)\s*)?(\d+):([\d,\s\-]+)\s*$"%rx, part)
                if not m: continue
                if m.group(1): livro=m.group(1)
                if livro not in M: continue
                bi=M[livro]; c=int(m.group(2))
                for v in versos(m.group(3)):
                    try:
                        t = BL[bi]["chapters"][c-1]["verses"][v-1]["text"] if lang=="pt" else KJ[bi]["chapters"][c-1][v-1]
                    except IndexError: continue
                    dados[lang][f"{bi}|{c}|{v}"]=re.sub(r"\{[^}]*\}","",t).strip()
    base=os.path.splitext(arq)[0]
    open(base+"-biblia.js","w",encoding="utf-8").write("/* Versículos citados nos cartões desta cena 3D: Bíblia Livre (CC BY 3.0 BR) e King James Version (domínio público). Gerado por ferramentas/biblia_3d.py */\nwindow.B3D = "+json.dumps(dados,ensure_ascii=False)+";\n")
    print(base+"-biblia.js", len(dados["pt"]), len(dados["en"]))
for a in sys.argv[1:]: gerar(a)
