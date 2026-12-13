const { test, expect } = require('@playwright/test');

async function openIsolatedApp(page, baseURL) {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.route('**/js/config/firebase-init.js*', route => route.abort());
  await page.clock.setFixedTime(new Date('2026-12-31T10:00:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(() => typeof renderSchedule === 'function' && typeof openModal === 'function' &&
    typeof window.mpIsTimeLegendEnabled === 'function');
  await page.evaluate(async () => {
    await window.__sectionsReady;
    document.getElementById('loadingScreen').style.setProperty('display', 'none', 'important');
    document.getElementById('loginScreen').style.setProperty('display', 'none', 'important');
    document.getElementById('mainContent').style.display = 'block';
    SESSION = { authUid: 'synthetic-manager', role: 'manager', empObjId: 'SYNMAN', companyId: 'synthetic' };
    window._fbAuth = { currentUser: { uid: 'synthetic-manager', isAnonymous: false } };
    window._fbRead = async () => null;
    window.fbGet = async () => null;
  });
}

for (const width of [360, 1280]) {
  test(`schedule year boundary and totals stay in the layout at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 850 });
    await openIsolatedApp(page, baseURL);
    await page.evaluate(() => {
      document.getElementById('tab-schedule').classList.add('on');
      const getConfig = getShiftConfigSync;
      window.getShiftConfigSync = (...args) => ({ ...getConfig(...args), timeLegendEnabled: true });
      _customRangeActive = true;
      _customDateFrom = '2026-12-11';
      _customDateTo = '2027-01-01';
      _cache.employees = [{ id: 'SYNEMP', empId: 'TEST01', name: 'Synthetic Member',
        companyId: 'synthetic', managerUid: 'synthetic-manager', role: 'member', status: 'active' }];
      renderSchedule();
    });
    const month = page.locator('#schedTbl .sched-month-label').filter({ hasText: '2027' });
    await expect(month).toBeVisible();
    expect(await month.evaluate(label => {
      const box = label.closest('th').getBoundingClientRect();
      return [...label.children].map(part => {
        const text = document.createRange();
        text.selectNodeContents(part);
        const r = text.getBoundingClientRect();
        return { text: part.textContent, box: box.toJSON(), textRect: r.toJSON(), contained: r.left >= box.left - 1 && r.right <= box.right + 1 && r.bottom <= box.bottom + 1 };
      });
    })).toEqual([expect.objectContaining({ contained: true }), expect.objectContaining({ contained: true })]);
    const total = page.locator('#schedTbl .sched-hrs-th');
    if (width<=768) {
      await expect(total).toHaveCount(0);
      await page.locator('#schedHoursToggle').click();
      await expect(total).toBeVisible();
      expect(await total.evaluate(node => getComputedStyle(node).right)).toBe('auto');
    } else {
      await expect(total).toBeVisible();
      expect(await total.evaluate(node => getComputedStyle(node).position)).toBe('sticky');
    }
  });

  test(`drawing expands and releases the viewport at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 850 });
    await openIsolatedApp(page, baseURL);
    await page.evaluate(async () => {
      document.getElementById('tab-diary').classList.add('on');
      wdSetWorkspace(true);
      await renderWorkDiary();
    });
    const toggle = page.locator('.wd-draw-toggle').first();
    const drawing = page.locator('.wd-draw-wrap').first();
    await expect(toggle).toBeVisible();
    for (let i = 0; i < 20; i++) {
      await toggle.click();
      await drawing.locator('.wd-ink-expand').click();
      await expect(drawing).toHaveClass(/wd-ink-expanded/);
      const rect = await drawing.boundingBox();
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width + 1);
      await drawing.locator('.wd-ink-collapse').click();
      await toggle.click();
      await expect(drawing).toBeHidden();
    }
    expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  });
}

