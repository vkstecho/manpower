/* Admin-only commercial setup and manually verified activation. */
const _commercialText = value => escHtml(String(value ?? ''));

function _getPaymentAmountOptions(cfg) {
  const catalog=MP_CATALOG.read(cfg?.commercial);
  if (catalog) return catalog.plans.flatMap(plan=>[plan.monthly,plan.annual]).sort((a,b)=>a-b);
  const raw=cfg?.amountOptions || cfg?.amounts || [];
  return (Array.isArray(raw)?raw:String(raw).split(',')).map(Number).filter(value=>Number.isSafeInteger(value) && value>0);
}

async function openPaymentSettingsAdmin() {
  if (!isAdmin()) return;
  const data=await Promise.all([
    _loadPaymentSettings(true),fbGet('settings/appLicense'),fbGet('settings/customerCare'),
    fbGet('settings/landingVideos'),fbGet('mobileUsers')
  ]).catch(()=>null);
  if (!data) {toast(L('भुगतान सेटिंग नहीं मिली। फिर से कोशिश करें।','Unable to load payment settings. Try again.'));return;}
  const [cfg,license,care,videos,profiles]=data;
  const confirmedTrial=MP_CATALOG.validTrialDays(license?.freeTrialDays)?license.freeTrialDays:'';
  if (!isAdmin()) return;
  const published=MP_CATALOG.read(cfg?.commercial,{strictLinks:false});
  const draft=MP_CATALOG.adminDraft(cfg);
  const catalog=MP_CATALOG.read(draft,{strictLinks:false});
  const uid=SESSION.authUid;
  const eligible=new Map();
  for (const item of Object.values((profiles || {}))) {
    if (/^[A-Za-z0-9_-]{1,128}$/.test(item?.accountUid || '') && item.status==='approved' &&
        (item.role==='manager' || item.individual===true || (!item.managerUid && String(item.companyId || '').startsWith('individual-')))) eligible.set(item.accountUid,item);
  }
  const label=(hi,en)=>L(hi,en);
  const formField=(id,title,value,type='text',extra='')=>
    `<label class="field" for="${id}">${title}<input id="${id}" class="inp-field" type="${type}" value="${_commercialText(value)}" ${extra}></label>`;
  const cards=catalog.plans.map(plan=>`<fieldset class="mp-commercial-admin-plan">
    <legend>${_commercialText(label(plan.hi,plan.name))}</legend>
    ${formField('catalog-'+plan.id+'-price',label('मासिक मूल्य (₹)','Monthly price (₹)'),plan.monthly,'number','min="1" max="1000000"')}
    ${plan.id==='individual'?'':formField('catalog-'+plan.id+'-limit',label('अधिकतम टीम सदस्य','Maximum team members'),plan.limit,'number',
      'min="2" max="'+MP_CATALOG.tiers.find(row=>row.id===plan.id).limit+'"')}
    ${MP_CATALOG.periods.map(period=>`<div class="mp-admin-link-row">
      ${formField('catalog-'+plan.id+'-'+period,period==='monthly'?label('मासिक Razorpay लिंक','Monthly Razorpay link'):
        label('वार्षिक Razorpay लिंक','Annual Razorpay link'),draft.plans.find(row=>row.id===plan.id)?.links?.[period],
        'url','placeholder="https://rzp.io/…"')}
      <a id="verify-link-${plan.id}-${period}" class="mp-open-payment-link" target="_blank" rel="noopener noreferrer" hidden>${label('भुगतान लिंक खोलें','Open payment link')}</a>
    </div>`).join('')}
  </fieldset>`).join('');
  const videoFields=[['short','Short demo','छोटा डेमो'],['long','Full walkthrough','पूरा वॉकथ्रू']].flatMap(([type,en,hi])=>
    ['','Hi'].map(suffix=>formField('catalog-video-'+type+suffix,label(hi,en)+(suffix?' · हिन्दी':' · English'),
      videos?.[type+'Url'+suffix],'url'))).join('');
  const options=(rows,selected)=>rows.map(([id,text])=>`<option value="${id}" ${selected===id?'selected':''}>${text}</option>`).join('');
  openModal(`<div class="modal-handle"></div><h2 class="modal-title">${label('मूल्य और भुगतान सत्यापन','Pricing and payment verification')}</h2>
    <section class="mp-commercial-admin">
      <p>${label('एक ही सूची लैंडिंग पेज और चेकआउट पर उपयोग होती है। हर लिंक की तय राशि Razorpay में जाँचें।',
        'The landing page and checkout use this catalogue. Verify the fixed amount of every link in Razorpay.')}</p>
      <div class="mp-commercial-admin-grid">${cards}</div>
      <ul id="catalog-link-warnings" class="mp-payment-warnings" aria-live="polite"></ul>
      ${!published?'<p>'+label('पुराने लिंक केवल सटीक मूल्य से लिए गए हैं। राशि और अवधि की पुष्टि के बाद प्रकाशित करें।',
        'Legacy links are suggested only for an exact price. Check the collected amount and period before publishing.')+'</p>':''}
      <div class="mp-commercial-admin-grid">
        ${formField('catalog-discount',label('वार्षिक छूट (%)','Annual discount (%)'),catalog.annualDiscountPct,'number','min="0" max="90"')}
        ${formField('catalog-trial',label('नए खातों के ट्रायल के दिन','Trial days for new accounts'),
          confirmedTrial,'number','min="1" max="365" step="1" required')}
        ${confirmedTrial===''?'<p role="status">'+label('ट्रायल की अवधि सेट करें और ऑफ़र प्रकाशित करें।','Set the trial duration and publish the offer.')+'</p>':''}
        <label class="field">${label('कर व्यवस्था','Tax display')}
          <select id="catalog-tax" class="inp-field">${options([
            ['',label('अभी तय नहीं','Unconfirmed')],['included',label('कर शामिल','Taxes included')],
            ['additional',label('कर अलग','Taxes additional')],['none',label('कोई कर नहीं','No tax charged')]
          ],catalog.taxMode)}</select>
        </label>
        ${formField('catalog-analytics',label('वैकल्पिक GA4 आईडी','Optional GA4 measurement ID'),catalog.analyticsId)}
        <label class="field">${label('सदस्यता सक्रिय करने का तरीका','Payment activation mode')}
          <select id="catalog-activation" class="inp-field">${options([
            ['manual',label('टीम द्वारा सत्यापन','Manual verification')],
            ...(MP_CFG.PAYMENT_COLLECTION_ENABLED===true ? [['automatic',label('Razorpay द्वारा पुष्टि','Automatic Razorpay verification')]] : [])
          ],cfg?.activationMode==='automatic'?'automatic':'manual')}</select>
        </label>
      </div>
      <label class="check-label"><input id="catalog-enabled" type="checkbox" ${cfg?.enabled!==false?'checked':''}> ${label('सब्सक्रिप्शन लागू करें','Enable subscription access checks')}</label>
      <label class="check-label"><input id="catalog-setup" type="checkbox" ${catalog.setupAssistance?'checked':''}> ${label('मुफ़्त सेटअप सहायता दिखाएँ','Show free setup assistance')}</label>
      <details open class="mp-admin-videos"><summary>${label('चार डेमो वीडियो लिंक','Four demo video links')}</summary><p>${label('हिन्दी और अंग्रेज़ी के छोटे डेमो और पूरी वीडियो गाइड के लिंक यहाँ डालें।','Enter the Hindi and English short demo and full walkthrough URLs here.')}</p>${videoFields}</details>
      <button type="button" class="cancel-btn" onclick="openCustomerCareAdmin()">${label('सहायता और रिफंड सेटिंग','Support and refund settings')}</button>
      <button type="button" id="catalog-publish" class="submit-btn">${label('सहेजें और प्रकाशित करें','Save and publish offer')}</button>
    </section>
    <section class="mp-commercial-admin">
      <h3>${label('सत्यापित भुगतान सक्रिय करें','Activate a verified payment')}</h3>
      <p>${label('पहले Razorpay में भुगतान जाँचें। फिर उसी संदर्भ को यहाँ दर्ज करें।','Verify the captured payment in Razorpay first, then enter that reference here.')}</p>
      <label class="field">${label('सत्यापित खाता','Verified account')}<select id="activate-uid" class="inp-field">
        <option value="">—</option>${[...eligible].map(([id,row])=>`<option value="${id}">${_commercialText(row.name || row.mobile || id)} · ${_commercialText(row.mobile || '')}</option>`).join('')}
      </select></label>
      <label class="field">${label('प्लान और अवधि','Plan and period')}<select id="activate-plan" class="inp-field">
        <option value="">—</option>${catalog.plans.flatMap(plan=>MP_CATALOG.periods.map(period=>`<option value="${plan.id}:${period}">${_commercialText(label(plan.hi,plan.name))} · ${period==='annual'?label('वार्षिक','Annual'):label('मासिक','Monthly')} · ₹${MP_CATALOG.amount(plan[period])}</option>`)).join('')}
      </select></label>
      ${formField('activate-reference',label('Razorpay भुगतान संदर्भ','Razorpay payment reference'),'','text','autocomplete="off" placeholder="pay_…"')}
      <label class="check-label"><input type="checkbox" id="activate-confirm"> ${label('मैंने Razorpay Dashboard में भुगतान, राशि और खाते की पुष्टि की है','I verified the captured payment, amount and account in the Razorpay Dashboard')}</label>
      <button type="button" id="activate-submit" class="submit-btn" ${published?'':'disabled'}>${label('सत्यापन दर्ज कर सक्रिय करें','Record verification and activate')}</button>
      <p role="status" id="catalog-status"></p>
    </section>
    <section class="mp-commercial-admin">
      <h3>${label('भुगतान इतिहास','Payment history')}</h3>
      ${formField('catalog-history-uid',label('खाता UID (वैकल्पिक)','Account UID (optional)'),'')}
      <button type="button" id="catalog-payment-history" class="cancel-btn">${label('भुगतान इतिहास देखें','Load payment history')}</button>
      <div id="catalog-history-results" aria-live="polite"></div>
    </section>
    <button type="button" class="cancel-btn" onclick="closeModal()">${label('बंद करें','Close')}</button>`);
  const field=id=>document.getElementById(id);
  const val=id=>field(id)?.value.trim() || '';
  const status=field('catalog-status');
  const run=async (button,work)=>{
    if (button.disabled || SESSION.authUid!==uid || !isAdmin()) return;
    button.disabled=true;
    status.textContent='';
    try {await work();}
    catch(error){if(status.isConnected)status.textContent=error.message || label('सहेजना विफल।','Unable to save.');}
    finally{button.disabled=false;}
  };
  function planFields() {
    const discount=Number(val('catalog-discount'));
    return MP_CATALOG.tiers.map(tier=>{
      const monthly=Number(val('catalog-'+tier.id+'-price'));
      return {id:tier.id,limit:tier.id==='individual'?1:Number(val('catalog-'+tier.id+'-limit')),monthly,annual:MP_CATALOG.annualPrice(monthly,discount),
        links:Object.fromEntries(MP_CATALOG.periods.map(period=>[period,val('catalog-'+tier.id+'-'+period)]))};
    });
  }
  function inspectPaymentLinks() {
    const rows=planFields();
    const warning=field('catalog-link-warnings');
    warning.replaceChildren();
    for (const link of MP_CATALOG.reviewLinks(rows)) {
      const tier=MP_CATALOG.tiers.find(row=>row.id===link.plan);
      const described=label(tier.hi,tier.name)+' · '+(link.period==='annual'?label('वार्षिक','Annual'):label('मासिक','Monthly'))+
        ' · ₹'+MP_CATALOG.amount(rows.find(row=>row.id===link.plan)[link.period]);
      const open=field('verify-link-'+link.plan+'-'+link.period);
      open.hidden=!!link.issue;
      if(link.issue) {
        open.removeAttribute('href');
        const issue={missing:label('लिंक नहीं है','Missing link'),invalid:label('अमान्य Razorpay लिंक','Invalid Razorpay link'),
          duplicate:label('किसी दूसरे प्लान का वही लिंक','Same destination as another plan')}[link.issue];
        const item=document.createElement('li');item.textContent=described+' · '+issue;
        warning.append(item);
      } else {
        open.href=link.url;open.setAttribute('aria-label',open.textContent+' · '+described);
      }
    }
  }
  for (const input of document.querySelectorAll('[id^="catalog-"]')) {
    if(input.matches('input')) input.addEventListener('input',inspectPaymentLinks);
  }
  inspectPaymentLinks();
  field('catalog-publish').onclick=event=>run(event.currentTarget,async()=>{
    const discount=Number(val('catalog-discount'));
    const days=Number(val('catalog-trial'));
    const activationMode=MP_CFG.PAYMENT_COLLECTION_ENABLED===true ? val('catalog-activation') : undefined;
    const next={schema:1,annualDiscountPct:discount,taxMode:val('catalog-tax'),
      setupAssistance:field('catalog-setup').checked,analyticsId:val('catalog-analytics'),
      plans:planFields()};
    if (activationMode==='automatic' && !['included','none'].includes(next.taxMode)) {
      throw Error(label('स्वचालित भुगतान के लिए कर व्यवस्था की पुष्टि करें।','Confirm tax-inclusive pricing or no applicable tax for automatic checkout.'));
    }
    if (!MP_CATALOG.read(next) || next.analyticsId && !/^G-[A-Z0-9]{5,20}$/.test(next.analyticsId) ||
        !Number.isSafeInteger(days) || days<1 || days>365) {
      throw Error(label('कीमतें, ट्रायल और प्रत्येक अलग Razorpay लिंक जाँचें।','Check prices, trial days and each distinct fixed Razorpay link.'));
    }
    const updateVideos={...((await fbGet('settings/landingVideos')) || {})};
    for(const type of ['short','long']) for(const suffix of ['','Hi']) {
      const url=val('catalog-video-'+type+suffix);
      if(url && !MP_CATALOG.httpsURL(url)) throw Error(label('HTTPS वीडियो लिंक दर्ज करें।','Enter valid HTTPS video links.'));
      updateVideos[type+'Url'+suffix]=url;
      delete updateVideos[type+'Title'+suffix];
    }
    const enabled=field('catalog-enabled').checked;
    const currentCare=await fbGet('settings/customerCare') || {};
    const offer=MP_CATALOG.project({commercial:next,enabled},{freeTrialDays:days},currentCare,updateVideos);
    if(uid!==SESSION.authUid || !isAdmin()) return;
    await window._fbPublishCommercial({commercial:next,enabled,activationMode,trialDays:days,offer:{...offer,updatedAt:new Date().toISOString()},videos:updateVideos});
    window._paymentSettingsAt=0;
    _invalidateCommercialEntitlement();
    toast(label('ऑफ़र प्रकाशित हो गया।','Offer published.'));
    await openPaymentSettingsAdmin();
  });
  field('activate-submit').onclick=event=>run(event.currentTarget,async()=>{
    const userId=val('activate-uid'), chosen=eligible.get(userId);
    const [planId,planPeriod]=val('activate-plan').split(':');
    const reference=val('activate-reference');
    const verified=field('activate-confirm').checked;
    const stored=await fbGet('settings/payment');
    const plan=MP_CATALOG.read(stored?.commercial,{strictLinks:false})?.plans.find(row=>row.id===planId);
    if (!verified || !chosen || !plan || !MP_CATALOG.periods.includes(planPeriod) ||
        (chosen.role==='manager')!==(planId!=='individual') || !/^pay_[A-Za-z0-9]{5,64}$/.test(reference)) {
      throw Error(label('सत्यापित खाता, प्लान और Razorpay भुगतान संदर्भ जाँचें।',
        'Check the verified account, matching plan and Razorpay payment reference.'));
    }
    const identity=await fbGet('identities/'+userId);
    const employeeId=identity?.employeeId;
    if (!employeeId || (planId==='individual' && identity.independent!==true) || ![chosen.empObjId,chosen.employeeId].includes(employeeId)) {
      throw Error(label('इस खाते की स्थायी पहचान की जाँच करें।','Review this account’s verified roster identity.'));
    }
    if(uid!==SESSION.authUid || !isAdmin()) return;
    const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(reference));
    const digest=Array.from(new Uint8Array(bytes),byte=>byte.toString(16).padStart(2,'0')).join('');
    const result=await window._fbActivateVerifiedPayment(digest,{accountUid:userId,employeeId,planId,planPeriod,
      paymentAmount:plan[planPeriod],seatLimit:plan.limit,currency:'INR',
        verifiedAt:new Date().toISOString(),verifiedBy:uid,paymentId:reference,
        verificationConfirmed:verified,verificationMethod:'razorpay_dashboard'});
    if (result.existing && result.receipt.accountUid!==userId) {
      throw Error(label('यह भुगतान संदर्भ पहले से किसी अन्य खाते में दर्ज है।','This payment reference was already recorded for a different account.'));
    }
    field('activate-reference').value='';field('activate-confirm').checked=false;
    _invalidateCommercialEntitlement();
    const paidUntil=result.receipt?.paidUntil ? new Date(result.receipt.paidUntil).toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata'}) : '';
    status.textContent=result.existing
      ? label('यह भुगतान पहले दर्ज हो चुका है। वैधता: ','This payment is already recorded. Valid through ')+paidUntil
      : label('सत्यापित भुगतान सक्रिय हो गया। वैधता: ','Verified payment activated. Valid through ')+paidUntil;
  });
  field('catalog-payment-history').onclick=event=>run(event.currentTarget,async()=>{
    const accountUid=val('catalog-history-uid');
    await loadCommercialPaymentHistory(field('catalog-history-results'),accountUid?{accountUid}:{});
  });
}

