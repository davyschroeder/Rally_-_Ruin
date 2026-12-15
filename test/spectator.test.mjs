import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';

const {init,step,own,has,allied,seen}=Rules;
const observe=(options={})=>init({mode:'skirmish',spectate:true,...options});

test('only an explicitly watched skirmish replaces the commander',()=>{
 for(const mode of ['campaign','tutorial','online','skirmish']){
  const s=init({mode,spectate:mode!=='skirmish'});
  assert(!s.spectate);assert(!s.ps[0].ai);assert.equal(s.fog,true)
 }
 const players=[{name:'One',f:2},{name:'Two',f:1}];
 const network=init({mode:'online',players,spectate:true,coop:true,bots:1});
 assert.deepEqual(network.ps.map(v=>v.ai),[false,false,true]);
 assert.equal(network.ps[0].f,2);assert.equal(network.fog,true)
});

test('each CPU, including the first, builds and fights independently with full spectator visibility',()=>{
 for(const count of [2,3,4]){
  const cpuFactions=[2,0,1,2].slice(0,count);
  const s=observe({count,cpuFactions,map:count-2,fog:true,difficulty:2});
  assert.equal(s.spectate,true);assert.equal(s.fog,false);
  assert.deepEqual(s.ps.map(v=>v.f),cpuFactions);
  assert.equal(new Set(s.ps.map(v=>v.next)).size,1);
  for(const [p,v] of s.ps.entries()){
   assert.equal(v.ai,true);assert.equal(v.name,'CPU '+(p+1));
   assert.equal(v.cash,5500);assert(seen(s,0,v));
   for(const q of s.ps.keys())assert.equal(allied(s,p,q),p===q)
  }
  for(let i=0;i<Rules.levels[s.difficulty].first-1;i++)step(s);
  assert(s.ps.every(v=>!v.waves));
  for(let i=0;i<200;i++)step(s);
  for(const [p,v] of s.ps.entries()){
   assert(v.collected>0);assert(has(s,p,'plant'));assert(has(s,p,'barracks'));
   assert(v.waves>0);assert(v.tpTicks>0||Object.keys(v.tech).length>0)
  }
 }
});

test('a saved match survives the first CPU going out and ends when one CPU remains',()=>{
 const s=observe({count:3,cpuFactions:[1,2,0]});
 const remove=(state,p)=>{own(state,p).find(e=>e.k==='hq').hp=0;step(state)};
 remove(s,0);
 assert.equal(s.ps[0].out,true);assert.equal(s.winner,null);
 const resumed=Rules.restore(JSON.parse(JSON.stringify(s)));
 assert.equal(resumed.spectate,true);
 for(let i=0;i<60;i++){step(s);step(resumed)}
 assert.deepEqual(resumed,s);
 remove(resumed,1);assert.equal(resumed.winner,2);
 const end=resumed.t;step(resumed);assert.equal(resumed.t,end)
});

test('the chosen faction affects the starting armored vehicle regardless of CPU seat',()=>{
 for(const cpuFactions of [[0,2],[1,0]]){
  const s=observe({difficulty:3,cpuFactions});
  assert.deepEqual(s.ps.map((_,p)=>own(s,p).find(e=>e.k==='tank').max),cpuFactions.map(f=>f===0?780:650))
 }
});
