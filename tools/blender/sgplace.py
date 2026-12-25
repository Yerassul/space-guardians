# places: many small things ("props") in one model with one picture; the game puts copies of them around
from sgfleet import *
import sgkit,random
from mathutils import noise,Vector
def FIN(th):return T(0,0,th/2)@Matrix(((1,0,0,0),(0,0,1,0),(0,-1,0,0),(0,0,0,1)))
def fin(pts,th,col,inset=None,d=-.15,c2=None):
    """plate standing on its edge: pts are (distance, height)"""
    p=prism(pts,th,col)
    if inset:
        for k in(1,2):p.inset(p.cap(k),inset,d,col=c2)
    return p
class Kit:
    def __init__(s,name):s.M=Model(name);s.off={};s.n=0
    def prop(s,name,up=0):
        i=s.n;s.n+=1;o=Vector(((i%4)*90,up,(i//4)*90));s.off[name]=o;B=Matrix.Translation(o)
        class P:pass
        P.put=staticmethod(lambda pc,m=None,side=False,sharp=40,**k:s._put(pc,name,o,m,side,sharp))
        return P
    def _put(s,pc,name,o,m,side,sharp):
        m=m if m is not None else T()
        if side:
            for c in ([Matrix.Diagonal((-1,1,1,1))] if side is True else []):pass
        return s.M.put(pc,name,Matrix.Translation(o)@m,side=side,line=False,sharp=sharp)
    def done(s,size=1024,samples=16,ground=0,**k):
        M=s.M;sgkit.finish(M);dt=sgkit.bake(M,size=size,samples=samples,ground=ground,**k);me=M.all.data;at=me.attributes['part'];seen=set()
        for f in me.polygons:
            o=s.off[M.parts[at.data[f.index].value][0]]
            for v in f.vertices:
                if v not in seen:seen.add(v);me.vertices[v].co-=o
        P=sgkit.pack(M);P['bake']=dt;return P
def fromfn(rows,col,wrap=True,caps=False,paint=None):
    """grid of points; paint(centre, normal) gives the colour of a face"""
    pc=sgkit.Piece();bm=pc.bm;R=[[bm.verts.new(p) for p in r] for r in rows];n=len(rows[0]);k=pc.ci(col)
    for j in range(len(R)-1):
        for i in range(n if wrap else n-1):
            q=(i+1)%n
            try:f=bm.faces.new([R[j][i],R[j][q],R[j+1][q],R[j+1][i]])
            except ValueError:continue
            f.material_index=k
    if caps:
        f=bm.faces.new(R[-1]);f.material_index=k
    bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-4)
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if paint:
        bm.normal_update()
        for f in bm.faces:
            c=paint(f.calc_center_median(),f.normal);f.material_index=pc.ci(c)
    return pc
def nz(x,y,z=0,f=1,o=4):return noise.fractal(Vector((x*f,y*f,z*f)),1.0,2.0,o)
def hill(R,H,seed=0,n=44,k=13,ridge=.5,prof=None,paint=None,col='#5f9150',wob=.18,sink=.4):
    """hill or mountain: R radius, H height, prof(t) 0 at the foot 1 at the top"""
    prof=prof or (lambda t:t**1.25);rows=[]
    for j in range(k+1):
        t=j/k;r=R*(1-t)**.92;row=[]
        for i in range(n):
            a=i/n*2*PI;c,s=math.cos(a),math.sin(a);w=1+wob*nz(c*1.3+seed*7.1,s*1.3,seed,1,3)*1.6
            x,z=c*r*w,s*r*w;q=noise.ridged_multi_fractal(Vector((x/R*2.2+seed*3.3,z/R*2.2,seed*1.7)),1.0,2.1,4,1.0,2.0)
            y=H*prof(t)*(1-ridge*.5+ridge*.5*min(q,2.2))+(H*.05*nz(x/R*5,z/R*5,seed) if 0<j<k else 0)-(sink if j==0 else 0)
            row.append((x,y,z))
        rows.append(row)
    return fromfn(rows,col,paint=paint)
def rock(r,col,seed=0,sq=(1,.8,1),sub=2,k=.35,paint=None,flat=True):
    pc=sgkit.Piece();bmesh.ops.create_icosphere(pc.bm,subdivisions=sub,radius=1);
    for v in pc.bm.verts:
        d=1+k*nz(v.co.x+seed*5.3,v.co.y-seed,v.co.z+seed*2.1,1.1,3)*1.5;v.co=Vector((v.co.x*d*sq[0],v.co.y*d*sq[1],v.co.z*d*sq[2]))*r
    pc.ci(col);pc.bm.normal_update()
    if paint:
        for f in pc.bm.faces:f.material_index=pc.ci(paint(f.calc_center_median(),f.normal))
    return pc
def blob(r,cols,seed,sq=(1,.8,1),sub=2,k=.3):
    """a clump of leaves: lighter where it looks up"""
    return rock(r,cols[0],seed,sq,sub,k,paint=lambda c,n:cols[2] if n.y>.62 else cols[1] if n.y>-.1 else cols[0])
def gem(P,x,z,h,cols,seed=0,n=7,spread=.16):
    rn=random.Random(seed)
    for i in range(n):
        a=i*2.4+rn.random();q=1 if i==0 else rn.uniform(.35,.72);r=h*spread*math.sqrt(i);H=h*q;w=h*.12*(.55+q*.5);t=.42*min(1,i*.6) if i else .04
        pr=[(w*.75,-.15*H*0-.3),(w,H*.12),(w*1.04,H*.62),(w*.55,H*.86),(0,H)]
        P.put(spin(pr,cols[i%len(cols)],6,ry=rn.random()*3,caps=False),T(x+math.cos(a)*r,0,z+math.sin(a)*r,rx=math.sin(a)*t,rz=-math.cos(a)*t),sharp=20)
def lampost(P,m,h,post,light,r=.12):
    P.put(tube([(0,0,0),(0,h,0)],r,post,6),m);P.put(box(r*6,r*1.4,r*6,post,.02),m@T(0,h,0));P.put(ball(r*2.4,light,8,6),m@T(0,h+r*2.6,0))
def pad(P,sides,rim,floor,mark,mid,light,metal='#46506a',lamps=16,grip='#8a93a2'):
    """landing pad, top at .5: rim with lamps, rings, letter-free target, clamps and vents"""
    n=sides;ry=PI/n if n<9 else 0;big=1.34 if n==4 else 1
    P.put(spin([(a*big,b) for a,b in((12.4,-.6),(12.1,-.1),(11.4,.1),(11.1,.34),(10.7,.5),(10.1,.5),(10.0,.4),(9.75,.4),(9.65,.5),(9.0,.5))],rim,n,cols=[metal,metal,rim,rim,rim,metal,metal,metal,floor],ry=ry,caps=False),sharp=25)
    rr=[9.0,6.75,6.15,3.85,3.55,2.0,1.55];cc=[floor,mark,floor,mid,floor,mark,floor]
    P.put(spin([(9.0,.5)]+[(r,.5) for r in rr[1:]]+[(0,.5)],floor,max(n,40),cols=cc[:0]+[floor,mark,floor,mid,floor,mark,floor],caps=False)) if n>9 else P.put(spin([(9.0*big,.5),(8.9*big,.49),(0,.49)],floor,n,ry=ry,caps=False))
    if n<9:
        for r,w,c in((6.45,.3,mark),(3.7,.14,mid),(1.78,.2,mark)):P.put(spin([(r+w,.505),(r-w,.505)],c,n if r>5 else 32,ry=ry,caps=False))
    for i in range(8):
        X=T(ry=i*PI/4)
        P.put(box(.12,.03,2.0,metal,0),X@T(0,.505,8.0))
        if i%2:P.put(box(1.5,.05,.9,metal,.02),X@T(0,.51,7.9));[P.put(box(1.3,.05,.06,grip,0),X@T(0,.54,7.62+j*.14)) for j in range(5)]
        else:
            P.put(prism([(-.55,0),(.55,0),(0,1.0)],.02,mark),X@T(0,.505,7.0))
            P.put(box(1.0,.5,1.5,metal,.08),X@T(0,.62,10.6));P.put(box(.5,.22,.9,grip,.04),X@T(0,.95,10.3))
    for i in range(lamps):
        a=(i+.5)/lamps*2*PI;R=10.42 if n!=4 else 9.86/max(abs(math.cos(a)),abs(math.sin(a)));P.put(spin([(.26,.42),(.22,.62),(.14,.7),(0,.72)],light,7,cols=[metal,light,light]),T(math.cos(a)*R,0,math.sin(a)*R))
