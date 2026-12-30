"""Mixagem do filme: python3 v3/mixa.py tempos.json saida.wav (tempos.json sai de v3/tempos.mjs)"""
import subprocess, sys, json, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 44100; T = json.load(open(sys.argv[1])); J = json.load(open('v3/voz/falas.json')); PL = T['PL']; FIM = T['fim']; D = T['dur']; N = int(D * SR)
P = {p['id']: p['t'] for p in PL}; E = {p['id']: p['t'] + p['d'] for p in PL}; P['fim'] = FIM
le = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
vz, fx, ms, pi = (np.zeros((N, 2), np.float32) for _ in range(4)); rng = np.random.default_rng(4)
def poe(b, t, y, g=1., pan=0.):
    i = int(t * SR); y = y[:max(0, N - i)]; b[i:i + len(y)] += y * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])
def corta(y, a, d, fi=.01, fo=.08):
    y = y[int(a * SR):int((a + d) * SR)].copy(); n, m = min(len(y), int(fi * SR)), min(len(y), int(fo * SR)); y[:n] *= np.linspace(0, 1, n)[:, None]; y[len(y) - m:] *= np.linspace(1, 0, m)[:, None]; return y
flt = lambda y, k, f: sosfilt(butter(2, np.array(f) / (SR / 2), k, output='sos'), y, axis=0)
nor = lambda y: y / np.abs(y).max()
ini = lambda y, l=.25: y[max(0, int(np.argmax(np.abs(y).max(1) > l * np.abs(y).max())) - 200):]
def laco(y, a, b, d, x=.5):  # repete o trecho a–b com emenda cruzada até durar d
    o = np.zeros((int((d + b) * SR), 2)); t = 0; k = b - a - x
    while t < d: s = corta(y, a, b - a, x if t else .01, x); i = int(t * SR); s = s[:len(o) - i]; o[i:i + len(s)] += s; t += k
    return o[:int(d * SR)]
# ---- vozes e o "piii"
for f in T['F']:
    v = J[f['id']]; t = P[f['em'][0]] + f['em'][1]; y = le(f"v3/voz/{f['id']}.wav")
    for a, b in v.get('pi', []):
        i, j = int(max(0, a - .02) * SR), min(len(y), int((b + .02) * SR)); y[i:j] = 0; n = int((b - a + .02) * SR); s = np.sin(2 * np.pi * 1000 * np.arange(n) / SR); r = int(.006 * SR); s[:r] *= np.linspace(0, 1, r); s[-r:] *= np.linspace(1, 0, r); poe(pi, t + a - .01, np.c_[s, s], .30)
    if f['id'] == 'calma': y = nor(flt(y, 'band', [280, 3600])) * .8
    k = np.abs(y).max(1) > .02; r = np.sqrt((y[k] ** 2).mean()) if k.any() else .17; poe(vz, t, y, np.clip(.17 / r, .6, 1.5))
# ---- músicas
M = {k: nor(le(f'v3/som/{k}.mp3')) for k in ('groove', 'tensa', 'musica', 'pagode')}
def cama(k, a, b, g, i=0., j=None, fi=.6, fo=1., f=None):
    y = laco(M[k], i, j or len(M[k]) / SR - .5, b - a + .3)
    if f: y = flt(y, *f)
    poe(ms, a, corta(y, 0, b - a, fi, fo), g)
