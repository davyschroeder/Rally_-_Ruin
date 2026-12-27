import test from 'node:test';
import assert from 'node:assert/strict';
import {developed} from './fixtures.mjs';
import '../hud.js';

test('HUD identifies a device in either orientation and bounds saved sizes',()=>{
 const {device,scale}=CommandHUD;
 assert.equal(device(false,412,916),'Desktop');
 assert.equal(device(true,412,916),'Phone');
 assert.equal(device(true,916,412),'Phone');
 assert.equal(device(true,1024,768),'Tablet');
 assert.deepEqual([34,96.9,130,null,NaN].map(scale),[65,97,125,100,100]);
});

test('resources signal genuine shortages and include units in production',()=>{
 const v={cash:Rules.concreteCost,used:12,produced:12};
 const fac={k:'factory',queue:[]},all=[fac,...Array.from({length:Rules.cap-1},()=>({k:'tank',queue:[]}))];
 const stats=()=>CommandHUD.supplies(v,all,false);
 assert.deepEqual(stats(),{count:Rules.cap-1,queued:0,full:false,power:false,broke:false});
 assert.ok(CommandHUD.supplies(v,all,true).broke);
 fac.repeat='tank';assert.ok(stats().broke);
 fac.queue.push({k:'tank'});v.used++;
 assert.deepEqual(stats(),{count:Rules.cap-1,queued:1,full:true,power:true,broke:false});
 v.cash--;assert.ok(stats().broke);
 fac.queue.pop();v.used--;v.cash=Rules.U.tank.cost;
 assert.equal(stats().broke||stats().power||stats().full,false);
});

test('production ring and ETA use actual build timers and preserve the queue',()=>{
 const s=developed({funds:25000}),fac=s.es.find(e=>e.k==='factory');
 for(const k of ['tank','tank','rover','tank'])assert.equal(Rules.action(s,0,{cmd:'train',k,id:fac.id}),'');
 fac.queue[0].left=fac.queue[0].total/2;
 const saved=structuredClone(fac.queue);
 for(const low of [false,true]){
  const list=CommandHUD.queue(fac.queue,low);
  assert.deepEqual(list.map(b=>[b.k,b.count,b.progress]),[['tank',2,.5],['rover',1,0],['tank',1,0]]);
  assert.equal(list.at(-1).seconds,Math.ceil(saved.reduce((t,q)=>t+q.left,0)*(low?3:1)/10));
 }
 assert.deepEqual(fac.queue,saved);
 assert.deepEqual(CommandHUD.queue([],true),[]);
});

test('control groups average each member equally and show changes of orders',()=>{
 const a={k:'tank',hp:50,max:100,auto:'defend'},b={k:'rover',hp:25,max:25,auto:'defend'};
 assert.deepEqual(CommandHUD.squad([a,b,a]),{icons:['tank','rover'],counts:{tank:2,rover:1},health:67,order:'Defend base'});
 b.service=10;
 assert.equal(CommandHUD.squad([a,b]).order,'Mixed');
 assert.equal(CommandHUD.squad([b]).order,'To repair');
 assert.equal(CommandHUD.squad([{...b,service:null,auto:'off',aim:0}]).order,'Attack');
});

test('countdowns leave objectives collapsed until a new milestone or a relay loss',()=>{
 const s={ps:[{collected:0}],mission:1,t:10},state={};
 const open=()=>CommandHUD.objective(state,CommandHUD.milestone(s,0));
 assert.ok(open());assert.equal(state.remaining,10000);
 state.remaining=0;assert.equal(open(),false);
 s.factoryAt=10;assert.ok(open());state.remaining=0;
 s.t+=2000;assert.equal(open(),false);
 s.t+=100;assert.ok(open());
 s.mission=2;assert.ok(open());state.remaining=0;
 s.ps[0].collected=100;assert.equal(open(),false);
 s.ps[0].collected=3000;assert.ok(open());
 s.mission=3;s.hold=1;assert.ok(open());state.remaining=0;
 s.hold+=10;assert.equal(open(),false);
 s.hold=0;assert.ok(open());
});

test('placement preview uses the same service and delivery distances as travel',()=>{
 const station={k:'station'},tank={k:'tank'},depot={k:'depot'},truck={k:'hauler'};
 assert.equal(Rules.serviceRange(station,tank),Rules.grid+Rules.footprint(tank)+38);
 assert.equal(Rules.deliveryRange(depot,truck),Rules.grid+Rules.footprint(truck)+12);
});
