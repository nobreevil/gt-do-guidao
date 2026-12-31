"""Escolhe, para cada pessoa de cada plano, o trecho de gente de verdade que combina com a fala (corpo inteiro, sempre para a frente).
Quem fala: conversa, discussão ou explicação capturada; a energia das mãos casa com a energia da voz. Quem escuta: gente esperando, com jeito próprio.
uso: node v3/bem/elenca.mjs && python3 v3/bem/atuacao.py <pasta data da CMU>   → v3/bem/atuacao.json e v3/bem/clipes.json"""
import sys, json, zlib, os, numpy as np
D0 = sys.argv[1]; src = open(os.path.dirname(os.path.abspath(__file__)) + '/../clipes.py').read().split("if __name__")[0].replace('D = sys.argv[1]', 'D = D0'); exec(src)
CALMO = ['19_08', '18_08', '22_21', '23_21', '18_10', '80_48']; BRAVO = ['18_10', '19_10', '18_11', '19_11', '80_48', '19_08']
JEITO = {'arthur': ['40_10', '137_41', '82_08', '18_08'], 'yuri': ['137_41', '40_10'], 'bigode': ['137_41', '40_11'], 'coronel': ['82_08', '137_41'], 'juliana': ['111_28', '113_21', '137_23', '137_37', '77_02'], 'mae2': ['113_21', '111_28'], 'mae': ['113_21'], 'medico': ['82_08', '40_10'], 'gata': ['137_37', '111_28', '137_23', '113_21']}
RAIVA = {'furious', 'screaming', 'shouting', 'annoyed', 'arrogant', 'impatient', 'incredulous', 'threatening', 'mocking', 'contemptuous', 'intense', 'urgent'}; TIMIDO = {'softly', 'whispers', 'shy', 'crying', 'sad', 'cold', 'dry', 'tenderly', 'quietly', 'gently', 'embarrassed', 'pleading', 'solemn', 'broken', 'serious'}
TOM = {l.split('|')[0]: l.split('|')[2].split()[0] for l in open('v3/bem/falas2.txt') if l.count('|') == 3 and l[0] != '#'}; VOZ = json.load(open('v3/bem/voz/falas2.json'))
M = {}; sm2 = lambda v: v[:, 1] / np.linalg.norm(v, axis=1)
def mede(n):
    if n in M: return M[n]
    q, p = le(n); f = Ro.from_quat(q['pelvis']).apply([0, 0, 1]); y = np.unwrap(np.arctan2(f[:, 0], f[:, 2])); c = p['spine_03']; g = Ro.from_quat(q['spine_03']).inv(); sm = lambda v: np.convolve(v, np.ones(5) / 5, 'same')
    H = {l: sm(np.linalg.norm(np.gradient(p['hand_' + l] - c, axis=0), axis=1) * 30) for l in 'lr'}; tomba = np.degrees(np.arccos(np.clip(sm2((p['neck_01'] - p['pelvis'])), -1, 1))); h = {l: g.apply(p['hand_' + l] - c) for l in 'lr'}
    M[n] = dict(p=p, y=y, H=H, h=h, tomba=tomba, pv=p['pelvis'][:, 1], cara=np.minimum(*[np.linalg.norm(p['hand_' + l] - p['head'] - g.apply([0, .08, .06]), axis=1) for l in 'lr']) < .24, N=len(y), usado=np.zeros(len(y)), at=np.minimum(p['ball_l'][:, 1], p['ball_r'][:, 1])); return M[n]
