// What was saved on the device is checked before the game reads it. A damaged or edited value goes back to its start, so the game always opens.
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{},int=(v,a,b,d)=>typeof v==='number'&&isFinite(v)?Math.max(a,Math.min(b,Math.floor(v))):d,str=(v,n)=>typeof v==='string'?v.slice(0,n):'';
const map=(v,key,val)=>Object.fromEntries(Object.entries(obj(v)).filter(([k])=>key(k)).map(([k,x])=>[k,val(x)]).filter(([,x])=>x!==undefined&&x!==null));
export const goodGift=g=>map(g,k=>['credits','gems','parts'].includes(k),v=>int(v,0,1e6,0)||undefined);
export function heal(store,{ships,paints,flames,parts}){
  const has=l=>k=>l.includes(k),name=k=>/^[\w-]{1,24}$/.test(k),R={
    ship:v=>ships.includes(v)?v:'scout',map:v=>name(v)?v:'abyss',loc:v=>name(v)?v:'dune',credits:v=>int(v,0,1e8,0),gems:v=>int(v,0,1e6,10),parts:v=>int(v,0,1e5,0),runs:v=>int(v,0,1e6,0),
    // before 2027 a paint was kept by its name alone
    owned:v=>[...new Set((Array.isArray(v)?v:[]).filter(k=>typeof k==='string').map(k=>k.includes(':')?k:'paint:'+k).filter(k=>paints.includes(k.slice(6))&&k.startsWith('paint:')||flames.includes(k.slice(6))&&k.startsWith('flame:')))],
    upg:v=>map(v,has(ships),x=>map(x,has(parts),L=>int(L,0,5,0))),paint:v=>map(v,has(ships),x=>paints.includes(x)?x:undefined),flame:v=>flames.includes(v)?v:'blue',
    missions:v=>map(v,name,x=>int(x,1,3,undefined)),race:v=>map(v,name,x=>int(x,1,6,undefined)),best:v=>map(v,k=>k.length<40,x=>int(x,0,1e9,undefined)),
    log:v=>map(v,has(ships),x=>({f:int(obj(x).f,0,1e6,0),km:Math.max(0,Math.min(1e7,+obj(x).km||0))})),
    cal:v=>({m:str(obj(v).m,7),d:(Array.isArray(obj(v).d)?v.d:[]).filter(x=>x>0&&x<32).slice(0,31),last:str(obj(v).last,10)}),
    shot:v=>({day:str(obj(v).day,10),left:int(obj(v).left,0,3,3)}),pilot:v=>str(v,12),room:v=>str(v,5),opt:obj,
    lay:v=>({name:['split','right','left'].includes(obj(v).name)?v.name:'split',size:Math.max(.7,Math.min(1.5,+obj(v).size||1)),...(v&&v.own?{own:map(v.own,name,x=>Array.isArray(x)&&x.length===5&&x.slice(2).every(n=>isFinite(n)&&n!==null)&&'lr'.includes(x[0])&&'tb'.includes(x[1])?x:undefined)}:{})}),
    inbox:v=>(Array.isArray(v)?v:[]).filter(r=>r&&typeof r==='object').map(r=>({src:str(r.src,80)||'Earlier rewards',g:goodGift(r.g),at:int(r.at,0,1e14,0)})).filter(r=>Object.keys(r.g).length).slice(0,80),
    acct:v=>/^[A-Z0-9]{10}$/.test(obj(v).id)&&/^[A-Z0-9]{32}$/.test(v.key)?v:null,owe:v=>/^[A-Z0-9]{10}$/.test(obj(v).who)&&isFinite(obj(v.r).id)?v:null,door:v=>/^[0-9a-f]{64}$/.test(v)?v:null,P:v=>obj(v),trial:v=>obj(v),tut:v=>v===true||v===false?v:null};
  for(const k in R){const v=store.get(k,undefined);if(v===undefined)continue;let w;try{w=R[k](v);}catch(e){w=undefined;}if(w===undefined)w=null;if(JSON.stringify(w)!==JSON.stringify(v))store.set(k,w);}}
