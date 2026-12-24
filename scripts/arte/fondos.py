import numpy as np, glob
from scipy.ndimage import gaussian_filter as gf
from PIL import Image, ImageFilter
W,H=900,1400; S='/tmp/arte/'; rng=np.random.default_rng(7)
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)],float)/255
def noise(w,h,sx,sy,seed):
    r=np.random.default_rng(seed); g=r.random((int(h/sy)+3,int(w/sx)+3)).astype('f4')
    return np.asarray(Image.fromarray(g).resize((int((g.shape[1])*sx),int(g.shape[0]*sy)),Image.BICUBIC))[:h,:w]
def fbm(w,h,s,seed,o=7,ax=1.):
    a=np.zeros((h,w),'f4'); k=1;t=0
    for i in range(o): a+=k*noise(w,h,max(2,s*ax/2**i),max(2,s/2**i),seed+i); t+=k; k*=.5
    return a/t
def grad(cs,h=H,w=W):
    y=np.linspace(0,1,h)[:,None]; ps=[c[0] for c in cs]; return np.stack([np.interp(y[:,0],ps,[hx(c[1])[k] for c in cs]) for k in range(3)],1)[:,None,:].repeat(w,1)
mix=lambda a,b,m:a*(1-m[...,None])+b*m[...,None]
Y,X=np.mgrid[0:H,0:W].astype('f4'); X/=W; Y/=H; A=H/W
glow=lambda x,y,r:np.exp(-(((X-x)**2+((Y-y)*A)**2)/r**2))
def clouds(img,seed,lo,hi,lit,sh,y0,y1,s=330,ax=2.2,light=(-12,-16)):
    q=fbm(W,H,s,seed+50,4,ax); d=fbm(W,H,s,seed,8,ax); idx=np.clip((np.arange(H)[:,None]+(q-.5)*160).astype(int),0,H-1); d=np.take_along_axis(d,idx,0)
    env=np.clip((Y-y0)/.12,0,1)*np.clip((y1-Y)/.12,0,1); m=np.clip((d-lo)/(hi-lo),0,1)*env; m=m*m*(3-2*m)
    l=np.clip(.5+(d-np.roll(d,(-light[1],-light[0]),(0,1)))*7,0,1); c=hx(sh)*(1-l[...,None])+hx(lit)*l[...,None]; return mix(img,c,m*.92)
def ridge(img,seed,base,amp,c,haze,fog,s=260,rough=1.,lit=None):
    x=np.zeros(W); k=1.
    for i in range(8): x+=k*np.interp(np.arange(W),np.arange(0,W+s,s/1.9**i),np.random.default_rng(seed+i).random(len(np.arange(0,W+s,s/1.9**i)))) ; k*=.5*rough
    x=(x-x.min())/(x.max()-x.min()); top=base-amp*x; m=np.clip((Y-top[None])*H,0,1); dep=np.clip((Y-top[None])/(.16),0,1)
    t=fbm(W,H,60,seed+90,6,.6); gx=np.clip(.5+(t-np.roll(t,(6,8),(0,1)))*6,0,1); col=hx(c)*(.72+.56*gx[...,None])
    if lit: col=mix(col,np.broadcast_to(hx(lit),col.shape),np.clip(gx*1.5-.75,0,1)*(1-dep)*.75)
    col=mix(col,np.broadcast_to(hx(haze),col.shape),fog+(1-fog)*dep*.55*fog**.5); return mix(img,col,m)
def stars(img,seed,n,ymax=1.):
    r=np.random.default_rng(seed); a=np.zeros((H,W),'f4'); b=np.zeros((H,W),'f4')
    for _ in range(n): x,y=r.integers(2,W-2),r.integers(2,int(H*ymax)-2); v=r.random()**5; a[y,x]=max(a[y,x],.18+v); b[y,x]+=v*(v>.45)
    g=gf(a,.8)*2.6+gf(b,4)*38; return 1-(1-img)*(1-np.clip(g,0,1)[...,None]*np.array([.93,.95,1]))
