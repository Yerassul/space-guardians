from sgfleet import *
import sgkit,random
def sentinel():
    M=Model('sentinel');N,W,R,G='#38507f','#e9ecf2','#cf3b3b','#cfd6e1'
    h=hull(S((-3.3,.03,.03,.03,-.1),(-2.7,.2,.13,.12,-.08),(-1.8,.46,.3,.24,-.04),(-.8,.66,.5,.32),(.3,.72,.54,.36),(1.3,.62,.46,.34),(1.78,.46,.34,.28),e=2.3),N,n=28,rows=18,
        paint=[(.2,.31,-1.9,.75,W),(.2,.235,-.6,.75,R),(.44,.56,.7,9,W)],pans=[(.35,.45,.75,1.4,None),(.08,.18,-1.4,-.3,None),(.08,.18,0,1.0,None),(.245,.3,-1.0,-.2,N),(.34,.43,-2.5,-2.15,None)],lines=[-2.55,-1.95,.5,1.5])
    c=h.cap(2);h.inset(c,.06,0);h.inset(c,.02,-.08,col=DK,rim=DK);o=M.put(h,'hull')
    canopy(M,S((-2.08,.05,.03,.03,.14),(-1.7,.25,.21,.06,.17),(-1.0,.39,.41,.1,.24),(-.35,.35,.37,.1,.32),(.12,.14,.18,.06,.4),e=2),'#1c5a78|g',N,.285,[(-1.5,-1.41),(-.79,-.7),(-.3,9)],spine=(-.7,-.3))
    M.put(box(1.0,.05,.3,DK,.015),'bar',T(0,.6,.42));M.put(box(.2,.15,.26,G,.03),'bar',T(0,.7,.42))
    for s,k in((1,'red'),(-1,'blue')):
        M.put(box(.34,.13,.22,k,.03),'bar',T(s*.28,.7,.42),line=False);M.put(box(.05,.16,.26,G,.015),'bar',T(s*.48,.7,.42),line=False)
        M.put(ball(.075,k,10,7),'wing',T(s*2.34,-.24,.27),line=False)
    w=M.put(wng([(.5,0,-.75,1.5,.3),(1.45,-.12,.1,1.5,.17),(2.3,-.24,.62,1.45,.08)],N,paint=[(0,.13,-9,9,W),(.84,1,1.0,2.4,R)],pans=[(.3,.76,.95,1.5,None),(.3,.76,1.6,2.1,None)]),'wing',side=True)
    M.put(hull(S((.32,.05,.04,.04),(.45,.08,.08,.08),(1.45,.08,.08,.08),(1.6,.05,.05,.05),e=3),N,n=12,rows=4,paint=[(0,1,1.35,9,R)]),'wing',T(2.34,-.24,0),side=True)
    M.put(box(.26,.24,.85,DK,.05),'gun',T(1.35,-.38,.45),side=True);gun(M,'gun',T(1.35,-.42,.1),1.35,.1);M.put(tube([(1.25,-.3,.1),(1.12,-.36,-.2),(1.28,-.42,-.35)],.025,GR,6),'gun',side=True,line=False)
    M.put(pod(S((-.38,.26,.25,.23),(-.3,.29,.28,.25),(.2,.34,.34,.28),(1.35,.36,.36,.32),e=2.8),N,.035,.32,n=22,rows=9,paint=[(0,1,-9,-.2,W),(.3,.4,.2,.9,W)],pans=[(.4,.6,.35,.95,None),(.14,.28,.1,.9,None)],lines=[-.12,1.05]),'pod',T(.7,.18,0),side=True)
    slots(M,'pod',T(.7,.06,-.33),3,.44,.1,axis='y',h=.022,d=.05);fan(M,'pod',.7,.19,-.12,.27)
    eng(M,.62,.14,1.78,.38,1.08,ME)
    M.put(wng([(0,0,-.1,.95,.13),(.55,0,.45,1.1,.08),(1.0,0,.85,1.27,.04)],N,paint=[(.3,.86,.35,.9,R),(0,1,-9,.08,W)],k=4),'fin',T(.85,.42,.72,rz=PI/2-.32),side=True)
    slots(M,'hull',T(.24,.5,.85,rz=-.2),5,.2,.08);rcs(M,'hull',T(.4,-.02,-1.95,ry=.22))
    for z in(0,.16,.32):M.put(tube([(.0,.5+0*z,1.0+z),(.0,.62-.1*z,1.05+z)],.012,DK,5),'hull',line=False)
    M.put(lathe([(.07,.04),(.08,-.05),(.06,-.08),(.055,-.04),(0,-.04)],GR,12,cols=[GR,GR,GR,'lamp']),'hull',T(.2,-.2,-2.35),side=True,line=False)
    return M
