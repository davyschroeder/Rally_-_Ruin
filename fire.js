// Combustion is visual only. All distances are in the same projected space
// as the hull, before camera scaling. The atlas is baked by scripts/fire.cpp.
globalThis.BattleFire=(()=>{
 const clamp=x=>Math.min(1,Math.max(0,x));
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 const fract=x=>x-Math.floor(x);
 const rand=n=>fract(Math.sin(n*132.91+17.83)*43758.5);
 const trails=new WeakMap();
 const smokes=e=>e.hp<e.max*.55;
 const vents={
  // Local exhaust/engine bay coordinates and size relative to a tank.
  tank:[-17,0,15,1],siege:[-17,0,15,1.02],rover:[-12,0,15,.74],
  rig:[-13,6,20,.81],hauler:[-10,-4,23,.88],wing:[-4,24,15,.84]
 };
 function vent(k,dir,id){
  const [u,v,h,size]=vents[k],side=id%2?-v:v,c=Math.cos(dir),s=Math.sin(dir);
  const scale=(k==='tank'||k==='siege'?121:104)/98;
  return {x:(u*c-side*s)*scale,y:((u*s+side*c)*.5-h*.86)*scale,size}
 }
 // Retain a short, visibility-filtered history for each engine. Smoke
 // already emitted stays in the world while a vehicle turns or accelerates.
 function record(e,t,point){
  if(!vents[e.k])return;
  if(!point||!smokes(e)){trails.delete(e);return}
  let path=trails.get(e);
  if(!path)trails.set(e,path=[]);
  const v=vent(e.k,(e.k==='wing'?e.aim??e.dir:e.dir)+Math.PI/4,e.id);
  path[t%24]={t,x:point.x+v.x,y:point.y+v.y}
 }
 function damage(hp){
  const smoke=smooth((.55-hp)/.36),heat=smooth((.33-hp)/.26);
  return {smoke,heat}
 }
 function cooling(age){
  // Let the destruction burst bloom first, then lose the open flame before
  // the last hot soot rises from the hull. Age is in simulation seconds.
  const hot=smooth(age/.38);
  return {heat:hot*(1-smooth((age-5)/16)),smoke:hot*(1-smooth((age-13)/21))}
 }
 let light;
 function glow(c,x,y,r,squash,alpha){
  if(!light){
   light=document.createElement('canvas');light.width=light.height=96;
   const ctx=light.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
   for(const [p,col] of [[0,'#ffb134'],[.18,'#ff7117c9'],[.46,'#ff410963'],[1,'#ff2a0000']])g.addColorStop(p,col);
   ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
  }
  c.globalAlpha=clamp(alpha);c.drawImage(light,x-r,y-r*squash,2*r,2*r*squash)
 }
 // Rolling clouds have individual density and rotation. Their original
 // positions are interpolated between simulation ticks, never camera pixels.
 function plume(c,atlas,t,seed,size,smoke,heat,path,origin,fine){
  const life=1.45+.56*smoke,period=fine ? .132 : .22;
  const wind=17+4*Math.sin(t*.87)+2*Math.sin(t*1.41);
  const start=t+rand(seed)*2;
  for(let i=0;i<Math.ceil(life/period);i++){
   const index=Math.floor(start/period)-i;
   const age=start-index*period,u=age/life;
   if(u>=1)break;
   const n=seed*61+index,h=rand(n);
   let dx=0,dy=0;
   if(path){
    const tick=(t-age)*1000/Rules.tick,it=Math.floor(tick),a=path[(it+24)%24],b=path[(it+25)%24];
    if(!a||a.t!==it)continue;
    const f=b?.t===it+1?tick-it:0;
    dx=a.x-origin.x+((b?.x??a.x)-a.x)*f;
    dy=a.y-origin.y+((b?.y??a.y)-a.y)*f
   }
   const drift=wind*age*(.28+u*.88);
   const roll=3.5*Math.sin(t*3-5*u+seed)+7*(h-.5);
   const x=dx+(drift+roll*(.3+1.6*u))*size;
   const y=dy-(4+heat*7+u*(59+heat*33+21*rand(n+78))*(1.22-.22*u))*size;
   const r=(7+9*heat+u*(21+h*12))*size*(.84+.24*rand(n+14));
   c.save();c.translate(x,y);c.rotate(n*2.39+age*(h-.5)*1.6);
   c.globalAlpha=smoke*smooth(age/.16)*(1-smooth((u-.35)/.65))*(.44+.37*rand(n+21))*(fine?1:1.26);
   const col=smoke<.18+.26*rand(n+17)?6:Math.floor(6*rand(n+34));
   c.drawImage(atlas,96*col,1088,96,96,-r,-r,r*2,r*2);c.restore()
  }
 }
 function tongue(c,atlas,frame,x,y,h,lean,flip,alpha){
  const f=Math.floor(frame)%72,w=h*.84;
  c.save();c.translate(x,y);c.transform(flip,0,-lean,1,0,0);
  c.globalAlpha=clamp(alpha);
  c.drawImage(atlas,(f%9)*96,Math.floor(f/9)*136,96,136,-w*.5,-h*1.09,w,h*1.193);
  c.restore()
 }
 function burn(c,atlas,t,seed,size,state,fine,wind=0,path=null,origin=null){
  const {smoke,heat}=state;
  if(smoke<=0)return;
  c.save();
  plume(c,atlas,t,seed,size,smoke,heat,path,origin,fine);
  if(heat>.001){
   const phase=seed*4.014,rate=32+8*rand(seed+56);
   const pulse=1+.1*Math.sin(t*9+phase)+.064*Math.sin(t*22.2-phase)+.038*Math.sin(t*37+seed);
   const lean=wind+.12+.064*Math.sin(t*3.5+seed)+.04*Math.sin(t*8.6);
   const height=(13+heat*31)*size*pulse;
   c.globalCompositeOperation='lighter';
   glow(c,0,1,size*39,.43,heat*pulse*.67);
   glow(c,lean*height*.3,-height*.29,size*26,.96,heat*pulse*.5);
   c.globalCompositeOperation='source-over';
   const frame=t*rate+rand(seed)*72;
   if(fine&&heat>.3)tongue(c,atlas,frame*.87+33,-8*size,-1, height*.69,lean+.08,-1,heat*.91);
   tongue(c,atlas,frame,0,0,height,lean,seed%2?1:-1,smooth(heat*2.1));
   if(heat>.56)tongue(c,atlas,frame*1.14+11,8*size,2,height*.58,lean-.15,1,(heat-.56)*2.1);
   c.globalCompositeOperation='lighter';
   glow(c,0,-3*size,16*size,.75,.47*heat*pulse);
   // Occasional incandescent flakes follow the updraft, then cool.
   if(fine)for(let i=0;i<6;i++){
    const clock=t*(.84+.32*rand(seed+i))+i*.381+phase;
    const a=fract(clock),key=seed*37+i*7+Math.floor(clock);
    if(rand(key)>.77*heat)continue;
    const side=rand(key+1)-.5;
    const y=-(a*(46+56*rand(key+4))+7)*size;
    const x=(side*(8+29*a)+Math.sin(a*7+i)*3)*size-y*(lean+.09*a);
    c.globalAlpha=heat*(1-a)*.96;
    c.lineWidth=.65+rand(key+6)*.65;c.strokeStyle=a<.38?'#ffcd63':'#ff6119';
    c.beginPath();c.moveTo(x,y);c.lineTo(x-lean*2,y+size*(1+2*rand(key+9)));c.stroke()
   }
  }
  c.restore()
 }
 function vehicle(c,atlas,e,dir,t,point,fine,state){
  const v=vent(e.k,dir,e.id),path=trails.get(e);
  const wind=e.moving?-Math.cos(dir)*Math.min(.48,(e.speed||0)*.05):0;
  c.save();c.translate(v.x,v.y);
  burn(c,atlas,t,e.id,v.size,state,fine,wind,path,{x:point.x+v.x,y:point.y+v.y});
  c.restore();
  return state.heat*v.size
 }
 function spill(c,heat,t,seed,r){
  if(heat<=.01)return;
  c.save();c.globalCompositeOperation='lighter';
  glow(c,0,2,r,.48,heat*(.22+.042*Math.sin(t*14+seed)+.033*Math.sin(t*24+seed*3)));
  c.restore()
 }
 function screen(c,atlas,e,t){
  // The short-lived white defensive screen must be distinct from engine soot.
  c.save();
  for(let i=0;i<10;i++){
   const u=fract(t*.48+i*.1+rand(e.id));
   const x=Math.cos(i*8)*26+u*28,y=Math.sin(i*8)*10-u*43,r=19+u*27;
   c.globalAlpha=.72*smooth(u*10)*(1-u);
   c.drawImage(atlas,(i%3?7:6)*96,1088,96,96,x-r,y-r,2*r,2*r)
  }
  c.restore()
 }
 return {smokes,record,vent,damage,cooling,burn,vehicle,spill,screen}
})();