def bokeh(img,seed,n,y0,y1,cols,r0,r1,al):
    im=np.zeros((H,W,3),'f4'); r=np.random.default_rng(seed)
    for _ in range(n):
        R_=r.uniform(r0,r1); cx,cy=r.uniform(0,W),H*(y0+(y1-y0)*r.random()**.7); x0,x1,a,b=int(max(0,cx-R_-2)),int(min(W,cx+R_+3)),int(max(0,cy-R_-2)),int(min(H,cy+R_+3)); yy,xx=np.mgrid[a:b,x0:x1]; d=np.hypot(xx-cx,yy-cy); m=np.clip(R_-d,0,1)*(.62+.38*(d/R_)**4)*al*r.uniform(.35,1); im[a:b,x0:x1]+=m[...,None]*hx(cols[r.integers(len(cols))])
    return 1-(1-img)*(1-np.clip(im,0,1))
def save(n,i):
    i=i+rng.normal(0,.011,(H,W,1)); im=Image.fromarray((np.clip(i,0,1)*255).astype('u1')); im.save(S+f'bg/{n}.png'); return im
import os; os.makedirs(S+'bg',exist_ok=True)
def inicio():
    i=grad([(0,'#090620'),(.5,'#150C42'),(1,'#1B1150')]); q=fbm(W,H,420,3,7); u=(X-.5)*.8+(Y-.5)*A*.55; band=np.exp(-((u+(q-.5)*.35)/.24)**2); n2=fbm(W,H,200,20,8); i=i+(band*np.clip(n2*2-.55,0,1))[...,None]*hx('#7A52D8')*.75+(band**3*np.clip(n2*2.4-1,0,1))[...,None]*hx('#FF8FC4')*.5; i*=(1-.4*band*np.clip(fbm(W,H,120,40,7)*3-1.6,0,1))[...,None]; return stars(stars(i,5,2600),6,900)
def noche():
    i=grad([(0,'#1B1150'),(.5,'#2B1A6B'),(.8,'#54329A'),(1,'#7A4AA8')]); i=stars(i,8,1100,.75); i=clouds(i,11,.47,.72,'#8E6FD0','#2E1D70',.5,.95); i=ridge(i,21,.84,.1,'#2C1B63','#5A3A9E',.35); i=ridge(i,33,.93,.07,'#180E40','#3B2580',.12); r=np.random.default_rng(3); return bokeh(i,9,150,.885,.975,['#FFC76A','#FFE2A6','#FF9A4D'],1.6,5,1)
def amanecer():
    i=grad([(0,'#4A2C86'),(.3,'#A24B8E'),(.55,'#F0787A'),(.72,'#FFB273'),(1,'#FFD9A0')]); i=i+glow(.5,.74,.42)[...,None]*hx('#FF9A50')*.5; i=clouds(i,62,.46,.7,'#FFB48E','#8E3F80',.12,.7,300,2.8,(4,18)); i=i+glow(.5,.735,.07)[...,None]*1.2; 
    for sd,b,a,c,f in((41,.8,.1,'#A8557F',.62),(52,.87,.12,'#7A3A72',.38),(63,.94,.1,'#4A2360',.18),(74,1.0,.09,'#2A1244',.04)): i=ridge(i,sd,b,a,c,'#FFB28A',f,lit='#FFA070')
    return i
def danza():
    f=np.sin((X*17+.5*np.sin(X*9)+.35*np.sin(Y*3+X*14))*2*np.pi*.62); f2=np.sin((X*41+Y*1.2+np.sin(X*13)*.6)*3.1); sh=np.clip(.5+.42*f+.1*f2,0,1); i=hx('#4A0725')*(1-sh[...,None])+hx('#D62E60')*sh[...,None]; i=i+(np.clip(f,0,1)**7)[...,None]*hx('#FF8FAE')*.4; i*=(.42+.8*glow(.5,.62,.75))[...,None]*1.05
    fl=Y>.86; pl=(np.floor((X-.5)/(.25+(Y-.86)*3.4)*7)%2)*.05; g=fbm(W,H,90,77,6,.25); fc=(hx('#8A4A32')*(.55+.5*g[...,None]+pl[...,None])); fc=fc*(.45+1.5*np.exp(-(((X-.5)/.34)**2+((Y-.93)/.045)**2)))[...,None]; i=np.where(fl[...,None],fc,i); edge=np.exp(-((Y-.86)/.006)**2); i*=(1-.6*edge)[...,None]
    w=.05+.3*Y; cone=np.exp(-(((X-.5)/w)**4))*np.clip(Y*1.6,0,1)*np.clip((.95-Y)*20,0,1); return i+(cone*(.12+.12*fbm(W,H,240,90,5)))[...,None]*hx('#FFE3EC')
