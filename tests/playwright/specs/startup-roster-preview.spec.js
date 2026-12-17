const {test,expect}=require('@playwright/test');
test.use({timezoneId:'Asia/Kolkata'});
for (const scenario of ['control','scoped','offline','rollover','todo','unsupported','denied']) {
 test('real startup flow: '+scenario,async({page,context,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await context.route(url=>url.origin!==origin,r=>r.abort());
  await page.clock.setFixedTime(new Date(scenario==='rollover'?'2026-12-17T17:30:00Z':'2026-12-29T09:30:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(()=>navigator.serviceWorker.controller && typeof launchVerifiedRosterSession==='function');
  await page.evaluate(async mode=>{
    await window.__sectionsReady;
    localStorage.setItem('mp_lang','en');
    _lang='en';
    const user={uid:'startup-preview-fixture',phoneNumber:'+919999999940',isAnonymous:false};
    const employee={id:'own_2',name:'Fictional Manager',empId:'P177',mobile:user.phoneNumber,companyId:'synthetic',managerUid:user.uid,status:'active',sec:'Manager'};
    const months={'2026_09':{own_2:{10:'B'}},'2026_12':{own_2:{28:'A2',29:'A'}},'2027_01':{own_2:{0:'B3'}}};
    const data={employees:{own_2:employee},leaves:{},overrides:{},mobileUsers:{},schedules:months};
    window.fixtureCalls=[];
    window.fixtureWatches=[];
    window.MP_STARTUP_SCOPE_PREVIEW=mode!=='control';
    window._fbAuth={currentUser:user};
    window._fbReady=true;
    window._fbAuthStateReady=async()=>{};
    window.fbGet=async key=>{
      window.fixtureCalls.push(key);
      if(key.startsWith('schedules/') && (mode==='unsupported'||mode==='denied')){
        const error=new Error('Synthetic scoped read error');error.code=mode==='denied'?'functions/permission-denied':'functions/invalid-argument';
        throw error;
      }
      if(key==='schedules' && mode==='todo') throw new Error('Synthetic history outage');
      if(key==='schedules') await new Promise(resolve=>setTimeout(resolve,650));
      if(key.startsWith('schedules/')) await new Promise(resolve=>setTimeout(resolve,80));
      return key.startsWith('schedules/') ? months[key.split('/')[1]]||null : data[key]??null;
    };
    window._fbAccess=async(method,key)=>{
      if(method==='onValue')window.fixtureWatches.push(key);
      return ()=>{};
    };
    window._fbCall=async(name)=>name==='getMyRosterIdentity'?{uid:user.uid,manager:true,companyKey:'synthetic',managerUid:user.uid,employeeId:'own_2',employee,profiles:{'9999999940':{status:'approved',role:'manager',accountUid:user.uid}}}:name==='getMyCommercialEntitlement'?{enabled:false}:{};
    window._pwPromptShownThisSession=true;
    window.fixtureStart=performance.now();
    void launchVerifiedRosterSession(user.phoneNumber,null,true);
  },scenario);
  if(scenario==='denied'){
    await expect(page.locator('#sessionLoadRetry')).toBeVisible();
    await expect(page.locator('#mainContent')).toBeHidden();
    expect(await page.evaluate(()=>fixtureCalls)).not.toContain('schedules');
    return;
  }
  await expect(page.locator('#nb-home')).toBeVisible();
  await expect(page.locator('#homeStats')).toContainText(/Day|Shift|दिन|शिफ्ट/);
  const state=await page.evaluate(()=>({ms:Math.round(performance.now()-fixtureStart),calls:fixtureCalls,months:Object.keys(getSchedules()),watches:fixtureWatches}));
  console.log(scenario,JSON.stringify(state));
  expect(state.calls).not.toContain('settings/guestTabs');
  if(scenario==='rollover'){
    expect(state.months).toEqual(['2026_12']);
    expect(state.calls).not.toContain('schedules/2027_01');
    await page.clock.setFixedTime(new Date('2026-12-17T18:31:00Z'));
    await page.evaluate(()=>_checkDateRollover());
    await expect.poll(()=>page.evaluate(()=>fixtureWatches.includes('schedules/2027_01'))).toBe(true);
    await expect(page.locator('#homeShiftCalendar')).toContainText('B3');
    await page.evaluate(()=>{_checkDateRollover();_checkDateRollover();});
    expect(await page.evaluate(()=>fixtureCalls.filter(x=>x==='schedules/2027_01').length)).toBe(1);
    expect(await page.evaluate(()=>fixtureCalls)).not.toContain('schedules');
    return;
  }
  if(scenario==='todo'){
    await page.evaluate(()=>{window._verifiedCommercialEntitlement={uid:SESSION.authUid,enabled:false,checkedAt:Date.now()};});
    await page.locator('#nb-more').click();
    await page.locator('#navMoreGrid').getByRole('button',{name:/To-Do/}).click();
    await expect(page.locator('#tab-todo')).toHaveClass(/\bon\b/);
    expect(await page.evaluate(()=>fixtureCalls)).not.toContain('schedules');
    return;
  }
  if(!['offline','scoped'].includes(scenario)){expect(state.calls).toContain('schedules');return;}
  expect(state.calls).not.toContain('schedules');
  expect(state.calls).toEqual(expect.arrayContaining(['schedules/2026_12','schedules/2027_01']));
  expect(state.months).toEqual(['2026_12','2027_01']);
  expect(state.watches).toEqual(expect.arrayContaining(['schedules/2026_12','schedules/2027_01']));
  expect(state.watches).not.toContain('schedules');
  await expect(page.locator('#homeShiftCalendar')).toContainText('B3');
  if(scenario==='offline'){
    await page.locator('#nb-myshift').click();
    await expect(page.locator('#tab-myshift')).toHaveClass(/\bon\b/);
    await page.getByRole('button',{name:/Save My Shift/}).click();
    await expect(page.getByRole('button',{name:'Remove offline copy'})).toBeVisible();
    await context.setOffline(true);
    await page.reload();
    const copy=page.locator('#mp-offline-my-shift');
    await expect(copy.locator('li strong')).toHaveText(['A2','A','B3']);
    await expect(page.locator('#mainContent')).toBeHidden();
    return;
  }
  await page.evaluate(()=>{window._verifiedCommercialEntitlement={uid:SESSION.authUid,enabled:false,checkedAt:Date.now()};});
  await page.locator('#nb-schedule').click();
  await expect(page.locator('#tab-schedule')).toHaveClass(/\bon\b/);
  expect(await page.evaluate(()=>fixtureCalls.filter(x=>x==='schedules').length)).toBe(1);
  expect(await page.evaluate(()=>getSchedules()['2026_09'].own_2[10])).toBe('B');
  await expect(page.locator('#nb-schedule')).toHaveAttribute('aria-current','page');
 });
}
