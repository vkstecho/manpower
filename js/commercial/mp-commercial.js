/**
 * Man Power v3.0.7 — Commercial / UX add-on
 * Include AFTER firebase-init and app core scripts:
 *   <script src="js/commercial/mp-commercial.js?v=300007"></script>
 *
 * Features:
 * - Hide Install when Play Store TWA / standalone
 * - Share App modal (Play Store + PWA)
 * - Paid-till plans: Managers full tiers, Members ₹99 only
 * - Annual = monthly × 12 × (1 − discount%), default 17%
 * - Leave reason helpers + shift legend colours/timings helpers
 */
(function (global) {
  'use strict';

  var PLAY_STORE =
    'https://play.google.com/store/apps/details?id=com.vkstech.manpower';
  var WEB_APP = 'https://manpower.vkstech.com';
  // ─── Install / TWA detection ───────────────────────────────────────────
  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)
        return true;
      if (navigator.standalone === true) return true;
    } catch (e) {}
    return false;
  }

  function isPlayStoreTwa() {
    try {
      if (
        document.referrer &&
        document.referrer.indexOf('android-app://com.vkstech.manpower') === 0
      )
        return true;
      // Android WebView / TWA heuristic when already installed
      var ua = navigator.userAgent || '';
      if (isStandalone() && /Android/i.test(ua)) return true;
    } catch (e) {}
    return false;
  }

  function hideInstallButtons() {
    var hide = isStandalone() || isPlayStoreTwa() || window.__pwaInstalled === true;
    try {
      if (hide) document.documentElement.classList.add('mp-installed');
      else document.documentElement.classList.remove('mp-installed');
      if (document.body) {
        if (hide) document.body.classList.add('mp-installed');
        else document.body.classList.remove('mp-installed');
      }
    } catch (eCls) {}
    try {
      // Clear stale flag when user is in a normal browser tab so Install reappears
      if (!hide && window.matchMedia && window.matchMedia('(display-mode: browser)').matches) {
        localStorage.removeItem('mp_pwa_installed');
      }
    } catch (e) {}
    [
      'loginPwaBtn',
      'loginAndroidStoreBtn',
      'loginInstallRow',
      'pwaInstallBtn',
      'pwaBanner'
    ].forEach(function (id) {
      var el = document.getElementById(id);
      if (!el) return;
      if (hide) {
        el.style.display = 'none';
      } else if (id === 'pwaInstallBtn') {
        el.style.display = 'flex';
      } else {
        el.style.display = '';
      }
    });
    if (hide) {
      var android = document.getElementById('loginAndroidStoreBtn');
      if (android) android.style.display = 'none';
    }
  }

  
  // Ensure Play Store link always points to official listing
  try {
    var _ps = document.getElementById('loginAndroidStoreBtn');
    if (_ps) {
      _ps.href = PLAY_STORE;
      _ps.setAttribute('href', PLAY_STORE);
    }
  } catch (e) {}

  window._mpHideInstallButtons = hideInstallButtons;
  window.addEventListener('appinstalled', function () {
    window.__pwaInstalled = true;
    hideInstallButtons();
  });
  document.addEventListener('DOMContentLoaded', function () {
    hideInstallButtons();
    setTimeout(hideInstallButtons, 400);
    setTimeout(hideInstallButtons, 1500);
  });

  // ─── Share App (override if core already defined — call this from UI) ─
  async function shareAppCommercial() {
    try {
      if (typeof _loadShareAppLink === 'function') await _loadShareAppLink();
    } catch (e) {}
    var iosUrl = WEB_APP;
    var androidUrl = PLAY_STORE;
    try {
      var c = window._shareAppLinkCache;
      if (c && c.url && String(c.url).trim()) androidUrl = String(c.url).trim();
    } catch (e) {}
    window._shareIosUrl = iosUrl;
    window._shareAndroidUrl = androidUrl;

    var html = [
      '<div class="modal-handle"></div>',
      '<div class="modal-title">📤 Share App</div>',
      '<div style="font-size:12px;color:var(--muted2);margin:0 0 14px;line-height:1.45">Choose platform</div>',
      '<button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare&&_doPlatformShare(\'ios\')">',
      '<div class="pa-icon" style="background:rgba(0,0,0,.06);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden">',
      '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24" fill="#1d1d1f"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 15 2.94 10.53 4.7 7.5c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/></svg>',
      '</div>',
      '<div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">iPhone / iPad</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Apple · Web app · Add to Home Screen</div></div>',
      '<div class="pa-arrow">›</div></button>',
      '<button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare&&_doPlatformShare(\'android\')">',
      '<div class="pa-icon" style="background:rgba(1,135,95,.12);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden">',
      '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 512 512"><path fill="#00A0FF" d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1z"/><path fill="#00F076" d="M325.3 277.7l60.1 60.1L104.6 499l220.7-221.3z"/><path fill="#FFD500" d="M104.6 13L325.3 234.3 385.4 174.2 465.3 128 104.6 13z"/><path fill="#FF3A44" d="M104.6 499l360.7-115.2-79.9-46.1-60.1 60.1L104.6 499z"/><path fill="#00D6FF" d="M104.6 13v486L325.3 256 104.6 13z"/></svg>',
      '</div>',
      '<div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">Android</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Google Play Store</div></div>',
      '<div class="pa-arrow">›</div></button>',
      '<button type="button" class="profile-action" style="width:100%;margin-bottom:10px;text-align:left;display:flex;align-items:center;gap:12px;padding:12px 14px" onclick="closeModal();_doPlatformShare&&_doPlatformShare(\'desktop\')">',
      '<div class="pa-icon" style="background:rgba(0,120,212,.12);display:flex;align-items:center;justify-content:center;width:44px;height:44px;min-width:44px;border-radius:12px;overflow:hidden">',
      '<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 24 24"><path fill="#0078D4" d="M3 5.1L10.5 4v7.2H3V5.1zm0 13.8v-6.3h7.5V20L3 18.9zM11.4 4L21 2.7v8.5h-9.6V4zM21 21.3L11.4 20v-7.2H21v8.5z"/></svg>',
      '</div>',
      '<div style="flex:1;min-width:0;text-align:left"><div class="pa-label" style="font-weight:800">Windows / Desktop</div><div class="pa-sub" style="font-size:11px;color:var(--muted2)">Web app · Install as PWA</div></div>',
      '<div class="pa-arrow">›</div></button>',
      '<button type="button" class="cancel-btn" style="width:100%;margin-top:4px" onclick="closeModal()">Cancel</button>'
    ].join('');

    if (typeof openModal === 'function') openModal(html);
    else alert('Open: Android ' + androidUrl + ' | iOS ' + iosUrl);
  }

  // Prefer commercial share when this file loads last
  window.shareAppCommercial = shareAppCommercial;
  if (!window._shareAppOriginal && typeof window.shareApp === 'function') {
    window._shareAppOriginal = window.shareApp;
  }
  window.shareApp = shareAppCommercial;

  if (!window._doPlatformShare) {
    window._doPlatformShare = function (kind) {
      if (kind === 'desktop') {
        try {
          if (typeof triggerPWAInstall === 'function') {
            triggerPWAInstall();
            return;
          }
        } catch (e) {}
        try {
          if (typeof _showInstallInstructions === 'function') {
            _showInstallInstructions();
            return;
          }
        } catch (e2) {}
      }
      var url =
        kind === 'ios'
          ? window._shareIosUrl || WEB_APP
          : window._shareAndroidUrl || PLAY_STORE;
      var text =
        kind === 'ios'
          ? 'Man Power — Team Management (iOS / Web)'
          : 'Man Power — Install from Play Store';
      try {
        if (navigator.share) {
          navigator.share({ title: 'Man Power', text: text, url: url }).catch(function () {
            try {
              window.open(url, '_blank', 'noopener');
            } catch (e) {
              location.href = url;
            }
          });
          return;
        }
      } catch (e) {}
      try {
        window.open(url, '_blank', 'noopener');
      } catch (e2) {
        location.href = url;
      }
    };
  }

  // ─── Subscription plans ────────────────────────────────────────────────
  function getSubscriptionPlans(cfg) {
    return MP_CATALOG.read(cfg?.commercial,{strictLinks:false})?.plans || [];
  }
  window._getSubscriptionPlans = getSubscriptionPlans;

  function isTeamPayer() {
    return SESSION.role === 'manager' || (typeof isAdmin === 'function' && isAdmin());
  }

  let checkoutRequest, checkAfterPayment;
  async function razorpayCheckout(request,button){
    const uid=window._fbAuth?.currentUser?.uid;
    if(!uid || checkoutRequest || button?.disabled) return;
    const dialog=button?.closest('.mp-plan-dialog');
    const controls=[...(dialog?.querySelectorAll('button[data-mp-automatic],button[data-mp-check-payment]') || [])];
    const notice=dialog?.querySelector('[data-mp-payment-notice]');
    const waiting=L('Razorpay से पुष्टि हो रही है…','Checking with Razorpay…');
    if(notice) notice.textContent=waiting;
    for(const control of controls) control.disabled=true;
    checkoutRequest=request;
    try{
      const result=await window._fbCall('manageRazorpayCheckout',request);
      if(uid!==window._fbAuth?.currentUser?.uid || (dialog && !dialog.isConnected)) return;
      if(result?.status==='activated'){
        _invalidateCommercialEntitlement();
        await _refreshUserPaidUntilFromServer();
        if(uid!==window._fbAuth?.currentUser?.uid || (dialog && !dialog.isConnected)) return;
      }
      showRazorpayCheckout(result);
    }catch(error){
      if(notice && uid===window._fbAuth?.currentUser?.uid) notice.textContent=error.message?.includes('seat limit')?
        L('अभी की सदस्य सीमा वाला या उससे बड़ा प्लान चुनें, या अवधि समाप्त होने तक प्रतीक्षा करें।',
          'Choose a plan with at least your current seat limit, or wait for the current plan to expire.'):L(
        'भुगतान की पुष्टि नहीं हुई। भुगतान हो चुका है तो दोबारा न करें, स्थिति जाँचें।',
        'Checkout status is unavailable. If you already paid, check status before trying again.');
    }finally{
      checkoutRequest=null;
      for(const control of controls) control.disabled=false;
    }
  }

  function showRazorpayCheckout(result){
    const verifiedUrl=result?.status==='pending'?MP_CATALOG.cleanPaymentLink(result.url):'';
    const states={
      none:L('हाल का Razorpay चेकआउट नहीं मिला।','No recent Razorpay checkout was found.'),
      creating:L('लिंक की पुष्टि बाकी है। कुछ देर बाद स्थिति जाँचें।','Link confirmation is pending. Check status again shortly.'),
      pending:L('Razorpay पर भुगतान पूरा करें। लौटने पर स्थिति जाँचें।','Complete the payment on Razorpay, then return to check status.'),
      expired:L('इस लिंक की अवधि समाप्त हो गई। नया भुगतान शुरू करने से पहले स्थिति देखें।','This link expired. Confirm the status before starting a new payment.'),
      cancelled:L('यह Razorpay लिंक रद्द हो गया।','This Razorpay link was cancelled.'),
      review:L('इस भुगतान की सहायता टीम समीक्षा करेगी। उसी भुगतान को दोबारा न करें।','Support needs to review this checkout. Avoid paying for it again.'),
      activated:L('भुगतान सत्यापित और सदस्यता सक्रिय है।','Payment verified and subscription is active.')
    };
    const tier=MP_CATALOG.tiers.find(plan=>plan.id===result?.planId);
    const info=tier?`<p><strong>${escHtml(L(tier.hi,tier.name))}</strong> · ${result.planPeriod==='annual'?L('वार्षिक','Annual'):L('मासिक','Monthly')} · ₹${MP_CATALOG.amount(result.amountPaise/100)}</p>`:'';
    const paid=Date.parse(result?.paidUntil);
    const until=Number.isFinite(paid)?`<p>${L('वैधता','Paid through')} ${escHtml(new Date(paid).toLocaleDateString(_lang==='hi'?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata'}))}</p>`:'';
    openModal(`<section class="mp-plan-dialog"><h2 class="modal-title">${L('ManPower भुगतान','ManPower payment')}</h2>
      ${info}<p aria-live="polite" data-mp-payment-notice>${states[result?.status] || states.none}</p>${until}
      ${result?.reference?'<p>'+L('संदर्भ','Reference')+' · '+escHtml(result.reference)+'</p>':''}
      ${verifiedUrl?'<a class="mp-plan-pay" data-mp-open-razorpay href="'+escHtml(verifiedUrl)+'" target="_blank" rel="noopener noreferrer">'+L('Razorpay खोलें','Open Razorpay')+'</a>':''}
      ${result?.status!=='activated'?'<button type="button" class="cancel-btn" data-mp-check-payment>'+L('भुगतान स्थिति जाँचें','Check payment status')+'</button>':''}
      <button type="button" class="cancel-btn" onclick="openMemberPayPlans()">${L('योजनाएँ','Subscription plans')}</button></section>`);
    const check=document.querySelector('.mp-plan-dialog [data-mp-check-payment]');
    if(check){
      check.onclick=()=>razorpayCheckout({action:'status',...(result?.reference&&{reference:result.reference})},check);
      const link=document.querySelector('.mp-plan-dialog [data-mp-open-razorpay]');
      link?.addEventListener('click',()=>{checkAfterPayment=check;});
    }
  }

  function checkReturningPayment(){
    if(document.hidden || checkoutRequest || !checkAfterPayment) return;
    const check=checkAfterPayment;
    checkAfterPayment=null;
    if(check.isConnected) check.click();
  }
  window.addEventListener('focus',checkReturningPayment);
  document.addEventListener('visibilitychange',checkReturningPayment);

  function retireSubscriptionView(body) {
    if (!body?.isConnected) return;
    body.replaceChildren();
    const refresh = document.createElement('button');
    refresh.type = 'button';
    refresh.className = 'cancel-btn';
    refresh.textContent = L('सदस्यता की जानकारी फिर लोड करें','Reload subscription details');
    refresh.onclick = () => openMemberPayPlans();
    body.append(refresh);
    delete body.dataset.loaded;
  }
  document.addEventListener('mp-entitlement-invalidated',()=>{
    retireSubscriptionView(document.querySelector('[data-subscription-body]'));
  });
  document.addEventListener('mp-entitlement-reloaded',()=>{
    retireSubscriptionView(document.querySelector('[data-subscription-body][data-loaded]'));
  });

  async function openManagerSubscription(user,period,snapshot) {
    const identity = _commercialIdentityKey();
    const epoch = _commercialEpoch;
    const close = '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>';
    openModal('<section class="mp-plan-dialog modal-scroll-body"><header class="mp-plan-heading"><h2>'+L('मेरी सदस्यता','My Subscription')+'</h2>'+close+'</header><div data-subscription-body role="status">'+L('लोड हो रहा है…','Loading…')+'</div></section>');
    const body = document.querySelector('[data-subscription-body]');
    const sameSession = () => body.isConnected && epoch === _commercialEpoch &&
      identity === _commercialIdentityKey() && SESSION.authUid === user.uid && !window._fbAuth?.currentUser?.isAnonymous;
    const [cfg, offer, entitlement] = await Promise.all([
      snapshot || _loadPaymentSettings(true), MP_PUBLIC_OFFER.load(), _loadCommercialEntitlement()
    ]);
    if (!sameSession()) return;
    const cat = MP_CATALOG.read(cfg.commercial,{strictLinks:false}) || MP_CATALOG.read(offer,{strictLinks:false});
    const plans = (cat?.plans || []).filter(plan=>plan.id !== 'individual');
    const sub = entitlement?.subscription;
    const planId = sub ? sub.plan?.id : entitlement?.plan?.planId;
    const planLabel = sub ? sub.plan?.label : entitlement?.plan?.planLabel;
    const current = plans.find(plan=>plan.id === planId);
    const employees = sub || !entitlement ? null : await fbGet('employees').catch(()=>undefined);
    if (!sameSession()) return;
    if (entitlement !== window._verifiedCommercialEntitlement && window._verifiedCommercialEntitlement) {
      retireSubscriptionView(body);
      return;
    }
    const inactive = ['resigned','removed','left','left_team','inactive','revoked','archived','pending'];
    const rosterUsage = employees && SESSION.companyId ? Object.entries(employees).filter(([id,emp])=>
      id !== SESSION.empObjId && emp?.managerUid === user.uid && emp.companyId === SESSION.companyId &&
      !inactive.includes(emp.status) && emp.isTeamManager !== true && emp.role !== 'manager').length : null;
    const usage = sub ? (Number.isSafeInteger(sub.usage?.activeEmployees) ? sub.usage.activeEmployees : null) : rosterUsage;
    const unknown = L('जानकारी उपलब्ध नहीं','Unavailable');
    const hi = _lang === 'hi';
    const valid = Date.parse(sub ? sub.effective?.validUntil : entitlement?.paidUntil);
    const formatDate = ms => Number.isFinite(ms) ? new Date(ms).toLocaleDateString(hi?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata'}) : unknown;
    const date = formatDate(valid);
    // Only the Manager self-callable can attest to a purchase. Legacy access dates include trials.
    const purchased = sub?.purchased?.validUntil;
    const purchasedMs = typeof purchased === 'string' ? Date.parse(purchased) : NaN;
    const purchasedDate = Number.isFinite(purchasedMs) && new Date(purchasedMs).toISOString() === purchased
      ? formatDate(purchasedMs) : unknown;
    const capacity = sub ? sub.effective?.capacity : entitlement?.seatLimit;
    const capacityApplied = sub ? sub.overrides?.capacityApplied : entitlement?.managerEntitlementOverride?.seatLimitControlled;
    const validityApplied = sub ? sub.overrides?.validityApplied : entitlement?.managerEntitlementOverride?.validTillControlled;
    const admin = L(' (एडमिन द्वारा निर्धारित)',' (set by Admin)');
    const states = {active:L('सक्रिय','Active'),expired:L('समाप्त','Expired'),trial:L('परीक्षण अवधि','Trial'),
      trial_expired:L('परीक्षण अवधि समाप्त','Trial expired'),inactive:L('निष्क्रिय','Inactive'),
      not_required:L('सदस्यता आवश्यक नहीं','No subscription required'),not_recorded:L('दर्ज नहीं','Not recorded')};
    const status = sub ? states[sub.status] || unknown : !entitlement ? unknown : Number.isFinite(valid) ?
      (valid >= Date.now() ? L('सक्रिय','Active') : L('समाप्त','Expired')) :
      entitlement.enabled === false ? L('सदस्यता आवश्यक नहीं','No subscription required') : L('वैधता दर्ज नहीं','No validity recorded');
    const currentName = (current ? (hi?current.hi:current.name) : planLabel || planId) || unknown;
    const rows = [
      [L('वर्तमान योजना','Current plan'),currentName],
      [L('टीम की सीट सीमा','Team seat limit'),capacity != null ? String(capacity)+(capacityApplied?admin:'') : unknown],
      [L('उपयोग में सीटें','Employee seats in use'),usage],
      [sub ? L('मूल वैधता','Base validity') : L('सदस्यता की वैधता','Subscription validity'),sub ? formatDate(Date.parse(sub.base?.validUntil)) : validityApplied ? unknown : date],
      [L('ऐप की पहुँच इस तारीख तक','Access valid until'),date+(validityApplied?admin:'')],
      ...(sub ? [
        [L('मूल क्षमता','Base capacity'),sub.base?.capacity],
        [L('योजना अवधि','Plan period'),({monthly:L('मासिक','Monthly'),annual:L('वार्षिक','Annual')})[sub.plan?.period]],
        [L('प्रभावी पहुँच','Effective access'),typeof sub.effective?.active === 'boolean' ? (sub.effective.active ? states.active : states.inactive) : unknown]
      ] : []),
      [L('खरीदी गई सदस्यता की वैधता','Purchased validity'),purchasedDate],
      [L('स्थिति','Status'),status]
    ];
    const seats = Number.isSafeInteger(usage) && Number.isSafeInteger(capacity) && capacity > 0
      ? L(usage+' / '+capacity+' सीटें उपयोग में',usage+' of '+capacity+' seats used') : L('सीट उपयोग उपलब्ध नहीं','Seat use unavailable');
    const access = Number.isFinite(valid) ? L('पहुँच '+date+' तक','Access until '+date) : null;
    const overview = '<p data-subscription-overview style="background:var(--panel);border:1px solid var(--border2);border-radius:12px;padding:10px 12px;line-height:1.5;margin-top:0"><strong>'+escHtml(currentName+' · '+status)+'</strong><br>'+
      escHtml([seats,access].filter(Boolean).join(' · '))+'</p>';
    const summary = overview+'<dl>'+rows.map(([key,value])=>'<dt>'+key+'</dt><dd>'+escHtml(String(value ?? unknown))+'</dd>').join('')+'</dl>';
    let term = period === 'annual' ? 'annual' : 'monthly';
    const terms = {monthly:L('मासिक','Monthly'),annual:L('वार्षिक','Annual')};
    const buttons = Object.entries(terms).map(([key,label])=>'<button type="button" class="mp-plan-toggle" data-plan-period="'+key+'" aria-pressed="'+(term===key)+'">'+label+'</button>').join('');
    const cards = plans.map(plan=>{
      const action = current?.id === plan.id ? L('नवीनीकरण','Renew') : !current ? L('योजना चुनें','Select plan') :
        plan.limit > current.limit ? L('अपग्रेड','Upgrade') : L('डाउनग्रेड','Downgrade');
      const blocked = usage !== null && plan.limit < usage;
      return '<article class="mp-plan-card"><div><strong>'+escHtml(hi?plan.hi:plan.name)+'</strong><div>'+plan.limit+' '+L('सीटें','seats')+' · <span data-plan-price="'+plan.id+'">₹'+MP_CATALOG.amount(plan[term],hi?'hi':'en')+' · '+terms[term]+'</span></div></div>'+
        '<button class="mp-plan-pay" type="button" data-select-plan="'+plan.id+'" aria-pressed="false" '+(blocked?'disabled':'')+'>'+action+'</button>'+
        (blocked?'<p>'+L('उपयोग में सीटें इस योजना की सीमा से अधिक हैं।','Seats in use exceed this plan’s limit.')+'</p>':'')+'</article>';
    }).join('');
    const instructions = '<p style="font-size:13px;color:var(--muted2);line-height:1.5">'+
      L('भुगतान का तरीका देखने के लिए योजना चुनें। मैन्युअल भुगतान का सत्यापन सहायता टीम करती है।','Choose a plan for payment instructions. For manual payments, support confirms your payment before activation.')+'</p>';
    body.innerHTML = summary + (plans.length ? instructions+'<div class="mp-plan-period" role="group" aria-label="'+L('बिलिंग अवधि','Billing period')+'">'+buttons+'</div><div class="mp-plan-list">'+cards+'</div>' :
      '<p>'+L('प्रकाशित योजनाएँ उपलब्ध नहीं हैं।','Published plans unavailable.')+'</p>') +
      '<div data-plan-selection aria-live="polite"></div><button class="cancel-btn" type="button" data-plan-support>'+L('सदस्यता सहायता','Subscription support')+'</button>';
    body.dataset.loaded = 'true';
    function viewIsCurrent() {
      if (sameSession() && body.dataset.loaded && (!entitlement || _currentCommercialEntitlement() === entitlement)) return true;
      retireSubscriptionView(body);
      return false;
    }
    let selection = '';
    body.querySelector('[data-plan-support]').onclick=()=>{ if(viewIsCurrent()) openCustomerCarePage(selection); };
    for(const button of body.querySelectorAll('[data-plan-period]')) button.onclick=()=>{
      if (!viewIsCurrent() || term === button.dataset.planPeriod) return;
      term = button.dataset.planPeriod;
      for(const toggle of body.querySelectorAll('[data-plan-period]')) toggle.setAttribute('aria-pressed',String(toggle===button));
      for(const plan of plans) body.querySelector('[data-plan-price="'+plan.id+'"]').textContent =
        '₹'+MP_CATALOG.amount(plan[term],hi?'hi':'en')+' · '+terms[term];
      selection = '';
      body.querySelector('[data-plan-selection]').replaceChildren();
      for(const item of body.querySelectorAll('[data-select-plan]')) item.setAttribute('aria-pressed','false');
    };
    for(const button of body.querySelectorAll('[data-select-plan]')) button.onclick=()=>{
      if(!viewIsCurrent()) return;
      const plan = plans.find(row=>row.id===button.dataset.selectPlan);
      for(const item of body.querySelectorAll('[data-select-plan]')) item.setAttribute('aria-pressed',String(item===button));
      selection = (hi?plan.hi:plan.name)+' · '+terms[term]+' · ₹'+MP_CATALOG.amount(plan[term],hi?'hi':'en');
      const output = body.querySelector('[data-plan-selection]');
      output.textContent = selection+' — '+L('मैन्युअल भुगतान और सत्यापन के लिए सहायता से संपर्क करें।','Contact support for manual payment and verification.');
      if(entitlement && usage !== null && cfg.enabled !== false && MP_CFG.PAYMENT_COLLECTION_ENABLED===true &&
          cfg.manpowerMerchantAuthorized===true && cfg.paymentMode==='hosted_manual' && plan.links[term]){
        const link=document.createElement('a');
        link.href=plan.links[term]; link.target='_blank'; link.rel='noopener noreferrer';
        link.onclick=event=>{ if(!viewIsCurrent()) event.preventDefault(); };
        link.textContent=L('भुगतान पेज खोलें','Open payment page'); output.append(' ',link);
      }
      output.scrollIntoView({block:'nearest'});
    };
  }

  async function openMemberPayPlans(period = 'monthly', snapshot = null) {
    const user = window._fbAuth?.currentUser;
    if (!user || user.isAnonymous) return;
    if (SESSION.role === 'manager') {
      if (SESSION.authUid === user.uid) return openManagerSubscription(user,period,snapshot);
      return openModal('<p>'+L('सत्र की पुष्टि के लिए फिर साइन इन करें।','Sign in again to verify your account.')+'</p>');
    }
    const label = L('सदस्यता योजनाएँ', 'Subscription plans');
    const close = '<button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>';
    const support = '<button type="button" class="cancel-btn" onclick="openCustomerCarePage()">'+L('भुगतान और रिफंड सहायता','Payment and refund support')+'</button>';
    if ((SESSION.role === 'member' || SESSION.role === 'worker') && SESSION.individual !== true) {
      openModal('<div class="modal-title">'+label+'</div><p>'+L('आपके मैनेजर टीम की सदस्यता संभालते हैं। आपकी भूमिका तय करती है कि आप कौन-सी सुविधाएँ इस्तेमाल कर सकते हैं।','Your Manager handles the team subscription. Your role determines the features you can use.')+'</p>'+support+close);
      return;
    }
    const cfg = snapshot || await _loadPaymentSettings(true);
    if (user.uid !== window._fbAuth?.currentUser?.uid) return;
    const cat = MP_CATALOG.read(cfg.commercial,{strictLinks:false});
    if (!cat || cfg.enabled === false) {
      openModal('<div class="modal-title">'+label+'</div><p>'+L('मौजूदा योजनाओं की जानकारी के लिए सहायता से संपर्क करें।','Contact support for current subscription options.')+'</p>'+support+close);
      return;
    }
    const hi = _lang === 'hi';
    const term = period === 'annual' ? 'annual' : 'monthly';
    const plans = cat.plans.filter(plan => (plan.id !== 'individual') === isTeamPayer());
    // Fail closed for live ManPower payments until merchant SaaS authorization is recorded.
    const merchantAuthorized=MP_CFG.PAYMENT_COLLECTION_ENABLED===true && cfg.manpowerMerchantAuthorized===true;
    const paymentMode=cfg.paymentMode;
    const automatic=merchantAuthorized && paymentMode==='dynamic_api' && SESSION.role==='manager' && cfg.activationMode==='automatic' && ['included','none'].includes(cat.taxMode);
    const hostedManual=merchantAuthorized && paymentMode==='hosted_manual';
    const rows = plans.map(plan => {
      const link = plan.links[term];
      return '<article class="mp-plan-card"><div class="mp-plan-info"><div class="mp-plan-name">'+escHtml(hi?plan.hi:plan.name)+'</div>'
        +'<div class="mp-plan-limit">'+(plan.id==='individual'?L('एक व्यक्ति','One individual'):L(plan.limit+' सदस्यों तक', 'Up to '+plan.limit+' members'))+'</div>'
        +'<div class="mp-plan-price"><strong>₹'+MP_CATALOG.amount(plan[term],hi?'hi':'en')+'</strong><span>'+(term==='annual'?L('/ वर्ष','/ year'):L('/ माह','/ month'))+'</span></div></div>'
        +(automatic?'<button type="button" class="mp-plan-pay" data-mp-automatic data-mp-checkout="'+plan.id+'" data-period="'+term+'">'+L('Razorpay से भुगतान करें','Pay with Razorpay')+'</button>':
          hostedManual&&link?'<a class="mp-plan-pay" data-mp-checkout="'+plan.id+'" data-period="'+term+'" href="'+escHtml(link)+'" target="_blank" rel="noopener noreferrer">'+L('Razorpay से भुगतान करें','Pay with Razorpay')+'</a>':'<button type="button" class="mp-plan-pay mp-plan-contact" onclick="openCustomerCarePage()">'+L('सहायता से संपर्क करें','Contact support')+'</button>')+'</article>';
    }).join('');
    const tabs = '<div class="mp-plan-period" role="group" aria-label="'+L('बिलिंग अवधि','Billing period')+'"><button class="mp-plan-toggle" type="button" aria-pressed="'+(term==='monthly')+'" data-plan-period="monthly">'+L('मासिक','Monthly')+'</button>'
      +'<button class="mp-plan-toggle" type="button" aria-pressed="'+(term==='annual')+'" data-plan-period="annual">'+L('वार्षिक','Annual')+' · '+cat.annualDiscountPct+'% '+L('छूट','off')+'</button></div>';
    openModal('<section class="mp-plan-dialog"><header class="mp-plan-heading"><div class="modal-title">'+label+'</div>'+close+'</header>'+tabs+'<div class="mp-plan-list">'+rows+'</div>'
      +'<p>'+escHtml(MP_CATALOG.taxCopy(cat.taxMode,hi))+'</p><p>'+(automatic?L('Razorpay से भुगतान की पुष्टि होते ही आपकी सदस्यता सक्रिय हो जाती है। अपने आप अगला भुगतान नहीं होगा।','Your subscription activates after Razorpay confirms payment. It does not renew automatically.'):
        L('भुगतान की जाँच के बाद हमारी टीम सदस्यता सक्रिय करती है। अपना Razorpay संदर्भ सहायता टीम को निजी रूप से भेजें।','Our team activates subscriptions after verifying the payment. Send your Razorpay reference privately to support.'))+'</p>'
      +(isTeamPayer()?'<p>'+L('मैनेजर की एक सदस्यता में खरीदी गई सीमा के भीतर अधिकृत टीम सदस्य शामिल हैं। सदस्यों को उनकी भूमिका के अनुसार पहुँच मिलती है।',
        'One Manager subscription covers authorized team members within the purchased plan limit. Members receive access according to their role.')+'</p>':'')
      +'<p>'+L('Home और My Shift मुफ़्त हैं।','Home and My Shift remain free.')+'</p><p data-mp-trial-info hidden></p>'
      +(automatic?'<button type="button" class="cancel-btn" data-mp-check-payment>'+L('भुगतान स्थिति जाँचें','Check payment status')+'</button><p aria-live="polite" data-mp-payment-notice></p>':'')+support+'</section>');
    for (const button of document.querySelectorAll('.mp-plan-dialog [data-plan-period]')) {
      button.onclick=()=>openMemberPayPlans(button.dataset.planPeriod,cfg);
    }
    for(const button of document.querySelectorAll('.mp-plan-dialog [data-mp-automatic]')){
      const plan=plans.find(row=>row.id===button.dataset.mpCheckout);
      button.onclick=()=>razorpayCheckout({action:'start',planId:plan.id,period:term,amountPaise:plan[term]*100,seatLimit:plan.limit},button);
    }
    const check=document.querySelector('.mp-plan-dialog [data-mp-check-payment]');
    if(check) check.onclick=()=>razorpayCheckout({action:'status'},check);
    const trialInfo=document.querySelector('[data-mp-trial-info]');
    void Promise.all([window.MP_PUBLIC_OFFER.load(),_currentCommercialEntitlement() || _loadCommercialEntitlement()]).then(([offer,entitlement])=>{
      if(!trialInfo?.isConnected || user.uid!==window._fbAuth?.currentUser?.uid)return;
      const days=MP_CATALOG.publishedTrialDays(offer),trial=entitlement?.trial;
      const lines=[];
      if(days)lines.push(L('पात्र नए खातों के लिए '+days+' दिन का मुफ़्त ट्रायल।','Eligible new accounts receive a '+days+'-day free trial.'));
      if(MP_CATALOG.validTrialDays(trial?.days)){
        const remaining=Math.max(0,Math.ceil((Date.parse(trial.expiresAt)-Date.now())/86400000));
        if(Number.isFinite(remaining))lines.push(L('आपका मूल ट्रायल '+trial.days+' दिन का था। शेष दिन '+remaining+'।',
          'Your original trial was '+trial.days+' '+(trial.days===1?'day':'days')+'. '+
          remaining+' '+(remaining===1?'day':'days')+' remaining.'));
      }
      trialInfo.textContent=lines.join(' ');
      trialInfo.hidden=!lines.length;
    });
  }
  window.openMemberPayPlans = openMemberPayPlans;
  window.openSubscriptionDetails=async activation=>{
    const uid=SESSION.authUid;
    const authorized=()=>uid && uid===SESSION.authUid && uid===window._fbAuth?.currentUser?.uid &&
      (isMgr() || isAdmin());
    if(!authorized()) return;
    openModal(`<section class="mp-plan-dialog"><h2 class="modal-title">${L('सदस्यता विवरण','Subscription Details')}</h2>
      <p id="mp-activation-message" role="status">${L('सदस्यता विवरण लोड हो रहा है…','Loading subscription details…')}</p>
      <dl id="mp-activation-details"></dl>
      <button type="button" class="cancel-btn" onclick="openMemberPayPlans()">${L('सदस्यता योजनाएँ','Subscription plans')}</button>
      <button type="button" class="cancel-btn" onclick="closeModal()">${L('बंद करें','Close')}</button></section>`);
    const message=document.getElementById('mp-activation-message'), details=document.getElementById('mp-activation-details');
    let purchase;
    try{({purchase}=await window._fbCall('getMyCommercialEntitlement',{activation}));}catch(_){}
    if(!message.isConnected || !authorized()) return;
    if(!purchase){
      message.textContent=L('सदस्यता की पुष्टि उपलब्ध नहीं है।','Subscription confirmation unavailable.');
      return;
    }
    const plan=MP_CATALOG.tiers.find(tier=>tier.id===purchase.planId);
    const until=new Date(purchase.paidUntil).toLocaleDateString(_lang==='hi'?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata'});
    message.textContent=L('भुगतान सत्यापित हुआ और सदस्यता सक्रिय की गई।','Payment verified and subscription activated.');
    for(const [key,value] of [[L('योजना','Plan'),plan?L(plan.hi,plan.name):purchase.planId],
      [L('अवधि','Billing period'),purchase.planPeriod==='annual'?L('वार्षिक','Annual'):L('मासिक','Monthly')],
      [L('टीम सदस्य सीमा','Team member limit'),MP_CATALOG.amount(purchase.seatLimit,_lang)],
      [L('वैधता','Paid through'),until]]){
      const term=document.createElement('dt'), detail=document.createElement('dd');
      term.textContent=key;detail.textContent=value;details.append(term,detail);
    }
    _invalidateCommercialEntitlement();
    void _refreshUserPaidUntilFromServer();
  };
  // Helper: build Paid-till profile row HTML
  function paidTillRowHtml(untilDate) {
    var Lfn = typeof L === 'function' ? L : function (a, b) {
      return b || a;
    };
    var color = '#16a34a';
    var daysLeft = 0;
    var expiryStr = '—';
    if (untilDate) {
      var end = new Date(
        untilDate.getFullYear(),
        untilDate.getMonth(),
        untilDate.getDate(),
        23,
        59,
        59,
        999
      );
      daysLeft = Math.max(0, Math.ceil((end.getTime() - Date.now()) / 86400000));
      expiryStr = untilDate.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
      if (daysLeft <= 0) color = '#dc2626';
      else if (daysLeft <= 15) color = '#ea580c';
    }
    return (
      '<div class="profile-action" onclick="openMemberPayPlans()" style="cursor:pointer">' +
      '<div class="pa-icon" style="background:rgba(34,197,94,.12)">💳</div>' +
      '<div><div class="pa-label">' +
      Lfn('भुगतान वैध तक', 'Paid till') +
      '</div>' +
      '<div class="pa-sub" style="font-weight:800;color:' +
      color +
      '">' +
      expiryStr +
      ' · ' +
      daysLeft +
      ' ' +
      Lfn('दिन बाकी', 'days left') +
      '</div></div>' +
      '<div class="pa-arrow">›</div></div>'
    );
  }
  window._paidTillRowHtml = paidTillRowHtml;

  // ─── Shift legend colours (align My Shift with Schedule) ───────────────
  var SHIFT_LEGEND_COLORS = {
    D: { bg: '#ea580c', fg: '#fff' },
    N: { bg: '#7c3aed', fg: '#fff' },
    G: { bg: '#2563eb', fg: '#fff' },
    O: { bg: '#64748b', fg: '#fff' },
    L: { bg: '#fb7185', fg: '#fff' },
    H: { bg: '#f97316', fg: '#fff' },
    CO: { bg: '#a16207', fg: '#fff' },
    'C/O': { bg: '#a16207', fg: '#fff' },
    OD: { bg: '#0d9488', fg: '#fff' },
    GP: { bg: '#9333ea', fg: '#fff' },
    '½': { bg: '#f97316', fg: '#fff' },
    Ab: { bg: '#b91c1c', fg: '#fff' },
    A: { bg: '#0284c7', fg: '#fff' },
    B: { bg: '#4f46e5', fg: '#fff' },
    C: { bg: '#0f766e', fg: '#fff' }
  };
  window.SHIFT_LEGEND_COLORS = SHIFT_LEGEND_COLORS;

  /** Prefer manager Shift Settings colours when available */
  function getShiftLegendColor(code) {
    try {
      if (typeof mpShiftStyle === 'function') {
        var st = mpShiftStyle(code);
        if (st && st.bg) return { bg: st.bg, fg: st.fg || '#fff' };
      }
    } catch (e) {}
    var u = String(code || '').toUpperCase();
    return SHIFT_LEGEND_COLORS[u] || SHIFT_LEGEND_COLORS[code] || { bg: '#334155', fg: '#fff' };
  }
  window.getShiftLegendColor = getShiftLegendColor;

  function getManagerShiftTimes() {
    // Prefer live manager shift settings if app exposes them
    try {
      if (window._managerShiftTimes && typeof window._managerShiftTimes === 'object')
        return window._managerShiftTimes;
      if (window._cache && window._cache.shiftTimes) return window._cache.shiftTimes;
      if (window.SESSION && SESSION.shiftTimes) return SESSION.shiftTimes;
    } catch (e) {}
    // Fallback defaults matching common plant hours
    return {
      D: ['07:00', '19:00'],
      N: ['19:00', '07:00'],
      G: ['08:00', '20:00'],
      A: ['06:00', '14:00'],
      B: ['14:00', '22:00'],
      C: ['22:00', '06:00']
    };
  }
  window.getManagerShiftTimes = getManagerShiftTimes;

  function shiftLegendLabel(code) {
    var times = getManagerShiftTimes();
    var t = times[code];
    var name = code;
    try {
      if (window.CFG && CFG.shiftLabels && CFG.shiftLabels[code]) name = CFG.shiftLabels[code];
    } catch (e) {}
    if (t && t[0] && t[1]) return code + ' ' + name + ' (' + t[0] + '–' + t[1] + ')';
    return code + ' ' + name;
  }
  window.shiftLegendLabel = shiftLegendLabel;

  // ─── My Shift: reduce scroll-as-select (helper for calendar cells) ─────
  /**
   * Attach to each day cell element.
   * onTap(dayKey), onRangeStart(dayKey), onRangeExtend(dayKey), onRangeEnd()
   */
  function bindMyShiftCellGestures(cell, dayKey, hooks) {
    hooks = hooks || {};
    var startX = 0,
      startY = 0,
      selecting = false,
      moved = false;

    function pd(e) {
      var p = e.touches ? e.touches[0] : e;
      startX = p.clientX;
      startY = p.clientY;
      selecting = false;
      moved = false;
    }
    function pm(e) {
      var p = e.touches ? e.touches[0] : e;
      if (!p) return;
      var dx = Math.abs(p.clientX - startX);
      var dy = Math.abs(p.clientY - startY);
      // Vertical scroll intent → do not select
      if (dy > 12 && dy > dx * 1.2) {
        selecting = false;
        return;
      }
      if (dx > 10 || dy > 10) {
        moved = true;
        if (!selecting && dx >= dy) {
          selecting = true;
          if (hooks.onRangeStart) hooks.onRangeStart(dayKey);
        }
      }
      if (selecting) {
        if (e.cancelable) e.preventDefault();
        if (hooks.onRangeExtend) hooks.onRangeExtend(dayKey);
      }
    }
    function pu() {
      if (selecting) {
        if (hooks.onRangeEnd) hooks.onRangeEnd();
      } else if (!moved) {
        if (hooks.onTap) hooks.onTap(dayKey);
      }
      selecting = false;
      moved = false;
    }

    cell.addEventListener('pointerdown', pd, { passive: true });
    cell.addEventListener('pointermove', pm, { passive: false });
    cell.addEventListener('pointerup', pu, { passive: true });
    cell.addEventListener('pointercancel', pu, { passive: true });
  }
  window.bindMyShiftCellGestures = bindMyShiftCellGestures;

  /**
   * Leave mark payload helper
   * leaveType from Team Leave Quota; if Other → leaveReason free text
   */
  function buildLeavePayload(leaveType, leaveReason) {
    var t = String(leaveType || 'L').trim();
    var r = String(leaveReason || '').trim();
    var isOther = /^other/i.test(t) || t === 'अन्य' || t === 'Others';
    return {
      shift: 'L',
      leaveType: t,
      leaveReason: isOther ? r : r || t
    };
  }
  window.buildLeavePayload = buildLeavePayload;

  function formatLeaveRemark(cellData) {
    if (!cellData) return '';
    var type = cellData.leaveType || '';
    var reason = cellData.leaveReason || cellData.remark || '';
    if (type && reason && reason !== type) return type + ' — ' + reason;
    return reason || type || 'Leave';
  }
  window.formatLeaveRemark = formatLeaveRemark;

  console.info('[mp-commercial] v3.0.7 helpers loaded');
})(typeof window !== 'undefined' ? window : globalThis);
