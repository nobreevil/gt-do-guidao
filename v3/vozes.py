"""Corta as gravações por silêncio e mede o volume (boca). uso: python3 v3/vozes.py <pasta com mp3 brutos>"""
import subprocess, sys, json, numpy as np
from scipy.io import wavfile
SR = 44100; J = {'beto': ['nar1', 'homem'], 'mont': ['anda', 'essa', 'pega'], 'gui': ['ocupado', 'fudeu'], 'c2': ['playboy'], 'fer': ['meuhomem', 'gatinho']}
TX = dict(nar1='O capanga resolveu mijar. E foi assim... que a gente achou o Guidão.', homem='...Homem?', anda='Anda, porra! Tô me mijando aqui!', essa='QUE PORRA É ESSA?!', pega='É O GUIDÃO! PEGA ELE!', ocupado='TÁ OCUPADO, CARALHO!', fudeu='Ih... fudeu!', playboy='Achou que ia pra onde, playboy?', meuhomem='NINGUÉM MEXE COM O MEU HOMEM!', gatinho='Oi, gatinho.')
S = {}
for a, ns in J.items():
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{sys.argv[1]}/{a}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32); h = SR // 100; e = np.array([np.abs(x[i:i + h]).max() for i in range(0, len(x) - h, h)]); on = e > .02; seg = []
    for i in np.where(on)[0]:
        if seg and i - seg[-1][1] < 6: seg[-1][1] = i
        else: seg.append([i, i])
    seg = [s for s in seg if s[1] - s[0] > 5]; gaps = sorted(range(1, len(seg)), key=lambda i: seg[i - 1][1] - seg[i][0])[:len(ns) - 1]; cortes = [0] + sorted(gaps) + [len(seg)]
    for n, p, q in zip(ns, cortes, cortes[1:]):
        i, f = max(0, seg[p][0] - 3), seg[q - 1][1] + 8; y = x[i * h:f * h].copy(); y /= np.abs(y).max(); y[-400:] *= np.linspace(1, 0, len(y[-400:])); wavfile.write(f'v3/voz/{n}.wav', SR, (y * 30000).astype(np.int16)); v = [float(np.sqrt((y[int(k * SR / 24):int((k + 1.5) * SR / 24)] ** 2).mean())) for k in range(int(len(y) / SR * 24))]; m = np.percentile(v, 90); S[n] = dict(d=round(len(y) / SR, 2), txt=TX[n], env=[round(min(1, z / m), 2) for z in v]); print(n, S[n]['d'], [(round(s[0] / 100, 2), round(s[1] / 100, 2)) for s in seg[p:q]])
json.dump(S, open('v3/voz/falas.json', 'w'), ensure_ascii=False)
