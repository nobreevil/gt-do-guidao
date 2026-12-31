"""Elenco de "Agora Vai Ficar Tudo Bem": corpos e rostos novos a partir da base oficial do MakeHuman (CC0),
com roupas e cabelos já ajustados em v3/elenco levados ao corpo novo pelo deslocamento da pele.
uso: python3 -I v3/bem/gente.py <pasta data do MakeHuman> [nomes...]  → v3/elenco/<nome>.json/.bin e texturas"""
import sys, json, os, re, functools
import numpy as np, cv2
from scipy.spatial import cKDTree
D = os.path.abspath(sys.argv[1]) + '/'; AQ = os.path.dirname(os.path.abspath(__file__)); EL = os.path.join(os.path.dirname(AQ), 'elenco') + '/'
sys.path.insert(0, AQ); from papeis import N, VELHOS
hexa = lambda h: np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)
# ---- base
def le_base():
    V, T, F, g = [], [], [], ''
    for l in open(D + '3dobjs/base.obj'):
        a = l.split()
        if not a: continue
        if a[0] == 'v': V.append([float(x) for x in a[1:4]])
        elif a[0] == 'vt': T.append([float(x) for x in a[1:3]])
        elif a[0] == 'g': g = a[1]
        elif a[0] == 'f' and g == 'body': F.append([[int(q) - 1 for q in x.split('/')[:2]] for x in a[1:]])
    return np.array(V), np.array(T), np.array(F)
BV, BT, BF = le_base(); NB = BF[:, :, 0].max() + 1
@functools.lru_cache(None)
def alvo(n):
    a = np.array([l.split() for l in open(D + 'targets/' + n + '.target') if l.strip() and l[0] != '#'], float).reshape(-1, 4); return a[:, 0].astype(int), a[:, 1:]
def comp(k, v):
    pts = dict(gender=[('female', 0), ('male', 1)], age=[('baby', 0), ('child', .1875), ('young', .5), ('old', 1)], muscle=[('minmuscle', 0), ('averagemuscle', .5), ('maxmuscle', 1)], weight=[('minweight', 0), ('averageweight', .5), ('maxweight', 1)])[k]
    for (a, x), (b, y) in zip(pts, pts[1:]):
        if x <= v <= y: q = (v - x) / (y - x); return [(n, w) for n, w in ((a, 1 - q), (b, q)) if w > 1e-4]
FACE = dict(noseSize=['nose/nose-volume-%s'], noseWidth=['nose/nose-scale-horiz-%s'], noseHump=['nose/nose-hump-%s'], noseLength=['nose/nose-scale-vert-%s'], eyeSize=['eyes/l-eye-scale-%s', 'eyes/r-eye-scale-%s'], chinWidth=['chin/chin-width-%s'], chinProminent=['chin/chin-prominent-%s'], headWidth=['head/head-scale-horiz-%s'], headLength=['head/head-scale-vert-%s'], lips=['mouth/mouth-lowerlip-volume-%s', 'mouth/mouth-upperlip-volume-%s'], cheekbones=['cheek/l-cheek-bones-%s', 'cheek/r-cheek-bones-%s'], earSize=[], earWing=[], noseTip=[])
def corpo(R):
    P = BV.copy(); by = dict(R['body']); by['age'] = R.get('idade', by['age']); c = {k: comp(k, by[k]) for k in ('gender', 'age', 'muscle', 'weight')}; L = []
    for r, rw in by['race'].items():
        for a, aw in c['age']:
            for g, gw in c['gender']: L.append((f'macrodetails/{r}-{g}-{a}', rw * gw * aw))
    for g, gw in c['gender']:
        for a, aw in c['age']:
            for m, mw in c['muscle']:
                for w, ww in c['weight']: L.append((f'macrodetails/universal-{g}-{a}-{m}-{w}', gw * aw * mw * ww))
    for k, v in R['face'].items(): L += [(t % ('incr' if v > 0 else 'decr'), abs(v)) for t in FACE[k]]
    for n, w in list(L) + list(R['x'].items()):
        if abs(w) > .004: i, d = alvo(n); P[i] += d * w
    return P
