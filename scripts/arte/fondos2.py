src=open('/tmp/arte/bg.py').read(); exec(src[:src.index("if __name__")]); import json,sys; from PIL import ImageDraw
def linternas():
    i=grad([(0,'#0B0828'),(.4,'#241458'),(.66,'#6A3A8C'),(.74,'#C97A78'),(1,'#1A0F40')]); i=stars(i,81,1500,.6); i=clouds(i,83,.5,.74,'#8A5FC0','#1E1250',.35,.72); i=ridge(i,84,.74,.08,'#2A1758','#8E5A98',.35); 
    up=i[:int(H*.735)][::-1]; n=H-int(H*.735); wv=np.resize(up,(n,W,3)) if up.shape[0]<n else up[:n].copy(); r=fbm(W,n,60,85,5,7.); sh=((r-.5)*70).astype(int); wv=np.take_along_axis(wv,np.clip(np.arange(W)[None]+sh,0,W-1)[...,None],1)*.62+hx('#1B1150')*.25; i[-n:]=wv
    b=np.zeros((H,W,3),'f4'); r=np.random.default_rng(86)
    for k in range(150):
        d=r.random()**1.6; x,y=r.uniform(0,W),H*(.70-.62*d*r.random()**.5); s=1.6+6*d*r.random(); g=np.exp(-(((np.arange(W)-x)/s)**2))[None]*np.exp(-(((np.arange(H)-y)/(s*1.35))**2))[:,None]; b+=g[...,None]*hx('#FFC36A')*r.uniform(.6,1.1)
        yr=H*.735+(H*.735-y)*.42+8
        if yr<H-5: g=np.exp(-(((np.arange(W)-x)/(s*2))**2))[None]*np.exp(-(((np.arange(H)-yr)/(s*3.4))**2))[:,None]; b+=g[...,None]*hx('#FF9A4A')*.4
    return i+b+np.stack([gf(b[...,k],14) for k in range(3)],-1)*3.2
def venezuela():
    i=grad([(0,'#2C6FCB'),(.4,'#7FBDEB'),(.62,'#FFE0B0'),(1,'#FFD08A')]); i=i+glow(.2,.42,.4)[...,None]*hx('#FFD080')*.45; i=clouds(i,301,.48,.68,'#FFFFFF','#A9B8DC',.1,.62,280,2.4,(-12,-14))
    def mesa(i,x0,x1,top,c,lit,fog,sd):
        xs=np.arange(W)/W; r=np.interp(xs,np.linspace(0,1,50),np.random.default_rng(sd).normal(0,.006,50)); e=np.clip(np.minimum(xs-x0,x1-xs)/.035,0,1); e2=np.clip(np.minimum(xs-x0+.14,x1+.14-xs)/.16,0,1); t=.86-(.86-top)*e*.72-(.86-top)*.28*e2+r; m=np.clip((Y-t[None])*H,0,1)*(e2>0)[None]
        v=noise(W,H,9,260,sd+1)*.55+noise(W,H,24,400,sd+2)*.45; g=np.clip(.5+(v-np.roll(v,5,1))*2.2,0,1); col=hx(c)*(1-g[...,None])+hx(lit)*g[...,None]; dy=Y-t[None]; gr=np.clip((.018+(v-.5)*.03-dy)*70,0,1); col=mix(col,np.broadcast_to(hx('#6FA04A'),col.shape),gr); fo=np.clip((dy-.17)*7,0,1); q=fbm(W,H,46,sd+5,6); col=mix(col,hx('#2F6B3A')*(.6+.9*q[...,None]),fo); return mix(i,mix(col,np.broadcast_to(hx('#CFE0EE'),col.shape),np.full((H,W),fog)),m)
    i=mesa(i,-.2,.3,.6,'#6A6F98','#B9A7B8',.6,310); i=mesa(i,.72,1.3,.57,'#6A6F98','#B9A7B8',.52,320); i=mesa(i,.26,.86,.47,'#7A4A48','#E8A878',.14,330)
    sp=.007+np.clip(Y-.53,0,1)*.05; f=noise(W,H,3,60,340); wf=np.exp(-((X-.55-.004*np.sin(Y*30))/sp)**2)*np.clip((Y-.512)*90,0,1)*np.clip((.85-Y)*12,0,1); i=mix(i,np.ones_like(i),np.clip(wf*(.55+.7*f),0,1)); i=i+(np.exp(-(((X-.55)/.16)**2+((Y-.81)/.035)**2)))[...,None]*.55
    for k,(b,c,z) in enumerate(((.85,'#3E8048',26),(.9,'#2A6238',40),(.96,'#143C26',64))):
        q=fbm(W,H,z*3,350+k,6); x=np.arange(W); bump=sum(np.abs(np.sin(x/z*j+k*2+j))*(.012+.006*k)/j for j in(1,1.7)); t=b-bump; m=np.clip((Y-t[None])*H,0,1); g=np.clip(.5+(q-np.roll(q,(7,6),(0,1)))*7,0,1); i=mix(i,hx(c)*(.55+.95*g[...,None]),m)
    return i
