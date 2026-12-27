import {GOODS} from './catalog.js';
// Ship paints. a: hull, b: second colour, c: trim. fin: how shiny the hull is. gem: price in diamonds (0 = free).
export const PAINTS={
  classic:{name:'Classic',gem:0,sw:['#eef1f6','#7fb0da','#e8b83f']},
  ember:{name:'Black ember',gem:0,a:'#30343f',b:'#d2560f',c:'#f3e3c8',fin:{metalness:.35,roughness:.38,envMapIntensity:.7}},
  midnight:{name:'Midnight',gem:0,a:'#27488f',b:'#f08a24',c:'#e9eef8',fin:{metalness:.3,roughness:.36,envMapIntensity:.7}},
  emerald:{name:'Emerald',gem:GOODS['paint:emerald'].cost,a:'#0f8f62',b:'#0a3f38',c:'#f0cf6a',fin:{metalness:.45,roughness:.28,envMapIntensity:1}},
  ruby:{name:'Ruby',gem:GOODS['paint:ruby'].cost,a:'#a3182e',b:'#26222c',c:'#ffc45a',fin:{metalness:.45,roughness:.28,envMapIntensity:1}},
  gold:{name:'Gold',gem:GOODS['paint:gold'].cost,a:'#e8ab35',b:'#3a2a1c',c:'#fff3cf',fin:{metalness:.75,roughness:.27,envMapIntensity:1.5}},
  nebula:{name:'Nebula',gem:GOODS['paint:nebula'].cost,a:'#6a2fc4',b:'#141a4a',c:'#ff86d8',fin:{metalness:.6,roughness:.2,envMapIntensity:1.35}},
  pirate:{name:'Pirate',hide:true,gem:0,a:'#3a3338',b:'#a3202a',c:'#e0cfae',fin:{metalness:.3,roughness:.5,envMapIntensity:.5}},
  aurora:{name:'Aurora',pass:true,gem:1,a:'#12b5a0',b:'#3b1f8f',c:'#b9ff7a',fin:{metalness:.65,roughness:.18,envMapIntensity:1.5}},
  diamond:{name:'Diamond',gem:GOODS['paint:diamond'].cost,a:'#a8d4ea',b:'#2f8fd0',c:'#f4fcff',fin:{metalness:.45,roughness:.12,envMapIntensity:1.1}},
};
for(const p of Object.values(PAINTS))p.sw=p.sw||[p.a,p.b,p.c];
// which colours of a ship are its hull, second colour and trim; the rest is sorted by hue
const ROLE={
  breaker:{'#7b838f':'a','#565d69':'b'},hauler:{'#8d97a8':'b','#e6dfd0':'a','#e39a34':'c','#dba233':'b','#c08722':'b'},
  sentinel:{'#38507f':'a','#e9ecf2':'b','#cf3b3b':'c'},crab:{'#e0a52c':'a','#c78c1d':'a','#4a4f5b':'b'},
  xeno:{'#8a55a8':'a','#6d3f8c':'b','#6dff8a':'keep'},helios:{'#e6b04a':'sail'}};
const hsl=h=>{const n=parseInt(h.slice(1),16),r=(n>>16)/255,g=(n>>8&255)/255,b=(n&255)/255,M=Math.max(r,g,b),m=Math.min(r,g,b),d=M-m,l=(M+m)/2;return[d?((M===r?(g-b)/d:M===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360:0,d?d/(1-Math.abs(2*l-1)):0,l];};
export function tone(paint,type,hex){const p=PAINTS[paint];if(!p||!p.a||hex[0]!=='#')return hex;const r=(ROLE[type]||{})[hex];if(r==='keep')return hex;if(r)return r==='sail'?({gold:'#fff0b8',diamond:'#bfeaff',ember:'#d2560f',midnight:'#f08a24',emerald:'#f0cf6a',ruby:'#ffc45a',nebula:'#ff86d8',aurora:'#b9ff7a'})[paint]:p[r];
  const [h,s,l]=hsl(hex);if(l<.2)return hex;if(s<.28||l>.86)return l>.68?p.a:hex;return h>185&&h<265?p.b:p.c;}
