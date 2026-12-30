"""Monta o elenco a partir dos dados CC0 do MakeHuman (malha base, alvos de forma, roupas e texturas).
uso: python3 -I v3/gente.py <pasta web/assets> <pasta data/targets do MakeHuman> <pasta com cv2> [nomes...]
Saída: v3/elenco/<nome>.json/.bin e texturas pintadas em v3/elenco/tex/."""
import sys, json, gzip, os
from concurrent.futures import ProcessPoolExecutor
import numpy as np
A, TG, CV = [os.path.abspath(p) + '/' for p in sys.argv[1:4]]; sys.path.append(CV); import cv2
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'elenco') + '/'
T = {'f': np.float32, 'I': np.uint32, 'h': np.int16, 'H': np.uint16}
def abre(nome, layout=None):
    j = json.load(open(A + nome + '.json')); L = layout or j['layout']; b = gzip.open(A + nome + '.bin.gz', 'rb').read(); d = {}
    for k, v in L.items():
        o, n, t = v[:3]; f = v[3] if len(v) > 3 else None; s = np.dtype(T[t]).itemsize; raw = np.frombuffer(b, np.uint8, n * s, o)
        if f in ('planes', 'xyz'):
            r = np.empty(n * 2, np.uint8); r[0::2] = raw[:n]; r[1::2] = raw[n:]; a = r.view(T[t])
            if f == 'xyz': a = a.reshape(3, -1).T.reshape(-1)
        else: a = raw.view(T[t]) if o % s == 0 else np.frombuffer(raw.tobytes(), T[t])
        d[k] = a.copy()
    return j, d
def alvo(d, n):
    g = d[n + ':g'].astype(np.int64); return np.cumsum(g) - 1, d[n + ':d'].reshape(-1, 3)

def comp(M, nome, v):
    o = []
    for p in M['macrotargets'][nome]['parts']:
        if p['lowest'] < v < p['highest']:
            q = (v - p['lowest']) / (p['highest'] - p['lowest'])
            if p['low']: o.append((p['low'], 1 - q))
            if p['high']: o.append((p['high'], q))
    return o
def normais(P, src, I):
    n = np.zeros((src.max() + 1, 3)); t = I.reshape(-1, 3); f = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]])
    for k in range(3): np.add.at(n, src[t[:, k]], f)
    n = n[src]; return (n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)).astype(np.float32)
def pele4(J, W, refs, rw):
    n = len(refs); m = np.zeros((n, 64), np.float32)
    for r in range(3):
        for k in range(4): np.add.at(m, (np.arange(n), J[refs[:, r], k]), W[refs[:, r], k] * rw[:, r])
    m[m < .001] = 0; i = np.argsort(-m, 1)[:, :4]; w = np.take_along_axis(m, i, 1); s = w.sum(1, keepdims=True); w = np.where(s > 0, w / np.maximum(s, 1e-9), [1, 0, 0, 0]); return i.astype(np.uint16), w.astype(np.float32)
def pinta(img, forca=1):  # tira o ruído de foto e deixa em manchas chapadas, como ilustração
    a = img[..., :3]; 
    for _ in range(2): a = cv2.bilateralFilter(a, 9, 28 * forca, 9)
    a = cv2.edgePreservingFilter(a, flags=1, sigma_s=18, sigma_r=.18 * forca); return a if img.shape[2] == 3 else np.dstack([a, img[..., 3]])
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
def tinge(img, cor, contraste=1.):  # recolore mantendo claro/escuro
    a = img[..., :3].astype(np.float32); l = a.mean(2, keepdims=True); m = l[img[..., 3] > 128].mean() if img.shape[2] == 4 else l.mean(); r = np.clip(hexa(cor) * (1 + (l / max(m, 1) - 1) * contraste), 0, 255).astype(np.uint8); return r if img.shape[2] == 3 else np.dstack([r, img[..., 3]])

