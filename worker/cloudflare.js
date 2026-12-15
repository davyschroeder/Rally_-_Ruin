import {serve} from './index.js';
import {staticFiles} from '../scripts/static-files.mjs';

// Wrangler normally ships the static assets with the Worker. A release-only
// deployment can instead bind a fixed, public commit. Never proxy arbitrary
// files, query strings or cookies from visitors to the origin.
const mime={
 html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',
 css:'text/css; charset=utf-8',ttf:'font/ttf',webp:'image/webp',mp3:'audio/mpeg',txt:'text/plain; charset=utf-8'
};
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  const file=path==='/'?'index.html':path.slice(1);
  if(!['GET','HEAD'].includes(request.method)||!staticFiles.includes(file)||!/^[a-f0-9]{40}$/.test(env.RELEASE_COMMIT||'')){
   return serve(request,env,()=>null)
  }
  const url='https://raw.githubusercontent.com/davyschroeder/Rally_-_Ruin/'+env.RELEASE_COMMIT+'/'+file;
  const ext=file.split('.').pop();
  const range=request.method==='GET'&&ext==='mp3'?request.headers.get('Range'):null;
  const headers=/^bytes=(?:[0-9]+-[0-9]*|-[0-9]+)$/.test(range||'')?{Range:range}:undefined;
  const result=await fetch(url,{headers,redirect:'error',cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':86400,'400-599':-1}}});
  if(!result.ok&&result.status!==416)return new Response('Game files unavailable. Please try again shortly.',{status:503,headers:{'Retry-After':'15'}});
  const responseHeaders=new Headers({
   'Content-Type':mime[ext],'X-Content-Type-Options':'nosniff',
   'Cache-Control':file.startsWith('assets/')?'public,max-age=3600':'no-cache',
   'Referrer-Policy':'same-origin'
  });
  for(const name of ['Accept-Ranges','Content-Range','Content-Length']){
   const value=result.headers.get(name);
   if(value!==null&&(name!=='Content-Length'||result.status!==416))responseHeaders.set(name,value);
  }
  return new Response(request.method==='HEAD'||result.status===416?null:result.body,{status:result.status,headers:responseHeaders})
 }
};
