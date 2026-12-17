const { test, expect } = require('@playwright/test');

async function loadPendingFixture(page, baseURL, role = 'manager', lang = 'en') {
  const local = new URL(baseURL).origin;
  await page.route(url => url.origin !== local, route => route.abort());
  await page.route('**/js/config/firebase-init.js*',route=>route.abort());
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof launchApp==='function' && typeof initData==='function');
  await page.evaluate(async ({role,lang})=>{
    await window.__sectionsReady;
    _lang=lang;
    const uid=role==='admin'?'fixture-admin':'fixture-manager';
    SESSION={authUid:uid,uid,role,empObjId:'lead',rosterLinked:true,companyId:'shared',managerId:'',name:'Example Lead'};
    window._fbAuth={currentUser:{uid,isAnonymous:false,getIdTokenResult:async()=>({claims:role==='admin'?{admin:true}:{manager:true}})}};
    const date = '2026-12-15';
    window.pendingFixture={
      employees:{
        lead:{id:'lead',empId:'LEAD1',name:'Example Lead',companyId:'shared',isManagerSelf:true},
        own:{id:'own',empId:'EMP1',name:'Example Operator',managerUid:'fixture-manager',companyId:'shared'},
        outsider:{id:'outsider',empId:'EMP2',name:'Other Team Employee',managerUid:'other-manager',companyId:'shared'}
      },
      leaves:{
        ownleave:{status:'pending',empId:'own',empName:'Own team leave',leaveType:'Casual Leave',from:date},
        otherleave:{status:'pending',empId:'outsider',empName:'Other team leave',leaveType:'Casual Leave',from:date},
        oldleave:{status:'approved',empId:'own',empName:'Already resolved',from:date}
      },
      reports:{
        ownreport:{status:'pending',aboutId:'own',aboutName:'Own team NCR',type:'ncr',date,description:'<b>Example literal</b>'},
        otherreport:{status:'pending',aboutId:'outsider',aboutName:'Other team NCR',type:'ncr',date}
      },
      shiftChangeRequests:{
        ownshift:{status:'pending',empObjId:'own',empName:'Own team shift change',managerId:'lead',date,currentShift:'D',newShift:'N'},
        othershift:{status:'pending',empObjId:'outsider',empName:'Other team shift change',managerId:'other-manager',date,currentShift:'D',newShift:'N'}
      },
      deviceChangeRequests:{device:{status:'pending',empObjId:'own',empName:'Admin-only device request',newDeviceId:'fixture-device',requestedAt:date}},
      loginRequests:{old:{status:'pending',empName:'Admin-only legacy login',type:'manager_login_approval'}},
      mobileUsers:{
        ownregister:{status:'pending',role:'member',name:'Own team registration',managerUid:'fixture-manager'},
        otherregister:{status:'pending',role:'member',name:'Other team registration',managerUid:'other-manager'},
        mgrregister:{status:'pending',role:'manager',name:'Admin-only manager registration'}
      }
    };
    window.pendingReads=[];
    window.pendingWrites=[];
    const read=path=>path.split('/').reduce((data,key)=>data?.[key],window.pendingFixture) || null;
    const snap=data=>({exists:()=>data!=null,val:()=>data});
    window._fbAccess=async(method,path,arg)=>{
      if (method==='onValue') { arg(snap(read(path))); return ()=>{}; }
      if (method==='get') {
        window.pendingReads.push(path);
        if (window.pendingFailShift && path==='shiftChangeRequests') throw new Error('offline fixture');
        return snap(read(path));
      }
      if (method==='update') {
        window.pendingWrites.push({method,path,status:arg.status});
        if (read(path)) Object.assign(read(path),arg);
        return null;
      }
      if (method==='push') return {key:'fixture-push'};
      throw new Error('Unexpected test transport mutation');
    };
    window._ensureWriteAuth=async()=>true;
    window._fbCall=async(name,data)=>{
      if (name==='getMyCommercialEntitlement') return {enabled:false,admin:role==='admin'};
      if (name==='reviewShiftRequest') {
        window.pendingWrites.push({method:name,path:data.key,status:data.status});
        Object.assign(read('shiftChangeRequests/'+data.key),{status:data.status});
      }
      return {};
    };
    await launchApp();
  },{role,lang});
}
async function navigateManagerToPending(page) {
  const direct = page.locator('#nb-pending, #pc-nb-pending').filter({visible:true}).first();
  if (await direct.isVisible()) await direct.click();
  else {
    await page.locator('#nb-more').click();
    await page.locator('#navMoreGrid').getByRole('button',{name:'Pending',exact:true}).click();
  }
  await expect(page.locator('#tab-pending')).toBeVisible();
}
test('manager mobile Pending shows only actionable team queues', async({page,baseURL})=>{
  await loadPendingFixture(page,baseURL);
  await navigateManagerToPending(page);
  const tab=page.locator('#tab-pending');
  await expect(tab.getByText('Own team leave')).toBeVisible();
  await expect(tab.getByText('Own team NCR')).toBeVisible();
  await expect(tab.getByText('<b>Example literal</b>',{exact:true})).toBeVisible();
  await expect(tab.getByText('Own team shift change')).toBeVisible();
  await expect(tab.getByText('Own team registration')).toBeVisible();
  for (const id of ['pendingLeaves','pendingReports','pendingShiftChangeReqs','myTeamApprovalsSection']) {
    await expect(tab.locator('#'+id+'Count')).toHaveText('1 pending');
  }
  await expect(tab.getByText(/Other team|Already resolved|Admin-only/)).toHaveCount(0);
  await expect(tab.locator('#adminOnlyPendingBlock')).toBeHidden();
  const reads=await page.evaluate(()=>window.pendingReads);
  expect(reads).not.toContain('loginRequests');
  expect(reads).not.toContain('deviceChangeRequests');

  await tab.locator('#pendingShiftChangeReqs').getByRole('button',{name:'Approve'}).click();
  await expect(tab.locator('#pendingShiftChangeReqs')).toContainText('No requests pending.');
  await expect(tab.locator('#pendingShiftChangeReqsCount')).toHaveText('0 pending');
  await tab.locator('#pendingLeaves').getByRole('button',{name:'Reject'}).click();
  await expect(tab.locator('#pendingLeaves')).toContainText('No requests pending.');
  await tab.locator('#pendingReports').getByRole('button',{name:'Approve'}).click();
  await expect(tab.locator('#pendingReports')).toContainText('No requests pending.');
  expect(await page.evaluate(()=>window.pendingWrites)).toEqual([
    {method:'reviewShiftRequest',path:'ownshift',status:'approved'},
    {method:'update',path:'leaves/ownleave',status:'rejected'},
    {method:'update',path:'reports/ownreport',status:'approved'}
  ]);
});

