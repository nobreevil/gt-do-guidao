// Carros esculpidos em SDF, com cabine oca, bancos e volante.
import * as THREE from 'three';
import { toon, lataria, ink, cap, ell, rbox, mesh, toGeo, reduz } from './toon.js';
import { REL } from './personagem.js';

let G = null;
function geo() {
  if (G) return G;
  const taper = (c, h, r, k) => { const b = rbox(c, h, r); return { f: (x, y, z) => b.f(x * (1 + Math.max(0, y - .85) * k), y, z + (z > c[2] ? 1 : -1) * Math.max(0, y - .85) * .62 * (z > c[2] ? 1.05 : .75)), box: b.box }; };
  const Z = 1.32, arch = [Z, -Z].flatMap(z => [1, -1].map(s => ({ ...cap([s * .62, .33, z], [s * 1.2, .33, z], .40), sub: 1, k: .03 })));
  const body = [rbox([0, .60, 0], [.86, .27, 2.08], .13, { k: .09 }), rbox([0, .74, 1.15], [.78, .13, .85], .10, { k: .08 }), rbox([0, .78, -1.62], [.79, .14, .40], .10, { k: .08 }), taper([0, 1.10, -.22], [.80, .40, 1.28], .10, .28), rbox([0, .60, 1.35], [.87, .06, .7], .05, { k: .05 }),
    ...arch, taper([0, 1.0, -.22], [.73, .44, 1.17], .06, .28)].map((p, i, a) => i === a.length - 1 ? { ...p, sub: 1, k: .02 } : p);
  body.push(...[[.27, .35], [-.64, .42]].map(([z, h]) => rbox([0, 1.15, z], [2, .205, h], .06, { sub: 1 })), rbox([0, 1.16, 1.0], [.585, .205, .75], .06, { sub: 1 }), rbox([0, 1.16, -1.5], [.56, .19, .8], .06, { sub: 1 }));
  G = { body: reduz(toGeo(mesh(body, .021, .06)), .22, .002) }; G.longe = reduz(G.body, .30, .012);
  G.trim = reduz(toGeo(mesh([rbox([0, .42, 2.06], [.80, .10, .10], .06), rbox([0, .42, -2.06], [.80, .10, .10], .06), rbox([.86, .46, 0], [.03, .05, .85], .02), rbox([-.86, .46, 0], [.03, .05, .85], .02)], .025, .01)), .15, .004);
  G.tire = new THREE.TorusGeometry(.245, .10, 12, 28); G.rim = new THREE.CylinderGeometry(.20, .20, .15, 5 * 4); G.star = new THREE.BoxGeometry(.36, .055, .17);
  G.seat = toGeo(mesh([rbox([0, .40, 0], [.26, .10, .27], .07), rbox([0, .78, -.25], [.25, .36, .08], .07), rbox([0, 1.18, -.28], [.13, .08, .05], .04)], .024, .05));
  G.dash = toGeo(mesh([rbox([0, .80, .82], [.70, .12, .18], .07), rbox([.36, .93, .74], [.18, .05, .10], .04)], .024, .05));
  return G;
}
function glow(color, size) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); s.scale.setScalar(size); return s; }
let gt; export function glowTex() { if (gt) return gt; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return gt = new THREE.CanvasTexture(c); }
export { glow };

