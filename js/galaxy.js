// The star map: planets, routes between them and the loads a ship can carry.
// Add a planet: a line in WORLD, routes in ROUTES, a map picture in planet.js and css (.pl.<id>).
import {PLANETS} from './missions.js';
export const WORLD={ // x, y: place on the 800 x 390 star map; size in px
  dune:{x:48,y:150,size:54,text:'Desert with a few salt lakes.'},
  glacia:{x:160,y:96,size:54,text:'Glaciers over a frozen sea.'},
  neonix:{x:290,y:100,size:56,text:'One city from pole to pole.'},
  crystara:{x:430,y:96,size:52,text:'Crystals taller than towers.'},
  amber:{x:110,y:262,size:54,text:'Golden craters, rich in ore.'},
  aqua:{x:230,y:206,size:62,text:'Rivers, lakes, the biggest colony.'},
  pelagia:{x:358,y:214,size:56,text:'An ocean with a thousand isles.'},
  verdia:{x:480,y:206,size:54,text:'A jungle that glows at night.'},
  magma:{x:290,y:310,size:56,text:'Lava seas and living volcanoes.'}};
export const ROUTES=[['dune','glacia','abyss',3],['glacia','aqua','frozen',4],['aqua','amber','crimson',4.5],['amber','dune','shattered',3.5],['glacia','neonix','storm',4.5],['neonix','crystara','wormhole',5],['neonix','aqua','emerald',4],['aqua','pelagia','emerald',4],['pelagia','verdia','storm',3.5],['verdia','crystara','wormhole',4.5],['magma','amber','graveyard',6],['magma','aqua','twinsuns',5],['magma','verdia','twinsuns',6.5]];
export const LOADS={
  food:{name:'Supplies',icon:'deliver',unit:'cargo',rate:17,text:'Forgives a few hits'},
  tech:{name:'Fragile tech',icon:'core',unit:'cargo',rate:27,text:'Hits cost double'},
  people:{name:'Passengers',icon:'seats',unit:'seats',rate:36,text:'Fly softly'},
  cold:{name:'Medicine',icon:'collect',unit:'cargo',rate:25,text:'Hurry, it warms up'},
  heavy:{name:'Ore',icon:'rack',unit:'cargo',rate:23,text:'The ship turns slowly'}};
export const route=(a,b)=>ROUTES.find(r=>r[0]===a&&r[1]===b||r[0]===b&&r[1]===a);
// demand moves on after every delivery, so the best route keeps changing
export const wants=(p,runs)=>Object.keys(LOADS)[(Object.keys(WORLD).indexOf(p)+runs)%5];
// three of the five loads wait at a time; the one in demand is always among them
export const offers=(p,runs)=>{const l=Object.keys(LOADS),i=l.indexOf(wants(p,runs));return[l[i],l[(i+1)%5],l[(i+3)%5]].sort((a,b)=>l.indexOf(a)-l.indexOf(b));};
export function contract(from,to,load,st,runs){const r=route(from,to),l=LOADS[load],units=st[l.unit],hot=wants(to,runs)===load,n=r[3];
  return{free:true,map:r[2],type:'deliver',name:`${l.name} for ${PLANETS[to]}`,from,to,n,time:Math.round(n*20+30),density:.7+n*.07,load,units,hot,pay:Math.round(n*(22+units*l.rate*(hot?1.5:1)))};}
