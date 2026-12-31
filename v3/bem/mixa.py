"""Som do filme e das partes: python3 v3/bem/mixa.py  (antes: node v3/bem/tempos.mjs). Sai build/lab/bem.wav e build/lab/bem_pNN.wav.
Violão, surdo, pandeiro, cavaquinho, mar, tiros e chuva de bala são sintetizados aqui: não gastam crédito."""
import json, os, subprocess, sys, numpy as np
from scipy.signal import butter, sosfilt, lfilter, resample_poly
from scipy.io import wavfile
SR = 44100; T = json.load(open('build/lab/tempos_bem.json')); J = json.load(open('v3/bem/voz/falas2.json')); PL = T['PL']; FIM = T['fim']; D = T['dur']; HK, FI = 2.6, 2.8
# linha do tempo única: filme + (gancho e final de cada parte mixados à parte)
N = int(D * SR); P = {p['id']: p['t'] for p in PL}; Z = {p['id']: p['t'] + p['d'] for p in PL}; rng = np.random.default_rng(7)
def le(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
flt = lambda y, k, f: sosfilt(butter(2, np.array(f) / (SR / 2), k, output='sos'), y, axis=0)
nor = lambda y: y / (np.abs(y).max() + 1e-9); est = lambda y, p=0.: np.c_[y * min(1, 1 - p), y * min(1, 1 + p)]
def poe(b, t, y, g=1., pan=0.):
    i = int(round(t * SR)); 
    if i < 0: y = y[-i:]; i = 0
    y = y[:max(0, len(b) - i)]; b[i:i + len(y)] += y * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])
def corta(y, a, d, fi=.01, fo=.08):
    y = y[int(a * SR):int((a + d) * SR)].copy(); n, m = min(len(y), max(1, int(fi * SR))), min(len(y), max(1, int(fo * SR))); y[:n] *= np.linspace(0, 1, n)[:, None]; y[len(y) - m:] *= np.linspace(1, 0, m)[:, None]; return y
ini = lambda y, l=.25: y[max(0, int(np.argmax(np.abs(y).max(1) > l * np.abs(y).max())) - 200):]
def laco(y, d, x=.4):
    k = len(y) / SR - x; o = np.zeros((int((d + k + x) * SR) + SR, 2)); t = 0
    while t < d: poe(o, t, corta(y, 0, k + x, x if t else .01, x)); t += k
    return o[:int(d * SR)]
# ---- instrumentos
NOTA = {n: i for i, n in enumerate('C C# D D# E F F# G G# A A# B'.split())}; hz = lambda n: 440 * 2 ** ((NOTA[n[:-1]] + 12 * int(n[-1]) - 57) / 12); C_ = {}
def corda(n, d=2.2, br=.5, am=.996):  # corda dedilhada (Karplus-Strong) com corpo de violão
    k = (n, d, br, am)
    if k not in C_:
        f = hz(n); L = SR / f; M = int(L - .5); fr = L - .5 - M; m = int(d * SR); e = np.zeros(m); b = rng.uniform(-1, 1, M); b = lfilter([1 - br], [1, -br], b); e[:M] = b - b.mean(); a = np.zeros(M + 3); a[0] = 1; g = am ** (110 / f) if f > 110 else am; g = min(g, .9985); a[M] -= g * .5 * (1 - fr); a[M + 1] -= g * .5; a[M + 2] -= g * .5 * fr
        y = lfilter([1], a, e); y = y + .55 * flt(y, 'band', [90, 260]) + .3 * flt(y, 'band', [350, 700]); q = int(.004 * SR); y[:q] *= np.linspace(0, 1, q); y[-int(.12 * SR):] *= np.linspace(1, 0, int(.12 * SR)); C_[k] = nor(y)
    return C_[k]