h32 = lambda s: zlib.crc32(s.encode()); R = json.load(open('build/lab/elenca.json')); S = {}; USO = {}; pior = []
for r in R:
    n = r['n'].split('#')[0]; fala = [f for f in r['F']]; k = int(np.ceil(r['d'] * 30)) + 8; tom = [TOM.get(f[2], '') for f in fala]; bravo = any(t in RAIVA for t in tom); tim = any(t in TIMIDO for t in tom) or r['quieto']; cand = []
    if r['senta'] and not fala: continue
    if fala: L = BRAVO if bravo and not r['quieto'] else CALMO
    else: L = next((v for a, v in JEITO.items() if n.startswith(a)), ['40_10', '137_41', '82_08', '40_11', '137_28'])
    fmax = 0; curta = sum(f[1] - f[0] for f in fala) < 1.1 and not bravo
    if fala and curta and not r['senta']: L = CALMO + next((v for a, v in JEITO.items() if n.startswith(a)), ['40_10', '137_41', '82_08'])
    mulher = n[:3] in ('jul', 'mae', 'gat'); LIM = 1.62 if bravo else 1.2 if curta or tim else 1.3 if mulher else 1.45; VEL = 9 if bravo else 1.3 if curta else 2.0 if tim or mulher else 2.6
    env = np.zeros(k); boca = np.zeros(k, bool)
    for a, b, i in fala:
        e = np.array(VOZ[i]['env']); t = np.arange(k) / 30 - a; ok = (t >= 0) & (t < b - a); env[ok] += np.interp(t[ok], np.arange(len(e)) / 24, np.convolve(e, np.ones(7) / 7, 'same')); boca |= ok
    for c in L:
        m = mede(c)
        for a in range(0, m['N'] - k, 3):
            s = slice(a, a + k); p = m['p']; pe = max(np.ptp(p[b][s, j]) for b in ('ball_l', 'ball_r') for j in (0, 2)); bac = max(np.ptp(p['pelvis'][s, j]) for j in (0, 2)); gi = np.ptp(m['y'][s]); des = abs(m['y'][s] - m['y'][a]).max()
            if not r['senta'] and m['pv'][s].min() < .93: continue
            if not r['senta'] and (pe > (.45 if bravo else .30) or des > (1.0 if bravo else .75)): continue
            for esp in (0, 1):
                g = lambda l: 'lr'['rl'.index(l)] if esp else l; en = (m['H'][g(r['mao'])] if r['senta'] else (m['H']['l'] + m['H']['r']) / 2)[s]; alto = max(p['hand_' + l][s, 1].max() for l in 'lr'); cu = 0
                if not r['senta']: cu += 14 * max(0, alto - LIM) + 2.5 * max(0, max(m['H'][l][s].max() for l in 'lr') - VEL)
                if not r['senta']: ab = np.linalg.norm(p['hand_l'][s] - p['hand_r'][s], axis=1).max(); cu += 10 * max(0, ab - (1.05 if bravo else .72 if tim or mulher or curta else .85))
                if not r['senta']: cu += .12 * max(0, m['tomba'][s].max() - 11) + pe * 5 + bac * 2 + max(0, des - .3) * 2.5
                if fala:
                    co = np.corrcoef(en, env)[0, 1] if env.std() > 1e-3 and en.std() > 1e-3 else 0; mb = en[boca].mean() if boca.any() else 0; mf = en[~boca].mean() if (~boca).sum() > 5 else 0; alvo = .22 if curta else .35 if tim else .95 if bravo else .65
                    cu += -2.2 * co + 1.6 * abs(np.log((mb + .05) / alvo)) + 1.2 * max(0, mf - .3) + (2.5 * max(0, en[:3].mean() - .5))
                    if tim: cu += 6 * max(0, alto - 1.28)
                    else: cu += 6 * max(0, alto - (1.28 if n[:3] in ('jul', 'mae', 'gat') else 1.62 if bravo else 1.45))
                    if r['senta']: y = m['h'][g(r['mao'])][s]; cu += 6 * np.mean(np.maximum(0, -.42 - y[boca][:, 1])) * 3 + 3 * np.mean(np.maximum(0, .16 - y[boca][:, 2]))
                else: cu += abs(np.log((en.mean() + .03) / .17)) + 1.5 * max(0, en.max() - .9) + 4 * max(0, alto - 1.15)
                cu += 7 * m['cara'][s].mean(); cu += 1.0 * np.minimum(m['usado'][s], 3).mean() + (h32(f"{r['p']}{n}{c}{a}{esp}") % 100) / 250; cand.append((cu, c, a, esp, round(pe, 2)))
    if not cand: pior.append((r['p'], r['n'], 'sem trecho', r['d'])); continue
    cu, c, a, esp, pe = min(cand); M[c]['usado'][a:a + k] += 1; S.setdefault(r['p'], {})[r['n']] = [c, round(a / 30, 3), esp]; u = USO.setdefault(c, [9e9, 0]); u[0] = min(u[0], a); u[1] = max(u[1], a + k); pior.append((round(cu, 2), r['p'], r['n'], c, pe))
FIXO = {('f_braco', 'arthur_civ'): ['18_08', 5.7, 0], ('c_chumbo', 'arthur'): ['82_08', 0.0, 1], ('v_berro', 'bigode'): ['18_08', 4.0, 0], ('f_brinquedo', 'arthur_civ'): ['18_08', 2.0, 0], ('f_grita', 'arthur_civ'): ['18_08', 5.7, 0], ('d_valoriza', 'arthur'): ['18_08', 5.7, 0], ('m_mural', 'coronel'): ['18_08', 2.0, 0]}  # trocas feitas no olho
for (pl, n), v in FIXO.items(): S[pl][n] = v; u = USO.setdefault(v[0], [0, 210]); u[0] = min(u[0], int(v[1] * 30)); u[1] = max(u[1], int(v[1] * 30) + 210)
json.dump(S, open('v3/bem/atuacao.json', 'w'), separators=(',', ':'))
# clipes extras de corpo inteiro para trilhas escritas à mão
for a in sys.argv[2:]: n, _, f = a.partition(':'); m = mede(n); i, j = [int(float(x) * 30) for x in f.split('-')] if f else (0, m['N']); u = USO.setdefault(n, [i, j]); u[0] = min(u[0], i); u[1] = max(u[1], j)
J = {}
for n, (i, j) in USO.items(): i = max(0, i - 2); J['x' + n] = grava(f'{n}:{i / 30 + 1e-4}-{min(M[n]["N"] - 1, j + 2) / 30 + 1e-4}')[1]; J['x' + n].pop('pe')
json.dump(J, open('v3/bem/clipes.json', 'w'), separators=(',', ':')); print({n: (round(a / 30, 1), round(b / 30, 1)) for n, (a, b) in USO.items()}, os.path.getsize('v3/bem/clipes.json') // 1024, 'KB')
b = [x for x in pior if isinstance(x[0], str)]; print('sem trecho:', b); print('piores:', sorted([x for x in pior if not isinstance(x[0], str)])[::-1][:14])
