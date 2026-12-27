// Makes the two versions that need nothing from the internet:
//   offline/Space Guardians.html   one file for a computer: open it with a double click
//   docs/                          a web app for phones: once opened, it installs on the home screen and plays offline
// Run: npm install && npm run build
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const root=path.resolve(import.meta.dirname,'..'),at=(...p)=>path.join(root,...p),read=p=>fs.readFileSync(at(p),'utf8');
const MIME={jpg:'image/jpeg',png:'image/png',woff2:'font/woff2'},data=f=>`data:${MIME[f.split('.').pop()]};base64,${fs.readFileSync(f).toString('base64')}`;
const walk=(d,b='')=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name),b+e.name+'/'):[b+e.name]);
const must=(s,a,b)=>{if(!s.includes(a))throw new Error('build: not found: '+a);return s.replaceAll(a,b);};

const FONTS=[['Chakra Petch','chakra-petch',[500,600,700]],['Space Grotesk','space-grotesk',[400,500,700]],['Exo 2','exo-2',[400,600,700],{cyrillic:'U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116','cyrillic-ext':'U+0460-052F,U+20B4,U+2DE0-2DFF,U+A640-A69F'}]]; // Exo 2 writes Russian and Kazakh, which the other two cannot
const FILES=FONTS.flatMap(([n,id,ws,sub={latin:''}])=>Object.entries(sub).flatMap(([s,range])=>ws.map(w=>({n,id,w,range,name:`${id}-${s}-${w}`}))));
const fontFile=f=>at('node_modules/@fontsource',f.id,'files',`${f.name}-normal.woff2`);
const fontCss=url=>FILES.map(f=>`@font-face{font-family:"${f.n}";font-weight:${f.w};font-display:swap;src:url(${url(f)}) format("woff2")${f.range?`;unicode-range:${f.range}`:''}}`).join('\n');
const page=(head,body)=>{let h=read('index.html');
  h=h.replace(/<link rel="preconnect"[^>]*>\n?/,'').replace(/<link href="https:\/\/fonts[^>]*>\n?/,'').replace(/<meta name="claude:[^>]*>\n?/,'');
  h=h.replace(/<link rel="stylesheet" href="css\/style\.css">/,()=>head);h=h.replace(/<script type="importmap">[\s\S]*<\/script>/,()=>body);if(/https?:\/\/(?!www\.w3)/.test(h.slice(0,3000)))throw new Error('build: a link to the internet is left in the page');return h;};
const base={bundle:true,format:'esm',minify:true,target:['es2020','safari15'],legalComments:'none',nodePaths:[at('node_modules')],entryPoints:[at('js/main.js')],logLevel:'warning'};

