importScripts('/js/notifications/push-shared.js?v=6.39-r54');

/* Man Power — Service Worker v6.39
   Strategies:
   - Precache app shell + JS/CSS/icons/partials on install
   - HTML / navigation: network-first → cache fallback (fresh when online)
   - Static assets (js/css/img/fonts/manifest): stale-while-revalidate
   - Firebase / Google / external APIs: never intercept (live data)
   - Keeps mp-integrity cache (session token) across version bumps
*/
const SW_VERSION = '6.39';
const CACHE = 'manpower-v' + SW_VERSION.replace(/\./g, '') + '-r69-cost-local1';
const KEEP_CACHES = new Set([CACHE, 'mp-integrity']);

const PRECACHE = [
  './',
  './index.html',
  './app.html',
  './css/readability.css?v=6.39-r55',
  './css/schedule-compact.css?v=6.39-r59',
  './css/schedule-premium.css?v=6.39-r60',
  './css/schedule-trends.css?v=6.39-r59',
  './css/schedule-staffing.css?v=6.39-r59',
  './css/sched-coverage-summary.css?v=6.39-r54',
  './css/app.css?v=6.39-r68',
  './css/auth-contrast-r38.css?v=6.39-r54',
  './css/launch.css',
'./js/core/app.js?v=6.39-r61',
  './js/notifications/push-shared.js?v=6.39-r54',
  './js/notifications/push-client.js?v=6.39-r54',
  './js/core/app-core.js?v=6.39-r69-cost-local1',
  './js/core/form-actions.js?v=6.39-r54',
  './js/auth/app-login.js?v=6.39-r69-cost-local1',
  './js/auth/app-login-device.js?v=6.39-r54',
  './js/auth/app-session-auth.js?v=6.39-r54',
  './js/schedule/sched-work-hours.js?v=6.39-r65',
  './js/session/app-announce.js?v=6050',
  './js/session/app-work-diary.js?v=6.39-r69-diary-review',
  './js/team/app-team-ops-layer.js?v=6.39-r60',
  './js/team/app-team-skills.js?v=5014',
  './js/session/app-session-nav.js?v=6.39-r61',
  './js/session/app-session-settings-shift.js?v=6.39-r54',
  './js/session/app-session-settings-profile.js?v=6.39-r54',
  './js/session/app-session-settings-security.js?v=6.39-r60',
  './js/session/app-session-settings.js?v=6.39-r69-cost-local1',
  './js/session/app-account-backup.js?v=6.39-r69-cost-local1',
  './js/session/app-session-home.js?v=6.39-r69-cost-local1',
  './js/session/pay-gate.js?v=6.39-r54',
  './js/session/pay-trial.js?v=6.39-r54',
  './js/session/pay-admin.js?v=6.39-r54',
  './js/session/app-session-payment.js?v=6054',
  './js/auth/app-login-session.js?v=400020',
  './js/schedule/app-schedule.js?v=6.39-r62',
  './js/schedule/sched-coverage-summary.js?v=6.39-r54',
  './js/schedule/sched-admin-teams.js?v=6.39-r69-cost-local1',
  './js/team/app-team.js?v=6.39-r60',
  './js/team/app-team-import-core.js?v=6.39-r54',
  './js/team/app-team-emp-forms.js?v=6.39-r54',
  './js/team/app-team-excel-ops.js?v=6.39-r68',
  './js/team/roster-excel.js?v=6.39-r54',
  './js/schedule/sched-shift-edit.js?v=6.39-r68',
  './js/i18n/i18n_dict.js?v=5100',
  './js/schedule/app-sched-builder.js?v=6.39-r60',
  './js/schedule/sched-auto-coverage.js?v=5127',
  './js/team/app-team-import.js?v=5100',
  './js/team/app-team-print.js?v=6.39-r54',
'./js/schedule/sched-offline-queue.js?v=6.39-r54',
  './js/config/firebase-init.js?v=6.39-r69-cost-local1',
  './js/commercial/mp-commercial.js?v=6.39-r54',
  './js/core/polyfill.js',
  './js/config/config.js?v=6.39-r54',
  './js/config/private-media.js?v=6.39-r54',
  './js/core/utils.js',
  './js/commercial/public-offer.js?v=6.39-r54',
  './js/commercial/demo-videos.js?v=6.39-r54',
  './js/commercial/customer-care.js?v=6.39-r54',
  './js/commercial/catalog.js?v=6.39-r54',
  './js/commercial/launch-page.js?v=manager-premium-1',
  './js/commercial/launch-analytics.js?v=6.39-r54',
  './js/commercial/launch-onboarding.js?v=6.39-r54',
  './js/core/a11y.js?v=400020',
  './js/schedule/sched-clipboard.js?v=5100',
  './js/schedule/sched-undo.js?v=5100',
  './js/schedule/sched-cell-keys.js?v=5100',
  './js/i18n/i18n_locale.js',
  './js/i18n/i18n_ml.js?v=5100',
  './manifest.json',
  './assets/vkslogo512.png?v=6.39-r54',
  './assets/icon-180.png?v=6.39-r54',
  './assets/icon-192.png?v=6.39-r54',
  './assets/icon-512.png?v=6.39-r54',
  './assets/icon-maskable-192.png?v=6.39-r54',
  './assets/icon-maskable-512.png?v=6.39-r54',
  './assets/mp-logo-transparent.png?v=6.39-r54',
  './assets/og-manpower.png?v=6.39-r54',
  './assets/manpower-wordmark-dark-background.png?v=6.39-r54',
  './assets/favicon.ico?v=6.39-r54',
  './assets/favicon-16.png?v=6.39-r54',
  './assets/favicon-32.png?v=6.39-r54',
  './assets/favicon-48.png?v=6.39-r54',
  './assets/favicon-64.png?v=6.39-r54',
  './assets/favicon-96.png?v=6.39-r54',
  './assets/favicon-128.png?v=6.39-r54',
  './assets/favicon-144.png?v=6.39-r54',
  './assets/favicon-152.png?v=6.39-r54',
  './myshift.html',
  './schedule.html',
  './leave.html',
  './reports.html',
  './pending.html',
  './team.html',
  './instructions.html',
  './todo.html',
  './diary.html',
  './privacy.html',
  './js/config/firebase.local.js',
  './css/home-pending-premium.css?v=6.39-r60',
  './css/manager-premium.css?v=6.39-r60',
  './css/offline-my-shift.css?v=6.39-r61',
  './js/session/offline-my-shift.js?v=6.39-r61',
  './css/launch-premium.css',
  './assets/launch/schedule-phone-r59-en.webp',
  './assets/launch/schedule-desktop-r59-en.webp',
  './assets/launch/schedule-phone-r59-hi.webp',
  './assets/launch/schedule-desktop-r59-hi.webp',
  './css/work-premium.css?v=6.39-r69-diary-review',
  './css/people-premium.css?v=6.39-r60'
];

