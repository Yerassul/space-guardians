// The player's account. With a server address (js/server.js) everything of value lives on the server: this file signs in, asks, and
// shows what the server answered; without a connection there is no play. Without an address the game is a trial: the same rules
// (js/economy.js) run on the device, purchases cost nothing, and nothing of it moves to the real game.
import {API as HOME} from './server.js';
import {GAME,PACKS,RACE_PAY,POINTS,dayOf,toMidnight,league} from './catalog.js';
import {record,turn,act as rule,paid,letter} from './economy.js';
const LOOKS=['best','log','paint','flame','ship','map','pilot','lay']; // kept with the account as a copy: nothing here has a value
const STORES={play:'https://play.google.com/billing'}; // a server cannot check purchases of the Microsoft Store made by a web app, so they stay off
export const WHY={net:'No connection. Try again',poor:'Not enough diamonds',credits:'Not enough credits',taken:'Already taken today',price:'The price has changed. Look again',slow:'Too often. Try again later',bad_name:'This name cannot be used',sign:'This account was opened on another device',banned:'This account is closed',yours:'You already have it',ship:'This ship is not yours yet',map:'This map is not open yet',
  store_off:'Purchases are not open yet',store_down:'The shop does not answer. The purchase will arrive later',pending:'The payment is still on its way',used:'This purchase belongs to another account',bad_purchase:'The shop does not know this purchase',flight:'This flight was not counted',strike:'The server did not accept this flight',
  email:'This is not an e-mail address',code:'The code does not fit. Look again or ask for a new one',google:'Google did not confirm the sign-in. Try again',mail_off:'Codes by e-mail are not open yet',mail_down:'The letter could not be sent. Try again later'};
export const why=e=>WHY[e]||'Something went wrong. Try again';
why.known=e=>Object.hasOwn(WHY,e)||['broken','bad','again','big','none','old','origin'].includes(e);
const word=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join('-');
const wait=ms=>new Promise(r=>setTimeout(r,ms));

