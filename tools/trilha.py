#!/usr/bin/env python3
"""Trilha original + efeitos + vozes, sintetizados e mixados offline a partir de build/linha.json."""
import json, subprocess, sys, zlib
import numpy as np
from scipy.signal import lfilter, butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 44100; L = json.load(open('build/linha.json')); DUR = L['dur']; N = int((DUR + .5) * SR); rng = np.random.default_rng(7)
f = lambda m: 440 * 2 ** ((m - 69) / 12)
tt = lambda d: np.arange(int(d * SR)) / SR
def noise(d): return rng.uniform(-1, 1, int(d * SR))
def flt(x, k, fc, o=2): return sosfilt(butter(o, np.clip(np.array(fc) / (SR / 2), 1e-4, .99), k, output='sos'), x)
lp = lambda x, c, o=2: flt(x, 'low', c, o); hp = lambda x, c, o=2: flt(x, 'high', c, o); bp = lambda x, a, b: flt(x, 'band', [a, b])
def env(n, a=.005, r=.05, dec=None):
    t = np.arange(n) / SR; e = np.minimum(1, t / a) * np.clip((n / SR - t) / r, 0, 1); return e * np.exp(-t / dec) if dec else e
def saw(fr, d, bright=12, det=0):
    t = tt(d); o = np.zeros_like(t)
    for dd in ([0] if not det else [-det, 0, det]):
        for k in range(1, bright + 1):
            if fr * k < 14000: o += np.sin(2 * np.pi * fr * (1 + dd) * k * t + k * dd * 900) / k
    return o * .5 / (3 if det else 1)
def sq(fr, d, n=9): t = tt(d); return sum(np.sin(2 * np.pi * fr * k * t) / k for k in range(1, n * 2, 2) if fr * k < 14000) * .6
def sweep(a, b, d, c=1.): t = tt(d); fr = a * (b / a) ** ((t / d) ** c); return np.sin(2 * np.pi * np.cumsum(fr) / SR)
memo = {}
def m(k, fn):
    if k not in memo: memo[k] = fn()
    return memo[k]
