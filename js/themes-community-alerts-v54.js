/* VE LORA v54: persistent light/dark mode and real Community alert banners. */
(()=>{
  'use strict';
  const THEME='vl-color-mode-v54',SEEN='vl-live-alerts-v54';
  const token=()=>localStorage.getItem('velora-session-token');
  const app=()=>window.vlApp?.read?.();
  const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let initialized=false,timer;

  function preferred(){
    const saved=localStorage.getItem(THEME);
    if(saved==='light'||saved==='dark')return saved;
    return matchMedia('(prefers-color-scheme: light)').matches?'light':'dark';
  }
  function setTheme(mode,announce=false){
    mode=mode==='light'?'light':'dark';
    document.body.classList.toggle('vl-light',mode==='light');
    document.documentElement.style.colorScheme=mode;
    localStorage.setItem(THEME,mode);
    const state=app();if(state?.prefs){state.prefs.theme=mode==='light'?'light':'midnight';window.vlApp?.save?.(state)}
    document.querySelectorAll('.vl54-theme-toggle').forEach(button=>{
      const markup=mode==='light'?'☾<span>Dark</span>':'☀<span>Light</span>',label=`Switch to ${mode==='light'?'dark':'light'} theme`;
      if(button.innerHTML!==markup)button.innerHTML=markup;
      if(button.getAttribute('aria-label')!==label)button.setAttribute('aria-label',label);
      if(button.title!==label)button.title=label;
    });
    document.querySelectorAll('.vls-themes button').forEach(x=>x.classList.toggle('active',x.dataset.vlMode===mode));
    if(announce)window.vlNotify?.(`${mode==='light'?'Light':'Dark'} theme applied`,'Your appearance choice is saved on this device.',mode==='light'?'☀':'☾',{store:false,type:'info'});
  }
  window.vl54ToggleTheme=()=>setTheme(document.body.classList.contains('vl-light')?'dark':'light',true);
  window.vl54Theme=setTheme;

  function controls(){
    const actions=document.querySelector('.header-actions');
    if(actions&&!actions.querySelector('.vl54-theme-toggle'))actions.insertAdjacentHTML('afterbegin','<button class="vl54-theme-toggle" type="button" onclick="vl54ToggleTheme()"></button>');
    const themes=document.querySelector('.vls-themes');
    if(themes&&!themes.querySelector('[data-vl-mode]'))themes.insertAdjacentHTML('afterbegin','<button data-vl-mode="light" onclick="vl54Theme(\'light\',true)"><i class="vl54-light-swatch"></i><b>Light</b><small>Bright clarity</small></button>');
    setTheme(preferred());
  }

  const readSeen=()=>{try{return new Set(JSON.parse(localStorage.getItem(SEEN)||'[]'))}catch{return new Set()}};
  const saveSeen=set=>localStorage.setItem(SEEN,JSON.stringify([...set].slice(-500)));
  async function api(path){const response=await fetch('/api'+path,{headers:{accept:'application/json',authorization:'Bearer '+token()}});if(!response.ok)throw Error('Live alerts unavailable');return response.json()}
  function notify(title,copy,icon,type='message'){
    if(app()?.prefs?.notifications===false)return;
    window.vlNotify?.(title,copy,icon,{type});
  }
  function messageItems(payload){
    const groups=(payload.groups||[]).flatMap(group=>(group.messages||[]).map(message=>({...message,kind:'group',room:group.name})));
    const directs=(payload.directMessages||[]).map(message=>({...message,kind:'direct',room:message.author||'Private chat'}));
    return [...groups,...directs].filter(x=>x.id);
  }
  async function poll(){
    clearTimeout(timer);
    if(!token()||document.hidden){timer=setTimeout(poll,15000);return}
    try{
      /* Message delivery is handled by the focused Message Alerts layer.
         This wider appearance/announcement layer must not poll chat payloads
         or cause Community work while a learner is elsewhere in the app. */
      const noticeData=await api('/notifications');
      const seen=readSeen(),notices=noticeData.notifications||[],all=notices.map(x=>'n:'+x.id);
      if(!initialized&&seen.size===0){all.forEach(x=>seen.add(x));initialized=true;saveSeen(seen);timer=setTimeout(poll,12000);return}
      initialized=true;
      const currentUserId=localStorage.getItem('velora-active-user-id');
      /* Message banners are owned by the persistent notification centre (v19).
         Keep these ids synchronized here, but never create a duplicate banner. */
      notices.filter(x=>!seen.has('n:'+x.id)).slice(-3).forEach(item=>{
        notify(item.type==='announcement'?`Announcement · ${item.title}`:item.title,item.body,item.type==='announcement'?'◇':'✦',item.type==='announcement'?'info':'message');
      });
      all.forEach(x=>seen.add(x));saveSeen(seen);
    }catch{}
    timer=setTimeout(poll,12000);
  }

  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  let controlsFrame=0;
  const observer=new MutationObserver(()=>{cancelAnimationFrame(controlsFrame);controlsFrame=requestAnimationFrame(controls)});
  const start=()=>{controls();const area=document.getElementById('content-area');if(area)observer.observe(area,{childList:true});poll()};
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