cama('groove', 0, P['beco'], .50, 0, 71, .3, 1.5)
cama('tensa', P['esquina'] + 1.5, P['lotado'] + .3, .42, 14.5, 54, 1.5, .8)
cama('groove', P['lotado'] + .2, P['patroa'], .40, 24, 71, .8, .15); cama('groove', P['sujou'] + 1.9, P['evaporou'] + 1.0, .55, 0, 71, .05, 1.2)
cama('musica', P['chegamos'], P['barracas'], .62, 13, 20.6, 1.5, 1.5, ('low', 260)); cama('groove', P['oi'], P['treco'] + 2.3, .30, 48, 71, 1.2, .1)
cama('tensa', P['matei'], P['arrasto'] + .8, .42, 14.5, 54, .4, 1.2)
for a, b, g in (('arrasto', 'fuga', .45),): cama('musica', P[a], P[b], g, 13, 20.6, .6, .1, ('low', 260))
a = P['fuga']; cama('musica', a, a + 21, .60, 12.5, 33.5, .003, .3); cama('musica', a + 20.8, P['homem'] + 2.4, .52, 12.5, 32, .25, .1); poe(ms, P['homem'] + 2.4, corta(M['musica'], 31.6, 2.4, .003, .6), .6)
cama('musica', P['pezinho'], P['cinco'] + 1.2, .50, 12.5, 33, .4, 2.6)
cama('pagode', P['ligacao'] + 1.55, P['arranca'], .26, 28, 45, .02, .3, ('band', [220, 5200])); cama('pagode', P['arranca'] + 1.6, P['mato'], .46, 27, 55, 1, .1); cama('pagode', P['cachorro'], P['corrida2'] + .3, .34, 0, 55, .3, .2)
cama('tensa', P['corrida2'] + .5, P['brinca'], .46, 14.5, 54, 1, .02); cama('pagode', P['brinca'] + .05, P['pulamuro'] + 2.6, .40, 27, 55, .02, 1)
cama('groove', P['paisoc'], P['carona'], .16, 48, 71, 1.5, 1.5, ('low', 700)); cama('groove', P['carona'], FIM + .1, .34, 0, 71, 1.5, .8); cama('pagode', FIM + .1, D, .62, 27, 55, .02, 1.6)
# ---- efeitos
S = {k: nor(le(f'v3/som/fx_{k}.mp3')) for k in ('porta', 'chute', 'queda', 'povo', 'passos', 'sufoco', 'arranca', 'carro', 'vidro', 'sirene', 'tijolo')}
def onde(cond, k, g, a=.3, x=.35):  # ambiente contínuo enquanto os planos seguidos atendem à condição
    i = 0
    while i < len(PL):
        if cond(PL[i]):
            j = i
            while j + 1 < len(PL) and cond(PL[j + 1]): j += 1
            t, e = PL[i]['t'], PL[j]['t'] + PL[j]['d']; poe(fx, t, corta(laco(k, a, len(k) / SR - .2, e - t + .1), 0, e - t, min(x, .3), min(x, .3)), g); i = j
        i += 1
onde(lambda p: p['l'] == 'rave', S['povo'], .12); onde(lambda p: p['l'] == 'estac', flt(S['povo'], 'low', 900), .10); onde(lambda p: p['l'] == 'tenda', flt(S['povo'], 'low', 500), .10)
PARADO = {'trafico', 'cesvao', 'chama', 'lotado', 'relaxa', 'pula', 'nacara', 'beco', 'corrida2', 'fudeu2', 'brinca', 'grana', 'echave', 'paisoc', 'eagord', 'ligacao', 'gigante', 'chegamos', 'patroa'}
onde(lambda p: p['carro'] and p['id'] not in PARADO or p['id'] in ('sujou', 'sinais'), S['carro'], .20); onde(lambda p: p['id'] in ('lotado', 'relaxa', 'beco', 'trafico', 'chama', 'eagord', 'patroa'), flt(S['carro'], 'low', 220), .22)
tpico = lambda y: np.argmax(np.abs(y).max(1)) / SR
def zum(d=.3, a=500, b=2600): t = np.linspace(0, 1, int(d * SR)); y = flt(rng.normal(size=(len(t), 2)), 'band', [a, b]); return nor(y) * (np.sin(np.pi * t) ** 2)[:, None]
def tapa(d=70, b=(700, 5000), n=.07): n = int(n * SR); return nor(flt(rng.normal(size=(n, 2)) * np.exp(-np.arange(n) / SR * d)[:, None], 'band', list(b)))
def tecla(): return tapa(160, (1800, 8000), .03)
def ding(t0): n = int(.5 * SR); t = np.arange(n) / SR; y = sum(np.sin(2 * np.pi * f * np.clip(t - d, 0, 9)) * np.exp(-np.clip(t - d, 0, 9) * 12) * (t >= d) for f, d in ((880, 0), (1320, .09))); poe(fx, t0, np.c_[y, y], .13)
def bip(t0, f, d, g): n = int(d * SR); y = np.sin(2 * np.pi * f * np.arange(n) / SR) * np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / 300); poe(fx, t0, np.c_[y, y], g)
for p in PL:
    ant = None
    for t, n in p.get('est') or []:
        if n and t > .02 and p['id'] not in ('haha', 'esquenta', 'sequest'): ding(p['t'] + t)
