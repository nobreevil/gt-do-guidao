"""Peças rígidas moldadas no próprio corpo: boné, boina, capacete, colete, cinto, medalhas."""
import numpy as np
def peca(n, k, V, I, J, W, cor): V = np.array(V, float); return dict(n=n, k=k, cut=False, tex=None, arq=None, cor=cor, P=V, U=np.zeros((len(V), 2)), I=np.array(I, int), J=np.array(J), W=np.array(W, float), F={})
def rig(n, b): return np.tile([b, 0, 0, 0], (n, 1)), np.tile([1., 0, 0, 0], (n, 1))
def caixa(c, s, R=None):
    x, y, z = np.array(s) / 2; v = np.array([[a, b, d] for a in (-x, x) for b in (-y, y) for d in (-z, z)]); v = v if R is None else v @ R.T; q = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]; V, I = [], []
    for f in q: o = len(V); V += [v[i] + c for i in f]; I += [o, o + 1, o + 2, o, o + 2, o + 3]
    return V, I
def extras(R, ml, O, ix, JB, WB, Q, CAB):
    sai = []; cb = ml[0]; ol = O[ix['eye_l']]; k = R['cab']
    if R.get('chapeu'):
        tipo, cor = R['chapeu']; inc = {'bone': .22, 'boina': .1, 'capacete': .12}[tipo]; alto = {'bone': .040, 'boina': .055, 'capacete': .036}[tipo]
        cab = np.where(np.isin(JB, CAB), WB, 0).sum(1) > .9; ca = Q[cab]; cabelo = [m['P'] for m in ml if m['k'] == 'hair']; ca = np.vstack([ca] + cabelo) if cabelo and tipo != 'boina' else ca
        lin = lambda p: p[:, 1] - (ol[1] + alto * k + (p[:, 2] - ol[2]) * inc); top = ca[lin(ca) > 0]; hy = ca[:, 1].max(); sx = np.abs(top[:, 0]).max(); zM, zm = top[:, 2].max(), top[:, 2].min(); sz, cz = (zM - zm) / 2, (zM + zm) / 2; cy = ol[1] + alto * k; f = {'bone': .010, 'boina': .010, 'capacete': .026}[tipo]; V, I = [], []; na, nv = 44, 12
        if tipo == 'capacete': cy -= .012
        sy = hy - cy
        for v in range(nv + 1):
            a = v / nv * np.pi / 2
            for u in range(na + 1):
                t = u / na * 2 * np.pi; r = np.cos(a) ** (.72 if tipo != 'capacete' else .85); z = np.cos(t) * (sz + f) * r + cz; y = cy + (z - ol[2]) * inc * (1 - np.sin(a)) + np.sin(a) * (sy + f + .012); x = np.sin(t) * (sx + f) * r
                if tipo == 'boina': g = np.sin(min(1, v / nv * 2.2) * np.pi) if v < nv else 0; x = x * (1 + .16 * max(0, g)) - .035 * np.sin(a); y -= .02 * np.sin(a) * (1 + x / sx)
                if tipo == 'capacete' and v == 0: y -= .045 * max(0, abs(np.sin(t))) ** 2
                V.append([x, y, z])
        for v in range(nv):
            for u in range(na): a = v * (na + 1) + u; I += [a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1]
        if tipo == 'bone':
            o = len(V); m = 16
            for c_ in (0, 1):
                for g in range(5):
                    for u in range(m + 1): q = u / m - .5; t = q * 1.9; e = g / 4 * .078; V.append([np.sin(t) * (sx + f + e * .2), cy + .004 + (np.cos(t) * (sz + f) + cz - ol[2]) * inc - e * .10 - (q * 2) ** 2 * e * .30 - c_ * .005, np.cos(t) * (sz + f + e * (.3 + .7 * np.cos(q * np.pi))) + cz])
            for c_ in (0, 1):
                for g in range(4):
                    for u in range(m): a = o + c_ * 5 * (m + 1) + g * (m + 1) + u; q = [a, a + m + 1, a + 1, a + 1, a + m + 1, a + m + 2]; I += q if not c_ else q[::-1]
        J, W = rig(len(V), ix['head']); sai.append(peca(tipo, 'chapeu', V, I, J, W, cor)); ce = np.array([0, cy, cz])
        for m in ml:  # crânio e cabelo não furam o chapéu
            if m['k'] in ('pele', 'hair'): 
                mk = (lin(m['P']) > .004) & (np.where(np.isin(m['J'], CAB), m['W'], 0).sum(1) > .9); m['P'] = np.where(mk[:, None], ce + (m['P'] - ce) * (.93 if m['k'] == 'pele' else .90), m['P'])
        if tipo in ('bone', 'boina'):
            c = np.array([0 if tipo == 'bone' else .03, cy + .034, zM + f - .003]); v, i = caixa(c, (.030, .034, .010)); J, W = rig(len(v), ix['head']); sai.append(peca('emblema', 'metal', v, i, J, W, '#e0b13a'))
    tr = ix['spine_01'], ix['spine_02'], ix['spine_03'], ix['pelvis']
    if R.get('colete'):
        t = next(m for m in ml if m['k'] == 'top'); w = np.where(np.isin(t['J'], tr), t['W'], 0).sum(1); y0, y1 = O[ix['spine_01']][1] - .03, O[ix['neck_01']][1] - .045; ok = (w > .72) & (t['P'][:, 1] > y0) & (t['P'][:, 1] < y1) & (np.abs(t['P'][:, 0]) < .19 * R['alt'] / 1.8); T = t['I'].reshape(-1, 3); T = T[ok[T].all(1)]; us = np.unique(T); mp = np.full(len(t['P']), -1); mp[us] = np.arange(len(us)); P = t['P'][us]; c = np.array([0, 0, O[ix['spine_02']][2]]); d = (P - c) * [1, 0, 1]; d /= np.linalg.norm(d, axis=1, keepdims=True) + 1e-9; V = P + d * .026; I = mp[T].reshape(-1)
        J, W = t['J'][us].copy(), t['W'][us].copy(); sai.append(peca('colete', 'top', V, I, J, W, R['colete']))
        def bolso(ang, y, s, osso, cor, n='bolso', f=.012):
            q = V[(np.abs(V[:, 1] - y) < .05)]; r = q - c; a = np.arctan2(r[:, 0], r[:, 2]); q = q[np.abs(a - ang) < .22]; 
            if not len(q): return
            z = (q[:, [0, 2]] - c[[0, 2]]) @ [np.sin(ang), np.cos(ang)]; p = np.array([np.sin(ang) * (z.max() + f), y, np.cos(ang) * (z.max() + f) + c[2]]); Ry = np.array([[np.cos(ang), 0, np.sin(ang)], [0, 1, 0], [-np.sin(ang), 0, np.cos(ang)]]); v, i = caixa(p, s, Ry); J, W = rig(len(v), ix[osso]); sai.append(peca(n, 'bolsa', v, i, J, W, cor))
        m1 = O[ix['spine_02']][1] + .02; esc = tuple(max(0, int(R['colete'][i:i + 2], 16) - 8) for i in (1, 3, 5)); cb_ = '#%02x%02x%02x' % tuple(min(255, x + 26) for x in esc)
        for i, a in enumerate((-.62, -.2, .2, .62)): bolso(a, m1, (.062, .11, .034), 'spine_02', cb_, f'bolso{i}')
        bolso(-.34, O[ix['spine_03']][1] + .06, (.11, .026, .006), 'spine_03', '#e9e2cf', 'nome', .002); bolso(.42, O[ix['spine_03']][1] + .05, (.05, .10, .03), 'spine_03', '#14151a', 'radio')
    if R.get('cinto'):
        P = np.vstack([m['P'] for m in ml if m['k'] in ('bottom', 'top')]); y = O[ix['pelvis']][1] + .055; q = P[np.abs(P[:, 1] - y) < .025]; q = q[np.abs(q[:, 0]) < .34]; cz = q[:, 2].mean(); a = np.arctan2(q[:, 0], q[:, 2] - cz); r = np.hypot(q[:, 0], q[:, 2] - cz); K = 40; V, I = [], []; rr = []
        for u in range(K): t = u / K * 2 * np.pi - np.pi; s = np.abs(np.angle(np.exp(1j * (a - t)))) < .2; rr.append(r[s].max() if s.any() else np.nan)
        rr = np.array(rr); rr[np.isnan(rr)] = np.nanmean(rr); rr = (np.roll(rr, 1) + rr * 2 + np.roll(rr, -1)) / 4 + .008
        for h, e in ((-.024, 0), (-.024, .012), (.024, .012), (.024, 0)):
            for u in range(K): t = u / K * 2 * np.pi - np.pi; V.append([np.sin(t) * (rr[u] + e), y + h, np.cos(t) * (rr[u] + e) + cz])
        for f in range(3):
            for u in range(K): p, q_ = f * K + u, f * K + (u + 1) % K; I += [p, q_, p + K, q_, q_ + K, p + K]
        J, W = rig(len(V), ix['pelvis']); sai.append(peca('cinto', 'shoes', V, I, J, W, R['cinto'])); x = rr[K // 4] + .02
        for v, i, n, c_ in [(*caixa(np.array([0, y, rr[K // 2] + cz + .010]), (.05, .04, .012)), 'fivela', '#c8a24a'), (*caixa(np.array([-x - .01, y - .085, cz]), (.045, .17, .085)), 'coldre', '#1a1410'), (*caixa(np.array([-x - .012, y + .02, cz - .01]), (.034, .06, .042)), 'cabo', '#2c2c34')]: J, W = rig(len(v), ix['pelvis']); sai.append(peca(n, 'bolsa', v, i, J, W, c_))
    if R.get('medalha'):
        t = next(m for m in ml if m['k'] == 'top')['P']; b = O[ix['spine_03']]
        for i in range(6): x, y = .055 + (i % 3) * .034, b[1] + .055 - (i // 3) * .02; z = t[(np.abs(t[:, 0] - x) < .025) & (np.abs(t[:, 1] - y) < .025)][:, 2].max(); v, q = caixa(np.array([x, y, z + .003]), (.030, .014, .006)); J, W = rig(len(v), ix['spine_03']); sai.append(peca(f'med{i}', 'bolsa', v, q, J, W, ['#c23a2e', '#e0b13a', '#2f7a4a', '#2f5a9a', '#e9e2cf', '#7a3a2a'][i]))
    return sai
