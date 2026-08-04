/* VE LORA non-blocking branded reveal. */
(()=>{
  let closed=false;
  const reveal=()=>{if(closed)return;closed=true;document.documentElement.classList.remove('vl-brand-loading')};
  requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(reveal,320)));
  document.addEventListener('DOMContentLoaded',()=>setTimeout(reveal,120),{once:true});
  addEventListener('pageshow',()=>setTimeout(reveal,80),{once:true});
  setTimeout(reveal,900);
})();
