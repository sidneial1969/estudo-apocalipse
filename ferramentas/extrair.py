"""
Extrai as lições do PDF da CPB para uma estrutura JSON.
Uso: python3 extrair.py PDF saida.json
"""
import pymupdf as fitz, re, json, sys, subprocess

PDF = sys.argv[1]
doc = fitz.open(PDF)

# Lição -> primeira página do PDF (1-based). Lição 1 começa na p.5.
INICIO = {1:5,2:10,3:14,4:17,5:22,6:26,7:30,8:34,9:38,10:44,11:49,12:54,13:59,14:65,15:70,16:74,17:80,18:85,19:91,20:95,21:100}
FIM_CURSO = 104  # última página da lição 21

# ---------- referência de palavras (pdftotext já desfaz a hifenização corretamente) ----------
from reftxt import ref as _ref
ref_txt = _ref(PDF, 1, 113)
ref_txt = ref_txt.replace("­", "")
REF_WORDS = set(re.findall(r"[\wÀ-ÿ\-]+", ref_txt))

def limpa(t):
    t = t.replace("", " “")
    t = t.replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl").replace(" ", " ")
    t = re.sub(r"(fi|fl) (?=[a-zà-ÿ])", r"\1", t)
    return t

AMBIG = []
def junta_linhas(linhas):
    """Junta linhas de um parágrafo tratando hifenização."""
    out = ""
    for ln in linhas:
        ln = ln.strip()
        if not ln: continue
        if out.endswith("-") and not out.endswith(" -"):
            m1 = re.search(r"([\wÀ-ÿ]+)-$", out); m2 = re.match(r"([\wÀ-ÿ]+)", ln)
            if m1 and m2:
                junto = m1.group(1) + m2.group(1)
                hif = m1.group(1) + "-" + m2.group(1)
                CLIT = {"lo","la","los","las","lhe","lhes","se","me","te","nos","vos","o","a","os","as","no","na","nas"}
                if hif in REF_WORDS and junto not in REF_WORDS:
                    out = out + ln           # hífen verdadeiro (ex.: compreendê-la)
                elif junto in REF_WORDS:
                    out = out[:-1] + ln      # hifenização de fim de linha
                elif m2.group(1).lower() in CLIT and m1.group(1)[-1] in "áéêíóôúr":
                    out = out + ln
                else:
                    AMBIG.append(hif)
                    out = out[:-1] + ln
                continue
            out = out + ln
            continue
        out = (out + " " + ln) if out else ln
    return re.sub(r"\s+", " ", out).strip()

def spans_pagina(pno):
    pg = doc[pno - 1]
    W = pg.rect.width
    linhas = []
    for b in pg.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l["spans"]:
                t = s["text"]
                x0, y0, x1, y1 = s["bbox"]
                if not t.strip(): continue
                if x0 > W - 5 or x1 < 5: continue           # sangria da página vizinha
                if y0 > 525: continue                        # rodapé
                if s["size"] < 6.5 and s["font"].startswith("PTSans-Regular"): continue  # créditos de foto / AR
                if "FuturaStd" in s["font"]: continue
                if t.strip() == "|" and s["font"].startswith("PTSans-Bold"): continue
                linhas.append(dict(x=x0, y=y0, x1=x1, sz=s["size"], f=s["font"], c=f'{s["color"]:06x}', t=t))
    cbs = []
    for d in pg.get_drawings():
        r = d["rect"]
        if 8 <= r.width <= 12 and 8 <= r.height <= 12 and 0 <= r.x0 < W:
            cbs.append((r.x0, r.y0))
    # remove duplicados
    cbs = sorted(set((round(x, 1), round(y, 1)) for x, y in cbs), key=lambda c: (c[1], c[0]))
    return linhas, cbs, W

def junta_spans(linha):
    out = ""
    for s_ in linha:
        t = s_["t"]
        if s_["sz"] < 6.5 and t.strip() in ("a", "o") and re.search(r"\d$", out.rstrip()):
            out = out.rstrip() + ("ª" if t.strip() == "a" else "º"); continue
        out += t
    return out

def classe(s):
    f = s["f"]
    if f.startswith("BigNoodle"): return "titulo"
    if f.startswith("Anivers"): return "deco"
    if f == "PTSans-Bold" and round(s["sz"]) == 12: return "num"
    if f == "PTSans-Bold" and round(s["sz"]) == 7: return "barra"
    if s["c"] == "6d6e71" and ("Bold" in f): return "intro"
    if f.startswith("PTSans-Italic"): return "ref"
    if f.startswith("PTSans-Bold") or f.startswith("Arial-Bold"): return "qbold"
    if f.startswith("PTSans-Regular"): return "sansreg"
    return "serif"

