import assert from 'node:assert/strict';
import {test} from 'node:test';
import {musicFiles} from '../scripts/static-files.mjs';
import '../simulation.js';
import '../soundtrack.js';

class TestAudio extends EventTarget {
 paused=true;
 duration=200;
 currentTime=0;
 load(){}
 removeAttribute(){this.src=''}
 play(){this.paused=false;return Promise.resolve()}
 pause(){this.paused=true}
}

test('the bundled soundtrack follows local combat and rotates all three action tracks',()=>{
 let cue;
 const players=[];
 const soundtrack=createSoundtrack(update=>{cue=update},()=>{
  const player=new TestAudio();players.push(player);return player
 });
 const battle=Rules.init({mode:'skirmish',count:2});
 const check=(title,file)=>{
  assert.equal(cue.title,title);
  const path='assets/'+file+'.mp3';
  assert.ok(musicFiles.includes(path));
  assert.ok(players.some(player=>player.src===path));
 };
 soundtrack.volume({music:0,muted:true},false);
 check('Surveillance Protocol','surveillance-protocol');
 soundtrack.scene('base');
 check('Watchful Silence','watchful-silence');
 battle.t=50;
 battle.fx=[{kind:'shot',p:1,t:50}];
 soundtrack.field(battle,0);
 check('Watchful Silence','watchful-silence');
 battle.fx=[{kind:'shot',p:0,t:50}];
 soundtrack.field(battle,0);
 check('Mechanical March','mechanical-march');
 soundtrack.next();
 check('Mechanical March II','mechanical-march-ii');
 soundtrack.next();
 check('Tactical Reset','tactical-reset');
 battle.t+=120;
 soundtrack.field(battle,0);
 check('Radio Silence','radio-silence');
 soundtrack.scene('menu');
 check('Surveillance Protocol','surveillance-protocol');
});

function mixer(t,roll=.2){
 let cue,now=0,id=0;
 const players=[],frames=new Map();
 t.mock.timers.enable({apis:['setTimeout']});
 t.mock.method(Math,'random',()=>roll);
 t.mock.method(performance,'now',()=>now);
 globalThis.requestAnimationFrame=fn=>{frames.set(++id,fn);return id};
 globalThis.cancelAnimationFrame=key=>frames.delete(key);
 t.after(()=>{delete globalThis.requestAnimationFrame;delete globalThis.cancelAnimationFrame});
 function step(ms){
  now+=ms;
  t.mock.timers.tick(ms);
  for(const [key,fn] of [...frames]){
   frames.delete(key);fn(now)
  }
 }
 const music=createSoundtrack(value=>cue=value,()=>{
  const player=new TestAudio();
  player.load=()=>{player.ended=false;player.currentTime=0};
  player.play=()=>{
   player.paused=false;
   player.dispatchEvent(new Event('playing'));
   return Promise.resolve()
  };
  players.push(player);return player
 });
 function end(){
  const p=players.find(p=>!p.paused);
  p.currentTime=p.duration;p.paused=true;p.ended=true;p.dispatchEvent(new Event('ended'))
 }
 music.volume({music:100},false);
 music.scene('base');step(1900);
 return {music,players,step,end,get cue(){return cue},get active(){return players.filter(p=>!p.paused)}}
}

test('a natural base ending can leave a quiet interval that ordinary input cannot skip',t=>{
 const m=mixer(t);
 m.end();
 assert.ok(m.cue.quiet);
 m.music.gesture();
 m.music.volume({music:60},true);
 m.music.volume({music:60},false);
 m.music.scene('base');
 m.step(17999); // Random draw 0.2 gives an 18-second break.
 assert.equal(m.active.length,0);
 m.step(1);
 assert.equal(m.cue.title,'Radio Silence');
 assert.equal(m.cue.quiet,false);
 assert.equal(m.active[0].volume,0);
 m.step(3000);
 assert.equal(m.active[0].volume,.6*.94)
});

