const {test,expect}=require('@playwright/test');
const delay=ms=>new Promise(r=>setTimeout(r,ms));
test.use({serviceWorkers:'block',timezoneId:'Asia/Kolkata',viewport:{width:390,height:844}});
async function startup({page,context:ctx,baseURL:base},switchAccount=false,query=''){
await ctx.route('**/*',async r=>{
const u=new URL(r.request().url());if(u.origin!==base)return r.abort();

if(u.pathname==='/diary.html'){await delay(1700);return r.continue()}
if(u.pathname==='/js/config/firebase-init.js')return r.fulfill({contentType:'application/javascript',body:`
document.addEventListener('DOMContentLoaded',()=>{
window._fbReady=true; const user={uid:'fixture-mgr',phoneNumber:'+919999999940',isAnonymous:false};
const p1={id:'p1',name:'Fixture One',empId:'P1',mobile:user.phoneNumber,companyId:'fixture',managerUid:user.uid,status:'active',machine:'Packer'};
const p2={...p1,id:'p2',empId:'P2',name:'Fixture Two'};
const data={employees:{p1,p2},schedules:{'2026_12':{p1:{30:'A'},p2:{30:'B'}}},leaves:{},overrides:{},mobileUsers:{}};
window._fbAuth={currentUser:user};window._fbAuthStateReady=async()=>{};
window.checkLicense=()=>true;window.checkFingerprintOnStart=async()=>false;
window._fbAccess=async()=>()=>{};
window.fbGet=async key=>{if(Object.hasOwn(data,key))await new Promise(r=>setTimeout(r,1000));return data[key]||null};
window.getShiftConfigSync=()=>({shifts:[{code:'A',label:'A Shift',start:'06:00',end:'14:00'},{code:'B',label:'B Shift',start:'14:00',end:'22:00'}],minByMachineShift:{Packer:{A:2,B:1}}});
window._fbCall=async name=>{if(name==='getMyRosterIdentity'){window.identityAt=performance.now();await new Promise(r=>setTimeout(r,800));return {uid:user.uid,manager:true,companyKey:'fixture',managerUid:user.uid,employeeId:'p1',employee:p1,profiles:{'9999999940':{status:'approved',role:'manager',accountUid:user.uid}}}}return {enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75}};
localStorage.setItem('mp_lang','en');
document.dispatchEvent(new Event('firebase-ready')); if (${switchAccount}) setTimeout(()=>window._fbAuth.currentUser={uid:'switched-fixture',phoneNumber:'+919999999941',isAnonymous:false},1100);
});
`});return r.continue()});

await page.clock.setFixedTime(new Date('2026-12-31T09:30:00Z'));
await page.goto(base+'/app.html'+query,{waitUntil:'domcontentloaded'});
}
test('identity overlaps delayed section, then opens populated Home and Schedule',async ({page,context,baseURL})=>{
 await startup({page,context,baseURL});
 expect(await page.evaluate(()=>({trace:typeof window.MPStartupTrace,panel:!!document.querySelector('#mpStartupTracePanel')}))).toEqual({trace:'undefined',panel:false});
 await expect.poll(()=>page.evaluate(()=>window.identityAt||0)).toBeGreaterThan(0);
 // Delayed diary not yet inserted when identity starts.
 expect(await page.evaluate(()=>!!document.getElementById('tab-diary'))).toBe(false);
 const home=page.getByRole('region',{name:'Today’s coverage'});
 await expect(home).toContainText('Packer · A Shift: 1/2');
 await home.getByRole('button',{name:'View schedule'}).click();
 await expect(page.locator('#schedTbl td[data-empid="p1"][data-date="2026-12-31"]')).toHaveText('A');
});
test('account change during fragment wait never reveals stale roster',async ({page,context,baseURL})=>{
 await startup({page,context,baseURL},true);
 await page.evaluate(()=>window.__sectionsReady);
 await expect.poll(()=>page.evaluate(()=>window._fbAuth.currentUser.uid)).toBe('switched-fixture');
 expect(await page.evaluate(()=>({display:getComputedStyle(document.querySelector('#mainContent')).display,roster:!!_cache.employees}))).toEqual({display:'none',roster:false});
});

for(const control of [false,true]){
 test('opt-in sanitized '+(control?'control':'candidate')+' timings require usable Home and Schedule',async ({page,context,baseURL})=>{
  await startup({page,context,baseURL},false,'?startupTrace=1'+(control?'&startupControl=1':''));
  const home=page.getByRole('region',{name:'Today’s coverage'});
  await expect(home).toContainText('Packer · A Shift: 1/2');
  await expect.poll(()=>page.evaluate(()=>window.MPStartupTrace.snapshot().home_ready||0)).toBeGreaterThan(0);
  const markBefore=await page.evaluate(()=>window.MPStartupTrace.snapshot());
  expect(markBefore.home_ready).toBeGreaterThanOrEqual(markBefore.roster_ready);
  expect(markBefore.schedule_ready).toBeUndefined();
  if(control) expect(markBefore.identity_start).toBeGreaterThanOrEqual(markBefore.section_end);
  else expect(markBefore.identity_start).toBeLessThan(markBefore.section_end);
  await home.getByRole('button',{name:'View schedule'}).click();
  await expect(page.locator('#schedTbl td[data-empid="p1"][data-date="2026-12-31"]')).toHaveText('A');
  await expect.poll(()=>page.evaluate(()=>window.MPStartupTrace.snapshot().schedule_ready||0)).toBeGreaterThan(0);
  const result=await page.evaluate(()=>({marks:window.MPStartupTrace.snapshot(),panel:document.querySelector('#mpStartupTracePanel').textContent,stored:[...Object.keys(localStorage),...Object.keys(sessionStorage)].some(k=>/startuptrace|startupcontrol/i.test(k))}));
  expect(result.marks.schedule_ready).toBeGreaterThanOrEqual(result.marks.schedule_tap);
  expect(Object.values(result.marks).every(Number.isFinite)).toBe(true);
  expect(result.panel).not.toMatch(/Fixture|fixture|Packer|99999999|p1|P1/);
  expect(result.stored).toBe(false);
  console.log('sanitized '+(control?'control':'candidate')+' '+JSON.stringify(result.marks));
 });
}