# ---- doadores
class Doador:
    def __init__(s, n):
        s.j = json.load(open(EL + n + '.json')); b = open(EL + n + '.bin', 'rb').read(); s.b = b; s.n = n; s.m = {m['n']: m for m in s.j['malhas']}; s.H = np.array([o['h'] for o in s.j['ossos']]); s.nomes = [o['n'] for o in s.j['ossos']]; s.pai = [o['p'] for o in s.j['ossos']]
    def f(s, a, t=np.float32): return np.frombuffer(s.b, t, a[1], a[0])
    def malha(s, n):
        m = s.m[n]; return dict(n=n, k=m['k'], cut=m['cut'], tex=m['tex'], cor=m.get('cor'), P=s.f(m['P']).reshape(-1, 3).astype(float), N=s.f(m['N']).reshape(-1, 3), U=s.f(m['U']).reshape(-1, 2), I=s.f(m['I'], np.uint32).astype(int), J=s.f(m['J'], np.uint16).reshape(-1, 4).astype(int), W=s.f(m['W']).reshape(-1, 4), E=s.f(m['E']), F={k: (s.f(a, np.uint32).astype(int), s.f(v).reshape(-1, 3)) for k, (a, v) in m['F'].items()})
DO = {n: Doador(n) for n in VELHOS}; uv_t = cKDTree(BT); vt2v = np.zeros(len(BT), int); vt2v[BF[:, :, 1].ravel()] = BF[:, :, 0].ravel(); usa = np.zeros(len(BT), bool); usa[BF[:, :, 1].ravel()] = True; ids = np.where(usa)[0]; uvk = cKDTree(BT[ids])
def liga(m):
    a = uvk.query(m['U'])[0]; U = m['U'].copy()
    if np.median(a) > 1e-3: U[:, 1] = 1 - U[:, 1]
    d, i = uvk.query(U); assert np.percentile(d, 99) < 1e-3, d.max(); return vt2v[ids[i]]
PELE = {n: d.malha('corpo') for n, d in DO.items()}; MAPA = {n: liga(m) for n, m in PELE.items()}
GN = DO['chefe'].nomes[:55]; GP = DO['chefe'].pai[:55]; ix = {n: i for i, n in enumerate(GN)}
# pesos de cada vértice da base: união do que cada personagem deixa à mostra
JB = np.zeros((NB, 4), int); WB = np.zeros((NB, 4)); tem = np.zeros(NB, bool)
for n in sorted(DO, key=lambda n: len(DO[n].nomes)):
    m, v = PELE[n], MAPA[n]; ok = (m['J'].max(1) < 55) & ~tem[v]; JB[v[ok]] = m['J'][ok]; WB[v[ok]] = m['W'][ok]; tem[v[ok]] = True
f = np.where(~tem)[0]; vis = np.where(tem)[0]; _, k = cKDTree(BV[vis]).query(BV[f], 3); 
for a, q in zip(f, vis[k]):
    s = np.zeros(55); [np.add.at(s, JB[x], WB[x] / 3) for x in q]; i = np.argsort(-s)[:4]; JB[a], WB[a] = i, s[i] / s[i].sum()
# ---- juntas: esqueleto padrão → esqueleto de jogo
SK = json.load(open(D + 'rigs/default.mhskel')); JT = {k: v for k, v in SK['joints'].items()}; BO = SK['bones']
def junta(P, osso, fim='head'): return P[JT[BO[osso][fim]]].mean(0)
CAND = [(o, 'head') for o in BO] + [(o, 'tail') for o in BO]
def acha():  # para cada osso do jogo, a junta oficial que fica no mesmo lugar em relação ao tronco (os membros são ligados pelo nome)
    m = {}
    for l, L in (('l', 'L'), ('r', 'R')):
        m.update({f'thigh_{l}': f'upperleg01.{L}', f'calf_{l}': f'lowerleg01.{L}', f'foot_{l}': f'foot.{L}', f'ball_{l}': f'toe1-1.{L}', f'clavicle_{l}': f'clavicle.{L}', f'upperarm_{l}': f'upperarm01.{L}', f'lowerarm_{l}': f'lowerarm01.{L}', f'hand_{l}': f'wrist.{L}', f'eye_{l}': f'eye.{L}'})
        for i, d in enumerate(('thumb', 'index', 'middle', 'ring', 'pinky')):
            for q in (1, 2, 3): m[f'{d}_0{q}_{l}'] = f'finger{i + 1}-{q}.{L}'
    return m
