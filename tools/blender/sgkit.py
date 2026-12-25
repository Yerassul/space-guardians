# Space Guardians model kit. Meshes use the game's axes: x right, y up, -z forward. The root empty turns them upright in Blender.
import bpy,bmesh,math,base64,os,tempfile,time
import numpy as np
from mathutils import Vector,Matrix
PI=math.pi
def scene(name):
    s=bpy.data.scenes.get(name) or bpy.data.scenes.new(name)
    return s
def clear(s):
    for o in list(s.collection.all_objects):
        me=o.data;bpy.data.objects.remove(o,do_unlink=True)
        if isinstance(me,bpy.types.Mesh) and me.users==0: bpy.data.meshes.remove(me)
def T(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1):
    s=(s,s,s) if not hasattr(s,'__len__') else s
    return Matrix.Translation((x,y,z))@Matrix.Rotation(rx,4,'X')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rz,4,'Z')@Matrix.Diagonal((*s,1))
def pchip(xs,ys):
    xs=np.array(xs,float);ys=np.array(ys,float);h=np.diff(xs);d=np.diff(ys)/h;n=len(xs);m=np.zeros(n)
    for i in range(1,n-1):
        if d[i-1]*d[i]>0:
            a=2*h[i]+h[i-1];b=h[i]+2*h[i-1];m[i]=(a+b)/(a/d[i-1]+b/d[i])
    m[0]=d[0];m[-1]=d[-1]
    def f(x):
        i=int(np.clip(np.searchsorted(xs,x)-1,0,n-2));t=(x-xs[i])/h[i];t2=t*t;t3=t2*t
        return float((2*t3-3*t2+1)*ys[i]+(t3-2*t2+t)*h[i]*m[i]+(-2*t3+3*t2)*ys[i+1]+(t3-t2)*h[i]*m[i+1])
    return f
spow=lambda v,e:math.copysign(abs(v)**(2/e),v)
def merge(base,cuts,gap):
    out=sorted(set(round(c,5) for c in cuts))
    for b in base:
        if all(abs(b-c)>gap for c in out): out.append(round(float(b),5))
    return sorted(out)
class Piece:
    """a mesh being made; faces remember where they lie: u around, v along"""
    def __init__(s): s.bm=bmesh.new();s.U=s.bm.faces.layers.float.new('u');s.V=s.bm.faces.layers.float.new('v');s.K=s.bm.faces.layers.int.new('k');s.cols=[]
    def ci(s,c):
        if c not in s.cols: s.cols.append(c)
        return s.cols.index(c)
    def grid(s,rows,us,vs,col,caps=True):
        bm=s.bm;n=len(us);R=[[bm.verts.new(p) for p in r] for r in rows];k=s.ci(col)
        for j in range(len(R)-1):
            for i in range(n):
                q=(i+1)%n;vv=[R[j][i],R[j][q],R[j+1][q],R[j+1][i]]
                try:f=bm.faces.new(vv)
                except ValueError: continue
                f[s.U]=(us[i]+(us[q] if q else 1))/2;f[s.V]=(vs[j]+vs[j+1])/2;f.material_index=k
        if caps:
            for j,K in((0,1),(-1,2)):
                f=bm.faces.new(R[j]);f[s.U]=-1;f[s.V]=-1;f[s.K]=K;f.material_index=k
        bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return s
    def sel(s,u0,u1,v0,v1,both=False):
        return [f for f in s.bm.faces if f[s.K]==0 and v0<f[s.V]<v1 and (u0<f[s.U]<u1 or both and u0<1-f[s.U]<u1)]
    def cap(s,k): return [f for f in s.bm.faces if f[s.K]==k]
    def paint(s,faces,col):
        k=s.ci(col)
        for f in faces:f.material_index=k
        return s
    def inset(s,faces,w,d=0,col=None,rim=None):
        """push a field in (d<0) or out (d>0); w is the width of its slope"""
        if not faces: raise ValueError('no faces')
        r=bmesh.ops.inset_region(s.bm,faces=faces,thickness=w,depth=d,use_even_offset=True,use_boundary=True)
        if col:s.paint(faces,col)
        if rim:s.paint(r['faces'],rim)
        return faces
    def groove(s,faces,w=.012,d=.014,rim=None): s.inset(faces,w,-d,rim=rim);s.inset(faces,w,d,rim=rim);return faces
