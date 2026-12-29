// Materiais cel-shading, contorno e geração de malhas a partir de SDF.
import * as THREE from 'three';

const grad = new THREE.DataTexture(new Uint8Array([70, 135, 215, 255]), 4, 1, THREE.RedFormat);
grad.minFilter = grad.magFilter = THREE.NearestFilter; grad.needsUpdate = true;

export const rim = { value: new THREE.Color(0x6688ff) };
export function toon(color, o = {}, rimOn = 0) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...o });
  if (rimOn) m.onBeforeCompile = s => {
    s.uniforms.uRim = rim;
    s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>',
      `float fr = 1.0 - max(dot(normalize(normal), normalize(vViewPosition)), 0.0);
       outgoingLight += uRim * smoothstep(.62,.74,fr) * (.25 + .75*max(normalize(normal).y,0.)) * .55;
       #include <opaque_fragment>`);
  };
  if (rimOn) m.customProgramCacheKey = () => 'toonrim';
  return m;
}
const inks = new Map();
export function ink(w = .008, color = 0x0b0712) {
  const k = w + '|' + color; if (inks.has(k)) return inks.get(k);
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>\n transformed += normalize(normal) * ${w.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'ink' + w;
  inks.set(k, m); return m;
}

// ---------- primitivas SDF ----------
const L = Math.hypot;
export function cap(a, b, r1, r2 = r1, o = {}) {
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], dd = bx * bx + by * by + bz * bz || 1e-9, il = 1 / Math.sqrt(dd);
  const R = Math.max(r1, r2);
  const f = (x, y, z) => {
    const px = x - a[0], py = y - a[1], pz = z - a[2];
    const q = (px * bx + py * by + pz * bz) / dd, t = q < 0 ? 0 : q > 1 ? 1 : q;
    let d = L(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t);
    if (o.flat) d = Math.max(d, (q - 1) * dd * il);
    return d;
  };
  return { f, ...o, box: [0, 1, 2].map(i => [Math.min(a[i], b[i]) - R, Math.max(a[i], b[i]) + R]) };
}
export function ell(c, r, o = {}) {
  const rot = o.rx || 0, co = Math.cos(rot), si = Math.sin(rot), M = Math.max(...r);
  const f = (x, y, z) => {
    x -= c[0]; y -= c[1]; z -= c[2];
    if (rot) { const yy = y * co + z * si; z = -y * si + z * co; y = yy; }
    const k0 = L(x / r[0], y / r[1], z / r[2]), k1 = L(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
    return k1 < 1e-9 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
  };
  return { f, ...o, box: [0, 1, 2].map(i => [c[i] - (rot ? M : r[i]), c[i] + (rot ? M : r[i])]) };
}
export function rbox(c, h, r, o = {}) {
  const f = (x, y, z) => {
    const qx = Math.abs(x - c[0]) - h[0] + r, qy = Math.abs(y - c[1]) - h[1] + r, qz = Math.abs(z - c[2]) - h[2] + r;
    return L(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
  };
  return { f, ...o, box: [0, 1, 2].map(i => [c[i] - h[i], c[i] + h[i]]) };
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };

// Naive surface nets: prims (união suave), sub:true (subtração)
export function mesh(prims, res, k = .03) {
  const add = prims.filter(p => !p.sub), sub = prims.filter(p => p.sub);
  const field = (x, y, z) => {
    let d = 1e9; for (const p of add) d = smin(d, p.f(x, y, z), p.k || k);
    for (const p of sub) d = -smin(-d, p.f(x, y, z), p.k || .012);
    return d;
  };
  const lo = [], n = [];
  for (let i = 0; i < 3; i++) {
    const a = Math.min(...add.map(p => p.box[i][0])) - res * 2.5, b = Math.max(...add.map(p => p.box[i][1])) + res * 2.5;
    lo.push(a); n.push(Math.ceil((b - a) / res) + 1);
  }
  const [nx, ny, nz] = n, V = new Float32Array(nx * ny * nz), id = (i, j, l) => i + nx * (j + ny * l);
  for (let l = 0; l < nz; l++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    V[id(i, j, l)] = field(lo[0] + i * res, lo[1] + j * res, lo[2] + l * res);
  const vi = new Int32Array(V.length).fill(-1), P = [], I = [];
  for (let l = 0; l < nz - 1; l++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0, m = 0;
    const v = [];
    for (let q = 0; q < 8; q++) { const s = V[id(i + (q & 1), j + (q >> 1 & 1), l + (q >> 2))]; v.push(s); if (s < 0) m |= 1 << q; }
    if (m === 0 || m === 255) continue;
    for (let q = 0; q < 8; q++) for (let ax = 0; ax < 3; ax++) {
      const w = q | 1 << ax; if (w === q || (v[q] < 0) === (v[w] < 0)) continue;
      const t = v[q] / (v[q] - v[w]);
      sx += (q & 1) + (ax === 0 ? t : 0); sy += (q >> 1 & 1) + (ax === 1 ? t : 0); sz += (q >> 2) + (ax === 2 ? t : 0); c++;
    }
    vi[id(i, j, l)] = P.length / 3;
    P.push(lo[0] + (i + sx / c) * res, lo[1] + (j + sy / c) * res, lo[2] + (l + sz / c) * res);
  }
  const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let l = 1; l < nz - 1; l++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = V[id(i, j, l)] < 0;
    if (s !== V[id(i + 1, j, l)] < 0) quad(vi[id(i, j - 1, l - 1)], vi[id(i, j, l - 1)], vi[id(i, j, l)], vi[id(i, j - 1, l)], s);
    if (s !== V[id(i, j + 1, l)] < 0) quad(vi[id(i - 1, j, l - 1)], vi[id(i - 1, j, l)], vi[id(i, j, l)], vi[id(i, j, l - 1)], s);
    if (s !== V[id(i, j, l + 1)] < 0) quad(vi[id(i - 1, j - 1, l)], vi[id(i, j - 1, l)], vi[id(i, j, l)], vi[id(i - 1, j, l)], s);
  }
  const N = new Float32Array(P.length), e = res * .5;
  for (let q = 0; q < P.length; q += 3) {
    const [x, y, z] = [P[q], P[q + 1], P[q + 2]];
    const a = field(x + e, y, z) - field(x - e, y, z), b = field(x, y + e, z) - field(x, y - e, z), c = field(x, y, z + e) - field(x, y, z - e), m = L(a, b, c) || 1;
    N[q] = a / m; N[q + 1] = b / m; N[q + 2] = c / m;
  }
  return { P, N, I, field, add };
}
export function toGeo(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I); return g;
}
