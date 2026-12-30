// Personagem: esqueleto, malhas em cel, rosto, dedos e molas.
import * as THREE from 'three'; import { cel, traco } from './cel.js';
const TL = new THREE.TextureLoader(), cache = {}; const V = (...a) => new THREE.Vector3(...a);
const tex = async f => cache[f] ??= await TL.loadAsync('elenco/tex/' + f).then(t => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
const EST = { pele: { w: 1.5, spec: .12, corte: .06 }, hair: { w: 1.3, spec: .55, corte: .12 }, beard: { w: 0 }, eyebrows: { w: 0, satura: 1 }, olho: { w: 0, rim: 0, corte: -.6 }, shoes: { w: 1.5, spec: .35 }, metal: { w: 1.1, spec: 1, corte: .2 }, chapeu: { w: 1.5 } };
// olho desenhado: branco, íris grande com aro escuro e brilho
const IRIS = { brown: ['#5a2d14', '#a8622c'], brownlight: ['#7a4a18', '#d49a3e'], blue: ['#1f5fb0', '#6fc4ff'], green: ['#2f6a35', '#8fd06a'] };
function olhos({ r, cor }) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'), [a, b] = IRIS[cor] || IRIS.brown, d = (R, f, dx = 0, dy = 0) => { x.fillStyle = f; x.beginPath(); x.arc(256 + dx, 256 + dy, R, 0, 7); x.fill(); };
  x.fillStyle = '#f7f1ea'; x.fillRect(0, 0, 512, 512); d(118, '#120a0c'); d(108, a); x.save(); x.beginPath(); x.arc(256, 256, 104, 0, 7); x.clip(); d(100, b, 0, 58); x.restore(); d(52, '#070406'); d(24, '#fff', 40, -44); d(11, '#fff', -34, 40);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const g = new THREE.SphereGeometry(r, 28, 20), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / r / 2, p.getZ(i) > 0 ? .5 + p.getY(i) / r / 2 : .02);
  return [g, new THREE.MeshBasicMaterial({ map: t, color: '#d8d2e2' })];
}
export async function carrega(nome) {
  const [j, b] = await Promise.all([fetch(`elenco/${nome}.json`).then(r => r.json()), fetch(`elenco/${nome}.bin`).then(r => r.arrayBuffer())]); const f = ([o, n]) => new Float32Array(b, o, n), g = new THREE.Group();
  const O = j.ossos.map(o => { const x = new THREE.Bone(); x.name = o.n; x.userData.h = V(...o.h); return x; }), osso = Object.fromEntries(O.map(o => [o.name, o]));
  j.ossos.forEach((o, i) => { if (o.p < 0) { g.add(O[i]); O[i].position.copy(O[i].userData.h); } else { O[o.p].add(O[i]); O[i].position.copy(O[i].userData.h).sub(O[o.p].userData.h); } O[i].userData.p0 = O[i].position.clone(); });
  g.updateMatrixWorld(true); const esq = new THREE.Skeleton(O), rostos = [];
  const [ge, me] = olhos(j.olho); for (const l of 'lr') { const o = new THREE.Mesh(ge, me); o.receiveShadow = false; osso['eye_' + l].add(o); }
  for (const m of j.malhas) { if (m.k === 'olho') continue;
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(f(m.P), 3)); q.setAttribute('normal', new THREE.BufferAttribute(f(m.N), 3)); const uv = f(m.U); q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.setIndex(new THREE.BufferAttribute(new Uint32Array(b, ...m.I), 1));
    q.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(b, ...m.J), 4)); q.setAttribute('skinWeight', new THREE.BufferAttribute(f(m.W), 4)); q.setAttribute('esp', new THREE.BufferAttribute(f(m.E), 1)); const nomes = Object.keys(m.F), nv = m.P[1];
    if (nomes.length) { q.morphTargetsRelative = true; q.morphAttributes.position = nomes.map(k => { const d = new Float32Array(nv), i = new Uint32Array(b, ...m.F[k][0]), v = f(m.F[k][1]); i.forEach((a, n) => { d[a * 3] = v[n * 3]; d[a * 3 + 1] = v[n * 3 + 1]; d[a * 3 + 2] = v[n * 3 + 2]; }); const at = new THREE.BufferAttribute(d, 3); at.name = k; return at; }); }
    const map = m.tex ? await tex(m.tex) : null, e = EST[m.k] || { w: 1.5 }; const mat = m.n === 'tongue01' ? cel({ color: '#c4525c', rim: 0 }) : m.n === 'teeth_front' ? cel({ color: '#fbf6ea', rim: 0, corte: -.4 }) : cel({ map, color: m.cor || '#fff', cut: m.cut, spec: e.spec || 0, corte: e.corte ?? .08, rim: e.rim ?? 1, dupla: !['pele', 'olho', 'metal'].includes(m.k), satura: e.satura });
    const s = new THREE.SkinnedMesh(q, mat); s.name = m.n; s.frustumCulled = false; s.castShadow = !['olho', 'eyebrows', 'always'].includes(m.k) && !['eyelashes01', 'tongue01', 'teeth_front'].includes(m.n); s.receiveShadow = m.k !== 'olho'; g.add(s); s.bind(esq, new THREE.Matrix4()); if (nomes.length) { s.morphTargetDictionary = Object.fromEntries(nomes.map((k, i) => [k, i])); s.morphTargetInfluences = nomes.map(() => 0); rostos.push(s); }
    if ((e.w ?? 0) && !['eyelashes01', 'tongue01', 'teeth_front'].includes(m.n)) { const t = new THREE.SkinnedMesh(q, traco({ map, cut: m.cut, w: e.w })); t.frustumCulled = false; g.add(t); t.bind(esq, new THREE.Matrix4()); if (nomes.length) { t.morphTargetDictionary = s.morphTargetDictionary; t.morphTargetInfluences = s.morphTargetInfluences; } }
  }
  const a = { nome, g, O, osso, alt: j.alt, rostos, expr: j.expr }; a.rosto = (p) => { for (const s of rostos) { s.morphTargetInfluences.fill(0); for (const [k, v] of Object.entries(p)) for (const [n, w] of j.expr[k] || [[k, 1]]) { const i = s.morphTargetDictionary[n]; if (i !== undefined) s.morphTargetInfluences[i] += v * w; } } }; return a;
}