def agrupa_linhas(spans):
    """Agrupa spans na mesma linha visual (pela linha de base) e ordena por x."""
    for s_ in spans: s_["yb"] = s_["y"] + s_["sz"]  # aproximação da linha de base
    spans = sorted(spans, key=lambda s_: s_["yb"])
    res = []
    for s_ in spans:
        if res and abs(res[-1][0]["yb"] - s_["yb"]) < 3.5:
            res[-1].append(s_)
        else:
            res.append([s_])
    out = []
    for r in res:
        r.sort(key=lambda s_: s_["x"])
        out.append(r)
    return out

def extrai_licao(n):
    p0 = INICIO[n]; p1 = (INICIO[n + 1] - 1) if n < 21 else FIM_CURSO
    L = {"numero": n, "titulo": "", "intro": [], "perguntas": [], "compromisso": None, "avisos": []}
    intro_linhas = []   # (texto, x, nova_paragrafo)
    q = None
    estado = "intro"
    comp = None
    for pno in range(p0, p1 + 1):
        spans, cbs, W = spans_pagina(pno)
        cbs_usados = set()
        margem = min([s["x"] for s in spans if classe(s) in ("serif", "intro", "qbold")] or [40])
        for linha in agrupa_linhas(spans):
            cls = [classe(s) for s in linha]
            txt_linha = limpa(junta_spans(linha))
            y = linha[0]["y"]; x = linha[0]["x"]
            if all(c == "titulo" for c in cls):
                if round(linha[0]["sz"]) == 20 and pno == p0: L["titulo"] = limpa(" ".join(s["t"] for s in linha)).strip()
                continue
            if all(c in ("deco",) for c in cls): continue
            # compromisso
            if "Meu compromisso" in txt_linha:
                comp = {"texto": [], "itens": [], "linhas": []}; estado = "comp"; continue
            if estado == "comp":
                if txt_linha.strip().startswith("Assinatura") or txt_linha.strip().startswith("Data"):
                    comp["linhas"].append(txt_linha.strip()); continue
                cb = [c for c in cbs if abs(c[1] - y) < 4 and c not in cbs_usados]
                if cb:
                    for s in linha:
                        cbs_usados.update([c for c in cb])
                    comp["itens"].append(txt_linha.strip()); continue
                comp["texto"].append(txt_linha); continue
            if "num" in cls:
                # nova pergunta
                num = int(re.sub(r"\D", "", "".join(s["t"] for s, c in zip(linha, cls) if c == "num")))
                q = {"n": num, "pergunta_l": [], "ref_l": [], "instr_l": [], "partes": [], "pag": pno}
                L["perguntas"].append(q); estado = "enunciado"
                resto = [s for s, c in zip(linha, cls) if c not in ("num", "barra")]
                linha, cls = resto, [classe(s) for s in resto]
                if not linha: continue
            if estado == "intro":
                corpo = [(s_, c) for s_, c in zip(linha, cls) if c != "deco"]
                if corpo and sum(c == "intro" for _, c in corpo) >= 1 and all(c in ("intro", "serif") for _, c in corpo):
                    intro_linhas.append((limpa(junta_spans([s_ for s_, _ in corpo])), corpo[0][0]["x"])); continue
                L["avisos"].append(f"p{pno} antes da 1ª pergunta: {cls} {txt_linha[:60]}"); continue
            if estado == "enunciado" and any(c in ("qbold", "ref") for c in cls):
                for s, c in zip(linha, cls):
                    t = limpa(s["t"])
                    if c == "qbold" and not q["ref_l"]: q["pergunta_l"].append(t)
                    elif c == "ref": q["ref_l"].append(t)
                    elif c == "qbold": q["instr_l"].append(t)
                    else: q["instr_l"].append(t)
                continue
            # corpo da pergunta (respostas / comentário)
            estado = "corpo"
            t = txt_linha
            cb_linha = sorted([c for c in cbs if abs(c[1] - y) < 4 and c not in cbs_usados], key=lambda c: c[0])
            if cb_linha:
                esq = limpa(junta_spans([s_ for s_ in linha if s_["x"] < cb_linha[0][0] - 2])).strip()
                if esq:
                    q["partes"].append({"k": "txt", "t": esq, "x": x, "m": margem, "p": pno, "esq": True})
                # um item por checkbox; o texto de cada item vai até o próximo checkbox
                colx = sorted(set(round(c[0]) for c in cbs if abs(c[1] - y) < 90))
                for i, cbx in enumerate(cb_linha):
                    cbs_usados.add(cbx)
                    xi = cbx[0]
                    prox = [cx for cx in colx if cx > xi + 20]
                    xf = cb_linha[i + 1][0] if i + 1 < len(cb_linha) else (prox[0] if prox else 9999)
                    ti = limpa(junta_spans([s_ for s_ in linha if xi - 2 <= s_["x"] < xf - 2])).strip()
                    q["partes"].append({"k": "item", "t": ti, "x": xi, "y": y, "p": pno})
                ult_cb = cb_linha[-1][0]
                prox = [cx for cx in colx if cx > ult_cb + 20]
                if prox:
                    resto = limpa(junta_spans([s_ for s_ in linha if s_["x"] >= prox[0] - 2])).strip()
                    if resto:
                        q["partes"].append({"k": "txt", "t": resto, "x": prox[0] + 12, "p": pno, "y": y})
                continue
            if re.fullmatch(r"\s*_{5,}\s*", t):
                q["partes"].append({"k": "linha", "y": y, "p": pno}); continue
            if "_" * 4 in t:
                q["partes"].append({"k": "lac", "t": t.strip(), "x": x, "p": pno, "y": y}); continue
            if any(c == "qbold" for c in cls):
                q["partes"].append({"k": "negrito", "t": t.strip(), "x": x, "p": pno, "y": y}); continue
            if any(c == "sansreg" for c in cls):
                q["partes"].append({"k": "sans", "t": t.strip(), "x": x, "p": pno, "y": y}); continue
            q["partes"].append({"k": "txt", "t": t, "x": x, "m": margem, "p": pno, "y": y})
    # intro em parágrafos (recuo marca novo parágrafo)
    paras = []; atual = []
    xs = [x for _, x in intro_linhas]
    base = min(xs) if xs else 0
    for i, (t, x) in enumerate(intro_linhas):
        if i > 0 and x > base + 5 and atual and intro_linhas[i - 1][0].rstrip().endswith((".", "!", "?", "”", ":", "…")):
            paras.append(junta_linhas(atual)); atual = []
        atual.append(t)
    if atual: paras.append(junta_linhas(atual))
    L["intro"] = paras
    L["perguntas"] = [monta_pergunta(q) for q in L["perguntas"]]
    if comp:
        L["compromisso"] = {"texto": junta_linhas(comp["texto"]), "itens": comp["itens"], "linhas": comp["linhas"]}
    return L

