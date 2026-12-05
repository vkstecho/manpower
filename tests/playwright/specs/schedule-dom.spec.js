const { test, expect } = require('@playwright/test');

test('schedule editor and accessibility helpers load without a legacy replay API', async ({ page }) => {
  await page.goto('/app.html');
  await page.waitForFunction(() => typeof window.runA11yPass === 'function' &&
    typeof window._submitShiftSave === 'function');
  expect(await page.evaluate(() => ({
    announce: typeof window.mpAnnounce, enqueue: typeof window.enqueueScheduleEdit,
    flush: typeof window.flushOfflineQueue
  }))).toEqual({announce:'function', enqueue:'undefined', flush:'undefined'});
});

test('legacy edits stay archived across account, company and month changes', async ({ page }) => {
  // Use a blank same-origin page to observe only the actual shipped migration.
  await page.route('**/queue-fixture', route => route.fulfill({contentType:'text/html', body:'<!doctype html>'}));
  await page.goto('/queue-fixture');
  const pending = JSON.stringify([{empId:'fixture-1', date:'2026-12-31', shift:'D'}]);
  await page.evaluate(value => {
    localStorage.setItem('mp_sched_offline_queue_v1', value);
    window.SESSION = {authUid:'manager-a', companyId:'company-a'};
    window.writes = [];
    window.fbUpdate = window._fbCall = (...args) => window.writes.push(args);
  }, pending);
  await page.addScriptTag({url:'/js/schedule/sched-offline-queue.js'});
  await page.evaluate(() => {
    window.SESSION = {authUid:'manager-b', companyId:'company-b'};
    window.dispatchEvent(new Event('online'));
  });
  await page.addScriptTag({url:'/js/schedule/sched-offline-queue.js'});
  const result = await page.evaluate(() => ({
    legacy:localStorage.getItem('mp_sched_offline_queue_v1'),
    archived:Object.keys(localStorage).filter(k => k.startsWith('mp_sched_offline_quarantine_'))
      .map(k => localStorage.getItem(k)), writes:window.writes
  }));
  expect(result).toEqual({legacy:null, archived:[pending], writes:[]});
});

test('storage failure retains legacy edits without replay or sensitive diagnostics', async ({ page }) => {
  await page.route('**/queue-fixture', route => route.fulfill({contentType:'text/html', body:'<!doctype html>'}));
  await page.goto('/queue-fixture');
  const warnings = [];
  page.on('console', message => { if (message.type() === 'warning') warnings.push(message.text()); });
  await page.evaluate(() => {
    localStorage.setItem('mp_sched_offline_queue_v1','private-fixture');
    Storage.prototype.setItem = () => { throw Error('private-fixture'); };
    window.writes = [];
    window.fbUpdate = window._fbCall = (...args) => window.writes.push(args);
  });
  await page.addScriptTag({url:'/js/schedule/sched-offline-queue.js'});
  expect(await page.evaluate(() => {
    window.dispatchEvent(new Event('online'));
    return [localStorage.getItem('mp_sched_offline_queue_v1'), window.writes];
  })).toEqual(['private-fixture',[]]);
  expect(warnings).toContain('[schedule] Could not archive retired offline edits.');
  expect(warnings.join(' ')).not.toContain('private-fixture');
});

test('the authorized save submits only the selected day at a year boundary', async ({page}) => {
  await page.goto('/app.html');
  await page.waitForFunction(() => typeof window._submitShiftSave === 'function');
  const requests = await page.evaluate(async () => {
    SESSION.authUid = 'manager-fixture';
    window._fbAuth = {currentUser:{uid:SESSION.authUid}};
    const calls = [];
    window._fbCall = async (name, payload) => {
      calls.push([name, payload.updates]); return {ok:true};
    };
    await _submitShiftSave({'fixture_2026-12-31':'D'}, {});
    return calls;
  });
  expect(requests).toEqual([['saveShiftBatch',{'fixture_2026-12-31':'D'}]]);
});