function isBypassHost(hostname) {
  return (
    hostname.includes('firebase') ||
    hostname.includes('googleapis') ||
    hostname.includes('gstatic') ||
    hostname.includes('google.com') ||
    hostname.includes('nager.at') ||
    hostname.includes('cloudfunctions') ||
    hostname.includes('firebasestorage')
  );
}

function isNavigationRequest(req) {
  return (
    req.mode === 'navigate' ||
    (req.method === 'GET' &&
      req.headers.get('accept') &&
      req.headers.get('accept').includes('text/html'))
  );
}

function isStaticAsset(url) {
  const p = url.pathname;
  return (
    p.endsWith('.js') ||
    p.endsWith('.css') ||
    p.endsWith('.png') ||
    p.endsWith('.jpg') ||
    p.endsWith('.jpeg') ||
    p.endsWith('.webp') ||
    p.endsWith('.svg') ||
    p.endsWith('.ico') ||
    p.endsWith('.woff') ||
    p.endsWith('.woff2') ||
    p.endsWith('.ttf') ||
    p.endsWith('.json') ||
    p.endsWith('.map')
  );
}

function isHtmlPath(url) {
  const p = url.pathname;
  return (
    p === '/' ||
    p.endsWith('.html') ||
    p.endsWith('/') ||
    (!p.includes('.') && url.origin === self.location.origin)
  );
}

/** Cache a successful response (clone once). */
function putInCache(request, response) {
  if (!response || !response.ok) return;
  // Only cache basic/cors same-origin style responses
  if (response.type === 'opaque') return;
  const copy = response.clone();
  caches.open(CACHE).then((c) => c.put(request, copy)).catch(() => {});
}

/** Precache list — tolerate individual failures so one missing file doesn't kill install. */
async function precacheAll() {
  const cache = await caches.open(CACHE);
  await Promise.all(
    PRECACHE.map(async (url) => {
      try {
        const res = await fetch(url, { cache: 'reload' });
        if (res && res.ok) await cache.put(url, res);
      } catch (e) {
        // ignore missing asset during install
      }
    })
  );
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheAll().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('manpower-v') && !KEEP_CACHES.has(k))
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  const data = event.data;
  if (data === 'SKIP_WAITING' || (data && data.type === 'SKIP_WAITING')) {
    self.skipWaiting();
  }
  if (data && data.type === 'GET_VERSION') {
    event.ports &&
      event.ports[0] &&
      event.ports[0].postMessage({ version: SW_VERSION, cache: CACHE });
  }
  if (data && data.type === 'CLEAR_RUNTIME_CACHE') {
    event.waitUntil(
      caches.open(CACHE).then(async (c) => {
        const keys = await c.keys();
        await Promise.all(keys.map((k) => c.delete(k)));
        await precacheAll();
      })
    );
  }
});

/**
 * Network-first for HTML/navigation — prefer fresh shell when online,
 * fall back to cache (and finally index.html) when offline.
 */