def monta_pergunta(q):
    out = {"n": q["n"], "pergunta": junta_linhas(q["pergunta_l"]).strip(),
           "ref": junta_linhas(q["ref_l"]).strip().rstrip("."),
           "pag": q["pag"]}
    instr = re.sub(r"^[.\s]+", "", junta_linhas(q["instr_l"]).strip())
    if instr: out["instrucao"] = instr
    blocos = []   # sequência de blocos
    for p in q["partes"]:
        k = p["k"]
        ult = blocos[-1] if blocos else None
        if k == "linha":
            if ult and ult["tipo"] == "linhas": ult["linhas"] += 1
            else: blocos.append({"tipo": "linhas", "linhas": 1})
        elif k == "lac":
            if ult and ult["tipo"] == "lacunas" and not ult.get("_fechado"): ult["_l"].append(p["t"])
            elif ult and ult["tipo"] == "texto" and ult["k"] == "txt" and ult.get("_y") is not None and p.get("p") == ult.get("_p") and 0 < p["y"] - ult["_y"] < 16:
                blocos[-1] = {"tipo": "lacunas", "_l": ult["_l"] + [p["t"]]}
            else: blocos.append({"tipo": "lacunas", "_l": [p["t"]]})
            blocos[-1]["_y"] = p["y"]; blocos[-1]["_p"] = p.get("p")
        elif k == "item":
            if ult and ult["tipo"] == "opcoes": ult["_it"].append([p["t"]]); ult["_xs"].append(p["x"]); ult["_p"] = p["p"]
            else: blocos.append({"tipo": "opcoes", "_it": [[p["t"]]], "_xs": [p["x"]], "_p": p["p"]})
        elif k in ("txt", "negrito", "sans"):
            # continuação de item (recuado) ?
            if ult and ult["tipo"] == "opcoes" and p.get("p") == ult["_p"] and p.get("x", 0) > min(ult["_xs"]) + 5 and k == "txt":
                # pertence ao item mais próximo à esquerda
                cand = [i for i, xx in enumerate(ult["_xs"]) if xx <= p["x"]]
                i = max(cand, key=lambda i: (ult["_xs"][i], i)) if cand else len(ult["_it"]) - 1
                # último item com aquele x
                idxs = [j for j, xx in enumerate(ult["_xs"]) if abs(xx - ult["_xs"][i]) < 3]
                ult["_it"][idxs[-1]].append(p["t"]); continue
            # continuação de lacuna (linha de texto sem underscore no meio de um trecho entre aspas)
            if ult and ult["tipo"] == "lacunas" and k == "txt" and not "".join(ult["_l"]).rstrip().endswith(("”", '"', ".”", "?”")) and p.get("p") == ult.get("_p") and 0 < p["y"] - ult["_y"] < 16:
                ult["_l"].append(p["t"]); ult["_y"] = p["y"]; continue
            if ult and ult["tipo"] == "texto" and ult["k"] == k: ult["_l"].append(p["t"])
            else: blocos.append({"tipo": "texto", "k": k, "_l": [p["t"]]})
            blocos[-1]["_y"] = p.get("y"); blocos[-1]["_p"] = p.get("p")
    # colunas das opções (quantos checkboxes lado a lado)
    for b in blocos:
        if b["tipo"] == "opcoes":
            xs = sorted(set(round(x) for x in b["_xs"]))
            grupos = []
            for x_ in xs:
                if not grupos or x_ - grupos[-1] > 20: grupos.append(x_)
            b["_cols"] = len(grupos)
    # Relacione as colunas
    if re.search(r"Relacione", out.get("instrucao", "") + out["pergunta"]):
        ops = [i for i, b in enumerate(blocos) if b["tipo"] == "opcoes"]
        if ops:
            last = ops[-1]; esq = []; dire = []; antes = []
            for b in blocos[:last + 1]:
                if b["tipo"] == "opcoes":
                    dire += [junta_linhas(it) for it in b["_it"]]
                elif b["tipo"] == "texto" and b["k"] == "txt":
                    resto = []
                    for ln in b["_l"]:
                        partes_ = re.split(r"\s(?=[a-h]\)\s)", ln.strip())
                        if all(re.match(r"^[a-h]\)\s", x) for x in partes_): esq += [x.strip() for x in partes_]
                        else: resto.append(ln)
                    if resto: b["_l"] = resto; antes.append(b)
                else:
                    antes.append(b)
            blocos = antes + [{"tipo": "relacionar", "esquerda": esq, "direita": dire}] + blocos[last + 1:]
    # finaliza blocos
    fin = []
    for b in blocos:
        if b["tipo"] == "lacunas":
            t = junta_linhas(b["_l"])
            t = re.sub(r"_{3,}", "___", t)
            fin.append({"tipo": "lacunas", "texto": t})
        elif b["tipo"] == "opcoes":
            fin.append({"tipo": "opcoes", "opcoes": [junta_linhas(it) for it in b["_it"]], "colunas": b.get("_cols", 1)})
        elif b["tipo"] == "texto":
            fin.append({"tipo": "texto", "estilo": b["k"], "texto": junta_linhas(b["_l"])})
        else:
            fin.append(b)
    # V/F: texto "Assinale V..." seguido de opções
    for i, b in enumerate(fin):
        if b["tipo"] == "opcoes" and i > 0 and fin[i - 1]["tipo"] == "texto" and re.search(r"Assinale\s+[“\"]?V[”\"]?\s+para", fin[i - 1]["texto"]):
            b["tipo"] = "vf"; b["instrucao"] = fin[i - 1]["texto"]; b["itens"] = b.pop("opcoes"); fin[i - 1] = None
        if b and b["tipo"] == "opcoes" and re.search(r"Assinale\s+[“\"]?V[”\"]?\s+para", out.get("instrucao", "")):
            b["tipo"] = "vf"; b["itens"] = b.pop("opcoes")
    fin = [b for b in fin if b]
    # comentário = blocos de texto após o último bloco de resposta
    ult_resp = max([i for i, b in enumerate(fin) if b["tipo"] != "texto"], default=-1)
    out["partes"] = fin[:ult_resp + 1]
    out["comentario"] = [b["texto"] for b in fin[ult_resp + 1:]]
    out["_estilos_com"] = [b["estilo"] for b in fin[ult_resp + 1:]]
    return out

