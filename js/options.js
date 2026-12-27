// Settings: what can be changed, the screen that shows it, and the place where it is kept.
// Every row is one line in TABS. main.js reads the values from `opt` and is told about each change through `on(key)`.
import {icon} from './icons.js';
const seg=(k,name,o,x={})=>({k,name,type:'seg',o,...x}),num=(k,name,min,max,step,unit='%',x={})=>({k,name,type:'num',min,max,step,unit,...x}),yes=(k,name,x={})=>({k,name,type:'yes',...x}),act=(id,name,label,ic,x={})=>({k:id,name,type:'act',label,ic,...x});
export const PRESET={low:{aa:0,shadow:0,fxs:'less'},medium:{aa:2,shadow:1024,fxs:'normal'},high:{aa:4,shadow:2048,fxs:'normal'}};
// menu: only in the menus, because the change would stop a flight. touch / keys: only where there is a touch screen or a keyboard
export const TABS=[
  ['game','Game',[
    seg('lang','Language',{kk:'Қазақша',ru:'Русский',en:'English'},{wide:true}),
    seg('diff','Difficulty',{easy:'Easy',normal:'Normal',hard:'Hard'},{menu:true}),
    yes('autofire','Fire by itself at a target'),yes('aim','Aim assist'),
    yes('autopause','Pause when I leave the game'),yes('tips','Tips while loading'),
    act('train','Training flight','Start','play',{menu:true}),act('reset','Settings','Reset','again'),
    act('erase','All progress','Erase','lock',{menu:true,bad:true})]],
  ['graphics','Graphics',[
    seg('quality','Quality',{low:'Low',medium:'Medium',high:'High'},{menu:true,wide:true}),
    seg('shadow','Shadows',{0:'Off',1024:'Soft',2048:'Sharp'},{menu:true}),seg('aa','Smooth edges',{0:'Off',2:'2×',4:'4×'}),
    num('res','Sharpness',50,100,5),yes('auto','Lower sharpness by itself'),
    num('bloom','Glow',0,200,10),num('bright','Brightness',60,150,5),
    seg('fxs','Explosions and smoke',{less:'Less',normal:'Normal'}),seg('limit','Frame limit',{30:'30',60:'60',0:'None'})]],
  ['screen','Screen',[
    seg('meter','FPS meter',{off:'Off',fps:'FPS',full:'Details'}),num('shake','Camera shake',0,150,10),
    num('fov','Field of view',50,80,1,'°'),yes('sway','Camera sway'),
    seg('dist','Camera distance',{near:'Near',normal:'Normal',far:'Far'}),num('hud','Size of the panels',80,120,5),
    num('btnA','Button visibility',30,100,5),yes('hurt','Red flash when hit'),
    act('fs','Full screen','Switch','full',{fs:true})]],
  ['controls','Controls',[
    num('sens','Steering sensitivity',50,150,5),yes('invert','Reverse up and down'),
    num('dead','Stick dead zone',0,30,2,'%',{touch:true}),num('stick','Stick size',70,150,5,'%',{touch:true}),
    seg('stickAt','Stick',{free:'Under the finger',fixed:'In one place'},{touch:true}),
    seg('sprint','Sprint button',{tap:'Press once',hold:'Hold'}),yes('vib','Vibration',{vib:true}),
    act('btnEd','Buttons','Arrange','pad'),act('binds','Keyboard','Change keys','gear',{keys:true}),yes('pad','Gamepad')]],
  ['sound','Sound',[
    yes('sound','All sound'),num('vMain','Volume',0,100,5),
    num('vFx','Effects',0,100,5),num('vMus','Music',0,100,5),
    num('vAmb','Engine and nature',0,100,5),num('vUi','Buttons and menus',0,100,5),
    act('sounds','Sound check','Listen','sound',{menu:true})]],
  ['account','Account',[]]]; // drawn by shop.js
const ALL=TABS.flatMap(t=>t[2]);
// the keys: what the game calls each action, and the key it has at the start
export const KEYS_=[['KeyW','Up'],['KeyS','Down'],['KeyA','Left'],['KeyD','Right'],['KeyF','Fire'],['KeyQ','Rocket'],['Space','Boost'],['ShiftLeft','Sprint'],['KeyX','Brake'],['KeyE','Ship ability'],['KeyR','Warp jump'],['KeyC','Mine'],['KeyP','Pause']];
export const keyName=c=>c.replace(/^Key|^Digit/,'').replace('Numpad','Num ').replace(/^(Shift|Control|Alt)(Left|Right)$/,(m,a,b)=>(b==='Right'?'Right ':'')+(a==='Control'?'Ctrl':a)).replace('Arrow','Arrow ');

