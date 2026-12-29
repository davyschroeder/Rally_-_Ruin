// Rally & Ruin. Fixed-step rules shared by solo play, multiplayer and tests.
globalThis.Rules = (() => {
const size=5600, tick=100, cap=64, mid={x:size/2,y:size/2};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const maps=['Cinder Pass','Eden Valley','Frostline'];
const factions=[
 ['Atlas Union','Armored vehicles have 20% more hull integrity.'],
 ['Sunward Pact','Supply haulers deliver 25% more credits.'],
 ['Vesper Corps','Combat units move 18% faster.']
];
const missions=[
 ['First Light',0,'The relay network went dark at dawn. The Atlas garrison at Cinder Pass is all that stands between Vesper and the coast. Assemble a strike force and reopen the pass.','Destroy the enemy command center.',0,1],
 ['Green Line',1,'Our convoy is stranded in the valley. Keep your command center online while the last transports cross the border. The attackers will come in waves.','Finish your Vehicle Factory and survive four minutes or eliminate the opposition.',1,1],
 ['White Gold',2,'The northern mines are back online. Build supply depots, send haulers to the caches and finance the relief effort before the garrison falls.','Deliver 12,000 credits by hauler or defeat all rivals.',1,1],
 ['Dead Air',0,'Two rival armies are jamming the crossing. Move combat units to the central relay. Keep enemies outside its perimeter while we restore the link.','Hold the central relay for 75 seconds in total or eliminate both rivals.',1,2],
 ['Last Horizon',2,'Three splinter armies converge on Frostline. Break their command network before they overwhelm the last free settlement.','Eliminate all three rival command centers.',2,3]
];
const B={},U={};
function building(k,name,hp,cost,time,radius,power,need,info){
 B[k]={k,name,hp,cost,time:time*10,r:radius,power,need,info,frame:Object.keys(B).length,b:true};
}
building('hq','Command Center',3200,0,0,85,12,null,'Trains constructors and funds your base. Protect it at all costs.');
building('plant','Power Station',1150,600,7,63,24,'hq','Produces 24 power. Low power stalls defenses and slows production.');
building('barracks','Barracks',1200,650,8,66,-4,'depot','Trains infantry and field specialists.');
building('factory','Vehicle Factory',1800,1450,14,79,-8,'barracks','Produces armored vehicles and mobile artillery.');
building('depot','Supply Depot',1200,900,10,66,-3,'plant','Includes a hauler. Build close to a gold supply cache.');
building('lab','Research Lab',1350,1200,12,70,-7,'factory','Unlocks tiers II and III. Doubles passive Tech Points while powered.');
building('sentry','Guard Tower',900,720,8,42,-5,'barracks','Automated defense against ground and air units.');
building('pad','Airfield',1600,1650,15,80,-8,'lab','Produces Kestrel aircraft with Flight systems.');
building('station','Repair Station',1200,1000,10,64,-4,'factory','Restores ground vehicles. Select this building to set the fleet repair threshold.');
Object.assign(B.sentry,{range:295,dmg:35,reload:8});
building('wall','Wall',850,90,2,27,0,'barracks','Heavy reinforced wall. Blocks ground movement.');
building('gate','Gate',740,160,3,27,0,'barracks','Open for passage or close to block ground units. Use three side by side for tanks.');
building('bunker','Bunker',1080,620,7,28,-3,'barracks','Armored firing position. Fast against infantry and light vehicles.');
building('mine','Minefield',75,110,2,15,0,'barracks','Concealed charge. Detonates against hostile ground units. Revealed by recon.');
building('barrier','Tank trap',540,120,2,26,0,'barracks','Anti-vehicle obstacle. Infantry can pass between the teeth.');
Object.assign(B.bunker,{range:232,dmg:17,reload:4});
const forts=['wall','gate','bunker','mine','barrier'];
const benefits={hq:'Income +3/s and faster training',plant:'Output +12',barracks:'Faster training',factory:'Faster assembly',pad:'Faster assembly',depot:'Deliveries +10% and faster training',station:'Repair +40 HP/s',lab:'Tech rate +50% of base lab',sentry:'Damage +20% and range +8%',bunker:'Damage +20% and range +8%',wall:'Heavy reinforcement',gate:'Heavy reinforcement',barrier:'Heavy reinforcement'};
const tier=e=>(e.tier||1)-1;
function improvement(e){
 if(!e||!Object.hasOwn(benefits,e.k)||tier(e)>=2)return null;
 const n=tier(e)+1,hp=Math.round(B[e.k].hp*(forts.includes(e.k)?.4:.2));
 return {cost:Math.ceil((B[e.k].cost||1800)*(.36+.14*n)/10)*10,total:60+40*n,hp,info:benefits[e.k]+' · +'+hp+' HP'}
}
function unit(k,name,home,cost,hp,time,speed,range,dmg,reload,r,info,tech){
 U[k]={k,name,home,cost,hp,time:time*10,speed,range,dmg,reload,r,info,tech};
}
unit('rig','Constructor','hq',450,340,6,85,0,0,0,18,'Builds structures. Right-click a damaged building to repair it.');
unit('hauler','Hauler','depot',460,300,6,108,0,0,0,18,'Automatically shuttles supplies back to a depot.');
unit('team','Rangers','barracks',180,145,4,91,177,13,6,12,'Light infantry. Effective against other infantry.');
unit('lancer','Lancers','barracks',350,125,6,77,222,39,14,12,'Specialists against vehicles and aircraft.');
unit('rover','Jackal','factory',520,335,6,148,185,18,5,21,'Fast scout. Long sight range and excellent against infantry.');
unit('tank','Bulwark','factory',850,650,9,83,242,74,15,25,'Heavy armor. Strong against structures and vehicles.');
unit('siege','Longbow','factory',1100,320,12,69,390,119,29,25,'Long-range area damage. Cannot engage aircraft.','optics');
unit('wing','Kestrel','pad',1250,440,13,184,218,49,9,23,'Fast aircraft. Crosses terrain and evades heavy ground units.','flight');
const tech={
 cargo:['Freight network',1,9,null,'Haulers return 40% more supplies.'],
 engine:['Turbine drive',1,10,null,'All mobile units gain 15% movement speed.'],
 plates:['Composite plating',1,11,null,'All units take 15% less damage.'],
 grid:['Smart grid',2,14,'cargo','Power stations provide 12 additional power each.'],
 optics:['Range optics',2,17,'engine','Unlock Longbow artillery and increase weapon range by 12%.'],
 hull:['Field service',2,15,'plates','Idle vehicles and aircraft slowly regenerate.'],
 grant:['Trade routes',3,20,'grid','Receive 24 extra credits every second.'],
 flight:['Flight systems',3,19,'optics','Unlock Kestrel production at the Airfield.'],
 over:['Overdrive',3,20,'hull','All combat units gain 25% damage.'],
 handling:['Fast loading',1,10,null,'Haulers spend 25% less time loading and unloading.'],
 prefab:['Prefabrication',2,14,'handling','New construction projects take 20% less time.'],
 industry:['Assembly lines',3,18,'prefab','Factory vehicles take 20% less time to produce.'],
 recon:['Wide sweep',1,9,null,'Recon sweeps last 27 seconds instead of 18.'],
 drills:['Training camps',2,14,'recon','Infantry take 20% less time to train.'],
 uplink:['Support network',3,18,'drills','Support powers recharge 25% faster.'],
 masonry:['Reinforced walls',1,11,null,'Structures take 15% less damage.'],
 tools:['Service crews',2,15,'masonry','Stations and Constructors repair 50% faster.'],
 watch:['Tower sensors',3,19,'tools','Guard Towers gain 20% range.'],
 dispatch:['Rapid dispatch',1,9,null,'Train Constructors and Haulers 25% faster.'],
 medevac:['Triage drones',2,14,'dispatch','Repair drones restore 50% health instead of 35%.'],
 airlift:['Supply airlift',3,18,'medevac','Supply grants deliver $1,800 instead of $1,200.'],
 spotters:['Spotters',1,10,null,'Mobile units see 15% farther.'],
 radar:['Radar posts',2,15,'spotters','Command Centers and Guard Towers see 25% farther.'],
 satellite:['Satellite link',3,20,'radar','Recon sweep radius grows from 510 to 700.']
};
const branches=[
 ['Economy','cash',['cargo','grid','grant'],['handling','prefab','industry']],
 ['Operations','formation',['engine','optics','flight'],['recon','drills','uplink']],
 ['Defense','shield',['plates','hull','over'],['masonry','tools','watch']],
 ['Support','heart',['dispatch','medevac','airlift'],['spotters','radar','satellite']]
];
const factionBranches=[
 ['Atlas','shield',['laminate','reactive'],['loader','ballistics']],
 ['Sunward','cash',['freight','exchange'],['solar','reservegrid']],
 ['Vesper','formation',['sensors','veil'],['turbo','ambush']]
];
const paths=v=>branches.concat([factionBranches[v.f??0]]);
Object.assign(tech,{
 laminate:['Laminate armor',1,12,null,'Factory vehicles take 8% less damage.'],
 reactive:['Reactive plates',2,19,'laminate','Factory vehicles take 20% less explosive damage from Longbows and mines.'],
 loader:['Autoloaders',1,14,null,'Bulwarks reload two ticks faster.'],
 ballistics:['Heavy shells',2,21,'loader','Bulwarks and Longbows deal 14% more damage to structures.'],
 freight:['Freight lanes',1,12,null,'Haulers travel 15% faster.'],
 exchange:['Supply exchange',2,19,'freight','Deliveries generate 12% more credits.'],
 solar:['Solar arrays',1,14,null,'Each Power Station provides 6 extra power.'],
 reservegrid:['Grid trading',2,21,'solar','Sell at least 12 surplus power for 6 extra credits per second.'],
 sensors:['Forward sensors',1,12,null,'Combat units see 12% farther.'],
 veil:['Signal veil',2,19,'sensors','Idle Rangers and Jackals hide beyond 165 range until they move, fire or are scanned.'],
 turbo:['Boost drive',1,14,null,'Jackals and Kestrels travel 12% faster.'],
 ambush:['First strike',2,21,'turbo','Combat units hit 22% harder after 8 seconds without firing.']
});
const exclusive=new Map(factionBranches.flatMap((b,i)=>b.slice(2).flat().map(k=>[k,i])));
// Keep the active timer in the original save format. Waiting entries are
// prepaid keys in purchase order, so a prerequisite always finishes first.
function researchPlan(v){
 return v.research?[v.research.k,...(v.researchQueue||[])]:[]
}
function researchState(v,k,lab,plan=researchPlan(v)){
 if(exclusive.has(k)&&exclusive.get(k)!==v.f)return 'faction';
 const [,cost,,prev]=tech[k];
 if(v.tech[k])return 'done';
 if(v.research?.k===k)return 'active';
 if(plan.includes(k))return 'queued';
 if(prev&&!v.tech[prev]&&!plan.includes(prev))return 'prerequisite';
 if(prev&&!lab)return 'lab';
 return v.tp<cost?'funds':'ready'
}
function nextStudy(v){
 const k=v.researchQueue?.shift();
 v.research=k?{k,left:tech[k][2]*10}:null
}
function cancellations(plan,key){
 // Dependent upgrades must be refunded too. Other paths keep their order.
 const removed=new Set([key]);
 for(const k of plan)if(removed.has(tech[k][3]))removed.add(k);
 return removed
}
function researchOrder(v,lab,cmd,k){
 if(cmd==='abort'){
  const plan=researchPlan(v);
  k??=v.research?.k;
  if(!plan.includes(k))return 'Research unavailable';
  const removed=cancellations(plan,k);
  for(const key of removed)v.tp+=tech[key][1];
  v.researchQueue=(v.researchQueue||[]).filter(key=>!removed.has(key));
  if(v.research.k===k)nextStudy(v);
  return ''
 }
 if(cmd!=='research'||!Object.hasOwn(tech,k))return 'Invalid order';
 const cost=tech[k][1];
 switch(researchState(v,k,lab)){
  case 'faction':return 'Exclusive to another faction';
  case 'done':return 'Already researched';
  case 'active':return 'Research in progress';
  case 'queued':return 'Already queued';
  case 'prerequisite':return 'Previous technology required';
  case 'lab':return 'Research Lab required';
  case 'funds':return 'Requires '+cost+' TP'
 }
 v.tp-=cost;
 (v.researchQueue??=[]).push(k);
 if(!v.research)nextStudy(v);
 return ''
}
// Tech Points are per player, per match. A half-second of lab work is never
// discarded when a power outage, sale or construction changes the income rate.
const tpInterval = 600, tpKillStep = 3;
function techRate(s,p) {
 return s.ps[p].low?1:s.ps[p].labRate||(has(s,p,'lab')?2:1);
}
function restore(s) {
 // Existing bases in old saves keep their locations. New construction always
 // uses the current grid, including when expanding an older save.
 if(!s.foundations)s.foundations=[];
 if(!s.tileSize){
  // Old saves had a single record per 224-unit slab. Keep the paid area
  // usable, and give the original HQ its one-tile perimeter.
  const legacy=s.foundations;
  s.foundations=[];s.tileSize=grid;
  for(const a of legacy){
   const hq=s.es.some(e=>e.k==='hq'&&e.p===a.p&&atCell(e,a));
   for(const cell of square(snapCenter(a,hq?5:4),hq?5:4)){
    if(!slabAt(s,cell))s.foundations.push({...cell,p:a.p})
   }
  }
 }
 if(!s.trees){s.terrainVersion=0;prepareWorld(s)}
 for (const v of s.ps) {
  v.repairAt??=35;v.researchQueue??=[];
  if (Number.isInteger(v.tp)) continue;
  // v0.1.0 saves already paid cash for any order in progress. Convert that
  // payment back once. Keep the remaining duration and completed upgrades.
  const legacyCosts={cargo:550,engine:650,plates:700,grid:900,optics:1100,hull:1000,grant:1350,flight:1450,over:1600};
  if(v.research)v.cash+=legacyCosts[v.research.k]||0;
  const spent=Object.keys(v.tech).reduce((n,k)=>n+tech[k][1],0)+(v.research?tech[v.research.k][1]:0);
  v.tp=Math.max(0,1+Math.floor(s.t/tpInterval)+Math.floor(v.kills/tpKillStep)-spent);
  v.tpTicks=s.t%tpInterval;
 }
 return s;
}
const support={
 scan:['Recon sweep',450,0,'target','Expose a wide area for 18 seconds.'],
 field:['Repair drones',700,2,'heart','Restore 35% health to friendly units in a target area.'],
 reserve:['Supply grant',1000,5,'cash','Receive 1,200 emergency credits.']
};
function supportStats(v){
 return {radius:v.tech.satellite?700:510,duration:v.tech.recon?270:180,
  heal:v.tech.medevac?.5:.35,grant:v.tech.airlift?1800:1200}
}
const types={...B,...U}, colors=['#48dafa','#ff6250','#b3e654','#cf92ff','#ff9b40','#748dff'];
const levels=[
 {name:'Easy',tactics:12,first:1500,interval:740,army:22,produce:40,grace:900,relief:650},
 {name:'Normal',tactics:36,first:1200,interval:540,army:33,produce:30,grace:600,relief:460},
 {name:'Hard',tactics:64,first:1050,interval:385,army:49,produce:25,grace:400,relief:345},
 {name:'Extreme',tactics:90,first:900,interval:265,army:64,produce:20,grace:200,relief:245}
];
const allied=(s,p,q)=>p===q||!!(s.coop&&s.ps[p]&&s.ps[q]&&s.ps[p].ai===s.ps[q].ai);
const tint=(s,p)=>!s.coop?p:s.ps[p].ai?(p===s.humans?1:4):[0,2,3,5][p];
const scans=(s,p)=>s.ps.filter((v,i)=>allied(s,p,i)&&!v.out&&v.scan?.until>s.t).map(v=>v.scan);
// Grid centers are shared by every map, faction and network peer.
const grid=56,concreteCost=10,reach=8*grid;
const widths={hq:3,plant:2,depot:2,barracks:2,factory:3,sentry:1,lab:2,pad:3,station:2};
const span=k=>widths[k]||1;
const snap=(a,k)=>snapCenter(a,span(k));
function snapCenter(a,n){
 const offset=n%2?0:grid/2;
 const axis=n=>Math.round((n-offset)/grid)*grid+offset;
 return {x:axis(a.x),y:axis(a.y)}
}
const atCell=(a,b)=>a.x===b.x&&a.y===b.y;
const slabAt=(s,a)=>s.foundations.find(f=>atCell(f,a));
// A stocked cache is a second starting point for a small outpost. Its
// collection footprint remains an obstacle until the last load is gone.
const bySupply=(s,a,tiles)=>s.ore.some(o=>o.amount>0&&dist(a,o)<=tiles*grid);
const inRange=(s,p,a)=>s.es.some(e=>e.p===p&&e.hp>0&&B[e.k]&&!e.build&&dist(e,a)<=reach)||bySupply(s,a,4.5);
const plot=(v,i,j)=>({x:v.x+grid*i,y:v.y+grid*j});
function square(center,n){
 const cells=[],r=(n-1)/2;
 for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)cells.push(plot(center,i,j));
 return cells
}
function siteOrder(k,a){
 const cells=square(snap(a,k),span(k)),last=cells.at(-1);
 return {cmd:'concrete',...cells[0],x2:last.x,y2:last.y}
}
const cellKey=a=>a.x*size+a.y;
function plots(s,p,k){
 const cells=new Map();
 for(const e of s.es)if(e.p===p&&e.hp>0&&B[e.k]&&!e.build){
  const center=snap(e,k);
  for(let i=-8;i<=8;i++)for(let j=-8;j<=8;j++){
   const a=plot(center,i,j);
   if(a.x>0&&a.x<size&&a.y>0&&a.y<size&&dist(a,e)<=reach)cells.set(cellKey(a),a)
  }
 }
 return [...cells.values()]
}
function coopHomes(n,bots){
 const south=n===2?[[784,4816],[4816,4816]]:n===3?[[784,4592],[4816,4592],[2800,4816]]:[[784,4592],[4816,4592],[2128,4816],[3472,4816]];
 return south.concat(bots===1?[[2800,784]]:[[784,784],[4816,784]])
}
function make(s,p,k,x,y,site=false){
 const t=types[k], player=s.ps[p], max=Math.round(t.hp*(player.f===0&&t.home==='factory'?1.2:1));
 const e={id:s.seq++,p,k,x,y,max,hp:site?max*.18:max,build:site?t.time:0,queue:[],dir:(p===0?-.32:2.82)+.12*(s.seq%3),cd:0,level:0,kills:0};
 s.es.push(e);return e;
}
const own=(s,p)=>s.es.filter(e=>e.p===p&&e.hp>0);
const living=(s,id)=>s.es.find(e=>e.id===id&&e.hp>0);
const has=(s,p,k)=>s.es.some(e=>e.p===p&&e.k===k&&e.hp>0&&!e.build);
const nearest=(a,items,score=dist)=>{let d=Infinity,res;for(const b of items){const dd=score(a,b);if(dd<d){d=dd;res=b}}return res};
// One half of each map in ground coordinates. Rotate the ridges around the
// relay so both sides have the same routes. The gaps are real ground.
const passes=[
 // Cinder Pass: two broken sandstone shelves and a central pass.
 [[112,[545,2210],[1130,2320],[1790,2220],[2390,2310]],
  [118,[3140,2320],[3820,2270],[4220,2370],[4960,2280]]],
 // Eden Valley: hooked forested bluffs around the central basin.
 [[105,[1980,1570],[2050,1800],[2180,2040],[2340,2570],[2170,3000]],
  [100,[620,2610],[1120,2710],[1540,3060]]],
 // Frostline: staggered, angular glacial spurs.
 [[110,[460,2030],[1210,2250],[1560,2610],[2340,3000]],
  [104,[2240,1560],[3100,1600],[3570,1650],[4170,2030]]]
];
function ridges(map){
 const rocks=[];let ridge=0;
 for(const [width,...points] of passes[map])for(const flip of [false,true]){
  ridge++;
  for(let i=1;i<points.length;i++){
   const [x,y]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-y)/64);
   for(let j=i===1?0:1;j<=n;j++){
    const a=Math.round(x+(u-x)*j/n),b=Math.round(y+(v-y)*j/n);
    const end=Math.min(i===1?j:8,i===points.length-1?n-j:8);
    const r=width+Math.round(15*Math.sin((a+b)*.009))+((i*73+j*31)%13)-6-Math.max(0,4-end)*11;
    rocks.push({x:flip?size-a:a,y:flip?size-b:b,r,ridge})
   }
  }
 }
 return rocks
}
// Lay out passes before scattering rocks and trees. The renderer and the
// clearance checks use the same sampled curves in world coordinates.
// Each main route continues through the relay to the opposite side.
const roadsByMap=[
 [ // Cinder Pass. A paved switchback through the two narrow gaps.
  [[-120,1460],[620,1390],[1320,1510],[2010,1440],[2490,1580],[2770,1910],[2760,2400],[2800,2800]],
  [[2490,1580],[2970,1600],[3680,1380],[4480,1460],[5040,1600],[5720,1550]],
  [[2800,2800],[2400,2865],[2030,3005],[1470,2960],[910,2750],[470,2710],[-120,2870]]
 ],
 [ // Eden Valley. A central boulevard with winding paths through both saddles.
  [[1300,-120],[1410,540],[1670,1010],[2120,1210],[2570,1410],[2820,1740],[2700,2300],[2800,2800]],
  [[2820,1740],[3370,1730],[3910,1450],[4610,1390],[5210,1550],[5720,1480]],
  [[2800,2800],[2620,3040],[2430,3210],[2110,3250],[1850,3080],[1660,2590],[1310,2200],[710,2040],[-120,2080]]
 ],
 [ // Frostline. A dogleg over the snowfield and a fork below the ice shelf.
  [[-120,1350],[520,1350],[1200,1550],[1610,1650],[2030,1940],[2470,2120],[2630,2490],[2800,2800]],
  [[2470,2120],[2930,2080],[3180,2000],[3410,2120],[3660,2070],[3850,2150],[4030,2330],[4310,2340],[4830,1870],[5300,1450],[5720,1310]]
 ]
].map(([trunk,...arms])=>{
 const flip=points=>points.map(([x,y])=>[size-x,size-y]);
 const full=trunk.concat(flip(trunk.slice(0,-1)).reverse());
 return [full,...arms.flatMap(arm=>[arm,flip(arm)])].map((points,i)=>{
  const path=[];
  for(let j=1;j<points.length;j++){
   const a=points[j-2]||points[0],b=points[j-1],c=points[j],d=points[j+1]||c;
   const steps=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/28);
   for(let k=j===1?0:1;k<=steps;k++){
    const t=k/steps;
    const axis=n=>Math.round(b[n]+t*.5*(c[n]-a[n]+t*(2*a[n]-5*b[n]+4*c[n]-d[n]+t*(3*(b[n]-c[n])+d[n]-a[n]))));
    path.push({x:axis(0),y:axis(1)})
   }
  }
  return {path,width:i===0?108:i<3?74:55}
 })
});
const roads=s=>s.roadLayout?roadsByMap[s.map]:[];
function onRoad(s,o,margin=0){
 return roads(s).some(({path,width})=>{
  const r=width/2+(o.r||0)+margin;
  for(let j=1;j<path.length;j++){
   const a=path[j-1],b=path[j];
   if(Math.abs(o.x-a.x)>r+60||Math.abs(o.y-a.y)>r+60)continue;
   const dx=b.x-a.x,dy=b.y-a.y;
   if(intersects(a,dx,dy,dx*dx+dy*dy||1,o,r))return true
  }
  return false
 })
}
const homes=[[784,4816],[4816,784],[784,784],[4816,4816]];
function init(opt={}){
 const {map=0,faction=0,mode='skirmish',mission=-1,funds=5500,players=null,fog=true}=opt;
 const difficulty=Number.isInteger(opt.difficulty)&&levels[opt.difficulty]?opt.difficulty:1,profile=levels[difficulty];
 const coop=mode==='online'&&!!opt.coop&&players?.length>=2&&players.length<=4;
 const spectate=mode==='skirmish'&&!players&&opt.spectate===true;
 const bases=coop?coopHomes(players.length,opt.bots===1?1:2):homes;
 const count=coop?bases.length:opt.count??2;
 const s={mode,mission,map,difficulty,fog,seq:1,t:0,es:[],ps:[],tileSize:grid,foundations:[],ore:[],rocks:[],fx:[],hold:0,winner:null};
 // Keep local camera, settings and selection out of the replicated state.
 if(coop){s.coop=true;s.humans=players.length}
 if(spectate){s.spectate=true;s.fog=false}
 for(let i=0;i<bases.length;i++){
  const [x,y]=bases[i],dx=x<mid.x?1:-1,dy=y<mid.y?1:-1;
  s.ore.push({x:x-470*dx,y:y-235*dy,amount:36000});
  if(i>=count)continue;
  const ai=coop?i>=s.humans:spectate||(!players&&i!==0);
  const seat=players?.[i],index=coop?i-s.humans+1:spectate?i+1:i;
  const pick=spectate?opt.cpuFactions?.[i]:null;
  const f=seat?seat.f:Number.isInteger(pick)&&factions[pick]?pick:(faction+i)%factions.length;
  // Stagger the opponents in human matches. In a CPU exhibition no seat gets a head start.
  const firstWave=spectate?profile.first:0;
  s.ps.push({f,name:seat?seat.name:ai?'CPU '+index:'Commander',ai,x,y,cash:funds,tp:1,tpTicks:0,tech:{},researchQueue:[],cool:{},produced:0,used:0,kills:0,collected:0,lost:0,out:false,waves:0,next:firstWave,repairAt:35});
  const at=(k,a,b)=>make(s,i,k,x+a*dx,y+b*dy);
  at('hq',0,0);at('rig',105,-105);
  for(const a of square({x,y},5))s.foundations.push({...a,p:i});
  if(mode==='tutorial'&&i===0)at('tank',275,100);
  if(ai&&difficulty===3)at('tank',268,137)
 }
 // Two belts of neutral resources and scattered terrain flank the approach
 // to the central relay. Keep a clear starting zone around every base.
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+map*.24,r=i%2?1740:950;
  s.ore.push({x:Math.round(mid.x+Math.cos(a)*r),y:Math.round(mid.y+Math.sin(a)*r),amount:i%2?24000:32000});
  for(let j=0;j<3;j++){
   const angle=a+.26+j*.055,d=(i%2?1380:510)+map*68;
   const o={x:Math.round(mid.x+Math.cos(angle)*d),y:Math.round(mid.y+Math.sin(angle)*d),r:34+j%2*13};
   if(!s.ps.some(v=>dist(v,o)<730)&&s.ore.every(t=>dist(t,o)>130))s.rocks.push(o)
  }
 }
 if(mode!=='tutorial'){
  s.roadLayout=1;
  const walls=ridges(map);
  s.rocks=s.rocks.filter(o=>!onRoad(s,o,68)&&walls.every(q=>dist(q,o)>q.r+o.r+75)).concat(walls)
 }
 s.terrainVersion=0;prepareWorld(s);power(s);snapshot(s);return s;
}
function power(s){
 s.ps.forEach((v,p)=>{
 v.produced=v.used=v.labRate=v.hqBonus=0;
 for(const e of s.es)if(e.p===p&&!e.build&&B[e.k]&&e.hp>0){
 if(e.k==='lab')v.labRate=Math.max(v.labRate,2+tier(e));
 if(e.k==='hq')v.hqBonus=tier(e)*3;
 const pow=B[e.k].power+(e.k==='plant'?(v.tech.grid?12:0)+12*tier(e)+(v.tech.solar?6:0):0);
 if(pow>0)v.produced+=pow;else v.used-=pow;
 }
 v.low=v.used>v.produced;
 });
}
function range(s,e){return (types[e.k].range||0)*(s.ps[e.p].tech.optics?1.12:1)*(e.k==='sentry'&&s.ps[e.p].tech.watch?1.2:1)*(1+tier(e)*.08)}
function sight(e,s){
 if(e.build)return 130;
 let base=e.k==='rover'?545:e.k==='hq'?590:e.k==='siege'?470:types[e.k].b?reach+115:365;
 const upgrades=s?.ps[e.p].tech;
 if(upgrades?.sensors&&U[e.k]?.dmg)base*=1.12;
 if(upgrades?.spotters&&U[e.k])return base*1.15;
 if(upgrades?.radar&&(e.k==='hq'||e.k==='sentry'))return base*1.25;
 return base
}
function concealed(s,a){
 if(a.k==='mine'&&!a.build)return 135;
 if(a.smokeUntil>s.t)return 105;
 if((a.k==='team'||a.k==='rover')&&s.ps[a.p].tech.veil&&!a.moving&&!a.dest&&s.t-(a.fire??-100)>35)return 165;
 return 0
}
function seen(s,p,a){
 if(allied(s,p,a.p))return true;
 const cover=concealed(s,a);
 if(!cover&&!s.fog)return true;
 if(s.ps.some((v,i)=>!v.out&&v.scan?.until>s.t&&allied(s,p,i)&&dist(a,v.scan)<(v.scan.radius??510)))return true;
 return s.es.some(e=>allied(s,p,e.p)&&e.hp>0&&dist(e,a)<(cover||sight(e,s)+(types[a.k]?.r||0)))
}
// A paid plot is permanent and passable. Check geometry before connectivity.
function permit(s,p,k){
 const b=B[k];
 if(k==='concrete')return s.ps[p].cash<concreteCost?'Insufficient credits':'';
 if(!b||k==='hq')return 'Invalid blueprint';
 if(b.need&&!has(s,p,b.need)&&(s.ps[p].ai||!own(s,p).some(e=>e.k===b.need)))return 'Requires '+B[b.need].name;
 if(s.ps[p].cash<b.cost)return 'Insufficient credits';
 if(!s.es.some(e=>e.p===p&&e.k==='rig'&&e.hp>0))return 'Train a Constructor';
 if(own(s,p).filter(e=>e.queued).length>=6)return 'Build queue full';
 return ''
}
// Production doors face down-left on screen (+Y). Keep the full doorway
// clear for the widest unit even before a queued site breaks ground.
const hull={tank:33,siege:33,rover:22,hauler:25,rig:25,team:15,lancer:15,wing:27};
const exitDepth={};
for(const u of Object.values(U)){
 const rows=Math.ceil((hull[u.k]+2)*2/grid);
 exitDepth[u.home]=Math.max(exitDepth[u.home]||0,rows)
}
function exitZone(k,a){
 const depth=exitDepth[k];
 if(!depth)return null;
 const w=span(k)*grid/2,h=depth*grid/2;
 return {x:a.x,y:a.y+w+h,w,h}
}
function blocksExit(zone,a,half){
 return zone&&Math.abs(zone.x-a.x)<zone.w+half&&Math.abs(zone.y-a.y)<zone.h+half
}
function exitConflict(s,k,a,half){
 const door=exitZone(k,a);
 for(const e of s.es){
  if(e.hp<=0||!B[e.k])continue;
  if(blocksExit(exitZone(e.k,e),a,half))return 'Keep the '+B[e.k].name+' exit clear';
  if(blocksExit(door,e,footprint(e)))return 'Exit blocked by '+B[e.k].name
 }
 if(!door)return '';
 if(door.y+door.h>size||outside(door))return 'Exit outside map';
 const blocked=o=>{
  const dx=Math.max(0,Math.abs(door.x-o.x)-door.w),dy=Math.max(0,Math.abs(door.y-o.y)-door.h);
  return dx*dx+dy*dy<(o.r??56)**2
 };
 if(s.rocks.some(blocked)||s.trees.some(blocked)||s.ore.some(o=>o.amount>0&&blocked(o)))return 'Exit blocked by terrain';
 return ''
}
function survey(s){
 return {slabs:new Map(s.foundations.map(f=>[cellKey(f),f])),nav:indexWorld(obstacles(s))}
}
function area(s,p,k,a,site,prepare=false){
 const n=span(k),half=n*grid/2;
 if(a.x<half||a.y<half||a.x>size-half||a.y>size-half)return 'Outside map';
 if(!inRange(s,p,a))return 'Beyond build range · Max 8 tiles';
 const at=cell=>site?site.slabs.get(cellKey(cell)):slabAt(s,cell);
 if(k==='concrete'){
  const slab=at(a);
  if(slab)return slab.p!==p?'Concrete belongs to another base':'Concrete already laid';
  if(dist(a,mid)<224)return 'Relay site reserved';
  for(const o of site?site.nav.bins[bin(a)]:obstacles(s)){
   const dx=Math.max(0,Math.abs(a.x-o.x)-half),dy=Math.max(0,Math.abs(a.y-o.y)-half);
   if(dx*dx+dy*dy<o.r*o.r)return 'Area obstructed'
  }
 }else{
  if(s.es.some(e=>e.hp>0&&B[e.k]&&
   Math.max(Math.abs(a.x-e.x),Math.abs(a.y-e.y))<half+span(e.k)*grid/2))return 'Plot occupied';
  const conflict=exitConflict(s,k,a,half);if(conflict)return conflict;
  if(s.es.some(e=>U[e.k]&&!isAir(e)&&e.hp>0&&
   Math.hypot(Math.max(0,Math.abs(a.x-e.x)-half),Math.max(0,Math.abs(a.y-e.y)-half))<footprint(e)+1))return 'Unit in construction area';
  for(const cell of square(a,n)){
   const f=at(cell);
   if(f&&f.p!==p)return 'Concrete belongs to another base';
   if(!f){
    if(!prepare)return 'Lay '+n+'×'+n+' concrete first · C';
    const why=area(s,p,'concrete',cell,site);if(why)return why
   }
  }
 }
 return ''
}
function allowed(s,p,k,a){
 const why=permit(s,p,k);
 if(why||!a)return why;
 return k==='concrete'?pourPlan(s,p,snap(a)).reason:area(s,p,k,snap(a,k))
}
// Pick a legal footprint under the pointer, even on the edge of a small pad.
function placement(s,p,k,point){
 const a=snap(point,k);
 if(!B[k]||!area(s,p,k,a))return a;
 const options=square(snap(point),span(k)).sort((x,y)=>dist(x,point)-dist(y,point));
 return options.find(cell=>!area(s,p,k,cell))||a
}
const neighbors=a=>[plot(a,-1,0),plot(a,1,0),plot(a,0,-1),plot(a,0,1)];
function planGrid(s,p,k){
 const site=survey(s),why=permit(s,p,k),cells=new Map();
 if(k==='concrete'){
  const include=a=>{if(!site.slabs.has(cellKey(a)))cells.set(cellKey(a),a)};
  for(const f of s.foundations)if(f.p===p)neighbors(f).forEach(include);
  for(const o of s.ore)if(o.amount>0){
   for(const a of square(snap(o),5))if(dist(a,o)<=2.5*grid)include(a)
  }
  return [...cells.values()].map(a=>({...a,reason:why||area(s,p,k,a,site)}))
 }
 // Show the union of buildable footprints, not overlapping building ghosts.
 if(!why)for(const f of s.foundations)if(f.p===p){
  const n=span(k),a=plot(f,(n-1)/2,(n-1)/2);
  if(!area(s,p,k,a,site))for(const cell of square(a,n))cells.set(cellKey(cell),cell)
 }
 return [...cells.values()]
}
// Preview and replay use the same rectangle and cost. Overlapping existing
// pavement never costs extra. An unaffordable gesture commits nothing.
function pourPlan(s,p,order,site=survey(s)){
 const start=snap(order),end=snap({x:order.x2??order.x,y:order.y2??order.y});
 const w=1+Math.abs(start.x-end.x)/grid,h=1+Math.abs(start.y-end.y)/grid;
 const plan={w,h,tiles:[],blocked:[],cost:0,reason:''};
 if(!Number.isInteger(w)||!Number.isInteger(h)||w>24||h>24){
  plan.reason='Choose up to 24 × 24 tiles';return plan
 }
 const left=Math.min(start.x,end.x),top=Math.min(start.y,end.y);
 let first='';
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const a={x:left+i*grid,y:top+j*grid},why=area(s,p,'concrete',a,site);
  if(!why)plan.tiles.push(a);
  else{
   if(!first)first=why;
   if(why!=='Concrete already laid')plan.blocked.push(a)
  }
 }
 // Flood only through the free squares in this gesture, starting at an
 // owned edge or the apron of a resource. Drag direction never matters.
 const pending=new Map(plan.tiles.map(a=>[cellKey(a),a])),queue=[];
 for(const a of plan.tiles){
  if(bySupply(s,a,2.5)||neighbors(a).some(b=>site.slabs.get(cellKey(b))?.p===p)){
   queue.push(a);pending.delete(cellKey(a))
  }
 }
 for(const a of queue)for(const b of neighbors(a)){
  if(pending.delete(cellKey(b)))queue.push(b)
 }
 if(pending.size){
  plan.tiles=plan.tiles.filter(a=>!pending.has(cellKey(a)));
  plan.blocked.push(...pending.values());
  if(!plan.tiles.length)first='Join an edge or a supply cache'
 }
 plan.cost=plan.tiles.length*concreteCost;
 if(!plan.tiles.length)plan.reason=first||'No clear tiles';
 else if(plan.cost>s.ps[p].cash)plan.reason='Insufficient credits';
 return plan
}
const bounded=a=>({x:clamp(Math.round(a.x),40,size-40),y:clamp(Math.round(a.y),40,size-40)});
function goal(e,a,attack=false,target=0){
 delete e.bay;e.dest=bounded(a);e.attack=attack;e.focus=target;e.path=null;e.task=null;e.retry=0;e.pace=0;e.manual=e.k==='hauler';
}
// Sites are reserved and paid for on placement. Assign the oldest ready
// project to the closest free Constructor. A replacement can finish a site.
function dispatch(s,p){
 const all=own(s,p),rigs=all.filter(a=>a.k==='rig');
 for(const site of all){
  if(!site.build||rigs.some(a=>a.task===site.id))continue;
  const need=B[site.k].need;
  if(site.queued&&need&&!has(s,p,need))continue;
  const rig=nearest(site,rigs.filter(a=>!a.task&&!a.dest&&!a.service));
  if(!rig)return;
  delete rig.stand;goal(rig,site);rig.task=site.id;delete site.queued
 }
}
const vehicle=e=>!!U[e.k]&&U[e.k].home!=='barracks'&&U[e.k].home!=='pad';
// Navigation to a service bay is a detour, not a new order. The original
// destination, target, resource, load, job and group assignment stay intact.
const serviceRange=(station,unit)=>footprint(station)+footprint(unit)+38;
const deliveryRange=(depot,unit)=>footprint(depot)+footprint(unit)+12;
// Top up at home between attacks. In the field keep fighting longer, but
// recall experienced crews a little sooner. Workers retain their jobs.
const deployHealth=85;
function cpuThreshold(s,e,v){
 if(e.retreat)return 95;
 if(!U[e.k].dmg)return e.task?35:50;
 if(!e.sortie&&!e.guard&&!(v.alert>s.t)&&dist(e,v)<=640)return deployHealth;
 return 35+4*s.difficulty+3*e.level
}
function fitToDeploy(e){
 return U[e.k]?.dmg&&!e.service&&!e.retreat&&e.hp*100>=e.max*(vehicle(e)?deployHealth:50)
}
function serviceVehicle(s,e,v,nav){
 const threshold=v.ai?cpuThreshold(s,e,v):e.repairAt??v.repairAt,needed=e.hp*100<e.max*threshold;
 // A CPU reinforcement must leave with a fresh group. Never resume the
 // old assault alone after repairs or after a station loses power.
 if(v.ai&&U[e.k].dmg&&!e.retreat&&(needed||e.service)&&(e.sortie||e.guard||dist(e,v)>640)){
  recall(s,v,[e])
 }
 if(!e.service&&(!needed||e.afterService>s.t||v.low))return false;
 const usable=b=>b?.p===e.p&&b.k==='station'&&!b.build&&b.hp>0;
 let station=e.service&&living(s,e.service.id);
 if(!usable(station))station=nearest(e,s.es.filter(usable));
 if(e.service&&(v.low||!station||!e.service.manual&&!threshold||e.hp>=e.max)){
  const from=e.service;
  delete e.service;e.path=null;e.retry=0;e.servicing=false;
  if(!e.dest&&!e.task&&(e.k!=='hauler'||e.manual)&&!(v.ai&&U[e.k].dmg&&dist(from,v)>640))e.dest={x:from.x,y:from.y};
  return false
 }
 if(!station)return false;
 if(e.hp<=e.max*.25&&!(e.smokeReady>s.t)&&!e.servicing){
  e.smokeUntil=s.t+42;e.smokeReady=s.t+360;effect(s,'smoke',e)
 }
 if(!e.service)e.service={x:e.x,y:e.y};
 if(e.service.id!==station.id){
  delete e.bay;
  e.service.id=station.id;e.path=null;e.retry=0
 }
 const pace=e.pace;e.pace=0;
 e.servicing=travel(s,e,station,serviceRange(station,e),nav);
 e.pace=pace;
 if(e.servicing){
  e.hp=Math.min(e.max,e.hp+(v.tech.tools?12:8)+4*tier(station));
  if(e.hp===e.max)effect(s,'heal',e)
 }
 return true
}
function autonomous(s,p,group){
 if(!group.length)return;
 const defending=group[0].auto==='defend',v=s.ps[p];
 const center={x:0,y:0};
 for(const a of group){center.x+=a.x/group.length;center.y+=a.y/group.length}
 const target=defending?v:nearest(center,s.es.filter(b=>b.k==='hq'&&b.hp>0&&!allied(s,p,b.p)));
 if(!target)return;
 const at=defending?offset(v,Math.atan2(mid.y-v.y,mid.x-v.x),310):target;
 const assigned=slots(s,group,at,group[0].orderFormation);
 const pace=Math.min(...group.map(a=>U[a.k].speed*.1*(v.f===2?1.18:1)*(v.tech.engine?1.15:1)));
 for(const a of group){
  const pt=assigned.get(a);
  goal(a,pt,true);a.pace=pace;
  if(defending)a.post=pt;
  else a.objective=target.id
 }
}
function clearDuty(a){
 delete a.duty;delete a.joining;delete a.sortie;delete a.guard;delete a.post;
 delete a.stand;delete a.squad;delete a.explicit;delete a.objective;delete a.bay
}
function assignDuty(s,group,c,formation){
 const cmd=c.cmd,points=cmd==='escort'?[]:cmd==='patrol'?[bounded(c),bounded({x:c.x2,y:c.y2}),...(c.points||[]).map(bounded)]:[bounded(c)];
 const posts=cmd==='escort'?null:points.map(q=>slots(s,group,q,formation));
 for(const [i,a] of group.entries()){
  clearDuty(a);a.auto=cmd;a.orderFormation=formation;a.dest=a.focus=a.path=null;a.attack=false;
  a.duty=cmd==='escort'?{kind:cmd,target:c.target,index:i}:
   {kind:cmd,points:posts.map(m=>m.get(a)),index:0,center:points[0],radius:c.value??0};
  dutyStep(s,a)
 }
}
function dutyStep(s,a){
 const d=a.duty;if(!d||a.service)return;
 const escort=d.kind==='escort',area=d.kind==='area',leader=escort&&living(s,d.target);
 if(escort&&!leader){clearDuty(a);a.dest=a.path=a.focus=null;a.auto='off';return}
 if(d.kind==='patrol'){
  if(!a.dest||dist(a,d.points[d.index])<26){
   if(d.started)d.index=(d.index+1)%d.points.length;
   d.started=true;goal(a,d.points[d.index],true)
  }
  return
 }
 const center=leader||d.center,r=area?d.radius:330;
 const post=area?d.points[0]:bounded(offset(leader,d.index*2.4,102+Math.floor(d.index/6)*68));
 const threat=a.fireAtWill!==false&&nearest(center,s.es.filter(b=>b.hp>0&&!allied(s,a.p,b.p)&&
  types[b.k].dmg&&(!isAir(b)||!['tank','siege'].includes(a.k))&&dist(b,center)<r&&seen(s,a.p,b)));
 // Never pursue a target outside the protected perimeter.
 const at=threat&&dist(a,center)<r+65?threat:post;
 if(!a.dest&&dist(a,at)>(escort?52:32)||a.dest&&dist(a.dest,at)>45)goal(a,at,true)
}
function reinforce(s,b,a){
 if(!b.link||!U[a.k].dmg)return;
 const ids=b.link.ids.filter(id=>living(s,id));
 const leader=ids.map(id=>living(s,id)).find(x=>U[x.k]?.dmg);
 a.joinGroup=b.link.n;b.link.ids=[...ids,a.id];
 if(leader){
  a.joining=leader.id;if(leader.repairAt!=null)a.repairAt=leader.repairAt;
  followGroup(s,a)
 }
}
function followGroup(s,a){
 const leader=living(s,a.joining);
 if(!leader){delete a.joining;return}
 if(dist(a,leader)>180){
  if(!a.dest||dist(a.dest,leader)>120)goal(a,leader,true);
  return
 }
 delete a.joining;
 for(const k of ['fireAtWill','repairAt','auto','orderFormation','squad']){
  if(leader[k]!=null)a[k]=leader[k];else delete a[k]
 }
 const beside=q=>bounded(offset(q,a.id*2.4,80));
 if(leader.duty){
  a.duty=JSON.parse(JSON.stringify(leader.duty));
  if(a.duty.points)a.duty.points=a.duty.points.map(beside);
  else a.duty.index+=a.id%5+1;
  a.dest=null;dutyStep(s,a)
 }else if(a.auto==='defend'||a.auto==='attack')autonomous(s,a.p,[a]);
 else if(leader.dest)goal(a,beside(leader.dest),leader.attack,leader.focus);
 else {a.dest=a.path=null;if(leader.stand)a.stand=true}
}
function action(s,p,c){
 const v=s.ps[p];if(!v||v.out||s.winner!==null||!c)return 'Unavailable';
 const all=own(s,p),e=all.find(x=>x.id===c.id),k=c.k;
 const pos=Number.isFinite(c.x)&&Number.isFinite(c.y)?bounded(c):null;
 if(c.cmd==='upgrade'){
  const offer=improvement(e);
  if(!offer||e.build||e.upgrade)return 'Upgrade unavailable';
  if(v.cash<offer.cost)return 'Insufficient credits';
  v.cash-=offer.cost;e.upgrade={...offer,left:offer.total};return ''
 }
 if(c.cmd==='gate'&&e?.k==='gate'&&!e.build){
  if(e.open&&s.es.some(a=>U[a.k]&&!isAir(a)&&dist(a,e)<footprint(e)+footprint(a)+1))return 'Gate obstructed';
  e.open=!e.open;s.terrainVersion++;return ''
 }
 if(c.cmd==='repeat'&&e&&B[e.k]&&!e.build){
  if(k==='off'){delete e.repeat;return ''}
  if(!Object.hasOwn(U,k)||U[k].home!==e.k)return 'Invalid production';
  if(U[k].tech&&!v.tech[U[k].tech])return 'Requires '+tech[U[k].tech][0];
  e.repeat=k;return ''
 }
 if(c.cmd==='threshold'){
  if(!Number.isInteger(c.value)||c.value<0||c.value>100)return 'Invalid threshold';
  v.repairAt=c.value;return ''
 }
 if(c.cmd==='ping'&&s.coop&&pos){
  if(v.ping?.until>s.t+40)return 'Wait a moment before pinging again';
  v.ping={...pos,until:s.t+60};return ''
 }
 if(c.cmd==='support'&&Object.hasOwn(support,k)){
 const [,cooldown,kills]=support[k];
 if(v.kills<kills)return 'Requires '+kills+' eliminations';
 if(v.cool[k]>s.t)return 'Support is recharging';
 const stats=supportStats(v);
 if(k==='reserve'){v.cash+=stats.grant;v.earned=(v.earned||0)+stats.grant;effect(s,'income',{...v,p})}
 else if(!pos)return 'Select a location';
 else if(k==='scan'){v.scan={...pos,until:s.t+stats.duration,radius:stats.radius};effect(s,'scan',{...pos,p})}
 else{
 const nearby=s.es.filter(a=>allied(s,p,a.p)&&a.hp>0&&U[a.k]&&dist(a,pos)<=265&&a.hp<a.max);
 if(!nearby.length)return 'No damaged units in range';
 for(const a of nearby){a.hp=Math.min(a.max,a.hp+a.max*stats.heal);effect(s,'heal',a)}
 }
 v.cool[k]=s.t+Math.ceil(cooldown*(v.tech.uplink?.75:1));return '';
 }
 if((c.cmd==='concrete'||c.cmd==='build'&&Object.hasOwn(B,k))&&pos){
 if(c.cmd==='concrete'){
  const plan=pourPlan(s,p,c);if(plan.reason)return plan.reason;
  for(const tile of plan.tiles)s.foundations.push({...tile,p});
  v.cash-=plan.cost;return ''
 }
 const cell=snap(c,k),why=allowed(s,p,k,cell);if(why)return why;
 const b=make(s,p,k,cell.x,cell.y,true);v.cash-=B[k].cost;s.terrainVersion++;
 b.total=b.build=Math.ceil(b.build*(v.tech.prefab?.8:1));b.queued=true;
 dispatch(s,p);return '';
 }
 if(c.cmd==='train'&&e&&Object.hasOwn(U,k)&&U[k].home===e.k&&!e.build){
 const u=U[k];if(u.tech&&!v.tech[u.tech])return 'Requires '+tech[u.tech][0];
 if(e.queue.length>=6)return 'Queue full';
 if(all.reduce((a,b)=>a+Number(!!U[b.k])+b.queue.length,0)>=cap)return 'Unit limit reached';
 if(v.cash<u.cost)return 'Insufficient credits';
 const fast=(v.tech.industry&&e.k==='factory')||(v.tech.drills&&e.k==='barracks');
 const utility=v.tech.dispatch&&(k==='rig'||k==='hauler');
 const total=Math.ceil(u.time*(utility?.75:fast?.8:1)/(1+.2*tier(e)));
 e.queue.push({k,left:total,total});v.cash-=u.cost;return '';
 }
 if(c.cmd==='cancel'&&e&&e.queue.length){v.cash+=U[e.queue.pop().k].cost;return ''}
 if(c.cmd==='research'||c.cmd==='abort')return researchOrder(v,has(s,p,'lab'),c.cmd,k);
 if(c.cmd==='unqueue'&&e?.queued){
  v.cash+=B[e.k].cost;s.es.splice(s.es.indexOf(e),1);s.terrainVersion++;return ''
 }
 if(c.cmd==='sell'&&e&&B[e.k]&&e.k!=='hq'){
 v.cash+=Math.floor(B[e.k].cost*(e.queued?1:e.build?.8:.5))+e.queue.reduce((n,q)=>n+U[q.k].cost,0);e.hp=0;return '';
 }
 if(c.cmd==='rally'&&e&&B[e.k]&&pos){e.rally=pos;return ''}
 if(c.cmd==='surrender'){all.forEach(a=>a.hp=0);v.out=true;return ''}
 if(!Array.isArray(c.ids))return 'Invalid order';
 const units=all.filter(a=>U[a.k]&&c.ids.includes(a.id)),target=living(s,c.target);
 const formation=Number.isInteger(c.formation)&&formations[c.formation]?c.formation:0;
 if(c.cmd==='reinforce'){
  if(e?.k!=='factory'||e.build)return 'Select a completed Vehicle Factory';
  if(c.value===0){delete e.link;return ''}
  if(!Number.isInteger(c.value)||c.value<1||c.value>9||!units.length)return 'Choose a saved group';
  e.link={n:c.value,ids:units.map(a=>a.id)};return ''
 }
 if(c.cmd==='unitrepair'){
  if(!Number.isInteger(c.value)||c.value< -1||c.value>100)return 'Invalid threshold';
  for(const a of units.filter(vehicle)){
   if(c.value<0)delete a.repairAt;else a.repairAt=c.value
  }
  return ''
 }
 if(['area','patrol','escort'].includes(c.cmd)){
  const group=units.filter(a=>U[a.k].dmg);
  if(!group.length)return 'Select combat units';
  if(c.cmd==='area'&&(!pos||!Number.isInteger(c.value)||c.value<180||c.value>750))return 'Invalid area';
  if(c.cmd==='patrol'&&(!pos||!Number.isFinite(c.x2)||!Number.isFinite(c.y2)||dist(pos,{x:c.x2,y:c.y2})<70||
   c.points&&(!Array.isArray(c.points)||c.points.length>6||c.points.some(q=>!Number.isFinite(q?.x)||!Number.isFinite(q?.y)))))return 'Choose distinct patrol points';
  if(c.cmd==='escort'&&(!target||!allied(s,p,target.p)||!['hauler','rig','siege'].includes(target.k)))return 'Select a friendly Hauler, Constructor or Longbow';
  const guards=group.filter(a=>c.cmd!=='escort'||a!==target);
  if(!guards.length)return 'Choose another unit to escort';
  assignDuty(s,guards,c,formation);return ''
 }
 if(c.cmd==='auto'||c.cmd==='fire'){
  const group=units.filter(a=>U[a.k].dmg);
  if(!group.length)return 'Select combat units';
  if(c.cmd==='fire'){
   if(![0,1].includes(c.value))return 'Invalid fire order';
   for(const a of group){
    a.fireAtWill=!!c.value;
    if(!a.fireAtWill&&a.guard){goal(a,a.guard);delete a.guard}
   }
   return ''
  }
  if(!['off','defend','attack'].includes(k))return 'Invalid mode';
  const squad=k==='attack'?(s.orderSeq=(s.orderSeq||0)+1):null;
  for(const a of group){
   clearDuty(a);a.squad=squad;a.auto=k;a.orderFormation=formation;a.dest=a.path=a.focus=null;a.attack=false;a.pace=0;
   delete a.bay;delete a.stand;delete a.post;delete a.guard;delete a.objective;delete a.explicit;
  }
  if(k!=='off')autonomous(s,p,group);
  return ''
 }
 const space=c.cmd==='move'&&pos?slots(s,units,pos,formation):null;
 const pace=(formation||v.ai)?Math.min(...units.map(a=>U[a.k].speed*.1*(v.f===2&&U[a.k].dmg?1.18:1)*(v.tech.engine?1.15:1))):0;
 for(const a of units){
 if(c.cmd==='move'&&pos&&target?.k==='station'&&target.p===p&&!target.build&&vehicle(a)&&
    a.hp<a.max&&(a.k!=='rig'||target.hp>=target.max)){
  a.service={x:a.x,y:a.y,...a.service,id:target.id,manual:true};a.path=null;a.retry=0;continue
 }
 if(c.cmd==='move'&&pos||c.cmd==='stop'){
  delete a.bay;delete a.guard;delete a.post;delete a.stand;delete a.objective;delete a.explicit;
  clearDuty(a);if(a.auto)a.auto='off';
  if(a.service){delete a.service;a.servicing=false;a.afterService=s.t+60}
 }
 if(c.cmd==='stop'){a.stand=true;a.dest=a.task=a.focus=a.path=null;a.attack=false;a.manual=false;a.speed=a.pace=a.retry=0;continue}
 if(c.cmd!=='move'||!pos)continue;
 if(a.k==='rig'&&target&&!target.queued&&allied(s,p,target.p)&&B[target.k]&&(!target.build||target.p===p)){goal(a,target);a.task=target.id;continue}
 if(a.k==='hauler'&&Number.isInteger(c.ore)&&s.ore[c.ore]){a.ore=c.ore;a.dest=null;a.manual=false;a.path=null;a.pace=a.retry=0;continue}
 const enemy=target&&!allied(s,p,target.p)&&seen(s,p,target)&&U[a.k].dmg;
 goal(a,enemy?target:space.get(a),!!(c.attack||enemy),enemy?target.id:0);
 if(c.attack||enemy)a.explicit=true;
 if(units.length>1&&!enemy)a.pace=pace;
 }
 return '';
}

