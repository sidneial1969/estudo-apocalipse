#!/usr/bin/env python3
"""
Gera os áudios do estudo "Apocalipse: Revelações de Esperança" com as vozes clonadas no ElevenLabs.

Uso no Terminal do Mac:
  python3 gerar_audios.py --licao 1     -> só a Lição 1 (teste)
  python3 gerar_audios.py --tudo        -> apresentação + as 21 lições
  python3 gerar_audios.py --licao 3 5   -> lições escolhidas
  python3 gerar_audios.py --trecho L04-P05-a   -> refaz só os trechos indicados (grava por cima do antigo)

A chave da API é pedida na hora (não aparece na tela) e não fica gravada em lugar nenhum.
Os arquivos vão para a pasta "audios-apocalipse" na Mesa (Desktop).
Se parar no meio (internet, créditos), é só rodar de novo: ele pula o que já foi gerado.
"""
import argparse, getpass, json, os, subprocess, sys, tempfile, time, zipfile

# ----------------- AJUSTES -----------------
VOZ_1 = "Sidnei"          # nome da voz no ElevenLabs
VOZ_2 = "Denise"          # nome da outra voz
MODO = "A"                # A = Sidnei lê perguntas, Denise lê comentários
                          # B = lições ímpares Sidnei, pares Denise
                          # C = perguntas ímpares Sidnei, pares Denise (comentário com a mesma voz da pergunta)
MODELO = "eleven_multilingual_v2"
FORMATO = "mp3_44100_64"  # bom para voz e leve para o celular
AJUSTES_VOZ = {"stability": 0.5, "similarity_boost": 0.8, "style": 0.0, "use_speaker_boost": True}
ROTEIRO_URL = "https://sidneial1969.github.io/estudo-apocalipse/audio/roteiro.json"
PASTA = os.path.expanduser("~/Desktop/audios-apocalipse")
# -------------------------------------------

API = "https://api.elevenlabs.io/v1"

def voz_do_trecho(t):
    papel, licao, q = t["papel"], t.get("licao", 0), t.get("q") or 0
    if MODO == "B":
        return VOZ_1 if licao in (0,) or licao % 2 == 1 else VOZ_2
    if MODO == "C":
        if papel in ("pergunta", "itens", "comentario"):
            return VOZ_1 if q % 2 == 1 else VOZ_2
        return VOZ_2 if papel == "compromisso" else VOZ_1
    # Modo A
    return VOZ_2 if papel in ("comentario", "compromisso") else VOZ_1

def curl(args, chave, entrada=None):
    """Chama a API pelo curl do Mac (a chave vai pela entrada padrão, não aparece na lista de processos)."""
    cab = f"xi-api-key: {chave}\n"
    cmd = ["curl", "-sS", "-H", "@-", "-w", "\n%{http_code}"] + args
    if entrada is not None:
        with tempfile.NamedTemporaryFile("w", suffix=".json", delete=False, encoding="utf-8") as f:
            json.dump(entrada, f, ensure_ascii=False); corpo = f.name
        cmd += ["-H", "Content-Type: application/json", "--data-binary", "@" + corpo]
    try:
        r = subprocess.run(cmd, input=cab.encode(), capture_output=True)
    finally:
        if entrada is not None: os.unlink(corpo)
    return r

def listar_vozes(chave):
    r = curl([API + "/voices"], chave)
    txt = r.stdout.decode("utf-8", "replace"); corpo, _, cod = txt.rpartition("\n")
    if cod != "200":
        sys.exit(f"\n❌ Não consegui acessar o ElevenLabs (código {cod}). Confira a chave e se ela tem 'Voices: Read'.\n{corpo[:300]}")
    vozes = {v["name"].strip().lower(): v["voice_id"] for v in json.loads(corpo)["voices"]}
    ids = {}
    for nome in (VOZ_1, VOZ_2):
        achou = vozes.get(nome.lower()) or next((i for n, i in vozes.items() if n.startswith(nome.lower())), None)
        if not achou: sys.exit(f"\n❌ Não achei a voz '{nome}' na sua conta. Vozes encontradas: {', '.join(vozes) or 'nenhuma'}")
        ids[nome] = achou
    return ids

