import test from 'node:test';
import assert from 'node:assert/strict';
import {add,developed} from './fixtures.mjs';

const {init,action,step,own,has,seen,living,dist,levels,restore,B,U}=Rules;
const players=[{name:'West',f:0},{name:'East',f:1}];
const play=(s,n)=>{for(let i=0;i<n;i++)step(s)};
const run=(s,c)=>assert.equal(action(s,0,c),'',c.cmd);
const arena=()=>{
 const s=init({players,funds:25000});s.ore=[];s.rocks=[];s.trees=[];return s
};
test('Green Line requires a finished human Factory and keeps its start after sale or reload',()=>{
 const s=init({players,mission:1});s.t=2410;
 add(s,1,'factory').build=12;step(s);assert.equal(s.winner,null);
 const f=add(s,0,'factory');step(s);assert.equal(s.factoryAt,2412);
 run(s,{cmd:'sell',id:f.id});step(s);
 const again=restore(JSON.parse(JSON.stringify(s)));
 again.t=again.factoryAt+2398;step(again);assert.equal(again.winner,null);step(again);assert.equal(again.winner,0)
});
test('Patrol visits intermediate points, loops, restores and cancels on Hold',()=>{
 const s=arena(),a=add(s,0,'rover',1600,1800),ids=[a.id];
 const points=[{x:1600,y:1800},{x:2100,y:1800},{x:2100,y:2200}];
 run(s,{cmd:'patrol',ids,...points[0],x2:2100,y2:1800,points:points.slice(-1)});
 const restored=restore(JSON.parse(JSON.stringify(s)));
 const visited=[];
 for(let i=0;i<200;i++){
  step(s);step(restored);
  const j=points.findIndex(q=>dist(a,q)<35);
  if(j!==-1&&visited.at(-1)!==j)visited.push(j)
 }
 assert.deepEqual(visited.slice(0,4),[0,1,2,0]);assert.deepEqual(restored,s);
 run(s,{cmd:'stop',ids});assert(!a.duty);assert(a.stand)
});
test('Defend Area responds inside the chosen perimeter, ignores distant bait and returns',()=>{
 const s=arena(),a=add(s,0,'tank',1500,1900),ids=[a.id],center={x:1500,y:1900};
 const b=add(s,1,'team',1990,1900);b.stand=true;b.fireAtWill=false;
 run(s,{cmd:'area',ids,...center,value:350});play(s,12);assert(!a.dest);
 b.x=1840;play(s,25);assert(b.hurt);play(s,95);assert(!living(s,b.id));assert(dist(a,center)<50);
 assert(action(s,0,{cmd:'area',ids,...center,value:9999}))
});
test('Escort follows a moving worker and stops if the worker dies',()=>{
 const s=arena(),a=add(s,0,'tank',1350,1750),rig=add(s,0,'rig',1600,1750);
 const order={cmd:'escort',ids:[a.id]};
 assert(action(s,0,{...order,target:own(s,1)[1].id}));
 run(s,{...order,target:rig.id});run(s,{cmd:'move',ids:[rig.id],x:2450,y:1750});
 play(s,180);assert(dist(a,rig)<175);assert(a.x>2100);
 rig.hp=0;play(s,6);assert(!a.duty);assert(!a.dest)
});
test('Tactical slots put armor ahead of infantry and siege, at one travel speed',()=>{
 const s=arena(),team=['siege','tank','team'].map((k,i)=>add(s,0,k,1600,1500+i*90));
 run(s,{cmd:'move',ids:team.map(a=>a.id),x:2800,y:1600,formation:4});
 assert(team[1].dest.x>team[2].dest.x&&team[2].dest.x>team[0].dest.x);
 assert(team.every(a=>a.pace===team[0].pace&&a.pace>0))
});
test('Factory waits for funds, reinforces a moving squad, inherits its orders, and can unlink',()=>{
 const s=arena(),v=s.ps[0],a=add(s,0,'tank',2250,1800),f=add(s,0,'factory',1500,1800),id=f.id,ids=[a.id];
 run(s,{cmd:'unitrepair',ids,value:62});run(s,{cmd:'area',ids,x:2300,y:1810,value:420});
 run(s,{cmd:'reinforce',id,value:1,ids});
 assert(action(s,1,{cmd:'reinforce',id,value:2,ids}));
 run(s,{cmd:'repeat',id,k:'tank'});v.cash=0;play(s,12);assert.equal(f.queue.length,0);
 v.cash=850;play(s,96);const b=own(s,0).filter(a=>a.k==='tank').at(-1);
 assert.equal(b.joinGroup,1);assert.equal(b.repairAt,62);assert.equal(b.joining,a.id);
 run(s,{cmd:'repeat',id,k:'off'});run(s,{cmd:'reinforce',id,value:0,ids:[]});
 play(s,145);assert.equal(b.duty?.radius,420);assert(!b.joining);assert(!f.link);assert(!f.repeat)
});
test('Critical automatic service provides temporary concealment and keeps group orders',()=>{
 const s=arena(),a=add(s,0,'tank',1600,1600),ids=[a.id];add(s,0,'station',1050,1600);
 const b=add(s,1,'tank',1820,1600);b.stand=true;b.fireAtWill=false;
 a.hp=110;run(s,{cmd:'unitrepair',ids,value:0});step(s);assert(!a.service);assert(seen(s,1,a));
 run(s,{cmd:'area',ids,x:1600,y:1600,value:300});run(s,{cmd:'unitrepair',ids,value:75});step(s);
 assert(a.service&&a.smokeUntil>s.t);assert(!seen(s,1,a));
 run(s,{cmd:'unitrepair',ids,value:-1});assert.equal(a.repairAt,undefined);
 play(s,225);assert(a.hp===a.max);assert(!a.service);assert.equal(a.duty.kind,'area');assert(a.smokeUntil<s.t)
});
test('Each faction has four exclusive upgrades with functional armor, power and stealth',()=>{
 const keys=new Set();
 for(let f=0;f<3;f++){
  const s=developed({players:[{name:'A',f},players[1]]}),v=s.ps[0];v.tp=40;
  const branch=Rules.paths(v)[4].slice(2).flat();
  assert.equal(branch.length,4);
  for(const k of branch){assert(!keys.has(k));keys.add(k);run(s,{cmd:'research',k})}
  const foreign=Rules.paths({f:(f+1)%3})[4][2][0];
  assert.match(action(s,0,{cmd:'research',k:foreign}),/faction/);
 }
 const s=arena(),a=add(s,0,'tank',1800,1800),b=add(s,1,'tank',2000,1800);
 s.ps[0].tech.laminate=true;s.ps[1].tech.solar=true;add(s,1,'plant');step(s);
 assert(a.max-a.hp<b.max-b.hp);assert.equal(s.ps[1].produced,42);
 const u=add(s,0,'rover',2260,1800);s.ps[0].f=2;s.ps[0].tech.veil=true;
 assert(!seen(s,1,u));u.moving=true;assert(seen(s,1,u))
});
test('Upgrades consume credits once per level, take time and stop at level three',()=>{
 const s=arena(),a=add(s,0,'plant'),id=a.id,v=s.ps[0];
 for(const tier of [2,3]){
  const offer=Rules.improvement(a),cash=v.cash;
  run(s,{cmd:'upgrade',id});assert(action(s,0,{cmd:'upgrade',id}));
  assert.equal(cash-v.cash,offer.cost);play(s,offer.total-1);assert(a.upgrade);
  play(s,2);assert.equal(a.tier,tier);assert.equal(a.hp,a.max);
  assert.equal(v.produced,36+(tier-1)*12)
 }
 assert.equal(Rules.improvement(a),null);assert(action(s,0,{cmd:'upgrade',id}))
});
test('Gates protect occupants, tank traps allow infantry and mines ignore friendly units',()=>{
 const s=arena(),gate=add(s,0,'gate',1600,1600),id=gate.id;
 const wall=add(s,0,'wall',1600,1700);add(s,0,'barrier',1600,1800);
 assert.equal(Rules.obstacles(s).length-Rules.obstacles(s,true).length,1);
 run(s,{cmd:'gate',id});assert(!Rules.obstacles(s).some(a=>dist(a,gate)<1));
 const ally=add(s,0,'team',1600,1600);
 assert(action(s,0,{cmd:'gate',id}));assert(gate.open);
 ally.x+=90;run(s,{cmd:'gate',id});assert(!gate.open);
 assert(Rules.obstacles(s).some(a=>dist(a,wall)<1));
 const mine=add(s,0,'mine',1690,1600);step(s);assert(mine.hp>0);assert(!seen(s,1,mine));
 const enemy=add(s,1,'tank',1745,1600);enemy.fireAtWill=false;step(s);assert(!living(s,mine.id));assert(enemy.hp<enemy.max);assert.equal(ally.hp,ally.max);
 const bunker=add(s,0,'bunker',1830,1600);step(s);assert(bunker.fire)
});
test('Damage fades, excludes sales, and match graphs keep both sides of the first kill',()=>{
 const s=arena(),a=add(s,0,'tank',1600,1600),b=add(s,1,'tank',1800,1600);b.hp=5;
 run(s,{cmd:'sell',id:add(s,0,'plant').id});play(s,100);
 assert(s.scars.some(a=>a.kind==='wreck'));assert(!s.scars.some(a=>a.kind==='ruin'));
 assert.equal(s.history[1].rows[0][3],1);assert.equal(s.history[1].rows[1][2],1);
 assert.equal(s.history[1].rows[0][0],70);assert.equal(s.history[1].rows[0][1],U.tank.cost);
 assert(s.events.some(e=>e.text==='First contact'));assert(a.hp>0);
 const wreck=s.scars.find(d=>d.kind==='wreck');
 const minute=60000/Rules.tick;
 for(const [minutes,opacity] of [[0,1],[5,.75],[10,.5],[15,.25],[20,0]]){
  assert.equal(Rules.scarOpacity(minutes*minute),opacity)
 }
 s.t=wreck.t+5*minute-1;step(s);assert(s.scars.includes(wreck));
 const saved=restore(JSON.parse(JSON.stringify(s)));
 saved.t=wreck.t+20*minute-2;step(saved);
 assert(saved.scars.some(a=>a.kind==='wreck'));assert(Rules.scarOpacity(saved.t-wreck.t)>0);
 step(saved);assert.equal(saved.scars.length,0)
});
test('Busy battles retain marks for twenty minutes per impact, even past 180 marks',()=>{
 const s=arena();
 s.t=100;
 s.scars=Array.from({length:180},(_,i)=>({kind:'crater',x:200+i*25,y:1200,t:1+Math.floor(i/2),seed:i,span:1}));
 const target=add(s,1,'tank',1800,1600);target.hp=5;
 add(s,0,'tank',1600,1600);step(s);
 assert(s.scars.length>180);assert.equal(s.scars[0].t,1);
 s.t=20*60000/Rules.tick;step(s);
 assert.equal(s.scars[0].t,2);assert(s.scars.some(a=>a.kind==='wreck'));
 s.t+=100;step(s);assert.equal(s.scars.length,0)
});

