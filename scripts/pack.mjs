import fs from 'node:fs';
import {musicFiles,staticFiles} from './static-files.mjs';
const assets={};
for(const file of staticFiles.filter(file=>!musicFiles.includes(file))){
 assets[file]=fs.readFileSync(file).toString('base64');
}
const code=fs.readFileSync('worker/index.js','utf8')+'\nconst assets='+JSON.stringify(assets)+';\n'+
 'const musicFiles='+JSON.stringify(musicFiles)+';\n'+`
export default {fetch(req,env){
 const path=new URL(req.url).pathname.slice(1);
 if (['GET','HEAD'].includes(req.method)&&musicFiles.includes(path)) {
  return Response.redirect('https://rally-and-ruin.invict.workers.dev/'+path,307);
 }
 return serve(req,env,path=>{
 if (!Object.hasOwn(assets,path))return null;
 const s=atob(assets[path]),bytes=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
 return {bytes,ext:path.split('.').pop()};
})}}`;
fs.writeFileSync('dist/server/index.js',code);