// Footprints are measured on the ground, before isometric projection.
// Plants tall enough to hide a vehicle are part of the shared world.
// A building cannot block a clear tile immediately beside its foundation.
const footprint=e=>B[e.k]?span(e.k)*grid/2:hull[e.k];
const isAir=e=>e.k==='wing';
const tau=2*Math.PI;
const turnDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const offset=(a,dir,d)=>({x:a.x+Math.cos(dir)*d,y:a.y+Math.sin(dir)*d});
function plantTrees(s) {
 let seed=127913+s.map*86471;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const trees=[];
 for(let i=0;i<1430;i++){
  const x=Math.round(60+random()*(size-120)),y=Math.round(60+random()*(size-120));
  const w=Math.round(72+random()*64),r=Math.ceil(w*.325),a={x,y,w,r};
  if(i>=555&&Math.min(x,y,size-x,size-y)>215)continue;
  if(s.ps.some(v=>dist(a,v)<675+r)||dist(a,mid)<(s.mode==='tutorial'?230:770))continue;
  if(s.rocks.some(b=>dist(a,b)<r+b.r+(b.ridge?165:45))||s.ore.some(b=>dist(a,b)<r+205))continue;
  if(onRoad(s,a,85))continue;
  if(trees.some(b=>dist(a,b)<r+b.r+34))continue;
  if(s.es.some(b=>B[b.k]&&dist(a,b)<r+footprint(b)+18))continue;
  trees.push(a)
 }
 return trees
}
function obstacles(s,infantry=false){
 const obs=[...s.rocks,...s.trees];
 for(const a of s.ore)if(a.amount>0)obs.push({x:a.x,y:a.y,r:56});
 for(const a of s.es)if(B[a.k]&&a.hp>0&&a.k!=='mine'&&!a.open&&!(infantry&&a.k==='barrier'))obs.push({x:a.x,y:a.y,r:footprint(a)});
 return obs
}
// Spatial bins keep the narrow phase local even on maps with dense forests.
const bucket=175,stride=size/bucket;
function indexWorld(obs,units=[]){
 const bins=Array.from({length:stride*stride},()=>[]);
 for(const o of obs){
  const reach=o.r+78;
  const x0=Math.max(0,Math.floor((o.x-reach)/bucket)),x1=Math.min(stride-1,Math.floor((o.x+reach)/bucket));
  const y0=Math.max(0,Math.floor((o.y-reach)/bucket)),y1=Math.min(stride-1,Math.floor((o.y+reach)/bucket));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)bins[x+y*stride].push(o)
 }
 return {obs,bins,units}
}
const bin=a=>Math.floor(a.x/bucket)+stride*Math.floor(a.y/bucket);
const outside=a=>a.x<40||a.x>size-40||a.y<40||a.y>size-40;
function intersects(a,dx,dy,len,o,r){
 const x=o.x-a.x,y=o.y-a.y;
 const t=clamp((x*dx+y*dy)/len,0,1);
 return (x-t*dx)**2+(y-t*dy)**2<r*r-1e-6
}
function clear(nav,a,b,r){
 if(outside(b))return false;
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
 const list=r<=36&&(bin(a)===bin(b)||len<=42*42)?nav.bins[bin(b)]:nav.obs;
 for(const o of list)if(intersects(a,dx,dy,len,o,r+o.r))return false;
 return true
}
function occupied(units,e,at,r){
 for(const b of units){
  if(e===b||b.hp<=0||isAir(b)!==isAir(e))continue;
  const m=r+footprint(b);
  if(Math.abs(b.x-at.x)<m&&Math.abs(b.y-at.y)<m&&dist(b,at)<m)return true
 }
 return false
}
// Used by spawn, formation slots, blocked clicks and save migration.
function vacant(nav,e,point,reserved=[],extra=[],door=null){
 const r=footprint(e),air=isAir(e);
 const ok=q=>(air||clear(nav,door||q,q,r+1))&&!reserved.some(b=>dist(b,q)<b.r+r+9)&&!occupied(extra,e,q,r+1);
 const center=bounded(point);
 if(ok(center))return center;
 const start=door?Math.PI/2:Math.atan2(e.y-center.y,e.x-center.x);
 for(let ring=1;ring<=(door?12:60);ring++){
  const n=8*ring,d=ring*12;
  for(let j=0;j<n;j++){
   const k=(j%2?1:-1)*Math.ceil(j/2),q=bounded(offset(center,start+tau*k/n,d));
   if(ok(q))return q
  }
 }
 return null
}
function prepareWorld(s) {
 s.trees=plantTrees(s);
 const nav=indexWorld(obstacles(s)),placed=[];
 for(const a of s.es)if(U[a.k]){
  const q=vacant(nav,a,a,[],placed);
  if(q)Object.assign(a,q);
  placed.push(a);a.path=null;a.speed=0;a.retry=0
 }
}
const formations=['Compact','Line','Column','Wedge','Tactical'];
function slots(s,group,pos,formation){
 const nav=indexWorld(obstacles(s)),goals=new Map();
 for(const air of [false,true]){
  const members=group.filter(e=>isAir(e)===air),n=members.length;
  if(!n)continue;
  const cx=members.reduce((x,a)=>x+a.x,0)/n,cy=members.reduce((y,a)=>y+a.y,0)/n;
  const heading=Math.atan2(pos.y-cy,pos.x-cx);
  const x=Math.cos(heading),y=Math.sin(heading);
  // Leave passing room for the back ranks when a group is sent onto
  // a solid landmark and has to park on both sides of it.
  const rock=!air&&s.rocks.some(a=>dist(a,pos)<a.r);
  const spacing=Math.max(...members.map(footprint))*(rock?3:2)+10;
  const cols=formation===1?n:formation===2?1:Math.ceil(Math.sqrt(n));
  const rows=Math.ceil(n/cols),targets=[],reserved=[];
  const parked=s.es.filter(a=>U[a.k]&&!group.includes(a)&&!a.dest&&!a.moving);
  for(let i=0;i<n;i++){
   const row=Math.floor(i/cols),length=Math.min(n-row*cols,cols);
   let across=i%cols-(length-1)/2,front=(rows-1)/2-row;
   if(formation===3){
    const rank=Math.ceil(i/2);
    across=rank*(i%2?-1:1)*.81;front=(Math.floor(n/2)/2-rank)*.81
   }
   targets.push({x:pos.x+spacing*(front*x-across*y),y:pos.y+spacing*(front*y+across*x)})
  }
  // The tactical ranks are relative to the direction of travel.
  const rank=a=>({tank:0,rover:0,siege:2}[a.k]??1);
  if(formation===4){
   const ranks=[0,1,2].filter(r=>members.some(a=>rank(a)===r));
   targets.length=0;
   const lines=[];
   for(const r of ranks){
    const count=members.filter(a=>rank(a)===r).length;
    for(let i=0;i<count;i+=cols)lines.push(Math.min(cols,count-i))
   }
   for(const [row,len] of lines.entries())for(let j=0;j<len;j++){
    const front=(lines.length-1)/2-row,across=j-(len-1)/2;
    targets.push({x:pos.x+spacing*(front*x-across*y),y:pos.y+spacing*(front*y+across*x)})
   }
  }
  // Favor the nearest unassigned unit, then uncross routes by pairwise swaps.
  const unassigned=[...members],ordered=targets.map(q=>{
   const a=nearest(q,unassigned);
   unassigned.splice(unassigned.indexOf(a),1);return a
  });
  if(formation===4)ordered.sort((a,b)=>rank(a)-rank(b));
  for(let pass=0;pass<3;pass++)for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
   const a=ordered[i],b=ordered[j],p=targets[i],q=targets[j];
   if(formation===4&&rank(a)!==rank(b))continue;
   if(dist(a,p)**2+dist(b,q)**2>dist(a,q)**2+dist(b,p)**2+.01){ordered[i]=b;ordered[j]=a}
  }
  for(const [i,a] of ordered.entries()){
   const q=vacant(nav,a,targets[i],reserved,parked)||bounded(a);
   reserved.push({...q,r:footprint(a)});goals.set(a,q)
  }
 }
 return goals
}

