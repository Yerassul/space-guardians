// Voyager, Sentinel, Helios, Crab and Xeno, built after the person's concept sheets. ships.js passes in its tools.
export function fleet({THREE,RoundedBoxGeometry,kit,hull,wing,lathe,liv,lit,M,raw,metal,glassMat,hot,hazard,once,tn}){
const glow=(r,g,b)=>new THREE.MeshBasicMaterial({color:new THREE.Color(r,g,b)}),RB=(x,y,z,r=.05,n=3)=>new RoundedBoxGeometry(x,y,z,n,r);
return{
voyager(){const k=kit(),{add,engine}=k,wh='#eef1f6',bl='#3f72b8',gr='#8d97a8',dark=metal(0x3b4352),grey=metal(0x8791a3,{metalness:.4});
  // rows of lit windows, drawn once in the paint and once in the light
  const rows=(P,col,list)=>P.both(m=>{for(const [u,h,v0,v1,n]of list)for(let i=0;i<n;i++){const v=v0+(v1-v0)*i/n;if(i%7===6)continue;P.box(col,m(u),v,m(u+h),v+(v1-v0)/n*.6);}});
  const W=[[.285,.014,.16,.86,38],[.318,.014,.2,.84,34]];
  add(hull([{z:-3.3,w:.04,t:.05,b:.06,y:.02},{z:-3.0,w:.22,t:.14,b:.2,y:0},{z:-2.4,w:.47,t:.25,b:.36,y:-.03},{z:-1.4,w:.68,t:.32,b:.5,y:-.05},{z:0,w:.78,t:.34,b:.56,y:-.05},{z:1.2,w:.78,t:.34,b:.54,y:-.05},{z:1.9,w:.66,t:.3,b:.42,y:-.03}].map(s=>({e:2.8,...s}))),
    lit(wh,P=>{P.both(m=>{P.box(bl,m(.235),0,m(.268),1);P.box('#cfd6e1',m(0),0,m(.14),1);P.line([[m(.14),0],[m(.14),1]]);P.box('#26324a',m(.279),.13,m(.338),.88);P.panel(m(.16),.2,m(.22),.4);P.panel(m(.16),.5,m(.22),.75);});rows(P,'#ffe3a0',W);},P=>rows(P,'#ffb14a',W)));
  // decks, one on another
  const D=(y,z0,z1,w,h,win)=>add(hull([{z:z0,w:w*.55,t:h*.7,b:.12,y},{z:z0+.35,w:w*.9,t:h,b:.12,y},{z:(z0+z1)/2,w,t:h,b:.12,y},{z:z1-.2,w:w*.95,t:h,b:.12,y},{z:z1,w:w*.8,t:h*.8,b:.12,y}].map(s=>({e:4.2,...s}))),win?
    lit(wh,P=>{P.both(m=>P.box('#22304a',m(.29),.05,m(.35),.95));P.box('#22304a',.27,.0,.73,.07);rows(P,'#ffe3a0',[[.3,.04,.08,.93,26]]);},P=>rows(P,'#ffb14a',[[.3,.04,.08,.93,26]])):liv(wh,P=>P.box(gr,.42,.2,.58,.8)));
  D(.3,-2.05,1.7,.62,.27,1);D(.55,-1.75,1.4,.52,.22,1);D(.76,-1.45,-.25,.4,.2,1);D(.76,.35,1.25,.36,.17);
  // bridge with its long window
  add(RB(1.72,.13,.42,.06),M(wh),0,.86,-1.2);add(RB(1.6,.075,.44,.03),glassMat(0x1a3658),0,.875,-1.215,{line:false});add(RB(.5,.14,.4,.06),M(wh),0,1.05,-1.0);
  for(let i=0;i<4;i++)for(const s of[1,-1])add(RB(.15,.03,.12,.012,2),hot(.32),s*.13,.785,-.1+i*.17,{line:false}); // roof pools
  const wl=liv(wh,P=>{P.both(m=>{P.box(bl,m(.5),0,m(.64),1);P.line([[m(.64),0],[m(.64),1]]);P.panel(m(.72),.15,m(.88),.5);});});
  for(const s of[1,-1]){engine(s*.48,.12,2.05,.5,1.25,M(0xe9ecf2),.95);
    add(hull([{z:-1.35,w:.05,t:.06,b:.06},{z:-1.0,w:.2,t:.2,b:.2},{z:.9,w:.22,t:.22,b:.22},{z:1.35,w:.13,t:.13,b:.13}]),liv('#dfe4ec',P=>{P.line([[0,.3],[1,.3]]);P.line([[0,.7],[1,.7]]);P.both(m=>P.panel(m(.3),.4,m(.42),.6));}),s*.8,-.36,.15);
    add(wing([{x:.7,y:0,le:.1,te:1.75,th:.26},{x:1.5,y:-.08,le:.85,te:1.75,th:.15},{x:2.25,y:-.16,le:1.35,te:1.8,th:.06}],s),wl);
    add(RB(.34,.26,.8,.08),grey,s*.95,.08,.75);for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.3,.02,.04),dark,s*.95,.02+i*.07,.34,{line:false});
    add(new THREE.SphereGeometry(.06,10,8),s>0?glow(.6,3,1):glow(3.4,.6,.5),s*2.27,-.15,1.55,{line:false});}
  k.spikeZ=-4.3;return k;},

