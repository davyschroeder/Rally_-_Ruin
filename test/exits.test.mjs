import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add} from './fixtures.mjs';

const {action,allowed,exitZone,footprint,grid,init,planGrid,plot,span,step,own}=Rules;
const fresh=()=>init({players:[{name:'West',f:0},{name:'East',f:1}],funds:20000});
const order=(s,k,at)=>action(s,0,{cmd:'build',k,...at});
const build=(s,k,x,y)=>{
 const point=plot(s.ps[0],x,y);
 assert.equal(action(s,0,Rules.siteOrder(k,point)),'');
 assert.equal(order(s,k,point),'');
 return s.es.at(-1)
};

test('all producers reserve the door for their widest unit, including at the edges',()=>{
 for(const k of new Set(Object.values(Rules.U).map(u=>u.home))){
  const s=fresh(),v=s.ps[0];
  add(s,0,'barracks',v.x-340,v.y-270);
  const a=k==='hq'?own(s,0)[0]:add(s,0,k,...Object.values(Rules.snap(plot(v,5,0),k)));
  const zone=exitZone(k,a);
  assert.equal(zone.y-zone.h,a.y+span(k)*grid/2);
  for(const u of Object.values(Rules.U).filter(u=>u.home===k)){
   assert(zone.h>=footprint(u)+1);
  }
  for(const side of [-1,1])for(const end of [-1,1]){
   const at={x:zone.x+side*(zone.w-grid/2),y:zone.y+end*(zone.h-grid/2)};
   s.foundations.push({...at,p:0});
   for(const key of ['wall','gate','sentry','barrier','mine']){
    const cash=v.cash;
    assert.match(allowed(s,0,key,at),/exit clear/);
    assert.match(order(s,key,at),/exit clear/);
    assert.equal(v.cash,cash)
   }
  }
  const corner=plot(a,0,(span(k)+1)/2);
  assert(!planGrid(s,0,'wall').some(q=>Math.abs(q.x-corner.x)<zone.w&&q.y===corner.y))
 }
 assert.equal(exitZone('plant',{x:0,y:0}),null);
 assert.equal(exitZone('station',{x:0,y:0}),null)
});

test('queued factories reserve their exit on placement, allow paving and release it on cancellation or sale',()=>{
 let s=fresh();
 build(s,'plant',.5,3.5);build(s,'depot',-3.5,1.5);build(s,'barracks',3.5,.5);
 const f=build(s,'factory',6,0),at=plot(f,0,2);
 assert(f.queued);
 assert.equal(action(s,0,{cmd:'concrete',...at,x2:at.x,y2:at.y+grid}),'');
 s=Rules.restore(JSON.parse(JSON.stringify(s)));
 assert.match(order(s,'wall',at),/Vehicle Factory exit/);
 assert.match(order(s,'plant',plot(f,-1.5,3.5)),/Vehicle Factory exit/);
 assert.equal(action(s,0,{cmd:'unqueue',id:f.id}),'');
 assert.equal(allowed(s,0,'wall',at),'');
 assert.equal(order(s,'factory',f),'');
 assert.equal(action(s,0,{cmd:'sell',id:s.es.at(-1).id}),'');
 assert.equal(order(s,'wall',at),'');
 assert.match(order(s,'factory',f),/Exit blocked by Wall/)
});

test('the prospective exit cannot face an existing building, rock, tree, stocked cache or map boundary',()=>{
 const s=fresh(),v=s.ps[0];
 add(s,0,'barracks',v.x-335,v.y);
 assert.match(allowed(s,0,'factory',plot(v,0,-4)),/Exit blocked by Command Center/);
 const at=plot(v,5,0),exit=plot(at,0,3);
 for(const key of ['rocks','trees','ore']){
  s[key].push({...exit,r:24,amount:2000});
  assert.equal(allowed(s,0,'factory',at),'Exit blocked by terrain');
  if(key==='ore'){
   s.ore.at(-1).amount=0;
   assert.match(allowed(s,0,'factory',at),/concrete/)
  }
  s[key].pop()
 }
 const edge={x:v.x,y:Rules.size-2*grid};
 add(s,0,'plant',edge.x-210,edge.y);
 assert.equal(allowed(s,0,'factory',edge),'Exit outside map')
});

test('tanks leave through the door and can drive to a rally point behind the factory',()=>{
 const s=fresh(),v=s.ps[0];
 const f=add(s,0,'factory',v.x+280,v.y-112);
 const rally=plot(f,0,-4);
 const zone=exitZone(f.k,f);
 assert.equal(action(s,0,{cmd:'rally',id:f.id,...rally}),'');
 assert.equal(action(s,0,{cmd:'train',k:'tank',id:f.id}),'');
 f.queue[0].left=1;step(s);
 const tank=own(s,0).find(a=>a.k==='tank');
 assert.equal(tank.x,zone.x);assert.equal(tank.y,zone.y);
 assert.deepEqual(tank.dest,rally);
 for(let i=0;i<180;i++)step(s);
 assert(Rules.dist(tank,rally)<40)
});
