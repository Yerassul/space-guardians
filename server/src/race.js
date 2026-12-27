// Rated races. Lobby: one for the world, puts people of similar rating together. Room: one for each race. It passes on what the devices
// say, checks it, keeps the time by its own clock and changes the rating when the race is over. A room can also be opened by friends with a
// code: then people come and go, one of them chooses the track and starts, and the rating stays as it is.
import {DurableObject} from 'cloudflare:workers';
import {newRating,RACE_GIFT,RACE_PAY,POINTS,dayOf} from '../../js/catalog.js';
import {mayFly} from '../../js/economy.js';
import {who,ready,letter,word,within,shipsOf} from './data.js';
export const VERSION=3,MAX=6,LENGTH=6000; // LENGTH: as in js/track.js
const MAPS=['abyss','frozen','crimson','shattered','wormhole','emerald','graveyard','twinsuns','storm'],SHIPS=['scout','interceptor','hauler','breaker','voyager','sentinel','helios','crab','xeno'];
const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):d,put=(ws,d)=>{try{ws.send(JSON.stringify(d));}catch{}},shut=(ws,code=1000)=>{try{ws.close(code);}catch{}};
const read=e=>{try{if(typeof e.data!=='string'||e.data.length>2000)return null;const d=JSON.parse(e.data);return d&&typeof d==='object'?d:null;}catch{return null;}};
function socket(on){const [a,b]=Object.values(new WebSocketPair());b.accept();on(b);return new Response(null,{status:101,webSocket:a});}

// a ship, a paint or a flame that the player does not own is replaced by the free one
const plain=v=>String(v||'').slice(0,12).replace(/[^a-z]/g,''),FREE=['classic','ember','midnight'];
function look(d,p){const day=dayOf(Date.now(),p.tz),paint=plain(d.paint),flame=plain(d.flame);return{ship:SHIPS.includes(d.ship)&&mayFly(p.P,d.ship,day)?d.ship:'scout',paint:FREE.includes(paint)||p.P.items.includes('paint:'+paint)?paint:'classic',flame:p.P.items.includes('flame:'+flame)?flame:'blue'};}
export class Lobby extends DurableObject{
  q=[];timer=0;
  async fetch(){return socket(ws=>{let me=null;const late=setTimeout(()=>shut(ws,4000),10000);
    ws.addEventListener('message',async e=>{const d=read(e);if(!d||me||d.t!=='hi')return;me=1;clearTimeout(late);
      if(d.v!==VERSION){put(ws,{t:'no',why:'version'});return shut(ws,4001);}
      try{await ready(this.env);const p=await who(this.env,d.id,d.key);if(this.q.some(o=>o.id===p.id)){for(const o of this.q.filter(o=>o.id===p.id)){put(o.ws,{t:'no',why:'twice'});shut(o.ws,4002);}this.q=this.q.filter(o=>o.id!==p.id);}
        me={ws,id:p.id,name:p.name,rating:p.rating,...look(d,p),at:Date.now()};if(ws.readyState!==1)return;this.q.push(me);this.tell();this.run();}
      catch(x){put(ws,{t:'no',why:x.message==='sign'||x.message==='banned'?x.message:'broken'});shut(ws,4003);}});
    const out=()=>{clearTimeout(late);if(me&&me.ws){const n=this.q.length;this.q=this.q.filter(o=>o!==me);if(this.q.length!==n)this.tell();}};ws.addEventListener('close',out);ws.addEventListener('error',out);});}
  tell(){for(const o of this.q)put(o.ws,{t:'q',n:this.q.length});}
  run(){if(!this.timer)this.timer=setInterval(()=>this.match().catch(e=>console.error(e.stack)),1000);}
  // the longer someone waits, the wider the search: 100 points at first, everyone after about half a minute
  async match(){const now=Date.now();if(!this.q.length){clearInterval(this.timer);this.timer=0;return;}
    for(const a of[...this.q]){if(!this.q.includes(a))continue;const w=now-a.at,reach=o=>Math.abs(o.rating-a.rating)<=100+Math.max(w,now-o.at)/1000*(w>30000?1e3:25),l=[a,...this.q.filter(o=>o!==a&&reach(o)).sort((x,y)=>Math.abs(x.rating-a.rating)-Math.abs(y.rating-a.rating))].slice(0,MAX);
      if(l.length<2||l.length<MAX&&w<(this.env.TEST_STORE==='1'?1500:9000))continue; // a few seconds for more people to come
      this.q=this.q.filter(o=>!l.includes(o));const id=this.env.ROOM.newUniqueId(),map=MAPS[Math.random()*MAPS.length|0],folk=l.map((o,i)=>({n:'p'+(i+1),k:word(20),id:o.id,name:o.name,rating:o.rating,ship:o.ship,paint:o.paint,flame:o.flame}));
      await this.env.ROOM.get(id).setup({map,folk});l.forEach((o,i)=>{put(o.ws,{t:'match',room:id.toString(),k:folk[i].k});setTimeout(()=>shut(o.ws),3000);});}
    this.tell();}}

