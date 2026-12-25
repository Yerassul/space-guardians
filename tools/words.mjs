// Lists the texts of the game that have no translation in js/words.js. It reads the source, so a few results may be no texts at all.
import fs from 'node:fs';import path from 'node:path';import {prepare,tr,LANG} from '../js/lang.js';
const root=path.resolve(import.meta.dirname,'..'),found=new Set(),add=s=>{s=s.trim();if(/^[A-Z][a-z]|[a-z] [a-z]/.test(s)&&!/[<>{}=;]|^[a-z-]+$|\.(js|jpg)|rgba?\(|px|gl_|vec\d/.test(s))found.add(s);};
const html=fs.readFileSync(path.join(root,'index.html'),'utf8').split('<body')[1].replace(/<script[\s\S]*?<\/script>/g,'');for(const m of html.matchAll(/>([^<>]+)</g))add(m[1]);for(const m of html.matchAll(/(?:aria-label|placeholder)="([^"]+)"/g))add(m[1]);
for(const f of fs.readdirSync(path.join(root,'js')).filter(f=>/^(?!words|sfx|lang|models|fx|surface|sites|ships|sky|decor|render|landing|planet)[a-z_]+\.js$/.test(f)))for(const l of fs.readFileSync(path.join(root,'js',f),'utf8').split('\n')){const s=l.replace(/\/\/ .*$/,'').replace(/\\'/g,'’');
  for(const m of s.matchAll(/'([^'\n]{3,})'/g))add(m[1]);for(const m of s.matchAll(/`([^`]{3,})`/g))for(const q of m[1].replace(/\$\{[^{}]*\}/g,'7').split(/<[^>]*>/))add(q);}
for(const f of fs.readdirSync(path.join(root,'maps'))){const m=JSON.parse(fs.readFileSync(path.join(root,'maps',f)));add(m.name||'');add(m.desc||'');}
for(const l of['kk','ru']){prepare(l);LANG.missing.clear();for(const s of found)tr(s);console.log(l,found.size,'texts, without translation:',[...LANG.missing].join(' | ')||'none');}