B = lambda g, idade, mu, we, af, asi=.05: dict(gender=g, age=.5 + (idade - 25) / 130, muscle=mu, weight=we, race=dict(african=af, asian=asi, caucasian=1 - af - asi))
E = dict(
 beto=dict(body=B(.95, 25, .45, .3, .15), alt=1.76, cab=1.16, mao=1.08, pele='#d9a07c', olho='brown', face=dict(earSize=.7, earWing=1.1, noseSize=.5, noseLength=.5, noseTip=.4, eyeSize=1.0, chinProminent=-.4, chinWidth=-.3, headLength=.15, headWidth=-.15), x={'neck/neck-scale-horiz-decr': .7, 'neck/neck-scale-vert-incr': .6, 'torso/torso-scale-horiz-decr': .4},
   itens=['short02', 'eyebrow003', 'namuhekam_male_polo_shirt', 'toigo_wool_pants', 'shoes05'], cor=dict(short02='#3a2317', eyebrow003='#2a1810', namuhekam_male_polo_shirt='#2f9e8f', toigo_wool_pants='#3b4668', shoes05=None)),
 guidao=dict(body=B(1, 37, .95, 1., .8), alt=2.04, cab=1.02, mao=1.2, pele='#7d4a30', olho='brown', face=dict(noseWidth=.8, noseSize=.7, lips=.5, chinWidth=1.0, headWidth=.5, eyeSize=-.1, chinProminent=.4), x={'neck/neck-scale-horiz-incr': .9, 'stomach/stomach-pregnant-incr': .75, 'torso/torso-scale-horiz-incr': .8, 'neck/neck-double-incr': .5, 'torso/torso-vshape-incr': .4},
   itens=['eyebrow002', 'elvs_crude_t-shirt_male', 'cortu_cargo_pants', 'shoes03'], barba=.93, cor={'eyebrow002': '#120d0b', 'elvs_crude_t-shirt_male': '#e9e4d8', 'cortu_cargo_pants': '#5b6040', 'shoes03': '#22201f'}, bone='#c22a2a', corrente='#ffc53a'),
 fernanda=dict(body=B(0, 27, .42, 1., .3), alt=1.66, cab=1.13, mao=1.05, pele='#c98a64', olho='brownlight', face=dict(eyeSize=.9, lips=1.0, noseSize=.1, headWidth=.3, cheekbones=.6), x={'buttocks/buttocks-volume-incr': .8, 'stomach/stomach-tone-decr': .6, 'stomach/stomach-pregnant-incr': .3, 'hip/hip-scale-horiz-incr': .5, 'head/head-fat-incr': .6, 'neck/neck-double-incr': .6, 'measure/measure-thigh-circ-incr': .5},
   itens=['cortu_strawberry_cloud_hair', 'eyebrow010', 'toigo_keyhole_tank_top', 'cortu_jeans_shorts', 'shoes05'], cor=dict(cortu_strawberry_cloud_hair='#7a1f3d', eyebrow010='#2a1318', toigo_keyhole_tank_top=None, cortu_jeans_shorts='#33538f', shoes05='#f2f2f2'), make=('#2f6fe0', .95, '#e0143f', 1.0)),
 caroline=dict(body=B(0, 25, .5, .42, 0), alt=1.70, cab=1.12, mao=1., pele='#ecb898', olho='blue', face=dict(eyeSize=.9, lips=.5, noseSize=-.4, chinWidth=-.2), x={},
   itens=['long01', 'eyebrow006', 'toigo_halter_dress_knee_length', 'toigo_ankle_boots_female'], cor=dict(long01='#e8c56a', eyebrow006='#8a6636', toigo_halter_dress_knee_length='#d11f4a', toigo_ankle_boots_female=None), make=('#6b5a8c', .4, '#c9304d', .7)),
 corre1=dict(body=B(1, 31, .75, .98, .1), alt=1.86, cab=1.08, mao=1.12, pele='#c98f6a', olho='brown', face=dict(noseSize=.7, noseHump=.9, chinWidth=.8, headWidth=.4), x={'stomach/stomach-pregnant-incr': .6, 'neck/neck-double-incr': 1},
   itens=['eyebrow002', 'beard_goatee', 'male_casualsuit04', 'shoes06'], barba=.45, cor=dict(eyebrow002='#1a1210', beard_goatee='#1a1210', male_casualsuit04=None, shoes06=None), bandana='#1c1c22', corrente='#dfe6ee'),
 corre2=dict(body=B(1, 26, .6, .3, .9), alt=1.88, cab=1.08, mao=1.1, pele='#6b3f2a', olho='brown', face=dict(headLength=.6, noseWidth=.5, lips=.6), x={},
   itens=['afro01', 'eyebrow005', 'male_casualsuit06', 'shoes05'], barba=.4, cor=dict(afro01='#1c1411', eyebrow005='#120d0b', male_casualsuit06=None, shoes05='#d23a3a'), corrente='#ffc53a'),
 corre3=dict(body=B(1, 33, .85, .6, .2, .4), alt=1.78, cab=1.08, mao=1.1, pele='#b77a52', olho='brown', face=dict(headWidth=.6, noseWidth=.4, chinWidth=.5), x={'torso/torso-scale-horiz-incr': .5},
   itens=['short04', 'eyebrow003', 'male_casualsuit05', 'shoes04'], barba=.85, cor=dict(short04='#1a1512', eyebrow003='#120d0b', male_casualsuit05=None, shoes04=None)),
 moca=dict(body=B(0, 29, .5, .5, .95), alt=1.70, cab=1.12, mao=1., pele='#8a5438', olho='brown', face=dict(lips=.6, eyeSize=.7), x={},
   itens=['toigo_inverted_bob_with_bangs', 'eyebrow007', 'toigo_shift_dress', 'toigo_ankle_boots_female'], cor=dict(toigo_inverted_bob_with_bangs='#2a1a4a', eyebrow007='#120d0b', toigo_shift_dress='#7a2fd0', toigo_ankle_boots_female=None), make=('#d8a23a', .6, '#a81e3c', .9)),
 pai=dict(body=B(1, 52, .5, .75, .15), alt=1.74, cab=1.12, mao=1.08, pele='#d39c78', olho='brown', face=dict(noseSize=.6, earSize=.6, chinWidth=.4, headWidth=.2), x={'stomach/stomach-pregnant-incr': .8, 'neck/neck-double-incr': .5},
   itens=['short04', 'eyebrow002', 'male_casualsuit02', 'shoes04'], barba=.35, cor=dict(short04='#77706c', eyebrow002='#3a302c', male_casualsuit02=None, shoes04=None)),
 mae=dict(body=B(0, 49, .4, .7, .15), alt=1.60, cab=1.13, mao=1., pele='#dba884', olho='brown', face=dict(chinWidth=-.5, chinProminent=-.3, eyeSize=.4, noseSize=.2, cheekbones=.4), x={'stomach/stomach-pregnant-incr': .2},
   itens=['toigo_curled_under_bob', 'eyebrow006', 'female_casualsuit01', 'shoes01'], cor=dict(toigo_curled_under_bob='#5a3020', eyebrow006='#3a2015', female_casualsuit01=None, shoes01=None), make=('#8a5a6c', .2, '#b8505a', .5)),
 loira=dict(body=B(0, 43, .5, .45, 0), alt=1.70, cab=1.10, mao=1., pele='#e6b08c', olho='blue', face=dict(chinWidth=-.5, chinProminent=-.3, eyeSize=.6, lips=.7, noseSize=-.3, cheekbones=.6), x={},
   itens=['toigo_curled_under_bob', 'eyebrow007', 'female_elegantsuit01', 'toigo_ankle_boots_female'], cor=dict(toigo_curled_under_bob='#ecc878', eyebrow007='#8a6636', female_elegantsuit01=None, toigo_ankle_boots_female=None), make=('#5a6a9c', .6, '#c0203c', .95)),
 amiga1=dict(body=B(0, 26, .5, .42, .2), alt=1.68, cab=1.12, mao=1., pele='#c98d66', olho='brown', face=dict(chinWidth=-.5, chinProminent=-.3, eyeSize=.8, lips=.7, noseSize=-.2), x={},
   itens=['toigo_curled_under_bob_with_bangs', 'eyebrow006', 'toigo_cut_out_dress', 'toigo_ankle_boots_female'], cor=dict(toigo_curled_under_bob_with_bangs='#2a1814', eyebrow006='#1a100c', toigo_cut_out_dress='#1fa5b8', toigo_ankle_boots_female=None), make=('#1f8f9c', .7, '#d8305a', .9)),
 amiga2=dict(body=B(0, 27, .5, .45, .35), alt=1.66, cab=1.12, mao=1., pele='#b8794f', olho='brownlight', face=dict(chinWidth=-.5, chinProminent=-.3, eyeSize=.8, lips=.6, cheekbones=.5), x={},
   itens=['toigo_blunt_bob_with_bangs', 'eyebrow010', 'toigo_strapless_ruffle_top_dress', 'toigo_ankle_boots_female'], cor=dict(toigo_blunt_bob_with_bangs='#8a2f1c', eyebrow010='#2a1310', toigo_strapless_ruffle_top_dress='#e8a020', toigo_ankle_boots_female=None), make=('#c05a20', .6, '#a81e3c', .9)),
 chefe=dict(body=B(1, 38, .75, .5, .25), alt=1.56, cab=1.15, mao=1.12, pele='#bd8258', olho='brown', face=dict(noseSize=.5, chinWidth=.6, headWidth=.5), x={'stomach/stomach-pregnant-incr': .35},
   itens=['eyebrow002', 'spamrakuen_sagerfrogs_glasses_01', 'beard_goatee', 'cortu_cargo_pants', 'shoes05'], barba=.5, cor=dict(eyebrow002='#120d0b', spamrakuen_sagerfrogs_glasses_01='#15121a', beard_goatee='#120d0b', cortu_cargo_pants='#2b2b38', shoes05='#f0f0f0'), bandana='#c21f35', corrente='#ffc53a'),
 patroa=dict(body=B(0, 36, .5, 1., .8), alt=1.66, cab=1.10, mao=1.08, pele='#7a4a32', olho='brown', face=dict(chinWidth=-.5, chinProminent=-.3, lips=.6, noseWidth=.4, headWidth=.4), x={'stomach/stomach-pregnant-incr': .6, 'buttocks/buttocks-volume-incr': .6, 'head/head-fat-incr': .5, 'neck/neck-double-incr': .6},
   itens=['toigo_inverted_bob', 'eyebrow002', 'joepal_crude_t-shirt_female', 'cortu_jeans_shorts', 'shoes05'], cor={'toigo_inverted_bob': '#1a1012', 'eyebrow002': '#120d0b', 'joepal_crude_t-shirt_female': '#e85a8a', 'cortu_jeans_shorts': '#3a4a70', 'shoes05': '#dddddd'}),
 nene=dict(idade=.09, body=B(.8, 25, .5, .6, .7), alt=.92, cab=1.0, mao=1., pele='#8a5a40', olho='brown', face=dict(eyeSize=.5), x={},
   itens=['short01', 'eyebrow003', 'elvs_crude_t-shirt_male', 'toigo_harem_pants', 'shoes05'], cor={'short01': '#1a1210', 'eyebrow003': '#120d0b', 'elvs_crude_t-shirt_male': '#f2c230', 'toigo_harem_pants': '#3a6ac2', 'shoes05': '#e23a3a'}),
 pm=dict(body=B(1, 41, .75, .7, .3), alt=1.82, cab=1.08, mao=1.1, pele='#b87f5a', olho='brown', face=dict(chinWidth=.9, noseSize=.4, headWidth=.3), x={'torso/torso-scale-horiz-incr': .5, 'stomach/stomach-pregnant-incr': .4},
   itens=['short04', 'eyebrow002', 'rehmanpolanski_moustache_viking', 'namuhekam_male_polo_shirt', 'cortu_cargo_pants', 'shoes03'], barba=.2, cor=dict(short04='#1a1512', eyebrow002='#120d0b', rehmanpolanski_moustache_viking='#1a1210', namuhekam_male_polo_shirt='#8a94a8', cortu_cargo_pants='#2c3a5c', shoes03='#141318'), bone='#1c2744'),
 corre4=dict(body=B(1, 24, .6, .45, .5), alt=1.77, cab=1.09, mao=1.1, pele='#94603f', olho='brown', face=dict(noseWidth=.4, headLength=.3), x={},
   itens=['eyebrow003', 'elvs_crude_t-shirt_male', 'toigo_harem_pants', 'shoes05'], barba=.4, cor={'eyebrow003': '#120d0b', 'elvs_crude_t-shirt_male': '#e8b020', 'toigo_harem_pants': '#24242e', 'shoes05': '#f0f0f0'}, bone='#23232e', corrente='#dfe6ee'),
 corre5=dict(body=B(1, 28, .8, .6, .05), alt=1.83, cab=1.08, mao=1.1, pele='#d8a580', olho='brown', face=dict(noseSize=.6, chinWidth=.6, headWidth=.3), x={'torso/torso-scale-horiz-incr': .4},
   itens=['short03', 'eyebrow005', 'male_casualsuit01', 'shoes06'], barba=.6, cor=dict(short03='#c8a050', eyebrow005='#6a4a20', male_casualsuit01=None, shoes06=None), corrente='#dfe6ee'),
 povo1=dict(body=B(1, 25, .6, .4, .2), alt=1.78, cab=1.10, mao=1.05, pele='#cf9670', olho='brown', face=dict(noseSize=.3, earSize=.4), x={},
   itens=['cortu_short_messy_hair', 'eyebrow003', 'visor_band', 'cortu_cargo_pants', 'shoes05'], cor=dict(cortu_short_messy_hair='#3fbf5a', eyebrow003='#1a1210', visor_band='#ff3f9a', cortu_cargo_pants='#4a3a6a', shoes05='#e8e8e8'), corrente='#6fe0ff'),
 povo2=dict(body=B(0, 26, .5, .5, .4), alt=1.67, cab=1.12, mao=1., pele='#b0744e', olho='brown', face=dict(chinWidth=-.5, chinProminent=-.3, eyeSize=.6, lips=.5), x={},
   itens=['bob01', 'eyebrow010', 'toigo_camisole_top', 'toigo_tiered_mini_skirt', 'toigo_ankle_boots_female'], cor=dict(bob01='#3f5ae0', eyebrow010='#1a100c', toigo_camisole_top='#e8408a', toigo_tiered_mini_skirt='#2a2440', toigo_ankle_boots_female=None), make=('#e0409a', .8, '#8a1e6c', .9)),
)
SEMPRE = ['low-poly', 'teeth_front', 'tongue01']