def gerar(trecho, voz_id, destino, chave, anterior, seguinte):
    corpo = {"text": trecho["texto"], "model_id": MODELO, "voice_settings": AJUSTES_VOZ}
    if anterior: corpo["previous_text"] = anterior
    if seguinte: corpo["next_text"] = seguinte
    tmp = destino + ".parcial"
    for tentativa in range(5):
        r = curl([f"{API}/text-to-speech/{voz_id}?output_format={FORMATO}", "-o", tmp], chave, corpo)
        cod = r.stdout.decode().strip().splitlines()[-1] if r.stdout else "000"
        if cod == "200" and os.path.getsize(tmp) > 1000:
            os.replace(tmp, destino); return True
        erro = ""
        if os.path.exists(tmp):
            with open(tmp, "rb") as f: erro = f.read(400).decode("utf-8", "replace")
            os.unlink(tmp)
        if cod == "401" or "quota_exceeded" in erro or "credits" in erro.lower():
            sys.exit(f"\n⛔ Parou: {erro or 'chave sem permissão'}\n   (Provavelmente acabaram os créditos. O que já foi gerado está salvo; rode de novo depois.)")
        espera = 5 * (tentativa + 1)
        print(f"   … tentativa {tentativa+1} falhou (código {cod}). Tentando de novo em {espera}s.")
        time.sleep(espera)
    print(f"   ⚠️  Não consegui gerar {trecho['id']}. Pulei; rode de novo depois.")
    return False

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--licao", type=int, nargs="+", help="número(s) da lição")
    ap.add_argument("--tudo", action="store_true", help="apresentação + todas as lições")
    ap.add_argument("--apresentacao", action="store_true")
    ap.add_argument("--trecho", nargs="+", help="código(s) do trecho, ex.: L04-P05-a (refaz mesmo que já exista)")
    a = ap.parse_args()
    if not (a.licao or a.tudo or a.apresentacao or a.trecho):
        ap.print_help(); sys.exit("\nExemplo de teste:  python3 gerar_audios.py --licao 1")

    print("📥 Baixando o roteiro do estudo…")
    r = subprocess.run(["curl", "-sSfL", ROTEIRO_URL], capture_output=True)
    if r.returncode: sys.exit("❌ Não consegui baixar o roteiro. Confira a internet.")
    roteiro = json.loads(r.stdout.decode("utf-8"))
    sel = [t for t in roteiro if a.tudo or (a.licao and t["licao"] in a.licao) or (a.apresentacao and t["licao"] == 0)
           or (a.trecho and t["id"] in a.trecho)]
    if a.trecho:
        nao = [c for c in a.trecho if c not in {t["id"] for t in roteiro}]
        if nao: sys.exit(f"❌ Trecho não encontrado no roteiro: {', '.join(nao)}")
        for t in sel: print(f"   {t['id']}: {t['texto']}")

    os.makedirs(PASTA, exist_ok=True)
    if a.trecho:   # refazer: apaga a versão antiga desses trechos
        for t in sel:
            arq = os.path.join(PASTA, t["id"] + ".mp3")
            if os.path.exists(arq): os.replace(arq, arq + ".antigo")
    faltam = [t for t in sel if not os.path.exists(os.path.join(PASTA, t["id"] + ".mp3"))]
    chars = sum(len(t["texto"]) for t in faltam)
    print(f"\n🎙️  {len(sel)} trechos escolhidos · {len(sel)-len(faltam)} já prontos · {len(faltam)} a gerar")
    print(f"   Vai gastar cerca de {chars:,} créditos.".replace(",", "."))
    print(f"   Modo {MODO}: {VOZ_1} e {VOZ_2}.  Pasta: {PASTA}")
    if not faltam:
        print("\n✅ Nada a gerar."); empacotar(sel, "trechos-refeitos" if a.trecho else None); return

    chave = os.environ.get("ELEVEN_API_KEY") or getpass.getpass("\n🔑 Cole a chave da API do ElevenLabs e tecle Enter (ela não aparece na tela): ").strip()
    ids = listar_vozes(chave)
    print(f"   Vozes encontradas: {VOZ_1} e {VOZ_2} ✓")
    if input("\nComeçar? (s/n) ").strip().lower() not in ("s", "sim", "y"): return

    pos = {t["id"]: i for i, t in enumerate(roteiro)}
    for k, t in enumerate(faltam, 1):
        voz = voz_do_trecho(t); i = pos[t["id"]]
        ant = roteiro[i-1]["texto"][-300:] if i > 0 and voz_do_trecho(roteiro[i-1]) == voz else ""
        seg = roteiro[i+1]["texto"][:300] if i+1 < len(roteiro) and voz_do_trecho(roteiro[i+1]) == voz else ""
        print(f"[{k}/{len(faltam)}] {t['id']}  ({voz})")
        gerar(t, ids[voz], os.path.join(PASTA, t["id"] + ".mp3"), chave, ant, seg)
    print("\n✅ Terminado!")
    empacotar(sel, "trechos-refeitos" if a.trecho else None)

def empacotar(sel, nome_unico=None):
    """Junta os MP3 em um .zip por lição, na pasta 'para-enviar', prontos para mandar ao Claude."""
    saida = os.path.join(PASTA, "para-enviar"); os.makedirs(saida, exist_ok=True)
    if nome_unico:
        with zipfile.ZipFile(os.path.join(saida, nome_unico + ".zip"), "w", zipfile.ZIP_STORED) as z:
            for t in sel:
                arq = os.path.join(PASTA, t["id"] + ".mp3")
                if os.path.exists(arq): z.write(arq, os.path.basename(arq))
        print(f"📦 Pronto para enviar: {os.path.join(saida, nome_unico + '.zip')}")
        subprocess.run(["open", saida]); return
    grupos = {}
    for t in sel:
        arq = os.path.join(PASTA, t["id"] + ".mp3")
        if os.path.exists(arq): grupos.setdefault(t["licao"], []).append(arq)
    for licao, arqs in sorted(grupos.items()):
        nome = "apresentacao" if licao == 0 else f"licao-{licao:02d}"
        with zipfile.ZipFile(os.path.join(saida, nome + ".zip"), "w", zipfile.ZIP_STORED) as z:
            for arq in arqs: z.write(arq, os.path.basename(arq))
    print(f"📦 Arquivos .zip prontos para enviar em: {saida}")
    subprocess.run(["open", saida])

if __name__ == "__main__":
    main()
