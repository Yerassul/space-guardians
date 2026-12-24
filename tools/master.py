import numpy as np,subprocess,json,base64,os,sys
from concurrent.futures import ThreadPoolExecutor
SR=44100
P={ # game name: (raw files, kind)  kind: s=one shot, l=loop
'engine':(['engine_loop.n.3'],'l'),'sprint':(['engine_sprint_loop.n.2'],'l'),'boost':(['boost_start.3','boost_start.2'],'s'),
'brake':(['brake_stop.1'],'s'),'go':(['brake_go.n.2'],'f'),'warp':(['warp_jump.1','warp_jump.2'],'s'),'warp_out':(['warp_exit.3'],'s'),
'shot_light':(['shot_light.n.2','shot_light.n.4','shot_light.n.1'],'s'),'shot_heavy':(['shot_heavy.n.1','shot_heavy.n.3','shot_heavy.n.2'],'s'),'shot_alien':(['shot_alien.n.1','shot_alien.n.3','shot_alien.n.2'],'s'),
'overheat':(['overheat.3'],'s'),'rocket':(['rocket_launch.2','rocket_launch.3','rocket_launch.1'],'s'),
'boom':(['explosion_small.n.3','explosion_small.n.4','explosion_small.n.2'],'s'),'bigboom':(['explosion_big.n.2','explosion_big.n.1','explosion_big.n.4'],'s'),
'lock':(['lock_on.1'],'s'),'crack':(['rock_crack.n.1','rock_crack.n.2','rock_crack.n.3'],'s'),'rock':(['rock_break_small.3','rock_break_small.1','rock_break_small.2'],'s'),
'bigrock':(['rock_break_big.1','rock_break_big.2','rock_break_big.3'],'s'),'ice':(['ice_break.3','ice_break.2','ice_break.1'],'s'),'iron':(['iron_break.1','iron_break.2','iron_break.3'],'s'),
'near':(['near_miss.1','near_miss.2','near_miss.3'],'s'),'hull':(['hull_hit.n.4','hull_hit.n.1','hull_hit.n.3'],'s'),'shield':(['shield_hit.1','shield_hit.2','shield_hit.3'],'s'),
'shield_break':(['shield_break.1'],'s'),'shield_up':(['shield_refill.2'],'s'),'alarm':(['low_hull_loop.1'],'l'),'wreck':(['ship_destroyed.1'],'s'),'respawn':(['respawn.1'],'s'),
'phase':(['skill_phase.2'],'s'),'overdrive':(['skill_overdrive.2'],'s'),'bulwark':(['skill_bulwark.2'],'s'),'drill':(['skill_drill_loop.2'],'l'),'drones':(['skill_drones.2'],'s'),
'pulse':(['skill_pulse.1'],'s'),'flare':(['skill_flare.1'],'s'),'claws':(['skill_claws.1'],'s'),'bend':(['skill_bend.2'],'s'),
'hole':(['rocket_blackhole.1'],'s'),'cluster':(['rocket_cluster.1'],'s'),'jammer':(['rocket_jammer.1'],'s'),
'crystal':(['crystal.n.2','crystal.n.1'],'s'),'power':(['powerup.2'],'s'),'ammo':(['rocket_pickup.1'],'s'),'gate':(['gate.1','gate.2'],'s'),
'pirates':(['pirate_alarm.1'],'s'),'enemy_shot':(['pirate_shot.2','pirate_shot.3','pirate_shot.1'],'s'),'missile':(['missile_warning_loop.2'],'s'),'pass':(['rival_pass.3','rival_pass.1','rival_pass.2'],'s'),
'tick':(['count_tick.n.3'],'s'),'tick3':(['count_final.n.3'],'s'),'start':(['count_go.2'],'s'),'overtake':(['overtake.1'],'s'),'win':(['win.2'],'s'),'lose':(['lose.1'],'s'),
'air':(['atmosphere_loop.1'],'l'),'retro':(['retro_loop.1'],'l'),'touch':(['touchdown.1'],'s'),'cheer':(['cheer.1'],'s'),
'fw_up':(['firework_launch.n.2','firework_launch.n.3','firework_launch.n.1'],'s'),'fw':(['firework_burst.n.2','firework_burst.n.3','firework_burst.n.1'],'s'),
'click':(['ui_click.1'],'s'),'back':(['ui_back.1'],'s'),'tab':(['ui_tab.1'],'s'),'ship':(['ui_ship.1'],'s'),'upgrade':(['ui_upgrade.2'],'s'),'buy':(['ui_buy.n.1'],'s'),'gift':(['ui_gift.2'],'s'),
'star':(['ui_star.2'],'s'),'denied':(['ui_denied.n.3'],'s'),'load':(['ui_load.1'],'s'),'slide':(['ui_whoosh.1'],'s'),'hangar':(['menu_ambience.1'],'l'),
'turret':(['turret_shot.n.1','turret_shot.n.2','turret_shot.n.3'],'s'),'turret_up':(['turret_place.1'],'s'),'siren':(['base_alarm_loop.n.2'],'l'),'base_hit':(['base_hit.1','base_hit.3','base_hit.2'],'s'),'base_down':(['base_destroyed.1'],'s'),'wave':(['wave_start.2'],'s'),'saved':(['base_saved.2'],'s'),
'amb_ice':(['amb_ice.1'],'l'),'amb_desert':(['amb_desert.1'],'l'),'amb_ocean':(['amb_ocean.1'],'l'),'amb_lava':(['amb_lava.1'],'l'),'amb_jungle':(['amb_jungle.1'],'l'),'amb_city':(['amb_city.1'],'l'),'amb_crystal':(['amb_crystal.1'],'l')}
def load(f): 
    r=subprocess.run(['ffmpeg','-v','error','-i',f'/tmp/sfx/raw/{f}.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
def filt(x,g,loop):   # g: gain(freq); circular for loops, padded otherwise
    n=len(x);y=x if loop else np.concatenate([x,np.zeros(8192)])
    F=np.fft.rfft(y);fr=np.fft.rfftfreq(len(y),1/SR);return np.fft.irfft(F*g(fr),len(y))[:n]
hp=lambda c,o=2:(lambda f:1/np.sqrt(1+(c/np.maximum(f,1))**(2*o)))
lp=lambda c,o=2:(lambda f:1/np.sqrt(1+(f/c)**(2*o)))
def loud(x):  # loudest 80 ms as a phone speaker would give it
    y=filt(x,lambda f:hp(300,2)(f)*lp(9000)(f),False);w=int(.08*SR);c=np.concatenate([[0],np.cumsum(y*y)]);
    return np.sqrt(((c[w:]-c[:-w])/w).max()) if len(y)>w else np.sqrt((y*y).mean())
def run(j):
    name,f,k=j;x=load(f);loop=k=='l'
    x-=x.mean()
    x/=abs(x).max()+1e-9
    if not loop:
        w=220;e=np.sqrt(np.convolve(x*x,np.ones(w)/w,'same'));m=e.max()
        a=max(0,np.argmax(e>m*(.1 if name not in('phase','respawn','brake','warp','hole','bend','flare') else .05))-int(.008*SR))
        b=len(x)-np.argmax(e[::-1]>m*.012);x=x[a:b].copy()
    lo=filt(x,lp(260,3),loop)                      # what a phone speaker can't play...
    har=filt(np.tanh(lo/(abs(lo).max()+1e-9)*3.2),lambda f:hp(280,2)(f)*lp(1600,1.5)(f),loop)
    dull=max(0,1-loud(x)/ (np.sqrt((x*x).mean())*1.3+1e-9))
    x=filt(x,hp(45,2),loop)+har*abs(lo).max()*.55*min(1,dull*1.3)   # ...comes back as its overtones
    F=abs(np.fft.rfft(x))**2;fr=np.fft.rfftfreq(len(x),1/SR);hi=F[fr>5000].sum()/F.sum()
    if hi>.25: x=filt(x,lambda f:1-(1-lp(5200,1.2)(f))*min(1,hi*1.4),loop)   # take the sting out
    if not loop:
        n=len(x);fo=min(int((.45 if k=='f' else .09)*SR),n//2);x[-fo:]*=np.cos(np.linspace(0,np.pi/2,fo))**1.5
        fi=60;x[:fi]*=np.linspace(0,1,fi)
    T=.16 if not loop else .07
    x*=T/(loud(x)+1e-9);pk=abs(x).max()
    if pk>.8: x=np.where(abs(x)>.6,np.sign(x)*(.6+.35*np.tanh((abs(x)-.6)/.35)),x)
    L=len(x)
    if loop: pad=int(.12*SR);x=np.concatenate([x[-pad:],x,x[:pad]])
    br='72k' if not loop else '64k'
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libmp3lame','-b:a',br,'-ac','1','-f','mp3','-'],input=x.astype(np.float32).tobytes(),capture_output=True)
    return name,f,r.stdout,L/SR if loop else 0,round(L/SR,2),round(float(loud(x)),3),round(float(abs(x).max()),2)
jobs=[(n,f,k) for n,(fs,k) in P.items() for f in fs]
with ThreadPoolExecutor(4) as p: res=list(p.map(run,jobs))
out={};tot=0;man=json.load(open('/tmp/sfx/manifest.json'));mm={m['file'][:-4]:m for m in man};M=[]
for n,f,b,l,d,ld,pk in res:
    out.setdefault(n,{'l':round(l,5),'d':[]})['d'].append(base64.b64encode(b).decode());tot+=len(b)
    M.append({'name':n,'seconds':d,'generation':mm[f]['generation'],'prompt':mm[f]['prompt']})
    if ld<.12 and not l or pk<.1: print('check',n,f,d,ld,pk)
os.makedirs('/home/user/sg/assets/sfx',exist_ok=True)
grp={'ui':['click','back','tab','ship','upgrade','buy','gift','star','denied','load','slide','hangar'],'base':['turret','turret_up','siren','base_hit','base_down','wave','saved'],'land':['air','retro','touch','cheer','fw_up','fw']+[n for n in P if n.startswith('amb_')]}
gs={'ui':{},'land':{},'fly':{},'base':{}}
for n in out: g=next((g for g in grp if n in grp[g]),'fly');gs[g][n]=out[n]
for g,v in gs.items():
    s='// Sounds made with ElevenLabs, packed as text so they load the same online and offline. Made by tools/master.py.\nexport default '+json.dumps(v,separators=(',',':'))+';\n'
    open(f'/home/user/sg/js/sfx_{g}.js','w').write(s);print(g,len(v),round(len(s)/1e6,2),'MB')
json.dump(M,open('/home/user/sg/assets/sfx/manifest.json','w'),indent=1)
print(len(res),'takes',round(tot/1e6,2),'MB')
