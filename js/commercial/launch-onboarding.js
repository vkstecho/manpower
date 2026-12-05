/* First-use guidance. The existing signup, import and join flows keep their own permissions. */
(() => {
  'use strict';
  const key='mp_first_setup';

  function readState() {
    try {return JSON.parse(localStorage.getItem(key) || '{}') || {};} catch (_) {return {};}
  }
  function saveState(value) {
    try {localStorage.setItem(key,JSON.stringify(value));} catch (_) {}
  }
  function current() {
    const uid=window._fbAuth?.currentUser?.uid;
    return uid && !window._fbAuth.currentUser.isAnonymous && SESSION.authUid===uid ? uid : '';
  }
  function update(name) {
    const uid=current();
    if (!uid) return;
    const state=readState();
    state[uid]={...state[uid],[name]:true};
    saveState(state);
  }
  function render() {
    const box=document.getElementById('mp-first-setup');
    if (!box) return;
    const uid=current();
    const state=readState()[uid] || {};
    if (!uid || !state.started || state.done || SESSION.role==='admin') {box.hidden=true;return;}
    const manager=SESSION.role==='manager';
    const pending=typeof isPendingMember==='function' && isPendingMember();
    const imported=manager && typeof getEmps==='function' && (getEmps() || []).some(row=>
      row?.managerUid===uid && row.id!==SESSION.empObjId && row._key!==SESSION.empObjId && row.status==='active');
    const title=L('पहला सेटअप','First-time setup');
    box.hidden=false;
    box.replaceChildren();
    const heading=document.createElement('strong');heading.textContent=title;box.append(heading);
    const list=document.createElement('ol');box.append(list);
    function action(label, work, completed=false) {
      const row=document.createElement('li');
      row.dataset.complete=String(Boolean(completed));
      if (completed) row.textContent='✓ '+label;
      else if (work) {
        const button=document.createElement('button');
        button.type='button';button.textContent=label;button.onclick=work;row.append(button);
      } else row.textContent=label;
      list.append(row);
    }
    action(L('मोबाइल सत्यापित और खाता तैयार','Verify mobile and create your account'),null,true);
    if (manager) {
      action(L('Excel से टीम सूची जोड़ें','Import your roster from Excel'),async()=>{
        await window.__sectionsReady;
        if(typeof openBulkImportTeam==='function') openBulkImportTeam();
      },imported);
      action(L('पहला शेड्यूल बनाएँ और सहेजें','Generate and save the first schedule'),async()=>{
        await window.__sectionsReady;
        if(typeof openScheduleBuilder==='function') openScheduleBuilder();
      },state.schedule);
      action(L('सदस्यों को आमंत्रित करें','Invite your members'),()=>{
        openModal('<div class="modal-title">'+L('सदस्यों को आमंत्रित करें','Invite your members')+'</div><ol class="mp-invite-steps"><li>'+
          L('ऐप का लिंक और अपना पंजीकृत मैनेजर मोबाइल निजी रूप से साझा करें।','Privately share the app link and your registered Manager mobile number.')+
          '</li><li>'+L('सदस्य अपने OTP से प्रवेश करके टीम में जुड़ने का अनुरोध भेजें।','Ask members to sign in with their own OTP and request to join your team.')+
          '</li><li>'+L('टीम में अनुरोध की जानकारी जाँचें और फिर मंज़ूर करें।','Review the request details in Team before approving.')+
          '</li></ol><button type="button" class="cancel-btn" onclick="closeModal()">'+L('बंद करें','Close')+'</button>');
      });
    } else {
      if (pending) action(L('मैनेजर की मंज़ूरी की प्रतीक्षा करें','Wait for your Manager to approve the request'));
      action(L('अपनी शिफ्ट देखें','Open My Shift'),()=>{window._goTabDirect('myshift');});
    }
    const progress=document.createElement('progress');
    progress.max=list.children.length;
    progress.value=list.querySelectorAll('[data-complete="true"]').length;
    progress.setAttribute('aria-label',title);
    heading.after(progress);
    const footer=document.createElement('div');
    const dismiss=document.createElement('button');
    dismiss.type='button';dismiss.textContent=L('बाद में','Dismiss');
    dismiss.onclick=()=>{update('done');render();};
    footer.append(dismiss);
    if ((!manager && !pending) || (imported && state.schedule)) {
      const done=document.createElement('button');done.type='button';done.textContent=L('सेटअप पूरा','Finish setup');
      done.onclick=()=>{update('done');render();};
      footer.append(done);
    }
    box.append(footer);
  }
  function start({trial=false}={}) {
    if (!current() || readState()[current()]?.started) return;
    update('started');
    render();
  }
  function firstSchedule() {
    const uid=current();
    if (!uid || SESSION.role!=='manager') return;
    if (!readState()[uid]?.schedule) update('schedule');
    void window.MP_LAUNCH_ANALYTICS?.trackOnce('first_auto_schedule',uid);
    render();
  }
  window.MP_LAUNCH_ONBOARDING=Object.freeze({start,render,firstSchedule});
  window.MP_PUBLIC_OFFER.load().then(offer=>{
    window.MP_LAUNCH_ANALYTICS?.configure(MP_CATALOG.read(offer)?.analyticsId);
  });
})();
