"""Corta as gravações em falas pelas pausas longas. uso: python3 v3/bem/vozes.py <pasta com <bloco>.mp3>"""
import subprocess, sys, json, os, re, numpy as np
from collections import defaultdict
from scipy.io import wavfile
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100; B = defaultdict(list); T = {}
for l in open(D + '/falas.txt'):
    if l[0] != '#': i, q, _, x = l.rstrip('\n').split('|'); B[q].append((i, x)); T[i] = (q, x)
B['N1'], B['N2'] = B['N'][:27], B['N'][27:]; del B['N']; J = json.load(open(D + '/voz/falas.json')) if os.path.exists(D + '/voz/falas.json') else {}
for q, L in B.items():
    f = f'{sys.argv[1]}/{q}.mp3'
    if not os.path.exists(f): print('falta', q); continue
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).copy(); h = SR // 100; e = np.sqrt((y[:len(y) // h * h].reshape(-1, h) ** 2).mean(1)); lim = max(.004, .035 * np.percentile(e, 95)); v = e > lim
    ix = np.where(v)[0]; a, b = ix[0], ix[-1] + 1; g = []; i = a
    while i < b:
        if v[i]: i += 1; continue
        j = i
        while not v[j]: j += 1
        if j - i >= 22: g.append((i, j))
        i = j
    n = len(L); pes = np.array([len(x) + 6 * len(re.findall('[.?!]', x)) for _, x in L], float); k = len(g); tot = (b - a) - n * 90; ra = tot / pes.sum(); INF = 1e18; C = np.full((n, k + 1), INF); V = np.zeros((n, k + 1), int)  # escolhe n-1 pausas: longas e com durações plausíveis
    G = [(a, a)] + g + [(b, b)]; cu = lambda s, i, j: ((G[j][0] - G[i][1] - pes[s] * ra) / (18 + .22 * pes[s] * ra)) ** 2 - (min(1.4, (G[j][1] - G[j][0]) / 100) * 3.2 if j <= k else 0)
    for j in range(1, k + 1): C[0, j] = cu(0, 0, j)
    for s in range(1, n - 1):
        for j in range(s + 1, k + 1): z = [C[s - 1, i] + cu(s, i, j) for i in range(s, j)]; m = int(np.argmin(z)); C[s, j] = z[m]; V[s, j] = m + s
    if n > 1: z = [C[n - 2, i] + cu(n - 1, i, k + 1) for i in range(1, k + 1)]; j = int(np.argmin(z)) + 1; cor = [j]; 
    else: cor = []
    for s in range(n - 2, 0, -1): j = V[s, j]; cor.append(j)
    cor = cor[::-1]; R_ = sorted([(gj - gi) / 100 for c, (gi, gj) in enumerate(G[1:-1], 1) if c not in cor], reverse=True)[:4]; print('--', q, 'menor escolhida', min([(G[c][1] - G[c][0]) / 100 for c in cor] or [0]), 'maiores descartadas', R_); lim_ = [(a, a)] + [G[c] for c in cor] + [(b, b)]
    for s, (i, x) in enumerate(L):
        p, r = lim_[s][1], lim_[s + 1][0]; p, r = max(0, p - 4), min(len(e), r + 9); z = y[p * h:r * h].copy(); fi, fo = int(.012 * SR), int(.05 * SR); z[:fi] *= np.linspace(0, 1, fi); z[-fo:] *= np.linspace(1, 0, fo); wavfile.write(f'{D}/voz/{i}.wav', SR, (np.clip(z, -1, 1) * 32767).astype(np.int16)); m = SR // 24; w = np.array([np.sqrt((z[u:u + m] ** 2).mean()) for u in range(0, len(z), m)]); w = np.clip(w / (np.percentile(w, 88) + 1e-6), 0, 1)
        J[i] = dict(d=round(len(z) / SR, 2), txt=re.sub(r'\[.*?\] *', '', x).replace('porra ', '*%#! '), q=T[i][0], env=[round(float(u), 2) for u in w]); print(f'{i} {J[i]["d"]:5.2f}s {len(x) / J[i]["d"]:4.1f} c/s pausa {(lim_[s + 1][1] - lim_[s + 1][0]) / 100:.2f}  {x[:50]}')
J['y07']['pi'] = [[.30, .58]]
json.dump(J, open(D + '/voz/falas.json', 'w'), ensure_ascii=False); print('total', round(sum(v['d'] for v in J.values()), 1))
