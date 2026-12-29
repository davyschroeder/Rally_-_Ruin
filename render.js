// Orthographic projection and artwork. No simulation decisions depend on rendering.
globalThis.View = (() => {
const {B,U,types,size,colors,clamp,sight,seen,mid}=Rules;
const el=id=>document.getElementById(id),canvas=el('field'),g=canvas.getContext('2d',{alpha:false}),mini=el('mini'),m=mini.getContext('2d');
const off=(w,h=w)=>{const a=document.createElement('canvas');a.width=w;a.height=h;return a};
const fog=off(1),fogCtx=fog.getContext('2d'),soilLayer=off(1536),terrain=off(3072),ground=terrain.getContext('2d');
const art={},cache={},PI=Math.PI,proj=Math.SQRT1_2,tilt=.5;
const load=Promise.all(['base','mesa','north','props','fire'].map(k=>new Promise((res,rej)=>{
 const img=art[k]=new Image();img.onload=res;img.onerror=rej;img.src='assets/'+k+'.webp'
})));
let W=0,H=0,dpr=1,mapped=-1;
const cam={x:0,y:0,z:1};
const plane=a=>({x:(a.x-a.y)*proj,y:(a.x+a.y-size)*proj*tilt});
const flat=(x,y)=>({x:clamp(size/2+(y/tilt+x)*proj,0,size),y:clamp(size/2+(y/tilt-x)*proj,0,size)});
const center=()=>H*.5-Math.min(60,H*.055);
function screen(a){const b=plane(a);return{x:W/2+(b.x-cam.x)*cam.z,y:center()+(b.y-cam.y)*cam.z}}
function world(x,y){return flat((x-W/2)/cam.z+cam.x,(y-center())/cam.z+cam.y)}
function focus(a){Object.assign(cam,plane(a))}
function pan(dx,dy){const q=flat(cam.x+dx/cam.z,cam.y+dy/cam.z);focus(q)}
function resize(settings){
 W=innerWidth;H=innerHeight;dpr=Math.min(devicePixelRatio,settings.quality===0?1:settings.quality===1?1.5:2);
 canvas.width=W*dpr;canvas.height=H*dpr;fog.width=Math.ceil(W/3);fog.height=Math.ceil(H/3);
}
function poly(c,p,fill,stroke,width=1){
 c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));if(p.length>2)c.closePath();
 if(fill){c.fillStyle=fill;c.fill()}if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function oval(c,x,y,rx,ry,col,line,lw=1){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,PI*2);
 if(col){c.fillStyle=col;c.fill()}if(line){c.lineWidth=lw;c.strokeStyle=line;c.stroke()}
}
const rand=i=>Math.abs(Math.sin(i*12.98+5)*43758.53)%1;
// The menu illustrations contain roads. Use only clear ground from each
// sheet, then build the relief and road network in simulation coordinates.
// Sample boxes are normalized to a 550 × 367 reference frame per biome.
const groundSamples=[
 [[52,55,110],[106,82,84],[227,37,93],[312,35,96],[107,228,92],[186,213,74],[344,173,114],[385,208,88]],
 [[113,19,78],[210,64,78],[284,45,103],[312,100,77],[47,143,85],[130,162,94],[164,233,99],[267,232,92]],
 [[167,19,80],[257,35,78],[103,103,63],[157,105,66],[323,184,102],[368,162,84],[256,212,80],[200,238,55]]
];
function groundPatch(index,[x,y,w]){
 const a=off(384),c=a.getContext('2d'),img=index?art.north:art.mesa,hh=img.height/(index?2:1);
 c.filter=['saturate(76%) brightness(94%)','saturate(90%)','brightness(95%)'][index];
 c.drawImage(img,x/550*img.width,(index===2?hh:0)+y/367*hh,w/550*img.width,w/367*hh,0,0,384,384);
 c.filter='none';c.globalCompositeOperation='destination-in';
 const mask=c.createRadialGradient(192,192,103,192,192,192);
 mask.addColorStop(0,'#000');mask.addColorStop(1,'#0000');
 c.fillStyle=mask;c.fillRect(0,0,384,384);return a
}
function soil(index,roll){
 const patches=groundSamples[index].map(rect=>groundPatch(index,rect));
 const c=soilLayer.getContext('2d'),w=terrain.width;
 c.save();c.scale(soilLayer.width/w,soilLayer.height/w);
 c.fillStyle=['#bc844d','#74763f','#c6d3e2'][index];c.fillRect(0,0,w,w);
 // Broad patches of soil under finer streaks of stone and ground cover.
 for(const stride of [260,145]){
  c.globalAlpha=stride===260?1:.47;
  for(let y=0;y<w+stride;y+=stride)for(let x=0;x<w+stride;x+=stride){
   const tile=patches[Math.floor(roll()*patches.length)],r=stride*(1.15+roll()*.52);
   c.save();c.translate(x+(roll()-.5)*stride*.65,y+(roll()-.5)*stride*.65);
   c.rotate(roll()*PI*2);c.drawImage(tile,-r,-r,2*r,2*r);c.restore()
  }
 }
 c.restore();ground.drawImage(soilLayer,0,0,w,w)
}
function relief(s,roll){
 const c=ground;
 const [deep,light,skirt,stone]=[
  ['#682c16','#ffca7b','#9e4f2c','#7a4c30'],
  ['#152b20','#d6d884','#4b602e','#5b5841'],
  ['#223954','#f8ffff','#789ab8','#657a92']
 ][s.map];
 // Low shelves emerge out of the soil. Every raised rock is positioned
 // over its solid footprint, with loose gravel on the walkable perimeter.
 for(const a of s.rocks){
  const r=a.r*(a.ridge?2.45:2);
  const grad=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);
  grad.addColorStop(0,deep+'c9');grad.addColorStop(.55,skirt+'48');grad.addColorStop(1,skirt+'00');
  c.fillStyle=grad;c.fillRect(a.x-r,a.y-r,2*r,2*r)
 }
 for(const a of s.rocks){
  if(a.ridge){
   // Wind-worn terraces, light on the upper edge and darker down-slope.
   const lip=Array.from({length:13},(_,i)=>{
    const t=i*PI*2/13,d=a.r*(1.04+roll()*.35);
    return [a.x+d*Math.cos(t),a.y+d*Math.sin(t)]
   });
   const step=5+a.r*.04;
   poly(c,lip.map(([x,y])=>[x+step,y+step]),deep+'51');
   poly(c,lip,light+'61');
   poly(c,lip.map(([x,y])=>[x+2,y+2]),skirt+'84')
  }
  const n=a.ridge?22:9;
  for(let i=0;i<n;i++){
   const t=roll()*PI*2,r=a.r*(.82+roll()*.96);
   const x=a.x+r*Math.cos(t),y=a.y+r*Math.sin(t),w=2+roll()**2*14;
   oval(c,x+3,y+4,w*1.3,w,deep+'4f');
   oval(c,x,y,w,w*.69,stone+'ae');
   oval(c,x-1,y-2,w*.78,w*.44,light+'88')
  }
 }
 for(const a of s.trees){
  const r=a.w*(.89+roll()*.7);
  const grad=c.createRadialGradient(a.x,a.y,0,a.x,a.y,r);
  grad.addColorStop(0,deep+'75');grad.addColorStop(1,deep+'00');
  c.fillStyle=grad;c.fillRect(a.x-r,a.y-r,2*r,2*r)
 }
}
// Draw the same curves used for terrain clearance. Unpaved forks merge
// into the highway shoulders before the final layer of asphalt is laid.
function highways(s,roll){
 const c=ground,roads=Rules.roads(s);
 const [edge,dirt,road,paint]=[
  ['#64371d','#dfa366','#6c5747','#ffe3ae'],
  ['#3b381c','#ad946b','#76726a','#fff3ce'],
  ['#536781','#a5b6c4','#495464','#e2f5ff']
 ][s.map];
 function band(points,width,color){
  c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;
  c.beginPath();for(const a of points)c.lineTo(a.x,a.y);c.stroke()
 }
 for(let i=roads.length-1;i>=0;i--){
  const {width:w,path}=roads[i],major=i===0;
  const axis=path.map((a,j)=>{
   const prev=path[j-1]||a,next=path[j+1]||a,length=Rules.dist(prev,next)||1;
   return {...a,nx:(prev.y-next.y)/length,ny:(next.x-prev.x)/length}
  });
  const shift=(d,jitter=0)=>axis.map(a=>{
   const off=w*d+(roll()-.5)*jitter;
   return {x:a.x+a.nx*off,y:a.y+a.ny*off}
  });
  for(const [scale,opacity] of [[1.63,'12'],[1.4,'24'],[1.24,'42'],[1.06,'69']])band(shift(0,10),w*scale,edge+opacity);
  band(shift(0,8),w,dirt+'cd');
  for(const side of [-1,1]){
   band(shift(.47*side,7),w*.08,paint+'3b');
   band(shift(.38*side,6),w*.06,edge+'6a')
  }
  if(major){
   band(path,w*.86,edge+'ca');
   band(path,w*.8,road+'ed');
   for(const side of [-1,1])band(shift(.365*side),2.6,paint+'9c');
   c.setLineDash([25,33]);band(path,3.8,paint+'ac');c.setLineDash([])
  }
  for(const side of [-1,1])for(const offset of (major?[.13,.27]:[.22])){
   const tire=shift(side*offset,major?2:6);
   band(tire,major?10:12,'#201e2127');band(tire,4,major?'#160e1117':edge+'65')
  }
  // Aggregate in the wheel tracks and loose stones in the verges.
  for(const a of axis)for(let j=0;j<17;j++){
   const d=(roll()-.5)*w*1.45,t=(roll()-.5)*32,r=roll()*(Math.abs(d)>w*.45?6:3);
   c.fillStyle=(j%2?edge:paint)+(major?'46':'61');
   c.fillRect(a.x+d*a.nx+t*a.ny,a.y+d*a.ny-t*a.nx,r*1.55,r)
  }
 }
}
let surface,groundCover=[];
function makeMap(s){
 if(surface===s)return;
 surface=s;mapped=s.map;
 let seed=29877+mapped*14373;
 const roll=()=>rand(seed++);
 soil(mapped,roll);
 const scale=terrain.width/size;
 ground.save();ground.scale(scale,scale);
 relief(s,roll);highways(s,roll);ground.restore();
 groundCover=brush.filter(a=>!Rules.onRoad(s,a,a.w*.7));
 for(let i=0;i<57000;i++){
  const x=roll()*terrain.width,y=roll()*terrain.height,r=roll();
  ground.fillStyle=i%2?'#21180b27':'#ffffdd33';ground.fillRect(x,y,1+r*2,1.3);
  if(i%15===0){oval(ground,x,y,r*5+1,r*2+1,'#130d0952');oval(ground,x-1,y-2,r*4+1,r*2,mapped===2?'#8a949e':mapped===1?'#777452':'#a67950')}
 }
}
// The top of each block follows the 2:1 foundation diamond.
function fortification(c,k,col,open){
 c.save();c.translate(221,311);c.scale(5.5,5.5);
 const block=(x,y,r,h,top='#9b9a87',left='#706856',right='#49463d')=>{
  const q=r*.5;
  poly(c,[[x-r,y-h],[x,y+q-h],[x,y+q],[x-r,y]],left,'#232828',.8);
  poly(c,[[x+r,y-h],[x,y+q-h],[x,y+q],[x+r,y]],right,'#232828',.8);
  poly(c,[[x-r,y-h],[x,y-q-h],[x+r,y-h],[x,y+q-h]],top,'#353733',.7);
  poly(c,[[x-r+.8,y-h],[x,y+q-h],[x+r-.8,y-h]],null,'#f8eaca9c',.85)
 };
 if(k==='mine'){
  for(const [x,y] of [[-8,-5],[10,-3],[0,5]]){
   oval(c,x,y,9,4.8,'#211d19');oval(c,x,y-3,8.5,4.3,'#69614a','#241f16');
   oval(c,x,y-4,5,2.4,'#32372f','#e99a46');oval(c,x,y-5,1.8,1.2,'#ff5538')
  }
 }else if(k==='barrier'){
  for(const [x,y] of [[0,-8],[-17,2],[15,9]]){
   block(x,y,12,4);
   for(const sign of [-1,1]){
    const line=[[x-10,y-4-(sign<0?20:0)],[x+10,y-4-(sign>0?20:0)]];
    poly(c,line,null,'#27282a',7);poly(c,line,null,'#706451',4);
    poly(c,[[x-3,y-14+3*sign],[x+3,y-14-3*sign]],null,'#ffc156',4)
   }
  }
 }else if(k==='gate'){
  block(0,0,38,3,'#494c43');
  for(const j of [-1,1]){block(j*26,0,12,31);block(j*26,-31,10,3,open?'#92ff7a':'#fe6542')}
  if(!open){
   c.fillStyle='#242624';c.fillRect(-21,-28,42,26);
   for(let j=0;j<4;j++){c.fillStyle='#696658';c.fillRect(-20,-26+j*6,40,4)}
   for(let j=-18;j<19;j+=8)poly(c,[[j,-20],[j+4,-13]],null,'#ffbe48',3)
  }else poly(c,[[-8,-5],[0,-10],[8,-5]],null,'#a5e88f',2)
 }else{
  block(0,0,39.6,8);block(0,-8,36,13);
  block(0,-21,37,5,'#bbb69d');
  if(k==='bunker'){
   block(0,-26,27,9,'#383d35','#25261f','#21211f');block(0,-35,31,5);
   block(0,-40,21,3,'#737564');
   for(const sign of [-1,1])poly(c,[[sign*13,-24],[sign*23,-19]],null,'#272a28',4);
   oval(c,0,-44,7,3,col)
  }else{
   block(0,-26,31,3,'#7f7d71');
   for(const x of [-18,0,18])block(x,-29+Math.abs(x)/2,8,4);
  }
  for(const sign of [-1,1]){
   for(let j=0;j<4;j++)poly(c,[[sign*(8+j*4),-12+j*-2],[sign*(11+j*4),-8+j*-2]],null,'#282820',2);
   poly(c,[[sign*24,-28],[sign*33,-32.5]],null,col,2)
  }
 }
 c.restore()
}
function buildingSprite(k,p,open=false){
 const key=k+p+(open?'open':'');if(cache[key])return cache[key];
 const a=off(442,429),c=a.getContext('2d'),i=B[k].frame;
 if(Rules.forts.includes(k)){fortification(c,k,colors[p],open);return cache[key]=a}
 if(k==='station'){
  // A mirrored service bay with a lit maintenance sign and caution apron.
  c.save();c.translate(429,63);c.scale(-.94,.84);
  c.drawImage(art.base,3*443.5,0,442,429,0,0,442,429);c.restore();
  c.save();c.transform(1,.17,0,1,206,117);
  c.fillStyle='#192e30';c.fillRect(7,66,8,45);c.fillRect(104,66,8,45);
  c.fillStyle='#27292b';c.fillRect(-6,-6,132,90);
  c.fillStyle='#bbb399';c.fillRect(-3,-3,126,82);
  c.fillStyle='#0b5544';c.fillRect(0,0,120,76);
  c.shadowBlur=14;c.shadowColor='#36ea8f';c.fillStyle='#e2ffe6';
  c.fillRect(48,6,24,64);c.fillRect(28,26,64,24);c.restore();
  c.save();c.transform(1,.18,.66,.85,192,361);
  c.fillStyle='#332f26';c.fillRect(0,0,121,13);c.fillStyle='#f6bc50';
  for(let j=0;j<6;j++)c.fillRect(j*21,0,10,13);
  c.restore()
 }else c.drawImage(art.base,(i%4)*443.5,i>=4?443:0,442,429,0,0,442,429);
 // Recolor only cyan recognition markings, retaining their luminance.
 if(p!==0&&location.protocol!=='file:'){
 const img=c.getImageData(0,0,a.width,a.height),d=img.data,n=parseInt(colors[p].slice(1),16);
 for(let j=0;j<d.length;j+=4)if(d[j+1]>d[j]+16&&d[j+2]>d[j]+20){
 const z=Math.max(d[j+1],d[j+2])/229;
 d[j]=(n>>16)*z;d[j+1]=(n>>8&255)*z;d[j+2]=(n&255)*z;
 }
 c.putImageData(img,0,0);
 }
 return cache[key]=a;
}
// Layered 3D meshes, rasterized on demand for each heading.
const meshCache=new Map();
function model(k,p,angle,phase=0,layer='all'){
 const count=U[k].home==='factory'?72:48;
 const dir=((Math.round(angle*count/(PI*2))%count)+count)%count;
 const key=[k,p,dir,phase,layer].join('/');
 if(meshCache.has(key))return meshCache.get(key);
 const a=off(196),c=a.getContext('2d');c.translate(98,98);c.scale(2,2);
 const ang=dir*PI*2/count,co=Math.cos(ang),si=Math.sin(ang);
 const v=(x,y,z)=>[x*co-y*si,(x*si+y*co)*tilt-z*.86];
 const steel=['#a29982','#514e47','#6e6b5b'],light=['#d0c6a9','#686253','#8d8874'],dark=['#42474a','#151a1c','#303133'],rubber=['#2c3032','#0e1011','#202326'],paint=[colors[p],'#162633','#2f4249'];
 function box(x,y,z,l,w,h,col=steel,bevel=0){
 const pts=[[-l/2+bevel,-w/2],[l/2-bevel,-w/2],[l/2,-w/2+bevel],[l/2,w/2-bevel],[l/2-bevel,w/2],[-l/2+bevel,w/2],[-l/2,w/2-bevel],[-l/2,-w/2+bevel]];
 const face=alt=>pts.map(([i,j])=>v(x+i,y+j,z+alt)),base=face(0),top=face(h);
 for(let i=0;i<8;i++){const j=(i+1)%8;if(top[j][0]<top[i][0])poly(c,[base[i],base[j],top[j],top[i]],col[top[i][1]>top[j][1]?2:1],'#1118',.45)}
 poly(c,top,col[0],'#151819b0',.65);
 poly(c,top.slice(0,2),null,'#ffe9c780',.5)
 }
 if(k==='team'||k==='lancer'){
 for(const y of [-1,1]){
 box(phase*y*2.5,y*1.7,0,4.2,2.6,2.6,rubber,1);
 box(phase*y*1.5,y*1.6,2,3,3,5,steel,.8);
 }
 box(.5,0,6,6,7,7,dark,2);box(-2.2,0,7,3,6,5,steel,.9);
 for(const y of [-1,1]){box(2,y*3.4,8,5.5,2.4,4,steel,1);box(1,y*3.5,11,3,2.6,2,paint,1)}
 box(6,2.4,10,k==='team'?14:16,k==='team'?1.5:3.2,2.2,dark,.4);
 box(1,0,13,5,5,4,dark,1.8);box(.6,0,16,6.1,6.1,2.8,light,2);
 box(3.2,0,14,1.5,4,1.3,paint);
 }else if(k==='wing'){
 box(-16,0,4,38,5,6,dark,1);box(-32,0,5,6,23,2,paint,2);box(-1,0,6,12,57,4,steel,3);
 for(let t of [-1,1]){box(-2,24*t,5,25,9,10,dark,3);box(-4,24*t,15,6,9,1,paint);box(6,14*t,4,20,4,3,light)}
 box(6,0,4,45,17,11,light,7);box(15,0,14,17,13,5,dark,4);box(9,0,19,3,11,1,paint);
 }else{
 const utility=k==='rig'||k==='hauler',small=k==='rover',l=small?35:utility?41:49,w=small?20:utility?23:29;
 if(layer!=='turret'){
 for(const t of [-1,1]){
 const y=t*w*.45;box(0,y,0,l,7,8,rubber,2);
 for(let i=0;i<9;i++)box((i-4)*l/10,y,6,2.4,7.2,2,dark);
 }
 for(let j=-2;j<=2;j++)for(const t of [-1,1]){
 const [x,y]=v(j*l*.17,w*.55*t,3.8);
 if(t*co<0)continue;
 oval(c,x,y,Math.abs(co)*3.1+.35,3.1,'#494741','#16171a',.7);
 oval(c,x,y,Math.abs(co)*1.3+.1,1.4,'#1f2226','#afa690',.5)
 }
 box(0,0,5,l-3,w-3,7,steel,4);box(0,0,11,l-5,w,3,light,3);
 for(const t of [-1,1]){
 box(-2,w*.41*t,13,l-11,4,2,steel,1);box(6,w*.405*t,15,9,3.7,1,paint);
 box(l*.445,t*w*.25,10,2,4,2,['#fff9c1','#ffd271','#ffb438']);
 }
 for(let t of [-1,1]){
 for(let i=0;i<5;i++)box((i-2)*l*.153,t*w*.43,15,l*.13,4,1,i===3?paint:steel,.45);
 box(l*.27,w*t*.215,14,8,4,1,steel,.8);
 }
 if(utility){
 box(11,0,13,14,21,10,steel,2);box(16,0,19,5,19,4,dark,1);box(11,0,23,6,18,1,paint);
 if(k==='hauler'){
 box(-8,0,14,22,22,9,dark,1);
 for(let i=-1;i<2;i++)box(i*7-8,0,22,6,21,3,['#dd963c','#805328','#987037']);
 }else{box(-8,0,13,19,19,7,dark,2);box(-7,0,20,12,11,5,paint);box(-10,1,25,28,5,4,light);box(-22,1,15,4,6,11,dark)}
 }else for(let j=-2;j<=2;j++)box(-l*.34,j*2.6,14,6,1.6,1,dark);
 }
 if(!utility&&layer!=='body'){
 box(-1,0,14,small?14:24,small?15:21,6,dark,4);box(0,0,19,small?15:26,small?14:23,5,steel,4);
 box(-4,0,24,5,small?14:22,1,paint);
 box(2,-4,24,8,7,1.8,light,2);box(0,6,24,5,4,2,dark);box(2,6,26,2,4,1,paint);
 box(18,0,20,small?18:k==='siege'?40:33,small?2:4,3,dark);
 if(!small){box(14,0,21,13,6,4,light,1);box(k==='siege'?38:34,0,20,6,5,4,dark)}
 for(let t of [-1,1])box(-8,t*6,24,3,5,1.5,dark,.7);
 poly(c,[v(-8,6,24),v(-10,6,35)],null,'#34302e',.6);
 if(k==='siege')box(-6,0,25,16,14,5,light,2);
 }
 }
 c.resetTransform();c.globalCompositeOperation='source-atop';
 for(let i=0;i<1250;i++){
 c.fillStyle=i%2?'#f7d8a943':'#0907084a';c.fillRect(20+rand(i+12)*150,17+rand(i*81)*137,1.7,1.3)
 }
 if(meshCache.size>=424)meshCache.delete(meshCache.keys().next().value);
 meshCache.set(key,a);return a;
}
function icon(c,k,p=0){
 const ctx=c.getContext('2d'),b=B[k];c.width=150;c.height=100;
 if(k==='concrete'){ctx.save();onTile(ctx,75,52,1.65);ctx.drawImage(concrete(0),-half,-half,tile,tile);ctx.restore();return}
 ctx.drawImage(b?buildingSprite(k,p):model(k,p,-.48),...(!b&&U[k].home==='barracks'?[-78,-68,300,300]:b?[22,0,106,103]:[0,-13,150,150]));
}
function label(x,y,t,col='#fff'){
 g.font='bold 13px monospace';g.textAlign='center';g.fillStyle='#0a1116da';g.fillRect(x-5-t.length*4,y-13,10+t.length*8,18);g.fillStyle=col;g.fillText(t,x,y)
}
function prop(i,x,y,w,h=w){
 const a=art.props,sw=a.width/4,sh=a.height/2;
 g.drawImage(a,i%4*sw+1,i<4?0:sh,sw-2,sh-1,x-w/2,y-h*.78,w,h)
}
function soft(x,y,w,h,opacity=.6){
 g.save();g.translate(x,y);g.scale(w,h);
 const grad=g.createRadialGradient(0,0,.03,0,0,1);
 grad.addColorStop(0,'rgba(20,12,8,'+opacity+')');
 grad.addColorStop(.58,'rgba(20,12,8,'+opacity*.67+')');
 grad.addColorStop(1,'rgba(20,12,8,0)');
 g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore()
}
function supplies(a,pt,visible){
 const {x,y}=pt;
 soft(x+9,y+7,85,40);prop(7,x,y+11,127,116);
 if(visible)label(x,y-78,'$ '+a.amount.toLocaleString('en-US'),'#ffd374')
}
// Short ground cover can be crossed. Tall props are drawn in depth order with
// buildings and mobile units using the exact locations from the simulation.
const brush=Array.from({length:1420},(_,i)=>({
 x:rand(i*2+71)*size,y:rand(i*3+917)*size,w:10+rand(i+667)*15
}));
function landscape(s,items){
 const z=cam.z;
 for(const a of groundCover){
  const pt=screen(a),w=a.w*z;
  if(pt.x<-w||pt.x>W+w||pt.y<-w||pt.y>H+w)continue;
  if(mapped!==2)prop(3,pt.x,pt.y,w,w*.69)
 }
 for(const [kind,list] of [['tree',s.trees],['rock',s.rocks],['cache',s.ore]]){
  for(const a of list){
   if(kind==='cache'&&!a.amount)continue;
   const pt=screen(a),w=(a.ridge?265:150)*z;
   if(pt.x<-w||pt.x>W+w||pt.y<-w||pt.y>H+w)continue;
   items.push({a,pt,kind,depth:pt.y})
  }
 }
}
// Paint irregular terraced outcrops once, then depth-sort them like the other
// map props. Each outcrop sits on a solid overlapping ground footprint.
const crags=new Map();
function crag(variant){
 const key=mapped*32+variant;if(crags.has(key))return crags.get(key);
 const a=off(288,300),c=a.getContext('2d');
 let seed=variant*139+82;
 const roll=()=>rand(seed++);
 const [light,cap,lit,shade,base,glint]=[
  ['#ffd4a2','#cb8451','#c47842','#753e28','#43261b','#fac88b'],
  ['#b2b970','#6d7735','#827968','#4b4a3e','#262623','#d3c7ac'],
  ['#faffff','#bcdcea','#90bdcf','#42708b','#253e59','#e2f6ff']
 ][mapped];
 const stamp=(id,x,y,w,h=w)=>{
  const sw=art.props.width/4,sh=art.props.height/2;
  c.drawImage(art.props,id%4*sw+1,id<4?0:sh,sw-2,sh-1,x-w/2,y-h*.78,w,h)
 };
 c.translate(144,225);
 const ice=mapped===2;
 function stack(x,y,r,h){
  const n=7+Math.floor(roll()*4),outline=[];
  for(let i=0;i<n;i++){
   const angle=i*PI*2/n,radius=r*(.81+.23*roll());
   outline.push([Math.cos(angle)*radius,Math.sin(angle)*radius*.48,roll()])
  }
  const rings=ice?[0,.12,.87,1]:[0,.25,.32,.6,.71,.88,1];
  let prev;
  const lean=(roll()-.5)*r*.35;
  for(const z of rings){
   const radius=1-z*(ice?.46:.31)+(roll()-.5)*.11;
   const line=outline.map(([u,v,f])=>[x+radius*u+lean*z,y+radius*v-h*z*(.83+f*(ice?.5:.2))]);
   if(prev)for(let i=0;i<n;i++){
    const j=(i+1)%n;if(line[i][0]<line[j][0])continue;
    const edge=[prev[i],prev[j],line[j],line[i]];
    const lightSide=outline[i][0]+outline[j][0]<r*.32;
    const fill=c.createLinearGradient(0,line[i][1],0,prev[i][1]+3);
    fill.addColorStop(0,lightSide?lit:shade);fill.addColorStop(1,z<.3?base:shade);
    poly(c,edge,fill);
    poly(c,edge,roll()>.5?'#190c0324':'#fff9e512');
    if(!ice||z>.9)poly(c,[line[j],line[i],[line[i][0],line[i][1]+1+roll()*3]],glint+'78');
    for(let k=0;k<6;k++){
     const along=roll(),mix=(q,u,v)=>u+(v-u)*q;
     const at=(p,q)=>[mix(along,p[0],q[0]),mix(along,p[1],q[1])];
     const p=at(line[i],line[j]),q=at(prev[i],prev[j]);
     poly(c,[p,[p[0]+roll()*2,p[1]+1],q],roll()>.6?glint+'69':base+'65')
    }
   }
   prev=line
  }
  const top=c.createLinearGradient(x-r,y-h-r*.4,x+r*.6,y-h+r*.4);
  top.addColorStop(0,light);top.addColorStop(1,cap);poly(c,prev,top);
  c.save();c.clip();
  for(let i=0;i<270;i++){
   c.fillStyle=i%2?base+'35':glint+'60';
   c.fillRect(x+(roll()*2-1)*r,y-h+(roll()*1.45-.8)*r,1+roll()*4,.5+roll()*2)
  }
  for(let i=0;i<4;i++){
   const pt=prev[Math.floor(roll()*n)];
   poly(c,[pt,[pt[0]+3,pt[1]],[(x+pt[0])*.5,(y-h+pt[1])*.5]],shade+'88')
  }
  c.restore()
 }
 stamp(4+mapped,0,9,221,130);
 const high=45+roll()*48;
 stack(-6,-8,87,high);
 if(mapped===1){
  if(variant%4)stamp(1,-16,-high,72+roll()*63);
  if(variant%3)stamp(1,34,-high+12,66+roll()*27)
 }else if(ice){
  stack(27,-5,40,high+20+roll()*38);
  if(variant%2)stack(-43,7,30,high+16)
 }else if(variant%4===0)stack(14,-high+10,45,33);
 for(let i=0;i<4;i++){
  const x=-88+i*51+roll()*23,y=48-Math.abs(x)*.32;
  stamp(4+mapped,x,y,39+roll()*60,38+roll()*50)
 }
 crags.set(key,a);return a
}
function scenery(a,pt,kind,shadows,visible){
 g.save();g.translate(pt.x,pt.y);g.scale(cam.z,cam.z);
 if(kind==='tree'){
  if(shadows)soft(a.w*.11,a.w*.025,a.w*.55,a.w*.23,.54);
  prop(mapped,0,-a.w*.026,a.w)
 }else if(a.ridge){
  if(shadows)soft(a.r*.14,3,a.r*1.46,a.r*.63,.68);
  const r=a.r/108,h=r*(.89+.14*Math.sin((a.x+a.y)*.012));
  g.drawImage(crag((a.x*137+a.y*41)%23),-144*r,-225*h,288*r,300*h)
 }else if(kind==='rock'){
  if(shadows)soft(a.r*.27,0,a.r*1.6,a.r*.81,.82);
  prop(4+mapped,0,a.r*.25,a.r*2.35,a.r*2.13)
 }else supplies(a,{x:0,y:0},visible);
 g.restore()
}
// Trails are transient, local and visibility filtered. Neither saves nor room
// commands need to carry any particle or tread history.
function track(s,ui){
 const trails=ui.trails;
 for(const e of s.es){
  const prev=ui.prev.get(e.id),u=U[e.k];
  if(!u||u.home==='barracks')continue;
  if(!e.moving&&!BattleFire.smokes(e)){BattleFire.record(e,s.t,null);continue}
  const visible=s.spectate||seen(s,ui.me,e);
  BattleFire.record(e,s.t,visible&&BattleFire.smokes(e)?plane(e):null);
  if(!visible||!prev||!e.moving||e.k==='wing')continue;
  const heavy=e.k==='tank'||e.k==='siege';
  const w=heavy?15.7:10.3,dx=-Math.sin(e.dir)*w,dy=Math.cos(e.dir)*w;
  const px=-Math.sin(prev.dir)*w,py=Math.cos(prev.dir)*w;
  for(const side of [-1,1]){
   const a=plane({x:prev.x+px*side,y:prev.y+py*side});
   const b=plane({x:e.x+dx*side,y:e.y+dy*side});
   trails.push({a,b,t:s.t,heavy})
  }
 }
 let count=Math.max(0,trails.length-2350);
 while(count<trails.length&&s.t-trails[count].t>78)count++;
 if(count)trails.splice(0,count)
}
function drawTracks(s,ui){
 g.save();
 const z=cam.z;
 g.translate(W/2-cam.x*z,center()-cam.y*z);
 g.scale(z,z);g.lineCap='round';
 const dark=s.map===2?'#304759':'#25160e';
 for(const {a,b,t,heavy} of ui.trails){
  const strength=1-(s.t-t)/78;
  if(strength<=0||Math.abs(a.x-cam.x)*z>W*.5+36||Math.abs(a.y-cam.y)*z>H*.6+36)continue;
  g.globalAlpha=strength*(heavy ? .29 : .19);
  g.lineWidth=heavy?5.4:3.1;g.strokeStyle=dark;
  g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke();
  if(heavy){
   const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1;
   g.lineWidth=1.35;g.beginPath();g.moveTo(b.x-2.8*dy/len,b.y+1.9*dx/len);
   g.lineTo(b.x+2.8*dy/len,b.y-1.9*dx/len);g.stroke()
  }
 }
 g.restore()
}
function drawOrders(arr,ui,headquarters){
 for(const e of arr){
  if(!ui.ids.includes(e.id)||!(e.service||e.rally||e.dest))continue;
  // Attack Bases assigns an HQ automatically. Its route would reveal the
  // destination through fog. Service detours still show the friendly station.
  if(e.objective&&!headquarters.some(h=>h.id===e.objective)&&!(e.service&&e.path?.length))continue;
  const points=e.path?.length?e.path:[e.rally||e.dest||e];
  const pt=screen(e),d=screen(points.at(-1)),z=cam.z;
  g.save();
  g.setLineDash([5,6]);
  g.beginPath();g.moveTo(pt.x,pt.y);
  for(const p of points){const b=screen(p);g.lineTo(b.x,b.y)}
  g.strokeStyle=e.service?'#80ffb8bb':e.focus?'#ff8b67a0':'#bdeaf281';g.lineWidth=1.25;g.stroke();
  g.setLineDash([]);
  const radius=e.focus?11:Math.max(7,(e.rally?13:Rules.footprint(e)*.64)*z);
  oval(g,d.x,d.y,radius,radius*tilt,'#adeeff12',e.focus?'#ff8b67':'#99f7d8',1.5);
  g.restore()
 }
}
function shadowFog(s,p){
 if(!s.fog)return;
 const c=fogCtx;c.setTransform(1,0,0,1,0,0);c.fillStyle='rgba(6,15,25,.68)';c.clearRect(0,0,fog.width,fog.height);c.fillRect(0,0,fog.width,fog.height);
 c.globalCompositeOperation='destination-out';c.scale(1/3,tilt/3);
 const sources=s.es.filter(a=>Rules.allied(s,p,a.p));
 sources.push(...Rules.scans(s,p));
 for(const e of sources){
 let {x,y}=screen(e),r=(e.until?(e.radius??510):sight(e,s))*cam.z;y/=tilt;
 if(x<-r||y<-r||x>W+r||y>H/tilt+r)continue;
 const grad=c.createRadialGradient(x,y,r*.76,x,y,r*1.12);
 grad.addColorStop(0,'black');grad.addColorStop(1,'transparent');c.fillStyle=grad;c.fillRect(x-r*1.12,y-r*1.12,r*2.24,r*2.24)
 }
 c.globalCompositeOperation='source-over';g.drawImage(fog,0,0,W,H)
}

