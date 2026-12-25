
from sgkit import *
WH,BL,YE='#eef1f6','#7fb0da','#e8b83f';DK,GR,ME='#3b4352|m','#8791a3|m','#5b6578|m';GL='#18324f|g';BK='#10151f|k'
def build():
    M=Model('scout')
    # ---- fuselage ----
    h=loft([dict(z=-2.85,w=.05,t=.04,b=.05,y=-.1),dict(z=-2.62,w=.19,t=.13,b=.14,y=-.1),dict(z=-2.15,w=.36,t=.26,b=.25,y=-.06),dict(z=-1.4,w=.53,t=.4,b=.35,y=-.01,e=2.4),dict(z=-.4,w=.66,t=.55,b=.41,e=2.6),dict(z=.6,w=.67,t=.58,b=.42,e=2.6),dict(z=1.3,w=.57,t=.53,b=.4,e=2.4),dict(z=1.78,w=.47,t=.45,b=.39,y=.02)],WH,n=30,rows=20,
        cuts=[.13,.165,.23,.275,.3,.34,.435],zs=[-2.3,-2.27,-1.75,-1.2,-.45,.12,.16,.35,.62,.95,1.42,1.46])
    h.paint(h.sel(0,.13,-9,9,True),BL);h.paint(h.sel(0,1,-9,-2.3),BL)
    h.paint(h.sel(.275,.3,-1.75,.95,True),YE);h.paint(h.sel(.3,.34,.62,.95,True),YE)
    h.groove(h.sel(0,1,-2.3,-2.27),.008,.012);h.groove(h.sel(0,1,.12,.16),.012,.016);h.groove(h.sel(0,1,1.42,1.46),.012,.016)
    for a,b in((True,1),):
        for u0,u1,v0,v1,c in((.34,.435,.35,1.42,None),(.165,.23,-1.75,-1.2,None),(.165,.23,-1.2,-.45,None),(.165,.23,.35,1.42,BL),(.13,.23,-2.27,-1.75,None)):
            for r in((u0,u1),(1-u1,1-u0)):h.inset(h.inset(h.sel(*r,v0,v1),.028),.014,-.02,col=c)
    h.inset(h.inset(h.sel(.0,.13,-1.2,-.45),.03),.012,-.018);h.inset(h.inset([f for f in h.sel(.87,1,-1.2,-.45)],.03),.012,-.018)
    M.put(h,'hull')
    # spine with cooling slots
    sp=loft([dict(z=.28,w=.05,t=.04,b=.1,y=.46),dict(z=.45,w=.17,t=.14,b=.2,y=.47),dict(z=1.1,w=.2,t=.15,b=.2,y=.45),dict(z=1.75,w=.15,t=.1,b=.2,y=.4)],WH,n=14,rows=8,cuts=[.34],zs=[.6,1.6]);sp.paint(sp.sel(.42,.58,.6,1.6),BL);M.put(sp,'hull')
    for i in range(5):M.put(box(.2,.05,.035,DK,.008),'hull',T(.42,.5-i*.012,.5+i*.115,rz=-.72),side=True,line=False)
    # headlights, thrusters, hatch
    M.put(lathe([(.07,.1),(.075,-.03),(.055,-.045),(.05,-.02),(0,-.02)],DK,16,cols=[DK,DK,DK,'lamp']),'hull',T(.2,-.16,-2.28,ry=-.12),side=True,line=False)
    M.put(box(.1,.13,.24,GR,.02),'hull',T(.405,.02,-1.95,ry=.22),side=True,line=False)
    for i in range(2):M.put(lathe([(.034,0),(.034,.02),(.02,.02),(.018,-.02),(0,-.02)],BK,10),'hull',T(.465,.02,-2.0+i*.1,ry=PI/2+.2),side=True,line=False)
    M.put(lathe([(.012,-.42),(.014,0),(.03,.02),(.036,.2)],GR,8),'hull',T(0,-.1,-2.95),line=False)
    M.put(lathe([(.14,0),(.14,.03),(.115,.035),(.105,.02),(0,.02)],GR,20),'hull',T(0,.585,.24,rx=-PI/2,s=.8),line=False)
    # ---- canopy: glass with a frame that is part of it ----
    c=loft([dict(z=-1.9,w=.05,t=.03,b=.04,y=.2),dict(z=-1.62,w=.27,t=.2,b=.08,y=.2),dict(z=-1.05,w=.42,t=.45,b=.1,y=.23),dict(z=-.45,w=.455,t=.54,b=.1,y=.27),dict(z=.05,w=.37,t=.42,b=.1,y=.34),dict(z=.4,w=.15,t=.2,b=.08,y=.42)],GL,n=28,rows=16,cuts=[.285,.475],zs=[-1.28,-1.19,-.36,-.25,.06])
    fr=c.sel(0,.285,-9,9,True)+c.sel(.285,.715,-1.28,-1.19)+c.sel(.285,.715,-.36,-.25)+c.sel(.475,.525,-.25,.06)+c.sel(.285,.715,.06,9)
    c.paint(fr,WH);c.inset(fr,.012,.026);M.put(c,'canopy')
    # ---- wings ----
    w=wing([dict(x=.42,y=-.05,le=-.75,te=1.35,th=.3),dict(x=.85,y=-.07,le=-.2,te=1.42,th=.22),dict(x=1.5,y=-.11,le=.3,te=1.52,th=.16),dict(x=2.42,y=-.16,le=.93,te=1.66,th=.09)],WH,cuts=[.09,.24,.28,.36,.7,.73],xs=[.8,1.02,1.06,1.55,1.6,1.94,1.98,2.2],n=9,rows=8)
    top=lambda a,b:(.5+a/2,.5+b/2);bot=lambda a,b:(.5-b/2,.5-a/2)
    w.paint(w.sel(.455,.545,-9,9),BL);w.paint(w.sel(*top(.09,.24),1.6,1.94),YE);w.paint(w.sel(*top(.24,.7),1.98,2.2),YE);w.paint(w.sel(*bot(.24,.7),1.98,2.2),YE)
    for f in(top,bot):
        w.inset(w.inset(w.sel(*f(.73,1),1.06,1.94),.022),.01,-.022,col=BL) # flap
        w.inset(w.inset(w.sel(*f(.28,.7),1.06,1.55),.026),.01,-.016)
        w.groove(w.sel(*f(.24,.28),.8,1.94),.006,.012)
    wo=M.put(w,'wing',side=True);b=bmesh.new();b.from_mesh(wo.data);b.transform(Matrix.Diagonal((-1,1,1,1)));from mathutils.bvhtree import BVHTree;TW={1:bvh(wo),-1:BVHTree.FromBMesh(b)};b.free()
    for x in(1.2,1.5,1.8):M.put(box(.05,.05,.3,GR,.012),'wing',T(x,-.175,1.3+.1*(x-1.2),rx=.08),side=True,line=False)
    # fairing where wing meets hull
    M.put(loft([dict(z=-1.05,w=.03,t=.03,b=.03),dict(z=-.6,w=.13,t=.12,b=.12),dict(z=.5,w=.2,t=.15,b=.17),dict(z=1.5,w=.12,t=.1,b=.11)],BL,n=12,rows=8),'wing',T(.62,-.1,0),side=True)
    # wing-root gun
    M.put(lathe([(.05,-.62),(.062,-.6),(.062,-.44),(.04,-.42),(.04,-.12),(.075,-.1),(.085,.3)],DK,14),'wing',T(.98,-.11,-.25),side=True,line=False)
    # tip pod with a light
    t=loft([dict(z=-.42,w=.02,t=.02,b=.02),dict(z=-.3,w=.065,t=.065,b=.065),dict(z=.25,w=.085,t=.085,b=.085),dict(z=.62,w=.05,t=.05,b=.05)],WH,n=12,rows=9,zs=[-.24,.1,.16]);t.paint(t.sel(0,1,-9,-.24),'nav');t.paint(t.sel(0,1,.16,9),BL);M.put(t,'wing',T(2.47,-.165,1.2),side=True)
    # ---- canards ----
    q=wing([dict(x=.3,y=0,le=-2.02,te=-1.42,th=.1),dict(x=1.02,y=-.03,le=-1.62,te=-1.24,th=.05)],BL,cuts=[.68],xs=[.5,.9],n=6,rows=3);q.paint(q.sel(.5+.34,1,.5,.9)+q.sel(0,.5-.34,.5,.9),WH);M.put(q,'hull',side=True)
    # ---- intake pods ----
    p=loft([dict(z=-.42,w=.25,t=.26,b=.24),dict(z=-.3,w=.29,t=.3,b=.28),dict(z=.1,w=.32,t=.34,b=.31),dict(z=.9,w=.3,t=.31,b=.29),dict(z=1.62,w=.17,t=.19,b=.17)],WH,n=24,rows=13,cuts=[.2,.33,.47],zs=[-.24,-.2,.12,.7,1.02,1.06])
    p.paint(p.sel(0,1,-9,-.24),BL);p.paint(p.sel(0,1,1.06,9),BL);p.groove(p.sel(0,1,-.24,-.2),.01,.014);p.groove(p.sel(0,1,1.02,1.06),.01,.014)
    p.inset(p.inset(p.sel(.2,.33,.12,.7),.02),.01,-.016);p.inset(p.inset(p.sel(.33,.47,.12,.7),.02),.01,-.016,col=YE)
    f=p.cap(1);p.inset(f,.045,-.012);p.inset(f,.012,-.3,col=BK,rim=BK);b=p.cap(2);p.inset(b,.02,0);p.inset(b,.008,-.06,col='hot2',rim=DK)
    M.put(p,'pod',T(.68,.3,0),side=True)
    M.put(lathe([(0,-.12),(.03,-.1),(.06,0),(.065,.06)],GR,12),'pod',T(.68,.31,-.2),side=True,line=False)
    for i in range(7):M.put(box(.07,.18,.012,GR,0),'pod',T(.68,.31,-.16)@T(rz=i*2*PI/7)@T(y=.12,ry=.6),side=True,line=False)
    M.put(box(.1,.3,1.0,WH,.03),'pod',T(.5,.2,.45),side=True,line=False)
    # ---- fin ----
    f=wing([dict(x=0,y=0,le=-.25,te=1.0,th=.15),dict(x=.3,y=0,le=.15,te=1.05,th=.12),dict(x=1.12,y=0,le=.92,te=1.36,th=.05)],WH,cuts=[.1,.68,.71],xs=[.14,.78,.82],n=7,rows=5)
    f.paint(f.sel(0,1,.82,9),BL);f.paint(f.sel(.45,.55,-9,9),BL);f.paint(f.sel(0,1,.78,.82),YE)
    for r in(top,bot):f.inset(f.inset(f.sel(*r(.71,1),.14,.78),.018),.008,-.016,col=BL)
    M.put(f,'fin',T(0,.5,.68,rz=PI/2));M.put(ball(.04,'red',8,6),'fin',T(0,1.65,1.98),line=False);M.put(tube([(0,1.6,1.7),(0,1.86,1.86)],.01,DK,5),'fin',line=False)
    for s in(1,-1):M.put(text('07',.2,'#26324a',.004),'fin',T(s*.068,.76,1.2,ry=s*PI/2),line=False)
    for s in(1,-1):M.put(lay(text('SG',.22,'#26324a',0),T(s*1.3,.5,.74,rx=-PI/2),TW[s],(0,-1,0),.008),'wing',line=False)
    # ---- engine, pivot (0,.06,1.95) ----
    E=T(0,.06,1.95);r=.47;L=1.05
    M.put(lathe([(r*.78,-.56),(r*.95,-.5),(r*1.02,-.34),(r*1.02,-.1),(r*.98,-.08),(r*.98,-.02),(r*1.02,0),(r,.2),(r*.9,.26)],ME,32),'engine',E)
    for i in range(3):M.put(lathe([(r*(.9-i*.02),0),(r*(.98-i*.03),.012),(r*(.98-i*.03),.05),(r*(.9-i*.02),.062)],GR if i%2 else DK,32,caps=False),'engine',E@T(z=.27+i*.075),line=i==2)
    for i in range(14):
        g=box(.17,.035,.34,DK,.01,taper=((1,1),(.72,.8)));M.put(g,'engine',E@T(rz=i*2*PI/14)@T(y=r*.83,z=.6,rx=.22),line=i%2==0)
    M.put(lathe([(r*.8,.46),(r*.72,.66),(r*.64,.62),(r*.6,.4)],DK,28,caps=False),'engine',E,line=False);M.put(lathe([(r*.62,.42),(0,.42)],'hot',28,caps=False),'engine',E,line=False)
    for a in(.9,2.24,-.75,-2.4):M.put(box(.07,.07,.42,YE if a>0 else GR,.018),'engine',E@T(rz=a-PI/2)@T(y=r*1.03,z=-.2),line=False)
    for s in(1,-1):M.put(tube([(s*.24,.47,1.35),(s*.3,.5,1.5),(s*.34,.42,1.62),(s*.33,.36,1.8)],.032,GR,7),'hull',line=False)
    return M
