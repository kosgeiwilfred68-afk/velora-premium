/* VE LORA Community message alerts — fast in-app banners with optional browser alerts. */
(()=>{
  'use strict';
  // This is the single fast notification lane. The older centre keeps history,
  // but defers its own polling while this lane is present so one message = one alert.
  window.vl101MessageFastLane=true;
  const SEEN='vl-notification-server-seen-v19',ACTIVE_DELAY=8000,BACKGROUND_DELAY=25000;
  let pollTimer=0,pollBusy=false;
  const token=()=>localStorage.getItem('velora-session-token');
  const readSeen=()=>{try{return new Set(JSON.parse(localStorage.getItem(SEEN)||'[]'))}catch{return new Set()}};
  const saveSeen=seen=>localStorage.setItem(SEEN,JSON.stringify([...seen].slice(-200)));
  const openMessages=()=>{
    if(typeof window.navigateTo==='function')window.navigateTo('community');else document.querySelector('.nav-item[data-view="community"]')?.click();
    // A Community navigation asks the server whether Community is available.
    // Only switch to Chats after the real workspace exists; this avoids a
    // notification click rendering stale chat UI over the paused screen.
    const until=Date.now()+3500;
    const openWhenReady=()=>{
      if(window.vlCommunityPaused)return;
      if(document.querySelector('#content-area .v38:not(.v118-community-hold)'))return window.v38Mode?.('chats');
      if(Date.now()<until)setTimeout(openWhenReady,80);
    };
    setTimeout(openWhenReady,80);
  };
  const nativeAlert=item=>{
    if(!document.hidden||!('Notification'in window)||Notification.permission!=='granted')return;
    try{const notice=new Notification(`VE LORA · ${item.title}`,{body:item.body||'You have a new Community update.',tag:`velora-${item.id}`,renotify:true});notice.onclick=()=>{window.focus();openMessages();notice.close()}}catch{}
  };
  const present=item=>{
    const type=item.type==='announcement'?'announcement':'message',icon=type==='message'?'✉':'◇';
    window.vlNotify?.(item.title,item.body||'You have a new VE LORA update.',icon,{type});
    nativeAlert(item);
  };
  async function poll(){
    clearTimeout(pollTimer);
    // Community has a deliberate low-cost pause mode. Do not poll a database
    // for chat or announcement alerts while the Community entrance is closed.
    if(window.vlCommunityPaused){clearTimeout(pollTimer);return}
    if(pollBusy){pollTimer=setTimeout(poll,ACTIVE_DELAY);return}
    const session=token();if(!session){pollTimer=setTimeout(poll,BACKGROUND_DELAY);return}
    pollBusy=true;
    try{
      const response=await fetch('/api/notifications',{headers:{authorization:`Bearer ${session}`}});
      if(!response.ok)return;
      const payload=await response.json(),seen=readSeen(),incoming=(payload.notifications||[]).filter(item=>!item.readAt&&!seen.has(item.id));
      if(incoming.length){incoming.forEach(item=>seen.add(item.id));saveSeen(seen);incoming.slice(0,1).reverse().forEach(present)}
    }catch{}finally{pollBusy=false;pollTimer=setTimeout(poll,document.hidden?BACKGROUND_DELAY:ACTIVE_DELAY)}
  }
  window.vl101EnableBrowserAlerts=async()=>{
    if(!('Notification'in window))return window.vlNotify?.('Browser alerts unavailable','This browser does not support system notification permission. VE LORA banners and unread badges will still work.','◇',{type:'info'});
    try{const permission=await Notification.requestPermission();window.vlNotify?.(permission==='granted'?'Browser alerts enabled':'Browser alerts not enabled',permission==='granted'?'New Community messages can now appear when VE LORA is in the background.':'You can still see every message through VE LORA’s in-app banners and unread badge.','✉',{type:permission==='granted'?'success':'info'});window.renderSettings?.()}catch{}
  };
  function decorateSettings(){
    const tab=document.querySelector('.vl2-settings-tab.active')?.textContent.trim().toLowerCase();
    const main=document.querySelector('.vl2-settings-main');if(tab!=='notifications'||!main||main.querySelector('#vl101-message-alerts'))return;
    const supported='Notification'in window,permission=supported?Notification.permission:'unsupported',label=permission==='granted'?'Browser alerts are on':permission==='denied'?'Browser alerts were blocked in this browser':'Enable browser alerts';
    main.insertAdjacentHTML('afterbegin',`<section class="vl2-settings-card" id="vl101-message-alerts"><h3>Community message alerts</h3><p>New messages show a fast VE LORA banner, play the selected alert sound, and add an unread count to Community. They remain visible in the notification centre for 24 hours.</p><p style="margin-top:10px;color:#a79be7">${permission==='granted'?'Browser alerts can also appear while this browser tab is in the background.':'Optional browser alerts help when VE LORA is open in the background.'}</p>${supported&&permission!=='granted'?`<button class="vl2-btn" type="button" onclick="vl101EnableBrowserAlerts()">${label}</button>`:''}</section>`);
  }
  const baseRender=window.renderSettings;
  if(typeof baseRender==='function')window.renderSettings=()=>{baseRender();queueMicrotask(decorateSettings)};
  window.addEventListener('vl-community-mode',()=>{clearTimeout(pollTimer);if(!window.vlCommunityPaused)poll()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});
  setTimeout(poll,350);
})();
