# what several ships share, then the ships themselves
from sgkit import *
import sgkit
DK,GR,ME,ST='#3b4352|m','#8791a3|m','#5b6578|m','#aab2c2|m';BK='#10151f|k';INK='#26324a'
def S(*rows,e=2.2):
    """sections: (z, w, t, b, y, e)"""
    return [dict(z=r[0],w=r[1],t=r[2],b=r[3],y=r[4] if len(r)>4 else 0,e=r[5] if len(r)>5 else e) for r in rows]
def hull(secs,col,paint=(),pans=(),lines=(),n=28,rows=18,cuts=(),zs=(),bare=False):
    """paint, pans: (u0,u1,z0,z1,colour[,depth]) on both sides; lines: grooves round the hull"""
    zz=[q['z'] for q in secs];lo,hi=min(zz),max(zz);C=list(cuts);Z=list(zs)
    for r in list(paint)+list(pans):C+=[r[0],r[1]];Z+=[z for z in r[2:4] if lo<z<hi]
    for z in lines:Z+=[z,z+.035]
    h=loft(secs,col,n=n,rows=rows,cuts=[c for c in C if 0<c<1],zs=Z)
    for u0,u1,z0,z1,c in paint:h.paint(h.sel(u0,u1,z0,z1,True),c)
    for z in lines:h.groove(h.sel(-1,2,z,z+.035),.01,.013)
    for r in pans:
        d=r[5] if len(r)>5 else -.018
        for a,b in {(r[0],r[1]),(1-r[1],1-r[0])}:
            f=h.sel(a,b,r[2],r[3])
            if f:h.inset(h.inset(f,.02),.011,d,col=r[4])
    return h
top=lambda a,b:(.5+a/2,.5+b/2);bot=lambda a,b:(.5-b/2,.5-a/2)
def wng(rows,col,paint=(),pans=(),n=8,k=7):
    """rows: x,y,le,te,th. paint, pans: (c0,c1,x0,x1,colour), c from the leading edge back, top and bottom"""
    C=[];X=[];lo,hi=rows[0][0],rows[-1][0]
    for r in list(paint)+list(pans):C+=[c for c in r[:2] if 0<c<1];X+=[x for x in r[2:4] if lo<x<hi]
    w=wing([dict(zip(('x','y','le','te','th'),r)) for r in rows],col,cuts=C,xs=X,n=n,rows=k)
    for c0,c1,x0,x1,c in paint:
        for f in(top,bot):w.paint(w.sel(*f(c0,c1),x0,x1),c)
    for r in pans:
        for f in(top,bot):
            q=w.sel(*f(r[0],r[1]),r[2],r[3])
            if q:w.inset(w.inset(q,.018),.009,-.017,col=r[4])
    return w
def eng(M,x,y,z,r,L,col=ME,side=True,petals=12,front=False,n=26,line=True):
    P='engine:%g,%g,%g'%(x,y,z);E=T(x,y,z);p=lambda *a,**k:M.put(*a,side=side,**k)
    p(lathe([(r*.76,-.52*L),(r*.94,-.47*L),(r*1.02,-.33*L),(r*1.02,-.1*L),(r*.975,-.085*L),(r*.975,-.03*L),(r*1.02,-.015*L),(r,.19*L),(r*.9,.25*L)],col,n),P,E,line=line)
    for i in range(2):p(lathe([(r*(.88-i*.02),0),(r*(.99-i*.03),.012*L),(r*(.99-i*.03),.055*L),(r*(.88-i*.02),.07*L)],GR if i else DK,n,caps=False),P,E@T(z=(.26+i*.085)*L),line=False)
    w=2*PI*r*.83/petals*.86
    for i in range(petals):p(box(w,r*.075,.3*L,DK,r*.02,taper=((1,1),(.74,.8))),P,E@T(rz=i*2*PI/petals)@T(y=r*.82,z=.56*L,rx=.2),line=line and i%3==0)
    p(lathe([(r*.8,.42*L),(r*.72,.62*L),(r*.64,.59*L),(r*.6,.38*L)],DK,n,caps=False),P,E,line=False);p(lathe([(r*.62,.4*L),(0,.4*L)],'hot',n,caps=False),P,E,line=False)
    if front:
        p(lathe([(r*.74,-.42*L),(r*.76,-.55*L),(r*.9,-.57*L),(r*.97,-.5*L),(r*.96,-.44*L)],GR,n,caps=False),P,E);p(lathe([(0,-.53*L),(r*.76,-.53*L)],'hot2',n,caps=False),P,E,line=False)
        for i in range(9):p(box(r*.12,r*.62,.02,DK,0),P,E@T(z=-.545*L)@T(rz=i*2*PI/9)@T(y=r*.42,ry=.5),line=False)
        p(lathe([(0,-.62*L),(r*.1,-.59*L),(r*.2,-.5*L),(r*.2,-.53*L)],DK,14),P,E,line=False)
