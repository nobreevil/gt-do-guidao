# vídeos da página de downloads, em duas passadas, a partir dos quadros já renderizados em build/lab
# limites da página: 32 MB por parte (anexo) e 256 MB para o resto (filme em pedaços + capas + prévia)
cd "$(dirname "$0")/.."; mkdir -p dist/final dist/previa
g(){ # quadros som saida MB fios
  local d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $2) L=build/lab/pass-$(basename $3 .mp4); local k=$(python3 -c "print(int($4*8e3/$d-265))")
  local V="-vf scale=out_color_matrix=bt709:out_range=tv -c:v libx264 -preset slow -tune animation -pix_fmt yuv420p -profile:v high -g 96 -b:v ${k}k -threads $5 -color_primaries bt709 -color_trc bt709 -colorspace bt709 -passlogfile $L"
  ffmpeg -v error -y -framerate 24 -i $1/%05d.jpg $V -pass 1 -an -f null - && ffmpeg -v error -y -framerate 24 -i $1/%05d.jpg -i $2 $V -pass 2 -af loudnorm=I=-14:TP=-1.2:LRA=11 -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart $3; echo "$3 ${k}k $(stat -c %s $3)"; }
D=dist/final/so-vim-de-carona
[ "$1" = filme ] || Q=${SQ:-build/lab/serie}; for p in ${PARTES:-1,2 3,4 5,6 7,8}; do for n in ${p//,/ }; do g $Q/$n ${SW:-$Q}/s$n.wav $D-parte-$n.mp4 32.6 2 & done; wait; done
[ "$1" = partes ] || g build/lab/q2 build/lab/mix.wav $D-filme-completo.mp4 195 4
[ "$1" = partes ] || ffmpeg -v error -y -i $D-filme-completo.mp4 -vf scale=854:-2 -c:v libx264 -crf 29 -maxrate 420k -bufsize 1600k -preset medium -c:a aac -b:a 96k -movflags +faststart dist/previa/p0.mp4
echo tudo ok