const buildingWidth=b=>Rules.forts.includes(b.k)?79.2:Math.min(b.r*2.65,Rules.span(b.k)*Rules.grid*Math.SQRT2);
function paint(e,a,s,ui,now,blend){
 const b=B[e.k],u=types[e.k],paintId=Rules.tint(s,e.p),color=colors[paintId],selected=ui.ids.includes(e.id),hover=ui.hover===e.id,r=b?buildingWidth(b)/1.96:u.r*1.15;
 if(a.x<-170*cam.z||a.x>W+170*cam.z||a.y<-140*cam.z||a.y>H+240*cam.z)return;
 const air=e.k==='wing',alt=air?51+Math.sin(now*3)*3:0;
 const clock=Math.max(0,s.t-1+blend)*Rules.tick/1000,fine=ui.opts.quality!==0&&cam.z>=.63;
 const fire=ui.opts.effects&&!e.build&&u.home!=='barracks'&&BattleFire.smokes(e)?BattleFire.damage(e.hp/e.max):null;
 g.save();g.translate(a.x,a.y);g.scale(cam.z,cam.z);
 if(ui.opts.shadows){
 if(b){
 const w=r*1.96,h=w*.97;
 let sh=cache['shade'+e.k];if(!sh){
 sh=cache['shade'+e.k]=off(256);
 const c=sh.getContext('2d');c.filter='blur(5px) brightness(0)';
 c.drawImage(buildingSprite(e.k,0),12,12,232,232);
 }
 soft(r*.13,0,1.26*r,tilt*r,.81);
 g.save();g.globalAlpha=.33;g.transform(1,0,-.52,tilt,0,0);
 g.drawImage(sh,-w*.53,-h*.64,w*1.1,h*1.11);g.restore()
 }else{
 soft(air?12:r*.32,4,r*1.6,r*.79,.74);
 soft(1,0,r*1.1,r*.56,.72)
 }
 }
 if(!air&&!b&&fire)BattleFire.spill(g,fire.heat,clock,e.id,48);
 if(selected||hover){
 if(b)diamond({x:0,y:0},Rules.span(e.k),color+'1b',selected?'#caefff':color,2);
 else oval(g,0,1,r+5,(r+5)*tilt,color+'1b',selected?'#caefff':color,2);
 if((b?.dmg||ui.opts.ranges)&&u.dmg)oval(g,0,0,Rules.range(s,e),Rules.range(s,e)*tilt,null,color+'77',1.3)
 }
 g.translate(0,-alt);
 let top=-r-16;
 if(b){
 const w=r*1.96,h=w*.97;top=-h*.72;
 if(e.build){g.globalAlpha=e.queued?.24:.52;diamond({x:0,y:0},Rules.span(e.k),'#172a3877',color,2)}
 const sprite=buildingSprite(e.k,paintId,e.open);
 g.drawImage(sprite,-w/2,-h*.725,w,h);g.globalAlpha=1;
 if(e.build){
 const line=top+(1-e.build/(e.total||b.time))*h;g.fillStyle='#ffe58099';g.fillRect(-w*.4,line,.8*w,2)
 }
 if(e.tier>1){
  for(const side of e.tier===3?[-1,1]:[-1]){
   const x=w*.255*side,y=-h*.21;
   poly(g,[[x-6,y-19],[x+6,y-22],[x+6,y],[x-6,y+3]],'#292e2d','#b7b9a3',1.3);
   for(let i=0;i<e.tier;i++)poly(g,[[x-4,y-i*5-4],[x+4,y-i*5-6]],null,color,2.3);
   poly(g,[[x,y-22],[x,y-38]],null,'#222622',1.8);oval(g,x,y-38,2,2,color)
  }
  label(0,top-(e.level?33:12),'LV '+e.tier,color)
 }
 if(e.hp<e.max*.76&&!e.build){
  for(let i=0;i<8;i++){
   const x=w*(rand(i+e.id)-.5)*.51,y=-h*(.05+rand(i*3+e.id)*.38);
   oval(g,x,y,w*.065,w*.04,'#1c130e80');
   poly(g,[[x,y-4],[x-4,y],[x+1,y+1],[x-1,y+8]],null,'#181410d9',1.7)
  }
 }
 if(!Rules.forts.includes(e.k)){
 if(fire){
  g.save();g.translate(w*(rand(e.id)-.5)*.37,-h*.38);
  BattleFire.burn(g,art.fire,clock,e.id,Math.min(1.7,w/123),fire,fine);
  g.restore()
 }
 const x=w*.29,y=-h*.33;g.save();g.translate(x,y);g.scale(.81,.81);g.translate(-x,-y);
 poly(g,[[x,y],[x,y-54]],null,'#1c1b19',2);
 poly(g,[[x,y-54],[x+14,y-55+Math.sin(now*3)],[x+26,y-52+Math.cos(now*3)*2],[x+23,y-38],[x+11,y-40],[x,y-39]],color,'#172027bb',.8);
 poly(g,[[x+4,y-42],[x+10,y-49],[x+17,y-43]],null,'#19242a',2);
 g.restore();oval(g,0,h*.125,2.4,1.9,s.ps[e.p].low?'#ff332d':Math.sin(now*5+e.id)>.25?'#efffff':color);
 }
 }else{
 const inf=u.home==='barracks',split=u.home==='factory',previous=ui.prev.get(e.id);
 const tween=(from,to)=>from==null?to:from+Rules.turnDelta(from,to)*blend;
 const dir=tween(previous?.dir,split?e.dir:e.aim??e.dir)+PI/4;
 const turret=tween(previous?.turret,e.turret??e.dir)+PI/4;
 const phase=inf&&e.moving?Math.sign(Math.sin((s.t+blend)*1.61+e.id)):0;
 if(e.moving&&ui.opts.effects&&!air&&!inf){
 const fade=clamp((e.speed||0)/8,0,1);
 for(let i=0;i<8;i++){
  const t=((s.t+blend)*.16+i*.125+e.id*.41)%1;
  const side=(i%2?-1:1)*(10+t*7),back=18+t*51;
  const x=-Math.cos(dir)*back-Math.sin(dir)*side;
  const y=(-Math.sin(dir)*back+Math.cos(dir)*side)*tilt-t*11;
  g.globalAlpha=fade*(1-t)*.31;
  g.fillStyle=mapped===2?'#e4f2ff':mapped===1?'#c2af7b':'#f2c487';
  g.beginPath();g.ellipse(x,y,3+t*12,2+t*9,0,0,PI*2);g.fill()
 }
 g.globalAlpha=1
 }
 for(let j=0;j<(inf?3:1);j++){
 const x=inf?[0,-9,10][j]:0,y=inf?[-7,4,6][j]:0;
 const w=inf?100:e.k==='tank'||e.k==='siege'?121:104;
 if(split){
  g.drawImage(model(e.k,paintId,dir,0,'body'),-w/2,-w/2,w,w);
  const age=s.t-e.fire+blend;
  const kick=e.k==='tank'&&ui.opts.effects&&age<3?4*(1-age/3):0;
  g.drawImage(model(e.k,paintId,turret,0,'turret'),-w/2-Math.cos(turret)*kick,-w/2-Math.sin(turret)*kick*tilt,w,w)
 }else g.drawImage(model(e.k,paintId,dir,phase),x-w/2,y-w/2+phase,w,w)
 }
 if(air)for(let f of [-1,1]){let dx=-Math.sin(dir)*f*24,dy=Math.cos(dir)*f*24*tilt-16;oval(g,dx,dy,23,13,'#c7ebff24','#20263099');const a=now*39;poly(g,[[dx+Math.cos(a)*22,dy+Math.sin(a)*13],[dx-Math.cos(a)*22,dy-Math.sin(a)*13]],null,'#10151a77',2)}
 top=inf?-32:-38;
 if(fire){
  const origin={x:(a.x-W/2)/cam.z+cam.x,y:(a.y-center())/cam.z+cam.y};
  const intensity=BattleFire.vehicle(g,art.fire,e,dir,clock,origin,fine,fire);
  top-=intensity*25
 }
 }
 if(e.smokeUntil>s.t)BattleFire.screen(g,art.fire,e,clock);
 if(e.service){
  g.save();g.translate(28,top-3);
  oval(g,0,0,9,9,'#061d1aef','#64de92',1);
  g.fillStyle=e.servicing?'#afffbc':'#44c895';g.fillRect(-2,-6,4,12);g.fillRect(-6,-2,12,4);g.restore()
 }
 if(selected||hover||ui.opts.bars||e.hp<e.max*.96||e.build||e.service){
 const w=b?72:36;
 g.fillStyle='#0b1014db';g.fillRect(-w/2-2,top-6,w+4,7);
 g.fillStyle=e.hp<e.max*.3?'#ff692d':color;g.fillRect(-w/2,top-4,w*e.hp/e.max,3);
 if(e.level)label(0,top-12,'★'.repeat(e.level),'#ffc54f');
 }
 if(e.build||e.queue.length||e.upgrade){
 if(e.queued)label(0,top-12,'QUEUED','#ffcf7e');
 const f=e.upgrade?1-e.upgrade.left/e.upgrade.total:e.build?1-e.build/(e.total||u.time):1-e.queue[0].left/(e.queue[0].total||U[e.queue[0].k].time);
 g.fillStyle='#162024';g.fillRect(-36,top+2,72,5);g.fillStyle='#ffbc46';g.fillRect(-36,top+3,72*f,3)
 }
 g.restore()
}
function burst(f,s,blend,detailed){
 const t=(s.t-f.t+blend)/10,pt=screen(f),b=screen({x:f.toX,y:f.toY}),z=cam.z;
 const rank=f.rank||0,seed=(f.source||0)*13+f.t;
 if(f.kind==='shot'){
  const heavy=f.k==='tank'||f.k==='siege';
  const startY=pt.y-(f.k==='wing'?61:21)*z,endY=b.y-11*z;
  const ratio=Math.min(1,(heavy?39:11)*z/Math.max(1,Math.hypot(b.x-pt.x,endY-startY)));
  const x=pt.x+(b.x-pt.x)*ratio,y=startY+(endY-startY)*ratio;
  if(t<.167){
   const q=clamp(t/.095,0,1);
   const px=x+(b.x-x)*q,py=y+(endY-y)*q;
   g.save();g.globalCompositeOperation='lighter';g.globalAlpha=clamp(1-t/.167,0,1);
   poly(g,[[x,y],[px,py]],null,'#ffb54d',heavy?2.3:1.1);
   const flash=(heavy?15:7)*z;
   const flare=g.createRadialGradient(x,y,0,x,y,flash);
   flare.addColorStop(0,'#fff9b7');flare.addColorStop(.33,'#ff951caa');flare.addColorStop(1,'#ff570000');
   oval(g,x,y,flash,flash,flare);oval(g,px,py,2.4*z,2.4*z,'#ffedab');g.restore()
  }
  if(t<.08)return;
  // A killing hit is represented by one destruction event instead of two fireballs.
  if(f.lethal&&detailed)return;
  if(detailed&&heavy){
   Explosions.paint(g,b.x,endY,t-.08,f.k==='tank'?rank:0,z,seed);
  }else if(t<.24){
   g.save();g.globalAlpha=clamp(1-(t-.08)*6.25,0,1);
   oval(g,b.x,endY,5*z,4*z,'#fff3bc');g.restore()
  }
 }else if(f.kind==='blast'){
  const scale=B[f.k]?2.1:U[f.k]?.home==='barracks' ? .72 : 1.23;
  Explosions.paint(g,pt.x,pt.y-7*z,t-.05,rank,scale*z,seed)
 }else if(f.kind==='promote'&&t<1.24){
  label(pt.x,pt.y-(64+t*16)*z,Explosions.ranks[rank].toUpperCase(),'#ffde82')
 }else if(f.kind==='heal'&&t<1.4)label(pt.x,pt.y-40-t*42,'+ REPAIR','#94ffbc');
 else if(f.kind==='income'&&t<1.4)label(pt.x,pt.y-40-t*42,'+ SUPPLY','#ffdc78')
}
const rx=252/size,ry=rx;
const tactical=el('bigMap'),largeMap=tactical.getContext('2d');
function radar(s,p,arr,headquarters,m,expanded=false){
 const trans=a=>{const b=plane(a);return [180+b.x*rx,140+b.y*ry]};
 m.fillStyle='#10191c';m.fillRect(0,0,360,280);
 m.save();m.translate(180,140);m.scale(rx,ry*tilt);m.rotate(PI/4);
 m.globalAlpha=.58;m.drawImage(terrain,-size/2,-size/2,size,size);m.restore();
 for(const {path,width} of Rules.roads(s)){
  m.beginPath();for(const a of path)m.lineTo(...trans(a));
  m.strokeStyle=width>90?'#fff5cf70':'#fff5cf48';m.lineWidth=width*.021;m.stroke()
 }
 m.lineWidth=1;m.strokeStyle='#c1e4dc1a';
 for(let i=0;i<360;i+=30){m.beginPath();m.moveTo(i,0);m.lineTo(i,280);m.moveTo(0,i);m.lineTo(360,i);m.stroke()}
 for(const a of s.rocks)if(a.ridge){
  const [x,y]=trans(a);
  oval(m,x,y,a.r*rx,a.r*rx*tilt,['#70371e','#173820','#a1cce3'][s.map])
 }
 for(const a of s.ore)if(a.amount){const [x,y]=trans(a);m.fillStyle='#ffbc35';m.fillRect(x-4,y-4,8,8)}
 // A spawn coordinate is not scouting information. Both maps use the
 // same visible headquarters as the battlefield and autonomous routes.
 for(const e of headquarters){
  const [x,y]=trans(e);oval(m,x,y,13,13,null,colors[Rules.tint(s,e.p)],2)
 }
 if(!expanded)for(const e of arr){
 const [x,y]=trans(e),r=B[e.k]?5:3;m.fillStyle=colors[Rules.tint(s,e.p)];m.fillRect(x-r,y-r,r*2,r*2)
 }
 if(expanded){
  // Use only visible entities and allied orders. Hidden attackers and enemy
  // rally points must never appear through fog of war.
  const hot=[];
  for(const a of arr){
   const [x,y]=trans(a),team=colors[Rules.tint(s,a.p)];
   if(B[a.k]){
    m.fillStyle=team;m.fillRect(x-2.8,y-2.8,5.6,5.6);
    m.strokeStyle='#09141a';m.lineWidth=.85;m.strokeRect(x-2.8,y-2.8,5.6,5.6)
   }else oval(m,x,y,2,2,team,'#08171e',.7);
   if(a.hurt!=null&&s.t-a.hurt<35)hot.push(a);
   if(!a.rally||!Rules.exitZone(a.k,a)||(!s.spectate&&!Rules.allied(s,p,a.p)))continue;
   const [tx,ty]=trans(a.rally);
   m.save();m.setLineDash([3,3]);poly(m,[[x,y],[tx,ty]],null,'#ffffff90',.9);m.restore();
   poly(m,[[tx,ty],[tx,ty-11]],null,'white',1.3);
   poly(m,[[tx,ty-11],[tx+7,ty-9],[tx,ty-6]],'#9bfbd9','#163939',.5)
  }
  for(const f of s.fx)if(f.kind==='blast'&&(s.spectate||seen(s,p,f)))hot.push(f);
  const centers=[];
  for(const a of hot){
   const [x,y]=trans(a);
   if(centers.some(q=>Math.hypot(x-q.x,y-q.y)<14))continue;
   centers.push({x,y});
   const r=8+(s.t%15)*.35;
   oval(m,x,y,r,r,'#ff44221a','#ff694f',1.55);
   oval(m,x,y,r-2,r-2,null,'#ffbd75',.6)
  }
 }
 if(s.coop)for(const [i,v] of s.ps.entries())if(!v.ai&&v.ping?.until>s.t){
  const [x,y]=trans(v.ping),r=9+(s.t%15);
  oval(m,x,y,r,r,null,colors[Rules.tint(s,i)],3);oval(m,x,y,5,5,'#fff')
 }
 if(s.mission===3)oval(m,180,140,12,12,null,'#fff',3);
 m.lineWidth=2;m.strokeStyle='#fffc';m.strokeRect(180+(cam.x-W/2/cam.z)*rx,140+(cam.y-center()/cam.z)*ry,W/cam.z*rx,H/cam.z*ry)
}
function miniPoint(x,y,canvas=mini){const r=canvas.getBoundingClientRect();return flat(((x-r.x)/r.width*360-180)/rx,((y-r.y)/r.height*280-140)/ry)}
// One surface per simulation tile. All edges share the same 2:1 projection.
const slabCache=new Map(),tile=Rules.grid,half=tile/2;
function concrete(variant){
 if(slabCache.has(variant))return slabCache.get(variant);
 const a=off(112),c=a.getContext('2d'),seed=variant*733;
 const n=155+Math.round(rand(seed+77)*12);
 const shade=c.createLinearGradient(0,0,105,107);
 shade.addColorStop(0,'rgb('+(n+15)+','+(n+14)+','+(n+5)+')');
 shade.addColorStop(1,'rgb('+(n-14)+','+(n-15)+','+(n-23)+')');
 c.fillStyle=shade;c.fillRect(0,0,112,112);
 for(let i=0;i<910;i++){
  c.fillStyle=i%2?'#3a302020':'#fffbe32c';
  c.fillRect(rand(seed+i+600)*112,rand(seed+i+9887)*112,1+rand(i)*3,1.8)
 }
 c.fillStyle='#fffee899';c.fillRect(1,1,110,2);c.fillRect(1,1,2,110);
 c.fillStyle='#41393486';c.fillRect(0,109,112,3);c.fillRect(109,0,3,109);
 if(variant%3===0)for(const x of [10,101])for(const y of [10,101]){
  oval(c,x,y+1,2,2,'#efe8d2');oval(c,x,y,2,2,'#6a665b')
 }
 slabCache.set(variant,a);return a
}
function onTile(ctx,x,y,z){
 ctx.translate(x,y);ctx.scale(z,z*tilt);ctx.rotate(PI/4)
}
function diamond(pt,z,fill,stroke,width){
 const r=half*z/proj;
 poly(g,[[pt.x,pt.y-r*tilt],[pt.x+r,pt.y],[pt.x,pt.y+r*tilt],[pt.x-r,pt.y]],fill,stroke,width)
}
let gridCache;
const tileVisible=(pt,z)=>pt.x>-tile*z&&pt.y>-half*z&&pt.x<W+tile*z&&pt.y<H+half*z;
function drawFoundations(s,p,z){
 const surfaces=[];
 for(const f of s.foundations){
  const pt=screen(f);if(!tileVisible(pt,z)||!seen(s,p,f))continue;
  const variant=Math.abs(Math.round((f.x*13+f.y*23)/tile))%7;
  surfaces.push({pt,variant});
  diamond({x:pt.x,y:pt.y+3*z},z,'#3b3730','#322e28',1)
 }
 for(const {pt,variant} of surfaces){
  g.save();onTile(g,pt.x,pt.y,z);
  g.drawImage(concrete(variant),-half-.25,-half-.25,tile+.5,tile+.5);
  g.restore()
 }
}
function highlightTile(pt,plan,z){
 diamond(pt,z,plan==='concrete'?'#16a87935':'#20e5a84c',plan==='concrete'?'#94f4d3a8':'#b0ffe3ce',1)
}
// Keep the highlights under nearby buildings. Defer distant supply sites
// until after the fog pass so their valid edges remain readable.
function drawGrid(s,p,plan,z){
 const distant=[];
 if(!plan)return distant;
 const key=[p,plan,s.t,s.foundations.length,s.terrainVersion,s.ps[p].cash].join(':');
 if(gridCache?.state!==s||gridCache.key!==key)gridCache={state:s,key,cells:Rules.planGrid(s,p,plan)};
 for(const a of gridCache.cells){
  const pt=screen(a);if(!tileVisible(pt,z)||a.reason)continue;
  if(seen(s,p,a))highlightTile(pt,plan,z);
  else distant.push(pt)
 }
 return distant
}
// Paint reserved ground in the same isometric plane as the foundation.
function drawExit(k,a,z,blocked=false){
 const zone=Rules.exitZone(k,a);if(!zone)return;
 const pt=screen(zone),color=blocked?'#ff7966':'#ffc45c';
 if(!tileVisible(pt,z*3))return;
 g.save();onTile(g,pt.x,pt.y,z);
 const {w,h}=zone;
 g.fillStyle=blocked?'#de35294d':'#ed9d2138';
 g.fillRect(-w,-h,2*w,2*h);
 g.strokeStyle=color;g.lineWidth=2;g.setLineDash([8,5]);
 g.strokeRect(-w+1,-h+1,2*w-2,2*h-2);g.setLineDash([]);
 for(let x=-w+half;x<w;x+=tile){
  for(let y=-h+half;y<h;y+=tile){
   const arrow=[[x-12,y-8],[x,y+5],[x+12,y-8],[x+12,y+1],[x,y+14],[x-12,y+1]];
   poly(g,arrow,color,'#281b0dae',2)
  }
 }
 g.restore()
}
function previewAccess(s,p,k,a,z,color){
 const pt=screen(a),unit={k,p},radius=k==='station'?Rules.serviceRange(unit,{k:'tank'}):Rules.range(s,unit);
 const bay=k==='station'||k==='depot';
 if(radius){
  g.save();g.setLineDash([7,4]);
  oval(g,pt.x,pt.y,radius*z,radius*z*tilt,k==='station'?'#65f7cc1f':'#ffc65a12',color,1.8);
  g.restore()
 }
 // Logistics and service vehicles approach from any clear direction.
 if(bay){
  const vehicle={k:k==='station'?'tank':'hauler'},width=Rules.footprint(vehicle);
  const reach=radius||Rules.deliveryRange(unit,vehicle),obs=Rules.obstacles(s);
  for(let i=0;i<4;i++){
   const angle=i*PI/2,x=Math.cos(angle),y=Math.sin(angle);
   const spot={x:a.x+x*reach,y:a.y+y*reach};
   if(spot.x<40||spot.y<40||spot.x>size-40||spot.y>size-40||
    obs.some(o=>Rules.dist(o,spot)<o.r+width&&seen(s,p,o)))continue;
   const tip=screen(spot);
   g.save();onTile(g,tip.x,tip.y,z);g.rotate(angle);
   poly(g,[[-12,0],[5,-12],[5,-5],[18,-5],[18,5],[5,5],[5,12]],'#91f2ff','#17313c',2);
   g.restore()
  }
 }
}
function drawBlueprint(s,p,ui,z){
 const b=B[ui.plan],point=ui.plot||world(ui.pointer.x,ui.pointer.y);
 const a=ui.plot||Rules.placement(s,p,ui.plan,point),pt=screen(a);
 let msg,color;
 if(b){
  const n=Rules.span(ui.plan),why=Rules.allowed(s,p,ui.plan,a);
  color=why?'#ff8b76':'#96ffe3';
  drawExit(ui.plan,a,z,why.startsWith('Exit '));
  diamond(pt,z*n,color+'3b',color,2);
  g.save();g.globalAlpha=why?.42:.76;
  const w=buildingWidth(b)*z;
  g.drawImage(buildingSprite(ui.plan,Rules.tint(s,p)),pt.x-w/2,pt.y-w*.97*.725,w,w*.97);
  g.restore();
  previewAccess(s,p,ui.plan,a,z,color);
  const use=ui.plan==='station'?' · Repair radius':ui.plan==='depot'?' · Delivery access':b.range?' · Range '+Math.round(Rules.range(s,{k:ui.plan,p})):Rules.exitZone(ui.plan,a)?' · Exit':'';
  msg=why||(b.name+' · $'+b.cost+use)
 }else{
  const c=ui.plot?Rules.siteOrder(ui.practice,a):{...(ui.pourStart||a),x2:a.x,y2:a.y};
  const key=[c.x,c.y,c.x2,c.y2].join(':');
  if(gridCache.order!==key){
   gridCache.order=key;gridCache.preview=Rules.pourPlan(s,p,c)
  }
  const area=gridCache.preview;
  color=area.reason?'#ff9880':'#96ffe3';
  for(const f of area.blocked)diamond(screen(f),z,'#ff553444','#ff8b76',1.4);
  for(const f of area.tiles)diamond(screen(f),z,area.reason?'#dc3e2688':'#23ebac88',color,1.5);
  if(!area.tiles.length&&!area.blocked.length)diamond(pt,z,'#ef6f433d',color,1.5);
  msg=area.reason||(area.w+'×'+area.h+' · '+area.tiles.length+' new · $'+area.cost);
 }
 if(!ui.plot){
  const pad=Math.min(W/2,msg.length*4+10),top=pt.y-(b?buildingWidth(b)*z*.76:40*z)-20;
  label(clamp(pt.x,pad,W-pad),clamp(top<100?pt.y+50*z+22:top,64,H-120),msg,color)
 }
}
// Soot and oxidation are applied once per vehicle and heading, on a
// separate canvas so the original unit meshes keep their faction colours.
const wrecks=new Map();
function burntHull(k,heading){
 const dir=Math.round(heading*24/PI),key=k+dir;
 if(wrecks.has(key))return wrecks.get(key);
 const a=off(196),c=a.getContext('2d');
 c.drawImage(model(k,0,dir*PI/24),0,0);
 c.globalCompositeOperation='source-atop';
 c.fillStyle='#160f0b91';c.fillRect(0,0,196,196);
 for(let i=0;i<60;i++){
  const x=38+rand(i+9)*120,y=43+rand(i*3)*94;
  oval(c,x,y,1+rand(i*2)*10,1+rand(i+8)*5,i%6?'#100b0b47':'#b462293d')
 }
 if(wrecks.size>=72)wrecks.delete(wrecks.keys().next().value);
 wrecks.set(key,a);return a
}
function aftermath(s,p,ui,z,blend){
 for(const a of s.scars||[]){
  const q=screen(a);
  if(q.x< -180*z||q.x>W+180*z||q.y< -130*z||q.y>H+210*z||!seen(s,p,a))continue;
  const age=Math.max(0,s.t-a.t+blend-1),fade=Rules.scarOpacity(age),r=a.kind==='ruin'?34*a.span:a.kind==='wreck'?44:23;
  g.save();g.translate(q.x,q.y);g.scale(z,z);g.globalAlpha=fade;
  g.save();g.scale(1,tilt);
  const burn=g.createRadialGradient(0,0,3,0,0,r*1.28);
  burn.addColorStop(0,'#100d0ae8');burn.addColorStop(.51,'#25160eac');burn.addColorStop(1,'#29170c00');
  oval(g,0,0,r*1.28,r*1.28,burn);g.restore();
  oval(g,0,2,r*.46,r*.2,'#78614b');oval(g,0,0,r*.47,r*.21,'#261b13');
  for(let j=0;j<13;j++){
   const angle=j*2.7+a.seed,d=r*(.45+rand(a.seed+j)*.65);
   oval(g,Math.cos(angle)*d,Math.sin(angle)*d*tilt,1+rand(j)*3,1.7,j%2?'#312621':'#543d29')
  }
  if(a.kind!=='crater'){
   const dir=a.dir==null?a.seed%6:a.dir+PI/4;
   const k=a.hull??'tank';
   g.save();
   if(a.kind==='wreck'){
    const w=k==='tank'||k==='siege'?121:104;
    g.drawImage(burntHull(k,dir),-w*.5,-w*.335,w,w*.72)
   }else{
    g.scale(1,tilt);g.rotate(a.seed%6);
    for(let i=0;i<15;i++){
     const x=(rand(a.seed+i)-.5)*r,y=(rand(a.seed+87+i)-.5)*r;
     poly(g,[[x-10,y+6],[x-6,y-12],[x+7,y-5],[x+10,y+5]],i%2?'#52453c':'#35302c','#211e18')
    }
   }
   g.restore();
   if(age<340&&ui.opts.effects){
    const t=age*Rules.tick/1000,fire=BattleFire.cooling(t),fine=ui.opts.quality!==0&&z>=.63;
    const wreck=a.kind==='wreck',v=wreck?BattleFire.vent(k,dir,a.seed):{x:-r*.14,y:-6,size:1.32};
    BattleFire.spill(g,fire.heat,t,a.seed,wreck?58:r*.86);
    g.save();g.translate(v.x,v.y*.72+3);
    BattleFire.burn(g,art.fire,t,a.seed,v.size*1.35,fire,fine);
    g.restore();
    if(fine&&fire.heat>.12){
     g.save();g.translate(wreck?-v.x*.5:r*.24,1);
     BattleFire.burn(g,art.fire,t,a.seed+27,v.size*.79,{smoke:fire.smoke*.6,heat:fire.heat*.93},false);
     g.restore()
    }
   }
  }
  g.restore()
 }
}
function drawDuty(s,ui,z){
 const first=s.es.find(a=>a.duty&&ui.ids.includes(a.id));
 const d=first?.duty;
 g.save();g.setLineDash([6,5]);
 if(ui.armed==='area'&&ui.pointer||d?.radius){
  const pt=ui.armed==='area'&&ui.pointer?ui.pointer:screen(d.center);
  const r=(ui.armed==='area'?ui.radius:d.radius)*z;
  oval(g,pt.x,pt.y,r,r*tilt,'#66ffbf12','#79edbbcc',2)
 }
 const pts=ui.armed==='patrol'?ui.waypoints:d?.kind==='patrol'?d.points:
  d?.kind==='escort'?[first,Rules.living(s,d.target)].filter(Boolean):[];
 if(pts.length){
  const xy=pts.map(p=>screen(p));
  poly(g,xy.map(q=>[q.x,q.y]),null,'#89e9f4',1.5);
  g.setLineDash([]);
  if(ui.armed==='patrol'||d?.kind==='patrol')xy.forEach((q,i)=>label(q.x,q.y,String(i+1),'#a6efff'))
 }
 g.restore()
}
function draw(s,ui,blend,now){
 makeMap(s);
 const p=ui.me,z=cam.z;
 g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle='#0c1317';g.fillRect(0,0,W,H);
 const o=screen(mid);
 g.save();g.translate(o.x,o.y);g.scale(z,z*tilt);g.rotate(PI/4);
 g.globalAlpha=.32;g.drawImage(soilLayer,-size,-size,2*size,2*size);
 g.globalAlpha=1;g.drawImage(terrain,-size/2,-size/2,size,size);
 g.strokeStyle='#e3be7566';g.lineWidth=3;g.setLineDash([17,15]);g.strokeRect(-size*.5+36,-size*.5+36,size-72,size-72);g.restore();
 const items=[],arr=s.es.filter(a=>s.spectate||seen(s,p,a));
 landscape(s,items);drawFoundations(s,p,z);
 aftermath(s,p,ui,z,blend);
 const distant=drawGrid(s,p,ui.plan,z);
 if(B[ui.plan])for(const a of s.es)if(B[a.k]&&a.hp>0&&Rules.allied(s,p,a.p))drawExit(a.k,a,z);
 if(ui.opts.effects)drawTracks(s,ui);
 const headquarters=arr.filter(e=>e.k==='hq'&&e.hp>0&&!s.ps[e.p].out);
 drawOrders(arr,ui,headquarters);drawDuty(s,ui,z);
 for(const scan of Rules.scans(s,p)){
 const a=screen(scan);const r=(scan.radius??510)*z;
 oval(g,a.x,a.y,r,r*tilt,'#64ddfc0a','#96ecffa6',1.3);
 const ph=(s.t%34)/34;oval(g,a.x,a.y,r*ph,r*ph*tilt,null,'#96ecff71',2)
 }
 if(s.mission===3){oval(g,o.x,o.y,220*z,220*tilt*z,'#e0c25029','#ffda7b',2);label(o.x,o.y,'RELAY  '+Math.floor(s.hold/10)+' / 75','#ffd17a')}
 for(const a of arr){
  const pt=screen(a),prev=ui.prev.get(a.id);
  if(prev){
   const old=screen(prev);
   pt.x+=(old.x-pt.x)*(1-blend);pt.y+=(old.y-pt.y)*(1-blend)
  }
  items.push({a,pt,depth:pt.y+(a.k==='wing'?10000:0)})
 }
 items.sort((a,b)=>a.depth-b.depth);
 for(const {a,pt,kind} of items){
  if(kind)scenery(a,pt,kind,ui.opts.shadows,kind!=='cache'||s.spectate||seen(s,p,a));
  else paint(a,pt,s,ui,now,blend)
 }
 shadowFog(s,p);
 for(const pt of distant)highlightTile(pt,ui.plan,z);
 for(const [i,v] of s.ps.entries()){
  const color=colors[Rules.tint(s,i)];
  if(s.coop&&!v.ai&&v.ping?.until>s.t){
   const q=screen(v.ping),r=16+(s.t%15)*2;
   oval(g,q.x,q.y,r,r*tilt,'#ffffff14',color,2);
   label(q.x,q.y-34,v.name.toUpperCase()+' · PING',color)
  }
  if(v.out||s.mode==='tutorial')continue;
  const q=screen(v);
  if(s.spectate)label(q.x,q.y-175*z-5,'CPU '+(i+1),color);
  else if(s.coop&&!v.ai)label(q.x,q.y-153*z,(i===p?'YOU':'ALLY')+' · '+v.name.toUpperCase(),color);
 }
 for(const f of s.fx)if(seen(s,p,f)&&(ui.opts.effects||f.kind!=='blast'))burst(f,s,blend,ui.opts.effects);
 if(ui.pointer&&['field','scan'].includes(ui.armed)){
 const r=(ui.armed==='scan'?Rules.supportStats(s.ps[p]).radius:265)*z;
 oval(g,ui.pointer.x,ui.pointer.y,r,r*tilt,'#90efc325','#d4fff1',1.6)
 }
 if(ui.plan&&(ui.pointer||ui.plot))drawBlueprint(s,p,ui,z);
 if(ui.box){const {x,y,x2,y2}=ui.box;g.fillStyle='#65d9ee28';g.fillRect(x,y,x2-x,y2-y);g.strokeStyle='#a1f2ff';g.lineWidth=1.5;g.strokeRect(x,y,x2-x,y2-y)}
 if(ui.ping&&now-ui.ping.t<.65){const a=screen(ui.ping),r=9+30*(now-ui.ping.t);oval(g,a.x,a.y,r,r*tilt,null,ui.ping.red?'#ff6348':'#74ffdb',2)}
 radar(s,p,arr,headquarters,m);
 if(ui.mapOpen){largeMap.setTransform(3,0,0,3,0,0);radar(s,p,arr,headquarters,largeMap,true)}
}
return {draw,track,load,resize,focus,pan,world,screen,cam,miniPoint,icon};
})();
