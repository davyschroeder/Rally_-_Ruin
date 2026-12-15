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