test('selection toolbar stays out of the removal confirmation and OTP dialog', async ({ page, baseURL }) => {
  await openIsolatedApp(page, baseURL);
  await page.evaluate(() => {
    document.getElementById('tab-team').classList.add('on');
    _teamMsMode = true;
    _teamMsSelected = new Set(['synthetic-member']);
    _renderTeamMsBar();
    openModal('<h2 class="modal-title">Confirm removal</h2><button onclick="closeModal()">Cancel</button>');
  });
  const toolbar = page.locator('#teamMultiSelectBar');
  await expect(toolbar).toBeHidden();
  const confirmation = page.getByRole('dialog', { name: 'Confirm removal' });
  await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(confirmation.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await confirmation.getByRole('button', { name: 'Cancel' }).click();
  await expect(toolbar).toBeVisible();
  await page.evaluate(() => openModal('<h2 class="modal-title">OTP</h2><input aria-label="Verification code"><button>Verify</button>'));
  await expect(toolbar).toBeHidden();
  await expect(page.getByRole('textbox', { name: 'Verification code' })).toBeFocused();
  expect(await page.evaluate(() => _teamMsSelected.size)).toBe(1);
});

for (const [width, theme, language] of [[360,'dark','hi'],[768,'light','hi'],[1440,'dark','en']]) {
  test(`roster alignment, month labels and badge contrast at ${width}px in ${theme} ${language}`, async ({page,baseURL}) => {
    await page.setViewportSize({width,height:800});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(({theme,language})=>{
      document.body.classList.toggle('light',theme==='light');
      document.body.classList.toggle('dark',theme==='dark');
      _lang=language;
      document.querySelector('#tab-schedule').classList.add('on');
      _customRangeActive=true; _customDateFrom='2026-12-04'; _customDateTo='2027-01-01';
      _cache.employees=Array.from({length:120},(_,i)=>({id:'FIX'+i,empId:'E'+i,
        name:language==='hi'?'कर्मचारी '+i:'Roster member '+i,managerUid:'synthetic-manager',
        companyId:'synthetic',role:'member',status:'active'}));
      renderSchedule(); _alignSchedColumns();
    },{theme,language});
    const result=await page.evaluate(()=>{
      const tbl=document.querySelector('#schedTbl'), wrap=document.querySelector('#schedWrap');
      wrap.scrollLeft=120;wrap.scrollTop=180;
      const rect=el=>el.getBoundingClientRect();
      const month=tbl.querySelector('.sched-month-th[colspan="1"] .sched-month-label');
      const [m,y]=month.children;
      const date=tbl.querySelector('.sched-date-th'),body=tbl.querySelector('td[data-empid]');
      return {sameLine:Math.abs(rect(m).top-rect(y).top)<1,contained:rect(y).right<=rect(month.closest('th')).right+1,
        aligned:Math.abs(rect(date).left-rect(body).left)<1,sticky:getComputedStyle(body.previousElementSibling).position,
        stickyDate:getComputedStyle(date).position, employees:tbl.querySelectorAll('.emp-nm').length,
        ink:readableShiftInk('#16a34a','#fff')};
    });
    expect(result).toMatchObject({sameLine:true,contained:true,aligned:true,sticky:'sticky',stickyDate:'sticky',employees:120,ink:'#000000'});
  });
}

test('device password visibility preserves the entered password and manager rejection stays visible', async ({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(()=>{
    _lang='en';
    showPasswordLoginScreen({id:'synthetic',name:'Test Manager'},'fixture');
  });
  const input=page.locator('#pwlInput');
  const toggle=page.getByRole('button',{name:'Show password'});
  await input.fill('12345');
  await toggle.click();
  await expect(input).toHaveAttribute('type','text');
  await expect(toggle).toHaveAttribute('aria-pressed','true');
  await toggle.click();
  await expect(input).toHaveValue('12345');
  await expect(input).toHaveAttribute('type','password');
  await page.evaluate(()=>{
    document.querySelector('#pwLoginOverlay').remove();
    showStep('mgrReg');
    window._fbCall=async()=>{throw Object.assign(Error('Please enter a company name'),{code:'functions/invalid-argument'});};
  });
  await page.locator('#mgr-reg-submit').click();
  await expect(page.locator('#mgrRegErr')).toBeVisible();
  await expect(page.locator('#mgr-reg-submit')).toBeEnabled();
});

test('setup checklist reflects completed steps and opens member invitation instructions',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(()=>{
    _lang='en';
    document.querySelector('#tab-home').classList.add('on');
    MP_LAUNCH_ONBOARDING.start();
  });
  const box=page.locator('#mp-first-setup');
  await expect(box.locator('progress')).toHaveAttribute('max','4');
  await expect(box.locator('progress')).toHaveAttribute('value','1');
  await box.getByRole('button',{name:'Invite your members'}).click();
  await expect(page.locator('.mp-invite-steps li')).toHaveCount(3);
  await page.locator('#modalBody').getByRole('button',{name:'Close'}).click();
  await expect(box).toBeVisible();
});

for (const language of ['en','hi']) {
  test('independent Admin entitlements and safe server failures in '+language, async ({page,baseURL})=>{
    await openIsolatedApp(page,baseURL);
    await page.evaluate(async lang=>{
      _lang=lang;
      window.isAdmin=()=>true;
      window.renderTeam=window.renderAdminTeamHierarchy=async()=>{};
      window.calls=[];
      const row={revision:0,effective:{seatLimit:5,active:true},overrides:{},audit:[]};
      window._fbCall=async (name,payload)=>{
        window.calls.push({name,payload});
        if(name==='adminGetManagerEntitlement'){
          if(window.readUnavailable)throw Error('Service unavailable');
          return structuredClone(row);
        }
        if(name!=='adminSetManagerEntitlement')throw Error('Unexpected callable');
        if(window.rejectSave)throw Error('Permission denied');
        for(const [field,value] of Object.entries(payload.changes)){
          row.overrides[field+'Controlled']=value!==null;
          row.overrides[field]=value;
        }
        return {ok:true,revision:++row.revision};
      };
      await openAdminEntitlementModal('fixture-manager','Fixture');
    },language);
    for(const [input,button,key,value] of [['Seat','SaveSeat','seatLimit',12],['Date','SaveDate','validTill','2027-01-31']]){
      await page.locator('#admEnt'+input).fill(String(value));
      await page.locator('#admEntReason').fill('Synthetic audit');
      await page.locator('#admEnt'+button).click();
      await expect(page.locator('#admEntStatus')).toHaveText(language==='en'?'Change verified on the server.':'सर्वर पर बदलाव की पुष्टि हुई।');
      const write=await page.evaluate(()=>window.calls.filter(x=>x.name==='adminSetManagerEntitlement').at(-1));
      expect(write.payload.changes).toEqual({[key]:value});
    }
    await page.evaluate(()=>window.rejectSave=true);
    await page.locator('#admEntReason').fill('Synthetic failure');
    await page.locator('#admEntClearSeat').click();
    await expect(page.locator('#admEntStatus')).toContainText('Permission denied');
    await expect(page.locator('#admEntDate')).toHaveValue('2027-01-31');
    await page.evaluate(async()=>{window.readUnavailable=true;await openAdminEntitlementModal('fixture-manager','Fixture')});
    await expect(page.locator('#modalBody [role="alert"]')).toContainText('Service unavailable');
    await expect(page.locator('#admEntSaveSeat')).toHaveCount(0);
  });
}

test('payment plans keep automatic checkout disabled with a configured catalogue',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(async()=>{
    _lang='en';
    const commercial=MP_CATALOG.seed();
    commercial.taxMode='included';
    commercial.plans.find(p=>p.id==='team').links.monthly='https://pages.razorpay.com/fixture';
    await openMemberPayPlans('monthly',{enabled:true,commercial,paymentMode:'dynamic_api',
      manpowerMerchantAuthorized:true,activationMode:'automatic'});
  });
  await expect(page.locator('.mp-plan-card').first()).toBeVisible();
  await page.locator('[data-plan-period="annual"]').click();
  await expect(page.locator('[data-plan-period="annual"]')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('.mp-plan-dialog [data-mp-automatic],.mp-plan-dialog a[data-mp-checkout]')).toHaveCount(0);
  expect(await page.evaluate(()=>MP_CFG.PAYMENT_COLLECTION_ENABLED)).toBe(false);
});

test('server Manager override controls roster limit and expiry independently of billing',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  const state=await page.evaluate(async()=>{
    window._fbCall=async()=>({enabled:false,seatLimit:11,paidUntil:'2026-12-01T18:29:59Z',
      managerEntitlementOverride:{validTillControlled:true,expired:true}});
    await _loadCommercialEntitlement();
    return {limit:await _getMyTeamSizeLimit(),schedule:_paymentAccessState('schedule'),
      home:_paymentAccessState('home'),training:_paymentAccessState('train')};
  });
  expect(state).toEqual({limit:11,schedule:'expired',home:'allowed',training:'expired'});
});

function measureScheduleGeometry(){
  const table=document.querySelector('#schedTbl');
  const dates=[...table.querySelectorAll('.sched-date-th')].map(th=>th.getBoundingClientRect());
  const rows=[...table.tBodies[0].rows].filter(row=>!row.classList.contains('sec-row'));
  let error=0;
  function check(span,left,right){
    error=Math.max(error,Math.abs(span.left-left),Math.abs(span.right-right));
  }
  let start=0;
  for(const header of table.tHead.querySelectorAll('th[colspan]')){
    check(header.getBoundingClientRect(),dates[start].left,dates[start+header.colSpan-1].right);
    start+=header.colSpan;
  }
  for(const row of rows){
    dates.forEach((date,i)=>{
      const cell=row.cells[i+1];
      check(cell.getBoundingClientRect(),date.left,date.right);
      if(row.matches('.coverage-row,.count-total') || cell.querySelector('.shc')){
        const range=document.createRange();
        const badge=cell.querySelector('.shc');
        range.selectNodeContents(cell);
        const ink=badge?.getBoundingClientRect() || range.getBoundingClientRect();
        if(ink.width){
          const offset=Math.abs((ink.left+ink.right-date.left-date.right)/2);
          error=Math.max(error,offset);
        }
      }
    });
  }
  return error;
}