// hello(): the pilot's name; change(): something is different; news(list): new letters in the inbox
export function makeCloud({store,hello,change,news}){
  const API=(h=>h==='.'?location.origin:h)(globalThis.SG_API??HOME);
  // what stands in the way of playing: '' nothing, 'out' not signed in, 'net' no connection, 'old' an old version, 'banned' closed, 'copy' a page the server does not know, 'wait' asking
  let a=API?store.get('acct',null):null,me=null,block=API?a?'wait':'out':'',up=false,skew=0,test=false,sign={google:'',mail:false,home:0},busy=null,saved='',savedAt=0,goods=null,prices={},last=0,passed=!!API,seen=null;
  const tz=()=>-new Date().getTimezoneOffset(),now=()=>Date.now()+skew;
  function stop(e){const b={old:'old',banned:'banned',origin:'copy',sign:'out',net:'net'}[e];if(b&&(a||b!=='net'))block=b;if(e==='sign'||e==='banned'){a=me=null;store.set('acct',null);}change();}
  async function call(path,b={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);let r,d;
    try{r=await fetch(`${API}/v1/${path}`,{method:'POST',body:JSON.stringify({...b,v:GAME}),headers:a?{authorization:`Bearer ${a.id}.${a.key}`}:{},signal:c.signal,cache:'no-store',keepalive:path==='save'&&document.hidden});d=await r.json();}
    catch(e){up=false;clearTimeout(t);stop('net');throw new Error('net');}clearTimeout(t);up=true;
    if(!r.ok){if(['old','origin','banned'].includes(d.error)||d.error==='sign'&&a)stop(d.error);throw new Error(d.error||'broken');}
    if(block==='net')block='';if(d.me)take(d.me);return d;}
  function take(m){me=m;skew=m.now-Date.now();block='';const ids=m.inbox.map(l=>l.id),fresh=seen?m.inbox.filter(l=>!seen.has(l.id)):[];seen=new Set(ids);change();if(fresh.length)news(fresh);}

  // ---- the trial: the same rules, on this device ----
  let P=null,card=null,bought=null;const clock=()=>({now:now(),day:dayOf(now(),tz())}),keep=()=>{store.set('P',P);store.set('trial',{card,bought});};
  function start(){const g=k=>store.get(k,undefined),old=g('P'),t=store.get('trial',{});bought=Array.isArray(t?.bought)?t.bought:[];card=t?.card&&/^\d{4}-\d\d-\d\d$/.test(t.card.until)?t.card:null;
    // before there was one record, each thing had a line of its own
    P=record(old??{credits:g('credits'),gems:g('gems'),parts:g('parts'),items:g('owned'),upg:g('upg'),missions:g('missions'),race:g('race'),loc:g('loc'),runs:g('runs'),inbox:(g('inbox')||[]).map((r,i)=>({...r,id:i+1})),n:100,tut:{true:2,false:1}[g('tut')]||0,cal:g('cal')});local();}
  function local(){const c=clock();turn(P,c);if(card&&card.paid<c.day&&card.paid<card.until){const end=c.day<card.until?c.day:card.until,n=Math.round((Date.parse(end)-Date.parse(card.paid))/864e5);card.paid=end;letter(P,{src:'Diamond card',g:{gems:n*PACKS.card_30.perDay}},c);}keep();}
  function here(name,b){const c=clock();if(name==='land'&&P.flight&&b.sec)c.now=Math.max(c.now,P.flight.at+b.sec*1000);const Q=structuredClone(P),r=rule(Q,name,b,c),old=new Set(P.inbox.map(l=>l.id));P=Q;keep();change();const f=P.inbox.filter(l=>!old.has(l.id));if(f.length)news(f);return r;}
  if(!API)start();const none=record({});

  // ---- signed in ----
  function sync(){if(!API){local();change();return Promise.resolve();}return busy??=(async()=>{try{
      const r=await fetch(API+'/v1/status',{cache:'no-store'}).catch(()=>null),s=r&&await r.json().catch(()=>null);if(!s||!s.v&&!s.error){up=false;block='net';return change();}up=true;
      if(s.error)return stop(s.error);if(s.v>GAME)return stop('old');sign=s.sign;test=!!s.shops.test;if(!a){block='out';return change();}
      await call('me',{tz:tz()});last=Date.now();await owed().catch(()=>{});if(s.shops.play)await openShop();change();
    }catch(e){change();}finally{busy=null;}})();}
  async function act(name,b={}){if(!API)return here(name,b);if(!a)throw new Error('sign');const q={nonce:word(),...b};
    for(let i=0;;i++)try{const {me:_,...r}=await call(name,q);return r;}catch(e){if(e.message!=='net'||i>=2)throw e;await wait(800*(i+1));}} // the same press, asked again, counts once
  // a flight that ended without a connection is reported as soon as there is one again
  async function owed(){const o=store.get('owe',null);if(!o||!a||o.who!==a.id)return null;try{const r=await act('land',o.r);store.set('owe',null);return r;}catch(e){if(e.message!=='net')store.set('owe',null);throw e;}}
  async function openShop(){if(goods||!window.getDigitalGoodsService)return;try{goods=await getDigitalGoodsService(STORES.play);for(const i of await goods.getDetails(Object.keys(PACKS)))prices[i.itemId]={v:+i.price.value,c:i.price.currency};
      for(const p of await goods.listPurchases())await call('pay',{store:'play',sku:p.itemId,token:p.purchaseToken}).catch(()=>{}); // paid earlier, but the connection was lost before the diamonds came
    }catch(e){goods=null;}}
  const cash=(v,c)=>new Intl.NumberFormat(document.documentElement.lang||'en',{style:'currency',currency:c}).format(v);
  async function enter(b){const d=await call('login',{...b,name:hello(),tz:tz()});a={id:d.id,key:d.key};store.set('acct',a);const o=store.get('owe',null);if(o&&o.who!==a.id)store.set('owe',null);
    if(d.save)for(const k of LOOKS)if(d.save[k]!==undefined)store.set(k,d.save[k]);change();return d;}

  const api={get has(){return !!API;},get trial(){return !API;},get on(){return !!(a&&me);},get up(){return !API||up&&!!me;},get me(){return me;},get id(){return a?.id;},get test(){return !API||test;},get sign(){return sign;},get API(){return API;},
    get block(){return block||(passed?'':'trial');},pass(){passed=true;change();},
    get P(){return API?me||none:P;},get card(){return API?me?.card||'':card&&card.until>=clock().day?card.until:'';},get bought(){return API?me?.bought||[]:bought;},get rating(){return me?me.rating:1000;},league:()=>league(me?me.rating:1000),
    auth:()=>({id:a.id,key:a.key}),ws:p=>API.replace(/^http/,'ws')+'/v1/'+p,call,sync,act,now,why,day:()=>dayOf(now(),me?me.tz:tz()),left:()=>toMidnight(now(),me?me.tz:tz()),
    // the game's own page tells the right time in the trial, where the server does not
    async clock(){if(API||!location.protocol.startsWith('http'))return;try{const r=await fetch(location.pathname,{method:'HEAD',cache:'no-store'}),t=Date.parse(r.headers.get('date'));if(t>Date.UTC(2026,11,1))skew=Math.abs(t-Date.now())>9e4?t-Date.now():0;local();change();}catch(e){}},
    // ---- flights ----
    async fly(b){if(API)await owed().catch(e=>{if(e.message==='net')throw e;});return(await act('fly',b)).flight;},
    async land(r){if(!API)return here('land',r);store.set('owe',{who:a?.id,r:{...r,nonce:word()}});return owed();},
    // a race among friends without a server
    treat(place){if(API)return;letter(P,{src:'Race with friends',g:{credits:RACE_PAY[place-1]>>1,xp:POINTS.race,task:'online'}},clock());keep();change();},
    give(g){if(API)return;for(const k of['credits','gems','parts'])P[k]+=g[k]||0;keep();change();}, // for the tests
    // ---- purchases ----
    price:sku=>prices[sku]?cash(prices[sku].v,prices[sku].c):api.test?'Test':'',
    // what so many diamonds cost in money, by the middle heap
    money(gems){const p=prices.gems_550;return p?'≈ '+cash(gems*p.v/PACKS.gems_550.gems,p.c):'';},
    async buy(sku){const token='test-'+word();if(!API){const c=clock(),K=PACKS[sku],g=paid(P,sku,bought.includes(sku));if(K.card){const from=card&&card.until>=c.day?card:null,far=(d,n)=>new Date(Date.parse(d)+n*864e5).toISOString().slice(0,10);card={until:far(from?from.until:far(c.day,-1),K.card),paid:from?from.paid:far(c.day,-1)};}bought=[...new Set([...bought,sku])];local();change();return g;}
      if(test&&!goods)return(await call('pay',{store:'test',sku,token})).got||{};
      const q=new PaymentRequest([{supportedMethods:STORES.play,data:{sku}}],{total:{label:'Total',amount:{currency:'USD',value:'0'}}});let r;try{r=await q.show();}catch(e){if(e.name==='AbortError')return null;throw new Error('store_down');}
      try{const d=await call('pay',{store:'play',sku,token:r.details.purchaseToken});await r.complete('success');return d.got||{};}catch(e){await r.complete('fail');throw e;}},
    // ---- in and out ----
    code:(email,lang)=>call('code',{email,lang}),enter,
    // Google's page opens in place of the game and comes back with ?in=. Only this device knows the word behind the hash that travels
    async google(){const w=[...crypto.getRandomValues(new Uint8Array(32))].map(x=>x.toString(16).padStart(2,'0')).join(''),h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(w)))].map(x=>x.toString(16).padStart(2,'0')).join('');store.set('door',w);const room=new URLSearchParams(location.search).get('room');if(room)store.set('room',room.slice(0,5));
      location.href='https://accounts.google.com/o/oauth2/v2/auth?'+new URLSearchParams({client_id:sign.google,redirect_uri:API+'/v1/google',response_type:'id_token',response_mode:'form_post',scope:'openid email',nonce:h,state:String(sign.home),prompt:'select_account',hl:document.documentElement.lang||'en'});},
    async back(){const u=new URL(location.href),how=u.searchParams.get('in');if(!how)return'';u.searchParams.delete('in');history.replaceState(null,'',u);const w=store.get('door','');store.set('door',null);if(how!=='google')return how==='back'?'':'google';if(!API||!w)return'google';try{await enter({google:w});return'';}catch(e){return e.message;}},
    async out(){await api.save(2).catch(()=>{});a=me=null;seen=null;for(const k of['acct','owe'])store.set(k,null);block='out';change();},
    async erase(){if(API){await call('erase');a=me=null;seen=null;block='out';}for(const k of['acct','owe','P','trial','credits','gems','parts','owned','upg','missions','race','loc','runs','inbox','cal','shot','shotWin','tut','me','mailSeen','shotOwe'])store.set(k,null);},
    // a copy of the looks and records, rarely
    async save(force){if(!api.on||!force&&Date.now()-savedAt<12e5)return;const d=Object.fromEntries(LOOKS.map(k=>[k,store.get(k,null)]).filter(([,v])=>v!==null)),s=JSON.stringify(d);if(s===saved||s.length>29000)return;const was=savedAt;savedAt=Date.now();try{await call('save',{data:d});saved=s;}catch(e){savedAt=was;if(force===2)throw e;}}};
  if(API){addEventListener('online',sync);addEventListener('offline',()=>{up=false;stop('net');});document.addEventListener('visibilitychange',()=>{if(document.hidden)api.save(Date.now()-savedAt>3e5);else if(Date.now()-last>60000)sync();});setInterval(()=>api.save(),60000);
    setInterval(()=>{if(!document.hidden&&(block==='net'||block==='wait'))sync();},6000);}
  return api;}