class Model:
    def __init__(s,name):
        s.scene=scene(name);clear(s.scene);s.name=name;s.items=[];s.root=bpy.data.objects.new(name+' root',None);s.root.rotation_euler=(PI/2,0,0);s.scene.collection.objects.link(s.root)
    def put(s,pc,part,m=None,side=False,line=True,sharp=50,bev=0):
        bm=pc.bm
        if m is not None:
            bm.transform(m)
            if m.determinant()<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
        if bev:
            bm.normal_update();E=[e for e in bm.edges if e.is_manifold and e.calc_face_angle(0)>.7]
            bmesh.ops.bevel(bm,geom=E,offset=bev,segments=1,affect='EDGES',profile=.5,clamp_overlap=True)
        bm.normal_update();a=math.radians(sharp)
        for f in bm.faces:f.smooth=True
        for e in bm.edges:e.smooth=not(e.is_manifold and e.calc_face_angle(0)>a) if e.is_manifold else False
        me=bpy.data.meshes.new(part);bm.to_mesh(me);bm.free()
        for c in pc.cols:me.materials.append(mat(c))
        o=bpy.data.objects.new(part,me);s.scene.collection.objects.link(o);o.parent=s.root;s.items.append((o,part,side,line));return o
def mat(c):
    n='sg '+c;m=bpy.data.materials.get(n)
    if m:return m
    m=bpy.data.materials.new(n);h=c.split('|')[0]
    if h[0]=='#':
        r=[(int(h[i:i+2],16)/255)**2.2 for i in(1,3,5)]
    else:r=(.8,.9,1)
    m.diffuse_color=(*r,1);m.use_nodes=True;b=m.node_tree.nodes.get('Principled BSDF')
    if b:
        b.inputs['Base Color'].default_value=(*r,1);b.inputs['Roughness'].default_value=.4
        if '|m' in c:b.inputs['Metallic'].default_value=.7
        if '|g' in c:b.inputs['Roughness'].default_value=.06
        if '|l' in c or h[0]!='#':b.inputs['Emission Color'].default_value=(*r,1);b.inputs['Emission Strength'].default_value=4
    return m
# ---- shapes ----
def loft(secs,col,us=None,n=32,cuts=(),zs=(),rows=24,gap=.5):
    """hull along z. secs: dict z,w,t,b,y,x,e. cuts: extra lines around (mirrored), zs: extra lines along"""
    secs=[{'x':0,'y':0,'e':2.2,**q} for q in secs];Z=[q['z'] for q in secs];F={k:pchip(Z,[q[k] for q in secs]) for k in'xywtbe'}
    U=merge([i/n for i in range(n)],[c%1 for c in cuts]+[(1-c)%1 for c in cuts],gap/n);step=(Z[-1]-Z[0])/rows
    V=merge(list(np.linspace(Z[0],Z[-1],rows+1)),[Z[0],Z[-1]]+list(zs)+[z for z in Z if any(abs(z-e)<1.2*step for e in(Z[0],Z[-1]))],gap*step);R=[]
    for z in V:
        q={k:F[k](z) for k in F};r=[]
        for u in U:
            a=-PI/2+u*2*PI;c=math.cos(a);h=math.sin(a);r.append((q['x']+max(.002,q['w'])*spow(c,q['e']),q['y']+(q['t'] if h>0 else q['b'])*spow(h,q['e']),z))
        R.append(r)
    return Piece().grid(R,U,V,col)
def wing(secs,col,cuts=(),xs=(),n=10,rows=8,blunt=.012):
    """wing along x. secs: x,y,le,te,th. u .5 is the leading edge, top side c -> .5+c/2"""
    X=[q['x'] for q in secs];F={k:pchip(X,[q[k] for q in secs]) for k in('y','le','te','th')}
    cs=[0,.03,.09]+[i/n for i in range(1,n)]+[1];C=merge(cs,cuts,.028);U=[(1-c)/2 for c in reversed(C)]+[.5+c/2 for c in C[1:]]
    step=(X[-1]-X[0])/rows;V=merge(list(np.linspace(X[0],X[-1],rows+1)),[X[0],X[-1]]+list(xs),.45*step);R=[]
    for x in V:
        r=[]
        for u in U:
            top=u>.5;c=(u-.5)*2 if top else 1-2*u;h=F['th'](x)*(max(0,math.sin(PI*c**.7))**.75)*.5+blunt*min(1,c*12)*.5
            r.append((x,F['y'](x)+(h if top else -h),F['le'](x)+(F['te'](x)-F['le'](x))*c))
        R.append(r)
    return Piece().grid(R,U,V,col)
