/* VE LORA v46 - launch polish, accessibility and honest reward presentation. */
(()=>{
  'use strict';
  const $=(selector,root=document)=>root.querySelector(selector);
  const $$=(selector,root=document)=>[...root.querySelectorAll(selector)];

  function improveSemantics(root=document){
    $$('button',root).forEach(button=>{if(!button.type)button.type='button'});
    $$('img',root).forEach(image=>{
      if(!image.alt)image.alt='';
      image.addEventListener('error',()=>image.classList.add('vl46-image-unavailable'),{once:true});
    });
    $$('input,textarea,select',root).forEach(control=>{
      if(!control.getAttribute('aria-label')&&!control.id){
        const label=control.closest('label')?.innerText?.trim()||control.placeholder;
        if(label)control.setAttribute('aria-label',label.slice(0,100));
      }
    });
  }

  function honestWallet(){
    const wallet=$('.vlw');
    if(!wallet)return;
    $$('.vlw-donate',wallet).forEach(card=>card.remove());
    $$('.vlw-card',wallet).forEach(card=>{
      const copy=card.textContent||'';
      if(copy.includes('FUTURE COMMUNITY EVENTS'))card.remove();
    });
    $$('.vlw-journey-grid > div',wallet).forEach(item=>{
      if(item.textContent.includes('Scholarships helped')||item.textContent.includes('Community reputation'))item.remove();
    });
    $$('.vlw-action',wallet).forEach(action=>{
      if(action.textContent.includes('Scholarship'))action.remove();
    });
    $$('.vlw-product',wallet).forEach(card=>{
      const copy=card.textContent||'';
      if(copy.includes('XP Booster'))card.remove();
    });
    const trust=$('.vlw-trust',wallet);
    if(trust&&!$('.vl46-wallet-trust',wallet))trust.insertAdjacentHTML('afterend','<p class="vl46-wallet-trust">Your balance comes from verified Academy progress. Marketplace choices stay on this browser and never change grades, certificates or membership access.</p>');
  }

  function polish(root=document){
    improveSemantics(root);
    honestWallet();
    const content=$('#content-area');
    if(content)content.setAttribute('aria-live','polite');
  }

  const content=$('#content-area');
  if(content)new MutationObserver(()=>requestAnimationFrame(()=>polish(content))).observe(content,{childList:true,subtree:true});
  addEventListener('offline',()=>window.vlNotify?.('You are offline','VE LORA will reconnect when your internet connection returns.','!',{type:'error'}));
  addEventListener('online',()=>window.vlNotify?.('Connection restored','Live account and market services are available again.','✓',{type:'success'}));
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',()=>polish(),{once:true}):polish();
})();
