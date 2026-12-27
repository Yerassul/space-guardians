// The player's account on the game server: diamonds, rating, gifts, purchases and a copy of the progress. Nothing here decides anything; it asks, and shows what the server answered.
// Without a server address (js/server.js) `on` stays false and the game keeps to the device.
import {API as HOME} from './server.js';
import {dayOf,toMidnight,GOODS} from './catalog.js';
const KEEP=['credits','parts','upg','missions','race','best','log','loc','runs','paint','flame','ship','tut','inbox','map'];
const STORES={play:'https://play.google.com/billing'}; // purchases through the Microsoft Store cannot be checked by a server from a web app, so they stay off
export const WHY={net:'No connection. Try again',poor:'Not enough diamonds',taken:'Already taken today',slow:'Too often. Try again later',bad_name:'This name cannot be used',no_code:'There is no such code',sign:'This account was opened on another device',banned:'This account is closed',yours:'You already have it',store_off:'Purchases are not open yet',store_down:'The shop does not answer. The purchase will arrive later',pending:'The payment is still on its way',used:'This purchase belongs to another account',bad_purchase:'The shop does not know this purchase'};
export const why=e=>WHY[e]||'Something went wrong. Try again';
export function makeCloud({store,hello,made,change,letters,lost}){
  const API=(h=>h==='.'?location.origin:h)(globalThis.SG_API??HOME);let a=API?store.get('acct',null):null,me=a?store.get('me',null):null,up=false,skew=0,gone=false,test=false,busy=null,saved='',savedAt=0,goods=null,prices={},last=0;
  const tz=()=>-new Date().getTimezoneOffset(),now=()=>Date.now()+skew;
  async function call(path,b={}){const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);let r,d;
    try{r=await fetch(`${API}/v1/${path}`,{method:'POST',body:JSON.stringify(b),headers:a?{authorization:`Bearer ${a.id}.${a.key}`}:{},signal:c.signal,cache:'no-store',keepalive:path==='save'&&document.hidden});d=await r.json();}
    catch(e){up=false;clearTimeout(t);change();throw new Error('net');}clearTimeout(t);up=true;
    if(!r.ok){if(d.error==='sign'&&a&&path!=='hello'){a=me=null;gone=true;store.set('acct',null);store.set('me',null);lost();}throw new Error(d.error||'broken');}
    if(d.me)take(d.me);return d;}
  function take(m){me=m;skew=m.now-Date.now();store.set('me',me);const known=store.get('mailSeen',[]),fresh=m.mail.filter(l=>!known.includes(l.id));
    if(m.mail.length){store.set('mailSeen',[...known,...fresh.map(l=>l.id)].slice(-150));if(fresh.length)letters(fresh);call('read',{ids:m.mail.map(l=>l.id)}).catch(()=>{});me.mail=[];}change();}
  const sign=d=>{a={id:d.id,key:d.key,code:d.code};store.set('acct',a);gone=false;};
  // once for each start, and again after a time away
  function sync(){if(!API||gone)return Promise.resolve();return busy??=(async()=>{try{
      if(!a){const d=await call('hello',{...hello(),tz:tz()});sign(d);made();change();}else await call('me',{tz:tz()});last=Date.now();
      const s=await fetch(API+'/v1/status',{cache:'no-store'}).then(r=>r.json());test=!!s.shops.test;if(s.shops.play)await openShop();
      const owe=store.get('shotOwe',0);if(owe>0)await shot(0);change();
    }catch(e){change();}finally{busy=null;}})();}
  async function openShop(){if(goods||!window.getDigitalGoodsService)return;try{goods=await getDigitalGoodsService(STORES.play);const l=await goods.getDetails(api.skus);for(const i of l)prices[i.itemId]=new Intl.NumberFormat(document.documentElement.lang||'en',{style:'currency',currency:i.price.currency}).format(i.price.value);
      for(const p of await goods.listPurchases())await call('buy',{store:'play',sku:p.itemId,token:p.purchaseToken}).catch(()=>{}); // paid earlier, but the connection was lost before the diamonds came
    }catch(e){goods=null;}}
  // diamonds of Gravity Shot: kept until the server has heard of them
  async function shot(n){const owe=store.get('shotOwe',0)+n;store.set('shotOwe',owe);if(!owe)return 0;const d=await call('shot',{gems:owe});store.set('shotOwe',0);if(d.got)letters([{src:'Gravity Shot',g:{gems:d.got}}]);return d.got;}
  const api={skus:[],get has(){return !!API;},get on(){return !!(a&&me);},get up(){return up&&!!me;},get me(){return me;},get id(){return a?.id;},get code(){return a?.code;},get gone(){return gone;},get test(){return test;},get API(){return API;},
    auth:()=>({id:a.id,key:a.key}),ws:p=>API.replace(/^http/,'ws')+'/v1/'+p,call,sync,shot,now,why,tz:()=>me?me.tz:tz(),day:()=>dayOf(now(),api.tz()),left:()=>toMidnight(now(),api.tz()),
    // the game's own page tells the right time too, for whom the server does not
    async clock(){if(API||!location.protocol.startsWith('http'))return;try{const r=await fetch(location.pathname,{method:'HEAD',cache:'no-store'}),t=Date.parse(r.headers.get('date'));if(t>Date.UTC(2026,11,1))skew=Math.abs(t-Date.now())>9e4?t-Date.now():0;change();}catch(e){}},
    async spend(what){const nonce=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join('-');let e;for(let i=0;i<3;i++)try{return(await call('spend',{what,nonce})).got;}catch(x){e=x;if(x.message!=='net')break;await new Promise(r=>setTimeout(r,900));}throw e;}, // the same press, asked again, is paid once
    price:sku=>prices[sku]||(test?'Test':''),
    async buy(sku){if(test&&!goods){await call('buy',{store:'test',sku,token:'test-'+crypto.randomUUID()});return true;}
      const q=new PaymentRequest([{supportedMethods:STORES.play,data:{sku}}],{total:{label:'Total',amount:{currency:'USD',value:'0'}}});let r;try{r=await q.show();}catch(e){if(e.name==='AbortError')return false;throw new Error('store_down');}
      try{await call('buy',{store:'play',sku,token:r.details.purchaseToken});await r.complete('success');return true;}catch(e){await r.complete('fail');throw e;}},
    // a copy of the progress, at most every three minutes
    async save(force){if(!api.on||!force&&Date.now()-savedAt<180000)return;const d=Object.fromEntries(KEEP.map(k=>[k,store.get(k,null)]).filter(([,v])=>v!==null)),s=JSON.stringify(d);if(s===saved||s.length>29000)return;const was=savedAt;savedAt=Date.now();try{await call('save',{data:d});saved=s;}catch(e){savedAt=was;if(force===2)throw e;}},
    async restore(code){const d=await call('restore',{code});sign(d);if(d.save)for(const k of KEEP)if(d.save[k]!==undefined)store.set(k,d.save[k]);store.set('mailSeen',[]);take(d.me);},
    async newCode(){const d=await call('code');a.code=d.code;store.set('acct',a);change();return d.code;},
    async erase(){await call('erase');a=me=null;gone=true;for(const k of['acct','me','mailSeen','shotOwe'])store.set(k,null);},
    fresh(){gone=false;return sync();}};
  if(API){addEventListener('online',sync);document.addEventListener('visibilitychange',()=>{if(document.hidden)api.save(true);else if(Date.now()-last>60000)sync();});setInterval(()=>api.save(),60000);}
  return api;}
export const goodsCost=w=>GOODS[w].cost;