def jardin():
    i=grad([(0,'#2E6FC4'),(.45,'#6CB2EE'),(.75,'#D6ECFA'),(1,'#F6E8B8')]); i=clouds(i,103,.48,.66,'#FFFFFF','#8FB6E2',.18,.74,280,2.,(-14,-16)); i=ridge(i,111,.78,.05,'#4E8A5A','#BFE0EC',.55); i=ridge(i,122,.82,.05,'#3C7A3C','#CDE6C8',.25); im=Image.fromarray((np.clip(i,0,1)*255).astype('u1')).convert('RGBA')
    P=[Image.open(S+f'out/{n}.png').convert('RGBA') for n in('petalo','petalo2','centro')]
    fl=Image.new('RGBA',(700,700))
    for lay,(p,off) in enumerate(((P[1],10),(P[0],0))):
        q=p.resize((int(p.width*.36),int(p.height*.42)))
        for k in range(18): c=Image.new('RGBA',(700,700)); c.paste(q,(350-q.width//2,350-105-q.height+10),q); fl.alpha_composite(c.rotate(-(k*20+off),Image.BICUBIC))
    ce=P[2].resize((320,320)); fl.alpha_composite(ce,(190,190)); fl.save(S+'flor.png'); r=np.random.default_rng(12); leaf=(38,92,40)
    from PIL import ImageDraw
    for d in np.linspace(0,1,16):
        y=H*(.80+.21*d**1.25); sz=int(26+250*d**1.9); n=int(26-20*d); lay=Image.new('RGBA',(W,H)); dr=ImageDraw.Draw(lay)
        for _ in range(int(n*5)): x,l=r.uniform(-40,W+40),sz*r.uniform(.5,.9); yy=y+r.uniform(0,.9)*sz; g=r.uniform(.5,1.15); dr.ellipse((x-l*.6,yy-l*.22,x+l*.6,yy+l*.3),fill=tuple(int(v*g) for v in leaf)+(255,))
        for k in range(n): x=(k+r.uniform(.1,.9))*W/n; z=int(sz*r.uniform(.8,1.2)); f=fl.rotate(r.uniform(0,20)).resize((z,int(z*r.uniform(.8,.98)))); lay.alpha_composite(f,(max(0,min(W-1,int(x-z/2))),int(y-z*.55+r.uniform(-.2,.2)*z))) if 0<=x-z/2<W-1 and y-z*.8<H and y-z*.8>0 else None
        lay=lay.filter(ImageFilter.GaussianBlur(float(abs(d-.72)*3.2))); a=np.asarray(lay.getchannel('A')); hz=.42*(1-d)**2; arr=np.asarray(lay).astype('f4').copy(); arr[...,:3]=arr[...,:3]*(1-hz)+np.array([230,232,196])*hz; im.alpha_composite(Image.fromarray(arr.astype('u1')))
    return np.asarray(im.convert('RGB')).astype(float)/255
def gente():
    i=grad([(0,'#3F62B4'),(.35,'#C79AB4'),(.6,'#FFC081'),(.8,'#FFA251'),(1,'#D9683F')]); i=i+glow(.72,.62,.35)[...,None]*hx('#FFB040')*.6+glow(.72,.62,.06)[...,None]*1.1; i=clouds(i,140,.52,.72,'#FFE3B8','#C97890',.08,.5,260,3.,(10,14))
    for k,(b,c,sh) in enumerate(((.72,'#FFDDA8','#D9808A'),(.8,'#FFC98E','#B8607E'),(.9,'#FFB27C','#8A4378'))): 
        q=fbm(W,H,240-k*10,160+k*9,7,1.6); m=np.clip((Y-(b-(q-.5)*.34))*24,0,1); l=np.clip(.55+(q-np.roll(q,(14,-12),(0,1)))*9,0,1); i=mix(i,hx(sh)*(1-l[...,None])+hx(c)*l[...,None],m*.96)
    return i
def logro():
    i=grad([(0,'#5A2A72'),(.35,'#C2405E'),(.6,'#FF7A3D'),(.75,'#FFC15A'),(1,'#FFD98A')]); i=i+glow(.24,.7,.4)[...,None]*hx('#FF7A30')*.5; i=clouds(i,183,.44,.68,'#FF9A5C','#7A2A62',.08,.66,280,3.2,(6,18)); i=i+glow(.24,.7,.055)[...,None]*1.2
    i=ridge(i,191,.8,.1,'#B04E5E','#FFB06A',.6); m=np.zeros(W); xs=np.arange(W)/W; pk=.2-np.abs(xs-.66)*.42; r=np.interp(xs,np.linspace(0,1,60),np.random.default_rng(5).normal(0,.007,60))+np.interp(xs,np.linspace(0,1,190),np.random.default_rng(6).normal(0,.003,190)); top=.9-np.clip(pk+r,0,1); mk=np.clip((Y-top[None])*H,0,1); t=fbm(W,H,110,210,8,.8); side=np.clip(((.66+(t-.5)*.16)-X)*14,0,1); g=np.clip(.5+(t-np.roll(t,(5,7),(0,1)))*8,0,1); col=hx('#3A1846')*(1-side[...,None])+hx('#C9546A')*side[...,None]; col=col*(.6+.75*g[...,None]); dy=Y-top[None]; sn=np.clip((.055+(t-.5)*.16-dy*.8)*26,0,1); col=mix(col,(hx('#A070B0')*(1-side[...,None])+hx('#FFD9B8')*side[...,None])*(.8+.3*g[...,None]),sn); col=mix(col,np.broadcast_to(hx('#FFA070'),col.shape),np.clip(dy*2.2,0,.5)); i=mix(i,col,mk)
    i=ridge(i,221,.95,.07,'#5A2258','#D9606A',.22); return ridge(i,232,1.02,.09,'#2A0F3C','#5A2258',.05)
def fiesta():
    i=grad([(0,'#3B1A66'),(.45,'#1C1050'),(.85,'#0E0833'),(1,'#080420')]); i=stars(i,31,900,.7); i=clouds(i,240,.5,.75,'#5E3A9E','#150B40',.25,.8); i=i+glow(.5,.93,.6)[...,None]*hx('#C2508A')*.28; r=np.random.default_rng(44)
    for lay,(c,h0,h1,lt) in enumerate((('#1D1148',.12,.2,.35),('#0C0628',.05,.14,.8))):
        x=0
        while x<W:
            w=int(r.uniform(34,84)); t=int(H*(.99-r.uniform(h0,h1))); i[t:,x:x+w]=hx(c)*(1.15-.3*np.linspace(0,1,min(w,W-x)))[None,:,None]
            for yy in range(t+9,H-6,13):
                for xx in range(x+6,min(x+w-7,W-6),10):
                    if r.random()<.34*lt+.06: i[yy:yy+6,xx:xx+4]=hx(['#FFD58A','#FFB45C','#FFE9C4','#A9C4FF'][r.integers(4)])*r.uniform(.45,1)
            x+=w+(r.integers(0,3)==0)*6
    b=np.asarray(Image.fromarray((np.clip(i,0,1)*255).astype('u1')).filter(ImageFilter.GaussianBlur(9))).astype(float)/255; return i+np.clip(b-.12,0,1)*.9
if __name__=='__main__':
    import sys; ns=['inicio','noche','amanecer','danza','jardin','gente','logro','fiesta']; o=Image.new('RGB',(300*8,467))
    for k,n in enumerate(ns):
        if len(sys.argv)<2 or n in sys.argv[1:]: save(n,globals()[n]())
        o.paste(Image.open(S+f'bg/{n}.png').resize((300,467)),(300*k,0))
    o.save(S+'bgs.png')
