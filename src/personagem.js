// Personagens: corpo esculpido em SDF -> malha única com esqueleto, contorno e rosto animado.
import * as THREE from 'three';
import { toon, ink, cap, ell, rbox, mesh, corpo, MAT, reduz } from './toon.js';

const S = Math.SQRT1_2, V3 = THREE.Vector3;
const LADO = K => ['cl' + K, 'sh' + K, 'el' + K, 'ha' + K, 'ixa' + K, 'ixb' + K, 'mda' + K, 'mdb' + K, 'tha' + K, 'thb' + K, 'hp' + K, 'kn' + K, 'ft' + K, 'jk' + K, 'hf' + K];
export const BONES = ['hips', 'spine', 'belly', 'chest', 'neck', 'head', 'jaw', 'h1', 'h2', ...LADO('L'), ...LADO('R')];
const PARENT = { spine: 'hips', belly: 'spine', chest: 'spine', neck: 'chest', head: 'neck', jaw: 'head', h1: 'head', h2: 'h1' };
for (const K of ['L', 'R']) Object.assign(PARENT, { ['cl' + K]: 'chest', ['sh' + K]: 'cl' + K, ['el' + K]: 'sh' + K, ['ha' + K]: 'el' + K, ['ixa' + K]: 'ha' + K, ['ixb' + K]: 'ixa' + K, ['mda' + K]: 'ha' + K, ['mdb' + K]: 'mda' + K, ['tha' + K]: 'ha' + K, ['thb' + K]: 'tha' + K, ['hp' + K]: 'hips', ['kn' + K]: 'hp' + K, ['ft' + K]: 'kn' + K, ['jk' + K]: 'chest', ['hf' + K]: 'head' });
const HB = { long: [[0, 1.70, -.10], [0, 1.47, -.12]], pony: [[0, 1.755, -.17], [0, 1.68, -.215]], bun: [[0, 1.80, -.03], [0, 1.88, -.04]], curly: [[0, 1.68, -.02], [0, 1.80, -.02]], afro: [[0, 1.70, -.02], [0, 1.82, -.02]], gel: [[0, 1.78, .02], [0, 1.84, .03]], bob: [[0, 1.70, -.03], [0, 1.58, -.05]] };
const MAO = 1.16, UP = .27, FO = .25;

function joints(o) {
  const w = o.sw, hw = o.hw;
  const hb = HB[o.style] || HB.gel; const j = { belly: [0, 1.08, .05 + o.belly], jaw: [0, 1.62, .03], h1: hb[0], h2: hb[1], hips: [0, .93, 0], spine: [0, 1.06, 0], chest: [0, 1.24, 0], neck: [0, 1.45, 0], head: [0, 1.52, .01] };
  for (const [s, k] of [[1, 'L'], [-1, 'R']]) {
    j['sh' + k] = [s * w, 1.40, 0]; j['el' + k] = [s * (w + UP * S), 1.40 - UP * S, 0]; j['ha' + k] = [s * (w + (UP + FO) * S), 1.40 - (UP + FO) * S, 0];
    j['cl' + k] = [s * w * .3, 1.385, 0]; j['jk' + k] = [s * .09, 1.22, .08 + o.belly * .7]; j['hf' + k] = [s * .118, 1.685, .085];
    { const ha = j['ha' + k], hs = (1.02 + .2 * o.limb) * MAO, p = (u, v, z) => [ha[0] + s * S * (u + v), ha[1] - S * (u - v), z]; j['ixa' + k] = p(.058 * hs, 0, .030 * hs); j['ixb' + k] = p(.088 * hs, 0, .030 * hs); j['mda' + k] = p(.058 * hs, 0, -.010 * hs); j['mdb' + k] = p(.090 * hs, 0, -.010 * hs); j['tha' + k] = p(.022 * hs, -.004, .030 * hs); j['thb' + k] = p(.050 * hs, -.016 * hs, .048 * hs); }
    j['hp' + k] = [s * hw, .90, 0]; j['kn' + k] = [s * (hw + .01), .50, .01]; j['ft' + k] = [s * (hw + .015), .09, -.01];
  }
  return j;
}

function parts(o, j) {
  const out = [], T = o.limb, b = o.belly, skin = o.skin, lo = o.low ? 1.9 : 1;
  const add = (color, res, k, prims, m = 1, x = {}) => out.push({ color: new THREE.Color(color), res: res * lo, k, prims, m, ...x });
  const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const c = o.chestW, topC = o.top;
  // ---- tronco/camisa
  const torso = [
    ell([0, 1.30, 0], [c, .17, .115 + b * .25], { b: 'chest', k: .08 }),
    ell([0, 1.12, b * .22], [c * .82 + b * .55, .19, .10 + b], { b: b > .04 ? 'belly' : 'spine', k: .09 }), ell([0, 1.12, -.02], [c * .8, .16, .08], { b: 'spine', k: .09 }),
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
      cap(sh, el, (sl > 0 && sl < 1 ? .046 : .053) * T, .042 * T, { b: 'sh' + K, k: .03 }), ell(mid(sh, el, .5).map((v, i) => i === 2 ? .012 : v), sl > 0 && sl < 1 ? [.036 * T, .05 * T, .036 * T] : [.05 * T, .06 * T, .052 * T], { b: 'sh' + K, k: sl > 0 && sl < 1 ? .02 : .05 }),
      cap(el, ha, .043 * T, .030 * T, { b: 'el' + K, k: .03 }));
    // mãos
    const d = [s * S, -S, 0], hp = (u, v, w) => [ha[0] + d[0] * u + s * S * v, ha[1] + d[1] * u + S * v, w], hs = 1.02 + .2 * T;
    const hz = hs * MAO, hand = [cap(mid(el, ha, .8), ha, .029 * T, .028 * T, { b: 'el' + K, k: .02 }), ell(hp(.034 * hz, .003, 0), [.034 * hz, .030 * hz, .037 * hz], { b: 'ha' + K, k: .02 }), ell(hp(.016 * hz, -.006, .020 * hz), [.022 * hz, .020 * hz, .02 * hz], { b: 'ha' + K, k: .02 })];
    for (let f = 0; f < 4; f++) { const z = (.030 - f * .0195) * hz, l = [.112, .122, .117, .098][f] * hz, m = l * .5 + .034 * hz, B = f ? 'md' : 'ix', r = [.0128, .0132, .0128, .0116][f] * hz; if (o.low) { hand.push(cap(hp(.05 * hz, 0, z), hp(l * .9, -.012, z), r * 1.2, r, { b: 'ha' + K, k: .01 })); continue; } hand.push(cap(hp(.052 * hz, 0, z), hp(m, 0, z), r * 1.06, r, { b: B + 'a' + K, k: .007 }), cap(hp(m, 0, z), hp(l, -.006 * hz, z), r, r * .84, { b: B + 'b' + K, k: .007 })); }
    if (!o.low) hand.push(cap(hp(.024 * hz, -.005, .028 * hz), hp(.050 * hz, -.016 * hz, .048 * hz), .0165 * hz, .0150 * hz, { b: 'tha' + K, k: .012 }), cap(hp(.050 * hz, -.016 * hz, .048 * hz), hp(.080 * hz, -.026 * hz, .056 * hz), .0145 * hz, .0115 * hz, { b: 'thb' + K, k: .008 }));
    add(skin, .0062, .010, hand, 0, { fall: .0035 });
  }
  if (o.sleeve < 1.5) { arms.push(ell([0, 1.36, 0], [.06, .05, .05], { b: 'chest' })); add(skin, .0125, .03, arms, 0); }
  // pescoço + decote
  add(skin, .013, .03, [cap([0, 1.36, -.005], [0, 1.55, .012], .058 * o.neck, .05 * o.neck, { b: 'neck' }), ell([0, 1.375, .03 + b * .1], [c * .5, .065, .072 + b * .12], { b: 'chest', k: .05 })], 0);
  torso.push(ell([0, 1.50, .05 + b * .12], [.085 * o.neck, .10, .09], { sub: 1, k: .01 }));
  if (o.sleeve === 0) torso.push(ell([0, 1.52, .04], [.12, .12, .2], { sub: 1 }));
  if (o.bottom !== 'dress') torso.push(rbox([0, .76, 0], [.6, .105, .5], .001, { sub: 1, k: .004 }));
  if (o.bottom === 'dress') torso.push(cap([0, 1.0, b * .1], [0, .56, b * .1], .13 + b * .6, .235 + b * .75, { b: 'hips', flat: 1, k: .06 }));
  add(topC, .0118, .06, torso);
  if (o.jacket) { // jaqueta aberta sobre a camisa
    const J = torso.filter(p => !p.sub).map(p => ({ ...p, f: (x, y, z) => p.f(x, y, z) - .014, box: p.box.map(q => [q[0] - .014, q[1] + .014]) }));
    J.push(rbox([0, 1.1, .3], [o.open || .07, .6, .3], .01, { sub: 1 }), rbox([0, .72, 0], [.6, .13, .5], .001, { sub: 1, k: .004 }), ell([0, 1.50, .05], [.09 * o.neck, .11, .1], { sub: 1 }));
    add(o.jacket, .0118, .06, J, 1, { hem: 1 });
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
      add(o.shoe, .011, .035, [ell([x, .062, .015], [.052, .058, .075], { b: 'ft' + K }), ell([x, .052, .095], [.054, .042, .085], { b: 'ft' + K }), rbox([x, -.04, .05], [.2, .05, .3], .001, { sub: 1 })], 4);
      add(o.sole || '#f4efe6', .012, .01, [cap([x, .018, -.035], [x, .018, .125], .058, .060, { b: 'ft' + K }), rbox([x, .075, .05], [.2, .042, .3], .001, { sub: 1, k: .004 }), rbox([x, -.05, .05], [.2, .05, .3], .001, { sub: 1, k: .004 })], 5);
    } else {
      const x = f[0]; add(skin, .011, .025, [ell([x, .06, 0], [.036, .055, .05], { b: 'ft' + K }), ell([x, .032, .07], [.046, .028, .085], { b: 'ft' + K }), ...[-2, -1, 0, 1, 2].map(q => ell([x + q * .018, .022, .145 - Math.abs(q) * .008], [.011, .012, .016], { b: 'ft' + K, k: .006 }))], 0);
    }
  }
  if (o.bottom !== 'dress') add(o.pants, .012, .05, pants, o.bottom === 'jeans' ? 2 : 1);
  if (legs.length) add(skin, .013, .03, legs, 0);
  if (o.belt) add(o.belt, .0135, .01, [ell([0, .872, b * .1], [o.hw + .096 + b * .42, .10, .126 + b * .6], { b: 'hips' }), rbox([0, .70, 0], [.6, .14, .5], .001, { sub: 1, k: .004 }), rbox([0, 1.01, 0], [.6, .13, .5], .001, { sub: 1, k: .004 })], 4);
  // ---- cabeça
  const H = [0, 1.665, .015], h = (x, y, z) => [H[0] + x, H[1] + y, H[2] + z], g = o.face, hb = { b: 'head' };
  const head = [ell(h(0, .035, -.012), [.128 * g.w, .135, .138], { ...hb, k: .05 }), ell(h(0, -.055, .018), [.098 * g.jaw, .095, .105], { ...hb, k: .06 }),
    ell(h(0, -.125 - g.chin * .02, .062 + g.chin * .012), [.045 * g.jaw, .036, .042], { b: 'jaw', k: .045 }), ell(h(0, -.105, .03), [.070 * g.jaw, .042, .055], { b: 'jaw', k: .05 }), ell(h(0, -.052, .088), [.062, .045, .04], { ...hb, k: .04 }),
    ell(h(.062, -.035, .072), [.04 * g.cheek, .034 * g.cheek, .036], { ...hb, k: .04 }), ell(h(-.062, -.035, .072), [.04 * g.cheek, .034 * g.cheek, .036], { ...hb, k: .04 }),
    ell(h(0, .052, .112), [.085, .018, .022], { ...hb, k: .035 }),
    cap(h(0, .03, .122), h(0, -.012, .135 + g.nose * .022), .013, .017 * g.noseW, { ...hb, k: .02 }), ell(h(0, -.018, .137 + g.nose * .024), [.021 * g.noseW, .017, .02], { ...hb, k: .015 }),
    ell(h(.017 * g.noseW, -.022, .128 + g.nose * .012), [.012, .011, .014], { ...hb, k: .012 }), ell(h(-.017 * g.noseW, -.022, .128 + g.nose * .012), [.012, .011, .014], { ...hb, k: .012 }),
    ell(h(.128 * g.w, .0, -.005), [.017, .036 * g.ear, .025 * g.ear], { ...hb, k: .015 }), ell(h(-.128 * g.w, .0, -.005), [.017, .036 * g.ear, .025 * g.ear], { ...hb, k: .015 }),
    ell(h(.050, .018, .150), [.030, .026, .03], { ...hb, sub: 1, k: .025 }), ell(h(-.050, .018, .150), [.030, .026, .03], { ...hb, sub: 1, k: .025 })];
  add(skin, .0068, .03, head, 0, { fall: .02, rosto: 1 });
  hair(o, h, add, hb, g);
  return out;
}

