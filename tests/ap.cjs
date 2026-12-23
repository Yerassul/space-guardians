// approach and landing of the given planets
const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:720,height:405}});
for(const k of process.argv.slice(2)){const from=k==='dune'?'aqua':'dune';
 await p.evaluate(async([k,from])=>{await __sg.go({mode:'mission',m:{free:true,map:'abyss',type:'deliver',name:'x',from,to:k,n:3,time:99,density:.3,load:'food',frag:1,units:4,pay:100}});__sg.state.dist=300;},[k,from]);
 const S=async n=>{await p.evaluate(()=>__sg.composer.render());await p.screenshot({path:`ap_${k}_${n}.png`});};
 await p.run(130,1/30);await S(0);await p.run(40,1/30);await S(1);await p.run(36,1/30);await S(2);await p.run(56,1/30);await S(3);
 for(let i=0;i<400;i++){const a=await p.evaluate(()=>{for(let i=0;i<10;i++){const s=__sg.land.s;s.vx=-s.x;s.vz=-s.z;__sg.step(1/30);}return __sg.land.s.alt;});if(a<16){break;}}
 await S(4);for(let i=0;i<40;i++){const d=await p.evaluate(()=>{for(let i=0;i<10;i++){const s=__sg.land.s;s.vx=-s.x;s.vz=-s.z;__sg.step(1/30);}return __sg.land.s.down;});if(d>1.4)break;}await p.waitForTimeout(1300);await S(5);}
await p.done();})();