def canopy(M,secs,gl,fr,sill,arches,part='canopy',n=26,rows=14,spine=None,h=.024,m=None):
    """glass with raised frames: sill = height of the lower frame (u), arches = (z0,z1) hoops, spine = (z0,z1) bar on top"""
    zs=[z for a in arches for z in a if abs(z)<9]+([z for z in spine if abs(z)<9] if spine else [])
    c=loft(secs,gl,n=n,rows=rows,cuts=[sill]+([.478] if spine else []),zs=zs);f=c.sel(0,sill,-9,9,True)
    for a,b in arches:f+=c.sel(sill,1-sill,a,b)
    if spine:f+=[q for q in c.sel(.478,.522,*spine) if q not in f]
    f=list(dict.fromkeys(f));c.paint(f,fr);c.inset(f,.011,h);return M.put(c,part,m)
def pod(secs,col,mouth=None,depth=.3,**k):
    """hull whose front is an open intake"""
    p=hull(secs,col,**k);f=p.cap(1);w=mouth or .04;p.inset(f,w,-.01);p.inset(f,.01,-depth,col=BK,rim=BK);return p
def fan(M,part,x,y,z,r,n=7,side=True):
    M.put(lathe([(0,-.1),(r*.12,-.08),(r*.24,0),(r*.25,.05)],GR,10),part,T(x,y,z),side=side,line=False)
    for i in range(n):M.put(box(r*.26,r*.75,.012,GR,0),part,T(x,y,z+.03)@T(rz=i*2*PI/n)@T(y=r*.5,ry=.6),side=side,line=False)
def slots(M,part,m,n,w=.2,step=.1,side=True,col=DK,h=.04,d=.035,axis='z'):
    for i in range(n):M.put(box(w,h,d,col,.007),part,m@(T(z=i*step) if axis=='z' else T(y=i*step)),side=side,line=False)
def rcs(M,part,m,n=2,side=True):
    M.put(box(.1,.12,.12*n,GR,.02),part,m,side=side,line=False)
    for i in range(n):M.put(lathe([(.034,0),(.034,.02),(.02,.02),(.018,-.015),(0,-.015)],BK,9),part,m@T(.055,0,(i-(n-1)/2)*.11,ry=PI/2),side=side,line=False)
def hazard(M,part,m,a,b,n=5,side=True):
    """yellow plate with slanted black strips"""
    M.put(box(a,.05,b,'#e2b53c',.015),part,m,side=side);w=b/n/2;sl=min(a*.5,b/n)
    for i in range(n):
        z=-b/2+b*(i+.5)/n;q=[(-a/2+.01,z-w/2-sl/2),(a/2-.01,z-w/2+sl/2),(a/2-.01,z+w/2+sl/2),(-a/2+.01,z+w/2-sl/2)];q=[(x,max(-b/2+.01,min(b/2-.01,t))) for x,t in q]
        M.put(prism(q,.008,'#2b2f38|k'),part,m@T(y=.024),side=side,line=False)
def sign(M,s,h,part,o,m,d,col=INK,both=True):
    """letters on the surface of a finished piece o; on the left side they are written again, not mirrored"""
    from mathutils.bvhtree import BVHTree
    b=bmesh.new();b.from_mesh(o.data);R=BVHTree.FromBMesh(b);b.transform(Matrix.Diagonal((-1,1,1,1)));Lf=BVHTree.FromBMesh(b);b.free()
    M.put(lay(text(s,h,col,0),m(1),R,d(1),.007),part,line=False)
    if both:M.put(lay(text(s,h,col,0),m(-1),Lf,d(-1),.007),part,line=False)