# ---- bateria
def kick(): return m('k', lambda: (sweep(150, 42, .32, .45) * np.exp(-tt(.32) * 11) + .25 * hp(noise(.32), 2000) * np.exp(-tt(.32) * 220)) * 1.1)
def snare(): return m('s', lambda: (bp(noise(.2), 900, 9000) * np.exp(-tt(.2) * 20) * .8 + np.sin(2 * np.pi * 190 * tt(.2)) * np.exp(-tt(.2) * 28) * .5))
def clap(): return m('c', lambda: bp(noise(.22), 900, 5000) * (np.exp(-tt(.22) * 24) + sum(np.exp(-np.abs(tt(.22) - k) * 500) for k in (0, .012, .024))) * .6)
def hat(o=0): return m(('h', o), lambda: hp(noise(.3 if o else .05), 7500) * np.exp(-tt(.3 if o else .05) * (13 if o else 85)) * .42)
def surdo(a=1): return m(('su', a), lambda: sweep(105 if a else 82, 66 if a else 54, .5, .4) * np.exp(-tt(.5) * (5 if a else 9)) * .95)
def tamb(p): return m(('t', p), lambda: sweep(p * 1.5, p, .16, .5) * np.exp(-tt(.16) * 26) * .6 + bp(noise(.16), 700, 3500) * np.exp(-tt(.16) * 60) * .22)
def pand(a): return m(('p', a), lambda: hp(noise(.09), 5200) * np.exp(-tt(.09) * 45) * (.34 if a else .14))
# ---- instrumentos
def baixo(n, d): return m(('b', n, round(d, 3)), lambda: lp(saw(f(n), d, 14) + .6 * np.sin(2 * np.pi * f(n) * tt(d)), 620) * env(int(d * SR), .006, .04, .8) * 1.0)
def slap(n, d): return m(('sl', n, round(d, 3)), lambda: (lp(saw(f(n), d, 24), 1700) * env(int(d * SR), .002, .03, .22) + .18 * hp(noise(d), 2500) * np.exp(-tt(d) * 160)))
def pluck(n, d=.6, dec=.18, b=8): return m(('pl', n, d, dec, b), lambda: sum(np.sin(2 * np.pi * f(n) * k * tt(d)) * np.exp(-tt(d) * k * .6 / dec) / k for k in range(1, b)) * env(int(d * SR), .002, .03) * .5)
def cav(n): return m(('cv', n), lambda: hp(saw(f(n), .22, 18), 350) * env(int(.22 * SR), .002, .03, .07) * .5)
def ep(n, d): return m(('ep', n, round(d, 3)), lambda: (np.sin(2 * np.pi * f(n) * tt(d) + 1.1 * np.exp(-tt(d) * 5) * np.sin(2 * np.pi * f(n) * 2 * tt(d))) * (1 + .15 * np.sin(2 * np.pi * 5 * tt(d)))) * env(int(d * SR), .004, .12, 1.1) * .4)
def piano(n, d=2.4): return m(('pi', n, d), lambda: sum(np.sin(2 * np.pi * f(n) * k * (1 + .0004 * k * k) * tt(d)) * np.exp(-tt(d) * (1.1 + k * .8)) / k ** 1.3 for k in range(1, 9)) * env(int(d * SR), .003, .1) * .45)
def pad(n, d, c=1500): return m(('pd', n, round(d, 3), c), lambda: lp(saw(f(n), d, 14, .006), c) * env(int(d * SR), min(.3, d / 4), min(.4, d / 3)) * .4)
def bell(n, d=1.4): return m(('be', n, d), lambda: sum(np.sin(2 * np.pi * f(n) * r * tt(d)) * np.exp(-tt(d) * (3 + r)) * a for r, a in ((1, 1), (2.76, .5), (5.4, .25))) * .35)
def dist(n, d): return m(('d', n, round(d, 3)), lambda: lp(np.tanh((saw(f(n), d, 18, .004) + saw(f(n + 7), d, 14, .004) + .8 * saw(f(n + 12), d, 10)) * 4), 3600) * env(int(d * SR), .003, .04) * .34)
def brass(n, d): return m(('br', n, round(d, 3)), lambda: lp(saw(f(n), d, 18, .003), 2800) * env(int(d * SR), .03, .08) * .5)
def acid(n, d, c): return m(('ac', n, round(d, 3), int(c / 100)), lambda: np.tanh(lp(saw(f(n), d, 24), c) * 2.2 + bp(saw(f(n), d, 24), c * .8, c * 1.15) * 1.6) * env(int(d * SR), .002, .02, .16) * .4)
def assobio(seq, bpm, d):
    t = tt(d); fr = np.zeros_like(t); g = np.zeros_like(t); b = 60 / bpm
    for i, (p, n, l) in enumerate(seq): a, z = int(p * b * SR), min(len(t), int((p + l) * b * SR)); fr[a:] = f(n); g[a:z] = 1
    fr = lfilter([.0016], [1, -.9984], fr - fr[0]) + fr[0]; g = lfilter([.003], [1, -.997], g)
    return np.sin(2 * np.pi * np.cumsum(fr * (1 + .006 * np.sin(2 * np.pi * 5.5 * t))) / SR) * g * .32
class Faixa:
    def __init__(s, d): s.x = np.zeros((int((d + 3) * SR), 2)); s.d = d
    def add(s, t, y, g=1., pan=0.):
        i = int(round(t * SR))
        if i < 0 or i >= len(s.x) or t >= s.d: return
        y = y[:len(s.x) - i]; s.x[i:i + len(y), 0] += y * g * min(1, 1 - pan); s.x[i:i + len(y), 1] += y * g * min(1, 1 + pan)
def eco(x, d, g=.3, n=4):
    o = x.copy(); k = int(d * SR)
    for i in range(1, n + 1): o[k * i:] += x[:-k * i][:, ::-1 if i % 2 else 1] * g ** i
    return o