def cielo():
    i=grad([(0,'#6E8FE0'),(.3,'#B7A6EA'),(.55,'#FFDDBE'),(.8,'#FFE9C8'),(1,'#D9B8E8')]); cx,cy=.5,.1; an=np.arctan2((Y-cy)*A,X-cx); d=np.hypot(X-cx,(Y-cy)*A); a1=np.interp(an.ravel(),np.linspace(-np.pi,np.pi,160),gf(np.random.default_rng(400).random(160),1.1,mode='wrap')).reshape(H,W); ray=np.clip((a1-.45)*4,0,1)*np.exp(-d*1.05)*(Y>cy-.1)
    i=clouds(i,402,.46,.68,'#FFFFFF','#A99BD8',-.1,.5,300,2.2,(0,-18)); i=i*.92+ray[...,None]*hx('#FFF0C0')*.75+glow(cx,cy,.3)[...,None]*hx('#FFF3CC')*.8
    for k,(b,c,sh) in enumerate(((.74,'#FFFFFF','#C9A9D8'),(.83,'#FFF6EA','#A98FD0'),(.93,'#FFEFE0','#8E78C4'))):
        q=fbm(W,H,250,410+k*9,7,1.5); m=np.clip((Y-(b-(q-.5)*.32))*24,0,1); l=np.clip(.6+(q-np.roll(q,(14,0),(0,1)))*9,0,1); i=mix(i,hx(sh)*(1-l[...,None])+hx(c)*l[...,None],m*.95)
    return i
def vitral():
    q=fbm(W,H,70,500,6); i=hx('#3A2458')*(.55+.6*q[...,None]); r=np.random.default_rng(501); P=r.random((210,2))*[1,1]; P[:,1]=.03+P[:,1]*.66
    d1=np.full((H,W),9.,'f4'); d2=d1.copy(); id_=np.zeros((H,W),int)
    for k,(x,y) in enumerate(P): d=np.hypot(X-x,(Y-y)*A); c=d<d1; d2=np.where(c,d1,np.minimum(d2,d)); d1=np.where(c,d,d1); id_=np.where(c,k,id_)
    pal=[hx(c) for c in('#7A3BF0','#B77BFF','#F56A9A','#FFC93C','#4AA8FF','#FF8A4A','#5BD0B8','#E8E0FF')]; pick=np.array([pal[r.integers(8)]*r.uniform(.7,1.1) for _ in P]); g=pick[id_]
    cr=((np.abs(X-.5)<.045)&(Y>.14)&(Y<.6))|((np.abs(Y-.27)<.03)&(np.abs(X-.5)<.2)); rd=np.hypot(X-.5,(Y-.27)*A); g=np.where(cr[...,None],hx('#FFF2B8')*(1.05+.2*q[...,None]),g); g=g*(.65+.8*np.exp(-(rd/.45)**2))[...,None]; e=gf(cr.astype(float),2); lead=np.clip((d2-d1)*150,0,1); lead=np.where(cr,1,lead)*(1-np.clip(4*e*(1-e),0,1)*.9); g=g*lead[...,None]
    def arch(x0,x1,t,b): c=(x0+x1)/2; w=(x1-x0)/2; u=np.clip(np.abs(X-c)/w,0,1); top=t+(1-np.sqrt(np.clip(1-u**1.6,0,1)))*.17; return ((np.abs(X-c)<w)&(Y>top)&(Y<b)).astype(float)
    m=np.clip(arch(.22,.78,.04,.68)+arch(-.12,.14,.14,.66)+arch(.86,1.12,.14,.66),0,1); fr=gf(m,9); i=mix(i*(1-.5*np.clip(4*fr*(1-fr),0,1))[...,None]+(np.clip(4*fr*(1-fr),0,1)**6)[...,None]*.12,g,m)
    fl=Y>.8; pl=(np.floor((X-.5)/(.25+(Y-.8)*3)*7)%2)*.05; w=fbm(W,H,90,77,6,.25); f=hx('#8A5438')*(.4+.5*w[...,None]+pl[...,None]); src=np.clip(((.8-(Y-.8)*2.9)*H).astype(int),0,H-1); rf=np.take_along_axis(i,src[...,None],0); rf=np.stack([gf(rf[...,k],(26,14)) for k in range(3)],-1); f=f*(.55+2.6*rf); i=np.where(fl[...,None],f,i)
    b=np.stack([gf(i[...,k]*m,46) for k in range(3)],-1); cone=np.clip(1-np.abs(X-.5)/(.1+.6*Y),0,1)*np.clip((Y-.2)*2,0,1)*np.clip((.97-Y)*9,0,1); return i+b*.5+(cone*.2*(.5+fbm(W,H,300,520,5)))[...,None]*hx('#FFE8C0')
