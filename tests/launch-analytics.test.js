'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const { webcrypto } = require('node:crypto');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'js/commercial/launch-analytics.js'), 'utf8');

function harness(href, storage = new Map()) {
  const session = new Map();
  const scripts = [];
  const listeners = new Map();
  const document = {
    documentElement: { lang: 'en' },
    head: { append(element) { scripts.push(element); } },
    body: { append() {} },
    createElement(tag) {
      return {
        tagName: tag.toUpperCase(), style: {}, attrs: {},
        setAttribute(name, value) { this.attrs[name] = value; },
        addEventListener() {}, append() {}, querySelector() { return null; },
        showModal() {}, close() {}
      };
    },
    querySelectorAll() { return []; },
    getElementById() { return null; },
    addEventListener(name, listener) {
      const set = listeners.get(name) || [];
      set.push(listener); listeners.set(name, set);
    }
  };
  const window = {
    dataLayer: [],
    addEventListener(name, listener) {
      const set = listeners.get('window:' + name) || [];
      set.push(listener); listeners.set('window:' + name, set);
    },
    dispatchEvent(event) {
      for (const listener of listeners.get('window:' + event.type) || []) listener(event);
    }
  };
  const context = {
    window, document, location: new URL(href), localStorage: {
      getItem(key) { return storage.has(key) ? storage.get(key) : null; },
      setItem(key, value) { storage.set(key, String(value)); },
      removeItem(key) { storage.delete(key); }
    },
    sessionStorage: {
      getItem(key) { return session.has(key) ? session.get(key) : null; },
      setItem(key, value) { session.set(key, String(value)); },
      removeItem(key) { session.delete(key); }
    },
    URL, URLSearchParams, TextEncoder, Uint8Array, crypto: webcrypto,
    Date, Set, Object, Array, String, Boolean, JSON, Number, Math,
    CustomEvent: class CustomEvent { constructor(type, options = {}) { this.type = type; this.detail = options.detail; } }
  };
  vm.runInNewContext(source, context, { filename: 'launch-analytics.js' });
  return {
    api: window.MP_LAUNCH_ANALYTICS, context, scripts, storage, session, listeners,
    fireDocument(name, event) { for (const listener of listeners.get(name) || []) listener(event); },
    fireWindow(name, event = { type: name }) {
      for (const listener of listeners.get('window:' + name) || []) listener(event);
    }
  };
}

function rows(env) {
  return env.context.window.dataLayer.map(entry => Array.from(entry));
}

function eventRows(env, name) {
  return rows(env).filter(row => row[0] === 'event' && row[1] === name);
}

