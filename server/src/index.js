// Space Guardians server. The rule behind every line: the device may ask, only the server gives.
import {PACKS,GOODS,MARKS,SHOT_MAX,gift,cleanName,badName,dayOf} from '../../js/catalog.js';
import {ready,make,who,view,hash,word,cleanCode,within,line,letter,Oops} from './data.js';
import {playOn,check,consume,refunds} from './play.js';
import {page} from './page.js';
export {Lobby,Room} from './race.js';
const H={'access-control-allow-origin':'*','access-control-allow-headers':'authorization,content-type','access-control-allow-methods':'GET,POST,OPTIONS','access-control-max-age':'86400'};
const json=(d,status=200,h={})=>new Response(JSON.stringify(d),{status,headers:{'content-type':'application/json','cache-control':'no-store',...H,...h}});
const zone=v=>Math.max(-720,Math.min(840,Math.round(Number(v)||0)));
const old=()=>Date.now()<Date.UTC(2027,2,1); // until then a device may bring the few diamonds and the paints it had before the server existed

// ---- what a signed-in player may ask for ----
const DO={
  async me(env,p,b){const tz=zone(b.tz);if(b.tz!==undefined&&tz!==p.tz&&Date.now()-p.tz_at>6048e5){await env.DB.prepare('UPDATE players SET tz=?,tz_at=? WHERE id=?').bind(tz,Date.now(),p.id).run();p.tz=tz;p.tz_at=Date.now();}},
  async name(env,p,b){const n=cleanName(b.name);if(badName(n))throw new Oops('bad_name');if(n!==p.name){if(!await within(env,'name:'+p.id,10,86400))throw new Oops('slow',429);await env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind(n,p.id).run();p.name=n;}},
  // the gift of the calendar: once for a date, and never for an earlier date than the last one taken
  async claim(env,p){const day=dayOf(Date.now(),p.tz),m=day.slice(0,7),d=+day.slice(8);if(p.last_day>=day)throw new Oops('taken',409);
    const days=[...(p.cal.m===m?p.cal.d:[]),d],mark=MARKS[days.length],g=gift(d),todo=[],r=await env.DB.prepare('UPDATE players SET last_day=?,cal=? WHERE id=? AND last_day=?').bind(day,JSON.stringify({m,d:days}),p.id,p.last_day).run();if(!r.meta.changes)throw new Oops('taken',409);
    if(g.gems)todo.push(line(env,`day:${day}:${p.id}`,p.id,g.gems,'gift'));if(mark?.gems)todo.push(line(env,`mark:${m}:${days.length}:${p.id}`,p.id,mark.gems,'gift'));if(todo.length)await env.DB.batch(todo);
    return{got:[{src:'Daily gift',g},...(mark?[{src:`${days.length} gifts this month`,g:mark}]:[])]};},
  async shot(env,p,b){const day=dayOf(Date.now(),p.tz),had=p.shot_day===day?p.shot_n:0,n=Math.min(SHOT_MAX-had,Math.max(0,Math.floor(Number(b.gems)||0)));if(!(n>0))return{got:0};
    const r=await env.DB.prepare('UPDATE players SET shot_day=?,shot_n=? WHERE id=? AND shot_day=? AND shot_n=?').bind(day,had+n,p.id,p.shot_day,p.shot_n).run();if(!r.meta.changes)throw new Oops('again',409);
    await line(env,`shot:${day}:${had+n}:${p.id}`,p.id,n,'shot').run();return{got:n};},
  // nonce: made by the game for each press, so that a repeated request does not pay twice
  async spend(env,p,b){const G=Object.hasOwn(GOODS,b.what)&&GOODS[b.what];if(!G||!/^[\w-]{8,40}$/.test(b.nonce||''))throw new Oops('bad');if(G.item&&p.items.includes(b.what))throw new Oops('yours',409);const ref=`buy:${p.id}:${b.nonce}`;
    const pay=env.DB.prepare('INSERT OR IGNORE INTO ledger(ref,player,delta,why,at) SELECT ?1,id,?2,?3,?4 FROM players WHERE id=?5 AND gems>=?6'+(G.item?' AND NOT EXISTS(SELECT 1 FROM json_each(players.items) WHERE value=?3)':'')).bind(ref,-G.cost,b.what,Date.now(),p.id,G.cost);
    const own=env.DB.prepare("UPDATE players SET items=json_insert(items,'$[#]',?1) WHERE id=?2 AND EXISTS(SELECT 1 FROM ledger WHERE ref=?3) AND NOT EXISTS(SELECT 1 FROM json_each(players.items) WHERE value=?1)").bind(b.what,p.id,ref);
    await env.DB.batch(G.item?[pay,own]:[pay]);const done=await env.DB.prepare('SELECT why FROM ledger WHERE ref=? AND player=?').bind(ref,p.id).first();
    if(!done)throw new Oops('poor',402);if(done.why!==b.what)throw new Oops('bad');return{got:{credits:G.credits||0,parts:G.parts||0}};},
  async buy(env,p,b){const P=Object.hasOwn(PACKS,b.sku)&&PACKS[b.sku],t=String(b.token||'');if(!P||t.length<8||t.length>2000)throw new Oops('bad');
    const was=await env.DB.prepare('SELECT * FROM orders WHERE token=?').bind(t).first();if(was){if(was.player!==p.id)throw new Oops('used',409);if(was.state==='new'&&was.store==='play'&&await consume(env,was.sku,t))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(t).run();return{sku:was.sku};}
    let order='';if(b.store==='play'){if(!playOn(env))throw new Oops('store_off',503);order=(await check(env,b.sku,t)).order;}else if(b.store==='test'&&env.TEST_STORE==='1')order='test';else throw new Oops('store_off',503);
    // one batch is one transaction: the order, the diamonds and the letter come together or not at all
    const day=dayOf(Date.now(),p.tz),todo=[env.DB.prepare("INSERT INTO orders(token,player,store,sku,order_id,state,at) VALUES(?,?,?,?,?,'new',?)").bind(t,p.id,b.store,b.sku,order,Date.now())];
    if(P.gems)todo.push(line(env,'order:'+t,p.id,P.gems,b.sku));
    if(P.item)todo.push(env.DB.prepare("UPDATE players SET items=json_insert(items,'$[#]',?1) WHERE id=?2 AND NOT EXISTS(SELECT 1 FROM json_each(players.items) WHERE value=?1)").bind(P.item,p.id));
    if(P.card)todo.push(env.DB.prepare("UPDATE players SET card_paid=CASE WHEN card_until>=?1 THEN card_paid ELSE date(?1,'-1 day') END,card_until=CASE WHEN card_until>=?1 THEN date(card_until,?2) ELSE date(?1,?3) END WHERE id=?4").bind(day,`+${P.card} days`,`+${P.card-1} days`,p.id));
    if(P.gems||P.parts)todo.push(letter(env,'order:'+t,p.id,'Purchase',{gems:P.gems||0,parts:P.parts||0}));
    try{await env.DB.batch(todo);}catch(e){if(/UNIQUE/.test(e.message))throw new Oops('used',409);throw e;}
    if(b.store==='test'||await consume(env,b.sku,t))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(t).run();return{sku:b.sku};},
  async read(env,p,b){const ids=(Array.isArray(b.ids)?b.ids:[]).slice(0,50).map(String);if(ids.length)await env.DB.batch(ids.map(i=>env.DB.prepare('DELETE FROM mail WHERE id=? AND player=?').bind(i,p.id)));},
  async save(env,p,b){const s=JSON.stringify(b.data??null);if(s.length>30000||s[0]!=='{')throw new Oops('bad');if(!await within(env,'save:'+p.id,60,86400))throw new Oops('slow',429);await env.DB.prepare('INSERT INTO saves(player,data,at) VALUES(?1,?2,?3) ON CONFLICT(player) DO UPDATE SET data=?2,at=?3').bind(p.id,s,Date.now()).run();return{ok:1};},
  async code(env,p){if(!await within(env,'code:'+p.id,5,86400))throw new Oops('slow',429);const code=word(16);await env.DB.prepare('UPDATE players SET code=? WHERE id=?').bind(await hash(code),p.id).run();return{code};},
  // a name is hidden by itself after three different players with some races behind them reported it
  async report(env,p,b){const about=String(b.about||''),q=await env.DB.prepare('SELECT id,name FROM players WHERE id=?').bind(about).first();if(!q||about===p.id)throw new Oops('bad');if(!await within(env,'rep:'+p.id,10,86400))throw new Oops('slow',429);
    await env.DB.prepare('INSERT OR IGNORE INTO reports(about,by,why,name,at) VALUES(?,?,?,?,?)').bind(about,p.id,b.why==='cheat'?'cheat':'name',q.name,Date.now()).run();
    const n=(await env.DB.prepare("SELECT count(*) n FROM reports r JOIN players p ON p.id=r.by WHERE r.about=? AND r.why='name' AND r.name=? AND p.games>0").bind(about,q.name).first()).n;if(n>=3)await env.DB.prepare('UPDATE players SET name=? WHERE id=?').bind('Pilot '+about.slice(0,4),about).run();return{ok:1};},
  async board(env,p){const now=p.season,top=(await env.DB.prepare('SELECT id,name,rating,games,wins FROM players WHERE season=? AND games>0 AND banned=0 ORDER BY rating DESC,wins DESC LIMIT 100').bind(now).all()).results,
      place=p.games?1+(await env.DB.prepare('SELECT count(*) n FROM players WHERE season=? AND games>0 AND banned=0 AND rating>?').bind(now,p.rating).first()).n:0;return{top,place};},
  async erase(env,p){await wipe(env,p.id);return{ok:1};}};
