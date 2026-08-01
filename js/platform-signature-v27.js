/* VE LORA Signature System v27 — shell behavior and visual consistency */
(function(){
  'use strict';
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];
  function pageClass(){
    const path=location.pathname.toLowerCase();
    if(path.includes('login')||path.includes('register'))document.body.classList.add('vl27-auth');
    if(path.includes('admin'))document.body.classList.add('vl27-admin');
    if(path.includes('dashboard'))document.body.classList.add('vl27-dashboard');
  }
  function shell(){
    const header=$('.top-header'),sidebar=$('.sidebar');
    if(!header||!sidebar||$('.vl27-mobile-menu'))return;
    header.insertAdjacentHTML('afterbegin',`<button class="vl27-mobile-menu" type="button" aria-label="Open navigation" aria-expanded="false"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>`);
    document.body.insertAdjacentHTML('beforeend','<button class="vl27-shell-overlay" type="button" aria-label="Close navigation"></button>');
    const trigger=$('.vl27-mobile-menu'),overlay=$('.vl27-shell-overlay');
    const setOpen=open=>{document.body.classList.toggle('vl27-nav-open',open);trigger.setAttribute('aria-expanded',String(open));trigger.setAttribute('aria-label',open?'Close navigation':'Open navigation')};
    trigger.addEventListener('click',()=>setOpen(!document.body.classList.contains('vl27-nav-open')));
    overlay.addEventListener('click',()=>setOpen(false));
    sidebar.addEventListener('click',event=>{if(innerWidth<=920&&event.target.closest('.nav-item,.nav-child'))setOpen(false)});
    addEventListener('resize',()=>{if(innerWidth>920)setOpen(false)},{passive:true});
    document.addEventListener('keydown',event=>{if(event.key==='Escape')setOpen(false)});
  }
  function polish(){
    $$('.stat-card,.panel-card,.course-card,.market-card,.chapter-item,.question-card').forEach(card=>card.classList.add('vl27-surface'));
    $$('button').forEach(button=>{if(!button.type)button.type='button'});
    $$('input:not([aria-label]),textarea:not([aria-label])').forEach(field=>{const label=field.closest('div')?.querySelector('label')?.textContent?.trim();if(label)field.setAttribute('aria-label',label)});
  }
  function start(){pageClass();shell();polish();const area=$('#content-area');if(area)new MutationObserver(()=>requestAnimationFrame(polish)).observe(area,{childList:true,subtree:true});}
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start):start();
})();