sentinel(){const k=kit(),{add,engine,rib}=k,nv='#38507f',wh='#e9ecf2',rd='#cf3b3b',dark=metal(0x3f4657);
  add(hull([{z:-3.3,w:.02,t:.02,b:.02,y:-.1},{z:-2.7,w:.2,t:.13,b:.12,y:-.08},{z:-1.8,w:.46,t:.3,b:.24,y:-.04},{z:-.8,w:.66,t:.5,b:.32},{z:.3,w:.72,t:.54,b:.36},{z:1.3,w:.62,t:.46,b:.34},{z:1.75,w:.46,t:.34,b:.28}].map(s=>({e:2.3,...s}))),
    liv(nv,P=>{P.both(m=>{P.poly(wh,[m(.2),.3],[m(.3),.24],[m(.31),.66],[m(.24),.62]);P.poly(rd,[m(.2),.5],[m(.31),.6],[m(.31),.68],[m(.2),.58]);P.panel(m(.34),.7,m(.45),.92);P.panel(m(.1),.4,m(.18),.7);P.line([[m(.25),.05],[m(.25),1]]);});P.line([[0,.7],[1,.7]]);P.line([[0,.2],[1,.2]]);}));
  add(hull([{z:-2.05,w:.05,t:.03,b:.03,y:.14},{z:-1.7,w:.24,t:.2,b:.05,y:.17},{z:-1.0,w:.38,t:.4,b:.08,y:.24},{z:-.35,w:.34,t:.36,b:.08,y:.32},{z:.1,w:.14,t:.18,b:.05,y:.4}].map(s=>({e:1.9,...s}))),glassMat(0x1c5a78));
  const fr=M(nv);rib(-1.45,.32,.31,.2,fr);rib(-.75,.37,.4,.27,fr);
  // light bar
  add(RB(.2,.14,.24,.04),M(0xcfd6e1),0,.72,.42);
  const wl=liv(nv,P=>{P.both(m=>{P.box(wh,m(.5),0,m(.62),1);P.box(rd,m(.5),.86,m(.68),1);P.line([[m(.62),0],[m(.62),1]]);P.panel(m(.7),.12,m(.9),.5);P.panel(m(.7),.56,m(.9),.84);});});
  for(const s of[1,-1]){const c=s>0?glow(4,.35,.3):glow(.4,1.3,5);
    add(RB(.34,.12,.2,.04),c,s*.28,.72,.42,{line:false});add(RB(.38,.03,.24,.01,2),M(0xcfd6e1),s*.28,.65,.42);
    add(wing([{x:.5,y:0,le:-.75,te:1.5,th:.3},{x:1.45,y:-.12,le:.1,te:1.5,th:.17},{x:2.3,y:-.24,le:.62,te:1.45,th:.08}],s),wl);
    add(RB(.13,.12,1.25,.04),M(nv),s*2.34,-.25,.95);add(new THREE.SphereGeometry(.075,10,8),c,s*2.34,-.24,.3,{line:false});
    // cannons under the wings
    add(RB(.26,.24,.8,.06),dark,s*1.35,-.4,.45);add(lathe([[0,-1.2],[.085,-1.2],[.095,-.9],[.06,-.88],[.06,-.1],[.11,-.08],[.11,.3]],18),dark,s*1.35,-.42,-.1);
    // intakes, engines, fins
    add(hull([{z:-.35,w:.25,t:.24,b:.22},{z:.2,w:.34,t:.34,b:.28},{z:1.3,w:.36,t:.36,b:.32}].map(o=>({e:2.8,...o}))),liv(nv,P=>{P.box(wh,0,0,1,.12);P.line([[0,.12],[1,.12]]);P.panel(.36,.35,.64,.7);}),s*.7,.18,0);
    add(RB(.38,.3,.05,.03,2),raw(0x10151f,{roughness:1}),s*.7,.19,-.36,{line:false});
    engine(s*.62,.14,1.75,.38,1.05,dark,.85);
    add(wing([{x:0,y:0,le:0,te:.95,th:.12},{x:.55,y:0,le:.45,te:1.1,th:.08},{x:1.0,y:0,le:.85,te:1.25,th:.04}],1),liv(nv,P=>P.both(m=>P.box(rd,m(.6),.25,m(.9),.8))),s*.85,.42,.7,{rz:Math.PI/2-s*.32});}
  k.spikeZ=-4.4;return k;},

