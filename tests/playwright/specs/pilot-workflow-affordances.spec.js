const { test, expect } = require('@playwright/test');

async function openPilotFixture(page, baseURL, role='manager', lang='en', pending=false) {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin || url.pathname.endsWith('/firebase-init.js'), route => route.abort());
  await page.clock.setFixedTime(new Date('2026-12-12T04:30:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(() => typeof buildNav === 'function' && typeof openTeamRosterSettings === 'function');
  await page.evaluate(async ({role,lang,pending})=>{
    await window.__sectionsReady;
    const uid='synthetic-'+role, manager='synthetic-manager', cid='demo-plant';
    const employee=(id,name,managerUid=manager,section='M1')=>({
      id,empId:id,name,companyId:cid,managerUid,section,sec:section,status:'active',role:'member'
    });
    _cache.employees=[
      {...employee('DEMO-SELF','Test Manager'),role:'manager'},
      employee('DEMO-ASK','Leave requester'),employee('DEMO-COWORKER','Same team colleague'),
      employee('DEMO-DATES','Different dates'),employee('DEMO-CREDIT','Earned a C-Off credit'),
      employee('DEMO-OTHER','Another team colleague','other-manager'),
      employee('DEMO-SECTION','Another department',manager,'M2')
    ];
    SESSION = { authUid:uid,name:'Test role',role,rosterLinked:true,empObjId:role==='member'?'DEMO-ASK':'DEMO-SELF',
      companyId:cid,managerUid:manager,pendingApproval:pending };
    _cache.employees[1].role='member';
    window._fbAuth={currentUser:{uid,isAnonymous:false}};
    const makeLeave=(id,status,from,to,extra={})=>({
      empId:id,empObjId:id,_key:id,empName:id==='DEMO-ASK'?'Leave requester':id,days:2,section:'M1',status,from,to,...extra
    });
    _cache.leaves=[
      makeLeave('DEMO-ASK','pending','2026-12-20','2026-12-21'),
      makeLeave('DEMO-COWORKER','approved','2026-12-21','2026-12-23'),
      makeLeave('DEMO-DATES','approved','2026-12-22','2026-12-23'),
      makeLeave('DEMO-CREDIT','approved','2026-12-21','2026-12-21',{credit:true}),
      makeLeave('DEMO-OTHER','approved','2026-12-20','2026-12-21'),
      makeLeave('DEMO-SECTION','approved','2026-12-20','2026-12-21')
    ];
    const makeReport=(id,type,status,title)=>({_key:id,type,status,title,date:'2026-12-10',aboutId:'DEMO-ASK',
      reportedById:'DEMO-ASK',managerUid:manager,companyId:cid,section:'M1'});
    _cache.reports=[
      makeReport('NCR-1','ncr','pending','Pending guard inspection'),
      makeReport('NCR-2','ncr','approved','Already reviewed inspection'),
      makeReport('WARN-1','warning','pending','Pending discipline report')
    ];
    window.reviewCalls=[];
    window.fbGet=async p=>p==='employees'?Object.fromEntries(_cache.employees.map(e=>[e.id,e])):null;
    window._fbCall=async (name,payload)=>{
      if(name==='removeTeamMembers'){
        reviewCalls.push({action:payload.action,closed:!document.getElementById('overlay').classList.contains('open')});
        if(payload.action==='status')return {status:'not_found'};
        if(payload.action==='preview')return {memberCount:3,fingerprint:'a'.repeat(64)};
        throw Error('Fixture does not allow a removal');
      }
      return {enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75};
    };
    window.MP_PUBLIC_OFFER={load:async()=>MP_CATALOG.seed()};
    _lang=lang;
    document.getElementById('loadingScreen').style.setProperty('display','none','important');
    document.getElementById('loginScreen').style.setProperty('display','none','important');
    document.getElementById('mainHdr').style.display='block';
    document.getElementById('mainContent').style.display='block';
    await buildNav();
  },{role,lang,pending});
}

test('team toolbar sends a Manager through Roster settings to the unchanged read-only review', async ({page,baseURL})=>{
  await openPilotFixture(page,baseURL);
  await page.locator('#nb-more').click();
  await page.getByRole('button',{name:'Team',exact:true}).click();
  const settings=page.locator('#teamRosterSettingsBtn'), removal=page.getByRole('button',{name:'Review removal of all active members (OTP)',exact:true});
  await expect(settings).toBeVisible();
  await expect(page.locator('#teamAddBtn')).not.toContainText(/remove all/i);
  await expect(removal).toHaveCount(0);
  await settings.click();
  await expect(removal).toBeVisible();
  expect(await page.evaluate(()=>reviewCalls)).toEqual([]);
  await removal.click();
  await expect(page.locator('#modalBody')).toContainText('Manager phone OTP re-verification is required.');
  await expect(page.locator('#confirmDeleteAllMembers')).toBeVisible();
  expect(await page.evaluate(()=>reviewCalls)).toEqual([{action:'status',closed:true},{action:'preview',closed:true}]);
  await page.getByRole('button',{name:'Cancel',exact:true}).click();
  await expect(page.locator('#overlay')).not.toHaveClass(/open/);
});

for(const [role,pending,visible] of [['manager',false,true],['member',false,true],['admin',false,true],['guest',false,false],['member',true,false]]){
  test(`Resignation is under Profile for supported roles only: ${role}/${pending}`, async({page,baseURL})=>{
    await openPilotFixture(page,baseURL,role,'en',pending);
    const more=page.locator('#nb-more');
    if(await more.isVisible()){
      await more.click();
      await expect(page.locator('#navMoreGrid')).not.toContainText('Resign');
      await page.evaluate(()=>closeNavMoreSheet());
    }
    await expect(page.locator('#pc-nb-resign')).toHaveCount(0);
    await page.locator('#mainHdr button[aria-label="Profile"]').click();
    const form=page.locator('#modalBody button[onclick*="openResignationForm"]');
    if(visible) {
      await expect(form).toBeVisible();
      await form.click();
      await expect(page.locator('#modalBody .modal-title')).toContainText('Resignation');
      await expect(page.locator('#modalBody')).toContainText('This action is irreversible');
    }else await expect(form).toHaveCount(0);
  });
}

test('an Admin does not acquire bulk roster removal, and a Member has no roster settings', async({page,baseURL})=>{
  await openPilotFixture(page,baseURL,'admin');
  await page.evaluate(()=>_goTabDirect('team'));
  await page.locator('#teamRosterSettingsBtn').click();
  await expect(page.locator('#modalBody')).toContainText('App License / Expiry Date');
  await expect(page.locator('#modalBody .team-btn-delete')).toHaveCount(0);
  await page.evaluate(()=>{closeModal();SESSION.role='member';renderTeam()});
  await expect(page.locator('#teamRosterSettingsBtn')).toHaveCount(0);
  await page.evaluate(()=>openTeamRosterSettings());
  await expect(page.locator('#overlay')).not.toHaveClass(/open/);
  expect(await page.evaluate(()=>reviewCalls)).toEqual([]);
});

test('only approvers see confirmed same-department leave overlaps and pending NCR review', async({page,baseURL})=>{
  await openPilotFixture(page,baseURL);
  await page.evaluate(()=>_goTabDirect('leave'));
  const hint=page.locator('#leaveList [data-leave-overlap]');
  await expect(hint).toHaveCount(1);
  await expect(hint).toContainText('Same team colleague');
  await expect(hint).not.toContainText(/Another team|Another department|Different dates|C-Off credit/);
  await page.evaluate(()=>_goTabDirect('reports'));
  const queue=page.locator('#pendingNcrChip');
  await expect(queue).toBeVisible();
  await queue.click();
  await expect(queue).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#reportList')).toContainText('Pending guard inspection');
  await expect(page.locator('#reportList')).not.toContainText(/Already reviewed|discipline report/);
  await page.evaluate(()=>{SESSION.role='member';SESSION.empObjId='DEMO-ASK';renderReports()});
  await expect(queue).not.toBeVisible();
  await page.evaluate(()=>_goTabDirect('leave'));
  await expect(hint).toHaveCount(0);
});

test('the Manager subscription summary leads with plan, seats and access without enabling automatic checkout', async({page,baseURL})=>{
  await openPilotFixture(page,baseURL,'manager');
  await page.evaluate(()=>openMemberPayPlans('monthly',{commercial:MP_CATALOG.seed()}));
  const dialog=page.locator('.mp-plan-dialog');
  await expect(dialog.locator('[data-subscription-overview]')).toContainText('Plant · Active');
  await expect(dialog.locator('[data-subscription-overview]')).toContainText('5 of 75 seats used');
  await expect(dialog.locator('[data-subscription-overview]')).toContainText('Access until 28/2/2027');
  await expect(dialog).toContainText('For manual payments, support confirms your payment before activation.');
  await dialog.getByRole('button',{name:'Upgrade',exact:true}).click();
  await expect(dialog.locator('[data-plan-selection]')).toContainText('manual payment');
  await expect(dialog.locator('[data-plan-selection] a')).toHaveCount(0);
});

test('Hindi names the settings and review affordances without starting a review',async({page,baseURL})=>{
  await openPilotFixture(page,baseURL,'manager','hi');
  await page.evaluate(()=>_goTabDirect('team'));
  await expect(page.locator('#teamRosterSettingsBtn')).toContainText('रोस्टर सेटिंग');
  await page.locator('#teamRosterSettingsBtn').click();
  await expect(page.locator('#modalBody .team-btn-delete')).toContainText('ओटीपी');
  expect(await page.evaluate(()=>reviewCalls)).toEqual([]);
  await page.evaluate(()=>{closeModal();_goTabDirect('reports');});
  await expect(page.locator('#pendingNcrChip')).toContainText('समीक्षा के लिए NCR');
  await page.locator('#mainHdr .user-chip-profile').click();
  await expect(page.locator('#modalBody button[onclick*="openResignationForm"]')).toContainText('त्यागपत्र');
});

for(const [width,theme,lang] of [[320,'dark','en'],[390,'light','hi'],[1280,'light','en']]){
  test(`Manager Team, Leave and Reports preserve controls at ${width}px (${theme}, ${lang})`,async ({page,baseURL})=>{
    await page.setViewportSize({width,height:840});
    await openPilotFixture(page,baseURL,'manager',lang);
    await page.evaluate(theme=>{
      localStorage.setItem('mp_theme',theme);initTheme();applyLang();
      _cache.reports.push({..._cache.reports[0],type:'imp_info',status:'approved',_key:'NOTICE-DEMO',title:'Fixture operations notice',description:'Fixture operations notice'});
      _goTabDirect('reports');
    },theme);
    const reports=page.locator('#tab-reports'), list=reports.locator('#reportList');
    await expect(reports.locator('#mpAllReportsChip')).toHaveAttribute('aria-pressed','true');
    await expect(list).toContainText('Pending guard inspection');
    await expect(list).not.toContainText('Fixture operations notice');
    await reports.locator('#mpReportNoticesChip').click();
    await expect(reports.locator('#mpReportNoticesChip')).toHaveAttribute('aria-pressed','true');
    await expect(list).toContainText('Fixture operations notice');
    await expect(list).not.toContainText('Pending guard inspection');
    await expect(reports.locator('#impInfoBtn')).toBeVisible();

    await page.evaluate(()=>_goTabDirect('team'));
    const team=page.locator('#tab-team'), first=team.locator('#teamList > .people-team-fold').first();
    const firstHeader=first.locator(':scope > .people-fold-button');
    await expect(firstHeader).toHaveAttribute('aria-expanded','true');
    await expect(first.locator('.card').first()).toBeVisible();
    await firstHeader.focus(); await firstHeader.press('Enter');
    await expect(firstHeader).toHaveAttribute('aria-expanded','false');
    await page.evaluate(()=>{
      document.querySelector('#teamList > .people-team-fold > button').dataset.peopleTestMarker='old';
      renderTeam();
    });
    await expect(team.locator('[data-people-test-marker]')).toHaveCount(0);
    await expect(firstHeader).toHaveAttribute('aria-expanded','false');
    await expect(first.locator('.card').first()).not.toBeVisible();
    await expect(team.locator('.people-team-actions .action-primary')).toHaveCount(1);

    await page.evaluate(()=>_goTabDirect('leave'));
    const leave=page.locator('#tab-leave');
    await expect(leave.locator('#mpLeaveActions #leaveDlBtn')).toBeVisible();
    await expect(leave.locator('#mpLeaveActions [onclick="openCheckMemberLeaveBalance()"]')).toBeVisible();
    await expect(leave.locator('[data-leave-overlap]')).toContainText('Same team colleague');
    await expect(leave.locator('.people-leave-dates').first()).toBeVisible();
    for(const target of [leave.locator('#leaveDlBtn'),leave.locator('.people-actions .action-primary'),leave.locator('#leaveFilter button').first()]){
      expect((await target.boundingBox()).height).toBeGreaterThanOrEqual(43.5);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

