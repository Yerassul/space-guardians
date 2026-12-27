// Prices, gifts, leagues and names: the one list that the game and its server (server/) both read.
// The server decides. What is written here is what the player sees; changing it only in the browser changes nothing on the server.

export const GAME=3; // raised when the server stops understanding older games: they are asked to load the new version

// What is open to everybody for now. false: ships are bought with diamonds, maps with credits or diamonds (only Star Abyss is free),
// missions open one after another. The server reads the same line, so changing it means a new version of both.
export const OPEN={ships:true,maps:true,missions:true,...globalThis.SG_OPEN};

// ---- sold for money, through the shop of Google Play. The price in money is set there, never here ----
// The first purchase of each heap of diamonds brings twice as many (`twice`). Nothing sold here is random: what is shown is what comes.
export const PACKS={
  gems_100:{gems:100,twice:true},
  gems_550:{gems:550,more:10,twice:true},
  gems_1200:{gems:1200,more:20,twice:true},
  gems_2500:{gems:2500,more:25,twice:true},
  gems_6500:{gems:6500,more:30,twice:true},
  starter_1:{gems:300,parts:5,item:'paint:nebula',once:true},
  card_30:{card:30,perDay:15}};
// ---- sold for diamonds. The Scout is free, the other eight ships are bought: the stronger, the dearer ----
export const SHIP_COST={hauler:300,voyager:400,crab:550,breaker:800,sentinel:1200,interceptor:1600,helios:2000,xeno:2500};
// maps: for credits (coins) or for diamonds, whichever the pilot prefers
export const MAP_COST={frozen:[2500,40],crimson:[4000,60],shattered:[6000,90],emerald:[8000,120],wormhole:[10000,150],graveyard:[13000,190],twinsuns:[16000,230],storm:[20000,280]};
export const GOODS={
  ...Object.fromEntries(Object.entries(MAP_COST).map(([k,[coins,cost]])=>['map:'+k,{cost,coins,item:true}])),
  ...Object.fromEntries(Object.entries(SHIP_COST).map(([k,cost])=>['ship:'+k,{cost,item:true}])),
  credits_1500:{cost:20,credits:1500},credits_8000:{cost:90,credits:8000},credits_36000:{cost:350,credits:36000},
  parts_1:{cost:25,parts:1},parts_10:{cost:220,parts:10},
  revive:{cost:10},
  pass:{cost:500},
  'paint:emerald':{cost:60,item:true},'paint:ruby':{cost:60,item:true},'paint:gold':{cost:120,item:true},'paint:diamond':{cost:200,item:true},'paint:nebula':{cost:240,item:true},
  'flame:violet':{cost:40,item:true},'flame:green':{cost:40,item:true},'flame:gold':{cost:70,item:true},'flame:ice':{cost:70,item:true},'flame:rose':{cost:70,item:true}};
export const START_GEMS=10;
const dayNo=day=>Math.round(Date.parse(day)/864e5),pickOf=(l,i)=>l[(i%l.length+l.length)%l.length];
// ---- what is cheaper today: one ship for a week (from Monday), a paint, a flame and a heap for a day ----
export function offers(day){const d=dayNo(day),w=Math.floor((d+3)/7),cut=(id,k)=>({id,cut:k,cost:Math.round(GOODS[id].cost*(100-k)/500)*5,was:GOODS[id].cost});
  const ships=Object.keys(SHIP_COST),paints=['paint:emerald','paint:ruby','paint:gold','paint:diamond','paint:nebula'],flames=['flame:violet','flame:green','flame:gold','flame:ice','flame:rose'];
  return[{...cut('ship:'+pickOf(ships,w*3),25),week:true,days:7-(d+3)%7},cut(pickOf(paints,d*2),30),cut(pickOf(flames,d*3),30),cut(pickOf(['parts_10','credits_8000','credits_36000'],d),20)];}
export const costOf=(id,day)=>offers(day).find(o=>o.id===id)?.cost??GOODS[id].cost;
// one of the paid ships may be flown by everybody for a day
export const guestShip=day=>pickOf(Object.keys(SHIP_COST),dayNo(day)*5+2);

// ---- gifts of the calendar: small, a new one at midnight. d: day of the month ----
export const gift=d=>d%7===0?{gems:2,parts:1}:d%3===0?{credits:300}:{credits:100+d%5*50};
// for many gifts taken in one month. The days need not follow each other: nothing is lost by missing one
export const MARKS={7:{parts:2},14:{gems:3},21:{parts:3},28:{gems:5}};
// Gravity Shot may bring this much a day, whatever the device says
export const SHOT_MAX={gems:1,parts:1,credits:600};
export const RACE_GIFT={gems:1}; // for the first rated race of a day
export const RACE_PAY=[900,650,480,350,260,200]; // credits for a place in a race against people

