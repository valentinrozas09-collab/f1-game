"""Baja la altura del terreno (Terrain Tiles, S3 público) y guarda dem-<circuito>.json en la carpeta actual.
SOLO=circuito1,circuito2 limita la descarga. Necesita: requests, numpy, pillow, node."""
import os
RAIZ=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import json,math,io,requests,numpy as np,subprocess
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
O=json.loads(subprocess.check_output(['node','-e',f"import('{RAIZ}/js/circuits-data.js').then(m=>console.log(JSON.stringify(m.ORIGEN)))"]));SOLO=[x for x in os.environ.get('SOLO','').split(',') if x]
if SOLO:O={k:O[k] for k in SOLO}
P=json.loads(subprocess.check_output(['node','-e',f"import('{RAIZ}/js/circuits-data.js').then(m=>console.log(JSON.stringify(m.TRAZADOS)))"]))
Z=15;n=2**Z
def px(lo,la):return (lo+180)/360*n*256,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n*256
C={}
def tile(k):
  if k not in C:
    r=requests.get(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{k[0]}/{k[1]}.png',timeout=30);a=np.asarray(Image.open(io.BytesIO(r.content)).convert('RGB')).astype(float);C[k]=a[...,0]*256+a[...,1]+a[...,2]/256-32768
  return C[k]
for c,(lo,la) in O.items():
  kx=math.cos(math.radians(la))*111320;p=np.array(P[c]);M=1000;x0,y0=p.min(0)-M;x1,y1=p.max(0)+M;s=20
  nx,ny=int((x1-x0)/s)+1,int((y1-y0)/s)+1;ks={(int(px(lo+x/kx,la)[0]//256),int(px(lo,la+y/111132)[1]//256)) for x in np.linspace(x0,x1,40) for y in np.linspace(y0,y1,40)}
  with ThreadPoolExecutor(12) as e:list(e.map(tile,ks))
  def at(x,y):
    u,v=px(lo+x/kx,la+y/111132);u-=.5;v-=.5;i,j=int(u),int(v);f,g=u-i,v-j;q=lambda a,b:C[(a//256,b//256)][b%256,a%256]
    return (q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g
  C.setdefault('x',None);A=np.array([[at(x0+i*s,y0+j*s) for i in range(nx)] for j in range(ny)])
  json.dump({'x0':x0,'y0':y0,'s':s,'nx':nx,'ny':ny,'h':[round(float(v),1) for v in A.ravel()]},open(f'dem-{c}.json','w'))
  d=0;o=[]
  last=None
  for i in range(len(p)+1):
    q=p[i%len(p)]
    if last is not None:d+=math.dist(q,last)
    last=q;o.append((round(d),round(float(at(*q)),1)))
  print(c,nx,ny,'min',A.min().round(1),'max',A.max().round(1));print(o[::4])
