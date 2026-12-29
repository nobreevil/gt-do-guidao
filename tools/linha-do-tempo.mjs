import { writeFileSync, mkdirSync } from 'fs'; import { EVENTOS, DURACAO, PLANOS } from '../src/roteiro.js';
mkdirSync('build', { recursive: true }); writeFileSync('build/linha.json', JSON.stringify({ dur: DURACAO, ...EVENTOS, lines: EVENTOS.lines.map(({ t, id, dur }) => ({ t, id, dur })) }));
for (let i = 1; i < EVENTOS.lines.length; i++) { const a = EVENTOS.lines[i - 1], b = EVENTOS.lines[i]; if (a.t + a.dur > b.t) console.log('sobreposição', a.id, b.id, (a.t + a.dur - b.t).toFixed(2)); }
console.log('duração', DURACAO.toFixed(1), 'planos', PLANOS.length);
