// Local effects mixer. All variation is cosmetic. No rank or simulation RNG is read here.
globalThis.BattleAudio = (() => {
 const bank=globalThis.RRBank;
 let ctx, master, decoded, loading, options, failed=false;
 const loops=new Map(), playing=new Set(), lastPlayed=new Map();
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
    master.connect(limiter).connect(ctx.destination);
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
 function cue(name,gain=1,pan=0,delay=0,cutoff=19000) {
  if(!ctx||failed||document.hidden||options.muted||!options.volume||!bank.spans[name])return;
  if(!decoded){
   if(['ui','ready','cannon','impact','wreck','scan','order','collapse'].includes(name))
    loading?.then(()=>{if(decoded)cue(name,gain,pan,delay,cutoff)});
   return
  }
  const time=ctx.currentTime;
  const minGap={cannon:.15,impact:.14,burst:.119,autocannon:.10,wreck:.19,launch:.18,collapse:.21,income:1.75,ui:.032}[name]??.09;
  if(time-(lastPlayed.get(name)??-1)<minGap||playing.size>=26)return;
  lastPlayed.set(name,time);
  const rate=['cannon','impact','wreck','burst','autocannon','launch','collapse'].includes(name)? .957+Math.random()*.086:1;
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
  for(const [name,track] of loops) {
   track.amp.gain.setTargetAtTime(0,ctx.currentTime,.06);
   track.src.stop(ctx.currentTime+.32);loops.delete(name)
  }
 }
 function position(entity) {
  const pt=View.screen(entity),dx=(pt.x/innerWidth-.5)*2,dy=(pt.y/innerHeight-.45)*2;
  const radius=Math.hypot(dx,dy),weight=1/(1+Math.pow(radius*.81,4));
  return {gain:weight,pan:dx*.72,cutoff:2300+weight*16500};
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
   if(mix.gain>.055)events.push({f,...mix});
  }
  // Favor the nearest sounds in a crowded scene. Destruction has its own voice.
  events.sort((a,b)=>b.gain-a.gain);
  for(const {f,gain,pan,cutoff} of events.slice(0,10)) {
   if(f.kind==='blast'){
    cue(Rules.B[f.k]?'collapse':Rules.U[f.k]?.home==='barracks'?'impact':'wreck',gain,pan,0,cutoff);
   }else{
    const name=combatCues[f.k]||'burst';
    cue(name,gain*.78,pan,0,cutoff);
    if(!f.lethal&&(name==='cannon'||name==='launch')) {
     const hit=position({x:f.toX,y:f.toY});
     if(hit.gain>.05)cue('impact',hit.gain*.69,hit.pan,.091,hit.cutoff)
    }
   }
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
 return {set,start,cue,field,hush,ready:()=>!!decoded,failed:()=>failed};
})();

