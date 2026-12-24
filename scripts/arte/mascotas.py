import os,sys
src=open('/tmp/arte/r.py').read(); exec(src[:src.index("import os\nFR=")])
OUT=os.environ.get('OUT','/tmp/arte/s/')
def emp(loc=(0,0,0),p=None):
    e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e); e.location=loc; e.parent=p; return e
def put(o,p):
    o.parent=p; o.location=Vector(o.location)-Vector(p['w']) if 'w' in p else o.location; return o
def hair(o,l=.07,n=1.,curl=0):
    pelo(o,None,int(n*(300+5200*o.scale.x*max(o.scale.z,.12))),l); st=o.particle_systems[0].settings; st.render_step=4
    if curl: st.kink='CURL'; st.kink_amplitude=curl; st.kink_frequency=3; st.rendered_child_count=12; st.clump_factor=.55
# ---------- mascotas ----------
def pet(kind):
    dog=kind in('presley','joy'); C=dict(presley=('#FFF8EE','#FFFFFF','#3A2A34'),joy=('#E3A344','#F9DDA0','#C07F26'),jessi=('#E8924A','#FCE3C6','#B3602A'),sanemi=('#FBF5EE','#FFFFFF','#3B3038'),mono=('#7A4A2C','#F0C9A0','#7A4A2C'))[kind]
    f=lambda c:mat(c,.8,0,0,.04,0,.6); A,Bm,Cc=map(f,C); k=mat('#1E1218',.08,0,1); pink=mat('#FF93AE',.4,0,.4)
    L=.13 if kind=='presley' else .1 if kind=='joy' else .055; cu=.035 if kind=='presley' else 0
    root=emp((0,0,-.1)); H=emp((0,-.05,.18),root); H['w']=(0,-.05,.18)
    def b(loc,sc,m,rot=(0,0,0),h=1,par_=root,l=None):
        o=sph(loc,sc,m,rot)
        if h: hair(o,l or L,h,cu)
        return put(o,par_)
    b((0,.12,-.58),(.52,.46,.56),A); b((0,-.2,-.5),(.33,.2,.4),Bm)
    for s in(-1,1):
        b((s*.22,-.42,-.78),(.14,.15,.32),A if kind!='mono' else A); b((s*.22,-.55,-1.05),(.17,.22,.11),Bm if kind!='mono' else mat('#F0C9A0',.6)); b((s*.46,-.12,-.92),(.24,.34,.2),A)
    T=emp((.0,.45,-.8),root); T['w']=(0,.45,-.8)
    if dog: put(b((.42,.5,-.5),(.12,.12,.42),A,(0,R(38),0),1,None,L*1.4),T) if False else b((.45,.5,-.45),(.12,.12,.44),A,(0,R(42),0),1,T,L*1.5)
    else:
        ps=[(.1,.45,-.9),(.6,.5,-.85),(.86,.45,-.4),(.72,.45,.05),(.9,.45,.25)]; t=tube([tuple(Vector(q)-Vector(T['w'])) for q in ps],.085,A if kind!='sanemi' else Cc); t.parent=T
    hz=.52; b((0,-.05,hz),(.62,.54,.52),A,h=1.2,par_=H)
    eyes=[]
    if kind=='mono':
        fc=mat('#F0C9A0',.55,0,.05,.1)
        for s in(-1,1): put(sph((s*.22,-.42,hz+.08),(.25,.2,.25),fc),H); put(sph((s*.66,.0,hz+.05),(.2,.1,.22),A),H); put(sph((s*.67,-.07,hz+.05),(.13,.07,.15),pink),H)
        put(sph((0,-.45,hz-.2),(.36,.26,.24),fc),H); put(sph((-.05,-.71,hz-.12),(.022,.02,.016),k),H); put(sph((.05,-.71,hz-.12),(.022,.02,.016),k),H)
        put(tube([(-.17,-.67,hz-.22),(-.08,-.72,hz-.29),(.08,-.72,hz-.29),(.17,-.67,hz-.22)],.014,k),H)
        ey,ez,er=-.6,hz+.1,.075
    else:
        b((0,-.5,hz-.14),(.25,.2,.17) if dog else (.2,.12,.13),Bm,h=.8,par_=H,l=L*.45); ey,ez,er=(-.555,hz+.08,.09)
        if dog:
            put(sph((0,-.72,hz-.05),(.095,.07,.068),k),H); put(tube([(-.13,-.66,hz-.2),(-.06,-.71,hz-.25),(0,-.72,hz-.2),(.06,-.71,hz-.25),(.13,-.66,hz-.2)],.014,k),H); put(sph((0,-.68,hz-.29),(.065,.04,.09),pink),H)
            for s in(-1,1): b((s*.62,-.03,hz-.02),(.15,.13,.36),A if kind=='presley' else Cc,(0,R(s*-14),0),1.2,H,L*1.2)
            if kind=='presley':
                for x,z in((-.25,.5),(0,.56),(.25,.5)): b((x,-.12,hz+z),(.2,.2,.17),A,h=1.3,par_=H)
        else:
            shp_=lambda *a,**q:put(shp(*a,**q),H)
            for s in(-1,1): e=cyl((s*.38,-.05,hz+.5),.2,.36,A,(0,R(s*20),0),.02,.02); e.scale=(1,.55,1); hair(e,L*.7,.6); put(e,H); e=cyl((s*.38,-.14,hz+.47),.12,.24,pink,(0,R(s*20),0),.01,.01); e.scale=(1,.35,1); put(e,H)
            put(sph((0,-.62,hz-.07),(.045,.03,.034),pink),H); put(tube([(-.1,-.6,hz-.17),(-.05,-.625,hz-.2),(0,-.625,hz-.13),(.05,-.625,hz-.2),(.1,-.6,hz-.17)],.011,k),H); w=mat('#FFFFFF',.4)
            for s in(-1,1):
                for q in(-.05,.02,.09): put(tube([(s*.17,-.56,hz-.13+q*.5),(s*.45,-.62,hz-.13+q*1.3),(s*.74,-.55,hz-.15+q*2.2)],.006,w),H)
            if kind=='jessi':
                for x,rt in((0,0),(-.17,14),(.17,-14)): b((x,-.29,hz+.38),(.045,.17,.13),Cc,(R(-32),R(rt),0),1.5,H)
                for s in(-1,1): b((s*.53,-.2,hz+.03),(.1,.18,.035),Cc,h=2,par_=H); b((s*.53,-.2,hz-.1),(.1,.18,.035),Cc,h=2,par_=H)
        if kind in('presley','sanemi'): b((-.23,-.4,hz+.1),(.2,.13,.21),Cc,h=1.3,par_=H,l=L*.55)
        if kind=='sanemi': b((.3,.02,hz+.34),(.28,.26,.2),Cc,h=1.3,par_=H); b((.25,.3,-.35),(.32,.32,.3),Cc)
        if kind=='sanemi' or kind=='presley': ey-=.02
    for s in(-1,1):
        E=emp((s*.235,ey,ez),None); E.parent=H; E.location=Vector((s*.235,ey,ez))-Vector(H['w']); ring=mat('#8A4E1E' if dog or kind=='mono' else ('#4FA05A' if kind=='jessi' else '#4A8FD8'),.1,0,1)
        for loc,sc,m in((((0,0,0),(er*1.12,er*.7,er*1.12),ring)),((0,-er*.22,0),(er*.86,er*.6,er*.92),k),((er*.36,-er*.78,er*.36),(er*.27,er*.14,er*.27),mat('#FFFFFF',.2,0,0,0,2.5)),((-er*.3,-er*.8,-er*.32),(er*.13,er*.08,er*.13),mat('#FFFFFF',.2,0,0,0,1.5))): o=sph(loc,sc,m); o.parent=E
        if kind in('presley','sanemi') and s<0: o=sph((0,.02,0),(er*1.3,er*.6,er*1.3),Bm); o.parent=E
        eyes.append(E)
    # moño morado
    col=mat('#7A3BF0',.25,0,.7); 
    for s in(-1,1): put(sph((s*.17,-.5,-.0),(.17,.08,.12),col,(0,R(s*16),0)),root)
    put(sph((0,-.54,0),(.07,.06,.07),col),root)
    def anim(f,n):
        t=2*pi*f/n; H.rotation_euler=(R(3)*sin(2*t),R(9)*sin(t),R(9)*sin(t+.6)); T.rotation_euler=(0,R(22 if dog else 9)*sin((3 if dog else 1)*t),R(16 if dog else 6)*sin((3 if dog else 1)*t)); root.scale=(1,1,1+.012*sin(2*t))
        bl={int(n*.55):.35,int(n*.55)+1:.08,int(n*.55)+2:.5}.get(f,1)
        for e in eyes:e.scale=(1,1,bl)
    return anim
