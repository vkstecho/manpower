const {test,expect}=require('@playwright/test');
const fs=require('node:fs');
const path=require('node:path');

test.use({timezoneId:'Asia/Kolkata'});
const adapter=fs.readFileSync(path.resolve(__dirname,'../../../js/config/firebase-init.js'),'utf8');
const batching=adapter.slice(adapter.indexOf('const requestCollections ='),adapter.indexOf('async function poll(entry)'));

for(const role of ['manager','member']){
  for(const license of ['future','missing','denied']){
    test(`legacy callable cold startup: ${role}, ${license} license`,async({page,baseURL})=>{
      const origin=new URL(baseURL).origin;
      await page.route(url=>url.origin!==origin,route=>route.abort());
      await page.route('**/js/config/firebase-init.js*',route=>route.abort());
      await page.clock.setFixedTime(new Date('2026-12-31T18:30:01Z'));
      await page.goto('/app.html');
      await page.waitForFunction(()=>typeof initData==='function' && typeof startApp==='function');
      await page.evaluate(async({role,license,batching})=>{
        await window.__sectionsReady;
        const uid='fixture-'+role;
        const auth={currentUser:{uid,isAnonymous:false,phoneNumber:'synthetic-fixture'}};
        window._fbAuth=auth;
        window._fbReady=true;
        window.calls=[];
        window.restored=false;
        const schedules={'2024_01':{employee:['D']},'2026_12':{employee:{30:'N'}}};
        const data={settings:{license:license==='future'?{validTill:'2027-02-01'}:null},
          employees:{employee:{id:'employee',name:'Synthetic'}},schedules,leaves:{},overrides:{},mobileUsers:{}};
        window._fbCall=async(name,request)=>{
          if(name!=='readRosterData')throw Error('Unexpected callable');
          const values=(request.paths || [request.path]).map(parts=>{
            window.calls.push(parts.join('/'));
            if(license==='denied' && parts.join('/')==='settings/license')throw Error('Read unavailable');
            return parts.reduce((v,key)=>v?.[key],data) ?? null;
          });
          return request.paths?{values}:{value:values[0]};
        };
        const read=Function('auth','window',batching+';return rosterRead')(auth,window);
        window._fbAccess=(op,key)=>op==='get'?read(uid,key.split('/')):Promise.resolve(()=>{});
        window.launchVerifiedRosterSession=async()=>{
          SESSION={authUid:uid,empObjId:'employee',role};
          await initData();window.restored=true;return true;
        };
        await startApp();
      },{role,license,batching});
      expect(await page.evaluate(()=>window.calls)).toContain('settings/license');
      expect(await page.evaluate(()=>window.restored)).toBe(license==='future');
      if(license==='future'){
        expect(await page.evaluate(()=>_cache.schedules)).toEqual({'2024_01':{employee:['D']},'2026_12':{employee:{30:'N'}}});
        await page.evaluate(()=>{window._fbCall=async()=>({values:[null]});});
        await expect(page.evaluate(()=>Promise.all([fbGet('schedules'),fbGet('shiftHistory')]))).rejects.toThrow(/Incomplete/);
        await page.evaluate(()=>{window._fbCall=async()=>({unchanged:true});});
        await expect(page.evaluate(()=>mpEnsureScheduleMonth('2026_12'))).rejects.toThrow(/Incomplete/);
        expect(await page.evaluate(()=>_cache.schedules['2026_12'])).toEqual({employee:{30:'N'}});
        await page.evaluate(()=>{window._fbCall=async()=>({value:'invalid-month'});});
        await expect(page.evaluate(()=>mpEnsureScheduleMonth('2026_12'))).rejects.toThrow();
        expect(await page.evaluate(()=>_cache.schedules['2026_12'])).toEqual({employee:{30:'N'}});
      }else{
        await expect(page.locator('#expiryScreen')).toHaveClass(/show/);
      }
    });
  }
}
