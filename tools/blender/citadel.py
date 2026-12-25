
from sgkit import *
W,D,B,G='#f3f1ea','#3a4663','#2f94a8','#c9ccd2';L,Y,R='#aef0ff|l','#ffd890|l','#ff6a4a|l';GL='#3f86b8|g';GN='#5d9a4c'
def build():
    M=Model('citadel');O=PI/8
    # ---- ground plate, eight sides ----
    M.put(spin([(39.4,-1),(39,.6),(37.6,1.6),(36.2,1.6),(35.6,2.9),(35,3.1)],D,8,ry=O,caps=False),'base')
    f=spin([(35,3.1),(34,4.2),(33.2,4.2),(33.2,3.7),(31.6,3.7),(31.6,4.2),(28.6,4.2),(28.3,4.32),(26.3,4.32),(26,4.2),(17.5,4.2)],W,8,cols=[W,W,D,B,D,W,W,B,W,W],ry=O,caps=False);M.put(f,'base',sharp=20)
    # paving joints and edge lamps, one side of eight at a time
    for q in(0,PI/4):
        X=T(ry=q)
        M.put(box(.25,.14,8.4,D,0),'base',X@T(0,4.2,21.8),side=4,line=False)
        for s in(1,-1):M.put(box(.18,.12,6.2,G,0),'base',X@T(s*5.6,4.2,21.4,ry=s*.18),side=4,line=False)
        M.put(box(7,.35,.35,L,0),'base',X@T(0,2.3,32.95+.85),side=4,line=False)
        for s in(1,-1):
            M.put(spin([(.22,4.2),(.16,6),(.4,6.1),(.4,6.35)],D,6),'base',X@T(s*9.5,0,29.6),side=4,line=False);M.put(ball(.42,Y,6,5),'base',X@T(s*9.5,6.7,29.6),side=4,line=False)
    # ---- gate houses on the four roads ----
    g=box(11,8,8,W,.5,1,taper=((1,1),(.82,.86)));M.put(g,'gate',T(0,5.6,32.2),side=4)
    d=prism([(-3.1,0),(-3.1,4),(-1.9,5.6),(1.9,5.6),(3.1,4),(3.1,0)],1.2,D,.12);k=d.cap(2);M.put(d,'gate',T(0,2.2,35.6,rx=PI/2)@T(s=(1,1,-1)),side=4)
    d=prism([(-2.4,0),(-2.4,3.6),(-1.5,4.9),(1.5,4.9),(2.4,3.6),(2.4,0)],.3,Y);M.put(d,'gate',T(0,2.2,36.7,rx=PI/2)@T(s=(1,1,-1)),side=4,line=False)
    for x in(-1.2,0,1.2):M.put(box(.22,5,.3,D,0),'gate',T(x,4.6,37.05),side=4,line=False)
    M.put(box(8.6,.7,2.2,B,.15),'gate',T(0,8.7,35.6,rx=.1),side=4);M.put(box(5,.25,.2,L,0),'gate',T(0,8.7,36.75),side=4,line=False)
    for s in(1,-1):
        M.put(spin([(1.5,0),(1.3,8.6),(1.7,9),(1.7,10),(1.2,10.4),(0,10.4)],D,8),'gate',T(s*5.7,0,35.2),side=4);M.put(spin([(1.35,10.4),(1.1,11.3),(0,11.6)],L,8),'gate',T(s*5.7,0,35.2),side=4,line=False)
        M.put(box(1.6,1,2.2,G,.12),'gate',T(s*2.6,10,31),side=4,line=False)
    M.put(box(8,2.4,.9,D,.1),'gate',T(0,1.3,37.6,rx=.5),side=4,line=False)
    # ---- main tower: flared wall with sunken windows between eight piers ----
    F=[(4,16.2),(6,15.2),(10,14),(20,11.8),(30,10.2),(35,9.7),(37,10.4)]
    lev=[(6.6,9.6),(11.2,13.6),(15.2,17.6),(19.2,21.6),(23.2,25.4),(27,29)]
    cut=[];n=48
    w=around(F,W,48,hs=[a for q in lev for a in q]+[30.6,31.2,33.8,34.4])
    for i in range(8):
        c=(i+.5)/8
        for j,(a,b) in enumerate(lev):
            for e in(-1.5,-.5,.5,1.5):
                u=c+e/48*1.0;x=w.sel(u-.5/48+.0,u+.5/48+.0,a,b)
                if x:w.inset(w.inset(x,.2,-.0),.05,-.35,col=(L if (i*7+j*3)%4==0 else Y) if (i*3+j*5+int(e+1.5)*2)%7>1 else '#2c4f78',rim=D)
    w.paint(w.sel(0,1,31.2,33.8),B);w.inset(w.sel(0,1,31.2,33.8),.12,-.35);w.paint(w.sel(0,1,4,6),D)
    M.put(w,'tower',sharp=40)
    for q in(0,PI/4):
        # pier: a curved fin
        X=T(ry=q)
        pr=[(8.6,3.5),(18.4,3.5),(18,6),(16.7,8.8),(15.2,15),(13.7,22),(12.7,29),(12.9,33),(14.8,36.4),(8.6,36.4)]
        p=prism(pr,2.2,D);p.paint(p.cap(1)+p.cap(2),D);p.inset(p.cap(1),.55,-.22,col=B);p.inset(p.cap(2),.55,-.22,col=B)
        M.put(p,'tower',X@T(1.1,0,0,rz=PI/2)@T(ry=0)@Matrix(((0,1,0,0),(1,0,0,0),(0,0,1,0),(0,0,0,1)))@Matrix(((0,1,0,0),(0,0,1,0),(1,0,0,0),(0,0,0,1))),side=4)
    # ---- observation deck and dome ----
    dk=spin([(9.8,35.6),(11.4,36.6),(15.4,38.8),(16.2,39.2),(16.2,39.5),(15.7,39.6),(15.7,41.2),(16.2,41.3),(17,41.6),(17,42.3),(16.4,42.6),(14.2,42.6),(13.7,43.1),(12.9,43.1)],W,48,cols=[D,B,B,W,W,Y,W,W,L,W,W,B,W],caps=False);M.put(dk,'deck')
    for i in range(24):M.put(box(.35,1.7,.5,D,0),'deck',T(ry=(i+.5)*PI/12)@T(0,40.4,15.75),line=False)
    for i in range(16):M.put(box(.5,.3,3.6,D,0),'deck',T(ry=i*PI/8)@T(0,37.3,13.2,rx=-.52),line=False)
    us=[i/16 for i in range(16)];hs=[0,.2,.4,.6,.78,.92];R0=13
    dm=Piece().grid([[(R0*math.cos(a*PI/2)*math.cos(u*2*PI),43+R0*.96*math.sin(a*PI/2),R0*math.cos(a*PI/2)*math.sin(u*2*PI)) for u in us] for a in hs],us,hs,W,caps=False)
    for c in list(dm.bm.faces):dm.inset([c],.27,-.16,col=GL)
    M.put(dm,'deck')
    M.put(spin([(1.9,55),(2.5,55.2),(2.5,56),(1.5,56.6),(1.1,58),(.8,63),(.35,64),(.22,69),(0,69)],W,12,cols=[D,W,B,W,W,D,D,D]),'deck')
    for h,r in((58.5,3.8),(61,2.6)):
        t=torus(r,.22,B,24,5);M.put(t,'deck',T(0,h,0,rx=PI/2),line=False)
        for i in range(3):M.put(box(r*2-.2,.16,.2,D,0),'deck',T(0,h,0,ry=i*PI/3),line=False)
    M.put(ball(.95,R,10,7),'deck',T(0,69.4,0),line=False)
    for s in(1,-1):M.put(lathe([(0,.25),(.8,.1),(1.5,-.35),(1.45,-.5),(.7,-.08),(0,.05)],G,14),'deck',T(ry=s*1.5+.6)@T(0,65.4+s*.9,.9,rx=-.35),line=False)
    # ---- four corner towers with bridges ----
    C=T(24,0,24);tw=around([(3.5,5.2),(5,4.8),(12,3.9),(22,3.4),(23.4,3.6)],W,24,hs=[7,9.4,11,13.4,15,17.4,19.6,20.4])
    for a,b in((7,9.4),(11,13.4),(15,17.4)):
        for i in range(0,24,3):
            x=tw.sel((i)/24,(i+1)/24,a,b);tw.inset(tw.inset(x,.14),.05,-.25,col=Y if (i+int(a))%2 else L,rim=D)
    tw.paint(tw.sel(0,1,19.6,20.4),B);tw.paint(tw.sel(0,1,3.5,5),D);M.put(tw,'post',C,side=4,sharp=40)
    M.put(spin([(3.4,22.6),(5.3,24.6),(5.6,24.8),(5.6,25.3),(5.2,25.4),(5.2,26.1),(5.6,26.2),(5.3,26.8),(4.4,27),(4.2,27.3)],W,24,cols=[B,W,W,D,L,D,W,W,W],caps=False),'post',C,side=4)
    us=[i/8 for i in range(8)];hs=[0,.36,.7,.95];dm=Piece().grid([[(4.3*math.cos(a*PI/2)*math.cos(u*2*PI),27.1+4.1*math.sin(a*PI/2),4.3*math.cos(a*PI/2)*math.sin(u*2*PI)) for u in us] for a in hs],us,hs,W)
    for c in [f for f in dm.bm.faces if f[dm.K]==0]:dm.inset([c],.16,-.1,col=GL)
    M.put(dm,'post',C,side=4);M.put(spin([(.3,31),(.12,34.5),(0,34.5)],D,6),'post',C,side=4,line=False);M.put(ball(.35,R,6,5),'post',C@T(0,34.7,0),side=4,line=False)
    for i in range(3):M.put(box(.9,16,1.3,D,.15),'post',C@T(ry=PI/4+i*2*PI/3+PI)@T(0,11.4,4.15,rx=-.085),side=4,line=False)
    b=box(3,2.6,16,W,.35);M.put(b,'bridge',T(ry=PI/4)@T(0,18.5,22),side=4);
    for s in(1,-1):M.put(box(.12,.9,12,L,0),'bridge',T(ry=PI/4)@T(s*1.5,18.8,21.6),side=4,line=False)
    M.put(box(1.6,.7,16,D,.1),'bridge',T(ry=PI/4)@T(0,16.9,22),side=4,line=False)
    for i in range(6):M.put(box(3.3,2.9,.4,D,.06),'bridge',T(ry=PI/4)@T(0,18.5,16.2+i*2.3),side=4,line=False)
    # ---- small things on the plate: homes, tanks, gardens ----
    for s in(1,-1):
        X=T(ry=s*.42)@T(0,0,26.2);h=box(4.6,3.6,4,W,.35);M.put(h,'yard',X@T(0,5.9,0),side=4);M.put(box(4.9,.4,4.3,B,.08),'yard',X@T(0,7.8,0),side=4,line=False);M.put(box(3.4,.9,4.12,Y,0),'yard',X@T(0,6.1,0),side=4,line=False);M.put(box(1.3,.8,1.3,G,.08),'yard',X@T(.9,8.3,-.6),side=4,line=False)
        X=T(ry=s*.2)@T(0,0,20.6);M.put(box(4,.7,2.2,G,.12),'yard',X@T(0,4.5,0),side=4,line=False)
        for i in range(3):M.put(ball(1,GN,7,5),'yard',X@T(-1.2+i*1.2,5.2,(i%2)*.4-.2,ry=i,s=(.85,.75+.2*(i%2),.8)),side=4,line=False)
    for i in range(2):M.put(spin([(1.5,4.2),(1.5,7.6),(1.1,8.4),(0,8.6)],G,14,cols=[W,G,G]),'yard',T(ry=PI/4)@T(-7.2-i*3.3,0,26.5-i*1.2),side=4)
    M.put(tube([(0,5,0),(3.4,5,0),(3.4,5,4)],.25,D,6),'yard',T(ry=PI/4)@T(-11,0,23),side=4,line=False)
    return M