# ---------- globos metálicos ----------
def globo(path,c,cyc=False):
    def f():
        m=mat(c,.13,1,.6); n=m.node_tree; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=2.6; t.inputs['Detail'].default_value=3; u=n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value=.35; u.inputs['Distance'].default_value=.12; n.links.new(t.outputs[0],u.inputs['Height']); n.links.new(u.outputs[0],n.nodes['Principled BSDF'].inputs['Normal'])
        obs=[]
        for p in path:
            o=tube([(x,0,z) for x,z in p],.27,m); 
            for q in(p[0],p[-1]): sph((q[0],0,q[1]),.27,m)
        w=bpy.context.scene.world.node_tree; g=w.nodes.new('ShaderNodeTexSky') if False else w.nodes.new('ShaderNodeTexGradient'); r=w.nodes.new('ShaderNodeValToRGB'); mp=w.nodes.new('ShaderNodeMapping'); tc=w.nodes.new('ShaderNodeTexCoord'); mp.inputs['Rotation'].default_value=(0,R(90),0); mp.inputs['Location'].default_value=(.5,0,0); mp.inputs['Scale'].default_value=(.5,.5,.5)
        e=r.color_ramp.elements; e[0].color=V('#3A1F8A'); e[1].color=V('#FFFFFF'); x=r.color_ramp.elements.new(.45); x.color=V('#FF8FC0'); x=r.color_ramp.elements.new(.6); x.color=V('#8F6BFF')
        w.links.new(tc.outputs['Generated'],mp.inputs[0]); w.links.new(mp.outputs[0],g.inputs[0]); w.links.new(g.outputs[0],r.inputs[0]); w.links.new(r.outputs[0],w.nodes['Background'].inputs[0]); w.nodes['Background'].inputs[1].default_value=1.0
        root=emp()
        for o in list(bpy.context.scene.objects):
            if o.type in('MESH','CURVE'):o.parent=root
        def a(f,n): t=2*pi*f/n; root.rotation_euler=(R(4)*sin(t),0,R(16)*sin(t))
        a(0,8); return a
    return f
