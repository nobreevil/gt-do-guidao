// Personagens: corpo esculpido em SDF -> malha única com esqueleto, contorno e rosto animado.
import * as THREE from 'three';
import { toon, ink, cap, ell, rbox, mesh } from './toon.js';

const S = Math.SQRT1_2, V3 = THREE.Vector3;
const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hpL', 'knL', 'ftL', 'hpR', 'knR', 'ftR'];
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', shL: 'chest', elL: 'shL', haL: 'elL', shR: 'chest', elR: 'shR', haR: 'elR', hpL: 'hips', knL: 'hpL', ftL: 'knL', hpR: 'hips', knR: 'hpR', ftR: 'knR' };
const UP = .27, FO = .25;

function joints(o) {
  const w = o.sw, hw = o.hw;
  const j = { hips: [0, .93, 0], spine: [0, 1.06, 0], chest: [0, 1.24, 0], neck: [0, 1.45, 0], head: [0, 1.52, .01] };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    j['sh' + k] = [s * w, 1.40, 0]; j['el' + k] = [s * (w + UP * S), 1.40 - UP * S, 0]; j['ha' + k] = [s * (w + (UP + FO) * S), 1.40 - (UP + FO) * S, 0];
    j['hp' + k] = [s * hw, .90, 0]; j['kn' + k] = [s * (hw + .01), .50, .01]; j['ft' + k] = [s * (hw + .015), .09, -.01];
  }
  return j;
}

