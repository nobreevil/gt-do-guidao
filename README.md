# Só Vim de Carona

**Vai mexer no projeto ou fazer um vídeo novo? Comece pelo [`AGENTS.md`](AGENTS.md):** regras, estilo visual e de animação, erros já cometidos, lista de revisão e passo a passo.

![Estilo do filme](v3/referencia/estilo.jpg)

Curta de animação 3D (7 min 17 s, 1080p, 24 qps) em cel shading, com relógio, dinheiro e estrelas de perigo na tela. A versão atual fica em `v3/`.

## Como gerar a versão atual

```bash
npm install
pip install numpy scipy                                  # ffmpeg também é necessário
node v3/rende.mjs build/lab/q                            # quadros em JPEG (cerca de meia hora)
node v3/tempos.mjs                                       # tempos dos planos e das falas
python3 v3/mixa.py build/lab/tempos.json build/lab/mix.wav   # vozes, "piii", música e efeitos
ffmpeg -framerate 24 -i build/lab/q/%05d.jpg -i build/lab/mix.wav -c:v libx264 -crf 21 -preset slow -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart dist/so-vim-de-carona.mp4
```

`LIMPO=1 node v3/olha.mjs folha.jpg 4 <planos>` gera uma folha de contato; `node v3/varre.mjs 10` procura partes do corpo atravessando outras.

| Arquivo | O que tem |
| --- | --- |
| `v3/ato1.js`, `ato2.js`, `cenas.js`, `ato3.js` | Os planos: falas, câmera, gestos, estrelas e dinheiro |
| `v3/roteiro.js` | Ordem da montagem |
| `v3/gestos.js`, `atua.js` | Gestos, apoio dos pés, contato e inércia |
| `v3/lugares.js`, `carro.js`, `coisas.js` | Cenários, carros e objetos |
| `v3/voz/falas.json` | Texto das falas e trechos com "piii" (`pi`) |

Corpos e roupas: MakeHuman (CC0). Movimento capturado: CMU Motion Capture Database. Vozes, música e efeitos: ElevenLabs.

# Versão anterior (v2): não usar, só histórico

Curta de animação 3D estilizada (5 min), com simulação de movimento, física e iluminação de cinema, com visual de jogo de mundo aberto: relógio, dinheiro, radar, vida e cinco estrelas de perigo que sobem e descem com a história. Tudo é gerado por código: personagens, cenários, encenação, HUD, trilha e efeitos. As vozes são sintéticas (ElevenLabs).

## Como gerar

```bash
npm install
pip install numpy scipy      # ffmpeg também é necessário
npm run audio                # linha do tempo + trilha, efeitos e vozes
npm run build                # dist/index.html (player interativo)
npm run render               # dist/gt-do-guidao.mp4 (precisa do Playwright com Chromium)
```

`npm run render -- <plano>` refaz só um plano. `node tools/quadros.mjs folha.jpg --planos 0 6` gera uma folha de contato em `build/`. `node tools/audita.mjs` procura saltos de movimento em todos os planos. `SUBQ`, `ESC`, `LARG` e `JOBS` controlam qualidade e velocidade do render.

## Onde mexer

| Arquivo | O que tem |
| --- | --- |
| `src/roteiro.js` | Os 44 planos: duração, falas, estrelas, dinheiro, relógio, sons, câmera e atuação |
| `src/hud.js`, `src/estilo.css` | HUD |
| `src/elenco.js`, `src/personagem.js` | Personagens, poses e expressões |
| `src/cenario.js`, `src/carro.js` | Cenários e carros |
| `src/motor.js` | Luz, adereços, partículas e simulação de cada plano (passo de 1/192 s) |
| `src/fisica.js` | Corpos rígidos e bonecos articulados (Rapier) |
| `src/atuacao.js` | Gestos por fala e formas da boca |
| `src/toon.js`, `src/lente.js` | Materiais; câmera, reflexo no chão, foco, desfoque de movimento e cor |
| `tools/trilha.py` | Músicas, efeitos e mixagem |
| `assets/voz`, `src/falas.json` | Vozes, legendas e movimento da boca |

`node v3/fura.mjs [quadros por segundo] [planos…]` acusa osso de personagem cruzando parede, muro, móvel ou carro. Volante, assento e mão pousada aparecem na lista e são contatos esperados.

Gestos de conversa (`prosa`) usam braços gravados (CMU); os demais passam por uma mola (`inercia`), e o tronco se antecipa às mãos (`ensaia`). Planos de luta em `FIRME` ficam sem mola.

## Série em pé (YouTube Shorts)

`v3/serie.json` divide o filme em 8 partes, com gancho, trechos e final de cada uma. `v3/pe.js` refaz o enquadramento em 9:16 em volta de quem importa e `v3/serie.js` desenha gancho, legenda curta e a chamada da próxima parte.

`bash v3/faz_serie.sh` faz tudo (som, quadros e .mp4) e `node v3/olhas.mjs folha.jpg 10 1:0-68:20` gera a folha de contato.

## Página de downloads

`python3 v3/site/monta.py` junta em `dist/site` os vídeos (`bash v3/faz_hq.sh`, em `dist/final`), as capas (`node v3/thumbs.mjs dist/capas`) e os textos de `v3/site/index.html` (título, descrição e tags de cada vídeo).