function stagedAI(difficulty=3,budget=4000){
 const s=init({difficulty}),v=s.ps[1],human=s.ps[0];
 s.rocks=[];s.trees=[];s.ore=[];v.cash=budget;
 add(s,0,'factory',human.x-240,human.y);
 add(s,0,'depot',human.x+270,human.y-40);
 add(s,0,'sentry',human.x+230,human.y+265);
 for(let i=0;i<4;i++)add(s,0,'tank',human.x-150+i*80,human.y-200);
 add(s,1,'plant',v.x,v.y+220);add(s,1,'barracks',v.x+200,v.y);
 add(s,1,'factory',v.x+220,v.y+240);add(s,1,'station',v.x-40,v.y+345);
 for(const [i,k] of ['team','tank','rover','tank','lancer','team','team','rover','team','lancer','rover'].entries()){
  add(s,1,k,v.x-280+i%4*86,v.y-180-Math.floor(i/4)*75)
 }
 return s
}
test('Extreme uses a recon sweep to counter armor and plans an economy raid via a flank',()=>{
 const s=stagedAI(),v=s.ps[1];play(s,20);
 assert.equal(v.intel.counter,'lancer');assert(v.scan.until>s.t);
 assert.equal(own(s,1).find(a=>a.k==='barracks').queue[0].k,'lancer');
 const again=restore(JSON.parse(JSON.stringify(s)));
 play(s,181);play(again,181);
 assert.deepEqual(JSON.parse(JSON.stringify(s)),JSON.parse(JSON.stringify(again)));
 const wave=v.sorties[0];
 assert(wave.flank&&wave.raid&&wave.withdraw);assert(wave.count>=6);
 assert(own(s,1).some(a=>a.sortie&&a.k==='rover'));
 assert(s.events.some(e=>e.text.includes('Supply raid')));
 assert.equal(v.waves,1)
});
test('A depleted wave breaks off for repairs before being eligible for a later sortie',()=>{
 const s=stagedAI(),v=s.ps[1];play(s,201);
 const team=own(s,1).filter(a=>a.sortie),a=team.find(a=>a.k==='rover');
 a.hp=a.max*.5;const b=team.find(e=>e!==a);
 for(const u of team)if(u!==a&&u!==b)u.hp=0;
 play(s,10);assert.equal(v.sorties.length,0);assert(a.retreat);assert(a.service);
 assert(s.events.some(e=>e.text.startsWith('Regroup')));
 v.next=s.t+600;play(s,250);assert.equal(a.hp,a.max);assert(!a.retreat);assert(!a.service)
});
test('Larger economies shorten the interval while Easy uses fewer tactics with the same map',()=>{
 assert(levels.every((v,i)=>!i||v.tactics>levels[i-1].tactics));
 const rich=stagedAI(3,18000),poor=stagedAI(3,0);
 for(const s of [rich,poor]){
  s.factoryAt=1;s.t=200;step(s);assert.equal(s.ps[1].waves,1)
 }
 assert(rich.ps[1].next<poor.ps[1].next);
 const easy=stagedAI(0);play(easy,901);
 const wave=easy.ps[1].sorties[0];assert(wave);assert(!wave.flank&&!wave.raid&&!wave.withdraw)
});
