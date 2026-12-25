import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add} from './fixtures.mjs';
const {init,action,step,dist,footprint}=Rules;

function road(width=0,count=1,angle=0,files=1){
 const s=init({players:[{name:'West',f:0},{name:'East',f:1}]});
 s.es=s.es.filter(a=>a.k==='hq');s.trees=[];s.ore=[];s.rocks=[];
 const at=(x,y)=>({x:2000+x*Math.cos(angle)-y*Math.sin(angle),y:2000+x*Math.sin(angle)+y*Math.cos(angle)});
 if(width)for(let x=-124;x<=125;x+=31)for(const d of [-1,1])s.rocks.push({...at(x,d*(40+width/2)),r:40});
 const cars=[];
 for(const sign of [1,-1])for(let i=0;i<count;i++){
  const p=at(-sign*(500+100*Math.floor(i/files)),(i%files-(files-1)*.5)*93),a=add(s,0,'tank',p.x,p.y);
  a.dir=sign>0?angle:Math.PI+angle;cars.push(a)
 }
 for(const [j,a] of cars.entries()){
  const goal=at((j<count?1:-1)*(500+100*Math.floor((count-1-j%count)/files)),(j%files-(files-1)*.5)*93);
  assert.equal(action(s,0,{cmd:'move',ids:[a.id],...goal}),'')
 }
 return {s,cars}
}
function drive({s,cars},ticks){
 const goals=cars.map(a=>a.dest);
 let stops=0,yielded=false;
 for(let t=0;t<ticks&&cars.some(a=>a.dest);t++){
  step(s);
  for(const a of cars){
   if(a.dest&&!a.moving)stops++;
   if(a.bay)yielded=true;
   for(const b of cars)if(a!==b)assert(dist(a,b)>=footprint(a)+footprint(b)-.001);
   for(const o of s.rocks)assert(dist(a,o)>=footprint(a)+o.r-.001)
  }
 }
 for(const [i,a] of cars.entries()){
  assert(!a.dest);assert(dist(a,goals[i])<3)
 }
 return {stops,yielded}
}
test('opposing tanks split early and maintain speed, including on a diagonal',()=>{
 for(const angle of [0,.71,Math.PI/2,2.38]){
  const result=drive(road(0,1,angle),133);assert.equal(result.stops,0)
 }
});
test('opposing columns use separate lanes without losing their destinations',()=>{
 assert.equal(drive(road(0,4),180).stops,0);
 assert(drive(road(158,2),160).stops<6);
 assert(drive(road(0,6,0,2),190).stops<50)
});
test('a one-lane pass lets a tank wait on the shoulder and release it after a reload',()=>{
 const {s,cars}=road(94);for(let n=0;n<53;n++)step(s);
 assert(cars.some(a=>a.bay));const copy=Rules.restore(JSON.parse(JSON.stringify(s)));
 const result=drive({s,cars},195);assert(result.yielded);
 while(copy.t<s.t)step(copy);assert.deepEqual(copy,s)
});
test('a fresh player order cancels a yield maneuver immediately',()=>{
 const {s,cars}=road(94);for(let n=0;n<53;n++)step(s);
 const a=cars.find(a=>a.bay);assert(a);
 action(s,0,{cmd:'stop',ids:[a.id]});const pos={x:a.x,y:a.y};
 for(let i=0;i<20;i++)step(s);
 assert(!a.bay);assert.equal(dist(a,pos),0)
});
