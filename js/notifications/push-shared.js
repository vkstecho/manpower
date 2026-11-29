/* Shared by the installed page and its existing service worker. */
(() => {
  'use strict';
  const routes=new Set(['home','myshift','leave','pending','inbox','handover','plans']);
  const paymentRoutes=new Set(['payment-history','subscription-details']);
  const tags=/^[a-f0-9]{32,64}$/;
  const canRoute=(route,activation)=>paymentRoutes.has(route) ?
    typeof activation==='string' && /^[a-f0-9]{64}$/.test(activation) : routes.has(route) && activation===undefined;
  function database(){
    return new Promise((resolve,reject)=>{
      const request=indexedDB.open('mp_push_state',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('state');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
  }
  async function edit(key,change) {
    const db=await database();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction('state',change?'readwrite':'readonly');
      const store=tx.objectStore('state');
      const request=store.get(key);
      let result;
      request.onsuccess=()=>{
        result=request.result;
        if(change){
          const next=change(result);
          if(next===null) store.delete(key);
          else if(next!==undefined) store.put(next,key);
        }
      };
      tx.oncomplete=()=>{db.close();resolve(result);};
      tx.onabort=tx.onerror=()=>{db.close();reject(tx.error);};
    });
  }
  async function accept(payload,now=Date.now()){
    if(payload?.mp!=='1' || !tags.test(payload.binding || '') || !tags.test(payload.event || '') ||
       !canRoute(payload.route,payload.activation) || !Number.isFinite(Number(payload.expires)) || Number(payload.expires)<=now) return false;
    let accepted=false;
    await edit('device',current=>{
      if(current?.binding!==payload.binding || Number(current.expires)<=now) return;
      const seen=Object.fromEntries(Object.entries(current.seen || {}).filter(([,until])=>Number(until)>now).slice(-79));
      if(Object.hasOwn(seen,payload.event)) return;
      seen[payload.event]=Number(payload.expires);
      accepted=true;
      return {...current,seen};
    });
    return accepted;
  }
  globalThis.MP_PUSH_SHARED=Object.freeze({canRoute,tags,edit,accept});
})();
