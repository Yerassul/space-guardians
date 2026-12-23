from PIL import Image,ImageFilter,ImageChops;import numpy as np,glob,os
U='/mnt/project-files/uploads/hearth/';A='/home/user/sg/assets/'
def src(p):return Image.open(glob.glob(U+p+'*')[0]).convert('RGB')
# how were old skies framed?
for n in ['abyss','frozen','crimson','shattered']:
    a=np.asarray(Image.open(A+f'sky_{n}.jpg').convert('RGB').resize((512,256)),float);best=[]
    for p in ['57c9','8232','9231','ade0']:
        b=np.asarray(src(p).resize((512,256)),float);best.append((round(np.abs(a-b).mean(),1),p))
    print(n,sorted(best)[:2])
def wrap(im,w,h,band=90): # equalise the seam: cross-fade both ends toward their mirrored mean
    im=im.resize((w,h),Image.LANCZOS);a=np.asarray(im,float);d=np.abs(a[:,0]-a[:,-1]).mean();
    l=a[:,:band].copy();r=a[:,-band:].copy();k=(np.arange(band)/band)[None,:,None];k=k*k*(3-2*k)
    if d>9:
        diff=(a[:,-1]-a[:,0])[:,None]/2 ;a[:,:band]+=diff*(1-k);a[:,-band:]-=diff*k
    return Image.fromarray(a.clip(0,255).astype('uint8')),d
P=dict(magma='07641917',pelagia='cb3e511b',verdia='c93c8ba9',neonix='a6817c4a',crystara='10ff6854',glacia='d60d33f0',dune='fe3db03e',aqua='4caf0ec8',amber='ef34ee26')
os.makedirs(A+'th',exist_ok=True)
for k,p in P.items():
    im,d=wrap(src(p),2048,1024);im=im.filter(ImageFilter.UnsharpMask(1.4,60,2));print(k,'seam',round(d,1))
    im.save(A+f'planet_{k}.jpg',quality=84,optimize=True,progressive=True);im.resize((512,256),Image.LANCZOS).save(A+f'th/{k}.jpg',quality=82)
S=dict(wormhole='6703fd87',emerald='88ed6660',graveyard='db5e4df7',storm='ea3a6703')
for k,p in S.items():
    im=src(p);w,h=im.size;c=(w-h*2.14)/2;im=im.crop((int(c),0,int(w-c),h)).resize((2560,1280),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,55,2));im.save(A+f'sky_{k}.jpg',quality=84,optimize=True,progressive=True)
# two suns: whole discs (mirror), shorter bridge, more dark sky above and below
im=src('682b5a97');a=np.asarray(im,float);h,w,_=a.shape
L,R=560,w-560;mid=im.crop((L,0,R,h)).resize((int((R-L)*.68),h),Image.LANCZOS)
b=np.concatenate([a[:,:430][:,::-1],a[:,:L],np.asarray(mid,float),a[:,R:],a[:,-430:][:,::-1]],1)
W=b.shape[1];need=W//2-h;t=need//2;b=np.concatenate([b[1:t+1][::-1],b,b[-need+t-1:-1][::-1]],0)
im=Image.fromarray(b.astype('uint8')).resize((2560,1280),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.6,45,2));im.save(A+'sky_twinsuns.jpg',quality=84,optimize=True,progressive=True);print(W,b.shape)
im.save('suns.png')
