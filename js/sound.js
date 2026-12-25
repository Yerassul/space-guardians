// All sounds. The samples come from ElevenLabs (see assets/sfx/manifest.json) and sit in js/sfx_*.js as text,
// so the game needs no extra downloads and plays the same with and without the internet.
//   play(name, {p, v, rate, wait})  one shot; p = place in the world (gives side and distance)
//   loop(name, level, rate)         a sound that goes on; level 0 fades it out
// To keep a long flight from getting tiring every shot varies a little in pitch, takes never repeat one after the other,
// the same sound can't pile up on itself, and what is heard most often is the quietest.
const VOL={engine:1.5,sprint:1.2,boost:.75,brake:.8,go:.45,warp:.8,warp_out:.6,shot_light:.3,shot_heavy:.36,shot_alien:.32,overheat:.4,rocket:.6,boom:.6,bigboom:.95,lock:.2,crack:.2,rock:.42,bigrock:.75,ice:.34,iron:.6,near:.6,
  hull:.85,shield:.6,shield_break:.65,shield_up:.35,alarm:.9,wreck:1,respawn:.6,phase:.6,overdrive:.6,bulwark:.7,drill:1.1,drones:.5,pulse:.75,flare:.75,claws:.6,bend:.7,hole:.85,cluster:.6,jammer:.55,crystal:.3,power:.5,ammo:.55,gate:.42,
  pirates:.55,enemy_shot:.24,missile:.4,pass:.8,tick:.4,tick3:.65,start:.85,overtake:.4,win:.75,lose:.7,air:2.1,retro:1,touch:.85,cheer:.8,fw_up:.16,fw:.5,click:.28,back:.28,tab:.16,ship:.35,upgrade:.5,buy:.5,gift:.55,star:.4,denied:.4,load:.5,slide:.2,
  turret:.4,turret_up:.7,siren:.22,base_hit:.9,base_down:1,wave:.75,saved:.75,
  m_menu:.42,m_flight:.34,m_battle:.4,m_race:.4,
  hangar:.8,amb_ice:1.2,amb_desert:1.2,amb_ocean:1.2,amb_lava:1.2,amb_jungle:.9,amb_city:1.1,amb_crystal:1};
