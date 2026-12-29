// Renderiza o filme quadro a quadro (um MP4 por plano, em paralelo) e junta com a trilha.
// node tools/render.mjs [id-do-plano ...]   sem argumentos: só o que ainda falta
import { createRequire } from 'module'; import { spawn, execFileSync } from 'child_process'; import { mkdirSync, existsSync, rmSync, renameSync, writeFileSync } from 'fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright'), FPS = 24, dir = 'build/planos2', L = +(process.env.LARG || 1280), A = L * 9 / 16, W = +(process.env.JOBS || 4); mkdirSync(dir, { recursive: true });
const abre = async () => { const b = await chromium.launch(), p = await b.newPage({ viewport: { width: L, height: A } }); p.on('pageerror', e => { console.log('ERRO', e.message); process.exitCode = 1; }); await p.goto('file://' + process.cwd() + '/dist/index.html?render&w=' + L + '&h=' + A + '&esc=' + (process.env.ESC || .7)); await p.waitForFunction('window.pronto', null, { timeout: 180000 }); await p.evaluate('window.SUBQ=' + (process.env.SUBQ || 3)); return [b, p]; };
for (const id of process.argv.slice(2)) rmSync(`${dir}/${id}.mp4`, { force: true });
const [b0, p0] = await abre(), P = await p0.evaluate('PLANOS'), DUR = await p0.evaluate('DURACAO'), T = Math.floor(DUR * FPS), ini = P.map(p => Math.ceil(p.t0 * FPS - 1e-6)); ini.push(T);
const fila = P.map((p, i) => ({ id: p.id, a: ini[i], z: ini[i + 1] })).filter(p => !existsSync(`${dir}/${p.id}.mp4`)); console.log('planos a renderizar:', fila.length); let feitos = 0; const total = fila.reduce((s, p) => s + p.z - p.a, 0), t0 = Date.now();
await Promise.all(Array.from({ length: Math.min(W, fila.length) }, async (_, w) => {
  const [b, p] = w ? await abre() : [b0, p0];
  for (let q; (q = fila.shift());) {
    const tmp = `${dir}/_${q.id}.mp4`, ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', FPS, '-i', '-', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-threads', '1', '-r', FPS, '-colorspace', 'smpte170m', tmp], { stdio: ['pipe', 'inherit', 'inherit'] }), fim = new Promise((s, n) => ff.on('close', c => c ? n(new Error('ffmpeg ' + c)) : s()));
    for (let f = q.a; f < q.z; f++) { await p.evaluate(t => pinta(t), f / FPS); const j = await p.screenshot({ type: 'jpeg', quality: 95 }); if (!ff.stdin.write(j)) await new Promise(s => ff.stdin.once('drain', s)); feitos++; }
    ff.stdin.end(); await fim; renameSync(tmp, `${dir}/${q.id}.mp4`); const s = (Date.now() - t0) / 1000; console.log(q.id, `${feitos}/${total}`, `resta ~${Math.round(s / feitos * (total - feitos) / 60)} min`);
  } await b.close();
})); if (!P.length) await b0.close();
writeFileSync('build/lista.txt', P.map(p => `file 'planos2/${p.id}.mp4'`).join('\n')); execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', 'build/lista.txt', '-i', 'build/trilha.m4a', '-map', '0:v', '-map', '1:a', '-c', 'copy', '-movflags', '+faststart', 'dist/gt-do-guidao.mp4']); console.log('pronto: dist/gt-do-guidao.mp4'); process.exit(process.exitCode || 0);
