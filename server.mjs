// Start on the local network with Node.js 22.13 or newer. No packages required.
import http from 'node:http';
import fs from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {serve} from './worker/index.js';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
export function database(){
 const sql=new DatabaseSync(':memory:');
 sql.exec(fs.readFileSync('drizzle/0000_lobbies.sql','utf8'));
 return {prepare(query){
 const stmt=sql.prepare(query);let args=[];
 return {bind(...values){args=values;return this},first(){return stmt.get(...args)},run(){return {meta:stmt.run(...args)}},all(){return {results:stmt.all(...args)}}};
 }};
}
const files=new Set(['index.html','simulation.js','render.js','client.js','audio.js','explosions.js','style.css',...fs.readdirSync('assets').map(n=>'assets/'+n)]);
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const env={DB:database()};
 const arg=(key,fallback)=>process.argv.includes(key)?process.argv[process.argv.indexOf(key)+1]:fallback;
 const port=Number(arg('--port',process.env.PORT||8080));
 http.createServer(async(req,res)=>{
 try{
 let body='';for await(const chunk of req){body+=chunk;if(body.length>12000){res.writeHead(413);res.end();return}}
 const request=new Request('http://localhost'+req.url,{method:req.method,headers:req.headers,body:body||undefined});
 const out=await serve(request,env,f=>files.has(f)?{ext:f.split('.').pop(),bytes:fs.readFileSync(f)}:null);
 res.writeHead(out.status,Object.fromEntries(out.headers));res.end(Buffer.from(await out.arrayBuffer()));
 }catch{res.writeHead(500);res.end('Unexpected server error')}
 }).listen(port,arg('--host','0.0.0.0'),()=>console.log('Rally & Ruin is running at http://localhost:'+port));
}
