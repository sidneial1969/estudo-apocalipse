#!/usr/bin/env python3
"""Corrige erros de digitação da Bíblia Livre (fonte original) nos arquivos do site.
Rodar de novo depois de gerar qualquer arquivo de versículos:  python3 ferramentas/correcoes_biblia_livre.py"""
import re, glob, os
os.chdir(os.path.join(os.path.dirname(__file__), ".."))
CORRECOES = [  # (errado, certo) — palavra inteira
    ("arvore má", "árvore má"),          # Mt 7:17
    ("terceiro celo", "terceiro selo"),  # Ap 6:5
    ("Coreiro", "Cordeiro"),             # Ap 6:1
    ("dourina", "doutrina"),             # Ap 2:24
    ("rigos", "ricos"),                  # Ap 6:15
    ("pode rá", "poderá"),               # Ap 6:17
    ("SENHRO", "SENHOR"),                # Dt 28:12
    ("em Sardo", "em Sardes"),           # Ap 3:4
    ("se tronará", "se tornará"),        # Ez 17:23
    ("diziam aso", "diziam aos"),        # Ap 6:16
    ("o numero", "o número"),      # Ap 20:8
    ("ultima trombeta", "última trombeta"),  # 1Co 15:52
    ("cai aos pés", "caí aos pés"),      # Ap 1:17
    ("dele s sai", "dele sai"),          # Sl 146:4
    ("n esta", "nesta"),                 # Ap 9:17
    ("d aqueles", "daqueles"),           # Ap 11:11
    ("d a vinha", "da vinha"),           # Ap 14:19
    ("d a multidão", "da multidão"),     # Ap 18:17
    ("d entre", "dentre"),               # Ap 14:4
    ("ouvido s", "ouvidos"),             # Ap 13:9
    ("voe como água", "voe como águia"), # Dt 28:49
    ("dentes.Por", "dentes. Por"),       # Is 8:19
    ("vê.E", "vê. E"),                   # Ap 6:5
    ("pecado.E", "pecado. E"),           # At 7:60
    ("Cordeiro.E", "Cordeiro. E"),       # Ap 19:9
    ("livrinho.E", "livrinho. E"),       # Ap 10:9
    ("sabes.E", "sabes. E"),             # Ap 7:14
]
arqs = ["data/biblia.js"] + glob.glob("3d/*biblia*.js")
for a in arqs:
    s = open(a, encoding="utf-8").read(); n0 = s
    for e, c in CORRECOES:
        s = re.sub(r"(?<![\wÀ-ÿ])" + re.escape(e) + r"(?![\wÀ-ÿ])", c, s)
    if s != n0:
        open(a, "w", encoding="utf-8").write(s); print("corrigido:", a)
