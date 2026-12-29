import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync, copyFileSync, existsSync } from 'fs';
mkdirSync('dist', { recursive: true }); const b = await build({ entryPoints: ['src/main.js'], bundle: true, write: false, minify: true, format: 'iife', charset: 'utf8', loader: { '.json': 'json' } });
const f = (n, p, wg) => `@font-face{font-family:"${n}";font-weight:${wg};src:url(data:font/woff2;base64,${r('node_modules/@fontsource/' + p).toString('base64')}) format("woff2")}`;
const css = f('Bowlby One', 'bowlby-one/files/bowlby-one-latin-400-normal.woff2', 400) + f('Barlow Condensed', 'barlow-condensed/files/barlow-condensed-latin-600-normal.woff2', 600) + f('Barlow Condensed', 'barlow-condensed/files/barlow-condensed-latin-700-normal.woff2', 700) + r('src/estilo.css', 'utf8');
w('dist/filme.js', b.outputFiles[0].text.replaceAll('</script', '<\\/script'));
w('dist/index.html', `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><title>GT do Guidão</title>
<meta name="claude:search" content="Curta de animação 3D em cel-shading, de cinco minutos, com visual de jogo de mundo aberto: relógio, dinheiro, radar e estrelas de perigo na tela. Aperte tocar para assistir; dá para pausar e avançar. Comédia em português sobre um encontro que dá errado.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style></head><body>
<div id="palco"><canvas id="cena"></canvas><div id="hud"></div></div>
<div id="ui" class="on"><div id="capa"><button id="play" hidden>Assistir</button><p id="carregando">Esculpindo os personagens…</p></div><div id="ctl"><button id="pp"></button><input id="pos" type="range" min="0" step="0.05" value="0" aria-label="Posição"><span id="rel"></span><button id="tela" aria-label="Tela cheia"><svg viewBox="0 0 24 24"><path d="M3 3h7v3H6v4H3zM14 3h7v7h-3V6h-4zM3 14h3v4h4v3H3zM18 14h3v7h-7v-3h4z"/></svg></button></div></div>
<audio id="som" src="trilha.mp3" preload="auto"></audio><script src="filme.js"></script></body></html>`);
if (existsSync('build/trilha.mp3')) copyFileSync('build/trilha.mp3', 'dist/trilha.mp3'); console.log('dist ok', (b.outputFiles[0].text.length / 1e6).toFixed(2) + ' MB');
