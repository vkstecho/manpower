const fs = require('node:fs');
const { test, expect } = require('@playwright/test');
test.use({ timezoneId: 'Asia/Kolkata' });

async function openFixture(page, baseURL, role='manager', width=390) {
  const origin=new URL(baseURL).origin;
  await page.setViewportSize({width,height:844});
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.route('**/js/config/firebase-init.js*',route=>route.abort());
  await page.clock.setFixedTime(new Date('2026-12-31T09:30:00Z')); // 15:00 local
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof renderSchedule==='function'&&typeof renderMyShift==='function'&&typeof buildNav==='function'&&typeof renderPending==='function');
  await page.evaluate(async role=>{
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
    _cache.schedules={'2026_12':{p1:{30:'A'},p2:{30:'B'}},'2027_01':{p1:{0:'O',1:'B'},p2:{0:'A'}}};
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
    window.getShiftConfigSync=()=>({shifts:[{code:'A',label:'A Shift',start:'06:00',end:'14:00'},{code:'B',label:'B Shift',start:'14:00',end:'22:00'}],
      minByMachineShift:{Packer:{A:2,B:1}}});
    window.goToFixtureTab=tab=>_goTabDirect(tab);
    window._fbCall=async()=>({enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75});
    await buildNav();
    goToFixtureTab('home');
  },role);
}

