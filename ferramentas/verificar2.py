"""Alinha palavra a palavra o texto extraído com o texto do PDF e mostra diferenças."""
import json, re, sys, difflib
from reftxt import ref as _r
from extrair_ini import INICIO, FIM
PDF=sys.argv[1]; L=json.load(open(sys.argv[2])); so=int(sys.argv[3]) if len(sys.argv)>3 else None
def W(t):
    t=t.replace("\ufb01","fi").replace("\ufb02","fl").replace("\u00ad","")
    t=re.sub(r"Ver anima\w+ em 3D, baixando o aplicativo\s*Apocalipse RA em http://adv\.st/apocalipse\.","",t)
    t=re.sub(r"(Fotos?|Ilustra\w+|Montagem)\b[^\n]*?(Lightstock|Lighstock|Adobe Stock|Dorta Jr\.|Lobo|Nadai|Santana)","",t)
    return re.findall(r"[^\W_]+", t)
def meu(l):
    t=[l["titulo"]]+l["intro"]
    for q in l["perguntas"]:
        t+=[str(q["n"]),q["pergunta"],q["ref"],q.get("instrucao","")]
        for b in q["partes"]:
            for k in ("texto","instrucao"):
                if k in b: t.append(b[k])
            for k in ("opcoes","itens"): t+=b.get(k,[])
            for k in ("esquerda","direita"): t+=b.get(k,[])
        t+=q["comentario"]
    if l["compromisso"]: t+=["Meu compromisso",l["compromisso"]["texto"]]+l["compromisso"]["itens"]+l["compromisso"]["linhas"]
    return W(" ".join(t))
tot_extra=0; tot_falta=0
for n,l in L.items():
    n=int(n)
    if so and n!=so: continue
    p0=INICIO[n]; p1=(INICIO[n+1]-1) if n<21 else FIM
    ref=_r(PDF,p0,p1); ref=re.sub(r"-\n+(?=[a-zà-ÿ])","",ref)
    a=meu(l); b=W(ref)
    sm=difflib.SequenceMatcher(None,a,b,autojunk=False)
    for op,i1,i2,j1,j2 in sm.get_opcodes():
        if op=="equal": continue
        mine=" ".join(a[i1:i2]); theirs=" ".join(b[j1:j2])
        if op=="insert" and len(b[j1:j2])<=2: 
            tot_falta+=len(b[j1:j2]); 
            if so: print(n,"FALTA?",theirs)
            continue
        if op in("replace","delete") or op=="insert":
            tot_extra+= (i2-i1); tot_falta+=(j2-j1)
            print(n,op,"| MEU:",mine[:90],"| PDF:",theirs[:120])
print("palavras só no meu:",tot_extra,"| só no PDF:",tot_falta)