def helios():
    M=Model('helios');W,N,G,GO='#eef1f6','#31527f','#c9952f|m','#e8b83f'
    M.put(hull(S((-3.15,.03,.03,.03),(-2.85,.2,.17,.14),(-2.35,.34,.29,.23),(-1.8,.27,.23,.21),(-1.5,.14,.13,.13)),W,n=24,rows=12,paint=[(0,.14,-9,9,N),(0,1,-1.75,-1.66,GO),(0,1,-9,-2.98,N)],pans=[(.17,.3,-2.55,-2.0,None),(.17,.3,-1.98,-1.8,N)]),'cab')
    canopy(M,S((-3.02,.05,.03,.04,.04),(-2.75,.18,.16,.06,.06),(-2.4,.26,.24,.06,.1),(-2.08,.15,.14,.05,.17)),'#1c4a78|g',W,.285,[(-2.62,-2.55),(-2.2,9)],n=22,rows=8)
    for a,b in((1,1),(-1,1),(1,-1),(-1,-1)):M.put(tube([(a*.12,b*.12,-1.62),(a*.12,b*.12,-.12)],.024,ST,6),'neck',line=False)
    for i in range(6):
        z=-1.55+i*.24;q=1 if i%2 else -1
        for a in(1,-1):M.put(tube([(-.12*q,a*.12,z),(.12*q,a*.12,z+.24)],.013,G,5),'neck',line=False);M.put(tube([(a*.12,-.12*q,z),(a*.12,.12*q,z+.24)],.013,G,5),'neck',line=False)
        M.put(box(.27,.27,.02,ST,0),'neck',T(0,0,z)@T(s=1),line=False) if i in(2,) else None
    M.put(tube([(0,0,-1.6),(0,0,-.1)],.05,DK,8),'neck',line=False)
    for i in range(3):M.put(ball(.085,GO,10,7),'neck',T(0,.0,-1.3+i*.45),line=False)
    M.put(hull(S((-.3,.14,.14,.14),(.1,.32,.3,.28),(.9,.4,.38,.34),(1.7,.32,.3,.28),(2.1,.2,.2,.18)),W,n=28,rows=14,paint=[(0,1,-.12,-.02,GO),(.18,.32,.2,1.5,N),(0,1,1.86,1.93,GO)],pans=[(.36,.46,.35,.9,None),(.36,.46,1.0,1.55,None),(.04,.14,.3,1.4,None),(.21,.29,.45,.8,GO),(.21,.29,.95,1.3,GO)],lines=[.15,1.68]),'hull')
    eng(M,0,.02,2.15,.24,.7,ST,petals=10,n=20);eng(M,.5,0,1.75,.17,.8,ST,petals=8,n=16)
    M.put(wng([(.2,0,.9,2.0,.12),(.85,0,1.75,2.3,.04)],W,paint=[(0,.18,-9,9,GO)],k=3),'fin',side=True)
    M.put(tube([(.3,0,.05),(1.0,0,.05)],.055,N,10),'mast',side=True);M.put(tube([(1.0,0,.05),(2.75,0,.05)],.046,W,10),'mast',side=True)
    for x in(1.0,1.5,2.0,2.5):M.put(tube([(x,0,.05),(x+.08,0,.05)],.062,G,10),'mast',side=True,line=False)
    M.put(ball(.09,G,12,8),'mast',T(2.79,0,.05),side=True);M.put(ball(.045,'nav',8,6),'mast',T(2.9,0,.05),side=True,line=False)
    for s in(1,-1):M.put(tube([(0,s*.28,1.0),(0,s*1.25,1.0)],.02,ST,6),'mast',line=False);M.put(ball(.035,G,7,5),'mast',T(0,s*1.27,1.0),line=False)
    N5=5;r0=.62;a0=.1;a1=PI/2-.1
    def at(a,r):
        b=(r-r0)/2;return math.cos(a)*r,math.sin(a)*r,-.12*b*b+.38*b*(.4+.6*math.sin(a*2))
    for sx in(1,-1):
        for sy in(1,-1):
            X,Y=sx*.18,sy*.12;n,m=20,6;pc=sgkit.Piece();pc.ci('#e6b04a|s');b=pc.bm;V=[]
            for i in range(n+1):
                t=i/n;a=a0+(a1-a0)*t;q=abs(math.sin(t*N5*PI));R0=2.55*(1-.055*q);row=[]
                for j in range(m+1):
                    r=r0+(R0-r0)*j/m;p=at(a,r);row.append(b.verts.new((X+sx*p[0],Y+sy*p[1],.05+p[2]+.1*q*math.sin(j/m*PI))))
                V.append(row)
            fs=[]
            for i in range(n):
                for j in range(m):
                    f=[V[i][j],V[i+1][j],V[i+1][j+1],V[i][j+1]];f=f if sx*sy>0 else f[::-1];fs.append(b.faces.new(f))
            M.put(pc,'sail',line=False)
            v=lambda a,r:(X+sx*at(a,r)[0],Y+sy*at(a,r)[1],.05+at(a,r)[2])
            for i in range(N5+1):
                a=a0+(a1-a0)*i/N5;e=i%N5==0;M.put(tube([v(a,.3),v(a,1.0),v(a,1.8),v(a,2.68)],.034 if e else .02,ST if e else G,6),'sail',line=False);M.put(ball(.05 if e else .034,G,7,5),'sail',T(*v(a,2.7)),line=False)
            M.put(tube([v(a0+(a1-a0)*i/8,r0) for i in range(9)],.03,G,6),'sail',line=False)
    return M