def gun(M,part,m,L=1.4,r=.09,side=True):
    M.put(lathe([(r*.75,-L),(r*1.05,-L*.985),(r*1.05,-L*.8),(r*.7,-L*.78),(r*.66,-L*.3),(r*1.1,-L*.27),(r*1.1,-L*.18),(r*.9,-L*.16),(r*1.25,-L*.1),(r*1.3,L*.12)],DK,14),part,m,side=side)
    M.put(lathe([(0,-L*.97),(r*.55,-L*.97)],BK,10,caps=False),part,m@T(z=-.03),side=side,line=False)
    for z in(-.93,-.87):M.put(box(r*2.3,r*.5,L*.03,BK,0),part,m@T(z=L*z),side=side,line=False)

def interceptor():
    M=Model('interceptor');W,N,Y='#e9ecf2','#31527f','#e8b13a'
    h=hull(S((-3.1,.04,.04,.04,-.04),(-2.7,.24,.13,.12,-.03),(-1.8,.52,.3,.22),(-.6,.82,.46,.32),(.6,1.0,.48,.36),(1.5,.95,.4,.34),(1.92,.8,.3,.28),e=2.9),W,n=28,rows=18,
        paint=[(0,.19,-9,9,N),(.19,.29,-9,-.4,N),(.19,.33,1.2,9,N),(0,1,-9,-2.62,N),(.45,.55,.35,9,N),(.31,.34,-1.6,-1.4,Y),(.31,.34,-1.3,-1.1,Y)],
        pans=[(.36,.44,-.3,.1,None),(.355,.45,.5,1.15,N),(.355,.45,1.2,1.7,None),(.08,.19,-1.2,-.2,None),(.08,.19,.1,1.2,None),(.21,.29,-.35,.4,None)],lines=[-2.45,.2])
    ho=M.put(h,'hull')
    canopy(M,S((-2.12,.05,.03,.04,.2),(-1.75,.25,.19,.08,.2),(-1.0,.41,.35,.1,.3),(-.4,.37,.32,.1,.38),(.15,.13,.14,.08,.44),e=1.9),'#1a3050|g',N,.285,[(-1.42,-1.33),(-.7,-.61),(-.2,9)],spine=(-.61,-.2))
    slots(M,'hull',T(.3,.47,.45,rz=-.12),5,.22,.09);rcs(M,'hull',T(.42,.0,-2.1,ry=.25))
    w=M.put(wng([(.55,0,-1.2,1.75,.36),(1.5,-.1,.05,1.7,.24),(2.55,-.24,1.0,1.75,.13)],W,paint=[(0,.13,-9,9,N),(.13,.22,.9,2.3,N),(.3,.36,1.6,1.75,Y),(.3,.36,1.85,2.0,Y)],pans=[(.74,1,1.05,2.2,N),(.4,.7,1.05,1.55,None),(.4,.7,1.65,2.2,None)]),'wing',side=True)
    M.put(hull(S((.0,.1,.1,.1),(.14,.18,.17,.17),(.45,.25,.22,.22),(1.3,.26,.23,.23),(1.82,.14,.14,.14),e=3),W,n=20,rows=9,paint=[(0,1,-9,.12,N),(0,1,1.5,9,N)],pans=[(.3,.45,.6,1.2,Y),(.15,.24,.6,1.2,None)],lines=[1.4]),'pod',T(2.64,-.24,0),side=True)
    gun(M,'pod',T(2.64,-.24,.05),1.55,.105);M.put(ball(.045,'nav',8,6),'pod',T(2.9,-.24,1.0),side=True,line=False)
    M.put(pod(S((-.38,.29,.26,.22),(-.3,.32,.29,.24),(.2,.37,.35,.27),(1.3,.36,.35,.3),e=3),W,.035,.35,n=22,rows=9,paint=[(0,.16,-9,9,N),(0,1,-9,-.24,N)],pans=[(.36,.48,.1,.75,None),(.2,.33,.1,.75,N)],lines=[-.2,.9]),'pod',T(.72,.36,0),side=True)
    slots(M,'pod',T(.72,.24,-.34),3,.5,.1,axis='y',h=.022,d=.06);fan(M,'pod',.72,.37,-.12,.28)
    eng(M,.72,.38,1.62,.33,.98,ME)
    f=M.put(wng([(0,0,-.1,1.0,.14),(.6,0,.5,1.2,.09),(1.15,0,.95,1.42,.04)],N,paint=[(.22,.62,.18,.78,W),(0,1,.84,.92,Y)],pans=[(.7,1,.18,.78,None)],k=5),'fin',T(.95,.55,.75,rz=PI/2-.35),side=True)
    M.put(ball(.035,'red',7,5),'fin',T(1.34,1.65,2.05),side=True,line=False)
    for z in(0,.35):M.put(box(.07,.07,.5,DK,.015),'wing',T(1.5+z,-.3,.9+z*.5),side=True,line=False)
    return M
