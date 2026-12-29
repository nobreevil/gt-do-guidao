# GT do Guidão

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