def lathe(pr,col,n=28,cols=None,caps=True):
    """profile of (radius, z); cols: a colour for each stretch"""
    p=Piece();bm=p.bm;R=[]
    for r,z in pr:R.append([bm.verts.new((r*math.cos(a),r*math.sin(a),z)) for a in np.linspace(0,2*PI,n,endpoint=False)] if r>1e-4 else [bm.verts.new((0,0,z))])
    for j in range(len(R)-1):
        k=p.ci(cols[j] if cols else col);A,B=R[j],R[j+1]
        for i in range(n):
            q=(i+1)%n;vv=[A[i%len(A)],A[q%len(A)],B[q%len(B)],B[i%len(B)]];w=[]
            for v in vv:
                if v not in w:w.append(v)
            if len(w)>2:
                f=bm.faces.new(w);f.material_index=k;f[p.U]=(i+.5)/n;f[p.V]=j+.5
    if caps:
        for j in(0,-1):
            if len(R[j])>1:f=bm.faces.new(R[j]);f.material_index=p.ci(col if not cols else cols[j]);f[p.K]=1 if j==0 else 2
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return p
def box(a,b,c,col,r=.03,seg=1,taper=None):
    p=Piece();bm=p.bm;bmesh.ops.create_cube(bm,size=1);k=p.ci(col)
    for v in bm.verts:
        t=taper[0 if v.co.z<0 else 1] if taper else (1,1)
        v.co=Vector((v.co.x*a*t[0],v.co.y*b*t[1],v.co.z*c))
    if r:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(r,min(a,b,c)*.45),segments=seg,affect='EDGES',profile=.5)
    for f in bm.faces:f.material_index=k
    return p
def prism(pts,h,col,r=0,seg=1):
    """flat outline (x,z) with height h"""
    p=Piece();bm=p.bm;lo=[bm.verts.new((x,0,z)) for x,z in pts];hi=[bm.verts.new((x,h,z)) for x,z in pts];n=len(pts);p.ci(col)
    a=bm.faces.new(lo);b=bm.faces.new(hi);a[p.K]=1;b[p.K]=2
    for i in range(n):f=bm.faces.new((lo[i],lo[(i+1)%n],hi[(i+1)%n],hi[i]));f[p.U]=(i+.5)/n
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
    if r:bmesh.ops.bevel(bm,geom=[e for e in b.edges],offset=r,segments=seg,affect='EDGES',profile=.5)
    return p
def tube(path,r,col,n=8):
    p=Piece();P=[Vector(q) for q in path];R=[]
    for i,q in enumerate(P):
        d=(P[min(i+1,len(P)-1)]-P[max(i-1,0)]).normalized();a=d.cross(Vector((0,1,0)) if abs(d.y)<.9 else Vector((1,0,0))).normalized();b=d.cross(a);R.append([q+a*math.cos(t)*r+b*math.sin(t)*r for t in np.linspace(0,2*PI,n,endpoint=False)])
    return p.grid(R,[i/n for i in range(n)],list(range(len(P))),col)