helios(){const k=kit(),{add,engine}=k,wh='#eef1f6',nv='#31527f',gd=metal(0xc9952f,{roughness:.3}),steel=metal(0xaab2c2);
  // cockpit pod, lattice neck, body
  add(hull([{z:-3.1,w:.03,t:.03,b:.03},{z:-2.85,w:.2,t:.16,b:.13},{z:-2.35,w:.33,t:.28,b:.22},{z:-1.8,w:.26,t:.22,b:.2},{z:-1.5,w:.13,t:.12,b:.12}]),liv(wh,P=>{P.both(m=>{P.box(nv,m(0),.0,m(.12),1);P.panel(m(.28),.55,m(.42),.85);});P.box('#e8b83f',0,.86,1,.92);}));
  add(hull([{z:-3.0,w:.05,t:.03,b:.03,y:.04},{z:-2.75,w:.17,t:.15,b:.05,y:.06},{z:-2.4,w:.25,t:.23,b:.05,y:.1},{z:-2.1,w:.14,t:.13,b:.05,y:.17}]),glassMat(0x1c4a78));
  for(const [x,y]of[[.11,.11],[-.11,.11],[.11,-.11],[-.11,-.11]])add(new THREE.CylinderGeometry(.028,.028,1.5,8),steel,x,y,-.9,{rx:Math.PI/2,line:false});
  for(let i=0;i<6;i++)for(const [x,y,r]of[[0,.11,0],[0,-.11,0],[.11,0,1],[-.11,0,1]])add(new THREE.BoxGeometry(r?.02:.32,r?.32:.02,.02),gd,x,y,-1.5+i*.24,{rz:0,rx:r?.65:0,ry:r?0:.65,line:false});
  add(hull([{z:-.3,w:.14,t:.14,b:.14},{z:.1,w:.32,t:.3,b:.28},{z:.9,w:.4,t:.38,b:.34},{z:1.7,w:.32,t:.3,b:.28},{z:2.1,w:.2,t:.2,b:.18}]),liv(wh,P=>{P.both(m=>{P.poly(nv,[m(.2),.1],[m(.31),.25],[m(.31),.8],[m(.2),.95]);P.line([[m(.31),.25],[m(.31),.8]],'#d8a83c',9);P.panel(m(.36),.4,m(.45),.7);});P.box('#e8b83f',0,.08,1,.12);}));
  engine(0,.02,2.15,.24,.7,steel,.6);
  const fin=liv(wh,P=>P.both(m=>P.box('#e8b83f',m(.5),0,m(.62),1)));
  for(const s of[1,-1]){engine(s*.5,0,1.75,.17,.8,steel,.45);add(wing([{x:.2,y:0,le:.9,te:2.0,th:.12},{x:.85,y:0,le:1.75,te:2.3,th:.04}],s),fin);
    add(new THREE.CylinderGeometry(.045,.06,2.6,10),liv(wh,P=>{P.box(nv,0,.3,1,.7);}),s*1.45,0,.05,{rz:Math.PI/2});add(new THREE.SphereGeometry(.09,12,10),gd,s*2.78,0,.05);
    add(new THREE.CylinderGeometry(.02,.035,1.0,8),steel,0,s*.75,1.0,{line:false});}
  // four golden sails, a fan in each corner; thin enough to see rocks through
  const sail=once('sail'+tn('#e6b04a'),()=>{const m=raw(tn('#e6b04a'),{side:THREE.DoubleSide,transparent:true,opacity:.74,metalness:.55,roughness:.35,envMapIntensity:1,emissive:tn('#e6b04a'),emissiveIntensity:.22,depthWrite:true});return m;});
  const N=5,r0=.62,at=(a,r)=>{const b=(r-r0)/2;return[Math.cos(a)*r,Math.sin(a)*r,-.12*b*b+.38*b*(.4+.6*Math.sin(a*2))];};
  for(const sx of[1,-1])for(const sy of[1,-1]){const pos=[],idx=[],uv=[],n=30,m=9,a0=.1,a1=Math.PI/2-.1,X=sx*.18,Yy=sy*.12;
    for(let i=0;i<=n;i++){const t=i/n,a=a0+(a1-a0)*t,sc=1-.055*Math.abs(Math.sin(t*N*Math.PI)),R=2.55*sc;for(let j=0;j<=m;j++){const r=r0+(R-r0)*j/m,p=at(a,r),bil=.1*Math.abs(Math.sin(t*N*Math.PI))*Math.sin(j/m*Math.PI);pos.push(X+sx*p[0],Yy+sy*p[1],.05+p[2]+bil);uv.push(t,j/m);}}
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){const a=i*(m+1)+j,b=a+m+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();add(g,sail,0,0,0,{line:false});
    const tube=(l,r,mt)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l),14,r,6),mt,0,0,0,{line:false}),V=(a,r)=>{const p=at(a,r);return new THREE.Vector3(X+sx*p[0],Yy+sy*p[1],.05+p[2]);};
    for(let i=0;i<=N;i++){const a=a0+(a1-a0)*i/N;tube([V(a,.3),V(a,1.4),V(a,2.68)],i%N?.02:.034,i%N?gd:steel);}
    tube(Array.from({length:9},(_,i)=>V(a0+(a1-a0)*i/8,r0)),.03,gd);}
  k.spikeZ=-4.2;return k;},

