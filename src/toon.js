// Materiais (PBR estilizado: pele translúcida, tecido, jeans, cabelo, verniz) e geração de malhas a partir de SDF.
import * as THREE from 'three'; import { MeshoptSimplifier } from 'meshoptimizer';

// ---------- ruído em textura (barato no fragment) ----------
const NT = 256, noiseTex = (() => {
  const d = new Uint8Array(NT * NT * 4); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const oct = (n) => { const g = Float32Array.from({ length: n * n }, r); return (x, y) => { x = x / NT * n; y = y / NT * n; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), q = (p, o) => g[(p % n) + n * (o % n)]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const O = [4, 8, 16, 32, 64, 128].map(oct), P = [8, 16, 32, 64].map(oct);
  for (let y = 0; y < NT; y++) for (let x = 0; x < NT; x++) { const i = (y * NT + x) * 4, f = O.map(o => o(x, y)), g = P.map(o => o(x, y)); d[i] = 255 * (f[0] * .4 + f[1] * .27 + f[2] * .17 + f[3] * .1 + f[4] * .06); d[i + 1] = 255 * (g[0] * .4 + g[1] * .3 + g[2] * .2 + g[3] * .1); d[i + 2] = 255 * r(); d[i + 3] = 255 * (f[4] * .5 + f[5] * .5); }
  const t = new THREE.DataTexture(d, NT, NT); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; })();
export const U = { rim: { value: new THREE.Color(0x6688ff) }, noise: { value: noiseTex }, mirror: { value: null }, mirrorM: { value: new THREE.Matrix4() }, time: { value: 0 }, wet: { value: 1 } };
export const rim = U.rim;

const PARS = `uniform vec3 uRim; uniform sampler2D uNoise; varying vec3 vRP; varying vec3 vRN;
vec4 n3(vec3 p, vec3 n){ vec3 a = abs(n); return a.y > a.x && a.y > a.z ? texture2D(uNoise, p.xz) : a.x > a.z ? texture2D(uNoise, p.zy) : texture2D(uNoise, p.xy); }
vec3 bumpN(vec3 N, vec3 vp, float h, float k){ vec3 dx = dFdx(vp), dy = dFdy(vp); vec3 r1 = cross(dy, N), r2 = cross(N, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); float ad = abs(det); vec3 q = k * g; float m = length(q); q *= min(1., .9 * ad / max(m, 1e-12)); return normalize(ad * N - q + 1e-10 * N); }\n`;
const VPARS = 'varying vec3 vRP; varying vec3 vRN;\n';
const RIM = `{ float dv = dot(normal, normalize(vViewPosition)); float fr = (1.0 - max(dv, 0.0)) * smoothstep(-.02, .12, dv); float up = .35 + .65 * max((vec4(normal, 0.) * viewMatrix).y, 0.); outgoingLight += uRim * pow(fr, 3.2) * up * RIMK; outgoingLight = min(outgoingLight, vec3(TETO)); }\n#include <opaque_fragment>`;

// material genérico de cenário/objetos
export function toon(color, o = {}, rimOn = 0) {
  const { rough = .72, metal = 0, grain = 1, clear = 0, ...rest } = o;
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal, ...rest });
  m.onBeforeCompile = s => {
    s.uniforms.uRim = U.rim; s.uniforms.uNoise = U.noise;
    s.vertexShader = VPARS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = position; vRN = normal;');
    s.fragmentShader = PARS + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n vec4 nz = n3(vRP * .37, vRN), nf = n3(vRP * 2.3, vRN); diffuseColor.rgb *= 1. + (nz.r - .5) * ${(.42 * grain).toFixed(3)} + (nf.r - .5) * ${(.22 * grain).toFixed(3)}; roughnessFactor = clamp(roughnessFactor + (nz.g - .5) * .35 * ${grain.toFixed(2)}, .06, 1.);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n ${grain ? `normal = bumpN(normal, -vViewPosition, nf.r * .02 + nf.a * .003, ${(.35 * grain).toFixed(2)});` : ''}`)
      .replace('#include <opaque_fragment>', RIM.replace('RIMK', rimOn ? '.55' : '.12').replace('TETO', '6.'));
  };
  m.customProgramCacheKey = () => 'sup' + rimOn + '|' + grain;
  return m;
}
// lataria: verniz com reflexo do céu e das placas, vincos das portas desenhados no espaço do objeto
export function lataria(color) {
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: .38, metalness: .35, clearcoat: 1, clearcoatRoughness: .06, envMapIntensity: 1.25 });
  m.onBeforeCompile = s => { s.uniforms.uRim = U.rim; s.uniforms.uNoise = U.noise;
    s.vertexShader = VPARS + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = position; vRN = normal;');
    s.fragmentShader = PARS + `float ln(float d){ return 1. - smoothstep(.004, .011, abs(d)); }\n` + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float cor = 0.; { vec3 p = vRP; float side = step(.6, abs(vRN.x)); float inY = step(.40, p.y) * step(p.y, 1.42);
        cor = max(cor, side * inY * max(ln(p.z - .66 + max(0., p.y - .92) * .62), max(ln(p.z + .24), ln(p.z + 1.02 - max(0., .72 - p.y) * .4)))); cor = max(cor, side * step(-1.02, p.z) * step(p.z, .66) * ln(p.y - .42));
        cor = max(cor, side * .55 * ln(p.y - .80)); float top = step(.55, vRN.y); cor = max(cor, top * step(p.y, 1.05) * step(.78, p.z) * max(ln(abs(p.x) - .66), ln(p.z - .80)));
        cor = max(cor, step(p.z, -1.75) * step(.5, -vRN.z) * step(.52, p.y) * max(ln(abs(p.x) - .60), ln(p.y - .60))); }
        float suj = texture2D(uNoise, vRP.zy * .6).r * smoothstep(.75, .30, vRP.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.09,.075,.07), suj * .75); roughnessFactor = mix(roughnessFactor, .95, suj); diffuseColor.rgb *= 1. - cor * .88;`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>\n material_cc = 1. - max(cor, suj);`).replace('void main() {', 'float material_cc = 1.;\nvoid main() {')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n material.clearcoat *= material_cc;')
      .replace('#include <opaque_fragment>', RIM.replace('RIMK', '.14').replace('TETO', '7.')); };
  m.customProgramCacheKey = () => 'lataria'; return m;
}
// chão molhado com reflexo planar
export function molhado(map, o = {}) {
  const { agua = .5, seco = .85, ...rest } = o, m = new THREE.MeshStandardMaterial({ map, color: '#fff', roughness: seco, metalness: 0, ...rest });
  m.onBeforeCompile = s => { s.uniforms.uNoise = U.noise; s.uniforms.uMir = U.mirror; s.uniforms.uMirM = U.mirrorM; s.uniforms.uT = U.time;
    s.vertexShader = 'uniform mat4 uMirM; varying vec4 vMir; varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vec4 wq = modelMatrix * vec4(position, 1.); vWP = wq.xyz; vMir = uMirM * wq;');
    s.fragmentShader = 'uniform sampler2D uNoise, uMir; uniform float uT; varying vec4 vMir; varying vec3 vWP; float poca = 0.;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float a1 = texture2D(uNoise, vWP.xz * .035).r, a2 = texture2D(uNoise, vWP.xz * .21).g, a3 = texture2D(uNoise, vWP.xz * 1.7).a;
        poca = smoothstep(${(.62 - agua * .35).toFixed(3)}, ${(.72 - agua * .35).toFixed(3)}, a1 * .7 + a2 * .3); diffuseColor.rgb *= mix(.82 + a3 * .5, .42, poca) * (.8 + a2 * .4); roughnessFactor = mix(roughnessFactor, .12, poca);`)
      .replace('#include <opaque_fragment>', `{ vec3 V = normalize(vViewPosition); float nv = max(dot(normal, V), 0.); float F = .05 + .95 * pow(1. - nv, 4.); vec2 uvm = vMir.xy / vMir.w;
        vec2 w = (texture2D(uNoise, vWP.xz * .9).ra - .5); float lod = mix(3.6, .7, poca); vec2 off = w * mix(.05, .008, poca);
        vec3 r = textureLod(uMir, uvm + off, lod).rgb * .5 + textureLod(uMir, uvm + off * 1.7 + vec2(0., .012), lod + 1.2).rgb * .5;
        outgoingLight = mix(outgoingLight, r, clamp(F * mix(.55, 1.15, poca) + poca * .22, 0., .92)); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => 'molhado' + agua; m.userData.molhado = 1; return m;
}
// ---------- corpo dos personagens: tipo de material por vértice ----------
export const MAT = { pele: 0, pano: 1, jeans: 2, cabelo: 3, couro: 4, sola: 5, metal: 6, pelo: 3 };
export function corpo() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .7 });
  m.onBeforeCompile = s => { s.uniforms.uRim = U.rim; s.uniforms.uNoise = U.noise;
    s.vertexShader = VPARS + 'attribute vec3 aM; varying vec3 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = position; vRN = normal; vM = aM;');
    s.fragmentShader = PARS + 'varying vec3 vM; float gSk = 0., gTh = 0., gMt = 0.;\n' + s.fragmentShader
      .replace('#include <lights_physical_pars_fragment>', THREE.ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', `float ndl = dot(geometryNormal, directLight.direction);
        vec3 wr = vec3(smoothstep(-.42, 1., ndl), smoothstep(-.20, 1., ndl), smoothstep(-.12, 1., ndl)); vec3 irradiance = mix(vec3(dotNL), wr * wr * (3. - 2. * wr) * .55 + wr * .45, gSk) * directLight.color; irradiance += gSk * gTh * vec3(1., .22, .10) * max(-ndl, 0.) * .9 * directLight.color;`))
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float tp = floor(vM.x + .5), ao = vM.y; gTh = vM.z; vec4 n1 = n3(vRP * 1.6, vRN), n2 = n3(vRP * 9., vRN); float h = 0., hk = 0., fuzz = 0.;
        if (tp < .5) { gSk = 1.; roughnessFactor = .46 + n1.r * .22; diffuseColor.rgb *= 1. + (n1.r - .5) * vec3(.10, .22, .22) + (n2.a - .5) * .07; h = n2.a; hk = .0009; }
        else if (tp < 1.5) { roughnessFactor = .93; float tr = sin(vRP.y * 1500.) * sin((vRP.x + vRP.z) * 1500.); diffuseColor.rgb *= .97 + n1.r * .12 + tr * .02; float dob = n3(vRP * vec3(.55, .9, .55) + .3, vRN).r; h = dob; hk = .028; fuzz = .30; }
        else if (tp < 2.5) { roughnessFactor = .88; float tw = sin((vRP.y + vRP.x * .8 + vRP.z * .8) * 1300.); float gasto = smoothstep(.45, .75, n1.r) * smoothstep(.30, .75, vRP.y); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.9 + .05, gasto * .38) * (1. + tw * .07); h = n3(vRP * vec3(.7, 1.5, .7), vRN).r; hk = .026; fuzz = .2; }
        else if (tp < 3.5) { vec3 q = vRP; float ang = atan(q.x, q.z + .02); float f1 = texture2D(uNoise, vec2(ang * 2.6, q.y * .55)).a, f2 = texture2D(uNoise, vec2(ang * 7., q.y * .9 + .3)).a; h = f1 * .6 + f2 * .4; hk = .0075; roughnessFactor = .40 + f2 * .2; diffuseColor.rgb *= .55 + h * .95; fuzz = .18; }
        else if (tp < 4.5) { roughnessFactor = .34 + n1.r * .3; diffuseColor.rgb *= .92 + n1.r * .16; h = n2.r; hk = .0025; }
        else if (tp < 5.5) { roughnessFactor = .8; } else { roughnessFactor = .24; gMt = 1.; }
        diffuseColor.rgb *= mix(gSk > .5 ? vec3(.62, .30, .24) : vec3(.22, .20, .26), vec3(1.), ao);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = gMt;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n normal = bumpN(normal, -vViewPosition, h, hk);`)
      .replace('#include <aomap_fragment>', '#include <aomap_fragment>\n reflectedLight.indirectDiffuse *= .35 + .65 * ao; reflectedLight.indirectSpecular *= ao; reflectedLight.directSpecular *= .3 + .7 * ao;')
      .replace('#include <opaque_fragment>', `{ float dz = dot(normal, normalize(vViewPosition)); float fz = pow(1. - max(dz, 0.), 2.6) * fuzz * smoothstep(-.02, .12, dz); outgoingLight += diffuseColor.rgb * fz * (reflectedLight.indirectDiffuse + reflectedLight.directDiffuse + .02) * 1.6; }\n` + RIM.replace('RIMK', '.6 * (.4 + .6 * ao)').replace('TETO', 'gMt > .5 ? 6. : 1.6')); };
  m.customProgramCacheKey = () => 'corpo'; return m;
}
// contorno: aposentado (mantido como malha nula para não mudar quem chama)
const nulo = new THREE.MeshBasicMaterial({ visible: false }); export const ink = () => nulo;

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
  const B = 6, hd = B * res * .9, bd = (p, x, y, z) => { const d = i => { const v = i === 0 ? x : i === 1 ? y : z; return Math.max(p.box[i][0] - v, v - p.box[i][1], 0); }; return Math.hypot(d(0), d(1), d(2)); };
  for (let l = 0; l < nz; l += B) for (let j = 0; j < ny; j += B) for (let i = 0; i < nx; i += B) {
    const cx = lo[0] + (i + B / 2) * res, cy = lo[1] + (j + B / 2) * res, cz = lo[2] + (l + B / 2) * res, on = add.filter(p => bd(p, cx, cy, cz) < hd + (p.k || k) + res), os = sub.filter(p => bd(p, cx, cy, cz) < hd + (p.k || .012) + res);
    for (let c = l; c < Math.min(nz, l + B); c++) for (let b = j; b < Math.min(ny, j + B); b++) for (let a = i; a < Math.min(nx, i + B); a++) {
      if (!on.length) { V[id(a, b, c)] = 1; continue; } const x = lo[0] + a * res, y = lo[1] + b * res, z = lo[2] + c * res; let d = 1e9; for (const p of on) d = smin(d, p.f(x, y, z), p.k || k); for (const p of os) d = -smin(-d, p.f(x, y, z), p.k || .012); V[id(a, b, c)] = d; } }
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
// menos triângulos com a mesma silhueta (normais originais preservadas)
export function reduz(g, fracao, erro = .004) {
  const I = new Uint32Array(g.index.array), alvo = Math.floor(I.length * fracao / 3) * 3, c = g.attributes.color, t = g.attributes.aM, n = g.attributes.position.count; let r;
  if (c) { const a = new Float32Array(n * 4); for (let i = 0; i < n; i++) { a[i * 4] = c.getX(i); a[i * 4 + 1] = c.getY(i); a[i * 4 + 2] = c.getZ(i); a[i * 4 + 3] = t ? t.getX(i) * .3 : 0; } r = MeshoptSimplifier.simplifyWithAttributes(I, g.attributes.position.array, 3, a, 4, [.6, .6, .6, .6], null, alvo, erro, ['LockBorder'])[0]; }
  else r = MeshoptSimplifier.simplify(I, g.attributes.position.array, 3, alvo, erro, ['LockBorder'])[0];
  const mapa = new Int32Array(n).fill(-1), usa = []; const J = new Uint32Array(r.length); for (let i = 0; i < r.length; i++) { const v = r[i]; if (mapa[v] < 0) { mapa[v] = usa.length; usa.push(v); } J[i] = mapa[v]; }
  const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], z = a.itemSize, B = new a.array.constructor(usa.length * z); usa.forEach((v, i) => { for (let q = 0; q < z; q++) B[i * z + q] = a.array[v * z + q]; }); o.setAttribute(k, new THREE.BufferAttribute(B, z, a.normalized)); }
  o.setIndex(new THREE.BufferAttribute(J, 1)); o.userData = g.userData; return o;
}
export function toGeo(m) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(m.P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(m.N, 3)); g.setIndex(m.I); return g;
}