// extra(): what the Account tab shows
export function makeOptions({store,coarse,on,rot,did,extra}){
  const mob=coarse,q=store.get('quality',null)||(mob?'medium':'high');
  const DEF={lang:'',diff:'normal',autofire:false,aim:true,autopause:true,tips:true,quality:mob?'medium':'high',...PRESET[mob?'medium':'high'],res:100,auto:true,bloom:100,bright:100,limit:0,
    meter:'off',shake:100,fov:62,sway:true,dist:'normal',hud:100,btnA:100,hurt:true,sens:100,invert:false,dead:10,stick:100,stickAt:'free',sprint:'tap',vib:true,pad:true,
    sound:true,vMain:100,vFx:100,vMus:100,vAmb:100,vUi:100,binds:{}};
  // choices made before this screen existed are kept
  const old={quality:q,...PRESET[q],diff:store.get('diff','normal'),meter:store.get('meter',false)===true?'full':'off',sound:store.get('sound',true),...(store.get('music',true)?{}:{vMus:0}),...(store.get('amb',true)?{}:{vAmb:0})};
  const opt={...DEF,...old,...store.get('opt',{})};
  for(const k in DEF)if(typeof opt[k]!==typeof DEF[k]||opt[k]===null)opt[k]=DEF[k];if(!['','kk','ru','en'].includes(opt.lang))opt.lang='';opt.binds=Object.fromEntries(Object.entries(opt.binds).filter(([k,v])=>KEYS_.some(q=>q[0]===k)&&typeof v==='string'));
  for(const r of ALL)if(r.type==='seg'&&!(opt[r.k] in r.o)&&r.k!=='lang')opt[r.k]=DEF[r.k];else if(r.type==='num'&&!(opt[r.k]>=r.min&&opt[r.k]<=r.max))opt[r.k]=DEF[r.k];
  let box=null,tab='game',flight=false,sure=0,wait=null;const save=()=>store.set('opt',opt);
  const set=(k,v)=>{opt[k]=v;const also=[];if(k==='quality'){Object.assign(opt,PRESET[v]);also.push('aa','shadow','fxs');}save();on(k,v);for(const a of also)on(a,opt[a]);};
  const shown=r=>(!r.touch||coarse||navigator.maxTouchPoints>0)&&(!r.keys||matchMedia('(any-pointer:fine)').matches)&&(!r.vib||navigator.vibrate)&&(!r.fs||document.fullscreenEnabled);
  const custom=()=>Object.entries(PRESET[opt.quality]).some(([k,v])=>opt[k]!==v);
  function cell(r){const v=opt[r.k],off=r.menu&&flight;
    const c=r.type==='seg'?`<div class="seg" data-k="${r.k}">${Object.entries(r.o).map(([k,n])=>`<button data-v="${k}" class="${String(v)===k?'on':''}"${off?' disabled':''}>${n}</button>`).join('')}</div>`
      :r.type==='yes'?`<button class="yes${v?' on':''}" role="switch" aria-checked="${!!v}" aria-label="${r.name}" data-yes="${r.k}"><i></i></button>`
      :r.type==='num'?`<div class="num"><button data-step="-1" data-n="${r.k}" aria-label="Less">−</button><div class="rng" role="slider" tabindex="0" aria-label="${r.name}" aria-valuemin="${r.min}" aria-valuemax="${r.max}" aria-valuenow="${v}" data-r="${r.k}"><u><i></i></u><s></s></div><button data-step="1" data-n="${r.k}" aria-label="More">+</button><em>${v}${r.unit}</em></div>`
      :`<button class="ghost${r.bad?' bad':''}" data-act="${r.k}"${off?' disabled':''}>${icon(r.ic)}<span>${r.k==='erase'&&sure?'Press again to erase':r.label}</span></button>`;
    return `<div class="set${r.wide?' wide':''}${off?' stop':''}"><span>${r.name}${r.k==='quality'&&custom()?'<small>Changed by hand</small>':off?'<small>Only in the menu</small>':''}</span>${c}</div>`;}
  function render(el=box){if(!el||el===box&&el.contains(document.activeElement)&&document.activeElement.tagName==='INPUT'&&document.activeElement.value)return;box=el;const T=TABS.find(t=>t[0]===tab);
    el.querySelector('.tabs').innerHTML=TABS.filter(t=>t[0]!=='account'||!flight).map(([id,n])=>`<button data-t="${id}" class="${id===tab?'on':''}">${n}</button>`).join('');
    el.querySelector('.sets').innerHTML=wait||tab==='binds'?keysView():tab==='account'?extra():T[2].filter(shown).map(cell).join('');
    el.querySelectorAll('.rng').forEach(e=>place(e,opt[e.dataset.r]));}
  function place(e,v){const r=ALL.find(x=>x.k===e.dataset.r),f=(v-r.min)/(r.max-r.min);e.querySelector('i').style.transform=`scaleX(${f})`;e.querySelector('s').style.left=f*100+'%';e.setAttribute('aria-valuenow',v);e.parentNode.querySelector('em').textContent=v+r.unit;}
  const codeOf=k=>opt.binds[k]||k;
  const keysView=()=>`<p class="wide">Press an action, then the new key. The arrows always steer too.</p>`+KEYS_.map(([k,n])=>`<div class="set"><span>${n}</span><button class="ghost key${wait===k?' on':''}" data-key="${k}">${wait===k?'Press a key':keyName(codeOf(k))}</button></div>`).join('')+`<div class="set"><button class="ghost" data-keys0>${icon('again')}<span>Default keys</span></button><button class="go" data-t="controls">Done</button></div>`;
  function change(k,v){if(v===opt[k])return;set(k,v);}
  function bind(el){box=el;
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const d=b.dataset;
      if(d.act!=='erase'&&sure){sure=0;}
      if(d.t){tab=d.t;wait=null;}
      else if(d.v!==undefined){const k=b.parentNode.dataset.k,r=ALL.find(x=>x.k===k);let v=d.v;if(typeof DEF[k]==='number')v=+v;change(k,v);}
      else if(d.yes)change(d.yes,!opt[d.yes]);
      else if(d.n){const r=ALL.find(x=>x.k===d.n);change(r.k,Math.max(r.min,Math.min(r.max,opt[r.k]+d.step*r.step)));did(r.k);}
      else if(d.acc){did('acc:'+d.acc);return;}
      else if(d.key)wait=d.key;
      else if('keys0' in d){set('binds',{});}
      else if(d.act==='binds')tab='binds';
      else if(d.act==='reset'){const keep={lang:opt.lang,diff:opt.diff};Object.assign(opt,DEF,keep);opt.binds={};save();for(const k of Object.keys(DEF))if(!(k in keep))on(k,opt[k]);did('reset');}
      else if(d.act==='erase'){if(!sure){sure=1;}else{sure=0;did('erase');}}
      else if(d.act){did(d.act);return;}
      else return;
      render();});
    // sliders of our own: the browser's do not follow the finger when the game is turned on an upright phone
    let mv=null;const at=e=>{const r=ALL.find(x=>x.k===mv.k),b=mv.e.getBoundingClientRect(),f=Math.max(0,Math.min(1,rot()?(e.clientY-b.top)/b.height:(e.clientX-b.left)/b.width)),v=Math.round((r.min+f*(r.max-r.min))/r.step)*r.step;if(v!==opt[r.k]){change(r.k,v);place(mv.e,v);}};
    el.addEventListener('pointerdown',e=>{const s=e.target.closest('.rng');if(!s)return;e.preventDefault();mv={id:e.pointerId,e:s,k:s.dataset.r};try{s.setPointerCapture(e.pointerId);}catch(x){}at(e);});
    el.addEventListener('pointermove',e=>{if(mv&&mv.id===e.pointerId)at(e);});
    const end=e=>{if(mv&&mv.id===e.pointerId){const k=mv.k;mv=null;did(k);}};el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
    el.addEventListener('keydown',e=>{const s=e.target.closest&&e.target.closest('.rng'),k={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.code];if(!s||!k)return;e.preventDefault();e.stopPropagation();const r=ALL.find(x=>x.k===s.dataset.r),v=Math.max(r.min,Math.min(r.max,opt[r.k]+k*r.step));change(r.k,v);place(s,v);did(r.k);});
    // catching the new key comes before the game's own keys
    addEventListener('keydown',e=>{if(!wait)return;e.preventDefault();e.stopImmediatePropagation();const k=wait;wait=null;tab='binds';
      if(e.code&&e.code!=='Escape'&&!/^(Arrow|Digit[1-4]$|Meta|F\d)/.test(e.code)){const b={...opt.binds},was=codeOf(k),other=KEYS_.find(([o])=>o!==k&&codeOf(o)===e.code);b[k]=e.code;if(other)b[other[0]]=was;for(const n in b)if(b[n]===n)delete b[n];set('binds',b);}
      render();},true);}
  return{opt,set,render,bind,DEF,
    open(el,inFlight){flight=inFlight;sure=0;wait=null;if(tab==='binds')tab='controls';if(tab==='account'&&inFlight)tab='game';render(el);},
    show(t){tab=t;render();},
    // what the pressed key means to the game
    key(code){const b=opt.binds;for(const k in b)if(b[k]===code)return k;return b[code]?'':code;},
    label:k=>keyName(codeOf(k))};
}
