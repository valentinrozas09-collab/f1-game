"""Arma texturas/arboles.webp (ramas, cortezas y palma, 4 x 4 recuadros) con modelos y materiales de Poly Haven (CC0).

Uso: python3 tools/arboles.py   desde una carpeta que tenga mod/MODELO/ (tree_small_02, island_tree_02 y fir_sapling_medium), las cortezas
(bark_brown_02, pine_bark, palm_tree_bark) y las ramas que saca tools/ramas.cjs. Necesita Pillow y numpy. Las rutas se leen en el propio programa.
"""
import numpy as np, math, random
from PIL import Image, ImageFilter, ImageDraw
random.seed(4); T=256; S=4
def rgba(d,a): d=Image.open(d).convert('RGB'); d.putalpha(Image.open(a).convert('L')); return d
def sombra(im,k): a=np.asarray(im).astype('f4').copy(); a[...,:3]*=k; return Image.fromarray(a.clip(0,255).astype('u1'),'RGBA')
def pega(L,s,x,y,ang,esc,pie=(.5,1.),k=1.): # pie: punto de apoyo del recorte
    w,h=s.size; w2,h2=max(2,int(w*esc)),max(2,int(h*esc)); s=sombra(s.resize((w2,h2),Image.LANCZOS),k); R=int(math.hypot(w2,h2))+2; c=Image.new('RGBA',(2*R,2*R)); c.alpha_composite(s,(int(R-w2*pie[0]),int(R-h2*pie[1]))) ; c=c.rotate(ang,Image.BICUBIC); 
    X,Y=int(x-R),int(y-R); q=Image.new('RGBA',L.size); q.paste(c,(X,Y)); L.alpha_composite(q)
def limpia(im,q=.004): # saca pedacitos sueltos
    a=np.asarray(im)[...,3]>90; s=Image.fromarray((a*255).astype('u1')).resize((256,256),Image.BOX).filter(ImageFilter.MaxFilter(3)); m=np.asarray(s)>60; lab=np.zeros(m.shape,int); n=0; ok=np.zeros(m.shape,bool)
    for y,x in zip(*np.nonzero(m)):
        if lab[y,x]: continue
        n+=1; P=[(y,x)]; lab[y,x]=n; i=0
        while i<len(P):
            b,c=P[i]; i+=1
            for d,e in((1,0),(-1,0),(0,1),(0,-1)):
                u,v=b+d,c+e
                if 0<=u<256 and 0<=v<256 and m[u,v] and not lab[u,v]: lab[u,v]=n; P.append((u,v))
        if len(P)>q*65536: ok|=lab==n
    A=np.asarray(im).copy(); A[...,3]=(A[...,3]*(np.asarray(Image.fromarray((ok*255).astype('u1')).resize(im.size))>127)); return Image.fromarray(A,'RGBA')
