const { test, expect } = require('@playwright/test');
const fs=require('node:fs');
test.use({ timezoneId: 'Asia/Kolkata' });

async function openFixture(page, baseURL, role='manager', width=390, populated=true) {
  const origin=new URL(baseURL).origin;
  await page.setViewportSize({width,height:844});
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.route('**/js/config/firebase-init.js*',route=>route.abort());
  await page.clock.setFixedTime(new Date('2026-12-31T09:30:00Z')); // 15:00 local
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof renderSchedule==='function'&&typeof renderMyShift==='function'&&typeof buildNav==='function'&&typeof renderPending==='function');
  await page.evaluate(async ({role,populated})=>{
    await window.__sectionsReady;
    document.getElementById('loadingScreen').style.setProperty('display','none','important');
    document.getElementById('loginScreen').style.setProperty('display','none','important');
    document.getElementById('mainContent').style.display='block';
    document.getElementById('mainHdr').style.display='block';
    const uid='fixture-'+role;
    _lang='en';
    SESSION={rosterLinked:role!=='admin',authUid:uid,role,empObjId:'p1',empId:'P1',managerUid:'fixture-manager',companyId:'fixture'};
    window._fbAuth={currentUser:{uid,isAnonymous:false}};
    const p1={id:'p1',empId:'P1',name:'Fixture Operator',companyId:'fixture',machine:'Packer',managerUid:'fixture-manager',status:'active'};
    const p2={...p1,id:'p2',empId:'P2',name:'Fixture Operator 2'};
    _cache.employees=[p1,p2];
    _cache.schedules={'2026_12':{p1:{30:'A'},p2:{30:'B'}},'2027_01':{p1:{0:'O',1:'B',2:'L',3:populated?'Ab':'',4:'A2',5:'G'},p2:{0:'A',1:'B3'}}};
    _cache.leaves=[{empId:'p1',status:'pending'},{empId:'foreign',status:'pending'}];
    _cache.reports=[{aboutId:'p2',status:'pending'},{aboutId:'foreign',status:'pending'}];
    _cache.overrides={};
    window.fbGet=async path=>{
      if(path.startsWith('schedules/')) return _cache.schedules[path.split('/')[1]]||null;
      if(path==='shiftChangeRequests') return {
        own:{empObjId:'p1',managerUid:'fixture-manager',status:'pending',date:'2027-01-02',currentShift:'B',newShift:'A'},
        foreign:{empObjId:'foreign',status:'pending',date:'2027-01-02',currentShift:'FOREIGN',newShift:'A'}
      };
      return null;
    };
    window.getShiftConfigSync=()=>({shifts:[{code:'A',label:'A Shift',start:'06:00',end:'14:00'},{code:'B',label:'B Shift',start:'14:00',end:'22:00'},{code:'A2',label:'A2 Shift'},{code:'B3',label:'B3 Shift'},{code:'G',label:'General Shift'}],
      minByMachineShift:{Packer:{A:2,B:1}}});
    window.goToFixtureTab=tab=>_goTabDirect(tab);
    window._fbCall=async()=>({enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75});
    await buildNav();
    goToFixtureTab('schedule');
  },{role,populated});
}

