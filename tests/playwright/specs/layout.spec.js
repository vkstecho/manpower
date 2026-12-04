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
    await expect(total).toBeVisible();
    expect(await total.evaluate(node => getComputedStyle(node).position)).toBe(width < 900 ? 'static' : 'sticky');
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
