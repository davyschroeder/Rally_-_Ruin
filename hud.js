// Display state only. The simulation owns orders, costs, movement and timers.
globalThis.CommandHUD=(()=>{
 const profiles=['Desktop','Tablet','Phone'];
 function device(touch,width,height){
  return !touch?'Desktop':Math.min(width,height)<600?'Phone':'Tablet'
 }
 const scale=value=>Number.isFinite(value)?Math.min(125,Math.max(65,Math.round(value))):100;
 function supplies(v,all,denied){
  const count=all.filter(a=>Rules.U[a.k]).length;
  const queued=all.reduce((n,a)=>n+a.queue.length,0);
  const waiting=all.some(a=>a.repeat&&!a.queue.length&&Rules.U[a.repeat]?.cost>v.cash);
  return {count,queued,full:count+queued>=Rules.cap,power:v.used>v.produced,
   broke:denied||v.cash<Rules.concreteCost||waiting}
 }
 // Preserve queue order, combining only consecutive identical orders.
 function queue(items,low){
  const batches=[];
  let ticks=0;
  for(const item of items){
   if(batches.at(-1)?.k!==item.k)batches.push({k:item.k,count:0,progress:0});
   const batch=batches.at(-1);
   if(!ticks)batch.progress=1-item.left/item.total;
   ticks+=item.left;batch.count++;
   batch.seconds=Math.ceil(ticks*(low?3:1)/10)
  }
  return batches
 }
 function activity(a){
  if(a.service)return a.servicing?'Repairing':'To repair';
  if(a.joining)return 'Joining';
  if(a.duty)return ({escort:'Escort',patrol:'Patrol',area:'Guard area'})[a.duty.kind]||'Orders';
  if(a.auto==='defend')return 'Defend base';
  if(a.auto==='attack')return 'Attack bases';
  if(a.task)return 'Working';
  if(a.stand)return 'Hold';
  if(a.focus||a.aim!=null)return 'Attack';
  if(a.k==='hauler'&&!a.manual)return a.loaded?'Deliver':'Gather';
  if(a.dest)return a.attack?'Attack move':'Moving';
  if(a.guard)return 'Guard';
  return a.fireAtWill===false?'Hold fire':'Idle'
 }
 function squad(members){
  const counts={},orders=new Set();
  let health=0;
  for(const a of members){
   counts[a.k]=(counts[a.k]||0)+1;
   orders.add(activity(a));
   health+=Math.max(0,Math.min(1,a.hp/a.max))
  }
  return {icons:Object.keys(counts).sort((a,b)=>counts[b]-counts[a]),counts,
   health:members.length?Math.round(100*health/members.length):0,
   order:orders.size===1?[...orders][0]:'Mixed'}
 }
 // Countdown text changes every second. Only milestones reopen the banner.
 function milestone(s,p){
  if(s.spectate)return 'watch';
  if(s.mission===1)return s.factoryAt==null?'build':s.t-s.factoryAt>=2100?'last':'hold';
  if(s.mission===2)return Math.floor(s.ps[p].collected/3000);
  if(s.mission===3)return s.hold>=600?'last':s.hold>0?'relay':'capture';
  return s.ps.map(v=>+v.out).join('')
 }
 function objective(state,stage){
  if(state.stage!==stage){state.stage=stage;state.remaining=10000}
  return state.remaining>0
 }
 return {profiles,device,scale,supplies,queue,squad,milestone,objective}
})();
