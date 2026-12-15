// Music is local to the listener. No playback state enters a save or a room.
globalThis.createSoundtrack=(changed,makePlayer=()=>new Audio())=>{
 const track=(name,file,trim=1)=>({name,url:'assets/'+file+'.mp3',trim});
 const lists={
  menu:[track('Surveillance Protocol','surveillance-protocol')],
  base:[track('Watchful Silence','watchful-silence',.95),track('Radio Silence','radio-silence',.94),
        track('Watchful Silence II','watchful-silence-ii',.90),track('Radio Silence II','radio-silence-ii',.92)],
  action:[track('Mechanical March','mechanical-march',.98),track('Mechanical March II','mechanical-march-ii',.84),
          track('Tactical Reset','tactical-reset',.92)],
  local:[]
 };
 const positions={menu:-1,base:-1,action:-1,local:-1};
 const players=[makePlayer(),makePlayer()];
 let phase='menu',current=null,old=null,gain=0,hidden=false,paused=false,blocked=false;
 let lastShot=-Infinity,fade=0,serial=0,quietTimer=null;
 const enabled=()=>!paused&&!hidden&&gain>0;
 const group=()=>lists.local.length?'local':phase;
 function notify(){
  if(!current)return;
  const {media,item,kind}=current;
  changed({title:item.name,kind,number:positions[kind]+1,total:lists[kind].length,
   playing:!media.paused,quiet:quietTimer!==null,muted:gain===0,blocked,failed:!!media.error})
 }
 function setLevel(channel,fraction){
  channel.fraction=fraction;
  channel.media.volume=gain*channel.item.trim*fraction
 }
 function release(channel){
  if(!channel)return;
  const {media,item,kind}=channel;
  media.pause();
  // Later skirmishes can reach the music beyond the opening bars.
  if(kind==='base'||kind==='action'){
   item.resume=media.currentTime>2&&media.duration-media.currentTime>8?media.currentTime:0
  }
  media.removeAttribute('src');media.load()
 }
 function stopFade(){
  if(fade)cancelAnimationFrame(fade);
  fade=0;release(old);old=null
 }
 function crossfade(){
  const target=current,from=old,initial=from?.fraction;
  const start=performance.now(),length=target.fadeMs;
  const frame=now=>{
   const t=Math.max(0,Math.min(1,(now-start)/length));
   // Ease both ends of the equal-power fade, even when starting from silence.
   const angle=t*t*(3-2*t)*Math.PI/2;
   setLevel(target,Math.sin(angle));
   if(from)setLevel(from,initial*Math.cos(angle));
   if(t<1)fade=requestAnimationFrame(frame);
   else{target.fadeMs=0;stopFade()}
  };
  fade=requestAnimationFrame(frame)
 }
 function play(){
  if(quietTimer!==null||!enabled()||!current.media.paused)return;
  const id=++serial;
  blocked=false;
  current.media.play().catch(error=>{
   if(id!==serial||error.name==='AbortError')return;
   blocked=error.name==='NotAllowedError';stopFade();notify()
  })
 }
 function select(){
  const kind=group(),list=lists[kind];
  const enteringCombat=kind==='action'&&current?.kind!=='action';
  const returning=kind==='base'&&(quietTimer!==null||current?.kind==='action');
  if(quietTimer!==null){clearTimeout(quietTimer);quietTimer=null}
  // When a second transition interrupts the first, keep the louder channel
  // at its actual level instead of snapping the incoming one to full volume.
  ++serial;
  if(old&&old.fraction>current.fraction)[current,old]=[old,current];
  stopFade();old=current;
  if(!enabled()||old?.media.paused||old?.media.ended)stopFade();
  positions[kind]=(positions[kind]+1)%list.length;
  const item=list[positions[kind]],media=players.find(a=>a!==old?.media);
  const fadeMs=enteringCombat?5000:returning?3000:old?1900:0;
  current={kind,item,media,fadeMs,fraction:fadeMs?0:1};
  media.preload='none';media.loop=list.length===1;
  media.src=item.url;
  if(item.resume)media.currentTime=item.resume;
  setLevel(current,current.fraction);
  blocked=false;play();notify()
 }
 for(const media of players){
  media.addEventListener('playing',()=>{
   if(media!==current?.media||!enabled())return;
   blocked=false;if(current.fadeMs&&!fade)crossfade();notify()
  });
  media.addEventListener('error',()=>{
   if(media===current?.media){stopFade();notify()}
  });
  media.addEventListener('ended',()=>{
   if(media!==current?.media||!media.ended||quietTimer!==null)return;
   // Only natural endings of built-in base tracks can leave room for ambience.
   if(current.kind==='base'&&Math.random()<.5){
    stopFade();
    quietTimer=setTimeout(select,15000+Math.random()*15000);
    notify()
   }else select()
  })
 }
 function sync(){
  if(!current){select();return}
  if(!enabled()){
   ++serial;stopFade();current.media.pause();
   if(current.fadeMs)setLevel(current,0)
  }else{
   setLevel(current,current.fraction);
   if(old)setLevel(old,old.fraction);
   play()
  }
  notify()
 }
 function scene(kind){
  if(kind!=='action')lastShot=-Infinity;
  if(kind===phase)return;
  phase=kind;
  if(!lists.local.length)select()
 }
 function field(s,p){
  // Use allied fire and hits, including fatal hits. A remote CPU fight in
  // the fog, a demolished building or a recon ping cannot start this cue.
  // A full-map spectator can see fights between any pair of CPUs.
  const team=id=>s.spectate||Rules.allied(s,p,id);
  const contact=s.fx.some(f=>f.t===s.t&&f.kind==='shot'&&team(f.p))||
   s.es.some(e=>e.hurt===s.t&&team(e.p))||
   s.fx.some(f=>f.t===s.t&&f.kind==='blast'&&team(f.p)&&s.fx.some(q=>q.t===s.t&&q.kind==='shot'&&q.target===f.source));
  if(contact)lastShot=s.t;
  scene(s.t-lastShot<120?'action':'base')
 }
 return {
  scene,field,notify,
  volume(options,isHidden){
   gain=options.muted?0:Math.min(1,Math.max(0,options.music/100));
   hidden=isHidden;sync()
  },
  gesture(){if(enabled()&&current.media.paused&&!current.media.error)play()},
  toggle(){if(quietTimer!==null){select();return}paused=!current.media.paused;sync()},
  next(){if(lists[group()].length>1)select()},
  playlist(files){
   const previous=lists.local;
   lists.local=files.map(f=>({name:f.name,url:URL.createObjectURL(f),trim:1}));
   positions.local=-1;paused=false;select();
   for(const item of previous)URL.revokeObjectURL(item.url)
  },
  get local(){return lists.local.length}
 }
};
