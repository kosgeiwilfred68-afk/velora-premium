/* VE LORA Experience v51 — consistent feedback, accessibility and calm motion. */
(()=>{
'use strict';
const interactive='button:not([disabled]),a[href],[role="button"]';
function syncPreferences(){try{const app=JSON.parse(localStorage.getItem('vlApp')||'{}'),sound=app?.prefs?.sound;if(typeof sound==='boolean'&&localStorage.getItem('vl-notification-sound-v19')===null)localStorage.setItem('vl-notification-sound-v19',sound?'on':'off')}catch{}}
function describeButtons(root=document){root.querySelectorAll('button:not([aria-label])').forEach(button=>{const text=(button.textContent||'').trim().replace(/\s+/g,' ');if(text)button.setAttribute('aria-label',text.slice(0,90))});root.querySelectorAll('img:not([alt])').forEach(img=>img.alt='')}
function ripple(event){const target=event.target.closest(interactive);if(!target||target.matches('[disabled]'))return;target.classList.add('vl51-pressed');setTimeout(()=>target.classList.remove('vl51-pressed'),180)}
function closeTopLayer(){const layer=[...document.querySelectorAll('.vl19-center,.vl-modal,.modal-overlay,.community-modal,.profile-modal')].filter(x=>getComputedStyle(x).display!=='none').pop();if(!layer)return false;const close=layer.querySelector('[data-close],.modal-close,button[aria-label*="Close" i],header button:last-child');if(close)close.click();else layer.remove();return true}
function markView(){const area=document.getElementById('content-area');if(!area)return;area.classList.remove('vl51-view-ready');requestAnimationFrame(()=>area.classList.add('vl51-view-ready'));describeButtons(area)}
document.addEventListener('DOMContentLoaded',()=>{syncPreferences();describeButtons();markView();const area=document.getElementById('content-area');if(area)new MutationObserver(()=>markView()).observe(area,{childList:true});document.documentElement.classList.add('vl51-ready')});
document.addEventListener('pointerdown',ripple,{passive:true});
document.addEventListener('keydown',event=>{if(event.key==='Escape')closeTopLayer()});
document.addEventListener('click',event=>{const layer=event.target.closest('.vl19-center');if(layer&&event.target===layer)layer.remove()});
window.vlExperience={syncPreferences,describeButtons,closeTopLayer};

// Optional reviewed enhancements are connected here so the restored Dashboard
// HTML remains byte-for-byte unchanged.
function connectReviewedEnhancements(){
  const addStyle=href=>{if(document.querySelector(`link[data-vl-enhancement="${href}"]`))return;const link=document.createElement('link');link.rel='stylesheet';link.href=href;link.dataset.vlEnhancement=href;document.head.appendChild(link)};
  const addScript=src=>{if(document.querySelector(`script[data-vl-enhancement="${src}"]`))return;const script=document.createElement('script');script.src=src;script.async=false;script.dataset.vlEnhancement=src;document.head.appendChild(script)};
  addStyle('css/themes-community-alerts-v54.css?v=54.3');
  addStyle('css/market-learning-v55.css?v=55.2');
  addStyle('css/shell-notifications-v59.css?v=59.0');
  addScript('js/route-render-guard-v53.js?v=53.2');
  addScript('js/academy-grounding-v58.js?v=58.0');
  addScript('js/shell-notifications-v59.js?v=59.0');
  addScript('js/themes-community-alerts-v54.js?v=54.2');
  addScript('js/market-learning-v55.js?v=55.2');
}
connectReviewedEnhancements();
})();
