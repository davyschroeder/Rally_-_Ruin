import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';
import {database} from '../server.mjs';
import worker from '../worker/cloudflare.js';
const {init,action,allowed,step,own,has,plot,snap,slabAt,dist}=Rules;
const roster=n=>Array.from({length:n},(_,i)=>({name:'Commander '+i,f:i%3}));
const newGame=(options={})=>init({players:roster(2),...options});
const tick=(s,n)=>{for(let i=0;i<n;i++)step(s)};
const pay=(s,at)=>action(s,0,{cmd:'concrete',...at});
const build=(s,k,at)=>action(s,0,{cmd:'build',k,...at});

test('each campaign mission, skirmish and online layout starts with a distant enemy and one human HQ plus a builder',()=>{
 assert.equal(Rules.size,5600);
 const setups=Rules.missions.map((m,mission)=>({mode:'campaign',mission,count:m[5]+1,map:m[1]}));
 for(let n=2;n<=4;n++)setups.push({count:n},{mode:'online',players:roster(n),count:n},...[1,2].map(bots=>({mode:'online',players:roster(n),coop:true,bots})));
 for(const opts of setups){
  const s=init(opts);
  assert.equal(s.foundations.length,s.ps.length);
  for(const [p,v] of s.ps.entries()){
   assert.deepEqual(own(s,p).map(e=>e.k),['hq','rig']);
   assert.equal(slabAt(s,snap(v))?.p,p);
   assert(Rules.planGrid(s,p,'concrete').filter(a=>!a.reason).length>=8);
   for(const [q,enemy] of s.ps.entries())if(!Rules.allied(s,p,q))assert(dist(v,enemy)>=3800)
  }
 }
});
test('cash, grid bounds, obstruction and ownership are enforced before charging',()=>{
 const s=newGame(),v=s.ps[0],at=plot(v,1,0),raw={x:at.x+111,y:at.y-109};
 assert.equal(Rules.concreteCost,50);
 assert.match(build(s,'plant',raw),/concrete first/);
 assert.match(pay(s,v),/already/);
 assert.match(pay(s,{x:-1,y:0}),/Outside/);
 assert.match(pay(s,plot(v,2,1)),/Beyond/);
 assert.match(pay(s,plot(v,-2,1)),/Beyond/);
 s.ore.push({...plot(v,-2,0),amount:1});
 assert.match(pay(s,plot(v,-2,0)),/obstructed/);
 assert.equal(v.cash,5500);
 assert.equal(pay(s,raw),'');
 assert.deepEqual(slabAt(s,at),{...at,p:0});
 assert.match(pay(s,at),/already/);
 assert.equal(v.cash,5450);
 assert.match(build(s,'depot',at),/Power Station/);
 assert.match(build(s,'barracks',at),/Supply Depot/);
 assert.match(build(s,'factory',at),/Barracks/);
 assert.match(build(s,'pad',at),/Research Lab/);
 assert.equal(build(s,'plant',raw),'');
 const plant=s.es.at(-1);assert.equal(plant.x,at.x);assert.equal(plant.y,at.y);
 assert.equal(v.cash,4850);
 v.cash=49;assert.match(pay(s,plot(v,0,-1)),/credits/);assert.equal(v.cash,49);
});
test('trees, rocks and stocked caches block even the corner of a foundation',()=>{
 for(const key of ['trees','rocks','ore']){
  const s=newGame(),cell=plot(s.ps[0],1,0);
  s[key].push({x:cell.x+114,y:cell.y-114,r:32,amount:1});
  assert.match(pay(s,cell),/obstructed/);
  assert.equal(s.ps[0].cash,5500)
 }
});
test('only finished structures extend reach and a sold plot can be used again',()=>{
 const s=newGame(),v=s.ps[0],edge=plot(v,2,0),next=plot(v,4,0);
 s.trees=[]; // Isolate the range boundary from the trees outside the starting zone.
 assert.equal(pay(s,edge),'');assert.match(pay(s,next),/Beyond/);
 assert.equal(build(s,'plant',edge),'');assert.match(pay(s,next),/Beyond/);
 tick(s,180);assert(has(s,0,'plant'));assert.equal(pay(s,next),'');
 assert.match(build(s,'plant',edge),/occupied/);
 assert.equal(action(s,0,{cmd:'sell',id:own(s,0).find(a=>a.k==='plant').id}),'');
 tick(s,1);assert.match(build(s,'plant',next),/Beyond/);
 const cash=v.cash;
 assert.equal(build(s,'plant',edge),'');assert.equal(v.cash,cash-Rules.B.plant.cost);
 assert.deepEqual(Rules.restore(JSON.parse(JSON.stringify(s))).foundations,s.foundations);
});
test('allied plots remain private even when construction ranges overlap',()=>{
 const s=newGame({mode:'online',coop:true,bots:1}),v=s.ps[0],at=plot(v,1,0);
 Object.assign(own(s,1)[0],plot(v,2,0));
 assert.equal(pay(s,at),'');
 for(const k of ['concrete','plant'])assert.match(allowed(s,1,k,at),/another base/);
 assert.match(action(s,1,{cmd:'concrete',...plot(v,-1,0)}),/Beyond/);
});
test('all difficulties establish power, logistics and vehicle production on the lowest budget',()=>{
 for(let difficulty=0;difficulty<=3;difficulty++){
  const s=init({difficulty,funds:3000,map:difficulty%3});tick(s,1400);
  for(const k of ['plant','depot','barracks','factory'])assert(has(s,1,k),difficulty+' '+k);
  assert(s.ps[1].collected>0);
  for(const e of own(s,1))if(Rules.B[e.k])assert.equal(slabAt(s,e)?.p,1)
 }
});
test('the Worker replays purchased concrete and building orders once on every client, rejecting old versions',async()=>{
 const env={DB:database()};
 async function call(body,status=200){
  const res=await worker.fetch(new Request('https://game.test/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({protocol:6,...body})}),env);
  assert.equal(res.status,status);return res.json()
 }
 for(const coop of [true,false]){
  const host=await call({op:'host',coop,bots:1}),{code,token}=host;
  await call({op:'join',code,protocol:5},409);
  const guest=await call({op:'join',code});
  await call({op:'launch',token,code});
  const cell={x:805,y:5050},pending=[{nonce:'tile',c:{cmd:'concrete',...cell}},{nonce:'plant',c:{cmd:'build',k:'plant',...cell}}];
  for(let i=0;i<2;i++)await call({op:'sync',token,code,pending});
  const states=[];
  for(const seat of [host,guest]){
   const r=await call({op:'sync',token:seat.token,code,after:0});
   assert.deepEqual(r.events.map(e=>e[3].cmd),['concrete','build']);
   const s=init({...r,mode:'online',count:r.players.length});
   for(let i=1;i<=180;i++){
    for(const [,frame,p,c] of r.events)if(frame===i)assert.equal(action(s,p,c),'');
    step(s)
   }
   assert(has(s,0,'plant'));assert.equal(slabAt(s,snap(cell)).p,0);states.push(s)
  }
  assert.deepEqual(states[0],states[1])
 }
});
