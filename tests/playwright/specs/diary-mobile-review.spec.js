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

async function usable(locator) {
  await locator.scrollIntoViewIfNeeded();
  const box=await locator.boundingBox();
  expect(box).not.toBeNull();
  expect(box.width).toBeGreaterThanOrEqual(43.5);
  expect(box.height).toBeGreaterThanOrEqual(43.5);
  expect(await locator.evaluate(el=>{const r=el.getBoundingClientRect();const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return !!hit&&(el===hit||el.contains(hit));})).toBe(true);
}
for (const width of [320,360,390,412,844]) {
  test('Diary mobile width '+width+' uses available area and exposes all actions',async({page,baseURL})=>{
    await openWorkFixture(page,baseURL,width,width===390?'dark':'light',width===360?'hi':'en');
    await page.setViewportSize({width,height:width===844?390:640});
    await page.evaluate(()=>_goTabDirect('diary'));
    const root=page.locator('#tab-diary');
    await expect(root.locator('#wdSlots')).toHaveAttribute('aria-busy','false');
    await expect(root.locator('.wd-block-notes').first()).toBeEditable();
    await expect.poll(()=>page.evaluate(()=>{const a=document.querySelector('#mainContent').getBoundingClientRect(),b=document.querySelector('#mainNav').getBoundingClientRect(),r=document.querySelector('#tab-diary').getBoundingClientRect();return Math.abs(a.bottom-b.top)<=1&&Math.abs(r.width-a.width)<=1&&Math.abs(r.height-a.height)<=1;})).toBe(true);
    expect(await page.evaluate(()=>document.querySelector('#tab-diary .wd-heading').offsetHeight)).toBeLessThan(width>=680?120:185);
    await assertTouches(root.locator('.wd-mode-btn, #wdDate, .wd-block-head input[type=time], .wd-diary-tools .wd-actions > button, .wd-export summary'));
    await root.locator('.wd-export summary').click();
    await expect(root.locator('#wdDocFrom')).toBeVisible();
    await assertTouches(root.locator('#wdDocFrom,#wdDocTo'));
    await root.locator('.wd-export summary').click();
    await usable(root.locator('.wd-add-next').first());
    await usable(root.locator('.wd-draw-toggle').first());
    await root.locator('[data-wd-mode=notes]').click();
    await root.locator('#wnLibrary button.wd-primary').click();
    await usable(root.locator('.wn-editor-footer .wd-primary'));
    await root.locator('[data-wd-mode=calendar]').click();
    await root.locator('#wdCalPanel .wd-toolbar .wd-primary').click();
    await usable(root.locator('#wcEditor .wd-primary'));
    expect(await page.evaluate(()=>window.workTestWrites)).toEqual([]);
  });
}
for(const width of [320,390]){
  test('Diary and Notes remain usable when visible viewport shrinks '+width,async({page,baseURL})=>{
    await openWorkFixture(page,baseURL,width,'light','en');
    await page.evaluate(()=>_goTabDirect('diary'));
    const root=page.locator('#tab-diary');
    await expect(root.locator('#wdSlots')).toHaveAttribute('aria-busy','false');
    await root.locator('.wd-block-notes').first().focus();
    await page.setViewportSize({width,height:350});
    await expect(page.locator('body')).toHaveClass(/wd-short-viewport/);
    await usable(root.locator('.wd-block-notes').first());
    await usable(root.locator('#wdSaveBtn'));
    await page.setViewportSize({width,height:844});
    await expect(page.locator('body')).not.toHaveClass(/wd-short-viewport/);
    await root.locator('[data-wd-mode=notes]').click();
    await root.locator('#wnLibrary button.wd-primary').click();
    await root.locator('#wnBody').focus();
    await page.setViewportSize({width,height:350});
    await expect(page.locator('body')).toHaveClass(/wd-short-viewport/);
    await usable(root.locator('#wnBody'));
    await usable(root.locator('.wn-editor-footer .wd-primary'));
    await page.setViewportSize({width,height:844});
    await expect(page.locator('body')).not.toHaveClass(/wd-short-viewport/);
    expect(await page.evaluate(()=>window.workTestWrites)).toEqual([]);
  });
}
test('Android-style visual viewport reduction hides only the dock while editing and restores it',async({page,baseURL})=>{
  await openWorkFixture(page,baseURL,390,'dark','en');
  await page.evaluate(()=>_goTabDirect('diary'));
  const root=page.locator('#tab-diary');
  await expect(root.locator('#wdSlots')).toHaveAttribute('aria-busy','false');
  await root.locator('.wd-block-notes').first().focus();
  await page.evaluate(()=>{Object.defineProperty(visualViewport,'height',{configurable:true,get:()=>350});visualViewport.dispatchEvent(new Event('resize'));});
  await expect(page.locator('body')).toHaveClass(/wd-keyboard-open/);
  await expect(page.locator('#mainNav')).toBeHidden();
  expect(await page.locator('#mainContent').evaluate(e=>Math.round(e.getBoundingClientRect().height))).toBe(350);
  await root.locator('.wd-block-notes').first().scrollIntoViewIfNeeded();
  await usable(root.locator('#wdSaveBtn'));
  await page.evaluate(()=>{delete visualViewport.height;visualViewport.dispatchEvent(new Event('resize'));});
  await expect(page.locator('body')).not.toHaveClass(/wd-keyboard-open/);
  await expect(page.locator('#mainNav')).toBeVisible();
  await page.evaluate(()=>_goTabDirect('home'));
  await expect(page.locator('body')).not.toHaveClass(/wd-active|wd-short-viewport|wd-keyboard-open/);
});
test('member can open Diary drawing and expanded controls remain in viewport',async({page,baseURL})=>{
  await openWorkFixture(page,baseURL,360,'light','hi','member');
  await page.setViewportSize({width:360,height:640});
  await page.evaluate(()=>_goTabDirect('diary'));
  const root=page.locator('#tab-diary');
  await expect(root.locator('#wdSlots')).toHaveAttribute('aria-busy','false');
  await usable(root.locator('#wdSaveBtn'));
  await root.locator('.wd-draw-toggle').click();
  await root.locator('.wd-ink-expand').click();
  await expect(root.locator('.wd-draw-wrap')).toHaveClass(/wd-ink-expanded/);
  await usable(root.locator('.wd-ink-collapse'));
  await root.locator('.wd-ink-collapse').click();
  await root.locator('.wd-draw-toggle').click();
  await expect(root.locator('.wd-draw-wrap')).toBeHidden();
});
