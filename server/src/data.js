// The database: tables and the few operations that change diamonds.
import {START_GEMS,PACKS,LEAGUES,league,seasonOf,softReset,dayOf} from '../../js/catalog.js';
const TABLES=[
`CREATE TABLE IF NOT EXISTS players(id TEXT PRIMARY KEY,key TEXT NOT NULL,code TEXT UNIQUE,name TEXT NOT NULL,gems INTEGER NOT NULL DEFAULT 0,items TEXT NOT NULL DEFAULT '[]',rating INTEGER NOT NULL DEFAULT 1000,games INTEGER NOT NULL DEFAULT 0,wins INTEGER NOT NULL DEFAULT 0,season TEXT NOT NULL,tz INTEGER NOT NULL DEFAULT 0,tz_at INTEGER NOT NULL DEFAULT 0,cal TEXT NOT NULL DEFAULT '{}',last_day TEXT NOT NULL DEFAULT '',card_until TEXT NOT NULL DEFAULT '',card_paid TEXT NOT NULL DEFAULT '',shot_day TEXT NOT NULL DEFAULT '',shot_n INTEGER NOT NULL DEFAULT 0,banned INTEGER NOT NULL DEFAULT 0,cheats INTEGER NOT NULL DEFAULT 0,made INTEGER NOT NULL,seen TEXT NOT NULL DEFAULT '')`,
`CREATE INDEX IF NOT EXISTS board ON players(season,rating DESC) WHERE games>0 AND banned=0`,
// every change of a balance is a line here, written once: ref is unique. The trigger is the only thing that touches players.gems
`CREATE TABLE IF NOT EXISTS ledger(ref TEXT PRIMARY KEY,player TEXT NOT NULL,delta INTEGER NOT NULL,why TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS ledger_of ON ledger(player,at)`,
`CREATE TRIGGER IF NOT EXISTS pay AFTER INSERT ON ledger BEGIN UPDATE players SET gems=gems+NEW.delta WHERE id=NEW.player; END`,
`CREATE TABLE IF NOT EXISTS mail(id TEXT PRIMARY KEY,player TEXT NOT NULL,src TEXT NOT NULL,g TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE INDEX IF NOT EXISTS mail_of ON mail(player)`,
`CREATE TABLE IF NOT EXISTS orders(token TEXT PRIMARY KEY,player TEXT NOT NULL,store TEXT NOT NULL,sku TEXT NOT NULL,order_id TEXT,state TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE TABLE IF NOT EXISTS saves(player TEXT PRIMARY KEY,data TEXT NOT NULL,at INTEGER NOT NULL)`,
`CREATE TABLE IF NOT EXISTS pairs(day TEXT NOT NULL,a TEXT NOT NULL,b TEXT NOT NULL,n INTEGER NOT NULL,PRIMARY KEY(day,a,b))`,
`CREATE TABLE IF NOT EXISTS reports(about TEXT NOT NULL,by TEXT NOT NULL,why TEXT NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL,PRIMARY KEY(about,by))`,
`CREATE TABLE IF NOT EXISTS limits(k TEXT PRIMARY KEY,n INTEGER NOT NULL,until INTEGER NOT NULL)`];
let made=null;
export const ready=env=>made??=env.DB.batch(TABLES.map(t=>env.DB.prepare(t))).catch(e=>{made=null;throw e;});

const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
export const hash=async s=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const word=n=>{let s='';while(s.length<n){for(const v of crypto.getRandomValues(new Uint8Array(n*2)))if(v<ABC.length*8&&s.length<n)s+=ABC[v%ABC.length];}return s;};
export const cleanCode=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,16);
export class Oops extends Error{constructor(code,status=400){super(code);this.status=status;}}

// how often something may be done: true while the count stays within the limit
export async function within(env,k,max,seconds){const now=Date.now();
  const r=await env.DB.prepare(`INSERT INTO limits(k,n,until) VALUES(?1,1,?2) ON CONFLICT(k) DO UPDATE SET n=CASE WHEN until<?3 THEN 1 ELSE n+1 END,until=CASE WHEN until<?3 THEN ?2 ELSE until END RETURNING n`).bind(k,now+seconds*1000,now).first();return r.n<=max;}

