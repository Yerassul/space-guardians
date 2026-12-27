// Prices, gifts, leagues and names: the one list that the game and its server (server/) both read.
// The server decides. What is written here is what the player sees; changing it only in the browser changes nothing on the server.

// ---- sold for money, through the shop of Google Play or Microsoft. The price in money is set there, never here ----
export const PACKS={
  gems_100:{gems:100},
  gems_550:{gems:550,more:10},
  gems_1200:{gems:1200,more:20},
  gems_2500:{gems:2500,more:25},
  gems_6500:{gems:6500,more:30},
  starter_1:{gems:300,parts:5,item:'paint:nebula',once:true},
  card_30:{card:30,perDay:15}};
// ---- sold for diamonds ----
export const GOODS={
  credits_1500:{cost:20,credits:1500},credits_8000:{cost:90,credits:8000},credits_36000:{cost:350,credits:36000},
  parts_1:{cost:25,parts:1},parts_10:{cost:220,parts:10},
  revive:{cost:10},
  'paint:emerald':{cost:60,item:true},'paint:ruby':{cost:60,item:true},'paint:gold':{cost:120,item:true},'paint:diamond':{cost:200,item:true},'paint:nebula':{cost:240,item:true},
  'flame:violet':{cost:40,item:true},'flame:green':{cost:40,item:true},'flame:gold':{cost:70,item:true},'flame:ice':{cost:70,item:true},'flame:rose':{cost:70,item:true}};
export const START_GEMS=20;

// ---- gifts of the calendar: small, a new one at midnight. d: day of the month ----
export const gift=d=>d%7===0?{gems:5,parts:1}:d%3===0?{gems:2}:{credits:100+d%5*50};
// for many gifts taken in one month
export const MARKS={7:{gems:5},14:{parts:2},21:{gems:10},28:{gems:20,parts:3}};
// Gravity Shot may bring this many diamonds a day, whatever the device says
export const SHOT_MAX=3;
export const RACE_GIFT={gems:2}; // for the first online race of a day
// the player's own date. off: minutes east of Greenwich
export const dayOf=(ms,off)=>new Date(ms+off*6e4).toISOString().slice(0,10);
export const toMidnight=(ms,off)=>864e5-((ms+off*6e4)%864e5+864e5)%864e5;

// ---- rating ----
export const LEAGUES=[['bronze','Bronze',0,5,'#c98a5a'],['silver','Silver',1050,10,'#c4d0de'],['gold','Gold',1150,20,'#ffc94a'],['platinum','Platinum',1300,30,'#7fe0d8'],['crystal','Crystal',1450,45,'#7ab8ff'],['legend','Legend',1600,60,'#ff8ad0']].map(([id,name,from,gems,col])=>({id,name,from,gems,col}));
export const league=r=>LEAGUES.findLast?LEAGUES.findLast(l=>r>=l.from):[...LEAGUES].reverse().find(l=>r>=l.from);
export const seasonOf=ms=>new Date(ms).toISOString().slice(0,7);
export const seasonEnd=ms=>{const d=new Date(ms);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);};
export const softReset=r=>Math.round(1000+(r-1000)/2);
// everyone is compared with everyone else in the race, as in chess. 1000 to start with
export function newRating(mine,others){let d=0;for(const o of others){const want=1/(1+10**((o.rating-mine)/400));d+=(o.won?0:1)-want;}return Math.max(100,Math.round(mine+(others.length?d*32/Math.sqrt(others.length):0)));}
export const RACE_LEVEL=3; // in a rated race every ship flies as if each part were on this level: what was bought or upgraded gives no advantage

// ---- names that others can see ----
export const cleanName=s=>String(s??'').normalize('NFKC').replace(/[<>&"'`\\\p{C}]/gu,'').replace(/\s+/g,' ').trim().slice(0,12)||'Pilot';
// letters that look alike are read as one, so that a rude word cannot hide behind digits or another alphabet
const LOOK={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i','а':'a','е':'e','ё':'e','о':'o','р':'p','с':'c','х':'x','у':'y','к':'k','м':'m','т':'t','в':'b','н':'h','і':'i','қ':'k','ү':'y','ұ':'y','ө':'o','һ':'h','ә':'a','ғ':'г','ң':'h'};
const flat=s=>s.toLowerCase().replace(/./gu,c=>LOOK[c]??c).replace(/[^\p{L}]/gu,'').replace(/(.)\1+/gu,'$1');
const BAD=['fuck','shit','bitch','cunt','nigger','nigga','faggot','whore','porn','rape','hitler','nazi','penis','vagina','dick','asshole','хуй','хуе','хуя','пизд','ебан','ебат','ебал','ебуч','блят','бляд','сука','пидор','пидар','гандон','мудак','шлюх','залуп','долбоеб','қотақ','котак','сігей','сигей','сегей','сиктир','амшелек','амыңды','шешеңді','жәлеп','жалеп','қаншық'].map(flat);
const STAFF=['admin','moderator','support','spaceguardians','anthropic'].map(flat);
export const badName=s=>{const n=cleanName(s);return[n,n.replace(/3/g,'з'),n.replace(/6/g,'б')].map(flat).some(f=>BAD.some(w=>f.includes(w))||STAFF.some(w=>f.includes(w)));};
