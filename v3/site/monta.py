# junta a página de downloads em dist/site: python3 v3/site/monta.py  (precisa de dist/hq, dist/previa e dist/capas)
import glob, json, os, shutil, subprocess
os.chdir(os.path.dirname(os.path.abspath(__file__)) + '/../..'); D = 'dist/site'; shutil.rmtree(D, True); os.makedirs(D); A = []; P = 30 * 2**20  # a página aceita até 32 MB por arquivo: o vídeo vai em pedaços e é juntado no navegador
for n in range(9):
    f = f'dist/hq/so-vim-de-carona-{"parte-%d" % n if n else "filme-completo"}.mp4'; s = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f])); b = open(f, 'rb').read(); L = []
    for i in range(0, len(b), P): L.append(f'v{n}-{i // P}.bin'); open(f'{D}/{L[-1]}', 'wb').write(b[i:i + P])
    A.append(dict(nome=os.path.basename(f), bytes=len(b), dur=f'{int(round(s)) // 60}:{int(round(s)) % 60:02d}', partes=L))
for f in glob.glob('dist/previa/p*.mp4') + glob.glob('dist/capas/capa-*.jpg') + ['v3/site/index.html']: shutil.copy(f, D)
open(f'{D}/arquivos.js', 'w').write('const ARQ = ' + json.dumps(A, indent=1) + ';\n')
