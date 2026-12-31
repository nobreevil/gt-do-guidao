"""Contexto das partes 2 a 21 (logo depois do gancho), para quem chega pelo feed.
python3 v3/bem/contexto.py corta <pasta>  → corta X1.mp3 e X2.mp3 (com X1.json e X2.json: [[palavra, início, fim], …]) em voz/x02.wav … x21.wav e grava voz/contexto_w.json
python3 v3/bem/contexto.py                → junta tempos, cenas e etiquetas em voz/contexto.json
C: parte → cenas (palavra em que entra, plano, segundo do plano[, congela depois de]) e etiquetas (palavra em que entra, palavra em que sai, nome, papel). '' = começo ou fim; 'palavra+' = segunda vez que ela aparece."""
import json, os, re, subprocess, sys, unicodedata, numpy as np
D = os.path.dirname(os.path.abspath(__file__)) + '/voz/'; SR = 44100; V = 1.06; INI = .10
limpa = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower()).encode('ascii', 'ignore').decode())
ARTHUR = lambda a, b, p='PM. É ele quem conta a história': (a, b, 'ARTHUR', p); MAE = lambda a, b, p='Doente do coração': (a, b, 'MÃE', p)
JU = lambda a, b, p: (a, b, 'JULIANA', p); YURI = lambda a, b, p='Parceiro dele na polícia': (a, b, 'YURI', p); FER = lambda a, b: (a, b, 'FERRUGEM', 'O chefe do morro')
C = {
 2: ([('', 'p_doutor', 1.0), ('minha', 'b_hcpm', 2.0), ('ganhava', 'a_carteira', 1.6)], [MAE('minha', 'e', 'Precisa operar o coração'), ARTHUR('ganhava', '')]),
 3: ([('', 'p_sofa', 1.0), ('que', 'p_doutor', 1.9), ('rua', 'p_blitz', 2.6)], [MAE('minha', 'que'), ARTHUR('rua', '')]),
 4: ([('', 'c_encolha', .3), ('acabei', 'v_moca', 1.0), ('dois', 'v_assalto', .2), ('viaduto', 'v_foge', .6)], [ARTHUR('eu', 'acabei'), ('salvar', 'dois', 'A MOÇA', 'Estuda na PUC')]),
 5: ([('', 'v_moca', 1.0), ('assalto', 'v_porrada', .5), ('ela', 'v_pesq', 7.0), ('sumiu', 'd_zapzap', .3)], [('patricinha', 'assalto', 'A MOÇA', 'Estuda na PUC'), ARTHUR('sumiu', '')]),
 6: ([('', 'c_encolha', .3), ('salvei', 'v_moca', 1.0), ('agora', 'l_zap', 3.0), ('lugar', 'd_suco', 3.0)], [ARTHUR('eu', 'salvei'), JU('ela', 'agora', 'Estuda na PUC')]),
 7: ([('', 'd_netflix', 1.0), ('mas', 'l_lugar', .6), ('patricinha', 'v_moca', 1.0)], [MAE('minha', 'mas'), JU('apaixonei', '', 'A patricinha da PUC')]),
 8: ([('', 's_remedio', 1.0), ('pra', 's_alianca', .8), ('essa', 'l_toda', 2.6)], [ARTHUR('tirei', 'mae'), JU('essa', '', 'O amor da vida dele')]),
 9: ([('', 's_pedido', .3), ('descobri', 'e_renan', .5)], [JU('mulher', 'descobri', 'O amor da vida do Arthur'), ('descobri', '', 'RENAN', 'O namorado dela')]),
 10: ([('', 'f_bruxelas', 5.0), ('o', 's_remedio', 1.0), ('comecou', 'f_embora', 2.0)], [JU('mulher', 'o', 'Foi embora do país'), ARTHUR('comecou', '')]),
 11: ([('', 'f_termas', 1.6), ('remedio', 'f_maeespera', .6), ('ai', 'f_toca', 3.6)], [ARTHUR('gastei', 'remedio'), MAE('remedio', 'ai')]),
 12: ([('', 'f_viva', 5.0), ('custa', 'f_maeespera', .6), ('entao', 'f_carta', 2.0), ('pior', 'g_fal', .2)], [('cirurgia', 'custa', 'O MÉDICO', 'Deu até o fim do ano'), MAE('custa', 'entao'), ARTHUR('pior', '')]),
 13: ([('', 'g_sacola', 1.6), ('cirurgia', 'f_viva', 5.0), ('meu', 'y_flagra', .8)], [ARTHUR('eu', 'cirurgia'), YURI('parceiro', '')]),
 14: ([('', 'y_trato', 2.0), ('ajudo', 'g_deduro', 1.0), ('e+', 'g_sacola', 2.6), ('salvar', 'f_maeespera', .6)], [YURI('yuri', 'e+', 'Parceiro. Sonha em entrar pro BOPE'), MAE('minha', '')]),
 15: ([('', 'm_coronel', 2.0), ('atras', 'm_ferrugem', 2.0), ('e', 'm_jornais', 1.0)], [('gente', 'atras', 'CORONEL', 'Deu a missão'), FER('ferrugem', 'e')]),
 16: ([('', 'g_sacola', 1.6), ('salvar', 'p_sofa', 1.0), ('chefe', 'm_ferrugem', 2.0)], [ARTHUR('eu', 'salvar'), MAE('salvar', 'chefe'), FER('chefe', '')]),
 17: ([('', 'm_rende', .4), ('familia', 'm_atras', 2.0), ('eu', 'i_baixa', 2.0), ('bope', 'm_elite', 1.2)], [FER('ferrugem', 'familia'), ('yuri', 'bope', 'ARTHUR E YURI', 'Os dois PMs')]),
 18: ([('', 'i_sacola', 1.0), ('calado', 'i_parede', 2.0), ('era', 'i_chora', 1.0)], [ARTHUR('era', '')]),
 19: ([('', 's_pedido', .8), ('foi', 'f_embora', 2.0), ('agora', 'w_sombra', .8), ('quer', 'l_lugar', .6)], [JU('juliana', 'foi', 'O amor da vida dele'), ARTHUR('agora', 'quer', 'Agora é do BOPE')]),
 20: ([('', 'j_desculpa', 2.0), ('gravida', 'w_gravida', .8), ('mandei', 'w_guerra', 2.0), ('so', 'w_farda', .6)], [JU('juliana', 'mandei', 'Grávida do Arthur'), ARTHUR('mandei', '', 'Agora é do BOPE')]),
 21: ([('', 'z_viu', 2.0), ('vou', 'k_filho', .4), ('nao', 'w_super', 2.0)], [JU('filho', 'nao', 'Espera um filho dele'), ARTHUR('nao', '', 'Sargento do BOPE')]),
}
if len(sys.argv) > 2:
    from scipy.io import wavfile
    P, W = sys.argv[2], {}; k = 2
    for b in ('X1', 'X2'):
        T = json.load(open(f'{P}/{b}.json')); F, a = [[]], 0
        for w in T:
            if w[0] == '[long': F.append([]); continue
            if w[0][0] == '[' or w[0] == 'pause]': continue
            F[-1].append(w)
        y = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{P}/{b}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32); h = SR // 100; e = np.sqrt((y[:len(y) // h * h].reshape(-1, h) ** 2).mean(1)); v = e > .035 * np.percentile(e, 95)
        def vao(t0, t1):  # maior silêncio entre o começo da última palavra e o da primeira palavra seguinte
            i0, i1 = int(t0 * 100), min(len(v), int(t1 * 100) + 40); m, i = (0, i0, i0), i0
            while i < i1:
                if v[i]: i += 1; continue
                j = i
                while j < i1 and not v[j]: j += 1
                m = max(m, (j - i, i, j)); i = j
            return m
        G = [vao(F[s][-1][1] + .1, F[s + 1][0][1]) for s in range(len(F) - 1)]
        for s, f in enumerate(F):
            i = int(np.where(v)[0][0]) if s == 0 else G[s - 1][2]; j = int(np.where(v)[0][-1]) if s == len(F) - 1 else G[s][1]; i, j = max(0, i - 4), min(len(e), j + 9); i = int(f[0][1] * 100) - 12 if f[0][1] - i / 100 > .3 else i; z = y[i * h:j * h].copy(); z[:500] *= np.linspace(0, 1, 500); z[-2200:] *= np.linspace(1, 0, 2200); n = f'x{k:02d}'
            wavfile.write(D + '_x.wav', SR, (np.clip(z, -1, 1) * 32767).astype(np.int16)); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', D + '_x.wav', '-af', f'atempo={V}', D + n + '.wav'], check=True)
            W[k] = dict(txt=' '.join(w[0] for w in f), w=[round(max(0, (w[1] - i / 100) / V), 2) for w in f], v=round((j - i) / 100 / V, 2)); print(n, W[k]['v'], 'pausa antes', G[s - 1][0] / 100 if s else 0, 'primeira', W[k]['w'][0], 'última', W[k]['w'][-1], W[k]['txt'][-22:]); k += 1
    os.remove(D + '_x.wav'); json.dump(W, open(D + 'contexto_w.json', 'w'), ensure_ascii=False); sys.exit()