// orders stay without a name attached: they are needed for refunds and for the tax office
export const wipe=(env,id)=>env.DB.batch([...['ledger','mail','saves'].map(t=>env.DB.prepare(`DELETE FROM ${t} WHERE player=?`).bind(id)),env.DB.prepare("UPDATE orders SET player='gone' WHERE player=?").bind(id),env.DB.prepare('DELETE FROM reports WHERE about=?1 OR by=?1').bind(id),env.DB.prepare('DELETE FROM pairs WHERE a=?1 OR b=?1').bind(id),env.DB.prepare('DELETE FROM players WHERE id=?').bind(id)]);
const QUIET=new Set(['board','report','save','erase','code','read']); // these answer without the player's card

async function body(q){if(Number(q.headers.get('content-length')||0)>40000)throw new Oops('big',413);const t=await q.text();if(t.length>40000)throw new Oops('big',413);try{const b=JSON.parse(t||'{}');return b&&typeof b==='object'&&!Array.isArray(b)?b:{};}catch{throw new Oops('bad');}}
async function answer(q,env){const u=new URL(q.url),path=u.pathname;if(q.method==='OPTIONS')return new Response(null,{headers:H});
  if(path==='/v1/status')return json({game:'Space Guardians',ok:1,shops:{play:playOn(env),test:env.TEST_STORE==='1'}});
  if(path==='/delete'&&q.method==='GET')return page();
  const ip=(await hash(dayOf(Date.now(),0)+(q.headers.get('cf-connecting-ip')||'local'))).slice(0,24); // the address itself is never stored
  if(env.CALLS&&env.TEST_STORE!=='1'&&!(await env.CALLS.limit({key:q.headers.get('authorization')?.slice(7,17)||ip})).success)throw new Oops('slow',429);
  await ready(env);
  if(path==='/v1/queue'){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.LOBBY.get(env.LOBBY.idFromName('world')).fetch(q);}
  const room=path.match(/^\/v1\/room\/([0-9a-f]{64})$/);if(room){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.ROOM.get(env.ROOM.idFromString(room[1])).fetch(q);}
  const code=path.match(/^\/v1\/friends\/([A-Z0-9]{5})$/);if(code){if(q.headers.get('upgrade')!=='websocket')throw new Oops('bad',426);return env.ROOM.get(env.ROOM.idFromName('friends-'+code[1])).fetch(q);}
  if(q.method!=='POST')throw new Oops('none',404);const b=await body(q);
  if(path==='/v1/hello'){if(!await within(env,'new:'+ip,env.TEST_STORE==='1'?1e6:12,86400))throw new Oops('slow',429);const n=cleanName(b.name),items=old()?[...new Set((Array.isArray(b.items)?b.items:[]).filter(i=>['paint:emerald','paint:ruby','paint:gold','paint:diamond'].includes(i)))]:[],gems=old()?Math.max(0,Math.min(60,Math.floor(Number(b.gems)||0)-20)):0;
    const a=await make(env,{name:badName(n)?'Pilot':n,tz:zone(b.tz),gems,items});return json({...a,me:await view(env,await who(env,a.id,a.key))});}
  // a recovery code moves the account to this device: the old key stops working and a new code is made
  if(path==='/v1/restore'||path==='/v1/delete'){if(!await within(env,'code:'+ip,10,3600))throw new Oops('slow',429);const p=await env.DB.prepare('SELECT id FROM players WHERE code=? AND banned=0').bind(await hash(cleanCode(b.code))).first();if(!p)throw new Oops('no_code',404);
    if(path==='/v1/delete'){await wipe(env,p.id);return json({ok:1});}
    const key=word(32),code=word(16);await env.DB.prepare('UPDATE players SET key=?,code=? WHERE id=?').bind(await hash(key),await hash(code),p.id).run();const s=await env.DB.prepare('SELECT data FROM saves WHERE player=?').bind(p.id).first();
    return json({id:p.id,key,code,save:s?JSON.parse(s.data):null,me:await view(env,await who(env,p.id,key))});}
  const f=path.startsWith('/v1/')&&Object.hasOwn(DO,path.slice(4))&&DO[path.slice(4)];if(!f)throw new Oops('none',404);
  const [,id,key]=(q.headers.get('authorization')||'').match(/^Bearer ([A-Z0-9]+)\.([A-Z0-9]+)$/)||[],p=await who(env,id,key),r=await f(env,p,b)||{};
  return json(QUIET.has(path.slice(4))?r:{...r,me:await view(env,await who(env,id,key))});}

