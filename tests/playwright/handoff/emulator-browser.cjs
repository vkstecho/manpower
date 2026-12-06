// Manual authenticated QA. No HTTP server, app credentials or persisted browser profiles.
'use strict';
const fs = require('node:fs/promises');
const path = require('node:path');
const {chromium} = require('@playwright/test');
const dist = path.resolve(__dirname, '../../../dist');
const origin = 'http://127.0.0.1:4179';
const project = 'demo-manpower-612';
const sdk = 'https://www.gstatic.com/firebasejs/10.12.0/';
const modules = new Set(['firebase-app.js','firebase-auth.js','firebase-database.js','firebase-functions.js']);
const endpoints = {auth:9099,database:9000,functions:5001};
const types = {'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json',
  '.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.ico':'image/x-icon','.xlsx':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
async function main(){
  if(process.env.GCLOUD_PROJECT!==project || !process.env.MP_SDK_CACHE)throw Error('Set the demo project and pinned SDK cache.');
  const services = await (await fetch('http://127.0.0.1:4400/emulators',{redirect:'error',signal:AbortSignal.timeout(5000)})).json();
  for(const [name,port] of Object.entries(endpoints)){
    if(services[name]?.port!==port || !['127.0.0.1','localhost','::1'].includes(services[name]?.host))
      throw Error('Missing local emulator: '+name);
  }
  await fs.access(path.join(dist,'app.html'));
  const libraries=new Map();
  for(const name of modules)libraries.set(sdk+name,await fs.readFile(path.join(process.env.MP_SDK_CACHE,name)));
  const config={apiKey:'demo-key',authDomain:'localhost',databaseURL:'https://demo-manpower-612-default-rtdb.firebaseio.com',
    projectId:project,storageBucket:'demo-manpower-612.invalid',messagingSenderId:'100',appId:'1:100:web:demo'};
  const browser=await chromium.launch({headless:false,executablePath:process.env.MP_CHROMIUM_PATH || undefined,
    args:['--disable-background-networking','--disable-quic','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});
  try{
    const context=await browser.newContext({serviceWorkers:'block',acceptDownloads:false});
    await context.routeWebSocket('**/*',ws=>{
      const u=new URL(ws.url());
      if(u.origin==='ws://127.0.0.1:9000')ws.connectToServer();
      else ws.close({code:1008,reason:'Local database only'});
    });
    await context.route('**/*',async route=>{
      const request=route.request(),u=new URL(request.url());
      if(request.method()==='GET' && libraries.has(u.href))
        return route.fulfill({contentType:'text/javascript',headers:{'Access-Control-Allow-Origin':'*'},body:libraries.get(u.href)});
      if(u.origin===origin){
        if(request.method()!=='GET')return route.abort();
        if(u.pathname==='/js/config/firebase.local.js')return route.fulfill({contentType:'text/javascript',
          body:'window.MP_FIREBASE_EMULATORS=true;window.MP_FIREBASE_CONFIG='+JSON.stringify(config)+';'});
        const file=path.resolve(dist,'.'+decodeURIComponent(u.pathname==='/'?'/app.html':u.pathname));
        if(!file.startsWith(dist+path.sep) || u.pathname==='/sw.js')return route.abort();
        try{return await route.fulfill({contentType:types[path.extname(file)]||'application/octet-stream',body:await fs.readFile(file)});}
        catch{return route.fulfill({status:404,body:''});}
      }
      if(u.origin==='http://127.0.0.1:9099' || u.origin==='http://127.0.0.1:9000')return route.continue();
      if(u.origin==='http://127.0.0.1:5001' && /^\/demo-manpower-612\/(asia-southeast1|us-central1)\/[A-Za-z0-9_]+$/.test(u.pathname) &&
         !/\/(managePushDevice|createPaymentPageIntent|manageRazorpayCheckout)$/.test(u.pathname))return route.continue();
      return route.abort('blockedbyclient');
    });
    const page=await context.newPage();
    await page.goto(origin+'/app.html');
    await page.waitForFunction(()=>window._fbReady && window._fbAuth?.emulatorConfig && window._fbAuth.app.options.projectId==='demo-manpower-612',null,{timeout:20000});
    console.log('Local Auth, RTDB and Functions only. Close the browser when finished.');
    await new Promise(resolve=>browser.once('disconnected',resolve));
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
