import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add,developed} from './fixtures.mjs';

const {init,action,own,has,plot,siteOrder,step,dist,B,U}=Rules;
const players=[{name:'West',f:0},{name:'East',f:1}];
const fresh=()=>init({players,funds:15000});
const run=(s,t)=>{for(let i=0;i<t;i++)step(s)};
const by=(s,k)=>own(s,0).find(a=>a.k===k);
const order=(s,c)=>assert.equal(action(s,0,c),'',c.cmd+' '+(c.k||''));
function build(s,k,i,j){
 const at=plot(s.ps[0],i,j);
 order(s,siteOrder(k,at));order(s,{cmd:'build',k,...at});
 return s.es.at(-1)
}
test('construction chains wait for prerequisites, survive reload and refund only waiting sites',()=>{
 let s=fresh();
 const plant=build(s,'plant',.5,3.5);
 assert.equal(by(s,'rig').task,plant.id);
 const depot=build(s,'depot',-3.5,1.5);
 assert(depot.queued);const paid=s.ps[0].cash;
 assert(action(s,1,{cmd:'unqueue',id:depot.id}));
 assert(action(s,0,{cmd:'unqueue',id:plant.id}));
 order(s,{cmd:'unqueue',id:depot.id});assert.equal(s.ps[0].cash,paid+B.depot.cost);
 assert(action(s,0,{cmd:'unqueue',id:depot.id}));
 order(s,{cmd:'build',k:'depot',x:depot.x,y:depot.y});
 build(s,'barracks',3.5,.5);build(s,'factory',0,-4);
 assert.equal(own(s,0).filter(a=>a.queued).length,3);
 s=Rules.restore(JSON.parse(JSON.stringify(s)));
 run(s,750);for(const k of ['plant','depot','barracks','factory'])assert(has(s,0,k),k);
 assert(s.factoryAt>0);assert(!by(s,'rig').task)
});
test('available Constructors work in parallel and can finish an abandoned project',()=>{
 const s=fresh(),v=s.ps[0],extra=add(s,0,'rig',v.x-140,v.y-180);
 const a=build(s,'plant',.5,3.5),b=build(s,'plant',-3.5,1.5);
 assert.deepEqual(new Set([extra.task,by(s,'rig').task]),new Set([a.id,b.id]));
 extra.hp=0;run(s,450);assert(!a.build&&!b.build)
});
function workshop(){
 const s=fresh(),v=s.ps[0],station=add(s,0,'station',v.x+252,v.y+84);
 const tank=add(s,0,'tank',v.x+290,v.y-290);
 tank.hp=130;
 return {s,v,station,tank}
}
test('a vehicle finishes service and resumes the original order, including across saved games',()=>{
 const {s,v,tank,station}=workshop(),goal={x:v.x+500,y:v.y-330};
 order(s,{cmd:'move',ids:[tank.id],...goal,attack:true});
 const destination={...tank.dest};
 step(s);assert.equal(v.repairAt,35);assert.equal(tank.service.id,station.id);
 assert.deepEqual(tank.dest,destination);
 const copy=Rules.restore(JSON.parse(JSON.stringify(s)));
 run(s,360);run(copy,360);
 assert.deepEqual(s,copy);assert.equal(tank.hp,tank.max);
 assert(!tank.service&&!tank.dest);assert(dist(tank,destination)<5)
});
test('multiple damaged vehicles return to their posts and a hauler delivers its original load',()=>{
 const {s,v,tank}=workshop(),post={x:tank.x,y:tank.y};
 order(s,{cmd:'stop',ids:[tank.id]});
 add(s,0,'depot',v.x-196,v.y+84);
 const truck=add(s,0,'hauler',v.x+350,v.y-190);truck.loaded=142;truck.hp=40;
 const scout=add(s,0,'rover',v.x+450,v.y-250);scout.hp=30;
 step(s);assert.equal(truck.loaded,142);assert([truck,scout,tank].every(e=>e.service));
 run(s,450);assert(v.collected>=142);assert(tank.stand&&dist(tank,post)<6);
 for(const a of [truck,tank,scout])assert.equal(a.hp,a.max)
});
test('threshold is strict, can be disabled or overridden and excludes infantry and aircraft',()=>{
 const {s,v,tank,station}=workshop();
 assert(action(s,0,{cmd:'threshold',value:101}));
 assert(action(s,0,{cmd:'threshold',value:23.5}));
 const team=add(s,0,'team',v.x-200,v.y-120),wing=add(s,0,'wing');team.hp=wing.hp=1;
 order(s,{cmd:'threshold',value:20});step(s);assert(!tank.service);
 order(s,{cmd:'threshold',value:21});step(s);assert(tank.service&&!team.service&&!wing.service);
 order(s,{cmd:'threshold',value:0});step(s);assert(!tank.service);
 order(s,{cmd:'move',ids:[tank.id],target:station.id,x:station.x,y:station.y});step(s);
 assert(tank.service.manual);run(s,270);assert.equal(tank.hp,tank.max);
 assert.equal(v.repairAt,0);assert.equal(s.ps[1].repairAt,35)
});
test('lost power, a destroyed station or a fresh order release a vehicle from service',()=>{
 for(const why of ['power','station','order']){
  const {s,v,tank,station}=workshop();
  const move=x=>order(s,{cmd:'move',ids:[tank.id],x:v.x+x,y:v.y-340});
  move(410);step(s);assert(tank.service);
  if(why==='station')station.hp=0;
  if(why==='power'){add(s,0,'pad',v.x-320,v.y-100);add(s,0,'sentry',v.x-350,v.y+200)}
  if(why==='order')move(490);
  step(s);assert(!tank.service,why);assert.equal(tank.dest.x,v.x+(why==='order'?490:410))
 }
});
test('autonomous groups defend, change objectives and yield to manual orders',()=>{
 const s=init({count:3}),v=s.ps[0];
 const a=add(s,0,'tank'),b=add(s,0,'rover',v.x+400,v.y-230);
 const ids=[a.id,b.id],set=k=>order(s,{cmd:'auto',k,ids,formation:1});
 set('defend');assert(a.post&&b.post&&a.pace===b.pace);
 const intruder=add(s,1,'team',v.x+375,v.y-90);
 step(s);assert(a.guard&&b.guard);intruder.hp=0;run(s,6);assert(!a.guard&&!b.guard);
 set('attack');assert(a.dest&&b.dest&&a.objective===b.objective);
 const first=a.objective;Rules.living(s,first).hp=0;run(s,12);
 assert.notEqual(a.objective,first);assert(a.objective===b.objective);
 set('off');assert(!a.dest&&!b.dest&&!a.objective);
 set('defend');order(s,{cmd:'stop',ids});
 assert([a,b].every(e=>e.stand&&!e.dest&&e.auto==='off'));
 order(s,{cmd:'move',ids,x:v.x+500,y:v.y-400});assert(!a.stand&&!b.stand)
});
test('Fire at will defaults on, works while holding, and permits explicit attacks when disabled',()=>{
 const s=fresh(),v=s.ps[0],a=add(s,0,'tank'),ids=[a.id];
 const target=add(s,1,'rig',v.x+380,v.y-220);
 order(s,{cmd:'stop',ids});step(s);assert(target.hp<target.max);
 const hp=target.hp;
 order(s,{cmd:'fire',ids,value:0});run(s,35);assert.equal(target.hp,hp);
 order(s,{cmd:'move',ids,x:target.x,y:target.y,target:target.id});
 step(s);assert(target.hp<hp);assert(!a.stand);
 order(s,{cmd:'fire',ids,value:1});assert(a.fireAtWill)
});
test('all 24 upgrades have a category and the new economy, support and defense effects apply',()=>{
 const s=developed({players,funds:16000}),v=s.ps[0];
 const keys=Rules.branches.flatMap(b=>b.slice(2).flat());
 assert.equal(keys.length,24);assert.deepEqual(keys.sort(),Object.keys(Rules.tech).filter(k=>Rules.researchState({f:-1,tech:{}},k,true)!=='faction').sort());
 for(const [, ,...lanes] of Rules.branches)for(const lane of lanes){
  for(const [i,k] of lane.entries())assert.equal(Rules.tech[k][3],lane[i-1]??null)
 }
 Object.assign(v.tech,{industry:true,drills:true,recon:true,uplink:true,watch:true,tools:true});
 for(const k of ['tank','team']){
  const home=by(s,U[k].home);order(s,{cmd:'train',id:home.id,k});
  assert.equal(home.queue[0].left,Math.ceil(U[k].time*.8))
 }
 order(s,{cmd:'support',k:'scan',x:v.x,y:v.y});
 assert.equal(v.scan.until,270);assert.equal(v.cool.scan,Math.ceil(Rules.support.scan[1]*.75));
 const tower=add(s,0,'sentry');assert.equal(Rules.range(s,tower),B.sentry.range*1.2);
 const {s:state,station,tank}=workshop();state.ps[0].tech.tools=true;
 tank.x=station.x+112;tank.y=station.y;step(state);assert.equal(tank.hp,142);
});
test('the first attack can leave without a CPU factory, only after the human one opens',()=>{
 const s=init({difficulty:3}),v=s.ps[1];v.cash=0;
 for(let i=0;i<10;i++)add(s,1,'team',v.x-280+(i%4)*60,v.y+170+Math.floor(i/4)*70);
 run(s,340);assert.equal(v.waves,0);
 add(s,0,'factory');step(s);
 run(s,Rules.levels[3].grace-1);assert.equal(v.waves,0);
 step(s);assert.equal(v.waves,1);assert(!has(s,1,'factory'))
});
test('directing a group to a station preserves the autonomous orders and fire settings',()=>{
 const {s,tank,station}=workshop(),ids=[tank.id];
 order(s,{cmd:'auto',k:'defend',ids});
 order(s,{cmd:'fire',ids,value:0});
 const post={...tank.post};
 order(s,{cmd:'move',ids,target:station.id,x:station.x,y:station.y});run(s,450);
 assert.equal(tank.hp,tank.max);assert.equal(tank.auto,'defend');
 assert.equal(tank.fireAtWill,false);assert(dist(tank,post)<6)
});
test('Repair Station construction unlocks through Factory and takes two by two tiles',()=>{
 const s=fresh();
 assert.match(Rules.allowed(s,0,'station'),/Factory/);assert.equal(Rules.span('station'),2);
 add(s,0,'factory');s.ps[0].tech.prefab=true;
 const station=build(s,'station',.5,3.5);
 assert.equal(station.build,80);run(s,250);assert(has(s,0,'station'))
});