// shortest time between two of the same, in seconds
const GAP={turret:.07,base_hit:.12,crack:.07,rock:.05,ice:.05,crystal:.06,shot_light:.05,enemy_shot:.09,boom:.06,bigboom:.12,near:.25,shield:.12,hull:.12,lock:9,shield_up:7,missile:.5,denied:.25,pass:.4,overtake:1.5,fw_up:.15,tab:.05,sprint:.4};
const UI=new Set(['click','back','tab','ship','upgrade','buy','gift','denied','slide','load']);
export function makeSound({on,amb,music}){
  let ac=null,out,sfx,ui,bed,mus,cur=null,want='',voices=0;const buf={},packs={},lastAt={},lastTake={},loops={},tagged={};
  const S={on,amb,music,vol:{main:1,fx:1,mus:1,amb:1,ui:1},keep:[],get playing(){return cur&&cur.n;},ac:()=>ac,has:n=>!!buf[n],count:()=>voices,loops,
    init(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
        const c=ac.createDynamicsCompressor();c.threshold.value=-14;c.ratio.value=5;c.attack.value=.004;c.release.value=.18; // many explosions at once stay in bounds
        out=ac.createGain();sfx=ac.createGain();ui=ac.createGain();bed=ac.createGain();mus=ac.createGain();sfx.connect(out);ui.connect(out);bed.connect(out);levels(0);mus.connect(out);out.connect(c).connect(ac.destination);S.load('ui');}
      if(ac.state!=='running')try{const p=ac.resume();p&&p.catch(()=>{});}catch(e){}},
    // unpack a group ('ui', 'fly', 'land', 'base'); only = names wanted now
    async load(g,only){if(!ac)return;try{const d=packs[g]||(packs[g]=(await import(`./sfx_${g}.js`)).default);
        await Promise.all(Object.keys(d).filter(n=>!buf[n]&&(!only||only(n))).map(async n=>{const t=await Promise.all(d[n].d.map(b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Promise((ok,no)=>{const p=ac.decodeAudioData(u.buffer,ok,no);p&&p.catch&&p.catch(no);});}));buf[n]={t,l:d[n].l};}));
      }catch(e){console.warn('sound',g,e&&e.message);}},
    get(g){return import(`./sfx_${g}.js`).then(m=>{packs[g]=m.default;}).catch(()=>{});}, // fetch ahead, nothing unpacked yet
    play(n,o={}){const b=buf[n];if(!b||!S.on||ac.state!=='running'||document.hidden)return;const t=ac.currentTime+(o.wait||0);if(!o.force&&t-(lastAt[n]??-9)<(GAP[n]||.03))return;
      let v=(VOL[n]||.5)*(o.v??1),pan=0,far=0;if(o.p){far=Math.max(0,-o.p.z);v/=1+far/90;pan=Math.max(-.8,Math.min(.8,(o.p.x-(o.x||0))/(14+far*.35)));}
      if(v<.012||voices>22&&v<.25)return;lastAt[n]=t;
      let i=0;if(b.t.length>1){i=(Math.random()*(b.t.length-1))|0;if(i>=(lastTake[n]??9))i++;lastTake[n]=i;}if(o.take!==undefined)i=o.take;
      const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b.t[i];s.playbackRate.value=(o.rate||1)*(o.exact?1:.95+Math.random()*.1);g.gain.value=v*(o.exact?1:.88+Math.random()*.12);let e=s.connect(g);
      if(far>60){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(900,9000-far*28);e=e.connect(f);} // distance takes the brightness away
      if(pan&&ac.createStereoPanner){const q=ac.createStereoPanner();q.pan.value=pan;e=e.connect(q);}
      e.connect(UI.has(n)?ui:sfx);voices++;s.onended=()=>{voices--;e.disconnect();};s.start(t);if(o.dur){g.gain.setValueAtTime(v,t+o.dur-.6);g.gain.linearRampToValueAtTime(0,t+o.dur);s.stop(t+o.dur);}if(o.tag)tagged[o.tag]=s;},
    tap(node){out.connect(node);}, // for the tests
    stop(tag){try{tagged[tag]&&tagged[tag].stop();}catch(e){}},takes:n=>buf[n]?buf[n].t.length:0,
    loop(n,level,rate=1,fade=.18){let L=loops[n];if(!L){if(!(level>0)||!buf[n]||!ac)return;const b=buf[n],s=ac.createBufferSource(),g=ac.createGain();s.buffer=b.t[0];s.loop=true;s.loopStart=.1;s.loopEnd=.1+b.l;g.gain.value=0;s.connect(g).connect(bed);s.start(0,.1+Math.random()*b.l*.8);L=loops[n]={s,g,v:-1,r:1,off:0};}
      const v=level*(VOL[n]||1),t=ac.currentTime;if(Math.abs(v-L.v)>.004||!v&&L.v){L.v=v;L.g.gain.setTargetAtTime(v,t,fade);L.off=v?0:t+fade*6;}if(Math.abs(rate-L.r)>.004){L.r=rate;L.s.playbackRate.setTargetAtTime(rate,t,.12);}
      if(L.off&&t>L.off){L.s.stop();L.g.disconnect();delete loops[n];}},
    // Music: one piece at a time, the old one fades out under the new. Only the menu piece stays unpacked, the others are large.
    tune:n=>S.music?S.load('m'+n):Promise.resolve(),
    theme(n,level=1){if(!ac||!S.music||!S.on)return;const k='m_'+n;if(cur&&cur.n===k){if(Math.abs(cur.v-level)>.02){cur.v=level;cur.g.gain.setTargetAtTime(level*VOL[k],ac.currentTime,.5);}return;}
      if(!buf[k]){if(want!==k){want=k;S.load('m'+n);}return;}want='';const t=ac.currentTime;S.hush(1.1);
      const b=buf[k],s=ac.createBufferSource(),g=ac.createGain();s.buffer=b.t[0];s.loop=true;s.loopStart=.1;s.loopEnd=.1+b.l;g.gain.setValueAtTime(0,t);g.gain.setTargetAtTime(level*VOL[k],t+.3,.7);s.connect(g).connect(mus);s.start(t,.1);cur={n:k,s,g,v:level};},
    hush(len=.8){if(!cur)return;const c=cur,t=ac.currentTime;cur=null;c.g.gain.setTargetAtTime(0,t,len/3);c.s.stop(t+len*1.6);c.s.onended=()=>{c.g.disconnect();if(c.n!=='m_menu'&&!S.keep.includes(c.n)&&!(cur&&cur.n===c.n))delete buf[c.n];};},
    setMusic(v){S.music=v;if(ac){levels(.1);if(!v)S.hush(.4);}},
    // every loop that is not in the list falls silent
    beds(want){for(const n in loops)if(!want[n])S.loop(n,0);for(const n in want)S.loop(n,want[n][0],want[n][1]);},
    set(on,amb){S.on=on;S.amb=amb;levels(.04);},
    // the sliders of the settings; the ear hears loudness as a curve, so half the slider is a quarter of the power
    mix(v){Object.assign(S.vol,v);levels(.04);}};
  function levels(t){if(!ac)return;const v=S.vol;for(const [g,x] of [[out,S.on?v.main:0],[sfx,v.fx],[ui,v.ui],[bed,S.amb?v.amb:0],[mus,S.music?v.mus:0]])t?g.gain.setTargetAtTime(x**1.7,ac.currentTime,t):g.gain.value=x**1.7;}
  // a hidden page is silent; phones also stop the sound after a call, so any touch starts it again
  document.addEventListener('visibilitychange',()=>{if(!ac)return;try{const p=document.hidden?ac.suspend():ac.resume();p&&p.catch(()=>{});}catch(e){}});
  for(const e of['pointerdown','touchend','keydown'])addEventListener(e,()=>{S.init();},{passive:true,capture:true});
  return S;}
