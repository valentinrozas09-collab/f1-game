"""Baja de Overture Maps (S3 público) solo lo que rodea a cada circuito y lo guarda en la carpeta actual.
Uso: python descargar-overture.py building building_part land_use land water infrastructure segment
SOLO=circuito1,circuito2 limita la descarga. Necesita: requests, pyarrow, node."""
import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import requests,re,io,json,struct,sys,time
from concurrent.futures import ThreadPoolExecutor
import pyarrow.parquet as pq, pyarrow as pa
B="https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/";R="release/2026-12-16.0/"
import subprocess
O=json.loads(subprocess.check_output(['node','-e',f"import('{RAIZ}/js/circuits-data.js').then(m=>console.log(JSON.stringify(m.ORIGEN)))"]));SOLO=[x for x in os.environ.get('SOLO','').split(',') if x]
if SOLO:O={k:O[k] for k in SOLO}
ext=json.loads(subprocess.check_output(['node','-e',f"import('{RAIZ}/js/circuits-data.js').then(m=>{{const o={{}};for(const k in m.TRAZADOS){{const p=m.TRAZADOS[k];o[k]=[Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))]}}console.log(JSON.stringify(o))}})"]))
import math
M=450;BB={}
for k,(lo,la) in O.items():
  kx=math.cos(math.radians(la))*111320;x0,y0,x1,y1=ext[k];BB[k]=(lo+(x0-M)/kx,la+(y0-M)/111132,lo+(x1+M)/kx,la+(y1+M)/111132)
json.dump(BB,open('bb.json','w'))
S=requests.Session();ad=requests.adapters.HTTPAdapter(pool_maxsize=40,max_retries=4);S.mount('https://',ad)
def ls(p):
  out=[];t=None
  while 1:
    q={'list-type':2,'prefix':p}
    if t:q['continuation-token']=t
    x=S.get(B,params=q).text;out+=[(a,int(b)) for a,b in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',x)]
    m=re.search(r'<NextContinuationToken>([^<]+)',x)
    if not m:return out
    t=m[1]
def rng(k,a,n):return S.get(B+k,headers={'Range':f'bytes={a}-{a+n-1}'},timeout=60).content
class F(io.RawIOBase):
  def __init__(s,k,z,tail):s.k,s.z,s.p,s.t=k,z,0,tail
  def seekable(s):return True
  def readable(s):return True
  def seek(s,o,w=0):s.p=o if w==0 else s.p+o if w==1 else s.z+o;return s.p
  def tell(s):return s.p
  def read(s,n=-1):
    if n<0:n=s.z-s.p
    if n==0:return b''
    st=s.z-len(s.t);d=s.t[s.p-st:s.p-st+n] if s.p>=st else rng(s.k,s.p,n);s.p+=len(d);return d
def meta(kz):
  k,z=kz;e=rng(k,z-65536 if z>65536 else 0,min(z,65536));n=struct.unpack('<I',e[-8:-4])[0]+8
  if n>len(e):e=rng(k,z-n,n)
  f=pq.ParquetFile(pa.PythonFile(F(k,z,e),'r'));md=f.metadata;sc=[md.row_group(0).column(i).path_in_schema for i in range(md.num_columns)];ix=[sc.index('bbox.'+c) for c in('xmin','ymin','xmax','ymax')];hit=[]
  for g in range(md.num_row_groups):
    rg=md.row_group(g);st=[rg.column(i).statistics for i in ix]
    for c,b in BB.items():
      if st[0].min<=b[2] and st[2].max>=b[0] and st[1].min<=b[3] and st[3].max>=b[1]:hit.append((c,g))
  return k,z,e,hit
def run(th,ty,cols):
  t=time.time();L=ls(f'{R}theme={th}/type={ty}/');print(th,ty,len(L),sum(z for _,z in L)/1e9,flush=True);out={c:[] for c in BB}
  with ThreadPoolExecutor(24) as ex:H=[h for h in ex.map(meta,L) if h[3]]
  J=[(h,g) for h in H for g in {g for _,g in h[3]}];print(' rg',len(J),time.time()-t,flush=True)
  def rd(j):
    h,g=j;f=pq.ParquetFile(pa.PythonFile(F(h[0],h[1],h[2]),'r'));names=[c for c in cols if c in f.schema_arrow.names];return f.read_row_group(g,columns=names).to_pylist()
  with ThreadPoolExecutor(8) as ex:
    for rows in ex.map(rd,J):
      for r in rows:
        b=r['bbox']
        for c,q in BB.items():
          if b['xmin']<=q[2] and b['xmax']>=q[0] and b['ymin']<=q[3] and b['ymax']>=q[1]:
            r2={k:v for k,v in r.items()};r2['geometry']=r['geometry'].hex();out[c].append(r2)
  json.dump(out,open(f'{ty}.json','w'),default=str);print(' ',{c:len(v) for c,v in out.items()},round(time.time()-t),flush=True)
C={'segment':('transportation',['geometry','bbox','class','subtype','names','subclass']),'building':('buildings',['geometry','bbox','height','num_floors','class','subtype','names','has_parts','min_height']),'building_part':('buildings',['geometry','bbox','height','num_floors','min_height']),
'land_use':('base',['geometry','bbox','class','subtype','names']),'land':('base',['geometry','bbox','class','subtype','names']),'water':('base',['geometry','bbox','class','subtype','names']),'infrastructure':('base',['geometry','bbox','class','subtype','names','height'])}
for t in sys.argv[1:]:run(C[t][0],t,C[t][1])
