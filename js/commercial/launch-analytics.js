/* Optional, consent-gated GA4 events. Never attach account or workforce data. */
(() => {
  'use strict';

  const events = new Set([
    'page_view', 'manager_registration_success', 'individual_registration_success',
    'first_excel_import', 'first_auto_schedule', 'trial_started',
    'demo_contact_click', 'demo_video_click', 'pwa_install',
    'play_store_click', 'pricing_view'
  ]);
  const consentKey = 'mp_launch_analytics_choice_v2';
  const attributionKey = 'mp_ga4_campaign_attribution_v1';
  const oncePrefix = 'mp_ga4_once_';
  const attributionTtl = 90 * 24 * 60 * 60 * 1000;
  const clickIds = ['gclid', 'gbraid', 'wbraid'];
  const utms = [
    'utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_term',
    'utm_content', 'utm_source_platform', 'utm_creative_format', 'utm_marketing_tactic'
  ];
  const campaignKeys = new Set([...clickIds, ...utms]);
  const denied = Object.freeze({
    ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
    analytics_storage: 'denied'
  });
  let measurement = '', loaded = false, consentInitialized = false;
  let pageViewMeasurement = '', pending = [];
  const pendingMarkers = new Set();
  let consentOverride = '';

  function consent() {
    if (consentOverride) return consentOverride;
    try { if (sessionStorage.getItem(consentKey) === 'deny') return 'deny'; } catch (_) {}
    try { return localStorage.getItem(consentKey) || ''; } catch (_) { return ''; }
  }

  function refreshSettingsControls() {
    try {
      document.querySelectorAll('[data-mp-analytics-settings]').forEach(button => {
        button.hidden = !measurement;
        if (button.style) button.style.display = measurement ? '' : 'none';
        if (button.id === 'app-analytics-choice')
          button.textContent = language() === 'hi' ? 'विश्लेषिकी सेटिंग' : 'Analytics settings';
      });
      const privacy = document.getElementById('app-privacy-link');
      if (privacy) privacy.textContent = language() === 'hi' ? 'गोपनीयता' : 'Privacy';
    } catch (_) {}
  }

  function safeCampaignValue(key, raw) {
    const value = String(raw || '').trim();
    if (!value || value.length > 120 || /[@<>]/.test(value)) return '';
    if (clickIds.includes(key)) return /^[A-Za-z0-9._~-]{8,120}$/.test(value) ? value : '';
    if ((value.match(/\d/g) || []).length >= 7) return '';
    const slug = value.replace(/\s+/g, '_');
    return /^[A-Za-z0-9._~-]{1,80}$/.test(slug) ? slug : '';
  }

  function currentCampaign() {
    const values = {};
    try {
      const params = new URLSearchParams(location.search || '');
      for (const [rawKey, rawValue] of params) {
        const key = rawKey.toLowerCase();
        if (!campaignKeys.has(key) || values[key]) continue;
        const value = safeCampaignValue(key, rawValue);
        if (value) values[key] = value;
      }
    } catch (_) {}
    return values;
  }

  function attribution() {
    if (consent() !== 'allow') return {};
    const incoming = currentCampaign();
    try {
      if (Object.keys(incoming).length) {
        localStorage.setItem(attributionKey, JSON.stringify({
          expires: Date.now() + attributionTtl, values: incoming
        }));
        return incoming;
      }
      const saved = JSON.parse(localStorage.getItem(attributionKey) || 'null');
      if (saved && saved.expires > Date.now() && saved.values && typeof saved.values === 'object') {
        const clean = {};
        for (const key of campaignKeys) {
          const value = safeCampaignValue(key, saved.values[key]);
          if (value) clean[key] = value;
        }
        return clean;
      }
      localStorage.removeItem(attributionKey);
    } catch (_) {}
    return {};
  }

  function safePageLocation() {
    try {
      const url = new URL(location.origin + location.pathname);
      for (const key of campaignKeys) {
        const value = attribution()[key];
        if (value) url.searchParams.set(key, value);
      }
      return url.href;
    } catch (_) { return ''; }
  }

  function safeOptions(options) {
    const safe = {};
    if (['short', 'long'].includes(options?.kind)) safe.kind = options.kind;
    if (['individual', 'team', 'plant', 'business'].includes(options?.plan)) safe.plan = options.plan;
    if (['monthly', 'annual'].includes(options?.period)) safe.period = options.period;
    return safe;
  }

  function send(name, details, marker) {
    if (consent() !== 'allow' || !measurement || !loaded) return false;
    if (marker) {
      try {
        if (localStorage.getItem(marker)) { pendingMarkers.delete(marker); return false; }
        localStorage.setItem(marker, '1');
      } catch (_) { pendingMarkers.delete(marker); return false; }
    }
    try {
      window.gtag('event', name, {
        ...details, send_to: measurement,
        page_location: safePageLocation(), page_referrer: ''
      });
      if (marker) pendingMarkers.delete(marker);
      return true;
    } catch (_) {
      if (marker) {
        try { localStorage.removeItem(marker); } catch (_) {}
        pendingMarkers.delete(marker);
      }
      return false;
    }
  }

  function flush() {
    const queue = pending;
    pending = [];
    for (const item of queue) {
      if (!send(item.name, item.details, item.marker)) {
        if (item.marker) pendingMarkers.delete(item.marker);
      }
    }
  }

  function dispatchConsent(choice) {
    try { window.dispatchEvent(new CustomEvent('mp-analytics-consent', { detail: { choice } })); } catch (_) {}
  }

  function setConsent(choice) {
    const next = choice === 'allow' ? 'allow' : 'deny';
    let persisted = false;
    consentOverride = next;
    try { localStorage.setItem(consentKey, next); persisted = true; } catch (_) {}
    if (!persisted && next === 'allow') consentOverride = 'deny';
    if (persisted && next === 'allow') try { sessionStorage.removeItem(consentKey); } catch (_) {}
    if (!persisted) try { sessionStorage.setItem(consentKey, 'deny'); } catch (_) {}
    if (next === 'allow') {
      currentCampaign();
      if (persisted) {
        try { start(); } catch (_) { if (measurement) window['ga-disable-' + measurement] = true; }
      }
    } else {
      pending = [];
      pendingMarkers.clear();
      try { localStorage.removeItem(attributionKey); } catch (_) {}
      if (measurement) {
        window['ga-disable-' + measurement] = true;
        if (loaded) {
          try { window.gtag('consent', 'update', denied); } catch (_) {}
        }
      }
    }
    dispatchConsent(consent());
    return persisted;
  }

  function language() {
    if (typeof L === 'function') return L('hi', 'en');
    const current = window._lang || document.documentElement?.lang || 'en';
    return String(current).toLowerCase().startsWith('hi') ? 'hi' : 'en';
  }

  function openSettings() {
    refreshSettingsControls();
    let dialog = document.getElementById('mp-analytics-consent-dialog');
    if (!dialog) {
      dialog = document.createElement('dialog');
      dialog.id = 'mp-analytics-consent-dialog';
      dialog.setAttribute('aria-labelledby', 'mp-analytics-consent-title');
      dialog.style.cssText = 'max-width:min(92vw,460px);width:100%;border:1px solid rgba(148,163,184,.45);border-radius:16px;padding:22px;background:var(--card,#fff);color:var(--text,#0f172a);box-shadow:0 20px 70px rgba(0,0,0,.35);font:inherit;';
      const title = document.createElement('h2');
      title.id = 'mp-analytics-consent-title';
      const copy = document.createElement('p');
      copy.id = 'mp-analytics-consent-copy';
      copy.style.cssText = 'line-height:1.55;font-size:14px;';
      const status = document.createElement('p');
      status.id = 'mp-analytics-consent-status';
      status.setAttribute('role', 'status');
      const actions = document.createElement('div');
      actions.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin-top:18px;';
      const makeButton = (id, style) => {
        const button = document.createElement('button');
        button.id = id; button.type = 'button'; button.style.cssText = style;
        actions.append(button); return button;
      };
      const allow = makeButton('mp-analytics-allow', 'border:0;border-radius:10px;padding:10px 14px;background:#f97316;color:#fff;font:inherit;font-weight:700;');
      const deny = makeButton('mp-analytics-deny', 'border:1px solid rgba(148,163,184,.55);border-radius:10px;padding:10px 14px;background:transparent;color:inherit;font:inherit;font-weight:700;');
      const close = makeButton('mp-analytics-close', 'border:0;border-radius:10px;padding:10px 14px;background:transparent;color:inherit;font:inherit;');
      const closeDialog = () => {
        if (typeof dialog.close === 'function') dialog.close();
        else dialog.removeAttribute('open');
      };
      allow.addEventListener('click', () => {
        if (!setConsent('allow')) {
          status.textContent = language() === 'hi'
            ? 'इस डिवाइस पर अनुमति सहेजी नहीं जा सकी; विश्लेषण बंद रहेगा।'
            : 'Your choice could not be saved on this device; analytics will stay off.';
          return;
        }
        closeDialog();
      });
      deny.addEventListener('click', () => {
        const saved = setConsent('deny');
        if (!saved) status.textContent = language() === 'hi'
          ? 'विश्लेषण अभी बंद है; यह पसंद इस सत्र के बाद सहेजी न भी रह सके।'
          : 'Analytics is off now, but this choice may not persist beyond this session.';
        else closeDialog();
      });
      close.addEventListener('click', closeDialog);
      dialog.addEventListener('click', event => { if (event.target === dialog) closeDialog(); });
      dialog.append(title, copy, status, actions);
      document.body.append(dialog);
    }
    const hi = language() === 'hi';
    dialog.querySelector('#mp-analytics-consent-title').textContent = hi ? 'वैकल्पिक उपयोग विश्लेषण' : 'Optional usage analytics';
    dialog.querySelector('#mp-analytics-consent-copy').textContent = hi
      ? 'आपकी अनुमति के बाद ही Google Analytics सीमित उत्पाद उपयोग और स्वीकृत अभियान स्रोत मापेगा। नाम, मोबाइल नंबर, ईमेल, Firebase UID, कर्मचारी या भुगतान डेटा नहीं भेजा जाता। आप कभी भी अनुमति बदल सकते हैं।'
      : 'Only after you allow it, Google Analytics measures limited product usage and approved campaign sources. Names, mobile numbers, email, Firebase UIDs, employee data and payment data are not sent. You can change this choice at any time.';
    dialog.querySelector('#mp-analytics-consent-status').textContent = hi
      ? (consent() === 'allow' ? 'इस ब्राउज़र पर अनुमति चालू है।' : 'इस ब्राउज़र पर विश्लेषण बंद है।')
      : (consent() === 'allow' ? 'Analytics is allowed on this browser.' : 'Analytics is off on this browser.');
    dialog.querySelector('#mp-analytics-allow').textContent = hi ? 'अनुमति दें' : 'Allow analytics';
    dialog.querySelector('#mp-analytics-deny').textContent = hi ? 'बंद रखें' : 'Keep off';
    dialog.querySelector('#mp-analytics-close').textContent = hi ? 'बंद करें' : 'Close';
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  }

  function start() {
    if (!measurement || consent() !== 'allow') return;
    attribution();
    window['ga-disable-' + measurement] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    if (!consentInitialized) {
      window.gtag('consent', 'default', denied);
      consentInitialized = true;
    }
    window.gtag('consent', 'update', {
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
      analytics_storage: 'granted'
    });
    if (!loaded) {
      window.gtag('js', new Date());
      window.gtag('config', measurement, {
        send_page_view: false, allow_google_signals: false,
        allow_ad_personalization_signals: false,
        page_location: safePageLocation(), page_referrer: ''
      });
      const script = document.createElement('script');
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
      script.referrerPolicy = 'no-referrer';
      script.async = true;
      try { document.head.append(script); loaded = true; }
      catch (_) { window['ga-disable-' + measurement] = true; return; }
    }
    if (pageViewMeasurement !== measurement) {
      pageViewMeasurement = measurement;
      send('page_view', {});
    }
    flush();
  }

  function configure(id) {
    if (!/^G-[A-Z0-9]{5,20}$/.test(id || '')) {
      if (measurement) window['ga-disable-' + measurement] = true;
      pending = []; pendingMarkers.clear();
      measurement = ''; loaded = false; consentInitialized = false; pageViewMeasurement = '';
      refreshSettingsControls();
      return;
    }
    if (measurement && measurement !== id) {
      window['ga-disable-' + measurement] = true;
      loaded = false; consentInitialized = false; pageViewMeasurement = '';
    }
    measurement = id;
    refreshSettingsControls();
    try { start(); } catch (_) { window['ga-disable-' + measurement] = true; }
  }

  function track(name, options = {}) {
    if (!events.has(name) || name === 'page_view' || consent() !== 'allow') return false;
    const details = safeOptions(options);
    if (!measurement || !loaded) {
      if (pending.length >= 20) return false;
      pending.push({ name, details, marker: '' });
      return true;
    }
    return send(name, details, '');
  }

  async function markerFor(name, scope) {
    try {
      const bytes = new TextEncoder().encode(name + '\u0000' + String(scope || ''));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      return oncePrefix + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
    } catch (_) { return ''; }
  }

  async function trackOnce(name, scope) {
    if (!events.has(name) || name === 'page_view' || consent() !== 'allow') return false;
    const marker = await markerFor(name, scope);
    if (!marker || consent() !== 'allow') return false;
    try { if (localStorage.getItem(marker)) return false; } catch (_) {}
    if (pendingMarkers.has(marker)) return false;
    if (!measurement || !loaded) {
      if (pending.length >= 20) return false;
      pendingMarkers.add(marker);
      pending.push({ name, details: {}, marker });
      return true;
    }
    return send(name, {}, marker);
  }

  document.addEventListener('click', event => {
    const link = event.target?.closest?.('a[href]');
    if (!link) return;
    try {
      const url = new URL(link.href, location.href);
      if (url.hostname === 'play.google.com' && url.pathname === '/store/apps/details' &&
          url.searchParams.get('id') === 'com.vkstech.manpower') track('play_store_click');
    } catch (_) {}
  });
  window.addEventListener('appinstalled', () => { void trackOnce('pwa_install', 'browser-profile'); });

  window.MP_LAUNCH_ANALYTICS = Object.freeze({
    configure, track, trackOnce, consent, setConsent, openSettings, refreshSettingsControls,
    available: () => Boolean(measurement)
  });
})();
