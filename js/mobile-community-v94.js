/* VE LORA v94 — mobile Community shell.
   Keeps the active conversation, scroll area and composer in one measured viewport. */
(()=>{
  let observer;
  let queued=false;

  function closeSidebar(){
    const sidebar=document.getElementById('sidebar');
    sidebar?.classList.remove('open');
    document.body.classList.remove('sidebar-open');
  }

  function sync(){
    queued=false;
    const root=document.documentElement;
    const page=document.querySelector('.v94-message-page');
    const chat=page?.querySelector('.v38-chat');
    const active=!!chat?.querySelector('.v93-conversation');
    const header=document.querySelector('.top-header');
    const headerBottom=Math.ceil(header?.getBoundingClientRect().bottom||68);
    const viewport=window.visualViewport;
    const keyboard=Math.max(0,Math.round(window.innerHeight-(viewport?.height||window.innerHeight)-(viewport?.offsetTop||0)));

    root.classList.toggle('v93-mobile-community',!!page);
    document.body.classList.toggle('v93-mobile-community',!!page);
    page?.classList.toggle('v93-mobile-chat-open',active);
    chat?.classList.toggle('v93-mobile-chat-open',active);
    root.style.setProperty('--v93-chat-top',`${Math.max(64,headerBottom)}px`);
    root.style.setProperty('--v93-keyboard-inset',`${keyboard}px`);
  }

  function schedule(){
    if(queued)return;
    queued=true;
    requestAnimationFrame(sync);
  }

  function start(){
    const oldToggle=document.querySelector('.mobile-toggle');
    if(oldToggle){
      oldToggle.removeAttribute('role');
      oldToggle.removeAttribute('tabindex');
      oldToggle.setAttribute('aria-hidden','true');
    }
    const sidebar=document.getElementById('sidebar');
    if(sidebar)new MutationObserver(schedule).observe(sidebar,{attributes:true,attributeFilter:['class']});
    const content=document.getElementById('content-area');
    if(content){
      observer=new MutationObserver(schedule);
      // Only an actual Community page replacement needs a shell measurement.
      // Watching the entire subtree made every incoming bubble, typing update
      // and delivery marker schedule extra layout work on a phone.
      observer.observe(content,{childList:true});
    }
    document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSidebar()});
    document.addEventListener('focusin',event=>{
      // The composer is already pinned inside the measured workspace. Asking
      // the browser to scroll it into view can move the thread unexpectedly
      // on mobile Safari and Chrome, so only refresh its measurements here.
      if(event.target?.id==='v38-message')setTimeout(schedule,80);
    });
    document.addEventListener('focusout',event=>{if(event.target?.id==='v38-message')setTimeout(schedule,80)});
    window.addEventListener('resize',()=>{if(window.innerWidth>900)closeSidebar();schedule()});
    window.visualViewport?.addEventListener('resize',schedule);
    window.visualViewport?.addEventListener('scroll',schedule);
    schedule();
  }

  window.v93CloseSidebar=closeSidebar;
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
