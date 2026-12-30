#!/bin/bash
# filme deitado completo → dist/<nome>.mp4 (uns 35 min; rode em segundo plano): bash v3/faz_filme.sh "Nome do arquivo"
set -e; cd "$(dirname "$0")/.."; B=build/lab; mkdir -p $B dist; rm -rf $B/quadros
node v3/tempos.mjs; python3 v3/mixa.py $B/tempos.json $B/mix.wav; node v3/rende.mjs $B/quadros
ffmpeg -v error -y -framerate 24 -i $B/quadros/%05d.jpg -i $B/mix.wav -c:v libx264 -crf 27 -preset medium -tune animation -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "dist/${1:-filme}.mp4"
ls -la "dist/${1:-filme}.mp4"
