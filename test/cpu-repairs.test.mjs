import test from 'node:test';
import assert from 'node:assert/strict';
import {add} from './fixtures.mjs';

const {init,step,own,has,dist,restore,levels}=Rules;
function play(s,n){for(let i=0;i<n;i++)step(s)}
function base(funds=0,difficulty=3){
 const s=init({difficulty,funds}),v=s.ps[1];
 s.trees=[];s.rocks=[];s.ore=[];
 const put=(k,x,y)=>add(s,1,k,v.x+x,v.y+y);
 return {s,v,put,hq:own(s,1)[0],rig:own(s,1)[1]}
}

test('burning vehicles never launch, count as reserves or get sent to intercept',()=>{
 for(let level=0;level<4;level++){
  const {s,v,put}=base(0,level);
  const a=put('tank',-275,256);a.hp=45;
  const count=5+(level>=2?3:2)-Number(level===3);
  for(let i=0;i<count;i++)put('team',-330+i*46,-208);
  s.t=levels[level].grace;s.factoryAt=1;step(s);
  assert.equal(v.waves,0);assert(!a.dest);
  put('lancer',-260,75);step(s);
  assert.equal(v.waves,1);assert(!a.sortie&&!a.dest);
  assert.equal(v.sorties[0].count,6);
  add(s,0,'team',a.x-320,a.y);
  play(s,5);assert(!a.guard&&!a.dest)
 }
});

test('a damaged raider regroups even without a station and finishes service before redeploying',()=>{
 const {s,v,put}=base();
 const a=put('tank',-950,285);
 Object.assign(a,{hp:130,sortie:1,attack:true,dest:{x:800,y:4750}});
 v.waves=1;v.next=9999;
 v.sorties=[{id:1,count:1,started:0,opponent:0,final:a.dest,withdraw:false}];
 step(s);assert(a.retreat&&!a.sortie&&!a.attack);
 assert(dist(a.dest,v)<500);
 play(s,125);assert(a.retreat&&!a.service);assert(dist(a,v)<570);
 const station=put('station',-302,120);
 step(s);assert.equal(a.service.id,station.id);
 const copy=restore(JSON.parse(JSON.stringify(s)));
 play(s,240);play(copy,240);
 assert.equal(JSON.stringify(copy),JSON.stringify(s));
 assert.equal(a.hp,a.max);assert(!a.service&&!a.sortie&&!a.retreat);assert(dist(a,v)<570)
});

test('a blackout or loss of the station never sends a damaged CPU tank back to the front',()=>{
 for(const cause of ['power','station']){
  const {s,v,put}=base(),b=put('station',-370,-250),a=put('tank',-720,300);
  Object.assign(a,{hp:110,sortie:1,attack:true,dest:{x:600,y:4400}});
  step(s);assert(a.service&&a.retreat);
  if(cause==='power'){put('factory',220,-240);put('barracks',260,230)}
  else b.hp=0;
  step(s);assert(!a.service&&!a.sortie&&a.retreat);assert(dist(a.dest,v)<500);
  play(s,150);assert(dist(a,v)<570);assert(!a.attack);
  if(cause==='power')put('plant',-140,260);
  else put('station',-370,-250);
  play(s,270);assert.equal(a.hp,a.max);assert(!a.service)
 }
});

test('CPU repair drones save a distant group and ignore scratches at the HQ',()=>{
 const {s,v,put}=base();
 v.kills=2;
 const scratched=put('team',110,80);scratched.hp-=5;
 play(s,20);assert(!v.cool.field);
 const a=put('tank',-1540,400),b=put('rover',-1140,400);
 a.hp=90;b.hp=38;s.t=39;step(s);
 assert.equal(a.hp,90+.35*a.max);assert.equal(b.hp,38+.35*b.max);
 assert.equal(scratched.hp,scratched.max-5);assert.equal(v.cool.field,s.t+700)
});

test('a critical HQ interrupts construction, gets repaired on a small budget and the site resumes',()=>{
 const {s,hq,rig}=base(710);
 play(s,30);const site=own(s,1).find(a=>a.build);
 assert(site&&rig.task===site.id);
 hq.hp=950;hq.hurt=s.t;play(s,10);assert.equal(rig.task,hq.id);
 const left=site.build;play(s,50);assert(hq.hp>950);assert.equal(site.build,left);
 s.ps[1].cash+=720;play(s,480);assert.equal(hq.hp,hq.max);assert(!site.build);
 assert.equal(own(s,1).filter(a=>a.k==='plant').length,1)
});

test('Hard and Extreme train backup for simultaneous emergencies without duplicating repairs',()=>{
 for(const level of [2,3]){
  const {s,put,rig,hq}=base(2000,level);
  const plant=put('plant',-246,0);plant.hp=320;
  hq.hp=1250;play(s,levels[level].produce);
  assert.equal(rig.task,hq.id);assert.equal(hq.queue[0]?.k,'rig');
  play(s,85);
  const rigs=own(s,1).filter(a=>a.k==='rig');
  assert.equal(rigs.length,2);
  assert.deepEqual(new Set(rigs.map(a=>a.task)),new Set([hq.id,plant.id]));
  play(s,290);assert.equal(hq.hp,hq.max);assert.equal(plant.hp,plant.max)
 }
});

test('Extreme saves for service and two powered factories, then produces in parallel',()=>{
 const s=init({spectate:true,difficulty:3,count:3,funds:5500,map:0});
 const parallel=new Set(),served=new Set();
 for(let i=0;i<6*60*1000/Rules.tick;i++){
  step(s);
  for(const [p,v] of s.ps.entries()){
   const es=own(s,p),factories=es.filter(a=>a.k==='factory');
   assert(v.cash>=0);assert(factories.length<=2);
   if(es.some(a=>a.servicing))served.add(p);
   if(factories.filter(a=>!a.build&&a.queue.length).length===2&&!v.low)parallel.add(p)
  }
 }
 assert.equal(parallel.size,3);assert.equal(served.size,3);
 for(const p of s.ps.keys()){
  assert(has(s,p,'station'));assert(s.ps[p].waves>0)
 }
});

test('a Constructor can leave the narrow gap between an HQ door and a Factory to repair a depot',()=>{
 const {s,v,put,rig}=base(0);
 put('factory',0,224);
 const depot=put('depot',-308,-252);
 depot.hp=750;v.cash=180;
 Object.assign(rig,{x:v.x,y:v.y+112,dir:Math.PI/2});
 play(s,245);
 assert.equal(depot.hp,depot.max);assert(!rig.task)
});
