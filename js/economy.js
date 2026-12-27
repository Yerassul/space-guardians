// The rules of everything a player owns: credits, diamonds, ships, upgrades, missions, gifts, tasks, the season pass.
// One set of rules for two places. The server (server/src/data.js) runs them on the player's record and is the only one that counts;
// without a server address the game runs the same rules on the device, so that it can be tried.
// P: the player's record. c: {now, day}: the time of the server and the player's own date. Every act changes P and returns what the game should show.
import {OPEN,GOODS,PACKS,SHIP_COST,START_GEMS,MARKS,SHOT_MAX,PASS,POINTS,TASK_GIFT,TASK_POINTS,ALL_TASKS,tasksOf,costOf,guestShip,gift} from './catalog.js';
import {MISSIONS,BATTLES,DIFF,stars} from './missions.js';
import {contract,offers as loadsFor,route,WORLD} from './galaxy.js';
import {RANGE} from './skills.js';
export const UPG_COST=[200,450,900,1600,2800],PARTS=['engine','turn','cannon','hull','shield','rack','cargo','seats','core'],PRIZE=[500,320,200,120,70,40];
export const MAP_IDS=['abyss','frozen','crimson','shattered','wormhole','emerald','graveyard','twinsuns','storm'];
const no=e=>{throw new Error(e);},obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},int=(v,a,b,d=a)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):d;
const SHIPS=Object.keys(RANGE);

// ---- a record, new or read back. Anything damaged or impossible goes back to its start ----
export function record(v){v=obj(v);const few=(o,key,val)=>Object.fromEntries(Object.entries(obj(o)).filter(([k])=>key(k)).map(([k,x])=>[k,val(x)]).filter(([,x])=>x!==undefined)),gain=g=>few(g,k=>['credits','gems','parts'].includes(k),x=>int(x,0,1e6)||undefined);
  const cal=obj(v.cal),shot=obj(v.shot),day=obj(v.today),ps=obj(v.pass),str=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  return{gems:int(v.gems,-1e6,1e7,START_GEMS),credits:int(v.credits,0,1e8),parts:int(v.parts,0,1e5),items:[...new Set((Array.isArray(v.items)?v.items:[]).filter(i=>GOODS[i]?.item||i==='paint:aurora'||i==='flame:plasma'))],
    upg:few(v.upg,k=>SHIPS.includes(k),x=>few(x,k=>PARTS.includes(k),L=>int(L,0,5))),missions:few(v.missions,k=>[...MISSIONS,...BATTLES].some(m=>m.id===k),x=>int(x,1,3)),
    loc:WORLD[v.loc]?v.loc:'dune',runs:int(v.runs,0,1e7),race:few(v.race,k=>MAP_IDS.includes(k),x=>int(x,1,6)),tut:int(v.tut,0,2),
    inbox:(Array.isArray(v.inbox)?v.inbox:[]).map(r=>({id:int(obj(r).id,0,1e9),src:str(obj(r).src,80)||'Earlier rewards',g:gain(obj(r).g),at:int(obj(r).at,0,1e14)})).filter(r=>Object.keys(r.g).length).slice(0,80),n:int(v.n,0,1e9),
    cal:{m:str(cal.m,7),d:(Array.isArray(cal.d)?cal.d:[]).filter(x=>x>0&&x<32).slice(0,31),last:str(cal.last,10)},shot:{day:str(shot.day,10),n:int(shot.n,0,3),g:gain(shot.g)},
    today:{d:str(day.d,10),n:few(day.n,()=>true,x=>int(x,0,1e6)),done:(Array.isArray(day.done)?day.done:[]).slice(0,3),cr:int(day.cr,0,1e7)},pass:{s:str(ps.s,7),xp:int(ps.xp,0,1e6),paid:!!ps.paid,got:int(ps.got,0,PASS.levels),gotP:int(ps.gotP,0,PASS.levels)},
    flight:v.flight&&typeof v.flight==='object'?v.flight:null,did:(Array.isArray(v.did)?v.did:[]).slice(-6)};}

