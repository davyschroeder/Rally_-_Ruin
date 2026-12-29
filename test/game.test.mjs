import {add,developed} from './fixtures.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';
import {database} from '../server.mjs';
import {serve} from '../worker/index.js';
const {init,action,step,has,own,tech,dist,mid}=Rules;
function play(s,n){for(let i=0;i<n;i++)step(s)}
const two=[{name:'Amber',f:0},{name:'Blue',f:1}];
test('collect, construct across the base, train, rally, save, resume',()=>{
 const s=init({players:two});
 for(const [k,i,j] of [['plant',.5,3.5],['depot',-3.5,1.5],['barracks',3.5,.5],['factory',6,0]]){
  const cell=Rules.plot(s.ps[0],i,j);
  assert.equal(action(s,0,Rules.siteOrder(k,cell)),'');
  assert.equal(action(s,0,{cmd:'build',k,...cell}),'');
  assert.equal(action(s,0,{cmd:'build',k,...cell}),'Plot occupied');
  play(s,260);assert(has(s,0,k))
 }
 assert(s.ps[0].collected>400);
 assert.equal(action(s,0,{cmd:'build',k:'tower',x:620,y:2180}),'Invalid order');
 assert.equal(action(s,0,{cmd:'build',k:'plant',x:784,y:4816}),'Plot occupied');
 const fac=own(s,0).find(a=>a.k==='factory');
 const rally={x:1240,y:4150};
 action(s,0,{cmd:'rally',id:fac.id,...rally});
 assert.equal(action(s,0,{cmd:'train',id:fac.id,k:'tank'}),'');
 play(s,30);const clone=JSON.parse(JSON.stringify(s));
 play(s,215);play(clone,215);
 assert.equal(JSON.stringify(s),JSON.stringify(clone));
 assert(dist(own(s,0).filter(a=>a.k==='tank').at(-1),rally)<80);
});
test('research costs, queue refunds, unlocks and low power',()=>{
 const s=developed({players:two,funds:25000,mission:4});
 const fac=own(s,0).find(e=>e.k==='factory'),v=s.ps[0];
 v.tp=Object.values(tech).reduce((sum,t)=>sum+t[1],0);
 assert.match(action(s,0,{cmd:'train',id:fac.id,k:'siege'}),/Requires/);
 assert.equal(action(s,0,{cmd:'research',k:'over'}),'Previous technology required');
 for(const k of Object.keys(tech)){
 if(Rules.researchState(v,k,true)==='faction')continue;
 assert.equal(action(s,0,{cmd:'research',k}),'');
 play(s,tech[k][2]*10+1);assert(v.tech[k]);
 }
 const before=v.cash;
 assert.equal(action(s,0,{cmd:'train',id:fac.id,k:'siege'}),'');
 action(s,0,{cmd:'cancel',id:fac.id});assert.equal(before,v.cash);
 for(const a of own(s,0))if(a.k==='plant')action(s,0,{cmd:'sell',id:a.id});
 play(s,2);assert(v.low)
});
test('campaign endings, elimination and timed objectives',()=>{
 for(let i=0;i<5;i++){
 const s=init({mission:i,players:two});
 if(i===1){s.factoryAt=310;s.t=2709}
 else if(i===2)s.ps[0].collected=12000;
 else if(i===3){s.hold=749;add(s,0,'tank',mid.x,mid.y)}
 else own(s,1).find(a=>a.k==='hq').hp=0;
 step(s);assert.equal(s.winner,0)
 }
 const s=init({players:two});action(s,0,{cmd:'surrender'});step(s);assert.equal(s.winner,1)
});
test('attack-move crosses the map and resolves combat',()=>{
 const s=init({players:two});
 add(s,0,'tank');
 const ids=own(s,0).filter(a=>Rules.U[a.k]?.dmg).map(a=>a.id);
 action(s,0,{cmd:'move',ids,attack:true,x:s.ps[1].x,y:s.ps[1].y});
 play(s,1300);
 assert(s.ps[0].kills+s.ps[1].kills>0);
});
test('four players, authentication, host authority, duplicate orders, capacity and replays',async()=>{
 const DB=database();
 async function call(data,status=200){
 const req=new Request('http://game/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
 const r=await serve(req,{DB},()=>null);const value=await r.json();assert.equal(r.status,status,JSON.stringify(value));return value
 }
 const host=await call({op:'host',name:'A',map:1});
 const {code}=host;assert.match(code,/^[A-Z0-9]{5}$/);
 await call({op:'launch',code,token:host.token},400);
 const joins=await Promise.all(['B','C','D'].map(name=>call({op:'join',code,name})));
 assert.deepEqual(joins.map(x=>x.p).sort(),[1,2,3]);
 await call({op:'join',code,name:'E'},400);
 await call({op:'sync',code,token:'missing'},403);
 await call({op:'launch',code,token:joins[0].token},400);
 await call({op:'launch',code,token:host.token});
 await call({op:'join',code,name:'E'},400);
 for(const a of [host,...joins]){
 const pending=[{nonce:'test',c:{cmd:'research',k:'cargo'}}];
 if(a===host)pending.push({nonce:'drive',c:{cmd:'move',ids:[7,8,9,10],formation:3,x:1300,y:1520}});
 await call({op:'sync',token:a.token,code,pending});await call({op:'sync',token:a.token,code,pending})
 }
 const hashes=[];
 for(const a of [host,...joins]){
 const {events,players,map}=await call({op:'sync',token:a.token,code});
 assert.equal(events.length,5);
 assert.equal(events.find(event=>event[3].cmd==='move')[3].formation,3);
 assert(!players.some(x=>x.token));assert.equal(map,1);
 const s=init({players,count:4,map});for(let i=1;i<=180;i++){
 for(const [,frame,p,c] of events)if(frame===i)action(s,p,c);step(s)
 }
 assert(s.ps.every(v=>v.tech.cargo));hashes.push(JSON.stringify(s))
 }
 assert.equal(new Set(hashes).size,1);
 await call({op:'leave',code,token:host.token});
 const sync=await call({op:'sync',code,token:joins[0].token});
 assert.equal(sync.events.at(-1)[3].cmd,'surrender');
});
test('a seat opens when a guest leaves the lobby',async()=>{
 const DB=database();
 const call=async body=>(await serve(new Request('http://game/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}),{DB})).json();
 const {code,token}=await call({op:'host'});
 const b=await call({op:'join',code});await call({op:'leave',code,token:b.token});
 assert.equal((await call({op:'sync',code,token})).players.length,1)
});
test('support targets require rank, recharge and expire',()=>{
 const s=init({players:two});
 assert.equal(Rules.seen(s,0,s.ps[1]),false);
 assert.equal(action(s,0,{cmd:'support',k:'scan',x:s.ps[1].x,y:s.ps[1].y}),'');
 assert.equal(Rules.seen(s,0,s.ps[1]),true);
 assert.match(action(s,0,{cmd:'support',k:'scan',x:s.ps[1].x,y:s.ps[1].y}),/recharging/);
 assert.match(action(s,0,{cmd:'support',k:'reserve'}),/eliminations/);
 play(s,181);assert.equal(Rules.seen(s,0,s.ps[1]),false);
 s.ps[0].kills=5;const t=add(s,0,'tank');t.hp=12;
 assert.equal(action(s,0,{cmd:'support',k:'field',x:t.x,y:t.y}),'');assert(t.hp>12);
 assert.equal(action(s,0,{cmd:'support',k:'reserve'}),'');
});
test('all map and AI configurations sustain valid state',()=>{
 for(let map=0;map<3;map++){
 const s=init({map,count:4,difficulty:map});
 play(s,1120);
 assert(s.ps.slice(1).every(v=>!v.waves));
 add(s,0,'factory');play(s,1000);
 assert(s.ps.slice(1).some(v=>v.waves>0));
 assert(s.es.every(a=>a.x>0&&a.y>0&&a.x<Rules.size&&a.y<Rules.size&&a.hp>0));
 assert(s.ps.every(v=>Number.isFinite(v.cash)&&v.cash>=0))
 }
});
test('research spends and refunds only TP, including with zero credits',()=>{
 const s=init({players:two,funds:0}),v=s.ps[0];
 assert.equal(v.tp,1);
 assert.equal(action(s,0,{cmd:'research',k:'cargo'}),'');
 assert.equal(v.tp,0);assert.equal(v.cash,0);
 assert.equal(action(s,0,{cmd:'abort'}),'');
 assert.equal(v.tp,1);assert.equal(v.cash,0);
 action(s,0,{cmd:'research',k:'cargo'});play(s,90);
 assert(v.tech.cargo);v.cash=90000;
 assert.equal(action(s,0,{cmd:'research',k:'plates'}),'Requires 1 TP');
 assert.equal(v.cash,90000);assert.equal(v.tp,0);
 play(s,509);assert.equal(v.tp,0);step(s);assert.equal(v.tp,1)
});
test('a powered lab doubles passive income and preserves progress across outages',()=>{
 const s=developed({players:two,mission:4}),v=s.ps[0];
 play(s,299);assert.equal(v.tp,1);step(s);assert.equal(v.tp,2);
 play(s,40);assert.equal(v.tpTicks,80);
 for(const a of own(s,0))if(a.k==='plant')action(s,0,{cmd:'sell',id:a.id});
 play(s,519);assert(v.low);assert.equal(v.tpTicks,599);step(s);assert.equal(v.tp,3)
});
test('legacy saves migrate once and retain completed and active research',()=>{
 const s=init({players:two}),v=s.ps[0];
 delete v.tp;delete v.tpTicks;s.t=1830;v.cash=76;v.tech.cargo=true;v.research={k:'plates',left:5};
 Rules.restore(s);assert.equal(v.tp,2);assert.equal(v.cash,776);assert.equal(v.tpTicks,30);
 Rules.restore(s);assert.equal(v.cash,776);play(s,5);assert(v.tech.plates)
});
test('tank shots, promotions, impact rank and elimination awards',()=>{
 const s=init({players:two}),v=s.ps[0];
 const tank=add(s,0,'tank');
 for(let i=0;i<6;i++)add(s,1,'team',4560+i*50,980);
 const targets=own(s,1).filter(a=>Rules.U[a.k]);
 s.es=s.es.filter(a=>a.k==='hq'||a===tank||a.p===1);
 for(let i=0;i<7;i++){
  const target=targets[i];Object.assign(target,{x:tank.x+120,y:tank.y,hp:1});
  tank.cd=0;step(s);
  const event=k=>s.fx.find(f=>f.t===s.t&&f.kind===k);
  assert.equal(event('shot').rank,Math.floor(i/2));
  assert.equal(event('blast').rank,Math.floor(i/2));
  assert.equal(event('shot').lethal,true);
  assert.equal(tank.level,Math.floor((i+1)/2));
  assert.equal(v.tp,1+Math.floor((i+1)/3));
  assert.equal(!!event('promote'),i%2===1)
 }
 tank.hp=0;step(s);
 assert(s.fx.some(f=>f.source===tank.id&&f.kind==='blast'&&f.rank===0))
});
test('only the firing tank contributes rank to a hit or the single lethal burst',()=>{
 for(const [kind,level,expected] of [['tank',0,0],['tank',1,1],['tank',2,2],['tank',3,3],['siege',3,0],['lancer',3,0]]){
  const s=init({players:two});
  const shooter=add(s,0,kind,2450,2500),target=add(s,1,'tank',2600,2500);
  Object.assign(shooter,{level,kills:level*2});
  Object.assign(target,{level:3,kills:6,fireAtWill:false});
  step(s);
  const hits=()=>s.fx.filter(f=>f.t===s.t&&f.kind==='shot'&&f.source===shooter.id);
  assert.equal(hits().length,1,kind);
  assert.equal(hits()[0].lethal,false);
  assert.equal(hits()[0].rank,expected);
  assert.ok(!s.fx.some(f=>f.kind==='blast'));
  target.hp=1;shooter.cd=0;step(s);
  assert.equal(hits()[0].lethal,true);
  assert.equal(hits()[0].rank,expected);
  const bursts=s.fx.filter(f=>f.kind==='blast'&&f.source===target.id);
  assert.equal(bursts.length,1);
  assert.equal(bursts[0].rank,expected,kind+' vs Ace')
 }
});
test('impact radius, duration and debris increase independently of the audio mixer',async()=>{
 await import('../explosions.js');
 const profiles=globalThis.Explosions.profiles;
 assert.equal(profiles.length,4);
 for(let i=1;i<profiles.length;i++)for(const key of ['radius','life','sparks','fragments','puffs']){
  assert(profiles[i][key]>profiles[i-1][key])
 }
 const {readFileSync}=await import('node:fs');
 assert.doesNotMatch(readFileSync('audio.js','utf8'),/\.(rank|level)\b/);
 await import('../assets/soundbank.js');
 let previous=0;
 for(const [offset,len] of Object.values(globalThis.RRBank.spans)){
  assert(offset>previous&&len>0);previous=offset+len
 }
 assert.equal(Object.keys(globalThis.RRBank.spans).length,22)
});

function checkSegment(a,b,o,clearance){
 const dx=b.x-a.x,dy=b.y-a.y,den=dx*dx+dy*dy||1;
 const t=Math.max(0,Math.min(1,((o.x-a.x)*dx+(o.y-a.y)*dy)/den));
 assert((a.x+dx*t-o.x)**2+(a.y+dy*t-o.y)**2>=clearance**2-.001,
  'Ground footprint crossed an obstacle at '+o.x+', '+o.y)
}
function testLane(){
 const s=init({players:two,fog:false});
 const tank=add(s,0,'tank');
 s.es=s.es.filter(a=>a.k==='hq'||a===tank);
 s.rocks=[];s.trees=[];s.ore=[];
 Object.assign(tank,{x:825,y:1400,dir:Math.PI});
 return {s,tank}
}
test('vehicles turn in place, accelerate and brake without crossing scenery',()=>{
 const {s,tank}=testLane();
 const to={x:2000,y:1400};
 s.rocks.push({x:1100,y:1400,r:66});
 s.trees.push({x:1400,y:1400,w:110,r:36});
 s.ore.push({x:1690,y:1400,amount:500});
 const obs=Rules.obstacles(s);
 action(s,0,{cmd:'move',ids:[tank.id],...to});
 const moving=[];
 for(let i=0;i<240&&tank.dest;i++){
  const prev={x:tank.x,y:tank.y,dir:tank.dir};step(s);
  for(const o of obs)checkSegment(prev,tank,o,o.r+Rules.footprint(tank));
  const delta=Math.abs(Rules.turnDelta(prev.dir,tank.dir));
  assert(delta<=.31501);
  if(!i){assert(!tank.moving);assert(delta>.25)}
  if(tank.moving)moving.push(dist(prev,tank))
 }
 assert(dist(tank,to)<=4);
 assert(moving[0]<moving[3]&&moving.at(-1)<8.3);
 assert(!tank.moving&&!tank.dest)
});
test('a blocked destination resolves to free ground and a sealed wall stays solid',()=>{
 const {s,tank}=testLane();
 const rock={x:1190,y:1400,r:95};s.rocks.push(rock);
 action(s,0,{cmd:'move',ids:[tank.id],...rock});
 play(s,85);
 assert(!tank.dest);assert(dist(rock,tank)>=rock.r+Rules.footprint(tank));
 assert(dist(rock,tank)<160);
 for(let y=0;y<=Rules.size;y+=100)s.rocks.push({x:1450,y,r:62});
 action(s,0,{cmd:'move',ids:[tank.id],x:1760,y:1400});
 play(s,175);assert(tank.x<1400);
 action(s,0,{cmd:'stop',ids:[tank.id]});
 assert(!tank.dest&&!tank.path)
});
test('new construction forces a safe detour and cannot be placed on a unit',()=>{
 const s=init({players:two,fog:false});
 const tank=add(s,0,'tank');
 Object.assign(tank,{x:1008,y:1456,dir:0});
 Object.assign(s.es[0],{x:1232,y:1680});
 s.foundations=Rules.square(s.es[0],5).map(a=>({...a,p:0}));
 for(let x=1008;x<=1512;x+=56)s.foundations.push({x,y:1512,p:0});
 s.rocks=[];s.trees=[];s.ore=[];
 const to={x:1790,y:1456};
 action(s,0,{cmd:'move',ids:[tank.id],...to});play(s,8);
 assert.equal(action(s,0,Rules.siteOrder('plant',tank)),'');
 assert.equal(Rules.allowed(s,0,'plant',tank),'Unit in construction area');
 assert.equal(action(s,0,Rules.siteOrder('plant',{x:1456,y:1456})),'');
 assert.equal(action(s,0,{cmd:'build',k:'plant',x:1456,y:1456}),'');
 const plant=s.es.at(-1);
 const r=Rules.footprint(plant)+Rules.footprint(tank);
 for(let i=0;i<170&&tank.dest;i++){
  const prev={x:tank.x,y:tank.y};step(s);checkSegment(prev,tank,plant,r)
 }
 assert(dist(tank,to)<4)
});
test('all five formations pass the base and cross each map with separate slots',()=>{
 for(let map=0;map<3;map++)for(let formation=0;formation<Rules.formations.length;formation++){
  const s=developed({map,players:two,mission:4});
  const group=own(s,0).filter(a=>Rules.U[a.k]?.dmg);
  const obs=Rules.obstacles(s);
  for(const [x,y] of [[440,4400],[1800,3110],[3810,2530],[1710,3800],[490,5250]]){
   action(s,0,{cmd:'move',ids:group.map(a=>a.id),x,y,formation});
   const slots=group.map(a=>a.dest);
   assert.equal(new Set(slots.map(p=>p.x+','+p.y)).size,group.length);
   for(let i=0;i<700&&group.some(a=>a.dest);i++){
    const prev=group.map(a=>({x:a.x,y:a.y}));step(s);
    for(const [j,a] of group.entries()){
     const r=Rules.footprint(a);
     for(const o of obs)if(Math.abs(a.x-o.x)<r+o.r+25&&Math.abs(a.y-o.y)<r+o.r+25)
      checkSegment(prev[j],a,o,r+o.r);
     for(const b of group)if(a!==b)assert(dist(a,b)>=r+Rules.footprint(b)-.001)
    }
   }
   for(const [i,a] of group.entries()){
    assert(!a.dest,'Unit still in transit on '+map+' / '+formation);
    assert(dist(a,slots[i])<Rules.footprint(a)*4+26)
   }
  }
 }
});
test('migrating an old map clears obsolete paths and routed games resume exactly',()=>{
 const s=init({players:two});
 delete s.trees;delete s.terrainVersion;
 const tank=add(s,0,'tank');
 tank.path=[{x:0,y:0}];Object.assign(tank,s.rocks[1]);
 Rules.restore(s);assert(s.trees.length>0);assert(!tank.path);
 assert(dist(tank,s.rocks[1])>=Rules.footprint(tank)+s.rocks[1].r);
 action(s,0,{cmd:'move',ids:[tank.id],x:585,y:2570});play(s,30);
 const clone=Rules.restore(JSON.parse(JSON.stringify(s)));
 play(clone,170);play(s,170);assert.equal(JSON.stringify(s),JSON.stringify(clone))
});
test('large tank formations find parking around a crowded rock cluster',()=>{
 for(let map=0;map<3;map++)for(let formation=0;formation<Rules.formations.length;formation++){
  const s=init({players:two,map}),tank=add(s,0,'tank');
  s.es=s.es.filter(a=>a.k==='hq');
  const group=[],obs=Rules.obstacles(s);
  for(let i=0;i<12;i++){
   const unit={...tank,id:s.seq++,x:500+80*(i%4),y:4430-80*Math.floor(i/4)};
   if(obs.every(o=>dist(o,unit)>34+o.r)){group.push(unit);s.es.push(unit)}
  }
  assert(group.length>=10);
  action(s,0,{cmd:'move',ids:group.map(e=>e.id),x:s.rocks[1].x,y:s.rocks[1].y,formation});
  const targets=group.map(e=>e.dest);
  while(s.t<1030&&group.some(a=>a.dest)){
   step(s);
   for(const a of group)for(const b of group)if(a.id<b.id)assert(dist(a,b)>=2*Rules.footprint(a)-.001)
  }
  group.forEach((a,i)=>{assert(!a.dest);assert(dist(a,targets[i])<160)})
 }
});

test('a CPU sends at least six local fighters at a common pace and keeps a garrison',()=>{
 for(let difficulty=0;difficulty<4;difficulty++){
  const s=init({difficulty}),v=s.ps[1];s.t=Rules.levels[difficulty].grace;s.factoryAt=1;
  const local=()=>own(s,1).filter(e=>Rules.U[e.k]?.dmg&&dist(e,v)<640);
  const reserve=difficulty>=2?3:2;
  for(const [i,k] of ['team','tank','rover','tank','lancer','team','team','rover'].entries()){
   if(local().length===reserve+5)break;
   add(s,1,k,v.x-270-(i%2)*100,v.y-250+Math.floor(i/2)*100)
  }
  const distant=add(s,1,'tank',v.x-1200,v.y);
  step(s);assert.equal(v.waves,0);assert(local().every(e=>!e.dest));
  add(s,1,'rover',v.x-350,v.y+220);step(s);
  assert.equal(v.waves,1);assert(!distant.dest);
  const sent=local().filter(e=>e.dest),guards=local().filter(e=>!e.dest);
  assert.equal(sent.length,6);assert.equal(guards.length,reserve);
  assert(guards.some(e=>e.k==='lancer'));
  assert(sent.every(e=>e.attack&&e.pace>0&&e.pace===sent[0].pace))
 }
});
test('four continuous ridges per map block building and force a detour without trapping ground units',()=>{
 const layouts=new Set();
 for(let map=0;map<3;map++){
  const s=init({players:two,map,fog:false}),walls=s.rocks.filter(a=>a.ridge);
  layouts.add(JSON.stringify(walls));
  for(let ridge=1;ridge<=4;ridge++){
   const line=walls.filter(a=>a.ridge===ridge);
   assert(dist(line[0],line.at(-1))>850);
   for(const [j,a] of line.entries()){
    if(j)assert(dist(a,line[j-1])<66);
    for(const o of s.ore)assert(dist(a,o)>a.r+56);
    for(const v of s.ps)assert(dist(a,v)>a.r+400)
   }
  }
  const line=walls.filter(a=>a.ridge===1),i=Math.floor(line.length/2),a=line[i],b=line[i+1];
  s.rocks=line;s.trees=[];s.ore=[];
  const point=Rules.snap(a);Object.assign(s.es[0],Rules.plot(point,0,5));
  assert.match(Rules.allowed(s,0,'concrete',point),/obstructed/);
  Object.assign(s.es[0],{x:s.ps[0].x,y:s.ps[0].y});
  const x=(a.y-b.y)*280/dist(a,b),y=(b.x-a.x)*280/dist(a,b);
  const tank=add(s,0,'tank',a.x+x,a.y+y),to={x:Math.round(a.x-x),y:Math.round(a.y-y)};
  assert.equal(action(s,0,{cmd:'move',ids:[tank.id],...to}),'');
  for(let t=0;t<900&&tank.dest;t++){
   const prev={x:tank.x,y:tank.y};step(s);
   for(const rock of line)checkSegment(prev,tank,rock,rock.r+Rules.footprint(tank))
  }
  assert(dist(tank,to)<4,'map '+map)
 }
 assert.equal(layouts.size,3)
});

test('roads have clear shoulders across all maps, player counts and co-op layouts',()=>{
 const roster=n=>Array.from({length:n},(_,i)=>({name:'C'+i,f:i%3}));
 for(let map=0;map<3;map++)for(let n=2;n<=4;n++){
  for(const options of [{count:n},{mode:'campaign',count:n},{mode:'online',players:roster(n),count:n},
   ...[1,2].map(bots=>({mode:'online',players:roster(n),coop:true,bots}))]){
   const s=init({...options,map}),obs=Rules.obstacles(s),roads=Rules.roads(s);
   assert(roads.length>=3);assert(roads[0].path.some(t=>dist(t,mid)===0));
   for(const [i,{path,width}] of roads.entries()){
    if(i)assert(roads[0].path.some(t=>!dist(t,path[0])));
    for(let j=1;j<path.length;j++){
     assert(dist(path[j-1],path[j])<60);
     for(const a of obs){
      const clearance=a.r+width/2+Rules.footprint({k:'tank'});
      if(Math.abs(path[j].x-a.x)<clearance+60&&Math.abs(path[j].y-a.y)<clearance+60)
       checkSegment(path[j-1],path[j],a,clearance)
     }
    }
   }
  }
 }
 const old=init();delete old.roadLayout;
 assert.deepEqual(Rules.roads(Rules.restore(old)),[]);
 assert.deepEqual(Rules.roads(init({mode:'tutorial'})),[])
});
test('a tank can traverse every highway and fork through the terrain',()=>{
 for(let map=0;map<3;map++){
  const s=init({map,players:two});
  for(const {path} of Rules.roads(s)){
   const pts=path.filter(a=>Math.min(a.x,a.y,Rules.size-a.x,Rules.size-a.y)>80);
   const tank=add(s,0,'tank',pts[0].x,pts[0].y);
   for(let j=0;j<pts.length-1;){
    j=Math.min(j+6,pts.length-1);
    const pt=pts[j];
    assert.equal(action(s,0,{cmd:'move',ids:[tank.id],...pt}),'');
    for(let t=0;t<80&&tank.dest;t++)step(s);
    assert(dist(tank,pt)<4,'blocked route on '+Rules.maps[map]+' at '+pt.x+', '+pt.y)
   }
   s.es=s.es.filter(a=>a!==tank)
  }
 }
});
test('idle units intercept a threat to a hauler, return to their post and obey a new order',()=>{
 const s=init({players:two}),v=s.ps[0];
 s.trees=[];s.rocks=[];s.ore=[];
 const truck=add(s,0,'hauler',v.x+1200,v.y),post={x:truck.x-260,y:truck.y};
 const guard=add(s,0,'rover',post.x,post.y),foe=add(s,1,'tank',truck.x+260,truck.y);
 step(s);assert(guard.guard&&guard.dest);assert.equal(guard.attack,true);
 const copy=Rules.restore(structuredClone(s));
 play(s,22);play(copy,22);assert.deepEqual(s,copy);assert(guard.x>post.x+100);
 s.es=s.es.filter(a=>a!==foe);play(s,100);
 assert(!guard.dest&&!guard.guard);assert(dist(guard,post)<4);
 s.es.push(foe);play(s,6);assert(guard.guard);
 const to={x:post.x-170,y:post.y-100};
 action(s,0,{cmd:'move',ids:[guard.id],...to});play(s,6);
 assert(!guard.guard);assert.deepEqual(guard.dest,to);
 action(s,0,{cmd:'stop',ids:[guard.id]});play(s,56);
 assert(!guard.guard&&!guard.dest)
});
test('a raid postpones a CPU wave and the constructor repairs a damaged headquarters',()=>{
 const s=init({difficulty:1}),v=s.ps[1],hq=own(s,1)[0],rig=own(s,1)[1];
 for(let i=0;i<8;i++)add(s,1,'team',v.x-220,v.y-190+i*54);
 const foe=add(s,0,'tank',v.x-432,v.y);
 s.t=Rules.levels[1].grace;s.factoryAt=1;hq.hp-=710;step(s);
 assert.equal(v.waves,0);assert(v.alert>s.t);
 assert(own(s,1).some(e=>e.guard&&e.dest));
 s.es=s.es.filter(a=>a!==foe);
 play(s,29);assert.equal(rig.task,hq.id);assert.equal(v.waves,0);
 play(s,80);assert(hq.hp>hq.max-710);assert(v.waves>0)
});
test('a lone scout draws only the closest guards, and aircraft only draw capable units',()=>{
 for(const kind of ['rover','wing']){
  const s=init({players:two}),v=s.ps[0];
  const guards=['tank','rover','lancer','team','team','team'].map((k,i)=>add(s,0,k,v.x+145-i*60,v.y-175));
  add(s,1,kind,v.x+422,v.y-175);step(s);
  const moving=guards.filter(e=>e.guard);
  assert.equal(moving.length,3);assert.equal(moving[0].k,kind==='wing'?'rover':'tank');
  assert(!guards.at(-1).dest)
 }
});
test('a CPU rebuilds its local defense while still launching full attacks',()=>{
 for(const difficulty of [1,2,3]){
  const s=init({difficulty}),v=s.ps[1];
  add(s,0,'factory');
  while(s.t<1800&&s.winner===null){
   const before=v.waves;
   step(s);
   if(v.waves>before){
    const army=own(s,1).filter(e=>Rules.U[e.k]?.dmg&&dist(e,v)<660);
    assert(army.filter(e=>e.dest&&e.attack).length>=6);
    assert(army.filter(e=>!e.dest).length>=(difficulty===1?2:3))
   }
  }
  assert(v.waves>0);
  assert.equal(own(s,1).filter(e=>e.k==='sentry'&&!e.build).length,2);
  assert(!v.low)
 }
});