test('admin opens Pending on cold entry, with localized headings and restricted legacy paths',async({page,baseURL})=>{
  await loadPendingFixture(page,baseURL,'admin','hi');
  const tab=page.locator('#tab-pending');
  await expect(tab).toBeVisible();
  await expect(tab.locator('#pendingShiftChangesTitle')).toContainText('शिफ्ट बदलने');
  await expect(tab.getByText('Own team shift change')).toBeVisible();
  await expect(tab.getByText('Other team shift change')).toBeVisible();
  await expect(tab.getByText('Admin-only device request')).toBeVisible();
  await expect(tab.getByText('Admin-only manager registration')).toBeVisible();
  await expect(tab.getByText('Admin-only legacy login')).toBeVisible();
  await expect(tab.locator('#pendingLoginRequests button')).toHaveCount(0);
});

test('shift queue read failure is visible and Retry restores the actionable queue',async({page,baseURL})=>{
  await loadPendingFixture(page,baseURL);
  await page.evaluate(()=>{window.pendingFailShift=true;});
  await navigateManagerToPending(page);
  const host=page.locator('#pendingShiftChangeReqs');
  await expect(host).toHaveText(/Could not load requests/);
  const badge=page.locator('#pendingShiftChangeReqsCount');
  await expect(badge).toHaveText('Not loaded');
  await expect(badge).toHaveAttribute('data-state','error');
  await page.evaluate(()=>{
    // Keep the failure active until the user clicks Retry. The app has a
    // background refresh, which should not remove the button before this click.
    const trigger=event=>{
      if(!event.target.closest('#pendingShiftChangeReqs button')) return;
      window.pendingFailShift=false;
      document.removeEventListener('click',trigger,true);
    };
    document.addEventListener('click',trigger,true);
  });
  await host.getByRole('button',{name:'Retry'}).click();
  await expect(host.getByText('Own team shift change')).toBeVisible();
  await expect(badge).toHaveText('1 pending');
});

for(const [width,lang,theme] of [[320,'en','light'],[390,'hi','dark'],[1280,'en','light']]){
  test(`Premium Home and Pending preserve clarity and touch targets at ${width}px`,async({page,baseURL})=>{
    await page.setViewportSize({width,height:844});
    await loadPendingFixture(page,baseURL,'manager',lang);
    await page.evaluate(theme=>{localStorage.setItem('mp_theme',theme);initTheme();renderHome();},theme);
    // Freeze this assertion to a synthetic loading state; no live reads.
    await page.evaluate(()=>{_cache.leaves=null;_cache.reports=[];renderHome();});
    const home=page.locator('#mpHomePriorities .mp-home-decisions');
    await expect(home).toContainText(lang==='hi'?'छुट्टी के अनुरोध लोड हो रहे हैं':'Leave requests loading');
    await expect(home).toContainText(lang==='hi'?'0 रिपोर्ट':'0 reports');
    await expect(home).not.toContainText(lang==='hi'?'0 छुट्टी अनुरोध':'0 leave requests');
    await expect(page.locator('#mpHomeManagerTitle')).toHaveText(lang==='hi'?'होम':'Home');
    const pending=page.locator('#tab-pending');
    await home.getByRole('button',{name:lang==='hi'?'लंबित अनुरोध देखें':'Open Pending'}).click();
    await expect(pending).toBeVisible();
    await expect(pending.locator('#pendingLeavesCount')).toHaveAttribute('data-state','loading');
    await expect(pending.locator('#myTeamApprovalsSectionCount')).toHaveText(lang==='hi'?'1 लंबित':'1 pending');
    const dims=await pending.evaluate(root=>({
      noOverflow:document.documentElement.scrollWidth<=innerWidth,
      cols:getComputedStyle(root.querySelector('.mp-pending-queues')).gridTemplateColumns.split(' ').length,
      heights:[...root.querySelectorAll('.mp-pending-queue .act-btn')].filter(b=>b.getClientRects().length).map(b=>b.getBoundingClientRect().height)
    }));
    expect(dims.noOverflow).toBeTruthy();
    expect(dims.cols).toBe(width<721?1:2);
    expect(dims.heights.length).toBeGreaterThan(0);
    expect(Math.min(...dims.heights)).toBeGreaterThanOrEqual(44);
  });
}
