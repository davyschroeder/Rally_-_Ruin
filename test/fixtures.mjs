import '../simulation.js';

// Scenario fixtures for tests that exercise midgame behavior independently
// of the full construction and production cycle.
export function add(s,p,k,x,y){
 const hp=Rules.types[k].hp,v=s.ps[p];
 const unit={id:s.seq++,p,k,x:x??v.x+270,y:y??v.y-220,hp,max:hp,build:0,queue:[],dir:0,cd:0,level:0,kills:0};
 if(Rules.B[k])for(const a of Rules.square(Rules.snap(unit,k),Rules.span(k)))s.foundations.push({...a,p});
 s.es.push(unit);return unit
}
export function developed(options){
 const s=Rules.init(options),v=s.ps[0];
 for(const [k,i,j] of [['plant',0,1],['depot',-1,1],['barracks',1,0],['factory',0,-1],['lab',-1,0]]){
  const at=Rules.plot(v,i*4,j*4);add(s,0,k,at.x,at.y)
 }
 for(const [i,k] of ['tank','tank','rover','lancer','team','team','team'].entries()){
  add(s,0,k,v.x+260+i%4*80,v.y-215-Math.floor(i/4)*92)
 }
 return s
}
