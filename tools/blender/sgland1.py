from sgplace import *
def crates(P,a,b,metal='#46506a'):
    """cargo waiting by the pad"""
    for x,z,s,y,r in((0,0,1,0,.1),(2.3,.4,.9,0,-.15),(.9,.1,.8,2.02,.3)):
        X=T(x,y+s,z,ry=r,s=s);P.put(box(2,2,2,a,.12),X)
        for q in range(4):P.put(box(1.5,1.5,.08,b,.03),X@T(ry=q*PI/2)@T(0,0,1.0));P.put(box(.12,1.4,.14,metal,0),X@T(ry=q*PI/2)@T(0,0,1.02))
    for i in range(3):P.put(spin([(.62,0),(.66,.1),(.66,.5),(.6,.55),(.66,.6),(.66,1.1),(.6,1.15),(.66,1.2),(.66,1.7),(.55,1.8),(0,1.8)],b if i%2 else metal,12),T(-1.9-(i%2)*1.2,0,.6-i*1.1))
def road(P,col,edge,line):
    for i in range(4):P.put(box(7.4,.3,3.86,col,.08),T(0,-.02,i*4+2))
    for s in(1,-1):P.put(box(.5,.42,16,edge,.08),T(s*3.95,0,8));P.put(box(.16,.03,2.4,line,0),T(s*0,.145,4+s*4+0))
def common(K,rim,floor,mark,mid,light,metal,sides=48,crate=None,roadc=None,lampc=None,grip='#8a93a2'):
    pad(K.prop('pad'),sides,rim,floor,mark,mid,light,metal,grip=grip)
    lampost(K.prop('lamp'),T(),2.6,lampc or metal,light)
    if crate:crates(K.prop('crates'),*crate,metal)
    if roadc:road(K.prop('road'),*roadc)
def domehouse(P,r,wall,glass,trim,light,metal,seg=12,rings=(0,.3,.58,.82)):
    P.put(spin([(r*1.12,-.2),(r*1.1,.5),(r*1.06,.6),(r*1.06,1.6),(r*1.0,1.9),(r*.98,1.9)],wall,24,cols=[metal,wall,wall,trim,wall],caps=False),sharp=30)
    us=[i/seg for i in range(seg)];d=Piece().grid([[(r*math.cos(a*PI/2)*math.cos(u*2*PI),1.8+r*.94*math.sin(a*PI/2),r*math.cos(a*PI/2)*math.sin(u*2*PI)) for u in us] for a in rings],us,list(rings),wall)
    for f in [f for f in d.bm.faces if f[d.K]==0]:d.inset([f],r*.045,-r*.022,col=glass)
    P.put(d,sharp=20);R0=r*math.cos(rings[-1]*PI/2);y=1.8+r*.94*math.sin(rings[-1]*PI/2);P.put(spin([(R0*1.1,y-.1),(R0*1.1,y+.25),(R0*.7,y+.5),(R0*.5,y+.8),(0,y+.9)],trim,10),sharp=30)
    P.put(tube([(0,y,0),(0,y+2.2,0)],.07,metal,5));P.put(ball(.18,'#ff6040|l',6,4),T(0,y+2.3,0))
def doorway(P,z,w,h,frame,inner,light,step):
    """arched entrance that looks to +z; z is its face"""
    A=[(-w,0),(-w,h*.68),(-w*.6,h),(w*.6,h),(w,h*.68),(w,0)];k=lambda s:[(x*s,y*(s*.5+.5)) for x,y in A]
    P.put(fin(A,2.4,frame),T(0,0,z-1.2)@FIN(2.4));P.put(fin(k(.76),2.5,inner),T(0,0,z-1.2)@FIN(2.5));P.put(fin([(x,y*.8+.1) for x,y in k(.5)],2.56,light),T(0,0,z-1.2)@FIN(2.56));P.put(box(w*2.3,.3,1.3,step,.05),T(0,.12,z+.5));P.put(box(w*1.9,.16,.5,light,0),T(0,h+.12,z-.1))
