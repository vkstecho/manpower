/* The three public help surfaces use the same published, language-specific video URLs. */
(() => {
  'use strict';
  const storageKey='mp_demo_video_locale';
  const element=(tag,classes,text)=>{
    const node=document.createElement(tag);
    if(classes)node.className=classes;
    if(text)node.textContent=text;
    return node;
  };
  const titles={
    Short:{en:['Short Demo','See Excel Import and Auto Schedule.'],hi:['छोटा डेमो','Excel इम्पोर्ट और Auto Schedule देखें।']},
    Long:{en:['Getting Started Guide','Set up your team and build your first schedule.'],hi:['शुरुआती गाइड','टीम बनाएँ और अपना पहला शेड्यूल तैयार करें।']}
  };
  function mount(host,language,{landing=false}={}){
    let selected;
    try{selected=localStorage.getItem(storageKey);}catch(_){}
    const selector=element('div','mp-video-selector');
    selector.setAttribute('role','group');
    if(landing)selector.id='video-language';
    const buttons=['hi','en'].map(locale=>{
      const button=element('button','',locale.toUpperCase());
      button.type='button';button.lang=locale;button.dataset.videoLanguage=locale;
      button.setAttribute('aria-label',locale==='hi'?'हिन्दी':'English');
      button.onclick=()=>{
        selected=locale;
        try{localStorage.setItem(storageKey,locale);}catch(_){}
        render();
      };
      return button;
    });
    selector.append(...buttons);
    const grid=element('div','demo-previews mp-demo-previews');
    const cards=['Short','Long'].map(type=>{
      const link=element('a','demo-preview mp-demo-preview');
      link.dataset.demo=type.toLowerCase();
      if(landing)link.id=link.dataset.demo+'-video';
      link.target='_blank';link.rel='noopener noreferrer';
      const thumb=element('div','demo-thumb mp-demo-thumb'), image=element('img');
      image.loading='lazy';image.alt='';image.width=520;image.height=325;
      const play=element('span','','▶');play.setAttribute('aria-hidden','true');
      thumb.append(image,play);
      const title=element('strong','demo-label'),description=element('span','demo-description');
      link.append(thumb,title,description);grid.append(link);
      return {link,type,image,title,description};
    });
    const note=element('p','mp-video-note');
    note.setAttribute('role','status');
    if(landing)note.id='video-note';
    host.replaceChildren(selector,grid,note);
    let offer;
    function render(){
      const hiUI=language()==='hi';
      const locale=['hi','en'].includes(selected)?selected:hiUI?'hi':'en';
      selector.setAttribute('aria-label',hiUI?'डेमो वीडियो की भाषा':'Demo video language');
      for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.videoLanguage===locale));
      let available=0;
      for(const {type,link,image,title,description} of cards){
        const url=window.MP_CATALOG.httpsURL(offer?.['video'+type+(locale==='hi'?'UrlHi':'Url')]);
        link.hidden=!url;
        if(!url){link.removeAttribute('href');continue;}
        available++;
        const path='assets/launch/'+(type==='Short'?'shift':'team')+'-'+locale+'.webp';
        if(image.getAttribute('src')!==path)image.src=path;
        link.href=url;link.lang=locale;
        const [label,desc]=titles[type][locale];
        title.textContent=landing && type==='Long'?
          (locale==='hi'?'पूरा सेटअप और मुफ़्त ट्रायल':'Complete Setup & Free Trial'):label;
        description.textContent=desc;
      }
      note.hidden=available===cards.length;
      note.textContent=available?(hiUI?'चुनी हुई भाषा में एक वीडियो उपलब्ध नहीं है।':'One video is unavailable in the selected language.'):
        (hiUI?'चुनी हुई भाषा में वीडियो उपलब्ध नहीं हैं।':'Videos are unavailable in the selected language.');
    }
    return {render,setOffer(value){offer=value;render();}};
  }
  window.MP_DEMO_VIDEOS=Object.freeze({mount});
})();
