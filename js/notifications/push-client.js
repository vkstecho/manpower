(() => {
  'use strict';
  const shared=window.MP_PUSH_SHARED;
  const prefLabels={
    shift:['शिफ्ट और शेड्यूल','Shifts and schedules'],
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
    !!window.MP_FIREBASE_CONFIG?.apiKey && !!window.MP_FIREBASE_CONFIG?.projectId &&
    !!window.MP_FIREBASE_CONFIG?.appId && !!window.MP_FIREBASE_CONFIG?.authDomain &&
    !!window.MP_FIREBASE_CONFIG?.databaseURL && /^\d{8,14}$/.test(String(window.MP_FIREBASE_CONFIG?.messagingSenderId || ''));
  const supported=()=>isSecureContext && 'serviceWorker' in navigator && typeof window.PushManager==='function' &&
    typeof window.Notification==='function' && !!window.indexedDB;
  const failure=code=>Object.assign(Error(code),{mpPushCode:code});
  function failureCode(error,stage){
    if(error?.mpPushCode)return error.mpPushCode;
    const code=String(error?.code || '').toLowerCase(), message=String(error?.message || '').toLowerCase();
    if(/network|failed to fetch|load failed|offline|timeout|timed out/.test(message) ||
       /unavailable|network-request-failed|fetch-error/.test(code))return 'network';
    if(/service-worker|failed-service-worker-registration/.test(code) || stage==='serviceWorker')return 'serviceWorker';
    if(stage==='registrationBackend' && /failed-precondition/.test(code))return 'config';
    if(stage==='registrationBackend' && /permission-denied|unauthenticated/.test(code))return 'auth';
    if(stage==='permission')return 'permission';
    if(stage==='backend')return 'backend';
    if(stage==='fcm')return 'fcm';
    return 'unknown';
  }
  function errorText(error){
    const copy={
      permission:['Android/ब्राउज़र सेटिंग में ManPower सूचनाओं की अनुमति दें, फिर दोबारा कोशिश करें।','Allow notifications for ManPower in Android or browser settings, then try again.'],
      unsupported:['यह ब्राउज़र पुश सूचनाओं का समर्थन नहीं करता। Android पर Chrome में ManPower खोलें।','This browser does not support push notifications. Open ManPower in Chrome on Android.'],
      config:['सूचना कॉन्फ़िगरेशन उपलब्ध नहीं है। अपने Admin से संपर्क करें।','Notification configuration is unavailable. Contact your Admin.'],
      auth:['सूचनाएँ चालू करने के लिए सत्यापित खाते में साइन इन करें।','Sign in to your verified account to enable notifications.'],
      serviceWorker:['ऐप की बैकग्राउंड सेवा तैयार नहीं है। ManPower अपडेट करके फिर कोशिश करें।','The app background service is not ready. Update ManPower and try again.'],
      fcm:['Firebase इस डिवाइस को पंजीकृत नहीं कर सका। इंटरनेट और Google Play services जाँचें।','Firebase could not register this device. Check your internet connection and Google Play services.'],
      backend:['ManPower डिवाइस पंजीकरण सहेज नहीं सका। कनेक्शन और खाते की पहुँच जाँचकर फिर कोशिश करें।','ManPower could not save this device registration. Check your connection and account access, then retry.'],
      network:['कनेक्शन विफल हुआ। इंटरनेट जाँचकर फिर कोशिश करें।','The connection failed. Check your internet connection and retry.'],
      storage:['इस डिवाइस पर पंजीकरण सुरक्षित नहीं हो सका। ऐप स्टोरेज उपलब्ध कराकर फिर कोशिश करें।','Registration could not be saved on this device. Allow app storage and retry.'],
      invalidReminderTiming:['पहला रिमाइंडर दूसरे से अधिक मिनट पहले होना चाहिए।','The first reminder must be set to more minutes before the shift than the second reminder.'],
      unknown:['सूचनाएँ चालू नहीं हो सकीं। अनुमति, कनेक्शन और ऐप अपडेट जाँचकर फिर कोशिश करें।','Notifications could not be enabled. Check permission, connection, and app updates, then retry.']
    };
    const code=failureCode(error,error?.mpPushStage),[hi,en]=copy[code] || copy.unknown;
    return t(hi,en);
  }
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
    let appModule,messagingModule;
    try{[appModule,messagingModule]=await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging.js')
    ]);}catch(error){throw failure(failureCode(error,'fcm'));}
    const {getApp}=appModule,{getMessaging,getToken,isSupported}=messagingModule;
    try{if(!await isSupported()) throw failure('unsupported');}
    catch(error){throw failure(error?.mpPushCode || failureCode(error,'fcm'));}
    let registration;
    try{registration=await withDeadline(navigator.serviceWorker.ready,7000,'Service worker unavailable');}
    catch(_){throw failure('serviceWorker');}
    if(!registration?.active || registration.scope!==new URL('/',location.href).href)throw failure('serviceWorker');
    try{
      const token=await getToken(getMessaging(getApp()),{serviceWorkerRegistration:registration,vapidKey:window.MP_WEB_PUSH_VAPID_KEY});
      if(typeof token!=='string' || token.length<24)throw failure('fcm');
      return token;
    }catch(error){throw failure(error?.mpPushCode || failureCode(error,'fcm'));}
  }
  function register({explicit=false,prefs}={}){
    if(work){
      if(!explicit) return work;
      const requestedUid=uid();
      return work.catch(()=>false).then(()=>uid()===requestedUid && register({explicit,prefs}));
    }
    if(!verified() || !configured() || !supported() || Notification.permission!=='granted') return Promise.resolve(false);
    const currentUid=uid(), started=epoch;
    const run=async()=>{
      const current=await safeState();
      if(!explicit && (current?.uid!==currentUid || Date.now()-current.updated<86400000)) return false;
      let secret;
      await shared.edit('secret',prior=>{secret=shared.tags.test(prior || '')?prior:random();return secret;});
      let token;
      try{token=await withDeadline(requestToken(),12000,'Notifications could not connect');}
      catch(error){throw failure(error?.mpPushCode || failureCode(error,'fcm'));}
      const binding=current?.uid===currentUid && current.token===token ? current.binding : random();
      if(!token || started!==epoch || !verified() || uid()!==currentUid) return false;
      const options=prefs || appSettings('prefs',currentUid) || {prefs:{},privacy:true};
      let result;
      try{result=await authCall({action:'register',secret,binding,token,...options,
        lang:typeof _lang!=='undefined'&&_lang==='hi'?'hi':'en'});}
      catch(error){throw failure(failureCode(error,'registrationBackend'));}
      if(result?.ok!==true || !Number.isFinite(result.expires)) throw failure('backend');
      if(started!==epoch || !verified() || uid()!==currentUid){
        if(uid()===currentUid) authCall({action:'remove',secret,binding,token}).catch(()=>{});
        return false;
      }
      try{await shared.edit('device',prior=>({uid:currentUid,token,binding,expires:result.expires,updated:Date.now(),
        seen:prior?.binding===binding?prior.seen:{}}));}
      catch(_){throw failure('storage');}
      const persisted=await safeState();
      if(persisted?.uid!==currentUid || persisted?.token!==token || persisted?.binding!==binding || persisted.expires<=Date.now()){
        authCall({action:'remove',secret,binding,token}).catch(()=>{});
        throw failure('storage');
      }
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
  async function registered(currentUid=uid()){
    if(!supported() || Notification.permission!=='granted' || !currentUid)return false;
    const state=await safeState();
    return state?.uid===currentUid && typeof state.token==='string' && !!state.binding && state.expires>Date.now();
  }
  async function status(){
    if(!supported()) return t('यह ब्राउज़र पुश सूचनाओं का समर्थन नहीं करता। Android पर Chrome में ManPower खोलें।','Push notifications are unsupported here. Open ManPower in Chrome on Android.');
    if(Notification.permission==='denied') return t('Android या ब्राउज़र सेटिंग में ManPower सूचनाओं की अनुमति दें।','Allow ManPower notifications in Android or browser settings.');
    if(!configured()) return t('सूचना कॉन्फ़िगरेशन उपलब्ध नहीं है। Admin से संपर्क करें।','Notification configuration is unavailable. Contact your Admin.');
    if(Notification.permission!=='granted') return t('इस डिवाइस पर सूचनाएँ चालू नहीं हैं।','Notifications are not enabled on this device.');
    let state;
    try{state=await shared.edit('device');}catch(_){return errorText(failure('storage'));}
    return state?.uid===uid() && typeof state.token==='string' && !!state.binding && state.expires>Date.now() ?
      t('इस डिवाइस पर चालू','Enabled on this device') : t('इस डिवाइस पर पंजीकृत नहीं','Not registered on this device');
  }
  async function enable(options){
    if(!supported()) throw failure('unsupported');
    if(!configured()) throw failure('config');
    if(!verified()) throw failure('auth');
    saveSetting('offer',uid(),true);
    document.getElementById('mp-push-offer')?.remove();
    let permission;
    try{permission=Notification.permission==='default' ? await Notification.requestPermission() : Notification.permission;}
    catch(error){throw failure(failureCode(error,'permission'));}
    if(permission!=='granted')throw failure('permission');
    try{if(await register({explicit:true,prefs:options}))return true;}
    catch(error){throw failure(error?.mpPushCode || failureCode(error));}
    throw failure('backend');
  }
  function openSettings(enableNow=false){
    if(!verified()) return;
    const currentUid=uid();
    const current=appSettings('prefs',currentUid) || {prefs:{},privacy:true};
    // Request browser permission synchronously from this user-gesture path.
    const gesture=enableNow?enable():null;
    openModal('<section class="mp-push-options"><div class="modal-title">'+t('सूचना सेटिंग','Notification settings')+
      '</div><p id="mp-push-status" role="status" aria-live="polite"></p><p>'+t('इन सेटिंग्स का असर सिर्फ इस डिवाइस पर होगा।','These preferences apply to this device.')+'</p>'+
      '<div class="mp-push-choices">'+Object.entries(prefLabels).map(([key,[hi,en]])=>
        '<label><input type="checkbox" data-mp-push-pref="'+key+'" '+((current.prefs?.[key] ?? (key.startsWith('reminder') ? current.prefs?.shift : undefined))!==false?'checked':'')+'> '+t(hi,en)+'</label>').join('')+'</div>'+
      '<fieldset class="mp-reminder-options"><legend>'+t('शिफ्ट रिमाइंडर','Shift reminders')+'</legend>'+
      '<div class="mp-reminder-row"><label for="mp-reminder-first-enabled"><input type="checkbox" id="mp-reminder-first-enabled" '+((current.prefs?.reminder1Enabled ?? current.prefs?.reminder30 ?? current.prefs?.shift)!==false?'checked':'')+'> '+t('पहला रिमाइंडर','First reminder')+'</label>'+
      '<select id="mp-reminder-first-minutes" aria-label="'+t('पहले रिमाइंडर का समय','First reminder timing')+'">'+[10,15,20,30,45,60,90,120].map(n=>'<option value="'+n+'" '+((current.prefs?.reminder1Minutes || 30)===n?'selected':'')+'>'+n+' '+t('मिनट पहले','minutes before')+'</option>').join('')+'</select></div>'+
      '<div class="mp-reminder-row"><label for="mp-reminder-second-enabled"><input type="checkbox" id="mp-reminder-second-enabled" '+((current.prefs?.reminder2Enabled ?? current.prefs?.reminder5 ?? current.prefs?.shift)!==false?'checked':'')+'> '+t('दूसरा रिमाइंडर','Second reminder')+'</label>'+
      '<select id="mp-reminder-second-minutes" aria-label="'+t('दूसरे रिमाइंडर का समय','Second reminder timing')+'">'+[1,5,10,15,20,30].map(n=>'<option value="'+n+'" '+((current.prefs?.reminder2Minutes || 5)===n?'selected':'')+'>'+n+' '+t('मिनट पहले','minutes before')+'</option>').join('')+'</select></div>'+
      '<p id="mp-reminder-preview" role="status" aria-live="polite"></p></fieldset>'+
      '<label class="mp-push-private"><input type="checkbox" id="mp-push-details" '+(current.privacy===false?'checked':'')+'> '+
      t('सूचनाओं में शिफ्ट और समय दिखाएँ','Show shift and time in notifications')+'</label><p>'+
      t('शिफ्ट, समय और रिमाइंडर के मिनट देखने के लिए यह विकल्प चुनें और पसंद सहेजें। लॉक स्क्रीन पर फ़ोन की गोपनीयता सेटिंग लागू होती है।','To see the shift, start time and reminder interval, select this option and save preferences. Your phone controls lock-screen visibility.')+'</p>'+
      '<div class="mp-push-actions"><button type="button" id="mp-push-enable">'+t('सूचनाएँ चालू करें','Enable Notifications')+
      '</button><button type="button" id="mp-push-save">'+t('पसंद सहेजें','Save preferences')+
      '</button><button type="button" id="mp-push-test" disabled>'+t('परीक्षण सूचना भेजें','Send Test Notification')+
      '</button><button type="button" id="mp-push-disable">'+t('इस डिवाइस पर बंद करें','Disable on this device')+
      '</button><button type="button" onclick="closeModal()">'+t('बंद करें','Close')+'</button></div></section>');
    const panel=document.querySelector('.mp-push-options'), label=panel.querySelector('#mp-push-status');
    const say=message=>{if(panel.isConnected) label.textContent=message;};
    const refresh=async(override)=>{
      say(override || await status());
      const ready=await registered(currentUid).catch(()=>false);
      panel.querySelector('#mp-push-enable').disabled=!supported() || !configured() || Notification.permission==='denied';
      panel.querySelector('#mp-push-test').disabled=!ready;
    };
    const run=async(button,work)=>{
      if(uid()!==currentUid || button.disabled) return;
      button.disabled=true;
      const oldText=button.textContent;
      button.setAttribute('aria-busy','true');
      button.textContent=button.id==='mp-push-enable'?
        t('सूचनाएँ चालू हो रही हैं…','Enabling notifications…'):t('कृपया प्रतीक्षा करें…','Please wait…');
      say(t('सूचना अनुमति और डिवाइस पंजीकरण की जाँच हो रही है…','Checking notification permission and device registration…'));
      let override;
      try{const result=await work();if(typeof result==='string')override=result;else if(result!==true)override=errorText(failure('backend'));}
      catch(error){override=errorText(error);}
      finally{
        button.removeAttribute('aria-busy');
        button.textContent=oldText;
        button.disabled=false;
        await refresh(override).catch(()=>{if(override)say(override);});
      }
    };
    const preview=()=>{
      const first=Number(panel.querySelector('#mp-reminder-first-minutes').value), second=Number(panel.querySelector('#mp-reminder-second-minutes').value);
      const firstOn=panel.querySelector('#mp-reminder-first-enabled').checked, secondOn=panel.querySelector('#mp-reminder-second-enabled').checked;
      const invalid=firstOn&&secondOn&&first<=second, output=panel.querySelector('#mp-reminder-preview');
      output.textContent=invalid?t('पहला रिमाइंडर दूसरे से पहले होना चाहिए।','The first reminder must occur earlier than the second.'):
        t((firstOn?'पहला: '+first+' मिनट पहले':'पहला बंद')+' · '+(secondOn?'दूसरा: '+second+' मिनट पहले':'दूसरा बंद'),
          (firstOn?'First: '+first+' minutes before':'First off')+' · '+(secondOn?'Second: '+second+' minutes before':'Second off'));
      return !invalid;
    };
    const currentPreferences=()=>{
      if(!preview()) throw failure('invalidReminderTiming');
      return {prefs:{...Object.fromEntries([...panel.querySelectorAll('[data-mp-push-pref]')]
        .map(input=>[input.dataset.mpPushPref,input.checked])),
        reminder1Enabled:panel.querySelector('#mp-reminder-first-enabled').checked,
        reminder1Minutes:Number(panel.querySelector('#mp-reminder-first-minutes').value),
        reminder2Enabled:panel.querySelector('#mp-reminder-second-enabled').checked,
        reminder2Minutes:Number(panel.querySelector('#mp-reminder-second-minutes').value)},
        privacy:!panel.querySelector('#mp-push-details').checked};
    };
    panel.querySelectorAll('#mp-reminder-first-enabled,#mp-reminder-second-enabled,#mp-reminder-first-minutes,#mp-reminder-second-minutes')
      .forEach(input=>input.addEventListener('change',preview));
    preview();
    panel.querySelector('#mp-push-enable').onclick=event=>run(event.currentTarget,()=>enable(currentPreferences()));
    panel.querySelector('#mp-push-save').onclick=event=>run(event.currentTarget,async()=>{
      const options=currentPreferences(), state=await safeState();
      if(state?.uid===currentUid && supported()&&Notification.permission==='granted'){
        if(!await register({explicit:true,prefs:options})) throw failure('backend');
      } else saveSetting('prefs',currentUid,options);
      return t('पसंद सहेजी गईं।','Preferences saved.');
    });
    panel.querySelector('#mp-push-test').onclick=event=>run(event.currentTarget,async()=>{
      const state=await safeState(),secret=await shared.edit('secret');
      if(state?.uid!==currentUid || !state.token || state.expires<=Date.now())throw failure('backend');
      let result;
      try{result=await authCall({action:'test',secret,token:state.token,binding:state.binding});}
      catch(error){throw failure(failureCode(error,'backend'));}
      return result.ok?t('परीक्षण सूचना सेवा को भेज दी गई।','Test accepted by the notification service.'):
        t('परीक्षण सूचना की पुष्टि नहीं हुई।','The test could not be confirmed.');
    });
    panel.querySelector('#mp-push-disable').onclick=event=>run(event.currentTarget,async()=>{
      saveSetting('offer',currentUid,true);await disable(currentUid);return true;
    });
    if(gesture) gesture.catch(()=>{}).finally(()=>refresh().catch(()=>{}));else void refresh();
  }  function sessionReady(){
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