// A* joins the true start and finish to a lattice. Every edge, including
// diagonals and shortcuts, must clear the full swept ground footprint.
const edge=28,side=size/edge;
const cells=Array.from({length:side*side},(_,i)=>({x:(i%side+.5)*edge,y:(Math.floor(i/side)+.5)*edge}));
function route(nav,a,end,r,job=null,stop=0){
 if(clear(nav,a,end,r))return [end];
 const start=Math.floor(a.x/edge)+Math.floor(a.y/edge)*side;
 const cost=new Float64Array(cells.length).fill(Infinity);
 const parent=new Int32Array(cells.length),closed=new Uint8Array(cells.length);
 const heap=[];
 function push(id,score){
  let i=heap.length;
  while(i>0){
   const p=(i-1)>>1;
   if(heap[p].score<=score)break;
   heap[i]=heap[p];i=p
  }
  heap[i]={id,score}
 }
 function pop(){
  const first=heap[0],last=heap.pop();
  if(heap.length){
   let i=0;
   while(i*2+1<heap.length){
    let j=i*2+1;if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;
    if(last.score<=heap[j].score)break;
    heap[i]=heap[j];i=j
   }
   heap[i]=last
  }
  return first.id
 }
 let best=start,bd=dist(a,end),found=false;
 cost[start]=0;push(start,bd);
 while(heap.length){
  const id=pop();
  if(closed[id])continue;
  closed[id]=1;
  const at=id===start?a:cells[id],d=dist(at,end);
  if(d<bd){bd=d;best=id}
  if(d<=edge*3&&clear(nav,at,end,r)){best=id;found=true;break}
  // The nearest side of a building may be cut off. A reachable point
  // on another side can finish the same job without crossing obstacles.
  if(job&&dist(at,job)<=stop+edge*2){
   const point=offset(job,Math.atan2(at.y-job.y,at.x-job.x),stop-1);
   if(clear(nav,at,point,r)){end=point;best=id;found=true;break}
  }
  for(const delta of [-side,-1,1,side,-side-1,1-side,side-1,side+1]){
   const j=id+delta,b=cells[j];
   if(!b||closed[j]||Math.abs(b.x-at.x)>edge*1.6)continue;
   const g=cost[id]+dist(at,b);
   if(cost[j]<=g||!clear(nav,at,b,r))continue;
   parent[j]=id;cost[j]=g;push(j,g+dist(b,end))
  }
  // A Constructor can fit through a narrow HQ exit between two rows of
  // navigation cells. Connect it to a visible cell beyond the pinch point.
  if(job&&id===start&&!heap.length){
   for(let y=-4;y<=4;y++)for(let x=-4;x<=4;x++){
    const j=start+y*side+x,b=cells[j];
    if(!b||j===start||Math.abs(b.x-a.x)>edge*5||!clear(nav,a,b,r))continue;
    parent[j]=start;cost[j]=dist(a,b);push(j,cost[j]+dist(b,end))
   }
  }
 }
 const reverse=found?[end]:[];
 for(let j=best;j!==start;j=parent[j])reverse.push(cells[j]);
 const path=[];
 for(let from=a,i=reverse.length-1;i>=0;){
  let j=i;
  while(j>0&&clear(nav,from,reverse[j-1],r))j--;
  from=reverse[j];path.push(from);i=j-1
 }
 return path
}

