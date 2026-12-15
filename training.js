// The instructor guides one regular solo simulation. Only the player's
// deliberate orders and the simulation's completion events advance a lesson.
globalThis.Training=(()=>{
 const {U,B,own,has,dist}=Rules;
 const home={x:784,y:4816},rally={x:1310,y:4320},base={x:1904,y:3696};
 const sites={plant:Rules.plot(home,0,1),depot:Rules.plot(home,-1,1),barracks:Rules.plot(home,1,0),factory:Rules.plot(home,0,-1)};
 const construction=Object.keys(sites).flatMap((k,i)=>{
  const {name,cost}=B[k],short=['Power','Depot','Barracks','Factory'][i];
  const tip=[
   'A finished Power Station unlocks the Supply Depot.',
   'This plot is close to supplies. Your free hauler will collect credits automatically.',
   'A completed Barracks unlocks infantry, Guard Towers and the Vehicle Factory.',
   'Your factory produces vehicles. Keep enough power available to train them quickly.'
  ][i];
  return [
   {id:'slab-'+k,title:i?'Prepare the next plot':'Choose concrete',text:i?'Choose Concrete or press C. You need one new slab for your '+name+'.':'Choose Concrete or press C. A $50 slab is the foundation for one building. Start at your Command Center.',button:'slot:concrete'},
   {id:'pour-'+k,title:'Lay concrete',text:['Click the marked green tile. The grid snaps to the center. Only tiles within two spaces of a finished building are in range.','Click the marked tile near the supply cache. Empty slabs do not extend your range.','Lay concrete on the highlighted tile. In a normal game hold Shift while clicking to lay several slabs.','Click the highlighted plot. A slab remains available if you sell the building on it.'][i],mark:'site-'+k,label:'Lay concrete',plan:'concrete',order:'pour-'+k},
   {id:'blueprint-'+k,title:'Choose '+short,text:'Click '+short+' in the bottom row. The '+name+' costs $'+cost+'. '+tip,button:'slot:'+k},
   {id:'place-'+k,title:'Build on the slab',text:'Click your marked concrete slab. Your Constructor drives over and builds the '+name+'. '+tip,mark:'site-'+k,label:'Build here',plan:k,order:'place-'+k,wait:'Building '+name}
  ].map(a=>({...a,chapter:'Construction',construction:true}))
 });
 const lessons=[
  {id:'tank',chapter:'Command',title:'Select your tank',text:'Click the Bulwark inside the gold ring. Your units wear cyan stripes. This is a safe practice map.',mark:'tank',label:'Bulwark',pick:true},
  {id:'move',chapter:'Command',title:'Move to the marker',text:'Right-click the gold circle. You can also choose Move and then click the circle. On a touchscreen, tap the circle.',mark:'rally',label:'Move here',order:'move',wait:'Tank moving'},
  {id:'home',chapter:'Command',title:'Return to base',text:'Press Space or click HQ in Orders. Use WASD to pan and the mouse wheel to zoom whenever you like.',button:'center'},
  {id:'build',chapter:'Economy',title:'Open construction',text:'Click Build or press B. You start normal battles with just a Command Center and one Constructor. The practice tank is here for training.',button:'tab:build'},
  ...construction,
  {id:'factory',chapter:'Production',title:'Open the factory',text:'Select the new Vehicle Factory. The lightning bolt shows power used and supplied. Low power slows production.',mark:'factory',label:'Vehicle Factory',pick:true},
  {id:'train',chapter:'Production',title:'Train a Bulwark',text:'Click Bulwark to add a tank to the production queue. It costs $850. Watch the progress bar above the factory.',button:'slot:tank',order:'train',wait:'Training your tank'},
  {id:'tech',chapter:'Research',title:'Open research',text:'Click TECH ★ at the top or press T. Upgrades use Tech Points. Earn one each minute or every three eliminations.',button:'tree'},
  {id:'plates',chapter:'Research',title:'Upgrade your units',text:'Choose Composite plating for 1 TP. All your units will take 15% less damage.',button:'research:plates',order:'research',wait:'Researching Composite plating'},
  {id:'army',chapter:'Squad tactics',title:'Select your army',text:'Press F or click Army to select your combat units. In a battle you can also drag a box around a smaller group.',button:'army'},
  {id:'line',chapter:'Squad tactics',title:'Form a line',text:'Press G or click Compact to switch to Line. On the next move the group will match the slowest unit.',button:'formation'},
  {id:'support',chapter:'Recon',title:'Open support',text:'Click Support under the battlefield. Support powers recharge after use. Recon sweep is available from the start.',button:'tab:support'},
  {id:'scan',chapter:'Recon',title:'Prepare a scan',text:'Click Recon sweep. It reveals a hidden area for 18 seconds. In training the view stays open until you are ready.',button:'ability:scan'},
  {id:'locate',chapter:'Recon',title:'Reveal the outpost',text:'Click the gold circle in the fog. Your scan will reveal a practice Command Center with no defenders.',mark:'base',label:'Scan here',order:'scan'},
  {id:'attack',chapter:'Field exercise',title:'Prepare an attack-move',text:'Press Q or click Attack. Your units will engage enemies on the way. A normal move keeps them moving.',button:'attack'},
  {id:'finish',chapter:'Field exercise',title:'Take the outpost',text:'Click the marked enemy Command Center. Your group will advance and attack automatically. Destroying the last enemy HQ wins the battle.',mark:'hq',label:'Enemy HQ',order:'attack',wait:'Your army is advancing'}
 ];
 function start(){
  const s=Rules.init({mode:'tutorial',funds:6500,players:[{name:'Commander',f:0},{name:'Training base',f:1}]});
  s.es=s.es.filter(a=>a.p===0||a.k==='hq');
  const hq=own(s,1)[0];
  Object.assign(hq,base,{hp:1300,max:1300});Object.assign(s.ps[1],base);
  Object.assign(s.foundations.find(f=>f.p===1),base);
  for(const key of ['trees','rocks','ore'])s[key]=s[key].filter(a=>dist(a,base)>210&&dist(a,rally)>140);
  return s
 }
 const find=(s,k)=>own(s,0).find(a=>a.k===k);
 const army=s=>own(s,0).filter(a=>U[a.k]?.dmg);
 function mark(s,id){
  if(id==='rally')return rally;
  if(id?.startsWith('site-'))return sites[id.slice(5)];
  if(id==='base')return base;
  if(id==='hq')return own(s,1)[0]||base;
  return id?find(s,id):null
 }
 function command(s,order){
  const [op,k]=order.split('-');
  if(op==='pour')return {cmd:'concrete',...sites[k]};
  if(op==='place')return {cmd:'build',k,...sites[k]};
  switch(order){
   case 'move':return {cmd:'move',ids:[find(s,'tank').id],...rally};
   case 'train':return {cmd:'train',id:find(s,'factory').id,k:'tank'};
   case 'research':return {cmd:'research',k:'plates'};
   case 'scan':return {cmd:'support',k:'scan',...base};
   case 'attack':return {cmd:'move',ids:army(s).map(a=>a.id),attack:true,formation:1,...base};
  }
 }
 function done(s,order){
  const [op,k]=order.split('-');
  if(op==='pour')return Rules.slabAt(s,sites[k])?.p===0;
  if(op==='place')return has(s,0,k);
  switch(order){
   case 'move':{const a=find(s,'tank');return !a.dest&&dist(a,rally)<65}
   case 'train':return own(s,0).filter(a=>a.k==='tank').length>=2;
   case 'research':return !!s.ps[0].tech.plates;
   case 'scan':return !!s.ps[0].scan&&Rules.seen(s,0,mark(s,'hq'));
   case 'attack':return s.winner===0;
  }
  return true
 }
 function progress(s,order){
  const factory=find(s,'factory');
  if(order.startsWith('place-')){const k=order.slice(6);return Math.round(100*(1-find(s,k).build/B[k].time))+'%'}
  if(order==='train')return Math.ceil((factory.queue[0]?.left||0)/10)+'s';
  if(order==='research')return Math.ceil((s.ps[0].research?.left||0)/10)+'s';
  if(order==='move')return Math.round(dist(find(s,'tank'),rally)/10)+' m';
  if(order==='attack')return Math.ceil(100*(own(s,1)[0]?.hp||0)/1300)+'% HQ';
  return ''
 }
 function accepts(step,point,target,radius){
  if(!step.mark||!point||!target)return false;
  if(step.plan)return dist(Rules.snap(point),target)===0;
  return dist(point,target)<=Math.max(radius,step.pick?49:68)
 }
 function checkpoint(s,index){
  return {version:2,index,world:s}
 }
 function valid(cp){
  const s=cp?.world;
  if(cp?.version!==2||!Number.isInteger(cp.index)||!lessons[cp.index]||s?.mode!=='tutorial'||s.winner!==null)return false;
  if(!Number.isSafeInteger(s.t)||s.t<0||!Number.isSafeInteger(s.seq)||s.map!==0||s.mission!==-1)return false;
  if(!['es','ps','trees','rocks','ore','fx','foundations'].every(key=>Array.isArray(s[key])&&s[key].every(e=>e&&typeof e==='object')))return false;
  if(s.ps.length!==2||s.ps.some(v=>v.ai||v.out||!v.tech||!v.cool||!Number.isInteger(v.tp)||!Number.isFinite(v.cash)))return false;
  if(!s.es.every(a=>Object.hasOwn(Rules.types,a.k)&&[a.x,a.y,a.hp].every(Number.isFinite)&&Array.isArray(a.queue)&&s.ps[a.p]))return false;
  if(!['tank','rig','hq'].every(k=>has(s,0,k))||!has(s,1,'hq'))return false;
  const passed=order=>cp.index>lessons.findIndex(a=>a.order===order);
  let required=passed('train')?0:U.tank.cost;
  for(const k of Object.keys(sites)){
   const built=passed('place-'+k),poured=passed('pour-'+k);
   if(built!==has(s,0,k)||poured!==(Rules.slabAt(s,sites[k])?.p===0))return false;
   if(!built)required+=B[k].cost;
   if(!poured)required+=Rules.concreteCost
  }
  if(passed('train')!==done(s,'train')||passed('research')!==done(s,'research'))return false;
  return s.ps[0].cash>=required&&(passed('research')||s.ps[0].tp>0)
 }
 return {start,lessons,mark,command,done,accepts,progress,checkpoint,valid,army,find}
})();