def surdo(f=62, d=.55): t = np.arange(int(d * SR)) / SR; return nor(np.sin(2 * np.pi * (f * t + 9 * (1 - np.exp(-t * 26)) / 26 * 4)) * np.exp(-t * 7) + .12 * rng.normal(size=len(t)) * np.exp(-t * 90))
def chapa(d=.09, a=60, b=(5200, 11000)): n = int(d * SR); t = np.arange(n) / SR; return nor(flt(rng.normal(size=n) * np.exp(-t * a), 'band', list(b)))
def tam(d=.10): t = np.arange(int(d * SR)) / SR; return nor(np.sin(2 * np.pi * 620 * t) * np.exp(-t * 60) + .5 * flt(rng.normal(size=len(t)) * np.exp(-t * 80), 'band', [1500, 5000]))
def toca(ev, d):  # eventos: (tempo, som mono, ganho, pan)
    o = np.zeros((int(d * SR), 2))
    for t, y, g, p in ev:
        if 0 <= t < d: poe(o, t, est(y), g, p)
    r = o.copy()  # ambiente pequeno
    for a, g in ((.031, .20), (.047, .16), (.071, .12), (.113, .08)): k = int(a * SR); r[k:] += o[:-k][:, ::-1] * g
    return r
AC = {'Dm7': 'D3 A3 C4 F4', 'G7': 'G2 F3 B3 D4', 'Cmaj': 'C3 G3 B3 E4', 'A7': 'A2 G3 C#4 E4', 'Fmaj': 'F2 E3 A3 C4', 'Em7': 'E2 G3 B3 D4', 'Am': 'A2 E3 A3 C4 E4', 'F': 'F2 C3 F3 A3 C4', 'C': 'C3 G3 C4 E4', 'E7': 'E2 B2 G#3 D4', 'G': 'G2 D3 G3 B3', 'Dm': 'D3 A3 D4 F4', 'B7': 'B2 A3 D#4 F#4', 'Amb': 'A2 G3 B3 C4'}
def bossa(d, seq=('Cmaj', 'A7', 'Dm7', 'G7'), bpm=126, perc=1, mel=1):
    b = 60 / bpm; ev = []; k = 0; t = .02
    while t < d:
        n = AC[seq[k % len(seq)]].split(); hum = lambda: rng.uniform(-.006, .006)
        for q, g in ((0, .62), (1.5, .34), (2, .55), (3.5, .3)): ev.append((t + q * b + hum(), corda(n[0] if q in (0, 1.5) else (n[0][:-1] + n[0][-1]), 1.6, .72), g, -.05))
        for q in ((.0, 1, 2.5) if k % 2 == 0 else (.5, 2, 3.5)):
            for i, x in enumerate(n[1:]): ev.append((t + q * b + i * .007 + hum(), corda(x, .9, .45), .30, .08 * i))
        if mel:
            for q, x in {0: ((0, 'G4'), (1.5, 'E4'), (3, 'G4')), 1: ((.5, 'A4'), (2, 'G4'), (3, 'E4')), 2: ((0, 'F4'), (1, 'A4'), (2.5, 'C5')), 3: ((.5, 'B4'), (2, 'D4'))}[k % 4]: ev.append((t + q * b + hum(), corda(x, 1.6, .3), .34, .25))
        if perc:
            for i in range(8): ev.append((t + i * b / 2 + hum(), chapa(.05, 90), .10 if i % 2 else .16, .3))
            for q in (0, 2): ev.append((t + (q + 1) * b, surdo(58), .30, 0))
        t += 4 * b; k += 1
    return toca(ev, d)
def triste(d, seq=('Am', 'F', 'C', 'E7'), bpm=66, mel=1, g=1.):
    b = 60 / bpm; ev = []; k = 0; t = .02; M = {0: ((0, 'E5'), (2, 'C5'), (3, 'B4')), 1: ((0, 'A4'), (2.5, 'C5')), 2: ((0, 'G4'), (2, 'E5'), (3, 'D5')), 3: ((0, 'B4'), (2, 'G#4'))}
    while t < d:
        n = AC[seq[k % len(seq)]].split(); ar = [0, 1, 2, 3, len(n) - 1, 3, 2, 1]
        for i, a in enumerate(ar): ev.append((t + i * b / 2 + rng.uniform(-.01, .01), corda(n[min(a, len(n) - 1)], 2.8, .62), .50 if a == 0 else .34, -.15 + .1 * a))
        if mel and k >= 1:
            for q, x in M[k % 4]: ev.append((t + q * b + .012, corda(x, 2.6, .35), .36, .22))
        t += 4 * b; k += 1
    return toca(ev, d) * g
