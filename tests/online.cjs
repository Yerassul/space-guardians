// Two people in one online race, with a broker on this computer. node online.cjs [pc|phone]
const {PeerServer}=require('/home/user/pt/node_modules/peer');const {open}=require('./shot.cjs');(async()=>{const port=9100+(process.pid%500);const srv=PeerServer({port,path:'/',host:'127.0.0.1'});
const phone=process.argv[2]==='phone',vp=phone?{viewport:{width:740,height:340},hasTouch:true,isMobile:true}:{viewport:{width:960,height:540}};
const [a,b]=await Promise.all([open(vp),open(vp)]);for(const p of[a,b]){await p.addStyleTag({content:'#load{display:none!important}'});await p.evaluate(port=>{window.SG_PEER={host:'127.0.0.1',port,path:'/',config:{iceServers:[]}};},port);}
const S=(p,f,...x)=>p.evaluate(f,...x),shot=(p,n)=>p.screenshot({path:`/tmp/on_${n}${phone?'p':''}.jpg`,type:'jpeg',quality:85});
for(const[p,n]of[[a,'Aru'],[b,'<b>Max']]){await p.click('[data-mode="race"]');await p.waitForTimeout(400);await p.click('[data-race=friends]');await p.fill('#onName',n);}
await shot(a,1);await b.fill('#onCode','AAAAA');await b.click('[data-on="join"]');await b.waitForTimeout(3500);console.log('wrong code:',await b.textContent('.msg'));
await a.click('[data-on="create"]');await a.waitForSelector('.room b');const code=await a.textContent('.room b');console.log('code',code);
await b.fill('#onCode',code.toLowerCase());await b.click('[data-on="join"]');await b.waitForSelector('.room b',{timeout:15000});await a.waitForFunction(()=>document.querySelectorAll('.who').length===2);
await b.click('[data-on="ship"]');await a.click('[data-on="map"][data-d="1"]');await b.click('[data-on="ready"]');await a.waitForSelector('[data-on="start"]:not([disabled])');await shot(a,2);await shot(b,3);console.log((await a.innerText('.wide')).replace(/\s+/g,' '));
await a.click('[data-on="start"]');for(const p of[a,b])await p.waitForFunction(()=>__sg.state.mode==='play'&&!__sg.busy,null,{timeout:60000});await a.waitForFunction(()=>__sg.state.hold<10,null,{timeout:20000});await b.waitForFunction(()=>__sg.state.hold<10);
console.log('start',await S(a,()=>__sg.mapKey+' '+__sg.race.list.map(k=>k.name+' '+k.type)),await S(b,()=>__sg.mapKey+' '+__sg.race.list.map(k=>k.name+' '+k.type)));
// both fly; the clock of each page is stepped here
const fly=(p,n,js)=>p.evaluate(async([n,js])=>{const g=__sg,s=g.state,f=new Function('g','s','i',js);for(let i=0;i<n;i++){f(g,s,i);g.step(1/30);if(i%4===3)await new Promise(r=>setTimeout(r,8));}},[n,js]);
const both=(n,x,y)=>Promise.all([fly(a,n,x),fly(b,n,y)]);
await Promise.all([a,b].map(p=>p.evaluate(async()=>{while(__sg.state.hold>0){__sg.step(1/30);await new Promise(r=>setTimeout(r,60));}})));const calm='s.invuln=1;s.ix=-s.x*.05;s.iy=-s.y*.05;';await both(200,calm,calm);await both(60,calm+'s.boost=1;g.doBoost();',calm);
const see=()=>S(a,()=>{const g=__sg,k=g.race.list[0];return{me:g.state.dist*10|0,he:k.p|0,x:+k.x.toFixed(1),dead:!k.active}}),seeB=()=>S(b,()=>{const g=__sg,k=g.race.list[0];return{me:g.state.dist*10|0,he:k.p|0,x:+k.x.toFixed(1),dead:!k.active}});
console.log('A sees',await see(),'B sees',await seeB());
// A drops a mine, B sees it and hits it
await S(a,()=>{__sg.state.mines=1;__sg.doMine();});await b.waitForTimeout(300);console.log('mine at B',await S(b,()=>__sg.track.mines.map(m=>m.id+' '+(m.p|0)+' '+m.owner)));
const h0=await S(b,()=>[__sg.state.hp,__sg.state.sh].join());await S(b,()=>{const g=__sg,m=g.track.mines[0];g.state.dist=(m.p-6)/10;g.state.x=m.x;g.state.y=m.y;g.state.invuln=0;for(let i=0;i<12;i++)g.step(1/60);});await a.waitForTimeout(400);console.log('B before',h0,'after',await S(b,()=>[__sg.state.hp|0,__sg.state.sh|0].join()),'mines left at A',await S(a,()=>__sg.track.mines.length));
// B shoots A with rockets: shield, then ship
for(let i=0;i<2;i++){await S(a,()=>{__sg.state.invuln=0;});await S(b,()=>__sg.shipHit(__sg.race.list[0],0,true));await a.waitForTimeout(400);console.log('A after rocket',await S(a,()=>[__sg.state.hp|0,__sg.state.sh|0,__sg.state.respawn.toFixed(1),__sg.state.run.downs].join()));await S(a,()=>{__sg.state.invuln=0;for(let i=0;i<40;i++)__sg.step(1/60);});}
await b.waitForTimeout(200);console.log('B score text',await S(b,()=>document.getElementById('pop').textContent));await S(a,()=>__sg.state.dist=__sg.race.list[0].p/10+3);await S(b,()=>__sg.state.dist=300);await both(60,calm,calm);await S(b,()=>__sg.draw());await S(a,()=>__sg.draw());await shot(a,4);await shot(b,5);
await S(a,()=>__sg.state.dist=590);await both(90,calm,calm);await S(b,()=>__sg.state.dist=590);await both(90,calm,calm);await a.waitForTimeout(2000);await shot(a,6);await shot(b,7);for(const p of[a,b])console.log(await p.innerText('#over'),'|',await S(p,()=>__sg.rating));
await a.click('#back');await b.click('#back');await b.waitForTimeout(400);console.log((await b.innerText('.wide')).replace(/\s+/g,' '),await S(b,()=>JSON.stringify(__sg.cfg)));
await a.click('[data-leave]');await b.waitForTimeout(800);console.log('host left:',await b.textContent('.msg'));await a.done();await b.done();process.exit(0);})().catch(e=>{console.log('ERR',e.message.slice(0,700));process.exit(1);});
