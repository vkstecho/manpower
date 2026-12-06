/**
 * Man Power — Payment GATE (access check, paywall modal, customer care)
 * Split from app-session-payment.js (v6.0.54 Phase 2)
 * Globals unchanged. Load before pay-trial.js / pay-admin.js.
 */
async function _loadPaymentSettings(force){
  const now = Date.now();
  if(!force && window._paymentSettingsCache && (now - window._paymentSettingsAt) < 60000){
    return window._paymentSettingsCache;
  }
  try{
    const settings = await fbGet('settings/payment');
    window._paymentSettingsCache = settings || {};
    window._paymentSettingsAt = now;
    return window._paymentSettingsCache;
  } catch (_) {
    return force ? {} : (window._paymentSettingsCache || {});
  }
}

function _commercialIdentityKey(){
  return JSON.stringify([window._fbAuth?.currentUser?.uid,SESSION.role,SESSION.empObjId,
    SESSION.managerUid,SESSION.companyId,SESSION.rosterLinked]);
}
function _currentCommercialEntitlement(){
  const current = window._verifiedCommercialEntitlement;
  return current?.uid && current.uid === window._fbAuth?.currentUser?.uid && (!current.identity || current.identity === _commercialIdentityKey()) && Date.now() - current.checkedAt < 60000 ? current : null;
}

function _isPaymentExemptUser(){
  return _currentCommercialEntitlement()?.admin === true;
}

function _getUserPaidUntilDate(){
  const entitlement=_currentCommercialEntitlement();
  if(entitlement?.managerEntitlementOverride?.validTillControlled){
    const effective=entitlement.paidUntil?new Date(entitlement.paidUntil):null;
    return effective && Number.isFinite(effective.getTime())?effective:null;
  }
  // Use the LATEST of all known access-end dates (paymentPaidUntil / paidUntil / validTill).
  // Admin may set any of these; earlier code sometimes kept an old payment date and ignored a newer validTill.
  try{
    const candidates = [
      SESSION && SESSION.paymentPaidUntil,
      SESSION && SESSION.paidUntil,
      SESSION && SESSION.validTill,
      window._userPaymentPaidUntil,
      window._userValidTill
    ];
    let best = null;
    for(const c of candidates){
      if(!c) continue;
      const d = new Date(c);
      if(isNaN(d.getTime())) continue;
      if(!best || d.getTime() > best.getTime()) best = d;
    }
    return best;
  }catch(e){}
  return null;
}

/** Live refresh of paidUntil from paymentStatus / mobileUsers (used when SESSION is stale after Admin sets validity). */
async function _refreshUserPaidUntilFromServer(){
  return _hydrateUserPaymentStatus();
}
window._refreshUserPaidUntilFromServer = _refreshUserPaidUntilFromServer;

function _paymentAccessState(tab) {
  const key = String(tab || '').toLowerCase();
  if (['','home','myshift','my-shift','diary'].includes(key)) return 'allowed';
  const entitlement = _currentCommercialEntitlement();
  const expiredOverride = entitlement?.managerEntitlementOverride?.validTillControlled && entitlement.managerEntitlementOverride.expired;
  if (['learn','learngrow','train'].includes(key) && !expiredOverride) return 'allowed';
  const user = window._fbAuth?.currentUser;
  if (!user || user.isAnonymous) return 'unauthenticated';
  if (entitlement?.admin === true) return 'allowed';
  if (expiredOverride) return 'expired';
  if (entitlement?.enabled === false ||
      (entitlement?.paidUntil && Date.parse(entitlement.paidUntil) >= Date.now())) return 'allowed';
  if (entitlement) return 'expired';
  return _commercialRequest?.uid === user.uid ? 'loading' : 'unavailable';
}
function _paymentGateAllows(tab) {
  return _paymentAccessState(tab) === 'allowed';
}

