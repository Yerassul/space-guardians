from sgland2 import *
def verdia():
    K=Kit('verdia');T1,T2,T3='#5f4530','#7a5636','#8f6a44';P1,P2='#a87c4e','#96693f';M_='#eaffd0';C='#59e0c0';L='#ffd890|l';G=('#2f6a44','#4f9a48','#8fc860');V='#59ffd8|l';U='#c08bff|l'
    # pad: planks on a giant stump
    P=K.prop('pad');P.put(spin([(6.4,-15),(5.2,-10),(4.4,-5),(5.2,-2.4),(8.4,-1),(10.8,-.5),(11,.1),(10.7,.36)],T1,24,cols=[T1,T1,T1,T1,T2,T2,T3],caps=False),sharp=30)
    for i in range(18):
        x=(i-8.5)*1.2;w=2*math.sqrt(max(1,10.65**2-(abs(x)+.55)**2));P.put(box(1.13,.24,w,P1 if i%2 else P2,.04),T(x,.38,0))
    for r,w,c in((6.45,.28,M_),(3.7,.13,C),(1.78,.2,M_)):P.put(spin([(r+w,.512),(r-w,.512)],c,44,caps=False))
    for i in range(14):
        a=(i+.5)/14*2*PI;X=T(math.cos(a)*10.5,0,math.sin(a)*10.5);P.put(spin([(.2,0),(.16,1.4),(.24,1.5),(.1,1.7)],T1,7),X);P.put(ball(.3,V if i%2 else U,8,6),X@T(0,1.95,0));b=(i+1.5)/14*2*PI
        if i%7!=3:P.put(tube([(math.cos(a)*10.5,1.3,math.sin(a)*10.5),(math.cos((a+b)/2)*10.4,.95,math.sin((a+b)/2)*10.4),(math.cos(b)*10.5,1.3,math.sin(b)*10.5)],.06,'#6fb851',4))
    for i in range(7):
        a=i*2*PI/7+.2;P.put(tube([(math.cos(a)*9.6,-.9,math.sin(a)*9.6),(math.cos(a+.1)*10.6,-3,math.sin(a+.1)*10.6),(math.cos(a+.3)*9,-7,math.sin(a+.3)*9),(math.cos(a+.4)*11,-13,math.sin(a+.4)*11)],.45,T1,7))
    lampost(K.prop('lamp'),T(),2.3,T1,V);crates(K.prop('crates'),P1,'#4f9a48',T1)
    P=K.prop('bridge')
    for i in range(12):P.put(box(4,.16,1.15,P1 if i%2 else P2,.03),T(.05*(-1)**i,.3-.5*math.sin(i/11*PI),i*1.34+.6,ry=.03*(-1)**i))
    for s in(1,-1):P.put(tube([(s*2,1.6,0),(s*2,1.0,4),(s*2,.8,8),(s*2,1.0,12),(s*2,1.6,16)],.09,'#6a8a3a',5));[P.put(tube([(s*2,.3-.5*math.sin(i/11*PI),i*1.34+.6),(s*2,1.6-.8*math.sin(i/11*PI),i*1.34+.6)],.05,'#6a8a3a',4)) for i in range(0,12,2)]
    # giant tree, 10 high here
    def big(P,seed,h=10):
        rn=random.Random(seed);n=12;rows=[]
        for y,r in((-.2,1.35),(.35,.95),(1.1,.62),(2.6,.44),(5,.36),(7.4,.3),(8.6,.2)):rows.append([(math.cos(i/n*2*PI)*r*(1+(.42 if y<.6 else .14)*math.sin(i/n*2*PI*4+seed))+.14*math.sin(y*.8+seed),y,math.sin(i/n*2*PI)*r*(1+(.42 if y<.6 else .14)*math.sin(i/n*2*PI*4+seed))) for i in range(n)])
        P.put(fromfn(rows,T1,paint=lambda c,q:T1 if nz(c.x*3,c.y*.6,c.z*3,1,2)>0 else '#6f5238'),sharp=40)
        for i in range(4):
            a=i*1.57+seed;P.put(tube([(math.cos(a)*.25,5.4+i*.5,math.sin(a)*.25),(math.cos(a)*1.2,6.6+i*.4,math.sin(a)*1.2),(math.cos(a)*2.1,7.4+i*.3,math.sin(a)*2.1)],.15,T1,6))
            P.put(blob(1.45,G,seed*5+i,(1.15,.62,1.15),2,.24),T(math.cos(a)*2.1,7.9+i*.3,math.sin(a)*2.1),sharp=25)
        P.put(blob(2.0,G,seed*5+9,(1.1,.6,1.1),2,.24),T(0,9.7,0),sharp=25)
        for i in range(5):a=i*1.3+seed;P.put(tube([(math.cos(a)*2,7.3,math.sin(a)*2),(math.cos(a)*2.05,5.6-rn.random(),math.sin(a)*2.05)],.035,'#6fb851',4));
    big(K.prop('treeA'),1);big(K.prop('treeB'),4)
    # light version for the edge of the forest
    P=K.prop('treeC');P.put(spin([(.9,-.2),(.5,.8),(.34,3),(.26,8)],T1,7,caps=False));
    for i in range(3):P.put(blob(1.9-.3*i,G,40+i,(1.1,.62,1.1),1,.24),T(math.cos(i*2.2)*(1.3 if i<2 else 0),7.4+i*1.0,math.sin(i*2.2)*(1.3 if i<2 else 0)),sharp=25)
    def shroom(P,h,c,dot):
        P.put(spin([(h*.16,-.1),(h*.1,h*.12),(h*.075,h*.5),(h*.1,h*.84)],'#d8f0e8',12,caps=False),T(rz=.03),sharp=60)
        P.put(spin([(h*.1,h*.8),(h*.4,h*.8),(h*.45,h*.76)],'#bfe8ff',18,caps=False),sharp=60);P.put(spin([(h*.45,h*.76),(h*.44,h*.86),(h*.34,h*1.0),(h*.18,h*1.09),(0,h*1.12)],c,18,caps=False),sharp=60)
        for i in range(18):P.put(box(.03*h/4,.05*h/4,h*.3,'#8fd0e0',0),T(ry=i*PI/9)@T(0,h*.79,h*.26))
        for i,(a,q) in enumerate(((.4,.22),(1.7,.32),(2.9,.2),(4.1,.33),(5.3,.26))):P.put(ball(h*.05,dot,7,4),T(math.cos(a)*h*q,h*(1.115-.9*q*q*1.5),math.sin(a)*h*q,s=(1,.5,1)))
    shroom(K.prop('shroomA'),5,'#2a8ad8|l','#bfe8ff|l');shroom(K.prop('shroomB'),4,'#8a4ae0|l','#ffd0ff|l');shroom(K.prop('shroomC'),3,'#20b8a8|l','#d0fff0|l')
    P=K.prop('house');h=9
    P.put(spin([(2.2,-.3),(1.4,1),(1.05,4),(1.0,h),(2.4,h+.3)],T1,12,caps=False),sharp=40);P.put(spin([(1.4,h-.8),(4.7,h-.2),(4.9,h),(4.9,h+.35),(0,h+.35)],P2,20,cols=[T1,T2,P1,P1],caps=False),sharp=25)
    for i in range(5):P.put(tube([(math.cos(i*1.257)*1,h-3,math.sin(i*1.257)*1),(math.cos(i*1.257)*4.2,h-.3,math.sin(i*1.257)*4.2)],.16,T1,6))
    w=around([(h+.35,3.05),(h+3.2,3.0)],'#d8b07a',24,hs=[h+1.3,h+2.5])
    for i in(1,5,9,14,18,22):
        x=w.sel(i/24,(i+1)/24,h+1.3,h+2.5);w.inset(w.inset(x,.1),.06,-.15,col=L,rim=T1)
    P.put(w,sharp=30);P.put(spin([(4.5,h+2.9),(4.6,h+3.1),(3.1,h+4.6),(1.4,h+6),(.3,h+7.4),(0,h+7.5)],'#4f8a40',14,cols=['#2f6a44','#4f8a40','#6aa84a','#4f8a40','#6aa84a'],caps=False),sharp=20)
    for i in range(14):
        a=i*2*PI/14
        if i!=3:P.put(tube([(math.cos(a)*4.6,h+.3,math.sin(a)*4.6),(math.cos(a)*4.6,h+1.3,math.sin(a)*4.6)],.07,T1,4))
    P.put(torus(4.6,.08,T1,24,4),T(0,h+1.3,0,rx=PI/2));P.put(tube([(1.8,h+4.8,1),(1.9,h+7,1)],.25,T2,6))
    for i in range(22):a=i*.42;P.put(box(1.3,.12,.5,P1,0),T(ry=-a)@T(1.75,i*h/22+.3,0))
    P.put(ball(.3,V,7,5),T(3.9,h-1,2));P.put(tube([(3.9,h-.8,2),(3.9,h,2)],.03,T1,3))
    P=K.prop('fern')
    for i in range(7):
        a=i*2*PI/7;l=1.5+.3*(i%2);c='#4f9a48' if i%2 else '#6fb851'
        rows=[[(math.cos(a)*l*t-math.sin(a)*q,.1+1.5*t-1.35*t*t,math.sin(a)*l*t+math.cos(a)*q) for q in(-.3*math.sin(PI*min(1,t+.12)),0,.3*math.sin(PI*min(1,t+.12)))] for t in(0,.4,.75,1)];P.put(fromfn(rows,c,wrap=False),sharp=40);P.put(fromfn([[(x,y-.02,z) for x,y,z in reversed(q)] for q in rows],'#2f7a50',wrap=False),sharp=40)
    P=K.prop('stone');P.put(rock(1.5,'#6a7a5a',3,(1.2,.8,1),2,.4,lambda c,n:'#7fae5a' if n.y>.45 else '#66705c'),T(0,.4,0),sharp=20);P.put(rock(.8,'#66705c',7,(1,.8,1.1),1,.4),T(1.8,.1,.5),sharp=20);[P.put(spin([(.06,0),(.05,.5),(.22,.5),(.1,.68),(0,.7)],V if i%2 else U,6),T(-1.2+i*.35,0,1.3+.2*(i%2))) for i in range(4)]
    P=K.prop('arch');P.put(tube([(math.cos(t)*6*(1+.08*math.sin(t*4)),math.sin(t)*7-.5,.8*math.sin(t*2)) for t in[PI*i/12 for i in range(13)]],.8,T1,9),sharp=40)
    for i in range(7):t=PI*(i+1)/8;P.put(blob(1.0,G,60+i,(1.2,.6,1.1),1,.25),T(math.cos(t)*6,math.sin(t)*7,.4),sharp=25);P.put(tube([(math.cos(t)*6,math.sin(t)*7-.4,.3),(math.cos(t)*6,math.sin(t)*7-2-(i%3)*.6,.4)],.04,'#6fb851',4));P.put(ball(.16,V if i%2 else U,6,4),T(math.cos(t)*6,math.sin(t)*7-2.1-(i%3)*.6,.4))
    return K
