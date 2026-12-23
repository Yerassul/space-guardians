// Mission list. Add a line to add a mission: the menu, the goal bar and the rewards follow from the data.
// type: deliver (n km), collect (n crystals), gates (n gates), hunt (n medium or larger asteroids), survive (n seconds of meteor storm), pirates (n pirate ships)
export const PLANETS={dune:'Dune',glacia:'Glacia',aqua:'Aqua',amber:'Amber',magma:'Magma',pelagia:'Pelagia',verdia:'Verdia',neonix:'Neonix',crystara:'Crystara'};
export const MISSIONS=[
  {id:'a1',map:'abyss',type:'deliver',name:'First parcel',from:'dune',to:'glacia',n:3,time:75,density:.7,pay:150,text:'Carry a food crate from Dune to Glacia. Every hit damages the cargo.'},
  {id:'a2',map:'abyss',type:'collect',name:'Crystal harvest',n:45,time:80,density:.7,pay:200,text:'Follow the crystal trails and fill the hold.'},
  {id:'a3',map:'abyss',type:'gates',name:'Ring run',n:8,time:75,density:.7,pay:250,text:'Fly through the boost gates. A gate you miss is gone.'},
  {id:'f1',map:'frozen',type:'hunt',name:'Ice breaker',n:13,time:90,density:1.1,pay:300,text:'Clear the shipping lane: shoot the medium and large asteroids. Guns are overcharged.'},
  {id:'f2',map:'frozen',type:'deliver',name:'Medicine for Aqua',from:'glacia',to:'aqua',n:4.5,time:95,density:.9,pay:350,text:'The colony on Aqua is waiting for medicine. Hurry, and fly clean.'},
  {id:'f3',map:'frozen',type:'survive',name:'Hailstorm',n:45,density:.35,pay:400,text:'Stay alive until the storm has passed.'},
  {id:'c1',map:'crimson',type:'gates',name:'Red slalom',n:12,time:95,density:1,pay:450,text:'Twelve gates through the iron field.'},
  {id:'c2',map:'crimson',type:'hunt',name:'Iron hunter',n:14,time:110,density:1,pay:500,text:'Iron asteroids take twice the fire. Guns are overcharged.'},
  {id:'c3',map:'crimson',type:'deliver',name:'Reactor core',from:'aqua',to:'amber',n:6,time:115,density:1.1,pay:600,text:'Bring a fragile reactor core to Amber.'},
  {id:'s1',map:'shattered',type:'collect',name:'Core shards',n:80,time:120,density:.85,pay:650,text:'The broken planet still sheds crystals. Gather them before others do.'},
  {id:'s2',map:'shattered',type:'survive',name:'Falling sky',n:70,density:.5,pay:750,text:'The hardest storm in the sector. Shields help.'},
  {id:'s3',map:'shattered',type:'deliver',name:'Last convoy',from:'amber',to:'dune',n:8,time:145,density:1.15,pay:1000,text:'The last cargo home, straight through the debris.'},
  {id:'w1',map:'wormhole',type:'gates',name:'Into the whirl',n:14,time:100,density:1,pay:800,text:'Fourteen gates mark the safe way past the wormhole.'},
  {id:'w2',map:'wormhole',type:'deliver',name:'City parts',from:'crystara',to:'neonix',n:6,time:120,density:1,pay:900,text:'Neonix never stops building. Bring crystal parts for its towers.'},
  {id:'e1',map:'emerald',type:'collect',name:'Golden harvest',n:75,time:115,density:.8,pay:850,text:'The green clouds are full of crystals.'},
  {id:'e2',map:'emerald',type:'deliver',name:'Divers for Pelagia',from:'aqua',to:'pelagia',n:6,time:120,density:1,pay:950,text:'A team of divers wants to see the reefs of Pelagia.'},
  {id:'g1',map:'graveyard',type:'pirates',name:'Pirate nest',n:3,time:140,density:.36,pay:1000,text:'Pirates hide among the wrecks. Break their shields first, then the ships.'},
  {id:'g2',map:'graveyard',type:'survive',name:'Loose wreckage',n:70,density:.55,pay:1000,text:'The old hulls are breaking up. Stay alive.'},
  {id:'t1',map:'twinsuns',type:'deliver',name:'Heat shields',from:'aqua',to:'magma',n:7,time:135,density:1.1,pay:1100,text:'The lava colony needs new heat shields. Pirates know about it.'},
  {id:'t2',map:'twinsuns',type:'hunt',name:'Between two suns',n:14,time:115,density:1,pay:1100,text:'Clear the river of gas between the suns. Guns are overcharged.'},
  {id:'l1',map:'storm',type:'gates',name:'Lightning run',n:16,time:110,density:1.05,pay:1200,text:'Sixteen gates through the flashing clouds.'},
  {id:'l2',map:'storm',type:'pirates',name:'Storm captain',n:5,time:190,density:.42,pay:1500,text:'The pirate fleet waits inside the storm. Five ships, no mercy.'},
];
export const GOAL={deliver:m=>`Deliver to ${PLANETS[m.to]}, ${m.n} km`,collect:m=>`Collect ${m.n} crystals`,gates:m=>`Pass ${m.n} gates`,hunt:m=>`Destroy ${m.n} asteroids`,survive:m=>`Survive ${m.n} seconds`,pirates:m=>`Defeat ${m.n} pirates`};
// second and third star
export const STAR2='Finish with half your hull';
export const STAR3={deliver:'Keep 80% of the cargo',collect:'Finish with 20 s to spare',gates:'Finish with 15 s to spare',hunt:'Finish with 20 s to spare',survive:'Collect 15 crystals',pirates:'Finish with 20 s to spare'};
export function stars(m,r){ // r: {hull 0..1, left seconds, cargo 0..100, gems}
  return 1+(r.hull>=.5?1:0)+((m.type==='deliver'?r.cargo>=80:m.type==='survive'?r.gems>=15:r.left>=(m.type==='gates'?15:20))?1:0);}