crab(){const k=kit(),{add,engine,drill}=k,ye='#e0a52c',dk='#4a4f5b',dark=metal(0x454b58),steel=metal(0x8e96a5),hz=hazard(),Y=M(ye,{roughness:.55});
  add(hull([{z:-1.3,w:.5,t:.35,b:.35,y:-.05},{z:-1.0,w:.75,t:.52,b:.5},{z:.2,w:.85,t:.62,b:.55},{z:1.4,w:.8,t:.55,b:.52},{z:1.8,w:.6,t:.4,b:.42}].map(s=>({e:4,...s}))),
    liv(ye,P=>{P.both(m=>{P.box(dk,m(0),0,m(.18),1);P.line([[m(.18),0],[m(.18),1]]);P.panel(m(.32),.45,m(.46),.68);P.panel(m(.32),.74,m(.46),.94);P.panel(m(.2),.3,m(.29),.6);});P.line([[0,.4],[1,.4]],undefined,6);P.g.fillStyle='rgba(120,60,20,.25)';for(let i=0;i<60;i++){P.g.beginPath();P.g.arc((i*173)%1024,(i*391)%1024,4+(i*7)%16,0,7);P.g.fill();}}));
  add(hull([{z:-1.35,w:.22,t:.08,b:.05,y:.35},{z:-1.0,w:.42,t:.34,b:.05,y:.42},{z:-.4,w:.46,t:.5,b:.05,y:.45},{z:.15,w:.36,t:.42,b:.05,y:.48}].map(s=>({e:3.2,...s}))),glassMat(0x1f3346));
  const fr=M(ye);k.rib(-.95,.43,.36,.42,fr,.045);k.rib(-.35,.47,.52,.45,fr,.045);add(RB(.09,.06,1.15,.02),fr,0,.93,-.35,{rx:.1,line:false});
  add(RB(.85,.3,1.1,.1),Y,0,.78,.75);add(RB(.45,.1,.45,.04),dark,0,.96,.75);
  add(lathe([[.4,-.3],[.52,-.28],[.55,-.1],[.55,.1],[.5,.2]],32),dark,0,-.12,-1.35);drill(.52,0,-.12,-1.55);
  const plateG=side=>{const s=new THREE.Shape();s.moveTo(.0,-1.05);s.lineTo(.62,-.75);s.lineTo(1.0,.1);s.lineTo(.92,1.05);s.lineTo(.5,1.35);s.lineTo(0,1.35);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2});g.rotateX(Math.PI/2);if(side<0){g.scale(-1,1,1);const q=g.attributes.position.array,nrm=g.attributes.uv.array;for(let i=0;i<q.length;i+=9)for(let j=0;j<3;j++){const t=q[i+j];q[i+j]=q[i+3+j];q[i+3+j]=t;}void nrm;}g.computeVertexNormals();return g;};
  // jaw: a hooked plate with teeth
  const jaw=()=>{const s=new THREE.Shape();s.moveTo(0,.12);s.lineTo(.12,.3);s.lineTo(.6,.36);s.lineTo(1.1,.12);s.lineTo(1.22,-.02);for(let i=0;i<4;i++){s.lineTo(1.0-i*.17,.1);s.lineTo(.93-i*.17,.01);}s.lineTo(.25,.05);s.closePath();const g=new THREE.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:2});g.translate(0,0,-.1);g.rotateX(Math.PI/2);g.rotateY(Math.PI/2);return g;}; // lies flat, reaching to -z
  for(const s of[1,-1]){
    add(plateG(s),Y,s*.72,.32,.1);add(RB(.5,.05,.4,.02),hz,s*1.15,.42,.35,{line:false});add(RB(.42,.06,.4,.02),dark,s*1.15,.42,.95,{line:false});
    add(RB(.32,.28,.7,.08),Y,s*.98,.55,.95);for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.26,.03,.06),dark,s*.98,.72,.72+i*.12,{line:false});
    add(new THREE.TorusGeometry(.2,.055,8,20,Math.PI/2),steel,s*.75,.62,.2,{ry:s>0?Math.PI:0,line:false});
    // arm and claw
    add(new THREE.CylinderGeometry(.24,.24,.36,20),dark,s*1.45,-.12,-.75,{line:true});add(RB(.34,.3,.9,.08),Y,s*1.5,-.12,-1.2);add(new THREE.CylinderGeometry(.05,.05,.9,10),steel,s*1.27,.05,-1.15,{rx:Math.PI/2,line:false});add(new THREE.CylinderGeometry(.21,.21,.32,20),steel,s*1.52,-.12,-1.72);
    const cl=M('#c78c1d',{roughness:.5});add(jaw(),cl,s*1.52+.09,-.1,-1.8,{ry:-.22,rz:0});add(jaw(),cl,s*1.52-.09,-.14,-1.8,{ry:.22,rz:Math.PI});
    for(let i=0;i<2;i++)add(new THREE.SphereGeometry(.075,10,8),glow(3,2.6,1.5),s*(.52+i*.16),.18,-1.12,{line:false});
    engine(s*.75,.05,1.85,.42,1.0,dark,.85);
    for(const z of[-.5,.95]){add(new THREE.CylinderGeometry(.06,.08,.4,10),dark,s*.62,-.7,z,{rz:s*.25});add(RB(.24,.07,.62,.03),dark,s*.7,-.9,z);}
    add(new THREE.CylinderGeometry(.015,.02,.5,6),dark,s*.38,1.1,.4,{line:false});}
  k.spikeZ=-4;return k;},