test('Home raises scoped coverage and decisions before the summary, and opens handover history',async({page,baseURL})=>{
  await openFixture(page,baseURL);
  const priorities=page.locator('#mpHomePriorities');
  await expect(priorities).toBeVisible();
  await expect(priorities).toContainText('1 machine-shift gap');
  await expect(priorities).toContainText('Packer · A Shift: 1/2');
  await expect(priorities).toContainText('1 leave request · 1 report');
  expect(await priorities.evaluate(e=>Boolean(e.compareDocumentPosition(document.getElementById('homeStats'))&Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await priorities.getByRole('button',{name:'View my handovers'}).click();
  await expect(page.locator('#handoverHistory')).toBeVisible();
  await page.locator('#hoHistBack').click();
  await page.evaluate(()=>{ window.getShiftConfigSync=()=>({shifts:[{code:'A',label:'A Shift'}]});renderHome(); });
  await expect(priorities).toContainText('No staffing minimums');
  await expect(priorities).not.toContainText('machine-shift gaps');
});

test('My Shift puts the next planned shift and own approval before downloads',async({page,baseURL})=>{
  await openFixture(page,baseURL,'member');
  await expect(page.locator('#mpHomePriorities')).not.toContainText('Pending leave and reports');
  await page.evaluate(()=>goToFixtureTab('myshift'));
  const next=page.locator('#mpMyNextShift');
  await expect(next.locator('[data-next-shift-code]')).toHaveAttribute('data-next-shift-code','B');
  await expect(next.locator('time')).toHaveAttribute('datetime','2027-01-02');
  await expect(next).toContainText('2:00');
  await expect(next).toContainText('Pending Manager approval');
  await expect(next).not.toContainText('FOREIGN');
  expect(await next.evaluate(e=>e.nextElementSibling.className)).toBe('ms-dl-bar');
});

test('Schedule uses seven days and collapsible tools on mobile without changing manual ranges',async({page,baseURL})=>{
  await openFixture(page,baseURL);
  await page.evaluate(()=>goToFixtureTab('schedule'));
  const days=page.locator('#schedTbl .sched-date-th');
  await expect(days).toHaveCount(7);
  expect(await page.evaluate(()=>schedOff)).toBe(0);
  const toggle=page.getByRole('button',{name:'Schedule tools'});
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#schedBuildBtn')).toBeHidden();
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded','true');
  await expect(page.locator('#schedBuildBtn')).toBeVisible();
  await toggle.click();
  await page.locator('#tab-schedule .nav-btn[onclick="moveW(7)"]').click();
  expect(await page.evaluate(()=>schedOff)).toBe(7);
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2026-12-12');
  await page.locator('#customDateTo').fill('2026-12-24');
  await page.locator('#customRangeApplyBtn').click();
  await expect(days).toHaveCount(13);
  await page.evaluate(()=>{goToFixtureTab('home');goToFixtureTab('schedule');});
  await expect(days).toHaveCount(13);
  await page.setViewportSize({width:1100,height:844});
  await expect(days).toHaveCount(13);
  await page.evaluate(()=>resetCustomRange());
  await expect(days).toHaveCount(7);
  await page.locator("#mpSchedWideRange").click();
  await expect(days).toHaveCount(36); // the previous wider view remains available
  await page.locator("#mpSchedWideRange").click();
  await expect(days).toHaveCount(7);
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute('aria-expanded','false');
  await expect(page.locator('#excelBtn')).toBeHidden();
  await toggle.click();
  await expect(page.locator('#mpSchedBuildDesktop')).toBeVisible();
  await expect(page.locator('#excelBtn')).toBeVisible();
});

test('expanded mobile tools fit, and Schedule Excel downloads the selected dates and full roster',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',320);
  await page.evaluate(()=>goToFixtureTab('schedule'));
  for (const width of [320,390,600]) {
    await page.setViewportSize({width,height:844});
    const toggle=page.locator('#schedDailyToolsToggle');
    const excel=page.locator('#excelBtn');
    await expect(excel).toBeHidden();
    await toggle.click();
    await expect(excel).toHaveAccessibleName(/Download Schedule Excel/);
    await expect(excel).toBeInViewport();
    await excel.click({trial:true});
    const bounds=await page.locator('#schedAdminRow').evaluate(row=>{
      const box=row.getBoundingClientRect();
      const buttons=[...row.querySelectorAll('button')].filter(el=>el.getClientRects().length && getComputedStyle(el).visibility==='visible');
      return {height:box.height,fullyInside:buttons.every(el=>{
        const r=el.getBoundingClientRect();
        return r.height>=44 && r.left>=box.left-1 && r.right<=box.right+1 && r.bottom<=box.bottom+1;
      }), sameRow:Math.abs(row.querySelector('#excelBtn').getBoundingClientRect().top-row.querySelector('#schedDailyToolsToggle').getBoundingClientRect().top)<1};
    });
    expect(bounds.fullyInside).toBe(true);
    expect(bounds.sameRow).toBe(true);
    expect(bounds.height).toBeLessThanOrEqual(200);
    await toggle.click();
  }
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2026-12-31');
  await page.locator('#customDateTo').fill('2027-01-02');
  await page.locator('#customRangeApplyBtn').click();
  await page.locator('#schedDailyToolsToggle').click();
  const pending=page.waitForEvent('download');
  await page.locator('#excelBtn').click();
  const file=await pending;
  expect(file.suggestedFilename()).toBe('VKS-Tech-ManPower-Schedule-2026-12-31-to-2027-01-02.xlsx');
  const rows=await page.evaluate(bytes=>{
    const book=XLSX.read(new Uint8Array(bytes),{type:'array'});
    return XLSX.utils.sheet_to_json(book.Sheets.Schedule,{header:1,defval:''});
  },[...fs.readFileSync(await file.path())]);
  expect(rows[4].slice(11)).toEqual(['2026-12-31','2027-01-01','2027-01-02']);
  expect(rows.slice(6).map(row=>[row[1],...row.slice(11)])).toEqual([
    ['P1','A','O','B'],['P2','B','A','']
  ]);
});

test('premium Schedule reuses role-scoped navigation, filters and roster controls',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',1440);
  await page.evaluate(()=>{
    SESSION.companyName='West Plant';
    _cache.employees[0].section='Finishing';
    _cache.employees[1].section='Packing';
    goToFixtureTab('schedule');
  });
  await expect(page.getByRole('heading',{name:'Schedule',exact:true})).toBeVisible();
  await expect(page.locator('#mpSchedPlant')).toHaveText('West Plant');
  await expect(page.locator('#pc-nb-schedule')).toHaveAttribute('aria-current','page');
  await expect(page.locator('#mpSchedBuildDesktop')).toBeVisible();
  await expect(page.locator('#schedTbl .sched-date-th')).toHaveCount(7);
  await expect(page.locator('#schedStickyHdr')).toBeHidden();
  await page.locator('#mpSchedFiltersToggle').click();
  await expect(page.locator('#schedStickyHdr')).toBeVisible();
  await page.locator('#mpSchedFiltersToggle').click();
  await page.locator('#mpSchedDepartment').selectOption('Finishing');
  await expect(page.locator('#schedTbl [data-date="2026-12-31"]')).toHaveCount(1);
  await page.locator('#mpSchedDepartment').selectOption('');
  await expect(page.locator('#schedTbl [data-date="2026-12-31"]')).toHaveCount(2);
  await page.locator('#schedDailyToolsToggle').click();
  await page.locator('#schedMoreBtn').click();
  await expect(page.locator('#minManpowerBtn')).toBeVisible();
  await page.locator('#schedMoreBtn').click();
  await page.evaluate(()=>goToFixtureTab('home'));
  await expect(page.locator('.mp-schedule-sidebar-brand')).toBeVisible();
});

test('premium Schedule keeps manager tools unavailable to an ordinary Member',async({page,baseURL})=>{
  await openFixture(page,baseURL,'member',390);
  await page.evaluate(()=>goToFixtureTab('schedule'));
  await expect(page.locator('#mpSchedBuildDesktop')).toBeHidden();
  await expect(page.locator('#schedDailyToolsToggle')).toBeHidden();
  await expect(page.locator('#excelBtn')).toBeHidden();
  const bottom=await page.locator('#mainNav').evaluate(nav=>nav.getBoundingClientRect().bottom);
  expect(Math.abs(bottom-844)).toBeLessThan(2);
});

test('custom range does not carry over when the authenticated roster cache is replaced',async({page,baseURL})=>{
  await openFixture(page,baseURL);
  await page.evaluate(()=>goToFixtureTab('schedule'));
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2026-12-12');
  await page.locator('#customDateTo').fill('2026-12-24');
  await page.locator('#customRangeApplyBtn').click();
  const days=page.locator('#schedTbl .sched-date-th');
  await expect(days).toHaveCount(13);
  // Simulates a rebuilt authenticated roster, even if the same login is restored.
  await page.evaluate(()=>{_cache={..._cache};goToFixtureTab('home');goToFixtureTab('schedule');});
  await expect(days).toHaveCount(7);
  await expect(page.locator('#resetRangeBtn')).toBeHidden();
});

test('Home for verified Admin suppresses cross-company coverage totals until a company is selected',async({page,baseURL})=>{
  await openFixture(page,baseURL,'admin');
  const priorities=page.locator('#mpHomePriorities');
  await expect(priorities).toContainText('Pending leave and reports');
  await expect(priorities).not.toContainText('Today’s coverage');
  await page.evaluate(()=>{SESSION.viewCompanyId='fixture';renderHome()});
  await expect(priorities).toContainText('Packer · A Shift: 1/2');
  await expect(priorities).toContainText('1 leave request · 1 report');
});

test('Home and Schedule distinguish blank, partial and confirmed short staffing on the same machine',async({page,baseURL})=>{
  await openFixture(page,baseURL);
  await page.evaluate(()=>{
    const [first,second]=_cache.employees;
    _cache.employees=[first,{...second,machine:'Press 2'},{...second,id:'p3',empId:'P3',machine:'Press 2'}];
    window.getShiftConfigSync=()=>({
      shifts:[{code:'A',label:'A Shift',start:'06:00',end:'14:00'}],
      minByMachineShift:{Packer:{A:1},'Press 2':{A:1}}
    });
  });
  const coverage=page.getByRole('region',{name:'Today’s coverage'});
  const badge=page.locator('#homeSections .home-manpower-machine').filter({hasText:'Press 2'}).locator('[data-shift="A"]');
  const panel=page.locator('#schedCoverageSummary');
  const press=panel.locator('li').filter({hasText:'Press 2'});
  for(const [shifts,status,homeText] of [
    [{},'unplanned','No confirmed shifts'],
    [{p2:{30:'O'}},'partial','Review unfilled cells'],
    [{p2:{30:'O'},p3:{30:'O'}},'short','Press 2 · A Shift: 0/1']
  ]){
    await page.evaluate(shifts=>{
      _cache.schedules['2026_12']={p1:{30:'A'},...shifts};
      invalidateShiftCache();
      goToFixtureTab('home');
      renderHome();
    },shifts);
    await expect(coverage).toContainText(homeText);
    if(status==='short'){
      await expect(coverage).toContainText('1 machine-shift gap');
      await expect(badge).toHaveClass(/is-short/);
    } else {
      await expect(coverage).toContainText('Needs review: 1');
      await expect(coverage).not.toContainText('machine-shift gap');
      await expect(badge).toContainText(status==='unplanned'?'—/1 · Review':'0/1 · Review');
      await expect(badge).not.toHaveClass(/is-short/);
    }
    await coverage.getByRole('button',{name:'View schedule'}).click();
    await expect(panel).toBeVisible();
    if(!await panel.evaluate(el=>el.open)) await panel.locator('summary').click();
    await expect(panel.getByLabel('Date',{exact:true})).toHaveValue('2026-12-31');
    await expect(press).toHaveAttribute('data-status',status);
    await expect(press).toContainText(status==='short'?'Short by 1':homeText);
  }
});

test('Home counts the same cached team reports as Pending without fetching other requests',async({page,baseURL})=>{
  await openFixture(page,baseURL);
  await page.evaluate(()=>{
    const read=window.fbGet;
    window.homeTestReads=[];
    window.fbGet=async path=>{homeTestReads.push(path);return read(path);};
    _cache.leaves=[];
    _cache.reports=[
      {aboutId:'all',reportedById:'p2',managerId:'fixture-manager',status:'pending',title:'Our team report'},
      {aboutId:'all',reportedById:'foreign',managerId:'foreign-manager',status:'pending',title:'Other team report'}
    ];
    renderHome();
  });
  const summary=page.getByRole('region',{name:'Pending leave and reports'});
  await expect(summary).toContainText('0 leave requests · 1 report');
  await expect(summary).toContainText('Open Pending for shift changes and other approvals.');
  expect(await page.evaluate(()=>homeTestReads.filter(path=>path!=='todos'))).toEqual([]);
  await summary.getByRole('button',{name:'Open Pending'}).click();
  const pending=page.locator('#tab-pending');
  await expect(pending.locator('#pendingReports')).toContainText('Our team report');
  await expect(pending.locator('#pendingReports')).not.toContainText('Other team report');
  await expect(pending.locator('#pendingShiftChangeReqs')).toContainText('B → A');
  await page.evaluate(()=>{_cache.reports=[]; goToFixtureTab('home');});
  await expect(summary).toContainText('0 leave requests · 0 reports');
  await expect(summary).toContainText('Open Pending for shift changes and other approvals.');
});

for(const [theme,lang,width] of [['light','en',320],['dark','hi',390]]){
  test('calendar labels and touch controls stay readable in '+theme,async({page,baseURL})=>{
    await openFixture(page,baseURL,'manager',width);
    await page.evaluate(({theme,lang})=>{
      _lang=lang;localStorage.setItem('mp_theme',theme);initTheme();applyLang();
      goToFixtureTab('schedule');
    },{theme,lang});
    const future=page.locator('#schedTbl th.sched-empty-col:not(.sched-today-col)').first();
    await expect(future).toBeVisible();
    const colors=await future.evaluate(el=>{
      const lum=color=>{
        const channels=color.match(/[\d.]+/g).slice(0,3).map(Number).map(n=>n/255);
        return channels.reduce((sum,n,i)=>sum+(n<=.04045?n/12.92:((n+.055)/1.055)**2.4)*[.2126,.7152,.0722][i],0);
      };
      const head=getComputedStyle(el), label=getComputedStyle(el.firstElementChild);
      const [a,b]=[lum(head.backgroundColor),lum(label.color)].sort((a,b)=>b-a);
      return {opacity:Number(head.opacity),contrast:(a+.05)/(b+.05),size:parseFloat(label.fontSize)};
    });
    expect(colors.opacity).toBe(1);
    expect(colors.contrast).toBeGreaterThanOrEqual(4.5);
    expect(colors.size).toBeGreaterThanOrEqual(12);
    for(const [tab,selector] of [['myshift','.ms-nav-btn'],['leave','.chip'],['diary','#wdDate']]){
      await page.evaluate(tab=>goToFixtureTab(tab),tab);
      const control=page.locator('#tab-'+tab+' '+selector).first();
      await expect(control).toBeVisible();
      expect((await control.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
  });
}

test('320px Schedule keeps department headings compact, hours optional and the shift key collapsed',async({page,baseURL})=>{
  page.setDefaultTimeout(5000);
  await openFixture(page,baseURL,'manager',320);
  const longName='Tele. Com. Police Uttarakhand International Operations and Support';
  await page.evaluate(name=>{
    const config=getShiftConfigSync;
    window.getShiftConfigSync=(...args)=>({...config(...args),timeLegendEnabled:true});
    _cache.employees[0].section=_cache.employees[0].sec=name;
    _cache.employees[1].section=_cache.employees[1].sec='Packing and dispatch';
    goToFixtureTab('schedule');
  },longName);
  await page.locator('#schedFilter').getByText('Department',{exact:true}).click();
  const chips=page.locator('#schedFilterSecondary .chip');
  await expect(chips).toHaveCount(2);
  expect(await chips.evaluateAll(nodes=>new Set(nodes.map(el=>el.offsetTop)).size)).toBe(1);
  expect(await page.locator('#schedFilterSecondary').evaluate(el=>el.scrollWidth>el.clientWidth)).toBe(true);
  const group=page.locator('.sched-group-label').filter({hasText:longName});
  await expect(group).toHaveText(longName);
  expect(await group.evaluate(el=>({wrap:getComputedStyle(el).whiteSpace,height:el.getBoundingClientRect().height,clipped:el.scrollWidth>el.clientWidth})))
    .toEqual({wrap:'nowrap',height:expect.any(Number),clipped:true});
  expect((await group.boundingBox()).height).toBeLessThan(33);
  await group.click();
  await expect(page.locator('#modalBody .sched-group-full-name')).toHaveText(longName);
  await page.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>window.scrollTo(0,0));
  const tools=page.getByRole('button',{name:'Schedule tools'});
  const excel=page.locator('#schedDailyTools #excelBtn');
  await expect(excel).toBeHidden();
  await tools.click();
  await expect(excel).toHaveText(/Download Schedule Excel/);
  await expect(excel).toBeVisible();
  await tools.click();
  const hours=page.getByRole('button',{name:'Hours',exact:true});
  await expect(hours).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('#schedTbl .sched-hrs-th')).toHaveCount(0);
  await expect(page.locator('#schedTbl .sched-shift-hours')).toHaveCount(0);
  await hours.click();
  await expect(hours).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#schedTbl .sched-hrs-th')).toHaveCount(1);
  expect(await page.locator('#schedTbl td.sched-hrs-col').first().evaluate(el=>getComputedStyle(el).position)).toBe('static');
  expect(await page.locator('#schedTbl .sched-shift-hours').first().evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(11);
  await expect(page.locator('#schedScrollCue')).toBeVisible();
  expect(await page.locator('#schedWrap').evaluate(async el=>{
    el.scrollLeft=el.scrollWidth;
    await new Promise(requestAnimationFrame);
    const last=el.querySelector('.sched-date-row .sched-date-th:last-child');
    const pinned=el.querySelector('tbody tr:not(.sec-row) td.ecol');
    const box=el.getBoundingClientRect(),date=last.getBoundingClientRect(),name=pinned.getBoundingClientRect();
    return el.scrollLeft>0 && date.right<=box.right && date.left>=name.right && Math.abs(name.left-box.left)<=2;
  })).toBe(true);
  await hours.click();
  await expect(page.locator('#schedTbl .sched-hrs-th')).toHaveCount(0);
  await page.evaluate(()=>{_lang='hi';renderSchedule()});
  const key=page.locator('#schedShiftKey');
  await expect(page.locator('#schedLegend')).toBeHidden();
  await key.locator('summary').click();
  await expect(page.locator('#schedLegend')).toBeVisible();
  await expect(page.locator('#schedHoursToggle')).toHaveText('घंटे');
  await expect(key.locator('summary')).toHaveText('शिफ्ट संकेत');
});

test('premium Manager dock stays stable from Home to pending, Diary and More without changing role access',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',320);
  const nav=page.locator('#mainNav');
  const ids=()=>nav.locator('button').evaluateAll(nodes=>nodes.map(n=>n.id));
  const expected=['nb-home','nb-schedule','nb-pending','nb-myshift','nb-more'];
  const bound=async()=>{
    const n=await nav.boundingBox();
    expect(n).not.toBeNull();
    const v=page.viewportSize();
    expect(n.y+n.height).toBeGreaterThanOrEqual(v.height-2);
    expect(n.y+n.height).toBeLessThanOrEqual(v.height+1);
  };
  expect(await ids()).toEqual(expected);
  await bound();
  await page.locator('#nb-pending').click();
  await expect(page.locator('#tab-pending')).toBeVisible();
  await expect(page.locator('#nb-pending')).toHaveAttribute('aria-current','page');
  await page.locator('#nb-more').click();
  const more=page.locator('#navMoreSheet');
  await expect(more.getByRole('button',{name:'Profile & settings'})).toBeVisible();
  await more.getByRole('button',{name:'Work Diary',exact:true}).click();
  await expect(page.locator('#tab-diary')).toBeVisible();
  expect(await ids()).toEqual(expected);
  await bound();
  await page.locator('#nb-home').click();
  await expect(page.locator('#tab-home')).toBeVisible();
  await page.locator('#nb-more').click();
  await page.keyboard.press('Escape');
  await expect(more).toBeHidden();
  await expect(page.locator('#nb-more')).toBeFocused();
  await page.setViewportSize({width:1280,height:850});
  await expect(page.locator('#pcSidebar').getByText('Operations',{exact:true})).toBeVisible();
  await page.locator('#pc-nb-diary').click();
  await expect(page.locator('#pcSidebar').getByText('Operations',{exact:true})).toBeVisible();
  await expect(page.locator('#pc-nb-team')).toContainText('Team');
});

test('fixed Schedule ranges disable week navigation and clear back to a movable week',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',390);
  await page.evaluate(()=>goToFixtureTab('schedule'));
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2026-12-31');
  await page.locator('#customDateTo').fill('2027-01-02');
  await page.locator('#customRangeApplyBtn').click();
  await expect(page.locator('#schedTbl .sched-date-th')).toHaveCount(3);
  await expect(page.getByRole('button',{name:'Previous week',exact:true})).toBeDisabled();
  const next=page.getByRole('button',{name:'Next week',exact:true});
  await expect(next).toBeDisabled();
  await expect(page.locator('#schedLbl')).toContainText('2026');
  await expect(page.locator('#schedLbl')).toContainText('2027');
  await page.getByRole('button',{name:'Clear custom range',exact:true}).click();
  await expect(next).toBeEnabled();
  await expect(page.locator('#schedTbl .sched-date-th')).toHaveCount(7);
  await next.click();
  expect(await page.evaluate(()=>schedOff)).toBe(7);
});

test('the Schedule Hours clock stays visible in compact weeks and cross-month ranges',async({page,baseURL})=>{
  await openFixture(page,baseURL,'manager',1440);
  await page.evaluate(()=>{
    const get=getShiftConfigSync;
    window.getShiftConfigSync=(...args)=>({...get(...args),timeLegendEnabled:true});
    goToFixtureTab('schedule');
  });
  const hours=page.locator('#schedTbl th.sched-hrs-th');
  const setDates=async(from,to)=>{
    await page.locator('#customRangeBtn').click();
    await page.locator('#customDateFrom').fill(from);
    await page.locator('#customDateTo').fill(to);
    await page.locator('#customRangeApplyBtn').click();
  };
  await setDates('2026-12-17','2026-12-23');
  await expect(page.locator('#schedTbl')).toHaveClass(/mp-single-month-week/);
  await expect(page.locator('#schedTbl .sched-month-row')).toBeHidden();
  await expect(hours).toBeVisible({timeout:3000});
  await expect(hours).toHaveAccessibleName('Total worked hours');
  expect(await hours.evaluate(e=>Math.round(e.getBoundingClientRect().right))).toBe(await page.locator('#schedTbl').evaluate(e=>Math.round(e.getBoundingClientRect().right)));
  await setDates('2026-12-31','2027-01-02');
  await expect(page.locator('#schedTbl .sched-month-row')).toBeVisible();
  await expect(hours).toBeVisible();
  await expect(hours).toHaveAccessibleName('Total worked hours');
  await page.setViewportSize({width:390,height:850});
  await setDates('2026-12-17','2026-12-23');
  await expect(hours).toHaveCount(0);
  await page.locator('#schedHoursToggle').click();
  await expect(hours).toBeVisible();
  const wrap=page.locator('#schedWrap');
  await wrap.evaluate(node=>{node.scrollLeft=node.scrollWidth;});
  await expect(hours).toBeInViewport();
  await page.locator('#schedHoursToggle').click();
  await expect(hours).toHaveCount(0);
});