def torus(R0,r,col,n=32,m=8,arc=2*PI):
    p=Piece();bm=p.bm;full=arc>6.28;N=n if full else n+1;p.ci(col)
    A=[[bm.verts.new(((R0+r*math.cos(b))*math.cos(a),(R0+r*math.cos(b))*math.sin(a),r*math.sin(b))) for b in np.linspace(0,2*PI,m,endpoint=False)] for a in [arc*i/n for i in range(N)]]
    for i in range(n):
        for j in range(m):bm.faces.new((A[i][j],A[(i+1)%N][j],A[(i+1)%N][(j+1)%m],A[i][(j+1)%m]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces);return p
def ball(r,col,u=14,v=9):
    p=Piece();bmesh.ops.create_uvsphere(p.bm,u_segments=u,v_segments=v,radius=r);p.ci(col);return p
def text(s,h,col,d=.01):
    cu=bpy.data.curves.new('t','FONT');cu.body=s;cu.size=h;cu.align_x='CENTER';cu.align_y='CENTER';cu.resolution_u=2;cu.extrude=d;o=bpy.data.objects.new('t',cu);me=bpy.data.meshes.new_from_object(o)
    p=Piece();p.bm.free();p.bm=bmesh.new();p.bm.from_mesh(me);p.U=p.bm.faces.layers.float.new('u');p.V=p.bm.faces.layers.float.new('v');p.K=p.bm.faces.layers.int.new('k');p.ci(col)
    for f in p.bm.faces:f.material_index=0
    bpy.data.objects.remove(o);bpy.data.curves.remove(cu);bpy.data.meshes.remove(me);return p
# ---- one mesh, unwrap, bake, pack ----
def finish(M,margin=.004):
    """joins the pieces, keeps part, side and outline as face numbers, unwraps"""
    s=M.scene;parts=[];mats=[]
    V=[];L=[];FS=[];FM=[];FP=[];SH=[]
    bm=bmesh.new();lp=bm.faces.layers.int.new('part')
    for o,part,side,line in M.items:
        key=(part,side,line)
        if key not in parts:parts.append(key)
        pi=parts.index(key);me=o.data;tmp=bmesh.new();tmp.from_mesh(me);mi=[]
        for m in me.materials:
            if m.name not in mats:mats.append(m.name)
            mi.append(mats.index(m.name))
        vm={v:bm.verts.new(v.co) for v in tmp.verts}
        for f in tmp.faces:
            try:g=bm.faces.new([vm[v] for v in f.verts])
            except ValueError:continue
            g.material_index=mi[f.material_index];g.smooth=True;g[lp]=pi
            for a,b in zip(f.edges,g.edges):pass
        em={}
        for e in tmp.edges:
            if not e.smooth:
                x=bm.edges.get((vm[e.verts[0]],vm[e.verts[1]]))
                if x:x.smooth=False
        tmp.free()
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4])
    me=bpy.data.meshes.new(M.name+' all');bm.to_mesh(me);bm.free()
    for m in mats:me.materials.append(bpy.data.materials[m])
    for o in M.items:o[0].hide_render=True;o[0].hide_viewport=True
    A=bpy.data.objects.new(M.name+' all',me);s.collection.objects.link(A);A.parent=M.root;M.all=A;M.parts=parts;M.mats=mats
    w=A.modifiers.new('wn','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=50
    me.uv_layers.new(name='uv')
    win=bpy.context.window;old=win.scene;win.scene=s;vl=s.view_layers[0];vl.update()
    for o in s.objects:
        if o.name in vl.objects:o.select_set(False)
    A.select_set(True);vl.objects.active=A
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(60),island_margin=margin,area_weight=.3,correct_aspect=True,scale_to_bounds=False)
    bpy.ops.object.mode_set(mode='OBJECT')
    # the other side, only there to cast shade
    pa=me.attributes['part'].data;keep=[p.index for p in me.polygons if parts[pa[p.index].value][1]]
    b2=bmesh.new();b2.from_mesh(me);b2.faces.ensure_lookup_table();ks=set(keep);bmesh.ops.delete(b2,geom=[f for f in b2.faces if f.index not in ks],context='FACES')
    m2=bpy.data.meshes.new(M.name+' twin');b3=bmesh.new()
    for i,X in enumerate((Matrix.Diagonal((-1,1,1,1)),Matrix.Rotation(PI/2,4,'Y'),Matrix.Rotation(PI,4,'Y'),Matrix.Rotation(-PI/2,4,'Y'))):
        c=b2.copy();la=c.faces.layers.int['part'];bmesh.ops.delete(c,geom=[f for f in c.faces if (parts[f[la]][1]==4)!=(i>0)],context='FACES');c.transform(X)
        if i==0:bmesh.ops.reverse_faces(c,faces=c.faces)
        q=bpy.data.meshes.new('q');c.to_mesh(q);c.free();b3.from_mesh(q);bpy.data.meshes.remove(q)
    b3.to_mesh(m2);b3.free();b2.free()
    for m in mats:m2.materials.append(bpy.data.materials[m])
    tw=bpy.data.objects.new(M.name+' twin',m2);s.collection.objects.link(tw);tw.parent=M.root;M.twin=tw
    me.calc_loop_triangles();return {'tris':len(me.loop_triangles),'parts':len(parts),'mats':mats}
