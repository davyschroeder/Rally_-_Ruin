import test from 'node:test';
import assert from 'node:assert/strict';
import {add} from './fixtures.mjs';
import '../fire.js';

test('damage smoke precedes flame and fades as repairs restore the hull',()=>{
 const {damage}=BattleFire;
 assert.deepEqual(damage(.55),{heat:0,smoke:0});
 assert.ok(damage(.42).smoke>0);
 assert.equal(damage(.33).heat,0);
 assert.ok(damage(.09).heat>damage(.2).heat);
 for(let i=1;i<=100;i++){
  const before=damage((i-1)/100),after=damage(i/100);
  assert.ok(after.heat<=before.heat&&after.smoke<=before.smoke)
 }
});

test('open wreck fires subside before soot clears and well before marks fade',()=>{
 const {cooling}=BattleFire;
 assert.deepEqual(cooling(0),{heat:0,smoke:0});
 assert.equal(cooling(1).heat,1);
 assert.ok(cooling(16).heat>0&&cooling(16).heat<1);
 assert.equal(cooling(21).heat,0);assert.ok(cooling(21).smoke>0);
 assert.deepEqual(cooling(34),{heat:0,smoke:0});
 assert.ok(Rules.scarOpacity(34*1000/Rules.tick)>.95)
});

test('all vehicle and aircraft fire sources rotate with the hull',()=>{
 for(const k of Object.keys(Rules.U).filter(k=>Rules.vehicle({k})||k==='wing')){
  const a=BattleFire.vent(k,0,1),b=BattleFire.vent(k,Math.PI,1);
  assert.ok(a.x<0&&a.y<0&&Math.abs(a.x+b.x)<.001,k);
  assert.equal(a.size,b.size)
 }
});

test('wrecks store vehicle silhouette and heading and survive save and resume',()=>{
 const s=Rules.init({players:[{name:'West',f:0},{name:'East',f:1}]});
 const rover=add(s,1,'rover',1610,1600);rover.dir=.81;rover.hp=1;rover.fireAtWill=false;
 add(s,0,'tank',1710,1600);Rules.step(s);
 const wreck=Rules.restore(JSON.parse(JSON.stringify(s))).scars.find(a=>a.kind==='wreck');
 assert.equal(wreck.hull,'rover');assert.equal(wreck.dir,.81);
 assert.equal(wreck.seed,rover.id);assert.ok(!Rules.living(s,rover.id))
});

test('emitted smoke follows historical vehicle positions and clears when hidden',()=>{
 const e={id:6,k:'tank',hp:40,max:100,dir:-Math.PI/4};
 const raster={},clouds=[];
 const c={save(){},restore(){},rotate(){},translate(x){this.x=x},
  drawImage(img,sx,sy){if(img===raster&&sy===1088)clouds.push(this.x)}};
 for(let i=0;i<32;i++)BattleFire.record(e,i,{x:i*8,y:0});
 const draw=()=>BattleFire.vehicle(c,raster,e,0,3.1,{x:248,y:0},true,BattleFire.damage(.4));
 draw();assert.ok(clouds.length>6&&Math.min(...clouds)<-65);
 const positions=clouds.splice(0);draw();
 assert.deepEqual(clouds,positions);
 clouds.length=0;BattleFire.record(e,32,null);BattleFire.record(e,33,{x:300,y:0});
 draw();assert.equal(clouds.length,0);
 assert.deepEqual(Object.keys(e),['id','k','hp','max','dir'])
});