async function loadCommercialPaymentHistory(output,filter) {
  const uid=SESSION.authUid;
  const current=()=>output?.isConnected && isAdmin() && SESSION.authUid===uid && window._fbAuth?.currentUser?.uid===uid;
  if(!uid || !current()) return;
  output.textContent=L('भुगतान इतिहास लोड हो रहा है…','Loading payment history…');
  let result;
  try{result=await window._fbCall('listCommercialPayments',filter);}
  catch(_){if(current()) output.textContent=L('इतिहास नहीं मिला।','Unable to load payment history.');return;}
  if(!current()) return;
  output.replaceChildren();
  if(!result?.rows?.length){output.textContent=L('कोई भुगतान नहीं मिला।','No payment records found.');return;}
  const language=_lang==='hi'?'hi':'en';
  const localDate=date=>date?new Date(date).toLocaleString(language+'-IN',{timeZone:'Asia/Kolkata'}):'—';
  for(const row of result.rows){
    const plan=MP_CATALOG.tiers.find(tier=>tier.id===row.planId);
    const section=document.createElement('article'), title=document.createElement('strong'), detail=document.createElement('p');
    section.className='mp-commercial-payment-row';
    title.textContent=[plan?L(plan.hi,plan.name):row.planId,row.planPeriod==='annual'?L('वार्षिक','Annual'):L('मासिक','Monthly'),
      '₹'+MP_CATALOG.amount(row.paymentAmount,language),row.mode==='automatic'?L('स्वचालित','Automatic'):L('मैन्युअल','Manual')].join(' · ');
    detail.textContent=[row.status,row.phoneMasked,row.accountUid,row.reference,row.orderId,row.paymentId,
      L('भुगतान तक','Paid through')+' '+localDate(row.paidUntil),L('सक्रिय','Activated')+' '+localDate(row.verifiedAt),row.reason].filter(Boolean).join(' · ');
    section.append(title,detail);output.append(section);
  }
}

