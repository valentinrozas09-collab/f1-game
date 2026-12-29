"""Arma mapas/<circuito>.json y js/relieve-data.js con datos abiertos:
  - Overture Maps 2026-12-16 (OpenStreetMap y otros, ODbL): edificios, bosques, leca, agua, calles y árboles.
  - Terrain Tiles / Terrarium (elevation-tiles-prod en AWS): relieve.
Uso: build-mapas.py <carpeta con los datos bajados> <raíz del repo>. SOLO=circuito1,circuito2 rehace solo esos y conserva los demás."""
import json,math,os,sys,subprocess,random
import numpy as np
from shapely import wkb
from shapely.geometry import Polygon,LineString,Point,box
from shapely.ops import unary_union
from shapely.strtree import STRtree
from shapely.affinity import affine_transform
G,R=sys.argv[1:3];random.seed(4)
O=json.loads(subprocess.check_output(['node','-e',f"import('{R}/js/circuits-data.js').then(m=>console.log(JSON.stringify(m.ORIGEN)))"]));SOLO=[x for x in os.environ.get('SOLO','').split(',') if x]
if SOLO:O={k:O[k] for k in SOLO}
P=json.loads(subprocess.check_output(['node',R+'/tools/exportar-pista.mjs']))
D={t:json.load(open(f'{G}/{t}.json')) for t in('building','building_part','land_use','land','water','infrastructure','segment')}
nm=lambda r:((r.get('names') or {}).get('primary') or '') if r.get('names') else ''
SIG={'suzuka':70,'monza':90,'interlagos':38,'vegas':110,'spa':55,'spielberg':45,'austin':40,'zandvoort':45,'hungaroring':60,'barcelona':70} # suavizado del relieve en metros; el resto, 100
PLANOS=('monaco','singapur') # el satélite mide edificios: la altura sale de cfg.alturas
DEFH={'suzuka':6,'monaco':20,'monza':7,'interlagos':4.5,'vegas':9,'baku':16,'singapur':22} # altura de los edificios sin dato; el resto, 7
MAR={'yeda':0,'yas':0,'singapur':0,'zandvoort':0,'melbourne':0,'baku':-28,'montreal':None} # nivel del agua (m)
FIJAS={'Flamingo Las Vegas':60,"Harrah's Las Vegas":45,'Treasure Island Hotel and Casino':14,'Eiffel Tower':0,'Sphere':0,'Bellagio':16,'Paris Las Vegas':16}
def polis(g):
  if g.is_empty:return []
  if g.geom_type=='Polygon':return [g]
  if g.geom_type in('MultiPolygon','GeometryCollection'):return [q for h in g.geoms for q in polis(h)]
  return []
def lineas(g):
  if g.geom_type=='LineString':return [g]
  return [q for h in getattr(g,'geoms',[]) for q in lineas(h)]
def cod(co): # enteros en decímetros, primer punto absoluto y el resto en deltas
  a=[(round(x*10),round(y*10)) for x,y in co];o=[*a[0]]
  for p,q in zip(a,a[1:]):o+=[q[0]-p[0],q[1]-p[1]]
  return o
anillo=lambda p:cod(p.exterior.coords[:-1])
rel=json.loads(subprocess.check_output(['node','-e',f"import('{R}/js/relieve-data.js').then(m=>console.log(JSON.stringify(m.RELIEVE)))"]))
def esmar(c,r):
  s=r.get('subtype')
  return s=='ocean' or c=='baku' and nm(r)!='' and r['class']=='lake' or c=='montreal' and s in('river','lake','reservoir') and r['class']!='swimming_pool' or c=='singapur' and s in('reservoir','river')
