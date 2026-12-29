// Atuação: gesto por trecho de fala ([segundo, gesto, mão]) e formato da boca a partir do texto.
export const GESTO = {
  n3: [[.2, 'conta', 'L']], n5: [[0, 'cabeca', 'R']],
  a1: [[.1, 'para'], [1.0, 'peito', 'R']], a2: [[0, 'para']], a7: [[0, 'para'], [.8, 'ombros']], a8: [[0, 'ombros'], [1.6, 'peito', 'R'], [3.0, 'abre']], b4: [[0, 'aponta', 'L']], b5: [[0, 'aponta', 'L'], [1.4, 'punho', 'L']],
  p1: [[0, 'ombros'], [1.5, 'conta', 'R'], [2.6, 'abre'], [4.0, 'comemora'], [4.7, 'nada']],
  m1: [[.1, 'oferece', 'R'], [2.6, 'peito', 'R'], [3.8, 'tchau', 'R']], m2: [[0, 'chama', 'L']], m3: [[0, 'punho', 'L']],
  g1: [[0, 'nada'], [2.6, 'oferece', 'L'], [4.4, 'chama', 'L'], [6.2, 'peito', 'L']], g2: [[.2, 'avisa', 'R']], g3: [[0, 'nada']], g4: [[.5, 'aponta', 'R']], g5: [[0, 'abre'], [1.3, 'nada']], g7: [[0, 'punho', 'R']], g8: [[0, 'ombros']], g10: [[1.2, 'joia', 'R']],
  g11: [[0, 'nada'], [2.4, 'avisa', 'L'], [4.6, 'corta', 'L'], [6.0, 'abre', 'L']],
  f1: [[.0, 'peito', 'R'], [1.6, 'nada']], f2: [[0, 'nada']], f3: [[0, 'chama', 'R']], f4: [[.1, 'aponta', 'R']],
  r1: [[.2, 'avisa', 'L'], [2.2, 'conta', 'L']], r2: [[.1, 'oferece', 'L'], [2.0, 'aponta', 'L']],
  c1: [[.1, 'oferece', 'L']], c2: [[.4, 'comemora', 'L']], c3: [[.1, 'aponta', 'R'], [1.7, 'corta', 'R']], c4: [[0, 'aponta', 'L']], c5: [[0, 'para']],
};
const F = { a: [1.12, .10, 0], á: [1.15, .1, 0], ã: [.95, .05, .1], â: [.95, .1, 0], e: [.72, .5, 0], é: [.9, .42, 0], ê: [.7, .45, 0], i: [.45, .75, 0], í: [.48, .75, 0], o: [.85, -.2, .75], ó: [1.0, -.15, .55], ô: [.8, -.2, .8], õ: [.75, -.2, .75], u: [.45, -.4, 1], ú: [.45, -.4, 1], m: [.04, 0, .12], b: [.05, 0, .12], p: [.05, 0, .12], f: [.22, .25, 0], v: [.22, .25, 0], l: [.6, .2, 0], r: [.6, .1, .2], s: [.35, .5, 0], t: [.45, .3, 0], d: [.45, .3, 0], n: [.45, .25, 0], q: [.4, -.2, .5], c: [.5, .1, 0], g: [.5, .1, 0] };
const cache = new Map();
export function visemas(l, i) { let c = cache.get(l.id); if (!c) { const L = [...l.txt.toLowerCase()].filter(x => F[x]), W = L.map(x => 'aáãâeéêiíoóôõuú'.includes(x) ? 1.7 : 'mbp'.includes(x) ? 1 : .6), tw = W.reduce((a, b) => a + b, 0), E = l.env.map(e => e > .06 ? 1 : 0), te = E.reduce((a, b) => a + b, 0) || 1; let a = 0, j = 0, w = 0; c = E.map(e => { a += e; const f = a / te * tw; while (j < L.length - 1 && w + W[j] < f) w += W[j++]; return F[L[j]] || [.6, .1, 0]; }); cache.set(l.id, c); } return c[Math.min(c.length - 1, Math.max(0, i))] || [.6, .1, 0]; }