function hair(o, h, add0, hb, g) {
  const add = (c, r, k, p, m = 3) => add0(c, r, k, p, m), B1 = { b: 'h1' }, B2 = { b: 'h2' };
  const c = o.hair, r = .0082, W = .128 * g.w;
  const faceCut = [ell(h(0, -.045, .125), [.112 * g.w, .115, .10], { sub: 1, k: .02 })];
  const shell = (e = .014) => ell(h(0, .045, -.02), [W + e, .137 + e, .142 + e], { ...hb, k: .03 });
  const lowcut = y => rbox(h(0, y - .3, 0), [.4, .3, .4], .001, { sub: 1, k: .02 });
  const lock = (a, b, r1, r2, x = {}) => cap(h(...a), h(...b), r1, r2, { ...hb, k: .018, ...x });
  switch (o.style) {
    case 'gel': { const L = [shell(.008), ...faceCut, lowcut(.0)];
      for (let i = 0; i < 9; i++) for (let q = 0; q < 3; q++) { const x = (i - 4) * .026, z = .10 - q * .075; L.push(lock([x, .13 - Math.abs(x) * .45, z], [x * 1.25, .215 - Math.abs(x) * .5 - q * .012, z + .05 - q * .02], .024, .004, B1)); }
      add(c, r, .02, L); break; }
    case 'long': { const L = [shell(.018), ...faceCut, ell(h(0, .09, .08), [.10, .055, .06], { ...hb, k: .03 })];
      for (const s of [1, -1]) { L.push(lock([.02 * s, .15, .10], [.115 * s, .02, .10], .026, .022), lock([.115 * s, .02, .10], [.13 * s, -.16, .055], .024, .026, { b: 'hf' + (s > 0 ? 'L' : 'R') }), lock([.13 * s, -.16, .055], [.105 * s, -.30, .075], .028, .006, { b: 'hf' + (s > 0 ? 'L' : 'R') })); }
      for (let i = -3; i <= 3; i++) L.push(lock([i * .036, .02, -.12 + Math.abs(i) * .012], [i * .044, -.22, -.12 + Math.abs(i) * .015], .045, .04, B1), lock([i * .044, -.22, -.12 + Math.abs(i) * .015], [i * .048, -.37 + Math.abs(i) * .015, -.085], .04, .01, B2));
      add(c, r, .02, L); break; }
    case 'curly': { const L = [shell(.014), ...faceCut]; let a = 0;
      for (let i = 0; i < 46; i++) { a += 2.39996; const y = 1 - i / 45 * 1.5, q = Math.sqrt(Math.max(0, 1 - y * y)), x = Math.cos(a) * q, z = Math.sin(a) * q; if (z > .42 && y < .45) continue; L.push(ell(h(x * .152, .04 + y * .155, -.02 + z * .155), [.042, .042, .042], { b: y > -.1 ? 'h1' : 'head', k: .008 })); }
      add(c, r, .01, L); if (o.band) { const B = []; for (let i = 0; i < 12; i++) { const q = t => h(Math.cos(t) * .172, .04 + Math.sin(t) * .172, .062); B.push(cap(q(i / 12 * Math.PI), q((i + 1) / 12 * Math.PI), .022, .022, B1)); } add(o.band, .009, .01, B, 1); } break; }
    case 'bob': { const L = [shell(.02), ...faceCut, ell(h(0, .1, .085), [.105, .045, .055], { ...hb, k: .03 })]; for (const s of [1, -1]) L.push(lock([.12 * s, .04, .05], [.125 * s, -.10, .05], .038, .03, { b: 'hf' + (s > 0 ? 'L' : 'R') })); L.push(ell(h(0, -.03, -.06), [.15, .1, .1], { b: 'h1', k: .04 })); add(c, r, .02, L); break; }
    case 'pony': add(c, r, .02, [shell(.012), ...faceCut, lowcut(-.05), lock([0, .10, -.14], [0, .09, -.21], .03, .045, B1), lock([0, .09, -.21], [0, -.14, -.24], .05, .012, B2), lock([-.08, .11, .09], [.08, .13, .10], .02, .02)]); break;
    case 'bun': add(c, r, .02, [shell(.012), ...faceCut, lowcut(-.05), ell(h(0, .19, -.05), [.065, .055, .065], { b: 'h1', k: .015 }), lock([-.08, .11, .09], [.08, .13, .10], .02, .02)]); break;
    case 'bald': add(c, r, .02, [ell(h(0, -.005, -.03), [W + .012, .075, .135], hb), ell(h(0, 0, .12), [.12, .2, .12], { sub: 1 })]); break;
    case 'short': add(c, r, .02, [shell(.007), ...faceCut, lowcut(.01)]); break;
    case 'afro': add(c, r, .02, [ell(h(0, .075, -.03), [.19, .175, .18], B1), ...faceCut, lowcut(-.07)]); break;
  }
  if (o.cap) { // boné
    add(o.cap, r, .012, [shell(.022), lowcut(.052), cap(h(0, .062, .10), h(0, .052, .20), .002, .002, hb), rbox(h(0, .06, .17), [.095, .008, .075], .007, { ...hb, k: .03 })], 1);
  }
  if (o.bandana) add(o.bandana, r, .012, [shell(.018), lowcut(.05), lock([0, .05, -.16], [.05, -.05, -.21], .02, .006, B1), lock([0, .05, -.16], [-.03, -.06, -.20], .02, .006, B1)], 1);
  if (o.low) { add('#15121c', .0095, .01, [ell(h(.05, .018, .125), [.04, .028, .03], hb), ell(h(-.05, .018, .125), [.04, .028, .03], hb), cap(h(-.05, .024, .15), h(.05, .024, .15), .01, .01, hb)], 5); add('#fff', .0095, .01, [ell(h(0, -.066, .125), [.034, .013, .02], hb)], 5); }
  if (o.mustache) add(c, .007, .012, [cap(h(0, -.044, .145), h(.045, -.060, .125), .014, .006, hb), cap(h(0, -.044, .145), h(-.045, -.060, .125), .014, .006, hb)]);
  if (o.beard) add(c, .0095, .02, [ell(h(0, -.075, .022), [.108 * g.jaw, .085, .115], hb), ell(h(0, -.03, .13), [.075, .066, .05], { sub: 1 }), rbox(h(0, .27, 0), [.4, .3, .4], .001, { sub: 1 })]);
  if (o.police) { add('#1b2547', r, .012, [ell(h(0, .13, -.01), [.165, .055, .165], hb), cap(h(0, .06, -.01), h(0, .10, -.01), .001, .001, hb), ell(h(0, .085, -.01), [W + .02, .045, .152], hb), rbox(h(0, .068, .16), [.085, .007, .05], .006, { ...hb, k: .02 })], 1); add('#ffd23e', .008, .01, [ell(h(0, .135, .150), [.022, .028, .012], hb)], 6); }
}

