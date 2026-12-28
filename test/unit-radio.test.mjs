import {test} from 'node:test';
import assert from 'node:assert/strict';
import '../simulation.js';
import '../phrases.js';
import '../radio.js';
import {staticFiles} from '../scripts/static-files.mjs';

for(const name of staticFiles.filter(n=>n.startsWith('assets/voices-')))await import('../'+name);

test('every unit has multiple answers per applicable order and avoids boundary repeats',()=>{
 const next=UnitRadio.deck(()=>.42);
 assert.deepEqual(Object.keys(UnitLines).sort(),Object.keys(Rules.U).sort());
 for(const [role,bank] of Object.entries(UnitLines)){
  const orders=['move','ready','stop','alarm'];
  if(Rules.vehicle({k:role}))orders.push('service');
  if(Rules.U[role].dmg)orders.push('attack','defend','off','patrol','area','escort','fire','safe');
  if(role==='rig')orders.push('base','build','fix');
  if(role==='hauler')orders.push('gather');
  assert.deepEqual(Object.keys(bank).sort(),orders.sort());
  for(const order of orders){
   const lines=bank[order];
   assert.ok(lines.length>=2);
   let last='';
   for(let j=0;j<4;j++){
    const cycle=[];
    for(const line of lines){
     const cue=next(role,order);
     assert.equal(cue.text,lines[cue.index]);assert.notEqual(cue.text,last);
     last=cue.text;cycle.push(cue.text)
    }
    assert.equal(new Set(cycle).size,lines.length)
   }
  }
 }
});

test('recorded crews have non-overlapping audio and matching captions for every response',()=>{
 assert.deepEqual(Object.keys(UnitBank).sort(),Object.keys(Rules.U).sort());
 for(const [role,{spans,audio}] of Object.entries(UnitBank)){
  assert.deepEqual(Object.keys(spans),Object.keys(UnitLines[role]));
  assert.ok(Buffer.from(audio,'base64').length>30000);
  let end=0;
  for(const [order,lines] of Object.entries(UnitLines[role])){
   assert.equal(spans[order].length,lines.length);
   for(const [i,[start,len,text]] of spans[order].entries()){
    assert.ok(start>=end&&len>.15&&len<2.5);
    assert.equal(text,lines[i]);end=start+len
   }
  }
 }
});

test('one valid crew answers mixed orders and cannot respond for an enemy',()=>{
 const s=Rules.init(),p=0;
 const add=(k,extras={})=>{const a={id:s.seq++,p,k,hp:100,max:100,...extras};s.es.push(a);return a.id};
 const rig=add('rig'),hauler=add('hauler'),tank=add('tank'),enemy=add('team',{p:1});
 const site=add('plant',{build:10}),damage=add('plant',{hp:55}),station=add('station');
 const reply=(cmd,extra={})=>UnitRadio.response(s,p,{cmd,ids:[rig,hauler,tank],...extra});
 assert.deepEqual(reply('move',{target:enemy}),['tank','attack']);
 assert.deepEqual(reply('move',{target:site}),['rig','build']);
 assert.deepEqual(reply('move',{target:damage}),['rig','fix']);
 assert.deepEqual(reply('move',{ore:0}),['hauler','gather']);
 assert.deepEqual(reply('auto',{k:'defend'}),['tank','defend']);
 assert.deepEqual(reply('fire',{value:0}),['tank','safe']);
 assert.deepEqual(reply('fire',{value:1}),['tank','fire']);
 assert.equal(reply('fire',{ids:[hauler,rig]}),undefined);
 assert.equal(reply('move',{ids:[enemy]}),undefined);
 assert.equal(reply('escort',{ids:[tank],target:tank}),undefined);
 Rules.living(s,tank).hp=40;
 assert.deepEqual(reply('move',{target:station}),['tank','service']);
 assert.deepEqual(reply('stop',{ids:[hauler]}),['hauler','stop'])
});

test('a brief selection check leaves room for the next order',()=>{
 const accept=UnitRadio.scheduler();
 assert.ok(accept('ready',0));assert.equal(accept('move',500),false);
 assert.ok(accept('attack',1300));assert.equal(accept('move',2800),false)
});

test('damage reports preempt ordinary orders, base warnings have priority and repeated hits are throttled',()=>{
 const accept=UnitRadio.scheduler();
 assert.ok(accept('move',0));assert.equal(accept('ready',150),false);
 assert.ok(accept('alarm',220));assert.ok(accept('base',330));
 assert.equal(accept('alarm',920),false);assert.equal(accept('base',1300),false);
 assert.equal(accept('move',2700),false);assert.ok(accept('attack',4020));
 assert.ok(accept('alarm',12000));assert.ok(accept('base',15000))
});

test('valid clips share a decode, stale calls stay silent and unreadable banks fall back once',async()=>{
 let decoded=0,fallback=0,stops=0;
 const starts=[],param={setTargetAtTime(){},setValueAtTime(){},linearRampToValueAtTime(){}};
 const node=()=>({connect:n=>n,disconnect(){},gain:{...param},frequency:{},Q:{},knee:{},ratio:{},threshold:{},attack:{},release:{},
  start:(t,offset,length)=>starts.push([offset,length]),stop:()=>stops++});
 const ctx={currentTime:0,decodeAudioData:async()=>{decoded++;return {duration:3}},createBufferSource:node,
  createGain:node,createBiquadFilter:node,createDynamicsCompressor:node,destination:node()};
 const cue={role:'tank',order:'move',index:0,text:UnitLines.tank.move[0]};
 const channel=UnitRadio.channel({tank:{audio:'AA==',spans:{move:[[.2,1.3,cue.text]]}}});
 const play=(c=cue)=>channel.play(ctx,c,()=>fallback++);
 const pending=play();channel.stop();await pending;
 assert.equal(starts.length,0);assert.equal(fallback,0);
 await play();await play();assert.equal(decoded,1);assert.equal(stops,1);
 assert.deepEqual(starts,[[.2,1.3],[.2,1.3]]);
 channel.volume(0);assert.equal(stops,2);channel.volume(55);
 await play({...cue,text:'Mismatch'});await play({...cue,role:'wing'});assert.equal(fallback,2)
});
