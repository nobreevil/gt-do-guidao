"""Contexto de cada parte (depois do gancho), para quem chega pelo feed: python3 v3/contexto.py  → grava o campo x em serie.json
Tempos em segundos da gravação original; contexto.mp3 é ela acelerada em V. cenas: (instante da fala, plano, segundo do plano, congela depois de)."""
import json
V = 1.08; q = lambda s: round(s * 24) / 24
C = {
 2: ((.12, 6.3), [(.12, 'aceitou', 1.0), (3.36, 'pai2', 1.4), (4.6, 'maistres', .9)],
     [(.12, 'QUATRO MESES'), (.88, 'DE *MSN* PRA ELA'), (1.92, 'ACEITAR SAIR COMIGO'), (3.36, 'PEGUEI O CARRO'), (3.88, 'DO MEU *PAI*'), (4.6, 'E ELA TROUXE'), (5.34, '*TRÊS AMIGAS*')], []),
 3: ((7.9, 14.3), [(7.9, 'vamos', 1.4), (9.1, 'perfume', .6), (10.5, 'trafico', 1.6), (12.75, 'gigante', 1.9, .3)],
     [(7.9, 'FUI LEVAR A CAROLINE'), (8.9, 'E AS AMIGAS'), (9.48, 'PRA UMA *RAVE*'), (10.5, 'NO CAMINHO,'), (11.2, 'ELAS PARARAM'), (11.84, 'PRA COMPRAR *DROGA*'), (12.72, 'COM ESSE CARA:'), (13.64, 'O *GUIDÃO*')], [(12.9, 14.4, 'GUIDÃO', 'Traficante. Vai pegar carona com a gente')]),
 4: ((15.55, 22.0), [(15.55, 'deusa', 1.6), (18.1, 'evaporou', 1.4), (19.0, 'pula', 1.4, .5), (20.7, 'evaporou', 2.6)],
     [(15.55, 'VIM PRA *RAVE*'), (16.3, 'COM A GAROTA'), (16.88, 'DOS MEUS SONHOS'), (18.1, 'ELA ME *LARGOU*'), (19.0, 'E O TRAFICANTE'), (19.76, 'QUE VEIO COM A GENTE'), (20.7, 'SUMIU COM'), (21.1, 'A *CHAVE* DO CARRO')], [(15.7, 18.0, 'CAROLINE', 'A garota dos meus sonhos'), (19.1, 20.65, 'GUIDÃO', 'Traficante. Pegou carona com a gente')]),
 5: ((23.25, 29.5), [(23.25, 'pula', 1.4, .5), (24.88, 'evaporou', 2.6), (26.86, 'chefe1', 1.0, .5), (28.82, 'dez', 1.2)],
     [(23.25, 'DEI *CARONA*'), (23.84, 'PRA UM TRAFICANTE'), (24.88, 'E ELE SUMIU'), (25.52, 'COM A *CHAVE*'), (25.92, 'DO MEU CARRO'), (26.86, 'AGORA O *CHEFE* DELE'), (27.88, 'QUER ACHAR ELE'), (28.82, 'E PEGOU *EU*')], [(23.45, 24.86, 'GUIDÃO', 'O traficante'), (27.0, 28.75, 'CHEFE', 'Quer o Guidão de qualquer jeito')]),
 6: ((30.82, 38.2), [(30.82, 'corrida', .6), (32.4, 'gigante', 1.9, .5), (34.84, 'cerco', 1.2), (36.06, 'verdade', 3.7, .6), (37.0, 'treco', 1.6)],
     [(30.82, 'OS CAPANGAS DO CHEFE'), (31.92, 'TÃO ATRÁS DO *GUIDÃO*'), (33.0, 'O TRAFICANTE'), (33.64, 'QUE EU TROUXE DE CARONA'), (34.84, 'E SOBROU PRA *MIM*'), (36.06, 'LEMBRA DA *FERNANDA*'), (37.0, 'QUE *DESMAIOU*'), (37.52, 'QUANDO EU BEIJEI?')], [(32.5, 34.8, 'GUIDÃO', 'Traficante. Sumiu com a minha chave'), (36.15, 36.98, 'FERNANDA', 'Prima da Caroline')]),
 7: ((39.36, 45.2), [(39.36, 'pula', 1.4, .5), (40.92, 'corrida', .6), (42.1, 'cerco', 1.2), (43.24, 'capoeira', 1.2)],
     [(39.36, 'DEI *CARONA*'), (39.96, 'PRA UM TRAFICANTE'), (40.92, 'E UMA *GANGUE* INTEIRA'), (42.04, 'VEIO ATRÁS DA GENTE'), (43.24, 'MINHA ÚNICA SAÍDA'), (44.24, 'ERA FUGIR COM *ELE*')], [(39.5, 40.9, 'GUIDÃO', 'O traficante'), ]),
 8: ((46.34, 52.1), [(46.34, 'cinco', .8), (47.28, 'haha', 2.6, .6), (50.1, 'corrida2', .3)],
     [(46.34, 'FUGI DE UMA *GANGUE*'), (47.28, 'COM O *GUIDÃO*'), (48.06, 'O TRAFICANTE'), (48.72, 'QUE PEGOU CARONA COMIGO'), (50.1, 'AÍ ELE PAROU'), (50.72, 'O CARRO NUMA'), (51.3, 'RUA *DESERTA*')], [(47.5, 50.05, 'GUIDÃO', 'Traficante. Pegou carona comigo')]),
}
E = json.load(open('v3/serie.json'))
for e in E:
    e.pop('x', None)
    if e['n'] in C:
        (a, b), cenas, txt, ficha = C[e['n']]; r = lambda s: (s - a) / V + .08; d = q((b - a) / V + .2); T = [0] + [q(r(c[0])) for c in cenas[1:]] + [d]
        e['x'] = dict(d=d, g=[a / V, b / V], flash=[[c[1], c[2], T[i + 1] - T[i], *c[3:]] for i, c in enumerate(cenas)], c=[[round(r(s), 2), t] for s, t in txt], ficha=[[round(r(f[0]), 2), round(min(r(f[1]), d), 2), *f[2:]] for f in ficha])
    e['dur'] = e['h'] + e.get('x', {}).get('d', 0) + e['corpo'] + e['r'] + e['c']; print(e['n'], round(e.get('x', {}).get('d', 0), 2), round(e['dur'], 2))
json.dump(E, open('v3/serie.json', 'w'), ensure_ascii=False)
