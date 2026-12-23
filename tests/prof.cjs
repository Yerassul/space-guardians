const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:844,height:390},deviceScaleFactor:3,hasTouch:true,isMobile:true});
const r=await p.evaluate(async()=>{const g=__sg,R=g.renderer,gl=R.getContext();const med=document.querySelector('[data-q=medium]');med&&med.click();await g.setMap('frozen');g.setShip('interceptor');g.start();g.state.invuln=999;for(let i=0;i<600;i++)g.step(1/60);
R.info.autoReset=false;const px=new Uint8Array(4);const T=(n=6)=>{const a=[];for(let i=0;i<n;i++){const t=performance.now();g.composer.render(1/60);gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px);a.push(performance.now()-t);}a.sort((x,y)=>x-y);return a[n>>1].toFixed(0);};
R.info.reset();g.composer.render();const o={calls:R.info.render.calls,tris:R.info.render.triangles,pr:R.getPixelRatio(),frame:T()};
let t=performance.now();for(let i=0;i<300;i++)g.step(1/60);o.stepMs=((performance.now()-t)/300).toFixed(2);
const hide=(n,f)=>{const l=[];g.scene.traverse(m=>{if(m.visible&&f(m)){l.push(m);m.visible=false;}});o['no_'+n]=T();l.forEach(m=>m.visible=true);};
hide('sky',m=>m.material&&m.material.uniforms&&m.material.uniforms.kind);hide('ship',m=>m===g.shipRoot);const rk=new Set(g.rocks.map(k=>k.m));hide('rocks',m=>rk.has(m));
if(g.composer.passes){const b=g.composer.passes[1];b.enabled=false;o.no_bloom=T();b.enabled=true;const s=g.composer.renderTarget1.samples;for(const t of[g.composer.renderTarget1,g.composer.renderTarget2]){t.samples=0;t.dispose();}o.no_msaa=T();}
return o;});console.log(JSON.stringify(r));await p.done();})();
