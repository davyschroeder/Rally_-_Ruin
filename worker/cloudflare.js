import {serve} from './index.js';
import {staticFiles} from '../scripts/static-files.mjs';

// Wrangler normally ships the static assets with the Worker. A release-only
// deployment can instead bind a fixed, public commit. Never proxy arbitrary
// files, query strings, cookies or headers from visitors to the origin.
const mime={
 html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',
 css:'text/css; charset=utf-8',ttf:'font/ttf',webp:'image/webp',txt:'text/plain; charset=utf-8'
};
export default {
 async fetch(request,env){
  const path=new URL(request.url).pathname;
  const file=path==='/'?'index.html':path.slice(1);
  if(!['GET','HEAD'].includes(request.method)||!staticFiles.includes(file)||!/^[a-f0-9]{40}$/.test(env.RELEASE_COMMIT||'')){
   return serve(request,env,()=>null)
  }
  const url='https://raw.githubusercontent.com/davyschroeder/Rally_-_Ruin/'+env.RELEASE_COMMIT+'/'+file;
  const result=await fetch(url,{redirect:'error',cf:{cacheEverything:true,cacheTtlByStatus:{'200-299':86400,'400-599':-1}}});
  if(!result.ok)return new Response('Game files unavailable. Please try again shortly.',{status:503,headers:{'Retry-After':'15'}});
  return new Response(request.method==='HEAD'?null:result.body,{headers:{
   'Content-Type':mime[file.split('.').pop()],'X-Content-Type-Options':'nosniff',
   'Cache-Control':file.startsWith('assets/')?'public,max-age=3600':'no-cache',
   'Referrer-Policy':'same-origin'
  }})
 }
};
