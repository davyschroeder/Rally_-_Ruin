import {test} from 'node:test';
import assert from 'node:assert/strict';
import {add} from './fixtures.mjs';

// Record the actual draw commands on all three canvases. No graphics library
// is needed to detect a leaked label, HQ ring or automatic attack route.
const events={field:[],mini:[],bigMap:[]};
function canvas(id){
 const log=events[id],noop=()=>{};
 const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),
  fillText:text=>log?.push(text),
  ellipse:(x,y,r)=>{if(r===13&&id!=='field')log?.push('ring')},
  setLineDash:d=>{if(d.join(',')==='5,6')log?.push('route')}
 },{get:(target,key)=>target[key]??noop});
 return {getContext:()=>ctx}
}
globalThis.document={getElementById:canvas,createElement:()=>canvas()};
globalThis.Image=class {set src(value){this.onload()}};
Object.assign(globalThis,{innerWidth:1366,innerHeight:768,devicePixelRatio:1,location:{protocol:'file:'}});
await import('../render.js');
await View.load;
View.resize({quality:1});

function draw(s,count,unit){
 for(const log of Object.values(events))log.length=0;
 View.focus(s.ps.at(-1));
 View.draw(s,{me:0,ids:unit?[unit.id]:[],mapOpen:true,opts:{},prev:new Map()},1,0);
 for(const id of ['mini','bigMap'])assert.equal(events[id].filter(e=>e==='ring').length,count,id);
 assert.ok(!events.field.includes('HOSTILE HQ'));
 return events.field
}

test('hidden HQ, remote stock and automatic attack route vanish when recon expires',()=>{
 const s=Rules.init({map:1});
 const scout=add(s,0,'rover');
 assert.equal(Rules.action(s,0,{cmd:'auto',k:'attack',ids:[scout.id]}),'');
 const hq=Rules.living(s,scout.objective);
 assert.equal(hq.p,1);
 const stock='$ 33,210';s.ore[1].amount=33210;
 const hidden=draw(s,1,scout);
 assert.ok(!hidden.includes('route')&&!hidden.includes(stock));
 s.ps[0].scan={x:hq.x,y:hq.y,radius:640,until:20};
 const revealed=draw(s,2,scout);
 assert.ok(revealed.includes('route')&&revealed.includes(stock));
 s.t=20;
 assert.ok(!draw(s,1,scout).includes('route'));
 scout.x=hq.x-190;scout.y=hq.y;
 assert.ok(draw(s,2,scout).includes('route'))
});

test('both maps preserve allied HQs and share recon in co-op',()=>{
 const s=Rules.init({mode:'online',coop:true,players:[{name:'One',f:0},{name:'Two',f:1}],bots:2});
 draw(s,2);
 const enemy=s.ps.at(-1);
 s.ps[1].scan={x:enemy.x,y:enemy.y,until:10};
 draw(s,3);
 s.t=10;draw(s,2)
});

test('spectators and commanders without fog see all active HQs',()=>{
 for(const config of [{spectate:true},{fog:false}]){
  const s=Rules.init({...config,count:4});
  draw(s,4);s.ps[3].out=true;draw(s,3)
 }
});
