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
  await expect(mobile).toHaveAccessibleName(/mobile number|मोबाइल नंबर/i);
});

test('worker replaces the previous cache and recovers a cached shell offline', async ({ page, context, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route(url => url.origin !== origin, route => route.abort());
  await page.goto('/');
  await page.evaluate(async () => {
    await caches.open('manpower-v638-r41');
    await caches.open('manpower-v639-r42');
    await caches.open('manpower-v639-r43');
    await caches.open('manpower-v639-r44');
    await caches.open('manpower-v639-r45');
    await caches.open('manpower-v639-r52');
    await caches.open('manpower-v639-r54');
    await caches.open('manpower-v639-r55');
    await caches.open('manpower-v639-r56');
    await caches.open('manpower-v639-r58');
    await caches.open('manpower-v639-r59');
    await caches.open('manpower-v639-r60');
    await caches.open('manpower-v639-r61');
    await caches.open('manpower-v639-r62');
    await caches.open('manpower-v639-r65');
    localStorage.setItem('mp_sched_offline_quarantine_synthetic',JSON.stringify([{day:3,shift:'B'}]));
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
  expect(state.caches).not.toContain('manpower-v638-r41');
  expect(state.caches).not.toContain('manpower-v639-r42');
  expect(state.caches).not.toContain('manpower-v639-r43');
  expect(state.caches).not.toContain('manpower-v639-r44');
  expect(state.caches).not.toContain('manpower-v639-r45');
  expect(state.caches).not.toContain('manpower-v639-r52');
  expect(state.caches).not.toContain('manpower-v639-r54');
  expect(state.caches).not.toContain('manpower-v639-r55');
  expect(state.caches).not.toContain('manpower-v639-r56');
  expect(state.caches).not.toContain('manpower-v639-r58');
  expect(state.caches).not.toContain('manpower-v639-r59');
  expect(state.caches).not.toContain('manpower-v639-r60');
  expect(state.caches).not.toContain('manpower-v639-r61');
  expect(state.caches).not.toContain('manpower-v639-r62');
  expect(state.caches).not.toContain('manpower-v639-r65');
  await expect(state.worker.cache).toBe('manpower-v639-r69-speed-local2');
  expect(state.integrity).toBe('preserve');
  const offlineScripts = await page.evaluate(async cacheName => {
    const cache = await caches.open(cacheName);
    const scripts = ['app-work-diary.js', 'sched-work-hours.js', 'app-announce.js', 'app-team-skills.js', 'app-team-ops-layer.js', 'app-schedule.js', 'schedule.html', 'schedule-compact.css', 'schedule-premium.css', 'schedule-trends.css', 'schedule-staffing.css', 'manager-premium.css','home-pending-premium.css','work-premium.css','people-premium.css','offline-my-shift.css','offline-my-shift.js','firebase-init.js'];
    const entries = (await cache.keys()).map(entry => new URL(entry.url).pathname.split('/').pop());
    return scripts.filter(script => !entries.includes(script));
  }, state.worker.cache);
  expect(offlineScripts).toEqual([]);
  // A new tab avoids colliding with a pending automatic reload from the old worker.
  await page.close();
  await context.setOffline(true);
  const reopened = await context.newPage();
  const response = await reopened.goto('/app.html');
  expect(response.ok()).toBe(true);
  expect(response.fromServiceWorker()).toBe(true);
  expect(await reopened.evaluate(()=>JSON.parse(localStorage.getItem('mp_sched_offline_quarantine_synthetic')))).toEqual([{day:3,shift:'B'}]);
  await expect(reopened.locator('#mp-offline-my-shift')).toContainText(/No offline copy is available|ऑफ़लाइन कॉपी उपलब्ध नहीं/);
  await expect(reopened.locator('#mainContent')).toBeHidden();
  await context.setOffline(false);
  await expect(reopened).toHaveURL(new URL('/app.html', baseURL).href);
});

for (const width of [360, 1280]) {
  test(`phone verification and language switching at ${width}px`, async ({ page, baseURL }) => {
    await page.setViewportSize({width, height: 850});
    await page.route(url => url.origin !== new URL(baseURL).origin, route => route.abort());
    await page.route('**/js/config/firebase-init.js*', route => route.fulfill({
      contentType:'text/javascript',
      body:`window._fbAuth = {currentUser:null};window._fbReady = true;
        window._fbAuthStateReady = async () => {};
        document.dispatchEvent(new Event('firebase-ready'));`
    }));
    await page.goto('/app.html');
    await page.waitForFunction(() => typeof _fbSendPhoneOtp === 'function');
    await expect(page.locator('#loadingScreen')).toBeHidden();
    await page.evaluate(() => {
      showStep(1);
      window.MP_LAUNCH_ANALYTICS.configure('G-TEST1234');
      window._fbAuth = {};
      const hosts = new Set();
      window.authCounts = { requests: 0, cleared: 0 };
      window._fbRecaptchaVerifierClass = class {
        constructor(auth, host) {
          if (hosts.has(host)) throw Error('reused captcha host');
          hosts.add(host);
        }
        clear() { window.authCounts.cleared++; }
      };
      window._fbSignInWithPhoneNumber = () => {
        window.authCounts.requests++;
        return new Promise((resolve, reject) => {
          window.acceptRequest = () => resolve({verificationId: 'synthetic', confirm() {}});
          window.failRequest = () => reject(Object.assign(Error('Hostname match not found'), {code:'auth/captcha-check-failed'}));
        });
      };
    });
    async function checkLabels(step) {
      const card = page.locator('#loginStep' + step + ' .login-card');
      for (const [language, privacy, settings] of [['hi','गोपनीयता','विश्लेषिकी सेटिंग'],['en','Privacy','Analytics settings']]) {
        await page.evaluate(lang => { selectLang(lang); closeModal(); }, language);
        await expect(card.locator('#app-privacy-link')).toHaveText(privacy);
        await expect(card.locator('#app-analytics-choice')).toHaveText(settings);
        const bounds = await card.boundingBox();
        const links = await card.locator('#appAnalyticsPrivacyLinks').boundingBox();
        expect(links.x).toBeGreaterThanOrEqual(bounds.x - 1);
        expect(links.x + links.width).toBeLessThanOrEqual(bounds.x + bounds.width + 1);
      }
    }
    await checkLabels(1);
    await page.locator('#loginMobile').fill('+12025550101');
    await page.evaluate(() => { void _sendOTP(); void _sendOTP(); });
    await page.waitForFunction(() => window.authCounts.requests === 1);
    await expect(page.locator('#loginStep2')).toBeHidden();
    await page.evaluate(() => window.failRequest());
    await expect(page.locator('#loginErr')).toContainText(/security|hostname|domain/i);
    await expect(page.locator('#loginStep2')).toBeHidden();
    await page.evaluate(() => { void _sendOTP(); });
    await page.waitForFunction(() => window.authCounts.requests === 2);
    await page.evaluate(() => window.acceptRequest());
    await expect(page.locator('#loginStep2')).toBeVisible();
    await checkLabels(2);
    await page.evaluate(() => { _otpResendAt = 0; });
    const resend = page.locator('#otpResendBtn');
    await expect(resend).toBeVisible();
    expect((await resend.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await resend.click();
    await page.waitForFunction(() => window.authCounts.requests === 3);
    await page.evaluate(() => window.failRequest());
    await expect(page.locator('#loginErr2')).toContainText(/security|hostname|domain/i);
    expect(await page.evaluate(() => window.authCounts)).toEqual({requests:3, cleared:3});
  });
}

test('slow session restoration keeps the loader visible until login is ready', async ({page, context, baseURL}) => {
  const origin = new URL(baseURL).origin;
  await context.route(url => url.origin !== origin, route => route.abort());
  await page.route('**/js/config/firebase-init.js*', route => route.fulfill({
    contentType:'text/javascript',
    body:`window._fbReady = true;
      window._fbAuth = {currentUser:null};
      const pending = new Promise(resolve => window.finishSessionLookup = resolve);
      window._fbAuthStateReady = () => pending;
      document.dispatchEvent(new Event('firebase-ready'));`
  }));
  await page.clock.install();
  await page.goto('/app.html');
  await page.waitForFunction(() => typeof finishSessionLookup === 'function');
  await page.clock.runFor(11000);
  await expect(page.locator('#loadingScreen')).toBeVisible();
  await expect(page.locator('#sessionLoadStatus')).toBeVisible();
  await page.evaluate(() => window.finishSessionLookup());
  await expect(page.locator('#loginMobile')).toBeVisible();
  await expect(page.locator('#loadingScreen')).toBeHidden();
});

test('worker displays each bound reminder once with an open or closed app',async({page,context,baseURL})=>{
  const origin=new URL(baseURL).origin;
  await context.route(url=>url.origin!==origin,route=>route.abort());
  await context.grantPermissions(['notifications'],{origin});
  // Keep a separate browser target to deliver a synthetic push after closing the app.
  const control=await context.newPage();
  const cdp=await context.newCDPSession(control);
  let registrationId;
  cdp.on('ServiceWorker.workerRegistrationUpdated',({registrations})=>{
    for(const row of registrations) if(row.scopeURL===origin+'/')registrationId=row.registrationId;
  });
  await cdp.send('ServiceWorker.enable');
  await page.goto('/app.html');
  await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  const worker=context.serviceWorkers().find(row=>new URL(row.url()).pathname==='/sw.js');
  const binding='a'.repeat(32);
  await worker.evaluate(async binding=>MP_PUSH_SHARED.edit('device',()=>({binding,expires:Date.now()+60000})),binding);
  await expect.poll(()=>registrationId).toBeTruthy();
  for(const [index,body] of ['Your G shift begins in 30 minutes at 09:00 AM.','आपकी N शिफ्ट 15 मिनट में रात 10:00 बजे शुरू होगी।'].entries()){
    if(index===0)await page.bringToFront();else await page.close();
    const event=String(index+1).repeat(32);
    const data={mp:'1',binding,event,route:'myshift',expires:String(Date.now()+60000),
      title:index?'शिफ्ट शुरू होने वाली है':'Shift Starting Soon',body};
    const payload=JSON.stringify({data});
    await cdp.send('ServiceWorker.deliverPushMessage',{origin,registrationId,data:payload});
    const visible=()=>worker.evaluate(async tag=>(await self.registration.getNotifications({tag})).map(n=>[n.title,n.body,n.data.route]),'mp-push-'+event);
    await expect.poll(visible).toEqual([[data.title,body,'myshift']]);
    // Closing the original makes any duplicate presentation observable.
    await worker.evaluate(async tag=>(await self.registration.getNotifications({tag})).forEach(n=>n.close()),'mp-push-'+event);
    await cdp.send('ServiceWorker.deliverPushMessage',{origin,registrationId,data:payload});
    // A later push acts as a processing barrier.
    const next={...data,event:(index?'d':'c').repeat(32)};
    await cdp.send('ServiceWorker.deliverPushMessage',{origin,registrationId,data:JSON.stringify({data:next})});
    await expect.poll(()=>worker.evaluate(async tag=>(await self.registration.getNotifications({tag})).length,'mp-push-'+next.event)).toBe(1);
    expect(await visible()).toEqual([]);
  }
});
