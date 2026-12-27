// The database: tables, and the one way in which a player's record changes.
// The record (credits, ships, upgrades, missions, gifts, tasks, season pass) is a line of JSON with the rules of js/economy.js; diamonds
// are kept beside it, and every change of them is a line of the ledger.
import {OPEN,PACKS,LEAGUES,league,seasonOf,softReset,dayOf,START_GEMS} from '../../js/catalog.js';
import {record,turn,letter as open} from '../../js/economy.js';
const TABLES=[
`CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,key TEXT NOT NULL,mask TEXT NOT NULL DEFAULT '',name TEXT NOT NULL,gems INTEGER NOT NULL DEFAULT 0,data TEXT NOT NULL DEFAULT '{}',rev TEXT NOT NULL DEFAULT '',rating INTEGER NOT NULL DEFAULT 1000,games INTEGER NOT NULL DEFAULT 0,wins INTEGER NOT NULL DEFAULT 0,season TEXT NOT NULL,tz INTEGER NOT NULL DEFAULT 0,tz_at INTEGER NOT NULL DEFAULT 0,card_until TEXT NOT NULL DEFAULT '',card_paid TEXT NOT NULL DEFAULT '',banned INTEGER NOT NULL DEFAULT 0,cheats INTEGER NOT NULL DEFAULT 0,made INTEGER NOT NULL,seen TEXT NOT NULL DEFAULT '')`,
`CREATE INDEX IF NOT EXISTS board ON players(season,rating DESC) WHERE games>0 AND banned=0`,
// who signs in: k is a hash of the e-mail address. The address itself is not kept anywhere
`CREATE TABLE IF NOT EXISTS logins(k TEXT PRIMARY KEY,player TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS logins_of ON logins(player)`,
// a sign-in on its way: a code sent by e-mail, or an answer of Google that waits for the game to come back
`CREATE TABLE IF NOT EXISTS doors(k TEXT PRIMARY KEY,v TEXT NOT NULL,mask TEXT NOT NULL DEFAULT '',tries INTEGER NOT NULL DEFAULT 0,until INTEGER NOT NULL)`,
// every change of the diamonds is a line here, written once: ref is unique. The trigger is the only thing that touches players.gems
`CREATE TABLE IF NOT EXISTS ledger(ref TEXT PRIMARY KEY,player TEXT NOT NULL,delta INTEGER NOT NULL,why TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS ledger_of ON ledger(player,at)`,
`CREATE TRIGGER IF NOT EXISTS pay AFTER INSERT ON ledger BEGIN UPDATE players SET gems=gems+NEW.delta WHERE id=NEW.player; END`,
`CREATE TABLE IF NOT EXISTS mail(id TEXT PRIMARY KEY,player TEXT NOT NULL,src TEXT NOT NULL,g TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS mail_of ON mail(player)`,
`CREATE TABLE IF NOT EXISTS once(ref TEXT PRIMARY KEY,at INTEGER NOT NULL)`,
`CREATE TABLE IF NOT EXISTS orders(token TEXT PRIMARY KEY,player TEXT NOT NULL,store TEXT NOT NULL,sku TEXT NOT NULL,gems INTEGER NOT NULL DEFAULT 0,order_id TEXT,state TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS orders_of ON orders(player)`,
`CREATE TABLE IF NOT EXISTS saves(player TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE TABLE IF NOT EXISTS pairs(day TEXT NOT NULL,a TEXT NOT NULL,b TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,a,b))`,
`CREATE TABLE IF NOT EXISTS reports(about TEXT NOT NULL,by TEXT NOT NULL,why TEXT NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(about,by))`,
`CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,n INTEGER NOT NULL,until INTEGER NOT NULL)`];
let made=null;
export const ready=env=>{if(env.TEST_STORE==='1'&&env.TEST_PAID)Object.assign(OPEN,{ships:false,maps:false,missions:false});return made??=env.DB.batch(TABLES.map(t=>env.DB.prepare(t))).catch(e=>{made=null;throw e;});};

const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const word=n=>{let s='';while(s.length<n){for(const v of crypto.getRandomValues(new Uint8Array(n*2)))if(v<ABC.length*8&&s.length<n)s+=ABC[v%ABC.length];}return s;};
export class Oops extends Error{constructor(code,status=400){super(code);this.status=status;}}
export const CHEATS=5; // after so many impossible flights the account is closed

// how often something may be done: true while the count stays within the limit
export async function within(env,k,max,seconds){const now=Date.now();
  const r=await env.DB.prepare(`INSERT INTO limits(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END,until=CASE WHEN until<?3 THEN ?2 ELSE until END RETURNING n`).bind(k,now+seconds*1000,now).first();return r.n<=max;}

export const line=(env,ref,player,delta,why)=>env.DB.prepare('INSERT OR IGNORE INTO ledger(ref,player,delta,why,at) VALUES(?,?,?,?,?)').bind(ref,player,delta,why,Date.now());
// a prize on its way to the inbox of the game. The same prize (id) can be sent only once, also after it was taken
export const letter=(env,id,player,src,g)=>[env.DB.prepare('INSERT INTO mail(id,player,src,g,at) SELECT ?1,?2,?3,?4,?5 WHERE NOT EXISTS(SELECT 1 FROM once WHERE ref=?1)').bind(id,player,src,JSON.stringify(g),Date.now()),env.DB.prepare('INSERT OR IGNORE INTO once(ref,at) VALUES(?,?)').bind(id,Date.now())];