function parts(o, j) {
  const out = [], T = o.limb, b = o.belly, skin = o.skin, lo = o.low ? 2.6 : 1;
  const add = (color, res, k, prims) => out.push({ color: new THREE.Color(color), res: res * lo, k, prims });
  const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const c = o.chestW, topC = o.top;
  // ---- tronco/camisa
  const torso = [
    ell([0, 1.30, 0], [c, .17, .115 + b * .25], { b: 'chest', k: .08 }),
    ell([0, 1.12, b * .22], [c * .82 + b * .55, .19, .10 + b], { b: 'spine', k: .09 }),
    ell([0, .95, b * .12], [o.hw + .085 + b * .5, .13, .115 + b * .75], { b: 'hips', k: .08 }),
  ];
  if (o.bust) torso.push(ell([.068, 1.275, .075 + b * .2], [.072, .068, .06], { b: 'chest', k: .05 }), ell([-.068, 1.275, .075 + b * .2], [.072, .068, .06], { b: 'chest', k: .05 }));
  const arms = [];
  for (const [s, K] of [[1, 'L'], [-1, 'R']]) {
    const sh = j['sh' + K], el = j['el' + K], ha = j['ha' + K];
    const sl = o.sleeve; // 0 regata, .5 curta, 2 comprida
    if (sl > 0) {
      const a = [sh[0] - s * .05, sh[1] - .015, 0];
      if (sl < 1) torso.push(ell([sh[0] - s * .012, sh[1] - .004, 0], [.080 * T, .076 * T, .078 * T], { b: 'sh' + K, k: .05 }), cap(a, mid(sh, el, sl + .1), .074 * T, .072 * T, { b: 'sh' + K, k: .05, flat: 1 }));
      else torso.push(ell([sh[0] - s * .012, sh[1] - .004, 0], [.076 * T, .072 * T, .074 * T], { b: 'sh' + K, k: .05 }), cap(a, el, .068 * T, .058 * T, { b: 'sh' + K, k: .05 }), cap(el, mid(el, ha, .93), .054 * T, .047 * T, { b: 'el' + K, k: .03, flat: 1 }));
    } else torso.push(ell([sh[0] - s * .055, sh[1] - .005, 0], [.045, .055, .06], { b: 'chest', k: .05 }));
    if (!sl) arms.push(ell([sh[0] - s * .01, sh[1] - .005, 0], [.066 * T, .062 * T, .062 * T], { b: 'sh' + K, k: .04 }));
    arms.push(
      cap(sh, el, .053 * T, .042 * T, { b: 'sh' + K, k: .03 }), ell(mid(sh, el, .5).map((v, i) => i === 2 ? .012 : v), [.05 * T, .06 * T, .052 * T], { b: 'sh' + K, k: .05 }),
      cap(el, ha, .043 * T, .030 * T, { b: 'el' + K, k: .03 }));
    // mãos
    const d = [s * S, -S, 0], hp = (u, v, w) => [ha[0] + d[0] * u + s * S * v, ha[1] + d[1] * u + S * v, w], hs = 1.02 + .2 * T;
    const hand = [cap(mid(el, ha, .8), ha, .030 * T, .030 * T, { b: 'el' + K, k: .02 }), ell(hp(.045 * hs, 0, 0), [.036 * hs, .036 * hs, .040 * hs], { b: 'ha' + K, k: .02 })];
    if (!o.low) {
      for (let f = 0; f < 4; f++) { const z = (.030 - f * .020) * hs, l = [.105, .115, .110, .092][f] * hs; hand.push(cap(hp(.06 * hs, 0, z), hp(l * .82, -.006, z), .0125 * hs, .012 * hs, { b: 'ha' + K, k: .008 }), cap(hp(l * .82, -.006, z), hp(l, -.026 * hs, z), .012 * hs, .011 * hs, { b: 'ha' + K, k: .008 })); }
      hand.push(cap(hp(.03 * hs, -.005, .035 * hs), hp(.07 * hs, -.022, .058 * hs), .0145 * hs, .012 * hs, { b: 'ha' + K, k: .012 }));
    }
    add(skin, .0085, .012, hand);
  }
  if (o.sleeve < 1.5) { arms.push(ell([0, 1.36, 0], [.06, .05, .05], { b: 'chest' })); add(skin, .014, .03, arms); }
  // pescoço + decote
  add(skin, .013, .03, [cap([0, 1.36, -.005], [0, 1.55, .012], .058 * o.neck, .05 * o.neck, { b: 'neck' }), ell([0, 1.375, .03 + b * .1], [c * .5, .065, .072 + b * .12], { b: 'chest', k: .05 })]);
  torso.push(ell([0, 1.50, .05 + b * .12], [.085 * o.neck, .10, .09], { sub: 1, k: .01 }));
  if (o.sleeve === 0) torso.push(ell([0, 1.52, .04], [.12, .12, .2], { sub: 1 }));
  if (o.bottom !== 'dress') torso.push(rbox([0, .76, 0], [.6, .105, .5], .001, { sub: 1, k: .004 }));
  if (o.bottom === 'dress') torso.push(cap([0, 1.0, b * .1], [0, .56, b * .1], .13 + b * .6, .235 + b * .75, { b: 'hips', flat: 1, k: .06 }));
  add(topC, .0135, .06, torso);
  if (o.jacket) { // jaqueta aberta sobre a camisa
    const J = torso.filter(p => !p.sub).map(p => ({ ...p, f: (x, y, z) => p.f(x, y, z) - .014, box: p.box.map(q => [q[0] - .014, q[1] + .014]) }));
    J.push(rbox([0, 1.1, .3], [o.open || .07, .6, .3], .01, { sub: 1 }), rbox([0, .72, 0], [.6, .13, .5], .001, { sub: 1, k: .004 }), ell([0, 1.50, .05], [.09 * o.neck, .11, .1], { sub: 1 }));
    add(o.jacket, .0135, .06, J);
  }
  // ---- pernas
  const legs = [], pants = [ell([0, .925, b * .1], [o.hw + .088 + b * .42, .115, .118 + b * .6], { b: 'hips', k: .06 })];
  const len = { jeans: .97, shorts: -.05, dress: -1, boxer: -.35 }[o.bottom];
  for (const K of ['L', 'R']) {
    const h = j['hp' + K], n = j['kn' + K], f = j['ft' + K], t = o.leg;
    if (len > 0) pants.push(cap(h, n, .092 * t, .066 * t, { b: 'hp' + K, k: .04 }), cap(n, mid(n, f, len), .066 * t, .062 * t, { b: 'kn' + K, k: .03, flat: 1 }));
    else {
      if (len > -1) pants.push(cap(h, mid(h, n, .95 + len), .098 * t, .094 * t, { b: 'hp' + K, k: .04, flat: 1 }));
      legs.push(cap(h, n, .080 * t, .054 * t, { b: 'hp' + K, k: .03 }), cap(n, f, .054 * t, .034 * t, { b: 'kn' + K, k: .03 }), ell([n[0], .36, -.022], [.047 * t, .1, .05 * t], { b: 'kn' + K, k: .05 }));
      if (o.sock) add(o.sock, .013, .02, [cap(mid(n, f, .72), f, .043 * t, .041 * t, { b: 'kn' + K })]);
    }
    if (o.shoe) {
      const x = f[0];
      add(o.shoe, .011, .035, [ell([x, .062, .015], [.052, .058, .075], { b: 'ft' + K }), ell([x, .052, .095], [.054, .042, .085], { b: 'ft' + K }), rbox([x, -.04, .05], [.2, .05, .3], .001, { sub: 1 })]);
      add(o.sole || '#f4efe6', .012, .01, [cap([x, .018, -.035], [x, .018, .125], .058, .060, { b: 'ft' + K }), rbox([x, .075, .05], [.2, .042, .3], .001, { sub: 1, k: .004 }), rbox([x, -.05, .05], [.2, .05, .3], .001, { sub: 1, k: .004 })]);
    } else {
      const x = f[0]; add(skin, .011, .025, [ell([x, .06, 0], [.036, .055, .05], { b: 'ft' + K }), ell([x, .032, .07], [.046, .028, .085], { b: 'ft' + K }), ...[-2, -1, 0, 1, 2].map(q => ell([x + q * .018, .022, .145 - Math.abs(q) * .008], [.011, .012, .016], { b: 'ft' + K, k: .006 }))]);
    }
  }
  if (o.bottom !== 'dress') add(o.pants, .0135, .05, pants);
  if (legs.length) add(skin, .015, .03, legs);
  if (o.belt) add(o.belt, .0135, .01, [ell([0, .872, b * .1], [o.hw + .096 + b * .42, .10, .126 + b * .6], { b: 'hips' }), rbox([0, .70, 0], [.6, .14, .5], .001, { sub: 1, k: .004 }), rbox([0, 1.01, 0], [.6, .13, .5], .001, { sub: 1, k: .004 })]);
  // ---- cabeça
  const H = [0, 1.665, .015], h = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z], g = o.face, hb = { b: 'head' };
  const head = [ell(h(0, .035, -.012), [.128 * g.w, .135, .138], { ...hb, k: .05 }), ell(h(0, -.055, .018), [.098 * g.jaw, .095, .105], { ...hb, k: .06 }),
    ell(h(0, -.125 - g.chin * .02, .062 + g.chin * .012), [.045 * g.jaw, .036, .042], { ...hb, k: .045 }), ell(h(0, -.052, .088), [.062, .045, .04], { ...hb, k: .04 }),
    ell(h(.062, -.035, .072), [.04 * g.cheek, .034 * g.cheek, .036], { ...hb, k: .04 }), ell(h(-.062, -.035, .072), [.04 * g.cheek, .034 * g.cheek, .036], { ...hb, k: .04 }),
    ell(h(0, .052, .112), [.085, .018, .022], { ...hb, k: .035 }),
    cap(h(0, .03, .122), h(0, -.012, .135 + g.nose * .022), .013, .017 * g.noseW, { ...hb, k: .02 }), ell(h(0, -.018, .137 + g.nose * .024), [.021 * g.noseW, .017, .02], { ...hb, k: .015 }),
    ell(h(.017 * g.noseW, -.022, .128 + g.nose * .012), [.012, .011, .014], { ...hb, k: .012 }), ell(h(-.017 * g.noseW, -.022, .128 + g.nose * .012), [.012, .011, .014], { ...hb, k: .012 }),
    ell(h(.128 * g.w, .0, -.005), [.017, .036 * g.ear, .025 * g.ear], { ...hb, k: .015 }), ell(h(-.128 * g.w, .0, -.005), [.017, .036 * g.ear, .025 * g.ear], { ...hb, k: .015 }),
    ell(h(.050, .018, .150), [.030, .026, .03], { ...hb, sub: 1, k: .025 }), ell(h(-.050, .018, .150), [.030, .026, .03], { ...hb, sub: 1, k: .025 })];
  add(skin, .0088, .03, head);
  hair(o, h, add, hb, g);
  return out;
}