export const line=(env,ref,player,delta,why)=>env.DB.prepare('INSERT OR IGNORE INTO ledger(ref,player,delta,why,at) VALUES(?,?,?,?,?)').bind(ref,player,delta,why,Date.now());
export const letter=(env,id,player,src,g)=>env.DB.prepare('INSERT OR IGNORE INTO mail(id,player,src,g,at) VALUES(?,?,?,?,?)').bind(id,player,src,JSON.stringify(g),Date.now());

export async function make(env,{name,tz,gems,items}){const id=word(10),key=word(32),code=word(16),now=Date.now();
  await env.DB.batch([env.DB.prepare('INSERT INTO players(id,key,code,name,items,season,tz,tz_at,made) VALUES(?,?,?,?,?,?,?,?,?)').bind(id,await hash(key),await hash(code),name,JSON.stringify(items),seasonOf(now),tz,now,now),line(env,'start:'+id,id,START_GEMS+gems,'start')]);
  return{id,key,code};}

// who is asking, brought up to date: a new season and the days of the diamond card are settled here
export async function who(env,id,key){if(!/^[A-Z0-9]{10}$/.test(id||'')||!/^[A-Z0-9]{32}$/.test(key||''))throw new Oops('sign',401);
  let p=await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(id).first();if(!p||p.key!==await hash(key))throw new Oops('sign',401);if(p.banned)throw new Oops('banned',403);
  const now=Date.now(),day=dayOf(now,p.tz),season=seasonOf(now),todo=[];
  if(p.season!==season){const l=league(p.rating),ref=`season:${p.season}:${id}`;
    todo.push(env.DB.prepare('UPDATE players SET season=?,rating=?,games=0,wins=0 WHERE id=? AND season=?').bind(season,softReset(p.rating),id,p.season));
    if(p.games>=5)todo.push(line(env,ref,id,l.gems,'season'),letter(env,ref,id,`Season reward: ${l.name}`,{gems:l.gems}));}
  if(p.card_until&&p.card_paid<day&&p.card_paid<p.card_until){const end=day<p.card_until?day:p.card_until,n=Math.round((Date.parse(end)-Date.parse(p.card_paid))/864e5);
    if(n>0){const g=n*PACKS.card_30.perDay,ref=`card:${id}:${end}:${p.card_until}`;todo.push(env.DB.prepare('UPDATE players SET card_paid=? WHERE id=? AND card_paid=?').bind(end,id,p.card_paid),line(env,ref,id,g,'card'),letter(env,ref,id,'Diamond card',{gems:g}));}}
  if(p.seen!==day)todo.push(env.DB.prepare('UPDATE players SET seen=? WHERE id=?').bind(day,id));
  if(todo.length){await env.DB.batch(todo);p=await env.DB.prepare('SELECT * FROM players WHERE id=?').bind(id).first();}
  p.items=JSON.parse(p.items);p.cal=JSON.parse(p.cal);return p;}

export async function view(env,p){const now=Date.now(),day=dayOf(now,p.tz),m=day.slice(0,7),mail=(await env.DB.prepare('SELECT id,src,g,at FROM mail WHERE player=? ORDER BY at LIMIT 50').bind(p.id).all()).results.map(r=>({...r,g:JSON.parse(r.g)}));
  return{id:p.id,name:p.name,gems:p.gems,items:p.items,rating:p.rating,games:p.games,wins:p.wins,season:p.season,now,tz:p.tz,day,cal:p.cal.m===m?p.cal.d:[],claimed:p.last_day>=day,card:p.card_until>=day?p.card_until:'',shot:p.shot_day===day?p.shot_n:0,once:(await env.DB.prepare("SELECT sku FROM orders WHERE player=? AND state!='void' AND sku='starter_1'").bind(p.id).all()).results.map(r=>r.sku),mail};}
