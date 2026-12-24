import bpy, math, sys, time, random
from mathutils import Vector, Euler
from math import sin, cos, pi, radians as R
OUT='/tmp/arte/out/'
V=lambda h:tuple(((int(h[i:i+2],16)/255+.055)/1.055)**2.4 if int(h[i:i+2],16)>10 else int(h[i:i+2],16)/255/12.92 for i in (1,3,5))+(1,)
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene; s.render.engine='CYCLES'; s.cycles.device='CPU'; s.cycles.samples=48; s.cycles.use_denoising=True
    s.render.film_transparent=True; s.view_settings.view_transform='Khronos PBR Neutral'; s.view_settings.exposure=-.25
    s.render.image_settings.file_format='PNG'; s.render.image_settings.color_mode='RGBA'
    w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=V('#B9A4FF'); w.node_tree.nodes['Background'].inputs[1].default_value=.28
    def area(loc,size,e,c):
        l=bpy.data.lights.new('l','AREA'); l.size=size; l.energy=e; l.color=V(c)[:3]; o=bpy.data.objects.new('l',l); o.location=loc; o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler(); s.collection.objects.link(o)
    area((-3.5,-4.5,5),2.2,680,'#FFF6EC'); area((4.5,-2,1.5),2,230,'#FF9EC8'); area((1.5,4,3.5),2,620,'#A98BFF'); area((0,-6,-3),4,35,'#FFFFFF')
    c=bpy.data.cameras.new('c'); c.lens=85; o=bpy.data.objects.new('c',c); s.collection.objects.link(o); s.camera=o; return s
def cam(d=9.2,up=1.5,z=0):
    o=bpy.context.scene.camera; o.location=(0,-d,up+z); o.rotation_euler=(Vector((0,0,z))-o.location).to_track_quat('-Z','Y').to_euler()