function _getLinksByAmountMap(cfg) {
  const links = {};
  for (const plan of MP_CATALOG.read(cfg?.commercial)?.plans || []) {
    for (const period of MP_CATALOG.periods) if (plan.links[period]) links[plan[period]] = plan.links[period];
  }
  return links;
}
function _resolvePaymentLink(cfg, value) {
  const match = MP_CATALOG.planByAmount(MP_CATALOG.read(cfg?.commercial), value);
  return match?.plan.links[match.period] || '';
}
function _planLabelFromAmount(amount, cfg) {
  const match = MP_CATALOG.planByAmount(MP_CATALOG.read(cfg?.commercial), amount);
  return match && {label:match.plan.name, amount:match.plan[match.period], period:match.period, maxMembers:match.plan.limit,
    periodLabel:match.period === 'annual' ? 'Annual' : 'Monthly'};
}
window._planLabelFromAmount = _planLabelFromAmount;

function _formatSubscriptionLine(src, cfg) {
  src = src || {};
  cfg = cfg || window._paymentSettingsCache || {};
  const STANDARD = {1:1, 30:1, 60:1, 200:1};
  let teamSize = parseInt(src.teamSize != null ? src.teamSize : (src.maxMembers != null ? src.maxMembers : src.planMaxMembers), 10) || 0;
  let period = src.planPeriod || '';
  let periodLabel = '';
  const amt = parseInt(src.paymentAmount, 10) || 0;

  // Derive from amount if period/size missing
  let meta = null;
  if (amt && typeof _planLabelFromAmount === 'function') {
    try { meta = _planLabelFromAmount(amt, cfg); } catch (e) {}
  }
  if (!period && meta) period = meta.period;
  if (!teamSize && meta) teamSize = meta.maxMembers || 0;
  if (!teamSize && src.planLabel) {
    const m = String(src.planLabel).match(/(\d+)\s*member/i);
    if (m) teamSize = parseInt(m[1], 10) || 0;
    if (/individual/i.test(src.planLabel)) teamSize = teamSize || 1;
  }

  periodLabel = (period === 'annual') ? 'Annual' : (period === 'monthly' ? 'Monthly' : '');
  if (!periodLabel && meta) periodLabel = meta.periodLabel || (meta.period === 'annual' ? 'Annual' : 'Monthly');

  if (!teamSize && !periodLabel) return '';

  const isCustom = teamSize > 0 && !STANDARD[teamSize];
  let sizeBit = '';
  if (teamSize === 1) sizeBit = '1 Member';
  else if (teamSize > 0) sizeBit = teamSize + ' Members';

  const parts = [];
  if (periodLabel) parts.push(periodLabel);
  if (isCustom) parts.push('Custom plan');
  if (sizeBit) parts.push(sizeBit);
  // If standard and no custom, e.g. "Monthly · 30 Members"
  return parts.join(' · ');
}
window._formatSubscriptionLine = _formatSubscriptionLine;



function _looksLikeFixedPaymentLink(url) { return Boolean(MP_CATALOG.cleanPaymentLink(url)); }

async function _loadCustomerCare(force){
  if(!force && window._customerCareCache)return window._customerCareCache;
  try{
    const data=await fbGet('settings/customerCare');
    return window._customerCareCache=data && typeof data==='object'?data:null;
  }catch(_){return window._customerCareCache || null;}
}