export default{
  async fetch(q,env){try{return await answer(q,env);}catch(e){if(e instanceof Oops)return json({error:e.message},e.status);console.error(e.stack||e);return json({error:'broken'},500);}},
  // every hour: finish what a lost connection left open, take back what was refunded, forget what is no longer needed
  async scheduled(_,env){await ready(env);const now=Date.now();
    if(playOn(env)){for(const o of(await env.DB.prepare("SELECT token,sku FROM orders WHERE state='new' AND store='play' LIMIT 100").all()).results)if(await consume(env,o.sku,o.token).catch(()=>false))await env.DB.prepare("UPDATE orders SET state='done' WHERE token=?").bind(o.token).run();
      for(const t of await refunds(env,now-10*864e5).catch(()=>[]))await refund(env,t);}
    await env.DB.batch([env.DB.prepare('DELETE FROM limits WHERE until<?').bind(now),env.DB.prepare('DELETE FROM pairs WHERE day<?').bind(dayOf(now-2*864e5,0)),env.DB.prepare('DELETE FROM mail WHERE at<?').bind(now-180*864e5)]);}};
export async function refund(env,t){const o=await env.DB.prepare("SELECT * FROM orders WHERE token=? AND state!='void'").bind(t).first();if(!o)return;const P=PACKS[o.sku]||{};await env.DB.batch([env.DB.prepare("UPDATE orders SET state='void' WHERE token=?").bind(t),...(P.gems?[line(env,'void:'+t,o.player,-P.gems,'refund')]:[]),...(P.card?[env.DB.prepare("UPDATE players SET card_until='',card_paid='' WHERE id=?").bind(o.player)]:[])]);}