q, c, v, pa, su = ini(S['queda']), ini(S['chute']), ini(S['vidro'], .15), S['passos'], S['sufoco']; tj, ar = ini(S['tijolo']), ini(S['arranca'], .12); po = S['porta']
def pancada(t, g=1., grave=.8, pan=0.): poe(fx, t, c, g, pan); poe(fx, t, flt(c, 'low', 180), grave, pan)
def tombo(t, g=.8, pan=0.): poe(fx, t, q[:int(1.3 * SR)], g, pan)
def bate(t, g=.4): poe(fx, t, corta(ini(po, .5), 0, .5, .003, .3), g)
for t in np.r_[np.arange(.15, 1.7, .11), np.arange(2.2, 3.3, .13)]: poe(fx, P['msn'] + t + rng.uniform(0, .04), tecla(), .16)
for i in ('irmao', 'eela'):
    for t in np.arange(.2, 1.4, .12): poe(fx, P[i] + (1.6 if i == 'eela' else 0) + t + rng.uniform(0, .04), tecla(), .15)
for i, L in (('msn', (1.7, 3.5)), ('aceitou', (.35,)), ('irmao', (.9, 1.7, 2.4))):
    for t in L: bip(P[i] + t, 1175, .07, .09); bip(P[i] + t + .08, 1568, .12, .09)
poe(fx, P['portao'] + 1.6, nor(flt(rng.normal(size=(int(1.6 * SR), 2)), 'band', [140, 700])) * (.6 + .4 * np.sin(np.arange(int(1.6 * SR)) / SR * 70))[:, None], .10); poe(fx, P['portao'] + 2.6, corta(S['carro'], 1, 3.2, .8, .5), .22)
for i in (0, 1): bate(P['viagem'] - .55 + .22 * i, .35)
for t in (.35, .92, 1.5, 2.06, 2.63, 3.2): poe(fx, P['gigante'] + t, flt(c, 'low', 150), .7)
bate(P['lotado'] + .1, .4); bate(P['pula'] + .1, .4)
poe(fx, P['patroa'] + .52, zum(.3), .3); poe(fx, P['patroa'] + .95, tj, .9); poe(fx, P['patroa'] + .95, flt(c, 'low', 200), .6); poe(fx, P['sujou'] + 1.8, corta(ar, 0, 3.0, .01, 1.0), .5); poe(fx, P['sinais'], corta(S['carro'], 2, 2.8, .1, .2), .25); poe(fx, P['sinais'] + .3, zum(.5, 200, 1200), .3); poe(fx, P['sinais'] + 1.5, zum(.5, 200, 1200), .3)
bate(P['evaporou'] + .05, .5); bate(P['evaporou'] + .3, .4); poe(fx, P['evaporou'] + .2, corta(pa, 0, 2.6), .4)
tombo(P['treco'] + 2.35, .85); poe(fx, P['foge'], corta(pa, 0, 2.4), .5); poe(fx, P['agarra'] + .05, tapa(), .5); poe(fx, P['agarra'], zum(.2), .25)
for t in np.arange(.4, 6.3, .82): poe(fx, P['barracas'] + t, flt(c, 'low', 95)[:int(.25 * SR)], .45); poe(fx, P['barracas'] + t + .22, flt(c, 'low', 95)[:int(.25 * SR)], .30)  # coração
poe(fx, P['porta'] + .5, corta(po, tpico(po) - 1.12, 2.0, .05, .3), .7); poe(fx, P['susto'], zum(.25), .3); poe(fx, P['pega'] + .06, zum(.2), .3)
poe(fx, P['fuga'] + .25, corta(pa, 0, 2.5), .55); poe(fx, P['corrida'], corta(pa, .1, 1.45), .55, -.2); poe(fx, P['chute'], corta(pa, .1, .75), .5, -.3); tombo(P['corrida'] + 1.82, .85); tombo(P['chute'] + 2.65, .8, .2)
poe(fx, P['cerco'] + 3.32, c, .9); poe(fx, P['corrida'] + 1.44, c[:int(.3 * SR)], .35); poe(fx, P['chute'] + .85, zum(.32), .4); poe(fx, P['chute'] + 1.80, zum(.36, 300, 1800), .45); poe(fx, P['chute'] + 2.65, flt(c, 'low', 140), .8, .2); pancada(P['chute'] + 2.12, 1., .9)
poe(fx, P['cangote'] + .05, su[:int(3.9 * SR)], .55)
for t in (.1, .31, .52, .73): poe(fx, P['gatinho'] + t, tapa(), .28)
for t in (.55, 1.05, 1.8): poe(fx, P['cerco'] + t, tapa(), .3)
for t in (.55, 1.1, 1.6): poe(fx, P['pezinho'] + t, zum(.25, 200, 900), .16)
poe(fx, P['espera'], corta(pa, 0, 2.7), .35); poe(fx, P['orgulho'] + .1, zum(.55, 250, 1400), .28); tombo(P['orgulho'] + .72, .7); poe(fx, P['orgulho'] + 1.3, corta(pa, 0, 1.4), .45)
poe(fx, P['capoeira'] + .72, zum(.32), .4); pancada(P['capoeira'] + 1.02, .95, .8, -.2); tombo(P['capoeira'] + 1.6, .6, -.2); poe(fx, P['capoeira'] + 2.42, zum(.32), .4); pancada(P['capoeira'] + 2.72, 1., .9, .2); tombo(P['capoeira'] + 3.2, .6, .2)
poe(fx, P['cade'] + 1.75, zum(.8, 900, 3000), .06); poe(fx, P['seguro'], corta(pa, 0, .95), .5); pancada(P['seguro'] + .92, .7, .9)
poe(fx, P['soco'] + .36, zum(.27), .4); poe(fx, P['soco'] + .62, v, .95); pancada(P['soco'] + .62, .6, .7)
for t in np.arange(.15, 1.45, .13): poe(fx, P['ligacao'] + t, tapa(200, (2500, 9000), .02), .30 * rng.uniform(.4, 1))
poe(fx, P['ligacao'] + 1.45, flt(corta(ar, 0, .9, .01, .4), 'low', 900), .6); poe(fx, P['arranca'] + .05, corta(ar, 0, 3.6, .01, 1.4), .75)
poe(fx, P['cinco'], corta(pa, 0, 1.6), .5)
for k, t in enumerate((1.4, 1.62, 1.84, 2.06, 2.28)): poe(fx, P['cinco'] + t, c, .5, .1 * (k - 2)); poe(fx, P['cinco'] + t, flt(c, 'low', 160), .5)
for i, L in (('haha', (.45, .8, 1.15)), ('esquenta', (.5, .85)), ('brinca', (.4, .8, 1.2)), ('abraco', (1.9, 2.3, 2.7))):
    for t in L: poe(fx, P[i] + t, tapa(60, (150, 1600), .09), .5 if i != 'abraco' else .25)
