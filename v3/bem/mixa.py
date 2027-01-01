"""Som do filme e das partes: python3 v3/bem/mixa.py  (antes: node v3/bem/tempos.mjs). Sai build/lab/bem.wav e build/lab/bem_pNN.wav.
Músicas: v3/som/bem_*.mp3 (ElevenLabs). Mar, tiros e chuva de bala são sintetizados aqui.
Regra: a voz manda. Música uns 20 dB abaixo da fala e uns 13 nas pausas; o fim do programa mede fala por fala e acusa a que ficar com menos de 18."""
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
def surdo(f=62, d=.55): t = np.arange(int(d * SR)) / SR; return nor(np.sin(2 * np.pi * (f * t + 9 * (1 - np.exp(-t * 26)) / 26 * 4)) * np.exp(-t * 7) + .12 * rng.normal(size=len(t)) * np.exp(-t * 90))
# ---- faixas
vz, fx, am, ms, pi = (np.zeros((N, 2), np.float32) for _ in range(5)); FA = []
for f in T['F']:
    v = J[f['id']]; t = f['t']; w = f"v3/bem/voz/{f['id']}.wav"
    if not v.get('ok') or not os.path.exists(w): continue  # fala ainda provisória: fica muda
    y = le(w)
    for a, b in v.get('pi', []): i, j = int(a * SR), int(b * SR); y[i:j] = 0; n = j - i; s = np.sin(2 * np.pi * 1000 * np.arange(n) / SR); r = int(.006 * SR); s[:r] *= np.linspace(0, 1, r); s[-r:] *= np.linspace(1, 0, r); poe(pi, t + a, est(s), .22)
    if f.get('tel'): y = np.tanh(nor(flt(y, 'band', [380, 3000])) * 1.6) * .7
    h = SR // 20; r = np.percentile([np.sqrt((y[i:i + h] ** 2).mean()) for i in range(0, len(y) - h, h)], 80) or .16; y = y * np.clip(.16 / r, .4, 18) * (.92 if v['q'] == 'N' else 1)  # sussurro e grito chegam no mesmo volume
    y = flt(y, 'high', 75); FA.append((t, t + len(y) / SR, f['id'])); a = np.abs(y); poe(vz, t, np.where(a > .7, np.sign(y) * (.7 + .25 * np.tanh((a - .7) / .25)), y))
