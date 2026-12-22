// Network first for HTML so an installed editor gets the latest working UI.
// Never cache private photos, user settings, API calls or cross-origin responses.
const base = self.registration.scope;
const key = 'filmlook-studio-' + base + '-';
const cacheName = key + 'BUILD_REVISION';
const page = new URL('./index.html',base).href;
const assets = ['enoden.jpg','PretendardVariable.woff2','favicon.svg','manifest.webmanifest',
  'icon192.png','icon512.png','ko.vtt','zh-Hans.vtt','ja.vtt','en.vtt']
  .map(path=>new URL(path,base).href);
self.addEventListener('install',e=>e.waitUntil((async()=>{
  const cache=await caches.open(cacheName);
  await cache.addAll([page,...assets].map(url=>new Request(url,{cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const name of await caches.keys())if(name.startsWith(key)&&name!==cacheName)await caches.delete(name);
  await self.clients.claim();
})()));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  url.search='';
  const navigation=e.request.mode==='navigate' && [base,page].includes(url.href);
  if(!navigation&&!assets.includes(e.request.url))return;
  e.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    if(!navigation)return (await cache.match(e.request)) || fetch(e.request);
    try{
      const res=await fetch(e.request);
      if(res.ok)return res;
      return (await cache.match(page)) || res;
    }catch(err){
      const saved=await cache.match(page);
      if(saved)return saved;
      throw err;
    }
  })());
});