def tree(P,seed,trunk,cols,h=6,tall=False,sub=1):
    rn=random.Random(seed);P.put(spin([(.55,-.2),(.32,.5),(.24,h*.35),(.16,h*.62)],trunk,6,caps=False),T(rz=.04))
    for i in range(3 if not tall else 4):
        a=i*2.3+rn.random();q=.16*h*(0 if (i==0 or tall) else 1);y=h*(.66+(.1 if i==0 else .0-.05*i)) if not tall else h*(.42+i*.17)
        P.put(blob(h*(.27 if i==0 else .2) if not tall else h*(.23-.035*i),cols,seed*9+i,(1,.86 if not tall else 1,1),sub,.22),T(math.cos(a)*q,y,math.sin(a)*q),sharp=25)
def bushes(P,cols,seed=0):
    for i in range(4):P.put(blob(.6+.25*(i%2),cols,seed+i,(1.1,.8,1),1,.25),T(math.cos(i*1.7)*1.0,.3,math.sin(i*1.7)*1.0),sharp=25)
def bands(cs,edges,slope=None,rockc=None,f=.7):
    """colour by height with a ragged edge; steep faces show the rock"""
    def g(c,n):
        if slope is not None and n.y<slope:return rockc
        h=c.y+nz(c.x,c.z,3,f,2)*1.3
        for k,e in enumerate(edges):
            if h<e:return cs[k]
        return cs[-1]
    return g
def aqua():
    K=Kit('aqua');W,D,B,G='#f3f1ea','#46506a','#2f94a8','#c9ccd2';L='#ffd890|l';GL='#3f86b8|g'
    common(K,D,W,'#ffc947',B,L,D,48,(W,B),('#59637c',G,'#ffc947'))
    gr=['#5f9150','#7ba85c','#b4cc80'];Rk='#8a8f80'
    K.prop('hillA').put(hill(10,8,1,30,9,.45,lambda t:t**1.15,bands(gr,(2.2,5),.42,'#7d8a6c')),sharp=28)
    K.prop('hillB').put(hill(10,6,2,30,9,.4,lambda t:1-(1-t)**1.8,bands(gr,(1.5,4.4),.36,'#7d8a6c')),sharp=28)
    K.prop('peak').put(hill(10,15,3,34,11,.6,lambda t:t**1.35,bands(['#5f8a52','#8c9484','#a7aca4','#f4f8f8'],(2.6,5,7.6))),sharp=24)
    K.prop('mound').put(hill(10,2.4,4,26,6,.25,lambda t:math.sin(min(1,t*1.1)*PI/2),bands(gr,(.5,1.7))),sharp=40)
    P=K.prop('dome');domehouse(P,6,W,GL,B,L,D);doorway(P,7.6,1.5,3.2,W,D,L,G)
    for s in(1,-1):P.put(box(.5,1.0,2.4,D,.08),T(s*6.4,1,0));P.put(tube([(s*6.2,.4,1.6),(s*7.4,.4,1.8),(s*7.4,.4,3.4)],.22,B,7))
    P=K.prop('hut');domehouse(P,4,W,GL,B,L,D,8,(0,.4,.76))
    P=K.prop('mast');h=20
    P.put(spin([(3.4,-.2),(3.2,.6),(2.4,1.1),(1.9,3),(1.45,12),(1.5,16.5),(2.4,18),(4,19),(4.3,19.3),(4.3,19.7),(4,19.8),(4.15,22),(4.5,22.3),(4.4,22.8),(2.6,23.6),(1.2,23.9),(1,24.6),(0,24.6)],W,20,cols=[D,G,W,W,W,W,B,D,W,W,'#aee2f4|l',W,B,W,B,D,D],caps=False),sharp=30)
    for i in range(10):P.put(box(.18,2.2,.2,D,0),T(ry=i*PI/5)@T(0,20.9,4.12))
    for i in range(4):P.put(fin([(1.4,0),(3.6,0),(3.2,1.6),(2,5),(1.5,5)],.5,D),T(ry=i*PI/2)@FIN(.5));P.put(box(.7,1.1,.2,L,0),T(ry=i*PI/2+PI/4)@T(0,9.5,1.55))
    P.put(tube([(0,24,0),(0,28.5,0)],.09,D,5));P.put(ball(.32,'#ff6040|l',7,5),T(0,28.7,0));P.put(box(2.2,.1,.12,D,0),T(0,26.4,0));P.put(lathe([(0,.2),(.7,.1),(1.2,-.3),(1.1,-.36),(0,.05)],W,12),T(1.6,24.5,1,rx=-.5,ry=.6))
    P=K.prop('tank');
    P.put(lathe([(0,-3.6),(1.2,-3.3),(1.8,-2.6),(1.9,-2.4),(1.9,2.4),(1.8,2.6),(1.2,3.3),(0,3.6)],W,18,cols=[W,W,B,W,B,W,W]),T(0,2.7,0),sharp=30)
    for z in(-1.6,1.6):P.put(box(3.2,2.2,.7,D,.1),T(0,1.1,z));P.put(torus(1.95,.12,D,20,5),T(0,2.7,z))
    P.put(tube([(0,4.5,0),(0,5.2,0),(1.4,5.2,0),(2.6,3.6,0),(2.6,.2,0)],.18,B,7));P.put(spin([(.5,4.4),(.5,4.8),(0,4.9)],D,10),T(0,.1,1))
    tree(K.prop('treeA'),1,'#7a5a3a',('#3f7a4a','#4f8f48','#7bb45a'));tree(K.prop('treeB'),2,'#7a5a3a',('#35704a','#478a4c','#6aa851'),7.4,True);bushes(K.prop('bush'),('#3f7a4a','#5a9a4c','#86bd60'))
    P=K.prop('stone');P.put(rock(1.6,Rk,1,(1.2,.8,1),2,.4),T(0,.5,0),sharp=20);P.put(rock(.8,'#9a9f90',2,(1,.8,1.1),1,.4),T(1.9,.2,.6),sharp=20)
    # lake: shore, shallow and deep water
    P=K.prop('lake')
    def ringf(r,y,c,s0):
        rows=[[(math.cos(i/36*2*PI)*r*(1+.16*nz(math.cos(i/36*2*PI),math.sin(i/36*2*PI),2.2,1.3,3)*1.4),y,math.sin(i/36*2*PI)*r*(1+.16*nz(math.cos(i/36*2*PI),math.sin(i/36*2*PI),2.2,1.3,3)*1.4)) for i in range(36)],[(0,y,0)]*36];return fromfn(rows,c)
    P.put(ringf(11.4,.035,'#d8c890',0));P.put(ringf(10.2,.075,'#5fb4b4',0));P.put(ringf(8.4,.095,'#2f86a8',0))
    return K
