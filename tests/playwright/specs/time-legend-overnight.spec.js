const {test, expect} = require('@playwright/test');
const fs = require('node:fs');
test.use({timezoneId:'Asia/Kolkata'});

async function openTimeForm(page,baseURL,{lang='en',timeOnly=true,width=390,code='T:4'}={}){
  const origin=new URL(baseURL).origin;
  await page.setViewportSize({width,height:844});
  await page.route(url=>url.origin!==origin||url.pathname.endsWith('/firebase-init.js'),route=>route.abort());
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof _mpOpenTimeLegendStep==='function' && !!window.MPWorkHours);
  await page.evaluate(async ({lang,timeOnly,code})=>{
    await window.__sectionsReady;
    document.getElementById('loadingScreen').style.setProperty('display','none','important');
    document.getElementById('loginScreen').style.setProperty('display','none','important');
    document.getElementById('mainContent').style.display='block';
    _lang=lang;
    SESSION={authUid:'fixture-manager',role:'manager',rosterLinked:true,empObjId:'fixture',companyId:'plant',managerUid:'fixture-manager'};
    window._fbAuth={currentUser:{uid:SESSION.authUid,isAnonymous:false}};
    _cache.employees=[{id:'fixture',empId:'F01',name:'Fictional Operator',companyId:'plant',managerUid:'fixture-manager',status:'active'}];
    _cache.schedules={};
    _cache.overrides={};
    _cache.shiftCellMeta={};
    _cache.scheduleMeta={};
    window.getShiftConfigSync=()=>({timeLegendEnabled:true,shifts:[
      {code:'G',label:'General',active:true,start:'09:00',end:'18:00'},
      {code:'N',label:'Night',active:true,start:'20:00',end:'04:00'}]});
    window.fixtureChanges=[];
    window.stageSingleShiftChange=(...args)=>{fixtureChanges.push(args);closeModal();};
    _mpOpenTimeLegendStep('fixture','Fictional Operator','2026-12-26','T:4',code,{_timeOnly:timeOnly});
  },{lang,timeOnly,code});
  await expect(page.locator('#mpTimeLegendBox')).toBeVisible();
  await page.waitForFunction(()=>typeof document.getElementById('mpTimeLegendSave')?.onclick==='function');
}

async function range(page,i,from,to){
  const row=page.locator('.mp-time-seg').nth(i);
  await row.locator('.mp-time-from').fill(from);
  await row.locator('.mp-time-to').fill(to);
}

test('one overnight range shows 19 HR and stages normalized time code and metadata',async({page,baseURL})=>{
  await openTimeForm(page,baseURL);
  await expect(page.locator('.mp-time-from').first()).toHaveValue('');
  await expect(page.locator('.mp-time-from').first()).toHaveAttribute('placeholder','HHMM');
  await range(page,0,'0900','0400');
  await expect(page.locator('#mpTimeHoursPreview')).toHaveText('Total worked hours: 19 HR · ends next day');
  await page.locator('#mpTimeLegendSave').click();
  const data=await page.evaluate(()=>fixtureChanges[0]);
  expect(data[4]).toBe('T:19');
  expect(data[5]).toMatchObject({hours:19,segments:[{from:'09:00',to:'04:00'}],timeOnly:true});
  expect(await page.evaluate(meta=>{
    _cache.shiftCellMeta['fixture_2026-12-26']=meta;
    return [MPWorkHours.computeDayHours('fixture','2026-12-26','T:19'),
      MPWorkHours.sumMonthHours('fixture','2026_12',Array(25).fill('').concat('T:19','G')),
      MPWorkHours.legendHoursForCode('T:19'),MPWorkHours.legendHoursForCode('N')];
  },data[5])).toEqual([19,28,19,8]);
});

