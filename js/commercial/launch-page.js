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
  let lang='en',feature='shift',period='monthly',offer={},catalogueData;
  try {if(localStorage.getItem('mp_lang')==='hi')lang='hi';}catch(_){}
  const t = (en,hi) => lang==='hi' ? hi : en;
  const id = name => document.getElementById(name);
  const videos=window.MP_DEMO_VIDEOS.mount(id('mp-landing-videos'),()=>lang,{landing:true});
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
      : contact.email?'mailto:'+contact.email+'?subject='+encodeURIComponent(t('ManPower demo or setup','ManPower डेमो या सेटअप'))+'&body='+encodeURIComponent(body):'';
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
    const customLink=supportLink(contact);
    custom.append(element('h3',t('Custom','कस्टम')),element('p',t('Larger teams or tailored rollout','बड़ी टीम या ज़रूरत के अनुसार सेटअप')));
    if(customLink){link.href=customLink;custom.append(link);}
    id('plans').replaceChildren(...rows,custom);
  }
  function renderFeature() {
    each('[data-feature]',button=>button.setAttribute('aria-pressed',String(button.dataset.feature===feature)));
    const hero=document.querySelector('[data-shot]');
    const display=id('feature-img');
    for(const [img,key] of [[hero,'shift'],[display,feature]]) {
      const source='assets/launch/'+(key==='shift'?'schedule-desktop-r59':key)+'-'+lang+'.webp';
      if(img.getAttribute('src')!==source) img.src=source;
      img.alt=t(...descriptions[key])+t(' · Synthetic demo data',' · काल्पनिक डेमो डेटा');
    }
    id('hero-mobile-shot').srcset='assets/launch/schedule-phone-r59-'+lang+'.webp';
  }
  const description = document.querySelector('meta[name="description"]').content;
  function renderMetadata() {
    const localized = t(description, 'ManPower कारखानों और औद्योगिक टीमों के लिए कार्यबल प्रबंधन और शिफ्ट शेड्यूलिंग सॉफ़्टवेयर है। कर्मचारी सूची, मशीन-वार स्टाफिंग, छुट्टी, C-Off और शिफ्ट सँभालें।');
    each('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]',
      node => { node.content = localized; });
    each('meta[property="og:title"],meta[name="twitter:title"]', node => { node.content = document.title; });
  }
  function render() {
    document.documentElement.lang=lang;
    document.title=t('ManPower – Workforce Management & Shift Scheduling Software','ManPower – कार्यबल प्रबंधन और शिफ्ट शेड्यूलिंग सॉफ़्टवेयर');
    renderMetadata();
    id('language').textContent=t('हिन्दी','English');
    id('language').setAttribute('aria-label',t('Switch to Hindi','अंग्रेज़ी चुनें'));
    each('[data-hi]', node=>{node.textContent=node.dataset[lang];});
    each('[data-roster-demo]', node=>{node.href='landing/roster-demo.html'+(lang==='hi'?'?lang=hi':'');});
    each('[data-trial]', node=>{node.textContent=trialLabel();});
    id('trial-terms').textContent=catalogue.publishedTrialDays(offer)?
      t('No upfront payment for the free trial. For Managers and individuals.','मुफ़्त ट्रायल में कोई अग्रिम भुगतान नहीं। मैनेजर और व्यक्तिगत उपयोगकर्ताओं दोनों के लिए।'):
      t('For Managers and individuals.','मैनेजर और व्यक्तिगत उपयोगकर्ताओं के लिए।');
    const contact=catalogue.contact(offer);
    const destination=supportLink(contact);
    each('[data-support]',node=>{node.hidden=!destination;if(destination)node.href=destination;else node.removeAttribute('href');});
    const email=id('support-email');
    email.hidden=!contact.email;
    if(contact.email)email.href='mailto:'+contact.email;else email.removeAttribute('href');
    email.textContent=contact.email;
    id('whatsapp').hidden=!contact.whatsapp;
    if (contact.whatsapp) id('whatsapp').href='https://wa.me/'+contact.whatsapp;
    const refund=t(contact.refund,contact.refundHi||contact.refund);
    id('refund').hidden=!refund;id('refund-policy').textContent=refund;
    id('analytics-choice').hidden=!catalogueData?.analyticsId;
    renderFeature();renderPlans(contact);videos.setOffer(offer);
    const publishedVideos=Object.keys(offer).some(key=>/^video(?:Short|Long)Url(?:Hi)?$/.test(key)&&catalogue.httpsURL(offer[key]));
    id('mp-landing-videos').hidden=!publishedVideos;
    id('published-video-intro').hidden=!publishedVideos;
  }
  id('language').addEventListener('click',()=>{
    lang=t('hi','en');
    try { localStorage.setItem('mp_lang',lang); } catch (_) {}
    render();
  });
  each('[data-period]',button=>button.addEventListener('click',()=>{period=button.dataset.period;renderPlans(catalogue.contact(offer));}));
  each('[data-feature]',button=>button.addEventListener('click',()=>{feature=button.dataset.feature;renderFeature();}));
  each('#short-video,#long-video',node=>node.addEventListener('click',()=>{
    if(node.href && node.getAttribute('target')==='_blank')
      analytics.track('demo_video_click',{kind:node.id==='short-video'?'short':'long'});
  }));
  each('[data-support]',node=>node.addEventListener('click',()=>analytics.track('demo_contact_click')));
  let pricingTracked=false;
  function trackPricingView(){
    if(pricingTracked)return;
    const section=id('pricing');
    if(!section)return;
    const box=section.getBoundingClientRect();
    if(box.bottom>0 && box.top<window.innerHeight)
      pricingTracked=analytics.track('pricing_view');
  }
  if(typeof IntersectionObserver==='function'){
    const pricingObserver=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        trackPricingView();
        if(pricingTracked)pricingObserver.disconnect();
      }
    },{threshold:0.2});
    pricingObserver.observe(id('pricing'));
  }else window.addEventListener('scroll',trackPricingView,{passive:true});
  window.addEventListener('mp-analytics-consent',event=>{
    if(event.detail?.choice==='allow')trackPricingView();
  });
  id('analytics-choice').addEventListener('click',()=>analytics.openSettings());
  render();
  function refreshOffer(options) {
    return window.MP_PUBLIC_OFFER.load(options).then(data=>{
      offer=data || {};
      catalogueData=catalogue.read(offer);
      analytics.configure(catalogueData?.analyticsId);
      render();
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