def batuque(d, bpm=134, g=1., corda_=1):  # ação: surdo, tamborim e baixo de violão em menor
    b = 60 / bpm; ev = []; t = .0; k = 0; TA = (0, 1, 2.5, 3, 4.5, 5.5, 7)
    while t < d:
        for q, y, v in ((0, surdo(54), .9), (2, surdo(72), .6), (3, surdo(72, .4), .35), (3.5, surdo(54, .4), .5)): ev.append((t + q * b, y, v, 0))
        for q in TA: ev.append((t + q * b / 2, tam(), .26, .35))
        for i in range(16): ev.append((t + i * b / 4, chapa(.05, 110), .16 if i % 4 == 0 else .07, -.3))
        if corda_:
            for q, x in ((0, 'A2'), (.75, 'A2'), (1.5, 'C3'), (2, 'A2'), (2.75, 'D#3'), (3.5, 'D3')) if k % 2 == 0 else ((0, 'F2'), (.75, 'F2'), (1.5, 'A2'), (2, 'E2'), (2.75, 'E2'), (3.5, 'G#2')): ev.append((t + q * b, corda(x, .7, .55, .99), .60, -.1))
        t += 4 * b; k += 1
    return toca(ev, d) * g
# ---- faixas
vz, tl, fx, ms, pi = (np.zeros((N, 2), np.float32) for _ in range(5))
for f in T['F']:
    v = J[f['id']]; t = f['t']; w = f"v3/bem/voz/{f['id']}.wav"
    if not v.get('ok') or not os.path.exists(w): continue  # fala ainda provisória: fica muda
    y = le(w)
    for a, b in v.get('pi', []): i, j = int(a * SR), int(b * SR); y[i:j] = 0; n = j - i; s = np.sin(2 * np.pi * 1000 * np.arange(n) / SR); r = int(.006 * SR); s[:r] *= np.linspace(0, 1, r); s[-r:] *= np.linspace(1, 0, r); poe(pi, t + a, est(s), .22)
    if f.get('tel'): y = np.tanh(nor(flt(y, 'band', [380, 3000])) * 1.6) * .7
    h = SR // 20; r = np.percentile([np.sqrt((y[i:i + h] ** 2).mean()) for i in range(0, len(y) - h, h)], 80) or .16; y = y * np.clip(.16 / r, .4, 18) * (.92 if v['q'] == 'N' else 1)  # sussurro e grito chegam no mesmo volume
    a = np.abs(y); poe(vz, t, np.where(a > .7, np.sign(y) * (.7 + .25 * np.tanh((a - .7) / .25)), y))
