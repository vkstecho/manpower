const { test, expect } = require('@playwright/test');

async function openCoverage(page, baseURL, mode = 'manager') {
  const origin = new URL(baseURL).origin;
  await page.route(url => url.origin !== origin, route => route.abort());
  await page.route('**/js/config/firebase-init.js*', route => route.abort());
  await page.clock.setFixedTime(new Date('2026-12-31T09:00:00Z'));
  await page.goto('/app.html');
  await page.waitForFunction(() => !!window.MPScheduleCoverage && typeof buildNav === 'function');
  await page.evaluate(async mode => {
    await window.__sectionsReady;
    document.getElementById('loadingScreen').style.setProperty('display', 'none', 'important');
    document.getElementById('loginScreen').style.setProperty('display', 'none', 'important');
    document.getElementById('mainContent').style.display = 'block';
    document.getElementById('mainHdr').style.display = 'block';
    _lang = 'en';
    const role = mode === 'admin-unscoped' ? 'admin' : mode === 'member' ? 'member' : 'manager';
    const uid = 'fixture-' + role;
    SESSION = { authUid: uid, role, empObjId: 'one', companyId: 'plant-a', managerUid: 'fixture-manager',
      rosterLinked: true, ...(role === 'admin' ? { viewCompanyId: 'ALL' } : {}) };
    window._fbAuth = {currentUser:{uid,isAnonymous:false}};
    window.fixtureReads = [];
    window.fixtureWrites = [];
    window.fbGet = async path => { fixtureReads.push(path); return null; };
    window._fbCall = async name => {
      fixtureReads.push(name);
      return {enabled:true,paidUntil:'2027-02-28',plan:{planId:'plant'},seatLimit:75};
    };
    for (const fn of ['fbSet','fbUpdate','fbPush','fbRemove']) window[fn] = async path => { fixtureWrites.push(path); };
    _cache.employees = [
      {id:'one', empId:'A1', name:'Fixture One', mc:'Slitter 4', section:'Finishing', companyId:'plant-a', role:'member', managerUid:'fixture-manager'},
      {id:'two', empId:'A2', name:'Fixture Two', mc:'slitter 4', section:'Coating', companyId:'plant-a', role:'member', managerUid:'fixture-manager'},
      {id:'three', empId:'A3', name:'Fixture Three', mc:'No target line', section:'Finishing', companyId:'plant-a', role:'member', managerUid:'fixture-manager'}
    ];
    _cache.schedules = {
      '2026_12': {one:{30:'A+B'}, two:{30:'O'}, three:{30:'A'}},
      '2027_01': {one:{0:'B',2:'O'}, two:{2:'O'}}
    };
    _cache.overrides = {};
    _cache.leaves = [];
    let cfg;
    if (mode !== 'no-minimums') cfg = {
      ...getDefaultShiftConfig(),
      minByField: {machine:{'Slitter 4':{A:1,B:9,G:0}}},
      minByMachineShift: {'SLITTER 4':{B:2}}
    };
    if (cfg) _shiftConfigCache[myShiftConfigKey() || 'company:plant-a'] = cfg;
    invalidateShiftCache();
    await buildNav();
    applyLang();
  },mode);
  await page.locator('#mainNav #nb-schedule').click();
  await expect(page.locator('#tab-schedule')).toHaveClass(/\bon\b/);
}

test('manager compares only configured machine and active shift minima on the chosen day', async ({ page, baseURL }) => {
  await openCoverage(page, baseURL);
  await page.locator('#customRangeBtn').click();
  await page.locator('#customDateFrom').fill('2026-12-31');
  await page.locator('#customDateTo').fill('2027-01-03');
  await page.locator('#customRangeApplyBtn').click();
  const panel = page.locator('#schedCoverageSummary');
  await expect(panel.locator('summary')).toContainText('Short shifts: 1');
  await expect(panel.locator('summary')).toHaveJSProperty('tabIndex', 0);
  await panel.locator('summary').press('Enter');
  const date = panel.getByLabel('Date', { exact: true });
  await expect(date).toHaveValue('2026-12-31');
  await expect(date.locator('option')).toHaveCount(4);
  const rows = panel.locator('li');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('1 / 1');
  await expect(rows.nth(0)).toContainText('Minimum met');
  await expect(rows.nth(1)).toContainText('1 / 2');
  await expect(rows.nth(1)).toContainText('Short by 1');
  await expect(panel).not.toContainText('No target line');
  const readsBefore = await page.evaluate(() => fixtureReads.length);
  await date.selectOption('2027-01-01');
  await expect(rows.nth(1)).toContainText('Review unfilled cells');
  await expect(rows.nth(1)).toContainText('1 / 2');
  await date.selectOption('2027-01-02');
  await expect(rows.nth(1)).toContainText('— / 2');
  await expect(rows.nth(1)).toContainText('No confirmed shifts');
  await date.selectOption('2027-01-03');
  await expect(rows.nth(1)).toContainText('0 / 2');
  await expect(rows.nth(1)).toContainText('Short by 2');
  expect(await page.evaluate(() => fixtureReads.length)).toBe(readsBefore);
  expect(await page.evaluate(() => fixtureWrites)).toEqual([]);

  await page.evaluate(() => { schedSec = 'SEC:Finishing'; renderSchedule(); });
  await date.selectOption('2026-12-31');
  await expect(rows.nth(1)).toContainText('1 / 2');
});

test('no configured machine minima are not converted from stock app defaults', async ({ page, baseURL }) => {
  await openCoverage(page, baseURL, 'no-minimums');
  const panel = page.locator('#schedCoverageSummary');
  await expect(panel.locator('summary')).toContainText('No minimums set');
  await panel.locator('summary').click();
  await expect(panel.locator('li')).toHaveCount(0);
  await expect(panel).toContainText('No minimum is configured');
});

for (const role of ['member','admin-unscoped']) {
  test('machine coverage is not shown to ' + role, async ({ page, baseURL }) => {
    await openCoverage(page, baseURL, role);
    await expect(page.locator('#schedCoverageSummary')).toBeHidden();
    expect(await page.evaluate(() => window.MPScheduleCoverage.getRows('2026-12-31'))).toEqual([]);
  });
}