for (const width of [390,768,1440]) {
  test('frozen schedule edges and coverage rows across three months at '+width+'px',async({page,baseURL})=>{
    await page.setViewportSize({width,height:900});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(()=>{
      document.querySelector('#tab-schedule').classList.add('on');
      const original=getShiftConfigSync;
      window.getShiftConfigSync=(...args)=>({...original(...args),timeLegendEnabled:true});
      _customRangeActive=true; _customDateFrom='2026-11-20'; _customDateTo='2027-01-10';
      _cache.employees=[{id:'FIX',empId:'F',name:'Fixture',companyId:'synthetic',managerUid:'synthetic-manager',role:'member',status:'active'}];
    });
    for(const theme of ['light','dark'])for(const lang of ['hi','en']){
      await page.evaluate(({theme,lang})=>{
        _lang=lang;
        document.body.classList.toggle('light',theme==='light');
        document.body.classList.toggle('dark',theme==='dark');
        _cache.overrides={'FIX_2026-12-31':'G'};
        renderSchedule();
        document.querySelector('#schedWrap').scrollIntoView({block:'center'});
      },{theme,lang});
      for(const fraction of [0,.5,1,.5,0]){
        const result=await page.evaluate(async fraction=>{
          const w=document.querySelector('#schedWrap'),t=document.querySelector('#schedTbl');
          w.scrollLeft=fraction*(w.scrollWidth-w.clientWidth);
          await new Promise(requestAnimationFrame);
          const clock=t.querySelector('.sched-hrs-th'),bounds=w.getBoundingClientRect();
          const frozen=clock?[clock,...t.querySelectorAll('tbody td.sched-hrs-col')]:[];
          const near=(a,b)=>Math.abs(a-b)<=1;
          const visible=el=>{
            const r=el.getBoundingClientRect();
            return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
          };
          const left=t.querySelector('td[data-empid]').previousElementSibling;
          const rows=[...t.querySelectorAll('.coverage-row,.count-total')];
          const dates=t.querySelectorAll('th.sched-date-th');
          const bar=document.querySelector('#multiSelectBar');
          _positionMultiSelectBar(bar);
          const clockVisible=!!clock&&visible(clock.querySelector('span'));
          bar.style.display='none';
          return {scrollable:w.scrollWidth>w.clientWidth,months:t.querySelectorAll('.sched-month-label').length,
            clockVisible,edges:frozen.every(cell=>{
              const css=getComputedStyle(cell);
              return near(cell.getBoundingClientRect().right,bounds.right-w.clientLeft) && css.position==='sticky' &&
                css.backgroundColor.startsWith('rgb(') && visible(cell);
            }),left:near(left.getBoundingClientRect().left,bounds.left+w.clientLeft)&&visible(left),
            rows:rows.length>1&&rows.every(row=>row.cells.length===dates.length+(clock?2:1)&&
              [...dates].every((th,i)=>near(th.getBoundingClientRect().x,row.cells[i+1].getBoundingClientRect().x))),
            hr:clock?t.rows[t.rows.length-1].lastElementChild.textContent:null};
        },fraction);
        expect(await page.evaluate(measureScheduleGeometry)).toBeLessThanOrEqual(1);
        expect(result).toEqual({scrollable:true,months:3,clockVisible:width>768,edges:true,left:true,rows:true,hr:width>768?'HR':null});
      }
    }
  });
}

test('Admin row actions use only approved Manager profile account UIDs',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  const observed=await page.evaluate(async()=>{
    window.isAdmin=()=>true;
    SESSION.authUid='fixture-admin';
    const phone='9000000001',uid='auth-manager-fixture';
    const approved={role:'manager',accountUid:uid,status:'approved'};
    const profiles={
      [phone]:approved,
      '9000000002':{...approved,role:'member',accountUid:'auth-member'},
      '9000000003':{...approved,accountUid:'9000000003'},
      '9000000004':{...approved,status:'revoked',accountUid:'revoked-manager'},
      '9000000005':{...approved,accountUid:''}
    };
    _cache.mobileUsers=profiles;
    window._paymentStatusCache={'9000000006':approved};
    const action=key=>{
      const host=document.createElement('div');
      host.innerHTML=_mobileActionButtons(key,'Fixture','approved');
      return host.querySelector('[data-ent-manager]')?.dataset.entManager||null;
    };
    const mobileTargets=[...Object.keys(profiles),'9000000006'].map(action);
    const requests=[];
    window.fbGet=async path=>path==='mobileUsers'?profiles:null;
    window._fbCall=async(name,payload)=>{
      if(name==='readRosterData')return {teams:[uid,'auth-member','9000000003','unknown'].map(uid=>({
        uid,name:uid,mobile:phone,companyId:'synthetic',members:[],pending:[]
      })),unassigned:[]};
      requests.push([name,payload.managerUid]);
      return {revision:1,effective:{},overrides:{},audit:[]};
    };
    await renderAdminTeamHierarchy();
    const host=document.querySelector('#adminTeamHierarchySection');
    const targets=[...host.querySelectorAll('[data-roster-op="entitlement"]')];
    targets[0]?.click();
    await Promise.resolve();
    const mobile=document.createElement('div');
    mobile.innerHTML=_mobileActionButtons(phone,'Fixture','approved');
    document.body.append(mobile);
    mobile.querySelector('[data-ent-manager]').click();
    return {mobileTargets,rosterTargets:targets.map(el=>el.closest('details').dataset.team),requests};
  });
  expect(observed.mobileTargets).toEqual(['auth-manager-fixture',null,null,null,null,null]);
  expect(observed.rosterTargets).toEqual(['auth-manager-fixture']);
  expect(observed.requests).toEqual(Array(2).fill(['adminGetManagerEntitlement','auth-manager-fixture']));
});


test('date boundaries at native Chromium browser zoom levels',async({playwright,baseURL,browserName})=>{
  test.skip(browserName!=='chromium');
  const context=await playwright.chromium.launchPersistentContext('',{
    executablePath:process.env.MP_CHROMIUM_PATH || playwright.chromium.executablePath(),
    viewport:null,baseURL,args:['--window-size=1364,900']
  });
  try{
    const page=await context.newPage();
    const settings=await context.newPage();
    await settings.goto('chrome://settings/appearance');
    await openIsolatedApp(page,baseURL);
    await page.evaluate(()=>{
      document.querySelector('#tab-schedule').classList.add('on');
      _customRangeActive=true;_customDateFrom='2026-11-30';_customDateTo='2027-01-04';
      _cache.employees=[{id:'FIX',empId:'F',name:'Fixture',companyId:'synthetic',managerUid:'synthetic-manager',role:'member',status:'active'}];
      renderSchedule();
    });
    const originalWidth=await page.evaluate(()=>innerWidth);
    for(const factor of [1,1.25,1.5,2]){
      await settings.evaluate(z=>chrome.settingsPrivate.setDefaultZoom(z),factor);
      await page.waitForFunction(({originalWidth,factor})=>Math.abs(innerWidth-originalWidth/factor)<=2,{originalWidth,factor});
      for(const fraction of [0,.5,1]){
        await page.evaluate(async f=>{
          const wrap=document.querySelector('#schedWrap');
          wrap.scrollLeft=f*(wrap.scrollWidth-wrap.clientWidth);
          await new Promise(requestAnimationFrame);
        },fraction);
        expect(await page.evaluate(measureScheduleGeometry)).toBeLessThanOrEqual(1);
      }
    }
  }finally{await context.close();}
});

