// node war.cjs <defend|attack> <prefix> [steps...]: screenshots of a battle, with nobody steering
const {open}=require(process.env.SG?'./shot.cjs':'/home/user/t/shot.cjs');(async()=>{const [,,k,pre,...st]=process.argv;const p=await open(process.env.PH?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{});
await p.evaluate(async k=>{await __sg.go({mode:'siege',m:__sg.BATTLES.find(b=>b.type===k)});},k);
let i=0;for(const s of st.length?st:[30]){if(isNaN(s))await p.evaluate(s=>{const {siege:S,state,shipRoot:ship}=__sg;eval(s);},s);else{await p.run(+s);await p.screenshot({path:`/home/user/t/${pre}_${i++}.png`});}}
console.log(JSON.stringify(await p.evaluate(()=>{const {siege:S,state}=__sg;return{mode:state.mode,hp:state.hp,wave:S.wave,stage:S.stage,base:S.base.hp,foes:S.foes.filter(k=>k.active).map(k=>k.kind),scrap:S.scrap,info:__sg.renderer.info.render};})));await p.done();})();
