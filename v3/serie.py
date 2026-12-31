"""Som da série em pé: python3 v3/serie.py mix.wav pasta_vozes saida_dir"""
import json, subprocess, sys, numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt
SR = 44100; le = lambda f: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()
mix = le(sys.argv[1]); G, F = le(sys.argv[2] + '/ganchos.mp3'), le(sys.argv[2] + '/finais.mp3'); K = le(sys.argv[2] + '/contexto.mp3'); nor = lambda y: y / np.abs(y).max(); ini = lambda y, l=.25: y[max(0, int(np.argmax(np.abs(y).max(1) > l * np.abs(y).max())) - 200):]
flt = lambda y, k, f: sosfilt(butter(2, np.array(f) / (SR / 2), k, output='sos'), y, axis=0); mus, ten = nor(le('v3/som/musica.mp3')), nor(le('v3/som/tensa.mp3')); c = ini(nor(le('v3/som/fx_chute.mp3'))); gr = nor(flt(c, 'low', 110)); rng = np.random.default_rng(2)
def borda(y, a, b): y = y.copy(); n, m = int(a * SR), int(b * SR); y[:n] *= np.linspace(0, 1, n)[:, None]; y[-m:] *= np.linspace(1, 0, m)[:, None]; return y
def zum(d): t = np.linspace(0, 1, int(d * SR)); return nor(flt(rng.normal(size=(len(t), 2)), 'band', [400, 3200])) * (np.sin(np.pi * t ** 1.6) ** 2)[:, None]
def voz(B, a, b): y = borda(B[int(a * SR):int(b * SR)], .008, .05); k = np.abs(y).max(1) > .02; return y * np.clip(.19 / np.sqrt((y[k] ** 2).mean()), .5, 2.5)
for E in json.load(open('v3/serie.json')):
    X = E.get('x'); xd = X['d'] if X else 0; D = E['h'] + xd + E['corpo'] + E['r'] + E['c']; o = np.zeros((round(D * SR), 2))
    def poe(t, y, g=1.): i = round(t * SR); y = y[:len(o) - i]; o[i:i + len(y)] += y * g
    # gancho: batida cheia, impacto a cada corte e voz por cima
    h = E['h']; poe(0, borda(mus[int(12.5 * SR):int((12.5 + h) * SR)], .003, .06), .26); poe(0, voz(G, *E['g'])); poe(0, gr, .5); t = 0
    for _, _, d in E['flash'][:-1]: t += d; (t < h - .3) and (poe(t, c[:int(.4 * SR)], .22), poe(t, gr, .4), poe(t - .16, zum(.26), .2))
    # contexto: a mesma batida mais baixa, voz e um passar de página a cada cena
    if X:
        poe(h, borda(mus[int((12.5 + h) * SR):int((12.5 + h + xd) * SR)], .003, .12), .17); poe(h + .08, voz(K, *X['g'])); poe(h - .16, zum(.26), .2); t = h
        for _, _, d, *_ in X['flash'][:-1]: t += d; poe(t - .16, zum(.26), .16); poe(t, gr, .2)
        for f in X.get('ficha', []): poe(h + f[0], c[:int(.4 * SR)], .16)
    t = h + xd; poe(t - .25, zum(.35), .3)
    for a, b in E['seg']: poe(t, borda(mix[int(a * SR):int(b * SR)], .012, .03)); t += b - a
    # final: congela, voz, e a chamada da próxima parte
    poe(t, gr, .75); poe(t, c, .35); r = E['r'] + E['c']; poe(t, borda(ten[int(14.5 * SR):int((14.5 + r) * SR)], .05, .5), .20); poe(t + .12, voz(F, *E['f'])); poe(t + E['r'] - .22, zum(.3), .25); poe(t + E['r'], gr, .8); poe(t + E['r'], c, .5)
    o = np.tanh(o * 1.05) * .93; wavfile.write(f"{sys.argv[3]}/s{E['n']}.wav", SR, (o * 32000).astype(np.int16)); print(E['n'], round(D, 2), round(float(np.abs(o).max()), 2))