def crab():
    M=Model('crab');Y,K,C='#e0a52c','#4a4f5b','#c78c1d'
    h=hull(S((-1.3,.5,.35,.35,-.05),(-1.0,.75,.52,.5),(.2,.85,.62,.55),(1.4,.8,.55,.52),(1.82,.6,.4,.42),e=4),Y,n=28,rows=12,paint=[(0,.18,-9,9,K)],pans=[(.36,.46,1.3,1.7,K),(.03,.15,-.6,.2,None),(.03,.15,.4,1.2,None)],lines=[-.95,1.55])
    c=h.cap(2);h.inset(c,.08,0);h.inset(c,.02,-.1,col=DK,rim=DK);M.put(h,'hull')
    for i in range(4):M.put(box(.6,.04,.04,GR,.01),'hull',T(0,-.22+i*.15,1.77),line=False)
    canopy(M,S((-1.36,.22,.08,.05,.35),(-1.0,.42,.34,.06,.42),(-.4,.46,.5,.06,.45),(.18,.36,.42,.06,.48),e=3.2),'#1f3346|g',Y,.29,[(-.99,-.91),(-.38,-.3),(.08,9)],spine=(-1.25,.08))
    M.put(box(.85,.3,1.1,Y,.06),'hull',T(0,.78,.75));M.put(box(.62,.04,.8,K,.02),'hull',T(0,.94,.75),line=False);slots(M,'hull',T(0,.965,.5),6,.5,.1,side=False)
    M.put(lathe([(.38,-.32),(.52,-.3),(.56,-.2),(.56,.08),(.5,.2)],DK,32),'collar',T(0,-.12,-1.35))
    for i in range(10):M.put(lathe([(.035,-.03),(.035,.02)],ST,6),'collar',T(0,-.12,-1.35)@T(rz=i*PI/5)@T(.46,0,-.31),line=False)
    P=[(0,-1.05),(.62,-.75),(1.0,.1),(.92,1.05),(.5,1.35),(0,1.35)]
    M.put(prism(P,.5,Y),'shell',T(.72,.09,.1),side=True);M.put(prism([(x*.86+.03,z*.86+.05) for x,z in P],.04,Y),'shell',T(.72,.6,.1),side=True)
    M.put(box(.06,.16,1.5,K,.02),'shell',T(1.7,.33,.35,ry=-.02),side=True,line=False)
    hazard(M,'shell',T(1.18,.66,-.1),.42,.46,3);M.put(box(.42,.06,.4,DK,.02),'shell',T(1.2,.64,.95),side=True,line=False);slots(M,'shell',T(1.2,.675,.82),4,.34,.08,h=.03)
    M.put(box(.34,.3,.72,Y,.06),'shell',T(.95,.72,.82),side=True);slots(M,'shell',T(.95,.88,.6),4,.24,.13)
    M.put(tube([(.62,.6,.15),(.72,.82,.05),(.95,.82,.0),(1.05,.62,-.05)],.055,ST,8),'shell',side=True,line=False)
    A=T(1.45,-.12,-.75);M.put(lathe([(.18,-.2),(.24,-.17),(.24,.17),(.18,.2)],DK,18),'arm',A@T(rx=PI/2),side=True);M.put(lathe([(.08,-.23),(.1,-.22),(.1,.22),(.08,.23)],ST,10),'arm',A@T(rx=PI/2),side=True,line=False)
    M.put(tube([(1.1,-.1,-.4),(1.45,-.12,-.75)],.15,K,8),'arm',side=True)
    M.put(box(.34,.3,.86,Y,.06),'arm',T(1.5,-.12,-1.2),side=True);M.put(box(.2,.03,.5,K,.01),'arm',T(1.5,.04,-1.2),side=True,line=False)
    M.put(tube([(1.27,.05,-.7),(1.27,.05,-1.25)],.06,K,8),'arm',side=True,line=False);M.put(tube([(1.27,.05,-1.2),(1.3,.02,-1.65)],.032,ST,7),'arm',side=True,line=False);M.put(tube([(1.7,-.05,-.75),(1.78,-.0,-1.1),(1.68,-.06,-1.5)],.025,K,6),'arm',side=True,line=False)
    M.put(lathe([(.16,-.18),(.21,-.15),(.21,.15),(.16,.18)],ST,16),'arm',T(1.52,-.12,-1.72,rx=PI/2),side=True)
    J=[(0,.12),(.12,.3),(.6,.36),(1.1,.12),(1.22,-.02)]
    for i in range(4):J+=[(1.0-i*.17,.1),(.93-i*.17,.01)]
    J+=[(.25,.05)]
    # the jaw lies flat and reaches to -z; its teeth face the other jaw
    for q in(1,-1):
        M.put(prism([(q*y,-x) for x,y in J],.22,C),'claw',T(1.52+q*.09,-.12,-1.8,ry=-q*.22),side=True);M.put(prism([(q*(y*.55+.07),-x*.75-.08) for x,y in J[1:4]]+[(q*.12,-.7),(q*.12,-.2)],.26,K),'claw',T(1.52+q*.09,-.12,-1.8,ry=-q*.22),side=True,line=False)
    for i in range(2):M.put(lathe([(.09,.06),(.1,-.05),(.08,-.08),(.07,-.04),(0,-.04)],GR,12,cols=[GR,GR,GR,'lamp']),'hull',T(.5+i*.19,.2,-1.1),side=True,line=False)
    eng(M,.75,.05,1.85,.42,1.0,ME)
    for z in(-.5,.95):M.put(tube([(.58,-.5,z),(.68,-.86,z)],.07,DK,8),'gear',side=True,line=False);M.put(box(.26,.08,.66,DK,.02),'gear',T(.7,-.9,z),side=True)
    M.put(tube([(.38,.85,.4),(.38,1.38,.45)],.014,DK,5),'hull',side=True,line=False);M.put(ball(.035,'lamp',7,5),'hull',T(.38,1.4,.45),side=True,line=False);M.put(ball(.05,'nav',8,6),'shell',T(1.74,.34,-.42),side=True,line=False)
    return M
