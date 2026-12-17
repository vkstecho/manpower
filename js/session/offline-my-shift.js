/* Own, server-confirmed work shifts only. This module does not restore app authority. */
(() => {
  'use strict';
  const consentKey='mp_offline_my_shift_v1', dbName='mp-offline-my-shift', store='own', record='active';
  const lifetime=24*60*60*1000, horizon=7, encoder=new TextEncoder(), decoder=new TextDecoder();
  const blocked=new Set(['O','WO','WOFF','L','LEAVE','EL','CL','SL','AB','ABS','ABSENT','CO','HLF','H','OD','GP','OFF']);
  let proof=null, staged=null, rev=0, views=0, db, chain=Promise.resolve(), timer=0, openedOffline=false, isolate, optHost;
  const t=(en,hi)=>{try{return localStorage.getItem('mp_lang')==='hi'?hi:en;}catch(_){return en;}};
  const take=k=>{try{return localStorage.getItem(k);}catch(_){return null;}};
  const hex=a=>[...a].map(x=>x.toString(16).padStart(2,'0')).join('');
  const own=(row,k)=>row&&Object.hasOwn(row,k)?row[k]:null;
  function consent(){
    try{
      const a=JSON.parse(take(consentKey));
      return /^[a-f0-9]{32}$/.test(a?.nonce)&&/^[a-f0-9]{64}$/.test(a?.binding)?a:null;
    }catch(_){return null;}
  }
  function currentContext(){
    try{
      const packed=take('mp_session');
      if(!packed||packed.length>65000) return null;
      const session=JSON.parse(decoder.decode(Uint8Array.from(atob(packed),c=>c.charCodeAt(0))));
      const uid=take('mp_device_uid'), phone=take('mp_device_phone'), id=take('mp_device_id');
      const deviceVerifiedAt=+take('mp_device_verified_at');
      const now=Date.now();
      if(!uid||uid!==session.authUid||typeof session.empObjId!=='string'||!session.empObjId||
         ['undefined','null'].includes(session.empObjId)||!session.companyId||!id||!phone||phone!==session.mobile||
         !['manager','member','worker'].includes(session.role)||!session.rosterLinked||session.status!=='approved'||
         session.pendingApproval||session.joinRequestPending||session.individual||session.forceFreshLogin||
         !Number.isSafeInteger(deviceVerifiedAt)||deviceVerifiedAt<1||deviceVerifiedAt>now||
         take('mp_int_ok')!=='1'||window._mpLoggingOut) return null;
      const auth=window._fbAuth?.currentUser;
      if(auth && (auth.uid!==uid||auth.phoneNumber!==phone||auth.isAnonymous))return null;
      return {uid,phone,id,employee:session.empObjId,company:session.companyId,role:session.role,deviceVerifiedAt};
    }catch(_){return null;}
  }
  const contextEqual=(a,b)=>!!a&&!!b&&['uid','phone','id','employee','company','role'].every(k=>a[k]===b[k]);
  const digest=async o=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(JSON.stringify([
    o.uid,o.id,o.employee,o.company,o.role
  ])))));
  const proofMatches=(ctx,p=proof)=>contextEqual(ctx,p)&&!!window._fbAuth?.currentUser&&navigator.onLine!==false;
  function storage(){
    if(db)return db;
    db=new Promise((resolve,reject)=>{
      const request=indexedDB.open(dbName,1);
      request.onupgradeneeded=()=>request.result.createObjectStore(store);
      request.onsuccess=()=>{request.result.onversionchange=()=>{request.result.close();db=null;};resolve(request.result);};
      request.onerror=request.onblocked=()=>reject(request.error||new Error('Offline storage unavailable'));
    }).catch(e=>{db=null;throw e;});
    return db;
  }
  async function transact(mode,action){
    const ready=await storage();
    return new Promise((resolve,reject)=>{
      const tx=ready.transaction(store,mode), req=action(tx.objectStore(store));
      tx.oncomplete=()=>resolve(req.result);
      tx.onabort=tx.onerror=()=>reject(tx.error||new Error('Offline storage unavailable'));
    });
  }
  function serial(job){
    const p=chain.catch(()=>{}).then(job);
    chain=p.catch(()=>{});
    return p;
  }
  const removeSnapshot=()=>serial(()=>transact('readwrite',s=>s.delete(record))).catch(()=>{});
  function clearCopy(keepStage=false){
    rev++;if(keepStage!==true)staged=null;
    try{localStorage.removeItem(consentKey);}catch(_){}
    const panel=document.getElementById('mp-offline-my-shift');
    if(panel){panel.querySelector('ol')?.remove();void showOffline();}
    void removeSnapshot();
  }
  function invalidate(){proof=null;optHost?.section.remove();optHost=null;clearCopy();}
  function verified({uid,phone,employee,company,role}={}){
    if(proof&&(proof.uid!==uid||proof.employee!==employee||proof.company!==company||proof.role!==role))invalidate();
    const ctx=currentContext();
    if(!ctx||navigator.onLine===false||ctx.uid!==uid||ctx.phone!==phone||ctx.employee!==employee||
       ctx.company!==company||ctx.role!==role||window._fbAuth?.currentUser?.uid!==uid){
      if(consent()&&ctx && (ctx.uid!==uid||ctx.employee!==employee||ctx.company!==company||ctx.role!==role))invalidate();
      return;
    }
    proof=ctx; staged=null;
    const old=consent();
    if(old)void digest(ctx).then(binding=>{
      if(old.binding!==binding&&consent()?.nonce===old.nonce)clearCopy();
    }).catch(invalidate);
  }
  function iso(day){
    return String(day.getFullYear()).padStart(4,'0')+'-'+String(day.getMonth()+1).padStart(2,'0')+'-'+String(day.getDate()).padStart(2,'0');
  }
  function safeCode(value){
    if(typeof value!=='string'&&typeof value!=='number')return '';
    const text=String(value).trim().toUpperCase();
    return /^[A-Z][A-Z0-9]{0,5}$/.test(text)&&!blocked.has(text)?text:'';
  }
  function project(schedules, overrides, leaves, id, allowed){
    const day=new Date();day.setHours(12,0,0,0);
    const ownLeaves=Object.values(leaves||{}).filter(row=>{
      const target=row?.empObjId||row?.employeeId||row?.empId;
      return target===id && row?.status==='approved' && /^\d{4}-\d\d-\d\d$/.test(row.from||'') && /^\d{4}-\d\d-\d\d$/.test(row.to||'');
    });
    const data=[];
    for(let i=0;i<horizon;i++,day.setDate(day.getDate()+1)){
      const date=iso(day), month=own(schedules,date.slice(0,7).replace('-','_'));
      const row=own(month,id);
      const override=own(overrides,id+'_'+date);
      if((override==null||override==='')&&ownLeaves.some(x=>x.from<=date&&x.to>=date))continue;
      const v=override!=null&&override!==''?override:own(row,day.getDate()-1);
      const code=safeCode(v);
      if(code&&allowed.has(code))data.push({date,code});
    }
    return data;
  }
  const defaultCodes=['A','A2','B','B3','C','D','N','G'];
  function capture(uid,{employee,status,schedules,overrides,leaves,codes}={}){
    const ctx=currentContext();
    if(!proofMatches(ctx)||ctx.uid!==uid||ctx.employee!==employee)return;
    if(/^(resigned|left|left_team|removed|revoked|inactive|rejected)$/i.test(status||'')){invalidate();return;}
    const allowed=new Set([...defaultCodes,...(Array.isArray(codes)?codes:[])].map(safeCode).filter(Boolean));
    staged={at:Date.now(),rows:project(schedules,overrides,leaves,employee,allowed)};
    if(consent())void persist();
  }
  function persist(){
    const source=staged, p=proof, generation=rev;
    if(!source||!p)return Promise.resolve(false);
    return serial(async()=>{
      const ctx=currentContext(), grant=consent();
      if(generation!==rev||!grant||!proofMatches(ctx,p)||Date.now()-source.at>=lifetime) return false;
      const binding=await digest(ctx);
      if(binding!==grant.binding)return false;
      const old=await transact('readonly',s=>s.get(record));
      if(old?.nonce===grant.nonce&&old.at>source.at)return false;
      const key=old?.nonce===grant.nonce&&old.key ?old.key:await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']);
      const iv=crypto.getRandomValues(new Uint8Array(12));
      const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:encoder.encode(binding+grant.nonce)},
        key,encoder.encode(JSON.stringify(source)));
      if(generation!==rev||consent()?.nonce!==grant.nonce||!proofMatches(currentContext(),p))return false;
      await transact('readwrite',s=>s.put({v:1,nonce:grant.nonce,at:source.at,iv,key,ciphertext},record));
      return true;
    }).catch(()=>false);
  }
  function elem(tag,body,attrs={}){
    const e=document.createElement(tag);
    if(body)e.textContent=body;
    Object.entries(attrs).forEach(([k,v])=>e.setAttribute(k,v));
    return e;
  }
  function mount(container){
    const ctx=currentContext();
    if(!container||!proofMatches(ctx)||document.getElementById('mainContent')?.style.display!=='block'){
      optHost?.section.remove();optHost=null;return;
    }
    if(optHost?.section.isConnected&&contextEqual(ctx,optHost.ctx)){optHost.syncButton();return;}
    optHost?.section.remove();
    const section=elem('section','',{class:'mp-offshift-opt'});
    const note=elem('p',t('Keep your next 7 days of saved work shifts on this device for 24 hours. Anyone using this unlocked browser profile could see them. Do not enable on a shared device.',
      'इस डिवाइस पर अपनी अगली 7 दिनों की सहेजी गई कार्य शिफ्ट 24 घंटे के लिए रखें। इस अनलॉक ब्राउज़र प्रोफ़ाइल का उपयोग करने वाला इन्हें देख सकता है। साझा डिवाइस पर चालू न करें।'));
    const button=elem('button','',{type:'button',id:'mp-offshift-consent'});
    const status=elem('p','',{class:'mp-offshift-opt-status',role:'status'});
    const syncButton=()=>{
      const enabled=!!consent();
      button.textContent=enabled?t('Remove offline copy','ऑफ़लाइन कॉपी हटाएँ'):t('Save My Shift on this private device','मेरे निजी डिवाइस पर मेरी शिफ्ट सहेजें');
      button.setAttribute('aria-pressed',String(enabled));
    };
    syncButton();
    button.onclick=async()=>{
      if(consent()){
        clearCopy(true); // Already downloaded projection stays in memory, not on disk.
        status.textContent=t('Offline copy removed.','ऑफ़लाइन कॉपी हटा दी गई।');
        syncButton();return;
      }
      const local=currentContext(), generation=rev, editingProof=proof;
      if(!proofMatches(local,editingProof)||!staged||typeof crypto?.subtle?.digest!=='function'){
        status.textContent=t('Connect and reload My Shift before saving an offline copy.','ऑफ़लाइन कॉपी सहेजने से पहले कनेक्ट करें और मेरी शिफ्ट फिर खोलें।');
        return;
      }
      button.disabled=true;
      try{
        const binding=await digest(local);
        if(generation!==rev||!proofMatches(currentContext(),editingProof))return;
        const nonce=hex(crypto.getRandomValues(new Uint8Array(16)));
        localStorage.setItem(consentKey,JSON.stringify({binding,nonce}));
        if(!await persist()){
          clearCopy();
          status.textContent=t('Offline copy could not be saved.','ऑफ़लाइन कॉपी सहेजी नहीं जा सकी।');
        }else status.textContent=t('Your offline copy is saved on this device.','ऑफ़लाइन कॉपी इस डिवाइस पर सहेजी गई।');
      }catch(_){
        clearCopy();
        status.textContent=t('Offline copy could not be saved.','ऑफ़लाइन कॉपी सहेजी नहीं जा सकी।');
      }finally{button.disabled=false;syncButton();}
    };
    section.append(note,button,status);
    // My Shift replaces its content during roster/month refreshes. Keep this control stable
    // so a pointer action or consent feedback cannot be lost halfway through a render.
    container.after(section);
    optHost={section,ctx,syncButton};
  }
  async function findCopy(){
    const generation=rev, ctx=currentContext(), grant=consent();
    if(!ctx||!grant)return {status:'none'};
    try{
      if(window._fbReady===true&&window._fbAuthStateReady) {
        const ready=await Promise.race([
          Promise.resolve(window._fbAuthStateReady()).then(()=>true),
          new Promise(resolve=>setTimeout(()=>resolve(false),600))
        ]);
        if(!ready||!window._fbAuth?.currentUser||!contextEqual(ctx,currentContext()))return {status:'none'};
      }
      const binding=await digest(ctx);
      if(binding!==grant.binding)return {status:'none'};
      if(!await caches.match('/integrity-token',{cacheName:'mp-integrity'}))return {status:'none'};
      const data=await transact('readonly',s=>s.get(record));
      if(!data||data.v!==1||data.nonce!==grant.nonce||!Number.isSafeInteger(data.at)||data.at<1)
        return {status:'none'};
      if(data.at>Date.now()||Date.now()-data.at>=lifetime){
        // Keep a non-personal expiry marker, but remove ciphertext and its local key.
        void serial(async()=>{
          const current=await transact('readonly',s=>s.get(record));
          if(current?.nonce===data.nonce&&current.at===data.at&&!current.expired&&consent()?.nonce===data.nonce)
            await transact('readwrite',s=>s.put({v:1,nonce:data.nonce,at:data.at,expired:true},record));
        }).catch(()=>{});
        return {status:'expired'};
      }
      if(ctx.deviceVerifiedAt>data.at)return {status:'none'};
      if(data.expired)return {status:'expired'};
      const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:data.iv,additionalData:encoder.encode(binding+grant.nonce)},
        data.key,data.ciphertext);
      const snapshot=JSON.parse(decoder.decode(plain));
      if(snapshot.at!==data.at||!Array.isArray(snapshot.rows)||snapshot.rows.length>horizon||
         generation!==rev||navigator.onLine!==false||!contextEqual(ctx,currentContext())||consent()?.nonce!==grant.nonce)
        return {status:'none'};
      const first=iso(new Date(snapshot.at));
      const lastDay=new Date(snapshot.at);lastDay.setDate(lastDay.getDate()+horizon-1);
      const last=iso(lastDay);
      const today=iso(new Date());
      const rows=snapshot.rows.filter(r=>r&&/^\d{4}-\d\d-\d\d$/.test(r.date)&&r.date>=first&&r.date<=last&&r.date>=today&&
        typeof r.code==='string'&&safeCode(r.code)===r.code);
      return {status:'ready',at:data.at,rows};
    }catch(_){return {status:'none'};}
  }
  async function showOffline(){
    if(navigator.onLine!==false||!document.body||document.getElementById('mainContent')?.style.display==='block')return false;
    openedOffline=true;
    const epoch=++views;
    clearTimeout(timer);
    let screen=document.getElementById('mp-offline-my-shift');
    if(!screen){
      screen=elem('section','',{id:'mp-offline-my-shift','aria-labelledby':'mp-offshift-title'});
      document.body.append(screen);
    }
    const isolateRoots=()=>{
      for(const e of document.body.children)if(e!==screen && !e.matches('script,style,link,template,noscript'))e.inert=true;
    };
    isolateRoots();
    if(!isolate){
      isolate=new MutationObserver(isolateRoots);
      isolate.observe(document.body,{childList:true});
    }
    const content=elem('div','',{class:'mp-offshift-card'});
    const heading=elem('h1',t('My Shift offline','मेरी ऑफ़लाइन शिफ्ट'),{id:'mp-offshift-title',tabindex:'-1'});
    content.append(heading,elem('p',t('Offline · View only','ऑफ़लाइन · केवल देखें'),{class:'mp-offshift-state'}),
      elem('p',t('Checking this device…','इस डिवाइस की जाँच हो रही है…'),{class:'mp-offshift-message',role:'status'}));
    screen.replaceChildren(content);
    heading.focus({preventScroll:true});
    const result=await findCopy();
    if(epoch!==views||navigator.onLine!==false||!screen.isConnected)return false;
    const msg=content.querySelector('.mp-offshift-message');
    if(result.status==='ready'){
      const locale=t('en-IN','hi-IN');
      const synced=new Date(result.at).toLocaleString(locale);
      msg.textContent=t('Last synced: ','अंतिम सिंक: ')+synced+'. '+t('Shifts may have changed. Reconnect for the latest schedule.',
        'शिफ्ट बदल सकती हैं। नई अनुसूची के लिए फिर से कनेक्ट करें।');
      if(result.rows.length){
        const list=elem('ol','',{class:'mp-offshift-rows'});
        for(const row of result.rows){
          const date=new Date(row.date+'T12:00:00');
          const item=elem('li');
          item.append(elem('time',date.toLocaleDateString(locale,
            {weekday:'short',month:'short',day:'numeric'}),{datetime:row.date}),elem('strong',row.code));
          list.append(item);
        }
        content.append(list);
      }else content.append(elem('p',t('No saved work shifts are available in this copy.','इस कॉपी में कोई सहेजी हुई कार्य शिफ्ट उपलब्ध नहीं है।')));
      timer=setTimeout(()=>void showOffline(),Math.max(1,result.at+lifetime-Date.now()));
    }else msg.textContent=result.status==='expired'
      ?t('This offline copy expired. Reconnect to refresh your shifts.','इस ऑफ़लाइन कॉपी की अवधि समाप्त हो गई है। शिफ्ट अपडेट करने के लिए फिर से कनेक्ट करें।')
      :t('No offline copy is available on this device. Reconnect, open My Shift and save a copy on a private device.',
        'इस डिवाइस पर ऑफ़लाइन कॉपी उपलब्ध नहीं है। फिर से कनेक्ट करें, मेरी शिफ्ट खोलें और अपने निजी डिवाइस पर कॉपी सहेजें।');
    const retry=elem('button',t('Check connection','कनेक्शन जाँचें'),{type:'button'});
    retry.onclick=()=>{if(navigator.onLine!==false)location.reload();else{
      const note=t('Still offline.','अभी भी ऑफ़लाइन है।');
      if(!msg.textContent.endsWith(note))msg.textContent+=' '+note;
    }};
    content.append(retry);
    if(consent()){
      const remove=elem('button',t('Remove offline copy','ऑफ़लाइन कॉपी हटाएँ'),{type:'button',class:'mp-offshift-remove'});
      remove.onclick=clearCopy;
      content.append(remove);
    }
    return true;
  }
  function reconnect(){
    if(!openedOffline)return;
    openedOffline=false;views++;clearTimeout(timer);
    const screen=document.getElementById('mp-offline-my-shift');
    screen?.replaceChildren(elem('p',t('Reconnecting and verifying your session…','फिर से कनेक्ट करके आपका सत्र सत्यापित किया जा रहा है…'),
      {class:'mp-offshift-card',role:'status'}));
    // Normal startup must remotely verify identity; this module never calls launchApp.
    location.reload();
  }
  document.addEventListener('mp-firebase-auth',event=>{
    const ctx=currentContext();
    const old=take('mp_session');
    // Inspect only the account id from the already existing session proof, never SDK tokens.
    let prior=null;
    try{prior=JSON.parse(decoder.decode(Uint8Array.from(atob(old),c=>c.charCodeAt(0)))).authUid;}catch(_){}
    if((proof?.uid&&event.detail?.uid!==proof.uid)||(consent()&&(!ctx||!prior||event.detail?.uid!==prior)))invalidate();
  });
  document.addEventListener('mp-firebase-revoked',event=>{
    if(event.detail?.uid&&(event.detail.uid===proof?.uid||event.detail.uid===take('mp_device_uid')))invalidate();
  });
  addEventListener('storage',event=>{
    if(![consentKey,'mp_device_uid','mp_session','mp_int_ok','mp_device_id',null].includes(event.key))return;
    if(!consent()||!currentContext()){
      const screen=document.getElementById('mp-offline-my-shift');
      screen?.querySelector('ol')?.remove();
    }
    if(openedOffline)void showOffline();
  });
  addEventListener('offline',showOffline);
  addEventListener('online',reconnect);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&openedOffline)void showOffline();});
  window.MP_OFFLINE_MY_SHIFT=Object.freeze({verified,capture,mount,invalidate});
  if(document.body)void showOffline();
  else document.addEventListener('DOMContentLoaded',showOffline,{once:true});
})();