def hauler():
    M=Model('hauler');W,G,O='#e6dfd0','#8d97a8','#e39a34';Y,D='#dba233','#c08722'
    h=hull(S((-2.36,.4,.16,.3,-.16),(-2.25,.58,.3,.45,-.13),(-2.05,.75,.45,.57,-.1),(-1.6,.95,.68,.7,-.05),(-.8,1.05,.85,.75),(.6,1.05,.72,.75),(1.7,.98,.62,.7),(2.1,.85,.5,.6),e=3.4),W,n=32,rows=20,
        paint=[(0,.17,-9,9,G),(.3,.335,-1.0,-.5,O),(.3,.335,-.4,.1,O)],pans=[(.19,.29,-.85,-.05,None),(.19,.29,.75,1.5,G),(.05,.17,-1.4,-.5,None),(.05,.17,-.2,.9,None),(.2,.29,-1.9,-1.3,None)],lines=[-1.05,.4,1.75])
    M.put(h,'hull')
    canopy(M,S((-2.24,.38,.2,.14,.06),(-1.98,.66,.43,.18,.12),(-1.5,.81,.63,.18,.16),(-1.0,.73,.72,.16,.22),(-.85,.6,.66,.14,.22),e=2.8),'#173a63|g',G,.27,[(-1.72,-1.62),(-1.08,9)],spine=(-2.1,-1.08),n=28)
    M.put(box(1.72,.16,.3,GR,.05),'hull',T(0,.88,-.95));
    for x in(.25,.62):M.put(lathe([(.09,.05),(.1,-.06),(.08,-.09),(.07,-.05),(0,-.05)],DK,14,cols=[DK,DK,DK,'lamp']),'hull',T(x,.9,-1.1),side=True,line=False)
    M.put(box(1.0,.2,.12,DK,.03),'hull',T(0,-.42,-2.2),line=False);
    for x in(.32,):M.put(lathe([(.11,.1),(.12,-.04),(.09,-.07),(.08,-.03),(0,-.03)],GR,14,cols=[GR,GR,GR,'lamp']),'hull',T(x,-.22,-2.32),side=True,line=False)
    # crate: stands on (0,.72,.95)
    B=T(0,1.42,.95);c=box(2.06,1.36,2.06,Y,.1);M.put(c,'cargo',B)
    for z in(-.92,-.31,.31,.92):M.put(box(2.2,1.5,.16,D,.05),'cargo',B@T(z=z))
    for s in(1,-1):M.put(box(.12,.12,2.2,D,.03),'cargo',B@T(s*1.05,0,0),line=False);M.put(box(.12,.12,2.2,D,.03),'cargo',B@T(s*.5,.7,0),line=False)
    for x in(1,-1):
        for y in(1,-1):
            for z in(1,-1):M.put(box(.34,.34,.34,DK,.07),'cargo',B@T(x*.95,y*.6,z*.95))
    for x in(.42,-.42):
        M.put(box(.62,1.05,.05,Y,.015),'cargo',B@T(x,0,-1.04),line=False);M.put(tube([(x*.3,-.45,-1.1),(x*.3,.45,-1.1)],.03,GR,6),'cargo',B,line=False);M.put(box(.26,.09,.08,DK,.02),'cargo',B@T(x*.75,.05,-1.09),line=False)
        M.put(box(.62,1.05,.05,Y,.015),'cargo',B@T(x,0,1.04),line=False)
    if 0:M.put(lay(text('SG-04',.34,'#4a3a1c',0),B@T(s*3,.0,0,ry=s*PI/2),sgkit.bvh(*[o for o,p,_,_ in M.items if p=='cargo']),(-s,0,0),.008),'cargo',line=False)
    for z in(-.8,.8):M.put(box(.12,.5,.3,DK,.03),'hull',T(1.02,.62,.95+z),side=True,line=False)
    # stub wings
    w=M.put(wng([(.85,.12,-.35,1.35,.4),(1.7,.05,0,1.35,.32),(2.35,-.02,.35,1.3,.2)],W,paint=[(0,.16,-9,9,G),(.84,1,1.2,1.6,O)],pans=[(.25,.7,1.3,2.1,None)],k=5),'wing',side=True)
    M.put(box(.2,.32,1.15,GR,.06),'wing',T(2.4,-.02,.8),side=True);M.put(box(.06,.1,.6,'hot2',.02),'wing',T(2.5,0,.75),side=True,line=False);M.put(ball(.05,'nav',8,6),'wing',T(2.5,.02,.28),side=True,line=False)
    M.put(pod(S((-1.12,.2,.22,.22),(-1.0,.27,.3,.3),(.3,.3,.34,.34),(.75,.18,.2,.2),e=3),W,.04,.2,n=18,rows=8,paint=[(0,1,-9,-.9,O)],pans=[(.15,.36,-.75,.1,G)],lines=[.25]),'pod',T(1.14,-.22,0),side=True)
    slots(M,'pod',T(1.44,-.4,-.33),4,.03,.12,axis='y',h=.05,d=.6)
    eng(M,1.55,-.22,1.35,.29,.95,GR,petals=9,n=20);eng(M,.5,.02,2.15,.36,.8,GR,petals=10,n=22)
    for z in(-1.0,1.0):
        M.put(tube([(.62,-.62,z),(.7,-1.05,z)],.07,DK,8),'gear',side=True,line=False);M.put(tube([(.62,-.62,z+.3),(.7,-1.0,z+.05)],.035,GR,6),'gear',side=True,line=False);M.put(box(.34,.1,.7,DK,.03),'gear',T(.73,-1.1,z),side=True)
    M.put(tube([(-.55,.9,-.75),(-.55,1.4,-.72)],.018,DK,5),'hull',line=False);M.put(ball(.05,'red',8,6),'hull',T(-.55,1.42,-.72),line=False)
    M.put(lathe([(.03,0),(.05,.03),(.3,.1),(.34,.17),(.32,.18),(.04,.07),(0,.07)],W,18),'hull',T(.5,.95,-.7,rx=-PI/2+.5,s=.8),line=False)
    return M
