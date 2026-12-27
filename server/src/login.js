// Signing in: with Google, or with a code sent by e-mail. Both lead to the same account when the address is the same.
// Kept afterwards: a hash of the address and a masked form of it (a•••@gmail.com), so that the player sees which one it was.
import {Oops,hash,word,within,make} from './data.js';
const GOOGLE='https://accounts.google.com';
export const mailOn=env=>!!(env.MAIL_KEY&&env.MAIL_FROM)||env.TEST_STORE==='1';
export const googleOn=env=>env.GOOGLE_CLIENT_ID||'';
export function clean(mail){const s=String(mail??'').normalize('NFKC').trim().toLowerCase();return s.length<=120&&/^[^\s@<>"',;:\\()[\]]+@[a-z0-9.-]+\.[a-z]{2,24}$/.test(s)&&!s.includes('..')?s:'';}
// a.b+games@gmail.com and ab@gmail.com are one mailbox, so they are one player
export function box(mail){let [a,b]=mail.split('@');a=a.replace(/\+.*$/,'')||a;if(b==='googlemail.com')b='gmail.com';if(b==='gmail.com')a=a.replaceAll('.','');return a+'@'+b;}
const mask=mail=>{const [a,b]=mail.split('@');return a[0]+'•••'+(a.length>3?a.at(-1):'')+'@'+b;};
const keyOf=mail=>hash('space-guardians|'+box(mail));
const same=(a,b)=>{if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return !d;};
const door=(env,k,v,m,min)=>env.DB.prepare('INSERT INTO doors(k,v,mask,tries,until) VALUES(?1,?2,?3,0,?4) ON CONFLICT(k) DO UPDATE SET v=?2,mask=?3,tries=0,until=?4').bind(k,v,m,Date.now()+min*6e4).run();

// ---- by e-mail ----
const TEXT={en:c=>[`${c} is your code for Space Guardians`,'Your code to sign in to Space Guardians:','It works for 10 minutes. If you did not ask for it, do nothing.'],
  kk:c=>[`${c}: Space Guardians ойынына кіру коды`,'Space Guardians ойынына кіру кодыңыз:','Код 10 минут жарамды. Сіз сұрамаған болсаңыз, ештеңе істемеңіз.'],
  ru:c=>[`${c}: код для входа в Space Guardians`,'Ваш код для входа в Space Guardians:','Он действует 10 минут. Если вы его не запрашивали, ничего не делайте.']};
// the accounts of the people who check the game for the shops: "address=code address=code". They need no mailbox
const tester=(env,mail)=>String(env.REVIEW_LOGIN||'').split(/\s+/).map(q=>q.split('=')).find(([m,c])=>m&&/^\d{6}$/.test(c||'')&&clean(m)===mail)?.[1];
export async function sendCode(env,b,ip){const mail=clean(b.email);if(!mail)throw new Oops('email');const test=tester(env,mail);if(!test&&!mailOn(env))throw new Oops('mail_off',503);
  const k=await keyOf(mail),many=env.TEST_STORE==='1'?1e6:1;if(!await within(env,'mail:'+ip,20*many,3600)||!await within(env,'mail:'+k,5*many,3600))throw new Oops('slow',429);
  const code=test||String(crypto.getRandomValues(new Uint32Array(1))[0]%1e6).padStart(6,'0');await door(env,'m:'+k,await hash(k+code),mask(mail),10);
  if(test)return{ok:1};if(env.TEST_STORE==='1')return{ok:1,test:code};
  const [subject,a,z]=(TEXT[b.lang]||TEXT.en)(code),r=await fetch('https://api.brevo.com/v3/smtp/email',{method:'POST',headers:{'api-key':env.MAIL_KEY,'content-type':'application/json'},body:JSON.stringify({sender:{name:'Space Guardians',email:env.MAIL_FROM},to:[{email:mail}],subject,
    textContent:`${a}\n\n${code}\n\n${z}`,htmlContent:`<div style="font:16px/1.5 sans-serif;color:#10203c"><p>${a}</p><p style="font-size:34px;font-weight:700;letter-spacing:8px;margin:18px 0">${code}</p><p>${z}</p></div>`})});
  if(!r.ok){console.error('mail',r.status,(await r.text()).slice(0,200));throw new Oops('mail_down',503);}return{ok:1};}
export async function byCode(env,b,ip){const mail=clean(b.email),code=String(b.code??'').replace(/\D/g,'');if(!mail)throw new Oops('email');if(!await within(env,'try:'+ip,env.TEST_STORE==='1'?1e6:60,3600))throw new Oops('slow',429);const k=await keyOf(mail);
  const d=await env.DB.prepare('UPDATE doors SET tries=tries+1 WHERE k=? AND until>? RETURNING v,mask,tries').bind('m:'+k,Date.now()).first();if(!d||d.tries>5||!same(d.v,await hash(k+code)))throw new Oops('code',403);
  if(!(await env.DB.prepare('DELETE FROM doors WHERE k=? AND v=?').bind('m:'+k,d.v).run()).meta.changes)throw new Oops('code',403);return{k,mask:d.mask};}

// ---- by Google: the page goes to Google and comes back here with a signed answer. nonce ties the answer to the device that asked ----
let certs=null;
const bytes=s=>Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0)),part=s=>JSON.parse(new TextDecoder().decode(bytes(s)));
export async function google(env,token){const [h,b,s]=String(token||'').split('.');let head,d;try{head=part(h);d=part(b);}catch{throw new Oops('google',403);}
  if(!certs||certs.until<Date.now()||!certs.keys.some(k=>k.kid===head.kid)){const url=env.TEST_STORE==='1'&&env.TEST_CERTS||'https://www.googleapis.com/oauth2/v3/certs';certs={keys:(await(await fetch(url)).json()).keys,until:Date.now()+36e5};}
  const j=certs.keys.find(k=>k.kid===head.kid),now=Date.now()/1000;if(!j||head.alg!=='RS256')throw new Oops('google',403);
  const k=await crypto.subtle.importKey('jwk',{kty:j.kty,n:j.n,e:j.e,alg:'RS256',ext:true},{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['verify']);
  if(!await crypto.subtle.verify('RSASSA-PKCS1-v1_5',k,bytes(s),new TextEncoder().encode(h+'.'+b))||d.aud!==googleOn(env)||![GOOGLE,GOOGLE.slice(8)].includes(d.iss)||!(d.exp>now-60)||d.email_verified!==true||!clean(d.email)||!d.nonce)throw new Oops('google',403);return d;}
export async function googleBack(q,env,homes){const f=await q.formData(),i=Math.floor(Number(f.get('state')))||0,home=homes[i]||homes[0];let how='google';
  try{if(f.get('id_token')){const d=await google(env,f.get('id_token')),mail=clean(d.email);await door(env,'g:'+String(d.nonce).slice(0,80),await keyOf(mail),mask(mail),5);}else how='back';}catch(e){if(!(e instanceof Oops))console.error(e.stack);how='no';}
  return new Response(null,{status:303,headers:{location:`${home}?in=${how}`,'cache-control':'no-store','referrer-policy':'no-referrer'}});}
export async function byGoogle(env,b){const n=String(b.google||'');if(n.length<20||n.length>100)throw new Oops('google',403);const d=await env.DB.prepare('DELETE FROM doors WHERE k=? AND until>? RETURNING v,mask').bind('g:'+await hash(n),Date.now()).first();if(!d)throw new Oops('google',403);return{k:d.v,mask:d.mask};}

// the account of this address, or a new one. One device at a time: the key of the last sign-in is the one that works
export async function enter(env,{k,mask},{name,tz},ip){let l=await env.DB.prepare('SELECT player FROM logins WHERE k=?').bind(k).first(),fresh=false;
  if(l?.player==='closed')throw new Oops('banned',403);
  if(!l){if(!await within(env,'new:'+ip,env.TEST_STORE==='1'?1e6:15,86400))throw new Oops('slow',429);const id=await make(env,{name,tz});await env.DB.prepare('INSERT OR IGNORE INTO logins(k,player,at) VALUES(?,?,?)').bind(k,id,Date.now()).run();l=await env.DB.prepare('SELECT player FROM logins WHERE k=?').bind(k).first();fresh=l.player===id;}
  const p=await env.DB.prepare('SELECT banned FROM players WHERE id=?').bind(l.player).first();if(!p||p.banned)throw new Oops('banned',403);
  const key=word(32);await env.DB.prepare('UPDATE players SET key=?,mask=? WHERE id=?').bind(await hash(key),mask,l.player).run();return{id:l.player,key,fresh};}
// Everything about a player goes. Orders stay without a name: they are needed for refunds and for the tax office. A closed account keeps only its door shut.
export async function wipe(env,id){const p=await env.DB.prepare('SELECT banned,cheats FROM players WHERE id=?').bind(id).first(),q=s=>env.DB.prepare(s).bind(id);await env.DB.batch([...['ledger','mail','saves'].map(t=>q(`DELETE FROM ${t} WHERE player=?`)),q("UPDATE orders SET player='gone' WHERE player=?"),q('DELETE FROM reports WHERE about=?1 OR by=?1'),q('DELETE FROM pairs WHERE a=?1 OR b=?1'),q(p?.banned||p?.cheats>=5?"UPDATE logins SET player='closed' WHERE player=?":'DELETE FROM logins WHERE player=?'),q('DELETE FROM players WHERE id=?')]);}
