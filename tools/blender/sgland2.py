from sgland1 import *
def amber():
    K=Kit('amber');W,D,O,Y,G='#e8d8b0','#5a4a3a','#c07a1a','#e0a030','#8a94a4';L='#ffc060|l';A=['#ffb428|g','#ffd76a|g','#d98a18|g'];BK='#2b2f38'
    common(K,'#5a4a34','#d8c08a',BK,O,L,'#4a3e30',4,(Y,D),('#a98a58','#5a4a3a','#ffc030'),D,'#c9a06c')
    P=K.prop('stripe')
    for i in range(9):P.put(prism([(-.45,-.28),(.1,-.28),(.45,.28),(-.1,.28)],.03,BK if i%2 else '#ffc030'),T((i-4)*.62,0,0))
    pt=lambda c,n:'#ffe29a' if n.y>.8 else '#d9a24a' if c.y>1.2 else '#a8722c'
    def crater(seed,H):
        n=36;rows=[]
        for j,(r,h) in enumerate(((10,-.3),(9,.22*H),(8.1,.62*H),(7.5,.93*H),(7.1,H),(6.7,.94*H),(6.1,.5*H),(5.2,.1*H),(3.4,-.02),(0,0))):
            rows.append([(math.cos(a)*r*(1+.1*nz(math.cos(a)*1.4+seed,math.sin(a)*1.4,seed,1,3)*1.5),h*(1+.35*nz(math.cos(a)*3,math.sin(a)*3+seed,j*.2,1,3)*(0<j<8)),math.sin(a)*r*(1+.1*nz(math.cos(a)*1.4+seed,math.sin(a)*1.4,seed,1,3)*1.5)) for a in [i/n*2*PI for i in range(n)]])
        return fromfn(rows,'#c28c38',paint=pt)
    K.prop('craterA').put(crater(1,2.6),sharp=22);K.prop('craterB').put(crater(4,3.8),sharp=22)
    K.prop('hill').put(hill(10,7,21,32,10,.6,lambda t:1-(1-t)**1.5,bands(['#a8722c','#c28c38','#f0c468'],(1.6,4.4),.4,'#8f5f26')),sharp=22)
    # mining derrick
    P=K.prop('gantry');h=20
    for a in range(4):
        X=T(ry=a*PI/2);P.put(tube([(3.6,-.2,3.6),(2.2,h,2.2)],.28,D,6),X);P.put(box(1.5,.7,1.5,G,.1),X@T(3.6,.2,3.6))
        for i in range(5):
            y0,y1=i*4,i*4+4;q0,q1=3.6-1.4*y0/h,3.6-1.4*y1/h;P.put(tube([(-q1,y1,q1),(q1,y1,q1)],.16,O if i%2 else D,5),X);P.put(tube([(-q0,y0,q0),(q1,y1,q1)],.1,D,4),X)
    for y in(8,16):P.put(box(6.4,.25,6.4,D,.04),T(0,y,0));[P.put(box(6.3,.9,.08,Y,0),T(ry=a*PI/2)@T(0,y+.7,3.15)) for a in range(4)]
    P.put(spin([(.5,0),(.5,h+3)],G,10,caps=False));P.put(spin([(2.6,.2),(2.6,1.8),(1.6,2.6),(.9,2.8)],D,14,cols=[Y,D,D],caps=False));P.put(spin([(2.4,h),(2.8,h+.4),(2.8,h+2.6),(2.0,h+3.4),(.8,h+3.6),(.6,h+5.5),(0,h+5.6)],Y,14,cols=[D,Y,O,D,D,D],caps=False),sharp=30);P.put(ball(.4,'#ff6040|l',7,5),T(0,h+5.9,0));P.put(torus(1.2,.18,G,16,5),T(0,h+1.4,2.9));P.put(box(1.5,1.2,.3,L,0),T(0,9.2,3.2))
    P=K.prop('silo');P.put(spin([(3.5,-.2),(3.5,.5),(3.2,.7),(3.2,2.4),(3.35,2.5),(3.35,2.8),(3.2,2.9),(3.2,5.6),(3.35,5.7),(3.35,6),(3.2,6.1),(3.2,7.2),(2.2,8.3),(.6,8.7),(.6,9.4),(0,9.5)],W,20,cols=[D,D,W,O,O,O,W,O,O,O,W,O,O,D,D],caps=False),sharp=30)
    for i in range(9):P.put(box(.8,.09,.09,D,0),T(3.45,.6+i*.8,0))
    for s in(1,-1):P.put(tube([(3.45,.2,s*.4),(3.45,7.6,s*.4)],.06,D,4))
    P.put(tube([(-1,8.6,0),(-1,10,0),(-4.4,10,0),(-4.4,.2,0)],.24,O,7));P.put(prism([(-1.0,0),(1.0,0),(0,1.7)],.06,'#ffc030'),T(0,3.4,3.24,rx=PI/2)@T(rx=PI));P.put(box(1.3,1.9,.3,D,.05),T(1.6,1,2.9,ry=.5))
    # conveyor
    P=K.prop('belt');Lb=30
    P.put(box(2.6,.35,Lb,'#3a3f4a',.05),T(0,4.4,0,rx=.2))
    for s in(1,-1):P.put(box(.25,.8,Lb,O,.04),T(s*1.4,4.5,0,rx=.2))
    for i in range(7):
        z=-12+i*4;y=4.3-z*math.tan(.2);[P.put(tube([(s*1.3,y,z),(s*1.7,-.1,z)],.14,D,5)) for s in(1,-1)];P.put(tube([(-1.5,y*.5,z),(1.5,y*.5,z)],.08,D,4))
    for i in range(11):z=-13+i*2.6;P.put(rock(.75,A[i%3],i,(1,.9,1),1,.3),T(.3*(-1)**i,5.1-z*math.tan(.2),z,ry=i),sharp=15)
    P.put(box(5,4.4,4.4,Y,.2),T(0,8.4,-15.8));P.put(box(4,1.4,.2,L,0),T(0,9,-13.5));P.put(prism([(-2.8,-2.4),(2.8,-2.4),(2.8,2.4),(-2.8,2.4)],.4,D),T(0,10.6,-15.8));[P.put(tube([(a*2.2,6.4,-15.8+b*1.8),(a*2.6,-.1,-15.8+b*2.2)],.2,D,5)) for a in(1,-1) for b in(1,-1)]
    gem(K.prop('gemA'),0,0,4.2,A,2,7,.24);gem(K.prop('gemB'),0,0,2.4,A,5,5,.3)
    # rover with six wheels
    P=K.prop('rover');P.put(box(3.2,1.0,6,D,.12),T(0,1.4,0));P.put(box(3.0,1.8,2.2,Y,.2,1,taper=((1,1),(.86,.7))),T(0,2.7,2.0));P.put(box(2.5,.9,1.6,'#2f4a62|g',.05),T(0,3.0,2.4));P.put(box(3.5,1.5,3.4,O,.12),T(0,2.4,-1.2));P.put(box(3.0,.5,2.9,D,.05),T(0,3.1,-1.2))
    for i in range(6):P.put(rock(.7,A[i%3],i+20,(1,.8,1),1,.3),T((i%3-1)*.95,3.4,-1.9+(i//3)*1.4),sharp=15)
    for s in(1,-1):
        for z in(-2.1,0,2.1):P.put(lathe([(0,-.45),(.6,-.42),(1.0,-.36),(1.05,0),(1.0,.36),(.6,.42),(.55,.3),(0,.3)],BK,14,cols=[Y,BK,BK,BK,BK,Y,Y]),T(s*1.95,1.0,z,ry=s*PI/2),sharp=30)
        P.put(ball(.22,L,6,4),T(s*1.0,2.0,3.1))
    # workers' house
    P=K.prop('house');domehouse(P,4,W,'#6a86a0|g',O,L,D,8,(0,.4,.76));doorway(P,5.2,1.2,2.7,Y,D,L,D);P.put(box(4,2.4,3.4,W,.2,1,taper=((1,1),(.9,.9))),T(-5,1.1,-.6));P.put(box(3.8,.3,3.3,O,.06),T(-5,2.4,-.6));P.put(box(1.4,.8,.2,L,0),T(-5,1.4,1.15))
    P=K.prop('stone');P.put(rock(1.5,'#b07a34',3,(1.2,.8,1),2,.4,lambda c,n:'#e8bc6a' if n.y>.6 else '#a8722c'),T(0,.4,0),sharp=20);P.put(rock(.5,A[0],6,(1,1,1),1,.3),T(1.2,.7,.5),sharp=15);P.put(rock(.8,'#8f5f26',9,(1,.8,1),1,.4),T(1.8,.15,-.4),sharp=20)
    return K
def magma():
    K=Kit('magma');D,M_,G,O='#24262e','#3a3d48','#8a93a2','#ff7a20';L='#ff8a2a|l';H='#ff4a08|l';Y='#ffa040|l';R1,R2,R3='#24222a','#37323a','#4a3f44'
    common(K,'#23252d','#4a4e5a',O,'#e8ecf2',L,'#33353f',8,('#5a5f6c',O),('#3a3d48','#23252d',O),'#23252d','#8a93a2')
    P=K.prop('moat');P.put(spin([(14.6,-.6),(14.2,.3),(13.4,.45),(13.1,.1)],R2,8,ry=PI/8,cols=[R1,R2,R1],caps=False),sharp=20);P.put(spin([(13.2,.08),(11.6,.08)],H,8,ry=PI/8,caps=False));
    for i in range(8):P.put(box(1.6,.7,2.2,'#33353f',.12),T(ry=i*PI/4)@T(0,.1,12.7))
    def volcano(seed,H_):
        n,k=40,13;rows=[];st=[.4+seed,2.3+seed,4.4+seed]
        for j in range(k+1):
            t=j/k;r=10*(1-t)**.85*(1-.0*t)+2.0*t;row=[]
            for i in range(n):
                a=i/n*2*PI;c,s=math.cos(a),math.sin(a);w=1+.13*nz(c*1.4+seed,s*1.4,seed,1,3)*1.6+.05*math.sin(a*9+seed)*(1-t);row.append((c*r*w,H_*t**1.35+(.4*nz(c*3,s*3,j*.3,1,2) if j else -.4),s*r*w))
            rows.append(row)
        rows.append([(math.cos(i/n*2*PI)*1.5,H_-.9,math.sin(i/n*2*PI)*1.5) for i in range(n)]);rows.append([(0,H_-1,0)]*n)
        def pc(c,q):
            r=math.hypot(c.x,c.z);a=math.atan2(c.z,c.x)%(2*PI)
            if c.y>H_-1.6 and r<1.9 and q.y>.3:return H
            return R3 if q.y>.74 else R2 if c.y>H_*.35 else R1
        def at(a,y):
            t=max(0,y/H_)**(1/1.35);r=10*(1-t)**.85+2.0*t;c,s=math.cos(a),math.sin(a);w=1+.13*nz(c*1.4+seed,s*1.4,seed,1,3)*1.6+.05*math.sin(a*9+seed)*(1-t);return c*r*w,y,s*r*w
        run=[]
        for i,e in enumerate(st):
            for q,b,y0,w in((0,0,H_-.1,.34),(.12,.1,H_*.55,.24)):run.append((tube([at(e+q*((H_-y)/H_*3 if q else 1)+.1*math.sin(y*.9+i),y) for y in[y0+(-.1-y0)*k/12 for k in range(13)]],w+.05*i,H if not q else '#ff7a18|l',6)))
        return fromfn(rows,R1,paint=pc),run
    for nm,a in(('volcanoA',(1,10)),('volcanoB',(2.7,13))):
        P=K.prop(nm);v,run=volcano(*a);P.put(v,sharp=24);[P.put(q) for q in run]
    K.prop('ridge').put(hill(10,6,31,32,10,.85,lambda t:t**1.1,lambda c,n:R3 if n.y>.7 else R2 if c.y>1.5 else R1),sharp=20)
    P=K.prop('smoke')
    for i in range(5):P.put(blob(1.5+i*.5,('#3a3438','#5a4c50','#7a666a'),i+3,(1.2,.9,1),2,.3),T(i*1.3,i*2.1,.4*math.sin(i*2)),sharp=60)
    # basalt columns
    P=K.prop('basalt');rn=random.Random(5)
    for i in range(16):
        q,s=(i%4)*1.5-2.2+(i//4%2)*.75,(i//4)*1.3-2;h=max(.5,5.2-math.hypot(q,s)*1.25+rn.uniform(-.7,.9));P.put(spin([(.82,-.3),(.82,h-.08),(.7,h),(0,h)],R2 if i%3 else R3,6,cols=[R2 if i%3 else R1,R3,R3],caps=False),T(q,0,s),sharp=20)
    # armoured dome
    P=K.prop('bunker');r=5
    P.put(spin([(6.4,-.3),(6.1,.6),(5.6,.9),(5.4,1.7),(5.1,1.8),(5.0,2.4)],D,12,cols=[D,G,D,H,D],caps=False),sharp=20)
    us=[i/12 for i in range(12)];hs=[0,.35,.68,.9];d=Piece().grid([[(r*math.cos(a*PI/2)*math.cos(u*2*PI),2.3+r*.8*math.sin(a*PI/2),r*math.cos(a*PI/2)*math.sin(u*2*PI)) for u in us] for a in hs],us,hs,M_)
    for i,f in enumerate([f for f in d.bm.faces if f[d.K]==0]):d.inset([f],.16,.12,rim='#2a2c35')
    P.put(d,sharp=20);P.put(spin([(1.2,6),(1.4,6.6),(1.4,7.2),(.9,7.4),(.8,6.9),(0,6.9)],G,12,cols=[D,G,G,D,Y],caps=False),sharp=30)
    for i in range(6):
        E=T(ry=(i+.5)*PI/3);P.put(fin([(4.4,0),(7,0),(6.6,1.4),(5.4,4),(3.6,6),(3.4,5.3),(4.7,3.2)],.7,G,.14,-.08,M_),E@FIN(.7))
        if i!=2:P.put(box(1.3,.5,.4,Y,0),T(ry=i*PI/3)@T(0,3.3,4.62,rx=-.3))
    doorway(P,6.4,1.3,2.8,G,D,Y,D)
    P=K.prop('pylon');P.put(spin([(4,-.3),(3.6,1),(2.4,1.6),(1.6,6),(1.1,14),(1.4,18),(2.6,20),(2.6,21),(1.2,22),(0,22.2)],D,8,cols=[R2,G,D,M_,D,G,H,D,D],caps=False),sharp=20)
    for i in range(5):P.put(torus(2.9-i*.34,.17,L,16,4),T(0,4.5+i*2.7,0,rx=PI/2));[P.put(box(.3,.4,2.9-i*.34,G,0),T(0,4.5+i*2.7,0)@T(ry=q*2*PI/3+i)@T(0,0,1.4-i*.17)) for q in range(3)]
    P.put(ball(.9,Y,10,7),T(0,23,0));[P.put(fin([(1.0,20),(2.4,21),(1.6,25.4),(1.3,24)],.3,G),T(ry=q*PI/2)@FIN(.3)) for q in range(4)]
    P=K.prop('stone');P.put(rock(1.6,R2,3,(1.2,.8,1),2,.45,lambda c,n:R3 if n.y>.5 else R2),T(0,.4,0),sharp=20);P.put(rock(.9,R1,7,(1,.8,1.1),1,.4),T(1.9,.1,.5),sharp=20)
    # pool of lava with a crust
    P=K.prop('pool')
    def rg(r,y,c,k=0):
        q=[1+.18*nz(math.cos(i/32*2*PI)*1.3,math.sin(i/32*2*PI)*1.3,8,1,3)*1.5 for i in range(32)];return fromfn([[(math.cos(i/32*2*PI)*r*q[i],y,math.sin(i/32*2*PI)*r*q[i]) for i in range(32)],[(math.cos(i/32*2*PI)*(r-1.3)*q[i],y+k,math.sin(i/32*2*PI)*(r-1.3)*q[i]) for i in range(32)],[(0,y+k,0)]*32],c)
    P.put(rg(8.6,.02,R1,.3));P.put(rg(7.8,.36,'#e23c04|l'));P.put(rg(6.4,.39,H));[P.put(rock(1.5-.12*i,'#ff8a2a|l',30+i,(1.5,.02,.8),2,.5),T(math.cos(i*2)*(1.4+i*.55),.41,math.sin(i*2)*(1.4+i*.55),ry=i)) for i in range(7)]
    for i in range(6):a=i*2.4+1;r=2.4+i*.8;P.put(rock(.95-.08*i,R2,i,(1.5,.22,.9),2,.5),T(math.cos(a)*r,.42,math.sin(a)*r),sharp=20)
    return K
def pelagia():
    K=Kit('pelagia');W,B,O,S,R='#f4f7fa','#2f6f8c','#f2a33a','#f2deb0','#e05a48';L='#ffe0a0|l';GL='#58b8d8|g';WD,WD2='#c89a62','#a87c4a';Gc=('#3f8a4a','#5fa050','#8cc466')
    pad(K.prop('pad'),48,W,B,'#ffffff',O,L,'#5a7488',grip='#c9d6de');P=K.prop('float')
    P.put(torus(11.9,.75,O,40,8),T(0,-.35,0,rx=PI/2))
    for i in range(12):P.put(torus(.8,.14,W,10,4),T(ry=i*PI/6)@T(0,-.35,11.9,ry=PI/2))
    for a,b in((1,1),(1,-1),(-1,1),(-1,-1)):P.put(spin([(1.5,-12),(1.5,-1.6),(2,-1.2),(2,-.5)],O,14,cols=[W,O,O],caps=False),T(a*7,0,b*7))
    lampost(K.prop('lamp'),T(),2.4,'#5a7488',L);crates(K.prop('crates'),W,O,'#5a7488')
    P=K.prop('pier')
    for i in range(10):P.put(box(4,.2,1.45,WD if i%2 else WD2,.03),T(0,.35+.02*(i%3),i*1.6+.8))
    for s in(1,-1):
        for z in(1,8.2,15):P.put(spin([(.28,-5),(.28,1.3),(.34,1.35),(.3,1.6),(0,1.6)],WD2,8),T(s*2,0,z))
        P.put(tube([(s*2,1.2,1),(s*2,.85,4.6),(s*2,1.2,8.2),(s*2,.85,11.6),(s*2,1.2,15)],.07,S,4))
    # islands: shallow water, sand, grass
    def isle(seed,H,rk):
        P=K.prop('isle'+'AB'[seed-1]);n=36;w=[1+.24*nz(math.cos(i/n*2*PI)*1.2+seed*3,math.sin(i/n*2*PI)*1.2,seed,1,3)*1.5 for i in range(n)];rg=lambda r,y:[(math.cos(i/n*2*PI)*r*w[i],y(i) if callable(y) else y,math.sin(i/n*2*PI)*r*w[i]) for i in range(n)]
        P.put(fromfn([rg(17,.03),rg(13.6,.05),rg(9,.06)],'#35c9c4',paint=lambda c,q:'#35c9c4' if math.hypot(c.x,c.z)>14.6 else '#7fe6d4'))
        P.put(fromfn([rg(10.6,-.1),rg(9.6,.4),rg(8.4,.8),rg(7.8,1.1),rg(6.2,lambda i:1.5+H*.25*(1+nz(i,seed,1,.4,2))),rg(4.2,lambda i:1.8+H*.6*(1+.5*nz(i,seed,2,.5,2))),rg(2.0,lambda i:2+H*(1+.2*nz(i,seed,3,.5,2))),[(0,2.2+H*1.1,0)]*n],S,paint=lambda c,q:'#f7e8c2' if c.y<.95 else rk if q.y<.5 else Gc[2] if q.y>.86 else Gc[1]),sharp=26)
    isle(1,1.2,'#b8a888');isle(2,4.4,'#a89a80')
    K.prop('hill').put(hill(10,11,41,32,11,.6,lambda t:t**1.0,bands([Gc[0],Gc[1],Gc[2]],(3,7),.38,'#8f8a78')),sharp=24)
    P=K.prop('palm');pts=[(0,-.2,0),(.15,1.4,0),(.55,3,0),(1.2,4.6,0)];P.put(tube(pts,.2,'#9a7a50',7))
    for i in range(6):P.put(torus(.21,.05,'#7a5c38',7,3),T(.1+i*i*.032,.6+i*.72,0,rx=PI/2))
    for i in range(8):
        a=i*2*PI/8;rows=[]
        for t in(0,.3,.6,.85,1):
            r=2.5*t;y=4.6+.5*math.sin(t*2.4)-1.5*t*t;q=.38*math.sin(PI*(.12+.86*t));rows.append([(1.2+math.cos(a)*r-math.sin(a)*q,y-.12*(q>0),math.sin(a)*r+math.cos(a)*q),(1.2+math.cos(a)*r,y+.1,math.sin(a)*r),(1.2+math.cos(a)*r+math.sin(a)*q,y-.12,math.sin(a)*r-math.cos(a)*q)])
        c='#4f9a48' if i%2 else '#6fb851';P.put(fromfn(rows,c,wrap=False),sharp=30);P.put(fromfn([list(reversed(q)) for q in [[(x,y-.03,z) for x,y,z in w] for w in rows]],'#3f8a4a',wrap=False),sharp=30)
    for i in range(3):P.put(ball(.2,'#7a5230',7,5),T(1.2+math.cos(i*2.1)*.25,4.4,math.sin(i*2.1)*.25))
    P=K.prop('light');P.put(spin([(4,-.4),(3.8,1),(3,1.4),(2.6,1.6),(2.3,6),(2.1,10),(1.85,15),(1.8,18),(2.7,18.4),(2.8,18.9),(2.5,19),(1.5,19)],W,20,cols=['#8f9aa4','#c9d2da','#8f9aa4',W,R,W,R,W,'#5a7488',O,O],caps=False),sharp=30)
    P.put(spin([(1.4,19),(1.4,21.6)],L,12,caps=False));P.put(spin([(2.0,21.5),(1.9,21.8),(.9,23),(.2,23.4),(.15,24.6),(0,24.7)],R,14));[P.put(box(.12,2.6,.14,'#5a7488',0),T(ry=i*PI/4)@T(0,20.3,1.45)) for i in range(8)]
    P.put(torus(2.65,.07,W,20,4),T(0,19.9,0,rx=PI/2));[P.put(tube([(0,18.9,2.65),(0,19.9,2.65)],.05,W,4),T(ry=i*PI/6)) for i in range(12)]
    for i,y in enumerate((4,8.4,13)):P.put(box(.7,1.1,.4,L,.03),T(ry=i*1.3)@T(0,y,2.3-.03*y))
    doorway(P,2.9,.9,2.3,W,'#5a7488',L,'#c9d2da')
    P=K.prop('house');P.put(torus(6.6,.5,O,32,7),T(0,.05,0,rx=PI/2));P.put(spin([(6.6,-.3),(6.6,.55),(6.2,.7),(5.1,.7)],W,24,cols=['#c9d6de',W,'#c9d6de'],caps=False));domehouse(P,4.6,W,GL,O,L,'#5a7488',12);doorway(P,5.7,1.2,2.8,W,B,L,'#c9d6de')
    for i in range(10):
        a=(i+.7)*PI/5
        if abs((a%(2*PI))-PI/2)>.35:P.put(tube([(math.cos(a)*6.3,.6,math.sin(a)*6.3),(math.cos(a)*6.3,1.6,math.sin(a)*6.3)],.06,W,5));P.put(ball(.13,L,6,4),T(math.cos(a)*6.3,1.7,math.sin(a)*6.3))
    P=K.prop('boat')
    h=loft([dict(z=-3.4,w=.08,t=.1,b=.5,y=.9,e=2),dict(z=-2,w=.85,t=.1,b=.9,y=.75,e=2.2),dict(z=0,w=1.15,t=.1,b=1,y=.65,e=2.4),dict(z=2.2,w=1.05,t=.1,b=.9,y=.65,e=2.6),dict(z=2.8,w=.85,t=.1,b=.7,y=.7,e=2.8)],W,n=20,rows=10,cuts=[.17,.23]);h.paint(h.sel(0,.17,-9,9,True),R);h.paint(h.sel(.17,.23,-9,9,True),B);P.put(h);P.put(box(1.5,.12,3.4,WD,.02),T(0,.76,.6))
    P.put(tube([(0,.7,-.4),(0,7.4,-.4)],.09,WD2,6));P.put(tube([(0,1.7,-.3),(0,1.7,2.7)],.07,WD2,5))
    for pts,c in(([(-.35,7),(-.35,1.9),(2.6,1.9),(1.3,4.2)],W),([(-.55,6.4),(-3.2,1.3),(-.65,1.7)],O)):P.put(fin(pts,.07,c),T(ry=-PI/2)@FIN(.07))
    P=K.prop('buoy');P.put(spin([(1.0,-.3),(1.05,.3),(.6,.6),(.35,1.8),(.4,1.9),(0,1.95)],R,12,cols=[W,R,W,R,R],caps=False));P.put(ball(.2,L,6,4),T(0,2.15,0))
    P=K.prop('stone');P.put(rock(1.5,'#a89a80',3,(1.2,.8,1),2,.4,lambda c,n:'#c9bd9e' if n.y>.5 else '#a89a80'),T(0,.2,0),sharp=20);P.put(rock(.8,'#8f8a78',7,(1,.8,1.1),1,.4),T(1.8,.1,.5),sharp=20)
    return K
KITS.update(amber=amber,magma=magma,pelagia=pelagia)