test('screenshot reproduction: missing start never silently saves a partial 4.02 HR',async({page,baseURL})=>{
  await openTimeForm(page,baseURL);
  await page.locator('.mp-time-to').first().fill('2359');
  await page.locator('#mpTimeAddSeg').click();
  await range(page,1,'2359','0400');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('Enter valid start and end');
  await expect(page.locator('.mp-time-from').first()).toHaveAttribute('aria-invalid','true');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges.length)).toBe(0);
  await expect(page.locator('.mp-time-from').first()).toBeFocused();
  await page.locator('.mp-time-from').first().fill('09:00');
  await expect(page.locator('#mpTimeHoursPreview')).toHaveText('Total worked hours: 19 HR · ends next day');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[0][5].hours)).toBe(19);
});

test('screenshot second example reaches 15 HR across explicit midnight',async({page,baseURL})=>{
  await openTimeForm(page,baseURL,{width:320});
  await range(page,0,'0900','2100');
  await page.locator('#mpTimeAddSeg').click();
  await range(page,1,'2100','2300');
  await page.locator('#mpTimeAddSeg').click();
  await range(page,2,'2300','0000');
  await expect(page.locator('#mpTimeHoursPreview')).toHaveText('Total worked hours: 15 HR · ends next day');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[0][5].hours)).toBe(15);
});

test('normal breaks, invalid time, empty named legend and empty custom time',async({page,baseURL})=>{
  await openTimeForm(page,baseURL,{width:1280});
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges.length)).toBe(0);
  await range(page,0,'09:00','12:00');
  await page.locator('#mpTimeAddSeg').click();
  await range(page,1,'1400','2460');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('Enter valid start and end');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges.length)).toBe(0);
  await range(page,1,'1400','1800');
  await page.locator('#mpTimeAddSeg').click(); // entirely empty optional row
  await expect(page.locator('#mpTimeHoursPreview')).toHaveText('Total worked hours: 7 HR');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[0][5].hours)).toBe(7);
  await page.evaluate(()=>_mpOpenTimeLegendStep('fixture','Fictional Operator','2026-12-26','A','G',{}));
  await page.waitForFunction(()=>typeof document.getElementById('mpTimeLegendSave')?.onclick==='function');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[1][5].hours)).toBe(9);
});

test('Hindi preview clearly indicates next day and 19 hours',async({page,baseURL})=>{
  await openTimeForm(page,baseURL,{lang:'hi',width:320});
  await range(page,0,'09:00','04:00');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('19 HR');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('अगले दिन');
});

test('real schedule Excel preserves saved T:19 shift at year boundary',async({page,baseURL})=>{
  await openTimeForm(page,baseURL);
  await range(page,0,'0900','0400');
  await page.locator('#mpTimeLegendSave').click();
  await page.evaluate(()=>{
    const saved=fixtureChanges[0];
    _cache.shiftCellMeta['fixture_2026-12-31']=saved[5];
    _cache.overrides={'fixture_2026-12-31':saved[4]};
    window.getEmps=()=>_cache.employees;
    window.getShift=(e,d)=>_cache.overrides[e.id+'_'+d]||'';
    window.isAdminOrMgr=()=>true;
    _customRangeActive=true; _customDateFrom='2026-12-31'; _customDateTo='2027-01-01';
  });
  const waiting=page.waitForEvent('download');
  await page.evaluate(()=>exportSchedExcel());
  const file=await waiting;
  const rows=await page.evaluate(bytes=>{
    const book=XLSX.read(new Uint8Array(bytes),{type:'array'});
    return XLSX.utils.sheet_to_json(book.Sheets.Schedule,{header:1,defval:''});
  },[...fs.readFileSync(await file.path())]);
  expect(rows[4].slice(11)).toEqual(['2026-12-31','2027-01-01']);
  expect(rows[6].slice(11)).toEqual(['T:19','']);
});

