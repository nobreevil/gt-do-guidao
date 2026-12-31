// Cel shading: luz em degrau, sombra colorida, contra-luz desenhado e contorno por casca invertida.
import * as THREE from 'three';
export const G = { rim: { value: new THREE.Color('#ff7ad9') }, rimD: { value: new THREE.Vector3(-.7, .35, -.6) }, px: { value: 1 / 720 }, sombra: { value: new THREE.Color('#5a4a9c') }, cheia: { value: new THREE.Color(0, 0, 0) } }; // cheia: luz de preenchimento do rosto (0 = desligada)
// pano agarrado: até dois pontos da roupa são esticados até a mão, com vincos saindo do punho
export const pano = () => ({ pg: { value: [new THREE.Vector4(), new THREE.Vector4()] }, pd: { value: [new THREE.Vector3(), new THREE.Vector3()] } });
const PV = 'uniform vec4 pg[2]; uniform vec3 pd[2]; varying vec3 vPa, vPb;\n', PUXA = `#include <skinning_vertex>
 { vec3 o = transformed; vPa = o - pg[0].xyz; vPb = o - pg[1].xyz; for (int i = 0; i < 2; i++) if (pg[i].w > 0.) { float q = length(o - pg[i].xyz) / pg[i].w; if (q < 1.) transformed += pd[i] * pow(1. - q, 1.35); } }`;
const PF = `uniform vec4 pg[2]; uniform vec3 pd[2]; varying vec3 vPa, vPb;
float vinco(vec3 r, float R, vec3 d){ if (R <= 0. || length(d) < .012) return 0.; vec3 n = normalize(d), a = normalize(cross(n, abs(n.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.))), b = cross(n, a); float q = length(r) / R, an = atan(dot(r, a), dot(r, b)), l = sin(an * 6. + sin(q * 5.) * .7); return smoothstep(.62, .74, l - q * .35) * smoothstep(.10, .16, q) * (1. - smoothstep(.75, .95, q)); }
`;
const LUZ = `varying vec3 vViewPosition;
struct ToonMaterial { vec3 diffuseColor; float spec; };
void RE_Direct_Toon(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight){
  float n = dot(geometryNormal, directLight.direction); float a = smoothstep(CORTE - .025, CORTE + .025, n), b = smoothstep(.62, .67, n);
  reflectedLight.directDiffuse += (a * .86 + b * .14) * directLight.color * BRDF_Lambert(material.diffuseColor);
  float h = max(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)), 0.); reflectedLight.directSpecular += material.spec * smoothstep(.0, .03, h - (1. - .055 * (material.spec + .4))) * directLight.color * .32; }
void RE_IndirectDiffuse_Toon(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight){ reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert(material.diffuseColor); }
#define RE_Direct RE_Direct_Toon
#define RE_IndirectDiffuse RE_IndirectDiffuse_Toon`;
// cabelo: mechas desenhadas descendo do alto da cabeça e um arco de brilho em zigue-zague (uFio = centro da cabeça em repouso)
const FIO = `
 { vec3 p = vFio - uFio; float r = length(p.xz), a = atan(p.x, p.z + .015), y = p.y, q = a * 23. + 1.7 * sin(a * 6.) + .9 * sin(y * 26. + a * 4.) + .35 * sin(y * 90. + a * 9.), w = fwidth(q), k = smoothstep(.012, .045, r) * (1. - smoothstep(.9, 2.6, w));
   float e = smoothstep(.70 - w * .5, .78 + w * .5, sin(q)), f = smoothstep(.80 - w * .5, .88 + w * .5, sin(q * .53 + 2.));
   float el = atan(y, r), z = .10 * sin(q) + .05 * sin(a * 11.), b = smoothstep(.02, .035, .115 - abs(el - .78 - z)) * smoothstep(-.35, .25, sin(q * .5 + 1.));
   vec3 c = diffuseColor.rgb; c *= 1. - .34 * e * k; c += (c * .28 + .012) * f * k; c += (c * .75 + .045) * b * smoothstep(.02, .05, r); diffuseColor.rgb = c; }`;
