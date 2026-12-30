"""Mixagem do teste: python3 v3/mixa.py saida.wav"""
import subprocess, sys, json, numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR = 44100; D = 42.95; N = int(D * SR); J = json.load(open('v3/voz/falas.json'))
le = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
P = dict(arrasto=0, porta=4.4, flagra=7.3, susto=8.75, ocupado=10.35, pega=12.2, fudeu=13.95, fuga=15.75, corrida=18.5, cerco=21.35, meuhomem=25, chute=27.6, cangote=30.95, mataleao=33.25, gatinho=35, homem=37.45, fim=40.35)
F = dict(anda=('arrasto', .3), nar1=('arrasto', 2.45), essa=('susto', 0), ocupado=('ocupado', .02), pega=('pega', .1), fudeu=('fudeu', .1), playboy=('cerco', .1), meuhomem=('meuhomem', .2), gatinho=('gatinho', 1.1), homem=('homem', .5))
vz, fx, ms = (np.zeros((N, 2)) for _ in range(3))
def poe(b, t, y, g=1., pan=0.): i = int(t * SR); y = y[:max(0, N - i)]; b[i:i + len(y)] += y * g * np.array([min(1, 1 - pan), min(1, 1 + pan)])
def corta(y, a, d, fi=.01, fo=.08): y = y[int(a * SR):int((a + d) * SR)].copy(); n, m = int(fi * SR), int(fo * SR); y[:n] *= np.linspace(0, 1, n)[:, None]; y[-m:] *= np.linspace(1, 0, m)[:, None]; return y
flt = lambda y, k, f: sosfilt(butter(2, np.array(f) / (SR / 2), k, output='sos'), y, axis=0)
def ini(y, l=.25): return y[max(0, int(np.argmax(np.abs(y).max(1) > l * np.abs(y).max())) - 200):]
nor = lambda y: y / np.abs(y).max()
for k, (p, u) in F.items(): poe(vz, P[p] + u, le(f'v3/voz/{k}.wav'), .95 if k != 'nar1' else .88)
S = {k: nor(le(f'v3/som/fx_{k}.mp3')) for k in ('porta', 'chute', 'queda', 'povo', 'passos', 'sufoco')}; mu = nor(le('v3/som/musica.mp3'))
# música: a virada (12,5 s) cai na fuga; a pancada final, antes do "oi, gatinho"
of = P['fuga'] - 12.5; m = corta(mu, 0, 33.4, .4, .5); g = np.interp(np.arange(len(m)) / SR + of, [3.25, 7, 7.31, 8.7, 8.8, 15.7, 15.76, 21.3, 21.6, 24.6, 27.5, 27.7, 34], [.35, .5, .12, .12, .42, .5, .85, .85, .5, .5, .6, .92, .92]); poe(ms, of, m * g[:, None], .62); poe(ms, P['fim'], corta(mu, 31.6, 2.4, .003, .6), .75)
som = flt(corta(mu, 13, 7.6, .2, .4), 'low', 260); poe(fx, 0, som, .55); poe(fx, 37.2, corta(flt(mu, 'low', 260), 14, 3.2, .3, .1), .45)  # grave vindo do palco
for t in np.arange(0, D - .5, 9.0): poe(fx, t, corta(S['povo'], .3, min(9.6, D - t), .6, .6), .13)
tpico = lambda y: np.argmax(np.abs(y).max(1)) / SR
po = S['porta']; poe(fx, P['porta'] + .5, corta(po, tpico(po) - 1.12, 2.0, .05, .3), .7)
def zum(d=.3, a=500, b=2600): t = np.linspace(0, 1, int(d * SR)); y = np.random.default_rng(3).normal(size=(len(t), 2)); y = flt(y, 'band', [a, b]); return nor(y) * (np.sin(np.pi * t) ** 2)[:, None]
poe(fx, P['susto'], zum(.25), .3); poe(fx, P['pega'] + .06, zum(.2), .3)
pa = S['passos']; poe(fx, P['fuga'] + .25, corta(pa, 0, 2.5), .55); poe(fx, P['corrida'], corta(pa, .1, 1.45), .55, -.2); poe(fx, P['chute'], corta(pa, .1, .75), .5, -.3)
q = ini(S['queda']); poe(fx, P['corrida'] + 1.82, q[:int(1.4 * SR)], .85); poe(fx, P['chute'] + 2.65, q[:int(1.2 * SR)], .8, .2)
c = ini(S['chute']); poe(fx, P['cerco'] + 3.32, c, .9); poe(fx, P['corrida'] + 1.44, c[:int(.3 * SR)], .35); poe(fx, P['chute'] + .85, zum(.32), .4); poe(fx, P['chute'] + 1.80, zum(.36, 300, 1800), .45); poe(fx, P['chute'] + 2.65, flt(c, 'low', 140), .8, .2); poe(fx, P['chute'] + 2.12, c, 1.); poe(fx, P['chute'] + 2.12, flt(c, 'low', 180), .9)
su = S['sufoco']; poe(fx, P['cangote'] + .05, su[:int(3.9 * SR)], .55)
def tapa(): n = int(.07 * SR); y = np.random.default_rng(5).normal(size=(n, 2)) * np.exp(-np.arange(n) / SR * 70)[:, None]; return nor(flt(y, 'band', [700, 5000]))
for t in (.1, .31, .52, .73): poe(fx, P['gatinho'] + t, tapa(), .28)
for t in (.55, 1.05, 1.8): poe(fx, P['cerco'] + t, tapa(), .3)
def ding(t0): n = int(.5 * SR); t = np.arange(n) / SR; y = sum(np.sin(2 * np.pi * f * np.clip(t - d, 0, 9)) * np.exp(-np.clip(t - d, 0, 9) * 12) * (t >= d) for f, d in ((880, 0), (1320, .09))); poe(fx, t0, np.c_[y, y], .13)
ding(P['pega'] + .9); ding(P['cerco'] + .1)
e = np.abs(vz).max(1); n = int(.12 * SR); e = np.convolve(e, np.ones(n) / n, 'same'); duck = 1 - .5 * np.clip(e * 5, 0, 1); y = vz + ms * duck[:, None] + fx * (.6 + .4 * duck[:, None]); y = np.tanh(y * 1.15) * .93; y[-int(.35 * SR):] *= np.linspace(1, 0, int(.35 * SR))[:, None]; wavfile.write(sys.argv[1], SR, (y * 32000).astype(np.int16))
print('voz', np.sqrt((vz ** 2).mean()), 'mus', np.sqrt((ms ** 2).mean()), 'fx', np.sqrt((fx ** 2).mean()), 'pico', np.abs(y).max(), {k: round(float(tpico(v)), 2) for k, v in S.items()})
