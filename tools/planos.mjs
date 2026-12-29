// lista: node tools/planos.mjs
import { build } from 'esbuild'; const b = await build({ entryPoints: ['src/roteiro.js'], bundle: true, write: false, format: 'esm', loader: { '.json': 'json' } }); const m = await import('data:text/javascript;base64,' + Buffer.from(b.outputFiles[0].text).toString('base64')); console.log(m.PLANOS.map((p, i) => `${i}:${p.id}@${p.t0.toFixed(1)}+${p.dur}`).join(' '));