test('320px Shift Trends shows employee, Absent, Leave and a shift; remaining columns remain scrollable', async ({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',320);
  await page.getByRole('button',{name:/Shift Trends/}).click();
  const region=page.getByRole('region',{name:'Shift Trends table'});
  const headers=region.locator('thead th');
  await expect(headers.nth(0)).toContainText('Employee');
  await expect(headers.nth(1)).toHaveText('Absent');
  await expect(headers.nth(2)).toHaveText('Leave');
  await expect(page.locator('#trendScrollHint')).toBeVisible();
  const fit=await region.evaluate(el=>{
    const edges=el.getBoundingClientRect();
    const heads=[...el.querySelectorAll('thead th')];
    const firstVisible=heads.slice(0,4).every(h=>h.getBoundingClientRect().right<=edges.right);
    const before=heads[0].getBoundingClientRect().left;
    el.scrollLeft=el.scrollWidth;
    const after=heads[0].getBoundingClientRect().left;
    return {firstVisible,offset:el.scrollLeft,pinned:before===after,lastVisible:heads.at(-1).getBoundingClientRect().right<=edges.right+1};
  });
  expect(fit).toEqual({firstVisible:true,offset:expect.any(Number),pinned:true,lastVisible:true});
  expect(fit.offset).toBeGreaterThan(0);
  await region.locator('thead th').nth(0).getByRole('button').click();
  await expect(headers.nth(0)).toHaveAttribute('aria-sort','descending');
  await expect(region.getByRole('rowheader').first()).toHaveText('Fixture Operator 2');
});

test('absence metrics track the recorded count, preserve range and are separate from leave',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',360);
  await page.getByRole('button',{name:/Employee Bar Chart/}).click();
  const dashboard=page.locator('#trendBarChartBox');
  await dashboard.getByRole('button',{name:'Absent',exact:true}).click();
  await expect(dashboard.getByRole('button',{name:'Absent',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(dashboard.locator('.trend-bar-row').first().locator('.trend-bar-value')).toHaveText('1');
  await expect(dashboard.locator('.trend-bar-row').last().locator('.trend-bar-value')).toHaveText('0');
  await expect(dashboard).toHaveAttribute('data-date-start','2026-12-31');
  await expect(dashboard).toHaveAttribute('data-date-end','2027-01-06');
  await dashboard.getByRole('button',{name:'Leave',exact:true}).click();
  await expect(dashboard.locator('.trend-bar-row').first().locator('.trend-bar-value')).toHaveText('1');
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2027-01-01');
  await page.locator('#customDateTo').fill('2027-01-02');
  await page.locator('#customRangeApplyBtn').click();
  await dashboard.getByRole('button',{name:'Absent',exact:true}).click();
  await expect(dashboard.locator('.trend-bar-empty')).toHaveText('No recorded absences.');
  await expect(dashboard).toHaveAttribute('data-date-start','2027-01-01');
  await expect(dashboard).toHaveAttribute('data-date-end','2027-01-02');
  await expect(dashboard.locator('.trend-bar-row').first().locator('.trend-bar-value')).toHaveText('0');
});

test('reports show separate zero columns, save PNG for selected date range, and export Trend Excel',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',360,false);
  await page.getByRole('button',{name:/Shift Trends/}).click();
  await page.getByRole('button',{name:/Employee Bar Chart/}).click();
  await page.locator('#trendBarChartBox').getByRole('button',{name:'Absent',exact:true}).click();
  await expect(page.locator('.trend-bar-empty')).toHaveText('No recorded absences.');
  await expect(page.locator('.trends-tbl tbody tr').first().locator('td').first()).toHaveText('0');
  const excelEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:/Download Trend Excel/}).click();
  const excel=await excelEvent;
  expect(excel.suggestedFilename()).toBe('ManPower_Shift_Trends_2026-12-31_to_2027-01-06.xlsx');
  const excelPath=await excel.path();
  const spreadsheet=await page.evaluate(bytes=>{
    const workbook=XLSX.read(new Uint8Array(bytes),{type:'array'});
    return XLSX.utils.sheet_to_json(workbook.Sheets['Shift Trends'],{header:1});
  },[...fs.readFileSync(excelPath)]);
  expect(spreadsheet[0].slice(0,5)).toEqual(['Name','Emp ID','Absent','Leave','A']);
  expect(spreadsheet[1].slice(2,4)).toEqual([0,1]);
  // Use a local copy of the CDN renderer when supplied; keep isolated CI deterministic.
  const actualRenderer=process.env.MP_HTML2CANVAS_PATH;
  if(actualRenderer) await page.addScriptTag({path:actualRenderer});
  await page.evaluate(()=>{
    const renderer=window.html2canvas;
    window.html2canvas=async (frame,options)=>{
      window.chartFrame=frame.textContent;
      if(renderer) return renderer(frame,options);
      const png=document.createElement('canvas');
      png.width=24;png.height=24;
      return png;
    };
  });
  const pngEvent=page.waitForEvent('download');
  await page.getByRole('button',{name:/Save PNG/}).click();
  const png=await pngEvent;
  expect(png.suggestedFilename()).toBe('ShiftTrend_Absent_2026-12-31_to_2027-01-06.png');
  const image=fs.readFileSync(await png.path());
  expect(image.toString('ascii',1,4)).toBe('PNG');
  if(actualRenderer) expect(image.readUInt32BE(16)).toBeGreaterThan(1000);
  expect(await page.evaluate(()=>window.chartFrame)).toContain('2026-12-31 – 2027-01-06');
  expect(await page.evaluate(()=>window.chartFrame)).toContain('No recorded absences.');
});

test('Hindi keeps both attendance options readable on a narrow phone',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',320);
  await page.evaluate(()=>{_lang='hi';applyLang();renderSchedule();});
  await page.locator('[data-trend-toggle="trends"]').click();
  await page.locator('[data-trend-toggle="bar"]').click();
  await expect(page.locator('[data-trend-metric="Ab"]')).toHaveText('अनुपस्थित');
  await expect(page.locator('[data-trend-metric="L"]')).toHaveText('छुट्टी');
  await expect(page.locator('[data-trend-sort="Ab"]')).toHaveText('अनुपस्थित');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
});