bip(P['placa'] + 1.9, 988, .07, .08); bip(P['placa'] + 1.98, 1319, .3, .08); poe(fx, P['corrida2'], corta(flt(ar, 'band', [300, 3000]), 1.0, .8, .02, .5), .18)
bip(P['grana'] + 2.7, 330, .12, .10); bip(P['grana'] + 2.83, 247, .25, .10); poe(fx, P['pulamuro'], corta(pa, 0, 1.0), .5); poe(fx, P['pulamuro'] + 1.0, zum(.4, 300, 1500), .3); tombo(P['pulamuro'] + 2.0, .35)
for t in (2.4, 2.9, 3.3): poe(fx, P['echave'] + t, tecla(), .3)
si = flt(S['sirene'], 'low', 2600); poe(fx, P['calma'] + 1.6, corta(si, 0, 1.75, 1.2, .1), .12); poe(fx, P['viatura'], corta(si, .3, 2.9, .1, 1.2), .34); poe(fx, P['viatura'], corta(S['carro'], 3, 2.2, .2, 1), .3)
poe(fx, P['abraco'], corta(pa, .1, .95), .3)
for t in np.arange(.1, 3.0, 1.111): bip(P['hospital'] + t, 1046, .09, .10)
poe(fx, FIM + .05, c, .7); poe(fx, FIM + .05, flt(c, 'low', 140), .9)
# ---- soma
e = np.abs(vz + pi).max(1); n = int(.16 * SR); e = np.convolve(e, np.ones(n, np.float32) / n, 'same'); duck = 1 - .55 * np.clip(e * 7, 0, 1); y = vz * 1.0 + pi + ms * duck[:, None] * .62 + fx * (.55 + .45 * duck[:, None]) * .85
y = np.tanh(y * 1.12) * .92; y[-int(.8 * SR):] *= np.linspace(1, 0, int(.8 * SR))[:, None]; wavfile.write(sys.argv[2], SR, (y * 32000).astype(np.int16)); r = lambda b: round(float(np.sqrt((b ** 2).mean())), 3); print('voz', r(vz), 'mus', r(ms * duck[:, None] * .62), 'fx', r(fx), 'pico', np.abs(y).max(), 'dur', len(y) / SR)
