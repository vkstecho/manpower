(() => {
  'use strict';
  const shared=window.MP_PUSH_SHARED;
  const prefLabels={
    shift:['शिफ्ट और शेड्यूल','Shifts and schedules'],
    reminder30:['शिफ्ट से 30 मिनट पहले','30-minute shift reminder'],
    reminder5:['शिफ्ट से 5 मिनट पहले','5-minute shift reminder'],
    leave:['छुट्टी और C-Off','Leave and C-Off'],
    team:['टीम, घोषणाएँ और सदस्यता','Team, announcements and subscriptions'],
    handover:['शिफ्ट हैंडओवर','Shift handover'],
    admin:['व्यवस्थापन और भुगतान','Administration and payments']
  };
  const t=(hi,en)=>typeof L==='function'?L(hi,en):en;
  const uid=()=>window._fbAuth?.currentUser?.uid;
  const verified=()=>!!uid() && !window._fbAuth.currentUser.isAnonymous &&
    typeof SESSION!=='undefined' && SESSION.authUid===uid() &&
    document.getElementById('mainContent')?.style.display==='block';
  const safeState=()=>shared.edit('device').catch(()=>null);
  const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(24)),byte=>byte.toString(16).padStart(2,'0')).join('');
  const configured=()=>/^[A-Za-z0-9_-]{85,90}$/.test(window.MP_WEB_PUSH_VAPID_KEY || '') &&
    !!window.MP_FIREBASE_CONFIG?.messagingSenderId;
  const supported=()=>isSecureContext && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !!window.indexedDB;
  let pendingRoute, work, epoch=0, sessionUser, routed=false;
  function appSettings(key,currentUid){
    try{return JSON.parse(localStorage.getItem('mp_push_'+key+'_'+currentUid) || 'null');}catch(_){return null;}
  }
  function saveSetting(key,currentUid,value){
    try{localStorage.setItem('mp_push_'+key+'_'+currentUid,JSON.stringify(value));}catch(_){}
  }
  function authCall(request){return window._fbCall('managePushDevice',request);}
  async function closeNotices(){
    const scope=await navigator.serviceWorker.getRegistration().catch(()=>null);
    const open=await scope?.getNotifications().catch(()=>[]);
    for(const item of open || []) if(item.tag.startsWith('mp-push-')) item.close();
  }
  function withDeadline(promise,ms,message){
    let timer;
    return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(message)),ms);})])
      .finally(()=>clearTimeout(timer));
  }
  async function requestToken(){
    const [{getApp},{getMessaging,getToken,isSupported}]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging.js')
    ]);
    if(!await isSupported()) throw Error('Unsupported');
    const registration=await withDeadline(navigator.serviceWorker.ready,7000,'Service worker unavailable');
    return getToken(getMessaging(getApp()),{serviceWorkerRegistration:registration,vapidKey:window.MP_WEB_PUSH_VAPID_KEY});
  }
  function register({explicit=false,prefs}={}){
    if(work) return work;
    if(!verified() || !configured() || !supported() || Notification.permission!=='granted') return Promise.resolve(false);
    const currentUid=uid(), started=epoch;
    const run=async()=>{
      const current=await safeState();
      if(!explicit && (current?.uid!==currentUid || Date.now()-current.updated<86400000)) return false;
      let secret;
      await shared.edit('secret',prior=>{secret=shared.tags.test(prior || '')?prior:random();return secret;});
      const token=await withDeadline(requestToken(),12000,'Notifications could not connect');
      const binding=current?.uid===currentUid && current.token===token ? current.binding : random();
      if(!token || started!==epoch || !verified() || uid()!==currentUid) return false;
      const options=prefs || appSettings('prefs',currentUid) || {prefs:{},privacy:true};
      const result=await authCall({action:'register',secret,binding,token,...options,
        lang:typeof _lang!=='undefined'&&_lang==='hi'?'hi':'en'});
      if(result?.ok!==true || !Number.isFinite(result.expires)) return false;
      if(started!==epoch || !verified() || uid()!==currentUid){
        if(uid()===currentUid) authCall({action:'remove',secret,binding,token}).catch(()=>{});
        return false;
      }
      await shared.edit('device',prior=>({uid:currentUid,token,binding,expires:result.expires,updated:Date.now(),
        seen:prior?.binding===binding?prior.seen:{}}));
      if(started!==epoch || !verified() || uid()!==currentUid){
        await shared.edit('device',prior=>prior?.binding===binding?null:undefined);
        if(uid()===currentUid) authCall({action:'remove',secret,binding,token}).catch(()=>{});
        return false;
      }
      if(current?.uid===currentUid && current.token!==token){
        authCall({action:'remove',secret,binding:current.binding,token:current.token}).catch(()=>{});
      }
      if(prefs) saveSetting('prefs',currentUid,prefs);
      return true;
    };
    const promise=navigator.locks?.request ? navigator.locks.request('mp-push-device',run) : run();
    work=promise.finally(()=>{work=null;});
    return work;
  }
  async function disable(currentUid=uid()){
    epoch++;
    if(!supported()) return;
    let prior;
    await shared.edit('device',state=>{
      if(currentUid && state?.uid!==currentUid) return;
      prior=state;
      return null;
    }).catch(()=>{});
    void closeNotices().catch(()=>{});
    if(prior && uid()===prior.uid){
      const secret=await shared.edit('secret').catch(()=>null);
      if(secret) await withDeadline(authCall({action:'remove',token:prior.token,binding:prior.binding,secret}),1100,'Offline').catch(()=>{});
    }
  }
  function processLink(data) {
    if(data?.type!=='mp-push-open' || !shared.canRoute(data.route,data.activation) || !shared.tags.test(data.binding || '')) return;
    pendingRoute={route:data.route,binding:data.binding,activation:data.activation};
    try{sessionStorage.setItem('mp-pending-push-route',JSON.stringify(pendingRoute));}catch(_){}
    void followLink();
  }
  async function followLink(){
    if(!pendingRoute || !verified() || routed) return;
    routed=true;
    try{
      const currentUid=uid(), target=pendingRoute, current=await safeState();
      if(!verified() || uid()!==currentUid || pendingRoute!==target) return;
      pendingRoute=null;
      try{sessionStorage.removeItem('mp-pending-push-route');}catch(_){}
      if(current?.binding!==target.binding || current.uid!==currentUid) return;
      if(target.route==='pending'){
        goTab(isAdmin() || isMgr() ? 'pending':'home');
      }else if(target.route==='inbox'){
        openUserNotifications();
      }else if(target.route==='handover'){
        if(SESSION.rosterLinked || isAdmin()) window.openHandoverHistory?.(isAdmin()||isMgr()?'team':'mine');
      }else if(target.route==='plans'){
        window.openMemberPayPlans?.();
      }else if(target.route==='payment-history'){
        if(isAdmin()) void window.openCommercialPaymentHistory?.(target.activation);
      }else if(target.route==='subscription-details'){
        if(isMgr() || isAdmin()) void window.openSubscriptionDetails?.(target.activation);
      }else{
        goTab(target.route);
      }
    }finally{routed=false;}
  }
  function notificationOffer(){
    if(!verified() || !configured() || !supported() || Notification.permission!=='default' ||
       appSettings('offer',uid()) || document.getElementById('mp-push-offer')) return;
    const host=document.getElementById('homeNotice');
    if(!host) return;
    const box=document.createElement('aside');box.id='mp-push-offer';box.className='mp-push-offer';
    const message=document.createElement('p');
    message.textContent=t('ManPower बंद होने पर भी शिफ्ट, छुट्टी और ज़रूरी टीम अपडेट पाने के लिए सूचनाएँ चालू करें।',
      'Enable notifications for shift changes, leave updates and important team alerts, even when ManPower is closed.');
    function action(hi,en,work){
      const button=document.createElement('button');button.type='button';button.textContent=t(hi,en);
      button.onclick=work;return button;
    }
    box.append(message,action('सूचनाएँ चालू करें','Enable Notifications',()=>{openSettings(true);}),
      action('अभी नहीं','Not Now',()=>{saveSetting('offer',uid(),true);box.remove();}),
      action('सूचना सेटिंग','Notification Settings',()=>{openSettings();}));
    host.insertAdjacentElement('afterend',box);
  }
  async function status(){
    if(!supported()) return t('इस ब्राउज़र में उपलब्ध नहीं','Unsupported on this browser');
    if(Notification.permission==='denied') return t('डिवाइस या ब्राउज़र ने रोका है','Blocked by device or browser');
    if(!configured()) return t('व्यवस्थापक सेटअप बाकी है','Administrator setup pending');
    const state=await safeState();
    return Notification.permission==='granted' && state?.uid===uid() && state.expires>Date.now() ?
      t('इस डिवाइस पर चालू','Enabled on this device') : t('चालू नहीं','Not enabled');
  }
  async function enable(){
    if(!supported() || !configured() || !verified()) return false;
    saveSetting('offer',uid(),true);
    document.getElementById('mp-push-offer')?.remove();
    const permission=Notification.permission==='default' ? await Notification.requestPermission() : Notification.permission;
    return permission==='granted' && await register({explicit:true});
  }
  function openSettings(enableNow=false){
    if(!verified()) return;
    const currentUid=uid();
    const current=appSettings('prefs',currentUid) || {prefs:{},privacy:true};
    // Call requestPermission directly in the gesture path.
    const gesture=enableNow?enable():null;
    openModal('<section class="mp-push-options"><div class="modal-title">'+t('सूचना सेटिंग','Notification settings')+
      '</div><p id="mp-push-status" role="status"></p><p>'+t('इन सेटिंग्स का असर सिर्फ इस डिवाइस पर होगा।','These preferences apply to this device.')+'</p>'+
      '<div class="mp-push-choices">'+Object.entries(prefLabels).map(([key,[hi,en]])=>
        '<label><input type="checkbox" data-mp-push-pref="'+key+'" '+((current.prefs?.[key] ?? (key.startsWith('reminder') ? current.prefs?.shift : undefined))!==false?'checked':'')+'> '+t(hi,en)+'</label>').join('')+
      '<label><input type="checkbox" id="mp-push-private" '+(current.privacy!==false?'checked':'')+'> '+
      t('लॉक स्क्रीन पर सिर्फ सामान्य संदेश दिखाएँ','Show a generic message on the lock screen')+'</label></div>'+
      '<div class="mp-push-actions"><button type="button" id="mp-push-enable">'+t('सूचनाएँ चालू करें','Enable Notifications')+
      '</button><button type="button" id="mp-push-save">'+t('पसंद सहेजें','Save preferences')+
      '</button><button type="button" id="mp-push-test">'+t('परीक्षण सूचना भेजें','Send Test Notification')+
      '</button><button type="button" id="mp-push-disable">'+t('इस डिवाइस पर बंद करें','Disable on this device')+
      '</button><button type="button" onclick="closeModal()">'+t('बंद करें','Close')+'</button></div></section>');
    const panel=document.querySelector('.mp-push-options'), label=panel.querySelector('#mp-push-status');
    const say=message=>{if(panel.isConnected) label.textContent=message;};
    const refresh=async()=>{
      const message=await status();
      const blocked=supported() && Notification.permission==='denied';
      say(message+(blocked?' · '+t('साइट या ऐप की डिवाइस सेटिंग में अनुमति बदलें।',
        'Allow notifications in site or app settings, then return here.'):''));
      panel.querySelector('#mp-push-enable').disabled=!supported() || !configured() || blocked;
    };
    const run=async(button,work)=>{
      if(uid()!==currentUid || button.disabled) return;
      button.disabled=true;
      say(t('कृपया प्रतीक्षा करें…','Please wait…'));
      try{const message=await work();if(message)say(message);else await refresh();}
      catch(_){say(t('कनेक्शन या सूचना सेटअप जाँचें और फिर कोशिश करें।','Check which permissions are enabled and try again.'));}
      finally{if(button.id!=='mp-push-enable') button.disabled=false;else refresh().catch(()=>{});}
    };
    panel.querySelector('#mp-push-enable').onclick=event=>run(event.currentTarget,enable);
    panel.querySelector('#mp-push-save').onclick=event=>run(event.currentTarget,async()=>{
      const prefs=Object.fromEntries([...panel.querySelectorAll('[data-mp-push-pref]')].map(input=>[input.dataset.mpPushPref,input.checked]));
      const options={prefs,privacy:panel.querySelector('#mp-push-private').checked};
      const state=await safeState();
      if(state?.uid===currentUid && supported()&&Notification.permission==='granted'){
        if(!await register({explicit:true,prefs:options})) throw Error('Confirmation unavailable');
      } else saveSetting('prefs',currentUid,options);
      return t('पसंद सहेजी गई।','Preferences saved.');
    });
    panel.querySelector('#mp-push-test').onclick=event=>run(event.currentTarget,async()=>{
      const state=await safeState(),secret=await shared.edit('secret');
      if(state?.uid!==currentUid) return t('पहले इस डिवाइस पर सूचनाएँ चालू करें।','Enable notifications on this device first.');
      const result=await authCall({action:'test',secret,token:state.token,binding:state.binding});
      return result.ok?t('परीक्षण सेवा को भेजा गया।','Test accepted by the notification service.'):
        t('परीक्षण की पुष्टि नहीं हुई।','The test could not be confirmed.');
    });
    panel.querySelector('#mp-push-disable').onclick=event=>run(event.currentTarget,async()=>{
      saveSetting('offer',currentUid,true);await disable(currentUid);
    });
    if(gesture) gesture.catch(()=>{}).finally(refresh);else void refresh();
  }
  function sessionReady(){
    if(!verified() || (!configured() && !pendingRoute)) return;
    sessionUser=uid();
    void safeState().then(state=>{
      if(!verified() || uid()!==sessionUser) return;
      if(state && state.uid!==sessionUser) return disable(state.uid);
    }).then(()=>{
      if(verified()){notificationOffer();void register().catch(()=>{});void followLink();}
    }).catch(()=>{});
  }
  document.addEventListener('mp-firebase-auth',event=>{
    if(sessionUser && event.detail.uid!==sessionUser) {const previous=sessionUser;sessionUser=null;void disable(previous);}
  });
  document.addEventListener('mp-firebase-revoked',event=>{void disable(event.detail.uid);});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden && verified()) sessionReady();});
  navigator.serviceWorker?.addEventListener('message',event=>processLink(event.data));
  try{
    const url=new URL(location.href);
    if(url.searchParams.has('n')){
      const fragment=new URLSearchParams(url.hash.slice(1));
      processLink({type:'mp-push-open',route:url.searchParams.get('n'),binding:url.searchParams.get('b'),
        activation:fragment.get('mp-payment') ?? undefined});
      if(fragment.has('mp-payment')){fragment.delete('mp-payment');url.hash=fragment.toString();}
      url.searchParams.delete('n');url.searchParams.delete('b');
      history.replaceState(history.state,'',url);
    }else{
      const stored=JSON.parse(sessionStorage.getItem('mp-pending-push-route') || 'null');
      if(stored) processLink({...stored,type:'mp-push-open'});
    }
  }catch(_){}
  window.MP_PUSH=Object.freeze({openSettings,sessionReady,disable});
})();
