# junta a página de downloads em dist/site: python3 v3/site/monta.py  (precisa de dist/final, dist/previa/p0.mp4 e dist/capas)
# As 8 partes sobem inteiras como anexos da página (até 32 MB cada); os endereços ficam em v3/site/anexos.json, na ordem 1 a 8.
# O filme passa de 32 MB: vai em pedaços de 30 MB e é juntado no navegador.
import glob, json, os, shutil, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/../..'); D = 'dist/site'; shutil.rmtree(D, True); os.makedirs(D); A = []; P = 30 * 2**20
X = json.load(open('v3/site/anexos.json')) if os.path.exists('v3/site/anexos.json') else [f'x{n}' for n in range(1, 9)]
for n in range(9):
    f = f'dist/final/so-vim-de-carona-{"parte-%d" % n if n else "filme-completo"}.mp4'; s = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])); L = [X[n - 1]] if n else []
    if not n:
        b = open(f, 'rb').read()
        for i in range(0, len(b), P): L.append(f'v0-{i // P}.{"bin" if i else "mp4"}'); open(f'{D}/{L[-1]}', 'wb').write(b[i:i + P])
    A.append(dict(nome=os.path.basename(f), bytes=os.path.getsize(f), dur=f'{int(round(s)) // 60}:{int(round(s)) % 60:02d}', previa=L[0] if n else 'p0.mp4', partes=L))
for f in ['dist/previa/p0.mp4', 'v3/site/index.html'] + glob.glob('dist/capas/capa-*.jpg'): shutil.copy(f, D)
open(f'{D}/arquivos.js', 'w').write('const ARQ = ' + json.dumps(A, indent=1) + ';\n')
