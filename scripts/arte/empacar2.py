from PIL import Image; import glob,os,sys
A='/tmp/arte/'; D='public/r/'; L=Image.LANCZOS
for f in glob.glob(D+'tapa-*')+glob.glob(D+'base-*'):
    if os.path.basename(f).split('-')[1].split('.')[0] in('noche','amanecer','danza','jardin','gente','logro','fiesta'): os.rename(f,f.replace('tapa-','tapa-caja-').replace('base-','base-caja-'))
N=dict(noche='sobre',amanecer='bolsa',danza='corazon',jardin='frasco',gente='aereo',logro='cofre')
for k,v in N.items():
    for p in('tapa','base'):
        f=A+f's2/{p}-{k}.png'
        if os.path.exists(f): Image.open(f).save(D+f'{p}-{v}.webp',quality=84,method=6)
for n in('rosa','rosa2','ala','limonada','helado'):
    f=A+f's2/{n}.png'
    if os.path.exists(f): im=Image.open(f); (im.resize((200,200),L) if n=='ala' else im.resize((360,360),L)).save(D+n+'.webp',quality=84,method=6)
for f in glob.glob(A+'s2/*_15.png'):
    n=os.path.basename(f)[:-7]; z=(230 if n in('g-l','g-e','g-g','g-a') else 300); o=Image.new('RGBA',(16*z,z))
    for i in range(16): o.paste(Image.open(A+f's2/{n}_{i:02d}.png').resize((z,z),L),(z*i,0))
    o.save(D+f'm-{n}.webp',quality=78,method=5)
print(sum(os.path.getsize(f) for f in glob.glob(D+'*'))//1024,'KB',len(os.listdir(D)))
from PIL import Image
for n in 'linterna bandera estandarte pandero paloma cruz guacamaya arepa tequenos araguaney cuna capullo florecida'.split(): Image.open(A+f'v/{n}.png').save(D+n+'.webp',quality=84,method=6)
for n in 'linternas venezuela cielo vitral infancia'.split(): Image.open(A+f'bg/{n}.png').crop((26,10,874,1390)).save(D+f'bg-{n}.webp',quality=76,method=6)
Image.open(A+'bg/mapa.png').save(D+'bg-mapa.webp',quality=70,method=6); m=Image.open(D+'k-avion.webp'); m.crop((2280,0,2660,380)).save(D+'avion.webp',quality=86)
print(sum(os.path.getsize(f) for f in glob.glob(D+'*'))//1024,'KB total')
