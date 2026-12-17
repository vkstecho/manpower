const {test,expect}=require('@playwright/test');

const offerScript=(offer)=> 'window.MP_PUBLIC_OFFER=Object.freeze({load:async()=>('+JSON.stringify(offer)+')});';
for(const width of [320,1440]) {
  test(`premium landing keeps the roster first and loads localized preview images at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});
    await page.route('**/js/commercial/public-offer.js*',r=>r.fulfill({contentType:'application/javascript',body:offerScript(null)}));
    await page.goto('/');
    const hero=page.locator('.hero');
    const shot=hero.locator('[data-shot]');
    const action=hero.getByRole('link',{name:'Try your roster'});
    await expect(action).toHaveAttribute('href','landing/roster-demo.html');
    await expect(hero.getByText('No sign-in for the demo',{exact:false})).toBeVisible();
    await expect(hero.locator('[data-trial]')).toHaveText('Get started');
    await expect(page.locator('#offer-status')).toHaveText('Contact sales for current pricing and availability.');
    await expect(page.locator('#mp-landing-videos')).toBeHidden();
    await expect(page.locator('.demo-browser-fallback')).toBeVisible();
    const device=width<700?'phone':'desktop';
    await expect.poll(()=>shot.evaluate(i=>i.naturalWidth && i.currentSrc)).toMatch(new RegExp('schedule-'+device+'-r59-en\\.webp$'));
    await expect(page.locator('.roster-journey-list li')).toHaveCount(3);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.getByRole('button',{name:'Switch to Hindi'}).click();
    await expect(page.locator('html')).toHaveAttribute('lang','hi');
    await expect(hero.locator('[data-roster-demo]')).toHaveAttribute('href','landing/roster-demo.html?lang=hi');
    await expect.poll(()=>shot.evaluate(i=>i.naturalWidth && i.currentSrc)).toMatch(new RegExp('schedule-'+device+'-r59-hi\\.webp$'));
    await page.locator('[data-feature="team"]').click();
    await expect(page.locator('#feature-img')).toHaveAttribute('src','assets/launch/team-hi.webp');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
test('a published walkthrough and configured trial remain available',async({page})=>{
  await page.route('**/js/commercial/public-offer.js*',r=>r.fulfill({contentType:'application/javascript',body:offerScript({
    trialConfigurationVersion:1,trialDays:60,videoShortUrl:'https://example.com/watch'
  })}));
  await page.goto('/');
  await expect(page.locator('.hero [data-trial]')).toHaveText('Start 60-Day Free Trial');
  await expect(page.locator('#short-video')).toBeVisible();
  await expect(page.locator('#short-video')).toHaveAttribute('href','https://example.com/watch');
  await expect(page.locator('.demo-browser-fallback')).toBeVisible();
});
