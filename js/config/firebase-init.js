
  import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
  import { getDatabase, connectDatabaseEmulator, ref, set, get, onValue, push, update, remove, runTransaction } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
  import { getAuth, connectAuthEmulator, signInWithCustomToken, signInAnonymously, signOut, onAuthStateChanged, signInWithPhoneNumber, RecaptchaVerifier } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
  import { getFunctions, connectFunctionsEmulator, httpsCallable } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-functions.js";

  // Local, opt-in startup diagnostics on this protected branch only. No telemetry.
  const startupDebug = location.hostname === 'manpower-git-review-r64-startup-rollover-vkstechos-projects.vercel.app' &&
    new URLSearchParams(location.search).get('startupTrace') === '1';
  const trace= startupDebug ? [] : null;
  let traceDone=false;
  const time=()=>Math.round(performance.now());
  const record=(label,meta={})=>{
    if(trace && !traceDone && trace.length<35)trace.push({label,at:time(),...meta});
  };
  if(trace){
    record('firebase_module');
    const observer=new MutationObserver(()=>{
      const entry = document.querySelector('#tab-home.on #mpDailyCoverageTitle');
      const nav = document.querySelector('#pc-nb-schedule,#nb-schedule');
      if(!entry?.getClientRects().length || !nav || traceDone)return;
      record('home_populated');
      traceDone=true;
      observer.disconnect();
      const panel=document.createElement('details');
      panel.id='mp-startup-diagnostic';
      const label=document.createElement('summary');
      label.textContent='Startup timing (this browser only)';
      const content=document.createElement('pre');
      content.textContent=JSON.stringify(trace,null,2);
      panel.append(label,content);
      panel.style.cssText='position:fixed;right:8px;bottom:8px;max-width:94vw;max-height:70vh;overflow:auto;z-index:9999;padding:8px;background:white;color:#111;border:1px solid #aaa';
      document.body.append(panel);
    });
    observer.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['class','style']});
    setTimeout(()=>observer.disconnect(),20000);
  }

  const firebaseConfig = window.MP_FIREBASE_CONFIG;

  try{
    if (!firebaseConfig) throw new Error("Firebase configuration required");
    const app = initializeApp(firebaseConfig);
    // Optional App Check (enable in Firebase Console + set window.MP_APPCHECK_SITE_KEY before this script)
    try {
      if (typeof window !== 'undefined' && window.MP_APPCHECK_SITE_KEY) {
        const { initializeAppCheck, ReCaptchaV3Provider } = await import(
          'https://www.gstatic.com/firebasejs/10.12.0/firebase-app-check.js'
        );
        initializeAppCheck(app, {
          provider: new ReCaptchaV3Provider(window.MP_APPCHECK_SITE_KEY),
          isTokenAutoRefreshEnabled: true
        });
        console.info('[fb] App Check enabled');
      }
    } catch (acErr) {
      console.warn('[fb] App Check skipped', acErr && acErr.message);
    }
    const db  = getDatabase(app);
    const auth = getAuth(app);
    const functions = getFunctions(app,'us-central1');
    const regionalNames = new Set(['saveShiftBatch','readRosterData','writeEmployee',
      'getMyCommercialEntitlement','getMyRosterIdentity','getMyOwnedProfiles','getScheduleMonthMeta','managePushDevice']);
    const regions = new Map([['us-central1',functions]]);
  const callableRegion = name => ['manageRazorpayCheckout','listCommercialPayments','activateVerifiedManualPayment','removeManagerAccount','removeAdminMemberAccount','removeTeamMembers','adminGetManagerEntitlement','adminSetManagerEntitlement'].includes(name)?'asia-southeast1':regionalNames.has(name) &&
      (window.MP_CALLABLE_REGIONS?.[name]==='asia-southeast1' ||
       (window.MP_CALLABLE_REGIONS?.[name]!=='us-central1' && window.MP_CALLABLE_REGIONS?.default==='asia-southeast1')) ? 'asia-southeast1' : 'us-central1';
    function functionsFor(region) {
      if (!regions.has(region)) {
        const client=getFunctions(app,region);
        if (window.MP_FIREBASE_EMULATORS === true) connectFunctionsEmulator(client,'127.0.0.1',5001);
        regions.set(region,client);
      }
      return regions.get(region);
    }
    if (window.MP_FIREBASE_EMULATORS === true) {
      if (!['localhost', '127.0.0.1'].includes(location.hostname) || firebaseConfig.projectId !== 'demo-manpower-612') {
        throw new Error('Use demo-manpower-612 from localhost for Firebase emulators');
      }
      connectDatabaseEmulator(db, '127.0.0.1', 9000);
      connectAuthEmulator(auth, 'http://127.0.0.1:9099');
      connectFunctionsEmulator(functions, '127.0.0.1', 5001);
    }
    // Firebase's default persistence restores IndexedDB before falling back to browser storage.
    const authReady = auth.authStateReady();
    if(trace) { record("auth_wait"); void authReady.then(()=>record("auth_restored"),()=>record("auth_failed")); }
    window._fbAuthStateReady = () => authReady;
    const verifiedUser = () => {
      const user = auth.currentUser;
      return user && !user.isAnonymous && user.uid ? user : null;
    };
    onAuthStateChanged(auth, user => {
      if (user && !user.isAnonymous && user.phoneNumber) {
        try {
          localStorage.setItem('mp_device_phone', user.phoneNumber);
          localStorage.setItem('mp_device_uid', user.uid);
        } catch (error) {}
      }
      document.dispatchEvent(new CustomEvent('mp-firebase-auth', {detail:{uid:verifiedUser()?.uid || null}}));
    });

    const requestCollections = new Set(['loginRequests','regRequests','deviceChangeRequests','learnRequests','resignations','teamTransferRequests']);
    const scoped = new Set(['employees','overrides','schedules','leaves','shiftCellMeta','shiftHistory','shiftChangeRequests',
      'reports','leftEmployees','deviceApprovals','mobileUsers','todos','settings',...requestCollections,
      'checklistCompletions','trainingCompletions','shiftHandovers']);
    const snapshot = value => ({exists:() => value != null &&
      (typeof value !== 'object' || Object.keys(value).length > 0), val:() => value});
    const reads = new Map();
    const pollers = new Set();
    const seeds = new Map();
    let queued = [];
    let flushPending = false;
    let pollTimer;

    async function flushReads() {
      flushPending = false;
      const entries = queued;
      queued = [];
      for (let start = 0; start < entries.length; start += 16) {
        await readGroup(entries.slice(start,start+16));
      }
    }
    async function readGroup(group) {
        try {
          if (!group.every(entry => entry.uid === auth.currentUser?.uid)) throw new Error('Firebase account changed');
          const paths = group.map(entry => entry.path);
          const result = await window._fbCall('readRosterData', paths.length === 1 ? {path:paths[0]} : {paths});
          const values = paths.length === 1 ? [result?.value] : result?.values;
          if (!values || values.length !== paths.length || values.some(value => value === undefined)) {
            throw new Error('Incomplete roster response');
          }
          group.forEach((entry,index) => entry.resolve(snapshot(values[index])));
        } catch (error) {
          if (group.length > 1 && error.code === 'functions/resource-exhausted') {
            const middle = Math.ceil(group.length/2);
            await readGroup(group.slice(0,middle));
            await readGroup(group.slice(middle));
            return;
          }
          group.forEach(entry => entry.reject(error));
        }
    }
    function rosterRead(uid,path) {
      const key = JSON.stringify([uid,path]);
      const current = reads.get(key);
      if (current) return current;
      const promise = new Promise((resolve,reject) => queued.push({uid,path,resolve,reject}));
      reads.set(key,promise);
      const remove = () => reads.delete(key);
      promise.then(remove,remove);
      if (!flushPending) {
        flushPending = true;
        queueMicrotask(flushReads);
      }
      return promise;
    }
    async function poll(entry) {
      if (entry.running || document.hidden || auth.currentUser?.uid !== entry.uid) return;
      entry.running = true;
      const revision = entry.revision;
      try {
        const value = await rosterRead(entry.uid,entry.path);
        if (!pollers.has(entry) || auth.currentUser?.uid !== entry.uid || revision !== entry.revision) return;
        const expected = entry.confirmedOverrides;
        entry.confirmedOverrides = null;
        const actual = value.val() || {};
        const alreadyRendered = expected && Object.keys(expected).length === Object.keys(actual).length &&
          Object.keys(expected).every(key=>Object.hasOwn(actual,key) && actual[key] === expected[key]);
        const serialized = JSON.stringify(value.val());
        if (serialized !== entry.previous || (expected && !alreadyRendered)) {
          entry.previous = serialized;
          if (!alreadyRendered) entry.callback(value);
        }
      } catch (error) {
        // A failed poll must never replace an authorized roster with an empty dataset.
        console.warn('[roster polling]',error.code || error.message);
      } finally { entry.running = false; }
    }
    function refreshPollers(branches) {
      if (document.hidden) return;
      for (const entry of pollers) {
        if (!Array.isArray(branches) || branches.includes(entry.path[0])) void poll(entry);
      }
    }
    function watchRoster(uid,path,callback) {
      const key = JSON.stringify([uid,path]);
      const seed = seeds.get(key);
      seeds.delete(key);
      const entry = {uid,path,callback,previous:seed?.value,revision:0};
      pollers.add(entry);
      if (!seed || Date.now()-seed.at > 5000) void poll(entry);
      if (!pollTimer) pollTimer = setInterval(refreshPollers,15000);
      return () => {
        pollers.delete(entry);
        if (!pollers.size) {
          clearInterval(pollTimer);
          pollTimer = undefined;
        }
      };
    }
    window._fbRefreshRoster = refreshPollers;
    window._fbNoteConfirmedShiftOverrides = renderedOverrides => {
      const uid = verifiedUser()?.uid;
      for (const entry of pollers) {
        if (entry.uid !== uid || entry.path[0] !== 'overrides') continue;
        entry.revision++;
        if (entry.path.length === 1) entry.confirmedOverrides = {...renderedOverrides};
      }
    };
    window._fbSeedRosterListeners = data => {
      const uid = verifiedUser()?.uid;
      seeds.clear();
      if (uid) for (const [path,value] of Object.entries(data)) {
        seeds.set(JSON.stringify([uid,path.split('/')]),{value:JSON.stringify(value),at:Date.now()});
      }
    };

    // ── SECURITY: Keep Firebase refs in a closure, NOT on window ──
    const _fbStore = { db, ref, set, get, onValue, push, update, remove, runTransaction };
    window._fbSaveOwnedDiary=async (branch,uid,key,expected,value)=>{
      await authReady;
      if (!['workDiary','workNotes'].includes(branch) || uid!==verifiedUser()?.uid ||
          !/^[A-Za-z0-9_-]{1,80}$/.test(key)) throw Error('Verified document owner required');
      const target=ref(db,branch+'/'+uid+'/'+key);
      let unsubscribe=()=>{};
      try {
        await new Promise((resolve,reject)=>{unsubscribe=onValue(target,resolve,reject);});
        const result=await runTransaction(target,current=>{
          if(uid!==verifiedUser()?.uid || (current?.updatedAt || '')!==expected) return;
          return value;
        },{applyLocally:false});
        return result.committed && uid===verifiedUser()?.uid;
      } finally {unsubscribe();}
    };

    // These two fixed writes are also checked by the existing Admin Rules.
    window._fbPublishCommercial = async ({commercial,enabled,activationMode,trialDays,offer,videos})=>{
      await authReady;
      const catalogue=window.MP_CATALOG;
      if(!verifiedUser() || !catalogue?.read(commercial) || !catalogue.validTrialDays(trialDays) ||
          catalogue.publishedTrialDays(offer)!==trialDays) throw Error('A valid trial and offer from the same publication are required');
      return update(ref(db),{
        'settings/payment/commercial':commercial,'settings/payment/enabled':enabled,
        ...(activationMode && {'settings/payment/activationMode':activationMode}),
        'settings/appLicense/freeTrialDays':trialDays,'settings/landingVideos':videos,publicOffer:offer
      });
    };
    window._fbActivateVerifiedPayment = async (digest,receipt)=>{
      await authReady;
      if (!/^[a-f0-9]{64}$/.test(digest) || !/^[A-Za-z0-9_-]{1,128}$/.test(receipt?.accountUid || '') ||
          receipt.verifiedBy!==verifiedUser()?.uid || receipt.verificationConfirmed!==true ||
          receipt.verificationMethod!=='razorpay_dashboard' || typeof window._fbCall!=='function') {
        throw Error('Admin payment verification is required');
      }
      // Subscription and receipt writes must be authorized and deduplicated on
      // the server; client RTDB multi-path writes cannot provide that guarantee.
      return window._fbCall('activateVerifiedManualPayment',{...receipt,digest});
    };

    window._fbSaveShiftSettings = async (key,patch,create,expectedUid)=>{
      await authReady;
      if (verifiedUser()?.uid!==expectedUid || !/^(?:mgruid_|company_)[^.#$\[\]/]{1,160}$/.test(key)) {
        throw Error('Verified Manager or administrator required');
      }
      const target=ref(db,'shiftConfigs/'+key);
      if (!create) {await update(target,patch);return;}
      // A missing permanent record may display legacy values. Materialize those
      // only if another device has not already created the permanent record.
      const result=await runTransaction(target,value=>
        verifiedUser()?.uid===expectedUid && value===null ? patch : undefined,undefined,false);
      if(!result.committed) throw Error('Settings changed on another device. Reopen and try again.');
    };

    window._fbAccess = async function(op, path, val){
      await authReady;
      const parts = path.split('/').filter(Boolean);
      const user = verifiedUser();
      if (scoped.has(parts[0]) && (op === 'get' || op === 'onValue')) {
        const uid = user?.uid;
        if (!uid) {
          if (op === 'get') return snapshot(null);
          return () => {};
        }
        return op === 'get' ? rosterRead(uid,parts) : watchRoster(uid,parts,val);
      }
      if (!user && op !== 'get' && op !== 'onValue' &&
          !(auth.currentUser?.isAnonymous && requestCollections.has(parts[0]))) {
        throw new Error('Verified account required');
      }
      if (parts[0] === 'employees') {
        if (op === 'set' || op === 'update') {
          await window._fbCall('writeEmployee', {path: parts.slice(1), value: val, patch: op === 'update'});
          return;
        }
        throw new Error('Employee history must be retained. Update the employee status instead.');
      }
      if(path === 'overrides' && op === 'update'){
        await window._fbCall('saveShiftBatch',{updates:val}); return;
      }
      if (requestCollections.has(parts[0]) && op === 'push') {
        val = {...val, createdByUid:auth.currentUser?.uid || null};
      }
      if (parts[0] === 'todos' && (op === 'push' || (op === 'set' && parts.length === 2))) {
        val = {...val, createdByUid:val?.createdByUid || auth.currentUser?.uid || null};
      }
      if (parts[0] === 'reports' && (op === 'push' || (op === 'set' && parts.length === 2))) {
        val = {...val, submittedByUid: auth.currentUser?.uid || null};
      }
      const r = ref(db, path);
      switch(op){
        case 'get': return get(r);
        case 'set': return set(r, val);
        case 'push': return push(r, val);
        case 'update': return update(r, val);
        case 'remove': return remove(r);
        case 'onValue': return onValue(r, val);
        default: return Promise.reject(new Error('Invalid op'));
      }
    };
    // ── Firebase Auth exposed for login/logout ──
    window._fbAuth = auth;
    window._fbRecaptchaVerifierClass = RecaptchaVerifier;
    window._fbSignInWithPhoneNumber = signInWithPhoneNumber;
    window._fbSignInWithToken = (token) => signInWithCustomToken(auth, token);
    window._fbSignInAnon = async () => {
      await authReady;
      if (auth.currentUser) return auth.currentUser;
      // Only an explicit legacy public registration flow can request anonymous auth.
      if (localStorage.getItem('mp_device_uid') || localStorage.getItem('mp_session')) return null;
      return signInAnonymously(auth);
    };
    window._fbSignOut = () => signOut(auth);
    // ── Phone OTP Auth ──
    window._fbSendOTP = async function(phoneNumber){
      try{
        await authReady;
        const result = await window._fbSendPhoneOtp(phoneNumber, 'recaptcha-container', '_fbRecaptcha');
        window._fbConfirmOTP = code => result.confirm(code);
        return { success: true };
      }catch(e){
        return { success: false, error: e.message, code: e.code };
      }
    };
    // ── Cloud Functions exposed for secure server calls ──
    window._fbFunctions = functions;
    const callables = new Map();
    const longRunningCallables=new Set(['registerManagerCompany','registerIndependent','provisionManagerCompany','removeManagerAccount',
      'removeAdminMemberAccount','removeTeamMembers']);
    window._fbCall = async (name,data) => {
      await authReady;
      const uid = auth.currentUser?.uid;
      const region = callableRegion(name);
      const key = region+'/'+name;
      const timeout=longRunningCallables.has(name)?115000:['writeEmployee','saveShiftBatch'].includes(name)?25000:undefined;
      if (!callables.has(key)) callables.set(key,httpsCallable(functionsFor(region),name,
        timeout ? {timeout} : undefined));
      const track=trace && !traceDone && ['getMyRosterIdentity','readRosterData','getMyCommercialEntitlement'].includes(name);
      const start=track?time():0;
      const paths=track&&name==='readRosterData'?(data?.paths ?? (data?.path?[data.path]:[])):[];
      const scopedSchedule=paths.find(path=>path[0]==='schedules');
      const info=track?{region,paths:paths.length,schedules:scopedSchedule?(scopedSchedule.length===1?'root':'month'):'none'}:null;
      if(track)record(name+'_start',info);
      try {
        const result = await callables.get(key)(data || {});
        if (uid !== auth.currentUser?.uid) throw new Error('Firebase account changed');
        if(track)record(name+'_end',{...info,ms:time()-start,status:'ok'});
        return result.data;
      } catch (error) {
        if(track)record(name+'_end',{...info,ms:time()-start,status:['functions/resource-exhausted','functions/permission-denied','functions/invalid-argument','functions/unavailable','functions/deadline-exceeded','functions/unimplemented'].includes(error?.code)?error.code:'other_failure'});
        if (uid && uid === auth.currentUser?.uid && error.code === 'functions/permission-denied' &&
            /session is locked or expired/i.test(error.message || '')) {
          document.dispatchEvent(new CustomEvent('mp-firebase-revoked',{detail:{uid}}));
        }
        throw error;
      }
    };
    window._fbReady = true;
    window._fbUploadSelfie = async (image,path) => {
      try { return (await window._fbCall('putPrivateMedia',{image,path})).reference; }
      catch (error) { console.warn('[Private media]',error.code); return null; }
    };
  }catch(e){ console.error('Firebase init error:',e); }

  const fireEvent = ()=>{ try{ document.dispatchEvent(new Event('firebase-ready')); }catch(e){} };
  if(document.readyState === 'loading'){
    document.addEventListener('DOMContentLoaded', fireEvent);
  } else {
    setTimeout(fireEvent, 50);
  }
