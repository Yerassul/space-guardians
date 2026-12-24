# Turns the raw takes (60 s) into loops without a seam: finds two places that match, joins them and packs the result as text
import numpy as np,subprocess,sys,base64,json,os
SR=44100;RAW=sys.argv[1] if len(sys.argv)>1 else '/tmp/sfx/raw'
for n in ['menu','flight','battle','race']:
    raw=subprocess.run(['ffmpeg','-v','error','-i',f'{RAW}/m_{n}.1.mp3','-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    a=np.frombuffer(raw,np.float32).reshape(-1,2).copy();m=a.mean(1)
    # features: log band energy each 10 ms
    H=441;W=2048;N=(len(m)-W)//H;w=np.hanning(W)
    fr=np.array([np.abs(np.fft.rfft(m[i*H:i*H+W]*w)) for i in range(N)]);b=np.geomspace(3,900,33).astype(int);F=np.log(1e-3+np.array([fr[:,b[i]:max(b[i]+1,b[i+1])].mean(1) for i in range(32)]).T)
    e=np.sqrt((fr**2).mean(1));loud=np.where(e>e.max()*.12)[0];print(n,'sound from',loud[0]/100,'to',loud[-1]/100,end=' ')
    O=np.maximum(0,np.diff(F,axis=0));O=O-O.mean(0);long=n in('menu','flight') # these two breathe: a slow fade, joined on the beat. The others: a quick cut where the music repeats
    K,lo,hi=(900,4600,5650) if long else (300,4000,5600);G=O if long else F-F.mean(0);best=(-9,)
    for s in ([loud[0]+30] if long else range(loud[0]+20,loud[0]+900,5)):
        A=G[s:s+K];an=np.linalg.norm(A)
        for e_ in range(s+lo,min(s+hi,loud[-1]-(300 if long else K)-20)):
            B=G[e_:e_+K];k=min(len(A),len(B));c=(A[:k]*B[:k]).sum()/(np.linalg.norm(A[:k])*np.linalg.norm(B[:k])+1e-9)
            if c>best[0]:best=(c,s,e_)
    c,s,en=best;print('match',round(float(c),3),s/100,en/100,'loop',(en-s)/100)
    S,E=s*H,en*H;X=int((2.6 if long else .35)*SR);t=np.linspace(0,1,X)[:,None]
    r=m[S:S+X];o=max(range(-530,530),key=lambda k:float(np.dot(r,m[E+k:E+k+X])));E+=o
    y=a[S:E].copy();y[:X]=a[S:S+X]*np.sin(t*np.pi/2)+a[E:E+X]*np.cos(t*np.pi/2)
    rms=np.sqrt((y**2).mean());y*= .12/rms;pk=np.abs(y).max();y=np.tanh(y/.9)*.9 if pk>.9 else y
    P=int(.1*SR);z=np.concatenate([y[-P:],y,y[:int(.3*SR)]]) # padding round the loop: mp3 blurs its ends
    p=f'/tmp/sfx/m_{n}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','96k','-write_xing','1',p],input=z.astype(np.float32).tobytes())
    d=open(p,'rb').read();open(f'{os.path.dirname(os.path.abspath(__file__))}/../js/sfx_m{n}.js','w').write('// music made with ElevenLabs, looped by tools/music.py\nexport default '+json.dumps({'m_'+n:{'l':round(len(y)/SR,4),'d':[base64.b64encode(d).decode()]}})+';\n');print('   ',len(d)//1024,'KB',round(len(y)/SR,2),'s peak',round(float(pk),2))
