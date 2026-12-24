src=open('/tmp/arte/s.py').read(); exec(src[:src.index("E2=dict(")]); OUT='/tmp/arte/v/'
def mesh(f,nu,nv,m,uvm=None,th=.02):
    vs=[];fs=[]
    for j in range(nv+1):
        for i in range(nu+1): vs.append(f(i/nu,j/nv))
    for j in range(nv):
        for i in range(nu): z=j*(nu+1)+i; fs.append((z,z+1,z+nu+2,z+nu+1))
    me=bpy.data.meshes.new('m'); me.from_pydata(vs,[],fs); o=bpy.data.objects.new('m',me); bpy.context.scene.collection.objects.link(o); ms=m if isinstance(m,list) else [m]; fin(o,ms[0])
    for x in ms[1:]: me.materials.append(x)
    if uvm:
        for k,p in enumerate(me.polygons): p.material_index=uvm((k%nu+.5)/nu,(k//nu+.5)/nv)
    if th: o.modifiers.new('s','SOLIDIFY').thickness=th
    return o
def linterna():
    m=mat('#FF9A3C',.6,0,0); n=m.node_tree; b=n.nodes['Principled BSDF']; t=n.nodes.new('ShaderNodeTexCoord'); s=n.nodes.new('ShaderNodeSeparateXYZ'); r=n.nodes.new('ShaderNodeValToRGB'); e=r.color_ramp.elements; e[0].color=V('#FFF3B8'); e[1].color=V('#E8642A'); e[1].position=.95; x=r.color_ramp.elements.new(.4); x.color=V('#FFC04A'); n.links.new(t.outputs['Generated'],s.inputs[0]); n.links.new(s.outputs[2],r.inputs[0]); n.links.new(r.outputs[0],b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value=.95; tela(m,30,.5)
    prof=lambda v:(.62+.3*v)*(1 if v<.82 else math.sqrt(max(0,1-((v-.82)/.18)**2))*.94+.06)
    def f(u,v): a=u*2*pi; q=prof(v); k=(abs(cos(a))**5+abs(sin(a))**5)**(-1/5); return (q*k*cos(a+.5)*.9,q*k*sin(a+.5)*.9,-1.05+2.15*v)
    mesh(f,96,40,m); tor((0,0,-1.05),.66,.035,mat('#8A4A1E',.6),(0,0,0))
    for k in range(14): a=k*2*pi/14; sph((.33*cos(a),-.86,-.05+.33*sin(a)),(.12,.03,.055),mat('#FFF2B0',.5,0,0,0,1.6),(0,-a,0))
    sph((0,-.88,-.05),(.2,.05,.2),mat('#A8481C',.6))
def cloth(cols,stars_=0,W=1.25,H=.85,amp=.2,fr=None):
    def f(u,v): x=(u*2-1)*W; return (x,amp*sin(u*7+v*1.1)*(.35+u*.8),(1-2*v)*H+.09*sin(u*6))
    ms=[tela(mat(c,.45,0,.15,0,0,.6),200,.12) for c in cols]; mesh(f,90,45,ms,(lambda u,v:min(len(cols)-1,int(v*len(cols)))) if not fr else fr)
    for k in range(stars_):
        a=R(160-140*k/(stars_-1)); u=.5+.27*cos(a); v=.6-.15*sin(a); p=f(u,v); shp(star(1,.5),.06,.04,mat('#FFFFFF',.4,0,0,0,.6),(p[0],p[1]-.035,p[2]),(0,0,0),.062)
    tube([(-W-.03,0,H+.25),(-W-.03,0,0),(-W-.03,0,-1.35)],.04,gold()); sph((-W-.03,0,H+.28),.08,gold())
def bandera(): cloth(['#FFD21F','#1F43C4','#DB1F35'],8)
def estandarte(): cloth(['#7A3BF0','#9A66FF','#F5B52E'],0,1.2,.8,.3,lambda u,v:2 if v<.07 or v>.93 or u>.95 else (0 if v<.55 else 1)); o=shp(rpoly([(-.07,.5),(.07,.5),(.07,.2),(.3,.2),(.3,.06),(.07,.06),(.07,-.5),(-.07,-.5),(-.07,.06),(-.3,.06),(-.3,.2),(-.07,.2)],.02),.02,.02,gold(),(0,-.34,0),(0,0,R(8)))
def pandero():
    w=mat('#C98B52',.4,0,.5); tor((0,0,.3),.82,.1,w,(R(90),0,0),(1,1,1.6)); cyl((0,-.03,.3),.8,.03,mat('#FFF6EA',.6),(R(90),0,0),.01); heart(mat('#7A3BF0',.2,0,.8),(0,-.1,.32),(0,0,0),.34,.2)
    for k in range(8): a=k*pi/4+.2; [cyl((.82*cos(a),-.02+d,.3+.82*sin(a)),.13,.02,gold(),(R(90),0,0),.005) for d in(-.2,-.14)]
    for i,(x,c) in enumerate(((-.5,'#7A3BF0'),(-.25,'#F5B52E'),(0,'#FF6FA5'),(.25,'#FFFFFF'),(.5,'#4AA8FF'))):
        mesh(lambda u,v,x=x,i=i:(x+(u-.5)*.13+.2*sin(v*5+i)*v+x*.5*v,.12*cos(v*6+i),-.38-1.05*v+.12*abs(x)*2),4,40,tela(mat(c,.35,0,.3,0,0,.6),200,.08),None,.008)
    par((0,0,R(12)))
def paloma():
    w=mat('#FFFFFF',.6,0,0,.1,.08,.4); sph((0,0,-.05),(.52,.3,.3),w,(0,R(-18),0)); sph((.5,-.02,.24),(.21,.19,.2),w); sph((.28,0,.1),(.3,.22,.24),w,(0,R(-35),0)); cyl((.74,-.02,.24),.055,.18,mat('#F2A33C',.4),(0,R(95),0),.0,.0); sph((.58,-.19,.29),.028,mat('#1E1218',.1,0,1))
    feather=lambda p0,ang,L,wd,y,b=0:mesh(lambda u,v:(p0[0]+(v*L)*cos(R(ang))-(u-.5)*wd*(sin(pi*min(1,v*.86+.12))**.6)*sin(R(ang)),y+b*v*v,p0[1]+(v*L)*sin(R(ang))+(u-.5)*wd*(sin(pi*min(1,v*.86+.12))**.6)*cos(R(ang))),8,16,w,None,.018)
    for lay,(L,n) in enumerate(((1.25,9),(.8,8))):
        for k in range(n): feather((.12-.04*k,.12),62+k*(12.5),L*(1-.045*k),.26,-.16-.03*lay-.004*k,-.35)
    for lay,(L,n) in enumerate(((1.15,8),(.7,7))):
        for k in range(n): feather((.2-.03*k,.12),40+k*10,L*(1-.03*k),.24,.16+.004*k,.4)
    for k in range(6): feather((-.4,-.18),180+k*8-4,.68,.17,-.02+.008*k)
    g=mat('#4E9A4A',.5,0,.2); tube([(.8,-.03,.2),(.92,-.05,.08),(1.05,-.05,-.12)],.013,g)
    for k in range(5): sph((.84+.05*k,-.06,.16-.07*k),(.075,.02,.03),g,(0,R(40 if k%2 else -50),0))
def cruz():
    w=mat('#7A4A2A',.6,0,.15); n=w.node_tree; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=6; mp=n.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(6,6,.6); c=n.nodes.new('ShaderNodeTexCoord'); r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color=V('#4A2814'); r.color_ramp.elements[1].color=V('#A5703F'); n.links.new(c.outputs['Object'],mp.inputs[0]); n.links.new(mp.outputs[0],t.inputs[0]); n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
    box((0,0,0),(.13,.11,1.4),w,.03); box((0,-.02,.5),(.78,.11,.13),w,.03)
    c=tela(mat('#FFFFFF',.7,0,0,0,.05,.6),120,.15); mesh(lambda u,v:((u*2-1)*.86,-.2-.05*sin(u*20),.72-.62*(1-(u*2-1)**2)**.8*(.55+.45*v)-.16*v+.03*sin(u*24)),80,14,c)
    for s in(-1,1): mesh(lambda u,v,s=s:(s*(.72+.22*u)+.03*sin(v*7),-.2-.05*sin(u*12),.7-1.0*v),12,30,c)
    par((0,0,R(14)))
def guacamaya():
    y=mat('#FFC21F',.5,0,.2,0,0,.5); b=mat('#1E6FE0',.45,0,.2,0,0,.5); k=mat('#201822',.2,0,.7); w=mat('#FFFDF5',.5); g=mat('#3FB05A',.5)
    sph((0,0,-.1),(.4,.36,.62),y,(0,R(8),0)); sph((.03,.08,-.05),(.42,.34,.62),b,(0,R(8),0)); sph((.04,-.02,.72),(.34,.32,.33),b); sph((.02,-.02,.95),(.24,.22,.13),g); sph((-.12,-.2,.66),(.2,.16,.19),w); sph((-.13,-.35,.74),.05,k); sph((-.145,-.39,.755),.016,mat('#FFFFFF',.3,0,0,0,2))
    tube([(-.22,-.14,.76),(-.42,-.2,.74),(-.5,-.2,.56),(-.42,-.18,.44)],.13,k,radii=[1.1,1,.6,.12]); sph((-.28,-.16,.54),(.1,.09,.07),k)
    for s in(-1,1):
        for i in range(6): sph((s*(.36+.02*i),-.05+.05*i,-.08-.13*i),(.12,.2,.34),b if i%2 else mat('#2F8BF0',.45),(0,R(s*-10),0))
    for i in range(5): sph((.12+.05*i,.12+.02*i,-1.0-.05*i),(.055,.04,.55),(b,y,mat('#2F8BF0',.45),b,y)[i],(0,R(-10-3*i),0))
    tube([(-1.1,0,-.72),(0,-.05,-.68),(1.1,.05,-.76)],.075,mat('#7A4A2A',.7)); [sph((-.12+.24*i,-.12,-.66),(.09,.1,.06),k) for i in(0,1)]
def arepa():
    d=mat('#F4DDA0',.75,0,.05,.1); n=d.node_tree; t=n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value=5; r=n.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.5; r.color_ramp.elements[0].color=V('#F7E3AE'); r.color_ramp.elements[1].position=.72; r.color_ramp.elements[1].color=V('#8A4A18'); n.links.new(t.outputs[0],r.inputs[0]); n.links.new(r.outputs[0],n.nodes['Principled BSDF'].inputs['Base Color'])
    cyl((0,0,-.4),1.05,.42,d,(0,0,0),.19); o=cyl((0,.12,.28),1.05,.42,d,(R(-13),0,0),.19); random.seed(5)
    for i in range(46): a=random.uniform(pi*1.0,pi*2); q=random.uniform(.75,1.04); sph((q*cos(a),q*sin(a),random.uniform(-.17,.08)),(random.uniform(.07,.15),.07,.05),mat(random.choice(['#FFF4C2','#FFD75E','#FFE99A']),.45,0,.3,.2),(0,0,random.random()*6))
    for i in range(7): a=pi*1.12+i*.13*pi; sph((.9*cos(a),.9*sin(a),-.08),(.17,.12,.05),mat('#7DB64A',.4,0,.3,.2),(R(20),0,a))
def tequenos():
    m=mat('#E2A04A',.45,0,.4,.1); 
    for i,(x,y,z,r) in enumerate(((-.62,0,-.55,8),(-.1,-.1,-.55,-4),(.45,0,-.55,6),(-.36,-.05,-.1,-6),(.2,-.08,-.1,10),(-.08,-.1,.34,-14))):
        e=bpy.data.objects.new('e',None); bpy.context.scene.collection.objects.link(e); L=1.05
        c=cyl((0,0,0),.19,L,m,(0,0,0),.08); c.parent=e; t=tube([(.2*cos(q),.2*sin(q),-L/2+.06+(L-.12)*j/60) for j,q in enumerate([j*.52 for j in range(61)])],.07,mat('#F0B45E',.4,0,.5,.1)); t.parent=e; h=sph((0,0,L/2),(.13,.13,.05),mat('#FFF3CF',.4,0,.4,.3)); h.parent=e; e.location=(x,y,z); e.rotation_euler=(R(68),0,R(r))
    cyl((0,.1,-.86),1.25,.1,mat('#7A3BF0',.2,0,.8),(0,0,0),.05)
def araguaney():
    b=mat('#6B4630',.9,0,0); tube([(0,0,-1.3),(.05,0,-.7),(-.05,0,-.1),(.05,0,.5)],.13,b,radii=[1.5,1,.8,.4]); random.seed(8)
    for a in(25,60,110,150): tube([(0,0,-.35),(.45*cos(R(a)),-.1,.0+.2*sin(R(a))),(.9*cos(R(a)),0,.2+.6*sin(R(a)))],.06,b,radii=[1,.7,.3])
    ms=[mat(c,.6,0,0,.25,.12,.5) for c in('#FFC414','#FFD94A','#F7A90E')]; me=sph((0,0,-50),1,ms[0]).data
    for i in range(620):
        a=random.random()*6.28; u=random.uniform(-1,1); q=random.random()**.33; s=math.sqrt(1-u*u); o=bpy.data.objects.new('f',me if i%3 else me); bpy.context.scene.collection.objects.link(o); p=random.choice(((0,0,.62,.95,.5),(-.55,0,.35,.6,.38),(.58,0,.38,.6,.38))); o.location=(p[0]+p[3]*q*s*cos(a),.5*q*s*sin(a),p[2]+p[4]*q*u); r=random.uniform(.05,.1); o.scale=(r,r,r*.8)
        o.material_slots[0].link='OBJECT'; o.material_slots[0].material=ms[i%3]
def cuna():
    m=mat('#FFE08A',.35,0,.3,.2,.25); H=[(1.05*cos(R(a)),1.05*sin(R(a))) for a in range(118,403,5)]+[(.36*cos(R(40))+.0+.86*cos(R(a)),.33+.86*sin(R(a))) for a in range(388,150,-6)]
    H=[(1.1*cos(R(a)),1.1*sin(R(a))) for a in range(140,401,5)]; q=[(.36+.02,.36)]; inn=[(1.1*cos(R(t)),1.1*sin(R(t))-.0+.62*(1-((t-270)/130)**2)) for t in range(395,142,-5)]; shp(H+inn[2:-2],.2,.05,m)
    b=tela(mat('#C9A8FF',.8,0,0,.1,0,1),120,.4); sph((.06,-.05,-.36),(.6,.36,.24),b,(0,R(-6),0)); s=mat('#FFD9C2',.55,0,.1,.3); sph((-.42,-.14,-.12),(.25,.24,.24),s); c=mat('#F7ECFF',.8,0,0,0,0,1); sph((-.46,-.06,-.04),(.265,.25,.25),c); k=mat('#4A2A2A',.4)
    for x in(-.5,-.34): tube([(x-.045,-.37,-.12),(x,-.385,-.145),(x+.045,-.37,-.12)],.009,k)
    tube([(-.45,-.375,-.2),(-.42,-.385,-.215),(-.39,-.375,-.2)],.008,k); [sph((x,-.33,-.19),(.045,.02,.03),mat('#FF9DB0',.6)) for x in(-.56,-.28)]
    for x,z,l in((-.55,.95,.28),(-.05,.72,.5),(.5,1.0,.24)): tube([(x,0,1.35),(x,0,1.2),(x,0,z)],.008,gold()); shp(star(1,.5),.03,.03,mat('#FFC93C',.25,.0,.7,0,.5),(x,0,z-.1),(0,0,0),.17)
def flor_(z,s,open_=1):
    y=mat('#FFC41F',.5,0,.1,.15); d=mat('#F09A10',.5,0,.1); 
    if open_:
        for k in range(36):
            a=k*2*pi/18+(k>=18)*.17; q=s*(.74 if k<18 else .7); sph((q*cos(a),-.1+(k>=18)*.05,z+q*sin(a)),(.36*s,.03,.13*s),y if k<18 else d,(R(12),-a,0))
        c=sph((0,-.14,z),(.42*s,.12,.42*s),mat('#5A2D12',.8)); 
        for i in range(150): r=.4*s*math.sqrt(i/150); a=i*2.39996; sph((r*cos(a),-.25+.08*(r/(.42*s))**2,z+r*sin(a)),.022*s,mat('#7A4218' if i%2 else '#3A1A0A',.7))
    else:
        g=mat('#5BB05A',.5,0,.2,.1); sph((0,0,z),(.3*s,.3*s,.36*s),g)
        for k in range(9): a=k*2*pi/9; sph((.2*s*cos(a),.2*s*sin(a),z+.24*s),(.09*s,.05*s,.3*s),y if k%2 else g,(0,R(14*cos(a)),0))
def tallo(top,n):
    g=mat('#4FA552',.5,0,.2,.1); tube([(0,.05,-1.35),(.07,.05,-.6),(-.04,.05,(top-1)/2),(0,.05,top)],.055,g)
    for i in range(n):
        s=1 if i%2 else -1; z=-.95+i*.34; mesh(lambda u,v,s=s,z=z:(s*(.03+v*.62),-.02-.1*sin(v*3),z+.28*v-.1*v*v+(u-.5)*.36*sin(pi*min(1,v*.9+.08))),8,14,g)
    m=mat('#5A3A26',.95,0,0); sph((0,0,-1.4),(.5,.3,.14),m)
def capullo(): tallo(.25,3); flor_(.4,1,0)
def florecida(): tallo(.3,4); flor_(.62,.85)
S={k:globals()[k] for k in('linterna','bandera','estandarte','pandero','paloma','cruz','guacamaya','arepa','tequenos','araguaney','cuna','capullo','florecida')}
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    for k in sys.argv[2:] or S:
        s=reset(); t=time.time(); s.cycles.samples=int(os.environ.get('SM','24')); S[k](); s.render.resolution_x=s.render.resolution_y=int(sys.argv[1]); cam(9.2,3.4 if k in('arepa','tequenos') else 1.0); s.camera.data.lens=78 if k in('araguaney','cruz','cuna','capullo','florecida','bandera','estandarte','paloma') else 88; s.render.filepath=OUT+k+'.png'; bpy.ops.render.render(write_still=True); print('OK',k,round(time.time()-t,1),flush=True)