async function networkFirstHtml(request) {
  try {
    const response=await fetch(request,{signal:AbortSignal.timeout(3500)});
    if(response.ok){putInCache(request,response);return response;}
    if(response.status<500) return response;
  } catch (_) {}
  const url=new URL(request.url);
  const cache=await caches.open(CACHE);
  const exact=await cache.match(request) || await cache.match(request,{ignoreSearch:true});
  const app=url.pathname==='/app.html';
  const marketing=['/','/index.html','/landing/','/landing/index.html'].includes(url.pathname);
  const shell=exact || (app?await cache.match('/app.html'):marketing?await cache.match('/index.html'):null);
  if(shell) return shell;
  return new Response(
    '<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>ManPower</title><body style="font:16px system-ui;background:#101d32;color:#fff;padding:32px"><h1>ManPower</h1><p>Reconnect and try again. / इंटरनेट से जुड़कर फिर कोशिश करें।</p><a href="/app.html" style="color:#ffae7b">Try again</a></body></html>',
    {status:503,headers:{'Content-Type':'text/html; charset=utf-8'}});
}

/**
 * Stale-while-revalidate for static assets — instant from cache,
 * update in background for next visit.
 */
async function staleWhileRevalidate(request) {
  const activeCache = await caches.open(CACHE);
  const url = new URL(request.url);
  const versionOnly = url.searchParams.size === 1 && url.searchParams.has('v');
  const cached = await activeCache.match(request) ||
    (versionOnly ? await activeCache.match(request, {ignoreSearch: true}) : null);
  const networkPromise = fetch(request)
    .then((res) => {
      if (res && res.ok) putInCache(request, res);
      return res;
    })
    .catch(() => null);

  if (cached) {
    // Kick off background refresh; return cache immediately
    networkPromise.catch(() => {});
    return cached;
  }

  const networkRes = await networkPromise;
  if (networkRes) return networkRes;

  // Last resort: nothing
  return new Response('', { status: 504, statusText: 'Offline' });
}

/**
 * Cache-first for already-precached shell assets when offline is critical.
 * Falls through to SWR behavior when not in cache.
 */
async function cacheFirst(request) {
  const activeCache = await caches.open(CACHE);
  const cached = await activeCache.match(request);
  if (cached) {
    // Background refresh
    fetch(request)
      .then((res) => {
        if (res && res.ok) putInCache(request, res);
      })
      .catch(() => {});
    return cached;
  }
  try {
    const res = await fetch(request);
    if (res && res.ok) putInCache(request, res);
    return res;
  } catch (e) {
    return new Response('', { status: 504, statusText: 'Offline' });
  }
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // Never touch Firebase / Google / external APIs
  if (isBypassHost(url.hostname)) return;

  // Only handle same-origin app traffic
  if (url.origin !== self.location.origin || url.pathname.endsWith('/js/config/firebase.local.js')) return;

  // HTML / navigation → network-first
  if (isNavigationRequest(req) || isHtmlPath(url)) {
    event.respondWith(networkFirstHtml(req));
    return;
  }

  // JS / CSS / images / manifest → stale-while-revalidate (fast + fresh)
  if (isStaticAsset(url)) {
    event.respondWith(staleWhileRevalidate(req));
    return;
  }

  // Everything else same-origin: cache-first with network fallback
  event.respondWith(cacheFirst(req));
});


self.addEventListener('push',event=>{
  event.waitUntil((async()=>{
    let payload;
    try {payload=event.data?.json()?.data;} catch (_) {return;}
    if(!await MP_PUSH_SHARED.accept(payload).catch(()=>false)) return;
    await self.registration.showNotification(String(payload.title || 'ManPower').slice(0,120),{
      body:String(payload.body || '').slice(0,200),icon:'/assets/icon-192.png?v=6.39-r54',
      tag:'mp-push-'+payload.event,renotify:false,
      data:{binding:payload.binding,route:payload.route,...(payload.activation && {activation:payload.activation})}
    });
  })());
});

self.addEventListener('notificationclick',event=>{
  const notification=event.notification;
  if(!notification.tag.startsWith('mp-push-')) return;
  notification.close();
  event.waitUntil((async()=>{
    const {route,binding,activation}=notification.data || {};
    if(!MP_PUSH_SHARED.canRoute(route,activation) || !MP_PUSH_SHARED.tags.test(binding || '')) return;
    const current=await MP_PUSH_SHARED.edit('device').catch(()=>null);
    if(current?.binding!==binding || current.expires<=Date.now()) return;
    const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app=clients.find(client=>client.focused && new URL(client.url).pathname==='/app.html') ||
      clients.find(client=>new URL(client.url).pathname==='/app.html');
    if(app){
      try{
        await app.focus();
        app.postMessage({type:'mp-push-open',route,binding,...(activation && {activation})});
        return;
      }catch(_){}
    }
    const url=new URL('/app.html',self.location.origin);
    url.searchParams.set('n',route);
    url.searchParams.set('b',binding);
    if(activation) url.hash='mp-payment='+activation;
    await self.clients.openWindow(url.href);
  })());
});