function openCommercialPaymentHistory(activation){
  if(!isAdmin()) return;
  openModal(`<section class="mp-plan-dialog"><h2 class="modal-title">${L('भुगतान इतिहास','Payment History')}</h2>
    <div id="mp-payment-notice-history" aria-live="polite"></div>
    <button id="mp-recent-payment-history" type="button" class="cancel-btn">${L('हाल के भुगतान देखें','View recent payments')}</button>
    <button type="button" class="cancel-btn" onclick="closeModal()">${L('बंद करें','Close')}</button></section>`);
  const output=document.getElementById('mp-payment-notice-history');
  document.getElementById('mp-recent-payment-history').onclick=async event=>{
    const button=event.currentTarget;
    button.disabled=true;
    try{await loadCommercialPaymentHistory(output,{});}finally{button.disabled=false;}
  };
  return loadCommercialPaymentHistory(output,{activation});
}

async function publishPublicOfferSnapshot(customerCare){
  if(!isAdmin())throw Error('Admin only');
  const [payment,license,videos]=await Promise.all(
    ['settings/payment','settings/appLicense','settings/landingVideos'].map(fbGet));
  if(!MP_CATALOG.read(payment?.commercial) || !MP_CATALOG.validTrialDays(license?.freeTrialDays)){
    await fbSet('settings/customerCare',customerCare);
    return null;
  }
  const offer={...MP_CATALOG.project(payment,license,customerCare,videos),updatedAt:new Date().toISOString()};
  await fbUpdate('/',{'settings/customerCare':customerCare,publicOffer:offer});
  return offer;
}

async function openAppLicenseAdmin() {
  if (!isAdmin()) return;
  const license=await fbGet('settings/appLicense') || {};
  openModal(`<div class="modal-handle"></div><div class="modal-title">${L('ऐप लाइसेंस','App license')}</div>
    <label class="field">${L('लाइसेंस समाप्ति','App license expiry')}<input type="date" id="lic_expiry" class="inp-field" value="${_commercialText(license.expiry || '2026-12-31')}"></label>
    <p>${L('नए खातों का ट्रायल मूल्य सेटिंग में बदलें।','Set trial length for new accounts in Pricing and payment verification.')}</p>
    <button type="button" class="submit-btn" data-enter-action onclick="saveAppLicenseAdmin()">${L('सहेजें','Save')}</button>
    <button type="button" class="cancel-btn" onclick="closeModal()">${L('रद्द करें','Cancel')}</button>`);
}
async function saveAppLicenseAdmin() {
  if (!isAdmin()) return;
  const value=document.getElementById('lic_expiry')?.value;
  if(!value) return;
  await fbUpdate('settings/appLicense',{expiry:value,updatedAt:new Date().toISOString()});
  closeModal();
}
