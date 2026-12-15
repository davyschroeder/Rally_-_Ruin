import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {staticFiles} from './static-files.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const dir='dist/cloudflare';
fs.rmSync(dir,{recursive:true,force:true});
fs.mkdirSync(dir+'/assets',{recursive:true});
for(const file of staticFiles)fs.copyFileSync(file,dir+'/'+file);
// Keep Wrangler's assigned D1 database ID on subsequent releases.
if(!fs.existsSync('wrangler.jsonc'))fs.copyFileSync('wrangler.example.jsonc','wrangler.jsonc');
console.log('Cloudflare static assets ready in '+dir);