// A blocked convoy waits briefly, then plans around the nearby traffic.
// Moving units are never permanently baked into the terrain.
function avoidTraffic(nav,e,to,parkedOnly=false){
 const local=nav.units.filter(b=>b!==e&&b.hp>0&&!isAir(b)&&(!b.moving&&!b.dest||!parkedOnly&&(dist(e,b)<250||dist(to,b)<200)));
 return indexWorld(nav.obs.concat(local.map(b=>({x:b.x,y:b.y,r:footprint(b)}))))
}
function blocker(nav,e,b){
 const dx=b.x-e.x,dy=b.y-e.y,len=dx*dx+dy*dy||1,r=footprint(e);
 for(const other of nav.units){
  if(e===other||other.hp<=0||isAir(e)!==isAir(other))continue;
  const m=r+footprint(other);
  if(Math.abs(e.x-other.x)>m+Math.abs(dx)||Math.abs(e.y-other.y)>m+Math.abs(dy))continue;
  if(intersects(e,dx,dy,len,other,m))return other
 }
}
// Plan against one snapshot of both lanes before anyone moves. Opposing
// ground vehicles take the shorter side, keeping right on a head-on tie.
// The hint only changes steering. The path, job and final slot stay intact.
function passingLanes(s,nav){
 const traffic=[];
 for(const a of nav.units){
  if(!vehicle(a)||a.servicing||a.wait>0||a.hp<=0||a.stand&&!a.service)continue;
  const to=a.path?.[0]||a.dest;
  if(!to)continue;
  const length=dist(a,to);
  if(length<40)continue;
  traffic.push({a,x:(to.x-a.x)/length,y:(to.y-a.y)/length,length,r:footprint(a)})
 }
 // A vehicle that has pulled off keeps the shoulder until the approaching
 // column has cleared it. A timeout also releases abandoned encounters.
 for(const a of nav.units)if(a.bay){
  const {ox,oy,fx,fy,until}=a.bay;
  const waiting=s.t<until&&a.retry<4&&traffic.some(b=>{
   if(b.a===a||b.a.bay||b.x*fx+b.y*fy>-.78||!allied(s,a.p,b.a.p))return false;
   const x=b.a.x-ox,y=b.a.y-oy,forward=x*fx+y*fy;
   return forward>-70&&forward<540&&Math.abs(x*fy-y*fx)<84
  });
  if(!waiting){delete a.bay;a.path=null}
 }
 const hints=new Map();
 function steer(e,d,angle){
  if(!hints.has(e)||d<hints.get(e).d)hints.set(e,{d,angle})
 }
 for(let i=0;i<traffic.length;i++)for(let j=i+1;j<traffic.length;j++){
  const u=traffic[i],v=traffic[j],a=u.a,b=v.a;
  const dx=b.x-a.x,dy=b.y-a.y;
  if(a.bay||b.bay||dx*dx+dy*dy>520*520||u.x*v.x+u.y*v.y>-.92||!allied(s,a.p,b.p))continue;
  const scale=Math.hypot(u.x-v.x,u.y-v.y),x=(u.x-v.x)/scale,y=(u.y-v.y)/scale;
  const ahead=dx*x+dy*y,across=dy*x-dx*y,space=u.r+v.r+10;
  if(ahead<1||Math.abs(across)>space+8||Math.min(u.length,v.length)<ahead*.46)continue;
  if(!clear(nav,a,b,Math.min(u.r,v.r)-1))continue;
  const side=across>8?-1:1;
  const lane=(e,t,n)=>({x:e.x+x*t-y*n,y:e.y+y*t+x*n});
  const room=(e,t,n,r)=>clear(nav,e,lane(e,t,n),r+1);
  const mid=ahead*.5;
  let shift=Math.max(0,space+side*across)/2;
  // Leave room for a second file alongside the oncoming vehicle.
  if(traffic.length>=4&&ahead>130&&ahead<=320&&side===1&&traffic.some(w=>{
   if(w===v||w.x*v.x+w.y*v.y<.92||w.a.p!==b.p)return false;
   const ox=w.a.x-b.x,oy=w.a.y-b.y,side=Math.abs(oy*x-ox*y);
   return Math.abs(ox*x+oy*y)<55&&side>v.r+w.r-2&&side<115
  })&&room(a,mid,shift+46,u.r)&&room(b,-mid,-shift-46,v.r))shift+=46;
  let left=side*shift,right=-left;
  if(!room(a,mid,left,u.r)||!room(b,-mid,right,v.r)){
   // Along a wall one vehicle can take the entire lateral displacement.
   const bias=[.25,-.25,.5,-.5,1,-1].find(f=>
    room(a,mid,left*(1+f),u.r)&&room(b,-mid,right*(1-f),v.r));
   if(bias!=null){left*=1+bias;right*=1-bias}
   else{
    // One lane only. Pull off at the near shoulder before entering it.
    const giveWay=(e,sign,normal,r)=>{
     if(ahead<185||e.service||e.task)return false;
     const leader=traffic.find(other=>other.a.bay&&allied(s,e.p,other.a.p)&&other.a.bay.fx*x*sign+other.a.bay.fy*y*sign>.9&&
      dist(e,other.a.bay)<190);
     const point=leader?lane(leader.a.bay,-sign*(r+leader.r+24),0):
      lane(e,sign*36,Math.sign(normal)*Math.max(Math.abs(normal),space+18));
     if(!clear(nav,e,point,r+3)||occupied(nav.units,e,point,r+4))return false;
     e.bay={...point,ox:e.x,oy:e.y,fx:x*sign,fy:y*sign,until:s.t+110};
     hints.delete(e);return true
    };
    if(!giveWay(b,-1,right*2,v.r))giveWay(a,1,left*2,u.r);
    continue
   }
  }
  if(ahead>320)continue;
  const forward=clamp(ahead*.33,22,100);
  if(room(a,forward,left,u.r))steer(a,ahead,Math.atan2(y*forward+x*left,x*forward-y*left));
  if(room(b,-forward,right,v.r))steer(b,ahead,Math.atan2(-y*forward+x*right,-x*forward-y*right))
 }
 return hints
}
function travel(s,e,to,stop,nav){
 const u=U[e.k],v=s.ps[e.p],air=isAir(e),r=footprint(e);
 const d=dist(e,to);
 if(d<=stop+(stop>3?2.5:1.5)){e.path=null;e.retry=0;return true}
 const traffic=e.retry>=4;
 if(e.path&&e.planId!==s.terrainVersion){
  // Distant construction must not interrupt a convoy mid-turn.
  if(!air&&(!e.path.length||e.path.some((q,i)=>!clear(nav,i?e.path[i-1]:e,q,r))))e.path=null;
  e.planId=s.terrainVersion
 }
 if(!e.path||dist(e.pathEnd,to)>20||traffic||!e.path.length&&s.t>=e.recheck){
  const grid=traffic&&!air?avoidTraffic(nav,e,to):nav;
  let raw=stop<=3?to:offset(to,Math.atan2(e.y-to.y,e.x-to.x),stop);
  // An occupied or obstructed approach is not a service point. Search
  // around the target instead of parking just outside working range.
  if(stop>3&&!air&&v.ai){
   const open=q=>clear(grid,q,q,r+1)&&!occupied(nav.units,e,q,r+1);
   if(!open(raw)){
    const bearing=Math.atan2(e.y-to.y,e.x-to.x);
    for(let i=1;i<=24;i++){
     const q=offset(to,bearing+(i%2?1:-1)*Math.ceil(i/2)*tau/24,stop-2);
     if(open(q)){raw=q;break}
    }
   }
  }
  const end=air?bounded(raw):vacant(grid,e,raw);
  e.pathEnd={x:to.x,y:to.y};
  e.planId=s.terrainVersion;e.retry=0;e.recheck=s.t+28;e.detour=traffic;
  e.path=!end?[]:air?[end]:route(grid,e,end,r,v.ai&&stop>3?to:null,stop);
  if(!air&&!traffic&&stop<=3&&e.path.length){
   // Factor parked vehicles into the first route rather than steering at them.
   const hit=e.path.some((q,i)=>{
    const from=i?e.path[i-1]:e;
    const dx=q.x-from.x,dy=q.y-from.y,len=dx*dx+dy*dy||1;
    return nav.units.some(b=>e!==b&&!b.dest&&!b.moving&&!isAir(b)&&intersects(from,dx,dy,len,b,r+footprint(b)))
   });
   if(hit){
    const parked=avoidTraffic(nav,e,to,true);
    const parkEnd=vacant(parked,e,raw);
    if(parkEnd){e.path=route(parked,e,parkEnd,r);e.detour=true}
   }
  }
  if(e.detour&&stop<=3&&!e.focus&&e.path.length){
   // A parked unit may have claimed this slot since the order was issued.
   // Commit to the nearby reachable parking place instead of circling it.
   const last=e.path.at(-1);
   if(dist(last,to)<r*2+14&&dist(last,to)>1&&nav.units.some(b=>b!==e&&!isAir(b)&&!b.dest&&!b.moving&&dist(b,to)<footprint(b)+r+1)){
    e.dest=bounded(last);e.pathEnd=e.dest
   }
  }
  if(traffic&&!e.path.length)e.recheck=s.t+6+e.id%5;
  if(traffic&&stop<=3&&d<r*2+16&&e.path.length>1&&dist(e,e.path[0])+dist(e.path[0],to)>2*d)return true;
 }
 const path=e.path;
 // Omit a corner as soon as the next leg is reachable from here.
 while(path.length>1&&(dist(e,path[0])<.5||!e.detour&&clear(nav,e,path[1],r+1)))path.shift();
 if(path.length===1&&dist(e,path[0])<1.6)path.shift();
 if(!path.length){
  if(stop<=3&&(d<r*2+9||e.detour&&d<4*r+25))return true;
  return false
 }
 const next=e.bay||path[0],distance=dist(e,next);
 if(e.bay&&distance<2)return false;
 const heavy=e.k==='tank'||e.k==='siege',foot=u.home==='barracks';
 const desired=nav.lanes.get(e)?.angle??Math.atan2(next.y-e.y,next.x-e.x),delta=turnDelta(e.dir,desired);
 const yaw=foot?1.5:heavy ? .315 : air ? .47 : .42;
 e.dir+=clamp(delta,-yaw,yaw);
 if(Math.abs(e.dir)>Math.PI)e.dir-=Math.sign(e.dir)*tau;
 // Pivot at large heading changes. Brake before a bend or a final stop.
 const remain=Math.max(0,Math.abs(delta)-yaw);
 if(remain>.82||distance<9&&remain>.03)return false;
 const max=Math.min(e.pace||Infinity,u.speed*.1*(v.f===2&&u.dmg?1.18:1)*(v.tech.engine?1.15:1)*(v.tech.freight&&e.k==='hauler'?1.15:1)*(v.tech.turbo&&['rover','wing'].includes(e.k)?1.12:1));
 const accel=max*(foot ? .8 : heavy ? .22 : .32);
 const target=max*Math.cos(remain*1.53);
 const speed=Math.min(distance,target,(e.speed||0)+accel,Math.sqrt(2*accel*distance));
 const b=offset(e,e.dir,speed);
 if((!air&&!clear(nav,e,b,r))||outside(b)){
  if(remain<.001)e.path=null;
  return false
 }
 const ahead=blocker(nav,e,b);
 if(ahead){
  if(remain>.001)return false;
  // Air units may share a flight path but still reserve landing positions.
  if(air&&d<r*2+4)return true;
  if(!air){
   e.retry=(e.retry||0)+1;
   if(d<r+footprint(ahead)+4&&stop<=3&&!ahead.dest&&dist(ahead,to)<r+footprint(ahead)+2)return true;
   return false
  }
 }
 e.x=b.x;e.y=b.y;e.moving=true;e.speed=speed;e.retry=0;
 return false
}
function spawn(s,e,k,units){
 const nav=indexWorld(obstacles(s,U[k].home==='barracks'));
 const unit={k,x:e.x,y:e.y};
 // A rally point is the destination. It never relocates the production door.
 const start=exitZone(e.k,e);
 // Favor the outward lane when occupied, never jump a wall to find space.
 // A pre-existing blocked door in an older save keeps the legacy fallback.
 const door=isAir(unit)||clear(nav,start,start,footprint(unit)+1)?start:null;
 const q=vacant(nav,unit,start,[],s.es.filter(b=>U[b.k]),door);
 if(!q)return false;
 const a=make(s,e.p,k,q.x,q.y);units.push(a);
 a.dir=Math.atan2(a.y-e.y,a.x-e.x);
 if(e.rally&&k!=='hauler')goal(a,e.rally,true);
 reinforce(s,e,a);
 effect(s,'ready',a);return true
}
function effect(s,kind,a,b=a) {
 // A lethal shot has just one burst, emitted by the target. Use the
 // firing tank's rank before any promotion, even when the target is an Ace.
 const rank=kind==='blast'?(a.impactRank||0):a.k==='tank'?(a.level||0):0;
 const fx={kind,x:a.x,y:a.y,toX:b.x,toY:b.y,t:s.t,k:a.k,p:a.p,rank,source:a.id||0,target:b.id||0};s.fx.push(fx);return fx;
}
function hurt(s,e,t,dmg){
 if(t.hp<=0)return;
 if(U[t.k]?.home==='factory'){
  if(s.ps[t.p].tech.laminate)dmg*=.92;
  if(s.ps[t.p].tech.reactive&&['mine','siege'].includes(e.k))dmg*=.8
 }
 t.hp-=dmg*((U[t.k]?s.ps[t.p].tech.plates:s.ps[t.p].tech.masonry)?.85:1);
 t.hurt=s.t;
 if(!s.contact){s.contact=s.t;record(s,e.p,'First contact')}
 if(e.k==='siege'||e.k==='tank'&&e.id%3===0)scar(s,t,'crater');
 if(t.hp<=0){
  const v=s.ps[e.p];
  t.destroyed=true;
  if(U[t.k]){
   v.unitsKilled=(v.unitsKilled||0)+1;
   const owner=s.ps[t.p];owner.unitsLost=(owner.unitsLost||0)+1
  }else if(!forts.includes(t.k))record(s,t.p,B[t.k].name+' destroyed');
  if(e.k==='tank')t.impactRank=e.level;
  if(++v.kills%tpKillStep===0)v.tp++;
  const before=e.level;
  e.level=Math.min(3,Math.floor(++e.kills/2));
  if(e.level>before&&e.k==='tank')effect(s,'promote',e);
 }
}
function combat(s,e,v){
 const u=types[e.k];if(!u.dmg||u.b&&v.low||e.dest&&!e.attack)return false;
 const restricted=e.fireAtWill===false&&!e.explicit;
 if(restricted&&e.auto!=='attack')return false;
 const r=range(s,e);
 const can=t=>t.hp>0&&(!restricted||t.id===e.objective)&&!allied(s,e.p,t.p)&&(!concealed(s,t)||seen(s,e.p,t))&&!(t.k==='wing'&&['tank','siege'].includes(e.k));
 let target=e.focus?living(s,e.focus):null;
 if(target&&(!can(target)||!seen(s,e.p,target)))target=null;
 if(target&&dist(e,target)>r+types[target.k].r){e.dest=bounded(target);return false}
 if(!target)target=nearest(e,s.es.filter(t=>dist(e,t)<=r+types[t.k].r&&can(t)),(a,b)=>dist(a,b)+(types[b.k].dmg?0:85));
 if(!target)return false;
 e.aim=Math.atan2(target.y-e.y,target.x-e.x);
 if(e.cd<=0){
 const ambush=v.tech.ambush&&!u.b&&s.t-(e.fire??-100)>=80;
 e.cd=u.reload-(e.k==='tank'&&v.tech.loader?2:0);e.fire=s.t;const shot=effect(s,'shot',e,target);
 let damage=u.dmg*(v.tech.over?1.25:1)*(1+e.level*.13)*(1+tier(e)*.2)*(ambush?1.22:1);
 if(v.tech.ballistics&&B[target.k]&&['tank','siege'].includes(e.k))damage*=1.14;
 if(e.k==='lancer'&&['tank','wing','siege','rover'].includes(target.k))damage*=1.68;
 if(['rover','team'].includes(e.k)&&U[target.k]?.home==='barracks')damage*=1.5;
 if(e.k==='tank'&&U[target.k]?.home==='barracks')damage*=.55;
 hurt(s,e,target,damage);shot.lethal=target.hp<=0;
 if(e.k==='siege')for(const a of s.es)if(a!==target&&can(a)&&dist(target,a)<90)hurt(s,e,a,damage*.46);
 }
 return true;
}
function logistics(s,e,v,obs){
 if(e.task){
 const target=living(s,e.task);
 if(!target||target.hp>=target.max&&!target.build){e.task=e.dest=e.path=null;return}
 if(!travel(s,e,target,footprint(target)+footprint(e)+13,obs))return;
 if(target.build){
 target.build--;target.hp=Math.min(target.max,target.hp+.82*target.max/(target.total||B[target.k].time));
 if(!target.build){
  target.hp=Math.round(target.hp);e.task=e.dest=e.path=null;effect(s,'done',target);
  if(target.k==='factory'&&!v.ai)s.factoryAt??=s.t;
  if(target.k==='depot'&&own(s,e.p).filter(x=>U[x.k]).length<cap)spawn(s,target,'hauler',obs.units)
 }
 }else if(v.cash>=2){v.cash-=2;target.hp=Math.min(target.max,target.hp+(v.tech.tools?10.5:7))}
 return;
 }
 if(e.k==='hauler'&&!e.manual){
 const docks=s.es.filter(a=>a.k==='depot'&&a.p===e.p&&!a.build&&a.hp>0);
 const depot=nearest(e,docks);if(!depot)return;
 if(e.wait>0){e.wait--;return}
 if(e.loaded){
 if(travel(s,e,depot,deliveryRange(depot,e),obs)){
 const money=Math.floor(e.loaded*(v.tech.cargo?1.4:1)*(v.f===1?1.25:1)*(1+.1*tier(depot))*(v.tech.exchange?1.12:1));
 v.cash+=money;v.earned=(v.earned||0)+money;v.collected+=money;e.loaded=0;e.wait=v.tech.handling?13:17;effect(s,'income',e)
 }
 }else{
 let node=s.ore[e.ore];if(!node?.amount)node=nearest(e,s.ore.filter(b=>b.amount));
 if(node&&travel(s,e,node,56+footprint(e)+9,obs)){e.loaded=Math.min(node.amount,155);node.amount-=e.loaded;if(!node.amount)s.terrainVersion++;e.wait=v.tech.handling?23:31}
 }
 return;
 }
 if(e.dest&&travel(s,e,e.dest,0,obs)){e.dest=e.focus=e.path=null;e.manual=false;e.pace=0;delete e.explicit}
}
// Look for visible threats to structures, workers or units under fire.
// Guards remember their post. A fresh player order always takes precedence.
function defend(s,p,v){
 const all=own(s,p);
 const posts=all.filter(a=>B[a.k]||!U[a.k].dmg||s.t-a.hurt<=25||!a.dest||a.guard);
 const threats=s.es.filter(a=>U[a.k]?.dmg&&a.hp>0&&!allied(s,p,a.p)&&
  posts.some(b=>dist(a,b.guard||b)<(B[b.k]?490:U[b.k].dmg?345:410))&&seen(s,p,a));
 if(v.ai&&threats.some(a=>dist(a,v)<850))v.alert=s.t+45;
 const idle=all.filter(e=>U[e.k]?.dmg&&!e.service&&e.fireAtWill!==false&&
  !(v.ai&&vehicle(e)&&e.hp<e.max*.5)&&
  !e.retreat&&!e.joining&&!e.duty&&!e.sortie&&(!e.dest||e.guard||e.auto==='defend')&&!e.stand&&e.auto!=='attack'&&e.auto!=='off');
 // Assign nearby responders per enemy. One scout cannot pull a whole
 // army away from the opposite entrance. In-range fire is independent.
 const assignments=new Map();
 for(const enemy of threats.sort((a,b)=>dist(a,v)-dist(b,v))){
  const candidates=idle.filter(e=>!assignments.has(e)&&
   dist(e.auto==='defend'?v:e.guard||e,enemy)<(v.ai||e.auto==='defend'?850:610)&&
   !(isAir(enemy)&&['tank','siege'].includes(e.k)));
  candidates.sort((a,b)=>dist(a,enemy)-dist(b,enemy));
  for(const e of candidates.slice(0,3))assignments.set(e,enemy)
 }
 for(const e of idle){
  const enemy=assignments.get(e);
  if(enemy){
   if(!e.guard)e.guard=e.post||{x:e.x,y:e.y};
   if(!e.dest||dist(e.dest,enemy)>50)goal(e,enemy,true)
  }else if(e.guard){
   goal(e,e.guard,true);delete e.guard
  }
 }
}
// Pick a real construction order, including any power it will need. Count
// sites as well as finished buildings so rebuilding cannot create duplicates.
function expansion(s,v,all){
 const count=k=>all.filter(a=>a.k===k).length;
 if(v.low)return 'plant';
 const essential=['plant','depot','barracks','factory'].find(k=>!count(k));
 if(essential)return essential;
 const towers=count('sentry'),urgent=all.some(a=>vehicle(a)&&a.hp<a.max*.5);
 let k;
 if(!count('station')&&(urgent||towers))k='station';
 else if(!towers)k=s.difficulty||s.t>=1250?'sentry':null;
 else if(s.difficulty&&v.waves&&towers<2)k='sentry';
 else if(s.difficulty===3&&count('factory')<2)k='factory';
 else if(!count('lab'))k='lab';
 if(k&&v.produced-v.used+B[k].power<0)return 'plant';
 return k
}
function repairPriority(s,v,b){
 if(!b||!B[b.k]||b.build||b.hp>=b.max)return 0;
 const health=b.hp/b.max,hit=s.t-b.hurt<40;
 if(b.k==='hq'&&(health<.65||hit))return 6;
 if(health<.35||hit&&health<.6)return 5;
 if(b.k==='hq'||hit||health<.6)return 4;
 if(['plant','depot','station','factory'].includes(b.k)&&health<.9)return 3;
 return health<.95||!v.low&&v.cash>1200?1:0
}
function aiBuild(s,p,v,all,level){
 const rigs=all.filter(a=>a.k==='rig'),hq=all.find(a=>a.k==='hq');
 if(!rigs.length){
  if(hq&&!hq.queue.length)action(s,p,{cmd:'train',k:'rig',id:hq.id});
  return U.rig.cost
 }
 const site=all.find(a=>a.build);
 const k=site?null:expansion(s,v,all);
 const budget=k?B[k].cost+span(k)**2*concreteCost:0;
 const damage=all.filter(b=>repairPriority(s,v,b)&&!rigs.some(a=>a.task===b.id));
 const score=b=>repairPriority(s,v,b)-b.hp/b.max;
 damage.sort((a,b)=>score(b)-score(a));
 // Reassign a busy Constructor only for a more urgent emergency. A paused
 // site stays paid for and is picked back up once the builder is free.
 for(const b of damage){
  const rank=repairPriority(s,v,b);
  if(v.cash<2||rank<4&&(v.low||v.cash<150||rank===1&&v.cash<budget+150))break;
  const eligible=rigs.filter(a=>!a.service&&(!a.task||rank>=5&&rank>repairPriority(s,v,living(s,a.task))));
  const rig=nearest(b,eligible,(x,a)=>dist(x,a)+(a.task?size:0));
  if(!rig){
   if(level>=2&&rank>=3&&rigs.length<2&&hq&&!hq.queue.length&&v.cash>=U.rig.cost+200)
    action(s,p,{cmd:'train',k:'rig',id:hq.id});
   break
  }
  goal(rig,b);rig.task=b.id
 }
 const fixing=rigs.some(a=>a.task&&!living(s,a.task)?.build);
 const reserve=fixing?Math.max(budget,160):budget;
 const rig=rigs.find(e=>!e.task&&!e.service);
 if(!rig)return reserve;
 if(site){
  if(!site.queued&&!rigs.some(a=>a.task===site.id)){goal(rig,site);rig.task=site.id}
  return reserve
 }
 if(!k||permit(s,p,k)||fixing&&v.cash<budget+160)return reserve;
 const dx=v.x<mid.x?1:-1,dy=v.y<mid.y?1:-1;
 const [i,j]={plant:all.some(e=>e.k==='plant')?[1,-2]:[0,-1],depot:[-1,-1],barracks:[1,0],
  factory:all.some(e=>e.k==='factory')?[-1,1]:[0,1],sentry:all.some(e=>e.k==='sentry')?[-1,0]:[1,1],lab:[-2,0],station:[1,-1]}[k];
 const ideal=plot(snap(v),4*i*dx,4*j*dy),ground=survey(s);
 const choices=plots(s,p,k).sort((a,b)=>dist(a,ideal)-dist(b,ideal));
 for(const a of choices){
  if(area(s,p,k,a,ground,true))continue;
  const order=siteOrder(k,a),plan=pourPlan(s,p,order,ground);
  if(plan.blocked.length||v.cash<B[k].cost+plan.cost)continue;
  if(plan.cost&&action(s,p,order))continue;
  if(!action(s,p,{cmd:'build',k,...a}))return fixing?160:0
 }
 return reserve
}
// Integer mixing keeps tactics reproducible during online command replay.
function roll(s,p,wave,salt){
 let n=Math.imul(wave+1,0x732f5)+Math.imul(s.map*7+p+1,0x13245)+Math.imul(salt,0x45d9f3b);
 n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)%100
}
function scout(s,p,v,target){
 const enemy=s.ps.indexOf(target);
 if(v.cool.scan>s.t&&v.intel?.p===enemy&&v.intel.t+140>s.t)return;
 if(!(v.cool.scan>s.t))action(s,p,{cmd:'support',k:'scan',x:target.x,y:target.y});
 const spotted=s.es.filter(a=>a.p===enemy&&a.hp>0&&seen(s,p,a));
 if(!spotted.length)return;
 const fighters=spotted.filter(a=>U[a.k]?.dmg);
 const count=fn=>fighters.filter(fn).length;
 const counter=count(a=>['tank','siege','wing'].includes(a.k))>fighters.length*.45?'lancer':
  count(a=>U[a.k].home==='barracks')>fighters.length*.45?'rover':null;
 const econ=spotted.find(a=>a.k==='depot')||spotted.find(a=>a.k==='hauler');
 const angle=Math.atan2(v.y-target.y,v.x-target.x);
 const routes=[1,-1,.58,-.58].map(side=>{
  const dir=angle+side*1.52,entry=bounded(offset(target,dir,405)),point=bounded(offset(target,dir,895));
  let danger=0;
  for(const a of spotted)if(types[a.k].dmg)danger+=(B[a.k]?3:1)*Math.max(0,600-dist(entry,a));
  for(const a of s.rocks)if(dist(a,point)<a.r+115)danger+=1500;
  return {point,danger}
 });
 routes.sort((a,b)=>a.danger-b.danger);
 v.intel={p:enemy,t:s.t,counter,flank:routes[0].point,economy:econ?bounded(econ):null}
}
function launch(s,p,v,send,target,ready){
 const profile=levels[s.difficulty],chance=profile.tactics;
 const choose=salt=>roll(s,p,v.waves,salt)<chance;
 const info=v.intel?.p===s.ps.indexOf(target)&&s.t-v.intel.t<650?v.intel:null;
 const flank=info&&choose(1)?info.flank:null;
 const raid=info?.economy&&choose(2)&&send.some(a=>a.k==='rover')?info.economy:null;
 const at=flank||raid||bounded(target);
 const wave={id:v.waves+1,count:send.length,started:s.t,opponent:s.ps.indexOf(target),final:bounded(target),flank,raid,withdraw:choose(3)};
 v.waves++;
 (v.sorties??=[]).push(wave);
 action(s,p,{cmd:'move',ids:send.map(e=>e.id),...at,attack:true,formation:4});
 for(const a of send)a.sortie=wave.id;
 const strength=clamp((ready-8)/15,0,1),budget=clamp(v.cash/2500,0,1);
 const variation=(roll(s,p,v.waves,5)-49.5)*.004+.28-strength*.29-budget*.27;
 v.next=s.t+Math.round((s.mission===1?profile.relief:profile.interval)*(1+variation*chance/100));
 record(s,p,(flank?'Flank · ':'')+(raid?'Supply raid':'Attack wave')+' · '+send.length)
}
// Give withdrawing units a safe rally point near home, away from the
// station entrance. Keep active service orders intact during a regroup.
function recall(s,v,team){
 const home=offset(v,Math.atan2(mid.y-v.y,mid.x-v.x),330);
 const targets=slots(s,team,home,0);
 for(const a of team){
  clearDuty(a);a.retreat=true;a.afterService=0;
  if(a.service){
   a.dest=targets.get(a);a.attack=false;a.focus=0;a.pace=0
  }else goal(a,targets.get(a))
 }
}
// Repair drones have a long cooldown. Compare useful healing across the
// map, including the midpoint of two casualties that share a single drop.
function fieldRepairs(s,p,v,all){
 const wounded=all.filter(a=>U[a.k]&&a.hp<a.max&&!a.servicing);
 if(!wounded.length)return;
 const heal=supportStats(v).heal;
 let best=0,at;
 const score=a=>{
  const health=a.hp/a.max;
  const urgent=health<.35||s.t-a.hurt<35;
  return Math.min(1-health,heal)*U[a.k].cost*(urgent?2:1)*(1+a.level*.2)
 };
 const candidates=wounded.map(a=>({a,value:score(a)}));
 function consider(point){
  let value=0;
  for(const {a,value:n} of candidates)if(dist(a,point)<=265)value+=n;
  if(value>best){best=value;at=point}
 }
 for(const [i,a] of wounded.entries()){
  consider(a);
  for(let j=0;j<i;j++){
   const b=wounded[j],d=dist(a,b);
   if(d>265&&d<=530)consider(bounded({x:(a.x+b.x)/2,y:(a.y+b.y)/2}))
  }
 }
 if(best>=120)action(s,p,{cmd:'support',k:'field',x:at.x,y:at.y})
}
function directWaves(s,p,v,all){
 for(const w of v.sorties||[]){
  const team=all.filter(a=>a.sortie===w.id);
  if(!team.length){w.done=true;continue}
  const strength=team.reduce((n,a)=>n+a.hp/a.max,0);
  if(s.ps[w.opponent]?.out||w.withdraw&&strength<w.count*(.30+s.difficulty*.07)){
   recall(s,v,team);
   record(s,p,'Regroup · '+team.length);w.done=true;continue
  }
  if(w.flank){
   if(team.some(a=>a.service))continue;
   if(team.filter(a=>dist(a,w.flank)<290||!a.dest).length>=team.length*.55||s.t-w.started>1130){
    w.flank=null;
    const at=w.raid||w.final;
    action(s,p,{cmd:'move',ids:team.map(a=>a.id),...at,attack:true,formation:4});
    for(const a of team)a.sortie=w.id
   }
   continue
  }
  for(const a of team){
   if(a.service)continue;
   if(w.raid&&a.k==='rover'&&dist(a,w.raid)<650){
    const prey=nearest(a,s.es.filter(b=>['hauler','depot'].includes(b.k)&&b.hp>0&&!allied(s,p,b.p)&&dist(b,w.raid)<700&&seen(s,p,b)));
    if(prey){if(a.focus!==prey.id)goal(a,prey,true,prey.id);continue}
   }
   if(!a.dest&&dist(a,w.final)>190)goal(a,w.final,true)
  }
 }
 if(v.sorties?.some(w=>w.done))v.sorties=v.sorties.filter(w=>!w.done);
 for(const a of all)if(a.retreat&&!a.service&&dist(a,v)<570){
  if(vehicle(a)&&a.hp<a.max*.95)continue;
  delete a.retreat;delete a.repairAt
 }
}
function ai(s,p,v){
 const level=s.difficulty,profile=levels[level],minimum=6,reserve=level>=2?3:2;
 const all=own(s,p),others=s.ps.filter((x,i)=>!allied(s,p,i)&&!x.out);
 if(!others.length)return;
 if(s.t%10===1)directWaves(s,p,v,all);
 const rival=nearest(v,others);
 const adapt=roll(s,p,Math.floor(s.t/200),7)<profile.tactics;
 if(s.t%profile.produce===0){
 if(adapt||roll(s,p,v.waves,1)<profile.tactics||roll(s,p,v.waves,2)<profile.tactics)scout(s,p,v,rival);
 const intel=v.intel&&s.t-v.intel.t<650?v.intel:null;
 const counter=adapt&&intel?.counter;
 if(v.kills>=5&&(!v.cool.reserve||s.t>=v.cool.reserve))action(s,p,{cmd:'support',k:'reserve'});
 if(v.kills>=2&&(!v.cool.field||s.t>=v.cool.field))fieldRepairs(s,p,v,all);
 const savings=aiBuild(s,p,v,all,level);
 const ready=all.filter(e=>!e.build&&!e.queue.length);
 const factories=ready.filter(e=>e.k==='factory');
 const depot=ready.find(e=>e.k==='depot');
 const trucks=all.filter(a=>a.k==='hauler').length;
 if(depot&&(!trucks||level===3&&trucks<2&&all.some(a=>a.k==='factory')&&v.cash>=U.hauler.cost+200))
  action(s,p,{cmd:'train',id:depot.id,k:'hauler'});
 const barracks=ready.find(e=>e.k==='barracks');
 const home=all.filter(a=>fitToDeploy(a)&&!a.sortie&&dist(a,v)<650&&!a.dest);
 // Keep a garrison and the opening force affordable. Once secure, save
 // for the next site instead of spending every delivery on another unit.
 const opening=!v.waves&&home.length<minimum+reserve;
 const emergency=v.alert>s.t||home.length<reserve;
 const budget=emergency||opening&&all.some(a=>a.k==='factory')?Math.min(savings,160):savings;
 let space=profile.army-all.length-all.reduce((n,a)=>n+a.queue.length,0);
 const train=(building,k)=>{
  if(space>0&&v.cash>=budget+U[k].cost&&!action(s,p,{cmd:'train',id:building.id,k}))space--
 };
 if(barracks&&(all.some(a=>a.k==='factory')||v.cash>=B.factory.cost+concreteCost+400||!home.length)){
  const antiAir=!home.some(a=>a.k==='lancer')||counter==='lancer';
  if(counter==='lancer'||home.length<(v.waves?reserve+1:minimum+reserve)||s.t%90===0||v.alert>s.t)
   train(barracks,antiAir&&v.cash-budget>=(counter==='lancer'?350:600)?'lancer':'team')
 }
 const scoutNeeded=intel?.economy&&roll(s,p,v.waves,2)<profile.tactics&&!home.some(a=>a.k==='rover');
 for(const [i,factory] of factories.entries()){
  const light=counter==='rover'||i===0&&(scoutNeeded||s.t%120===0);
  train(factory,light?'rover':'tank')
 }
 if(!v.research&&v.tp>0&&(level>0||s.t>1000)){
  const priority=['plates','engine','optics','hull','over','grid','spotters','masonry','tools','watch','dispatch','handling','prefab','industry','grant','radar','medevac','airlift','recon','drills','uplink','flight','satellite'];
  priority.splice(4,0,...factionBranches[v.f].slice(2).flat());
  priority.splice(level===3?0:priority.indexOf('grid'),0,'cargo');
  const k=priority.find(k=>!v.tech[k]&&(!tech[k][3]||v.tech[tech[k][3]]&&has(s,p,'lab')));
  if(k&&v.tp>=tech[k][1])action(s,p,{cmd:'research',k});
 }
 }
 // The opening timer belongs to the human team. A CPU Factory never
 // starts it. In an exhibition there is no human so use the match clock.
 if(!v.waves&&!s.spectate){
  if(s.factoryAt==null)return;
  v.next=s.factoryAt+profile.grace+85*(p-s.ps.findIndex(a=>a.ai))
 }
 if(s.t>=v.next&&!(v.alert>s.t)){
 // Leave local defenders including an anti-air unit. Never scrape together
 // a tiny attack from the remainder or count stragglers from a previous wave.
 const ready=all.filter(e=>fitToDeploy(e)&&!e.sortie&&!e.dest&&!e.guard&&dist(e,v)<=640);
 if(ready.length<minimum+reserve)return;
 // Recheck on the exact departure tick, even between normal patrol scans.
 if(s.t%5!==1){defend(s,p,v);if(v.alert>s.t||ready.some(a=>a.guard))return}
 const guards=[ready.find(a=>a.k==='lancer')||ready[0]];
 for(const k of ['tank','team','lancer','rover']){
  for(const a of ready)if(guards.length<reserve&&a.k===k&&!guards.includes(a))guards.push(a)
 }
 const candidates=ready.filter(a=>!guards.includes(a));
 if(v.intel?.economy&&roll(s,p,v.waves,2)<profile.tactics)candidates.sort((a,b)=>Number(b.k==='rover')-Number(a.k==='rover'));
 const send=candidates.slice(0,Math.min(ready.length-reserve,minimum+level+v.waves));
 launch(s,p,v,send,s.mission===3?mid:rival,ready.length);
 }
}
function record(s,p,text){
 (s.events??=[]).push({t:s.t,p,text});
 if(s.events.length>300)s.events.splice(50,1)
}
function snapshot(s){
 const rows=s.ps.map((v,p)=>{
  const army=own(s,p).filter(a=>U[a.k]?.dmg).reduce((n,a)=>n+Math.round(U[a.k].cost*a.hp/a.max),0);
  return [v.earned||0,army,v.unitsLost||0,v.unitsKilled||0]
 });
 (s.history??=[]).push({t:s.t,rows});
 if(s.history.length>1200)s.history=s.history.filter((_,i)=>!(i%2))
}
// Game time keeps damage aligned with pauses, speed changes and saved battles.
const scarLifetime=20*60*1000/tick;
const scarOpacity=age=>clamp(1-age/scarLifetime,0,1);
function scar(s,a,kind){
 // Newest first for the overlap check. Only recent impacts can share a crater.
 const marks=s.scars??=[];
 if(kind==='crater')for(let i=marks.length-1;i>=0&&s.t-marks[i].t<500;i--){
  if(marks[i].kind===kind&&dist(a,marks[i])<32)return
 }
 const mark={kind,x:a.x,y:a.y,t:s.t,seed:a.id,span:span(a.k)};
 // Leave enough visual information to draw the burnt hull after removal.
 if(kind==='wreck'){mark.hull=a.k;mark.dir=a.dir}
 marks.push(mark)
}
function step(s){
 if(s.winner!==null)return;
 s.t++;s.fx=s.fx.filter(x=>s.t-x.t<(x.kind==='blast'?32:22));power(s);
 for(const [p,v] of s.ps.entries()){
 if(v.out)continue;
 if(!v.ai&&s.factoryAt==null&&has(s,p,'factory'))s.factoryAt=s.t;
 if(s.es.some(a=>a.p===p&&a.build))dispatch(s,p);
 if(s.t%10===1){
  const squads=new Map();
  for(const a of own(s,p)){
   if(a.auto!=='attack'||a.service||a.dest&&living(s,a.objective))continue;
   if(!squads.has(a.squad))squads.set(a.squad,[]);
   squads.get(a.squad).push(a)
  }
  for(const group of squads.values())autonomous(s,p,group)
 }
 v.tpTicks+=techRate(s,p);
 if(v.tpTicks>=tpInterval){v.tpTicks-=tpInterval;v.tp++}
 if(s.t%10===0){
  const cash=7+v.hqBonus+(v.tech.grant?24:0)+(v.tech.reservegrid&&v.produced-v.used>=12?6:0);
  v.cash+=cash;v.earned=(v.earned||0)+cash
 }
 if(s.mode!=='tutorial'&&s.t%5===1)defend(s,p,v);
 if(v.ai)ai(s,p,v);
 if(v.research&&(!v.low||s.t%3===0)&&--v.research.left<=0){
 record(s,p,'Research · '+tech[v.research.k][0]);v.tech[v.research.k]=true;nextStudy(v);effect(s,'research',{...v,p});
 }
 }
 const units=s.es.filter(e=>U[e.k]);
 const obs=indexWorld(obstacles(s),units);
 obs.lanes=passingLanes(s,obs);
 const foot=s.es.some(e=>e.k==='barrier')?indexWorld(obstacles(s,true),units):obs;foot.lanes=obs.lanes;
 for(const e of [...s.es]){
 const v=s.ps[e.p],u=types[e.k];if(e.hp<=0||e.build)continue;
 if(e.cd>0)e.cd--;e.moving=false;e.aim=null;
 if(vehicle(e)&&serviceVehicle(s,e,v,obs))continue;
 if(s.t%5===1){
  if(e.joining)followGroup(s,e);
  if(e.duty)dutyStep(s,e)
 }
 if(e.focus&&!living(s,e.focus)){e.focus=0;if(!e.attack)e.dest=null}
 if(e.upgrade&&(!v.low||s.t%3===0)&&--e.upgrade.left<=0){
  e.tier=tier(e)+2;e.max+=e.upgrade.hp;e.hp+=e.upgrade.hp;delete e.upgrade;effect(s,'done',e)
 }
 if(e.repeat&&!e.queue.length&&s.t%5===0)action(s,e.p,{cmd:'train',id:e.id,k:e.repeat});
 if(e.k==='mine'&&units.some(a=>!isAir(a)&&a.hp>0&&!allied(s,e.p,a.p)&&dist(e,a)<65)){
  for(const a of units)if(!isAir(a)&&!allied(s,e.p,a.p)&&dist(e,a)<110)hurt(s,e,a,310);
  e.hp=0;e.detonated=true;continue
 }
 if(e.queue.length&&(!v.low||s.t%3===0)&&--e.queue[0].left<=0){
  if(spawn(s,e,e.queue[0].k,units))e.queue.shift();else e.queue[0].left=1
 }
 if(combat(s,e,v)||u.b)continue;
 if(v.tech.hull&&u.r>15&&s.t-(e.hurt||0)>60)e.hp=Math.min(e.max,e.hp+1);
 logistics(s,e,v,u.home==='barracks'?foot:obs);
 }
 for(const e of units){
  if(!e.moving)e.speed=0;
  if(U[e.k].home==='factory'){
   const prev=e.turret??e.dir;
   e.turret=prev+clamp(turnDelta(prev,e.aim??e.dir),-.53,.53)
  }
 }
 for(let i=0;i<s.ps.length;i++)if(!has(s,i,'hq')){
 if(s.ps[i].eliminated==null)s.ps[i].eliminated=s.t;
 s.ps[i].out=true;for(const e of s.es)if(e.p===i)e.hp=0;
 }
 if(s.factoryAt===s.t)record(s,s.es.find(e=>e.k==='factory'&&!s.ps[e.p].ai&&!e.build)?.p??0,'First human Factory online');
 // Marks are appended in tick order. Expire only the oldest completed fades.
 if(s.scars?.length&&s.t-s.scars[0].t>=scarLifetime){
  let expired=1;
  while(expired<s.scars.length&&s.t-s.scars[expired].t>=scarLifetime)expired++;
  s.scars.splice(0,expired)
 }
 for(const a of s.es)if(a.destroyed||a.detonated){
  if(B[a.k]||vehicle(a)||isAir(a))scar(s,a,forts.includes(a.k)?'crater':B[a.k]?'ruin':'wreck')
 }
 for(const e of s.es)if(e.hp<=0){if(B[e.k])s.terrainVersion++;const fx=effect(s,'blast',e);if(e.destroyed)fx.destroyed=true;s.ps[e.p].lost++}
 s.es=s.es.filter(e=>e.hp>0);
 const remaining=s.ps.filter(x=>!x.out);
 if(remaining.length<=1||s.coop&&remaining.every(v=>v.ai===remaining[0].ai))s.winner=s.ps.indexOf(remaining[0]);
 if(s.mission===3){
 const occupying=units.filter(a=>U[a.k].dmg&&dist(a,mid)<220);
 if(occupying.some(a=>a.p===0)&&!occupying.some(a=>a.p!==0))s.hold++;
 }
 if(!s.ps[0].out&&((s.mission===1&&s.factoryAt!=null&&s.t-s.factoryAt>=2400)||(s.mission===2&&s.ps[0].collected>=12000)||(s.mission===3&&s.hold>=750)))s.winner=0;
 if(s.winner!==null)record(s,s.winner,'Match ended');
 if(s.winner!==null||s.t%100===0||s.ps.some(v=>v.eliminated===s.t))snapshot(s);
}
return {B,U,types,scarOpacity,vehicle,serviceRange,deliveryRange,branches,paths,forts,improvement,researchPlan,researchState,researchOrder,cancellations,supportStats,roads,onRoad,grid,concreteCost,reach,span,square,exitZone,siteOrder,pourPlan,placement,plot,snap,slabAt,planGrid,inRange,levels,allied,tint,scans,tech,formations,footprint,obstacles,turnDelta,techRate,tpInterval,tpKillStep,restore,support,colors,missions,maps,factions,size,tick,cap,mid,clamp,dist,sight,seen,range,init,step,action,allowed,own,living,has};
})();
