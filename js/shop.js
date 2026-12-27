// The shop, the calendar of gifts and the player's account in Settings: what they look like. What a press does is in main.js.
import {icon} from './icons.js';
import {OPEN,PACKS,GOODS,MARKS,gift,LEAGUES,league,SHIP_COST,PASS,TASK_TEXT,TASK_POINTS,ALL_TASKS,tasksOf,offers,costOf} from './catalog.js';
import {level} from './economy.js';
import {PAINTS} from './paint.js';
import {FLAMES} from './ships.js';
import {giftIcons} from './daily.js';
const n=v=>v.toLocaleString();
export const badge=r=>{const l=league(r);return `<span class="lg" style="--k:${l.col}">${icon('league')}${l.name}</span>`;};
export const shipIcon=k=>`<img src="assets/th/ship_${k}.png" alt="">`;
// ---- shop ----
const size={gems_100:1,gems_550:2,gems_1200:3,gems_2500:4,gems_6500:5};
const heap=(k,m)=>`<div class="heap h${m}">${icon(k).repeat(m)}</div>`;
export const SHOP_TABS=['today','gems','ships','trade','looks'];
// s: {tab, cloud, day, has(item), flame, busy, ships: names, left}
const gem=(id,s)=>{const c=costOf(id,s.day),was=GOODS[id].cost;return `${icon('gem')}${c<was?`<s>${n(was)}</s>`:''}${n(c)}`;};
function tag(id,s){const o=offers(s.day).find(o=>o.id===id);return o?`<i>−${o.cut}%</i>`:'';}
const pic=k=>`<div class="shp">${shipIcon(k)}</div>`;
const money=(s,id)=>{const m=s.cloud.money(costOf(id,s.day));return m?`<small data-raw>${m}</small>`:'';};
export function shopView(s){const can=s.cloud.test||s.cloud.price('gems_100'),off=s.busy?'disabled':'';
  const ship=(k,big)=>{const id='ship:'+k,mine=s.has(id);return `<button class="pk sh${mine?' on':''}" data-ship="${k}" ${off}>${mine?'':tag(id,s)}${pic(k)}<b>${s.ships[k].name}</b>${big?`<small>${s.ships[k].desc}</small>`:''}<em>${mine?'Yours':gem(id,s)}</em>${mine?'':money(s,id)}</button>`;};
  const good=(k,i)=>{const g=GOODS[k],c=!!g.credits;return `<button class="pk" data-good="${k}" ${off}>${tag(k,s)}${heap(c?'credit':'part',c?i+1:i-2)}<b>${n(g.credits||g.parts)}</b><small>${c?'credits':g.parts>1?'ship parts':'ship part'}</small><em>${gem(k,s)}</em>${money(s,k)}</button>`;};
  const look=(id,mine)=>{const [t,k]=id.split(':'),q=t==='flame'?FLAMES[k]:PAINTS[k];return `<button class="pk fl" data-look="${id}" ${off}>${mine?'':tag(id,s)}${t==='flame'?`<div class="flm" style="--k:${q.sw}"></div>`:`<div class="ptd" style="background:linear-gradient(115deg,${q.sw[0]} 52%,${q.sw[1]} 52% 82%,${q.sw[2]} 82%)"></div>`}<b>${q.name}</b><small>${t==='flame'?'engine flame':'paint for all ships'}</small><em>${mine?'Yours':gem(id,s)}</em>${mine?'':money(s,id)}</button>`;};
  const star=s.cloud.bought.includes('starter_1'),starter=`<button class="pk hot" data-pack="starter_1" ${can&&!s.busy&&!star?'':'disabled'}><i>Once</i><div class="heap">${icon('gift')}</div><b>Starter pack</b><small>300 diamonds, 5 ship parts and the paint Nebula</small><em>${star?'Yours':s.cloud.price('starter_1')||'Soon'}</em></button>`,foot=`<p class="foot">Prices change in <span id="offT">${s.left}</span>. Nothing here is random: you get what you see.</p>`;
  if(s.tab==='today'){const l=offers(s.day),w=l[0].id.slice(5),order=['credits_1500','credits_8000','credits_36000','parts_1','parts_10'];
    if(OPEN.ships)return `<div class="tdy"><div class="wk"><button class="pk hot" data-go="pass" ${off}><div class="heap h1">${icon('league')}</div><b>Season pass</b><small>30 levels of rewards, all of them shown before you pay</small><em>${s.cloud.P.pass.paid?'Yours':gem('pass',s)}</em></button></div><div class="tds">${look(l[1].id,s.has(l[1].id))}${look(l[2].id,s.has(l[2].id))}${good(l[3].id,order.indexOf(l[3].id))}${starter}</div></div>${foot}`;
    return `<div class="tdy"><div class="wk">${ship(w,true)}<span class="tm">${icon('calendar')}Ship of the week: ${l[0].days} days left</span></div><div class="tds">${look(l[1].id,s.has(l[1].id))}${look(l[2].id,s.has(l[2].id))}${good(l[3].id,order.indexOf(l[3].id))}<button class="pk hot" data-go="pass" ${off}><div class="heap">${icon('league')}</div><b>Season pass</b><small>30 levels of rewards, all of them shown before you pay</small><em>${s.cloud.P.pass.paid?'Yours':gem('pass',s)}</em></button></div></div>${foot}`;}
  if(s.tab==='gems'){const twice=k=>PACKS[k].twice&&!s.cloud.bought.includes(k),card=s.cloud.card;return `<div class="pks">${Object.entries(size).map(([k,m])=>`<button class="pk" data-pack="${k}" ${can&&!s.busy?'':'disabled'}>${twice(k)?'<i>×2 once</i>':PACKS[k].more?`<i>+${PACKS[k].more}%</i>`:''}${heap('gem',m)}<b>${n(PACKS[k].gems*(twice(k)?2:1))}</b>${twice(k)?`<small><s>${n(PACKS[k].gems)}</s> first purchase</small>`:''}<em>${s.cloud.price(k)||'Soon'}</em></button>`).join('')}
    ${starter}
    <button class="pk hot" data-pack="card_30" ${can&&!s.busy?'':'disabled'}><i>30 days</i><div class="heap">${icon('card')}</div><b>Diamond card</b><small>${card?`Works until ${card}`:'15 diamonds every day, 450 in all'}</small><em>${s.cloud.price('card_30')||'Soon'}</em></button>
    <button class="pk free" data-go="daily"><div class="heap">${icon('calendar')}</div><b>For free</b><small>Calendar, tasks of the day, Gravity Shot, online races</small><em>Open</em></button></div>
    <p class="foot">${s.cloud.trial?'Trial version: purchases cost nothing here and do not move to the real game.':can?'The shop of your device takes the payment. The game never sees your card.':'Diamond packs open together with the store version of the game.'}</p>`;}
  if(s.tab==='ships')return `<div class="pks">${Object.keys(SHIP_COST).map(k=>ship(k)).join('')}</div><p class="foot">A ship is bought once and stays yours. The Scout is free for everybody.</p>`;
  if(s.tab==='trade')return `<div class="pks five">${['credits_1500','credits_8000','credits_36000','parts_1','parts_10'].map(good).join('')}</div><p class="foot">Credits and parts upgrade your ships. In rated races every ship has the same level of parts.</p>`;
  return `<div class="pks">${Object.entries(FLAMES).map(([k,f])=>{const id='flame:'+k,mine=k==='blue'||s.has(id);return `<button class="pk fl${s.flame===k?' on':''}" data-flame="${k}" ${off}>${mine||f.pass?'':tag(id,s)}<div class="flm" style="--k:${f.sw}"></div><b>${f.name}</b><em>${s.flame===k?'On the ship':mine?'Yours':f.pass?'Season pass':gem(id,s)}</em></button>`;}).join('')}
    <button class="pk free" data-paints><div class="heap">${icon('paint')}</div><b>Paint</b><small>Nine colours for the hull</small><em>Garage</em></button></div><p class="foot">Engine flames are for all nine ships. Others see them in online races.</p>`;}
