import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {database} from '../server.mjs';
import worker from '../worker/cloudflare.js';
import {staticFiles} from '../scripts/static-files.mjs';

test('public assets include the game and exclude server files',async()=>{
 const config=JSON.parse(fs.readFileSync('wrangler.example.jsonc'));
 assert.equal(config.d1_databases[0].binding,'DB');
 assert.ok(fs.existsSync(config.d1_databases[0].migrations_dir+'/0000_lobbies.sql'));
 const html=fs.readFileSync('index.html','utf8');
 for(const [,file] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g))assert.ok(staticFiles.includes(file),file);
 assert.ok(staticFiles.includes('training.js'));
 assert.ok(staticFiles.includes('assets/tactical-reset.mp3'));
 for(const file of staticFiles){
  assert.match(file,/^(index\.html|style\.css|[a-z]+\.js|assets\/[\w.-]+\.(?:webp|ttf|txt|js|mp3))$/);
  assert.ok(fs.existsSync(file));
 }
 for(const path of ['/worker/index.js','/drizzle/0000_lobbies.sql','/wrangler.jsonc','/server.mjs']){
  const r=await worker.fetch(new Request('https://example.test'+path),{});
  assert.equal(r.status,404)
 }
});

test('Cloudflare Worker room API recovers orders and keeps a second match isolated',async()=>{
 const env={DB:database()};
 const call=async(data,status=200)=>{
  const req=new Request('https://example.test/api/room',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const res=await worker.fetch(req,env);
  assert.equal(res.status,status);
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  return res.json()
 };
 const host=await call({op:'host',name:'Amber'}),other=await call({op:'host',name:'Blue'});
 const code=host.code;
 assert.notEqual(code,other.code);
 const guest=await call({op:'join',code,name:'Raven'});
 await call({op:'launch',code,token:host.token});
 const sync={op:'sync',code,token:guest.token};
 const order={nonce:'first',c:{cmd:'research',k:'plates'}};
 await call({...sync,pending:[order]});
 const replay=await call({...sync,pending:[order],after:0});
 assert.equal(replay.p,1);
 assert.equal(replay.events.length,1);
 assert.deepEqual(replay.events[0].slice(2),[1,order.c]);
 assert.deepEqual((await call({...sync,after:replay.events[0][0]})).events,[]);
 await call({...sync,code:other.code},403);
 assert.equal((await call({...sync,code:other.code,token:other.token})).players.length,1)
});

test('release hosting fetches only game files from a fixed public revision',async t=>{
 const env={RELEASE_COMMIT:'a'.repeat(40)},fetched=[];
 t.mock.method(globalThis,'fetch',async (url,options)=>{
  fetched.push(url);
  assert.equal(options.headers,undefined);
  return new Response('game')
 });
 const fetchPath=path=>worker.fetch(new Request('https://example.test'+path),env);
 for(const path of ['/worker/index.js','/README.md','/server.mjs','/wrangler.jsonc'])assert.equal((await fetchPath(path)).status,404);
 assert.equal(fetched.length,0);
 const index=await fetchPath('/?test=123');
 assert.match(index.headers.get('Content-Type'),/^text\/html/);
 assert.equal(await index.text(),'game');
 assert.equal(fetched[0],'https://raw.githubusercontent.com/davyschroeder/Rally_-_Ruin/'+env.RELEASE_COMMIT+'/index.html');
 const script=await fetchPath('/client.js');
 assert.match(script.headers.get('Content-Type'),/javascript/);
 assert.equal((await fetchPath('/assets/front.webp')).headers.get('Content-Type'),'image/webp');
 assert.equal((await fetchPath('/assets/tactical-reset.mp3')).headers.get('Content-Type'),'audio/mpeg')
});