export async function make(env,{name,tz}){const id=word(10),now=Date.now();
  await env.DB.batch([env.DB.prepare('INSERT INTO players(id,key,name,season,tz,tz_at,made) VALUES(?,?,?,?,?,?,?)').bind(id,'',name,seasonOf(now),tz,now,now),line(env,'start:'+id,id,START_GEMS,'start')]);return id;}

const load=(env,id)=>env.DB.prepare('SELECT * FROM players WHERE id=?').bind(id).first();
export const clock=p=>({now:Date.now(),day:dayOf(Date.now(),p.tz)});
const unpack=p=>record({...(()=>{try{return JSON.parse(p.data);}catch{return{};}})(),gems:p.gems});
// Who is asking, brought up to date: a new season and the days of the diamond card are settled here
export async function who(env,id,key){if(!/^[A-Z0-9]{10}$/.test(id||'')||!/^[A-Z0-9]{32}$/.test(key||''))throw new Oops('sign',401);
  let p=await load(env,id);if(!p||p.key!==await hash(key))throw new Oops('sign',401);if(p.banned)throw new Oops('banned',403);
  if(p.cheats>=CHEATS){await env.DB.prepare('UPDATE players SET banned=1 WHERE id=?').bind(id).run();throw new Oops('banned',403);}
  const now=Date.now(),day=dayOf(now,p.tz),season=seasonOf(now),todo=[];
  if(p.season!==season){const l=league(p.rating);
    todo.push(env.DB.prepare('UPDATE players SET season=?,rating=?,games=0,wins=0 WHERE id=? AND season=?').bind(season,softReset(p.rating),id,p.season));
    if(p.games>=5)todo.push(...letter(env,`season:${p.season}:${id}`,id,`Season reward: ${l.name}`,{gems:l.gems}));}
  if(p.card_until&&p.card_paid<day&&p.card_paid<p.card_until){const end=day<p.card_until?day:p.card_until,n=Math.round((Date.parse(end)-Date.parse(p.card_paid))/864e5);
    if(n>0)todo.push(env.DB.prepare('UPDATE players SET card_paid=? WHERE id=? AND card_paid=?').bind(end,id,p.card_paid),...letter(env,`card:${id}:${end}:${p.card_until}`,id,'Diamond card',{gems:n*PACKS.card_30.perDay}));}
  if(p.seen!==day)todo.push(env.DB.prepare('UPDATE players SET seen=? WHERE id=?').bind(day,id));
  if(todo.length){await env.DB.batch(todo);p=await load(env,id);}
  p.P=unpack(p);return p;}

// Changes a record: do(P, c) changes P as the rules say, extra(rev) may add more lines to the same transaction. If something else
// changed the record in the meantime, nothing is written and it starts again from the new state.
export async function change(env,p,why,todo,extra=()=>[]){for(let i=0;i<5;i++){if(i){p=Object.assign(p,await load(env,p.id));p.P=unpack(p);}
    const c=clock(p),P=turn(p.P,c),gems=P.gems,r=todo(P,c),rev=word(12),{gems:after,...rest}=P,here="EXISTS(SELECT 1 FROM players WHERE id=?1 AND rev=?2)";
    const l=[env.DB.prepare('UPDATE players SET data=?1,rev=?2 WHERE id=?3 AND rev=?4 AND gems=?5').bind(JSON.stringify(rest),rev,p.id,p.rev,gems)];
    if(after!==gems)l.push(env.DB.prepare(`INSERT INTO ledger(ref,player,delta,why,at) SELECT ?3,?1,?4,?5,?6 WHERE ${here}`).bind(p.id,rev,'act:'+rev,after-gems,why,c.now));
    const done=await env.DB.batch([...l,...extra(rev,here)]);if(done[0].meta.changes){p.rev=rev;p.gems=after;p.data=JSON.stringify(rest);p.P=P;return r;}}
  throw new Oops('again',409);}
// letters become prizes in the inbox of the record
export async function collect(env,p){const l=(await env.DB.prepare('SELECT id,src,g,at FROM mail WHERE player=? ORDER BY at LIMIT 40').bind(p.id).all()).results;if(!l.length)return;
  await change(env,p,'mail',(P,c)=>{for(const q of l)open(P,{src:q.src,g:JSON.parse(q.g)},c);},(rev,here)=>l.map(q=>env.DB.prepare(`DELETE FROM mail WHERE id=?3 AND ${here}`).bind(p.id,rev,q.id)));}

export async function view(env,p){const c=clock(p),{did,flight,...P}=turn(p.P,c);
  return{...P,id:p.id,name:p.name,mask:p.mask,rating:p.rating,games:p.games,wins:p.wins,season:p.season,now:c.now,tz:p.tz,day:c.day,card:p.card_until>=c.day?p.card_until:'',
    bought:(await env.DB.prepare("SELECT DISTINCT sku FROM orders WHERE player=? AND state!='void'").bind(p.id).all()).results.map(r=>r.sku)};}
// what somebody owns now, for a room that is open longer than one purchase
export async function shipsOf(env,p){const q=await load(env,p.id);if(q)Object.assign(p,q,{P:unpack(q)});}