const FRESH=()=>({loaded:false,p:0,at:0,done:0,bad:0,jump:undefined,rk:0,cheat:false,never:false,ready:false});
export class Room extends DurableObject{
  R=null;
  async setup(r){this.R={...r,step:'meet',goAt:0,first:0,over:false};for(const p of r.folk)Object.assign(p,FRESH(),{ws:null,gone:false,off:0,count:0,sec:0});this.until=setTimeout(()=>this.begin(),12000);this.beat=setInterval(()=>this.tick(),1000);}
  async fetch(q){const u=new URL(q.url);if(u.pathname.includes('/friends/'))return this.friends(u.searchParams.has('new'));const k=u.searchParams.get('k'),R=this.R,p=R&&!R.over&&R.folk.find(o=>o.k===k);
    return socket(ws=>{if(!p||p.gone){put(ws,{t:'no',why:'over'});return shut(ws,4004);}if(p.ws)shut(p.ws,4002);p.ws=ws;p.off=0;
      put(ws,{t:'you',id:p.n});this.room();if(R.step!=='meet')put(ws,{t:'start',map:R.map,again:true});if(R.goAt)put(ws,{t:'go',ms:Date.now()-R.goAt});
      ws.addEventListener('message',e=>{const d=read(e);if(d&&p.ws===ws)this.hear(p,d);});const off=()=>{if(p.ws===ws){p.ws=null;p.off=Date.now();}};ws.addEventListener('close',off);ws.addEventListener('error',off);
      if(R.step==='meet'&&R.folk.every(o=>o.ws))this.begin();});}
  // ---- a room of friends ----
  friends(fresh){return socket(ws=>{let p=null;const late=setTimeout(()=>shut(ws,4000),10000),no=why=>{put(ws,{t:'no',why});shut(ws,4001);};
    ws.addEventListener('message',async e=>{const d=read(e);if(!d)return;if(p){if(p!==1&&p.ws===ws)this.hear(p,d);return;}if(d.t!=='hi')return;p=1;clearTimeout(late);if(d.v!==VERSION)return no('version');
      let a;try{await ready(this.env);a=await who(this.env,d.id,d.key);}catch(x){return no(x.message==='sign'||x.message==='banned'?x.message:'broken');}if(ws.readyState!==1)return;
      const R=this.R??=fresh?{friends:true,step:'wait',map:'abyss',goAt:0,first:0,over:false,folk:[],n:0}:null;if(!R)return no('no_room');const was=R.folk.find(o=>o.id===a.id&&!o.gone);
      if(!was){if(fresh&&R.folk.some(o=>!o.gone))return no('again');if(R.folk.filter(o=>!o.gone).length>=MAX)return no('full');if(R.step!=='wait')return no('started');}else if(was.ws)shut(was.ws,4002);
      p=was||{n:'p'+ ++R.n,k:'',id:a.id,...FRESH(),gone:false,off:0,count:0,sec:0};p.own=a;Object.assign(p,look(d,a),{ws,off:0,name:a.name,rating:a.rating});if(!was)R.folk.push(p);
      this.beat??=setInterval(()=>this.tick(),1000);put(ws,{t:'you',id:p.n});this.room();if(R.step!=='wait'){put(ws,{t:'start',map:R.map,again:true});if(R.goAt)put(ws,{t:'go',ms:Date.now()-R.goAt});}});
    const off=()=>{clearTimeout(late);if(p&&p!==1&&p.ws===ws){p.ws=null;p.off=Date.now();if(this.R.step==='wait')this.drop(p);}};ws.addEventListener('close',off);ws.addEventListener('error',off);});}
  host(){return this.R.folk.find(p=>!p.gone);}
  plan(p,d){const R=this.R,boss=this.host()===p;if(d.t==='ready')p.ready=!!d.v;else if(d.t==='me'){shipsOf(this.env,p.own).then(()=>{if(this.R?.step==='wait'&&!p.gone){Object.assign(p,look(d,p.own));this.room();}}).catch(()=>{});return;}else if(d.t==='map'&&boss&&MAPS.includes(d.map))R.map=d.map;
    else if(d.t==='begin'&&boss&&R.folk.filter(o=>!o.gone).length>1&&R.folk.every(o=>o===p||o.gone||o.ready)){for(const o of R.folk)Object.assign(o,FRESH());Object.assign(R,{step:'load',goAt:0,first:0});this.all({t:'start',map:R.map});this.until=setTimeout(()=>this.go(),40000);return;}else return;this.room();}
  rest(){const R=this.R;R.folk=R.folk.filter(p=>!p.gone);for(const p of R.folk)Object.assign(p,FRESH());R.step='wait';if(!R.folk.length){clearInterval(this.beat);this.beat=undefined;this.R=null;}else this.room();}
  all(d,skip){for(const o of this.R.folk)if(o!==skip&&o.ws)put(o.ws,d);}
  room(){this.all({t:'room',map:this.R.map,host:this.R.friends?this.host()?.n:'',list:this.R.folk.filter(o=>!o.gone).map(o=>({id:o.n,pid:o.id,name:o.name,ship:o.ship,paint:o.paint,flame:o.flame,rating:o.rating,ready:!this.R.friends||o.ready}))});}
  begin(){const R=this.R;if(R.step!=='meet')return;clearTimeout(this.until);for(const p of R.folk)if(!p.ws)p.gone=true;if(R.folk.filter(p=>!p.gone).length<2)return this.cancel();R.step='load';this.room();this.all({t:'start',map:R.map});this.until=setTimeout(()=>this.go(),40000);}
  go(){const R=this.R;if(R.step!=='load')return;clearTimeout(this.until);for(const p of R.folk)if(!p.loaded&&!p.gone){p.gone=true;p.never=true;this.all({t:'gone',id:p.n});if(p.ws)shut(p.ws,4005);}if(R.folk.filter(p=>!p.gone).length<2)return this.cancel();R.step='race';R.goAt=Date.now()+5000;for(const p of R.folk)p.at=R.goAt;this.all({t:'go',ms:-5000});}
  hear(p,d){const R=this.R,now=Date.now(),s=now/1000|0;if(p.sec!==s){p.sec=s;p.count=0;}if(++p.count>60){if(p.count>240){this.drop(p);}return;}
    if(R.step==='wait'){if(d.t==='leave')return this.drop(p);return this.plan(p,d);}
    if(d.t==='loaded'){p.loaded=true;if(R.step==='load'&&R.folk.every(o=>o.gone||o.loaded))this.go();return;}
    if(d.t==='leave')return this.drop(p);
    if(R.step!=='race'||p.done||p.gone||now<R.goAt-500)return;
    if(d.t==='s'){const to=num(d.p,-100,9000),dt=Math.max(.02,(now-p.at)/1000);
      // no ship flies faster than this; one warp jump of 200 every few seconds is allowed for
      p.jump=Math.min(260,(p.jump??260)+dt*30);const more=to-p.p-dt*570;if(more>0){if(more>p.jump+40){p.bad++;p.jump=0;if(p.bad>4){p.cheat=true;return this.drop(p,'cheat');}return;}p.jump-=more;}
      p.p=to;p.at=now;d.id=p.n;d.t='s';this.all(d,p);return;}
    if(d.t==='hit'){const o=R.folk.find(o=>o.n===d.to);if(!o||o.gone||o.done||!o.ws||Math.abs(o.p-p.p)>520)return;if(d.rocket){p.rk=(p.rk||0)+1;if(p.rk>5+(now-R.goAt)/2500)return;}put(o.ws,{t:'hit',from:p.n,to:o.n,dmg:num(d.dmg,0,60),rocket:!!d.rocket});return;}
    if(d.t==='mine')return this.all({t:'mine',from:p.n,id:String(d.id).slice(0,24),p:num(d.p,0,9000),x:num(d.x,-40,40),y:num(d.y,-20,20)},p);
    if(d.t==='boom')return this.all({t:'boom',from:p.n,id:String(d.id).slice(0,40)},p);
    if(d.t==='out')return this.all({t:'out',from:p.n,by:String(d.by||'').slice(0,8)},p);
    if(d.t==='done'){const t=(now-R.goAt)/1000;if(p.p<LENGTH-260||t<20){p.bad++;return;}p.done=t;R.first||=now;this.all({t:'done',from:p.n,time:t});this.end();}}
  drop(p,why){if(p.gone)return;p.gone=true;this.all({t:'gone',id:p.n},p);if(p.ws){if(why)put(p.ws,{t:'no',why});shut(p.ws,4006);}p.ws=null;if(this.R.step==='wait')this.rest();else if(this.R.step==='load'&&this.R.folk.every(o=>o.gone||o.loaded))this.go();else this.end();}
  tick(){const R=this.R,now=Date.now();if(!R||R.over||R.step==='wait')return;for(const p of R.folk)if(!p.gone&&!p.ws&&p.off&&now-p.off>20000&&!p.done)this.drop(p);if(R.step==='meet'||R.step==='load')return;if(R.first&&now-R.first>45000||now-R.goAt>300000)this.end(true);else this.end();}
  cancel(){if(this.R.friends){this.all({t:'alone'});return this.rest();}this.R.over=true;clearTimeout(this.until);clearInterval(this.beat);this.all({t:'no',why:'alone'});for(const p of this.R.folk)if(p.ws)shut(p.ws);}
  end(now){const R=this.R;if(R.over||R.step!=='race'||!now&&!R.folk.every(p=>p.done||p.gone))return;if(R.friends){R.step='wait';this.ctx.waitUntil(this.treat(this.order().filter(p=>p.done)).catch(e=>console.error(e.stack)));this.all({t:'result',rows:this.order().map((p,i)=>({id:p.n,pid:p.id,name:p.name,ship:p.ship,place:i+1,time:p.done,rating:p.rating,delta:0}))});return this.rest();}R.over=true;clearInterval(this.beat);this.ctx.waitUntil(this.settle().catch(e=>{console.error(e.stack);this.all({t:'no',why:'broken'});}));}
  // friends fly for a smaller prize, ten races a day
  async treat(l){const now=Date.now();for(const [i,p] of l.entries())if(await within(this.env,'fr:'+p.id,10,86400))await this.env.DB.batch(letter(this.env,`fr:${this.ctx.id}:${now}:${p.id}`,p.id,'Race with friends',{credits:RACE_PAY[i]>>1,xp:POINTS.race,task:'online'}));}
  // finished by time, then the rest by distance; whoever left is behind everyone who stayed
  order(){return this.R.folk.filter(p=>!p.never).sort((a,b)=>(b.done>0)-(a.done>0)||(a.done&&b.done?a.done-b.done:a.gone-b.gone||b.p-a.p));}
  async settle(){const R=this.R,env=this.env,day=dayOf(Date.now(),0),l=this.order(),some=l.some(p=>p.done);
    // the same two people can win points from each other only five times a day
    const many=new Set();if(some)for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const [a,b]=[l[i].id,l[j].id].sort(),r=await env.DB.prepare('INSERT INTO pairs(day,a,b,n) VALUES(?,?,?,1) ON CONFLICT(day,a,b) DO UPDATE SET n=n+1 RETURNING n').bind(day,a,b).first();if(r.n>5)many.add(a+b).add(b+a);}
    const rows=l.map((p,i)=>{const o=some?l.filter(q=>q!==p&&!many.has(p.id+q.id)).map(q=>({rating:q.rating,won:l.indexOf(q)<i})):[],to=newRating(p.rating,o);return{p,place:i+1,delta:to-p.rating};});
    const todo=[];for(const r of rows){todo.push(env.DB.prepare('UPDATE players SET rating=max(100,rating+?),games=games+1,wins=wins+?,cheats=cheats+? WHERE id=?').bind(r.delta,r.place===1&&some?1:0,r.p.cheat?1:0,r.p.id));
      if(r.p.done)todo.push(...letter(env,`race:${this.ctx.id}:${r.p.id}`,r.p.id,'Rated race',{credits:RACE_PAY[r.place-1],xp:POINTS.online,task:'online'}),...letter(env,`first:${day}:${r.p.id}`,r.p.id,'First rated race today',RACE_GIFT));}
    if(some)await env.DB.batch(todo);
    const list=rows.map(r=>({id:r.p.n,pid:r.p.id,name:r.p.name,ship:r.p.ship,place:r.place,time:r.p.done,rating:r.p.rating+(some?r.delta:0),delta:some?r.delta:0}));
    for(const r of rows)if(r.p.ws){put(r.p.ws,{t:'result',rows:list,me:r.p.n});setTimeout(()=>shut(r.p.ws),1500);}}
}
