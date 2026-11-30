(() => {
  'use strict';
  const catalogue = window.MP_CATALOG;
  const analytics = window.MP_LAUNCH_ANALYTICS;
  const descriptions = {
    shift:['ManPower shift schedule and machine coverage','ManPower शिफ्ट शेड्यूल और मशीन-वार स्टाफिंग'],
    team:['ManPower team roster and Excel import','ManPower टीम सूची और Excel इम्पोर्ट'],
    myshift:['ManPower personal shift calendar','ManPower व्यक्तिगत शिफ्ट कैलेंडर'],
    diary:['ManPower Work Diary','ManPower कार्य डायरी']
  };
  let lang='en',videoLang,feature='shift',period='monthly',offer={},catalogueData;
  try {
    if(localStorage.getItem('mp_lang')==='hi')lang='hi';
    const saved=localStorage.getItem('mp_demo_video_locale');
    if(saved==='hi' || saved==='en')videoLang=saved;
  }catch(_){}
  const t = (en,hi) => lang==='hi' ? hi : en;
  const id = name => document.getElementById(name);
  const each = (selector, render) => document.querySelectorAll(selector).forEach(render);
  const element = (tag, text, className) => {
    const node=document.createElement(tag);
    if (text) node.textContent=text;
    if (className) node.className=className;
    return node;
  };
  each('[data-hi]', node => {node.dataset.en=node.textContent;});
  function trialLabel() {
    const days=catalogue.publishedTrialDays(offer);
    return days?t('Start '+days+'-Day Free Trial',days+' दिन का मुफ़्त ट्रायल शुरू करें'):t('Get started','शुरू करें');
  }
  function supportLink(contact) {
    const body=t('Please help me book a ManPower demo or set up my account.','कृपया ManPower डेमो बुक करने या खाता सेट करने में मदद करें।');
    return contact.whatsapp ? 'https://wa.me/'+contact.whatsapp+'?text='+encodeURIComponent(body)
      : 'mailto:'+(contact.email || 'CareMP@vkstech.com')+'?subject='+encodeURIComponent(t('ManPower demo or setup','ManPower डेमो या सेटअप'))+'&body='+encodeURIComponent(body);
  }
  function renderPlans(contact) {
    id('billing-toggle').hidden=!catalogueData;
    id('offer-status').textContent=catalogueData ? '' : t('Contact sales for current pricing and availability.','मौजूदा कीमतों और उपलब्धता के लिए बिक्री टीम से संपर्क करें।');
    each('#billing-toggle [data-period]', node=>node.setAttribute('aria-pressed',String(node.dataset.period===period)));
    id('tax').textContent=catalogueData ? catalogue.taxCopy(catalogueData.taxMode,lang==='hi') : '';
    id('setup-offer').hidden=catalogueData?.setupAssistance!==true;
    const rows=[];
    for (const plan of catalogueData?.plans || []) {
      const row=element('article','','plan');
      row.dataset.plan=plan.id;
      const name=t(plan.name,plan.hi);
      const link=element('a',catalogue.publishedTrialDays(offer)?t('Start trial','ट्रायल शुरू करें'):t('Get started','शुरू करें'),'button secondary');
      link.href='app.html?setup=1';link.setAttribute('aria-label',trialLabel()+' · '+name);
      row.append(element('h3',name),element('p',plan.limit===1?t('One individual','एक व्यक्ति'):t('Up to '+plan.limit+' members',plan.limit+' सदस्यों तक')),
        element('b','₹'+catalogue.amount(plan[period],lang)),element('p',period==='monthly'?t('per month','प्रति माह'):t('per year · '+catalogueData.annualDiscountPct+'% off','प्रति वर्ष · '+catalogueData.annualDiscountPct+'% छूट')),
        element('p',plan.limit===1?t('Personal scheduling and work tools','व्यक्तिगत शेड्यूल और काम के टूल'):t('Team roster, scheduling and coverage','टीम सूची, शेड्यूल और स्टाफिंग')),link);
      rows.push(row);
    }
    const custom=element('article','','plan');
    const link=element('a',t('Contact sales','बिक्री टीम से संपर्क करें'),'button secondary');
    link.href=supportLink(contact);
    custom.append(element('h3',t('Custom','कस्टम')),element('p',t('Larger teams or tailored rollout','बड़ी टीम या ज़रूरत के अनुसार सेटअप')),link);
    id('plans').replaceChildren(...rows,custom);
  }
  function renderVideos() {
    const selected=videoLang || lang,hi=selected==='hi';
    id('video-language').setAttribute('aria-label',t('Demo video language','डेमो वीडियो की भाषा'));
    each('[data-video-language]',button=>button.setAttribute('aria-pressed',String(button.dataset.videoLanguage===selected)));
    let count=0;
    for(const type of ['Short','Long']){
      const url=catalogue.httpsURL(offer['video'+type+(hi?'UrlHi':'Url')]);
      const link=id(type.toLowerCase()+'-video');
      link.hidden=!url;
      if(!url){link.removeAttribute('href');continue;}
      count++;
      link.href=url;link.lang=selected;
      const short=type==='Short';
      link.querySelector('.demo-label').textContent=short?(hi?'छोटा डेमो':'Short demo'):
        (hi?'पूरा सेटअप और मुफ़्त ट्रायल':'Complete Setup & Free Trial');
      link.querySelector('.demo-description').textContent=short?(hi?'Excel इम्पोर्ट और Auto Schedule देखें।':'See Excel Import and Auto Schedule.'):
        (hi?'टीम बनाना और पहला शेड्यूल तैयार करना सीखें।':'Set up your team and build your first schedule.');
      const shot=link.querySelector('[data-demo-shot]');
      shot.src='assets/launch/'+shot.dataset.demoShot+'-'+selected+'.webp';
    }
    id('video-note').hidden=count===2;
    id('video-note').textContent=count?t('One video is unavailable in the selected language.','चुनी हुई भाषा में एक वीडियो उपलब्ध नहीं है।'):
      t('Videos are unavailable in the selected language. Contact us for a live demo.','चुनी हुई भाषा में वीडियो उपलब्ध नहीं हैं। लाइव डेमो के लिए संपर्क करें।');
  }
  function renderFeature() {
    each('[data-feature]',button=>button.setAttribute('aria-pressed',String(button.dataset.feature===feature)));
    const hero=document.querySelector('[data-shot]');
    const display=id('feature-img');
    for(const [img,key] of [[hero,'shift'],[display,feature]]) {
      const source='assets/launch/'+key+'-'+lang+'.webp';
      if(img.getAttribute('src')!==source) img.src=source;
      img.alt=t(...descriptions[key]);
    }
  }
  function render() {
    document.documentElement.lang=lang;
    document.title=t('ManPower | Shift planning for Indian factories','ManPower | भारतीय कारखानों के लिए शिफ्ट प्लानिंग');
    id('language').textContent=t('हिन्दी','English');
    id('language').setAttribute('aria-label',t('Switch to Hindi','अंग्रेज़ी चुनें'));
    each('[data-hi]', node=>{node.textContent=node.dataset[lang];});
    each('[data-trial]', node=>{node.textContent=trialLabel();});
    id('trial-terms').textContent=catalogue.publishedTrialDays(offer)?
      t('No upfront payment for the free trial. For Managers and individuals.','मुफ़्त ट्रायल में कोई अग्रिम भुगतान नहीं। मैनेजर और व्यक्तिगत उपयोगकर्ताओं दोनों के लिए।'):
      t('For Managers and individuals.','मैनेजर और व्यक्तिगत उपयोगकर्ताओं के लिए।');
    const contact=catalogue.contact(offer);
    each('[data-support]', node=>{node.href=supportLink(contact);});
    const email=contact.email || 'CareMP@vkstech.com';
    id('support-email').href='mailto:'+email;id('support-email').textContent=email;
    id('whatsapp').hidden=!contact.whatsapp;
    if (contact.whatsapp) id('whatsapp').href='https://wa.me/'+contact.whatsapp;
    const refund=t(contact.refund,contact.refundHi||contact.refund);
    id('refund').hidden=!refund;id('refund-policy').textContent=refund;
    id('analytics-choice').hidden=!catalogueData?.analyticsId;
    renderFeature();renderPlans(contact);renderVideos();
  }
  id('language').addEventListener('click',()=>{
    lang=t('hi','en');
    try { localStorage.setItem('mp_lang',lang); } catch (_) {}
    render();
  });
  each('[data-period]',button=>button.addEventListener('click',()=>{period=button.dataset.period;renderPlans(catalogue.contact(offer));}));
  each('[data-video-language]',button=>button.addEventListener('click',()=>{
    videoLang=button.dataset.videoLanguage;
    try{localStorage.setItem('mp_demo_video_locale',videoLang);}catch(_){}
    renderVideos();
  }));
  each('[data-feature]',button=>button.addEventListener('click',()=>{feature=button.dataset.feature;renderFeature();}));
  each('[data-demo]',node=>node.addEventListener('click',()=>analytics.track('demo_click',{kind:node.dataset.demo})));
  each('[data-support]',node=>node.addEventListener('click',()=>analytics.track('demo_click',{kind:'setup'})));
  let visitTracked=false;
  function visit() { if(!visitTracked) visitTracked=analytics.track('landing_view'); }
  id('analytics-choice').addEventListener('click',()=>{
    const enabled=window.confirm(t('Allow optional usage measurement? Choose Cancel to turn it off.','क्या आप वैकल्पिक उपयोग विश्लेषिकी की अनुमति देते हैं? बंद करने के लिए Cancel चुनें।'));
    analytics.setConsent(enabled?'allow':'deny');visit();
  });
  render();
  function refreshOffer(options) {
    return window.MP_PUBLIC_OFFER.load(options).then(data=>{
      offer=data || {};
      catalogueData=catalogue.read(offer);
      analytics.configure(catalogueData?.analyticsId);
      render();visit();
    });
  }
  void refreshOffer();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshOffer({refresh:true});});
  window.addEventListener('online',()=>void refreshOffer({refresh:true}));
})();

// The original remains on the published VKS Tech gallery. The landing page only
// loads the original when a visitor opens a photograph.
(() => {
  const dialog=document.getElementById('career-photo-viewer');
  if (!dialog || typeof dialog.showModal!=='function') return;
  const image=document.getElementById('career-full-photo');
  const caption=document.getElementById('career-photo-caption');
  for (const link of document.querySelectorAll('[data-career-photo]')) {
    link.addEventListener('click',event=>{
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      if (dialog.open) return;
      image.alt=link.querySelector('img').alt;
      image.src=link.href;
      caption.textContent=image.alt;
      dialog.showModal();
    });
  }
  dialog.addEventListener('close',()=>image.removeAttribute('src'));
})();