def constroi(nome):
    R = E[nome]; bi, bd = abre('base'); mi, md = abre('macros'); M = mi['macro']; fi, fd = abre('faces'); oi, od = abre('modifiers')
    rig = json.load(open(A + 'rig.json')); b = gzip.open(A + 'skin.bin.gz', 'rb').read(); L = rig['layout']
    rd = {}
    for k in ('joints', 'weights'):
        o, n, t = L[k][:3]; raw = np.frombuffer(b, np.uint8, n * np.dtype(T[t]).itemsize, o)
        if len(L[k]) > 3 and L[k][3] == 'planes': r = np.empty(n * 2, np.uint8); r[0::2] = raw[:n]; r[1::2] = raw[n:]; raw = r
        rd[k] = np.frombuffer(raw.tobytes(), T[t]).reshape(-1, 4)
    J, W = rd['joints'], rd['weights']; N = bi['vertexCount']; P = bd['positions'].reshape(-1, 3).astype(np.float64).copy(); q = mi['quant']; by = R['body']; by['age'] = R.get('idade', by['age'])
    c = {k: comp(M, k, by[k]) for k in ('gender', 'age', 'muscle', 'weight')}; pilha = []
    for r, rw in by['race'].items():
        for a, aw in c['age']:
            for g, gw in c['gender']: pilha.append((f'{r}-{g}-{a}', rw * gw * aw))
    for g, gw in c['gender']:
        for a, aw in c['age']:
            for m, mw in c['muscle']:
                for w, ww in c['weight']: pilha.append((f'universal-{g}-{a}-{m}-{w}', gw * aw * mw * ww))
    mais = None
    for n, w in pilha:
        if w < .01 or n not in mi['targets']: continue
        if n + ':g' in md: i, d = alvo(md, n)
        else:
            if mais is None: mais = le_mais(mi)
            if n + ':g' not in mais: continue
            i, d = alvo(mais, n)
        P[i] += d * w * q
    for m in oi['modifiers']:
        v = R['face'].get(m['id'], 0)
        for t in (m.get('decr') if v < 0 else m.get('incr')) or []:
            if v: i, d = alvo(od, t); P[i] += d * abs(v) * q
    for t, v in R['x'].items():
        a = np.loadtxt(TG + t + '.target', comments='#'); P[a[:, 0].astype(int)] += a[:, 1:] * v
    # esqueleto e pose em T
    ponto = lambda e: P[rig['cubes'][e['cube']] if 'cube' in e else e['mean']].mean(0)
    H = np.array([ponto(x['head']) for x in rig['bones']]); Ta = np.array([ponto(x['tail']) for x in rig['bones']]); ix = {x['name']: i for i, x in enumerate(rig['bones'])}; pai = [x['parent'] for x in rig['bones']]; Mx = [np.eye(4) for _ in pai]
    ap = lambda m, p: m[:3, :3] @ p + m[:3, 3]
    def gira(i, para):
        h = ap(Mx[i], H[i]); d = ap(Mx[i], Ta[i]) - h; d /= np.linalg.norm(d); v = np.cross(d, para); cs = d @ para; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); Rr = np.eye(3) + K + K @ K / (1 + cs); m4 = np.eye(4); m4[:3, :3] = Rr; m4[:3, 3] = h - Rr @ h
        mv = []
        for j, p in enumerate(pai): mv.append(j == i or (p >= 0 and mv[p]))
        for j, f in enumerate(mv):
            if f: Mx[j] = m4 @ Mx[j]
    for l, s in (('l', 1.), ('r', -1.)):
        for pt in ('upperarm', 'lowerarm', 'hand'): gira(ix[f'{pt}_{l}'], np.array([s, 0, 0.]))
        for pt in ('thigh', 'calf'): gira(ix[f'{pt}_{l}'], np.array([s * .02, -1, 0.]) / np.hypot(1, .02))
    MM = np.array(Mx)
    def posa(P_, J_, W_): p = np.c_[P_, np.ones(len(P_))]; return np.einsum('vk,vkab,vb->va', W_, MM[J_][:, :, :3], p)
    base = posa(P, J, W); H2 = np.array([ap(Mx[i], H[i]) for i in range(len(pai))])
    so = np.unique(bd['source']); chao = base[so, 1].min(); 
    cabs = [ix['head'], ix['eye_l'], ix['eye_r']]; maos = {l: [i for i in range(len(pai)) if desc(pai, i, ix['hand_' + l])] for l in 'lr'}
    altura = base[so, 1].max() - chao; esc = R['alt'] / altura
    def molda(p, J_, W_):
        p = p.copy(); w = np.where(np.isin(J_, cabs), W_, 0).sum(1)[:, None]; p += w * (R['cab'] - 1) * (p - H2[ix['head']])
        for l in 'lr': w = np.where(np.isin(J_, maos[l]), W_, 0).sum(1)[:, None]; p += w * (R['mao'] - 1) * (p - H2[ix['hand_' + l]])
        p[:, 1] -= chao; return p * esc
    oss = H2.copy()
    for i in range(len(pai)):
        if i in cabs[1:]: oss[i] = H2[ix['head']] + (H2[i] - H2[ix['head']]) * R['cab']
        for l in 'lr':
            if i in maos[l]: oss[i] = H2[ix['hand_' + l]] + (H2[i] - H2[ix['hand_' + l]]) * R['mao']
    oss[:, 1] -= chao; oss *= esc; topo = Ta[ix['head']]
    F = {}
    for n in fi['targets']: i, d = alvo(fd, n); f = np.zeros((N, 3)); f[i] = d * fi['quant'] * esc * R['cab']; F[n] = f
    nb = len(pai); ossos = [dict(n=x['name'], p=x['parent'], h=[round(float(v), 5) for v in oss[i]]) for i, x in enumerate(rig['bones'])]
    pel = base[:, 1] - H2[ix['pelvis']][1]; ux = np.abs(base[:, 0]); coberto = (pel < .9) & (pel > -.75) & (ux < 2.6)  # quadril: sempre sob a roupa, sai do modelo
    malhas = []; esconde = np.zeros(N, bool); itens = SEMPRE + R['itens']
    for it in itens:
        ii, d = abre('items/' + it); re = d['refs'].reshape(-1, 3).astype(int); rw = d['weights'].reshape(-1, 3); of = d['offsets'].reshape(-1, 3); sc = [abs(P[ii['scale'][a][0], k] - P[ii['scale'][a][1], k]) / ii['scale'][a][2] if a in ii['scale'] else 1 for k, a in enumerate('xyz')]
        p = (P[re] * rw[:, :, None]).sum(1) + of * sc; j, w = pele4(J, W, re, rw); esconde[d['delete'].astype(int)] = True; k = ii['kind']; I = d['indices'].astype(np.int64); src = d['source'].astype(np.int64)
        n0 = normais(p, np.arange(len(p)) if src.max() + 1 > len(p) else src, I) if len(src) == len(p) else None
        if n0 is None:
            I0 = src[I]; n0 = normais(p, np.arange(len(p)), I0)
        p = p + n0 * (dict(top=.055, outfit=.04, bottom=.025, shoes=.03).get(k, 0) + (.13 * np.clip((H[ix['spine_02']][1] - p[:, 1]) / 1.6, 0, 1)[:, None] if k == 'top' else 0));  # barra da camisa solta, longe da calça
        p = molda(posa(p, j, w), j, w)
        mf = {n: (f[re] * rw[:, :, None]).sum(1) for n, f in F.items()} if k in ('eyebrows', 'beard', 'moustache') or it in SEMPRE else {}
        malhas.append(dict(n=it, k='olho' if it == 'low-poly' else k, P=p[src] if len(src) != len(p) else p, src=src, uv=d['uv'].reshape(-1, 2), I=I, J=j[src] if len(src) != len(j) else j, W=w[src] if len(src) != len(w) else w, F={n: (f[src] if len(src) != len(f) else f) for n, f in mf.items()}, tex=ii.get('texture'), cut=bool(ii.get('cutout'))))
    src = bd['source'].astype(int); I = bd['indices'].astype(int).reshape(-1, 3); I = I[~(esconde | coberto)[src[I]].any(1)].reshape(-1); bp = molda(base, J, W)
    malhas.insert(0, dict(n='corpo', k='pele', P=bp[src], src=src, uv=bd['uv'].reshape(-1, 2), I=I, J=J[src], W=W[src], F={n: f[src] for n, f in F.items()}, tex='pele', cut=False))
    # boné, lenço e corrente moldados sobre o próprio corpo
    it = bd['indices'].astype(int).reshape(-1, 3); nb_ = normais(bp, np.arange(N), src[it].reshape(-1)); hc = oss[ix['head']]; cab = np.where(np.isin(J, cabs), W, 0).sum(1) > .9; ol = oss[ix['eye_l']]; hy = bp[so][cab[so]][:, 1].max()
    for tipo in ('bone', 'bandana'):
        if not R.get(tipo): continue
        lin = lambda p: p[:, 1] - (ol[1] + (.046 if tipo == 'bone' else .030) * R['cab'] + (p[:, 2] - ol[2]) * (.30 if tipo == 'bone' else .30))
        ca = bp[so][cab[so]]; ce = np.array([0, ol[1] + .03, ca[lin(ca) > 0][:, 2].mean()]); top = ca[lin(ca) > 0]; sx = np.abs(top[:, 0]).max(); sz = (top[:, 2].max() - top[:, 2].min()) / 2; cz = (top[:, 2].max() + top[:, 2].min()) / 2; sy = hy - ce[1]
        na, nv = 40, 12; V = []; UV = []; f = .013 if tipo == 'bone' else .007
        for v in range(nv + 1):
            a = v / nv * np.pi / 2
            for u in range(na + 1):
                t = u / na * 2 * np.pi; r = np.cos(a) ** (.72 if tipo == 'bone' else .85); z = np.cos(t) * (sz + f) * r + cz; V.append([np.sin(t) * (sx + f) * r, ce[1] + (z - ol[2]) * (.30 if tipo == 'bone' else .30) * (1 - np.sin(a)) + np.sin(a) * (sy + f + (.014 if tipo == 'bone' else 0)), z]); UV.append([u / na, v / nv])
        I_ = []; 
        for v in range(nv):
            for u in range(na): a = v * (na + 1) + u; I_ += [a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1]
        if tipo == 'bone':  # aba, meio de lado
            o = len(V); m = 16
            for camada in (0, 1):
                for g in range(5):
                    for u in range(m + 1):
                        t = .42 + (u / m - .5) * 1.9; e = g / 4 * .085; z = np.cos(t) * (sz + f + e * (.3 + .7 * np.cos((u / m - .5) * np.pi))) + cz; x = np.sin(t) * (sx + f + e * .25); V.append([x, ce[1] + .004 + (np.cos(t) * (sz + f) + cz - ol[2]) * .30 - e * .02 - (x / sx) ** 2 * e * .22 - camada * .005, z]); UV.append([0, 0])
            for camada in (0, 1):
                for g in range(4):
                    for u in range(m): a = o + camada * 5 * (m + 1) + g * (m + 1) + u; q4 = [a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2]; I_ += q4 if camada == 0 else q4[::-1]
        else:  # nó e duas pontas do lenço
            o = len(V); zb = cz - sz - f; yb = ce[1] + (zb - ol[2]) * .30
            for lado in (-1, 1):
                b0 = len(V)
                for g in range(5):
                    for u in (-1, 1): V.append([lado * (.004 + g * .012) + u * (.008 + g * .003), yb + .006 - g * .022, zb - .010 - np.sin(g / 4 * 2.4) * .016]); UV.append([0, 0])
                for g in range(4): a = b0 + g * 2; I_ += [a, a + 1, a + 2, a + 1, a + 3, a + 2]
        cb = malhas[0]; mk = (lin(cb['P']) > .004) & (np.where(np.isin(cb['J'], cabs), cb['W'], 0).sum(1) > .9); cb['P'] = np.where(mk[:, None], ce + (cb['P'] - ce) * .93, cb['P'])  # o crânio nunca fura o pano
        n = len(V); malhas.append(dict(n=tipo, k='chapeu', P=np.array(V), src=np.arange(n), uv=np.array(UV), I=np.array(I_), J=np.tile([ix['head'], 0, 0, 0], (n, 1)), W=np.tile([1., 0, 0, 0], (n, 1)), F={}, tex=None, cut=False, cor=R[tipo]))
    if R.get('corrente'):
        roupa = np.vstack([m['P'] for m in malhas if m['k'] in ('top', 'outfit', 'pele')]); jr = np.vstack([m['J'] for m in malhas if m['k'] in ('top', 'outfit', 'pele')]); wr = np.vstack([m['W'] for m in malhas if m['k'] in ('top', 'outfit', 'pele')]); nk = oss[ix['neck_01']]; ps = []; K = 72
        tr = ~np.isin(jr[:, 0], [i for l in 'lr' for i in range(len(pai)) if desc(pai, i, ix['upperarm_' + l])]); roupa, jr, wr = roupa[tr], jr[tr], wr[tr]
        for u in range(K):
            t = u / K * 2 * np.pi; fr = (1 + np.cos(t)) / 2; y = nk[1] + .025 - fr ** 1.5 * .19 * R['alt'] / 1.8; dr = np.array([np.sin(t), np.cos(t)]); lx = .085 * np.sin(t) * (1 + .25 * np.sin(t) ** 2)
            c_ = roupa[(np.abs(roupa[:, 1] - y) < .02) & (np.abs(roupa[:, 0] - lx) < .02) & ((roupa[:, 2] - nk[2]) * (1 if fr > .5 else -1) > -.03)]; z = (c_[:, 2].max() if fr > .5 else c_[:, 2].min()) if len(c_) else nk[2]; ps.append([lx, y, z + (.008 if fr > .5 else -.008)])
        ps = np.array(ps)
        for _ in range(6): ps[:, 2] = (np.roll(ps[:, 2], 1) + ps[:, 2] * 2 + np.roll(ps[:, 2], -1)) / 4
        V = []; I_ = []; JJ = []; WW = []; tg = np.roll(ps, -1, 0) - np.roll(ps, 1, 0); tg /= np.linalg.norm(tg, axis=1, keepdims=True); m = 6; from scipy.spatial import cKDTree; kd = cKDTree(roupa)
        for u in range(K):
            r = .0062 * (1.25 if u % 2 else .8); a = np.cross(tg[u], [0, 0, 1.]); a /= np.linalg.norm(a) + 1e-9; b_ = np.cross(tg[u], a); _, i = kd.query(ps[u])
            for v in range(m): s = v / m * 2 * np.pi; V.append(ps[u] + r * (a * np.cos(s) + b_ * np.sin(s))); JJ.append(jr[i]); WW.append(wr[i])
        for u in range(K):
            for v in range(m): a, b2, c2, d2 = u * m + v, u * m + (v + 1) % m, ((u + 1) % K) * m + v, ((u + 1) % K) * m + (v + 1) % m; I_ += [a, b2, c2, b2, d2, c2]
        n = len(V); malhas.append(dict(n='corrente', k='metal', P=np.array(V), src=np.arange(n), uv=np.zeros((n, 2)), I=np.array(I_), J=np.array(JJ), W=np.array(WW), F={}, tex=None, cut=False, cor=R['corrente']))
    # ossos extras: barriga e cabelo comprido balançam
    peso = by['weight']
    if peso > .8:
        pv = oss[ix['spine_01']]; fr = max(m['P'][np.abs(m['P'][:, 1] - pv[1]) < .06][:, 2].max() for m in malhas if m['k'] in ('pele', 'top', 'outfit') and (np.abs(m['P'][:, 1] - pv[1]) < .06).any()); ossos.append(dict(n='barriga', p=ix['spine_01'], h=[0, round(float(pv[1]) + .02, 4), round(float(pv[2]) + .02, 4)])); bi_ = len(ossos) - 1; ce = np.array([0, pv[1] + .01, fr])
        for m in malhas:
            if m['k'] in ('pele', 'top', 'outfit', 'bottom'): g = .75 * np.exp(-(((m['P'] - ce) / [.17, .15, .14]) ** 2).sum(1)); poe(m, bi_, np.where(m['P'][:, 2] > pv[2], g, 0))
    for m in malhas:
        if m['k'] == 'hair' and m['P'][:, 1].min() < oss[ix['neck_01']][1] + .02:
            y0 = oss[ix['head']][1] + .03; y1 = m['P'][:, 1].min(); a = len(ossos); ossos.append(dict(n='cabelo1', p=ix['head'], h=[0, float(y0), float(oss[ix['head']][2]) - .04])); ossos.append(dict(n='cabelo2', p=a, h=[0, float((y0 + y1) / 2), float(oss[ix['head']][2]) - .06]))
            t = np.clip((y0 - m['P'][:, 1]) / (y0 - y1), 0, 1); m['J'] = np.zeros((len(t), 4), int) + [ix['head'], a, a + 1, 0]; w2 = np.clip(t * 2 - 1, 0, 1); w1 = np.clip(t * 2, 0, 1) - w2; m['W'] = np.c_[1 - w1 - w2, w1, w2, 0 * t]
    # texturas
    os.makedirs(OUT + 'tex', exist_ok=True)
    g = 'male' if by['gender'] >= .5 else 'female'; ida = 'young' if by['age'] < .6 else 'middleage'; sk = sum(cv2.imread(f'{A}textures/skin_{ida}_{r}_{g}.jpg').astype(np.float32) * w for r, w in by['race'].items()); sk = cv2.resize(sk.clip(0, 255).astype(np.uint8), (2048, 2048), interpolation=cv2.INTER_AREA); sk = pinta(sk, 1.1).astype(np.float32)
    med = np.median(sk[1100:1900, 200:900].reshape(-1, 3), 0); med = np.median(sk[(sk.sum(2) > 60)], 0) if med.sum() < 60 else med; sk = np.clip(hexa(R['pele']) * (sk / med) ** .85, 0, 255); sk = sk * .8 + cv2.GaussianBlur(sk, (0, 0), 6) * .2
    masc = lambda n: (lambda x: (x[..., 3] if x.ndim == 3 and x.shape[2] == 4 else x if x.ndim == 2 else x[..., 0]))(cv2.resize(cv2.imread(f'{A}masks/mask_{n}.png', -1), (2048, 2048))).astype(np.float32)[..., None] / 255
    if R.get('barba'): m = np.clip(masc('beard') * 1.5 - .1, 0, 1) * R['barba']; sk = sk * (1 - m) + (hexa('#1a1210') * .75 + sk * .12) * m
    if R.get('make'): a, av, b2, bv = R['make']; m = masc('eyeshadow') * av; sk = sk * (1 - m) + hexa(a) * m; m = np.clip(masc('lips') * 1.2, 0, 1) * bv; sk = sk * (1 - m) + hexa(b2) * (.55 + .45 * sk.mean(2, keepdims=True) / 140).clip(.5, 1.25) * m; m = masc('nails'); sk = sk * (1 - m) + hexa(b2) * m
    olho = next(m for m in malhas if m['k'] == 'olho'); pm = malhas[0]; tri = pm['I'].reshape(-1, 3); fem = g == 'female'; tinta = np.zeros((2048, 2048), np.uint8)
    for l in 'lr':
        c = oss[ix['eye_' + l]]; lado = np.sign(c[0]); r = np.percentile(np.linalg.norm(olho['P'][np.sign(olho['P'][:, 0]) == lado] - c, axis=1), 95); d = np.linalg.norm(pm['P'] - c, axis=1) / r; f = tri[(d[tri].min(1) < 1.10) & (d[tri].max(1) < (1.62 if fem else 1.45)) & (pm['P'][tri][:, :, 1].mean(1) > c[1] - (.15 if fem else -.05) * r) & (pm['P'][tri][:, :, 2].mean(1) > c[2])]
        for t in f: cv2.fillPoly(tinta, [np.round(np.c_[pm['uv'][t][:, 0], 1 - pm['uv'][t][:, 1]] * 2048).astype(np.int32)], 255)
        R.setdefault('raio', {})[l] = float(r)
    m = cv2.GaussianBlur(tinta, (0, 0), 1.2).astype(np.float32)[..., None] / 255 * (.95 if fem else .8); sk = sk * (1 - m) + hexa('#140a10') * m
    cv2.imwrite(f'{OUT}tex/{nome}_pele.jpg', sk.clip(0, 255).astype(np.uint8), [1, 92])
    for m in malhas:
        if m['tex'] in (None, 'pele'): continue
        f = f"eye_{R['olho']}.jpg" if m['k'] == 'olho' else m['tex']; im = cv2.imread(A + 'textures/' + f, -1)
        if im.ndim == 2: im = cv2.cvtColor(im, cv2.COLOR_GRAY2BGR)
        if max(im.shape) > 1024: im = cv2.resize(im, None, fx=1024 / max(im.shape[:2]), fy=1024 / max(im.shape[:2]), interpolation=cv2.INTER_AREA)
        if m['k'] != 'olho': im = pinta(im)
        co = R['cor'].get(m['n'])
        if co: im = tinge(im, co, .55 if m['k'] in ('hair', 'eyebrows', 'beard') else .8)
        e = 'png' if im.shape[2] == 4 else 'jpg'; m['arq'] = f"{nome}_{m['n']}.{e}"; cv2.imwrite(OUT + 'tex/' + m['arq'], im)
    # grava
    buf = bytearray(); sai = []
    def g_(a, t): 
        a = np.ascontiguousarray(a, t); 
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(a.tobytes()); return [o, a.size]
    for m in malhas:
        P_ = m['P'].astype(np.float32); us = np.unique(m['I']); mp = np.full(len(P_), -1); mp[us] = np.arange(len(us)); I2 = mp[m['I']]; nn = normais(P_, m['src'], m['I'])
        if m['k'] in ('hair',):  # normais do cabelo abertas a partir do crânio: sombra limpa em massas, sem riscos
            c0 = oss[ix['head']] + [0, .09, 0]; r = P_ - c0; r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9; nn = nn * .25 + r * .75; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        esp = np.ones(len(P_), np.float32)
        if m['k'] == 'pele':
            for l in 'lr': dd = np.linalg.norm((P_ - oss[ix['eye_' + l]]) / [1, .8, 1], axis=1); esp *= np.clip((dd - .021 * R['cab']) / .012, 0, 1)
            boca = oss[ix['head']] * 0 + [0, ol[1] - .068 * R['cab'], ol[2]]; dd = np.linalg.norm((P_ - boca) / [1.2, .7, 1.4], axis=1); esp *= np.clip((dd - .024) / .012, .0, 1)
        o = dict(E=g_(esp[us], np.float32), n=m['n'], k=m['k'], cut=m['cut'], tex=(f'{nome}_pele.jpg' if m['tex'] == 'pele' else m.get('arq')), cor=m.get('cor'), P=g_(P_[us], np.float32), N=g_(nn[us], np.float32), U=g_(m['uv'][us], np.float32), I=g_(I2, np.uint32), J=g_(m['J'][us], np.uint16), W=g_(m['W'][us], np.float32), F={})
        for n, f in m['F'].items():
            f = f[us]; 
            if np.abs(f).max() > 2e-4: v = np.where(np.abs(f).max(1) > 5e-5)[0]; o['F'][n] = [g_(v, np.uint32), g_(f[v], np.float32)]
        sai.append(o)
    open(OUT + nome + '.bin', 'wb').write(buf); json.dump(dict(olho=dict(r=R['raio']['l'], cor=R['olho']), ossos=ossos, malhas=sai, expr=fi['expressions'], alt=R['alt']), open(OUT + nome + '.json', 'w'), separators=(',', ':')); return nome, len(buf), sum(len(m['I']) // 3 for m in malhas)
def desc(pai, i, a):
    while i >= 0:
        if i == a: return True
        i = pai[i]
    return False
def poe(m, b, g):
    J, W = m['J'].astype(int).copy(), m['W'].copy(); k = W.argmin(1); r = np.arange(len(k)); s = 1 - W[r, k]; W[r, k] = 0; W /= np.maximum(s, 1e-6)[:, None]; W *= (1 - g)[:, None]; J[r, k] = b; W[r, k] = g; m['J'], m['W'] = J, W
def le_mais(mi):
    b = gzip.open(A + 'macros-more.bin.gz', 'rb').read(); d = {}
    for k, v in mi['more']['layout'].items():
        o, n, t = v[:3]; f = v[3] if len(v) > 3 else None; raw = np.frombuffer(b, np.uint8, n * 2, o)
        if f in ('planes', 'xyz'):
            r = np.empty(n * 2, np.uint8); r[0::2] = raw[:n]; r[1::2] = raw[n:]; a = r.view(T[t]); a = a.reshape(3, -1).T.reshape(-1) if f == 'xyz' else a
        else: a = np.frombuffer(raw.tobytes(), T[t])
        d[k] = a.copy()
    return d
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); cv2.setNumThreads(1)
    with ProcessPoolExecutor(4) as x:
        for r in x.map(constroi, sys.argv[4:] or list(E)): print(*r)
