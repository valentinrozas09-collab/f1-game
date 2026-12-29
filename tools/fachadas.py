"""Arma texturas/fachadas.webp (ventanas de día y encendidas, y paños de vidrio) con materiales de ambientCG (CC0).

Uso: python3 tools/fachadas.py   desde una carpeta que tenga f2/NOMBRE/ con las imágenes Color y Emission en 2K de cada material:
Facade001, 005, 006, 009, 018A, 018C, 020A, 020C, 021A, 021C, 022A, 022C, 023A, 023C, 025A y 025C (https://ambientcg.com). Necesita Pillow.
"""
from PIL import Image, ImageEnhance, ImageStat
import glob,sys
def im(a,s='Color'): return Image.open(glob.glob(f'f2/{a}/*_{s}.jpg')[0]).convert('RGB')
W=1024; o=Image.new('RGB',(W,2560))
def fila(a,n,px,py,b,cel,y,sel,gan,ord=0):
    A,C=im(a+'A'),im(a+'C','Emission')
    for i,(c,f) in enumerate(sel[:n]):
        x0=2*(b[0]+c*px); y0=2*(b[1]+f*py); q=tuple(int(round(v)) for v in (x0,y0,x0+2*(b[2]-b[0]),y0+2*(b[3]-b[1])))
        w=A.crop(q).resize(cel,3); w=ImageEnhance.Brightness(w).enhance(gan); o.paste(w,(i*cel[0],y))
    L=[]
    for c in range(int(1024/px+.1)):
        for f in range(int(1024/py+.1)):
            q=tuple(int(round(v)) for v in (2*(b[0]+c*px),2*(b[1]+f*py),2*(b[2]+c*px),2*(b[3]+f*py)))
            if q[2]<=2048 and q[3]<=2048: w=C.crop(q); L.append((ImageStat.Stat(w.convert('L')).mean[0],c,f,w))
    L.sort(key=lambda t:-t[0])
    for i in range(n): w=L[i*2][3].resize(cel,3); o.paste(ImageEnhance.Brightness(w).enhance(min(2.2,95/L[i*2][0])),(i*cel[0],y+128))
P=1024/12; mix=[(0,0),(2,3),(5,1),(7,4),(3,6),(9,2),(10,7),(6,9),(1,5),(4,10),(8,8),(11,0),(2,9),(5,5),(9,10),(7,7)]
fila('Facade022',8,P,P,(14.5,15,62,70),(128,128),0,mix,1.35)
fila('Facade025',8,P,P,(13,15,71,70),(128,128),256,mix,1.35)
fila('Facade021',16,64,P,(15.5,6.5,47.5,77.5),(64,128),512,mix,1.35)
Q=1024/6; m2=[(0,0),(1,2),(3,1),(4,4)]
B=(108,109,231,226)
A,C=im('Facade018A'),im('Facade018C','Emission'); D,E=im('Facade020A'),im('Facade020C','Emission')
for i in range(8):
    c,f=m2[i%4]; a,e=(A,C) if i<4 else (D,E); q=tuple(int(round(2*v)) for v in (B[0]+c*Q-0,B[1]+(f-0)*Q,B[2]+c*Q,B[3]+f*Q)); q=tuple(q)
    if q[2]>2048 or q[3]>2048: print('fuera',i,q)
    o.paste(a.crop(q).resize((128,128),3),(i*128,768)); o.paste(e.crop(q).resize((128,128),3),(i*128,896))
R=(512,512)
def corte(a,s,q): 
    I=im(a,s); k=I.width; return I.crop(tuple(int(round(v*k)) for v in q)).resize(R,3)
o.paste(corte('Facade001','Color',(0,0,1,.8)),(0,1024)); o.paste(corte('Facade005','Color',(0,0,.5,1/3)),(512,1024))
o.paste(corte('Facade006','Color',(0,0,1,1)),(0,1536)); o.paste(ImageEnhance.Brightness(corte('Facade023A','Color',(0,0,1,1))).enhance(1.5),(512,1536))
o.paste(corte('Facade023C','Emission',(0,0,1,1)),(0,2048)); o.paste(corte('Facade009','Color',(0,0,1,.5)),(512,2048))
o.save('fachadas.webp',quality=80,method=6)
