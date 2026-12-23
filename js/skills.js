// What makes each ship its own: one ability (the button that used to be the drill for everyone) and one kind of rocket.
// cd: seconds to recharge, dur: seconds it lasts. What they do is in main.js: useSkill, skillTick, explode.
export const SKILLS={
  scout:{id:'phase',name:'Phase shift',text:'Fly through rocks and shots, faster than sprint',cd:17,dur:3.2,color:'#7fe6ff'},
  interceptor:{id:'overdrive',name:'Overdrive',text:'Guns fire twice as fast and never overheat',cd:20,dur:5,color:'#ffb03a'},
  hauler:{id:'bulwark',name:'Bulwark',text:'No damage; rocks break against the hull',cd:24,dur:5,color:'#8fe38a'},
  breaker:{id:'drill',name:'Drill rush',text:'Drill through any asteroid, even giants',cd:14,dur:6,color:'#ffd873'},
  voyager:{id:'drones',name:'Guard drones',text:'Two drones circle the liner and shoot',cd:24,dur:11,color:'#9fd0ff'},
  sentinel:{id:'pulse',name:'Shutdown pulse',text:'Breaks enemy shields and silences their guns',cd:20,dur:.9,color:'#5f9dff'},
  helios:{id:'flare',name:'Solar flare',text:'A wave of heat melts the rocks ahead',cd:18,dur:1.1,color:'#ffc93a'},
  crab:{id:'claws',name:'Tractor claws',text:'Pulls in crystals, rockets and power-ups',cd:18,dur:8,color:'#ff9a4a'},
  xeno:{id:'bend',name:'Time bend',text:'The world slows down, the ship does not',cd:21,dur:5,color:'#c08bff'}};
export const ROCKETS={
  scout:{name:'Twin darts',text:'Two rockets for one, each finds its own target',n:2,color:0x7fe6ff},
  interceptor:{name:'Swarm',text:'Four small rockets fan out',n:4,color:0xffb03a},
  hauler:{name:'Heavy bomb',text:'Twice the blast',blast:2,speed:.75,size:1.6,color:0x8fe38a},
  breaker:{name:'Borer',text:'Goes through three rocks before it blows up',pierce:2,color:0xffd873},
  voyager:{name:'Cluster',text:'Scatters five more blasts',cluster:5,color:0x9fd0ff},
  sentinel:{name:'Jammer',text:'Silences every enemy near the blast',jam:5,color:0x5f9dff},
  helios:{name:'Sun spear',text:'Twice as fast as any other rocket',speed:2.1,color:0xffe07a},
  crab:{name:'Harvester',text:'Turns rocks into crystals',loot:9,color:0xff9a4a},
  xeno:{name:'Void seed',text:'Leaves a small black hole that swallows rocks',hole:2.6,color:0xc08bff}};
// Every ship starts low and has its own limits. [start, limit]; five upgrades lead from one to the other.
// speed and turn: 1 is average. power: damage a second.
export const RANGE={
  scout:{speed:[1.02,1.32],turn:[1.15,1.6],hull:[55,95],shield:[25,50],power:[6,12],rockets:[1,3],cargo:[1,3],seats:[1,3]},
  interceptor:{speed:[.97,1.24],turn:[1.02,1.4],hull:[75,130],shield:[35,65],power:[11,26],rockets:[2,7],cargo:[1,3],seats:[1,2]},
  hauler:{speed:[.8,.97],turn:[.72,.94],hull:[130,250],shield:[50,100],power:[5.5,11],rockets:[1,5],cargo:[4,9],seats:[2,4]},
  breaker:{speed:[.88,1.08],turn:[.84,1.1],hull:[110,200],shield:[40,80],power:[7,15],rockets:[1,5],cargo:[2,5],seats:[2,4]},
  voyager:{speed:[.78,.93],turn:[.68,.9],hull:[120,215],shield:[50,105],power:[5,10],rockets:[1,4],cargo:[2,5],seats:[6,14]},
  sentinel:{speed:[.98,1.24],turn:[1,1.36],hull:[85,150],shield:[45,90],power:[9,21],rockets:[1,6],cargo:[1,3],seats:[2,4]},
  helios:{speed:[1.12,1.5],turn:[1.02,1.4],hull:[50,85],shield:[25,55],power:[5.5,11],rockets:[1,3],cargo:[1,3],seats:[2,4]},
  crab:{speed:[.84,1.03],turn:[.8,1.08],hull:[110,205],shield:[40,85],power:[6.5,13],rockets:[1,5],cargo:[3,7],seats:[1,3]},
  xeno:{speed:[.98,1.3],turn:[1.12,1.65],hull:[75,130],shield:[40,85],power:[8,17],rockets:[1,5],cargo:[2,4],seats:[2,4]}};