function hair(o, h, add, hb, g) {
  const c = o.hair, r = .0095, W = .128 * g.w;
  const faceCut = [ell(h(0, -.045, .125), [.112 * g.w, .115, .10], { sub: 1, k: .02 })];
  const shell = (e = .014) => ell(h(0, .045, -.02), [W + e, .137 + e, .142 + e], { ...hb, k: .03 });
  const lowcut = y => rbox(h(0, y - .3, 0), [.4, .3, .4], .001, { sub: 1, k: .02 });
  const lock = (a, b, r1, r2) => cap(h(...a), h(...b), r1, r2, { ...hb, k: .018 });
  switch (o.style) {
    case 'gel': { const L = [shell(.008), ...faceCut, lowcut(.0)];
      for (let i = 0; i < 9; i++) for (let q = 0; q < 3; q++) { const x = (i - 4) * .026, z = .10 - q * .075; L.push(lock([x, .13 - Math.abs(x) * .45, z], [x * 1.25, .215 - Math.abs(x) * .5 - q * .012, z + .05 - q * .02], .024, .004)); }
      add(c, r, .02, L); break; }
    case 'long': { const L = [shell(.018), ...faceCut, ell(h(0, .09, .08), [.10, .055, .06], { ...hb, k: .03 })];
      for (const s of [1, -1]) { L.push(lock([.02 * s, .15, .10], [.115 * s, .02, .10], .026, .022), lock([.115 * s, .02, .10], [.13 * s, -.16, .055], .024, .026), lock([.13 * s, -.16, .055], [.105 * s, -.30, .075], .028, .006)); }
      for (let i = -3; i <= 3; i++) L.push(lock([i * .036, .02, -.12 + Math.abs(i) * .012], [i * .044, -.22, -.12 + Math.abs(i) * .015], .045, .04), lock([i * .044, -.22, -.12 + Math.abs(i) * .015], [i * .048, -.37 + Math.abs(i) * .015, -.085], .04, .01));
      add(c, r, .02, L); break; }
    case 'curly': { const L = [shell(.014), ...faceCut]; let a = 0;
      for (let i = 0; i < 46; i++) { a += 2.39996; const y = 1 - i / 45 * 1.5, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > .42 && y < .45) continue; L.push(ell(h(x * .152, .04 + y * .155, -.02 + z * .155), [.042, .042, .042], { ...hb, k: .008 })); }
      add(c, r, .01, L); if (o.band) { const B = []; for (let i = 0; i < 12; i++) { const q = t => h(Math.cos(t) * .172, .04 + Math.sin(t) * .172, .062); B.push(cap(q(i / 12 * Math.PI), q((i + 1) / 12 * Math.PI), .022, .022, hb)); } add(o.band, .009, .01, B); } break; }
    case 'bob': { const L = [shell(.02), ...faceCut, ell(h(0, .1, .085), [.105, .045, .055], { ...hb, k: .03 })]; for (const s of [1, -1]) L.push(lock([.12 * s, .04, .05], [.125 * s, -.10, .05], .038, .03)); L.push(ell(h(0, -.03, -.06), [.15, .1, .1], { ...hb, k: .04 })); add(c, r, .02, L); break; }
    case 'pony': add(c, r, .02, [shell(.012), ...faceCut, lowcut(-.05), lock([0, .10, -.14], [0, .09, -.21], .03, .045), lock([0, .09, -.21], [0, -.14, -.24], .05, .012), lock([-.08, .11, .09], [.08, .13, .10], .02, .02)]); break;
    case 'bun': add(c, r, .02, [shell(.012), ...faceCut, lowcut(-.05), ell(h(0, .19, -.05), [.065, .055, .065], { ...hb, k: .015 }), lock([-.08, .11, .09], [.08, .13, .10], .02, .02)]); break;
    case 'bald': add(c, r, .02, [ell(h(0, -.005, -.03), [W + .012, .075, .135], hb), ell(h(0, 0, .12), [.12, .2, .12], { sub: 1 })]); break;
    case 'short': add(c, r, .02, [shell(.007), ...faceCut, lowcut(.01)]); break;
    case 'afro': add(c, r, .02, [ell(h(0, .075, -.03), [.19, .175, .18], hb), ...faceCut, lowcut(-.07)]); break;
  }
  if (o.cap) { // boné
    add(o.cap, r, .012, [shell(.022), lowcut(.052), cap(h(0, .062, .10), h(0, .052, .20), .002, .002, hb), rbox(h(0, .06, .17), [.095, .008, .075], .007, { ...hb, k: .03 })]);
  }
  if (o.bandana) add(o.bandana, r, .012, [shell(.018), lowcut(.05), lock([0, .05, -.16], [.05, -.05, -.21], .02, .006), lock([0, .05, -.16], [-.03, -.06, -.20], .02, .006)]);
  if (o.low) { add('#15121c', .0095, .01, [ell(h(.05, .018, .125), [.04, .028, .03], hb), ell(h(-.05, .018, .125), [.04, .028, .03], hb), cap(h(-.05, .024, .15), h(.05, .024, .15), .01, .01, hb)]); add('#fff', .0095, .01, [ell(h(0, -.066, .125), [.034, .013, .02], hb)]); }
  if (o.mustache) add(c, .007, .012, [cap(h(0, -.044, .145), h(.045, -.060, .125), .014, .006, hb), cap(h(0, -.044, .145), h(-.045, -.060, .125), .014, .006, hb)]);
  if (o.beard) add(c, .0095, .02, [ell(h(0, -.075, .022), [.108 * g.jaw, .085, .115], hb), ell(h(0, -.03, .13), [.075, .066, .05], { sub: 1 }), rbox(h(0, .27, 0), [.4, .3, .4], .001, { sub: 1 })]);
  if (o.police) { add('#1b2547', r, .012, [ell(h(0, .13, -.01), [.165, .055, .165], hb), cap(h(0, .06, -.01), h(0, .10, -.01), .001, .001, hb), ell(h(0, .085, -.01), [W + .02, .045, .152], hb), rbox(h(0, .068, .16), [.085, .007, .05], .006, { ...hb, k: .02 })]); add('#ffd23e', .008, .01, [ell(h(0, .135, .150), [.022, .028, .012], hb)]); }
}

