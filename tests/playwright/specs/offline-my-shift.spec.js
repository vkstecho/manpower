const { test, expect } = require('@playwright/test');
test.use({ timezoneId:'Asia/Kolkata' });
test.describe.configure({mode:'parallel',timeout:20000});

const fixed = new Date('2026-12-17T09:30:00Z');
async function prepare(page,context,baseURL) {
  const origin=new URL(baseURL).origin;
  await context.route(url=>url.origin!==origin,route=>route.abort());
  await page.clock.setFixedTime(fixed);
  await page.goto('/app.html');
  await page.waitForFunction(()=>navigator.serviceWorker.controller&&window.MP_OFFLINE_MY_SHIFT);
  await page.evaluate(async()=>{
    await window.__sectionsReady;
    const session={authUid:'offline-fixture-verified',mobile:'+919999999912',role:'manager',status:'approved',
      empObjId:'own_2',companyId:'synthetic',managerUid:'offline-fixture-verified',rosterLinked:true};
    localStorage.setItem('mp_session',btoa(JSON.stringify(session)));
    localStorage.setItem('mp_device_uid',session.authUid);
    localStorage.setItem('mp_device_phone',session.mobile);
    localStorage.setItem('mp_device_id','synthetic-browser-id');
    localStorage.setItem('mp_device_verified_at',String(Date.now()-3000));
    localStorage.setItem('mp_int_ok','1');
    localStorage.setItem('mp_lang','en');
    const cache=await caches.open('mp-integrity');
    await cache.put('/integrity-token',new Response('1'));
    window._fbAuth={currentUser:{uid:session.authUid,phoneNumber:session.mobile,isAnonymous:false}};
    window.MP_OFFLINE_MY_SHIFT.verified({uid:session.authUid,phone:session.mobile,employee:session.empObjId,
      company:session.companyId,role:session.role});
    window.MP_OFFLINE_MY_SHIFT.capture(session.authUid,{
      employee:session.empObjId,status:'active',codes:['A','A2','G','B3'],
      schedules:{'2026_12':{own_2:{16:'A2',18:'A',19:'A'},other_3:{17:'B3'}}},
      overrides:{'own_2_2026-12-18':'G','own_2_2026-12-20':'L:personal','other_3_2026-12-19':'B3'},
      leaves:[{empObjId:'own_2',status:'approved',from:'2026-12-19',to:'2026-12-19',reason:'Never store reasons'}]
    });
    document.getElementById('loadingScreen').style.setProperty('display','none','important');
    document.getElementById('loginScreen').style.setProperty('display','none','important');
    document.getElementById('mainContent').style.display='block';
    document.getElementById('tab-myshift').classList.add('on');
    window.MP_OFFLINE_MY_SHIFT.mount(document.getElementById('myShiftContent'));
  });
  await expect(page.getByRole('button',{name:'Save My Shift on this private device'})).toBeVisible();
}
async function enable(page) {
  await page.getByRole('button',{name:'Save My Shift on this private device'}).click();
  await expect(page.getByText('Your offline copy is saved on this device.')).toBeVisible();
}
async function reopen(page,context) {
  await context.setOffline(true);
  const result=await page.reload();
  expect(result.ok()).toBe(true);
  expect(result.fromServiceWorker()).toBe(true);
  const frame=page.locator('#mp-offline-my-shift');
  await expect(frame.getByRole('heading',{name:'My Shift offline'})).toBeVisible();
  await expect(frame.getByText('Checking this device…')).toHaveCount(0);
  return frame;
}

