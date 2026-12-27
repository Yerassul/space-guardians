// Space Guardians server. The rule behind every line: the device may ask, only the server gives.
import {GAME,PACKS,cleanName,badName,dayOf} from '../../js/catalog.js';
import {act,ACT,paid} from '../../js/economy.js';
import {ready,who,view,hash,within,change,collect,line,Oops} from './data.js';
import {mailOn,googleOn,sendCode,byCode,byGoogle,googleBack,enter,wipe} from './login.js';
import {playOn,check,consume,refunds} from './play.js';
import {page} from './page.js';
export {Lobby,Room} from './race.js';
const zone=v=>Math.max(-720,Math.min(840,Math.round(Number(v)||0)));
// The pages that may talk to this server: its own, and those named in ORIGINS. A changed copy of the game on another site gets no answer.
const homes=(env,u)=>[u.origin+'/',...String(env.ORIGINS||'').split(/[\s,]+/).filter(Boolean)];
const known=(env,u,o)=>!o||env.TEST_STORE==='1'||homes(env,u).some(h=>new URL(h).origin===o);

// ---- what a signed-in player may ask for, besides the acts of js/economy.js ----
const DO={
  async me(env,p,b){const tz=zone(b.tz);if(b.tz!==undefined&&tz!==p.tz&&Date.now()-p.tz_at>6048e5){await env.DB.prepare('UPDATE players SET tz=?,tz_at=? WHERE id=?').bind(tz,Date.now(),p.id).run();p.tz=tz;p.tz_at=Date.now();}await collect(env,p);},
  async name(env,p,b){const n=cleanName(b.name);if(badName(n))throw new Oops('bad_name');if(n!==p.name){if(!await within(env,'name:'+p.id,10,86400))throw new Oops('slow',429);await env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind(n,p.id).run();p.name=n;}},
  async pay(env,p,b){const K=Object.hasOwn(PACKS,b.sku)&&PACKS[b.sku],t=String(b.token||'');if(!K||t.length<8||t.length>2000)throw new Oops('bad');
    const was=await env.DB.prepare('SELECT * FROM orders WHERE token=?').bind(t).first();if(was){if(was.player!==p.id)throw new Oops('used',409);if(was.state==='new'&&was.store==='play'&&await consume(env,was.sku,t))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(t).run();return{sku:was.sku};}
    let order='';if(b.store==='play'){if(!playOn(env))throw new Oops('store_off',503);order=(await check(env,b.sku,t)).order;}else if(b.store==='test'&&env.TEST_STORE==='1')order='test';else throw new Oops('store_off',503);
    const again=!!(await env.DB.prepare("SELECT 1 x FROM orders WHERE player=? AND sku=? AND state!='void'").bind(p.id,b.sku).first()),day=dayOf(Date.now(),p.tz);let g;
    // one batch is one transaction: the order and what it brings come together or not at all
    try{await change(env,p,b.sku,P=>{g=paid(P,b.sku,again);},(rev,here)=>[env.DB.prepare(`INSERT INTO orders(token,player,store,sku,gems,order_id,state,at) SELECT ?3,?1,?4,?5,?6,?7,'new',?8 WHERE ${here}`).bind(p.id,rev,t,b.store,b.sku,g.gems,order,Date.now()),
      ...(K.card?[env.DB.prepare(`UPDATE players SET card_paid=CASE WHEN card_until>=?3 THEN card_paid ELSE date(?3,'-1 day') END,card_until=CASE WHEN card_until>=?3 THEN date(card_until,?4) ELSE date(?3,?5) END WHERE id=?1 AND rev=?2`).bind(p.id,rev,day,`+${K.card} days`,`+${K.card-1} days`)]:[])]);}
    catch(e){if(/UNIQUE/.test(e.message))throw new Oops('used',409);throw e;}
    if(b.store==='test'||await consume(env,b.sku,t))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(t).run();return{sku:b.sku,got:g};},
  async save(env,p,b){const s=JSON.stringify(b.data??null);if(s.length>30000||s[0]!=='{')throw new Oops('bad');if(!await within(env,'save:'+p.id,60,86400))throw new Oops('slow',429);await env.DB.prepare('INSERT INTO saves(player,data,at) VALUES(?1,?2,?3) ON CONFLICT(player) DO UPDATE SET data=?2,at=?3').bind(p.id,s,Date.now()).run();return{ok:1};},
  // a name is hidden by itself after three different players with some races behind them reported it
  async report(env,p,b){const about=String(b.about||''),q=await env.DB.prepare('SELECT id,name FROM players WHERE id=?').bind(about).first();if(!q||about===p.id)throw new Oops('bad');if(!await within(env,'rep:'+p.id,10,86400))throw new Oops('slow',429);
    await env.DB.prepare('INSERT OR IGNORE INTO reports(about,by,why,name,at) VALUES(?,?,?,?,?)').bind(about,p.id,b.why==='cheat'?'cheat':'name',q.name,Date.now()).run();
    const n=(await env.DB.prepare("SELECT count(*) n FROM reports r JOIN players p ON p.id=r.by WHERE r.about=? AND r.why='name' AND r.name=? AND p.games>0").bind(about,q.name).first()).n;if(n>=3)await env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind('Pilot '+about.slice(0,4),about).run();return{ok:1};},
  async board(env,p){const now=p.season,top=(await env.DB.prepare('SELECT id,name,rating,games,wins FROM players WHERE season=? AND games>0 AND banned=0 ORDER BY rating DESC,wins DESC LIMIT 100').bind(now).all()).results,
      place=p.games?1+(await env.DB.prepare('SELECT count(*) n FROM players WHERE season=? AND games>0 AND banned=0 AND rating>?').bind(now,p.rating).first()).n:0;return{top,place};},
  async erase(env,p){await wipe(env,p.id);return{ok:1};}};