arc=lambda cx,cz,rx,rz,a,b,n=24:[(cx+rx*cos(R(a+(b-a)*i/n)),cz+rz*sin(R(a+(b-a)*i/n))) for i in range(n+1)]
ln=lambda a,b,n=8:[(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n) for i in range(n+1)]
GOLD='#F5B52E'; VIO='#8A4DF5'
G={'l':([ln((-.45,.85),(-.45,-.8))+ln((-.4,-.82),(.5,-.82))[1:]],VIO),'e':([ln((.5,.82),(-.4,.82))+ln((-.45,.8),(-.45,-.8))+ln((-.4,-.82),(.5,-.82)),ln((-.4,0),(.35,0))],VIO),'g':([arc(0,0,.62,.84,45,330)+ln((.55,-.4),(.55,-.05))+ln((.5,-.02),(.12,-.02))[1:]],VIO),'a':([ln((-.62,-.85),(0,.85))+ln((.02,.85),(.62,-.85)),ln((-.36,-.3),(.36,-.3))],VIO),
 'uno':([ln((-.4,.5),(.06,.85))+ln((.08,.82),(.08,-.85)),ln((-.4,-.85),(.52,-.85))],GOLD),'ocho':([arc(0,.45,.4,.4,0,360,36),arc(0,-.42,.5,.45,0,360,36)],GOLD)}
