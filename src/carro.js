// Carros esculpidos em SDF, com cabine oca, bancos e volante.
import * as THREE from 'three';
import { toon, ink, cap, ell, rbox, mesh, toGeo } from './toon.js';

let G = null;
function geo() {
  if (G) return G;
  const taper = (c, h, r, k) => { const b = rbox(c, h, r); return { f: (x, y, z) => b.f(x * (1 + Math.max(0, y - .85) * k), y, z + (z > c[2] ? 1 : -1) * Math.max(0, y - .85) * .62 * (z > c[2] ? 1.05 : .75)), box: b.box }; };
  const Z = 1.32, arch = [Z, -Z].flatMap(z => [1, -1].map(s => ({ ...cap([s * .62, .33, z], [s * 1.2, .33, z], .40), sub: 1, k: .03 })));
  const body = [rbox([0, .60, 0], [.86, .27, 2.08], .13, { k: .09 }), rbox([0, .74, 1.15], [.78, .13, .85], .10, { k: .08 }), rbox([0, .78, -1.62], [.79, .14, .40], .10, { k: .08 }), taper([0, 1.10, -.22], [.80, .40, 1.28], .10, .28), rbox([0, .60, 1.35], [.87, .06, .7], .05, { k: .05 }),
    ...arch, taper([0, 1.0, -.22], [.73, .44, 1.17], .06, .28)].map((p, i, a) => i === a.length - 1 ? { ...p, sub: 1, k: .02 } : p);
  body.push(...[[.27, .35], [-.64, .42]].map(([z, h]) => rbox([0, 1.15, z], [2, .205, h], .06, { sub: 1 })), rbox([0, 1.16, 1.0], [.585, .205, .75], .06, { sub: 1 }), rbox([0, 1.16, -1.5], [.56, .19, .8], .06, { sub: 1 }));
  G = { body: toGeo(mesh(body, .027, .06)) };
  G.trim = toGeo(mesh([rbox([0, .42, 2.06], [.80, .10, .10], .06), rbox([0, .42, -2.06], [.80, .10, .10], .06), rbox([.86, .46, 0], [.03, .05, .85], .02), rbox([-.86, .46, 0], [.03, .05, .85], .02)], .025, .01));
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
    this.paint = toon(color, {}, 1); const dark = toon('#1b1922', {}, 1), chrome = toon('#cfd6e4', {}, 1);
    if (police) { this.paint = toon('#f1f3f7', {}, 1); }
    put(g.body, this.paint); put(g.trim, dark);
    if (police) { for (const s of [1, -1]) { const q = put(new THREE.BoxGeometry(.02, .2, 2.2), toon('#1d3fa8'), [.855 * s, .66, -.02], m, 0); q.material.polygonOffset = true; const t = new THREE.Mesh(new THREE.PlaneGeometry(1.0, .19), new THREE.MeshBasicMaterial({ map: label('POLÍCIA', '#1d3fa8', '#fff', 512, 100) })); t.position.set(.868 * s, .66, 0); t.rotation.y = s * Math.PI / 2; m.add(t); }
      this.bar = [new THREE.MeshBasicMaterial({ color: '#ff2030' }), new THREE.MeshBasicMaterial({ color: '#2050ff' })]; this.barG = [];
      this.bar.forEach((b, i) => { put(new THREE.BoxGeometry(.42, .11, .22), b, [i ? .24 : -.24, 1.55, -.2]); const s = glow(i ? 0x2060ff : 0xff2030, 3.2); s.position.set(i ? .3 : -.3, 1.62, -.2); m.add(s); this.barG.push(s); }); }
    // rodas
    this.wheels = []; for (const z of [1.32, -1.32]) for (const s of [1, -1]) { const w = new THREE.Group(), sp = new THREE.Group(); w.position.set(.74 * s, .335, z); r.add(w); w.add(sp); const t = put(g.tire, dark, [0, 0, 0], sp, .006); t.rotation.y = Math.PI / 2; const c = put(g.rim, toon('#4a4c58'), [0, 0, 0], sp, 0); c.rotation.z = Math.PI / 2; for (let i = 0; i < 3; i++) { const b = put(g.star, chrome, [0, 0, 0], sp, 0); b.rotation.set(i * Math.PI / 3, Math.PI / 2, 0, 'XYZ'); } this.wheels.push({ w, sp, front: z > 0 }); }
    // faróis e lanternas
    this.head = new THREE.MeshBasicMaterial({ color: '#fff6cf' }); this.tail = new THREE.MeshBasicMaterial({ color: '#ff2a2a' }); this.gl = [];
    for (const s of [1, -1]) {
      put(new THREE.CapsuleGeometry(.085, .16, 6, 14).rotateZ(Math.PI / 2), this.head, [.57 * s, .66, 2.03]).scale.z = .6; put(new THREE.CapsuleGeometry(.07, .18, 6, 14).rotateZ(Math.PI / 2), this.tail, [.57 * s, .74, -2.03]).scale.z = .5;
      const a = glow(0xfff0c0, .8); a.position.set(.57 * s, .66, 2.2); m.add(a); const b = glow(0xff2020, .6); b.position.set(.57 * s, .74, -2.15); m.add(b); this.gl.push(a, b);
      put(new THREE.CapsuleGeometry(.05, .09, 4, 10).rotateZ(Math.PI / 2), this.paint, [.90 * s, .98, .78]);
    }
    const grille = put(new THREE.BoxGeometry(.62, .12, .05), dark, [0, .66, 2.065], m, .004); put(new THREE.CylinderGeometry(.05, .05, .03, 20).rotateX(Math.PI / 2), chrome, [0, .66, 2.10], m, .003);
    const pl = label(plate, '#dfe3ea', '#111', 256, 84); for (const s of [1, -1]) { const t = new THREE.Mesh(new THREE.PlaneGeometry(.42, .14), new THREE.MeshBasicMaterial({ map: pl })); t.position.set(0, .44, 2.168 * s); if (s < 0) t.rotation.y = Math.PI; m.add(t); }
    const gm = new THREE.MeshBasicMaterial({ color: '#9fd0ff', transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });
    this.glass = new THREE.Group(); m.add(this.glass); const pane = (w, h, p, rx, ry) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); q.position.set(...p); q.rotation.set(rx, ry, 0, 'YXZ'); this.glass.add(q); return q; };
    this.wind = pane(1.24, .48, [0, 1.15, .80], -.62, 0); this.sideL = pane(1.95, .42, [.74, 1.15, -.15], -.27, Math.PI / 2); pane(1.95, .42, [-.74, 1.15, -.15], -.27, -Math.PI / 2);
    if (inside) { const sm = toon('#3a3550', {}, 1); for (const p of [[.36, 0, .02], [-.36, 0, .02], [.40, 0, -.86], [0, 0, -.86], [-.40, 0, -.86]]) put(g.seat, sm, p, m, .006); put(g.dash, dark, [0, 0, 0]);
      this.steer = new THREE.Group(); this.steer.position.set(.36, .97, .56); this.steer.rotation.x = -.45; m.add(this.steer); this.sw = new THREE.Group(); this.steer.add(this.sw); put(new THREE.TorusGeometry(.17, .021, 10, 30), dark, [0, 0, 0], this.sw, .005); put(new THREE.BoxGeometry(.32, .035, .02), dark, [0, 0, 0], this.sw, 0); put(new THREE.CylinderGeometry(.05, .05, .03, 16).rotateX(Math.PI / 2), chrome, [0, 0, 0], this.sw, .003);
      const rl = new THREE.Mesh(new THREE.PlaneGeometry(.26, .08), new THREE.MeshBasicMaterial({ map: label('PAGODE 98', '#0a2a18', '#5dff9a', 256, 80) })); rl.position.set(0, .84, .63); rl.rotation.y = Math.PI; m.add(rl); }
    // amassado do tijolo
    this.dent = new THREE.Group(); m.add(this.dent); for (let i = 0; i < 7; i++) { const a = i * .9, q = put(new THREE.BoxGeometry(.014, .012, .10 + (i % 3) * .07), dark, [-.875, .70 + Math.sin(a) * .09, .35 + Math.cos(a) * .11], this.dent, 0); q.rotation.x = -a; } const d = put(new THREE.SphereGeometry(.12, 16, 12), toon('#5a1014'), [-.865, .70, .35], this.dent, 0); d.scale.x = .12; this.dent.visible = false;
  }
  put(x = 0, z = 0, ry = 0, y = 0) { this.root.visible = true; this.root.position.set(x, y, z); this.root.rotation.set(0, ry, 0); this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.sideL && (this.sideL.visible = true); return this; }
  drive(t, v = 12, st = 0) { this.body.position.y = Math.sin(t * 17) * .006 + Math.sin(t * 7.3) * .008; this.body.rotation.set(Math.sin(t * 5) * .004, 0, -st * .06); for (const w of this.wheels) { w.sp.rotation.x = t * v / .4; w.w.rotation.y = w.front ? st * .45 : 0; } if (this.sw) this.sw.rotation.z = -st * 1.6 + Math.sin(t * 3) * .05; return this; }
  lights(on) { this.gl.forEach(g => g.visible = on); this.head.color.set(on ? '#fff6cf' : '#aab0bd'); this.tail.color.set(on ? '#ff2a2a' : '#7a1c22'); return this; }
  siren(t) { const a = Math.sin(t * 14) > 0; this.barG[0].visible = a; this.barG[1].visible = !a; this.bar[0].color.set(a ? '#ff5060' : '#701018'); this.bar[1].color.set(a ? '#102060' : '#5080ff'); return a; }
  // assentos em coordenadas do carro
  seat(c, i, y = 0) { const p = [[.36, .02], [-.36, .02], [.42, -.84], [0, -.80], [-.42, -.84]][i], k = this.k; const v = new THREE.Vector3(p[0], .52, p[1] - .02).applyMatrix4((this.root.updateMatrixWorld(true), this.body.matrixWorld)); c.reset(v.x, v.y + y - .93 * c.s, v.z, this.root.rotation.y); c.sit(); c.leg('L', 1.62, .72, .08).leg('R', 1.62, .72, .08); if (c.s > 1.02) c.leg('L', 1.95, 1.0, .1, .3).leg('R', 1.95, 1.0, .1, .3); return c; }
  world(x, y, z) { this.root.updateMatrixWorld(true); return new THREE.Vector3(x, y, z).applyMatrix4(this.body.matrixWorld); }
  hands(c, l = 1, r = 1) { for (const [k, s, w] of [['L', 1, l], ['R', -1, r]]) if (w) { const a = -this.sw.rotation.z; const p = this.steer.localToWorld(new THREE.Vector3(Math.cos(.35) * .17 * s, Math.sin(.35 - a * 0) * .17, -.03)); c.reach(k, p.x, p.y, p.z, [.5, -1, -.1], w); } }
}
export function label(t, bg, fg, w = 512, h = 128, font = '"Bowlby One"', pad = .62) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; let s = h * pad; x.font = `${s}px ${font}`; const m = x.measureText(t).width; if (m > w * .92) s *= w * .92 / m; x.font = `${s}px ${font}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h * .54); const q = new THREE.CanvasTexture(c); q.colorSpace = 'srgb'; q.anisotropy = 4; return q; }