for c,(lo,la) in O.items():
  T=P[c];e=T['esc'];kx=math.cos(math.radians(la))*111320*e;ky=111132*e
  geo=lambda r:affine_transform(wkb.loads(bytes.fromhex(r['geometry'])),[kx,0,0,ky,-lo*kx,-la*ky])
  x,y,tx,ty=(np.array(T[k]) for k in('x','y','tx','ty'));n=len(x);w=[np.array(m) for m in T['muro']]
  # corredor de la pista: hasta los muros más un margen; más ancho del lado de boxes
  parts=[]
  for i in range(0,n,2):
    j=(i+3)%n;q=[]
    for k,s in((i,1),(j,1),(j,-1),(i,-1)):
      d=w[0 if s>0 else 1][k]+(1.2 if T['urbano'] else 2.5)
      if T['enBoxes'][k] and T['lado']==s:d=T['hw']+27
      dd=(k*T['ds']+T['inicio'])%T['L']
      if T.get('tunel') and T['tunel'][0]-15<dd<T['tunel'][1]+15:d+=4.5
      q.append((x[k]-ty[k]*d*s,y[k]+tx[k]*d*s))
    g=Polygon(q);parts.append(g if g.is_valid else g.buffer(0))
  cor=unary_union(parts).buffer(.3);eje=LineString(list(zip(x,y))+[(x[0],y[0])]);zona=eje.buffer(420 if c!='interlagos' else 330);zona=Polygon(zona.exterior)
  # --- relieve ---
  d=json.load(open(f'{G}/dem-{c}.json'));A=np.array(d['h'],float).reshape(d['ny'],d['nx']);A=np.clip(A,max(np.percentile(A,.5),MAR.get(c) if MAR.get(c) is not None else -1e9),None)
  def at(X,Y):
    u=np.clip((X/e-d['x0'])/d['s'],0,d['nx']-1.001);v=np.clip((Y/e-d['y0'])/d['s'],0,d['ny']-1.001);i=u.astype(int);j=v.astype(int);f=u-i;g=v-j
    return (A[j,i]*(1-f)+A[j,i+1]*f)*(1-g)+(A[j+1,i]*(1-f)+A[j+1,i+1]*f)*g
  off=0
  if c not in PLANOS:
    raw=np.array(T['crudo']+[T['crudo'][0]]);dd=np.r_[0,np.cumsum(np.hypot(*np.diff(raw,axis=0).T))];m=round(dd[-1]/20);s=np.arange(m)*dd[-1]/m
    z=at(np.interp(s,dd,raw[:,0])*e,np.interp(s,dd,raw[:,1])*e);r=int(SIG.get(c,100)*3/20)+1;k=np.exp(-(np.arange(-r,r+1)*20/SIG.get(c,100))**2/2);k/=k.sum()
    # mediana móvil (quita árboles y tribunas que el satélite toma como suelo) y luego gaussiana
    z=np.array([np.median(np.take(z,range(i-3,i+4),mode='wrap')) for i in range(m)]);z=np.array([np.take(z,range(i-r,i+r+1),mode='wrap')@k for i in range(m)])
    off=z.min()-4;rel[c]=[round(float(v-off),1) for v in z];print(c,'desnivel',round(z.max()-z.min(),1),'pend. máx %',round(max(abs(np.diff(z)))/20*100,1))
  s=30;X0,X1,Y0,Y1=x.min()-900,x.max()+900,y.min()-900,y.max()+900;gx=np.arange(X0,X1+s,s);gy=np.arange(Y0,Y1+s,s);XX,YY=np.meshgrid(gx,gy)
  H=sum(at(XX+a,YY+b) for a in(-9,0,9) for b in(-9,0,9))/9-off
  M={'dem':{'x':round(X0,1),'y':round(Y0,1),'s':s,'nx':len(gx),'ny':len(gy),'h':[round(float(v)*10) for v in H.ravel()]}}
  # --- edificios ---
  B=[];con=[(geo(r).centroid,r['height']) for r in D['building'][c] if r['height'] and r['height']>2];tr=STRtree([p for p,_ in con]) if con else None
  def alto(r,g):
    N=nm(r)
    if N in FIJAS:return FIJAS[N]
    if r['height']:return r['height']
    if r['num_floors']:return r['num_floors']*3.2+1
    if tr is not None and g.area<3000:
      q=tr.query(g.centroid.buffer(90));v=[con[i][1] for i in q]
      if len(v)>1:return float(np.median(v))
    return DEFH.get(c,7)*random.uniform(.8,1.3)
  L=[(r,geo(r)) for r in D['building'][c]]+[(dict(r,**{'class':None,'names':None,'part':1}),geo(r)) for r in D['building_part'][c]]
  for r,g in L:
    if not g.intersects(zona):continue
    if not g.is_valid:g=g.buffer(0)
    h=alto(r,g)
    if h<2.2 or (r['class']=='roof' and g.intersects(cor)):continue
    if r.get('part') and not(r['height'] or r['num_floors']):continue
    tipo=1 if r['class']=='grandstand' or 'ribuna' in nm(r) or 'ribune' in nm(r) else 0
    for q in polis(g.difference(cor)):
      q=q.simplify(.9)
      if q.geom_type!='Polygon' or q.area<(45 if c=='interlagos' else 30) or q.buffer(-1.2).is_empty:continue
      B.append((q.distance(eje),[round(h*10),tipo,*anillo(Polygon(q.exterior).simplify(.9))]))
  B.sort(key=lambda t:t[0]);M['edificios']=[b for _,b in B][:3600]
  # --- superficies para pintar el suelo ---
  def cap(rows,cl,mn=60):
    o=[]
    for r in rows:
      if cl(r):
        g=geo(r)
        if g.geom_type.endswith('Polygon'):
          g=g if g.is_valid else g.buffer(0)
          for q in polis(g.intersection(box(X0,Y0,X1,Y1))):
            q=q.simplify(1.2)
            if q.geom_type=='Polygon' and q.area>mn:o.append([anillo(q)]+[cod(h.coords[:-1]) for h in q.interiors if Polygon(h).area>120])
    return o
  M['agua']=cap(D['water'][c],lambda r:r['class'] not in('swimming_pool','ocean','sea','bay','drain','strait','stream') and not(c in MAR and esmar(c,r)),40);M['piletas']=cap(D['water'][c],lambda r:r['class']=='swimming_pool',25)
  M['leca']=cap(D['land'][c],lambda r:r['class']=='sand')+cap(D['land_use'][c],lambda r:r['class']=='bunker');M['bosque']=cap(D['land'][c],lambda r:r['class'] in('forest','wood','scrub'),150)
  M['cesped']=cap(D['land_use'][c],lambda r:r['class'] in('grass','park','garden','pitch','fairway','green','meadow','rough','flowerbed','recreation_ground'),80)
  M['cemento']=cap(D['infrastructure'][c],lambda r:r['class'] in('parking','pier','helipad','quay','breakwater'),80)+cap(D['land_use'][c],lambda r:r['class'] in('pedestrian','plaza'),80);M['muelles']=cap(D['infrastructure'][c],lambda r:r['class'] in('pier','quay','breakwater'),60)
  if c=='monaco':M['mar']=cap([r for r in D['water'][c] if r['class'] in('ocean','sea','bay')],lambda r:1)
  if c in MAR:M['mar']=cap(D['water'][c],lambda r:esmar(c,r))
  W={'motorway':14,'trunk':12,'primary':12,'secondary':10,'tertiary':8,'residential':7,'unclassified':7,'service':4.5,'track':3,'living_street':6,'pedestrian':5}
  M['calles']=[]
  for r in D['segment'][c]:
    if r['class'] in W:
      for l in lineas(geo(r).intersection(box(X0,Y0,X1,Y1))):
        l=l.simplify(1.5)
        if l.length>12:M['calles'].append([round(W[r['class']]*10),*cod(l.coords)])
  # --- árboles sueltos y arboledas ---
  A2=[];lib=lambda p:not cor.buffer(1.5).contains(p) and zona.contains(p)
  from shapely.prepared import prep
  cb=prep(cor.buffer(1.5));zb=prep(zona);eu=unary_union([Polygon(q).buffer(0) for q in []]) if 0 else None
  for r in D['land'][c]:
    g=None
    if r['class']=='tree':g=[geo(r)]
    elif r['class']=='tree_row':l=geo(r);l=l if l.geom_type=='LineString' else l.boundary;g=[l.interpolate(t) for t in np.arange(0,l.length,8)]
    for p in g or []:
      if p.geom_type=='Point' and zb.contains(p) and not cb.contains(p):A2+=[round(p.x),round(p.y)]
  M['arboles']=A2
  json.dump(M,open(f'{R}/mapas/{c}.json','w'),separators=(',',':'));import os
  print(c,{k:len(v) for k,v in M.items()},os.path.getsize(f'{R}/mapas/{c}.json')//1024,'KB',flush=True)
open(R+'/js/relieve-data.js','w').write('// GENERADO por tools/build-mapas.py: altura (m) cada ~20 m del trazado original, suavizada.\n// Fuente: Terrain Tiles (Terrarium), https://registry.opendata.aws/terrain-tiles/\nexport const RELIEVE = '+json.dumps(rel,separators=(',',':')).replace('],','],\n')+';\n')
