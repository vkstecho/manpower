const { test, expect } = require('@playwright/test');

const sectionNames = ['myshift','schedule','leave','reports','pending','team','instructions','todo','diary'];

test.use({ serviceWorkers: 'block' });

for (const failed of [null, 'leave']) {
  test(`startup fetches sections concurrently and inserts in order (${failed || 'all available'})`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL).origin;
    const requested = [];
    const waiters = [];
    let releaseRequests = false;
    await page.route(url => url.origin !== origin, route => route.abort());
    // A signed-out Firebase stub prevents external calls; real app shell and
    // section HTML are served by the built frontend.
    await page.route('**/js/config/firebase-init.js*', route => route.fulfill({
      contentType: 'text/javascript',
      body: `window._fbAuth={currentUser:null}; window._fbReady=true;
        document.dispatchEvent(new Event('firebase-ready'));`
    }));
    await page.route(url => url.origin === origin && sectionNames.includes(url.pathname.slice(1,-5))
      && url.pathname.endsWith('.html'), async route => {
      const name = new URL(route.request().url()).pathname.slice(1,-5);
      requested.push(name);
      if(!releaseRequests) await new Promise(resolve => waiters.push(resolve));
      if(name === failed) return route.fulfill({ status: 503, body: '' });
      // Reverse completion, independent of the intended placement order.
      await new Promise(resolve => setTimeout(resolve, (sectionNames.length-sectionNames.indexOf(name))*20));
      return route.continue();
    });
    try {
      await page.goto('/app.html', { waitUntil: 'domcontentloaded' });
      await expect.poll(() => [...requested].sort()).toEqual([...sectionNames].sort());
    } finally {
      releaseRequests = true;
      waiters.forEach(resolve => resolve());
    }
    const inserted = await page.evaluate(async (names) => {
      await window.__sectionsReady;
      return Array.from(document.querySelector('#mainContent').children)
        .map(el => el.id.slice(4))
        .filter(name => names.includes(name));
    }, sectionNames);
    expect(inserted).toEqual(sectionNames.filter(name => name !== failed));
    await expect(page.locator('#loginMobile')).toBeVisible();
  });
}