IR = None
def reverb(x, g=.2, d=1.6):
    global IR
    ir = np.stack([rng.standard_normal(int(d * SR)) * np.exp(-tt(d) * 5 / d) for _ in range(2)], 1); ir = lfilter([.35], [1, -.65], ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
    return x + g * np.stack([fftconvolve(x[:, c], ir[:, c])[:len(x)] for c in (0, 1)], 1)
def beats(d, bpm, off=0.):
    b = 60 / bpm; i = 0
    while i * b / 4 < d: yield i, i * b / 4, b; i += 1

def tema(d, t0):
    F = Faixa(d); prog = [45, 45, 41, 43]; tri = {45: (57, 60, 64, 67), 41: (57, 60, 65, 69), 43: (55, 59, 62, 65)}
    for i, t, b in beats(d, 92):
        s = i % 16; r = prog[(i // 16) % 4]
        if s in (0, 7, 10): F.add(t, kick(), .95)
        if s in (4, 12): F.add(t, clap(), .9); F.add(t, snare(), .5)
        F.add(t, hat(s == 14), .6 if s % 2 == 0 else .3, .25)
        for a, l in ((0, .4), (3, .15), (6, .2), (8, .3), (11, .15), (14, .25)):
            if s == a: F.add(t, baixo(r - 12 + (12 if a in (6, 14) else 0), l), .95)
        if s == 0: [F.add(t, pad(n, b * 4, 1300), .28, (k - 1.5) * .3) for k, n in enumerate(tri[r])]
        if s in (2, 10): [F.add(t, ep(n, .25), .4) for n in tri[r][:3]]
    F.add(0, assobio([(1, 81, 1), (2, 84, .5), (2.5, 83, .5), (3, 79, 1), (4, 81, 2.5), (7, 79, .5), (7.5, 76, .5), (8, 77, 1.5), (9.5, 76, .5), (10, 72, 1.5), (12, 74, 1), (13, 76, 1), (14, 79, 2)], 92, min(d, 11)), .75); return reverb(F.x, .15)
def msn(d, t0):
    F = Faixa(d); ch = [(57, 60, 64, 67), (50, 60, 65, 69), (55, 59, 65, 69), (48, 59, 64, 67)]
    for i, t, b in beats(d, 96):
        s = i % 16; c = ch[(i // 16) % 4]
        if s in (0, 3, 6, 10, 12): [F.add(t, ep(n, .35), .42, (k - 1) * .3) for k, n in enumerate(c[1:])]
        if s in (0, 6, 8, 14): F.add(t, baixo(c[0] - 12 + (7 if s in (6, 14) else 0), .28), .6)
        if s % 2 == 0: F.add(t, hat(), .4, .3)
        if s in (4, 12): F.add(t, tamb(420), .35, -.3)
        if s in (0, 10): F.add(t, kick(), .45)
        if s in (1, 5, 8, 11, 13): F.add(t, pluck(c[1 + (i * 7 // 3) % 3] + 12, .4, .12, 5), .28, -.4)
    return reverb(F.x, .15)
def drive(d, t0):
    F = Faixa(d); pr = [40, 40, 45, 43]
    for i, t, b in beats(d, 108):
        s = i % 16; r = pr[(i // 16) % 4]; q = (0, 3, 1, 1)[(i // 16) % 4]
        if s in (0, 6, 10): F.add(t, kick(), .9)
        if s in (4, 12): F.add(t, snare(), .85); F.add(t, clap(), .4)
        F.add(t, hat(s in (2, 10)), .45 + .2 * (s % 4 == 0), .25)
        for a, n in ((0, 0), (2, 12), (3, 0), (6, 10), (8, 0), (11, 7), (13, 10), (14, 12)):
            if s == a: F.add(t, slap(r - 12 + n, .2), .85)
        if s in (2, 5, 7, 10, 13): [F.add(t, bp(saw(f(n), .09, 16), 500, 2400) * env(int(.09 * SR), .002, .03), .30, -.4) for n in (r + 19, r + 22, r + 26)]
        if i % 64 in (48, 51, 54, 56, 58): F.add(t, brass(r + 24 + (i % 5), .16), .34, .3); F.add(t, brass(r + 31, .16), .28, .3)
    return reverb(F.x, .08)
def sonho(d, t0):
    F = Faixa(d); ch = [(48, 64, 67, 71, 74), (45, 60, 64, 67, 72), (53, 60, 64, 69, 76), (55, 59, 65, 69, 74)]
    for i, t, b in beats(d, 64):
        s = i % 8; c = ch[(i // 8) % 4]
        if s == 0: [F.add(t, pad(n, b * 2.2, 1900), .34, (k - 2) * .25) for k, n in enumerate(c[1:])]; F.add(t, baixo(c[0] - 12, b * 1.6), .55); F.add(t, kick(), .4)
        if s == 4: F.add(t, clap(), .28)
        F.add(t, ep(c[1 + (0, 2, 3, 2, 1, 3, 2, 3)[s]] + 12, .7), .45, .3 * (-1) ** i)
        if s in (3, 7): F.add(t, bell(c[4] + 12), .3, .5)
    F.add(.2, assobio([(1, 79, 1.5), (2.5, 76, 1), (3.5, 74, 1.5), (5, 72, 2)], 64, min(d, 8)), .4); return reverb(eco(F.x, .35, .3), .35, 2.4)
def tensao(d, t0):
    F = Faixa(d); F.add(0, lp(saw(f(28), d, 12, .007), 260) * env(int(d * SR), .5, .5), .55)
    for i, t, b in beats(d, 92):
        s = i % 16
        if s in (0, 1): F.add(t, sweep(70, 40, .22, .5) * np.exp(-tt(.22) * 14), .8 if s == 0 else .5)
        if s % 4 == 2: F.add(t, hat(), .5, .5)
        if s in (4, 12): F.add(t, m('tk', lambda: bp(noise(.03), 1800, 4200) * np.exp(-tt(.03) * 150)), .7, -.4)
        p = (64, None, None, 65, None, None, 64, None, 71, None, 70, None, None, 65, None, None)[s]
        if p: F.add(t, pluck(p - 12 * ((i // 16) % 2), .8, .22, 9), .42, .35 * (-1) ** (i // 16))
        if i % 32 == 28: F.add(t, pad(52, b * 1.4, 900), .5); F.add(t, pad(53, b * 1.4, 900), .5)
    return reverb(eco(F.x, .49, .3), .3, 2.2)
def fuga(d, t0):
    F = Faixa(d); r0 = [40, 40, 43, 38]
    for i, t, b in beats(d, 164):
        s = i % 16; r = r0[(i // 32) % 4]
        if s in (0, 2, 10, 11) or (i % 32 == 23): F.add(t, kick(), .9)
        if s in (4, 12, 7, 9): F.add(t, snare(), .85 if s in (4, 12) else .28)
        if s % 2 == 0: F.add(t, hat(s == 14), .55, .2)
        if s % 2 == 0: F.add(t, dist(r + (0, 0, 12, 0, 0, 10, 0, 7)[s // 2], b * .42), .50)
        if i % 64 >= 32 and s in (0, 3, 6, 8, 11, 14): F.add(t, brass(r + 24 + (0, 3, 5, 6, 5, 3)[(0, 3, 6, 8, 11, 14).index(s)], .13), .42, .25)
        if s == 0 and i % 32 == 0: F.add(t, hp(noise(1.1), 4500) * np.exp(-tt(1.1) * 4), .35)
    return reverb(F.x, .08)
def rave(d, t0):
    F = Faixa(d); bt = 60 / 128; i0 = int(np.floor(t0 / (bt / 4))); seq = [33, 33, 45, 33, 36, 33, 45, 43, 33, 33, 45, 36, 33, 48, 45, 31]
    for i in range(i0, int((t0 + d) / (bt / 4)) + 1):
        t = i * bt / 4 - t0; s = i % 16
        if t < 0: continue
        if s % 4 == 0: F.add(t, kick(), 1.05)
        if s % 4 == 2: F.add(t, hat(1), .6, .1); F.add(t, baixo(33, .1), .7)
        if s in (4, 12): F.add(t, clap(), .75)
        F.add(t, hat(), .25, .3); c = 500 + 1900 * (.5 + .5 * np.sin(i / 128 * 2 * np.pi)); F.add(t, acid(seq[s] + 12, .13, c), .45, -.15)
        if s in (0, 3, 6, 10, 13): ch = ((69, 72, 76), (65, 69, 72), (67, 71, 74), (64, 67, 71))[(i // 16) % 4]; [F.add(t, saw(f(n), .16, 14, .005) * env(int(.16 * SR), .003, .05, .1), .34, (k - 1) * .5) for k, n in enumerate(ch)]
    x = eco(F.x, bt * .75, .28); n = int((135 - t0) * SR)
    if 0 < n < len(x): y = np.stack([lp(x[:, c], 420) for c in (0, 1)], 1) * .8; w = np.clip((np.arange(len(x)) - n) / (.25 * SR), 0, 1)[:, None]; x = y * (1 - w) + x * w
    return x
def comico(d, t0):
    F = Faixa(d)
    for i, t, b in beats(d, 118):
        s = i % 16; r = (43, 43, 38, 43)[(i // 16) % 4]
        if s % 8 == 0: F.add(t, lp(brass(r - 12, .2), 700), 1.1)
        if s % 8 == 4: F.add(t, lp(brass(r - 5, .2), 700), .9)
        if s % 4 == 2: [F.add(t, pluck(n, .25, .07, 7), .5, .3) for n in (r + 16, r + 19, r + 24)]
        p = (67, None, 71, None, 74, None, 73, 74, 71, None, 67, None, 62, None, None, None)[s]
        if p: F.add(t, lp(sq(f(p - 12 * ((i // 16) % 2)), .13), 1700) * env(int(.13 * SR), .008, .03), .42, -.2)
        if s % 4 == 0: F.add(t, tamb(700), .25, .5)
    return reverb(F.x, .15)
def heroi(d, t0):
    F = Faixa(d); pr = [40, 48, 43, 50]
    for i, t, b in beats(d, 144):
        s = i % 16; r = pr[(i // 16) % 4]
        if s in (0, 6, 8): F.add(t, kick(), 1)
        if s in (4, 12): F.add(t, snare(), 1)
        if s % 2 == 0: F.add(t, hat(), .5, .2)
        if s in (0, 3, 6, 8, 10, 12, 14): F.add(t, dist(r if r < 45 else r - 12, b * .42), .55); F.add(t, baixo(r - 12, .16), .6)
        if s in (0, 6, 12): F.add(t, brass(r + 24 + (0, 4 if r != 40 else 3, 7)[(0, 6, 12).index(s)], .3), .5, .2); F.add(t, brass(r + 31, .3), .35, -.2)
        if i % 64 == 0: F.add(t, hp(noise(1.6), 4000) * np.exp(-tt(1.6) * 3), .5)
    return reverb(F.x, .15)
def pagode(d, t0):
    F = Faixa(d); ch = [(48, 64, 67, 72), (45, 64, 69, 73), (50, 65, 69, 74), (43, 65, 71, 74)]; tele = (1, 0, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1, 1, 0, 1, 0)
    for i, t, b in beats(d, 98):
        s = i % 16; c = ch[(i // 16) % 4]
        if s in (4, 12): F.add(t, surdo(1), 1)
        if s in (0, 8): F.add(t, surdo(0), .6)
        F.add(t, pand(s % 4 in (0, 3)), .95, .35)
        if tele[s]: F.add(t, tamb(880), .28, -.45)
        if s in (2, 3, 6, 7, 10, 14, 15): F.add(t, tamb(230 if s % 2 else 300), .55, -.2)
        if s in (0, 2, 5, 7, 9, 12, 14, 15): [F.add(t + k * .006, cav(n + 12), .42, .25) for k, n in enumerate(c[1:])]
        if s in (0, 6, 8, 14): F.add(t, baixo(c[0] - 12 + (7 if s in (8,) else 0), .3), .75)
    F.add(0, assobio([(4, 79, .5), (4.5, 81, .5), (5, 79, .5), (5.5, 76, 1), (7, 74, .5), (7.5, 76, 1.5), (12, 77, .5), (12.5, 79, .5), (13, 77, .5), (13.5, 74, 1.3), (15, 71, 1.2)], 98, min(d, 11)), .35); return reverb(F.x, .1)
def triste(d, t0):
    F = Faixa(d); ch = [(45, 60, 64, 69, 72), (41, 60, 65, 69, 72), (48, 60, 64, 67, 76), (43, 59, 62, 67, 74)]
    for i, t, b in beats(d, 60):
        s = i % 8; c = ch[(i // 8) % 4]
        if s == 0: F.add(t, piano(c[0] - 12, 3), .8); [F.add(t, pad(n, b * 2.2, 900), .22) for n in c[1:4]]
        if i % 2 == 0: F.add(t, piano(c[(1, 2, 3, 4)[s // 2]]), .7, .2)
        if s in (3, 7): F.add(t, piano(c[4] + (0 if s == 3 else -2)), .45, -.2)
    return reverb(F.x, .35, 2.6)
MUS = dict(tema=(tema, .62), msn=(msn, .55), drive=(drive, .55), sonho=(sonho, .7), tensao=(tensao, .75), fuga=(fuga, .5), rave=(rave, .55), comico=(comico, .75), heroi=(heroi, .5), pagode=(pagode, .62), triste=(triste, .8))

# ---- efeitos
def motor(d, a=52, b=74, g=.5): t = tt(d); fr = a + (b - a) * np.clip(t / max(.1, d), 0, 1) + 3 * np.sin(2 * np.pi * .5 * t); p = np.cumsum(fr) / SR; x = sum(np.sin(2 * np.pi * p * k) / k for k in (1, 2, 3, 4, 6, 8)); return (lp(np.tanh(x * 1.4), 520) + .16 * lp(noise(d), 700)) * env(len(t), .25, .3) * g
def balbucio(d, base=230, n=3, g=.2):
    o = np.zeros(int(d * SR))
    for j in range(n):
        t = 0.
        while t < d - .2:
            l = rng.uniform(.07, .17); fr = base * rng.uniform(.8, 1.5) * (1 + .25 * j); v = saw(fr, l, 16); fm = rng.uniform(500, 1500); y = bp(v, fm * .75, fm * 1.3) * env(len(v), .015, .04); i = int(t * SR); o[i:i + len(y)] += y[:len(o) - i]; t += l * rng.uniform(1.0, 1.7)
    return o * g
def multidao(d): x = bp(noise(d), 350, 1900) * (1 + .4 * np.sin(2 * np.pi * .7 * tt(d))) * .10; return (x + balbucio(d, 210, 6, .05)) * env(len(x), .3, .4)
def soco(): return sweep(170, 48, .2, .5) * np.exp(-tt(.2) * 17) * 1.1 + bp(noise(.2), 500, 3500) * np.exp(-tt(.2) * 55) * .9
def ping(notes, st=.08, d=.5, w=bell): o = np.zeros(int((st * len(notes) + d + .1) * SR)); [o.__setitem__(slice(int(i * st * SR), int(i * st * SR) + len(y)), o[int(i * st * SR):int(i * st * SR) + len(y)] + y) for i, n in enumerate(notes) for y in [w(n, d)]]; return o
def disco(): t = tt(.55); return bp(noise(.55), 700, 5000) * np.abs(np.sin(2 * np.pi * (6 * t + 9 * t * t))) * env(len(t), .01, .15) * .7 + sweep(900, 120, .55) * .25 * env(len(t), .01, .2)
def passos(d, r=.165): o = np.zeros(int(d * SR)); y = lp(noise(.06), 900) * np.exp(-tt(.06) * 60) * .8; [o.__setitem__(slice(i, i + len(y)), o[i:i + len(y)] + y[:len(o) - i] * rng.uniform(.6, 1)) for i in range(0, len(o) - 10, int(r * SR))]; return o
def corta(y, d): n = int(d * SR); return y if len(y) <= n else y[:n] * np.clip((n - np.arange(n)) / (.08 * SR), 0, 1)
def sirene(d): t = tt(d); return lp(np.sin(2 * np.pi * np.cumsum(780 + 330 * np.sin(2 * np.pi * .75 * t)) / SR) + .3 * np.sin(4 * np.pi * np.cumsum(780 + 330 * np.sin(2 * np.pi * .75 * t)) / SR), 2600) * .20 * env(len(t), .4, .6)
def cachorro(): u = lambda: (bp(saw(210, .13, 20) + noise(.13) * .4, 400, 1700)) * env(int(.13 * SR), .006, .06) * 1.3; z = np.zeros(int(.16 * SR)); return np.r_[u(), z, u(), z, z, z, u()]
def buzina(): return sum(lp(sq(x, .5), 2600) for x in (392, 494)) * env(int(.5 * SR), .01, .05) * .28
def pneu(): t = tt(.9); return (np.sin(2 * np.pi * np.cumsum(1150 + 120 * np.sin(2 * np.pi * 9 * t) - 300 * t) / SR) * .3 + bp(noise(.9), 900, 2600) * .5) * env(len(t), .03, .4) * .55
def riso(): o = [sum((balbucio(.16, 150 + 60 * j, 1, .5) for j in range(3))) * env(int(.16 * SR), .01, .06) for _ in range(5)]; return np.concatenate(o)
SFX = dict(
 impacto=lambda d: np.r_[sweep(120, 30, 1.2, .4) * np.exp(-tt(1.2) * 3.2) * 1.2 + lp(noise(1.2), 1800) * np.exp(-tt(1.2) * 9) * .7], cidade=lambda d: lp(noise(d), 380) * .16 * env(int(d * SR), .5, .8), motor=lambda d: motor(min(d, 9)), motorrapido=lambda d: motor(min(d, 11), 84, 112, .6),
 teclas=lambda d: sum_(d if d < 4 else 4, .115, lambda: bp(noise(.03), 1500, 6000) * np.exp(-tt(.03) * 130) * .5), msn=lambda d: ping([79, 84, 88], .11, .6), yeah=lambda d: ping([72, 76, 79, 84], .07, .5, lambda n, q: brass(n, .22)), pulo=lambda d: sweep(260, 760, .22) * env(int(.22 * SR), .01, .1) * .35, chave=lambda d: ping([98, 101, 96, 103], .05, .25) * 1.2,
 grana=lambda d: np.r_[ping([88, 93], .07, .9) * 1.5], perda=lambda d: ping([69, 65, 60], .13, .5, lambda n, q: lp(sq(f(n), .16), 1800) * env(int(.16 * SR), .005, .05)) * .6, interfone=lambda d: ping([76, 72], .35, .9), portao=lambda d: (motor(1.1, 90, 96, .16) + bp(noise(1.1), 1800, 3000) * .05), disco=lambda d: disco(), brilho=lambda d: ping([84, 88, 91, 95, 100, 103], .07, 1.0) * .6, pop=lambda d: sweep(380, 1100, .09) * env(int(.09 * SR), .004, .04) * .6,
 porta=lambda d: soco() * .7, fofoca=lambda d: balbucio(min(d, 3.5), 300, 3, .10), cachorro=lambda d: cachorro() * .28, passo=lambda d: sweep(80, 36, .3, .5) * np.exp(-tt(.3) * 12) * 1.1, pacote=lambda d: bp(noise(.3), 2000, 8000) * env(int(.3 * SR), .05, .15) * (.6 + .4 * np.sin(2 * np.pi * 23 * tt(.3))) * .6, metal=lambda d: sum(np.sin(2 * np.pi * x * tt(.8)) * np.exp(-tt(.8) * 7) for x in (830, 1310, 2170, 3290)) * .2, riso=lambda d: riso() * .7,
 tijolo=lambda d: np.r_[soco() * 1.2, np.zeros(1000)] + np.r_[bp(noise(.2), 200, 1500) * np.exp(-tt(.2) * 22), np.zeros(1000)] * 1.1, alarme=lambda d: np.concatenate([sq(880, .09) * env(int(.09 * SR), .004, .02), sq(1175, .09) * env(int(.09 * SR), .004, .02)] * 4) * .16, pneu=lambda d: pneu(), buzina=lambda d: buzina(), multidao=lambda d: multidao(min(d, 12)), puf=lambda d: lp(noise(.4), 1500) * env(int(.4 * SR), .01, .3, .1) * 1.4 + np.r_[sweep(300, 900, .15) * .3 * env(int(.15 * SR), .01, .08), np.zeros(int(.4 * SR) - int(.15 * SR))],
 ok=lambda d: ping([76, 81, 88], .07, .6), giro=lambda d: bp(noise(.7), 500, 2600) * np.sin(np.pi * tt(.7) / .7) ** 2 * .8, queda=lambda d: soco() * 1.2, corrida=lambda d: passos(min(d, 6)), corrente=lambda d: sum_(.6, .06, lambda: hp(noise(.05), 5000) * np.exp(-tt(.05) * 80) * .4), relogio=lambda d: sum_(7, .357, lambda: bp(noise(.025), 1800, 5000) * np.exp(-tt(.025) * 160) * .9), choro=lambda d: np.concatenate([lp(saw(420 + 60 * (i % 2), .22, 8), 1500) * env(int(.22 * SR), .05, .12) * .12 for i in range(4)]), aperto=lambda d: ping([48, 43], .3, .3, lambda n, q: lp(sq(f(n), .22), 500)) * .6,
 soco=lambda d: soco(), coro=lambda d: sum(pad(n, 2.6, 2400) for n in (72, 76, 79, 84)) * .6, vidro=lambda d: (hp(noise(.7), 3500) * np.exp(-tt(.7) * 9) * .8 + sum(np.sin(2 * np.pi * x * tt(.7)) * np.exp(-tt(.7) * 14) for x in (3100, 4300, 5900)) * .2), faisca=lambda d: hp(noise(.35), 2500) * (rng.random(int(.35 * SR)) > .96).astype(float) * 1.6 + sq(100, .35) * .08, partida=lambda d: np.r_[motor(.7, 30, 34, .6), motor(.9, 50, 110, .7)],
 sirene=lambda d: sirene(min(d, 4.5)), discar=lambda d: ping([85, 88, 90, 83], .15, .12, lambda n, q: (np.sin(2 * np.pi * f(n) * tt(.1)) + np.sin(2 * np.pi * f(n) * .72 * tt(.1))) * .16), grilo=lambda d: np.sin(2 * np.pi * 4300 * tt(min(d, 4.2))) * (np.sin(2 * np.pi * 28 * tt(min(d, 4.2))) > .2) * (np.sin(2 * np.pi * 1.6 * tt(min(d, 4.2))) > .1) * .035,
 wasted=lambda d: lp(sum(saw(f(n), 2.8, 16, .008) for n in (33, 40, 45, 48)), 800) * env(int(2.8 * SR), .02, 1.6) * .55 + np.r_[sweep(90, 28, 1.6, .5) * np.exp(-tt(1.6) * 2), np.zeros(int(2.8 * SR) - int(1.6 * SR))], missao=lambda d: ping([60, 64, 67, 72, 76, 79], .11, 1.4, lambda n, q: brass(n, .9) + brass(n + 12, .9) * .5) * .7)
def sum_(d, st, fn):
    o = np.zeros(int((d + .2) * SR)); t = 0.
    while t < d: y = fn(); i = int(t * SR); o[i:i + len(y)] += y * rng.uniform(.6, 1); t += st * (rng.uniform(.6, 1.5) if st < .3 else 1)
    return o
fal = [n for _, n, _ in L['sfx'] if n not in SFX]
if fal: sys.exit('sem efeito: ' + ' '.join(set(fal)))
mus = np.zeros((N, 2)); fx = np.zeros((N, 2)); voz = np.zeros(N)
for a, z, nome in L['mus']:
    fn, g = MUS[nome]; d = z - a; rng = np.random.default_rng(zlib.crc32(nome.encode())); x = fn(d, a)[:int((d + .35) * SR)]; x = x / (np.sqrt((x ** 2).mean()) + 1e-9) * .13 * g / .6
    n = len(x); w = np.clip(np.arange(n) / (.03 * SR), 0, 1) * np.clip((n - np.arange(n)) / (.4 * SR), 0, 1); i = int(a * SR); n = min(n, N - i); mus[i:i + n] += (x * w[:, None])[:n]
def soma(t, y, g=1., p=0.): i = int(t * SR); y = y[:N - i]; fx[i:i + len(y), 0] += y * g * min(1, 1 - p); fx[i:i + len(y), 1] += y * g * min(1, 1 + p)
for j, (t, n, d) in enumerate(L['sfx']): soma(t, corta(SFX[n](max(.3, d)), max(.5, d + .15)), .42, .25 * np.sin(j * 2.4))
ant = 0
for t, v in L['st']:
    for i in range(ant, v): soma(t + (i - ant) * .09, bell(88 + 3 * i, .6), .38, .45)
    ant = v
for l in L['lines']:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f"assets/voz/{l['id']}.mp3", '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout; y = np.frombuffer(raw, np.float32).astype(float); y = hp(y, 80); act = np.abs(y) > .02; y = y / np.sqrt((y[act] ** 2).mean()) * .19; y = np.tanh(y * 1.25) / 1.1; i = int(l['t'] * SR); y = y[:N - i]; voz[i:i + len(y)] += y
e = lfilter([.0004], [1, -.9996], np.abs(voz)); e = np.maximum(e, np.r_[e[int(.12 * SR):], np.zeros(int(.12 * SR))]); duck = 1 - .62 * np.clip(e / .035, 0, 1); duck = lfilter([.0008], [1, -.9992], duck - 1) + 1
mix = mus * duck[:, None] + fx * (.55 + .45 * duck)[:, None] + voz[:, None]
fim = np.clip((DUR - np.arange(N) / SR) / 1.8, 0, 1); mix = np.tanh(mix * fim[:, None] * 1.15); wavfile.write('build/trilha.wav', SR, (mix / np.abs(mix).max() * .95 * 32767).astype(np.int16))
for args in (['-b:a', '160k', 'build/trilha.mp3'], ['-c:a', 'aac', '-b:a', '176k', 'build/trilha.m4a']): subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'build/trilha.wav', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=11', '-ar', '44100', '-t', f'{DUR:.3f}', *args], check=True)
rms = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); act = np.abs(voz) > .01; print(f'voz {rms(voz[act]):.1f} dB | música sob voz {rms((mus * duck[:, None])[act]):.1f} dB | música livre {rms(mus[~act]):.1f} dB | sfx {rms(fx):.1f} dB')
