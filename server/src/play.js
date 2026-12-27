// Checks a purchase with Google Play. Needs the secret GOOGLE_SA: the JSON key of a service account that may see orders in Play Console.
import {Oops} from './data.js';
const b64=b=>btoa(typeof b==='string'?b:String.fromCharCode(...new Uint8Array(b))).replace(/=+$/,'').replaceAll('+','-').replaceAll('/','_');
let pass=null;
async function token(env){if(pass&&pass.until>Date.now())return pass.t;const a=JSON.parse(env.GOOGLE_SA),now=Date.now()/1000|0,
    der=Uint8Array.from(atob(a.private_key.replace(/-----[^-]+-----|\s/g,'')),c=>c.charCodeAt(0)),k=await crypto.subtle.importKey('pkcs8',der,{name:'RSASSA-PKCS1-v1_5',hash:'SHA-256'},false,['sign']),
    head=b64(JSON.stringify({alg:'RS256',typ:'JWT'}))+'.'+b64(JSON.stringify({iss:a.client_email,scope:'https://www.googleapis.com/auth/androidpublisher',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600})),
    sig=b64(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',k,new TextEncoder().encode(head)));
  const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',headers:{'content-type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:`${head}.${sig}`})});
  if(!r.ok)throw new Oops('store_down',503);const d=await r.json();pass={t:d.access_token,until:Date.now()+(d.expires_in-120)*1000};return pass.t;}
const api=async(env,path,o={})=>fetch(`https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(env.PLAY_PACKAGE)}/purchases/${path}`,{...o,headers:{authorization:'Bearer '+await token(env)}});
export const playOn=env=>!!(env.GOOGLE_SA&&env.PLAY_PACKAGE);
const at=(sku,t)=>`products/${encodeURIComponent(sku)}/tokens/${encodeURIComponent(t)}`;
export async function check(env,sku,t){const r=await api(env,at(sku,t));if(r.status===404||r.status===400||r.status===410)throw new Oops('bad_purchase',402);if(!r.ok)throw new Oops('store_down',503);const d=await r.json();
  if(d.purchaseState===2)throw new Oops('pending',409);if(d.purchaseState!==0)throw new Oops('bad_purchase',402);return{order:d.orderId||''};}
// consuming also tells Google that the player got what was paid for, and lets the same pack be bought again
export async function consume(env,sku,t){const r=await api(env,at(sku,t)+':consume',{method:'POST'});return r.ok;}
export async function refunds(env,since){const out=[];let page='';do{const r=await api(env,`voidedpurchases?startTime=${since}&maxResults=1000${page?'&token='+encodeURIComponent(page):''}`);if(!r.ok)break;const d=await r.json();for(const v of d.voidedPurchases||[])out.push(v.purchaseToken);page=d.tokenPagination?.nextPageToken||'';}while(page);return out;}
