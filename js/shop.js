// The shop, the calendar of gifts and the player's account in Settings: what they look like. What a press does is in main.js.
import {icon} from './icons.js';
import {PACKS,GOODS,MARKS,gift,LEAGUES,league} from './catalog.js';
import {FLAMES} from './ships.js';
import {giftIcons} from './daily.js';
const n=v=>v.toLocaleString();
export const badge=r=>{const l=league(r);return `<span class="lg" style="--k:${l.col}">${icon('league')}${l.name}</span>`;};
// ---- shop ----
const size={gems_100:1,gems_550:2,gems_1200:3,gems_2500:4,gems_6500:5};
const heap=(k,m)=>`<div class="heap h${m}">${icon(k).repeat(m)}</div>`;
// s: {tab, cloud, gems, has(item), flame, busy}
export function shopView(s){const open=s.cloud.has,can=open&&(s.cloud.test||s.cloud.price('gems_100'));
  if(s.tab==='gems')return `<div class="pks">${Object.entries(size).map(([k,m])=>`<button class="pk" data-pack="${k}" ${can&&!s.busy?'':'disabled'}>${PACKS[k].more?`<i>+${PACKS[k].more}%</i>`:''}${heap('gem',m)}<b>${n(PACKS[k].gems)}</b><em>${s.cloud.price(k)||'Soon'}</em></button>`).join('')}
    <button class="pk hot" data-pack="starter_1" ${can&&!s.busy&&!s.cloud.me?.once.includes('starter_1')?'':'disabled'}><i>Once</i><div class="heap">${icon('gift')}</div><b>Starter pack</b><small>300 diamonds, 5 ship parts and the paint Nebula</small><em>${s.cloud.me?.once.includes('starter_1')?'Yours':s.cloud.price('starter_1')||'Soon'}</em></button>
    <button class="pk hot" data-pack="card_30" ${can&&!s.busy?'':'disabled'}><i>30 days</i><div class="heap">${icon('card')}</div><b>Diamond card</b><small>15 diamonds every day, 450 in all</small><em>${s.cloud.price('card_30')||'Soon'}</em></button>
    <button class="pk free" data-go="daily"><div class="heap">${icon('calendar')}</div><b>For free</b><small>Calendar, Gravity Shot, online races</small><em>Open</em></button></div>
    <p class="foot">${can?'The shop of your device takes the payment. The game never sees your card.':'Diamond packs open together with the store version of the game. Everything else works now.'}</p>`;
  if(s.tab==='trade')return `<div class="pks five">${['credits_1500','credits_8000','credits_36000','parts_1','parts_10'].map((k,i)=>{const g=GOODS[k],c=!!g.credits;return `<button class="pk" data-good="${k}" ${s.busy?'disabled':''}>${heap(c?'credit':'part',c?i+1:i-2)}<b>${n(g.credits||g.parts)}</b><small>${c?'credits':g.parts>1?'ship parts':'ship part'}</small><em>${icon('gem')}${g.cost}</em></button>`;}).join('')}</div><p class="foot">Upgrades make the ship better in missions. In rated races all ships are equal, so diamonds never buy a win.</p>`;
  return `<div class="pks">${Object.entries(FLAMES).map(([k,f])=>{const id='flame:'+k,mine=k==='blue'||s.has(id);return `<button class="pk fl${s.flame===k?' on':''}" data-flame="${k}" ${s.busy?'disabled':''}><div class="flm" style="--k:${f.sw}"></div><b>${f.name}</b><em>${s.flame===k?'On the ship':mine?'Yours':icon('gem')+GOODS[id].cost}</em></button>`;}).join('')}
    <button class="pk free" data-paints><div class="heap">${icon('paint')}</div><b>Paint</b><small>Eight colours for the hull</small><em>Garage</em></button></div><p class="foot">Engine flames are for all nine ships. Others see them in online races.</p>`;}
// ---- calendar: a small gift for each date ----
export function calView(day,taken,claimed){const [y,m,d]=day.split('-').map(Number),last=new Date(Date.UTC(y,m,0)).getUTCDate(),k=taken.length+(claimed?0:1);let h='';
  for(let i=1;i<=last;i++){const g=gift(i),got=taken.includes(i);h+=`<div class="dy${got?' got':i<d?' past':i===d&&!claimed?' now':''}"><small>${i}</small>${giftIcons(g)}${got?icon('ok'):''}</div>`;}
  return{days:h,marks:Object.entries(MARKS).map(([c,g])=>`<div class="mk${taken.length>=c?' got':''}${k==c&&!claimed?' now':''}"><b>${c} gifts</b>${giftIcons(g)}${taken.length>=c?icon('ok'):''}</div>`).join('')};}
export const hms=ms=>{const t=Math.max(0,Math.ceil(ms/1000)),p=v=>String(v).padStart(2,'0');return p(t/3600|0)+':'+p((t/60|0)%60)+':'+p(t%60);};
// ---- account, a tab of Settings ----
export function accountView(cloud,s,privacy){const row=(a,b,w)=>`<div class="set${w?' wide':''}"><span>${a}</span>${b}</div>`,but=(id,t,ic,bad)=>`<button class="ghost${bad?' bad':''}" data-acc="${id}">${icon(ic)}<span>${t}</span></button>`,link=privacy?row('Privacy policy',but('privacy','Open','next')):'';
  if(!cloud.has)return `<p class="wide">Your progress is kept on this device. Accounts, rating and saving to the server open together with online races.</p>`+link;
  if(!cloud.on)return `<p class="wide">${cloud.gone?'There is no account on this device now.':'No connection with the server yet.'}</p>`+row('Recovery code',`<span class="cod"><input id="acCode" maxlength="19" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX">${but('restore','Restore','again')}</span>`,1)+(cloud.gone?row('New account',but('fresh','Start','play')):row('Connection',but('sync','Try again','again')))+link;
  return row('Pilot number',`<b class="pid" data-raw>${cloud.id}</b>`)+row(`Recovery code<small>Write it down. It brings back diamonds and progress on any device.</small>`,s.show?`<b class="pid" data-raw>${(cloud.code||'').match(/.{4}/g)?.join('-')||''}</b>`:but('show','Show','ask'))
    +row('Move from another device',`<span class="cod"><input id="acCode" maxlength="19" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX">${but('restore','Restore','again')}</span>`,1)+row('Save progress now',but('save',s.saved?'Saved':'Save','ok'))+link+row('Delete account<small>Diamonds, rating and purchases are erased for ever.</small>',but('delete','Delete','lock',true));}
// ---- league ladder ----
export const ladder=r=>`<div class="lad">${LEAGUES.map(l=>`<div class="${league(r).id===l.id?'on':''}" style="--k:${l.col}">${icon('league')}<b>${l.name}</b><small>${l.from||'0'}+</small><span>${icon('gem')}${l.gems}</span></div>`).join('')}</div>`;