export class Car {
  constructor({ color = '#d42f2f', plate = 'GDO 0300', police = false, inside = true, k = 1.17 } = {}) {
    const g = geo(), r = this.root = new THREE.Group(), m = this.body = new THREE.Group(); r.add(m); r.scale.setScalar(k); this.k = k;
    const put = (geo, mat, p = [0, 0, 0], par = m, w = .007) => { const a = new THREE.Mesh(geo, mat); a.position.set(...p); a.castShadow = true; a.receiveShadow = true; par.add(a); if (w) { const b = new THREE.Mesh(geo, ink(w)); a.add(b); } return a; };
    this.paint = lataria(color); const dark = toon('#0c0b0f', { rough: .55, grain: .6 }, 1), chrome = toon('#dfe4ee', { rough: .14, metal: 1, grain: .2 }, 1), pneu = toon('#0d0c0e', { rough: .92 });
    if (police) { this.paint = lataria('#a9aeb8'); }
    put(inside || police ? g.body : g.longe, this.paint); put(g.trim, dark);
    if (police) { for (const s of [1, -1]) { const q = put(new THREE.BoxGeometry(.02, .2, 2.2), toon('#1d3fa8'), [.855 * s, .66, -.02], m, 0); q.material.polygonOffset = true; const t = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .19), new THREE.MeshBasicMaterial({ map: label('POLÍCIA', '#1d3fa8', '#fff', 512, 100) })); t.position.set(.868 * s, .66, 0); t.rotation.y = s * Math.PI / 2; m.add(t); }
      this.bar = [new THREE.MeshBasicMaterial({ color: '#ff2030' }), new THREE.MeshBasicMaterial({ color: '#2050ff' })]; this.barG = [];
      this.bar.forEach((b, i) => { put(new THREE.BoxGeometry(.42, .11, .22), b, [i ? .24 : -.24, 1.55, -.2]); const s = glow(i ? 0x2060ff : 0xff2030, 3.2); s.position.set(i ? .3 : -.3, 1.62, -.2); m.add(s); this.barG.push(s); }); }
    // rodas
    this.wheels = []; for (const z of [1.32, -1.32]) for (const s of [1, -1]) { const w = new THREE.Group(), sp = new THREE.Group(); w.position.set(.74 * s, .335, z); r.add(w); w.add(sp); const t = put(g.tire, pneu, [0, 0, 0], sp, .006); t.rotation.y = Math.PI / 2; const c = put(g.rim, toon('#4a4c58'), [0, 0, 0], sp, 0); c.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) { const b = put(g.star, chrome, [0, 0, 0], sp, 0); b.rotation.set(i * Math.PI / 3, Math.PI / 2, 0, 'XYZ'); } this.wheels.push({ w, sp, front: z > 0 }); }
    // faróis e lanternas
    this.head = new THREE.MeshBasicMaterial({ color: '#fff6cf' }); this.tail = new THREE.MeshBasicMaterial({ color: '#ff2a2a' }); this.head.toneMapped = false; this.gl = [];
    for (const s of [1, -1]) {
      put(new THREE.CapsuleGeometry(.085, .16, 6, 14).rotateZ(Math.PI / 2), this.head, [.57 * s, .66, 2.03]).scale.z = .6; put(new THREE.CapsuleGeometry(.07, .18, 6, 14).rotateZ(Math.PI / 2), this.tail, [.57 * s, .74, -2.03]).scale.z = .5;
      const a = glow(0xfff0c0, .8); a.position.set(.57 * s, .66, 2.2); m.add(a); const b = glow(0xff2020, .6); b.position.set(.57 * s, .74, -2.15); m.add(b); this.gl.push(a, b);
      put(new THREE.CapsuleGeometry(.05, .09, 4, 10).rotateZ(Math.PI / 2), this.paint, [.90 * s, .98, .78]);
    }
    const grille = put(new THREE.BoxGeometry(.62, .12, .05), dark, [0, .66, 2.065], m, .004); put(new THREE.CylinderGeometry(.05, .05, .03, 20).rotateX(Math.PI / 2), chrome, [0, .66, 2.10], m, .003);
    const pl = label(plate, '#dfe3ea', '#111', 256, 84); for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.42, .14), new THREE.MeshBasicMaterial({ map: pl })); t.position.set(0, .44, 2.168 * s); if (s < 0) t.rotation.y = Math.PI; m.add(t); }
    const gm = new THREE.MeshPhysicalMaterial({ color: '#0a1016', transparent: true, opacity: .10, depthWrite: false, side: THREE.DoubleSide, roughness: .03, metalness: 0, envMapIntensity: 1.6 }); gm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'float fv = pow(1. - abs(dot(normal, normalize(vViewPosition))), 3.); outgoingLight = min(outgoingLight, vec3(.55)); diffuseColor.a = clamp(.06 + fv * .5, 0., .6);\n#include <opaque_fragment>'); };
    this.glass = new THREE.Group(); m.add(this.glass); const pane = (w, h, p, rx, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); q.position.set(...p); q.rotation.set(rx, ry, 0, 'YXZ'); this.glass.add(q); return q; };
    this.wind = pane(1.24, .48, [0, 1.15, .80], -.62, 0); this.sideL = pane(1.95, .42, [.74, 1.15, -.15], -.27, Math.PI / 2); pane(1.95, .42, [-.74, 1.15, -.15], -.27, -Math.PI / 2);
    if (inside) { const sm = toon('#3a3550', {}, 1); for (const p of [[.36, 0, .02], [-.36, 0, .02], [.40, 0, -.86], [0, 0, -.86], [-.40, 0, -.86]]) put(g.seat, sm, p, m, .006); put(g.dash, dark, [0, 0, 0]);
      this.steer = new THREE.Group(); this.steer.position.set(.36, .97, .56); this.steer.rotation.x = -.45; m.add(this.steer); this.sw = new THREE.Group(); this.steer.add(this.sw); put(new THREE.TorusGeometry(.17, .021, 10, 30), dark, [0, 0, 0], this.sw, .005); put(new THREE.BoxGeometry(.32, .035, .02), dark, [0, 0, 0], this.sw, 0); put(new THREE.CylinderGeometry(.05, .05, .03, 16).rotateX(Math.PI / 2), dark, [0, 0, 0], this.sw, 0);
      const rl = new THREE.Mesh(new THREE.PlaneGeometry(.26, .08), new THREE.MeshBasicMaterial({ map: label('PAGODE 98', '#0a2a18', '#5dff9a', 256, 80) })); rl.position.set(0, .84, .63); rl.rotation.y = Math.PI; m.add(rl); }
    // amassado do tijolo
    this.dent = new THREE.Group(); m.add(this.dent); for (let i = 0; i < 7; i++) { const a = i * .9, q = put(new THREE.BoxGeometry(.014, .012, .10 + (i % 3) * .07), dark, [-.875, .70 + Math.sin(a) * .09, .35 + Math.cos(a) * .11], this.dent, 0); q.rotation.x = -a; } const d = put(new THREE.SphereGeometry(.12, 16, 12), toon('#5a1014'), [-.865, .70, .35], this.dent, 0); d.scale.x = .12; this.dent.visible = false; this.sus = { p: [0, 0, 0], v: [0, 0, 0] }; this.vel = new THREE.Vector3(); this.passo = -9; this.rodou = 0;
  }
  // a carroceria balança sobre as molas conforme acelera, freia, faz curva e passa em buraco
  put(x = 0, z = 0, ry = 0, y = 0) {
    this.root.visible = true; const R = this.root, S = this.sus, dt = REL.dt; if (this.passo !== REL.passo) { const nv = new THREE.Vector3(x - R.position.x, 0, z - R.position.z).divideScalar(dt), novo = this.passo < REL.passo - 1 || nv.length() * dt > 1.2; this.passo = REL.passo; if (novo) { S.p = [0, 0, 0]; S.v = [0, 0, 0]; if (!this.pre) this.vel.set(0, 0, 0); this.calma = 2; } else { const dv = nv.clone().sub(this.vel); if (this.calma > 0) { this.calma--; dv.set(0, 0, 0); } if (dv.length() > 4) dv.setLength(4); this.vel.copy(nv); const c = Math.cos(ry), s = Math.sin(ry), lx = dv.x * c - dv.z * s, lz = dv.x * s + dv.z * c, v = nv.length(); this.rodou += v * dt; S.v[0] -= lz * .16; S.v[2] += lx * .20; const d = this.rodou, b = (n, f) => { const i = Math.floor(n), u = n - i, h = k => { const q = Math.sin(k * 91.7 + f) * 43758.5; return q - Math.floor(q); }; return h(i) * (1 - u) + h(i + 1) * u - .5; }; const am = Math.min(1, v / 10); S.v[1] += b(d * .55, 1) * am * dt * 5.5; S.v[0] += b(d * .43, 2) * am * dt * 4.2; S.v[2] += b(d * .37, 3) * am * dt * 5.5; const F = [1.55, 1.9, 1.5]; for (let i = 0; i < 3; i++) { const k = 6.2832 * F[i]; S.v[i] = (S.v[i] - S.p[i] * k * k * dt) / (1 + 2 * .20 * k * dt); S.p[i] += S.v[i] * dt; } } this.pre = 0; }
    R.position.set(x, y, z); R.rotation.set(0, ry, 0); this.body.position.set(0, Math.max(-.09, S.p[1]), 0); this.body.rotation.set(S.p[0], 0, S.p[2]); this.sideL && (this.sideL.visible = true); for (const w of this.wheels) w.sp.rotation.x = this.rodou / (.345 * this.k); return this; }
  tranco(p = 0, h = 0, r = 0) { this.sus.v[0] += p; this.sus.v[1] += h; this.sus.v[2] += r; return this; }
  drive(t, v = 12, st = 0) { const m = REL.t; this.body.position.y += Math.sin(m * 71) * .0012; this.body.rotation.z += Math.sin(m * 63) * .0008; for (const w of this.wheels) w.w.rotation.y = w.front ? st * .45 : 0; if (this.sw) this.sw.rotation.z = -st * 1.6 + Math.sin(t * 3) * .05; this.root.updateMatrixWorld(true); return this; }
  lights(on) { this.gl.forEach(g => g.visible = on); this.head.color.set(on ? '#fff6cf' : '#aab0bd'); this.tail.color.set(on ? '#ff2a2a' : '#7a1c22'); return this; }
  siren(t) { const a = Math.sin(t * 14) > 0; this.barG[0].visible = a; this.barG[1].visible = !a; this.bar[0].color.set(a ? '#ff5060' : '#701018'); this.bar[1].color.set(a ? '#102060' : '#5080ff'); return a; }
  // assentos em coordenadas do carro
  seat(c, i, y = 0) { const p = [[.36, .02], [-.36, .02], [.42, -.84], [0, -.80], [-.42, -.84]][i], k = this.k; const v = new THREE.Vector3(p[0], .52, p[1] - .02).applyMatrix4((this.root.updateMatrixWorld(true), this.body.matrixWorld)); c.reset(v.x, v.y + y - .93 * c.s, v.z, this.root.rotation.y); c.sit(); c.leg('L', 1.62, .72, .08).leg('R', 1.62, .72, .08); if (c.s > 1.02) c.leg('L', 1.95, 1.0, .1, .3).leg('R', 1.95, 1.0, .1, .3); return c; }
  world(x, y, z) { this.root.updateMatrixWorld(true); return new THREE.Vector3(x, y, z).applyMatrix4(this.body.matrixWorld); }
  hands(c, l = 1, r = 1) { for (const [k, s, w] of [['L', 1, l], ['R', -1, r]]) if (w) { const a = -this.sw.rotation.z; const p = this.steer.localToWorld(new THREE.Vector3(Math.cos(.35) * .17 * s, Math.sin(.35 - a * 0) * .17, -.03)); c.reach(k, p.x, p.y, p.z, [.5, -1, -.1], w); } }
}
export function label(t, bg, fg, w = 512, h = 128, font = '"Bowlby One"', pad = .62) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; let s = h * pad; x.font = `${s}px ${font}`; const m = x.measureText(t).width; if (m > w * .92) s *= w * .92 / m; x.font = `${s}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * .54); const q = new THREE.CanvasTexture(c); q.colorSpace = 'srgb'; q.anisotropy = 4; return q; }