def cama(y, a, b, g, fi=.5, fo=1.): y = y[:int((b - a) * SR)]; poe(ms, a, corta(y, 0, (b - a), fi, fo), g)
M = {k: nor(le(f'v3/som/{k}.mp3')) for k in ('tensa', 'pagode')}; B = lambda a, b, **k: nor(bossa(b - a + .2, **k)); TR = lambda a, b, **k: nor(triste(b - a + .2, **k)); BA = lambda a, b, **k: nor(batuque(b - a + .2, **k)); tens = lambda a, b, i=14.5: corta(M['tensa'], i, b - a + .2)
def usa(f, a, b, g, fi=.4, fo=.8, **k): cama(f(a, b, **k), a, b, g, fi, fo)
# trilha: (primeiro plano, plano em que acaba, tipo, volume, opções). Acaba no começo do segundo plano; +x estica
TRI = ('Am', 'G', 'F', 'E7'); MAIOR = ('C', 'G', 'Am', 'F'); DOCE = ('Fmaj', 'Em7', 'Dm7', 'Cmaj')
for a, b, f, g, k in (
  ('p_marcha', 'p_naoficou', B, .62, dict(bpm=118)), ('p_naoficou', 'b_familia', TR, .55, {}), ('b_familia', 'p_blitz', B, .40, dict(bpm=126)), ('p_blitz', 'p_pensa', B, .36, dict(seq=('Am', 'Dm', 'E7', 'Am'), bpm=112, mel=0)), ('p_pensa', 'v_berro', TR, .55, {}),
  ('v_berro', 'v_viaduto', B, .48, dict(bpm=138)), ('v_viaduto', 'v_assalto', tens, .40, {}), ('v_assalto', 'c_rjtv', BA, .52, {}), ('c_rjtv', 'v_moca', tens, .36, {}), ('v_moca', 'v_bronca', B, .38, dict(bpm=108)), ('v_bronca', 'c_sonha', B, .44, dict(bpm=138)), ('c_sonha', 'l_espera', B, .42, dict(bpm=104)),
  ('l_espera', 'l_pula', B, .36, dict(bpm=96, perc=0)), ('l_pula', 'l_chega', B, .54, dict(bpm=132)), ('l_chega', 'd_deprimido', B, .32, dict(bpm=104, perc=0)), ('d_deprimido', 'd_perplexa', B, .46, dict(bpm=128)), ('d_perplexa', 's_conta', B, .46, dict(bpm=92, perc=0, seq=DOCE)),
  ('s_conta', 's_remedio', B, .48, dict(bpm=122)), ('s_remedio', 'e_noivado', TR, .46, {}), ('e_noivado', 'e_espelho', B, .52, dict(bpm=134)), ('e_espelho', 'e_cobriu', B, .42, dict(bpm=92, perc=0, seq=DOCE)), ('e_cobriu', 'f_agarra', TR, .46, {}),
  ('f_agarra', 'f_marca', tens, .44, {}), ('f_marca', 'f_companheiros', TR, .56, {}), ('f_companheiros', 'f_toca', B, .46, dict(bpm=126)), ('f_toca', 'f_viva', BA, .46, {}), ('f_viva', 'f_quarentaeum', TR, .54, dict(seq=TRI)), ('f_quarentaeum', 'g_zonasul', BA, .44, dict(bpm=104)),
  ('g_zonasul', 'g_veste', B, .46, dict(bpm=136)), ('g_veste', 'g_barricada', BA, .44, dict(bpm=100)), ('g_barricada', 'y_trava', BA, .62, {}), ('y_trava', 'y_vai', tens, .46, {}), ('y_vai', 'y_flagra', BA, .60, dict(bpm=142)), ('y_flagra', 'y_conta', tens, .30, {}), ('y_conta', 'm_frio', TR, .50, {}),
  ('m_frio', 'm_filme', BA, .42, dict(bpm=104)), ('m_coronel', 'm_vontade', tens, .34, {}), ('m_ferrugem', 'm_caveirao', BA, .36, dict(bpm=100)), ('m_caveirao', 'm_elite', BA, .56, dict(bpm=112)), ('m_elite', 'm_sangue', B, .36, dict(bpm=118, mel=0)), ('m_sangue', 'm_sobe', tens, .38, {}), ('m_sobe', 'm_mansao', BA, .68, dict(bpm=144)), ('m_mansao', 'i_larga', tens, .44, dict(i=20)),
  ('i_larga', 'i_zunido', TR, .44, dict(mel=0)), ('i_grito', 'i_sacola', tens, .42, {}), ('i_sacola', 'i_jornal', TR, .56, {}), ('i_jornal', 'i_lama', TR, .44, dict(seq=MAIOR, bpm=74)), ('i_lama', 'i_nada', BA, .56, dict(bpm=128)), ('i_nada', 'w_sombra', TR, .56, dict(seq=MAIOR)),
  ('w_sombra', 'w_farda', BA, .44, dict(bpm=92)), ('w_farda', 'w_liga', TR, .44, {}), ('j_nemfo', 'j_explode', TR, .42, {}), ('j_explode', 'j_desculpa', tens, .38, {}), ('j_desculpa', 'w_super', TR, .50, {}), ('w_super', 'w_morreu', BA, .60, dict(bpm=140)), ('w_morreu', 'z_sexta', TR, .54, dict(seq=('Am', 'Dm', 'F', 'E7'), bpm=60)),
  ('z_sexta', 'k_proibido', TR, .42, dict(mel=0)), ('k_proibido', 'k_calor', BA, .52, dict(bpm=128)), ('k_calor', 'z_cai', tens, .40, dict(i=24)), ('z_cai', None, TR, .60, dict(seq=('Am', 'F', 'C', 'G'), bpm=60))): usa(f, P[a], P[b] if b else FIM + .3, g, .12 if f is BA else .5, .25, **k)