test('mobile Work time stays above a simulated Android keyboard with Save visible',async({page,baseURL})=>{
  await openTimeForm(page,baseURL,{width:360});
  // Android Chrome may shrink only the visual viewport while the layout viewport remains 844px.
  await expect(page.locator('#modalBody .modal')).toBeFocused();
  await page.evaluate(()=>{
    const vp=new EventTarget();
    Object.assign(vp,{height:844,offsetTop:0,scale:1});
    Object.defineProperty(window,'visualViewport',{configurable:true,value:vp});
    // Reopen to bind the new visual viewport, retaining the real application modal.
    closeModal();
    _mpOpenTimeLegendStep('fixture','Fictional Operator','2026-12-26','L','L',{});
  });
  await page.waitForFunction(()=>typeof document.getElementById('mpTimeLegendSave')?.onclick==='function');
  const first=page.locator('.mp-time-from').first();
  await first.focus();
  await page.evaluate(()=>{visualViewport.height=330;visualViewport.dispatchEvent(new Event('resize'));});
  const geometry=async()=>page.evaluate(()=>{
    const rect=id=>document.querySelector(id).getBoundingClientRect();
    return {dialog:rect('#modalBody .modal').bottom,save:rect('#mpTimeLegendSave').bottom,
      focus:document.activeElement.getBoundingClientRect().bottom,focusTop:document.activeElement.getBoundingClientRect().top,
      bodyTop:rect('.mp-time-legend-scroll').top};
  });
  await expect.poll(async()=>{const g=await geometry();return g.dialog<=331&&g.save<=331&&g.focus<=331&&g.focusTop>=g.bodyTop-1;}).toBe(true);
  await range(page,0,'0900','0400');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('19 HR');
  // A second range must remain editable while the keyboard is open.
  await page.locator('#mpTimeAddSeg').click();
  await range(page,1,'0500','0600');
  await expect.poll(async()=>{const g=await geometry();return g.focus<=331&&g.focusTop>=g.bodyTop-1&&g.save<=331;}).toBe(true);
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[0][5].hours)).toBe(20);
  await expect(page.locator('#overlay')).not.toHaveClass(/open/);
  await expect.poll(()=>page.evaluate(()=>document.getElementById('overlay').style.getPropertyValue('--mp-time-vv-height'))).toBe('');
  // Subsequent unrelated modals must be unaffected by the keyboard layout.
  await page.evaluate(()=>{openModal('<div class="modal-title">Other form</div><input aria-label="Other field">');visualViewport.height=844;visualViewport.dispatchEvent(new Event('resize'));});
  await expect(page.getByRole('textbox',{name:'Other field'})).toBeFocused();
  expect(await page.evaluate(()=>document.getElementById('overlay').style.getPropertyValue('--mp-time-vv-height'))).toBe('');
});

test('320px Hindi time entry retains both fields and action row on resize, dismiss and reopen',async({page,baseURL})=>{
  await openTimeForm(page,baseURL,{width:320,lang:'hi'});
  await page.keyboard.press('Tab');
  await expect(page.locator('.mp-time-from').first()).toBeFocused();
  await page.setViewportSize({width:320,height:300});
  await range(page,0,'0900','0400');
  await expect(page.locator('#mpTimeHoursPreview')).toContainText('19 HR');
  await expect.poll(()=>page.evaluate(()=>{
    const save=document.getElementById('mpTimeLegendSave').getBoundingClientRect();
    const field=document.activeElement.getBoundingClientRect();
    return save.bottom<=innerHeight&&field.bottom<=innerHeight&&field.top>=0;
  })).toBe(true);
  await page.setViewportSize({width:320,height:844});
  await expect(page.locator('.mp-time-from').first()).toHaveValue('0900');
  await expect(page.locator('.mp-time-to').first()).toHaveValue('0400');
  await page.locator('#mpTimeLegendSave').click();
  expect(await page.evaluate(()=>fixtureChanges[0][5].hours)).toBe(19);
  await page.evaluate(()=>_mpOpenTimeLegendStep('fixture','Fictional Operator','2026-12-26','A','G',{}));
  await expect(page.locator('#modalBody .modal')).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(page.locator('#mpTimeLegendSave')).toBeFocused();
});
