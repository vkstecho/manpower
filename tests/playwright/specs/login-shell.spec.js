const { test, expect } = require('@playwright/test');

test('landing page links to the application login', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route(url => url.origin !== origin, route => route.abort());
  // Isolate the UI from production Firebase. The app still runs its normal signed-out startup.
  await page.route('**/js/config/firebase-init.js*', route => route.fulfill({
    contentType: 'text/javascript',
    body: `window._fbAuth = { currentUser: null };
      window._fbReady = true;
      document.dispatchEvent(new Event('firebase-ready'));`
  }));
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.locator('a.login[href="app.html"]').click();
  await expect(page).toHaveURL(new URL('/app.html', baseURL).href);
  const mobile = page.locator('#loginMobile');
  await expect(mobile).toBeVisible();
  await expect(mobile).toHaveAccessibleName(/mobile number/i);
});

test('worker replaces the previous cache and recovers a cached shell offline', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/');
  await page.evaluate(async () => {
    await caches.open('manpower-v637-r38');
    await (await caches.open('mp-integrity')).put('/synthetic-integrity-check', new Response('preserve'));
  });
  await page.goto('/app.html');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  const state = await page.evaluate(async () => {
    const { port1, port2 } = new MessageChannel();
    const version = new Promise(resolve => { port1.onmessage = event => resolve(event.data); });
    navigator.serviceWorker.controller.postMessage({ type: 'GET_VERSION' }, [port2]);
    return { worker: await version, caches: await caches.keys(),
      integrity: await (await caches.match('/synthetic-integrity-check')).text() };
  });
  const version = (await (await page.request.get('/VERSION')).text()).trim();
  expect(state.worker.version).toBe(version);
  expect(state.caches).toContain(state.worker.cache);
  expect(state.caches).not.toContain('manpower-v637-r38');
  expect(state.integrity).toBe('preserve');
  await context.setOffline(true);
  const response = await page.reload();
  expect(response.ok()).toBe(true);
  expect(response.fromServiceWorker()).toBe(true);
  await expect(page.locator('#sessionLoadRetry')).toBeVisible();
  await context.setOffline(false);
  await expect(page).toHaveURL(new URL('/app.html', baseURL).href);
});