cama(corta(M['pagode'], 27, Z['m_filme'] - P['m_filme'] + .2), P['m_filme'], Z['m_filme'], .40, .02, .02); cama(corta(M['pagode'], 31, P['m_entra'] + .75 - P['m_lava']), P['m_lava'], P['m_entra'] + .55, .40, .02, .02); usa(B, FIM, D, .62, .3, 1.8, bpm=100, seq=DOCE)
# ---- efeitos
S = {k: nor(le(f'v3/som/fx_{k}.mp3')) for k in ('porta', 'chute', 'queda', 'povo', 'passos', 'arranca', 'carro', 'vidro', 'sirene', 'tijolo')}
q, c, v_, tj, ar, pa, po = ini(S['queda']), ini(S['chute']), ini(S['vidro'], .15), ini(S['tijolo']), ini(S['arranca'], .12), S['passos'], ini(S['porta'], .5)
def tiro(k=0, longe=0.):  # estalo, corpo grave e eco do morro
    n = int(1.5 * SR); t = np.arange(n) / SR; r = np.random.default_rng(50 + k); x = r.normal(size=n); y = flt(x * np.exp(-t * 95), 'band', [900, 9000]) * 1.5 + flt(x * np.exp(-t * 26), 'low', 420) * 2.6 + np.sin(2 * np.pi * (95 * t + 1.6 * (1 - np.exp(-t * 40)))) * np.exp(-t * 24) * .7; e = np.zeros(n)
    for d, g in ((.11, .20), (.19, .15), (.31, .10), (.47, .07)): i = int(d * SR); e[i:] += flt(y, 'low', 1500)[:n - i] * g
    y = y * (1 - longe) + e * (1 + longe * 2)
    return est(nor(flt(y, 'low', 2200) if longe else y))
TI, TL_ = [tiro(k) for k in range(4)], [tiro(k + 9, .85) for k in range(4)]
def zum(d=.3, a=500, b=2600): t = np.linspace(0, 1, int(d * SR)); return nor(flt(rng.normal(size=(len(t), 2)), 'band', [a, b])) * (np.sin(np.pi * t) ** 2)[:, None]
def tapa(a=70, b=(700, 5000), n=.07): n = int(n * SR); return nor(flt(rng.normal(size=(n, 2)) * np.exp(-np.arange(n) / SR * a)[:, None], 'band', list(b)))
def bip(b, t0, f, d, g): n = int(d * SR); y = np.sin(2 * np.pi * f * np.arange(n) / SR) * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / 300); poe(b, t0, est(y), g)
def ding(t0, g=.10):
    n = int(.5 * SR); t = np.arange(n) / SR; poe(fx, t0, est(sum(np.sin(2 * np.pi * f * np.clip(t - d, 0, 9)) * np.exp(-np.clip(t - d, 0, 9) * 12) * (t >= d) for f, d in ((880, 0), (1320, .09)))), g)
grave = flt(c, 'low', 170); chu = lambda d, k, f: nor(flt(rng.normal(size=(int(d * SR), 2)), k, f))
def pancada(b, t, g=1.): poe(b, t, c, g); poe(b, t, grave, g * .8)
def tombo(t, g=.7): poe(fx, t, q[:int(1.3 * SR)], g)
def ambiente(cond, som, g, x=.3):
    i = 0
    while i < len(PL):
        if cond(PL[i]):
            j = i
            while j + 1 < len(PL) and cond(PL[j + 1]): j += 1
            a, e = PL[i]['t'], PL[j]['t'] + PL[j]['d']; poe(fx, a, corta(laco(som, e - a + .1), 0, e - a, min(x, .3), min(x, .3)), g); i = j
        i += 1
tt = np.arange(12 * SR) / SR; mar = chu(12, 'band', [180, 1500]) * (.35 + .65 * np.sin(np.pi * tt / 6) ** 4)[:, None]; grilo = est(np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 17 * tt) > .2) * (np.sin(2 * np.pi * .8 * tt) > 0)); grilo = flt(grilo, 'band', [3600, 5200]); vento = chu(12, 'low', 260) * (.6 + .4 * np.sin(2 * np.pi * tt / 6))[:, None]
pas = np.zeros((12 * SR, 2))  # passarinhos
for t0 in rng.uniform(0, 11.3, 22):
    n = int(.13 * SR); t = np.arange(n) / SR; f = rng.uniform(2600, 4200); y = np.sin(2 * np.pi * (f * t + rng.uniform(-3500, 3500) * t * t)) * np.sin(np.pi * t / .13) ** 2
    for r in range(rng.integers(1, 4)): poe(pas, t0 + .16 * r, est(y), rng.uniform(.3, 1), rng.uniform(-.7, .7))
