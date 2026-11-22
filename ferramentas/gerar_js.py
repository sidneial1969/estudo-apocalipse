import json,re
L=json.load(open('licoes.json'))
src=open('/home/claude/repo-estudo/data/licoes.js').read()
head=src[:src.index('  licoes: {')]
sumario=json.loads(re.search(r'sumario: (\[.*?\])',src,re.S).group(1))
out={}
for n,l in L.items():
    n=int(n); ps=[]
    for q in l['perguntas']:
        d={"n":q['n'],"pergunta":q['pergunta'],"ref":q['ref']}
        if q.get('instrucao'): d['instrucao']=q['instrucao']
        d['partes']=q['partes']; d['comentario']=q['comentario']; ps.append(d)
    c=l['compromisso']; comp={"texto":c['texto']} if c else None
    if c and c['itens']: comp['itens']=c['itens']
    out[n]={"numero":n,"titulo":sumario[n-1],"intro":l['intro'],"perguntas":ps,"compromisso":comp}
open('/home/claude/repo-estudo/data/licoes.js','w').write(head+"  licoes: "+json.dumps(out,ensure_ascii=False,indent=2).replace('\n','\n  ')+"\n};\n")
