"""Vozes de falas2.txt.
python3 v3/bem/vozes.py pede            → build/voz/<bloco>.txt: um texto por geração (eleven_v4, uma tomada) e o custo em letras
python3 v3/bem/vozes.py corta <pasta>   → corta <bloco>.mp3 nas pausas longas, grava voz/<fala>.wav e atualiza voz/falas2.json
O piii precisa de <bloco>.json com [[palavra, início, fim], …] (transcrição da gravação). Sem ele a fala fica marcada e o programa avisa."""
import subprocess, sys, json, os, re, unicodedata, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from provisorio import PI, censura
D = os.path.dirname(os.path.abspath(__file__)); SR = 44100; MAX = 2600
VOZ = dict(N='ybT9EL9NMy8gLjKo6TCr', A='ybT9EL9NMy8gLjKo6TCr', M='FrCDCQwye0euHmliGxP9', J='h8kzD6SXQDNXVWapDkfs', Y='mJm5EpIPbgaWD68XVzoI', D='9tEhcGbZUrlgq3b0NPSl', B='Lxv79GFJKIupgG23zbsN', S='2AoZAVMQnaDUhWpxlW8d', C='jMfgO92DxgmZBL2trbsu', R='mnVgZhxYX1nXge57HPc2', V='UIpxaF16lrY2GZ0nnitH', F='AZftAtDnuzxbjoIJP1c8')
def blocos():
    P, B = {}, {}
    for l in open(D + '/falas2.txt'):
        p = l.rstrip('\n').split('|', 3)
        if len(p) == 4 and l[0] != '#': P.setdefault(p[1], []).append((p[0], p[2], p[3]))
    for q, L in P.items():
        k, n, m, u = 1, 0, 0, 999
        for i, d, x in L:
            c = len(x) + len(d) + 16
            if k > 1 and re.search('|'.join(r'\b' + p + r'\b' for p in PI), x, re.I):  # fala com piii vai em bloco curto: a ferramenta devolve o tempo das palavras
                if u + c > 520: m, u = m + 1, 0
                B.setdefault(f'{q}p{m}', []).append((i, d, x)); u += c; continue
            if n + c > MAX: k, n = k + 1, 0
            B.setdefault(f'{q}{k}', []).append((i, d, x)); n += c
    return B