const cache = new Map(), rubor = new THREE.Color('#d8452e'), suave = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
function build(o) {
  const j = joints(o), P = [], N = [], C = [], I = [], SI = [], SW = [], M = [], L = parts(o, j).map(q => ({ q, m: mesh(q.prims, q.res, q.k) }));
  // campo global (com descarte por caixa) para oclusão e espessura
  const campo = (x, y, z) => { let d = 1; for (const { q, m } of L) { let e = 1e9; for (const p of m.add) { if (x < p.box[0][0] - .09 || x > p.box[0][1] + .09 || y < p.box[1][0] - .09 || y > p.box[1][1] + .09 || z < p.box[2][0] - .09 || z > p.box[2][1] + .09) continue; const v = p.f(x, y, z); if (v < e) e = v; } if (e < d) { for (const p of q.prims) if (p.sub) e = Math.max(e, -p.f(x, y, z)); if (e < d) d = e; } } return d; };
  for (const { q, m } of L) {
    const off = P.length / 3, fall = q.fall || .022;
    for (let i = 0; i < m.P.length; i += 3) {
      const x = m.P[i], y = m.P[i + 1], z = m.P[i + 2], nx = m.N[i], ny = m.N[i + 1], nz = m.N[i + 2], w = {};
      let mn = 1e9; const ds = m.add.map(p => { const d = p.f(x, y, z); if (d < mn) mn = d; return d; });
      m.add.forEach((p, a) => { const v = Math.exp(-(ds[a] - mn) / fall); w[p.b] = Math.max(w[p.b] || 0, v); });
      if (o.bottom === 'dress' && y < .85 && w.hips > .5) { const t = Math.min(1, (.85 - y) / .3) * .55, sL = Math.min(1, Math.max(0, .5 + x * 4)); w.hpL = t * sL; w.hpR = t * (1 - sL); w.hips = 1 - t; }
      if (q.hem && y < 1.24 && nz > -.4) { const t = suave(1.24, .92, y) * .75 * suave(-.02, .06, z) * suave(.24, .16, Math.abs(x)); for (const k in w) w[k] *= 1 - t; w[x > 0 ? 'jkL' : 'jkR'] = t; }
      const e = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = e.reduce((a, b) => a + b[1], 0);
      for (let a = 0; a < 4; a++) { SI.push(e[a] ? BONES.indexOf(e[a][0]) : 0); SW.push(e[a] ? e[a][1] / s : 0); }
      let ao = 1, th = 0; if (!o.low) { ao = 0; for (const [h, k] of [[.012, .4], [.032, .35], [.07, .25]]) ao += k * Math.min(1, Math.max(0, campo(x + nx * h, y + ny * h, z + nz * h) / h)); ao = Math.pow(ao, 1.15); if (q.m === 0) th = suave(-.006, .012, campo(x - nx * .030, y - ny * .030, z - nz * .030)); }
      const c = q.color.clone(); if (q.rosto) { const f = o.face, Y = y - 1.665, Z = z - .015; let r = .30 * Math.exp(-((Math.abs(x) - .066) ** 2 + (Y + .035) ** 2) / .0011) * suave(.04, .08, Z) + .34 * suave(.130, .160, Z) * Math.exp(-(x * x + (Y + .015) ** 2) / .0009) + .25 * suave(.115, .135, Math.abs(x)); if (o.lips) r *= 1.15; c.lerp(rubor, r * .55); if (o.barba) { const b = suave(-.03, -.07, Y) * suave(-.02, .05, Z) * .22; c.lerp(new THREE.Color('#2a2428'), b); } } else if (q.fall === .0035) { c.lerp(rubor, .10 * suave(.08, .13, Math.abs(nz) * .1 + (1 - ao) * .2)); }
      P.push(x, y, z); N.push(nx, ny, nz); C.push(c.r, c.g, c.b); M.push(q.m, ao, th);
    }
    for (const i of m.I) I.push(i + off);
  }
  // relevo do rosto na região da boca (para a boca acompanhar a superfície)
  const cab = L.find(l => l.q.rosto).m.field, G = [], n = 25; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = (b / (n - 1) - .5) * .16, y = 1.665 - .16 + a / (n - 1) * .14; let z = .26; for (let i = 0; i < 40; i++) { const d = cab(x, y, z); if (d < .0004 || z < 0) break; z -= d * .8; } G.push(Math.max(z, .02)); }
  const g = new THREE.BufferGeometry(), F = THREE.Float32BufferAttribute;
  g.setAttribute('position', new F(P, 3)); g.setAttribute('normal', new F(N, 3)); g.setAttribute('color', new F(C, 3)); g.setAttribute('aM', new F(M, 3));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new F(SW, 4)); g.setIndex(I);
  return { g, j, G };
}

