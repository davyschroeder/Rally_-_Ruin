import {add} from './fixtures.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';
import {database} from '../server.mjs';
import worker from '../worker/cloudflare.js';
const {levels,init,step,action,own,allied,seen,footprint,B,U,dist,obstacles,tint}=Rules;
const roster=n=>Array.from({length:n},(_,i)=>({name:'User '+i,f:i%3}));
const coop=(n=2,bots=2,difficulty=1,map=0)=>init({players:roster(n),mode:'online',coop:true,bots,difficulty,map});
const play=(s,n)=>{for(let i=0;i<n;i++)step(s)};
const by=(s,p,k)=>own(s,p).find(a=>a.k===k);

test('all co-op layouts offer valid spawns, distinct colors, functioning haulers and CPUs',()=>{
 for(let map=0;map<3;map++)for(let n=2;n<=4;n++)for(const bots of [1,2]){
  const s=coop(n,bots,3,map),obs=obstacles(s);
  assert.equal(s.ps.length,n+bots);
  assert.equal(new Set(s.ps.map((v,i)=>tint(s,i))).size,n+bots);
  for(const a of s.es){
   assert.ok(a.x>=40&&a.y>=40&&a.x<=Rules.size-40&&a.y<=Rules.size-40);
   assert.ok(!obs.some(b=>(!B[a.k]||dist(a,b)>0)&&dist(a,b)<footprint(a)+b.r-.01),[map,n,bots,a.k,a.p].join(' '))
  }
  play(s,680);
  assert.ok(s.ps.every((v,p)=>v.ai===(p>=n)&&(v.ai?v.collected>0:v.collected===0)),JSON.stringify({map,n,bots,collected:s.ps.map(v=>v.collected)}));
  assert.ok(s.ps.slice(n).every(v=>!v.waves));
  add(s,n-1,'factory');
  play(s,410);
  assert.ok(s.ps.slice(n).every(v=>v.waves>0));
  assert.equal(s.winner,null)
 }
});
test('allies share scans and vision, keep ownership and can repair each other',()=>{
 const s=coop(),mate=add(s,1,'tank'),rig=by(s,0,'rig'),allyHQ=by(s,1,'hq'),enemy=by(s,2,'hq');
 assert.equal(seen(s,0,allyHQ),true);
 assert.equal(seen(s,0,enemy),false);
 assert.equal(action(s,1,{cmd:'support',k:'scan',x:enemy.x,y:enemy.y}),'');
 assert.equal(seen(s,0,enemy),true);
 assert.equal(s.ps[0].cool.scan,undefined);
 action(s,0,{cmd:'move',ids:[mate.id],x:900,y:1400});
 assert.ok(!mate.dest);
 assert.ok(action(s,0,{cmd:'sell',id:add(s,1,'depot',allyHQ.x-224,allyHQ.y).id}));
 allyHQ.hp-=120;Object.assign(rig,{x:allyHQ.x+132,y:allyHQ.y});
 action(s,0,{cmd:'move',ids:[rig.id],target:allyHQ.id,x:allyHQ.x,y:allyHQ.y});
 assert.equal(rig.task,allyHQ.id);
 play(s,185);assert.equal(allyHQ.hp,allyHQ.max);assert.equal(seen(s,0,enemy),false)
});
test('allies are immune to manual targeting, auto attacks and splash damage',()=>{
 const s=coop(),tank=add(s,0,'tank'),ally=add(s,1,'tank'),enemy=add(s,2,'tank');
 Object.assign(tank,{x:1400,y:1400,k:'siege'});Object.assign(ally,{x:1510,y:1400});
 action(s,0,{cmd:'move',ids:[tank.id],attack:true,target:ally.id,x:ally.x,y:ally.y});
 assert.ok(!tank.focus);play(s,3);assert.equal(ally.hp,ally.max);
 Object.assign(enemy,{x:1520,y:1450,cd:40});ally.cd=40;play(s,1);
 assert.ok(enemy.hp<enemy.max);assert.equal(ally.hp,ally.max);
 assert.ok(allied(s,2,3));assert.ok(!allied(s,1,2));
 const free=init({mode:'online',players:roster(4),count:4});
 assert.ok(!allied(free,0,1));assert.equal(free.ps.filter(v=>v.ai).length,0)
});
test('team victory survives one lost base and defeat needs the last allied HQ',()=>{
 for(const win of [true,false]){
  const s=coop();action(s,0,{cmd:'surrender'});step(s);
  assert.equal(s.winner,null);
  if(win){action(s,2,{cmd:'surrender'});step(s);assert.equal(s.winner,null)}
  action(s,win?3:1,{cmd:'surrender'});step(s);
  assert.notEqual(s.winner,null);assert.equal(allied(s,0,s.winner),win);assert.equal(allied(s,1,s.winner),win)
 }
});
test('each difficulty has a progressively earlier and more frequent response',()=>{
 assert.deepEqual(levels.map(v=>v.name),['Easy','Normal','Hard','Extreme']);
 for(let i=0;i<4;i++){
  const s=init({difficulty:i}),v=s.ps[1];
  assert.ok(!i||levels[i].grace<levels[i-1].grace);
  assert.equal(own(s,1).filter(e=>e.k==='tank').length,i===3?1:0);
  play(s,1300);assert.ok(Rules.has(s,1,'factory'));assert.equal(v.waves,0);
  const factory=add(s,0,'factory');factory.build=100;
  play(s,50);assert.equal(s.factoryAt,undefined);assert.equal(v.waves,0);
  factory.build=0;step(s);assert.equal(s.factoryAt,s.t);
  play(s,levels[i].grace-1);assert.equal(v.waves,0);
  step(s);assert.equal(v.waves,1);assert.ok(Math.abs((v.next-s.t)/levels[i].interval-1)<.45);
  const mission=init({mode:'campaign',mission:1,difficulty:i});
  play(mission,1100);assert.equal(mission.ps[1].waves,0);
  assert.ok(!i||levels[i].interval<levels[i-1].interval)
 }
});
test('four clients use the host difficulty, room type, colors and replayed team signals',async()=>{
 const env={DB:database()};
 async function call(body,status=200){
  const res=await worker.fetch(new Request('https://example.test/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({protocol:5,...body})}),env);
  assert.equal(res.status,status);return res.json()
 }
 const host=await call({op:'host',name:'Amber',coop:true,bots:2,difficulty:3,map:2}),code=host.code;
 await call({op:'join',code,protocol:4},409);
 const seats=[host,...await Promise.all(['B','C','D'].map(name=>call({op:'join',code,name,difficulty:0,bots:1,coop:false})))];
 await call({op:'join',code},400);await call({op:'launch',token:host.token,code});
 await call({op:'sync',token:host.token,code,pending:[{nonce:'a1',c:{cmd:'ping',x:950,y:850}}]});
 const hashes=[];
 for(const a of seats){
  const r=await call({op:'sync',token:a.token,code,after:0});
  assert.equal(r.coop,true);assert.equal(r.bots,2);assert.equal(r.difficulty,3);assert.equal(r.players.length,4);
  const s=init({...r,mode:'online'});assert.equal(s.ps.length,6);
  for(let i=0;i<560;i++){
   for(const [,frame,p,c] of r.events)if(frame===i+1)action(s,p,c);
   step(s);
   if(i===20)assert.equal(s.ps[0].ping.x,950)
  }
  hashes.push(JSON.stringify(s))
 }
 assert.equal(new Set(hashes).size,1)
});
