const {open}=require('./shot.cjs');(async()=>{const p=await open({viewport:{width:640,height:360}});
// plant one pixel-sized source of NaN and one of Infinity in view
console.log(await p.evaluate(async()=>{const T=await import('three');const g=__sg;await g.setMap('frozen');g.start();for(let i=0;i<20;i++)g.step(.016);
 for(const [x,e] of[[-6,'sqrt(z-1.)'],[6,'1e30*(z+1.)']]){const m=new T.Mesh(new T.PlaneGeometry(.12,.12),new T.ShaderMaterial({uniforms:{z:{value:0}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`uniform float z;void main(){float v=${e};gl_FragColor=vec4(v,v,v,1.);}`}));m.position.set(x,3,0);g.scene.add(m);}
 g.composer.render();return g.state.mode;}));await p.screenshot({path:process.argv[2]});await p.done();})();