test('analytics tag and page views stay off until optional consent', () => {
  const legacyChoice = new Map([['mp_launch_analytics_choice', 'allow']]);
  const env = harness('https://manpower.vkstech.com/?gclid=ClickId_12345678&utm_source=google', legacyChoice);
  env.api.configure('G-R3GS331191');
  assert.equal(env.scripts.length, 0);
  assert.equal(env.api.track('demo_contact_click'), false);

  env.api.setConsent('allow');
  assert.equal(env.scripts.length, 1);
  assert.equal(env.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-R3GS331191');
  assert.equal(eventRows(env, 'page_view').length, 1);
  env.api.configure('G-R3GS331191');
  assert.equal(eventRows(env, 'page_view').length, 1);
  const defaultConsent = rows(env).find(row => row[0] === 'consent' && row[1] === 'default')[2];
  assert.deepEqual(JSON.parse(JSON.stringify(defaultConsent)), {
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied'
  });
});

test('campaign attribution is allowlisted, sanitized, consented and retained across app navigation', () => {
  const storage = new Map();
  const first = harness('https://manpower.vkstech.com/?gclid=ClickId_12345678&gbraid=BridgeId_12345678&utm_source=google&utm_medium=cpc&utm_campaign=demo_launch&utm_term=9876543210&utm_content=987%20654-3210&email=person%40example.com&phone=919876543210&other=secret', storage);
  first.api.configure('G-R3GS331191');
  assert.equal(storage.has('mp_ga4_campaign_attribution_v1'), false);
  first.api.setConsent('allow');
  const page = new URL(eventRows(first, 'page_view')[0][2].page_location);
  assert.equal(page.searchParams.get('gclid'), 'ClickId_12345678');
  assert.equal(page.searchParams.get('gbraid'), 'BridgeId_12345678');
  assert.equal(page.searchParams.get('utm_source'), 'google');
  assert.equal(page.searchParams.get('utm_medium'), 'cpc');
  assert.equal(page.searchParams.get('utm_campaign'), 'demo_launch');
  assert.equal(page.searchParams.has('utm_term'), false);
  assert.equal(page.searchParams.has('utm_content'), false);
  assert.equal(page.searchParams.has('email'), false);
  assert.equal(page.searchParams.has('phone'), false);
  assert.equal(page.searchParams.has('other'), false);

  const app = harness('https://manpower.vkstech.com/app.html?setup=1&uid=synthetic-account', storage);
  app.api.configure('G-R3GS331191');
  const appPage = new URL(eventRows(app, 'page_view')[0][2].page_location);
  assert.equal(appPage.searchParams.get('gclid'), 'ClickId_12345678');
  assert.equal(appPage.searchParams.get('utm_campaign'), 'demo_launch');
  assert.equal(appPage.searchParams.has('setup'), false);
  assert.equal(appPage.searchParams.has('uid'), false);
});

test('event payloads allow only approved dimensions and reject unapproved conversion names', () => {
  const env = harness('https://manpower.vkstech.com/app.html?name=Ravi&employeeId=EMP-1&salary=90000');
  env.api.configure('G-R3GS331191');
  env.api.setConsent('allow');
  assert.equal(env.api.track('demo_video_click', {
    kind: 'short', plan: 'business', period: 'annual', name: 'Ravi', mobile: '9876543210',
    email: 'ravi@example.com', employeeId: 'EMP-1', uid: 'firebase-uid', salary: 90000
  }), true);
  const event = eventRows(env, 'demo_video_click').at(-1)[2];
  assert.deepEqual(Object.keys(event).sort(), ['kind', 'page_location', 'page_referrer', 'period', 'plan', 'send_to'].sort());
  assert.equal(event.kind, 'short');
  assert.equal(event.page_referrer, '');
  assert.equal(new URL(event.page_location).search, '');
  assert.equal(env.api.track('demo_booking_success'), false);
  assert.equal(env.api.track('purchase'), false);
  assert.equal(env.api.track('checkout_click'), false);
});

test('success events deduplicate per account in the same browser without storing raw UIDs', async () => {
  const env = harness('https://manpower.vkstech.com/app.html');
  env.api.configure('G-R3GS331191');
  env.api.setConsent('allow');
  const uid = 'synthetic-firebase-uid-DO-NOT-SEND';
  assert.equal(await env.api.trackOnce('manager_registration_success', uid), true);
  assert.equal(await env.api.trackOnce('manager_registration_success', uid), false);
  assert.equal(eventRows(env, 'manager_registration_success').length, 1);
  assert.equal(JSON.stringify(Array.from(env.storage.entries())).includes(uid), false);
});

test('revoking consent stops collection and removes locally retained attribution', () => {
  const env = harness('https://manpower.vkstech.com/?utm_source=google&utm_campaign=demo_launch');
  env.api.configure('G-R3GS331191');
  env.api.setConsent('allow');
  const before = rows(env).length;
  env.api.setConsent('deny');
  assert.equal(env.storage.has('mp_ga4_campaign_attribution_v1'), false);
  assert.equal(env.context.window['ga-disable-G-R3GS331191'], true);
  assert.equal(env.api.track('demo_contact_click'), false);
  assert.equal(rows(env).length, before + 1);
  const update = rows(env).filter(row => row[0] === 'consent' && row[1] === 'update').at(-1)[2];
  assert.equal(update.analytics_storage, 'denied');
});

test('storage failure fails closed without loading analytics or blocking the caller', () => {
  const storage = new Map();
  storage.set = () => { throw new Error('storage unavailable'); };
  const env = harness('https://manpower.vkstech.com/', storage);
  env.api.configure('G-R3GS331191');
  assert.equal(env.api.setConsent('allow'), false);
  assert.equal(env.api.consent(), 'deny');
  assert.equal(env.scripts.length, 0);
  assert.equal(env.api.track('manager_registration_success'), false);
  assert.equal(env.api.setConsent('deny'), false);
  assert.equal(env.session.get('mp_launch_analytics_choice_v2'), 'deny');
});

test('Play Store clicks and supported PWA installs are secondary and deduplicated', async () => {
  const env = harness('https://manpower.vkstech.com/app.html');
  env.api.configure('G-R3GS331191');
  env.api.setConsent('allow');
  const link = { href: 'https://play.google.com/store/apps/details?id=com.vkstech.manpower' };
  env.fireDocument('click', { target: { closest: selector => selector === 'a[href]' ? link : null } });
  assert.equal(eventRows(env, 'play_store_click').length, 1);
  env.fireWindow('appinstalled');
  env.fireWindow('appinstalled');
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(eventRows(env, 'pwa_install').length, 1);
});

test('registration, import and schedule hooks are located after successful backend paths', () => {
  const login = fs.readFileSync(path.join(root, 'js/auth/app-login.js'), 'utf8');
  const managerCall = login.indexOf("_fbCall('registerManagerCompany'");
  const managerVerify = login.indexOf('launchVerifiedRosterSession(_loginMobile, result.employeeId)', managerCall);
  const managerEvent = login.indexOf("trackOnce('manager_registration_success'", managerVerify);
  assert.ok(managerCall >= 0 && managerVerify > managerCall && managerEvent > managerVerify);

  const individualCall = login.indexOf("_fbCall('registerIndependent'");
  const individualVerify = login.indexOf('launchVerifiedRosterSession(_loginMobile,profile?.empObjId || profile?.employeeId)', individualCall);
  const individualEvent = login.indexOf("trackOnce('individual_registration_success'", individualVerify);
  assert.ok(individualCall >= 0 && individualVerify > individualCall && individualEvent > individualVerify);

  const importer = fs.readFileSync(path.join(root, 'js/team/roster-excel.js'), 'utf8');
  const confirmed = importer.indexOf('if(response?.results?.length===request.rows.length)');
  const importedEvent = importer.indexOf("trackOnce('first_excel_import'", confirmed);
  assert.ok(confirmed >= 0 && importedEvent > confirmed);
  assert.match(importer.slice(importedEvent, importedEvent + 150), /response\.results\.some\(row=>\['created','updated'\]/);

  const schedule = fs.readFileSync(path.join(root, 'js/schedule/app-sched-builder.js'), 'utf8');
  assert.match(schedule, /if \(!failures\.length && savedIds\.size\) window\.MP_LAUNCH_ONBOARDING\?\.firstSchedule\(\)/);
  const onboarding = fs.readFileSync(path.join(root, 'js/commercial/launch-onboarding.js'), 'utf8');
  assert.match(onboarding, /trackOnce\('first_auto_schedule',uid\)/);
});

test('Manager registration events require backend success and verified roster session', async () => {
  const login = fs.readFileSync(path.join(root, 'js/auth/app-login.js'), 'utf8');
  const match = login.match(/^async function _submitManagerReg\(\)\{[\s\S]*?^\}/m);
  assert.ok(match, 'Manager registration handler is present');

  async function submit({ callFails = false, verified = true, trialStarted = true } = {}) {
    const events = [];
    const error = { textContent: '', classList: { add() {}, remove() {} } };
    const values = { mgrName: 'Synthetic Manager', mgrCompany: 'Synthetic Co', mgrDesignation: 'Supervisor', mgrDepartment: 'Production' };
    const window = {
      _fbAuth: { currentUser: { uid: 'synthetic-uid' } },
      _fbCall: async () => {
        if (callFails) throw new Error('synthetic callable failure');
        return { employeeId: 'SYN-EMP', trialStarted };
      },
      MP_LAUNCH_ANALYTICS: { trackOnce(name, scope) { events.push([name, scope]); return Promise.resolve(true); } },
      MP_LAUNCH_ONBOARDING: { start() {} }
    };
    const context = {
      window,
      document: { getElementById(id) { return id === 'mgrRegErr' ? error : id === 'mgr-reg-submit' ? null : { value: values[id] || '' }; } },
      _loginMobile: '9000000000',
      launchVerifiedRosterSession: async () => verified,
      L: (_hi, en) => en,
      _newRegistrationRequestId: () => 'a'.repeat(32),
      console: { error() {} },
      Error
    };
    vm.runInNewContext(match[0] + '\nwindow.submitManager = _submitManagerReg;', context);
    await window.submitManager();
    return { events, error };
  }

  assert.deepEqual((await submit({ callFails: true })).events, []);
  assert.deepEqual((await submit({ verified: false })).events, []);
  assert.deepEqual((await submit({ trialStarted: false })).events, [
    ['manager_registration_success', 'synthetic-uid']
  ]);
  assert.deepEqual((await submit()).events, [
    ['manager_registration_success', 'synthetic-uid'],
    ['trial_started', 'synthetic-uid']
  ]);
  assert.equal((login.match(/trackOnce\('manager_registration_success'/g) || []).length, 1,
    'existing Manager login paths do not report a new registration');
});