L = lambda *k: (lambda p: any(p['l'].startswith(x) for x in k))
ambiente(L('orla', 'forte'), mar, .085); ambiente(L('orla:dia', 'orla:tarde', 'viaduto'), flt(S['carro'], 'low', 380), .12); ambiente(L('patio'), S['povo'], .16); ambiente(L('boteco', 'batalhao', 'forte'), flt(S['povo'], 'low', 1400), .07); ambiente(L('casa:noite', 'orla:noite', 'viela:noite', 'boteco:noite'), grilo, .016)
ambiente(L('casa:dentro', 'viela:dia', 'viela:tarde', 'viela:aurora', 'orla:aurora', 'curso', 'cemiterio', 'patio', 'casa:noite_'), pas, .035); ambiente(L('casa', 'mansao', 'quartof', 'hospital'), vento, .05); ambiente(L('blindado'), flt(S['carro'], 'low', 260), .55); ambiente(L('cemiterio', 'viela'), vento, .07)
ambiente(lambda p: p['id'] == 'v_volta', S['carro'], .20)
for p in PL:  # passos, tiros, estrelas, dinheiro
    t, d, cl = p['t'], p['d'], p['clipes']
    if '09_01' in cl and p['id'] != 'v_porrada': poe(fx, t, corta(laco(corta(pa, .1, 2.6), d), 0, d, .02, .1), .42)
    elif '35_01' in cl:
        for k, u in enumerate(np.arange(.12, min(d, 1.2 if p['id'] in ('m_entra', 'i_grito', 'i_maluco', 'i_zunido') else 9), .52)): poe(fx, t + u, flt(corta(ini(pa), 0, .16, .002, .1), 'low', 2600), .26, .12 * (-1) ** k)
    e = 1 / .62 if p['id'] == 'z_cai' else 1
    for k, u in enumerate(p['tiros']): poe(fx, t + u * e, TI[k % 4], .62 if len(p['tiros']) > 2 else .95, .15 * (-1) ** k)
    ant = 0
    for u, n in p.get('est') or []:
        if n and u > .02: ding(t + u, .07)
    for u, n in p.get('din') or []:
        if u > .02:
            for k in range(3): bip(fx, t + u + .05 * k, (1318, 1568, 2093)[k], .06, .05)
    if p['placa']: poe(fx, t + .02, zum(.28, 400, 2400), .18)
def longe(i, L_, g=.30):
    for k, u in enumerate(L_): poe(fx, P[i] + u, TL_[k % 4], g, .5 * (-1) ** k)
def cada(ids, f):
    for i in ids:
        if i not in P: print('som sem plano', i); continue
        f(P[i], Z[i])
for i, L_, g in (('m_sobe', (.35, .5, .62, 1.1, 1.3, 1.42, 1.75), .42), ('y_sobe', (.5, .65, 1.2), .30), ('m_mansao', (.6, .8, 1.9, 3.4), .18), ('m_trancada', (.4, .55), .15), ('m_assusta', (.5, .65, 1.9), .2), ('w_super', (.4, .55, 1.6, 1.75, 2.9, 3.05, 3.9, 5.2, 5.4), .35), ('j_favor', (.6, .75), .2), ('k_subi', (.3, .45, 1.2, 1.35, 2.2), .4), ('k_correm', (.4, .55, 1.3), .4), ('z_procura', (.7, .85, 1.9, 2.02, 4.1), .28), ('z_sexta', (1.6, 1.75), .12), ('y_trava', (.5, .95, 1.5), .5), ('g_fica', (.3, 1.1), .5), ('m_capeta', (.6, .75, 2.2, 2.35), .35), ('f_quarentaeum', (1.2, 1.35, 3.6, 5.1, 5.25), .16), ('m_sombra', (2.2, 2.35), .12)): longe(i, [u for u in L_ if u < Z[i] - P[i]], g)
for i, L_ in (('y_trava', (.5, .95, 1.5)), ('m_tiroteio', (.5, 1.2)), ('w_super', (.5, 1.4, 2.0, 2.9)), ('g_fica', (.3, 1.1))):
    for u in L_: poe(fx, P[i] + u, tj[:int(.5 * SR)], .32); poe(fx, P[i] + u - .1, zum(.16, 2500, 8000), .16)