def mat(c,rough=.35,metal=0,coat=.35,sss=0,em=0,sheen=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; p=m.node_tree.nodes['Principled BSDF']; I=p.inputs
    I['Base Color'].default_value=V(c); I['Roughness'].default_value=rough; I['Metallic'].default_value=metal; I['Coat Weight'].default_value=coat; I['Coat Roughness'].default_value=.12
    I['Subsurface Weight'].default_value=sss; I['Subsurface Radius'].default_value=(.25,.12,.1); I['Sheen Weight'].default_value=sheen
    if em: I['Emission Color'].default_value=V(c); I['Emission Strength'].default_value=em
    return m
gold=lambda:mat('#F2B544',.22,1,0)
def fin(o,m,smooth=True,sub=0,bev=0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: b=o.modifiers.new('b','BEVEL'); b.width=bev; b.segments=5
    if sub: x=o.modifiers.new('s','SUBSURF'); x.levels=x.render_levels=sub
    if smooth and o.type=='MESH':
        for p in o.data.polygons:p.use_smooth=True
    return o
def sph(loc,sc,m,rot=(0,0,0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=64,ring_count=32,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc if hasattr(sc,'__len__') else (sc,)*3; return fin(o,m)
def box(loc,sc,m,bev=.08,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=2,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; bpy.ops.object.transform_apply(location=False,rotation=False,scale=True); return fin(o,m,True,0,bev)
def cyl(loc,r,d,m,rot=(0,0,0),bev=.05,r2=None):
    bpy.ops.mesh.primitive_cone_add(vertices=96,radius1=r,radius2=r if r2 is None else r2,depth=d,location=loc,rotation=rot); o=bpy.context.object; fin(o,m,True,0,bev); return o
def tor(loc,R1,r,m,rot=(R(90),0,0),sc=(1,1,1)):
    bpy.ops.mesh.primitive_torus_add(major_radius=R1,minor_radius=r,major_segments=96,minor_segments=24,location=loc,rotation=rot); o=bpy.context.object; o.scale=sc; return fin(o,m)
def shp(pts,d,bev,m,loc=(0,0,0),rot=(0,0,0),sc=1):
    """Contorno (x,z) extruido hacia la cámara."""
    c=bpy.data.curves.new('c','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=d; c.bevel_depth=bev; c.bevel_resolution=6
    s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
    for p,(x,y) in zip(s.points,pts): p.co=(x*sc,y*sc,0,1)
    o=bpy.data.objects.new('c',c); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=(Euler(rot).to_matrix()@Euler((R(90),0,0)).to_matrix()).to_euler(); c.materials.append(m); return o
def tube(pts,r,m,flat=1,cyc=False,radii=None):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=8; c.use_fill_caps=True; s=c.splines.new('NURBS'); s.points.add(len(pts)-1); s.use_endpoint_u=not cyc; s.use_cyclic_u=cyc; s.order_u=4
    for i,(p,q) in enumerate(zip(s.points,pts)): p.co=(*q,1); p.radius=radii[i] if radii else 1
    o=bpy.data.objects.new('t',c); bpy.context.scene.collection.objects.link(o); c.materials.append(m); return o
def rpoly(ps,r,n=8):
    out=[]
    for i,p in enumerate(ps):
        a,b,c=Vector(ps[i-1]),Vector(p),Vector(ps[(i+1)%len(ps)]); u=(a-b).normalized()*r+b; w=(c-b).normalized()*r+b
        for k in range(n+1): t=k/n; q=u*(1-t)**2+b*2*t*(1-t)+w*t*t; out.append((q.x,q.y))
    return out
hp=[(.062*16*sin(t)**3,.062*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))+.1) for t in [2*pi*i/120 for i in range(120)]]
def heart(m,loc=(0,0,0),rot=(0,0,0),sc=1,dep=.42):
    K=22; vs=[]; fs=[]; N=len(hp)
    for k in range(-K,K+1):
        a=k/K*pi/2; s_=max(cos(a),0)**.62; y=sin(a)*dep
        vs+=[(x*s_,y,(z-.02)*s_) for x,z in hp]
    for k in range(2*K):
        for i in range(N): j=(i+1)%N; fs.append((k*N+i,k*N+j,(k+1)*N+j,(k+1)*N+i))
    me=bpy.data.meshes.new('h'); me.from_pydata(vs,[],fs); me.validate(); o=bpy.data.objects.new('h',me); bpy.context.scene.collection.objects.link(o); o.location=loc; o.rotation_euler=rot; o.scale=(sc,)*3; fin(o,m); x=o.modifiers.new('r','REMESH'); x.mode='VOXEL'; x.voxel_size=.02; x.use_smooth_shade=True; y=o.modifiers.new('s','SMOOTH'); y.factor=.8; y.iterations=14; return o
def tela(m,sc=260,st=.25):
    n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=sc; u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=st; u.inputs['Distance'].default_value=.02; c=n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'],t.inputs['Vector']); n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],b.inputs['Normal']); return m
def pelo(o,m,n=9000,l=.085):
    b=bpy.context.scene; o.modifiers.new('p','PARTICLE_SYSTEM'); st=o.particle_systems[0].settings; st.type='HAIR'; st.count=n; st.hair_length=l; st.child_type='INTERPOLATED'; st.rendered_child_count=9; st.roughness_2=.05; st.roughness_endpoint=.04; st.root_radius=.5; st.tip_radius=.1; st.radius_scale=.012; st.brownian_factor=.03
star=lambda r1,r2:rpoly([((r1 if i%2==0 else r2)*sin(i*pi/5),(r1 if i%2==0 else r2)*cos(i*pi/5)) for i in range(10)],.13)
def par(rot):
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e)
    for o in list(bpy.context.scene.objects):
        if o.type in('MESH','CURVE') and o.parent is None:o.parent=e
    e.rotation_euler=rot
def corazon():
    heart(mat('#7A3BF0',.12,0,1,.1),sc=1.12,dep=.46); par((0,0,R(-22)))
def hermanas():
    heart(mat('#F5366F',.12,0,1,.1),(-.42,.3,.2),(0,R(-14),R(-14)),.82); heart(mat('#7A3BF0',.12,0,1,.1),(.42,-.3,-.2),(0,R(12),R(-14)),.82)
def carta():
    p=tela(mat('#FFEBD2',.7,0,0,.05),90,.12); box((0,0,0),(1.2,.13,.82),p,.07); shp(rpoly([(-1.16,.78),(1.16,.78),(0,-.14)],.12),.02,.035,mat('#FFDCCB',.5,0,.1),(0,-.16,0)); cyl((0,-.25,-.1),.3,.13,mat('#D9264A',.25,0,.6),(R(90),0,0),.05); heart(mat('#FF5F7C',.25,0,.6),(0,-.31,-.11),(0,0,0),.17); par((0,R(-7),R(-22)))
def vale():
    pts=[(-1.3,.68),(1.3,.68)]+[(1.3-.24*sin(t),.24*cos(t)) for t in [pi*i/16 for i in range(17)]]+[(1.3,-.68),(-1.3,-.68)]+[(-1.3+.24*sin(t),-.24*cos(t)) for t in [pi*i/16 for i in range(17)]]
    shp(pts,.05,.05,mat('#F0366A',.3,0,.6),(-.05,.4,.28),(0,R(-20),R(-16))); shp(pts,.05,.05,mat('#FFC13B',.28,0,.6),(0,0,-.05),(0,R(-8),R(-16)))
    for o in [shp(star(.4,.2),.02,.04,mat('#FFF7E0',.3),(.22,-.17,0),(0,R(-8),R(-16)))]:pass
    for k in range(5): sph((-.62-.012*k,-.33,-.44+.2*k+0),.045,mat('#D98A12',.4))
def casa():
    w=mat('#FFE9D6',.6,0,.05,.05); box((0,0,-.35),(.82,.62,.62),w,.06); r=mat('#E23D55',.35,0,.4); shp(rpoly([(-1.16,0),(1.16,0),(0,1.02)],.1),.74,.06,r,(0,0,.28)); shp([(-.78,0),(.78,0),(0,.7)],.8,.01,w,(0,-.02,.34)); box((.5,.1,.95),(.13,.13,.34),mat('#B9304A'),.03)
    box((0,-.64,-.6),(.2,.05,.36),mat('#6B3FC0',.35),.05); sph((.1,-.71,-.6),.035,gold())
    for x in(-.52,.52): box((x,-.63,-.25),(.17,.03,.19),mat('#FFC64D',.3,0,0,0,2.2),.03); box((x,-.67,-.25),(.19,.012,.015),w,.005); box((x,-.67,-.25),(.015,.012,.2),w,.005)
    sph((0,-.77,.6),.14,mat('#FFC64D',.3,0,0,0,2)); cyl((0,0,-1.02),1.35,.12,mat('#58B368',.7,0,0),(0,0,0),.05); par((R(6),0,R(-26)))
def mundo():
    m=mat('#2F86E8',.25,0,.6); n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=1.7; t.inputs['Detail'].default_value=5; r=n.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].position=.52; e[0].color=V('#2B78E0'); e[1].position=.535; e[1].color=V('#4FC47A'); c=n.nodes.new('ShaderNodeTexCoord'); n.links.new(c.outputs['Object'],t.inputs['Vector']); n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color'])
    sph((0,0,.18),.88,m); g=gold(); a=[(1.06*cos(t),0,1.06*sin(t)) for t in [R(-115)+R(210)*i/40 for i in range(41)]]
    o=tube(a,.055,g); o.location=(0,0,.18); o.rotation_euler=(0,R(-12),0); cyl((-.1,0,-1.0),.1,.3,g); cyl((-.1,0,-1.17),.58,.13,g,(0,0,0),.06)
def oso():
    b=mat('#C07A45',.75,0,0,.05,0,1); l=mat('#F3CFA4',.75,0,0,.05,0,1); k=mat('#2A1720',.12,0,1)
    sph((0,.1,-.55),(.68,.56,.66),b); sph((0,-.33,-.55),(.42,.2,.44),l); sph((0,-.05,.45),(.68,.6,.6),b)
    for s in(-1,1): sph((s*.5,.02,.97),(.23,.15,.23),b); sph((s*.5,-.1,.97),(.13,.08,.13),l); sph((s*.24,-.61,.55),.085,k); sph((s*.265,-.69,.59),.022,mat('#FFFFFF',.2,0,0,0,2)); sph((s*.72,-.2,-.32),(.2,.2,.38),b,(R(-25),R(s*-28),0)); sph((s*.48,-.45,-1.02),(.26,.34,.25),b); sph((s*.48,-.76,-1.0),(.15,.06,.15),l)
    sph((0,-.6,.32),(.27,.17,.2),l); sph((0,-.8,.4),(.09,.06,.065),k); r=mat('#8A55F0',.3,0,.5)
    for s in(-1,1): sph((s*.2,-.66,-.1),(.2,.09,.14),r,(0,R(s*18),0))
    sph((0,-.68,-.1),.08,r)
    for o in [q for q in bpy.context.scene.objects if q.type=='MESH' and q.data.materials and q.data.materials[0] in(b,l)]: pelo(o,None,int(200+5200*o.scale.x*o.scale.z),.075)
def zapatillas():
    s=tela(mat('#F58CA8',.3,0,.2,.05,0,.7),240,.12); inn=mat('#FFE1DC',.7); rb=mat('#FF8FB0',.25,0,.4,0,0,.6)
    for sg,off in((-1,.05),(1,-.28)):
        n=26; pr=[(-1.25,.17),(-1.2,.235),(-1.0,.29),(-.6,.36),(-.1,.41),(.35,.37),(.7,.3),(.92,.2),(.98,.05)]
        o=tube([(0,0,z) for z,_ in pr],1,s,radii=[r for _,r in pr]); op=sph((0,-.2,.22),(.25,.24,.56),inn); rim=tor((0,-.27,.2),.3,.035,rb,(R(84),0,0),(1,1.95,1))
        z=[tube([(.29,-.1,.72),(.1,-.4,.95),(-.28,-.2,1.12),(-.25,.2,1.22),(.2,.2,1.32),(.28,-.25,1.42),(-.1,-.4,1.52)],.05,rb)]
        e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e)
        for q in[o,op,rim]+z:q.parent=e
        e.location=(sg*.4,off,-.12); e.rotation_euler=(0,R(sg*17),R(sg*14)); e.scale=(.95,)*3
    sph((0,-.72,-.28),(.0,.0,.0),rb)
def brote():
    t=tela(mat('#C95A30',.75,0,0),14,.35); cyl((0,0,-.72),.5,.85,t,(0,0,0),.04,.68); tor((0,0,-.3),.68,.1,t,(0,0,0)); cyl((0,0,-.31),.63,.08,mat('#5A3424',.95,0,0)); g=mat('#4DBB5B',.35,0,.4,.1); tube([(0,0,-.3),(.03,0,.1),(-.03,0,.45),(0,0,.72)],.06,g)
    for s,a,k in((-1,40,1),(1,34,1.12)):
        leaf=[(sin(pi*t)*.36*(1-.25*t),t*1.05) for t in [i/20 for i in range(21)]]; leaf=leaf+[(-x,y) for x,y in leaf[-2:0:-1]]
        shp(leaf,.02,.06,g,(0,0,.6),(R(-14),R(s*(90-a)),R(s*-22)),k)
    sph((0,-.63,-.72),(.0,)*3,g); heart(mat('#FFE3C8',.4),(0,-.6,-.75),(R(-10),0,0),.24)
def huella():
    m=mat('#FF7FA6',.25,0,.6,.15); sph((0,0,-.38),(.72,.34,.56),m); sph((-.36,0,-.55),(.4,.32,.36),m); sph((.36,0,-.55),(.4,.32,.36),m)
    for x,z,a in((-.88,.2,24),(-.34,.68,8),(.34,.68,-8),(.88,.2,-24)): sph((x,0,z),(.27,.24,.37),m,(0,R(-a),0))
    par((0,R(10),R(-18)))
def audifonos():
    b=mat('#7A45E8',.22,0,.8); a=[(.95*cos(t),0,.95*sin(t)*1.08) for t in [R(-8)+R(196)*i/40 for i in range(41)]]; tube(a,.12,b); c=mat('#FFD0E0',.6,0,0,.1)
    tube([(.83*cos(t),0,.83*sin(t)*1.08) for t in [R(35)+R(110)*i/30 for i in range(31)]],.1,c)
    for s in(-1,1): cyl((s*.98,0,-.42),.5,.3,b,(0,R(90),0),.12); cyl((s*.76,0,-.42),.45,.24,c,(0,R(90),0),.11); tor((s*1.14,0,-.42),.3,.03,gold(),(0,R(90),0))
    par((R(8),0,R(-32)))
def libro():
    c=tela(mat('#42189E',.5,0,.15),45,.35); p=mat('#FFF6E3',.7,0,0); box((0,.0,0),(.86,.24,1.12),p,.03); box((.02,-.27,0),(.94,.045,1.2),c,.04); box((.02,.27,0),(.94,.045,1.2),c,.04); cyl((-.88,0,0),.3,2.4,c,(0,0,0),.05); g=gold(); box((.08,-.33,.12),(.065,.03,.55),g,.02); box((.08,-.33,.27),(.33,.03,.065),g,.02)
    for x in(-.62,.78): box((x,-.32,0),(.012,.01,1.02),g,.004)
    for z in(-1.02,1.02): box((.08,-.32,z),(.7,.01,.012),g,.004)
    box((.35,-.0,-1.3),(.07,.02,.26),mat('#F0366A',.4),.01); par((R(4),R(8),R(26)))
def avion():
    w=mat('#FFFFFF',.2,0,.8); v=mat('#7A45E8',.25,0,.6); r=mat('#F0366A',.25,0,.6); sph((0,0,0),(1.3,.3,.32),w); wing=rpoly([(-.35,0),(.35,0),(-.25,1.35),(-.6,1.35)],.08)
    for s in(-1,1): o=shp(wing,.02,.05,v,(.1,s*.12,-.05)); o.rotation_euler=(0 if s>0 else pi,0,0); o=shp(wing,.02,.04,r,(-.95,s*.05,.08),sc=.42); o.rotation_euler=(0 if s>0 else pi,0,0); cyl((.22,s*.62,-.2),.13,.42,w,(0,R(90),0),.05)
    shp(rpoly([(-.2,0),(.3,0),(-.12,.62),(-.4,.62)],.06),.02,.04,r,(-.98,0,.15)); 
    for i in range(6): sph((.55-.22*i,-.285+.006*abs(i-1),.08),(.055,.03,.06),mat('#3A6FE0',.1,0,1))
    sph((1.03,-.05,.12),(.2,.2,.1),mat('#3A6FE0',.1,0,1)); par((R(30),R(-20),R(-28)))
def globos():
    for x,z,c,y in((-.6,.42,'#F0366A',.1),(.6,.5,'#FFB92E',.12),(0,.72,'#8A55F0',-.35)):
        sph((x,y,z),(.52,.52,.62),mat(c,.12,0,1,.25)); cyl((x*.97,y,z-.65),.09,.12,mat(c,.2),(0,0,0),.02,.02); tube([(x*.97,y,z-.68),(x*.6,y,z-1.1),(x*.25,0,-.9),(0,0,-1.35)],.014,mat('#FFF2DF',.5))
    b=mat('#FFF2DF',.4)
    for s in(-1,1): sph((s*.13,0,-1.12),(.14,.06,.09),b,(0,R(s*20),0))
def birrete():
    k=tela(mat('#2B1470',.75,0,0,0,0,.8),300,.4); cyl((0,0,-.28),.62,.62,k,(0,0,0),.05,.7); box((0,0,.12),(1.02,1.02,.06),k,.035,(0,0,R(45))); g=gold(); cyl((0,0,.21),.1,.07,g); tube([(0,0,.24),(.5,-.3,.23),(.98,-.5,.18),(1.02,-.52,-.1),(1.02,-.52,-.42)],.03,g); cyl((1.02,-.52,-.62),.12,.4,g,(0,0,0),.03,.06); sph((1.02,-.52,-.42),.085,g); par((R(24),0,R(-14)))
def estrella():
    shp(star(1.18,.62),.1,.2,mat('#FFB81C',.14,.25,1,.1),sc=.92); par((0,R(-8),R(-22)))
def claqueta():
    k=mat('#33206E',.35,0,.4); w=mat('#FFFFFF',.35); box((0,0,-.28),(1.12,.12,.68),k,.06)
    for a,z in((0,.52),(16,.78)):
        rt=(0,R(-a),0); e0=len(bpy.context.scene.objects); L=[box((1.12,0,0),(1.12,.14,.13),k,.04)]+[shp([(.1+.5*i,-.13),(.35+.5*i,-.13),(.5+.5*i,.13),(.25+.5*i,.13)],.005,.004,w,(0,-.146,0)) for i in range(4)]
        e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e)
        for q in L:q.parent=e
        e.location=(-1.12,0,z); e.rotation_euler=rt
    shp(rpoly([(-.24,-.34),(-.24,.34),(.38,0)],.08),.02,.05,mat('#FFB92E',.2,0,.8),(0,-.16,-.3))
    par((0,R(-6),R(-20)))
