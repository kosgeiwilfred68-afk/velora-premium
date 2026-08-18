/* VE LORA v93 — sidebar recovery and message-poll safety. */
(()=>{'use strict';
function closeSidebar(){const sidebar=document.getElementById('sidebar'),overlay=document.querySelector('.overlay');sidebar?.classList.remove('open');overlay?.classList.remove('active');document.body.classList.remove('sidebar-open')}
function sync(){const sidebar=document.getElementById('sidebar'),overlay=document.querySelector('.overlay');if(!sidebar)return;const open=sidebar.classList.contains('open');document.body.classList.toggle('sidebar-open',open);if(overlay)overlay.setAttribute('aria-hidden',String(!open))}
function start(){const toggle=document.querySelector('.mobile-toggle'),sidebar=document.getElementById('sidebar');if(toggle){toggle.setAttribute('role','button');toggle.setAttribute('tabindex','0');toggle.setAttribute('aria-label','Open navigation');toggle.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();toggle.click()}})}if(sidebar)new MutationObserver(sync).observe(sidebar,{attributes:true,attributeFilter:['class']});document.addEventListener('keydown',event=>{if(event.key==='Escape')closeSidebar()});window.addEventListener('resize',()=>{if(innerWidth>900)closeSidebar()});sync()}
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',start,{once:true}):start();
})();