LIG = acha()
def poe_T(P):
    H = np.zeros((55, 3)); 
    for n, o in LIG.items(): H[ix[n]] = junta(P, o)
    H[ix['Root']] = 0; Mx = [np.eye(4) for _ in GN]; ap = lambda m, p: m[:3, :3] @ p + m[:3, 3]
    ponta = {}
    for l in 'lr': ponta.update({f'upperarm_{l}': f'lowerarm_{l}', f'lowerarm_{l}': f'hand_{l}', f'hand_{l}': f'middle_01_{l}', f'thigh_{l}': f'calf_{l}', f'calf_{l}': f'foot_{l}'})
    def desce(j, i):
        while j >= 0:
            if j == i: return True
            j = GP[j]
        return False
    def gira(n, para):
        i = ix[n]; h = ap(Mx[i], H[i]); d = ap(Mx[i], H[ix[ponta[n]]]) - h; d /= np.linalg.norm(d); v = np.cross(d, para); K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); R = np.eye(3) + K + K @ K / (1 + d @ para); m = np.eye(4); m[:3, :3] = R; m[:3, 3] = h - R @ h
        for j in range(55):
            if desce(j, i): Mx[j] = m @ Mx[j]
    for l, s in (('l', 1.), ('r', -1.)):
        for p in ('upperarm', 'lowerarm', 'hand'): gira(f'{p}_{l}', np.array([s, 0, 0.]))
        for p in ('thigh', 'calf'): gira(f'{p}_{l}', np.array([s * .02, -1, 0]) / np.hypot(1, .02))
    M = np.array(Mx); p = np.c_[P[:NB], np.ones(NB)]; return np.einsum('vk,vkab,vb->va', WB, M[JB][:, :, :3], p), np.array([ap(Mx[i], H[i]) for i in range(55)])
MAOS = {l: [i for i, n in enumerate(GN) if re.match(r'(hand|index|middle|ring|pinky|thumb).*_' + l + '$', n)] for l in 'lr'}; CAB = [ix['head'], ix['eye_l'], ix['eye_r']]
def molda(T, H, R, HT):
    w = np.where(np.isin(JB, CAB), WB, 0).sum(1)[:, None]; P = T + w * (R['cab'] - 1) * (T - HT['head'])
    for l in 'lr': w = np.where(np.isin(JB, MAOS[l]), WB, 0).sum(1)[:, None]; P = P + w * (R['mao'] - 1) * (P - H[ix['hand_' + l]])
    e = R['alt'] / (T[:, 1].max() - T[:, 1].min()); y = T[:, 1].min(); g = lambda q: (q - [0, y, 0]) * e; return g(P), g, e
# T do doador: conta própria corrigida pelo que está gravado
@functools.lru_cache(None)
def corpo_do(n):
    R = VELHOS[n]; P = corpo(R); T, H = poe_T(P); m, v = PELE[n], MAPA[n]
    # altura da cabeça da base (junta "head") estimada pelo doador: iterar a escala
    e = R['alt'] / (T[:, 1].max() - T[:, 1].min()); hd = DO[n].H[ix['head']] / e + [0, T[:, 1].min(), 0]; Q, g, e = molda(T, H, R, dict(head=hd)); v0, un = np.unique(v, return_index=True); er = m['P'][un] - Q[v0]; med = np.linalg.norm(er, axis=1)
    kd = cKDTree(BV[v0]); d, k = kd.query(BV[:NB], 12); w = 1 / (d + .02) ** 2; w /= w.sum(1, keepdims=True); Q = Q + (er[k] * w[:, :, None]).sum(1); Q[v0] = m['P'][un]; print(' ', n, 'erro médio', round(med.mean() * 1000, 1), 'mm, máx', round(med.max() * 1000, 1)); return Q, hd * e / e
def normais(P, src, I):
    n = np.zeros((src.max() + 1, 3)); t = I.reshape(-1, 3); fc = np.cross(P[t[:, 1]] - P[t[:, 0]], P[t[:, 2]] - P[t[:, 0]]); [np.add.at(n, src[t[:, k]], fc) for k in range(3)]; n = n[src]; return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
