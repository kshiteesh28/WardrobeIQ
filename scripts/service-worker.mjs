import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
async function walk(dir){const result=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=join(dir,e.name);result.push(...(e.isDirectory()?await walk(p):[p]))}return result}
const files=(await walk('dist')).filter(p=>!p.endsWith('/sw.js'));
const hash=createHash('sha256');for(const p of files.sort())hash.update(await readFile(p));
const lazy=files.filter(p=>/vision\.worker|cutout\.worker|ort-wasm|onnxruntime/i.test(p));
const assets=files.filter(p=>!lazy.includes(p)).map(p=>'./'+p.replace(/^dist\//,''));
const lazyAssets=lazy.map(p=>'./'+p.replace(/^dist\//,''));
const code=`const CACHE='wardrobeiq-${hash.digest('hex').slice(0,12)}';
const ASSETS=${JSON.stringify(['./',...assets])};
const LAZY=${JSON.stringify(lazyAssets)};
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('wardrobeiq-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',event=>{
 if(event.request.method!=='GET')return;
 const url=new URL(event.request.url),scope=new URL(self.registration.scope);
 if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
 if(event.request.mode==='navigate'){event.respondWith(fetch(event.request).catch(()=>caches.open(CACHE).then(cache=>cache.match(new URL('./',scope).href,{ignoreVary:true}))));return}
 if(LAZY.some(path=>new URL(path,scope).href===url.href)){event.respondWith(caches.open(CACHE).then(async cache=>{const cached=await cache.match(event.request);if(cached)return cached;const response=await fetch(event.request);if(response.ok)await cache.put(event.request,response.clone());return response}));return}
 if(ASSETS.some(path=>new URL(path,scope).href===url.href))event.respondWith(caches.open(CACHE).then(cache=>cache.match(url.href,{ignoreVary:true})).then(cached=>cached||fetch(event.request)));
});`;
await writeFile('dist/sw.js',code);
console.log('Precache generated for',assets.length,'public assets');