// ---- season pass: two rows of 30 rewards and the tasks of the day ----
const prize=g=>g.item?`<span class="gi it">${icon(g.item.startsWith('flame')?'fire':'paint')}${(g.item.startsWith('flame')?FLAMES:PAINTS)[g.item.split(':')[1]].name}</span>`:giftIcons(g);
export function passView(P,day,busy,cost,cash){const L=level(P),T=tasksOf(day),into=P.pass.xp-L*PASS.step,[y,m,d]=day.split('-').map(Number),left=new Date(Date.UTC(y,m,0)).getUTCDate()-d+1;let c='';
  for(let l=1;l<=PASS.levels;l++)c+=`<div class="lv${l<=L?' got':l===L+1?' nxt':''}"><u>${l}</u><div>${prize(PASS.free(l))}${l<=P.pass.got?icon('ok'):''}</div><div class="pd">${prize(PASS.paid(l))}${l<=P.pass.gotP?icon('ok'):P.pass.paid?'':icon('lock')}</div></div>`;
  return{head:`${left} days left`,html:`<div class="pnl psT"><h3>Tasks of the day</h3>${T.map(([k,q])=>{const v=Math.min(q,P.today.n[k]||0),ok=P.today.done.includes(k);return `<div class="tsk${ok?' ok':''}"><b>${TASK_TEXT[k]}</b><u><i style="width:${ok?100:v/q*100}%"></i></u><small>${ok?icon('ok'):`${v} / ${q}`}</small></div>`;}).join('')}<p>Each task: +${TASK_POINTS} points. All three: ${giftIcons(ALL_TASKS)}</p></div>
  <div class="psR"><div class="psH"><b>Level ${L}</b><u><i style="width:${L>=PASS.levels?100:into}%"></i></u><small>${L>=PASS.levels?'All levels are open':`${into} / ${PASS.step}`}</small></div><div class="lvs"><div class="lv hd"><u></u><div>Free</div><div class="pd">Pass</div></div>${c}</div><div class="psF">${P.pass.paid?`<p>The pass is yours. Rewards arrive in the inbox by themselves with every level.</p>`:`<p>The second row opens at once for all levels you have reached. Up to 200 diamonds of the price come back.</p><button class="go" data-pass ${busy?'disabled':''}>${icon('gem')}${n(cost)}${cash?` <small data-raw>${cash}</small>`:''}</button>`}</div></div>`,level:L};}
