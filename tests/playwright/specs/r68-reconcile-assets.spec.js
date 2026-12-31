const {test,expect}=require('@playwright/test');
const {createHash}=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
test('candidate worker replaces r69 and serves exact approved keyboard and Diary assets offline',async({page,context,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await context.route(url=>url.origin!==origin,route=>route.abort());
  await page.goto('/');
  const urls=['css/app.css','js/team/app-team-excel-ops.js','js/schedule/sched-shift-edit.js'].map(p=>'/'+p+'?v=6.39-r68').concat(['/css/work-premium.css?v=6.39-r69-diary-review','/js/session/app-work-diary.js?v=6.39-r69-diary-review']);
  await page.evaluate(async urls=>{
    const cache=await caches.open('manpower-v639-r69-diary-review');
    for(const url of urls) await cache.put(url,new Response('synthetic stale bytes'));
  },urls);
  await page.goto('/app.html');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const state=await page.evaluate(async()=>{
    const {port1,port2}=new MessageChannel();
    const p=new Promise(resolve=>{port1.onmessage=e=>resolve(e.data)});
    navigator.serviceWorker.controller.postMessage({type:'GET_VERSION'},[port2]);
    return {worker:await p,caches:await caches.keys()};
  });
  expect(state.worker.cache).toBe('manpower-v639-r69-speed-local2');
  expect(state.caches).not.toContain('manpower-v639-r69-diary-review');
  await context.setOffline(true);
  const hashes=await page.evaluate(async({urls,cacheName})=>{
    const cache=await caches.open(cacheName);
    const hash=async res=>{
      if(!res?.ok) return null;
      return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await res.arrayBuffer())),x=>x.toString(16).padStart(2,'0')).join('');
    };
    return Promise.all(urls.map(async url=>[await hash(await cache.match(url)),await hash(await fetch(url))]));
  },{urls,cacheName:state.worker.cache});
  const expected=urls.map(url=>createHash('sha256').update(fs.readFileSync(path.resolve(__dirname,'../../../'+url.slice(1).split('?')[0]))).digest('hex'));
  expect(hashes).toEqual(expected.map(digest=>[digest,digest]));
});