async function openCustomerCareAdmin(){
  if(!isAdmin())return;
  const cc=await _loadCustomerCare(true) || {};
  if(!isAdmin())return;
  openModal(`<h2 class="modal-title">${L('ग्राहक सहायता सेटिंग','Customer Care settings')}</h2>
    <label class="field">${L('सहायता टीम का नाम','Support name')}<input id="cc_name" class="inp-field" maxlength="120" value="${escHtml(cc.name || '')}"></label>
    <label class="field">${L('ईमेल','Email')}<input id="cc_email" type="email" class="inp-field" value="${escHtml(cc.email || cc.mail || '')}"></label>
    <label class="field">${L('WhatsApp नंबर','WhatsApp number')}<input id="cc_whatsapp" type="tel" class="inp-field" value="${escHtml(cc.whatsapp || cc.wa || cc.phone || '')}"></label>
    <label class="field">${L('रिफंड अवधि (दिन)','Refund window (days)')}<input id="cc_days" type="number" min="1" max="365" step="1" class="inp-field" value="${escHtml(cc.refundDays || '')}"></label>
    <label class="field">${L('रद्दीकरण और रिफंड नीति (अंग्रेज़ी)','Cancellation and refund policy (English)')}<textarea id="cc_policy" class="inp-field" maxlength="1500" rows="4">${escHtml(cc.refundPolicy || '')}</textarea></label>
    <label class="field">${L('रद्दीकरण और रिफंड नीति (हिन्दी)','Cancellation and refund policy (Hindi)')}<textarea id="cc_policy_hi" class="inp-field" maxlength="1500" rows="4">${escHtml(cc.refundPolicyHi || '')}</textarea></label>
    <p>${L('चारों वीडियो मूल्य और भुगतान सत्यापन में सेट करें।','Manage the four demo videos in Pricing and payment verification.')}</p>
    <p id="cc_admin_status" role="status"></p>
    <button type="button" id="cc_admin_save" class="submit-btn" onclick="saveCustomerCareAdmin()">${L('सहेजें','Save')}</button>
    <button type="button" class="cancel-btn" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>`);
}

async function saveCustomerCareAdmin(){
  if(!isAdmin())return;
  const input=id=>document.getElementById(id).value.trim();
  const button=document.getElementById('cc_admin_save'),status=document.getElementById('cc_admin_status');
  const email=input('cc_email'),whatsapp=input('cc_whatsapp'),daysText=input('cc_days'),days=Number(daysText);
  const contact=MP_CATALOG.contact({supportEmail:email,supportWhatsApp:whatsapp});
  if((email && !contact.email) || (whatsapp && !contact.whatsapp) || (daysText && !MP_CATALOG.validTrialDays(days))){
    status.textContent=L('ईमेल, WhatsApp नंबर और रिफंड अवधि जाँचें।','Check the email, WhatsApp number and refund window.');
    return;
  }
  button.disabled=true;
  try{
    const previous=await _loadCustomerCare(true) || {};
    const payload={...previous,name:input('cc_name'),email,whatsapp,refundDays:days,
      refundPolicy:input('cc_policy'),refundPolicyHi:input('cc_policy_hi'),
      updatedAt:new Date().toISOString(),updatedBy:SESSION?.authUid || ''};
    // A cleared field must not revive its former legacy alias.
    for(const key of ['mail','wa','phone'])delete payload[key];
    const published=await publishPublicOfferSnapshot(payload);
    window._customerCareCache=payload;
    if(!button.isConnected)return;
    if(published){
      closeModal();
      toast(L('ग्राहक सहायता सहेजी गई।','Customer Care saved.'));
    }else{
      status.textContent=L('सेटिंग सहेजी गई। वेबसाइट के लिए पहले मूल्य और भुगतान सत्यापन में ऑफ़र प्रकाशित करें।',
        'Settings saved. Publish an offer in Pricing and payment verification to update the public site.');
    }
  }catch(error){
    if(button.isConnected)status.textContent=L('सेटिंग सहेजी नहीं गई। ','Settings were not saved. ')+error.message;
  }finally{button.disabled=false;}
}

async function openPaymentRequiredModal(attemptedTab, stillRequested = () => true) {
  if (!stillRequested() || _paymentAccessState(attemptedTab) !== 'expired') return;
  openModal('<div class="modal-title">'+L('सदस्यता की अवधि पूरी हुई','Subscription access has ended')+'</div>'
    +'<p>'+L('Home और My Shift उपलब्ध हैं। अन्य सुविधाओं के लिए सदस्यता विकल्प देखें।','Home and My Shift remain available. View subscription options for the other features.')+'</p>'
    +'<button type="button" class="submit-btn" onclick="openMemberPayPlans()">'+L('सदस्यता विकल्प','Subscription options')+'</button>'
    +'<button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>');
}
