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
    ('vossa fé é vá', 'vossa fé é vã'),  # 1Co 15:17
    ('vivente;O último', 'vivente; o último'),  # 1Co 15:45
    ('de uma fez por', 'de uma vez por'),  # 1Co 15:6
    ('eis que eu vos digo um mistério', 'Eis que eu vos digo um mistério'),  # 1Co 15:51
    ('o Reino de Deus e ao Pai', 'o Reino a Deus e ao Pai'),  # 1Co 15:24
    ('a pondo de escrevê -las', 'a ponto de escrevê-las'),  # Ap 10:4
    ('foi me dada uma cana', 'foi-me dada uma cana'),  # Ap 11:1
    ('de pé,dizendo', 'de pé, dizendo'),  # Ap 11:1
    ('desceu até vos', 'desceu até vós'),  # Ap 12:12
    ('asas de grande água', 'asas de grande águia'),  # Ap 12:14
    ('dada um boca', 'dada uma boca'),  # Ap 13:5
    ('o nomes dos quais', 'os nomes dos quais'),  # Ap 13:8
    ('misturado como fogo', 'misturado com fogo'),  # Ap 15:2
    ('estas pagas', 'estas pragas'),  # Ap 16:9
    ('oriente,onde', 'oriente, onde'),  # Ap 16:12
    ('dos sente anjos', 'dos sete anjos'),  # Ap 17:1
    ('adorada com ouro', 'adornada com ouro'),  # Ap 17:4
    ('multidão no céus', 'multidão no céu'),  # Ap 19:1
    ('havia muitas diademas', 'havia muitos diademas'),  # Ap 19:12
    ('Aleluia!E', 'Aleluia! E'),  # Ap 19:3
    ('brilhante;pois', 'brilhante; pois'),  # Ap 19:8
    ('semelhante a o Filho', 'semelhante ao Filho'),  # Ap 1:13
    ('Ômega, Diz', 'Ômega, diz'),  # Ap 1:8
    ('passaram; e e já', 'passaram; e já'),  # Ap 21:1
    ('Vem!E', 'Vem! E'),  # Ap 22:17
    ('aos que retém a doutrina', 'aos que retêm a doutrina'),  # Ap 2:15
    ('se diz profetiza', 'se diz profetisa'),  # Ap 2:20
    ('E ao filhos deles', 'E aos filhos deles'),  # Ap 2:23
    ('quantos não tem esta doutrina', 'quantos não têm esta doutrina'),  # Ap 2:24
    ('diz o o primeiro', 'diz o primeiro'),  # Ap 2:8
    ('tenho falta; E não sabes', 'tenho falta; e não sabes'),  # Ap 3:17
    ('e não tem repouso de dia', 'e não têm repouso de dia'),  # Ap 4:8
    ('reis se sacerdotes', 'reis e sacerdotes'),  # Ap 5:10
    ('Amém!E', 'Amém! E'),  # Ap 5:14
    ('E ele cantavam', 'E eles cantavam'),  # Ap 5:9
    ('doença,e', 'doença, e'),  # Ap 6:8
    ('diante diante de Deus', 'diante de Deus'),  # Ap 8:2
    ('e se ficou junto', 'e ficou junto'),  # Ap 8:3
    ('pela fogo', 'pelo fogo'),  # Ap 9:18
    ('a todos as pessoas', 'a todas as pessoas'),  # At 17:30
    ('crestes?E', 'crestes? E'),  # At 19:2
    ('batizados?E', 'batizados? E'),  # At 19:3
    ('sendo tomando', 'sendo tomado'),  # At 2:23
    ('Vendo -o', 'Vendo-o'),  # At 2:31
    ('coisas,foram', 'coisas, foram'),  # At 2:37
    ('vosso pecados', 'vossos pecados'),  # At 3:19
    ('herança;servi', 'herança; servi'),  # Cl 3:24
    ('todo aquele os que se achar', 'todo aquele que se achar'),  # Dn 12:1
    ('do pífano, do da cítara', 'do pífano, da cítara'),  # Dn 3:10
    ('vinde!Então', 'vinde! Então'),  # Dn 3:26
    ('de seus cabeças', 'de suas cabeças'),  # Dn 3:27
    ('para que servissem nem adorassem', 'para que não servissem nem adorassem'),  # Dn 3:28
    ('seja se torne', 'se torne'),  # Dn 3:29
    ('no mesmo instante em todos os povos ouviram', 'no mesmo instante em que todos os povos ouviram'),  # Dn 3:7
    ('acusaram dos judeus', 'acusaram os judeus'),  # Dn 3:8
    ('negócios do do rei', 'negócios do rei'),  # Dn 8:27
    ('o qual eu tinha eu visto', 'o qual eu tinha visto'),  # Dn 8:6
    ('Sabe pois e entendas', 'Sabe, pois, e entende'),  # Dn 9:25
    ('estarás encima', 'estarás em cima'),  # Dt 28:13
    ('muito semente', 'muita semente'),  # Dt 28:38
    ('nem tua boi, nem tua asno', 'nem teu boi, nem teu asno'),  # Dt 5:14
    ('nem tua peregrino', 'nem teu peregrino'),  # Dt 5:14
    ('tua serva como"', 'tua serva como tu."'),  # Dt 5:14
    ('nem também tem mais recompensa', 'nem também têm mais recompensa'),  # Ec 9:5
    ('como profetas outros', 'como profetas, outros'),  # Ef 4:11
    ('o que se se torna', 'o que se torna'),  # Ef 5:13
    ('a respeito da de Judá', 'a respeito de Judá'),  # Ed 7:14
    ('com seus suas ofertas', 'com suas ofertas'),  # Ed 7:17
    ('fazei -o', 'fazei-o'),  # Ed 7:18
    ('e ao que não as conhecerem, tu lhes ensinará', 'e aos que não as conhecerem, tu lhes ensinarás'),  # Ed 7:25
    ('que Senhor ergueu', 'que o Senhor ergueu'),  # Hb 8:2
    ('quanto a consciência', 'quanto à consciência'),  # Hb 9:9
    ('no últimos dias', 'nos últimos dias'),  # Is 2:2
    ('monte da cada do', 'monte da casa do'),  # Is 2:2
    ('veredas; Porque', 'veredas; porque'),  # Is 2:3
    ('exércitos:Eu', 'exércitos: Eu'),  # Is 44:6
    ('e escolhe aquilo', 'e escolhem aquilo'),  # Is 56:4
    ('testemunho!Se', 'testemunho! Se'),  # Is 8:20
    ('ira,diz', 'ira, diz'),  # Jr 49:37
    ('todo a sua maldade', 'toda a sua maldade'),  # Jr 51:24
    ('olhos,diz', 'olhos, diz'),  # Jr 51:24
    ('terra,diz', 'terra, diz'),  # Jr 51:25
    ('te tonarei', 'te tornarei'),  # Jr 51:25
    ('coisa,a não ser', 'coisa, a não ser'),  # Jo 10:10
    ('tudo quanto tenho dito vós', 'tudo quanto vos tenho dito'),  # Jo 14:26
    ('ouvir; E ele', 'ouvir; e ele'),  # Jo 16:13
    ('Messias(que', 'Messias (que'),  # Jo 1:41
    ('deles,e disse', 'deles, e disse'),  # Jo 20:19
    ('e aos que ao ouvirem', 'e os que a ouvirem'),  # Jo 5:25
    ('vindo,porque', 'vindo, porque'),  # Jo 7:39
    ('todas as iniquidades deles a terra inabitada', 'todas as iniquidades deles à terra inabitada'),  # Lv 16:22
    ('meu alma vos abominará', 'minha alma vos abominará'),  # Lv 26:30
    ('enquanto andam', 'enquanto andais'),  # Lc 24:17
    ('deles,cujo', 'deles, cujo'),  # Lc 24:18
    ('nela tem acontecido', 'nela têm acontecido'),  # Lc 24:18
    ('Quais?E', 'Quais? E'),  # Lc 24:19
    ('a qual foi um homem profeta', 'o qual foi um homem profeta'),  # Lc 24:19
    ('aquele que libertar a Israel', 'aquele que libertaria a Israel'),  # Lc 24:21
    ('que sou em mesmo', 'que sou eu mesmo'),  # Lc 24:39
    ('janelas dos céu', 'janelas do céu'),  # Ml 3:10
    ('Tende cuidado, com', 'Tende cuidado com'),  # Mt 7:15
    ('Deus, O que viu', 'Deus, o que viu'),  # Nm 24:4
    ('SENHOR, Porque eu vos espalhei', 'SENHOR, porque eu vos espalhei'),  # Zc 2:6
    ('ventos dos céu', 'ventos do céu'),  # Zc 2:6
    ('encima da arca, e no arca', 'em cima da arca, e na arca'),  # Êx 25:21
    ('um him de veio', 'um him de vinho'),  # Êx 29:40
]
arqs = ["data/biblia.js"] + glob.glob("3d/*biblia*.js")
for a in arqs:
    s = open(a, encoding="utf-8").read(); n0 = s
    for e, c in CORRECOES:
        s = re.sub(r"(?<![\wÀ-ÿ])" + re.escape(e) + r"(?![\wÀ-ÿ])", c, s)
    if s != n0:
        open(a, "w", encoding="utf-8").write(s); print("corrigido:", a)
