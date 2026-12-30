// Ordem do filme, tempos (o plano dura até a fala acabar) e o gancho e o final de cada parte.
import { VOZ, voz } from './base.js'; import { P1, P2, P3 } from './parte1.js'; import { P4, P5, P6 } from './parte2.js'; import { P7, P8, P9, P10 } from './parte3.js';
const T = [
  [P1, 'Ele prometeu que *tudo* ia ficar bem', 'Foi assim que tudo *começou a dar errado*'],
  [P2, 'Um cara armado com uma *PEDRA*', 'Ela sumiu. E ele *nem sabe o nome*'],
  [P3, 'O soldado e a *menina rica*', 'Era bom demais *pra ser verdade*'],
  [P4, 'Ele trocou o *remédio da mãe* por isso', '"Eu tenho *namorado*"'],
  [P5, 'A *pior* decisão da vida dele', 'Pra pagar a cirurgia, ele foi pro *pior lugar da cidade*'],
  [P6, 'Policial ou *bandido?*', 'O trato está *fechado*'],
  [P7, 'O que tem atrás da *porta trancada?*', 'Ele se rendeu. Mas os Sombras *estão chegando*'],
  [P8, '*Cem mil reais* pra ficar calado', 'Guarda *essa frase*'],
  [P9, 'Ela voltou. E trouxe uma *notícia*', 'A guerra levou *a única pessoa* que ele queria salvar'],
  [P10, 'A última *subida*', 'E você, teria *aceitado o dinheiro?*'] ];
export const PLANOS = [], FALAS = [], PARTES = []; let t = 0, pend = 0;
for (const [L, gancho, final] of T) { const a = t, flash = L.flash; for (const p of L) { p.t0 = t; for (const [id, em, o] of p.diz) { const f = { id, quem: VOZ[id].q[0], t: t + em, em: [p.id, em], ...o }; FALAS.push(f); pend = Math.max(pend, f.t + VOZ[id].d); } p.d ??= +(pend - t + (p.sobra ?? .25)).toFixed(3); p.d = Math.round(p.d * 24) / 24; if (!(p.d > .3)) throw Error(p.id + ' curto ' + p.d); t += p.d; PLANOS.push(p); } if (pend > t + .02) throw Error('fala cortada no fim da parte: ' + gancho + ' ' + (pend - t)); PARTES.push({ a, b: t, gancho, final, flash, dg: 2.6, df: 2.8 }); }
FALAS.sort((a, b) => a.t - b.t); for (const p of PLANOS) for (const [n, g] of Object.entries(p.gente)) { const q = voz(n); g.F = FALAS.filter(f => f.quem === q && !f.tel && f.t < p.t0 + p.d && f.t + VOZ[f.id].d > p.t0).map(f => [f.t - p.t0, f.t - p.t0 + VOZ[f.id].d, f.id]); }
