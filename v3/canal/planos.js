import { E } from '../bem/base.js'; import { V, PI, wp, dir, S, sin, curva, CHOQUE, MEDO, FURIA, MALICIA, SERIO, RISO, janela, naCabeca, cruza, cintura, ombros, aponta, olha, gira, noPeito, mao, palma, dedos, pele } from '../gestos.js';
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
    juliana: E(1.54, 1.1, -.3, { r: MEDO, mudo: 1, olha: cam }) }, cam: () => [cam, [0, 1.68, 1], 35] } ];