def caja(c,rc,part='all'):
    def f():
        m=tela(mat(c,.42,0,.12,0,0,.35),300,.35); r=mat(rc,.24,.25,.5,0,0,.5); box((0,0,-.45),(.86,.86,.62),m,.05); box((0,0,.26),(.95,.95,.17),m,.05)
        for s in((.2,.875,.625),(.875,.2,.625)): box((0,0,-.45),s,r,.02)
        for s in((.2,.965,.178),(.965,.2,.178)): box((0,0,.26),s,r,.02)
        for sg in(-1,1):
            p=[(0,0,.46),(sg*.25,-.12,.72),(sg*.62,-.18,1.02),(sg*.86,-.1,.86),(sg*.72,-.05,.56),(sg*.3,-.02,.47),(0,0,.46)]
            cu=tube(p,.0,r); cu.data.extrude=.17; cu.data.bevel_depth=.022; t=tube([(0,-.02,.47),(sg*.3,-.45,.52),(sg*.5,-.9,.47),(sg*.55,-1.02,.2)],0,r); t.data.extrude=.12; t.data.bevel_depth=.018
        sph((0,-.06,.55),(.17,.17,.14),r)
        if part!='all':
            top=[o for o in bpy.context.scene.objects if o.type in('MESH','CURVE') and (o.type=='CURVE' or o.location.z>.2)]
            for o in [q for q in bpy.context.scene.objects if q.type in('MESH','CURVE')]:
                if (o in top)!=(part=='tapa'): bpy.data.objects.remove(o)
            if part=='base': box((0,0,.17),(.84,.84,.012),mat('#FFE7A0',.5,0,0,0,3),.0)
        par((0,0,R(28)))
    return f