for u in (.7, .85, 1.0): poe(fx, P['i_enche'] + u, TI[int(u * 20) % 4], 1.15)
n = int(1.3 * SR); poe(fx, P['i_enche'] + 1.05, est(np.sin(2 * np.pi * 3900 * np.arange(n) / SR) * np.linspace(1, 0, n) ** 1.5), .06)  # zumbido
t0 = P['v_porrada'] + .60; poe(fx, t0 - .2, zum(.24), .4); pancada(fx, t0, .95); poe(fx, t0 + .5, tj[:int(.6 * SR)], .35); tombo(P['v_porrada'] + 1.5, .6)
poe(fx, P['v_assalto'], zum(.3), .2); poe(fx, P['p_abraco'] + .3, tapa(50, (150, 1400), .1), .22); poe(fx, P['i_mae'] - .1, tapa(50, (150, 1400), .1), .1)
cada(('f_agarra',), lambda a, b: (poe(fx, a + .30, tapa(), .55), poe(fx, a + .30, grave, .35)))
for i, u, g in (('y_babá', .35, .4), ('y_fechado', .28, .4), ('w_vai', .3, .25), ('i_outra', .4, .22)): poe(fx, P[i] + u, tapa(60, (200, 2600), .08), g)
chuta = Z['m_porta'] - P['m_porta']; poe(fx, P['m_porta'] + 1.5, zum(.22), .3); pancada(fx, P['m_porta'] + 1.72, 1.); poe(fx, P['m_porta'] + 1.74, tj, .55); poe(fx, P['i_zunido'] + .02, po[:int(.6 * SR)], .6)
poe(fx, P['i_grito'] + .4, tapa(40, (120, 1800), .12), .5); poe(fx, P['i_grito'] + .4, grave, .5); pancada(fx, P['i_parede'] + .05, .7); poe(fx, P['i_sacola'] + .48, tapa(30, (120, 2400), .16), .6); poe(fx, P['i_sacola'] + .48, grave, .5); poe(fx, P['i_jornal'], zum(.35, 700, 4000), .3)
for u in (.6, 1.8, 3.0): poe(fx, P['i_lama'] + u, flt(q, 'low', 700)[:int(.5 * SR)], .22)
poe(fx, P['k_calor'] + .10, TI[2], .95); poe(fx, P['k_calor'] + .10, grave, .8); tombo(P['z_cai'] + 1.95, .75); poe(fx, P['v_volta'], corta(ar, 0, 1.6, .01, 1), .12); poe(fx, P['l_taxi'], corta(ar, 0, 2.6, .01, 1.4), .24); poe(fx, P['p_vai'] + 1.6, corta(ar, 0, 2.6, .05, 1.4), .22); poe(fx, P['m_caveirao'], corta(flt(S['carro'], 'low', 420), 0, min(8, Z['m_caveirao'] - P['m_caveirao']), .3, .5), .7)
poe(fx, P['p_titulo'] + .02, c, .55); poe(fx, P['p_titulo'] + .02, grave, .7)
def zap(a, b):
    for u in (.12, 1.1): bip(fx, a + u, 1175, .07, .10); bip(fx, a + u + .08, 1568, .12, .10)
cada(('l_zap', 'd_zapzap'), zap)
def fone(a, b):
    for u in (0, .09): bip(fx, a + u, 780, .05, .06)
cada(('f_toca', 'w_liga', 'w_morreu'), fone)
def monitor(a, b):
    for u in np.arange(.15, b - a - .1, 1.05): bip(fx, a + u, 1046, .08, .045)
cada(('b_hcpm', 'p_doutor', 'p_clinica', 'f_viva', 'y_cama', 'i_operou', 'i_mae'), monitor)
poe(fx, P['z_porque'], est(np.sin(2 * np.pi * 1046 * np.arange(int(3.2 * SR)) / SR) * np.linspace(1, .0, int(3.2 * SR))), .045)
for i, g in (('s_remedio', .25), ('f_vazio', .22)):
    for u in np.arange(.35, 1.6, .13): poe(fx, P[i] + u, tapa(150, (2500, 8000), .03), g * rng.uniform(.5, 1))
