const { test, expect } = require('@playwright/test');
test.use({timezoneId:'Asia/Kolkata'});

test('zero-only shift rows hide without losing minimum warnings or classifying blank days as shortages', async ({page,baseURL})=>{
  await page.route(url=>url.origin!==new URL(baseURL).origin||url.pathname.endsWith('/firebase-init.js'),route=>route.abort());
  await page.clock.setFixedTime(new Date('2026-12-13T04:30:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof renderSchedule==='function'&&typeof buildNav==='function');
  await page.evaluate(async()=>{
    await window.__sectionsReady;
    _lang='en';
    document.getElementById('loadingScreen').style.setProperty('display','none','important');
    document.getElementById('loginScreen').style.setProperty('display','none','important');
    document.getElementById('mainContent').style.display='block';
    document.getElementById('mainHdr').style.display='block';
    SESSION={rosterLinked:true,authUid:'fixture-mgr',role:'manager',empObjId:'one',empId:'E01',companyId:'plant',managerUid:'fixture-mgr'};
    window._fbAuth={currentUser:{uid:'fixture-mgr',isAnonymous:false}};
    _cache.employees=[
      {id:'one',empId:'E01',name:'Test One',section:'Finishing',machine:'Line 1',companyId:'plant',managerUid:'fixture-mgr',status:'active'},
      {id:'two',empId:'E02',name:'Test Two',section:'Packing',machine:'Line 1',companyId:'plant',managerUid:'fixture-mgr',status:'active'}];
    _cache.schedules={};
    _cache.leaves=[];
    _cache.overrides={};
    window.getShift=(e,d)=>({'one/2026-12-13':'A','two/2026-12-13':'O','two/2026-12-14':'A',
        'one/2026-12-15':'A','two/2026-12-15':'A'})[e.id+'/'+d]||'';
    const fresh=getDefaultShiftConfig();
    window.getShiftConfigSync=()=>({...fresh,minGeneralTotal:2,
      minByMachineShift:{'Line 1':{A:2,B:2}},shifts:[
      {code:'A',label:'A Shift',active:true,start:'06:00',end:'14:00'},
      {code:'B',label:'B Shift',active:true,start:'14:00',end:'22:00'},
      {code:'G',label:'General Shift',active:true,start:'09:00',end:'18:00'}]});
    window.fbGet=async()=>null;
    window._fbCall=async()=>({enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75});
    await buildNav();
    _goTabDirect('schedule');
    schedSec='MC:Line 1';
    renderSchedule();
  });
  const row=page.locator('#schedTbl [data-count-shift="A"]');
  await expect(row).toHaveCount(1);
  await expect(page.locator('#schedTbl [data-count-shift="B"], #schedTbl [data-count-shift="G"]')).toHaveCount(0);
  await expect(row.locator('td').nth(1)).toHaveAttribute('data-staffing-state','short');
  await expect(row.locator('td').nth(2)).toHaveAttribute('data-staffing-state','review');
  await expect(row.locator('td').nth(3)).toHaveText('2');
  await expect(row.locator('td').nth(4)).toHaveAttribute('data-staffing-state','unplanned');
  await expect(row.locator('td').nth(4)).toContainText('0');
  await expect(page.locator('#schedTbl .count-total')).toBeVisible();
  const key=page.locator('#schedStaffingKey');
  await key.locator('summary').click();
  await expect(key).toContainText('B Shift');
  await expect(key).toContainText('Below minimum');
  await expect(page.locator('#schedCoverageSummary')).toBeVisible();

  await page.evaluate(()=>{ schedSec='SEC:Packing'; renderSchedule(); });
  await expect(page.locator('#schedTbl .emp-nm')).toHaveCount(1);
  await expect(row).toHaveCount(1);
  await expect(page.locator('#schedTbl [data-count-shift="B"]')).toHaveCount(0);
});
