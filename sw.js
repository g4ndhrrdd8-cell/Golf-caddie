'use strict';
// One atomic app document: script versions cannot be mixed across cached files.
const CACHE='golf-caddie-v21-atomic-1',ROOT='./index.html',ASSETS=[ROOT,'./manifest.webmanifest','./icon-192.png','./icon-512.png'];
self.addEventListener('install',e=>e.waitUntil((async()=>{let c=await caches.open(CACHE);await c.addAll(ASSETS.map(a=>new Request(a,{cache:'reload'})));await self.skipWaiting()})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(let k of await caches.keys())if(k.startsWith('golf-caddie-')&&k!==CACHE)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{let u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;if(e.request.mode==='navigate'){e.respondWith((async()=>{let c=await caches.open(CACHE);try{let r=await fetch(e.request,{cache:'no-store'});if(!r.ok)throw Error('HTTP '+r.status);let text=await r.clone().text();if(text.includes('data-build="21-atomic"'))await c.put(ROOT,r.clone());return r}catch(err){return await c.match(ROOT)||Response.error()}})());}else e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)));});