def petalo(c1,c2):
    def f():
        import bmesh
        me=bpy.data.meshes.new('p'); nx,ny=40,90; vs=[]; fs=[]
        for j in range(ny+1):
            t=j/ny; w=.4*(sin(pi*min(1,t**.8*.985+.015))**.72)*(1-.1*t)+.01
            for i in range(nx+1):
                u=i/nx*2-1; x=u*w; y=.2*u*u*w/.36-.035*cos(u*8)*sin(pi*t)-.016*cos(u*27+t*2)*sin(pi*t)+.3*(t-.35)**2; vs.append((x+.02*sin(t*5),y,t*2.3-1.15))
        for j in range(ny):
            for i in range(nx): a=j*(nx+1)+i; fs.append((a,a+1,a+nx+2,a+nx+1))
        me.from_pydata(vs,[],fs); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); m=tela(mat(c1,.5,0,.05,.2,0,.25),40,.12); n=m.node_tree; b=n.nodes['Principled BSDF']; tc=n.nodes.new('ShaderNodeTexCoord'); sx=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=V(c2); r.color_ramp.elements[1].color=V(c1); r.color_ramp.elements[1].position=.62; n.links.new(tc.outputs['Generated'],sx.inputs[0]); n.links.new(sx.outputs[2],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Base Color']); fin(o,m); x=o.modifiers.new('s','SOLIDIFY'); x.thickness=.02; bpy.context.scene.world.node_tree.nodes['Background'].inputs[1].default_value=.9
    return f
def centro():
    sph((0,.35,0),(1.12,.5,1.12),mat('#4A2410',.8)); ms=[mat(c,.5,0,.2) for c in('#3A1C0C','#5A2D12','#8A4A16','#C9791C','#F0A52A')]; n=900
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12,ring_count=8); base=[]
    b0=bpy.context.object
    for m in ms: me=b0.data.copy(); me.materials.append(m); [setattr(p,'use_smooth',True) for p in me.polygons]; base.append(me)
    bpy.data.objects.remove(b0)
    for i in range(n):
        q=math.sqrt((i+.5)/n); a=i*2.39996; r=1.17*q; h=-.16*sin(pi*min(1,q*1.05))-.02; k=0 if q<.33 else 1 if q<.52 else 2 if q<.72 else 3 if q<.88 else 4; o=bpy.data.objects.new('s',base[min(4,max(0,k+(1 if i%7==0 else 0)))]); s=.028+.018*q; o.scale=(s,s*2.1,s); o.location=(r*cos(a),h+.0,r*sin(a)); bpy.context.scene.collection.objects.link(o)