def breaker():
    M=Model('breaker');G,D='#7b838f|n','#565d69|n';Y='#e2b53c'
    h=hull(S((-1.1,.86,.86,.86),(-.7,1.0,1.0,.98),(.5,1.0,.95,.92),(1.5,.92,.8,.8),(2.1,.62,.52,.55),e=2.7),G,n=32,rows=16,paint=[(0,.14,-9,9,D)],
        pans=[(.19,.31,-.55,.25,D),(.19,.31,.55,1.3,None),(.34,.46,.75,1.3,D),(.03,.14,-.5,.3,None),(.03,.14,.6,1.4,None)],lines=[-.85,.38,1.42])
    c=h.cap(2);h.inset(c,.12,0);h.inset(c,.03,-.12,col=DK,rim=D);M.put(h,'hull')
    for i in range(3):M.put(box(.8-.1*abs(i-1),.05,.05,GR,.01),'hull',T(0,-.2+i*.2,2.02),line=False)
    for v,r in((-.78,.99),(.44,1.0),(1.48,.93)):
        for i in range(18):
            a=(i+.5)*2*PI/18;s=lambda q:math.copysign(abs(q)**(2/2.7),q);M.put(ball(.035,ST,5,4),'hull',T(s(math.cos(a))*r,s(math.sin(a))*r*(1 if math.sin(a)>0 else .98),v),line=False)
    M.put(lathe([(.7,-.36),(.98,-.36),(1.1,-.3),(1.13,-.2),(1.13,.02),(1.08,.05),(1.08,.1),(1.0,.16)],DK,40),'collar',T(0,0,-1.0))
    for i in range(14):M.put(lathe([(.055,-.05),(.055,.02)],ST,6),'collar',T(rz=i*PI/7)@T(1.02,0,-1.36),line=False)
    for i in range(8):M.put(box(.16,.08,.3,Y,.02),'collar',T(rz=(i+.5)*PI/4)@T(0,1.14,-1.1),line=False)
    M.put(hull(S((-.78,.28,.1,.1,.86),(-.35,.45,.37,.2,.86),(.3,.47,.43,.2,.86),(1.15,.32,.22,.2,.8),e=3),G,n=18,rows=9,pans=[(.36,.48,.45,.95,D)],zs=[.4]),'cabin')
    canopy(M,S((-.82,.2,.1,.05,.92),(-.44,.41,.41,.06,.92),(.1,.42,.45,.06,.92),(.24,.38,.42,.06,.92),e=2.6),'#2467a0|g',G,.28,[(-.5,-.42),(-.06,.02),(.16,9)],part='cabin',n=22,rows=9)
    eng(M,1.5,.72,1.05,.62,1.7,G,front=True,petals=14)
    M.put(box(.78,.34,.95,DK,.08),'arm',T(.98,.52,1.0,rz=.35),side=True);hazard(M,'arm',T(1.5,1.37,1.0),.5,.62,4)
    M.put(tube([(.6,.85,.3),(.95,1.02,.4),(1.15,1.0,.7)],.06,GR,7),'arm',side=True,line=False);M.put(tube([(.6,.8,1.5),(.95,.9,1.55),(1.1,.85,1.45)],.05,GR,7),'arm',side=True,line=False)
    M.put(wng([(.8,-.3,-.1,1.5,.3),(1.7,-.42,.5,1.6,.2),(2.35,-.5,1.0,1.65,.1)],G,paint=[(0,.16,-9,9,D),(.36,.48,1.0,2.2,Y),(.6,.72,1.0,2.2,Y)],k=6),'wing',side=True)
    hazard(M,'hull',T(1.03,.05,-.32,rz=-PI/2),.7,.95,4)
    M.put(wng([(.45,-.8,-1.6,.6,.24),(.95,-.98,-1.15,.45,.12)],G,paint=[(0,.12,-9,9,ST)],k=3),'guard',side=True)
    slots(M,'hull',T(1.03,-.42,.75),4,.05,.12,axis='y',h=.06,d=.6);M.put(lathe([(.1,.1),(.11,-.06),(.09,-.1),(.08,-.05),(0,-.05)],GR,14,cols=[GR,GR,GR,'lamp']),'cabin',T(.56,1.0,-.5),side=True,line=False)
    M.put(ball(.05,'nav',8,6),'wing',T(2.38,-.5,1.3),side=True,line=False)
    return M