xeno(){const k=kit(),{add,engine}=k,pu='#8a55a8',pd='#6d3f8c',gr='#6dff8a';
  const veins=(P,c,w)=>P.both(m=>{const L=l=>P.line(l.map(([u,v])=>[m(u),v]),c,w);L([[.27,.1],[.31,.16],[.33,.3],[.38,.42],[.44,.46],[.5,.46]]);L([[.44,.46],[.42,.6],[.45,.72],[.44,.86]]);L([[.33,.3],[.3,.45],[.33,.62],[.32,.9]]);L([[.38,.42],[.36,.52],[.39,.66],[.38,.8]]);L([[.18,.06],[.22,.14],[.21,.3]]);for(let i=0;i<4;i++)L([[.3,.5+i*.05],[.34,.53+i*.05]]);});
  add(hull([{z:-2.7,w:.12,t:.06,b:.07,y:-.12},{z:-2.45,w:.5,t:.26,b:.24,y:-.1},{z:-1.8,w:.86,t:.58,b:.42,y:-.05},{z:-.7,w:1.08,t:.84,b:.55},{z:.5,w:1.05,t:.84,b:.55},{z:1.5,w:.78,t:.62,b:.45},{z:2.2,w:.35,t:.32,b:.25,y:.12}].map(s=>({e:2.1,...s})),{seg:48}),
    lit(pu,P=>{P.both(m=>{P.box(pd,m(0),0,m(.2),1);P.poly('#3a2648',[m(.295),.46],[m(.35),.5],[m(.35),.74],[m(.3),.7]);});P.line([[0,.34],[1,.34]],'rgba(40,20,60,.6)');P.line([[0,.78],[1,.78]],'rgba(40,20,60,.6)');veins(P,gr,15);},P=>{veins(P,'#1c7a34',26);veins(P,'#58ff80',11);}));
  const eye=glow(.7,3.6,1.1),lob=lit(pu,P=>{P.both(m=>P.box(pd,m(0),0,m(.18),1));P.line([[0,.4],[1,.4]],'rgba(40,20,60,.6)');P.box(gr,.23,.5,.27,.72);P.box(gr,.73,.5,.77,.72);},P=>{P.box('#58ff80',.23,.5,.27,.72);P.box('#58ff80',.73,.5,.77,.72);}),dark=metal(0x2c2536);
  for(const s of[1,-1]){
    add(new THREE.SphereGeometry(.24,20,14),raw(0x2a1a38,{roughness:.3}),s*.42,.33,-2.0,{rx:-.5,rz:s*-.5,s:[.8,.55,1.35]});
    add(new THREE.SphereGeometry(.2,20,14),eye,s*.44,.37,-2.03,{rx:-.5,rz:s*-.5,s:[.75,.5,1.25],line:false});add(new THREE.SphereGeometry(.1,14,10),eye,s*.36,.12,-2.42,{s:[.8,.6,1.2],line:false});
    add(hull([{z:-1.3,w:.05,t:.05,b:.05},{z:-1.0,w:.32,t:.22,b:.22},{z:0,w:.55,t:.34,b:.32},{z:1.0,w:.5,t:.3,b:.3},{z:1.7,w:.25,t:.18,b:.18}]),lob,s*1.35,-.08,.25,{rz:s*-.18});
    add(new THREE.SphereGeometry(.17,16,12),dark,s*1.45,.02,-.85,{s:[1.2,.7,1],line:false});for(let i=0;i<3;i++)add(new THREE.CapsuleGeometry(.022,.13,3,8),eye,s*(1.35+i*.09),.04,-1.0,{line:false});
    add(new THREE.SphereGeometry(.2,14,10),M(pd),s*.55,-.55,.7,{s:[.9,.7,1.2]});add(new THREE.SphereGeometry(.1,12,8),eye,s*.55,-.66,.62,{s:[1,.5,1.2],line:false});
    engine(s*1.35,-.08,1.75,.2,.6,dark,.4);}
  engine(0,.08,2.0,.4,.8,dark,1);
  k.spikeZ=-4;return k;}
};}