def ajusta(im,m=10):
    b=Image.fromarray(((np.asarray(im)[...,3]>40)*255).astype('u1')).getbbox(); im=im.crop(b); L=T*S; k=(L-2*m*1)/max(im.size); im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS); o=Image.new('RGBA',(L,L)); o.alpha_composite(im,((L-im.width)//2,(L-im.height)//2)); return o
F=rgba('mod/fir_sapling_medium/textures/fir_sapling_medium_twigs_diff_1k.jpg','mod/fir_sapling_medium/alfa.jpg')
sp=[F.crop(b) for b in ((315,410,660,800),(645,470,960,850),(655,45,965,375),(195,50,440,320))]
def abeto(v):
    L=Image.new('RGBA',(T*S,T*S)); W=T*S
    for capa,k in ((0,.55),(1,1.05)):
        n=8+v%2
        for i in range(n):
            f=i/n; y=W*(.99-f*.72)+(0 if capa else 25)
            for q in (1,-1):
                pega(L,random.choice(sp[:3]),W/2+random.uniform(-8,8),y,q*random.uniform(42,66),(1.32*(1-f*.62))*random.uniform(.85,1.08)*(1.05 if capa==0 else .95),k=k*random.uniform(.85,1.1))
        d=ImageDraw.Draw(L)
        if capa==0: d.line([(W/2,W),(W/2,W*.25)],fill=(70,52,38,255),width=16)
        pega(L,sp[0],W/2,W*.36,random.uniform(-6,6),.95,k=k)
    return L
I=rgba('mod/island_tree_02/textures/island_tree_02_leaves_diff_1k.jpg','mod/island_tree_02/alfa.jpg'); hj=[I.crop(b) for b in ((20,20,150,410),(170,20,345,400),(225,590,350,1010))]
hj=[h.rotate(180) if False else h for h in hj]
def palma():
    W=T*S; L=Image.new('RGBA',(W,W)); d=ImageDraw.Draw(L)
    for capa,k in ((0,.6),(1,1.)):
        n=44
        for i in range(n):
            f=i/n; y=W*(.97-f*.86); lar=W*.47*math.sin(min(1,f*.8+.3)*2.75)**.8
            for q in (1,-1):
                h=random.choice(hj); s=h.resize((22,max(20,int(lar*random.uniform(.88,1.08)))),Image.LANCZOS); pega(L,s,W/2,y+capa*9,q*(74-f*52+random.uniform(-6,6)),1.,k=k*random.uniform(.85,1.15))
        d.line([(W/2,W),(W/2,W*.12)],fill=(128,122,66,255),width=9)
    return L
def corteza(f,box=None,k=1.):
    a=Image.open(f).convert('RGB'); a=a.crop(box) if box else a; a=a.resize((T*S,T*S),Image.LANCZOS); a.putalpha(255); return sombra(a,k)
C=[limpia(Image.open(f'ram/tree_small_02-{i}.png').convert('RGBA')) for i in range(4)]+[limpia(Image.open(f'ram/island_tree_02-{i}.png').convert('RGBA')) for i in range(4)]
def denso(i,g): # otro racimo del mismo árbol, girado y en sombra, detrás
    a=ajusta(C[g+i]); b=sombra(ajusta(C[g+(i+1)%4]),.62).rotate(25,Image.BICUBIC).resize((T*S*88//100,)*2); o=Image.new('RGBA',a.size); o.alpha_composite(b,(T*S*6//100,T*S*4//100)); o.alpha_composite(a); return o
tl=[denso(i,g) for g in (0,4) for i in range(4)]+[abeto(i) for i in range(4)]+[corteza('ph/bark_brown_02.jpg',k=1.),corteza('ph/pine_bark.jpg'),corteza('ph/palm_tree_bark.jpg',(0,0,1024,2048) if Image.open('ph/palm_tree_bark.jpg').size[1]>1500 else None),palma()]
# verde natural: el del árbol chico es azulado y se acerca al de un roble o un haya
def tono(im,m,g=1.):
    a=np.asarray(im).astype('f4')/255; r=a.copy(); v=(a[...,1]>a[...,0]*1.02)&(a[...,1]>a[...,2]); q=(a[...,:3]*np.array(m)); r[...,:3]=np.where(v[...,None],q,a[...,:3])**g; return Image.fromarray((r.clip(0,1)*255).astype('u1'),'RGBA')
for i in range(4): tl[i]=tono(tl[i],(1.06,1.0,.78),.9)
for i in range(4,8): tl[i]=tono(tl[i],(.92,1.05,1.5),.85)
for i in range(8,12): tl[i]=tono(tl[i],(.95,1.12,1.1),.82)
tl[15]=tono(tl[15],(.88,1.05,1.3),.85)
out=Image.new('RGBA',(T*4,T*4))
for i,t in enumerate(tl):
    a=np.asarray(t).astype('f4')/255; pm=a.copy(); pm[...,:3]*=a[...,3:]; q=np.stack([np.asarray(Image.fromarray(pm[...,k]).resize((T,T),Image.BOX)) for k in range(4)],-1); al=q[...,3:]; c=np.where(al>.01,q[...,:3]/np.maximum(al,.01),0)
    # el color se estira por debajo de lo transparente
    m=(al>.25).astype('f4'); cc=c*m
    for r in (1,2,4,8,16,32,64):
        def b(x):
            for ax in (0,1):
                p=np.pad(x,[(r+1,r) if k==ax else (0,0) for k in range(3)],mode='edge').cumsum(ax); x=(np.take(p,range(2*r+1,p.shape[ax]),ax)-np.take(p,range(0,p.shape[ax]-2*r-1),ax))/(2*r+1)
            return x
        B,M=b(cc),b(m); lle=(m<.5)&(M>.001); cc=np.where(lle,B/np.maximum(M,1e-4),cc); m=np.where(lle,1,m)
    c=np.where(al>.25,c,cc); out.paste(Image.fromarray((np.concatenate([c,al],-1).clip(0,1)*255).astype('u1'),'RGBA'),(i%4*T,i//4*T))
out.save('ram/arboles.webp',quality=84,method=6,exact=True,alpha_quality=80); out.save('ram/arboles.png')
import os; print(os.path.getsize('ram/arboles.webp')); v=Image.new('RGB',out.size,'#8fa6bd'); v.paste(out,(0,0),out); v.save('tx/g.jpg',quality=92)
