import { E } from '../bem/base.js'; import { V, PI, wp, dir, S, sin, curva, CHOQUE, MEDO, FURIA, MALICIA, SERIO, RISO, janela, naCabeca, cruza, cintura, ombros, aponta, olha, gira, noPeito, CHORO, mao, palma, dedos, pele } from '../gestos.js';
export { E };
// as duas mãos agarram a cabeça pelos lados, com os cotovelos abertos
const agarraCabeca = (t, A) => { const o = A.osso; ombros(A, .45); for (const l of 'lr') { const s = S(l); mao(A, l, pele(A, 'head', s * 1.35, l === 'l' ? .080 : .055, l === 'l' ? .004 : .035), 1, dir(o.spine_03, s, -.35, .25)); palma(A, l, dir(o.head, -s * .30, .90, -.32), dir(o.head, s * .92, .30, .25), 1); dedos(A, l, [.30, .34, .38, .42], .25); A.preso[l] = 1; } };
const susto = { ...CHOQUE, jawOpen: .75 }, cam = [0, 1.70, 4.4], foto = (id, t0, h) => ({ id, t0, d: 9, lugar: 'orla:' + h, diz: [], mao: 0, lado: 1, lente: { abre: .55 }, gente: { beto: E(0, 1, 0, { r: susto, mudo: 1, olha: [.12, 1.62, 4], faz: agarraCabeca }) }, cam: () => [[.10, 1.58, 2.75], [.008, 1.668, 1], 17.5] });
export const PLANOS_ = [foto('foto', 0, 'dia'),
  { id: 'banner', t0: 10, d: 9, lugar: 'orla:tarde', diz: [], mao: 0, lado: 1, lente: { abre: .55 }, sombra: 7, gente: {
    fernanda: E(-1.66, 1.1, .3, { r: MALICIA, mudo: 1, olha: cam, faz: (t, A) => cintura(A, 'r', 1) }),
    guidao: E(-1.64, .25, .2, { r: FURIA, mudo: 1, olha: cam, faz: (t, A) => cruza(A, 1) }),
    beto: E(-1.03, 1, .1, { r: susto, mudo: 1, olha: cam, faz: agarraCabeca }),
    arthur: E(.85, 1, -.1, { r: SERIO, mudo: 1, olha: cam, faz: (t, A) => cruza(A, 1) }),
    yuri: E(1.36, .5, -.2, { r: MALICIA, mudo: 1, olha: cam }),
    juliana: E(1.54, 1.1, -.3, { r: MEDO, mudo: 1, olha: cam }) }, cam: () => [cam, [0, 1.68, 1], 35] },
  // capas dos filmes completos (node v3/canal/capas.mjs): rosto grande, uma situação só, poucas palavras
  { id: 'capa-carona', t0: 20, d: 9, lugar: 'orla:noite', diz: [], mao: 0, lado: 1, amb: 2.9, cheia: .5, lente: { abre: .3 }, gente: {
    guidao: E(.30, .85, -.12, { r: FURIA, mudo: 1, olha: [.1, 1.72, 4], faz: (t, A) => curva(A, .2) }),
    beto: E(-.40, 1.22, .16, { r: susto, mudo: 1, olha: [.05, 1.66, 4], faz: agarraCabeca }) },
    carros: [['pm', c => { c.g.position.set(2.05, 0, -3.6); c.g.rotation.y = -.42; }]], cam: () => [[.02, 1.60, 3.0], [.02, 1.555, 1], 31] },
  { id: 'capa-bem', t0: 30, d: 9, lugar: 'viela:tarde', diz: [], mao: 0, lado: 1, amb: 1.9, lente: { abre: .4 }, gente: { arthur: E(.32, 1.05, -.12, { r: { ...CHORO, blink: 0 }, mudo: 1, olha: [.1, 1.66, 4] }) },
    coisas: (u, A, K) => { K.lagrimas.chora(A.arthur, 4); chuva(K, 26); }, cam: () => [[.02, 1.62, 2.35], [.02, 1.60, 1], 30] } ];
// notas de cem caindo em volta de quem está no centro
let CH; const chuva = (K, n) => { if (!CH) { const q = K.notas.children[0]; CH = new q.parent.constructor(); K.notas.parent.add(CH); for (let i = 0; i < n; i++) { const h = k => { const x = Math.sin(i * 12.99 + k * 78.2) * 43758.5; return x - Math.floor(x); }, m = q.clone(); m.position.set((h(1) - .5) * 2.1, 1.25 + h(2) * .8, .1 + h(3) * 1.35); if (Math.abs(m.position.x - .3) < .24 && m.position.z > .7) m.position.x -= .55; m.rotation.set((h(4) - .5) * 1.5, (h(5) - .5) * 1.6, h(6) * 6.28); CH.add(m); } } CH.visible = true; };