B = blocos(); limpa = lambda s: re.sub(r'[^a-z0-9 ]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode()).split()
if sys.argv[1] == 'pede':
    os.makedirs('build/voz', exist_ok=True); tot = 0
    for b, L in B.items(): s = ' [long pause] '.join(f'[{d}] {x}' for _, d, x in L); open(f'build/voz/{b}.txt', 'w').write(s); tot += len(s); print(b, VOZ[b[0]] or 'SEM VOZ ESCOLHIDA', len(L), 'falas', len(s), 'letras')
    print('total', tot, 'letras'); sys.exit()
from scipy.io import wavfile
def pausas(e, v, L, ini=None):  # escolhe, entre as pausas, as n-1 que separam as falas: longas e com durações plausíveis
    ix = np.where(v)[0]; a, b = ix[0], ix[-1] + 1; g = []; i = a
    while i < b:
        if v[i]: i += 1; continue
        j = i
        while not v[j]: j += 1
        if j - i >= 22: g.append((i, j))
        i = j
    n = len(L); k = len(g); pes = np.array([len(x) + 6 * len(re.findall('[.?!]', x)) for _, _, x in L], float); ra = ((b - a) - n * 90) / pes.sum(); G = [(a, a)] + g + [(b, b)]
    if n == 1: return [G[0], G[-1]]
    if ini and k:  # com o tempo das palavras, a pausa certa é a que acaba junto da primeira palavra da fala seguinte
        return [G[0]] + [min(g, key=lambda x: abs(x[1] / 100 - t)) for t in ini[1:]] + [G[-1]]
    if k < n - 1: raise SystemExit(f'só {k} pausas para {n} falas')
    cu = lambda s, i, j: ((G[j][0] - G[i][1] - pes[s] * ra) / (18 + .22 * pes[s] * ra)) ** 2 - (min(1.4, (G[j][1] - G[j][0]) / 100) * 3.2 if j <= k else 0)
    C = np.full((n, k + 1), 1e18); W = np.zeros((n, k + 1), int)
    for j in range(1, k + 1): C[0, j] = cu(0, 0, j)
    for s in range(1, n - 1):
        for j in range(s + 1, k + 1): z = [C[s - 1, i] + cu(s, i, j) for i in range(s, j)]; m = int(np.argmin(z)); C[s, j] = z[m]; W[s, j] = m + s
    j = int(np.argmin([C[n - 2, i] + cu(n - 1, i, k + 1) for i in range(1, k + 1)])) + 1; cor = [j]
    for s in range(n - 2, 0, -1): j = W[s, j]; cor.append(j)
    return [G[0]] + [G[c] for c in cor[::-1]] + [G[-1]]
def piii(T, x, t0, d):  # onde cai cada palavra pesada, pelos tempos da transcrição
    w = [(limpa(a)[0], i - t0, f - t0) for a, i, f in T if limpa(a) and t0 - .15 <= (i + f) / 2 <= t0 + d + .15]; R = []; falta = []
    for m in re.finditer('|'.join(r'\b' + p + r'\b' for p in PI), x, re.I):
        alvo = limpa(m[0]); n = len(alvo); antes = len(limpa(x[:m.start()])); ok = [i for i in range(len(w) - n + 1) if [y[0] for y in w[i:i + n]] == alvo and [max(0, round(w[i][1] - .03, 2)), round(w[i + n - 1][2] + .03, 2)] not in R]
        if ok: i = min(ok, key=lambda i: abs(i - antes)); R.append([max(0, round(w[i][1] - .03, 2)), round(w[i + n - 1][2] + .03, 2)])
        else: falta.append(m[0])
    return R, falta
J = json.load(open(D + '/voz/falas2.json')); P = sys.argv[2]; ruim = []
for b, L in B.items():
    f = f'{P}/{b}.mp3'
    if not os.path.exists(f): print('falta', b); continue
    T = json.load(open(f'{P}/{b}.json')) if os.path.exists(f'{P}/{b}.json') else []
    y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).copy(); h = SR // 100; e = np.sqrt((y[:len(y) // h * h].reshape(-1, h) ** 2).mean(1))
    n = 0; todas = T and [a for a, _, _ in T] == [w for _, _, x in L for w in re.sub(r'\[.*?\] *', '', x).split()]
    c = np.cumsum([0] + [len(re.sub(r'\[.*?\] *', '', x).split()) for _, _, x in L]); G = pausas(e, e > max(.004, .035 * np.percentile(e, 95)), L, [T[k][1] for k in c[:-1]] if todas else None)
    if not todas: ruim.append(f'{b}: sem o tempo de todas as palavras')
    for s, (i, _, x) in enumerate(L):
        p, r = max(0, G[s][1] - 4), min(len(e), G[s + 1][0] + 9)
        for k in range(p + 30, r - 40):  # suspiro solto depois da última palavra não entra
            if todas and k / 100 > T[c[s + 1] - 1][1] + .15 and e[k:k + 20].max() < .06 * np.percentile(e, 95) and e[k:r].max() < .4 * np.percentile(e, 95): r = k + 9; break
        z = y[p * h:r * h].copy(); fi, fo = int(.012 * SR), int(.05 * SR); z[:fi] *= np.linspace(0, 1, fi); z[-fo:] *= np.linspace(1, 0, fo); wavfile.write(f'{D}/voz/{i}.wav', SR, (np.clip(z, -1, 1) * 32767).astype(np.int16))
        m = SR // 24; w = np.array([np.sqrt((z[u:u + m] ** 2).mean()) for u in range(0, len(z), m)]); w = np.clip(w / (np.percentile(w, 88) + 1e-6), 0, 1); d = round(len(z) / SR, 2); pi, falta = piii(T, x, p / 100, d); cps = len(x) / d; W = []
        if todas:  # tempo de cada palavra da legenda, e prova de que o corte não comeu nenhuma
            t = re.sub(r'\[.*?\] *', '', x); M = T[n:n + len(t.split())]; n += len(M); k = 0
            if M[0][1] < p / 100 - .12 or M[-1][1] > r / 100 - .12 or M[0][1] > p / 100 + .7 or M[-1][2] < r / 100 - .9:  # o fim da última palavra vem esticado pela pausa: vale o começo dela
                ruim.append(f'{i}: corte {p / 100:.2f}-{r / 100:.2f}, palavras {M[0][1]:.2f}-{M[-1][2]:.2f}')
            for a in re.sub(r'sexo anal', 'sexo_anal', t, flags=re.I).split(' '): W.append(round(max(0, M[k][1] - p / 100), 2)); k += a.count('_') + 1
        J[i] = dict(d=d, txt=censura(re.sub(r'\[.*?\] *', '', x)), q=b[0], env=[round(float(u), 2) for u in w], ok=0 if falta else 1, **(dict(w=W) if W else {}), **(dict(pi=pi) if pi else {})); print(f'{i} {d:5.2f}s {cps:4.1f} letras/s pausa {(G[s + 1][1] - G[s + 1][0]) / 100:.2f} {x[:46]}')
        if falta: ruim.append(f'{i}: sem piii em {falta}')
        if not 7 < cps < 24: ruim.append(f'{i}: corte suspeito, {cps:.1f} letras/s')
json.dump(J, open(D + '/voz/falas2.json', 'w'), ensure_ascii=False, separators=(',', ':')); print('total', round(sum(v['d'] for v in J.values()), 1)); print('CONFERIR:', *ruim, sep='\n  ') if ruim else print('tudo certo')