// ---- season pass: 30 levels in a calendar month, 100 points each ----
export const PASS={levels:30,step:100,
  free:l=>l%10===0?{gems:3}:l%5===0?{parts:1}:{credits:100+l*10},
  paid:l=>l===1?{item:'paint:aurora'}:l===15?{item:'flame:plasma'}:l===30?{gems:100,parts:5}:l%5===0?{gems:25}:l%2?{credits:400+l*20}:{parts:1},
  instead:{gems:40}}; // for a thing of the pass that the player has already
export const POINTS={win:30,lose:8,race:20,online:40};
// ---- three small tasks a day, one from each row ----
const TASKS=[[['fly',3],['crystals',80]],[['win',2],['deliver',2],['stars',4]],[['race',1],['boss',1],['online',1]]];
export const TASK_GIFT={credits:150},TASK_POINTS=60,ALL_TASKS={gems:1};
export const TASK_TEXT={fly:'Finish 3 flights',crystals:'Collect 80 crystals',win:'Complete 2 missions',deliver:'Make 2 deliveries',stars:'Earn 4 stars in missions',race:'Finish a race in the first three',boss:'Destroy a boss in Endless',online:'Finish an online race'};
export const tasksOf=day=>TASKS.map((l,i)=>pickOf(l,dayNo(day)+i));

// the player's own date. off: minutes east of Greenwich
export const dayOf=(ms,off)=>new Date(ms+off*6e4).toISOString().slice(0,10);
export const toMidnight=(ms,off)=>864e5-((ms+off*6e4)%864e5+864e5)%864e5;

// ---- rating ----
export const LEAGUES=[['bronze','Bronze',0,3,'#c98a5a'],['silver','Silver',1050,5,'#c4d0de'],['gold','Gold',1150,8,'#ffc94a'],['platinum','Platinum',1300,12,'#7fe0d8'],['crystal','Crystal',1450,18,'#7ab8ff'],['legend','Legend',1600,25,'#ff8ad0']].map(([id,name,from,gems,col])=>({id,name,from,gems,col}));
export const league=r=>LEAGUES.findLast?LEAGUES.findLast(l=>r>=l.from):[...LEAGUES].reverse().find(l=>r>=l.from);
export const seasonOf=ms=>new Date(ms).toISOString().slice(0,7);
export const seasonEnd=ms=>{const d=new Date(ms);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1);};
export const softReset=r=>Math.round(1000+(r-1000)/2);
// everyone is compared with everyone else in the race, as in chess. 1000 to start with
export function newRating(mine,others){let d=0;for(const o of others){const want=1/(1+10**((o.rating-mine)/400));d+=(o.won?0:1)-want;}return Math.max(100,Math.round(mine+(others.length?d*32/Math.sqrt(others.length):0)));}
export const RACE_LEVEL=3; // in a rated race every part of every ship counts as this level: credits and parts give no advantage there, only the choice of the ship does

// ---- names that others can see ----
export const cleanName=s=>String(s??'').normalize('NFKC').replace(/[<>&"'`\\\p{C}]/gu,'').replace(/\s+/g,' ').trim().slice(0,12)||'Pilot';
// letters that look alike are read as one, so that a rude word cannot hide behind digits or another alphabet
const LOOK={'0':'o','1':'i','3':'e','4':'a','5':'s','7':'t','@':'a','$':'s','!':'i','а':'a','е':'e','ё':'e','о':'o','р':'p','с':'c','х':'x','у':'y','к':'k','м':'m','т':'t','в':'b','н':'h','і':'i','қ':'k','ү':'y','ұ':'y','ө':'o','һ':'h','ә':'a','ғ':'г','ң':'h'};
const flat=s=>s.toLowerCase().replace(/./gu,c=>LOOK[c]??c).replace(/[^\p{L}]/gu,'').replace(/(.)\1+/gu,'$1');
const BAD=['fuck','shit','bitch','cunt','nigger','nigga','faggot','whore','porn','rape','hitler','nazi','penis','vagina','dick','asshole','хуй','хуе','хуя','пизд','ебан','ебат','ебал','ебуч','блят','бляд','сука','пидор','пидар','гандон','мудак','шлюх','залуп','долбоеб','қотақ','котак','сігей','сигей','сегей','сиктир','амшелек','амыңды','шешеңді','жәлеп','жалеп','қаншық'].map(flat);
const STAFF=['admin','moderator','support','spaceguardians','anthropic'].map(flat);
export const badName=s=>{const n=cleanName(s);return[n,n.replace(/3/g,'з'),n.replace(/6/g,'б')].map(flat).some(f=>BAD.some(w=>f.includes(w))||STAFF.some(w=>f.includes(w)));};
