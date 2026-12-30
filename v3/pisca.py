"""Quadros isolados que piscam: python3 v3/pisca.py pasta_de_quadros [tempos.json]. Corte, flash e tremor de câmera aparecem e são normais."""
import numpy as np, json, subprocess, sys, os
from concurrent.futures import ThreadPoolExecutor
D = sys.argv[1]; N = sum(f.endswith('.jpg') for f in os.listdir(D)); P = -(-N // 4)
def le(a): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-start_number', str(a), '-i', D + '/%05d.jpg', '-frames:v', str(min(P, N - a)), '-vf', 'scale=-2:90:flags=area,format=gray', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout, np.uint8).reshape(min(P, N - a), -1)
with ThreadPoolExecutor(3) as e: v = np.concatenate(list(e.map(le, range(0, N, P)))).astype(np.float32)
print(len(v), 'quadros'); d1 = np.abs(np.diff(v, axis=0)).mean(1); d2 = np.abs(v[2:] - v[:-2]).mean(1); r = np.minimum(d1[:-1], d1[1:]); T = json.load(open(sys.argv[2]))['PL'] if len(sys.argv) > 2 else []
for i in np.where((r > 2) & (r > 1.5 * d2))[0]: n = i + 1; print('pisca', n, f'{n / 24:.2f}s', next((p['id'] for p in reversed(T) if p['t'] <= n / 24 + 1e-6), ''), round(float(r[i]), 1))