def voyager():
    M=Model('voyager');W,B,G,N='#eef1f6','#3f72b8','#8d97a8','#22304a|k'
    def rows(h,u0,u1,z0,z1,step,skip=7,part=None):
        h.paint(h.sel(u0,u1,z0-.06,z1+.06,True),N);n=int((z1-z0)/step/2)
        for i in range(n):
            if i%skip!=skip-1:
                f=h.sel(u0,u1,z0+2*i*step,z0+(2*i+1)*step,True)
                if f:h.paint(f,'lamp')
    st=.055;zs=[-1.9+i*st for i in range(62)]
    h=loft(S((-3.3,.04,.05,.06,.02),(-3.0,.22,.14,.2),(-2.4,.47,.25,.36,-.03),(-1.4,.68,.32,.5,-.05),(0,.78,.34,.56,-.05),(1.2,.78,.34,.54,-.05),(1.9,.66,.3,.42,-.03),e=2.8),W,n=20,rows=18,cuts=[.12,.225,.255,.285,.3,.32,.335],zs=zs+[-2.75],gap=.45)
    h.paint(h.sel(.225,.255,-9,9,True),B);h.paint(h.sel(0,.12,-9,9,True),'#cfd6e1');h.paint(h.sel(0,1,-9,-2.75),B);rows(h,.285,.3,-1.9,1.45,st);rows(h,.32,.335,-1.9,1.45,st,5);M.put(h,'hull',sharp=35)
    def deck(y,z0,z1,w,h0,win=True):
        zz=[z0+.38+i*st for i in range(int((z1-z0-.6)/st))] if win else []
        d=loft([dict(z=a,w=w*q,t=h0*t,b=.12,y=y,e=4.2) for a,q,t in((z0,.55,.7),(z0+.3,.9,1),((z0+z1)/2,1,1),(z1-.18,.95,1),(z1,.8,.8))],W,n=12,rows=6,cuts=[.275,.325,.44],zs=zz)
        if win:rows(d,.275,.325,zz[0],zz[-1],st,6);d.paint(d.sel(.275,.4,-9,z0+.36,True),N)
        d.paint(d.sel(.44,.56,z0+.5,z1-.2),G);M.put(d,'deck',sharp=40)
    deck(.3,-2.05,1.7,.62,.27);deck(.55,-1.75,1.4,.52,.22);deck(.76,-1.45,-.25,.4,.2);deck(.76,.35,1.25,.36,.17,False)
    b=box(1.74,.14,.44,W,.04);M.put(b,'deck',T(0,.86,-1.2));M.put(box(1.62,.075,.46,'#1a3658|g',.02),'deck',T(0,.875,-1.215),line=False)
    for i in range(9):M.put(box(.02,.085,.47,W,0),'deck',T(-.72+i*.18,.875,-1.215),line=False)
    M.put(box(.5,.14,.4,W,.04),'deck',T(0,1.05,-1.0));M.put(tube([(0,1.1,-1.0),(0,1.5,-.95)],.018,DK,5),'deck',line=False);M.put(box(.36,.02,.03,DK,0),'deck',T(0,1.38,-.96),line=False);M.put(ball(.035,'red',7,5),'deck',T(0,1.52,-.95),line=False)
    M.put(lathe([(.03,0),(.05,.03),(.24,.09),(.27,.15),(.25,.16),(.04,.06),(0,.06)],W,16),'deck',T(0,1.0,.75,rx=-PI/2+.6),line=False)
    for i in range(3):M.put(box(.17,.035,.24,W,.012),'deck',T(.15,.785,-.12+i*.2),side=True,line=False);M.put(box(.13,.02,.19,'hot2',.005),'deck',T(.15,.8,-.12+i*.2),side=True,line=False)
    eng(M,.48,.12,2.05,.5,1.25,'#e9ecf2',petals=14,n=30)
    p=hull(S((-1.38,.04,.05,.05),(-1.05,.2,.2,.2),(.9,.22,.22,.22),(1.38,.12,.12,.12)),'#dfe4ec',n=16,rows=9,paint=[(0,1,-9,-1.12,B),(0,1,1.12,9,B)],pans=[(.27,.42,-.7,-.1,None),(.27,.42,.1,.65,None)],lines=[-.85,0,.8]);M.put(p,'boat',T(.8,-.36,.15),side=True)
    for z in(-.6,.75):M.put(box(.1,.28,.2,GR,.03),'boat',T(.7,-.2,z+.15,rz=.5),side=True,line=False)
    w=M.put(wng([(.7,0,.1,1.75,.26),(1.5,-.08,.85,1.75,.15),(2.25,-.16,1.35,1.8,.06)],W,paint=[(0,.28,-9,9,B)],pans=[(.72,1,1.0,1.9,B),(.36,.66,.95,1.5,None)],k=5),'wing',side=True)
    M.put(box(.34,.26,.8,GR,.06),'wing',T(.95,.08,.75),side=True);slots(M,'wing',T(.95,.02,.345),3,.28,.07,axis='y',h=.022,d=.04);M.put(ball(.06,'nav',8,6),'wing',T(2.27,-.15,1.55),side=True,line=False)
    M.put(wng([(0,0,0,.7,.1),(.75,0,.55,.95,.05)],W,paint=[(0,1,.5,9,B)],k=3,n=6),'fin',T(.48,.6,1.45,rz=PI/2-.12),side=True)
    return M
SHIPS={'interceptor':interceptor,'hauler':hauler,'breaker':breaker,'voyager':voyager}