def dune():
    K=Kit('dune');A,B,Cc,D='#e8c896','#c07a48','#8a4a28','#5a3420';L='#ffc070|l'
    common(K,'#b8703c','#f0dcbc','#d8602a','#8a4a28',L,'#6a4630',48,('#c08a50','#8a5a34'),('#d8b080','#b8703c','#f0dcbc'),'#6a4630','#c9a06c')
    sand=bands(['#cf9358','#dfaa70','#f2cf98'],(1,2.6),None,None,.3)
    def dn(seed,H):
        n,m=26,14;rows=[]
        for j in range(m+1):
            v=j/m*2-1;row=[]
            for i in range(n+1):
                u=i/n*2-1;w=1-v*v;c=.25*v*v+.12*nz(v,seed,0,2,2);t=u-c;h=(max(0,(t+1)/(1+.0))**1.5 if t<0 else max(0,1-t*2.1)**1.1)*w**.8
                row.append((u*10,H*h+.12*math.sin(u*26+v*4)*h-.25*(1 if h<.02 else 0),v*13))
            rows.append(row)
        return fromfn(rows,'#dfaa70',wrap=False,paint=lambda c,q:'#c9854c' if q.x>.55 else '#f2cf98' if q.y>.93 else '#e2b27a')
    K.prop('duneA').put(dn(1,3.6),sharp=50);K.prop('duneB').put(dn(5,4.8),sharp=50)
    st=['#b8643a','#d08a52','#a9552f','#e0a468','#b8643a','#c9784a','#e8b880']
    def mesa(seed,H,cut):
        n,k=34,12;rows=[]
        for j in range(k+1):
            t=j/k;base=(1.35-.5*min(1,t*3)) if t<.33 else .85-.06*(t-.33);row=[]
            for i in range(n):
                a=i/n*2*PI;c,s=math.cos(a),math.sin(a);q=1+.2*nz(c*1.5+seed,s*1.5,seed,1,3)*1.6+.07*abs(math.sin(a*7+seed))*(t>.3)+(.045 if j%2 else -.03)*(t>.33);row.append((c*5*base*q,H*t-(.4 if j==0 else 0)+(.3*nz(c*2,s*2,j,1,2) if j==k else 0),s*5*base*q))
            rows.append(row)
        rows.append([(0,H*1.03,0)]*n)
        return fromfn(rows,st[0],paint=lambda c,q:'#d99a62' if c.y<H*.3 else '#f0c890' if q.y>.75 else st[int((c.y/H)*9)%7])
    K.prop('mesaA').put(mesa(2,9,0),sharp=24);K.prop('mesaB').put(mesa(7,14,0),sharp=24)
    # rock arch
    P=K.prop('arch');pts=[(math.cos(t)*7*(1+.05*math.sin(t*5)),math.sin(t)*9-.6,.5*math.sin(t*3)) for t in [PI*i/14 for i in range(15)]];a=tube(pts,1.7,st[1],10)
    for v in a.bm.verts:v.co+=v.co.normalized()*nz(v.co.x,v.co.y,v.co.z,.35,3)*1.6
    a.bm.normal_update()
    for f in a.bm.faces:f.material_index=a.ci(st[int((f.calc_center_median().y+2)/1.5)%7])
    P.put(a,sharp=25)
    def house(P,r,h):
        w=around([(-.2,r*1.1),(h*.15,r*1.05),(h*.8,r*.97),(h,r*.94)],A,24,hs=[1.8,2.9]);
        for i in(3,8,13,20):
            x=w.sel(i/24-.02,(i+1)/24-.0,1.8,2.9)
            if x:w.inset(w.inset(x,.12),.06,-.2,col=L,rim=D)
        w.paint(w.sel(0,1,-1,.6),B);P.put(w,sharp=30);P.put(spin([(r*1.02,h-.1),(r*1.02,h+.35),(r*.9,h+.4),(r*.88,h+.1),(r*.8,h+.1)],B,24,caps=False),sharp=30)
        P.put(spin([(r*.8,h),(r*.77,h+r*.22),(r*.62,h+r*.48),(r*.38,h+r*.66),(r*.14,h+r*.74),(r*.15,h+r*.86),(r*.05,h+r*1.0),(0,h+r*1.05)],A,20,cols=[B,A,A,A,B,B,D],caps=False),sharp=50)
        for i in range(8):
            X=T(ry=i*PI/4+.2)@T(0,h-.55,r*1.02);P.put(tube([(0,0,-.2),(0,0,.75)],.13,D,6),X)
        doorway(P,r*1.06,1.0,2.7,B,D,L,B);P.put(box(2.6,.08,1.7,'#d8602a',0),T(0,3.1,r*1.06+.8,rx=.25));[P.put(tube([(s*1.2,0,r*1.06+1.55),(s*1.2,2.95,r*1.06+1.55)],.06,D,5)) for s in(1,-1)]
    house(K.prop('house'),4,3.4)
    P=K.prop('homes');house(P,3,3);w=box(4.4,2.8,4,'#ddb880',.3,1,taper=((1,1),(.93,.93)));P.put(w,T(4.2,1.3,-.6));P.put(box(4.4,.4,4.0,B,.1),T(4.2,2.8,-.6));
    for x in(3.4,5):P.put(box(.7,.9,.2,L,0),T(x,1.7,1.42));P.put(box(.95,.14,.4,B,.03),T(x,1.15,1.45))
    P.put(spin([(.5,0),(.62,.5),(.4,1),(.28,1.1),(.36,1.25),(.2,1.25)],B,10,caps=False),T(6.9,0,1.6));P.put(spin([(.4,0),(.5,.4),(.3,.8),(.26,1),(.1,1)],'#a9552f',10,caps=False),T(6.2,0,2.3))
    for i in range(6):P.put(box(.6,.16,.5,B,0),T(6.6,.3+i*.42,-2.4+i*.45))
    P=K.prop('tower')
    for a,b in((1,1),(1,-1),(-1,1),(-1,-1)):P.put(tube([(a*2.3,-.1,b*2.3),(a*1.7,12,b*1.7)],.2,'#7a4a2a',6))
    for y in(3,7,11):
        q=2.3-.6*y/12
        for a in range(4):
            X=T(ry=a*PI/2);P.put(tube([(-q,y,q),(q,y,q)],.1,'#8a5a34',5),X)
            if y<11:P.put(tube([(-q,y,q),(q-.2,y+4,q-.2)],.06,'#6a4630',4),X)
    P.put(box(5,.3,5,'#8a5a34',.05),T(0,12.1,0));P.put(spin([(2.3,12.2),(2.4,12.6),(2.4,13.9),(2.45,14),(2.45,14.3),(2.4,14.4),(2.4,15.8),(2.45,15.9),(2.45,16.2),(2.6,16.3),(1.3,17.6),(0,18)],'#c8643a',16,cols=['#c8643a','#c8643a','#c8643a',D,'#c8643a','#c8643a','#c8643a',D,D,Cc,Cc],caps=False),sharp=30)
    for i in range(12):P.put(box(.7,.07,.07,'#6a4630',0),T(2.6,.6+i,0))
    P=K.prop('tent')
    for i in range(5):
        a,b=i*2*PI/5,(i+1)*2*PI/5;m=(a+b)/2;c=['#d8602a','#f2d9a8'][i%2] if i<4 else '#4f8fa8';rows=[[(math.cos(q)*3,0,math.sin(q)*3) for q in(a,m,b)],[(math.cos(q)*1.35*(.92 if q==m else 1),1.5,math.sin(q)*1.35*(.92 if q==m else 1)) for q in(a,m,b)],[(math.cos(q)*.1,3.3,math.sin(q)*.1) for q in(a,m,b)]]
        for j in range(2):P.put(fromfn(rows[j:j+2],c,wrap=False))
    P.put(tube([(0,0,0),(0,4.1,0)],.07,D,5));P.put(prism([(0,0),(1.3,.35),(0,.8)],.03,'#d8602a'),T(0,3.4,0,rx=-PI/2))
    G,G2='#6f9a58','#87b068'
    def cactus(P,h,arms):
        def col(b,r,e):
            c=spin([(r*.85,b),(r,b+.3),(r,e-r),(r*.8,e-r*.4),(r*.4,e)],G,12,caps=False);c.bm.faces.ensure_lookup_table()
            return c
        P.put(col(-.2,.5,h),sharp=20)
        for i in range(6):P.put(box(.05,h*.86,.05,G2,0),T(ry=i*PI/3)@T(0,h*.46,.5))
        for s,y,l in arms:
            P.put(tube([(0,y,0),(s*1.1,y+.05,0),(s*1.35,y+.4,0),(s*1.35,y+l,0)],.27,G,8));P.put(ball(.27,G,8,5),T(s*1.35,y+l,0));P.put(ball(.14,'#e86a8a',6,4),T(s*1.35,y+l+.25,0))
        P.put(ball(.2,'#f0a040',6,4),T(0,h+.05,0))
    cactus(K.prop('cactusA'),4,((1,1.4,1.4),(-1,1.9,1.0)));cactus(K.prop('cactusB'),2.6,((1,1.0,.8),))
    P=K.prop('stone');P.put(rock(1.5,'#b8643a',4,(1.2,.8,1),2,.4,lambda c,n:'#e0a468' if n.y>.6 else '#b8643a'),T(0,.4,0),sharp=20);P.put(rock(.7,'#c9784a',6,(1,.8,1),1,.4),T(1.7,.15,.5),sharp=20)
    P=K.prop('bones')
    for i in range(6):
        q=1-abs(i-2)*.13
        for s in(1,-1):P.put(tube([(s*.1,.5,i*1.3),(s*1.9*q,1.6*q,i*1.3),(s*2.1*q,3.0*q,i*1.3+.1),(s*1.0*q,4.2*q,i*1.3+.2)],.17*q,'#efe4cc',6))
    P.put(tube([(0,.4,-1.5),(0,.6,2),(0,.45,5),(0,.0,8.6)],.32,'#e4d6b8',7))
    return K