export const has=(P,id)=>id==='ship:scout'||id==='map:abyss'||OPEN.ships&&id.startsWith('ship:')||OPEN.maps&&id.startsWith('map:')||P.items.includes(id);
export const mayFly=(P,ship,day)=>has(P,'ship:'+ship)||guestShip(day)===ship;
export const level=P=>Math.min(PASS.levels,Math.floor(P.pass.xp/PASS.step));
const units=(P,ship,key,part)=>{const [a,b]=RANGE[ship][key];return Math.round(a+(b-a)*((P.upg[ship]||{})[part]||0)/5);};
export const room=(P,ship)=>({cargo:units(P,ship,'cargo','cargo'),seats:units(P,ship,'seats','seats')});
export const cleared=P=>MISSIONS.filter(m=>P.missions[m.id]).length;

function bank(P,g){for(const k of['credits','gems','parts'])if(g[k])P[k]+=g[k];}
export function post(P,src,g,c){const q={};for(const k of['credits','gems','parts'])if(g[k]>0)q[k]=Math.floor(g[k]);if(!Object.keys(q).length)return;P.inbox.unshift({id:++P.n,src,g:q,at:c.now});
  while(P.inbox.length>80){const a=P.inbox.pop(),b=P.inbox.pop();for(const k in a.g)b.g[k]=(b.g[k]||0)+a.g[k];b.src='Earlier rewards';P.inbox.push(b);}}
// a new day and a new month
export function turn(P,c){const m=c.day.slice(0,7);if(P.today.d!==c.day)P.today={d:c.day,n:{},done:[],cr:0};if(P.pass.s!==m)P.pass={s:m,xp:0,paid:false,got:0,gotP:0};if(P.cal.m!==m)P.cal={m,d:[],last:P.cal.last};if(P.shot.day!==c.day)P.shot={day:c.day,n:0,g:{}};return P;}
function levels(P,c){const L=level(P),out=[];const put=(g,l)=>{if(g.item){if(has(P,g.item))g=PASS.instead;else{P.items.push(g.item);out.push(g.item);return;}}post(P,`Season pass, level ${l}`,g,c);};
  while(P.pass.got<L)put(PASS.free(++P.pass.got),P.pass.got);if(P.pass.paid)while(P.pass.gotP<L)put(PASS.paid(++P.pass.gotP),P.pass.gotP);return out;}
export function points(P,n,c){P.pass.xp+=n;return levels(P,c);}
// what a flight adds to the tasks of the day
export function progress(P,add,c){const done=[],T=tasksOf(c.day);for(const k in add)P.today.n[k]=(P.today.n[k]||0)+add[k];
  for(const [k,n] of T)if(!P.today.done.includes(k)&&(P.today.n[k]||0)>=n){P.today.done.push(k);done.push(k);post(P,'Task of the day',TASK_GIFT,c);points(P,TASK_POINTS,c);if(P.today.done.length===T.length)post(P,'All tasks of the day',ALL_TASKS,c);}return done;}

