// Isometric impact compositor. World units are converted to pixels by the caller.
// The same painter runs in the field and the Graphics preview.
globalThis.Explosions = (() => {
 const ranks=['Rookie','Veteran','Elite','Ace'];
 const profiles=[
  {radius:24,life:1.04,sparks:9,fragments:3,puffs:5,echoes:0},
  {radius:34,life:1.29,sparks:15,fragments:5,puffs:7,echoes:0},
  {radius:45,life:1.58,sparks:23,fragments:8,puffs:10,echoes:1},
  {radius:58,life:1.93,sparks:34,fragments:12,puffs:13,echoes:2}
 ];
 const unit=v=>Math.min(1,Math.max(0,v));
 const rand=n=>{const a=Math.sin(n*12.98+57.34)*43758.5;return a-Math.floor(a)};
 const textures=new Map();
 function sprite(kind) {
  if(textures.has(kind))return textures.get(kind);
  const surface=document.createElement('canvas');
  surface.width=surface.height=144;
  const c=surface.getContext('2d');
  // Break the edge up into overlapping lobes. Keep the lower side backlit.
  const stops={
   flame:['#fffdd9','#ffd559','#ff7010e6','#e8300077','#8d110000'],
   glow:['#fffede','#ffdc78dd','#ff911443','#ff6c051b','#ff520000'],
   dust:['#dbb070bb','#bb8d58a8','#a77c5377','#98694a4f','#ab967000'],
   smoke:['#28211fff','#423833ec','#594f47c6','#695d5385','#82736a00'],
   ash:['#241e1ad4','#2c2722be','#3d363391','#55493a44','#65575000']
  }[kind];
  const clouds=kind==='glow'?1:37;
  for(let i=0;i<clouds;i++){
   const a=2.4*i,r=i===0?0:Math.sqrt(rand(i+212))*39;
   const x=72+r*Math.cos(a),y=72+r*Math.sin(a);
   const radius=i===0?70:15+rand(98+i)*17;
   const grad=c.createRadialGradient(x-.13*radius,y-.16*radius,0,x,y,radius);
   stops.forEach((v,j)=>grad.addColorStop([0,.21,.53,.76,1][j],v));
   c.globalAlpha=i===0?1:.32+rand(i)*.45;
   c.fillStyle=grad;c.fillRect(x-radius,y-radius,2*radius,2*radius)
  }
  textures.set(kind,surface);return surface;
 }
 function paint(c,x,y,age,rank,scale=1,seed=1) {
  const spec=profiles[rank]||profiles[0];
  const u=age/spec.life;
  if(u<0||u>=1||scale<=0)return;
  const r=spec.radius*scale;
  c.save();
  c.translate(x,y);
  function puff(kind,px,py,size,opacity,stretch=1) {
   if(opacity<.003||size<=0)return;
   c.globalAlpha=unit(opacity);
   c.drawImage(sprite(kind),px-size,py-size*stretch,size*2,size*2*stretch)
  }
  // Diffuse ground flash and a dust ring foreshortened along the depth axis.
  const spread=1-Math.pow(1-unit(u*1.95),3);
  puff('ash',0,2,r*(.58+spread*.9),.67*(1-u),.48);
  c.globalCompositeOperation='lighter';
  puff('glow',0,1,r*(1.55+spread),Math.exp(-u*12),.51);
  c.globalCompositeOperation='source-over';
  const ripple=r*(.25+1.52*spread);
  if(u<.44){
   c.lineWidth=r*(.028+.047*u);
   c.strokeStyle='#ffebae';c.globalAlpha=.55*unit(1-u/.44)**2;
   c.beginPath();c.ellipse(0,0,ripple,ripple*.49,0,0,Math.PI*2);c.stroke()
  }
  for(let i=0;i<spec.puffs*2;i++){
   const a=i*2.39+seed,dd=ripple*(.74+.28*rand(seed+i));
   puff('dust',Math.sin(a)*dd,Math.cos(a)*dd*.49-r*u*.17,r*(.17+.59*u),unit(1-u*1.68)*.7,.64)
  }
  // Smoke rolls up behind the hot core. Every puff has an independent phase.
  for(let i=0;i<spec.puffs;i++){
   const q=rand(i+seed*3),a=i*2.4+seed;
   const w=unit(u-q*.115);
   const h=r*(.35+q*.5)*Math.sqrt(w*2.35);
   const px=(Math.cos(a)*(.27+.66*spread)*q+.44*w*w)*r;
   const py=-(.13+(1.05+q*1.24)*w+Math.sin(a)*q*.52)*r;
   puff(i%3?'smoke':'ash',px,py,h,unit(w*9)*unit((1-w-q*.115)*1.6))
  }
  // Stagger the secondary bursts for the top two ranks.
  for(let j=0;j<=spec.echoes;j++){
   const w=u-j*.095;if(w<0||w>.48)continue;
   const x0=j===0?0:(j===1?-.61:.69)*r,y0=-r*(.18+(j===2 ? .59 : 0)+w*.67);
   const rad=r*(j===0?1:.55)*(.48+.69*Math.sin(Math.PI*unit(w*2.8)));
   c.globalCompositeOperation='lighter';
   puff('glow',x0,y0,rad*2.3,1-w*2.65);
   c.globalCompositeOperation='source-over';
   for(let i=0;i<7;i++){
    const a=2.4*i+seed,offset=rad*(i/9)*unit(w*9);
    puff('flame',x0+Math.cos(a)*offset,y0+Math.sin(a)*offset*.72,rad*(.59+rand(i+seed)*.35),unit(1-w*(2.3+rand(i)*2))**1.25)
   }
   c.globalCompositeOperation='lighter';
   puff('glow',x0,y0,rad*.92,1-w*4.4);
   c.globalCompositeOperation='source-over'
  }
  // Ejected fragments follow arcs, then lose energy when they reach the ground.
  for(let i=0;i<spec.sparks+spec.fragments;i++){
   const chip=i<spec.fragments,t=u/(.36+.56*rand(seed+2*i));
   if(t>1)continue;
   const a=2.399*i+seed,speed=(.57+rand(i+48)*1.43)*r;
   const vx=Math.cos(a)*speed,vy=Math.sin(a)*speed*.54;
   const h=(.3+1.15*rand(i+27))*r;
   const dx=vx*t,dy=vy*t-h*4*t*(1-t);
   c.globalAlpha=unit((1-t)*2.1);
   c.beginPath();c.moveTo(dx,dy);
   const tail=Math.max(0,t-(chip ? .024 : .065));
   c.lineTo(vx*tail,vy*tail-4*h*tail*(1-tail));
   c.lineWidth=Math.max(.82,r*(chip ? .063 : .028));
   c.strokeStyle=chip?'#38261c':i%3?'#ffb22a':'#fff3b7';c.stroke();
   if(!chip)puff('glow',dx,dy,r*.095,(1-t)*.83)
  }
  c.restore()
 }
 return {ranks,profiles,paint};
})();