si = flt(S['sirene'], 'low', 1800); poe(fx, P['w_sombra'], corta(si, 0, 3, .8, .8), .06); poe(fx, P['y_flagra'], corta(si, 0, 2.6, .8, .8), .05)
for u in np.arange(0, 5.6, .86): h = 1 + .12 * u; poe(fx, P['z_perdoa'] + u * h, flt(grave, 'low', 95)[:int(.25 * SR)], .5 * (1 - u / 7)); poe(fx, P['z_perdoa'] + u * h + .2, flt(grave, 'low', 95)[:int(.25 * SR)], .32 * (1 - u / 7))
# ---- soma, partes e volume
def soma(vz, pi, ms, fx):
    e = np.abs(vz + pi).max(1); n = int(.18 * SR); e = np.convolve(e, np.ones(n, np.float32) / n, 'same'); du = 1 - .52 * np.clip(e * 7, 0, 1); return vz + pi + ms * du[:, None] * .50 + fx * (.6 + .4 * du[:, None]) * .8
y = soma(vz, pi, ms, fx); r = lambda b: round(float(np.sqrt((b ** 2).mean())), 3); print('voz', r(vz), 'mus', r(ms * .5), 'fx', r(fx), 'pico', round(float(np.abs(y).max()), 2))
def grava(f, y):
    wavfile.write(f + '_.wav', SR, np.clip(np.tanh(y * .9) * 30000, -32767, 32767).astype(np.int16)); o = subprocess.run(['ffmpeg', '-i', f + '_.wav', '-af', 'loudnorm=I=-14:TP=-1.2:LRA=11:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr; m = json.loads(o[o.rindex('{'):o.rindex('}') + 1])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f + '_.wav', '-af', f"loudnorm=I=-14:TP=-1.2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']},aresample={SR}", '-ar', str(SR), f + '.wav'], check=True); os.remove(f + '_.wav'); print(f, m['input_i'], '->', -14, round(len(y) / SR, 3))
from concurrent.futures import ThreadPoolExecutor
SA = [('build/lab/bem', y)]; bum = np.zeros((int(3.2 * SR), 2)); poe(bum, 0, est(surdo(46, 1.2)), .9); poe(bum, 0, c, .35)
for k, p in enumerate(T['PARTES']):
    n = len(p['flash']); g = np.zeros((int(HK * SR), 2), np.float32); m = nor(batuque(HK + .1, bpm=60 * n * 2 / HK if n < 5 else 140))[:len(g)]; g += corta(m, 0, HK, .005, .12) * .34
    for i in range(n): u = i * HK / n; poe(g, u, c, .5); poe(g, u, est(surdo(50, .8)), .55); u and poe(g, u - .16, zum(.2), .22)
    a, b = int(p['a'] * SR), int(p['b'] * SR); m = y[a:b].copy(); f = np.zeros((int(FI * SR), 2), np.float32); poe(f, 0, bum, .75); ev = [(.25 + .11 * i, corda(x, 2.4, .5), .6, -.2 + .1 * i) for i, x in enumerate(('A2', 'E3', 'A3', 'C4', 'E4') if k < 9 else ('C3', 'G3', 'C4', 'E4', 'G4'))] + [(1.35, corda('G#4' if k < 9 else 'C5', 1.5, .3), .5, .2)]; f += corta(nor(toca(ev, FI)), 0, FI, .01, .5) * .42
    w = int(.02 * SR); m[-w:] *= np.linspace(1, 0, w)[:, None]; x = np.zeros((round(p['dx'] * SR), 2), np.float32)
    if p['dx']:  # contexto: voz na frente, batida baixinha e uma virada em cada cena
        z = np.zeros_like(x); v = wavfile.read(f'v3/bem/voz/x{k + 1:02d}.wav')[1].astype(np.float32) / 32768; h = SR // 20; v *= .147 / np.percentile([np.sqrt((v[i:i + h] ** 2).mean()) for i in range(0, len(v) - h, h)], 80); v = np.where(np.abs(v) > .7, np.sign(v) * (.7 + .25 * np.tanh((np.abs(v) - .7) / .25)), v); poe(z, .10, est(v), 1.); mu = nor(batuque(p['dx'] + .1, bpm=92))[:len(x)]; poe(x, 0, corta(mu, 0, p['dx'], .05, .25)[:len(x)], .10)
        for q in p['x']['flash'][1:]: poe(x, max(0, q[2] - .14), zum(.18), .12)
        x += z
    SA.append((f'build/lab/bem_p{k + 1:02d}', np.r_[g, x, m, f]))
with ThreadPoolExecutor(2) as ex: list(ex.map(lambda x: grava(*x), SA))