const cache = new Map();
function build(o) {
  const j = joints(o), P = [], N = [], C = [], I = [], SI = [], SW = [];
  for (const q of parts(o, j)) {
    const m = mesh(q.prims, q.res, q.k), off = P.length / 3;
    for (let i = 0; i < m.P.length; i += 3) {
      const x = m.P[i], y = m.P[i + 1], z = m.P[i + 2], w = {};
      let mn = 1e9; const ds = m.add.map(p => { const d = p.f(x, y, z); if (d < mn) mn = d; return d; });
      m.add.forEach((p, a) => { const v = Math.exp(-(ds[a] - mn) / .022); w[p.b] = Math.max(w[p.b] || 0, v); });
      if (o.bottom === 'dress' && y < .85 && w.hips > .5) { const t = Math.min(1, (.85 - y) / .3) * .55, sL = Math.min(1, Math.max(0, .5 + x * 4)); w.hpL = t * sL; w.hpR = t * (1 - sL); w.hips = 1 - t; }
      const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0);
      for (let a = 0; a < 4; a++) { SI.push(e[a] ? BONES.indexOf(e[a][0]) : 0); SW.push(e[a] ? e[a][1] / s : 0); }
      P.push(x, y, z); N.push(m.N[i], m.N[i + 1], m.N[i + 2]); C.push(q.color.r, q.color.g, q.color.b);
    }
    for (const i of m.I) I.push(i + off);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); g.setIndex(I);
  return { g, j };
}