W = {int(k): v for k, v in json.load(open(D + 'contexto_w.json')).items()}; X = {}; q = lambda s: round(s * 24) / 24
for k, w in W.items():
    ws = [limpa(a) for a in w['txt'].split()]
    def em(a, de=0):
        n = 1 if a[-1:] == '+' else 0; L = [i for i, x in enumerate(ws) if x == limpa(a) and w['w'][i] >= de - .01]
        if len(L) <= n: raise SystemExit(f'parte {k}: sem a palavra {a}')
        return INI + w['w'][L[n]]
    d = q(INI + w['v'] + .22); cenas, fichas = C[k]; T, u = [], 0
    for c in cenas: u = q(em(c[0], u - INI) - .05) if c[0] else 0; T.append(u)
    T.append(d); FI = []
    for a, b, n, p in fichas: i = em(a, FI[-1][0] if FI else 0) - .05; FI.append([round(max(.12, i), 2), round(em(b, i) - .08 if b else d, 2), n, p])
    X[k] = dict(d=d, txt=w['txt'], q='N', w=[round(INI + a, 2) for a in w['w']], flash=[[c[1], c[2], T[i], round(T[i + 1] - T[i], 3), *c[3:]] for i, c in enumerate(cenas)], ficha=FI); print(k, d, [(f[0], round(f[3], 1)) for f in X[k]['flash']], [(f[2], round(f[1] - f[0], 1)) for f in FI])
json.dump(X, open(D + 'contexto.json', 'w'), ensure_ascii=False, separators=(',', ':'))