def bake(M,size=1024,near=.22,far=1.6,edge=.02,samples=24,ground=None,a=(.42,.58),b=(.35,.65),gain=.32):
    s=M.scene;s.render.engine='CYCLES';s.cycles.samples=samples;s.cycles.use_denoising=False;s.cycles.device='CPU';s.render.bake.margin=8;s.render.bake.use_clear=True
    im=bpy.data.images.get(M.name+' shade')
    if im:bpy.data.images.remove(im)
    im=bpy.data.images.new(M.name+' shade',size,size,alpha=False,float_buffer=False)
    m=bpy.data.materials.get('sg-bake') or bpy.data.materials.new('sg-bake');m.use_nodes=True;t=m.node_tree;t.nodes.clear();N=t.nodes.new;K=t.links.new
    def ao(d):
        n=N('ShaderNodeAmbientOcclusion');n.samples=8;n.inputs['Distance'].default_value=d;return n.outputs['AO']
    def op(o,x,y=None,z=None):
        n=N('ShaderNodeMath');n.operation=o
        for i,q in enumerate((x,y,z)):
            if q is None:continue
            if isinstance(q,(int,float)):n.inputs[i].default_value=q
            else:K(q,n.inputs[i])
        return n.outputs[0]
    an,af=ao(near),ao(far);sh=op('MULTIPLY',op('MULTIPLY_ADD',an,a[1],a[0]),op('MULTIPLY_ADD',af,b[1],b[0]))
    bv=N('ShaderNodeBevel');bv.samples=6;bv.inputs['Radius'].default_value=edge;ge=N('ShaderNodeNewGeometry');dt=N('ShaderNodeVectorMath');dt.operation='DOT_PRODUCT';K(bv.outputs[0],dt.inputs[0]);K(ge.outputs['Normal'],dt.inputs[1])
    ed=op('MULTIPLY',op('MINIMUM',op('MULTIPLY',op('SUBTRACT',1,dt.outputs['Value']),5),1),op('POWER',an,3))
    val=op('MULTIPLY',sh,op('MULTIPLY_ADD',ed,gain,.78));e=N('ShaderNodeEmission');K(val,e.inputs['Color']);e.inputs['Strength'].default_value=1;o=N('ShaderNodeOutputMaterial');K(e.outputs[0],o.inputs['Surface'])
    im.colorspace_settings.name='sRGB';ti=N('ShaderNodeTexImage');ti.image=im;t.nodes.active=ti
    A=M.all;B=A.copy();B.data=A.data.copy();s.collection.objects.link(B);B.data.materials.clear();B.data.materials.append(m)
    B.data.polygons.foreach_set('material_index',[0]*len(B.data.polygons));A.hide_render=True;A.hide_viewport=True;gr=None
    if ground is not None:
        gm=bpy.data.meshes.new('gr');gm.from_pydata([(-200,ground,-200),(200,ground,-200),(200,ground,200),(-200,ground,200)],[],[(0,3,2,1)]);gr=bpy.data.objects.new('gr',gm);s.collection.objects.link(gr);gr.parent=M.root
    win=bpy.context.window;win.scene=s;vl=s.view_layers[0];vl.update()
    for q in vl.objects:q.select_set(False)
    B.select_set(True);vl.objects.active=B;t0=time.time();bpy.ops.object.bake(type='EMIT');dtm=time.time()-t0
    me=B.data;bpy.data.objects.remove(B);bpy.data.meshes.remove(me);A.hide_render=False;A.hide_viewport=False
    if gr:bpy.data.objects.remove(gr)
    M.shade=im;return round(dtm,1)