def solda(P): _, i = np.unique(np.round(P * 2e4).astype(int), axis=0, return_inverse=True); return i.ravel()
@functools.lru_cache(None)
def escondidos(n):  # vértices que cada roupa do doador esconde
    v = set(MAPA[n]); f = np.array([i for i in range(NB) if i not in v]); its = [m for m in DO[n].j['malhas'] if m['k'] in ('top', 'bottom', 'outfit', 'shoes')]; Q = corpo_do(n)[0]; d = np.array([cKDTree(DO[n].malha(m['n'])['P']).query(Q[f])[0] for m in its]); a = d.argmin(0); return {m['n']: f[a == k] for k, m in enumerate(its)}
def tinge(im, cor, c=.8):
    a = im[..., :3].astype(np.float32); l = a.mean(2, keepdims=True); m = l[im[..., 3] > 128].mean() if im.shape[2] == 4 else l.mean(); r = np.clip(hexa(cor) * (1 + (l / max(m, 1) - 1) * c), 0, 255).astype(np.uint8); return r if im.shape[2] == 3 else np.dstack([r, im[..., 3]])
def constroi(nome):
    R = N[nome]; P = corpo(R); T, H = poe_T(P); dz = DO[R['pele_de']]; 
    # junta da cabeça e do tronco: leva as do doador pelo deslocamento da pele em volta
    QA, _ = corpo_do(R['pele_de']); TA, HA = poe_T(corpo(VELHOS[R['pele_de']])); ea = VELHOS[R['pele_de']]['alt'] / (TA[:, 1].max() - TA[:, 1].min()); ossT = {}
    for n in ('pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'head'):
        h = dz.H[ix[n]] / ea + [0, TA[:, 1].min(), 0]; w = np.where(JB == ix[n], WB, 0).sum(1); w = w * np.exp(-((TA[:, 1] - h[1]) / .6) ** 2); ossT[n] = h + ((T - TA) * w[:, None]).sum(0) / w.sum(); ossT[n][0] = 0
    Q, g, e = molda(T, H, R, ossT); O = np.array([g(h) for h in H]); 
    for n, h in ossT.items(): O[ix[n]] = g(h)
    for l in 'lr': O[ix['eye_' + l]] = O[ix['head']] + (O[ix['eye_' + l]] - O[ix['head']]) * R['cab']; 
    for l in 'lr':
        for i in MAOS[l]: O[i] = O[ix['hand_' + l]] + (O[i] - O[ix['hand_' + l]]) * R['mao']
    O[0] = 0; sai = []; esc = np.zeros(NB, bool); ossos = [dict(n=n, p=GP[i], h=[round(float(x), 5) for x in O[i]]) for i, n in enumerate(GN)]
    itens = [(R['pele_de'], x, None) for x in ('low-poly', 'teeth_front', 'tongue01')] + R['itens']; ml = []
    for don, it, cor in itens:
        m = DO[don].malha(it); X = corpo_do(don)[0]; ch = m['k'] in ('low-poly', 'olho', 'teeth', 'tongue', 'hair', 'eyebrows', 'beard', 'moustache', 'glasses', 'chapeu', 'always'); reg = np.where(np.isin(JB, CAB), WB, 0).sum(1); s_ = np.where(reg > .5)[0] if ch else np.where(reg < .9)[0]
        d, k = cKDTree(X[s_]).query(m['P'], 24 if not ch else 30); w = 1 / (d + .012) ** 2; w /= w.sum(1, keepdims=True); m['P'] = m['P'] + ((Q - X)[s_][k] * w[:, :, None]).sum(1)
        if m['k'] in ('olho', 'teeth', 'tongue'):  # rígidos: só translação e escala da cabeça
            p0 = DO[don].malha(it)['P']; es = R['alt'] * R['cab'] / VELHOS[don]['alt'] / VELHOS[don]['cab']; no = m['P'].copy(); m['F'] = {k: (i, v * es) for k, (i, v) in m['F'].items()}
            for l in ((1, -1) if m['k'] == 'olho' else (0,)):
                q = np.ones(len(p0), bool) if not l else np.sign(p0[:, 0]) == l; c = p0[q].mean(0); mv = (no[q] - p0[q]).mean(0); m['P'][q] = (p0[q] - c) * es + c + mv
                if l: h = DO[don].H[ix['eye_l' if l > 0 else 'eye_r']]; O[ix['eye_l' if l > 0 else 'eye_r']] = (h - c) * es + c + mv; raio = DO[don].j['olho']['r'] * es
        m['novo'] = cor; m['J'] = np.where(m['J'] < 55, m['J'], ix['head'] if ch else ix['spine_01']); ml.append(m)
        if it in escondidos(don): esc[escondidos(don)[it]] = True
    for i, o in enumerate(ossos): o['h'] = [round(float(x), 5) for x in O[i]]
    # pele: da malha oficial, só o que a roupa deixa ver
    pel = Q[:, 1] - O[ix['pelvis']][1]; quad = (pel < .09) & (pel > -.075) & (np.abs(Q[:, 0]) < .26); esc &= ~((Q[:, 1] > O[ix['neck_01']][1] - .125) & (np.abs(Q[:, 0]) < .15)); some = esc | (quad if not R.get('sem_quadril') else False); I, U = [], {}; vs = []
    for fa in BF:
        if some[fa[:, 0]].any(): continue
        t = []
        for v, vt in fa: 
            if (v, vt) not in U: U[(v, vt)] = len(vs); vs.append((v, vt))
            t.append(U[(v, vt)])
        I += [t[0], t[1], t[2], t[0], t[2], t[3]]
    vs = np.array(vs); vi = vs[:, 0]; F = {}
    for n in PELE:  # expressões: união dos doadores (deslocamento é o mesmo na base)
        z = VELHOS[n]; ez = z['alt'] * z['cab']; 
        for k, (i, d) in PELE[n]['F'].items(): F.setdefault(k, np.zeros((NB, 3)))[MAPA[n][i]] = d / ez * R['alt'] * R['cab']
    pm = dict(n='corpo', k='pele', cut=False, P=Q[vi], U=BT[vs[:, 1]], I=np.array(I), J=JB[vi], W=WB[vi], F={k: f[vi] for k, f in F.items()}, src=vi)
    if PELE['chefe']['U'][:, 1].size and np.median(uvk.query(PELE['chefe']['U'])[0]) > 1e-3: pm['U'] = np.c_[pm['U'][:, 0], 1 - pm['U'][:, 1]]
    # textura da pele: a do doador, no tom novo, com maquiagem/pinturas
    im = cv2.imread(EL + f"tex/{R['pele_de']}_pele.jpg").astype(np.float32); vm = hexa(VELHOS[R['pele_de']]['pele']); nv = hexa(R['pele']); esq = np.clip((im.mean(2, keepdims=True) - 25) / 45, 0, 1); im = im * (1 - esq) + np.clip(im * nv / vm, 0, 255) * esq
    if R.get('capuz'):  # touca ninja: pinta a cabeça, menos a faixa dos olhos
        tin = np.zeros(im.shape[:2], np.uint8); ey = O[ix['eye_l']]; tr = pm['I'].reshape(-1, 3); c = pm['P'][tr].mean(1); hw = np.where(np.isin(pm['J'], CAB + [ix['neck_01']]), pm['W'], 0).sum(1)[tr].mean(1) > .5; vista = (np.abs(c[:, 1] - ey[1] - .003) < .021) & (np.abs(c[:, 0]) < .060) & (c[:, 2] > ey[2] - .035)
        uvp = lambda t: np.round(np.c_[pm['U'][t][:, 0], (1 - pm['U'][t][:, 1])] * im.shape[0]).astype(np.int32)
        for t in tr[hw & ~vista]: cv2.fillPoly(tin, [uvp(t)], 255)
        tin = cv2.dilate(tin, np.ones((3, 3), np.uint8)); a = tin[..., None] / 255.; im = im * (1 - a) + hexa(R['capuz']) * a
    cv2.imwrite(EL + f'tex/{nome}_pele.jpg', im.clip(0, 255).astype(np.uint8), [1, 90]); pm['arq'] = f'{nome}_pele.jpg'; ml.insert(0, pm)
    for m in ml[1:]:
        if not m['tex'] or m['k'] == 'olho': m['arq'] = None; m['cor'] = m['novo'] or m['cor']; continue
        t = cv2.imread(EL + 'tex/' + m['tex'], -1); ar = f"{nome}_{m['n']}." + ('png' if t.shape[2] == 4 else 'jpg')
        if isinstance(m['novo'], str): t = tinge(t, m['novo'], .55 if m['k'] in ('hair', 'eyebrows', 'beard', 'moustache') else .6)
        cv2.imwrite(EL + 'tex/' + ar, t); m['arq'] = ar
    from extras import extras; ml += extras(R, ml, O, ix, JB, WB, Q, CAB)
    if R.get('cabelo_solto'):
        for m in ml:
            if m['k'] == 'hair' and m['P'][:, 1].min() < O[ix['neck_01']][1] + .02:
                hz = float(O[ix['head']][2]); y0 = O[ix['head']][1] + .03; y1 = m['P'][:, 1].min(); a = len(ossos); ossos.append(dict(n='cabelo1', p=ix['head'], h=[0, float(y0), hz - .04])); ossos.append(dict(n='cabelo2', p=a, h=[0, float((y0 + y1) / 2), hz - .06])); t = np.clip((y0 - m['P'][:, 1]) / (y0 - y1), 0, 1); m['J'] = np.zeros((len(t), 4), int) + [ix['head'], a, a + 1, 0]; w2 = np.clip(t * 2 - 1, 0, 1); w1 = np.clip(t * 2, 0, 1) - w2; m['W'] = np.c_[1 - w1 - w2, w1, w2, 0 * t]
    buf = bytearray()
    def g_(a, t):
        a = np.ascontiguousarray(a, t)
        while len(buf) % 4: buf.append(0)
        o = len(buf); buf.extend(a.tobytes()); return [o, int(a.size)]
    ol = O[ix['eye_l']]
    for m in ml:
        p = m['P'].astype(np.float32); src = m.get('src'); src = solda(p) if src is None else np.unique(src, return_inverse=True)[1].ravel(); nn = normais(p, src, m['I'])
        if m['k'] == 'hair': r = p - (O[ix['head']] + [0, .09, 0]); r /= np.linalg.norm(r, axis=1, keepdims=True) + 1e-9; nn = nn * .25 + r * .75; nn /= np.linalg.norm(nn, axis=1, keepdims=True)
        E = np.ones(len(p), np.float32)
        if m['k'] == 'pele':
            for l in 'lr': dd = np.linalg.norm((p - O[ix['eye_' + l]]) / [1, .8, 1], axis=1); E *= np.clip((dd - .021 * R['cab']) / .012, 0, 1)
            dd = np.linalg.norm((p - [0, ol[1] - .068 * R['cab'], ol[2]]) / [1.2, .7, 1.4], axis=1); E *= np.clip((dd - .024) / .012, 0, 1)
        o = dict(E=g_(E, np.float32), n=m['n'], k=m['k'], cut=m['cut'], tex=m['arq'], cor=m.get('cor') if not m['arq'] else None, P=g_(p, np.float32), N=g_(nn, np.float32), U=g_(m['U'], np.float32), I=g_(m['I'], np.uint32), J=g_(m['J'], np.uint16), W=g_(m['W'], np.float32), F={})
        for k, f in m['F'].items():
            if isinstance(f, tuple): i, v = f; o['F'][k] = [g_(i, np.uint32), g_(v, np.float32)]; continue
            i = np.where(np.abs(f).max(1) > 5e-5)[0]
            if len(i): o['F'][k] = [g_(i, np.uint32), g_(f[i], np.float32)]
        sai.append(o)
    open(EL + nome + '.bin', 'wb').write(buf); json.dump(dict(olho=dict(r=raio, cor=R['olho']), ossos=ossos, malhas=sai, expr=dz.j['expr'], alt=R['alt']), open(EL + nome + '.json', 'w'), separators=(',', ':')); print(nome, len(buf) // 1024, 'KB', O[ix['pelvis']].round(2), 'olho', round(raio, 4), flush=True)
if __name__ == '__main__':
    for n in sys.argv[2:] or list(N): constroi(n)
