'use strict';
const $=id=>document.getElementById(id);
const {B,U,types,tech,support,missions,maps,factions,colors,clamp,dist,seen,own,living,mid}=Rules;
const shapes={
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 plus:'M12 4v16M4 12h16',
 crate:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7 5l9 5',
 clockwise:'M20 5v5h-5m5 0a8 8 0 1 0 0 5M12 7v5l-3 2',
 speed:'M2 5l7 7-7 7m7-14 7 7-7 7m7-14 6 7-6 7',
 jet:'M12 2l2 3v5l8 5v2l-8-2v4l2 2-4-1-4 1 2-2v-4l-8 2v-2l8-5V5z',
 radar:'M21 12a9 9 0 1 1-9-9m5 9a5 5 0 1 1-5-5m0 5 9-9',
 wall:'M2 4h20v16H2zM2 9h20M2 15h20M12 4v5m0 6v5M7 9v6m10-6v6',
 watch:'M2 12Q12 -3 22 12Q12 27 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 training:'M1 9l11-6 11 6-11 6zM5 11v6l7 4 7-4v-6M22 10v7',
 formation:'M9 2h6v5H9zM2 10h6v5H2zm14 0h6v5h-6zM9 17h6v5H9z',
 campaign:'M5 22V3m0 1c5-5 9 5 16 0v11c-7 5-11-5-16 0',
 skirmish:'M3 3l4 1 11 12-2 2L4 7zM14 20l6-6m-3 3 4 4M14 8l3-4 4-1-1 4-4 4M4 14l6 6m-3-3-4 4 5-5',
 multiplayer:'M8 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M1 21v-2a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v2M15 4c5 0 5 7 0 7m2 3q6 0 6 7',
 tech:'M9 2h6v5H9zM2 17h6v5H2zm14 0h6v5h-6zM5 17v-5h14v5M12 7v5',
 settings:'M9 3l1-2h4l1 3 3 1 3-.2 2 4-2.6 2v3l2 2-2.4 4-3-1-2 1-1 3h-4l-1-3-2-1-3 1-2.5-4 2-2v-3L1 9l2-4 3 .3zM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 book:'M12 6Q7 3 2 5v15q5-2 10 1 4-3 10-1V5q-5-2-10 1v15',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 sound:'M3 9h4l6-5v16l-6-5H3zM16 8q4 4 0 8m3-11q7 7 0 14',
 mute:'M3 9h4l6-5v16l-6-5H3zM17 10l5 5m0-5-5 5',
 close:'M5 5l14 14m0-14L5 19',resume:'M6 3l14 9-14 9z',menu:'M3 5h18M3 12h18M3 19h18',
 logo:'M2 12L12 3l10 9v5L12 8 2 17zM7 18l5-5 5 5-5 4z',
 cash:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 10v4m14-4v4',
 power:'M14 1L4 14h7l-1 9 10-13h-7z',time:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 5v7l5 2',
 target:'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 1v7m0 8v7M1 12h7m8 0h7',
 stop:'M5 5h14v14H5z',check:'M3 13l6 6L21 5',copy:'M3 16V3h13v3M8 8h13v13H8z',
 shield:'M12 2l9 4q0 12-9 16Q3 18 3 6z',home:'M2 12L12 2l10 10m-3-2v11H5V10',heart:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 wrench:'M21 5l-4 4-3-3 4-4q-9-1-8 8L2 18l4 4 8-8q8 1 7-9z',
 save:'M3 3h15l3 3v15H3zM8 3v6h8V3M7 21v-8h10v8',
 music:'M9 18V5l12-3v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
};
const ico=k=>'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+shapes[k]+'"/></svg>';
const btn=(a,t,ic='',cl='btn',off=false)=>'<button data-do="'+a+'" class="'+cl+'" '+(off?'disabled':'')+'>'+(ic?ico(ic):'')+t+'</button>';
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('rr.'+k))??f}catch{return f}};
function soloSave(){
 const b=read('save',null);
 if(!b||!['campaign','skirmish'].includes(b.mode)||b.config?.mode!==b.mode||b.winner!==null)return null;
 if(!Number.isSafeInteger(b.t)||!Array.isArray(b.es)||!Array.isArray(b.ps)||!b.ps[0]?.tech)return null;
 if(!b.es.every(a=>a&&Object.hasOwn(types,a.k)&&Array.isArray(a.queue)))return null;
 if(b.spectate){
  if(b.mode!=='skirmish'||!b.ps.some((v,i)=>v.ai&&!v.out&&Rules.has(b,i,'hq')))return null
 }else if(!Rules.has(b,0,'hq'))return null;
 return b
}
const save=(k,v)=>{try{localStorage.setItem('rr.'+k,JSON.stringify(v));return true}catch{return false}};
const opts={quality:1,ambient:true,effects:true,shadows:true,bars:false,ranges:false,speed:1,scroll:65,edge:true,volume:55,radio:48,music:50,muted:false,hints:true,zoom:100,...read('options',{})};
// The previous default was off and was saved with unrelated volume edits.
if(!opts.edgeConfigured)opts.edge=true;
let s=null,opened='',group={},room=null,lastSettings='Game',unlocked=read('progress',0),current=Math.min(4,unlocked);
const ui={ids:[],me:0,prev:new Map(),opts,tab:'build',hover:0,plan:null,box:null,pointer:null,ping:null,armed:''};
const difficultyNames=Rules.levels.map(a=>a.name);
const savedLevel=read('difficulty',1);
const setup={map:0,faction:0,count:2,spectate:false,coop:true,bots:2,difficulty:Number.isInteger(savedLevel)&&Rules.levels[savedLevel]?savedLevel:1,funds:5500,fog:true,name:read('name','Commander')};
const field=$('field'),hud=$('hud'),menu=$('menu'),screenEl=$('screen'),hotkeys=new Set();
const uiProfiles=read('hudScales',{})||{};
const currentProfile=()=>CommandHUD.device(navigator.maxTouchPoints>0||matchMedia('(pointer:coarse)').matches,screen.width||innerWidth,screen.height||innerHeight);
let editingProfile=currentProfile(),objectiveState={},creditWarning=0;
function scaleHUD(){
 const percent=CommandHUD.scale(uiProfiles[currentProfile()]);
 // Training pins are positioned in viewport pixels.
 const scale=s?.mode==='tutorial'?1:percent/100;
 hud.style.setProperty('--ui',scale);
 hud.style.setProperty('--view',innerWidth/scale+'px');
 hud.classList.toggle('slim',innerWidth/scale<940);
 hud.classList.toggle('compactWidth',innerWidth/scale<565);
 hud.classList.toggle('tight',innerWidth/scale<375);
 hud.classList.toggle('short',innerHeight/scale<295||innerWidth/scale<565)
}
function interfacePanel(){
 return '<div class="profileSettings"><div class="tabs">'+CommandHUD.profiles.map(name=>
  btn('profile:'+name,name,'','tab '+(name===editingProfile?'on':''))).join('')+'</div>'+
  '<p>Active device · '+currentProfile()+' · Profiles saved in this browser.</p>'+
  row('hudScale','HUD size','<input id="item-hudScale" type="range" min="65" max="125" step="1" data-bind="hudScale" value="'+CommandHUD.scale(uiProfiles[editingProfile])+'"><output></output>')+
  '<div class="profileDemo"><div id="sampleHud"><div class="demoStats">'+ico('cash')+' $5,500 '+ico('power')+' 12 / 36</div>'+
  '<div class="demoBuild"><span>'+ico('wrench')+'Build</span><span>'+ico('target')+'Attack</span></div></div></div>'+
  '<div class="demoFoot">Preview · '+editingProfile+btn('defaultScale','Reset to 100%','clockwise','tab')+'</div></div>'
}
function updateScaleDemo(){
 const n=CommandHUD.scale(uiProfiles[editingProfile]);
 $('item-hudScale').value=n;
 $('item-hudScale').nextElementSibling.textContent=n+'%';
 $('sampleHud').style.setProperty('--demo',n/100)
}
function objectiveBanner(title,message){
 const button=$('mission'),expanded=CommandHUD.objective(objectiveState,CommandHUD.milestone(s,ui.me));
 button.setAttribute('aria-expanded',String(expanded));
 button.setAttribute('aria-label',(expanded?'Collapse':'Show')+' objective · '+message);
 const html=ico('target')+'<span><small>'+title+'</small>'+message+'</span>';
 if(button.dataset.message!==html){button.innerHTML=html;button.dataset.message=html}
}
function stockPanel(v,all){
 const bar=$('stock'),info=CommandHUD.supplies(v,all,performance.now()<creditWarning);
 if(!bar.querySelector('[data-stat]'))bar.innerHTML=['cash','power','multiplayer','time'].map(k=>
  '<span class="stat" data-stat="'+k+'">'+ico(k)+'<span></span></span>').join('');
 const stat=(i,text,alert,title)=>{
  const el=bar.children[i];
  el.lastElementChild.textContent=text;
  el.classList.toggle('shortage',alert);el.classList.toggle('gold',!i&&!alert);
  el.title=title
 };
 stat(0,'$'+fmt(v.cash),info.broke,info.broke?'Insufficient credits':'Credits');
 stat(1,v.used+' / '+v.produced,info.power,info.power?'Low power':'Power used / available');
 stat(2,(info.full?info.count+info.queued:info.count)+' / '+Rules.cap,info.full,(info.full?'Unit limit reached':'Unit capacity')+' · '+info.count+' active · '+info.queued+' queued');
 stat(3,time(s.t),false,'Battle time')
}
function productionStrip(a,v,p){
 const bar=$('production');
 bar.hidden=!a?.queue.length;
 if(bar.hidden)return;
 const batches=CommandHUD.queue(a.queue,v.low),key=[p,a.id,...a.queue.map(q=>q.k)].join('.');
 if(bar.dataset.key!==key){
  bar.dataset.key=key;
  bar.innerHTML=batches.map(batch=>'<span class="batch"><span class="dial"><canvas></canvas></span><b>×'+batch.count+'</b></span>').join('')+'<span class="eta"></span>';
  batches.forEach((batch,i)=>View.icon(bar.children[i].querySelector('canvas'),batch.k,Rules.tint(s,p)))
 }
 batches.forEach((batch,i)=>{
  const el=bar.children[i];
  el.style.setProperty('--fill',100*batch.progress+'%');
  el.title=batch.count+' × '+U[batch.k].name+' · Last ready in '+batch.seconds+'s';
  el.setAttribute('aria-label',el.title)
 });
 const eta=bar.lastChild;
 eta.textContent='Σ '+batches.at(-1).seconds+'s';
 eta.title='Total queue time at current power';
 eta.classList.toggle('danger',v.low)
}
function tacticalMap(show){
 if(!show&&!ui.mapOpen)return;
 if(show&&(!s||lesson||opened||ended))return;
 ui.mapOpen=show;
 $('tactical').hidden=!show;hud.inert=show;
 hotkeys.clear();field.onpointercancel();ui.pointer=null;$('hint').hidden=true;
 if(show){
  $('mapTime').textContent=time(s.t);
  $('mapHint').textContent=ui.armed==='rally'?'Select a rally point':ui.armed?'Select a destination · '+ui.armed:'Tap to move camera · M or Esc to close';
  $('tactical').querySelector('button').focus({preventScroll:true})
 }else $('mapToggle').focus({preventScroll:true})
}
$('mapToggle').innerHTML=ico('full');
$('bigMap').oncontextmenu=ev=>ev.preventDefault();
$('bigMap').onpointerdown=ev=>{
 if(!ui.mapOpen||!s)return;
 const pos=View.miniPoint(ev.clientX,ev.clientY,$('bigMap'));
 const order=!s.spectate&&!s.ps[ui.me].out&&(ui.armed||ev.button===2&&ui.ids.length);
 tacticalMap(false);
 if(order)mapOrder(pos,ev.shiftKey);
 else focusField(pos)
};
$('tactical').onclick=ev=>{if(ev.target===$('tactical'))tacticalMap(false)};
let messageTimer,renderKey='',ready=false;
const fmt=n=>Math.floor(n).toLocaleString('en-US'),time=t=>String(Math.floor(t/600)).padStart(2,'0')+':'+String(Math.floor(t/10)%60).padStart(2,'0');
function toast(t,ms=2600){
 if(t==='Insufficient credits')creditWarning=performance.now()+2400;
 clearTimeout(messageTimer);$('toast').hidden=false;$('toast').textContent=t;
 messageTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
const soundtrack=createSoundtrack(track=>{
 const song=$('song'),play=$('musicPlay'),next=$('musicNext');
 if(!song)return;
 const status=track.failed?' · Audio unavailable':track.muted?' · Muted':track.blocked?' · Press Play to start':'';
 song.textContent=(track.quiet?'Music break · Play to skip':track.title+' · '+track.number+' / '+track.total)+status;
 play.textContent=track.playing?'Pause':'Play';
 next.disabled=track.total<2;
});
// The on-device voice and captions remain available if a recording cannot play.
const crewChannel=UnitRadio.channel(),nextLine=UnitRadio.deck();
let allowRadio=UnitRadio.scheduler(),radioTimer,selectTimer;
function silence(){
 clearTimeout(selectTimer);clearTimeout(radioTimer);
 crewChannel.stop();window.speechSynthesis?.cancel();$('radioText').hidden=true
}
function deviceVoice(k,f,line){
 const synth=window.speechSynthesis;
 if(!synth||!window.SpeechSynthesisUtterance)return;
 const voices=synth.getVoices().filter(v=>v.localService&&/^en[-_]/i.test(v.lang));
 const index=Math.max(0,Object.keys(U).indexOf(k)),msg=new SpeechSynthesisUtterance(line);
 const voice=voices.length?voices[(index+f)%voices.length]:null;
 if(voice)msg.voice=voice;
 msg.lang=voice?.lang||['en-US','en-GB','en-AU'][f];
 msg.pitch=[.83,1.04,1.16][f]+[0,-.06,.08,.04,.12,-.1,-.03,.15][index];
 msg.rate=[.93,.99,1.06][f]+(index%3)*.035;
 msg.volume=opts.radio/100;synth.speak(msg)
}
function radio(role,order,preview=false){
 if(!opts.radio||opts.muted||document.hidden||!preview&&(lesson||!s||s.spectate||opened||s.ps[ui.me].out))return;
 if(!UnitLines[role]?.[order]||!preview&&!allowRadio(order,performance.now()))return;
 const cue=nextLine(role,order),f=preview?setup.faction:s.ps[ui.me].f;
 silence();
 const caption=(order==='base'?'Command':U[role].name)+' · '+cue.text;
 const target=preview?$('voiceSample'):$('radioText');
 if(target){target.textContent=caption;target.hidden=false}
 radioTimer=setTimeout(()=>{if(target)target.hidden=true},2450);
 crewChannel.play(BattleAudio.context(),cue,()=>{
  if(!opts.muted&&opts.radio&&!document.hidden)deviceVoice(role,f,cue.text)
 })
}
function acknowledge(c){
 const reply=UnitRadio.response(s,ui.me,c);
 if(reply){clearTimeout(selectTimer);radio(...reply)}
}
function crewPreview(){
 const roles=Object.keys(U);
 return '<div class="crewPreview"><h3>Unit radio</h3><div class="examples">'+roles.map(k=>
  btn('radio:'+k,U[k].name,'sound','tab')).join('')+'</div><p role="status" id="voiceSample">Select a unit to hear its radio checks.</p></div>'
}
function volume(){if(opts.muted||!opts.radio)silence();crewChannel.volume(opts.muted?0:opts.radio);BattleAudio.set(opts);soundtrack.volume(opts,document.hidden);save('options',opts)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)silence();soundtrack.volume(opts,document.hidden)});
$('tracks').onchange=()=>{
 const files=[...$('tracks').files];if(!files.length)return;
 soundtrack.playlist(files);$('tracks').value='';settings('Audio')
};
function audio(){BattleAudio.start(opts);soundtrack.gesture()}
const sound=BattleAudio.cue;
let previewFrame=0;
function previewRank(rank,play=true){
 const canvas=$('blastPreview');
 if(!canvas)return;
 cancelAnimationFrame(previewFrame);
 for(const button of screenEl.querySelectorAll('[data-do^="preview:"]')){
  button.classList.toggle('on',button.dataset.do==='preview:'+rank);
  button.setAttribute('aria-pressed',String(button.classList.contains('on')));
 }
 const start=performance.now(),duration=Explosions.profiles[rank].life+.1;
 const paint=now=>{
  if(!canvas.isConnected)return;
  const t=(now-start)/1000;
  View.preview(canvas,rank,t);
  if(t<duration)previewFrame=requestAnimationFrame(paint);
 };
 if(play)previewFrame=requestAnimationFrame(paint);
 else View.preview(canvas,rank,.09+Explosions.profiles[rank].life*.15);
}
// Guided play is local. Each checkpoint is made before the requested action,
// so a refresh during construction or combat can safely repeat that order.
let lesson=null;
const trainingSteps=Training.lessons;
const trainingStep=()=>trainingSteps[lesson.index];
function openTraining(){
 const cp=read('training',null);
 if(!Training.valid(cp))return startTraining();
 const a=trainingSteps[cp.index];
 dialog('training','Tutorial','<small>Checkpoint · '+(cp.index+1)+' / '+trainingSteps.length+'</small><h3>'+a.title+'</h3><p>Training leaves your regular battle save untouched.</p>',
 btn('resume-training','Resume training','resume','btn primary')+btn('new-training','Start over','skirmish')+btn('back','Back'),'narrow')
}
function startTraining(cp=null){
 if(!ready){toast('Loading terrain…');View.load.then(()=>startTraining(cp));return}
 const resume=Training.valid(cp);
 begin({mode:'tutorial'},resume?cp.world:Training.start());
 lesson={index:0,waiting:false,persisted:true};
 hud.classList.add('training');
 enterStep(resume?cp.index:0)
}
function endTraining(){
 lesson=null;ui.plot=null;ui.practice=null;hud.classList.remove('training');
 $('coach').hidden=$('objectivePin').hidden=true;
 document.querySelectorAll('.guided').forEach(el=>el.classList.remove('guided'))
}
function enterStep(index){
 const a=trainingSteps[index];
 Object.assign(lesson,{index,waiting:false,mistakes:0,since:s.t});
 ui.box=null;ui.hover=0;ui.pointer=null;ui.plan=null;ui.armed='';ui.plot=null;ui.practice=null;
 const id=a.id;
 const selected={
  move:'tank',home:'tank',build:'hq',
  train:'factory',tech:'factory',plates:'factory',army:'tank'
 }[id];
 const entity=selected&&Training.find(s,selected);
 const line=trainingSteps.findIndex(t=>t.id==='line');
 ui.ids=entity?[entity.id]:index>=line?Training.army(s).map(e=>e.id):[];
 ui.tab='build';
 if(['scan','locate'].includes(id))ui.tab='support';
 ui.formation=index>line?1:0;
 if(a.plan){ui.plan=a.plan;ui.plot=Training.mark(s,a.mark);ui.practice=a.mark.slice(5)}
 if(id==='locate')ui.armed='scan';
 if(id==='finish')ui.armed='attack';
 if(id==='attack'||id==='finish')s.ps[0].scan={...Training.mark(s,'base'),until:s.t+180};
 const cp=Training.checkpoint(s,index);
 lesson.snapshot=JSON.stringify(cp);
 lesson.persisted=save('training',cp);
 renderKey='';updateHUD();renderCoach();focusLesson();
 if(id==='plates'){
  tree();
  const choice=screenEl.querySelector('[data-tech="plates"]');
  choice.classList.add('guided');
  choice.scrollIntoView({block:'nearest'});
  choice.focus({preventScroll:true})
 }
}
function focusLesson(){
 if(!lesson)return;
 const a=trainingStep(),id=a.id;
 const target=Training.mark(s,a.mark)||(
  id==='attack'?Training.mark(s,'base'):
  id==='train'?Training.find(s,'factory'):
  id==='home'?Training.find(s,'tank'):
  ['army','line','support','scan'].includes(id)?Training.find(s,'tank'):
  id==='build'||a.construction?Training.find(s,'hq'):
  ['tech','plates'].includes(id)?Training.find(s,'factory'):s.ps[0]);
 const small=innerWidth<700;
 const zoom=clamp(Math.min(innerWidth/900,innerHeight/625),.54,1.22);
 View.cam.z=zoom;
 View.focus(target);
 const pt=View.screen(target);
 hud.style.setProperty('--lessonTop',Math.ceil($('coach').getBoundingClientRect().bottom+6)+'px');
 const available=$('construction').getBoundingClientRect().left;
 const targetX=small&&innerHeight>innerWidth?available*.55:Math.min(innerWidth*.57,available*.72);
 const targetY=innerHeight*(small&&innerHeight>580 ? .54 : .48);
 View.cam.x+=(pt.x-targetX)/zoom;
 View.cam.y+=(pt.y-targetY)/zoom;
 hotkeys.clear();ui.pointer=null;
 if(id==='move'||id==='finish'){
  // Keep the origin and destination in the same frame on larger screens.
  if(id==='move')View.cam.x-=Math.min(96,available*.09)/zoom;
  if(id==='finish'&&!small)View.cam.x-=Math.min(120,available*.11)/zoom
 }
}
function renderCoach(){
 const a=trainingStep(),panel=$('coach'),waiting=lesson.waiting;
 const i=lesson.index;
 panel.hidden=false;
 panel.innerHTML='<div class="lessonTop"><small>Training · '+a.chapter+'</small><b>'+(i+1)+' / '+trainingSteps.length+'</b></div>'+
  '<div class="lessonMeter"><i style="width:'+100*(i+1)/trainingSteps.length+'%"></i></div>'+
  '<h3>'+a.title+'</h3><p id="lessonCopy" aria-live="polite">'+(waiting?a.wait+'…':a.text)+'</p>'+
  '<div class="lessonTools">'+btn('locate-training','Show target','target','')+
  btn('assist-training',waiting?'Finish now':'Do it for me',waiting?'time':'resume','')+'</div>';
 $('hint').hidden=true;field.style.cursor=a.mark&&!waiting?'crosshair':'default';
 highlightLesson()
}
function highlightLesson(){
 const a=trainingStep();
 const key=!lesson.waiting?a.button:null;
 const target=key&&document.querySelector((a.id==='plates'?'#screen':'#hud')+' [data-do="'+key+'"]');
 for(const el of document.querySelectorAll('.guided'))if(el!==target)el.classList.remove('guided');
 if(target){
  target.classList.add('guided');
  if($('blueprints').contains(target))target.scrollIntoView({block:'nearest'})
 }
}
function placePin(){
 const pin=$('objectivePin'),a=trainingStep(),point=Training.mark(s,a.mark);
 if(!point||lesson.waiting||opened){pin.hidden=true;return}
 const {x,y}=View.screen(point),z=View.cam.z;
 const r=(B[point.k]?.r*1.35|| (a.plan?Rules.span(ui.practice)*Rules.grid*Math.SQRT1_2:a.pick?49:58))*z;
 const above=B[point.k]||a.plan?r*1.35:r*.88;
 const off=x<22||x>innerWidth-22||y<70||y>innerHeight-115;
 pin.hidden=false;
 if(pin.dataset.step!==a.id){
  pin.dataset.step=a.id;pin.querySelector('span').textContent=a.label
 }
 pin.classList.toggle('outside',off);
 pin.style.cssText='left:'+clamp(x,65,innerWidth-65)+'px;top:'+clamp(y,116,innerHeight-130)+'px;--r:'+Math.max(31,r)+'px;--up:'+Math.max(45,above)+'px'
}
function retryLesson(){
 const cp=JSON.parse(lesson.snapshot);
 startTraining(cp)
}
function nudge(){
 if(!lesson||opened)return;
 if(lesson.waiting)return;
 lesson.mistakes++;
 const a=trainingStep();
 if(a.id==='move')ui.armed=null;
 focusLesson();highlightLesson();
 $('lessonCopy').textContent=(lesson.mistakes>1?'Need help? Try Do it for me. ':'Try again. ')+a.text;
 sound('deny')
}
function progressTraining(skip=false){
 if(!lesson?.waiting||opened)return;
 const a=trainingStep();
 if(skip){
  // Use real simulation ticks also for fast forwarding. Stop immediately
  // at the objective so an extra action cannot leak into the next step.
  for(let i=0;i<600&&!Training.done(s,a.order)&&s.winner===null;i++)Rules.step(s);
  ui.prev.clear();ui.trails=[];acc=0;last=performance.now()
 }
 if(Training.done(s,a.order)){
  if(s.winner===0){completeTraining();return}
  sound('done');enterStep(lesson.index+1);return
 }
 if(skip||s.t-lesson.since>600){
  retryLesson();$('lessonCopy').textContent='Step reset. '+a.text;return
 }
 const info=a.wait+' · '+Training.progress(s,a.order);
 if($('lessonCopy').textContent!==info)$('lessonCopy').textContent=info
}
function runLesson(){
 if(!lesson||lesson.waiting)return;
 const a=trainingStep();
 if(a.id==='plates')close();
 if(a.order){
  const cmd=Training.command(s,a.order);
  const error=issue(cmd);
  if(error){retryLesson();return}
  ui.plan=ui.armed=ui.plot=null;ui.practice=null;
  sound('order');
  if(a.wait){
   lesson.waiting=true;lesson.since=s.t;
   renderCoach();updateHUD();return
  }
 }
 if(a.pick)sound('select');else sound('ui');
 enterStep(lesson.index+1)
}
function lessonClick(pos,target,e){
 const a=trainingStep();
 const box=ui.box;ui.box=null;
 if(lesson.waiting)return;
 const center=Training.mark(s,a.mark);
 const pt=center&&View.screen(center);
 const inside=box&&pt&&pt.x>=Math.min(box.x,box.x2)&&pt.x<=Math.max(box.x,box.x2)&&pt.y>=Math.min(box.y,box.y2)&&pt.y<=Math.max(box.y,box.y2);
 if(a.pick&&inside)return runLesson();
 if(!center||e.button===2&&a.id!=='move')return nudge();
 if(a.id==='move'&&e.pointerType==='mouse'&&e.button!==2&&ui.armed!=='move')return nudge();
 // A label sits above the terrain and is outside the normal hit test.
 const rect=$('objectivePin').querySelector('span').getBoundingClientRect();
 const label=rect.width>0&&e.x>=rect.left&&e.x<=rect.right&&e.y>=rect.top&&e.y<=rect.bottom;
 if(label||target===center||Training.accepts(a,pos,center,Math.max(32/View.cam.z,(B[center.k]?.r||0)*1.35)))return runLesson();
 nudge()
}
function lessonAction(action){
 if(action==='locate-training'){
  focusLesson();renderCoach();
  if(!lesson.waiting&&trainingStep().id==='move')ui.armed='';
  return
 }
 if(action==='assist-training'){if(lesson.waiting)progressTraining(true);else runLesson();return}
 if(lesson.waiting)return;
 if(action===trainingStep().button)return runLesson();
 if(action==='move'&&trainingStep().id==='move'){ui.armed='move';$('lessonCopy').textContent='Move is ready. Click the gold circle to send the tank there.';return}
 nudge()
}
function completeTraining(){
 ended=true;BattleAudio.hush();soundtrack.scene('menu');sound('win');
 const total=trainingSteps.length;
 save('training',null);endTraining();
 dialog('end','Training complete','<div class="pass"><div>'+ico('logo')+'</div><small>'+total+' / '+total+' objectives complete</small><h3>Ready for First Light</h3><p>You built a factory, trained a tank, researched armor and took an outpost. In the campaign, keep your own Command Center safe.</p></div>',
 btn('home','Main menu')+btn('new-training','Practice again','resume')+btn('first-operation','Start campaign','campaign','btn primary'),'narrow')
}

