const { test, expect } = require('@playwright/test');
test.use({ timezoneId:'Asia/Kolkata' });

async function openWorkFixture(page, baseURL, width, theme, lang, role='manager') {
  const origin = new URL(baseURL).origin;
  await page.setViewportSize({width,height:844});
  await page.route(url=>url.origin!==origin,route=>route.abort());
  await page.route('**/js/config/firebase-init.js*',route=>route.abort());
  await page.clock.setFixedTime(new Date('2026-12-17T03:30:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(()=>typeof renderWorkDiary==='function'&&typeof renderTodo==='function'&&typeof buildNav==='function');
  await page.evaluate(async ({theme, lang, role})=>{
    await window.__sectionsReady;
    for (const id of ['loadingScreen','loginScreen']) document.getElementById(id).style.setProperty('display','none','important');
    for (const id of ['mainHdr','mainContent']) document.getElementById(id).style.display='block';
    document.body.classList.toggle('light',theme==='light');
    const uid='fixture-'+role;
    _lang=lang;
    SESSION={role,authUid:uid,empObjId:'p1',empId:'P1',name:'Fictional Tester',managerUid:'fixture-manager',companyId:'fixture',rosterLinked:true};
    window._fbAuth={currentUser:{uid,isAnonymous:false}};
    _cache.employees=[{id:'p1',empId:'P1',name:'Fictional Tester',machine:'Packer 1',sec:'A',companyId:'fixture',managerUid:'fixture-manager',status:'active'}];
    _cache.schedules={'2026_12':{p1:{16:'A'}}};
    _cache.leaves=[];
    _cache.reports=[];
    _cache.overrides={};
    window.workTestTodos={};
    window.workTestWrites=[];
    window.fbGet=async path=>path==='todos'?window.workTestTodos:path.startsWith('schedules/')?_cache.schedules[path.split('/')[1]]||null:null;
    window.fbUpdate=async(path,record)=>{window.workTestWrites.push({path,record});Object.assign(window.workTestTodos[path.split('/')[1]],record)};
    await buildNav();
    _goTabDirect('home');
  }, {theme,lang,role});
}
async function assertTouches(locator) {
  for (const target of await locator.all()) {
    await expect(target).toBeVisible();
    const rect = await target.boundingBox();
    expect(rect.height).toBeGreaterThanOrEqual(43.5);
    expect(rect.width).toBeGreaterThanOrEqual(43.5);
    const viewport = target.page().viewportSize();
    expect(rect.x).toBeGreaterThanOrEqual(-1);
    expect(rect.x+rect.width).toBeLessThanOrEqual(viewport.width+1);
  }
}
for (const [width,theme,lang] of [[320,'light','hi'],[390,'dark','en'],[1280,'light','en']]) {
  test(`Diary, Notes and Calendar controls stay readable at ${width}px ${theme}/${lang}`,async({page,baseURL})=>{
    await openWorkFixture(page,baseURL,width,theme,lang);
    await page.evaluate(()=>_goTabDirect('diary'));
    const root = page.locator('#tab-diary');
    await expect(root).toBeVisible();
    await expect(root.locator('.wd-block-head input[type="time"]').first()).toBeVisible();
    await expect(root.locator('[data-wd-mode=diary]')).toHaveAttribute('aria-pressed','true');
    await assertTouches(root.locator('.wd-mode-btn, #wdDate, .wd-block-head input[type="time"]'));
    await root.locator('[data-wd-mode=notes]').click();
    await expect(root.locator('#wdNotesPanel')).toBeVisible();
    await root.locator('#wnLibrary button.wd-primary').click();
    await assertTouches(root.locator('#wnTitle'));
    await expect(root.locator('#wnBody')).toBeEditable();
    await root.locator('[data-wd-mode=calendar]').click();
    await expect(root.locator('#wdCalPanel')).toBeVisible();
    await root.locator('#wdCalPanel .wd-toolbar button.wd-primary').click();
    await assertTouches(root.locator('#wcDate, #wcTime, #wcRemind'));
    await expect(page.locator('#tab-diary').evaluate(el=>el.scrollWidth<=el.clientWidth+1)).resolves.toBe(true);
    expect(await page.evaluate(()=>window.workTestWrites)).toEqual([]);
  });
}
test('Manager sees status and priority separately, can start an empty task, and can operate the checkbox from keyboard',async({page,baseURL})=>{
  await openWorkFixture(page,baseURL,320,'light','en');
  await page.evaluate(()=>_goTabDirect('todo'));
  const root = page.locator('#tab-todo');
  const list = root.locator('#todoList');
  await expect(list.getByRole('button',{name:/New task/})).toBeVisible();
  await list.getByRole('button',{name:/New task/}).click();
  await expect(page.locator('#tdTitle')).toBeVisible();
  await page.evaluate(()=>{
    closeModal();
    window.workTestTodos={p:{title:'Check line',priority:'high',dueDate:'2026-12-17',createdBy:'P1',done:false},
      q:{title:'Fictional outside task',priority:'medium',createdBy:'foreign',done:false}};
    return renderTodo();
  });
  await expect(list).toContainText('Priority: Urgent');
  await expect(list.locator('time')).toHaveText('17 Dec 2026');
  await expect(list).not.toContainText('Fictional outside task');
  await root.getByRole('group',{name:'Priority'}).getByRole('button',{name:'Urgent'}).click();
  await expect(root.getByRole('button',{name:'Urgent'})).toHaveAttribute('aria-pressed','true');
  await list.getByRole('checkbox',{name:'Mark done: Check line'}).press('Space');
  await expect(list.getByRole('button',{name:'Show all tasks'})).toBeVisible();
  await list.getByRole('button',{name:'Show all tasks'}).click();
  await expect(list.getByRole('checkbox',{name:'Mark pending: Check line'})).toHaveAttribute('aria-checked','true');
  expect(await page.evaluate(()=>window.workTestWrites.map(({path,record})=>[path,record.done]))).toEqual([['todos/p',true]]);
});
test('Member empty list does not expose Manager create action; Handover context precedes inputs',async({page,baseURL})=>{
  await openWorkFixture(page,baseURL,390,'dark','en','member');
  await page.evaluate(()=>_goTabDirect('todo'));
  await expect(page.locator('#todoList')).toHaveText('No tasks yet');
  await expect(page.locator('#todoList').getByRole('button',{name:/New task/})).toHaveCount(0);
  await page.evaluate(()=>openShiftHandoverForm());
  const handover = page.locator('#shiftHandoverForm');
  await expect(handover.getByRole('heading',{name:'Shift Handover'})).toBeVisible();
  await expect(handover.locator('.mp-ho-context')).toContainText('Packer 1');
  await expect(handover.locator('.mp-ho-context')).toContainText('Next shift (notify)');
  await assertTouches(handover.locator('#hoBack, #hoHistoryBtn, #hoSubmit'));
  await handover.locator('#hoBack').click();
  await expect(handover).toHaveCount(0);
  expect(await page.evaluate(()=>window.workTestWrites)).toEqual([]);
});