// ---- flights. A flight is announced before it starts and reported when it ends; the time between the two is measured by the server ----
const find=id=>MISSIONS.find(m=>m.id===id)||BATTLES.find(m=>m.id===id);
function plan(P,f){if(f.kind==='mission'){const m=find(f.m);if(!m)no('bad');return m;}if(f.kind==='cargo')return contract(f.from,f.to,f.load,f.st,f.runs);return null;}
// the shortest time in which such a flight can be won at all, in seconds: far below what a good pilot needs
function least(f,m){if(!m)return f.kind==='race'?22:f.kind==='train'?12:0;const n=m.n;return{deliver:n*2.2,collect:n*.3,gates:n*1.1,hunt:n*.6,survive:n*.9,pirates:n*1.5,defend:60,attack:30}[m.type]||0;}
export const ACT={
  fly(P,b,c){const ship=SHIPS.includes(b.ship)?b.ship:'scout';if(!mayFly(P,ship,c.day))no('ship');const diff=Object.hasOwn(DIFF,b.diff)?b.diff:'normal',f={id:++P.n,kind:b.kind,ship,diff,at:c.now};
    if(b.kind==='mission'){const i=MISSIONS.findIndex(m=>m.id===b.m);if(i<0?!BATTLES.some(m=>m.id===b.m):!OPEN.missions&&i>cleared(P)+1)no('bad');f.m=b.m;if(i>=0&&!has(P,'map:'+MISSIONS[i].map))no('map');}
    else if(b.kind==='cargo'){if(!WORLD[b.to]||!route(P.loc,b.to)||!loadsFor(b.to,P.runs).includes(b.load))no('bad');Object.assign(f,{from:P.loc,to:b.to,load:b.load,runs:P.runs,st:room(P,ship)});}
    else if(b.kind==='race'||b.kind==='endless'){if(!MAP_IDS.includes(b.map))no('bad');if(!has(P,'map:'+b.map))no('map');f.map=b.map;}else if(b.kind!=='train')no('bad');
    P.flight=f;return{flight:f.id};},
  // r: {id, win, score, crystals, kills, bosses, place, hull 0..1, left, cargo 0..100, base 0..1, downs, land 0..2}
  land(P,b,c){const f=P.flight;if(!f||f.id!==b.id)no('flight');P.flight=null;const sec=(c.now-f.at)/1000,m=plan(P,f),win=!!b.win,D=DIFF[f.diff],num=(v,a,z)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(z,v)):a;if(sec>4*3600)no('flight');
    const bosses=int(b.bosses,0,400);if(win&&sec<least(f,m)||bosses*7>sec)return{strike:true,prize:{}};
    // points turn into credits, but never faster than the best flights ever do
    const crystals=int(b.crystals,0,Math.ceil(sec*6)),kills=int(b.kills,0,Math.ceil(sec*.8)),boss=f.kind==='endless'?150*bosses*(bosses+1):0;let credits=Math.min(int(b.score,0,1e8)/20+crystals+kills*(m&&m.siege?10:40),sec*22+150)+boss,parts=0,st=-1,land=0,src='Endless flight',xp=0;const add={fly:1,crystals};
    if(m){src=m.name;if(win){const left=f.kind==='mission'&&m.time?Math.min(num(b.left,0,1e4),m.time*D.time-least(f,m)):num(b.left,0,1e4);st=stars(m,{hull:num(b.hull,0,1),left,cargo:num(b.cargo,0,100),gems:crystals,base:num(b.base,0,1),downs:int(b.downs,0,99)});add.win=1;
        if(f.kind==='cargo'){credits+=m.pay*D.pay*num(b.cargo,0,100)/100;P.loc=f.to;P.runs++;add.deliver=1;}else{const old=P.missions[m.id]||0;credits+=m.pay*D.pay*(old?.25:1);if(m.type==='deliver')add.deliver=1;if(st>old)P.missions[m.id]=st;}
        add.stars=st;if(int(b.land,0,2)&&m.to&&!m.siege){land=Math.round(m.pay*.1*int(b.land,0,2));credits+=land;}xp=POINTS.win;}else{st=0;xp=sec>25?POINTS.lose:0;}}
    else if(f.kind==='train'){src='Training flight';credits=0;if(win&&P.tut<2){P.tut=2;credits=300;parts=1;}xp=win?POINTS.lose:0;delete add.fly;}
    else if(f.kind==='race'){src='Race, '+f.map;const n=win?int(b.place,1,6,6):6;credits+=PRIZE[n-1]*D.pay;if(n<4)add.race=1;if(!P.race[f.map]||n<P.race[f.map])P.race[f.map]=n;xp=POINTS.race;}
    else{if(bosses)add.boss=bosses;xp=Math.min(60,Math.floor(sec/6));}
    if(sec<8&&!win)delete add.fly;credits=Math.min(Math.floor(credits),Math.max(0,60000-P.today.cr));P.today.cr+=credits; // more than anyone can fly for in a day
    const prize={credits,parts},items=points(P,xp,c);post(P,src,prize,c);const tasks=progress(P,add,c);return{prize,stars:st,land,xp,tasks,items};},
  claim(P,_,c){if(P.cal.last>=c.day)no('taken');const n=+c.day.slice(8),g=gift(n);P.cal.d.push(n);P.cal.last=c.day;const k=P.cal.d.length,mark=MARKS[k],all={...g};post(P,'Daily gift',g,c);if(mark){post(P,`${k} gifts this month`,mark,c);for(const q in mark)all[q]=(all[q]||0)+mark[q];}return{got:all};},
  // hits: what the probes of Gravity Shot reached
  shot(P,b,c){const l=(Array.isArray(b.hits)?b.hits:[]).slice(0,3-P.shot.n),G={bull:{parts:1},great:{gems:1},good:{credits:200}},got={};P.shot.n+=l.length;for(const h of l){let g=G[h];if(!g)continue;let k=Object.keys(g)[0];if((P.shot.g[k]||0)+g[k]>SHOT_MAX[k]){k='credits';g=G.good;if((P.shot.g[k]||0)+g[k]>SHOT_MAX[k])continue;}P.shot.g[k]=(P.shot.g[k]||0)+g[k];got[k]=(got[k]||0)+g[k];}post(P,'Gravity Shot',got,c);return{got};},
  buy(P,b,c){const G=Object.hasOwn(GOODS,b.what)&&GOODS[b.what];if(!G)no('bad');const cost=costOf(b.what,c.day);if(b.cost!==undefined&&b.cost!==cost)no('price');if(G.item&&has(P,b.what)||b.what==='pass'&&P.pass.paid)no('yours');if(b.coins&&G.coins){if(P.credits<G.coins)no('credits');P.credits-=G.coins;}else{if(P.gems<cost)no('poor');P.gems-=cost;}
    if(G.item)P.items.push(b.what);bank(P,{credits:G.credits||0,parts:G.parts||0});let items=[];if(b.what==='pass'){P.pass.paid=true;items=levels(P,c);}return{got:{credits:G.credits||0,parts:G.parts||0},items};},
  up(P,b){const {ship,part}=b;if(!SHIPS.includes(ship)||!PARTS.includes(part))no('bad');if(!has(P,'ship:'+ship))no('ship');const u=P.upg[ship]??={},L=u[part]||0;if(L>=5)no('bad');if(b.use){if(P.parts<1)no('poor');P.parts--;}else{if(P.credits<UPG_COST[L])no('credits');P.credits-=UPG_COST[L];}u[part]=L+1;return{};},
  take(P,b){const l=b.id===undefined?P.inbox:P.inbox.filter(r=>r.id===b.id),got={};if(!l.length)return{got};for(const r of l)for(const k in r.g)got[k]=(got[k]||0)+r.g[k];bank(P,got);P.inbox=P.inbox.filter(r=>!l.includes(r));return{got,n:l.length};},
  skip(P){if(!P.tut)P.tut=1;return{};}};
// what a letter of the server brings: prizes of online races, seasons and the diamond card
export function letter(P,l,c){post(P,l.src,l.g,c);if(l.g.xp)points(P,l.g.xp,c);if(l.g.task)progress(P,{[l.g.task]:1,fly:1},c);}
// a paid pack. again: this heap was bought before
export function paid(P,sku,again){const K=PACKS[sku],g={gems:(K.gems||0)*(K.twice&&!again?2:1),parts:K.parts||0};bank(P,g);if(K.item&&!has(P,K.item))P.items.push(K.item);return g;}
// a press that is sent twice (the answer was lost on the way) counts once
export function act(P,name,b,c){const was=b.nonce&&P.did.find(d=>d.k===b.nonce);if(was)return was.r;turn(P,c);const r=ACT[name](P,b,c);if(b.nonce){P.did.push({k:b.nonce,r});P.did=P.did.slice(-6);}return r;}