const D = { h: 1.75, sw: .19, hw: .092, chestW: .185, belly: .02, limb: 1, leg: 1, neck: 1, sleeve: .55, bottom: 'jeans', shoe: '#f2f2f2', skin: '#e8b18c', top: '#fff', pants: '#36517f', hair: '#2a1a12', style: 'short', eye: '#5a3a20', brow: null };
const FD = { w: 1, jaw: 1, chin: 0, nose: 1, noseW: 1, cheek: 1, ear: 1 };
const matBody = toon(0xffffff, { vertexColors: true }, 1);
const white = toon(0xffffff), black = new THREE.MeshBasicMaterial({ color: 0x120a10 });

export class Char {
  constructor(spec, key) {
    const o = this.o = { ...D, ...spec, face: { ...FD, ...spec.face } };
    if (key && !cache.has(key)) cache.set(key, build(o));
    const { g, j } = key ? cache.get(key) : build(o);
    this.j = j; this.s = o.h / 1.88; 
    this.root = new THREE.Group(); this.b = {};
    const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; this.b[n] = b; return b; });
    BONES.forEach(n => { const p = PARENT[n], a = j[n], q = p ? j[p] : [0, 0, 0]; this.b[n].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); this.b[n].userData.p = this.b[n].position.clone(); if (p) this.b[p].add(this.b[n]); });
    const m = this.mesh = new THREE.SkinnedMesh(g, matBody), k = this.out = new THREE.SkinnedMesh(g, ink(.0075));
    const inner = this.inner = new THREE.Group(); inner.scale.setScalar(this.s); this.root.add(inner);
    inner.add(this.b.hips, m, k); inner.updateMatrixWorld(true);
    const sk = new THREE.Skeleton(bones); m.bind(sk); k.bind(sk); m.castShadow = true; m.receiveShadow = !o.low; m.frustumCulled = k.frustumCulled = false;
    this.b.head.scale.setScalar(o.low ? 1.18 : 1.2);
    if (!o.low) this.makeFace(); this.props = {};
    this.gear();
  }
  makeFace() {
    const o = this.o, H = this.b.head, y0 = 1.665 - 1.52, z0 = .005; this.eyes = [];
    const add = (geo, mat, p, par = H) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); par.add(m); return m; };
    const lidM = toon(new THREE.Color(o.skin).multiplyScalar(o.lash ? .72 : .93), { side: THREE.DoubleSide }), iris = new THREE.MeshBasicMaterial({ color: o.eye }), browM = new THREE.MeshBasicMaterial({ color: o.brow || o.hair });
    for (const s of [1, -1]) {
      const e = new THREE.Group(); e.position.set(.050 * s, y0 + .018, z0 + .106); H.add(e); e.scale.setScalar(1.14);
      add(new THREE.SphereGeometry(.0335, 24, 16), white, [0, 0, 0], e).scale.set(1.04, 1, .8);
      add(new THREE.SphereGeometry(.0365, 20, 14), black, [0, 0, -.0065], e).scale.set(1.04, 1, .8);
      const g = new THREE.Group(); e.add(g);
      add(new THREE.CircleGeometry(.0165, 20), black, [0, 0, .0277], g); add(new THREE.CircleGeometry(.0145, 20), iris, [0, 0, .0281], g); add(new THREE.CircleGeometry(.0078, 16), black, [0, 0, .0285], g);
      add(new THREE.CircleGeometry(.0036, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), [.006, .007, .0289], g);
      const lid = add(new THREE.SphereGeometry(.0365, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0, 0], e); lid.scale.set(1.06, 1.02, .84);
      const low = add(new THREE.SphereGeometry(.0362, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidM, [0, 0, 0], e); low.scale.set(1.05, 1.02, .84);
      const bg = new THREE.CapsuleGeometry(o.thickBrow || .0065, .040, 4, 8); bg.rotateZ(Math.PI / 2);
      const br = add(bg, browM, [.052 * s, y0 + .066, z0 + .132]);
      this.eyes.push({ s, e, g, lid, low, br, by: y0 + .066 });
    }
    // boca: três faixas (contorno, interior, dentes) redesenhadas a cada quadro
    const strip = (n = 14) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3)); const I = []; for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new V3(), 1); return g; };
    this.mouth = [[new THREE.Color(o.lips || new THREE.Color(o.skin).multiplyScalar(.42)), 0], [0x3a0b14, .0012], [0xffffff, .002], [0xd84a5a, .002]].map(([c, dz]) => { const m = new THREE.Mesh(strip(), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(0, y0 - .068, z0 + dz); m.frustumCulled = false; H.add(m); return m; });
  }
  setMouth(open, smile, wide) {
    if (!this.mouth) return;
    const w = .044 * (1 + wide * .35) * (1 - open * .18), n = 14, f = this.o.lips ? .0052 : .0026, h = .050 * open;
    const zf = (x, y) => .1335 - x * x * 7.5 - Math.max(0, -y - .012) * .30 + .0035;
    const curve = (pad, lo, hi) => (g) => { const a = g.attributes.position.array; for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, x = u * (w + pad), e = 1 - u * u, c = smile * .017 * (u * u - .45), y1 = c + pad * Math.sqrt(e) + hi(e, h), y2 = c - pad * Math.sqrt(e) - lo(e, h); a.set([x, y1, zf(x, y1), x, y2, zf(x, y2)], i * 6); } g.attributes.position.needsUpdate = true; };
    const up = (e, h) => e * h * .25, dn = (e, h) => Math.sqrt(e) * h * .85;
    curve(f, dn, up)(this.mouth[0].geometry); curve(0, dn, up)(this.mouth[1].geometry);
    curve(-.002, (e, h) => Math.min(Math.sqrt(e) * h * .85, .008) - e * h * .0, up)(this.mouth[2].geometry);
    curve(-.008, dn, (e, h) => -Math.sqrt(e) * h * .55)(this.mouth[3].geometry);
    this.mouth[1].visible = open > .04; this.mouth[2].visible = open > .12; this.mouth[3].visible = open > .4;
  }
  face({ smile = .2, open = 0, wide = 0, brow = 0, browY = 0, lid = .22, low = 0, gx = 0, gy = 0 } = {}) {
    if (!this.eyes) return; this.setMouth(open, smile, wide);
    for (const e of this.eyes) {
      e.g.rotation.set(-gy * .5, gx * .6, 0);
      e.lid.rotation.x = -1.15 + lid * 2.0; e.low.rotation.x = Math.PI + .95 - low * 1.0; e.lid.visible = true;
      e.br.rotation.set(-.15, e.s * .35, e.s * (.12 - brow * .5)); e.br.position.y = e.by + browY * .02 - Math.max(0, brow) * .008;
    }
  }
  gear() {
    const o = this.o, gold = toon('#ffc82e'), H = this.b.head, C = this.b.chest;
    const put = (geo, mat, p, par, r) => { const g = new THREE.Group(), m = new THREE.Mesh(geo, mat), k = new THREE.Mesh(geo, ink(.004)); g.add(m, k); g.position.set(...p); if (r) g.rotation.set(...r); par.add(g); return g; };
    if (o.chain) { const b = o.belly; for (let i = 0; i < 15; i++) { const a = (i / 14 - .5) * 2.7; put(new THREE.TorusGeometry(.014, .006, 6, 10), gold, [Math.sin(a) * .105, .155 - Math.cos(a) * .125, .105 + b * .7 + Math.cos(a) * .03], C, [0, 0, i % 2 ? .8 : -.8]); } put(new THREE.CylinderGeometry(.036, .036, .012, 20), gold, [0, .01, .15 + b * .8], C, [1.45, 0, 0]); }
    if (o.shades) { const m = toon('#15131c'); for (const s of [1, -1]) put(new THREE.CapsuleGeometry(.030, .022, 4, 12).rotateZ(Math.PI / 2), m, [.049 * s, .165, .142], H).scale.z = .35; put(new THREE.BoxGeometry(.05, .008, .008), m, [0, .172, .152], H); for (const s of [1, -1]) put(new THREE.BoxGeometry(.006, .010, .13), m, [.118 * s, .17, .07], H); }
    if (o.earring) for (const s of [1, -1]) put(new THREE.TorusGeometry(.02, .004, 6, 16), gold, [.142 * o.face.w * s, .10, .01], H);
    if (o.glasses) for (const s of [1, -1]) put(new THREE.TorusGeometry(.037, .0045, 6, 24), toon('#222'), [.050 * s, .163, .143], H);
    if (o.logo) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.17, .17), new THREE.MeshBasicMaterial({ map: o.logo, transparent: true, polygonOffset: true, polygonOffsetFactor: -4 })); m.position.set(0, .055, .125 + o.belly * .5); m.rotation.x = -.06; C.add(m); }
  }
  // ---------- pose ----------
  reset(x = 0, y = 0, z = 0, ry = 0) {
    this.root.visible = true; this.root.position.set(x, y, z); this.root.rotation.set(0, ry, 0); this.root.scale.setScalar(1); this.inner.position.set(0, 0, 0); this.inner.rotation.set(0, 0, 0);
    for (const n of BONES) { const b = this.b[n]; b.rotation.set(0, 0, 0); b.position.copy(b.userData.p); }
    this.arm('L', .05, .10, .18); this.arm('R', .05, .10, .18); this.face(); return this;
  }
  arm(k, fwd = 0, side = 0, bend = 0, tw = 0) {
    if (fwd > 2.3) side = -side; // braço erguido: 'side' continua abrindo para fora
    const s = k === 'L' ? 1 : -1, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, side * s)), e = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
    q.multiply(e(-fwd, 0, 0)).multiply(e(0, tw * s, 0)).multiply(e(0, 0, -s * Math.PI / 4)); this.b['sh' + k].quaternion.copy(q);
    this.bend(k, bend); return this;
  }
  bend(k, t) { const s = k === 'L' ? 1 : -1, d = new V3(s * S, -S, 0), a = d.clone().cross(new V3(0, 0, 1)).normalize(); this.b['el' + k].quaternion.setFromAxisAngle(a, t); }
  hand(k, x = 0, y = 0, z = 0) { this.b['ha' + k].rotation.set(x, y, z); return this; }
  leg(k, fwd = 0, knee = 0, out = 0, foot = 0) { const s = k === 'L' ? 1 : -1; this.b['hp' + k].rotation.set(-fwd, 0, out * s); this.b['kn' + k].rotation.x = knee; this.b['ft' + k].rotation.x = foot; return this; }
  rot(n, x = 0, y = 0, z = 0) { this.b[n].rotation.set(x, y, z); return this; }
  // cinemática inversa: leva a mão k até o ponto (mundo)
  reach(k, tx, ty, tz, pole = [0, -1, -.25], w = 1) {
    this.root.updateMatrixWorld(true); const s = k === 'L' ? 1 : -1, sh = this.b['sh' + k], par = sh.parent;
    const T = par.worldToLocal(new V3(tx, ty, tz)).sub(sh.position), L0 = Math.min(T.length(), (UP + FO + .05) * .995), n = T.clone().normalize(), l1 = UP, l2 = FO + .05;
    const ca = THREE.MathUtils.clamp((l1 * l1 + L0 * L0 - l2 * l2) / (2 * l1 * L0), -1, 1), a = Math.acos(ca);
    const pl = new V3(pole[0] * s + .35 * s, pole[1], pole[2]); pl.addScaledVector(n, -pl.dot(n)).normalize();
    const u = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(pl, Math.sin(a)), f = n.clone().multiplyScalar(L0).addScaledVector(u, -l1).normalize();
    const v = f.clone().addScaledVector(u, -f.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 0, 1); v.normalize();
    const d = new V3(s * S, -S, 0), z = new V3(0, 0, 1), R = new THREE.Matrix4().makeBasis(d, z, d.clone().cross(z)), Q = new THREE.Matrix4().makeBasis(u, v, u.clone().cross(v));
    const q = new THREE.Quaternion().setFromRotationMatrix(Q.multiply(R.transpose()));
    w < 1 ? sh.quaternion.slerp(q, w) : sh.quaternion.copy(q);
    const bend = Math.acos(THREE.MathUtils.clamp(u.dot(f), -1, 1)); const old = this.b['el' + k].quaternion.clone(); this.bend(k, bend); if (w < 1) this.b['el' + k].quaternion.copy(old.slerp(this.b['el' + k].quaternion, w)); return this;
  }
  // mão num ponto do próprio corpo (metros, antes da escala)
  hl(k, x, y, z, pole) { this.root.updateMatrixWorld(true); const v = this.inner.localToWorld(new V3(x, y, z)); return this.reach(k, v.x, v.y, v.z, pole); }
  cruza() { return this.hl('L', -.14, 1.10, .30, [.9, -1, .1]).hl('R', .14, 1.15, .27, [.9, -1, .1]); }
  cintura() { return this.hl('L', .21, .98, .06, [2.2, .1, -.4]).hl('R', -.21, .98, .06, [2.2, .1, -.4]); }
  cabeca() { return this.hl('L', .20, 1.78, .02, [2, -.2, .1]).hl('R', -.20, 1.78, .02, [2, -.2, .1]); }
  nego(w = 0) { return this.hl('L', .36 + w, 1.24, .30).hl('R', -.36 + w, 1.24, .30); }
  junta() { return this.hl('L', .05, 1.20, .30, [1, -1, 0]).hl('R', -.05, 1.20, .30, [1, -1, 0]); }
  muque() { return this.hl('L', .40, 1.66, .04, [2.4, -.6, 0]).hl('R', -.40, 1.66, .04, [2.4, -.6, 0]); }
  ouvido(k) { this.root.updateMatrixWorld(true); const v = this.b.head.localToWorld(new V3((k === 'L' ? 1 : -1) * .17, .02, .05)); return this.reach(k, v.x, v.y, v.z, [1.6, -1, .3]); }
  ground(y = 0) { this.root.updateMatrixWorld(true); const v = new V3(); let m = 1e9; for (const k of ['ftL', 'ftR']) { this.b[k].getWorldPosition(v); m = Math.min(m, v.y); } this.root.position.y += y + .09 * this.s - m; return this; }
  idle(t, a = 1) { const p = this.o.h * 7; this.rot('spine', .02 + Math.sin(t * 1.9 + p) * .015 * a, Math.sin(t * .7 + p) * .04 * a); this.rot('chest', -.02 + Math.sin(t * 1.9 + p + .5) * .02 * a); this.rot('head', Math.sin(t * .9 + p) * .03 * a, Math.sin(t * .6 + p) * .06 * a, Math.sin(t * .8 + p) * .03 * a); this.leg('L', .03, .04, .06).leg('R', .03, .04, .06); return this; }
  walk(ph, a = 1) { // ph em radianos
    const s = Math.sin(ph), c = Math.cos(ph);
    this.leg('L', s * .5 * a, Math.max(0, c) * .8 * a + .08, .02, -.1 * s).leg('R', -s * .5 * a, Math.max(0, -c) * .8 * a + .08, .02, .1 * s);
    this.arm('L', -s * .5 * a, .12, .35).arm('R', s * .5 * a, .12, .35); this.rot('hips', .02, s * .10 * a, c * .04 * a); this.rot('chest', .03, -s * .16 * a, -c * .03 * a); this.rot('head', 0, s * .05); return this.ground(this.root.position.y);
  }
  run(ph, a = 1) {
    const s = Math.sin(ph), c = Math.cos(ph), y = this.root.position.y;
    this.leg('L', s * .95 * a + .15, .35 + Math.max(0, c) * 1.6 * a, .02, -.2).leg('R', -s * .95 * a + .15, .35 + Math.max(0, -c) * 1.6 * a, .02, -.2);
    this.arm('L', -s * 1.1 * a, .15, 1.5).arm('R', s * 1.1 * a, .15, 1.5); this.rot('hips', .16, s * .16, 0).rot('spine', .10).rot('chest', .06, -s * .3).rot('head', -.22, s * .12); this.ground(y); this.root.position.y += Math.abs(Math.sin(ph + .5)) * .09 * a; return this;
  }
  sit() { this.leg('L', 1.5, 1.45, .06).leg('R', 1.5, 1.45, .06); this.rot('spine', -.06).rot('head', .04); return this; }
  dance(t, st = 0) {
    const b = t * Math.PI * 2 * (128 / 60) / 2, s = Math.sin(b), c = Math.cos(b), h = Math.abs(s), y = this.root.position.y;
    this.leg('L', .18 + h * .22, .35 + h * .35 + s * .15, .12).leg('R', .18 + h * .22, .35 + h * .35 - s * .15, .12); this.rot('hips', 0, s * .15, s * .14).rot('spine', 0, 0, -s * .12).rot('chest', .05 + h * .08, -s * .2, -s * .08).rot('head', h * .22, s * .1, s * .12);
    if (st === 0) this.arm('L', 2.7 + h * .3, .25, .4 + h * .5).arm('R', 2.7 + h * .3, .25, .4 + h * .5);
    else if (st === 1) this.arm('L', 1.0 + s * .5, .5, 1.0).arm('R', 1.0 - s * .5, .5, 1.0);
    else if (st === 2) this.arm('L', .3, .4, 1.2 + s * .5).arm('R', 2.8, .15 + s * .2, .25 + h * .4);
    else this.arm('L', 1.1, .9 + s * .3, .8).arm('R', 1.1, .9 - s * .3, .8);
    return this.ground(y);
  }
}
