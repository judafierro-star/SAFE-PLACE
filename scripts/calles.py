# Genera public/ruta/c/<lugar>.js con calles de OpenStreetMap. Uso: python3 calles.py <lugar>; escribe en ./c (pip: mapbox-vector-tile shapely). Agregar el lugar en C.
import json,math,sys,os,urllib.request as u,concurrent.futures as cf
import mapbox_vector_tile as mv
from shapely.geometry import shape,box
from shapely.ops import unary_union,linemerge
C=dict(madrid=(40.4165,-3.7),barcelona=(41.395,2.168),sevilla=(37.388,-5.99),granada=(37.177,-3.594),valencia=(39.468,-.365),sansebastian=(43.318,-1.985),lisboa=(38.713,-9.15),oporto=(41.146,-8.615),paris=(48.862,2.325),londres=(51.508,-.115),amsterdam=(52.369,4.892),bruselas=(50.855,4.355),brujas=(51.209,3.225),berlin=(52.517,13.39),praga=(50.087,14.415),viena=(48.207,16.372),budapest=(47.503,19.055),roma=(41.897,12.482),florencia=(43.77,11.253),venecia=(45.436,12.332),milan=(45.467,9.185),interlaken=(46.685,7.86),atenas=(37.974,23.728),copenhague=(55.68,12.575),malaga=(36.7213,-4.4214),bilbao=(43.263,-2.935),burgos=(42.3408,-3.704),alicante=(38.3452,-.481),alcobendas=(40.5475,-3.642),alcorcon=(40.3458,-3.8249),fuenlabrada=(40.2842,-3.7942),getafe=(40.3083,-3.7327),leganes=(40.3272,-3.7635),mostoles=(40.3223,-3.8649),parla=(40.237,-3.7742),pozuelo=(40.4349,-3.8138),torrejon=(40.4553,-3.4697))
Z=13;T='https://tiles.openfreemap.org/planet/20261227_080001_pt/%d/%d/%d.pbf'
def una(k):
    la,lo=C[k];N=2**Z;x=(lo+180)/360*N;y=(1-math.log(math.tan(math.pi/4+math.radians(la)/2))/math.pi)/2*N
    x0,y0=x-1.15,y-1.15;rg=(2.3,2.3);W=box(x0,y0,x0+2.3,y0+2.3);L=dict(a=[],p=[],g=[],m=[],c=[],v=[])
    for tx in range(int(x0),int(x0+2.3)+1):
        for ty in range(int(y0),int(y0+2.3)+1):
            f=f'tc/{Z}_{tx}_{ty}.pbf'
            if not os.path.exists(f):
                d=u.urlopen(u.Request(T%(Z,tx,ty),headers={'User-Agent':'itinerario-prototipo/1.0','Accept-Encoding':'identity'}),timeout=20).read()
                if d[:2]==b'\x1f\x8b':
                    import gzip;d=gzip.decompress(d)
                open(f,'wb').write(d)
            t=mv.decode(open(f,'rb').read(),default_options={'y_coord_down':True})
            for ly,ft in((a,b) for a in('water','park','landcover','transportation') for b in t.get(a,{}).get('features',[])):
                e=t[ly]['extent'];p=ft['properties'];c=p.get('class')
                if ly=='water':q='a'
                elif ly in('park','landcover'):
                    if ly=='landcover' and c not in('grass','wood'):continue
                    q='p'
                else:
                    if p.get('brunnel')=='tunnel':continue
                    q={'motorway':'g','trunk':'g','primary':'g','secondary':'m','tertiary':'m','minor':'c'}.get(c) or ('v' if c=='rail' and not p.get('service') else None)
                    if not q:continue
                try:g=shape(ft['geometry'])
                except Exception:continue
                from shapely.affinity import affine_transform as A
                g=A(g,[1/e,0,0,1/e,tx,ty])
                if q in'ap':
                    g=g.buffer(0).intersection(box(tx,ty,tx+1,ty+1))
                else:g=g.intersection(box(tx,ty,tx+1,ty+1))
                g=g.intersection(W)
                if not g.is_empty:L[q].append(g)
    R={};Q=4000
    def ln(co):
        l=[]
        for a,b in co:l+=[round((a-x0)*Q),round((b-y0)*Q)]
        return l[:2]+[v for i in range(2,len(l),2) for v in(l[i]-l[i-2],l[i+1]-l[i-1])]
    def piezas(g,t):
        if g.geom_type==t:return[g]
        return[z for y in getattr(g,'geoms',[]) for z in piezas(y,t)]
    for q,gs in L.items():
        if not gs:R[q]=[];continue
        if q in'ap':
            g=unary_union([x.buffer(.0006) for x in gs]).simplify(.0012);R[q]=[[ln(r.coords) for r in[p.exterior,*[i for i in p.interiors if i.length>.03]]] for p in piezas(g,'Polygon') if p.area>(.0004 if q=='a' else .0008)]
        else:
            g=unary_union([y for x in gs for y in piezas(x,'LineString')]);g=linemerge(g) if g.geom_type!='LineString' else g
            g=g.simplify(.0016 if q=='c' else .001);R[q]=[ln(p.coords) for p in piezas(g,'LineString') if p.length>(.03 if q=='c' else .01)]
    s=f'CALLES[{json.dumps(k)}]='+json.dumps(dict(z=Z,x=round(x0,5),y=round(y0,5),q=Q,w=2.3,**R),separators=(',',':'))+';'
    open(f'c/{k}.js','w').write(s);return k,len(s)//1024
if __name__=='__main__':
    os.makedirs('tc',exist_ok=True);os.makedirs('c',exist_ok=True)
    with cf.ProcessPoolExecutor(4) as ex:
        for f in cf.as_completed([ex.submit(una,k) for k in(sys.argv[1:] or C) if not os.path.exists(f'c/{k}.js')]):
            try:print(*f.result(),end=' | ',flush=True)
            except Exception as e:print('ERR',repr(e)[:120])