def infancia():
    i=grad([(0,'#8E7BE0'),(.35,'#D6A6E6'),(.62,'#FFC6CF'),(.8,'#FFE3B8'),(1,'#FFD9A0')]); i=i+glow(.5,.72,.35)[...,None]*hx('#FFE8A8')*.4; i=clouds(i,601,.47,.68,'#FFF4F6','#B79AE0',.05,.68,240,1.7,(0,-15))
    for k,(b,c,z) in enumerate(((.8,'#B9D08A',.45),(.87,'#8FBF6A',.2),(.95,'#5E9E54',.02))): i=ridge(i,610+k*9,b,.045,c,'#FFE3C8',z,520,.35)
    im=Image.fromarray((np.clip(i,0,1)*255).astype('u1')); dr=ImageDraw.Draw(im); r=np.random.default_rng(620)
    for k in range(5200): y=.83+.17*r.random()**.8; h=(y-.8)*H*.32*r.uniform(.5,1.2); x=r.uniform(0,W); v=r.uniform(.7,1.2); c=tuple(int(q*v) for q in((92,150,78) if y<.93 else (62,118,64))); dr.line([(x,y*H),(x+r.uniform(-.3,.3)*h,y*H-h)],fill=c,width=1+int(y>.93))
    for k in range(420): y=.84+.16*r.random(); x=r.uniform(0,W); s=2+(y-.82)*46*r.uniform(.6,1.1); c=['#FFFFFF','#C9A8FF','#FFD75E','#FF9DBE'][r.integers(4)]; [dr.ellipse((x+s*np.cos(a)-s*.6,y*H+s*np.sin(a)*.8-s*.5,x+s*np.cos(a)+s*.6,y*H+s*np.sin(a)*.8+s*.5),fill=c) for a in np.arange(5)*1.257]; dr.ellipse((x-s*.5,y*H-s*.4,x+s*.5,y*H+s*.4),fill='#F5A81F')
    return bokeh(np.asarray(im).astype(float)/255,630,60,.3,.95,['#FFFFFF','#FFE9A8'],2,9,.45)
def mapa():
    t=json.load(open('/tmp/arte/package/countries-50m.json')); sx,sy=t['transform']['scale']; tx,ty=t['transform']['translate']; arcs=[]
    for a in t['arcs']:
        x=y=0; o=[]
        for dx,dy in a: x+=dx; y+=dy; o.append((x*sx+tx,y*sy+ty))
        arcs.append(o)
    PX=19.2; mer=lambda la:np.degrees(np.log(np.tan(np.pi/4+np.radians(la)/2))); W0=2400; top=mer(63); H0=int((top-mer(-14))*PX); q=lambda p:((p[0]+95)*PX,(top-mer(max(-80,min(84,p[1]))))*PX)
    print('mapa',W0,H0,{n:tuple(round(v) for v in q(p)) for n,p in dict(VE=(-66.6,8.4),CO=(-74.1,5.1),DE=(10.2,51)).items()}); lay={k:Image.new('L',(W0*2,H0*2)) for k in('all','VE','CO','DE','ln')}; ids={'862':'VE','170':'CO','276':'DE'}
    for g in t['objects']['countries']['geometries']:
        ps=[g['arcs']] if g['type']=='Polygon' else g.get('arcs',[])
        for poly in ps:
            ring=[]; 
            for a in poly[0]: s=arcs[a] if a>=0 else arcs[~a][::-1]; ring+=s if not ring else s[1:]
            pt=[tuple(2*v for v in q(p)) for p in ring]; ImageDraw.Draw(lay['all']).polygon(pt,fill=255); ImageDraw.Draw(lay['ln']).line(pt,fill=255,width=3)
            if str(g.get('id')) in ids: ImageDraw.Draw(lay[ids[str(g['id'])]]).polygon(pt,fill=255)
    L={k:np.asarray(v.resize((W0,H0),Image.LANCZOS)).astype('f4')/255 for k,v in lay.items()}; n=fbm(W0,H0,160,700,8); g=np.clip(.5+(n-np.roll(n,(5,5),(0,1)))*11,0,1); sea=hx('#1B1356')*(.75+.5*fbm(W0,H0,420,720,6)[...,None]); near=gf(L['all'],16)*(1-L['all']); sea=sea+near[...,None]*hx('#6A5AE0')*.7; land=hx('#5B3FA6')*(.55+.8*g[...,None])
    i=sea*(1-L['all'][...,None])+land*L['all'][...,None]; i=i*(1-.45*np.clip(gf(np.roll(L['all'],(6,6),(0,1)),5)*(1-L['all']),0,1)[...,None])
    for k,c in dict(VE='#FFC93C',CO='#FF7FA8',DE='#FF9A4A').items(): i=i+(gf(L[k],22)*(1-L[k]))[...,None]*hx(c)*.7; i=mix(i,hx(c)*(.6+.75*g[...,None]),L[k]*.94)
    i=mix(i,np.broadcast_to(hx('#CDB9FF'),i.shape),L['ln']*.3); Image.fromarray((np.clip(i,0,1)*255).astype('u1')).save(S+'bg/mapa.png')
for n in sys.argv[1:]:
    r=globals()[n]()
    if r is not None: save(n,r)
    print(n,flush=True)