BOX=dict(noche=('#4B2BB5','#FFC64D'),amanecer=('#F0567C','#FFE1A8'),danza=('#FFB3CB','#E2366B'),jardin=('#3FA7E8','#FFD447'),gente=('#FF9A2E','#7A3FE0'),logro=('#D93250','#FFC64D'),fiesta=('#7A2FD0','#FF6FA8'))
O=dict(corazon=corazon,hermanas=hermanas,carta=carta,vale=vale,casa=casa,mundo=mundo,oso=oso,zapatillas=zapatillas,brote=brote,huella=huella,audifonos=audifonos,libro=libro,avion=avion,globos=globos,birrete=birrete,estrella=estrella,claqueta=claqueta,petalo=petalo('#FFC000','#EE7400'),petalo2=petalo('#EE8A00','#963A00'),centro=centro,**{f'{q}-{k}':caja(*v,part=pt) for q,pt in(('caja','all'),('tapa','tapa'),('base','base')) for k,v in BOX.items()})
import os
FR=int(os.environ.get('FR','1')); OUT=os.environ.get('OUT',OUT); res=int(sys.argv[1])
for k in sys.argv[2:] or O:
    s=reset(); t=time.time(); O[k](); s.render.resolution_x=s.render.resolution_y=res
    if k.startswith('petalo'): cam(9.2,0); s.camera.data.lens=125; s.render.resolution_x=int(res*.42)
    elif k=='centro': cam(9.2,0); s.camera.data.lens=125
    else: cam(9.2,3.0 if k[:5] in('caja-','tapa-','base-') else 1.7, .1 if k[:5] in('caja-','tapa-','base-') else 0); s.camera.data.lens=93 if k[:5] not in('caja-','tapa-','base-') else 100
    if FR>1:
        e=bpy.data.objects.new('root',None); s.collection.objects.link(e)
        for o in list(s.objects):
            if o is not e and o.parent is None and o.type in('MESH','CURVE','EMPTY'): o.parent=e
        for f in range(FR):
            e.rotation_euler=(0,0,R(-38+76*f/(FR-1))); s.render.filepath=f'{OUT}{k}_{f:02d}.png'; bpy.ops.render.render(write_still=True)
    else: s.render.filepath=OUT+k+'.png'; bpy.ops.render.render(write_still=True)
    print('OK',k,round(time.time()-t,1),flush=True)
