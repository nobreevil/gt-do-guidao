// Ordem do filme e tempos. O plano dura até a fala acabar, até uma palavra (ate) ou o tempo dado em d. Falas em sequência: diz: ['b02'] começa quando a anterior acaba; [id, t] começa em t.
import { VOZ, voz, instante } from './base.js'; import * as N1 from './ato1.js'; import * as N2 from './ato2.js'; import * as N3 from './ato3.js';
const T = [
  [N1.P1, 'Ele prometeu pra mãe que *tudo ia ficar bem*', 'Foi aí que ele *se corrompeu*'],
  [N1.P2, 'Um cara armado com uma *PEDRA*', 'Ele *nem perguntou* o nome dela'],
  [N1.P3, 'O PM e a *patricinha da PUC*', 'Era bom demais *pra ser verdade*'],
  [N2.P4, 'Ele tirou do *remédio da mãe* pra comprar isso', '*NAMORADO?!*'],
  [N2.P5, 'A *pior* decisão da vida dele', 'Pra salvar a mãe, ele foi pro *pior batalhão do Rio*'],
  [N2.P6, 'Policial ou *bandido?*', 'O trato está *fechado*'],
  [N3.P7, 'O que tem atrás da *porta trancada?*', 'Ele se rendeu. Mas o BOPE *tá chegando*'],
  [N3.P8, '*Cem mil* pra ficar calado', 'Lembre-se *disso*'],
  [N3.P9, 'Ela voltou. E trouxe uma *notícia*', 'A guerra levou *a única pessoa* que ele queria salvar'],
  [N3.P10, 'A última *subida*', 'E você, teria *aceitado o dinheiro?*'] ];
export const PLANOS = [], FALAS = [], PARTES = [], SEM = []; let t = 0, pend = 0; const ids = new Set();
for (const [L, gancho, final] of T) { const a = t, flash = L.flash; for (const p of L) { if (ids.has(p.id)) throw Error('id repetido ' + p.id); ids.add(p.id); p.t0 = t; for (const z of p.diz) { const [id, em, o] = Array.isArray(z) ? z : [z, 0]; if (!VOZ[id]) throw Error(p.id + ' sem voz ' + id); const f = { id, quem: VOZ[id].q[0], t: Math.max(t + (em || .15), pend + (em ? 0 : .22)), ...o }; f.em = [p.id, f.t - t]; FALAS.push(f); pend = f.t + VOZ[id].d; }
    const acha = w => { for (const f of FALAS.filter(f => f.t + VOZ[f.id].d > t - .01).concat(FALAS.slice(-1))) { const k = instante(VOZ[f.id], w); if (k !== null) return f.t + k - t; } throw Error(p.id + ' sem a palavra ' + w); };
    if (p.ate) p.d = Math.max(.7, acha(p.ate) - .06); p.d ??= +(pend - t + (p.sobra ?? .25)).toFixed(3); p.d = Math.round(p.d * 24) / 24; if (!(p.d > .3)) throw Error(p.id + ' curto ' + p.d);
    const q = w => typeof w === 'string' ? Math.max(0, acha(w)) : w; for (const k of ['est', 'din', 'vida']) p[k]?.forEach(e => e[0] = q(e[0])); for (const g of Object.values(p.gente)) g.rosto?.forEach(e => e[0] = q(e[0])); p.cam.cortes?.forEach(e => { if (typeof e[0] === 'string') e[0] = Math.min(.95, Math.max(0, acha(e[0]) - .06) / p.d); }); p.em = Object.fromEntries((p.marca_ || []).map(w => [w, q(w)]));
    t += p.d; PLANOS.push(p); } if (pend > t + .02) throw Error('fala cortada no fim da parte: ' + gancho + ' ' + (pend - t)); PARTES.push({ a, b: t, gancho, final, flash, dg: 2.6, df: 2.8 }); }
FALAS.sort((a, b) => a.t - b.t); for (const p of PLANOS) for (const [n, g] of Object.entries(p.gente)) { const q = voz(n); g.F?.splice(0); (g.F ||= []).push(...FALAS.filter(f => f.quem === q && !f.tel && !g.calado && f.t < p.t0 + p.d && f.t + VOZ[f.id].d > p.t0).map(f => [f.t - p.t0, f.t - p.t0 + VOZ[f.id].d, f.id])); }
for (const id in VOZ) if (!FALAS.some(f => f.id === id)) SEM.push(id);