function main(){
 let list=[['campaign','Campaign','campaign'],['tutorial','Tutorial','training'],['skirmish','Skirmish','skirmish'],['multi','Multiplayer','multiplayer'],['settings','Settings','settings']];
 if(soloSave())list.unshift(['load','Continue','resume']);
 $('choices').innerHTML=list.map(([a,t,i],j)=>btn(a,t,i,j?'':'hot')).join('');
 for(const b of $('choices').children)b.onpointerenter=b.onfocus=()=>{
 for(const a of $('choices').children)a.classList.toggle('hot',b===a)
 };
 $('utilities').innerHTML=btn('manual','Field manual','book','')+'<button aria-label="Toggle sound" title="Toggle sound" data-do="mute">'+ico(opts.muted?'mute':'sound')+'</button><button aria-label="Fullscreen" title="Fullscreen" data-do="full">'+ico('full')+'</button>';
}
for(let i=0;i<42;i++){
 const a=document.createElement('i');a.style.cssText='left:'+Math.random()*99+'%;animation-duration:'+(5+Math.random()*11)+'s;animation-delay:-'+Math.random()*13+'s';document.querySelector('.embers').append(a)
}
// The mobile toolbar and Android navigation bar can shrink the visible
// viewport while CSS vh still refers to the expanded screen.
function fitDialog(){
 const view=window.visualViewport;
 screenEl.style.height=Math.round(Math.min(innerHeight,view?.height||innerHeight))+'px';
 screenEl.style.top=Math.round(view?.offsetTop||0)+'px'
}
window.visualViewport?.addEventListener('resize',fitDialog);
window.visualViewport?.addEventListener('scroll',fitDialog);
window.addEventListener('resize',fitDialog);
fitDialog();
main();volume();
View.load.then(()=>ready=true).catch(()=>toast('Failed to load map artwork. Check the assets folder.',8000));
function dialog(id,title,content,footer='',cl=''){
 tacticalMap(false);silence();
 $('toast').hidden=true;field.onpointercancel?.();hud.inert=menu.inert=true;BattleAudio.hush();opened=id;ui.box=null;hotkeys.clear();$('hint').hidden=true;screenEl.hidden=false;
 screenEl.innerHTML='<section role="dialog" aria-modal="true" aria-label="'+title+'" class="panel '+cl+'"><div class="heading"><h1>'+title+'</h1><div class="space"></div>'+(id==='end'?'':'<button data-do="back" aria-label="Close">'+ico('close')+'</button>')+'</div><div class="main">'+content+'</div>'+(footer?'<div class="foot">'+footer+'</div>':'')+'</section>';
}
function close(){if(opened==='settings')silence();hud.inert=menu.inert=false;screenEl.hidden=true;screenEl.innerHTML='';opened='';$('hint').hidden=true;last=performance.now()}
function back(){
 if(opened==='end')return;
 if(opened==='report')return conclude(true);
 if(lesson&&opened==='tree'){close();enterStep(lesson.index-1);return}
 if(opened==='lobby'){depart();multiplayer();return}
 if(s&&['settings','manual','confirm'].includes(opened)){pause();return}
 close()
}
function scene(i){
 return '<div class="scene" style="background-image:linear-gradient(0deg,#0b141ade,transparent 58%),url(assets/'+(i?'north':'mesa')+'.webp);background-size:100% '+(i?'200%':'100%')+';background-position:center '+(i===2?'bottom':'top')+'"><b>'+maps[i]+'</b></div>'
}
function campaign(){
 const [name,map,desc,obj]=missions[current];
 dialog('campaign','Campaign','<div class="split"><div class="column">'+missions.map(([n],i)=>btn('pick:'+i,'<small>0'+(i+1)+'</small>'+n+(i<unlocked?ico('check'):''),'','btn mission '+(i===current?'chosen':''),i>unlocked)).join('')+'</div><div class="brief">'+scene(map)+'<small>Operation 0'+(current+1)+' / 05</small><h2>'+name+'</h2><p>'+desc+'</p><div class="objective">'+obj+'</div>'+select('difficulty','Difficulty',difficultyNames)+'</div></div>',btn('back','Back')+btn('deploy','Start mission','campaign','btn primary'))
}
function row(k,label,input){return '<div class="line"><label for="item-'+k+'">'+label+'</label><span>'+input+'</span></div>'}
function select(k,label,values,keys=values.map((_,j)=>j),data=setup){
 return row(k,label,'<select id="item-'+k+'" data-bind="'+k+'">'+values.map((t,i)=>'<option value="'+keys[i]+'" '+(keys[i]===data[k]?'selected':'')+'>'+t+'</option>').join('')+'</select>')
}
function check(k,t,data=opts){return row(k,t,'<input id="item-'+k+'" type="checkbox" data-bind="'+k+'" '+(data[k]?'checked':'')+'>')}
function slider(k,t,min=0,max=100){return row(k,t,'<input type="range" min="'+min+'" max="'+max+'" id="item-'+k+'" data-bind="'+k+'" value="'+opts[k]+'"><output>'+opts[k]+'%</output>')}
const chooseFaction=()=>select('faction','Faction',factions.map(a=>a[0]));
const factionArtwork=['atlas','sunward','vesper'];
function factionBrief(i){
 const [name,bonus]=factions[i];
 return '<figure class="factionBrief"><img src="assets/'+factionArtwork[i]+'.webp" alt=""><figcaption><h3>'+name+'</h3><p>'+bonus+'</p></figcaption></figure>'
}
// The first seat keeps the chosen faction when switching between play and watch.
const cpuChoices=[0,1,2,0];
function cpuFaction(i){return i===0?setup.faction:cpuChoices[i]}
function skirmish(){
 const watch=setup.spectate;
 const mode=(key,label,icon,on)=>'<button class="tab '+(on?'on':'')+'" data-do="control:'+key+'" aria-pressed="'+on+'">'+ico(icon)+label+'</button>';
 const modes='<div class="gameModes" role="group" aria-label="Skirmish mode">'+mode('play','Play vs CPU','skirmish',!watch)+mode('cpu','CPU vs CPU','watch',watch)+'</div>';
 const names=factions.map(a=>a[0]);
 const seats=Array.from({length:setup.count},(_,i)=>{
  const k=i?'cpu'+i:'faction';
  return select(k,'CPU '+(i+1),names,undefined,{[k]:cpuFaction(i)})
 }).join('');
 const controls=select('map','Battlefield',maps)+
  (watch?select('count','CPU players',[2,3,4],[2,3,4])+seats:chooseFaction()+select('count','CPU opponents',[1,2,3],[2,3,4]))+
  select('difficulty','Difficulty',difficultyNames)+select('funds','Starting credits',['3,000','5,500','10,000','25,000'],[3000,5500,10000,25000])+
  (watch?'<p class="roomHint">Watch the whole map. Each CPU builds its own base and fights the others.</p>':check('fog','Fog of war',setup));
 dialog('skirmish','Skirmish',modes+'<div class="split"><div class="brief">'+scene(setup.map)+factionBrief(setup.faction)+'</div><div class="matchSetup">'+controls+'</div></div>',
  btn('back','Back')+btn('battle',watch?'Watch battle':'Start battle',watch?'watch':'skirmish','btn primary'),'network skirmish')
}
function battleSpeed(){
 return s?.spectate?select('watchSpeed','Game speed',['Normal · 1×','Rapid · 2×','Fast forward · 4×'],[1,2,4],ui):
  select('speed','Game speed',['Relaxed · 0.75×','Normal · 1×','Fast · 1.5×','Rapid · 2×'],[.75,1,1.5,2],opts)
}
function settings(tab=lastSettings){
 lastSettings=tab;
 const samples='<div class="examples"><small>Test effects</small>'+[['cannon','Tank'],['impact','Impact'],['wreck','Wreck'],['collapse','Collapse'],['salvo','Salvo'],['order','Order'],['scan','Scan']].map(([key,title])=>btn('sample:'+key,title,'sound','tab')).join('')+'</div><p id="sampleStatus" role="status"></p>';
 const comparison='<div class="comparison"><div class="examples"><small>Tank impacts</small>'+Explosions.ranks.map((title,i)=>btn('preview:'+i,title,'','tab')).join('')+'</div><canvas id="blastPreview" width="812" height="196" aria-label="Tank impact preview"></canvas></div>';
 const audioUI=slider('volume','Sound effects')+slider('music','Music')+slider('radio','Unit voices')+crewPreview()+check('ambient','Ambient wind')+check('muted','Mute all audio')+samples+'<p id="song"></p><div class="musicControls"><button class="btn" id="musicPlay" data-do="play">Play</button><button class="btn" id="musicNext" data-do="next">Next</button>'+btn('upload','Add MP3 files','music')+(soundtrack.local?btn('restore-music','Use game soundtrack'):'')+'</div>';
 const tabs=['Game','Graphics','Audio','Controls','Interface'];
 const difficultyRow=room?(room.coop?'<p>Co-op · '+difficultyNames[room.difficulty]+' · Set by host</p>':''):select('difficulty',s?'Next match difficulty':'Difficulty',difficultyNames);
 const pages=[difficultyRow+(room?'<p>Online matches run at normal speed.</p>':battleSpeed())+check('hints','Command tooltips')+check('bars','Always show health bars')+check('ranges','Show selected attack range'),
 select('quality','Render resolution',['Standard','High','Ultra'],[0,1,2],opts)+check('shadows','Unit shadows')+check('effects','Smoke, dust and explosions')+'<div class="line">'+btn('full','Toggle fullscreen','full')+'</div>'+comparison,
 audioUI,slider('scroll','Pan speed',20,100)+slider('zoom','Default zoom',65,155)+check('edge','Pan at screen edges')+'<p style="margin-top:16px">Pan with WASD, arrow keys or the middle mouse button. Use the wheel to zoom. See the field manual for all commands.</p>',interfacePanel()];
 dialog('settings','Settings','<div class="tabs">'+tabs.map(t=>btn('settings:'+t,t,'','tab '+(t===tab?'on':''))).join('')+'</div>'+pages[tabs.indexOf(tab)],btn('back','Done','check','btn primary'));
 if($('item-hudScale'))updateScaleDemo();
 if($('blastPreview'))previewRank(0,false);
 if($('song'))soundtrack.notify()
}
screenEl.oninput=e=>{
 const a=e.target,k=a.dataset.bind;if(!k)return;
 const value=a.type==='checkbox'?a.checked:Number(a.value);
 if(k==='difficulty'){setup.difficulty=value;save('difficulty',value);return}
 if(opened==='settings'){
 if(k==='hudScale'){
  uiProfiles[editingProfile]=CommandHUD.scale(value);save('hudScales',uiProfiles);
  updateScaleDemo();scaleHUD();return
 }
 if(k==='watchSpeed'){ui.watchSpeed=value;updateHUD();return}
 opts[k]=value;if(k==='edge')opts.edgeConfigured=true;volume();if(a.type==='range')a.nextElementSibling.textContent=value+'%';
 if(s&&k==='quality')View.resize(opts);if(s&&k==='zoom')View.cam.z=value/100;
 if(k==='muted')main()
  }else{
 if(opened==='skirmish'&&/^cpu[1-3]$/.test(k)){cpuChoices[Number(k.slice(3))]=value;return}
 setup[k]=value;
 if(opened==='skirmish'&&setup.spectate&&k==='count'){
  const scroll=screenEl.querySelector('.main').scrollTop;
  skirmish();screenEl.querySelector('.main').scrollTop=scroll;$('item-count').focus({preventScroll:true});return
 }
 if(['skirmish','multi'].includes(opened)){
  if(k==='map')screenEl.querySelector('.scene').outerHTML=scene(value);
  if(k==='faction')screenEl.querySelector('.factionBrief').outerHTML=factionBrief(value);
 }
 }
};
function manual(){
 const help=[
 ['Tactical map','Select the expand icon on the minimap or press M. Tap to move the camera or set an armed destination. Red rings mark recent fighting. Flags show friendly rally points. The battle continues while the map is open.'],
 ['Interface','Select the target icon to reopen your mission. Set a HUD size per device in Settings → Interface. Health percentages in groups average all members. The production ring tracks the next unit. The total time includes the entire queue at current power.'],
 ['Guided training','Choose Tutorial in the main menu for a safe practice battle. Show target restores the view. Do it for me performs the current action. Open Menu to retry a step or leave.'],
 ['Establish your base','Start with your Command Center and one Constructor. Select Concrete or press C. Start on a green tile. Extend an edge of your concrete or start beside a stocked cache. Drag a rectangle to fill connected cells for $10 each. Finished buildings extend reach by eight tiles. Shift keeps the tool active.'],
 ['Unlock buildings','Use Build [B] to place a Power Station on your concrete, then a Depot, Barracks and Factory. Power, Depot, Barracks and Lab each need 2×2 tiles. Factory and Airfield need 3×3. A Tower needs one tile. Amber arrows mark production exits. These tiles allow concrete only. Queue up to six additional sites. Extra Constructors work in parallel. Cancel a waiting site for a full refund.'],
 ['Repair Station','Build on a 2×2 pad after your Factory. Select the station to set the health threshold for all ground vehicles. They return to work after service. Set it to zero to disable automatic trips.'],
 ['Group orders','Double-click or double-tap a unit to select its type on screen. Choose Defend Base, Attack Bases or Off below the map. Fire at will is on by default. Hold Position prevents chasing.'],
 ['Gather supplies','Place a Supply Depot close to a gold cache. Its free hauler collects credits automatically. Select a hauler and right-click another cache to redirect it.'],
 ['Give orders','Click a unit or drag a box around several. Shift adds to your selection. Right-click terrain to move or an enemy to attack. Press Q then click to attack-move. X stops the group. On touchscreens tap a destination.'],
 ['Automatic defense','Idle combat units intercept nearby threats to your troops, workers and buildings. They return to their posts when the threat passes. Move and attack orders take priority. Stop [X] holds position and allows firing in range.'],
 ['Move in formation','Select several units. Use G or the formation button below the map to cycle Compact, Line, Column, Wedge and Tactical. Tactical sends armor ahead of infantry and artillery. Right-click to move. Compact lets units travel at their own speed. The other formations match the slowest unit.'],
 ['Research','Press T or click TECH. Economy, Operations, Defense and Support each have two paths. TECH glows when you have points. Select several upgrades, then choose Close. Research runs in order during battle. Use × to refund a project and any upgrades that depend on it. Start with one Tech Point. Gain another every minute and every three eliminations. A powered Research Lab doubles passive income. Research costs 1, 2 or 3 TP by tier. Cancel to recover the points.'],
 ['Tank ranks','Bulwarks progress from Rookie to Veteran, Elite and Ace after 2, 4 and 6 eliminations. Higher ranks produce larger impact flashes, dust waves and debris. Compare them under Settings, Graphics.'],
 ['Deploy forces','Select production buildings to train units. Right-click a destination to set a rally point. Keep power positive. A Research Lab unlocks higher tiers.'],
 ['Control the camera','Move the mouse to any screen edge to pan. You can also use WASD, arrow keys or middle-drag. Scroll to zoom. Click the minimap to jump or right-click it to issue orders. Space centers on your HQ. Drag with two fingers on touchscreens.'],
 ['Command shortcuts','B opens construction. F selects all combat units. Use Ctrl or Shift with 1–9 to save selected units. Press the number to recall them, twice to center the view. On touchscreens choose Save group and tap a slot. Double-click selects the same type on screen. Esc cancels an order or opens the game menu.'],
 ['Repairs and upgrades','Select a Constructor and right-click a damaged or unfinished structure. Guard Towers shut down if power runs low. Two eliminations earn a combat rank.'],
 ['Field support','Use Support to reveal enemy positions. Two eliminations unlock repair drones. Five unlock an emergency supply grant. Each command recharges independently.'],
 ['Field orders','Select combat units and choose Tactics below. Set a radius before Defend area. Tap two points for Patrol or Shift-click intermediate points for up to eight. Use Escort to protect a Constructor, Hauler or Longbow. Hold or Move cancels a mission.'],
 ['Base controls','Build and Support are on the right. Select a building for separate controls in the lower right. Use the double arrow to fold the build menu. Press B to reopen it.'],
 ['Reinforcements','Save a group, select a Factory and tap Manage to link it. New vehicles drive to the squad. Manage also controls repeat production and building upgrades.'],
 ['Fortifications','Open Build → Fortify after Barracks. Connect concrete, then place walls, mines, bunkers, tank traps and gates. Open enough adjacent gates for the vehicle width. Use recon to expose mines.'],
 ['Field repairs','Tactics overrides the fleet threshold for selected vehicles. Set zero to disable or choose Use fleet to reset. At 25% health or below a vehicle can deploy smoke when returning for service.'],
 ['Power and production','Use the power total in the top bar to compare consumption and supply. The factory needs a Barracks. Build a factory before placing the Research Lab.'],
 ['Co-op','Choose Multiplayer → Co-op. Team up with one to three friends against one or two CPUs. Vision and recon are shared. Ping the map with V. Repair allied buildings with a Constructor. Defeat every CPU command center together.'],
 ['CPU vs CPU','Choose CPU vs CPU in Skirmish to watch two to four computer players. Pick a faction for each. Tap a CPU panel or press 1–4 to visit its base. Drag to pan, pinch or scroll to zoom, and use the speed button for 1×, 2× or 4× playback.'],
 ['Map routes','Ground units go around sandstone ridges on Cinder Pass, forested bluffs in Eden Valley and ice walls on Frostline. Follow the roads and trails through the passes. Your minimap shows the routes. Aircraft can fly over obstacles.'],
 ['Difficulty','The first CPU attack waits for a human Factory plus 90, 60, 40 or 20 seconds from Easy to Extreme. Easy allows more preparation. Normal is balanced. Hard sends larger groups more often. Extreme adds an extra enemy tank and the shortest gaps between attacks. Higher difficulties scout and counter your forces, attack weak flanks and supply lines, vary wave timing and regroup after losses more often.'],
 ['Winning a match','Rival HQ locations are marked on the minimap. Destroy every rival HQ or meet the mission goal. In multiplayer, share the room code with up to three other players on the same server.']
 ];
 dialog('manual','Field manual','<div class="manual">'+help.map(([h,p])=>'<div><h3>'+h+'</h3><p>'+p+'</p></div>').join('')+'</div>',btn('back','Close'))
}
const paths=[['Trade','Production'],['Mobility','Command'],['Armor','Fortifications'],['Logistics','Intelligence']];
const techIcons={
 laminate:'shield',reactive:'wall',loader:'clockwise',ballistics:'target',
 freight:'crate',exchange:'cash',solar:'power',reservegrid:'settings',
 sensors:'radar',veil:'watch',turbo:'speed',ambush:'skirmish',
 cargo:'crate',grid:'power',grant:'cash',handling:'clockwise',prefab:'wrench',industry:'settings',
 engine:'speed',optics:'target',flight:'jet',recon:'radar',drills:'training',uplink:'tech',
 plates:'shield',hull:'heart',over:'power',masonry:'wall',tools:'wrench',watch:'watch',
 dispatch:'speed',medevac:'heart',airlift:'crate',spotters:'watch',radar:'radar',satellite:'target'
};
let category=0;
function tree(choice){
 if(!s)return;
 if(lesson)category=2;
 else if(choice!=null)category=choice;
 if(opened!=='tree'){
  const tabs=Rules.paths(s.ps[ui.me]).map(([title,ic],i)=>btn('branch:'+i,title+'<small></small>',ic,'tab',!!lesson&&i!==2)).join('');
  const training=lesson?'<div class="trainingPrompt"><small>Training · Research</small> Choose <strong>Composite plating</strong> for 1 TP.</div>':'';
  const queue='<div class="researchRow"><strong>Research <span id="studyCount"></span></strong><div id="studies" tabindex="0" aria-label="Research queue"></div></div>';
  const footer=lesson?btn('back','Close')+btn('assist-training','Do it for me','resume'):
   queue+'<div class="researchControls"><span id="studyHint"></span>'+btn('back','Close','close','btn primary')+'</div>';
  dialog('tree','Tech tree',training+'<div class="branches"></div>',footer,'researchPanel');
  const heading=screenEl.querySelector('.heading');
  heading.querySelector('.space').innerHTML='<div class="pointInfo"><span id="nextTP"></span><b id="availableTP" aria-live="polite"></b></div>';
  heading.insertAdjacentHTML('afterend','<div class="categories" aria-label="Technology categories">'+tabs+'</div>')
 }
 const lanes=Rules.paths(s.ps[ui.me])[category].slice(2);
 screenEl.querySelector('.branches').innerHTML=lanes.map((lane,i)=>
  '<div class="lane"><h3>'+(paths[category]||[['Armor corps','Ordnance'],['Trade routes','Power grid'],['Infiltration','Rapid strike']][s.ps[ui.me].f])[i]+'</h3>'+lane.map((k,j)=>{
   const [title,,,,info]=tech[k];
   return '<button class="tech" data-tech="'+k+'" data-do="research:'+k+'"><span class="badge">'+ico(techIcons[k])+'</span>'+
    '<b><i>'+['I','II','III'][j]+'</i>'+title+'</b><em>'+info+'</em><small></small></button>'
  }).join('')+'</div>').join('');
 screenEl.querySelector('.main').scrollTop=0;
 refreshResearch()
}
// While online orders are in transit, preview only this commander's research
// on a copy. The ordered room log remains the sole source of game changes.
function researchView(v,lab){
 if(!room)return v;
 const preview={...v,researchQueue:[...v.researchQueue]};
 const apply=c=>{
  if(c.cmd==='research'||c.cmd==='abort')Rules.researchOrder(preview,lab,c.cmd,c.k)
 };
 for(const [,,p,c] of room.log)if(p===ui.me)apply(c);
 for(const {c} of room.pending)apply(c);
 return preview
}
function showStudies(v,plan){
 const list=$('studies'),key=plan.join(',');
 if(list.dataset.key!==key){
  const previous=list.dataset.key;
  list.dataset.key=key;
  $('studyCount').textContent=plan.length||'';
  list.innerHTML=plan.length?plan.map((k,i)=>{
   const removed=Rules.cancellations(plan,k);
   const refund=[...removed].reduce((n,t)=>n+tech[t][1],0);
   const cancel='Cancel '+tech[k][0]+(removed.size>1?' and dependent upgrades':'')+' · Refund '+refund+' TP';
   return '<div class="study"><span>'+(i?'#'+(i+1):ico('time'))+'</span><b>'+tech[k][0]+'</b>'+
    (i?'':'<span id="studyTime"></span>')+'<button data-do="abort:'+k+'" title="'+cancel+'" aria-label="'+cancel+'">'+ico('close')+'</button></div>'
  }).join(''):'<span class="emptyStudy">Select upgrades to research them in order.</span>';
  if(previous&&key.startsWith(previous+','))list.scrollLeft=list.scrollWidth
 }
 if(v.research){
  const {left,k}=v.research;
  $('studyTime').textContent=Math.ceil(left*(v.low?3:1)/10)+'s';
  list.firstElementChild.style.setProperty('--progress',100*(1-left/(tech[k][2]*10))+'%')
 }
 const note=room?'Live battle':plan.length?'Research resumes on close':'Battle paused';
 $('studyHint').textContent=note+(v.low?' · Low power':plan.length?' · × refunds TP':'')
}
function refreshResearch(){
 if(opened!=='tree')return;
 const lab=Rules.has(s,ui.me,'lab'),v=researchView(s.ps[ui.me],lab);
 const plan=Rules.researchPlan(v),state=k=>Rules.researchState(v,k,lab,plan);
 const seconds=Math.ceil((Rules.tpInterval-v.tpTicks)/Rules.techRate(s,ui.me)/10);
 const kills=Rules.tpKillStep-v.kills%Rules.tpKillStep;
 const balance='★ '+v.tp+' TP';
 if($('availableTP').textContent!==balance)$('availableTP').textContent=balance;
 $('nextTP').textContent='Next TP in '+seconds+'s or '+kills+' kill'+(kills===1?'':'s');
 for(const [i,tab] of screenEl.querySelectorAll('.categories .tab').entries()){
  const keys=Rules.paths(s.ps[ui.me])[i].slice(2).flat();
  tab.classList.toggle('on',i===category);
  tab.classList.toggle('available',!lesson&&keys.some(k=>state(k)==='ready'));
  tab.setAttribute('aria-pressed',String(i===category));
  tab.querySelector('small').textContent=keys.filter(k=>v.tech[k]).length+'/'+keys.length
 }
 for(const button of screenEl.querySelectorAll('[data-tech]')){
  const k=button.dataset.tech,[,cost,sec,prev]=tech[k],status=state(k);
  const locked=lesson&&k!=='plates';
  const label={
   done:ico('check')+'Completed',active:ico('time')+'Researching',queued:'Queued #'+(plan.indexOf(k)+1),
   lab:ico('lock')+'Research Lab',prerequisite:ico('lock')+(prev?tech[prev][0]:''),
   funds:cost+' TP · '+sec+'s',ready:ico('plus')+cost+' TP · '+sec+'s'
  }[status];
  button.disabled=locked||status!=='ready';
  if(button.dataset.state!==status||button.querySelector('small').innerHTML!==label){
   button.dataset.state=status;
   button.querySelector('small').innerHTML=label
  }
 }
 if(!lesson)showStudies(v,plan)
}
function pause(){
 if(lesson){
  const copy=lesson.persisted?'Your current step is saved automatically. Your regular save is unchanged.':'Browser storage is unavailable. You can still retry this step before leaving.';
  return dialog('pause','Training paused','<div class="column"><p>'+copy+'</p>'+btn('back','Resume','resume','btn primary')+btn('retry-training','Retry this step','skirmish')+btn('restart-training','Restart tutorial','training')+btn('settings','Settings','settings')+btn('manual','Field manual','book')+btn('leave-training','Main menu','home')+'</div>','','narrow')
 }
 dialog('pause',room?'Game menu':'Paused','<div class="column">'+(room?'<p>The online match continues while this menu is open.</p>':'')+btn('back','Resume','resume','btn primary')+(room?'':btn('save','Save game','save')+btn('load','Load game','resume','btn',!soloSave())+btn('again','Restart','skirmish'))+btn('settings','Settings','settings')+btn('manual','Field manual','book')+btn('quit','Main menu','home')+'</div>','','narrow')
}