test('offline own shifts are opt-in, encrypted and readable in isolation after a cached offline reopen',async({page,context,baseURL})=>{
  await prepare(page,context,baseURL);
  expect(await page.evaluate(()=>localStorage.getItem('mp_offline_my_shift_v1'))).toBeNull();
  await enable(page);
  const data=await page.evaluate(async()=>{
    const db=await new Promise((resolve,reject)=>{const req=indexedDB.open('mp-offline-my-shift');req.onsuccess=()=>resolve(req.result);req.onerror=reject;});
    const value=await new Promise((resolve,reject)=>{const req=db.transaction('own').objectStore('own').get('active');req.onsuccess=()=>resolve(req.result);req.onerror=reject;});
    db.close();
    return {fields:Object.keys(value).sort(),extractable:value.key.extractable,ciphertext:value.ciphertext.byteLength};
  });
  expect(data.fields).toEqual(['at','ciphertext','iv','key','nonce','v']);
  expect(data.extractable).toBe(false);
  expect(data.ciphertext).toBeGreaterThan(0);
  const frame=await reopen(page,context);
  await expect(frame.locator('li strong')).toHaveText(['A2','G']);
  await expect(frame.getByText('Last synced:',{exact:false})).toBeVisible();
  await expect(frame.getByText(/B3|Never store reasons|2026-12-19/)).toHaveCount(0);
  expect(await page.locator('#mainContent').evaluate(e=>e.inert)).toBe(true);
  expect(await page.locator('#loginScreen').evaluate(e=>e.inert)).toBe(true);
  await page.keyboard.press('Tab');
  expect(await frame.evaluate(e=>e.contains(document.activeElement))).toBe(true);
  await frame.getByRole('button',{name:'Remove offline copy'}).click();
  await expect(frame.getByText('No offline copy is available',{exact:false})).toBeVisible();
  await expect(frame.locator('li')).toHaveCount(0);
});

for(const kind of ['never opted in','signed out','different identity','lost device proof','expired','revoked']){
  test('offline own shifts fail closed: '+kind,async({page,context,baseURL})=>{
    await prepare(page,context,baseURL);
    if(kind!=='never opted in')await enable(page);
    if(kind==='signed out')await page.evaluate(()=>{localStorage.removeItem('mp_session');});
    if(kind==='different identity')await page.evaluate(()=>localStorage.setItem('mp_device_uid','different-user'));
    if(kind==='lost device proof')await page.evaluate(()=>caches.delete('mp-integrity'));
    if(kind==='expired')await page.clock.setFixedTime(new Date(fixed.getTime()+24*60*60*1000));
    if(kind==='revoked')await page.evaluate(()=>document.dispatchEvent(new CustomEvent('mp-firebase-revoked',{detail:{uid:'offline-fixture-verified'}})));
    const frame=await reopen(page,context);
    await expect(frame.getByText(kind==='expired'?'This offline copy expired':'No offline copy is available',{exact:false})).toBeVisible();
    await expect(frame.locator('li')).toHaveCount(0);
  });
}

test('verified Manager startup offers normally mounted opt-in and its worker reopens only own work shifts offline',async({page,context,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await context.route(url=>url.origin!==origin,route=>route.abort());
  await page.clock.setFixedTime(fixed);
  await page.goto('/app.html');
  await page.waitForFunction(()=>navigator.serviceWorker.controller&&typeof renderMyShift==='function'&&typeof launchVerifiedRosterSession==='function');
  await expect(await page.evaluate(async()=>{
    await window.__sectionsReady;
    const user={uid:'verified-manager-fixture',phoneNumber:'+919999999940',isAnonymous:false};
    const employee={id:'own_2',name:'Fictional Manager',empId:'P177',mobile:user.phoneNumber,companyId:'synthetic',managerUid:user.uid,status:'active',sec:'Manager'};
    const data={employees:{own_2:employee},schedules:{'2026_12':{own_2:{16:'A2'},other_3:{16:'B3'}}},'schedules/2026_12':{own_2:{16:'A2'}},overrides:{},leaves:{},mobileUsers:{}};
    window._fbAuth={currentUser:user};
    window._fbReady=true;
    window._fbAuthStateReady=async()=>{};
    window.fbGet=async key=>data[key]||null;
    window._fbCall=async name=>name==='getMyRosterIdentity'?{uid:user.uid,manager:true,companyKey:'synthetic',managerUid:user.uid,employeeId:'own_2',employee,profiles:{'9999999940':{status:'approved',role:'manager',accountUid:user.uid}}}:{};
    window._fbAccess=async()=>()=>{};
    window._pwPromptShownThisSession=true;
    return launchVerifiedRosterSession(user.phoneNumber,null,true);
  })).toBe(true);
  await expect(page.locator('#mainContent')).toBeVisible();
  await page.evaluate(()=>_goTabDirect('myshift'));
  await page.waitForFunction(()=>!window._wdEnsuringMonth);
  await page.getByRole('button',{name:/Save My Shift/}).click();
  await expect(page.getByRole('button',{name:'Remove offline copy'})).toBeVisible();
  const frame=await reopen(page,context);
  await expect(frame.locator('li strong')).toHaveText(['A2']);
  await expect(frame.getByText('Last synced:',{exact:false})).toBeVisible();
  await expect(page.locator('#mainContent')).toBeHidden();
});
