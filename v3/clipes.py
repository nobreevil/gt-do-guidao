"""Converte BVH da CMU em clipes compactos: giro global de cada osso em relação à pose em T, a 30 qps.
uso: python3 -I v3/clipes.py <pasta data da CMU> <saida.json|folha.jpg> clipe[:ini-fim] ..."""
import sys, json, glob, os, numpy as np
from concurrent.futures import ProcessPoolExecutor
from scipy.spatial.transform import Rotation as Ro
D = sys.argv[1]; MAPA = dict(Hips='pelvis', LowerBack='spine_01', Spine='spine_02', Spine1='spine_03', Neck='neck_01', Head='head')
for a, b in (('Left', 'l'), ('Right', 'r')): MAPA.update({a + 'Shoulder': 'clavicle_' + b, a + 'Arm': 'upperarm_' + b, a + 'ForeArm': 'lowerarm_' + b, a + 'Hand': 'hand_' + b, a + 'UpLeg': 'thigh_' + b, a + 'Leg': 'calf_' + b, a + 'Foot': 'foot_' + b, a + 'ToeBase': 'ball_' + b})
def le(n):
    L = open(glob.glob(f'{D}/*/{n}.bvh')[0]).read().split('\n'); nos = []; pilha = []; i = 0; fim = False
    while not L[i].startswith('MOTION'):
        t = L[i].split()
        if t and t[0] in ('ROOT', 'JOINT'): nos.append([t[1], pilha[-1] if pilha else -1, None, []]); atual = len(nos) - 1; fim = False
        elif t and t[0] == 'End': fim = True
        elif t and t[0] == '{': pilha.append(-9 if fim else atual)
        elif t and t[0] == '}': pilha.pop(); fim = False
        elif t and t[0] == 'OFFSET' and not fim: nos[atual][2] = np.array(t[1:], float)
        elif t and t[0] == 'CHANNELS': nos[atual][3] = t[2:]
        i += 1
    ft = float(L[i + 2].split()[-1]); dados = np.array([l.split() for l in L[i + 3:] if l.strip()], float); passo = max(1, round(1 / 30 / ft)); ch = dados[np.r_[0, np.arange(1, len(dados), passo)]]
    G, P, c = {}, {}, 0; Q = []; 
    for k, (nome, p, off, cn) in enumerate(nos):
        v = ch[:, c:c + len(cn)]; c += len(cn); rc = [j for j, x in enumerate(cn) if 'rotation' in x]; r = Ro.from_euler(''.join(cn[j][0] for j in rc), v[:, rc], degrees=True); t = v[:, [j for j, x in enumerate(cn) if 'position' in x]] if len(cn) == 6 else np.tile(off, (len(v), 1))
        if p >= 0: P[k] = P[p] + G[p].apply(t); G[k] = G[p] * r
        else: P[k], G[k] = t, r
    ix = {n[0]: k for k, n in enumerate(nos)}; alt = P[ix['Hips']][0, 1] - (P[ix['LeftToeBase']][0, 1] + P[ix['RightToeBase']][0, 1]) / 2
    q = {b: (G[ix[a]] * G[ix[a]][0].inv())[1:].as_quat() for a, b in MAPA.items()}; pos = {b: P[ix[a]][1:] / alt for a, b in MAPA.items()}
    ch_ = min(np.percentile(pos['ball_l'][:, 1], 3), np.percentile(pos['ball_r'][:, 1], 3))
    for b in pos: pos[b][:, 1] -= ch_
    return q, pos
OS = [('pelvis', 'spine_03'), ('spine_03', 'head'), ('spine_03', 'upperarm_l'), ('upperarm_l', 'lowerarm_l'), ('lowerarm_l', 'hand_l'), ('spine_03', 'upperarm_r'), ('upperarm_r', 'lowerarm_r'), ('lowerarm_r', 'hand_r'), ('pelvis', 'thigh_l'), ('thigh_l', 'calf_l'), ('calf_l', 'foot_l'), ('foot_l', 'ball_l'), ('pelvis', 'thigh_r'), ('thigh_r', 'calf_r'), ('calf_r', 'foot_r'), ('foot_r', 'ball_r')]
def linha(a):
    from PIL import Image, ImageDraw
    n, _, f = a.partition(':'); q, p = le(n); T = len(p['pelvis']); i0, i1 = [int(float(x) * 30) for x in f.split('-')] if f else (0, T - 1); K = 16; im = Image.new('RGB', (K * 112, 120), '#fff'); d = ImageDraw.Draw(im); i1 = min(i1, T - 1)
    for k in range(K):
        t = int(i0 + (i1 - i0) * k / (K - 1)); c = p['pelvis'][t]
        for a_, b_ in OS:
            pr = lambda b: (k * 112 + 56 + ((p[b][t] - c)[0] * .75 + (p[b][t] - c)[2] * .66) * 48, 100 - p[b][t][1] * 48 - ((p[b][t] - c)[2] * .75 - (p[b][t] - c)[0] * .66) * -10)
            d.line([pr(a_), pr(b_)], fill='#d22' if '_l' in b_ else '#22c' if '_r' in b_ else '#000', width=2)
        x, y = pr('head'); d.ellipse([x - 5, y - 11, x + 5, y - 1], fill='#000'); d.text((k * 112 + 2, 108), f'{t / 30:.1f} ({c[0]:.1f},{c[2]:.1f})', fill='#555')
    d.text((2, 1), n, fill='#000'); return np.array(im)
def grava(a):
    n, _, f = a.partition(':'); q, p = le(n); T = len(p['pelvis']); i0, i1 = [int(float(x) * 30) for x in f.split('-')] if f else (0, T); s = slice(i0, i1 + 1)
    return a.replace(':', '_') if 0 else n, dict(i0=i0 / 30, q={b: np.round(v[s], 4).reshape(-1).tolist() for b, v in q.items()}, p=np.round(p['pelvis'][s], 4).reshape(-1).tolist(), pe={b: np.round(p[b][s], 3).reshape(-1).tolist() for b in ('foot_l', 'foot_r', 'ball_l', 'ball_r')})
if __name__ == '__main__':
    with ProcessPoolExecutor(4) as x:
        if sys.argv[2].endswith('jpg'):
            from PIL import Image; Image.fromarray(np.vstack(list(x.map(linha, sys.argv[3:])))).save(sys.argv[2])
        else: json.dump(dict(x.map(grava, sys.argv[3:])), open(sys.argv[2], 'w'), separators=(',', ':'))
