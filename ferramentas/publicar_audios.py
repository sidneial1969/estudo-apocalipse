# python3 ferramentas/publicar_audios.py <pasta-ou-zip> [...]  -> copia os MP3 para audio/ e atualiza audio/lista.json
import json, os, shutil, sys, zipfile, time
raiz = os.path.join(os.path.dirname(__file__), "..")
destino = os.path.join(raiz, "audio")
validos = {t["id"] for t in json.load(open(os.path.join(destino, "roteiro.json")))}
for origem in sys.argv[1:]:
    if origem.endswith(".zip"):
        with zipfile.ZipFile(origem) as z:
            for n in z.namelist():
                b = os.path.basename(n)
                if b.endswith(".mp3") and b[:-4] in validos:
                    with z.open(n) as f, open(os.path.join(destino, b), "wb") as o: shutil.copyfileobj(f, o)
    else:
        for b in os.listdir(origem):
            if b.endswith(".mp3") and b[:-4] in validos: shutil.copy(os.path.join(origem, b), os.path.join(destino, b))
ids = sorted(b[:-4] for b in os.listdir(destino) if b.endswith(".mp3") and b[:-4] in validos)
json.dump({"versao": time.strftime("%Y%m%d%H%M"), "ids": ids}, open(os.path.join(destino, "lista.json"), "w"))
print(len(ids), "áudios publicados de", len(validos))
