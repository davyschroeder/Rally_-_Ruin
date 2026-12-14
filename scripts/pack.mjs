import fs from 'node:fs';
const assets={};
for(const file of ['index.html','style.css','client.js','audio.js','explosions.js','simulation.js','render.js',...fs.readdirSync('assets').map(f=>'assets/'+f)]){
 assets[file]=fs.readFileSync(file).toString('base64');
}
const code=fs.readFileSync('worker/index.js','utf8')+'\nconst assets='+JSON.stringify(assets)+';\n'+`
export default {fetch(req,env){return serve(req,env,path=>{
 if (!Object.hasOwn(assets,path))return null;
 const s=atob(assets[path]),bytes=new Uint8Array(s.length);
 for(let i=0;i<s.length;i++)bytes[i]=s.charCodeAt(i);
 return {bytes,ext:path.split('.').pop()};
})}}`;
fs.writeFileSync('dist/server/index.js',code);
