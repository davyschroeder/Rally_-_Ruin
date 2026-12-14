// Rally & Ruin. Fixed-step rules shared by solo play, multiplayer and tests.
globalThis.Rules = (() => {
const size=2800, tick=100, cap=64, mid={x:size/2,y:size/2};
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)), dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const maps=['Cinder Pass','Eden Valley','Frostline'];
const factions=[
 ['Atlas Union','Armored vehicles have 20% more hull integrity.'],
 ['Sunward Pact','Supply haulers deliver 25% more credits.'],
 ['Vesper Corps','Combat units move 18% faster.']
];
const missions=[
 ['First Light',0,'The relay network went dark at dawn. The Atlas garrison at Cinder Pass is all that stands between Vesper and the coast. Assemble a strike force and reopen the pass.','Destroy the enemy command center.',0,1],
 ['Green Line',1,'Our convoy is stranded in the valley. Keep your command center online while the last transports cross the border. The attackers will come in waves.','Survive four minutes or eliminate the opposition.',1,1],
 ['White Gold',2,'The northern mines are back online. Build supply depots, send haulers to the caches and finance the relief effort before the garrison falls.','Deliver 12,000 credits by hauler or defeat all rivals.',1,1],
 ['Dead Air',0,'Two rival armies are jamming the crossing. Move combat units to the central relay. Keep enemies outside its perimeter while we restore the link.','Hold the central relay for 75 seconds in total or eliminate both rivals.',1,2],
 ['Last Horizon',2,'Three splinter armies converge on Frostline. Break their command network before they overwhelm the last free settlement.','Eliminate all three rival command centers.',2,3]
];
const B={},U={};
function building(k,name,hp,cost,time,radius,power,need,info){
 B[k]={k,name,hp,cost,time:time*10,r:radius,power,need,info,frame:Object.keys(B).length,b:true};
}
building('hq','Command Center',3200,0,0,85,12,null,'Trains constructors and funds your base. Protect it at all costs.');
building('plant','Power Station',1150,600,7,63,24,null,'Produces 24 power. Low power stalls defenses and slows production.');
building('barracks','Barracks',1200,650,8,66,-4,null,'Trains infantry and field specialists.');
building('factory','Vehicle Factory',1800,1450,14,79,-8,'barracks','Produces armored vehicles and mobile artillery.');
building('depot','Supply Depot',1200,900,10,66,-3,null,'Includes a hauler. Build close to a gold supply cache.');
building('lab','Research Lab',1350,1200,12,70,-7,'factory','Unlocks tiers II and III. Doubles passive Tech Points while powered.');
building('sentry','Guard Tower',900,720,8,42,-5,'barracks','Automated defense against ground and air units.');
building('pad','Airfield',1600,1650,15,80,-8,'lab','Produces Kestrel aircraft with Flight systems.');
Object.assign(B.sentry,{range:295,dmg:35,reload:8});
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
 over:['Overdrive',3,20,'hull','All combat units gain 25% damage.']
};
// Tech Points are per player, per match. A half-second of lab work is never
// discarded when a power outage, sale or construction changes the income rate.
const tpInterval = 600, tpKillStep = 3;
function techRate(s,p) {
 return !s.ps[p].low && has(s,p,'lab') ? 2 : 1;
}
function restore(s) {
 for (const v of s.ps) {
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
const types={...B,...U}, colors=['#48dafa','#ff6250','#b3e654','#cf92ff'];
function make(s,p,k,x,y,site=false){
 const t=types[k], player=s.ps[p], max=Math.round(t.hp*(player.f===0&&t.home==='factory'?1.2:1));
 const e={id:s.seq++,p,k,x,y,max,hp:site?max*.18:max,build:site?t.time:0,queue:[],dir:(p===0?-.32:2.82)+.12*(s.seq%3),cd:0,level:0,kills:0};
 s.es.push(e);return e;
}
const own=(s,p)=>s.es.filter(e=>e.p===p&&e.hp>0);
const living=(s,id)=>s.es.find(e=>e.id===id&&e.hp>0);
const has=(s,p,k)=>s.es.some(e=>e.p===p&&e.k===k&&e.hp>0&&!e.build);
const nearest=(a,items,score=dist)=>{let d=Infinity,res;for(const b of items){const dd=score(a,b);if(dd<d){d=dd;res=b}}return res};
const homes=[[620,2180],[2180,620],[620,620],[2180,2180]];
function init(opt={}){
 const {map=0,count=2,faction=0,mode='skirmish',difficulty=1,mission=-1,funds=5500,players=null,fog=true}=opt;
 const s={mode,mission,map,difficulty,fog,seq:1,t:0,es:[],ps:[],ore:[],rocks:[],fx:[],hold:0,winner:null};
 // Keep local camera, settings and selection out of the replicated state.
 for(let i=0;i<4;i++){
  const [x,y]=homes[i],dx=x<1400?1:-1,dy=y<1400?1:-1;
  s.ore.push({x:x-285*dx,y:y-150*dy,amount:36000});
  if(i>=count)continue;
  const ai=!players&&i!==0;
  s.ps.push({f:players?players[i].f:(faction+i)%3,name:players?players[i].name:ai?'CPU '+i:'Commander',ai,x,y,cash:funds,tp:1,tpTicks:0,tech:{},cool:{},produced:0,used:0,kills:0,collected:0,lost:0,out:false,waves:0,next:mission===1?260:[940,670,475][difficulty]+(i*85)});
  const at=(k,a,b)=>make(s,i,k,x+a*dx,y+b*dy);
  at('hq',0,0);at('plant',-105,177);at('depot',-204,-28);at('barracks',55,-175);
  at('hauler',-253,-91);at('rig',133,10);at('tank',170,126);at('rover',230,26);
  at('team',250,96);at('team',208,160);at('lancer',289,38);
  if(ai||mission>0){at('factory',59,214)}
  if(ai&&difficulty>0)at('sentry',292,195);
  if(mission===4&&!ai){at('tank',276,135);at('plant',-260,160);at('lab',-310,322)}
 }
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2+map*.35;
  s.ore.push({x:Math.round(1400+Math.cos(a)*682),y:Math.round(1400+Math.sin(a)*682),amount:28000});
  for(let j=0;j<3;j++){
   const angle=a+.48+j*.12,r=map===0?453:map===1?576:388;
   s.rocks.push({x:Math.round(1400+Math.cos(angle)*r),y:Math.round(1400+Math.sin(angle)*r),r:34+j%2*13});
  }
 }
 power(s);return s;
}
function power(s){
 s.ps.forEach((v,p)=>{
 v.produced=v.used=0;
 for(const e of s.es)if(e.p===p&&!e.build&&B[e.k]&&e.hp>0){
 const pow=B[e.k].power+(e.k==='plant'&&v.tech.grid?12:0);
 if(pow>0)v.produced+=pow;else v.used-=pow;
 }
 v.low=v.used>v.produced;
 });
}
function range(s,e){return (types[e.k].range||0)*(s.ps[e.p].tech.optics?1.12:1)}
function sight(e){return e.build?130:e.k==='rover'?545:e.k==='hq'?590:e.k==='siege'?470:types[e.k].b?380:365}
function seen(s,p,a){const scan=s.ps[p].scan;return !s.fog||a.p===p||scan&&scan.until>s.t&&dist(a,scan)<510||s.es.some(e=>e.p===p&&e.hp>0&&dist(e,a)<sight(e)+(types[a.k]?.r||0))}
function allowed(s,p,k,a){
 const b=B[k];if(!b||k==='hq')return 'Invalid blueprint';
 if(s.ps[p].cash<b.cost)return 'Insufficient credits';
 if(b.need&&!has(s,p,b.need))return 'Requires '+B[b.need].name;
 if(!own(s,p).some(e=>e.k==='rig'&&!e.task))return 'No idle constructor';
 if(!a)return '';
 if(!seen(s,p,a)||Math.min(a.x,a.y,size-a.x,size-a.y)<b.r+35)return 'Outside construction zone';
 if([...s.es.filter(e=>B[e.k]),...s.rocks,...s.ore].some(e=>dist(e,a)<b.r+(B[e.k]?.r||e.r||51)+26)||dist(a,mid)<b.r+57)return 'Area obstructed';
 return '';
}
const bounded=a=>({x:clamp(Math.round(a.x),40,size-40),y:clamp(Math.round(a.y),40,size-40)});
function goal(e,a,attack=false,target=0){
 e.dest=bounded(a);e.attack=attack;e.focus=target;e.path=null;e.task=null;e.manual=e.k==='hauler';
}
function action(s,p,c){
 const v=s.ps[p];if(!v||v.out||s.winner!==null||!c)return 'Unavailable';
 const all=own(s,p),e=all.find(x=>x.id===c.id),k=c.k;
 const pos=Number.isFinite(c.x)&&Number.isFinite(c.y)?bounded(c):null;
 if(c.cmd==='support'&&Object.hasOwn(support,k)){
 const [,cooldown,kills]=support[k];
 if(v.kills<kills)return 'Requires '+kills+' eliminations';
 if(v.cool[k]>s.t)return 'Support is recharging';
 if(k==='reserve'){v.cash+=1200;effect(s,'income',{...v,p})}
 else if(!pos)return 'Select a location';
 else if(k==='scan'){v.scan={...pos,until:s.t+180};effect(s,'scan',{...pos,p})}
 else{
 const nearby=all.filter(a=>U[a.k]&&dist(a,pos)<=265&&a.hp<a.max);
 if(!nearby.length)return 'No damaged units in range';
 for(const a of nearby){a.hp=Math.min(a.max,a.hp+a.max*.35);effect(s,'heal',a)}
 }
 v.cool[k]=s.t+cooldown;return '';
 }
 if(c.cmd==='build'&&pos&&Object.hasOwn(B,k)){
 const why=allowed(s,p,k,pos);if(why)return why;
 const rig=nearest(pos,all.filter(x=>x.k==='rig'&&!x.task));
 const b=make(s,p,k,pos.x,pos.y,true);v.cash-=B[k].cost;
 goal(rig,b);rig.task=b.id;return '';
 }
 if(c.cmd==='train'&&e&&Object.hasOwn(U,k)&&U[k].home===e.k&&!e.build){
 const u=U[k];if(u.tech&&!v.tech[u.tech])return 'Requires '+tech[u.tech][0];
 if(e.queue.length>=6)return 'Queue full';
 if(all.reduce((a,b)=>a+Number(!!U[b.k])+b.queue.length,0)>=cap)return 'Unit limit reached';
 if(v.cash<u.cost)return 'Insufficient credits';
 e.queue.push({k,left:u.time});v.cash-=u.cost;return '';
 }
 if(c.cmd==='cancel'&&e&&e.queue.length){v.cash+=U[e.queue.pop().k].cost;return ''}
 if(c.cmd==='research'&&Object.hasOwn(tech,k)){
 const [,cost,t,req]=tech[k];if(v.tech[k])return 'Already researched';if(v.research)return 'Research in progress';
 if(req&&!v.tech[req])return 'Previous technology required';
 if(req&&!has(s,p,'lab'))return 'Research Lab required';
 if(cost>v.tp)return 'Requires '+cost+' TP';
 v.tp-=cost;v.research={k,left:t*10};return '';
 }
 if(c.cmd==='abort'&&v.research){v.tp+=tech[v.research.k][1];v.research=null;return ''}
 if(c.cmd==='sell'&&e&&B[e.k]&&e.k!=='hq'){
 v.cash+=Math.floor(B[e.k].cost*(e.build?.8:.5))+e.queue.reduce((n,q)=>n+U[q.k].cost,0);e.hp=0;return '';
 }
 if(c.cmd==='rally'&&e&&B[e.k]&&pos){e.rally=pos;return ''}
 if(c.cmd==='surrender'){all.forEach(a=>a.hp=0);v.out=true;return ''}
 if(!Array.isArray(c.ids))return 'Invalid order';
 const units=all.filter(a=>U[a.k]&&c.ids.includes(a.id)),target=living(s,c.target);
 let i=0,cols=Math.ceil(Math.sqrt(units.length));
 for(const a of units){
 if(c.cmd==='stop'){a.dest=a.task=a.focus=null;a.attack=false;a.manual=false;continue}
 if(c.cmd!=='move'||!pos)continue;
 if(a.k==='rig'&&target?.p===p&&B[target.k]){goal(a,target);a.task=target.id;continue}
 if(a.k==='hauler'&&Number.isInteger(c.ore)&&s.ore[c.ore]){a.ore=c.ore;a.dest=null;a.manual=false;a.path=null;continue}
 const enemy=target&&target.p!==p&&seen(s,p,target)&&U[a.k].dmg;
 const spot=enemy?target:{x:pos.x+(i%cols-(cols-1)/2)*54,y:pos.y+(Math.floor(i/cols)-(Math.ceil(units.length/cols)-1)/2)*54};
 goal(a,spot,!!(c.attack||enemy),enemy?target.id:0);i++;
 }
 return '';
}

// Grid search is used only for blocked routes. Straight paths remain continuous.
const edge=40, side=size/edge, cell=(i)=>({x:(i%side+.5)*edge,y:(Math.floor(i/side)+.5)*edge});
function blocks(a,b,obs,r){
 const dx=b.x-a.x,dy=b.y-a.y,len=dx*dx+dy*dy||1;
 return obs.some(o=>{
 const t=clamp(((o.x-a.x)*dx+(o.y-a.y)*dy)/len,0,1);
 return (o.x-a.x-t*dx)**2+(o.y-a.y-t*dy)**2<(o.r+r)**2;
 });
}
function route(a,b,obs,r,stop){
 const start=Math.floor(a.x/edge)+Math.floor(a.y/edge)*side;
 const parent=new Int32Array(side*side).fill(-1),q=[start];parent[start]=start;
 let best=start,bd=dist(a,b);
 for(let n=0;n<q.length;n++){
 const j=q[n],xy=cell(j),d=dist(xy,b);
 if(d<bd){bd=d;best=j}if(d<Math.max(stop,29)){best=j;break}
 for(const off of [1,-1,side,-side,side+1,side-1,1-side,-1-side]){
 const h=j+off;if(parent[h]!==-1)continue;
 const pt=cell(h);if(Math.abs(pt.x-xy.x)>edge||Math.min(pt.x,pt.y,size-pt.x,size-pt.y)<35)continue;
 if(obs.some(o=>(o.x-pt.x)**2+(o.y-pt.y)**2<(o.r+r+3)**2)){parent[h]=-2;continue}
 parent[h]=j;q.push(h);
 }
 }
 const path=[];while(best!==start){path.push(cell(best));best=parent[best]}
 return path.reverse();
}
function travel(s,e,to,stop,obs){
 if(!to)return true;
 const u=U[e.k],v=s.ps[e.p],air=e.k==='wing',r=u.r*.76;
 let d=dist(e,to);if(d<=stop+2){e.path=null;return true}
 const end={x:to.x+(e.x-to.x)*stop/d,y:to.y+(e.y-to.y)*stop/d};
 if(!air&&(!e.path||dist(e.pathEnd,to)>65||s.t%52===e.id%52)){
 e.pathEnd={x:to.x,y:to.y};e.path=blocks(e,end,obs,r)?route(e,to,obs,r,stop):[];
 }
 let a=e.path?.[0]||end;d=dist(e,a);
 if(d<8&&e.path?.length){e.path.shift();a=e.path[0]||end;d=dist(e,a)}
 e.dir=Math.atan2(a.y-e.y,a.x-e.x);
 const step=Math.min(d,u.speed*.1*(v.f===2&&u.dmg?1.18:1)*(v.tech.engine?1.15:1));
 e.x+=Math.cos(e.dir)*step;e.y+=Math.sin(e.dir)*step;e.moving=true;
 return false;
}
function effect(s,kind,a,b=a) {
 // Freeze rank at the time of the hit. It must survive removal of either unit.
 const rank=kind==='blast'?Math.max(a.k==='tank'?a.level:0,a.impactRank||0):a.level||0;
 const fx={kind,x:a.x,y:a.y,toX:b.x,toY:b.y,t:s.t,k:a.k,p:a.p,rank,source:a.id||0,target:b.id||0};s.fx.push(fx);return fx;
}
function hurt(s,e,t,dmg){
 if(t.hp<=0)return;
 t.hp-=dmg*(s.ps[t.p].tech.plates&&U[t.k]? .85:1);
 t.hurt=s.t;
 if(t.hp<=0){
  const v=s.ps[e.p];
  if(e.k==='tank')t.impactRank=e.level;
  if(++v.kills%tpKillStep===0)v.tp++;
  const before=e.level;
  e.level=Math.min(3,Math.floor(++e.kills/2));
  if(e.level>before&&e.k==='tank')effect(s,'promote',e);
 }
}
function combat(s,e,v){
 const u=types[e.k];if(!u.dmg||e.k==='sentry'&&v.low||e.dest&&!e.attack)return false;
 const r=range(s,e);
 const can=t=>t.hp>0&&t.p!==e.p&&!(t.k==='wing'&&['tank','siege'].includes(e.k));
 let target=e.focus?living(s,e.focus):null;
 if(target&&(!can(target)||!seen(s,e.p,target)))target=null;
 if(target&&dist(e,target)>r+types[target.k].r){e.dest=bounded(target);return false}
 if(!target)target=nearest(e,s.es.filter(t=>can(t)&&dist(e,t)<=r+types[t.k].r),(a,b)=>dist(a,b)+(types[b.k].dmg?0:85));
 if(!target)return false;
 e.aim=Math.atan2(target.y-e.y,target.x-e.x);
 if(e.cd<=0){
 e.cd=u.reload;e.fire=s.t;const shot=effect(s,'shot',e,target);
 let damage=u.dmg*(v.tech.over?1.25:1)*(1+e.level*.13);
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
 if(!travel(s,e,target,B[target.k].r+29,obs))return;
 if(target.build){
 target.build--;target.hp=Math.min(target.max,target.hp+.82*target.max/B[target.k].time);
 if(!target.build){effect(s,'done',target);if(target.k==='depot'&&own(s,e.p).filter(x=>U[x.k]).length<cap)spawn(s,target,'hauler')}
 }else if(v.cash>=2){v.cash-=2;target.hp=Math.min(target.max,target.hp+7)}
 return;
 }
 if(e.k==='hauler'&&!e.manual){
 const docks=s.es.filter(a=>a.k==='depot'&&a.p===e.p&&!a.build&&a.hp>0);
 const depot=nearest(e,docks);if(!depot)return;
 if(e.wait>0){e.wait--;return}
 if(e.loaded){
 if(travel(s,e,depot,B.depot.r+27,obs)){
 const money=Math.floor(e.loaded*(v.tech.cargo?1.4:1)*(v.f===1?1.25:1));
 v.cash+=money;v.collected+=money;e.loaded=0;e.wait=17;effect(s,'income',e)
 }
 }else{
 let node=s.ore[e.ore];if(!node?.amount)node=nearest(e,s.ore.filter(b=>b.amount));
 if(node&&travel(s,e,node,37,obs)){e.loaded=Math.min(node.amount,155);node.amount-=e.loaded;e.wait=31}
 }
 return;
 }
 if(e.dest&&travel(s,e,e.dest,8,obs)){e.dest=e.focus=e.path=null;e.manual=false}
}
function spawn(s,e,k){
 const a=make(s,e.p,k,e.x+B[e.k].r+30,e.y+12);
 if(e.rally&&k!=='hauler')goal(a,e.rally,true);
 effect(s,'ready',a);
}
function ai(s,p,v){
 const level=s.difficulty,all=own(s,p),others=s.ps.filter(x=>x!==v&&!x.out);
 if(!others.length)return;
 if(s.t%30===0){
 if(v.kills>=5&&(!v.cool.reserve||s.t>=v.cool.reserve))action(s,p,{cmd:'support',k:'reserve'});
 if(v.kills>=2&&(!v.cool.field||s.t>=v.cool.field))action(s,p,{cmd:'support',k:'field',x:v.x,y:v.y});
 const q=all.find(e=>e.k===(s.t%90===0?'barracks':'factory')&&!e.queue.length);
 if(q&&all.length<[22,33,49][level])action(s,p,{cmd:'train',id:q.id,k:q.k==='factory'?s.t%120?'tank':'rover':s.t%180?'team':'lancer'});
 if(all.some(e=>e.k==='rig'&&!e.task)){
 let k=v.low?'plant':['depot','barracks','factory','sentry','lab'].find(k=>!all.some(e=>e.k===k));
 if(k&&!(level===0&&k==='sentry'&&s.t<1250))for(let j=0;j<20;j++){
 const a=j*2.4,r=170+j*11;
 if(!action(s,p,{cmd:'build',k,x:v.x+r*Math.cos(a),y:v.y+r*Math.sin(a)}))break;
 }
 }
 if(!v.research&&v.tp>0&&(level>0||s.t>1000)){
  const priority=['plates','engine','optics','hull','over','cargo','grid','grant','flight'];
  const k=priority.find(k=>!v.tech[k]&&(!tech[k][3]||v.tech[tech[k][3]]&&has(s,p,'lab')));
  if(k&&v.tp>=tech[k][1])action(s,p,{cmd:'research',k});
 }
 }
 if(s.t>=v.next){
 const target=s.mission===3?mid:nearest(v,others);
 const send=all.filter(e=>U[e.k]?.dmg&&!e.dest).slice(0,3+level+v.waves);
 action(s,p,{cmd:'move',ids:send.map(e=>e.id),x:target.x,y:target.y,attack:true});
 v.waves++;v.next=s.t+(s.mission===1?460:[740,540,385][level]);
 }
}
function step(s){
 if(s.winner!==null)return;
 s.t++;s.fx=s.fx.filter(x=>s.t-x.t<(x.kind==='blast'?32:22));power(s);
 for(const [p,v] of s.ps.entries()){
 if(v.out)continue;
 v.tpTicks+=techRate(s,p);
 if(v.tpTicks>=tpInterval){v.tpTicks-=tpInterval;v.tp++}
 if(s.t%10===0)v.cash+=7+(v.tech.grant?24:0);
 if(v.ai)ai(s,p,v);
 if(v.research&&(!v.low||s.t%3===0)&&--v.research.left<=0){
 v.tech[v.research.k]=true;v.research=null;effect(s,'research',{...v,p});
 }
 }
 const obs=[...s.rocks,...s.es.filter(e=>B[e.k]).map(e=>({x:e.x,y:e.y,r:B[e.k].r}))];
 const units=s.es.filter(e=>U[e.k]);
 for(const e of [...s.es]){
 const v=s.ps[e.p],u=types[e.k];if(e.hp<=0||e.build)continue;
 if(e.cd>0)e.cd--;e.moving=false;e.aim=null;
 if(e.focus&&!living(s,e.focus)){e.focus=0;if(!e.attack)e.dest=null}
 if(e.queue.length&&(!v.low||s.t%3===0)&&--e.queue[0].left<=0)spawn(s,e,e.queue.shift().k);
 if(combat(s,e,v)||u.b)continue;
 if(v.tech.hull&&u.r>15&&s.t-(e.hurt||0)>60)e.hp=Math.min(e.max,e.hp+1);
 logistics(s,e,v,obs);
 }
 // Local separation prevents a group from stacking at a rally point.
 for(const e of units){
 const r=U[e.k].r;
 for(const b of e.k==='wing'?units:[...obs,...units]){
 if(e===b||Boolean(e.k==='wing')!==Boolean(b.k==='wing'))continue;
 const m=b.k?(r+U[b.k].r)*.89:r*.85+b.r;
 if(Math.abs(e.x-b.x)>m||Math.abs(e.y-b.y)>m)continue;
 let d=dist(e,b);if(d>=m)continue;
 if(!d){e.x+=.1;d=.1}
 const push=(m-d)*(b.k? .42:1)/d;
 e.x+=(e.x-b.x)*push;e.y+=(e.y-b.y)*push;
 }
 e.x=clamp(e.x,35,size-35);e.y=clamp(e.y,35,size-35);
 }
 for(let i=0;i<s.ps.length;i++)if(!has(s,i,'hq')){
 s.ps[i].out=true;for(const e of s.es)if(e.p===i)e.hp=0;
 }
 for(const e of s.es)if(e.hp<=0){effect(s,'blast',e);s.ps[e.p].lost++}
 s.es=s.es.filter(e=>e.hp>0);
 const remaining=s.ps.filter(x=>!x.out);
 if(remaining.length<=1)s.winner=s.ps.indexOf(remaining[0]);
 if(s.mission===3){
 const occupying=units.filter(a=>U[a.k].dmg&&dist(a,mid)<220);
 if(occupying.some(a=>a.p===0)&&!occupying.some(a=>a.p!==0))s.hold++;
 }
 if(!s.ps[0].out&&((s.mission===1&&s.t>=2400)||(s.mission===2&&s.ps[0].collected>=12000)||(s.mission===3&&s.hold>=750)))s.winner=0;
}
return {B,U,types,tech,techRate,tpInterval,tpKillStep,restore,support,colors,missions,maps,factions,size,tick,cap,mid,clamp,dist,sight,seen,range,init,step,action,allowed,own,living,has};
})();
