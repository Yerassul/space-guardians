// The first flight: a quiet stretch of space, one task at a time, and the button that is meant shines.
// Each step: what to do on a phone and with a keyboard, which button it is about, how the scene is set, and when it is done.
import {tr} from './lang.js';
export const STEPS=[
  {id:'steer',phone:'Put your thumb on the empty side of the screen and move it to fly. Collect 6 blue crystals',pc:'Fly with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd>. Collect 6 blue crystals',note:'Crystals refill the shield',n:6,count:g=>g.state.gems},
  {id:'fire',btn:'bFire',phone:'Hold the fire button and break 3 asteroids. The guns help you aim',pc:'Hold <kbd>F</kbd> or the mouse button and break 3 asteroids. The guns help you aim',n:3,count:g=>g.state.run.n},
  {id:'sprint',btn:'bSprint',phone:'Tap sprint: faster flight, free, as long as you like',pc:'Hold <kbd>Shift</kbd>: faster flight, free, as long as you like',n:1,count:g=>g.sprinting()?1:0},
  {id:'boost',btn:'bBoost',phone:'Tap the flame for a short burst of full speed',pc:'Press <kbd>Space</kbd> for a short burst of full speed',n:1,count:g=>g.state.boostT>0?1:0},
  {id:'brake',btn:'bBrake',phone:'Tap the brake once. The ship stops completely',pc:'Press <kbd>X</kbd> once. The ship stops completely',n:1,count:g=>g.state.brake?1:0},
  {id:'go',phone:'To fly on, just move the stick or tap sprint',pc:'To fly on, just steer or press <kbd>Shift</kbd>',n:1,count:g=>g.state.brake?0:1},
  {id:'rocket',btn:'bMissile',phone:'A big rock ahead. Tap the rocket: it finds the target by itself',pc:'A big rock ahead. Press <kbd>Q</kbd>: the rocket finds the target by itself',n:1,count:g=>g.state.run.rockets||0},
  {id:'skill',btn:'bSpike',phone:'Every ship has its own ability. Tap it',pc:'Every ship has its own ability. Press <kbd>E</kbd>',n:1,count:g=>g.state.spikeT>0?1:0},
  {id:'warp',btn:'bWarp',phone:'The last one: a warp jump, far ahead in a moment',pc:'The last one: press <kbd>R</kbd> for a warp jump, far ahead in a moment',n:1,count:g=>g.state.warpT>0?1:0}];
export function makeTutor({box,$,coarse,state,picks,spawnRock,rocks,sprinting,say,done,keyOf=k=>k}){
  const g={state,sprinting};let i=-1,t=0,rest=0,tick=0;
  const light=()=>{for(const b of document.querySelectorAll('.ab.hint'))b.classList.remove('hint');const s=STEPS[i];if(s&&s.btn)$(s.btn).classList.add('hint');};
  const show=()=>{const s=STEPS[i];box.innerHTML=s?`<b>${i+1} / ${STEPS.length}</b><p>${coarse?s.phone:tr(s.pc).replace(/<kbd>(.+?)<\/kbd>/g,(m,k)=>`<kbd>${keyOf(k)}</kbd>`)}</p>${s.note?`<small>${s.note}</small>`:''}<u><i></i></u>`:'';box.classList.toggle('hide',!s);light();};
  const next=()=>{i++;t=tick=0;if(!STEPS[i]){show();return done();}const id=STEPS[i].id;if(id==='rocket')state.missiles=Math.max(2,state.missiles);if(id==='skill')state.spike=1;if(id==='warp')state.warp=1;if(id==='boost')state.boost=1;state.run.n=0;state.run.rockets=0;show();};
  return{get step(){return STEPS[i]&&STEPS[i].id;},
    begin(){i=-1;rest=.8;state.gems=0;},
    stop(){i=-1;rest=0;box.classList.add('hide');light();},
    update(dt){if(rest>0){if((rest-=dt)<=0)next();return;}const s=STEPS[i];if(!s)return;t+=dt;tick-=dt;const n=Math.min(s.n,s.count(g));box.lastChild.firstChild.style.transform=`scaleX(${n/s.n})`;
      // the scene for this task keeps coming until it is done
      if(tick<=0){if(s.id==='steer'){tick=2.6;picks.trail(-240,12);}
        if(s.id==='fire'){tick=2.4;spawnRock(-250,{cls:'medium',mat:'ice',at:[Math.max(-20,Math.min(20,state.x+(Math.random()-.5)*16)),Math.max(-8,Math.min(8,state.y+(Math.random()-.5)*8))],v:[0,0]});}
        if(s.id==='rocket'){tick=5;state.missiles=Math.max(1,state.missiles);spawnRock(-300,{cls:'large',at:[state.x+(Math.random()<.5?-9:9),state.y*.5],v:[0,0]});}}
      if(n>=s.n&&t>.5){say(i===STEPS.length-1?'':'Good');rest=s.id==='brake'?1.4:1.1;box.classList.add('hide');}}};
}
