// Radio is client-only. No match RNG, unit orders or saves are changed.
globalThis.UnitBank={};
globalThis.UnitRadio=(()=>{
 const script=globalThis.UnitLines;
 function deck(random=Math.random){
  const pools=new Map();
  return (role,order)=>{
   const lines=script[role]?.[order];if(!Array.isArray(lines)||!lines.length)return;
   const key=role+'/'+order;
   let pool=pools.get(key);
   if(!pool)pools.set(key,pool={bag:[],last:-1});
   if(!pool.bag.length){
    const bag=pool.bag=lines.map((_,i)=>i);
    for(let i=bag.length-1;i>0;i--){
     const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]
    }
    if(bag.length>1&&bag.at(-1)===pool.last)[bag[0],bag[bag.length-1]]=[bag.at(-1),bag[0]]
   }
   const index=pool.last=pool.bag.pop();
   return {role,order,index,text:lines[index]}
  }
 }
 function response(s,p,c){
  const {U,B,living,allied,vehicle}=Rules;
  if(c.cmd==='build'){
   if(!s.es.some(a=>a.p===p&&a.k==='rig'&&a.hp>0))return;
   return ['rig','build']
  }
  if(!['move','auto','patrol','area','escort','stop','fire'].includes(c.cmd))return;
  const units=(c.ids||[]).map(id=>living(s,id)).filter(a=>a?.p===p&&U[a.k]);
  if(!units.length)return;
  const fighter=units.find(a=>U[a.k].dmg&&(c.cmd!=='escort'||a.id!==c.target));
  if(c.cmd==='stop')return [units[0].k,'stop'];
  if(c.cmd!=='move'){
   const order=c.cmd==='auto'?c.k:c.cmd==='fire'?(c.value?'fire':'safe'):c.cmd;
   if(fighter&&script[fighter.k][order])return [fighter.k,order];
   return
  }
  const target=living(s,c.target);
  if(target?.k==='station'&&target.p===p&&!target.build){
   const repair=units.find(a=>vehicle(a)&&a.hp<a.max&&(a.k!=='rig'||target.hp>=target.max));
   if(repair)return [repair.k,'service']
  }
  if(target&&B[target.k]&&allied(s,p,target.p)&&!target.queued&&units.some(a=>a.k==='rig')){
   if(target.build&&target.p===p)return ['rig','build'];
   if(!target.build&&target.hp<target.max)return ['rig','fix']
  }
  if(Number.isInteger(c.ore)&&s.ore[c.ore]?.amount>0&&units.some(a=>a.k==='hauler'))return ['hauler','gather'];
  if(fighter&&(c.attack||target&&!allied(s,p,target.p)))return [fighter.k,'attack'];
  return [units[0].k,'move']
 }

 // One speaker per order. Alarms can interrupt regular traffic.
 function scheduler(){
  let last=-Infinity,danger=-Infinity,base=-Infinity,selection=-Infinity;
  return (order,now)=>{
   if(order==='base'){
    if(now-base<13500)return false;
    base=danger=now
   }else if(order==='alarm'){
    if(now-danger<11000)return false;
    danger=now
   }else{
    // Leave space for a spoken order after a brief selection check.
    if(now-danger<3350||now-last<(last===selection?1250:1950))return false;
    if(order==='ready'){
     if(now-selection<4600)return false;
     selection=now
    }
   }
   last=now;return true
  }
 }
 // One decoded copy per used role, shared by every unit.
 function channel(bank=globalThis.UnitBank){
  const cache=new Map();
  let active=null,epoch=0,level=.48;
  function decode(ctx,role){
   const entry=bank[role];if(!entry?.audio)return null;
   if(!cache.has(role)){
    cache.set(role,Promise.resolve().then(()=>{
     const bytes=Uint8Array.from(atob(entry.audio),c=>c.charCodeAt(0));
     return ctx.decodeAudioData(bytes.buffer)
    }).catch(()=>null))
   }
   return cache.get(role)
  }
  function stop(){
   epoch++;
   if(!active)return;
   const {ctx,gain,source}=active;active=null;
   const now=ctx.currentTime;
   gain.gain.setTargetAtTime(0,now,.004);
   try{source.stop(now+.023)}catch{}
  }
  function volume(value){
   level=Math.max(0,Math.min(1,value/100));
   if(!level)stop();
   else if(active)active.gain.gain.setTargetAtTime(level,active.ctx.currentTime,.015)
  }
  async function play(ctx,cue,failed){
   stop();
   if(!level)return;
   const token=epoch,span=bank[cue.role]?.spans?.[cue.order]?.[cue.index];
   if(!ctx||ctx.state==='closed'||!span||span[2]!==cue.text){failed();return}
   const buffer=await decode(ctx,cue.role);
   if(token!==epoch||!level)return;
   const [start,duration]=span;
   if(!buffer||!(start>=0&&duration>.03&&start+duration<=buffer.duration+.02)){failed();return}
   try{
    const source=ctx.createBufferSource(),gain=ctx.createGain();
    source.buffer=buffer;
    // Keep intelligible consonants and enough low end to distinguish the cast.
    const filter=(type,hz,q,db=0)=>{
     const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=hz;n.Q.value=q;
     if(db)n.gain.value=db;
     return n
    };
    const low=filter('highpass',145,.68),focus=filter('peaking',1750,.75,1.25);
    const high=filter('lowpass',5550,.68);
    const compressor=ctx.createDynamicsCompressor();
    compressor.threshold.value=-19;compressor.knee.value=9;compressor.ratio.value=2.1;
    compressor.attack.value=.009;compressor.release.value=.115;
    const envelope=ctx.createGain(),now=ctx.currentTime+.006;
    envelope.gain.setValueAtTime(0,now);
    envelope.gain.linearRampToValueAtTime(1,now+.004);
    envelope.gain.setValueAtTime(1,now+duration-.012);
    envelope.gain.linearRampToValueAtTime(0,now+duration);
    gain.gain.value=level;
    source.connect(low).connect(focus).connect(compressor).connect(high).connect(envelope).connect(gain).connect(ctx.destination);
    source.onended=()=>{
     if(active?.source===source)active=null;
     for(const n of [source,low,focus,compressor,high,envelope,gain])n.disconnect()
    };
    source.start(now,start,duration);
    active={ctx,gain,source}
   }catch{if(token===epoch)failed()}
  }
  return {play,stop,volume,has:role=>!!bank[role]?.audio}
 }
 return {response,deck,scheduler,channel}
})();
