#!/bin/bash
# partes em pé → dist/shorts/ (uns 30 min + 5 de compressão; rode em segundo plano): bash v3/faz_serie.sh [partes…]
# precisa de build/lab/mix.wav, feito por: node v3/tempos.mjs && python3 v3/mixa.py build/lab/tempos.json build/lab/mix.wav
set -e; cd "$(dirname "$0")/.."; B=build/lab; S=$B/serie; mkdir -p $S dist/shorts; P=(${@:-$(node -p "require('./v3/serie.json').map(e => e.n).join(' ')")}); for n in "${P[@]}"; do rm -rf "$S/$n"; done
python3 v3/serie.py $B/mix.wav v3/voz/serie $S; node v3/rendes.mjs $S "${P[@]}"
enc() { ffmpeg -v error -y -framerate 24 -i $S/$1/%05d.jpg -i $S/s$1.wav -af loudnorm=I=-14:TP=-1.2:LRA=11 -ar 48000 -c:v libx264 -crf 21 -preset medium -tune animation -pix_fmt yuv420p -threads 2 -c:a aac -b:a 192k -shortest -movflags +faststart "dist/shorts/Só Vim de Carona - Parte $1.mp4"; }
for ((i = 0; i < ${#P[@]}; i += 2)); do enc ${P[i]} & a=$!; if [ -n "${P[i+1]}" ]; then enc ${P[i+1]}; fi; wait $a; done; ls -la dist/shorts
