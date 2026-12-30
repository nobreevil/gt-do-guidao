"""Resume a saída do varre.mjs, do pior para o menor: python3 v3/lista.py varre.txt [nota mínima, 3.5]"""
import re,sys
L=[];pl=''
for l in open(sys.argv[1]):
    if l.startswith('=='): pl=l[3:].strip()
    m=re.match(r'\s+([\d.]+) cm\s+(.*?)\s+\((\d+) vért., quadros (\S+), pior (\d+)',l)
    if m: L.append((float(m[1])*int(m[3])**.5,pl,m[1],m[2],int(m[3]),m[4],m[5]))
print(len(L)); D={}
for x in sorted(L,reverse=True):
    if x[0]>float(sys.argv[2] if len(sys.argv)>2 else 3.5): D.setdefault(x[1],[]).append(f'{x[3]} {x[2]}cm/{x[4]}v q{x[5]}!{x[6]}')
for k,v in D.items(): print(k,'|',' ; '.join(v[:6]))
