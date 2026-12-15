// The instructor guides one regular solo simulation. Only the player's
// deliberate orders and the simulation's completion events advance a lesson.
globalThis.Training=(()=>{
 const {U,B,own,has,dist}=Rules;
 const site={x:925,y:2360},rally={x:1050,y:1820},base={x:1510,y:1290};
 const lessons=[
  {id:'tank',chapter:'Command',title:'Select your tank',text:'Click the Bulwark inside the gold ring. Your units wear cyan stripes. This is a safe practice map.',mark:'tank',label:'Bulwark',pick:true},
  {id:'move',chapter:'Command',title:'Move to the marker',text:'Right-click the gold circle. You can also choose Move and then click the circle. On a touchscreen, tap the circle.',mark:'rally',label:'Move here',order:'move',wait:'Tank moving'},
  {id:'home',chapter:'Command',title:'Return to base',text:'Press Space or click HQ in Orders. Use WASD to pan and the mouse wheel to zoom whenever you like.',button:'center'},
  {id:'depot',chapter:'Economy',title:'Follow the supplies',text:'Select the marked Supply Depot. Its hauler collects crates automatically. Each delivery increases your credits.',mark:'depot',label:'Supply Depot',pick:true},
  {id:'build',chapter:'Economy',title:'Open construction',text:'Click Build or press B. You already have a Barracks, an idle Constructor and enough power for a factory.',button:'tab:build'},
  {id:'blueprint',chapter:'Economy',title:'Choose a factory',text:'Click Factory in the bottom row. The price is $1,450. You pay only when you place the building.',button:'slot:factory'},
  {id:'place',chapter:'Economy',title:'Place the factory',text:'Click the marked plot. Construction needs clear ground. Your Constructor drives over and builds it for you.',mark:'site',label:'Build here',order:'build',wait:'Building the factory'},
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
  const s=Rules.init({mode:'tutorial',funds:5000,players:[{name:'Commander',f:0},{name:'Training base',f:1}]});
  s.es=s.es.filter(a=>a.p===0||a.k==='hq');
  const hq=own(s,1)[0];
  Object.assign(hq,base,{hp:1300,max:1300});Object.assign(s.ps[1],base);
  s.trees=s.trees.filter(a=>dist(a,base)>210&&dist(a,rally)>110&&dist(a,site)>150);
  return s
 }
 const find=(s,k)=>own(s,0).find(a=>a.k===k);
 const army=s=>own(s,0).filter(a=>U[a.k]?.dmg);
 function mark(s,id){
  if(id==='rally')return rally;
  if(id==='site')return site;
  if(id==='base')return base;
  if(id==='hq')return own(s,1)[0]||base;
  return id?find(s,id):null
 }
 function command(s,order){
  switch(order){
   case 'move':return {cmd:'move',ids:[find(s,'tank').id],...rally};
   case 'build':return {cmd:'build',k:'factory',...site};
   case 'train':return {cmd:'train',id:find(s,'factory').id,k:'tank'};
   case 'research':return {cmd:'research',k:'plates'};
   case 'scan':return {cmd:'support',k:'scan',...base};
   case 'attack':return {cmd:'move',ids:army(s).map(a=>a.id),attack:true,formation:1,...base};
  }
 }
 function done(s,order){
  switch(order){
   case 'move':{const a=find(s,'tank');return !a.dest&&dist(a,rally)<65}
   case 'build':return has(s,0,'factory');
   case 'train':return own(s,0).filter(a=>a.k==='tank').length>=2;
   case 'research':return !!s.ps[0].tech.plates;
   case 'scan':return !!s.ps[0].scan&&Rules.seen(s,0,mark(s,'hq'));
   case 'attack':return s.winner===0;
  }
  return true
 }
 function progress(s,order){
  const factory=find(s,'factory');
  if(order==='build'&&factory)return Math.round(100*(1-factory.build/B.factory.time))+'%';
  if(order==='train')return Math.ceil((factory.queue[0]?.left||0)/10)+'s';
  if(order==='research')return Math.ceil((s.ps[0].research?.left||0)/10)+'s';
  if(order==='move')return Math.round(dist(find(s,'tank'),rally)/10)+' m';
  if(order==='attack')return Math.ceil(100*(own(s,1)[0]?.hp||0)/1300)+'% HQ';
  return ''
 }
 function accepts(step,point,target,radius){
  if(!step.mark||!point||!target)return false;
  return dist(point,target)<=Math.max(radius,step.mark==='site'?108:step.pick?49:68)
 }
 function checkpoint(s,index){
  return {version:1,index,world:s}
 }
 function valid(cp){
  const s=cp?.world;
  if(cp?.version!==1||!Number.isInteger(cp.index)||!lessons[cp.index]||s?.mode!=='tutorial'||s.winner!==null)return false;
  if(!Number.isSafeInteger(s.t)||s.t<0||!Number.isSafeInteger(s.seq)||s.map!==0||s.mission!==-1)return false;
  if(!['es','ps','trees','rocks','ore','fx'].every(key=>Array.isArray(s[key])&&s[key].every(e=>e&&typeof e==='object')))return false;
  if(s.ps.length!==2||s.ps.some(v=>v.ai||v.out||!v.tech||!v.cool||!Number.isInteger(v.tp)||!Number.isFinite(v.cash)))return false;
  if(!s.es.every(a=>Object.hasOwn(Rules.types,a.k)&&[a.x,a.y,a.hp].every(Number.isFinite)&&Array.isArray(a.queue)&&s.ps[a.p]))return false;
  if(!['tank','rig','depot','barracks','plant','hq'].every(k=>has(s,0,k))||!has(s,1,'hq'))return false;
  if((cp.index>=7)!==has(s,0,'factory')||(cp.index>=9)!==done(s,'train')||(cp.index>=11)!==done(s,'research'))return false;
  if(cp.index<=6&&s.ps[0].cash<B.factory.cost+U.tank.cost||cp.index<=8&&s.ps[0].cash<U.tank.cost)return false;
  return cp.index>10||s.ps[0].tp>0
 }
 return {start,lessons,mark,command,done,accepts,progress,checkpoint,valid,army,find}
})();