def xeno():
    M=Model('xeno');P,D,X,V='#8a55a8','#6d3f8c','#3a2648','vein';E='eye'
    b=S((-2.75,.1,.05,.06,-.12),(-2.45,.5,.26,.24,-.1),(-1.8,.86,.58,.42,-.05),(-.7,1.08,.84,.55),(.5,1.05,.84,.55),(1.5,.78,.62,.45),(2.25,.33,.3,.24,.12),e=2.1)
    cu=[.255,.275,.335,.35,.39,.405,.45,.465]
    zs=[-1.9,-1.8,-1.1,-1.0,-.35,-.25,.3,.4,.95,1.05,1.5,1.6]
    h=loft(b,P,n=30,rows=20,cuts=cu,zs=zs);h.paint(h.sel(0,.2,-9,9,True),D)
    cells=[]
    for u0,u1,z0,z1 in((.255,.275,-1.9,1.5),(.335,.35,-1.1,1.05),(.39,.405,-1.8,1.6),(.45,.465,-.35,.95),(.275,.335,-1.1,-1.0),(.35,.39,-.35,-.25),(.275,.335,.3,.4),(.405,.45,-1.0+.65,-.25),(.405,.45,.95,1.05),(.35,.39,.95,1.05),(.465,.535,.3,.4)):
        cells+=h.sel(u0,u1,z0,z1,True)
    cells=list(dict.fromkeys(cells));h.paint(cells,V);h.inset(cells,.012,-.022,rim=X);M.put(h,'hull',sharp=60)
    # raised plates along the back
    for i in range(5):
        z=-.75+i*.55;q=1-abs(i-1.5)*.14;M.put(ball(1,D,14,7),'hull',T(0,.68*q+.1,z,rx=.12)@Matrix.Diagonal((.2*q,.2*q,.3,1)))
    M.put(ball(1,X,18,10),'eye',T(.42,.33,-2.0,rx=-.5,rz=-.5)@Matrix.Diagonal((.2,.14,.34,1)),side=True);M.put(ball(1,E,16,9),'eye',T(.445,.375,-2.03,rx=-.5,rz=-.5)@Matrix.Diagonal((.155,.11,.26,1)),side=True,line=False)
    M.put(ball(1,E,10,7),'eye',T(.36,.12,-2.42)@Matrix.Diagonal((.08,.06,.12,1)),side=True,line=False)
    for i in range(3):M.put(tube([(.12+i*.14,-.22,-2.55+i*.06),(.13+i*.16,-.34,-2.85+i*.05),(.1+i*.13,-.3,-3.05+i*.08)],.035-i*.004,D,6),'eye',side=True,line=False)
    l=loft(S((-1.35,.05,.05,.05),(-1.0,.32,.22,.22),(0,.55,.34,.32),(1.0,.5,.3,.3),(1.72,.25,.18,.18)),P,n=22,rows=12,cuts=[.21,.24,.34,.365],zs=[-.7,.95]);l.paint(l.sel(0,.18,-9,9,True),D)
    f=l.sel(.21,.24,-.7,.95,True)+l.sel(.34,.365,-.7,.95,True);l.paint(f,V);l.inset(f,.01,-.018,rim=X);M.put(l,'lobe',T(1.35,-.08,.25,rz=-.18),side=True)
    M.put(tube([(.8,-.02,-.3),(1.05,.05,-.25),(1.3,-.05,-.1)],.17,D,10),'lobe',side=True);M.put(tube([(.75,-.0,.9),(1.0,.04,.95),(1.3,-.05,.9)],.15,D,10),'lobe',side=True)
    M.put(ball(1,DK,12,7),'lobe',T(1.45,.02,-.85)@Matrix.Diagonal((.2,.12,.17,1)),side=True,line=False)
    for i in range(3):M.put(ball(1,E,7,5),'lobe',T(1.36+i*.09,.05,-1.0)@Matrix.Diagonal((.024,.07,.024,1)),side=True,line=False)
    for i in range(4):
        z=.1+i*.4;M.put(tube([(1.78-i*.05,-.18,z),(2.02-i*.06,-.3,z+.1),(2.16-i*.07,-.24,z+.32)],.045-i*.005,X,6),'lobe',side=True,line=False)
    M.put(ball(1,D,12,8),'belly',T(.55,-.55,.7)@Matrix.Diagonal((.18,.14,.24,1)),side=True);M.put(ball(1,E,9,6),'belly',T(.55,-.67,.62)@Matrix.Diagonal((.1,.05,.12,1)),side=True,line=False)
    eng(M,1.35,-.08,1.75,.2,.6,ME,petals=8,n=16);eng(M,0,.08,2.0,.4,.8,ME)
    return M
SHIPS.update(sentinel=sentinel,helios=helios,crab=crab,xeno=xeno)