VOZ = .15; rms = lambda y: float(np.sqrt((y ** 2).mean()) + 1e-9)
def faixa(k):  # música com volume parelho do começo ao fim, medida como o ouvido ouve (sem contar o grave), sem a entrada e o fim
    y = le(f'v3/som/bem_{k}.mp3'); w = (flt(y, 'high', 150) ** 2).mean(1); n = 3 * SR; e = np.sqrt(np.convolve(w[::100], np.ones(n // 100) / (n // 100), 'same')) + 1e-6; m = np.median(e); g = np.interp(np.arange(len(y)), np.arange(len(e)) * 100, np.clip(m / e, .6, 1.8)); y = y * g[:, None] / m; y = y / max(1, rms(y) / 1.5)  # música de muito grave não entra mais forte
    u = np.flatnonzero(e > .35 * m); return y[u[0] * 100:max(u[0] * 100 + 30 * SR, min(u[-1] * 100, len(y) - 4 * SR))]
M = {k: faixa(k) for k in ('samba', 'bossa', 'triste', 'tensao', 'acao', 'tropa')}; M['pagode'] = (lambda y: y / rms(flt(y, 'high', 150)))(le('v3/som/pagode.mp3')); POS = {}
def trecho(k, d):  # cada entrada continua a música de onde ela parou, e começa num ataque
    y = M[k]; i = POS.get(k, 0)
    if i + 2 * SR > len(y): i = 0
    if i: h = SR // 50; w = np.array([rms(y[i + j * h:i + (j + 1) * h]) for j in range(70)]); i += max(0, int(np.argmax(np.diff(w))) * h)
    r = np.r_[y[i:], laco(y, d + 1)] if i + int(d * SR) > len(y) else y[i:]
    if i + int(d * SR) > len(y): c_ = len(y) - i; n = min(int(1.2 * SR), c_ // 2); z = laco(y, d + 1)[:int(d * SR)]; r = np.zeros((int(d * SR) + SR, 2)); u = y[i:].copy(); u[-n:] *= np.linspace(1, 0, n)[:, None]; r[:min(c_, len(r))] += u[:len(r)]; z = z[:max(0, len(r) - (c_ - n))].copy(); z[:n] *= np.linspace(0, 1, n)[:len(z), None]; r[c_ - n:c_ - n + len(z)] += z
    POS[k] = (i + int(d * SR)) % len(y); return r[:int(d * SR)]
def cama(y, a, b, g, fi=.6, fo=.9): poe(ms, a, corta(y, 0, b - a, fi, fo), g)
# trilha: (primeiro plano, música, volume). Cada uma vai até a seguinte; None = silêncio de propósito
TRI = [('p_marcha', 'samba', 1), ('p_naoficou', 'triste', 1), ('b_familia', 'samba', 1), ('p_blitz', 'tropa', .8), ('p_pensa', 'triste', 1), ('v_berro', 'samba', 1), ('v_viaduto', 'tensao', 1), ('v_assalto', 'acao', 1.1), ('c_rjtv', 'tensao', .9), ('v_moca', 'bossa', .9), ('v_bronca', 'samba', 1), ('c_sonha', 'bossa', .9),
  ('l_pula', 'samba', 1), ('l_chega', 'bossa', .9), ('d_deprimido', 'samba', .9), ('d_perplexa', 'bossa', .9), ('s_conta', 'samba', .9), ('s_remedio', 'triste', 1), ('e_noivado', 'samba', 1), ('e_espelho', 'bossa', 1), ('e_cobriu', 'triste', 1), ('f_agarra', 'tensao', 1.1), ('f_marca', 'triste', 1.05), ('f_companheiros', 'samba', 1), ('f_toca', 'tensao', 1), ('f_viva', 'triste', 1),
  ('f_quarentaeum', 'tropa', 1), ('g_barricada', 'acao', 1.1), ('y_trava', 'tensao', 1.1), ('y_vai', 'acao', 1.1), ('y_flagra', 'tensao', .9), ('y_conta', 'triste', 1), ('m_frio', 'tropa', 1), ('m_filme', None, 0), ('m_coronel', 'tensao', .9), ('m_vontade', None, 0), ('m_ferrugem', 'tropa', 1), ('m_sangue', 'tensao', 1), ('m_sobe', 'acao', 1.15), ('m_mansao', 'tensao', 1.1),
  ('i_larga', 'triste', .9), ('i_zunido', None, 0), ('i_grito', 'tensao', 1), ('i_sacola', 'triste', 1.05), ('i_lama', 'tropa', 1), ('i_nada', 'bossa', .9), ('w_sombra', 'tropa', .9), ('w_farda', 'triste', .9), ('w_liga', None, 0), ('j_nemfo', 'triste', .9), ('j_explode', 'tensao', 1), ('j_desculpa', 'triste', 1), ('w_super', 'acao', 1.1), ('w_morreu', 'triste', 1.05), ('k_proibido', 'acao', 1.1), ('k_calor', 'tensao', 1.1), ('z_cai', 'triste', 1.15)]
for (a, k, g), (b, *_) in zip(TRI, TRI[1:] + [(None,)]):
    if k: e = P[b] if b else FIM + .3; cama(trecho(k, e + .45 - P[a]), P[a], e + .45, g)
cama(M['pagode'][27 * SR:], P['m_filme'], Z['m_filme'], 1, .02, .02); cama(M['pagode'][31 * SR:], P['m_lava'], P['m_entra'] + .55, 1, .02, .02); cama(trecho('bossa', D - FIM), FIM, D, 1.2, .5, 1.8)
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
            a, e = PL[i]['t'], PL[j]['t'] + PL[j]['d']; poe(am, a, corta(laco(som, e - a + .1), 0, e - a, min(x, .3), min(x, .3)), g); i = j
        i += 1
tt = np.arange(12 * SR) / SR; mar = chu(12, 'band', [180, 1500]) * (.35 + .65 * np.sin(np.pi * tt / 6) ** 4)[:, None]; grilo = est(np.sin(2 * np.pi * 4300 * tt) * (np.sin(2 * np.pi * 17 * tt) > .2) * (np.sin(2 * np.pi * .8 * tt) > 0)); grilo = flt(grilo, 'band', [3600, 5200]); vento = chu(12, 'low', 260) * (.6 + .4 * np.sin(2 * np.pi * tt / 6))[:, None]
pas = np.zeros((12 * SR, 2))  # passarinhos
for t0 in rng.uniform(0, 11.3, 22):
    n = int(.13 * SR); t = np.arange(n) / SR; f = rng.uniform(2600, 4200); y = np.sin(2 * np.pi * (f * t + rng.uniform(-3500, 3500) * t * t)) * np.sin(np.pi * t / .13) ** 2
    for r in range(rng.integers(1, 4)): poe(pas, t0 + .16 * r, est(y), rng.uniform(.3, 1), rng.uniform(-.7, .7))
L = lambda *k: (lambda p: any(p['l'].startswith(x) for x in k))
ambiente(L('orla', 'forte'), mar, .085); ambiente(L('orla:dia', 'orla:tarde', 'viaduto'), flt(S['carro'], 'low', 380), .12); ambiente(L('patio'), S['povo'], .16); ambiente(L('boteco', 'batalhao', 'forte'), flt(S['povo'], 'low', 1400), .07); ambiente(L('casa:noite', 'orla:noite', 'viela:noite', 'boteco:noite'), grilo, .016)
ambiente(L('casa:dentro', 'viela:dia', 'viela:tarde', 'viela:aurora', 'orla:aurora', 'curso', 'cemiterio', 'patio', 'casa:noite_'), pas, .035); ambiente(L('casa', 'mansao', 'quartof', 'hospital'), vento, .05); ambiente(L('blindado'), flt(S['carro'], 'low', 260), .30); ambiente(L('cemiterio', 'viela'), vento, .07)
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
def fala(v, antes=.25, junta=1.1, depois=.7):  # 1 = tem voz. Abre antes da fala, emenda pausa curta e volta devagar: a música não fica subindo e descendo a cada palavra
    h = SR // 100; n = len(v) // h; e = np.sqrt((v[:n * h] ** 2).mean(1).reshape(n, h).mean(1)) > .006; i = np.flatnonzero(e); o = np.zeros(n + 1)
    for a, b in zip(i, np.r_[i[1:], i[-1:]]):
        if b - a < junta * 100: o[a:b + 1] = 1
    for j in np.flatnonzero(np.diff(o) > 0): u = max(0, j - int(antes * 100)); o[u:j + 1] = np.maximum(o[u:j + 1], np.linspace(0, 1, j + 1 - u))
    for j in np.flatnonzero(np.diff(o) < 0):
        if o[j] == 1: k = o[j + 1:j + 1 + int(depois * 100)]; k[:] = np.maximum(k, np.linspace(1, 0, int(depois * 100))[:len(k)])
    return np.interp(np.arange(len(v)), np.arange(n + 1) * h, o)[:, None].astype(np.float32)
db = lambda x: 10 ** (x / 20)
def musica(m, d, baixo=-21, alto=-13.5): return (m - (.45 * flt(m, 'band', [900, 4200]) + .6 * flt(m, 'low', 110)) * d) * VOZ * db(alto + (baixo - alto) * d)  # com voz: mais baixa e com um vão onde a voz mora
d = fala(vz + pi); MU = musica(ms, d); FX = fx * .8 * (1 - .45 * d); AM = am * .7 * (1 - .5 * d)
def trava(T_, lim):  # fala por fala: o que passar do limite abaixa, com entrada e saída suaves
    h = SR // 100; c_ = np.ones(N // h + 2)
    for a, b, _ in FA:
        i, j = int(a * SR), int(b * SR); q_ = rms(sum(x[i:j] for x in T_)) / (rms(vz[i:j] + pi[i:j]) * db(lim))
        if q_ > 1: u, w = int(a * 100), int(b * 100) + 1; c_[u:w] = np.minimum(c_[u:w], max(.3, 1 / q_))
    k = 30; m = np.array([c_[max(0, i - k):i + k + 1].min() for i in range(len(c_))]); m = np.convolve(np.pad(m, k // 2, 'edge'), np.ones(k + 1) / (k + 1), 'valid'); g = np.interp(np.arange(N), np.arange(len(m)) * h, m)[:, None].astype(np.float32)
    for x in T_: x *= g
trava([MU], -18.5); trava([FX, AM], -12)
y = vz + pi + MU + FX + AM; L_ = sorted((round(20 * np.log10(rms(vz[int(a * SR):int(b * SR)] + pi[int(a * SR):int(b * SR)]) / rms(MU[int(a * SR):int(b * SR)])), 1), round(20 * np.log10(rms(vz[int(a * SR):int(b * SR)] + pi[int(a * SR):int(b * SR)]) / rms((FX + AM)[int(a * SR):int(b * SR)])), 1), i) for a, b, i in FA); q_ = np.array([l[:2] for l in L_])
print('voz acima da música, em dB: pior, meio, melhor', np.percentile(q_[:, 0], [0, 50, 100]).round(1), '| acima dos efeitos', np.percentile(q_[:, 1], [0, 50, 100]).round(1)); print('piores', L_[:6]); [print('MÚSICA ALTA', l) for l in L_ if l[0] < 18]
def grava(f, y):  # volume final reto, sem compressor que levante a música nas pausas; só um limitador no pico
    wavfile.write(f + '_.wav', SR, y.astype(np.float32)); g = 0
    med = lambda af: json.loads((lambda o: o[o.rindex('{'):o.rindex('}') + 1])(subprocess.run(['ffmpeg', '-i', f + '_.wav', '-af', af + 'loudnorm=print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr)); af = lambda: f'volume={g:.2f}dB,aresample=176400,alimiter=limit=0.84:attack=4:release=60:level=disabled,aresample={SR},'
    g = -14 - float(med('')['input_i']); g += -14 - float(med(af())['input_i']); m = med(af())
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', f + '_.wav', '-af', af()[:-1], '-ar', str(SR), '-c:a', 'pcm_s16le', f + '.wav'], check=True); os.remove(f + '_.wav'); print(f, 'volume', m['input_i'], 'pico', m['input_tp'], 'ganho', round(g, 1), 'segundos', round(len(y) / SR, 3))
from concurrent.futures import ThreadPoolExecutor
SA = [('build/lab/bem', y)]; bum = np.zeros((int(3.2 * SR), 2)); poe(bum, 0, est(surdo(46, 1.2)), .9); poe(bum, 0, c, .35)
for k, p in enumerate(T['PARTES']):
    n = len(p['flash']); g = np.zeros((int(HK * SR), 2), np.float32); g += corta(M['acao'][int((6 + k * 4.3) % 100 * SR):], 0, HK, .005, .12) * VOZ * .55
    for i in range(n): u = i * HK / n; poe(g, u, c, .5); poe(g, u, est(surdo(50, .8)), .55); u and poe(g, u - .16, zum(.2), .22)
    a, b = int(p['a'] * SR), int(p['b'] * SR); m = y[a:b].copy(); f = np.zeros((int(FI * SR), 2), np.float32); poe(f, 0, bum, .75); f += corta(M['tensao' if k < 20 else 'triste'][int((8 + k * 5.1) % 100 * SR):], 0, FI, .25, .9) * VOZ * .55
    w = int(.02 * SR); m[-w:] *= np.linspace(1, 0, w)[:, None]; x = np.zeros((round(p['dx'] * SR), 2), np.float32)
    if p['dx']:  # contexto: voz na frente, batida baixinha e uma virada em cada cena
        z = np.zeros_like(x); v = wavfile.read(f'v3/bem/voz/x{k + 1:02d}.wav')[1].astype(np.float32) / 32768; h = SR // 20; v *= .147 / np.percentile([np.sqrt((v[i:i + h] ** 2).mean()) for i in range(0, len(v) - h, h)], 80); v = np.where(np.abs(v) > .7, np.sign(v) * (.7 + .25 * np.tanh((np.abs(v) - .7) / .25)), v); poe(z, .10, est(v), 1.); mu = corta(M['tropa'][10 * SR:], 0, p['dx'], .05, .25)[:len(x)]; poe(x, 0, musica(mu, np.ones((len(mu), 1))), 1)
        for q in p['x']['flash'][1:]: poe(x, max(0, q[2] - .14), zum(.18), .12)
        x += z
    SA.append((f'build/lab/bem_p{k + 1:02d}', np.r_[g, x, m, f]))
with ThreadPoolExecutor(2) as ex: list(ex.map(lambda x: grava(*x), SA))
