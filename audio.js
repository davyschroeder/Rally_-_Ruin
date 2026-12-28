// Local effects mixer. All variation is cosmetic. No rank or simulation RNG is read here.
globalThis.BattleAudio = (() => {
 const bank=globalThis.RRBank;
 let ctx, master, blastBus, decoded, loading, options, failed=false, generation=0;
 const loops=new Map(), playing=new Set(), lastPlayed=new Map();
 const blasts=new Set(),recent=new Map();
 const profiles={
  // Main pitch, near-field lowpass (Hz), air layer gain and length (s).
  cannon:  {pitch:.89, cut:2150, air:.44, length:.15},
  impact:  {pitch:1.11,cut:2350, air:.68, length:.115},
  wreck:   {pitch:.91, cut:2250, air:.53, length:.32},
  collapse:{pitch:.84, cut:1770, air:.36, length:.55}
 };
 const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
 const combatCues={team:'burst',tank:'cannon',siege:'cannon',sentry:'autocannon',rover:'autocannon',wing:'launch',lancer:'launch'};

 function set(opts) {
  options=opts;
  if (master) master.gain.setTargetAtTime(opts.muted||document.hidden?0:opts.volume*.011,ctx.currentTime,.018);
 }
 // Decode once after a user gesture. The embedded bank works from file URLs too.
 function start(opts) {
  if(failed)return;
  if(!ctx) {
   try {
    ctx=new AudioContext({latencyHint:'interactive'});
    master=ctx.createGain();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-11;
    limiter.knee.value=9;
    limiter.ratio.value=8;
    limiter.attack.value=.003;
    limiter.release.value=.18;
    // The compressor can overshoot on simultaneous transients. Leave the
    // normal mix linear and round off only the last few dB of peak level.
    const safety=ctx.createWaveShaper();
    safety.curve=Float32Array.from({length:1025},(_,i)=>{
     const x=(i-512)/512;
     return Math.abs(x)<.75?x:Math.sign(x)*(.75+.16*Math.tanh((Math.abs(x)-.75)/.16))
    });
    master.connect(limiter).connect(safety).connect(ctx.destination);
    // Keep the low end from driving the limiter when several shells land.
    blastBus=ctx.createBiquadFilter();
    blastBus.type='highpass';blastBus.frequency.value=35;blastBus.Q.value=-3;
    const body=ctx.createBiquadFilter();
    body.type='peaking';body.frequency.value=320;body.Q.value=.72;body.gain.value=2;
    blastBus.connect(body).connect(master);
    set(opts);
    const bytes=Uint8Array.from(atob(bank.mp3),ch=>ch.charCodeAt(0));
    loading=ctx.decodeAudioData(bytes.buffer).then(audio=>{
     decoded=audio;
     bank.mp3='';
    }).catch(()=>{failed=true});
   }catch{failed=true;return}
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
 }
 function source(name,gain,pan,rate,loop=false,delay=0,cutoff=19000) {
  const [offset,length]=bank.spans[name];
  const src=ctx.createBufferSource(),amp=ctx.createGain(),lr=ctx.createStereoPanner();
  const t=ctx.currentTime+delay;
  src.buffer=decoded;
  src.playbackRate.value=rate;
  amp.gain.value=gain;
  lr.pan.value=limit(pan,-.88,.88);
  if(cutoff<18000) {
   const filter=ctx.createBiquadFilter();
   filter.type='lowpass';filter.frequency.value=cutoff;
   src.connect(filter).connect(amp);
  }else src.connect(amp);
  amp.connect(lr).connect(master);
  src.onended=()=>{playing.delete(src);src.disconnect();amp.disconnect();lr.disconnect()};
  if(loop){
   src.loop=true;src.loopStart=offset;src.loopEnd=offset+length;
   src.start(t,offset);
  }else{
   playing.add(src);
   // Explicit stop prevents fast playback from leaking into the adjacent cue.
   src.start(t,offset);
   src.stop(t+length/rate);
  }
  return {src,amp,lr};
 }
 // One voice per blast. All layers share a position, distance filter and fade.
 function blast(name,gain,pan,delay,cutoff,pitch=1) {
  const now=ctx.currentTime,profile=profiles[name];
  const zone=name+Math.round(limit(pan*2,-1,1));
  const heavy=name==='wreck'||name==='collapse';
  if(now-(recent.get(zone)??-1)<.115||blasts.size>=(heavy?18:14))return;
  recent.set(zone,now);
  let busy=0;
  for(const voice of blasts)if(now-voice.time<.38)busy++;
  const t=now+delay,rate=profile.pitch*pitch*(.93+Math.random()*.14);
  const filter=ctx.createBiquadFilter(),amp=ctx.createGain(),lr=ctx.createStereoPanner();
  filter.type='lowpass';filter.Q.value=-3;
  filter.frequency.value=Math.min(profile.cut,cutoff);
  amp.gain.value=gain*.82/Math.sqrt(1+busy*.82);
  lr.pan.value=limit(pan,-.88,.88);
  filter.connect(amp).connect(lr).connect(blastBus);
  const voice={time:t,amp,sources:new Set()};
  blasts.add(voice);
  // Trim the existing bank in buffer time, then fade in playback time.
  function layer(key,at,speed,volume,offset=0,length=Infinity,attack=.002,release=.06) {
   const [start,span]=bank.spans[key],duration=Math.min(length,span-offset)/speed;
   const src=ctx.createBufferSource(),env=ctx.createGain(),when=t+at;
   src.buffer=decoded;src.playbackRate.value=speed;
   env.gain.setValueAtTime(0,when);
   env.gain.linearRampToValueAtTime(volume,when+attack);
   env.gain.setValueAtTime(volume,when+duration-release);
   env.gain.linearRampToValueAtTime(0,when+duration);
   src.connect(env).connect(filter);
   voice.sources.add(src);
   src.onended=()=>{
    src.disconnect();env.disconnect();voice.sources.delete(src);
    if(!voice.sources.size){blasts.delete(voice);filter.disconnect();amp.disconnect();lr.disconnect()}
   };
   src.start(when,start+offset);
   src.stop(when+duration);
  }
  layer(name,0,rate,1);
  // A short wash of displaced air, without the pitched start of the launcher.
  layer('launch',.003,rate*.88,profile.air,.16+Math.random()*.09,profile.length,.004,profile.length*.65);
  if(name==='cannon'){
   // An early, muffled outdoor reflection behind the muzzle report.
   layer('impact',.085+Math.random()*.055,rate*.69,.28,.036,.34,.018,.21);
  }else if(name==='wreck'){
   layer('impact',.19+Math.random()*.23,rate*.78,.54);
  }else if(name==='collapse'){
   // A delayed structural failure, followed by falling rubble.
   layer('wreck',.32+Math.random()*.24,rate*1.1,.56,.035,1.9,.024,.44);
   layer('collapse',.87+Math.random()*.31,rate*1.23,.46,.39,1.7,.06,.46);
  }
 }
 function cue(name,gain=1,pan=0,delay=0,cutoff=19000,pitch=1) {
  if(!ctx||failed||document.hidden||options.muted||!options.volume||!bank.spans[name])return;
  if(!decoded){
   const current=generation;
   if(['ui','ready','cannon','impact','wreck','scan','order','collapse'].includes(name))
    loading?.then(()=>{if(decoded&&current===generation)cue(name,gain,pan,delay,cutoff,pitch)});
   return
  }
  if(profiles[name])return blast(name,gain,pan,delay,cutoff,pitch);
  const time=ctx.currentTime;
  const minGap={burst:.119,autocannon:.10,launch:.18,income:1.75,ui:.032}[name]??.09;
  if(time-(lastPlayed.get(name)??-1)<minGap||playing.size>=26)return;
  lastPlayed.set(name,time);
  const rate=['burst','autocannon','launch'].includes(name)? .957+Math.random()*.086:1;
  source(name,gain,pan,rate,false,delay,cutoff);
 }
 function loop(name,gain,pan=0,rate=1) {
  let track=loops.get(name);
  if(!track){
   if(gain<=0)return;
   track=source(name,0,pan,rate,true);
   loops.set(name,track);
  }
  const time=ctx.currentTime;
  track.amp.gain.setTargetAtTime(gain,time,.13);
  track.lr.pan.setTargetAtTime(limit(pan,-.8,.8),time,.15);
  track.src.playbackRate.setTargetAtTime(rate,time,.23);
 }
 function hush() {
  generation++;
  recent.clear();
  for(const voice of blasts){
   voice.amp.gain.setTargetAtTime(0,ctx.currentTime,.005);
   for(const src of voice.sources)src.stop(ctx.currentTime+.03);
  }
  blasts.clear();
  for(const [name,track] of loops) {
   track.amp.gain.setTargetAtTime(0,ctx.currentTime,.06);
   track.src.stop(ctx.currentTime+.32);loops.delete(name)
  }
 }
 function preview(name){
  hush();
  if(name!=='salvo')return cue(name);
  cue('cannon',.78,-.59);
  cue('impact',.76,.52,.11);
  cue('cannon',.78,.44,.28,19000,.82);
  cue('wreck',1,-.28,.39);
 }
 function position(entity) {
  const pt=View.screen(entity),dx=(pt.x/innerWidth-.5)*2,dy=(pt.y/innerHeight-.45)*2;
  const radius=Math.hypot(dx,dy),weight=1/(1+Math.pow(radius*.81,4));
  return {gain:weight,pan:dx*.72,cutoff:540+weight*2350};
 }
 function field(s,p) {
  if(!decoded||document.hidden||options.muted||!options.volume)return;
  const events=[];
  for(const f of s.fx) {
   if(f.t!==s.t)continue;
   if(f.p===p&&['done','ready','research','heal','scan','income'].includes(f.kind)){
    cue(f.kind,f.kind==='income' ? .44 : .88);
   }
   if(!['shot','blast'].includes(f.kind)||!Rules.seen(s,p,f))continue;
   const mix=position(f);
   if(f.kind==='blast'){
    if(mix.gain<=.055)continue;
    const foot=Rules.U[f.k]?.home==='barracks';
    const small=['mine','wall','gate','barrier'].includes(f.k);
    const name=foot||small?'impact':Rules.B[f.k]?'collapse':'wreck';
    events.push({...mix,name,volume:foot ? .45 : 1,pitch:small ? .8 : 1,delay:.05,priority:2});
    continue
   }
   const name=combatCues[f.k]||'burst',pitch=f.k==='siege' ? .82 : 1;
   if(mix.gain>.055)events.push({...mix,name,volume:.78,pitch,delay:0,priority:0});
   // The projectile can land in view even if the muzzle is off screen.
   if(!f.lethal&&(name==='cannon'||name==='launch')){
    const hit=position({x:f.toX,y:f.toY});
    const travel=Math.hypot(f.toX-f.x,f.toY-f.y);
    if(hit.gain>.055)events.push({...hit,name:'impact',volume:.76,pitch,delay:.08+Math.min(.045,travel*.00011),priority:1});
   }
  }
  // Sample the nearest event in each direction first. Reserve room for kills.
  events.sort((a,b)=>b.priority-a.priority||b.gain-a.gain);
  for(const {name,gain,volume,pan,delay,cutoff,pitch} of events){
   cue(name,gain*volume,pan,delay,profiles[name]?cutoff:2300+gain*16500,pitch);
  }
  const engines={engine:{gain:0},rotor:{gain:0}};
  for(const a of s.es){
   if(!a.moving||a.k==='team'||a.k==='lancer'||!Rules.seen(s,p,a))continue;
   const mix=position(a),key=a.k==='wing'?'rotor':'engine';
   if(mix.gain>engines[key].gain)engines[key]=mix;
  }
  for(const [key,{gain,pan}] of Object.entries(engines)){
   loop(key,gain*.53,pan||0,.86+gain*.22);
  }
  loop('wind',options.ambient ? .34 : 0,0,[.84,1,1.14][s.map]);
 }
 document.addEventListener('visibilitychange',()=>{if(options)set(options);if(document.hidden)hush()});
 return {set,start,cue,preview,field,hush,context:()=>ctx,ready:()=>!!decoded,failed:()=>failed};
})();