const D = { h: 1.75, sw: .19, hw: .092, chestW: .185, belly: .02, limb: 1, leg: 1, neck: 1, sleeve: .55, bottom: 'jeans', shoe: '#f2f2f2', skin: '#e8b18c', top: '#fff', pants: '#36517f', hair: '#2a1a12', style: 'short', eye: '#5a3a20', brow: null };
const FD = { w: 1, jaw: 1, chin: 0, nose: 1, noseW: 1, cheek: 1, ear: 1 };
const matBody = corpo(), Q = THREE.Quaternion, E = THREE.Euler, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = x => x * x * (3 - 2 * x), PI = Math.PI, sin = Math.sin, cos = Math.cos;
const veste = (geo, cor, m = 0) => { const n = geo.attributes.position.count, c = new THREE.Color(cor), a = new Float32Array(n * 3), b = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a.set([c.r, c.g, c.b], i * 3); b.set([m, 1, 0], i * 3); } geo.setAttribute('color', new THREE.BufferAttribute(a, 3)); geo.setAttribute('aM', new THREE.BufferAttribute(b, 3)); return geo; };
function olho(cor) { // globo ocular com íris, anel escuro, sombra da pálpebra e brilho fixo
  const m = new THREE.MeshStandardMaterial({ color: '#c9c4be', roughness: .16 }); const c = new THREE.Color(cor);
  m.userData.dil = { value: 1 };
  m.onBeforeCompile = s => { s.uniforms.uI = { value: c }; s.uniforms.uDil = m.userData.dil; s.vertexShader = 'varying vec3 vO; varying vec3 vE;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = normalize(position); vE = normalize(normalMatrix * normal);');
    s.fragmentShader = 'uniform vec3 uI; uniform float uDil; varying vec3 vO; varying vec3 vE;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float a = acos(clamp(vO.z, -1., 1.)), an = atan(vO.y, vO.x); float iris = 1. - smoothstep(.49, .53, a), pup = 1. - smoothstep(.20 * uDil, .235 * uDil, a), rad = smoothstep(.18, .5, a);
      float fib = .5 + .5 * sin(an * 23. + sin(an * 7.) * 2.) * sin(an * 41. + 1.); vec3 ic = uI * (.75 + fib * .7) * mix(1.9, .8, rad); ic = mix(ic, uI * .12, smoothstep(.42, .50, a)); ic = mix(ic, uI * 2.6 + .06, .5 * smoothstep(.1, -.5, vO.y / max(a, .1)) * (1. - pup));
      diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.93, .74, .70), smoothstep(.75, 1.25, a)), ic, iris); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.004), pup);`)
      .replace('#include <opaque_fragment>', `vec3 vn = normalize(vE); float b1 = smoothstep(.972, .984, dot(vn, normalize(vec3(-.30, .42, .86)))), b2 = smoothstep(.989, .995, dot(vn, normalize(vec3(.30, -.24, .92)))); outgoingLight += vec3(1.25) * b1 + vec3(.35) * b2;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'olho'; return m;
}
const DEDOS = { relax: [.38, .55, .15], abre: [.02, .06, -.25], punho: [1.45, 1.5, .75], aponta: [.03, 1.5, .8], joia: [1.45, 1.5, -.55], pinca: [.85, .45, .55], garra: [.65, .7, .1], segura: [1.02, 1.08, .55], plano: [0, 0, .25], v: [.03, .9, .8] };
// poses de gesto: [frente, lado, cotovelo, giro, mão{flex, giro}, dedos]
export const GESTOS = {
  abre: { D: [.62, .38, 1.15, -.25, [-.25, 1.1], 'abre'], ambos: 1 }, oferece: { D: [.95, .22, .75, -.1, [-.2, 1.5], 'abre'] }, aponta: { D: [1.42, .10, .22, 0, [0, .2], 'aponta'] }, avisa: { D: [.75, .18, 1.95, 0, [0, .1], 'aponta'], bate: .35 },
  ombros: { D: [.35, .42, 1.75, -.55, [-.5, 1.5], 'abre'], ambos: 1, clav: .32 }, peito: { D: [.52, -.05, 2.05, .35, [.35, -.2], 'plano'] }, corta: { D: [.95, .05, 1.0, 0, [0, .1], 'plano'], bate: .5 }, conta: { D: [.78, .12, 1.95, .1, [0, .3], 'v'], bate: .15 },
  joia: { D: [1.05, .05, 1.1, 0, [0, 0], 'joia'] }, para: { D: [1.25, .12, .55, 0, [-1.15, -1.3], 'abre'], ambos: 1 }, cabeca: { D: [2.35, .55, 2.05, .2, [0, 0], 'garra'], ambos: 1 }, punho: { D: [.95, .30, 1.95, 0, [0, 0], 'punho'], bate: .5 },
  reza: { D: [.95, -.18, 1.35, .30, [-.1, 0], 'plano'], ambos: 1, bate: .15 }, boca: { D: [1.25, .25, 2.2, .35, [.2, 0], 'plano'] }, tchau: { D: [2.35, .35, .7, 0, [-.2, -1.4], 'abre'], abana: 1 }, chama: { D: [1.15, .25, 1.1, 0, [.3, 1.5], 'garra'], bate: .6 }, comemora: { D: [2.85, .28, .35, 0, [0, 0], 'punho'], ambos: 1, bate: .4 }, nada: {},
};
export const REL = { passo: 0, dt: 1 / 192, t: 0, piso: () => 0 }; // relógio da simulação
const rv = new V3(), qa = new Q(), qb = new Q(), va = new V3(), vb = new V3(), vc = new V3(), ma = new THREE.Matrix4(), mb = new THREE.Matrix4(), ORD = new E();
const log = (q, o) => { if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const s = Math.hypot(q.x, q.y, q.z); if (s < 1e-7) return o.set(q.x * 2, q.y * 2, q.z * 2); const a = 2 * Math.atan2(s, q.w) / s; return o.set(q.x * a, q.y * a, q.z * a); };
const gira = (q, w, dt) => { const a = w.length() * dt; if (a < 1e-9) return; rv.copy(w).normalize(); q.premultiply(qb.setFromAxisAngle(rv, a)).normalize(); };
const mola = (st, alvo, f, z, dt) => { const k = 6.2832 * f; qa.copy(st.q).invert().premultiply(alvo); log(qa, va); st.w.addScaledVector(va, k * k * dt).multiplyScalar(1 / (1 + 2 * z * k * dt)); gira(st.q, st.w, dt); };
const molaV = (st, alvo, f, z, dt) => { const k = 6.2832 * f; st.v.addScaledVector(va.copy(alvo).sub(st.p), k * k * dt).multiplyScalar(1 / (1 + 2 * z * k * dt)); st.p.addScaledVector(st.v, dt); };
const MOLAS = { hips: [4.2, .75], spine: [3.4, .62], chest: [3.1, .55], neck: [3.4, .5], head: [3.0, .52], clL: [4, .6], clR: [4, .6], shL: [3.7, .62], shR: [3.7, .62], elL: [3.9, .55], elR: [3.9, .55], haL: [3.6, .45], haR: [3.6, .45], hpL: [4, .7], hpR: [4, .7], knL: [4.2, .65], knR: [4.2, .65], ftL: [4, .6], ftR: [4, .6] };
const h1 = n => { const x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, ruido = (t, s) => { const i = Math.floor(t), f = ss(t - i); return (h1(i + s * 57.3) * (1 - f) + h1(i + 1 + s * 57.3) * f) * 2 - 1; };
let NID = 0;

export class Char {
  constructor(spec, key) {
    const o = this.o = { ...D, ...spec, face: { ...FD, ...spec.face } }; this.id = ++NID;
    if (key && !cache.has(key)) cache.set(key, build(o));
    const X0 = key ? cache.get(key) : build(o); X0.g2 ||= reduz(X0.g, o.low ? .30 : .36, o.low ? .012 : .004); const { j, G, g2: g } = X0;
    this.j = j; this.G = G; this.s = o.h / 1.88;
    this.root = new THREE.Group(); this.b = {};
    const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; this.b[n] = b; return b; });
    BONES.forEach(n => { const p = PARENT[n], a = j[n], q = p ? j[p] : [0, 0, 0]; this.b[n].position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); this.b[n].userData.p = this.b[n].position.clone(); if (p) this.b[p].add(this.b[n]); });
    const m = this.mesh = new THREE.SkinnedMesh(g, matBody), inner = this.inner = new THREE.Group(); inner.scale.setScalar(this.s); this.root.add(inner);
    inner.add(this.b.hips, m); inner.updateMatrixWorld(true); m.bind(new THREE.Skeleton(bones)); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false;
    this.b.head.scale.setScalar(o.low ? 1.22 : 1.26); this.cab = o.low ? 1.22 : 1.26;
    this.d = {}; for (const n in MOLAS) this.d[n] = { q: new Q(), w: new V3() }; this.dm = { L: { p: new V3(), v: new V3(), w: 0 }, R: { p: new V3(), v: new V3(), w: 0 } }; this.dh = { p: new V3(), v: new V3() }; this.fx = { L: {}, R: {} }; this.dd = { L: [.4, .5, .1], R: [.4, .5, .1] };
    this.balanco = { h1: [[0, -.10, -.02], 3.2, .22, .55], h2: [[0, -.16, .0], 2.3, .16, .9], hfL: [[0, -.22, 0], 2.6, .2, .6], hfR: [[0, -.22, 0], 2.6, .2, .6], jkL: [[0, -.26, .02], 2.8, .22, .5], jkR: [[0, -.26, .02], 2.8, .22, .5] };
    if (['gel', 'curly', 'afro', 'bun'].includes(o.style)) this.balanco.h1 = [[0, .12, 0], { gel: 6.5, bun: 5.5, curly: 4.2, afro: 3.8 }[o.style], .18, .28];
    if (o.low) this.balanco = {}; this.bs = {}; for (const k in this.balanco) this.bs[k] = { p: new V3(), v: new V3() }; this.bar = { p: new V3(), v: new V3() };
    this.loc = { ph: h1(this.id), v: new V3() }; this.R = {}; this.passo = -9; this.exp = {}; this.pose0 = {};
    if (!o.low) this.makeFace(); this.gear();
  }
  makeFace() {
    const o = this.o, H = this.b.head, y0 = 1.665 - 1.52, z0 = .005; this.eyes = [];
    const add = (geo, mat, p, par = H) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); par.add(m); return m; }, ms = olho(o.eye); this.ms = ms;
    const pal = new THREE.Color(o.skin).multiplyScalar(o.lash ? .74 : .92); if (o.lash) pal.lerp(new THREE.Color('#7a3a5a'), .25);
    for (const s of [1, -1]) {
      const e = new THREE.Group(); e.position.set(.0505 * s, y0 + .018, z0 + .104); H.add(e); e.scale.setScalar(1.24);
      const ball = new THREE.Group(); ball.scale.set(1.04, 1.02, .84); e.add(ball); const g = add(new THREE.SphereGeometry(.0335, 32, 24), ms, [0, 0, 0], ball);
      const lg = () => veste(new THREE.SphereGeometry(.0362, 28, 12, 0, PI * 2, 0, PI / 2), pal), lid = add(lg(), matBody, [0, 0, 0], e), low = add(lg(), matBody, [0, 0, 0], e); lid.scale.set(1.06, 1.03, .88); low.scale.set(1.05, 1.03, .87);
      const cil = (r, m, par) => add(veste(new THREE.TorusGeometry(.0366, r, 6, 24, PI).rotateX(PI / 2), '#120c10', 3), matBody, [0, 0, 0], par); cil(o.lash ? .0026 : .0012, 0, lid); if (o.lash) for (let i = 0; i < 5; i++) { const a = .35 + i * .22, c = add(veste(new THREE.ConeGeometry(.0016, .016, 5).translate(0, .008, 0), '#120c10', 3), matBody, [cos(a) * .0366 * s, .001, sin(a) * .0366], lid); c.rotation.set(1.05, 0, -s * (.9 - i * .15)); }
      const tb = (o.thickBrow || .0068) * 1.15, k = o.lash ? .72 : 1, bg = mesh([cap([-.024 * s, -.002, 0], [.004 * s, .005, .002], tb * k, tb * 1.05 * k), cap([.004 * s, .005, .002], [.031 * s, -.004, -.008], tb * k, tb * .42 * k)], .0034, .008), G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(bg.P, 3)); G.setAttribute('normal', new THREE.BufferAttribute(bg.N, 3)); G.setIndex(bg.I);
      const br = add(veste(G, o.brow || o.hair, 3), matBody, [.052 * s, y0 + .070, z0 + .134]); br.scale.set(1.12, 1.15, 1);
      this.eyes.push({ s, e, g, lid, low, br, by: y0 + .070 });
    }
    // boca: lábios com volume, interior, dentes e língua redesenhados a cada quadro
    const NL = 36, NS = 6, L = new THREE.BufferGeometry(), I = []; for (let i = 0; i < NL; i++) for (let k = 0; k < NS; k++) { const a = i * NS + k, b = ((i + 1) % NL) * NS + k, c = i * NS + (k + 1) % NS, d = ((i + 1) % NL) * NS + (k + 1) % NS; I.push(a, b, c, b, d, c); }
    L.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(NL * NS * 3), 3)); L.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(NL * NS * 3), 3)); L.setIndex(I); veste(L, o.lips || new THREE.Color(o.skin).lerp(new THREE.Color('#a8322e'), .42).multiplyScalar(.80), 0); L.boundingSphere = new THREE.Sphere(new V3(), 1);
    const faixa = n => { const g = new THREE.BufferGeometry(), I = []; g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Float32Array.from({ length: n * 6 }, (_, i) => i % 3 === 2 ? 1 : 0), 3)); for (let i = 0; i < n - 1; i++) I.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); g.setIndex(I); g.boundingSphere = new THREE.Sphere(new V3(), 1); return g; };
    const f = (c, r) => { const m = add(faixa(18), new THREE.MeshStandardMaterial({ color: c, roughness: r, side: THREE.DoubleSide }), [0, 0, 0]); m.frustumCulled = false; return m; };
    const lab = add(L, matBody, [0, 0, 0]); lab.frustumCulled = false; this.mouth = { lab, dentro: f('#160306', .9), cima: f('#a8a296', .4), baixo: f('#8f887c', .4), lingua: f('#7e2a30', .5), NL, NS };
  }
  zf(x, y) { const n = 25, a = cl((y + 1.52 - (1.665 - .16)) / .14 * (n - 1), 0, n - 1.001), b = cl((x / .16 + .5) * (n - 1), 0, n - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, G = this.G; return (G[i * n + j] * (1 - v) + G[i * n + j + 1] * v) * (1 - u) + (G[(i + 1) * n + j] * (1 - v) + G[(i + 1) * n + j + 1] * v) * u - .01; }
  setMouth(open, smile, wide, bico = 0, torto = 0) {
    const M = this.mouth, w = .041 * (1 + wide * .32 + Math.max(0, smile) * .16) * (1 - open * .12) * (1 - bico * .45), H = .046 * open * (1 + bico * .25), cy = 1.665 - .068 - 1.52, r0 = this.o.lips ? .0064 : .0046, rl = r0 * (1 + bico * .5);
    const jd = open * .016, linha = u => smile * .019 * (u * u - .42) + torto * u * .007, sup = u => linha(u) + (1 - u * u) * H * .24 + (1 - Math.abs(u)) * .0012, inf = u => linha(u) - Math.sqrt(Math.max(0, 1 - u * u)) * H * .80, zz = (x, y) => this.zf(x, cy + y + (y < 0 ? jd * cl(-y / .04) : 0)) + bico * .007;
    const p = M.lab.geometry.attributes.position, nn = M.lab.geometry.attributes.normal, c = [], NL = M.NL, NS = M.NS;
    for (let i = 0; i < NL; i++) { const a = i / NL * 2 * PI, u = cos(a), y = sin(a) >= 0 ? sup(u) : inf(u); c.push([u * w, y + sin(a) * rl * .55, 0, Math.abs(sin(a)), sin(a)]); }
    for (let i = 0; i < NL; i++) { const [x, y, , e, sg] = c[i], [px, py] = c[(i + NL - 1) % NL], [qx, qy] = c[(i + 1) % NL], tx = qx - px, ty = qy - py, l = Math.hypot(tx, ty) || 1, ox = ty / l, oy = -tx / l, r = rl * (.35 + .65 * Math.sqrt(e)) * (sg < 0 ? 1.18 : .92), z = zz(x, y) + r * .15; for (let k = 0; k < NS; k++) { const b = k / NS * 2 * PI, cb = cos(b), sb = sin(b), q = i * NS + k; p.setXYZ(q, x + ox * cb * r * .9, cy + y + oy * cb * r * .9, z + sb * r); nn.setXYZ(q, ox * cb, oy * cb, sb); } }
    p.needsUpdate = nn.needsUpdate = true;
    const tira = (m, hi, lo, dz, k = 1) => { const a = m.geometry.attributes.position; for (let i = 0; i < 18; i++) { const u = i / 17 * 2 - 1, x = u * w * k, y1 = hi(u), y2 = Math.min(y1, lo(u)); a.setXYZ(i * 2, x, cy + y1, zz(x, y1) + dz); a.setXYZ(i * 2 + 1, x, cy + y2, zz(x, y2) + dz); } a.needsUpdate = true; };
    const ab = open > .05; M.dentro.visible = M.cima.visible = ab; M.baixo.visible = open > .45; M.lingua.visible = open > .22;
    if (ab) { tira(M.dentro, sup, inf, .0006); tira(M.cima, u => sup(u) - .0005, u => Math.max(inf(u) + .001, sup(u) - .0115 * (1 - u * u * .35)), .0014, .94); if (open > .22) tira(M.lingua, u => Math.max(inf(u), inf(u) + H * .36 * (1 - u * u)), inf, .0011, .72); if (open > .45) tira(M.baixo, u => inf(u) + .0062 * (1 - u * u * .5), inf, .0016, .66); }
    this.b.jaw.position.copy(this.b.jaw.userData.p); this.b.jaw.position.y -= jd; this.b.jaw.position.z -= open * .004;
  }
  // expressão pedida pelo plano; a simulação suaviza e mistura com fala, piscada e olhar
  face(p = {}) { this.fp = p; return this; }
  desenhaRosto({ smile = .2, open = 0, wide = 0, bico = 0, brow = 0, browY = 0, lid = .22, low = 0, gx = 0, gy = 0, dil = 1 }) {
    if (!this.eyes) return; this.setMouth(open, smile, wide, bico, this.fp?.torto || 0); this.ms.userData.dil.value = dil;
    for (const e of this.eyes) {
      e.g.rotation.set(cl(-gy * .55, -.5, .5), cl(gx * .65, -.62, .62), 0); const L = cl(lid - gy * .10, -.12, 1), lo = cl(low + Math.max(0, smile) * .22, 0, 1);
      e.lid.rotation.set(-1.15 + L * 2.0, 0, 0); e.low.rotation.set(PI + 1.0 - lo * .95, 0, 0);
      e.br.rotation.set(-.15, e.s * .32, e.s * (.10 - brow * .52)); e.br.position.y = e.by + browY * .021 - Math.max(0, brow) * .010; e.br.position.x = .052 * e.s - Math.max(0, brow) * .005 * e.s;
    }
  }
  gear() {
    const o = this.o, gold = toon('#f2b01e', { rough: .22, metal: 1, grain: .2 }), H = this.b.head, C = this.b.chest;
    const put = (geo, mat, p, par, r) => { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (r) m.rotation.set(...r); m.castShadow = true; par.add(m); return m; };
    if (o.chain) { const b = o.belly, G = this.corrente = new THREE.Group(); G.position.set(0, .155, .09 + b * .5); C.add(G); for (let i = 0; i < 23; i++) { const a = (i / 22 - .5) * 2.75; put(new THREE.TorusGeometry(.0125, .0048, 8, 14), gold, [sin(a) * .105, -cos(a) * .125, .018 + b * .25 + cos(a) * .034], G, [0, i % 2 ? .5 : -.5, i % 2 ? .8 : -.8]); } put(new THREE.CylinderGeometry(.036, .036, .012, 28), gold, [0, -.148, .064 + b * .32], G, [1.45, 0, 0]); put(new THREE.TorusGeometry(.034, .005, 8, 28), gold, [0, -.148, .071 + b * .32], G, [-.12, 0, 0]); this.bs.cor = { p: new V3(), v: new V3() }; }
    if (o.shades) { const m = new THREE.MeshPhysicalMaterial({ color: '#07060a', roughness: .06, metalness: .4, clearcoat: 1, envMapIntensity: 2.2 }); for (const s of [1, -1]) put(new THREE.CapsuleGeometry(.030, .024, 6, 20).rotateZ(PI / 2), m, [.049 * s, .165, .146], H).scale.set(1.1, 1.1, .35); put(new THREE.BoxGeometry(.05, .008, .008), m, [0, .172, .156], H); for (const s of [1, -1]) put(new THREE.BoxGeometry(.006, .010, .13), m, [.122 * s, .17, .075], H); }
    if (o.earring) { this.brincos = []; for (const s of [1, -1]) { const g = new THREE.Group(); g.position.set(.142 * o.face.w * s, .118, .01); H.add(g); put(new THREE.TorusGeometry(.02, .0036, 8, 22), gold, [0, -.02, 0], g, [0, PI / 2 - .4 * s, 0]); this.brincos.push(g); } }
  }
  // ---------- pose-alvo ----------
  reset(x = 0, y = 0, z = 0, ry = 0) {
    if (y === 0) y = REL.piso(x, z);
    if (this.passo !== REL.passo) { this.novo = this.passo < REL.passo - 1; this.passo = REL.passo; this.ry0 = this.root.rotation.y; } this.root.visible = true; this.solto = 0; this.vento = null; this.ofega = 0; this.vivo = 1;
    this.root.position.set(x, y, z); this.root.rotation.set(0, ry, 0); this.root.scale.setScalar(1); this.inner.position.set(0, 0, 0); this.inner.rotation.set(0, 0, 0); this.R = {}; this.modo = 'livre'; this.pes = null; this.bacia = null; this.G1 = null; this.dedosAlvo = { L: null, R: null }; this.maoAlvo = { L: null, R: null }; this.clav = [0, 0]; this.olhe = null; this.mexeu = {}; this.piso = y;
    for (const n of BONES) { const b = this.b[n]; b.rotation.set(0, 0, 0); b.position.copy(b.userData.p); }
    this.arm('L', .06, .12, .30); this.arm('R', .06, .12, .30); this.mexeu = {}; this.face(); return this;
  }
  arm(k, fwd = 0, side = 0, bend = 0, tw = 0) {
    delete this.R[k]; this.mexeu[k] = 1; if (fwd > 2.3) side = -side;
    const s = k === 'L' ? 1 : -1, q = new Q().setFromEuler(ORD.set(0, 0, side * s)), e = (x, y, z) => new Q().setFromEuler(ORD.set(x, y, z));
    q.multiply(e(-fwd, 0, 0)).multiply(e(0, tw * s, 0)).multiply(e(0, 0, -s * PI / 4)); this.b['sh' + k].quaternion.copy(q);
    this.bend(k, bend); return this;
  }
  bend(k, t) { const s = k === 'L' ? 1 : -1, d = new V3(s * S, -S, 0), a = d.clone().cross(new V3(0, 0, 1)).normalize(); this.b['el' + k].quaternion.setFromAxisAngle(a, t); }
  mao(k, flex = 0, giro = 0, dedos) { this.maoAlvo[k] = [flex, giro]; if (dedos) this.dedosAlvo[k] = dedos; return this; }
  dedos(k, n) { this.dedosAlvo[k] = n; return this; }
  gesto(n, k = 'R', forca = 1) { this.G1 = [n, k, forca]; return this; }
  olhar(x, y, z, w = 1) { this.olhe = [x, y, z, w]; return this; }
  leg(k, fwd = 0, knee = 0, out = 0, foot = 0) { const s = k === 'L' ? 1 : -1; this.b['hp' + k].rotation.set(-fwd, 0, out * s); this.b['kn' + k].rotation.x = knee; this.b['ft' + k].rotation.x = foot; if (this.modo !== 'livre') { this.modo = 'livre'; this.pes = null; } return this; }
  rot(n, x = 0, y = 0, z = 0) { this.b[n].rotation.set(x, y, z); if (n === 'head') this.mexeu.head = 1; return this; }
  reach(k, x, y, z, pole = [0, -1, -.25], w = 1) { this.R[k] = { v: new V3(x, y, z), pole, w }; return this; }
  hl(k, x, y, z, pole) { this.R[k] = { v: new V3(x, y, z), pole: pole || [0, -1, -.25], w: 1, corpo: 'inner' }; return this; }
  cruza() { return this.hl('L', -.14, 1.10, .29, [.9, -1, .1]).hl('R', .14, 1.15, .25, [.9, -1, .1]); }
  cintura() { return this.hl('L', .20, .97, .07, [2.2, .1, -.4]).hl('R', -.20, .97, .07, [2.2, .1, -.4]).dedos('L', 'garra').dedos('R', 'garra'); }
  cabeca() { return this.hl('L', .19, 1.80, .04, [2, -.2, .1]).hl('R', -.19, 1.80, .04, [2, -.2, .1]).dedos('L', 'garra').dedos('R', 'garra'); }
  nego(w = 0) { return this.hl('L', .34 + w, 1.24, .32).hl('R', -.34 + w, 1.24, .32).mao('L', -.9, -1.1, 'abre').mao('R', -.9, -1.1, 'abre'); }
  junta() { return this.hl('L', .035, 1.22, .28, [1, -1, 0]).hl('R', -.035, 1.22, .28, [1, -1, 0]).dedos('L', 'garra').dedos('R', 'garra'); }
  muque() { return this.hl('L', .40, 1.66, .04, [2.4, -.6, 0]).hl('R', -.40, 1.66, .04, [2.4, -.6, 0]).dedos('L', 'punho').dedos('R', 'punho'); }
  ouvido(k) { this.R[k] = { v: new V3((k === 'L' ? 1 : -1) * .17, .02, .05), pole: [1.6, -1, .3], w: 1, corpo: 'head' }; return this.dedos(k, 'segura'); }
  ground(y = 0) { y = y || REL.piso(this.root.position.x, this.root.position.z); this.piso = y; if (this.modo === 'livre') { this.root.updateMatrixWorld(true); const v = new V3(); let m = 1e9; for (const k of ['ftL', 'ftR']) { this.b[k].getWorldPosition(v); m = Math.min(m, v.y); } this.root.position.y += y + .09 * this.s - m; } return this; }
  sit() { this.leg('L', 1.5, 1.45, .06).leg('R', 1.5, 1.45, .06); this.rot('spine', -.06).rot('head', .04); this.mexeu.head = 0; this.sentado = 1; return this; }
  idle(t, a = 1) { this.modo = 'pe'; const p = this.id * 2.1, T = REL.t; this.rot('spine', .02 + ruido(T * .35, p) * .03 * a, ruido(T * .28, p + 1) * .07 * a); this.rot('head', ruido(T * .5, p + 2) * .05 * a, ruido(T * .42, p + 3) * .10 * a, ruido(T * .37, p + 4) * .06 * a); this.mexeu.head = 0;
    const w = this.peso = ss(cl(ruido(T * .22, p + 5) * 1.6 + .5)) * 2 - 1; this.bacia = [w * .028, -.012 - Math.abs(w) * .006, 0]; this.rot('hips', 0, w * .05, -w * .045); this.b.chest.rotation.z = w * .04; this.abre = .035; return this; }
  // locomoção: fase pela distância percorrida; pé de apoio parado no chão
  anda(corre, ph, a, T = 0) {
    const L = this.loc, v = Math.hypot(L.v.x, L.v.z) / this.s, par = v < .2, D = T || (corre ? cl(.7 + .34 * v, .9, 2.5) : cl(.55 + .62 * v, .5, 1.5)); L.D = D; L.corre = corre; if (par) L.ph = ph / (2 * PI); else if (!L.novo) L.ph += v * REL.dt / D; L.novo = 0; const p = ((L.ph % 1) + 1) % 1, st = corre ? .38 : .62, meia = st * (par ? (corre ? .5 : .45) * a : D) / 2;
    const c = cos(-this.root.rotation.y), sn = sin(-this.root.rotation.y), dx = par ? 0 : (L.v.x * c + L.v.z * sn) / (v * this.s), dz = par ? 1 : (-L.v.x * sn + L.v.z * c) / (v * this.s); this.pes = {}; this.modo = 'pes';
    for (const [K, s, o] of [['L', 1, 0], ['R', -1, .5]]) { const q = (p + o) % 1; let f, y = 0, r; if (q < st) { const u = q / st; f = meia * (1 - 2 * u); const k = cl((u - .55) / .45); y = k * k * (corre ? .13 : .10); r = -.32 * (1 - cl(u / .18)) * (corre ? .4 : 1) + k * k * .85; } else { const u = (q - st) / (1 - st), e = ss(u) * .75 + u * .25; f = meia * (2 * e - 1); y = corre ? .40 * a * sin(PI * Math.pow(u, .72)) + .13 * (1 - cl(u * 3)) : .085 * a * sin(PI * Math.pow(u, .8)) + .10 * (1 - cl(u * 2.5)); r = (corre ? 1.15 : .85) * (1 - ss(cl(u * 1.5))) - .32 * ss(cl(u * 1.8 - .8)) * (corre ? .4 : 1); if (corre) f += .10 * sin(PI * u); } const wd = this.o.hw * (corre ? .55 : .75); this.pes[K] = [s * wd + dx * f, .09 + y, dz * f + (corre ? .02 : 0), r * dz, s * .08]; }
    const w = 2 * PI * p, sw = cos(w), am = a * (corre ? 1 : .8); this.balA = sw;
    if (corre) { const b = cos(2 * w - 2 * PI * .38); this.bacia = [-sin(w - .5) * .012, -.045 - b * .040 * a, 0]; this.rot('hips', .16 * dz, sw * .16, -sin(w) * .05).rot('spine', .12 * dz).rot('chest', .06, -sw * .34, sin(w) * .05).rot('head', -.24 * dz, sw * .16); this.arm('L', -sw * 1.15 * am + .1, .20, 1.65).arm('R', sw * 1.15 * am + .1, .20, 1.65); this.dedos('L', 'punho').dedos('R', 'punho'); }
    else { const b = cos(2 * w - .25); this.bacia = [-sin(w - .35) * -.026 * a, -.030 - b * .018, 0]; this.rot('hips', .03, sw * .11 * a, sin(w - .35) * .055 * a).rot('spine', .02, 0, -sin(w - .35) * .03 * a).rot('chest', .02, -sw * .19 * a, -sin(w - .35) * .03 * a).rot('head', 0, sw * .07 * a); this.arm('L', -sw * .48 * am, .13, .32 + Math.max(0, -sw) * .35).arm('R', sw * .48 * am, .13, .32 + Math.max(0, sw) * .35); }
    this.mexeu = {}; return this;
  }
  walk(ph, a = 1, D = 0) { return this.anda(0, ph, a, D); }
  run(ph, a = 1) { return this.anda(1, ph, a); }
  dance(t, st = 0) { // 128 BPM; peso, quadril, contratempo e braços próprios de cada estilo
    const B = REL.t * 128 / 60 + (this.o.low ? (this.id % 7) * .03 : 0), b = B % 1, u = B * PI, s = sin(u), c = cos(u), q = Math.pow(1 - b, 2), qs = sin(PI * b), i4 = Math.floor(B) % 4, pr = Math.floor(B / 8) % 2; this.modo = 'pes'; const hw = this.o.hw; let dy = -.035 - q * .055, P = { L: [hw * 1.5, .09, .02, 0, .2], R: [-hw * 1.5, .09, .02, 0, -.2] };
    if (st === 0) { const j = Math.max(0, sin(PI * cl((b - .12) / .7))); dy = -.07 * (1 - j) + j * .05; for (const K of ['L', 'R']) { P[K][1] += j * .10; P[K][3] = j * .55; } this.rot('hips', 0, s * .12, s * .06).rot('spine', -.04 + q * .12).rot('chest', -.06 + q * .10, -s * .12, -s * .05).rot('head', q * .30 - .16, s * .12, s * .10); this.arm('L', 2.75 + qs * .28, .30, .55 - qs * .4).arm('R', 2.75 + qs * .28, .30, .55 - qs * .4).dedos('L', pr ? 'abre' : 'punho').dedos('R', pr ? 'abre' : 'punho'); }
    else if (st === 1) { const lado = s; P.L[0] += lado * .05 + (i4 === 0 ? .10 * qs : 0); P.R[0] += lado * .05 - (i4 === 2 ? .10 * qs : 0); P.L[1] += Math.max(0, lado) * .0 + Math.max(0, -lado) * .07; P.R[1] += Math.max(0, lado) * .07; P.L[3] = Math.max(0, -lado) * .6; P.R[3] = Math.max(0, lado) * .6; this.rot('hips', .02, c * .22, lado * .20).rot('spine', .04, 0, -lado * .10).rot('chest', .05, -c * .30, -lado * .14).rot('head', q * .10, c * .16, lado * .14); this.arm('L', .55 + c * .5, .45, 1.15 + lado * .3).arm('R', .55 - c * .5, .45, 1.15 - lado * .3).dedos('L', 'relax').dedos('R', 'relax'); this.clav = [Math.max(0, c) * .22, Math.max(0, -c) * .22]; return this.fimDanca(P, [lado * .075, dy, 0]); }
    else if (st === 2) { const k = i4 < 2 ? 1 : -1; P[k > 0 ? 'L' : 'R'][2] += .16 * qs; P[k > 0 ? 'L' : 'R'][1] += .10 * qs; P[k > 0 ? 'L' : 'R'][3] = -.35 * qs; this.rot('hips', -.04, k * .16 * qs, s * .12).rot('spine', -.03, 0, -s * .08).rot('chest', -.05, -k * .22 * qs, -s * .08).rot('head', q * .24 - .08, k * .12, s * .10); this.arm('R', 2.55 + q * .5, .22, .35 + q * .75, 0).dedos('R', 'aponta').arm('L', .55, .45, 1.5 + s * .3).dedos('L', 'punho'); }
    else { P.L[3] = P.R[3] = q * 0; this.rot('hips', .05, s * .3, s * .1).rot('spine', .08 + q * .06).rot('chest', .06, -s * .4).rot('head', q * .22, s * .2, s * .1); this.arm('L', 1.35, .20 - s * .35, 1.55 + q * .3).arm('R', 1.35, .20 + s * .35, 1.55 + q * .3).dedos('L', 'punho').dedos('R', 'punho'); }
    return this.fimDanca(P, [s * .045, dy, 0]);
  }
  fimDanca(P, b) { this.pes = P; this.bacia = b; return this; }

  // ---------- simulação ----------
  corte() { this.novo = true; }
  braco(k, T, pole, w) { // resolve o braço (T no espaço do pai do ombro)
    const s = k === 'L' ? 1 : -1, sh = this.b['sh' + k], A = this.b['el' + k], p = va.copy(T).sub(sh.position), l1 = UP, l2 = FO + .055, L0 = cl(p.length(), .06, (l1 + l2) * .997), n = p.clone().normalize(), a = Math.acos(cl((l1 * l1 + L0 * L0 - l2 * l2) / (2 * l1 * L0), -1, 1));
    const pl = new V3(pole[0] * s + .35 * s, pole[1], pole[2]); pl.addScaledVector(n, -pl.dot(n)).normalize();
    const u = n.clone().multiplyScalar(cos(a)).addScaledVector(pl, sin(a)), f = n.clone().multiplyScalar(L0).addScaledVector(u, -l1).normalize(), v = f.clone().addScaledVector(u, -f.dot(u)); if (v.lengthSq() < 1e-6) v.set(0, 0, 1); v.normalize();
    const d = new V3(s * S, -S, 0), z = new V3(0, 0, 1), q = new Q().setFromRotationMatrix(mb.makeBasis(u, v, u.clone().cross(v)).multiply(ma.makeBasis(d, z, d.clone().cross(z)).transpose())), be = Math.acos(cl(u.dot(f), -1, 1)), ax = d.clone().cross(z).normalize(), qe = new Q().setFromAxisAngle(ax, be);
    sh.quaternion.slerp(q, w); A.quaternion.slerp(qe, w);
  }
  perna(k, x, y, z, pitch, yaw) { // alvo do tornozelo no espaço 'inner'
    const s = k === 'L' ? 1 : -1, H = this.b.hips, hp = this.b['hp' + k], kn = this.b['kn' + k], ft = this.b['ft' + k]; H.updateMatrix(); const o = va.copy(hp.position).applyMatrix4(H.matrix), l1 = .4002, l2 = .4106, t = vb.set(x, y, z).sub(o), L0 = cl(t.length(), .16, (l1 + l2) * .998), n = t.clone().normalize(), a = Math.acos(cl((l1 * l1 + L0 * L0 - l2 * l2) / (2 * l1 * L0), -1, 1)), pl = new V3(sin(yaw) * .8 + s * .10, 0, 1); pl.addScaledVector(n, -pl.dot(n)).normalize();
    const u = n.clone().multiplyScalar(cos(a)).addScaledVector(pl, sin(a)), f = n.clone().multiplyScalar(L0).addScaledVector(u, -l1).normalize(), base = (d, fw) => { const y = d.clone().negate(), z = fw.clone().addScaledVector(y, -fw.dot(y)).normalize(); return new Q().setFromRotationMatrix(ma.makeBasis(y.clone().cross(z), y, z)); }, q1 = base(u, pl), q2 = base(f, pl.clone().addScaledVector(n, .35)), hq = H.quaternion.clone().invert();
    hp.quaternion.copy(hq).multiply(q1); kn.quaternion.copy(q1).invert().multiply(q2); ft.quaternion.copy(q2).invert().multiply(new Q().setFromEuler(new E(pitch, yaw, 0, 'YXZ')));
  }
  sim(fala, foco) {
    if (this.passo !== REL.passo) return; const dt = REL.dt, d = this.d, B = this.b, L = this.loc, s = this.s, P = this.root.position, T = REL.t, id = this.id, o = this.o;
    // cinemática da raiz
    L.p0 ||= P.clone(); let salto = L.p0.distanceTo(P) > 1.2; if (this.novo || salto) { this.novo = false; L.p0.copy(P); if (!L.pre) L.v.set(0, 0, 0); L.novo = 1; this.zera = 1; } L.pre = 0; const dv = vb.copy(P).sub(L.p0).divideScalar(dt); if (this.zera) dv.copy(L.v); L.p0.copy(P); const av = dv.clone().sub(L.v); L.v.copy(dv); if (av.length() > 6) av.setLength(6);
    { const G = this.giro ||= { a: 0, o: 0, v: 0 }, R0 = this.root.rotation.y, d = Math.atan2(sin(R0 - G.a), cos(R0 - G.a)); G.a = R0; if (this.zera || this.solto) G.o = G.v = 0; else { if (Math.abs(d) > .45) G.o -= d; const w = 6.2832 * 2.1; G.v = (G.v - w * w * G.o * dt) / (1 + 2 * w * dt); G.o += G.v * dt; if (Math.abs(G.o) > 1e-4) this.root.rotation.y = R0 + G.o; } }
    const ry = this.root.rotation.y, avl = av.clone().applyAxisAngle(new V3(0, 1, 0), -ry), vl = L.v.clone().applyAxisAngle(new V3(0, 1, 0), -ry);
    if (this.solto) { this.rosto(fala, foco, dt); this.pendura(dt, av); this.zera = 0; this.guarda(); return; }
    // fala: ênfase no corpo e gesto
    const F = this.f ||= { e: 0, n: 0 }; F.e += ((fala ? fala.env : 0) - F.e) * Math.min(1, dt * 11); const sent = !this.pes && this.modo === 'livre', viv = this.o.low ? 0 : 1;
    if (viv) { const n = fala ? 1 : 0; F.n += (n - F.n) * dt * 5; B.head.rotation.x += F.n * (ruido(T * 2.6, id) * .07 - F.e * .10 + .02); B.head.rotation.y += F.n * ruido(T * 1.5, id + 9) * .13; B.head.rotation.z += F.n * ruido(T * 1.2, id + 5) * .09; B.chest.rotation.x += F.n * (.05 - F.e * .06); B.chest.rotation.y += F.n * ruido(T * 1.1, id + 3) * .12; }
    let cl0 = [...this.clav]; const G = this.G1 || fala?.gesto; if (G && GESTOS[G[0]]?.D) { const g = GESTOS[G[0]], lados = g.ambos ? ['L', 'R'] : [G[1] || 'R'], w = G[2] ?? 1; for (const k of lados) if (!this.R[k] || G[3]) { const D = g.D, bat = (g.bate || .18) * (F.e - .35) * (fala ? 1 : 0) + (this.G1 && g.bate ? sin(T * 13) * g.bate * .35 : 0), ab = g.abana ? sin(T * 15) * .28 : 0; this.arm(k, D[0] - bat * .55, D[1] + ab, D[2] + bat * .5 + ruido(T * .9, id + (k === 'L' ? 1 : 2)) * .08, D[3]); this.maoAlvo[k] = [D[4][0] + ab, D[4][1]]; this.dedosAlvo[k] = D[5]; } if (g.clav) cl0 = [g.clav, g.clav]; }
    // respiração e vida
    const resp = sin(T * (this.ofega ? 9 : 1.9) + id) * (this.ofega ? 2.2 : 1); B.chest.rotation.x += resp * .010; cl0[0] += resp * .012; cl0[1] += resp * .012; B.chest.scale.set(1 + resp * .006, 1, 1 + resp * .012);
    B.clL.rotation.set(0, 0, cl0[0]); B.clR.rotation.set(0, 0, -cl0[1]);
    // olhar: cabeça acompanha o alvo, olhos chegam antes
    let mira = this.olhe || (foco && !this.mexeu.head ? [...foco, .55] : foco ? [...foco, .0] : null); this.mira = mira; if (mira && mira[3] > 0) { this.root.updateMatrixWorld(true); const v = this.b.chest.worldToLocal(vc.set(mira[0], mira[1], mira[2])).sub(va.set(0, .30, 0)), yaw = cl(Math.atan2(v.x, v.z), -1.25, 1.25), pit = cl(-Math.atan2(v.y, Math.hypot(v.x, v.z)), -.5, .5); B.head.rotation.y += (yaw - B.head.rotation.y) * mira[3] * .8; B.head.rotation.x += (pit - B.head.rotation.x) * mira[3] * .55; B.chest.rotation.y += yaw * mira[3] * .14; }
    // inércia: aceleração do corpo joga tronco e cabeça
    const g = sent ? 1.5 : .55; const zer = this.zera;
    const mol = (n, k = 1) => { const st = d[n]; if (zer) { st.q.copy(B[n].quaternion); st.w.set(0, 0, 0); } else { mola(st, B[n].quaternion, MOLAS[n][0] * k, MOLAS[n][1], dt); B[n].quaternion.copy(st.q); } };
    if (!zer && !this.R.fixo) { const imp = (n, k) => { d[n].w.x += -avl.z * k * g; d[n].w.z += avl.x * k * g; }; imp('spine', .30); imp('chest', .34); imp('head', .60); d.head.w.x += -avl.y * .35; d.chest.w.x += -avl.y * .15; for (const k of ['L', 'R']) if (!this.R[k]) { d['sh' + k].w.x += -avl.z * .9; d['sh' + k].w.z += avl.x * .9; d['el' + k].w.x += avl.y * .9; } }
    for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'clL', 'clR']) mol(n, this.vivo || 1);
    // bacia
    const hb = this.bacia || [0, 0, 0], ha = vc.set(hb[0], hb[1], hb[2]).add(B.hips.userData.p); if (zer) { this.dh.p.copy(ha); this.dh.v.set(0, 0, 0); } else molaV(this.dh, ha, this.pes ? 7 : 3, .8, dt); B.hips.position.copy(this.dh.p);
    // pernas
    if (this.modo !== this.modo0 && !zer) { this.tr = 1; this.q0 = ['hp', 'kn', 'ft'].flatMap(n => ['L', 'R'].map(k => [n + k, d[n + k].q.clone()])); } this.modo0 = this.modo; this.tr = zer ? 0 : Math.max(0, (this.tr || 0) - dt / .16);
    if (this.modo === 'livre') { for (const n of ['hpL', 'hpR', 'knL', 'knR', 'ftL', 'ftR']) mol(n); this.fx.L.p = this.fx.R.p = null; }
    else if (this.pes) { for (const k of ['L', 'R']) { const p = this.pes[k]; this.perna(k, p[0], p[1] + (this.piso - P.y) / s, p[2], p[3], p[4]); this.fx[k].p = null; } }
    else { // parado: pés plantados; passo só quando o corpo sai do lugar
      this.root.updateMatrixWorld(true); for (const [k, sg] of [['L', 1], ['R', -1]]) { const f = this.fx[k], out = this.fx[k === 'L' ? 'R' : 'L'], alvo = this.inner.localToWorld(new V3(sg * (o.hw + (this.abre || .035) + (this.afasta || 0)), .09, sg * (id % 2 ? .035 : -.03))); alvo.y = this.piso + .09 * s; const yw = ry + sg * .22; if (!f.p || zer || f.p.distanceTo(alvo) > .55 * s) { f.p = alvo.clone(); f.y = yw; f.u = 1; } const dy = Math.abs(Math.atan2(sin(yw - f.y), cos(yw - f.y))); if (f.u >= 1 && (out.u ?? 1) >= 1 && (f.p.distanceTo(alvo) > .10 || dy > .45)) { f.u = 0; f.a = f.p.clone(); f.ya = f.y; } let y = 0, pi = 0; if (f.u < 1) { f.u = Math.min(1, f.u + dt / .26); const e = ss(f.u); f.p.lerpVectors(f.a, alvo, e); f.y = f.ya + Math.atan2(sin(yw - f.ya), cos(yw - f.ya)) * e; y = sin(PI * f.u) * .075; pi = sin(PI * f.u) * .35; } const p = this.inner.worldToLocal(vc.copy(f.p)); this.perna(k, p.x, p.y + y, p.z, pi, f.y - ry); } }
    if (this.modo !== 'livre') { if (this.tr > 0 && this.q0) for (const [n, q] of this.q0) B[n].quaternion.slerp(q, ss(this.tr)); for (const n of ['hpL', 'hpR', 'knL', 'knR', 'ftL', 'ftR']) { d[n].q.copy(B[n].quaternion); d[n].w.set(0, 0, 0); } }
    // braços: molas nos ombros/cotovelos e mão com alvo suavizado
    this.root.updateMatrixWorld(true);
    for (const k of ['L', 'R']) { const r = this.R[k], m = this.dm[k], c = B['cl' + k]; mol('sh' + k); mol('el' + k); const w1 = r ? r.w : 0; if (zer) m.w = w1; const antes = m.w; m.w += (w1 - m.w) * Math.min(1, dt * 13); if (r || m.w > .01) { const alvo = r ? (r.corpo ? (r.corpo === 'inner' ? r.v.clone() : this.inner.worldToLocal(B[r.corpo].localToWorld(vc.copy(r.v)).clone())) : this.inner.worldToLocal(vc.copy(r.v)).clone()) : m.a; m.a = alvo; m.pole = r ? r.pole : m.pole; if (zer) { m.p.copy(alvo); m.v.set(0, 0, 0); } else if (antes < .02) { m.p.copy(this.inner.worldToLocal(B['ha' + k].getWorldPosition(vc))); m.v.set(0, 0, 0); } if (!zer) molaV(m, alvo, 6.2, .72, dt); const t = c.worldToLocal(this.inner.localToWorld(vc.copy(m.p))); this.braco(k, t.clone(), m.pole, ss(cl(m.w))); } }
    // mãos e dedos
    for (const [k, sg] of [['L', 1], ['R', -1]]) { const M = this.maoAlvo[k] || [0, 0], dx = new V3(sg * S, -S, 0); B['ha' + k].quaternion.setFromAxisAngle(vc.set(0, 0, 1), -sg * (M[0] + ruido(T * .8, id + sg) * .06)); mol('ha' + k); this.gm ||= { L: 0, R: 0 }; this.gm[k] += (M[1] - this.gm[k]) * (zer ? 1 : Math.min(1, dt * 12)); B['el' + k].quaternion.multiply(qa.setFromAxisAngle(dx, sg * this.gm[k])); const D = DEDOS[this.dedosAlvo[k] || (this.R[k] && !this.R[k].corpo ? 'segura' : 'relax')], c = this.dd[k]; for (let i = 0; i < 3; i++) c[i] += (D[i] + ruido(T * .6, id * 3 + i + sg) * .05 - c[i]) * (zer ? 1 : Math.min(1, dt * 14)); if (!o.low) { B['ixa' + k].rotation.z = -sg * c[0] * .95; B['ixb' + k].rotation.z = -sg * c[0] * 1.1; B['mda' + k].rotation.z = -sg * c[1] * .95; B['mdb' + k].rotation.z = -sg * c[1] * 1.1; B['tha' + k].rotation.set(0, sg * c[2] * .55, -sg * c[2] * .75); B['thb' + k].rotation.z = -sg * Math.max(0, c[2]) * .9; } }
    // esticar e achatar em saltos
    const vy = this.pes || sent ? 0 : cl(L.v.y, -6, 6); this.sq ||= 0; this.sq += (Math.abs(vy) * .022 - this.sq) * (zer ? 1 : Math.min(1, dt * 16)); this.inner.scale.set(s * (1 - this.sq * .5), s * (1 + this.sq), s * (1 - this.sq * .5));
    this.rosto(fala, foco, dt); this.root.updateMatrixWorld(true); this.pendura(dt, av); this.zera = 0; this.guarda();
  }
  guarda() { this.mundo ||= {}; for (const n of ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'elL', 'elR', 'hpL', 'hpR', 'knL', 'knR']) { const m = this.mundo[n] ||= { p: new V3(), q: new Q() }; this.b[n].getWorldPosition(m.p); this.b[n].getWorldQuaternion(m.q); } }
  // cabelo, barra da jaqueta, barriga, corrente e brincos: pêndulos com mola
  pendura(dt, av) {
    const s = this.s, zer = this.zera, vai = (st, alvo, f, z, g, max) => { if (zer || st.p.distanceTo(alvo) > .6) { st.p.copy(alvo); st.v.set(0, 0, 0); st.u = alvo.clone(); st.o = new V3(); st.ov = new V3(); } const da = va.copy(alvo).sub(st.u); st.u.copy(alvo); const vA = da.clone().divideScalar(dt); st.va ||= vA.clone(); const dv = vA.clone().sub(st.va); if (dv.length() > 5) dv.setLength(5); st.va.copy(vA); const k = 6.2832 * f; if (this.vento) st.ov.addScaledVector(vc.set(...this.vento).multiplyScalar(1 + ruido(REL.t * 5, this.id) * .8), dt * g); st.ov.addScaledVector(dv, -g).addScaledVector(st.o, -k * k * dt).multiplyScalar(1 / (1 + 2 * z * k * dt)); st.o.addScaledVector(st.ov, dt); if (st.o.length() > max) st.o.setLength(max); st.p.copy(alvo).add(st.o); return st.p; };
    for (const n in this.balanco) { const [tip, f, z, amp] = this.balanco[n], b = this.b[n]; b.quaternion.identity(); b.updateMatrixWorld(true); const r = new V3(...tip), a = b.localToWorld(r.clone()), L = r.length() * s, p = vai(this.bs[n], a, f, z, amp, L * .75), q = b.parent.worldToLocal(p.clone()).sub(b.position); const pe = r.clone().normalize(); b.quaternion.setFromUnitVectors(pe, q.normalize()); b.updateMatrixWorld(true); }
    if (this.o.belly > .04) { const b = this.b.belly; b.position.copy(b.userData.p); b.updateMatrixWorld(true); const a = b.getWorldPosition(new V3()), p = vai(this.bar, a, 3.6, .2, .55, .035); b.position.copy(b.parent.worldToLocal(p.clone())); b.updateMatrixWorld(true); }
    if (this.corrente) { const c = this.corrente; c.rotation.set(0, 0, 0); c.updateMatrixWorld(true); const a = c.localToWorld(new V3(0, -.15, .05)), p = vai(this.bs.cor, a, 2.6, .16, .8, .08), q = c.parent.worldToLocal(p.clone()).sub(c.position); c.rotation.set(Math.max(-.05, Math.atan2(q.z, -q.y) - Math.atan2(.05, .15)) * -1, 0, Math.atan2(q.x, -q.y)); if (c.rotation.x > .05) c.rotation.x = .05; }
    if (this.brincos) { const o = this.bs.h1?.o; for (const g of this.brincos) { this.b.head.getWorldQuaternion(qa).invert(); g.quaternion.copy(qa); if (o) { g.rotateX(cl(-o.z * 9, -.7, .7)); g.rotateZ(cl(o.x * 9, -.7, .7)); } } }
  }
  rosto(fala, foco, dt) {
    if (!this.eyes) return; const f = this.fp || {}, T = REL.t, id = this.id, X = this.exp, A = { smile: .2, open: 0, wide: 0, bico: 0, brow: 0, browY: 0, lid: .22, low: 0, gx: 0, gy: 0, dil: 1, ...f }; delete A.noblink; delete A.torto;
    A.browY += ruido(T * .8, id) * .08; A.smile += ruido(T * .5, id + 2) * .05;
    if (fala) { const v = fala.vis; A.open = cl(fala.env * v[0] * 1.05); A.wide = v[1]; A.bico = v[2]; A.smile = A.smile * .8; A.browY += this.f.e * .45; A.brow += ruido(T * 1.3, id + 7) * .18; }
    // olhar: alvo + sacadas
    const sac = Math.floor(T * 1.4 + id * .37); let ex = (h1(sac + id) - .5) * .16, ey = (h1(sac + id + 40) - .5) * .10; if (this.mira) { this.b.head.updateWorldMatrix(true, false); const v = this.b.head.worldToLocal(new V3(this.mira[0], this.mira[1], this.mira[2])).sub(new V3(0, .16, .1)), y = Math.atan2(v.x, v.z), p = Math.atan2(v.y, Math.hypot(v.x, v.z)); if (Math.abs(y) < 1.9 && f.gx === undefined) { A.gx = cl(y / .65, -.95, .95) + ex * .5; A.gy = cl(p / .55, -.8, .8) + ey * .5; ex = ey = 0; } } A.gx += ex; A.gy += ey;
    const vel = { open: 30, wide: 20, bico: 20, gx: 38, gy: 38, lid: 18, smile: 9, brow: 11, browY: 12, low: 10, dil: 4 }; for (const k in A) { X[k] ??= A[k]; X[k] += (A[k] - X[k]) * (this.zera ? 1 : Math.min(1, dt * vel[k])); }
    let bl = 0; if (!f.noblink) { const n = T * .33 + id * .37, i = Math.floor(n), c = (n - i - .15 - h1(i + id * 13) * .6) / .33 * 1; if (c > 0 && c < .22) bl = c < .07 ? c / .07 : c < .10 ? 1 : 1 - (c - .10) / .12; } this.desenhaRosto({ ...X, lid: Math.max(X.lid, ss(cl(bl))) });
  }
}