# ---------- empaques: base + tapa ----------
def quita(L,part,which):
    if part!='all':
        for o in list(bpy.context.scene.objects):
            if o.type in('MESH','CURVE') and ((o in L)!=(part==which)): bpy.data.objects.remove(o)
def sobre(c,seal,air,part):
    def f():
        p=tela(mat(c,.6,0,.05,.05),90,.12); d=mat(air and '#F7E7CF' or '#5A2BC0',.6); box((0,.1,0),(1.25,.05,.85),d,.04); body=shp(rpoly([(-1.25,.84),(0,-.12),(1.25,.84),(1.25,-.86),(-1.25,-.86)],.05),.03,.02,p,(0,-.02,0))
        if air:
            for i in range(15):
                x=-1.17+i*.165; shp([(x-.06,-.86),(x+.03,-.86),(x+.1,-.74),(x+.01,-.74)],.004,.003,mat('#E0335C' if i%2 else '#3565D8',.5),(0,-.08,0))
            box((.88,-.09,-.38),(.17,.008,.2),mat('#FFD25A',.5),.01); heart(mat('#E0335C',.4),(.88,-.11,-.38),(0,0,0),.12)
        T=[shp(rpoly([(-1.24,.85),(1.24,.85),(0,-.22)],.1),.02,.025,tela(mat(air and '#FFF6E6' or '#9A66FF',.55,0,.05),90,.12),(0,-.12,0)),cyl((0,-.2,-.1),.27,.11,mat(seal,.25,.0,.6),(R(90),0,0),.045),heart(mat(seal,.2,0,.8),(0,-.26,-.1),(0,0,0),.14)]
        quita(T,part,'tapa')
    return f
def bolsa(part):
    def f():
        p=tela(mat('#F56A9A',.45,0,.15,0,0,.3),200,.15); me=cyl((0,0,-.35),1.0,1.65,p,(0,0,R(45)),.03,1.16); me.scale=(1,.62,1); bpy.context.view_layer.update()
        g=gold(); 
        for y in(-.52,): tube([(-.4,y,.42),(-.42,y-.06,.95),(-.2,y-.08,1.22),(.2,y-.08,1.22),(.42,y-.06,.95),(.4,y,.42)],.035,g)
        for i in range(3): pass
        n=8
        for k in range(12): a=k*pi/6; o=sph((.32*cos(a),-.7-.02*(k%2),-.35+.32*sin(a)),(.13,.03,.075),mat('#FFC41F',.5,0,.1),(0,-a,0))
        sph((0,-.74,-.35),(.2,.06,.2),mat('#5A2D12',.6))
        T=[]; random.seed(4)
        for i in range(9):
            x=-.62+i*.155; T.append(shp(rpoly([(-.26,-.5),(.26,-.5),(.2+.1*random.random(),.18),(0,.55+.2*random.random()),(-.24,.15)],.05),.004,.004,mat(('#F3E8FF','#C9A8FF','#FFF7FB')[i%3],.7,0,0,.2),(x,.12*((i%3)-1),.62),(R(random.uniform(-14,14)),R((x)*26),R(random.uniform(-40,40)))))
        quita(T,part,'tapa')
    return f