licoes = {n: extrai_licao(n) for n in range(1, 22)}
json.dump(licoes, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)
for n, L in licoes.items():
    print(n, L["titulo"], "| intro", len(L["intro"]), "| perguntas", len(L["perguntas"]), "| comp", bool(L["compromisso"]), "| avisos", len(L["avisos"]))

# ---------- correção de espaçamento (palavras partidas por kerning) ----------
import collections
CNT = collections.Counter(re.findall(r"[\wÀ-ÿ]+", ref_txt.replace("ﬁ","fi").replace("ﬂ","fl")))
def corrige(texto, *a):
    toks = re.split(r"(\s+)", texto)
    out = []
    i = 0
    while i < len(toks):
        tk = toks[i]
        if i + 2 < len(toks) and toks[i+1] == " ":
            a_ = re.search(r"([\wÀ-ÿ]+)$", tk); b_ = re.match(r"([\wÀ-ÿ]+)", toks[i+2])
            if a_ and b_:
                wa, wb = a_.group(1), b_.group(1)
                j = wa + wb
                if not (wa.isupper() and wb.isupper()) and CNT[j] > 0 and (CNT[wa] == 0 or CNT[wb] == 0 or CNT[j] > 3*min(CNT[wa], CNT[wb])) and not (CNT[wa] > 20 and CNT[wb] > 20):
                    toks[i+2] = tk + toks[i+2]; i += 2; continue
        out.append(tk); i += 1
    return "".join(out)

