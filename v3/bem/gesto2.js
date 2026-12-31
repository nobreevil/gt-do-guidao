// Gestos e enquadramentos que se repetem no roteiro fiel.
import * as THREE from 'three'; import { V, PI, sin, cos, mix, wp, dir, S, Eu, bate, curva, torce, PUNHO, ABERTA, janela, poeQuadril, mao, palma, dedos, olha, gira, sv, pele, reto, punho, aponta, cintura, pose, anda, corre } from '../gestos.js'; import { agarra, poeNa, centro, fechaDedos } from './pegada.js'; import { E, fixa } from './base.js';
// mão no coldre
export const coldre = (A, w = 1, dedo = 0) => { const o = A.osso; mao(A, 'r', pele(A, 'pelvis', -1.45, .02, .055), w, dir(o.spine_02, -1, -.1, -.6)); palma(A, 'r', dir(o.pelvis, .25, -1, .25), dir(o.pelvis, -1, 0, .1), w); if (w > .4) { dedos(A, 'r', [.35 + dedo, .5, .55, .6], .3); A.preso.r = 1; } };
// objeto comprido na mão, à frente do peito
export const segurando = (A, l, n, P, w = 1, eixo = V(0, 1, 0), costas) => agarra(A, l, n, P, eixo, costas || dir(A.osso.spine_03, S(l) * .8, 0, .6), w, dir(A.osso.spine_02, S(l), -1, 0));
export const frente = (A, x, y, z) => wp(A.osso.spine_03).add(dir(A.osso.spine_03, x, y, z));
// mãos para cima, rendido
export const rendido = (t, A, k = 1, alto = .34) => { for (const l of 'lr') { const s = S(l); mao(A, l, frente(A, s * .30, alto + .006 * sin(t * 20), .12), k, dir(A.osso.spine_02, s, -.6, .1)); if (k > .5) { palma(A, l, V(0, 1, 0), dir(A.osso.spine_03, 0, 0, 1), k); dedos(A, l, ABERTA, 0); } } };
// protege a cabeça, encolhido
export const encolhe = (A, w = 1) => { curva(A, .55 * w); for (const l of 'lr') { const s = S(l); mao(A, l, pele(A, 'head', s * 1.5, .10, .05), w, dir(A.osso.spine_03, s * .6, -.3, 1)); if (w > .5) { palma(A, l, dir(A.osso.head, 0, .7, -.8), dir(A.osso.head, s, .2, 0), w); dedos(A, l, [.2, .22, .26, .3], .2); A.preso[l] = 1; } } };
// joinha
export const joinha = (A, l, w = 1) => { const s = S(l); mao(A, l, frente(A, s * .16, .06, .36), w, dir(A.osso.spine_02, s, -1, 0)); palma(A, l, dir(A.osso.spine_03, -s, .1, .3), dir(A.osso.spine_03, 0, 0, 1), w); if (w > .4) { dedos(A, l, PUNHO, 0); } };
// cigarro na mão direita, leva à boca
export const fumando = (A, K, t, t0 = .6) => { const o = A.osso, w = janela(t, t0, t0 + 1.7, .4); mao(A, 'r', frente(A, -.18, .02, .30).lerp(wp(o.head).add(dir(o.head, -.045, -.075, .175)), w), 1, dir(o.spine_02, -1, -.8, .2)); palma(A, 'r', dir(o.head, .55, .75, -.1), dir(o.head, -.35, 0, .9)); dedos(A, 'r', [.12, .16, .5, .6], .3); A.preso.r = 1; if (K) { const c = K.cigarro, a = wp(o.index_02_r), b = wp(o.middle_02_r), m = a.lerp(b, .5), d = wp(o.middle_02_r).sub(wp(o.middle_01_r)).normalize(), f = w > .5 ? dir(o.head, -.1, -.05, 1) : V(0, .5, 1); c.visible = true; c.position.copy(m).addScaledVector(d, .008); c.quaternion.setFromUnitVectors(V(0, 1, 0), f.normalize()); c.fumo.visible = true; c.fuma(t); } };
// câmera andando ao lado de quem anda
export const segue = (n, [dx, dy, dz], [ax, ay, az] = [0, 1.25, 0], fov = 42) => (t, A, X) => { const m = X.m(n, t), p = X.p(n); return [[m.x + dx, dy, m.z + dz], [m.x + ax, ay, m.z + az], fov]; };
// detalhe: olha bem de perto um ponto do corpo ou da mão
export const perto = (f, [dx, dy, dz], fov = 30, y = 0) => (t, A, X) => { const p = f(A, t); return [[p.x + dx, p.y + dy, p.z + dz], [p.x, p.y + y, p.z], fov]; };
export const parado = (n, em, d, o = {}) => E(em[0], em[1], d, o);
// escolta: a mão de fora cruza e abraça o bíceps pela frente (dedos somem por dentro, polegar em cima); a outra vai nas costas
export const seguraBraco = (A, B, lb, w = 1, k = .50) => { const o = B.osso, a = wp(o['upperarm_' + lb]), b = wp(o['lowerarm_' + lb]), ax = a.clone().sub(b).normalize(), s = S(lb), l = lb, n = l === 'l' ? 'r' : 'l'; agarra(A, l, 'braco', a.lerp(b, k), ax, dir(o.spine_03, s * .6, 0, .85), w, dir(A.osso.spine_02, S(l) * .8, -1, .1)); mao(A, n, pele(B, 'spine_03', PI - s * .5, .02, .03), w, dir(A.osso.spine_02, S(n) * .3, -1, -.6)); palma(A, n, dir(o.spine_03, -s, .3, 0), dir(o.spine_03, 0, 0, -1), w); A.preso[n] = 1; };
// caixinha das alianças: assentada na palma, dedos subindo por um lado e polegar pela frente
export const seguraCaixa = (A, p, w = 1) => agarra(A, 'r', 'caixinha', p, dir(A.osso.spine_03, .15, .0, 1), dir(A.osso.spine_03, -.25, -1, .1), w, dir(A.osso.spine_02, -1, -.8, 0));
export const poeCaixa = (K, A) => { const c = K.caixinha, h = A.osso['hand_r'], up = V(0, 1, 0).applyQuaternion(h.getWorldQuaternion(new THREE.Quaternion())).negate(), z = dir(A.osso.spine_03, 0, 0, 1), x = V().crossVectors(up, z).normalize(); z.crossVectors(x, up); c.visible = true; c.position.copy(centro(A, 'r', 'caixinha')); c.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z)); };