def joyero(part):
    def f():
        v=tela(mat('#7A1FB8',.7,0,0,0,0,1),300,.4); g=gold(); s=mat('#FFE3EC',.4,0,.2,.1,0,.6)
        H=[(16*sin(t)**3/16,(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16) for t in [2*pi*i/90 for i in range(90)] if .3<t<2*pi-.3 and abs(t-pi)>.3]
        def slab(z,h,m,k): return shp([(x*k,y*k) for x,y in H],h/2,.05,m,(0,0,z),(R(-90) if False else 0,0,0))
        def lay(z,h,m,k):
            o=slab(0,h,m,k); o.rotation_euler=(o.rotation_euler.x-R(90),0,0); o.location=(0,0,z); return o
        lay(-.42,.62,v,1.08); lay(-.08,.07,g,1.13); lay(-.02,.04,s,.98)
        T=[lay(.16,.34,v,1.13),lay(.0,.05,g,1.16),sph((0,-1.2,-.02),(.11,.07,.11),g)]
        for k in range(12): t=2*pi*k/12; T.append(sph((.72*sin(t)**3,-(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16*.72,.38),(.05,.05,.05),mat('#FFF4EA',.1,0,1)))
        quita(T,part,'tapa')
    return f
def frasco(part):
    def f():
        gl=mat('#EAF6FF',.03,0,1); i=gl.node_tree.nodes['Principled BSDF'].inputs; i['Transmission Weight'].default_value=1; i['IOR'].default_value=1.12; i['Alpha'].default_value=.38
        cyl((0,0,-.35),.8,1.6,gl,(0,0,0),.2); tor((0,0,.5),.62,.06,gl,(0,0,0)); random.seed(3)
        for k in range(26): a=random.random()*6.3; r=.55*random.random()**.5; sph((r*cos(a),r*sin(a),-.98+1.35*random.random()),random.uniform(.03,.06),mat(random.choice(['#FFD75E','#FFF1B0','#C9A8FF']),.4,0,0,0,7))
        for k in range(16): a=k*pi/8; sph((.83*cos(a),.83*sin(a),-.0),(.03,.03,.03),gold())
        rb=mat('#7A3BF0',.25,0,.5); tor((0,0,.36),.66,.05,rb,(0,0,0))
        for s in(-1,1): sph((s*.17,-.72,.36),(.18,.06,.12),rb,(0,R(s*18),0))
        sph((0,-.77,.36),.07,rb)
        T=[cyl((0,0,.66),.56,.36,tela(mat('#C98B52',.85,0,0),22,.5),(0,0,0),.04,.62)]; quita(T,part,'tapa')
    return f
def cofre(part):
    def f():
        w=mat('#6B3A22',.5,0,.2); n=w.node_tree; t=n.nodes.new('ShaderNodeTexWave'); t.inputs['Scale'].default_value=1.4; t.inputs['Distortion'].default_value=5; t.inputs['Detail'].default_value=4; r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=V('#4A2412'); r.color_ramp.elements[1].color=V('#8A5230'); c=n.nodes.new('ShaderNodeTexCoord'); mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Rotation'].default_value=(0,R(90),0); n.links.new(c.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],t.inputs[0]); n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
        g=gold(); box((0,0,-.5),(1.12,.74,.5),w,.05); 
        for x in(-.98,0,.98): box((x,0,-.5),(.1,.78,.53),g,.02)
        box((0,0,-.02),(1.05,.68,.02),mat('#FFE08A',.4,0,0,0,3),0)
        l=cyl((0,0,.03),.75,2.26,w,(0,R(90),0),.04); T=[l]
        for x in(-.98,0,.98): T.append(cyl((x,0,.03),.79,.2,g,(0,R(90),0),.02))
        import bmesh
        for o in T:
            bm=bmesh.new(); bm.from_mesh(o.data); M=o.rotation_euler.to_matrix().transposed(); bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=(0,0,0),plane_no=M@Vector((0,0,-1)),clear_outer=True); bm.to_mesh(o.data); bm.free()
        T+= [box((0,-.8,.02),(.2,.05,.2),g,.04),heart(mat('#7A3BF0',.12,0,1),(0,-.88,.03),(0,0,0),.12)]; quita(T,part,'tapa'); par((0,0,R(24)))
    return f
# ---------- detalles ----------
def rosa(c):
    def f():
        m=tela(mat(c,.45,0,.1,.2,0,.8),60,.1); K=26
        for k in range(K):
            q=k/K; a=k*2.39996; r=.06+.78*q**.9; tilt=8+62*q**1.3; s=.22+.42*q; vs=[];fs=[]; n=12
            for j in range(n+1):
                for i in range(n+1):
                    u=i/n*2-1; v=j/n; w=s*(sin(pi*(v*.8+.16))**.6); x=u*w; z=v*s*1.75; y=-.42*(1-u*u)*w-.0; cur=v**4*(.16+.2*q); vs.append((x,y-cur+.35*w*0,z-cur*.35))
            for j in range(n):
                for i in range(n): z0=j*(n+1)+i; fs.append((z0,z0+1,z0+n+2,z0+n+1))
            me=bpy.data.meshes.new('p'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('p',me); bpy.context.scene.collection.objects.link(o); fin(o,m); o.modifiers.new('s','SOLIDIFY').thickness=.014; o.rotation_mode='XYZ'
            from mathutils import Matrix
            o.matrix_world=Matrix.Rotation(R(62),4,'X')@Matrix.Rotation(a,4,'Z')@Matrix.Translation((0,-r*.62,-.25-.35*q))@Matrix.Rotation(R(tilt),4,'X')
        g=mat('#2F7A3C',.5,0,.15,.1)
        for a in(20,140,255):
            leaf=[(sin(pi*t)*.3*(1-.25*t),t*.95) for t in [i/20 for i in range(21)]]; leaf=leaf+[(-x,y) for x,y in leaf[-2:0:-1]]; shp(leaf,.01,.03,g,(.62*cos(R(a)),.35,.62*sin(R(a))),(R(10),R(90-a),0),.8)
    return f
def ala():
    m=mat('#7A3BF0',.35,0,.4,0,0,.5); e=mat('#1F1140',.4)
    def lob(pts,c,y,s): return shp(rpoly(pts,.25*s),.004,.006,c,(0,y,0))
    a=[(0,0),(.25,.9),(1.0,1.15),(1.2,.7),(.75,.1)]; b=[(0,0),(.72,.0),(.95,-.45),(.6,-.95),(.2,-.7)]
    lob(a,e,.02,1); lob(b,e,.02,1); q=lambda p,k,dx,dz:[(x*k+dx,z*k+dz) for x,z in p]
    lob(q(a,.82,.08,.08),m,-.0,.8); lob(q(b,.8,.07,-.06),mat('#A47BFF',.35,0,.4,0,0,.5),-.0,.8)
    for x,z,r in((.9,.78,.1),(.62,.72,.07),(.58,-.5,.11)): cyl((x,-.02,z),r,.012,mat('#FFD0E8',.4),(R(90),0,0),0)
def limonada():
    gl=mat('#FFFFFF',.03,0,1); i=gl.node_tree.nodes['Principled BSDF'].inputs; i['Transmission Weight'].default_value=1; i['IOR'].default_value=1.1; i['Alpha'].default_value=.3
    cyl((0,0,-.25),.56,1.7,gl,(0,0,0),.05,.74); cyl((0,0,-.3),.52,1.5,mat('#F6FBE8',.3,0,.3,.3),(0,0,0),.05,.67); cyl((0,0,.47),.66,.06,mat('#FFFFFF',.7),(0,0,0),.02)
    for x,y,a in((-.2,-.2,20),(.22,-.1,-15),(0,.2,40)): box((x,y,.5),(.16,.16,.16),gl,.04,(R(a),R(a),0))
    cyl((.62,-.12,.66),.36,.07,mat('#7CC43C',.4,0,.4),(R(80),0,R(15)),.02); cyl((.62,-.165,.66),.3,.03,mat('#E4F5A8',.35,0,.4),(R(80),0,R(15)),.01)
    for k in range(8): a=k*pi/4; box((.62+.15*cos(a),-.19,.66+.15*sin(a)),(.012,.01,.13),mat('#7CC43C',.4),.0,(0,pi/2-a,0))
    tube([(-.1,0,-.7),(-.28,0,.6),(-.38,0,1.1),(-.75,0,1.32)],.05,mat('#7A3BF0',.3,0,.5)); par((R(6),0,0))
def helado():
    c=mat('#D9964A',.7,0,.1); o=cyl((0,0,-.62),.04,1.35,c,(0,0,0),.0,.52)
    for k in range(9):
        for s in(-1,1): a=k*2*pi/9; tube([(.53*cos(a),.53*sin(a),.04),(.3*cos(a+s*.7),.3*sin(a+s*.7),-.6),(.05*cos(a+s*1.4),.05*sin(a+s*1.4),-1.26)],.018,mat('#A8652A',.7))
    v=tela(mat('#FFF1D2',.55,0,.15,.3),7,.5); sph((-.24,0,.24),(.42,.42,.4),v); sph((.26,.02,.26),(.42,.42,.4),v); sph((0,-.05,.72),(.42,.42,.4),v); sph((0,-.05,1.14),(.12,.12,.12),mat('#E0214A',.12,0,1)); tube([(0,-.05,1.22),(.05,-.05,1.38),(.16,-.05,1.46)],.014,mat('#4A7A2A'))
    random.seed(1)
    for k in range(26): a=random.uniform(-2.6,-.5); h=random.uniform(.4,1.2); t=math.asin(max(-1,min(1,h))); x=.43*cos(t*.9)*cos(a); y=-.05+.43*cos(t*.9)*sin(a); box((x,y,.72+.41*sin(t*.9)),(.035,.01,.01),mat(random.choice(['#7A3BF0','#F5366F','#FFC41F','#4AA8FF']),.4),.005,(0,random.uniform(-1,1),random.uniform(-1,1)))
E2=dict(noche=lambda p:sobre('#7A45EE','#E0335C',0,p),amanecer=bolsa,danza=joyero,jardin=frasco,gente=lambda p:sobre('#FFF3DF','#7A3BF0',1,p),logro=cofre)
S={**{k:(lambda k=k:pet(k)) for k in('presley','joy','jessi','sanemi','mono')},**{'g-'+k:globo(*v) for k,v in G.items()},**{f'{q}-{k}':v(pt) for q,pt in(('todo','all'),('tapa','tapa'),('base','base')) for k,v in E2.items()},'rosa':rosa('#D8123F'),'rosa2':rosa('#A45CF0'),'ala':ala,'limonada':limonada,'helado':helado}
if __name__=='__main__':
    res=int(sys.argv[1]); FR=int(os.environ.get('FR','1')); os.makedirs(OUT,exist_ok=True)
    for k in sys.argv[2:]:
        s=reset(); t=time.time(); s.cycles.samples=int(os.environ.get('SM','40')); a=S[k](); s.render.resolution_x=s.render.resolution_y=res
        cam(9.2,3.0 if k[5:] in('danza','jardin','logro','amanecer') else 1.2 if k in('presley','joy','jessi','sanemi','mono') else 0 if k[:2]=='g-' or k in('ala','rosa','rosa2') or k[5:] in('noche','gente') else 1.7); s.camera.data.lens=88
        if FR>1:
            for f in range(FR): a(f,FR); s.render.filepath=f'{OUT}{k}_{f:02d}.png'; bpy.ops.render.render(write_still=True)
        else: s.render.filepath=OUT+k+'.png'; bpy.ops.render.render(write_still=True)
        print('OK',k,round(time.time()-t,1),flush=True)