// Private room token stays in this tab. The short code is only for joining.
async function request(data){
 const r=await fetch('/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,protocol:13}),signal:AbortSignal.timeout(6800)});
 if(!r.headers.get('content-type')?.includes('json'))throw Error('Use the multiplayer server address to join.');
 const a=await r.json();if(!r.ok){const err=Error(a.error);err.fatal=[403,404].includes(r.status)||r.status===409&&a.error?.includes('game version');throw err}return a
}
function rememberSeat(value){
 try{if(value)sessionStorage.setItem('rr.seat',JSON.stringify(value));else sessionStorage.removeItem('rr.seat')}catch{}
}
function seat(){
 try{return JSON.parse(sessionStorage.getItem('rr.seat'))}catch{return null}
}
function multiplayer(){
 const local=location.protocol==='file:',coop=setup.coop;
 const choice=(value,label)=>'<button data-do="match:'+value+'" class="tab '+(coop===value?'on':'')+'" aria-pressed="'+(coop===value)+'">'+label+'</button>';
 const mode='<div class="tabs gameModes">'+choice(true,'Co-op')+choice(false,'Free for all')+'</div>';
 const about=coop?'<h3>Allied command</h3><p>2–4 friends against the CPU. Command your own base, share vision and mark targets. Keep one allied HQ alive to win.</p>':'<h3>Free for all</h3><p>2–4 commanders. Every player starts with a separate base. Be the last one standing.</p>';
 dialog('multi','Multiplayer',mode+'<div class="split"><div class="brief">'+scene(setup.map)+factionBrief(setup.faction)+about+'</div><div>'+
 row('name','Call sign','<input id="item-name" maxlength="16" type="text" autocomplete="off">')+chooseFaction()+select('map','Host map',maps)+
 (coop?select('bots','Enemy team',['1 CPU','2 CPUs'],[1,2])+select('difficulty','Difficulty',difficultyNames):'')+
 '<div class="line">'+btn('host','Host room','multiplayer','btn primary',local)+(seat()?btn('rejoin','Rejoin '+seat().code,'resume'):'')+'</div>'+
 '<div class="line"><label for="joincode">Room code</label><input type="text" id="joincode" maxlength="5" placeholder="CODE" autocomplete="off">'+btn('join','Join','resume','btn',local)+'</div><p class="roomHint">Joining uses the host’s match settings.</p></div></div>'+(local?'<p class="gold">Start node server.mjs and open http://localhost:8080 to play online.</p>':''),btn('back','Back'),'network');
 $('item-name').value=setup.name;$('item-name').oninput=e=>setup.name=e.target.value;
 $('joincode').onkeydown=e=>{if(e.key==='Enter'&&!local)connect('join')};
}
let connecting=false;
async function connect(op){
 if(connecting)return;
 connecting=true;save('name',setup.name);
 try{
 const saved=seat();
 const a=op==='rejoin'?{...saved,...await request({...saved,op:'sync'})}:await request({op,code:$('joincode').value.trim().toUpperCase(),name:setup.name,map:setup.map,f:setup.faction,coop:setup.coop,bots:setup.bots,difficulty:setup.difficulty});
 if(opened!=='multi'){
  // Closing a rejoin prompt must never surrender the active player.
  if(op!=='rejoin')request({code:a.code,token:a.token,op:'leave'}).catch(()=>{})
  return
 }
 rememberSeat({code:a.code,token:a.token});
 room={...a,pending:[],after:0,horizon:0,log:[],next:0,fail:0};lobby();sync()
 }catch(err){if(err.fatal&&op==='rejoin'&&opened==='multi'){rememberSeat(null);multiplayer()}toast(err.message)}finally{connecting=false}
}
function lobby(){
 const r=room;
 const seats=Array.from({length:4},(_,i)=>'<div class="line"><b style="color:'+colors[r.coop?[0,2,3,5][i]:i]+'">'+(r.players[i]?.name||'Open seat')+'</b><small>'+(r.players[i]?(i===0?'Host · ':'')+factions[r.players[i].f][0]:'Waiting')+'</small></div>').join('');
 const mode=r.coop?'Co-op · '+r.bots+' CPU'+(r.bots===1?'':'s')+' · '+difficultyNames[r.difficulty]:'Free for all';
 dialog('lobby',maps[r.map],'<div class="objective">'+mode+'</div><p>Room code</p><div class="row"><span class="code">'+r.code+'</span>'+btn('copy','Copy','copy')+'</div>'+seats,btn('back','Leave')+(r.p===0?btn('launch','Start','resume','btn primary',r.players.length<2):'<small>Waiting for host</small>'),'narrow')
}
async function sync(){
 const r=room;if(!r||r.syncing)return;r.syncing=true;clearTimeout(r.timer);
 try{
 const pending=r.pending.slice(0,8),a=await request({op:'sync',code:r.code,token:r.token,after:r.after,pending});
 if(r!==room)return;
 r.pending.splice(0,pending.length);r.fail=0;
 const changed=JSON.stringify(a.players)!==JSON.stringify(r.players);r.p=a.p;r.players=a.players;
 if(a.start){
 if(!s){if(!ready)return;begin({mode:'online',players:r.players,count:r.players.length,map:r.map,coop:r.coop,bots:r.bots,difficulty:r.difficulty},null,r.p)}
 r.horizon=a.horizon;
 for(const ev of a.events){r.log.push(ev);r.after=ev[0]}
 }else if(changed)lobby()
 }catch(err){
 if(r!==room)return;
 if(err.fatal){rememberSeat(null);toast(err.message);room=null;home();return}
 if(++r.fail===2)toast('Connection interrupted. Retrying…')
 }finally{
 r.syncing=false;if(r===room&&!ended)r.timer=setTimeout(sync,r.fail?1250:r.pending.length?10:s?185:900)
 }
}
function depart(){
 if(!room)return;rememberSeat(null);const r=room;room=null;clearTimeout(r.timer);
 request({op:'leave',code:r.code,token:r.token}).catch(()=>{})
}
function issue(c){
 if(s.spectate)return 'Spectator mode';
 if(room){
 room.pending.push({c,nonce:Date.now().toString(36)+'-'+(room.next++)});sync();return ''
 }
 const why=Rules.action(s,ui.me,c);if(!why)acknowledge(c);if(why){sound('deny');toast(why)}
 return why
}
function focusField(point){
 View.focus(point);
 if(!s.spectate&&!ui.folded)View.pan((innerWidth-$('construction').getBoundingClientRect().left)/2,0)
}
function begin(config,stored=null,p=0){
 tacticalMap(false);objectiveState={};creditWarning=0;
 if(!ready){toast('Loading terrain…');View.load.then(()=>begin(config,stored,p));return}
 endTraining();category=0;field.onpointercancel?.();$('projects').replaceChildren();$('projects').dataset.key='';
 silence();allowRadio=UnitRadio.scheduler();
 s=stored?Rules.restore(stored):Rules.init(config);s.config=config;scaleHUD();
 hud.classList.toggle('watching',!!s.spectate);
 $('points').hidden=!!s.spectate;
 if(s.spectate)p=s.ps.findIndex(v=>!v.out);
 if(s.mission>=0)current=s.mission;
 Object.assign(ui,{me:p,folded:false,watchSpeed:1,prev:new Map(),trails:[],formation:0,ids:[],plan:null,armed:'',hover:0,tab:'build',box:null,ping:null,pointer:null});
 $('squad').hidden=!s.coop;$('squad').replaceChildren();
 resetGroups(stored?.controlGroups);delete s.controlGroups;ended=false;renderKey='';acc=0;last=performance.now();close();menu.hidden=true;hud.hidden=false;field.style.cursor='default';
 $('side').hidden=!!s.spectate;$('buildingOrders').hidden=true;
 $('blueprints').hidden=false;
 View.resize(opts);View.cam.z=clamp(Math.min(innerWidth/985,innerHeight/620),.67,1.35)*opts.zoom/100;
 $('quick').innerHTML=btn('manual','<span>Manual</span>','book','')+btn('pause','<span>Menu</span>','menu','');
 for(const [i,t] of ['Field manual','Game menu'].entries())$('quick').children[i].ariaLabel=t;
 document.querySelector('.crest').innerHTML=ico('logo');
 if(s.spectate)watchPanel();
 updateHUD();focusField(s.ps[p]);soundtrack.scene('base');sound('ready')
}
function home(){
 tacticalMap(false);
 silence();endTraining();field.onpointercancel?.();BattleAudio.hush();depart();s=null;ended=false;menu.hidden=false;hud.hidden=true;close();main();soundtrack.scene('menu');hotkeys.clear()
}
function report(metric=0){
 const metrics=['Income','Army value','Losses','Kills'],notes=['Total credits earned','Combat unit cost adjusted for remaining health','Units lost in combat','Enemy units destroyed'];
 const data=s.history||[],end=Math.max(1,s.t),max=Math.max(1,...data.flatMap(sample=>sample.rows.map(row=>row[metric])));
 const format=n=>(metric<2?'$':'')+fmt(n);
 const color=p=>colors[Rules.tint(s,p)];
 const title=p=>s.ps[p]?(s.ps[p].ai?'CPU '+(s.coop?p-s.humans+1:s.spectate?p+1:p):'P'+(p+1))+' · '+factions[s.ps[p].f][0]:'Draw';
 const tabs=metrics.map((label,i)=>btn('report:'+i,label,'','tab'+(metric===i?' on':''))).join('');
 const paths=s.ps.map((_,p)=>{
  const pts=data.map(({t,rows})=>(t/end*600).toFixed(2)+','+(164-rows[p][metric]*156/max).toFixed(2)).join(' ');
  return '<polyline fill="none" stroke="'+color(p)+'" stroke-width="3" vector-effect="non-scaling-stroke" points="'+pts+'"/>'
 }).join('');
 const chart='<div class="plot"><svg viewBox="0 0 600 170" preserveAspectRatio="none" role="img" aria-label="'+notes[metric]+'">'+paths+'</svg><span>'+format(max)+'</span></div>';
 const totals=s.ps.map((_,p)=>'<div style="color:'+color(p)+'">'+title(p)+'<b>'+format(data.at(-1)?.rows[p][metric]||0)+'</b></div>').join('');
 const items=(s.events||[]).map(ev=>'<li><time>'+time(ev.t)+'</time><strong style="color:'+color(ev.p)+'">'+title(ev.p)+'</strong><span>'+ev.text+'</span></li>').join('');
 dialog('report','Battle report','<div class="metrics">'+tabs+'</div><p>'+notes[metric]+'</p>'+chart+
  '<div class="axis"><span>'+time(data[0]?.t||0)+'</span>'+maps[s.map]+'<span>'+time(s.t)+'</span></div><div class="totals">'+totals+
  '</div><h3>Timeline</h3><ol>'+items+'</ol>',btn('back','Back to results','resume','btn primary'),'report')
}
function conclude(returning=false){
 ended=true;if(!returning){silence();soundtrack.scene('menu',true)}
 const details=btn('report:0','Battle report','formation','btn review');
 if(s.spectate){
  const victor=s.ps[s.winner];
  const rows=s.ps.map((v,i)=>'<div class="line"><strong style="color:'+colors[i]+'">CPU '+(i+1)+' · '+factions[v.f][0]+'</strong><span>'+v.kills+' kills</span></div>').join('');
  if(victor&&!returning)sound('win');
  return dialog('end',victor?'CPU '+(s.winner+1)+' wins':'Draw','<p>'+maps[s.map]+' · '+difficultyNames[s.difficulty]+' · '+time(s.t)+'</p>'+details+rows,
   btn('home','Main menu')+btn('skirmish','New skirmish','skirmish')+btn('again','Replay','resume','btn primary'),'watchResult')
 }
 const v=s.ps[ui.me],win=Rules.allied(s,ui.me,s.winner);if(!returning)sound(win?'win':'lose');
 if(!returning&&win&&s.mission>=0){unlocked=Math.max(unlocked,s.mission+1);save('progress',unlocked)}
 const rows=[['Battle time',time(s.t)],['Enemies destroyed',v.kills],['Units & buildings lost',v.lost],['Supplies delivered','$'+fmt(v.collected)]];
 if(s.coop)rows.push(['Combined eliminations',s.ps.filter(v=>!v.ai).reduce((sum,v)=>sum+v.kills,0)]);
 dialog('end',s.coop?(win?'Team victory':'Team defeat'):win?'Victory':'Defeat','<p>'+(s.mission>=0?missions[s.mission][0]:maps[s.map])+'</p>'+details+rows.map(([t,a])=>'<div class="line">'+t+'<b>'+a+'</b></div>').join(''),
 btn('home','Main menu')+(!room?(win&&s.mission>=0&&s.mission<missions.length-1?btn('advance','Next mission','campaign','btn primary'):btn('again','Replay','resume','btn primary')):''),'narrow')
}
function deploy(difficulty=setup.difficulty){
 const [,map,,,,enemies]=missions[current];begin({mode:'campaign',mission:current,difficulty,map,count:enemies+1,funds:current===4?11000:6500})
}
// Local control groups store unit IDs only. They never issue movement orders
// or modify the shared simulation when a player recalls a selection.
const groupKeys=Array.from('123456789');
let assigning=false,lastGroup=null;
function resetGroups(saved={}){
 group={};assigning=false;lastGroup=null;
 for(const n of groupKeys)if(Array.isArray(saved?.[n]))group[n]=[...new Set(saved[n].filter(Number.isSafeInteger))];
 $('groups').replaceChildren();$('groups').dataset.key=''
}
function storeGroup(n){
 const ids=chosen().filter(a=>a.p===ui.me&&U[a.k]).map(a=>a.id);
 if(!ids.length)return toast('Select units to save a group.',1200);
 group[n]=ids;assigning=false;lastGroup=null;
 for(const a of own(s,ui.me))if(a.link?.n===Number(n))issue({cmd:'reinforce',id:a.id,value:Number(n),ids});
 toast('Group '+n+' saved · '+ids.length+' unit'+(ids.length===1?'':'s'),950);
 groupBar()
}
function recallGroup(n){
 const units=(group[n]||[]).map(id=>living(s,id)).filter(a=>a?.p===ui.me&&U[a.k]);
 if(!units.length)return toast('Group '+n+' is empty',800);
 const now=performance.now();
 if(lastGroup?.n===n&&now-lastGroup.time<450){
  const center=units.reduce((c,a)=>({x:c.x+a.x/units.length,y:c.y+a.y/units.length}),{x:0,y:0});
  focusField(center);lastGroup=null
 }else lastGroup={n,time:now};
 selectUnits(units.map(a=>a.id))
}
function groupBar(){
 const bar=$('groups'),selected=chosen().filter(a=>U[a.k]),live=new Set(own(s,ui.me).filter(a=>U[a.k]).map(a=>a.id));
 for(const n of Object.keys(group)){
  group[n]=group[n].filter(id=>live.has(id));
  if(!group[n].length)delete group[n]
 }
 if(!selected.length||ui.plan||ui.armed)assigning=false;
 bar.hidden=!!(lesson||s.ps[ui.me].out||ui.plan||ui.armed||!selected.length&&!Object.keys(group).length);
 if(bar.hidden)return;
 const key=JSON.stringify([assigning,ui.ids,group]);
 // Do not replace buttons under a finger as the squad takes damage or moves.
 if(bar.dataset.key!==key){
  bar.dataset.key=key;
  const edit=btn('groups',assigning?'':'Save group',assigning?'close':'plus','assignGroup');
  const slots=groupKeys.filter(n=>assigning||group[n]).map(n=>{
   const count=group[n]?.length||0;
   const active=count&&count===selected.length&&group[n].every(id=>ui.ids.includes(id));
   if(assigning)return '<button data-do="bind:'+n+'" aria-label="'+(count?'Replace':'Save to')+' group '+n+'">'+n+(count?'<i></i>':'')+'</button>';
   const summary=CommandHUD.squad(group[n].map(id=>living(s,id)));
   return '<button data-do="recall:'+n+'" data-group="'+n+'" aria-pressed="'+!!active+'" class="groupSlot'+(active?' selected':'')+'">'+
    '<b>'+n+'</b><span class="silhouettes">'+summary.icons.slice(0,2).map(k=>'<canvas data-pic="'+k+'"></canvas>').join('')+'</span>'+
    '<span class="groupInfo"><strong>×'+count+' <em></em></strong><small></small></span><span class="groupHP"></span></button>'
  }).join('');
  bar.innerHTML=(selected.length?edit:'')+slots;
  if(selected.length)bar.firstElementChild.setAttribute('aria-label',assigning?'Cancel assignment':'Save group');
  for(const c of bar.querySelectorAll('canvas'))View.icon(c,c.dataset.pic,Rules.tint(s,ui.me));
  if(assigning)bar.scrollLeft=0;
 }
 for(const button of bar.querySelectorAll('[data-group]')){
  const n=button.dataset.group,summary=CommandHUD.squad(group[n].map(id=>living(s,id)));
  const {health,order,icons,counts}=summary,signature=health+order;
  if(button.dataset.status===signature)continue;
  button.dataset.status=signature;
  button.style.setProperty('--hp',health+'%');
  button.style.setProperty('--condition',health<30?'#ff705d':health<60?'#ffbf5b':'#82e1be');
  button.querySelector('em').textContent=health+'%';
  button.querySelector('small').textContent=order;
  button.title='Group '+n+' · '+icons.map(k=>counts[k]+' '+U[k].name).join(', ')+' · '+health+'% HP · '+order+' · Double-tap to center';
  button.setAttribute('aria-label',button.title)
 }
}
function selectUnits(ids){
 assigning=false;ui.ids=ids;ui.armed=ui.plan=null;
 const a=living(s,ids[0]);
 if(a?.k==='rig'){ui.tab='build';ui.folded=false}
 clearTimeout(selectTimer);
 if(a){
  sound('select');
  if(U[a.k]&&a.p===ui.me&&!lesson&&!s.spectate&&!opened){
   // A quick order supersedes a pending selection acknowledgement.
   selectTimer=setTimeout(()=>{if(chosen()[0]===a)radio(a.k,'ready')},340)
  }
 }
 updateHUD()
}
const chosen=()=>ui.ids.map(id=>living(s,id)).filter(Boolean);
const keyButton=(a,name,icon,info)=>'<button data-do="'+a+'" class="key" data-tip="'+info+'">'+ico(icon)+name+'</button>';
function slot(k,locked){
 return '<button data-do="slot:'+k+'" class="key '+(locked?'unavailable ':'')+(ui.plan===k?'chosen':'')+'" data-tip="'+k+'"><canvas data-pic="'+k+'"></canvas>'+shortName(k)+(B[k]?'<span class="dims">'+Rules.span(k)+'×'+Rules.span(k)+'</span>':'')+'<small>$'+fmt(types[k].cost)+'</small></button>'
}
function squadPanel(){
 const panel=$('squad'),me=s.ps[ui.me];
 const members=s.ps.slice(0,s.humans).map((v,i)=>{
  const pulse=v.ping?.until>s.t;
  return '<button data-do="ally:'+i+'" class="mate'+(pulse?' signal':'')+'" style="--team:'+colors[Rules.tint(s,i)]+'" '+(v.out?'disabled':'')+' title="'+(pulse?'Show ping':'Show base')+'"><i></i>'+(i===ui.me?'You':v.name)+' <small>'+(v.out?'Out':pulse?'Ping':'')+'</small></button>'
 }).join('');
 const signature=s.ps.map(v=>[v.out,v.ping?.until>s.t].join('.')).join('-');
 if(panel.childElementCount&&panel.dataset.state===signature)return;
 panel.dataset.state=signature;
 panel.innerHTML=members+(me.out?'':btn('ping','Ping [V]','target','sendPing'))
}
function visitCPU(i){
 if(!s.spectate||!s.ps[i]||s.ps[i].out)return;
 ui.me=i;View.focus(s.ps[i])
}
function watchPanel(){
 $('orders').classList.remove('shortcuts');
 $('under').textContent=$('mode').textContent='';
 $('stock').innerHTML='<span class="stat gold">'+ico('watch')+'Spectator</span><span class="stat" id="watchTime"></span>'+btn('speed','1×','','watchSpeed');
 $('stock').lastChild.setAttribute('aria-label','Change spectator speed');

 $('orders').style.setProperty('--seats',s.ps.length);
 $('orders').innerHTML=s.ps.map((v,i)=>'<button class="cpuSeat" style="--team:'+colors[i]+'" data-do="visit:'+i+'">'+
  '<b>CPU '+(i+1)+' <span>'+factions[v.f][0].replace(' ','<span> ')+'</span></span></b><small></small><span class="meter"><i></i></span></button>').join('');
}
function updateWatch(){
 objectiveBanner(maps[s.map]+' · '+difficultyNames[s.difficulty],'Tap a CPU to visit its base.');
 if(s.ps[ui.me].out)visitCPU(s.ps.findIndex(v=>!v.out));
 $('watchTime').textContent=time(s.t);
 $('stock').lastChild.textContent=ui.watchSpeed+'×';
 for(const [i,v] of s.ps.entries()){
  const b=$('orders').children[i],all=own(s,i),hq=all.find(e=>e.k==='hq');
  const hp=hq?hq.hp/hq.max:0,units=all.filter(e=>U[e.k]).length;
  b.disabled=v.out;b.setAttribute('aria-pressed',String(i===ui.me&&!v.out));
  b.querySelector('small').textContent=v.out?'Eliminated':units+(units===1?' unit':' units')+' · HQ '+Math.ceil(100*hp)+'%';
  b.querySelector('i').style.width=100*hp+'%';
 }
}
const shortName=k=>({plant:'Power',factory:'Factory',depot:'Depot',lab:'Lab',sentry:'Tower',pad:'Airfield',rig:'Builder',station:'Repair'}[k]||types[k].name);
function projectBar(all){
 const sites=all.filter(a=>a.build);
 const bar=$('projects'),key=sites.map(a=>a.id+'-'+!!a.queued).join();
 if(bar.dataset.key!==key){
  bar.dataset.key=key;
  bar.innerHTML=sites.length?'<strong>Build queue</strong>'+sites.map(a=>
   '<div class="project '+(a.queued?'pending':'active')+'"><button data-do="locate:'+a.id+'" title="Show '+B[a.k].name+'">'+shortName(a.k)+' <span></span></button>'+
   (a.queued?'<button data-do="unqueue:'+a.id+'" aria-label="Cancel '+B[a.k].name+' and refund $'+B[a.k].cost+'">×</button>':'')+'</div>').join(''):''
 }
 let n=0;
 for(const [i,a] of sites.entries()){
  const el=bar.children[i+1],progress=1-a.build/(a.total||B[a.k].time);
  const need=B[a.k].need;
  el.style.setProperty('--done',100*progress+'%');
  el.querySelector('span').textContent=a.queued?(need&&!Rules.has(s,ui.me,need)?'Needs '+shortName(need):'#'+(++n)):Math.floor(100*progress)+'%'
 }
}
function unitOrders(group,selected){
 const mode=group.every(a=>(a.auto||'off')===(group[0].auto||'off'))?(group[0].auto||'off'):'mixed';
 const firing=group.every(a=>a.fireAtWill!==false),hold=group.every(a=>a.stand);
 const button=(cmd,label,on)=>'<button data-do="'+cmd+'" aria-pressed="'+on+'">'+label+'</button>';
 const control=(name,title,shape,on=false)=>button(name,ico(shape)+title,on);
 return '<div class="tactics fieldOrders"><div class="autonomy"><span>Autonomous mode</span>'+
  [['off','Off'],['defend','Defend Base'],['attack','Attack Bases']].map(([key,title])=>button('auto:'+key,title,mode===key)).join('')+
  '</div><div class="commands">'+control('move','Move','campaign',ui.armed==='move')+control('attack','Attack','target',ui.armed==='attack')+
  control('fire','Fire at will','watch',firing)+control('hold','Hold position','stop',hold)+
  (selected.length>1?control('formation',Rules.formations[ui.formation],'formation'):'')+control('tactics','Tactics','settings',!!dutyNames[mode])+'</div></div>'
}
function utilityOrders(units){
 const button=(cmd,name,shape)=>keyButton(cmd,name,shape,name);
 return button('move','Move','campaign')+
  (units.some(a=>a.k==='rig')?button('work','Build / repair','wrench'):'')+
  (units.some(a=>a.k==='hauler')?button('gather','Gather','crate'):'')+
  button('stop','Stop','stop')+button('tactics','Repairs','heart')+
  (units.length>1?button('formation',Rules.formations[ui.formation],'formation'):'')
}
const dutyNames={patrol:'Patrol',area:'Defend area',escort:'Escort'};
function tactics(){
 const members=chosen(),v=s.ps[ui.me],vehicles=members.filter(Rules.vehicle);
 const current=vehicles[0]?.repairAt??v.repairAt,radius=members.find(e=>e.duty?.radius)?.duty.radius||ui.radius||400;
 const mixed=vehicles.some(e=>(e.repairAt??v.repairAt)!==current);
 const slider=(id,name,a,b,value,suffix)=>'<label class="fieldRange">'+name+' <output>'+value+suffix+'</output><input id="'+id+'" type="range" min="'+a+'" max="'+b+'" value="'+value+'"></label>';
 const orders=members.some(e=>U[e.k]?.dmg)?'<h3>Field orders</h3><div class="fieldRow">'+
  btn('duty:patrol','Patrol','campaign')+btn('duty:area','Defend area','shield')+btn('duty:escort','Escort','multiplayer')+'</div>'+
  slider('radius','Defense radius',180,750,radius,' m')+
  '<p>Patrol between two points. Hold Shift to add more. Escort a friendly Hauler, Constructor or Longbow.</p>':'';
 const service=vehicles.length?'<h3>Vehicle repairs</h3>'+slider('serviceLimit','Below health',0,100,current,'%')+
  '<p>'+(mixed?'Mixed limits. ':'')+'Overrides fleet settings for selected vehicles. Zero disables automatic repairs. Critical vehicles deploy smoke when withdrawing.</p><div class="fieldRow">'+
  btn('repairGroup:fleet','Use fleet · '+v.repairAt+'%')+btn('repairGroup:set','Apply limit','wrench','btn primary')+'</div>':'';
 dialog('tactics','Tactics',orders+service,btn('allArmy','Select army','multiplayer')+btn('back','Close'),'fieldPanel');
 for(const id of ['serviceLimit','radius'])if($(id))$(id).oninput=ev=>ev.target.previousElementSibling.textContent=ev.target.value+(id==='radius'?' m':'%')
}
function manage(a){
 if(!a||!B[a.k]||a.build)return;
 const offer=Rules.improvement(a),prod=Object.values(U).filter(t=>t.home===a.k),v=s.ps[ui.me];
 const choice=(key,name,on,off=false)=>btn(key,name,on?'check':'','btn'+(on?' activeChoice':''),off);
 let content='<h3>Level '+(a.tier||1)+' · '+Math.ceil(a.hp)+' / '+a.max+' HP</h3>';
 if(a.upgrade)content+='<p>Upgrading · '+Math.ceil(a.upgrade.left/10)+'s remaining at full power.</p>';
 else if(offer)content+='<p>'+offer.info+' · '+offer.total/10+'s</p>'+btn('upgrade','Level '+((a.tier||1)+1)+' · $'+fmt(offer.cost),'plus','btn primary',v.cash<offer.cost);
 else content+='<p>Fully upgraded</p>';
 if(prod.length)content+='<h3>Repeat production</h3><div class="fieldRow">'+choice('repeat:off','Off',!a.repeat)+
  prod.map(t=>choice('repeat:'+t.k,t.name,a.repeat===t.k,!!t.tech&&!v.tech[t.tech])).join('')+'</div><p>Starts when the queue is empty. Waits for credits and unit capacity.</p>';
 if(a.k==='factory'){
  const saved=groupKeys.filter(n=>group[n]?.length);
  content+='<h3>Reinforce group</h3><div class="fieldRow">'+choice('link:0','Off',!a.link)+saved.map(n=>choice('link:'+n,'Group '+n,a.link?.n===+n)).join('')+
   '</div><p>'+(saved.length?'New vehicles join the linked group.':'Select units and use Save group or Ctrl + 1 first.')+'</p>'
 }
 dialog('manage',B[a.k].name,content,btn('back','Close'),'fieldPanel')
}
function repairPanel(v){
 return '<div class="repairSetting"><label for="repairAt">Repair when below <output id="repairReadout">'+(v.repairAt?v.repairAt+'% HP':'Off')+'</output></label>'+
 '<input id="repairAt" type="range" min="0" max="100" step="1" value="'+v.repairAt+'"><span id="repairStatus"></span></div>'
}
$('buildingOrders').addEventListener('input',e=>{
 if(e.target.id==='repairAt')$('repairReadout').textContent=+e.target.value?e.target.value+'% HP':'Off'
});
$('buildingOrders').addEventListener('change',e=>{
 if(e.target.id==='repairAt')issue({cmd:'threshold',value:Number(e.target.value)})
});
function updateHUD(){
 if(!s)return;
 if(ui.mapOpen)$('mapTime').textContent=time(s.t);
 if(s.spectate)return updateWatch();
 const p=ui.me,v=s.ps[p],all=own(s,p),units=all.filter(e=>U[e.k]),sel=chosen(),a=sel[0],t=types[a?.k],b=B[a?.k];
 projectBar(lesson?[]:all);
 const fighters=sel.filter(a=>U[a.k]?.dmg);
 if(sel.length!==ui.ids.length)ui.ids=sel.map(e=>e.id);
 groupBar();
 stockPanel(v,all);
 const points=$('points'),study=v.research;
 const caption=study?tech[study.k][0]+' · '+Math.ceil(study.left*(v.low?3:1)/10)+'s':'Research';
 const tp=v.tp+' TP';
 $('balance').textContent=v.tp;
 points.classList.toggle('hasPoints',v.tp>0);
 points.title=caption+' · '+tp+' [T]';
 points.setAttribute('aria-label','Tech · '+tp+' · '+caption+' · T');
 points.style.setProperty('--research',study?100*(1-study.left/(tech[study.k][2]*10))+'%':'0%');
 if(opened==='tree')refreshResearch();
 $('under').classList.toggle('powerNote',v.low&&!room?.fail&&!(room&&room.horizon-s.t>10));
 $('under').textContent=room?.fail?'Connection interrupted…':room&&room.horizon-s.t>10?'Restoring match · '+time(s.t)+' / '+time(room.horizon):v.low?(hud.classList.contains('compactWidth')?'Low power':'Low power · Build a Power Station'):'';
 let objective=s.mission>=0?missions[s.mission][3]:'Destroy all rival command centers.';
 if(s.mission===1)objective=s.factoryAt==null?'Build a Vehicle Factory to start the 4-minute defense.':'Hold the line · '+time(Math.max(0,2400-s.t+s.factoryAt))+' remaining';
 if(s.mission===2)objective='Supply deliveries · $'+fmt(v.collected)+' / $12,000';
 if(s.mission===3)objective='Control the relay · '+Math.floor(s.hold/10)+' / 75 s';
 let detail=s.mission>=0?'Op 0'+(s.mission+1):room?'Room '+room.code:maps[s.map];
 if(s.coop){
  const n=s.ps.filter(x=>x.ai&&!x.out).length;
  detail='Co-op · '+detail;
  objective=(v.out?'Spectating · ':'')+n+' enemy HQ'+(n===1?'':'s')+' left';
  squadPanel()
 }
 if(s.coop||!room&&!lesson)detail+=' · '+difficultyNames[s.difficulty];
 objectiveBanner(detail,objective);
 $('mode').textContent=ui.plan?(ui.plan==='concrete'?'Concrete · $10 · Join an edge or cache':B[ui.plan].name+' · '+Rules.span(ui.plan)+'×'+Rules.span(ui.plan)+' concrete'):ui.armed?(ui.armed==='patrol'?'Patrol · Choose point '+(ui.waypoints.length+1):ui.armed==='area'?'Defend · Choose center · '+ui.radius+' m':ui.armed==='escort'?'Select a friendly Hauler, Constructor or Longbow':ui.armed==='work'?'Select a damaged building or construction site':ui.armed==='gather'?'Choose a supply cache':ui.armed==='ping'?'Mark the map for your team':support[ui.armed]?.[0]||'Choose a destination')+' · Esc cancels':'';
 const next=['plant','depot','barracks','factory'].find(k=>!all.some(e=>e.k===k));
 const instruction=next?'Next • '+B[next].name+' · '+Rules.span(next)+'×'+Rules.span(next)+' tiles. Drag to lay concrete [C].':'Select a production building to train units. Use [C] to expand your base.';
 const meter=f=>'<span class="meter"><i style="width:'+clamp(f*100,0,100)+'%"></i></span>';
 $('detail').innerHTML=a?'<small>'+factions[v.f][0]+(sel.length===1&&a.k==='tank'?' · '+Explosions.ranks[a.level]:'')+'</small><h3>'+(sel.length>1?sel.length+' units selected':t.name)+'</h3>'+meter(a.hp/a.max)+'<p>'+(a.queued?'Waiting for construction':a.build?'Building · '+Math.ceil(a.build/10)+'s':a.service?(a.servicing?'Repairing':'To Repair Station')+' · '+Math.ceil(a.hp*100/a.max)+'% HP':a.queue.length?U[a.queue[0].k].name+' · '+Math.ceil(a.queue[0].left*(v.low?3:1)/10)+'s · Queue '+a.queue.length:a.upgrade?'Upgrading · '+Math.ceil(a.upgrade.left/10)+'s':a.duty?dutyNames[a.auto]+(a.duty.radius?' · '+a.duty.radius+' m':''):sel.length>1?'Right-click to move or engage.':a.guard?'Defending nearby. Returns to post when clear.':a.stand&&U[a.k]?.dmg?'Holding position. '+(a.fireAtWill===false?'Fire at will disabled.':'Fires at enemies in range.'):t.info)+'</p>':'<small>'+factions[v.f][0]+'</small><h3>Base operations</h3><p>'+instruction+'</p>';
 const prod=b?Object.values(U).filter(t=>t.home===a.k):[];
 const station=a?.k==='station'&&!a.build;
 $('buildingOrders').hidden=!b;
 productionStrip(b?a:null,v,p);
 if(b){
  $('buildingTitle').textContent=b.name;
  $('buildingHealth').style.width=clamp(100*a.hp/a.max,0,100)+'%';
  $('buildingState').textContent=a.queued?'Queued':a.build?'Building · '+Math.ceil(a.build/10)+'s':
   a.upgrade?'Upgrade · '+Math.ceil(a.upgrade.left/10)+'s':a.queue.length?shortName(a.queue[0].k)+' · '+Math.ceil(a.queue[0].left*(v.low?3:1)/10)+'s':
   Math.ceil(a.hp)+' / '+a.max+' HP'
 }
 const counts=prod.map(u=>a.queue.filter(q=>q.k===u.k).length);
 const sig=JSON.stringify([a?.hp<a?.max,ui.tab,ui.folded,ui.formation,ui.armed,a?.open,a?.tier,a?.repeat,a?.link?.n,!!a?.upgrade,counts,!!a?.queued,fighters.map(e=>[e.auto,e.fireAtWill,e.stand]),ui.tab==='support'?Math.floor(s.t/10):0,ui.ids,ui.plan,!!a?.build,a?.queue.length,v.tech,v.cash>=Rules.concreteCost,Object.keys(B).map(k=>!Rules.allowed(s,p,k)),prod.map(x=>v.cash>=x.cost)]);
 const repairStatus=station&&(v.low?'Offline · Low power':'All ground vehicles · '+units.filter(t=>t.service?.id===a.id).length+' assigned');
 if(station&&$('repairStatus'))$('repairStatus').textContent=repairStatus;
 if(sig===renderKey)return;renderKey=sig;
 const side=$('construction'),fold=side.querySelector('[data-do="fold"]');
 $('blueprints').hidden=ui.folded;
 fold.setAttribute('aria-expanded',String(!ui.folded));fold.setAttribute('aria-label',ui.folded?'Expand construction':'Collapse construction');
 fold.innerHTML=ico('speed');
 for(const tab of side.querySelectorAll('.strip [data-do^="tab:"]')){
  const active=tab.dataset.do==='tab:'+(ui.tab==='support'?'support':'build');
  tab.classList.toggle('on',active);tab.setAttribute('aria-pressed',String(active))
 }
 let content='';
 if(ui.tab==='support'){
 const stats=Rules.supportStats(v);
 const tips={scan:'Reveal a radius of '+stats.radius+' for '+stats.duration/10+' seconds.',
  field:'Restore '+stats.heal*100+'% health to friendly units in a target area.',
  reserve:'Receive $'+fmt(stats.grant)+' in emergency credits.'};
 for(const [k,[name,cool,need,icon]] of Object.entries(support)){
 const wait=Math.ceil(((v.cool[k]||0)-s.t)/10);
 const detail=v.kills<need?v.kills+' / '+need+' kills':wait>0?wait+'s':'Ready';
 content+='<button class="key support" data-do="ability:'+k+'" data-tip="'+tips[k]+' Recharges in '+Math.ceil(cool*(v.tech.uplink?.75:1)/10)+' seconds.">'+ico(icon)+name+'<small>'+detail+'</small></button>';
 }
 }else if(ui.tab==='fortify'){
 content=keyButton('backBuild','Back','home','Base construction')+Rules.forts.map(k=>slot(k,!!Rules.allowed(s,p,k))).join('')
 }else if(ui.tab==='build'){
 content+='<button data-do="slot:concrete" class="key slab '+(Rules.allowed(s,p,'concrete')?'unavailable ':ui.plan==='concrete'?'chosen':'')+'" data-tip="Concrete [C] · Extend your concrete edge or start beside a supply cache. Drag to fill. Shift to repeat."><canvas data-pic="concrete"></canvas>Concrete<small>$'+Rules.concreteCost+'</small></button>';
 for(const k of ['plant','depot','barracks','factory','station','sentry','lab','pad'])content+=slot(k,!!Rules.allowed(s,p,k))
 if(!lesson)content+=keyButton('tab:fortify','Fortify','wall','Walls, gates, bunkers, mines and tank traps.')
 }
 // Building production stays available while choosing blueprints or support.
 const blueprints=$('blueprints');
 if(blueprints.dataset.page!==ui.tab){blueprints.dataset.page=ui.tab;blueprints.scrollTop=0}
 blueprints.innerHTML=content;
 content='';
 if(b){
 if(!a.build){
 if(station)content+=repairPanel(v);
 if(!lesson&&a.k==='gate')content+=keyButton('gate',a.open?'Close gate':'Open gate','wall','Open or close this gate.');
 if(!lesson&&a.k!=='mine')content+=keyButton('manage','Manage<small>'+(a.repeat?'↻ '+shortName(a.repeat):a.upgrade?'Upgrading':a.link?'Group '+a.link.n:'Level '+(a.tier||1))+'</small>','settings','Upgrade, repeat production and link groups.');
 for(const [i,u] of prod.entries())content+=slot(u.k,v.cash<u.cost||u.tech&&!v.tech[u.tech]).replace('</button>',(counts[i]?'<span class="dims">×'+counts[i]+'</span>':'')+'</button>');
 if(prod.length&&a.k!=='depot')content+=keyButton('rally','Rally','campaign','Set a rally point for new units.');
 if(a.queue.length)content+=keyButton('cancel','Cancel ×'+a.queue.length,'close','Refund the last queued unit.');
 }
 if(a.queued)content+=keyButton('unqueue:'+a.id,'Cancel build','close','Cancel this queued site for a full refund.');
 else if(a.build||a.hp<a.max)content+=keyButton('fix','Repair','wrench','Send an idle constructor to repair or complete this structure.');
 if(!a.queued&&a.k!=='hq')content+=keyButton('sell','Sell','cash','Sell this structure and recover part of its cost.');

 }
 // Retain pointer capture while the repair slider is being dragged.
 if(!station||!$('repairAt')||document.activeElement?.id!=='repairAt')$('buildingKeys').innerHTML=content;
 content='';
 if(fighters.length&&!lesson){
 content=unitOrders(fighters,sel)
 }else if(!sel.length||b){
 content=keyButton('army','Army','multiplayer','Select all combat units · F')+
  keyButton('builder','Builder','wrench','Select and center an idle constructor.')+keyButton('center','HQ','home','Center on your Command Center · Space')
 }else if(!lesson){
 content=utilityOrders(sel)
 }else{
 const formation=sel.length>1?keyButton('formation',Rules.formations[ui.formation]+' [G]<small>Formation</small>','formation','Cycle formation for your next move · G'):'';
 content=(!lesson&&sel.some(Rules.vehicle)?keyButton('tactics','Repairs','wrench','Set vehicle repair threshold.'):'')+formation+keyButton('move','Move','campaign','Move to a point without stopping to engage.')+keyButton('attack','Attack','target','Attack-move · Q')+keyButton('stop','Stop','stop','Hold position and fire in range · X')+keyButton('army','Army','multiplayer','Select all combat units · F')+keyButton('builder','Builder','wrench','Select and center an idle constructor.')+keyButton('center','HQ','home','Center on your Command Center · Space');
 }
 $('orders').classList.toggle('utilities',!!(sel.length&&!b&&!lesson&&!fighters.length));
 $('orders').classList.toggle('shortcuts',!sel.length||!!b);
 $('orders').innerHTML='<div class="keys">'+content+'</div>';
 for(const c of $('side').querySelectorAll('canvas[data-pic]'))View.icon(c,c.dataset.pic,Rules.tint(s,p));
 if(station)$('repairStatus').textContent=repairStatus;
 if(lesson)highlightLesson()
}
function orderAt(pos,target,attack=false,extra=false){
 if(ui.armed==='work'||ui.armed==='gather'){
  const work=ui.armed==='work',ids=chosen().filter(a=>a.k===(work?'rig':'hauler')).map(a=>a.id);
  if(work&&(!target||!B[target.k]||target.queued||!Rules.allied(s,ui.me,target.p)||target.build&&target.p!==ui.me||!target.build&&target.hp>=target.max))
   return toast('Select a damaged friendly building or your active construction site.');
  const ore=s.ore.findIndex(n=>n.amount>0&&dist(n,pos)<62);
  if(!work&&ore===-1)return toast('Select a stocked supply cache.');
  if(!issue({cmd:'move',ids,...pos,formation:0,...(work?{target:target.id}:{ore})}))cancelOrder();
  return
 }
 if(dutyNames[ui.armed]){
  const cmd=ui.armed,order={cmd,ids:ui.ids,formation:ui.formation,...pos};
  if(cmd==='patrol'){
   if(!ui.waypoints.length||extra&&ui.waypoints.length<7){ui.waypoints.push(pos);updateHUD();return}
   const [first,second,...rest]=[...ui.waypoints,pos];
   Object.assign(order,first,{x2:second.x,y2:second.y,points:rest})
  }else if(cmd==='area')order.value=ui.radius;
  else{
   if(!target||!Rules.allied(s,ui.me,target.p)||!['rig','hauler','siege'].includes(target.k))return toast('Choose a friendly Hauler, Constructor or Longbow');
   order.target=target.id
  }
  if(!issue(order)){ui.ping={...pos,t:performance.now()/1000};cancelOrder()}
  return
 }
 if(ui.armed==='ping'){issue({cmd:'ping',...pos});cancelOrder();return}
 if(support[ui.armed]){if(!issue({cmd:"support",k:ui.armed,...pos}))cancelOrder();return}
 const a=chosen()[0];if(!a)return;
 if(B[a.k]){
  if(a.build||a.k==='depot'||!Rules.exitZone(a.k,a))return;
  issue({cmd:'rally',id:a.id,...pos})
 }
 else{
 const ore=s.ore.findIndex(n=>dist(n,pos)<62);
 issue({cmd:'move',ids:ui.ids,...pos,attack,formation:ui.formation,target:target?.id,ore})
 }
 ui.ping={...pos,t:performance.now()/1000,red:attack||target?.p!==undefined&&!Rules.allied(s,ui.me,target.p)};ui.armed=null;sound('order')
}
function cancelOrder(){ui.pourStart=null;ui.plan=ui.armed=null;ui.box=null;updateHUD()}
function doAction(a){
 if(lesson&&(!opened||opened==='tree')&&!['pause','manual','back'].includes(a))return lessonAction(a);
 const [cmd,k]=a.split(':'),e=s&&chosen()[0];
 if(s?.spectate&&!opened&&!['pause','manual','visit','center','speed','map','objective'].includes(cmd))return;
 if(s?.coop&&s.ps[ui.me].out&&!opened&&!['pause','ally','manual','center','map','objective'].includes(cmd))return toast('Spectating your team')
 switch(cmd){
 case 'map':tacticalMap(!ui.mapOpen);break;
 case 'objective':objectiveState.remaining=objectiveState.remaining>0?0:10000;updateHUD();break;
 case 'profile':if(CommandHUD.profiles.includes(k)){editingProfile=k;settings('Interface')}break;
 case 'defaultScale':uiProfiles[editingProfile]=100;save('hudScales',uiProfiles);scaleHUD();updateScaleDemo();break;
 case 'back':back();break;
 case 'report':report(Number(k));break;
 case 'manage':manage(e);break;
 case 'upgrade':case 'repeat':case 'gate':case 'link':{
  if(e){
   const order=cmd==='link'?{cmd:'reinforce',value:+k,ids:group[k]||[]}:{cmd,k};
   if(issue({...order,id:e.id}))break
  }
  if(opened==='manage')close();break
 }
 case 'tactics':tactics();break;
 case 'duty':
  ui.radius=Number($('radius').value);ui.waypoints=[];ui.armed=k;ui.plan=null;close();break;
 case 'repairGroup':
  issue({cmd:'unitrepair',ids:ui.ids,value:k==='fleet'?-1:Number($('serviceLimit').value)});close();break;
 case 'allArmy':close();doAction('army');break;
 case 'tutorial':openTraining();break;
 case 'resume-training':startTraining(read('training',null));break;
 case 'new-training':startTraining();break;
 case 'retry-training':retryLesson();break;
 case 'restart-training':dialog('confirm','Restart tutorial?','<p>Go back to the first step? Your normal battle save stays intact.</p>',btn('back','Keep playing')+btn('new-training','Restart','','btn primary'),'narrow');break;
 case 'leave-training':if(lesson.persisted)home();else dialog('confirm','Leave training?','<p>Your browser could not save the checkpoint.</p>',btn('back','Stay')+btn('home','Leave','','btn primary'),'narrow');break;
 case 'first-operation':current=0;deploy();break;
 case 'campaign':campaign();break;
 case 'pick':current=Number(k);campaign();break;
 case 'deploy':deploy();break;
 case 'advance':current=s.mission+1;deploy(s.difficulty);break;
 case 'skirmish':if(ended)home();skirmish();break;
 case 'control':setup.spectate=k==='cpu';skirmish();break;
 case 'battle':{
  const config={...setup,mode:'skirmish'};
  if(setup.spectate)config.cpuFactions=Array.from({length:setup.count},(_,i)=>cpuFaction(i));
  begin(config);break
 }
 case 'visit':visitCPU(Number(k));break;
 case 'speed':ui.watchSpeed=ui.watchSpeed===4?1:ui.watchSpeed*2;break;
 case 'manual':manual();break;
 case 'settings':settings(k);break;
 case 'preview':previewRank(Number(k));break;
 case 'radio':{
  if(opts.muted||!opts.radio){$('voiceSample').hidden=false;$('voiceSample').textContent='Unmute audio and turn up Unit voices to preview.';break}
  radio(k,'ready',true);break
 }
 case 'sample':{
  if(opts.muted||!opts.volume){$('sampleStatus').textContent='Unmute and raise Sound effects to listen.';break}
  const status=$('sampleStatus');
  status.textContent=BattleAudio.failed()?'Audio unavailable in this browser.':BattleAudio.ready()?'Playing '+k+'…':'Loading audio…';
  BattleAudio.preview(k);
  setTimeout(()=>{if(status.isConnected)status.textContent=BattleAudio.failed()?'Could not decode the audio.':''},1250);
  break
 }
 case 'upload':$('tracks').click();break;
 case 'play':soundtrack.toggle();break;
 case 'next':soundtrack.next();break;
 case 'restore-music':soundtrack.playlist([]);settings('Audio');break;
 case 'mute':opts.muted=!opts.muted;volume();main();break;
 case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>toast('Fullscreen is unavailable in this window.'));break;
 case 'multi':multiplayer();break;
 case 'match':{
  const code=$('joincode').value;setup.coop=k==='true';multiplayer();$('joincode').value=code;break
 }
 case 'ally':{
  const ally=s.ps[Number(k)];
  if(s.coop&&ally&&!ally.ai)focusField(ally.ping?.until>s.t?ally.ping:ally);
  break
 }
 case 'ping':
  if(s?.coop&&!s.ps[ui.me].out){ui.plan=null;ui.armed='ping';updateHUD()}
  break;
 case 'host':case 'join':case 'rejoin':connect(cmd);break;
 case 'copy':{
  const code=room.code;
  if(navigator.clipboard)navigator.clipboard.writeText(code).then(()=>toast('Room code copied')).catch(()=>toast(code));
  else toast('Room code · '+code);
  break
 }
 case 'launch':request({op:'launch',token:room.token,code:room.code}).then(sync).catch(err=>toast(err.message));break;
 case 'pause':pause();break;
 case 'home':home();break;
 case 'quit':dialog('confirm','Leave battle?',room?'<p>Your forces will surrender.</p>':'<p>Unsaved progress in this battle will be lost.</p>',btn('back','Stay')+btn('home','Leave','','btn primary'),'narrow');break;
 case 'save':{
  if(save('save',{...s,controlGroups:group})){
   screenEl.querySelector('[data-do="load"]').disabled=false;
   toast('Battle saved in this browser.')
  }else toast('Save failed. Browser storage unavailable.');
  break
 }
 case 'load':{const b=soloSave();if(b)begin(b.config,b);else toast('Saved battle unavailable.');break}
 case 'again':begin(s.config);break;
 case 'groups':assigning=!assigning;break;
 case 'bind':if(assigning&&groupKeys.includes(k))storeGroup(k);break;
 case 'recall':if(groupKeys.includes(k))recallGroup(k);break;
 case 'tree':tree();break;
 case 'branch':tree(Number(k));break;
 case 'auto':issue({cmd,k,ids:ui.ids,formation:ui.formation});cancelOrder();break;
 case 'fire':issue({cmd,ids:ui.ids,value:chosen().some(a=>U[a.k]?.dmg&&a.fireAtWill===false)?1:0});break;
 case 'hold':{
  const ids=chosen().filter(a=>U[a.k]?.dmg).map(a=>a.id);
  if(ids.every(id=>living(s,id).stand))issue({cmd:'auto',k:'off',ids});
  else issue({cmd:'stop',ids});
  cancelOrder();break
 }
 case 'unqueue':issue({cmd,id:Number(k)});break;
 case 'locate':{const site=living(s,Number(k));if(site){focusField(site);selectUnits([site.id])}break}
 case 'research':case 'abort':issue({cmd,k});break;
 case 'fold':ui.folded=!ui.folded;break;
 case 'backBuild':case 'tab':ui.folded=false;ui.tab=k||'build';cancelOrder();break;
 case 'ability':{
 const v=s.ps[ui.me];
 if(v.kills<support[k][2]||v.cool[k]>s.t||k==='reserve')issue({cmd:'support',k});
 else{ui.armed=k;ui.plan=null}
 break}
 case 'slot':
 if(B[k]||k==='concrete'){if(ui.plan===k){cancelOrder();break}ui.folded=false;ui.tab=Rules.forts.includes(k)?'fortify':'build';const why=Rules.allowed(s,ui.me,k);if(why){toast(why);break}ui.plan=k;ui.armed=null}
 else if(e)issue({cmd:'train',id:e.id,k});break;
 case 'sell':case 'cancel':if(e)issue({cmd,id:e.id});break;
 case 'work':case 'gather':case 'move':case 'attack':case 'rally':
 if(!e||B[e.k]&&cmd!=='rally')return toast('Select mobile units first.');
 ui.armed=cmd;ui.plan=null;break;
 case 'stop':issue({cmd,ids:ui.ids});cancelOrder();break;
 case 'formation':
  if(chosen().filter(a=>U[a.k]).length<2)return toast('Select a group first.');
  ui.formation=(ui.formation+1)%Rules.formations.length;
  toast('Next move · '+Rules.formations[ui.formation],1050);break;
 case 'army':selectUnits(own(s,ui.me).filter(a=>U[a.k]?.dmg).map(a=>a.id));break;
 case 'center':focusField(s.ps[ui.me]);break;
 case 'fix':case 'builder':{
 const rig=own(s,ui.me).find(a=>a.k==='rig'&&!a.task);
 if(!rig){toast('No idle constructor. Train one at your Command Center.');break}
 if(cmd==='builder'){selectUnits([rig.id]);focusField(rig)}
 else if(e)issue({cmd:'move',ids:[rig.id],target:e.id,x:e.x,y:e.y});break}
 }
 if(s)updateHUD()
}
document.addEventListener('click',ev=>{
 const btn=ev.target.closest('button[data-do]');if(!btn)return;if(btn.dataset.do==='play')BattleAudio.start(opts);else audio();if(!lesson&&!/^(sample|preview):/.test(btn.dataset.do))sound('ui');$('hint').hidden=true;doAction(btn.dataset.do)
});
document.addEventListener('pointerover',ev=>{
 const b=ev.target.closest('[data-tip]'),a=$('hint');a.hidden=true;
 if(lesson||!b||!opts.hints||ev.pointerType==='touch'||!s||opened||!matchMedia('(any-hover: hover)').matches)return;
 const k=b.dataset.tip,t=types[k];
 a.innerHTML=t?'<h3>'+t.name+'</h3><p>'+t.info+'</p><small>$'+fmt(t.cost)+' · '+t.time/10+' s'+(t.power?' · '+(t.power>0?'+':'')+t.power+' power':'')+'</small><p class="gold">'+(B[k]?Rules.allowed(s,ui.me,k):t.tech&&!s.ps[ui.me].tech[t.tech]?'Requires '+tech[t.tech][0]:'')+'</p>':k;
 a.hidden=false;const r=b.getBoundingClientRect(),panel=b.closest('#side section');
 const x=panel?panel.getBoundingClientRect().left-a.offsetWidth-9:r.left;
 const y=panel?r.top:r.top-a.offsetHeight-12;
 a.style.left=clamp(x,4,innerWidth-a.offsetWidth-5)+'px';a.style.top=clamp(y,5,innerHeight-a.offsetHeight-5)+'px'
});

