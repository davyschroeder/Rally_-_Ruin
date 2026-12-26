import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import assert from 'node:assert/strict';
import '../assets/soundbank.js';
import '../simulation.js';

const mixer=readFileSync('audio.js','utf8');
const spans=RRBank.spans;
const shot=(x,toX,k='tank')=>({kind:'shot',t:1,x,y:450,toX,toY:450,k});
const kill=(x,k='tank')=>({kind:'blast',t:1,k,x,y:450});

// Capture the scheduled offsets, gains and positions using the real bank's
// cue boundaries, independently of a browser's audio hardware.
async function setup(){
 const sources=[],opts={muted:false,volume:55,ambient:false};
 const param=()=>({setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(){}});
 const node=()=>({gain:param(),pan:param(),frequency:param(),Q:param(),playbackRate:param(),
  connect(next){this.next=next;return next},disconnect(){},
  start(time,offset){this.time=time;this.offset=offset;sources.push(this)},
  stop(time){this.end=time}
 });
 const context={currentTime:0,decodeAudioData:async()=>({}),createGain:node,createWaveShaper:node,
  createDynamicsCompressor:()=>({...node(),ratio:param(),threshold:param(),knee:param(),attack:param(),release:param()}),createBiquadFilter:node,createStereoPanner:node,createBufferSource:node};
 const env={document:{addEventListener(){}},innerWidth:1000,innerHeight:1000,atob,
  AudioContext:class{constructor(){return context}},View:{screen:a=>a},
  Rules:{...Rules,seen:(s,p,a)=>!a.hidden},RRBank:{mp3:'',spans}};
 runInNewContext(mixer,env);
 const audio=env.BattleAudio;
 audio.start(opts);await new Promise(r=>setImmediate(r));assert(audio.ready());
 const field=(...fx)=>audio.field({fx,t:1,map:0,es:[]},0);
 const main=k=>sources.filter(a=>a.offset===spans[k][0]);
 return {audio,field,sources,main,opts,context}
}
test('visible hits can be heard without a nearby muzzle and only once on a lethal hit',async()=>{
 const {field,main}=await setup();
 field(shot(-2000,400),{...shot(500,500),hidden:true},{...shot(300,600),t:0});
 assert.equal(main('cannon').length,0);
 assert.equal(main('impact').length,1);
 field({...shot(700,900),lethal:true},kill(900));
 assert.equal(main('cannon').length,1);assert.equal(main('wreck').length,1);
 // The wreck's secondary explosion is delayed beyond the projectile hit.
 assert.equal(main('impact').filter(a=>a.time<.2).length,1)
});
test('salvos retain distinct directions, coalesce nearby shots and preserve destruction',async()=>{
 const {field,main,sources}=await setup();
 field(...Array.from({length:90},()=>shot(220,780)),shot(790,180),kill(500,'hq'));
 assert.equal(main('cannon').length,2);
 assert.equal(main('impact').length,2);
 assert.equal(main('collapse').length,1);
 assert(sources.length<20);
 for(const a of sources){
  const [offset,length]=Object.values(spans).find(([start,span])=>a.offset>=start&&a.offset<start+span);
  assert(a.time<a.end&&a.offset+(a.end-a.time)*a.playbackRate.value<=offset+length+1e-6)
 }
});
test('near and far shots have distinct flight times, and mines do not collapse like buildings',async()=>{
 const {field,main}=await setup();
 field(shot(210,240),shot(410,805),kill(500,'mine'));
 assert.equal(main('collapse').length,0);
 const hits=main('impact').map(a=>a.time).sort();
 assert.equal(hits[0],.05);assert(hits[1]>=.08&&hits[1]<hits[2]&&hits[2]<=.125)
});
test('pausing stops delayed layers, muting silences previews and resuming resets cooldowns',async()=>{
 const {audio,field,main,sources,opts}=await setup();
 audio.preview('salvo');
 assert.equal(main('cannon').length,2);
 assert(sources.some(a=>a.time>.4));
 audio.hush();assert(sources.every(a=>a.end<=.03));
 const n=sources.length;
 audio.set({...opts,muted:true});audio.preview('salvo');field(shot(500,600));
 assert.equal(sources.length,n);
 audio.set(opts);field(shot(200,720));
 assert.equal(main('cannon').length,3)
});
