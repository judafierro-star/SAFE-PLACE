from PIL import Image, ImageFilter; import numpy as np, glob, os
S='/tmp/arte/'; D='public/r/'; os.makedirs(D,exist_ok=True)
for f in glob.glob(S+'bg/*.png'): Image.open(f).crop((26,10,874,1390)).save(D+'bg-'+os.path.basename(f)[:-4]+'.webp',quality=74,method=6)
bb=None; sp=[]
for n in('petalo','petalo2'):
    im=Image.open(S+f'out/{n}_y.png'); a=np.asarray(im).astype(float)/255; bb=bb or im.getbbox()
    from scipy.ndimage import gaussian_filter as gf
    o=np.asarray(Image.open(S+f'out/{n}.png').convert('L')).astype(float)/255; al=a[...,3]; d=(o-gf(o*al,14)/(gf(al,14)+1e-3))*al; a[...,:3]=np.clip(a[...,:3]*np.clip(1+d[...,None]*2.6,.55,1.12),0,1)
    im=Image.fromarray((a*255).astype('u1')); x=Image.new('RGBA',im.size); al=im.getchannel('A').filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.55)); x.paste((70,22,0,255),(0,0),al); x.alpha_composite(im); p=x.crop((bb[0]-10,bb[1]-10,bb[2]+10,bb[3]+4)); sp.append(p); p.resize((int(p.width*420/p.height),420),Image.LANCZOS).save(D+n+'.webp',quality=86,method=6)
c=Image.open(S+'out/centro.png'); c.crop((26,24,616,614)).resize((460,460),Image.LANCZOS).save(D+'centro.webp',quality=84,method=6)
F=Image.new('RGBA',(900,900))
for p,off in((sp[1],10),(sp[0],0)):
    h=329; q=p.resize((int(900*.132),h),Image.LANCZOS)
    for k in range(18): z=Image.new('RGBA',(900,900)); z.paste(q,(450-q.width//2,0),q); F.alpha_composite(z.rotate(-(k*20+off),Image.BICUBIC))
q=c.crop((26,24,616,614)).resize((369,369),Image.LANCZOS); F.alpha_composite(q,(266,266)); F.resize((560,560),Image.LANCZOS).save(D+'flor.webp',quality=84,method=6)
for f in glob.glob(S+'out/tapa-*.png')+glob.glob(S+'out/base-*.png'): Image.open(f).resize((460,460),Image.LANCZOS).save(D+os.path.basename(f)[:-4]+'.webp',quality=82,method=6)
for n in {os.path.basename(f).rsplit('_',1)[0] for f in glob.glob(S+'fr/*_12.png')}:
    o=Image.new('RGBA',(13*380,380)); [o.paste(Image.open(S+f'fr/{n}_{i:02d}.png').resize((380,380),Image.LANCZOS),(380*i,0)) for i in range(13)]; o.save(D+f'k-{n}.webp',quality=78,method=5)
r=np.random.default_rng(2); g=np.zeros((420,420))
for s,k in((1,5),(3,5),(16,5)): e=np.asarray(Image.fromarray((r.random((420,420))*255).astype('u1')).filter(ImageFilter.GaussianBlur(s))).astype(float); g+=(e-e.mean())/e.std()*k/3
Image.fromarray(np.clip(np.array([251,243,228])+g[...,None],0,255).astype('u1')).save(D+'papel.webp',quality=70)
print(sum(os.path.getsize(f) for f in glob.glob(D+'*'))//1024,'KB',len(os.listdir(D)))
