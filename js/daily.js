// Once a day: a gift (seven days, then again from the first) and Gravity Shot, three probes thrown past a black hole.
import {tr} from './lang.js';
import {icon} from './icons.js';
export const GIFTS=[{credits:300},{gems:3},{parts:1},{credits:700},{gems:5},{parts:2},{credits:1500,gems:10,parts:1}];
const KIND={credits:['credit','credits'],gems:['gem','diamonds'],parts:['part','ship part']};
export const giftText=g=>Object.entries(g).map(([k,n])=>`${n.toLocaleString()} ${k==='parts'&&n>1?'ship parts':KIND[k][1]}`).join(' + ');
export const giftIcons=g=>Object.entries(g).map(([k,n])=>`<span class="gi">${icon(KIND[k][0])}${n.toLocaleString()}</span>`).join('');
export const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
export function makeShot({canvas,store,flush,finish,note,pos,view}){ // pos(e): pointer in logical units; view(): [w, h]
  const g=canvas.getContext('2d');let W=800,H=390,run=false,p=null,aim=null,t=0,last=0,trail=[],dust=[],stars=[],res='',resT=0;
  const left=()=>{const s=store.get('shot',{});return s.day===today()?s.left:3;},hole=()=>({x:W*.47,y:H*.52,r:Math.min(W,H)*.075}),start=()=>({x:W*.13,y:H*.66});
  const gate=()=>({x:W*.86,y:H*.5+Math.sin(t*.8)*H*.24}),R=[14,32,56];
  const seed=()=>{const d=today().split('-').reduce((a,b)=>a*31+ +b,7);return i=>{const v=Math.sin(d*(i+1)*12.9898)*43758.5453;return v-Math.floor(v);};};
  const rocks=()=>{const q=seed();return[0,1,2].map(i=>({x:W*(.6+q(i)*.16),y:H*(.16+i*.31+q(i+5)*.08),r:11+q(i+9)*9}));};
  function resize(){[W,H]=view();const d=Math.min(2,devicePixelRatio||1);canvas.width=W*d;canvas.height=H*d;g.setTransform(d,0,0,d,0,0);stars=Array.from({length:130},()=>[Math.random()*W,Math.random()*H,Math.random()*1.5+.3]);}
  const accel=(x,y)=>{const h=hole(),dx=h.x-x,dy=h.y-y,d2=Math.max(300,dx*dx+dy*dy),f=2.3e6/d2,d=Math.sqrt(d2);return[dx/d*f,dy/d*f,d];};
  const throwV=()=>{const s=start(),k=2.5;let x=(s.x-aim.x)*k,y=(s.y-aim.y)*k;const l=Math.hypot(x,y),m=430;return l>m?[x*m/l,y*m/l]:[x,y];};
  // prizes are kept until the third probe is gone, then shown together
  const kept=()=>store.get('shotWin',{}),won=g=>{const w=kept();for(const k in g)w[k]=(w[k]||0)+g[k];store.set('shotWin',w);},pay=()=>{const w=kept();store.set('shotWin',{});return w;};let bye=0;
  function end(msg,good){res=msg;resT=2.4;if(p)for(let i=0;i<40;i++){const a=Math.random()*6.28,v=Math.random()*160;dust.push({x:p.x,y:p.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:.9,c:good?'#ffd257':'#ff7a4d'});}p=null;trail=[];note(msg,left());if(left()<=0){clearTimeout(bye);bye=setTimeout(()=>{if(run)finish(pay());},1700);}}
  function step(dt){t+=dt;resT-=dt;for(const d of dust){d.t-=dt;d.x+=d.vx*dt;d.y+=d.vy*dt;}dust=dust.filter(d=>d.t>0);if(!p)return;
    for(let i=0;i<6&&p;i++){const h=dt/6,[ax,ay,d]=accel(p.x,p.y);p.vx+=ax*h;p.vy+=ay*h;p.x+=p.vx*h;p.y+=p.vy*h;p.t+=h;const q=gate();
      if(d<hole().r*.9)return end('Swallowed by the black hole');
      for(const r of rocks())if(Math.hypot(p.x-r.x,p.y-r.y)<r.r+5)return end('Hit an asteroid');
      if(p.px<q.x&&p.x>=q.x){const o=Math.abs(p.y-q.y);if(o<R[0]){won({parts:1});return end('Bullseye!',1);}if(o<R[1]){won({gems:2});return end('Great shot!',1);}if(o<R[2]){won({credits:200});return end('Good shot!',1);}}p.px=p.x;}
    if(p){trail.push([p.x,p.y]);if(trail.length>90)trail.shift();if(p.x<-140||p.x>W+90||p.y<-220||p.y>H+220||p.t>9)end('Lost in space');}}
  function draw(){const h=hole(),s=start(),q=gate();g.fillStyle='#050a1c';g.fillRect(0,0,W,H);let n=g.createRadialGradient(h.x,h.y,0,h.x,h.y,W*.5);n.addColorStop(0,'rgba(120,60,190,.42)');n.addColorStop(.5,'rgba(30,40,120,.22)');n.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=n;g.fillRect(0,0,W,H);
    for(const [x,y,r]of stars){g.fillStyle=`rgba(220,232,255,${.35+.4*Math.sin(t*2+x)})`;g.fillRect(x,y,r,r);}
    // black hole
    g.save();g.translate(h.x,h.y);g.rotate(-.35);for(let i=0;i<26;i++){const r=h.r*(1.25+i*.07);g.strokeStyle=`hsla(${36-i*.9},100%,${72-i*1.4}%,${.5-i*.017})`;g.lineWidth=2.4;g.beginPath();g.ellipse(0,0,r*1.35,r*.42,0,t*(2.2-i*.05)+i,t*(2.2-i*.05)+i+5);g.stroke();}
    g.fillStyle='#000';g.beginPath();g.arc(0,0,h.r,0,7);g.fill();g.strokeStyle='#ffdc9a';g.lineWidth=2.5;g.shadowColor='#ff9a3a';g.shadowBlur=16;g.beginPath();g.arc(0,0,h.r*1.06,0,7);g.stroke();for(let i=0;i<9;i++){const r=h.r*(1.25+i*.12);g.strokeStyle=`rgba(255,${200-i*9},${120-i*8},${.7-i*.06})`;g.lineWidth=2;g.beginPath();g.ellipse(0,0,r*1.35,r*.42,0,.1,3.04);g.stroke();}g.restore();
    for(const r of rocks()){g.save();g.translate(r.x,r.y);g.rotate(t*.3+r.x);g.fillStyle='#6c7088';g.beginPath();for(let i=0;i<9;i++){const a=i/9*6.283,k=r.r*(.82+.24*Math.sin(i*2.6+r.y));g.lineTo(Math.cos(a)*k,Math.sin(a)*k);}g.fill();g.fillStyle='rgba(20,22,40,.4)';g.beginPath();g.arc(r.r*.2,r.r*.15,r.r*.28,0,7);g.fill();g.restore();}
    // target gate, seen from the side
    for(const [r,c]of[[R[2],'#59c8ff'],[R[1],'#c79bff'],[R[0],'#ffd257']]){g.strokeStyle=c;g.lineWidth=4;g.shadowColor=c;g.shadowBlur=12;g.beginPath();g.ellipse(q.x,q.y,r*.3,r,0,0,7);g.stroke();}g.shadowBlur=0;
    if(aim){let [vx,vy]=throwV(),x=s.x,y=s.y;g.fillStyle='#ffd257';for(let i=0;i<46;i++){for(let j=0;j<2;j++){const [ax,ay]=accel(x,y);vx+=ax*.012;vy+=ay*.012;x+=vx*.012;y+=vy*.012;}if(i%2){g.globalAlpha=1-i/48;g.beginPath();g.arc(x,y,2.6,0,7);g.fill();}}g.globalAlpha=1;g.strokeStyle='rgba(255,210,87,.5)';g.lineWidth=2;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(aim.x,aim.y);g.stroke();}
    trail.forEach(([x,y],i)=>{g.fillStyle=`rgba(120,210,255,${i/trail.length*.7})`;g.beginPath();g.arc(x,y,1+i/trail.length*3,0,7);g.fill();});for(const d of dust){g.globalAlpha=Math.min(1,d.t*1.5);g.fillStyle=d.c;g.fillRect(d.x,d.y,3,3);}g.globalAlpha=1;
    const b=p||(left()>0?s:null);if(b){const a=p?Math.atan2(p.vy,p.vx):aim?Math.atan2(throwV()[1],throwV()[0]):-.25;g.save();g.translate(b.x,b.y);g.rotate(a);g.fillStyle='#ff8a3a';g.beginPath();g.moveTo(-9,-4);g.lineTo(-17-Math.random()*6,0);g.lineTo(-9,4);g.fill();g.fillStyle='#eef3fb';g.beginPath();g.moveTo(14,0);g.lineTo(2,-6);g.lineTo(-9,-6);g.lineTo(-9,6);g.lineTo(2,6);g.fill();g.fillStyle='#ff5a4a';g.beginPath();g.moveTo(14,0);g.lineTo(6,-4);g.lineTo(6,4);g.fill();g.fillStyle='#3a6fb0';g.fillRect(-7,-12,6,6);g.fillRect(-7,6,6,6);g.restore();
      if(!p&&!aim){g.strokeStyle=`rgba(255,210,87,${.5+.4*Math.sin(t*4)})`;g.lineWidth=2;g.beginPath();g.arc(s.x,s.y,24+Math.sin(t*4)*3,0,7);g.stroke();}}
    if(resT>0){g.font='700 26px "Chakra Petch",sans-serif';g.textAlign='center';g.fillStyle='#fff';g.shadowColor='#000';g.shadowBlur=10;g.fillText(tr(res),W/2,H*.24);g.shadowBlur=0;}}
  function loop(now){if(!run)return;const dt=Math.min(.04,(now-last)/1000||.016);last=now;step(dt);draw();requestAnimationFrame(loop);}
  canvas.addEventListener('pointerdown',e=>{if(p||left()<=0)return;aim=pos(e);try{canvas.setPointerCapture(e.pointerId);}catch(x){}});
  canvas.addEventListener('pointermove',e=>{if(aim)aim=pos(e);});canvas.addEventListener('pointercancel',()=>aim=null);
  canvas.addEventListener('pointerup',e=>{if(!aim)return;aim=pos(e);const [vx,vy]=throwV(),s=start();aim=null;if(Math.hypot(vx,vy)<60)return;store.set('shot',{day:today(),left:left()-1});p={x:s.x,y:s.y,px:s.x,vx,vy,t:0};trail=[];note('',left());});
  return{left,open(){run=true;last=performance.now();resize();note('',left());requestAnimationFrame(loop);},close(){run=false;aim=p=null;trail=[];clearTimeout(bye);if(Object.keys(kept()).length)flush(pay());},resize:()=>run&&resize(),_:{step,draw,gate,start,fire(vx,vy){const s=start();p={x:s.x,y:s.y,px:s.x,vx,vy,t:0};},get p(){return p;},get res(){return res;}}};}
