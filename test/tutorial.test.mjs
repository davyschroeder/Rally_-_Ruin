import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';
import '../training.js';

const {start,lessons,checkpoint,valid,mark,accepts,command,done,progress,find}=Training;
const {step,action,restore,seen,own}=Rules;
const copy=s=>JSON.parse(JSON.stringify(s));

function exercise(s,order){
 const cmd=command(s,order),v=s.ps[0],cash=v.cash,tp=v.tp;
 const concrete=cmd.cmd==='concrete'?Rules.pourPlan(s,0,cmd).cost:0;
 assert.equal(action(s,0,cmd),'',order);
 assert.equal(v.cash,cash-({build:Rules.B[cmd.k]?.cost,concrete,train:850}[cmd.cmd]||0));
 assert.equal(v.tp,tp-Number(order==='research'));
 let n=0;
 while(!done(s,order)&&n++<600){
  if(n%10===1)assert.doesNotMatch(progress(s,order),/NaN|undefined/);
  step(s)
 }
 assert.ok(done(s,order),order+' should complete without a reset');
}
function play({reload=false,idle=0,retry=false}={}){
 let s=start();
 const ids=new Set();
 for(const [index,a] of lessons.entries()){
  ids.add(a.id);
  const cp=copy(checkpoint(s,index));
  assert.ok(valid(cp),a.id+' should have a usable checkpoint');
  if(reload)s=restore(copy(cp.world));
  if(a.mark){
   const point=mark(s,a.mark);
   assert.ok(point&&accepts(a,point,point,32));
   assert.ok(!accepts(a,{x:10,y:15},point,32))
  }
  for(let n=0;n<idle;n++){
   if(a.id==='attack'||a.id==='finish')s.ps[0].scan.until=s.t+180;
   step(s)
  }
  assert.equal(s.winner,null);
  if(a.id==='locate')assert.ok(!seen(s,0,mark(s,'hq')));
  if(a.id==='finish')assert.ok(seen(s,0,mark(s,'hq')));
  if(!a.order)continue;
  if(retry){
   assert.equal(action(s,0,command(s,a.order)),'');
   for(let n=0;n<30;n++)step(s);
   s=restore(copy(cp.world));
   assert.ok(valid(cp))
  }
  exercise(s,a.order);
 }
 assert.equal(ids.size,31);
 assert.ok(find(s,'factory')&&!find(s,'factory').build);
 assert.equal(own(s,0).filter(a=>a.k==='tank').length,2);
 assert.ok(s.ps[0].tech.plates);
 assert.equal(s.winner,0);
 assert.equal(s.mission,-1);
 assert.ok(!valid(checkpoint(s,lessons.length-1)));
 return s
}

test('all 31 lessons use ordinary commands and end in victory',()=>play());
test('restoring all 31 checkpoints reproduces an uninterrupted game',()=>{
 assert.deepEqual(copy(play({reload:true})),copy(play()))
});
test('taking time to read, including beyond a normal scan expiry, cannot lose training',()=>{
 const s=play({idle:680,reload:true});
 assert.ok(s.ps[0].collected>0)
});
test('retrying during movement, construction, production, research and attack charges only once',()=>{
 assert.deepEqual(copy(play({retry:true})),copy(play()))
});
test('invalid, foreign or out-of-sequence checkpoints are ignored',()=>{
 const cp=checkpoint(start(),0);
 for(const obj of [null,{},[],{...cp,version:0},{...cp,index:lessons.length},{...cp,index:-1},{...cp,index:8},{...cp,index:17}])
  assert.equal(valid(obj),false);
 for(const values of [{mode:'campaign'},{es:[null]},{ps:[{},{}]},{rocks:null},{trees:[] ,t:-9},{fx:{}},{winner:0}]){
  assert.equal(valid({...cp,world:{...cp.world,...values}}),false)
 }
 const before=JSON.stringify(cp);
 const a=lessons.find(a=>a.id==='place-factory');
 assert.ok(accepts(a,{...mark(cp.world,a.mark),x:mark(cp.world,a.mark).x+78},mark(cp.world,a.mark),32));
 assert.ok(!accepts(a,mark(cp.world,'hq'),mark(cp.world,a.mark),32));
 assert.equal(JSON.stringify(cp),before)
});