def glacia():
    K=Kit('glacia');W,S,D,B='#f4faff','#b9d4e6','#5a6f88','#2f6ea8';O='#e07a3a';L='#8fe6ff|l';Y='#ffb860|l';I=['#a9e2f8|g','#d6f3ff|g','#86c8ea|g']
    common(K,'#8fa9bd','#33465e','#7fe3ff','#ffffff',L,'#41546c',6,('#dfeaf4',O),('#c6dcea','#8fa9bd','#7fe3ff'),D,'#b9d4e6')
    ic=lambda c,n:'#ffffff' if n.y>.5 or c.y>8.5 else '#a9cbe2' if n.y>.3 else '#7fa6c6'
    K.prop('peakA').put(hill(10,14,11,32,11,.75,lambda t:t**1.3,ic),sharp=20);K.prop('peakB').put(hill(10,19,12,32,12,.8,lambda t:t**1.5,ic),sharp=20)
    K.prop('drift').put(hill(10,2.2,13,26,6,.3,lambda t:math.sin(min(1,t*1.1)*PI/2),lambda c,n:'#ffffff' if n.y>.93 else '#dcebf5'),sharp=60)
    # shelf of blue ice
    P=K.prop('shelf');rows=[]
    for j,(r,y) in enumerate(((10.5,-.5),(9.6,1.2),(10,3.0),(9.2,5.6),(8.8,6.4),(7,6.8),(0,7))):rows.append([(math.cos(i/30*2*PI)*r*(1+.22*nz(math.cos(i/30*2*PI)*1.4,math.sin(i/30*2*PI)*1.4,5,1,3)*1.5+(.05 if (i+j)%2 else -.04)*(0<j<5)),y,math.sin(i/30*2*PI)*r*(1+.22*nz(math.cos(i/30*2*PI)*1.4,math.sin(i/30*2*PI)*1.4,5,1,3)*1.5+(.05 if (i+j)%2 else -.04)*(0<j<5))) for i in range(30)])
    P.put(fromfn(rows,W,paint=lambda c,n:'#ffffff' if n.y>.6 else '#6fb4dc' if c.y<2 else '#9fd2ee'),sharp=18)
    gem(K.prop('iceA'),0,0,8,I,3,7);gem(K.prop('iceB'),0,0,5,I,8,5,.22)
    P=K.prop('igloo');r=4.4;us=[i/18 for i in range(18)];hs=[0,.17,.34,.5,.66,.8,.92]
    d=Piece().grid([[(r*math.cos(a*PI/2)*math.cos((u+(.5/18 if j%2 else 0))*2*PI),r*.92*math.sin(a*PI/2)-.05,r*math.cos(a*PI/2)*math.sin((u+(.5/18 if j%2 else 0))*2*PI)) for u in us] for j,a in enumerate(hs)],us,hs,W)
    for f in [f for f in d.bm.faces if f[d.K]==0]:d.inset([f],.05,.07,rim=S)
    P.put(d,sharp=20);P.put(spin([(1.05,3.9),(.9,4.4),(0,4.5)],S,9));doorway(P,r+1.3,1.25,2.5,W,S,Y,S);P.put(tube([(1.8,2.8,-1),(1.8,5.0,-1)],.24,D,7));P.put(spin([(.5,0),(.3,.5),(0,.5)],D,8),T(1.8,5,-1));P.put(hill(6.4,.9,3,20,3,.2,None,None,'#ffffff'),T(0,-.15,0),sharp=60)
    # research station on legs
    P=K.prop('station')
    for x in(-4.5,0,4.5):
        for s in(1,-1):P.put(tube([(x,3,s*1.2),(x+.3,-.1,s*2.6)],.2,D,6));P.put(spin([(.6,0),(.5,.25),(0,.3)],D,8),T(x+.3,0,s*2.6))
    b=lathe([(0,-7.6),(1.4,-7.4),(2.2,-6.6),(2.3,-6.2),(2.3,-2.4),(2.3,-2.0),(2.3,2.0),(2.3,2.4),(2.3,6.2),(2.2,6.6),(1.4,7.4),(0,7.6)],W,16,cols=[W,W,O,O,W,B,W,B,W,O,W]);P.put(b,T(0,4.6,0,ry=PI/2),sharp=30)
    for x in(-4.4,-2.9,2.9,4.4):
        for s in(1,-1):P.put(lathe([(.62,-.1),(.66,.12),(.5,.16),(.45,.05),(0,.05)],D,12,cols=[D,D,D,Y]),T(x,4.9,s*2.2,ry=0 if s>0 else PI))
    P.put(box(2,2.4,1.2,O,.12),T(0,4.4,2.2));P.put(box(1.3,1.7,.2,Y,0),T(0,4.4,2.8));[P.put(box(1.8,.14,.6,D,0),T(0,2.9-i*.55,3+i*.5)) for i in range(6)]
    P.put(spin([(1.7,6.6),(1.7,7.6),(1.4,7.9)],D,14,caps=False),T(-3.4,0,0));P.put(ball(1.5,W,14,8),T(-3.4,8.6,0));P.put(tube([(3.4,6.6,0),(3.4,11,0)],.09,D,5));[P.put(box(1.8-i*.4,.09,.09,D,0),T(3.4,8.8+i*.8,0)) for i in range(3)];P.put(ball(.2,'#ff6040|l',6,4),T(3.4,11.1,0))
    # tower
    P=K.prop('mast');P.put(spin([(3,-.2),(2.8,.8),(1.7,1.6),(1.2,9),(1.3,15),(3,17),(3.3,17.3),(3.2,19.4),(3.5,19.7),(3.2,20.4),(1.2,21.2),(0,21.3)],'#dfeaf4',14,cols=[D,B,'#dfeaf4','#dfeaf4',B,D,L,W,B,W,W],caps=False),sharp=30)
    for i in range(7):P.put(box(.16,2.1,.2,D,0),T(ry=i*2*PI/7)@T(0,18.4,3.22))
    P.put(tube([(0,21,0),(0,25,0)],.08,D,5));P.put(ball(.28,'#ff6040|l',6,4),T(0,25.1,0));[P.put(spin([(.16,0),(.08,-.7),(0,-1.4)],'#d6f3ff',5),T(math.cos(i)*2.9,17.0,math.sin(i)*2.9)) for i in range(6)]
    # pipes, sledge
    P=K.prop('pipes')
    for i in range(3):P.put(lathe([(1.0,-4),(1.05,-3.7),(.95,-3.6),(.95,3.6),(1.05,3.7),(1.0,4),(.8,4),(.8,3)],O,12,cols=[D,O,O,O,D,D,'#5a2c14'],caps=False),T(i*2.1-1.05*(i==2)*2.0,1+(1.8 if i==2 else 0),0,ry=.03*i))
    P.put(box(5,.3,.4,D,.03),T(1,.1,2.4));P.put(box(5,.3,.4,D,.03),T(1,.1,-2.4))
    P=K.prop('pine');P.put(spin([(.35,-.2),(.22,1.6),(.1,4)],'#6a4a34',6,caps=False))
    for i in range(4):
        r=2.0-i*.42;y=1.2+i*1.25;P.put(spin([(r,y),(r*1.02,y+.12),(r*.45,y+1.0),(.1,y+1.9)],W,9,cols=['#3f7a68','#f4faff','#dcebf5'],ry=i,caps=True),sharp=25)
    P=K.prop('stone');P.put(rock(1.5,'#7f97ae',3,(1.2,.8,1),2,.4,lambda c,n:'#ffffff' if n.y>.5 else '#7f97ae'),T(0,.4,0),sharp=20);P.put(rock(.8,'#8fa9bd',7,(1,.8,1.1),1,.4,lambda c,n:'#ffffff' if n.y>.5 else '#8fa9bd'),T(1.8,.15,.4),sharp=20)
    return K
KITS=dict(aqua=aqua,dune=dune,glacia=glacia)
