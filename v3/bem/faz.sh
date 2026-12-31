#!/bin/bash
# "Agora Vai Ficar Tudo Bem" inteiro em pé e shorts → dist/ (horas; rode em segundo plano): bash v3/bem/faz.sh   (SO_MONTA=1 aproveita os quadros prontos)
# deitado para o YouTube, depois do de cima: LARGO=1 bash v3/bem/faz.sh
set -e; cd "$(dirname "$0")/../.."; export FILME=bem; B=build/lab; mkdir -p $B dist; node v3/bem/tempos.mjs
if [ -z "$SO_MONTA$LARGO" ]; then rm -rf build/q build/qp; python3 v3/bem/mixa.py; node v3/rende.mjs build/q; node v3/bem/rende_partes.mjs build/qp; fi
if [ -n "$LARGO" ]; then [ -n "$SO_MONTA" ] || { rm -rf build/ql; node v3/rende.mjs build/ql; }; fi
V="-c:v libx264 -preset medium -tune animation -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart"
if [ -n "$LARGO" ]; then ffmpeg -v error -y -framerate 24 -i build/ql/%05d.jpg -i $B/bem.wav -crf ${CRF:-22} $V -shortest "dist/Agora Vai Ficar Tudo Bem - deitado.mp4"; exit; fi
ffmpeg -v error -y -framerate 24 -i build/q/%05d.jpg -i $B/bem.wav -crf ${CRF:-26} $V -shortest "dist/Agora Vai Ficar Tudo Bem.mp4"
python3 - <<'P'
import json, os, math
T = json.load(open('build/lab/tempos_bem.json')); os.makedirs('build/lista', exist_ok=True)
for k, p in enumerate(T['PARTES'], 1):
    q = lambda t: sorted(f'build/qp/p{k:02d}{t}/' + f for f in os.listdir(f'build/qp/p{k:02d}{t}')); L = q('g') + (q('x') if p['dx'] else []) + [f'build/q/{i:05d}.jpg' for i in range(math.ceil(p['a'] * 24 - 1e-6), math.ceil(p['b'] * 24 - 1e-6))] + q('f')
    d = f'build/lista/p{k:02d}'; os.makedirs(d, exist_ok=True); [os.remove(f'{d}/{x}') for x in os.listdir(d)]; [os.symlink(os.path.abspath(f), f'{d}/{i:05d}.jpg') for i, f in enumerate(L)]; print(k, len(L), round(len(L) / 24, 2))
P
ls build/lista | tr -d p | xargs -P 2 -I{} ffmpeg -v error -y -framerate 24 -i build/lista/p{}/%05d.jpg -i $B/bem_p{}.wav -crf ${CRF:-26} $V "dist/Agora Vai Ficar Tudo Bem - Parte {}.mp4"
ls -la dist
