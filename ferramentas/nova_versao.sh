#!/bin/sh
# Marca uma nova versão do site (cache dos arquivos + aviso "Atualizar" para quem está com o app aberto)
cd "$(dirname "$0")/.." || exit 1
V=$(TZ=America/Cuiaba date +%Y%m%d%H%M)
sed -i "s/?v=[0-9]\{12\}/?v=$V/g" index.html admin.html
sed -i "s/apoc-[0-9]\{12\}/apoc-$V/" sw.js
printf '{"v":"%s"}\n' "$V" > versao.json
echo "versão $V"
