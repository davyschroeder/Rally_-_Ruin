import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add,developed} from './fixtures.mjs';

const {init,action,step,tech,own,restore,researchPlan,seen,sight}=Rules;
const players=[{name:'West',f:0},{name:'East',f:1}];
const play=(s,n)=>{for(let i=0;i<n;i++)step(s)};
const research=(s,k)=>action(s,0,{cmd:'research',k});
const abort=(s,k)=>action(s,0,{cmd:'abort',k});

test('plan a complete path and another category, restore partway and finish in order',()=>{
 const s=developed({players}),v=s.ps[0];v.tp=7;
 const cash=v.cash,keys=['cargo','grid','grant','spotters'];
 for(const k of keys)assert.equal(research(s,k),'');
 assert.equal(v.tp,0);assert.equal(v.cash,cash);
 assert.deepEqual(researchPlan(v),keys);assert.equal(research(s,'cargo'),'Research in progress');
 assert.equal(research(s,'grid'),'Already queued');assert.equal(research(s,'engine'),'Requires 1 TP');
 play(s,55);const copy=restore(JSON.parse(JSON.stringify(s)));
 play(s,35);play(copy,35);
 assert.deepEqual(copy,s);assert(v.tech.cargo);assert.equal(v.research.k,'grid');
 assert.equal(v.research.left,tech.grid[2]*10);
 play(s,140+200+100);assert(keys.every(k=>v.tech[k]));assert.deepEqual(researchPlan(v),[])
});
test('a later cancellation preserves the ongoing timer and refunds only its own descendants',()=>{
 const s=developed({players}),v=s.ps[0];v.tp=9;
 for(const k of ['engine','cargo','grid','plates','grant'])assert.equal(research(s,k),'');
 play(s,23);const left=v.research.left;
 assert.equal(abort(s,'grid'),'');assert.equal(v.tp,6);
 assert.equal(v.research.left,left);assert.deepEqual(researchPlan(v),['engine','cargo','plates']);
 assert.equal(abort(s,'grant'),'Research unavailable');assert.equal(v.tp,6);
 assert.equal(abort(s),'');assert.equal(v.tp,7);assert.equal(v.research.k,'cargo');
 assert.equal(research(s,'grid'),'');assert.equal(abort(s,'cargo'),'');assert.equal(v.tp,8);
 assert.deepEqual(researchPlan(v),['plates'])
});
test('queued prerequisites require a working path and lab, with low power slowing active progress',()=>{
 const s=init({players}),v=s.ps[0];v.tp=5;
 assert.equal(research(s,'hull'),'Previous technology required');
 assert.equal(research(s,'plates'),'');assert.equal(research(s,'hull'),'Research Lab required');
 add(s,0,'lab');add(s,0,'pad');assert.equal(research(s,'hull'),'');
 play(s,15);assert(v.low);assert.equal(v.research.left,tech.plates[2]*10-5);
 assert.equal(v.tp,2);assert.equal(abort(s,'plates'),'');assert.equal(v.tp,5);assert(!v.research);
 assert.equal(research(s,'toString'),'Invalid order')
});
test('support logistics upgrades accelerate utility production and improve repairs and supply',()=>{
 const s=developed({players}),v=s.ps[0];v.kills=5;
 Object.assign(v.tech,{dispatch:true,medevac:true,airlift:true});
 for(const k of ['rig','hauler']){
  const base=own(s,0).find(a=>a.k===Rules.U[k].home);
  assert.equal(action(s,0,{cmd:'train',k,id:base.id}),'');
  assert.equal(base.queue[0].total,Math.ceil(Rules.U[k].time*.75))
 }
 const a=own(s,0).find(a=>a.k==='tank');a.hp=10;
 assert.equal(action(s,0,{cmd:'support',k:'field',x:a.x,y:a.y}),'');assert.equal(a.hp,10+a.max/2);
 const cash=v.cash;assert.equal(action(s,0,{cmd:'support',k:'reserve'}),'');assert.equal(v.cash,cash+1800)
});
test('intelligence changes sight for the owner, shares scans with allies and respects expiry',()=>{
 const s=init({mode:'online',players,coop:true,bots:1}),v=s.ps[0];
 const hq=own(s,0)[0],scout=add(s,0,'rover',2300,2100),tower=add(s,0,'sentry');
 const enemy=add(s,2,'team',2900,2100);
 assert(!seen(s,0,enemy));
 Object.assign(v.tech,{spotters:true,radar:true,satellite:true});
 assert(seen(s,0,enemy));assert(seen(s,1,enemy));
 assert.equal(sight(scout,s),545*1.15);assert.equal(sight(tower,s),sight(tower)*1.25);
 assert.equal(sight(hq,s),590*1.25);assert.equal(sight(own(s,1)[0],s),590);
 enemy.x=3600;assert(!seen(s,1,enemy));
 assert.equal(action(s,0,{cmd:'support',k:'scan',x:2960,y:2100}),'');
 assert.equal(v.scan.radius,700);assert(seen(s,1,enemy));s.t=v.scan.until;assert(!seen(s,1,enemy))
});
