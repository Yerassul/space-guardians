// Online race: two to six people, each on their own device. There are three ways into a room:
//   find()   the game server looks for people of a similar rating; it keeps the time, checks what is said and changes the rating
//   create() / join()   friends, by a five-letter code. With a server they meet there; without one the devices talk to each other directly
//            (WebRTC), one of them is the host, and a public broker (PeerJS) is used only to find each other.
// Each device is the judge of its own ship: a hit is sent to the one who was hit, and that device counts the damage.
// Everything that arrives comes from another device: numbers are checked, texts are cut and cleaned.
import {cleanName,newRating} from './catalog.js';
export {cleanName,newRating};
const ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',PRE='space-guardians-',VERSION=2,MAX=6;
export const COLORS=['#5fd0ff','#ff7a4d','#ffd257','#8fe38a','#d59bff','#ff8fb8'];
const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,v)):d;
export const cleanCode=s=>String(s??'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,5);
// cloud: js/cloud.js. on: {change(), start(map), go(ms), result(rows, myId), alone(), hit({dmg, rocket, from}), mine(m), boom(id), gone(peer), closed(why)}; valid: {ship(s), paint(s), map(s)}
export function makeNet({me,valid,on,cloud}){
  let peer=null,host=null,conns=new Map(),timer=0,myId='',wait=0,late=0,path='',tries=0,again=0,told=0;
  const WHY={version:'The game versions differ. Reload the page',twice:'This account is searching on another device',banned:'This account is closed',sign:'This account was opened on another device',over:'This race is over',alone:'The others have left',no_room:'There is no room with this code',full:'The room is full',started:'The race has started. Try again in a minute',again:'Try once more',cheat:'The server stopped this flight: the numbers of the ship were not possible',broken:'Something went wrong. Try again'};
  const N={on:false,busy:'',code:'',error:'',isHost:false,racing:false,list:[],map:'',served:false,rated:false,waiting:0,since:0,boss:'',
    get leads(){return N.served?N.boss===myId:N.isHost;},get id(){return myId;},
    get mine(){return N.list.find(p=>p.id===myId);},others:()=>N.list.filter(p=>p.id!==myId),
    async create(map){N.map=map;if(cloud.on){let c='';for(const v of crypto.getRandomValues(new Uint8Array(5)))c+=ABC[v%ABC.length];return friends(c,true);}let code='';const r=crypto.getRandomValues(new Uint32Array(5));for(const v of r)code+=ABC[v%ABC.length];await open(PRE+code,()=>{N.isHost=true;N.code=code;myId='h';N.list=[self()];ready();});},
    async join(code){code=cleanCode(code);if(code.length!==5){N.error='The code has five signs';on.change();return;}
      if(cloud.on)return friends(code,false);
      await open(undefined,()=>{N.busy='Looking for the room…';on.change();const c=host=peer.connect(PRE+code,{reliable:true,serialization:'json'});clearTimeout(wait);wait=setTimeout(()=>fail('No answer from this room. Check the code and try again'),14000);
        c.on('open',()=>{clearTimeout(wait);N.isHost=false;N.code=code;c.send({t:'hi',v:VERSION,...me()});});c.on('data',d=>fromHost(d));c.on('close',()=>N.on||N.busy?leave('The host closed the room'):0);c.on('error',()=>fail('The connection was lost'));});},
    find(){leave('');Object.assign(N,{served:true,rated:true,busy:'Looking for pilots of your rating…',waiting:1,since:Date.now()});path='queue';on.change();link();},
    leave(){if(N.served&&host)send({t:'leave'});leave('');},
    update(){const s=N.mine;if(!s)return;Object.assign(s,self(),{ready:s.ready});if(N.isHost)room();else send({t:'me',...me()});}, // another ship or name was chosen
    ready(v){const s=N.mine;if(!s)return;s.ready=v;if(N.isHost)room();else send({t:'ready',v});on.change();},
    setMap(m){if(N.served)return send({t:'map',map:m});if(N.isHost){N.map=m;room();on.change();}},
    canStart:()=>N.leads&&!N.racing&&N.list.length>1&&N.others().every(p=>p.ready),
    start(){if(!N.canStart())return;if(N.served)return send({t:'begin'});all({t:'start',map:N.map});begin(N.map);},
    loaded(){told=1;if(N.isHost){N.mine.loaded=true;check();}else send({t:'loaded'});},
    state(s){s.t='s';if(N.isHost){s.id=myId;all(s);}else send(s);},
    hit(to,dmg,rocket){relay({t:'hit',to,from:myId,dmg,rocket});},
    mine_(m){relay({t:'mine',from:myId,id:m.id,p:m.p,x:m.x,y:m.y});},
    boom(id){relay({t:'boom',from:myId,id});},
    done(time){const s=N.mine;s.done=time;relay({t:'done',from:myId,time});},
    out(by){relay({t:'out',from:myId,by});},
    back(){const s=N.mine;if(!s)return;s.ready=false;if(N.isHost){N.racing=false;room();}else{N.racing=false;send({t:'ready',v:false});}on.change();}};
  const self=()=>({id:myId,...me(),ready:false,s:null});
  // ---- a room on the server ----
  function friends(code,fresh){leave('');Object.assign(N,{served:true,rated:false,busy:fresh?'Connecting…':'Looking for the room…',code});path='friends/'+code+(fresh?'?new':'');on.change();link();}
  function link(){clearTimeout(wait);const ws=new WebSocket(cloud.ws(path)),mine=host={get open(){return ws.readyState===1;},send:d=>ws.send(JSON.stringify(d)),close:()=>ws.close()};wait=setTimeout(()=>ws.close(),12000);
    ws.onopen=()=>{clearTimeout(wait);if(!path.startsWith('room/'))mine.send({t:'hi',v:VERSION,...cloud.auth(),...me()});};
    ws.onmessage=e=>{if(host!==mine)return;tries=0;let d;try{d=JSON.parse(e.data);}catch(x){return;}if(d.t==='match'){path=`room/${d.room}?k=${d.k}`;N.busy='Pilots found';N.waiting=0;on.change();host=null;ws.close();link();return;}fromHost(d);};
    // a lost connection: for twenty seconds the server keeps the place in the race
    ws.onclose=()=>{if(host!==mine)return;host=null;clearTimeout(wait);if(++tries>6||path==='queue'&&tries>2)return fail(N.on?'The connection was lost':'No connection. Try again');again=setTimeout(link,500*tries);};}
  const send=d=>{if(host&&host.open)host.send(d);},all=(d,skip)=>{for(const[id,c]of conns)if(id!==skip&&c.open)c.send(d);};
  const relay=d=>{if(N.isHost){if(d.to){const c=conns.get(d.to);c&&c.open&&c.send(d);}else all(d,d.from);}else send(d);};
  const pub=p=>({id:p.id,name:p.name,ship:p.ship,paint:p.paint,flame:p.flame,rating:p.rating,ready:p.ready});
  const room=()=>all({t:'room',map:N.map,racing:N.racing,list:N.list.map(pub)});
  function person(d,id){return{id,pid:String(d.pid||'').slice(0,12),name:cleanName(d.name),flame:valid.flame(d.flame)?d.flame:'blue',ship:valid.ship(d.ship)?d.ship:'scout',paint:valid.paint(d.paint)?d.paint:'classic',rating:Math.round(num(d.rating,100,4000,1000))};}
  function ready(){clearTimeout(wait);N.on=true;N.busy='';N.error='';on.change();clearInterval(timer);timer=setInterval(()=>{const t=performance.now();for(const p of N.others())if(!N.served&&N.racing&&p.at&&t-p.at>9000)gone(p.id);},1500);}
  function fail(why){leave(why);}
  function leave(why){clearTimeout(wait);clearTimeout(again);tries=0;clearInterval(timer);const was=N.on;for(const c of conns.values())try{c.close();}catch(e){}conns.clear();try{host&&host.close();}catch(e){}host=null;try{peer&&peer.destroy();}catch(e){}peer=null;
    Object.assign(N,{on:false,busy:'',code:'',isHost:false,list:[],error:why||'',served:false,waiting:0,boss:''});const r=N.racing;N.racing=false;if(was&&why)on.closed(why,r);on.change();}
  async function open(id,then){leave('');N.busy='Connecting…';on.change();
    try{const{Peer}=await import('./vendor/peer.js');peer=id?new Peer(id,globalThis.SG_PEER||{}):new Peer(globalThis.SG_PEER||{});}catch(e){return fail('Online play cannot start here');}
    const mineP=peer;wait=setTimeout(()=>fail('No connection. Online play needs the internet, and it works from the web link of the game'),14000);
    peer.on('open',()=>{if(peer===mineP&&!N.on)then();});
    peer.on('error',e=>{if(peer!==mineP)return;if(e.type==='peer-unavailable')fail('There is no room with this code');else if(e.type==='browser-incompatible')fail('This browser cannot play online');else if(!N.on)fail(e.type==='unavailable-id'?'Try once more':'No connection. Online play needs the internet, and it works from the web link of the game');});
    peer.on('disconnected',()=>{if(peer===mineP&&N.on)setTimeout(()=>{try{peer===mineP&&!peer.destroyed&&peer.disconnected&&peer.reconnect();}catch(e){}},2000);}); // the race goes on without the broker
    peer.on('connection',c=>{if(peer!==mineP)return;c.on('data',d=>fromGuest(c,d));c.on('close',()=>gone(c.gid));c.on('error',()=>gone(c.gid));});}
  function gone(id){if(!id)return;const p=N.list.find(q=>q.id===id);if(!p)return;N.list=N.list.filter(q=>q.id!==id);if(N.isHost){const c=conns.get(id);conns.delete(id);try{c&&c.close();}catch(e){}all({t:'gone',id});room();check();}on.gone(p);on.change();}
  let count=0;
  function fromGuest(c,d){if(!d||typeof d!=='object'||!N.isHost)return;
    if(d.t==='hi'){if(c.gid)return;const no=d.v!==VERSION?'The game versions differ. Reload the page':N.list.length>=MAX?'The room is full':N.racing?'The race has started. Try again in a minute':'';if(no){c.send({t:'no',why:no});setTimeout(()=>c.close(),500);return;}
      c.gid='g'+ ++count;conns.set(c.gid,c);N.list.push({...person(d,c.gid),ready:false,s:null});c.send({t:'you',id:c.gid});room();on.change();return;}
    const p=N.list.find(q=>q.id===c.gid);if(!p)return;
    if(d.t==='me'){Object.assign(p,person(d,p.id));room();on.change();}
    else if(d.t==='ready'){p.ready=!!d.v;room();on.change();}
    else if(d.t==='loaded'){p.loaded=true;check();}
    else{d.from=p.id;if(d.t==='s'){d.id=p.id;all(d,p.id);}else if(['hit','mine','boom','done','out'].includes(d.t)){if(d.to&&d.to!==myId){relay(d);return;}if(!d.to)all(d,p.id);}event(d);}}
  function fromHost(d){if(!d||typeof d!=='object')return;
    if(d.t==='no')fail(N.served?WHY[d.why]||WHY.broken:String(d.why||'').slice(0,80));
    else if(d.t==='q'){N.waiting=num(d.n,1,1e5,1);on.change();}
    else if(d.t==='alone'){N.racing=false;on.alone();on.change();}
    else if(d.t==='result'){N.racing=false;on.result((Array.isArray(d.rows)?d.rows.slice(0,MAX):[]).map(r=>({...person(r,String(r.id).slice(0,8)),place:num(r.place,1,MAX,1),time:num(r.time,0,3600),delta:Math.round(num(r.delta,-100,100))})),myId);if(N.rated)leave('');}
    else if(d.t==='you'){const back=N.on&&myId===d.id;myId=String(d.id).slice(0,8);if(path.endsWith('?new'))path=path.slice(0,-4);if(!back)N.list=[self()];ready();if(back&&N.racing){if(told)send({t:'loaded'});if(N.mine?.done)send({t:'done',time:N.mine.done});}}
    else if(d.t==='room'){if(valid.map(d.map))N.map=d.map;N.boss=String(d.host||'').slice(0,8);const old=new Map(N.list.map(p=>[p.id,p]));N.list=(Array.isArray(d.list)?d.list.slice(0,MAX):[]).map(q=>{const id=String(q.id).slice(0,8);return Object.assign(old.get(id)||{s:null},person(q,id),{ready:!!q.ready});});on.change();}
    else if(d.t==='start'){if(d.again&&N.racing)return;if(valid.map(d.map))begin(d.map);}
    else if(d.t==='go')on.go(num(d.ms,-9000,3e5,-5000));
    else if(d.t==='gone')gone(String(d.id));
    else event(d);}
  function begin(map){told=0;N.racing=true;N.map=map;for(const p of N.list)Object.assign(p,{s:null,done:0,loaded:false,at:0,ready:false});clearTimeout(late);if(N.isHost)late=setTimeout(()=>{if(N.racing&&N.list.some(p=>p.loaded)){for(const p of N.list)p.loaded=true;check();}},25000);on.start(map);} // nobody waits for ever for a slow phone
  function check(){if(!N.isHost||!N.racing)return;if(N.list.every(p=>p.loaded)){clearTimeout(late);for(const p of N.list)p.loaded=false;all({t:'go',ms:-5000});on.go(-5000);}}
  function event(d){const p=N.list.find(q=>q.id===(d.t==='s'?d.id:d.from));if(!p||p.id===myId)return;
    if(d.t==='s'){p.at=performance.now();p.s={p:num(d.p,-100,9000),x:num(d.x,-40,40),y:num(d.y,-20,20),vx:num(d.vx,-120,120),vy:num(d.vy,-120,120),v:num(d.v,0,600),hp:num(d.hp,0,1),sh:num(d.sh,0,1),dead:!!d.dead,b:!!d.b,fresh:true};}
    else if(!N.racing)return;
    else if(d.t==='hit')on.hit({dmg:num(d.dmg,0,60),rocket:!!d.rocket,from:p});
    else if(d.t==='mine')on.mine({id:p.id+'/'+String(d.id).slice(0,24),p:num(d.p,0,9000),x:num(d.x,-40,40),y:num(d.y,-20,20),owner:p});
    else if(d.t==='boom')on.boom(String(d.id).slice(0,40),p);
    else if(d.t==='done'){p.done=num(d.time,1,3600,3600);on.done(p);}
    else if(d.t==='out')on.out(p,String(d.by??''));}
  return N;}