test('Manager can review effective overrides and select a manual plan on mobile',async({page,baseURL})=>{
  await page.setViewportSize({width:360,height:640});
  await openIsolatedApp(page,baseURL);
  await page.evaluate(async()=>{
    _lang='en';
    const commercial=MP_CATALOG.seed();
    window._fbCall=async()=>({enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75,
      managerEntitlementOverride:{seatLimitControlled:true,validTillControlled:true}});
    window.fbGet=async()=>Object.fromEntries(Array.from({length:31},(_,i)=>[i,{managerUid:SESSION.authUid,companyId:SESSION.companyId}]));
    window.MP_PUBLIC_OFFER={load:async()=>commercial};
    await openMemberPayPlans('monthly',{});
  });
  const dialog=page.locator('.mp-plan-dialog');
  await expect(dialog).toContainText('My Subscription');
  await expect(dialog).toContainText('75 (set by Admin)');
  await expect(dialog.locator('dd').nth(2)).toHaveText('31');
  await expect(dialog.locator('dd').nth(3)).toHaveText('Unavailable');
  await expect(dialog.getByRole('button',{name:'Downgrade'})).toBeDisabled();
  await expect(dialog.getByRole('button',{name:'Renew'})).toBeEnabled();
  await dialog.getByRole('button',{name:'Upgrade'}).click();
  await expect(dialog.locator('[data-plan-selection]')).toContainText('Business · Monthly');
  await dialog.locator('[data-plan-support]').scrollIntoViewIfNeeded();
  await expect(dialog.locator('[data-plan-support]')).toBeInViewport();
  await expect(dialog.locator('a[data-mp-checkout], [data-mp-automatic]')).toHaveCount(0);
});

test('My Shift renders confirmed edits, serializes rapid saves and retains a failed edit',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  const state=await page.evaluate(async()=>{
    _lang='en';_currentTab='myshift';
    const employee={id:'SYNMAN',name:'Synthetic'};
    window.myEmp=()=>employee;window.canEditSchedule=()=>true;
    window._ensureWriteAuth=async()=>true;
    window._confirmSavedShifts=()=>{};window._saveShiftChangesBackground=async()=>{};
    const key='SYNMAN_2026-12-31';
    _cache.overrides={[key]:'G'};invalidateShiftCache();
    const view=[];
    window.renderMyShift=()=>view.push(getShift(employee,'2026-12-31'));
    const calls=[];
    let finish;
    window._fbCall=(name,payload)=>new Promise((resolve,reject)=>{
      calls.push(payload.updates[key]);finish=ok=>ok?resolve({ok:true}):reject(Error('offline'));
    });
    const stage=(from,to)=>stageSingleShiftChange(employee.id,employee.name,'2026-12-31',from,to);
    async function waitFor(predicate){
      for(let i=0;i<200;i++){if(predicate())return;await new Promise(r=>setTimeout(r,5));}
      throw Error('Expected save lifecycle transition');
    }
    stage('G','D');await waitFor(()=>calls.length===1);
    stage('G','N');finish(true);await waitFor(()=>calls.length===2);
    const first=view.slice();
    finish(true);await waitFor(()=>!_shiftSaveInFlight);
    const shared=getShift(employee,'2026-12-31');
    stage('N','A');await waitFor(()=>calls.length===3);
    finish(false);await waitFor(()=>!_shiftSaveInFlight);
    return {first,shared,visible:view.at(-1),calls,pending:_pendingShiftChanges['SYNMAN__2026-12-31'].newShift,
      final:getShift(employee,'2026-12-31')};
  });
  expect(state).toMatchObject({shared:'N',visible:'N',calls:['D','N','A'],pending:'A',final:'N'});
  expect(state.first).toContain('D');
});

test('notification detail opt-in is saved per account without changing reminder timing',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(()=>{_lang='en';MP_PUSH.openSettings()});
  await expect(page.locator('#mp-push-details')).not.toBeChecked();
  await page.locator('#mp-push-details').check();
  await page.locator('#mp-push-save').click();
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mp_push_prefs_'+SESSION.authUid))?.privacy)).toBe(false);
  await page.evaluate(()=>{closeModal();_lang='hi';MP_PUSH.openSettings()});
  await expect(page.locator('#mp-push-details')).toBeChecked();
  await expect(page.locator('#mp-reminder-first-minutes')).toHaveValue('30');
  await expect(page.locator('.mp-push-private')).toContainText('शिफ्ट और समय');
});

test('Manager registration text contrast and schedule employee display codes',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(()=>{
    document.getElementById('loginScreen').classList.add('show');
    document.getElementById('loginScreen').style.setProperty('display','flex','important');
    document.getElementById('loginStepManagerReg').style.display='flex';
  });
  for(const light of [true,false]){
    await page.evaluate(light=>document.body.classList.toggle('light',light),light);
    const input=page.locator('#mgrName');
    await input.fill('Synthetic Manager');
    const [text,bg]=await input.evaluate(el=>{
      const style=getComputedStyle(el);
      return [style.webkitTextFillColor,style.backgroundColor];
    });
    const luminance=color=>color.match(/\d+/g).slice(0,3).map(Number).reduce((total,n,i)=>{
      const s=n/255;
      return total+[.2126,.7152,.0722][i]*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4);
    },0);
    const values=[luminance(text),luminance(bg)].sort((a,b)=>a-b);
    expect((values[1]+.05)/(values[0]+.05)).toBeGreaterThanOrEqual(4.5);
  }
  const codes=await page.evaluate(()=>{
    const key='-0123456789abcdefghi';
    _cache.employees=[{id:key,empId:key,name:'Synthetic Manager',companyId:'synthetic',managerUid:'synthetic-manager',status:'active'}];
    renderSchedule();
    return [document.querySelector('#schedTbl .emp-id')?.textContent,scheduleEmployeeCode({id:key,empId:'STAFF-17'})];
  });
  expect(codes).toEqual(['','STAFF-17']);
});

