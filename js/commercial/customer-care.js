(() => {
  'use strict';

  function publicContact(offer){
    const contact=MP_CATALOG.contact(offer);
    return {name:contact.name,email:contact.email,whatsapp:contact.whatsapp,
      refundDays:contact.days,refundPolicy:contact.refund,refundPolicyHi:contact.refundHi};
  }
  function updateInfo(section,raw){
    const contact=MP_CATALOG.contact({supportEmail:raw.email || raw.mail,supportWhatsApp:raw.whatsapp || raw.wa || raw.phone,
      supportName:raw.name,refundDays:Number(raw.refundDays),refundPolicy:raw.refundPolicy,refundPolicyHi:raw.refundPolicyHi});
    const name=section.querySelector('[data-care-name]');
    name.textContent=contact.name;name.hidden=!contact.name;
    for(const [channel,value,href] of [
      ['email',contact.email,contact.email && 'mailto:'+contact.email],
      ['whatsapp',contact.whatsapp && '+'+contact.whatsapp,contact.whatsapp && 'https://wa.me/'+contact.whatsapp]
    ]){
      const link=section.querySelector('[data-care-'+channel+']');
      link.hidden=!value;
      if(href)link.href=href;else link.removeAttribute('href');
      link.querySelector('strong').textContent=value || '';
    }
    const missing=section.querySelector('[data-care-no-contact]');
    missing.hidden=!!(contact.email || contact.whatsapp);
    const policy=section.querySelector('[data-care-policy]');
    policy.textContent=L(contact.refundHi || contact.refund,contact.refund || contact.refundHi);
    if(!policy.textContent && contact.days){
      policy.textContent=L('रिफंड अनुरोध की अवधि: '+contact.days+' दिन।',
        'Refund request window: '+contact.days+' '+(contact.days===1?'day.':'days.'));
    }
    if(!policy.textContent)policy.textContent=L('रिफंड नीति की पुष्टि के लिए सहायता टीम से संपर्क करें।','Contact support to confirm the refund policy.');
  }

  async function openCustomerCarePage(selection=''){
    if(typeof closeNavMoreSheet==='function')closeNavMoreSheet();
    const user=window._fbAuth?.currentUser;
    const uid=user && !user.isAnonymous && user.uid;
    const label=L('ग्राहक सहायता','Customer Care');
    openModal(`<section class="mp-care" role="dialog" aria-modal="true" aria-labelledby="mp-care-title">
      <header class="mp-care-header">
        <img src="assets/icon-192.png?v=6.31-r32" width="32" height="32" alt="">
        <h2 id="mp-care-title">${label}</h2>
      </header>
      <div class="mp-care-content">
        ${typeof selection==='string' && selection ? '<p>'+escHtml(selection)+'</p>' : ''}
        <section class="mp-care-contact" aria-label="${L('संपर्क जानकारी','Contact information')}">
          <p data-care-name hidden></p>
          <p data-care-no-contact role="status">${L('संपर्क जानकारी लोड हो रही है…','Loading contact information…')}</p>
          <div class="mp-care-contact-links">
            <a data-care-email hidden><span aria-hidden="true">✉</span><div>${L('ईमेल','Email')}<strong></strong></div></a>
            <a data-care-whatsapp target="_blank" rel="noopener noreferrer" hidden><span aria-hidden="true">◉</span><div>WhatsApp<strong></strong></div></a>
          </div>
        </section>
        <section class="mp-care-learn" aria-labelledby="mp-care-learn">
          <h3 id="mp-care-learn">${L('ManPower उपयोगकर्ता गाइड','ManPower User Guide')}</h3>
          <div data-care-videos></div>
        </section>
        <details class="mp-care-refund">
          <summary>${L('रद्दीकरण और रिफंड नीति','Cancellation and Refund Policy')}</summary>
          <p data-care-policy></p>
        </details>
      </div>
      <footer class="mp-care-footer"><button type="button" class="cancel-btn" onclick="closeModal()">${L('बंद करें','Close')}</button></footer>
    </section>`);
    const section=document.querySelector('#modalBody .mp-care');
    if(!section)return;
    const videos=MP_DEMO_VIDEOS.mount(section.querySelector('[data-care-videos]'),()=>L('hi','en'));
    videos.render();
    section.querySelector('.mp-care-footer button').focus({preventScroll:true});
    const [offer,privateContact]=await Promise.all([
      MP_PUBLIC_OFFER.load({refresh:true}),
      uid ? _loadCustomerCare(true):null
    ]);
    if(!section.isConnected || !document.getElementById('overlay')?.classList.contains('open') ||
        (uid && window._fbAuth?.currentUser?.uid!==uid))return;
    const missing=section.querySelector('[data-care-no-contact]');
    missing.textContent=L('संपर्क जानकारी उपलब्ध नहीं है।','Contact information is unavailable.');
    updateInfo(section,privateContact || publicContact(offer));
    if(typeof selection==='string' && selection){
      const email=section.querySelector('[data-care-email]'), wa=section.querySelector('[data-care-whatsapp]');
      if(!email.hidden) email.href+='?subject='+encodeURIComponent(selection);
      if(!wa.hidden) wa.href+='?text='+encodeURIComponent(selection);
    }
    videos.setOffer(offer);
  }

  window.openCustomerCarePage=openCustomerCarePage;
  window.openHowToVideo=openCustomerCarePage;
})();