// ---- one file ----
{const pics={};for(const f of walk(at('assets')))if(/\.(jpg|png)$/.test(f))pics['assets/'+f]=data(at('assets',f));
  const maps={};for(const id of JSON.parse(read('maps/index.json')).maps){const m=JSON.parse(read(`maps/${id}.json`));m.sky=pics[m.sky];maps[id]=m;}
  const inline={name:'inline',setup(b){b.onLoad({filter:/[\\/]js[\\/][a-z]+\.js$/},a=>{if(a.path.includes('node_modules'))return;let s=fs.readFileSync(a.path,'utf8');
    if(a.path.endsWith('main.js')){
      s=s.replace(/^async function loadMaps\(\).*$/m,()=>`async function loadMaps(){Object.assign(MAPS,window.SG_FILES.maps);}`);
      s=s.replace(/\$\{new URL\((`assets[^`]*`),document\.baseURI\)\.href\}/g,(_,p)=>`\${window.SG_FILES.pics[${p}]}`);
      s=s.replace(/url\((assets\/[^)]*?)\)/g,(_,p)=>`url(\${window.SG_FILES.pics[\`${p}\`]})`);}
    s=s.replace(/'(assets\/[\w/]+\.jpg)'/g,(_,p)=>`window.SG_FILES.pics['${p}']`);return{contents:s,loader:'js'};});}};
  const r=await esbuild.build({...base,write:false,plugins:[inline]}),js=r.outputFiles[0].text;
  if(/["'`(]assets\//.test(js.replace(/pics\[[^\]]*\]/g,'')))throw new Error('build: a picture is not packed');
  const css=read('css/style.css').replace(/url\(\.\.\/(assets\/[^)]+)\)/g,(_,p)=>`url(${pics[p]})`);
  const safe=s=>s.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
  const html=page(`<style>${fontCss(f=>data(fontFile(f)))}\n${css}</style>`,`<script>window.SG_FILES=${safe(JSON.stringify({pics,maps}))}</script>\n<script type="module">${safe(js)}</script>`);
  fs.mkdirSync(at('offline'),{recursive:true});fs.writeFileSync(at('offline/Space Guardians.html'),html);console.log('offline/Space Guardians.html',(html.length/1048576).toFixed(1),'MB');}

// ---- web app ----
{const out=at('docs');fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(path.join(out,'fonts'),{recursive:true});
  await esbuild.build({...base,splitting:true,outdir:path.join(out,'js'),chunkNames:'[name]-[hash]'});
  for(const d of['assets','maps','css'])fs.cpSync(at(d),path.join(out,d),{recursive:true});fs.rmSync(path.join(out,'assets/sfx'),{recursive:true,force:true});fs.cpSync(at('tools/icons'),path.join(out,'icons'),{recursive:true});
  for(const f of FILES)fs.copyFileSync(fontFile(f),path.join(out,'fonts',f.name+'.woff2'));
  fs.writeFileSync(path.join(out,'css/fonts.css'),fontCss(f=>`../fonts/${f.name}.woff2`));fs.writeFileSync(path.join(out,'.nojekyll'),'');
  {const f=at('tools/web/privacy.html');if(fs.existsSync(f)&&!read('tools/web/privacy.html').includes('{{'))fs.copyFileSync(f,path.join(out,'privacy.html'));else console.log('no privacy page yet: its empty places must be filled first');}
  fs.writeFileSync(path.join(out,'manifest.webmanifest'),JSON.stringify({id:'./',name:'Space Guardians',short_name:'Guardians',description:'3D space flight: missions, races, deliveries and landings.',start_url:'./',scope:'./',display:'fullscreen',display_override:['fullscreen','standalone'],orientation:'landscape',background_color:'#040a18',theme_color:'#040a18',categories:['games'],
    icons:[192,512].flatMap(s=>[{src:`icons/icon-${s}.png`,sizes:`${s}x${s}`,type:'image/png',purpose:'any'},{src:`icons/mask-${s}.png`,sizes:`${s}x${s}`,type:'image/png',purpose:'maskable'}])},null,1));
  fs.writeFileSync(path.join(out,'index.html'),page(`<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#040a18"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Guardians"><meta name="apple-mobile-web-app-status-bar-style" content="black"><link rel="apple-touch-icon" href="icons/icon-180.png"><link rel="icon" href="icons/icon-192.png">\n<link rel="stylesheet" href="css/fonts.css"><link rel="stylesheet" href="css/style.css">`,
    `<script type="module" src="js/main.js"></script>\n<script>if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});</script>`));
  const files=walk(out).filter(f=>f!=='.nojekyll'),h=crypto.createHash('sha256');for(const f of files.sort())h.update(f).update(fs.readFileSync(path.join(out,f)));const v=h.digest('hex').slice(0,10);
  fs.writeFileSync(path.join(out,'sw.js'),`// Keeps the whole game on the device. A new version gets a new name, is loaded in the background and is used from the next start.
const V='guardians-${v}',FILES=${JSON.stringify(['./',...files.filter(f=>f!=='index.html')])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('guardians-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin)return;
  const p=u.pathname.slice(new URL('./',location).pathname.length);if(r.mode==='navigate'?p&&p!=='index.html':/^v1\\//.test(p))return; // only the game itself comes from here, not the server's answers and pages
  e.respondWith(caches.open(V).then(async c=>await c.match(r.mode==='navigate'?'./':r,{ignoreSearch:true})||fetch(r)));});
`);
  console.log('docs/',files.length,'files',(files.reduce((a,f)=>a+fs.statSync(path.join(out,f)).size,0)/1048576).toFixed(1),'MB, version',v);}
