"""Voz provisória: duração estimada e boca sintética para cada fala de falas2.txt, sem gastar crédito. Some quando a gravação de verdade chega (vozes2.py troca fala por fala)."""
import json, re, math, sys
PI = ['sexo anal', 'bucetinha', 'buceta', 'pirocas', 'piroca', 'goza']; V = dict(N=15.3, A=15.6, J=14.6, M=13.2, Y=16.2, B=15.0, D=14.6, R=12.4, C=13.2, S=14.0, V=15.0, F=14.0); LENTO = dict(softly=.9, whispers=.85, emotional=.9, cold=.92, quietly=.9, broken=.82, empty=.85, crying=.88, sad=.88, tired=.92, solemn=.95, excited=1.08, furious=1.08, screaming=1.0, shouting=1.05, deadpan=.96, tenderly=.92, gently=.9)
def censura(t):
    for p in PI: t = re.sub(r'\b' + p + r'\b', '*%#!', t, flags=re.I)
    return t
def fala(q, d, t):
    r = V[q] * LENTO.get(d.split()[0], 1); t = re.sub(r'\[.*?\] ?', '', t); e = []
    for w in t.split(): # cada sílaba abre e fecha a boca; pontuação vira pausa
        n = max(2, round(len(w) / (r * 1.18) * 24)); k = max(1, len(re.findall('[aeiouáéíóúâêôãõ]+', w.lower())))
        e += [round(.18 + .8 * abs(math.sin(math.pi * k * (i + .5) / n)), 2) for i in range(n)]
        e += [.02] * (11 if w[-1] in '.!?' else 9 if w.endswith(':') else 6 if w[-1] in ',;' else 1)
    while e[-1] < .05: e.pop()
    return dict(d=round(len(e) / 24 + .08, 2), txt=censura(t), q=q, env=e + [0, 0], prov=1)
R = {}
for l in open('v3/bem/falas2.txt'):
    p = l.rstrip('\n').split('|')
    if len(p) == 4 and l[0] != '#': R[p[0]] = fala(p[1], p[2], p[3])
if __name__ == '__main__':
    json.dump(R, open('v3/bem/voz/falas2.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(len(R), 'falas', round(sum(v['d'] for v in R.values())), 's')
    for k in 'abcdefghijk': print(k, round(sum(v['d'] for i, v in R.items() if i[0] == k)), end='  ')
