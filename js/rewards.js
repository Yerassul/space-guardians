// Everything won waits in the inbox until it is taken: one line for each reward, with where it came from.
// reveal() shows a reward in the middle of the screen, with rays of light turning behind it.
import {icon} from './icons.js';
import {giftIcons} from './daily.js';
const KEYS=['credits','gems','parts'],PIC={credits:'credit',gems:'gem',parts:'part'},NAME={credits:'credits',gems:'diamonds',parts:'ship parts'};
const clean=g=>Object.fromEntries(KEYS.filter(k=>g[k]>0).map(k=>[k,g[k]]));
export function makeRewards({$,store,bank,snd,change}){
  let list=store.get('inbox',[]);if(!Array.isArray(list))list=[];const save=()=>{store.set('inbox',list);change();};
  const sum=l=>{const o={};for(const r of l)for(const k of KEYS)if(r.g[k])o[k]=(o[k]||0)+r.g[k];return o;};
  const when=t=>{const d=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5+.5);return d<=0?'Today':d===1?'Yesterday':`${d} days ago`;};
  let timer=0,after=null;const shut=()=>{clearTimeout(timer);$('reveal').classList.remove('on');const f=after;after=null;f&&f();};
  const api={get count(){return list.length;},sum:()=>sum(list),
    add(src,g){g=clean(g);if(!Object.keys(g).length)return false;list.unshift({src,g,at:Date.now()});while(list.length>80){const a=list.pop(),b=list.pop();list.push({src:'Earlier rewards',g:sum([a,b]),at:b.at});}save();return true;},
    take(i){const r=list[i];if(!r)return;list.splice(i,1);bank(r.g);save();snd.play('buy');},
    takeAll(){if(!list.length)return;const g=sum(list),n=list.length;list=[];bank(g);save();api.reveal(g,'All taken',n===1?'1 reward':`${n} rewards`);},
    // the server has the diamonds already: they leave the list when an account is made
    noGems(){let n=0;for(const r of list){n+=r.g.gems||0;delete r.g.gems;}list=list.filter(r=>Object.keys(r.g).length);save();return n;},
    render(){const g=sum(list);$('inList').innerHTML=list.length?list.map((r,i)=>`<div class="in"><div class="ig">${giftIcons(r.g).replace(/<\/svg>(?=\d)/g,'</svg>+')}</div><b>${r.src}</b><small>${when(r.at)}</small><button class="ghost" data-take="${i}">Take</button></div>`).join(''):`<p class="none">The inbox is empty. Prizes from races, missions and gifts arrive here.</p>`;
      $('inAll').disabled=!list.length;$('inSum').innerHTML=list.length?giftIcons(g):'';},
    // then: what happens when the picture closes
    reveal(g,title,sub,then){g=clean(g);const E=$('reveal');after=then||null;E.innerHTML=`<div class="rays"></div><div class="halo"></div><h2>${title}</h2><div class="rw">${Object.entries(g).map(([k,n],i)=>`<div style="--d:${i*.12}s">${icon(PIC[k])}<b data-n="${n}">+0</b><small>${k==='parts'&&n===1?'ship part':NAME[k]}</small></div>`).join('')}</div><p>${sub||''}</p>`;
      E.classList.add('on');snd.play('gift');const t0=performance.now(),b=[...E.querySelectorAll('[data-n]')],run=()=>{const k=Math.min(1,(performance.now()-t0-250)/650);if(k>=0)for(const e of b)e.textContent='+'+Math.round(e.dataset.n*(1-(1-k)**3)).toLocaleString();if(k<1&&E.classList.contains('on'))requestAnimationFrame(run);};run();
      clearTimeout(timer);timer=setTimeout(shut,3200);}};
  $('reveal').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();shut();});
  return api;}