// ---- calendar: a small gift for each date ----
export function calView(day,taken,claimed){const [y,m,d]=day.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate(),k=taken.length+(claimed?0:1);let h='';
  for(let i=1;i<=last;i++){const g=gift(i),got=taken.includes(i);h+=`<div class="dy${got?' got':i<d?' past':i===d&&!claimed?' now':''}"><small>${i}</small>${giftIcons(g)}${got?icon('ok'):''}</div>`;}
  return{days:h,marks:Object.entries(MARKS).map(([c,g])=>`<div class="mk${taken.length>=c?' got':''}${k==c&&!claimed?' now':''}"><b>${c} gifts</b>${giftIcons(g)}${taken.length>=c?icon('ok'):''}</div>`).join('')};}
export const hms=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),p=v=>String(v).padStart(2,'0');return p(t/3600|0)+':'+p((t/60|0)%60)+':'+p(t%60);};
// ---- account, a tab of Settings ----
export function accountView(cloud,s,privacy){const row=(a,b,w)=>`<div class="set${w?' wide':''}"><span>${a}</span>${b}</div>`,but=(id,t,ic,bad)=>`<button class="ghost${bad?' bad':''}" data-acc="${id}">${icon(ic)}<span>${t}</span></button>`,link=privacy?row('Privacy policy',but('privacy','Open','next')):'';
  if(cloud.trial)return `<p class="wide">Trial version: your progress is kept on this device only. Accounts and rating open together with the server of the game.</p>`+row('First page',but('door','Open','next'))+link;
  if(!cloud.on)return '<p class="wide">No connection with the server yet.</p>'+link;
  return row('Account',`<b class="pid" data-raw>${cloud.me.mask}</b>`)+row('Pilot number',`<b class="pid" data-raw>${cloud.id}</b>`)+row('Sign out<small>Everything stays with your account.</small>',but('out','Sign out','back'))+link+row('Delete account<small>Diamonds, ships, rating and purchases are erased for ever.</small>',but('delete','Delete','lock',true));}
// ---- league ladder ----
export const ladder=r=>`<div class="lad">${LEAGUES.map(l=>`<div class="${league(r).id===l.id?'on':''}" style="--k:${l.col}">${icon('league')}<b>${l.name}</b><small>${l.from||'0'}+</small><span>${icon('gem')}${l.gems}</span></div>`).join('')}</div>`;