const QUIET=new Set(['board','report','save','erase']); // these answer without the player's card

async function body(q){if(Number(q.headers.get('content-length')||0)>40000)throw new Oops('big',413);const t=await q.text();if(t.length>40000)throw new Oops('big',413);try{const b=JSON.parse(t||'{}');return b&&typeof b==='object'&&!Array.isArray(b)?b:{};}catch{throw new Oops('bad');}}
async function answer(q,env,json){const u=new URL(q.url),path=u.pathname,from=q.headers.get('origin');
  if(path==='/v1/google'&&q.method==='POST'){await ready(env);return googleBack(q,env,homes(env,u));} // comes from Google's page
  if(!known(env,u,from))throw new Oops('origin',403);if(q.method==='OPTIONS')return json({});
  if(path==='/v1/status')return json({game:'Space Guardians',ok:1,v:GAME,sign:{google:googleOn(env),mail:mailOn(env),home:from?Math.max(0,homes(env,u).findIndex(h=>new URL(h).origin===from)):0},shops:{play:playOn(env),test:env.TEST_STORE==='1'}});
  if(path==='/delete'&&q.method==='GET')return page();
  const ip=(await hash(dayOf(Date.now(),0)+(q.headers.get('cf-connecting-ip')||'local'))).slice(0,24); // the address itself is never stored
  if(env.CALLS&&env.TEST_STORE!=='1'&&!(await env.CALLS.limit({key:q.headers.get('authorization')?.slice(7,17)||ip})).success)throw new Oops('slow',429);
  await ready(env);
  if(path==='/v1/queue'){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.LOBBY.get(env.LOBBY.idFromName('world')).fetch(q);}
  const room=path.match(/^\/v1\/room\/([0-9a-f]{64})$/);if(room){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.ROOM.get(env.ROOM.idFromString(room[1])).fetch(q);}
  const code=path.match(/^\/v1\/friends\/([A-Z0-9]{5})$/);if(code){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.ROOM.get(env.ROOM.idFromName('friends-'+code[1])).fetch(q);}
  if(q.method!=='POST')throw new Oops('none',404);const b=await body(q);
  if(path==='/v1/code')return json(await sendCode(env,b,ip));
  if(path==='/v1/delete'){const {k}=await byCode(env,b,ip),l=await env.DB.prepare('SELECT player FROM logins WHERE k=?').bind(k).first();if(l&&l.player!=='closed')await wipe(env,l.player);return json({ok:1});}
  if(!path.startsWith('/v1/'))throw new Oops('none',404);if(!(b.v>=GAME))throw new Oops('old',426);
  if(path==='/v1/login'){const n=cleanName(b.name),a=await enter(env,b.google?await byGoogle(env,b):await byCode(env,b,ip),{name:badName(n)?'Pilot':n,tz:zone(b.tz)},ip),p=await who(env,a.id,a.key);await collect(env,p);
    const s=await env.DB.prepare('SELECT data FROM saves WHERE player=?').bind(p.id).first();return json({...a,save:s?JSON.parse(s.data):null,me:await view(env,p)});}
  const name=path.slice(4),f=Object.hasOwn(DO,name)&&DO[name],rule=Object.hasOwn(ACT,name);if(!f&&!rule)throw new Oops('none',404);
  const [,id,key]=(q.headers.get('authorization')||'').match(/^Bearer ([A-Z0-9]+)\.([A-Z0-9]+)$/)||[],p=await who(env,id,key);let r;
  if(f)r=await f(env,p,b)||{};
  else{if(b.nonce!==undefined&&!/^[\w-]{8,40}$/.test(b.nonce))throw new Oops('bad');try{r=await change(env,p,name==='buy'?String(b.what).slice(0,30):name,(P,c)=>act(P,name,b,c));}catch(e){if(e instanceof Oops||!/^[a-z]+$/.test(e.message))throw e;throw new Oops(e.message,409);}
    if(r.strike){await env.DB.prepare('UPDATE players SET cheats=cheats+1 WHERE id=?').bind(p.id).run();console.warn('impossible flight',p.id,JSON.stringify(b).slice(0,300));throw new Oops('strike',409);}}
  return json(QUIET.has(name)?r:{...r,me:await view(env,p)});}