function hit(x,y){
 let pick,best=Infinity;
 for(const a of s.es){
 if(!seen(s,ui.me,a))continue;
 const pt=View.screen(a),r=types[a.k].r;
 const score=Math.hypot((pt.x-x)/View.cam.z,(pt.y-y)/View.cam.z-(B[a.k]?r*.39:a.k==='wing'?61:11))/(B[a.k]?r*1.08:Math.max(21,r*1.32));
 if(score<1.1&&score<best){best=score;pick=a}
 }
 return pick
}
const fingers=new Map();let drag=null,multiTouch=false,lastTap=null,edgePointer=null;
function selectType(a,add=false){
 const ids=own(s,ui.me).filter(t=>{
  const b=View.screen(t);
  return t.k===a.k&&b.x>0&&b.y>0&&b.x<innerWidth&&b.y<innerHeight
 }).map(t=>t.id);
 selectUnits([...new Set([...(add?chosen().filter(t=>U[t.k]).map(t=>t.id):[]),...ids])])
}
// Keep edge scrolling off interactive panels while choosing commands.
window.addEventListener('pointermove',ev=>{
 edgePointer=ev.pointerType==='mouse'&&s&&!opened&&!ev.buttons&&!ev.target.closest?.('#side,#console')?{x:ev.clientX,y:ev.clientY}:null
},true);
window.addEventListener('pointerdown',()=>edgePointer=null,true);
document.addEventListener('pointerleave',()=>edgePointer=null);
document.addEventListener('visibilitychange',()=>edgePointer=null);
field.oncontextmenu=e=>e.preventDefault();
field.onpointerdown=e=>{
 if(!s||opened||ui.mapOpen)return;audio();
 field.setPointerCapture(e.pointerId);
 fingers.set(e.pointerId,[e.x,e.y]);
 if(fingers.size>1){multiTouch=true;ui.pourStart=ui.box=drag=null;return}
 drag={x:e.x,y:e.y,lastX:e.x,lastY:e.y,button:e.button,touch:e.pointerType==='touch'};
 ui.pourStart=!lesson&&ui.plan==='concrete'&&e.button===0?Rules.snap(View.world(e.x,e.y)):null;
 ui.pointer={x:e.x,y:e.y}
};
field.onpointermove=e=>{
 if(!s||opened)return;
 ui.pointer={x:e.x,y:e.y};
 if(multiTouch){
 const old=fingers.get(e.pointerId),other=[...fingers.entries()].find(([id])=>id!==e.pointerId)?.[1];
 if(old&&other){
 const r0=Math.hypot(old[0]-other[0],old[1]-other[1]),r1=Math.hypot(e.x-other[0],e.y-other[1]);
 View.pan((old[0]-e.x)/2,(old[1]-e.y)/2);View.cam.z=clamp(View.cam.z*r1/Math.max(1,r0),.44,2.1)
 }
 fingers.set(e.pointerId,[e.x,e.y]);return
 }
 if(drag){
 if(s.spectate||drag.button===1||drag.button===2&&Math.hypot(drag.x-e.x,drag.y-e.y)>6){
 drag.pan=true;View.pan(drag.lastX-e.x,drag.lastY-e.y);drag.lastX=e.x;drag.lastY=e.y;return
 }
 if(!drag.button&&Math.hypot(drag.x-e.x,drag.y-e.y)>7&&!ui.plan)ui.box={x:drag.x,y:drag.y,x2:e.x,y2:e.y}
 }
 ui.hover=hit(e.x,e.y)?.id;
 field.style.cursor=ui.plan||ui.armed?'crosshair':ui.hover?'pointer':'default'
};
field.onpointerup=e=>{
 fingers.delete(e.pointerId);
 if(multiTouch){if(!fingers.size)multiTouch=false;return}
 const d=drag,start=ui.pourStart;drag=ui.pourStart=null;if(!s||s.spectate||opened||!d||d.pan||d.button===1)return;
 const pos=View.world(e.x,e.y),target=hit(e.x,e.y);
 if(lesson)return lessonClick(pos,target,e);
 if(d.button===2){
 if(ui.plan||ui.armed)cancelOrder();else orderAt(pos,target);
 return
 }
 if(ui.plan){
  if(ui.plan==='concrete'){
   if(!start)return;
   const end=Rules.snap(pos),order={cmd:'concrete',...start,x2:end.x,y2:end.y};
   const plan=Rules.pourPlan(s,ui.me,order);
   if(plan.reason){sound('deny');toast(plan.reason);return}
   if(!issue(order)){
    if(plan.tiles.length>1||plan.blocked.length)toast(plan.tiles.length+' laid · $'+plan.cost+(plan.blocked.length?' · '+plan.blocked.length+' blocked':''),1250);
    if(!e.shiftKey)cancelOrder()
   }
  }else{
   const cell=Rules.placement(s,ui.me,ui.plan,pos),why=Rules.allowed(s,ui.me,ui.plan,cell);
   if(why){sound('deny');toast(why);return}
   if(!issue({cmd:'build',k:ui.plan,...cell})&&!e.shiftKey)cancelOrder()
  }
  return
 }
 if(ui.box){
 const {x,y,x2,y2}=ui.box;ui.box=null;
 const ids=own(s,ui.me).filter(a=>{const b=View.screen(a);return U[a.k]&&b.x>=Math.min(x,x2)&&b.x<=Math.max(x,x2)&&b.y>=Math.min(y,y2)&&b.y<=Math.max(y,y2)}).map(a=>a.id);
 selectUnits([...new Set([...(e.shiftKey?ui.ids:[]),...ids])]);return
 }
 if(ui.armed||d.touch&&ui.ids.length&&target?.p!==ui.me){orderAt(pos,target,ui.armed==='attack',e.shiftKey);return}
 if(target?.p===ui.me){
 if(U[target.k]){
  const now=performance.now();
  if(lastTap?.id===target.id&&now-lastTap.time<=365){lastTap=null;selectType(target,e.shiftKey);return}
  lastTap={id:target.id,time:now}
 }
 if(e.shiftKey&&U[target.k])selectUnits(ui.ids.includes(target.id)?ui.ids.filter(x=>x!==target.id):[...chosen().filter(x=>U[x.k]).map(x=>x.id),target.id]);
 else selectUnits([target.id])
 }else selectUnits([])
};
field.ondblclick=e=>{
 if(!s||s.spectate||opened||lesson||ui.plan||ui.armed)return;
 const a=hit(e.x,e.y);if(a&&a.p===ui.me&&U[a.k])selectType(a,e.shiftKey)
};
field.onpointercancel=()=>{edgePointer=lastTap=drag=ui.pourStart=ui.box=null;fingers.clear();multiTouch=false};
field.onpointerleave=()=>{if(!drag)ui.pointer=null;ui.hover=null};
field.addEventListener('wheel',e=>{
 if(!s||opened)return;e.preventDefault();
 const pt=View.world(e.x,e.y);View.cam.z=clamp(View.cam.z*Math.exp(-e.deltaY*.00136),.44,2.1);
 const q=View.screen(pt);View.pan(q.x-e.x,q.y-e.y)
},{passive:false});
function mapOrder(pos,extra=false){
 // Snap commands that require a specific target to the nearest eligible map icon.
 const mode=ui.armed;
 let target;
 if(['work','escort','gather'].includes(mode)){
  const nearby=mode==='gather'?s.ore.filter(o=>o.amount>0):
   s.es.filter(a=>a.hp>0&&Rules.allied(s,ui.me,a.p)&&(mode==='escort'?['rig','hauler','siege'].includes(a.k):
    B[a.k]&&!a.queued&&(a.build?a.p===ui.me:a.hp<a.max)));
  const hit=nearby.filter(a=>dist(a,pos)<155).sort((a,b)=>dist(a,pos)-dist(b,pos))[0];
  if(hit){
   pos={x:hit.x,y:hit.y};
   if(mode!=='gather')target=hit
  }
 }
 orderAt(pos,target,mode==='attack',extra)
}
$('mini').oncontextmenu=e=>e.preventDefault();
$('mini').onpointerdown=e=>{
 const pos=View.miniPoint(e.x,e.y);
 if(lesson&&(e.button===2||ui.armed)){lessonClick(pos,null,e);return}
 if(!s.spectate&&!s.ps[ui.me].out&&(e.button===2||ui.armed))mapOrder(pos,e.shiftKey);
 else{focusField(pos);$('mini').setPointerCapture(e.pointerId)}
};
$('mini').onpointermove=e=>{if($('mini').hasPointerCapture(e.pointerId))focusField(View.miniPoint(e.x,e.y))};
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(ui.mapOpen){
  if(k==='m'||k==='escape'){e.preventDefault();if(!e.repeat)tacticalMap(false)}
  return
 }
 if(k==='m'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!lesson&&!opened&&s){e.preventDefault();tacticalMap(true);return}
 if(k==='t'&&opened==='tree'&&!e.repeat){back();return}
 if(k==='escape'){
 if(!opened&&assigning){assigning=false;groupBar();return}
 if(opened)back();else if(lesson)pause();else if(s){if(ui.plan||ui.armed)cancelOrder();else pause()}
 return
 }
 if(opened||!s||e.target.matches?.('input:not([type=range]),select'))return;
 const digit=/^(?:Digit|Numpad)[1-9]$/.test(e.code)?e.code.slice(-1):groupKeys.includes(k)?k:null;
 if(digit&&!e.altKey&&!e.metaKey){
  e.preventDefault();
  if(e.repeat||lesson)return;
  if(s.spectate){if(!e.ctrlKey&&!e.shiftKey&&Number(digit)<=4)doAction('visit:'+(Number(digit)-1));return}
  if(s.ps[ui.me].out)return;
  if(e.ctrlKey||e.shiftKey||assigning)storeGroup(digit);
  else recallGroup(digit);
  return
 }
 if(e.target.matches?.('input')||e.ctrlKey||e.altKey||e.metaKey)return;
 if(k===' '||k.startsWith('arrow'))e.preventDefault();
 hotkeys.add(k);if(e.repeat)return;
 if(s.spectate){if(k===' ')doAction('center');return}
 const a={' ':'center',t:'tree',q:'attack',v:'ping',b:'tab:build',c:'slot:concrete',f:'army',g:'formation',x:'stop'}[k];if(a)doAction(a)
});
window.onkeyup=e=>hotkeys.delete(e.key.toLowerCase());
window.onblur=()=>{hotkeys.clear();ui.pointer=null;field.onpointercancel()};
window.onresize=()=>{scaleHUD();View.resize(opts);if(lesson)focusLesson()};
let last=performance.now(),acc=0,ended=false,lastHUD=0;
function advance(){
 ui.prev.clear();for(const e of s.es)if(U[e.k])ui.prev.set(e.id,{x:e.x,y:e.y,dir:e.dir,turret:e.turret??e.dir});
 if(room)while(room.log.length&&room.log[0][1]<=s.t+1){
 const [,frame,p,c]=room.log.shift();const why=Rules.action(s,p,c);if(p===ui.me&&room.horizon-frame<30){if(why)toast(why);else if(room.horizon-frame<4)acknowledge(c)}
 if(!why&&c.cmd==='ping'&&room.horizon-frame<30){toast(s.ps[p].name+' marked the map',1700);sound('scan')}
 }
 if(lesson&&!lesson.waiting&&['attack','finish'].includes(trainingStep().id))s.ps[0].scan.until=s.t+180;
 const startId=s.seq;
 Rules.step(s);
 if(s.seq>startId)for(const a of own(s,ui.me))if(a.id>=startId&&a.joinGroup)(group[a.joinGroup]??=[]).push(a.id);
 if(!opened&&!s.spectate&&(!room||room.horizon-s.t<4)){
  const hits=s.es.filter(a=>a.p===ui.me&&a.hurt===s.t);
  const losses=s.fx.filter(a=>a.t===s.t&&a.destroyed&&a.p===ui.me);
  if(hits.some(a=>B[a.k])||losses.some(a=>B[a.k]))radio('rig','base');
  else if(hits.length||losses.length)radio((hits[0]||losses[0]).k,'alarm')
 }
 if(ui.opts.effects&&!opened&&(!room||room.horizon-s.t<4))View.track(s,ui);
 if(!opened&&(!room||room.horizon-s.t<4)){BattleAudio.field(s,ui.me);soundtrack.field(s,ui.me)}
}
function frame(now){
 requestAnimationFrame(frame);
 const dt=Math.max(0,Math.min(280,now-last));last=now;if(!s||ended||opened&&!room)return;
 if(!opened&&!ui.mapOpen&&!document.hidden&&objectiveState.remaining>0)objectiveState.remaining=Math.max(0,objectiveState.remaining-dt);
 if(!opened&&!ui.mapOpen){
 const step=opts.scroll*.013*dt;
 const k=(a,b)=>Number(hotkeys.has(a)||hotkeys.has(b));
 let x=k('d','arrowright')-k('a','arrowleft'),y=k('s','arrowdown')-k('w','arrowup');
 if(!lesson&&opts.edge&&edgePointer&&!drag&&!document.hidden){
  const edge=(a,max)=>clamp((a-max+24)/20,0,1)-clamp((24-a)/20,0,1);
  x+=edge(edgePointer.x,innerWidth);y+=edge(edgePointer.y,innerHeight)
 }
 if(x||y)View.pan(x*step,y*step)
 }
 acc+=dt*(room?1:s.spectate?ui.watchSpeed:lesson?.waiting?(trainingStep().id==='move'?1.5:2.5):opts.speed);
 if(room){
 let n=0;while(s.t<room.horizon&&(acc>=100||room.horizon-s.t>3)&&n++<100&&s.winner===null){advance();acc=Math.max(0,acc-100)}
 acc=Math.min(200,acc)
 }else while(acc>=100&&s.winner===null){advance();acc-=100}
 if(lesson){
  if(lesson.waiting)progressTraining();
  if(ended||opened)return;
  placePin()
 }
 if(now-lastHUD>150){updateHUD();lastHUD=now}
 View.draw(s,ui,clamp(acc/100,0,1),now/1000);
 if(s.winner!==null||!s.spectate&&!s.coop&&s.ps[ui.me].out)conclude()
}
requestAnimationFrame(frame);
