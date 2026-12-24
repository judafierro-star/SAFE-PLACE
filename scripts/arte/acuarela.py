# Pasa los dibujos 3D a acuarela suave: pincelada, menos brillo, menos color, papel y borde de tinta.
import numpy as np, glob, os, sys
from multiprocessing import Pool
from scipy.ndimage import uniform_filter as uf, gaussian_filter as gf
from PIL import Image
A='/tmp/arte/'; D='public/r/'
L=lambda a:a[...,0]*.3+a[...,1]*.59+a[...,2]*.11
def kuw(a,al,r):
    k=r+1; w=uf(al,k)+1e-4; l=L(a); best=None
    for ox,oy in((-1,-1),(1,-1),(-1,1),(1,1)):
        s=lambda q:np.roll(q,(oy*(r//2),ox*(r//2)),(0,1)); W=s(w); m=s(uf(l*al,k))/W; v=s(uf(l*l*al,k))/W-m*m+(W<.12)*9; c=np.stack([s(uf(a[...,i]*al,k))/W for i in range(3)],-1); q=1/(1e-5+np.maximum(v,0))**2.2
        best=(c*q[...,None],q) if best is None else (best[0]+c*q[...,None],best[1]+q)
    return best[0]/best[1][...,None]
def fb(h,w,seed,ss):
    r=np.random.default_rng(seed); o=np.zeros((h,w))
    for s in ss: n=gf(r.standard_normal((h//max(1,s//2)+2,w//max(1,s//2)+2)),1); n=np.asarray(Image.fromarray(n.astype('f4')).resize((w,h),Image.BICUBIC)); o+=n/n.std()
    return o/len(ss)
def tone(c,sat,lo,hi,warm=(1.,.985,.95)):
    l=L(c)[...,None]; c=l+(c-l)*sat; c=lo+(hi-lo)*np.clip(c,0,1); return c*np.array(warm)
NOCHE={'inicio','noche','linternas','fiesta','mapa'}
def uno(f):
    n=os.path.basename(f)[:-5]; im=Image.open(f); 
    if n=='papel': im.save(D+n+'.webp',quality=80); return
    a=np.asarray(im.convert('RGBA')).astype('f4')/255; al=a[...,3]; c=a[...,:3]; h,w=al.shape; bg=n.startswith('bg-')
    if bg:
        t=n[3:]; f_=t in('mapa','jardin','vitral','infancia'); k=kuw(kuw(c,np.ones_like(al),3 if f_ else 13),np.ones_like(al),2 if f_ else 9); d=t in NOCHE
        k=tone(k,.6,.24,.95,(1.0,.97,1.0)) if d else tone(k,.68,.46,1.03,(1.,.985,.965))
        if t=='danza': k=tone(k,1.25,.12,1.02,(1.,.95,.97))
        if d: s=np.clip(L(c)-gf(L(c),6),0,1); k=k+np.minimum(s,.5)[...,None]*np.array([.75,.68,.5])*(.0 if t=='mapa' else .9)
        wash=fb(h,w,5,(160,70)); k=k*(1+.03*wash[...,None])+(.0 if d else .012)*wash[...,None]; g=fb(h,w,9,(2,4)); k=k*(1+.012*g[...,None]); Image.fromarray((np.clip(k,0,1)*255).astype('u1')).save(D+n+'.webp',quality=74,method=6); return
    p=np.pad(c,((8,8),(8,8),(0,0))); q=np.pad(al,8); r=7 if h>=380 else 5
    if n.startswith('petalo') or n=='ala': r=5
    r=3 if n in('k-oso','m-presley','m-joy','m-jessi','m-sanemi','m-mono','cuna','guacamaya') else r
    k=kuw(p,q,r)[8:-8,8:-8]; l=L(k); wt=gf(al,7)+1e-3; loc=gf(l*al,7)/wt; k=k*(1-.42*np.clip((l-loc)*3.2,0,.7))[...,None]   # apaga brillos
    e=np.clip((gf(L(c)*al,3.2)/(gf(al,3.2)+1e-3)-gf(L(c)*al,1.1)/(gf(al,1.1)+1e-3))*3.4-.06,0,.5)*al; k=tone(np.clip(k,0,1)**.88,.74,.22,1.03,(1.0,.98,.955))
    if n in('m-g-l','m-g-e','m-g-g','m-g-a'): k=k*.5+np.array([1,.95,.93])*.5
    ed=np.clip(1-gf(al,1.7),0,1)*al; ink=np.array([.36,.25,.42]); m=np.clip(e+ed*1.15,0,.62)[...,None]; k=k*(1-m)+ink*m
    ws=fb(h,w,abs(hash(n))%99,(46,18)); k=k*(1+.035*ws[...,None]); k=k*(1+.011*fb(h,w,3,(2,))[...,None])
    Image.fromarray((np.dstack([np.clip(k,0,1),al])*255).astype('u1')).save(D+n+'.webp',quality=80,method=5)
if __name__=='__main__':
    fs=[f for f in sorted(glob.glob(A+'raw/*.webp')) if len(sys.argv)<2 or os.path.basename(f)[:-5] in sys.argv[1:]]
    with Pool(4) as p: p.map(uno,fs,1)
    print(sum(os.path.getsize(f) for f in glob.glob(D+'*'))//1024,'KB')
