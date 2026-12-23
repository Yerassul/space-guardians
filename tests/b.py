from PIL import Image,ImageFilter,ImageEnhance;import numpy as np,glob
U='/mnt/project-files/uploads/hearth/';A='/home/user/sg/assets/'
def src(p):return Image.open(glob.glob(U+p+'*')[0]).convert('RGB')
def save(im,n,q=84):im.save(A+n,quality=q,optimize=True,progressive=True)
im=src('682b5a97');a=np.asarray(im,float);h,w,_=a.shape;E=470
def ext(a): # a: sun half touching x=0 -> E more columns to its left
    m=a[:,1:E+1][:,::-1];cy=552;ys=np.clip(2*cy-np.arange(h),0,h-1)
    r=a[ys][:,1:E+1][:,::-1]; # turned half
    x=np.arange(E)[::-1];k=np.clip((x-5)/150,0,1);k=k*k*(3-2*k)
    Y=np.arange(h)[:,None];X=x[None,:];rad=np.hypot(X,Y-cy);inside=np.clip((335-rad)/50,0,1);K=(k[None,:]*inside)[...,None]
    return m*(1-K)+r*K
L,R=560,w-560;mid=np.asarray(im.crop((L,0,R,h)).resize((int((R-L)*.68),h),Image.LANCZOS),float)
l=ext(a);r=ext(a[:,::-1])[:,::-1]
b=np.concatenate([l,a[:,:L],mid,a[:,R:],r],1);W=b.shape[1];t=(W//2-h)//2+1
pp=lambda n:[(i%160 if i%160<80 else 159-i%160) for i in range(n)]
top=b[pp(t)][::-1];bot=b[::-1][pp(t)]
b=np.concatenate([top,b,bot],0);im=Image.fromarray(b.clip(0,255).astype('uint8')).resize((2560,1280),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,45,2));save(im,'sky_twinsuns.jpg')
im=Image.open(A+'sky_graveyard.jpg');im=ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(.72)).enhance(1.35);im=ImageEnhance.Color(im).enhance(1.35);save(im,'sky_graveyard.jpg')
for n,p in dict(abyss='ade0',frozen='57c9',crimson='9231',shattered='8232').items():
    im=src(p).resize((2560,1280),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2.2,75,2)).filter(ImageFilter.UnsharpMask(.9,40,3));save(im,f'sky_{n}.jpg')
for f in glob.glob(A+'sky_*.jpg'):
    n=f.split('sky_')[1]
    if n!='clouds.jpg':Image.open(f).resize((640,320),Image.LANCZOS).save(A+'th/sky_'+n,quality=80)
# cards for the information screen: side views from the sheets
B=dict(voyager=('212f7410',(520,180,1010,350)),sentinel=('83d57913',(970,340,1880,690)),helios=('b6f9a76e',(980,60,1850,960)),crab=('9215f5ac',(980,350,1880,740)),xeno=('737e4e37',(1010,300,1880,740)))
for k,(p,bx) in B.items():
    im=src(p).crop(bx);g=np.asarray(im,float);bg=np.median(np.concatenate([g[:4].reshape(-1,3),g[-4:].reshape(-1,3)]),0);d=np.abs(g-bg).max(-1);al=np.clip((d-9)/16,0,1)
    # only the outside is see-through: flood from the border
    from collections import deque
    s=Image.fromarray((al*255).astype('uint8')).resize((im.width//2,im.height//2));q=np.asarray(s)<110;H,Wd=q.shape;out=np.zeros_like(q);dq=deque([(y,x) for y in range(H) for x in (0,Wd-1)]+[(y,x) for x in range(Wd) for y in (0,H-1)])
    while dq:
        y,x=dq.popleft()
        if 0<=y<H and 0<=x<Wd and q[y,x] and not out[y,x]:
            out[y,x]=1;dq.extend([(y+1,x),(y-1,x),(y,x+1),(y,x-1)])
    m=Image.fromarray((~out*255).astype('uint8')).resize(im.size,Image.BILINEAR).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1));im.putalpha(m);im.thumbnail((420,300),Image.LANCZOS);im.save(A+f'ship_{k}.png',optimize=True);print(k,im.size)
