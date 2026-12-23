const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390}});const s=async n=>{await p.run(3,.03);await p.waitForTimeout(450);await p.screenshot({path:'nm_'+n+'.png'});};
await s('home');
const c=(q)=>p.evaluate(q=>document.querySelector(q).click(),q);
await c('[data-mode=galaxy]');await s('galaxy');await c('#galaxy [data-ask]');await s('cxp');await c('[data-cx=maps]');await s('cxm');await c('[data-cx=ships]');await c('[data-cid=crab]');await p.run(60,.05);await s('cxs');await c('[data-cx-out]');await c('#galaxy [data-go=home]');
await c('[data-mode=mission]');await s('miss');await c('#missions [data-go=home]');await c('[data-mode=endless]');await s('sect');await c('#sectors [data-go=home]');
await c('#giftB');await s('daily');await c('#claim');await s('daily2');await c('#shotGo');await p.waitForTimeout(600);await p.screenshot({path:'nm_shot.png'});await c('#shot [data-go=daily]');await c('#daily [data-go=home]');
await p.evaluate(()=>{__sg.setShip('sentinel')});await c('#shipCard [data-go=garage]');await p.run(60,.05);await s('gar');await c('[data-tab=paint]');await c('[data-paint=ember]');await s('paint');await c('[data-wear=ember]');await c('[data-paint=gold]');await s('paint2');
await p.done();})();