def neonix():
    K=Kit('neonix');A,B_,D='#3a3f58','#1c2032','#262a3c';C1,C2,C3,C4='#36e0ff|l','#ff4fb0|l','#9a6bff|l','#ffc860|l';WY,WB,WP='#6a5a34|l','#3f6a86|l','#6a4a70|l'
    P=K.prop('pad');pad(P,48,A,B_,'#36e0ff|l','#ff4fb0|l',C1,'#565e7c');P.put(box(23,1.2,23,D,.3),T(0,-1.0,0));P.put(box(21,8,21,B_,.2),T(0,-5.4,0))
    for q in range(4):
        X=T(ry=q*PI/2);P.put(box(21,.22,.22,C2 if q%2 else C1,0),X@T(0,-.75,11.6));P.put(box(1.4,4,.7,A,.1),X@T(6,-3.4,10.7));P.put(box(1.4,4,.7,A,.1),X@T(-6,-3.4,10.7))
        for i in range(5):P.put(box(8.6,.4,.2,WB if i%2 else WY,0),X@T(0,-2-i*1.2,10.55))
        P.put(box(1.6,1.6,1.6,A,.15),X@T(10.4,.3,10.4));P.put(spin([(.12,1.1),(.1,4),(0,4)],A,5),X@T(10.4,0,10.4));P.put(ball(.22,C2,6,4),X@T(10.4,4.1,10.4))
    lampost(K.prop('lamp'),T(),2.6,'#565e7c',C1);crates(K.prop('crates'),A,'#565e7c','#565e7c')
    # towers: a tenth of the real height; top at 10, windows sunk in
    def tower(P,seed,n,w,col,edge,taper=1,steps=()):
        rn=random.Random(seed);H=10;f=lambda y:w*(1-(1-taper)*y/H);lev=[];y=1.2
        while y<H-.5:lev.append((y,y+rn.choice((.16,.22,.3))));y+=rn.choice((.55,.7,.85))
        pr=[(-.3,w),(0,w)]
        for a,q in steps:pr+=[(a,pr[-1][1]),(a+.06,q)]
        pr+=[(H-.02,pr[-1][1]*taper)];m=n*4 if n<9 else n;ry=PI/n if n<9 else 0
        rows=[];us=[]
        def ringp(r):
            if n>8:return [(math.cos(i/m*2*PI)*r,math.sin(i/m*2*PI)*r) for i in range(m)]
            o=[]
            for s in range(n):
                a,b=ry+s*2*PI/n,ry+(s+1)*2*PI/n
                for j in range(4):
                    t=(0,.18,.5,.82)[j];o.append(((math.cos(a)*(1-t)+math.cos(b)*t)*r,(math.sin(a)*(1-t)+math.sin(b)*t)*r))
            return o
        ys=sorted({round(v,3) for v in [p[0] for p in pr]+[v for l in lev for v in l]});rad=pchip_l(pr)
        pc=sgkit.Piece();pc.grid([[(x,y,z) for x,z in ringp(rad(y))] for y in ys],[i/m for i in range(m)],ys,col,caps=False)
        for i,(a,b) in enumerate(lev):
            row=pc.sel(-1,2,a,b);cs=rn.choice((WY,WY,WB,WP,edge))
            if n>8:
                if rn.random()<.75:pc.inset(row,.02,-.04,col=cs)
            else:
                for s in range(n):
                    q=[f_ for f_ in row if s/n<=f_[pc.U]<(s+1)/n and .02<(f_[pc.U]*n-s)<.97]
                    q=[f_ for f_ in q if (f_[pc.U]*n-s)>.16 and (f_[pc.U]*n-s)<.86]
                    if q and rn.random()<.8:
                        k=rn.randrange(0,2);pc.inset(q[k:] if rn.random()<.5 else q,.02,-.04,col=cs)
        P.put(pc,sharp=25);r=rad(H-.05)
        P.put(spin([(r*1.04,H-.05),(r*1.06,H+.12),(r*.94,H+.14),(r*.92,H+.02),(0,H+.02)],D,n if n<9 else 20,cols=[edge,A,A,D],ry=-ry if n<9 else 0,caps=False),sharp=25)
        for s in range(n if n<9 else 0):
            a=ry+s*2*PI/n
            if s%2==0:P.put(tube([(math.cos(a)*rad(y)*1.01,y,math.sin(a)*rad(y)*1.01) for y in(0,3,6,9.95)],.035,edge,4))
        return r
    def pchip_l(pr):
        def f(y):
            for (a,p),(b,q) in zip(pr,pr[1:]):
                if y<=b:return p+(q-p)*max(0,(y-a))/max(1e-6,b-a)
            return pr[-1][1]
        return f
    def roof(P,k,edge):
        if k==0:P.put(spin([(.12,10),(.08,11),(.03,12.4),(0,12.4)],'#8a90a8',6));P.put(ball(.09,'#ff4040|l',6,4),T(0,12.45,0));[P.put(box(.7-i*.15,.04,.04,'#8a90a8',0),T(0,11+i*.4,0)) for i in range(3)];P.put(box(.5,.3,.5,A,.04),T(.35,10.2,.2))
        if k==1:P.put(spin([(.62,10),(.6,10.25),(.5,10.55),(.28,10.8),(0,10.9)],'#3fc8f0|g',14));P.put(torus(.63,.05,edge,18,4),T(0,10.05,0,rx=PI/2))
        if k==2:P.put(box(1.2,.5,.8,A,.05),T(0,10.3,0));P.put(box(1.4,.9,.08,B_,.02),T(0,11.1,0));P.put(box(1.3,.12,.1,edge,0),T(0,11.35,0));P.put(box(1.3,.12,.1,C4,0),T(0,11.05,0));P.put(box(.8,.12,.1,edge,0),T(-.2,10.8,0))
        if k==3:P.put(spin([(.5,10),(.55,10.1),(.4,10.4),(.1,11.6),(0,11.7)],edge,4,cols=[A,A,edge,edge]));
    tower(K.prop('towerA'),1,4,1.0,'#232740',C1);roof(K.prop('towerA2'),0,C1) if 0 else None
    P=K.prop('towerB');tower(P,2,18,.78,'#2c2f4a',C2);roof(P,1,C2)
    P=K.prop('towerC');tower(P,3,4,1.0,'#1d2236',C3,.8,((4,.84),(7.4,.66)));roof(P,0,C3)
    P=K.prop('towerD');tower(P,5,6,.85,'#2a2540',C4,.92,((6,.7),));roof(P,2,C2)
    P=K.prop('towerE');tower(P,7,4,.95,'#22304a',C1,.62);roof(P,3,C1)
    P=K.prop('sign');P.put(box(6,3.4,.4,D,.08));P.put(box(6.2,.14,.5,C2,0),T(0,1.75,0));P.put(box(6.2,.14,.5,C2,0),T(0,-1.75,0));
    for s in(0,PI):
        P.put(prism([(-2.4,-.9),(-1.6,-.9),(-.9,.1),(-.9,-.9),(-.3,-.9),(-.3,.9),(-1.0,.9),(-1.8,-.2),(-1.8,.9),(-2.4,.9)],.08,C1),T(ry=s)@T(0,0,.2,rx=PI/2)@T(rx=PI));P.put(spin([(.8,0),(.8,.08),(.45,.08),(.45,0)],C4,14,caps=False),T(ry=s)@T(1.4,0,.2,rx=PI/2))
    P=K.prop('car');h=loft([dict(z=-1.6,w=.4,t=.08,b=.2,e=3),dict(z=-1,w=.75,t=.2,b=.28,e=3),dict(z=.8,w=.8,t=.3,b=.3,e=3),dict(z=1.6,w=.65,t=.25,b=.2,e=3)],'#c84a8a',n=16,rows=6);P.put(h);P.put(loft([dict(z=-.7,w=.3,t=.08,b=.05,y=.2,e=2.4),dict(z=-.1,w=.55,t=.42,b=.05,y=.2,e=2.4),dict(z=.9,w=.45,t=.3,b=.05,y=.25,e=2.4)],'#8fdcff|g',n=12,rows=5));P.put(box(1.1,.1,.08,C4,0),T(0,.02,-1.55));P.put(box(1.2,.1,.08,'#ff4040|l',0),T(0,.05,1.62));[P.put(box(.12,.08,2,C1,0),T(s*.7,-.3,0)) for s in(1,-1)]
    P=K.prop('bridge');P.put(box(4.4,.5,16,A,.08),T(0,-.3,8));P.put(box(3.6,.06,15.8,B_,0),T(0,-.03,8))
    for s in(1,-1):P.put(box(.14,.14,16,C1 if s>0 else C2,0),T(s*2.2,.05,8));P.put(box(.1,.1,16,'#565e7c',0),T(s*2.1,1.1,8));[P.put(box(.1,1.1,.1,'#565e7c',0),T(s*2.1,.5,1+i*2)) for i in range(8)]
    for i in range(3):P.put(box(4,.3,.4,D,.03),T(0,-.7,3+i*5))
    return K
