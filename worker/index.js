// The server owns room membership, player identity and the ordered command log.
// Simulation runs locally at ten steps per second. Clients advance only after
// reading all orders through the corresponding server frame.
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code5=()=>Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>alphabet[n%32]).join('');
const response=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
const error=(message,status=400)=>response({error:message},status);
const stamp="CAST((julianday('now')-2440587.5)*86400000 AS INTEGER)";
const commands=new Set(['ping','support','train','concrete','build','cancel','research','abort','sell','rally','surrender','stop','move','unqueue','threshold','auto','fire','unitrepair','patrol','area','escort','upgrade','gate','repeat','reinforce']);
function sanitize(c){
 if(!c||!commands.has(c.cmd))return null;
 const a={cmd:c.cmd};
 if(typeof c.k==='string'&&/^[a-z]{1,14}$/.test(c.k))a.k=c.k;
 for(const key of ['value','id','target','ore','x','y','x2','y2'])if(Number.isFinite(c[key]))a[key]=Math.round(c[key]);
 if(c.attack)a.attack=true;
 if(Number.isInteger(c.formation)&&c.formation>=0&&c.formation<5)a.formation=c.formation;
 if(c.cmd==='patrol'&&Array.isArray(c.points))a.points=c.points.slice(0,6)
  .filter(q=>Number.isFinite(q?.x)&&Number.isFinite(q?.y)).map(q=>({x:Math.round(q.x),y:Math.round(q.y)}));
 if(Array.isArray(c.ids))a.ids=c.ids.filter(Number.isSafeInteger).slice(0,64);
 return a;
}
async function rooms(req,db){
 if(req.method!=='POST'||!req.headers.get('Content-Type')?.startsWith('application/json'))return error('Expected a JSON request.',405);
 const text=await req.text();if(text.length>10000)return error('Order too large.');
 let body;try{body=JSON.parse(text)}catch{return error('Invalid request.')}
 if(!body||typeof body!=='object')return error('Invalid request.');
 const {op,code,token}=body,now=Date.now();
 const makePlayer=()=>({
 name:String(body.name||'Commander').replace(/[^a-zA-Z0-9 _-]/g,'').trim().slice(0,16)||'Commander',
 f:[0,1,2].includes(body.f)?body.f:0,token:crypto.randomUUID()
 });
 const publicRoster=ps=>ps.map(({name,f})=>({name,f}));
 // Room settings stay on the host seat in the existing roster JSON. Guests
 // cannot change them, and older free-for-all rooms retain their defaults.
 const settings=ps=>ps[0].coop?{coop:true,bots:ps[0].bots,difficulty:ps[0].difficulty}:{coop:false};
 const q=(sql,...args)=>db.prepare(sql).bind(...args);
 const ttl=1000*60*60*6;
 if(op==='host'){
 await q('DELETE FROM rooms WHERE born<?',now-ttl).run();
 await q('DELETE FROM orders WHERE code NOT IN (SELECT code FROM rooms)').run();
 const ps=[makePlayer()],map=[0,1,2].includes(body.map)?body.map:0;
 if([6,7,8,9,10,11,12,13,14].includes(body.protocol))ps[0].protocol=body.protocol;
 if(body.coop===true)Object.assign(ps[0],{coop:true,bots:body.bots===1?1:2,difficulty:[0,1,2,3].includes(body.difficulty)?body.difficulty:1});
 for(let i=0;i<5;i++){
 const code=code5();
 if((await q('INSERT OR IGNORE INTO rooms VALUES(?,0,?,0,?,?)',code,now,map,JSON.stringify(ps)).run()).meta.changes)
 return response({code,token:ps[0].token,p:0,map,...settings(ps),players:publicRoster(ps)});
 }
 return error('Please try hosting again.');
 }
 if(typeof code!=='string'||!/^[A-Z0-9]{5}$/.test(code))return error('Enter a five-character room code.');
 for(let attempts=0;attempts<6;attempts++){
 const room=await q('SELECT * FROM rooms WHERE code=?',code).first();
 if(!room||now-room.born>ttl)return error('Room closed or expired.',404);
 const ps=JSON.parse(room.roster),p=ps.findIndex(x=>x.token===token);
 const update=async(start=room.start)=>!!(await q('UPDATE rooms SET roster=?,start=?,rev=rev+1 WHERE code=? AND rev=?',JSON.stringify(ps),start,code,room.rev).run()).meta.changes;
 if(op!=='leave'&&((body.protocol??5)!==(ps[0].protocol??5)||ps[0].coop&&!body.protocol))return error('Update Rally & Ruin and start a new room with the same game version.',409);
 if(op==='join'){
 if(room.start)return error('Match already in progress.');
 if(ps.length>=4)return error('All four seats are taken.');
 const seat=makePlayer();ps.push(seat);
 if(!await update())continue;
 return response({code,token:seat.token,p:ps.length-1,...settings(ps),players:publicRoster(ps),map:room.map});
 }
 if(p<0)return error('You have left this room.',403);
 if(op==='leave'&&!room.start){
 if(p===0){await q('DELETE FROM rooms WHERE code=? AND start=0',code).run()}
 else{ps.splice(p,1);if(!await update())continue}
 return response({left:true});
 }
 if(op==='launch'){
 if(p!==0||ps.length<2||room.start)return error('Only the host can start with 2–4 players.');
 if(!await update(now+1300))continue;
 return response({ok:true});
 }
 if(op!=='sync'&&op!=='leave')return error('Unknown action.');
 const common={...settings(ps),players:publicRoster(ps),map:room.map,p,start:room.start};
 if(!room.start)return response(common);
 const frame='MAX(1,CAST(('+stamp+'-'+Number(room.start)+')/100 AS INTEGER)+3)';
 const pending=op==='leave'?[{nonce:'quit',c:{cmd:'surrender'}}]:Array.isArray(body.pending)?body.pending.slice(0,8):[];
 for(const item of pending){
 const c=sanitize(item?.c);
 if(!c||typeof item.nonce!=='string'||!/^[a-zA-Z0-9-]{1,48}$/.test(item.nonce))return error('Invalid command.');
 await q('INSERT OR IGNORE INTO orders(code,frame,player,nonce,payload) VALUES(?, '+frame+', ?, ?, ?)',code,p,item.nonce,JSON.stringify(c)).run();
 }
 const time=await db.prepare('SELECT '+stamp+' AS time').first();
 const last=Number.isSafeInteger(body.after)?body.after:0;
 const {results}=await q('SELECT id,frame,player,payload FROM orders WHERE code=? AND id>? ORDER BY id LIMIT 256',code,last).all();
 const horizon=results.length===256?results.at(-1).frame-1:Math.floor((time.time-room.start)/100);
 return response({...common,horizon,events:results.map(o=>[o.id,o.frame,o.player,JSON.parse(o.payload)])});
 }
 return error('Room busy. Please retry.',409);
}
export async function serve(req,env,asset){
 const path=new URL(req.url).pathname;
 if(path==='/api/room')return rooms(req,env.DB);
 if(!['GET','HEAD'].includes(req.method))return error('Method not allowed.',405);
 const entry=asset(path==='/'?'index.html':path.slice(1));
 if(!entry)return new Response('Not found',{status:404});
 const mime={html:'text/html; charset=utf-8',js:'application/javascript',css:'text/css',ttf:'font/ttf',webp:'image/webp',mp3:'audio/mpeg',txt:'text/plain'}[entry.ext];
 return new Response(req.method==='HEAD'?null:entry.bytes,{headers:{'Content-Type':mime,'Cache-Control':path.startsWith('/assets/')?'public,max-age=86400':'no-cache','X-Content-Type-Options':'nosniff'}});
}