export default{
  async fetch(q,env){const H={'access-control-allow-origin':q.headers.get('origin')||'*','vary':'origin','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS','access-control-max-age':'86400'},json=(d,status=200)=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json','cache-control':'no-store',...H}});
    try{return await answer(q,env,json);}catch(e){if(e instanceof Oops)return json({error:e.message},e.status);console.error(e.stack||e);return json({error:'broken'},500);}},
  // every hour: finish what a lost connection left open, take back what was refunded, forget what is no longer needed
  async scheduled(_,env){await ready(env);const now=Date.now();
    if(playOn(env)){for(const o of(await env.DB.prepare("SELECT token,sku FROM orders WHERE state='new' AND store='play' LIMIT 100").all()).results)if(await consume(env,o.sku,o.token).catch(()=>false))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(o.token).run();
      for(const t of await refunds(env,now-10*864e5).catch(()=>[]))await refund(env,t);}
    await env.DB.batch([env.DB.prepare('DELETE FROM limits WHERE until<?').bind(now),env.DB.prepare('DELETE FROM pairs WHERE day<?').bind(dayOf(now-2*864e5,0)),env.DB.prepare('DELETE FROM doors WHERE until<?').bind(now),env.DB.prepare('DELETE FROM once WHERE at<?').bind(now-90*864e5),env.DB.prepare('DELETE FROM mail WHERE at<?').bind(now-80*864e5)]);}};
// money that went back to the buyer: the diamonds go too, even below zero, so that a returned purchase gives nothing
export async function refund(env,t){const o=await env.DB.prepare("SELECT * FROM orders WHERE token=? AND state!='void'").bind(t).first();if(!o)return;await env.DB.batch([env.DB.prepare("UPDATE orders SET state='void' WHERE token=?").bind(t),...(o.gems?[line(env,'void:'+t,o.player,-o.gems,'refund')]:[]),...(PACKS[o.sku]?.card?[env.DB.prepare("UPDATE players SET card_until='',card_paid='' WHERE id=?").bind(o.player)]:[])]);}