def b64(b):return base64.b64encode(b).decode()
def pack(M,quality=86):
    A=M.all;dg=bpy.context.evaluated_depsgraph_get();ev=A.evaluated_get(dg);me=ev.to_mesh();me.calc_loop_triangles();nt=len(me.loop_triangles);nl=len(me.loops)
    co=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',co);co=co.reshape(-1,3);lv=np.empty(nl,np.int32);me.loops.foreach_get('vertex_index',lv)
    no=np.empty(nl*3,np.float32);me.corner_normals.foreach_get('vector',no);no=no.reshape(-1,3);uv=np.empty(nl*2,np.float32);me.uv_layers[0].uv.foreach_get('vector',uv);uv=uv.reshape(-1,2)
    tl=np.empty(nt*3,np.int32);me.loop_triangles.foreach_get('loops',tl);tl=tl.reshape(-1,3);tp=np.empty(nt,np.int32);me.loop_triangles.foreach_get('polygon_index',tp)
    mi=np.empty(len(me.polygons),np.int32);me.polygons.foreach_get('material_index',mi);pa=np.empty(len(me.polygons),np.int32);me.attributes['part'].data.foreach_get('value',pa)
    scale=float(np.abs(co).max());out=b'';G=[];tris=0;verts=0
    for p in range(len(M.parts)):
        for m in range(len(M.mats)):
            q=tl[(pa[tp]==p)&(mi[tp]==m)]
            if not len(q):continue
            f=q.reshape(-1);P=np.round(co[lv[f]]/scale*32767).astype('<i2');Nn=np.round(np.clip(no[f],-1,1)*127).astype('i1');U=np.round(np.clip(uv[f],0,1)*65535).astype('<u2')
            row=np.concatenate([P.view(np.uint8).reshape(-1,6),Nn.view(np.uint8).reshape(-1,3),U.view(np.uint8).reshape(-1,4)],1);un,inv=np.unique(row,axis=0,return_inverse=True);inv=inv.reshape(-1)
            n=len(un);out+=un[:,0:6].tobytes()+un[:,6:9].tobytes()+un[:,9:13].tobytes()+inv.astype('<u2').tobytes();part,side,line=M.parts[p]
            assert n<65536;G.append([part,M.mats[m][3:],int(side),int(line),n,len(inv)]);k={0:1,1:2,4:4}[int(side)];tris+=len(q)*k;verts+=n*k
    ev.to_mesh_clear();r={'name':M.name,'scale':scale,'groups':G,'tris':tris,'verts':verts,'geo':b64(out)}
    if getattr(M,'shade',None):
        f=os.path.join(tempfile.gettempdir(),'sg_'+M.name+'.jpg');rs=M.scene.render.image_settings;rs.file_format='JPEG';rs.quality=quality;rs.color_mode='BW'
        M.shade.file_format='JPEG';M.shade.save_render(f,scene=M.scene) if False else M.shade.save(filepath=f,quality=quality);r['tex']=b64(open(f,'rb').read());os.remove(f)
    return r

def bvh(*objs):
    """the shape of finished pieces, to lay things on"""
    from mathutils.bvhtree import BVHTree
    b=bmesh.new()
    for o in objs:b.from_mesh(o.data)
    t=BVHTree.FromBMesh(b);b.free();return t
def lay(p,m,tree,d,off=.006):
    """moves every point of a flat sign along d until it lies on the surface"""
    p.bm.transform(m);d=Vector(d).normalized()
    for v in p.bm.verts:
        h=tree.ray_cast(v.co-d*2,d)
        if h[0]:v.co=h[0]-d*off
    return p
def around(prof,col,n=48,cuts=(),hs=()):
    """a round wall from a profile of (height, radius); u goes round, v is the height"""
    H=[p[0] for p in prof];F=pchip(H,[p[1] for p in prof]);U=merge([i/n for i in range(n)],cuts,.4/n);V=sorted(set(H)|set(hs));R=[[(F(h)*math.cos(u*2*PI),h,F(h)*math.sin(u*2*PI)) for u in U] for h in V];return Piece().grid(R,U,V,col)
def spin(prof,col,n=48,cols=None,ry=0,caps=True):
    """lathe standing up: profile of (radius, height)"""
    p=lathe([(r,-h) for r,h in prof],col,n,cols,caps);p.bm.transform(T(rx=PI/2)@T(rz=ry));return p