test('other base endings and personal playlists can run straight through',t=>{
 const m=mixer(t,.8);
 m.end();
 assert.equal(m.cue.title,'Radio Silence');
 assert.ok(m.cue.playing&&!m.cue.quiet);
 m.music.playlist([new File(['a'],'A'),new File(['b'],'B')]);
 m.step(1900);
 m.music.scene('action');
 assert.equal(m.cue.title,'A');
 m.end();
 assert.equal(m.cue.title,'B');
 assert.ok(m.cue.playing&&!m.cue.quiet);
 m.music.playlist([])
});

test('combat fades up from quiet and cancels the pending base track',t=>{
 const m=mixer(t);
 m.end();m.step(3000);
 m.music.scene('action');
 assert.equal(m.cue.title,'Mechanical March');
 assert.equal(m.active[0].volume,0);
 m.step(1000);
 assert.ok(m.active[0].volume>0&&m.active[0].volume<.2);
 m.step(4000);
 assert.equal(m.active[0].volume,.98);
 m.step(30000);
 assert.equal(m.cue.title,'Mechanical March');
 assert.equal(m.active.length,1)
});

test('combat blends over five seconds and base music returns over three',t=>{
 const m=mixer(t);
 const base=m.active[0];
 m.music.scene('action');
 const action=m.active.find(p=>p!==base);
 assert.equal(action.volume,0);
 assert.equal(base.volume,.95);
 m.step(1000);
 assert.ok(action.volume>0&&action.volume<.2&&base.volume>.9);
 m.step(1500);
 assert.ok(Math.abs(action.volume/.98-Math.SQRT1_2)<.0001);
 assert.ok(Math.abs(base.volume/.95-Math.SQRT1_2)<.0001);
 m.music.volume({music:50},false);
 m.step(2500);
 assert.equal(action.volume,.49);
 assert.equal(m.active.length,1);
 m.music.scene('base');
 m.step(1500);
 assert.equal(m.active.length,2);
 assert.ok(action.volume>0&&action.volume<.49);
 m.step(1500);
 assert.equal(m.active.length,1);
 assert.equal(m.active[0].volume,.47)
});

test('manual skips and leaving base cancel any pending automatic selection',t=>{
 const m=mixer(t);
 for(const skip of ['toggle','next']){
  m.end();assert.ok(m.cue.quiet);
  m.music[skip]();
  assert.ok(m.cue.playing&&!m.cue.quiet);
  const title=m.cue.title;
  m.step(35000);
  assert.equal(m.cue.title,title)
 }
 m.end();m.music.scene('menu');
 m.step(35000);
 assert.equal(m.cue.title,'Surveillance Protocol');
 assert.equal(m.active.length,1)
});

test('a quick return to combat keeps the louder channel at its current level',t=>{
 const m=mixer(t);
 m.music.scene('action');m.step(5000);
 const action=m.active[0];
 m.music.scene('base');m.step(500);
 const level=action.volume;
 m.music.scene('action');
 assert.equal(action.volume,level);
 assert.equal(m.active.find(p=>p!==action).volume,0);
 m.music.toggle();
 assert.equal(m.active.length,0);
 m.music.toggle();m.step(5000);
 assert.equal(m.active.length,1);
 assert.equal(m.active[0].volume,.84)
});

test('spectators hear the action cue even for a fight away from CPU 1',()=>{
 let title;
 const music=createSoundtrack(cue=>{title=cue.title},()=>new TestAudio());
 const s=Rules.init({mode:'skirmish',count:3,spectate:true});
 music.volume({music:0,muted:true},false);music.scene('base');
 s.fx=[{kind:'shot',p:2,t:s.t}];music.field(s,0);
 assert.equal(title,'Mechanical March');
 s.t+=120;music.field(s,1);assert.equal(title,'Radio Silence');
 music.scene('menu')
});