_heur = corrige
REFS = {}
def _prep(n):
    p0 = INICIO[n]; p1 = (INICIO[n + 1] - 1) if n < 21 else FIM_CURSO
    t = _ref(PDF, p0, p1).replace("­", "").replace("ﬁ", "fi").replace("ﬂ", "fl").replace(" ", " ")
    t = re.sub(r"-\n+(?=[a-zà-ÿ])", "\x00", t)   # possível hifenização de fim de linha
    comp = []; idx = []
    for i_, ch in enumerate(t):
        if not ch.isspace():
            comp.append(ch); idx.append(i_)
    return t, "".join(comp), idx
NAO = []
def corrige(texto, n=None):
    if n is None: return _heur(texto)
    if n not in REFS: REFS[n] = _prep(n)
    t, comp, idx = REFS[n]
    res = []
    for pedaco in re.split(r"(_{3,})", texto):
        if not pedaco.strip() or pedaco.startswith("___"): res.append(pedaco); continue
        lead = pedaco[:len(pedaco) - len(pedaco.lstrip())]; trail = pedaco[len(pedaco.rstrip()):]
        alvo = re.sub(r"\s+", "", pedaco)
        # no texto de referência a hifenização virou \x00; tenta com e sem hífen
        cands = [alvo]
        k = comp.find(alvo)
        if k < 0:
            # permite \x00 entre quaisquer letras (palavra hifenizada no fim da linha)
            padrao = "\x00?".join(re.escape(ch) for ch in alvo)
            m = re.search(padrao, comp)
            k = m.start() if m else -1
            L_ = (m.end() - m.start()) if m else 0
        else:
            L_ = len(alvo)
        if k < 0:
            NAO.append((n, pedaco.strip()[:70])); res.append(lead + _heur(pedaco.strip()) + trail); continue
        trecho = t[idx[k]: idx[k + L_ - 1] + 1]
        trecho = re.sub(r"\x00\s*", "", trecho)
        trecho = re.sub(r"\s+", " ", trecho)
        res.append(lead + trecho + trail)
    return "".join(res)

for n, L in licoes.items():
    L["intro"] = [corrige(p, n) for p in L["intro"]]
    for q in L["perguntas"]:
        for k in ("pergunta", "ref", "instrucao"):
            if k in q: q[k] = corrige(q[k], n)
        q["comentario"] = [corrige(c, n) for c in q["comentario"]]
        for b in q["partes"]:
            for k in ("texto", "instrucao"):
                if k in b: b[k] = corrige(b[k], n)
            for key in ("opcoes", "itens"):
                if key in b: b[key] = [corrige(o, n) for o in b[key]]
    if L["compromisso"]:
        L["compromisso"]["texto"] = corrige(L["compromisso"]["texto"], n)
        L["compromisso"]["itens"] = [corrige(o, n) for o in L["compromisso"]["itens"]]
json.dump(licoes, open(sys.argv[2], "w"), ensure_ascii=False, indent=1)

print("sem correspondência:", len(NAO))
for x in NAO[:60]: print("  ", x)

print("hifenização ambígua:", sorted(set(AMBIG)))