test('backup preserves array and sparse numeric day keys across December and January',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  const downloaded=page.waitForEvent('download');
  await page.evaluate(async()=>{
    const schedules={'2025_12':{E1:{30:'N'}},'2026_01':{E1:['D']}};
    await downloadBackupExcel({members:[{id:'E1',name:'Fixture'}],schedules},'SyntheticBackup.xlsx');
  });
  const file=await downloaded;
  expect(file.suggestedFilename()).toBe('SyntheticBackup.xlsx');
  const bytes=Array.from(require('node:fs').readFileSync(await file.path()));
  const shifts=await page.evaluate(bytes=>{
    const book=XLSX.read(new Uint8Array(bytes),{type:'array'});
    const [headers,employee]=XLSX.utils.sheet_to_json(book.Sheets.Backup,{header:1,defval:''});
    return ['2025-12-30','2025-12-31','2026-01-01'].map(date=>employee[headers.indexOf(date)]);
  },bytes);
  expect(shifts).toEqual(['','N','D']);
});
test('Manager subscription uses callable base, effective values and usage independently',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.setViewportSize({width:360,height:640});
  await page.evaluate(async()=>{
    _lang='en';
    window.fbGet=async()=>{throw Error('Unexpected roster read')};
    window._fbCall=async()=>({enabled:true,paidUntil:null,seatLimit:99,subscription:{
      plan:{id:'plant',label:'Plant',period:'annual'},base:{capacity:60,validUntil:'2027-03-31'},
      effective:{capacity:40,validUntil:'2020-01-01',active:false},usage:{activeEmployees:31},status:'expired',
      overrides:{capacityApplied:true,validityApplied:true}
    }});
    await openMemberPayPlans('monthly',{commercial:MP_CATALOG.seed()});
  });
  const dialog=page.locator('.mp-plan-dialog');
  await expect(dialog.locator('dd')).toHaveText(['Plant','40 (set by Admin)','31','31/3/2027','1/1/2020 (set by Admin)','60','Annual','Inactive','Unavailable','Expired']);
  await expect(dialog.getByRole('button',{name:'Downgrade'})).toBeDisabled();
  await dialog.getByRole('button',{name:'Upgrade'}).click();
  await expect(dialog.locator('[data-plan-selection]')).toContainText('manual payment');
  await expect(dialog.locator('[data-mp-automatic]')).toHaveCount(0);
});


test('only verified Manager purchase expiry supplies the purchased date',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  for(const [purchased,expected] of [[null,'Unavailable'],['2027-04-30T18:29:59.999Z','30/4/2027'],['2027-04-30','Unavailable']]){
    await page.evaluate(async value=>{
      _lang='en';
      window._fbCall=async()=>({enabled:true,paidUntil:'2029-03-31',subscription:{
        base:{validUntil:'2029-03-31'},effective:{validUntil:'2020-01-01',active:false},
        overrides:{validityApplied:true},status:'expired',purchased:{validUntil:value}
      }});
      await openMemberPayPlans('monthly',{commercial:MP_CATALOG.seed()});
    },purchased);
    await expect(page.locator('dt').filter({hasText:'Purchased validity'}).locator('+ dd')).toHaveText(expected);
  }
  await page.evaluate(async()=>{
    SESSION.role='member';
    await openMemberPayPlans();
  });
  await expect(page.locator('#modalBody')).toContainText('Your Manager handles the team subscription');
  await expect(page.getByText('Purchased validity',{exact:true})).toHaveCount(0);
});

for(const legacy of [true,false]){
  test('billing switches are local and discard stale Manager data: '+(legacy?'legacy':'structured'),async({page,baseURL})=>{
    await openIsolatedApp(page,baseURL);
    await page.evaluate(async legacy=>{
      _lang='en';
      window.billingReads={calls:0,rosters:0};
      window.fixtureCapacity=31;
      window.fbGet=async path=>{if(path==='employees')billingReads.rosters++;return {}};
      window._fbCall=async()=>{billingReads.calls++;return {enabled:true,seatLimit:fixtureCapacity,
        ...(!legacy && {subscription:{effective:{capacity:fixtureCapacity},usage:{activeEmployees:0}}})}};
      await openMemberPayPlans('monthly',{commercial:MP_CATALOG.seed()});
    },legacy);
    const dialog=page.locator('.mp-plan-dialog');
    for(const period of ['annual','monthly','annual']){
      await dialog.locator('[data-plan-period="'+period+'"]').click();
      await expect(dialog.locator('[data-plan-price=team]')).toContainText(period==='annual'?'Annual':'Monthly');
    }
    expect(await page.evaluate(()=>billingReads)).toEqual({calls:1,rosters:legacy?1:0});
    await page.evaluate(()=>{fixtureCapacity=54;_invalidateCommercialEntitlement()});
    await expect(dialog.locator('dd')).toHaveCount(0);
    await dialog.getByRole('button',{name:'Reload subscription details'}).click();
    await expect(dialog.locator('dd').nth(1)).toHaveText('54');
    await page.evaluate(async()=>{fixtureCapacity=55;await _loadCommercialEntitlement()});
    await expect(dialog.locator('dd')).toHaveCount(0);
    await dialog.getByRole('button',{name:'Reload subscription details'}).click();
    await expect(dialog.locator('dd').nth(1)).toHaveText('55');
    await page.evaluate(()=>{
      SESSION.authUid='new-user';SESSION.role='member';window._fbAuth.currentUser.uid='new-user';
      document.dispatchEvent(new CustomEvent('mp-firebase-auth',{detail:{uid:'new-user'}}));
    });
    await expect(dialog.locator('dd')).toHaveCount(0);
    await dialog.getByRole('button',{name:'Reload subscription details'}).click();
    await expect(page.locator('#modalBody')).toContainText('Your Manager handles the team subscription');
    expect(await page.evaluate(()=>billingReads.calls)).toBe(4);
  });
}

for (const language of ['en', 'hi']) {
  for (const theme of ['light', 'dark']) {
    test(`mobile calendar, week navigation and billing controls in ${language} ${theme}`, async ({page, baseURL}) => {
      await page.setViewportSize({width:360, height:640});
      await openIsolatedApp(page, baseURL);
      await page.evaluate(({language, theme}) => {
        _lang = language;
        localStorage.setItem('mp_theme', theme);
        initTheme();
        applyLang();
        window.myEmp = () => ({id:'SYNMAN'});
        openShiftCalendarDownload();
      }, {language, theme});
      const hi = language === 'hi';
      await expect(page.locator('body')).toHaveClass(new RegExp(theme));
      const first = page.getByLabel(hi ? 'शुरुआती महीना' : 'From month');
      const last = page.getByLabel(hi ? 'अंतिम महीना' : 'To month');
      await expect(first).toBeVisible();
      await expect(last).toBeVisible();
      await expect(page.getByRole('button', {name:hi ? 'कैलेंडर डाउनलोड करें' : 'Download Calendar'})).toBeInViewport();
      await page.getByRole('button', {name:hi ? 'रद्द' : 'Cancel', exact:true}).click();
      await page.evaluate(() => document.getElementById('tab-schedule').classList.add('on'));
      await expect(page.locator('#tab-schedule .sched-nav button').first()).toHaveAccessibleName(hi ? 'पिछला सप्ताह' : 'Previous week');
      await expect(page.locator('#resetRangeBtn')).toHaveAttribute('aria-label', hi ? 'चुनी गई तारीखें हटाएँ' : 'Reset date range');
      await page.evaluate(async () => {
        window._fbCall = async () => ({enabled:true, subscription:{usage:{activeEmployees:0}}});
        await openMemberPayPlans('monthly', {commercial:MP_CATALOG.seed()});
      });
      const period = page.getByRole('group', {name:hi ? 'बिलिंग अवधि' : 'Billing period'});
      const annual = period.getByRole('button', {name:hi ? 'वार्षिक' : 'Annual'});
      await annual.click();
      await expect(annual).toHaveAttribute('aria-pressed', 'true');
    });
  }
}

