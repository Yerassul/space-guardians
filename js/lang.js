// Languages. The game is written in English; this file turns every text into the chosen language as it appears on the page.
// words.js holds the list. A text is looked up as it is, then with its numbers taken out (#), then by a pattern with names in it ({}), then piece by piece.
import words from './words.js';
export const ALL=['kk','ru'],NUM=/\d(?:[\d,.\u00a0\u202f]*\d)?/g,LATIN=/[A-Za-z]{2}|\d ?\/?s\b/,esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export const LANG={now:'en',missing:new Set()};
let exact=null,near=null,forms=null,memo=new Map();
function build(){const col=ALL.indexOf(LANG.now)+1;exact=new Map();near=new Map();forms=[];memo=new Map();if(!col)return;
  for(const line of words.split('\n')){const p=line.split('|');if(p.length!==3)continue;const k=p[0].trim(),v=p[col].trim();
    if(k.includes('{}')){const plain=k.replace(/\{\}|#|[^A-Za-z]/g,'').length;forms.push({plain,weak:plain<3||/^\{\}.*\{\}$/.test(k)&&plain<6,v,re:new RegExp('^'+k.split(/(\{\}|#)/).map(x=>x==='{}'?'(.+?)':x==='#'?'(\\d(?:[\\d,.\\u00a0\\u202f]*\\d)?)':esc(x)).join('')+'$'),kind:k.match(/\{\}|#/g)});}
    else{exact.set(k,v);const n=k.replace(NUM,'#');if(n!==k||k.includes('#'))near.set(n,v);}}
  forms.sort((a,b)=>b.plain-a.plain);}
function fill(v,nums){let i=0;return v.replace(/#|\d(?:[\d,.\u00a0\u202f]*\d)?/g,m=>m==='#'?nums[i++]??'':(i++,m));}
function look(s){ // null: not in the list
  let v=exact.get(s);if(v!==undefined)return v;
  if(!LATIN.test(s))return s;
  const nums=s.match(NUM);if(nums&&(v=near.get(s.replace(NUM,'#')))!==undefined)return fill(v,nums);
  for(const f of forms){const m=f.re.exec(s);if(!m)continue;const names=[],n=[];let ok=true;f.kind.forEach((k,i)=>{if(k==='#')n.push(m[i+1]);else{const x=look(m[i+1]);if(x===null)ok=false;names.push(x??m[i+1]);}});if(!ok&&f.weak)continue;let a=0,b=0;return f.v.replace(/\{\}|#/g,k=>k==='#'?n[a++]:names[b++]);}
  for(const [cut,join] of[[' · ',' · '],[' + ',' + '],[' and ',', '],[', ',', ']]){if(!s.includes(cut))continue;const l=s.split(cut).map(look);if(l.every(x=>x!==null))return l.join(join);}
  if(s.endsWith('.')){v=look(s.slice(0,-1));if(v!==null)return v+'.';}
  return null;}
export function tr(s){if(LANG.now==='en'||typeof s!=='string'||!LATIN.test(s))return s;let r=memo.get(s);if(r!==undefined)return r;
  const [,a,m,b]=/^(\s*)([\s\S]*?)(\s*)$/.exec(s),v=look(m);if(v===null&&/[a-z]{3}/.test(m))LANG.missing.add(m);r=v===null?s:a+v+b;if(memo.size>4000)memo.clear();memo.set(s,r);return r;}
// ---- the page ----
const ATTR=['aria-label','placeholder'],SKIP='script,style,#meter,kbd,[data-raw]',done=new WeakMap(); // node -> [English, what we wrote]
const text=n=>{const was=done.get(n);if(was&&was[1]===n.data)return;if(!LATIN.test(n.data)){done.delete(n);return;}const p=n.parentElement;if(!p||p.closest(SKIP))return;const v=tr(n.data);done.set(n,[n.data,v]);if(v!==n.data)n.data=v;};
const attr=(e,k)=>{const v=e.getAttribute(k);if(!v)return;const o=e._en||(e._en={}),was=o[k];if(was&&was[1]===v)return;const w=tr(v);o[k]=[v,w];if(w!==v)e.setAttribute(k,w);};
const walk=(n,back)=>{if(n.nodeType===3){if(back){const w=done.get(n);if(w){done.delete(n);if(n.data===w[1])n.data=w[0];}}text(n);return;}if(n.nodeType!==1)return;
  for(const k of ATTR)if(n.hasAttribute(k)){if(back&&n._en&&n._en[k]){const w=n._en[k];delete n._en[k];if(n.getAttribute(k)===w[1])n.setAttribute(k,w[0]);}attr(n,k);}
  for(let c=n.firstChild;c;c=c.nextSibling)walk(c,back);};
let eye=null;
export const prepare=l=>{LANG.now=ALL.includes(l)?l:'en';build();};
export function setLang(l){prepare(l);document.documentElement.lang=LANG.now;
  if(eye)eye.takeRecords();walk(document.body,true);if(eye)eye.takeRecords();
  if(LANG.now==='en'){if(eye)eye.disconnect();eye=null;return;}
  if(!eye){eye=new MutationObserver(l=>{for(const r of l)if(r.type==='characterData')text(r.target);else if(r.type==='attributes')attr(r.target,r.attributeName);else for(const n of r.addedNodes)walk(n);});
    eye.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:ATTR});}}
export const guess=()=>{for(const l of navigator.languages||[navigator.language||'']){const c=l.slice(0,2).toLowerCase();if(c==='en'||ALL.includes(c))return c;}return'en';};
