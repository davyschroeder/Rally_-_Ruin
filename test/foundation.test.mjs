import {test} from 'node:test';
import {add} from './fixtures.mjs';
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
  assert.equal(s.foundations.length,s.ps.length*25);
  for(const [p,v] of s.ps.entries()){
   assert.deepEqual(own(s,p).map(e=>e.k),['hq','rig']);
   assert.equal(Rules.span('hq'),3);
   for(const a of Rules.square(v,5))assert.equal(slabAt(s,a)?.p,p);
   assert.equal(slabAt(s,plot(v,3,0)),undefined);
   assert(Rules.planGrid(s,p,'concrete').filter(a=>!a.reason).length>=8);
   for(const [q,enemy] of s.ps.entries())if(!Rules.allied(s,p,q))assert(dist(v,enemy)>=3800)
  }
 }
});
test('cash, grid bounds, obstruction and ownership are enforced before charging',()=>{
 const s=newGame(),v=s.ps[0],at=plot(v,3,0),raw={x:at.x+25,y:at.y-24};
 assert.equal(Rules.concreteCost,10);
 assert.match(build(s,'plant',raw),/concrete first/);
 assert.match(pay(s,v),/already/);
 assert.match(pay(s,{x:-1,y:0}),/Outside/);
 assert.match(pay(s,plot(v,8,1)),/Beyond/);
 assert.match(pay(s,plot(v,-8,-2)),/Beyond/);
 s.ore.push({...plot(v,-6,0),amount:1});
 assert.match(pay(s,plot(v,-6,0)),/obstructed/);
 assert.equal(v.cash,5500);
 assert.equal(pay(s,raw),'');
 assert.deepEqual(slabAt(s,at),{...at,p:0});
 assert.match(pay(s,at),/already/);
 assert.equal(v.cash,5490);
 assert.match(build(s,'depot',at),/Power Station/);
 assert.match(build(s,'barracks',at),/Supply Depot/);
 assert.match(build(s,'factory',at),/Barracks/);
 assert.match(build(s,'pad',at),/Research Lab/);
 assert.match(build(s,'plant',at),/2×2 concrete/);
 assert.equal(action(s,0,Rules.siteOrder('plant',at)),'');
 const center=snap(at,'plant');
 assert.deepEqual(Rules.placement(s,0,'plant',plot(at,1,1)),center);
 assert.equal(build(s,'plant',center),'');
 const plant=s.es.at(-1);assert.equal(plant.x,center.x);assert.equal(plant.y,center.y);
 assert.equal(v.cash,4860);
 v.cash=9;assert.match(pay(s,plot(v,0,-3)),/credits/);assert.equal(v.cash,9);
});
test('trees, rocks and stocked caches block even the corner of a foundation',()=>{
 for(const key of ['trees','rocks','ore']){
  const s=newGame(),cell=plot(s.ps[0],4,0);
  s[key].push({x:cell.x+30,y:cell.y-30,r:32,amount:1});
  assert.match(pay(s,cell),/obstructed/);
  assert.equal(s.ps[0].cash,5500)
 }
});
test('only finished structures extend reach and a sold plot can be used again',()=>{
 const s=newGame(),v=s.ps[0],edge=plot(v,6.5,.5),next=plot(v,11.5,.5);
 s.trees=[]; // Isolate the range boundary from the trees outside the starting zone.
 const strip=(i,j)=>pay(s,{...plot(v,i,0),x2:plot(v,j,0).x});
 assert.equal(strip(3,5),'');
 assert.equal(action(s,0,Rules.siteOrder('plant',edge)),'');assert.match(pay(s,next),/Beyond/);
 assert.equal(build(s,'plant',edge),'');assert.match(pay(s,next),/Beyond/);
 tick(s,230);assert(has(s,0,'plant'));assert.equal(strip(8,10),'');
 assert.equal(action(s,0,Rules.siteOrder('plant',next)),'');
 assert.match(build(s,'plant',edge),/occupied/);
 assert.equal(action(s,0,{cmd:'sell',id:own(s,0).find(a=>a.k==='plant').id}),'');
 tick(s,1);assert.match(build(s,'plant',next),/Beyond/);
 const cash=v.cash;
 assert.equal(build(s,'plant',edge),'');assert.equal(v.cash,cash-Rules.B.plant.cost);
 assert.deepEqual(Rules.restore(JSON.parse(JSON.stringify(s))).foundations,s.foundations);
});
test('allied plots remain private even when construction ranges overlap',()=>{
 const s=newGame({mode:'online',coop:true,bots:1}),v=s.ps[0],at=plot(v,3,0);
 Object.assign(own(s,1)[0],plot(v,10,0));
 assert.equal(pay(s,at),'');
 for(const k of ['concrete','plant'])assert.match(allowed(s,1,k,at),/another base/);
 assert.match(action(s,1,{cmd:'concrete',...plot(v,-3,0)}),/Beyond/);
});
test('all difficulties establish power, logistics and vehicle production on the lowest budget',()=>{
 for(let difficulty=0;difficulty<=3;difficulty++){
  const s=init({difficulty,funds:3000,map:difficulty%3});tick(s,1400);
  for(const k of ['plant','depot','barracks','factory'])assert(has(s,1,k),difficulty+' '+k);
  assert(s.ps[1].collected>0);
  for(const e of own(s,1))if(Rules.B[e.k])for(const cell of Rules.square(e,Rules.span(e.k)))assert.equal(slabAt(s,cell)?.p,1)
 }
});
test('the Worker replays purchased concrete and building orders once on every client, rejecting old versions',async()=>{
 const env={DB:database()};
 async function call(body,status=200){
  const res=await worker.fetch(new Request('https://game.test/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({protocol:13,...body})}),env);
  assert.equal(res.status,status);return res.json()
 }
 for(const coop of [true,false]){
  const host=await call({op:'host',coop,bots:1}),{code,token}=host;
  await call({op:'join',code,protocol:12},409);
  const guest=await call({op:'join',code});
  await call({op:'launch',token,code});
  const cell={x:812,y:5012},pending=[{nonce:'tile',c:Rules.siteOrder('plant',cell)},{nonce:'plant',c:{cmd:'build',k:'plant',...cell}}];
  for(let i=0;i<2;i++)await call({op:'sync',token,code,pending});
  const states=[];
  for(const seat of [host,guest]){
   const r=await call({op:'sync',token:seat.token,code,after:0});
   assert.deepEqual(r.events.map(e=>e[3].cmd),['concrete','build']);
   assert.deepEqual(r.events[0][3],Rules.siteOrder('plant',cell));
   const s=init({...r,mode:'online',count:r.players.length});
   for(let i=1;i<=180;i++){
    for(const [,frame,p,c] of r.events)if(frame===i)assert.equal(action(s,p,c),'');
    step(s)
   }
   assert(has(s,0,'plant'));assert.equal(slabAt(s,snap(cell)).p,0);states.push(s)
  }
  assert.deepEqual(states[0],states[1]);
  const ids=states.map(s=>add(s,0,'tank').id);
  const changes=[{cmd:'threshold',value:57},{cmd:'auto',k:'defend',formation:2,ids:[ids[0]]},{cmd:'fire',value:0,ids:[ids[0]]}];
  changes.push({cmd:'research',k:'spotters'},{cmd:'research',k:'cargo'},{cmd:'abort',k:'cargo'});
  changes.push({cmd:'unitrepair',ids:[ids[0]],value:65},{cmd:'patrol',ids:[ids[0]],formation:4,x:1500,y:1400,x2:1830,y2:1420,points:[{x:2000,y:1800}]});
  states.forEach(state=>state.ps[0].tp=2);
  const pendingOrders=changes.map((c,i)=>({nonce:'order-'+i,c}));
  await call({op:'sync',token,code,pending:pendingOrders});
  for(const [i,seat] of [host,guest].entries()){
   const r=await call({op:'sync',token:seat.token,code,after:0}),s=states[i];
   const received=r.events.slice(2).map(event=>event[3]);assert.deepEqual(received,changes);
   for(const c of received)assert.equal(action(s,0,c),'');
   tick(s,25);assert.equal(s.ps[0].repairAt,57);
   assert.deepEqual(Rules.researchPlan(s.ps[0]),['spotters']);assert.equal(s.ps[0].tp,1);
   const tank=Rules.living(s,ids[i]);assert.equal(tank.auto,'patrol');assert.equal(tank.duty.points.length,3);assert.equal(tank.repairAt,65);assert.equal(tank.fireAtWill,false)
  }
  assert.deepEqual(states[0],states[1])
 }
});
test('drag in either direction, skip old pavement and obstructions, charge once or decline the whole purchase',()=>{
 const s=newGame(),v=s.ps[0],lo=plot(v,2,-1),hi=plot(v,4,0),blocked=plot(v,4,-1);
 s.rocks.push({...blocked,r:16});
 const drag=(a,b)=>({cmd:'concrete',...a,x2:b.x,y2:b.y});
 const order=drag(lo,hi),preview=Rules.pourPlan(s,0,order);
 assert.deepEqual(preview,Rules.pourPlan(s,0,drag(hi,lo)));
 assert.deepEqual([preview.w,preview.h,preview.tiles.length,preview.cost],[3,2,3,30]);
 assert.deepEqual(preview.blocked,[blocked]);
 v.cash=29;
 assert.match(action(s,0,order),/credits/);
 assert.equal(v.cash,29);assert.equal(s.foundations.length,50);
 v.cash=30;
 assert.equal(action(s,0,order),'');assert.equal(v.cash,0);
 assert.equal(s.foundations.length,53);assert.equal(slabAt(s,blocked),undefined);
 assert.match(action(s,0,order),/already/);
 assert.match(action(s,0,drag(lo,plot(v,30,1))),/24/);
 assert.equal(s.foundations.length,53)
});
test('pre-0.8 saves keep their HQ and paid concrete without repeated expansion',()=>{
 const s=newGame(),v=s.ps[0],a=plot(v,0,-4);
 delete s.tileSize;
 s.foundations=[...s.ps.map(({x,y},p)=>({x,y,p})),{...a,p:0}];
 const old=structuredClone(s.es);
 Rules.restore(s);
 assert.equal(s.tileSize,56);assert.deepEqual(s.es,old);
 assert.equal(s.foundations.length,62); // Four cells already belong to the HQ perimeter.
 for(const tile of Rules.square(v,5))assert.equal(slabAt(s,tile)?.p,0);
 assert.equal(allowed(s,0,'plant',a),'');
 const converted=structuredClone(s);
 Rules.restore(s);assert.deepEqual(s,converted)
});
test('a completed building leaves the next row of tiles available for expansion',()=>{
 const s=newGame(),v=s.ps[0],a=plot(v,3.5,-.5),b=plot(v,5.5,-.5);
 assert.equal(action(s,0,Rules.siteOrder('plant',a)),'');
 assert.equal(build(s,'plant',a),'');tick(s,200);assert(has(s,0,'plant'));
 const adjacent=Rules.siteOrder('plant',b);
 assert.equal(Rules.pourPlan(s,0,adjacent).tiles.length,4);
 assert.equal(action(s,0,adjacent),'');
 Object.assign(own(s,0).find(e=>e.k==='rig'),plot(v,1,2));
 assert.equal(allowed(s,0,'plant',b),'');
 assert.match(allowed(s,0,'plant',plot(a,1,0)),/occupied/)
});

test('only an owned edge connects a strip, independent of drag direction',()=>{
 const s=newGame(),v=s.ps[0];
 s.rocks=[];s.trees=[];s.ore=[];
 const a=plot(v,3,0),b=plot(v,6,0),order={...b,x2:a.x};
 for(const cell of [plot(v,3,3),plot(v,4,0),b]){
  assert.match(pay(s,cell),/edge/);
  assert(!Rules.planGrid(s,0,'concrete').some(t=>t.x===cell.x&&t.y===cell.y))
 }
 const full=Rules.pourPlan(s,0,order);
 assert.equal(full.tiles.length,4);assert.equal(full.cost,40);
 const gap=plot(v,4,0);
 s.rocks.push({...gap,r:15});
 const preview=Rules.pourPlan(s,0,order);
 assert.deepEqual(preview.tiles,[a]);assert.equal(preview.blocked.length,3);
 assert.equal(pay(s,order),'');assert.equal(v.cash,5490);assert(!slabAt(s,b));
 s.rocks=[];s.foundations.push({...gap,p:1});
 assert.match(pay(s,plot(v,5,0)),/edge/);
 assert.equal(v.cash,5490)
});
test('a remote resource permits a new pad and a working outpost, while keeping the supply clear',()=>{
 const s=newGame(),o={x:1568,y:1568,amount:900};
 s.rocks=[];s.trees=[];s.ore=[o];
 const pad=plot(o,2.5,.5),edge=plot(o,2,0),neighbor=plot(o,3,0);
 assert.match(pay(s,o),/obstructed/);
 assert.match(pay(s,neighbor),/edge/);
 assert(Rules.planGrid(s,0,'concrete').some(a=>!a.reason&&a.x===edge.x&&a.y===edge.y));
 const order=Rules.siteOrder('plant',pad);
 assert.equal(action(s,0,order),'');assert.equal(s.ps[0].cash,5460);
 assert.equal(build(s,'plant',pad),'');
 tick(s,760);assert(has(s,0,'plant'));
 o.amount=0;
 assert.equal(pay(s,plot(o,1,0)),'');assert.equal(pay(s,o),'');
 assert.match(pay(s,plot(o,-2,0)),/edge/)
});