// pele por baixo da roupa: só a profundidade recua, para ela nunca vazar pelo pano
const RECUA = '{ vec4 q = projectionMatrix * vec4(mvPosition.xy, mvPosition.z - rec * .020, 1.); gl_Position.z = q.z / q.w * gl_Position.w; }';
export function cel({ map = null, color = '#fff', cut = false, spec = 0, corte = .08, rim = 1, dupla = false, emissive, vertexColors = false, satura = 1.12, puxa = null, rosto = 0, fio = null, recua = false, palp = null } = {}) {
  const m = new THREE.MeshToonMaterial({ map, color, alphaTest: cut ? .42 : 0, side: dupla || cut ? THREE.DoubleSide : THREE.FrontSide, vertexColors }); if (emissive) { m.emissive = new THREE.Color(emissive); }
  m.onBeforeCompile = s => { s.uniforms.uRim = G.rim; s.uniforms.uRimD = G.rimD; s.uniforms.uCheia = G.cheia; if (puxa) { Object.assign(s.uniforms, puxa); s.vertexShader = PV + s.vertexShader.replace('#include <skinning_vertex>', PUXA); s.fragmentShader = PF + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1. - .5 * max(vinco(vPa, pg[0].w, pd[0]), vinco(vPb, pg[1].w, pd[1]));'); }
    s.fragmentShader = 'uniform vec3 uRim, uRimD, uCheia;\n' + s.fragmentShader.replace('#include <lights_toon_pars_fragment>', LUZ.replaceAll('CORTE', corte.toFixed(3)))
      .replace('#include <lights_toon_fragment>', `ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.spec = ${spec.toFixed(2)};`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n { float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)); diffuseColor.rgb = max(mix(vec3(l), diffuseColor.rgb, ${satura.toFixed(2)}), 0.); }${fio ? FIO : ''}`)
      .replace('#include <opaque_fragment>', `${rosto ? '{ float q = smoothstep(.15, .35, dot(normal, normalize(vViewPosition))); vec3 sat = diffuseColor.rgb * mix(vec3(1.), diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), .001), .35); vec3 al = sat * uCheia * (.55 + .45 * q); outgoingLight = mix(outgoingLight, max(outgoingLight, al), step(.001, uCheia.r)); }' : ''}{ vec3 V = normalize(vViewPosition); float f = 1. - max(dot(normal, V), 0.); float lado = dot(normal, normalize((viewMatrix * vec4(uRimD, 0.)).xyz)); outgoingLight += uRim * (diffuseColor.rgb * .75 + .10) * smoothstep(.56, .60, f + lado * .22 - .06) * smoothstep(.05, .2, lado) * ${rim.toFixed(2)}; }\n#include <opaque_fragment>`); };
  if (recua) { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.vertexShader = 'attribute float rec;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + RECUA); }; }
  if (palp) { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.uniforms.uPal = palp.fecha; s.uniforms.uTom = palp.tom; s.vertexShader = 'attribute float lid; varying float vLid;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLid = lid;'); s.fragmentShader = 'uniform float uPal; uniform vec2 uTom; varying float vLid;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { float k = smoothstep(.10, .35, vLid) * smoothstep(.35, .85, uPal); vec3 p = mix(texture2D(map, uTom).rgb * .90, vec3(.05, .025, .02), smoothstep(.76, .84, vLid)); diffuseColor.rgb = mix(diffuseColor.rgb, p, k); }'); }; } // pálpebra fechada com a cor da pele: a textura ali é escura e virava um buraco
  if (fio) { const b = m.onBeforeCompile; m.onBeforeCompile = s => { b(s); s.uniforms.uFio = { value: fio }; s.vertexShader = 'varying vec3 vFio;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vFio = position;'); s.fragmentShader = 'uniform vec3 uFio; varying vec3 vFio;\n' + s.fragmentShader; }; }
  m.customProgramCacheKey = () => ['cel', spec, corte, rim, satura, cut, !!puxa, rosto, !!fio, recua, !!palp].join(); return m;
}
export function traco({ map = null, cut = false, cor = '#0b0713', w = 1.5, fixo = false, puxa = null, fundo = 0, recua = false } = {}) {
  const m = new THREE.MeshBasicMaterial({ color: cor, map: cut ? map : null, alphaTest: cut ? .5 : 0, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.uniforms.uPx = G.px; if (puxa) { Object.assign(s.uniforms, puxa); s.vertexShader = PV + s.vertexShader.replace('#include <skinning_vertex>', PUXA); } s.vertexShader = (fixo ? '#define esp 1.\n' : 'attribute float esp;\n') + 'uniform float uPx;\n' + (fixo ? s.vertexShader.replace('#include <begin_vertex>', 'vec3 objectNormal = normal;\n#include <begin_vertex>') : s.vertexShader).replace('#include <project_vertex>', `#include <project_vertex>\n { vec3 nv = normalize(normalMatrix * objectNormal); float d = clamp(-mvPosition.z, .3, 30.); mvPosition.xyz += nv * esp * ${w.toFixed(2)} * uPx * mix(1., .55, smoothstep(4., 22., d)) * d / projectionMatrix[1][1] * 2.; mvPosition.z -= ${(.0015 + fundo).toFixed(4)} + (1. - esp) * .02; gl_Position = projectionMatrix * mvPosition; ${recua ? RECUA : ''} }`); if (recua) s.vertexShader = 'attribute float rec;\n' + s.vertexShader;
    if (cut) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuse;'); };
  m.customProgramCacheKey = () => 'traco' + w + cut + cor + fixo + !!puxa + fundo + recua; m.toneMapped = true; return m;
}
