/* The published offer contains prices and support information, never checkout links. */
(() => {
  'use strict';
  let request, cached, fetchedAt=0;
  function load({refresh=false}={}) {
    if (request) return request;
    if(!refresh && cached && Date.now()-fetchedAt<30000) return Promise.resolve(cached);
    const base = window.MP_FIREBASE_CONFIG?.databaseURL;
    if (!base) return Promise.resolve(null);
    request = fetch(base.replace(/\/$/,'') + '/publicOffer.json', {
      credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store', signal:AbortSignal.timeout(3500)
    }).then(response => response.ok ? response.json() : null)
      .then(offer => offer && typeof offer === 'object' && !Array.isArray(offer) ? offer : null)
      .catch(() => null).then(value=>{
        cached=value;
        fetchedAt=Date.now();
        return value;
      }).finally(()=>{request=null;});
    return request;
  }
  window.MP_PUBLIC_OFFER = Object.freeze({load});
})();
