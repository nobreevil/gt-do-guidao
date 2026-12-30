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
export function cel({ map = null, color = '#fff', cut = false, spec = 0, corte = .08, rim = 1, dupla = false, emissive, vertexColors = false, satura = 1.12, puxa = null, rosto = 0 } = {}) {
  const m = new THREE.MeshToonMaterial({ map, color, alphaTest: cut ? .42 : 0, side: dupla || cut ? THREE.DoubleSide : THREE.FrontSide, vertexColors }); if (emissive) { m.emissive = new THREE.Color(emissive); }
  m.onBeforeCompile = s => { s.uniforms.uRim = G.rim; s.uniforms.uRimD = G.rimD; s.uniforms.uCheia = G.cheia; if (puxa) { Object.assign(s.uniforms, puxa); s.vertexShader = PV + s.vertexShader.replace('#include <skinning_vertex>', PUXA); s.fragmentShader = PF + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb *= 1. - .5 * max(vinco(vPa, pg[0].w, pd[0]), vinco(vPb, pg[1].w, pd[1]));'); }
    s.fragmentShader = 'uniform vec3 uRim, uRimD, uCheia;\n' + s.fragmentShader.replace('#include <lights_toon_pars_fragment>', LUZ.replaceAll('CORTE', corte.toFixed(3)))
      .replace('#include <lights_toon_fragment>', `ToonMaterial material; material.diffuseColor = diffuseColor.rgb; material.spec = ${spec.toFixed(2)};`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n { float l = dot(diffuseColor.rgb, vec3(.3,.59,.11)); diffuseColor.rgb = max(mix(vec3(l), diffuseColor.rgb, ${satura.toFixed(2)}), 0.); }`)
      .replace('#include <opaque_fragment>', `${rosto ? '{ float q = smoothstep(.15, .35, dot(normal, normalize(vViewPosition))); vec3 sat = diffuseColor.rgb * mix(vec3(1.), diffuseColor.rgb / max(max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), .001), .35); vec3 al = sat * uCheia * (.55 + .45 * q); outgoingLight = mix(outgoingLight, max(outgoingLight, al), step(.001, uCheia.r)); }' : ''}{ vec3 V = normalize(vViewPosition); float f = 1. - max(dot(normal, V), 0.); float lado = dot(normal, normalize((viewMatrix * vec4(uRimD, 0.)).xyz)); outgoingLight += uRim * (diffuseColor.rgb * .75 + .10) * smoothstep(.56, .60, f + lado * .22 - .06) * smoothstep(.05, .2, lado) * ${rim.toFixed(2)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey = () => ['cel', spec, corte, rim, satura, cut, !!puxa, rosto].join(); return m;
}
export function traco({ map = null, cut = false, cor = '#0b0713', w = 1.5, fixo = false, puxa = null, fundo = 0 } = {}) {
  const m = new THREE.MeshBasicMaterial({ color: cor, map: cut ? map : null, alphaTest: cut ? .5 : 0, side: THREE.BackSide });
  m.onBeforeCompile = s => { s.uniforms.uPx = G.px; if (puxa) { Object.assign(s.uniforms, puxa); s.vertexShader = PV + s.vertexShader.replace('#include <skinning_vertex>', PUXA); } s.vertexShader = (fixo ? '#define esp 1.\n' : 'attribute float esp;\n') + 'uniform float uPx;\n' + (fixo ? s.vertexShader.replace('#include <begin_vertex>', 'vec3 objectNormal = normal;\n#include <begin_vertex>') : s.vertexShader).replace('#include <project_vertex>', `#include <project_vertex>\n { vec3 nv = normalize(normalMatrix * objectNormal); float d = clamp(-mvPosition.z, .3, 30.); mvPosition.xyz += nv * esp * ${w.toFixed(2)} * uPx * mix(1., .55, smoothstep(4., 22., d)) * d / projectionMatrix[1][1] * 2.; mvPosition.z -= ${(.0015 + fundo).toFixed(4)} + (1. - esp) * .02; gl_Position = projectionMatrix * mvPosition; }`);
    if (cut) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = diffuse;'); };
  m.customProgramCacheKey = () => 'traco' + w + cut + cor + fixo + !!puxa + fundo; m.toneMapped = true; return m;
}