def crystara():
    K=Kit('crystara');A,F_,W='#4a3560','#cdb4e0','#e8dcf4';C=['#59d8f0|g','#a8f4ff|g','#7fb0f4|g'];Pk=['#f07ad0|g','#ffb4ea|g','#c86af0|g'];L='#ff9ae8|l';L2='#59f0ff|l'
    common(K,A,F_,'#59f0ff','#ff7ad8',L,'#6a5082',6,(W,'#8a5ab0'),(F_,A,'#59f0ff'),A,'#b49ad0')
    P=K.prop('moat');P.put(spin([(14,-.5),(13.6,.3),(12.9,.4),(12.5,.15),(11.6,.12)],A,6,ry=PI/6,cols=['#5a4272','#9a78b0','#5a4272','#59d8f0|g'],caps=False),sharp=20)
    for i in range(6):gem(P,math.cos(i*PI/3)*13.6,math.sin(i*PI/3)*13.6,2.0,C if i%2 else Pk,i,4,.24)
    def plat(seed,H):
        n=30;rows=[]
        for j,(r,y) in enumerate(((11,-.04),(9.6,.16),(9.9,.34),(8.8,.6),(8.6,.9),(7.6,.98),(4,1.02),(0,1.03))):rows.append([(math.cos(i/n*2*PI)*r*(1+.2*nz(math.cos(i/n*2*PI)*1.4+seed,math.sin(i/n*2*PI)*1.4,seed,1,3)*1.5+(.05 if (i+j)%2 else -.04)*(0<j<5)),y*H,math.sin(i/n*2*PI)*r*(1+.2*nz(math.cos(i/n*2*PI)*1.4+seed,math.sin(i/n*2*PI)*1.4,seed,1,3)*1.5+(.05 if (i+j)%2 else -.04)*(0<j<5))) for i in range(n)])
        return fromfn(rows,'#5a4272',paint=lambda c,q:'#b494c8' if q.y>.7 else ['#5a4272','#6d5088','#7f5f9a','#6d5088'][int(c.y/H*4)%4])
    P=K.prop('mesaA');P.put(plat(1,7),sharp=20);gem(P,0,0,9,C,4,6,.2);[v for v in()];P=K.prop('mesaB');P.put(plat(4,10),sharp=20)
    # clusters
    gem(K.prop('gemA'),0,0,9,C,2,8,.18);gem(K.prop('gemB'),0,0,7,Pk,6,8,.2);gem(K.prop('gemC'),0,0,3.4,C[:2]+Pk[:1],9,6,.28)
    K.prop('peak').put(hill(10,12,51,30,10,.8,lambda t:t**1.2,lambda c,n:'#c8a8dc' if n.y>.62 else '#7f5f9a' if c.y>3.5 else '#5a4272'),sharp=20)
    # geode house: rough shell, open, crystals inside
    P=K.prop('geode');n,k=22,9;rows=[]
    for j in range(k+1):
        b=j/k*PI*.5;rows.append([(math.cos(a)*6*math.cos(b)*(1+.12*nz(math.cos(a)*2,math.sin(a)*2,j*.4,1,3)),6.4*math.sin(b)-.1,math.sin(a)*6*math.cos(b)*(1+.12*nz(math.cos(a)*2,math.sin(a)*2,j*.4,1,3))) for a in[i/n*2*PI for i in range(n)]])
    sh=fromfn(rows,'#6d5088',paint=lambda c,q:'#8f6fac' if q.y>.8 else '#6d5088' if c.y>1.6 else '#5a4272');sh.bm.faces.ensure_lookup_table()
    f=[q for q in sh.bm.faces if q.calc_center_median().y<4.4 and abs(math.atan2(q.calc_center_median().x,q.calc_center_median().z))<.5];sh.inset(f,.3,.3,rim=W);sh.inset(f,.1,-1.0,col='#ff9ae8|l',rim='#e878e0')
    P.put(sh,sharp=24);
    for i,(a,q) in enumerate(((1.1,.5),(2.6,.62),(4.0,.55),(5.3,.6))):X=T(math.cos(a)*4.2,3.6,math.sin(a)*4.2,rx=math.sin(a)*.9,rz=-math.cos(a)*.9);P.put(spin([(.5,-.6),(.75,.4),(.7,2.4),(.3,3.4),(0,3.9)],C[i%3] if i%2 else Pk[i%3],6),X,sharp=20)
    doorway(P,6.3,1.2,2.8,W,A,L2,W);P.put(spin([(7.2,-.3),(6.9,.4),(6,.5)],W,14,caps=False),sharp=25)
    P=K.prop('spire');P.put(spin([(3,-.3),(2.7,.8),(1.6,1.4),(1.1,5),(1.3,11),(2.5,12.6),(2.6,13.2),(1.4,13.6)],W,8,cols=[A,'#8a5ab0',W,W,'#8a5ab0',A,W],caps=False),sharp=22)
    P.put(spin([(1.2,13.4),(1.9,16),(1.7,19),(.8,22),(0,23.4)],C[0],6,caps=False),sharp=20)
    for i in range(3):P.put(torus(2.7-i*.35,.1,L,18,4),T(0,15.4+i*2,0,rx=PI/2+.15*(i-1)));P.put(spin([(.3,0),(.42,.6),(0,2.2)],Pk[i],5),T(ry=i*2.1)@T(0,12.8,2.3,rx=.3))
    P=K.prop('arch');pts=[(math.cos(t)*7*(1+.05*math.sin(t*5)),math.sin(t)*9-.6,.5*math.sin(t*3)) for t in [PI*i/12 for i in range(13)]];a=tube(pts,1.4,'#6d5088',7)
    for v in a.bm.verts:v.co+=v.co.normalized()*nz(v.co.x,v.co.y,v.co.z,.35,3)*1.3
    P.put(a,sharp=20)
    for i in range(6):t=PI*(i+1)/7;P.put(spin([(.3,-.3),(.5,.6),(.25,1.9),(0,2.4)],(C+Pk)[i],6),T(math.cos(t)*8.2,math.sin(t)*10,0,rz=t-PI/2,rx=.3*(-1)**i),sharp=20)
    P=K.prop('stone');P.put(rock(1.5,'#6a5082',3,(1.2,.8,1),2,.4,lambda c,n:'#a888c0' if n.y>.5 else '#6a5082'),T(0,.4,0),sharp=20);P.put(rock(.8,'#5a4272',7,(1,.8,1.1),1,.4),T(1.8,.1,.5),sharp=20);P.put(spin([(.2,0),(.3,.5),(0,1.6)],C[1],5),T(1.0,.5,1.0,rx=.4))
    return K
KITS.update(verdia=verdia,neonix=neonix,crystara=crystara)