for (const lang of ['en','hi']) for (const theme of ['light','dark']) {
  test(`workflow form labels and keyboard filters in ${lang} ${theme}`, async ({page,baseURL}) => {
    await openIsolatedApp(page,baseURL);
    await page.evaluate(({lang,theme}) => {
      _lang=lang;localStorage.setItem('mp_theme',theme);initTheme();applyLang();
      window.myEmp=()=>({id:'SYNMAN',name:'Synthetic'});
      window.canEditSchedule=()=>true;
      document.querySelector('#tab-leave').classList.add('on');
    },{lang,theme});
    const hi=lang==='hi';
    const pending=page.locator('#leaveFilter button').filter({has:page.locator('#lfCountPending')});
    await pending.focus();await pending.press('Enter');
    await expect(pending).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#lfCountAll')).toHaveCount(1);
    await page.evaluate(()=>openLeaveForm());
    await page.locator('#lv_type').selectOption('C-Off');
    await expect(page.getByLabel(hi?'किस तारीख को काम किया था?':'Date worked for Comp-Off')).toBeVisible();
    await page.evaluate(()=>{closeModal();document.querySelector('#tab-reports').classList.add('on');});
    const warning=page.locator('#reportFilter button').filter({hasText:hi?'चेतावनी':'Warning'});
    await warning.focus();await warning.press('Space');await expect(warning).toHaveAttribute('aria-pressed','true');
    await page.evaluate(()=>openScheduleBuilder());
    await expect(page.getByLabel(hi?'महीना चुनें':'Select Month')).toBeVisible();
    await page.locator('#sbRangeCustom').click();
    await expect(page.locator('#sbRangeCustom')).toHaveAttribute('aria-pressed','true');
    await expect(page.locator('#sb_dayFrom')).toHaveAccessibleName(/From/);
    await page.evaluate(()=>{closeModal();openMinManpowerCalc();});
    await expect(page.locator('#mpW_shifts')).toHaveAccessibleName(hi?/शिफ्ट/:/Shifts/);
    await page.evaluate(()=>{closeModal();openEditProfileModal();});
    await expect(page.locator('#profileDobInput')).toHaveAccessibleName(hi?/जन्म तिथि/:/Date of Birth/);
    await page.evaluate(()=>{closeModal();window._fbCall=async(name,data)=>{
      if(name!=='writeEmployee'||data.importRoster.preview!==true)throw Error('Unexpected fixture request');
      return {fingerprint:'synthetic',results:data.importRoster.rows.map(row=>({row:row.row,status:'created'}))};
    };openExcelUpload();});
    await expect(page.locator('#dlSchedTemplateBtn')).toContainText(hi?'30 नमूना कर्मचारी':'30 sample employees');
    const download = page.waitForEvent('download');
    await page.locator('#dlSchedTemplateBtn').click();
    const template = await download;
    expect(template.suggestedFilename()).toMatch(/30Emp\.xlsx$/);
    await page.locator('#excelUploadDropZone').focus();
    const chooser = page.waitForEvent('filechooser');
    await page.keyboard.press('Enter');
    await (await chooser).setFiles({name:template.suggestedFilename(),mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:require('fs').readFileSync(await template.path())});
    await expect(page.locator('#mp-confirm-excel')).toBeEnabled();
    await expect(page.locator('#mp-confirm-excel')).toHaveAccessibleDescription(hi?/जाँच पूरी हुई/:/Validation passed/);
    await page.evaluate(async()=>{
      closeModal();
      document.getElementById('tab-diary').classList.add('on');
      wdSetWorkspace(true);
      await renderWorkDiary();
    });
    await page.locator('.wd-draw-toggle').first().click();
    await expect(page.locator('.wd-ink-colors').first()).toHaveAccessibleName(hi?'चित्र के रंग':'Drawing colours');
  });
}

for (const [language, theme, width, days, valid, expired] of [
  ['en', 'light', 320, 31, '2026-12-05', '2026-12-04'],
  ['hi', 'dark', 390, 14, '2026-12-22', '2026-12-21'],
  ['hi', 'light', 768, 31, '2026-12-05', '2026-12-04'],
  ['en', 'dark', 1280, 14, '2026-12-22', '2026-12-21']
]) {
  test(`Comp-Off validates date before staging at ${width}px in ${language}/${theme}`, async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 844 });
    await openIsolatedApp(page, baseURL);
    await page.evaluate(async ({ language, theme, days }) => {
      _lang = language;
      localStorage.setItem('mp_theme', theme);
      initTheme();
      applyLang();
      window.getShiftConfig = async () => ({ compOffLookbackDays: days });
      window.getShiftConfigSync = () => ({ compOffLookbackDays: days });
      window.staged = [];
      window.stageSingleShiftChange = (...args) => window.staged.push(args);
      await openCompOffDetails('SYNMAN', 'Asha Example', '2027-01-05', 'G');
    }, { language, theme, days });
    await page.locator('[data-val="OTHER"]').click();
    const date = page.locator('#coManualDateInput');
    const reason = page.locator('#coReasonText');
    await reason.fill('Synthetic duty');
    for (const invalid of ['', expired, '2027-01-05', '2027-01-06']) {
      await date.fill(invalid);
      await page.locator('#coConfirm').click();
      await expect(date).toBeFocused();
      await expect(date).toHaveAttribute('aria-invalid', 'true');
      await expect(page.locator('#coDateError')).toContainText(invalid ? String(days) :
        language === 'en' ? 'Select the date worked' : 'काम की तारीख चुनें');
      await expect(reason).toHaveValue('Synthetic duty');
      expect(await page.evaluate(() => window.staged)).toEqual([]);
    }
    await date.fill(valid);
    await page.locator('#coConfirm').click();
    await expect(page.locator('#compOffModal')).toHaveCount(0);
    expect(await page.evaluate(() => window.staged)).toEqual([
      ['SYNMAN', 'Asha Example', '2027-01-05', 'G', 'C/O', { workedDate: valid, reason: 'Synthetic duty', holiName: null }]
    ]);
  });
}

