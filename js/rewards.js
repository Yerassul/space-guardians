// Everything won waits in the inbox (a part of the player's record) until it is taken: one line for each reward, with where it came from.
// reveal() shows a reward in the middle of the screen, with rays of light turning behind it.
import {icon} from './icons.js';
import {giftIcons} from './daily.js';
const KEYS=['credits','gems','parts'],PIC={credits:'credit',gems:'gem',parts:'part'},NAME={credits:'credits',gems:'diamonds',parts:'ship parts'};
const clean=g=>Object.fromEntries(KEYS.filter(k=>g[k]>0).map(k=>[k,g[k]]));
// list(): the letters of the inbox; act(id): takes one of them, or all without an id, and answers with what was in them
export function makeRewards({$,list,act,snd,fail}){let busy=false;
  const sum=l=>{const o={};for(const r of l)for(const k of KEYS)if(r.g[k])o[k]=(o[k]||0)+r.g[k];return o;};
  const when=t=>{const d=Math.floor((new Date().setHours(0,0,0,0)-new Date(t).setHours(0,0,0,0))/864e5+.5);return d<=0?'Today':d===1?'Yesterday':`${d} days ago`;};
  let timer=0,after=null;const shut=()=>{clearTimeout(timer);$('reveal').classList.remove('on');const f=after;after=null;f&&f();};
  async function take(id){if(busy||!list().length)return;busy=true;api.render();try{const n=list().length,r=await act(id);if(id===undefined)api.reveal(r.got,'All taken',n===1?'1 reward':`${n} rewards`);else snd.play('buy');}catch(e){fail(e);}finally{busy=false;api.render();}}
  const api={get count(){return list().length;},take,takeAll:()=>take(),
    render(){const l=list(),g=sum(l),off=busy?'disabled':'';$('inList').innerHTML=l.length?l.map(r=>`<div class="in"><div class="ig">${giftIcons(r.g).replace(/<\/svg>(?=\d)/g,'</svg>+')}</div><b>${r.src}</b><small>${when(r.at)}</small><button class="ghost" data-take="${r.id}" ${off}>Take</button></div>`).join(''):`<p class="none">The inbox is empty. Prizes from races, missions and gifts arrive here.</p>`;
      $('inAll').disabled=busy||!l.length;$('inSum').innerHTML=l.length?giftIcons(g):'';},
    // then: what happens when the picture closes
    reveal(g,title,sub,then){g=clean(g);const E=$('reveal');after=then||null;E.innerHTML=`<div class="rays"></div><div class="halo"></div><h2>${title}</h2><div class="rw">${Object.entries(g).map(([k,n],i)=>`<div style="--d:${i*.12}s">${icon(PIC[k])}<b data-n="${n}">+0</b><small>${k==='parts'&&n===1?'ship part':NAME[k]}</small></div>`).join('')}</div><p>${sub||''}</p>`;
      E.classList.add('on');snd.play('gift');const t0=performance.now(),b=[...E.querySelectorAll('[data-n]')],run=()=>{const k=Math.min(1,(performance.now()-t0-250)/650);if(k>=0)for(const e of b)e.textContent='+'+Math.round(e.dataset.n*(1-(1-k)**3)).toLocaleString();if(k<1&&E.classList.contains('on'))requestAnimationFrame(run);};run();
      clearTimeout(timer);timer=setTimeout(shut,3200);}};
  $('reveal').addEventListener('pointerdown',e=>{e.stopPropagation();e.preventDefault();shut();});
  return api;}
