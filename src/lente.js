// Lente: subquadros (antisserrilhado + desfoque de movimento), espelho do chão molhado, oclusão, foco, brilho e cor.
import * as THREE from 'three';
import { U } from './toon.js';
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export function lente(R, W, H, ESC = 1) {
  let w1 = W, h1 = H;
  const HF = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }, rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.round(w), Math.round(h), { ...HF, ...o });
  let sub, acc, ao, ao2, mir, bl = [], dof;
  const monta = (w, h) => { W = w; H = h; for (const x of [sub, acc, ao, ao2, mir, dof, ...bl]) x?.dispose(); w1 = Math.round(w * ESC); h1 = Math.round(h * ESC); sub = rt(w1, h1, { depthBuffer: true, depthTexture: new THREE.DepthTexture(w1, h1, THREE.UnsignedIntType) }); acc = rt(w, h); dof = rt(w, h); ao = rt(w / 2, h / 2); ao2 = rt(w / 2, h / 2); mir = rt(w1 / 2, h1 / 2, { depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); bl = []; for (let i = 1; i < 7; i++) bl.push(rt(w >> i, h >> i)); U.mirror.value = mir.texture; };
  monta(W, H);
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), cena = new THREE.Scene(); quad.frustumCulled = false; cena.add(quad);
  const mat = (fs, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, uniforms: Object.fromEntries(Object.entries({ ...un, dj }).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, toneMapped: false, ...o });
  const passa = (m, alvo) => { quad.material = m; R.setRenderTarget(alvo); R.render(cena, cam); };
  const dj = new THREE.Vector2(), Z = 'uniform sampler2D tD;uniform vec2 nf,dj;float lz(vec2 q){float d=texture2D(tD,q-dj).x;return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}\n';
  const soma = mat('uniform sampler2D t;uniform float k;uniform vec2 j,pq;void main(){vec2 q=u-j;vec3 c=texture2D(t,q).rgb;vec3 a=max(texture2D(t,q+vec2(pq.x,0.)).rgb,texture2D(t,q-vec2(pq.x,0.)).rgb),b=max(texture2D(t,q+vec2(0.,pq.y)).rgb,texture2D(t,q-vec2(0.,pq.y)).rgb),e=max(texture2D(t,q+pq).rgb,texture2D(t,q-pq).rgb);c=min(c,max(min(a,b),min(max(a,b),e))*1.08+.02);c=mix(vec3(0.),min(c,vec3(9.)),vec3(greaterThanEqual(c,vec3(0.))));gl_FragColor=vec4(c*k,1.);}', { t: null, k: 1, j: new THREE.Vector2(), pq: new THREE.Vector2() }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation, transparent: true });
  const mAO = mat(Z + `uniform vec2 px,tf;uniform float gr;float h(vec2 p){return fract(52.98*fract(dot(p,vec2(.0671,.00583))));}
    vec3 P(vec2 q){float z=lz(q);return vec3((q*2.-1.)*tf*z,-z);}
    void main(){float z=lz(u);if(z>45.){gl_FragColor=vec4(1.);return;}vec3 p=P(u),a=P(u+vec2(px.x,0.))-p,a2=p-P(u-vec2(px.x,0.)),b=P(u+vec2(0.,px.y))-p,b2=p-P(u-vec2(0.,px.y));if(abs(a2.z)<abs(a.z))a=a2;if(abs(b2.z)<abs(b.z))b=b2;vec3 n=normalize(cross(a,b));
    float o=0.,s=h(gl_FragCoord.xy)*6.283,R=.55;for(int i=0;i<14;i++){float f=(float(i)+.5)/14.;float an=s+float(i)*2.39996;vec2 q=u+vec2(cos(an),sin(an))*f*R/(z*tf)*.5;vec3 v=P(q)-p;float l=length(v);o+=max(0.,dot(v,n)/(l+1e-4)-.12)*smoothstep(R*1.6,R*.2,l);}
    gl_FragColor=vec4(vec3(clamp(1.-o/14.*1.9,0.,1.)),1.);}`, { tD: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), tf: new THREE.Vector2(), gr: 0 });
  const mBl = mat(Z + `uniform sampler2D t;uniform vec2 d;void main(){float z=lz(u),w=1.,s=texture2D(t,u).r;for(int i=1;i<=4;i++)for(int k=-1;k<=1;k+=2){vec2 q=u+d*float(i*k);float g=step(abs(lz(q)-z),z*.04+.03);s+=texture2D(t,q).r*g;w+=g;}gl_FragColor=vec4(vec3(s/w),1.);}`, { t: null, tD: null, nf: new THREE.Vector2(), d: new THREE.Vector2() });
  // foco: disco de 28 amostras com tamanho pelo círculo de confusão
  const mDof = mat(Z + `uniform sampler2D t,tA;uniform vec2 px;uniform float foco,ab;float coc(float z){return clamp(ab*(z-foco)/z,-1.,1.);}
    void main(){vec3 c0=texture2D(t,u).rgb*mix(.0,1.,texture2D(tA,u).r);float z0=lz(u),c=coc(z0);vec3 s=c0;float w=1.;float M=13.;float an=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583))))*6.283;
    if(ab>0.)for(int i=0;i<28;i++){float f=sqrt((float(i)+.5)/28.);an+=2.39996;vec2 q=u+vec2(cos(an),sin(an))*f*M*px;float z=lz(q),k=coc(z);float e=z<z0-.05?abs(k):min(abs(k),abs(c)*1.2);float g=smoothstep(f*M-1.5,f*M+1.5,e*M);vec3 v=texture2D(t,q).rgb*texture2D(tA,q).r;g*=1.+min(dot(v,vec3(.3)),3.)*.5;s+=v*g;w+=g;}
    gl_FragColor=vec4(s/w,1.);}`, { t: null, tA: null, tD: null, nf: new THREE.Vector2(), px: new THREE.Vector2(), foco: 4, ab: 0 });
  const mDn = mat('uniform sampler2D t;uniform vec2 px;uniform float lim;void main(){vec3 s=texture2D(t,u).rgb*.25;for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,i%2==0?-1.:1.);s+=texture2D(t,u+o*px).rgb*.125;s+=texture2D(t,u+vec2(i==0?-2.:i==1?2.:0.,i==2?-2.:i==3?2.:0.)*px).rgb*.0625;}float l=max(s.r,max(s.g,s.b));gl_FragColor=vec4(lim>0.?s*smoothstep(lim*.6,lim*1.8,l):s,1.);}', { t: null, px: new THREE.Vector2(), lim: 0 });
  const mUp = mat('uniform sampler2D t;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0.);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture2D(t,u+vec2(x,y)*px).rgb*(x==0?2.:1.)*(y==0?2.:1.);gl_FragColor=vec4(s/16.*k,1.);}', { t: null, px: new THREE.Vector2(), k: 1 }, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, transparent: true });
  const mFim = mat(`uniform sampler2D t,tB;uniform float ex,sat,seed,vin,br,imp,nit;uniform vec2 px;uniform vec3 som,luz;
    vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
    void main(){vec2 c=u-.5;float r=dot(c,c);vec2 ca=c*r*(.010+imp*.06);vec3 k=vec3(texture2D(t,u+ca).r,texture2D(t,u).g,texture2D(t,u-ca).b);if(nit>0.){vec3 z=k/(1.+k),m=vec3(0.);for(int i=0;i<4;i++){vec3 q=texture2D(t,u+px*vec2(i==0?-1.:i==1?1.:0.,i==2?-1.:i==3?1.:0.)).rgb;m+=q/(1.+q);}z=clamp(z+(z-m*.25)*nit,0.,.93);k=z/(1.-z);}k+=texture2D(tB,u).rgb*br;k*=ex;k*=1.-vin*smoothstep(.12,.62,r*1.25);
    k=aces(k);float l=dot(k,vec3(.2126,.7152,.0722));k=mix(vec3(l),k,sat);k=mix(k*som,k*luz,smoothstep(0.,.75,l))+ (som-1.)*.012*(1.-l);k=mix(k,k*k*(3.-2.*k),.28);k=max(k,0.);
    k=mix(k*12.92,1.055*pow(k,vec3(1./2.4))-.055,step(.0031308,k));float g=fract(sin(dot(gl_FragCoord.xy+seed*7.3,vec2(12.9898,78.233)))*43758.5453)-.5;gl_FragColor=vec4(k+g*.022*(1.-l*.6),1.);}`, { t: null, tB: null, ex: 1, sat: 1.12, seed: 0, vin: .55, br: .10, imp: 0, nit: ESC < 1 ? .55 : .15, px: new THREE.Vector2(1 / W, 1 / H), som: new THREE.Vector3(1, 1, 1), luz: new THREE.Vector3(1, 1, 1) });
  // espelho y = 0
  const mc = new THREE.PerspectiveCamera(), P = new THREE.Vector3(), D = new THREE.Vector3(), Uv = new THREE.Vector3();
  const espelha = (scene, C) => { const esc = []; scene.traverseVisible(o => { if (o.isMesh && o.material.userData?.molhado) esc.push(o); }); if (!esc.length) return; for (const o of esc) o.visible = false;
    C.updateMatrixWorld(); P.setFromMatrixPosition(C.matrixWorld); D.set(0, 0, -1).transformDirection(C.matrixWorld); Uv.set(0, 1, 0).transformDirection(C.matrixWorld); mc.position.set(P.x, -P.y, P.z); mc.up.set(Uv.x, -Uv.y, Uv.z); mc.lookAt(P.x + D.x, -P.y - D.y, P.z + D.z); mc.near = C.near; mc.far = C.far; mc.updateMatrixWorld(); mc.projectionMatrix.copy(C.projectionMatrix); mc.projectionMatrixInverse.copy(C.projectionMatrixInverse);
    U.mirrorM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(mc.projectionMatrix).multiply(mc.matrixWorldInverse);
    R.setRenderTarget(mir); R.clear(); R.render(scene, mc); for (const o of esc) o.visible = true; };
  R.autoClear = false; R.toneMapping = THREE.NoToneMapping;
  return {
    monta, get tam() { return [W, H]; },
    // encena(i): deixa cena e câmera no subquadro i
    foto(scene, C, N, encena, o = {}) {
      R.setRenderTarget(acc); R.setClearColor(0, 1); R.clear(); const bg = scene.userData.fundo || new THREE.Color(0);
      for (let i = 0; i < N; i++) { encena(i); R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = i === 0; if (i === 0) { R.setClearColor(bg, 1); if (o.espelho !== false) espelha(scene, C); } const h = (b) => { let f = 1, r = 0, k = i + 1; while (k) { f /= b; r += f * (k % b); k = k / b | 0; } return r - .5; }; const jx = N > 1 ? h(2) : 0, jy = N > 1 ? h(3) : 0; if (N > 1) C.setViewOffset(w1, h1, jx, jy, w1, h1); soma.uniforms.pq.value.set(1.6 / w1, 1.6 / h1); soma.uniforms.j.value.set(ESC < 1 ? jx / w1 : 0, ESC < 1 ? -jy / h1 : 0); R.setClearColor(bg, 1); R.setRenderTarget(sub); R.clear(); R.render(scene, C); C.clearViewOffset(); soma.uniforms.t.value = sub.texture; soma.uniforms.k.value = 1 / N; passa(soma, acc); }
      dj.copy(soma.uniforms.j.value); const nf = [C.near, C.far], tan = Math.tan(C.fov * Math.PI / 360), s = (m, v) => { for (const k in v) { const q = m.uniforms[k]; Array.isArray(v[k]) ? q.value.set(...v[k]) : q.value = v[k]; } return m; };
      passa(s(mAO, { tD: sub.depthTexture, nf, px: [2 / W, 2 / H], tf: [tan * W / H, tan] }), ao); passa(s(mBl, { t: ao.texture, tD: sub.depthTexture, nf, d: [2 / W, 0] }), ao2); passa(s(mBl, { t: ao2.texture, tD: sub.depthTexture, nf, d: [0, 2 / H] }), ao);
      const e = H / 720; passa(s(mDof, { t: acc.texture, tA: ao.texture, tD: sub.depthTexture, nf, px: [e / W, e / H], foco: o.foco || 4, ab: o.abertura || 0 }), dof);
      let src = dof; bl.forEach((b, i) => { passa(s(mDn, { t: src.texture, px: [1 / src.width, 1 / src.height], lim: i ? 0 : 1.5 }), b); src = b; }); for (let i = bl.length - 1; i > 0; i--) passa(s(mUp, { t: bl[i].texture, px: [1 / bl[i].width, 1 / bl[i].height], k: .85 }), bl[i - 1]);
      passa(s(mFim, { t: dof.texture, tB: bl[0].texture, ex: o.exp || 1, sat: o.sat || 1.12, seed: o.seed || 0, vin: o.vinheta ?? .5, br: o.brilho ?? .16, imp: o.impacto || 0, som: o.sombra || [1, 1, 1], luz: o.luz || [1, 1, 1] }), null);
    },
  };
}