test('Guide exposes the active machine step and text keyboard', async ({page,baseURL}) => {
  await page.setViewportSize({width: 320, height: 700});
  await openIsolatedApp(page,baseURL);
  await page.evaluate(() => { openMinManpowerCalc(); _mpCalcGo(1); });
  await expect(page.locator('.mp-guide-steps li')).toHaveCount(6);
  await expect(page.locator('.mp-guide-steps li').nth(1)).toHaveAttribute('aria-current','step');
  const name = page.locator('#mpW_mcName_0');
  await expect(name).toHaveAttribute('inputmode','text');
  await expect(name).toHaveAccessibleName(/machine|मशीन/i);
  await name.fill('Synthetic press');
  await page.evaluate(() => { _lang = 'hi'; applyLang(); });
  await expect(name).toHaveValue('Synthetic press');
  await page.locator('button[onclick="_mpCalcAddMachine()"]').click();
  await expect(page.locator('#mpW_mcName_1')).toBeVisible();
  await page.locator('button[onclick="_mpCalcGo(1)"]').click();
  await page.locator('button[onclick="_mpCalcGo(-1)"]').click();
  await expect(name).toHaveValue('Synthetic press');
  await expect(page.locator('#mpW_mcCount_0')).toHaveAttribute('inputmode','numeric');
});

for (const [lang,theme,width,height] of [['en','light',375,710],['hi','dark',430,740],['hi','light',412,780],['en','dark',844,390]]) {
  test(`Leave balance scroll and Builder range fit at ${width}px in ${lang}/${theme}`, async ({page,baseURL}) => {
    await page.setViewportSize({width,height});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(async ({lang,theme}) => {
      _lang=lang; localStorage.setItem('mp_theme',theme); initTheme(); applyLang();
      window.canEditSchedule=()=>true;
      window.fbGet=async key=>key.startsWith('leaveQuotas/')?{CL:13, CO:3}:null;
      await openLeaveBalanceModal();
    },{lang,theme});
    const list=page.locator('.mp-balance-list');
    await expect(list).toContainText(lang==='hi'?'आकस्मिक अवकाश':'Casual Leave');
    await expect(list).toContainText('13');
    await list.focus();
    await list.press('End');
    await page.locator('#overlay button.cancel-btn').click();
    await page.evaluate(()=>openScheduleBuilder());
    await page.locator('#sbRangeCustom').click();
    for(const id of ['sb_dayFrom','sb_dayTo']){
      const bounds=await page.locator('#'+id).boundingBox();
      expect(bounds.x).toBeGreaterThanOrEqual(0);
      expect(bounds.x+bounds.width).toBeLessThanOrEqual(width);
    }
  });
}

for (const [role,lang,theme,width] of [
  ['manager','en','light',320],['member','hi','dark',390],
  ['independent','en','dark',768],['admin','hi','light',1280]
]) {
  test(`Profile and handover controls for ${role} at ${width}px`, async ({page,baseURL}) => {
    await page.setViewportSize({width,height:844});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(({role,lang,theme})=>{
      SESSION.role=role==='independent'?'member':role; SESSION.individual=role==='independent';
      SESSION.name='Synthetic Reviewer'; SESSION.authUid='';
      const emp={id:'SYNMAN',name:SESSION.name,companyId:'synthetic',status:'active'};
      window.getEmps=()=>[emp]; window.myEmp=()=>emp;
      _lang=lang; localStorage.setItem('mp_theme',theme); initTheme(); applyLang();
      showProfile();
    },{role,lang,theme});
    const logout=page.locator('#overlay [onclick="doLogout()"]');
    await expect(logout).toHaveAccessibleName(lang==='hi'?/लॉग आउट/:/Logout/);
    await expect(logout).not.toHaveClass(/danger/);
    await expect(page.locator('#overlay [onclick="openDeleteAccountModal()"]')).toHaveClass(/danger/);
    await page.evaluate(()=>{closeModal();openShiftHandoverForm();});
    const field=page.locator('#shiftHandoverForm textarea').first();
    await expect(field).toHaveAccessibleName(/\S/);
    await field.fill('Synthetic handover');
    await expect(field).toHaveValue('Synthetic handover');
    await expect(page.locator('#hoPhoto')).toHaveAccessibleName(lang==='hi'?/फोटो/:/Photo/);
  });
}

for (const [lang,width] of [['hi',360],['en',1280]]) {
  test(`Generated Builder preview keeps weekly off at ${width}px`,async({page,baseURL})=>{
    await page.setViewportSize({width,height:850});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(lang=>{
      _lang=lang;applyLang();
      const emp={id:'fixture1',name:'Synthetic Operator',empId:'TEST01',status:'active',woff:'SUN',sec:'M1'};
      window.getEmps=()=>[emp];window.getSchedules=()=>({});window.getLeaves=()=>[];
      window.getShift=()=>'';window.loadCustomEmpOrder=async()=>{};window.canEditSchedule=()=>true;
      window.previewWrites=[];
      for(const key of ['fbSet','fbUpdate','fbPush','_fbCall'])window[key]=(...args)=>{window.previewWrites.push(key);throw Error('Unexpected fixture write');};
      openScheduleBuilder();
    },lang);
    await page.locator('#sb_month').selectOption('2027-01');
    await page.locator('#sbOpenBtn').click();
    const sunday=page.locator('#sb_tbody [data-day="2"]').first();
    await expect(sunday).toBeAttached();
    await page.locator('button[onclick^="autoGenSchedule"]').click();
    await expect(sunday).toHaveAttribute('data-val','O');
    await expect(page.locator('#sb_tbody [data-day="3"]').first()).toHaveAttribute('data-val',/^[A-Z]+$/);
    await expect(page.locator('#sbSaveBtn')).toBeVisible();
    expect(await page.evaluate(()=>window.previewWrites)).toEqual([]);
  });
}

for (const [lang,theme,width] of [['en','light',320],['hi','dark',390],['hi','light',768],['en','dark',1280]]) {
  test(`Dashboard, navigation filters and diary controls fit at ${width}px`,async({page,baseURL})=>{
    await page.setViewportSize({width,height:850});
    await openIsolatedApp(page,baseURL);
    await page.evaluate(({lang,theme})=>{
      _lang=lang;localStorage.setItem('mp_theme',theme);initTheme();applyLang();
    },{lang,theme});
    for(const [tab,selector] of [['home','#homeSectionTitle'],['team','.chip'],['reports','.chip'],['diary','#wdPrevDay']]){
      await page.evaluate(tab=>{
        document.querySelectorAll('.tab.on').forEach(el=>el.classList.remove('on'));
        document.getElementById('tab-'+tab).classList.add('on');
      },tab);
      const control=page.locator('#tab-'+tab+' '+selector).first();
      await expect(control).toBeVisible();
      const rect=await control.boundingBox();
      expect(rect.x+rect.width).toBeLessThanOrEqual(width+1);
      if(tab==='home') expect(await control.evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
      else expect(rect.height,tab).toBeGreaterThanOrEqual(44);
      if(tab==='team'){
        await page.evaluate(()=>renderTeam());
        const selected=page.locator('#teamFilter button[aria-pressed="true"]');
        await selected.focus(); await selected.press('Enter');
        await expect(selected).toBeFocused();
      }
    }
    const otp=page.locator('#otpInput');
    await expect(otp).toHaveAttribute('autocomplete','one-time-code');
    await expect(otp).toHaveAttribute('aria-labelledby','loginOtpTitle');
    await expect(page.locator('#loginOtpTitle')).toHaveText(lang==='hi'?'OTP डालें':'Enter OTP');
    await page.evaluate(()=>MP_PUSH.openSettings());
    await expect(page.locator('#mp-push-details')).not.toBeChecked();
    expect((await page.locator('.mp-push-private').boundingBox()).height).toBeGreaterThanOrEqual(44);
  });
}

for (const lang of ['hi','en']) {
  test('Handover requires a linked employee and can recover in '+lang,async({page,baseURL})=>{
    await openIsolatedApp(page,baseURL);
    await page.evaluate(lang=>{
      _lang=lang;applyLang();
      window.getEmps=()=>[{id:'other',name:'Same Name'}]; SESSION.name='Same Name';
      window.handoverWrites=[];
      for (const key of ['fbSet','fbUpdate','fbPush','_fbCall']) window[key]=()=>{window.handoverWrites.push(key);};
      openShiftHandoverForm();
    },lang);
    const retry=page.getByRole('button',{name:lang==='en'?'Try again':'फिर प्रयास करें'});
    await expect(retry).toBeVisible();
    await expect(page.locator('#hoSubmit')).toHaveCount(0);
    await page.evaluate(()=>{window.getEmps=()=>[{id:'SYNMAN',name:'Linked Employee'}];});
    await retry.click();
    await page.locator('.ho-field').first().fill('Synthetic handover');
    await page.evaluate(()=>{window.getEmps=()=>[];});
    await page.locator('#hoSubmit').click();
    await expect(retry).toBeVisible();
    expect(await page.evaluate(()=>window.handoverWrites)).toEqual([]);
  });
}

test('My Shift retries a failed canonical month read on the next render',async({page,baseURL})=>{
  await openIsolatedApp(page,baseURL);
  await page.evaluate(()=>{
    _myShiftMonth=new Date('2026-12-15T12:00:00');
    window._msEnsuredMk=null;
    window._wdEnsuringMonth=false;
    window.monthRequests=[];
    window.myEmp=()=>({id:'SYNMAN',name:'Synthetic'});
    _cache.schedules={'2026_11':{SYNMAN:['B']}};
    window.fbGet=async path=>{
      if (!path.startsWith('schedules/')) return null;
      window.monthRequests.push(path);
      if(window.monthRequests.length===1) throw Error('offline');
      return {SYNMAN:['D']};
    };
    renderMyShift();
  });
  await page.waitForFunction(()=>window.monthRequests.length===1 && !window._wdEnsuringMonth);
  await page.evaluate(()=>renderMyShift());
  await page.waitForFunction(()=>_cache.schedules['2026_12']?.SYNMAN?.[0]==='D');
  expect(await page.evaluate(()=>window.monthRequests)).toEqual(['schedules/2026_12','schedules/2026_12']);
  expect(await page.evaluate(()=>_cache.schedules['2026_11'].SYNMAN)).toEqual(['B']);
});

for (const scenario of ['poll-first', 'exact-first', 'confirmed-edit', 'repeated-polls', 'session-reset']) {
  test('My Shift reconciles a concurrent month read: '+scenario,async({page,baseURL})=>{
    await openIsolatedApp(page,baseURL);
    await page.evaluate(async scenario=>{
      const mk='2026_12', uid=SESSION.authUid, row=id=>({SYNMAN:[id]});
      const callbacks={}, exact=[];
      _myShiftMonth=new Date('2026-12-15T12:00:00');
      window.myEmp=()=>({id:'SYNMAN',name:'Synthetic',empId:'SYN01'});
      window._fbAccess=async (_method,path,cb)=>{
        callbacks[path]=data=>cb({exists:()=>true,val:()=>data});
        return ()=>delete callbacks[path];
      };
      window.fbGet=path=>{
        if(path==='schedules/'+mk) return new Promise(resolve=>exact.push(resolve));
        if(path==='schedules') return Promise.resolve({[mk]:row('A'),'2026_11':row('B')});
        if(path==='employees') return Promise.resolve({SYNMAN:{id:'SYNMAN',empId:'SYN01',name:'Synthetic'}});
        return Promise.resolve(null);
      };
      await initData();
      _currentTab='myshift';
      document.querySelector('#tab-myshift').classList.add('on');
      renderMyShift();
      const settle=()=>new Promise(resolve=>setTimeout(resolve,0));
      const snapshot=()=>({
        reads:exact.length, ensured:window._msEnsuredMk ?? null,
        shift:_cache.schedules?.[mk]?.SYNMAN?.[0] ?? null,
        history:_cache.schedules?.['2026_11']?.SYNMAN?.[0] ?? null
      });
      const poll=shift=>callbacks.schedules({[mk]:row(shift),'2026_11':row('B')});
      let staged;
      if(scenario==='exact-first'){
        exact[0](row('D')); await settle();
        poll('N'); renderMyShift();
      } else {
        if(scenario==='session-reset'){
          _stopVerifiedRoster();
          window._fbAuth.currentUser={uid,isAnonymous:false};
        } else if(scenario==='confirmed-edit') {
          // Mirror the post-save cache replacement that follows a confirmed write.
          _cache.schedules[mk]=row('N'); invalidateShiftCache(); renderMyShift();
        } else {
          poll('N'); renderMyShift();
        }
        exact[0](row(scenario==='poll-first'?'D':'A')); await settle();
        staged=snapshot();
        if(scenario==='repeated-polls') { poll('D'); renderMyShift(); }
        exact[1]?.(row(scenario==='poll-first'?'D':scenario==='repeated-polls'?'A':'N'));
        await settle();
        if(scenario==='repeated-polls'){
          window.retryBeforeRender=snapshot();
          renderMyShift();
          exact[2]?.(row('D')); await settle();
        }
      }
      window.shiftRace={staged,final:snapshot()};
    },scenario);
    const result=await page.evaluate(()=>window.shiftRace);
    const expected={
      'poll-first':{reads:2,shift:'D',ensured:'2026_12',history:'B'},
      'confirmed-edit':{reads:2,shift:'N',ensured:'2026_12',history:'B'},
      'exact-first':{reads:1,shift:'N',ensured:'2026_12',history:'B'},
      'repeated-polls':{reads:3,shift:'D',ensured:'2026_12',history:'B'},
      'session-reset':{reads:1,shift:null,ensured:null,history:null}
    }[scenario];
    expect(result.final).toMatchObject(expected);
    if(scenario==='poll-first'||scenario==='confirmed-edit')
      expect(result.staged).toMatchObject({shift:'N',ensured:null,reads:2});
    if(scenario==='repeated-polls')
      expect(await page.evaluate(()=>window.retryBeforeRender)).toMatchObject({reads:2,shift:'D',ensured:null});
    if(scenario!=='session-reset'){
      await expect(page.locator('#myShiftContent .ms-day:not(.empty)').first()).toHaveAttribute('data-ms-shift',expected.shift);
    }
  });
}
